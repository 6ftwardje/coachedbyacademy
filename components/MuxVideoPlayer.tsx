"use client";

import MuxPlayer from "@mux/mux-player-react";
import { isFinalVideoFrame } from "@/lib/lesson-completion";

const COACHEDBY_RED = "#f50101";

export function MuxVideoPlayer({
  playbackId,
  title,
  onEnded,
  autoPlay = false,
}: {
  playbackId: string;
  title?: string;
  onEnded?: (() => void) | null;
  autoPlay?: boolean;
}) {
  return (
    <MuxPlayer
      playbackId={playbackId}
      videoTitle={title ?? "Lesvideo"}
      className="h-full w-full"
      primaryColor="#ffffff"
      secondaryColor="#0c0a09"
      accentColor={COACHEDBY_RED}
      onEnded={onEnded ?? undefined}
      onTimeUpdate={onEnded ? (event) => {
        const media = event.currentTarget as HTMLMediaElement;
        if (!media.seeking && isFinalVideoFrame(media.currentTime, media.duration)) {
          onEnded();
        }
      } : undefined}
      autoPlay={autoPlay}
      streamType="on-demand"
    />
  );
}
