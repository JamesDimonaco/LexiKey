import { wordAt, type RunState } from "@/lib/challengeRun";
import { cn } from "@/lib/utils";
import {
  PracticeWord,
  StillWord,
  fitWord,
  lettersDrawn,
} from "../PracticeWord";

const WORDS_IN_VIEW = 10;

/** The ten words being worked through, and the next ten to read ahead */
export function RunWords({
  run,
  isFocused,
  isListening,
  isBlind,
}: {
  run: RunState;
  isFocused: boolean;
  isListening: boolean;
  isBlind: boolean;
}) {
  const start = Math.floor(run.index / WORDS_IN_VIEW) * WORDS_IN_VIEW;
  // Blanks to come say nothing when the words are only spoken
  const count = isListening ? WORDS_IN_VIEW : WORDS_IN_VIEW * 2;
  const indexes = Array.from({ length: count }, (_, i) => start + i);
  const longestWord = Math.max(
    ...indexes.map((i) => wordAt(run, i).text.length + 1),
    lettersDrawn(wordAt(run, run.index).text, run.typed),
  );

  const drawWord = (i: number) => {
    const { text } = wordAt(run, i);
    if (i === run.index) {
      return (
        <span
          key={i}
          data-current-word
          className="rounded-lg bg-primary-soft px-1.5 pb-0.5 outline-2 outline-primary"
        >
          {!isListening && <span className="sr-only">{text} </span>}
          <PracticeWord
            text={text}
            typed={run.typed}
            showMarker={isFocused}
            hidden={isListening}
            blind={isBlind}
            hasEndSlot
          />
        </span>
      );
    }
    const isDone = i < run.index;
    const isRight = isDone && run.results[i].correct;
    return (
      <span
        key={i}
        className={cn("px-1.5 pb-0.5", !isDone && "text-muted-foreground")}
      >
        <StillWord
          text={text}
          state={isRight ? "right" : isDone ? "missed" : ""}
          hidden={isListening && !isDone}
        />
        {isDone && !isRight && <span className="sr-only"> (missed)</span>}
      </span>
    );
  };

  return (
    <div className="@container space-y-5 leading-tight">
      {[indexes.slice(0, WORDS_IN_VIEW), indexes.slice(WORDS_IN_VIEW)]
        .filter((row) => row.length > 0)
        .map((row) => (
          <p
            key={row[0]}
            className="flex flex-wrap gap-x-1.5 gap-y-2"
            style={{ fontSize: fitWord("2rem", longestWord + 1) }}
          >
            {row.map(drawWord)}
          </p>
        ))}
    </div>
  );
}
