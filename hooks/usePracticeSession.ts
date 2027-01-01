"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  PhonicsGroup,
  SessionConfig,
  StruggleWord,
  UserProgress,
  Word,
  WordResult,
} from "@/lib/types";
import {
  AdaptiveSessionGenerator,
  SessionOptions,
} from "@/lib/AdaptiveEngine";
import {
  BACKSPACE_THRESHOLD,
  isRightWord,
  isStruggle,
  needsCapital,
  wordToType,
} from "@/lib/spelling";
import { readSwipe } from "@/lib/swipe";
import { calculateNewUserLevel } from "@/lib/userLevel";
import {
  ThresholdParams,
  DEFAULT_THRESHOLD_PARAMS,
  getHesitationThreshold,
} from "@/lib/thresholdCalculator";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useTTS } from "./useTTS";
import { useReveal } from "./useReveal";
import { WORD_POOL } from "@/lib/wordPool";
import { getPattern } from "@/lib/phonicsPatterns";
import { trackEvent, trackPracticeStarted, trackWordStruggle } from "./usePostHog";

interface UsePracticeSessionProps {
  isAnonymous: boolean;
  isUserLoading: boolean;
  effectiveLevel: number;
  effectiveStruggleWords: StruggleWord[];
  /** Words this user reported as inaudible — skipped in listening sessions */
  inaudibleWords: string[];
  thresholdParams?: ThresholdParams; // Personalized hesitation threshold
  currentUser:
    | {
        _id: string;
        stats: {
          hasCompletedPlacementTest: boolean;
          struggleGroups?: string[];
        };
      }
    | null
    | undefined;
  anonymousUser: { deviceId: string } | null;
  /** Session configuration chosen on the setup screen */
  config: SessionConfig;
  /** Fixed for the session, unlike the setting it was copied from */
  dictationMode: boolean;
  /** Fixed too: hide each word once its first letter is typed */
  coverWord: boolean;
  onFinishSession: (
    results: WordResult[],
    newLevel: number,
    durationSeconds: number,
  ) => Promise<void>;
}

export function usePracticeSession({
  isAnonymous,
  isUserLoading,
  effectiveLevel,
  effectiveStruggleWords,
  inaudibleWords,
  thresholdParams,
  currentUser,
  anonymousUser,
  config,
  dictationMode,
  coverWord,
  onFinishSession,
}: UsePracticeSessionProps) {
  // Use personalized threshold or default
  const effectiveThreshold = thresholdParams ?? DEFAULT_THRESHOLD_PARAMS;
  const { settings } = useAccessibility();
  const { speakWord, hasFailed: hasNoSound } = useTTS(
    settings.voiceSpeed,
    settings.voice,
  );

  // Display flow is fixed per session (chosen at setup)
  const sentenceMode = config.flow === "sentence";

  // Build a session from the current props/settings. Synchronous local work
  // (~1k words) — running it during the initial render means the session is
  // ready on first paint, with no loading flash between setup and typing.
  const buildSession = useCallback((): Word[] => {
    const userProgress: UserProgress = {
      userId: isAnonymous
        ? (anonymousUser?.deviceId ?? "anon")
        : currentUser!._id,
      currentLevel: effectiveLevel,
      hasCompletedPlacementTest: isAnonymous
        ? false
        : (currentUser?.stats.hasCompletedPlacementTest ?? false),
      struggleGroups: isAnonymous
        ? []
        : ((currentUser?.stats.struggleGroups || []) as PhonicsGroup[]),
      struggleWords: effectiveStruggleWords,
    };

    // Map the setup-screen focus onto engine options
    const focusOption: SessionOptions["focus"] =
      config.focus.type === "review"
        ? { type: "review" }
        : config.focus.type === "pattern"
          ? {
              type: "pattern",
              prefixes: getPattern(config.focus.patternId)?.prefixes ?? [],
            }
          : undefined;

    const sessionOptions: SessionOptions = {
      wordCount: settings.sessionWordCount,
      // Nobody can hear a capital or a full stop
      capitalFrequency: dictationMode ? "never" : settings.capitalFrequency,
      punctuationFrequency: dictationMode
        ? "never"
        : settings.punctuationFrequency,
      strugglePercent: settings.strugglePercent,
      newPercent: settings.newPercent,
      confidencePercent: settings.confidencePercent,
      startingBoosters: settings.startingBoosters,
      focus: focusOption,
      // Only listening sessions skip these — the word is perfectly readable
      excludeWords: dictationMode ? inaudibleWords : undefined,
    };

    const generator = new AdaptiveSessionGenerator(
      WORD_POOL,
      effectiveStruggleWords,
    );
    return generator.generateSession(userProgress, sessionOptions);
  }, [
    isAnonymous,
    anonymousUser,
    currentUser,
    effectiveLevel,
    effectiveStruggleWords,
    inaudibleWords,
    config,
    dictationMode,
    settings.sessionWordCount,
    settings.capitalFrequency,
    settings.punctuationFrequency,
    settings.strugglePercent,
    settings.newPercent,
    settings.confidencePercent,
    settings.startingBoosters,
  ]);

  // Core state (lazy init: words exist from the very first render)
  const [sessionWords, setSessionWords] = useState<Word[]>(buildSession);
  // Snapshot of the struggle bucket when this session's words were generated.
  // Convex updates the bucket reactively after a session saves, so the live
  // list can't tell the results screen which words graduated — this can.
  const [sessionStruggleWords, setSessionStruggleWords] = useState<
    StruggleWord[]
  >(() => effectiveStruggleWords);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [results, setResults] = useState<WordResult[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  // Space pressed after the last word had already finished by itself
  const [endedWithSpace, setEndedWithSpace] = useState(false);

  // Tracking state
  const [startTime, setStartTime] = useState<number | null>(null);
  const [backspaceCount, setBackspaceCount] = useState(0);

  // Feedback state
  const [showFeedback, setShowFeedback] = useState<
    "correct" | "incorrect" | null
  >(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const lastSpokenWordIdRef = useRef<string>("");
  // One submit per word index. Submitting waits 300ms before the index moves,
  // and in that window a habitual space/enter would run the whole submit again
  // — duplicate result, duplicate analytics event, index jumping by two, and
  // on the last word a second finishSession (double streak, double bucket
  // write). Keyed by index, not word id: the same word can appear twice in a
  // session and the second occurrence still needs its own submit.
  const submittedIndexRef = useRef<number | null>(null);
  // A word the phone keyboard put in with its own space, so it is finished
  const suggestionRef = useRef<string | null>(null);
  // The next word, when swiping it in finished the one before (lib/swipe.ts)
  const swipedRef = useRef<string | null>(null);
  // The session "New words" or a restart just replaced. React can still run its
  // last word's submit afterwards, which would land in the new session.
  const replacedWordsRef = useRef<Word[] | null>(null);
  const nextWordTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Wall clock from the session's first keystroke. Per-word timers start at
  // each word's first keystroke, so their sum leaves out the gaps between
  // words, including listening to every word after the first.
  const sessionStartRef = useRef<number | null>(null);

  // Letters typed while a wrong word waits. The Space after them belongs to
  // them: it must not clear a spelling nobody has looked at yet.
  const hasTypedOnRef = useRef(false);

  const currentWord = sessionWords[currentWordIndex];
  const target = wordToType(currentWord?.text ?? "", dictationMode);

  // Reveal state (extracted to dedicated hook)
  const reveal = useReveal(currentWord?.id);

  // The first letter covers the word, and it stays covered with the box empty
  // again. Set in render, or the word would flash by.
  const [coveredIndex, setCoveredIndex] = useState<number | null>(null);
  if (coverWord && userInput && coveredIndex !== currentWordIndex) {
    setCoveredIndex(currentWordIndex);
  }
  // A wrong word waits, to show its right spelling next to what was typed
  const isChecking = coverWord && results[currentWordIndex]?.correct === false;
  const isCovered =
    coveredIndex === currentWordIndex && !results[currentWordIndex];

  // Speak word when it changes (only in dictation/Listen mode)
  useEffect(() => {
    if (!currentWord || !dictationMode) return;
    if (lastSpokenWordIdRef.current === currentWord.id) return;

    const timer = setTimeout(() => {
      lastSpokenWordIdRef.current = currentWord.id;
      speakWord(currentWord.text);
    }, 300);

    return () => clearTimeout(timer);
    // sessionWords: a new session can start with the word just spoken
  }, [currentWord?.id, sessionWords, dictationMode, speakWord]);

  // Track session start — once per mount. Only startSession bumps the
  // session key; restart/refresh rebuild in place and fire their own events.
  useEffect(() => {
    trackPracticeStarted({
      mode: "practice",
      currentLevel: effectiveLevel,
    });

    trackEvent("practice_session_started", {
      wordCount: sessionWords.length,
      userLevel: effectiveLevel,
      isAnonymous,
      hasCompletedPlacementTest: isAnonymous
        ? false
        : (currentUser?.stats.hasCompletedPlacementTest ?? false),
      struggleWordsCount: effectiveStruggleWords.length,
      focus: config.focus.type,
      focusPattern:
        config.focus.type === "pattern" ? config.focus.patternId : null,
      flow: config.flow,
      dictationMode,
      coverWord,
      sessionOptions: {
        strugglePercent: settings.strugglePercent,
        newPercent: settings.newPercent,
        confidencePercent: settings.confidencePercent,
      },
    });
    // Analytics must fire exactly once per started session, with the values
    // frozen at mount — not again on re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start each word fresh
  useEffect(() => {
    if (currentWord) {
      const swiped = swipedRef.current;
      swipedRef.current = null;
      if (swiped) {
        setUserInput(swiped.trim());
        if (swiped.endsWith(" ")) suggestionRef.current = swiped.trim();
      }
      hasTypedOnRef.current = false;
      setStartTime(null); // Timer starts on first keystroke, not when word appears
      setBackspaceCount(0);
      setShowFeedback(null);
    }
  }, [currentWord, currentWordIndex]);

  // Calculate result for current word
  const calculateWordResult = useCallback((): WordResult => {
    if (!currentWord) {
      return {
        wordId: "",
        word: "",
        phonicsGroup: "",
        correct: false,
        text: "",
        userInput: "",
        timeSpent: 0,
        backspaceCount: 0,
        hesitationDetected: false,
        peeked: false,
      };
    }

    // If startTime is null, user hasn't started typing yet - use 0
    const timeSpent = startTime ? (Date.now() - startTime) / 1000 : 0;
    const isCorrect = isRightWord(userInput, target);

    return {
      wordId: currentWord.id,
      // The base word, not the transformed one: capitals and punctuation are
      // typing practice, but "Cat." must not become its own review-bucket
      // entry separate from "cat".
      word: currentWord.baseText ?? currentWord.text,
      phonicsGroup: currentWord.phonicsGroup,
      correct: isCorrect,
      text: currentWord.text,
      userInput,
      timeSpent,
      backspaceCount,
      hesitationDetected:
        timeSpent > getHesitationThreshold(currentWord.text.length, effectiveThreshold),
      peeked: coverWord && reveal.revealCount > 0,
    };
  }, [
    currentWord,
    target,
    userInput,
    startTime,
    backspaceCount,
    effectiveThreshold,
    coverWord,
    reveal.revealCount,
  ]);

  // Finish session handler
  const finishSession = useCallback(
    async (allResults: WordResult[]) => {
      setIsComplete(true);

      const accuracy =
        allResults.filter((r) => r.correct).length / allResults.length;
      // Words swiped or tapped in whole have no time
      const timedCount = allResults.filter((r) => r.timeSpent > 0).length;
      const avgTimePerWord =
        allResults.reduce((sum, r) => sum + r.timeSpent, 0) /
        Math.max(timedCount, 1);
      const newLevel = calculateNewUserLevel(
        effectiveLevel,
        accuracy,
        avgTimePerWord,
      );

      // Track session completion
      const totalTime = allResults.reduce((sum, r) => sum + r.timeSpent, 0);
      const struggleWords = allResults.filter(isStruggle);

      const durationSeconds = sessionStartRef.current
        ? Math.round((Date.now() - sessionStartRef.current) / 1000)
        : Math.round(totalTime);

      trackEvent("practice_session_completed", {
        wordCount: allResults.length,
        accuracy: Math.round(accuracy * 100),
        avgTimePerWord: Math.round(avgTimePerWord * 100) / 100,
        totalTime: Math.round(totalTime),
        durationSeconds,
        oldLevel: effectiveLevel,
        newLevel,
        struggleWordsCount: struggleWords.length,
        isAnonymous,
        sentenceMode,
        dictationMode,
        coverWord,
      });

      await onFinishSession(allResults, newLevel, durationSeconds);
    },
    [effectiveLevel, onFinishSession, isAnonymous, sentenceMode, dictationMode, coverWord],
  );

  const goToNextWord = useCallback(
    (allResults: WordResult[] = results) => {
      if (currentWordIndex < sessionWords.length - 1) {
        setCurrentWordIndex((prev) => prev + 1);
        setUserInput("");
      } else {
        finishSession(allResults);
      }
    },
    [results, currentWordIndex, sessionWords.length, finishSession],
  );

  // Submit word (single word mode)
  const handleSubmitWord = useCallback(() => {
    if (!currentWord) return;
    if (sessionWords === replacedWordsRef.current) return;
    if (submittedIndexRef.current === currentWordIndex) return;
    submittedIndexRef.current = currentWordIndex;

    const result = calculateWordResult();
    const isCorrect = isRightWord(userInput, target);

    // Track word completion
    trackEvent("practice_word_completed", {
      word: currentWord.text,
      correct: isCorrect,
      timeSpent: Math.round(result.timeSpent * 100) / 100,
      backspaceCount: result.backspaceCount,
      hesitationDetected: result.hesitationDetected,
      wordIndex: currentWordIndex + 1,
      totalWords: sessionWords.length,
      difficulty: currentWord.difficulty,
      phonicsGroup: currentWord.phonicsGroup,
      sentenceMode,
      dictationMode,
      coverWord,
      peeked: result.peeked,
    });

    // Track struggle words for analytics
    if (!isCorrect) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "error",
        dictationMode,
      });
    } else if (result.hesitationDetected) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "hesitation",
        dictationMode,
      });
    } else if (result.backspaceCount > BACKSPACE_THRESHOLD) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "backspaces",
        dictationMode,
      });
    }

    setShowFeedback(isCorrect ? "correct" : "incorrect");

    const newResults = [...results, result];
    setResults(newResults);

    if (coverWord && !isCorrect) return; // Waits at isChecking
    nextWordTimerRef.current = setTimeout(() => goToNextWord(newResults), 300);
  }, [
    currentWord,
    target,
    calculateWordResult,
    userInput,
    results,
    currentWordIndex,
    sessionWords,
    sentenceMode,
    dictationMode,
    coverWord,
    goToNextWord,
  ]);

  // Submit word (sentence mode) — shared by the spacebar handler and the
  // final-word auto-complete
  const submitSentenceWord = useCallback(() => {
    if (!currentWord) return;
    if (sessionWords === replacedWordsRef.current) return;
    if (submittedIndexRef.current === currentWordIndex) return;
    submittedIndexRef.current = currentWordIndex;

    const isCorrect = isRightWord(userInput, target);
    const result = calculateWordResult();

    trackEvent("practice_word_completed", {
      word: currentWord.text,
      correct: isCorrect,
      timeSpent: Math.round(result.timeSpent * 100) / 100,
      backspaceCount: result.backspaceCount,
      hesitationDetected: result.hesitationDetected,
      wordIndex: currentWordIndex + 1,
      totalWords: sessionWords.length,
      difficulty: currentWord.difficulty,
      phonicsGroup: currentWord.phonicsGroup,
      sentenceMode: true,
      dictationMode,
      coverWord,
      peeked: result.peeked,
    });

    // Track struggle words for analytics (sentence mode)
    if (!isCorrect) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "error",
        dictationMode,
      });
    } else if (result.hesitationDetected) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "hesitation",
        dictationMode,
      });
    } else if (result.backspaceCount > BACKSPACE_THRESHOLD) {
      trackWordStruggle({
        word: currentWord.text,
        phonicsGroup: currentWord.phonicsGroup,
        reason: "backspaces",
        dictationMode,
      });
    }

    const newResults = [...results, result];
    setResults(newResults);
    if (coverWord && !isCorrect) {
      swipedRef.current = null; // Swiped before seeing that this one was wrong
      return; // Waits at isChecking
    }
    goToNextWord(newResults);
  }, [
    currentWord,
    target,
    userInput,
    calculateWordResult,
    results,
    currentWordIndex,
    sessionWords,
    dictationMode,
    coverWord,
    goToNextWord,
  ]);

  const leaveCheck = useCallback(() => {
    if (!hasTypedOnRef.current) goToNextWord();
    hasTypedOnRef.current = false;
  }, [goToNextWord]);

  const pressSpace = useCallback(
    (isRepeat: boolean) => {
      // A second press of Space. Typed into the box, it would push every letter
      // of the next word out of place and score it wrong.
      if (userInput.length === 0) return;
      if (isChecking) {
        leaveCheck();
        return;
      }
      if (sentenceMode) {
        submitSentenceWord();
        return;
      }
      const isFinished =
        submittedIndexRef.current === currentWordIndex ||
        isRightWord(userInput, target);
      if (!isRepeat && isFinished) {
        setEndedWithSpace(currentWordIndex === sessionWords.length - 1);
      }
      handleSubmitWord();
    },
    [
      sentenceMode,
      userInput,
      target,
      currentWordIndex,
      sessionWords.length,
      isChecking,
      leaveCheck,
      handleSubmitWord,
      submitSentenceWord,
    ],
  );

  // Key down handler
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Backspace") {
        setBackspaceCount((prev) => prev + 1);
      }

      // Held down, the key that finished the word would skip its right spelling
      if (isChecking && e.repeat) {
        e.preventDefault();
        return;
      }

      if (e.key === " ") {
        e.preventDefault();
        pressSpace(e.repeat);
      }

      if (e.key === "Enter" && !sentenceMode && userInput.length > 0) {
        e.preventDefault();
        if (isChecking) leaveCheck();
        else handleSubmitWord();
      }
    },
    [
      sentenceMode,
      userInput,
      isChecking,
      leaveCheck,
      pressSpace,
      handleSubmitWord,
    ],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Phone keyboards don't say which key it was, so Space only shows up in
      // the text
      let value = e.target.value;
      if (value.endsWith(" ") && value.trim() === userInput) {
        // As a repeat: phones have no key to press on the results screen
        pressSpace(true);
        return;
      }

      // Fingers carry on after a word has finished by itself
      if (submittedIndexRef.current === currentWordIndex) {
        hasTypedOnRef.current = isChecking && value.length > userInput.length;
        return;
      }
      const swipe = readSwipe(userInput, value, target);
      if (swipe && swipe.finishes && sentenceMode) {
        swipedRef.current = swipe.rest;
        submitSentenceWord();
        return;
      }
      // One at a time, the next word isn't in sight, so it is another try
      if (swipe) value = swipe.rest;

      const newValue = value.trim();
      // A tapped suggestion brings its own space: "cat " in one go
      if (value.endsWith(" ")) suggestionRef.current = newValue;

      if (newValue) sessionStartRef.current ??= Date.now();
      // A whole word at once took no typing to time. Timing it would count the
      // look at the next word as a struggle with this one.
      const isWholeWord = swipe || (!userInput && newValue.length > 1);
      if (newValue && !isWholeWord) setStartTime((time) => time ?? Date.now());

      setUserInput(newValue);
    },
    [
      userInput,
      target,
      currentWordIndex,
      isChecking,
      sentenceMode,
      pressSpace,
      submitSentenceWord,
    ],
  );

  // Auto-advance correctly typed words. In single-word mode every correct
  // word moves on by itself — analytics showed users typing a word, waiting,
  // and leaving because nothing told them to press space. In sentence mode
  // the spacebar IS the typing rhythm, so only the final word (which has no
  // next word to space into) auto-completes.
  // Double submits are prevented by submittedIndexRef inside the handlers, so
  // this effect can fire freely.
  useEffect(() => {
    if (!currentWord || isComplete) return;
    // "cat" may still need its full stop, or its capital
    const isUnfinished =
      needsCapital(userInput, target) ||
      (userInput.length < currentWord.text.length &&
        currentWord.text.toLowerCase().startsWith(userInput.toLowerCase()));
    const isSuggestion = userInput === suggestionRef.current && !isUnfinished;
    if (userInput) suggestionRef.current = null;

    if (!isSuggestion) {
      if (!isRightWord(userInput, target)) return;

      const isLastWord = currentWordIndex === sessionWords.length - 1;
      if (sentenceMode && !isLastWord) return;
    }

    if (sentenceMode) {
      // Once per word, guarded by submittedIndexRef
      // eslint-disable-next-line react-hooks/set-state-in-effect
      submitSentenceWord();
    } else {
      handleSubmitWord();
    }
  }, [
    userInput,
    currentWord,
    target,
    currentWordIndex,
    sessionWords.length,
    isComplete,
    sentenceMode,
    submitSentenceWord,
    handleSubmitWord,
  ]);

  // Reset session state (keeps same words)
  const resetSessionState = useCallback(() => {
    setCurrentWordIndex(0);
    setUserInput("");
    setResults([]);
    setCoveredIndex(null);
    setIsComplete(false);
    setEndedWithSpace(false);
    setStartTime(null); // Timer starts on first keystroke
    setBackspaceCount(0);
    setShowFeedback(null);
    submittedIndexRef.current = null;
    hasTypedOnRef.current = false;
    swipedRef.current = null;
    replacedWordsRef.current = sessionWords;
    clearTimeout(nextWordTimerRef.current); // Or it skips the new first word
    lastSpokenWordIdRef.current = "";
    sessionStartRef.current = null;
    reveal.reset();
  }, [reveal, sessionWords]);

  // Restart session (generates new words)
  const restartSession = useCallback(() => {
    // Scroll to top instantly before restarting
    window.scrollTo({ top: 0, behavior: "instant" });

    trackEvent("practice_session_restarted", {
      previousWordCount: sessionWords.length,
      previousResultsCount: results.length,
    });
    setSessionWords(buildSession()); // New words, synchronously — no loading flash
    setSessionStruggleWords(effectiveStruggleWords); // Fresh snapshot for the new session
    resetSessionState();
  }, [
    resetSessionState,
    buildSession,
    sessionWords.length,
    results.length,
    effectiveStruggleWords,
  ]);

  // Refresh session with new words
  const refreshSession = useCallback(() => {
    trackEvent("practice_session_refreshed", {
      previousWordCount: sessionWords.length,
      currentWordIndex,
    });
    setSessionWords(buildSession()); // New words, synchronously — no loading flash
    setSessionStruggleWords(effectiveStruggleWords); // Fresh snapshot for the new session
    resetSessionState();
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [
    resetSessionState,
    buildSession,
    sessionWords.length,
    currentWordIndex,
    effectiveStruggleWords,
  ]);

  // Dictation handlers
  const handleRepeat = useCallback(() => {
    if (currentWord) speakWord(currentWord.text);
  }, [currentWord, speakWord]);

  // "Yes, stop" just after the last word must not save the session after all
  useEffect(() => () => clearTimeout(nextWordTimerRef.current), []);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // sessionWords is built synchronously in the useState lazy initializer, so
  // an empty result here is never "still loading" — it's the generator
  // genuinely having nothing to offer (e.g. every candidate word already
  // excluded). Keeping it folded into isLoading is what left the UI on a
  // spinner that could never resolve; isEmpty lets a caller show something
  // actionable (e.g. send the user back to setup) instead.
  const isLoading = isUserLoading;
  const isEmpty = !isUserLoading && sessionWords.length === 0;

  return {
    // State
    sessionWords,
    sessionStruggleWords,
    currentWordIndex,
    currentWord,
    target,
    userInput,
    results,
    isComplete,
    endedWithSpace,
    isLoading,
    isEmpty,
    sentenceMode,
    showFeedback,
    isCovered,
    isChecking,
    reveal, // Reveal state object from useReveal hook
    inputRef,
    // Handlers
    handleInputChange,
    handleKeyDown,
    handleSubmitWord,
    restartSession,
    refreshSession,
    handleRepeat,
    goToNextWord,
    hasNoSound,
  };
}
