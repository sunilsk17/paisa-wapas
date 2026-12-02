import { describe, expect, it } from "vitest";
import { formatDay, isoDay, localToday, parseDay } from "./dates";

const day = (iso: string) => parseDay(iso)!;

describe("parseDay", () => {
  it("reads ISO dates as whole days", () => {
    expect(day("1970-01-02")).toBe(1);
    expect(day("2026-03-01") - day("2026-02-28")).toBe(1);
    expect(day("2024-03-01") - day("2024-02-28")).toBe(2); // leap year
    expect(day("2027-01-01") - day("2026-12-31")).toBe(1);
  });

  it("rejects dates that don't exist or aren't ISO", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "2025-02-29", "04/11/2026", "2026-1-4", "", "soon"]) {
      expect(parseDay(bad), bad).toBeNull();
    }
  });
});

describe("formatting", () => {
  it("round-trips through ISO", () => {
    expect(isoDay(day("2026-11-04"))).toBe("2026-11-04");
  });

  it("writes dates the way Indian banks do", () => {
    expect(formatDay(day("2026-11-04"))).toBe("4 Nov 2026");
    expect(formatDay(day("2027-01-31"))).toBe("31 Jan 2027");
  });
});

describe("localToday", () => {
  it("uses the calendar date in the user's time zone, whatever the hour", () => {
    expect(isoDay(localToday(new Date(2026, 10, 4, 0, 1)))).toBe("2026-11-04");
    expect(isoDay(localToday(new Date(2026, 10, 4, 23, 59)))).toBe("2026-11-04");
  });
});
