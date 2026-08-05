"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  adminCreateLesson,
  adminCreateLessonMuxUpload,
  adminCreateModule,
  adminCreateMuxUpload,
  adminCreateThumbnailUpload,
  adminDeleteLesson,
  adminDeleteModule,
  adminMoveLessonToModule,
  adminRecordMuxUploadFailure,
  adminReorderLessons,
  adminReorderModules,
  adminSyncMuxUpload,
  adminUpdateLesson,
  adminUpdateLessonThumbnail,
  adminUpdateModule,
  adminUpdateModuleThumbnail,
} from "@/app/actions/admin/videos";
import { CourseThumbnail } from "@/components/CourseThumbnail";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  AdminLessonVideoRow,
  AdminModuleVideoBlock,
} from "@/lib/admin/videos";
import type { Module } from "@/lib/types";

type PanelState =
  | { type: "empty" }
  | { type: "create-module" }
  | { type: "create-lesson"; moduleId?: number }
  | { type: "bulk-upload"; moduleId?: number }
  | { type: "edit-module"; module: Module }
  | { type: "edit-lesson"; lesson: AdminLessonVideoRow };

type ConfirmState =
  | { type: "delete-lesson"; lesson: AdminLessonVideoRow }
  | { type: "delete-module"; module: Module; lessonCount: number }
  | null;

type DragState =
  | { type: "module"; moduleId: number }
  | { type: "lesson"; moduleId: number; lessonId: number }
  | null;

type VideoFilter = "all" | "attention" | "processing" | "ready" | "draft";
type MobilePane = "overview" | "details";
type BulkUploadStatus =
  | "queued"
  | "creating"
  | "uploading"
  | "syncing"
  | "complete"
  | "error"
  | "canceled";

type BulkUploadItem = {
  key: string;
  file: File;
  status: BulkUploadStatus;
  progress: number;
  lessonId?: number;
  uploadId?: string;
  error?: string;
};

type ReplacementUploadStatus =
  | "queued"
  | "preparing"
  | "uploading"
  | "syncing"
  | "complete"
  | "error"
  | "canceled";

type ReplacementUploadItem = {
  key: string;
  lessonId: number;
  lessonTitle: string;
  moduleTitle: string;
  file: File;
  status: ReplacementUploadStatus;
  progress: number;
  uploadId?: string;
  uploadComplete?: boolean;
  error?: string;
};

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name:
    | "edit"
    | "trash"
    | "plus"
    | "upload"
    | "refresh"
    | "grip"
    | "chevron"
    | "search";
  className?: string;
}) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": true,
  };

  if (name === "edit") {
    return (
      <svg {...common}>
        <path
          d="m4 16.8-.7 3.9 3.9-.7L18.9 8.3 15.7 5.1 4 16.8Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="m14.6 6.2 3.2 3.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "trash") {
    return (
      <svg {...common}>
        <path
          d="M5 7h14M9 7V5h6v2m-8 0 .8 13h8.4L17 7"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "upload") {
    return (
      <svg {...common}>
        <path
          d="M12 16V4m0 0 4 4m-4-4-4 4M5 17v2a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "refresh") {
    return (
      <svg {...common}>
        <path
          d="M20 6v5h-5M4 18v-5h5M18.4 10A6.5 6.5 0 0 0 7 6.6L4 10m2 4a6.5 6.5 0 0 0 11.4 3.4L20 14"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "grip") {
    return (
      <svg {...common}>
        <path
          d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "chevron") {
    return (
      <svg {...common}>
        <path
          d="m8 10 4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "search") {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="m16 16 4 4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function fieldClass() {
  return "w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none transition focus:border-[color-mix(in_oklab,var(--foreground)_35%,var(--border))]";
}

function iconButtonClass(tone: "normal" | "danger" = "normal") {
  return `inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
    tone === "danger"
      ? "border-red-500/20 text-red-700 hover:bg-red-500/10 dark:text-red-300"
      : "border-[var(--border)] text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--card)_70%,var(--foreground)_6%)] hover:text-[var(--foreground)]"
  }`;
}

function lessonNeedsVideoAttention(lesson: AdminLessonVideoRow): boolean {
  if (lesson.mux_status === "errored") return true;
  if (lesson.video_provider !== "mux") return false;
  const hasPlayableVideo = Boolean(lesson.mux_playback_id || lesson.video_url);
  if (lesson.mux_status === "ready") return !hasPlayableVideo;
  return !lesson.mux_upload_id && !hasPlayableVideo;
}

function statusBadge(lesson: AdminLessonVideoRow) {
  if (lesson.video_provider !== "mux") {
    return <span className="cb-badge cb-badge-locked">Legacy</span>;
  }
  if (
    lesson.mux_status === "ready" &&
    (lesson.mux_playback_id || lesson.video_url)
  ) {
    return <span className="cb-badge cb-badge-completed">Ready</span>;
  }
  if (lesson.mux_status === "errored") {
    return (
      <span className="cb-badge cb-badge-locked">
        {lesson.mux_playback_id ? "Replacement error" : "Error"}
      </span>
    );
  }
  if (lesson.mux_upload_id) {
    return <span className="cb-badge cb-badge-available">Processing</span>;
  }
  return (
    <span className="cb-badge cb-badge-locked">
      {lesson.mux_status === "ready" ? "No playback" : "No video"}
    </span>
  );
}

function putFileWithProgress(
  url: string,
  file: File,
  onProgress: (progress: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open("PUT", url);
    xhr.setRequestHeader(
      "Content-Type",
      file.type || "application/octet-stream",
    );
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      signal?.removeEventListener("abort", abort);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => {
      signal?.removeEventListener("abort", abort);
      reject(new Error("Upload failed before Mux accepted the file."));
    };
    xhr.onabort = () => {
      signal?.removeEventListener("abort", abort);
      reject(new DOMException("Upload canceled.", "AbortError"));
    };
    if (signal?.aborted) {
      reject(new DOMException("Upload canceled.", "AbortError"));
      return;
    }
    signal?.addEventListener("abort", abort, { once: true });
    xhr.send(file);
  });
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function validateVideoFile(file: File): string | null {
  if (file.size <= 0) return `"${file.name}" is empty.`;
  if (file.type && !file.type.startsWith("video/")) {
    return `"${file.name}" is not recognized as a video file.`;
  }
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(bytes < 100 * 1024 * 1024 ? 1 : 0)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function replacementStatusLabel(item: ReplacementUploadItem): string {
  if (item.status === "queued") return "Waiting";
  if (item.status === "preparing") return "Preparing upload";
  if (item.status === "uploading") return `${item.progress}% uploaded`;
  if (item.status === "syncing") return "Finalizing";
  if (item.status === "complete") return "Uploaded · Mux processing";
  if (item.status === "canceled") return "Canceled";
  return item.uploadComplete ? "Upload complete · sync failed" : "Upload failed";
}

function replacementUploadIsActive(item: ReplacementUploadItem): boolean {
  return ["queued", "preparing", "uploading", "syncing"].includes(item.status);
}

function ModuleFields({
  module,
  defaultOrderIndex,
  onThumbnailFileChange,
}: {
  module?: Module;
  defaultOrderIndex?: number;
  onThumbnailFileChange: (file: File | null) => void;
}) {
  return (
    <div className="grid gap-3">
      <ThumbnailField
        title={module?.title ?? "Module thumbnail"}
        currentUrl={module?.thumbnail_url}
        label="Module thumbnail"
        onFileChange={onThumbnailFileChange}
      />
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Title
        </span>
        <input
          name="title"
          defaultValue={module?.title ?? ""}
          required
          className={fieldClass()}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Slug
          </span>
          <input
            name="slug"
            defaultValue={module?.slug ?? ""}
            placeholder="auto from title"
            className={fieldClass()}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Order
          </span>
          <input
            name="order_index"
            type="number"
            min="1"
            defaultValue={module?.order_index ?? defaultOrderIndex ?? ""}
            className={fieldClass()}
          />
        </label>
      </div>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Short description
        </span>
        <input
          name="short_description"
          defaultValue={module?.short_description ?? ""}
          className={fieldClass()}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Description
        </span>
        <textarea
          name="description"
          defaultValue={module?.description ?? ""}
          rows={4}
          className={fieldClass()}
        />
      </label>
      <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2.5">
        <input
          name="is_published"
          type="checkbox"
          defaultChecked={module?.is_published ?? false}
          className="h-4 w-4"
        />
        <span className="text-sm font-semibold text-[var(--foreground)]">
          Published
        </span>
      </label>
    </div>
  );
}

function LessonFields({
  lesson,
  modules,
  defaultModuleId,
  defaultOrderIndex,
  onThumbnailFileChange,
}: {
  lesson?: AdminLessonVideoRow;
  modules: Module[];
  defaultModuleId?: number;
  defaultOrderIndex?: number;
  onThumbnailFileChange: (file: File | null) => void;
}) {
  return (
    <div className="grid gap-3">
      <ThumbnailField
        title={lesson?.title ?? "Lesson thumbnail"}
        currentUrl={lesson?.thumbnail_url}
        label="Lesson thumbnail"
        onFileChange={onThumbnailFileChange}
      />
      <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Module
          </span>
          <select
            name="module_id"
            defaultValue={lesson?.module_id ?? defaultModuleId ?? ""}
            required
            className={fieldClass()}
          >
            <option value="">Choose module</option>
            {modules.map((module) => (
              <option key={module.id} value={module.id}>
                {module.order_index}. {module.title}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Order
          </span>
          <input
            name="order_index"
            type="number"
            min="1"
            defaultValue={lesson?.order_index ?? defaultOrderIndex ?? ""}
            className={fieldClass()}
          />
        </label>
      </div>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Title
        </span>
        <input
          name="title"
          defaultValue={lesson?.title ?? ""}
          required
          className={fieldClass()}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Slug
        </span>
        <input
          name="slug"
          defaultValue={lesson?.slug ?? ""}
          placeholder="auto from title"
          className={fieldClass()}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Description
        </span>
        <textarea
          name="description"
          defaultValue={lesson?.description ?? ""}
          rows={4}
          className={fieldClass()}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Lesson takeaway
        </span>
        <textarea
          name="takeaway"
          defaultValue={lesson?.takeaway ?? ""}
          rows={2}
          className={fieldClass()}
        />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          Lesson actions
        </span>
        <textarea
          name="action_items"
          defaultValue={(lesson?.action_items ?? []).join("\n")}
          rows={5}
          placeholder="One action per line"
          className={fieldClass()}
        />
      </label>
      <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2.5">
        <input
          name="is_published"
          type="checkbox"
          defaultChecked={lesson?.is_published ?? false}
          className="h-4 w-4"
        />
        <span className="text-sm font-semibold text-[var(--foreground)]">
          Published
        </span>
      </label>
    </div>
  );
}

function ThumbnailField({
  title,
  currentUrl,
  label,
  onFileChange,
}: {
  title: string;
  currentUrl?: string | null;
  label: string;
  onFileChange: (file: File | null) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentUrl ?? null,
  );
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreviewUrl(currentUrl ?? null);
  }, [currentUrl]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_86%,var(--card)_14%)]">
      <CourseThumbnail
        src={previewUrl}
        title={title}
        eyebrow="Thumbnail"
        className="aspect-[16/9] w-full"
      />
      <div className="grid gap-3 p-3">
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            {label} URL
          </span>
          <input
            name="thumbnail_url"
            defaultValue={currentUrl ?? ""}
            placeholder="https://..."
            className={fieldClass()}
            onChange={(event) =>
              setPreviewUrl(event.currentTarget.value.trim() || null)
            }
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Upload image
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="block w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--foreground)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--background)]"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0] ?? null;
              onFileChange(file);
              if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
                objectUrlRef.current = null;
              }
              if (!file) {
                setPreviewUrl(currentUrl ?? null);
                return;
              }
              const nextUrl = URL.createObjectURL(file);
              objectUrlRef.current = nextUrl;
              setPreviewUrl(nextUrl);
            }}
          />
        </label>
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          JPG, PNG, WebP, or AVIF. Best crop: 16:9.
        </p>
      </div>
    </div>
  );
}

function UploadProgress({
  progress,
  onCancel,
}: {
  progress: number | null;
  onCancel?: () => void;
}) {
  if (progress === null) return null;
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_88%,var(--card)_12%)] p-3">
      <div className="h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--border)_70%,transparent)]">
        <div
          className="h-full rounded-full bg-[var(--foreground)] transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[var(--muted)]">
          {progress}% uploaded
        </p>
        {onCancel ? (
          <button
            type="button"
            className="text-xs font-bold text-red-700 hover:underline dark:text-red-300"
            onClick={onCancel}
          >
            Cancel upload
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ReplacementUploadQueuePanel({
  items,
  activeKey,
  onClose,
  onCancel,
  onRetry,
  onRemove,
  onClearFinished,
}: {
  items: ReplacementUploadItem[];
  activeKey: string | null;
  onClose: () => void;
  onCancel: (item: ReplacementUploadItem) => void;
  onRetry: (item: ReplacementUploadItem) => void;
  onRemove: (item: ReplacementUploadItem) => void;
  onClearFinished: () => void;
}) {
  const finishedCount = items.filter(
    (item) => item.status === "complete" || item.status === "canceled",
  ).length;

  return (
    <div className="absolute inset-0 z-30 flex min-h-0 flex-col bg-[var(--card)]">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div>
          <div className="cb-eyebrow">Background uploads</div>
          <h2 className="mt-1 text-lg font-semibold text-[var(--foreground)]">
            Upload queue
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Keep this page open until active uploads finish.
          </p>
        </div>
        <button
          type="button"
          className="rounded-lg px-2 py-1 text-sm font-semibold text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--card)_70%,var(--foreground)_6%)]"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {items.length === 0 ? (
          <div className="p-6">
            <p className="text-sm font-semibold text-[var(--foreground)]">
              No uploads yet
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Choose a replacement video in any lesson and save it. The upload
              will continue here while you edit other lessons.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]" aria-live="polite">
            {items.map((item) => {
              const isActive = item.key === activeKey;
              const canCancel =
                (!isActive && item.status === "queued") ||
                (isActive && item.status === "uploading");
              const canRetry =
                !isActive &&
                (item.status === "error" || item.status === "canceled");
              const canRemove = !replacementUploadIsActive(item) && !isActive;
              const hasError =
                item.status === "error" || item.status === "canceled";

              return (
                <div key={item.key} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {item.lessonTitle}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                        {item.moduleTitle} · {item.file.name} ·{" "}
                        {formatFileSize(item.file.size)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[0.68rem] font-bold ${
                        hasError
                          ? "bg-red-500/10 text-red-700 dark:text-red-300"
                          : item.status === "complete"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] text-[var(--muted)]"
                      }`}
                    >
                      {replacementStatusLabel(item)}
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--border)_70%,transparent)]">
                    <div
                      className={`h-full transition-[width] duration-200 ${hasError ? "bg-red-500" : "bg-[var(--foreground)]"}`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>

                  {item.error ? (
                    <p className="mt-2 break-words text-xs leading-relaxed text-red-700 dark:text-red-300">
                      {item.error}
                    </p>
                  ) : null}

                  {canCancel || canRetry || canRemove ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {canCancel ? (
                        <button
                          type="button"
                          className="cb-btn cb-btn-secondary py-1.5 text-xs"
                          onClick={() => onCancel(item)}
                        >
                          {item.status === "queued" ? "Remove" : "Cancel"}
                        </button>
                      ) : null}
                      {canRetry ? (
                        <button
                          type="button"
                          className="cb-btn cb-btn-primary py-1.5 text-xs"
                          onClick={() => onRetry(item)}
                        >
                          <Icon name="refresh" /> Retry
                        </button>
                      ) : null}
                      {canRemove ? (
                        <button
                          type="button"
                          className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] hover:text-[var(--foreground)]"
                          onClick={() => onRemove(item)}
                        >
                          Dismiss
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {finishedCount > 0 ? (
        <div className="shrink-0 border-t border-[var(--border)] p-3">
          <button
            type="button"
            className="cb-btn cb-btn-secondary w-full justify-center text-sm"
            onClick={onClearFinished}
          >
            Clear finished
          </button>
        </div>
      ) : null}
    </div>
  );
}

function DeleteConfirmModal({
  confirm,
  pending,
  onCancel,
  onConfirm,
}: {
  confirm: NonNullable<ConfirmState>;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (controls.length === 0) return;
        const first = controls[0];
        const last = controls.at(-1)!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300">
            <Icon name="trash" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="delete-confirm-title"
              className="text-lg font-semibold text-[var(--foreground)]"
            >
              {confirm.type === "delete-lesson"
                ? "Delete lesson?"
                : confirm.lessonCount > 0
                  ? "Module has lessons"
                  : "Delete module?"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              {confirm.type === "delete-lesson"
                ? `This will delete "${confirm.lesson.title}" and remove progress rows for this lesson.`
                : confirm.lessonCount > 0
                  ? `Module "${confirm.module.title}" still contains ${confirm.lessonCount} lesson${confirm.lessonCount === 1 ? "" : "s"}. Delete or move those lessons first.`
                  : `This will permanently delete module "${confirm.module.title}".`}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus
            className="cb-btn cb-btn-secondary justify-center text-sm"
            disabled={pending}
            onClick={onCancel}
          >
            Cancel
          </button>
          {confirm.type === "delete-module" &&
          confirm.lessonCount > 0 ? null : (
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={pending}
              onClick={onConfirm}
            >
              <Icon name="trash" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function AdminContentManager({
  blocks,
}: {
  blocks: AdminModuleVideoBlock[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const replacementAbortRef = useRef<AbortController | null>(null);
  const replacementProcessingRef = useRef(false);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [panel, setPanel] = useState<PanelState>({ type: "empty" });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [videoFilter, setVideoFilter] = useState<VideoFilter>("all");
  const [mobilePane, setMobilePane] = useState<MobilePane>("overview");
  const [collapsedModuleIds, setCollapsedModuleIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [bulkQueue, setBulkQueue] = useState<BulkUploadItem[]>([]);
  const [bulkModuleId, setBulkModuleId] = useState<number | null>(null);
  const [replacementQueue, setReplacementQueue] = useState<
    ReplacementUploadItem[]
  >([]);
  const [activeReplacementKey, setActiveReplacementKey] = useState<
    string | null
  >(null);
  const [replacementQueueOpen, setReplacementQueueOpen] = useState(false);
  const [focusVideoInput, setFocusVideoInput] = useState(false);
  const [deletedLessonIds, setDeletedLessonIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [deletedModuleIds, setDeletedModuleIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [dragState, setDragState] = useState<DragState>(null);
  const busy = pending || progress !== null;
  const replacementActiveCount = replacementQueue.filter(
    replacementUploadIsActive,
  ).length;
  const replacementAttentionCount = replacementQueue.filter(
    (item) => item.status === "error" || item.status === "canceled",
  ).length;
  const hasUnfinishedReplacementUploads = replacementQueue.some(
    (item) => item.status !== "complete" && item.status !== "canceled",
  );

  const visibleBlocks = useMemo(
    () =>
      blocks
        .filter((block) => !deletedModuleIds.has(block.module.id))
        .map((block) => ({
          module: block.module,
          lessons: block.lessons.filter(
            (lesson) => !deletedLessonIds.has(lesson.id),
          ),
        })),
    [blocks, deletedLessonIds, deletedModuleIds],
  );
  const modules = useMemo(
    () => visibleBlocks.map((block) => block.module),
    [visibleBlocks],
  );
  const lessons = useMemo(
    () => visibleBlocks.flatMap((block) => block.lessons),
    [visibleBlocks],
  );
  const statusCounts = useMemo(
    () => ({
      ready: lessons.filter(
        (lesson) =>
          lesson.video_provider === "mux" &&
          lesson.mux_status === "ready" &&
          Boolean(lesson.mux_playback_id || lesson.video_url),
      ).length,
      processing: lessons.filter(
        (lesson) =>
          lesson.video_provider === "mux" &&
          lesson.mux_status === "preparing" &&
          !!lesson.mux_upload_id,
      ).length,
      attention: lessons.filter(lessonNeedsVideoAttention).length,
      draft:
        lessons.filter((lesson) => !lesson.is_published).length +
        modules.filter((module) => !module.is_published).length,
    }),
    [lessons, modules],
  );
  const filteredBlocks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    function matchesStatus(lesson: AdminLessonVideoRow): boolean {
      if (videoFilter === "all") return true;
      if (videoFilter === "ready") {
        return (
          lesson.video_provider === "mux" &&
          lesson.mux_status === "ready" &&
          Boolean(lesson.mux_playback_id || lesson.video_url)
        );
      }
      if (videoFilter === "processing") {
        return lesson.mux_status === "preparing" && !!lesson.mux_upload_id;
      }
      if (videoFilter === "attention") {
        return lessonNeedsVideoAttention(lesson);
      }
      return !lesson.is_published;
    }

    return visibleBlocks.flatMap((block) => {
      const moduleMatches =
        !normalizedQuery ||
        block.module.title.toLocaleLowerCase().includes(normalizedQuery) ||
        block.module.slug.toLocaleLowerCase().includes(normalizedQuery);
      const matchingLessons = block.lessons.filter((lesson) => {
        const textMatches =
          moduleMatches ||
          lesson.title.toLocaleLowerCase().includes(normalizedQuery) ||
          lesson.slug.toLocaleLowerCase().includes(normalizedQuery);
        return textMatches && matchesStatus(lesson);
      });
      const moduleDraftMatch =
        videoFilter === "draft" && !block.module.is_published && moduleMatches;
      if (matchingLessons.length === 0 && !moduleDraftMatch) return [];
      return [{ ...block, lessons: matchingLessons }];
    });
  }, [query, videoFilter, visibleBlocks]);
  const filteredLessonCount = useMemo(
    () =>
      filteredBlocks.reduce(
        (total, block) => total + block.lessons.length,
        0,
      ),
    [filteredBlocks],
  );
  const selectedLesson =
    panel.type === "edit-lesson"
      ? (lessons.find((lesson) => lesson.id === panel.lesson.id) ??
        panel.lesson)
      : null;
  const selectedModule =
    panel.type === "edit-module"
      ? (modules.find((module) => module.id === panel.module.id) ??
        panel.module)
      : null;
  const nextModuleOrder = useMemo(
    () => Math.max(0, ...modules.map((module) => module.order_index)) + 1,
    [modules],
  );

  function getNextLessonOrder(moduleId?: number): number | undefined {
    if (!moduleId) return undefined;
    const block = visibleBlocks.find((item) => item.module.id === moduleId);
    return (
      Math.max(
        0,
        ...(block?.lessons ?? []).map((lesson) => lesson.order_index),
      ) + 1
    );
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!focusVideoInput || panel.type !== "edit-lesson") return;
    const frame = window.requestAnimationFrame(() => {
      fileInputRef.current?.focus();
      setFocusVideoInput(false);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusVideoInput, panel.type]);

  useEffect(() => {
    if (!dirty && !busy && !hasUnfinishedReplacementUploads) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [busy, dirty, hasUnfinishedReplacementUploads]);

  useEffect(() => {
    if (!hasUnfinishedReplacementUploads) return;
    const handleLinkNavigation = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) {
        return;
      }
      const destination = new URL(link.href, window.location.href);
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      ) {
        return;
      }
      if (
        !window.confirm(
          "Uploads are still queued or need attention. Leave this page and stop the upload queue?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", handleLinkNavigation, true);
    return () =>
      document.removeEventListener("click", handleLinkNavigation, true);
  }, [hasUnfinishedReplacementUploads]);

  useEffect(() => {
    if (!replacementQueueOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setReplacementQueueOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [replacementQueueOpen]);

  useEffect(() => {
    if (replacementProcessingRef.current || activeReplacementKey) return;
    const nextItem = replacementQueue.find((item) => item.status === "queued");
    if (!nextItem) return;

    replacementProcessingRef.current = true;
    setActiveReplacementKey(nextItem.key);
    void processReplacementUploadItem(nextItem).finally(() => {
      replacementProcessingRef.current = false;
      setActiveReplacementKey(null);
    });
    // The worker is intentionally driven by queue state; the function uses refs
    // and functional state updates so it does not need to be an effect dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeReplacementKey, replacementQueue]);

  useEffect(() => {
    if (!confirm) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) setConfirm(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      window.setTimeout(() => lastFocusedRef.current?.focus(), 0);
    };
  }, [confirm, pending]);

  function resetFeedback() {
    setMessage(null);
    setError(null);
    setProgress(null);
  }

  function resetPanel(nextPanel: PanelState) {
    if (busy) return;
    if (
      dirty &&
      !window.confirm("Discard your unsaved changes and open another item?")
    ) {
      return;
    }
    resetFeedback();
    setThumbnailFile(null);
    setBulkQueue([]);
    setBulkModuleId(null);
    setDirty(false);
    setPanel(nextPanel);
    setMobilePane(nextPanel.type === "empty" ? "overview" : "details");
  }

  function finishPanel(messageText: string) {
    setThumbnailFile(null);
    setDirty(false);
    setPanel({ type: "empty" });
    setMobilePane("overview");
    refresh(messageText);
  }

  function runOperation(operation: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    void operation()
      .catch((operationError: unknown) => {
        setProgress(null);
        setError(
          operationError instanceof Error
            ? operationError.message
            : "Something went wrong. Refresh the page and try again.",
        );
      })
      .finally(() => setPending(false));
  }

  function cancelUpload() {
    uploadAbortRef.current?.abort();
  }

  function refresh(messageText?: string) {
    if (messageText) setMessage(messageText);
    router.refresh();
  }

  function submitForm(
    event: FormEvent<HTMLFormElement>,
    handler: (formData: FormData) => void,
  ) {
    event.preventDefault();
    handler(new FormData(event.currentTarget));
  }

  function moveId(
    ids: number[],
    draggedId: number,
    targetId: number,
  ): number[] {
    const fromIndex = ids.indexOf(draggedId);
    const toIndex = ids.indexOf(targetId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return ids;
    const next = [...ids];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
  }

  function lessonTitleFromFile(file: File): string {
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const title = baseName.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

    return title || "Untitled lesson";
  }

  function updateReplacementItem(
    key: string,
    update: Partial<Omit<ReplacementUploadItem, "key" | "file">>,
  ) {
    setReplacementQueue((current) =>
      current.map((item) => (item.key === key ? { ...item, ...update } : item)),
    );
  }

  function enqueueReplacementUpload(
    lesson: AdminLessonVideoRow,
    file: File,
  ): boolean {
    const alreadyQueued = replacementQueue.some(
      (item) =>
        item.lessonId === lesson.id && replacementUploadIsActive(item),
    );
    if (alreadyQueued) {
      setError(
        `A replacement for "${lesson.title}" is already in the upload queue.`,
      );
      setReplacementQueueOpen(true);
      return false;
    }

    const moduleTitle =
      modules.find((module) => module.id === lesson.module_id)?.title ??
      "Unknown module";
    const key = `${lesson.id}-${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`;
    const item: ReplacementUploadItem = {
      key,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      moduleTitle,
      file,
      status: "queued",
      progress: 0,
    };
    setReplacementQueue((current) => [
      ...current.filter(
        (currentItem) =>
          currentItem.lessonId !== lesson.id ||
          replacementUploadIsActive(currentItem),
      ),
      item,
    ]);
    return true;
  }

  async function processReplacementUploadItem(
    item: ReplacementUploadItem,
  ) {
    let uploadId = item.uploadId;

    if (!item.uploadComplete || !uploadId) {
      updateReplacementItem(item.key, {
        status: "preparing",
        progress: 0,
        error: undefined,
        uploadComplete: false,
      });

      let created: Awaited<ReturnType<typeof adminCreateMuxUpload>>;
      try {
        created = await adminCreateMuxUpload(item.lessonId);
      } catch (prepareError) {
        updateReplacementItem(item.key, {
          status: "error",
          error:
            prepareError instanceof Error
              ? prepareError.message
              : "Could not prepare the Mux upload.",
        });
        return;
      }

      if (!created.success || !created.uploadId || !created.uploadUrl) {
        updateReplacementItem(item.key, {
          status: "error",
          error: created.error ?? "Could not prepare the Mux upload.",
        });
        return;
      }

      uploadId = created.uploadId;
      updateReplacementItem(item.key, {
        status: "uploading",
        uploadId,
        progress: 0,
        error: undefined,
      });

      const controller = new AbortController();
      replacementAbortRef.current = controller;
      try {
        await putFileWithProgress(
          created.uploadUrl,
          item.file,
          (nextProgress) =>
            updateReplacementItem(item.key, { progress: nextProgress }),
          controller.signal,
        );
      } catch (uploadError) {
        try {
          await adminRecordMuxUploadFailure(
            item.lessonId,
            uploadId,
            isAbortError(uploadError)
              ? "Upload canceled before Mux received the complete file."
              : uploadError instanceof Error
                ? uploadError.message
                : "Upload failed before Mux received the complete file.",
          );
        } catch {
          // The queue retains the lesson and file so the admin can retry.
        }
        updateReplacementItem(item.key, {
          status: isAbortError(uploadError) ? "canceled" : "error",
          uploadId: undefined,
          uploadComplete: false,
          error: isAbortError(uploadError)
            ? "Upload canceled. The current video was not replaced."
            : uploadError instanceof Error
              ? uploadError.message
              : "Upload failed.",
        });
        return;
      } finally {
        replacementAbortRef.current = null;
      }

      updateReplacementItem(item.key, {
        status: "syncing",
        progress: 100,
        uploadId,
        uploadComplete: true,
      });
    } else {
      updateReplacementItem(item.key, {
        status: "syncing",
        progress: 100,
        error: undefined,
      });
    }

    try {
      const synced = await adminSyncMuxUpload(item.lessonId, uploadId);
      if (!synced.success) {
        updateReplacementItem(item.key, {
          status: "error",
          progress: 100,
          uploadId,
          uploadComplete: true,
          error: synced.error ?? "Upload completed, but status sync failed.",
        });
        return;
      }
      updateReplacementItem(item.key, {
        status: "complete",
        progress: 100,
        uploadId,
        uploadComplete: true,
        error: undefined,
      });
      router.refresh();
    } catch (syncError) {
      updateReplacementItem(item.key, {
        status: "error",
        progress: 100,
        uploadId,
        uploadComplete: true,
        error:
          syncError instanceof Error
            ? syncError.message
            : "Upload completed, but status sync failed.",
      });
    }
  }

  function openReplacementQueue() {
    setReplacementQueueOpen(true);
    setMobilePane("details");
  }

  function cancelReplacementUpload(item: ReplacementUploadItem) {
    if (item.key === activeReplacementKey && item.status === "uploading") {
      replacementAbortRef.current?.abort();
      return;
    }
    if (item.status === "queued") {
      updateReplacementItem(item.key, {
        status: "canceled",
        error: "Removed before upload started.",
      });
    }
  }

  function retryReplacementUpload(item: ReplacementUploadItem) {
    if (replacementUploadIsActive(item)) return;
    updateReplacementItem(item.key, {
      status: "queued",
      progress: item.uploadComplete ? 100 : 0,
      error: undefined,
      uploadId: item.uploadComplete ? item.uploadId : undefined,
    });
  }

  function removeReplacementUpload(item: ReplacementUploadItem) {
    if (item.key === activeReplacementKey) return;
    setReplacementQueue((current) =>
      current.filter((currentItem) => currentItem.key !== item.key),
    );
  }

  function lessonHasActiveReplacement(lessonId: number): boolean {
    return replacementQueue.some(
      (item) =>
        item.lessonId === lessonId && replacementUploadIsActive(item),
    );
  }

  function reorderModules(draggedId: number, targetId: number) {
    const orderedIds = moveId(
      visibleBlocks.map((block) => block.module.id),
      draggedId,
      targetId,
    );
    if (
      orderedIds.join(",") ===
      visibleBlocks.map((block) => block.module.id).join(",")
    ) {
      return;
    }

    resetFeedback();
    runOperation(async () => {
      const result = await adminReorderModules(orderedIds);
      if (!result.success) {
        setError(result.error ?? "Could not reorder modules.");
        return;
      }
      refresh("Module order saved.");
    });
  }

  function reorderLessons(
    moduleId: number,
    draggedId: number,
    targetId: number,
  ) {
    const block = visibleBlocks.find((item) => item.module.id === moduleId);
    if (!block) return;

    const currentIds = block.lessons.map((lesson) => lesson.id);
    const orderedIds = moveId(currentIds, draggedId, targetId);
    if (orderedIds.join(",") === currentIds.join(",")) return;

    resetFeedback();
    runOperation(async () => {
      const result = await adminReorderLessons(moduleId, orderedIds);
      if (!result.success) {
        setError(result.error ?? "Could not reorder lessons.");
        return;
      }
      refresh("Lesson order saved.");
    });
  }

  function moveLessonToModule(
    lessonId: number,
    targetModuleId: number,
    insertBeforeLessonId?: number | null,
  ) {
    resetFeedback();
    runOperation(async () => {
      const result = await adminMoveLessonToModule(
        lessonId,
        targetModuleId,
        insertBeforeLessonId ?? null,
      );
      if (!result.success) {
        setError(result.error ?? "Could not move lesson.");
        return;
      }
      refresh("Lesson moved.");
    });
  }

  async function uploadThumbnailForEntity({
    target,
    entityId,
    file,
  }: {
    target: "modules" | "lessons";
    entityId: number;
    file: File;
  }): Promise<boolean> {
    setMessage("Preparing thumbnail upload...");
    const signed = await adminCreateThumbnailUpload(target, entityId, {
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!signed.success || !signed.path || !signed.token || !signed.publicUrl) {
      setError(signed.error ?? "Could not prepare thumbnail upload.");
      return false;
    }

    setMessage("Uploading thumbnail...");
    const supabase = createBrowserSupabaseClient();
    const { error: uploadError } = await supabase.storage
      .from("course-thumbnails")
      .uploadToSignedUrl(signed.path, signed.token, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      setError(uploadError.message);
      return false;
    }

    setMessage("Saving thumbnail...");
    const updated =
      target === "modules"
        ? await adminUpdateModuleThumbnail(entityId, signed.publicUrl)
        : await adminUpdateLessonThumbnail(entityId, signed.publicUrl);

    if (!updated.success) {
      setError(updated.error ?? "Could not save thumbnail.");
      return false;
    }

    setThumbnailFile(null);
    return true;
  }

  function runModuleSave(formData: FormData, module?: Module) {
    resetFeedback();
    const selectedThumbnailFile = thumbnailFile;
    runOperation(async () => {
      const result: { success: boolean; error?: string; moduleId?: number } =
        module
          ? await adminUpdateModule(module.id, formData)
          : await adminCreateModule(formData);
      if (!result.success) {
        setError(result.error ?? "Could not save module.");
        return;
      }
      setDirty(false);

      const moduleId = module?.id ?? result.moduleId;
      if (selectedThumbnailFile && moduleId) {
        const uploaded = await uploadThumbnailForEntity({
          target: "modules",
          entityId: moduleId,
          file: selectedThumbnailFile,
        });
        if (!uploaded) {
          if (!module) {
            setPanel({ type: "empty" });
            setMobilePane("details");
          }
          refresh(
            module
              ? "Module changes were saved, but the thumbnail needs attention."
              : "Module created, but the thumbnail needs attention.",
          );
          return;
        }
      }

      finishPanel(module ? "Module saved." : "Module created.");
    });
  }

  function runLessonSave(formData: FormData, lesson?: AdminLessonVideoRow) {
    resetFeedback();
    const file = fileInputRef.current?.files?.[0] ?? null;
    const selectedThumbnailFile = thumbnailFile;

    if (file) {
      const validationError = validateVideoFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    runOperation(async () => {
      if (lesson) {
        const saved = await adminUpdateLesson(lesson.id, formData);
        if (!saved.success) {
          setError(saved.error ?? "Could not save lesson.");
          return;
        }
        setDirty(false);

        let thumbnailUploaded = true;
        if (selectedThumbnailFile) {
          thumbnailUploaded = await uploadThumbnailForEntity({
            target: "lessons",
            entityId: lesson.id,
            file: selectedThumbnailFile,
          });
        }

        if (file) {
          const queued = enqueueReplacementUpload(
            {
              ...lesson,
              title: String(formData.get("title") ?? lesson.title),
              module_id:
                Number(formData.get("module_id")) || lesson.module_id,
            },
            file,
          );
          if (!queued) {
            router.refresh();
            return;
          }
          finishPanel(
            thumbnailUploaded
              ? "Lesson saved. Replacement added to the upload queue."
              : "Lesson saved and video queued, but the thumbnail needs attention.",
          );
          return;
        }

        if (!thumbnailUploaded) {
          refresh(
            "Lesson changes were saved, but the thumbnail needs attention.",
          );
          return;
        }

        finishPanel("Lesson saved.");
        return;
      }

      if (file) {
        setMessage("Creating lesson and upload...");
        setProgress(0);
        const created = await adminCreateLessonMuxUpload(formData);
        if (
          !created.success ||
          !created.lessonId ||
          !created.uploadId ||
          !created.uploadUrl
        ) {
          setProgress(null);
          if (created.lessonId) {
            setDirty(false);
            setThumbnailFile(null);
            setPanel({ type: "empty" });
            setMobilePane("details");
            router.refresh();
            setError(
              `${created.error ?? "Could not prepare the video upload."} The draft lesson was kept; select it in the overview to retry without creating a duplicate.`,
            );
          } else {
            setError(created.error ?? "Could not create lesson upload.");
          }
          return;
        }
        setDirty(false);
        try {
          if (selectedThumbnailFile) {
            await uploadThumbnailForEntity({
              target: "lessons",
              entityId: created.lessonId,
              file: selectedThumbnailFile,
            });
          }
          setMessage("Uploading to Mux...");
          const controller = new AbortController();
          uploadAbortRef.current = controller;
          await putFileWithProgress(
            created.uploadUrl,
            file,
            setProgress,
            controller.signal,
          );
        } catch (uploadError) {
          setProgress(null);
          await adminRecordMuxUploadFailure(
            created.lessonId,
            created.uploadId,
            isAbortError(uploadError)
              ? "Upload canceled before Mux received the complete file."
              : uploadError instanceof Error
                ? uploadError.message
                : "Upload failed before Mux received the complete file.",
          );
          setDirty(false);
          setThumbnailFile(null);
          setPanel({ type: "empty" });
          setMobilePane("details");
          router.refresh();
          setError(
            isAbortError(uploadError)
              ? "Upload canceled. The draft lesson remains available; select it in the overview to retry."
              : uploadError instanceof Error
                ? `${uploadError.message} The draft lesson remains available; select it in the overview to retry.`
                : "Upload failed. The draft lesson remains available; select it in the overview to retry.",
          );
          return;
        } finally {
          uploadAbortRef.current = null;
        }

        setMessage("Upload complete. Syncing status...");
        const synced = await adminSyncMuxUpload(
          created.lessonId,
          created.uploadId,
        );
        if (!synced.success) {
          setProgress(null);
          setPanel({ type: "empty" });
          setMobilePane("details");
          router.refresh();
          setError(
            `${synced.error ?? "Upload completed, but status sync failed."} The lesson and upload were kept; use Sync on the lesson to retry safely.`,
          );
          return;
        }
        setProgress(null);
        finishPanel("Lesson created. Mux is processing the video.");
        return;
      }

      const created = await adminCreateLesson(formData);
      if (!created.success) {
        setError(created.error ?? "Could not create lesson.");
        return;
      }
      setDirty(false);
      if (selectedThumbnailFile && created.lessonId) {
        const uploaded = await uploadThumbnailForEntity({
          target: "lessons",
          entityId: created.lessonId,
          file: selectedThumbnailFile,
        });
        if (!uploaded) {
          setPanel({ type: "empty" });
          setMobilePane("details");
          refresh("Lesson created, but the thumbnail needs attention.");
          return;
        }
      }
      finishPanel("Lesson created.");
    });
  }

  function updateBulkItem(
    key: string,
    update: Partial<Omit<BulkUploadItem, "key" | "file">>,
  ) {
    setBulkQueue((current) =>
      current.map((item) => (item.key === key ? { ...item, ...update } : item)),
    );
  }

  async function processBulkQueue(moduleId: number, items: BulkUploadItem[]) {
    let completedCount = 0;
    let stopped = false;

    for (const item of items) {
      if (stopped) {
        updateBulkItem(item.key, { status: "canceled", error: "Not started." });
        continue;
      }

      updateBulkItem(item.key, {
        status: item.uploadId ? "syncing" : "creating",
        progress: 0,
        error: undefined,
      });
      setMessage(
        item.uploadId
          ? `Retrying status sync for ${item.file.name}...`
          : `Preparing ${item.file.name}...`,
      );

      let lessonId = item.lessonId;
      let uploadId = item.uploadId;
      let uploadUrl: string | undefined;

      if (lessonId && uploadId) {
        try {
          const synced = await adminSyncMuxUpload(lessonId, uploadId);
          if (!synced.success) {
            updateBulkItem(item.key, {
              status: "error",
              error: synced.error ?? "Status sync still needs attention.",
            });
            continue;
          }
          completedCount += 1;
          updateBulkItem(item.key, {
            status: "complete",
            progress: 100,
            error: undefined,
          });
        } catch (syncError) {
          updateBulkItem(item.key, {
            status: "error",
            error:
              syncError instanceof Error
                ? syncError.message
                : "Could not retry the status sync.",
          });
        }
        continue;
      }

      try {
        if (lessonId) {
          const created = await adminCreateMuxUpload(lessonId);
          if (created.success) {
            uploadId = created.uploadId;
            uploadUrl = created.uploadUrl;
          } else {
            updateBulkItem(item.key, {
              status: "error",
              error: created.error ?? "Could not prepare retry upload.",
            });
            continue;
          }
        } else {
          const form = new FormData();
          form.set("module_id", String(moduleId));
          form.set("title", lessonTitleFromFile(item.file));
          form.set("slug", "");
          form.set("order_index", "");
          form.set("description", "");
          form.set("takeaway", "");
          form.set("action_items", "");
          form.set("thumbnail_url", "");

          const created = await adminCreateLessonMuxUpload(form);
          if (created.success) {
            lessonId = created.lessonId;
            uploadId = created.uploadId;
            uploadUrl = created.uploadUrl;
            if (lessonId) updateBulkItem(item.key, { lessonId });
          } else {
            if (created.lessonId) {
              lessonId = created.lessonId;
              updateBulkItem(item.key, { lessonId });
            }
            updateBulkItem(item.key, {
              status: "error",
              error: created.error ?? "Could not create draft lesson.",
            });
            continue;
          }
        }
      } catch (prepareError) {
        updateBulkItem(item.key, {
          status: "error",
          error:
            prepareError instanceof Error
              ? prepareError.message
              : "Could not prepare the upload.",
        });
        continue;
      }

      if (!lessonId || !uploadId || !uploadUrl) {
        updateBulkItem(item.key, {
          status: "error",
          error: "Mux did not return a complete upload session.",
        });
        continue;
      }

      updateBulkItem(item.key, { lessonId, uploadId });

      const controller = new AbortController();
      uploadAbortRef.current = controller;
      updateBulkItem(item.key, { status: "uploading", progress: 0 });
      setMessage(`Uploading ${item.file.name}...`);

      try {
        await putFileWithProgress(
          uploadUrl,
          item.file,
          (nextProgress) =>
            updateBulkItem(item.key, { progress: nextProgress }),
          controller.signal,
        );
      } catch (uploadError) {
        try {
          await adminRecordMuxUploadFailure(
            lessonId,
            uploadId,
            isAbortError(uploadError)
              ? "Upload canceled before Mux received the complete file."
              : uploadError instanceof Error
                ? uploadError.message
                : "Upload failed before Mux received the complete file.",
          );
        } catch {
          // The queue still keeps the lesson so the admin can retry safely.
        }
        if (isAbortError(uploadError)) {
          stopped = true;
          updateBulkItem(item.key, {
            status: "canceled",
            uploadId: undefined,
            error: "Upload canceled.",
          });
        } else {
          updateBulkItem(item.key, {
            status: "error",
            uploadId: undefined,
            error:
              uploadError instanceof Error
                ? uploadError.message
                : "Upload failed.",
          });
        }
        continue;
      } finally {
        uploadAbortRef.current = null;
      }

      updateBulkItem(item.key, { status: "syncing", progress: 100 });
      setMessage(`Syncing ${item.file.name}...`);
      try {
        const synced = await adminSyncMuxUpload(lessonId, uploadId);
        if (!synced.success) {
          updateBulkItem(item.key, {
            status: "error",
            error: synced.error ?? "Upload completed, but status sync failed.",
          });
          continue;
        }
        completedCount += 1;
        updateBulkItem(item.key, {
          status: "complete",
          progress: 100,
          error: undefined,
        });
      } catch (syncError) {
        updateBulkItem(item.key, {
          status: "error",
          error:
            syncError instanceof Error
              ? syncError.message
              : "Upload completed, but status sync failed.",
        });
      }
    }

    router.refresh();
    if (completedCount === items.length) {
      setBulkQueue([]);
      setBulkModuleId(null);
      finishPanel(
        `${completedCount} draft lesson${completedCount === 1 ? "" : "s"} created. Mux is processing the video${completedCount === 1 ? "" : "s"}.`,
      );
      return;
    }

    setMessage(null);
    setError("Some uploads need attention. Retry only the failed items below.");
  }

  function runBulkUpload(formData: FormData) {
    resetFeedback();
    const moduleId = Number(formData.get("module_id"));
    const files = Array.from(bulkFileInputRef.current?.files ?? []);

    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      setError("Choose a module for the bulk upload.");
      return;
    }
    if (files.length === 0) {
      setError("Choose one or more video files.");
      return;
    }

    const validationError = files.map(validateVideoFile).find(Boolean);
    if (validationError) {
      setError(validationError);
      return;
    }

    const items = files.map((file, index) => ({
      key: `${file.name}-${file.size}-${file.lastModified}-${index}`,
      file,
      status: "queued" as const,
      progress: 0,
    }));
    setBulkModuleId(moduleId);
    setBulkQueue(items);
    setDirty(false);
    runOperation(async () => {
      await processBulkQueue(moduleId, items);
    });
  }

  function retryFailedBulkUploads() {
    if (!bulkModuleId) return;
    const retryItems = bulkQueue
      .filter((item) => item.status === "error" || item.status === "canceled")
      .map((item) => ({ ...item, status: "queued" as const, progress: 0 }));
    if (retryItems.length === 0) return;
    setError(null);
    setBulkQueue((current) =>
      current.map(
        (item) => retryItems.find((retry) => retry.key === item.key) ?? item,
      ),
    );
    runOperation(async () => {
      await processBulkQueue(bulkModuleId, retryItems);
    });
  }

  function deleteLesson(lesson: AdminLessonVideoRow) {
    resetFeedback();
    runOperation(async () => {
      const result = await adminDeleteLesson(lesson.id);
      if (!result.success) {
        setError(result.error ?? "Could not delete lesson.");
        return;
      }
      setDeletedLessonIds((current) => {
        const next = new Set(current);
        next.add(lesson.id);
        return next;
      });
      if (panel.type === "edit-lesson" && panel.lesson.id === lesson.id) {
        setThumbnailFile(null);
        setPanel({ type: "empty" });
      }
      refresh("Lesson deleted.");
    });
  }

  function deleteModule(module: Module, lessonCount: number) {
    if (lessonCount > 0) {
      setError(
        `Module "${module.title}" still has lessons. Delete or move those lessons first.`,
      );
      return;
    }
    resetFeedback();
    runOperation(async () => {
      const result = await adminDeleteModule(module.id);
      if (!result.success) {
        setError(result.error ?? "Could not delete module.");
        return;
      }
      setDeletedModuleIds((current) => {
        const next = new Set(current);
        next.add(module.id);
        return next;
      });
      if (panel.type === "edit-module" && panel.module.id === module.id) {
        setThumbnailFile(null);
        setPanel({ type: "empty" });
      }
      refresh("Module deleted.");
    });
  }

  function syncLesson(lesson: AdminLessonVideoRow) {
    resetFeedback();
    runOperation(async () => {
      const result = await adminSyncMuxUpload(lesson.id);
      if (!result.success) {
        setError(result.error ?? "Could not sync Mux status.");
        return;
      }
      refresh(
        result.status === "ready" ? "Video is ready." : "Mux status updated.",
      );
    });
  }

  const panelTitle =
    panel.type === "create-module"
      ? "New module"
      : panel.type === "create-lesson"
        ? "New lesson"
        : panel.type === "bulk-upload"
          ? "Bulk video upload"
          : panel.type === "edit-module"
            ? "Edit module"
            : panel.type === "edit-lesson"
              ? "Edit lesson"
              : "Select an item";

  return (
    <div
      className="flex h-[70dvh] min-h-[520px] min-w-0 shrink-0 flex-col gap-3 overflow-hidden lg:grid lg:h-auto lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(460px,30%)]"
      aria-busy={busy}
    >
      <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1 lg:hidden">
        <button
          type="button"
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
            mobilePane === "overview"
              ? "bg-[var(--foreground)] text-[var(--background)]"
              : "text-[var(--muted)]"
          }`}
          onClick={() => setMobilePane("overview")}
        >
          Overview
        </button>
        <button
          type="button"
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
            mobilePane === "details"
              ? "bg-[var(--foreground)] text-[var(--background)]"
              : "text-[var(--muted)]"
          }`}
          onClick={() => setMobilePane("details")}
        >
          Details{dirty ? " •" : ""}
        </button>
      </div>

      <section
        className={`${mobilePane === "overview" ? "flex" : "hidden"} min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] lg:flex`}
      >
        <div className="shrink-0 border-b border-[var(--border)] p-3 lg:px-4">
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div>
              <div className="cb-eyebrow">Overview</div>
              <h2 className="mt-1 text-lg font-semibold text-[var(--foreground)]">
                Modules and lessons
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {filteredBlocks.length}/{visibleBlocks.length} modules ·{" "}
                {filteredLessonCount}/{lessons.length} lessons
              </p>
            </div>
            <div className="flex flex-nowrap gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                className="cb-btn cb-btn-secondary shrink-0 !px-2 text-sm sm:!px-4"
                onClick={openReplacementQueue}
                aria-label={`Open upload queue with ${replacementQueue.length} item${replacementQueue.length === 1 ? "" : "s"}`}
              >
                <Icon name="upload" className="hidden h-4 w-4 sm:block" />
                <span className="sm:hidden">Queue</span>
                <span className="hidden sm:inline">Uploads</span>
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-[0.68rem] font-bold ${
                    replacementAttentionCount > 0
                      ? "bg-red-500/10 text-red-700 dark:text-red-300"
                      : "bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] text-[var(--muted)]"
                  }`}
                >
                  {replacementActiveCount > 0
                    ? replacementActiveCount
                    : replacementQueue.length}
                </span>
              </button>
              <button
                type="button"
                className="cb-btn cb-btn-secondary shrink-0 !px-2 text-sm sm:!px-4"
                disabled={busy}
                onClick={() => {
                  resetPanel({ type: "create-module" });
                }}
              >
                <Icon name="plus" /> Module
              </button>
              <button
                type="button"
                className="cb-btn cb-btn-primary shrink-0 !px-2 text-sm sm:!px-4"
                disabled={modules.length === 0 || busy}
                onClick={() => {
                  resetPanel({ type: "create-lesson" });
                }}
              >
                <Icon name="plus" /> Lesson
              </button>
              <button
                type="button"
                className="cb-btn cb-btn-secondary shrink-0 !px-2 text-sm sm:!px-4"
                disabled={modules.length === 0 || busy}
                onClick={() => {
                  resetPanel({ type: "bulk-upload" });
                }}
              >
                <Icon name="upload" /> Bulk
              </button>
            </div>
          </div>

          <div className="mt-3 grid gap-2 xl:grid-cols-[minmax(220px,1fr)_auto] xl:items-center">
            <label className="relative block">
              <span className="sr-only">Search modules and lessons</span>
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Search modules or lessons..."
                className={`${fieldClass()} pl-9`}
              />
            </label>
            <div
              className="flex gap-1 overflow-x-auto pb-1 xl:pb-0"
              aria-label="Video filters"
            >
              {(
                [
                  ["all", "All", lessons.length],
                  ["attention", "Attention", statusCounts.attention],
                  ["processing", "Processing", statusCounts.processing],
                  ["ready", "Ready", statusCounts.ready],
                  ["draft", "Draft", statusCounts.draft],
                ] as const
              ).map(([value, label, count]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={videoFilter === value}
                  className={`shrink-0 rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                    videoFilter === value
                      ? "bg-[var(--foreground)] text-[var(--background)]"
                      : "text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--card)_70%,var(--foreground)_6%)] hover:text-[var(--foreground)]"
                  }`}
                  onClick={() => setVideoFilter(value)}
                >
                  {label} <span className="opacity-70">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 divide-y divide-[var(--border)] overflow-y-auto overscroll-contain scroll-smooth">
          {visibleBlocks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="cb-body">
                No modules yet. Create the first module to start building the
                curriculum.
              </p>
            </div>
          ) : filteredBlocks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="cb-body font-semibold text-[var(--foreground)]">
                No matching content
              </p>
              <p className="cb-caption mt-2">
                Clear the search or choose another status filter.
              </p>
              <button
                type="button"
                className="cb-btn cb-btn-secondary mt-4 text-sm"
                onClick={() => {
                  setQuery("");
                  setVideoFilter("all");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredBlocks.map(({ module, lessons: moduleLessons }) => (
              <div
                key={module.id}
                className={`p-4 transition-colors ${
                  selectedModule?.id === module.id
                    ? "bg-[color-mix(in_oklab,var(--foreground)_4%,var(--card))]"
                    : ""
                }`}
                onDragOver={(event) => {
                  if (
                    dragState?.type === "module" ||
                    dragState?.type === "lesson"
                  ) {
                    event.preventDefault();
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragState?.type === "module") {
                    reorderModules(dragState.moduleId, module.id);
                    setDragState(null);
                    return;
                  }
                  if (dragState?.type === "lesson") {
                    const isSameModule = dragState.moduleId === module.id;
                    const currentLastLesson = moduleLessons.at(-1);
                    if (
                      isSameModule &&
                      currentLastLesson?.id === dragState.lessonId
                    ) {
                      setDragState(null);
                      return;
                    }
                    moveLessonToModule(dragState.lessonId, module.id);
                    setDragState(null);
                  }
                }}
                onDragEnd={() => setDragState(null)}
              >
                <div className="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3 2xl:grid-cols-[36px_minmax(0,1fr)_auto] 2xl:items-center">
                  <button
                    type="button"
                    draggable={!busy && !query && videoFilter === "all"}
                    disabled={busy || !!query || videoFilter !== "all"}
                    className={iconButtonClass()}
                    aria-label={`Reorder ${module.title}`}
                    title={
                      query || videoFilter !== "all"
                        ? "Clear search and filters to reorder"
                        : "Drag to reorder"
                    }
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      setDragState({ type: "module", moduleId: module.id });
                    }}
                  >
                    <Icon name="grip" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="grid w-full min-w-0 gap-3 text-left sm:grid-cols-[104px_minmax(0,1fr)] sm:items-center"
                    onClick={() => {
                      resetPanel({ type: "edit-module", module });
                    }}
                  >
                    <CourseThumbnail
                      src={module.thumbnail_url}
                      title={module.title}
                      eyebrow={`M${module.order_index}`}
                      className="aspect-[16/10] rounded-xl"
                      muted={!module.is_published}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-semibold text-[var(--foreground)]">
                          {module.title}
                        </h3>
                        <span
                          className={
                            module.is_published
                              ? "cb-badge cb-badge-available"
                              : "cb-badge cb-badge-locked"
                          }
                        >
                          {module.is_published ? "Published" : "Draft"}
                        </span>
                      </div>
                      {module.short_description ? (
                        <p className="mt-1 line-clamp-1 text-sm text-[var(--muted)]">
                          {module.short_description}
                        </p>
                      ) : null}
                    </div>
                  </button>
                  <div className="col-start-2 flex shrink-0 flex-wrap items-center gap-2 2xl:col-start-3 2xl:row-start-1 2xl:justify-end">
                    <button
                      type="button"
                      className={iconButtonClass()}
                      aria-label={`${collapsedModuleIds.has(module.id) ? "Expand" : "Collapse"} ${module.title}`}
                      aria-expanded={!collapsedModuleIds.has(module.id)}
                      title={
                        collapsedModuleIds.has(module.id)
                          ? "Show lessons"
                          : "Hide lessons"
                      }
                      disabled={busy}
                      onClick={() => {
                        setCollapsedModuleIds((current) => {
                          const next = new Set(current);
                          if (next.has(module.id)) next.delete(module.id);
                          else next.add(module.id);
                          return next;
                        });
                      }}
                    >
                      <Icon
                        name="chevron"
                        className={`h-4 w-4 transition-transform ${
                          collapsedModuleIds.has(module.id) ? "-rotate-90" : ""
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      className={iconButtonClass()}
                      disabled={busy}
                      aria-label={`Add lesson to ${module.title}`}
                      title="Add lesson"
                      onClick={() => {
                        resetPanel({
                          type: "create-lesson",
                          moduleId: module.id,
                        });
                      }}
                    >
                      <Icon name="plus" />
                    </button>
                    <button
                      type="button"
                      className={iconButtonClass()}
                      disabled={busy}
                      aria-label={`Bulk upload lessons to ${module.title}`}
                      title="Bulk upload"
                      onClick={() => {
                        resetPanel({
                          type: "bulk-upload",
                          moduleId: module.id,
                        });
                      }}
                    >
                      <Icon name="upload" />
                    </button>
                    <button
                      type="button"
                      className={iconButtonClass()}
                      disabled={busy}
                      aria-label={`Edit ${module.title}`}
                      title="Edit module"
                      onClick={() => {
                        resetPanel({ type: "edit-module", module });
                      }}
                    >
                      <Icon name="edit" />
                    </button>
                    <button
                      type="button"
                      className={iconButtonClass("danger")}
                      disabled={busy}
                      aria-label={`Delete ${module.title}`}
                      title={
                        moduleLessons.length > 0
                          ? "Delete lessons first"
                          : "Delete module"
                      }
                      onClick={() => {
                        resetFeedback();
                        setConfirm({
                          type: "delete-module",
                          module,
                          lessonCount: moduleLessons.length,
                        });
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>

                {!collapsedModuleIds.has(module.id) ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-[var(--border)] sm:ml-12">
                    {moduleLessons.length === 0 ? (
                      <div className="bg-[color-mix(in_oklab,var(--background)_88%,var(--card)_12%)] px-4 py-3">
                        <p className="cb-caption">
                          No lessons in this module yet.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--border)]">
                        {moduleLessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className={`grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3 px-4 py-3 transition-colors 2xl:grid-cols-[auto_minmax(0,1fr)_auto] 2xl:items-center ${
                              selectedLesson?.id === lesson.id
                                ? "bg-[color-mix(in_oklab,var(--foreground)_8%,var(--card))] ring-1 ring-inset ring-[color-mix(in_oklab,var(--foreground)_18%,transparent)]"
                                : "bg-[color-mix(in_oklab,var(--background)_88%,var(--card)_12%)]"
                            }`}
                            onDragOver={(event) => {
                              if (dragState?.type === "lesson") {
                                event.preventDefault();
                              }
                            }}
                            onDrop={(event) => {
                              if (dragState?.type === "lesson") {
                                event.preventDefault();
                                event.stopPropagation();
                                if (dragState.moduleId === module.id) {
                                  reorderLessons(
                                    module.id,
                                    dragState.lessonId,
                                    lesson.id,
                                  );
                                } else {
                                  moveLessonToModule(
                                    dragState.lessonId,
                                    module.id,
                                    lesson.id,
                                  );
                                }
                              }
                              setDragState(null);
                            }}
                            onDragEnd={() => setDragState(null)}
                          >
                            <button
                              type="button"
                              draggable={
                                !busy && !query && videoFilter === "all"
                              }
                              disabled={
                                busy || !!query || videoFilter !== "all"
                              }
                            className={iconButtonClass()}
                            aria-label={`Move ${lesson.title}`}
                            title={
                              query || videoFilter !== "all"
                                ? "Clear search and filters to reorder"
                                : "Drag to reorder or move to another module"
                            }
                              onDragStart={(event) => {
                                event.dataTransfer.effectAllowed = "move";
                                setDragState({
                                  type: "lesson",
                                  moduleId: module.id,
                                  lessonId: lesson.id,
                                });
                              }}
                            >
                              <Icon name="grip" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              className="grid w-full min-w-0 gap-3 text-left sm:grid-cols-[76px_minmax(0,1fr)] sm:items-center"
                              onClick={() => {
                                resetPanel({ type: "edit-lesson", lesson });
                              }}
                            >
                              <CourseThumbnail
                                src={lesson.thumbnail_url}
                                title={lesson.title}
                                eyebrow={`${lesson.order_index}`}
                                className="aspect-[16/10] rounded-lg"
                                muted={!lesson.is_published}
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-sm font-semibold text-[var(--foreground)]">
                                    {lesson.title}
                                  </span>
                                  {statusBadge(lesson)}
                                  <span
                                    className={
                                      lesson.is_published
                                        ? "cb-badge cb-badge-available"
                                        : "cb-badge cb-badge-locked"
                                    }
                                  >
                                    {lesson.is_published
                                      ? "Published"
                                      : "Draft"}
                                  </span>
                                </div>
                                {lesson.description ? (
                                  <p className="mt-1 line-clamp-1 text-sm text-[var(--muted)]">
                                    {lesson.description}
                                  </p>
                                ) : null}
                              </div>
                            </button>
                            <div className="col-start-2 flex flex-wrap items-center gap-2 2xl:col-start-3 2xl:row-start-1 2xl:justify-end">
                              <button
                                type="button"
                                className={iconButtonClass()}
                                disabled={busy}
                                aria-label={`Edit ${lesson.title}`}
                                title="Edit lesson"
                                onClick={() => {
                                  resetPanel({ type: "edit-lesson", lesson });
                                }}
                              >
                                <Icon name="edit" />
                              </button>
                              <button
                                type="button"
                                className={iconButtonClass()}
                                disabled={busy}
                                aria-label={`Upload video for ${lesson.title}`}
                                title="Upload video"
                                onClick={() => {
                                  setFocusVideoInput(true);
                                  resetPanel({ type: "edit-lesson", lesson });
                                }}
                              >
                                <Icon name="upload" />
                              </button>
                              <button
                                type="button"
                                className={iconButtonClass()}
                                aria-label={`Sync ${lesson.title}`}
                                title="Sync Mux status"
                                disabled={
                                  !lesson.mux_upload_id ||
                                  busy ||
                                  lessonHasActiveReplacement(lesson.id)
                                }
                                onClick={() => syncLesson(lesson)}
                              >
                                <Icon name="refresh" />
                              </button>
                              <button
                                type="button"
                                className={iconButtonClass("danger")}
                                disabled={
                                  busy || lessonHasActiveReplacement(lesson.id)
                                }
                                aria-label={`Delete ${lesson.title}`}
                                title={
                                  lessonHasActiveReplacement(lesson.id)
                                    ? "Wait for the queued replacement to finish"
                                    : "Delete lesson"
                                }
                                onClick={() => {
                                  resetFeedback();
                                  setConfirm({ type: "delete-lesson", lesson });
                                }}
                              >
                                <Icon name="trash" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>

      <aside
        className={`${mobilePane === "details" ? "flex" : "hidden"} relative min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] lg:flex`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div>
            <div className="cb-eyebrow">Details</div>
            <h2 className="mt-1 text-lg font-semibold text-[var(--foreground)]">
              {panelTitle}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--card)_70%,var(--foreground)_6%)] hover:text-[var(--foreground)]"
              onClick={openReplacementQueue}
              aria-label={`Open upload queue with ${replacementQueue.length} item${replacementQueue.length === 1 ? "" : "s"}`}
            >
              <Icon name="upload" /> {replacementQueue.length}
            </button>
            {panel.type !== "empty" ? (
              <button
                type="button"
                disabled={busy}
                className="rounded-lg px-2 py-1 text-sm font-semibold text-[var(--muted)] hover:bg-[color-mix(in_oklab,var(--card)_70%,var(--foreground)_6%)]"
                onClick={() => {
                  resetPanel({ type: "empty" });
                }}
              >
                Close
              </button>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {panel.type === "empty" ? (
            <p className="cb-body">
              Select a module or lesson from the overview, or create a new item
              with the actions above.
            </p>
          ) : panel.type === "create-module" ? (
            <form
              onSubmit={(event) => submitForm(event, runModuleSave)}
              onChange={() => setDirty(true)}
              className="space-y-4"
            >
              <ModuleFields
                defaultOrderIndex={nextModuleOrder}
                onThumbnailFileChange={setThumbnailFile}
              />
              <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 border-t border-[var(--border)] bg-[var(--card)]">
                <button
                  type="submit"
                  disabled={busy}
                  className="cb-btn cb-btn-primary w-full justify-center !rounded-none py-3.5 text-sm"
                >
                  {pending ? "Saving..." : "Create module"}
                </button>
              </div>
            </form>
          ) : panel.type === "edit-module" && selectedModule ? (
            <form
              key={`module-${selectedModule.id}`}
              onSubmit={(event) =>
                submitForm(event, (formData) =>
                  runModuleSave(formData, selectedModule),
                )
              }
              onChange={() => setDirty(true)}
              className="space-y-4"
            >
              <ModuleFields
                module={selectedModule}
                onThumbnailFileChange={setThumbnailFile}
              />
              <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 border-t border-[var(--border)] bg-[var(--card)]">
                <button
                  type="submit"
                  disabled={busy}
                  className="cb-btn cb-btn-primary w-full justify-center !rounded-none py-3.5 text-sm"
                >
                  {pending ? "Saving..." : "Save module"}
                </button>
              </div>
            </form>
          ) : panel.type === "create-lesson" ? (
            <form
              onSubmit={(event) => submitForm(event, runLessonSave)}
              onChange={() => setDirty(true)}
              className="space-y-4"
            >
              <LessonFields
                modules={modules}
                defaultModuleId={panel.moduleId}
                defaultOrderIndex={getNextLessonOrder(panel.moduleId)}
                onThumbnailFileChange={setThumbnailFile}
              />
              <label className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Video file
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  disabled={pending || progress !== null}
                  className="block w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--foreground)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--background)]"
                />
              </label>
              <UploadProgress
                progress={progress}
                onCancel={uploadAbortRef.current ? cancelUpload : undefined}
              />
              <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 border-t border-[var(--border)] bg-[var(--card)]">
                <button
                  type="submit"
                  disabled={busy}
                  className="cb-btn cb-btn-primary w-full justify-center !rounded-none py-3.5 text-sm"
                >
                  {busy ? "Working..." : "Create lesson"}
                </button>
              </div>
            </form>
          ) : panel.type === "bulk-upload" ? (
            <form
              onSubmit={(event) => submitForm(event, runBulkUpload)}
              onChange={() => setDirty(true)}
              className="space-y-4"
            >
              <label className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Module
                </span>
                <select
                  name="module_id"
                  defaultValue={panel.moduleId ?? ""}
                  required
                  className={fieldClass()}
                >
                  <option value="">Choose module</option>
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.order_index}. {module.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Video files
                </span>
                <input
                  ref={bulkFileInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  disabled={pending || progress !== null}
                  className="block w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--foreground)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--background)]"
                />
              </label>
              {bulkQueue.length > 0 ? (
                <div className="space-y-2" aria-live="polite">
                  {bulkQueue.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl border border-[var(--border)] p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                            {item.file.name}
                          </p>
                          <p
                            className={`mt-1 text-xs font-semibold ${item.status === "error" || item.status === "canceled" ? "text-red-700 dark:text-red-300" : "text-[var(--muted)]"}`}
                          >
                            {item.error ??
                              item.status.charAt(0).toUpperCase() +
                                item.status.slice(1)}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[var(--muted)]">
                          {item.progress}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--border)_70%,transparent)]">
                        <div
                          className="h-full bg-[var(--foreground)] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t border-[var(--border)] bg-[var(--card)] px-4 pb-1 pt-4">
                {uploadAbortRef.current ? (
                  <button
                    type="button"
                    className="cb-btn cb-btn-secondary w-full justify-center text-sm"
                    onClick={cancelUpload}
                  >
                    Cancel remaining uploads
                  </button>
                ) : null}
                {!busy &&
                bulkQueue.some(
                  (item) =>
                    item.status === "error" || item.status === "canceled",
                ) ? (
                  <button
                    type="button"
                    className="cb-btn cb-btn-secondary w-full justify-center text-sm"
                    onClick={retryFailedBulkUploads}
                  >
                    Retry failed uploads
                  </button>
                ) : null}
                <button
                  type="submit"
                  disabled={busy || bulkQueue.length > 0}
                  className="cb-btn cb-btn-primary w-full justify-center text-sm"
                >
                  {busy ? "Uploading..." : "Upload draft lessons"}
                </button>
              </div>
            </form>
          ) : panel.type === "edit-lesson" && selectedLesson ? (
            <form
              key={`lesson-${selectedLesson.id}`}
              onSubmit={(event) =>
                submitForm(event, (formData) =>
                  runLessonSave(formData, selectedLesson),
                )
              }
              onChange={() => setDirty(true)}
              className="space-y-4"
            >
              <LessonFields
                lesson={selectedLesson}
                modules={modules}
                onThumbnailFileChange={setThumbnailFile}
              />
              <div className="rounded-xl border border-[var(--border)] p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="cb-eyebrow">Video</div>
                    <div className="mt-1">{statusBadge(selectedLesson)}</div>
                  </div>
                  {selectedLesson.mux_upload_id ? (
                    <button
                      type="button"
                      className="cb-btn cb-btn-secondary text-sm"
                      disabled={busy}
                      onClick={() => syncLesson(selectedLesson)}
                    >
                      <Icon name="refresh" /> Sync
                    </button>
                  ) : null}
                </div>
                {selectedLesson.mux_playback_id ? (
                  <p className="mt-3 break-all text-xs text-[var(--muted)]">
                    Playback ID:{" "}
                    <span className="font-mono text-[var(--foreground)]">
                      {selectedLesson.mux_playback_id}
                    </span>
                  </p>
                ) : null}
                {selectedLesson.mux_playback_id &&
                selectedLesson.mux_status === "preparing" ? (
                  <p className="mt-3 text-xs font-semibold text-[var(--muted)]">
                    The current video remains live while this replacement is
                    processing.
                  </p>
                ) : null}
                {selectedLesson.mux_error_message ? (
                  <p className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">
                    {selectedLesson.mux_error_message}
                  </p>
                ) : null}
                <label className="mt-3 block space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                    Replace/upload video
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    aria-describedby="replacement-upload-help"
                    disabled={pending || progress !== null}
                    className="block w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--foreground)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--background)]"
                  />
                </label>
                <p
                  id="replacement-upload-help"
                  className="mt-2 text-xs leading-relaxed text-[var(--muted)]"
                >
                  Saving adds this replacement to the background queue. You can
                  immediately continue with another lesson.
                </p>
              </div>
              <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 border-t border-[var(--border)] bg-[var(--card)]">
                <button
                  type="submit"
                  disabled={busy}
                  className="cb-btn cb-btn-primary w-full justify-center !rounded-none py-3.5 text-sm"
                >
                  {busy ? "Working..." : "Save lesson"}
                </button>
              </div>
            </form>
          ) : null}

          {message ? (
            <p className="mt-4 cb-caption" aria-live="polite">
              {message}
            </p>
          ) : null}
          {error ? (
            <p
              className="mt-4 break-words text-sm font-semibold text-red-700 dark:text-red-300"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>

        {replacementQueueOpen ? (
          <ReplacementUploadQueuePanel
            items={replacementQueue}
            activeKey={activeReplacementKey}
            onClose={() => setReplacementQueueOpen(false)}
            onCancel={cancelReplacementUpload}
            onRetry={retryReplacementUpload}
            onRemove={removeReplacementUpload}
            onClearFinished={() =>
              setReplacementQueue((current) =>
                current.filter(
                  (item) =>
                    item.status !== "complete" && item.status !== "canceled",
                ),
              )
            }
          />
        ) : null}
      </aside>

      {mounted && confirm ? (
        <DeleteConfirmModal
          confirm={confirm}
          pending={pending}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const current = confirm;
            setConfirm(null);
            if (current.type === "delete-lesson") {
              deleteLesson(current.lesson);
            } else {
              deleteModule(current.module, current.lessonCount);
            }
          }}
        />
      ) : null}
    </div>
  );
}
