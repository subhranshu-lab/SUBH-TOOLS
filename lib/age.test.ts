import { describe, expect, it } from "vitest";
import {
  calculateAge,
  daysBetween,
  getAgeLimitStatus,
  getLocalDateInputValue,
} from "./age";

describe("calculateAge", () => {
  it("counts a leap-day birth as one year old on 28 February the next year", () => {
    expect(calculateAge("2020-02-29", "2021-02-28")).toEqual({
      years: 1,
      months: 0,
      days: 0,
      totalDays: 365,
    });
  });

  it("borrows a clamped month end for a 31 January birth", () => {
    expect(calculateAge("2023-01-31", "2023-03-01")).toEqual({
      years: 0,
      months: 1,
      days: 1,
      totalDays: 29,
    });
  });

  it("rejects an age-as-on date before the birth date", () => {
    expect(() => calculateAge("2000-01-02", "2000-01-01")).toThrow(
      "The age as on date cannot be before the date of birth.",
    );
  });

  it("returns zero for equal dates", () => {
    expect(calculateAge("2000-06-15", "2000-06-15")).toEqual({
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
    });
  });

  it("rejects impossible calendar dates", () => {
    expect(() => calculateAge("2023-02-29", "2023-03-01")).toThrow(
      "Enter a valid date.",
    );
  });
});

describe("age limits and date difference", () => {
  it("adds category relaxation to the maximum age", () => {
    expect(getAgeLimitStatus(32, 18, 30, 2)).toBe("within-limit");
    expect(getAgeLimitStatus(33, 18, 30, 2)).toBe("above-maximum");
    expect(getAgeLimitStatus(17, 18, 30)).toBe("below-minimum");
  });

  it("returns the absolute number of elapsed days between dates", () => {
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
    expect(daysBetween("2024-03-01", "2024-02-28")).toBe(2);
  });

  it("formats a local date without converting it to UTC", () => {
    expect(getLocalDateInputValue(new Date(2026, 0, 5, 23, 30))).toBe(
      "2026-01-05",
    );
  });
});
