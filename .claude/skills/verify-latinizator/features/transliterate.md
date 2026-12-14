# Transliterate

Typing Bulgarian Cyrillic into the box labelled `Текст на кирилица` updates the read-only box labelled `Текст на латиница` after every key, with the official Latin spelling. Line breaks, capitals, and characters outside the Bulgarian alphabet carry over. `ѝ` gives `i`.

## Sub-features

- `transliterate-labels` shows the input label `Текст на кирилица` and the output label `Текст на латиница`, with the title and `h1` `Транслитерация на латиница`.
- `transliterate-cases` turns every row of `fixtures/cases.csv`, typed key by key, into exactly its `expected` column.
- `transliterate-live` updates the output after each key, including across an Enter, so `Жельо Цветков`, Enter, `ул. Юрий Венелин 5` ends as `Zhelyo Tsvetkov` and `ul. Yuriy Venelin 5` on two lines.
- `transliterate-clean-console` raises no console errors while typing.

## How to get to it (user POV)

- Open `/`, tap or click the `Текст на кирилица` box, and type. The output box below it fills in as you type.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`.

- **Run.** `node .claude/skills/verify-latinizator/scripts/drive.mjs --pr <label> --feature transliterate`. Each profile logs `action: open <url>/`.
- **Page text.** Read the title, the level-1 heading by role, and the `label` texts. The transcript shows `"labels":["Текст на кирилица","Текст на латиница"]` and `PASS labels read Текст на кирилица, Текст на латиница`.
- **Every CSV row.** Find both boxes by label. For each row of `fixtures/cases.csv`, empty the input, type the input one character at a time with `pressSequentially`, and read the output. Cyrillic characters fire trusted `beforeinput` and `input` events but no `keydown`, because Playwright has no keys for them. Each row logs `{"typed":…,"output":…}` and `PASS typed "<input>" shows "<expected>"`.
- **Two lines, key by key.** Empty the input, then send each key from `twoLineSteps` in `tests/support/cases.ts`, with a real Enter between the lines. Read the output after every key and compare it with the hand-written expectation. The transcript shows `"mismatches":[]`, `PASS two-line output right after each of 32 keys`, and the final two-line output.
- **Console.** The transcript shows `"consoleErrors":[]` and `PASS no console errors`.
- **Proof.** `artifacts/verify/<label>/transliterate-<profile>.png` shows the two-line input and output, `transliterate-<profile>.aria.txt` holds both labelled text boxes, and `transcript-transliterate.md` ends with `RESULT PASS`.

## Gotchas

- `drive.mjs` imports `tests/support/cases.ts` directly, which needs Node 24's type stripping. The CSV and the two-line expectations have one source shared with Vitest and Playwright.
- The component reads the input box once on mount, so keys typed before the scripts load still show their Latin once they do. `tests/e2e/transliterate.spec.ts` holds the scripts back to prove it.
- The output is a `textarea`, so read it with `inputValue()`, not `innerText`.
