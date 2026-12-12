import { describe, it, expect } from 'vitest';
import { teamCity, careerPlaces, gaa, savePct, seasonRange, logoUrl, LOGO_CODES } from '../src/teamCities.js';
import { teamsWord } from '../src/format.js';

const stint = (team, from, gp, extra = {}) => ({ team, from, to: from, gp, g: 1, a: 1, pts: 2, pm: 0, pim: 0, ...extra });

describe('teamCity', () => {
  it('finds cities by API team name, ignoring accents and case', () => {
    expect(teamCity('Montréal Canadiens')).toMatchObject({ key: 'MTL', en: 'Montreal' });
    expect(teamCity('montreal canadiens').key).toBe('MTL');
    expect(teamCity('Atlanta Thrashers').key).toBe('ATL');
    expect(teamCity('Winnipeg Jets').key).toBe('WPG');
    expect(teamCity('Phoenix Coyotes').key).toBe(teamCity('Arizona Coyotes').key);
    expect(teamCity('Utah Hockey Club').key).toBe(teamCity('Utah Mammoth').key);
    expect(teamCity('Springfield Isotopes')).toBeNull();
  });

  it('gives each team name the logo of its era', () => {
    expect(teamCity('Atlanta Thrashers').logo).toBe('ATL_19992000-20102011');
    expect(teamCity('Phoenix Coyotes').logo).toBe('PHX_20032004-20132014');
    expect(teamCity('Arizona Coyotes').logo).toBe('ARI');
    expect(LOGO_CODES).toContain('HFD_19921993-19961997');
    expect(logoUrl('EDM', true)).toBe('https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg');
  });

  it('places every city inside North America', () => {
    for (const name of ['Vancouver Canucks', 'Florida Panthers', 'Edmonton Oilers', 'Boston Bruins']) {
      const [lon, lat] = teamCity(name).lonlat;
      expect(lon).toBeGreaterThan(-126);
      expect(lon).toBeLessThan(-66);
      expect(lat).toBeGreaterThan(25);
      expect(lat).toBeLessThan(55);
    }
  });
});

describe('careerPlaces', () => {
  it('groups stints by city in order of first visit and builds the route', () => {
    const { places, route, unknown } = careerPlaces([
      stint('Phoenix Coyotes', 20082009, 50),
      stint('Arizona Coyotes', 20142015, 30),
      stint('Boston Bruins', 20152016, 20),
      stint('Springfield Isotopes', 20162017, 5),
      stint('Arizona Coyotes', 20172018, 10),
    ]);
    expect(route).toEqual(['ARI', 'BOS', 'ARI']);
    expect(places.map((p) => [p.key, p.order, p.totals.gp, p.stints.length])).toEqual([
      ['ARI', 1, 90, 3],
      ['BOS', 2, 20, 1],
    ]);
    expect(places[0]).toMatchObject({ team: 'Arizona Coyotes', logo: 'ARI' });
    expect(places[0].totals.from).toBeUndefined();
    expect(unknown.map((s) => s.team)).toEqual(['Springfield Isotopes']);
  });

  it('handles an empty career', () => {
    expect(careerPlaces(undefined)).toEqual({ places: [], route: [], unknown: [] });
  });
});

describe('helpers', () => {
  it('computes goalie rates', () => {
    expect(gaa({ ga: 100, min: 3000 })).toBe(2);
    expect(gaa({ ga: 0, min: 0 })).toBeNull();
    expect(savePct({ ga: 90, sa: 1000 })).toBeCloseTo(0.91);
    expect(savePct({})).toBeNull();
  });

  it('formats season ranges', () => {
    expect(seasonRange(20192020, 20212022)).toBe('2019–22');
    expect(seasonRange(20192020, 20192020)).toBe('2019–20');
  });

  it('declines "team" in Russian', () => {
    expect([1, 2, 5, 21].map(teamsWord)).toEqual(['команду', 'команды', 'команд', 'команду']);
  });
});
