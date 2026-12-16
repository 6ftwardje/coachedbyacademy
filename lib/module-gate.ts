import type { Module } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";
import { getPublishedModules } from "@/lib/modules";
import { ALL_MODULES_ACCESS_LEVEL } from "@/lib/admin/constants";

export type StudentModuleAccessScope = {
  hasExplicitAccess: boolean;
  hasAllModulesAccess: boolean;
  moduleIds: Set<number>;
};

export async function getStudentModuleAccessScope(
  studentId: string
): Promise<StudentModuleAccessScope> {
  const supabase = await createClient();
  const [
    { data: moduleAccessData, error: moduleAccessError },
    { data: studentData, error: studentError },
  ] = await Promise.all([
    supabase
      .from("student_module_access")
      .select("module_id")
      .eq("student_id", studentId),
    supabase
      .from("students")
      .select("access_level")
      .eq("id", studentId)
      .maybeSingle(),
  ]);

  // No grants means default access. A failed read is never an empty grant list.
  if (moduleAccessError || studentError || !studentData) {
    throw new Error("De moduletoegang kon niet worden gecontroleerd.");
  }

  const moduleIds = new Set(
    (moduleAccessData ?? []).map((row) => Number(row.module_id))
  );
  return {
    hasExplicitAccess: moduleIds.size > 0,
    hasAllModulesAccess:
      Number(studentData?.access_level ?? 1) >= ALL_MODULES_ACCESS_LEVEL,
    moduleIds,
  };
}

export async function getVisibleModulesForStudent(
  studentId: string,
  modules: Module[]
): Promise<Module[]> {
  const scope = await getStudentModuleAccessScope(studentId);
  if (!scope.hasExplicitAccess) return modules;
  return modules.filter((module) => scope.moduleIds.has(module.id));
}

/**
 * For each module (by order_index), determine whether the student can open it.
 * Level 2+ grants every visible module directly. Explicit module grants also bypass
 * the exam sequence for the selected modules. Level 1 without explicit grants follows
 * the regular flow: module N+1 requires a passed exam for module N.
 * Returns a map: moduleId -> boolean (true = can access).
 */
export async function getModuleAccessMap(
  studentId: string,
  modules: Module[],
  scope?: StudentModuleAccessScope
): Promise<Map<number, boolean>> {
  const map = new Map<number, boolean>();
  if (modules.length === 0) return map;

  const ordered = [...modules].sort((a, b) => a.order_index - b.order_index);
  const accessScope = scope ?? (await getStudentModuleAccessScope(studentId));

  if (accessScope.hasAllModulesAccess || accessScope.hasExplicitAccess) {
    for (const mod of ordered) {
      map.set(
        mod.id,
        !accessScope.hasExplicitAccess || accessScope.moduleIds.has(mod.id)
      );
    }
    return map;
  }

  const supabase = await createClient();
  const { data: results, error: resultsError } = await supabase
    .from("exam_results")
    .select("exam_id, passed")
    .eq("student_id", studentId)
    .eq("passed", true);

  if (resultsError) throw new Error("De toetsresultaten konden niet worden opgehaald.");
  const passedExamIds = new Set(
    (results ?? []).map((r: { exam_id: number }) => r.exam_id)
  );

  // We need "passed exam for module with order_index K" to unlock "module with order_index K+1"
  const examIdByModuleId = new Map<number, number>();
  const { data: exams, error: examsError } = await supabase
    .from("exams")
    .select("id, module_id")
    .eq("is_published", true)
    .in(
      "module_id",
      ordered.map((m) => m.id)
    );
  if (examsError) throw new Error("De toetsen konden niet worden opgehaald.");
  for (const e of exams ?? []) {
    const row = e as { id: number; module_id: number };
    examIdByModuleId.set(row.module_id, row.id);
  }

  for (let i = 0; i < ordered.length; i++) {
    const mod = ordered[i];
    if (i === 0) {
      map.set(mod.id, true);
    } else {
      const prevModule = ordered[i - 1];
      const prevExamId = examIdByModuleId.get(prevModule.id);
      const prevPassed = prevExamId ? passedExamIds.has(prevExamId) : false;
      map.set(mod.id, prevPassed);
    }
  }
  return map;
}

export function canAccessModule(
  moduleId: number,
  accessMap: Map<number, boolean>
): boolean {
  return accessMap.get(moduleId) === true;
}

export async function canStudentAccessModule(
  studentId: string,
  moduleId: number
): Promise<boolean> {
  const modules = await getPublishedModules();
  const accessMap = await getModuleAccessMap(studentId, modules);
  return canAccessModule(moduleId, accessMap);
}
