"use client";

import { DictationControls } from "./DictationControls";
import { cn } from "@/lib/utils";
import { PracticeWord, StillWord, fitWord, lettersDrawn } from "./PracticeWord";
import { TypingSheet } from "./TypingSheet";
import { NO_SOUND, announceWord, listeningNote } from "./announceWord";
import type { TypingViewProps } from "./SingleWordView";

export function SentenceModeView({
  words,
  currentWordIndex,
  userInput,
  results,
  inputRef,
  onInputChange,
  onKeyDown,
  blindMode,
  showHints,
  dictationMode,
  reveal,
  onRepeat,
  hasNoSound,
}: TypingViewProps) {
  const currentWord = words[currentWordIndex];
  const longestWord = Math.max(
    ...words.map((word) => word.text.length + 1),
    lettersDrawn(currentWord.text, userInput),
  );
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
        dictationMode && reveal.isRevealed
          ? "Hide the word to keep typing."
          : hasNoSound
            ? NO_SOUND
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
      })}
      note={listeningNote({
        text: currentWord.text,
        userInput,
        reveal,
        hasNoSound,
      })}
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
          {showHints && !dictationMode && currentWord.sentenceContext && (
            <p className="mb-6 min-h-[3.2em] text-lg">
              {currentWord.sentenceContext}
            </p>
          )}

          <div className="@container">
            <p
              className="flex flex-wrap gap-x-1.5 gap-y-2 leading-tight"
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
                        typed={reveal.isRevealed ? "" : userInput}
                        showMarker={isFocused && !reveal.isRevealed}
                        hidden={dictationMode && !reveal.isRevealed}
                        blind={blindMode}
                        hasEndSlot
                      />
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
