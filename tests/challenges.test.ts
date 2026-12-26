import { describe, expect, test } from "vitest";
import { WORD_POOL } from "@/lib/wordPool";
import {
  LEVEL_STEP,
  MAX_LEAD,
  START_LEAD,
  countsForStreak,
  inputModeOf,
  leadAfterTime,
  leadAfterWord,
  leadText,
  levelAfterRun,
  orderWords,
  setupKey,
  speedPercentAt,
  wordTime,
  wordsForSetup,
  type ChallengeSetup,
} from "@/lib/challenges";

/** The same "random" numbers every time */
function seeded(seed = 1) {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}

const average = (numbers: number[]) =>
  numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

const endless = (over: Partial<Extract<ChallengeSetup, { kind: "endless" }>> = {}) =>
  ({
    kind: "endless",
    mistakesAllowed: 3,
    strict: false,
    inputMode: "see",
    ...over,
  }) as const;

describe("a personal best belongs to one setup", () => {
  test("every choice that changes the difficulty changes the key", () => {
    const setups: ChallengeSetup[] = [
      ...([1, 3, 5] as const).flatMap((mistakesAllowed) =>
        [true, false].flatMap((strict) =>
          (["see", "listen"] as const).map((inputMode) =>
            endless({ mistakesAllowed, strict, inputMode }),
          ),
        ),
      ),
      ...([0, 10, 25, 50] as const).map(
        (extraSpeed) => ({ kind: "chase", extraSpeed }) as const,
      ),
    ];
    expect(new Set(setups.map(setupKey)).size).toBe(16);
  });

  test("keys are stored in the database, so they must not change", () => {
    expect(setupKey(endless({ mistakesAllowed: 1 }))).toBe("endless-1-normal-see");
    expect(
      setupKey(endless({ mistakesAllowed: 5, strict: true, inputMode: "listen" })),
    ).toBe("endless-5-strict-listen");
    expect(setupKey({ kind: "chase", extraSpeed: 25 })).toBe("chase-25");
  });

  test("the chase always shows its words", () => {
    expect(inputModeOf({ kind: "chase", extraSpeed: 0 })).toBe("see");
    expect(inputModeOf(endless({ inputMode: "listen" }))).toBe("listen");
  });
});

describe("which words come up", () => {
  test("no word repeats until the whole list is used", () => {
    const words = orderWords(WORD_POOL, 5, seeded());
    expect(words).toHaveLength(WORD_POOL.length);
    expect(new Set(words.map((w) => w.id)).size).toBe(WORD_POOL.length);
  });

  test("it starts at the person's level", () => {
    for (const level of [1, 3.4, 5, 8]) {
      const first = orderWords(WORD_POOL, level, seeded()).slice(0, 10);
      for (const word of first) {
        expect(Math.abs(word.difficulty - level)).toBeLessThanOrEqual(1);
      }
    }
  });

  test("it gets harder every 10 words, by half a level", () => {
    expect(LEVEL_STEP).toBe(0.5);
    const words = orderWords(WORD_POOL, 3, seeded());
    // Words 41 to 50: four steps of a half, so within one of level 5
    for (const word of words.slice(40, 50)) {
      expect(Math.abs(word.difficulty - 5)).toBeLessThanOrEqual(1);
    }
    const difficulty = (from: number) =>
      average(words.slice(from, from + 10).map((w) => w.difficulty));
    expect(difficulty(60)).toBeGreaterThan(difficulty(0) + 2);
  });

  test("a run is not the same every time", () => {
    const ids = (seed: number) =>
      orderWords(WORD_POOL, 5, seeded(seed))
        .slice(0, 10)
        .map((w) => w.id);
    expect(ids(1)).not.toEqual(ids(2));
  });

  test("spoken runs leave out words nobody could tell apart, or could not hear", () => {
    const spoken = wordsForSetup(WORD_POOL, endless({ inputMode: "listen" }), [
      "picnic",
    ]).map((w) => w.text.toLowerCase());
    for (const word of ["their", "there", "which", "witch", "picnic"]) {
      expect(spoken).not.toContain(word);
    }
    expect(spoken.length).toBeGreaterThan(1000);
  });

  test("shown runs use every word", () => {
    expect(wordsForSetup(WORD_POOL, endless(), ["picnic"])).toHaveLength(
      WORD_POOL.length,
    );
  });
});

describe("the chase", () => {
  const pace = {
    baseTime: 0.5,
    secondsPerChar: 0.3,
    safetyMultiplier: 1.3,
    wordCount: 50,
    lastUpdated: "",
  };

  test("speed starts where the person chose and creeps up 5% every 20 words", () => {
    expect(speedPercentAt(0, 0)).toBe(0);
    expect(speedPercentAt(19, 0)).toBe(0);
    expect(speedPercentAt(20, 0)).toBe(5);
    expect(speedPercentAt(39, 10)).toBe(15);
    expect(speedPercentAt(40, 25)).toBe(35);
  });

  test("a word gets the person's own normal time, without the hesitation buffer", () => {
    expect(wordTime(5, pace, 0)).toBeCloseTo(2);
    expect(wordTime(10, pace, 0)).toBeCloseTo(3.5);
  });

  test("going 25% faster means 25% more words in the same time", () => {
    expect(wordTime(5, pace, 25)).toBeCloseTo(2 / 1.25);
  });

  test("typing at exactly the pace keeps the same lead", () => {
    const during = leadAfterTime(START_LEAD, 2, 2);
    expect(leadAfterWord(during, true)).toBeCloseTo(START_LEAD);
  });

  test("slow shrinks the lead, fast grows it", () => {
    expect(leadAfterWord(leadAfterTime(4, 3, 2), true)).toBeCloseTo(3.5);
    expect(leadAfterWord(leadAfterTime(4, 1, 2), true)).toBeCloseTo(4.5);
  });

  test("one slow word does not end a run, but stopping does", () => {
    expect(START_LEAD).toBe(4);
    expect(leadAfterTime(START_LEAD, 6, 2)).toBeGreaterThan(0); // Three times too slow
    expect(leadAfterTime(START_LEAD, 8, 2)).toBe(0);
    expect(leadAfterTime(START_LEAD, 60, 2)).toBe(0); // Never below zero
  });

  test("the lead has a ceiling, so an early sprint can't buy a long rest", () => {
    expect(MAX_LEAD).toBe(8);
    expect(leadAfterWord(MAX_LEAD, true)).toBe(MAX_LEAD);
  });

  test("a wrong word costs a word of lead but never ends the run", () => {
    expect(leadAfterWord(4, false)).toBe(3);
    for (const lead of [1, 0.6, 0.1]) {
      expect(leadAfterWord(lead, false)).toBeGreaterThan(0);
      expect(leadAfterWord(lead, false)).toBeLessThanOrEqual(lead);
    }
  });
});

describe("what a run changes", () => {
  test("the streak needs 10 words", () => {
    expect(countsForStreak(9)).toBe(false);
    expect(countsForStreak(10)).toBe(true);
  });

  const great = { wordsTyped: 20, wordsCorrect: 20, typingSeconds: 30 };

  test("a great run raises the level by the normal practice step", () => {
    expect(levelAfterRun(5, great)).toBe(5.05);
    expect(levelAfterRun(5, { wordsTyped: 20, wordsCorrect: 17, typingSeconds: 50 })).toBe(5.03);
  });

  test("a short run never moves it", () => {
    expect(levelAfterRun(5, { wordsTyped: 19, wordsCorrect: 19, typingSeconds: 19 })).toBe(5);
  });

  test("under 85% right, or 3 seconds a word or more, does not move it", () => {
    expect(levelAfterRun(5, { wordsTyped: 100, wordsCorrect: 84, typingSeconds: 100 })).toBe(5);
    expect(levelAfterRun(5, { wordsTyped: 20, wordsCorrect: 20, typingSeconds: 60 })).toBe(5);
  });

  test("no run ever lowers it", () => {
    for (let wordsTyped = 1; wordsTyped <= 60; wordsTyped++) {
      for (let wordsCorrect = 0; wordsCorrect <= wordsTyped; wordsCorrect += 3) {
        for (const secondsEach of [0.5, 2.9, 3, 6, 20]) {
          for (const level of [1, 4.37, 10]) {
            expect(
              levelAfterRun(level, {
                wordsTyped,
                wordsCorrect,
                typingSeconds: wordsTyped * secondsEach,
              }),
            ).toBeGreaterThanOrEqual(level);
          }
        }
      }
    }
  });

  test("level 10 is the top", () => {
    expect(levelAfterRun(10, great)).toBe(10);
  });
});

describe("saying how far ahead", () => {
  test.each([
    [8, "8 words ahead"],
    [2.9, "2 words ahead"],
    [1, "1 word ahead"],
    [0.99, "Less than a word ahead"],
  ])("a lead of %s reads as %s", (lead, text) => {
    expect(leadText(lead)).toBe(text);
  });
});

test("a spoken run never asks for a word that sounds just like another in it", () => {
  const spoken = new Set(
    wordsForSetup(
      WORD_POOL,
      { kind: "endless", mistakesAllowed: 1, strict: false, inputMode: "listen" },
      [],
    ).map((word) => word.text.toLowerCase()),
  );
  const pairs = [
    ["accept", "except"],
    ["affect", "effect"],
    ["than", "then"],
    ["knew", "new"],
    ["there", "their"],
    ["cot", "caught"],
  ];
  for (const pair of pairs) {
    expect(pair.filter((word) => spoken.has(word))).toEqual([]);
  }
  expect(spoken.has("elephant") || spoken.has("rabbit")).toBe(true);
});
