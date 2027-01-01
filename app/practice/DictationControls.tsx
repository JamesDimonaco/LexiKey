"use client";

import { Eye, EyeOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RevealState } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

/** Hear the word again, or peek at it. Peeks get longer: 1s, 2s, then stay.
 * With the answer showing, the next word takes the peek's place. */
export function DictationControls({
  reveal,
  onRepeat,
  inputRef,
  isInSight = false,
  next,
}: {
  reveal: RevealState & { toggle: () => void };
  onRepeat: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** The word is not covered yet, so there is nothing to peek at */
  isInSight?: boolean;
  next?: { label: string; onClick: () => void };
}) {
  const { isRevealed, isPermanent, progress, nextDuration } = reveal;
  const seconds = nextDuration === null ? null : nextDuration / 1000;
  const label = isRevealed
    ? "Hide the word"
    : seconds === null
      ? "Show the word"
      : `Show for ${seconds} ${seconds === 1 ? "second" : "seconds"}`;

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
      {next ? (
        <Button variant="action" onClick={next.onClick}>
          {next.label}
        </Button>
      ) : (
        <Button
          // Keeps its place, or the page would grow with the first letter
          className={cn("relative overflow-hidden", isInSight && "invisible")}
          onClick={() => {
            reveal.toggle();
            inputRef.current?.focus();
          }}
        >
          {isRevealed && !isPermanent && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-1.5 bg-marker motion-reduce:hidden forced-colors:bg-[Highlight]"
              style={{ width: `${progress}%` }}
            />
          )}
          <span className="relative flex items-center gap-2 text-left">
            {isRevealed ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
            {label}
          </span>
        </Button>
      )}
    </>
  );
}
