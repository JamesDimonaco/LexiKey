"use client";

import { useId, useState } from "react";

type TypingSheetProps = {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  /** Names the typing box. Say the word unless it is meant to be hidden. */
  label: string;
  /** One line under the word: what to do next */
  hint: string;
  /** Read out when it changes. Word by word, never letter by letter. */
  announcement: string;
  /** The word is showing in dictation: look, don't type */
  locked?: boolean;
  controls?: React.ReactNode;
  children: (isFocused: boolean) => React.ReactNode;
};

/**
 * The page people type on. A see-through input covers all of it, so clicking or
 * tapping anywhere starts typing, and the word drawn underneath is what shows.
 */
export function TypingSheet({
  inputRef,
  value,
  onChange,
  onKeyDown,
  label,
  hint,
  announcement,
  locked = false,
  controls,
  children,
}: TypingSheetProps) {
  const [isFocused, setIsFocused] = useState(true);
  const hintId = useId();

  return (
    <div
      className="relative rounded-2xl border-2 bg-card p-5 has-[input:focus-visible]:border-primary sm:p-8"
      data-tour="typing-area"
    >
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {children(isFocused)}

      {/* Before the buttons, so Tab goes from typing to them. Above the word,
          below the buttons, so a click lands on whichever you meant. */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={(e) => {
          // Locked, not disabled: a disabled input drops keyboard focus
          if (!locked) onKeyDown(e);
        }}
        readOnly={locked}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        aria-describedby={hintId}
        className="absolute inset-0 size-full cursor-text rounded-2xl opacity-0"
      />

      {controls && (
        <div className="relative mt-8 flex w-fit flex-wrap gap-3">{controls}</div>
      )}

      <p id={hintId} className="mt-8 min-h-[1.6em] text-muted-foreground">
        {isFocused ? (
          hint
        ) : (
          <span className="inline-block rounded-lg border border-marker bg-marker-fill px-3 py-0.5 font-semibold text-black">
            Paused. Click or tap here to keep typing.
          </span>
        )}
      </p>
    </div>
  );
}
