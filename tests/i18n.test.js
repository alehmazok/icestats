import { describe, it, expect } from 'vitest';
import { t } from '../src/i18n.js';

describe('strings', () => {
  it('pluralizes English counts', () => {
    expect(t.summary(1, 1)).toBe('1 player from 1 country');
    expect(t.summary(22, 3)).toBe('22 players from 3 countries');
    expect(t.gamesInSeason(1)).toBe('1 game this season');
    expect(t.gamesInSeason(5)).toBe('5 games this season');
    expect(t.careerSummary(750, 2)).toBe('750 games for 2 teams');
  });
});
