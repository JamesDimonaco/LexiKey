"use client";

import { useRef, useState } from "react";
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
  /** Rejects when nothing was saved */
  onMerge: (useAccountLevel: boolean) => Promise<void>;
  onDiscard: () => void;
};

export function MergeDialog({
  anonymousData,
  accountData,
  onMerge,
  onDiscard,
}: MergeDialogProps) {
  const [level, setLevel] = useState<"account" | "device">("account");
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "failed">("idle");

  // Adding twice would count the same words twice
  const merge = async () => {
    if (saving === "saving") return;
    setSaving("saving");
    try {
      await onMerge(level === "account");
    } catch (error) {
      console.error("[Migration] Merge failed:", error);
      setSaving("failed");
    }
  };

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
          aria-disabled={saving === "saving"} // Disabled would drop keyboard focus
          onClick={merge}
        >
          {saving === "saving" ? "Adding…" : "Add it to my account"}
        </Button>
        <Button
          ref={deleteRef}
          size="lg"
          disabled={saving === "saving"}
          aria-expanded={isDeleting}
          onClick={() => setIsDeleting(true)}
        >
          Delete the device data
        </Button>
      </div>

      {saving === "failed" && (
        <p role="alert" className="mt-4 text-bad">
          That didn&apos;t save. Your practice is still on this device. Try
          again.
        </p>
      )}

      {isDeleting && saving !== "saving" && (
        <div
          role="group"
          aria-labelledby="delete-question"
          className="mt-6 rounded-xl border-2 border-bad p-5"
        >
          <p id="delete-question">
            Delete {anonymousData.totalWords} words and{" "}
            {anonymousData.struggleWordsCount} tricky words from this device?
            You can&apos;t undo this.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              autoFocus
              onClick={() => {
                setIsDeleting(false);
                // This button is about to go: keep the place
                deleteRef.current?.focus();
              }}
            >
              Keep it
            </Button>
            <Button variant="ghost" onClick={onDiscard}>
              Yes, delete it
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
