"use client";

import { Repeat } from "lucide-react";
import { Word, WordResult } from "@/lib/types";
import { RevealState } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";
import { DictationControls } from "./DictationControls";
import { PracticeWord, fitWord, lettersDrawn } from "./PracticeWord";
import { TypingSheet } from "./TypingSheet";
import { NO_SOUND, announceWord, listeningNote } from "./announceWord";

export type TypingViewProps = {
  words: Word[];
  currentWordIndex: number;
  userInput: string;
  results: WordResult[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  blindMode: boolean;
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
  blindMode,
  showHints,
  dictationMode,
  reveal,
  onRepeat,
  hasNoSound,
}: SingleWordViewProps) {
  const word = words[currentWordIndex];
  const isHidden = dictationMode && !reveal.isRevealed;
  const isFullButWrong =
    userInput.length >= word.text.length &&
    userInput.toLowerCase() !== word.text.toLowerCase();

  const note =
    isFullButWrong && !showFeedback && !reveal.isRevealed
      ? "Not a match yet. Fix it, or press Space to move on."
      : listeningNote({ text: word.text, userInput, reveal, hasNoSound });

  const hint =
    showFeedback === "correct"
      ? "Correct"
      : showFeedback === "incorrect"
        ? "Not quite. This word will come back."
        : dictationMode && reveal.isRevealed
          ? "Hide the word to keep typing."
          : isFullButWrong
            ? "Not a match yet. Fix it, or press Space to move on."
            : hasNoSound
              ? NO_SOUND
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
      })}
      note={note}
      locked={dictationMode && reveal.isRevealed}
      controls={
        dictationMode && (
          <DictationControls
            reveal={reveal}
            onRepeat={onRepeat}
            inputRef={inputRef}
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
                  lettersDrawn(word.text, userInput),
                ),
              }}
            >
              <PracticeWord
                text={word.text}
                // Nobody typed the letters "Show the word" is showing
                typed={reveal.isRevealed ? "" : userInput}
                showMarker={isFocused && !showFeedback && !reveal.isRevealed}
                hidden={isHidden}
                blind={blindMode}
              />
            </div>
          </div>

          {showHints && !dictationMode && word.sentenceContext && (
            <p className="mt-6 text-center text-lg">{word.sentenceContext}</p>
          )}
        </>
      )}
    </TypingSheet>
  );
}
