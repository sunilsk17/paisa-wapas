import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Fix "today" so deadlines are deterministic: 10 Nov 2026, midday local time.
  await page.clock.setFixedTime(new Date(2026, 10, 10, 12, 0));
  await page.goto("/");
});

test("late UPI reversal: ₹100 per day and a ready complaint", async ({ page }) => {
  await page.getByTestId("rule").selectOption("upi-transfer");
  await page.getByTestId("txn-date").fill("2026-11-01");
  await page.getByTestId("returned-yes").check({ force: true });
  await page.getByTestId("reversal-date").fill("2026-11-05");
  await expect(page.getByTestId("owed")).toContainText("₹300");
  await expect(page.getByTestId("result")).toContainText("3 days late × ₹100. The deadline was 2 Nov 2026.");
  await page.getByTestId("detail-bank").fill("Example Bank");
  await page.getByTestId("detail-reference").fill("412345678901");
  await expect(page.getByTestId("letter-subject")).toHaveText(
    "Compensation for delayed reversal: UPI transaction of 1 Nov 2026, ref 412345678901",
  );
  await expect(page.getByTestId("letter-body")).toContainText(
    "Dear Grievance Redressal Officer, Example Bank,",
  );
  await expect(page.getByTestId("letter-body")).toContainText("credit ₹300 (3 × ₹100)");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download").click()]);
  expect(download.suggestedFilename()).toBe("complaint-2026-11-01.txt");
  expect(readFileSync((await download.path())!, "utf8")).toContain(
    "Subject: Compensation for delayed reversal",
  );
});

test("ATM money not back: compensation keeps growing", async ({ page }) => {
  await page.getByTestId("rule").selectOption("atm");
  await page.getByTestId("txn-date").fill("2026-10-25");
  await expect(page.getByTestId("owed")).toContainText("₹1,100");
  await expect(page.getByTestId("result")).toContainText("Not returned, and past the deadline");
  await expect(page.getByTestId("letter-body")).toContainText("has not been returned");
});

test("within the deadline: tells you when to come back", async ({ page }) => {
  await page.getByTestId("rule").selectOption("upi-merchant");
  await page.getByTestId("txn-date").fill("2026-11-08");
  await expect(page.getByTestId("result")).toContainText("Wait until 13 Nov 2026");
  await expect(page.getByTestId("letter-section")).toHaveCount(0);
});

test("returned on time: nothing owed and no letter", async ({ page }) => {
  await page.getByTestId("txn-date").fill("2026-11-03");
  await page.getByTestId("returned-yes").check({ force: true });
  await page.getByTestId("reversal-date").fill("2026-11-04");
  await expect(page.getByTestId("result")).toContainText("Nothing owed");
  await expect(page.getByTestId("letter-section")).toHaveCount(0);
});

test("explains impossible dates", async ({ page }) => {
  await page.getByTestId("txn-date").fill("2026-11-05");
  await page.getByTestId("returned-yes").check({ force: true });
  await page.getByTestId("reversal-date").fill("2026-11-01");
  await expect(page.getByRole("alert")).toHaveText("The money cannot come back before the transaction date.");
});

test("nothing is sent over the network while you use it", async ({ page }) => {
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.getByTestId("txn-date").fill("2026-11-01");
  await page
    .getByTestId("detail-name")
    .fill("Asha Secretname")
    .catch(() => {});
  await page.getByTestId("detail-bank").fill("Example Bank");
  expect(requests).toEqual([]);
});

test("no horizontal page scroll", async ({ page }) => {
  await page.getByTestId("txn-date").fill("2026-10-25");
  const [scrollWidth, width] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(scrollWidth).toBeLessThanOrEqual(width);
});
