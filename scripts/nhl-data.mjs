// Pure helpers for scripts/fetch-data.mjs. The HTTP getter is injected so they can be tested offline.

export const API = 'https://api-web.nhle.com/v1';

// Fallback if the standings endpoint is empty (e.g. offseason).
export const FALLBACK_TEAMS = [
  'ANA', 'BOS', 'BUF', 'CAR', 'CBJ', 'CGY', 'CHI', 'COL', 'DAL', 'DET', 'EDM',
  'FLA', 'LAK', 'MIN', 'MTL', 'NJD', 'NSH', 'NYI', 'NYR', 'OTT', 'PHI', 'PIT',
  'SEA', 'SJS', 'STL', 'TBL', 'TOR', 'UTA', 'VAN', 'VGK', 'WPG', 'WSH',
];

// The NHL API wraps localized strings as { default: '...' }.
export const text = (v) => (v && typeof v === 'object' ? v.default : v) ?? null;

export function toPlayer(p, group) {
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

export const rosterPlayers = (roster) => [
  ...(roster?.forwards ?? []).map((p) => toPlayer(p, 'F')),
  ...(roster?.defensemen ?? []).map((p) => toPlayer(p, 'D')),
  ...(roster?.goalies ?? []).map((p) => toPlayer(p, 'G')),
];

// Season id like '20262027'. A new season is assumed to start in July.
export function seasonFromDate(date) {
  const y = date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
  return `${y}${y + 1}`;
}

export async function getSeason(getJson, now = new Date()) {
  try {
    const seasons = await getJson(`${API}/season`);
    if (Array.isArray(seasons) && seasons.length) return String(Math.max(...seasons));
  } catch (err) {
    console.warn('season list failed, guessing from date:', err.message);
  }
  return seasonFromDate(now);
}

export async function getTeams(getJson) {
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

// Everyone connected to the team this season:
//  - the current NHL roster (/roster/{team}/current), which is required,
//  - the season roster (/roster/{team}/{season}), which keeps players sent down to the AHL,
//  - everyone who has played a regular-season game for the team (/club-stats), incl. traded players.
// Players are flagged `current` if they are on the current roster, and carry games played.
export async function teamPlayers(getJson, abbrev, season, landingCache = new Map()) {
  const optional = (url) =>
    getJson(url).catch((err) => {
      console.warn(`  skipped ${err.message}`);
      return null;
    });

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
      byId.set(id, toPlayer({ ...s, ...(landingCache.get(id) ?? {}), id }, group));
    }
  }

  return [...byId.values()].map((p) => ({
    ...p,
    current: currentIds.has(p.id),
    gamesPlayed: games.get(p.id) ?? 0,
  }));
}

// NHL regular-season career from a player landing page, as chronological stints:
// consecutive seasons with the same team are merged. Team names are the API's English
// names of that time (e.g. 'Atlanta Thrashers'), mapped to cities in src/teamCities.js.
// Goalies also get wins, losses, shutouts, goals/shots against and minutes (for GAA / SV%).
export function careerFromLanding(landing) {
  const rows = (landing?.seasonTotals ?? [])
    .filter((s) => s.leagueAbbrev === 'NHL' && s.gameTypeId === 2)
    .sort((a, b) => a.season - b.season || (a.sequence ?? 0) - (b.sequence ?? 0));
  const stints = [];
  for (const s of rows) {
    const team = text(s.teamName);
    let stint = stints.at(-1);
    if (!stint || stint.team !== team) {
      stint = { team, from: s.season, to: s.season, gp: 0, g: 0, a: 0, pts: 0, pm: 0, pim: 0 };
      stints.push(stint);
    }
    stint.to = s.season;
    const add = (key, v) => (stint[key] = (stint[key] ?? 0) + (v ?? 0));
    add('gp', s.gamesPlayed);
    add('g', s.goals);
    add('a', s.assists);
    add('pts', s.points);
    add('pm', s.plusMinus);
    add('pim', s.pim);
    if (s.wins != null || s.savePctg != null) {
      add('w', s.wins);
      add('l', s.losses);
      add('otl', s.otLosses);
      add('so', s.shutouts);
      add('ga', s.goalsAgainst);
      add('sa', s.shotsAgainst);
      // Minutes played, derived from GAA so the unit of timeOnIce does not matter.
      const ga = s.goalsAgainst ?? 0;
      add('min', s.goalsAgainstAvg > 0 ? Math.round((ga * 60) / s.goalsAgainstAvg) : 0);
    }
  }
  return stints;
}

// Runs fn over items with at most `limit` calls in flight.
async function pool(items, limit, fn) {
  const queue = [...items];
  const worker = async () => {
    while (queue.length) await fn(queue.shift());
  };
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, worker));
}

// Careers for all players, keyed by player id. Reuses landing pages already fetched.
export async function getCareers(getJson, ids, landingCache = new Map(), concurrency = 6) {
  const careers = {};
  await pool(ids, concurrency, async (id) => {
    if (!landingCache.get(id)) {
      landingCache.set(id, await getJson(`${API}/player/${id}/landing`).catch((err) => {
        console.warn(`  skipped ${err.message}`);
        return null;
      }));
    }
    const landing = landingCache.get(id);
    if (landing) careers[id] = careerFromLanding(landing);
  });
  return careers;
}

// Fetches every team; returns null if too few teams succeeded to publish.
export async function buildDataset(getJson, { minTeams = 30, now = new Date() } = {}) {
  const season = await getSeason(getJson, now);
  console.log(`Season ${season}`);
  const teams = await getTeams(getJson);
  const landingCache = new Map();
  const result = [];
  for (const team of teams) {
    try {
      const players = await teamPlayers(getJson, team.abbrev, season, landingCache);
      result.push({ ...team, players });
      const extra = players.filter((p) => !p.current).length;
      console.log(`${team.abbrev}: ${players.length} players (${extra} not on current roster)`);
    } catch (err) {
      console.error(`${team.abbrev}: ${err.message}`);
    }
  }
  if (result.length < minTeams) {
    console.error(`Only ${result.length} teams fetched, refusing to write partial data.`);
    return null;
  }
  result.sort((a, b) => a.name.localeCompare(b.name));
  const ids = [...new Set(result.flatMap((t) => t.players.map((p) => p.id)))];
  const careers = await getCareers(getJson, ids, landingCache);
  console.log(`Careers: ${Object.keys(careers).length} of ${ids.length} players`);
  return { updatedAt: now.toISOString(), season, teams: result, careers };
}
