# Paisa Wapas

**Money debited but the transaction failed? Your bank may owe you ₹100 for every day it was late.**

[![CI](https://github.com/sunilsk17/paisa-wapas/actions/workflows/ci.yml/badge.svg)](https://github.com/sunilsk17/paisa-wapas/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Paisa Wapas ("money back") is a free, one-page tool for anyone in India whose UPI, ATM, IMPS, card,
NACH, AePS, APBS or wallet transaction failed after the money left their account. In about a minute
it:

1. **Works out the deadline.** RBI gives banks one or five calendar days (T + 1 or T + 5) to return
   the money, depending on the payment system and what went wrong.
2. **Calculates what you're owed.** ₹100 for each day after the deadline, or the amount so far if
   the money still hasn't come back.
3. **Writes the complaint to your bank**, citing the circular and the exact annex item. You can copy
   it, email it or download it.
4. **Plans the escalation.** From the date you complained, it works out when you can go to the RBI
   Ombudsman and the last day to file, and writes that complaint too.

Everything runs in your browser. There are no accounts, cookies or analytics, and nothing you type is
sent anywhere. A browser test checks this.

**Try it:** [sunilsk17.github.io/paisa-wapas](https://sunilsk17.github.io/paisa-wapas/)

![An ATM withdrawal that failed on 2 Nov: the deadline was 7 Nov, and 25 days later the bank owes ₹2,500 so far](docs/images/check.png)

## Why this exists

RBI's circular on failed transactions (RBI/2019-20/67, 20 September 2019) sets a deadline for every
kind of failure and makes banks pay a flat ₹100 for each day of delay after it. The bank is supposed
to credit this on its own, without a complaint. In practice, few people know about the rule, the
compensation often never arrives, and articles online disagree on whether you have to claim it.

Failed UPI payments and ATM withdrawals happen to almost everyone. Paisa Wapas turns the rule into a
number, a date and a letter, so that claiming what you're owed takes a minute instead of an evening
of reading circulars.

## The rules

| System                                | What went wrong                                        | Money back by | Annex item |
| ------------------------------------- | ------------------------------------------------------ | ------------- | ---------- |
| UPI                                   | Debited, but the person you paid was not credited      | T + 1 day     | 4(a)       |
| UPI                                   | Debited, but the merchant got no confirmation          | T + 5 days    | 4(b)       |
| ATM or micro-ATM                      | Debited, but no cash came out                          | T + 5 days    | 1(a)       |
| IMPS                                  | Debited, but the other account was not credited        | T + 1 day     | 3(a)       |
| Card, in a shop                       | Debited, but no confirmation or charge slip            | T + 5 days    | 2(b)       |
| Card, online                          | Debited, but the merchant's system got no confirmation | T + 5 days    | 2(c)       |
| Card to card                          | Debited, but the other card was not credited           | T + 1 day     | 2(a)       |
| AePS or Aadhaar Pay                   | Debited, but the merchant got no confirmation          | T + 5 days    | 5(a)       |
| AePS transfer                         | Debited, but the other account was not credited        | T + 5 days    | 5(b)       |
| APBS                                  | Government benefit or subsidy credited late            | T + 1 day     | 6(a)       |
| NACH                                  | Salary, pension or other credit delayed                | T + 1 day     | 7(a)       |
| NACH                                  | Debited after you revoked the mandate                  | T + 1 day     | 7(b)       |
| Wallet or prepaid card, same provider | Not credited, or the merchant got no confirmation      | T + 1 day     | 8(b)       |

- T is the day of the transaction, counted in calendar days, so weekends and holidays count.
- Compensation = ₹100 × (the day the money came back, or today − (T + deadline)), never negative. If
  the money is back on the deadline day itself, nothing is owed.
- Payments between wallets of different providers follow the rules of the system they travel on
  (UPI, card or IMPS).

[docs/rules.md](docs/rules.md) quotes the circular and the Ombudsman scheme, explains each
calculation, and records when the rules were last checked against RBI's website.

## If the bank doesn't pay: the RBI Ombudsman

The Reserve Bank - Integrated Ombudsman Scheme, 2026 came into force on 1 July 2026 and replaced the
2021 scheme. Under it:

- you must complain to the bank first, and keep proof (the complaint number);
- you can go to the Ombudsman if the bank doesn't reply within 30 days, or if it replies and doesn't
  fix the problem;
- you must file within **90 days** of the end of those 30 days or of the bank's last reply, whichever
  is later. Under the 2021 scheme you had a year, so this is easy to miss.

Filing is free, online at [cms.rbi.org.in](https://cms.rbi.org.in) or by email to
crpc@rbi.org.in. Paisa Wapas works out your dates and writes the complaint text for the form.

![The Ombudsman step: you can file from 9 Dec 2026, and must file by 8 Mar 2027](docs/images/ombudsman.png)

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/sunilsk17/paisa-wapas.git
cd paisa-wapas
npm install
npm run dev
```

Then open http://localhost:5173.

| Command            | What it does                                                                        |
| ------------------ | ----------------------------------------------------------------------------------- |
| `npm run dev`      | Start the dev server                                                                |
| `npm run build`    | Typecheck, then build the static site into `dist/`                                  |
| `npm run preview`  | Serve `dist/` on http://localhost:4174                                              |
| `npm test`         | Run the unit tests                                                                  |
| `npm run test:e2e` | Run the browser tests against the built site (run `npm run build` first)            |
| `npm run lint`     | Run ESLint                                                                          |
| `npm run format`   | Format everything with Prettier                                                     |
| `npm run check`    | Everything CI runs: typecheck, lint, format check, unit tests, build, browser tests |

The browser tests need Playwright's Chromium the first time: `npx playwright install chromium`.

## How it's built

A static site made with Vite, React 19, TypeScript and Tailwind CSS 4. There is no backend.

The rules, the date arithmetic and the letters are plain TypeScript in `src/lib`, with no React in
them, so they are easy to test and to reuse elsewhere. Dates are whole calendar days, never `Date`
objects with a time, which keeps time zones out of every calculation.

```text
src/
  lib/
    rules.ts         the RBI rules, one per row of the circular's annex, and the calculation
    letter.ts        the complaint to the bank
    escalation.ts    the Ombudsman timeline and complaint (RB-IOS 2026)
    dates.ts         calendar-day arithmetic
    format.ts        rupees, amounts and plurals
    *.test.ts        unit tests next to the code they test
  components/        the form, result, letters, escalation and reference sections
  App.tsx            page layout and state
e2e/                 Playwright browser tests, including an accessibility scan
docs/                notes on the rules, and the screenshots used here
```

## Tests

- **31 unit tests** (Vitest). They check every rule against the circular's annex, date arithmetic
  across month ends, year ends and leap days, the full text of both letters, and the Ombudsman
  timeline.
- **15 browser tests** (Playwright), each run on a desktop and a mobile browser. They cover:
  - every flow, for both debits and credits;
  - copying and downloading the letters;
  - a check that nothing you type causes a network request;
  - a check that the page never scrolls sideways;
  - an [axe](https://github.com/dequelabs/axe-core) accessibility scan in light and dark mode.

CI runs all of it on every push and pull request.

## Deploy

`npm run build` produces plain static files in `dist/`, so any static host works.

- **GitHub Pages:** CI deploys `main` once Pages is turned on (Settings → Pages → Source: GitHub
  Actions). Until then the deploy step is skipped. The site is built for the `/<repository name>/`
  path.
- **Vercel, Netlify or Cloudflare Pages:** build command `npm run build`, output directory `dist`.
- **Under a sub-path elsewhere:** set `BASE_PATH`, for example `BASE_PATH=/tools/paisa-wapas/ npm run build`.

## Keeping the rules current

RBI can revise the circular or the Ombudsman scheme at any time. The rules were last checked against
RBI's website on 2 December 2026. If you spot a change, please open an issue with a link to the RBI
notification. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to update a rule safely.

## Ideas for later

- Hindi and Tamil versions of the page. The letters would stay in English, which banks expect.
- A statement scanner that finds late reversals in a bank statement CSV.
- The separate rules and timelines for unauthorised (fraudulent) transactions.

## Disclaimer

Paisa Wapas is not legal or financial advice. It is not affiliated with RBI, NPCI or any bank. Check
the circular for your exact case.

## License

[MIT](LICENSE) © Sunil Kumar
