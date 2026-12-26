"use client";

import { useEffect, useRef } from "react";
import { Volume2, X } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useChallengeRun } from "@/hooks/useChallengeRun";
import {
  WORDS_WORTH_ASKING_ABOUT,
  useLeaveWarning,
} from "@/hooks/useLeaveWarning";
import { trackEvent } from "@/hooks/usePostHog";
import { useTTS } from "@/hooks/useTTS";
import {
  inputModeOf,
  leadText,
  setupKey,
  type ChallengeSetup,
} from "@/lib/challenges";
import {
  isWarmingUp,
  score,
  speedPercent,
  wordAt,
  type RunState,
} from "@/lib/challengeRun";
import {
  DEFAULT_LISTEN_THRESHOLD_PARAMS,
  DEFAULT_THRESHOLD_PARAMS,
} from "@/lib/thresholdCalculator";
import type { UserProgressData } from "../PracticeSession";
import { TypingSheet } from "../TypingSheet";
import { ChaseTrack } from "./ChaseTrack";
import { RunOver } from "./RunOver";
import { RunWords } from "./RunWords";

const SLIP = "That is a mistake. Press Space for the next word.";
const NO_SOUND = "The sound did not play. Press Hear it again.";

export function ChallengeRun({
  setup,
  userId,
  userProgress,
  onRestart,
  onChangeChallenge,
  onLeave,
}: {
  setup: ChallengeSetup;
  userId: Id<"users">;
  userProgress: UserProgressData;
  onRestart: () => void;
  onChangeChallenge: () => void;
  onLeave: () => void;
}) {
  const { settings } = useAccessibility();
  const isListening = inputModeOf(setup) === "listen";
  const { run, type, pause, end } = useChallengeRun({
    setup,
    level: isListening
      ? userProgress.effectiveListenLevel
      : userProgress.effectiveLevel,
    pace: isListening
      ? DEFAULT_LISTEN_THRESHOLD_PARAMS
      : (userProgress.effectiveThresholdParams ?? DEFAULT_THRESHOLD_PARAMS),
    inaudibleWords: userProgress.effectiveInaudibleWords,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const isOver = run.over !== null;
  const word = wordAt(run, run.index);

  const {
    speakWord,
    stop,
    hasFailed: hasNoSound,
  } = useTTS(settings.voiceSpeed, settings.voice);
  useEffect(() => {
    if (!isListening) return;
    if (isOver) {
      stop();
      return;
    }
    const timer = setTimeout(() => speakWord(word.text), 300);
    return () => clearTimeout(timer);
  }, [isListening, isOver, run.index, word.text, speakWord, stop]);

  useEffect(() => {
    trackEvent("challenge_started", { setup: setupKey(setup) });
    // Once per run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLeaveWarning(!isOver && run.results.length >= WORDS_WORTH_ASKING_ABOUT);

  if (isOver) {
    return (
      <RunOver
        run={run}
        userId={userId}
        onRestart={onRestart}
        onChangeChallenge={onChangeChallenge}
        onLeave={onLeave}
      />
    );
  }

  return (
    // Tall enough to keep the footer out of sight while typing
    <div
      data-typing-session
      className="mx-auto min-h-[calc(100dvh-10rem)] w-full max-w-4xl"
      onBlur={(e) => {
        if (e.target === inputRef.current) pause();
      }}
    >
      <h1 className="sr-only">
        {setup.kind === "chase" ? "Eraser chase" : "Endless challenge"}
      </h1>

      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <p className="text-xl font-bold">{score(run)} right</p>
        <Button
          variant="ghost"
          className="-mr-4"
          // Nothing typed is nothing to show
          onClick={run.results.length > 0 ? end : onChangeChallenge}
        >
          End run
        </Button>
      </div>
      {setup.kind === "endless" ? (
        <Mistakes made={run.mistakes} allowed={setup.mistakesAllowed} />
      ) : (
        <>
          <p className="flex flex-wrap justify-between gap-x-6">
            <span className="font-semibold">{leadText(run.lead)}</span>
            <span className="text-muted-foreground">
              {chaserText(run)}
            </span>
          </p>
          {/* Pinned: on a phone the words scroll past it */}
          <div className="sticky top-0 z-10 -mx-2 mb-3 bg-background px-2 py-1.5">
            <ChaseTrack lead={run.lead} />
          </div>
        </>
      )}

      <TypingSheet
        wordIndex={run.index}
        inputRef={inputRef}
        value={run.typed}
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => {
          // Space finishes the word wherever the caret is. A phone keyboard may
          // not say it was Space; then it shows up at the end of the text.
          if (e.key !== " ") return;
          e.preventDefault();
          type(`${run.typed} `);
        }}
        label={
          isListening ? "Type the word you hear" : `Type this word: ${word.text}`
        }
        hint={hintFor(run, isListening, hasNoSound)}
        announcement={announce(run, isListening)}
        note={noteFor(run, isListening && hasNoSound)}
        controls={
          isListening && (
            <Button
              onClick={() => {
                speakWord(word.text);
                inputRef.current?.focus();
              }}
            >
              <Volume2 aria-hidden="true" />
              Hear it again
            </Button>
          )
        }
      >
        {(isFocused) => (
          <RunWords
            run={run}
            isFocused={isFocused}
            isListening={isListening}
            isBlind={settings.blindMode}
          />
        )}
      </TypingSheet>
    </div>
  );
}

function Mistakes({ made, allowed }: { made: number; allowed: number }) {
  return (
    <p className="mb-4 flex min-h-6 flex-wrap items-center gap-x-3">
      <span>
        {allowed === 1
          ? "The first mistake ends it"
          : `${made} of ${allowed} mistakes`}
      </span>
      {allowed > 1 && (
        <span aria-hidden="true" className="flex gap-1.5">
          {Array.from({ length: allowed }, (_, i) => (
            <span
              key={i}
              className="flex size-6 items-center justify-center rounded-md border-2 border-input bg-card data-used:border-bad data-used:bg-bad-soft"
              data-used={i < made || undefined}
            >
              {i < made && <X className="size-5 text-bad" strokeWidth={3} />}
            </span>
          ))}
        </span>
      )}
    </p>
  );
}

function chaserText(run: RunState) {
  if (isWarmingUp(run)) return "Eraser learning your pace";
  const percent = speedPercent(run);
  return percent === 0
    ? "Eraser at your pace"
    : `Eraser ${percent}% faster than your pace`;
}

function hintFor(run: RunState, isListening: boolean, hasNoSound: boolean) {
  if (run.slip !== null) return SLIP;
  if (isListening && hasNoSound) return NO_SOUND;
  if (run.clockAt === null) {
    return run.index === 0 && run.typed === ""
      ? "The run starts with your first letter."
      : "Paused. Your next letter starts it again.";
  }
  return isListening
    ? "Type the word you hear, then press Space."
    : "Type the marked word, then press Space.";
}

/** Read out as each new word comes up. The word, or its number, keeps every
 * message different: a live region stays silent if its text is unchanged. */
function announce(run: RunState, isListening: boolean): string {
  const last = run.results.at(-1);
  if (!last) return "";
  const { setup } = run;
  const standing =
    setup.kind === "chase"
      ? `${leadText(last.lead)}.`
      : last.correct
        ? ""
        : `${run.mistakes} of ${setup.mistakesAllowed} mistakes.`;
  const next = isListening
    ? `Word ${run.index + 1}.`
    : `Next: ${wordAt(run, run.index).text}`;
  return [last.correct ? "Correct." : "Not quite.", standing, next]
    .filter(Boolean)
    .join(" ");
}

function noteFor(run: RunState, hasNoSound: boolean): string {
  if (run.slip !== null) return SLIP;
  return hasNoSound ? NO_SOUND : "";
}
