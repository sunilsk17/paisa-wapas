import { useState } from "react";
import { BankComplaint } from "./components/BankComplaint";
import { CheckForm, type CheckInput } from "./components/CheckForm";
import { Escalation } from "./components/Escalation";
import { Faq, NextSteps, RulesTable } from "./components/Guide";
import { Result, type CheckResult } from "./components/Result";
import { localToday, parseDay, type Day } from "./lib/dates";
import { rupees } from "./lib/format";
import { EMPTY_DETAILS, type Details } from "./lib/letter";
import { assess, COMPENSATION_PER_DAY, DEFAULT_RULE_ID, findRule, InputError, type Rule } from "./lib/rules";

const REPO_URL = "https://github.com/sunilsk17/paisa-wapas";

function check(rule: Rule, input: CheckInput, today: Day): CheckResult {
  const txnDay = parseDay(input.txnDate);
  const settledDay = input.settled ? parseDay(input.settledDate) : null;
  if (txnDay === null || (input.settled && settledDay === null)) return { kind: "empty" };
  try {
    const outcome = assess(rule, txnDay, settledDay, today);
    return { kind: "ok", case: { rule, outcome, txnDay, settledDay, today } };
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    return { kind: "error", message: error.message };
  }
}

export function App() {
  const today = localToday();
  const [input, setInput] = useState<CheckInput>({
    ruleId: DEFAULT_RULE_ID,
    txnDate: "",
    settled: false,
    settledDate: "",
  });
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);

  const rule = findRule(input.ruleId);
  const result = check(rule, input, today);
  const owed = result.kind === "ok" && result.case.outcome.daysLate > 0 ? result.case : null;

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-lg font-bold text-brand-fg"
            aria-hidden="true"
          >
            ₹
          </span>
          <span className="text-lg font-semibold tracking-tight">Paisa Wapas</span>
          <nav className="ml-auto flex gap-4 text-sm text-muted">
            <a href="#rules" className="hover:text-fg">
              The RBI rules
            </a>
            <a href={REPO_URL} className="hover:text-fg" target="_blank" rel="noreferrer">
              Source
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <section className="py-10 sm:py-14">
          <p className="text-sm font-medium text-brand">
            For UPI, ATM, IMPS, card and auto-debit failures in India
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Money debited but the transaction failed? Your bank may owe you {rupees(COMPENSATION_PER_DAY)} for
            every day it was late.
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            RBI gives banks one or five days to return the money from a failed transaction, and makes them pay{" "}
            {rupees(COMPENSATION_PER_DAY)} a day after that without being asked. Most people never check. Find
            out in a minute, and get a complaint ready to send.
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <CheckForm
            input={input}
            rule={rule}
            today={today}
            onChange={(patch) => setInput({ ...input, ...patch })}
          />
          <Result result={result} />
        </div>

        {owed ? (
          <>
            <BankComplaint c={owed} details={details} onDetailsChange={setDetails} />
            <Escalation c={owed} details={details} />
          </>
        ) : null}

        <NextSteps />
        <RulesTable />
        <Faq />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-xs text-muted">
          <p>
            Paisa Wapas is a free, independent tool based on the RBI circular cited above. It is not legal or
            financial advice and is not affiliated with RBI, NPCI or any bank. Everything runs in your
            browser, and nothing you type is sent anywhere.
          </p>
          <p>
            Open source under the MIT licence.{" "}
            <a
              className="underline underline-offset-2 hover:text-fg"
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
            >
              View the code on GitHub
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  );
}
