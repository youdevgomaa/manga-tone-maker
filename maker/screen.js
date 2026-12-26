/**
 * Halftone screens. A screen turns a position into a rank from 0 to 1, spread evenly over
 * the area, so "ink where rank < density" always gives exactly that much ink.
 */
const STEPS = 256;
const wrap = (v) => v - Math.floor(v);

const roundSpot = (a, b) => 0.5 - (Math.cos(2 * Math.PI * a) + Math.cos(2 * Math.PI * b)) / 4;

/** Sorted spot values: position in the list is the share of the cell that prints before them. */
const ROUND_ORDER = Float32Array.from({ length: STEPS * STEPS }, (_, i) =>
  roundSpot(((i % STEPS) + 0.5) / STEPS, (Math.floor(i / STEPS) + 0.5) / STEPS)).sort();

function shareBelow(value) {
  let [low, high] = [0, ROUND_ORDER.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (ROUND_ORDER[middle] < value) low = middle + 1; else high = middle;
  }
  return low / ROUND_ORDER.length;
}
const RANK_STEPS = 4096;
const RANK_TABLE = Float32Array.from({ length: RANK_STEPS + 1 }, (_, i) => shareBelow(i / RANK_STEPS));

/** a and b count cells along the two screen axes. */
export const SCREENS = {
  dots: (a, b) => RANK_TABLE[Math.round(roundSpot(a, b) * RANK_STEPS)],
  lines: (a) => Math.abs(wrap(a) - 0.5) * 2,
  cross: (a, b) => {
    const nearest = Math.min(Math.abs(wrap(a) - 0.5), Math.abs(wrap(b) - 0.5)) * 2;
    return 1 - (1 - nearest) ** 2;
  },
};

/** Screen for any angle, in pixels. Used for photos and gradients, which don't have to tile. */
export function screenAt(kind, period, degrees) {
  const screen = SCREENS[kind];
  const [c, s] = [Math.cos((degrees * Math.PI) / 180) / period, Math.sin((degrees * Math.PI) / 180) / period];
  return (x, y) => screen(x * c + y * s, y * c - x * s);
}

/** 1 = ink. `darkness(x, y)` returns the wanted share of ink from 0 to 1. */
export function halftone(width, height, darkness, screen) {
  const ink = new Uint8Array(width * height);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const share = darkness(x, y);
    if (share >= 1 || screen(x + 0.5, y + 0.5) < share) ink[i] = 1;
  }
  return ink;
}

/** A quarter pixel off centre, so lines can be an odd or an even number of pixels wide. */
const PHASE = 0.25;
const DIRECTIONS = { diagonal: [[1, 1], [1, -1]], horizontal: [[0, 1], [1, 0]], vertical: [[1, 0], [0, 1]] };

/** Seamless tone. The size is rounded so a whole number of cells fits, which keeps the seam invisible. */
export function toneTile({ kind, direction = 'diagonal', lpi, density, dpi = 600, target = 600 }) {
  const [[ax, ay], [bx, by]] = DIRECTIONS[direction];
  const step = (dpi / lpi) * Math.hypot(ax, ay);
  const cells = Math.max(1, Math.round(target / step));
  const size = Math.round(cells * step);
  const k = cells / size;
  const screen = SCREENS[kind];
  const at = (x, y) => screen((ax * x + ay * y) * k, (bx * x + by * y) * k);
  const ink = halftone(size, size, () => density, (x, y) => at(x + PHASE, y + PHASE));
  return { ink, width: size, height: size };
}
