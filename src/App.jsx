import { useEffect, useMemo, useState } from 'react';
import WorldMap, { REGIONS, plural } from './WorldMap.jsx';
import { makeScale } from './scale.js';
import { countryName, flag } from './countries.js';
import { useTheme } from './theme.js';

const ALL = 'ALL';
const THEMES = { auto: 'Авто', light: 'Светлая', dark: 'Тёмная' };
const POS = { C: 'Ц', L: 'ЛН', R: 'ПН', D: 'З', G: 'В' };

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [team, setTeam] = useState(ALL);
  const [country, setCountry] = useState(null);
  const [region, setRegion] = useState('world');
  const [onlyCurrent, setOnlyCurrent] = useState(false);
  const theme = useTheme();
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
    return teams
      .flatMap((t) => t.players.map((p) => ({ ...p, team: t.abbrev, teamLogo: t.logo })))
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

  const selectTeam = (abbrev) => {
    setTeam(abbrev);
    setCountry(null);
  };

  if (error) return <div className="status">Не удалось загрузить данные: {error}</div>;
  if (!data) return <div className="status">Загрузка…</div>;

  const current = team === ALL ? null : data.teams.find((t) => t.abbrev === team);
  const countryPlayers = country ? players.filter((p) => p.country === country) : [];
  const divisions = groupBy(data.teams, (t) => t.division ?? 'НХЛ');

  return (
    <div className="app">
      <aside className="teams">
        <h1>IceStats</h1>
        <p className="sub">Откуда родом игроки НХЛ</p>
        <button className={`team${team === ALL ? ' active' : ''}`} onClick={() => selectTeam(ALL)}>
          <span className="logo all">НХЛ</span> Вся лига
        </button>
        {Object.entries(divisions).map(([div, teams]) => (
          <div key={div}>
            <h3>{div}</h3>
            {teams.map((t) => (
              <button key={t.abbrev} className={`team${team === t.abbrev ? ' active' : ''}`} onClick={() => selectTeam(t.abbrev)}>
                <img className="logo" src={logo(t.logo)} alt="" loading="lazy" onError={hideImg} /> {t.name}
              </button>
            ))}
          </div>
        ))}
        <p className="updated">Данные: NHL API, {new Date(data.updatedAt).toLocaleDateString('ru-RU')}</p>
        <div className="segmented theme-switch" aria-label="Тема">
          {Object.entries(THEMES).map(([key, label]) => (
            <button key={key} className={theme.mode === key ? 'active' : ''} onClick={() => theme.setMode(key)}>
              {label}
            </button>
          ))}
        </div>
      </aside>

      <main>
        <header className="title">
          <div>
            <h2>{current ? current.name : 'Вся лига'}</h2>
            <p>
              {players.length} {plural(players.length)} из {ranking.length} {countriesWord(ranking.length)}
              {data.season && ` · сезон ${data.season.slice(0, 4)}–${data.season.slice(6)}`}
            </p>
            <label className="toggle">
              <input type="checkbox" checked={onlyCurrent} onChange={(e) => { setOnlyCurrent(e.target.checked); setCountry(null); }} />
              Только текущий состав
            </label>
          </div>
          <div className="segmented">
            {Object.entries(REGIONS).map(([key, r]) => (
              <button key={key} className={region === key ? 'active' : ''} onClick={() => setRegion(key)}>
                {r.label}
              </button>
            ))}
          </div>
        </header>

        <WorldMap counts={counts} color={color} selected={country} onSelect={setCountry} region={region} />

        <div className="legend" aria-label="Легенда">
          <span>Игроков:</span>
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
                  {flag(country)} {countryName(country)} · {countryPlayers.length} {plural(countryPlayers.length)}
                </h3>
                <button className="link" onClick={() => setCountry(null)}>← все страны</button>
              </div>
              <div className="players">
                {countryPlayers.map((p) => (
                  <div key={p.id} className="player">
                    <Avatar player={p} />
                    <div>
                      <strong>{p.name}</strong>
                      <span>
                        {p.number != null && `#${p.number} · `}
                        {POS[p.position] ?? p.position}
                        {team === ALL && ` · ${p.team}`}
                      </span>
                      <span className="muted">{[p.city, p.region].filter(Boolean).join(', ')}</span>
                      {(p.gamesPlayed > 0 || p.current === false) && (
                        <span className="muted">
                          {p.gamesPlayed > 0 && `${p.gamesPlayed} ${gamesWord(p.gamesPlayed)} в сезоне`}
                          {p.gamesPlayed > 0 && p.current === false && ' · '}
                          {p.current === false && <em>не в текущем составе</em>}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3>Страны</h3>
              <p className="muted">Нажмите на страну на карте или в списке, чтобы увидеть игроков.</p>
              <ol className="ranking">
                {ranking.map(([a3, n]) => (
                  <li key={a3}>
                    <button onClick={() => setCountry(a3)}>
                      <span className="name">{flag(a3)} {countryName(a3)}</span>
                      <span className="bar"><i style={{ width: `${(n / max) * 100}%` }} /></span>
                      <span className="num">{n}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function hideImg(e) {
  e.currentTarget.style.visibility = 'hidden';
}

function Avatar({ player }) {
  const [failed, setFailed] = useState(!player.headshot);
  const initials = player.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  if (failed) return <span className="avatar fallback" aria-hidden="true">{initials}</span>;
  return <img className="avatar" src={player.headshot} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

function groupBy(list, key) {
  return list.reduce((acc, x) => ((acc[key(x)] ??= []).push(x), acc), {});
}

function gamesWord(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'матч';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'матча';
  return 'матчей';
}

function countriesWord(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'страны';
  return 'стран';
}
