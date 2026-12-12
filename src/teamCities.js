// Home cities of NHL teams, keyed by the team names the NHL API uses in career stats.
// A relocated franchise gets a new city (Atlanta Thrashers -> Winnipeg Jets), while a renamed
// team in the same city shares one place (Phoenix/Arizona Coyotes, Utah Hockey Club/Mammoth).
// Coordinates are [longitude, latitude] of the arena. Each team name maps to its logo file on
// assets.nhle.com: current teams use the plain code (EDM), former names use the NHL's
// era-specific file (ATL_19992000-20102011), since there is no plain ATL logo.

const CITIES = {
  ANA: { lonlat: [-117.877, 33.808], en: 'Anaheim', ru: 'Анахайм', names: { 'Anaheim Ducks': 'ANA', 'Mighty Ducks of Anaheim': 'ANA_19961997-20052006' } },
  ARI: { lonlat: [-112.261, 33.532], en: 'Phoenix', ru: 'Финикс', names: { 'Arizona Coyotes': 'ARI', 'Phoenix Coyotes': 'PHX_20032004-20132014' } },
  ATL: { lonlat: [-84.396, 33.757], en: 'Atlanta', ru: 'Атланта', names: { 'Atlanta Thrashers': 'ATL_19992000-20102011', 'Atlanta Flames': 'AFM_19721973-19791980' } },
  BOS: { lonlat: [-71.062, 42.366], en: 'Boston', ru: 'Бостон', names: { 'Boston Bruins': 'BOS' } },
  BUF: { lonlat: [-78.876, 42.875], en: 'Buffalo', ru: 'Баффало', names: { 'Buffalo Sabres': 'BUF' } },
  CGY: { lonlat: [-114.052, 51.037], en: 'Calgary', ru: 'Калгари', names: { 'Calgary Flames': 'CGY' } },
  CAR: { lonlat: [-78.722, 35.803], en: 'Raleigh', ru: 'Роли', names: { 'Carolina Hurricanes': 'CAR' } },
  CHI: { lonlat: [-87.674, 41.881], en: 'Chicago', ru: 'Чикаго', names: { 'Chicago Blackhawks': 'CHI', 'Chicago Black Hawks': 'CHI' } },
  COL: { lonlat: [-105.008, 39.749], en: 'Denver', ru: 'Денвер', names: { 'Colorado Avalanche': 'COL', 'Colorado Rockies': 'CLR_19761977-19811982' } },
  CBJ: { lonlat: [-83.006, 39.969], en: 'Columbus', ru: 'Коламбус', names: { 'Columbus Blue Jackets': 'CBJ' } },
  DAL: { lonlat: [-96.81, 32.79], en: 'Dallas', ru: 'Даллас', names: { 'Dallas Stars': 'DAL' } },
  DET: { lonlat: [-83.055, 42.341], en: 'Detroit', ru: 'Детройт', names: { 'Detroit Red Wings': 'DET' } },
  EDM: { lonlat: [-113.497, 53.547], en: 'Edmonton', ru: 'Эдмонтон', names: { 'Edmonton Oilers': 'EDM' } },
  FLA: { lonlat: [-80.326, 26.158], en: 'Sunrise', ru: 'Санрайз', names: { 'Florida Panthers': 'FLA' } },
  HFD: { lonlat: [-72.677, 41.767], en: 'Hartford', ru: 'Хартфорд', names: { 'Hartford Whalers': 'HFD_19921993-19961997' } },
  KCS: { lonlat: [-94.58, 39.097], en: 'Kansas City', ru: 'Канзас-Сити', names: { 'Kansas City Scouts': 'KCS_19741975-19761977' } },
  LAK: { lonlat: [-118.267, 34.043], en: 'Los Angeles', ru: 'Лос-Анджелес', names: { 'Los Angeles Kings': 'LAK' } },
  MIN: { lonlat: [-93.101, 44.945], en: 'Saint Paul', ru: 'Сент-Пол', names: { 'Minnesota Wild': 'MIN' } },
  MNS: { lonlat: [-93.296, 44.854], en: 'Bloomington', ru: 'Блумингтон', names: { 'Minnesota North Stars': 'MNS_19911992-19921993' } },
  MTL: { lonlat: [-73.569, 45.496], en: 'Montreal', ru: 'Монреаль', names: { 'Montréal Canadiens': 'MTL' } },
  NSH: { lonlat: [-86.778, 36.159], en: 'Nashville', ru: 'Нэшвилл', names: { 'Nashville Predators': 'NSH' } },
  NJD: { lonlat: [-74.171, 40.734], en: 'Newark', ru: 'Ньюарк', names: { 'New Jersey Devils': 'NJD' } },
  NYI: { lonlat: [-73.725, 40.717], en: 'Elmont', ru: 'Элмонт', names: { 'New York Islanders': 'NYI' } },
  NYR: { lonlat: [-73.993, 40.75], en: 'New York', ru: 'Нью-Йорк', names: { 'New York Rangers': 'NYR' } },
  OAK: { lonlat: [-122.203, 37.75], en: 'Oakland', ru: 'Окленд', names: { 'California Golden Seals': 'CGS_19741975-19761977', 'Oakland Seals': 'OAK_19671968-19691970' } },
  OTT: { lonlat: [-75.927, 45.297], en: 'Ottawa', ru: 'Оттава', names: { 'Ottawa Senators': 'OTT' } },
  PHI: { lonlat: [-75.172, 39.901], en: 'Philadelphia', ru: 'Филадельфия', names: { 'Philadelphia Flyers': 'PHI' } },
  PIT: { lonlat: [-79.989, 40.439], en: 'Pittsburgh', ru: 'Питтсбург', names: { 'Pittsburgh Penguins': 'PIT' } },
  QUE: { lonlat: [-71.249, 46.83], en: 'Quebec City', ru: 'Квебек', names: { 'Quebec Nordiques': 'QUE_19791980-19941995' } },
  SJS: { lonlat: [-121.901, 37.333], en: 'San Jose', ru: 'Сан-Хосе', names: { 'San Jose Sharks': 'SJS' } },
  SEA: { lonlat: [-122.354, 47.622], en: 'Seattle', ru: 'Сиэтл', names: { 'Seattle Kraken': 'SEA' } },
  STL: { lonlat: [-90.203, 38.627], en: 'St. Louis', ru: 'Сент-Луис', names: { 'St. Louis Blues': 'STL' } },
  TBL: { lonlat: [-82.452, 27.943], en: 'Tampa', ru: 'Тампа', names: { 'Tampa Bay Lightning': 'TBL' } },
  TOR: { lonlat: [-79.379, 43.643], en: 'Toronto', ru: 'Торонто', names: { 'Toronto Maple Leafs': 'TOR' } },
  UTA: { lonlat: [-111.901, 40.768], en: 'Salt Lake City', ru: 'Солт-Лейк-Сити', names: { 'Utah Mammoth': 'UTA', 'Utah Hockey Club': 'UTA_20242025-20242025' } },
  VAN: { lonlat: [-123.109, 49.278], en: 'Vancouver', ru: 'Ванкувер', names: { 'Vancouver Canucks': 'VAN' } },
  VGK: { lonlat: [-115.178, 36.103], en: 'Las Vegas', ru: 'Лас-Вегас', names: { 'Vegas Golden Knights': 'VGK' } },
  WSH: { lonlat: [-77.021, 38.898], en: 'Washington', ru: 'Вашингтон', names: { 'Washington Capitals': 'WSH' } },
  WPG: { lonlat: [-97.143, 49.893], en: 'Winnipeg', ru: 'Виннипег', names: { 'Winnipeg Jets': 'WPG' } },
};

// Case-, accent- and punctuation-insensitive key: 'Montréal Canadiens' == 'Montreal Canadiens'.
const norm = (s) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

const BY_NAME = new Map();
for (const [key, city] of Object.entries(CITIES)) {
  for (const [name, logo] of Object.entries(city.names)) BY_NAME.set(norm(name), { key, logo });
}

// { key, logo, lonlat, en, ru } for a team name, or null if unknown.
export function teamCity(name) {
  const hit = BY_NAME.get(norm(name));
  if (!hit) return null;
  const { names, ...city } = CITIES[hit.key];
  return { ...hit, ...city };
}

// Every logo code, for the data check.
export const LOGO_CODES = [...new Set([...BY_NAME.values()].map((v) => v.logo))];

// NHL serves a light- and a dark-background variant of every logo.
export const logoUrl = (code, dark) => `https://assets.nhle.com/logos/nhl/svg/${code}_${dark ? 'dark' : 'light'}.svg`;

// Groups career stints into places (one per city) and the chronological route between them.
// Each place sums its stints; `order` is the step of the first visit (1-based).
export function careerPlaces(stints) {
  const places = new Map();
  const unknown = [];
  const route = [];
  for (const s of stints ?? []) {
    const city = teamCity(s.team);
    if (!city) {
      unknown.push(s);
      continue;
    }
    let place = places.get(city.key);
    if (!place) {
      place = { ...city, team: s.team, order: places.size + 1, stints: [], totals: {} };
      places.set(city.key, place);
    }
    place.team = s.team; // the latest name and logo, e.g. 'Arizona Coyotes' over 'Phoenix Coyotes'
    place.logo = city.logo;
    place.stints.push(s);
    for (const [k, v] of Object.entries(s)) if (typeof v === 'number' && k !== 'from' && k !== 'to') place.totals[k] = (place.totals[k] ?? 0) + v;
    if (route.at(-1) !== city.key) route.push(city.key);
  }
  return { places: [...places.values()], route, unknown };
}

// Goalie rates from summed totals.
export const gaa = (t) => (t.min > 0 ? (t.ga * 60) / t.min : null);
export const savePct = (t) => (t.sa > 0 ? 1 - t.ga / t.sa : null);

// '2019–22' for seasons 20192020..20212022, '2019–20' for one season.
export function seasonRange(from, to) {
  const start = String(from).slice(0, 4);
  const end = String(to).slice(6, 8);
  return `${start}–${end}`;
}
