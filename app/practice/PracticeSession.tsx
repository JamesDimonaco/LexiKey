"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useUserProgress } from "@/hooks/useUserProgress";
import { usePracticeSession } from "@/hooks/usePracticeSession";
import { isStruggle } from "@/lib/spelling";
import { SessionConfig, StreakResult, WordResult } from "@/lib/types";
import { getPattern } from "@/lib/phonicsPatterns";
import { formatLevel } from "@/lib/formatLevel";
import { trackEvent, trackStreak } from "@/hooks/usePostHog";
import {
  WORDS_WORTH_ASKING_ABOUT,
  useLeaveWarning,
} from "@/hooks/useLeaveWarning";
import {
  adjustThresholdFromSession,
  DEFAULT_THRESHOLD_PARAMS,
  DEFAULT_LISTEN_THRESHOLD_PARAMS,
} from "@/lib/thresholdCalculator";

import { Loading } from "@/components/Loading";
import { OnboardingTour } from "@/components/OnboardingTour";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RefreshCw } from "lucide-react";
import { SentenceModeView } from "./SentenceModeView";
import { SingleWordView } from "./SingleWordView";
import { SessionComplete } from "./SessionComplete";
import { SessionSetup } from "./SessionSetup";
import { Challenges } from "./challenges/Challenges";
import { CHALLENGES_PARAM } from "./challenges/challengesParam";
import { ChallengesBanner } from "./challenges/ChallengesBanner";

export type UserProgressData = ReturnType<typeof useUserProgress>;

/** Human label for the session's focus, shown in the session header */
function focusLabel(config: SessionConfig): string {
  switch (config.focus.type) {
    case "review":
      return "Tricky words";
    case "pattern":
      return getPattern(config.focus.patternId)?.label ?? "Pattern";
    default:
      return "Smart mix";
  }
}

/**
 * Orchestrates the practice flow: setup screen → active session → complete.
 * Session config is local state only; nothing here touches Convex until a
 * finished session's summary is saved.
 */
export function PracticeSession({
  isFirstVisit,
  aside,
}: {
  isFirstVisit: boolean;
  /** Shown beside the setup screen, and out of the way while typing */
  aside: React.ReactNode;
}) {
  const userProgress = useUserProgress();
  const [config, setConfig] = useState<SessionConfig | null>(null);
  // Bumped per started session so ActiveSession remounts with fresh state
  const [sessionKey, setSessionKey] = useState(0);
  const [isInChallenges, setIsInChallenges] = useState(() =>
    new URLSearchParams(window.location.search).has(CHALLENGES_PARAM),
  );
  const [hasLeftSetup, setHasLeftSetup] = useState(false);

  const startSession = useCallback((newConfig: SessionConfig) => {
    setConfig(newConfig);
    setHasLeftSetup(true);
    setSessionKey((key) => key + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const backToSetup = useCallback(() => {
    setConfig(null);
    setIsInChallenges(false);
    window.history.replaceState(null, "", "/"); // Or a reload goes back to them
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  if (userProgress.isLoading) {
    return <Loading />;
  }

  if (isInChallenges) {
    return <Challenges userProgress={userProgress} onLeave={backToSetup} />;
  }

  if (!config) {
    const showIntro = isFirstVisit && !hasLeftSetup;
    return (
      <>
        <SessionSetup
          struggleWordCount={userProgress.effectiveStruggleWords.length}
          onStart={startSession}
          showIntro={showIntro}
          focusHeading={hasLeftSetup}
          banner={
            !showIntro && (
              <ChallengesBanner
                onOpen={() => {
                  trackEvent("challenges_opened", {
                    isAnonymous: userProgress.isAnonymous,
                  });
                  setIsInChallenges(true);
                  setHasLeftSetup(true);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}
              />
            )
          }
          aside={aside}
        />
        {/* One thing at a time: the tour waits until the introduction is gone */}
        {!showIntro && (
          <OnboardingTour
            userId={userProgress.currentUser?._id}
            hasCompletedTourInDb={
              userProgress.currentUser?.stats.hasCompletedTour
            }
          />
        )}
      </>
    );
  }

  return (
    <ActiveSession
      key={sessionKey}
      config={config}
      userProgress={userProgress}
      onStart={startSession}
      onChangeFocus={backToSetup}
    />
  );
}

function ActiveSession({
  config,
  userProgress,
  onStart,
  onChangeFocus,
}: {
  config: SessionConfig;
  userProgress: UserProgressData;
  onStart: (config: SessionConfig) => void;
  onChangeFocus: () => void;
}) {
  const { settings } = useAccessibility();

  const {
    isAnonymous,
    isLoading: isUserLoading,
    effectiveLevel,
    effectiveListenLevel,
    effectiveStruggleWords,
    effectiveInaudibleWords,
    effectiveThresholdParams,
    effectiveListenThresholdParams,
    currentUser,
    anonymousUser,
    updateAnonymousStats,
    updateAnonymousThreshold,
    reportAnonymousInaudible,
    reportInaudibleWord,
  } = userProgress;

  const finishSession = useMutation(api.practiceSessions.finishSession);
  const [streakResult, setStreakResult] = useState<StreakResult | null>(null);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  /** Goes up with "Practice again", so a slow save can't speak for the next one */
  const sessionRef = useRef(0);
  const [leave, setLeave] = useState<(() => void) | null>(null);

  // The input mode is fixed for a whole session, so the level and the
  // hesitation threshold are chosen once here. Listening and reading each keep
  // their own — mixing them measures neither.
  // A copy, so changing the setting in another tab can't switch this one.
  const [dictationMode] = useState(settings.dictationMode);
  const [coverWord] = useState(settings.coverWord && !settings.dictationMode);
  const inputMode: "see" | "listen" = dictationMode ? "listen" : "see";
  const sessionLevel =
    inputMode === "listen" ? effectiveListenLevel : effectiveLevel;
  const sessionThresholdParams =
    inputMode === "listen"
      ? (effectiveListenThresholdParams ?? DEFAULT_LISTEN_THRESHOLD_PARAMS)
      : (effectiveThresholdParams ?? DEFAULT_THRESHOLD_PARAMS);

  // Handle finishing session - save results to appropriate storage
  const handleFinishSession = useCallback(
    async (
      allResults: WordResult[],
      newLevel: number,
      durationSeconds: number,
    ) => {
      // Build word results with wasStruggle flag for bucket processing
      const wordResultsForBucket = allResults.map((r) => ({
        word: r.word,
        phonicsGroup: r.phonicsGroup,
        wasStruggle: isStruggle(r),
        inputMode,
      }));

      // Extract timing data for threshold adjustment (only correct words, and
      // looking at one again is not typing it)
      const sessionTimings = allResults
        .filter((r) => r.correct && !r.peeked)
        .map((r) => ({ wordLen: r.word.length, time: r.timeSpent }));

      // Gradually adjust the threshold for THIS mode only
      const adjustedThreshold = adjustThresholdFromSession(
        sessionThresholdParams,
        sessionTimings,
      );

      if (isAnonymous) {
        // Pass ALL word results so graduation logic can increment consecutiveCorrect
        updateAnonymousStats(
          allResults.length,
          newLevel,
          wordResultsForBucket,
          inputMode,
        );
        // Update threshold (gradual adjustment)
        updateAnonymousThreshold(adjustedThreshold, inputMode);
      } else if (currentUser) {
        const session = sessionRef.current;
        try {
          const result = await finishSession({
            userId: currentUser._id,
            mode: config.focus.type === "review" ? "review" : "practice",
            inputMode,
            displayMode: config.flow,
            phonicsGroupFocus:
              config.focus.type === "pattern"
                ? config.focus.patternId
                : undefined,
            durationSeconds,
            newLevel,
            thresholdParams: adjustedThreshold,
            timezoneOffsetMinutes: new Date().getTimezoneOffset(),
            wordResults: allResults.map((r, i) => ({
              word: r.word,
              phonicsGroup: r.phonicsGroup,
              timeSpent: r.timeSpent,
              backspaceCount: r.backspaceCount,
              wasCorrect: r.correct,
              hesitationDetected: r.hesitationDetected,
              wasStruggle: wordResultsForBucket[i].wasStruggle,
            })),
          });
          if (session === sessionRef.current) setStreakResult(result);
          trackStreak(result);
        } catch (error) {
          if (session === sessionRef.current) setHasSaveFailed(true);
          console.error("[Session] Failed to save session:", error);
          trackEvent("practice_session_save_failed", {
            wordCount: allResults.length,
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }
    },
    [
      isAnonymous,
      inputMode,
      config,
      sessionThresholdParams,
      currentUser,
      updateAnonymousStats,
      updateAnonymousThreshold,
      finishSession,
    ],
  );

  // "I couldn't hear that" on the results screen. Keeps the word out of future
  // listening sessions and, counted across users, shows which words the voice
  // mangles for everyone.
  const handleReportInaudible = useCallback(
    (word: string) => {
      trackEvent("word_reported_inaudible", { word, isAnonymous });

      if (isAnonymous) {
        reportAnonymousInaudible(word);
      } else if (currentUser) {
        reportInaudibleWord({ userId: currentUser._id, word }).catch((error) =>
          console.error("[Inaudible] Failed to report word:", error),
        );
      }
    },
    [isAnonymous, currentUser, reportAnonymousInaudible, reportInaudibleWord],
  );

  // Session state and handlers
  const {
    sessionWords,
    sessionStruggleWords,
    currentWordIndex,
    userInput,
    results,
    isComplete,
    endedWithSpace,
    isLoading: isSessionLoading,
    isEmpty: isSessionEmpty,
    sentenceMode,
    showFeedback,
    isCovered,
    isChecking,
    reveal,
    inputRef,
    handleInputChange,
    handleKeyDown,
    restartSession,
    refreshSession,
    handleRepeat,
    goToNextWord,
    hasNoSound,
  } = usePracticeSession({
    isAnonymous,
    isUserLoading,
    effectiveLevel: sessionLevel,
    effectiveStruggleWords,
    inaudibleWords: effectiveInaudibleWords,
    thresholdParams: sessionThresholdParams,
    currentUser,
    anonymousUser,
    config,
    dictationMode,
    coverWord,
    onFinishSession: handleFinishSession,
  });

  useLeaveWarning(!isComplete && results.length >= WORDS_WORTH_ASKING_ABOUT);

  // Loading state
  if (isUserLoading || isSessionLoading) {
    return <Loading />;
  }

  // A session with no words used to be indistinguishable from a loading one,
  // which left the user on a spinner that never resolved. Send them back to
  // setup with an explanation instead.
  if (isSessionEmpty) {
    return (
      <SessionSetup
        struggleWordCount={effectiveStruggleWords.length}
        onStart={onStart}
        focusHeading
        lastSessionWasEmpty
      />
    );
  }

  // Session complete
  if (isComplete) {
    return (
      <SessionComplete
        results={results}
        struggleWordsAtStart={sessionStruggleWords}
        currentLevel={sessionLevel}
        onRestart={() => {
          setLeave(null); // Finishing the last word can leave it open
          sessionRef.current += 1;
          setStreakResult(null);
          setHasSaveFailed(false);
          restartSession();
        }}
        endedWithSpace={endedWithSpace}
        onChangeFocus={onChangeFocus}
        showTimerPressure={settings.showTimerPressure}
        isAnonymous={isAnonymous}
        showTypingSpeed={settings.showTypingSpeed}
        inputMode={dictationMode ? "voice" : "visible"}
        displayMode={sentenceMode ? "sentence" : "word"}
        onReportInaudible={handleReportInaudible}
        streakResult={streakResult}
        hasSaveFailed={hasSaveFailed}
      />
    );
  }

  const viewProps = {
    words: sessionWords,
    currentWordIndex,
    userInput,
    results,
    inputRef,
    onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setLeave(null); // Typing again answers "Stop here?"
      handleInputChange(e);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === " " || e.key === "Enter") setLeave(null);
      handleKeyDown(e);
    },
    dictationMode,
    reveal,
    onRepeat: handleRepeat,
    hasNoSound,
    coverWord,
    isCovered,
    isChecking,
    onNextWord: () => {
      setLeave(null);
      goToNextWord();
      inputRef.current?.focus();
    },
    showHints: settings.showHints,
  };
  const wordCount = `Word ${currentWordIndex + 1} of ${sessionWords.length}`;

  return (
    // Tall enough to keep the footer out of sight while typing
    <div
      data-typing-session
      className="mx-auto min-h-[calc(100dvh-10rem)] w-full max-w-4xl"
    >
      <h1 className="sr-only">Practice session</h1>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p>
          <span className="font-semibold">{wordCount}</span>
          <span className="sr-only">. </span>
          <span className="ml-4 text-muted-foreground">
            {focusLabel(config)} at{" "}
            {inputMode === "listen" ? "listening level" : "level"}{" "}
            {formatLevel(sessionLevel)}
          </span>
        </p>
        <LeaveSession
          leave={leave}
          setLeave={setLeave}
          wordsTyped={results.length}
          onNewWords={refreshSession}
          onChangePractice={onChangeFocus}
          onStay={() => inputRef.current?.focus()}
        />
      </div>

      <div className="mb-6">
        <ProgressBar
          label="Session progress"
          value={currentWordIndex}
          max={sessionWords.length}
          valueText={wordCount}
        />
      </div>

      {sentenceMode ? (
        <SentenceModeView {...viewProps} />
      ) : (
        <SingleWordView {...viewProps} showFeedback={showFeedback} />
      )}
    </div>
  );
}

/** A session only saves at the end, so ask before a slip throws words away */
function LeaveSession({
  leave,
  setLeave,
  wordsTyped,
  onNewWords,
  onChangePractice,
  onStay,
}: {
  /** What to do on "Yes, stop". Set while the question is showing. */
  leave: (() => void) | null;
  setLeave: React.Dispatch<React.SetStateAction<(() => void) | null>>;
  wordsTyped: number;
  onNewWords: () => void;
  onChangePractice: () => void;
  onStay: () => void;
}) {
  if (leave) {
    const stay = () => {
      setLeave(null);
      onStay();
    };
    return (
      <div
        // New buttons, not the old two reused, or autoFocus would do nothing
        key="question"
        role="group"
        aria-labelledby="leave-question"
        className="flex flex-wrap items-center gap-3"
        onKeyDown={(e) => e.key === "Escape" && stay()}
      >
        <p id="leave-question">
          Stop here? Your {wordsTyped} words won&apos;t be saved.
        </p>
        <Button autoFocus onClick={stay}>
          Keep typing
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setLeave(null);
            leave();
          }}
        >
          Yes, stop
        </Button>
      </div>
    );
  }

  const ask = (action: () => void) =>
    wordsTyped < WORDS_WORTH_ASKING_ABOUT ? action() : setLeave(() => action);

  return (
    <div key="buttons" className="-mx-3 flex flex-wrap">
      <Button variant="ghost" className="px-3" onClick={() => ask(onNewWords)}>
        <RefreshCw aria-hidden="true" />
        New words
      </Button>
      <Button
        variant="ghost"
        className="px-3"
        onClick={() => ask(onChangePractice)}
      >
        Change practice
      </Button>
    </div>
  );
}
