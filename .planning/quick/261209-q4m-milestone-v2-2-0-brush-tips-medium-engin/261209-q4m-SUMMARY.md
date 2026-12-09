---
phase: 261209-q4m
plan: "01"
subsystem: paint-engine
tags: [solid-bristle, tip-sampler, stable-heading, cursor, engine, preact, tdd, quick]
status: complete

# Dependency graph
requires:
  - phase: 261203-h8x
    provides: the per-stamp analytic tip frame (angle + curvature) inside the stroke-anchored sampler this law now gates by travelled distance
  - phase: 261209-fze
    provides: the shared surface engine (seven bristle responses via isSurfaceBristleResponse) whose uTipStrokeAxis/uTipCurvature uniforms read the fields this law writes
  - phase: 261209-ndg
    provides: the cursor footprint law (aquarelleFootprintFor) and the working-height px scale the ring's heading window now rides
provides:
  - tipHeading.ts — ONE exported pure law (tipHeadingMinTravel, advanceTravelHeading, TIP_HEADING_MIN_PX/FRAC, TIP_CURVATURE_MAX_RADII, TravelHeadingState) re-exported from the package root
  - Engine Stroke state (tipHeading + tipStableCurvature, both stroke literals); trace applies trusted analytic frames bit-identically and holds micro-run headings on the accumulated-net-chord window; eachDab adopts-or-holds under !tipFrameExact
  - advanceCursorHeading in aquarelleFootprint.ts — the ring consumes the SAME package law in document units with the ring's radiusDoc
  - AquarelleCanvasLayer onPointerMove holds/updates the ring heading instead of the raw per-move atan2; resets on pointer enter/leave without a signal bump
  - engineTipHeading.test.ts — the trace-verdict harness (real trace + real eachDab via a stampScripted shim recording applied tip frame AND follow footprint per stamp)
  - The Solid Bristle skill documenting the stable stroke heading law and listing the two new suites in its gate command
affects: [64-medium-engine, v2.2.0]

# Actuals (#2632) — pairs with the plan's estimate (35000 tokens / 3 tasks).
actuals:
  tokens: 13825
  tasks: 3
  commits: 3
  plan_head_before: 51a7d20736fc835cfd37c9a0476fa4d0b6195079
  plan_head_after: 77e72542dd0de0d1a8c4e381343d6913dd703aa2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One law, two consumers: the engine tip frame and the app cursor ring import the SAME package-root heading module — the ring cannot retype the window or drift from the render"
    - "Hold-then-step heading: below the minimum travelled distance the frame holds; the accumulator takes full steps to the net-chord direction, so in-place tremor adds path but never chord"
    - "Trusted identity: a segment at/above the minimum applies today's per-stamp analytic frame (denominator floored, curvature clamped), so fast/accelerated strokes stay bit-identical to HEAD"
    - "Prototype-created engine harness: Object.create(WatercolorEngine.prototype) with a stampScripted shim lets vitest drive the REAL trace/eachDab without WebGL2"

key-files:
  created:
    - packages/efx-watercolor/src/playground/tipHeading.ts
    - packages/efx-watercolor/src/playground/tipHeading.test.ts
    - packages/efx-watercolor/src/playground/engineTipHeading.test.ts
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/index.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - .claude/skills/efx-paint-solid-bristle/SKILL.md

key-decisions:
  - "D-1: minimum travelled distance = max(2 px / docHeight, 0.1 · radiusDoc); for the 120 px Solid Bristle on a 1080 sheet ≈ 14.7 px — the tremor scale, never a clock"
  - "D-2: micro segments feed the accumulator ONCE per trace segment with the segment's net displacement (aspect-corrected), so stamp count never weights the window"
  - "D-3: the analytic curvature denominator is floored at (minTravel/2)^3 and |κ| clamped to 2/radius — inert on trusted segments, bounded on micro ones"
  - "D-4: state lives on the Stroke (both construction sites) and eachDab adopts-or-holds under !tipFrameExact; existing harnesses that seed strokes without the fields keep working (state created on demand, first non-finite heading adopts s.dx/s.dy)"
  - "D-5: the ring steps only on an actual heading change (module variable compare, no signal bump) — the reactivity discipline holds"

metrics:
  duration: ~24m
  completed: 2026-12-09
---

# Quick 261209-q4m — Stable Solid Bristle Tip Heading Summary

Slow draws hold a stable tip frame on ONE exported net-chord heading law shared by the engine tip frame and the hover cursor ring; fast strokes stay bit-identical, and the fan was proven to live in the tip lanes (never the follow footprint).

## Must-haves

| # | Truth | Status |
| --- | --- | --- |
| 1 | Slow jittery draw: adjacent-dab heading steps stay within a fixed bound and \|uTipCurvature\| ≤ 2/radius at every stamp; the same feed at HEAD fans well beyond | VERIFIED in code — `engineTipHeading.test.ts` STABILITY (tipMax ≤ 0.35 rad, every \|κ\| ≤ LIMIT + 1e-9); RED captured at HEAD (0.6496 rad adjacent-step fan) |
| 2 | The fan is proven to live in the TIP LANES, never the follow-rotation footprint; opposite evidence would STOP and re-route | VERIFIED in code — TRACE VERDICT test records both channels: HEAD tip fan 0.6496 rad while the footprint stayed steady < 0.25 rad. Verdict: tip lanes → proceed, no re-route (see Trace verdict) |
| 3 | Fast/accelerated strokes unchanged: trusted segments apply the per-stamp analytic tangent/curvature exactly | VERIFIED in code — FAST IDENTITY straight + curved (one micro first segment only; per-record angle → 12, curvature → 9 identities) |
| 4 | ONE exported pure law (min travel with px floor, net-chord window, curvature floor + clamp) shared by engine and ring; preview = render | VERIFIED in code — `tipHeading.ts` exported from the package root; `advanceCursorHeading` delegates to it; 13 pure-law tests + 6 cursor-window tests |
| 5 | Stroke-anchored and deterministic: state per stroke at both literals, geometry + cumulative travel only, identical per-dab sequences | VERIFIED in code — DETERMINISM (two engines `toEqual`; second stroke seeds π/2 within 0.2); no clock reads |
| 6 | No other surface moves: pressure size, footprint laws, edge/opacity, fibers, emboss, shaders, gather bindings untouched; existing pins green unedited | VERIFIED in code — full engine suite 53 files / 1389 pass; `aquarelleFootprintFor` untouched; Engine counts: advanceTravelHeading 2, tipHeadingMinTravel 2, legacy exact/finite-difference fields 0, tipStableCurvature 10, uTipStrokeAxis 1, uTipCurvature 1 |
| 7 | Studio live UAT (human, PENDING): slow spiral / slow S-curve / fast S-curve, fast draw identical, re-render reproduces lanes | PENDING (human_needed) — rows below |

Overall verification: `human_needed` (all automated must-haves verified in code; six Studio UAT rows await the artist).

## Trace verdict (Task 1's STOP gate)

`engineTipHeading.test.ts` drives the REAL `trace` and the REAL `eachDab` through a `stampScripted` shim that records, per stamp, the applied tip frame (`tipStrokeAngle` / `tipCurvature`) and the follow footprint rotation, on a tremor-dominated slow feed (5×1.6 px forward + alternating ±1.3 px, doc height 1080).

- At HEAD: tip adjacent-step fan = **0.6496 rad**; follow footprint steady **< 0.25 rad** → the spin lives in the TIP LANES, not the follow footprint. **Proceed; no re-route to debug.**
- Trusted-corner curvature pin at HEAD: analytic κ = **15.957** vs the clamp **14.6654** (= 2 / 0.13635, the LIMIT) → RED, as intended.
- Post-fix: tipMax **≤ 0.35 rad**, every applied |κ| ≤ LIMIT (STABILITY), corner clamp pass.

## What was built

**Task 1 (tracer, TDD, commit `8d1a1eae3`)** — `tipHeading.ts` (min-travel with 2 px floor + 0.1-radius fraction, accumulated-net-chord window, 2/radius curvature ceiling; finite guards throughout), its 13-test pure suite, the trace-verdict engine suite; `Engine.ts` gets per-stroke `tipHeading` + `tipStableCurvature`, a trusted/micro split in `trace` (analytic frame preserved bit-identically for trusted segments, denom floor + clamp), adopt-or-hold in `eachDab`, and the four legacy tip-frame fields deleted; `index.ts` exports the law. RED → GREEN with the measured numbers above.

**Task 2 (TDD, commit `705fdfb7a`)** — `advanceCursorHeading` in `aquarelleFootprint.ts` (doc-frame delta mapping, working-height scale, package `tipHeadingMinTravel`); 6 new cursor-window tests (tremor hold, guards, frame mapping, reset, gate equality); `AquarelleCanvasLayer.tsx` replaces the raw `Math.atan2(-dy, dx)` with the held heading, resets on pointer enter/leave, stores the ring's radiusDoc in a plain module variable (no signal bump on radius echo).

**Task 3 (commit `77e72542d`)** — the Solid Bristle skill's tip-sampler paragraph now names the stable stroke heading law (hold below minimum travel, net-chord window, trusted analytic frame, curvature floor/clamp, stroke-anchored + deterministic, preview = render via `aquarelleFootprint`, Pen 1B and non-surface brushes keep shipped paths); its gate command lists `tipHeading.test.ts` and `engineTipHeading.test.ts` beside the existing four suites. Full gate sweep run (below); this SUMMARY written with the evidence and the pending UAT rows.

## Gates

| Gate | Result |
| --- | --- |
| `pnpm --dir packages/efx-watercolor exec vitest run` | GREEN — 53 files, 1389 passed, 8 skipped (pre-existing skips) |
| `pnpm --dir packages/efx-watercolor run check` | GREEN — tsc clean |
| `pnpm --dir packages/efx-watercolor run build` | GREEN — dist local, never committed |
| `pnpm --dir app run typecheck` | GREEN — tsc clean |
| `pnpm --dir app exec vitest run` | 4 failed / 10263 passed / 1 skipped / 96 todo (485 files) — exactly the four proven pre-existing failures (below); no new failure |
| Focused `aquarelleFootprint.test.ts` | GREEN — 33 passed |

Known pre-existing app-suite failures (reproduced, out of scope — provenance recorded in quick 261209-ndg's deferred-items.md):

1. `performance/studioScriptSnapshotCodec.test.ts` — "names a retired AQTL body instead of reporting watercolor corruption (WR-12)" (fixture drift, `236a5583e`)
2. `snapshot/studioScriptSnapshotController.test.ts` — "retires inner AQTL versions 1-2 and accepts v3 and the current version" (same drift)
3. `snapshot/studioScriptSnapshotController.test.ts` — "restores a genuine v3 body and leaves the save path open" (same drift)
4. `view/brushGroupMedium.test.ts` — "a cross-group pick of Pen lands the acrylic record then the Pen bag" (Pen `sizePx` 10→12, `b528e6f5db`)

A single transient extra failure fired on the first full run (5 failed); it is the previously documented `physicPaintBridge.test.ts` load flake — that file passes in isolation (191 passed, 1 skipped) and did not fire on the confirming full run. Not reproducible → not a new failure.

Count gates: skill `stable stroke heading` 0→1 (== ≥1), skill `engineTipHeading.test.ts` 0→1 (== 1); layer raw angle literal 1→0; layer `advanceCursorHeading` (comment-stripped) 0→2; footprint helper 0→2; Engine advanceTravelHeading 0→2, tipHeadingMinTravel 0→2, tipExactAngle 3→0, tipExactCurvature 3→0, tipPrevDirAngle 4→0, tipPrevTravelled 3→0, tipStableCurvature 0→10 in Engine.ts; index export 0→1; gather pins unchanged (uTipStrokeAxis 1, uTipCurvature 1).

## Deviations from plan

- **Guard-baseline drift (documented, no action):** the plan recorded `grep -c "aquarelleFootprintFor"` at HEAD = 2; the actual pre-task tree contains exactly 1 occurrence (the declaration, no header mention). Task 2 left it 1 → 1 — the guard's intent (footprint law untouched) holds; the recorded baseline was stale.
- No other deviations; no auth gates; no blockers; no deferred items.

## Studio UAT (PENDING — human_needed, artist user-side; never claimed as passed)

| # | Row |
| --- | --- |
| 1 | Slow spiral with a directional Medium tip — the ring and the painted lanes rotate together, stable; no fan. |
| 2 | Slow S-curve — same; the heading follows the curve in small steps, no jitter. |
| 3 | Fast S-curve with a directional tip — ring and mark rotate together; identical to the previous build (no lag, no shear). |
| 4 | A fast draw of a straight stroke — indistinguishable from before. |
| 5 | Paint a slow stroke, force a re-render (bake) — the stroke's lanes are identical (live = committed); with Motion blur on, the blur direction follows the same stable heading. |
| 6 | Mac trackpad/mouse and a real pen at slow speed both hold. |

## Commits

- `8d1a1eae3` feat(261209-q4m-01): one stable stroke-heading law for the anchored tip frame
- `705fdfb7a` feat(261209-q4m-01): hold the cursor ring heading on the shared net-chord window
- `77e72542d` docs(261209-q4m-01): document the stable stroke heading law in the Solid Bristle skill

Code-only per-task commits; the `.planning` artifacts (this SUMMARY, STATE, ROADMAP) are the orchestrator's docs commit.

## Self-Check: PASSED

All three task commits verified as ancestors of HEAD; all created files present on disk.
