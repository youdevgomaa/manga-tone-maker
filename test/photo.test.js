import assert from 'node:assert/strict';
import { test } from 'node:test';
import { darknessTable, fit, photoToTone } from '../maker/photo.js';

const flat = (grey, alpha = 255, size = 240) => ({ width: size, height: size, data: Uint8ClampedArray.from({ length: size * size * 4 }, (_, i) => (i % 4 === 3 ? alpha : grey)) });
const share = (ink) => ink.reduce((a, b) => a + b, 0) / ink.length;
const look = { kind: 'dots', period: 12, degrees: 45, light: 0, contrast: 0 };

test('ink follows the grey of the photo for every screen', () => {
  for (const kind of ['dots', 'lines', 'cross']) for (const grey of [32, 128, 200]) {
    const got = share(photoToTone(flat(grey), { ...look, kind }));
    assert.ok(Math.abs(got - (1 - grey / 255)) < 0.03, `${kind} ${grey}: ${got}`);
  }
});

test('white and transparent stay paper, black is solid', () => {
  assert.equal(share(photoToTone(flat(255), look)), 0);
  assert.equal(share(photoToTone(flat(0, 0), look)), 0);
  assert.ok(share(photoToTone(flat(0), look)) > 0.999);
});

test('light removes ink, contrast pushes greys apart', () => {
  assert.ok(darknessTable({ light: 0.5 })[100] < darknessTable()[100]);
  const steep = darknessTable({ contrast: 0.8 });
  assert.ok(steep[60] > darknessTable()[60] && steep[200] < darknessTable()[200]);
  for (const v of steep) assert.ok(v >= 0 && v <= 1);
});

test('fit keeps the shape', () => {
  assert.deepEqual(fit(4000, 3000, 2000), { width: 2000, height: 1500 });
  assert.deepEqual(fit(300, 600, 2000), { width: 1000, height: 2000 });
});

test('near-black has no pinholes and near-white no stray dots', () => {
  assert.equal(share(photoToTone(flat(250), look)), 0);
  for (const period of [12, 13, 13.5]) assert.equal(share(photoToTone(flat(8), { ...look, period })), 1);
});
