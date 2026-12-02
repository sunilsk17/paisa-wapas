import { CIRCULAR, PER_DAY, prettyDay, rupees, type Outcome, type Rule } from "./rules";

export interface LetterInput {
  rule: Rule;
  outcome: Outcome;
  txnDay: number;
  reversalDay: number | null;
  amount?: string;
  bank?: string;
  reference?: string;
  accountLast4?: string;
  name?: string;
}

const or = (v: string | undefined, fallback: string) => (v && v.trim() ? v.trim() : fallback);

export function letterSubject(i: LetterInput): string {
  const what =
    i.reversalDay === null ? "Failed transaction not reversed" : "Compensation for delayed reversal";
  return `${what}: ${i.rule.system} transaction of ${prettyDay(i.txnDay)}${i.reference ? `, ref ${i.reference.trim()}` : ""}`;
}

/** A complaint the person can send to their bank's grievance team as it is. */
export function letterBody(i: LetterInput): string {
  const { rule, outcome } = i;
  const lines: string[] = [];
  lines.push(`Dear Grievance Redressal Officer, ${or(i.bank, "[Bank name]")},`, "");
  const acct = i.accountLast4 ? ` from my account ending ${i.accountLast4.trim()}` : "";
  const amount = i.amount
    ? ` of ${i.amount.trim().startsWith("₹") ? i.amount.trim() : "₹" + i.amount.trim()}`
    : "";
  lines.push(
    `On ${prettyDay(i.txnDay)}, a ${rule.system} transaction${amount}${acct} failed: ${rule.incident.charAt(0).toLowerCase()}${rule.incident.slice(1)}` +
      (i.reference ? ` Transaction reference (UTR/RRN): ${i.reference.trim()}.` : ""),
    "",
  );
  if (i.reversalDay === null) {
    lines.push(
      `The amount has not been returned to my account as of today. Under RBI's framework (${CIRCULAR.ref}, dated ${CIRCULAR.date}), ` +
        `this should have been reversed by ${prettyDay(outcome.dueDay)} (T + ${rule.tatDays} ${rule.tatDays === 1 ? "day" : "days"}), ` +
        `and compensation of ${rupees(PER_DAY)} is payable for each day of delay after that.`,
      "",
      `As of today the delay is ${outcome.daysLate} ${outcome.daysLate === 1 ? "day" : "days"}, so compensation of ${rupees(outcome.owed)} has accrued and continues to grow by ${rupees(PER_DAY)} a day.`,
      "",
      "I request you to:",
      "1. Reverse the failed transaction to my account immediately.",
      `2. Credit the compensation of ${rupees(PER_DAY)} per day of delay up to the date of reversal, as the circular requires.`,
    );
  } else {
    lines.push(
      `The amount was returned on ${prettyDay(i.reversalDay)}. Under RBI's framework (${CIRCULAR.ref}, dated ${CIRCULAR.date}), ` +
        `it should have been reversed by ${prettyDay(outcome.dueDay)} (T + ${rule.tatDays} ${rule.tatDays === 1 ? "day" : "days"}). ` +
        `The reversal was ${outcome.daysLate} ${outcome.daysLate === 1 ? "day" : "days"} late.`,
      "",
      `The circular requires compensation of ${rupees(PER_DAY)} per day of delay to be credited to the customer's account suo motu, without waiting for a complaint. ` +
        `I have not received it. I request you to credit ${rupees(outcome.owed)} (${outcome.daysLate} × ${rupees(PER_DAY)}) to my account.`,
    );
  }
  lines.push(
    "",
    "Please reply within 30 days with the complaint reference number. If the matter is not resolved, I will approach the Reserve Bank - Integrated Ombudsman Scheme, 2021.",
    "",
    "Regards,",
    or(i.name, "[Your name]"),
  );
  return lines.join("\n");
}

export function mailtoHref(i: LetterInput): string {
  return `mailto:?subject=${encodeURIComponent(letterSubject(i))}&body=${encodeURIComponent(letterBody(i))}`;
}
