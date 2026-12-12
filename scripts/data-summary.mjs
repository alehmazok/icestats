// Prints a summary of public/data/nhl.json as GitHub Actions notices (used by check.yml).
import { readFile } from 'node:fs/promises';
import { teamCity, LOGO_CODES, logoUrl } from '../src/teamCities.js';

const d = JSON.parse(await readFile(new URL('../public/data/nhl.json', import.meta.url), 'utf8'));
const all = d.teams.flatMap((t) => t.players);
const notice = (msg) => console.log(`::notice::${msg}`);

notice(
  `season ${d.season}: ${d.teams.length} teams, ${all.length} players, ` +
    `${all.filter((p) => !p.current).length} not on current roster, ${all.filter((p) => !p.country).length} without birth country`,
);

const careers = Object.entries(d.careers ?? {});
const stints = careers.flatMap(([, c]) => c);
const unknown = [...new Set(stints.map((s) => s.team).filter((name) => !teamCity(name)))];
notice(`careers: ${careers.length} players, ${stints.length} stints, ${careers.filter(([, c]) => !c.length).length} without NHL games`);
notice(`team names without a city: ${unknown.length ? unknown.join(', ') : 'none'}`);

// One well-travelled skater and one goalie, to eyeball the numbers.
const byId = new Map(all.map((p) => [String(p.id), p]));
const sample = (pred) => careers.filter(([id]) => pred(byId.get(id))).sort((a, b) => b[1].length - a[1].length)[0];
for (const [id, c] of [sample((p) => p.position !== 'G'), sample((p) => p.position === 'G')].filter(Boolean)) {
  notice(`${byId.get(id).name}: ${JSON.stringify(c)}`.slice(0, 1500));
}

// Team logos on the career map, including historic teams.
const missing = [];
for (const code of LOGO_CODES) {
  for (const dark of [false, true]) {
    const res = await fetch(logoUrl(code, dark), { method: 'HEAD' }).catch(() => null);
    if (!res?.ok) missing.push(`${code}_${dark ? 'dark' : 'light'} (${res?.status ?? 'error'})`);
  }
}
notice(`logos: ${LOGO_CODES.length} teams, missing: ${missing.length ? missing.join(', ') : 'none'}`);
