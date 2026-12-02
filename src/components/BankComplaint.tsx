import { isoDay } from "../lib/dates";
import { bankLetter, bankSubject, mailtoLink, type Case, type Details } from "../lib/letter";
import { TextActions } from "./TextActions";
import { Card, Field, inputClass } from "./ui";

const FIELDS: { key: keyof Details; label: string; numeric?: boolean; maxLength?: number }[] = [
  { key: "bank", label: "Bank or wallet" },
  { key: "amount", label: "Amount (₹)", numeric: true },
  { key: "reference", label: "UTR or reference" },
  { key: "account", label: "Last 4 digits", numeric: true, maxLength: 4 },
  { key: "name", label: "Your name" },
];

export function BankComplaint({
  c,
  details,
  onDetailsChange,
}: {
  c: Case;
  details: Details;
  onDetailsChange: (details: Details) => void;
}) {
  const subject = bankSubject(c, details);
  const body = bankLetter(c, details);
  return (
    <Card className="mt-5">
      <section aria-labelledby="bank-complaint-heading" data-testid="letter-section">
        <h2 id="bank-complaint-heading" className="text-lg font-semibold">
          Your complaint to the bank, ready to send
        </h2>
        <p className="mt-1 text-sm text-muted">
          Banks must pay this on their own, so first look for a separate credit on your statement. If it
          isn&apos;t there, send this to your bank&apos;s grievance email, in-app support or a branch. Keep
          the complaint number they give you. The details below are optional.
        </p>
        <div className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label}>
              <input
                className={inputClass}
                value={details[field.key]}
                inputMode={field.numeric ? "decimal" : undefined}
                maxLength={field.maxLength ?? 80}
                autoComplete={field.key === "name" ? "name" : "off"}
                onChange={(e) => onDetailsChange({ ...details, [field.key]: e.target.value })}
                data-testid={`detail-${field.key}`}
              />
            </Field>
          ))}
        </div>
        <div className="mt-4 rounded-lg border border-line bg-surface-2 p-4">
          <p className="text-sm">
            <span className="text-muted">Subject: </span>
            <span data-testid="letter-subject">{subject}</span>
          </p>
          <pre
            className="mt-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap"
            data-testid="letter-body"
          >
            {body}
          </pre>
        </div>
        <TextActions
          text={`Subject: ${subject}\n\n${body}`}
          filename={`complaint-to-bank-${isoDay(c.txnDay)}.txt`}
          mailto={mailtoLink(subject, body)}
          testId="letter"
        />
      </section>
    </Card>
  );
}
