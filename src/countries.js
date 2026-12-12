import countries from 'i18n-iso-countries';
import ru from 'i18n-iso-countries/langs/ru.json';

countries.registerLocale(ru);

// NHL uses ISO alpha-3 birth countries; world-atlas uses ISO numeric ids.
export const alpha3ToNumeric = (a3) => countries.alpha3ToNumeric(a3) ?? null;
export const numericToAlpha3 = (num) => countries.numericToAlpha3(num) ?? null;

const SHORT_NAMES = { USA: 'США', GBR: 'Великобритания', RUS: 'Россия', CZE: 'Чехия', KOR: 'Южная Корея' };
export const countryName = (a3) => SHORT_NAMES[a3] ?? countries.getName(a3, 'ru', { select: 'alias' }) ?? countries.getName(a3, 'ru') ?? a3;

// Two-letter code for a flag emoji.
export function flag(a3) {
  const a2 = countries.alpha3ToAlpha2(a3);
  if (!a2) return '';
  return String.fromCodePoint(...[...a2.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
