import type { RevealState } from "@/hooks/useReveal";
import { Word, WordResult } from "@/lib/types";

/**
 * What a screen reader says when the next word comes up. The word number keeps
 * each message different: a live region stays silent if its text is unchanged,
 * and in dictation the word itself can't be said.
 */
export function announceWord({
  words,
  currentWordIndex,
  results,
  dictationMode,
  reveal,
}: {
  words: Word[];
  currentWordIndex: number;
  results: WordResult[];
  dictationMode: boolean;
  reveal: Pick<RevealState, "isRevealed" | "revealCount">;
}): string {
  // "Show the word" shows it to everyone
  if (dictationMode && reveal.isRevealed) {
    return `The word is ${words[currentWordIndex].text}`;
  }
  // Not the last word's verdict again: it would sound like this word's
  if (dictationMode && reveal.revealCount > 0) {
    return "The word is hidden again. Type what you hear.";
  }

  const last = results[currentWordIndex - 1];
  if (!last) return "";
  const verdict = last.correct ? "Correct." : "Not quite.";
  const next = `Word ${currentWordIndex + 1} of ${words.length}`;
  return dictationMode
    ? `${verdict} ${next}.`
    : `${verdict} ${next}: ${words[currentWordIndex].text}`;
}
