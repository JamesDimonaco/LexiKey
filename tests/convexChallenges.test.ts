import { convexTest } from "convex-test";
import { beforeEach, describe, expect, test } from "vitest";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import schema from "@/convex/schema";

// convex-test finds functions by file. Listed by hand: only these are needed.
const modules = {
  "../convex/_generated/api.js": () => import("@/convex/_generated/api"),
  "../convex/challenges.ts": () => import("@/convex/challenges"),
};

const setup = {
  kind: "endless",
  mistakesAllowed: 3,
  strict: false,
  inputMode: "see",
} as const;
const greatRun = {
  setup,
  wordsTyped: 25,
  wordsCorrect: 24,
  typingSeconds: 40,
  durationSeconds: 60,
  missedWords: ["ship"],
  timezoneOffsetMinutes: 0,
};

const pace = {
  baseTime: 0.5,
  secondsPerChar: 0.2,
  safetyMultiplier: 1.3,
  wordCount: 80,
  lastUpdated: "2026-12-01",
};

let backend: ReturnType<typeof convexTest>;
let me: ReturnType<typeof backend.withIdentity>;
let userId: Id<"users">;

const addUser = (clerkId: string, listenLevel?: number) =>
  backend.run((ctx) =>
    ctx.db.insert("users", {
      clerkId,
      name: clerkId,
      role: "student",
      settings: {
        font: "",
        fontSize: 24,
        letterSpacing: 2,
        contrast: "normal",
        voiceSpeed: 1,
        ttsEnabled: true,
        showHints: false,
        timerPressure: false,
        blindMode: false,
        cursorStyle: "standard",
      },
      stats: {
        totalWords: 100,
        totalSessions: 5,
        currentStreak: 0,
        longestStreak: 4,
        totalMinutesPracticed: 0,
        averageAccuracy: 0,
        currentLevel: 5,
        listenLevel,
        hasCompletedPlacementTest: true,
        struggleGroups: [],
        thresholdParams: pace,
      },
      createdAt: 0,
      updatedAt: 0,
    }),
  );
const stats = async () =>
  (await backend.run((ctx) => ctx.db.get(userId)))!.stats;
const runs = () =>
  backend.run((ctx) => ctx.db.query("challengeRuns").collect());
const finish = (over: object = {}) =>
  me.mutation(api.challenges.finishRun, { userId, ...greatRun, ...over });

beforeEach(async () => {
  backend = convexTest({ schema, modules });
  me = backend.withIdentity({ subject: "me" });
  userId = await addUser("me", 3);
});

describe("who can save", () => {
  test("only the person whose account it is", async () => {
    const stranger = backend.withIdentity({ subject: "stranger" });
    const args = { userId, ...greatRun };
    await expect(backend.mutation(api.challenges.finishRun, args)).rejects.toThrow("Not authenticated");
    await expect(stranger.mutation(api.challenges.finishRun, args)).rejects.toThrow("Not authorised");
    expect(await runs()).toHaveLength(0);
  });

  test("nobody can read someone else's best", async () => {
    await finish();
    const stranger = backend.withIdentity({ subject: "stranger" });
    expect(await stranger.query(api.challenges.getBest, { userId, setup })).toBeNull();
    expect(await backend.query(api.challenges.getBest, { userId, setup })).toBeNull();
  });
});

describe("saving a run", () => {
  test("keeps a summary", async () => {
    await finish();
    expect(await runs()).toMatchObject([
      {
        userId,
        setupKey: "endless-3-normal-see",
        score: 24,
        wordsTyped: 25,
        typingSeconds: 40,
        durationSeconds: 60,
        missedWords: ["ship"],
      },
    ]);
  });

  test("a run far longer than a practice session still saves", async () => {
    await finish({ wordsTyped: 3000, wordsCorrect: 2998, typingSeconds: 6000, durationSeconds: 7000 });
    expect((await runs())[0].score).toBe(2998);
  });

  test.each([
    { wordsTyped: 0, wordsCorrect: 0 },
    { wordsTyped: 5, wordsCorrect: 6 },
    { wordsCorrect: -1 },
    { wordsTyped: 2.5, wordsCorrect: 1 },
    { wordsTyped: 1e9, wordsCorrect: 1e9 },
    { typingSeconds: -5 },
    { durationSeconds: NaN },
    { missedWords: Array(500).fill("ship") },
    { missedWords: ["x".repeat(500)] },
  ])("turns away an impossible run: %o", async (over) => {
    await expect(finish(over)).rejects.toThrow();
    expect(await runs()).toHaveLength(0);
  });
});

describe("personal bests", () => {
  const best = (over: object = {}) =>
    me.query(api.challenges.getBest, { userId, setup: { ...setup, ...over } });

  test("none before the first run", async () => {
    expect(await best()).toBeNull();
    expect((await finish()).previousBest).toBeNull();
  });

  test("the highest score, not the latest", async () => {
    await finish({ wordsCorrect: 24 });
    await finish({ wordsCorrect: 10 });
    expect(await best()).toBe(24);
    expect((await finish({ wordsCorrect: 25 })).previousBest).toBe(24);
    expect(await best()).toBe(25);
  });

  test("each setup has its own", async () => {
    await finish();
    expect(await best({ strict: true })).toBeNull();
    expect(await best({ mistakesAllowed: 1 })).toBeNull();
  });

  test("each person has their own", async () => {
    await finish();
    const otherId = await addUser("other");
    const other = backend.withIdentity({ subject: "other" });
    expect(await other.query(api.challenges.getBest, { userId: otherId, setup })).toBeNull();
  });
});

describe("the streak", () => {
  test("ten words count", async () => {
    const { streak } = await finish({ wordsTyped: 10, wordsCorrect: 7, missedWords: [] });
    expect(streak?.status).toBe("started");
    expect((await stats()).currentStreak).toBe(1);
  });

  test("nine don't, but the run still saves", async () => {
    const { streak } = await finish({ wordsTyped: 9, wordsCorrect: 9, missedWords: [] });
    expect(streak).toBeNull();
    expect((await stats()).currentStreak).toBe(0);
    expect(await runs()).toHaveLength(1);
  });
});

describe("the level", () => {
  test("a great shown run raises the reading level only", async () => {
    expect((await finish()).newLevel).toBe(5.05);
    expect(await stats()).toMatchObject({ currentLevel: 5.05, listenLevel: 3 });
  });

  test("a great spoken run raises the listening level only", async () => {
    const { newLevel } = await finish({ setup: { ...setup, inputMode: "listen" } });
    expect(newLevel).toBe(3.05);
    expect(await stats()).toMatchObject({ currentLevel: 5, listenLevel: 3.05 });
  });

  test("the chase counts as reading", async () => {
    await finish({ setup: { kind: "chase", extraSpeed: 10 } });
    expect(await stats()).toMatchObject({ currentLevel: 5.05, listenLevel: 3 });
  });

  test("a bad run changes nothing", async () => {
    const { newLevel } = await finish({ wordsTyped: 30, wordsCorrect: 2, typingSeconds: 400, durationSeconds: 500 });
    expect(newLevel).toBeNull();
    expect((await stats()).currentLevel).toBe(5);
  });
});

test("a run leaves the pace, the totals and the tricky words alone", async () => {
  await finish({ wordsCorrect: 1 });
  await finish();
  expect(await stats()).toMatchObject({
    thresholdParams: pace,
    totalWords: 100,
    totalSessions: 5,
  });
  const tricky = await backend.run((ctx) => ctx.db.query("userStruggleWords").collect());
  expect(tricky).toHaveLength(0);
});
