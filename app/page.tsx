"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { PracticeSession } from "./practice/PracticeSession";
import { CHALLENGES_PARAM } from "./practice/challenges/challengesParam";
import { MergeDialog } from "@/components/MergeDialog";
import { ProgressView } from "@/components/ProgressView";
import { Loading } from "@/components/Loading";
import { buttonVariants, Button } from "@/components/ui/button";
import { SEEN_INTRO_KEY } from "@/components/WhatIsThis";
import { useUserProgress } from "@/hooks/useUserProgress";
import { usePostHogPageView } from "@/hooks/usePostHog";

export default function Home() {
  return (
    <>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-12"
      >
        <HomeContent />
      </main>
    </>
  );
}

function HomeContent() {
  usePostHogPageView();
  const {
    isAnonymous,
    isLoading,
    currentUser,
    pendingMigration,
    handleMerge,
    handleDiscard,
  } = useUserProgress();
  const [hasCompletedPlacementTest, setHasCompletedPlacementTest] = useState(false);
  const [skippedPlacementTest, setSkippedPlacementTest] = useState(false);
  // First-ever visitors get told what the app is before the typing box. Read
  // during render (a pure localStorage read, no write — render purity is
  // load-bearing here, React Compiler is on); WhatIsThis marks itself seen
  // when it renders.
  const [isFirstVisit] = useState(
    () =>
      typeof window !== "undefined" && !localStorage.getItem(SEEN_INTRO_KEY),
  );

  // Check if anonymous user has completed placement test
  useEffect(() => {
    if (isAnonymous) {
      const placementResult = localStorage.getItem("lexikey_placement_result");
      setHasCompletedPlacementTest(!!placementResult);
    }
  }, [isAnonymous]);

  if (isLoading) {
    return <Loading />;
  }

  // Show merge dialog for existing users with anonymous data
  if (pendingMigration && currentUser) {
    return (
        <MergeDialog
          anonymousData={{
            totalWords: pendingMigration.totalWords,
            currentLevel: pendingMigration.currentLevel,
            struggleWordsCount: pendingMigration.struggleWords.length,
          }}
          accountData={{
            totalWords: currentUser.stats.totalWords,
            currentLevel: currentUser.stats.currentLevel,
          }}
          onMerge={handleMerge}
          onDiscard={handleDiscard}
        />
    );
  }

  // For authenticated users who haven't taken the placement test, show the prompt
  if (!isAnonymous && currentUser && !currentUser.stats.hasCompletedPlacementTest && !skippedPlacementTest) {
    // Signed up to play a challenge: the test leads back to it
    const isBoundForChallenges = new URLSearchParams(
      window.location.search,
    ).has(CHALLENGES_PARAM);
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-6 sm:p-10">
        <h1 className="text-3xl font-bold sm:text-4xl">Welcome to LexiKey!</h1>
        <p className="mb-8 mt-2 text-lg text-muted-foreground">
          Take a quick placement test, so you start with words at the right
          level.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href={
              isBoundForChallenges
                ? `/placement-test?${CHALLENGES_PARAM}`
                : "/placement-test"
            }
            className={buttonVariants({ variant: "action", size: "lg" })}
          >
            Take the placement test
          </Link>
          <Button size="lg" onClick={() => setSkippedPlacementTest(true)}>
            Skip for now
          </Button>
        </div>
      </div>
    );
  }

  // Show practice session for everyone (anonymous and authenticated)
  return (
    <PracticeSession
      isFirstVisit={isFirstVisit}
      aside={
        <>
          <ProgressView />
          {isAnonymous && !hasCompletedPlacementTest && (
            <div className="rounded-2xl border bg-card p-5">
              <h2 className="text-lg font-bold">Not sure of your level?</h2>
              <p className="mb-4 mt-1 text-muted-foreground">
                A short test finds the right words to start with.
              </p>
              <Link href="/placement-test" className={buttonVariants()}>
                Take the placement test
              </Link>
            </div>
          )}
        </>
      }
    />
  );
}
