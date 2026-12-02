# Contributing

Thanks for helping. Paisa Wapas is small on purpose: one static page, no backend, no tracking.
Changes that keep it that way are very welcome.

## Set up

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/sunilsk17/paisa-wapas.git
cd paisa-wapas
npm install
npx playwright install chromium   # once, for the browser tests
npm run dev
```

## Before you open a pull request

```bash
npm run check
```

This runs everything CI runs: the type checker, ESLint, Prettier, the unit tests, the build and the
browser tests. `npm run format` fixes formatting.

## Where things live

- `src/lib/` holds the rules, dates and letters as plain TypeScript, each with a test file next to
  it. Logic belongs here, not in components.
- `src/components/` holds the parts of the page.
- `e2e/` holds the Playwright tests. They run against the production build with the clock fixed on
  10 Nov 2026.
- `docs/rules.md` records where every rule comes from.

## Changing a rule

The rules are the point of the app, so a mistake there costs people money. A rule change needs:

1. **A primary source.** Link the RBI circular, scheme or FAQ on rbi.org.in. News articles and bank
   blogs are not enough; they often disagree.
2. **The circular's own wording** in `incident` and `action` in `src/lib/rules.ts`.
3. **Tests.** Update the table test in `src/lib/rules.test.ts`, and the letter tests if the wording
   changes.
4. **Docs.** Update `docs/rules.md` (including the "last checked" date) and the rules table in the
   README.

## Privacy

Nothing a person types may leave the browser. Don't add analytics, fonts or scripts loaded from
other sites, or any request that includes user input. The test "nothing you type is sent over the
network" guards this.

## Accessibility

The page should work with a keyboard and a screen reader, and in light and dark mode. The axe scan in
`e2e/accessibility.spec.ts` catches common problems. Please check new UI with a keyboard as well.

## Commit messages

Write a short summary line in the imperative ("Add the AePS transfer rule"), then explain why in the
body if it isn't obvious.
