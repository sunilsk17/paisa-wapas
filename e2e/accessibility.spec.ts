import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  test(`no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.clock.setFixedTime(new Date(2026, 10, 10, 12, 0));
    await page.goto("/");

    // Show every part of the page: the result, both letters and an alert.
    await page.getByTestId("rule").selectOption("atm");
    await page.getByTestId("txn-date").fill("2026-10-25");
    await page.getByTestId("complained-date").fill("2026-10-28");
    await expect(page.getByTestId("ombudsman-text")).toBeVisible();
    await page.locator("details").evaluateAll((all) => all.forEach((d) => d.setAttribute("open", "")));

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = results.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
    );
    expect(summary).toEqual([]);
  });
}
