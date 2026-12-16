import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFunction } from "node:vm";
import ts from "typescript";

const path = "app/actions/admin/delete-student.ts";
const { outputText } = ts.transpileModule(readFileSync(new URL("../../" + path, import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const run = compileFunction(outputText, ["exports", "require", "process", "console"], { filename: path });
const actor = { id: "11111111-1111-4111-8111-111111111111", auth_user_id: "auth-admin" };
const student = {
  id: "22222222-2222-4222-8222-222222222222", auth_user_id: "auth-student",
  email: "student@example.test", access_level: 2,
};
const redirected = new Error("Next redirect");

function fixture({
  target = student, authId = actor.auth_user_id, env = "production",
  requireAdmin = async () => ({ actorStudent: actor }),
  response = { data: { success: true, student_id: student.id } },
} = {}) {
  const rpc = [];
  const effects = [];
  const dependencies = {
    "@/lib/admin/access": { requireAdmin },
    "@/lib/students": { getCurrentAuthUser: async () => ({ user: authId && { id: authId } }) },
    "@/lib/admin/students": { getStudentByIdAdmin: async () => target },
    "@/lib/supabase/service": { createServiceClient: () => ({
      async rpc(...args) {
        rpc.push(args);
        if (response instanceof Error) throw response;
        return response;
      },
    }) },
    "@/lib/admin/audit": { logAdminAction: (...args) => effects.push(args) },
    "next/cache": { revalidatePath: (path) => effects.push(["revalidate", path]) },
    "next/navigation": {
      RedirectType: { replace: "replace" },
      redirect(...args) { effects.push(["redirect", ...args]); throw redirected; },
    },
  };
  // Isolate the action's test-mode guard without changing the runner's environment.
  const exports = {};
  run(exports, (name) => {
    assert.ok(Object.hasOwn(dependencies, name), "Unexpected import: " + name);
    return dependencies[name];
  }, { env: { NODE_ENV: env } }, { error() {} });
  return { remove: exports.adminDeleteStudent, rpc, effects };
}

test("the admin guard must pass before any deletion", async () => {
  const { remove, rpc, effects } = fixture({ requireAdmin: async () => { throw new Error("denied"); } });
  await assert.rejects(remove(student.id, false, student.email), /denied/);
  assert.deepEqual([rpc, effects], [[], []]);
});

for (const [scenario, options, id = student.id, signedIn = true, email = student.email] of [
  ["test mode", { env: "test" }],
  ["own profile", {}, actor.id],
  ["own login", { target: { ...student, auth_user_id: actor.auth_user_id } }],
  ["another admin", { target: { ...student, access_level: 3 } }],
  ["missing profile", { target: null }],
  ["expired session", { authId: null }],
  ["switched session", { authId: "another-login" }],
  ["invalid profile ID", {}, "bad-id"],
  ["unknown login status", {}, student.id, null],
  ["wrong email", {}, student.id, false, "other@example.test"],
]) {
  test(scenario + " prevents the deletion RPC", async () => {
    const { remove, rpc, effects } = fixture(options);
    assert.ok((await remove(id, signedIn, email)).error);
    assert.deepEqual([rpc, effects], [[], []]);
  });
}

for (const [scenario, response] of [
  ["RPC error", { error: { code: "offline" } }],
  ["lost response", new Error("offline")],
  ["missing payload", { data: null }],
  ["wrong student", { data: { success: true, student_id: actor.id } }],
  ["invalid success flag", { data: { success: "true", student_id: student.id } }],
  ["changed profile", { data: { success: false, reason: "changed" } }],
  ["linked content", { data: { success: false, reason: "linked_content" } }],
]) {
  test(scenario + " never retries or reports a deletion", async () => {
    const { remove, rpc, effects } = fixture({ response });
    assert.ok((await remove(student.id, false, student.email)).error);
    assert.equal(rpc.length, 1);
    assert.deepEqual(effects, []);
  });
}

for (const [level, signedIn] of [[1, false], [2, true]]) {
  test("confirmed level " + level + " deletion audits, revalidates and redirects once", async () => {
    const { remove, rpc, effects } = fixture({ target: { ...student, access_level: level } });
    await assert.rejects(remove(student.id, signedIn, " STUDENT@Example.Test "), (e) => e === redirected);
    assert.deepEqual(rpc, [["delete_student_account", {
      p_actor_auth_id: actor.auth_user_id, p_student_id: student.id,
      p_confirmation_email: student.email, p_expected_signed_in: signedIn,
    }]]);
    assert.deepEqual(effects, [
      ["student.deleted", { actorStudentId: actor.id, targetStudentId: student.id }],
      ["revalidate", "/admin/students"],
      ["revalidate", "/admin/students/" + student.id],
      ["redirect", "/admin/students?deleted=1", "replace"],
    ]);
  });
}
