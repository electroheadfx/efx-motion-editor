// Ink-band metrics, ported verbatim from the 011 prototype's metrics block,
// itself copied from spike 010's probe/measure-band.mjs: the reference and the
// candidate are measured with ONE definition. R1/R2/MAXLAG and the core-window
// insets are part of the 011 anisotropy gate; do not retune them here.

const R1 = 2;
const R2 = 6;
const MAXLAG = 8;
const INK_MEAN = 240;

function boxBlur(field, cw, ch, r) {
  const tmp = new Float32Array(cw * ch);
  const out = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const a = Math.max(0, x - r);
      const b = Math.min(cw - 1, x + r);
      let s = 0;
      for (let xx = a; xx <= b; xx += 1) s += field[y * cw + xx];
      tmp[y * cw + x] = s / (b - a + 1);
    }
  }
  for (let y = 0; y < ch; y += 1) {
    const a = Math.max(0, y - r);
    const b = Math.min(ch - 1, y + r);
    for (let x = 0; x < cw; x += 1) {
      let s = 0;
      for (let yy = a; yy <= b; yy += 1) s += tmp[yy * cw + x];
      out[y * cw + x] = s / (b - a + 1);
    }
  }
  return out;
}

function maskedBandField(field, mask, cw, ch) {
  const weighted = new Float32Array(cw * ch);
  for (let i = 0; i < weighted.length; i += 1) weighted[i] = field[i] * mask[i];
  const loW = boxBlur(weighted, cw, ch, R1);
  const hiW = boxBlur(weighted, cw, ch, R2);
  const loM = boxBlur(mask, cw, ch, R1);
  const hiM = boxBlur(mask, cw, ch, R2);
  const band = new Float32Array(cw * ch);
  const valid = new Uint8Array(cw * ch);
  for (let i = 0; i < field.length; i += 1) {
    if (mask[i] < 0.5) continue;
    if (loM[i] < 0.85 || hiM[i] < 0.85) continue;
    band[i] = loW[i] / loM[i] - hiW[i] / hiM[i];
    valid[i] = 1;
  }
  return { band, valid };
}

export function anisotropy(field, mask, cw, ch) {
  const { band, valid } = maskedBandField(field, mask, cw, ch);
  const corr = (dx, dy) => {
    let n = 0;
    let sa = 0;
    let sb = 0;
    let sab = 0;
    let sa2 = 0;
    let sb2 = 0;
    for (let y = 0; y < ch; y += 1) {
      const yy = y + dy;
      if (yy < 0 || yy >= ch) continue;
      for (let x = 0; x < cw; x += 1) {
        const xx = x + dx;
        if (xx < 0 || xx >= cw) continue;
        const i = y * cw + x;
        const j = yy * cw + xx;
        if (!valid[i] || !valid[j]) continue;
        const a = band[i];
        const b = band[j];
        sa += a; sb += b; sab += a * b; sa2 += a * a; sb2 += b * b; n += 1;
      }
    }
    if (n < 32) return null;
    const ma = sa / n;
    const mb = sb / n;
    const va = sa2 / n - ma * ma;
    const vb = sb2 / n - mb * mb;
    if (va <= 1e-12 || vb <= 1e-12) return null;
    return (sab / n - ma * mb) / Math.sqrt(va * vb);
  };
  const along = [];
  const across = [];
  for (let k = 1; k <= MAXLAG; k += 1) {
    const a = corr(k, 0);
    const c = corr(0, k);
    if (a !== null) along.push(a);
    if (c !== null) across.push(c);
  }
  if (!along.length || !across.length) return null;
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = mean(along);
  const mc = mean(across);
  return { along: ma, across: mc, diff: ma - mc };
}

// rgba is the GL readback (bottom-left origin). Returns the 011 gate numbers
// on the core window: ink height (like-for-like width) and acAlong/acAcross.
export function measureInk(rgba, w, h) {
  const luma = new Float32Array(w * h);
  const mean = new Float32Array(w * h);
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    const srcY = h - 1 - y;
    for (let x = 0; x < w; x += 1) {
      const o = (srcY * w + x) * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const i = y * w + x;
      luma[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      mean[i] = (r + g + b) / 3;
      if (mean[i] < INK_MEAN) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { error: 'no ink' };
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const dx = Math.max(3, Math.round(bw * 0.08));
  const dy = Math.max(3, Math.round(bh * 0.2));
  const cx0 = x0 + dx;
  const cy0 = y0 + dy;
  const cx1 = Math.max(cx0 + 8, x1 + 1 - dx);
  const cy1 = Math.max(cy0 + 8, y1 + 1 - dy);
  const cw = cx1 - cx0;
  const chh = cy1 - cy0;
  if (cw < 8 || chh < 8) return { error: 'core too small', inkHeight: bh };
  const bandLuma = new Float32Array(cw * chh);
  const mask = new Float32Array(cw * chh);
  let paper = 0;
  let i = 0;
  for (let y = cy0; y < cy1; y += 1) {
    for (let x = cx0; x < cx1; x += 1) {
      const j = y * w + x;
      bandLuma[i] = luma[j];
      mask[i] = mean[j] < INK_MEAN ? 1 : 0;
      if (mask[i] < 0.5) paper += 1;
      i += 1;
    }
  }
  const aniso = anisotropy(bandLuma, mask, cw, chh);
  const r2 = (v) => (v === null || v === undefined ? null : Math.round(v * 1000) / 1000);
  return {
    inkHeight: bh,
    bbox: `${bw}×${bh}`,
    core: `${cw}×${chh}`,
    paperFrac: Math.round((paper / (cw * chh)) * 1000) / 1000,
    acAlong: aniso ? r2(aniso.along) : null,
    acAcross: aniso ? r2(aniso.across) : null,
  };
}
