"use client";

import { Eye, EyeOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RevealState } from "@/hooks/useReveal";

/** Hear the word again, or peek at it. Peeks get longer: 1s, 2s, then stay. */
export function DictationControls({
  reveal,
  onRepeat,
  inputRef,
}: {
  reveal: RevealState & { toggle: () => void };
  onRepeat: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const { isRevealed, isPermanent, progress, nextDuration } = reveal;
  const seconds = nextDuration === null ? null : nextDuration / 1000;
  const label = isRevealed
    ? "Hide the word"
    : seconds === null
      ? "Show the word"
      : `Show the word for ${seconds} ${seconds === 1 ? "second" : "seconds"}`;

  return (
    <>
      <Button
        onClick={() => {
          onRepeat();
          inputRef.current?.focus();
        }}
      >
        <Volume2 aria-hidden="true" />
        Hear it again
      </Button>
      <Button
        className="relative overflow-hidden"
        onClick={() => {
          reveal.toggle();
          inputRef.current?.focus();
        }}
      >
        {isRevealed && !isPermanent && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-marker-fill/40"
            style={{ width: `${progress}%` }}
          />
        )}
        <span className="relative flex items-center gap-2">
          {isRevealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {label}
        </span>
      </Button>
    </>
  );
}
