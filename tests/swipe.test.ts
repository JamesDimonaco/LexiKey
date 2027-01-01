import { describe, expect, test } from "vitest";
import { readSwipe } from "@/lib/swipe";

describe("readSwipe", () => {
  test("the next word finishes this one", () => {
    expect(readSwipe("ship", "ship cat", "ship")).toEqual({ finishes: true, rest: "cat" });
  });

  test("a wrong word is finished too", () => {
    expect(readSwipe("shop", "shop cat", "ship")).toEqual({ finishes: true, rest: "cat" });
  });

  test("the same word again is a correction", () => {
    expect(readSwipe("shop", "shop Ship ", "ship")).toEqual({ finishes: false, rest: "Ship " });
  });

  test("a swipe has no full stop, and still corrects", () => {
    expect(readSwipe("shop", "shop ship", "ship.")?.finishes).toBe(false);
  });

  test("a right word is not corrected by itself", () => {
    expect(readSwipe("ship", "ship ship", "ship")?.finishes).toBe(true);
  });

  test("a missing capital can be swiped again, with or without it", () => {
    expect(readSwipe("ship", "ship Ship", "Ship")?.finishes).toBe(false);
    expect(readSwipe("ship", "ship ship", "Ship")?.finishes).toBe(false);
    expect(readSwipe("Ship", "Ship cat", "Ship")?.finishes).toBe(true);
  });

  test("the keyboard's own last space is kept", () => {
    expect(readSwipe("ship", "ship cat ", "ship")?.rest).toBe("cat ");
  });

  test.each([
    ["nothing typed yet", "", " cat"],
    ["one more letter", "shi", "ship"],
    ["only a space", "ship", "ship "],
    ["two spaces", "ship", "ship  "],
    ["a space inside the word", "ship", "sh ip"],
  ])("not a swipe: %s", (_, typed, value) => {
    expect(readSwipe(typed, value, "ship")).toBeNull();
  });
});
