import { useEffect, useState } from "react";

/** Copy, email and download buttons for a generated letter. */
export function TextActions({
  text,
  filename,
  mailto,
  testId,
}: {
  text: string;
  filename: string;
  mailto?: string;
  testId: string;
}) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copy === "idle") return;
    const timer = setTimeout(() => setCopy("idle"), 3000);
    return () => clearTimeout(timer);
  }, [copy]);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const secondary = "rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-surface-2";
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={copyText}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg hover:opacity-90"
        data-testid={`${testId}-copy`}
      >
        {copy === "copied" ? "Copied" : "Copy text"}
      </button>
      {mailto ? (
        <a href={mailto} className={secondary} data-testid={`${testId}-email`}>
          Open in email
        </a>
      ) : null}
      <button type="button" onClick={download} className={secondary} data-testid={`${testId}-download`}>
        Download .txt
      </button>
      <span role="status" className="text-sm text-muted">
        {copy === "failed" ? "Couldn't copy here. Select the text and copy it instead." : ""}
      </span>
    </div>
  );
}
