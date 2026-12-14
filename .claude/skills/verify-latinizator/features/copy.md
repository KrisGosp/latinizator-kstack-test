# Copy

The button `Копирай` under the output box puts exactly the shown Latin output on the clipboard with one click. It is disabled while the output is empty. After a click, a status beside it reads `Копирано`, or `Копирането не успя` when nothing could be copied, and the status clears as soon as the input changes. The page tries `navigator.clipboard.writeText` first and falls back to selecting the text in a hidden `textarea` and calling `document.execCommand("copy")`.

## Sub-features

- `copy-button` reads `Копирай` and is disabled on an empty page.
- `copy-write-text` copies the two-line output through `writeText` and shows `Копирано`.
- `copy-fallback` copies the same text through `execCommand("copy")` when `navigator.clipboard` is missing and when `writeText` rejects.
- `copy-failure` shows `Копирането не успя` when both paths fail.
- `copy-status-clears` empties the status when the input changes. The status lives in an always-present `aria-live="polite"` element (role `status`).
- `copy-speed` shows the status within 500 ms of the click.

## How to get to it (user POV)

- Open `/`, type in the `Текст на кирилица` box, then click or tap `Копирай` below the `Текст на латиница` box. Paste anywhere else.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`, or pass `--url <deployed url>`.

- **Run.** `node .claude/skills/verify-latinizator/scripts/drive.mjs --pr <label> --feature copy`. Each page logs `action: open <url>/ with clipboard stub "<stub>"`. The stubs come from `tests/support/clipboard.ts`, the same file `tests/e2e/copy.spec.ts` uses.
- **Empty page.** Read the button and the status by role. The transcript shows `{"button":"Копирай","disabled":true,"ariaLive":"polite","status":""}` and `PASS button reads Копирай and is disabled on an empty page`.
- **One click.** In Chromium, first copy a sentinel with Ctrl+C and paste it back, so a later paste can only show the output if the click copied it (`PASS bothWork: clipboard seeded with a sentinel by keyboard copy`). Type `Жельо Цветков`, Enter, `ул. Юрий Венелин 5`, click `Копирай`. The `bothWork` stub passes both copy paths through and records the string each one received. Chromium then pastes into the input box with ControlOrMeta+V. The transcript shows `"copies":[{"via":"writeText","text":"Zhelyo Tsvetkov\nul. Yuriy Venelin 5"}]`, the same `pasted` text in Chromium, `"status":"Копирано"`, and `clickToStatusMs`.
- **Status clears.** Type `София`, click, press Backspace. The transcript shows `{"afterClick":"Копирано","afterEdit":""}`.
- **Fallback.** In a fresh page with the `noClipboardApi` stub (no `navigator.clipboard`), then the `writeTextRejects` stub (`writeText` rejects), repeat the one-click steps. The transcript shows `"via":"execCommand"` with the two-line text, and the pasted text in Chromium.
- **Both fail.** With the `bothFail` stub, type `София` and click. The transcript shows `"status":"Копирането не успя"` and `"copies":[]`.
- **Console.** The transcript shows `"consoleErrors":[]` and `PASS no console errors`.
- **Proof.** `artifacts/verify/<label>/copy-<profile>.png` shows the two lines and `Копирано` beside the button, `copy-<profile>.aria.txt` holds `button "Копирай"` and `status: Копирано`, and `transcript-copy.md` ends with `RESULT PASS`.

## Gotchas

- Headless WebKit cannot paste or read the clipboard, so WebKit proof is the string recorded at `writeText`, or the selected text when `execCommand("copy")` runs. It proves what the page hands over, not what the system clipboard holds.
- Playwright's Chromium denies `clipboard-write` unless granted. Real Chrome allows `writeText` on a click, so the drive and the spec grant it (`allowClipboardWrite`). Without the grant every Chromium copy goes through the fallback.
- Pasted text on Windows holds `\r\n`. `pasteInto` normalizes it to `\n`.
- The clipboard outlives a page, so a paste with no sentinel could show an earlier copy of the same text.
