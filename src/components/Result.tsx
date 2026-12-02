import { formatDay, type Day } from "../lib/dates";
import { days, rupees } from "../lib/format";
import type { Case } from "../lib/letter";
import { COMPENSATION_PER_DAY } from "../lib/rules";
import { WORDING } from "../wording";
import { Card } from "./ui";

export type CheckResult = { kind: "empty" } | { kind: "error"; message: string } | { kind: "ok"; case: Case };

const PER_DAY = rupees(COMPENSATION_PER_DAY);

export function Result({ result }: { result: CheckResult }) {
  return (
    <Card>
      <div aria-live="polite" data-testid="result">
        {result.kind === "empty" ? (
          <div className="flex min-h-48 flex-col justify-center text-muted">
            <p className="text-lg font-medium text-fg">Your result appears here</p>
            <p className="mt-1 text-sm">Pick what happened and the date.</p>
          </div>
        ) : result.kind === "error" ? (
          <p role="alert" className="rounded-lg bg-bad-soft p-3 text-sm text-bad">
            {result.message}
          </p>
        ) : (
          <Outcome c={result.case} />
        )}
      </div>
    </Card>
  );
}

function Outcome({ c }: { c: Case }) {
  const { outcome } = c;
  const words = WORDING[c.rule.direction];
  const due = formatDay(outcome.dueDay);
  return (
    <>
      {outcome.status === "on-time" ? (
        <>
          <p className="text-sm font-medium text-good">{words.onTime}</p>
          <p className="mt-1 text-3xl font-semibold">Nothing owed</p>
          <p className="mt-2 text-sm text-muted">
            It was within the deadline of {due}, so no compensation is due.
          </p>
        </>
      ) : outcome.status === "waiting" ? (
        <>
          <p className="text-sm font-medium text-warn">Still within the deadline</p>
          <p className="mt-1 text-3xl font-semibold">Wait until {due}</p>
          <p className="mt-2 text-sm text-muted">
            If it isn&apos;t sorted by the end of that day, the bank owes {PER_DAY} for every day after it.
            Come back then.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-bad">
            {outcome.status === "late" ? words.late : words.overdue}
          </p>
          <p className="mt-1 text-4xl font-semibold tracking-tight" data-testid="owed">
            {rupees(outcome.owed)}{" "}
            <span className="text-lg font-normal text-muted">
              {outcome.status === "overdue" ? "so far" : "owed"}
            </span>
          </p>
          <p className="mt-2 text-sm text-muted">
            {days(outcome.daysLate)} late × {PER_DAY}. The deadline was {due}.
            {outcome.status === "overdue"
              ? ` It grows by ${PER_DAY} every day until ${words.untilSettled}.`
              : ""}
          </p>
        </>
      )}
      <Timeline c={c} />
    </>
  );
}

function Timeline({ c }: { c: Case }) {
  const { outcome, txnDay } = c;
  const words = WORDING[c.rule.direction];
  const endDay: Day = c.settledDay ?? c.today;
  const span = Math.max(1, Math.max(endDay, outcome.dueDay) - txnDay);
  const fraction = (day: Day) => (day - txnDay) / span;
  const at = (day: Day) => `${fraction(day) * 100}%`;
  const due = fraction(outcome.dueDay);
  // Keep the deadline label inside the bar when the deadline is close to either end.
  const deadlineStyle =
    due < 0.15
      ? { left: at(outcome.dueDay) }
      : due > 0.85
        ? { right: `${(1 - due) * 100}%`, textAlign: "right" as const }
        : { left: at(outcome.dueDay), transform: "translateX(-50%)", textAlign: "center" as const };
  return (
    <div className="mt-6 text-[11px] text-muted" aria-hidden="true" data-testid="timeline">
      <div className="relative h-8">
        <span className="absolute bottom-1 whitespace-nowrap" style={deadlineStyle}>
          Deadline
          <br />
          {formatDay(outcome.dueDay)}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-surface-2">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-good/60"
          style={{ width: at(Math.min(endDay, outcome.dueDay)) }}
        />
        {outcome.daysLate > 0 ? (
          <div
            className="absolute inset-y-0 rounded-full bg-bad/70"
            style={{ left: at(outcome.dueDay), width: `calc(${at(endDay)} - ${at(outcome.dueDay)})` }}
          />
        ) : null}
        <div className="absolute -top-1 -bottom-1 w-0.5 bg-fg/60" style={{ left: at(outcome.dueDay) }} />
      </div>
      <div className="mt-2 flex justify-between gap-4">
        <span>
          {words.start}
          <br />
          {formatDay(txnDay)}
        </span>
        {endDay > outcome.dueDay ? (
          <span className="text-right">
            {c.settledDay !== null ? words.end : "Today"}
            <br />
            {formatDay(endDay)}
          </span>
        ) : null}
      </div>
    </div>
  );
}
