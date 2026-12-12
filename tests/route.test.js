import { describe, it, expect } from 'vitest';
import { parseRoute, formatRoute } from '../src/route.js';

describe('route', () => {
  it('parses team, country and player from the hash', () => {
    expect(parseRoute('#team=EDM&country=CAN&player=8478402')).toEqual({ team: 'EDM', country: 'CAN', player: 8478402 });
    expect(parseRoute('#/player=5')).toEqual({ team: null, country: null, player: 5 });
    expect(parseRoute('')).toEqual({ team: null, country: null, player: null });
  });

  it('ignores a malformed player id', () => {
    expect(parseRoute('#player=abc').player).toBeNull();
    expect(parseRoute('#player=-3').player).toBeNull();
    expect(parseRoute('#player=1.5').player).toBeNull();
  });

  it('formats a route and round-trips', () => {
    expect(formatRoute({ team: 'EDM', country: null, player: 8478402 })).toBe('#team=EDM&player=8478402');
    expect(formatRoute({ team: null, country: null, player: null })).toBe('');
    const route = { team: 'TOR', country: 'USA', player: 4 };
    expect(parseRoute(formatRoute(route))).toEqual(route);
  });
});
