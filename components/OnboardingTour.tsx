"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { trackEvent } from "@/hooks/usePostHog";
import { SEEN_INTRO_KEY } from "@/components/WhatIsThis";
import { Button } from "@/components/ui/button";

const TOUR_STORAGE_KEY = "lexikey_tour_completed";
const REPLAY = "replay";

type TourStep = {
  target: string; // data-tour attribute value
  title: string;
  content: string;
};

// The tour runs on the session setup screen (the app's front door)
const TOUR_STEPS: TourStep[] = [
  {
    target: "focus-picker",
    title: "Choose what to practice",
    content:
      "Take a smart mix at your level, go over your tricky words, or work on one spelling pattern.",
  },
  {
    target: "typing-mode",
    title: "See it or hear it",
    content:
      "Type words you see on screen. Or hide them and spell what you hear.",
  },
  {
    target: "start-button",
    title: "Start practice",
    content: "Your level changes to fit you as you go. There is no timer.",
  },
  {
    target: "settings-button",
    title: "Make it easy to read",
    content:
      "Change the font, text size, spacing, colors and voice in Settings.",
  },
];

/** Asked for by name in Settings, so it plays even if the account has seen it */
export function replayTour() {
  localStorage.setItem(TOUR_STORAGE_KEY, REPLAY);
  // Or the first-visit introduction would hold the tour back
  localStorage.setItem(SEEN_INTRO_KEY, "1");
  trackEvent("onboarding_tour_reset");
}

type OnboardingTourProps = {
  userId?: Id<"users">;
  hasCompletedTourInDb?: boolean;
};

export function OnboardingTour({
  userId,
  hasCompletedTourInDb,
}: OnboardingTourProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const updateUserStats = useMutation(api.users.updateUserStats);

  useEffect(() => {
    const saved = localStorage.getItem(TOUR_STORAGE_KEY);
    if (saved !== REPLAY && (saved || hasCompletedTourInDb)) return;

    // Small delay to let the page render first
    const timer = setTimeout(() => {
      setIsOpen(true);
      trackEvent("onboarding_tour_started");
    }, 800);
    return () => clearTimeout(timer);
  }, [hasCompletedTourInDb]);

  const close = () => {
    setIsOpen(false);
    localStorage.setItem(TOUR_STORAGE_KEY, "true");
    if (userId) {
      updateUserStats({ userId, stats: { hasCompletedTour: true } }).catch(
        (error) => console.error("Failed to save tour completion:", error),
      );
    }
  };

  const isLastStep = currentStep === TOUR_STEPS.length - 1;

  const next = () => {
    if (isLastStep) {
      trackEvent("onboarding_tour_completed", { stepsViewed: currentStep + 1 });
      close();
    } else {
      setCurrentStep(currentStep + 1);
      trackEvent("onboarding_tour_step_viewed", { step: currentStep + 1 });
    }
  };

  const skip = () => {
    trackEvent("onboarding_tour_skipped", { skippedAtStep: currentStep });
    close();
  };

  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(open) => !open && skip()}
    >
      <DialogPrimitive.Portal>
        <TourPanel
          step={TOUR_STEPS[currentStep]}
          onArrow={(direction) => {
            if (direction === "right") next();
            else if (currentStep > 0) setCurrentStep(currentStep - 1);
          }}
        >
          {/* Focus stays on Next, so each new step has to announce itself */}
          <div aria-live="polite" aria-atomic="true">
            <p className="mb-1 text-sm text-muted-foreground">
              Step {currentStep + 1} of {TOUR_STEPS.length}
            </p>
            <DialogPrimitive.Title className="text-xl font-bold">
              {TOUR_STEPS[currentStep].title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1">
              {TOUR_STEPS[currentStep].content}
            </DialogPrimitive.Description>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button variant="ghost" className="-ml-4 mr-auto" onClick={skip}>
              Skip the tour
            </Button>
            {currentStep > 0 && (
              <Button onClick={() => setCurrentStep(currentStep - 1)}>
                Back
              </Button>
            )}
            <Button
              autoFocus
              // The Start step points at a yellow button already
              variant={
                TOUR_STEPS[currentStep].target === "start-button"
                  ? "key"
                  : "action"
              }
              onClick={next}
            >
              {isLastStep ? "Got it" : "Next"}
            </Button>
          </div>
        </TourPanel>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Around the highlighted part, and between it and the panel */
const PADDING = 14;
const GAP = 16;
const SMALLEST_SPOTLIGHT = 60;

/** Darkens the page except for the step's target, and sits beside it */
function TourPanel({
  step,
  onArrow,
  children,
}: {
  step: TourStep;
  onArrow: (direction: "left" | "right") => void;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  // Measured and written straight to the DOM: this follows scroll and resize
  useLayoutEffect(() => {
    const target = document.querySelector(`[data-tour="${step.target}"]`);
    const panel = panelRef.current;
    const spotlight = spotlightRef.current;
    if (!target || !panel || !spotlight) return;

    /** Returns whether the panel fits beside the target */
    const place = () => {
      const rect = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = panel;
      const below = rect.bottom + PADDING + GAP;
      const above = rect.top - PADDING - GAP - height;
      const lowest = Math.max(GAP, window.innerHeight - height - GAP);
      const fits = below <= lowest || above >= GAP;
      const top = below <= lowest ? below : above >= GAP ? above : lowest;
      const left = Math.min(
        Math.max(GAP, rect.left),
        window.innerWidth - width - GAP,
      );
      Object.assign(panel.style, { left: `${left}px`, top: `${top}px` });

      const spotlightTop = rect.top - PADDING;
      const full = rect.height + PADDING * 2;
      const lit = fits ? full : Math.min(full, top - GAP - spotlightTop);
      Object.assign(spotlight.style, {
        left: `${rect.left - PADDING}px`,
        top: `${spotlightTop}px`,
        width: `${rect.width + PADDING * 2}px`,
        // Too tall to sit beside: light up the part above the panel, unless
        // that would be a sliver
        height: `${lit}px`,
        visibility: lit < SMALLEST_SPOTLIGHT ? "hidden" : "visible",
      });
      return fits;
    };

    target.scrollIntoView({ block: "center" });
    if (!place()) {
      window.scrollBy({
        top: target.getBoundingClientRect().top - PADDING - GAP,
        behavior: "instant",
      });
      place();
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [step.target]);

  return (
    <>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 has-[[style*=hidden]]:bg-scrim">
        <div
          ref={spotlightRef}
          className="absolute rounded-2xl border-3 border-action shadow-[0_0_0_200vmax_var(--scrim)]"
        />
      </DialogPrimitive.Overlay>
      <DialogPrimitive.Content
        ref={panelRef}
        onInteractOutside={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => {
          // Nothing opened the tour, so there is nothing to go back to
          e.preventDefault();
          document.querySelector<HTMLElement>("#main h1")?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onArrow("right");
          if (e.key === "ArrowLeft") onArrow("left");
        }}
        className="fixed z-50 max-h-[calc(100dvh-2rem)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border-2 border-input bg-card p-5"
      >
        {children}
      </DialogPrimitive.Content>
    </>
  );
}
