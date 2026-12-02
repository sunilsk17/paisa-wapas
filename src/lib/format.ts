const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** 150000 -> "₹1,50,000" (Indian digit grouping). */
export function rupees(amount: number): string {
  return `₹${inr.format(amount)}`;
}

/**
 * Reads an amount the way people type it: "2500", "2,500", "₹ 2,500.50", "Rs. 2500", "2500/-".
 * Returns null when it isn't a positive number.
 */
export function parseAmount(text: string): number | null {
  const cleaned = text
    .trim()
    .replace(/^(₹|rs\.?|inr)\s*/i, "")
    .replace(/\/-$/, "")
    .replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return amount > 0 ? amount : null;
}

/** "1 day", "3 days" */
export function days(count: number): string {
  return `${count} ${count === 1 ? "day" : "days"}`;
}
