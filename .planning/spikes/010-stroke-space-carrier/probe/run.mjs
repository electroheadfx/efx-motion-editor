#!/usr/bin/env node
// ============================================================
//  SPIKE 009a — build the strand probe and run it in headless Chrome
//  (real WebGL2, SwiftShader). Scratch harness only.
//
//  Usage:
//    node .planning/spikes/009-bristle-strand-engine/probe/run.mjs \
//      --gate neutral|refscene|identity|props|cost \
//      [--flavor baseline|candidate|tip|both] [--scene refscene|blue|pink|merge] \
//      [--sheet 512] [--sizePx 168] [--light default|raking] \
//      [--body 85] [--emboss 5] [--pickup 100] [--warp 0] [--line 70] [--cell 30] \
//      [--strand 1] [--strandCount 13] [--strandFill 0.8] \
//      [--strandWander 0.18] [--strandWanderLen 8] \
//      [--strandStart 0.6] [--strandRamp 0.5] [--strandSeed 0.37] \
//      [--tap 2] [--specLo 0.02] [--specHi 0.12] [--specGain 2] \
//      [--zoom 1] [--crop "x0,y0,x1,y1"]
//
//  Writes results/<gate>[-<suffix>].json plus every pngs[name] as
//  results/<gate>[-<suffix>]-<name>.png.
// ============================================================

import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../../..')

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}

// Spike 009: scratch output. Iteration renders go to a scratch dir
// (e.g. /tmp/agent-runs) so the artist's review surface (results/) only
// receives the chosen final render. Default stays ../results.
const outdirFlag = flag('outdir', '')
const outDir = outdirFlag ? resolve(outdirFlag) : resolve(here, '../results')

const gate = flag('gate', 'neutral')
const flavor = flag('flavor', gate === 'neutral' ? 'both' : 'candidate')
const scene = flag('scene', 'refscene')
const sheet = flag('sheet', '512')
const sizePx = flag('sizePx', '168')
const light = flag('light', 'default')
const body = flag('body', '85')
const emboss = flag('emboss', '5')
const pickup = flag('pickup', '100')
const dry = flag('dry', '50')
const load = flag('load', '50')
// 009t STAGE 3 (colour isolation): the paper-tooth strength arm. 1 keeps the
// shipped cold-press tooth; 0 is a FLAT sheet, so a blotch that survives the
// flat paper is not the tooth.
const paper = flag('paper', '1')
const warp = flag('warp', '0')
const line = flag('line', '70')
const cell = flag('cell', '30')
const gran = flag('gran', '50')
const strand = flag('strand', '1')
const strandCount = flag('strandCount', '13')
const strandFill = flag('strandFill', '0.8')
const strandWander = flag('strandWander', '0.18')
const strandWanderLen = flag('strandWanderLen', '8')
const strandStart = flag('strandStart', '0.6')
const strandRamp = flag('strandRamp', '0.5')
const strandSeed = flag('strandSeed', '0.37')
const solid = flag('solid', '1')
const strandPitchPx = flag('strandPitchPx', '0')
const strandHair = flag('strandHair', '0')
const strandHairPitch = flag('strandHairPitch', '0.35')
const strandEdge = flag('strandEdge', '0.92')
const strandValley = flag('strandValley', '0')
const strandEnd = flag('strandEnd', '0.6')
const strandJitter = flag('strandJitter', '0.02')
const strandTilt = flag('strandTilt', '0.1')
const strandPale = flag('strandPale', '0')
const strandHairFilm = flag('strandHairFilm', '0.35')
const strandMaxClumps = flag('strandMaxClumps', '15')
const edgeFade = flag('edgeFade', '0')
const tap = flag('tap', '2')
const specLo = flag('specLo', '0.02')
const specHi = flag('specHi', '0.12')
const specGain = flag('specGain', '2')
const specAdd = flag('specAdd', '0')
const specGloss = flag('specGloss', '16')
const zoom = flag('zoom', '1')
const crop = flag('crop', '')
const tag = flag('tag', '')
const bristleSpacingPx = flag('bristleSpacingPx', '0')
const bristleNarrow = flag('bristleNarrow', '0')
const hairs = flag('hairs', '-1')
const vjflat = flag('vjflat', '0')
const flatgrain = flag('flatgrain', '0')
const arctaper = flag('arctaper', '0')
const height = flag('height', '0')
const heightGain = flag('heightGain', '1')
const chunk = flag('chunk', '0')
const chunkCount = flag('chunkCount', '13')
const hsmooth = flag('hsmooth', '0')
const linear = flag('linear', '0')
const chunkLevelFlat = flag('chunkLevelFlat', '0')
const chunkLoadFlat = flag('chunkLoadFlat', '0')
const chunkGate = flag('chunkGate', '0')
const speedTaper = flag('speedTaper', '0')
// SPIKE 010 — the STROKE-SPACE carrier arm. 1 rasterises the strand lattice
// ONCE at stroke end, in the stroke's own frame. 0 keeps the shipped per-dab
// path byte-identical (the neutral gate runs with 0).
const ss = flag('ss', '0')
const ssStep = flag('ssStep', '2')
// SPIKE 010 (measurement only) — the arc-history COST arm. Re-issues the same
// blit set k times per recorded arc row; a blit is a pure copy, so the look is
// byte-identical at any k and only the wall clock moves. Default 1 = the
// approved recording, untouched.
const ssHist = flag('ssHist', '1')
// SPIKE 010 (relief accumulation round) — 1 = the thickness amount comes from
// the ACCUMULATED per-arc row and the across sum is additive/unclamped.
// 0 (default) = the previous law, byte-identical.
const ssAmount = flag('ssAmount', '0')
// 009x — the isolated fixtures (gate=fixture): a countable spawn and ONE
// criterion per run. Each fixture is its own headless process.
const fixture = flag('fixture', '')
const bristleCount = flag('bristleCount', '0')
const bristleCentered = flag('bristleCentered', '0')
const bristleRMin = flag('bristleRMin', '0')
const bristleRMax = flag('bristleRMax', '0')

const suffix = `${gate === 'neutral' || gate === 'cost' ? '' : `-${flavor}-${scene}`}${fixture !== '' ? `-fx-${fixture}` : ''}${sheet !== '512' ? `-s${sheet}` : ''}${sizePx !== '168' ? `-p${sizePx}` : ''}${dry !== '50' ? `-d${dry}` : ''}${load !== '50' ? `-l${load}` : ''}${paper !== '1' ? `-pp${paper}` : ''}${gran !== '50' ? `-gr${gran}` : ''}${strand !== '1' ? `-off` : ''}${strandCount !== '13' ? `-n${strandCount}` : ''}${strandFill !== '0.8' ? `-f${strandFill}` : ''}${strandWander !== '0.18' ? `-w${strandWander}` : ''}${strandWanderLen !== '8' ? `-wl${strandWanderLen}` : ''}${strandJitter !== '0.02' ? `-j${strandJitter}` : ''}${strandTilt !== '0.1' ? `-ti${strandTilt}` : ''}${strandPitchPx !== '0' ? `-sp${strandPitchPx}` : ''}${strandMaxClumps !== '15' ? `-mc${strandMaxClumps}` : ''}${strandHair !== '0' ? `-h${strandHair}` : ''}${strandHairPitch !== '0.35' ? `-hp${strandHairPitch}` : ''}${strandHairFilm !== '0.35' ? `-hf${strandHairFilm}` : ''}${strandEdge !== '0.92' ? `-eg${strandEdge}` : ''}${strandValley !== '0' ? `-v${strandValley}` : ''}${strandEnd !== '0.6' ? `-e${strandEnd}` : ''}${strandPale !== '0' ? `-pa${strandPale}` : ''}${tap !== '2' ? `-t${tap}` : ''}${specGain !== '2' ? `-sg${specGain}` : ''}${specAdd !== '0' ? `-a${specAdd}` : ''}${specGloss !== '16' ? `-g${specGloss}` : ''}${zoom !== '1' ? `-z${zoom}` : ''}${bristleSpacingPx !== '0' ? `-bs${bristleSpacingPx}` : ''}${bristleNarrow !== '0' ? `-bn${bristleNarrow}` : ''}${bristleCount !== '0' ? `-bc${bristleCount}` : ''}${bristleCentered !== '0' ? `-bcenter` : ''}${bristleRMin !== '0' ? `-brmin${bristleRMin}` : ''}${bristleRMax !== '0' ? `-brmax${bristleRMax}` : ''}${hairs !== '-1' ? `-hr${hairs}` : ''}${vjflat !== '0' ? `-vj` : ''}${flatgrain !== '0' ? `-fg` : ''}${arctaper !== '0' ? `-at` : ''}${height !== '0' ? `-ht${height}` : ''}${heightGain !== '1' ? `-hg${heightGain}` : ''}${chunk !== '0' ? `-ch${chunk}` : ''}${chunkCount !== '13' ? `-cc${chunkCount}` : ''}${hsmooth !== '0' ? `-hs${hsmooth}` : ''}${linear !== '0' ? `-lin${linear}` : ''}${chunkLevelFlat !== '0' ? `-lvf` : ''}${chunkLoadFlat !== '0' ? `-ldf` : ''}${chunkGate !== '0' ? `-cg${chunkGate}` : ''}${speedTaper !== '0' ? `-st` : ''}${ss !== '0' ? `-ss${ss}` : ''}${ssStep !== '2' ? `-sss${ssStep}` : ''}${ssHist !== '1' ? `-ssh${ssHist}` : ''}${ssAmount !== '0' ? `-ssa${ssAmount}` : ''}${tag !== '' ? `-${tag}` : ''}`.replace(/^-/, '')
const resultPath = join(outDir, `${gate}${suffix ? `-${suffix}` : ''}.json`)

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

console.log(`[probe] bundling probe.ts (gate=${gate}, flavor=${flavor}) ...`)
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
  `gate=${encodeURIComponent(gate)}&flavor=${encodeURIComponent(flavor)}` +
  `&scene=${encodeURIComponent(scene)}&sheet=${sheet}&sizePx=${sizePx}` +
  `&light=${encodeURIComponent(light)}&body=${body}&emboss=${emboss}&pickup=${pickup}&dry=${dry}&load=${load}&paper=${paper}` +
  `&warp=${warp}&line=${line}&cell=${cell}&gran=${gran}` +
  `&strand=${strand}&strandCount=${strandCount}&strandFill=${strandFill}` +
  `&strandWander=${strandWander}&strandWanderLen=${strandWanderLen}` +
  `&strandStart=${strandStart}&strandRamp=${strandRamp}&strandSeed=${strandSeed}&solid=${solid}&edgeFade=${edgeFade}` +
  `&strandPitchPx=${strandPitchPx}&strandHair=${strandHair}&strandHairPitch=${strandHairPitch}&strandEdge=${strandEdge}&strandValley=${strandValley}&strandEnd=${strandEnd}` +
  `&strandJitter=${strandJitter}&strandTilt=${strandTilt}&strandPale=${strandPale}&strandHairFilm=${strandHairFilm}&strandMaxClumps=${strandMaxClumps}` +
  `&tap=${tap}&specLo=${specLo}&specHi=${specHi}&specGain=${specGain}&specAdd=${specAdd}&specGloss=${specGloss}` +
  `&bristleSpacingPx=${bristleSpacingPx}&bristleNarrow=${bristleNarrow}&hairs=${hairs}` +
  `&vjflat=${vjflat}&flatgrain=${flatgrain}&arctaper=${arctaper}` +
  `&height=${height}&heightGain=${heightGain}&chunk=${chunk}&chunkCount=${chunkCount}&hsmooth=${hsmooth}&linear=${linear}&chunkLevelFlat=${chunkLevelFlat}&chunkLoadFlat=${chunkLoadFlat}&chunkGate=${chunkGate}&speedTaper=${speedTaper}` +
  `&fixture=${encodeURIComponent(fixture)}&bristleCount=${bristleCount}&bristleCentered=${bristleCentered}` +
  `&bristleRMin=${bristleRMin}&bristleRMax=${bristleRMax}` +
  `&ss=${ss}&ssStep=${ssStep}&ssHist=${ssHist}&ssAmount=${ssAmount}` +
  // Spike 008's workbench selects its tip law at module load from the PAGE
  // URL. Without these the tip control silently compiles the SHIPPED
  // dab-space tip (tipmode=dab) and is mislabeled as the 008 field.
  `&tipmode=stroke&tipalong=arc&tipwrap=repeat&tipfilt=off` +
  `&zoom=${zoom}&crop=${encodeURIComponent(crop)}`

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
  writeFileSync(join(outDir, `${gate}${suffix ? `-${suffix}` : ''}-${name}.png`), buf)
  console.log(`[probe] png  -> ${join(outDir, `${gate}${suffix ? `-${suffix}` : ''}-${name}.png`)}`)
}
// --- measured calibration echo ----------------------------------------------
// SPIKE 010 calibration round. The run JSON must carry the MEASURED inked
// height of the render AND the effective pitch — not only the nominal
// halfWidthPx. The measurement shells out to probe/measure-band.mjs, the same
// single definition probe/gate-anisotropy.mjs uses, and runs it over the
// render AND the references in ONE invocation: one definition, two inputs, so
// the two are like-for-like by construction.
//
// The effective pitch is the LATTICE pitch resolved from the real bristle set
// (2 * halfWidthPx / bristleCount) — the spacing the strands are actually
// placed at in the stroke frame. It is NOT the inked height divided by the
// strand count: the inked bbox also carries the scripted path's wave excursion
// and the tip overhang, so the lattice spans less than the inked height.
const measureTool = join(here, 'measure-band.mjs')
const whitePngs = Object.keys(pngs)
  .filter((n) => n.endsWith('-white'))
  .map((n) => join(outDir, `${gate}${suffix ? `-${suffix}` : ''}-${n}.png`))
  .filter((p) => existsSync(p))
const refPngs = ['reference-pink.png', 'reference-blue.png']
  .map((n) => resolve(here, '../reference', n))
  .filter((p) => existsSync(p))

if (whitePngs.length > 0 && existsSync(measureTool)) {
  const m = spawnSync(process.execPath, [measureTool, ...whitePngs, ...refPngs, '--json'], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
  let rows = null
  if (m.status === 0) {
    try { rows = JSON.parse(m.stdout) } catch { rows = null }
  }
  if (Array.isArray(rows)) {
    const byBase = new Map(rows.map((r) => [basename(String(r.file ?? '')), r]))
    const box = (s) => {
      const mm = /^(\d+)x(\d+)$/.exec(String(s ?? ''))
      return mm ? { w: Number(mm[1]), h: Number(mm[2]) } : null
    }
    const ss = result.strokeSpace
      ?? (result.runs ?? []).map((r) => r.strokeSpace).find((v) => v && v.on > 0.5)
      ?? null
    const candRow = byBase.get(basename(whitePngs[0])) ?? null
    const candBox = box(candRow?.bbox)
    result.calibration = {
      measureTool: 'probe/measure-band.mjs',
      candidatePng: whitePngs[0],
      measuredInkedHeightPx: candBox?.h ?? null,
      measuredInkedWidthPx: candBox?.w ?? null,
      effectivePitchPx: ss?.pitchPx ?? null,
      pitchRule: '2 * halfWidthPx / bristleCount — lattice pitch resolved from the real bristle set',
      latticeSpanPx: ss ? 2 * ss.halfWidthPx : null,
      bristleCount: ss?.bristleCount ?? null,
      halfWidthPx: ss?.halfWidthPx ?? null,
      strokeArcPx: ss?.strokeArcPx ?? null,
      arcRows: ss?.arcRows ?? null,
      arcStepPx: ss?.arcStepPx ?? null,
      candidate: candRow,
      references: {
        pink: byBase.get('reference-pink.png') ?? null,
        blue: byBase.get('reference-blue.png') ?? null,
      },
    }
  } else {
    console.error('[probe] measure-band.mjs failed — no measured calibration in the report')
    if (m.stderr) console.error(m.stderr.slice(0, 2000))
  }
}

writeFileSync(resultPath, JSON.stringify(result, null, 2) + '\n')
console.log(`[probe] done in ${elapsedMs} ms — report: ${resultPath}`)

// --- gate integrity ----------------------------------------------------------
// 009 §18.5: a zsh loop expanding a flag string unquoted passes it as ONE argv
// token, `--gate` is never seen and the run silently falls back to
// gate=neutral — every arm then looks like the neutral render while wearing
// the arm's name. Fail loudly instead.
if (result.gate !== gate) {
  console.error(`[probe] GATE MISMATCH: requested --gate ${gate}, the page echoed ${result.gate}`)
  process.exit(3)
}

// --- console summary --------------------------------------------------------
const f = (v, d = 3) => (typeof v === 'number' ? v.toFixed(d) : String(v))

console.log('')
console.log(`  gate     : ${result.gate}`)
console.log(`  renderer : ${result.renderer}`)
console.log('')
for (const r of result.runs ?? []) {
  const m = r.metrics
  console.log(`  — ${r.label}  (${f(r.elapsedMs, 0)} ms)`)
  console.log(`     digests : ${r.digests.transparent} / ${r.digests.white} / cover ${r.digests.cover} / relief ${r.digests.relief}`)
  if (m) {
    console.log(`     strands : ink ${m.strands.inkRunMedian} gap ${m.strands.gapRunMedian} cover ${m.strands.rowCoverMedian} ridges ${m.strands.ridgesAcross} @ ${m.strands.ridgePitch} px paper ${m.strands.paperFraction} mid ${m.strands.paperMidBody} acrossPitch ${m.strands.acrossPitch} (peak ${m.strands.acrossPeak})`)
    console.log(`     taper   : body ${m.taper.bodyWidth} start ${m.taper.startWidth} (${m.taper.startRatio}) end ${m.taper.endWidth} (${m.taper.endRatio})`)
    console.log(`     tips    : start cont ${m.taper.startContinuity} step ${m.taper.startStepPx} px  end cont ${m.taper.endContinuity} step ${m.taper.endStepPx} px`)
    if (m.noise) console.log(`     noise   : hpStd ${m.noise.hpStd} chromaStd ${m.noise.chromaStd} hue ${m.noise.meanHueDeg} filmA ${m.noise.filmAlphaMean} luma ${m.noise.lumaP5}/${m.noise.lumaP50} (mean ${m.noise.lumaMean})`)
    console.log(`     merge   : ribbons ${m.merge.ribbonCountMin}..${m.merge.ribbonCountMax} med ${m.merge.ribbonCountMedian} below ${m.merge.belowMedianFraction}`)
    console.log(`     sheen   : luma p5/50/95/max ${m.sheen.lumaP5}/${m.sheen.lumaP50}/${m.sheen.lumaP95}/${m.sheen.lumaMax}  shade mean ${m.sheen.shadeMean} p95 ${m.sheen.shadeP95} max ${m.sheen.shadeMax}`)
    console.log(`     relief  : peak ${m.relief.peak}`)
    if (m.height) console.log(`     height  : texels ${m.height.texels} mean ${m.height.mean} p50 ${m.height.p50} p95 ${m.height.p95} max ${m.height.max} levels ${m.height.levels} hist ${m.height.hist.join(',')}`)
    if (m.chunks) console.log(`     chunks  : ${m.chunks.count} sizes ${m.chunks.sizes.join('/')} level ${m.chunks.levelMin}..${m.chunks.levelMax} (mean ${m.chunks.levelMean}) width ${m.chunks.widthMin}/${m.chunks.widthMedian}/${m.chunks.widthMax} px pitch ${m.chunks.pitchMin}/${m.chunks.pitchMedian}/${m.chunks.pitchMax} px gap ${m.chunks.gapMin}/${m.chunks.gapMedian}/${m.chunks.gapMax} px`)
  }
  if (r.cost) console.log(`     cost    : draws ${r.cost.draws} texels ${r.cost.texels} targets ${r.cost.targets} bytes ${r.cost.targetBytes}`)
  if (r.strokeSpace) {
    const ss = r.strokeSpace
    console.log(`     strokeSpace: on ${ss.on} · strands ${ss.bristleCount} @ ${f(ss.pitchPx, 3)} px (halfWidth ${f(ss.halfWidthPx, 2)} px) · centerline ${ss.centerPoints} pts @ ${ss.centerStepPx} px · arc ${f(ss.strokeArcPx, 1)} px`)
  }
  if (r.replayIdentical !== undefined) console.log(`     replay identical: ${r.replayIdentical}`)
  if (r.flagOffIdentical !== undefined) console.log(`     flag-off identical: ${r.flagOffIdentical}`)
}
if (result.calibration) {
  const c = result.calibration
  const pink = c.references?.pink
  const pinkBox = /^(\d+)x(\d+)$/.exec(String(pink?.bbox ?? ''))
  console.log('')
  console.log(`  MEASURED (probe/measure-band.mjs, one definition, two inputs)`)
  console.log(`     candidate : inked ${c.measuredInkedWidthPx}x${c.measuredInkedHeightPx} px · effective pitch ${f(c.effectivePitchPx, 4)} px (lattice ${f(c.latticeSpanPx, 2)} px / ${c.bristleCount} strands)`)
  console.log(`     ref pink  : inked ${pinkBox ? `${pinkBox[1]}x${pinkBox[2]}` : '-'} px · inkLumaBandStd ${pink?.inkLumaBandStd ?? '-'} · acAlong ${pink?.acAlong ?? '-'} · acAcross ${pink?.acAcross ?? '-'}`)
  console.log(`     candidate : paperFrac ${c.candidate?.paperFrac ?? '-'} · inkLumaBandStd ${c.candidate?.inkLumaBandStd ?? '-'} · acAlong ${c.candidate?.acAlong ?? '-'} · acAcross ${c.candidate?.acAcross ?? '-'}`)
}
if (result.gate === 'fixture') {
  console.log('')
  console.log(`  FIXTURE ${result.fixture} : ${result.verdict}`)
  for (const g of result.gates ?? []) {
    console.log(`     ${g.pass ? 'PASS' : 'FAIL'}  ${g.name} — ${g.threshold}`)
    const measured = g.measured ?? {}
    const parts = Object.entries(measured).map(([k, v]) => `${k}=${v}`).join('  ')
    if (parts) console.log(`           ${parts}`)
  }
  if (result.verdict !== 'PASS') process.exitCode = 2
}
console.log('')
