// Spike 012 — real-tip clump seeding probe (asset analysis, no render).
// Reads a raw little-endian float32 alpha mask dumped from
// brush-demo/assets/tip.png (474×910, gitignored):
//   python3 -c "from PIL import Image; import numpy as np; im=Image.open('assets/tip.png').convert('RGBA'); (np.asarray(im,dtype=np.float32)[:,:,3]/255).astype('<f4').tofile('/tmp/tip-alpha-474x910.f32')"
// Then: TIP_ALPHA_RAW=/tmp/tip-alpha-474x910.f32 node probe-tip-seed.mjs
import fs from 'node:fs';
import { Engine } from './brush-demo/src/engine.js';

const path = process.env.TIP_ALPHA_RAW || '/tmp/tip-alpha-474x910.f32';
if (!fs.existsSync(path)) {
  console.log(`SKIP — raw tip alpha not found at ${path}`);
  process.exit(0);
}
const W = 474;
const H = 910;
const buf = fs.readFileSync(path);
if (buf.length !== W * H * 4) {
  console.log(`SKIP — raw size ${buf.length} != ${W * H * 4}`);
  process.exit(0);
}
const mask = new Float32Array(buf.buffer, buf.byteOffset, W * H);

const params = {
  color: '#d818a1', size: 120, opacity: 1, bristles: 0.34, load: 0.43, drag: 1,
  viscosity: 0.94, length: 0.54, dryness: 0.26, flowJit: 0.86, tipStamp: true,
  paperScale: 1.1, paperDepth: 0.35, relief: 0.5, gloss: 0.06, cavity: 0.07,
  lightAz: (89 * Math.PI) / 180, shadeLift: 0.7, seed: 1337, strokeMode: 'hybrid',
  bodyGrain: 0.35, hybPitch: 2.4, hybFlow: 1, hybDepletion: 0.3,
};

const e = new Engine(960, 600);
e.tip = { w: W, h: H, mask };
const clumps = e.seedClumps(params, 1234, 120);
console.log(`real tip seeds ${clumps.length} clumps at size 120:`);
for (const g of clumps) {
  console.log(`  centre ${g.centre.toFixed(1).padStart(6)} px · width ${g.w.toFixed(1).padStart(5)} px · load ${g.load.toFixed(2)} · hairs ${g.hairs.length}`);
}
e.begin(100, 300, params);
for (let i = 1; i <= 120; i++) e.moveTo(100 + i * 5, 300 + 40 * Math.sin(i / 25));
e.end(700, 300 + 40 * Math.sin(120 / 25));
let inked = 0;
for (let i = 3; i < e.px.length; i += 4) if (e.px[i] > 0.02) inked++;
console.log(`real-tip hybrid stroke: ${inked} inked texels`);
if (clumps.length < 2 || inked < 1000) {
  console.log('FAIL — the real tip did not seed a depositing hybrid stroke');
  process.exit(1);
}
console.log('PASS — real tip seeds clumps and the hybrid deposits');
