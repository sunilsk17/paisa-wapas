/**
 * The rules come from RBI's circular "Harmonisation of Turn Around Time (TAT) and customer
 * compensation for failed transactions using authorised Payment Systems" (RBI/2019-20/67,
 * DPSS.CO.PD No.629/02.01.014/2019-20, 20 September 2019, in force from 15 October 2019).
 *
 * Every rule below is one row of the circular's annex, and `incident` and `action` keep the
 * circular's own wording. Check docs/rules.md before changing anything here.
 */
import type { Day } from "./dates";

export const CIRCULAR = {
  title:
    "Harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions using authorised Payment Systems",
  ref: "RBI/2019-20/67, DPSS.CO.PD No.629/02.01.014/2019-20",
  number: "DPSS.CO.PD No.629/02.01.014/2019-20",
  date: "20 September 2019",
  url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693",
} as const;

/** Compensation for each day of delay beyond the deadline, in rupees. */
export const COMPENSATION_PER_DAY = 100;

/**
 * "debit": money left the customer's account and has to come back (most failures).
 * "credit": money was on its way to the customer and has to arrive (NACH and APBS credits).
 */
export type Direction = "debit" | "credit";

export interface Rule {
  id: string;
  /** The payment system, used to group the options. */
  system: string;
  /** Row of the circular's annex, such as "4(a)". */
  annex: string;
  /** What the person saw, in plain words. */
  label: string;
  /** Short name used in letters: "UPI transfer". */
  name: string;
  direction: Direction;
  /** What went wrong, in the first person, for letters. */
  problem: string;
  /** The circular's description of the incident. */
  incident: string;
  /** The circular's timeline for the reversal or credit. */
  action: string;
  /** The money must be back (or credited) by T + this many calendar days. */
  tatDays: 1 | 5;
}

export const RULES: readonly Rule[] = [
  {
    id: "upi-transfer",
    system: "UPI",
    annex: "4(a)",
    label: "UPI payment to a person: money debited, but they did not get it",
    name: "UPI transfer",
    direction: "debit",
    problem: "My account was debited, but the beneficiary's account was not credited.",
    incident: "Account debited but the beneficiary account is not credited (transfer of funds).",
    action:
      "If unable to credit the beneficiary account, auto reversal (R) by the Beneficiary bank latest on T + 1 day.",
    tatDays: 1,
  },
  {
    id: "upi-merchant",
    system: "UPI",
    annex: "4(b)",
    label: "UPI payment to a shop or app: money debited, but the payment failed",
    name: "UPI payment to a merchant",
    direction: "debit",
    problem: "My account was debited, but the merchant did not receive confirmation of the payment.",
    incident:
      "Account debited but transaction confirmation not received at merchant location (payment to merchant).",
    action: "Auto-reversal within T + 5 days.",
    tatDays: 5,
  },
  {
    id: "atm",
    system: "ATM",
    annex: "1(a)",
    label: "ATM or micro-ATM: money debited, but no cash came out",
    name: "ATM cash withdrawal",
    direction: "debit",
    problem: "My account was debited, but the ATM did not dispense the cash.",
    incident: "Customer's account debited but cash not dispensed.",
    action: "Pro-active reversal (R) of failed transaction within a maximum of T + 5 days.",
    tatDays: 5,
  },
  {
    id: "imps",
    system: "IMPS",
    annex: "3(a)",
    label: "IMPS transfer: money debited, but the other account was not credited",
    name: "IMPS transfer",
    direction: "debit",
    problem: "My account was debited, but the beneficiary's account was not credited.",
    incident: "Account debited but the beneficiary account is not credited.",
    action:
      "If unable to credit to beneficiary account, auto reversal (R) by the Beneficiary bank latest on T + 1 day.",
    tatDays: 1,
  },
  {
    id: "card-pos",
    system: "Card",
    annex: "2(b)",
    label: "Card swiped or tapped in a shop: money debited, but no charge slip",
    name: "card payment at a shop",
    direction: "debit",
    problem:
      "My account was debited, but the merchant did not receive confirmation and no charge slip was generated.",
    incident:
      "Point of Sale (PoS) (Card Present) including Cash at PoS: account debited but confirmation not received at merchant location, i.e., charge-slip not generated.",
    action: "Auto-reversal within T + 5 days.",
    tatDays: 5,
  },
  {
    id: "card-online",
    system: "Card",
    annex: "2(c)",
    label: "Card payment online: money debited, but the order or payment failed",
    name: "online card payment",
    direction: "debit",
    problem: "My account was debited, but the merchant's system did not receive confirmation of the payment.",
    incident:
      "Card Not Present (CNP) (e-commerce): account debited but confirmation not received at merchant's system.",
    action: "Auto-reversal within T + 5 days.",
    tatDays: 5,
  },
  {
    id: "card-to-card",
    system: "Card",
    annex: "2(a)",
    label: "Card-to-card transfer: money debited, but the other card was not credited",
    name: "card-to-card transfer",
    direction: "debit",
    problem: "My card account was debited, but the beneficiary's card account was not credited.",
    incident: "Card to card transfer: card account debited but the beneficiary card account not credited.",
    action:
      "Transaction to be reversed (R) latest within T + 1 day, if credit is not effected to the beneficiary account.",
    tatDays: 1,
  },
  {
    id: "aeps-merchant",
    system: "AePS",
    annex: "5(a)",
    label: "Aadhaar Pay or AePS payment at a shop: money debited, but the shop did not get it",
    name: "AePS payment to a merchant",
    direction: "debit",
    problem: "My account was debited, but the merchant did not receive confirmation of the payment.",
    incident: "Account debited but transaction confirmation not received at merchant location.",
    action: "Acquirer to initiate “Credit Adjustment” within T + 5 days.",
    tatDays: 5,
  },
  {
    id: "aeps-transfer",
    system: "AePS",
    annex: "5(b)",
    label: "AePS transfer at a bank agent: money debited, but the other account was not credited",
    name: "AePS transfer",
    direction: "debit",
    problem: "My account was debited, but the beneficiary's account was not credited.",
    incident: "Account debited but beneficiary account not credited.",
    action: "Acquirer to initiate “Credit Adjustment” within T + 5 days.",
    tatDays: 5,
  },
  {
    id: "apbs",
    system: "APBS",
    annex: "6(a)",
    label: "Government benefit or subsidy paid through Aadhaar (APBS) not credited on time",
    name: "APBS credit",
    direction: "credit",
    problem:
      "A payment due to my account through the Aadhaar Payment Bridge System was not credited on time.",
    incident: "Delay in crediting beneficiary's account.",
    action: "Beneficiary bank to reverse the transaction within T + 1 day.",
    tatDays: 1,
  },
  {
    id: "nach-credit",
    system: "NACH",
    annex: "7(a)",
    label: "Salary, pension, dividend or other NACH credit not received on time",
    name: "NACH credit",
    direction: "credit",
    problem: "A NACH credit due to my account was not credited on time.",
    incident: "Delay in crediting beneficiary's account or reversal of amount.",
    action: "Beneficiary bank to reverse the uncredited transaction within T + 1 day.",
    tatDays: 1,
  },
  {
    id: "nach-revoked",
    system: "NACH",
    annex: "7(b)",
    label: "Auto-debit (NACH mandate) taken after I cancelled the mandate",
    name: "NACH auto-debit",
    direction: "debit",
    problem: "My account was debited under a NACH mandate that I had already revoked with the bank.",
    incident: "Account debited despite revocation of debit mandate with the bank by the customer.",
    action:
      "Customer's bank will be responsible for such debit. Resolution to be completed within T + 1 day.",
    tatDays: 1,
  },
  {
    id: "wallet-on-us",
    system: "Wallet or prepaid card",
    annex: "8(b)",
    label: "Wallet or prepaid card, same provider: money debited, but not received",
    name: "wallet or prepaid card payment",
    direction: "debit",
    problem:
      "My wallet or prepaid card was debited, but the beneficiary's wallet was not credited or the merchant did not receive confirmation.",
    incident:
      "On-Us transaction: beneficiary's PPI not credited, or PPI debited but transaction confirmation not received at merchant location.",
    action: "Reversal effected in Remitter's account within T + 1 day.",
    tatDays: 1,
  },
];

export const DEFAULT_RULE_ID = "upi-transfer";

export function findRule(id: string): Rule {
  const rule = RULES.find((r) => r.id === id);
  if (!rule) throw new Error(`Unknown rule: ${id}`);
  return rule;
}

export type Status =
  | "on-time" // the money came back (or arrived) by the deadline
  | "late" // it came back after the deadline: compensation is owed
  | "waiting" // not back yet, and the deadline hasn't passed
  | "overdue"; // not back yet and the deadline has passed: compensation grows every day

export interface Outcome {
  status: Status;
  /** The last day the money could come back without compensation (T + tatDays). */
  dueDay: Day;
  /** Calendar days after the deadline, up to the day the money came back or today. */
  daysLate: number;
  /** Compensation owed so far, in rupees. */
  owed: number;
}

/** Bad dates entered by the user. The message is shown as it is. */
export class InputError extends Error {}

/**
 * Works out the deadline and the compensation owed.
 *
 * @param txnDay      T, the day of the transaction
 * @param settledDay  R, the day the money came back (or was credited), or null if it hasn't
 * @param today       used instead of R while the money is still missing
 */
export function assess(rule: Rule, txnDay: Day, settledDay: Day | null, today: Day): Outcome {
  if (txnDay > today) throw new InputError("The transaction date is in the future.");
  if (settledDay !== null) {
    const credit = rule.direction === "credit";
    if (settledDay < txnDay) {
      throw new InputError(
        `The money cannot ${credit ? "be credited" : "come back"} before the transaction date.`,
      );
    }
    if (settledDay > today) {
      throw new InputError(`The date the money ${credit ? "was credited" : "came back"} is in the future.`);
    }
  }

  const dueDay = txnDay + rule.tatDays;
  const daysLate = Math.max(0, (settledDay ?? today) - dueDay);
  const status: Status =
    settledDay === null ? (daysLate > 0 ? "overdue" : "waiting") : daysLate > 0 ? "late" : "on-time";
  return { status, dueDay, daysLate, owed: daysLate * COMPENSATION_PER_DAY };
}
