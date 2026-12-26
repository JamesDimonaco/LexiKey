"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Trophy } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { trackEvent, trackStreak } from "@/hooks/usePostHog";
import { useRestartKeys } from "@/hooks/useRestartKeys";
import { MAX_MISSED_WORDS_SAVED, setupKey } from "@/lib/challenges";
import { score, type RunState } from "@/lib/challengeRun";
import { RestartPrompt } from "../RestartPrompt";
import { StreakCelebration } from "../SessionComplete";
import { Eraser } from "./ChaseTrack";

type Saved = FunctionReturnType<typeof api.challenges.finishRun>;

/** How a run went. Saves it, once, when it first shows. */
export function RunOver({
  run,
  userId,
  onRestart,
  onChangeChallenge,
  onLeave,
}: {
  run: RunState;
  userId: Id<"users">;
  onRestart: () => void;
  onChangeChallenge: () => void;
  onLeave: () => void;
}) {
  const finishRun = useMutation(api.challenges.finishRun);
  const [saved, setSaved] = useState<Saved | "saving" | "failed">("saving");
  const hasSaved = useRef(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const pressesLeft = useRestartKeys(onRestart, false);

  const right = score(run);
  const missed = run.results.filter((result) => !result.correct);
  const wasCaught = run.over === "caught";

  useEffect(() => {
    regionRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    if (hasSaved.current) return;
    hasSaved.current = true;

    const setup = setupKey(run.setup);
    trackEvent("challenge_finished", {
      setup,
      score: right,
      wordsTyped: run.results.length,
      durationSeconds: Math.round(run.activeSeconds),
      endedBy: run.over,
    });
    // Caught before one word was finished: nothing to keep
    if (run.results.length === 0) return;

    finishRun({
      userId,
      setup: run.setup,
      wordsTyped: run.results.length,
      wordsCorrect: right,
      typingSeconds: run.typingSeconds,
      durationSeconds: run.activeSeconds,
      missedWords: missed
        .slice(0, MAX_MISSED_WORDS_SAVED)
        .map((result) => result.word),
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
    })
      .then((result) => {
        setSaved(result);
        if (result.streak) trackStreak(result.streak);
      })
      .catch((error) => {
        console.error("[Challenge] Failed to save run:", error);
        setSaved("failed");
        trackEvent("challenge_save_failed", {
          setup,
          message: error instanceof Error ? error.message : String(error),
        });
      });
    // The run is over, so nothing it reads can change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = typeof saved === "object" ? saved : null;

  return (
    <div
      ref={regionRef}
      tabIndex={-1}
      role="region"
      aria-labelledby="run-over-heading run-score"
      className="mx-auto w-full max-w-3xl space-y-6 outline-none"
    >
      <div className="rounded-2xl border bg-card p-5 sm:p-8">
        <h1
          id="run-over-heading"
          className="flex items-center gap-4 text-3xl font-bold sm:text-4xl"
        >
          {wasCaught && <Eraser className="h-12 w-14 shrink-0" />}
          {wasCaught ? "The eraser caught you!" : "Run over"}
        </h1>
        <p id="run-score" className="mt-6 text-xl">
          <strong className="text-5xl leading-tight">{right}</strong>{" "}
          {right === 1 ? "word" : "words"} right
        </p>
        {/* Always two lines high, so the buttons stay put when it saves */}
        <div role="status" className="min-h-[3.2em]">
          {run.results.length === 0 ? (
            <p>It got you before the first word. Have another go.</p>
          ) : saved === "failed" ? (
            <p className="font-semibold text-bad">
              This run was not saved. Something went wrong on our side.
            </p>
          ) : (
            result && (
              <>
                <BestLine right={right} previousBest={result.previousBest} />
                {/* A step is too small to show in the level itself */}
                {result.newLevel !== null && (
                  <p>Great run! It moved you closer to the next level.</p>
                )}
              </>
            )
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-4">
          <Button variant="action" size="lg" onClick={onRestart}>
            Play again
          </Button>
          <Button size="lg" onClick={onChangeChallenge}>
            Change challenge
          </Button>
          <Button size="lg" variant="ghost" onClick={onLeave}>
            Back to practice
          </Button>
        </div>
        <RestartPrompt pressesLeft={pressesLeft} action="play again" />
      </div>

      {result?.streak && <StreakCelebration streakResult={result.streak} />}

      {missed.length > 0 && (
        <section className="rounded-2xl border bg-card p-5 sm:p-8">
          <h2 className="text-xl font-bold">Words you missed</h2>
          <ul className="mt-3 divide-y">
            {missed.map((result, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5"
              >
                <span className="text-xl font-bold">{result.word}</span>
                <span className="text-muted-foreground">
                  you typed “{result.typed}”
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BestLine({
  right,
  previousBest,
}: {
  right: number;
  previousBest: number | null;
}) {
  if (previousBest === null) return <p>Your first score for this one.</p>;
  if (right <= previousBest) return <p>Your best is {previousBest}.</p>;
  return (
    <p className="flex items-center gap-2 font-semibold text-good">
      <Trophy className="size-5 shrink-0" aria-hidden="true" />
      A new best! It was {previousBest} before.
    </p>
  );
}
