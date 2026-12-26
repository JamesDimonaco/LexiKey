/** Rounds down: 4.97 is not level 5 yet. */
export function formatLevel(level: number): string {
  return (Math.floor(level * 10 + 1e-9) / 10).toFixed(1);
}
