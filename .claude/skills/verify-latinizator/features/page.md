# Page

The page opens at `/` in Bulgarian. It shows the heading `Транслитерация на латиница`, uses the same string as its document title, and declares `lang="bg"`.

## Sub-features

- `page-heading` shows exactly one `h1` reading `Транслитерация на латиница`.
- `page-title` sets the document title to `Транслитерация на латиница`.
- `page-lang` sets `lang="bg"` on `<html>`.
- `page-clean-console` loads with no console errors, including no failed `/favicon.ico` request.

## How to get to it (user POV)

- Open the site root `/` in a browser.

## Driving it with drive.mjs

Preconditions:

- Launch printed `ready` and Doctor reports `healthy`.

- **Open the page.** Visit `/` and wait for the network to go idle. Run `node .claude/skills/verify-latinizator/scripts/drive.mjs --pr <label> --feature page`. Each profile logs `action: open <url>/` and HTTP 200.
- **Heading.** Read the level-1 headings by role. The transcript shows `"h1":["Транслитерация на латиница"]` and `PASS one h1 reading Транслитерация на латиница`.
- **Title and language.** Read `document.title` and `html[lang]`. The transcript shows `PASS title is Транслитерация на латиница` and `PASS html lang="bg"`.
- **Console.** Collect `console` errors and `pageerror` events during the load. The transcript shows `"consoleErrors":[]` and `PASS no console errors`.
- **Proof.** `artifacts/verify/<label>/page-<profile>.png` shows the heading, `page-<profile>.aria.txt` holds `heading "Транслитерация на латиница" [level=1]`, and `transcript-page.md` ends with `RESULT PASS`.

## Gotchas

- `src/app/icon.svg` gives the page an icon link, so browsers do not fall back to `/favicon.ico`, which the app does not serve. Removing the icon risks a 404 console error.
- Unknown routes show Next's built-in English 404 page. That is a known gap (`docs/PLAN.md`, Kept out), not a failure of this feature.
