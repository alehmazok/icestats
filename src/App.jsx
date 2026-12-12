import { useEffect, useMemo, useState } from 'react';
import WorldMap, { REGIONS } from './WorldMap.jsx';
import CareerMap from './CareerMap.jsx';
import Avatar from './Avatar.jsx';
import { makeScale } from './scale.js';
import { countryName, flag } from './countries.js';
import { useTheme } from './theme.js';
import { useLang, LANGS } from './i18n.js';
import { useRoute } from './route.js';

const ALL = 'ALL';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [route, navigate] = useRoute();
  const [region, setRegion] = useState('world');
  const [onlyCurrent, setOnlyCurrent] = useState(false);
  // An unknown team in a shared link falls back to the whole league.
  const team = route.team && data?.teams.some((tm) => tm.abbrev === route.team) ? route.team : ALL;
  const country = route.country;
  const playerId = route.player;
  const setCountry = (a3) => navigate({ country: a3 });
  const setPlayerId = (id) => navigate({ player: id });
  const theme = useTheme();
  const { lang, setLang, t } = useLang();
  // NHL serves a dark-background variant of every logo.
  const logo = (url) => (theme.resolved === 'dark' ? url?.replace('_light.svg', '_dark.svg') : url);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/nhl.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  const players = useMemo(() => {
    if (!data) return [];
    const teams = team === ALL ? data.teams : data.teams.filter((t) => t.abbrev === team);
    return mergeTraded(teams.flatMap((t) => t.players.map((p) => ({ ...p, team: t.abbrev }))))
      .filter((p) => !onlyCurrent || p.current !== false);
  }, [data, team, onlyCurrent]);

  const counts = useMemo(() => {
    const c = {};
    for (const p of players) if (p.country) c[p.country] = (c[p.country] ?? 0) + 1;
    return c;
  }, [players]);

  const ranking = useMemo(() => Object.entries(counts).sort((a, b) => b[1] - a[1]), [counts]);
  const max = ranking[0]?.[1] ?? 0;
  const { color, bins } = useMemo(() => makeScale(max), [max]);

  // Every player once, for search and the career view.
  const allPlayers = useMemo(() => {
    const byId = new Map();
    for (const tm of data?.teams ?? []) for (const p of tm.players) if (!byId.has(p.id)) byId.set(p.id, p);
    return [...byId.values()];
  }, [data]);

  // A shared player link gets the player's name as the page title.
  const titlePlayer = playerId != null ? allPlayers.find((p) => p.id === playerId) : null;
  useEffect(() => {
    document.title = titlePlayer ? `${titlePlayer.name} · IceStats` : t.title;
  }, [titlePlayer, t]);

  // On a phone the team list is a drawer behind a menu button; on wider screens it is always shown.
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [menuOpen]);

  const selectTeam = (abbrev) => {
    navigate({ team: abbrev === ALL ? null : abbrev, country: null, player: null });
    closeMenu();
  };
  const pickPlayer = (id) => {
    setPlayerId(id);
    closeMenu();
  };

  if (error) return <div className="status">{t.loadError(error)}</div>;
  if (!data) return <div className="status">{t.loading}</div>;

  const current = team === ALL ? null : data.teams.find((t) => t.abbrev === team);
  const countryPlayers = country ? players.filter((p) => p.country === country) : [];
  const divisions = groupBy(data.teams, (tm) => tm.division ?? t.nhl);
  const careerPlayer = titlePlayer;

  return (
    <div className="app">
      <header className="mobile-bar">
        <button
          className="menu-button"
          aria-label={t.openMenu}
          aria-expanded={menuOpen}
          aria-controls="team-menu"
          onClick={() => setMenuOpen(true)}
        >
          <span aria-hidden="true">☰</span>
        </button>
        <strong>IceStats</strong>
        <span className="mobile-bar-team">{careerPlayer ? careerPlayer.name : current ? current.name : t.wholeLeague}</span>
      </header>
      {menuOpen && <div className="backdrop" onClick={closeMenu} />}
      <aside id="team-menu" className={`teams${menuOpen ? ' open' : ''}`}>
        <button className="menu-close" aria-label={t.closeMenu} onClick={closeMenu}>×</button>
        <h1>IceStats</h1>
        <p className="sub">{t.subtitle}</p>
        <PlayerSearch players={allPlayers} onPick={pickPlayer} t={t} />
        <button className={`team${team === ALL ? ' active' : ''}`} onClick={() => selectTeam(ALL)}>
          <span className="logo all">{t.nhl}</span> {t.wholeLeague}
        </button>
        {Object.entries(divisions).map(([div, teams]) => (
          <div key={div}>
            <h3>{div}</h3>
            {teams.map((tm) => (
              <button key={tm.abbrev} className={`team${team === tm.abbrev ? ' active' : ''}`} onClick={() => selectTeam(tm.abbrev)}>
                <img className="logo" src={logo(tm.logo)} alt="" loading="lazy" onError={hideImg} /> {tm.name}
              </button>
            ))}
          </div>
        ))}
        <p className="updated">
          {t.dataSource}: NHL API, {new Date(data.updatedAt).toLocaleDateString(t.dateLocale)}
        </p>
        <div className="segmented theme-switch" aria-label={t.languageLabel}>
          {Object.entries(LANGS).map(([key, label]) => (
            <button key={key} className={lang === key ? 'active' : ''} onClick={() => setLang(key)} lang={key}>
              {label}
            </button>
          ))}
        </div>
        <div className="segmented theme-switch" aria-label={t.themeLabel}>
          {Object.entries(t.themes).map(([key, label]) => (
            <button key={key} className={theme.mode === key ? 'active' : ''} onClick={() => theme.setMode(key)}>
              {label}
            </button>
          ))}
        </div>
      </aside>

      <main>
        {careerPlayer ? (
          <CareerMap
            key={careerPlayer.id}
            player={careerPlayer}
            stints={data.careers ? data.careers[careerPlayer.id] ?? [] : null}
            lang={lang}
            t={t}
            dark={theme.resolved === 'dark'}
            onBack={() => setPlayerId(null)}
          />
        ) : (
          <>
          <header className="title">
            <div>
              <h2>{current ? current.name : t.wholeLeague}</h2>
              <p>
                {t.summary(players.length, ranking.length)}
                {data.season && ` · ${t.season(`${data.season.slice(0, 4)}–${data.season.slice(6)}`)}`}
              </p>
              <label className="toggle">
                <input type="checkbox" checked={onlyCurrent} onChange={(e) => { setOnlyCurrent(e.target.checked); setCountry(null); }} />
                {t.onlyCurrent}
              </label>
            </div>
            <div className="segmented">
              {Object.keys(REGIONS).map((key) => (
                <button key={key} className={region === key ? 'active' : ''} onClick={() => setRegion(key)}>
                  {t.regions[key]}
                </button>
              ))}
            </div>
          </header>

          <WorldMap counts={counts} color={color} selected={country} onSelect={setCountry} region={region} lang={lang} t={t} />

          <div className="legend" aria-label={t.legendLabel}>
            <span>{t.legend}</span>
            {bins.map((b) => (
              <span key={b.from} className="legend-item">
                <i style={{ background: b.color }} /> {b.from === b.to ? b.from : `${b.from}–${b.to}`}
              </span>
            ))}
          </div>

          <section className="details">
            {country ? (
              <>
                <div className="details-head">
                  <h3>
                    {flag(country)} {countryName(country, lang)} · {t.players(countryPlayers.length)}
                  </h3>
                  <button className="link" onClick={() => setCountry(null)}>{t.allCountries}</button>
                </div>
                <div className="players">
                  {countryPlayers.map((p) => (
                    <button key={p.id} className="player" onClick={() => setPlayerId(p.id)} title={t.openCareer(p.name)}>
                      <Avatar player={p} />
                      <div>
                        <strong>{p.name}</strong>
                        <span>
                          {p.number != null && `#${p.number} · `}
                          {t.positions[p.position] ?? p.position}
                          {team === ALL && ` · ${p.team}`}
                        </span>
                        <span className="muted">{[p.city, p.region].filter(Boolean).join(', ')}</span>
                        {(p.gamesPlayed > 0 || p.current === false) && (
                          <span className="muted">
                            {p.gamesPlayed > 0 && t.gamesInSeason(p.gamesPlayed)}
                            {p.gamesPlayed > 0 && p.current === false && ' · '}
                            {p.current === false && <em>{t.notCurrent}</em>}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h3>{t.countries}</h3>
                <p className="muted">{t.hint}</p>
                <ol className="ranking">
                  {ranking.map(([a3, n]) => (
                    <li key={a3}>
                      <button onClick={() => setCountry(a3)}>
                        <span className="name">{flag(a3)} {countryName(a3, lang)}</span>
                        <span className="bar"><i style={{ width: `${(n / max) * 100}%` }} /></span>
                        <span className="num">{n}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
          </>
        )}
      </main>
    </div>
  );
}

function PlayerSearch({ players, onPick, t }) {
  const [query, setQuery] = useState('');
  const q = fold(query.trim());
  const matches = q.length < 2 ? [] : players.filter((p) => fold(p.name).includes(q)).slice(0, 8);
  const pick = (id) => {
    onPick(id);
    setQuery('');
  };
  return (
    <div className="search">
      <input
        type="search"
        value={query}
        placeholder={t.search}
        aria-label={t.search}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && matches[0] && pick(matches[0].id)}
      />
      {matches.length > 0 && (
        <ul className="search-results">
          {matches.map((p) => (
            <li key={p.id}>
              <button onClick={() => pick(p.id)}>{p.name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Case- and accent-insensitive: 'stutzle' finds 'Tim Stützle'.
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function hideImg(e) {
  e.currentTarget.style.visibility = 'hidden';
}

// A player traded this season is listed by every team they played for. Across the league they are one
// player (counted once, one card): teams joined in list order, games summed, current if on any roster.
// Duplicate ids would also break React keys and leave stale cards in the country list.
export function mergeTraded(players) {
  const byId = new Map();
  for (const p of players) {
    const seen = byId.get(p.id);
    if (!seen) byId.set(p.id, { ...p });
    else {
      seen.team = `${seen.team}, ${p.team}`;
      seen.gamesPlayed = (seen.gamesPlayed ?? 0) + (p.gamesPlayed ?? 0);
      seen.current = seen.current !== false || p.current !== false;
    }
  }
  return [...byId.values()];
}

function groupBy(list, key) {
  return list.reduce((acc, x) => ((acc[key(x)] ??= []).push(x), acc), {});
}
