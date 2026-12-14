# Latinizator plan

You get one page that turns Bulgarian Cyrillic into the official Latin spelling as you type, with a copy button. Three PRs build it. Written Monday 2026-12-14 for the Friday 2026-12-18 deadline.

## PRs at a glance

| PR | Change | Depends on | User review before merge | Needs the live URL | Target merge |
|----|--------|------------|--------------------------|--------------------|--------------|
| PR1 | Foundation: folders, lint boundaries, tests, `npm run verify`, verify skill | nothing | No | No | Tue 12-15 |
| PR2 | The page transliterates | PR1 | **Yes** | No | Wed 12-16 |
| PR3 | Copy button and live-page check | PR2 | **Yes** | **Yes, first PR that needs it** | Thu 12-17 |

```
PR1 -> PR2 -> PR3
```

The order is linear. Each PR branches from `main` after the one before it merges. Friday is spare time for a fix.

- **Live URL.** The user supplies it before PR3 is handed out. "Live URL" means the production deploy of `main`. `docs/PROJECT.md` says "before the first PR that deploys". This plan reads that as the first PR whose checks open the deploy, because no PR1 or PR2 box uses the URL.
- **Vercel connection.** Connect the repo at vercel.com/new after PR1 merges, framework Next.js. Importing earlier builds a commit that has no app. Connecting early shows build problems before PR3.
- **User review.** PR2 and PR3 change how the page behaves. The user reads the diff and the check output in the PR, then tells the manager to approve. Review never asks the user to test anything by hand. To hold the deadline, the user reviews PR2 by Wed 12-16 and PR3 by Thu 12-17.
- **Manual tests.** None blocks a PR or a deploy. The case spot-check and the iPhone copy test happen after deploy.

## How the notes from MANAGER.md are settled

| Note | Settled by |
|------|------------|
| ALL CAPS means 2+ letters, all upper case. A lone capital gives "Zh". -ия ignores case. Add rows. | [Transliteration rules](#transliteration-rules), rows in [fixtures](#fixtures) |
| A test checks that `cases.csv` covers the required categories. | PR2 `tests/cases.test.ts` |
| Copy falls back to `execCommand('copy')`. | [Copy behavior](#copy-behavior), PR3 |
| Emulated WebKit stands in for desktop Safari, emulated Chromium for Android Chrome. iPhone check is in Safari after deploy. | [Bar for done](#bar-for-done) |
| "Updates as you type" needs a limit. | 100 ms per keystroke, PR2 perf box |
| Say when the user supplies the live URL. | Before PR3 |
| -ия ends a word when a non-Cyrillic character or end of input follows. Add hyphen, punctuation, and initial rows. | [Transliteration rules](#transliteration-rules), [fixtures](#fixtures) |
| The exception applies to the word България anywhere. | [Transliteration rules](#transliteration-rules) |
| One command runs the live-page script with a URL. | `npm run verify:live -- <url>`, PR3 |
| If headless WebKit cannot read the clipboard, spy on `writeText`. | It cannot (prototype below). PR3 uses the spy in WebKit |
| Fix the exact Bulgarian strings and `lang="bg"`, and check them. | [Page text](#page-text), PR2 and PR3 |
| `npm test` multi-line case matches section 3 of PROJECT.md. | PR2 unit box |
| No manual test by the user gates a PR or the deploy. | Every box below is run by an agent |

## Bar for done

Section 2 of `docs/PROJECT.md` is the bar, with these limits.

- Output updates within 100 ms of each keystroke.
- Browser checks run in four Playwright profiles: `Desktop Chrome`, `Pixel 7` (stands in for Android Chrome), `Desktop Safari` (WebKit, stands in for desktop Safari), and `iPhone 14`.
- Emulation is the accepted risk for desktop Safari and Android Chrome. The only real-device check is the user's iPhone test in Safari, after deploy.

## Design

### Folder structure

The folders are the boundaries, so a lint rule can name each one.

```
src/domain/      pure transliteration. No packages, no DOM.
src/platform/    browser APIs (clipboard). No React, no Next.
src/ui/          React client components. May use domain and platform.
src/app/         Next routes. May use ui only.
tests/           Vitest tests, support code, Playwright specs in tests/e2e/.
fixtures/        cases.csv
```

The other shape considered was one `src/features/transliterator/` folder holding the converter, the clipboard code, and the component. It has fewer folders, but the rule "the converter imports no React" would then depend on file names. This plan uses the layered shape.

Two functions carry the design.

```ts
// src/domain/transliterate.ts
export function transliterate(text: string): string;

// src/platform/copy-text.ts
export function copyText(text: string): Promise<boolean>; // false when both copy paths fail
```

The component holds one piece of state, the input text. It computes the output on each render. PR3 adds the copy status.

### Lint rules

`eslint.config.mjs` uses `eslint-config-next/core-web-vitals`, `eslint-plugin-boundaries`, and two core rules.

| From | May import |
|------|------------|
| `app` | `app`, `ui` |
| `ui` | `ui`, `platform`, `domain` |
| `platform` | `platform` |
| `domain` | `domain` |

- `boundaries/dependencies` uses the v7 `policies` key with `{ element: { type } }` selectors. The older `rules` key works but warns.
- `boundaries/no-unknown-files` fails on a file in `src/` outside the four folders.
- `no-restricted-imports` bans package imports in `domain` and `platform`.
- `no-restricted-globals` bans `window`, `document`, `navigator`, `localStorage`, and `fetch` in `domain`.

### Toolchain pins

A throwaway install outside the repo on 2026-12-14 gave these results.

- Next 16.5.1, React 19.3.1, Node 24, `eslint-plugin-boundaries` 7.4.5. Lint, `tsc`, and `next build` passed.
- TypeScript `~6.0.3`. The latest is 7.0.2, and `eslint-config-next` requires a version below 6.1.0.
- ESLint `^9.39.5`. ESLint 10 linted, but npm warned about overridden peer dependencies.
- `package.json` needs `"type": "module"`. Without it `next build` failed with a module format error.
- Next 16 has no `next lint`. The script is `eslint .`.
- Also: Vitest 5.1.2, Playwright 1.66.0, `csv-parse` 7 (a dev dependency, used by tests only).

### Transliteration rules

The table in section 6 of `docs/PROJECT.md` is the only source.

1. Before conversion, replace `и` + U+0306 with `й`, and `И` + U+0306 with `Й`. Text pasted from macOS can hold the letter in two code points.
2. A word is a run of Cyrillic-script characters (`\p{Script=Cyrillic}+`). Everything else passes through unchanged and ends a word. A hyphen, a period, and a digit all end a word.
3. A word equal to `българия`, ignoring case, becomes `BULGARIA` if the word is ALL CAPS, `Bulgaria` if its first letter is a capital, and `bulgaria` otherwise.
4. A word is ALL CAPS when it has 2 or more letters and all are upper case.
5. A word that ends in `ия`, ignoring case, turns that last `я` into `a`.
6. A lower-case letter gives lower-case Latin. A capital gives all capitals in an ALL CAPS word, and otherwise a capital first letter only. A lone `Ж` gives `Zh`.

### Fixtures

PR2 commits these rows to `fixtures/cases.csv`. They were written by hand from the table. A throwaway converter that follows the rules above matched all 23, and they cover all 30 letters.

```csv
input,expected
София,Sofia
Христина,Hristina
България,Bulgaria
БЪЛГАРИЯ,BULGARIA
български,balgarski
Щастие,Shtastie
ЩАСТИЕ,SHTASTIE
Жельо Цветков,Zhelyo Tsvetkov
ул. Юрий Венелин 5,ul. Yuriy Venelin 5
ЮЛИЯ,YULIA
Марияна,Mariyana
Мария-Луиза,Maria-Luiza
"Илия, Анастасия и Виктория!","Ilia, Anastasia i Viktoria!"
"„Зоя“ (Пловдив): чудесно?","„Zoya“ (Plovdiv): chudesno?"
Ж. Петрова,Zh. Petrova
Ж,Zh
ЧЕРНО МОРЕ,CHERNO MORE
шофьор от Ямбол,shofyor ot Yambol
Пазарджик,Pazardzhik
Обичам България и българския език.,Obicham Bulgaria i balgarskia ezik.
"Hello, свят! №1","Hello, svyat! №1"
абвгдежзийклмнопрстуфхцчшщъьюя,abvgdezhziyklmnoprstufhtschshshtayyuya
АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЬЮЯ,ABVGDEZHZIYKLMNOPRSTUFHTSCHSHSHTAYYUYA
```

### Page text

| Where | Exact text |
|-------|------------|
| `<html>` | `lang="bg"` |
| Document title and `h1` | `Транслитерация на латиница` |
| Input label | `Текст на кирилица` |
| Output label | `Текст на латиница` |
| Button | `Копирай` |
| Status after a copy | `Копирано` |
| Status after a failed copy | `Копирането не успя` |

The input is a `textarea`. The output is a read-only `textarea`, so line breaks show and the fallback can select it.

### Copy behavior

1. On click, call `navigator.clipboard.writeText(output)` right away, with no `await` before it.
2. If the API is missing or rejects, put the text in a hidden `textarea`, select it, call `document.execCommand('copy')`, remove it, and restore focus.
3. Show `Копирано` or `Копирането не успя` in an `aria-live="polite"` element. Clear the status when the input changes.
4. Disable the button while the output is empty, so a click cannot clear the clipboard.

Prototype results on this Windows machine:

- Chromium (both sizes): a real paste matched for `writeText`, for `execCommand`, and for `execCommand` after a rejected promise. Reading the clipboard returns `\r\n` for line breaks, so compare after normalizing to `\n`.
- WebKit (both sizes, headless and headed): `writeText` resolved, but nothing could be read or pasted. A native Ctrl+C and Ctrl+V also pasted nothing, so the limit is the test browser.

So WebKit checks record the string that reaches `writeText`. For the fallback path they record the selected text when `execCommand('copy')` runs.

### Verify commands

| Command | Runs |
|---------|------|
| `npm test` | Vitest |
| `npm run e2e` | Playwright against a local `next build && next start` |
| `npm run verify` | `eslint .`, `tsc --noEmit`, `npm test`, `npm run build`, `npm run e2e` |
| `npm run verify:live -- <url>` | The same Playwright specs against a deployed URL (added in PR3) |

A fresh checkout runs `npm ci` and `npx playwright install chromium webkit` first.

Each live box saves its transcript and screenshots under `artifacts/verify/<pr>/`, which git ignores. The PR body quotes the inputs and outputs, so the reviewer does not need the local files.

## PR1: foundation

**Depends on**

- [ ] Nothing. Local `main` is ahead of `origin/main` by the manager's docs commits and this plan. Branch from local `main`.

**Files**

- [ ] `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`
- [ ] `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `.gitattributes` (LF for `fixtures/*.csv`), `README.md`
- [ ] `src/app/layout.tsx`, `src/app/page.tsx` (placeholder with the `h1` only)
- [ ] `src/domain/README.md`, `src/platform/README.md`, `src/ui/README.md`, each stating its import rule
- [ ] `tests/architecture.test.ts`, `tests/e2e/smoke.spec.ts`
- [ ] `.claude/skills/verify-latinizator/` (created by the skill below)

**Change**

- [ ] Run the **architect** skill against [Folder structure](#folder-structure) and create the layout.
- [ ] Set up Next.js, the [lint rules](#lint-rules), Vitest, Playwright with the four profiles, and `npm run verify`.
- [ ] Run `/pstack:create-verification-skill`. It writes `.claude/skills/verify-latinizator/` with Launch, Doctor, Drive, Evidence, Cleanup, and a `features/` folder. Launch builds and starts the production server on a port it owns and stops only that process.

**Result**

- [ ] A local page with `lang="bg"` shows `Транслитерация на латиница`.

**Unit**

- [ ] `npm run verify` exits 0 from a fresh `npm ci`.
- [ ] `tests/architecture.test.ts` writes temporary probe files, lints them, and removes them. It expects an error for each of these: `domain` imports `ui` by relative path, `domain` imports `react`, `domain` reads `window`, `app` imports `platform`, and a file sits in `src/` outside the four folders. It expects no error for `ui` importing `domain`.

**Live**

- [ ] Follow `verify-latinizator` end to end: Launch, Doctor, Drive the page, capture, Cleanup. Pass when all four profiles show the `h1` and `lang="bg"` with no console errors, the port is free afterwards, and the evidence files still exist.

**Perf**

- [ ] Metric: gzipped bytes of all scripts that `/` loads. Probe: a Playwright spec that gzips each script response. Baseline: none, `main` has no app. Record the PR1 number in the PR body. Fail above 170,000 bytes (the prototype's near-empty page measured 137,219).

## PR2: the page transliterates

**Depends on**

- [ ] PR1 merged.

**Files**

- [ ] `src/domain/transliterate.ts`, `src/ui/Transliterator.tsx`, `src/app/page.tsx`, `src/app/layout.tsx` (title)
- [ ] `fixtures/cases.csv`, `tests/support/cases.ts` (one CSV reader for Vitest and Playwright)
- [ ] `tests/transliterate.test.ts`, `tests/cases.test.ts`, `tests/e2e/transliterate.spec.ts`
- [ ] `.claude/skills/verify-latinizator/features/transliterate.md`

**Change**

- [ ] Add `transliterate` per [the rules](#transliteration-rules), the input and output boxes, and the [page text](#page-text) except the button and status.

**Result**

- [ ] Typing Cyrillic updates the Latin output, keeping line breaks and capitals.

**Unit**

- [ ] `tests/transliterate.test.ts` checks every CSV row for exact equality.
- [ ] It checks that `Жельо Цветков\nул. Юрий Венелин 5` gives `Zhelyo Tsvetkov\nul. Yuriy Venelin 5`.
- [ ] It checks the decomposed `й`, mixed-case `бЪлгария` giving `bulgaria`, and that `ѝ`, Latin letters, digits, and `№` pass through.
- [ ] `tests/cases.test.ts` fails unless the CSV has at least 20 rows, all 30 letters, a Title Case word, an ALL CAPS word, punctuation, an ending `-ия`, `-ия` before a hyphen, `-ия` before punctuation, a lone capital, and an initial.
- [ ] `npm run verify` exits 0.

**Live** (with `verify-latinizator`, local production build, four profiles)

- [ ] Type every CSV input with real key events. Pass when each output equals its expected value.
- [ ] Type `Жельо Цветков`, Enter, `ул. Юрий Венелин 5`. Pass when the output is right after each key and ends as two lines.
- [ ] Pass when the title, `h1`, and both labels equal [Page text](#page-text).

**Perf**

- [ ] Metric: time from each `input` event until the output holds the expected value. Probe: an in-page timer over 50 keystrokes after 500 characters are already in the box. Baseline: PR1 has no input, so this PR records the first number. Fail if any keystroke exceeds 100 ms.
- [ ] Script bytes: measure `main` first. Fail above 170,000 bytes gzipped.

**Review**

- [ ] The user approves before merge.

## PR3: copy button and live-page check

**Depends on**

- [ ] PR2 merged.
- [ ] The user connected Vercel and supplied the live URL.

**Files**

- [ ] `src/platform/copy-text.ts`, `src/ui/Transliterator.tsx`
- [ ] `tests/copy-text.test.ts`, `tests/e2e/copy.spec.ts`, `playwright.config.ts`, `scripts/verify-live.mjs`, `package.json`
- [ ] `.claude/skills/verify-latinizator/SKILL.md` (live target), `features/copy.md`

**Change**

- [ ] Add the button and status per [Copy behavior](#copy-behavior), and `npm run verify:live -- <url>`.

**Result**

- [ ] One click puts exactly the shown output on the clipboard.

**Unit**

- [ ] `tests/copy-text.test.ts` covers `writeText` success, `writeText` missing, `writeText` rejecting, and both paths failing (returns `false`).
- [ ] `npm run verify` exits 0.

**Live** (before merge, with `verify-latinizator`, local production build)

- [ ] Chromium profiles: type two lines, click `Копирай`, paste into another field with the keyboard. Pass when the pasted text equals the output and the status reads `Копирано`.
- [ ] WebKit profiles: same steps with the `writeText` spy. Pass when the recorded string equals the output.
- [ ] All profiles: remove `navigator.clipboard`, then make `writeText` reject. Pass when the fallback copies the same text (Chromium by paste, WebKit by the recorded selection).
- [ ] All profiles: make both paths fail. Pass when the status reads `Копирането не успя`.
- [ ] Pass when the button is disabled on an empty page and reads `Копирай`.

**Live** (after merge, against the live URL)

- [ ] `gh api repos/KrisGosp/latinizator-kstack-test/commits/<merge sha>/status` reports `success` for the Vercel deploy. This keeps the check off an old deploy.
- [ ] `npm run verify:live -- <url>` exits 0. It types every CSV row in all four profiles, runs the five inputs and the two-line case from section 3 of PROJECT.md, checks the [page text](#page-text), and runs the copy checks above.
- [ ] Drive the live URL with `verify-latinizator` and save screenshots at desktop and mobile sizes.
- [ ] If a box fails, fix it in a follow-up PR. The project is not done until all three pass.

**Perf**

- [ ] Metric: time from click to status text. Baseline: `main` has no button, so record the first number. Fail above 500 ms.
- [ ] Rerun the PR2 keystroke probe against `main` first, then the branch. Fail above 100 ms.
- [ ] Script bytes: measure `main` first. Fail above 170,000 bytes gzipped.

**Review**

- [ ] The user approves before merge.

## Kept out

- No API endpoint, Latin-to-Cyrillic, accounts, history, saving, or other alphabets.
- Logged and not fixed: other handling of non-Bulgarian characters, very long pastes, styling polish, and the English text of Next's built-in 404 page.
- No CI workflow. Agents run `npm run verify`.

## Unproven after the MVP

- Real desktop Safari and real Android Chrome are never tested on a device.
- WebKit checks prove which string the page hands to the clipboard, not that the system clipboard holds it. The iPhone test after deploy is the first real Safari paste.
- The fixtures come from the table in PROJECT.md. The user's spot-check after deploy is the only outside check.

## Needs the user

Nothing here blocks PR1 or PR2.

1. Connect Vercel after PR1 merges, and give the manager the live URL before PR3.
2. Review PR2 by Wed 12-16 and PR3 by Thu 12-17.
3. After deploy, spot-check `fixtures/cases.csv` and try copy on the iPhone.
4. Optional: `ѝ` is not one of the 30 letters, so it stays Cyrillic (`Каза ѝ` gives `Kaza ѝ`). The plan follows PROJECT.md. Say so if you want `i` instead.
