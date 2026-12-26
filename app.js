import { demoPicture } from './demo.js';
import { flash, focusLines, speedLines } from './maker/effects.js';
import { fit, photoToTone } from './maker/photo.js';

const LONG_SIDE = 2000;
const EFFECTS = {
  none: null,
  focus: ({ seed, amount, opening }) => focusLines({ seed, count: Math.round(320 * amount), clear: opening, weight: 1.3 }),
  speed: ({ seed, amount, opening }) => speedLines({ seed, count: Math.round(160 * amount), gap: opening * 0.6, weight: 1.3 }),
  flash: ({ seed, amount, opening }) => flash({ seed, spikes: Math.round(100 * amount), clear: opening, squash: 1 }),
};
const CHOICES = {
  kind: { dots: 'Dots', lines: 'Lines', cross: 'Cross' },
  effect: { none: 'None', focus: 'Focus', speed: 'Speed', flash: 'Flash' },
};
const SLIDERS = ['period', 'degrees', 'light', 'contrast', 'amount', 'opening'];
const $ = (id) => document.getElementById(id);
const canvas = $('panel');
const ctx = canvas.getContext('2d');

let state = { kind: 'dots', period: 13, degrees: 45, light: 0, contrast: 0.1, effect: 'focus', amount: 1, opening: 0.75, isWhite: false, seed: 7 };
let photo = null;
let frame = 0;
let drawing = 0;

const say = (text) => { $('status').textContent = text; };

function setPhoto(source, width, height) {
  const size = fit(width, height, LONG_SIDE);
  const copy = Object.assign(document.createElement('canvas'), size);
  const copyCtx = copy.getContext('2d', { willReadFrequently: true });
  copyCtx.imageSmoothingQuality = 'high';
  copyCtx.drawImage(source, 0, 0, size.width, size.height);
  photo = copyCtx.getImageData(0, 0, size.width, size.height);
  redraw();
}

async function effectImage() {
  const draw = EFFECTS[state.effect];
  if (!draw) return null;
  const svg = draw(state).replace('fill="#000"', `fill="${state.isWhite ? '#fff' : '#000'}"`);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  return image;
}

async function draw() {
  const turn = ++drawing;
  const { width, height } = photo;
  const image = await effectImage();
  if (turn !== drawing) return;
  const ink = photoToTone(photo, state);
  const out = new ImageData(width, height);
  new Uint32Array(out.data.buffer).forEach((_, i, pixels) => { pixels[i] = ink[i] ? 0xff000000 : 0xffffffff; });
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  ctx.putImageData(out, 0, 0);
  if (image) ctx.drawImage(image, 0, 0, width, height);
}

function redraw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => draw().catch(() => say('That change could not be drawn. Try another setting.')));
}

function showState() {
  SLIDERS.forEach((id) => { $(id).value = state[id]; });
  $('isWhite').checked = state.isWhite;
  $('effectOptions').hidden = state.effect === 'none';
  document.querySelectorAll('.choices button').forEach((b) => b.setAttribute('aria-pressed', String(state[b.parentElement.dataset.name] === b.value)));
}

function update(change) {
  state = { ...state, ...change };
  showState();
  redraw();
}

async function openFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) return say('That is not a picture. Try a JPG or PNG.');
  try {
    const picture = await createImageBitmap(file);
    setPhoto(picture, picture.width, picture.height);
    say('');
  } catch {
    say('This browser cannot open that picture. Try a JPG or PNG.');
  }
}

function save() {
  canvas.toBlob((blob) => {
    if (!blob) return say('The picture could not be saved. Try again.');
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'manga-tone.png' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    say(`Saved, ${canvas.width} × ${canvas.height} pixels.`);
  });
}

for (const box of document.querySelectorAll('.choices')) {
  const { name } = box.dataset;
  box.append(...Object.entries(CHOICES[name]).map(([value, textContent]) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', value, textContent });
    button.onclick = () => update({ [name]: value });
    return button;
  }));
}
SLIDERS.forEach((id) => { $(id).oninput = (e) => update({ [id]: Number(e.target.value) }); });
$('isWhite').onchange = (e) => update({ isWhite: e.target.checked });
$('redraw').onclick = () => update({ seed: state.seed + 1 });
$('save').onclick = save;
$('file').onchange = (e) => openFile(e.target.files[0]);
$('controls').onsubmit = (e) => e.preventDefault();
addEventListener('paste', (e) => openFile(e.clipboardData.files[0]));
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragging'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('dragging'); openFile(e.dataTransfer.files[0]); });

showState();
const demo = demoPicture();
setPhoto(demo, demo.width, demo.height);
