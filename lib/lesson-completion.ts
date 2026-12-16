export type CompletionResult =
  | { success: true }
  | { success: false; error: string; retryable?: boolean };

// Some players deliver the final time update without an ended event.
// Use the player's actual duration, never the estimate stored in the course.
export function isFinalVideoFrame(position: number, duration: number): boolean {
  return (
    Number.isFinite(position) &&
    Number.isFinite(duration) &&
    duration > 0 &&
    position >= duration - Math.min(0.5, duration * 0.01) &&
    position <= duration
  );
}

export async function saveWithRetry(
  save: () => Promise<CompletionResult>,
  retryDelayMs = 1000,
  timeoutMs = 20_000
): Promise<CompletionResult> {
  const attempt = async (): Promise<CompletionResult> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      // A stalled action may still commit. Don't queue another one behind it.
      const timeout = new Promise<CompletionResult>((resolve) => {
        timer = setTimeout(() => resolve({
          success: false,
          error: "Het opslaan duurt te lang. Herlaad deze pagina om je voortgang te controleren.",
        }), timeoutMs);
      });
      const result = await Promise.race([save(), timeout]);
      if (result?.success === true || (result?.success === false && result.error)) {
        return result;
      }
      throw new Error("Missing completion response");
    } catch {
      return {
        success: false,
        retryable: true,
        error: "Het opslaan is onderbroken. Controleer je verbinding en probeer opnieuw.",
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const result = await attempt();
  if (result.success || !result.retryable) return result;
  await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  return attempt();
}
