# AGENTS.md

Guidance for AI coding agents working on IceStats. Human-facing docs live in [README.md](README.md).

IceStats is a static web app: a world map that shades the countries NHL players were born in, for the whole league or one team. React 18 + Vite, map drawn with d3-geo over world-atlas (110m) TopoJSON. Hosted on GitHub Pages at `/icestats/`.

## Commands

Node 22 (same as CI).

```bash
npm ci                 # install exact deps from package-lock.json
npm test               # Vitest, single run (what CI runs)
npm run test:watch     # Vitest watch mode
npx vitest run tests/nhl-data.test.js   # one file
npx vitest run -t "shows the whole league"   # one test by name
npm run build          # production build into dist/
npm run dev            # dev server; needs public/data/nhl.json
npm run fetch-data     # download real data into public/data/nhl.json (needs network access to api-web.nhle.com)
```

Before opening a PR, `npm test` and `npm run build` must pass.

## Project layout

- `scripts/nhl-data.mjs`: pure data logic (team list, roster merging, season detection). The HTTP getter `getJson` is injected, so it runs offline in tests.
- `scripts/fetch-data.mjs`: thin CLI wrapper that calls `buildDataset` with a real `fetch` and writes `public/data/nhl.json`.
- `src/App.jsx`: app shell, team list, filters, country ranking, player cards. Loads `${import.meta.env.BASE_URL}data/nhl.json`.
- `src/WorldMap.jsx`: SVG choropleth and region presets (`REGIONS`).
- `src/CareerMap.jsx`: a player's NHL career on a North America map (circles by games, route, callouts, stint table). `src/teamCities.js`: team name → city coordinates and logo code, including relocated and historic teams. `src/Avatar.jsx`: headshot with initials fallback. `src/spread.js`: nudges overlapping city circles apart (e.g. Anaheim and Los Angeles).
- `src/route.js`: the selected team, country and player in the URL hash (`useRoute`, `parseRoute`, `formatRoute`). Hash, not path, because GitHub Pages has no SPA fallback.
- `src/i18n.js`: all UI strings (`STRINGS.ru`, `STRINGS.en`), language detection, `useLang` hook.
- `src/format.js`: Russian plural forms. `src/countries.js`: ISO alpha-3 / numeric codes, localized country names, flags. `src/scale.js`: color scale. `src/theme.js`: auto/light/dark theme hook.
- `src/styles.css`: all styles; colors come from CSS variables per theme.
- `tests/`: Vitest suites (`*.test.js`, `*.test.jsx`), jsdom environment, setup in `tests/setup.js`.
- `.github/workflows/check.yml`: PR check (tests, real data fetch, data summary, build). `deploy.yml`: on push to `main` and daily 09:00 UTC, tests, fetch, build, deploy to Pages.

## Data flow

The NHL API (`api-web.nhle.com`) sends no CORS headers, so the browser never calls it. Data is prefetched in CI by `scripts/fetch-data.mjs` into `public/data/nhl.json`, which is gitignored and must never be committed. The site reads only that static file. The dataset shape is `{ updatedAt, season, teams: [{ abbrev, name, logo, division, players: [...] }] }`; see `toPlayer` in `scripts/nhl-data.mjs` and the `DATA` fixture in `tests/app.test.jsx`.

"Players of a team" means everyone who played for or was rostered by it this season, not only today's roster. Players carry a `current` flag, and the UI has a "current roster only" toggle. Keep that behaviour when changing the pipeline.

`buildDataset` refuses to produce a dataset with fewer than 30 teams. Do not lower that guard to make a fetch pass.

## Code style

- Plain JavaScript (ES modules, no TypeScript), React function components and hooks.
- 2-space indent, single quotes, semicolons, trailing commas in multi-line literals. No linter or formatter is configured, so match the surrounding code.
- Keep data logic pure and testable in `scripts/nhl-data.mjs` (or small `src/*.js` helpers), with I/O at the edges.
- No new runtime dependencies without a clear reason; the bundle is meant to stay small.
- Use theme CSS variables for colors, never hard-coded colors that break dark mode.

## Internationalization

The UI is Russian and English. Every user-visible string goes in `src/i18n.js` under both `ru` and `en`; `tests/i18n.test.js` checks the two stay in sync. Russian counts use `pluralForm` from `src/format.js` (one / few / many). Country names come from `countryName(a3, lang)`. The default language is Russian for `ru`/`be`/`uk` browsers, English otherwise.

## Testing

- Every change ships with new or updated tests.
- Data pipeline: test `scripts/nhl-data.mjs` with a fake `getJson` that returns canned API responses (see `tests/nhl-data.test.js`). Never hit the network in tests.
- UI: render `App` with `@testing-library/react` and stub `fetch` with `vi.stubGlobal` to return a fixture dataset (see `tests/app.test.jsx`). `tests/setup.js` mocks `matchMedia` and clears `localStorage` between tests.

## Sandbox limits

Cloud agent sandboxes usually cannot reach `api-web.nhle.com` or `assets.nhle.com` (logos, headshots). Do not try to work around it.

- To run the app locally, write a small mock `public/data/nhl.json` by hand (shape above) and `npm run dev`. Delete it or leave it, it is gitignored.
- To check real data, rely on `check.yml` in the PR: it fetches live data and prints a `::notice::` summary (teams, players, players missing a birth country). Add more `::notice::` lines there if a change needs to be verified against real data, and read them from the check run's annotations.

## Git and PR rules

- The repository language is English: code, comments, commits, PR titles and descriptions, README. Only the app UI is bilingual.
- Never push to `main`. All changes go through a pull request from a feature branch.
- Keep PRs focused on one change. Describe what changed and how it was tested.
- Update `README.md` when a user-visible feature, command or data source changes.
- Never commit `public/data/`, `dist/` or `node_modules/`.
