#!/usr/bin/env node
// ============================================================
//  SPIKE 007 — build the emboss-on-fibers probe and run it in headless
//  Chrome (real WebGL2, SwiftShader). Scratch harness only.
//
//  Usage:
//    node .planning/spikes/007-emboss-fiber-lanes/probe/run.mjs \
//      --gate q1|ladder|arms|gain|identity|parity|scene|emboss|warp|curve|relief|look \
//      [--sheet 1536] [--brush bristle-acrylic|bristle-impasto-hard] \
//      [--sizePx 256] [--light default|raking] \
//      [--line 70] [--cell 30] [--value 0] [--warp 85] [--emboss 5] \
//      [--warpScale 1] [--reliefSmooth 0] [--reliefBlur 4] \
//      [--warpMode 0|1] [--waveLen 2] [--waveAmp 0.5] [--waveSkew 0] \
//      [--specLo 0.05] [--specHi 0.35] [--specGain 1] [--specGloss 16] \
//      [--engine baseline|candidate] [--scene recreate|single|refscene|curve|wave]
//
//  Writes results/<gate>.json plus every pngs[name] as results/<gate>-<name>.png.
// ============================================================

import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../../..')
const outDir = resolve(here, '../results')

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}

const gate = flag('gate', 'q1')
const sheet = Number(flag('sheet', '1536'))
const brush = flag('brush', 'bristle-acrylic')
const sizePx = flag('sizePx', '')
const light = flag('light', 'default')
const line = flag('line', '70')
const cell = flag('cell', '30')
const value = flag('value', '0')
const warp = flag('warp', '85')
const emboss = flag('emboss', '5')
const engine = flag('engine', 'candidate')
const body = flag('body', '0')
const scene = flag('scene', 'recreate')
const warpScale = flag('warpScale', '1')
const reliefSmooth = flag('reliefSmooth', '0')
const reliefBlur = flag('reliefBlur', '4')
const warpMode = flag('warpMode', '0')
const waveLen = flag('waveLen', '2')
const waveAmp = flag('waveAmp', '0.5')
const waveSkew = flag('waveSkew', '0')
const specLo = flag('specLo', '0.05')
const specHi = flag('specHi', '0.35')
const specGain = flag('specGain', '1')
const specGloss = flag('specGloss', '16')

const resultPath = join(outDir, `${gate}.json`)

const esbuildCandidates = [
  join(repoRoot, 'node_modules/.pnpm/esbuild@0.27.7/node_modules/esbuild/bin/esbuild'),
  join(repoRoot, 'node_modules/.bin/esbuild'),
]
const esbuild = esbuildCandidates.find((p) => existsSync(p))
if (!esbuild) {
  console.error('esbuild not found; candidates:\n  ' + esbuildCandidates.join('\n  '))
  process.exit(1)
}

const chromeCandidates = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
]
const chrome = chromeCandidates.find((p) => existsSync(p))
if (!chrome) {
  console.error('Chrome/Chromium not found; candidates:\n  ' + chromeCandidates.join('\n  '))
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })

console.log(`[probe] bundling probe.ts (gate=${gate}, sheet=${sheet}, brush=${brush}) ...`)
const build = spawnSync(
  esbuild,
  [
    join(here, 'probe.ts'),
    '--bundle',
    '--format=iife',
    '--platform=browser',
    '--target=es2022',
    '--log-level=warning',
    `--outfile=${join(here, 'probe.bundle.js')}`,
  ],
  { encoding: 'utf8' },
)
if (build.status !== 0) {
  console.error(build.stderr || build.stdout || 'esbuild failed')
  process.exit(build.status ?? 1)
}
if (build.stderr.trim()) console.error(build.stderr.trim())

const query =
  `gate=${encodeURIComponent(gate)}` +
  `&sheet=${sheet}` +
  `&brush=${encodeURIComponent(brush)}` +
  (sizePx ? `&sizePx=${encodeURIComponent(sizePx)}` : '') +
  `&light=${encodeURIComponent(light)}` +
  `&line=${line}&cell=${cell}&value=${value}&warp=${warp}&emboss=${emboss}&body=${body}` +
  `&warpScale=${warpScale}&reliefSmooth=${reliefSmooth}&reliefBlur=${reliefBlur}` +
  `&warpMode=${warpMode}&waveLen=${waveLen}&waveAmp=${waveAmp}&waveSkew=${waveSkew}` +
  `&specLo=${specLo}&specHi=${specHi}&specGain=${specGain}&specGloss=${specGloss}` +
  `&engine=${encodeURIComponent(engine)}` +
  `&scene=${encodeURIComponent(scene)}`

console.log('[probe] running headless Chrome (WebGL2 / SwiftShader) ...')
const t0 = Date.now()
const run = spawnSync(
  chrome,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--window-size=512,512',
    '--allow-file-access-from-files',
    '--dump-dom',
    `file://${join(here, 'index.html')}?${query}`,
  ],
  { encoding: 'utf8', timeout: 900000, maxBuffer: 128 * 1024 * 1024 },
)
const elapsedMs = Date.now() - t0
if (run.error) {
  console.error('[probe] Chrome failed:', run.error.message)
  process.exit(1)
}

const dom = run.stdout ?? ''
const match = dom.match(/<pre id="result"[^>]*>([\s\S]*?)<\/pre>/)
const statusMatch = dom.match(/<p id="status">([\s\S]*?)<\/p>/)
const status = statusMatch ? statusMatch[1].trim() : '(missing)'
const unescapeHtml = (text) => text
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&amp;/g, '&')

if (!match || match[1].trim().length === 0) {
  console.error(`[probe] no result element content (status=${status}, chrome exit=${run.status}, ${elapsedMs} ms)`)
  if (run.stderr) console.error(run.stderr.slice(0, 4000))
  writeFileSync(join(outDir, 'dom.html'), dom)
  console.error(`[probe] DOM saved to ${join(outDir, 'dom.html')}`)
  process.exit(1)
}

let result
try {
  result = JSON.parse(unescapeHtml(match[1]))
} catch (error) {
  writeFileSync(join(outDir, 'dom.html'), dom)
  console.error(`[probe] result JSON parse failed: ${error.message} (DOM saved to ${join(outDir, 'dom.html')})`)
  process.exit(1)
}

if (result.error) {
  writeFileSync(join(outDir, 'dom.html'), dom)
  console.error(`[probe] probe error:\n${result.error}`)
  console.error(`[probe] DOM saved to ${join(outDir, 'dom.html')}`)
  process.exit(1)
}

const pngs = result.pngs ?? {}
delete result.pngs
for (const [name, dataUrl] of Object.entries(pngs)) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) continue
  const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64')
  writeFileSync(join(outDir, `${gate}-${name}.png`), buf)
  console.log(`[probe] png  -> results/${gate}-${name}.png`)
}
writeFileSync(resultPath, JSON.stringify(result, null, 2) + '\n')
console.log(`[probe] done in ${elapsedMs} ms — report: ${resultPath}`)

// --- console summary --------------------------------------------------------
const f = (v, d = 3) => (typeof v === 'number' ? v.toFixed(d) : String(v))
const pad = (v, n) => String(v).padStart(n)

console.log('')
console.log(`  gate          : ${result.gate}`)
console.log(`  renderer      : ${result.renderer}`)
console.log(`  sheet         : ${result.sheet}²  brush ${result.brush}  light ${result.light}`)
console.log('')

for (const r of result.runs) {
  console.log(`  — ${r.label}  (arms ${r.arms}, gain ${r.gain}, base ${r.base})`)
  console.log(`     digests    : transparent ${r.digests.transparent}  white ${r.digests.white}  relief ${r.digests.relief}`)
  console.log(`     stroke     : ${r.strokeWidthPx} px wide, ${r.bristleCount} bristles -> lane ~${r.bristleCount > 0 ? f(r.strokeWidthPx / r.bristleCount, 2) : '?'} px, relief peak ${f(r.reliefPeak, 4)}`)
  if (r.bbox) console.log(`     bbox/core  : ${JSON.stringify(r.bbox)} / ${JSON.stringify(r.core)}`)
  if (r.relief) {
    console.log(`     relief     : mean ${f(r.relief.mean, 4)}  acrossHP ${f(r.relief.acrossHighPass, 4)} (norm ${f(r.relief.acrossHighPassNorm, 2)})  alongHP ${f(r.relief.alongHighPass, 4)}  range ${f(r.relief.acrossRangeMedian, 4)} (norm ${f(r.relief.acrossRangeNorm, 2)})  lane halfLag ${r.relief.laneHalfLag}  trough ${r.relief.laneTroughLag}`)
  }
  if (r.display) {
    console.log(`     shade      : acrossHP ${f(r.display.acrossHighPass)}  alongHP ${f(r.display.alongHighPass)}  texelEnergy ${f(r.display.texelEnergy)}  |shade| mean ${f(r.display.meanAbs)} p95 ${f(r.display.p95Abs)} p99.9 ${f(r.display.p999Abs)} max ${f(r.display.maxAbs)}  signFlip ${f(r.display.signFlipRate, 3)}  gradCorr ${f(r.display.gradientCorr, 3)}`)
  }
  if (r.film) {
    console.log(`     film       : acrossHP ${f(r.film.acrossHighPass)}  alongHP ${f(r.film.alongHighPass)}  texelEnergy ${f(r.film.texelEnergy)}  signFlip ${f(r.film.signFlipRate, 3)}  paper ${f(r.film.paperFraction, 3)}  lane halfLag ${r.film.laneHalfLag} trough ${r.film.laneTroughLag}`)
  }
  console.log('')
}

if (result.extra?.delta) {
  const d = result.extra.delta
  console.log('  Q1 delta — coupled (arms 3) over shipped (arms 0), same film:')
  console.log(`     relief (absolute): acrossHP x${d.reliefAcrossHighPass}   (normalised by mean: acrossHP x${d.reliefAcrossHighPassNorm}, range x${d.reliefRangeNorm})`)
  console.log(`     shade  (absolute): acrossHP x${d.shadeAcrossHP}  texelEnergy x${d.shadeTexelEnergy}  mean|shade| x${d.shadeMeanAbs}  signFlip x${d.signFlipRate}`)
  console.log(`     relief↔shade gradient corr: ${d.gradientCorr}`)
  console.log(`     coupled shade: mean ${d.candShade?.meanAbs}/255 p95 ${d.candShade?.p95Abs} max ${d.candShade?.maxAbs}`)
  console.log(`     shipped shade: mean ${d.shippedShade?.meanAbs}/255 p95 ${d.shippedShade?.p95Abs} max ${d.shippedShade?.maxAbs}`)
  console.log(`     no-fiber ctrl: mean ${d.controlShade?.meanAbs}/255 p95 ${d.controlShade?.p95Abs} max ${d.controlShade?.maxAbs}`)
  if (d.laneAlignment) {
    const a = d.laneAlignment
    console.log(`     LANE SIGNATURE: raw global shift ${a.laneSigRawMean}/255; high-passed lane amplitude ${a.laneSigMean}/255`)
    console.log(`     lane ratio field: halfLag ${a.ratioAutocorr?.halfLag} trough ${a.ratioAutocorr?.troughLag}`)
    console.log('     LANE-SCALE CORRELATION (high-passed, over every core texel):')
    console.log(`        lane signature vs lane factor (coupled/shipped relief): ${a.corr?.laneSigVsRatio}`)
    if (a.ratioBySigBin) {
      console.log('        lane factor by lane-signature decile: ' + a.ratioBySigBin.map((b) => `${b.meanRatio}`).join('  '))
      console.log(`           (decile sig ranges: ${a.ratioBySigBin.map((b) => `${b.lo}..${b.hi}`).join(' | ')})`)
    }
    console.log(`        lane signature vs shipped relief : ${a.corr?.laneSigVsShippedRelief}`)
    console.log(`        lane signature vs coupled relief : ${a.corr?.laneSigVsCoupledRelief}`)
    console.log('     LANE ALIGNMENT (relief on the DRAWN lane vs the gap; positive = groove follows the thread):')
    console.log(`        shipped: contrast ${a.shipped?.contrast} (lane ${a.shipped?.centre}, gap ${a.shipped?.gap})`)
    console.log(`        coupled: contrast ${a.coupled?.contrast} (lane ${a.coupled?.centre}, gap ${a.coupled?.gap})`)
    console.log(`        law check (coupled/shipped relief = lane factor): contrast ${a.lawRatio?.contrast} (lane ${a.lawRatio?.centre}, gap ${a.lawRatio?.gap})`)
  }
  console.log('')
}

if (result.gate === 'identity') {
  const by = Object.fromEntries(result.runs.map((r) => [r.label, r]))
  const same = (a, b) => a && b && a.digests.transparent === b.digests.transparent && a.digests.relief === b.digests.relief
  console.log('  IDENTITY')
  console.log(`     fibers 0   : baseline ${by['fibers-0__baseline']?.digests.transparent} vs candidate ${by['fibers-0__candidate']?.digests.transparent} -> ${same(by['fibers-0__baseline'], by['fibers-0__candidate']) ? 'IDENTICAL' : 'DIFFERS'}`)
  console.log(`     fibers 0 / contrast arm: baseline ${by['fibers-0-contrast__baseline']?.digests.transparent} vs candidate ${by['fibers-0-contrast__candidate']?.digests.transparent} -> ${same(by['fibers-0-contrast__baseline'], by['fibers-0-contrast__candidate']) ? 'IDENTICAL' : 'DIFFERS'}`)
  console.log(`     emboss 0   : baseline ${by['emboss-0__baseline']?.digests.transparent} vs candidate ${by['emboss-0__candidate']?.digests.transparent} -> ${same(by['emboss-0__baseline'], by['emboss-0__candidate']) ? 'IDENTICAL' : 'DIFFERS'}`)
  console.log(`     watercolor : baseline ${by['watercolor__baseline']?.digests.transparent} vs candidate ${by['watercolor__candidate']?.digests.transparent} -> ${same(by['watercolor__baseline'], by['watercolor__candidate']) ? 'IDENTICAL' : 'DIFFERS'}`)
  console.log(`     law active : arms 0 ${by['active__candidate-arms0']?.digests.transparent} vs arms 3 ${by['active__candidate-arms3']?.digests.transparent} -> ${same(by['active__candidate-arms0'], by['active__candidate-arms3']) ? 'IDENTICAL (LAW DEAD?)' : 'DIFFERS (law is active)'}`)
  console.log(`     determinism: arms 3 run1 ${by['active__candidate-arms3']?.digests.transparent} vs run2 ${by['repeat__candidate-arms3']?.digests.transparent} -> ${same(by['active__candidate-arms3'], by['repeat__candidate-arms3']) ? 'IDENTICAL' : 'DIFFERS'}`)
  console.log('')
}

if (result.gate === 'parity') {
  const [a, b] = result.runs
  console.log('  PARITY — sheet path (edgeFade 0) vs stroke-layer merge (edgeFade 0.001)')
  console.log(`     relief field : sheet ${a.digests.relief}  layer ${b.digests.relief}  (peak ${a.reliefPeak} vs ${b.reliefPeak})`)
  console.log(`     display      : sheet ${a.digests.transparent}  layer ${b.digests.transparent}`)
  {
    const meanRatio = a.relief && b.relief ? b.relief.mean / Math.max(a.relief.mean, 1e-9) : null
    const hpNormRatio = a.relief && b.relief && a.relief.acrossHighPassNorm > 0 ? b.relief.acrossHighPassNorm / a.relief.acrossHighPassNorm : null
    console.log(`     relief mean  : layer/sheet ${f(meanRatio, 4)}  (the merge weights thickness by aEff = lateralWeight(edgeFade)·cover_L, exactly like the film)`)
    console.log(`     lane structure: acrossHP norm ${a.relief?.acrossHighPassNorm} vs ${b.relief?.acrossHighPassNorm} -> x${f(hpNormRatio, 4)}`)
    console.log(`     display shade: texelEnergy x${a.display && b.display ? f(b.display.texelEnergy / Math.max(a.display.texelEnergy, 1e-9), 4) : '?'}  mean|shade| x${a.display && b.display ? f(b.display.meanAbs / Math.max(a.display.meanAbs, 1e-9), 4) : '?'}`)
  }
  console.log('')
}

if (result.gate === 'ladder') {
  console.log('  LADDER — lane width vs the 1-texel central difference')
  console.log('     variant                     lane px  reliefHP  dHPx  texelE  dTxE  flip  gradCorr')
  for (const r of result.runs) {
    if (!r.relief || !r.display) continue
    const shippedLabel = r.arms === 3 ? r.label.replace('coupled', 'shipped') : r.label
    const shipped = result.runs.find((x) => x.label === shippedLabel && x.arms === 0)
    const lane = r.bristleCount > 0 ? r.strokeWidthPx / r.bristleCount : 0
    console.log(`     ${r.label.padEnd(27)} ${pad(f(lane, 2), 7)}  ${pad(f(r.relief.acrossHighPass, 4), 8)}  ${pad(shipped ? f(r.relief.acrossHighPass / Math.max(shipped.relief.acrossHighPass, 1e-9), 2) : '-', 5)}  ${pad(f(r.display.texelEnergy), 6)}  ${pad(shipped ? f(r.display.texelEnergy / Math.max(shipped.display.texelEnergy, 1e-9), 2) : '-', 5)}  ${pad(f(r.display.signFlipRate, 3), 4)}  ${f(r.display.gradientCorr, 3)}`)
  }
  console.log('')
}
