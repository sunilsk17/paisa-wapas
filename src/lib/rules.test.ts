import { describe, expect, it } from "vitest";
import {
  assess,
  fromDay,
  InputError,
  localToday,
  prettyDay,
  RULE_BY_ID,
  RULES,
  rupees,
  toDay,
} from "./rules";
import { letterBody, letterSubject, mailtoHref } from "./letter";

const d = (iso: string) => toDay(iso)!;

describe("dates", () => {
  it("round-trips ISO dates as calendar days", () => {
    expect(fromDay(d("2026-11-04"))).toBe("2026-11-04");
    expect(d("2026-03-01") - d("2026-02-28")).toBe(1);
    expect(d("2024-03-01") - d("2024-02-28")).toBe(2); // leap year
    expect(prettyDay(d("2026-11-04"))).toBe("4 Nov 2026");
  });
  it("rejects invalid dates", () => {
    expect(toDay("2026-02-30")).toBeNull();
    expect(toDay("04/11/2026")).toBeNull();
    expect(toDay("")).toBeNull();
  });
  it("uses the local calendar date for today", () => {
    expect(fromDay(localToday(new Date(2026, 10, 4, 23, 59)))).toBe("2026-11-04");
    expect(fromDay(localToday(new Date(2026, 10, 4, 0, 1)))).toBe("2026-11-04");
  });
});

describe("rules table", () => {
  it("has unique ids and T+1 or T+5 deadlines", () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    for (const r of RULES) expect([1, 5]).toContain(r.tatDays);
  });
  it("matches the circular for the common cases", () => {
    expect(RULE_BY_ID["upi-transfer"].tatDays).toBe(1);
    expect(RULE_BY_ID["upi-merchant"].tatDays).toBe(5);
    expect(RULE_BY_ID["atm"].tatDays).toBe(5);
    expect(RULE_BY_ID["imps"].tatDays).toBe(1);
    expect(RULE_BY_ID["card-to-card"].tatDays).toBe(1);
  });
});

describe("assess", () => {
  const upi = RULE_BY_ID["upi-transfer"];
  const atm = RULE_BY_ID["atm"];
  it("on time when reversed by T+1 for UPI", () => {
    expect(assess(upi, d("2026-11-01"), d("2026-11-02"), d("2026-11-10"))).toEqual({
      status: "on-time",
      dueDay: d("2026-11-02"),
      daysLate: 0,
      owed: 0,
    });
    expect(assess(upi, d("2026-11-01"), d("2026-11-01"), d("2026-11-10")).status).toBe("on-time");
  });
  it("₹100 per day after the deadline", () => {
    expect(assess(upi, d("2026-11-01"), d("2026-11-05"), d("2026-11-10"))).toMatchObject({
      status: "late",
      daysLate: 3,
      owed: 300,
    });
    expect(assess(atm, d("2026-10-25"), d("2026-11-04"), d("2026-11-04"))).toMatchObject({
      status: "late",
      daysLate: 5,
      owed: 500,
    });
  });
  it("crosses month and year ends correctly", () => {
    expect(assess(atm, d("2026-12-29"), d("2027-01-06"), d("2027-01-10"))).toMatchObject({
      dueDay: d("2027-01-03"),
      daysLate: 3,
      owed: 300,
    });
  });
  it("counts up to today when the money has not come back", () => {
    expect(assess(upi, d("2026-11-01"), null, d("2026-11-02"))).toMatchObject({ status: "waiting", owed: 0 });
    expect(assess(upi, d("2026-11-01"), null, d("2026-11-09"))).toMatchObject({
      status: "overdue",
      daysLate: 7,
      owed: 700,
    });
  });
  it("rejects impossible dates", () => {
    expect(() => assess(upi, d("2026-12-01"), null, d("2026-11-01"))).toThrow(InputError);
    expect(() => assess(upi, d("2026-11-05"), d("2026-11-01"), d("2026-11-10"))).toThrow(
      /before the transaction/,
    );
    expect(() => assess(upi, d("2026-11-01"), d("2026-11-20"), d("2026-11-10"))).toThrow(/future/);
  });
  it("formats rupees the Indian way", () => {
    expect(rupees(150000)).toBe("₹1,50,000");
    expect(rupees(300)).toBe("₹300");
  });
});

describe("letter", () => {
  const upi = RULE_BY_ID["upi-transfer"];
  it("asks for compensation after a late reversal", () => {
    const txn = d("2026-11-01"),
      rev = d("2026-11-05");
    const outcome = assess(upi, txn, rev, d("2026-11-10"));
    const input = {
      rule: upi,
      outcome,
      txnDay: txn,
      reversalDay: rev,
      amount: "2500",
      bank: "Example Bank",
      reference: "412345678901",
      accountLast4: "1234",
      name: "Asha",
    };
    const body = letterBody(input);
    expect(letterSubject(input)).toBe(
      "Compensation for delayed reversal: UPI transaction of 1 Nov 2026, ref 412345678901",
    );
    expect(body).toContain("Dear Grievance Redressal Officer, Example Bank,");
    expect(body).toContain("a UPI transaction of ₹2500 from my account ending 1234 failed");
    expect(body).toContain("should have been reversed by 2 Nov 2026 (T + 1 day)");
    expect(body).toContain("credit ₹300 (3 × ₹100)");
    expect(body).toContain("DPSS.CO.PD No.629/02.01.014/2019-20");
    expect(body.trim().endsWith("Asha")).toBe(true);
  });
  it("asks for reversal and growing compensation when nothing came back", () => {
    const txn = d("2026-11-01");
    const outcome = assess(upi, txn, null, d("2026-11-04"));
    const body = letterBody({ rule: upi, outcome, txnDay: txn, reversalDay: null });
    expect(body).toContain("has not been returned");
    expect(body).toContain("compensation of ₹200 has accrued");
    expect(body).toContain("[Bank name]");
    expect(mailtoHref({ rule: upi, outcome, txnDay: txn, reversalDay: null })).toMatch(
      /^mailto:\?subject=Failed%20transaction/,
    );
  });
});
