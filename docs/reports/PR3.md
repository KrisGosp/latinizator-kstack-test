# PR3 report: copy button and live-page check

PR3 is ready for your review at https://github.com/KrisGosp/latinizator-kstack-test/pull/3 and is not merged. The goal was that one click on `Копирай` puts exactly the shown output on the clipboard, and that `npm run verify:live -- <url>` checks a deployed page. Both work against a local production build of this branch. Every PR3 box in `docs/PLAN.md` is ticked except the three after-merge Live boxes and Review.

The three after-merge boxes cannot run before the merge. I left them unticked for the manager.

## What you get

- A `Копирай` button, disabled while the Latin box is empty.
- `Копирано` or `Копирането не успя` after a click. The message clears when you edit the input.
- If the browser's clipboard API is missing or refuses, the page copies through a hidden text box instead.
- `npm run verify:live -- <url>` runs every browser spec in four profiles against that address. It uses the site root and ignores any path in the URL.

## Evidence (measured)

| Check | Result |
|-------|--------|
| `npm run verify` | exit 0, Vitest 53 of 53, Playwright 148 of 148 |
| Local drive, `copy` recipe, four profiles | 80 PASS, 0 FAIL, no console errors |
| Local drive, `transliterate` and `page` recipes | 120 PASS and 20 PASS, 0 FAIL, port 3418 free afterwards |
| `verify:live` against a local production server of this branch | exit 0, 148 of 148 |
| `verify:live` against the live URL, which is still `main` | exit 1, 120 passed, 28 failed. All 28 are `copy.spec` tests, and `main` has no button |
| `verify:live` with no URL | exit 1 with usage |
| Click to status, 5 runs per profile and path | worst 14.9 ms, limit 500 ms. First number, because `main` has no button |
| Keystroke to output, 50 keys after 500 characters, 5 runs per profile | `main` worst 14.0 ms, branch worst 1.0 ms, limit 100 ms |
| Scripts loaded by `/` | `main` 137,649 gzipped bytes, branch 138,059, limit 170,000 |

The 14.0 ms on `main` was one run in Desktop Safari. The other `main` runs were 4 ms or less, so I claim no speed difference. I did not profile either timing. I infer that React rendering bounds both.

Chromium proves a copy by pasting with the keyboard into the emptied Cyrillic box. It first puts a marker text on the clipboard, so an old clipboard cannot pass. Headless WebKit cannot paste, so WebKit records the string the page hands over.

The transcripts and screenshots are in `artifacts/verify/pr3/` (git-ignored).

## Limits

- Desktop Safari and Android Chrome are emulated, as the plan accepts.
- WebKit checks do not prove that the system clipboard holds the text. The iPhone test after deploy is the first real Safari paste.
- The fallback after a refused `writeText` runs after the click has returned. Real Safari may block it. This is unproven, and it is already on the manager's issue list.
- Playwright's Chromium refuses clipboard writes unless granted, so the checks grant `clipboard-write`. I expect real Chrome to allow the write on a click, but no check here proves it.
- One `npm run verify` run hung after all 148 tests passed, and the worker stopped its own processes. Later runs finished normally. The cause is unknown.

## For the after-merge run

- The Vercel preview for this branch built and reported `success` as a commit status. The deploy check in the plan should therefore work on the merge commit. GitHub's deployments list was empty, so use the commit status.
- The preview URL asks for a Vercel login, so I did not run checks against it.
- For screenshots of the live page, add `--url` to the drive command, as in `drive.mjs --pr pr3-live --feature copy --url https://latinizator-kstack-test.vercel.app`.

## Choices

- The fallback uses its own off-screen text box, not the output box. It is not `display:none`, and it calls `setSelectionRange` for iOS. This answers the issue-list item about two fallback descriptions.
- The status remembers which input it belongs to. A copy that finishes after you edit shows nothing.
- `drive.mjs` now writes one transcript per recipe. Before, each recipe overwrote the last one.
- A comment review led to clearer names for the test stubs and the status field, and fewer comments.

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | measure `main`, then branch |
| Independent workstreams | n/a, the button, the tests and the live command depend on each other |
| Shared mutable state | one checkout, one writer at a time |
| Smallest safe decomposition | one `opus medium` worker, one comment review, then my own rerun of the boxes |

## Principles that shaped this

- Prove It Works. I reran the drives and the timings myself instead of taking the worker's report.
- Test Behavior, Not Implementation. The tests compare the pasted or recorded text with a hand-written expected output.
- Explain the Number. I report no speed change for the keystroke check, because one slow run explains the gap.
- Model the Domain. The status is one value holding the input and the result, not two flags.
- Laziness Protocol. No hook, styling or extra component.

## State of the checkout

- The folder is on branch `pr3-copy-button`.
- `docs/PROJECT.md` and `docs/MANAGER.md` are unchanged.
- `/deslop` and `control-ui` are not installed here. I reviewed the diff by hand and drove the page with Playwright.
- I kept no separate decision log. This report holds the decisions.

## Needs the user

No product call is open. One step is yours.

1. Review and approve PR #3. The plan asks for this by Thu 12-17.
