// Integer-avalanche value noise (same family as the reference implementation's natural grain hash:
// no sine-hash diagonal correlation at large document coordinates).

function imul(a, b) {
  return Math.imul(a, b);
}

function grainHash(ix, iy) {
  let n = (imul(ix | 0, 0x9e3779b9) ^ imul(iy | 0, 0x85ebca6b)) >>> 0;
  n = imul(n ^ (n >>> 16), 0x7feb352d) >>> 0;
  n = imul(n ^ (n >>> 15), 0x846ca68b) >>> 0;
  n = (n ^ (n >>> 16)) >>> 0;
  return (n >>> 8) / 16777216;
}

export function vnoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = grainHash(ix, iy);
  const b = grainHash(ix + 1, iy);
  const c = grainHash(ix, iy + 1);
  const d = grainHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function tooth(x, y, scale) {
  return 0.72 * vnoise(x / scale, y / scale) +
    0.28 * vnoise(x / (scale * 3.5) + 19.7, y / (scale * 3.5) + 4.3);
}

export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
