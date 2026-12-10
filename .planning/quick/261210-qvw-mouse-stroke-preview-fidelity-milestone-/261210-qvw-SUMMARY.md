---
phase: 261210-qvw
plan: 01
subsystem: ui
tags: [aquarelle, stroke-band, preview, engine-replay, simulated-pressure, display-only, tdd]

# Dependency graph
requires:
  - phase: 261210-ptw
    provides: "pressureSize on paintRadiusDocFor/buildStrokeBand and the revision|width|height|textureId|pressureSize cache stamp (unchanged here)"
  - phase: 62
    provides: "the construction-view pressure band and the pressure-based D-09 gate in VectorPathOverlay (behaviour unchanged, newly pinned with ticks)"
  - phase: 261101-mvg
    provides: "buildStrokeBand / buildStrokeBandCached / the Select resolver band and the shared station core (decimateStations keeps original point refs)"
provides:
  - "replayMousePressure(points, pointTicks, aspect): the engine's simulated-pressure recurrence replayed locally, one { simPressure, speed } step per recorded sample, whole-stroke null on any unusable time base"
  - "the band composition paintRadiusDocFor(tool, brush, engineSize, sim, 0, height) x clamp(1 - speed*speedThin, 0.4, 1) x height for -1-sentinel samples"
  - "caller-surface pins: Select resolver pass-through and the VectorPathOverlay D-09 gate staying pressure-based with recorded ticks"
affects: [stroke-band, preview-stroke-size, studio-wireframe, vector-path-envelope, mouse-pressure-preview]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 7625
  tasks: 2
  commits: 3

plan_head_before: eb6374cada9afafe4abdd7a8bc22c676dd2ea464
plan_head_after: 146c0e25e3467fd9801274d5c2cf9708468acb18

tech-stack:
  added: []          # no new dependency — the recurrence is mirrored from the in-tree engine, no import
  patterns:
    - "Engine law replayed LOCALLY inside a pure view module (no engine/package import, no signal, no persisted field)"
    - "Replay steps mapped onto kept band stations by RECORDED POINT IDENTITY (decimateStations keeps original refs) — no index plumbing into the shared geometry core"
    - "Total, whole-stroke fail-closed validation: any unusable tick/coordinate/aspect returns null and the shipped sentinel law runs"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts

key-decisions:
  - "D-qvw-01: replayMousePressure mirrors Engine.ts:3644-3659 verbatim (sdt = max(delta,1)/60 s, k 0.5, speed EMA 0.6, target clamp(1.05 - 0.1·speed, 0.9, 1), sim EMA rate 6 from 0.45; first step { 0.45, 0 })"
  - "D-qvw-02: time base is the recorded 60 Hz ticks — deltas only, zero delta legitimate (sdt = 1/60); validation is total and whole-stroke (missing/ill-sized/non-finite/negative/non-monotonic ticks, non-finite coords, bad aspect -> null, never throws, never NaN)"
  - "D-qvw-03: only non-real samples (p not finite and >= 0) take the replayed law; real-pressure samples keep the shipped point.p call byte-identically; pressureSize = 0 for sentinel samples (the engine's sizePr = 0 for pressure-less pointers); speed-thin clamp applied only in the replayed branch"
  - "D-qvw-04: live mouse k = 0.5; the bake's scripted k = 0.65 head transient is documented, not mirrored (speed fixed point is k-independent); the D-09 gate stays pressure-based, never tick-based; the three callers already pass full records so only the Picks widened"
  - "D-qvw-05: no cache-stamp change — every record mutation bumps aquarelleStrokesRevision and the restore path carries pointTicks; pinned by a revision-change cache pin"
  - "D-qvw-06: display-only; exactly the four listed files modified; eight focused suites + app typecheck green; artist Studio UAT PENDING, never claimed passed"

requirements-completed: [261210-qvw]

coverage:
  - id: D1
    description: "replayMousePressure reproduces the engine recurrence (fixed points speed 1 / sim 0.95 at v=1 and 0.1 / 1 at v=0.1, first step 0.45/0), returns null for every unusable time base, and the band composes the replayed width with the speed-thin factor (>4x the shipped sentinel minimum on the fast line; exact closed-form settled width on the slow line; rigger thinner than its own sim width)"
    requirement: 261210-qvw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts#261210-qvw — the mouse simulated-pressure replay band (9 pins)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Byte-identity of pen / real-pressure / lift / untimed strokes and the revision-keyed cache re-fit (no stamp edit)"
    requirement: 261210-qvw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts#leaves pen, real-pressure, lift and untimed strokes byte-identical + #never serves a stale width"
        status: pass
    human_judgment: false
  - id: D3
    description: "Caller surfaces: the Select resolver serves the replayed band vertex-for-vertex (>= 2x the no-ticks width); the vector overlay keeps the anchor envelope for an all-sentinel profile even with ticks and the pressure band for a real-pressure profile with ticks"
    requirement: 261210-qvw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts#resolves the replayed mouse-pressure band through the one band law; app/src/components/physic-paint/engine/VectorPathOverlay.test.ts#62-03 ticks pins"
        status: pass
    human_judgment: false
  - id: D4
    description: "Artist Studio UAT: a mouse-drawn stroke of any brush hugs the painted width along the whole stroke (slightly different on fast segments), a pen stroke is unchanged, Eraser and vector strokes are unchanged"
    requirement: 261210-qvw
    verification: []
    human_judgment: true
    rationale: "Visual fidelity of the live preview under the artist's hand is user-side live UAT — vibrancy, fast-segment thinning and the absence of visual regressions cannot be judged by unit pins (the unit law is pinned; the pixels are not)."

# Metrics
duration: 8min
completed: 2026-12-10
status: complete
---

# Quick 261210-qvw: Mouse stroke preview fidelity Summary

**A mouse stroke's Preview/Select and wireframe band now replays the engine's simulated-pressure law from the recorded 60 Hz ticks — the band hugs the painted width instead of the thin sentinel minimum, with every pen/real-pressure/lift/untimed polygon byte-identical to HEAD.**

## Performance

- **Duration:** 8 min (19:31 → 19:39 local, 2026-12-10)
- **Started:** 2026-12-10T18:31:45Z (plan commit) — execution began immediately after
- **Completed:** 2026-12-10T18:39:39Z
- **Tasks:** 2 of 2
- **Files modified:** 4 (test + production pairs; no created files)

## TDD Gates

| Gate | Commit | Evidence | Result |
|------|--------|----------|--------|
| RED | `fca515ac2` `test(261210-qvw-01): add failing pins for the engine mouse-pressure replay band` | `.gsd/tdd-evidence/261210-qvw-01/task1-red-target-record.json` — verdict `RED_EVIDENCE_OK`; target test failed for the intended reason (`replayMousePressure is not exported yet` via the sanctioned dynamic-import precedent; the slow-line pin additionally failed behaviourally at 6.687 px vs 30.393 px) | pass |
| GREEN | `21f190468` `feat(261210-qvw-01): replay the engine mouse-pressure law in the stroke band` | 42/42 band pins green; `pnpm --dir app run typecheck` green | pass |
| REFACTOR | — | none needed: no code-shape change after GREEN; comments/docblocks shipped in GREEN | — |

All pre-existing pins stayed green UNMODIFIED — notably the 261210-ptw mouse identity pins (all -1, no ticks) and the module purity pin.

## Accomplishments

**Task 1 — the law end-to-end (tracer, TDD):**
- `replayMousePressure(points, pointTicks, aspect)` exported from the pure band module, mirroring `Engine.processInput` (Engine.ts:3644-3659) verbatim: `sdt = max(delta, 1)/60` s, k 0.5, `speed += (len/sdt - speed)·(1 - e^(-sdt·0.6))`, `target = clamp(1.05 - 0.1·speed, 0.9, 1)`, `sim += (target - sim)·(1 - e^(-sdt·6))` from 0.45; first step `{ simPressure: 0.45, speed: 0 }`.
- Total validation before arithmetic; any unusable time base/coordinate/aspect returns null for the whole stroke and the shipped sentinel law runs (T-261210-qvw-01 mitigated).
- `buildStrokeBand`/`buildStrokeBandCached` Picks widened with `pointTicks`; sentinel samples compose `paintRadiusDocFor(..., sim, 0, height) × clamp(1 - speed·speedThin, 0.4, 1) × height`; the replay is skipped entirely when every sample has real pressure (T-261210-qvw-03 mitigated).
- No cache-stamp change: pinned that a tick change at a higher revision re-fits the cached polygon (T-261210-qvw-02 mitigated).
- The D-09 comment updated: the construction view keeps the anchor envelope because it is anchor-authoritative (not because the law is forbidden) — behaviour unchanged.

**Task 2 — caller-surface pins (tests only):**
- `aquarelleStrokeSelection.test.ts`: the resolver serves the replayed band vertex-for-vertex (`toEqual buildStrokeBand`), and the ticked band's farthest vertex is >= 2x the tick-less twin's distance from the centerline (measured ~2.95x on the 3-sample fixture).
- `VectorPathOverlay.test.ts`: the D-09 gate is pressure-based, never tick-based — an all-sentinel mouse profile keeps the anchor envelope EVEN with ticks (and the band ring provably differs, so the pin has teeth); a real-pressure profile with ticks still draws the pressure band.

## Task Commits

| Task | Name | Commit(s) |
|------|------|-----------|
| 1 | Replay the engine mouse-pressure law end-to-end | `fca515ac2` (RED) → `21f190468` (GREEN) |
| 2 | Caller-surface pins (Select resolver, vector overlay gate) | `146c0e25e` |

## Verification

- Eight focused suites: **356/356 tests passed** — `aquarelleStrokeBand` (42), `aquarelleStrokeSelection` (130), `VectorPathOverlay` (107), `ScriptStrokeOverlay.visibility` (3), `ScriptStrokeOverlay.lasso` (17), `ScriptStrokeOverlay.altDuplicate` (15), `aquarelleLiftRibbon` (9), `aquarelleFootprint` (33).
- `pnpm --dir app run typecheck`: green.
- Scope: `git status --short` clean after the three commits; the diff touches exactly the four `files_modified` (no engine/package, store, Studio or persisted change; no new signal; no `useState`/`useEffect`).
- Tracer feedback gate: automated `<verify>` re-ran green end-to-end after GREEN; interactive end-of-phase human-verify mode — continued without checkpoint.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan pin (a) tolerance: 1200 samples cannot meet `toBeCloseTo(0.95, 6)`**
- **Found during:** Task 1 (writing the RED pins)
- **Issue:** the plan's fast-line fixture (1200 samples at 1/60 doc heights per tick) leaves a `simPressure` residual of 5.13e-7 against the 5e-7 tolerance of the 6-decimal pin — a plan arithmetic slip.
- **Fix:** the same fixed point pinned on 2400 samples (40 s), residual ~3.2e-12; the law and the assertion values are unchanged.
- **Files modified:** `aquarelleStrokeBand.test.ts`
- **Commit:** `fca515ac2`

**2. [Rule 1 - Bug] Plan pin (c): the band envelope is a TRANSIENT max, not the settled width**
- **Found during:** Task 1 (numeric verification before RED)
- **Issue:** the plan expected the band max at the settled 29.2 px (sim 0.95 at v = 1), but the recurrence overshoots before settling (peak sim ~0.9945 → ~30.26 px), so a settled-value `toBeCloseTo(..., 6)` could never match a real line. The speed-thin term also makes the fast-line width brush-dependent, not a constant factor.
- **Fix:** three pins: (i) a helper-driven expected max over ALL replayed steps on a 64-sample in-sheet fast line (the band is the envelope — exact at 6 decimals); (ii) a closed-form settled pin on a 481-sample slow line (v = 0.1 → sim settles at exactly 1.0 in double precision → the exact engine width 30.393 px); (iii) the shipped sentinel minimum as an exact pin plus the non-vacuous `> 4x` defect check.
- **Files modified:** `aquarelleStrokeBand.test.ts`
- **Commit:** `fca515ac2`

**3. [Rule 1 - Bug] Plan pin (e): the rigger 0.92 factor is not the envelope maximum**
- **Found during:** Task 1 (numeric verification before RED)
- **Issue:** the plan pinned `... × 0.92` (thin factor at settled speed 1), but the transient peak speed — and the max station radius — do not sit at that value.
- **Fix:** helper-driven expected max over 96 samples (the station budget, so no decimation) plus a non-vacuity upper bound (the band stays below the untuned sim width). The 0.92 factor itself remains exercised through the law.
- **Files modified:** `aquarelleStrokeBand.test.ts`
- **Commit:** `fca515ac2`

**4. [Rule 2 - Missing critical functionality] Full-file RED TAP record was rejected by the classifier**
- **Found during:** Task 1 RED evidence recording
- **Issue:** Vitest's array-dump diagnostics broke the TAP parser (`INVALID_RED / invalid_record`).
- **Fix:** the planned target was re-run with `--reporter=tap` and a `-t` filter (clean TAP, target fails for the named reason) → `RED_EVIDENCE_OK`; the un-narrowed full-file run is preserved as supporting evidence in the record's `actual`.
- **Files modified:** none (evidence only, `.gsd/tdd-evidence/` is gitignored)
- **Commit:** —

## Authentication Gates

None.

## Known Stubs

None — every changed surface is wired to the recorded data.

## Threat Flags

None — no new network endpoint, auth path, file access pattern or trust-boundary schema change. The plan's threat register is fully mitigated (T-261210-qvw-01 total validation, T-261210-qvw-02 revision-keyed cache pin, T-261210-qvw-03 sentinel-gated O(n) replay).

## Artist Studio UAT — PENDING (not claimed passed)

The automated contract is green; the live visuals stay user-side. Required rows:

| # | Row | Status |
|---|-----|--------|
| 1 | A mouse-drawn (no pen pressure) stroke of ANY brush hugs the painted width along the stroke — slightly different on fast segments | PENDING |
| 2 | A pen stroke is unchanged | PENDING |
| 3 | Eraser and vector strokes are unchanged | PENDING |

## Decisions Made

All six plan decisions (D-qvw-01..06) were implemented as specified; the three Rule 1 fix-ups above only adapted the pins (never the law). The cache gained no new stamp field (D-qvw-05), and the construction-view gate stayed pressure-based (D-qvw-04) — both positively pinned.

## Next Phase Readiness

The band's mouse-width preview is truthful to the engine law at the unit boundary. Awaiting the artist's Studio UAT before the milestone claims the change shipped.

## Self-Check: PASSED

- All four `files_modified` exist on disk.
- All three commits (`fca515ac2`, `21f190468`, `146c0e25e`) are ancestors of HEAD (`146c0e25e`).
- `commits: 3` measured from the persisted ledger base `eb6374cada9afafe4abdd7a8bc22c676dd2ea464`.
- SUMMARY.md is intentionally left uncommitted: the orchestrator owns the docs commit.

