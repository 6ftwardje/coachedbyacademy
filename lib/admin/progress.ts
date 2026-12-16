import { createServiceClient } from "@/lib/supabase/service";
import type { Lesson, Module } from "@/lib/types";
import { getLessonStatusesFromProgress } from "@/lib/lesson-gate";
import {
  buildCourseModuleAccessMap,
  getCourseProgressMap,
  getStudentAccessScope,
  type StudentCourseData,
} from "@/lib/student-course-data";
import { getExamSummariesByModuleForStudent } from "@/lib/admin/exams";
import { getStudentModuleAccessIdsAdmin } from "@/lib/admin/module-access";
import { requireAdmin } from "@/lib/admin/access";
import type {
  AdminLessonProgressRow,
  AdminModuleProgressBlock,
  AdminStudentProgressOverview,
} from "@/lib/admin/types";

const ADMIN_MODULE_SELECT =
  "id, title, slug, description, short_description, order_index, thumbnail_url, icon_url, is_published, created_at, updated_at";

const ADMIN_LESSON_SELECT =
  "id, module_id, title, slug, description, takeaway, action_items, video_url, video_provider, video_duration_seconds, thumbnail_url, mux_asset_id, mux_playback_id, mux_playback_policy, mux_status, mux_upload_id, mux_error_message, order_index, is_published, created_at, updated_at";

/**
 * Load published curriculum + progress for a student (admin).
 */
export async function buildAdminStudentProgressDetail(
  studentId: string,
  accessLevel: number
): Promise<{
  overview: AdminStudentProgressOverview;
  modules: AdminModuleProgressBlock[];
  explicitModuleAccessIds: number[];
}> {
  await requireAdmin();

  if (process.env.NODE_ENV === "test") {
    return {
      overview: {
        totalLessonsPublished: 0,
        completedLessons: 0,
        modulesPassedExams: 0,
        totalModulesWithExam: 0,
      },
      modules: [],
      explicitModuleAccessIds: [],
    };
  }

  const db = createServiceClient();

  const [{ data: modRows, error: modulesError }, explicitAccess] = await Promise.all([
    db
      .from("modules")
      .select(ADMIN_MODULE_SELECT)
      .eq("is_published", true)
      .order("order_index", { ascending: true }),
    getStudentModuleAccessIdsAdmin(studentId),
  ]);
  if (modulesError) throw new Error(modulesError.message);

  const modules = (modRows ?? []) as Module[];
  const moduleIds = modules.map((m) => m.id);

  const { data: lessonRows, error: lessonsError } =
    moduleIds.length > 0
      ? await db
          .from("lessons")
          .select(ADMIN_LESSON_SELECT)
          .eq("is_published", true)
          .in("module_id", moduleIds)
          .order("order_index", { ascending: true })
      : { data: [], error: null };
  if (lessonsError) throw new Error(lessonsError.message);

  const publishedLessons = (lessonRows ?? []) as Lesson[];
  const lessonsByModule = new Map<number, Lesson[]>();
  for (const lesson of publishedLessons) {
    const list = lessonsByModule.get(lesson.module_id) ?? [];
    list.push(lesson);
    lessonsByModule.set(lesson.module_id, list);
  }

  const allLessonIds = publishedLessons.map((lesson) => lesson.id);

  const [progressResult, examByModule] = await Promise.all([
    allLessonIds.length > 0
      ? db
          .from("progress")
          .select("lesson_id, watched, watched_at")
          .eq("student_id", studentId)
          .in("lesson_id", allLessonIds)
      : { data: [], error: null },
    getExamSummariesByModuleForStudent(studentId, moduleIds),
  ]);

  if (progressResult.error) throw new Error(progressResult.error.message);

  // The service client also sees hidden modules and unpublished exams.
  // Keep the full history, but apply the student's rules to current access.
  const exams = [...examByModule.values()].filter(({ exam }) => exam.is_published);
  const course: StudentCourseData = {
    accessLevel,
    moduleAccessIds: [...explicitAccess],
    modules,
    lessons: publishedLessons,
    exams: exams.map(({ exam }) => exam),
    passedExamIds: exams.filter((item) => item.hasPassed).map(({ exam }) => exam.id),
    progress: progressResult.data ?? [],
  };
  const scope = getStudentAccessScope(course);
  const access = buildCourseModuleAccessMap(
    modules, scope, course.exams, new Set(course.passedExamIds)
  );
  const progressByLesson = getCourseProgressMap(course.progress);

  let completedLessons = 0;
  let totalLessonsPublished = 0;
  let modulesPassedExams = 0;
  let totalModulesWithExam = 0;

  const blocks: AdminModuleProgressBlock[] = [];

  for (const mod of modules) {
    const rawLessons = lessonsByModule.get(mod.id) ?? [];
    totalLessonsPublished += rawLessons.length;

    const statuses = getLessonStatusesFromProgress(rawLessons, progressByLesson);
    const lessons = rawLessons.map((lesson): AdminLessonProgressRow => {
      const pr = progressByLesson.get(lesson.id);
      const watched = pr?.watched === true;
      if (watched) completedLessons += 1;
      return {
        lesson,
        status: access.get(mod.id)
          ? statuses.get(lesson.id) ?? "locked"
          : scope.hasExplicitAccess ? "not-assigned" : "module-locked",
        watched,
        watchedAt: pr?.watched_at ?? null,
      };
    });

    const completedCount = lessons.filter((l) => l.watched).length;
    const examSummary = examByModule.get(mod.id) ?? null;
    if (examSummary) {
      totalModulesWithExam += 1;
      if (examSummary.hasPassed) modulesPassedExams += 1;
    }

    blocks.push({
      module: mod,
      lessons,
      completedCount,
      totalLessons: lessons.length,
      examSummary,
    });
  }

  return {
    overview: {
      totalLessonsPublished,
      completedLessons,
      modulesPassedExams,
      totalModulesWithExam,
    },
    modules: blocks,
    explicitModuleAccessIds: course.moduleAccessIds,
  };
}

/** Mark every published lesson in the module as watched; does not touch exam_results. */
export async function markStudentModuleComplete(
  studentId: string,
  moduleId: number
): Promise<{ error: string | null }> {
  await requireAdmin();

  if (process.env.NODE_ENV === "test") {
    return { error: null };
  }

  const db = createServiceClient();
  const { data: lessons, error: le } = await db
    .from("lessons")
    .select("id")
    .eq("module_id", moduleId)
    .eq("is_published", true);

  if (le) return { error: le.message };
  const ids = (lessons ?? []).map((l) => (l as { id: number }).id);
  if (ids.length === 0) return { error: null };

  const now = new Date().toISOString();
  const rows = ids.map((lessonId) => ({
    student_id: studentId,
    lesson_id: lessonId,
    watched: true,
    watched_at: now,
  }));

  const { error } = await db.from("progress").upsert(rows, {
    onConflict: "student_id,lesson_id",
      ignoreDuplicates: false,
  });

  if (error) return { error: error.message };
  return { error: null };
}

/**
 * Remove lesson progress for this module only (lesson rows deleted).
 * Exam results for the module exam are left unchanged.
 */
export async function resetStudentModuleLessonProgress(
  studentId: string,
  moduleId: number
): Promise<{ error: string | null }> {
  await requireAdmin();

  if (process.env.NODE_ENV === "test") {
    return { error: null };
  }

  const db = createServiceClient();
  const { data: lessons, error: le } = await db
    .from("lessons")
    .select("id")
    .eq("module_id", moduleId);

  if (le) return { error: le.message };
  const ids = (lessons ?? []).map((l) => (l as { id: number }).id);
  if (ids.length === 0) return { error: null };

  const { error } = await db
    .from("progress")
    .delete()
    .eq("student_id", studentId)
    .in("lesson_id", ids);

  if (error) return { error: error.message };
  return { error: null };
}

/** Delete all progress rows for the student (all modules). Does not touch exam_results. */
export async function resetStudentAllLessonProgress(
  studentId: string
): Promise<{ error: string | null }> {
  await requireAdmin();

  if (process.env.NODE_ENV === "test") {
    return { error: null };
  }

  const db = createServiceClient();
  const { error } = await db.from("progress").delete().eq("student_id", studentId);
  if (error) return { error: error.message };
  return { error: null };
}

/** Mark all published lessons in the mentorship as watched. Does not affect exam_results. */
export async function markStudentAcademyLessonsComplete(
  studentId: string
): Promise<{ error: string | null }> {
  await requireAdmin();

  if (process.env.NODE_ENV === "test") {
    return { error: null };
  }

  const db = createServiceClient();
  const { data: lessons, error: le } = await db
    .from("lessons")
    .select("id")
    .eq("is_published", true);

  if (le) return { error: le.message };
  const ids = (lessons ?? []).map((l) => (l as { id: number }).id);
  if (ids.length === 0) return { error: null };

  const now = new Date().toISOString();
  const rows = ids.map((lessonId) => ({
    student_id: studentId,
    lesson_id: lessonId,
    watched: true,
    watched_at: now,
  }));

  const { error } = await db.from("progress").upsert(rows, {
    onConflict: "student_id,lesson_id",
    ignoreDuplicates: false,
  });

  if (error) return { error: error.message };
  return { error: null };
}
