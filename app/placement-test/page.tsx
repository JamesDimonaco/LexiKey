"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { SignUpButton, SignedOut, useUser } from "@clerk/nextjs";
import { getPattern, PHONICS_PATTERNS } from "@/lib/phonicsPatterns";
import { PracticeWord, fitWord, lettersDrawn } from "@/app/practice/PracticeWord";
import { CHALLENGES_PARAM } from "@/app/practice/challenges/challengesParam";
import { TypingSheet } from "@/app/practice/TypingSheet";
import { Header } from "@/components/Header";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Word, PhonicsGroup, PlacementTestResult } from "@/lib/types";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAnonymousUser } from "@/hooks/useAnonymousUser";
import {
  WORDS_WORTH_ASKING_ABOUT,
  useLeaveWarning,
} from "@/hooks/useLeaveWarning";
import { useSyncPlacementData } from "@/hooks/useSyncPlacementData";
import {
  usePostHogPageView,
  trackEvent,
  trackPlacementTestCompleted,
  updateUserProperties,
  trackFunnelStep,
} from "@/hooks/usePostHog";
import { readSwipe } from "@/lib/swipe";
import { calculateThresholdFromPlacementTest } from "@/lib/thresholdCalculator";

// Adaptive Placement Test Word Pool
// Multiple words per difficulty level and phonics group
const PLACEMENT_WORD_POOL: Word[] = [
  // Difficulty 1 - CVC Words (Short Vowels)
  // Target: Basic phonetic decoding
  { id: "p1a", text: "cat", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1b", text: "dog", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1c", text: "bat", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1d", text: "pen", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1e", text: "sit", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1f", text: "run", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1g", text: "hot", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1h", text: "map", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1i", text: "red", difficulty: 1, phonicsGroup: "cvc" },
  { id: "p1j", text: "sun", difficulty: 1, phonicsGroup: "cvc" },

  // Difficulty 2 - Advanced CVC & Basic Blends
  // Target: slightly faster decoding, initial consonant blends
  { id: "p2a", text: "rat", difficulty: 2, phonicsGroup: "cvc" },
  { id: "p2b", text: "zip", difficulty: 2, phonicsGroup: "cvc" },
  { id: "p2c", text: "frog", difficulty: 2, phonicsGroup: "blends" },
  { id: "p2d", text: "drum", difficulty: 2, phonicsGroup: "blends" },
  { id: "p2e", text: "swim", difficulty: 2, phonicsGroup: "blends" },
  { id: "p2f", text: "spin", difficulty: 2, phonicsGroup: "blends" },
  { id: "p2g", text: "flag", difficulty: 2, phonicsGroup: "blends" },
  { id: "p2h", text: "stop", difficulty: 2, phonicsGroup: "blends" },

  // Difficulty 3 - Silent E (CVCe)
  // Target: Vowel-Consonant-E rule awareness
  { id: "p3a", text: "cake", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3b", text: "bike", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3c", text: "bone", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3d", text: "make", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3e", text: "time", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3f", text: "home", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3g", text: "cute", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3h", text: "rode", difficulty: 3, phonicsGroup: "silent-e" },
  { id: "p3i", text: "hope", difficulty: 3, phonicsGroup: "silent-e" },

  // Difficulty 4 - Consonant Digraphs
  // Target: "sh", "th", "ch", "wh", "ck"
  { id: "p4a", text: "ship", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4b", text: "that", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4c", text: "when", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4d", text: "chop", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4e", text: "thin", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4f", text: "duck", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4g", text: "fish", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4h", text: "bath", difficulty: 4, phonicsGroup: "digraphs" },
  { id: "p4i", text: "rich", difficulty: 4, phonicsGroup: "digraphs" },

  // Difficulty 5 - Basic Vowel Teams
  // Target: "ai", "ay", "ea", "ee", "oa"
  { id: "p5a", text: "train", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5b", text: "rain", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5c", text: "boat", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5d", text: "play", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5e", text: "green", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5f", text: "team", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5g", text: "soap", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5h", text: "stay", difficulty: 5, phonicsGroup: "vowel-teams" },
  { id: "p5i", text: "feet", difficulty: 5, phonicsGroup: "vowel-teams" },

  // Difficulty 6 - R-Controlled Vowels
  // Target: "ar", "or", "er", "ir", "ur"
  { id: "p6a", text: "bird", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6b", text: "star", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6c", text: "turn", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6d", text: "corn", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6e", text: "fern", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6f", text: "park", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6g", text: "hurt", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6h", text: "port", difficulty: 6, phonicsGroup: "r-controlled" },
  { id: "p6i", text: "girl", difficulty: 6, phonicsGroup: "r-controlled" },

  // Difficulty 7 - Diphthongs & Complex Vowels
  // Target: "ou", "ow", "oi", "oy", "oo"
  { id: "p7a", text: "cloud", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7b", text: "point", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7c", text: "house", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7d", text: "brown", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7e", text: "clown", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7f", text: "boil", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7g", text: "moon", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7h", text: "look", difficulty: 7, phonicsGroup: "diphthongs" },
  { id: "p7i", text: "shout", difficulty: 7, phonicsGroup: "diphthongs" },

  // Difficulty 8 - Complex Blends (3-letter blends, silent letters)
  // Target: "str", "spl", "scr", "spr", "kn", "wr"
  { id: "p8a", text: "bright", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8b", text: "string", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8c", text: "splash", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8d", text: "street", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8e", text: "scream", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8f", text: "spring", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8g", text: "knock", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8h", text: "wreck", difficulty: 8, phonicsGroup: "blends" },
  { id: "p8i", text: "throw", difficulty: 8, phonicsGroup: "blends" },

  // Difficulty 9 - Complex Digraphs & Silent GH
  // Target: "ough", "aught", "ph", "tch"
  { id: "p9a", text: "thought", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9b", text: "taught", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9c", text: "through", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9d", text: "laugh", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9e", text: "phone", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9f", text: "catch", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9g", text: "match", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9h", text: "rough", difficulty: 9, phonicsGroup: "digraphs" },
  { id: "p9i", text: "pitch", difficulty: 9, phonicsGroup: "digraphs" },

  // Difficulty 10 - Multi-syllabic & Abstract
  // Target: Suffixes, Prefixes, Compound words
  { id: "p10a", text: "brought", difficulty: 10, phonicsGroup: "blends" },
  { id: "p10b", text: "strength", difficulty: 10, phonicsGroup: "blends" },
  { id: "p10c", text: "straight", difficulty: 10, phonicsGroup: "blends" },
  {
    id: "p10d",
    text: "suddenly",
    difficulty: 10,
    phonicsGroup: "multi-syllable",
  },
  {
    id: "p10e",
    text: "beautiful",
    difficulty: 10,
    phonicsGroup: "multi-syllable",
  },
  {
    id: "p10f",
    text: "playground",
    difficulty: 10,
    phonicsGroup: "multi-syllable",
  },
  {
    id: "p10g",
    text: "happiness",
    difficulty: 10,
    phonicsGroup: "multi-syllable",
  },
  {
    id: "p10h",
    text: "understand",
    difficulty: 10,
    phonicsGroup: "multi-syllable",
  },
];

/**
 * Adaptive Placement Test Logic
 * - Starts at difficulty 3 (middle ground)
 * - If user gets it right and fast (<2s), difficulty increases by 2
 * - If user gets it right but slow (>2s), difficulty increases by 1
 * - If user gets it wrong, difficulty decreases by 1
 * - Clamps between 1-10
 */
function selectNextWord(
  results: PlacementTestResult["wordResults"],
  usedWordIds: Set<string>,
): Word | null {
  // Start at difficulty 3
  if (results.length === 0) {
    const startWords = PLACEMENT_WORD_POOL.filter((w) => w.difficulty === 3);
    return startWords[Math.floor(Math.random() * startWords.length)];
  }

  const lastResult = results[results.length - 1];
  let nextDifficulty = lastResult.difficulty;

  if (lastResult.correct) {
    // Right answer - go harder
    if (lastResult.timeSpent < 2000) {
      nextDifficulty += 2; // Fast and correct = jump up
    } else {
      nextDifficulty += 1; // Correct but slow = gentle increase
    }
  } else {
    // Wrong answer - go easier
    nextDifficulty -= 1;
  }

  // Clamp between 1 and 10
  nextDifficulty = Math.max(1, Math.min(10, nextDifficulty));

  // Find available words at this difficulty (not already used)
  const availableWords = PLACEMENT_WORD_POOL.filter(
    (w) => w.difficulty === nextDifficulty && !usedWordIds.has(w.id),
  );

  if (availableWords.length === 0) {
    // If no words available at exact difficulty, find closest
    for (let offset = 1; offset <= 5; offset++) {
      const nearby = PLACEMENT_WORD_POOL.filter(
        (w) =>
          (w.difficulty === nextDifficulty + offset ||
            w.difficulty === nextDifficulty - offset) &&
          !usedWordIds.has(w.id),
      );
      if (nearby.length > 0) {
        return nearby[Math.floor(Math.random() * nearby.length)];
      }
    }
  }

  // Random selection from available words
  return availableWords.length > 0
    ? availableWords[Math.floor(Math.random() * availableWords.length)]
    : null;
}

const TOTAL_PLACEMENT_WORDS = 20;

/** The test's groups are pattern ids, except for a few finer ones */
function patternLabel(group: string): string {
  const pattern =
    getPattern(group) ??
    PHONICS_PATTERNS.find(({ prefixes }) => prefixes.includes(group));
  return pattern?.label ?? group;
}

export default function PlacementTest() {
  usePostHogPageView();
  // Sync placement data from localStorage when user signs in
  useSyncPlacementData();

  const { user, isSignedIn } = useUser();
  const { savePlacement } = useAnonymousUser();
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [results, setResults] = useState<PlacementTestResult["wordResults"]>(
    [],
  );
  // Timer starts on the first keystroke, not when the word appears — matches
  // usePracticeSession, and keeps reading time out of the 2000ms speed check
  // that picks the next word's difficulty.
  const [startTime, setStartTime] = useState<number | null>(null);
  const [backspaceCount, setBackspaceCount] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [calculatedResult, setCalculatedResult] =
    useState<PlacementTestResult | null>(null);
  const [usedWordIds, setUsedWordIds] = useState<Set<string>>(new Set());
  const [currentWord, setCurrentWord] = useState<Word | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const autoSubmittedWordIdRef = useRef<string | null>(null);
  // Wall clock for the whole test. Per-word timeSpent now measures only
  // first-keystroke-to-submit, so summing it would silently redefine
  // durationSeconds mid-series in PostHog. Stamped in an effect, not at
  // render: React Compiler is on and Date.now() during render is impure.
  const testStartedAtRef = useRef<number | null>(null);

  // Convex hooks
  // Convex verifies the caller, so wait for its own auth token rather than
  // Clerk's — Clerk resolves first and the query would be rejected.
  const { isAuthenticated: isConvexAuthed } = useConvexAuth();
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isConvexAuthed && user?.id ? { clerkId: user.id } : "skip",
  );
  const updateUserStats = useMutation(api.users.updateUserStats);
  const updateThresholdParams = useMutation(api.users.updateThresholdParams);

  // Initialize first word on mount
  useEffect(() => {
    testStartedAtRef.current = Date.now();
    const firstWord = selectNextWord([], new Set());
    if (firstWord) {
      setCurrentWord(firstWord);
      setUsedWordIds(new Set([firstWord.id]));
    }
  }, []);

  useEffect(() => {
    setStartTime(null); // Timer starts on first keystroke, not when the word appears
    setBackspaceCount(0);
  }, [currentWordIndex]);

  useLeaveWarning(!isComplete && currentWordIndex >= WORDS_WORTH_ASKING_ABOUT);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      setBackspaceCount((prev) => prev + 1);
    }

    // A stray space would push the next word out of place
    if (e.key === " " && userInput.length === 0) e.preventDefault();

    // Advance on Enter or Space (if user has typed something)
    if ((e.key === "Enter" || e.key === " ") && userInput.length > 0) {
      e.preventDefault(); // Prevent space from being added to input
      handleSubmitWord();
    }
  };

  const handleSubmitWord = () => {
    if (!currentWord) return;

    const timeSpent = startTime ? Date.now() - startTime : 0;
    const correct =
      userInput.trim().toLowerCase() === currentWord.text.toLowerCase();

    // Record result
    const wordResult = {
      wordId: currentWord.id,
      word: currentWord.text,
      phonicsGroup: currentWord.phonicsGroup,
      difficulty: currentWord.difficulty,
      correct,
      timeSpent,
      backspaceCount,
    };

    const updatedResults = [...results, wordResult];
    setResults(updatedResults);

    // Track placement test word completion
    trackEvent("placement_test_word_completed", {
      word: currentWord.text,
      difficulty: currentWord.difficulty,
      phonicsGroup: currentWord.phonicsGroup,
      correct,
      timeSpent,
      backspaceCount,
      wordIndex: currentWordIndex + 1,
      totalWords: TOTAL_PLACEMENT_WORDS,
    });

    // Move to next word or finish
    if (currentWordIndex < TOTAL_PLACEMENT_WORDS - 1) {
      // Select next word adaptively
      const nextWord = selectNextWord(updatedResults, usedWordIds);

      if (nextWord) {
        setCurrentWord(nextWord);
        setUsedWordIds((prev) => new Set([...prev, nextWord.id]));
        setCurrentWordIndex((prev) => prev + 1);
        setUserInput("");
      } else {
        // No more words available, finish early
        finishTest(updatedResults);
      }
    } else {
      // Test complete - calculate level
      finishTest(updatedResults);
    }
  };

  const finishTest = (allResults: PlacementTestResult["wordResults"]) => {
    // Calculate determined level
    // Use the average of all attempted difficulties, weighted by correctness
    const correctWords = allResults.filter((r) => r.correct);

    // If they got most right, use the average difficulty of correct words
    // If they struggled, use a lower level
    let determinedLevel = 1;

    if (correctWords.length > 0) {
      const avgCorrectDifficulty =
        correctWords.reduce((sum, r) => sum + r.difficulty, 0) /
        correctWords.length;
      const accuracy = correctWords.length / allResults.length;

      if (accuracy >= 0.9) {
        // 90%+ accuracy - use average of correct words
        determinedLevel = Math.round(avgCorrectDifficulty);
      } else if (accuracy >= 0.7) {
        // 70-89% accuracy - slightly below average of correct words
        determinedLevel = Math.max(1, Math.round(avgCorrectDifficulty - 1));
      } else {
        // Below 70% - use lower bound
        determinedLevel = Math.max(1, Math.round(avgCorrectDifficulty - 2));
      }
    }

    // Clamp between 1 and 10
    determinedLevel = Math.max(1, Math.min(10, determinedLevel));

    // Identify struggle groups (< 100% accuracy on that group)
    const groupPerformance: Record<string, { correct: number; total: number }> =
      {};

    allResults.forEach((r) => {
      if (!groupPerformance[r.phonicsGroup]) {
        groupPerformance[r.phonicsGroup] = { correct: 0, total: 0 };
      }
      groupPerformance[r.phonicsGroup].total += 1;
      if (r.correct) {
        groupPerformance[r.phonicsGroup].correct += 1;
      }
    });

    const struggleGroups = Object.entries(groupPerformance)
      .filter(([, stats]) => {
        const accuracy = stats.correct / stats.total;
        return accuracy < 1.0; // Any mistakes = potential struggle area
      })
      .map(([group]) => group as PhonicsGroup);

    const result: PlacementTestResult = {
      determinedLevel,
      identifiedStruggleGroups: struggleGroups,
      wordResults: allResults,
    };

    setCalculatedResult(result);
    setIsComplete(true);

    // Track placement test completion
    const accuracy = Math.round(
      (result.wordResults.filter((r) => r.correct).length / result.wordResults.length) * 100
    );
    const startedAt = testStartedAtRef.current;
    const totalTime = startedAt
      ? Math.round((Date.now() - startedAt) / 1000)
      : 0;

    // Use the new tracking utility
    trackPlacementTestCompleted({
      determinedLevel: result.determinedLevel,
      accuracy,
      wordsAttempted: result.wordResults.length,
      durationSeconds: totalTime,
      struggleGroups: result.identifiedStruggleGroups,
      // From Clerk, not from currentUser: the Convex query is undefined while
      // it loads, which recorded signed-in users as anonymous.
      isAnonymous: !isSignedIn,
    });

    // Update user properties for segmentation
    updateUserProperties({
      currentLevel: result.determinedLevel,
      hasCompletedPlacementTest: true,
    });

    // Track funnel progression
    trackFunnelStep("onboarding", "placement_test_completed", {
      determinedLevel: result.determinedLevel,
      accuracy,
    });


    // Save to Convex
    console.log("Placement Test Result:", result);
    saveResultsToConvex(result);
  };

  const saveResultsToConvex = async (result: PlacementTestResult) => {
    // Calculate personalized hesitation threshold from placement test timing
    const thresholdParams = calculateThresholdFromPlacementTest(
      result.wordResults.map((r) => ({
        word: r.word,
        timeSpent: r.timeSpent, // Already in milliseconds
        correct: r.correct,
      }))
    );
    console.log("📊 Calculated threshold params:", thresholdParams);

    if (!currentUser) {
      // User not signed in - save to localStorage for later sync
      console.log("📦 Saving placement results to localStorage (user not signed in)");
      try {
        // Save placement result for later sync when they sign in
        localStorage.setItem("lexikey_placement_result", JSON.stringify({
          ...result,
          completedAt: Date.now(),
          thresholdParams, // Include threshold params for migration
        }));

        // Through the context, so the next session starts at this level
        savePlacement({
          currentLevel: result.determinedLevel,
          thresholdParams,
          struggleGroups: result.identifiedStruggleGroups,
        });

        console.log("✅ Placement results saved locally");
      } catch (error) {
        console.error("Failed to save to localStorage:", error);
      }
      return;
    }

    try {
      // Update sequentially to avoid race condition (both read/merge/write user.stats)
      await updateUserStats({
        userId: currentUser._id,
        stats: {
          currentLevel: result.determinedLevel,
          hasCompletedPlacementTest: true,
          struggleGroups: result.identifiedStruggleGroups,
        },
      });

      // The placement test always shows the word, so it calibrates reading.
      // Listening keeps its own defaults until a dictation session adjusts them.
      await updateThresholdParams({
        userId: currentUser._id,
        thresholdParams,
        inputMode: "see",
      });

      console.log("✅ Placement test results saved to Convex");

      // Clear localStorage if we successfully saved to Convex
      localStorage.removeItem("lexikey_placement_result");
    } catch (error) {
      console.error("Failed to save placement results:", error);
    }
  };

  // Auto-advance once the word is typed correctly — no spacebar needed.
  // Space/Enter still submits a word the user believes is done (typos and
  // all), which is what the adaptive difficulty needs to see.
  useEffect(() => {
    if (!currentWord || isComplete) return;
    if (userInput.trim().toLowerCase() !== currentWord.text.toLowerCase())
      return;
    if (autoSubmittedWordIdRef.current === currentWord.id) return;
    autoSubmittedWordIdRef.current = currentWord.id;
    handleSubmitWord();
    // handleSubmitWord is recreated every render; the word-id ref guards re-fires
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInput, currentWord, isComplete]);

  // The typing box is gone, so take keyboard and screen-reader users to the result
  useEffect(() => {
    if (isComplete) resultHeadingRef.current?.focus();
  }, [isComplete]);

  if (isComplete && calculatedResult) {
    const { determinedLevel, identifiedStruggleGroups, wordResults } =
      calculatedResult;
    const correctCount = wordResults.filter((r) => r.correct).length;
    const isBoundForChallenges = new URLSearchParams(
      window.location.search,
    ).has(CHALLENGES_PARAM);

    return (
      <>
        <Header />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto max-w-3xl px-4 py-8 outline-none sm:px-6 sm:py-12"
        >
          <div className="rounded-2xl border bg-card p-6 sm:p-10">
            <h1
              ref={resultHeadingRef}
              tabIndex={-1}
              className="text-3xl font-bold outline-none sm:text-4xl"
            >
              You start at level {determinedLevel}
            </h1>
            <p className="mt-2 text-lg text-muted-foreground">
              You typed {correctCount} of {wordResults.length} words right. The
              level will change to fit you as you practice.
            </p>

            <h2 className="mt-8 text-xl font-bold">Patterns to work on</h2>
            {identifiedStruggleGroups.length > 0 ? (
              <>
                <p className="mt-1 text-muted-foreground">
                  You&apos;ll get extra practice with these.
                </p>
                <ul className="mt-4 flex flex-wrap gap-3">
                  {identifiedStruggleGroups.map((group) => (
                    <li
                      key={group}
                      className="rounded-lg bg-muted px-3.5 py-1.5 font-semibold"
                    >
                      {patternLabel(group)}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 text-muted-foreground">
                Great job! Nothing stood out as tricky.
              </p>
            )}

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href={isBoundForChallenges ? `/?${CHALLENGES_PARAM}` : "/"}
                className={buttonVariants({ variant: "action", size: "lg" })}
              >
                {isBoundForChallenges ? "Go to challenges" : "Start practice"}
              </Link>
              <SignedOut>
                <SignUpButton mode="modal">
                  <Button size="lg">Sign up for free</Button>
                </SignUpButton>
              </SignedOut>
            </div>
            <SignedOut>
              <p className="mt-5 text-muted-foreground">
                Your result is saved on this device. Sign up to use it anywhere.
              </p>
            </SignedOut>
          </div>
        </main>
      </>
    );
  }

  const wordCount = `Word ${currentWordIndex + 1} of ${TOTAL_PLACEMENT_WORDS}`;
  const word = currentWord?.text ?? "";

  return (
    <>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-4xl px-4 py-8 outline-none sm:px-6 sm:py-12"
      >
        <h1 className="text-3xl font-bold sm:text-4xl">Placement test</h1>
        <p className="mb-6 mt-2 text-lg text-muted-foreground">
          Type each word as best you can. There&apos;s no rush. This sets your level.
        </p>

        <p className="mb-2 font-semibold">{wordCount}</p>
        <div className="mb-6">
          <ProgressBar
            label="Test progress"
            value={currentWordIndex}
            max={TOTAL_PLACEMENT_WORDS}
            valueText={wordCount}
          />
        </div>

        {currentWord ? (
        <TypingSheet
          wordIndex={currentWordIndex}
          inputRef={inputRef}
          value={userInput}
          onChange={(e) => {
            // Phone keyboards don't say which key it was, so Space only shows
            // up in the text
            const swipe = readSwipe(userInput, e.target.value, word);
            const newValue = (swipe?.rest ?? e.target.value).trim();
            if (e.target.value.endsWith(" ") && newValue === userInput) {
              if (userInput) handleSubmitWord();
              return;
            }
            if (userInput.length === 0 && newValue.length > 0 && startTime === null) {
              setStartTime(Date.now());
            }
            setUserInput(newValue);
          }}
          onKeyDown={handleKeyDown}
          label={`Type this word: ${word}`}
          hint={
            userInput.length >= word.length &&
            userInput.toLowerCase() !== word.toLowerCase()
              ? "Press Space when you're happy with it."
              : "Words move on by themselves. Or press Space when you're done."
          }
          announcement={currentWordIndex > 0 ? `${wordCount}: ${word}` : ""}
        >
          {/* What was typed goes under the word, with no right or wrong: this
              measures, it doesn't teach */}
          {(isFocused) => (
            <div className="@container py-6 text-center font-bold">
              <div
                data-current-word
                style={{
                  fontSize: fitWord(
                    "4.75rem",
                    Math.max(lettersDrawn(word, userInput), 3),
                  ),
                }}
                className="min-h-[2.8em]"
              >
                <p aria-hidden="true" className="mb-[0.25em] leading-none">
                  {word}
                </p>
                <PracticeWord
                  text={word}
                  typed={userInput}
                  showMarker={isFocused}
                  hidden
                />
              </div>
            </div>
          )}
        </TypingSheet>
        ) : (
          // The sheet's size, so nothing jumps when the first word is picked
          <div className="min-h-[24.4rem] rounded-2xl border-2 bg-card" />
        )}
      </main>
    </>
  );
}
