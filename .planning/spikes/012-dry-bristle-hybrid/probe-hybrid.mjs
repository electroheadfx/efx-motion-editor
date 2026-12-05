// Spike 012 — headless CPU probe (no rendering, no canvas, no GL).
// Exercises the study engine in the spike's working clone ./brush-demo/src:
//   1. the sampled tip seeds the clumps (position / width / load) — a
//      synthetic striped mask yields one clump per stripe;
//   2. per-stroke seeded determinism — two identical runs are byte-identical
//      in px/ph, and reset() restarts the sequence;
//   3. a different seed re-patterns the deposit;
//   4. hybrid and tip deposits are structurally different (no per-dab stamp
//      in the hybrid);
//   5. rough CPU cost of the hybrid sweep in the prototype.
// Run: node .planning/spikes/012-dry-bristle-hybrid/probe-hybrid.mjs

import { Engine } from './brush-demo/src/engine.js';

function makeTip() {
  const w = 64;
  const h = 128;
  const mask = new Float32Array(w * h);
  // Four stripes across the tip width (v = rows), constant along u.
  const bands = [
    [8, 20, 0.9],
    [30, 44, 0.6],
    [60, 90, 0.4],
    [100, 110, 0.8],
  ];
  for (const [a, b, al] of bands) {
    for (let y = a; y < b; y++) {
      for (let x = 0; x < w; x++) mask[y * w + x] = al;
    }
  }
  return { w, h, mask };
}

const TIP = makeTip();

const BASE = {
  color: '#d818a1',
  size: 120,
  opacity: 1,
  bristles: 0.34,
  load: 0.43,
  drag: 1,
  viscosity: 0.94,
  length: 0.54,
  dryness: 0.26,
  flowJit: 0.86,
  tipStamp: true,
  paperScale: 1.1,
  paperDepth: 0.35,
  relief: 0.5,
  gloss: 0.06,
  cavity: 0.07,
  lightAz: (89 * Math.PI) / 180,
  shadeLift: 0.7,
  shadeFloor: 0.55,
  shadeMax: 1.45,
  shine: 33,
  seed: 1337,
  strokeMode: 'hybrid',
  surfacePreset: 'study',
  bodyGrain: 0.35,
  hybPitch: 2.4,
  hybFlow: 1,
  hybDepletion: 0.3,
};

function makeEngine() {
  const e = new Engine(960, 600);
  e.tip = TIP;
  return e;
}

function paint(e, params) {
  e.begin(100, 300, params);
  const steps = 200;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    e.moveTo(100 + t * 700, 300 + 60 * Math.sin(t * Math.PI * 1.4) - 30 * t);
  }
  const t = 1;
  e.end(100 + t * 700, 300 + 60 * Math.sin(t * Math.PI * 1.4) - 30 * t);
}

function same(a, b) {
  if (a.length !== b.length) return false;
  const A = new Uint8Array(a.buffer);
  const B = new Uint8Array(b.buffer);
  for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return false;
  return true;
}

function coverageStats(e) {
  let n = 0;
  let sum = 0;
  for (let i = 3; i < e.px.length; i += 4) {
    const a = e.px[i];
    if (a > 0.02) n++;
    sum += a;
  }
  return { inked: n, meanCov: sum / (e.w * e.h) };
}

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

// --- 1. tip seeding -----------------------------------------------------
{
  const e = makeEngine();
  const clumps = e.seedClumps(BASE, 12345, 120);
  const centres = clumps.map((g) => Math.round(g.centre * 10) / 10);
  const widths = clumps.map((g) => Math.round(g.w * 10) / 10);
  const loads = clumps.map((g) => Math.round(g.load * 100) / 100);
  check('tip seeds 4 clumps (one per stripe)', clumps.length === 4, `got ${clumps.length}`);
  // The stripes sit at v fractions ~0.109, 0.289, 0.586, 0.820 -> centres
  // relative to the width centre.
  const expected = [0.109, 0.289, 0.586, 0.82].map((v) => Math.round((v - 0.5) * 1200) / 10);
  check(
    'clump positions follow the stripes',
    centres.every((c, i) => Math.abs(c - expected[i]) < 2.5),
    `centres ${centres.join(', ')} vs ${expected.join(', ')}`,
  );
  check('clump widths and loads are seeded', widths.every((w) => w >= 2) && loads.every((l) => l > 0.05),
    `w ${widths.join(', ')} · load ${loads.join(', ')}`);
}

// --- 2. determinism -----------------------------------------------------
{
  const e1 = makeEngine();
  const e2 = makeEngine();
  paint(e1, BASE);
  paint(e2, BASE);
  check('hybrid replay: px byte-identical', same(e1.px, e2.px));
  check('hybrid replay: ph byte-identical', same(e1.ph, e2.ph));

  const e3 = makeEngine();
  paint(e3, BASE);
  e3.reset();
  paint(e3, BASE);
  check('reset() restarts the sequence: replay identical', same(e1.px, e3.px) && same(e1.ph, e3.ph));

  const e4 = makeEngine();
  paint(e4, { ...BASE, seed: 4242 });
  check('a different seed re-patterns the deposit', !same(e1.px, e4.px));

  const tip1 = makeEngine();
  const tip2 = makeEngine();
  paint(tip1, { ...BASE, strokeMode: 'tip' });
  paint(tip2, { ...BASE, strokeMode: 'tip' });
  check('tip control replay: px byte-identical', same(tip1.px, tip2.px));
}

// --- 3. hybrid vs tip are different deposits ----------------------------
{
  const h = makeEngine();
  paint(h, BASE);
  const t = makeEngine();
  paint(t, { ...BASE, strokeMode: 'tip' });
  check('hybrid deposit differs from the tip stamp', !same(h.px, t.px));
  const hs = coverageStats(h);
  const ts = coverageStats(t);
  console.log(`      hybrid inked ${hs.inked} px (mean cov ${hs.meanCov.toFixed(4)}) · tip inked ${ts.inked} px (mean cov ${ts.meanCov.toFixed(4)})`);
}

// --- 4. seeded stroke sequence ------------------------------------------
{
  const e = makeEngine();
  const seeds = [];
  e.onStroke = (info) => seeds.push(info.seed);
  paint(e, BASE);
  paint(e, BASE);
  check('consecutive strokes use distinct seeds', seeds.length === 2 && seeds[0] !== seeds[1],
    seeds.map((s) => `#${s.toString(16)}`).join(' '));
  const clumpInfo = [];
  e.onStroke = (info) => clumpInfo.push(info.clumps);
  paint(e, BASE);
  check('stroke info carries the clump count', clumpInfo[0] === 4, `got ${clumpInfo[0]}`);
}

// --- 5. prototype CPU cost ----------------------------------------------
{
  const e = makeEngine();
  const t0 = performance.now();
  paint(e, BASE);
  const ms = performance.now() - t0;
  console.log(`      hybrid stroke (~700 px arc, 120 px brush, 4 clumps): ${ms.toFixed(1)} ms (CPU prototype, node)`);
  const e2 = makeEngine();
  const t1 = performance.now();
  paint(e2, { ...BASE, strokeMode: 'tip' });
  const ms2 = performance.now() - t1;
  console.log(`      tip stroke, same path: ${ms2.toFixed(1)} ms (CPU prototype, node)`);
}

// --- 6. body grain is inert at 0 and active at 1 ------------------------
{
  const g0 = makeEngine();
  paint(g0, { ...BASE, bodyGrain: 0 });
  const g1 = makeEngine();
  paint(g1, { ...BASE, bodyGrain: 1 });
  check('body grain changes the deposit (0 vs 1)', !same(g0.px, g1.px) && !same(g0.ph, g1.ph));
  const s0 = coverageStats(g0);
  const s1 = coverageStats(g1);
  console.log(`      bodyGrain 0 mean cov ${s0.meanCov.toFixed(4)} · bodyGrain 1 mean cov ${s1.meanCov.toFixed(4)}`);
}

console.log('');
console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
