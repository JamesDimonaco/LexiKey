import { v, type ObjectType } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  MAX_MISSED_WORDS_SAVED,
  countsForStreak,
  inputModeOf,
  levelAfterRun,
  setupKey,
} from "../lib/challenges";
import { requireUser } from "./authHelpers";
import { applySessionToStreak, streakResultValidator } from "./streaks";

// Hours of typing without a stop. Rejects bogus calls, not long runs.
const MAX_WORDS_PER_RUN = 20_000;
const MAX_WORD_LENGTH = 40;

const setupValidator = v.union(
  v.object({
    kind: v.literal("endless"),
    mistakesAllowed: v.union(v.literal(1), v.literal(3), v.literal(5)),
    strict: v.boolean(),
    inputMode: v.union(v.literal("see"), v.literal("listen")),
  }),
  v.object({
    kind: v.literal("chase"),
    extraSpeed: v.union(
      v.literal(0),
      v.literal(10),
      v.literal(25),
      v.literal(50),
    ),
  }),
);

const runSummary = {
  setup: setupValidator,
  wordsTyped: v.number(),
  wordsCorrect: v.number(),
  typingSeconds: v.number(),
  durationSeconds: v.number(),
  missedWords: v.array(v.string()),
};

/** Convex numbers can be fractions, negative or NaN, and callers can be anyone */
function assertPossible(run: ObjectType<typeof runSummary>) {
  const { wordsTyped, wordsCorrect, typingSeconds, durationSeconds } = run;
  const isPossible =
    Number.isInteger(wordsTyped) &&
    Number.isInteger(wordsCorrect) &&
    wordsTyped >= 1 &&
    wordsTyped <= MAX_WORDS_PER_RUN &&
    wordsCorrect >= 0 &&
    wordsCorrect <= wordsTyped &&
    [typingSeconds, durationSeconds].every((s) => Number.isFinite(s) && s >= 0) &&
    run.missedWords.length <= MAX_MISSED_WORDS_SAVED &&
    run.missedWords.every((word) => word.length <= MAX_WORD_LENGTH);
  if (!isPossible) throw new Error("That run is not possible");
}

/**
 * Everything a finished challenge changes, in one transaction: its own row, the
 * streak, and the level if it went well. It never lowers the level, and never
 * touches the person's pace, totals or tricky words.
 */
export const finishRun = mutation({
  args: {
    userId: v.id("users"),
    ...runSummary,
    // From the client: new Date().getTimezoneOffset()
    timezoneOffsetMinutes: v.number(),
  },
  returns: v.object({
    /** For this setup, before this run. Null if this is the first. */
    previousBest: v.union(v.number(), v.null()),
    /** Null if the run was too short to count */
    streak: v.union(streakResultValidator, v.null()),
    /** Null if the level did not go up */
    newLevel: v.union(v.number(), v.null()),
  }),
  handler: async (ctx, { userId, timezoneOffsetMinutes, ...run }) => {
    const { stats } = await requireUser(ctx, userId);
    assertPossible(run);

    const now = Date.now();
    const key = setupKey(run.setup);
    const best = await ctx.db
      .query("challengeRuns")
      .withIndex("by_userId_setupKey_score", (q) =>
        q.eq("userId", userId).eq("setupKey", key),
      )
      .order("desc")
      .first();

    await ctx.db.insert("challengeRuns", {
      userId,
      setupKey: key,
      score: run.wordsCorrect,
      wordsTyped: run.wordsTyped,
      typingSeconds: run.typingSeconds,
      durationSeconds: run.durationSeconds,
      missedWords: run.missedWords,
      timestamp: now,
    });

    const streak = countsForStreak(run.wordsTyped)
      ? applySessionToStreak(stats, timezoneOffsetMinutes, now)
      : null;

    // Listening and reading keep their own level
    const levelField =
      inputModeOf(run.setup) === "listen" ? "listenLevel" : "currentLevel";
    const level = stats[levelField] ?? stats.currentLevel;
    const newLevel = levelAfterRun(level, run);
    const hasLevelledUp = newLevel > level;

    if (streak || hasLevelledUp) {
      await ctx.db.patch(userId, {
        stats: {
          ...stats,
          ...streak?.stats,
          ...(hasLevelledUp && { [levelField]: newLevel }),
        },
        updatedAt: now,
      });
    }

    return {
      previousBest: best?.score ?? null,
      streak: streak?.result ?? null,
      newLevel: hasLevelledUp ? newLevel : null,
    };
  },
});

/** The person's highest score for one setup, or null before their first run */
export const getBest = query({
  args: { userId: v.id("users"), setup: setupValidator },
  returns: v.union(v.number(), v.null()),
  handler: async (ctx, { userId, setup }) => {
    // Null, not an error: a stale id in an open tab should just show no best
    const identity = await ctx.auth.getUserIdentity();
    const user = identity && (await ctx.db.get(userId));
    if (!user || user.clerkId !== identity.subject) return null;

    const best = await ctx.db
      .query("challengeRuns")
      .withIndex("by_userId_setupKey_score", (q) =>
        q.eq("userId", userId).eq("setupKey", setupKey(setup)),
      )
      .order("desc")
      .first();
    return best?.score ?? null;
  },
});
