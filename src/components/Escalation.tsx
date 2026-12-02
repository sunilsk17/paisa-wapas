import { useState } from "react";
import { formatDay, isoDay, parseDay, type Day } from "../lib/dates";
import {
  BANK_REPLY_DAYS,
  FILING_WINDOW_DAYS,
  OMBUDSMAN,
  ombudsmanComplaint,
  planEscalation,
  type BankComplaint,
  type EscalationPlan,
} from "../lib/escalation";
import { days } from "../lib/format";
import type { Case, Details } from "../lib/letter";
import { InputError } from "../lib/rules";
import { TextActions } from "./TextActions";
import { Card, Field, inputClass, YesNo } from "./ui";

type Plan =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | { kind: "ok"; plan: EscalationPlan; complaint: BankComplaint };

export function Escalation({ c, details }: { c: Case; details: Details }) {
  const [complainedDate, setComplainedDate] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [replied, setReplied] = useState(false);
  const [repliedDate, setRepliedDate] = useState("");

  let result: Plan = { kind: "empty" };
  const complainedDay = parseDay(complainedDate);
  const repliedDay = replied ? parseDay(repliedDate) : null;
  if (complainedDay !== null && !(replied && repliedDay === null)) {
    const complaint = { complainedDay, bankReference, repliedDay };
    try {
      result = { kind: "ok", plan: planEscalation(c.txnDay, complaint, c.today), complaint };
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      result = { kind: "error", message: error.message };
    }
  }
  const text = result.kind === "ok" ? ombudsmanComplaint(c, details, result.complaint) : "";

  return (
    <Card className="mt-5">
      <section aria-labelledby="escalation-heading" data-testid="escalation-section">
        <h2 id="escalation-heading" className="text-lg font-semibold">
          If the bank doesn&apos;t fix it: the RBI Ombudsman
        </h2>
        <p className="mt-1 text-sm text-muted">
          The RBI Ombudsman is free. You can go to it if the bank doesn&apos;t reply within {BANK_REPLY_DAYS}{" "}
          days, or if its reply doesn&apos;t fix the problem. You then have {FILING_WINDOW_DAYS} days to file.
          Tell us when you complained and we&apos;ll work out the dates and write the complaint.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Date you complained to the bank">
            <input
              type="date"
              className={inputClass}
              min={isoDay(c.txnDay)}
              max={isoDay(c.today)}
              value={complainedDate}
              onChange={(e) => setComplainedDate(e.target.value)}
              data-testid="complained-date"
            />
          </Field>
          <Field label="Bank's complaint number" hint="The Ombudsman asks for proof that you complained.">
            <input
              className={inputClass}
              value={bankReference}
              maxLength={40}
              onChange={(e) => setBankReference(e.target.value)}
              data-testid="bank-reference"
            />
          </Field>
          <YesNo
            name="replied"
            legend="Has the bank replied?"
            value={replied}
            yesLabel="Yes, but it didn't fix it"
            noLabel="No reply"
            onChange={setReplied}
          />
          {replied ? (
            <Field label="Date of the bank's last reply">
              <input
                type="date"
                className={inputClass}
                min={complainedDate || isoDay(c.txnDay)}
                max={isoDay(c.today)}
                value={repliedDate}
                onChange={(e) => setRepliedDate(e.target.value)}
                data-testid="replied-date"
              />
            </Field>
          ) : null}
        </div>

        <div aria-live="polite" data-testid="escalation-result">
          {result.kind === "error" ? (
            <p role="alert" className="mt-4 rounded-lg bg-bad-soft p-3 text-sm text-bad">
              {result.message}
            </p>
          ) : result.kind === "ok" ? (
            <>
              <Timing plan={result.plan} today={c.today} />
              <div className="mt-4 rounded-lg border border-line bg-surface-2 p-4">
                <pre
                  className="font-sans text-sm leading-relaxed break-words whitespace-pre-wrap"
                  data-testid="ombudsman-text"
                >
                  {text}
                </pre>
              </div>
              <TextActions
                text={text}
                filename={`complaint-to-rbi-ombudsman-${isoDay(c.txnDay)}.txt`}
                testId="ombudsman"
              />
              <HowToFile />
            </>
          ) : null}
        </div>
      </section>
    </Card>
  );
}

function Timing({ plan, today }: { plan: EscalationPlan; today: Day }) {
  const fileBy = formatDay(plan.fileBy);
  if (plan.state === "too-early") {
    return (
      <div className="mt-4 rounded-lg bg-warn-soft p-3 text-sm" data-testid="escalation-timing">
        <p className="font-medium">You can go to the RBI Ombudsman from {formatDay(plan.canFileFrom)}.</p>
        <p className="mt-1">
          That is when the bank&apos;s {BANK_REPLY_DAYS} days are up. If it replies sooner and doesn&apos;t
          fix the problem, you can go straight away. Either way, file by {fileBy}.
        </p>
      </div>
    );
  }
  if (plan.state === "open") {
    const left = plan.fileBy - today;
    return (
      <div className="mt-4 rounded-lg bg-good-soft p-3 text-sm" data-testid="escalation-timing">
        <p className="font-medium">You can file with the RBI Ombudsman now.</p>
        <p className="mt-1">
          File by {fileBy} ({left === 0 ? "today is the last day" : `${days(left)} left`}).
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-lg bg-bad-soft p-3 text-sm text-bad" data-testid="escalation-timing">
      <p className="font-medium">The time to file ended on {fileBy}.</p>
      <p className="mt-1">
        Complaints must reach the Ombudsman within {FILING_WINDOW_DAYS} days, so one filed now may be rejected
        as late.
      </p>
    </div>
  );
}

function HowToFile() {
  return (
    <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
      <div>
        <h3 className="font-semibold">How to file</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
          <li>
            Online at{" "}
            <a
              className="text-brand underline underline-offset-2"
              href={OMBUDSMAN.portal}
              target="_blank"
              rel="noreferrer"
            >
              cms.rbi.org.in
            </a>
            : paste the text above into the complaint form.
          </li>
          <li>Or email it to {OMBUDSMAN.email} with your documents attached.</li>
          <li>Help line {OMBUDSMAN.phone}. It can guide you, but complaints can&apos;t be filed by phone.</li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold">Keep these ready</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
          <li>Your complaint to the bank, and proof you sent it</li>
          <li>The bank&apos;s reply, if it sent one</li>
          <li>The statement or SMS showing the debit and the reversal</li>
        </ul>
      </div>
    </div>
  );
}
