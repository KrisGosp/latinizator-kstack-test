# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

Estimates are the manager's own, with 20-30% buffer.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|
| PR1 | Foundation: folders, lint boundaries, tests, `npm run verify`, verify skill | 1.5 h | about 12 min (lead session) | VERIFIED, merged (c5c7154) |
| PR2 | The page transliterates | 1.5 h | about 20 min (lead session) | VERIFIED, merged (4340f9c) |
| PR3 | Copy button and live-page check | 2 h | about 45 min (lead session) | VERIFIED, merged (2f19084), after-merge Live boxes passed |

## Conditions

Blocking findings solved by hand-out order or command text instead of a replan. Apply each when handing out its PR.

| PR | Condition |
|----|-----------|
| PR1 | `docs/PROJECT.md` has an uncommitted edit by the user (section 6, ѝ). Leave it uncommitted and do not discard it. |
| PR2 | PROJECT.md section 6 says ѝ is written i. This overrides the plan wherever it says ѝ passes through (rules, the third Unit box, Needs the user item 4). ѝ gives i and Ѝ gives I; both are letters inside a word and count for ALL CAPS. Normalize и + U+0300 (and И + U+0300) to ѝ (Ѝ) before conversion, as for the breve. The unit test expects Каза ѝ to give Kaza i, and `fixtures/cases.csv` gets that row. |
| PR2 | `docs/PROJECT.md` still has the user's uncommitted edit (section 6, ѝ). Leave it uncommitted and do not discard it. |
| PR3 | The live URL is https://latinizator-kstack-test.vercel.app. Branch from up-to-date `main`. |
| PR3 | Open the PR and do not merge it; the plan needs the user review. The three after-merge Live boxes cannot run before the merge: leave them unticked. The manager runs them after the merge. |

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
| PLAN review 1 | PR3 holds two changes: copy button and `verify:live`. | Minor | Accepted, `verify:live` is test tooling. |
| PLAN review 1 | Copy fallback is described two ways (hidden textarea or the output textarea). A `display:none` textarea cannot be selected, and iOS needs `setSelectionRange`. | Minor | Watch in the PR3 report. |
| PLAN review 1 | PR3 after-merge box does not say the two-line case is typed key by key on the live URL. | Minor | The local PR2 box covers it. |
| PLAN review 1 | Combining marks such as a stress accent split a word, so -ия can be missed. | Minor | Log only. |
| PLAN review 1 | The Vercel deploy check reads commit statuses only. If it never appears, check GitHub deployments for the sha. | Minor | Watch in PR3. |
| PLAN review 2 | PR3 checks the live URL only after merge; a preview-deploy run before merge would catch failures earlier. | Minor | Consider at PR3. |
| PLAN review 2 | PR1 has no favicon in its files; a favicon 404 could fail the no-console-errors box. | Minor | Lead's call in PR1. |
| PLAN review 2 | `tests/cases.test.ts` does not require a lower-case row, the three България/български rows, or the ѝ row. | Minor | Log only. |
| PLAN review 2 | File lists omit the perf specs and give no full path for `features/copy.md`. | Minor | Log only. |
| PLAN review 2 | 100 ms keystroke gate may be flaky without warm-up keystrokes. | Minor | Watch in PR2. |
| PLAN review 2 | Copy fallback after an async `writeText` rejection may fail on real Safari; unproven. | Minor | Watch in PR3; iPhone test after deploy. |
| PLAN review 2 | Node version is not pinned for Vercel (`engines`). | Minor | Watch at PR3 deploy check. |
| PR1 review | The architect-skill box is ticked, but nothing shows the skill was run. The layout matches the plan. | Minor | Log only. |
| PR1 review | `src/app/icon.svg` is not in PR1's file list (added to avoid a favicon 404). | Minor | Accepted. |
| PR1 review | Lint gaps in `domain`/`platform`: `globalThis`, `self`, `location`, dynamic `import()`, and `.mts`/`.js` files are not checked. | Minor | Log only. |
| PR1 review | A killed architecture test leaves `__probe_*` folders that make `eslint .` fail. | Minor | Log only. |
| PR1 review | Verify skill scripts: `doctor.mjs` and `drive.mjs` crash instead of reporting FAIL; `launch.mjs` checks the port on 127.0.0.1 only. | Minor | Log only. |
| PR1 review | `engines.node` is `>=24`, so Vercel may move to a new major. `24.x` would pin it. | Minor | Watch at PR3 deploy check. |
| PR1 review | ESLint 9.39.5 is deprecated. The plan chose it for peer compatibility. | Minor | Log only. |
| PR2 review | PLAN.md still says ѝ passes through (rules, third Unit box, Needs the user item 4). The PR2 condition overrides it and the code is right. | Minor | Fix the text in the next plan run. |
| PR2 review | PR #2 body does not quote the 24 CSV input and output pairs. The report does not say that layout.tsx was unchanged or list the extra files (drive.mjs, features/README.md, package files). | Minor | Log only. |
| PR2 review | "Right after each key" checks poll for up to 2 s; latency is covered only by the 100 ms perf probe. | Minor | Log only. |
| PR2 review | cases.test.ts counts България as the "-ия at end of input" case, which the exception handles, so removing ЮЛИЯ would still pass. | Minor | Log only. |
| PR2 review | WebKit profiles get input events only, no keydown, for Cyrillic. | Minor | Tool limit. iPhone test after deploy. |
| PR3 review | The perf numbers in the report and PR body did not reproduce: click to status reached 125 ms under `npm run verify` (report 14.9 ms, limit 500 ms). | Minor | Log only. |
| PR3 review | `tests/support/clipboard.ts`, `README.md` and the verify-skill feature docs changed but are not in the PR3 file list or the report. | Minor | Log only. |
| PR3 review | The copy fallback after a refused `writeText` runs outside the click, so real Safari may block it. The main path is unaffected. | Minor | iPhone test after deploy. |
| PR3 after merge | Vercel served a Security Checkpoint (403) to headless WebKit after about 400 automated page loads, so a soon rerun of `verify:live` fails in WebKit. It was still on at the manager's recheck. Chromium and curl got 200. `verify:live` does not name this cause. | Minor | Check on the iPhone; see "Look at when done". |
| PR3 after merge | Headless WebKit on macOS can paste, unlike the plan's Windows prototype. `copy.spec` still uses a spy in WebKit and pastes back into the input, not another field. The reviewer's own paste check into another field passed (Chromium live, WebKit on a local build of the merge). | Minor | Log only. |

## Cut or deferred

None.

## Look at when done

None of these blocked the release.

| What | Already checked |
|------|-----------------|
| Open the live page in Safari on an iPhone, press `Копирай`, paste elsewhere. A Security Checkpoint that does not clear by itself points to Vercel's Firewall settings. | Emulated iPhone 14 passed every check on the live page before the checkpoint started. No real device. |
| Spot-check `fixtures/cases.csv`. | All 24 rows match the table in PROJECT.md (reviewer's own converter) and the live page shows them in four profiles. |
| Desktop Safari and Android Chrome on real devices, if wanted. | Emulated only, as the plan accepts. |
| PR2 and PR3 diffs (both merged by you). | Each was verified by a fresh reviewer before the merge. |

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-14: intake done, PROJECT.md written.
- 2026-12-14: handed out the planning run (docs/PLAN.md). The earlier manager session failed before any planning session ran (loop.log), so there is no earlier result.
- 2026-12-14: plan review 1: one BLOCKING (plan keeps ѝ Cyrillic, user added translate-ѝ-to-i to PROJECT.md), solved by a PR2 condition. No replan.
- 2026-12-14: plan review 2 (conditions included): PASS, minor findings on the issue list.
- 2026-12-14: plan approved.
- 2026-12-14: handed out PR1. The planning run finished (7200ced).
- 2026-12-14: PR1 VERIFIED (fresh reviewer reran every box, no blocking findings). Merged PR #1 (c5c7154).
- 2026-12-14: handed out PR2. The user can connect Vercel now; the live URL is needed before PR3.
- 2026-12-14: PR2 VERIFIED (fresh reviewer reran every box except the user Review box, no blocking findings). Not merged: the plan needs the user review of PR #2.
- 2026-12-14: PR2 still waiting for user review (PR #2 open, not merged). No run started. The user committed the ѝ edit to PROJECT.md (0c9f0e0, docs only, part of PR #2).
- 2026-12-14: PR2 still waiting for user review (second check: PR #2 open and mergeable, main unchanged since the verdict, so no re-review). No Vercel deployment on the repo yet. No run started.
- 2026-12-14: PR2 accepted: the user merged PR #2 (4340f9c), Vercel reports success and the live page loads. The live URL is supplied (73aca27). Handed out PR3.
- 2026-12-14: PR3 VERIFIED (fresh reviewer reran every before-merge box, no blocking findings). Not merged: the plan needs the user review of PR #3. The three after-merge Live boxes are still to run.
- 2026-12-14: PR3 accepted: the user merged PR #3 (2f19084; head c8c2aae, base main 5ecd685, nothing else landed in between). A fresh reviewer ran the three after-merge Live boxes and they passed (deploy status success, `verify:live` 148 of 148, drives all PASS), as did every Done item in PROJECT.md section 2. No blocking findings.
- 2026-12-14: MVP done. No run started; the later list is empty.
