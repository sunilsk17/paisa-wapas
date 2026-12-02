import { useMemo, useState } from "react";
import { letterBody, letterSubject, mailtoHref, type LetterInput } from "./lib/letter";
import {
  assess,
  CIRCULAR,
  fromDay,
  InputError,
  localToday,
  PER_DAY,
  prettyDay,
  RULE_BY_ID,
  RULES,
  rupees,
  toDay,
  type Outcome,
} from "./lib/rules";

const SYSTEMS = [...new Set(RULES.map((r) => r.system))];

const FAQ = [
  {
    q: "Isn't the bank supposed to pay this automatically?",
    a: "Yes. The circular says compensation must be credited suo motu, without waiting for a complaint. Check your statement for a separate credit first. If it is not there, the complaint below asks for it.",
  },
  {
    q: "Does it matter how much money was stuck?",
    a: "No. Compensation is a flat ₹100 for each day of delay, whether the transaction was ₹50 or ₹50,000.",
  },
  {
    q: "Are these working days?",
    a: "No. The circular defines T, the day of the transaction, as a calendar date, so the deadline counts every calendar day including weekends and holidays.",
  },
  {
    q: "I sent money to the wrong UPI ID. Does this apply?",
    a: "No. The framework covers failures of the payment system, not payments that went through to the wrong person. For those, contact your bank and the receiving bank immediately.",
  },
  {
    q: "Is anything I type sent anywhere?",
    a: "No. The calculation and the letter are made in your browser. There are no accounts, no cookies and no analytics, and the page works offline once loaded.",
  },
];

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
      {hint ? <span className="text-muted mt-1 block text-xs">{hint}</span> : null}
    </label>
  );
}

const inputCls = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg";

function Timeline({
  txnDay,
  outcome,
  endDay,
  returned,
}: {
  txnDay: number;
  outcome: Outcome;
  endDay: number;
  returned: boolean;
}) {
  const last = Math.max(endDay, outcome.dueDay);
  const span = Math.max(1, last - txnDay);
  const pos = (day: number) => `${((day - txnDay) / span) * 100}%`;
  return (
    <div className="mt-5" aria-hidden="true">
      <div className="bg-surface-2 relative h-2 rounded-full">
        <div
          className="bg-good/60 absolute inset-y-0 left-0 rounded-full"
          style={{ width: pos(Math.min(endDay, outcome.dueDay)) }}
        />
        {outcome.daysLate > 0 ? (
          <div
            className="bg-bad/70 absolute inset-y-0 rounded-full"
            style={{ left: pos(outcome.dueDay), width: `calc(${pos(endDay)} - ${pos(outcome.dueDay)})` }}
          />
        ) : null}
      </div>
      <div className="text-muted relative mt-2 h-10 text-[11px]">
        <span className="absolute left-0">
          Failed
          <br />
          {prettyDay(txnDay)}
        </span>
        <span className="absolute -translate-x-1/2 text-center" style={{ left: pos(outcome.dueDay) }}>
          Deadline
          <br />
          {prettyDay(outcome.dueDay)}
        </span>
        {endDay !== outcome.dueDay ? (
          <span className="absolute right-0 text-right">
            {returned ? "Returned" : "Today"}
            <br />
            {prettyDay(endDay)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function App() {
  const today = localToday();
  const [ruleId, setRuleId] = useState("upi-transfer");
  const [txnDate, setTxnDate] = useState("");
  const [returned, setReturned] = useState<"yes" | "no">("no");
  const [reversalDate, setReversalDate] = useState("");
  const [details, setDetails] = useState({ bank: "", amount: "", reference: "", accountLast4: "", name: "" });
  const [copied, setCopied] = useState(false);

  const rule = RULE_BY_ID[ruleId];
  const txnDay = toDay(txnDate);
  const reversalDay = returned === "yes" ? toDay(reversalDate) : null;

  const calc = useMemo(() => {
    if (txnDay === null) return null;
    if (returned === "yes" && reversalDay === null) return null;
    try {
      return { outcome: assess(rule, txnDay, reversalDay, today) };
    } catch (e) {
      return { error: e instanceof InputError ? e.message : String(e) };
    }
  }, [rule, txnDay, reversalDay, returned, today]);

  const outcome = calc && "outcome" in calc ? calc.outcome : null;
  const letter: LetterInput | null =
    outcome && txnDay !== null && outcome.daysLate > 0
      ? { rule, outcome, txnDay, reversalDay, ...details }
      : null;

  const copy = async () => {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(`${letterSubject(letter)}\n\n${letterBody(letter)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  const download = () => {
    if (!letter) return;
    const blob = new Blob([`Subject: ${letterSubject(letter)}\n\n${letterBody(letter)}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `complaint-${fromDay(letter.txnDay)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="min-h-screen">
      <header className="border-line border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
          <span
            className="bg-brand text-brand-fg flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold"
            aria-hidden="true"
          >
            ₹
          </span>
          <span className="text-lg font-semibold tracking-tight">Paisa Wapas</span>
          <a href="#rules" className="text-muted hover:text-fg ml-auto text-sm">
            The RBI rules
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <section className="py-10 sm:py-14">
          <p className="text-brand text-sm font-medium">
            For UPI, ATM, IMPS, card and auto-debit failures in India
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Money debited but the transaction failed? Your bank may owe you {rupees(PER_DAY)} for every day it
            was late.
          </h1>
          <p className="text-muted mt-3 max-w-2xl">
            RBI requires banks to return failed transactions within one or five days, and to pay{" "}
            {rupees(PER_DAY)} a day after that without being asked. Most people never check. Find out in a
            minute.
          </p>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <form
            className="border-line bg-surface space-y-5 rounded-2xl border p-5"
            onSubmit={(e) => e.preventDefault()}
            aria-label="Failed transaction details"
          >
            <Field label="What happened?">
              <select
                data-testid="rule"
                className={inputCls}
                value={ruleId}
                onChange={(e) => setRuleId(e.target.value)}
              >
                {SYSTEMS.map((s) => (
                  <optgroup key={s} label={s}>
                    {RULES.filter((r) => r.system === s).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <p className="bg-brand-soft text-fg -mt-2 rounded-lg px-3 py-2 text-xs">
              Deadline:{" "}
              <strong>
                T + {rule.tatDays} {rule.tatDays === 1 ? "day" : "days"}
              </strong>{" "}
              after the transaction. {rule.action}
            </p>
            <Field label="Date the transaction failed">
              <input
                data-testid="txn-date"
                type="date"
                className={inputCls}
                max={fromDay(today)}
                value={txnDate}
                onChange={(e) => setTxnDate(e.target.value)}
                required
              />
            </Field>
            <fieldset>
              <legend className="text-sm font-medium">Has the money come back?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["no", "yes"] as const).map((v) => (
                  <label
                    key={v}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${returned === v ? "border-brand bg-brand-soft" : "border-line"}`}
                  >
                    <input
                      type="radio"
                      name="returned"
                      value={v}
                      className="sr-only"
                      checked={returned === v}
                      onChange={() => setReturned(v)}
                      data-testid={`returned-${v}`}
                    />
                    {v === "no" ? "Not yet" : "Yes, it came back"}
                  </label>
                ))}
              </div>
            </fieldset>
            {returned === "yes" ? (
              <Field
                label="Date it came back"
                hint="The date the amount was credited back, from your statement or bank SMS."
              >
                <input
                  data-testid="reversal-date"
                  type="date"
                  className={inputCls}
                  min={txnDate || undefined}
                  max={fromDay(today)}
                  value={reversalDate}
                  onChange={(e) => setReversalDate(e.target.value)}
                />
              </Field>
            ) : null}
          </form>

          <div
            className="border-line bg-surface rounded-2xl border p-5"
            aria-live="polite"
            data-testid="result"
          >
            {!calc ? (
              <div className="text-muted flex h-full min-h-48 flex-col justify-center">
                <p className="text-fg text-lg font-medium">Your result appears here</p>
                <p className="mt-1 text-sm">Pick what happened and the date it failed.</p>
              </div>
            ) : "error" in calc ? (
              <p role="alert" className="bg-bad-soft text-bad rounded-lg p-3 text-sm">
                {calc.error}
              </p>
            ) : (
              <>
                {calc.outcome.status === "on-time" ? (
                  <>
                    <p className="text-good text-sm font-medium">Returned on time</p>
                    <p className="mt-1 text-3xl font-semibold">Nothing owed</p>
                    <p className="text-muted mt-2 text-sm">
                      The money was back by the deadline of {prettyDay(calc.outcome.dueDay)}, so no
                      compensation applies.
                    </p>
                  </>
                ) : calc.outcome.status === "waiting" ? (
                  <>
                    <p className="text-warn text-sm font-medium">Still within the deadline</p>
                    <p className="mt-1 text-3xl font-semibold">Wait until {prettyDay(calc.outcome.dueDay)}</p>
                    <p className="text-muted mt-2 text-sm">
                      If the money is not back by the end of that day, the bank owes {rupees(PER_DAY)} for
                      every day after it. Come back then.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-bad text-sm font-medium">
                      {calc.outcome.status === "late"
                        ? "Returned late"
                        : "Not returned, and past the deadline"}
                    </p>
                    <p className="mt-1 text-4xl font-semibold tracking-tight" data-testid="owed">
                      {rupees(calc.outcome.owed)}{" "}
                      <span className="text-muted text-lg font-normal">
                        {calc.outcome.status === "overdue" ? "so far" : "owed"}
                      </span>
                    </p>
                    <p className="text-muted mt-2 text-sm">
                      {calc.outcome.daysLate} {calc.outcome.daysLate === 1 ? "day" : "days"} late ×{" "}
                      {rupees(PER_DAY)}. The deadline was {prettyDay(calc.outcome.dueDay)}.
                      {calc.outcome.status === "overdue"
                        ? ` It grows by ${rupees(PER_DAY)} every day until the money is back.`
                        : ""}
                    </p>
                  </>
                )}
                {txnDay !== null ? (
                  <Timeline
                    txnDay={txnDay}
                    outcome={calc.outcome}
                    endDay={reversalDay ?? today}
                    returned={reversalDay !== null}
                  />
                ) : null}
              </>
            )}
          </div>
        </section>

        {letter ? (
          <section
            className="border-line bg-surface mt-5 rounded-2xl border p-5"
            data-testid="letter-section"
          >
            <h2 className="text-lg font-semibold">Your complaint, ready to send</h2>
            <p className="text-muted mt-1 text-sm">
              First check your statement for a separate compensation credit. If it is not there, send this to
              your bank&apos;s grievance email, app or branch. Details are optional.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(
                [
                  ["bank", "Bank name"],
                  ["amount", "Amount (₹)"],
                  ["reference", "UTR / RRN / reference"],
                  ["accountLast4", "Account last 4 digits"],
                  ["name", "Your name"],
                ] as const
              ).map(([k, label]) => (
                <Field key={k} label={label}>
                  <input
                    className={inputCls}
                    value={details[k]}
                    inputMode={k === "amount" || k === "accountLast4" ? "numeric" : undefined}
                    maxLength={k === "accountLast4" ? 4 : 80}
                    onChange={(e) => setDetails((d) => ({ ...d, [k]: e.target.value }))}
                    data-testid={`detail-${k}`}
                  />
                </Field>
              ))}
            </div>
            <div className="border-line bg-surface-2 mt-4 rounded-lg border p-4">
              <p className="text-sm">
                <span className="text-muted">Subject: </span>
                <span data-testid="letter-subject">{letterSubject(letter)}</span>
              </p>
              <pre
                className="mt-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap"
                data-testid="letter-body"
              >
                {letterBody(letter)}
              </pre>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copy}
                className="bg-brand text-brand-fg rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
              >
                {copied ? "Copied" : "Copy text"}
              </button>
              <a
                href={mailtoHref(letter)}
                className="border-line hover:bg-surface-2 rounded-lg border px-4 py-2 text-sm font-medium"
              >
                Open in email
              </a>
              <button
                type="button"
                onClick={download}
                className="border-line hover:bg-surface-2 rounded-lg border px-4 py-2 text-sm font-medium"
                data-testid="download"
              >
                Download .txt
              </button>
            </div>
          </section>
        ) : null}

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            [
              "1. Check your statement",
              "Banks must credit compensation on their own. Look for a credit around the reversal date before complaining.",
            ],
            [
              "2. Complain to the bank",
              "Use the bank's grievance email, app or branch, keep the complaint number, and give them 30 days.",
            ],
            [
              "3. Escalate to RBI, for free",
              "No reply in 30 days, or a reply you disagree with? File at cms.rbi.org.in under the RBI Integrated Ombudsman Scheme, 2021. For UPI you can also raise a dispute in your UPI app.",
            ],
          ].map(([t, d]) => (
            <div key={t} className="border-line bg-surface rounded-2xl border p-4">
              <h3 className="font-semibold">{t}</h3>
              <p className="text-muted mt-1 text-sm">{d}</p>
            </div>
          ))}
        </section>

        <section id="rules" className="mt-12 scroll-mt-6">
          <h2 className="text-xl font-semibold">The RBI deadlines</h2>
          <p className="text-muted mt-1 text-sm">
            From RBI&apos;s circular{" "}
            <a
              className="text-brand underline underline-offset-2"
              href={CIRCULAR.url}
              target="_blank"
              rel="noreferrer"
            >
              &ldquo;{CIRCULAR.title}&rdquo;
            </a>{" "}
            ({CIRCULAR.ref}, {CIRCULAR.date}). T is the day of the transaction, a calendar date. Compensation
            is {rupees(PER_DAY)} per day of delay beyond the deadline.
          </p>
          <div className="border-line bg-surface mt-4 overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-surface-2 text-muted text-left text-xs">
                <tr>
                  <th className="px-4 py-3 font-medium">System</th>
                  <th className="px-4 py-3 font-medium">What went wrong</th>
                  <th className="px-4 py-3 font-medium">Money back by</th>
                </tr>
              </thead>
              <tbody>
                {RULES.map((r) => (
                  <tr key={r.id} className="border-line border-t align-top">
                    <td className="px-4 py-3 font-medium">{r.system}</td>
                    <td className="text-muted px-4 py-3">{r.incident}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      T + {r.tatDays} {r.tatDays === 1 ? "day" : "days"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-muted mt-2 text-xs">
            Transactions between wallets of different providers follow the rules of the system they travel on
            (UPI, card or IMPS). Always check the circular for your exact case.
          </p>
        </section>

        <section className="mt-12 pb-16">
          <h2 className="text-xl font-semibold">Questions</h2>
          <div className="divide-line border-line bg-surface mt-4 divide-y rounded-2xl border">
            {FAQ.map((f) => (
              <details key={f.q} className="p-4">
                <summary className="cursor-pointer font-medium">{f.q}</summary>
                <p className="text-muted mt-2 text-sm">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-line border-t">
        <p className="text-muted mx-auto max-w-5xl px-4 py-6 text-xs">
          Paisa Wapas is an independent, free tool based on the RBI circular cited above. It is not legal or
          financial advice and is not affiliated with RBI, NPCI or any bank. Everything runs in your browser;
          nothing you type is sent anywhere.
        </p>
      </footer>
    </div>
  );
}
