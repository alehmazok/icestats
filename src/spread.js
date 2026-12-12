// Nudges overlapping circles apart (e.g. Anaheim and Los Angeles are 40 km apart, which is a few
// pixels on the map). Takes [{ key, x, y, r }] and returns { key: [x, y] } with at least `gap`
// pixels between circles. Each overlapping pair is pushed apart along the line between their
// centres, a few rounds until nothing overlaps. Circles that do not overlap stay where they are.
export function spreadCircles(circles, gap = 4, rounds = 50) {
  const pos = circles.map((c) => ({ ...c }));
  for (let round = 0; round < rounds; round++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i];
        const b = pos[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const need = a.r + b.r + gap;
        if (d >= need) continue;
        if (d < 1e-6) {
          // same spot: split them sideways
          dx = 1;
          dy = 0;
          d = 1;
        }
        // the bigger circle moves less
        const push = need - d;
        const wa = b.r / (a.r + b.r);
        const wb = a.r / (a.r + b.r);
        a.x -= (dx / d) * push * wa;
        a.y -= (dy / d) * push * wa;
        b.x += (dx / d) * push * wb;
        b.y += (dy / d) * push * wb;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return Object.fromEntries(pos.map((c) => [c.key, [c.x, c.y]]));
}
