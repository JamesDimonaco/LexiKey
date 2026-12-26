import type { ThresholdParams } from "./thresholdCalculator";
import type { Word } from "./types";
import { calculateNewUserLevel } from "./userLevel";

/**
 * The rules for Challenges: opt-in runs that end when you slip or slow down.
 * Pure, and imported by Convex too, so nothing here may touch the browser.
 */

export const MISTAKE_LIMITS = [1, 3, 5] as const;
export const EXTRA_SPEEDS = [0, 10, 25, 50] as const;

const WORDS_PER_LEVEL_STEP = 10;
export const LEVEL_STEP = 0.5;

export const WORDS_PER_SPEED_STEP = 20;
const SPEED_STEP_PERCENT = 5;

/** The lead is counted in words, so it means the same to a slow typist and a
 * fast one. */
export const START_LEAD = 4;
export const MAX_LEAD = 8;
/** Below this the chaser is close, and the screen says so */
export const CLOSE_LEAD = 2;
/** Words a chase takes to learn how fast the person really types. Until then the
 * chaser holds back. */
export const WARM_UP_WORDS = 10;
/** Or someone who wandered off would come back to a chaser that hardly moves */
const MAX_SLOW_DOWN = 4;
const LEAD_LOST_ON_MISS = 1;
/** What a miss always leaves: it costs lead but never ends the run */
const LEAD_LEFT_AFTER_MISS = 0.5;

const MIN_WORDS_FOR_STREAK = 10;

const MIN_WORDS_FOR_LEVEL = 20;
const MIN_ACCURACY_FOR_LEVEL = 0.85;
const MAX_SECONDS_PER_WORD_FOR_LEVEL = 3;

/** A long chase can miss hundreds. The first ones say enough. */
export const MAX_MISSED_WORDS_SAVED = 100;

export type InputMode = "see" | "listen";

export type EndlessSetup = {
  kind: "endless";
  mistakesAllowed: (typeof MISTAKE_LIMITS)[number];
  /** Any wrong letter counts, even if it is then fixed */
  strict: boolean;
  inputMode: InputMode;
};

export type ChaseSetup = {
  kind: "chase";
  /** Percent above the person's own pace */
  extraSpeed: (typeof EXTRA_SPEEDS)[number];
};

export type ChallengeSetup = EndlessSetup | ChaseSetup;

/** Names a setup in the database. Changing one orphans its personal bests. */
export function setupKey(setup: ChallengeSetup): string {
  return setup.kind === "chase"
    ? `chase-${setup.extraSpeed}`
    : `endless-${setup.mistakesAllowed}-${setup.strict ? "strict" : "normal"}-${setup.inputMode}`;
}

/** The chase needs a pace for the person, and there is none for listening yet */
export function inputModeOf(setup: ChallengeSetup): InputMode {
  return setup.kind === "chase" ? "see" : setup.inputMode;
}

/**
 * Words that sound just like another common word, at least in some accents.
 * Heard alone they are a guess, and a wrong guess can end the run.
 */
const SOUND_ALIKES = new Set(
  `accept affect band been blue cast caught cent close cot course current
  dessert effect eight except feet find for fought gate great guest hall hay
  hear here high hour knew knight knit knot know lead lesson lie lone mail
  main manner meat meet might mind mist need new night nose not one pail
  past paw peace peak pie piece rain read real red right ring road rose
  rough sail saw sea see seem sight sink son story straight sun tail taught
  tea team than their then there through time to toe told too two wait warn
  waste wave way weak wear weather weed week weight where whether which
  whole whose witch would wrap write your`.split(/\s+/),
);

export function wordsForSetup(
  pool: Word[],
  setup: ChallengeSetup,
  inaudibleWords: string[],
): Word[] {
  if (inputModeOf(setup) === "see") return pool;
  const inaudible = new Set(inaudibleWords.map((word) => word.toLowerCase()));
  return pool.filter((word) => {
    const text = word.text.toLowerCase();
    return !SOUND_ALIKES.has(text) && !inaudible.has(text);
  });
}

/**
 * The whole list in the order a run meets it: each ten words are picked at
 * random from those nearest a difficulty that starts at the person's level and
 * goes up a step each time.
 */
export function orderWords(
  pool: Word[],
  level: number,
  random: () => number,
): Word[] {
  let left = pool;
  const ordered: Word[] = [];
  while (left.length > 0) {
    const step = ordered.length / WORDS_PER_LEVEL_STEP;
    const target = Math.min(10, level + step * LEVEL_STEP);
    // Within a level counts as near enough, so the choice stays random
    const ranked = left
      .map((word) => ({
        word,
        distance: Math.max(1, Math.abs(word.difficulty - target)),
        tieBreak: random(),
      }))
      .sort((a, b) => a.distance - b.distance || a.tieBreak - b.tieBreak)
      .map(({ word }) => word);
    ordered.push(...ranked.slice(0, WORDS_PER_LEVEL_STEP));
    left = ranked.slice(WORDS_PER_LEVEL_STEP);
  }
  return ordered;
}

/** How far above the person's own pace the chase runs at this word */
export function speedPercentAt(wordIndex: number, extraSpeed: number): number {
  return (
    extraSpeed +
    Math.floor(wordIndex / WORDS_PER_SPEED_STEP) * SPEED_STEP_PERCENT
  );
}

/**
 * Seconds the chase allows for a word. The person's own normal time, without
 * the buffer that getHesitationThreshold adds to spot an unusually slow one.
 */
export function wordTime(
  letters: number,
  pace: ThresholdParams,
  speedPercent: number,
): number {
  const normal = pace.baseTime + letters * pace.secondsPerChar;
  return normal / (1 + speedPercent / 100);
}

/**
 * The pace for the rest of a chase, once the first words are typed. A saved pace
 * takes many sessions to catch up with someone, and a new account has none. Only
 * right words can speed the chaser up, or mashing keys would look like speed.
 */
export function paceAfterWarmUp(
  saved: ThresholdParams,
  words: { word: string; correct: boolean }[],
  seconds: number,
): ThresholdParams {
  const normalFor = (some: typeof words) =>
    some.reduce((sum, { word }) => sum + wordTime(word.length, saved, 0), 0);
  const allRight = normalFor(words.filter(({ correct }) => correct));
  const all = normalFor(words);

  let scale = 1;
  if (seconds < allRight) scale = seconds / allRight;
  if (seconds > all) scale = Math.min(MAX_SLOW_DOWN, seconds / all);
  return {
    ...saved,
    baseTime: saved.baseTime * scale,
    secondsPerChar: saved.secondsPerChar * scale,
  };
}

/** Every `secondsPerWord` that goes by costs a word of lead */
export function leadAfterTime(
  lead: number,
  seconds: number,
  secondsPerWord: number,
): number {
  return Math.max(0, lead - seconds / secondsPerWord);
}

export function leadAfterWord(lead: number, isCorrect: boolean): number {
  if (isCorrect) return Math.min(MAX_LEAD, lead + 1);
  return Math.max(
    Math.min(lead, LEAD_LEFT_AFTER_MISS),
    lead - LEAD_LOST_ON_MISS,
  );
}

export function leadText(lead: number): string {
  const whole = Math.floor(lead);
  if (whole === 0) return "Less than a word ahead";
  return whole === 1 ? "1 word ahead" : `${whole} words ahead`;
}

export function countsForStreak(wordsTyped: number): boolean {
  return wordsTyped >= MIN_WORDS_FOR_STREAK;
}

/** A great run earns the same step as a practice session. Nothing lowers it. */
export function levelAfterRun(
  level: number,
  run: { wordsTyped: number; wordsCorrect: number; typingSeconds: number },
): number {
  if (run.wordsTyped < MIN_WORDS_FOR_LEVEL) return level;
  const accuracy = run.wordsCorrect / run.wordsTyped;
  const secondsPerWord = run.typingSeconds / run.wordsTyped;
  if (accuracy < MIN_ACCURACY_FOR_LEVEL) return level;
  if (secondsPerWord >= MAX_SECONDS_PER_WORD_FOR_LEVEL) return level;
  return Math.max(
    level,
    calculateNewUserLevel(level, accuracy, secondsPerWord),
  );
}
