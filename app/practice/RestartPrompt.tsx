/** How to restart from the keyboard, and the count while someone does.
 * `pressesLeft` comes from useRestartKeys. */
export function RestartPrompt({
  pressesLeft,
  action,
}: {
  pressesLeft: number | null;
  /** What it does, as in "Press space one more time to…" */
  action: string;
}) {
  return (
    <>
      <p className="mt-5 text-muted-foreground pointer-coarse:hidden">
        Or press Enter, or press Space three times.
      </p>
      {/* Fixed, so it shows wherever the page is scrolled to */}
      <p
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center"
      >
        {pressesLeft !== null && (
          <span className="rounded-xl border-2 border-marker bg-marker-fill px-5 py-2.5 text-lg font-semibold text-marker-foreground shadow-lg">
            Press space {pressesLeft === 2 ? "two more times" : "one more time"}{" "}
            to {action}
          </span>
        )}
      </p>
    </>
  );
}
