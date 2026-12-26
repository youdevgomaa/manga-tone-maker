import { random } from './random.js';

const f = (n) => String(Math.round(n * 100) / 100);
const polygon = (points) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const svg = (size, d) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="${d}" fill="#000"/></svg>`;
const mix = (a, b, t) => a + (b - a) * t;

/**
 * Lines that rush towards one point. Lines come in bunches with gaps, as an inker would draw them.
 * `clear` is the empty radius (0 to 1), `jitter` how uneven it is, `squash` flattens it to an oval.
 */
export function focusLines({ seed, count = 220, clear = 0.4, jitter = 0.25, weight = 1, squash = 1, center = [0.5, 0.5], size = 2000 }) {
  const next = random(seed);
  const [cx, cy] = center.map((v) => v * size);
  const far = size * 1.5;
  const bunches = Array.from({ length: Math.max(6, Math.round(count / 9)) }, () => next() * Math.PI * 2);
  const lines = Array.from({ length: count }, () => {
    const isBunched = next() < 0.65;
    const angle = isBunched ? bunches[Math.floor(next() * bunches.length)] + (next() - 0.5) * 0.16 : next() * Math.PI * 2;
    const start = (size / 2) * clear * (1 + jitter * (next() * 2 - 0.6));
    const half = (weight * mix(0.0016, 0.0085, next() ** 2.2));
    const at = (radius, a) => [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius * (radius === far ? 1 : squash)];
    return polygon([at(start, angle), at(far, angle - half), at(far, angle + half)]);
  });
  return svg(size, lines.join(''));
}

/** Tapered lines in one direction. `taper` is where the ink is thickest: 0 left, 1 right. */
export function speedLines({ seed, count = 120, weight = 1, angle = 0, taper = 0, gap = 0, size = 2000 }) {
  const next = random(seed);
  const middle = size / 2;
  const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const turn = ([x, y]) => [middle + x * c - y * s, middle + x * s + y * c];
  const reach = size * 0.75;
  const lines = Array.from({ length: count }, () => {
    const side = next() < 0.5 ? -1 : 1;
    const y = gap ? side * mix(gap * middle, reach, next()) : (next() * 2 - 1) * reach;
    const half = weight * size * mix(0.0004, 0.0042, next() ** 2.4);
    const length = mix(0.55, 1.5, next()) * size;
    const from = taper === 0.5 ? (next() - 0.5) * size - length / 2 : -reach;
    const [x0, x1] = taper === 1 ? [reach, reach - length] : [from, from + length];
    if (taper === 0.5) return polygon([[x0, y], [(x0 + x1) / 2, y - half], [x1, y], [(x0 + x1) / 2, y + half]].map(turn));
    return polygon([[x0, y - half], [x1, y], [x0, y + half]].map(turn));
  });
  return svg(size, lines.join(''));
}

/** Solid black with a spiky opening: the "flash" behind a shout or a shock. */
export function flash({ seed, spikes = 90, clear = 0.8, depth = 0.4, squash = 0.72, size = 2000 }) {
  const next = random(seed);
  const middle = size / 2;
  const step = (Math.PI * 2) / spikes;
  const at = (radius, a) => [middle + Math.cos(a) * radius * middle, middle + Math.sin(a) * radius * middle * squash];
  const edge = Array.from({ length: spikes }, (_, i) => {
    const a = i * step + (next() - 0.5) * step * 0.7;
    const isLong = next() < 0.3;
    return [at(clear * (1 - depth * (isLong ? 0.6 + next() * 0.4 : next() * 0.45)), a), at(clear * (1 + next() * 0.12), a + step * 0.5)];
  }).flat();
  // The hole runs the other way round than the frame, so it stays empty.
  return svg(size, `M0 0H${size}V${size}H0Z${polygon([...edge].reverse())}`);
}
