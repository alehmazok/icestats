# IceStats

Where do NHL players come from? A world map plus a list of NHL teams. Pick a team, and the countries where its players were born are shaded by player count. Click a country to see its players with photos.

Live site: https://alehmazok.github.io/icestats/

## Features

- Choropleth world map with World / North America / Europe views, plus a ranked country list.
- Whole-league view or any single team, with teams grouped by division.
- Includes everyone who played for or was on the team's roster this season, including players sent down to the AHL or traded. A "Current roster only" toggle limits the view to today's roster.
- Player cards show the headshot, number, position, birthplace and games played this season.
- Career map: click a player card, or find a player with the search box, to see their NHL career on a map of North America, with their headshot. Each team's city is a circle with the team's logo (of that era, e.g. the Atlanta Thrashers), sized by games played for that team, arrows connect the cities in the order the player moved, and a callout shows the stats with that team (G / A / P / +/− for skaters, W / GAA / SV% / SO for goalies). A table below lists every stint with the team's logo. Cities that are very close (Anaheim and Los Angeles, the New York teams) are nudged apart, with a thin line to the real location.
- Shareable links: the selected team, country and player are kept in the URL hash (for example `#team=EDM&country=CAN&player=8478402`), so a view survives reloads, can be shared, and the browser back button steps back through it.
- UI in English and Russian. The default comes from the browser language (Russian for `ru`/`be`/`uk`, English otherwise), and the RU / EN switch remembers the choice. Strings live in `src/i18n.js`.
- Light, dark and auto (system) themes.

## Data

Rosters come from the public NHL API (`api-web.nhle.com`). The API sends no CORS headers, so the browser never calls it directly. Instead, `scripts/fetch-data.mjs` downloads everything ahead of time into `public/data/nhl.json`, and the site reads that static file.

For each team the script merges these sources:

- `/v1/standings/now`: the team list, with a built-in fallback list.
- `/v1/roster/{TEAM}/current`: the current roster.
- `/v1/roster/{TEAM}/{SEASON}`: the season roster, which keeps players sent down to the AHL.
- `/v1/club-stats/{TEAM}/{SEASON}/2`: everyone who has played a regular-season game for the team, with games played.
- `/v1/player/{ID}/landing`: the birthplace of players missing from the roster lists, such as traded players, and every player's career (`seasonTotals`, NHL regular season only). Careers are stored in `careers` keyed by player id, as stints of consecutive seasons with one team.

Career stats name teams as they were called at the time (for example "Atlanta Thrashers"). `src/teamCities.js` maps these names to arena coordinates and logo files on `assets.nhle.com`, including relocated and renamed franchises (former names use the NHL's era-specific logo files, such as `ATL_19992000-20102011`). The PR check prints any team name that has no city yet.

The data logic lives in `scripts/nhl-data.mjs`. The script refuses to write the file if fewer than 30 teams were fetched.

## Local development

```bash
npm install
npm run fetch-data   # download rosters into public/data/nhl.json
npm run dev
```

## Tests

```bash
npm test             # single run
npm run test:watch
```

Vitest tests live in `tests/` and cover:

- the data pipeline, run against a fake NHL API;
- the color scale, plural forms, country codes and translations;
- the app UI in jsdom.

They run in CI on every pull request and before every deploy.

## Deployment

The GitHub Action `.github/workflows/deploy.yml` runs on every push to `main` and daily at 09:00 UTC. It runs the tests, downloads fresh rosters, builds the site and publishes it to GitHub Pages.

`.github/workflows/check.yml` runs on pull requests. It runs the tests, fetches real data, prints a data summary and builds the site.

GitHub Pages must be enabled once under Settings → Pages → Source: **GitHub Actions**.
