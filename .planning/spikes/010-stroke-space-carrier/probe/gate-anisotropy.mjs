#!/usr/bin/env node
// ============================================================
//  SPIKE 010 — the strand-anisotropy gate.
//
//  This gate decides whether a candidate render carries COHERENT STRANDS or
//  isotropic GRAIN. Read this block before changing anything below.
//
//  WHY A SCALAR GATE IS INVALID HERE (009 §18.3)
//  ----------------------------------------------
//  `inkLumaBandStd` measures the amount of band-pass variance in the ink film.
//  It cannot tell you whether that variance is STRUCTURE (strands coherent
//  along the stroke) or GRAIN (isotropic mottle). 009's candidate had a
//  perfectly respectable-looking band std and NO strand structure at all.
//  A future reader who finds this gate inconvenient will be tempted to
//  "simplify" it back into `inkLumaBandStd >= reference`. DO NOT. That
//  regression is exactly what this file exists to prevent.
//
//  THE DECISIVE SIGNAL
//  -------------------
//  `acAcross` is the mean normalized autocorrelation of the ink band field at
//  lags 1..8 ACROSS the stroke. Both references are NEGATIVE there
//  (pink -0.127, blue -0.156) because real bristles alternate crest/valley at
//  a ~4.3 px pitch: at half a period the field anti-correlates. That negative
//  trough is the periodic strand signature.
//    acAcross ~ 0   => isotropic grain. Not strands. However good the stds look.
//    acAcross < 0   => periodic across-stroke structure.
//  `acAlong` (same field, lags 1..8 ALONG the stroke) stays high in a strand
//  field because a strand is constant along its own length.
//
//  So the gate is a SIGN + COHERENCE test on the (acAlong, acAcross) pair,
//  with the std/paper metrics as secondary bounds. The std criteria can pass
//  while the anisotropy criteria fail — that combination is the 009 failure,
//  and it must read FAIL.
//
//  LIKE-FOR-LIKE WIDTH
//  --------------------
//  The band metrics are denominated in PIXELS. reference-pink is a 134 px tall
//  crop of the inked extent. A candidate measured at any other stroke height
//  samples a different relative scale, and its numbers are not comparable.
//  009's full sheet (512x168) is 25 % taller in bbox terms than the reference
//  crop — that mismatch is how a failed gate came to read as a pass. The
//  height criterion below FAILs (never merely warns) on a mismatch.
//
//  NO INVENTED THRESHOLDS
//  -----------------------
//  Every threshold is derived from the two references' own disagreement:
//      spread   = max(|ref - mean|) / |mean|        (relative half-spread)
//      interval = [min(ref) * (1 - spread), max(ref) * (1 + spread)]
//  i.e. "a candidate may deviate from the reference mean no more than the two
//  references deviate from each other". There is no hand-tuned constant that
//  could be nudged to let a weak candidate through. If a metric has no
//  defensible threshold it is reported DIAGNOSTIC, never PASS.
//
//  METRIC SOURCE
//  --------------
//  probe/measure-band.mjs is the single source of truth. This gate SHELLS OUT
//  to it and never re-implements a metric: two copies of a definition is how a
//  gate silently stops being like-for-like.
//
//  Usage:
//    node probe/gate-anisotropy.mjs <candidate.png> [<candidate.png> ...]
//         [--json] [--json-out <path>] [--height-tol <fraction>]
//         [--ref-pink <png>] [--ref-blue <png>]
//
//  Exit codes: 0 = every candidate PASS (or baseline-only run)
//              1 = at least one candidate FAIL
//              2 = usage error, measurement failure, or shifted baseline
// ============================================================

import { spawnSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const SPIKE_ROOT = resolve(HERE, '..')
const MEASURE = join(HERE, 'measure-band.mjs')

const DEFAULT_REF_PINK = join(SPIKE_ROOT, 'reference', 'reference-pink.png')
const DEFAULT_REF_BLUE = join(SPIKE_ROOT, 'reference', 'reference-blue.png')

/**
 * Baseline pins. These are NOT thresholds — they are a drift detector. If the
 * references ever measure differently, the metric definitions or the reference
 * images have moved and NO candidate may be judged. Updating a pin is a
 * deliberate act that invalidates every verdict this gate has ever printed.
 */
const EXPECTED_BASELINE = {
  pink: { paperFrac: 0.08, inkLumaBandStd: 16.55, inkChromaBandStd: 20.96, acAlong: 0.882, acAcross: -0.127, hp3Std: 17.66 },
  blue: { paperFrac: 0.03, inkLumaBandStd: 21.0, inkChromaBandStd: 9.17, acAlong: 0.818, acAcross: -0.156 },
}

const HEIGHT_TOL_DEFAULT = 0.05

/** Why this gate is not a scalar std comparison. Emitted in every verdict. */
const RATIONALE = [
  'A scalar band std cannot distinguish STRUCTURE from GRAIN: it measures how much band-pass variance the ink film has, not whether that variance is coherent.',
  'The decisive signal is the SIGN of acAcross (mean normalized autocorrelation of the ink band field at lags 1..8 across the stroke).',
  'The references read NEGATIVE there (pink -0.127, blue -0.156) because real bristles alternate crest/valley at a ~4.3 px pitch, so at half a period the field anti-correlates. That negative trough is the periodic strand signature.',
  'A candidate whose acAcross sits near zero has isotropic grain, not strands, however good its standard deviations look. The std criteria below can pass while the anisotropy criteria fail; that combination is the 009 failure and must read FAIL.',
  'Do not "simplify" this gate back into a single scalar threshold. That regression is what it exists to prevent.',
]

// ---------------------------------------------------------------- args

const argv = process.argv.slice(2)
const opts = {
  json: false,
  jsonOut: null,
  heightTol: HEIGHT_TOL_DEFAULT,
  refPink: DEFAULT_REF_PINK,
  refBlue: DEFAULT_REF_BLUE,
}
const candidates = []

function usage(code) {
  const out = code === 0 ? console.log : console.error
  out('usage: node probe/gate-anisotropy.mjs <candidate.png> [<candidate.png> ...] [options]')
  out('')
  out('  --json               emit only the machine-readable JSON verdict on stdout')
  out('  --json-out <path>    also write the JSON verdict to <path>')
  out(`  --height-tol <f>     stroke-height tolerance vs reference pink (default ${HEIGHT_TOL_DEFAULT})`)
  out('  --ref-pink <png>     override the pink reference')
  out('  --ref-blue <png>     override the blue reference')
  out('')
  out('With no candidates the gate prints the measured reference baseline and no verdict.')
  out('Exit: 0 all PASS / baseline-only, 1 any FAIL, 2 usage / measurement / shifted baseline.')
  process.exit(code)
}

for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i]
  if (a === '--json') opts.json = true
  else if (a === '--json-out') opts.jsonOut = argv[++i]
  else if (a === '--height-tol') opts.heightTol = Number(argv[++i])
  else if (a === '--ref-pink') opts.refPink = resolve(argv[++i])
  else if (a === '--ref-blue') opts.refBlue = resolve(argv[++i])
  else if (a === '--help' || a === '-h') usage(0)
  else if (a.startsWith('--')) {
    console.error(`unknown flag: ${a}`)
    usage(2)
  } else candidates.push(resolve(a))
}

if (!Number.isFinite(opts.heightTol) || opts.heightTol < 0) {
  console.error(`--height-tol must be a non-negative number, got ${opts.heightTol}`)
  usage(2)
}
for (const f of [opts.refPink, opts.refBlue, ...candidates]) {
  if (!existsSync(f)) {
    console.error(`not found: ${f}`)
    usage(2)
  }
}

// ---------------------------------------------------------------- measure

/** Run the ONE metric definition on every file, in a single invocation. */
function runMeasure(files) {
  const r = spawnSync(process.execPath, [MEASURE, ...files, '--json'], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
  if (r.error) throw new Error(`failed to run ${basename(MEASURE)}: ${r.error.message}`)
  if (r.status !== 0) throw new Error(`${basename(MEASURE)} exited ${r.status}: ${(r.stderr || '').trim()}`)
  let parsed
  try {
    parsed = JSON.parse(r.stdout)
  } catch (e) {
    throw new Error(`${basename(MEASURE)} did not emit JSON: ${e.message}`)
  }
  if (!Array.isArray(parsed)) throw new Error(`${basename(MEASURE)} emitted a non-array JSON payload`)
  return parsed
}

// ---------------------------------------------------------------- helpers

const fmt = (v, d = 3) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '-')
const round = (v, d = 6) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null)

function wh(s) {
  const m = /^(\d+)x(\d+)$/.exec(String(s ?? ''))
  return m ? { w: Number(m[1]), h: Number(m[2]) } : null
}

/**
 * Reference-only threshold derivation. With two references the spread is the
 * relative half-difference |a - b| / (a + b) ... expressed as max deviation
 * from the mean, which is the same thing for n = 2.
 */
function refStats(values) {
  const vs = values.filter((v) => typeof v === 'number' && Number.isFinite(v))
  if (vs.length < 2) return null
  const min = Math.min(...vs)
  const max = Math.max(...vs)
  const mean = vs.reduce((a, b) => a + b, 0) / vs.length
  if (Math.abs(mean) < 1e-12) return null
  const spread = Math.max(...vs.map((v) => Math.abs(v - mean))) / Math.abs(mean)
  return { min, max, mean, spread, n: vs.length }
}

function refDelta(m, key, refs) {
  return ['pink', 'blue'].map((role) => {
    const value = refs[role]?.[key]
    return {
      role,
      value: typeof value === 'number' ? value : null,
      delta: typeof value === 'number' && typeof m[key] === 'number' ? round(m[key] - value) : null,
    }
  })
}

function table(cols, rows) {
  const widths = cols.map((c, i) => Math.max(c.length, ...rows.map((r) => String(r[i]).length)))
  const line = (cells) => cells.map((c, i) => (i === 0 ? String(c).padEnd(widths[i]) : String(c).padStart(widths[i]))).join('  ')
  console.log(line(cols))
  console.log(widths.map((w) => '-'.repeat(w)).join('  '))
  for (const r of rows) console.log(line(r))
}

// ---------------------------------------------------------------- criteria

/** Derived thresholds, computed from the references and printed for audit. */
function deriveThresholds(refs) {
  const pink = refs.pink
  const blue = refs.blue
  const out = {}

  const pinkBox = pink && !pink.error ? wh(pink.bbox) : null
  out.strokeHeight = pinkBox
    ? { ref: pinkBox.h, tol: opts.heightTol, lo: pinkBox.h * (1 - opts.heightTol), hi: pinkBox.h * (1 + opts.heightTol) }
    : null

  // acAcross: work on magnitudes; the criterion is "at least as negative as
  // the weaker reference, less the references' own disagreement".
  const acrossMags = [pink?.acAcross, blue?.acAcross]
  const acrossRefsPeriodic = acrossMags.every((v) => typeof v === 'number' && v < 0)
  const acrossStats = acrossRefsPeriodic ? refStats(acrossMags.map(Math.abs)) : null
  out.acAcross = acrossStats
    ? {
        floorMagnitude: acrossStats.min * (1 - acrossStats.spread),
        weakerRefMagnitude: acrossStats.min,
        spread: acrossStats.spread,
        rule: 'measured <= -floorMagnitude (one-sided: at least as periodic as the weaker reference)',
      }
    : null

  const alongStats = refStats([pink?.acAlong, blue?.acAlong])
  out.acAlong = alongStats
    ? {
        floor: alongStats.min * (1 - alongStats.spread),
        weakerRef: alongStats.min,
        spread: alongStats.spread,
        rule: 'measured >= floor (one-sided: at least as coherent along the stroke as the weaker reference)',
      }
    : null

  for (const key of ['inkLumaBandStd', 'paperFrac']) {
    const st = refStats([pink?.[key], blue?.[key]])
    out[key] = st
      ? {
          lo: st.min * (1 - st.spread),
          hi: st.max * (1 + st.spread),
          min: st.min,
          max: st.max,
          spread: st.spread,
          rule: 'lo <= measured <= hi (interval = reference range widened by the references\' own relative spread)',
        }
      : null
  }
  return out
}

function evaluateCandidate(m, refs, th) {
  const warnings = []
  const criteria = []

  if (!m || m.error) {
    return {
      file: m?.file ?? '(unknown)',
      measurement: m ?? null,
      warnings: [`measurement failed: ${m?.error ?? 'no result'}`],
      criteria: [],
      judged: true,
      verdict: 'FAIL',
      verdictText: `FAIL — the candidate could not be measured (${m?.error ?? 'no result'}). A candidate that cannot be measured is never a PASS.`,
    }
  }

  const box = wh(m.bbox)
  const pinkBox = wh(refs.pink.bbox)

  // ---- 1. stroke height (like-for-like precondition) -------------------
  {
    const refH = th.strokeHeight?.ref
    const measured = box ? box.h : null
    const rel = measured !== null && refH ? Math.abs(measured - refH) / refH : null
    const ok = rel !== null && rel <= opts.heightTol
    if (!ok) {
      const pct = rel === null ? '?' : `${(rel * 100).toFixed(1)}%`
      warnings.push(
        `STROKE HEIGHT MISMATCH: candidate bbox is ${measured ?? '?'} px tall, reference pink is ${refH} px (${pct} off, tolerance ${(opts.heightTol * 100).toFixed(1)}%). ` +
          'The band metrics are denominated in PIXELS, so this measurement is not like-for-like and its numbers are not comparable to the references. ' +
          'Supply a 1:1 crop of the inked extent (the references are crops; a full sheet with a soft falloff inflates the bbox). ' +
          'This is how a previously-failed gate came to read as a pass, so it FAILs rather than warns.',
      )
    }
    criteria.push({
      id: 'strokeHeight',
      label: 'stroke height (like-for-like)',
      kind: 'gate',
      measured,
      unit: 'px',
      refs: [
        { role: 'pink', value: pinkBox?.h ?? null, delta: measured !== null && pinkBox ? measured - pinkBox.h : null },
        { role: 'blue', value: wh(refs.blue.bbox)?.h ?? null, delta: null },
      ],
      threshold: th.strokeHeight ? { lo: round(th.strokeHeight.lo, 2), hi: round(th.strokeHeight.hi, 2) } : null,
      rule: `candidate bbox height within ±${(opts.heightTol * 100).toFixed(1)}% of reference pink`,
      status: ok ? 'PASS' : 'FAIL',
      reason: ok
        ? `bbox height ${measured} px is within ±${(opts.heightTol * 100).toFixed(1)}% of the reference's ${refH} px`
        : `bbox height ${measured ?? '?'} px vs reference ${refH} px — not like-for-like, the px-denominated comparison is invalid`,
    })
  }

  // ---- 2. acAcross — THE decisive criterion ----------------------------
  {
    const measured = m.acAcross
    const t = th.acAcross
    let status = 'FAIL'
    let reason
    if (!t) {
      status = 'DIAGNOSTIC'
      reason = 'a reference acAcross is not negative, so no periodic signature can be derived — the gate cannot judge this metric'
    } else if (typeof measured !== 'number') {
      status = 'FAIL'
      reason = 'acAcross could not be measured — no across-stroke structure to judge'
    } else if (measured >= 0) {
      status = 'FAIL'
      reason = `acAcross ${fmt(measured)} is NOT negative: no crest/valley alternation across the stroke, i.e. isotropic grain rather than strands. This is the 009 failure mode.`
    } else if (measured > -t.floorMagnitude) {
      status = 'FAIL'
      reason = `acAcross ${fmt(measured)} is negative but weaker than the derived floor ${fmt(-t.floorMagnitude)} (weaker reference ${fmt(-t.weakerRefMagnitude)} less the references' own spread ${fmt(t.spread, 4)}) — too close to zero to call periodic strands`
    } else {
      status = 'PASS'
      reason = `acAcross ${fmt(measured)} reaches the floor ${fmt(-t.floorMagnitude)}: periodic across-stroke structure, the strand signature`
    }
    criteria.push({
      id: 'acAcross',
      label: 'acAcross — strand signature',
      kind: 'gate',
      measured,
      refs: refDelta(m, 'acAcross', refs),
      threshold: t ? { lo: null, hi: round(-t.floorMagnitude) } : null,
      rule: t?.rule ?? 'unavailable',
      status,
      reason,
    })
  }

  // ---- 3. acAlong -------------------------------------------------------
  {
    const measured = m.acAlong
    const t = th.acAlong
    let status = 'FAIL'
    let reason
    if (!t) {
      status = 'DIAGNOSTIC'
      reason = 'the references do not yield an acAlong floor — the gate cannot judge this metric'
    } else if (typeof measured !== 'number') {
      status = 'FAIL'
      reason = 'acAlong could not be measured'
    } else if (measured < t.floor) {
      status = 'FAIL'
      reason = `acAlong ${fmt(measured)} is below the derived floor ${fmt(t.floor)} (weaker reference ${fmt(t.weakerRef)} less the references' own spread ${fmt(t.spread, 4)}): the band field is not coherent along the stroke`
    } else {
      status = 'PASS'
      reason = `acAlong ${fmt(measured)} >= floor ${fmt(t.floor)}: the band field is coherent along the stroke`
    }
    criteria.push({
      id: 'acAlong',
      label: 'acAlong — along coherence',
      kind: 'gate',
      measured,
      refs: refDelta(m, 'acAlong', refs),
      threshold: t ? { lo: round(t.floor), hi: null } : null,
      rule: t?.rule ?? 'unavailable',
      status,
      reason,
    })
  }

  // ---- 4/5. two-sided interval metrics ----------------------------------
  for (const [key, label, digits] of [
    ['inkLumaBandStd', 'ink luma band std', 2],
    ['paperFrac', 'paper fraction', 4],
  ]) {
    const measured = m[key]
    const t = th[key]
    let status = 'FAIL'
    let reason
    let caveat = null
    if (!t) {
      status = 'DIAGNOSTIC'
      reason = 'the references do not yield an interval for this metric'
    } else if (typeof measured !== 'number') {
      status = 'FAIL'
      reason = `${key} could not be measured`
    } else {
      const ok = measured >= t.lo && measured <= t.hi
      status = ok ? 'PASS' : 'FAIL'
      reason = ok
        ? `${fmt(measured, digits)} is inside the reference-derived interval [${fmt(t.lo, digits)}, ${fmt(t.hi, digits)}]`
        : `${fmt(measured, digits)} is outside the reference-derived interval [${fmt(t.lo, digits)}, ${fmt(t.hi, digits)}]` +
          (measured < t.lo
            ? key === 'inkLumaBandStd'
              ? ' — less band variance than either reference (a too-smooth film; 009 read 7.20 here)'
              : ' — below both references'
            : key === 'inkLumaBandStd'
              ? ' — more band variance than either reference'
              : ' — above both references')
      if (t.spread > 0.35) {
        caveat = `the two references disagree by ${fmt(t.max / t.min, 2)}x on this metric, so the interval is a coarse sanity bound, not a quality claim`
      }
    }
    criteria.push({
      id: key,
      label,
      kind: 'gate',
      measured,
      refs: refDelta(m, key, refs),
      threshold: t ? { lo: round(t.lo), hi: round(t.hi) } : null,
      rule: t?.rule ?? 'unavailable',
      status,
      reason,
      ...(caveat ? { caveat } : {}),
    })
  }

  // ---- diagnostics (never PASS) -----------------------------------------
  criteria.push({
    id: 'inkChromaBandStd',
    label: 'ink chroma band std',
    kind: 'diagnostic',
    measured: m.inkChromaBandStd,
    refs: refDelta(m, 'inkChromaBandStd', refs),
    threshold: null,
    rule: 'no gate',
    status: 'DIAGNOSTIC',
    reason:
      'DIAGNOSTIC, not PASS: the two references disagree by ~2.3x here (20.96 vs 9.17), so no two-sample threshold is defensible. Reported for context only; it must not be read as a pass.',
  })
  criteria.push({
    id: 'anisoDiff',
    label: 'anisoDiff (acAlong - acAcross)',
    kind: 'diagnostic',
    measured: m.anisoDiff,
    refs: refDelta(m, 'anisoDiff', refs),
    threshold: null,
    rule: 'no gate',
    status: 'DIAGNOSTIC',
    reason: 'DIAGNOSTIC, not PASS: derived from the two gated autocorrelations, so gating it would double-count them.',
  })
  criteria.push({
    id: 'hp3Std',
    label: 'hp3Std (3x3 high-pass)',
    kind: 'diagnostic',
    measured: m.hp3Std,
    refs: refDelta(m, 'hp3Std', refs),
    threshold: null,
    rule: 'no gate',
    status: 'DIAGNOSTIC',
    reason: 'DIAGNOSTIC, not PASS: a 3x3 high-pass sits below the ~4.3 px strand pitch, so it measures fine texture, not strand structure. Continuity with the 009 dossier only.',
  })

  const failed = criteria.filter((c) => c.kind === 'gate' && c.status === 'FAIL')
  const diagnostics = criteria.filter((c) => c.kind === 'diagnostic')
  const verdict = failed.length > 0 ? 'FAIL' : 'PASS'

  let verdictText
  if (failed.length > 0) {
    const names = failed.map((c) => c.id).join(', ')
    const strand = failed.some((c) => c.id === 'acAcross')
    verdictText =
      `FAIL on ${failed.length} criterion/criteria: ${names}. ` +
      (strand
        ? 'The candidate does not carry the periodic across-stroke signature of real bristles: its band variance is grain, not strands. '
        : '') +
      'A scalar band std cannot make this call — see the rationale below. ' +
      'The numeric gate is necessary but not sufficient: the artist\'s visual pick is the acceptance gate.'
    if (!strand) {
      verdictText +=
        ' (acAcross reached its floor here, but another criterion failed, so the verdict stays FAIL — a candidate must clear every criterion.)'
    }
  } else {
    verdictText =
      'PASS on all gated criteria (stroke height, acAcross, acAlong, inkLumaBandStd, paperFrac). ' +
      `${diagnostics.length} metrics are DIAGNOSTIC and are NOT passes. ` +
      'The numeric gate is necessary but not sufficient: the artist\'s visual pick against the reference is the acceptance gate.'
  }

  return { file: m.file, measurement: m, warnings, criteria, judged: true, verdict, verdictText }
}

function checkBaseline(refs) {
  const checks = []
  for (const role of ['pink', 'blue']) {
    const m = refs[role]
    for (const [key, expected] of Object.entries(EXPECTED_BASELINE[role])) {
      const measured = m && !m.error ? m[key] : null
      checks.push({
        role,
        metric: key,
        expected,
        measured,
        ok: measured === expected,
      })
    }
  }
  const bad = checks.filter((c) => !c.ok)
  return {
    ok: bad.length === 0,
    checks,
    reason: bad.length === 0
      ? `all ${checks.length} baseline pins reproduce (pink hp3Std = 17.66 against the 009 dossier's 17.73 cross-check)`
      : `BASELINE SHIFT on ${bad.map((c) => `${c.role}.${c.metric} expected ${c.expected} got ${c.measured}`).join('; ')} — the metric definitions or the reference images have moved. No candidate may be judged until the pins are deliberately re-derived.`,
  }
}

// ---------------------------------------------------------------- run

let measured
try {
  measured = runMeasure([opts.refPink, opts.refBlue, ...candidates])
} catch (error) {
  console.error(`measurement failed: ${error.message}`)
  process.exit(2)
}

const byFile = new Map(measured.map((r) => [resolve(r.file), r]))
const refs = {
  pink: byFile.get(resolve(opts.refPink)),
  blue: byFile.get(resolve(opts.refBlue)),
}

for (const [role, m] of Object.entries(refs)) {
  if (!m) {
    console.error(`reference ${role} produced no measurement`)
    process.exit(2)
  }
  if (m.error) {
    console.error(`reference ${role} failed to measure: ${m.error}`)
    process.exit(2)
  }
}

const baseline = checkBaseline(refs)
const thresholds = deriveThresholds(refs)

const evaluations = candidates.map((f) => {
  const m = byFile.get(resolve(f))
  return evaluateCandidate(m ?? { file: f, error: 'no measurement returned' }, refs, thresholds)
})

// A shifted baseline must never yield a PASS: the whole comparison is void.
if (!baseline.ok) {
  for (const e of evaluations) {
    e.judged = false
    e.verdict = 'INVALID-BASELINE'
    e.verdictText = `Refusing to judge. ${baseline.reason}`
  }
}

const anyFail = evaluations.some((e) => e.verdict === 'FAIL' || e.verdict === 'INVALID-BASELINE')

/** 0 = all PASS / baseline-only, 1 = a candidate FAILs, 2 = nothing may be judged. */
function exitCode(verdict) {
  if (verdict === 'INVALID-BASELINE') return 2
  return verdict === 'FAIL' ? 1 : 0
}
const overall = {
  verdict: !baseline.ok
    ? 'INVALID-BASELINE'
    : evaluations.length === 0
      ? 'BASELINE-ONLY'
      : anyFail
        ? 'FAIL'
        : 'PASS',
  candidates: evaluations.length,
  failed: evaluations.filter((e) => e.verdict !== 'PASS').length,
  reason: !baseline.ok
    ? baseline.reason
    : evaluations.length === 0
      ? 'no candidates supplied — reference baseline and derived thresholds only, no verdict'
      : anyFail
        ? `${evaluations.filter((e) => e.verdict !== 'PASS').length} of ${evaluations.length} candidate(s) FAIL`
        : `all ${evaluations.length} candidate(s) PASS the numeric gate`,
}

const payload = {
  spike: '010-stroke-space-carrier',
  gate: 'anisotropy',
  metricSource: 'probe/measure-band.mjs',
  generatedAt: new Date().toISOString(),
  options: { heightTol: opts.heightTol, refPink: opts.refPink, refBlue: opts.refBlue },
  rationale: RATIONALE,
  baseline,
  references: refs,
  thresholds,
  candidates: evaluations,
  overall,
}

// ---------------------------------------------------------------- output

for (const e of evaluations) for (const w of e.warnings) console.error(`WARNING: ${w}`)

if (opts.jsonOut) {
  writeFileSync(resolve(opts.jsonOut), `${JSON.stringify(payload, null, 2)}\n`)
  console.error(`wrote JSON verdict to ${resolve(opts.jsonOut)}`)
}

if (opts.json) {
  console.log(JSON.stringify(payload, null, 2))
  process.exit(exitCode(overall.verdict))
}

console.log('SPIKE 010 — stroke-space anisotropy gate')
console.log(`metric definition: ${basename(MEASURE)} (this gate shells out to it; it never re-implements a metric)`)
console.log('')

console.log('REFERENCES (measured now, not pinned)')
table(
  ['role', 'file', 'height', 'paperFrac', 'inkLuma', 'inkChroma', 'acAlong', 'acAcross', 'hp3Std'],
  ['pink', 'blue'].map((role) => {
    const r = refs[role]
    return [
      role,
      basename(r.file),
      wh(r.bbox)?.h ?? '-',
      fmt(r.paperFrac, 2),
      fmt(r.inkLumaBandStd, 2),
      fmt(r.inkChromaBandStd, 2),
      fmt(r.acAlong),
      fmt(r.acAcross),
      fmt(r.hp3Std, 2),
    ]
  }),
)
console.log('')
console.log(`BASELINE CHECK  ${baseline.ok ? 'OK' : 'SHIFTED'} — ${baseline.reason}`)
if (!baseline.ok) {
  for (const c of baseline.checks.filter((x) => !x.ok)) {
    console.log(`  pin ${c.role}.${c.metric}: expected ${c.expected}, measured ${c.measured}`)
  }
}
console.log('')

console.log('THRESHOLDS (derived from the references only — no invented constants)')
const tRows = []
if (thresholds.strokeHeight) {
  tRows.push([
    'strokeHeight',
    `pink height ±${(opts.heightTol * 100).toFixed(1)}%`,
    `${fmt(thresholds.strokeHeight.lo, 1)} .. ${fmt(thresholds.strokeHeight.hi, 1)} px (ref ${thresholds.strokeHeight.ref})`,
  ])
}
if (thresholds.acAcross) {
  tRows.push([
    'acAcross',
    '<= -floor',
    `${fmt(-thresholds.acAcross.floorMagnitude)}  (weaker |ref| ${fmt(thresholds.acAcross.weakerRefMagnitude)} x (1 - spread ${fmt(thresholds.acAcross.spread, 4)}))`,
  ])
}
if (thresholds.acAlong) {
  tRows.push([
    'acAlong',
    '>= floor',
    `${fmt(thresholds.acAlong.floor)}  (weaker ref ${fmt(thresholds.acAlong.weakerRef)} x (1 - spread ${fmt(thresholds.acAlong.spread, 4)}))`,
  ])
}
for (const key of ['inkLumaBandStd', 'paperFrac']) {
  if (thresholds[key]) {
    tRows.push([key, 'inside interval', `${fmt(thresholds[key].lo, 4)} .. ${fmt(thresholds[key].hi, 4)}`])
  }
}
table(['metric', 'rule', 'value'], tRows)
console.log('')

if (evaluations.length === 0) {
  console.log('CANDIDATES  none supplied — baseline only, no verdict.')
  console.log('')
}

for (const e of evaluations) {
  const m = e.measurement
  console.log(`CANDIDATE  ${basename(e.file)}  ${m && !m.error ? `(image ${m.image}, bbox ${m.bbox}, core ${m.core})` : '(measurement failed)'}`)
  for (const w of e.warnings) console.log(`  WARNING: ${w}`)
  if (e.judged === false) {
    console.log('  NOTE: the baseline is invalid, so the criterion statuses below are shown for reference only — none of them is a verdict.')
  }
  if (e.criteria.length > 0) {
    table(
      ['criterion', 'kind', 'status', 'measured', 'pink ref', 'blue ref', 'threshold'],
      e.criteria.map((c) => {
        const digits = c.id === 'paperFrac' ? 4 : c.id === 'strokeHeight' ? 0 : 3
        const th = c.threshold
          ? c.threshold.lo !== null && c.threshold.hi !== null
            ? `${fmt(c.threshold.lo, digits)} .. ${fmt(c.threshold.hi, digits)}`
            : c.threshold.lo !== null
              ? `>= ${fmt(c.threshold.lo, digits)}`
              : `<= ${fmt(c.threshold.hi, digits)}`
          : '—'
        return [
          c.id,
          c.kind,
          c.status,
          fmt(c.measured, digits),
          fmt(c.refs.find((r) => r.role === 'pink')?.value, digits),
          fmt(c.refs.find((r) => r.role === 'blue')?.value, digits),
          th,
        ]
      }),
    )
    for (const c of e.criteria) {
      console.log(`  ${c.status.padEnd(10)} ${c.id}: ${c.reason}`)
      if (c.caveat) console.log(`             caveat: ${c.caveat}`)
    }
  }
  console.log(`VERDICT: ${e.verdict} — ${e.verdictText}`)
  console.log('')
}

console.log(`OVERALL: ${overall.verdict} — ${overall.reason}`)
console.log('')
console.log('WHY THIS IS NOT A SCALAR GATE')
for (const line of RATIONALE) console.log(`  - ${line}`)

process.exit(exitCode(overall.verdict))
