const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** Whole seconds, in words: "2 minutes 5 seconds" */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return count(seconds, "second");
  if (seconds === 0) return count(minutes, "minute");
  return `${count(minutes, "minute")} ${count(seconds, "second")}`;
}
