# PR2 report: the page transliterates

PR2 is ready for your review at https://github.com/KrisGosp/latinizator-kstack-test/pull/2 and is not merged. The goal was that typing Bulgarian Cyrillic updates the official Latin spelling live, keeping line breaks and capitals. It does, in all four browser profiles on a local production build. Every PR2 box in `docs/PLAN.md` is ticked except Review.

## What you get

- A Cyrillic box and a read-only Latin box, with the planned Bulgarian labels.
- `ѝ` gives `i` and `Ѝ` gives `I`, including when pasted as two code points.
- Text typed before the page finishes loading now shows its Latin once it loads.

## Evidence (measured)

| Check | Result |
|-------|--------|
| `npm ci`, then `npm run verify` | exit 0, Vitest 48 of 48, Playwright 120 of 120 |
| Live drive, four profiles | 120 PASS, 0 FAIL, all 24 CSV inputs match, no console errors, port 3418 free afterwards |
| Two-line case | right after each of 32 keys in every profile |
| Keystroke to output, 50 keys after 500 characters | 5 runs per profile, worst 2.0 ms, limit 100 ms |
| Same check with a 150 ms delay added | failed at 150.6 ms, so it can fail |
| Coverage test with two CSV rows removed | 2 categories failed |
| Scripts loaded by `/` | `main` 136,732 gzipped bytes, PR2 137,649, limit 170,000 |

The keystroke time is bounded by React rendering and the conversion of about 550 characters. I inferred that from the delay test and did not profile it. It is the first number for this measure, because `main` has no input.

The transcript, screenshots, and accessibility snapshots are in `artifacts/verify/pr2/` (git-ignored).

## Limits

- "Real key events" in the Live box is only partly possible. Playwright has no keys for Cyrillic, so each character arrives as trusted `beforeinput` and `input` events with no `keydown`. Enter and Latin keys do send `keydown`. The page listens only to input, so I ticked the box.
- Desktop Safari and Android Chrome are emulated, as the plan accepts.

## Choices

- One letter table and one function per word. A chain of regex replacements would have spread the capital rules across patterns.
- No `normalize("NFC")`. It would change non-Bulgarian text that must pass through unchanged.
- The component reads the input box once when it loads. This is not in the plan. A test holds the scripts back and fails without the fix.
- The third Unit box still says `ѝ` passes through. I ticked it against your condition that `ѝ` gives `i`, and left its text as written.
- The coverage test also requires a lower-case word and an `ѝ` row, which closes one item on the manager's issue list.

## Throughput checkpoint

| Item | Outcome |
|------|---------|
| Blocking first steps | branch from `main`, add `csv-parse` |
| Independent workstreams | n/a, one small coupled change |
| Shared mutable state | one checkout, one writer at a time |
| Smallest safe decomposition | one `opus medium` worker, one comment review, then my own rerun |

## Principles that shaped this

- Model the Domain. The letters are one table and the word rules are one function.
- Test Behavior, Not Implementation. The per-key expected output is written by hand and never computed by `transliterate`.
- Prove It Works. I reran verify and the live drive, and checked that the test file really holds decomposed letters.
- Explain the Number. The added delay showed that the keystroke check measures the render.
- Laziness Protocol. No button, status, or styling.

## State of the checkout

- The folder is on branch `pr2-transliterate`.
- `docs/PROJECT.md` still holds your uncommitted edit. `docs/MANAGER.md` is unchanged.
- `/deslop` and `control-ui` are not installed here. I reviewed the diff by hand and drove the page with Playwright.
- I kept no separate decision log. This report holds the decisions.

## Needs the user

No product call is open. Two steps are yours.

1. Review and approve PR #2. The plan asks for this by Wed 12-16.
2. Connect the repo at vercel.com/new if you have not, and give the manager the live URL before PR3.
