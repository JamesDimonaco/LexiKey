"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Ear, Keyboard, Repeat } from "lucide-react";
import { PracticeWord, fitWord } from "@/app/practice/PracticeWord";
import { Button } from "@/components/ui/button";

export const SEEN_INTRO_KEY = "lexikey-seen-intro";

const POINTS = [
  {
    icon: Keyboard,
    title: "Type what you see",
    body: "Words appear on screen. The letters fill in as you type.",
  },
  {
    icon: Ear,
    title: "Or type what you hear",
    body: "Switch to listening and the word is spoken instead. It is harder, and scored separately.",
  },
  {
    icon: Repeat,
    title: "Words you miss come back",
    body: "They return until you get them right three times in a row.",
  },
];

/**
 * Shown once, to first-ever visitors, above the practice setup.
 *
 * Analytics reason: 220 people have reached the homepage and 15 have ever
 * typed a word. So the button here starts a session straight away; setting one
 * up is optional. Returning visitors skip this entirely.
 */
export function WhatIsThis({ onStart }: { onStart: () => void }) {
  // Marked seen here rather than on the page, so someone routed to the merge
  // dialog or the placement-test prompt on their first visit still gets the
  // introduction once they reach the practice screen.
  useEffect(() => {
    localStorage.setItem(SEEN_INTRO_KEY, "1");
  }, []);

  return (
    <section aria-labelledby="what-is-this-heading" className="mb-12">
      <div className="grid grid-cols-1 items-center gap-x-12 gap-y-8 @min-[52rem]:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <h1
            id="what-is-this-heading"
            className="text-4xl font-bold leading-tight sm:text-5xl"
          >
            Spelling practice for your fingers
          </h1>
          <p className="mt-4 max-w-2xl text-xl text-muted-foreground">
            Built for dyslexic learners, and for anyone who keeps mistyping the
            same words. Type them until your fingers remember. It is not a speed
            test.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button variant="action" size="lg" onClick={onStart}>
              Start practice
            </Button>
            <p className="text-muted-foreground">
              Or read{" "}
              <Link href="/how-it-works" className="link">
                how it works
              </Link>
              ,{" "}
              <Link href="/for-teachers" className="link">
                for teachers
              </Link>{" "}
              or{" "}
              <Link href="/for-parents" className="link">
                for parents
              </Link>
              .
            </p>
          </div>
        </div>

        {/* A picture of what is about to happen. Nothing to read out. */}
        <div
          aria-hidden="true"
          className="rounded-2xl border bg-card px-6 py-10 text-center @max-md:hidden"
        >
          <p className="@container font-bold">
            <span style={{ fontSize: fitWord("4rem", 5) }}>
              <PracticeWord text="shine" typed="shi" showMarker />
            </span>
          </p>
        </div>
      </div>

      <ul className="mt-10 grid grid-cols-1 gap-5 @3xl:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3">
            <Icon
              className="mt-0.5 size-6 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-bold">{title}</h2>
              <p className="text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
