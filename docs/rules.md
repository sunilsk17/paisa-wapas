# The rules, and how Paisa Wapas applies them

This page records where every rule in the app comes from, how each calculation works, and what the
app deliberately leaves out. Anyone changing `src/lib/rules.ts` or `src/lib/escalation.ts` should
read it first.

**Last checked against RBI's website: 2 December 2026.**

## Sources

| Source                                                                                                                                                                                                                                                                             | What it gives                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [RBI circular RBI/2019-20/67, DPSS.CO.PD No.629/02.01.014/2019-20](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693), 20 September 2019, "Harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions using authorised Payment Systems" | The deadlines and the ₹100-a-day compensation         |
| [RBI FAQs on the Reserve Bank - Integrated Ombudsman Scheme, 2026](https://www.rbi.org.in/commonman/english/scripts/FAQs.aspx?Id=3407)                                                                                                                                             | When and how to escalate to the RBI Ombudsman         |
| [RBI press release 2025-2026/1936](https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=62052), 16 January 2026                                                                                                                                                         | The 2026 scheme was issued, in force from 1 July 2026 |
| [RBI citizens' corner summary of the circular](https://website.rbi.org.in/web/rbi/-/citizens-corner/harmonisation-of-turn-around-time-tat-and-customer-compensation-for-failed-transactions-using-authorised-payment-systems-3074)                                                 | A plain-language summary                              |

The circular is still in force: RBI's notification page shows no withdrawal. Its paragraph 6 now
reads "Reserve Bank - Integrated Ombudsman Scheme, 2021 (as amended from time to time)". That scheme
was replaced by the 2026 scheme on 1 July 2026, so the letters cite the 2026 scheme.

## The circular, in its own words

The parts the app relies on, quoted from the circular:

- **Deadlines are outer limits.** "the prescribed TAT is the outer limit for resolution of failed
  transactions; and the banks and other operators / system participants shall endeavour towards
  quicker resolution of such failed transactions." (para 4)
- **No complaint needed.** "Wherever financial compensation is involved, the same shall be effected
  to the customer's account suo moto, without waiting for a complaint or claim from the customer."
  (para 5)
- **What counts as a failed transaction.** "A 'failed transaction' is a transaction which has not
  been fully completed due to any reason not attributable to the customer such as failure in
  communication links, non-availability of cash in an ATM, time-out of sessions, etc. Failed
  transactions shall also include the credits which could not be effected to the beneficiary account
  on account of lack of full information or lack of proper information and delay in initiating a
  reversal transaction." (annex, general instruction 2)
- **T is a calendar date.** "T is the day of transaction and refers to the calendar date." (annex,
  general instruction 4)
- **R is the day the money is back.** "R is the day on which the reversal is concluded and the funds
  are received by the issuer / originator." (annex, general instruction 5)
- **Who is paid for credit-push transfers.** "If the transaction is a 'credit-push' funds transfer
  and the beneficiary account is not credited while the debit to originator has been effected, then
  credit is to be effected within the prescribed time period failing which the penalty has to be paid
  to the beneficiary" (annex, general instruction 1). This is why NACH and APBS credits are treated
  as money on its way to you.
- **Only domestic transactions.** "Domestic transactions i.e., those where both the originator and
  beneficiary are within India are covered under this framework." (annex, general instruction 7)
- **Non-banks too.** "The term bank includes non-banks also and applies to them wherever they are
  authorised to operate." (annex, general instruction 6)

## The annex, row by row

Each row is one entry in `RULES` in `src/lib/rules.ts`, which keeps the circular's wording in
`incident` and `action`. The unit test "matches the annex of the RBI circular row by row" pins the
id, annex item, deadline and direction of every row.

| Annex | App id          | Incident (circular)                                                                                                                                            | Timeline (circular)                                                                                           | Compensation (circular)                                  |
| ----- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1(a)  | `atm`           | Customer's account debited but cash not dispensed.                                                                                                             | Pro-active reversal (R) of failed transaction within a maximum of T + 5 days.                                 | ₹100/- per day of delay beyond T + 5 days                |
| 2(a)  | `card-to-card`  | Card to card transfer: card account debited but the beneficiary card account not credited.                                                                     | Transaction to be reversed (R) latest within T + 1 day, if credit is not effected to the beneficiary account. | ₹100/- per day of delay beyond T + 1 day                 |
| 2(b)  | `card-pos`      | Point of Sale (PoS) (Card Present) including Cash at PoS: account debited but confirmation not received at merchant location, i.e., charge-slip not generated. | Auto-reversal within T + 5 days.                                                                              | ₹100/- per day of delay beyond T + 5 days                |
| 2(c)  | `card-online`   | Card Not Present (CNP) (e-commerce): account debited but confirmation not received at merchant's system.                                                       | Shares the cells of 2(b): auto-reversal within T + 5 days.                                                    | Same as 2(b)                                             |
| 3(a)  | `imps`          | Account debited but the beneficiary account is not credited.                                                                                                   | If unable to credit to beneficiary account, auto reversal (R) by the Beneficiary bank latest on T + 1 day.    | ₹100/- per day if delay is beyond T + 1 day              |
| 4(a)  | `upi-transfer`  | Account debited but the beneficiary account is not credited (transfer of funds).                                                                               | If unable to credit the beneficiary account, auto reversal (R) by the Beneficiary bank latest on T + 1 day.   | ₹100/- per day if delay is beyond T + 1 day              |
| 4(b)  | `upi-merchant`  | Account debited but transaction confirmation not received at merchant location (payment to merchant).                                                          | Auto-reversal within T + 5 days.                                                                              | ₹100/- per day if delay is beyond T + 5 days             |
| 5(a)  | `aeps-merchant` | Account debited but transaction confirmation not received at merchant location.                                                                                | Acquirer to initiate "Credit Adjustment" within T + 5 days.                                                   | ₹100/- per day if delay is beyond T + 5 days             |
| 5(b)  | `aeps-transfer` | Account debited but beneficiary account not credited.                                                                                                          | Shares the cells of 5(a): T + 5 days.                                                                         | Same as 5(a)                                             |
| 6(a)  | `apbs`          | Delay in crediting beneficiary's account.                                                                                                                      | Beneficiary bank to reverse the transaction within T + 1 day.                                                 | ₹100/- per day if delay is beyond T + 1 day              |
| 7(a)  | `nach-credit`   | Delay in crediting beneficiary's account or reversal of amount.                                                                                                | Beneficiary bank to reverse the uncredited transaction within T + 1 day.                                      | ₹100/- per day if delay is beyond T + 1 day              |
| 7(b)  | `nach-revoked`  | Account debited despite revocation of debit mandate with the bank by the customer.                                                                             | Customer's bank will be responsible for such debit. Resolution to be completed within T + 1 day.              | Shares the cell of 7(a): ₹100/- per day beyond T + 1 day |
| 8(a)  | (none)          | PPI off-us: "The transaction will ride on UPI, card network, IMPS, etc., as the case may be. The TAT and compensation rule of respective system shall apply."  |                                                                                                               |                                                          |
| 8(b)  | `wallet-on-us`  | On-Us transaction: beneficiary's PPI not credited, or PPI debited but transaction confirmation not received at merchant location.                              | Reversal effected in Remitter's account within T + 1 day.                                                     | ₹100/- per day if delay is beyond T + 1 day              |

"Shares the cells" means the circular's HTML table uses `rowspan` across both rows. This was checked
in the page source, because copies of the table that lose the merged cells make 2(c), 5(b) and 7(b)
look as if they have no deadline.

## The calculation

In `assess()` in `src/lib/rules.ts`:

```text
deadline  = T + tatDays
end       = R if the money is back (or credited), otherwise today
daysLate  = max(0, end − deadline)
owed      = daysLate × ₹100
```

| Status    | When                                                                     |
| --------- | ------------------------------------------------------------------------ |
| `on-time` | The money is back and `daysLate` is 0 (back on or before the deadline)   |
| `late`    | The money is back and `daysLate` > 0                                     |
| `waiting` | Not back yet, and today is on or before the deadline                     |
| `overdue` | Not back yet and the deadline has passed; the amount grows by ₹100 a day |

Worked example: a UPI transfer fails on 1 Nov (T). The deadline is T + 1 = 2 Nov. The money comes
back on 5 Nov, so `daysLate` = 5 − 2 = 3 and the bank owes ₹300.

Dates are whole calendar days in the user's own time zone (`localToday()`), never `Date` objects
with a time. Unit tests cover month ends, year ends and leap days.

## Escalating to the RBI Ombudsman

From RBI's FAQ on the Reserve Bank - Integrated Ombudsman Scheme, 2026:

- "RB-IOS, 2026 replaces the Reserve Bank - Integrated Ombudsman Scheme, 2021. Complaints received
  before July 1, 2026 [...] will continue to be governed by RB-IOS, 2021" (Q1).
- "The complainant must first approach the concerned Regulated Entity. A complaint can be filed
  before the RBI Ombudsman if the complainant has not received any reply within 30 days or within the
  time specified by RBI, NPCI or Card Network guidelines, if any, whichever is higher, after the
  Regulated Entity received the complaint; or if the complainant is not satisfied with the
  reply/resolution provided by the Regulated Entity." (Q17)
- "The complaint must be made to the RBI Ombudsman within 90 days from the date on which the above
  timeline expires or the date of the last communication from the concerned Regulated Entity,
  whichever is later." (Q17)
- Complaints are not maintainable where "the complainant has not first approached the concerned
  Regulated Entity with proof of such complaint" (Q16).
- Filing: online at https://cms.rbi.org.in, by email to crpc@rbi.org.in, or by post to the
  Centralised Receipt and Processing Centre in Chandigarh. There is no fee (Q9, Q21). The toll-free
  number 14448 gives guidance, but complaints cannot be filed through it (Q10, Q11).

In `planEscalation()` in `src/lib/escalation.ts`, with C = the day the bank received the complaint
and P = the day of the bank's last reply:

```text
replyDue    = C + 30
canFileFrom = min(P, replyDue + 1)          a reply you're not satisfied with opens the window at once
fileBy      = max(replyDue, P) + 90
```

The first day counted is the day after the complaint, and filing is allowed from the day after the
30 days end. This is the cautious reading: a complaint filed on day 30 might be treated as early, but
one filed on day 31 can't be. The app shows the 30-day default; the FAQ allows a longer period where
NPCI or card network rules set one, and the app says so.

## What the app doesn't cover

- **Unauthorised or fraudulent transactions.** These fall under RBI's separate framework on limiting
  customers' liability, which has its own reporting timelines.
- **Payments that went through to the wrong person.** These are not failed transactions.
- **Disputes with merchants** about goods or services, and **chargebacks**.
- **International transactions.** The circular covers domestic transactions only.
- **Whether the bank has already paid.** The app asks people to check their statement first, because
  banks are meant to pay without a complaint.

## When RBI changes something

1. Read the new circular or scheme on rbi.org.in, not a news summary.
2. Update `RULES` or the constants in `src/lib/escalation.ts`, keeping RBI's wording.
3. Update the unit tests that pin the table and the letters.
4. Update this page, the rules table in the README, and the "last checked" date.
5. Run `npm run check`.
