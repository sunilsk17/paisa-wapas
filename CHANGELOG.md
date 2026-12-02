# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-02

### Added

- **RBI Ombudsman step.** From the date you complained to the bank, and its reply if any, the page
  works out when you can go to the RBI Ombudsman and the last day to file under the Reserve Bank -
  Integrated Ombudsman Scheme, 2026. It also writes the complaint for cms.rbi.org.in.
- **The AePS transfer rule** (annex item 5(b): debited, but the beneficiary was not credited,
  T + 5 days).
- **Wording for credits.** NACH and APBS credits ask whether the money was credited, not whether it
  came back.
- **Accessibility checks.** An axe scan runs in light and dark mode in the browser tests.
- **GitHub Pages deployment** from CI, a social preview image, ESLint and Prettier.
- **Docs.** `docs/rules.md` quotes the sources and explains each calculation. Also added a
  contributing guide and an MIT licence.

### Changed

- **The 2026 Ombudsman scheme.** Letters cite the Reserve Bank - Integrated Ombudsman Scheme, 2026,
  which replaced the 2021 scheme on 1 July 2026.
- **The complaint to the bank** lists the transaction details, cites the annex item, and formats
  amounts the Indian way (₹2,500).
- **Repository layout.** The app moved from a `paisa-wapas/` subfolder to the repository root, and
  the code is split into components and tested modules.

### Fixed

- **Grammar.** Letters no longer say "a ATM transaction" or "a AePS transaction".
- **Timeline.** Labels no longer overlap when the deadline is close to the transaction date.
- **Keyboard access.** The scrollable rules table on small screens can now be reached by keyboard.

## [0.1.0] - 2026-11-04

### Added

- First version: deadlines and ₹100-a-day compensation for failed UPI, ATM, IMPS, card, NACH, APBS,
  AePS and wallet transactions under RBI's 2019 circular, and a complaint letter to copy, email or
  download.

[1.0.0]: https://github.com/sunilsk17/paisa-wapas/releases/tag/v1.0.0
[0.1.0]: https://github.com/sunilsk17/paisa-wapas/commit/a85b150127ffce77fef5901decee03ea6eb876c4
