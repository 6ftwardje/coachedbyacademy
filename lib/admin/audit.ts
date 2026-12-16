import type { Student } from "@/lib/types";

/**
 * Only log account, access and progress changes. Keep emails and arbitrary metadata out.
 * Call from admin mutations after successful writes.
 */
export function logAdminAction(
  event: string,
  payload: {
    actorStudentId: string;
    targetStudentId?: string;
    metadata?: Record<string, unknown>;
  }
) {
  if (
    event.startsWith("progress.") ||
    event === "student.deleted" ||
    event === "student.module_access_updated" ||
    event === "student.access_level_updated"
  ) {
    console.info(event, {
      actorStudentId: payload.actorStudentId,
      targetStudentId: payload.targetStudentId,
      moduleId: payload.metadata?.moduleId,
      moduleIds: payload.metadata?.module_ids,
      accessLevel: payload.metadata?.access_level,
    });
  }
}

export function formatActorLabel(student: Student): string {
  return student.name?.trim() || student.email;
}
