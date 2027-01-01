import type { WordResult } from "./types";

/** Capitals the word doesn't have are let through: phones and Caps Lock add
 * them. A capital it does have must be typed. */
export const isRightLetter = (typed: string | undefined, letter: string) =>
  typed === letter || typed?.toLowerCase() === letter;

export const isRightWord = (typed: string, word: string) =>
  typed.length === word.length &&
  word.split("").every((letter, i) => isRightLetter(typed[i], letter));

/** Nobody can hear a capital, so a spoken word doesn't ask for one */
export const wordToType = (text: string, isSpoken: boolean) =>
  isSpoken ? text.toLowerCase() : text;

/** Right but for its capital */
export const needsCapital = (typed: string, word: string) =>
  !isRightWord(typed, word) && typed.toLowerCase() === word.toLowerCase();

export const NEEDS_CAPITAL = "Nearly. It starts with a capital letter.";

/** More fixes than this and the word comes back */
export const BACKSPACE_THRESHOLD = 4;

/** Goes in the tricky words, right or not */
export const isStruggle = (
  result: Pick<
    WordResult,
    "correct" | "hesitationDetected" | "backspaceCount" | "peeked"
  >,
) =>
  !result.correct ||
  result.hesitationDetected ||
  result.peeked ||
  result.backspaceCount > BACKSPACE_THRESHOLD;
