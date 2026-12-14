# Latinizator verification map

This directory is the maintained source for verifying what a Latinizator user sees. Read the index, then use the matching feature file as the recipe.

## Baseline preconditions

- Run Launch from [SKILL.md](../SKILL.md). The page is at the `url` that Launch prints, `http://127.0.0.1:3418` by default.
- Doctor reports `healthy`.
- For a deployed page, skip Launch and Doctor and pass `--url <url>` to Drive ([Live target](../SKILL.md#live-target)).
- Never drive an instance this run did not launch.
- The page has no stored data. Every visit starts empty.

## Driving conventions

- Drive every feature in all four profiles: `Desktop Chrome`, `Pixel 7`, `Desktop Safari`, `iPhone 14`.
- Prefer ARIA roles and accessible names over CSS selectors or DOM position.
- Treat quoted Bulgarian strings as exact. Compare them character for character.
- Run browser actions through `drive.mjs --pr <label> --feature <id>`.

## Proof and skip reporting

- Proof is the transcript plus a screenshot and an ARIA snapshot per profile, under `artifacts/verify/<pr>/`.
- Any console error or uncaught page error fails the feature.
- Report a profile that could not run with the command and the error. Do not count it as verified through another profile.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior, then exactly four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with drive.mjs`, `Gotchas`.

## Features

- [Page](./page.md) (`page`) covers the heading, the document title, and `lang="bg"`.
- [Transliterate](./transliterate.md) (`transliterate`) covers the two labelled boxes, every CSV row typed key by key, and the two-line case checked after each key.
- [Copy](./copy.md) (`copy`) covers the `Копирай` button, a real keyboard paste in Chromium, the recorded copy in WebKit, the `execCommand` fallback, the failure status, and the status clearing.
