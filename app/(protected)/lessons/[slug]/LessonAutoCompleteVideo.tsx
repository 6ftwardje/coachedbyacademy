"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VimeoPlayer } from "@/components/VimeoPlayer";
import { markLessonComplete } from "@/app/actions/progress";
import { saveWithRetry } from "@/lib/lesson-completion";

type SaveState = "watching" | "saving" | "saved" | "failed";

export function LessonAutoCompleteVideo({
  studentId,
  lessonId,
  videoUrl,
  videoProvider,
  muxPlaybackId,
  muxPlaybackPolicy,
  title,
  deferMuxUntilPlay = false,
}: {
  studentId: string;
  lessonId: number;
  videoUrl: string | null;
  videoProvider?: string;
  muxPlaybackId?: string | null;
  muxPlaybackPolicy?: "public" | "signed";
  title?: string;
  deferMuxUntilPlay?: boolean;
}) {
  const pendingKey = `lesson-completion:${studentId}:${lessonId}`;
  const phase = useRef<SaveState>("watching");
  const [state, setState] = useState<SaveState>("watching");
  const [error, setError] = useState("");

  const save = useCallback(async () => {
    if (phase.current === "saving" || phase.current === "saved") return;
    phase.current = "saving";
    setState("saving");

    // Keep an interrupted attempt recoverable in the same tab. Storage
    // can be disabled. Only the authenticated server action grants progress.
    try {
      sessionStorage.setItem(pendingKey, String(Date.now()));
    } catch {}

    const result = await saveWithRetry(() => markLessonComplete(lessonId, studentId));
    if (result.success) {
      try {
        sessionStorage.removeItem(pendingKey);
      } catch {}
      phase.current = "saved";
      setState("saved");
    } else {
      phase.current = "failed";
      setError(result.error);
      setState("failed");
    }
  }, [lessonId, pendingKey, studentId]);

  const handleEnded = useCallback(() => {
    // Mux can emit several final time updates followed by ended.
    if (phase.current === "watching") void save();
  }, [save]);

  useEffect(() => {
    if (phase.current !== "watching") return;
    try {
      const timestamp = Number(sessionStorage.getItem(pendingKey));
      const age = Date.now() - timestamp;
      if (timestamp > 0 && age >= 0 && age < 30 * 60_000) {
        phase.current = "failed";
        setError("Je vorige poging om deze les op te slaan is onderbroken.");
        setState("failed");
      } else {
        sessionStorage.removeItem(pendingKey);
      }
    } catch {}
  }, [pendingKey]);

  return (
    <div>
      <VimeoPlayer
        videoUrl={videoUrl}
        videoProvider={videoProvider}
        muxPlaybackId={muxPlaybackId}
        muxPlaybackPolicy={muxPlaybackPolicy}
        title={title}
        onEnded={handleEnded}
        deferMuxUntilPlay={deferMuxUntilPlay}
      />
      {state === "failed" ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm">{error}</p>
          <button type="button" className="cb-btn cb-btn-secondary" onClick={save}>
            Opnieuw opslaan
          </button>
        </div>
      ) : (
        <p role="status" className="cb-caption mt-3">
          {state === "saving"
            ? "Je voortgang wordt opgeslagen…"
            : state === "saved"
              ? "Les afgerond. Je voortgang is opgeslagen."
              : "Bekijk de video tot het einde. Je voortgang wordt dan automatisch opgeslagen."}
        </p>
      )}
    </div>
  );
}
