"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ChevronDown, Volume2 } from "lucide-react";
import { PracticeWord, fitWord } from "@/app/practice/PracticeWord";
import { Header } from "@/components/Header";
import { replayTour } from "@/components/OnboardingTour";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { SwitchRow } from "@/components/ui/switch";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useOwnValue } from "@/hooks/useOwnValue";
import { usePostHogPageView, trackEvent } from "@/hooks/usePostHog";
import { useTTS } from "@/hooks/useTTS";
import type { AccessibilitySettings } from "@/lib/types";

/** Short choices share a row, as many as fit whatever the font and text size */
const SIDE_BY_SIDE = "flex flex-wrap *:flex-[1_1_7.5rem]";

const HOW_OFTEN = [
  { value: "never", label: "Never" },
  { value: "sometimes", label: "Sometimes" },
  { value: "often", label: "Often" },
] as const;

const SPEEDS = [
  { value: 0.6, label: "Very slow" },
  { value: 0.8, label: "Slow" },
  { value: 1, label: "Normal" },
  { value: 1.3, label: "Fast" },
];

/** Shares of tricky, new and easy words */
const MIXES = [
  {
    value: "30-50-20",
    label: "Balanced",
    badge: "Recommended",
    description: "Half new words, some tricky ones, a few easy ones.",
  },
  {
    value: "60-25-15",
    label: "More tricky words",
    description: "Mostly words you have missed before.",
  },
  {
    value: "15-70-15",
    label: "More new words",
    description: "Mostly words you have not typed yet.",
  },
  {
    value: "15-25-60",
    label: "More easy words",
    description: "Mostly words below your level, to build confidence.",
  },
];

/** The old page had sliders, so a saved value may match none of the choices.
 * Show it as its own choice rather than changing it behind someone's back. */
function useChoicesWithOwn<T extends string | number>(
  choices: { value: T; label: string }[],
  saved: T,
  labelOwn: (value: T) => string,
) {
  const own = useOwnValue(
    saved,
    choices.map((choice) => choice.value),
  );
  return own === null
    ? choices
    : [...choices, { value: own, label: labelOwn(own) }];
}

export default function SettingsPage() {
  usePostHogPageView();
  const router = useRouter();
  const { settings, updateSettings, resetSettings } = useAccessibility();
  const { speakWord, stop } = useTTS(settings.voiceSpeed, settings.voice);
  const { theme, setTheme } = useTheme();
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // What to go back to if the reset was a mistake
  const resetRef = useRef<HTMLButtonElement>(null);
  const [beforeReset, setBeforeReset] = useState<{
    settings: AccessibilitySettings;
    theme: string;
  } | null>(null);

  const change = (updates: Partial<AccessibilitySettings>) => {
    const keys = Object.keys(updates) as (keyof AccessibilitySettings)[];
    trackEvent("settings_changed", {
      changedSettings: Object.fromEntries(
        keys.map((key) => [key, { old: settings[key], new: updates[key] }]),
      ),
      totalChanges: keys.length,
    });
    setBeforeReset(null);
    updateSettings(updates);
  };

  const mix = `${settings.strugglePercent}-${settings.newPercent}-${settings.confidencePercent}`;
  const mixes = useChoicesWithOwn(MIXES, mix, (own) => {
    const [tricky, fresh, easy] = own.split("-");
    return `Yours (${tricky}% tricky, ${fresh}% new, ${easy}% easy)`;
  });
  const speeds = useChoicesWithOwn(
    SPEEDS,
    settings.voiceSpeed,
    (own) => `Yours (${own})`,
  );

  return (
    <>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className="@container mx-auto max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-12"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold sm:text-4xl">Settings</h1>
            <p className="mt-1 text-lg text-muted-foreground">
              Changes save by themselves.
            </p>
          </div>
          <Button asChild>
            <Link href="/">Back to practice</Link>
          </Button>
        </div>

        {/* One column: the preview stays above the reading choices, and leaves
            with them. Two: it stays beside everything. */}
        <div className="grid grid-cols-1 items-start gap-6 @min-[52rem]:grid-cols-[minmax(0,1fr)_22rem]">
          <div
            onChangeCapture={keepInPlace}
            onClickCapture={keepInPlace}
            // Tabbing back must not leave a choice hidden under the preview
            className="space-y-6 @max-[52rem]:[&_:is(label,input,button)]:scroll-mt-[13rem] @min-[52rem]:contents"
          >
            <Preview />
            <Section title="Reading">
              <ChoiceGroup
                legend="Font"
                description="No font is proven to help everyone. Pick the one that feels easiest."
                className="@lg:grid-cols-2"
                value={settings.font}
                onChange={(font) => change({ font })}
                choices={[
                  {
                    value: "atkinson",
                    label: "Atkinson",
                    badge: "Recommended",
                    description:
                      "Letters that look alike are drawn differently.",
                    labelStyle: { fontFamily: "var(--font-atkinson)" },
                  },
                  {
                    value: "lexend",
                    label: "Lexend",
                    description: "Wide, round letters with room between them.",
                    labelStyle: { fontFamily: "var(--font-lexend)" },
                  },
                  {
                    value: "arial",
                    label: "Arial",
                    description: "Plain and familiar.",
                    labelStyle: { fontFamily: "Arial, Helvetica, sans-serif" },
                  },
                  {
                    value: "opendyslexic",
                    label: "OpenDyslexic",
                    description:
                      "Heavy at the bottom. Studies found it does not improve reading, but some people prefer it.",
                    labelStyle: {
                      fontFamily: "var(--font-opendyslexic)",
                      fontSize: "min(1em, 6cqi)", // One line on a phone
                    },
                  },
                ]}
              />
              <ChoiceGroup
                legend="Text size"
                className={SIDE_BY_SIDE}
                value={settings.textSize}
                onChange={(textSize) => change({ textSize })}
                choices={[
                  { value: "small", label: "Small" },
                  { value: "medium", label: "Medium" },
                  { value: "large", label: "Large" },
                  { value: "xlarge", label: "Larger" },
                  { value: "xxlarge", label: "Largest" },
                ]}
              />
              <ChoiceGroup
                legend="Space between letters and words"
                className={SIDE_BY_SIDE}
                value={settings.letterSpacing}
                onChange={(letterSpacing) => change({ letterSpacing })}
                choices={[
                  { value: "normal", label: "Normal" },
                  { value: "wide", label: "Wide" },
                  { value: "wider", label: "Extra wide" },
                ]}
              />
              <ChoiceGroup
                legend="Background"
                className={SIDE_BY_SIDE}
                value={(isHydrated && theme) || "dark"}
                onChange={(next) => {
                  // Undoing a reset must not take this choice away
                  setBeforeReset((before) => before && { ...before, theme: next });
                  setTheme(next);
                }}
                choices={[
                  { value: "dark", label: "Dark" },
                  { value: "light", label: "Light" },
                  { value: "system", label: "Match my device" },
                ]}
              />
              <SwitchRow
                label="High contrast"
                description="Pure black and white, with stronger lines."
                checked={settings.highContrast}
                onChange={(highContrast) => change({ highContrast })}
              />
              <SwitchRow
                label="Bigger typing marker"
                description="Fills in the whole of the next letter, so you can't lose your place."
                checked={settings.largeCursor}
                onChange={(largeCursor) => change({ largeCursor })}
              />
            </Section>
          </div>

          <Section title="Voice">
            <p className="text-muted-foreground">
              Used when words are spoken aloud. You choose that when you set up
              a session.
            </p>
            <ChoiceGroup
              legend="Who speaks"
              className="@md:grid-cols-2"
              value={settings.voice}
              onChange={(voice) => change({ voice })}
              choices={[
                { value: "alice", label: "Alice (British)" },
                { value: "roger", label: "Roger (American)" },
              ]}
            />
            <ChoiceGroup
              legend="Speed"
              className={SIDE_BY_SIDE}
              value={settings.voiceSpeed}
              onChange={(voiceSpeed) => change({ voiceSpeed })}
              choices={speeds}
            />
            <Button
              onClick={() => {
                stop(); // It may still be saying it the old way
                speakWord("bath");
              }}
            >
              <Volume2 aria-hidden="true" />
              Hear the word &ldquo;bath&rdquo;
            </Button>
          </Section>

          <Section title="Words">
            <ChoiceGroup
              legend="Capital letters"
              description="Start some words with a capital."
              className={SIDE_BY_SIDE}
              value={settings.capitalFrequency}
              onChange={(capitalFrequency) => change({ capitalFrequency })}
              choices={[...HOW_OFTEN]}
            />
            <ChoiceGroup
              legend="Punctuation"
              description="Add a period, comma or other mark to some words."
              className={SIDE_BY_SIDE}
              value={settings.punctuationFrequency}
              onChange={(punctuationFrequency) =>
                change({ punctuationFrequency })
              }
              choices={[...HOW_OFTEN]}
            />
            <SwitchRow
              label="Show an example sentence"
              description="See each word used in a sentence while you type it."
              checked={settings.showHints}
              onChange={(showHints) => change({ showHints })}
            />
            <details className="group">
              <summary className="flex min-h-11 w-fit items-center gap-2 rounded-lg font-semibold">
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 group-open:rotate-180"
                />
                Fine-tune the word mix
              </summary>
              <div className="mt-5 space-y-8">
                <ChoiceGroup
                  legend="Mix of words"
                  description="What goes into a Smart mix session."
                  className="@md:grid-cols-2"
                  value={mix}
                  onChange={(value) => {
                    const [strugglePercent, newPercent, confidencePercent] =
                      value.split("-").map(Number);
                    change({ strugglePercent, newPercent, confidencePercent });
                  }}
                  choices={mixes}
                />
                <ChoiceGroup
                  legend="Easy words to warm up"
                  description="How many easy words come first in a session."
                  className="@2xs:grid-cols-3 @lg:grid-cols-6"
                  value={settings.startingBoosters}
                  onChange={(startingBoosters) => change({ startingBoosters })}
                  choices={[0, 1, 2, 3, 4, 5].map((n) => ({
                    value: n,
                    label: String(n),
                  }))}
                />
              </div>
            </details>
          </Section>

          <Section title="After a session">
            <SwitchRow
              label="Show typing speed"
              description="Words per minute. Only when words come in a line on screen."
              checked={settings.showTypingSpeed}
              onChange={(showTypingSpeed) => change({ showTypingSpeed })}
            />
            <SwitchRow
              label="Show time and backspaces"
              description="How long you took, and how many letters you went back to fix."
              checked={settings.showTimerPressure}
              onChange={(showTimerPressure) => change({ showTimerPressure })}
            />
          </Section>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              ref={resetRef}
              onClick={() => {
                trackEvent("settings_reset");
                setBeforeReset({ settings, theme: theme ?? "dark" });
                resetSettings();
                setTheme("dark");
              }}
            >
              Reset all settings
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                replayTour();
                router.push("/");
              }}
            >
              Show me the quick tour
            </Button>
            <div role="status" className="basis-full">
              {beforeReset && (
                <p className="flex flex-wrap items-center gap-3">
                  Your settings are back to the start.
                  <Button
                    onClick={() => {
                      updateSettings(beforeReset.settings);
                      // Unless the header button has changed it since
                      if (theme === "dark") setTheme(beforeReset.theme);
                      setBeforeReset(null);
                      // This button is about to go: keep the place
                      resetRef.current?.focus();
                    }}
                  >
                    Undo the reset
                  </Button>
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/** A bigger text size moves everything down the page. Scroll by the same
 * amount, so the choice just made stays under the finger or pointer. */
function keepInPlace(e: React.SyntheticEvent) {
  const control = e.target as Element;
  const before = control.getBoundingClientRect().top;
  const correct = () => {
    const moved = control.getBoundingClientRect().top - before;
    if (moved) window.scrollBy({ top: moved, behavior: "instant" });
  };
  // Twice: the browser's own scroll anchoring can move things a frame later
  requestAnimationFrame(() => {
    correct();
    requestAnimationFrame(() => {
      correct();
      // Reached with the arrow keys, it may only just be on the screen, and a
      // new font can make it taller
      void document.fonts.ready.then(() => {
        if (control.matches(":focus-visible"))
          control.closest("label")?.scrollIntoView({ block: "nearest" });
      });
    });
  });
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="space-y-8 rounded-2xl border bg-card p-5 @min-[52rem]:col-start-1 sm:p-8"
    >
      <h2 id={id} className="mb-5 text-2xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The real typing letters and real body text, so what you see is what you get */
function Preview() {
  return (
    <section
      aria-labelledby="preview-heading"
      // Only sticks on a tall enough screen, or it would cover what it previews
      className="z-10 rounded-2xl border-2 border-primary bg-card px-5 py-3 tall:sticky tall:top-3 @min-[52rem]:col-start-2 @min-[52rem]:row-span-5 @min-[52rem]:row-start-1 @min-[52rem]:p-6"
    >
      <h2
        id="preview-heading"
        className="text-lg font-bold @max-[52rem]:sr-only"
      >
        How it will look
      </h2>
      <p className="@container mb-1 font-bold @min-[52rem]:my-4">
        <span style={{ fontSize: fitWord("3rem", 7) }}>
          <PracticeWord text="problem" typed="prod" showMarker />
        </span>
        <span className="sr-only">
          A sample word, half typed, with one mistake.
        </span>
      </p>
      <p>
        Bella paid for 11 big quilts.{" "}
        <span className="@max-[52rem]:hidden">
          Doug will dip them in the pond and peg them up by dusk.
        </span>
      </p>
    </section>
  );
}
