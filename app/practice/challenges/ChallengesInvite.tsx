"use client";

import { SignUpButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { START_LEAD } from "@/lib/challenges";
import { CHALLENGES_PARAM } from "./challengesParam";
import { ChallengesHeading } from "./ChallengesHeading";
import { ChaseTrack } from "./ChaseTrack";

/** What challenges are, for someone with no account to keep a best score in */
export function ChallengesInvite({ onLeave }: { onLeave: () => void }) {
  return (
    <div className="max-w-3xl">
      <ChallengesHeading onLeave={onLeave} />
      <div className="mb-6 rounded-2xl border bg-card p-5 sm:p-8">
        <h2 className="text-xl font-bold">Make a free account to play</h2>
        <p className="mb-5 mt-1 max-w-prose text-muted-foreground">
          Then we can keep your best scores. Your practice so far comes with you.
        </p>
        <SignUpButton
          mode="modal"
          forceRedirectUrl={`/?${CHALLENGES_PARAM}`}
          signInForceRedirectUrl={`/?${CHALLENGES_PARAM}`}
        >
          <Button variant="action" size="lg">
            Sign up for free
          </Button>
        </SignUpButton>
      </div>
      <div className="@container">
        <div className="grid gap-6 @xl:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5 sm:p-8">
            <h2 className="text-xl font-bold">Endless</h2>
            <p className="mt-1 text-muted-foreground">
              Keep typing until you make 1, 3 or 5 mistakes. The words get a
              little harder as you go.
            </p>
          </section>
          <section className="rounded-2xl border bg-card p-5 sm:p-8">
            <h2 className="text-xl font-bold">Eraser chase</h2>
            <p className="mb-5 mt-1 text-muted-foreground">
              An eraser follows you at your own speed. Type to stay ahead of it.
            </p>
            <ChaseTrack lead={START_LEAD} />
          </section>
        </div>
      </div>
    </div>
  );
}
