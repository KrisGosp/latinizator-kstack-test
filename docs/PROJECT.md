# Latinizator

Owner: manager. poteto-mode reads this to plan.

## 1. Goal
A web page where a person types Bulgarian Cyrillic text, sees the official Latin transliteration, and copies it with one button. Users are people who need Bulgarian names, addresses or other text in Latin letters. It matters because informal spellings differ from the official one.

## 2. Done (MVP)
All of these hold:
1. `fixtures/cases.csv` has at least 20 input and expected-output rows taken from the official table. Together they cover all 30 letters of the Bulgarian alphabet, the word-final "-ия" rule, lower case, Title Case, ALL CAPS and punctuation.
2. Every row converts to exactly its expected output.
3. On the live Vercel page, typing Cyrillic updates the output as you type, keeping line breaks and capitals.
4. The copy button puts exactly the shown output on the clipboard in Chrome and Safari, desktop and mobile.
5. The page's labels and button are in Bulgarian.
6. Every row of `fixtures/cases.csv`, typed into the live page, shows exactly its expected output.

## 3. How to verify
- `npm test` passes, including a test that reads every row of `fixtures/cases.csv` and a test for multi-line input.
- `npm run build` succeeds.
- A browser script reads `fixtures/cases.csv`, types every input into the live Vercel page in Chromium and WebKit, and each shown output equals the expected column.
- In a browser on the live Vercel URL, each of these inputs shows the output: `София` → `Sofia`, `Христина` → `Hristina`, `България` → `Bulgaria`, `Щастие` → `Shtastie`, `ЩАСТИЕ` → `SHTASTIE`.
- Type two lines, `Жельо Цветков` and `ул. Юрий Венелин 5`: the output is `Zhelyo Tsvetkov` and `ul. Yuriy Venelin 5` on two lines, updating while typing.
- Press the copy button and paste into another field: the text is identical to the output. Agents check this in Chromium and WebKit, at desktop and mobile sizes.
- After deploy, not a release gate: the user opens the live URL in Safari on an iPhone, presses copy and pastes elsewhere. The text should be identical.
- The labels and button on the page read in Bulgarian.

## 4. Scope
### MVP
- Transliteration by the Bulgarian Transliteration Act (Закон за транслитерацията), including the word-final "-ия" → "ia" rule.
- One page: input, live output, copy button, Bulgarian labels.
- Deployed on Vercel.

### Later (by importance)
None.

### Out of scope
- An API endpoint.
- Latin to Cyrillic.
- Accounts, history, saving anything.
- Other languages or alphabets.

## 5. Constraints
- Stack: Next.js.
- Hosting: Vercel. Every push to `main` deploys.
- Repo: https://github.com/KrisGosp/latinizator-kstack-test (public), already the `origin` of this folder.
- Existing code to read: none.
- Deadline: Friday 2026-12-18. Hours per week: not stated; agents do the coding.

## 6. Decisions
- The official table is the only source of truth: а a, б b, в v, г g, д d, е e, ж zh, з z, и i, й y, к k, л l, м m, н n, о o, п p, р r, с s, т t, у u, ф f, х h, ц ts, ч ch, ш sh, щ sht, ъ a, ь y, ю yu, я ya. "ия" at the end of a word is "ia".
- Exception (Transliteration Act, art. 6, the state's name): the word България is "Bulgaria", keeping its case (БЪЛГАРИЯ → BULGARIA). Other words with ъ follow the table (български → balgarski). `fixtures/cases.csv` includes България, БЪЛГАРИЯ and български.
- Capitals: a capital letter that maps to two or more Latin letters gives `Sht` inside a normally capitalised word and `SHT` inside an ALL CAPS word.
- Characters outside the Bulgarian alphabet pass through unchanged.
- Test cases live in `fixtures/cases.csv`, committed to the repo. Planning drafts them from the official table.
- The user tests nothing by hand before deploy. Agent checks alone decide "Done". The user spot-checks the cases and tries copy on an iPhone after deploy; problems found then are fixed afterwards.
- The page is public and the repo is public.
- translate "ѝ" to "i"
- Live URL: https://latinizator-kstack-test.vercel.app (Vercel builds main on every push; PRs get preview deployments)

### Inputs the user supplies
| What | Where it goes | Needed before |
|------|---------------|---------------|
| Vercel connected to the GitHub repo (vercel.com/new, import the repo, framework Next.js), and the live URL | Told to the manager, who puts the URL in the hand-out command | The first PR that deploys |
| Spot-check of `fixtures/cases.csv` | Reply to the manager | After deploy (blocks nothing) |
| Copy test on an iPhone | Reply to the manager | After deploy (blocks nothing) |

No secrets or API keys are needed.

## 7. Rabbit-hole guard
### Must fix
- Any row in `fixtures/cases.csv` that converts wrongly.
- The copy button failing in desktop or mobile Chrome or Safari.
- Anything else in section 2 that fails.

### Log only, do not fix now
- Non-Bulgarian characters beyond passing them through unchanged.
- Very long pastes.
- Styling polish.
