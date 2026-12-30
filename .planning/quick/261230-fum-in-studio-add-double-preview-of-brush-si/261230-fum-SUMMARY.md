---
phase: 261230-fum-in-studio-add-double-preview-of-brush-si
plan: 01
subsystem: ui
tags: [cursor, footprint, pressure-size, max-size, cursor-ring, aquarelle, studio]

requires:
  - phase: 261209-ndg
    provides: "solidPressureRadius dynamic Pressure size + the cursor footprint mirror (aquarelleFootprintFor, footprintCssSize, cursorPreviewPressure, cursorSizePressure)"
  - phase: 261224-j3y
    provides: "pressureTaperFactor pressure-invariant surface base + Max size + the dual-band top-bar Brush size control (surfaceBrushContext gate: tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS tip)"

provides:
  - "aquarellePressureRingFor(input, current) in aquarelleFootprint.ts — the full-pressure preview footprint (pressure 1, sizePressure 1 via the shared aquarelleFootprintFor) only in the dual-band Brush context (tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS.has(tipId)) and only when strictly larger than the current footprint; null for Max size 0, unknown docHeight, full pen pressure, other tools, non-surface tips"
  - "AquarelleBrushCursor (AquarelleCanvasLayer.tsx) hoists one footprintInput, computes the white footprint and pressureRing = aquarellePressureRingFor(footprintInput, footprint), and returns Fragments putting <AquarellePressureRing> first (before the white ring div and before the crosshair div)"
  - "AquarellePressureRing — private component drawing one 1 px stroke CURSOR_PRESSURE_RING_STROKE '#4d4d4d' (30% gray, no under-stroke) with the white ring's geometry law (inset 1.5, rounded rect rx height*0.4 or ellipse, rotate(-angle rad), zIndex 50, own dims via footprintCssSize), null under the 8 px long axis"
  - "aquarelleFootprint.test.ts describe 'quick 261230-fum pressure-size preview ring (double cursor)' + aquarelleLayerContract.test.ts CURSOR it updated (the one invalidated pin replaced by the hoisted form, plus the ring's positive pins)"
  - "three efx-paint-solid-bristle skill references (dynamic-size, seams-and-files, verification-gates) describe the double cursor preview"
affects: [app/src/components/physic-paint/engine/aquarelleFootprint.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, .claude/skills/efx-paint-solid-bristle/references]

actuals:
  tokens: 84000
  basis: touched
  tasks: 3
  commits: 3
  plan_head_before: ebf0b2bf16afa88fb79effe9f69257b0de516429
  plan_head_after: 761109f294aa66e24cf0e04294c59c2a137d02a4

tech-stack:
  added: []
  patterns:
    - "Preview ring = the SAME footprint law's own numbers: aquarellePressureRingFor re-calls aquarelleFootprintFor with the same hoisted input and only pressure: 1, sizePressure: 1 pinned — aspect/angle/rounded/radius can never drift from the white ring"
    - "Context gate mirrors the top bar's surfaceBrushContext (tool === 'brush' + SURFACE_BRISTLE_RESPONSE_IDS.has(tipId)) — the app-side predicate, no retyped id list"
    - "Strict-larger check (full.radiusDoc > current.radiusDoc) collapses every degenerate case to null: Max size 0, docHeight 0/undefined (growth 0), pen at full pressure (rings coincide)"
    - "Second cursor ring is a plain private Preact component fed by the same render reads — no new signal, no new effect, no render-body write, no CSS rule (inline styles like the rest of the cursor)"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md

key-decisions:
  - "Gate = the top bar's dual-band context (tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS tip, the PhysicsPaintTopBar surfaceBrushContext predicate); all other tools and non-surface tips draw the single white ring (261230-fum-01)."
  - "30% gray literal #4d4d4d in module constant CURSOR_PRESSURE_RING_STROKE (0.3 × 255 = 77 = 0x4d), single 1 px stroke, no dark under-stroke — the literal is the single knob for legibility (261230-fum-02)."
  - "Gray ring rendered DOM-before the white ring at the same zIndex 50 in a Fragment → paints underneath; also rendered around the crosshair fallback (a < 8 px white ring with a ≥ 8 px reach shows the crosshair inside the gray ring); the ring itself is skipped under the 8 px long-axis floor (261230-fum-02)."
  - "Null when coalesced: full.radiusDoc > current.radiusDoc strict — Max size 0, unknown working height (docHeight 0 → growth 0) and a pen at full pressure return null; the white ring's heading gate (cursorHeadingRadiusDoc) stays white-footprint-only (261230-fum-01/02)."
  - "No CSS rule for the ring (inline styles only like the rest of the cursor); no new dependency, no package change, no persisted payload/record/preference change."

patterns-established:
  - "Second cursor ring from the one footprint law: hoist the footprint input once, feed both aquarelleFootprintFor and aquarellePressureRingFor — no retyped radius/aspect/angle"

requirements-completed: [fum-01, fum-02, fum-03, fum-04]

coverage:
  - id: D1
    description: "aquarellePressureRingFor(input, current) in aquarelleFootprint.ts — full-pressure footprint only in the dual-band Brush context and only when strictly larger than current; null for Max size 0 / unknown docHeight / full pen pressure / other tools / non-surface tips; same aspect/angle/rounded"
    requirement: "fum-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/aquarelleFootprint.test.ts#quick 261230-fum pressure-size preview ring (double cursor) (4 its)"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D2
    description: "AquarelleBrushCursor draws the 30% gray pressure-size ring (#4d4d4d, CURSOR_PRESSURE_RING_STROKE, 1 px, no under-stroke) as private AquarellePressureRing behind the white ring — same centre/angle/shape law, own dims via footprintCssSize, null under the 8 px long axis, around the crosshair fallback too; hoisted footprintInput; white ring / heading gate / crosshair unchanged"
    requirement: "fum-02"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts#CURSOR: the ring IS the engine footprint — same radius, aspect and angle"
        status: pass
    human_judgment: true
    rationale: "The ring's visible look (30% gray legibility on paper/photo, concentricity, crosshair inside the gray ring) is live-UAT territory — APPROVED (artist) live UAT 2026-12-30 (7/7 rows); the source-grep pins prove the structure only."
  - id: D3
    description: "Pins + gates: aquarelleFootprint.test.ts new describe and the CURSOR contract it updated (only invalidated pin: 'const footprint = aquarelleFootprintFor({' → hoisted form); tsc --noEmit clean; full app vitest run green except the tolerated pre-existing failures"
    requirement: "fum-03"
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts (78 passed)"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec tsc --noEmit"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec vitest run — 3 failed (tolerated pre-existing: PhysicsPaintReferenceGhost.test.ts, projectIoFailureDialog.test.ts, physicPaintBridge.test.ts) | 533 passed | 2 skipped (538 files); 10 failed | 11592 passed | 1 skipped | 96 todo (11699 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Three efx-paint-solid-bristle skill references updated (dynamic-size.md, seams-and-files.md, verification-gates.md) + this SUMMARY with per-requirement evidence and the artist live-UAT rows PENDING"
    requirement: "fum-04"
    verification:
      - kind: other
        ref: ".claude/skills/efx-paint-solid-bristle/references/dynamic-size.md (Quick 261230-fum paragraph), seams-and-files.md (new table row), verification-gates.md (new bullet)"
        status: pass
    human_judgment: true
    rationale: "Documentation and the live-UAT rows — no automated check; the visual double ring is APPROVED (artist) live UAT 2026-12-30 (7/7 rows)."

duration: 4min
completed: 2026-12-30
status: complete
---

# Phase 261230-fum Plan 01: Studio double cursor preview Summary

**A second concentric 30% gray cursor ring draws the full-pressure reach (Brush size + Max size) behind the white brush-size ring, only in the dual-band Brush context and only when strictly larger**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-30T10:32:48Z
- **Completed:** 2026-12-30T10:36:18Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- `aquarellePressureRingFor(input, current)` exported from `aquarelleFootprint.ts`: the full-pressure footprint (`aquarelleFootprintFor` at `pressure: 1, sizePressure: 1`) gated on the top bar's dual-band Brush context (`tool === 'brush'` + `SURFACE_BRISTLE_RESPONSE_IDS.has(tipId)`) and on `full.radiusDoc > current.radiusDoc` — null for Max size 0, docHeight 0, full pen pressure, other tools (blender/water/watercolor/lift) and non-surface tips (round/pen/null)
- `AquarelleBrushCursor` hoists ONE `footprintInput: AquarelleFootprintInput` (same 12 fields and comments), computes the white `footprint` and `pressureRing`, and returns Fragments with `<AquarellePressureRing x={x} y={y} footprint={pressureRing} />` first — before the white ring div (normal branch) and before the crosshair div (fallback branch)
- `AquarellePressureRing` (private, same file): own absolute div (same centre/angle, z 50, `footprintCssSize` dims), the white ring's inset-1.5 rounded/ellipse geometry, ONE 1 px stroke `CURSOR_PRESSURE_RING_STROKE = '#4d4d4d'` (30% gray, no under-stroke), null under the 8 px long-axis floor
- Pins: new describe `quick 261230-fum pressure-size preview ring (double cursor)` (4 its, RED first) in `aquarelleFootprint.test.ts`; the CURSOR it of `aquarelleLayerContract.test.ts` replaced the one invalidated pin (`const footprint = aquarelleFootprintFor({`) with the hoisted form + 9 positive ring pins (RED first)
- Three `efx-paint-solid-bristle` skill references describe the law (`dynamic-size.md`, `seams-and-files.md`, `verification-gates.md`)

## Task Commits

Each task was committed atomically:

1. **Task 1: Pure law — aquarellePressureRingFor + its RED-first pins** - `427fb19cf` (feat)
2. **Task 2: The gray pressure-size ring in AquarelleBrushCursor — AquarellePressureRing, hoisted footprint input, CURSOR contract pins** - `199399187` (feat)
3. **Task 3: Skill docs (dynamic-size, seams-and-files, verification-gates) + full gate chain** - `761109f29` (docs)

_Note: TDD tasks — RED was confirmed before each GREEN (Task 1: 4 failing `aquarellePressureRingFor is not a function`; Task 2: `aquarellePressureRingFor,` pin failed)._

## Files Created/Modified
- `app/src/components/physic-paint/engine/aquarelleFootprint.ts` - `SURFACE_BRISTLE_RESPONSE_IDS` import, module banner line, exported `aquarellePressureRingFor`
- `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` - import + new describe `quick 261230-fum pressure-size preview ring (double cursor)` (4 its)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` - `CURSOR_PRESSURE_RING_STROKE`, hoisted `footprintInput`, `pressureRing`, Fragments, private `AquarellePressureRing`
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` - CURSOR it: hoisted-input pin + 9 ring pins
- `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` - Quick 261230-fum paragraph
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` - pressure-size preview ring table row
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` - pins + live-UAT rows bullet

## Decisions Made
- Gate = the top-bar dual-band context (`tool 'brush'` + `SURFACE_BRISTLE_RESPONSE_IDS` tip) — no new predicate invented; the helper imports the package's own set.
- 30% gray literal `#4d4d4d` (0.3 × 255 = 77 = 0x4d) in `CURSOR_PRESSURE_RING_STROKE`; single 1 px stroke, no dark under-stroke; it is the single knob if the artist finds it not legible.
- Gray ring drawn DOM-before the white ring at the same zIndex 50 → paints underneath; also around the crosshair fallback; skipped under the 8 px long-axis floor.
- Strict `>` coalescing: Max size 0 / unknown docHeight / full pen pressure → null; white ring's heading gate (`cursorHeadingRadiusDoc`) stays white-footprint-only.
- No CSS rule (inline styles like the rest of the cursor), no new signal/effect/store, no dependency, no package change, no payload change.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Verification

- `pnpm --dir app exec tsc --noEmit` — clean (exit 0).
- `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — 78 passed (39 + 39).
- `pnpm --dir app exec vitest run` — `Test Files 3 failed | 533 passed | 2 skipped (538)`, `Tests 10 failed | 11592 passed | 1 skipped | 96 todo (11699)`. The 3 failing files are the tolerated pre-existing ones: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8), `src/lib/projectIoFailureDialog.test.ts` (1), and the flaky `src/lib/physicPaintBridge.test.ts` (1, the 20 s timeout under full-suite load).
- `grep -n "aquarellePressureRingFor\|AquarellePressureRing\|CURSOR_PRESSURE_RING_STROKE"` — definition (`aquarelleFootprint.ts:235`), constant (`AquarelleCanvasLayer.tsx:141`), call (`:259`), render sites (`:271`, `:312`), component (`:354`) all present.
- `grep -n "surfaceBrushContext" PhysicsPaintTopBar.tsx` — the gate mirrored at :518 (file unchanged).

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist confirmation: "approbated UAT").

- Hover with a Medium surface response (e.g. Gouache / Solid Bristle) and Max size > 0 → TWO concentric rings at the pointer: inner white ring = Brush size, outer 30% gray ring = the full-pressure reach (Brush size + Max size). — APPROVED
- Drag Max size to 0 → the gray ring disappears (the white ring alone). — APPROVED
- Press with the pen: the white ring grows with pressure toward the gray ring; at full pressure the two coincide (gray ring gone); release → white returns to Brush size and the gray ring reappears at the reach. — APPROVED
- Brush size small enough for the crosshair (below 8 px) with a large Max size → the gray ring still surrounds the crosshair. — APPROVED
- Watercolor / Pen / Blender / Lift tools → single white ring only (no gray ring). — APPROVED
- The gray ring reads as 30% gray and stays legible over the current paper/photo (the literal `CURSOR_PRESSURE_RING_STROKE` is the single knob if not). — APPROVED
- The two rings stay coaxial and share the tip's rotation/aspect (rounded and elliptical tips). — APPROVED

- Live UAT status: **APPROVED** (7/7 rows) — artist live UAT 2026-12-30.

## Next Phase Readiness
- The double cursor preview is live-approved — artist UAT APPROVED 2026-12-30 (7/7 rows); no follow-up engineering is pending.
- Tolerated pre-existing failures remain untouched (unchanged from baseline).

---
*Phase: 261230-fum-in-studio-add-double-preview-of-brush-si*
*Completed: 2026-12-30 — live UAT APPROVED (artist) 2026-12-30 (7/7 rows)*

## Self-Check: PASSED

- Files: all 8 deliverable files exist (7 modified + this SUMMARY).
- Commits: 427fb19cf, 199399187, 761109f29 are ancestors of HEAD.
- Coverage block: `gsd_run query uat.classify-coverage` → total 4, missing_block false, errors [] (D1/D3 auto-covered, D2/D4 human_judgment true with rationale — live UAT rows APPROVED 2026-12-30).
- Measured: `git rev-list --count ebf0b2bf1..HEAD` = 3 commits (plan_head_before ebf0b2bf1…, plan_head_after 761109f29…).
