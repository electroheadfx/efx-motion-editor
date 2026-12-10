---
phase: 261210-ptw
plan: 01
subsystem: ui
tags: [preact, signals, watercolor, stroke-band, solid-bristle, pressure-size, cache-stamp]

# Dependency graph
requires:
  - phase: 261209-ndg
    provides: "solidPressureRadius — the ONE package dynamic-size law Engine.brushRadius and the cursor ring add (bristles.ts)"
  - phase: 261207-hnq
    provides: "aquarelleSolidTuning signal + setAquarelleSolidTuning (the SolidTuning session bag, Pressure size default 200)"
  - phase: 261101-mvg
    provides: "buildStrokeBand / paintRadiusDocFor / buildStrokeBandCached and the ONE band cache"
provides:
  - pressureSize-aware paintRadiusDocFor (growth BEFORE the water x1.3, exactly like the engine)
  - buildStrokeBand third parameter + buildStrokeBandCached stamp revision|width|height|textureId|pressureSize
  - the live tuning threaded through all THREE band callers (wireframe, Preview resolver, vector envelope)
affects: [stroke-band, studio-wireframe, preview-stroke-size, vector-path-envelope]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 7772
  tasks: 3
  commits: 5

plan_head_before: 2be60a33db573d5e6172c014c8763552f13058ea
plan_head_after: 008bddebeda832f05f75865f5f6da24260d54f32

tech-stack:
  added: []          # no new dependency — solidPressureRadius is an existing package export
  patterns:
    - "Tuning rides a pure law as a parameter; the signal read lives in the narrow display leaf (efx-preact-reactivity rule 5)"
    - "Display cache stamps learn every input that changes geometry — pressureSize joins revision|width|height|textureId"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - .planning/phases/64-medium-engine/64-BEADS-RECALL.md  # hook-refreshed artifact, standing rule

key-decisions:
  - "D-ptw-01: paintRadiusDocFor gains pressureSize/docHeight (0 defaults) and adds solidPressureRadius(brush.id, pressureSize, clamped, docHeight) to the base radius BEFORE the water x1.3 — the engine's own order; buildStrokeBand gains pressureSize and passes size.height as docHeight"
  - "D-ptw-02: buildStrokeBandCached's stamp becomes revision|width|height|textureId|pressureSize; the lift branch still delegates to buildLiftRibbonCached before the stamp"
  - "D-ptw-03: all three band callers (ScriptStrokeOverlay wireframe, resolveAquarelleStrokeBandPx, VectorPathOverlay recorded-pressure envelope) read aquarelleSolidTuning.value.pressureSize in their own leaf; no new signal, no Studio render-body read, no engine/store/persisted change"
  - "D-ptw-04: equality/growth/identity pins in aquarelleStrokeBand.test.ts; every pre-existing pin stayed green unmodified"
  - "D-ptw-05: display-only quick; focused suites + app typecheck green; artist Studio UAT PENDING (never claimed passed)"

requirements-completed: [261210-ptw]

coverage:
  - id: D1
    description: "The band law equals the engine/cursor footprint at 12 decimals with the tuning passed (brush and water), grows +100 px of radius at p=1 / +40 px at p=0.4 on a 1000-high sheet, and is the exact shipped identity at Pressure size 0, the mouse sentinel, pen, eraser and non-bristle responses"
    requirement: 261210-ptw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts#261210-ptw — the band carries the live Solid Bristle Pressure size (6 pins)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The cache re-fits every band on a Pressure size change (stamp carries pressureSize; 200→0→200 rebuilds fresh, re-fitted polygons; lift identity preserved)"
    requirement: 261210-ptw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts#re-fits the cached band when Pressure size changes (the stamp carries the tuning)"
        status: pass
    human_judgment: false
  - id: D3
    description: "All three band callers honor the live tuning: the wireframe band, the Preview/Select resolver and the vector recorded-pressure envelope re-fit, with the tuning read only in those narrow leaves"
    requirement: 261210-ptw
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/VectorPathOverlay.test.ts#honors the live Pressure size in the wireframe band"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/engine/VectorPathOverlay.test.ts#honors the live Pressure size in the recorded-pressure envelope"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts#re-fits the resolver band when Pressure size changes"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run (band + selection + VectorPathOverlay + ScriptStrokeOverlay trio + footprint) = 335 pass; pnpm --dir app run typecheck green"
        status: pass
    human_judgment: false
  - id: D4
    description: "Live Studio behavior: a bristle-solid stroke's bold band (Preview on / wireframe) hugs the painted width at every pressure; changing Pressure size re-fits the band; a mouse-drawn stroke stays the base width; every other response is unchanged; the vector spine stays exact"
    requirement: 261210-ptw
    verification: []
    human_judgment: true
    rationale: "Visual judgment of the displayed band against the painted width is user-side live UAT (artist) — PENDING, never claimed passed."

duration: 5min
completed: 2026-12-10
status: complete
---

# Quick 261210-ptw: Fidelity of the Stroke Border Summary

**The bold Preview/Select and wireframe band of a Solid Bristle stroke now applies the package's ONE dynamic-size law — the third band caller (the vector recorded-pressure envelope) included — so the contour hugs the painted width and re-fits the instant Pressure size moves**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-12-10T17:40:55Z
- **Completed:** 2026-12-10T17:46:24Z
- **Tasks:** 3 (Task 1 tdd+tracer, Tasks 2-3 auto)
- **Files modified:** 7 code/test files (+1 Beads artifact)

## Accomplishments

- `paintRadiusDocFor` gained `pressureSize = 0` and `docHeight = 0` parameters and adds the package's `solidPressureRadius(brush.id, pressureSize, clamped, docHeight)` to the base radius BEFORE the water x1.3 — the exact order `Engine.brushRadius` uses. The module stays signal-free; both defaults are the fail-safe identity. `buildStrokeBand` takes the tuning as its third parameter and feeds `size.height` as `docHeight`, so the growth is `pressureSize·p/(2H)` document heights: on a 1000-high sheet, Pressure size 200 adds exactly 100 px of radius at p=1 and 40 px at p=0.4.
- `buildStrokeBandCached`'s stamp is now `revision|width|height|textureId|pressureSize`; a Pressure size change clears the map and rebuilds, so no displayed band is ever stale. The lift branch still delegates to `buildLiftRibbonCached` before the stamp (the 261029-eur cache stays the Eraser's only cache).
- The live tuning is threaded through all three band callers discovered on the tree: the `ScriptStrokeOverlay` wireframe branch (`buildStrokeBand`), `resolveAquarelleStrokeBandPx` (the Preview-stroke-size resolver), and the third caller the quick description did not name — `VectorPathOverlay`'s recorded-pressure envelope (wireframe and Preview). Each reads `aquarelleSolidTuning.value.pressureSize` in its own display leaf; there is no new signal, no Studio render-body read (`PhysicsPaintStudio.tsx` and `AquarelleCanvasLayer.tsx` untouched), and no engine/store/persisted change.
- Equality is pinned at 12 decimals against `aquarelleFootprintFor` with `pressureSize`/`sizePressure`/`docHeight` for brush and water at pressures 0.2/0.5/1 — the drift the old test missed because it called the footprint without a tuning. Exact identities keep Pressure size 0, the mouse sentinel `p = -1`, pen, eraser, `round`/`bristle-round` byte-identical to HEAD.

## TDD Evidence

- Task 1 RED: `2d14bd8bb` — `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts` exited 1 with **4 failed / 29 passed (33)**, every failure on the planned assertion, no load/compile fault (vitest does not typecheck; extra arguments are ignored at runtime):
  - equality pin: `brush at p=0.2: expected 0.030393427426063702 to be close to 0.0503934274260637` (exactly the missing 0.02 growth)
  - growth pin: `expected +0 to be close to 0.1`
  - band-growth pin: `expected +0 to be close to 100`
  - cache pin: `expected [ …(18) ] not to be [ …(18) ]` — the same cached polygon served across a tuning change
  - semantic assessment: the target tests executed and failed on the planned behavior; the two identity pins passed by design (they assert unchanged behavior pre-implementation).
- Task 1 GREEN: `1f9660b40` — suite 33/33 pass + `pnpm --dir app run typecheck` green.
- Task 2: all 7 focused suites 332 pass + typecheck green.
- Task 3: band + selection + VectorPathOverlay 267 pass + typecheck green.
- Tracer feedback gate: not auto mode, `human_verify_mode=end-of-phase`, automated-only `<verify>` → re-ran the Task 1 verify chain end-to-end after the GREEN commit (33 pass, typecheck green) before expanding; verified.

## Task Commits

1. **Task 1 RED: failing Pressure size band pins** — `2d14bd8bb` (test)
2. **Task 1 GREEN: band law + cache stamp** — `1f9660b40` (feat)
3. **Task 2: thread the tuning through every band caller** — `3cba8963a` (feat)
4. **Task 3: caller-level re-fit pins** — `008bddebe` (test)
5. **Beads recall artifact (hook output, CLAUDE.md standing rule)** — `93ce3bed0` (chore)

**Measured commits:** `git rev-list --count 2be60a33d..HEAD` = 5 · plan_head_after = `008bddebe`.

## Commands Run (with results)

| Command | Result |
|---------|--------|
| `pnpm --filter efx-motion-editor exec vitest run src/.../aquarelleStrokeBand.test.ts` (baseline) | 27 pass |
| Same (RED) | 4 failed / 29 passed (33) |
| Same (GREEN) | **33 pass** |
| `pnpm ... vitest run` band + selection + VectorPathOverlay + ScriptStrokeOverlay {visibility,lasso,altDuplicate} + aquarelleFootprint | **335 pass** (7 files) |
| `pnpm --dir app run typecheck` | green (`tsc --noEmit`), run after every task |

## Scope Check

`git diff --name-only` over the five commits shows exactly the seven `files_modified` plus the hook-refreshed `64-BEADS-RECALL.md` (own chore commit). Byte-untouched: `PhysicsPaintStudio.tsx`, `AquarelleCanvasLayer.tsx`, the engine (`Engine.ts`), the package (`bristles.ts`), `aquarelleFootprint.ts`, the store and every persistence path. No new dependency. Signal reads added only in the three display leaves; no render-body write, no useState/useEffect.

## Deviations from Plan

None — plan executed exactly as written.

- **Process note 1:** `64-BEADS-RECALL.md` was refreshed by the Beads hook before the session's first commit; committed as its own chore commit per the CLAUDE.md standing rule.
- **Process note 2:** RED evidence is recorded semantically from the real run output above; this plan is frontmatter `type: execute` (task-level `tdd="true"`), so the plan-level `gsd_run check tdd-red-evidence` gate does not apply.

## Known Stubs

None.

## Live UAT (APPROVED — artist, 2026-12-10)

Approved by the artist live on 2026-12-10, together with quick 261210-qvw (which closed the mouse-stroke case this band law left at the brush minimum). In the Studio:
1. A bristle-solid stroke with Pressure size > 0 has the bold band (Preview on / wireframe) hug the painted width at every pressure.
2. Changing Pressure size re-fits the band immediately.
3. A mouse-drawn stroke stays exactly the base width.
4. Every other response (round, bristle-round, pen, eraser) is unchanged.
5. The vector spine stays exact (no band drift on a vector stroke's construction view).

## Next

- Orchestrator Step 8: docs commit (SUMMARY/PLAN) — this executor did not commit docs per the constraints.
- Studio UAT APPROVED 2026-12-10 — quick closed.

## Self-Check: PASSED

- All seven files present and committed; the Beads artifact committed separately.
- All five commits are ancestors of HEAD: `93ce3bed0`, `2d14bd8bb`, `1f9660b40`, `3cba8963a`, `008bddebe`.
- `status: complete` present in this SUMMARY's frontmatter (audit-open scanner).
- Working tree clean apart from the untracked quick-task directory the orchestrator commits in Step 8.
