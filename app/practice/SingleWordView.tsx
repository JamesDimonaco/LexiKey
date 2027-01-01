"use client";

import { Repeat } from "lucide-react";
import { Word, WordResult } from "@/lib/types";
import { RevealState } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";
import { DictationControls } from "./DictationControls";
import {
  PracticeWord,
  TypedInstead,
  fitWord,
  lettersDrawn,
} from "./PracticeWord";
import {
  NEEDS_CAPITAL,
  isRightWord,
  needsCapital,
  wordToType,
} from "@/lib/spelling";
import { TypingSheet } from "./TypingSheet";
import {
  NO_SOUND,
  announceWord,
  checkingNote,
  listeningNote,
} from "./announceWord";

export type TypingViewProps = {
  words: Word[];
  currentWordIndex: number;
  userInput: string;
  results: WordResult[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  /** Look at each word, then spell it with the word covered */
  coverWord: boolean;
  isCovered: boolean;
  /** It was wrong: show both spellings until the person moves on */
  isChecking: boolean;
  onNextWord: () => void;
  showHints: boolean;
  dictationMode: boolean;
  reveal: RevealState & { toggle: () => void };
  onRepeat: () => void;
  hasNoSound: boolean;
};

type SingleWordViewProps = TypingViewProps & {
  showFeedback: "correct" | "incorrect" | null;
};

export function SingleWordView({
  words,
  currentWordIndex,
  userInput,
  results,
  showFeedback,
  inputRef,
  onInputChange,
  onKeyDown,
  coverWord,
  isCovered,
  isChecking,
  onNextWord,
  showHints,
  dictationMode,
  reveal,
  onRepeat,
  hasNoSound,
}: SingleWordViewProps) {
  const word = words[currentWordIndex];
  const isHidden = dictationMode && !reveal.isRevealed;
  const target = wordToType(word.text, dictationMode);
  const isFullButWrong =
    userInput.length >= word.text.length && !isRightWord(userInput, target);
  const mismatch = needsCapital(userInput, target)
    ? NEEDS_CAPITAL
    : `Not a match yet. Fix it, or press Space to ${coverWord ? "see the word" : "move on"}.`;

  const note = isChecking
    ? checkingNote(word.text, userInput)
    : isFullButWrong && !showFeedback && !reveal.isRevealed
      ? mismatch
      : listeningNote({ text: word.text, userInput, reveal, hasNoSound });

  const hint =
    showFeedback === "correct"
      ? "Correct"
      : showFeedback === "incorrect"
        ? `Not quite. This word will come back.${isChecking ? " Press Space to go on." : ""}`
        : reveal.isRevealed
          ? "Hide the word to keep typing."
          : isFullButWrong
            ? mismatch
            : hasNoSound
              ? NO_SOUND
              : coverWord && !isCovered
                ? "Look at the word. It hides when you start typing."
                : "When the word is right, it moves on by itself.";

  return (
    <TypingSheet
      wordIndex={currentWordIndex}
      inputRef={inputRef}
      value={userInput}
      onChange={onInputChange}
      onKeyDown={onKeyDown}
      label={
        dictationMode
          ? "Type the word you hear"
          : `Type this word: ${word.text}`
      }
      hint={hint}
      announcement={announceWord({
        words,
        currentWordIndex,
        results,
        dictationMode,
        coverWord,
      })}
      note={note}
      locked={reveal.isRevealed}
      controls={
        (dictationMode || coverWord) && (
          <DictationControls
            reveal={reveal}
            onRepeat={onRepeat}
            inputRef={inputRef}
            isInSight={coverWord && !isCovered}
            next={
              isChecking
                ? {
                    label:
                      currentWordIndex === words.length - 1
                        ? "See results"
                        : "Next word",
                    onClick: onNextWord,
                  }
                : undefined
            }
          />
        )
      }
    >
      {(isFocused) => (
        <>
          <div className="mb-6 flex min-h-8 flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground">
              {dictationMode
                ? "Listen, then type what you hear"
                : coverWord
                  ? "Look, then spell it from memory"
                  : "Type this word"}
            </p>
            {/* Keeps its place when hidden, or the word below would move */}
            {words.some(({ isStruggle }) => isStruggle) && (
              <p
                className={cn(
                  "flex items-center gap-1.5 rounded-md bg-review-soft px-2.5 text-review",
                  !word.isStruggle && "invisible",
                )}
              >
                <Repeat className="size-4" aria-hidden="true" />
                Tricky word
              </p>
            )}
          </div>

          {/* As tall as the biggest word, so nothing moves between words */}
          <div className="@container flex min-h-[9rem] flex-col justify-center py-2 text-center font-bold">
            <div
              data-current-word
              style={{
                fontSize: fitWord(
                  "4.75rem",
                  Math.max(
                    word.text.length + 1,
                    lettersDrawn(word.text, isChecking ? "" : userInput),
                  ),
                ),
              }}
            >
              <PracticeWord
                text={word.text}
                // Nobody typed the letters "Show the word" is showing
                typed={reveal.isRevealed || isChecking ? "" : userInput}
                showMarker={isFocused && !showFeedback && !reveal.isRevealed}
                hidden={isHidden}
                covered={isCovered && !reveal.isRevealed}
                hasEndSlot
              />
            </div>
          </div>

          {coverWord && (
            // Always there, so nothing moves
            <p className="mt-4 min-h-[1.5em] text-center text-2xl">
              {isChecking && <TypedInstead typed={userInput} />}
            </p>
          )}

          {showHints && !dictationMode && word.sentenceContext && (
            <p
              className={cn(
                "mt-6 text-center text-lg",
                isCovered && "invisible", // The word is in it
              )}
            >
              {word.sentenceContext}
            </p>
          )}
        </>
      )}
    </TypingSheet>
  );
}
