#!/usr/bin/env node
// ============================================================
// tipLaw.mjs — quick 261203-h8x's stroke-anchored tip bar.
//
// The law (spike 008, .planning/spikes/008-tip-fibre-field/VERDICT.md): a
// TEXTURED BRISTLE tip rides the stroke-anchored along axis —
// `alongPx = uAlongPx - q.y * hw` (the minus is load-bearing: q.y·hw is
// dab − arc, so the arc length is dab-invariant) — with the phase taken from
// the record-derived seed instead of the per-dab hash, and the along stretch
// `L` (TIP_ALONG_STRETCH = 150): one tip height spans 2·L·hw px. L=1 is the
// handoff's dash/projector regime (the tip repeats every 2·hw; the artist
// rejected it live on 2026-12-03); the workbench's smooth thread lanes are
// L≈100–300. The shipped dab-space mask parks a phase-locked bead at every
// dab: on a sparse-dab stroke (tipMult 0.15) the mark fragments into dots at
// the dab cadence. The anchored law removes the bead and draws continuous
// lanes.
//
// The behavior cell is the re-staged spike-008 cell: `--scenario bristle-tip
// --brush bristle-round --stroke-size 80 --size 1024 --texture probe/tip-ab
// --tip-mult 0.15` (the tip mask is the spike's deterministic random-dot
// field; the stripes mask's own 17 px period was a 64-29 watercolor-path
// prop and would masquerade as the dab period). The size ladder is
// stroke-size 64 / 256 / 1024 on sheets 256 / 512 / 2048 (the along-profile
// window scales with the sheet), BOTH law arms per rung.
//
// Bars, all declared here, never revised to fit a capture:
//
//   BAR-SHIPPED-DEFECT. The re-staged flag-off textured cell — read from its
//       COMMITTED PRE-CHANGE capture (baselines/tip-law-off-textured.json),
//       so a changed law can never move its own reference — reads
//       tipAutocorr.topPeakR >= 0.6 AND its topPeakLagPx within +/-20 % of
//       that cell's echoed tipDabSpacingPx. The defect and the dab-spacing
//       echo must agree (spike 008 measured r 0.865 at lag 47 px).
//   BAR-BEAD-GONE. At the behavior cell AND every ladder cell, the anchored
//       arm's tipAutocorr.beadWindowPeakR (the +/-25 % window around that
//       cell's echoed dab spacing) is <= 0.6 x the shipped arm's topPeakR
//       AND <= 0.5 absolutely. Each ladder comparison uses that cell's OWN
//       shipped arm; on a ladder cell whose shipped arm reads topPeakR < 0.4
//       (no measurable defect at that size) only the 0.6 x share is required
//       — the absolute ceiling would gate on a bead the shipped arm never
//       showed.
//   BAR-CONTINUITY. At the behavior cell AND every ladder cell, on the
//       corrected darkness instrument, the anchored arm's tipAlongRuns median
//       AND max are >= the shipped arm's (no regression). The original 3x /
//       100 px floor is WITHDRAWN: it was borrowed from the invalidated
//       L=150 fibre-look measurement. The thread law ships L=150, so the
//       anchored lanes are long by construction; the honest contract is
//       "no worse than the shipped arm". SHIPPED-DEFECT + BEAD-GONE carry
//       the defect proof.
//   BAR-ACROSS (final, user-approved 2026-12-03). At every ladder cell the
//       anchored across profile is NON-COLLAPSED — anchored tipBands > 0 AND
//       anchored tipAcrossDuty > 0 — and the anchored/shipped duty ratio is
//       PRINTED for every textured cell. The shipped-arm +/-25 % duty bound
//       and band-count invariance are WITHDRAWN: the shipped branch
//       re-randomises the mask per dab and accumulates a denser union, while
//       the anchored branch samples one tip phase per stroke (the tip's own
//       duty, spike 008), so the ratio is cell-dependent by design. The final
//       sweep measured +52 % at s64, -81 % at s256 and -47 % at s1024 (the
//       behavior cell prints -54 %); UAT-1/UAT-2 judge the look and density.
//       The behavior cell's across readings are printed, not barred (the plan
//       scopes ACROSS to the size ladder).
//   BAR-TIP-PERIOD. The motif period is 2·L·tipHalfWidthPx (L=150, the thread
//       regime). At every anchored cell where that period fits inside half
//       the along-profile window (the maximum observable lag, floor(window/2))
//       the autocorrelation top-peak lag is within +/-25 % of it. At L=150 the
//       period is far longer than every cell's stroke, so the cells are
//       recorded as UNOBSERVABLE with their echoed numbers — never silently
//       passed; the repeat-seam judgment is UAT-2's (the thread stretch
//       carries the tip's along content through the whole stroke).
//   BAR-REPLAY. Two identical anchored captures (gates tip-law-on-textured
//       and tip-law-on-repeat, same operands) compared through
//       `compare.mjs tip-law-on-textured --other tip-law-on-repeat` exit 0 —
//       the per-stroke phase is record-derived, so a re-bake is
//       byte-identical.
//   BAR-IDENTITY. Re-running `--gate tip-law-off-textured` and `--gate
//       tip-law-off-plain` post-change and comparing each to its committed
//       pre-change baseline through compare.mjs exits 0; and the anchored
//       flag on an UNTEXTURED stroke (`--tip-law anchored` without
//       `--texture`, gate tip-law-on-plain, compared against
//       tip-law-off-plain through compare.mjs --other) is IDENTICAL — the
//       brush bridge drops the flag when no mask resolved, so the marker
//       can never outlive its texture.
//
// The along instrument (declared in probe.ts): every along sample is the
// engine's DARKNESS — 1 - min(r,g,b)/255 on the transparent export (the
// display alpha), never the pigment export's `255 - mean(rgb)` (transparent
// paper scores as ink 1.0 there; the Rule 1 census defect this bar set
// corrected). An along sample is "inked" at >= 50 % of the profile peak;
// autocorrelation is the normalised mean-removed along profile AFTER a 12 px
// high-pass (the raw profile's smooth band parks the top peak at lag 2);
// peaks are searched from lag 3; the bead window is +/-25 % around that
// cell's tipDabSpacingPx. The across duty reads the same darkness law over
// the across profile (probe.ts tipAcrossDuty).
//
// usage:
//   node tipLaw.mjs --sweep <label>
//
//   --sweep <label>  the capture family label printed in the header; the
//                    gate names are FIXED (the behavior cell's four arms plus
//                    tip-law-on-repeat, and tip-law-off-s<size> /
//                    tip-law-on-s<size> per ladder rung) because
//                    BAR-IDENTITY compares two of them against their
//                    committed baselines and BAR-REPLAY compares two of
//                    them against each other.
//
// The untouched-path gates (neutral-identity, watercolor-50) are separate
// captures compared against their own committed baselines by the plan's
// verify command, not by this bar.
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

// --- the declared bars ------------------------------------------------------

/** The behavior cell (the plan's re-staged spike-008 conditions). */
const CELL = Object.freeze({
  scenario: 'bristle-tip',
  brush: 'bristle-round',
  strokeSize: 80,
  sheet: 1024,
  texture: 'probe/tip-ab',
  tipMult: 0.15,
})

/** The size ladder: stroke size -> sheet side (the along profile window must
 *  stay wide enough to read the mark at every rung). */
const LADDER = Object.freeze([
  Object.freeze({ strokeSize: 64, sheet: 256 }),
  Object.freeze({ strokeSize: 256, sheet: 512 }),
  Object.freeze({ strokeSize: 1024, sheet: 2048 }),
])

/** BAR-SHIPPED-DEFECT: the shipped bead's amplitude and lag agreement. */
const SHIPPED_DEFECT_MIN_R = 0.6
const SHIPPED_DEFECT_LAG_TOLERANCE = 0.2
/** A ladder shipped arm below this topPeakR shows no measurable defect; its
 *  relative bars then require only the 0.6 x share (declared, not fitted). */
const LADDER_WEAK_DEFECT_MAX_R = 0.4
/** BAR-BEAD-GONE: the anchored bead window against the shipped amplitude. */
const BEAD_GONE_SHARE = 0.6
const BEAD_GONE_CEILING = 0.5
/** BAR-ACROSS (final): non-collapse only — anchored band count > 0 AND painted
 *  duty > 0 at every ladder cell; the anchored/shipped duty ratio is printed,
 *  never bounded (the shipped per-dab union is denser by design, spike 008).
 *  Band-count invariance and the +/-25 % duty bound are withdrawn. */
/** BAR-TIP-PERIOD: the top-peak lag against 2·L x the echoed half-width.
 *  L mirrors the engine's TIP_ALONG_STRETCH (spike 008's thread regime: one
 *  tip height spans 2·L half-widths; L=1 is the rejected dash/projector arm,
 *  the workbench's smooth lanes are L≈100–300, default 150). At L=150 the
 *  period is far longer than any stroke here, so the bar records the
 *  unobservable cells with their numbers instead of silently passing. */
const TIP_ALONG_STRETCH = 150
const TIP_PERIOD_TOLERANCE = 0.25
/** Mirrors probe.ts LINE_PROFILE_X0 / X1 — the along-profile window, in
 *  document-width fractions. The window length decides "fragments" and the
 *  maximum observable autocorrelation lag. */
const PROFILE_X0 = 0.25
const PROFILE_X1 = 0.75

// --- helpers ----------------------------------------------------------------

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
/** The printed BAR-ACROSS ratio: the anchored/shipped duty delta, signed.
 *  Printed only — the approved across contract never bounds it. */
const ratioText = (anchored, shipped) => {
  if (num(anchored) === null || num(shipped) === null || num(shipped) <= 0) return 'n/a (shipped duty 0)'
  const ratio = (num(anchored) / num(shipped) - 1) * 100
  return `${ratio >= 0 ? '+' : ''}${fixed(ratio, 1)} %`
}
const pad = (value, width) => String(value).padEnd(width)

/** The behavior cell's four fixed arms; the repeat arm re-renders the
 *  anchored textured arm byte-for-byte (BAR-REPLAY). */
const GATE = Object.freeze({
  offTextured: 'tip-law-off-textured',
  onTextured: 'tip-law-on-textured',
  offPlain: 'tip-law-off-plain',
  onPlain: 'tip-law-on-plain',
  onRepeat: 'tip-law-on-repeat',
})

/** Ladder gate names: tip-law-off-s<size> / tip-law-on-s<size>. */
const ladderGate = (strokeSize, law) =>
  `tip-law-${law === 'shipped' ? 'off' : 'on'}-s${strokeSize}`

/** The along-profile window of one capture, in document px. */
const profileWindowPx = (report) => {
  const width = num(report?.width)
  if (width === null) return null
  return Math.round(PROFILE_X1 * width) - Math.round(PROFILE_X0 * width)
}

/** Render one cell through the harness and read its report back. */
const renderCell = (gate, { law, textured, strokeSize, sheet }) => {
  const runArgs = [
    RUN,
    '--gate', gate,
    '--scenario', CELL.scenario,
    '--brush', CELL.brush,
    '--stroke-size', String(strokeSize),
    '--size', String(sheet),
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
  if (num(report.width) !== sheet) {
    fail(`${gate}: sheet echo ${JSON.stringify(report.width)} != ${sheet} (the --size operand never reached the sheet?)`)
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

/** Read the committed pre-change shipped capture (BAR-SHIPPED-DEFECT's own
 *  anchor — never re-derived from the live arm, so a changed law cannot move
 *  its own reference). */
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
  `behavior : ${CELL.scenario} / ${CELL.brush} / stroke-size ${CELL.strokeSize} / sheet ${CELL.sheet}` +
    ` / texture ${CELL.texture} / tip-mult ${CELL.tipMult}`,
)
console.log(
  `ladder   : ${LADDER.map((rung) => `stroke-size ${rung.strokeSize} / sheet ${rung.sheet}`).join(' | ')}`,
)
console.log(`captures : ${CAPTURE_DIR}/{${Object.values(GATE).join(',')},tip-law-{off,on}-s<size>}.json`)
console.log('')

const behaviorArgs = { strokeSize: CELL.strokeSize, sheet: CELL.sheet }
const offTextured = renderCell(GATE.offTextured, { law: 'shipped', textured: true, ...behaviorArgs })
const onTextured = renderCell(GATE.onTextured, { law: 'anchored', textured: true, ...behaviorArgs })
const offPlain = renderCell(GATE.offPlain, { law: 'shipped', textured: false, ...behaviorArgs })
const onPlain = renderCell(GATE.onPlain, { law: 'anchored', textured: false, ...behaviorArgs })
const onRepeat = renderCell(GATE.onRepeat, { law: 'anchored', textured: true, ...behaviorArgs })
const ladderCaptures = LADDER.map((rung) => ({
  rung,
  off: renderCell(ladderGate(rung.strokeSize, 'shipped'), {
    law: 'shipped',
    textured: true,
    strokeSize: rung.strokeSize,
    sheet: rung.sheet,
  }),
  on: renderCell(ladderGate(rung.strokeSize, 'anchored'), {
    law: 'anchored',
    textured: true,
    strokeSize: rung.strokeSize,
    sheet: rung.sheet,
  }),
}))

const rows = [
  [GATE.offTextured, offTextured],
  [GATE.onTextured, onTextured],
  [GATE.onRepeat, onRepeat],
  [GATE.offPlain, offPlain],
  [GATE.onPlain, onPlain],
  ...ladderCaptures.flatMap(({ rung, off, on }) => [
    [ladderGate(rung.strokeSize, 'shipped'), off],
    [ladderGate(rung.strokeSize, 'anchored'), on],
  ]),
]
for (const [gate, report] of rows) {
  if (report === null) continue
  const runs = report.tipAlongRuns ?? {}
  const ac = report.tipAutocorr ?? {}
  console.log(
    `${pad(gate, 24)} ${report.digestPigment}  ` +
      `sheet ${pad(report.width, 5)} spacing ${pad(fixed(report.tipDabSpacingPx), 7)} halfW ${pad(fixed(report.tipHalfWidthPx), 7)} ` +
      `bands ${pad(report.tipBands, 4)} gap ${pad(fixed(report.tipGapPx), 6)} duty ${pad(fixed(report.tipAcrossDuty), 7)} ` +
      `runs ${pad(`${fixed(runs.median, 0)}/${fixed(runs.max, 0)}`, 11)} ` +
      `top ${pad(`${ac.topPeakLagPx}px@${fixed(ac.topPeakR, 4)}`, 15)} bead ${fixed(ac.beadWindowPeakR, 4)}`,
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

// --- per-cell relative bars (BEAD-GONE, CONTINUITY, ACROSS) -----------------

/**
 * The textured cells judged arm-vs-arm. The behavior cell's shipped arm is
 * its COMMITTED pre-change baseline (BAR-SHIPPED-DEFECT's anchor); a ladder
 * cell's shipped arm is its own live capture (no committed baseline exists
 * for the rungs).
 */
const texturedCells = [
  {
    id: 'behavior',
    isLadder: false,
    offGate: GATE.offTextured,
    onGate: GATE.onTextured,
    shippedArm: shipped,
    shippedName: 'committed pre-change baseline',
    anchoredArm: onTextured,
  },
  ...ladderCaptures.map(({ rung, off, on }) => ({
    id: `s${rung.strokeSize}`,
    isLadder: true,
    offGate: ladderGate(rung.strokeSize, 'shipped'),
    onGate: ladderGate(rung.strokeSize, 'anchored'),
    shippedArm: off,
    shippedName: `live ${ladderGate(rung.strokeSize, 'shipped')}`,
    anchoredArm: on,
  })),
]

for (const cell of texturedCells) {
  const { id, shippedArm, anchoredArm } = cell
  if (shippedArm === null || anchoredArm === null) {
    fail(`${id}: a cell arm is missing — the relative bars were not fully measured`)
    continue
  }

  // BAR-BEAD-GONE.
  const shippedTopR = num(shippedArm.tipAutocorr?.topPeakR)
  const anchoredBeadR = num(anchoredArm.tipAutocorr?.beadWindowPeakR)
  if (shippedTopR === null || anchoredBeadR === null) {
    fail(`${id}: topPeakR / beadWindowPeakR is null on one arm (the along census could not be read)`)
  } else {
    if (!(anchoredBeadR <= BEAD_GONE_SHARE * shippedTopR)) {
      fail(
        `${id}: ${cell.onGate} beadWindowPeakR ${fixed(anchoredBeadR, 4)} > ${BEAD_GONE_SHARE} x ` +
          `${cell.shippedName} topPeakR ${fixed(shippedTopR, 4)} (${fixed(BEAD_GONE_SHARE * shippedTopR, 4)}) — ` +
          'the dab bead survived the anchored law',
      )
    }
    // The absolute ceiling is waived only on a LADDER cell whose shipped arm
    // shows no measurable defect at all (declared rule, never fitted).
    const weakLadderDefect = cell.isLadder && shippedTopR < LADDER_WEAK_DEFECT_MAX_R
    if (!weakLadderDefect && !(anchoredBeadR <= BEAD_GONE_CEILING)) {
      fail(
        `${id}: ${cell.onGate} beadWindowPeakR ${fixed(anchoredBeadR, 4)} > ${BEAD_GONE_CEILING} — ` +
          'the anchored mark still repeats at the dab cadence',
      )
    }
  }

  // BAR-CONTINUITY (corrected): no regression on the corrected darkness
  // instrument — the anchored along runs (median AND max) must reach the
  // shipped arm's. The original fragment/floor rule is withdrawn (it was
  // borrowed from the invalidated fibre-look measurement); the thread law
  // ships L=150, so the lanes are long and the honest contract is
  // "no worse than the shipped arm".
  const shippedMedian = num(shippedArm.tipAlongRuns?.median)
  const shippedMax = num(shippedArm.tipAlongRuns?.max)
  const anchoredMedian = num(anchoredArm.tipAlongRuns?.median)
  const anchoredMax = num(anchoredArm.tipAlongRuns?.max)
  if (shippedMedian === null || shippedMax === null || anchoredMedian === null || anchoredMax === null) {
    fail(`${id}: the along-run median/max is null on one arm (the continuity bar cannot be read)`)
  } else {
    if (!(anchoredMedian >= shippedMedian)) {
      fail(
        `${id}: ${cell.onGate} tipAlongRuns.median ${fixed(anchoredMedian, 0)} px < ` +
          `${cell.shippedName}'s ${fixed(shippedMedian, 0)} px — the anchored law must not lose continuity`,
      )
    }
    if (!(anchoredMax >= shippedMax)) {
      fail(
        `${id}: ${cell.onGate} tipAlongRuns.max ${fixed(anchoredMax, 0)} px < ` +
          `${cell.shippedName}'s ${fixed(shippedMax, 0)} px — the anchored law must not lose continuity`,
      )
    }
  }

  // BAR-ACROSS (final, user-approved 2026-12-03): non-collapse + printed
  // ratio. The shipped branch re-randomises the mask per dab and accumulates
  // a denser union; the anchored branch samples one tip phase per stroke (the
  // tip's own duty, spike 008), so the anchored/shipped duty ratio is
  // cell-dependent BY DESIGN and is printed, never bounded. The bar refuses a
  // collapsed across profile: at every LADDER cell the anchored band count and
  // painted duty (tipAcrossDuty, the darkness integral) must both be > 0. The
  // behavior cell's readings are printed, not barred (the plan scopes ACROSS
  // to the size ladder).
  const shippedDuty = num(shippedArm.tipAcrossDuty)
  const anchoredDuty = num(anchoredArm.tipAcrossDuty)
  const anchoredBands = num(anchoredArm.tipBands)
  if (shippedDuty === null || anchoredDuty === null || anchoredBands === null) {
    fail(`${id}: tipAcrossDuty / tipBands is null on one arm (the across census could not be read)`)
  } else {
    console.log(
      `BAR-ACROSS ${pad(id, 9)} (${cell.isLadder ? 'ladder' : 'behavior, printed only'}): ` +
        `anchored bands ${anchoredBands}, duty ${fixed(anchoredDuty)} vs shipped ${fixed(shippedDuty)} ` +
        `-> ratio ${ratioText(anchoredDuty, shippedDuty)}`,
    )
    if (cell.isLadder) {
      if (!(anchoredBands > 0)) {
        fail(
          `${id}: ${cell.onGate} tipBands ${anchoredBands} — the anchored across profile collapsed to no lanes`,
        )
      }
      if (!(anchoredDuty > 0)) {
        fail(
          `${id}: ${cell.onGate} tipAcrossDuty ${fixed(anchoredDuty)} — the anchored across profile painted nothing`,
        )
      }
    }
  }
}

// --- BAR-TIP-PERIOD ---------------------------------------------------------

const anchoredCells = [
  { id: 'behavior', gate: GATE.onTextured, report: onTextured },
  ...ladderCaptures.map(({ rung, on }) => ({
    id: `s${rung.strokeSize}`,
    gate: ladderGate(rung.strokeSize, 'anchored'),
    report: on,
  })),
]

for (const { id, gate, report } of anchoredCells) {
  if (report === null) {
    fail(`${id}: ${gate} capture missing — the tip-period bar was not measured`)
    continue
  }
  const halfWidth = num(report.tipHalfWidthPx)
  const windowPx = profileWindowPx(report)
  const topLag = num(report.tipAutocorr?.topPeakLagPx)
  const topR = num(report.tipAutocorr?.topPeakR)
  if (halfWidth === null || windowPx === null || topLag === null || topR === null) {
    fail(`${id}: tipHalfWidthPx / width / topPeakLagPx / topPeakR is null (the tip-period bar cannot be read)`)
    continue
  }
  const motif = 2 * TIP_ALONG_STRETCH * halfWidth
  const maxLag = Math.floor(windowPx / 2)
  if (motif > maxLag) {
    // Not observable at this cell: record the echoed numbers, never pass
    // silently.
    console.log(
      `BAR-TIP-PERIOD ${pad(id, 9)} UNOBSERVABLE: 2·L·halfW (L=${TIP_ALONG_STRETCH}) ${fixed(motif)} px > ` +
        `max observable lag ${maxLag} px (window ${windowPx} px; top peak ${topLag} px @ ${fixed(topR, 4)})`,
    )
    continue
  }
  const delta = Math.abs(topLag - motif)
  console.log(
    `BAR-TIP-PERIOD ${pad(id, 9)} observable: motif ${fixed(motif)} px, top lag ${topLag} px ` +
      `(delta ${fixed(delta)} px, tolerance ${fixed(TIP_PERIOD_TOLERANCE * motif)} px)`,
  )
  if (!(delta <= TIP_PERIOD_TOLERANCE * motif)) {
    fail(
      `${id}: ${gate} topPeakLagPx ${topLag} is outside +/-${TIP_PERIOD_TOLERANCE * 100} % of ` +
        `2·L·tipHalfWidthPx (L=${TIP_ALONG_STRETCH}) ${fixed(motif)} px — the motif must repeat at the tip's own period`,
    )
  }
}

// --- BAR-REPLAY -------------------------------------------------------------

if (onTextured !== null && onRepeat !== null) {
  runCompare([GATE.onTextured, '--other', GATE.onRepeat], `BAR-REPLAY ${GATE.onTextured} vs ${GATE.onRepeat}`)
} else {
  fail('BAR-REPLAY: an anchored capture is missing — a re-bake was not measured')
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

const missing = rows.filter(([, report]) => report === null).map(([gate]) => gate)
if (shipped === null || missing.length > 0) {
  fail(
    `a capture or the committed baseline could not be read (${missing.length === 0 ? 'baseline' : missing.join(', ')}) — ` +
      'the bar set was not fully measured',
  )
}
console.log('')
console.log('bars: BAR-SHIPPED-DEFECT, BAR-BEAD-GONE, BAR-CONTINUITY, BAR-ACROSS, BAR-TIP-PERIOD, BAR-REPLAY, BAR-IDENTITY')
console.log(
  `  shipped : r ${fixed(shipped?.tipAutocorr?.topPeakR, 4)} @ lag ${shipped?.tipAutocorr?.topPeakLagPx} px, ` +
    `dab spacing ${fixed(shipped?.tipDabSpacingPx)} px, runs median ${fixed(shipped?.tipAlongRuns?.median, 0)} px`,
)
for (const cell of texturedCells) {
  console.log(
    `  ${pad(cell.id, 9)}: anchored bead r ${fixed(cell.anchoredArm?.tipAutocorr?.beadWindowPeakR, 4)}, ` +
      `runs median/max ${fixed(cell.anchoredArm?.tipAlongRuns?.median, 0)}/${fixed(cell.anchoredArm?.tipAlongRuns?.max, 0)} px, ` +
      `duty ${fixed(cell.anchoredArm?.tipAcrossDuty)} vs shipped ${fixed(cell.shippedArm?.tipAcrossDuty)} ` +
      `(ratio ${ratioText(cell.anchoredArm?.tipAcrossDuty, cell.shippedArm?.tipAcrossDuty)}), ` +
      `bands ${cell.anchoredArm?.tipBands} gap ${fixed(cell.anchoredArm?.tipGapPx, 2)} px`,
  )
}
if (failures.length > 0) {
  console.log(`FAIL: ${failures.length} check${failures.length === 1 ? '' : 's'} failed`)
  for (const message of failures) console.log(`  - ${message}`)
  process.exit(1)
}
console.log('PASS: the anchored tip law holds on the behavior cell and every ladder rung; flag-off identity is byte-exact')
