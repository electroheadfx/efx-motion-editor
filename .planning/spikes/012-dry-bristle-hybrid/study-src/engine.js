import { clamp, smoothstep, tooth, vnoise } from './noise.js';

// Natural bristle engine port (reference WGSL):
// - dab spacing is 1% of the brush diameter (brush spacing = 1);
// - the sampled tip is geometric contact only, sampled at LOD 0 (no
//   pre-averaging: its porous grain must survive), uv.x along the travel
//   and uv.y across the stroke width;
// - release per dab follows the WC contact law: the paper tooth gates the
//   deposit while the film is thin and the support is still bare, and that
//   gate closes as the existing coverage buries it (Paper contact 65%);
// - color coverage is optical (1 - exp(-added * 300)), independent of the
//   relief height; the film grows slowly (HEIGHT_GAIN), so the tooth pattern
//   is frozen into the height map and stays embossed under the paint while
//   the color saturates;
// - the height is written to the nearest texel (the GPU writes one texel per
//   fragment): bilinear spreading would erase the paper grain we want to
//   emboss.
// Buffers: px = premultiplied pigment + coverage, ph = mobile film height.
//
// Spike 012 additions (study side):
// - strokeMode 'hybrid': the sampled tip seeds the clumps (position / width /
//   load) and a hair/chunk accumulation is swept in arc space (the 011
//   forward-sweep lesson). No per-dab tip stamp; the tip stroke stays as the
//   control arm.
// - bodyGrain (axis 2): the same paper tooth that gates thin paint keeps
//   starving the hollows inside the paint body, so the grain reads through
//   the stroke instead of only at its silhouette. One tooth drives deposit
//   and relief.
// - per-stroke seeded determinism: no Math.random; every stroke's 32-bit seed
//   is derived from the UI seed and the stroke index, and rides the info
//   readout. reset() restarts the sequence so a demo replays identically.
const SPACING_RATIO = 0.01;
const PROFILE_BINS = 256;
const OPTICAL = 300;
const HEIGHT_GAIN = 0.45;
// Canvas contact panel: Paper contact 65%, Light-touch cut 90, Cutoff
// softness 20. Pressure is the demo's constant pen feel.
const PAPER_CONTACT = 0.65;
const PRESSURE = 0.65;
const TIP_LO = 0.005;
const TIP_HI = 0.22;

// The 011 forward-sweep letter, carried into the study:
// - samples every 0.5 px of arc, one Gaussian along-kernel (sigma 0.95 px)
//   normalised so a pixel is painted once by the hairs that passed over it;
// - each clump's across profile is precomputed in epochs (8 px of arc) and
//   linearly interpolated (the hairs' tangential wander);
// - one normalisation per clump (the analytic sum of the hair loads), so the
//   entry taper is not renormalised away.
const ARC_STEP = 0.5;
const SIG_A = 0.95;
const HYB_EPOCH = 8;
const HYB_BAND_STEP = 0.25;
const HYB_GAIN = 0.6;
const MAX_CLUMPS = 48;
// Body grain (axis 2): how strongly a tooth valley starves the paint inside
// the body (0 = the shipped study law).
const BODY_STARVE = 0.5;

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

function initialLoad(load) {
  const amount = 0.045 * (1 - Math.exp(-load / 0.05)) + 0.955 * Math.pow(load, 3.5);
  return amount * 6.64 * 1.15;
}

function sampleTip(mask, w, h, x, y) {
  if (x < -0.5 || y < -0.5 || x > w - 0.5 || y > h - 0.5) return 0;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const x0 = ix < 0 ? 0 : ix >= w ? w - 1 : ix;
  const x1 = ix + 1 < 0 ? 0 : ix + 1 >= w ? w - 1 : ix + 1;
  const y0 = iy < 0 ? 0 : iy >= h ? h - 1 : iy;
  const y1 = iy + 1 < 0 ? 0 : iy + 1 >= h ? h - 1 : iy + 1;
  const a = mask[y0 * w + x0] * (1 - fx) + mask[y0 * w + x1] * fx;
  const b = mask[y1 * w + x0] * (1 - fx) + mask[y1 * w + x1] * fx;
  return a * (1 - fy) + b * fy;
}

// The clump's across centre at an arc: its own slow undulation plus the
// bundle's shared wander. The 011 lesson: the phases carry a small gradient
// across the bundle so the channels open and close without crossing.
function clumpCentre(g, s) {
  const undul = 0.8 * Math.sin((2 * Math.PI * s) / 130 + g.ph) +
    0.28 * Math.sin((2 * Math.PI * s) / (130 * 0.41) + g.ph2);
  const bundle = 0.5 * Math.sin((2 * Math.PI * s) / 260 + 0.7) +
    0.35 * Math.sin((2 * Math.PI * s) / (260 * 1.7) + 2.1);
  return g.centre + undul + bundle;
}

export class Engine {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Float32Array(w * h * 4);
    this.ph = new Float32Array(w * h);
    this.stroke = null;
    this.tip = null;
    this.stamp = null;
    this.stampKey = '';
    this.tooth = null;
    this.toothScale = 0;
    this.toothDirty = false;
    this.profile = new Float32Array(PROFILE_BINS);
    this.tint = new Float32Array(PROFILE_BINS);
    this.baseAvail = 1;
    this.dirty = true;
    this._strokeCount = 0;
    this.onStroke = null;
  }

  reset() {
    this.px.fill(0);
    this.ph.fill(0);
    this.stroke = null;
    this._strokeCount = 0;
    this.dirty = true;
  }

  setTip(image) {
    const c = document.createElement('canvas');
    c.width = image.naturalWidth;
    c.height = image.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const mask = new Float32Array(c.width * c.height);
    for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] / 255;
    this.tip = { w: c.width, h: c.height, mask };
    this.stamp = null;
    this.stampKey = '';
  }

  // Deterministic stroke seed: the UI seed and the stroke index fold into a
  // 32-bit integer. reset() restarts the sequence so a demo replays exactly.
  nextStrokeSeed(params) {
    const base = Math.round(params.seed ?? 1337) & 0xffffff;
    this._strokeCount = (this._strokeCount + 1) >>> 0;
    return (Math.imul(base ^ 0x9e3779b9, 0x85ebca6b) ^
      Math.imul(this._strokeCount, 0xc2b2ae35)) >>> 0;
  }

  ensureTooth(scale) {
    if (this.tooth && this.toothScale === scale) return;
    const t = new Float32Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) t[y * this.w + x] = tooth(x + 0.5, y + 0.5, scale);
    }
    this.tooth = t;
    this.toothScale = scale;
    this.toothDirty = true;
  }

  // Sample the tip at LOD 0 into a dab-sized grid: tip x runs along the
  // travel, tip y across the stroke width. No box averaging: the porous
  // grain is aliased down exactly like the GPU's level-0 sample, and the
  // overlapping dabs average it out into granular striations.
  buildStamp(size, useTip) {
    const key = `${Math.round(size)}:${useTip ? 1 : 0}`;
    if (this.stamp && this.stampKey === key) return this.stamp;
    const width = Math.max(16, Math.round(size));
    const across = width;
    let alongPx = width;
    let src = null;
    let srcW = 0;
    let srcH = 0;
    if (useTip && this.tip) {
      src = this.tip.mask;
      srcW = this.tip.w;
      srcH = this.tip.h;
      alongPx = width * (srcW / srcH);
    }
    const along = Math.max(8, Math.round(alongPx));
    const axs = [];
    const ays = [];
    const al = [];
    if (src) {
      for (let j = 0; j < across; j++) {
        const v = (j + 0.5) / across;
        const sy = v * srcH - 0.5;
        for (let i = 0; i < along; i++) {
          const u = (i + 0.5) / along;
          const a = sampleTip(src, srcW, srcH, u * srcW - 0.5, sy);
          if (a <= 0.004) continue;
          axs.push(u - 0.5);
          ays.push(v - 0.5);
          al.push(a);
        }
      }
    } else {
      for (let j = 0; j < across; j++) {
        const ay = (j + 0.5) / across - 0.5;
        for (let i = 0; i < along; i++) {
          const ax = (i + 0.5) / along - 0.5;
          const r = Math.sqrt(ax * ax + ay * ay) * 2;
          const a = 1 - smoothstep(0.9, 1, r);
          if (a <= 0.004) continue;
          axs.push(ax);
          ays.push(ay);
          al.push(a);
        }
      }
    }
    this.stamp = {
      width,
      alongPx,
      ax: new Float32Array(axs),
      ay: new Float32Array(ays),
      al: new Float32Array(al),
    };
    this.stampKey = key;
    return this.stamp;
  }

  // ------------------------------------------------------------------ clumps
  // The sampled tip seeds the clump identities. Its alpha, averaged along the
  // travel and binned across the width, is the cross-section silhouette; each
  // contiguous run above the contact threshold is a clump with a position, a
  // width and a load straight from the tip. No per-dab tip stamp lives here.
  tipLanes() {
    const tip = this.tip;
    if (!tip) return null;
    const BINS = 128;
    const US = 48;
    const prof = new Float32Array(BINS);
    for (let j = 0; j < BINS; j++) {
      const sy = ((j + 0.5) / BINS) * tip.h - 0.5;
      let sum = 0;
      for (let i = 0; i < US; i++) {
        const sx = ((i + 0.5) / US) * tip.w - 0.5;
        sum += smoothstep(TIP_LO, TIP_HI, sampleTip(tip.mask, tip.w, tip.h, sx, sy));
      }
      prof[j] = sum / US;
    }
    const sm = new Float32Array(BINS);
    for (let j = 0; j < BINS; j++) {
      sm[j] = (prof[Math.max(0, j - 1)] + 2 * prof[j] + prof[Math.min(BINS - 1, j + 1)]) / 4;
    }
    const THR = 0.10;
    let runs = [];
    let start = -1;
    for (let j = 0; j <= BINS; j++) {
      const on = j < BINS && sm[j] > THR;
      if (on && start < 0) start = j;
      if (!on && start >= 0) {
        runs.push({ a: start, b: j - 1 });
        start = -1;
      }
    }
    if (!runs.length) return null;
    // Cap the clump count by merging the narrowest run into its tighter
    // neighbour: no holes appear where the tip did cover.
    while (runs.length > MAX_CLUMPS) {
      let mi = 0;
      for (let i = 1; i < runs.length; i++) {
        if (runs[i].b - runs[i].a < runs[mi].b - runs[mi].a) mi = i;
      }
      const gapL = mi > 0 ? runs[mi].a - runs[mi - 1].b : Infinity;
      const gapR = mi < runs.length - 1 ? runs[mi + 1].a - runs[mi].b : Infinity;
      if (gapL <= gapR && mi > 0) {
        runs[mi - 1].b = runs[mi].b;
        runs.splice(mi, 1);
      } else if (mi < runs.length - 1) {
        runs[mi + 1].a = runs[mi].a;
        runs.splice(mi, 1);
      } else {
        break;
      }
    }
    return runs.map(({ a, b }) => {
      let mean = 0;
      for (let j = a; j <= b; j++) mean += sm[j];
      mean /= b - a + 1;
      return {
        c: (a + b + 1) / 2 / BINS - 0.5,
        w: (b - a + 1) / BINS,
        load: mean,
      };
    });
  }

  // Fallback when the tip is unavailable: 011-style heavy-tailed lanes.
  proceduralLanes(rnd) {
    const n = 16;
    const raw = [];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const t = rnd();
      const w = 0.35 + 1.3 * t * t;
      const ch = 0.06 + 0.12 * rnd() * rnd();
      raw.push({ w, ch, load: 0.55 + 0.45 * rnd() });
      total += w + ch;
    }
    const lanes = [];
    let cursor = 0;
    for (const r of raw) {
      const w = r.w / total;
      lanes.push({ c: cursor + w / 2 - 0.5, w, load: r.load });
      cursor += (r.w + r.ch) / total;
    }
    return lanes;
  }

  seedClumps(p, seedInt, size) {
    const rnd = mulberry32(seedInt ^ 0x9e3779b9);
    const acrossPx = size;
    let lanes = null;
    if (p.tipStamp !== false && this.tip) lanes = this.tipLanes();
    if (!lanes || lanes.length < 2) lanes = this.proceduralLanes(rnd);
    const pitch = clamp(p.hybPitch ?? 2.4, 0.8, 8);
    let maxLoad = 0;
    for (const l of lanes) maxLoad = Math.max(maxLoad, l.load);
    maxLoad = Math.max(1e-3, maxLoad);
    const clumps = [];
    for (const l of lanes) {
      const wPx = Math.max(2, l.w * acrossPx * (0.88 + 0.24 * rnd()));
      const load = clamp((l.load / maxLoad) * (0.88 + 0.24 * rnd()), 0.08, 1.1);
      const centre = (l.c + (rnd() - 0.5) * 0.015) * acrossPx;
      const count = Math.max(1, Math.round(wPx / pitch));
      const span = Math.max(0, wPx - pitch * 0.94);
      const minD = pitch * 0.45;
      const offs = [];
      for (let tries = 0; tries < count * 60 && offs.length < count; tries++) {
        const cand = (rnd() - 0.5) * span;
        let ok = true;
        for (const o of offs) {
          if (Math.abs(o - cand) < minD) {
            ok = false;
            break;
          }
        }
        if (ok) offs.push(cand);
      }
      while (offs.length < count) offs.push((rnd() - 0.5) * span);
      const hairs = [];
      let loadSum = 0;
      for (const off of offs) {
        const hl = 0.8 + 0.4 * rnd();
        loadSum += hl;
        hairs.push({
          off,
          load: hl,
          windK: 0.7 + 0.6 * rnd(),
          windPh: rnd() * Math.PI * 2,
          ph: rnd() * Math.PI * 2,
          s0: 26 * rnd() * rnd(),
          k: 0.85 + 0.3 * rnd(),
        });
      }
      clumps.push({
        centre,
        w: wPx,
        load,
        hairs,
        loadNorm: 1 / Math.max(1e-4, loadSum * 0.75),
        fadeIn: Math.max(2, pitch * 3),
        pitch,
        ph2: rnd() * Math.PI * 2,
        s0: 26 * 0.25 * rnd(),
        k: 0.9 + 0.2 * rnd(),
        tint: 0.93 + 0.14 * rnd(),
        epochs: new Map(),
      });
    }
    // The undulation phases: one shared-ish phase plus a small gradient across
    // the bundle (011: independent phases draw a sunburst; a shear does not).
    let half = 1;
    for (const g of clumps) half = Math.max(half, Math.abs(g.centre));
    let i = 0;
    for (const g of clumps) {
      g.ph = 0.28 * hash1(i + (seedInt % 101)) + ((g.centre / half + 1) / 2) * 1.1;
      i++;
    }
    // Static rim factor + hair footprint sigma (the 011 band law).
    let halfSpan = 1;
    for (const g of clumps) halfSpan = Math.max(halfSpan, Math.abs(g.centre) + g.w / 2);
    for (const g of clumps) {
      g.rimT = clamp((Math.abs(g.centre) / halfSpan - 0.74) / 0.26, 0, 1);
      g.sigma = (pitch * 1.17 * (0.78 + 0.22 * (1 - g.rimT))) / Math.sqrt(3.5);
    }
    return clumps;
  }

  clumpHalfSpan(clumps) {
    let halfSpan = 1;
    for (const g of clumps) halfSpan = Math.max(halfSpan, Math.abs(g.centre) + g.w / 2);
    return halfSpan;
  }

  // The clump's across profile at an arc: the sum of its hairs' footprints
  // (blue-noise offsets + tangential drift + each hair's own wind), divided by
  // the clump's analytic load sum — one normalisation for the whole clump, so
  // the entry taper stays visible.
  buildClumpBand(g, s) {
    const half = g.w / 2 + g.sigma * 2.4;
    const n = Math.max(4, Math.ceil((half * 2) / HYB_BAND_STEP));
    const band = new Float32Array(n);
    for (const hr of g.hairs) {
      // A live stroke must mark at pointer-down: the entry stagger starts at a
      // third of the weight and reaches full over the fade, instead of the
      // 011 one-shot's empty first arcs. The fan still develops, it does not
      // start from zero.
      const entry = 0.3 + 0.7 * smoothstep(hr.s0, hr.s0 + g.fadeIn, s);
      const wgt = entry * hr.load;
      if (wgt <= 1e-3) continue;
      // vnoise is the study's 2-D field; a per-hair fixed row gives each hair
      // its own deterministic 1-D drift.
      const drift = 1.7 * (vnoise(s / 46 + hr.ph, hr.ph) - 0.5);
      const wind = 0.7 * Math.sin((2 * Math.PI * s) / (240 * hr.windK) + hr.windPh);
      const off = hr.off + drift + wind;
      for (let i = 0; i < n; i++) {
        const u = -half + i * HYB_BAND_STEP;
        const t = (u - off) / g.sigma;
        if (t > -2.2 && t < 2.2) band[i] += wgt * Math.exp(-t * t);
      }
    }
    for (let i = 0; i < n; i++) band[i] *= g.loadNorm;
    return { band, half, step: HYB_BAND_STEP };
  }

  hybridEpoch(g, e) {
    let bd = g.epochs.get(e);
    if (bd !== undefined) return bd;
    bd = this.buildClumpBand(g, e * HYB_EPOCH);
    g.epochs.set(e, bd);
    return bd;
  }

  begin(x, y, params) {
    const size = Math.max(8, Math.round(params.size));
    const hybrid = params.strokeMode === 'hybrid';
    const useTip = params.tipStamp !== false && !!this.tip;
    const seedInt = this.nextStrokeSeed(params);
    const seedF = (seedInt % 100000) / 100;
    this.ensureTooth(params.paperScale);
    const s = {
      params,
      color: hexToRgb(params.color),
      seed: seedF,
      seedInt,
      mode: hybrid ? 'hybrid' : 'tip',
      arc: 0,
      x,
      y,
      wx: x,
      wy: y,
      dirX: 1,
      dirY: 0,
      acc: 0,
      dabs: 0,
    };
    this.stroke = s;
    if (hybrid) {
      s.clumps = this.seedClumps(params, seedInt, size);
      s.halfSpan = this.clumpHalfSpan(s.clumps);
      s.loadScale = 0.5 + 1.1 * clamp(params.load ?? 0.4, 0, 1);
      this.sweepHybridSample(x, y, 1, 0, 0, s);
    } else {
      this.stamp = this.buildStamp(size, useTip);
      this.placeDab(x, y, 1, 0, 0, s);
    }
    if (this.onStroke) {
      this.onStroke({
        mode: s.mode,
        seed: seedInt,
        clumps: s.clumps ? s.clumps.length : 0,
      });
    }
  }

  moveTo(x, y) {
    const s = this.stroke;
    if (!s) return;
    if (s.mode === 'hybrid') {
      this.hybridMoveTo(x, y);
      return;
    }
    const dx = x - s.x;
    const dy = y - s.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      s.x = x;
      s.y = y;
      return;
    }
    const dirX = dx / len;
    const dirY = dy / len;
    s.dirX = dirX;
    s.dirY = dirY;
    const size = Math.max(8, s.params.size);
    const spacing = Math.max(0.6, size * SPACING_RATIO);
    let remaining = len;
    let at = 0;
    while (s.acc + remaining >= spacing) {
      const need = spacing - s.acc;
      at += need;
      remaining -= need;
      s.arc += spacing;
      const t = at / len;
      this.placeDab(s.x + dx * t, s.y + dy * t, dirX, dirY, s.arc, s);
      s.acc = 0;
    }
    s.acc += remaining;
    s.x = x;
    s.y = y;
  }

  // The hybrid walks the arc at a fixed 0.5 px step and sweeps each clump's
  // hair band at every sample. No tip stamp, no dab: the deposit is the
  // integral of what the hairs carried as they passed.
  hybridMoveTo(x, y) {
    const s = this.stroke;
    const dx = x - s.wx;
    const dy = y - s.wy;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) {
      s.x = x;
      s.y = y;
      return;
    }
    const dirX = dx / len;
    const dirY = dy / len;
    s.dirX = dirX;
    s.dirY = dirY;
    let remaining = len;
    let at = 0;
    while (s.acc + remaining >= ARC_STEP) {
      const need = ARC_STEP - s.acc;
      at += need;
      remaining -= need;
      s.arc += ARC_STEP;
      const t = at / len;
      this.sweepHybridSample(
        s.wx + dx * t,
        s.wy + dy * t,
        dirX,
        dirY,
        s.arc,
        s,
      );
      s.acc = 0;
    }
    s.acc += remaining;
    s.wx = x;
    s.wy = y;
    s.x = x;
    s.y = y;
  }

  end(x = null, y = null) {
    const s = this.stroke;
    if (!s) return;
    if (x !== null && (x !== s.x || y !== s.y)) this.moveTo(x, y);
    if (s.mode === 'hybrid') {
      this.stroke = null;
      return;
    }
    this.placeDab(s.x, s.y, s.dirX, s.dirY, s.arc, s);
    // Lifting the brush leaves the sampled tip's own silhouette: the dry
    // archipelago at the stroke end.
    if (s.params.tipStamp !== false && this.tip) {
      const ox = s.x + s.dirX * this.stamp.alongPx * 0.35;
      const oy = s.y + s.dirY * this.stamp.alongPx * 0.35;
      this.placeDab(ox, oy, s.dirX, s.dirY, 0, s, 1.4);
    }
    this.stroke = null;
  }

  stampTip(x, y, params, angle = 0) {
    const size = Math.max(8, Math.round(params.size));
    const useTip = params.tipStamp !== false && !!this.tip;
    this.stamp = this.buildStamp(size, useTip);
    this.ensureTooth(params.paperScale);
    const seedInt = this.nextStrokeSeed(params);
    const s = {
      params,
      color: hexToRgb(params.color),
      seed: (seedInt % 100000) / 100,
      seedInt,
      mode: 'tip',
      arc: 0,
      x,
      y,
      wx: x,
      wy: y,
      dirX: Math.cos(angle),
      dirY: Math.sin(angle),
      acc: 0,
      dabs: 0,
    };
    this.stroke = s;
    this.placeDab(x, y, s.dirX, s.dirY, 0, s, 1.6);
    this.stroke = null;
  }

  computeProfile(arcU, p, size, seed) {
    const count = 16 + 76 * p.bristles;
    const pixelSpan = count / size;
    const resolved = 1 - smoothstep(0.75, 1.5, pixelSpan);
    const mixW = p.bristles * resolved;
    const life = (1.6 + 5.0 * p.load) * (0.65 + 1.0 * p.length) * (1 - 0.35 * p.dryness);
    const baseAvail = Math.exp(-Math.pow(arcU / Math.max(0.4, life), 1.35));
    this.baseAvail = baseAvail;
    const body = 3 * smoothstep(0.45, 1, p.load) * p.viscosity;
    for (let j = 0; j < PROFILE_BINS; j++) {
      const yn = ((j + 0.5) / PROFILE_BINS) * 2 - 1;
      const strand = (yn * 0.5 + 0.5) * count;
      const base = Math.floor(strand);
      let ridge = 0;
      let terms = 0;
      let wetSum = 0;
      let tint = 0;
      for (let k = -1; k <= 1; k++) {
        const id = base + k;
        const r1 = hash1(id * 1.618 + seed * 1.37);
        const r2 = hash1(id + 43.17 + seed * 0.71);
        const r3 = hash1(id + 71.73 + seed * 2.11);
        const r4 = hash1(id + 91.31 + seed * 0.53);
        const phase = arcU * (0.7 + r4 * 1.1);
        const drift = 0.62 * Math.sin(phase * (0.8 + r1 * 1.6) + id * 1.7 + seed) +
          0.38 * Math.sin(phase * (2.3 + r2 * 3.1) + id * 0.9 + seed * 1.3);
        const carried = Math.max(0.4, 1 + p.drag * 2 * drift);
        const center = id + 0.2 + 0.6 * r1 + 0.13 * Math.sin(phase + id * 2.13) +
          0.12 * Math.sin(phase * 0.37 + id * 0.9);
        const baseW = (0.12 + 0.3 * r2) * clamp(0.6 + 0.4 * carried, 0.4, 1.6);
        const width = Math.sqrt(baseW * baseW + (pixelSpan * pixelSpan) / 6);
        const wave = 0.9 + 0.16 * Math.sin(phase * 0.7 + id * 1.77) +
          0.06 * Math.sin(phase * 1.9 + id * 4.3);
        const term = Math.exp(-Math.pow((strand - center) / width, 2)) * (baseW / width) *
          (0.45 + 1.8 * r3) * wave * carried;
        ridge += term;
        const strandLife = life * (0.45 + 1.5 * hash1(id + 17.3 + seed));
        const avail = Math.exp(-Math.pow(arcU / Math.max(0.25, strandLife), 1.35));
        terms += term;
        wetSum += term * avail;
        tint += term * (0.93 + 0.14 * hash1(id + 53.7 + seed));
      }
      const strandAvail = terms > 1e-5 ? wetSum / terms : 1;
      const wet = smoothstep(0.15, 1.1, ridge);
      const avail = baseAvail + (strandAvail - baseAvail) * wet;
      // Deepen the valleys between ridges: the reference keeps a clear paper
      // seam between strands deep into the body, not a flat golden wash.
      const ridged = Math.pow(Math.max(0, ridge), 1.2);
      let field = 1 - mixW + mixW * (0.16 + 0.98 * ridged);
      if (body > 0) {
        const shoulder = Math.exp(-Math.pow((Math.abs(yn) - 0.86) / 0.085, 2));
        field *= (1 + body * shoulder) / (1 + 0.15 * body);
      }
      this.profile[j] = field * (0.3 + 0.7 * avail);
      this.tint[j] = terms > 1e-5 ? tint / terms : 1;
    }
  }

  placeDab(cx, cy, dirX, dirY, arc, s, lift = 0) {
    const st = this.stamp;
    if (!st) return;
    const p = s.params;
    const size = Math.max(8, p.size);
    this.computeProfile(lift > 0 ? 0 : arc / size, p, size, s.seed);
    const nx = -dirY;
    const ny = dirX;
    const alongPx = st.alongPx;
    const acrossPx = st.width;
    const rand = hash1(s.dabs * 12.9898 + s.seed * 78.233);
    const flow = lift > 0 ? 0.9 : 1 - 0.3 * p.flowJit * rand;
    const carry = 0.85 * initialLoad(clamp(p.load, 0, 1)) * flow;
    const stepNow = Math.max(0.6 / size, SPACING_RATIO);
    const rate = 0.6 * (0.7 + 0.3 * clamp(p.viscosity, 0, 1));
    // Paper contact plane (the reference paper-settings branch of naturalDryContact):
    // paper depth sets the amount, dryness raises the plane, and existing
    // coverage buries the tooth (Paper contact 65%) so repeated passes fill
    // the pits while a single pass keeps the granular support.
    const paperAmount = clamp((p.paperDepth ?? 0.35) / 0.35, 0, 2);
    const pressure = PRESSURE;
    const thr = clamp(
      paperAmount * (0.54 - 0.2 * pressure) +
      ((p.dryness ?? 0) - 0.3) * (0.65 - 0.25 * pressure),
      0, 0.78,
    );
    const lo = thr - 0.09;
    const hi = thr + 0.12;
    const opacity = clamp(p.opacity ?? 1, 0, 1);
    // Axis 2: the same tooth keeps starving the hollows inside the body. The
    // burial still lifts the mean gate; the body term re-opens its valleys.
    const bodyGrain = clamp(p.bodyGrain ?? 0, 0, 1);
    const optGain = lift > 0 ? 4 + 4 * lift : 1;
    // Sub-pixel stamp jitter: successive dabs land on different pixel
    // phases, so the along-average of the porous tip keeps a granular
    // speckle instead of collapsing into smooth bands.
    const jx = (hash1(s.dabs * 4.13 + s.seed * 9.7) - 0.5) * 1.1;
    const jy = (hash1(s.dabs * 7.77 + s.seed * 3.3) - 0.5) * 0.35;
    const px = this.px;
    const ph = this.ph;
    const w = this.w;
    const h = this.h;
    const toothArr = this.tooth;
    const prof = this.profile;
    const tintA = this.tint;
    const axs = st.ax;
    const ays = st.ay;
    const als = st.al;
    const c0 = s.color[0];
    const c1 = s.color[1];
    const c2 = s.color[2];
    const n = als.length;
    for (let k = 0; k < n; k++) {
      const ax = axs[k];
      const ay = ays[k];
      const X = cx + dirX * (ax * alongPx + jx) + nx * (ay * acrossPx + jy);
      const Y = cy + dirY * (ax * alongPx + jx) + ny * (ay * acrossPx + jy);
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const a = als[k];
      const tip = smoothstep(TIP_LO, TIP_HI, a);
      if (tip <= 0) continue;
      const gx = X - 0.5;
      const gy = Y - 0.5;
      let ix = gx | 0;
      let iy = gy | 0;
      if (ix < 0) ix = 0;
      else if (ix > w - 2) ix = w - 2;
      if (iy < 0) iy = 0;
      else if (iy > h - 2) iy = h - 2;
      const idx = iy * w + ix;
      const hHere = ph[idx];
      // Coverage buries the paper tooth: once paint stains the support, the
      // valley no longer refuses contact (naturalDryContact's `buried`).
      const buried = Math.max(
        smoothstep(0.002, 0.02, hHere),
        smoothstep(0.05, 0.98, px[idx * 4 + 3]) * PAPER_CONTACT,
      );
      const raw = smoothstep(lo, hi, toothArr[idx] + Math.min(0.65, hHere * 12));
      let gate = raw + (1 - raw) * buried;
      if (bodyGrain > 0) {
        gate *= 1 - bodyGrain * BODY_STARVE * (1 - smoothstep(0.12, 0.75, toothArr[idx]));
      }
      if (gate <= 0) continue;
      const bin = ((ay + 0.5) * PROFILE_BINS) | 0;
      const b = bin < 0 ? 0 : bin >= PROFILE_BINS ? PROFILE_BINS - 1 : bin;
      const pr = prof[b];
      const contact = tip * gate * opacity;
      if (contact <= 0 || pr <= 0) continue;
      const added = carry * contact * stepNow * rate * pr;
      const od = added * OPTICAL * optGain;
      const optical = od < 0.5 ? od * (1 - 0.5 * od + (od * od) / 6) : 1 - Math.exp(-od);
      if (optical <= 0) continue;
      const tr = tintA[b];
      const r = c0 * optical * tr;
      const g = c1 * optical * tr;
      const bl = c2 * optical * tr;
      const inc = Math.min(1 - ph[idx], added * HEIGHT_GAIN);
      const fx = gx - ix;
      const fy = gy - iy;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;
      const cov00 = optical * w00;
      const cov10 = optical * w10;
      const cov01 = optical * w01;
      const cov11 = optical * w11;
      const o = idx * 4;
      const o1 = o + 4;
      const o2 = o + w * 4;
      const o3 = o2 + 4;
      px[o] = r * w00 + px[o] * (1 - cov00);
      px[o + 1] = g * w00 + px[o + 1] * (1 - cov00);
      px[o + 2] = bl * w00 + px[o + 2] * (1 - cov00);
      px[o + 3] = cov00 + px[o + 3] * (1 - cov00);
      px[o1] = r * w10 + px[o1] * (1 - cov10);
      px[o1 + 1] = g * w10 + px[o1 + 1] * (1 - cov10);
      px[o1 + 2] = bl * w10 + px[o1 + 2] * (1 - cov10);
      px[o1 + 3] = cov10 + px[o1 + 3] * (1 - cov10);
      px[o2] = r * w01 + px[o2] * (1 - cov01);
      px[o2 + 1] = g * w01 + px[o2 + 1] * (1 - cov01);
      px[o2 + 2] = bl * w01 + px[o2 + 2] * (1 - cov01);
      px[o2 + 3] = cov01 + px[o2 + 3] * (1 - cov01);
      px[o3] = r * w11 + px[o3] * (1 - cov11);
      px[o3 + 1] = g * w11 + px[o3 + 1] * (1 - cov11);
      px[o3 + 2] = bl * w11 + px[o3 + 2] * (1 - cov11);
      px[o3 + 3] = cov11 + px[o3 + 3] * (1 - cov11);
      // One texel per fragment, like the GPU pass: the paper tooth frozen in
      // the film stays crisp enough to emboss instead of being averaged away.
      ph[idx] = Math.min(1, ph[idx] + inc);
    }
    s.dabs++;
    this.dirty = true;
  }

  // One arc sample of the hybrid sweep. Paint at a pixel is what the hairs
  // carried when they passed: gLoad (clump life, rim) x the across band (the
  // hairs) x a Gaussian along-kernel, accumulated at pixel centres. The
  // study's contact / optical / film laws deposit it, so the hybrid lives on
  // the same canvas as the tip control arm.
  sweepHybridSample(cx, cy, dirX, dirY, arc, s) {
    const p = s.params;
    const nx = -dirY;
    const ny = dirX;
    const halfSpan = s.halfSpan;
    const paperAmount = clamp((p.paperDepth ?? 0.35) / 0.35, 0, 2);
    const thr = clamp(
      paperAmount * (0.54 - 0.2 * PRESSURE) +
      ((p.dryness ?? 0) - 0.3) * (0.65 - 0.25 * PRESSURE),
      0, 0.78,
    );
    const lo = thr - 0.09;
    const hi = thr + 0.12;
    const opacity = clamp(p.opacity ?? 1, 0, 1);
    const bodyGrain = clamp(p.bodyGrain ?? 0, 0, 1);
    const carry = 0.85 * initialLoad(clamp(p.load ?? 0.4, 0, 1));
    const rate = 0.6 * (0.7 + 0.3 * clamp(p.viscosity ?? 0.9, 0, 1));
    const gain = HYB_GAIN * clamp(p.hybFlow ?? 1, 0, 2);
    const depletion = clamp(p.hybDepletion ?? 0.3, 0, 1.2);
    const lifePx = 260 + 900 * clamp(p.length ?? 0.5, 0, 1);
    const norm = ARC_STEP / (SIG_A * Math.sqrt(2 * Math.PI));
    const px = this.px;
    const ph = this.ph;
    const w = this.w;
    const h = this.h;
    const toothArr = this.tooth;
    const c0 = s.color[0];
    const c1 = s.color[1];
    const c2 = s.color[2];
    let drew = false;
    for (const g of s.clumps) {
      const gc = clumpCentre(g, arc);
      // Same live-entry baseline as the band: never zero at pointer-down.
      const gTaper = 0.3 + 0.7 * smoothstep(g.s0, g.s0 + g.fadeIn, arc);
      const rimT = clamp((Math.abs(gc) / halfSpan - 0.74) / 0.26, 0, 1);
      const gLoad = g.load * s.loadScale *
        Math.exp(-(g.k * depletion * arc) / lifePx) *
        gTaper * (1 - 0.35 * rimT);
      if (gLoad <= 1e-4) continue;
      const ef = arc / HYB_EPOCH;
      const e0 = Math.floor(ef);
      const efr = ef - e0;
      const A = this.hybridEpoch(g, e0);
      const B = efr > 1e-4 ? this.hybridEpoch(g, e0 + 1) : A;
      const ccx = cx + nx * gc;
      const ccy = cy + ny * gc;
      const R = A.half + g.sigma * 2.2;
      const RA = SIG_A * 2.6;
      const x0 = Math.max(0, Math.floor(ccx - R - RA));
      const x1 = Math.min(w - 1, Math.ceil(ccx + R + RA));
      const y0 = Math.max(0, Math.floor(ccy - R - RA));
      const y1 = Math.min(h - 1, Math.ceil(ccy + R + RA));
      const AN = A.band;
      const BN = B.band;
      for (let py = y0; py <= y1; py++) {
        for (let pxx = x0; pxx <= x1; pxx++) {
          const dx = pxx + 0.5 - ccx;
          const dy = py + 0.5 - ccy;
          const along = dx * dirX + dy * dirY;
          if (along > RA || along < -RA) continue;
          const across = dx * nx + dy * ny;
          if (across > A.half || across < -A.half) continue;
          const a = Math.exp(-(along * along) / (2 * SIG_A * SIG_A));
          // Linear interpolation between the two profile epochs: the hairs'
          // tangential wander lives here and never quantises to a comb.
          const bf = (across + A.half) / A.step;
          const bi = Math.floor(bf);
          const fr = bf - bi;
          let band = 0;
          if (bi >= 0 && bi < AN.length) {
            band += AN[bi] * (1 - fr);
            if (BN !== AN) band += (BN[bi] - AN[bi]) * efr;
          }
          if (bi + 1 >= 0 && bi + 1 < AN.length) {
            band += AN[bi + 1] * fr;
            if (BN !== AN) band += (BN[bi + 1] - AN[bi + 1]) * efr;
          }
          if (band <= 0) continue;
          const idx = py * w + pxx;
          const toothVal = toothArr[idx];
          const hHere = ph[idx];
          const buried = Math.max(
            smoothstep(0.002, 0.02, hHere),
            smoothstep(0.05, 0.98, px[idx * 4 + 3]) * PAPER_CONTACT,
          );
          const raw = smoothstep(lo, hi, toothVal + Math.min(0.65, hHere * 12));
          let gate = raw + (1 - raw) * buried;
          if (bodyGrain > 0) {
            gate *= 1 - bodyGrain * BODY_STARVE * (1 - smoothstep(0.12, 0.75, toothVal));
          }
          const contact = gate * opacity;
          if (contact <= 0) continue;
          const added = carry * contact * rate * gLoad * band * a * norm * gain;
          const od = added * OPTICAL;
          if (od <= 0) continue;
          const optical = od < 0.5 ? od * (1 - 0.5 * od + (od * od) / 6) : 1 - Math.exp(-od);
          const tr = g.tint;
          const o = idx * 4;
          px[o] = c0 * optical * tr + px[o] * (1 - optical);
          px[o + 1] = c1 * optical * tr + px[o + 1] * (1 - optical);
          px[o + 2] = c2 * optical * tr + px[o + 2] * (1 - optical);
          px[o + 3] = optical + px[o + 3] * (1 - optical);
          ph[idx] = Math.min(1, ph[idx] + Math.min(1 - ph[idx], added * HEIGHT_GAIN));
          drew = true;
        }
      }
    }
    if (drew) this.dirty = true;
  }
}
