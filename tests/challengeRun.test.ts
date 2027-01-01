import { describe, expect, test } from "vitest";
import { START_LEAD, type ChallengeSetup } from "@/lib/challenges";
import {
  runReducer,
  score,
  startRun,
  wordAt,
  type RunState,
} from "@/lib/challengeRun";
import type { Word } from "@/lib/types";

const words: Word[] = ["ship", "cat", "lamp", "bend"].map((text, i) => ({
  id: String(i),
  text,
  difficulty: 1,
  phonicsGroup: "cvc",
}));

// A four-letter word takes exactly 2 seconds at this pace
const pace = {
  baseTime: 0,
  secondsPerChar: 0.5,
  safetyMultiplier: 1.3,
  wordCount: 50,
  lastUpdated: "",
};

const endless = (
  mistakesAllowed: 1 | 3 | 5,
  strict = false,
): ChallengeSetup => ({
  kind: "endless",
  mistakesAllowed,
  strict,
  inputMode: "see",
});
const chase: ChallengeSetup = { kind: "chase", extraSpeed: 0 };

/** A chase past its warm-up, with the eraser really chasing */
const chasing = (list = words): RunState => ({
  ...startRun(chase, list, pace),
  index: 20,
});

/** Let time go by, ticking like the screen does */
function wait(state: RunState, from: number, ms: number): RunState {
  let run = state;
  for (let t = 100; t <= ms; t += 100) {
    run = runReducer(run, { type: "tick", now: from + t });
  }
  return run;
}

/** Type values one after another, 100 ms apart */
function type(state: RunState, values: string[], from = 0): RunState {
  return values.reduce(
    (s, value, i) =>
      runReducer(s, { type: "type", value, now: from + i * 100 }),
    state,
  );
}
/** Every letter in turn, then Space */
const keys = (word: string) => [
  ...word.split("").map((_, i) => word.slice(0, i + 1)),
  `${word} `,
];

describe("endless", () => {
  test("a right word scores and moves on", () => {
    const run = type(startRun(endless(3), words, pace), keys("ship"));
    expect(score(run)).toBe(1);
    expect(run.index).toBe(1);
    expect(run.typed).toBe("");
    expect(run.over).toBeNull();
  });

  test("an extra capital is fine", () => {
    expect(score(type(startRun(endless(1), words, pace), ["Ship "]))).toBe(1);
  });

  describe("a word with a capital", () => {
    const february = [{ ...words[0], text: "February" }, ...words.slice(1)];

    test("needs it", () => {
      const run = startRun(endless(3), february, pace);
      expect(score(type(run, ["february "]))).toBe(0);
      expect(score(type(run, ["February "]))).toBe(1);
    });

    test("is a strict slip without it", () => {
      const run = startRun(endless(3, true), february, pace);
      expect(type(run, ["f"]).mistakes).toBe(1);
      expect(type(run, ["F", "Fe"]).mistakes).toBe(0);
    });

    test.each([false, true])("doesn't when spoken, strict %s", (strict) => {
      const spoken = { ...endless(3, strict), inputMode: "listen" as const };
      const run = type(startRun(spoken, february, pace), ["f", "february "]);
      expect(score(run)).toBe(1);
      expect(run.mistakes).toBe(0);
    });
  });

  test("Space with nothing typed does nothing", () => {
    const run = type(startRun(endless(1), words, pace), [" ", "ship ", " "]);
    expect(run.results).toHaveLength(1);
    expect(run.over).toBeNull();
  });

  test("fixing a typo is not a mistake", () => {
    const run = type(startRun(endless(1), words, pace), [
      "s", "sj", "s", "sh", "shi", "ship", "ship ",
    ]);
    expect(run.mistakes).toBe(0);
    expect(score(run)).toBe(1);
  });

  test.each([1, 3, 5] as const)("%i wrong words end it", (allowed) => {
    let run = startRun(endless(allowed), words, pace);
    for (let i = 1; i < allowed; i++) run = type(run, ["x "], i * 1000);
    expect(run.over).toBeNull();
    run = type(run, ["x "], 9000);
    expect(run.over).toBe("mistakes");
    expect(run.mistakes).toBe(allowed);
    expect(run.results).toHaveLength(allowed);
  });

  test("a swiped word finishes the one before it", () => {
    // Swiping puts the space first: the box goes "ship", then "ship cat"
    const run = type(startRun(endless(1), words, pace), ["ship", "ship cat"]);
    expect(score(run)).toBe(1);
    expect(run.typed).toBe("cat");
    expect(run.over).toBeNull();
    expect(score(type(run, ["cat lamp "], 1000))).toBe(3);
  });

  test("a swipe after the last mistake goes nowhere", () => {
    const run = type(startRun(endless(1), words, pace), ["x", "x cat "]);
    expect(run.over).toBe("mistakes");
    expect(run.results).toHaveLength(1);
  });

  test("swiping the word again corrects it", () => {
    const run = type(startRun(endless(1), words, pace), ["shop", "shop ship"]);
    expect(run.typed).toBe("ship");
    expect(run.results).toHaveLength(0);
    expect(score(type(run, ["ship "], 1000))).toBe(1);
  });

  test("a space put inside a word does not split it", () => {
    const run = type(startRun(endless(1), words, pace), ["ship", "sh ip"]);
    expect(run.results).toHaveLength(0);
    expect(run.over).toBeNull();
  });

  test("time never ends it", () => {
    let run = type(startRun(endless(1), words, pace), ["s"]);
    run = runReducer(run, { type: "tick", now: 600_000 });
    expect(run.over).toBeNull();
  });

  test("the list starts again after the last word", () => {
    let run = startRun(endless(3), words, pace);
    for (const word of ["ship", "cat", "lamp", "bend"]) run = type(run, [`${word} `]);
    expect(wordAt(run, run.index).text).toBe("ship");
  });

  test("nothing changes once it is over", () => {
    const over = type(startRun(endless(1), words, pace), ["x "]);
    expect(type(over, ["c", "ca", "cat", "cat "], 5000)).toBe(over);
    expect(runReducer(over, { type: "end", now: 9000 })).toBe(over);
  });
});

describe("strict", () => {
  test("after a mistake, Space moves on even if the letters were deleted", () => {
    const start = startRun(endless(3, true), words, pace);
    const run = type(start, ["x", "", " "]);
    expect(run.index).toBe(1);
    expect(run.mistakes).toBe(1);
    // With no mistake, a stray Space still does nothing
    expect(type(start, [" "]).index).toBe(0);
  });

  test("a wrong letter counts at once, even if it is then fixed", () => {
    const run = type(startRun(endless(3, true), words, pace), ["s", "sj"]);
    expect(run.mistakes).toBe(1);
    const fixed = type(run, ["s", "sh", "shi", "ship", "ship "], 1000);
    expect(fixed.mistakes).toBe(1);
    expect(score(fixed)).toBe(0);
    expect(fixed.results[0]).toMatchObject({ word: "ship", correct: false, typed: "sj" });
  });

  test("one word costs one mistake, however many letters are wrong", () => {
    const run = type(startRun(endless(3, true), words, pace), [
      "x", "xy", "xyz", "xyz ",
    ]);
    expect(run.mistakes).toBe(1);
    expect(run.index).toBe(1);
  });

  test("in Sudden death the wrong letter ends it there and then", () => {
    const run = type(startRun(endless(1, true), words, pace), ["s", "sj"]);
    expect(run.over).toBe("mistakes");
    expect(run.results).toMatchObject([{ word: "ship", correct: false, typed: "sj" }]);
  });

  test("stopping a word short is a mistake too", () => {
    const run = type(startRun(endless(1, true), words, pace), ["s", "sh", "sh "]);
    expect(run.over).toBe("mistakes");
  });

  test("a clean word still scores after a slip on the last one", () => {
    const run = type(startRun(endless(3, true), words, pace), [
      "x", "x ", ...keys("cat"),
    ]);
    expect(run.mistakes).toBe(1);
    expect(score(run)).toBe(1);
  });
});

describe("the chase", () => {
  test("nothing moves until the first letter", () => {
    const run = wait(startRun(chase, words, pace), 0, 9000);
    expect(run.lead).toBe(START_LEAD);
    expect(run.over).toBeNull();
  });

  test("the lead drains between words as well as during them", () => {
    let run = type(chasing(), ["ship "]);
    const before = run.lead;
    run = wait(run, 0, 1500); // One "cat" of thinking, at 5% faster
    expect(run.lead).toBeCloseTo(before - 1.05);
  });

  test("each result keeps the lead it left, however long the next word takes", () => {
    let run = type(chasing(), ["ship "]);
    const left = run.lead;
    run = wait(run, 0, 1500);
    expect(run.results[0].lead).toBe(left);
  });

  test("being caught ends it, and keeps the score", () => {
    const run = wait(type(chasing(), ["ship "]), 0, 60_000);
    expect(run.over).toBe("caught");
    expect(run.lead).toBe(0);
    expect(score(run)).toBe(1);
  });

  test("a letter can't arrive after the catch", () => {
    let run = wait(type(chasing(), ["s"]), 0, 7000); // 7.6 seconds of lead
    expect(run.over).toBeNull();
    run = type(run, ["ship "], 8000);
    expect(run.over).toBe("caught");
    expect(score(run)).toBe(0);
  });

  test("wrong words alone never end it", () => {
    let run = chasing();
    for (let i = 0; i < 30; i++) run = type(run, ["x "], i);
    expect(run.over).toBeNull();
    expect(score(run)).toBe(0);
  });

  test("a pause stops the clock until the next letter", () => {
    let run = type(chasing(), ["s"]);
    run = runReducer(run, { type: "pause", now: 1000 });
    const paused = run.lead;
    run = wait(run, 400_000, 5000);
    expect(run.lead).toBe(paused);
    run = type(run, ["sh"], 600_000);
    expect(run.lead).toBe(paused);
    run = wait(run, 600_000, 2000);
    expect(run.lead).toBeCloseTo(paused - 1.05);
  });

  test.each(["tick", "pause", "end"] as const)(
    "time the page was frozen for costs nothing (%s)",
    (event) => {
      let run = type(chasing(), ["s"]);
      const before = run.lead;
      // The browser's own "leave this page?" box stops every clock but this one
      run = runReducer(run, { type: event, now: 8000 });
      expect(run.lead).toBe(before);
      expect(run.activeSeconds).toBe(0);
      expect(run.over).toBe(event === "end" ? "ended" : null);
      expect(run.clockAt).toBeNull();
    },
  );

  test("a two-second gap is still time", () => {
    const run = runReducer(type(chasing(), ["s"]), { type: "tick", now: 2000 });
    expect(run.activeSeconds).toBe(2);
  });
});

describe("the chase learns the person's speed", () => {
  // 2 seconds each at the saved pace
  const fourLetters = words.filter((word) => word.text.length === 4);
  const typeWords = (
    state: RunState,
    count: number,
    secondsEach: number,
    typed?: string,
  ) => {
    let run = state;
    for (let i = 0; i < count; i++) {
      const start = i * secondsEach * 1000;
      const value = typed ?? wordAt(run, run.index).text;
      run = type(run, [value], start);
      run = wait(run, start, secondsEach * 1000 - 100);
      run = type(run, [`${value} `], start + secondsEach * 1000);
    }
    return run;
  };
  const start = startRun(chase, fourLetters, pace);

  test("typing twice as fast for ten words doubles the chaser's speed", () => {
    expect(typeWords(start, 9, 1).pace.secondsPerChar).toBe(0.5);
    expect(typeWords(start, 10, 1).pace.secondsPerChar).toBeCloseTo(0.25);
    expect(typeWords(start, 11, 0.5).pace.secondsPerChar).toBeCloseTo(0.125);
  });

  test("typing half as fast halves it", () => {
    const run = typeWords(start, 10, 4);
    expect(run.pace.secondsPerChar).toBeCloseTo(1);
  });

  test("leaving it running can't make the chaser crawl", () => {
    const run = typeWords(start, 10, 30);
    expect(run.pace.secondsPerChar).toBe(2); // Four times slower, no more
  });

  test("nobody is caught, or loses the lead they started with, while it learns", () => {
    const slow = typeWords(start, 9, 10);
    expect(slow.over).toBeNull();
    expect(slow.lead).toBe(START_LEAD + 1); // The word just finished
    expect(typeWords(start, 9, 0.3, "x").lead).toBe(START_LEAD);
    // Then it is real
    expect(typeWords(start, 12, 10).lead).toBeLessThan(START_LEAD + 1);
    expect(wait(typeWords(start, 10, 2), 20_000, 60_000).over).toBe("caught");
  });

  test("wrong words don't count as fast ones", () => {
    expect(typeWords(start, 10, 0.2, "x").pace).toEqual(pace);
  });
});

describe("what gets saved", () => {
  test("typing time runs from a word's first letter to its Space", () => {
    let run = type(startRun(endless(3), words, pace), ["s"], 1000);
    run = type(run, ["ship "], 3000); // 2 seconds
    run = type(run, ["c"], 10_000); // The 7-second gap is not typing
    run = type(run, ["cat "], 11_000); // 1 second
    expect(run.typingSeconds).toBeCloseTo(3);
    expect(run.activeSeconds).toBeCloseTo(10);
  });

  test("a pause is in neither time", () => {
    let run = type(startRun(endless(3), words, pace), ["s"], 0);
    run = runReducer(run, { type: "pause", now: 1000 });
    run = type(run, ["sh"], 100_000);
    run = type(run, ["ship "], 101_000);
    expect(run.typingSeconds).toBeCloseTo(2);
    expect(run.activeSeconds).toBeCloseTo(2);
  });

  test("ending it keeps finished words and drops the half-typed one", () => {
    let run = type(startRun(endless(3), words, pace), ["ship ", "c", "ca"]);
    run = runReducer(run, { type: "end", now: 5000 });
    expect(run.over).toBe("ended");
    expect(run.results).toHaveLength(1);
    expect(score(run)).toBe(1);
  });
});
