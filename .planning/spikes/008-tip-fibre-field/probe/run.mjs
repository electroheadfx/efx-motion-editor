#!/usr/bin/env node
// ============================================================
//  SPIKE 008 — build the tip-advection probe and run it in headless Chrome
//  (real WebGL2, SwiftShader). Scratch harness only.
//
//  Usage:
//    node .planning/spikes/008-tip-fibre-field/probe/run.mjs \
//      --gate neutral|q1|sweep|life|emboss|size|ids \
//      [--sheet 512] [--brush bristle-acrylic] [--sizePx 80] \
//      [--light default|raking] [--emboss 0] \
//      [--tipmode dab|stroke] [--tipalong arc|shipped] [--tipwrap clamp|repeat] \
//      [--tipL 8] [--tipScale 1] [--warp 0] [--life 0] [--reliefShape 0] \
//      [--color '#e06a52']
//
//  Writes results/<gate>[-<variant>].json plus every pngs[name] as
//  results/<gate>-<name>.png.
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

const gate = flag('gate', 'neutral')
const sheet = flag('sheet', '512')
const brush = flag('brush', 'bristle-acrylic')
const sizePx = flag('sizePx', '80')
const light = flag('light', 'default')
const emboss = flag('emboss', '0')
const tipmode = flag('tipmode', 'dab')
const tipalong = flag('tipalong', 'arc')
const tipwrap = flag('tipwrap', 'repeat')
const tipL = flag('tipL', '150')
const tipScale = flag('tipScale', '1')
const warp = flag('warp', '0')
const warpCells = flag('warpCells', '2')
const warpAlong = flag('warpAlong', '1')
const life = flag('life', '0')
const reliefShape = flag('reliefShape', '0')
const color = flag('color', '#e06a52')
const tip = flag('tip', 'random-dots')
const latticeCells = flag('latticeCells', '10')
const latticeRadius = flag('latticeRadius', '0.36')
const blobCount = flag('blobCount', '420')
const blobRadius = flag('blobRadius', '16')
const blobSeed = flag('blobSeed', '20942')
const zoom = flag('zoom', '2')
const cropFull = flag('cropFull', '0')
const sizeValues = flag('sizeValues', '')
const tipMult = flag('tipMult', '1')
const tipfilt = flag('tipfilt', 'off')
const filtStep = flag('filtStep', '0')
const lifeMin = flag('lifeMin', '8')
const lifeSpan = flag('lifeSpan', '24')
const lifeCells = flag('lifeCells', '10')
const warps = flag('warps', '0,0.12')
const lives = flag('lives', '0,0.5,1')
const lValues = flag('lValues', '')
const warpValues = flag('warpValues', '')
const warpAlongValues = flag('warpAlongValues', '')
const warpCellsValues = flag('warpCellsValues', '')

const gridTag = lValues || warpValues || warpAlongValues || warpCellsValues
  ? `-g${[lValues, warpValues, warpAlongValues, warpCellsValues].map((v) => v.replace(/[^0-9.]/g, '_')).join('_')}`
  : ''
const suffix = `${tip}-${tipmode}-${tipalong}-${tipwrap}-${light}-${gate === 'neutral' || gate === 'ids' ? 'x' : `L${tipL}-s${tipScale}${Number(filtStep)>0?`-f${filtStep}`:''}`}${gridTag}${Number(cropFull) ? '-cf' : ''}`
const resultPath = join(outDir, `${gate}${suffix !== 'dab' ? `-${suffix}` : ''}.json`)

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

console.log(`[probe] bundling probe.ts (gate=${gate}, tipmode=${tipmode}) ...`)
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
  `gate=${encodeURIComponent(gate)}&sheet=${sheet}` +
  `&brush=${encodeURIComponent(brush)}&sizePx=${sizePx}` +
  `&light=${encodeURIComponent(light)}&emboss=${emboss}` +
  `&tipmode=${encodeURIComponent(tipmode)}` +
  `&tipalong=${encodeURIComponent(tipalong)}` +
  `&tipwrap=${encodeURIComponent(tipwrap)}` +
  `&tipL=${tipL}&tipScale=${tipScale}&warp=${warp}&warpCells=${warpCells}&warpAlong=${warpAlong}&life=${life}` +
  `&reliefShape=${reliefShape}` +
  `&color=${encodeURIComponent(color)}` +
  `&tip=${encodeURIComponent(tip)}&latticeCells=${latticeCells}&latticeRadius=${latticeRadius}` +
  `&blobCount=${blobCount}&blobRadius=${blobRadius}&blobSeed=${blobSeed}&zoom=${zoom}&cropFull=${cropFull}&tipMult=${tipMult}&tipfilt=${tipfilt}&filtStep=${filtStep}` +
  `&lifeMin=${lifeMin}&lifeSpan=${lifeSpan}&lifeCells=${lifeCells}` +
  `&sizeValues=${encodeURIComponent(sizeValues)}` +
  `&lValues=${encodeURIComponent(lValues)}&warpValues=${encodeURIComponent(warpValues)}` +
  `&warpAlongValues=${encodeURIComponent(warpAlongValues)}` +
  `&warpCellsValues=${encodeURIComponent(warpCellsValues)}` +
  `&warps=${encodeURIComponent(warps)}&lives=${encodeURIComponent(lives)}`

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
    '--window-size=1024,1024',
    '--allow-file-access-from-files',
    '--dump-dom',
    `file://${join(here, 'index.html')}?${query}`,
  ],
  { encoding: 'utf8', timeout: 900000, maxBuffer: 256 * 1024 * 1024 },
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
  writeFileSync(join(outDir, `${gate}${suffix !== 'dab' ? `-${suffix}` : ''}-${name}.png`), buf)
  console.log(`[probe] png  -> results/${gate}-${name}.png`)
}
writeFileSync(resultPath, JSON.stringify(result, null, 2) + '\n')
console.log(`[probe] done in ${elapsedMs} ms — report: ${resultPath}`)

// --- console summary --------------------------------------------------------
const f = (v, d = 3) => (typeof v === 'number' ? v.toFixed(d) : String(v))

console.log('')
console.log(`  gate     : ${result.gate}  (tipmode=${result.mode?.tipmode}, along=${result.mode?.along})`)
console.log(`  renderer : ${result.renderer}`)
console.log('')
for (const r of result.runs ?? []) {
  const m = r.metrics
  console.log(`  — ${r.label}`)
  console.log(`     digests : ${r.digests.transparent} / ${r.digests.white} / relief ${r.digests.relief}`)
  if (m) {
    console.log(`     bead    : peakLag ${m.bead.autocorrPeakLag}  peak ${f(m.bead.autocorrPeak)}  colCV ${f(m.bead.columnCv)}`)
    console.log(`     strands : inkRun ${m.strands.inkRunMedian}  gapRun ${m.strands.gapRunMedian}  rowCover ${f(m.strands.rowCoverMedian)} (p10 ${f(m.strands.rowCoverP10)})  ridges ${m.strands.ridgesAcross} @ ${m.strands.ridgePitch} px  paper ${f(m.strands.paperFraction)}`)
    console.log(`     shade   : |shade| mean ${f(m.shade.meanAbs)} p95 ${f(m.shade.p95Abs)} max ${f(m.shade.maxAbs)}`)
  } else {
    console.log('     (no ink bbox)')
  }
}
console.log('')
