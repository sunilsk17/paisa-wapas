# Paisa Wapas

**Money debited but the transaction failed? Your bank may owe you ₹100 for every day it was late.**

A one-page tool for anyone in India whose UPI, ATM, IMPS, card, NACH, AePS, APBS or wallet transaction failed after the money was debited. In about a minute it:

1. Works out the deadline the bank had to return the money (T+1 or T+5 calendar days, per RBI).
2. Calculates the compensation owed: ₹100 for each day after the deadline, or "so far" if the money still hasn't come back.
3. Writes a complaint to the bank's grievance team, citing the circular. You can copy it, email it or download it.
4. Explains how to escalate to the RBI Integrated Ombudsman (cms.rbi.org.in) if the bank doesn't fix it within 30 days.

Everything runs in the browser. There are no accounts, cookies or analytics, and nothing typed is sent anywhere. A browser test checks this.

## Why this exists (research summary)

RBI's circular _Harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions using authorised Payment Systems_ (RBI/2019-20/67, DPSS.CO.PD No.629/02.01.014/2019-20, 20 September 2019) sets a deadline for each kind of failure. It also requires a flat ₹100 per day of delay, credited to the customer suo motu, without a complaint. Customers who don't get it can complain under the RBI Integrated Ombudsman Scheme, 2021.

Searches in November 2026 found news articles and bank blogs explaining the rule, with conflicting advice on whether you must claim it. They did not find a calculator or a complaint generator. Failed UPI and ATM transactions are an everyday annoyance, so the gap is a small, free, private tool that turns the rule into a number and a letter.

Sources: [RBI notification](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693) · [RBI citizens' corner summary](https://website.rbi.org.in/web/rbi/-/citizens-corner/harmonisation-of-turn-around-time-tat-and-customer-compensation-for-failed-transactions-using-authorised-payment-systems-3074) · [Tech2 explainer](https://www.tech2.com/tech2/upi-transaction-failed-heres-how-to-seek-compensation-as-per-rbis-rule-text-ws-l-10225991.html)

## The rules implemented

| System                   | Failure                                                                 | Money back by |
| ------------------------ | ----------------------------------------------------------------------- | ------------- |
| UPI                      | Debited, beneficiary not credited (transfer)                            | T + 1         |
| UPI                      | Debited, merchant didn't get confirmation                               | T + 5         |
| ATM / micro-ATM          | Debited, cash not dispensed                                             | T + 5         |
| IMPS                     | Debited, beneficiary not credited                                       | T + 1         |
| Card                     | PoS (card present) or online: debited, merchant didn't get confirmation | T + 5         |
| Card                     | Card-to-card: beneficiary card not credited                             | T + 1         |
| NACH                     | Credit delayed; or debit after the mandate was revoked                  | T + 1         |
| APBS                     | Credit to beneficiary delayed                                           | T + 1         |
| AePS                     | Debited, merchant didn't get confirmation                               | T + 5         |
| Wallet / prepaid (on-us) | Not credited, or merchant didn't get confirmation                       | T + 1         |

How the rules are applied:

- T is the transaction date, counted in calendar days.
- Compensation = ₹100 × (date the money came back, or today − (T + deadline)), never negative.
- The rules live in [`src/lib/rules.ts`](src/lib/rules.ts) with the circular's own wording.

## Run it

```bash
git clone https://github.com/sunilsk17/paisa-wapas.git
cd paisa-wapas
npm install
npm run dev
```

| Command            | What it does                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run dev`      | Dev server                                                              |
| `npm run build`    | Typecheck + static build to `dist/`                                     |
| `npm run preview`  | Serve `dist/` on port 4174                                              |
| `npm test`         | 13 unit tests: dates, every deadline, month and year edges, letter text |
| `npm run test:e2e` | 14 Playwright tests (desktop and mobile) with a fixed clock             |
| `npm run check`    | All of the above                                                        |

## Deploy

`dist/` is plain static files. Any static host works:

- **Vercel or Cloudflare Pages:** build `npm run build`, output `dist`.
- **GitHub Pages:** the workflow has an opt-in job. Set the repository variable `DEPLOY_PAGES=true` and Pages source to "GitHub Actions"; it builds with `BASE_PATH=/<repo>/`. Private repositories need a paid plan for Pages.

## Ideas for next steps

- **Statement scanner:** upload a bank statement CSV, find debits followed by reversal credits (`REV`, `REVERSAL`, `REFUND`), and list every late one with the amount owed.
- **Hindi and Tamil versions:** the audience is all of India; the letter can stay in English for banks.
- **Ombudsman draft:** a pre-filled summary for the RBI CMS form when the bank doesn't respond.
- **Disclaimer review:** keep the rules table in sync if RBI revises the circular.

Not legal or financial advice. Not affiliated with RBI, NPCI or any bank.
