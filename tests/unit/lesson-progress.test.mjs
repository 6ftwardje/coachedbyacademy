import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFunction } from "node:vm";
import ts from "typescript";

// Run the actual server action and gate with isolated dependencies per test.
// No Next server, Supabase client, or student credentials are needed.
function compile(path) {
  const source = readFileSync(new URL("../../" + path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const run = compileFunction(outputText, ["exports", "require"], { filename: path });
  return (dependencies) => {
    const exports = {};
    run(exports, (name) => {
      assert.ok(Object.hasOwn(dependencies, name), "Unexpected import: " + name);
      return dependencies[name];
    });
    return exports;
  };
}

const loadAction = compile("app/actions/progress.ts");
const loadGate = compile("lib/lesson-gate.ts");
const studentId = "11111111-1111-4111-8111-111111111111";
const student = { id: studentId, access_level: 2 };
const lessons = [5, 6, 7].map((n) => ({
  id: 100 + n,
  order_index: n,
  module_id: 42,
  slug: "lesson-" + n,
  is_published: true,
}));
const [five, six, seven] = lessons;

function fixture({ current = student, allowed = true, published = lessons, readError, writeError } = {}) {
  const watched = new Map([[five.id, { watched: true }]]);
  const writes = [];
  const invalidated = [];
  const progress = {
    async getProgressByLessonIds(id, ids) {
      if (readError) throw readError;
      // The switched account would also be able to complete 6 on its own.
      if (id !== current?.id) return new Map();
      return new Map([...watched].filter(([lessonId]) => ids.includes(lessonId)));
    },
    async upsertLessonProgress(id, lessonId) {
      writes.push([id, lessonId]);
      if (writeError) return { error: writeError };
      watched.set(lessonId, { watched: true });
      return { error: null };
    },
  };
  const { markLessonComplete } = loadAction({
    "@/lib/students": { ensureCurrentStudent: async () => ({ student: current }) },
    "@/lib/lessons": {
      getLessonById: async (id) => lessons.find((lesson) => lesson.id === id),
      getPublishedLessonsByModuleId: async (id) => published.filter((lesson) => lesson.module_id === id),
    },
    "@/lib/module-gate": {
      canStudentAccessModule: async (id, moduleId) => allowed && id === current?.id && moduleId === six.module_id,
    },
    "@/lib/lesson-gate": loadGate({ "@/lib/progress": progress }),
    "@/lib/progress": progress,
    "next/cache": { revalidatePath: (path) => invalidated.push(path) },
  });
  return {
    complete: (lesson) => markLessonComplete(lesson.id, studentId),
    writes,
    invalidated,
  };
}

test("all-module access still requires lesson 6 before lesson 7", async () => {
  const { complete, writes, invalidated } = fixture();
  assert.equal((await complete(seven)).success, false);
  assert.deepEqual(writes, []);
  assert.deepEqual(invalidated, []);
  assert.equal((await complete(six)).success, true);
  assert.deepEqual(writes, [[studentId, six.id]]);
  assert.ok(invalidated.includes("/lessons/" + six.slug));
  assert.ok(invalidated.includes("/modules/[slug]"));
  assert.ok(invalidated.includes("/dashboard"));
  assert.equal((await complete(seven)).success, true);
  assert.deepEqual(writes, [[studentId, six.id], [studentId, seven.id]]);
});

test("the previous published lesson counts even when order indices have gaps", async () => {
  const published = [{ ...five, order_index: 2 }, six, seven];
  const { complete, writes } = fixture({ published });
  assert.equal((await complete(six)).success, true);
  assert.deepEqual(writes, [[studentId, six.id]]);
});

test("a repeated completion succeeds without overwriting the first timestamp", async () => {
  const { complete, writes } = fixture();
  assert.equal((await complete(six)).success, true);
  assert.equal((await complete(six)).success, true);
  assert.deepEqual(writes, [[studentId, six.id]]);
});

for (const [scenario, options] of [
  ["expired session", { current: null }],
  ["account switched during playback", { current: { ...student, id: "22222222-2222-4222-8222-222222222222" } }],
  ["module missing or access revoked", { allowed: false }],
  ["lesson removed from the module", { published: [five, seven] }],
]) {
  test(scenario + " prevents saving progress", async () => {
    const { complete, writes, invalidated } = fixture(options);
    const result = await complete(six);
    assert.equal(result.success, false);
    assert.ok(result.error);
    assert.ok(!result.retryable);
    assert.deepEqual(writes, []);
    assert.deepEqual(invalidated, []);
  });
}

test("a failed progress read offers a retry without guessing lesson status", async (t) => {
  t.mock.method(console, "error", () => {});
  const { complete, writes, invalidated } = fixture({ readError: new Error("Read failed") });
  const result = await complete(six);
  assert.equal(result.success, false);
  assert.equal(result.retryable, true);
  assert.ok(result.error);
  assert.deepEqual(writes, []);
  assert.deepEqual(invalidated, []);
});

test("a failed write does not report completion or unlock lesson 7", async (t) => {
  t.mock.method(console, "error", () => {});
  const { complete, writes, invalidated } = fixture({ writeError: new Error("Write failed") });
  const result = await complete(six);
  assert.equal(result.success, false);
  assert.equal(result.retryable, true);
  assert.ok(result.error);
  assert.equal((await complete(seven)).success, false);
  assert.deepEqual(writes, [[studentId, six.id]]);
  assert.deepEqual(invalidated, []);
});

const { isFinalVideoFrame, saveWithRetry } = compile("lib/lesson-completion.ts")({});

test("only the final half second and last percent can replace a missing ended event", () => {
  for (const [position, duration] of [[152, 153.6], [0, 0], [1, Infinity], [NaN, 153.6], [10, 9], [9.6, 10]]) {
    assert.equal(isFinalVideoFrame(position, duration), false);
  }
  assert.equal(isFinalVideoFrame(153.4, 153.6), true);
  assert.equal(isFinalVideoFrame(332.2, 332.2), true);
});

test("one transient database failure is retried", async () => {
  let count = 0;
  const result = await saveWithRetry(async () => ++count === 1
    ? { success: false, error: "database", retryable: true }
    : { success: true }, 0);
  assert.equal(count, 2);
  assert.equal(result.success, true);
});

test("two dropped responses leave a visible error and allow a fresh attempt", async () => {
  let count = 0;
  const save = async () => {
    if (++count <= 2) throw new Error("offline");
    return { success: true };
  };
  const failed = await saveWithRetry(save, 0);
  assert.equal(count, 2);
  assert.equal(failed.success, false);
  assert.ok(failed.error);
  assert.equal((await saveWithRetry(save, 0)).success, true);
  assert.equal(count, 3);
});

test("access decisions are never automatically retried", async () => {
  const denied = { success: false, error: "no access" };
  let count = 0;
  assert.equal(await saveWithRetry(async () => { count++; return denied; }, 0), denied);
  assert.equal(count, 1);
});

test("an empty action response can be recovered without reporting a false success", async () => {
  let count = 0;
  const result = await saveWithRetry(async () => ++count === 1 ? undefined : { success: true }, 0);
  assert.equal(result.success, true);
  assert.equal(count, 2);
});

test("a stalled request stops the spinner without queueing a duplicate", async () => {
  let count = 0;
  const result = await saveWithRetry(() => {
    count++;
    return new Promise(() => {});
  }, 0, 5);
  assert.equal(count, 1);
  assert.equal(result.success, false);
  assert.ok(result.error);
});

test("failed progress queries never appear as an empty course or successful write", async (t) => {
  t.mock.method(console, "error", () => {});
  const query = {
    select() { return this; },
    eq() { return this; },
    in: async () => ({ data: null, error: { code: "offline" } }),
    upsert() { return this; },
    single: async () => ({ data: null, error: null }),
  };
  const progress = compile("lib/progress.ts")({
    "@/lib/supabase/server": { createClient: async () => ({ from: () => query }) },
  });
  await assert.rejects(() => progress.getProgressByLessonIds(studentId, [five.id]));
  assert.ok((await progress.upsertLessonProgress(studentId, six.id)).error);
});

test("explicit module grants keep admin and student lesson states in sync", async () => {
  const modules = [{ id: 42, order_index: 1 }, { id: 43, order_index: 2 }];
  const tables = {
    modules,
    lessons: [...lessons, { ...five, id: 205, module_id: 43 }],
    progress: [{ lesson_id: five.id, watched: true }],
  };
  const db = {
    from(table) {
      return {
        select() { return this; },
        eq() { return this; },
        in() { return this; },
        order() { return this; },
        data: tables[table],
      };
    },
  };
  const { buildAdminStudentProgressDetail } = compile("lib/admin/progress.ts")({
    "@/lib/admin/access": { requireAdmin: async () => ({}) },
    "@/lib/admin/module-access": { getStudentModuleAccessIdsAdmin: async () => new Set([42]) },
    "@/lib/admin/exams": { getExamSummariesByModuleForStudent: async () => new Map() },
    "@/lib/supabase/service": { createServiceClient: () => db },
    "@/lib/lesson-gate": loadGate({ "@/lib/progress": {} }),
    "@/lib/student-course-data": compile("lib/student-course-data.ts")({ "@/lib/supabase/server": {} }),
  });
  const result = await buildAdminStudentProgressDetail(studentId, 2);
  assert.deepEqual(result.modules[0].lessons.map(l => l.status), ["completed", "available", "locked"]);
  assert.equal(result.modules[1].lessons[0].status, "not-assigned");
});
