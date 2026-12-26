"use client";

import { useEffect, useRef, useState } from "react";

const PRESSES_TO_RESTART = 3;
/** A longer gap than this between presses starts the count again */
const PAUSE_MS = 3000;
/** Enter this soon was meant for the last word, not for a new session */
const STRAY_ENTER_MS = 1000;

/** Things that have their own use for Space and Enter */
const INTERACTIVE =
  'button, a, input, textarea, select, summary, [role="button"], [contenteditable="true"], [role="dialog"], dialog';

/**
 * Enter restarts. So does Space three times in quick succession: one stray
 * space is common, because the last word finishes by itself and fingers carry
 * on. Space never scrolls the page.
 *
 * `startsWithSpace` counts a space that landed just before this screen showed.
 * Returns how many presses are left, or null while nothing is being counted.
 */
export function useRestartKeys(
  onRestart: () => void,
  startsWithSpace: boolean,
): number | null {
  const [pressesLeft, setPressesLeft] = useState<number | null>(null);
  const presses = useRef(0);
  const shownAt = useRef(0);
  const hasCountedEarly = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  useEffect(() => {
    const reset = () => {
      clearTimeout(timer.current);
      presses.current = 0;
      setPressesLeft(null);
    };

    const countSpace = () => {
      clearTimeout(timer.current);
      presses.current += 1;
      if (presses.current === PRESSES_TO_RESTART) {
        onRestart();
        return;
      }
      setPressesLeft(PRESSES_TO_RESTART - presses.current);
      timer.current = setTimeout(reset, PAUSE_MS);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") {
        // Still typing words: those spaces are not a restart
        if (e.key.length === 1) reset();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
      // A dialog can be open without holding focus
      if (document.querySelector('[role="dialog"], dialog[open]')) return;

      e.preventDefault();
      if (e.repeat) return; // Held down, not pressed again

      if (e.key === "Enter") {
        if (e.timeStamp - shownAt.current > STRAY_ENTER_MS) onRestart();
        return;
      }

      countSpace();
    };

    // After the first paint, so screen readers hear the message arrive
    let early: ReturnType<typeof setTimeout> | undefined;
    if (startsWithSpace && !hasCountedEarly.current) {
      early = setTimeout(() => {
        hasCountedEarly.current = true;
        countSpace();
      }, 100);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(early);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onRestart, startsWithSpace]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return pressesLeft;
}
