import { describe, it, expect } from 'vitest';
import { spreadCircles } from '../src/spread.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('spreadCircles', () => {
  it('leaves circles that do not overlap in place', () => {
    const out = spreadCircles([{ key: 'A', x: 0, y: 0, r: 10 }, { key: 'B', x: 100, y: 0, r: 10 }]);
    expect(out).toEqual({ A: [0, 0], B: [100, 0] });
  });

  it('pushes overlapping circles apart, moving the smaller one more', () => {
    const out = spreadCircles([{ key: 'ANA', x: 100, y: 100, r: 40 }, { key: 'LAK', x: 95, y: 100, r: 10 }], 4);
    expect(dist(out.ANA, out.LAK)).toBeGreaterThanOrEqual(54 - 1e-6);
    expect(dist(out.ANA, [100, 100])).toBeLessThan(dist(out.LAK, [95, 100]));
    expect(out.LAK[0]).toBeLessThan(out.ANA[0]); // keeps the side it was on
  });

  it('separates circles on the same spot and resolves chains', () => {
    const out = spreadCircles([
      { key: 'A', x: 0, y: 0, r: 10 },
      { key: 'B', x: 0, y: 0, r: 10 },
      { key: 'C', x: 5, y: 3, r: 10 },
    ]);
    for (const [p, q] of [['A', 'B'], ['A', 'C'], ['B', 'C']]) expect(dist(out[p], out[q])).toBeGreaterThanOrEqual(24 - 0.5);
  });
});
