#!/usr/bin/env node
// ============================================================
// edgeBlur.mjs — quick 261128-r9p's edge-blur sweep, extended by quick
// 261129-fxe's D-06 thin-stroke bars (nine bars).
//
// The artist's law (2026-11-28): an EDGE BLUR on the acrylic medium softens
// only the stroke's silhouette — the 16-tap read filter gathers the layer's
// channels through a rim mask, never deposits, never adds a pass. The amount
// is the filter's read radius, the falloff is the rim mask's reach DEPTH
// (D-03: depth, not strength). D-04: a blur redistributes, it never erodes,
// so the committed mass holds and the spill is a slight symmetric bleed. The
// core of the mark is untouched (the mask is exactly zero there, so the
// gather contributes exactly nothing).
//
// D-06 (artist live UAT, 2026-11-29): the reach is a 4..16 texel RAMP — the
// old 0..40 sweep made falloff 0 invisible (all probes on the point) and
// falloff 100 a whole-brush blur (every probe outside a ~40 px mark). The
// pair is min(mC, mT), never the mean: a zero-mask interior exchanges exactly
// nothing with the masked band.
//
// Bars, all declared here, never revised to fit a capture:
//
//   (a) NEUTRAL. The post-change `edge-layer --edge 60` capture reproduces
//       the STEP 0 pre-change reference FIELD FOR FIELD (0 differing, 0
//       missing), and an `edge-layer --edge 0` capture passes
//       `compare --edge-structural` (blur 0 with Opacity 100 opens nothing
//       and draws nothing). The field criterion is read from the compare
//       output, not from its exit code: the edge-layer scene's own
//       unreadable mid stations report ONE pre-existing scenario invariant
//       on BOTH sides of the pair (this is the tracer's RED marker, not a
//       regression) — the driver requires that exact phrase and nothing
//       else.
//   (b) KNOB ECHO. Every combination capture echoes its two operands, and a
//       capture rendered with NO operand writes NO edgeBlur / edgeBlurFalloff
//       key (the additive-operand contract).
//   (c) EDGE SOFTENING (M-01 instrument, artist-approved 2026-11-28). The
//       0.05 DARKNESS crossing of `inwardProfile` (the profile's FOOT, read
//       at the absolute 0.05 darkness level, in outward texels from the raw
//       edge row) is non-decreasing from blur 25 through 100, and at least 2
//       texels beyond the blur-0 foot at blur 40 and above. `spillBeyondRaw`
//       is strictly positive at every blur > 0 and non-decreasing across the
//       amount sweep. The 0.05 -> 0.95 PEAK-SHARE interval is printed as a
//       READING, never a bar: a soft base edge NARROWS that interval while
//       its foot widens — the pre-M-01 width bar hid the real signal.
//   (d) REACH DEPTH (M-01 instrument). At blur 40, the deep-tail magnitude —
//       Σ over inward offsets d >= 30 of |inwardProfile(blur) -
//       inwardProfile(blur 0)| — is non-decreasing at every step of the
//       falloff sweep and strictly increasing from falloff 0 to falloff 100
//       (D-03: falloff is DEPTH, not strength). The >= 1-byte crossing depth
//       is printed as a READING (it saturates at the base edge's own width,
//       which is not the falloff's fault).
//   (e) MASS. absorbanceMass stays within 5 % of the blur-0 comparison
//       capture at EVERY combination (D-04: redistributes, never erodes).
//   (f) FOOTPRINT. footprintArea is non-decreasing across the amount sweep,
//       and the OUTWARD profile reaches zero within radius + 2 texels beyond
//       the raw footprint (the expanded commit rect's spill cap).
//   (g) CORE IDENTITY (M-01 region + M-02 IDENTITY SURFACE,
//       artist-approved 2026-11-28; D-06 region, 2026-11-29). R is the
//       EXACT-zero mask region. D-06: under the mask-confined MIN pair a
//       texel's gather is exactly zero whenever its OWN mask is zero — R is
//       `{mC = 0}` alone, every cover read the mask touches (the centre plus
//       the 8 reach-radius directions at p) EXACTLY 1.0, so m = 2·(1 − c) = 0
//       exactly. (The retired mean pair exchanged at half weight with a
//       masked tap where mC was 0, so it also required every one of the 16
//       ring taps' masks to be zero.) R is the COMBINATION's region —
//       computed once from that combination's own reach and passed to BOTH
//       captures as the region-only spec, so the two sides describe an
//       identical texel set.
//
//       M-02: the BAR is the committed FILM digest over R (coreFilmDigest —
//       the merge's own output: a, b, cover, relief per texel through the
//       doc-field reader). That is the surface the law controls: at R the
//       gather adds exact zeros, so the film must be byte-identical to the
//       blur-0 comparison capture's. Reason, measured: the display's shipped
//       5-tap uFilmBlur polish (0.35) and the emboss gradient read film one
//       texel OUTSIDE R — where the gather legitimately differs — so the
//       shipped display digest moved by exactly 1 LSB on 1-46 texels (RGB
//       only) in 7 of 35 combinations while the film was identical at all
//       35. A zero-mask law cannot pierce a spatial display filter; the bar
//       must measure the surface the law owns.
//
//       The committed DISPLAY RGBA8 over R is a READING with a HARD ceiling
//       of 1 LSB: every texel's max byte delta is computed from the emitted
//       coreErodedDisplayBytesB64 on both sides, and any texel above 1 LSB is
//       a FAIL — never a visible allowance. coreRegionCount is a property of
//       R, so the two sides must agree by construction; an empty R is
//       recorded `n/a` — absent, never a pass and never a fail — and the
//       reference combination (blur 100, falloff 50) MUST report count > 0
//       with matching film, so the bar can never pass vacuously.
//
//       M-02a (artist-approved 2026-11-29, the D-06 sweep): under the min
//       pair R became the WHOLE zero-mask band (~18-21k texels vs r9p's 5),
//       so its outer ring is the first R texels whose own 5-tap display
//       footprint pokes OUTSIDE R — the polish (uFilmBlur 0.35) and the
//       emboss/edge central differences read film at the centre plus its four
//       axial neighbours. The D-06 sweep measured two such boundary texels at
//       2 LSB (80-50 and 100-50, one texel each, RGB only) while the FILM
//       stayed byte-identical at all 35 combinations. The DISPLAY reading is
//       therefore evaluated over R ERODED by one texel (the cross
//       structuring element; coreErodedRegionCount, reported alongside the
//       full count), the FILM identity stays over the FULL R, and the 1-LSB
//       ceiling is UNCHANGED. An empty eroded region makes the display
//       reading `n/a` (never a pass, never a fail). The full-R delta is
//       printed as a DIAGNOSTIC only — it is the boundary exposure the
//       erosion exists to exclude, never a bar. This is an instrument
//       correction of the same kind as M-02, not a ceiling change.
//
//       FALLBACK (only if the reference's exact-zero R is empty): the
//       1 − 1e−3 margin region is used with the display ≤ 1 LSB ceiling as
//       the fallback BAR (the margin admits m = 2e−3, so the film digest is
//       not asserted there); the fact is printed and recorded in the SUMMARY.
//
//   (h) THIN CORE PRESERVATION (D-06, quick 261129-fxe). On the 48 px band
//       (`--band 48`) at blur 100 / falloff 100 the exact-zero core region R
//       is NON-EMPTY, the committed FILM digest over R equals the thin blur-0
//       comparison's byte for byte, and the committed display max delta over
//       R ERODED by one texel is <= 1 LSB (the M-02 surface + the M-02a
//       reading, same instruments as bar g). This is the regression for BOTH
//       live defects: the old 40-texel reach saturated the mask across the
//       whole brush and the old mean pair dragged the core at half weight —
//       either one makes R empty or the film differ here.
//   (i) FALLOFF-0 VISIBILITY (D-06). On the thin band at blur 40 /
//       falloff 0, the 0.05-darkness foot sits at least 2 texels beyond the
//       thin blur-0 foot: the 4-texel reach FLOOR softens the contour at
//       falloff 0 (the live report read no blur at all there).
//
// usage:
//   node edgeBlur.mjs --sweep <prefix> [--blurs 0,10,25,40,60,80,100]
//        [--falloffs 0,25,50,75,100] [--sheet 512]
//        [--neutral-pre <path>]
//
//   --sweep <prefix>     the capture family to render/read (required)
//   --blurs <csv>        the amount axis (default 0,10,25,40,60,80,100)
//   --falloffs <csv>     the falloff axis (default 0,25,50,75,100)
//   --sheet <px>         the sheet edge (default 512 — the scene's measured
//                        calibration: R needs ~21.5k texels at the reference
//                        combination; see probe.ts's scene comment)
//   --neutral-pre <path> the STEP 0 pre-change `edge-layer --edge 60`
//                        reference (default /tmp/medium-engine/
//                        261128-r9p-pre.json)
//
// A combination capture is rendered as `<prefix>-b{blur}-f{falloff}` and its
// blur-0 comparison capture as `<prefix>-c{blur}-{falloff}` — the latter is
// rendered at blur 0 (bytes identical at every falloff) but with the
// COMBINATION's radius and reach as the region-only spec (and the explicit
// `--core-margin 0` exact default), so its digest is taken over the
// combination's R, never over its own. Every bar line prints its measured
// readings; a missing or malformed capture is a named FAIL.
// ============================================================

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const RUN = join(HERE, 'run.mjs')
const COMPARE = join(HERE, 'compare.mjs')
const CAPTURE_DIR = '/tmp/medium-engine'

// --- the declared bars ------------------------------------------------------

/** The engine's calibration bands (Engine.ts: EDGE_BLUR_RADIUS_MAX = 24 in
 *  the 16..32 band; D-06 quick 261129-fxe: the rim-mask reach is the 4..16
 *  ramp EDGE_BLUR_REACH_MIN/EDGE_BLUR_REACH_MAX, never the retired 0..40).
 *  The region-only spec must match the law the page runs, so these are
 *  restated here, exactly — a retune inside the band updates both sides
 *  together. */
const RADIUS_MAX = 24
const REACH_MIN = 4
const REACH_MAX = 16
/** The reference combination: R must be non-empty here (bar g). */
const REFERENCE_BLUR = 100
const REFERENCE_FALLOFF = 50
/** Bar (c), M-01: the FOOT is the absolute 0.05 darkness crossing — the
 *  profile records darkness in 1/255 units, so 0.05 darkness = 12.75. */
const FOOT_DARKNESS = 0.05 * 255
/** Bar (c): the foot must be non-decreasing from this amount through 100. */
const FOOT_MONOTONE_BLUR = 25
/** Bar (c): at this amount and above the foot must sit at least this many
 *  texels beyond the blur-0 foot (the artist-visible softening). */
const FOOT_GAIN_BLUR = 40
const FOOT_MIN_GAIN = 2
/** Bar (c) READING: the 0.05 -> 0.95 darkness crossing of the profile
 *  normalised to its own inward peak — reported, never a bar (a soft base
 *  edge narrows it while the foot widens). */
const CROSSING_LO = 0.05
const CROSSING_HI = 0.95
/** Bar (d), M-01: the deep tail sums |delta profile| over inward offsets at
 *  or beyond this depth. */
const DEEP_TAIL_START = 30
/** Bar (d) READING: the >= 1 display byte deviation crossing depth. */
const DEPTH_MIN_BYTE = 1
/** Bar (e): the mass band (D-04). */
const MASS_TOL = 0.05
/** Bar (f): the outward profile must reach zero by radius + this cap. */
const SPILL_CAP_TEXELS = 2
/** Bar (a): the pre-existing edge-layer scene invariant both sides carry. */
const PRE_EXISTING_INVARIANT = 'the pre-change engine cannot measure the layer; this is the RED the tracer closes'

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
const parseCsv = (raw, name) =>
  raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => {
      const value = Number(part)
      if (!Number.isInteger(value) || value < 0 || value > 100) {
        console.error(`invalid ${name} entry ${JSON.stringify(part)} (expected an integer 0..100)`)
        process.exit(2)
      }
      return value
    })

const prefix = readFlag('--sweep', null)
if (prefix === null) {
  console.error('--sweep <prefix> is required (e.g. --sweep 261128-r9p)')
  process.exit(2)
}
const blurs = parseCsv(readFlag('--blurs', '0,10,25,40,60,80,100'), '--blurs')
const falloffs = parseCsv(readFlag('--falloffs', '0,25,50,75,100'), '--falloffs')
const sheet = Number(readFlag('--sheet', '512'))
if (!Number.isInteger(sheet) || sheet < 32 || sheet > 4096) {
  console.error(`invalid --sheet ${JSON.stringify(readFlag('--sheet', '512'))}`)
  process.exit(2)
}
const neutralPre = readFlag('--neutral-pre', join(CAPTURE_DIR, '261128-r9p-pre.json'))
// compare's `--other` takes a GATE NAME (resolved against the baselines and the
// capture dir — never an absolute path), so the reference path pays out as its
// stem. Passing the path itself would silently miss and read as a bar failure.
const neutralPreGate = basename(neutralPre).replace(/\.json$/, '')

const failures = []
const fail = (message) => failures.push(message)
const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const fixed = (value, digits = 2) =>
  num(value) === null ? 'n/a' : num(value).toFixed(digits)
const pad = (value, width) => String(value).padEnd(width)

/** The engine's uniform values for one combination (document texels). The
 *  reach is the D-06 4..16 ramp — the engine's own bind expression, mirrored
 *  exactly (falloff 0 keeps a 4-texel floor, falloff 100 caps at 16). */
const radiusOf = (blur) => (blur / 100) * RADIUS_MAX
const reachOf = (falloff) => REACH_MIN + (REACH_MAX - REACH_MIN) * (falloff / 100)

const combinationName = (blur, falloff) => `${prefix}-b${blur}-f${falloff}`
const comparisonName = (blur, falloff) => `${prefix}-c${blur}-${falloff}`
const capturePath = (gate) => join(CAPTURE_DIR, `${gate}.json`)

/** Spawn run.mjs for one cell and read its JSON back. */
const renderGate = (gate, extraArgs, label) => {
  const run = spawnSync(
    process.execPath,
    [RUN, '--gate', gate, '--scenario', 'edge-blur', '--size', String(sheet), ...extraArgs],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  if (run.status !== 0) {
    fail(
      `${label} (${gate}): run.mjs exited ${run.status}` +
        `${run.stderr ? ` (${run.stderr.trim().split('\n').at(-1)})` : ''}`,
    )
    return null
  }
  const path = capturePath(gate)
  if (!existsSync(path)) {
    fail(`${label} (${gate}): run.mjs wrote no capture at ${path}`)
    return null
  }
  let report
  try {
    report = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    fail(`${label} (${gate}): ${path} is not valid JSON: ${error.message}`)
    return null
  }
  return report
}

/** The scene's own capture integrity, required before any bar reads it. */
const validateCell = (report, gate, label, expectedBlur, expectedFalloff) => {
  if (report.scenario !== 'edge-blur') {
    fail(`${label} (${gate}): scenario echo ${JSON.stringify(report.scenario)} != 'edge-blur'`)
  }
  if (report.layerAllocated !== true) {
    fail(
      `${label} (${gate}): layerAllocated ${JSON.stringify(report.layerAllocated)} is not true — ` +
        'the scene is open at Edge 60, so every capture is a layer-path capture',
    )
  }
  if (report.mergeDraws !== 1) {
    fail(
      `${label} (${gate}): mergeDraws ${JSON.stringify(report.mergeDraws)} is not 1 — ` +
        'the one band stroke must merge exactly once',
    )
  }
  if (num(report.edgeBlur) !== expectedBlur) {
    fail(
      `${label} (${gate}): edgeBlur echo ${JSON.stringify(report.edgeBlur)} != ${expectedBlur}`,
    )
  }
  if (num(report.edgeBlurFalloff) !== expectedFalloff) {
    fail(
      `${label} (${gate}): edgeBlurFalloff echo ${JSON.stringify(report.edgeBlurFalloff)} != ` +
        `${expectedFalloff}`,
    )
  }
  for (const field of ['absorbanceMass', 'footprintArea', 'spillBeyondRaw']) {
    if (num(report[field]) === null) {
      fail(`${label} (${gate}): ${field} ${JSON.stringify(report[field])} is not a finite reading`)
    }
  }
  const offsets = report.inwardProfileOffsets
  const profile = report.inwardProfile
  if (!Array.isArray(offsets) || !Array.isArray(profile) || offsets.length !== profile.length) {
    fail(`${label} (${gate}): inwardProfile/inwardProfileOffsets is not a paired array`)
    return null
  }
  const bad = profile.findIndex((value) => num(value) === null)
  if (bad >= 0) {
    fail(`${label} (${gate}): inwardProfile[${bad}] ${JSON.stringify(profile[bad])} is not finite`)
    return null
  }
  if (!Number.isInteger(report.coreRegionCount) || report.coreRegionCount < 0) {
    fail(
      `${label} (${gate}): coreRegionCount ${JSON.stringify(report.coreRegionCount)} is not a ` +
        'texel count',
    )
    return null
  }
  // M-02 (artist-approved 2026-11-28): the FILM digest is the bar's surface and
  // the display bytes are the 1-LSB reading's material — both must be present
  // exactly when R is non-empty, and the film read must cover every R texel.
  // M-02a (2026-11-29): the display reading is placed on R ERODED by one
  // texel, so the eroded count (and, when non-zero, its own byte stream) must
  // be coherent with R on EVERY capture — the driver pairs those streams.
  if (report.coreRegionCount > 0) {
    if (typeof report.coreFilmDigest !== 'string' || !/^[0-9a-f]{8}$/.test(report.coreFilmDigest)) {
      fail(
        `${label} (${gate}): coreFilmDigest ${JSON.stringify(report.coreFilmDigest)} is not an ` +
          `8-digit digest at the non-empty core region (${report.coreRegionCount} texels)`,
      )
    }
    if (typeof report.coreDisplayBytesB64 !== 'string' || report.coreDisplayBytesB64.length === 0) {
      fail(`${label} (${gate}): coreDisplayBytesB64 is absent at the non-empty core region`)
    }
    if (report.coreFilmCount !== report.coreRegionCount) {
      fail(
        `${label} (${gate}): coreFilmCount ${JSON.stringify(report.coreFilmCount)} != ` +
          `coreRegionCount ${report.coreRegionCount} — the film digest must see every R texel`,
      )
    }
    if (
      !Number.isInteger(report.coreErodedRegionCount) ||
      report.coreErodedRegionCount < 0 ||
      report.coreErodedRegionCount > report.coreRegionCount
    ) {
      fail(
        `${label} (${gate}): coreErodedRegionCount ${JSON.stringify(report.coreErodedRegionCount)} ` +
          `is not a texel count within [0, ${report.coreRegionCount}] — the M-02a display region ` +
          'must be a subset of R',
      )
    } else if (report.coreErodedRegionCount > 0) {
      if (
        typeof report.coreErodedDisplayBytesB64 !== 'string' ||
        report.coreErodedDisplayBytesB64.length === 0
      ) {
        fail(
          `${label} (${gate}): coreErodedDisplayBytesB64 is absent at the non-empty eroded ` +
            `region (${report.coreErodedRegionCount} texels) — the M-02a reading has no material`,
        )
      }
    } else if (report.coreErodedDisplayBytesB64 !== null) {
      fail(
        `${label} (${gate}): coreErodedDisplayBytesB64 is present although the eroded region is ` +
          'empty — the n/a reading must carry no bytes',
      )
    }
  } else {
    for (const field of ['coreRegionDigest', 'coreFilmDigest', 'coreDisplayBytesB64']) {
      if (report[field] !== null) {
        fail(`${label} (${gate}): ${field} is present although the core region is empty`)
      }
    }
    if (report.coreErodedRegionCount !== 0) {
      fail(
        `${label} (${gate}): coreErodedRegionCount ` +
          `${JSON.stringify(report.coreErodedRegionCount)} is not 0 although R is empty — an ` +
          'eroded region cannot exceed its own region',
      )
    }
    if (report.coreErodedDisplayBytesB64 !== null) {
      fail(
        `${label} (${gate}): coreErodedDisplayBytesB64 is present although R is empty`,
      )
    }
  }
  return {
    gate,
    blur: expectedBlur,
    falloff: expectedFalloff,
    report,
    byOffset: new Map(offsets.map((offset, index) => [offset, profile[index]])),
  }
}

/** The 0.05 -> 0.95 crossing width of the inward darkening ramp, in texels.
 *  The peak is the capture's own inward maximum (the plateau is untouched at
 *  R, so the normaliser is common to the pair). Linear interpolation between
 *  neighbouring offsets keeps the reading sub-texel. `null` when the ramp
 *  never crosses — a named FAIL at the call site, never a silent skip. */
const crossingWidth = (cell) => {
  let peak = 0
  for (const [offset, value] of cell.byOffset) {
    if (offset > 0 && value > peak) peak = value
  }
  if (!(peak > 0)) return null
  const cross = (threshold) => {
    let prevOffset = null
    let prevValue = null
    for (const [offset, value] of cell.byOffset) {
      if (prevOffset !== null) {
        if (prevValue < threshold && value >= threshold) {
          const t = (threshold - prevValue) / (value - prevValue)
          return prevOffset + t * (offset - prevOffset)
        }
      }
      prevOffset = offset
      prevValue = value
    }
    return null
  }
  const lo = cross(CROSSING_LO * peak)
  const hi = cross(CROSSING_HI * peak)
  if (lo === null || hi === null) return null
  // The crossing spans from the outward spill (or the raw edge) inward; the
  // width is the hi crossing minus the lo crossing, both found on the same
  // ascending scan.
  return hi - lo
}

/** Bar (c), M-01: the FOOT — the absolute 0.05-darkness crossing of the
 *  inward profile, returned as the signed offset where the ascending scan
 *  first reaches FOOT_DARKNESS (1/255 units). `null` when the profile never
 *  reaches it — a named FAIL at the call site. */
const footCrossing = (cell) => {
  let prevOffset = null
  let prevValue = null
  for (const [offset, value] of cell.byOffset) {
    if (prevOffset !== null && prevValue < FOOT_DARKNESS && value >= FOOT_DARKNESS) {
      const t = (FOOT_DARKNESS - prevValue) / (value - prevValue)
      return prevOffset + t * (offset - prevOffset)
    }
    prevOffset = offset
    prevValue = value
  }
  return null
}

/** Bar (c): the foot as an OUTWARD distance from the raw edge row (positive =
 *  further out; larger = softer). The blur widens the foot outward, so the
 *  bar reads monotone growth. */
const footDepth = (cell) => {
  const crossing = footCrossing(cell)
  return crossing === null ? null : -crossing
}

/** Bar (d), M-01: the deep-tail magnitude — Σ over inward offsets d >=
 *  DEEP_TAIL_START of |inwardProfile(blur) − inwardProfile(blur 0)|. */
const deepTail = (cell, base) => {
  let sum = 0
  for (const [offset, value] of cell.byOffset) {
    if (offset < DEEP_TAIL_START) continue
    const baseValue = base.byOffset.get(offset)
    if (num(baseValue) === null) continue
    sum += Math.abs(value - baseValue)
  }
  return sum
}

/** Bar (d) READING: the deepest positive offset deviating by at least one
 *  display byte from the blur-0 comparison profile. `null` when no inward
 *  offset deviates. */
const reachDepth = (cell, base) => {
  let depth = null
  for (const [offset, value] of cell.byOffset) {
    if (offset <= 0) continue
    const baseValue = base.byOffset.get(offset)
    if (num(baseValue) === null) continue
    if (Math.abs(value - baseValue) >= DEPTH_MIN_BYTE) depth = offset
  }
  return depth
}

// --- render the sweep -------------------------------------------------------

console.log('=== edge-blur nine-bar sweep (r9p family + D-06 thin cells) ===')
console.log(`prefix   : ${prefix}`)
console.log(`blurs    : ${blurs.join(', ')}   falloffs: ${falloffs.join(', ')}`)
console.log(`sheet    : ${sheet} px      captures: ${CAPTURE_DIR}/${prefix}-b{blur}-f{falloff}.json`)
console.log(`neutral  : ${neutralPre}`)
console.log('')

const combinations = new Map()
for (const falloff of falloffs) {
  for (const blur of blurs) {
    const radius = radiusOf(blur)
    const reach = reachOf(falloff)
    // The region-only spec rides BOTH captures, so the two sides digest an
    // identical texel set. `--core-margin 0` is the M-01 EXACT zero, stated
    // explicitly so the operand path itself is exercised by every cell.
    const spec = [
      '--core-radius', String(radius),
      '--core-reach', String(reach),
      '--core-margin', '0',
    ]
    const gate = combinationName(blur, falloff)
    const report = renderGate(
      gate,
      ['--blur', String(blur), '--blur-falloff', String(falloff), ...spec],
      'combination',
    )
    const cell =
      report === null ? null : validateCell(report, gate, 'combination', blur, falloff)
    if (cell !== null) {
      combinations.set(`${blur}-${falloff}`, cell)
      console.log(
        `${pad(gate, 28)} r ${pad(fixed(radius), 5)} reach ${pad(fixed(reach), 5)} ` +
          `mass ${pad(report.absorbanceMass, 13)} foot ${pad(report.footprintArea, 8)} ` +
          `spill ${pad(fixed(report.spillBeyondRaw), 8)} ` +
          `R ${pad(report.coreRegionCount, 7)} ${report.coreRegionDigest ?? 'n/a'}`,
      )
    }
    // The blur-0 comparison capture is rendered with the COMBINATION's radius
    // and reach, so its core digest is taken over the combination's R. Its
    // bytes are identical at every falloff (uBlurOn is 0 at blur 0) — only
    // the region-selected digest differs, and only through R.
    const compareGate = comparisonName(blur, falloff)
    const baseReport = renderGate(
      compareGate,
      ['--blur', '0', '--blur-falloff', String(falloff), ...spec],
      'comparison',
    )
    if (baseReport !== null) validateCell(baseReport, compareGate, 'comparison', 0, falloff)
  }
}
console.log('')

// --- bar (a): neutral ------------------------------------------------------
//
// Two captures: the post-change `edge-layer --edge 60` pair against the
// frozen STEP 0 reference, and the `--edge 0` structural capture. The field
// criterion is parsed from compare's output — 0 differing, 0 missing — and
// the ONE pre-existing edge-layer scene invariant is required VERBATIM on the
// pair (both sides carry it; it predates this quick task). A missing count
// line is a named FAIL, never a pass.

let barA = true
const compareRun = (args) => {
  const run = spawnSync(process.execPath, [COMPARE, ...args], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
  return { status: run.status, output: `${run.stdout}${run.stderr}` }
}
{
  const neutralGate = `${prefix}-neutral`
  const neutral = spawnSync(
    process.execPath,
    [RUN, '--gate', neutralGate, '--scenario', 'edge-layer', '--edge', '60'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  if (neutral.status !== 0) {
    barA = false
    fail(`bar (a): the neutral edge-layer render exited ${neutral.status}`)
  } else if (!existsSync(neutralPre)) {
    barA = false
    fail(`bar (a): the pre-change reference is missing at ${neutralPre}`)
  } else {
    const result = compareRun([neutralGate, '--other', neutralPreGate])
    const counts = /(\d+) differing field\(s\), (\d+) missing field\(s\)/.exec(result.output)
    const invariants = /(\d+) scenario invariant\(s\) failed/.exec(result.output)
    if (counts === null) {
      barA = false
      fail('bar (a): compare printed no field counts — the pair was never compared')
    } else {
      const differing = Number(counts[1])
      const missing = Number(counts[2])
      const invariantCount = invariants === null ? null : Number(invariants[1])
      if (differing !== 0 || missing !== 0) {
        barA = false
        fail(
          `bar (a): the neutral pair differs — ${differing} differing field(s), ` +
            `${missing} missing field(s) vs ${neutralPre}`,
        )
      }
      // The edge-layer scene's unreadable mid stations predate this task and
      // are identical on both sides. Accept exactly that one phrase; any
      // other invariant (or an unparseable count) is a bar failure.
      if (invariantCount !== 0) {
        // The marker's compare line reads `INVARIANT capture reports <fields>
        // as absent at amount 60 — <phrase>`, so the phrase (not a prefix of
        // the whole line) is what identifies it; the count pins it to ONE.
        const known =
          invariantCount === 1 && result.output.includes(PRE_EXISTING_INVARIANT)
        if (!known) {
          barA = false
          fail(
            `bar (a): the neutral pair reports ${invariantCount ?? '?'} scenario invariant(s) ` +
              'and not the single pre-existing edge-layer marker',
          )
        }
      }
      console.log(
        `bar (a) neutral      : ${barA ? 'PASS' : 'FAIL'} — ${differing} differing, ${missing} missing ` +
          `vs ${neutralPre} (pre-existing edge-layer invariant: ${invariantCount ?? 'none'})`,
      )
    }
  }
}
{
  const structuralGate = `${prefix}-structural`
  const structural = spawnSync(
    process.execPath,
    [RUN, '--gate', structuralGate, '--scenario', 'edge-layer', '--edge', '0'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  if (structural.status !== 0) {
    barA = false
    fail(`bar (a): the --edge 0 structural render exited ${structural.status}`)
  } else {
    const result = compareRun([structuralGate, '--edge-structural'])
    if (result.status !== 0) {
      barA = false
      fail('bar (a): the --edge 0 capture fails --edge-structural (a layer opened at the zero pair)')
    } else {
      console.log(
        'bar (a) structural   : PASS — edge-layer --edge 0 allocates no layer and merges 0 times',
      )
    }
  }
}

// --- bar (b): knob echo ----------------------------------------------------

let barB = true
for (const [key, cell] of combinations) {
  if (num(cell.report.edgeBlur) !== cell.blur || num(cell.report.edgeBlurFalloff) !== cell.falloff) {
    barB = false
    fail(`${key}: the capture does not echo its two operands`)
  }
  // quick 261129-fxe: the family never passes --band, so the additive
  // contract keeps `edgeBlurBand` off these captures entirely.
  if ('edgeBlurBand' in cell.report) {
    barB = false
    fail(`${key}: an absent --band wrote an edgeBlurBand key`)
  }
}
{
  // An ABSENT operand writes NO key (the additive-operand contract). The
  // scene then runs its defaults (blur 0, falloff 50) in the engine, but the
  // report must stay silent about both.
  const absentGate = `${prefix}-absent`
  const absent = spawnSync(
    process.execPath,
    [RUN, '--gate', absentGate, '--scenario', 'edge-blur', '--size', String(sheet)],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  if (absent.status !== 0) {
    barB = false
    fail(`bar (b): the absent-operand render exited ${absent.status}`)
  } else {
    let report = null
    try {
      report = JSON.parse(readFileSync(capturePath(absentGate), 'utf8'))
    } catch (error) {
      barB = false
      fail(`bar (b): the absent-operand capture is unreadable (${error.message})`)
    }
    if (report !== null) {
      if ('edgeBlur' in report || 'edgeBlurFalloff' in report || 'edgeBlurBand' in report) {
        barB = false
        fail('bar (b): an absent operand wrote a key — the additive-operand contract is broken')
      }
      if (report.scenario !== 'edge-blur' || report.layerAllocated !== true) {
        barB = false
        fail('bar (b): the absent-operand capture is not an opened edge-blur layer capture')
      }
    }
  }
}
if (barB) {
  console.log(
    `bar (b) knob echo    : PASS — ${combinations.size} combination captures carry their ` +
      'operands; the absent-operand capture writes no key',
  )
}

// --- bars (c)-(g) read the rendered family ---------------------------------

const sortedBlurs = [...blurs].sort((a, b) => a - b)
const sortedFalloffs = [...falloffs].sort((a, b) => a - b)
const cellAt = (blur, falloff) => combinations.get(`${blur}-${falloff}`)

// (c) EDGE SOFTENING (M-01): the 0.05-darkness FOOT is non-decreasing from
// blur 25 through 100 and >= 2 texels beyond the blur-0 foot at blur 40 and
// above; spillBeyondRaw is strictly positive at every blur > 0 and
// non-decreasing across the amount sweep. The 0.05->0.95 peak-share interval
// is a READING.
let barC = true
const footLines = []
const intervalLines = []
for (const falloff of sortedFalloffs) {
  const feet = []
  const intervals = []
  for (const blur of sortedBlurs) {
    const cell = cellAt(blur, falloff)
    if (cell === undefined) continue
    const depth = footDepth(cell)
    if (depth === null) {
      barC = false
      fail(
        `bar (c): blur ${blur} falloff ${falloff} never reaches 0.05 darkness — ` +
          'the foot cannot be measured',
      )
    } else {
      feet.push({ blur, depth })
    }
    const width = crossingWidth(cell)
    if (width === null) {
      barC = false
      fail(`bar (c): blur ${blur} falloff ${falloff} has no 0.05->0.95 reading to record`)
    } else {
      intervals.push({ blur, width })
    }
  }
  feet.sort((a, b) => a.blur - b.blur)
  intervals.sort((a, b) => a.blur - b.blur)
  for (let i = 1; i < feet.length; i += 1) {
    if (feet[i].blur < FOOT_MONOTONE_BLUR) continue
    if (feet[i].depth < feet[i - 1].depth) {
      barC = false
      fail(
        `bar (c): the 0.05-darkness foot retreated from blur ${feet[i - 1].blur} ` +
          `(${fixed(feet[i - 1].depth)} px outward) to blur ${feet[i].blur} ` +
          `(${fixed(feet[i].depth)} px) at falloff ${falloff} — the foot must be ` +
          'non-decreasing from blur 25 through 100',
      )
    }
  }
  const base = feet.find((entry) => entry.blur === 0)
  if (base === undefined) {
    barC = false
    fail(
      `bar (c): the amount sweep at falloff ${falloff} has no blur-0 cell — the foot gain ` +
        'has no anchor and the bar would pass vacuously',
    )
  } else {
    for (const entry of feet) {
      if (entry.blur < FOOT_GAIN_BLUR) continue
      if (entry.depth < base.depth + FOOT_MIN_GAIN) {
        barC = false
        fail(
          `bar (c): blur ${entry.blur} at falloff ${falloff} puts the 0.05-darkness foot ` +
            `only ${fixed(entry.depth - base.depth)} px beyond the blur-0 foot ` +
            `(${fixed(base.depth)} px outward); the bar needs ${FOOT_MIN_GAIN}`,
        )
      }
    }
  }
  footLines.push(
    `f${falloff}: ${feet.map((entry) => `b${entry.blur} ${fixed(entry.depth)}`).join(' ')}`,
  )
  intervalLines.push(
    `f${falloff}: ${intervals.map((entry) => `b${entry.blur} ${fixed(entry.width, 1)}`).join(' ')}`,
  )
}
// spillBeyondRaw: strictly positive for every blur > 0, non-decreasing along
// each falloff's amount sweep.
{
  for (const falloff of sortedFalloffs) {
    let previous = null
    for (const blur of sortedBlurs) {
      const cell = cellAt(blur, falloff)
      if (cell === undefined || blur === 0) continue
      const spill = cell.report.spillBeyondRaw
      if (!(spill > 0)) {
        barC = false
        fail(`bar (c): blur ${blur} falloff ${falloff} spills ${spill} outside the raw footprint`)
      }
      if (previous !== null && spill < previous.spill) {
        barC = false
        fail(
          `bar (c): the spill shrank from blur ${previous.blur} (${previous.spill}) to ` +
            `blur ${blur} (${spill}) at falloff ${falloff} — the spill must be ` +
            'non-decreasing across the amount sweep',
        )
      }
      previous = { blur, spill }
    }
  }
}
if (barC) {
  console.log('bar (c) edge soften  : PASS — 0.05-darkness foot (px outward from the raw edge row)')
  for (const line of footLines) console.log(`  ${line}`)
  console.log('  READING 0.05->0.95 peak-share interval (texels; never a bar):')
  for (const line of intervalLines) console.log(`  ${line}`)
  console.log('  spillBeyondRaw strictly positive at every blur > 0 and non-decreasing')
}

// (d) REACH DEPTH (M-01): at blur 40 the deep-tail magnitude (Σ over inward
// offsets >= 30 of |profile(blur) − profile(blur 0)|) is non-decreasing at
// every step of the falloff sweep and strictly increasing falloff 0 -> 100.
// The >= 1-byte crossing depth is a READING.
let barD = true
{
  const tails = []
  const depths = []
  for (const falloff of sortedFalloffs) {
    const cell = cellAt(40, falloff)
    if (cell === undefined) {
      barD = false
      fail(`bar (d): the blur 40 / falloff ${falloff} combination is not in the sweep`)
      continue
    }
    const baseGate = comparisonName(40, falloff)
    const baseCell = validateCell(
      JSON.parse(readFileSync(capturePath(baseGate), 'utf8')),
      baseGate,
      'comparison',
      0,
      falloff,
    )
    if (baseCell === null) {
      barD = false
      continue
    }
    tails.push({ falloff, tail: deepTail(cell, baseCell) })
    depths.push({ falloff, depth: reachDepth(cell, baseCell) })
  }
  tails.sort((a, b) => a.falloff - b.falloff)
  depths.sort((a, b) => a.falloff - b.falloff)
  for (let i = 1; i < tails.length; i += 1) {
    if (tails[i].tail < tails[i - 1].tail) {
      barD = false
      fail(
        `bar (d): the deep tail fell from falloff ${tails[i - 1].falloff} ` +
          `(${fixed(tails[i - 1].tail, 2)}) to falloff ${tails[i].falloff} ` +
          `(${fixed(tails[i].tail, 2)}) — the tail must be non-decreasing across the falloff sweep`,
      )
    }
  }
  if (tails.length > 0) {
    const first = tails[0]
    const last = tails[tails.length - 1]
    if (!(last.tail > first.tail)) {
      barD = false
      fail(
        `bar (d): the deep tail does not grow from falloff ${first.falloff} ` +
          `(${fixed(first.tail, 2)}) to falloff ${last.falloff} (${fixed(last.tail, 2)}) — ` +
          'falloff is DEPTH into the mark, not another strength',
      )
    }
  }
  if (barD) {
    console.log(
      `bar (d) reach depth  : PASS — blur 40 deep tail (Σ |Δ| over d ≥ ${DEEP_TAIL_START}) ` +
        `${tails.map((entry) => `f${entry.falloff} ${fixed(entry.tail, 2)}`).join(' < ')}`,
    )
    console.log(
      `  READING >= 1-byte crossing depth (texels; never a bar): ${depths
        .map((entry) => `f${entry.falloff} ${entry.depth === null ? 'none' : `${entry.depth}`}`)
        .join(' / ')}`,
    )
  }
}

// (e) mass: within 5 % of the blur-0 comparison capture at every combination.
let barE = true
let worstMass = 0
{
  for (const [key, cell] of combinations) {
    const baseGate = comparisonName(cell.blur, cell.falloff)
    const basePath = capturePath(baseGate)
    if (!existsSync(basePath)) {
      barE = false
      fail(`bar (e): ${key} has no blur-0 comparison capture at ${basePath}`)
      continue
    }
    const base = JSON.parse(readFileSync(basePath, 'utf8'))
    const baseMass = num(base.absorbanceMass)
    if (baseMass === null || baseMass <= 0) {
      barE = false
      fail(`bar (e): ${baseGate} reports absorbanceMass ${JSON.stringify(base.absorbanceMass)}`)
      continue
    }
    const delta = Math.abs(cell.report.absorbanceMass - baseMass) / baseMass
    worstMass = Math.max(worstMass, delta)
    if (delta > MASS_TOL) {
      barE = false
      fail(
        `bar (e): ${key} moves the committed mass by ${(delta * 100).toFixed(2)} % ` +
          `(${cell.report.absorbanceMass} vs ${baseMass}) — a blur redistributes, it never erodes ` +
          `(tolerance ${MASS_TOL * 100} %)`,
      )
    }
  }
  if (barE) {
    console.log(
      `bar (e) mass         : PASS — worst |delta mass| ${(worstMass * 100).toFixed(2)} % ` +
        `across ${combinations.size} combinations (tolerance ${MASS_TOL * 100} %)`,
    )
  }
}

// (f) footprint: non-decreasing per falloff, outward zero within radius + 2.
let barF = true
{
  for (const falloff of sortedFalloffs) {
    let previous = null
    for (const blur of sortedBlurs) {
      const cell = cellAt(blur, falloff)
      if (cell === undefined) continue
      const area = cell.report.footprintArea
      if (previous !== null && !(area >= previous.area)) {
        barF = false
        fail(
          `bar (f): the footprint shrank from blur ${previous.blur} (${previous.area} texels) ` +
            `to blur ${blur} (${area} texels) at falloff ${falloff} — a blur may only spread it`,
        )
      }
      previous = { blur, area }
      // The outward drift is capped at radius + 2 texels: every offset at or
      // beyond that cap must read exactly 0 (the 1/255 mean rounds to 0 at
      // 2 dp; the profile's outward span is 32 >= the 26-texel worst cap).
      const cap = -(radiusOf(blur) + SPILL_CAP_TEXELS)
      for (const [offset, value] of cell.byOffset) {
        if (offset <= cap && value !== 0) {
          barF = false
          fail(
            `bar (f): blur ${blur} falloff ${falloff} spills ${fixed(value, 1)}/255 at offset ` +
              `${offset} — beyond the radius + ${SPILL_CAP_TEXELS} texel cap (${fixed(cap, 1)})`,
          )
        }
      }
    }
  }
  if (barF) {
    console.log(
      'bar (f) footprint    : PASS — footprintArea non-decreasing across the amount sweep; ' +
        `the outward profile is zero past radius + ${SPILL_CAP_TEXELS} texels`,
    )
  }
}

// (g) core identity over the combination's EXACT-zero R (M-01 region, M-02
// identity surface).
//
// M-02 (artist-approved 2026-11-28): the BAR is the committed FILM digest over
// R on the combination capture AND on its blur-0 comparison capture (the same
// R, selected by the region-only spec). The film is the merge's own output —
// the surface the zero-mask law controls — so it must be byte-identical. The
// committed DISPLAY RGBA8 over R is a READING with a HARD 1-LSB ceiling: the
// shipped 5-tap uFilmBlur polish and the emboss gradient read film one texel
// OUTSIDE R, where the gather legitimately differs, so the display may move by
// exactly 1 LSB — never more, and the delta is reported per combination. An
// empty R is n/a — absent, never a pass and never a fail — and the REFERENCE
// combination (blur 100 / falloff 50) must be non-empty, or the bar would pass
// vacuously.
//
// FALLBACK (only when the reference's EXACT-zero R is empty): the family is
// re-rendered with `--core-margin 0.001` and the display bytes are compared
// with the same <= 1 LSB ceiling — the margin region admits m = 2e−3, so the
// film digest is NOT asserted there. The fact is printed and recorded in the
// SUMMARY.

/** The hard display ceiling (M-02, unchanged by M-02a): any texel above
 *  1 LSB is a FAIL. */
const DISPLAY_MAX_LSB = 1

/** The FULL-R display bytes — the M-02a DIAGNOSTIC's material (the boundary
 *  exposure the erosion excludes), never a bar. */
const coreBytesOf = (report) =>
  typeof report.coreDisplayBytesB64 === 'string'
    ? Buffer.from(report.coreDisplayBytesB64, 'base64')
    : null

/** The ERODED-R display bytes — the M-02a reading's material. */
const coreErodedBytesOf = (report) =>
  typeof report.coreErodedDisplayBytesB64 === 'string'
    ? Buffer.from(report.coreErodedDisplayBytesB64, 'base64')
    : null

const coreMaxDelta = (a, b) => {
  if (a === null || b === null || a.length !== b.length) return null
  let max = 0
  for (let i = 0; i < a.length; i += 1) {
    const delta = Math.abs(a[i] - b[i])
    if (delta > max) max = delta
  }
  return max
}

/** Run the core-identity instrument at one margin (0 = exact, the M-01/M-02
 *  primary; > 0 = the fallback region, display-only). At margin 0 the FILM
 *  digest is the bar and the display is a <= 1 LSB hard ceiling; at the
 *  fallback margin only the display ceiling is asserted. */
const coreIdentity = (margin) => {
  const fails = []
  const suffix = margin > 0 ? 'm-' : ''
  const readings = []
  let checked = 0
  let empty = 0
  let reference = null
  for (const blur of sortedBlurs) {
    for (const falloff of sortedFalloffs) {
      const key = `${blur}-${falloff}`
      const radius = radiusOf(blur)
      const reach = reachOf(falloff)
      const regionSpec = ['--core-radius', String(radius), '--core-reach', String(reach)]
      let cellReport = null
      let baseReport = null
      if (margin === 0) {
        const cell = cellAt(blur, falloff)
        cellReport = cell === undefined ? null : cell.report
        const basePath = capturePath(comparisonName(blur, falloff))
        if (existsSync(basePath)) baseReport = JSON.parse(readFileSync(basePath, 'utf8'))
      } else {
        cellReport = renderGate(
          `${prefix}-${suffix}b${blur}-f${falloff}`,
          [
            '--blur', String(blur), '--blur-falloff', String(falloff),
            ...regionSpec, '--core-margin', String(margin),
          ],
          'core combination',
        )
        baseReport = renderGate(
          `${prefix}-${suffix}c${blur}-${falloff}`,
          [
            '--blur', '0', '--blur-falloff', String(falloff),
            ...regionSpec, '--core-margin', String(margin),
          ],
          'core comparison',
        )
      }
      if (cellReport === null || baseReport === null) {
        fails.push(`bar (g): ${key} has no rendered pair for the core check`)
        continue
      }
      const count = cellReport.coreRegionCount
      if (!Number.isInteger(count) || count < 0) {
        fails.push(`bar (g): ${key} reports coreRegionCount ${JSON.stringify(count)}`)
        continue
      }
      const eroded = cellReport.coreErodedRegionCount
      if (!Number.isInteger(eroded) || eroded < 0 || eroded > count) {
        fails.push(
          `bar (g): ${key} reports coreErodedRegionCount ${JSON.stringify(eroded)} outside ` +
            `[0, ${count}] — the M-02a display region must be a subset of R`,
        )
        continue
      }
      if (blur === REFERENCE_BLUR && falloff === REFERENCE_FALLOFF) {
        reference = {
          count,
          eroded,
          film: cellReport.coreFilmDigest,
          display: cellReport.coreRegionDigest,
        }
      }
      if (baseReport.coreRegionCount !== count) {
        fails.push(
          `bar (g): ${key} counts ${count} texels but its comparison capture claims ` +
            `${baseReport.coreRegionCount} — R is a property of the combination and the ` +
            'two sides must agree by construction',
        )
        continue
      }
      if (count === 0) {
        empty += 1
        readings.push({ key, count, eroded: 0, film: null, lsb: null, fullLsb: null })
        continue
      }
      if (baseReport.coreErodedRegionCount !== eroded) {
        fails.push(
          `bar (g): ${key} erodes to ${eroded} texels but its comparison capture claims ` +
            `${JSON.stringify(baseReport.coreErodedRegionCount)} — the eroded region is derived ` +
            'from R alone and the two sides must agree',
        )
        continue
      }
      checked += 1
      // M-02a: the READING lives on the eroded region; the full-R delta is the
      // diagnostic (the boundary exposure the erosion exists to exclude).
      const lsb =
        eroded > 0 ? coreMaxDelta(coreErodedBytesOf(cellReport), coreErodedBytesOf(baseReport)) : null
      const fullLsb = coreMaxDelta(coreBytesOf(cellReport), coreBytesOf(baseReport))
      readings.push({ key, count, eroded, film: cellReport.coreFilmDigest, lsb, fullLsb })
      if (margin === 0) {
        // M-02: THE BAR — the committed film over the FULL R is byte-identical.
        if (
          typeof cellReport.coreFilmDigest !== 'string' ||
          cellReport.coreFilmDigest !== baseReport.coreFilmDigest
        ) {
          fails.push(
            `bar (g): ${key} commits film ${cellReport.coreFilmDigest} over R but the blur-0 ` +
              `comparison commits ${baseReport.coreFilmDigest} — the zero-mask core's FILM must ` +
              'be byte-identical (M-02)',
          )
        }
        if (
          cellReport.coreFilmCount !== count ||
          baseReport.coreFilmCount !== count
        ) {
          fails.push(
            `bar (g): ${key} sees ${cellReport.coreFilmCount}/${baseReport.coreFilmCount} of its ` +
              `${count} R texels in the film read — the bar would be measured on a subset`,
          )
        }
      }
      // M-02a: the DISPLAY reading's hard ceiling, over R ERODED by one texel.
      // An empty eroded region is `n/a` — never a pass, never a fail.
      if (eroded === 0) {
        // n/a: recorded in the readings, never asserted.
      } else if (lsb === null) {
        fails.push(
          `bar (g): ${key} carries no comparable display bytes over the eroded region ` +
            `(${eroded} texels) — the M-02a reading has no material`,
        )
      } else if (lsb > DISPLAY_MAX_LSB) {
        fails.push(
          `bar (g): ${key} moves the committed display by ${lsb} LSB over R eroded by 1 texel` +
            `${margin > 0 ? ' at the fallback margin' : ''} — the ceiling is ` +
            `${DISPLAY_MAX_LSB} LSB and may never widen`,
        )
      }
    }
  }
  if (reference === null) {
    fails.push(
      `bar (g): the reference combination (blur ${REFERENCE_BLUR}, falloff ${REFERENCE_FALLOFF}) ` +
        'is missing — the bar would pass vacuously',
    )
  } else if (reference.count <= 0) {
    fails.push(
      `bar (g): the reference combination reports an EMPTY core region at margin ${margin}`,
    )
  }
  return { fails, checked, empty, reference, readings }
}

let barG = true
let coreFallback = false
{
  let result = coreIdentity(0)
  let label = 'exact-zero R'
  if (result.reference !== null && result.reference.count === 0) {
    // FALLBACK: the exact-zero reference R is empty on the finalized scene, so
    // the 1 - 1e-3 margin region is used and the DISPLAY ceiling is the bar
    // (the margin admits m = 2e−3, so the film digest cannot be asserted
    // there). Recorded in the SUMMARY; never widened beyond 1 LSB.
    coreFallback = true
    console.log(
      'bar (g) core identity: the exact-zero reference R is EMPTY — falling back to the ' +
        '1 - 1e-3 margin region with the display <= 1 LSB ceiling as the bar',
    )
    result = coreIdentity(0.001)
    label = 'FALLBACK margin 1e-3, display <= 1 LSB'
  }
  if (result.fails.length > 0) {
    barG = false
    for (const message of result.fails) fail(message)
  } else {
    const erodedMax = Math.max(
      0,
      ...result.readings.filter((entry) => entry.lsb !== null).map((entry) => entry.lsb),
    )
    const fullMax = Math.max(
      0,
      ...result.readings.filter((entry) => entry.fullLsb !== null).map((entry) => entry.fullLsb),
    )
    const emptyEroded = result.readings.filter(
      (entry) => entry.count > 0 && entry.eroded === 0,
    ).length
    console.log(
      `bar (g) core identity: PASS — M-02 film over the FULL R / M-02a ${label}: ` +
        `${result.checked} non-empty R combination(s): film byte-identical` +
        `${coreFallback ? ' (fallback: display ceiling only)' : ''}, display max ${erodedMax} LSB ` +
        `over R eroded by 1 texel (ceiling ${DISPLAY_MAX_LSB}); ${result.empty} empty R, ` +
        `${emptyEroded} empty eroded region (display n/a); full-R diagnostic max ${fullMax} LSB ` +
        `(never a bar); reference blur ${REFERENCE_BLUR}/falloff ${REFERENCE_FALLOFF}: ` +
        `${result.reference.count} texels (eroded ${result.reference.eroded}) film @ ` +
        `${result.reference.film} display @ ${result.reference.display}`,
    )
    console.log(
      '  core identity readings (film over full R = the bar; display over R eroded by 1 texel = ' +
        'the hard <= 1 LSB reading; full-R = diagnostic):',
    )
    for (const entry of result.readings) {
      if (entry.count === 0) {
        console.log(`  ${pad(entry.key, 10)} R ${pad(0, 7)} eroded ${pad(0, 7)}  n/a`)
      } else if (entry.eroded === 0) {
        console.log(
          `  ${pad(entry.key, 10)} R ${pad(entry.count, 7)} eroded ${pad(0, 7)}  film ` +
            `${entry.film}  display n/a (empty eroded region)`,
        )
      } else {
        console.log(
          `  ${pad(entry.key, 10)} R ${pad(entry.count, 7)} eroded ${pad(entry.eroded, 7)}  ` +
            `film ${entry.film}  display max ${entry.lsb} LSB (full-R diagnostic ${entry.fullLsb})`,
        )
      }
    }
  }
}

// --- bars (h)/(i): the thin-band cells (D-06, quick 261129-fxe) -------------
//
// The live UAT's two defects were measured on a ~40 px stroke. The 48 px band
// is the regression cell for BOTH: (h) at blur 100 / falloff 100 the
// exact-zero core must survive non-empty and byte-identical (the retired
// 40-texel reach saturated the whole brush, and the mean pair dragged the
// core at half weight), and (i) at blur 40 / falloff 0 the contour must
// visibly soften (the retired 0-texel floor covered only the 1-2
// anti-aliased texels).
const THIN_BAND = 48
const thinRegionSpec = (falloff) => [
  '--core-radius', String(RADIUS_MAX),
  '--core-reach', String(reachOf(falloff)),
  '--core-margin', '0',
]
const thinHGate = `${prefix}-thin-h`
const thinHBaseGate = `${prefix}-thin-hc`
const thinH = renderGate(
  thinHGate,
  ['--band', String(THIN_BAND), '--blur', '100', '--blur-falloff', '100', ...thinRegionSpec(100)],
  'thin core combination',
)
const thinHBase = renderGate(
  thinHBaseGate,
  ['--band', String(THIN_BAND), '--blur', '0', '--blur-falloff', '100', ...thinRegionSpec(100)],
  'thin core comparison',
)
const thinIGate = `${prefix}-thin-i`
const thinIBaseGate = `${prefix}-thin-ic`
const thinI = renderGate(
  thinIGate,
  ['--band', String(THIN_BAND), '--blur', '40', '--blur-falloff', '0', ...thinRegionSpec(0)],
  'thin foot combination',
)
const thinIBase = renderGate(
  thinIBaseGate,
  ['--band', String(THIN_BAND), '--blur', '0', '--blur-falloff', '0', ...thinRegionSpec(0)],
  'thin foot comparison',
)

/** Validate one thin capture and prove the operand reached the stroke. */
const thinCell = (report, gate, label, blur, falloff) => {
  const cell = report === null ? null : validateCell(report, gate, label, blur, falloff)
  if (cell === null) return null
  if (num(report.edgeBlurBand) !== THIN_BAND) {
    fail(
      `${label} (${gate}): edgeBlurBand ${JSON.stringify(report.edgeBlurBand)} != ` +
        `${THIN_BAND} — the --band operand did not reach the band stroke`,
    )
    return null
  }
  return cell
}

let barH = true
{
  const cellH = thinCell(thinH, thinHGate, 'thin core combination', 100, 100)
  const baseH = thinCell(thinHBase, thinHBaseGate, 'thin core comparison', 0, 100)
  if (cellH === null || baseH === null) {
    barH = false
    fail('bar (h): the thin-band blur 100 / falloff 100 pair is missing or malformed')
  } else {
    const count = cellH.report.coreRegionCount
    if (!(count > 0)) {
      barH = false
      fail(
        `bar (h): the thin-band exact-zero core R is EMPTY at blur 100 / falloff 100 — ` +
          `the ${THIN_BAND} px band must keep a byte-identical core`,
      )
    } else {
      if (baseH.report.coreRegionCount !== count) {
        barH = false
        fail(
          `bar (h): the combination counts ${count} R texels but its comparison claims ` +
            `${baseH.report.coreRegionCount} — R is a property of the capture pair`,
        )
      }
      if (
        typeof cellH.report.coreFilmDigest !== 'string' ||
        cellH.report.coreFilmDigest !== baseH.report.coreFilmDigest
      ) {
        barH = false
        fail(
          `bar (h): the thin core commits film ${cellH.report.coreFilmDigest} over R but the ` +
            `blur-0 comparison commits ${baseH.report.coreFilmDigest} — the exact-zero core's ` +
            'FILM must be byte-identical',
        )
      }
      // M-02a: the display reading lives on R eroded by one texel (same
      // instrument as bar g); an empty eroded region is n/a, never a fail.
      const eroded = cellH.report.coreErodedRegionCount
      let lsb = null
      let fullLsb = null
      if (baseH.report.coreErodedRegionCount !== eroded) {
        barH = false
        fail(
          `bar (h): the thin pair erodes to ${eroded} / ` +
            `${JSON.stringify(baseH.report.coreErodedRegionCount)} texels — the eroded region ` +
            'is derived from R alone and the two sides must agree',
        )
      } else {
        lsb = eroded > 0 ? coreMaxDelta(coreErodedBytesOf(cellH.report), coreErodedBytesOf(baseH.report)) : null
        fullLsb = coreMaxDelta(coreBytesOf(cellH.report), coreBytesOf(baseH.report))
        if (eroded === 0) {
          // n/a — never a pass, never a fail (M-02a).
        } else if (lsb === null) {
          barH = false
          fail(
            `bar (h): the thin pair carries no comparable display bytes over the eroded region ` +
              `(${eroded} texels)`,
          )
        } else if (lsb > DISPLAY_MAX_LSB) {
          barH = false
          fail(
            `bar (h): the thin core moves the committed display by ${lsb} LSB over R eroded by ` +
              `1 texel — the ceiling is ${DISPLAY_MAX_LSB} LSB and may never widen`,
          )
        }
      }
      if (barH) {
        console.log(
          `bar (h) thin core    : PASS — ${THIN_BAND} px band at blur 100 / falloff 100: ` +
            `R ${count} texels (film read ${cellH.report.coreFilmCount}/${baseH.report.coreFilmCount}), ` +
            `eroded ${eroded}, film @ ${cellH.report.coreFilmDigest} byte-identical, display ` +
            `${eroded === 0 ? 'n/a (empty eroded region)' : `max ${lsb} LSB (full-R diagnostic ${fullLsb})`} ` +
            `(ceiling ${DISPLAY_MAX_LSB})`,
        )
      }
    }
  }
}

let barI = true
{
  const cellI = thinCell(thinI, thinIGate, 'thin foot combination', 40, 0)
  const baseI = thinCell(thinIBase, thinIBaseGate, 'thin foot comparison', 0, 0)
  if (cellI === null || baseI === null) {
    barI = false
    fail('bar (i): the thin-band blur 40 / falloff 0 pair is missing or malformed')
  } else {
    const foot = footDepth(cellI)
    const baseFoot = footDepth(baseI)
    if (foot === null || baseFoot === null) {
      barI = false
      fail(
        'bar (i): the thin-band 0.05-darkness foot cannot be measured ' +
          `(blur 40: ${foot === null ? 'n/a' : `${fixed(foot)} px`}; ` +
          `blur 0: ${baseFoot === null ? 'n/a' : `${fixed(baseFoot)} px`})`,
      )
    } else if (!(foot >= baseFoot + FOOT_MIN_GAIN)) {
      barI = false
      fail(
        'bar (i): blur 40 / falloff 0 moves the thin-band 0.05-darkness foot only ' +
          `${fixed(foot - baseFoot)} px beyond the blur-0 foot (${fixed(baseFoot)} px outward); ` +
          `the 4-texel reach floor must soften the contour by ${FOOT_MIN_GAIN}`,
      )
    } else {
      console.log(
        `bar (i) falloff-0    : PASS — ${THIN_BAND} px band at blur 40 / falloff 0: 0.05-darkness ` +
          `foot ${fixed(foot)} px outward vs blur-0 ${fixed(baseFoot)} px ` +
          `(gain ${fixed(foot - baseFoot)} >= ${FOOT_MIN_GAIN})`,
      )
    }
  }
}

// --- verdict ----------------------------------------------------------------

const barStates = {
  a: barA, b: barB, c: barC, d: barD, e: barE, f: barF, g: barG, h: barH, i: barI,
}
console.log('')
console.log(
  `bars: (a) ${barA ? 'PASS' : 'FAIL'} | (b) ${barB ? 'PASS' : 'FAIL'} | (c) ${barC ? 'PASS' : 'FAIL'} | ` +
    `(d) ${barD ? 'PASS' : 'FAIL'} | (e) ${barE ? 'PASS' : 'FAIL'} | (f) ${barF ? 'PASS' : 'FAIL'} | ` +
    `(g) ${barG ? 'PASS' : 'FAIL'} | (h) ${barH ? 'PASS' : 'FAIL'} | (i) ${barI ? 'PASS' : 'FAIL'}`,
)
const failedBars = Object.entries(barStates).filter(([, pass]) => !pass).map(([name]) => name)
if (failures.length > 0) {
  console.log(
    `FAIL: ${failures.length} check${failures.length === 1 ? '' : 's'} failed ` +
      `(bars: ${failedBars.length === 0 ? 'none' : failedBars.join(', ')})`,
  )
  for (const message of failures) console.log(`  - ${message}`)
  process.exit(1)
}
console.log(
  `PASS: ${combinations.size} combinations rendered, nine bars hold ` +
    `(${THIN_BAND} px thin cells at blur 100/f100 and blur 40/f0 included)`,
)
