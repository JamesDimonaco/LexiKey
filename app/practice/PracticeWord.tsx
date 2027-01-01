import { isRightLetter } from "@/lib/spelling";

type PracticeWordProps = {
  text: string;
  typed: string;
  /** Mark the next letter to type */
  showMarker: boolean;
  /** Show what was typed, not the word, and don't say if it is right */
  hidden?: boolean;
  /** The same, but every letter keeps the room the real one takes */
  covered?: boolean;
  /** Always leave room for the marker after the word, so nothing beside it moves */
  hasEndSlot?: boolean;
};

/** Past the end of the word, show this many letters and then "…" */
const EXTRAS_SHOWN = 3;

/** How many letters wide the drawing is, counting the marker and any extras */
export const lettersDrawn = (text: string, typed: string) =>
  Math.max(
    text.length,
    Math.min(typed.length, text.length + EXTRAS_SHOWN + 1) + 1,
  );

/**
 * A font size that shrinks a long word to fit its @container, so it never
 * breaks across lines. How much room a letter takes depends on the font and
 * spacing the reader picked (globals.css).
 */
export const fitWord = (largest: string, letters: number) =>
  `min(${largest}, calc(100cqi / (${letters} * (var(--letter-room) + var(--gap-room)))))`;

/**
 * The word being typed, each letter on its own piece of ruled line. The line's
 * shape says what happened: thin = to do, thick = right, double = wrong. The
 * word itself always shows its right spelling, so it is never drawn in red;
 * letters that don't belong are red and struck out.
 *
 * Hidden from screen readers, which would spell it out letter by letter. The
 * typing box carries the word instead.
 */
export function PracticeWord({
  text,
  typed,
  showMarker,
  hidden = false,
  covered = false,
  hasEndSlot = false,
}: PracticeWordProps) {
  const noVerdict = covered || hidden;
  const allExtras = typed.slice(text.length);
  const extra =
    allExtras.length > EXTRAS_SHOWN
      ? `${allExtras.slice(0, EXTRAS_SHOWN)}…`
      : allExtras;

  return (
    <span aria-hidden="true" className="whitespace-nowrap">
      {text.split("").map((char, i) => {
        const typedChar: string | undefined = typed[i];
        const isRight = isRightLetter(typedChar, char);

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
            {covered ? (
              <>
                <span className="invisible">{char}</span>
                <span className="absolute inset-0 flex justify-center">
                  {typedChar}
                </span>
              </>
            ) : hidden ? (
              (typedChar ?? "\u00a0")
            ) : (
              char
            )}
          </span>
        );
      })}
      {extra.split("").map((char, i) => (
        <span
          key={`extra-${i}`}
          className="letter"
          data-tone={noVerdict ? "neutral" : "extra"}
        >
          {char}
        </span>
      ))}
      {/* Past the end and still not right: the marker needs somewhere to be */}
      {showMarker && typed.length >= text.length ? (
        <span className="letter" data-next>
          {"\u00a0"}
        </span>
      ) : (
        hasEndSlot && <EndSlot />
      )}
    </span>
  );
}

const EndSlot = () => (
  <span className="letter" data-still="">
    {"\u00a0"}
  </span>
);

/**
 * A word in the line that is not being typed. Drawn letter by letter, to the
 * same width as when it is, so the other words never move.
 */
export function StillWord({
  text,
  state = "",
  hidden = false,
}: {
  text: string;
  state?: "" | "right" | "missed" | "tricky";
  /** Leave blanks: the word is only spoken */
  hidden?: boolean;
}) {
  return (
    <>
      {!hidden && <span className="sr-only">{text}</span>}
      <span aria-hidden="true" className="whitespace-nowrap">
        {text.split("").map((char, i) => (
          <span
            key={i}
            className="letter"
            data-still={hidden && !state ? undefined : state}
          >
            {hidden ? "\u00a0" : char}
          </span>
        ))}
        <EndSlot />
      </span>
    </>
  );
}

/** What was typed, to put next to the right spelling */
export const TypedInstead = ({ typed }: { typed: string }) => (
  <span className="break-words">
    <span className="text-muted-foreground">You typed </span>
    <span className="font-bold">{typed}</span>
  </span>
);
