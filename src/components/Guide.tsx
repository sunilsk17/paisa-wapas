import { days, rupees } from "../lib/format";
import { CIRCULAR, COMPENSATION_PER_DAY, RULES } from "../lib/rules";

const PER_DAY = rupees(COMPENSATION_PER_DAY);

const STEPS = [
  {
    title: "1. Check your statement",
    text: "Banks must pay compensation on their own. Look for a separate credit around the date the money came back before you complain.",
  },
  {
    title: "2. Complain to the bank",
    text: "Use the bank's grievance email, app or a branch. Keep the complaint number, and give the bank 30 days to reply.",
  },
  {
    title: "3. Go to the RBI Ombudsman, for free",
    text: "No reply in 30 days, or a reply that doesn't fix it? File at cms.rbi.org.in within the next 90 days. For UPI you can also raise a dispute in your UPI app.",
  },
];

export function NextSteps() {
  return (
    <section aria-label="What to do" className="mt-10 grid gap-4 sm:grid-cols-3">
      {STEPS.map((step) => (
        <div key={step.title} className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-semibold">{step.title}</h2>
          <p className="mt-1 text-sm text-muted">{step.text}</p>
        </div>
      ))}
    </section>
  );
}

export function RulesTable() {
  return (
    <section id="rules" aria-labelledby="rules-heading" className="mt-12 scroll-mt-6">
      <h2 id="rules-heading" className="text-xl font-semibold">
        The RBI deadlines
      </h2>
      <p className="mt-1 text-sm text-muted">
        From RBI&apos;s circular{" "}
        <a
          className="text-brand underline underline-offset-2"
          href={CIRCULAR.url}
          target="_blank"
          rel="noreferrer"
        >
          &ldquo;{CIRCULAR.title}&rdquo;
        </a>{" "}
        ({CIRCULAR.ref}, {CIRCULAR.date}). T is the day of the transaction, as a calendar date. After the
        deadline the bank owes {PER_DAY} for each day of delay.
      </p>
      <div
        className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface"
        role="region"
        aria-label="RBI deadlines, scrollable"
        tabIndex={0}
      >
        <table className="w-full min-w-[620px] text-sm" data-testid="rules-table">
          <thead className="bg-surface-2 text-left text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                System
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                What went wrong, in the circular&apos;s words
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Deadline
              </th>
            </tr>
          </thead>
          <tbody>
            {RULES.map((rule) => (
              <tr key={rule.id} className="border-t border-line align-top">
                <td className="px-4 py-3">
                  <span className="font-medium">{rule.system}</span>
                  <span className="block text-xs text-muted">Annex {rule.annex}</span>
                </td>
                <td className="px-4 py-3 text-muted">{rule.incident}</td>
                <td className="px-4 py-3 whitespace-nowrap">T + {days(rule.tatDays)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Payments between wallets of different providers follow the rules of the system they travel on (UPI,
        card or IMPS). Only domestic transactions are covered. If in doubt, check the circular for your exact
        case.
      </p>
    </section>
  );
}

const FAQ = [
  {
    q: "Isn't the bank supposed to pay this automatically?",
    a: "Yes. The circular says compensation must be credited suo motu, without waiting for a complaint. Check your statement for a separate credit first. If it isn't there, the complaint asks for it.",
  },
  {
    q: "What counts as a failed transaction?",
    a: "One that didn't complete for a reason that isn't your fault: a network failure, an ATM out of cash, a session time-out, or a credit that couldn't be made because of missing or wrong information. Only domestic transactions are covered.",
  },
  {
    q: "Does it matter how much money was stuck?",
    a: `No. Compensation is a flat ${PER_DAY} for each day of delay, whether the transaction was ₹50 or ₹50,000.`,
  },
  {
    q: "Are these working days?",
    a: "No. The circular defines T, the day of the transaction, as a calendar date, so the deadline counts every day, weekends and holidays included.",
  },
  {
    q: "I sent money to the wrong UPI ID. Does this apply?",
    a: "No. The rules cover payments that failed, not payments that went through to the wrong person. For those, contact your bank and the receiving bank straight away.",
  },
  {
    q: "How long do I have to go to the RBI Ombudsman?",
    a: "Under the Reserve Bank - Integrated Ombudsman Scheme, 2026, which replaced the 2021 scheme on 1 July 2026: complain to the bank first, then file within 90 days of the end of the bank's 30 days or of its last reply, whichever is later. Filing is free.",
  },
  {
    q: "Is anything I type sent anywhere?",
    a: "No. The calculation and the letters are made in your browser. There are no accounts, cookies or analytics, and nothing you type leaves the page.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="mt-12 pb-16">
      <h2 id="faq-heading" className="text-xl font-semibold">
        Questions
      </h2>
      <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
        {FAQ.map((item) => (
          <details key={item.q} className="group p-4">
            <summary className="cursor-pointer font-medium">{item.q}</summary>
            <p className="mt-2 text-sm text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
