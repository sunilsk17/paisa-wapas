import { describe, expect, it } from "vitest";
import { parseDay } from "./dates";
import {
  amountText,
  bankLetter,
  bankSubject,
  EMPTY_DETAILS,
  mailtoLink,
  type Case,
  type Details,
} from "./letter";
import { assess, findRule } from "./rules";

const day = (iso: string) => parseDay(iso)!;

function makeCase(ruleId: string, txn: string, settled: string | null, today: string): Case {
  const rule = findRule(ruleId);
  const txnDay = day(txn);
  const settledDay = settled ? day(settled) : null;
  return {
    rule,
    outcome: assess(rule, txnDay, settledDay, day(today)),
    txnDay,
    settledDay,
    today: day(today),
  };
}

const asha: Details = {
  bank: "Example Bank",
  amount: "2500",
  reference: "412345678901",
  account: "1234",
  name: "Asha Rao",
};

describe("letter to the bank", () => {
  it("asks for compensation after a late reversal", () => {
    const c = makeCase("upi-transfer", "2026-11-01", "2026-11-05", "2026-11-10");
    expect(bankSubject(c, asha)).toBe(
      "Compensation for delayed reversal: UPI transfer of 1 Nov 2026, ref 412345678901",
    );
    expect(bankLetter(c, asha)).toBe(
      [
        "To: The Grievance Redressal Officer, Example Bank",
        "",
        "Dear Sir or Madam,",
        "",
        "I am writing about a failed transaction on my account. The details are:",
        "",
        "- Transaction: UPI transfer",
        "- Date: 1 Nov 2026",
        "- Amount: ₹2,500",
        "- Account: ending 1234",
        "- Reference (UTR/RRN): 412345678901",
        "- What happened: My account was debited, but the beneficiary's account was not credited.",
        "- Money returned on: 5 Nov 2026",
        "",
        "Under RBI's circular on turn around time and customer compensation for failed transactions (RBI/2019-20/67, DPSS.CO.PD No.629/02.01.014/2019-20, dated 20 September 2019, annex item 4(a)), this had to be reversed by 2 Nov 2026 (T + 1 day). The circular requires compensation of ₹100 for each day of delay after that, credited to the customer suo motu, without waiting for a complaint.",
        "",
        "It was reversed on 5 Nov 2026, 3 days late, and I have not received the compensation. Please credit ₹300 (3 days × ₹100) to my account.",
        "",
        "Please acknowledge this complaint with a reference number and resolve it within 30 days. If it is not resolved, I will take it to the RBI Ombudsman under the Reserve Bank - Integrated Ombudsman Scheme, 2026.",
        "",
        "Yours faithfully,",
        "Asha Rao",
      ].join("\n"),
    );
  });

  it("asks for the money back and growing compensation when nothing has come back", () => {
    const c = makeCase("atm", "2026-11-01", null, "2026-11-10");
    const letter = bankLetter(c, EMPTY_DETAILS);
    expect(bankSubject(c, EMPTY_DETAILS)).toBe(
      "Failed transaction not reversed: ATM cash withdrawal of 1 Nov 2026",
    );
    expect(letter).toContain("To: The Grievance Redressal Officer, [Bank name]");
    expect(letter).toContain("- Money returned on: not yet, as of 10 Nov 2026");
    expect(letter).toContain("this had to be reversed by 6 Nov 2026 (T + 5 days)");
    expect(letter).toContain(
      "As of 10 Nov 2026, the money has not been returned, 4 days after the deadline.",
    );
    expect(letter).toContain("Compensation of ₹400 has accrued so far, and it grows by ₹100 every day.");
    expect(letter).toContain("1. Return the amount to my account immediately.");
    expect(letter).not.toContain("- Amount:");
    expect(letter.endsWith("Yours faithfully,\n[Your name]")).toBe(true);
  });

  it("names the amount when it is known", () => {
    const c = makeCase("atm", "2026-11-01", null, "2026-11-10");
    expect(bankLetter(c, { ...EMPTY_DETAILS, amount: "₹10,000" })).toContain(
      "1. Return ₹10,000 to my account",
    );
  });

  it("talks about credits, not reversals, for money on its way to you", () => {
    const late = makeCase("nach-credit", "2026-11-01", "2026-11-04", "2026-11-10");
    expect(bankSubject(late, EMPTY_DETAILS)).toBe(
      "Compensation for delayed credit: NACH credit of 1 Nov 2026",
    );
    expect(bankLetter(late, EMPTY_DETAILS)).toContain(
      "I am writing about a payment to my account that was not credited on time.",
    );
    expect(bankLetter(late, EMPTY_DETAILS)).toContain("- Credited on: 4 Nov 2026");
    expect(bankLetter(late, EMPTY_DETAILS)).toContain("this had to be credited to my account by 2 Nov 2026");
    expect(bankLetter(late, EMPTY_DETAILS)).toContain("Please credit ₹200 (2 days × ₹100)");

    const missing = makeCase("apbs", "2026-11-01", null, "2026-11-10");
    expect(bankSubject(missing, EMPTY_DETAILS)).toBe("Amount not credited: APBS credit of 1 Nov 2026");
    expect(bankLetter(missing, EMPTY_DETAILS)).toContain(
      "the amount has not been credited, 8 days after the deadline",
    );
  });

  it("writes a correct letter for every rule", () => {
    for (const ruleId of [
      "upi-merchant",
      "imps",
      "card-pos",
      "card-online",
      "card-to-card",
      "aeps-merchant",
      "aeps-transfer",
      "nach-revoked",
      "wallet-on-us",
    ]) {
      const c = makeCase(ruleId, "2026-11-01", null, "2026-11-20");
      const letter = bankLetter(c, asha);
      expect(letter, ruleId).toContain(`- What happened: ${c.rule.problem}`);
      expect(letter, ruleId).toContain(`annex item ${c.rule.annex}`);
      expect(letter, ruleId).not.toMatch(/undefined|null|NaN|\[object/);
    }
  });
});

describe("helpers", () => {
  it("formats amounts that parse and keeps anything else as typed", () => {
    expect(amountText({ ...EMPTY_DETAILS, amount: "1500.5" })).toBe("₹1,500.50");
    expect(amountText({ ...EMPTY_DETAILS, amount: " about 2k " })).toBe("about 2k");
    expect(amountText({ ...EMPTY_DETAILS, amount: "  " })).toBeNull();
  });

  it("builds a mailto link with the subject and body encoded", () => {
    expect(mailtoLink("Ref 1 & 2", "Line 1\nLine 2")).toBe(
      "mailto:?subject=Ref%201%20%26%202&body=Line%201%0ALine%202",
    );
  });
});
