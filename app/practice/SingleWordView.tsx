"use client";

import { Repeat } from "lucide-react";
import { Word, WordResult } from "@/lib/types";
import { RevealState } from "@/hooks/useReveal";
import { DictationControls } from "./DictationControls";
import { PracticeWord, fitWord, lettersDrawn } from "./PracticeWord";
import { TypingSheet } from "./TypingSheet";
import { announceWord } from "./announceWord";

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
}: SingleWordViewProps) {
  const word = words[currentWordIndex];
  const isHidden = dictationMode && !reveal.isRevealed;
  const isFullButWrong =
    userInput.length >= word.text.length &&
    userInput.toLowerCase() !== word.text.toLowerCase();

  // A verdict on the last word must not be read out again as if it were about
  // this one, so it is only there until typing starts. The final word has no
  // next word to carry its verdict.
  const isFinalWord = currentWordIndex === words.length - 1;
  const verdict = showFeedback === "correct" ? "Correct." : "Not quite.";
  const announcement = showFeedback
    ? isFinalWord
      ? verdict
      : ""
    : isFullButWrong && !reveal.isRevealed
      ? "Not a match yet. Fix it, or press Space to move on."
      : userInput && !reveal.isRevealed
        ? ""
        : announceWord({
            words,
            currentWordIndex,
            results,
            dictationMode,
            reveal,
          });

  const hint =
    showFeedback === "correct"
      ? "Correct"
      : showFeedback === "incorrect"
        ? "Not quite. This word will come back."
        : dictationMode && reveal.isRevealed
          ? "Hide the word to keep typing."
          : isFullButWrong
            ? "Not a match yet. Fix it, or press Space to move on."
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
      announcement={announcement}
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
            {word.isStruggle && (
              <p className="flex items-center gap-1.5 rounded-md bg-review-soft px-2.5 text-review">
                <Repeat className="size-4" aria-hidden="true" />
                Tricky word
              </p>
            )}
          </div>

          <div className="@container py-2 text-center font-bold">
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
