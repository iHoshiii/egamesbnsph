import { describe, expect, it } from "vitest";
import { formatListingAge } from "./relative-time";

describe("formatListingAge", () => {
  const base = Date.parse("2026-12-02T00:00:00Z");

  it("displays minutes for 0 to 59 minutes", () => {
    expect(formatListingAge(new Date(base), base)).toBe("0 mins ago");
    expect(formatListingAge(new Date(base), base + 60_000)).toBe("1 min ago");
    expect(formatListingAge(new Date(base), base + 59 * 60_000 + 59_000)).toBe("59 mins ago");
  });

  it("displays hours only for 1:00 to 23:59 hours", () => {
    expect(formatListingAge(new Date(base), base + 60 * 60_000)).toBe("1 hr ago");
    expect(formatListingAge(new Date(base), base + (5 * 60 + 45) * 60_000)).toBe("5 hrs ago");
    expect(formatListingAge(new Date(base), base + (23 * 60 + 59) * 60_000)).toBe("23 hrs ago");
  });

  it("displays days only for 24 hours and older", () => {
    expect(formatListingAge(new Date(base), base + 24 * 60 * 60_000)).toBe("1 day ago");
    expect(formatListingAge(new Date(base), base + (3 * 24 + 14) * 60 * 60_000)).toBe("3 days ago");
  });
});
