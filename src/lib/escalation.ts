/**
 * Escalating to the RBI Ombudsman under the Reserve Bank - Integrated Ombudsman Scheme, 2026
 * (in force from 1 July 2026; it replaced the 2021 scheme).
 *
 * From RBI's FAQ on the scheme: the customer must first complain to the bank. They can go to the
 * Ombudsman if the bank hasn't replied within 30 days of receiving the complaint, or if they are
 * not satisfied with its reply. The complaint must reach the Ombudsman within 90 days of the end
 * of those 30 days or of the bank's last reply, whichever is later.
 */
import { formatDay, type Day } from "./dates";
import { days, rupees } from "./format";
import {
  amountText,
  bankName,
  OMBUDSMAN_SCHEME,
  signature,
  transactionFacts,
  type Case,
  type Details,
} from "./letter";
import { CIRCULAR, COMPENSATION_PER_DAY, InputError } from "./rules";

export const BANK_REPLY_DAYS = 30;
export const FILING_WINDOW_DAYS = 90;

export const OMBUDSMAN = {
  portal: "https://cms.rbi.org.in",
  email: "crpc@rbi.org.in",
  phone: "14448",
  faq: "https://www.rbi.org.in/commonman/english/scripts/FAQs.aspx?Id=3407",
} as const;

export interface BankComplaint {
  /** The day the bank received the complaint. */
  complainedDay: Day;
  /** The bank's complaint or acknowledgement number. */
  bankReference: string;
  /** The day of the bank's last reply, or null if it hasn't replied. */
  repliedDay: Day | null;
}

export interface EscalationPlan {
  /** The end of the bank's 30 days. */
  replyDueDay: Day;
  /** The first day the Ombudsman will accept the complaint. */
  canFileFrom: Day;
  /** The last day to file with the Ombudsman. */
  fileBy: Day;
  state: "too-early" | "open" | "closed";
}

export function planEscalation(txnDay: Day, complaint: BankComplaint, today: Day): EscalationPlan {
  const { complainedDay, repliedDay } = complaint;
  if (complainedDay < txnDay)
    throw new InputError("The complaint to the bank can't be before the transaction.");
  if (complainedDay > today) throw new InputError("The date of your complaint to the bank is in the future.");
  if (repliedDay !== null) {
    if (repliedDay < complainedDay) throw new InputError("The bank's reply can't be before your complaint.");
    if (repliedDay > today) throw new InputError("The date of the bank's reply is in the future.");
  }

  const replyDueDay = complainedDay + BANK_REPLY_DAYS;
  // A reply you're not satisfied with opens the window at once; silence opens it when the 30 days are up.
  const canFileFrom = Math.min(repliedDay ?? Infinity, replyDueDay + 1);
  const fileBy = Math.max(replyDueDay, repliedDay ?? -Infinity) + FILING_WINDOW_DAYS;
  const state = today < canFileFrom ? "too-early" : today <= fileBy ? "open" : "closed";
  return { replyDueDay, canFileFrom, fileBy, state };
}

/** Text for the RBI Ombudsman complaint form (or an email to the CRPC). */
export function ombudsmanComplaint(c: Case, details: Details, complaint: BankComplaint): string {
  const { rule, outcome } = c;
  const credit = rule.direction === "credit";
  const perDay = rupees(COMPENSATION_PER_DAY);
  const bankReference = complaint.bankReference.trim();
  const due = formatDay(outcome.dueDay);
  const owedSoFar = `${rupees(outcome.owed)} as of ${formatDay(c.today)}`;

  const status =
    c.settledDay !== null
      ? `It was ${credit ? "credited" : "reversed"} on ${formatDay(c.settledDay)}, ${days(outcome.daysLate)} late, and no compensation has been paid.`
      : `As of ${formatDay(c.today)} it has not been ${credit ? "credited" : "reversed"}, ${days(outcome.daysLate)} after the deadline.`;
  const reply =
    complaint.repliedDay === null
      ? "I have not received a reply."
      : `The bank replied on ${formatDay(complaint.repliedDay)}, but the complaint was not resolved.`;
  const relief =
    c.settledDay !== null
      ? `Direct the bank to credit compensation of ${rupees(outcome.owed)} (${days(outcome.daysLate)} × ${perDay}), as the circular requires.`
      : credit
        ? `Direct the bank to credit the amount to my account and to pay compensation of ${perDay} per day of delay from ${formatDay(outcome.dueDay + 1)} until it is credited (${owedSoFar}).`
        : `Direct the bank to return ${amountText(details) ?? "the amount"} to my account and to pay compensation of ${perDay} per day of delay from ${formatDay(outcome.dueDay + 1)} until the date of reversal (${owedSoFar}).`;

  return [
    `Complaint against ${bankName(details)} under the ${OMBUDSMAN_SCHEME}`,
    "",
    "Transaction details",
    ...transactionFacts(c, details),
    "",
    "Facts of the complaint",
    `1. Under RBI circular ${CIRCULAR.number} dated ${CIRCULAR.date} (annex item ${rule.annex}), the bank had to ${credit ? "credit the amount" : "reverse the transaction"} by ${due} (T + ${days(rule.tatDays)}) and pay ${perDay} per day of delay after that, without waiting for a complaint.`,
    `2. ${status}`,
    `3. I complained to the bank on ${formatDay(complaint.complainedDay)}${bankReference ? ` (complaint number ${bankReference})` : ""}. ${reply}`,
    "",
    "Relief sought",
    relief,
    "",
    signature(details),
  ].join("\n");
}
