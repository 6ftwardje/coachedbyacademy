"use server";

import { revalidatePath } from "next/cache";
import { ensureCurrentStudent } from "@/lib/students";
import { upsertLessonProgress } from "@/lib/progress";
import { getLessonById, getPublishedLessonsByModuleId } from "@/lib/lessons";
import { getLessonStatuses } from "@/lib/lesson-gate";
import { canStudentAccessModule } from "@/lib/module-gate";
import type { CompletionResult } from "@/lib/lesson-completion";

export async function markLessonComplete(
  lessonId: number,
  expectedStudentId: string
): Promise<CompletionResult> {
  if (!Number.isSafeInteger(lessonId) || lessonId <= 0) {
    return { success: false, error: "Ongeldige les." };
  }

  try {
    const { student, error: studentError } = await ensureCurrentStudent();
    if (studentError || !student || student.id !== expectedStudentId) {
      return {
        success: false,
        error: "Controleer of je nog met hetzelfde account bent aangemeld.",
      };
    }

    const lesson = await getLessonById(lessonId);
    if (!lesson) {
      return { success: false, error: "Deze les is niet meer beschikbaar." };
    }

    const [allowed, lessons] = await Promise.all([
      canStudentAccessModule(student.id, lesson.module_id),
      getPublishedLessonsByModuleId(lesson.module_id),
    ]);
    if (!allowed) {
      return { success: false, error: "Je hebt geen toegang tot deze module." };
    }

    // Repeat the page's check here. Access or lesson order may have changed
    // while the player was open. A lost response must also be safe to retry.
    const statuses = await getLessonStatuses(student.id, lessons);
    const status = statuses.get(lesson.id);
    if (status !== "available" && status !== "completed") {
      return {
        success: false,
        error: "Open de module en rond eerst de voorgaande les af.",
      };
    }
    if (status === "available") {
      const { error } = await upsertLessonProgress(student.id, lessonId);
      if (error) throw error;
    }

    revalidatePath(`/lessons/${lesson.slug}`);
    revalidatePath("/modules/[slug]", "page");
    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    console.error("lesson.progress.save_failed", { lessonId });
    return {
      success: false,
      retryable: true,
      error: "We konden je voortgang niet bevestigen. Controleer je verbinding en probeer opnieuw.",
    };
  }
}
