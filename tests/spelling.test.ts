import { describe, expect, test } from "vitest";
import { isRightLetter, isRightWord, isStruggle } from "@/lib/spelling";

describe("isRightWord", () => {
  test.each([
    ["February", "February", true],
    ["february", "February", false],
    ["cat", "cat", true],
    ["cta", "cat", false],
    ["ca", "cat", false],
    ["cats", "cat", false],
    ["", "cat", false],
    // Phones and Caps Lock add capitals nobody meant
    ["Cat", "cat", true],
    ["CAT", "Cat", true],
  ])("%s for %s: %s", (typed, word, expected) => {
    expect(isRightWord(typed, word)).toBe(expected);
  });
});

test("a small letter is wrong where the word has a capital", () => {
  expect(isRightLetter("f", "F")).toBe(false);
  expect(isRightLetter("F", "F")).toBe(true);
  expect(isRightLetter("F", "f")).toBe(true);
  expect(isRightLetter(undefined, "f")).toBe(false);
});

describe("isStruggle", () => {
  const clean = {
    correct: true,
    hesitationDetected: false,
    backspaceCount: 4,
    peeked: false,
  };

  test("a right word, with a few fixes, is not one", () => {
    expect(isStruggle(clean)).toBe(false);
  });

  test.each([
    ["wrong", { correct: false }],
    ["slow", { hesitationDetected: true }],
    ["five backspaces", { backspaceCount: 5 }],
    ["looked at again", { peeked: true }],
  ])("%s", (_, change) => {
    expect(isStruggle({ ...clean, ...change })).toBe(true);
  });
});
