---
phase: 261220-f3y
plan: 01
status: complete
subsystem: watercolor-pickup
tags: [webgl2, watercolor, pickup, underlay, photo, key-cache, tdd]

# Dependency graph
requires: []
provides:
  - "Photo-frame pickup gate: Engine.setUnderlay(source, basePickup = true) stores underlayPickup; convertUnderlay() releases underlayBase and returns on the strict this.underlayPickup === false check, so basePickupActive() stays false and the neutral carrier/gather/snapshot programs are selected while the display underlay (underlayTex) stays bound"
  - "AquarelleCanvasLayer.syncUnderlay derives basePickup = !(events?.some(isAquarellePhotoEvent) ?? false) from getSeedEventsRef.current?.(frame) only when its compare gate opens (url/visible/frame), and passes it to engine.setUnderlay(opaque ? image : null, basePickup)"
  - "Regression pins: 261220-f3y engine pins (source pins + prototype-harness behavioral tests) in underlayPickup.test.ts and the PHOTO PICKUP GATE layer contract pin in aquarelleLayerContract.test.ts"
affects: [packages/efx-watercolor/src/playground/Engine.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, .claude/skills/efx-paint-parity-cache]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 3855
  tasks: 2
  commits: 2
  plan_head_before: b4b1dada6391bcc7a4284120a15be06e645f39cf
  plan_head_after: 9f4d69158b4e00e83e4a36aef11200e2be6ad917

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Display-base-only underlay: a boolean basePickup stored on the engine (default true) gates the GPU pickup conversion; the strict === false check keeps prototype-created engines and default callers on the h8y path"
    - "Frame-scoped underlay compare gate: syncUnderlay compares playFrame (appliedUnderlayFrame) alongside url and visibility, so a frame switch re-applies the underlay and re-derives basePickup; the payload-timeline getter never runs on the per-tick early return"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts

key-decisions:
  - "Photo-frame gate is a display-base-only flag on the existing underlay: setUnderlay(source, basePickup = true) stores underlayPickup; convertUnderlay() releases underlayBase and returns on the strict === false check; basePickupActive() keeps its literal and shaders.ts stays untouched (with the pair null the neutral programs select)"
  - "Base pickup defaults true and the gate is the strict === false check so painted frames, the probe's default engine.setUnderlay(sheet) callers, and prototype-created engines (field undefined) keep the h8y conversion byte-identical"
  - "The layer derives basePickup = !(events?.some(isAquarellePhotoEvent) ?? false) from getSeedEventsRef.current?.(frame) only behind the syncUnderlay compare gate, which gains the playFrame (appliedUnderlayFrame) so a frame switch flips the gate; the per-tick path stays url/visible/frame compares"

requirements-completed: [f3y-01, f3y-02, f3y-03]

coverage:
  - id: D1
    description: "A frame whose script holds a photo placement binds its committed underlay as a display base only: basePickup false -> convertUnderlay() releases underlayBase and returns, basePickupActive() is false, the neutral carrier/gather/snapshot programs stay selected, and the photo stays visible via underlayTex"
    requirement: f3y-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/underlayPickup.test.ts (26 tests; 261220-f3y source pins + prototype-harness behavioral tests) and app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (33 tests; PHOTO PICKUP GATE (261220-f3y)) — both green in the full suites"
        status: pass
    human_judgment: true
    rationale: "Live UAT rows 1-3, 5 pending (user-side): brush own pigment over the photo's dark areas, photo visibility under the live stroke, commit coverage-composite, frame-switch gate"
  - id: D2
    description: "A frame without a photo placement keeps the h8y pickup byte-identical: basePickup defaults true, the conversion pass runs, the base carrier/gather/snapshot permutations select as before, shaders.ts untouched, the neutral-identity baseline holds"
    requirement: f3y-02
    verification:
      - kind: other
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity then compare.mjs neutral-identity -> RESULT: PASS — all 12 fields equal (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (66 files, 1615 passed, 8 skipped); default-true and undefined-flag prototype-harness pins"
        status: pass
    human_judgment: true
    rationale: "Live UAT row 4 pending (user-side): a painted frame with committed strokes and no photo placement still picks up its committed paint"
  - id: D3
    description: "Regression pins + full gate matrix: RED-first engine pins and layer contract pins, package dist rebuilt, both typechecks and the neutral-identity baseline green"
    requirement: f3y-03
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/underlayPickup.test.ts (26/26); pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleLayerContract.test.ts (33/33)"
        status: pass
      - kind: other
        ref: "pnpm --dir packages/efx-watercolor run build (tsup ESM + DTS OK; dist/index.d.ts carries basePickup?: boolean); pnpm --dir packages/efx-watercolor run check (exit 0); pnpm --dir app exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false

# Metrics
duration: 6min
completed: 2026-12-20
---

# Quick 261220-f3y: Photo Not Wet-Paint Pickup Summary

**A Reference Paint photo frame now binds its committed underlay as a display base only — `basePickup = false` skips the h8y pickup conversion, so a Medium (acrylic) stroke deposits the brush's own pigment over the photo's dark areas instead of picking up the photo's colour, while painted frames keep the h8y pickup byte-identical.**

## Performance

- **Duration:** ~6 min wall time (started 10:00:54Z, SUMMARY written 10:07Z)
- **Started:** 2026-12-20T10:00:54Z (11:00:54 +01:00)
- **Completed:** 2026-12-20T10:07:00Z (11:07 +01:00)
- **Tasks:** 2/2
- **Files modified:** 4 (226 insertions, 4 deletions from the plan base `b4b1dada6`; excludes the PLAN/SUMMARY docs)

## Accomplishments

- **Task 1 (tracer, TDD) — engine gate + layer derivation end-to-end**
  - `Engine.ts`: `private underlayPickup = true;` beside `underlayBase` (261220-f3y comment); `convertUnderlay()` gates after the null guard on `if (this.underlayPickup === false) { this.releaseUnderlayBase(); return; }`; `setUnderlay(source, basePickup = true)` stores `this.underlayPickup = basePickup;` after `this.underlayTex = tex;` and before `this.convertUnderlay();`. `basePickupActive()` keeps its literal, `releaseUnderlayBase()` is unchanged, the lifecycle sites still call `convertUnderlay()` (which now honors the stored flag), and `docTargets()`, `drawDisplay` (`underlayLive`), shaders.ts, the bake photo compositor and the commit merge are untouched.
  - `AquarelleCanvasLayer.tsx`: imports `isAquarellePhotoEvent` from `@efxlab/efx-watercolor`; `syncUnderlay` gains `let appliedUnderlayFrame: number | null = null;`, `const frame = getPlayFrameRef.current();`, the compare gate `url === appliedUnderlayUrl && visible === appliedUnderlayVisible && frame === appliedUnderlayFrame`, and `appliedUnderlayFrame = frame;`; after the `!url || !visible` branch it derives `const events = getSeedEventsRef.current?.(frame) ?? null;` and `const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);` (only behind the compare gate) and passes `engine.setUnderlay(opaque ? image : null, basePickup)` in `image.onload` (null calls stay one-argument).
- **Task 2 — dist rebuild + full gate matrix + evidence**
  - dist rebuilt (tsup ESM + DTS success); `dist/index.d.ts` carries `setUnderlay(..., basePickup?: boolean): void;` and `dist/index.mjs` the flag/gate/store.
  - efx-watercolor full suite PASS, efx-watercolor check PASS, app typecheck PASS, neutral-identity baseline PASS (12/12 fields). The app full suite fails only on 2 pre-existing unrelated files at the base commit (see Issues Encountered / `deferred-items.md`); the remaining 521 files / 11191 tests pass.

## Task Commits

1. **Task 1 (RED): add failing pins for the photo-frame pickup gate** - `c88271ed5` (test)
2. **Task 1 (GREEN): skip the base-pickup conversion on photo frames** - `9f4d69158` (fix)

_Plan metadata commit (SUMMARY/STATE) is handled by the orchestrator's docs step._

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` (+13/−1) — `private underlayPickup = true;`, the `=== false` gate in `convertUnderlay()` (release pair + return), `setUnderlay(source, basePickup = true)` stores the flag before converting
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (+12/−2) — `isAquarellePhotoEvent` import, `appliedUnderlayFrame` + frame compare gate in `syncUnderlay`, `basePickup` derivation from the frame's seed events, 2-arg `engine.setUnderlay` in `onload`
- `packages/efx-watercolor/src/playground/underlayPickup.test.ts` (+164/−1) — updated the h8y conversion-pass signature anchor to the 2-arg `setUnderlay`; new `describe('261220-f3y — photo frames never feed the pickup canvas')`: source pins (field literal, signature, store-before-convert, gate after null guard, release before target alloc, `basePickupActive` literal) + prototype-harness behavioral tests (false + pair → `['dispose']`, false + no pair → `[]`, true → convert, undefined → convert)
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` (+37) — `PHOTO PICKUP GATE (261220-f3y)` layer contract pin (import line, `appliedUnderlayFrame`, 7 required `syncUnderlay` lines, order pins: events scan after the compare gate and the `!url || !visible` branch, `basePickup` before `new Image()`)

## Decisions Made

- The photo-frame gate is a display-base-only flag on the existing underlay: `setUnderlay(source, basePickup = true)` stores `underlayPickup`; `convertUnderlay()` releases `underlayBase` and returns on the strict `=== false` check; `basePickupActive()` keeps its literal and shaders.ts stays untouched (with the pair null, the neutral programs select).
- Default `basePickup = true` + strict `=== false` keeps painted frames, the probe's default `engine.setUnderlay(sheet)` callers, and prototype-created engines (`Object.create(WatercolorEngine.prototype)` — field `undefined`) on the h8y conversion path byte-identical.
- The layer derives `basePickup = !(events?.some(isAquarellePhotoEvent) ?? false)` from `getSeedEventsRef.current?.(frame)` only behind the `syncUnderlay` compare gate, which gains the playFrame (`appliedUnderlayFrame`) so a frame switch re-applies the underlay and flips the gate; the per-tick path stays url/visible/frame compares.
- RED evidence captured with vitest's junit reporter: the TAP reporter's multi-line assertion diagnostics break the vendored strict tap-parser (`Non-TAP data in report` / `Malformed TAP`); the junit adapter classifies both records cleanly (same precedent as 67-11).

## Deviations from Plan

None — plan executed exactly as written.

## Gates Run (final state)

| Gate | Command | Result |
|---|---|---|
| package dist rebuild | `pnpm --dir packages/efx-watercolor run build` | PASS — tsup ESM + DTS Build success; `dist/index.d.ts` carries `setUnderlay(..., basePickup?: boolean): void` |
| efx-watercolor full suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 66 files, 1615 passed, 8 skipped (1623), 3.75s |
| app full suite | `pnpm --dir app exec vitest run` | FAIL — 2 failed files, 521 passed, 2 skipped (525); 9 failed, 11191 passed, 1 skipped, 96 todo (11297), 24.62s — both failing files pre-existing at base and unrelated (see Issues Encountered) |
| efx-watercolor typecheck | `pnpm --dir packages/efx-watercolor run check` | PASS (tsc --noEmit, exit 0) |
| app typecheck | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| neutral-identity baseline | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | PASS — `RESULT: PASS — all 12 fields equal` (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, byteLength 262144, visibleAlphaMaxDelta 0, 1637 samples) |
| targeted engine pins (GREEN) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/underlayPickup.test.ts` | PASS — 26/26 |
| targeted layer pin (GREEN) | `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleLayerContract.test.ts` | PASS — 33/33 |
| Task 1 RED evidence (engine) | `node .claude/gsd-core/bin/gsd-tools.cjs check tdd-red-evidence .gsd/tdd-evidence/261220-f3y-01/record-task1-engine.json --raw` | `RED_EVIDENCE_OK` / `target_test_failed` (26 tests, 22 pass, 4 fail) |
| Task 1 RED evidence (layer) | `node .claude/gsd-core/bin/gsd-tools.cjs check tdd-red-evidence .gsd/tdd-evidence/261220-f3y-01/record-task1-layer.json --raw` | `RED_EVIDENCE_OK` / `target_test_failed` (33 tests, 32 pass, 1 fail) |
| count pins | raw source counts after the plan | all match the plan table: `this.convertUnderlay();` 5, `setUnderlay(source:` 1, `this.releaseUnderlayBase();` 5 (4→5), `private underlayBase: Target \| null = null;` 1, `private underlayPickup = true;` 1 (0→1), `engine.setUnderlay(` 3, `getSeedEventsRef.current?.(` 4 (3→4), `isAquarellePhotoEvent` in the layer 2 (0→2), `appliedUnderlayFrame` 3 (0→3), `syncUnderlay()` 2, `export const baseCanvasFS = ` 1 (shaders.ts diff 0 lines), constructor `this.g.program(` 23, allocateTargets assignments 16 |

The dev server was never started; `vitest run` only; no new dependency; no push.

## Issues Encountered

- **App full suite: 2 pre-existing failing files at base `b4b1dada6` (out of scope, not fixed; logged to `deferred-items.md`):**
  - `src/lib/projectIoFailureDialog.test.ts` (1 test — `autoSave.ts reports a latched failure at BOTH save call sites and clears the latch on a recorded save`, at :155:58: `countCalls(source, 'reportLatchedIoFailure')` = 1, expected 2). `autoSave.ts` last changed by `6e64c966e` (ancestor of base); both files unchanged by this task; fails in isolation (1 failed, 14 passed).
  - `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 tests — `TypeError: scratchCtx.getImageData is not a function` at `physicsPaintReferenceColorGrade.ts:228` via `drawReferenceGhost`; the test's `FlatRecordingContext` stub has no `getImageData`). Test and subjects last changed by `c2a155646` / `d7efdb478` (ancestors of base); `getImageData` count in the base test file = 0; none of the files import `@efxlab/efx-watercolor`; fails in isolation (8 failed, 9 passed).
  - The first full-suite run reported 3 failed files, 10 failed tests; the rerun and isolated runs show only these 2 files (9 failed) — one non-reproducible flake, noted in `deferred-items.md`.
- **TAP reporter breaks the strict classifier:** the initial RED capture used `--reporter=tap` and `check tdd-red-evidence` returned `INVALID_RED invalid_record` with `report_errors: ["Non-TAP data in report","Malformed TAP"]` (multi-line `actual` strings in the TAP YAML diagnostics). Switched both RED captures to `--reporter=junit --outputFile=<abs>`; both classify `RED_EVIDENCE_OK`.

## Live UAT (pending — user-side)

| # | Acceptance item (user-side live UAT) | Status |
|---|---|---|
| 1 | Photo frame: place a Reference Paint photo on a frame, let the re-render complete, paint a Medium (acrylic) stroke at Pickup 100 (Body default) across the photo's dark and bright areas → the stroke deposits the brush's own pigment on both; no photo-colour pickup on the dark areas | PENDING (user-side) |
| 2 | The photo stays visible under the live stroke while painting (display underlay) | PENDING (user-side) |
| 3 | Close Studio (commit) → the committed frame composites by coverage-composite (the photo survives where the stroke does not reach) | PENDING (user-side) |
| 4 | Painted frame regression: a key with committed strokes and NO photo placement still picks up its committed paint (h8y, unchanged) | PENDING (user-side) |
| 5 | Frame switch: moving between a photo frame and a painted frame flips the pickup gate (the frame compare in `syncUnderlay`) | PENDING (user-side) |

No live UAT row is claimed complete by automation.

## Known Stubs

None — no placeholder values, hardcoded empty values or unwired data sources were introduced.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-261220-f3y-01 mitigated (`setUnderlay(source, basePickup = true)` defaults true; layer gate `!(events?.some(isAquarellePhotoEvent) ?? false)`; source pins hold both; shaders.ts untouched); T-261220-f3y-02 mitigated (`convertUnderlay()` releases `underlayBase` and returns on `=== false`; the compare gate adds `frame` so a switch re-applies with a fresh flag; `basePickupActive()` requires both textures non-null); T-261220-f3y-03 mitigated (`getSeedEventsRef.current?.(frame)` only after the compare gate — order pinned); T-261220-f3y-04 mitigated (`underlayTex` upload and `drawDisplay` `underlayLive` untouched; commit merge and bake photo compositor files not edited); T-261220-f3y-SC no dependency added.

## TDD Gate Compliance

- **Task 1 RED:** `c88271ed5` (`test(261220-f3y-01): add failing pins for the photo-frame pickup gate (Task 1)`) — engine: `pnpm --dir packages/efx-watercolor exec vitest run --reporter=junit --outputFile=… src/playground/underlayPickup.test.ts` exit 1, 26 tests, 22 pass, 4 fail (the new source-pin test, the existing h8y conversion-pass anchor test, and the two behavioral `false`-gate tests); layer: `pnpm --dir app exec vitest run --reporter=junit --outputFile=… src/components/physic-paint/engine/aquarelleLayerContract.test.ts` exit 1, 33 tests, 32 pass, 1 fail (missing `isAquarellePhotoEvent,` import). Records `.gsd/tdd-evidence/261220-f3y-01/record-task1-engine.json` and `record-task1-layer.json`; both classify `RED_EVIDENCE_OK`, reason `target_test_failed`.
- **Task 1 GREEN:** `9f4d69158` (`fix(261220-f3y-01): skip the base-pickup conversion on photo frames`) — descends from RED; underlayPickup.test.ts 26/26 and aquarelleLayerContract.test.ts 33/33 green.
- **Semantic assessment:** both RED runs compiled and failed inside the new test bodies on the absent `underlayPickup` flag / 2-arg signature / gate and the absent layer import — not on fixture, import or build faults; every pre-existing test stayed green.
- **REFACTOR:** none committed (not needed).

---

*Quick: 261220-f3y-photo-not-wet-paint-pickup*
*Completed: 2026-12-20*

## Self-Check: PASSED

- FOUND: .planning/quick/261220-f3y-photo-not-wet-paint-pickup/261220-f3y-SUMMARY.md
- FOUND: .planning/quick/261220-f3y-photo-not-wet-paint-pickup/deferred-items.md
- FOUND: packages/efx-watercolor/src/playground/Engine.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, packages/efx-watercolor/src/playground/underlayPickup.test.ts, app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
- FOUND: c88271ed5, 9f4d69158 — both ancestors of HEAD
- FRONTMATTER: `status` = `complete` (gsd-tools query frontmatter.get)
- COMMITS (measured): 2 (plan_head_before b4b1dada6 → plan_head_after 9f4d69158)

---

## UAT follow-up — real cause and final fix (2026-12-20)

**UAT round 1 (`1b598e28a`):** the first gate went live and the holes
persisted ("NO WORK"). Root cause of the stale gate: the underlay URL is
content-addressed, so an identical re-bake keeps the URL and never re-opened
the compare gate; `syncUnderlay` now also gates on `aquarelleStrokesRevision`.
Still no visual change.

**Real cause (reproduced in a headless harness, real engine + real
`displayFS`):** the black holes are NOT the h8y pickup. The coverage-composite
law `t' = t_sheet x t_base^(1 - cover)` annihilates paint on the photo's
exact-zero pixels — the photo has 60,950 pure-black pixels (the foliage).
`pow(0, x) = 0` for any cover < 1, and `pow(0.0, 0.0)` is undefined in GLSL:
even a full-core impasto dab (cover 1 on 56,582 zero-base texels) rendered
pure black (57,126 dark-painted texels black; a JS `Math.pow(0,0) = 1` twin
masks it). Harness re-run after the fix: 247 / 490 dark texels left.

**Final fix (`83af2d254`) — zero-base floor, one law, three sites:**
- `shaders.ts` displayFS mode 4:
  `tBase = max(fromSRGB(texture(uUnderlay, uv).rgb), vec3(1.0 / 255.0 / 12.92))`
- `physicsPaintRotoAlphaMerge.ts` `coverageCompositeLuts` (commit merge)
- `physicsPaintPhotoPlacementBake.ts` `photoCoverCompositeLuts` (photo bake)

Base byte 0 now reads the byte-1 curve (continuous floor); base bytes >= 1 are
byte-identical. Regression tests: `shaders.test.ts` source pin, base-0 ==
base-1 merge test, base-0 photo-bake test.

**UAT round 3:** APPROVED (artist) 2026-12-20 — live Studio, Medium/impasto
and round-brush strokes over the dark foliage cover the photo.
Skills updated: `efx-studio-paint` (one-law + debugging item 7),
`efx-paint-photo-placement`, `efx-paint-parity-cache` (+ compositing-parity
reference).
