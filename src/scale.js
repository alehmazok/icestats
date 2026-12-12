// Sequential one-hue (blue) ramp from few to many players; 0 players uses a neutral gray.
// Actual colors are CSS variables (--seq-1..5, --map-empty) defined per theme in styles.css.
export const EMPTY = 'var(--map-empty)';
const STEPS = [1, 2, 3, 4, 5].map((i) => `var(--seq-${i})`);

// Builds up to 5 bins on a log-ish scale up to `max`, e.g. 1 | 2–3 | 4–9 | 10–29 | 30+.
export function makeScale(max) {
  if (max <= 0) return { color: () => EMPTY, bins: [] };
  const n = Math.min(STEPS.length, max);
  const edges = [1];
  for (let i = 1; i < n; i++) {
    const edge = Math.round(Math.pow(max, i / n));
    edges.push(Math.max(edge, edges[i - 1] + 1));
  }
  const bins = edges
    .filter((e) => e <= max)
    .map((from, i, arr) => ({ from, to: i + 1 < arr.length ? arr[i + 1] - 1 : max }));
  const palette = STEPS.slice(STEPS.length - bins.length);
  bins.forEach((b, i) => (b.color = palette[i]));
  const color = (v) => {
    if (!v) return EMPTY;
    for (let i = bins.length - 1; i >= 0; i--) if (v >= bins[i].from) return bins[i].color;
    return EMPTY;
  };
  return { color, bins };
}
