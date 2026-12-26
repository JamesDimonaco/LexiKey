"use client";

import { useEffect, useReducer } from "react";
import { orderWords, wordsForSetup, type ChallengeSetup } from "@/lib/challenges";
import { runReducer, startRun } from "@/lib/challengeRun";
import type { ThresholdParams } from "@/lib/thresholdCalculator";
import { WORD_POOL } from "@/lib/wordPool";

const TICK_MS = 100;

/** One run of a challenge. The rules are in lib/challengeRun.ts; this gives them
 * the time. Everything is fixed when the run starts. */
export function useChallengeRun({
  setup,
  level,
  pace,
  inaudibleWords,
}: {
  setup: ChallengeSetup;
  level: number;
  pace: ThresholdParams;
  inaudibleWords: string[];
}) {
  const [run, dispatch] = useReducer(runReducer, null, () =>
    startRun(
      setup,
      orderWords(
        wordsForSetup(WORD_POOL, setup, inaudibleWords),
        level,
        Math.random,
      ),
      pace,
    ),
  );

  // Only the chase changes while nobody types
  const needsTicks =
    run.setup.kind === "chase" && run.clockAt !== null && run.over === null;
  useEffect(() => {
    if (!needsTicks) return;
    const timer = setInterval(
      () => dispatch({ type: "tick", now: performance.now() }),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [needsTicks]);

  // A phone can leave the page without taking focus from the box
  useEffect(() => {
    const onChange = () => {
      if (document.hidden) dispatch({ type: "pause", now: performance.now() });
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return {
    run,
    type: (value: string) =>
      dispatch({ type: "type", value, now: performance.now() }),
    pause: () => dispatch({ type: "pause", now: performance.now() }),
    end: () => dispatch({ type: "end", now: performance.now() }),
  };
}
