"use client";

import { DictationControls } from "./DictationControls";
import { PracticeWord, fitWord, lettersDrawn } from "./PracticeWord";
import { TypingSheet } from "./TypingSheet";
import { announceWord } from "./announceWord";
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
}: TypingViewProps) {
  const currentWord = words[currentWordIndex];
  const longestWord = Math.max(
    ...words.map((word) => word.text.length),
    lettersDrawn(currentWord.text, userInput),
  );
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
          : dictationMode
            ? "Type the word you hear, then press Space."
            : "Type the marked word, then press Space."
      }
      announcement={announceWord({
        words,
        currentWordIndex,
        results,
        dictationMode,
        isRevealed: reveal.isRevealed,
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
              className="flex flex-wrap gap-x-3 gap-y-3 leading-tight"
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
                      />
                    </span>
                  );
                }

                const isDone = i < currentWordIndex;
                if (isDone) {
                  return results[i]?.correct ? (
                    <span
                      key={word.id}
                      className="border-b-3 border-good px-1.5 text-good"
                    >
                      {word.text}
                    </span>
                  ) : (
                    <span
                      key={word.id}
                      className="border-b-5 border-double border-bad px-1.5"
                    >
                      {word.text}
                      <span className="sr-only"> (missed)</span>
                    </span>
                  );
                }

                return (
                  <span
                    key={word.id}
                    className={`px-1.5 text-muted-foreground ${
                      word.isStruggle
                        ? "border-b-4 border-dotted border-review"
                        : ""
                    }`}
                  >
                    {dictationMode ? (
                      // A blank about as long as the word. Its letters would
                      // be a row of dashes with nothing to say yet.
                      <span
                        aria-hidden="true"
                        className="inline-block border-b-2 border-input"
                        style={{ width: `${word.text.length * 0.5}em` }}
                      />
                    ) : (
                      word.text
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
