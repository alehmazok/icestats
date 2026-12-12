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

async function getSeason() {
  try {
    const seasons = await getJson(`${API}/season`);
    if (Array.isArray(seasons) && seasons.length) return String(Math.max(...seasons));
  } catch (err) {
    console.warn('season list failed, guessing from date:', err.message);
  }
  const now = new Date();
  const y = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${y}${y + 1}`;
}

function toPlayer(p, group) {
  return {
    id: p.id ?? p.playerId,
    name: `${text(p.firstName)} ${text(p.lastName)}`,
    number: p.sweaterNumber ?? null,
    position: p.positionCode ?? p.position ?? group,
    country: p.birthCountry ?? null,
    city: text(p.birthCity),
    region: text(p.birthStateProvince),
    birthDate: p.birthDate ?? null,
    headshot: p.headshot ?? null,
  };
}

const rosterPlayers = (roster) => [
  ...(roster?.forwards ?? []).map((p) => toPlayer(p, 'F')),
  ...(roster?.defensemen ?? []).map((p) => toPlayer(p, 'D')),
  ...(roster?.goalies ?? []).map((p) => toPlayer(p, 'G')),
];

const optional = (url) =>
  getJson(url).catch((err) => {
    console.warn(`  skipped ${err.message}`);
    return null;
  });

// Everyone connected to the team this season:
//  - the current NHL roster (/roster/{team}/current),
//  - the season roster (/roster/{team}/{season}), which keeps players sent down to the AHL,
//  - everyone who has played a regular-season game for the team (/club-stats), incl. traded players.
// Players are flagged `current` if they are on the current roster, and carry games played.
const landingCache = new Map();
async function teamPlayers(abbrev, season) {
  const current = rosterPlayers(await getJson(`${API}/roster/${abbrev}/current`));
  const seasonRoster = rosterPlayers(await optional(`${API}/roster/${abbrev}/${season}`));
  const stats = await optional(`${API}/club-stats/${abbrev}/${season}/2`);

  const byId = new Map();
  for (const p of [...current, ...seasonRoster]) if (!byId.has(p.id)) byId.set(p.id, p);
  const currentIds = new Set(current.map((p) => p.id));

  const games = new Map();
  for (const [list, group] of [[stats?.skaters, 'F'], [stats?.goalies, 'G']]) {
    for (const s of list ?? []) {
      const id = s.playerId ?? s.id;
      games.set(id, (games.get(id) ?? 0) + (s.gamesPlayed ?? 0));
      if (byId.has(id)) continue;
      // Not on any roster list (e.g. traded away): get birthplace from the player page.
      if (!landingCache.has(id)) landingCache.set(id, await optional(`${API}/player/${id}/landing`));
      const landing = landingCache.get(id);
      byId.set(id, toPlayer({ ...s, ...(landing ?? {}), id }, group));
    }
  }

  return [...byId.values()].map((p) => ({
    ...p,
    current: currentIds.has(p.id),
    gamesPlayed: games.get(p.id) ?? 0,
  }));
}

const season = await getSeason();
console.log(`Season ${season}`);
const teams = await getTeams();
const result = [];
for (const team of teams) {
  try {
    const players = await teamPlayers(team.abbrev, season);
    result.push({ ...team, players });
    const extra = players.filter((p) => !p.current).length;
    console.log(`${team.abbrev}: ${players.length} players (${extra} not on current roster)`);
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
await writeFile(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), season, teams: result }));
console.log(`Wrote ${result.length} teams to ${OUT.pathname}`);
