"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ChallengesHeading({ onLeave }: { onLeave: () => void }) {
  // It replaced another screen, so focus has to land somewhere
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="mb-8 max-w-2xl">
      <Button variant="ghost" className="-ml-4 mb-2 text-left" onClick={onLeave}>
        <ArrowLeft aria-hidden="true" />
        Back to practice
      </Button>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-3xl font-bold outline-none sm:text-4xl"
      >
        Challenges
      </h1>
      <p className="mt-2 text-lg text-muted-foreground">
        One run, as far as you can get. Your practice level never goes down here.
      </p>
    </div>
  );
}
