// Downloads current NHL rosters from the public NHL API (api-web.nhle.com)
// and writes them to public/data/nhl.json, so the static site needs no CORS proxy.
import { writeFile, mkdir } from 'node:fs/promises';

const API = 'https://api-web.nhle.com/v1';
const OUT = new URL('../public/data/nhl.json', import.meta.url);

// Fallback if the standings endpoint is empty (e.g. offseason).
const FALLBACK_TEAMS = [
  'ANA', 'BOS', 'BUF', 'CAR', 'CBJ', 'CGY', 'CHI', 'COL', 'DAL', 'DET', 'EDM',
  'FLA', 'LAK', 'MIN', 'MTL', 'NJD', 'NSH', 'NYI', 'NYR', 'OTT', 'PHI', 'PIT',
  'SEA', 'SJS', 'STL', 'TBL', 'TOR', 'UTA', 'VAN', 'VGK', 'WPG', 'WSH',
];

async function getJson(url, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'icestats-data-fetch' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i >= attempts) throw new Error(`${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  }
}

const text = (v) => (v && typeof v === 'object' ? v.default : v) ?? null;

async function getTeams() {
  try {
    const { standings = [] } = await getJson(`${API}/standings/now`);
    if (standings.length >= 30) {
      return standings.map((s) => ({
        abbrev: text(s.teamAbbrev),
        name: text(s.teamName),
        commonName: text(s.teamCommonName),
        logo: s.teamLogo,
        conference: s.conferenceName,
        division: s.divisionName,
      }));
    }
  } catch (err) {
    console.warn('standings failed, using fallback list:', err.message);
  }
  return FALLBACK_TEAMS.map((abbrev) => ({
    abbrev,
    name: abbrev,
    commonName: abbrev,
    logo: `https://assets.nhle.com/logos/nhl/svg/${abbrev}_light.svg`,
    conference: null,
    division: null,
  }));
}

function toPlayer(p, group) {
  return {
    id: p.id,
    name: `${text(p.firstName)} ${text(p.lastName)}`,
    number: p.sweaterNumber ?? null,
    position: p.positionCode ?? group,
    country: p.birthCountry ?? null,
    city: text(p.birthCity),
    region: text(p.birthStateProvince),
    birthDate: p.birthDate ?? null,
    headshot: p.headshot ?? null,
  };
}

const teams = await getTeams();
const result = [];
for (const team of teams) {
  try {
    const roster = await getJson(`${API}/roster/${team.abbrev}/current`);
    const players = [
      ...(roster.forwards ?? []).map((p) => toPlayer(p, 'F')),
      ...(roster.defensemen ?? []).map((p) => toPlayer(p, 'D')),
      ...(roster.goalies ?? []).map((p) => toPlayer(p, 'G')),
    ];
    result.push({ ...team, players });
    console.log(`${team.abbrev}: ${players.length} players`);
  } catch (err) {
    console.error(`${team.abbrev}: ${err.message}`);
  }
}

if (result.length < 30) {
  console.error(`Only ${result.length} teams fetched, refusing to write partial data.`);
  process.exit(1);
}

result.sort((a, b) => a.name.localeCompare(b.name));
await mkdir(new URL('.', OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), teams: result }));
console.log(`Wrote ${result.length} teams to ${OUT.pathname}`);
