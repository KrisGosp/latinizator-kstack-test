# Latinizator

One page that turns Bulgarian Cyrillic into the official Latin spelling as you type. See `docs/PLAN.md` for the plan.

## Setup

Node 24.

```
npm ci
npx playwright install chromium webkit
```

## Commands

| Command | Runs |
|---------|------|
| `npm run dev` | Next dev server |
| `npm test` | Vitest, including the layer-boundary test |
| `npm run e2e` | Playwright in four profiles against `next build && next start` on port 3417. Fails if the port is taken. |
| `npm run verify` | lint, `tsc --noEmit`, `npm test`, `npm run build`, `npm run e2e` |
| `npm run verify:live -- <url>` | The same Playwright specs in four profiles against a deployed page, with no local server. Extra arguments go to `playwright test`. |

## Layout

| Folder | Holds | May import |
|--------|-------|------------|
| `src/domain/` | pure transliteration | `domain` |
| `src/platform/` | browser APIs | `platform` |
| `src/ui/` | React client components | `ui`, `platform`, `domain`, packages |
| `src/app/` | Next routes | `app`, `ui`, packages |

`eslint.config.mjs` enforces the table. `tests/architecture.test.ts` proves it.

To drive the built page and save evidence, follow `.claude/skills/verify-latinizator/SKILL.md`.
