"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

type TypingSheetProps = {
  /** Which word is being typed, so the box can follow it */
  wordIndex: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  /** Names the typing box. Say the word unless it is meant to be hidden. */
  label: string;
  /** One line under the word: what to do next */
  hint: string;
  /** Read out when it changes: once for each word */
  announcement: string;
  /** Read out too, but on its own, so clearing it never repeats the other */
  note?: string;
  /** The word is showing in dictation: look, don't type */
  locked?: boolean;
  controls?: React.ReactNode;
  children: (isFocused: boolean) => React.ReactNode;
};

/**
 * The page people type on. The real input is see-through and lies over the
 * [data-current-word], so browsers, phone keyboards and magnifiers all keep
 * that word on screen. Pressing anywhere on the page goes back to typing.
 */
export function TypingSheet({
  wordIndex,
  inputRef,
  value,
  onChange,
  onKeyDown,
  label,
  hint,
  announcement,
  note,
  locked = false,
  controls,
  children,
}: TypingSheetProps) {
  const [isFocused, setIsFocused] = useState(true);
  const hintId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const input = inputRef.current;
    if (!sheet || !input) return;

    const place = () => {
      const word = sheet.querySelector("[data-current-word]");
      if (!word) return;
      const { top, height } = word.getBoundingClientRect();
      const sheetTop = sheet.getBoundingClientRect().top + sheet.clientTop;
      input.style.top = `${top - sheetTop}px`;
      input.style.height = `${height}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(sheet);
    return () => observer.disconnect();
    // value: extra letters shrink the word without resizing the sheet
  }, [inputRef, wordIndex, value]);

  // On every letter too: typing stops a smooth scroll part way
  useEffect(() => {
    const isCalm =
      wordIndex === 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    inputRef.current?.scrollIntoView({
      block: "nearest",
      behavior: isCalm ? "instant" : "smooth",
    });
  }, [inputRef, wordIndex, value]);

  // Paused, and someone just types: the letter goes in the box, not nowhere
  useEffect(() => {
    if (isFocused) return;
    const resume = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as Element;
      if (target.closest("input, textarea, [role=dialog]")) return;
      if (e.key === " ") {
        if (target.closest("button, a")) return;
        e.preventDefault(); // Or the page would scroll
      }
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", resume);
    return () => document.removeEventListener("keydown", resume);
  }, [inputRef, isFocused]);

  return (
    <div
      ref={sheetRef}
      onMouseDown={(e) => {
        if ((e.target as Element).closest("button, input")) return;
        e.preventDefault(); // Or the press would take focus away again
        inputRef.current?.focus();
      }}
      className="relative cursor-text rounded-2xl border-2 bg-card p-5 has-[input:focus-visible]:border-primary sm:p-8"
      data-tour="typing-area"
    >
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <p role="status" className="sr-only">
        {note}
      </p>

      {children(isFocused)}

      {/* Before the buttons, so Tab goes from typing to them */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={(e) => {
          // Locked, not disabled: a disabled input drops keyboard focus
          if (!locked) onKeyDown?.(e);
        }}
        readOnly={locked}
        // Nobody can see where a click puts the caret, so typing carries on at the end
        onClick={() =>
          inputRef.current?.setSelectionRange(value.length, value.length)
        }
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        aria-describedby={hintId}
        className="absolute inset-x-0 top-0 min-h-11 scroll-my-28 opacity-0"
      />

      {controls && (
        <div className="relative mt-8 flex w-fit flex-wrap gap-3">
          {controls}
        </div>
      )}

      <p id={hintId} className="mt-8 min-h-[1.6em] text-muted-foreground">
        {isFocused ? (
          hint
        ) : (
          <span className="inline-block rounded-lg border border-marker bg-marker-fill px-3 py-0.5 font-semibold text-marker-foreground">
            <span className="pointer-coarse:hidden">
              Paused. Type a letter or click here to carry on.
            </span>
            <span className="pointer-fine:hidden">
              Paused. Tap here to carry on.
            </span>
          </span>
        )}
      </p>
    </div>
  );
}
