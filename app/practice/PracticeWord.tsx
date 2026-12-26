import { LetterState } from "./types";

type PracticeWordProps = {
  text: string;
  typed: string;
  /** Mark the next letter to type */
  showMarker: boolean;
  /** The word is being spoken, not shown: draw empty slots */
  hidden?: boolean;
  /** Hide what has been typed */
  blind?: boolean;
  /** Don't say right or wrong (dictation, the placement test) */
  neutral?: boolean;
  letterStates?: LetterState[];
};

/**
 * A font size that shrinks a long word to fit its @container, so it never
 * breaks across lines. How much room a letter takes depends on the font and
 * spacing the reader picked (globals.css).
 */
export const fitWord = (largest: string, letters: number) =>
  `min(${largest}, calc(100cqi / (${letters} * (var(--letter-room) + var(--gap-room)))))`;

/**
 * The word being typed, each letter on its own piece of ruled line. The line's
 * shape says what happened: thin = to do, thick = right, double = wrong.
 *
 * Hidden from screen readers, which would spell it out letter by letter. The
 * typing box carries the word instead.
 */
export function PracticeWord({
  text,
  typed,
  showMarker,
  hidden = false,
  blind = false,
  neutral = false,
  letterStates,
}: PracticeWordProps) {
  const noVerdict = neutral || blind || hidden;
  const extra = blind ? "" : typed.slice(text.length);

  return (
    <span aria-hidden="true" className="whitespace-nowrap">
      {text.split("").map((char, i) => {
        const typedChar: string | undefined = typed[i];
        const isRight = typedChar?.toLowerCase() === char.toLowerCase();
        const wasFixed = !noVerdict && isRight && letterStates?.[i]?.wasEverWrong;

        return (
          <span
            key={i}
            className="letter"
            data-tone={
              typedChar === undefined
                ? undefined
                : noVerdict
                  ? "neutral"
                  : isRight
                    ? "good"
                    : "bad"
            }
            data-next={(showMarker && i === typed.length) || undefined}
          >
            {blind && typedChar !== undefined
              ? "•"
              : hidden
                ? (typedChar ?? "\u00a0")
                : char}
            {wasFixed && (
              <span className="absolute -top-[0.1em] left-1/2 size-[0.16em] -translate-x-1/2 rounded-full border border-current bg-marker-fill" />
            )}
          </span>
        );
      })}
      {extra.split("").map((char, i) => (
        <span
          key={`extra-${i}`}
          className="letter"
          data-tone={noVerdict ? "neutral" : "bad"}
        >
          {char}
        </span>
      ))}
      {/* Past the end and still not right: the marker needs somewhere to be */}
      {showMarker && typed.length >= text.length && (
        <span className="letter" data-next>
          {"\u00a0"}
        </span>
      )}
    </span>
  );
}
