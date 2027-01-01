import {
  START_LEAD,
  WARM_UP_WORDS,
  inputModeOf,
  leadAfterTime,
  leadAfterWord,
  paceAfterWarmUp,
  speedPercentAt,
  wordTime,
  type ChallengeSetup,
} from "./challenges";
import { isRightLetter, isRightWord, wordToType } from "./spelling";
import { readSwipe } from "./swipe";
import type { ThresholdParams } from "./thresholdCalculator";
import type { Word } from "./types";

/** The chase ticks many times a second. A longer gap means the page was frozen,
 * by the browser's "leave this page?" box or a sleeping laptop. */
const FROZEN_AFTER_SECONDS = 2;

export type RunResult = {
  word: string;
  correct: boolean;
  /** What was typed: on a strict slip, as it was at the first wrong letter */
  typed: string;
  /** The lead once this word was counted */
  lead: number;
};

export type RunState = {
  setup: ChallengeSetup;
  /** The whole list, in order. A run past the end starts it again. */
  words: Word[];
  pace: ThresholdParams;
  index: number;
  typed: string;
  /** Strict: what was typed when this word first went wrong */
  slip: string | null;
  results: RunResult[];
  mistakes: number;
  /** Words ahead of the chaser. Only the chase uses it. */
  lead: number;
  /** When time was last counted, in ms. Null before the first letter and while
   * paused. */
  clockAt: number | null;
  /** Seconds since this word's first letter, or null before it */
  wordSeconds: number | null;
  typingSeconds: number;
  /** The whole run without its pauses */
  activeSeconds: number;
  over: "mistakes" | "caught" | "ended" | null;
};

export type RunEvent =
  /** Everything in the typing box. A space at the end finishes the word. */
  | { type: "type"; value: string; now: number }
  | { type: "tick" | "pause" | "end"; now: number };

export function startRun(
  setup: ChallengeSetup,
  words: Word[],
  pace: ThresholdParams,
): RunState {
  return {
    setup,
    words,
    pace,
    index: 0,
    typed: "",
    slip: null,
    results: [],
    mistakes: 0,
    lead: START_LEAD,
    clockAt: null,
    wordSeconds: null,
    typingSeconds: 0,
    activeSeconds: 0,
    over: null,
  };
}

export const score = (state: RunState) =>
  state.results.filter((result) => result.correct).length;

export const wordAt = (state: RunState, index: number) =>
  state.words[index % state.words.length];

/** The word being typed, as it must be typed */
const target = (state: RunState) =>
  wordToType(
    wordAt(state, state.index).text,
    inputModeOf(state.setup) === "listen",
  );

/** The chaser is learning the person's pace, and holds back */
export const isWarmingUp = (state: RunState) =>
  state.setup.kind === "chase" && state.index < WARM_UP_WORDS;

/** Percent above the person's own pace right now */
export const speedPercent = (state: RunState) =>
  state.setup.kind === "chase"
    ? speedPercentAt(state.index, state.setup.extraSpeed)
    : 0;

export function runReducer(state: RunState, event: RunEvent): RunState {
  if (state.over) return state;
  const run = countTime(state, event.now);
  if (run.over) return run;

  switch (event.type) {
    case "tick":
      return run;
    case "pause":
      return { ...run, clockAt: null };
    case "end":
      return { ...run, over: "ended" };
    case "type":
      return typeInto(run, event.value, event.now);
  }
}

/** Bring the clocks, and the chaser, up to now */
function countTime(state: RunState, now: number): RunState {
  if (state.clockAt === null) return state;
  const seconds = (now - state.clockAt) / 1000;
  if (state.setup.kind === "chase" && seconds > FROZEN_AFTER_SECONDS) {
    return { ...state, clockAt: null };
  }
  const run = {
    ...state,
    clockAt: now,
    activeSeconds: state.activeSeconds + seconds,
    wordSeconds:
      state.wordSeconds === null ? null : state.wordSeconds + seconds,
  };
  if (state.setup.kind !== "chase") return run;

  const letters = wordAt(state, state.index).text.length;
  const lead = leadAfterTime(
    state.lead,
    seconds,
    wordTime(letters, state.pace, speedPercent(state)),
  );
  run.lead = isWarmingUp(state) ? Math.max(START_LEAD, lead) : lead;
  return run.lead === 0 ? { ...run, over: "caught" } : run;
}

function typeInto(state: RunState, value: string, now: number): RunState {
  const swipe = readSwipe(state.typed, value, target(state));
  if (swipe) {
    const next = swipe.finishes
      ? typeInto(state, `${state.typed} `, now)
      : state;
    return next.over ? next : typeInto(next, swipe.rest, now);
  }

  const typed = value.trim();
  const isStarting = typed.length > 0 && state.wordSeconds === null;
  const run: RunState = {
    ...state,
    typed,
    // The first letter starts the clock, and restarts it after a pause
    clockAt: typed.length > 0 ? now : state.clockAt,
    wordSeconds: isStarting ? 0 : state.wordSeconds,
  };

  const isStrict = state.setup.kind === "endless" && state.setup.strict;
  const word = target(state);
  const isOnTrack =
    typed.length <= word.length &&
    typed.split("").every((letter, i) => isRightLetter(letter, word[i]));
  if (isStrict && run.slip === null && !isOnTrack) {
    run.slip = typed;
    run.mistakes += 1;
    if (isOutOfMistakes(run)) return finishWord(run);
  }

  // A stray Space before a word does nothing, unless the word is already lost
  const canFinish = typed.length > 0 || run.slip !== null;
  return value.endsWith(" ") && canFinish ? finishWord(run) : run;
}

function finishWord(run: RunState): RunState {
  const word = wordAt(run, run.index);
  const isCorrect = run.slip === null && isRightWord(run.typed, target(run));
  // A strict slip was counted when it happened
  const isNewMistake = !isCorrect && run.slip === null;

  const newLead = leadAfterWord(run.lead, isCorrect);
  const lead = isWarmingUp(run) ? Math.max(START_LEAD, newLead) : newLead;
  const next: RunState = {
    ...run,
    index: run.index + 1,
    typed: "",
    slip: null,
    results: [
      ...run.results,
      {
        word: word.text,
        correct: isCorrect,
        typed: run.slip ?? run.typed,
        lead,
      },
    ],
    mistakes: run.mistakes + (isNewMistake ? 1 : 0),
    lead,
    typingSeconds: run.typingSeconds + (run.wordSeconds ?? 0),
    wordSeconds: null,
  };
  if (run.setup.kind === "chase" && next.index === WARM_UP_WORDS) {
    next.pace = paceAfterWarmUp(run.pace, next.results, next.activeSeconds);
  }
  return isOutOfMistakes(next) ? { ...next, over: "mistakes" } : next;
}

const isOutOfMistakes = (run: RunState) =>
  run.setup.kind === "endless" && run.mistakes >= run.setup.mistakesAllowed;
