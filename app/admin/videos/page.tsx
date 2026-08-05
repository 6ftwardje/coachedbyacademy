import { AdminContentManager } from "@/components/admin/AdminContentManager";
import { listModuleVideoBlocksAdmin } from "@/lib/admin/videos";

export default async function AdminVideosPage() {
  const blocks = await listModuleVideoBlocksAdmin();
  const lessons = blocks.flatMap((block) => block.lessons);

  const readyCount = lessons.filter(
    (lesson) =>
      lesson.video_provider === "mux" && lesson.mux_status === "ready",
  ).length;
  const processingCount = lessons.filter(
    (lesson) =>
      lesson.video_provider === "mux" && lesson.mux_status === "preparing",
  ).length;

  return (
    <div className="flex min-h-0 flex-col lg:h-full">
      <header className="mb-3 flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[var(--foreground)] lg:text-[2rem]">
            Modules, lessons & media
          </h1>
          <p className="mt-1 hidden text-sm text-[var(--muted)] sm:block">
            Manage curriculum structure, lesson metadata and video uploads.
          </p>
        </div>
        <div className="shrink-0 text-xs text-[var(--muted)] sm:pb-0.5 sm:text-right">
            {readyCount} ready · {processingCount} processing · {lessons.length}{" "}
            lessons
        </div>
      </header>

      <AdminContentManager blocks={blocks} />
    </div>
  );
}
