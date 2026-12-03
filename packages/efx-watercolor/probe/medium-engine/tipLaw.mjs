#!/usr/bin/env node
// ============================================================
// tipLaw.mjs — quick 261203-h8x's stroke-anchored tip bar.
//
// The law (spike 008, .planning/spikes/008-tip-fibre-field/VERDICT.md): a
// TEXTURED BRISTLE tip rides the stroke-anchored along axis —
// `alongPx = uAlongPx - q.y * hw` (the minus is load-bearing: q.y·hw is
// dab − arc, so the arc length is dab-invariant) — with the phase taken from
// the record-derived seed instead of the per-dab hash. The shipped dab-space
// mask parks a phase-locked bead at every dab: on a sparse-dab stroke
// (tipMult 0.15) the mark fragments into dots at the dab cadence. The
// anchored law removes the bead and draws continuous lanes.
//
// The scene is the re-staged spike-008 cell: `--scenario bristle-tip
// --brush bristle-round --stroke-size 80 --size 1024 --texture probe/tip-ab
// --tip-mult 0.15` (the tip mask is the spike's deterministic random-dot
// field; the stripes mask's own 17 px period was a 64-29 watercolor-path
// prop and would masquerade as the dab period).
//
// Bars, all declared here, never revised to fit a capture:
//
//   BAR-SHIPPED-DEFECT. The re-staged flag-off textured cell — read from its
//       COMMITTED PRE-CHANGE capture (baselines/tip-law-off-textured.json),
//       so a changed law can never move its own reference — reads
//       tipAutocorr.topPeakR >= 0.6 AND its topPeakLagPx within +/-20 % of
//       that cell's echoed tipDabSpacingPx. The defect and the dab-spacing
//       echo must agree (spike 008 measured r 0.865 at lag 47 px).
//   BAR-BEAD-GONE. The anchored textured cell's tipAutocorr.beadWindowPeakR
//       (the +/-25 % window around the echoed dab spacing) is <= 0.6 x the
//       shipped arm's topPeakR AND <= 0.5 absolutely. The bead is gone.
//   BAR-CONTINUITY. If the shipped arm FRAGMENTS (tipAlongRuns.median below
//       the along-profile window) the anchored cell's tipAlongRuns.median is
//       >= 3 x the shipped arm's median AND >= 100 px (spike 008: 254 px
//       lanes versus 5 px fragments). If the shipped arm already spans the
//       window, anchored >= 0.9 x shipped (no regression); the defect proof
//       then rests on BAR-SHIPPED-DEFECT / BAR-BEAD-GONE.
//   BAR-IDENTITY. Re-running `--gate tip-law-off-textured` and `--gate
//       tip-law-off-plain` post-change and comparing each to its committed
//       pre-change baseline through compare.mjs exits 0; and the anchored
//       flag on an UNTEXTURED stroke (`--tip-law anchored` without
//       `--texture`, gate tip-law-on-plain, compared against
//       tip-law-off-plain through compare.mjs --other) is IDENTICAL — the
//       brush bridge drops the flag when no mask resolved, so the marker
//       can never outlive its texture.
//
// The along instrument (declared in probe.ts): an along sample is "inked" at
// >= 50 % of the profile peak; autocorrelation is the normalised mean-removed
// along profile AFTER a 12 px high-pass (the raw profile's smooth band parks
// the top peak at lag 2); peaks are searched from lag 3; the bead window is
// +/-25 % around tipDabSpacingPx.
//
// usage:
//   node tipLaw.mjs --sweep <label>
//
//   --sweep <label>  the capture family label printed in the header; the
//                    gate names are FIXED (tip-law-off-textured,
//                    tip-law-on-textured, tip-law-off-plain, tip-law-on-plain)
//                    because BAR-IDENTITY compares two of them against their
//                    committed baselines and the anchored pair against each
//                    other.
//
// This first version covers the default (behavior) cell only; the size
// ladder, the across/period/replay bars and the untouched-path gates are
// added by the plan's Task 3.
// ============================================================

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const RUN = join(HERE, 'run.mjs')
const COMPARE = join(HERE, 'compare.mjs')
const CAPTURE_DIR = '/tmp/medium-engine'
const BASELINE_DIR = join(HERE, 'baselines')

// --- the declared bar -------------------------------------------------------

/** The behavior cell (the plan's re-staged spike-008 conditions). */
const CELL = Object.freeze({
  scenario: 'bristle-tip',
  brush: 'bristle-round',
  strokeSize: 80,
  sheet: 1024,
  texture: 'probe/tip-ab',
  tipMult: 0.15,
})
/** BAR-SHIPPED-DEFECT: the shipped bead's amplitude and lag agreement. */
const SHIPPED_DEFECT_MIN_R = 0.6
const SHIPPED_DEFECT_LAG_TOLERANCE = 0.2
/** BAR-BEAD-GONE: the anchored bead window against the shipped amplitude. */
const BEAD_GONE_SHARE = 0.6
const BEAD_GONE_CEILING = 0.5
/** BAR-CONTINUITY: the fragment rule's gain and floor; the span rule's share. */
const CONTINUITY_MIN_GAIN = 3
const CONTINUITY_MIN_PX = 100
const CONTINUITY_SPAN_SHARE = 0.9
/** Mirrors probe.ts LINE_PROFILE_X0 / X1 — the along-profile window, in
 *  document-width fractions. The window length decides "fragments". */
const PROFILE_X0 = 0.25
const PROFILE_X1 = 0.75

// --- helpers ---------------------------------------------------------------

const args = process.argv.slice(2)
const readFlag = (name, fallback) => {
  const index = args.indexOf(name)
  if (index < 0) return fallback
  const value = args[index + 1]
  if (value === undefined || value.startsWith('--')) {
    console.error(`missing value for ${name}`)
    process.exit(2)
  }
  return value
}

const label = readFlag('--sweep', null)
if (label === null) {
  console.error('--sweep <label> is required (e.g. --sweep h8x)')
  process.exit(2)
}

const failures = []
const fail = (message) => failures.push(message)
const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const fixed = (value, digits = 2) =>
  num(value) === null ? 'n/a' : num(value).toFixed(digits)
const pad = (value, width) => String(value).padEnd(width)

/** The four fixed gates of the default cell. */
const GATE = Object.freeze({
  offTextured: 'tip-law-off-textured',
  onTextured: 'tip-law-on-textured',
  offPlain: 'tip-law-off-plain',
  onPlain: 'tip-law-on-plain',
})

/** Render one cell through the harness and read its report back. */
const renderCell = (gate, { law, textured }) => {
  const runArgs = [
    RUN,
    '--gate', gate,
    '--scenario', CELL.scenario,
    '--brush', CELL.brush,
    '--stroke-size', String(CELL.strokeSize),
    '--size', String(CELL.sheet),
    '--tip-mult', String(CELL.tipMult),
    '--tip-law', law,
  ]
  if (textured) runArgs.push('--texture', CELL.texture)
  const run = spawnSync(process.execPath, runArgs, { encoding: 'utf8' })
  if (run.status !== 0) {
    fail(`${gate}: run.mjs exited ${run.status}${run.stderr ? ` (${run.stderr.trim().split('\n').at(-1)})` : ''}`)
    return null
  }
  const path = join(CAPTURE_DIR, `${gate}.json`)
  if (!existsSync(path)) {
    fail(`${gate}: run.mjs wrote no capture at ${path}`)
    return null
  }
  let report
  try {
    report = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    fail(`${gate}: ${path} is not valid JSON: ${error.message}`)
    return null
  }
  if (report.scenario !== CELL.scenario) {
    fail(`${gate}: scenario echo ${JSON.stringify(report.scenario)} != ${JSON.stringify(CELL.scenario)}`)
  }
  if (report.brush !== CELL.brush) {
    fail(`${gate}: brush echo ${JSON.stringify(report.brush)} != ${JSON.stringify(CELL.brush)}`)
  }
  if (num(report.tipMult) !== CELL.tipMult) {
    fail(`${gate}: tipMult echo ${JSON.stringify(report.tipMult)} != ${CELL.tipMult} (the --tip-mult operand never reached the bag?)`)
  }
  if (report.tipLawMode !== law) {
    fail(`${gate}: tipLawMode echo ${JSON.stringify(report.tipLawMode)} != ${JSON.stringify(law)}`)
  }
  if (textured) {
    if (report.tipTextureId !== CELL.texture) {
      fail(`${gate}: tipTextureId echo ${JSON.stringify(report.tipTextureId)} != ${JSON.stringify(CELL.texture)}`)
    }
  } else if (report.tipTextureId !== null) {
    fail(`${gate}: untextured cell carries tipTextureId ${JSON.stringify(report.tipTextureId)}`)
  }
  // The echo the marker law is read from: anchored only lands on a textured
  // bristle stroke (brushBridge drops it with the texture).
  const wantAnchored = textured && law === 'anchored'
  if (report.tipStrokeAnchored !== wantAnchored) {
    fail(`${gate}: tipStrokeAnchored echo ${JSON.stringify(report.tipStrokeAnchored)} != ${wantAnchored} (the marker law is not resolving as declared)`)
  }
  return report
}

/** Read the committed pre-change shipped capture (the bar's own anchor). */
const readShippedBaseline = () => {
  const path = join(BASELINE_DIR, `${GATE.offTextured}.json`)
  if (!existsSync(path)) {
    fail(`BAR-SHIPPED-DEFECT: committed pre-change baseline missing at ${path}`)
    return null
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    fail(`BAR-SHIPPED-DEFECT: baseline ${path} is not valid JSON: ${error.message}`)
    return null
  }
}

/** Run compare.mjs and fail on a non-zero exit. */
const runCompare = (argsForCompare, what) => {
  const run = spawnSync(process.execPath, [COMPARE, ...argsForCompare], { encoding: 'utf8' })
  if (run.status !== 0) {
    const detail = [run.stdout, run.stderr]
      .filter((chunk) => typeof chunk === 'string' && chunk.trim().length > 0)
      .map((chunk) => chunk.trim().split('\n').at(-1))
      .filter(Boolean)
      .join(' / ')
    fail(`${what}: compare.mjs ${argsForCompare.join(' ')} exited ${run.status}${detail ? ` (${detail})` : ''}`)
    return false
  }
  return true
}

// --- render every cell ------------------------------------------------------

console.log(`=== quick 261203-h8x stroke-anchored tip bar (${label}) ===`)
console.log(
  `cell     : ${CELL.scenario} / ${CELL.brush} / stroke-size ${CELL.strokeSize} / sheet ${CELL.sheet}` +
    ` / texture ${CELL.texture} / tip-mult ${CELL.tipMult}`,
)
console.log(`captures : ${CAPTURE_DIR}/{${Object.values(GATE).join(',')}}.json`)
console.log('')

const offTextured = renderCell(GATE.offTextured, { law: 'shipped', textured: true })
const onTextured = renderCell(GATE.onTextured, { law: 'anchored', textured: true })
const offPlain = renderCell(GATE.offPlain, { law: 'shipped', textured: false })
const onPlain = renderCell(GATE.onPlain, { law: 'anchored', textured: false })

for (const [gate, report] of [
  [GATE.offTextured, offTextured],
  [GATE.onTextured, onTextured],
  [GATE.offPlain, offPlain],
  [GATE.onPlain, onPlain],
]) {
  if (report === null) continue
  const runs = report.tipAlongRuns ?? {}
  const ac = report.tipAutocorr ?? {}
  console.log(
    `${pad(gate, 24)} ${report.digestPigment}  ` +
      `spacing ${pad(fixed(report.tipDabSpacingPx), 7)} halfW ${pad(fixed(report.tipHalfWidthPx), 7)} ` +
      `runs ${pad(`${fixed(runs.median, 0)}/${fixed(runs.max, 0)}`, 9)} ` +
      `top ${pad(`${ac.topPeakLagPx}px@${fixed(ac.topPeakR, 4)}`, 14)} bead ${fixed(ac.beadWindowPeakR, 4)}`,
  )
}
console.log('')

// --- BAR-SHIPPED-DEFECT -----------------------------------------------------

const shipped = readShippedBaseline()
if (shipped !== null) {
  const ac = shipped.tipAutocorr ?? {}
  const shippedR = num(ac.topPeakR)
  const shippedLag = num(ac.topPeakLagPx)
  const shippedSpacing = num(shipped.tipDabSpacingPx)
  if (shippedR === null || shippedLag === null || shippedSpacing === null || shippedSpacing <= 0) {
    fail(
      `${GATE.offTextured} baseline: topPeakR / topPeakLagPx / tipDabSpacingPx are ` +
        `${JSON.stringify({ topPeakR: ac.topPeakR, topPeakLagPx: ac.topPeakLagPx, tipDabSpacingPx: shipped.tipDabSpacingPx })}` +
        ' (expected finite numbers, spacing positive)',
    )
  } else {
    if (!(shippedR >= SHIPPED_DEFECT_MIN_R)) {
      fail(
        `${GATE.offTextured} baseline: topPeakR ${fixed(shippedR, 4)} < ${SHIPPED_DEFECT_MIN_R} — ` +
          'the re-staged shipped arm must show the dab-phase bead',
      )
    }
    const lagDelta = Math.abs(shippedLag - shippedSpacing)
    if (!(lagDelta <= SHIPPED_DEFECT_LAG_TOLERANCE * shippedSpacing)) {
      fail(
        `${GATE.offTextured} baseline: topPeakLagPx ${shippedLag} is outside +/-${SHIPPED_DEFECT_LAG_TOLERANCE * 100} % ` +
          `of the echoed dab spacing ${fixed(shippedSpacing)} px (delta ${fixed(lagDelta)} px) — the bead and the echo must agree`,
      )
    }
  }
}

// --- BAR-BEAD-GONE ----------------------------------------------------------

if (shipped !== null && onTextured !== null) {
  const shippedTopR = num(shipped.tipAutocorr?.topPeakR)
  const anchoredBeadR = num(onTextured.tipAutocorr?.beadWindowPeakR)
  if (shippedTopR === null || anchoredBeadR === null) {
    fail(`${GATE.onTextured}: topPeakR / beadWindowPeakR is null on one arm (the along census could not be read)`)
  } else {
    if (!(anchoredBeadR <= BEAD_GONE_SHARE * shippedTopR)) {
      fail(
        `${GATE.onTextured}: beadWindowPeakR ${fixed(anchoredBeadR, 4)} > ${BEAD_GONE_SHARE} x shipped topPeakR ` +
          `${fixed(shippedTopR, 4)} (${fixed(BEAD_GONE_SHARE * shippedTopR, 4)}) — the dab bead survived the anchored law`,
      )
    }
    if (!(anchoredBeadR <= BEAD_GONE_CEILING)) {
      fail(
        `${GATE.onTextured}: beadWindowPeakR ${fixed(anchoredBeadR, 4)} > ${BEAD_GONE_CEILING} — ` +
          'the anchored mark still repeats at the dab cadence',
      )
    }
  }
}

// --- BAR-CONTINUITY ---------------------------------------------------------

if (shipped !== null && onTextured !== null) {
  const width = num(shipped.width)
  const windowPx = width === null
    ? null
    : Math.round(PROFILE_X1 * width) - Math.round(PROFILE_X0 * width)
  const shippedMedian = num(shipped.tipAlongRuns?.median)
  const anchoredMedian = num(onTextured.tipAlongRuns?.median)
  if (windowPx === null || shippedMedian === null || anchoredMedian === null) {
    fail(`${GATE.onTextured}: the along-run medians or the profile window are null (the continuity bar cannot be read)`)
  } else if (shippedMedian < windowPx) {
    // The shipped arm FRAGMENTS: the anchored mark must span real lanes.
    if (!(anchoredMedian >= CONTINUITY_MIN_GAIN * shippedMedian)) {
      fail(
        `${GATE.onTextured}: tipAlongRuns.median ${fixed(anchoredMedian, 0)} px < ${CONTINUITY_MIN_GAIN} x ` +
          `shipped ${fixed(shippedMedian, 0)} px — the anchored mark still fragments`,
      )
    }
    if (!(anchoredMedian >= CONTINUITY_MIN_PX)) {
      fail(
        `${GATE.onTextured}: tipAlongRuns.median ${fixed(anchoredMedian, 0)} px < ${CONTINUITY_MIN_PX} px — ` +
          'the continuous-lane floor is not reached',
      )
    }
  } else if (!(anchoredMedian >= CONTINUITY_SPAN_SHARE * shippedMedian)) {
    // The shipped arm already spans the window: no continuity regression.
    fail(
      `${GATE.onTextured}: tipAlongRuns.median ${fixed(anchoredMedian, 0)} px < ${CONTINUITY_SPAN_SHARE} x ` +
        `shipped ${fixed(shippedMedian, 0)} px — the anchored law must not lose continuity`,
    )
  }
}

// --- BAR-IDENTITY -----------------------------------------------------------

// The two flag-off gates were re-rendered post-change above; each must equal
// its committed pre-change baseline.
runCompare([GATE.offTextured], `BAR-IDENTITY ${GATE.offTextured} vs its committed baseline`)
runCompare([GATE.offPlain], `BAR-IDENTITY ${GATE.offPlain} vs its committed baseline`)
// The anchored flag on an UNTEXTURED stroke is dropped (no mask resolved):
// the render must be identical to the untextured shipped arm.
if (offPlain !== null && onPlain !== null) {
  runCompare([GATE.onPlain, '--other', GATE.offPlain], `BAR-IDENTITY ${GATE.onPlain} vs ${GATE.offPlain}`)
}

// --- verdict ----------------------------------------------------------------

if (shipped === null || offTextured === null || onTextured === null || offPlain === null || onPlain === null) {
  fail('a cell capture or the committed baseline could not be read — the bar set was not fully measured')
}
console.log('bars: BAR-SHIPPED-DEFECT, BAR-BEAD-GONE, BAR-CONTINUITY, BAR-IDENTITY')
console.log(
  `  shipped : r ${fixed(shipped?.tipAutocorr?.topPeakR, 4)} @ lag ${shipped?.tipAutocorr?.topPeakLagPx} px, ` +
    `dab spacing ${fixed(shipped?.tipDabSpacingPx)} px, runs median ${fixed(shipped?.tipAlongRuns?.median, 0)} px`,
)
console.log(
  `  anchored: bead r ${fixed(onTextured?.tipAutocorr?.beadWindowPeakR, 4)}, ` +
    `window peak lag ${onTextured?.tipAutocorr?.topPeakLagPx} px @ ${fixed(onTextured?.tipAutocorr?.topPeakR, 4)}, ` +
    `runs median ${fixed(onTextured?.tipAlongRuns?.median, 0)} px`,
)
if (failures.length > 0) {
  console.log(`FAIL: ${failures.length} check${failures.length === 1 ? '' : 's'} failed`)
  for (const message of failures) console.log(`  - ${message}`)
  process.exit(1)
}
console.log('PASS: the anchored tip law holds on the default cell; flag-off identity is byte-exact')
