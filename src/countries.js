import countries from 'i18n-iso-countries';
import ru from 'i18n-iso-countries/langs/ru.json';
import en from 'i18n-iso-countries/langs/en.json';

countries.registerLocale(ru);
countries.registerLocale(en);

// NHL uses ISO alpha-3 birth countries; world-atlas uses ISO numeric ids.
export const alpha3ToNumeric = (a3) => countries.alpha3ToNumeric(a3) ?? null;
export const numericToAlpha3 = (num) => countries.numericToAlpha3(num) ?? null;

const SHORT_NAMES = {
  ru: { USA: 'США', GBR: 'Великобритания', RUS: 'Россия', CZE: 'Чехия', KOR: 'Южная Корея' },
  en: { USA: 'USA', GBR: 'United Kingdom', RUS: 'Russia', CZE: 'Czechia', KOR: 'South Korea' },
};
export const countryName = (a3, lang = 'ru') =>
  SHORT_NAMES[lang]?.[a3] ?? countries.getName(a3, lang, { select: 'alias' }) ?? countries.getName(a3, lang) ?? a3;

// Two-letter code for a flag emoji.
export function flag(a3) {
  const a2 = countries.alpha3ToAlpha2(a3);
  if (!a2) return '';
  return String.fromCodePoint(...[...a2.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
