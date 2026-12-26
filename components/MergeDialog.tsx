"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";

type MergeDialogProps = {
  anonymousData: {
    totalWords: number;
    currentLevel: number;
    struggleWordsCount: number;
  };
  accountData: {
    totalWords: number;
    currentLevel: number;
  };
  onMerge: (useAccountLevel: boolean) => void;
  onDiscard: () => void;
};

export function MergeDialog({
  anonymousData,
  accountData,
  onMerge,
  onDiscard,
}: MergeDialogProps) {
  const [level, setLevel] = useState<"account" | "device">("account");

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-6 sm:p-10">
      <h1 className="text-3xl font-bold">
        We found practice data on this device
      </h1>
      <p className="mt-2 text-lg text-muted-foreground">
        You practiced here before you signed in. You can add it to your account.
      </p>

      <div className="my-6 divide-y rounded-xl border px-5">
        <p className="py-3">
          <strong>This device:</strong> {anonymousData.totalWords} words typed,{" "}
          {anonymousData.struggleWordsCount} tricky words
        </p>
        <p className="py-3">
          <strong>Your account:</strong> {accountData.totalWords} words typed
        </p>
        <p className="py-3">
          <strong>Added together:</strong>{" "}
          {anonymousData.totalWords + accountData.totalWords} words typed, and
          the tricky words from both
        </p>
      </div>

      <ChoiceGroup
        legend="Which level should we keep?"
        className="@md:grid-cols-2"
        value={level}
        onChange={setLevel}
        choices={[
          {
            value: "account",
            label: `Account: level ${accountData.currentLevel.toFixed(1)}`,
          },
          {
            value: "device",
            label: `Device: level ${anonymousData.currentLevel.toFixed(1)}`,
          },
        ]}
      />

      <div className="mt-8 flex flex-wrap gap-4">
        <Button
          variant="action"
          size="lg"
          onClick={() => onMerge(level === "account")}
        >
          Add it to my account
        </Button>
        <Button size="lg" onClick={onDiscard}>
          Delete the device data
        </Button>
      </div>
    </div>
  );
}
