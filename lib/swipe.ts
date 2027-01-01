import { isRightWord } from "./spelling";

/** Swiping never adds the full stop some words end in */
const letters = (text: string) => text.trim().replace(/[.,!?]+$/, "");
const isSame = (a: string, b: string) =>
  letters(a).toLowerCase() === letters(b).toLowerCase();

/**
 * Swiping a word in on a phone puts its space first, so the box goes from
 * "ship" to "ship cat". That space finishes "ship", unless "ship" was wrong and
 * the new part is the right word: then it is a correction. Null if not a swipe.
 */
export function readSwipe(
  typed: string,
  value: string,
  word: string,
): { finishes: boolean; rest: string } | null {
  const finished = `${typed} `;
  if (!typed || !value.startsWith(finished) || value.trim() === typed) {
    return null;
  }
  const rest = value.slice(finished.length);
  return {
    finishes: isRightWord(letters(typed), letters(word)) || !isSame(rest, word),
    rest,
  };
}
