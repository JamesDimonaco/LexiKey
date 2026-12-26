"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WhatIsThis } from "@/components/WhatIsThis";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { SwitchRow } from "@/components/ui/switch";
import { useAccessibility } from "@/hooks/useAccessibility";
import { PracticeFocus, SessionConfig } from "@/lib/types";
import {
  PHONICS_PATTERNS,
  getPattern,
  patternWordCount,
} from "@/lib/phonicsPatterns";
import { cn } from "@/lib/utils";
import { useOwnValue } from "@/hooks/useOwnValue";
import { trackEvent } from "@/hooks/usePostHog";

const SESSION_CONFIG_KEY = "lexikey-session-config";

const LENGTHS = [10, 20, 30, 50];

/** Load the last-used session config (falls back to a sensible default) */
function loadLastConfig(): SessionConfig {
  const fallback: SessionConfig = {
    focus: { type: "recommended" },
    flow: "sentence",
  };
  if (typeof window === "undefined") return fallback;
  try {
    const saved = localStorage.getItem(SESSION_CONFIG_KEY);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved) as SessionConfig;
    // Validate: pattern must still exist, flow must be known
    if (parsed.focus?.type === "pattern" && !getPattern(parsed.focus.patternId))
      return fallback;
    if (!["recommended", "review", "pattern"].includes(parsed.focus?.type))
      return fallback;
    if (!["word", "sentence"].includes(parsed.flow)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function saveLastConfig(config: SessionConfig) {
  try {
    localStorage.setItem(SESSION_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Storage full/blocked — losing the preference is fine
  }
}

type SessionSetupProps = {
  /** Words currently waiting in the user's review bucket */
  struggleWordCount: number;
  onStart: (config: SessionConfig) => void;
  /** First visit: say what LexiKey is before asking anything */
  showIntro?: boolean;
  /** Move focus here when this replaces another screen */
  focusHeading?: boolean;
  aside?: React.ReactNode;
  /**
   * The setup screen is where a session that came up empty sends the user
   * back to (see usePracticeSession's `isEmpty`) — this shows them why
   * they're back here instead of leaving them to guess.
   */
  lastSessionWasEmpty?: boolean;
};

export function SessionSetup({
  struggleWordCount,
  onStart,
  showIntro = false,
  focusHeading = false,
  aside,
  lastSessionWasEmpty = false,
}: SessionSetupProps) {
  const { settings, updateSettings } = useAccessibility();
  const [config, setConfig] = useState<SessionConfig>(() => {
    const last = loadLastConfig();
    // "Review" with an empty bucket would generate a generic session — start
    // people on the recommended mix instead.
    if (last.focus.type === "review" && struggleWordCount === 0) {
      return { ...last, focus: { type: "recommended" } };
    }
    return last;
  });

  const setFocus = (focus: PracticeFocus) =>
    setConfig((prev) => ({ ...prev, focus }));

  const handleStart = () => {
    saveLastConfig(config);
    trackEvent("practice_setup_started", {
      focus: config.focus.type,
      focusPattern:
        config.focus.type === "pattern" ? config.focus.patternId : null,
      flow: config.flow,
      wordCount: settings.sessionWordCount,
      dictationMode: settings.dictationMode,
      blindMode: settings.blindMode,
    });
    onStart(config);
  };

  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  const patternId =
    config.focus.type === "pattern"
      ? config.focus.patternId
      : PHONICS_PATTERNS[0].id;
  // Settings used to allow lengths in between; keep showing one if it was saved
  const ownLength = useOwnValue(settings.sessionWordCount, LENGTHS);
  const lengths =
    ownLength === null
      ? LENGTHS
      : [...LENGTHS, ownLength].sort((a, b) => a - b);

  return (
    <div className="@container">
      {showIntro ? (
        <>
          <WhatIsThis onStart={handleStart} />
          <h2 className="mb-5 text-2xl font-bold">Or set it up your way</h2>
        </>
      ) : (
        <div className="mb-8 max-w-2xl">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-bold outline-none sm:text-4xl"
          >
            Set up your practice
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Built for dyslexic learners, and for anyone who keeps mistyping the
            same words. Type them until your fingers remember.
          </p>
        </div>
      )}

      {lastSessionWasEmpty && (
        <p
          role="alert"
          className="mb-6 rounded-xl border-2 border-review bg-review-soft p-4 text-review"
        >
          That choice had no words to practice. Pick a different pattern below.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 @min-[52rem]:grid-cols-[minmax(0,1fr)_20rem] @min-[52rem]:grid-rows-[auto_1fr]">
        {/* One column: Start stays pinned below the choices, always in reach */}
        <div className="space-y-6 @max-[52rem]:[&_:is(label,input,button)]:scroll-mb-[7.5rem] @min-[52rem]:contents">
          <div className="divide-y rounded-2xl border bg-card px-5 @min-[52rem]:row-span-2 sm:px-8 [&>*]:py-7">
            <div data-tour="focus-picker">
              <ChoiceGroup
                legend="What to practice"
                isSection
                value={config.focus.type}
                onChange={(type) =>
                  setFocus(type === "pattern" ? { type, patternId } : { type })
                }
                choices={[
                  {
                    value: "recommended",
                    label: "Smart mix",
                    badge: "Recommended",
                    description:
                      "Words at your level: some review, some new, a few easy ones.",
                  },
                  {
                    value: "review",
                    label:
                      struggleWordCount > 0
                        ? `My tricky words (${struggleWordCount})`
                        : "My tricky words",
                    description:
                      struggleWordCount > 0
                        ? "Only the words you have missed, until they stick."
                        : "None yet. Words you miss will collect here.",
                    disabled: struggleWordCount === 0,
                  },
                  {
                    value: "pattern",
                    label: "One spelling pattern",
                    description:
                      "One rule at a time, like Magic E or silent letters.",
                  },
                ]}
              />

              {config.focus.type === "pattern" && (
                <div className="mt-6">
                  <ChoiceGroup
                    legend="Which pattern?"
                    className="@md:grid-cols-2"
                    value={patternId}
                    onChange={(id) =>
                      setFocus({ type: "pattern", patternId: id })
                    }
                    choices={PHONICS_PATTERNS.map((pattern) => ({
                      value: pattern.id,
                      label: pattern.label,
                      description: `${pattern.example} (${patternWordCount(pattern)} words)`,
                    }))}
                  />
                </div>
              )}
            </div>

            <div data-tour="typing-mode" className="space-y-6">
              <h2 className="text-xl font-bold">How to practice</h2>
              <ChoiceGroup
                legend="Each word is"
                className="@md:grid-cols-2"
                value={settings.dictationMode ? "listen" : "see"}
                onChange={(v) =>
                  updateSettings({ dictationMode: v === "listen" })
                }
                choices={[
                  { value: "see", label: "Shown on screen" },
                  { value: "listen", label: "Spoken aloud" },
                ]}
              />
              <ChoiceGroup
                legend="Words come"
                className="@md:grid-cols-2"
                value={config.flow}
                onChange={(flow) => setConfig((prev) => ({ ...prev, flow }))}
                choices={[
                  { value: "sentence", label: "In a line, like a sentence" },
                  { value: "word", label: "One at a time" },
                ]}
              />
              <SwitchRow
                label="Hide what I type"
                description="Letters turn into dots, so your fingers do the remembering."
                checked={settings.blindMode}
                onChange={(blindMode) => updateSettings({ blindMode })}
              />
            </div>

            <div>
              <ChoiceGroup
                legend="How many words"
                isSection
                className="grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))]"
                value={settings.sessionWordCount}
                onChange={(sessionWordCount) =>
                  updateSettings({ sessionWordCount })
                }
                choices={lengths.map((words) => ({
                  value: words,
                  label: String(words),
                }))}
              />
            </div>
          </div>

          <div
            data-tour="start-button"
            className={cn(
              "z-10 rounded-2xl border bg-card p-3 @min-[52rem]:p-5",
              !showIntro &&
                "@max-[52rem]:tall:sticky @max-[52rem]:tall:bottom-3",
            )}
          >
            <Button
              variant={showIntro ? "key" : "action"}
              size="lg"
              className="w-full"
              onClick={handleStart}
            >
              Start practice
            </Button>
            <p className="mt-4 text-muted-foreground @max-[52rem]:sr-only">
              {settings.sessionWordCount} words. No timer and no pressure.
            </p>
            <p className="mt-1 text-muted-foreground @max-[52rem]:hidden">
              Change the font or text size in{" "}
              <Link href="/settings" className="link">
                Settings
              </Link>
              .
            </p>
          </div>
        </div>
        {aside && <div className="space-y-6">{aside}</div>}
      </div>
    </div>
  );
}
