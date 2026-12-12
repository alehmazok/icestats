// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  API, toPlayer, rosterPlayers, seasonFromDate, getSeason, getTeams, teamPlayers, buildDataset, FALLBACK_TEAMS,
} from '../scripts/nhl-data.mjs';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

// Builds a fake getJson from a { url: response | Error } map; unknown URLs reject like a 404.
function fakeApi(routes) {
  return vi.fn(async (url) => {
    const key = url.replace(API, '');
    if (!(key in routes)) throw new Error(`${url}: HTTP 404`);
    const value = routes[key];
    if (value instanceof Error) throw value;
    return structuredClone(value);
  });
}

const rosterEntry = (id, first, last, country, extra = {}) => ({
  id,
  firstName: { default: first },
  lastName: { default: last },
  sweaterNumber: id % 100,
  positionCode: 'C',
  birthCountry: country,
  birthCity: { default: 'City' + id },
  birthDate: '2000-01-01',
  headshot: `https://example.test/${id}.png`,
  ...extra,
});

describe('toPlayer', () => {
  it('flattens localized fields from a roster entry', () => {
    const p = toPlayer(rosterEntry(8478402, 'Connor', 'McDavid', 'CAN', { birthStateProvince: { default: 'Ontario' } }), 'F');
    expect(p).toEqual({
      id: 8478402,
      name: 'Connor McDavid',
      number: 2,
      position: 'C',
      country: 'CAN',
      city: 'City8478402',
      region: 'Ontario',
      birthDate: '2000-01-01',
      headshot: 'https://example.test/8478402.png',
    });
  });

  it('accepts club-stats/landing shapes (playerId, position) and falls back to the group', () => {
    expect(toPlayer({ playerId: 5, firstName: { default: 'A' }, lastName: { default: 'B' }, position: 'G' }, 'F'))
      .toMatchObject({ id: 5, position: 'G', number: null, country: null, city: null });
    expect(toPlayer({ id: 6, firstName: 'A', lastName: 'B' }, 'D')).toMatchObject({ name: 'A B', position: 'D' });
  });
});

describe('rosterPlayers', () => {
  it('joins forwards, defensemen and goalies and tolerates a missing roster', () => {
    const roster = {
      forwards: [rosterEntry(1, 'F', 'One', 'CAN', { positionCode: undefined })],
      defensemen: [rosterEntry(2, 'D', 'Two', 'SWE', { positionCode: undefined })],
      goalies: [rosterEntry(3, 'G', 'Three', 'FIN', { positionCode: undefined })],
    };
    expect(rosterPlayers(roster).map((p) => p.position)).toEqual(['F', 'D', 'G']);
    expect(rosterPlayers(null)).toEqual([]);
  });
});

describe('season', () => {
  it('derives the season from the date, switching in July', () => {
    expect(seasonFromDate(new Date('2026-12-12T00:00:00Z'))).toBe('20262027');
    expect(seasonFromDate(new Date('2027-03-01T00:00:00Z'))).toBe('20262027');
    expect(seasonFromDate(new Date('2027-07-01T00:00:00Z'))).toBe('20272028');
  });

  it('uses the latest season from /season, else the date', async () => {
    expect(await getSeason(fakeApi({ '/season': [20242025, 20262027, 20252026] }))).toBe('20262027');
    expect(await getSeason(fakeApi({}), new Date('2026-10-01T00:00:00Z'))).toBe('20262027');
  });
});

describe('getTeams', () => {
  it('maps standings to teams', async () => {
    const standings = Array.from({ length: 32 }, (_, i) => ({
      teamAbbrev: { default: `T${i}` },
      teamName: { default: `Team ${i}` },
      teamCommonName: { default: `Common ${i}` },
      teamLogo: `logo${i}.svg`,
      conferenceName: 'Western',
      divisionName: 'Pacific',
    }));
    const teams = await getTeams(fakeApi({ '/standings/now': { standings } }));
    expect(teams).toHaveLength(32);
    expect(teams[0]).toEqual({
      abbrev: 'T0', name: 'Team 0', commonName: 'Common 0', logo: 'logo0.svg', conference: 'Western', division: 'Pacific',
    });
  });

  it('falls back to the static list when standings are empty or fail', async () => {
    expect(await getTeams(fakeApi({ '/standings/now': { standings: [] } }))).toHaveLength(FALLBACK_TEAMS.length);
    const teams = await getTeams(fakeApi({}));
    expect(teams.map((t) => t.abbrev)).toEqual(FALLBACK_TEAMS);
    expect(teams[0].logo).toContain('ANA_light.svg');
  });
});

describe('teamPlayers', () => {
  const routes = {
    '/roster/VAN/current': {
      forwards: [rosterEntry(1, 'Elias', 'Pettersson', 'SWE')],
      goalies: [rosterEntry(2, 'Thatcher', 'Demko', 'USA', { positionCode: 'G' })],
    },
    // Season roster also has a goalie who was sent down to the AHL.
    '/roster/VAN/20262027': {
      forwards: [rosterEntry(1, 'Elias', 'Pettersson', 'SWE')],
      goalies: [rosterEntry(2, 'Thatcher', 'Demko', 'USA', { positionCode: 'G' }), rosterEntry(3, 'Nikita', 'Tolopilo', 'BLR', { positionCode: 'G' })],
    },
    // Club stats also include a skater who was traded away and is on no roster list.
    '/club-stats/VAN/20262027/2': {
      skaters: [
        { playerId: 1, gamesPlayed: 30, positionCode: 'C', firstName: { default: 'Elias' }, lastName: { default: 'Pettersson' } },
        { playerId: 4, gamesPlayed: 12, positionCode: 'D', headshot: 'h4.png', firstName: { default: 'Traded' }, lastName: { default: 'Away' } },
      ],
      goalies: [{ playerId: 3, gamesPlayed: 2, firstName: { default: 'Nikita' }, lastName: { default: 'Tolopilo' } }],
    },
    '/player/4/landing': { playerId: 4, birthCountry: 'CZE', birthCity: { default: 'Brno' }, sweaterNumber: 44 },
  };

  it('merges current roster, season roster and club stats without duplicates', async () => {
    const players = await teamPlayers(fakeApi(routes), 'VAN', '20262027');
    const byId = Object.fromEntries(players.map((p) => [p.id, p]));

    expect(players.map((p) => p.id).sort()).toEqual([1, 2, 3, 4]);
    expect(byId[1]).toMatchObject({ current: true, gamesPlayed: 30, country: 'SWE' });
    expect(byId[2]).toMatchObject({ current: true, gamesPlayed: 0 });
    expect(byId[3]).toMatchObject({ name: 'Nikita Tolopilo', country: 'BLR', current: false, gamesPlayed: 2, position: 'G' });
    expect(byId[4]).toMatchObject({
      name: 'Traded Away', country: 'CZE', city: 'Brno', number: 44, position: 'D', headshot: 'h4.png', current: false, gamesPlayed: 12,
    });
  });

  it('fetches each player page once across teams via the shared cache', async () => {
    const getJson = fakeApi(routes);
    const cache = new Map();
    await teamPlayers(getJson, 'VAN', '20262027', cache);
    await teamPlayers(getJson, 'VAN', '20262027', cache);
    expect(getJson.mock.calls.filter(([url]) => url.endsWith('/player/4/landing'))).toHaveLength(1);
  });

  it('still works with only the current roster', async () => {
    const players = await teamPlayers(fakeApi({ '/roster/VAN/current': routes['/roster/VAN/current'] }), 'VAN', '20262027');
    expect(players).toHaveLength(2);
    expect(players.every((p) => p.current)).toBe(true);
  });

  it('keeps a traded player with an unknown country if the player page fails', async () => {
    const { ['/player/4/landing']: _, ...rest } = routes;
    const players = await teamPlayers(fakeApi(rest), 'VAN', '20262027');
    expect(players.find((p) => p.id === 4)).toMatchObject({ name: 'Traded Away', country: null });
  });

  it('fails when the current roster is unavailable', async () => {
    await expect(teamPlayers(fakeApi({}), 'VAN', '20262027')).rejects.toThrow('404');
  });
});

describe('buildDataset', () => {
  const now = new Date('2026-12-12T06:00:00Z');
  const routesFor = (abbrevs) => {
    const r = { '/season': [20262027] };
    for (const a of abbrevs) r[`/roster/${a}/current`] = { forwards: [rosterEntry(abbrevs.indexOf(a) + 1, a, 'Player', 'CAN')] };
    return r;
  };

  it('builds a sorted dataset from all teams', async () => {
    const data = await buildDataset(fakeApi(routesFor(FALLBACK_TEAMS)), { now });
    expect(data.season).toBe('20262027');
    expect(data.updatedAt).toBe(now.toISOString());
    expect(data.teams).toHaveLength(32);
    const names = data.teams.map((t) => t.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('refuses to publish when too many teams fail', async () => {
    expect(await buildDataset(fakeApi(routesFor(FALLBACK_TEAMS.slice(0, 29))), { now })).toBeNull();
  });
});
