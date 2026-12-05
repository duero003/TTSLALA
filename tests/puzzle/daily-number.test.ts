import { describe, expect, it } from "vitest";
import { dailyNumber, daysBetween } from "@/lib/puzzle/daily-number";

describe("dailyNumber", () => {
  it("is 1 on launch day and grows by one per day", () => {
    expect(dailyNumber("2026-12-06", "2026-12-06")).toBe(1);
    expect(dailyNumber("2026-12-07", "2026-12-06")).toBe(2);
    expect(dailyNumber("2026-12-17", "2026-12-06")).toBe(12);
  });

  it("handles month, year and leap-year boundaries", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2); // 2028 is a leap year
    expect(daysBetween("2026-01-01", "2027-01-01")).toBe(365);
  });
});
