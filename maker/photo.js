import { halftone, screenAt } from './screen.js';

const LUMA = [0.2126, 0.7152, 0.0722];
/** Near-black becomes solid and near-white becomes paper: single stray dots look like dirt. */
const DIRT = 0.05;
const clean = (v) => { if (v < DIRT) return 0; return v > 1 - DIRT ? 1 : v; };

/** Ink table for the 256 greys. `light` moves the middle, `contrast` steepens it; both run from -1 to 1. */
export function darknessTable({ light = 0, contrast = 0 } = {}) {
  const slope = contrast >= 0 ? 1 + contrast * 3 : 1 + contrast * 0.8;
  return Float32Array.from({ length: 256 }, (_, grey) => clean((0.5 - grey / 255) * slope + 0.5 - light * 0.5));
}

/** RGBA pixels (as from a canvas) to black dots on white. Transparent parts count as paper. */
export function photoToTone({ data, width, height }, { kind, period, degrees, light, contrast }) {
  const table = darknessTable({ light, contrast });
  const darkness = (x, y) => {
    const i = (y * width + x) * 4;
    const alpha = data[i + 3] / 255;
    const luma = LUMA[0] * data[i] + LUMA[1] * data[i + 1] + LUMA[2] * data[i + 2];
    return table[Math.round(luma * alpha + 255 * (1 - alpha))];
  };
  return halftone(width, height, darkness, screenAt(kind, period, degrees));
}

/** Longest side becomes `target`, shape stays. */
export function fit(width, height, target) {
  const scale = target / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
