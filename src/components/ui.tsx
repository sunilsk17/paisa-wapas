import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted/70";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

/** A yes/no question answered with two buttons that behave as radio buttons. */
export function YesNo({
  name,
  legend,
  value,
  yesLabel,
  noLabel,
  onChange,
}: {
  name: string;
  legend: string;
  value: boolean;
  yesLabel: string;
  noLabel: string;
  onChange: (value: boolean) => void;
}) {
  const options = [
    { value: false, label: noLabel, testId: `${name}-no` },
    { value: true, label: yesLabel, testId: `${name}-yes` },
  ];
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.testId}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${
              value === option.value ? "border-brand bg-brand-soft" : "border-line"
            }`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              data-testid={option.testId}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface p-5 ${className}`}>{children}</div>;
}
