import { describe, expect, it } from "vitest";
import { parseDay } from "./dates";
import { ombudsmanComplaint, planEscalation } from "./escalation";
import { EMPTY_DETAILS, type Case } from "./letter";
import { assess, findRule, InputError } from "./rules";

const day = (iso: string) => parseDay(iso)!;

describe("planEscalation", () => {
  const txn = day("2026-11-01");

  it("waits 30 days for the bank, then allows 90 days to file", () => {
    const complaint = { complainedDay: day("2026-11-10"), bankReference: "", repliedDay: null };
    const plan = planEscalation(txn, complaint, day("2026-11-20"));
    expect(plan).toEqual({
      replyDueDay: day("2026-12-10"),
      canFileFrom: day("2026-12-11"),
      fileBy: day("2027-03-10"),
      state: "too-early",
    });
    expect(planEscalation(txn, complaint, day("2026-12-11")).state).toBe("open");
    expect(planEscalation(txn, complaint, day("2027-03-10")).state).toBe("open");
    expect(planEscalation(txn, complaint, day("2027-03-11")).state).toBe("closed");
  });

  it("opens the window as soon as the bank replies", () => {
    const plan = planEscalation(
      txn,
      { complainedDay: day("2026-11-10"), bankReference: "", repliedDay: day("2026-11-18") },
      day("2026-11-18"),
    );
    expect(plan.canFileFrom).toBe(day("2026-11-18"));
    expect(plan.state).toBe("open");
    // Still 90 days from the end of the bank's 30 days, which comes later than the reply.
    expect(plan.fileBy).toBe(day("2027-03-10"));
  });

  it("counts 90 days from a reply that comes after the 30 days", () => {
    const plan = planEscalation(
      txn,
      { complainedDay: day("2026-11-10"), bankReference: "", repliedDay: day("2027-01-05") },
      day("2027-01-05"),
    );
    expect(plan.canFileFrom).toBe(day("2026-12-11"));
    expect(plan.fileBy).toBe(day("2027-04-05"));
  });

  it("explains impossible dates", () => {
    const at = (complained: string, replied: string | null, today = "2026-11-30") =>
      planEscalation(
        txn,
        { complainedDay: day(complained), bankReference: "", repliedDay: replied ? day(replied) : null },
        day(today),
      );
    expect(() => at("2026-10-30", null)).toThrow("can't be before the transaction");
    expect(() => at("2026-12-01", null)).toThrow(InputError);
    expect(() => at("2026-11-10", "2026-11-09")).toThrow("can't be before your complaint");
    expect(() => at("2026-11-10", "2026-12-05")).toThrow("reply is in the future");
  });
});

describe("ombudsmanComplaint", () => {
  const rule = findRule("upi-transfer");
  const txnDay = day("2026-11-01");

  it("sets out the facts and asks for the compensation", () => {
    const today = day("2026-12-20");
    const c: Case = {
      rule,
      outcome: assess(rule, txnDay, day("2026-11-05"), today),
      txnDay,
      settledDay: day("2026-11-05"),
      today,
    };
    const text = ombudsmanComplaint(
      c,
      { ...EMPTY_DETAILS, bank: "Example Bank", name: "Asha Rao" },
      { complainedDay: day("2026-11-10"), bankReference: "CMP-77812", repliedDay: day("2026-11-25") },
    );
    expect(text).toBe(
      [
        "Complaint against Example Bank under the Reserve Bank - Integrated Ombudsman Scheme, 2026",
        "",
        "Transaction details",
        "- Transaction: UPI transfer",
        "- Date: 1 Nov 2026",
        "- What happened: My account was debited, but the beneficiary's account was not credited.",
        "- Money returned on: 5 Nov 2026",
        "",
        "Facts of the complaint",
        "1. Under RBI circular DPSS.CO.PD No.629/02.01.014/2019-20 dated 20 September 2019 (annex item 4(a)), the bank had to reverse the transaction by 2 Nov 2026 (T + 1 day) and pay ₹100 per day of delay after that, without waiting for a complaint.",
        "2. It was reversed on 5 Nov 2026, 3 days late, and no compensation has been paid.",
        "3. I complained to the bank on 10 Nov 2026 (complaint number CMP-77812). The bank replied on 25 Nov 2026, but the complaint was not resolved.",
        "",
        "Relief sought",
        "Direct the bank to credit compensation of ₹300 (3 days × ₹100), as the circular requires.",
        "",
        "Asha Rao",
      ].join("\n"),
    );
  });

  it("asks for the money back when it is still missing", () => {
    const today = day("2026-12-20");
    const c: Case = { rule, outcome: assess(rule, txnDay, null, today), txnDay, settledDay: null, today };
    const text = ombudsmanComplaint(
      c,
      { ...EMPTY_DETAILS, amount: "2500" },
      { complainedDay: day("2026-11-10"), bankReference: "", repliedDay: null },
    );
    expect(text).toContain("2. As of 20 Dec 2026 it has not been reversed, 48 days after the deadline.");
    expect(text).toContain("3. I complained to the bank on 10 Nov 2026. I have not received a reply.");
    expect(text).toContain(
      "Direct the bank to return ₹2,500 to my account and to pay compensation of ₹100 per day of delay from 3 Nov 2026 until the date of reversal (₹4,800 as of 20 Dec 2026).",
    );
    expect(text.startsWith("Complaint against [Bank name]")).toBe(true);
  });
});
