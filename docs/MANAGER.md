# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

Estimates are the manager's own, with 20-30% buffer.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|

## Conditions

Blocking findings solved by hand-out order or command text instead of a replan. Apply each when handing out its PR.

| PR | Condition |
|----|-----------|

## For the plan review

MINOR findings from reviewing PROJECT.md that the plan should settle. The plan reviewer checks each one.

| Found in | Note |
|----------|------|
| PROJECT review 1 | Capitals edge cases: word is ALL CAPS when it has 2+ letters, all upper case; a lone capital gives "Zh"; the -ия rule ignores case (ЮЛИЯ → YULIA). Add rows to cases.csv. |
| PROJECT review 1 | A test should check that cases.csv covers all 30 letters, Title Case, ALL CAPS, punctuation and an -ия ending. |
| PROJECT review 1 | Copy should fall back to `document.execCommand('copy')` if `navigator.clipboard` is missing or rejects. Desktop Safari and Android Chrome are only checked by emulation (accepted risk: the only real-device check is the iPhone, after deploy). |
| PROJECT review 1 | "Updates as you type" needs a limit in the plan's bar, e.g. within 100 ms. |
| PROJECT review 1 | "Live Vercel URL" means the production deploy of `main`; say when the user must supply it. |
| PROJECT review 2 | Say in the bar that emulated WebKit stands in for desktop Safari and emulated Chromium for Android Chrome; the iPhone check is in Safari, after deploy. |
| PROJECT review 2 | End of word for -ия means followed by a non-Cyrillic character or end of input. Add fixtures with a hyphen or punctuation after -ия, and one with an initial (Ж.). |
| PROJECT review 2 | The exception applies to the word България anywhere it appears. |
| PROJECT review 2 | Name one command for the live-page script, taking the live URL; the PR that runs it needs the URL. |
| PROJECT review 2 | If headless WebKit cannot read the clipboard, check the string passed to `writeText` with a spy; the real paste is tried on the iPhone after deploy. |
| PROJECT review 2 | Fix the exact Bulgarian strings (button, labels, `lang="bg"`) and check them. |
| PROJECT review 2 | The `npm test` multi-line case expects the same two-line output as section 3 of PROJECT.md. |
| User, 2026-12-14 | No manual test by the user may gate any PR or the deploy. Every bar box must be checkable by agents; the user tests after deploy. |

## Issue list

Found but not fixed. Revisit after the MVP.

| Found in | Issue | Severity | Decision |
|----------|-------|----------|----------|

## Cut or deferred

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-14: intake done, PROJECT.md written.
- 2026-12-14: handed out the planning run (docs/PLAN.md). The earlier manager session failed before any planning session ran (loop.log), so there is no earlier result.
