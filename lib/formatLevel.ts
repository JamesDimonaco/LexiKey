/** Rounds down: 4.97 is not level 5 yet. */
export function formatLevel(level: number): string {
  return (Math.floor(Math.round(level * 100) / 10) / 10).toFixed(1);
}
