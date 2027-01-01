"use client";

import { DictationControls } from "./DictationControls";
import { NEEDS_CAPITAL, needsCapital } from "@/lib/spelling";
import { cn } from "@/lib/utils";
import {
  PracticeWord,
  StillWord,
  TypedInstead,
  fitWord,
  lettersDrawn,
} from "./PracticeWord";
import { TypingSheet } from "./TypingSheet";
import {
  NO_SOUND,
  announceWord,
  checkingNote,
  listeningNote,
} from "./announceWord";
import type { TypingViewProps } from "./SingleWordView";

export function SentenceModeView({
  words,
  currentWordIndex,
  userInput,
  results,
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
}: TypingViewProps) {
  const currentWord = words[currentWordIndex];
  const longestWord = Math.max(
    ...words.map((word) => word.text.length + 1),
    lettersDrawn(currentWord.text, isChecking ? "" : userInput),
  );
  const isMissingCapital =
    !dictationMode && needsCapital(userInput, currentWord.text);
  const isLastWord = currentWordIndex === words.length - 1;
  const hasTrickyWords = words.some((word) => word.isStruggle);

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
          : `Type this word: ${currentWord.text}`
      }
      hint={
        isChecking
          ? "Not quite. This word will come back. Press Space to go on."
          : reveal.isRevealed
            ? "Hide the word to keep typing."
            : isMissingCapital
              ? NEEDS_CAPITAL
              : hasNoSound
                ? NO_SOUND
                : coverWord && !isCovered
                  ? "Look at the marked word. It hides when you start typing."
                  : isLastWord
                    ? "The last word. It finishes by itself when it is right, or when you press Space."
                    : dictationMode
                      ? "Type the word you hear, then press Space."
                      : "Type the marked word, then press Space."
      }
      announcement={announceWord({
        words,
        currentWordIndex,
        results,
        dictationMode,
        coverWord,
      })}
      note={
        isChecking
          ? checkingNote(currentWord.text, userInput)
          : isMissingCapital && !reveal.isRevealed
            ? NEEDS_CAPITAL
            : listeningNote({
                text: currentWord.text,
                userInput,
                reveal,
                hasNoSound,
              })
      }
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
                    label: isLastWord ? "See results" : "Next word",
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
          {showHints && !dictationMode && currentWord.sentenceContext && (
            <p
              className={cn(
                "mb-6 min-h-[3.2em] text-lg",
                isCovered && "invisible", // The word is in it
              )}
            >
              {currentWord.sentenceContext}
            </p>
          )}

          <div className="@container">
            <p
              className={cn(
                "relative flex flex-wrap gap-x-1.5 gap-y-2 leading-tight",
                coverWord && "pb-10", // Room for "You typed" under the last line
              )}
              style={{ fontSize: fitWord("2rem", longestWord + 1) }}
            >
              {words.map((word, i) => {
                if (i === currentWordIndex) {
                  return (
                    <span
                      key={word.id}
                      data-current-word
                      className="rounded-lg bg-primary-soft px-1.5 pb-0.5 outline-2 outline-primary"
                    >
                      {!dictationMode && (
                        <span className="sr-only">{word.text} </span>
                      )}
                      <PracticeWord
                        text={word.text}
                        typed={reveal.isRevealed || isChecking ? "" : userInput}
                        showMarker={
                          isFocused && !reveal.isRevealed && !isChecking
                        }
                        hidden={dictationMode && !reveal.isRevealed}
                        covered={isCovered && !reveal.isRevealed}
                        hasEndSlot
                      />
                      {isChecking && (
                        // Over the next line: further down, a phone keyboard
                        // would hide it
                        <span className="absolute inset-x-0 z-10 mt-2 block rounded-lg border-2 border-primary bg-card px-3 py-1.5 text-xl">
                          <TypedInstead typed={userInput} />
                        </span>
                      )}
                    </span>
                  );
                }

                const isDone = i < currentWordIndex;
                const isRight = isDone && results[i]?.correct;
                return (
                  <span
                    key={word.id}
                    className={cn(
                      "px-1.5 pb-0.5",
                      !isDone && "text-muted-foreground",
                    )}
                  >
                    <StillWord
                      text={word.text}
                      state={
                        isRight
                          ? "right"
                          : isDone
                            ? "missed"
                            : word.isStruggle
                              ? "tricky"
                              : ""
                      }
                      hidden={dictationMode && !isDone}
                    />
                    {isDone && !isRight && (
                      <span className="sr-only"> (missed)</span>
                    )}
                  </span>
                );
              })}
            </p>
          </div>

          {hasTrickyWords && (
            <p className="mt-6 text-sm text-muted-foreground">
              <span
                aria-hidden="true"
                className="mr-2 inline-block w-8 border-b-4 border-dotted border-review align-middle"
              />
              A tricky word from before
            </p>
          )}
        </>
      )}
    </TypingSheet>
  );
}
