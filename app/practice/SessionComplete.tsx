"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SignUpButton } from "@clerk/nextjs";
import { Flame, Snowflake, Trophy, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { WordResult, StreakResult, StruggleWord } from "@/lib/types";
import {
  trackEvent,
  trackWordMastered,
  updateUserProperties,
  incrementUserProperty,
  triggerSurveyEligibility,
} from "@/hooks/usePostHog";
import { BACKSPACE_THRESHOLD } from "@/hooks/usePracticeSession";
import { formatDuration } from "@/lib/formatDuration";
import { formatLevel } from "@/lib/formatLevel";
import { useRestartKeys } from "@/hooks/useRestartKeys";
import { RestartPrompt } from "./RestartPrompt";

type SessionCompleteProps = {
  results: WordResult[];
  /** Struggle bucket as it stood when the session's words were generated */
  struggleWordsAtStart?: StruggleWord[];
  currentLevel: number;
  onRestart: () => void;
  /** A space already came after the last word: it is the first of the three */
  endedWithSpace?: boolean;
  /** Return to the session setup screen */
  onChangeFocus?: () => void;
  showTimerPressure?: boolean;
  isAnonymous?: boolean;
  showTypingSpeed: boolean;
  // Mode tracking
  inputMode: "visible" | "voice";
  displayMode: "sentence" | "word";
  /** Report that the voice mangled a word (dictation sessions only) */
  onReportInaudible?: (word: string) => void;
  streakResult?: StreakResult | null;
  hasSaveFailed?: boolean;
};

export function SessionComplete({
  results,
  struggleWordsAtStart,
  currentLevel,
  onRestart,
  endedWithSpace = false,
  onChangeFocus,
  showTimerPressure = false,
  isAnonymous = false,
  showTypingSpeed,
  inputMode,
  displayMode,
  onReportInaudible,
  streakResult,
  hasSaveFailed = false,
}: SessionCompleteProps) {
  // Only show WPM in sentence mode with visible words (not voice/dictation)
  const shouldShowWPM =
    showTypingSpeed && displayMode === "sentence" && inputMode === "visible";
  const containerRef = useRef<HTMLDivElement>(null);

  const accuracy = Math.round(
    (results.filter((r) => r.correct).length / results.length) * 100,
  );
  const totalTime = Math.round(
    results.reduce((sum, r) => sum + r.timeSpent, 0),
  );
  const totalTimeMinutes = totalTime / 60;

  // Calculate WPM (words per minute)
  // Using standard: WPM = (total characters / 5) / time in minutes
  // Words swiped or tapped in whole have no time, so they don't count
  const totalCharacters = results.reduce(
    (sum, r) => sum + (r.timeSpent > 0 ? r.word.length : 0),
    0,
  );
  const wpm =
    totalTimeMinutes > 0
      ? Math.round(totalCharacters / 5 / totalTimeMinutes)
      : 0;

  // Struggle words: incorrect OR hesitation OR too many backspaces
  const struggleWords = results.filter(
    (r) =>
      !r.correct ||
      r.hesitationDetected ||
      r.backspaceCount > BACKSPACE_THRESHOLD,
  );
  const totalBackspaces = results.reduce((sum, r) => sum + r.backspaceCount, 0);

  // Words that graduated out of the review bucket this session. Mirrors the
  // server's rule exactly: 3 consecutive clean attempts deletes the word, a
  // struggle resets the counter (and re-adds it if it had just graduated).
  const masteredWordDetails = useMemo(() => {
    if (!struggleWordsAtStart?.length) return [];

    const counters = new Map(
      struggleWordsAtStart.map((w) => [
        w.word.toLowerCase(),
        w.consecutiveCorrect,
      ]),
    );
    const attempts = new Map<string, number>();
    const mastered = new Map<
      string,
      { phonicsGroup: string; attemptsThisSession: number }
    >();

    for (const r of results) {
      const key = r.word.toLowerCase();
      if (!counters.has(key)) continue;

      attempts.set(key, (attempts.get(key) ?? 0) + 1);

      const wasStruggle =
        !r.correct ||
        r.hesitationDetected ||
        r.backspaceCount > BACKSPACE_THRESHOLD;

      if (wasStruggle) {
        counters.set(key, 0);
        mastered.delete(key); // back in the bucket
      } else {
        const next = (counters.get(key) ?? 0) + 1;
        counters.set(key, next);
        if (next >= 3) {
          mastered.set(key, {
            phonicsGroup: r.phonicsGroup,
            attemptsThisSession: attempts.get(key) ?? next,
          });
        }
      }
    }

    // Return in original-casing, session order
    return results
      .filter(
        (r, i, arr) =>
          arr.findIndex(
            (x) => x.word.toLowerCase() === r.word.toLowerCase(),
          ) === i,
      )
      .filter((r) => mastered.has(r.word.toLowerCase()))
      .map((r) => ({ word: r.word, ...mastered.get(r.word.toLowerCase())! }));
  }, [results, struggleWordsAtStart]);

  const masteredWords = useMemo(
    () => masteredWordDetails.map((m) => m.word),
    [masteredWordDetails],
  );

  const pressesLeft = useRestartKeys(onRestart, endedWithSpace);

  // Focus container for keyboard events and track analytics
  useEffect(() => {
    // The heading, not the middle of a tall screen
    containerRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });

    // Update user properties for segmentation
    updateUserProperties({
      currentLevel,
      struggleWordsCount: struggleWords.length,
    });

    // Increment lifetime stats
    incrementUserProperty("totalWords", results.length);
    incrementUserProperty("totalSessions", 1);

    // Track session complete view (existing)
    trackEvent("session_complete_viewed", {
      accuracy,
      wordCount: results.length,
      struggleWordsCount: struggleWords.length,
      totalTime,
      wpm: shouldShowWPM ? wpm : null,
      isAnonymous,
      inputMode,
      displayMode,
    });

    // Trigger survey eligibility after 5 sessions (check in PostHog)
    triggerSurveyEligibility("after_5_sessions", {
      accuracy,
      currentLevel,
    });

    // One event per word that graduated out of the review bucket this session
    for (const m of masteredWordDetails) {
      trackWordMastered({
        word: m.word,
        phonicsGroup: m.phonicsGroup,
        attemptsThisSession: m.attemptsThisSession,
      });
    }
    // Analytics must fire exactly once when the completion screen mounts,
    // not again on re-renders — the values are frozen for this session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats: { label: string; value: string }[] = [
    { label: "Words", value: String(results.length) },
    { label: "Right", value: `${accuracy}%` },
  ];
  // Smaller, and in a sentence: this is not a speed test
  const speed = [
    ...(shouldShowWPM && wpm > 0 ? [`${wpm} words per minute`] : []),
    ...(showTimerPressure
      ? [
          ...(totalTime > 0 ? [formatDuration(totalTime)] : []),
          `${totalBackspaces} ${totalBackspaces === 1 ? "backspace" : "backspaces"}`,
        ]
      : []),
  ];
  const isTopLevel = currentLevel >= 10;
  const nextLevel = Math.floor(currentLevel) + 1;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="region"
      aria-labelledby="session-complete-heading last-word-result"
      className="mx-auto w-full max-w-3xl space-y-6 outline-none"
    >
      <div className="rounded-2xl border bg-card p-5 sm:p-8">
        <h1
          id="session-complete-heading"
          className="text-3xl font-bold sm:text-4xl"
        >
          Session complete
        </h1>
        {/* Focus lands here before the last word's result could be read out */}
        <p id="last-word-result" hidden>
          Your last word was{" "}
          {results.at(-1)?.correct ? "right" : "not quite right"}.
        </p>
        <p className="mt-1 text-lg text-muted-foreground">
          {accuracy >= 85
            ? "Great job!"
            : accuracy >= 70
              ? "Good work. Keep practicing!"
              : "Good effort. Take your time."}
        </p>

        <div className="@container mt-7">
          <div className="grid gap-x-12 gap-y-8 @xl:grid-cols-2">
            <div>
              <dl className="flex flex-wrap gap-x-12 gap-y-4">
                {stats.map(({ label, value }) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-4xl font-bold leading-tight">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              {speed.length > 0 && (
                <p className="mt-3 text-muted-foreground">{speed.join(", ")}</p>
              )}
            </div>
            <section>
              <h2 className="text-xl font-bold">
                {inputMode === "voice" ? "Listening level" : "Level"}{" "}
                {formatLevel(currentLevel)}
              </h2>
              <p className="mb-3 text-muted-foreground">
                {isTopLevel
                  ? "This is the top level."
                  : `On the way to level ${nextLevel}`}
              </p>
              {!isTopLevel && (
                <ProgressBar
                  label={`Progress to level ${nextLevel}`}
                  value={Math.round((currentLevel % 1) * 100)}
                  max={100}
                  valueText={`${Math.round((currentLevel % 1) * 100)}% of the way`}
                />
              )}
            </section>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-4">
          <Button variant="action" size="lg" onClick={onRestart}>
            Practice again
          </Button>
          {onChangeFocus && (
            <Button size="lg" onClick={onChangeFocus}>
              Change practice
            </Button>
          )}
        </div>
        <RestartPrompt
          pressesLeft={pressesLeft}
          action="restart the session"
        />
        {/* Below the buttons, so they stay put when it shows */}
        {hasSaveFailed && (
          <p role="alert" className="mt-4 font-semibold text-bad">
            This session was not saved. Something went wrong on our side.
          </p>
        )}
      </div>

      {streakResult && <StreakCelebration streakResult={streakResult} />}

      {masteredWords.length > 0 && !hasSaveFailed && (
        <MasteredWordsDisplay masteredWords={masteredWords} />
      )}

      {struggleWords.length > 0 && (
        <StruggleWordsDisplay
          struggleWords={struggleWords}
          areSaved={!hasSaveFailed}
          onReportInaudible={
            inputMode === "voice" ? onReportInaudible : undefined
          }
        />
      )}

      {isAnonymous && (
        <section className="px-5 pt-4 sm:px-8">
          <h2 className="text-xl font-bold">Save your progress</h2>
          <p className="mb-5 mt-1 text-muted-foreground">
            A free account keeps your level and your tricky words, on any
            device.
          </p>
          <SignUpButton mode="modal">
            <Button>Sign up for free</Button>
          </SignUpButton>
        </section>
      )}
    </div>
  );
}

function MasteredWordsDisplay({ masteredWords }: { masteredWords: string[] }) {
  return (
    <section className="rounded-2xl border-2 border-good bg-good-soft p-5 sm:p-8">
      <h2 className="flex items-center gap-2.5 text-2xl font-bold">
        <Trophy className="size-7 shrink-0 text-good" aria-hidden="true" />
        Words you&apos;ve learned
      </h2>
      <p className="mt-1">
        Right three times in a row, so they are off your tricky list.
      </p>
      <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-4 text-4xl font-bold">
        {masteredWords.map((word) => (
          <li
            key={word}
            className="border-b-4 border-good leading-tight text-good"
          >
            {word}
          </li>
        ))}
      </ul>
    </section>
  );
}

function StruggleWordsDisplay({
  struggleWords,
  areSaved,
  onReportInaudible,
}: {
  struggleWords: WordResult[];
  areSaved: boolean;
  /** Only passed for dictation sessions — a shown word can't be inaudible */
  onReportInaudible?: (word: string) => void;
}) {
  const [reported, setReported] = useState<string[]>([]);

  const report = (word: string) => {
    if (reported.includes(word)) return;
    setReported((prev) => [...prev, word]);
    onReportInaudible?.(word);
  };

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-8">
      <h2 className="text-xl font-bold">Words to practice again</h2>
      <p className="mt-1 max-w-prose text-muted-foreground empty:hidden">
        {areSaved &&
          "These are on your tricky list now. They will come back in later sessions."}
        {onReportInaudible &&
          " If the voice said one badly, tell us and it won't be spoken to you again."}
      </p>
      <p role="status" className="sr-only">
        {reported.length > 0 && `${reported.at(-1)} won't be spoken again`}
      </p>
      <ul className="mt-3 divide-y">
        {struggleWords.map((r) => {
          const reasons: string[] = [];
          if (!r.correct) reasons.push(`you typed “${r.userInput}”`);
          if (r.hesitationDetected) reasons.push("took a while");
          if (r.backspaceCount > BACKSPACE_THRESHOLD)
            reasons.push(`${r.backspaceCount} backspaces`);

          return (
            <li
              key={r.wordId}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5"
            >
              <span className="text-xl font-bold">{r.word}</span>
              <span className="text-muted-foreground">
                {reasons.join(", ")}
              </span>
              {onReportInaudible && (
                // Stays after a press, so keyboard focus has somewhere to be
                <Button
                  className="ml-auto aria-disabled:border-transparent aria-disabled:shadow-none"
                  aria-disabled={reported.includes(r.word)}
                  onClick={() => report(r.word)}
                >
                  <VolumeX aria-hidden="true" />
                  {reported.includes(r.word)
                    ? "Won't be spoken again"
                    : "Couldn't hear it"}
                  <span className="sr-only">({r.word})</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StreakCelebration({ streakResult }: { streakResult: StreakResult }) {
  const { status, milestone, currentStreak } = streakResult;

  // Only the moments worth a gentle callout: hitting a milestone, or a
  // freeze quietly saving the day. Everyday increments stay invisible here -
  // the progress panel is where day-to-day streaks live.
  if (status !== "freeze_used" && milestone === null) {
    return null;
  }

  return (
    <div
      role="status"
      className="relative overflow-hidden rounded-2xl border-2 border-review bg-review-soft p-5 text-review sm:px-8"
    >
      {milestone !== null ? (
        <>
          <ConfettiBurst />
          <p className="flex items-center gap-2.5 text-xl font-bold">
            <Flame className="size-6 shrink-0" aria-hidden="true" />
            {milestone}-day streak!
          </p>
          <p className="mt-1">
            You&apos;ve practiced {milestone} days in a row. Wonderful
            consistency.
          </p>
        </>
      ) : (
        <p className="flex items-center gap-2.5 font-semibold">
          <Snowflake className="size-5 shrink-0" aria-hidden="true" />A freeze
          covered your missed day. Your {currentStreak}-day streak is safe.
        </p>
      )}
    </div>
  );
}

// A handful of lightweight CSS-only confetti particles. Purely decorative,
// hidden from screen readers, and skipped entirely under reduced motion.
function ConfettiBurst() {
  const particles = [
    { left: "12%", delay: "0ms", color: "bg-action" },
    { left: "28%", delay: "80ms", color: "bg-good" },
    { left: "50%", delay: "40ms", color: "bg-primary" },
    { left: "72%", delay: "120ms", color: "bg-bad" },
    { left: "88%", delay: "60ms", color: "bg-action" },
  ];

  return (
    <div
      className="pointer-events-none absolute inset-0 motion-reduce:hidden"
      aria-hidden="true"
    >
      {particles.map((p, i) => (
        <span
          key={i}
          className={`confetti-particle absolute top-0 h-2 w-2 rounded-full ${p.color}`}
          style={{ left: p.left, animationDelay: p.delay }}
        />
      ))}
    </div>
  );
}
