// Russian plural forms: one (1, 21), few (2-4, 22-24), many (0, 5-20, 25...).
export function pluralForm(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const plural = (n) => pluralForm(n, 'игрок', 'игрока', 'игроков');
export const gamesWord = (n) => pluralForm(n, 'матч', 'матча', 'матчей');
// Genitive after "из": из 1 страны, из 5 стран.
export const countriesWord = (n) => pluralForm(n, 'страны', 'стран', 'стран');
// Accusative after "за": за 1 команду, за 2 команды, за 5 команд.
export const teamsWord = (n) => pluralForm(n, 'команду', 'команды', 'команд');
