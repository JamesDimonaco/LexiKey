import { expect, test } from "vitest";
import { formatDuration } from "@/lib/formatDuration";

test.each([
  [0, "0 seconds"],
  [1, "1 second"],
  [59, "59 seconds"],
  [60, "1 minute"],
  [125, "2 minutes 5 seconds"],
])("%i seconds reads as %s", (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text);
});
