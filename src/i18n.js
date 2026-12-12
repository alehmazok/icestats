import { useEffect, useState } from 'react';
import { plural, gamesWord, countriesWord, teamsWord } from './format.js';

const en = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const STRINGS = {
  ru: {
    title: 'IceStats: откуда игроки НХЛ',
    subtitle: 'Откуда родом игроки НХЛ',
    nhl: 'НХЛ',
    wholeLeague: 'Вся лига',
    dataSource: 'Данные',
    loading: 'Загрузка…',
    loadError: (msg) => `Не удалось загрузить данные: ${msg}`,
    themes: { auto: 'Авто', light: 'Светлая', dark: 'Тёмная' },
    themeLabel: 'Тема',
    languageLabel: 'Язык',
    openMenu: 'Открыть меню команд',
    closeMenu: 'Закрыть меню',
    players: (n) => `${n} ${plural(n)}`,
    summary: (players, countries) => `${players} ${plural(players)} из ${countries} ${countriesWord(countries)}`,
    season: (s) => `сезон ${s}`,
    onlyCurrent: 'Только текущий состав',
    regions: { world: 'Мир', na: 'Северная Америка', eu: 'Европа' },
    mapLabel: 'Карта мира: страны рождения игроков',
    noPlayers: 'нет игроков',
    legend: 'Игроков:',
    legendLabel: 'Легенда',
    allCountries: '← все страны',
    countries: 'Страны',
    hint: 'Нажмите на страну на карте или в списке, чтобы увидеть игроков.',
    gamesInSeason: (n) => `${n} ${gamesWord(n)} в сезоне`,
    notCurrent: 'не в текущем составе',
    positions: { C: 'Ц', L: 'ЛН', R: 'ПН', D: 'З', G: 'В' },
    dateLocale: 'ru-RU',
    search: 'Найти игрока…',
    openCareer: (name) => `${name}: карьера на карте`,
    back: '← назад',
    careerTitle: 'Карьера в НХЛ по командам',
    careerSummary: (games, teams) => `${games} ${gamesWord(games)} за ${teams} ${teamsWord(teams)}`,
    careerMapLabel: (name) => `Карта Северной Америки: команды, за которые играл ${name}`,
    games: (n) => `${n} ${gamesWord(n)}`,
    noNhlGames: 'Пока не сыграл ни одного матча регулярного чемпионата НХЛ.',
    noCareer: 'Данных о карьере пока нет.',
    sizeLegend: 'Размер круга — число матчей за команду, стрелки — порядок переходов. Наведите на город, чтобы увидеть статистику.',
    team: 'Команда',
    seasons: 'Сезоны',
    stats: { gp: 'И', g: 'Г', a: 'П', pts: 'О', pm: '+/−', w: 'В', gaa: 'КН', svp: '%ОБ', so: 'Сух' },
    unknownTeams: 'Некоторые команды не удалось показать на карте.',
  },
  en: {
    title: 'IceStats: where NHL players come from',
    subtitle: 'Where NHL players come from',
    nhl: 'NHL',
    wholeLeague: 'Whole league',
    dataSource: 'Data',
    loading: 'Loading…',
    loadError: (msg) => `Could not load data: ${msg}`,
    themes: { auto: 'Auto', light: 'Light', dark: 'Dark' },
    themeLabel: 'Theme',
    languageLabel: 'Language',
    openMenu: 'Open team menu',
    closeMenu: 'Close menu',
    players: (n) => en(n, 'player', 'players'),
    summary: (players, countries) => `${en(players, 'player', 'players')} from ${en(countries, 'country', 'countries')}`,
    season: (s) => `${s} season`,
    onlyCurrent: 'Current roster only',
    regions: { world: 'World', na: 'North America', eu: 'Europe' },
    mapLabel: 'World map: players’ countries of birth',
    noPlayers: 'no players',
    legend: 'Players:',
    legendLabel: 'Legend',
    allCountries: '← all countries',
    countries: 'Countries',
    hint: 'Click a country on the map or in the list to see its players.',
    gamesInSeason: (n) => `${en(n, 'game', 'games')} this season`,
    notCurrent: 'not on current roster',
    positions: { C: 'C', L: 'LW', R: 'RW', D: 'D', G: 'G' },
    dateLocale: 'en-US',
    search: 'Find a player…',
    openCareer: (name) => `${name}: career on the map`,
    back: '← back',
    careerTitle: 'NHL career by team',
    careerSummary: (games, teams) => `${en(games, 'game', 'games')} for ${en(teams, 'team', 'teams')}`,
    careerMapLabel: (name) => `North America map: teams ${name} played for`,
    games: (n) => en(n, 'game', 'games'),
    noNhlGames: 'Has not played an NHL regular-season game yet.',
    noCareer: 'No career data yet.',
    sizeLegend: 'Circle size is games played for the team; arrows show the order of moves. Hover a city to see the stats.',
    team: 'Team',
    seasons: 'Seasons',
    stats: { gp: 'GP', g: 'G', a: 'A', pts: 'P', pm: '+/−', w: 'W', gaa: 'GAA', svp: 'SV%', so: 'SO' },
    unknownTeams: 'Some teams could not be placed on the map.',
  },
};

export const LANGS = { ru: 'RU', en: 'EN' };
const KEY = 'lang';

export function detectLang(saved = localStorage.getItem(KEY), browser = navigator.languages ?? [navigator.language]) {
  if (saved in STRINGS) return saved;
  // Russian for Russian/Belarusian/Ukrainian browsers, English for everyone else.
  return browser.some((l) => /^(ru|be|uk)\b/i.test(l ?? '')) ? 'ru' : 'en';
}

export function useLang() {
  const [lang, setLang] = useState(() => detectLang());
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = STRINGS[lang].title;
  }, [lang]);
  const choose = (l) => {
    localStorage.setItem(KEY, l);
    setLang(l);
  };
  return { lang, setLang: choose, t: STRINGS[lang] };
}
