import { formatDay, type Day } from "./dates";
import { days, parseAmount, rupees } from "./format";
import { CIRCULAR, COMPENSATION_PER_DAY, type Outcome, type Rule } from "./rules";

export const OMBUDSMAN_SCHEME = "Reserve Bank - Integrated Ombudsman Scheme, 2026";

/** A failed transaction and what the circular says about it. */
export interface Case {
  rule: Rule;
  outcome: Outcome;
  txnDay: Day;
  /** The day the money came back (or was credited), or null if it hasn't. */
  settledDay: Day | null;
  today: Day;
}

/** Optional details for the letters. Blank fields are left out or replaced by a placeholder. */
export interface Details {
  bank: string;
  amount: string;
  reference: string;
  /** Last four digits of the account or card. */
  account: string;
  name: string;
}

export const EMPTY_DETAILS: Details = { bank: "", amount: "", reference: "", account: "", name: "" };

const PER_DAY = rupees(COMPENSATION_PER_DAY);

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "₹2,500" for amounts that parse, the text as typed for anything else, null when blank. */
export function amountText(details: Details): string | null {
  const typed = tidy(details.amount);
  if (!typed) return null;
  const amount = parseAmount(typed);
  return amount === null ? typed : rupees(amount);
}

export function bankName(details: Details): string {
  return tidy(details.bank) || "[Bank name]";
}

export function signature(details: Details): string {
  return tidy(details.name) || "[Your name]";
}

/** The transaction as a bulleted list, shared by both letters. */
export function transactionFacts(c: Case, details: Details): string[] {
  const amount = amountText(details);
  const account = tidy(details.account);
  const reference = tidy(details.reference);
  const settledLabel = c.rule.direction === "credit" ? "Credited on" : "Money returned on";
  const settled = c.settledDay === null ? `not yet, as of ${formatDay(c.today)}` : formatDay(c.settledDay);
  return [
    `- Transaction: ${capitalise(c.rule.name)}`,
    `- Date: ${formatDay(c.txnDay)}`,
    ...(amount ? [`- Amount: ${amount}`] : []),
    ...(account ? [`- Account: ending ${account}`] : []),
    ...(reference ? [`- Reference (UTR/RRN): ${reference}`] : []),
    `- What happened: ${c.rule.problem}`,
    `- ${settledLabel}: ${settled}`,
  ];
}

/** "this had to be reversed by 2 Nov 2026 (T + 1 day)" */
function deadline(c: Case): string {
  const verb = c.rule.direction === "credit" ? "credited to my account" : "reversed";
  return `this had to be ${verb} by ${formatDay(c.outcome.dueDay)} (T + ${days(c.rule.tatDays)})`;
}

export function bankSubject(c: Case, details: Details): string {
  const credit = c.rule.direction === "credit";
  const settled = c.settledDay !== null;
  const topic = settled
    ? `Compensation for delayed ${credit ? "credit" : "reversal"}`
    : credit
      ? "Amount not credited"
      : "Failed transaction not reversed";
  const reference = tidy(details.reference);
  return `${topic}: ${c.rule.name} of ${formatDay(c.txnDay)}${reference ? `, ref ${reference}` : ""}`;
}

/** A complaint to the bank's grievance team, ready to send as it is. */
export function bankLetter(c: Case, details: Details): string {
  const { rule, outcome } = c;
  const credit = rule.direction === "credit";
  const lines = [
    `To: The Grievance Redressal Officer, ${bankName(details)}`,
    "",
    "Dear Sir or Madam,",
    "",
    credit
      ? "I am writing about a payment to my account that was not credited on time. The details are:"
      : "I am writing about a failed transaction on my account. The details are:",
    "",
    ...transactionFacts(c, details),
    "",
    `Under RBI's circular on turn around time and customer compensation for failed transactions (${CIRCULAR.ref}, dated ${CIRCULAR.date}, annex item ${rule.annex}), ${deadline(c)}. The circular requires compensation of ${PER_DAY} for each day of delay after that, credited to the customer suo motu, without waiting for a complaint.`,
    "",
  ];

  if (c.settledDay !== null) {
    lines.push(
      `It was ${credit ? "credited" : "reversed"} on ${formatDay(c.settledDay)}, ${days(outcome.daysLate)} late, and I have not received the compensation. Please credit ${rupees(outcome.owed)} (${days(outcome.daysLate)} × ${PER_DAY}) to my account.`,
    );
  } else {
    const amount = amountText(details) ?? "the amount";
    lines.push(
      `As of ${formatDay(c.today)}, ${credit ? "the amount has not been credited" : "the money has not been returned"}, ${days(outcome.daysLate)} after the deadline. Compensation of ${rupees(outcome.owed)} has accrued so far, and it grows by ${PER_DAY} every day. Please:`,
      "",
      credit
        ? "1. Credit the amount to my account immediately, or tell me when it was returned to the sender."
        : `1. Return ${amount} to my account immediately.`,
      `2. Credit compensation of ${PER_DAY} for each day of delay until the ${credit ? "amount is credited" : "money is returned"}.`,
    );
  }

  lines.push(
    "",
    `Please acknowledge this complaint with a reference number and resolve it within 30 days. If it is not resolved, I will take it to the RBI Ombudsman under the ${OMBUDSMAN_SCHEME}.`,
    "",
    "Yours faithfully,",
    signature(details),
  );
  return lines.join("\n");
}

export function mailtoLink(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
