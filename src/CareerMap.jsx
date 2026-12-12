import { useMemo, useState } from 'react';
import { geoConicConformal, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import Avatar from './Avatar.jsx';
import { spreadCircles } from './spread.js';
import { t } from './i18n.js';
import { careerPlaces, teamCity, logoUrl, gaa, savePct, seasonRange } from './teamCities.js';

const WIDTH = 960;
const HEIGHT = 560;
// Every NHL city fits in this box (Vancouver to Florida, Edmonton to Tampa).
const BOX = { type: 'MultiPoint', coordinates: [[-126, 25], [-66, 25], [-126, 55], [-66, 55], [-96, 56], [-96, 24]] };

const land = feature(world, world.objects.countries).features.filter((f) => f.id !== '010');


// Circle area grows with games played: ~14 px for a full 82-game season, ~40 px for 1000 games.
export const radius = (gp) => 4 + 1.15 * Math.sqrt(Math.max(gp, 0));
const SIZE_LEGEND = [82, 500, 1000];

function useProjection() {
  return useMemo(() => {
    const projection = geoConicConformal().parallels([30, 50]).rotate([96, 0]);
    projection.fitExtent([[20, 20], [WIDTH - 20, HEIGHT - 20]], BOX);
    const path = geoPath(projection);
    const shapes = land.map((f, i) => ({ id: f.id ?? `x${i}`, d: path(f) })).filter((s) => s.d);
    return { projection, shapes };
  }, []);
}

// A gentle arc from circle a to circle b, trimmed at both circle edges so the arrowhead stays visible.
function arc([x1, y1], r1, [x2, y2], r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 - dy * 0.18;
  const cy = (y1 + y2) / 2 + dx * 0.18;
  // Move each end toward the control point by its circle radius (plus a small gap).
  const trim = (x, y, r) => {
    const tx = cx - x;
    const ty = cy - y;
    const tl = Math.hypot(tx, ty) || 1;
    const pad = Math.min(r + 3, len / 3);
    return [x + (tx / tl) * pad, y + (ty / tl) * pad];
  };
  const [sx, sy] = trim(x1, y1, r1);
  const [ex, ey] = trim(x2, y2, r2);
  return `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`;
}

// Keep callouts inside the map: near an edge they open toward the middle.
const alignFor = (x) => (x < WIDTH * 0.3 ? 'left' : x > WIDTH * 0.7 ? 'right' : undefined);

const fmtPm = (v) => (v > 0 ? `+${v}` : v);
const fmtSv = (v) => (v == null ? '—' : v.toFixed(3).replace(/^0/, ''));
const STATS = {
  skater: { gp: (x) => x.gp, g: (x) => x.g, a: (x) => x.a, pts: (x) => x.pts, pm: (x) => fmtPm(x.pm) },
  goalie: { gp: (x) => x.gp, w: (x) => x.w ?? 0, gaa: (x) => gaa(x)?.toFixed(2) ?? '—', svp: (x) => fmtSv(savePct(x)), so: (x) => x.so ?? 0 },
};

export function StatLine({ totals, goalie }) {
  return (
    <dl className="statline">
      {Object.entries(STATS[goalie ? 'goalie' : 'skater']).map(([k, value]) => (
        <div key={k}>
          <dt>{t.stats[k]}</dt>
          <dd>{value(totals)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function CareerMap({ player, stints, dark = false, onBack }) {
  const { projection, shapes } = useProjection();
  const { places, route, unknown } = useMemo(() => careerPlaces(stints), [stints]);
  const goalie = player.position === 'G';
  const stats = STATS[goalie ? 'goalie' : 'skater'];
  const [active, setActive] = useState(null);
  const [noLogo, setNoLogo] = useState({}); // logo codes that failed to load: show the number instead
  const hasLogo = (p) => p.logo && !noLogo[p.logo];
  const logoFailed = (code) => setNoLogo((m) => ({ ...m, [code]: true }));
  const shown = active ?? route.at(-1) ?? null; // the latest team's callout is open by default

  // True city positions, and circle positions nudged apart where cities are close together.
  const cityXY = useMemo(() => Object.fromEntries(places.map((p) => [p.key, projection(p.lonlat)])), [places, projection]);
  const xy = useMemo(
    () => spreadCircles(places.map((p) => ({ key: p.key, x: cityXY[p.key][0], y: cityXY[p.key][1], r: Math.max(radius(p.totals.gp), 9) }))),
    [places, cityXY],
  );
  const byKey = Object.fromEntries(places.map((p) => [p.key, p]));
  const totalGames = (stints ?? []).reduce((n, s) => n + s.gp, 0);
  const teamsCount = new Set((stints ?? []).map((s) => s.team)).size;
  const callout = shown && byKey[shown];

  return (
    <section className="career">
      <button className="link back" onClick={onBack}>{t.back}</button>
      <header className="title career-head">
        <Avatar player={player} className="large" />
        <div>
          <h2>{player.name}</h2>
          <p>
            {t.careerTitle}
            {stints?.length ? ` · ${t.careerSummary(totalGames, teamsCount)}` : ''}
          </p>
        </div>
      </header>

      {!stints?.length ? (
        <div className="details"><p className="muted">{stints ? t.noNhlGames : t.noCareer}</p></div>
      ) : (
        <>
          <div className="map-wrap" onMouseLeave={() => setActive(null)}>
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label={t.careerMapLabel(player.name)}>
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" className="route-arrow" />
                </marker>
              </defs>
              <rect width={WIDTH} height={HEIGHT} className="sphere" />
              {shapes.map((s) => <path key={s.id} d={s.d} className="land" />)}
              {route.slice(1).map((key, i) => (
                <path key={`${route[i]}-${key}-${i}`} d={arc(xy[route[i]], radius(byKey[route[i]].totals.gp), xy[key], radius(byKey[key].totals.gp))} className="route" markerEnd="url(#arrow)" />
              ))}
              {[...places].sort((a, b) => b.totals.gp - a.totals.gp).map((p) => {
                const [x, y] = xy[p.key];
                const [cx, cy] = cityXY[p.key];
                const moved = Math.hypot(x - cx, y - cy) > 2;
                const r = radius(p.totals.gp);
                return (
                  <g
                    key={p.key}
                    className={`stop${shown === p.key ? ' active' : ''}`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.team}: ${t.games(p.totals.gp)}`}
                    onMouseEnter={() => setActive(p.key)}
                    onFocus={() => setActive(p.key)}
                    onClick={() => setActive(p.key)}
                  >
                    {moved && (
                      <>
                        <line x1={cx} y1={cy} x2={x} y2={y} className="leader" />
                        <circle cx={cx} cy={cy} r={2.5} className="city-dot" />
                      </>
                    )}
                    <circle cx={x} cy={y} r={r} className={hasLogo(p) ? 'with-logo' : undefined} />
                    {hasLogo(p) ? (
                      <>
                        {/* the logo is never smaller than 18 px, even for a few games */}
                        <image
                          href={logoUrl(p.logo, dark)}
                          x={x - Math.max(r * 1.45, 18) / 2}
                          y={y - Math.max(r * 1.45, 18) / 2}
                          width={Math.max(r * 1.45, 18)}
                          height={Math.max(r * 1.45, 18)}
                          onError={() => logoFailed(p.logo)}
                        />
                        <circle cx={x + r * 0.72} cy={y - r * 0.72} r={7} className="stop-badge" />
                        <text x={x + r * 0.72} y={y - r * 0.72} dy="0.35em" className="stop-num small">{p.order}</text>
                      </>
                    ) : (
                      <text x={x} y={y} dy="0.35em" className="stop-num">{p.order}</text>
                    )}
                    <text x={x + Math.max(r, 9) + 4} y={y} dy="0.35em" className="stop-label">{p.city}</text>
                  </g>
                );
              })}
              <g className="size-legend" transform={`translate(24, ${HEIGHT - 24})`}>
                {SIZE_LEGEND.map((gp, i) => {
                  const x = 40 + i * 70 + (i ? radius(SIZE_LEGEND[i - 1]) : 0);
                  return (
                    <g key={gp}>
                      <circle cx={x} cy={-radius(gp)} r={radius(gp)} />
                      <text x={x} y={-2 * radius(gp) - 5}>{gp}</text>
                    </g>
                  );
                })}
              </g>
            </svg>
            {callout && (
              <div
                className="callout"
                style={{ left: `${(xy[callout.key][0] / WIDTH) * 100}%`, top: `${(xy[callout.key][1] / HEIGHT) * 100}%` }}
                data-below={xy[callout.key][1] < HEIGHT * 0.35 ? '' : undefined}
                data-align={alignFor(xy[callout.key][0])}
              >
                <strong className="callout-team">
                  {hasLogo(callout) && <img src={logoUrl(callout.logo, !dark)} alt="" />}
                  {callout.order}. {callout.team}
                </strong>
                <span className="muted">{callout.stints.map((s) => seasonRange(s.from, s.to)).join(', ')}</span>
                <StatLine totals={callout.totals} goalie={goalie} />
              </div>
            )}
          </div>
          <p className="legend">{t.sizeLegend}</p>

          <section className="details">
            <div className="table-scroll">
              <table className="career-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t.team}</th>
                    <th>{t.seasons}</th>
                    {Object.keys(stats).map((k) => <th key={k} className="num">{t.stats[k]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {stints.map((s, i) => {
                    const { key, logo } = teamCity(s.team) ?? {};
                    return (
                    <tr key={i} className={key && key === shown ? 'active' : undefined} onMouseEnter={() => key && setActive(key)}>
                      <td>{key ? byKey[key].order : '—'}</td>
                      <td>
                        <span className="team-cell">
                          {logo && !noLogo[logo] ? (
                            <img src={logoUrl(logo, dark)} alt="" onError={() => logoFailed(logo)} />
                          ) : (
                            <i aria-hidden="true" />
                          )}
                          {s.team}
                        </span>
                      </td>
                      <td>{seasonRange(s.from, s.to)}</td>
                      {Object.entries(stats).map(([k, value]) => <td key={k} className="num">{value(s)}</td>)}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {unknown.length > 0 && <p className="muted">{t.unknownTeams}</p>}
          </section>
        </>
      )}
    </section>
  );
}
