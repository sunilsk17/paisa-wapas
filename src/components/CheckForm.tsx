import { isoDay, type Day } from "../lib/dates";
import { days } from "../lib/format";
import { RULES, type Rule } from "../lib/rules";
import { WORDING } from "../wording";
import { Card, Field, inputClass, YesNo } from "./ui";

export interface CheckInput {
  ruleId: string;
  txnDate: string;
  settled: boolean;
  settledDate: string;
}

const SYSTEMS = [...new Set(RULES.map((r) => r.system))];

export function CheckForm({
  input,
  rule,
  today,
  onChange,
}: {
  input: CheckInput;
  rule: Rule;
  today: Day;
  onChange: (patch: Partial<CheckInput>) => void;
}) {
  const words = WORDING[rule.direction];
  return (
    <Card>
      <form
        className="space-y-5"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Failed transaction details"
      >
        <Field label="What happened?">
          <select
            className={inputClass}
            value={input.ruleId}
            onChange={(e) => onChange({ ruleId: e.target.value })}
            data-testid="rule"
          >
            {SYSTEMS.map((system) => (
              <optgroup key={system} label={system}>
                {RULES.filter((r) => r.system === system).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <p className="-mt-2 rounded-lg bg-brand-soft px-3 py-2 text-xs" data-testid="deadline-note">
          Deadline: <strong>T + {days(rule.tatDays)}</strong> after the transaction. {rule.action}
        </p>
        <Field label={words.txnDate}>
          <input
            type="date"
            className={inputClass}
            max={isoDay(today)}
            value={input.txnDate}
            onChange={(e) => onChange({ txnDate: e.target.value })}
            required
            data-testid="txn-date"
          />
        </Field>
        <YesNo
          name="settled"
          legend={words.question}
          value={input.settled}
          yesLabel={words.yes}
          noLabel="Not yet"
          onChange={(settled) => onChange({ settled })}
        />
        {input.settled ? (
          <Field label={words.settledDate} hint="From your bank statement or SMS.">
            <input
              type="date"
              className={inputClass}
              min={input.txnDate || undefined}
              max={isoDay(today)}
              value={input.settledDate}
              onChange={(e) => onChange({ settledDate: e.target.value })}
              data-testid="settled-date"
            />
          </Field>
        ) : null}
      </form>
    </Card>
  );
}
