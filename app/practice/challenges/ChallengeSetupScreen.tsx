"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { SwitchRow } from "@/components/ui/switch";
import {
  EXTRA_SPEEDS,
  MISTAKE_LIMITS,
  START_LEAD,
  WARM_UP_WORDS,
  WORDS_PER_SPEED_STEP,
  type ChallengeSetup,
  type ChaseSetup,
  type EndlessSetup,
} from "@/lib/challenges";
import { SetupLayout } from "../SetupLayout";
import { ChallengesHeading } from "./ChallengesHeading";
import { ChaseTrack } from "./ChaseTrack";

/** Every choice on the screen, so switching kind and back loses nothing */
export type ChallengeOptions = Omit<EndlessSetup, "kind"> &
  Omit<ChaseSetup, "kind"> & { kind: ChallengeSetup["kind"] };

export function ChallengeSetupScreen({
  options,
  onChange,
  setup,
  userId,
  onStart,
  onLeave,
}: {
  options: ChallengeOptions;
  onChange: (changes: Partial<ChallengeOptions>) => void;
  setup: ChallengeSetup;
  userId: Id<"users">;
  onStart: () => void;
  onLeave: () => void;
}) {
  const best = useQuery(api.challenges.getBest, { userId, setup });

  return (
    <div className="@container">
      <ChallengesHeading onLeave={onLeave} />
      <SetupLayout
        start={
          <>
            <Button
              variant="action"
              size="lg"
              className="w-full"
              onClick={onStart}
            >
              Start the run
            </Button>
            {/* Always a line high, so nothing moves when it loads */}
            <p
              role="status"
              className="mt-2 min-h-[1.6em] text-center @min-[52rem]:mt-4 @min-[52rem]:text-left"
            >
              {best === null && "No best score for this one yet."}
              {typeof best === "number" && (
                <>
                  Your best: <strong>{best} right</strong>
                </>
              )}
            </p>
          </>
        }
      >
        <div>
          <ChoiceGroup
            legend="Which challenge?"
            isSection
            className="@lg:grid-cols-2"
            value={options.kind}
            onChange={(kind) => onChange({ kind })}
            choices={[
              {
                value: "endless",
                label: "Endless",
                description: "Keep going until you make too many mistakes.",
              },
              {
                value: "chase",
                label: "Eraser chase",
                description: "Type to stay ahead of the eraser.",
              },
            ]}
          />
        </div>

        {options.kind === "endless" ? (
          <div className="space-y-6">
            <ChoiceGroup
              legend="The run ends after"
              isSection
              className="@md:grid-cols-3"
              value={options.mistakesAllowed}
              onChange={(mistakesAllowed) => onChange({ mistakesAllowed })}
              choices={MISTAKE_LIMITS.map((limit) => ({
                value: limit,
                label: limit === 1 ? "1 mistake" : `${limit} mistakes`,
                description: limit === 1 ? "Sudden death" : undefined,
              }))}
            />
            <SwitchRow
              label="Strict"
              description="Any wrong letter is a mistake, even if you fix it."
              checked={options.strict}
              onChange={(strict) => onChange({ strict })}
            />
            <ChoiceGroup
              legend="Each word is"
              className="@md:grid-cols-2"
              value={options.inputMode}
              onChange={(inputMode) => onChange({ inputMode })}
              choices={[
                { value: "see", label: "Shown on screen" },
                { value: "listen", label: "Spoken aloud" },
              ]}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <ChaseTrack lead={START_LEAD} />
            <ChoiceGroup
              legend="The eraser starts at"
              isSection
              className="@md:grid-cols-2"
              value={options.extraSpeed}
              onChange={(extraSpeed) => onChange({ extraSpeed })}
              choices={EXTRA_SPEEDS.map((extra) => ({
                value: extra,
                label: extra === 0 ? "My pace" : `${extra}% faster`,
              }))}
            />
            <p className="max-w-prose text-muted-foreground">
              It learns your pace from your first {WARM_UP_WORDS} words, then
              it chases. Every {WORDS_PER_SPEED_STEP} words it gets a little
              faster. A wrong word lets it catch up, but never ends the run.
            </p>
          </div>
        )}
      </SetupLayout>
    </div>
  );
}
