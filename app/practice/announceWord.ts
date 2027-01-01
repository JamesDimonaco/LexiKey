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
  coverWord,
}: {
  words: Word[];
  currentWordIndex: number;
  results: WordResult[];
  dictationMode: boolean;
  coverWord: boolean;
}): string {
  const last = results[currentWordIndex - 1];
  if (!last) return "";
  // checkingNote has already said a covered word was wrong
  const verdict = last.correct ? "Correct. " : coverWord ? "" : "Not quite. ";
  const next = `Word ${currentWordIndex + 1} of ${words.length}`;
  return dictationMode
    ? `${verdict}${next}.`
    : `${verdict}${next}: ${words[currentWordIndex].text}`;
}

export const NO_SOUND =
  "The sound did not play. Press Hear it again, or show the word.";

/** What else to read out when the word is hidden, apart from the new word */
export function listeningNote({
  text,
  userInput,
  reveal,
  hasNoSound,
}: {
  text: string;
  userInput: string;
  reveal: Pick<RevealState, "isRevealed" | "revealCount">;
  hasNoSound: boolean;
}): string {
  // "Show the word" shows it to everyone
  if (reveal.isRevealed) return `The word is ${text}`;
  if (hasNoSound) return NO_SOUND;
  return reveal.revealCount > 0 && !userInput
    ? "The word is hidden again. Carry on typing."
    : "";
}

/** Read out when a covered word was wrong, while its right spelling shows */
export const checkingNote = (text: string, userInput: string) =>
  `Not quite. You typed ${userInput}. The word is ${text}.`;
