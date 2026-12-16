import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureCurrentStudent } from "@/lib/students";
import { getLessonBySlug, getPublishedLessonsByModuleId } from "@/lib/lessons";
import { getModuleById } from "@/lib/modules";
import { canStudentAccessModule } from "@/lib/module-gate";
import { getLessonStatusesFromProgress } from "@/lib/lesson-gate";
import { getProgressByLessonIds } from "@/lib/progress";
import { getExamByModuleId } from "@/lib/exams";
import { VimeoPlayer } from "@/components/VimeoPlayer";
import { LessonAutoCompleteVideo } from "./LessonAutoCompleteVideo";
import { asText } from "@/lib/as-text";
import { PageHeader } from "@/components/layout/PageHeader";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { RightRailCard } from "@/components/layout/RightRailCard";
import { CourseThumbnail } from "@/components/CourseThumbnail";
import { LessonActionList } from "@/components/LessonActionList";
import {
  getLessonActionProgress,
  normalizeLessonActions,
} from "@/lib/lesson-actions";
import type { Exam, Lesson, LessonStatus, Module } from "@/lib/types";
import { timeAsync } from "@/lib/perf";
import { getStudentLessonDetailData } from "@/lib/lesson-detail-data";
import {
  buildCourseModuleAccessMap,
  getCourseExamMap,
  getCourseProgressMap,
  getStudentAccessScope,
} from "@/lib/student-course-data";

type Props = { params: Promise<{ slug: string }> };

function LessonRailRow({
  lessonSlug,
  title,
  orderIndex,
  status,
  isCurrent,
  locked,
  thumbnailUrl,
}: {
  lessonSlug: string;
  title: string;
  orderIndex: number;
  status: LessonStatus;
  isCurrent: boolean;
  locked: boolean;
  thumbnailUrl?: string | null;
}) {
  const label =
    status === "completed"
      ? "Afgerond"
      : status === "available"
        ? "Open"
        : "Vergrendeld";

  if (locked) {
    return (
      <div
        className={`flex items-start gap-3 rounded-xl border border-[var(--border)] px-3 py-2.5 ${
          isCurrent
            ? "bg-[color-mix(in_oklab,var(--card)_88%,var(--muted)_12%)]"
            : "bg-[color-mix(in_oklab,var(--background)_92%,var(--muted)_8%)] opacity-70"
        }`}
      >
        <CourseThumbnail
          src={thumbnailUrl}
          title={title}
          eyebrow={`${orderIndex}`}
          className="h-12 w-16 shrink-0 rounded-lg"
          muted
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--muted)] line-clamp-2">
            {title}
          </div>
          <div className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--muted)] opacity-80">
            {label}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={`/lessons/${lessonSlug}`}
      className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
        isCurrent
          ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)] shadow-sm"
          : "border-[var(--border)] bg-[var(--card)] hover:border-[color-mix(in_oklab,var(--foreground)_30%,var(--border)_70%)]"
      }`}
    >
      <CourseThumbnail
        src={thumbnailUrl}
        title={title}
        eyebrow={`${orderIndex}`}
        className="h-12 w-16 shrink-0 rounded-lg"
        muted={isCurrent}
      />
      <div className="min-w-0">
        <div
          className={`text-sm font-semibold leading-snug line-clamp-2 ${
            isCurrent ? "text-[var(--background)]" : "text-[var(--foreground)]"
          }`}
        >
          {title}
        </div>
        <div
          className={`mt-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] ${
            isCurrent
              ? "text-[color-mix(in_oklab,var(--background)_72%,transparent)]"
              : "text-[var(--muted)]"
          }`}
        >
          {label}
        </div>
      </div>
    </Link>
  );
}

type LessonPageReadData = {
  studentId: string;
  lesson: Lesson;
  allLessons: Lesson[];
  moduleData: Module;
  exam: Exam | null;
  progressMap: Map<number, { watched: boolean; watched_at: string | null }>;
  actionProgress: Map<number, boolean>;
};

async function loadLessonPageDataFromRpc(
  slug: string
): Promise<LessonPageReadData | null> {
  const payload = await timeAsync("[perf] lesson.detail.rpc", () =>
    getStudentLessonDetailData(slug)
  );
  if (!payload) return null;

  const { course, lesson, studentId } = payload;
  const accessScope = getStudentAccessScope(course);
  const passedExamIds = new Set(course.passedExamIds.map(Number));
  const moduleAccessMap = buildCourseModuleAccessMap(
    course.modules,
    accessScope,
    course.exams,
    passedExamIds
  );
  const moduleData = course.modules.find(
    (courseModule) => courseModule.id === lesson.module_id
  );
  const allLessons = course.lessons.filter(
    (courseLesson) => courseLesson.module_id === lesson.module_id
  );

  if (
    !moduleData ||
    moduleAccessMap.get(moduleData.id) !== true ||
    !allLessons.some((courseLesson) => courseLesson.id === lesson.id)
  ) {
    return null;
  }

  return {
    studentId,
    lesson,
    allLessons,
    moduleData,
    exam: getCourseExamMap(course.exams).get(moduleData.id) ?? null,
    progressMap: getCourseProgressMap(course.progress),
    actionProgress: new Map(
      payload.actionProgress.map((item) => [
        Number(item.action_index),
        item.completed === true,
      ])
    ),
  };
}

async function loadLessonPageDataLegacy(
  slug: string
): Promise<LessonPageReadData | null> {
  const parallelDetailReads =
    process.env.PROJECT_SPEED_PARALLEL_DETAIL_READS === "on";
  const { student, lesson } = parallelDetailReads
    ? await timeAsync("[perf] lesson.detail.identity", async () => {
        const [studentResult, lesson] = await Promise.all([
          ensureCurrentStudent(),
          getLessonBySlug(slug),
        ]);
        return { student: studentResult.student, lesson };
      })
    : await (async () => {
        const lesson = await getLessonBySlug(slug);
        const { student } = await ensureCurrentStudent();
        return { student, lesson };
      })();

  if (!lesson || !student) return null;

  const courseData = parallelDetailReads
    ? await timeAsync("[perf] lesson.detail.course", async () => {
        const [canAccessLessonModule, allLessons, moduleData, exam] =
          await Promise.all([
            canStudentAccessModule(student.id, lesson.module_id),
            getPublishedLessonsByModuleId(lesson.module_id),
            getModuleById(lesson.module_id),
            getExamByModuleId(lesson.module_id),
          ]);
        return {
          canAccessLessonModule,
          allLessons,
          moduleData,
          exam,
          progressMap: null,
        };
      })
    : await (async () => {
        const canAccessLessonModule = await canStudentAccessModule(
          student.id,
          lesson.module_id
        );
        const allLessons = await getPublishedLessonsByModuleId(
          lesson.module_id
        );
        const [moduleData, progressMap, exam] = await Promise.all([
          getModuleById(lesson.module_id),
          getProgressByLessonIds(student.id, allLessons.map((item) => item.id)),
          getExamByModuleId(lesson.module_id),
        ]);
        return {
          canAccessLessonModule,
          allLessons,
          moduleData,
          exam,
          progressMap,
        };
      })();

  if (!courseData.canAccessLessonModule || !courseData.moduleData) return null;

  const lessonActions = normalizeLessonActions(lesson.action_items);
  const [progressMap, prefetchedActionProgress] = parallelDetailReads
    ? await timeAsync("[perf] lesson.detail.student-state", () =>
        Promise.all([
          getProgressByLessonIds(
            student.id,
            courseData.allLessons.map((item) => item.id)
          ),
          lessonActions.length > 0
            ? getLessonActionProgress(student.id, lesson.id)
            : Promise.resolve(new Map<number, boolean>()),
        ])
      )
    : [courseData.progressMap!, null];
  const statusMap = getLessonStatusesFromProgress(
    courseData.allLessons,
    progressMap
  );
  const status = statusMap.get(lesson.id) ?? "locked";
  const canAccess = status === "available" || status === "completed";
  const actionProgress = parallelDetailReads
    ? canAccess
      ? prefetchedActionProgress ?? new Map<number, boolean>()
      : new Map<number, boolean>()
    : canAccess && lessonActions.length > 0
      ? await getLessonActionProgress(student.id, lesson.id)
      : new Map<number, boolean>();

  return {
    studentId: student.id,
    lesson,
    allLessons: courseData.allLessons,
    moduleData: courseData.moduleData,
    exam: courseData.exam,
    progressMap,
    actionProgress,
  };
}

async function loadLessonPageData(
  slug: string
): Promise<LessonPageReadData | null> {
  if (process.env.PROJECT_SPEED_LESSON_DETAIL_RPC === "on") {
    try {
      return await loadLessonPageDataFromRpc(slug);
    } catch (error) {
      console.error("loadLessonPageData.rpc", error);
    }
  }

  return loadLessonPageDataLegacy(slug);
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const pageData = await loadLessonPageData(slug);
  if (!pageData) notFound();

  const {
    lesson,
    allLessons,
    moduleData,
    exam,
    progressMap,
    actionProgress,
  } = pageData;
  const statusMap = getLessonStatusesFromProgress(allLessons, progressMap);

  const currentIndex = allLessons.findIndex((l) => l.id === lesson.id);
  const status = statusMap.get(lesson.id) ?? "locked";
  const isCompleted = progressMap.get(lesson.id)?.watched === true;
  const canAccess = status === "available" || status === "completed";

  const prevLesson =
    currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;
  const isLastLesson = nextLesson === null && allLessons.length > 0;
  const allLessonsCompleted = allLessons.every(
    (l) => progressMap.get(l.id)?.watched === true
  );
  const examAvailable = !!exam && allLessonsCompleted;
  const lessonNotes = asText(lesson.description);
  const lessonTakeaway = asText(lesson.takeaway);
  const lessonActions = normalizeLessonActions(lesson.action_items);
  const deferMuxUntilPlay =
    process.env.PROJECT_SPEED_DEFER_LESSON_MUX === "on";

  if (!canAccess) {
    const requiredLesson = allLessons
      .slice(0, currentIndex)
      .reverse()
      .find((item) => statusMap.get(item.id) === "available");
    return (
      <div>
        <PageHeader
          breadcrumbs={[
            { label: "Mentorship", href: "/modules" },
            { label: moduleData.title, href: `/modules/${moduleData.slug}` },
            { label: "Les" },
          ]}
          eyebrow="Toegang"
          title="Deze les is nog vergrendeld"
          description={requiredLesson
            ? `Ga verder met les ${requiredLesson.order_index} · ${requiredLesson.title}. Elke afgeronde les opent de volgende.`
            : "Rond eerst de vorige les in deze module af om verder te gaan."}
        />
        <div className="flex flex-wrap justify-center gap-3 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 sm:p-10">
          {requiredLesson && (
            <Link href={`/lessons/${requiredLesson.slug}`} className="cb-btn cb-btn-primary">
              Naar les {requiredLesson.order_index}
            </Link>
          )}
          <Link
            href={`/modules/${moduleData.slug}`}
            className="cb-btn cb-btn-secondary"
          >
            Terug naar module
          </Link>
        </div>
      </div>
    );
  }

  const rail = (
    <>
      <RightRailCard title="Module">
        <Link
          href={`/modules/${moduleData.slug}`}
          className="text-sm font-semibold text-[var(--foreground)] underline-offset-2 hover:underline"
        >
          {moduleData.title}
        </Link>
        <p className="mt-2 cb-caption">
          Module {moduleData.order_index} · Les {lesson.order_index} van{" "}
          {allLessons.length}
        </p>
      </RightRailCard>

      <RightRailCard title="Lessen">
        <div className="space-y-2">
          {allLessons.map((l) => {
            const st = statusMap.get(l.id) ?? "locked";
            const locked = st === "locked";
            return (
              <LessonRailRow
                key={l.id}
                lessonSlug={l.slug}
                title={l.title}
                orderIndex={l.order_index}
                status={st}
                isCurrent={l.id === lesson.id}
                locked={locked}
                thumbnailUrl={l.thumbnail_url}
              />
            );
          })}
        </div>
      </RightRailCard>

      <RightRailCard title="Focus">
        <p className="cb-caption leading-relaxed">
          Neem één les tegelijk door. Bekijk de video rustig en werk daarna je
          opdrachten af.
        </p>
      </RightRailCard>
    </>
  );

  const main = (
    <>
      <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)] shadow-[0_1px_0_rgba(28,25,23,0.04)] dark:shadow-[0_1px_0_rgba(255,255,255,0.06)]">
        <div className="p-4 sm:p-5">
          {isCompleted ? (
            <VimeoPlayer
              videoUrl={lesson.video_url}
              videoProvider={lesson.video_provider}
              muxPlaybackId={lesson.mux_playback_id}
              muxPlaybackPolicy={lesson.mux_playback_policy}
              title={lesson.title}
              deferMuxUntilPlay={deferMuxUntilPlay}
            />
          ) : (
            <LessonAutoCompleteVideo
              key={`${pageData.studentId}:${lesson.id}`}
              studentId={pageData.studentId}
              lessonId={lesson.id}
              videoUrl={lesson.video_url}
              videoProvider={lesson.video_provider}
              muxPlaybackId={lesson.mux_playback_id}
              muxPlaybackPolicy={lesson.mux_playback_policy}
              title={lesson.title}
              deferMuxUntilPlay={deferMuxUntilPlay}
            />
          )}
        </div>
      </section>

      {lessonTakeaway && (
        <section className="rounded-3xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_88%,var(--muted)_12%)] p-5 sm:p-6">
          <div className="cb-eyebrow">Belangrijkste inzicht</div>
          <p className="mt-3 cb-body font-medium text-[var(--foreground)]">
            {lessonTakeaway}
          </p>
        </section>
      )}

      {lessonNotes && (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
          <div className="cb-eyebrow">Over deze les</div>
          <p className="mt-3 cb-body">{lessonNotes}</p>
        </section>
      )}

      {lessonActions.length > 0 && (
        <LessonActionList
          lessonId={lesson.id}
          actions={lessonActions}
          initialCompleted={Object.fromEntries(actionProgress)}
        />
      )}

      {isCompleted && (
        <div role="status">
          <span className="cb-badge cb-badge-completed">Afgerond</span>
        </div>
      )}

      <nav
        className="flex flex-col gap-4 border-t border-[var(--border)] pt-8 sm:flex-row sm:items-center sm:justify-between"
        aria-label="Navigatie tussen lessen"
      >
        <div>
          {prevLesson && statusMap.get(prevLesson.id) !== "locked" ? (
            <Link
              href={`/lessons/${prevLesson.slug}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
            >
              ← Vorige: {prevLesson.title}
            </Link>
          ) : (
            <span className="text-sm text-[var(--muted)] opacity-80">Geen vorige les</span>
          )}
        </div>
        <div className="text-right">
          {nextLesson && statusMap.get(nextLesson.id) === "locked" ? (
            <p className="cb-caption">
              Les {nextLesson.order_index} komt vrij zodra deze les is afgerond.
            </p>
          ) : nextLesson ? (
            <Link
              href={`/lessons/${nextLesson.slug}`}
              className="cb-btn cb-btn-primary inline-flex"
            >
              Volgende: {nextLesson.title}
            </Link>
          ) : isLastLesson && examAvailable ? (
            <Link
              href={`/modules/${moduleData.slug}/exam`}
              className="cb-btn cb-btn-primary inline-flex"
            >
              Start de moduletoets
            </Link>
          ) : isLastLesson ? (
            <p className="text-sm text-[var(--muted)]">
              Rond deze les af om de moduletoets vrij te spelen.
            </p>
          ) : (
            <span className="text-sm text-[var(--muted)] opacity-80">Geen volgende les</span>
          )}
        </div>
      </nav>
    </>
  );

  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: "Mentorship", href: "/modules" },
          { label: moduleData.title, href: `/modules/${moduleData.slug}` },
          { label: lesson.title },
        ]}
        eyebrow={`Module ${moduleData.order_index} · Les ${lesson.order_index}`}
        title={lesson.title}
        meta={
          <span className="cb-caption">
            {lesson.order_index} van {allLessons.length}
          </span>
        }
      />
      <AppPageLayout main={main} rail={rail} />
    </div>
  );
}
