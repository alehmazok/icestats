import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import { numericToAlpha3, countryName } from './countries.js';
import { EMPTY } from './scale.js';

const WIDTH = 960;
const HEIGHT = 520;

const land = feature(world, world.objects.countries).features.filter((f) => f.id !== '010'); // no Antarctica

export const REGIONS = {
  world: { label: 'Мир', bbox: null },
  na: { label: 'Северная Америка', bbox: [-168, 14, -52, 72] },
  eu: { label: 'Европа', bbox: [-11, 36, 42, 71] },
};

function bboxFeature([w, s, e, n]) {
  return { type: 'MultiPoint', coordinates: [[w, s], [e, n], [w, n], [e, s], [(w + e) / 2, n], [(w + e) / 2, s]] };
}

export default function WorldMap({ counts, color, selected, onSelect, region }) {
  const [hover, setHover] = useState(null);

  const { path, shapes } = useMemo(() => {
    const projection = geoNaturalEarth1();
    const r = REGIONS[region].bbox;
    projection.fitExtent([[8, 8], [WIDTH - 8, HEIGHT - 8]], r ? bboxFeature(r) : { type: 'Sphere' });
    const path = geoPath(projection);
    const shapes = land.map((f) => ({ id: f.id, a3: numericToAlpha3(f.id), d: path(f) }));
    return { path, shapes };
  }, [region]);

  const graticule = useMemo(() => path(geoGraticule10()), [path]);
  const sphere = useMemo(() => path({ type: 'Sphere' }), [path]);

  return (
    <div className="map-wrap" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="map" role="img" aria-label="Карта мира: страны рождения игроков">
        <path d={sphere} className="sphere" />
        <path d={graticule} className="graticule" />
        {shapes.map((s) => {
          const n = (s.a3 && counts[s.a3]) || 0;
          const isSel = selected && s.a3 === selected;
          return (
            <path
              key={s.id}
              d={s.d}
              style={{ fill: n ? color(n) : EMPTY }}
              className={`country${n ? ' has-players' : ''}${isSel ? ' selected' : ''}`}
              onMouseMove={(e) => {
                const box = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                setHover({ a3: s.a3, n, x: e.clientX - box.left, y: e.clientY - box.top });
              }}
              onClick={() => n && onSelect(isSel ? null : s.a3)}
            />
          );
        })}
        {/* draw the selected outline on top so it is not hidden by neighbours */}
        {selected && shapes.filter((s) => s.a3 === selected).map((s) => <path key="sel" d={s.d} className="selected-outline" />)}
      </svg>
      {hover && hover.a3 && (
        <div className="tooltip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
          <strong>{countryName(hover.a3)}</strong>
          <span>{hover.n ? `${hover.n} ${plural(hover.n)}` : 'нет игроков'}</span>
        </div>
      )}
    </div>
  );
}

export function plural(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'игрок';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'игрока';
  return 'игроков';
}
