import { describe, it, expect } from 'vitest';
import { detectLang, STRINGS } from '../src/i18n.js';
import { countryName } from '../src/countries.js';

describe('detectLang', () => {
  it('prefers a saved choice', () => {
    expect(detectLang('en', ['ru-RU'])).toBe('en');
    expect(detectLang('ru', ['en-US'])).toBe('ru');
  });

  it('uses Russian for ru/be/uk browsers and English otherwise', () => {
    expect(detectLang(null, ['ru-RU'])).toBe('ru');
    expect(detectLang(null, ['pl-PL', 'be'])).toBe('ru');
    expect(detectLang(null, ['uk-UA'])).toBe('ru');
    expect(detectLang(null, ['en-GB', 'pl'])).toBe('en');
    expect(detectLang(null, ['de-DE'])).toBe('en');
    expect(detectLang('xx', [])).toBe('en');
  });
});

describe('strings', () => {
  it('both languages define the same keys', () => {
    const keys = (o) => Object.keys(o).sort();
    expect(keys(STRINGS.en)).toEqual(keys(STRINGS.ru));
    for (const k of ['themes', 'regions', 'positions']) expect(keys(STRINGS.en[k])).toEqual(keys(STRINGS.ru[k]));
  });

  it('pluralizes in each language', () => {
    expect(STRINGS.en.summary(1, 1)).toBe('1 player from 1 country');
    expect(STRINGS.en.summary(22, 3)).toBe('22 players from 3 countries');
    expect(STRINGS.ru.summary(22, 21)).toBe('22 игрока из 21 страны');
    expect(STRINGS.en.gamesInSeason(1)).toBe('1 game this season');
    expect(STRINGS.ru.gamesInSeason(5)).toBe('5 матчей в сезоне');
  });

  it('names countries in English', () => {
    expect(countryName('USA', 'en')).toBe('USA');
    expect(countryName('SWE', 'en')).toBe('Sweden');
    expect(countryName('CZE', 'en')).toBe('Czechia');
    expect(countryName('SWE')).toBe('Швеция');
  });
});
