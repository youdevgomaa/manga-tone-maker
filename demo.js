/** Grey landscape shown before a picture is opened, so the tones have something to work on. */
const WIDTH = 1500;
const HEIGHT = 1100;

function shade(ctx, [x0, y0, x1, y1], from, to) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}

function ridge(ctx, points, from, to) {
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  points.forEach(([x, y]) => ctx.lineTo(x * WIDTH, y * HEIGHT));
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.fillStyle = shade(ctx, [0, HEIGHT * 0.4, 0, HEIGHT], from, to);
  ctx.fill();
}

export function demoPicture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = shade(ctx, [0, 0, 0, HEIGHT * 0.75], '#555', '#fff');
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.beginPath();
  ctx.arc(WIDTH * 0.5, HEIGHT * 0.44, 210, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ridge(ctx, [[0, 0.62], [0.14, 0.5], [0.24, 0.58], [0.38, 0.44], [0.5, 0.6], [0.63, 0.47], [0.78, 0.6], [0.9, 0.5], [1, 0.58]], '#aaa', '#eee');
  ridge(ctx, [[0, 0.74], [0.2, 0.62], [0.36, 0.75], [0.55, 0.68], [0.74, 0.76], [0.88, 0.64], [1, 0.72]], '#444', '#bbb');
  ridge(ctx, [[0, 0.86], [0.3, 0.8], [0.6, 0.88], [1, 0.8]], '#000', '#111');
  return canvas;
}
