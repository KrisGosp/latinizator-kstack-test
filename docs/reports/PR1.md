# PR1 report: foundation

PR1 is ready at https://github.com/KrisGosp/latinizator-kstack-test/pull/1 and is not merged. All 15 PR1 boxes in `docs/PLAN.md` are ticked. The goal was a foundation that lets PR2 and PR3 each be verified on their own.

## What you get

- A local page with `lang="bg"` and the heading `Транслитерация на латиница`.
- Four layers under `src/`. ESLint enforces the import rules and `tests/architecture.test.ts` proves it.
- `npm run verify` for lint, type check, Vitest, build and Playwright in four profiles.
- The `verify-latinizator` skill in `.claude/skills/`, with runnable Launch, Doctor, Drive and Cleanup scripts.

## Evidence (measured)

| Check | Result |
|-------|--------|
| `npm ci` then `npm run verify` | exit 0, Vitest 6/6, Playwright 8/8 |
| Live drive, four profiles | `lang="bg"`, correct `h1` and title, no console errors |
| After Cleanup | port 3418 free, evidence still in `artifacts/verify/pr1/` |
| Scripts loaded by `/` | 136,732 gzipped bytes, limit 170,000 |

## Choices

- I kept the plan's layered layout. The plan already compared it with a single feature folder, so I did not run a second design comparison.
- `csv-parse` is not installed yet. PR2 adds it with the code that reads the CSV.
- `package.json` sets `engines.node` to `>=24`. This touches the manager's note about Node not being pinned for Vercel. PR3 should still check the deploy.
- Cleanup now stops a process only while it still holds the recorded port. A leftover state file can name a reused process id. I tested that an unrelated process survives.
- `npm run verify` builds twice, once by itself and once for Playwright. It keeps `npm run e2e` correct when run alone.
- Profile names appear in both `playwright.config.ts` and the skill's `drive.mjs`. PR3 could share one list.

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | toolchain install and folder layout |
| Independent workstreams | n/a, one small coupled change |
| Shared mutable state | one checkout, one writer at a time |
| Smallest safe decomposition | one `opus medium` worker, then my own review and rerun |

## Principles that shaped this

- Prove It Works. I reran verify and the live drive myself and did not rely on the worker's report.
- Encode Lessons in Structure. The layer rules are a table in the lint config with a test, not only README text.
- Test Behavior, Not Implementation. The boundary test checks which lint rule fires on real probe files.
- Sequence Work into Verifiable Units. The commits run app and lint, then browser tests, then the skill, then the fix.

## State of the checkout

- The folder is on branch `pr1-foundation`, not `main`.
- `docs/PROJECT.md` still holds your uncommitted edit. `docs/MANAGER.md` is unchanged.
- `/deslop` is not installed here, so I reviewed the diff by hand.

## Needs the user

Nothing blocks PR1. After it merges, connect the repo at vercel.com/new as the plan describes. The manager needs the live URL before PR3.
