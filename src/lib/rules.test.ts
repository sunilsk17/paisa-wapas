import { describe, expect, it } from "vitest";
import { parseDay } from "./dates";
import { assess, findRule, InputError, RULES } from "./rules";

const day = (iso: string) => parseDay(iso)!;

describe("the rules table", () => {
  it("matches the annex of the RBI circular row by row", () => {
    // [id, annex item, T + days, direction], checked against RBI/2019-20/67 (see docs/rules.md).
    const expected = [
      ["upi-transfer", "4(a)", 1, "debit"],
      ["upi-merchant", "4(b)", 5, "debit"],
      ["atm", "1(a)", 5, "debit"],
      ["imps", "3(a)", 1, "debit"],
      ["card-pos", "2(b)", 5, "debit"],
      ["card-online", "2(c)", 5, "debit"],
      ["card-to-card", "2(a)", 1, "debit"],
      ["aeps-merchant", "5(a)", 5, "debit"],
      ["aeps-transfer", "5(b)", 5, "debit"],
      ["apbs", "6(a)", 1, "credit"],
      ["nach-credit", "7(a)", 1, "credit"],
      ["nach-revoked", "7(b)", 1, "debit"],
      ["wallet-on-us", "8(b)", 1, "debit"],
    ];
    expect(RULES.map((r) => [r.id, r.annex, r.tatDays, r.direction])).toEqual(expected);
  });

  it("states each deadline in the circular's own words", () => {
    for (const rule of RULES) expect(rule.action, rule.id).toContain(`T + ${rule.tatDays} day`);
  });

  it("writes every problem as a full sentence", () => {
    for (const rule of RULES) expect(rule.problem, rule.id).toMatch(/^[A-Z].*\.$/);
  });

  it("finds rules by id", () => {
    expect(findRule("atm").system).toBe("ATM");
    expect(() => findRule("cheque")).toThrow("Unknown rule");
  });
});

describe("assess", () => {
  const upi = findRule("upi-transfer");
  const atm = findRule("atm");

  it("owes nothing when the money is back by the deadline", () => {
    expect(assess(upi, day("2026-11-01"), day("2026-11-02"), day("2026-11-10"))).toEqual({
      status: "on-time",
      dueDay: day("2026-11-02"),
      daysLate: 0,
      owed: 0,
    });
    expect(assess(upi, day("2026-11-01"), day("2026-11-01"), day("2026-11-10")).status).toBe("on-time");
  });

  it("owes ₹100 for each day after the deadline", () => {
    expect(assess(upi, day("2026-11-01"), day("2026-11-03"), day("2026-11-10"))).toMatchObject({
      status: "late",
      daysLate: 1,
      owed: 100,
    });
    expect(assess(atm, day("2026-10-25"), day("2026-11-04"), day("2026-11-04"))).toMatchObject({
      status: "late",
      dueDay: day("2026-10-30"),
      daysLate: 5,
      owed: 500,
    });
  });

  it("counts across month and year ends", () => {
    expect(assess(atm, day("2026-12-29"), day("2027-01-06"), day("2027-01-10"))).toMatchObject({
      dueDay: day("2027-01-03"),
      daysLate: 3,
      owed: 300,
    });
    expect(assess(upi, day("2028-02-28"), day("2028-03-02"), day("2028-03-02"))).toMatchObject({
      dueDay: day("2028-02-29"),
      daysLate: 2,
    });
  });

  it("counts up to today while the money is missing", () => {
    expect(assess(upi, day("2026-11-01"), null, day("2026-11-02"))).toMatchObject({
      status: "waiting",
      owed: 0,
    });
    expect(assess(upi, day("2026-11-01"), null, day("2026-11-09"))).toMatchObject({
      status: "overdue",
      daysLate: 7,
      owed: 700,
    });
  });

  it("explains impossible dates", () => {
    expect(() => assess(upi, day("2026-12-01"), null, day("2026-11-01"))).toThrow(InputError);
    expect(() => assess(upi, day("2026-11-05"), day("2026-11-01"), day("2026-11-10"))).toThrow(
      "The money cannot come back before the transaction date.",
    );
    expect(() => assess(upi, day("2026-11-01"), day("2026-11-20"), day("2026-11-10"))).toThrow(
      "The date the money came back is in the future.",
    );
    expect(() =>
      assess(findRule("nach-credit"), day("2026-11-05"), day("2026-11-01"), day("2026-11-10")),
    ).toThrow("The money cannot be credited before the transaction date.");
  });
});
