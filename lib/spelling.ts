import type { WordResult } from "./types";

/** Capitals the word doesn't have are let through: phones and Caps Lock add
 * them. A capital it does have must be typed. */
export const isRightLetter = (typed: string | undefined, letter: string) =>
  typed === letter || typed?.toLowerCase() === letter;

export const isRightWord = (typed: string, word: string) =>
  typed.length === word.length &&
  word.split("").every((letter, i) => isRightLetter(typed[i], letter));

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
