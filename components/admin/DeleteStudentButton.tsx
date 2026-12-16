"use client";

import { useRef, useState, useTransition } from "react";
import { adminDeleteStudent } from "@/app/actions/admin/delete-student";

type Props = {
  studentId: string;
  studentName: string | null;
  email: string;
  lastSignIn: string | null;
  completedLessons: number;
};

export function DeleteStudentButton({
  studentId,
  studentName,
  email,
  lastSignIn,
  completedLessons,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const matches = confirmation.trim().toLowerCase() === email.toLowerCase();

  function openDialog() {
    setConfirmation("");
    setError("");
    dialog.current?.showModal();
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !matches) return;
    setError("");
    startTransition(async () => {
      try {
        const result = await adminDeleteStudent(studentId, lastSignIn !== null, confirmation);
        setError(result.error);
      } catch {
        setError("Deletion could not be confirmed. Refresh the student list before trying again.");
      }
    });
  }

  return (
    <div className="mt-5 border-t border-red-500/20 pt-5">
      <button
        type="button"
        className="cb-btn w-full bg-red-700 text-white hover:bg-red-800"
        aria-haspopup="dialog"
        onClick={openDialog}
      >
        Delete student
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="student-delete-title"
        aria-describedby="student-delete-warning"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--card)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/50"
      >
        <form className="space-y-5 p-5 sm:p-7" onSubmit={submit}>
          <div>
            <h2 id="student-delete-title" className="cb-section-title">
              Delete this student?
            </h2>
            <p id="student-delete-warning" className="cb-body mt-2">
              This permanently deletes the login, profile, module access, lesson progress and exam results.
              This cannot be undone.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
            {studentName && <p className="break-words text-sm font-bold">{studentName}</p>}
            <p className="select-all break-all font-semibold">{email}</p>
            <p className="cb-caption mt-2">
              {lastSignIn
                ? `Last sign-in ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastSignIn))}`
                : "Never signed in"}
            </p>
            <p className="cb-caption">
              {completedLessons} {completedLessons === 1 ? "lesson" : "lessons"} completed
            </p>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Type the student’s email to confirm</span>
            <input
              type="text"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              disabled={pending}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
            />
          </label>
          {error && <p className="text-sm font-semibold text-red-700 dark:text-red-300" role="alert">{error}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="cb-btn cb-btn-secondary" disabled={pending} onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="cb-btn bg-red-700 text-white enabled:hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40" disabled={!matches || pending}>
              {pending ? "Deleting…" : "Permanently delete"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
