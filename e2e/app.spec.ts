import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// "Today" is fixed at 10 Nov 2026, midday local time, so every deadline is predictable.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 10, 12, 0));
  await page.goto("/");
});

async function fillCase(page: Page, ruleId: string, txnDate: string, settledDate?: string) {
  await page.getByTestId("rule").selectOption(ruleId);
  await page.getByTestId("txn-date").fill(txnDate);
  if (settledDate) {
    await page.getByTestId("settled-yes").check({ force: true });
    await page.getByTestId("settled-date").fill(settledDate);
  }
}

test.describe("the check", () => {
  test("late UPI reversal: ₹100 a day and a complaint ready to send", async ({ page }) => {
    await fillCase(page, "upi-transfer", "2026-11-01", "2026-11-05");
    await expect(page.getByTestId("owed")).toContainText("₹300");
    await expect(page.getByTestId("result")).toContainText("Returned late");
    await expect(page.getByTestId("result")).toContainText(
      "3 days late × ₹100. The deadline was 2 Nov 2026.",
    );

    await page.getByTestId("detail-bank").fill("Example Bank");
    await page.getByTestId("detail-amount").fill("2,500");
    await page.getByTestId("detail-reference").fill("412345678901");
    await expect(page.getByTestId("letter-subject")).toHaveText(
      "Compensation for delayed reversal: UPI transfer of 1 Nov 2026, ref 412345678901",
    );
    const letter = page.getByTestId("letter-body");
    await expect(letter).toContainText("To: The Grievance Redressal Officer, Example Bank");
    await expect(letter).toContainText("- Amount: ₹2,500");
    await expect(letter).toContainText("Please credit ₹300 (3 days × ₹100) to my account.");
    await expect(letter).toContainText("Reserve Bank - Integrated Ombudsman Scheme, 2026");

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("letter-download").click(),
    ]);
    expect(download.suggestedFilename()).toBe("complaint-to-bank-2026-11-01.txt");
    const saved = readFileSync((await download.path())!, "utf8");
    expect(saved).toMatch(/^Subject: Compensation for delayed reversal/);
    expect(saved).toContain("Yours faithfully,\n[Your name]");

    await expect(page.getByTestId("letter-email")).toHaveAttribute(
      "href",
      /^mailto:\?subject=Compensation%20for%20delayed%20reversal/,
    );
  });

  test("ATM money still missing: compensation keeps growing", async ({ page }) => {
    await fillCase(page, "atm", "2026-10-25");
    await expect(page.getByTestId("owed")).toContainText("₹1,100");
    await expect(page.getByTestId("timeline")).toContainText("Today10 Nov 2026");
    await expect(page.getByTestId("result")).toContainText("Not returned, and past the deadline");
    await expect(page.getByTestId("result")).toContainText(
      "It grows by ₹100 every day until the money is back.",
    );
    await expect(page.getByTestId("letter-body")).toContainText(
      "the money has not been returned, 11 days after",
    );
  });

  test("still within the deadline: says when to come back", async ({ page }) => {
    await fillCase(page, "upi-merchant", "2026-11-08");
    await expect(page.getByTestId("result")).toContainText("Wait until 13 Nov 2026");
    // The bar ends at the deadline, so "Today" isn't labelled at its right end.
    await expect(page.getByTestId("timeline")).toContainText("Deadline13 Nov 2026");
    await expect(page.getByTestId("timeline")).not.toContainText("Today");
    await expect(page.getByTestId("letter-section")).toHaveCount(0);
    await expect(page.getByTestId("escalation-section")).toHaveCount(0);
  });

  test("returned on time: nothing owed and no letter", async ({ page }) => {
    await fillCase(page, "upi-transfer", "2026-11-03", "2026-11-04");
    await expect(page.getByTestId("result")).toContainText("Nothing owed");
    await expect(page.getByTestId("letter-section")).toHaveCount(0);
  });

  test("credits are described as credits", async ({ page }) => {
    await page.getByTestId("rule").selectOption("nach-credit");
    await expect(page.getByText("Has the money been credited?")).toBeVisible();
    await expect(page.getByText("Date the payment was made")).toBeVisible();
    await fillCase(page, "nach-credit", "2026-11-01", "2026-11-05");
    await expect(page.getByTestId("result")).toContainText("Credited late");
    await expect(page.getByTestId("letter-body")).toContainText(
      "a payment to my account that was not credited on time",
    );
    await expect(page.getByTestId("letter-subject")).toHaveText(
      "Compensation for delayed credit: NACH credit of 1 Nov 2026",
    );
  });

  test("shows the deadline for the chosen case", async ({ page }) => {
    await page.getByTestId("rule").selectOption("aeps-transfer");
    await expect(page.getByTestId("deadline-note")).toContainText("T + 5 days");
    await expect(page.getByTestId("deadline-note")).toContainText("Credit Adjustment");
    await page.getByTestId("rule").selectOption("imps");
    await expect(page.getByTestId("deadline-note")).toContainText("T + 1 day");
  });

  test("explains impossible dates", async ({ page }) => {
    await fillCase(page, "upi-transfer", "2026-11-05", "2026-11-01");
    await expect(page.getByRole("alert")).toHaveText(
      "The money cannot come back before the transaction date.",
    );
  });
});

test.describe("escalation to the RBI Ombudsman", () => {
  test("waits for the bank's 30 days, then opens when the bank replies", async ({
    page,
    context,
    browserName,
  }) => {
    await fillCase(page, "atm", "2026-10-25");
    await page.getByTestId("detail-bank").fill("Example Bank");
    await page.getByTestId("complained-date").fill("2026-10-28");
    await page.getByTestId("bank-reference").fill("CMP-77812");

    const timing = page.getByTestId("escalation-timing");
    await expect(timing).toContainText("You can go to the RBI Ombudsman from 28 Nov 2026.");
    await expect(timing).toContainText("file by 25 Feb 2027");

    await page.getByTestId("replied-yes").check({ force: true });
    await page.getByTestId("replied-date").fill("2026-11-05");
    await expect(timing).toContainText("You can file with the RBI Ombudsman now.");
    await expect(timing).toContainText("File by 25 Feb 2027 (107 days left).");

    const text = page.getByTestId("ombudsman-text");
    await expect(text).toContainText(
      "Complaint against Example Bank under the Reserve Bank - Integrated Ombudsman Scheme, 2026",
    );
    await expect(text).toContainText("I complained to the bank on 28 Oct 2026 (complaint number CMP-77812).");
    await expect(text).toContainText("The bank replied on 5 Nov 2026, but the complaint was not resolved.");
    await expect(text).toContainText("(₹1,100 as of 10 Nov 2026)");

    test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByTestId("ombudsman-copy").click();
    await expect(page.getByTestId("ombudsman-copy")).toHaveText("Copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(await text.textContent());
  });

  test("warns when the time to file has passed", async ({ page }) => {
    await fillCase(page, "upi-transfer", "2026-06-01");
    await page.getByTestId("complained-date").fill("2026-06-05");
    await expect(page.getByTestId("escalation-timing")).toContainText(
      "The time to file ended on 3 Oct 2026.",
    );
  });

  test("explains impossible dates", async ({ page }) => {
    await fillCase(page, "upi-transfer", "2026-11-01");
    await page.getByTestId("complained-date").fill("2026-10-30");
    await expect(page.getByTestId("escalation-result").getByRole("alert")).toHaveText(
      "The complaint to the bank can't be before the transaction.",
    );
  });
});

test("nothing you type is sent over the network", async ({ page }) => {
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await fillCase(page, "upi-transfer", "2026-11-01");
  await page.getByTestId("detail-name").fill("Asha Rao");
  await page.getByTestId("detail-bank").fill("Example Bank");
  await page.getByTestId("detail-reference").fill("412345678901");
  await page.getByTestId("complained-date").fill("2026-11-03");
  await page.getByTestId("bank-reference").fill("CMP-77812");
  await expect(page.getByTestId("ombudsman-text")).toContainText("Asha Rao");
  expect(requests).toEqual([]);
});

test("the page never scrolls sideways", async ({ page }) => {
  await fillCase(page, "atm", "2026-10-25");
  await page.getByTestId("complained-date").fill("2026-10-28");
  await expect(page.getByTestId("ombudsman-text")).toBeVisible();
  const [scrollWidth, width] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(scrollWidth).toBeLessThanOrEqual(width);
});

test("lists every rule from the circular", async ({ page }) => {
  await expect(page.getByTestId("rules-table").locator("tbody tr")).toHaveCount(13);
  await expect(page.getByTestId("rules-table")).toContainText("charge-slip not generated");
});
