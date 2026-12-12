import { describe, it, expect } from 'vitest';
import { makeScale, EMPTY } from '../src/scale.js';
import { plural, gamesWord, countriesWord } from '../src/format.js';
import { alpha3ToNumeric, numericToAlpha3, countryName, flag } from '../src/countries.js';

describe('makeScale', () => {
  it('returns no bins and the empty color when there are no players', () => {
    const { bins, color } = makeScale(0);
    expect(bins).toEqual([]);
    expect(color(5)).toBe(EMPTY);
  });

  it('uses one bin per value when the max is small', () => {
    const { bins } = makeScale(3);
    expect(bins.map((b) => [b.from, b.to])).toEqual([[1, 1], [2, 2], [3, 3]]);
    // the darkest steps are used so few bins still read as "more"
    expect(bins.map((b) => b.color)).toEqual(['var(--seq-3)', 'var(--seq-4)', 'var(--seq-5)']);
  });

  it('covers 1..max with 5 contiguous, increasing bins', () => {
    const { bins, color } = makeScale(350);
    expect(bins).toHaveLength(5);
    expect(bins[0].from).toBe(1);
    expect(bins.at(-1).to).toBe(350);
    bins.slice(1).forEach((b, i) => expect(b.from).toBe(bins[i].to + 1));
    expect(color(0)).toBe(EMPTY);
    expect(color(1)).toBe('var(--seq-1)');
    expect(color(350)).toBe('var(--seq-5)');
  });
});

describe('Russian plurals', () => {
  it.each([
    [1, 'игрок', 'матч', 'страны'],
    [2, 'игрока', 'матча', 'стран'],
    [5, 'игроков', 'матчей', 'стран'],
    [11, 'игроков', 'матчей', 'стран'],
    [12, 'игроков', 'матчей', 'стран'],
    [21, 'игрок', 'матч', 'страны'],
    [22, 'игрока', 'матча', 'стран'],
    [111, 'игроков', 'матчей', 'стран'],
  ])('%i', (n, p, g, c) => {
    expect(plural(n)).toBe(p);
    expect(gamesWord(n)).toBe(g);
    expect(countriesWord(n)).toBe(c);
  });
});

describe('countries', () => {
  it('maps NHL alpha-3 codes to world-atlas numeric ids and back', () => {
    expect(alpha3ToNumeric('CZE')).toBe('203');
    expect(alpha3ToNumeric('BLR')).toBe('112');
    expect(numericToAlpha3('643')).toBe('RUS');
    expect(alpha3ToNumeric('XXX')).toBeNull();
  });

  it('gives short Russian names and flags', () => {
    expect(countryName('USA')).toBe('США');
    expect(countryName('SWE')).toBe('Швеция');
    expect(countryName('XXX')).toBe('XXX');
    expect(flag('CAN')).toBe('🇨🇦');
    expect(flag('XXX')).toBe('');
  });
});
