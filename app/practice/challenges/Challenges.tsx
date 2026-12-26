"use client";

import { useState } from "react";
import type { ChallengeSetup } from "@/lib/challenges";
import { useAccessibility } from "@/hooks/useAccessibility";
import type { UserProgressData } from "../PracticeSession";
import { ChallengeRun } from "./ChallengeRun";
import {
  ChallengeSetupScreen,
  type ChallengeOptions,
} from "./ChallengeSetupScreen";
import { ChallengesInvite } from "./ChallengesInvite";

function toSetup(options: ChallengeOptions): ChallengeSetup {
  const { kind, extraSpeed, mistakesAllowed, strict, inputMode } = options;
  return kind === "chase"
    ? { kind, extraSpeed }
    : { kind, mistakesAllowed, strict, inputMode };
}

/** Opt-in runs with an end: setup → run → how it went. Needs an account, so
 * there is somewhere to keep the best scores. */
export function Challenges({
  userProgress,
  onLeave,
}: {
  userProgress: UserProgressData;
  onLeave: () => void;
}) {
  const { settings } = useAccessibility();
  const [options, setOptions] = useState<ChallengeOptions>(() => ({
    kind: "endless",
    mistakesAllowed: 3,
    strict: false,
    inputMode: settings.dictationMode ? "listen" : "see",
    extraSpeed: 0,
  }));
  /** Counts up, so each run starts from nothing. Null on the setup screen. */
  const [runNumber, setRunNumber] = useState<number | null>(null);

  const { currentUser } = userProgress;
  if (!currentUser) return <ChallengesInvite onLeave={onLeave} />;

  const setup = toSetup(options);
  const startRun = () => {
    setRunNumber((n) => (n ?? 0) + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (runNumber === null) {
    return (
      <ChallengeSetupScreen
        options={options}
        onChange={(changes) => setOptions((prev) => ({ ...prev, ...changes }))}
        setup={setup}
        userId={currentUser._id}
        onStart={startRun}
        onLeave={onLeave}
      />
    );
  }

  return (
    <ChallengeRun
      key={runNumber}
      setup={setup}
      userId={currentUser._id}
      userProgress={userProgress}
      onRestart={startRun}
      onChangeChallenge={() => {
        setRunNumber(null);
        window.scrollTo({ top: 0, behavior: "instant" });
      }}
      onLeave={onLeave}
    />
  );
}
