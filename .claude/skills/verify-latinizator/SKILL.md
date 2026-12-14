---
name: verify-latinizator
description: Launch the Latinizator Next.js page as a local production build (or point at a deployed URL), drive it in the four Playwright profiles (Desktop Chrome, Pixel 7, Desktop Safari, iPhone 14), and save screenshots plus a transcript as proof. Use to prove a Latinizator change works in the real page, for a PR's Live box, or when asked to run or screenshot the app.
---

# Verify Latinizator

Latinizator is one web page. A user opens `/`, and everything they touch is on that page. This skill runs the production build on a port the run owns, drives it in real Chromium and WebKit, and writes evidence under `artifacts/verify/<pr>/` (git-ignored).

All commands run from the repo root. Helpers live in `.claude/skills/verify-latinizator/scripts/`; below, `$S` stands for that folder. Run every step in order, and run Cleanup even when a step fails.

Prerequisites, once per checkout: `npm ci` and `npx playwright install chromium webkit`.

## Launch

```
node .claude/skills/verify-latinizator/scripts/launch.mjs [--port 3418]
```

- Refuses with exit 1 if this run already has a server recorded, or if the port is taken by anything. It never reuses a server it did not start. Pick another `--port` instead of stopping someone else's process.
- Runs `next build`, then starts `next start --hostname 127.0.0.1 --port <port>` detached, with output in `.verify/server.log`.
- Records `{ pid, port, url, head, buildId, log, startedAt }` in `.verify/server.json`.
- Ready when it prints `ready: http://127.0.0.1:<port> pid <pid> build <id> head <sha>`. It waits for `GET /` to return 200 with an `<h1>`, not just an open port. Exit 1 with the log path if not ready in 60 s.
- Port 3417 belongs to `npm run e2e`, so the default 3418 lets both run side by side.

## Doctor

```
node .claude/skills/verify-latinizator/scripts/doctor.mjs
```

Read-only. Exit 0 only when all four hold. Run it after Launch and whenever anything looks off.

- `process alive`: the recorded pid exists.
- `port owned by our process`: the only listener on the port is the recorded pid.
- `serving the recorded build`: `.next/BUILD_ID` still equals the launched build. A `next build` since Launch makes this fail, so relaunch after rebuilding.
- `GET / returns the page`: HTTP 200 with an `<h1>`.

On `unhealthy`, run Cleanup, then Launch.

## Drive

```
node .claude/skills/verify-latinizator/scripts/drive.mjs --pr <label> [--feature page|transliterate|copy] [--url <url>]
```

- `--pr` names the evidence folder, for example `pr1`. Required.
- `--feature` picks a recipe from [features/](features/README.md). Default `page`.
- `--url` drives a deployed page instead of the server Launch recorded. See [Live target](#live-target).
- Drives each profile in its own fresh browser: `Desktop Chrome` and `Pixel 7` in Chromium, `Desktop Safari` and `iPhone 14` in WebKit. These are the same Playwright device names that `playwright.config.ts` uses.
- Finds elements by role (`getByRole("heading", { level: 1 })`) and attributes (`html[lang]`), never by position.
- Exit 0 only when every check passes in every profile. A failure prints `FAIL <check>` and the observed values.

For a feature with no recipe in `drive.mjs` yet, add one to its `drives` table that follows the feature file's steps, then run it here.

## Live target

To check a deployed page, such as the Vercel production deploy of `main`, skip Launch, Doctor and Cleanup.

```
node .claude/skills/verify-latinizator/scripts/drive.mjs --pr <label>-live --url <url> --feature <id>
npm run verify:live -- <url>
```

- Drive with `--url` runs the same recipes against `<url>` and needs no recorded server. The transcript records `build: deployed` and the local git head, which is not proof of what the deploy runs. Check the deploy's commit status first (`gh api repos/<owner>/<repo>/commits/<sha>/status`).
- The four profiles give the desktop and mobile screenshots: `<feature>-desktop-chrome.png` and `<feature>-desktop-safari.png` at 1280x720, `<feature>-pixel-7.png` and `<feature>-iphone-14.png` at phone sizes.
- `npm run verify:live -- <url>` runs every Playwright spec in `tests/e2e/` in the four profiles against the URL, with no local server. It covers every CSV row (which include the five inputs from section 3 of `docs/PROJECT.md`), the two-line case, the page text, the copy checks, and the perf budgets.
- Use a separate `--pr` label such as `pr3-live`, so the live evidence does not overwrite the local run.

## Evidence

Drive writes to `artifacts/verify/<pr>/`:

- `transcript-<feature>.md`: url, git head, build id, then per profile the action taken, the observed values as JSON, each check as `PASS` or `FAIL`, and a final `RESULT PASS` or `RESULT FAIL`.
- `<feature>-<profile>.png`: full-page screenshot.
- `<feature>-<profile>.aria.txt`: ARIA snapshot of the page.

Proof standards:

- Drive the built page through a real browser, the way a user reaches it. No test-only routes, no setting component state directly.
- Record the action and the resulting state, not only the final screen.
- Console errors and uncaught page errors count as failures.
- Mock only where a production boundary already isolates the system. Clipboard checks in WebKit spy on `navigator.clipboard.writeText`, because headless WebKit cannot read or paste the clipboard (see `docs/PLAN.md`, Copy behavior).
- The PR body quotes the transcript's observed values, so a reviewer does not need the local files.

## Cleanup

```
node .claude/skills/verify-latinizator/scripts/cleanup.mjs
```

- Stops only the recorded pid, and only while it still listens on the recorded port, plus its child processes (`taskkill /PID <pid> /T /F` on Windows, its process group on macOS and Linux). Never kills by process name.
- Waits until the port is free, then deletes `.verify/server.json`. Exit 1 if the port is still taken, without touching anything else.
- Leaves `artifacts/verify/` alone. Evidence survives Cleanup.
- Safe to run twice. With no server recorded it prints `nothing to clean`.

## Gotchas

- `npm run e2e` and Launch both run `next build` into `.next/`. Do not run them at the same time, and relaunch after any build so Doctor's build check passes.
- `.verify/` and `artifacts/` are git-ignored. Do not commit them.
- Maintain the map with `/pstack:maintain-verification-skill` as features land.
