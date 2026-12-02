/**
 * RBI framework for failed transactions:
 * "Harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions
 * using authorised Payment Systems", RBI/2019-20/67, DPSS.CO.PD No.629/02.01.014/2019-20,
 * dated 20 September 2019 (in force from 15 October 2019).
 *
 * T is the day of the transaction and is a calendar date. The money must be back by T + days;
 * for every day of delay after that, the bank owes ₹100, credited without a complaint (suo motu).
 */

export const CIRCULAR = {
  title:
    "Harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions using authorised Payment Systems",
  ref: "RBI/2019-20/67 · DPSS.CO.PD No.629/02.01.014/2019-20",
  date: "20 September 2019",
  url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693",
} as const;

export const PER_DAY = 100;

export interface Rule {
  id: string;
  system: string;
  /** What the person saw, in plain words. */
  label: string;
  /** The circular's own description of the incident. */
  incident: string;
  /** Money must be back within T + this many calendar days. */
  tatDays: number;
  /** Who has to reverse it, as the circular puts it. */
  action: string;
}

export const RULES: Rule[] = [
  {
    id: "upi-transfer",
    system: "UPI",
    label: "UPI payment to a person: money debited, but they did not get it",
    incident: "Account debited but the beneficiary account is not credited (transfer of funds).",
    tatDays: 1,
    action:
      "If unable to credit the beneficiary account, auto reversal by the beneficiary bank latest on T + 1 day.",
  },
  {
    id: "upi-merchant",
    system: "UPI",
    label: "UPI payment to a shop or app: money debited, payment shows failed",
    incident:
      "Account debited but transaction confirmation not received at merchant location (payment to merchant).",
    tatDays: 5,
    action: "Auto-reversal within T + 5 days.",
  },
  {
    id: "atm",
    system: "ATM",
    label: "ATM (or micro-ATM): money debited, but no cash came out",
    incident: "Customer's account debited but cash not dispensed.",
    tatDays: 5,
    action: "Pro-active reversal of the failed transaction within a maximum of T + 5 days.",
  },
  {
    id: "imps",
    system: "IMPS",
    label: "IMPS transfer: money debited, but the other account was not credited",
    incident: "Account debited but the beneficiary account is not credited.",
    tatDays: 1,
    action:
      "If unable to credit the beneficiary account, auto reversal by the beneficiary bank latest on T + 1 day.",
  },
  {
    id: "card-pos",
    system: "Card",
    label: "Card swipe or tap in a shop: money debited, but no charge slip",
    incident:
      "Point of Sale (card present), including cash at PoS: account debited but confirmation not received at merchant location.",
    tatDays: 5,
    action: "Auto-reversal within T + 5 days.",
  },
  {
    id: "card-online",
    system: "Card",
    label: "Card payment online: money debited, but the order or payment failed",
    incident:
      "Card not present (e-commerce): account debited but confirmation not received at merchant's system.",
    tatDays: 5,
    action: "Auto-reversal within T + 5 days.",
  },
  {
    id: "card-to-card",
    system: "Card",
    label: "Card-to-card transfer: debited, but the other card was not credited",
    incident: "Card account debited but the beneficiary card account not credited.",
    tatDays: 1,
    action:
      "Transaction to be reversed latest within T + 1 day, if credit is not effected to the beneficiary account.",
  },
  {
    id: "nach-revoked",
    system: "NACH / auto-debit",
    label: "Auto-debit (NACH mandate) taken after I cancelled the mandate",
    incident: "Account debited despite revocation of debit mandate with the bank by the customer.",
    tatDays: 1,
    action: "Customer's bank is responsible for the debit; resolution within T + 1 day.",
  },
  {
    id: "nach-credit",
    system: "NACH",
    label: "NACH credit (salary, dividend, subsidy) delayed or not received",
    incident: "Delay in crediting beneficiary's account or reversal of amount.",
    tatDays: 1,
    action: "Beneficiary bank to reverse the uncredited transaction within T + 1 day.",
  },
  {
    id: "apbs",
    system: "APBS",
    label: "Aadhaar-linked government benefit (APBS) credit delayed",
    incident: "Delay in crediting beneficiary's account.",
    tatDays: 1,
    action: "Beneficiary bank to reverse the transaction within T + 1 day.",
  },
  {
    id: "aeps-merchant",
    system: "AePS",
    label: "Aadhaar Pay / AePS at a shop: debited, but the shop did not get it",
    incident: "Account debited but transaction confirmation not received at merchant location.",
    tatDays: 5,
    action: "Acquirer to initiate credit adjustment within T + 5 days.",
  },
  {
    id: "wallet-on-us",
    system: "Wallet / prepaid card",
    label: "Wallet or prepaid card (same provider): debited, but not credited or the shop did not get it",
    incident:
      "On-us transaction: beneficiary's PPI not credited, or PPI debited but transaction confirmation not received at merchant location.",
    tatDays: 1,
    action: "Reversal effected in the remitter's account within T + 1 day.",
  },
];

export const RULE_BY_ID: Record<string, Rule> = Object.fromEntries(RULES.map((r) => [r.id, r]));

// ---------------------------------------------------------------- dates (calendar days, no time zones)

const DAY = 86_400_000;

/** "2026-11-04" -> day number. Returns null for invalid input. */
export function toDay(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return t / DAY;
}

export function fromDay(day: number): string {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

/** "4 Nov 2026" */
export function prettyDay(day: number): string {
  const d = new Date(day * DAY);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Today's calendar date in the user's time zone, as a day number. */
export function localToday(now = new Date()): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
}

// ---------------------------------------------------------------- the calculation

export type Status =
  | "on-time" //        money came back within the deadline
  | "late" //           came back after the deadline: compensation owed
  | "waiting" //        not back yet, deadline not passed
  | "overdue"; //       not back yet and deadline passed: compensation growing daily

export interface Outcome {
  status: Status;
  dueDay: number;
  /** Calendar days after the deadline (0 if none). */
  daysLate: number;
  /** ₹ owed so far. */
  owed: number;
}

export class InputError extends Error {}

/**
 * @param txnDay      day the transaction failed (T)
 * @param reversalDay day the money came back (R), or null if it has not
 * @param today       today's date, used when the money has not come back
 */
export function assess(rule: Rule, txnDay: number, reversalDay: number | null, today: number): Outcome {
  if (txnDay > today) throw new InputError("The transaction date is in the future.");
  if (reversalDay !== null && reversalDay < txnDay)
    throw new InputError("The money cannot come back before the transaction date.");
  if (reversalDay !== null && reversalDay > today)
    throw new InputError("The date the money came back is in the future.");
  const dueDay = txnDay + rule.tatDays;
  const end = reversalDay ?? today;
  const daysLate = Math.max(0, end - dueDay);
  const owed = daysLate * PER_DAY;
  let status: Status;
  if (reversalDay !== null) status = daysLate > 0 ? "late" : "on-time";
  else status = daysLate > 0 ? "overdue" : "waiting";
  return { status, dueDay, daysLate, owed };
}

export function rupees(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}
