import type { Direction } from "./lib/rules";

/** Words that change depending on whether money left the account or was on its way in. */
export const WORDING: Record<
  Direction,
  {
    txnDate: string;
    question: string;
    yes: string;
    settledDate: string;
    start: string;
    end: string;
    onTime: string;
    late: string;
    overdue: string;
    untilSettled: string;
  }
> = {
  debit: {
    txnDate: "Date of the failed transaction",
    question: "Has the money come back?",
    yes: "Yes, it came back",
    settledDate: "Date it came back",
    start: "Failed",
    end: "Returned",
    onTime: "Returned on time",
    late: "Returned late",
    overdue: "Not returned, and past the deadline",
    untilSettled: "the money is back",
  },
  credit: {
    txnDate: "Date the payment was made",
    question: "Has the money been credited?",
    yes: "Yes, it was credited",
    settledDate: "Date it was credited",
    start: "Paid",
    end: "Credited",
    onTime: "Credited on time",
    late: "Credited late",
    overdue: "Not credited, and past the deadline",
    untilSettled: "the money is credited",
  },
};
