---
phase: 261221-kwj
plan: 01
subsystem: paint-engine
tags: [pressure-size, solid-pressure-radius, surface-bristle, medium, gate-swap, solid-tuning, footprint, cursor-ring, stroke-band, app-plumbing, skill-docs]

# Dependency graph
requires:
  - phase: 261209-ndg
    provides: dynamic Pressure size (solidPressureRadius, SOLID_PRESSURE_SIZE 50, SOLID_PRESSURE_SIZE_MAX 500, SOLID_TUNING_BANDS.pressureSize 0..500, aquarelleFootprintFor + aquarelleStrokeBand sharing solidPressureRadius)
  - phase: 67
    provides: shared surface-bristle engine routing over the eight Medium surface responses (isSurfaceBristleResponse / isSurfaceBristleResponseId)
provides:
  - "solidPressureRadius gate = SURFACE_BRISTLE_RESPONSE_IDS (bristles.ts, 8 ids: bristle-round/Gouache, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint); formula unchanged (growth * clamp01(pressure)) / (2 * docHeight), growth clamped 0..500, 0 at pressure 0 / missing height; 'pen', watercolor responses and unknown ids return exactly 0"
  - "Two laws combine for the six non-solid surface responses: footprint = (size[0] + (size[1] - size[0]) * pr^pressureSize) * speed * sizeMult * 0.8 + (amount * pr) / (2 * h); Engine.brushRadius read unchanged (b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight); default SOLID_PRESSURE_SIZE 50 now applies to all 8"
  - "Per-stroke solidPressureSize record gate (aquarelleRecordState snapshotAquarelleRecord: aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)) and attach gate (brushBridge resolveStrokeBrush: isSurfaceBristleResponse(base)) cover the 8; pen/watercolor/Lift carry none; isSolidResponseId retired from brushBridge.ts and index.ts"
  - "SOLID_RESPONSE_IDS untouched (2 ids) — still gates solidFilm / solidDig in Engine.ts only; SURFACE_BRISTLE_RESPONSE_IDS is the surface-bristle source of truth in the import-free leaf bristles.ts; brushes.ts derives BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])"
  - "Cursor ring (aquarelleFootprintFor) and stroke band (paintRadiusDocFor) inherit the addition via the same package export solidPressureRadius; preview = render pins: every surface id grows 500/(2H) at sizePressure 1, mouse unchanged, 'round' inert; bristle-round band grows (500 * 0.6)/(2 * height)"
  - "Skill docs updated (efx-paint-solid-bristle references dynamic-size / shared-engine / seams-and-files / verification-gates + SKILL.md; efx-paint-emboss-light SKILL.md); SUMMARY carries the 8 pending live UAT rows"
affects: [efx-paint-solid-bristle, efx-paint-emboss-light, aquarelleRecordState, aquarelleFootprint, aquarelleStrokeBand, medium-engine-probe]

# Actuals (#2632) — chars/4 over the realized diff (same scale as the plan's estimate.tokens 20000)
actuals:
  tokens: 18461
  tasks: 3
  commits: 3
commits: 3
plan_head_before: e27154fdaf47594beea8fe4fadce1d0830777c06
plan_head_after: f0b0b60119e861403257145e44ad1bb858eecc67

tech-stack:
  added: []
  patterns:
    - "Gate source of truth lives in the import-free leaf module: SURFACE_BRISTLE_RESPONSE_IDS is declared/exported in bristles.ts; brushes.ts derives BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen']) (no reverse import — prevents a TDZ module-evaluation cycle)"
    - "One predicate for record + attach: isSurfaceBristleResponseId (presetFor -> isSurfaceBristleResponse) gates both the app record field and the brushBridge attach; the retired isSolidResponseId has no remaining consumer"
    - "Two independent laws stack without touching either: the preset pressureSize exponent taper and the additive px growth solidPressureRadius are summed once in Engine.brushRadius; the cursor ring and stroke band read the same package export (preview = render)"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
    - packages/efx-watercolor/src/playground/brushBridge.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md

key-decisions:
  - "The surface-bristle set's source of truth moves to the leaf bristles.ts (exported SURFACE_BRISTLE_RESPONSE_IDS) and brushes.ts derives BRISTLE_RESPONSE_IDS from it plus 'pen' — no reverse import from brushes.ts into bristles.ts (cycle would TDZ at module evaluation)"
  - "SOLID_RESPONSE_IDS stays byte-identical (2 ids: bristle-solid, bristle-solid-paint) and remains the Solid film family gate for solidFilm / solidDig only; the Pressure size gate is SURFACE_BRISTLE_RESPONSE_IDS"
  - "isSolidResponseId is retired (function + export); the per-stroke record gate and attach gate share isSurfaceBristleResponseId / isSurfaceBristleResponse(base)"
  - "Engine.brushRadius read is unchanged: the px addition stacks on the preset pressureSize exponent taper for the six non-solid surface responses (footprint = taper + (amount * pr) / (2 * h))"
  - "Probe decision: unit pins only — the medium-engine probe exposes no Pressure size row and its scenario lists are closed; the ordered-footprint pin on the real Engine.brushRadius (bristle-round, Pressure size 0 vs 500) stands in"

patterns-established:
  - "Surface-bristle id set exported from the import-free leaf module; family set derived in the importer (no cycle)"
  - "Every Pressure size gate (engine law, brush attach, app record) reads the same surface-bristle set — no second membership list"

requirements-completed: [kwj-01, kwj-02, kwj-03, kwj-04]

coverage:
  - id: D1
    description: "solidPressureRadius gates on SURFACE_BRISTLE_RESPONSE_IDS (the eight Medium surface responses; formula unchanged, growth 0..500, 0 at pressure 0 / missing height); 'pen', watercolor responses and unknown ids return 0; SOLID_RESPONSE_IDS untouched (2 ids) and still gates solidFilm / solidDig; bristles.ts stays import-free"
    requirement: kwj-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts (6 files, 211 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (67 files passed, 1647 passed | 8 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Per-stroke solidPressureSize attach gate isSurfaceBristleResponse(base) for the 8; record gate isSurfaceBristleResponseId(selection.brushId) for the 8, never under Lift; isSolidResponseId retired (bridge + index); Engine.brushRadius read unchanged; two laws combine on bristle-round via the real Engine.brushRadius (Pressure size 0 vs 500 ordered footprint)"
    requirement: kwj-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts (included in the 6-file 211-test Task 1 and 67-file 1647-test full runs)"
        status: pass
    human_judgment: false
  - id: D3
    description: "App record gate uses isSurfaceBristleResponseId (no isSolidResponseId reference left in app/); per-stroke solidPressureSize recorded for the 8 (default 50 included) and absent for round / pen / flat / Lift; cursor ring grows every surface id by 500/(2H) at sizePressure 1 and stays identical for mouse; 'round' inert; bristle-round band grows (500 * 0.6) / (2 * height) and 250 px across at p = 1"
    requirement: kwj-03
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts (3 files, 83 passed) + pnpm --dir app exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs updated to the shipped law (dynamic-size / shared-engine / seams-and-files / verification-gates / SKILL.md + efx-paint-emboss-light one sentence); full gate matrix green; SUMMARY written with the 8 pending live UAT rows"
    requirement: kwj-04
    verification:
      - kind: unit
        ref: "grep assertions: dynamic-size.md names SURFACE_BRISTLE_RESPONSE_IDS and all 8 responses, old 'Every other response id adds 0' claim 0, isSolidResponseId retired 1; verification-gates.md / seams-and-files.md / efx-paint-emboss-light SKILL.md name the 8-response gate"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build + run check + exec vitest run (67 files, 1647 passed | 8 skipped) + pnpm --dir app exec vitest run + pnpm --dir app exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live Studio UAT — the 8 contract acceptance rows (Gouache pen Pressure size 0 vs 500; Acrylic / Impasto soft / Impasto hard / Chalk / Fiber soft same law; Solid Bristle / Solid paint unchanged; cursor ring on Gouache; mouse no addition; Pen 1B / Watercolor unchanged; change the row with strokes painted; re-render / reopen / replay)"
    requirement: kwj-04
    verification: []
    human_judgment: true
    rationale: "Artist live visual UAT rows are user-side and pending — automation (unit pins, ordered-footprint pin) cannot judge the visible look or the default-50 calibration; never claimed complete by the executor"

duration: 7min
completed: 2026-12-21
status: complete
---

# Phase 261221-kwj Plan 01: Pressure size serves all eight Medium surface responses

**The Render-tab `Pressure size` px addition (`solidPressureRadius`) now gates on the eight Medium surface responses (`SURFACE_BRISTLE_RESPONSE_IDS`, source of truth in the import-free leaf `bristles.ts`) and stacks on the preset `pressureSize` exponent taper — `Engine.brushRadius` read unchanged; the per-stroke `solidPressureSize` record + attach gates share `isSurfaceBristleResponseId` / `isSurfaceBristleResponse(base)`; `isSolidResponseId` is retired; `SOLID_RESPONSE_IDS` stays the Solid film family gate for `solidFilm` / `solidDig`; the cursor ring and stroke band follow automatically.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-21T14:18:36Z
- **Completed:** 2026-12-21T14:25Z
- **Tasks:** 3/3
- **Files modified:** 21 (503 insertions / 202 deletions across the 3 task commits); 1 planning artifact added (this SUMMARY)

## Accomplishments

- **Task 1 — package law** (`7cad94c9c`):
  - `bristles.ts`: added the exported `SURFACE_BRISTLE_RESPONSE_IDS` (8 ids: `bristle-round`, `bristle-acrylic`, `bristle-impasto-soft`, `bristle-impasto-hard`, `bristle-chalk`, `bristle-fiber-soft`, `bristle-solid`, `bristle-solid-paint`) right above `SOLID_RESPONSE_IDS`; `solidPressureRadius` gate line is now `if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;` (formula and clamping byte-identical); `SOLID_RESPONSE_IDS` untouched (2 ids, declaration pinned); the file stays import-free; `SOLID_PRESSURE_SIZE` doc now says all eight Medium surface responses.
  - `brushes.ts`: imports `SURFACE_BRISTLE_RESPONSE_IDS` from `./bristles`; `const BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen']);` replaces the old literal; `isBristleResponse` / `isSurfaceBristleResponse` bodies unchanged.
  - `brushBridge.ts`: attach gate `...(solidPressureSize !== undefined && isSurfaceBristleResponse(base) ? { solidPressureSize } : {}),`; `isSolidResponseId` deleted (and absent from the file text); `index.ts` export removed (`isSurfaceBristleResponseId` kept).
  - `Engine.ts`: comment-only rewrite of `brushRadius`; `solidFilm` / `solidDig` `SOLID_RESPONSE_IDS.has(b.id)` untouched (count 2).
  - Tests: `solidTuning.test.ts` (8 surface ids serve `200/(2H)` and 0 at pressure 0; `['round','pen','detail','flat']` inert; Gouache combines taper + px addition at `sizePr` 1 and 0.4); `solidPressureSize.test.ts` (retirement pin for `isSolidResponseId` across module + sources; attach for all 8, absent for round/flat/pen/detail; `bristle-round` two-laws combine; ordered footprint on the REAL `Engine.brushRadius` for `presetBrush('bristle-round')` at Pressure size 0 vs 500; source pins for `SURFACE_BRISTLE_RESPONSE_IDS`, `SOLID_RESPONSE_IDS` 2 ids, import-free bristles.ts, solidFilm/solidDig gates, unchanged `b.solidPressureSize ?? this.solidTuning.pressureSize` read); `brushBridge.test.ts` (source pin: no `isSolidResponseId`, attach gate string count 1).
- **Task 2 — app record gate + ring / band** (`a7f40ee31`):
  - `aquarelleRecordState.ts`: `isSolidResponseId` import dropped; record gate `const solidPressureSize = aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId) ? aquarelleSolidTuning.value.pressureSize : undefined;`; field doc updated; payload spread / reopen read / serial untouched.
  - `aquarelleFootprint.ts` + `aquarelleStrokeBand.ts`: comment-only law updates (call sites unchanged — they already call `solidPressureRadius`).
  - Tests: `aquarelleRecordState.solidPressureSizeRecord.test.ts` (all 8 surface ids record the live Pressure size: default 50, 0, 200; round/pen/flat none; Lift none; payload spread carries for `bristle-round` and is absent for `round`); `aquarelleFootprint.test.ts` (`'round'` inert; every surface id grows by `500/(2H)` at `sizePressure: 1` with `pressureSize: 500` and stays base at `sizePressure: 0`); `aquarelleStrokeBand.test.ts` (`'round'` inert; Gouache radius `+ (500 * 0.6)/(2 * height)`; straight Gouache band grows 250 px across at p = 1 with Pressure size 500).
- **Task 3 — skill docs + gate matrix + SUMMARY** (`f0b0b6011`):
  - Skill docs rewritten to the shipped law: `efx-paint-solid-bristle/references/dynamic-size.md` (gate `SURFACE_BRISTLE_RESPONSE_IDS` + the 8 responses, stacked taper + px addition, pen/watercolor/unknown 0, record + attach gates, `isSolidResponseId` retired, `SOLID_RESPONSE_IDS` Solid film only, default 50 all 8, legacy `??` fallback), `shared-engine.md` (SOLID_RESPONSE_IDS is the Solid film family gate, not the Pressure size gate; routing reads `SURFACE_BRISTLE_RESPONSE_IDS`), `seams-and-files.md` (dynamic-size row: `SURFACE_BRISTLE_RESPONSE_IDS`, brushBridge `isSurfaceBristleResponseId` / `isSurfaceBristleResponse(base)`, record gate, ring + band, tests), `verification-gates.md` (8-response gate, pins, 8 pending UAT pointer), `efx-paint-solid-bristle/SKILL.md` description, `efx-paint-emboss-light/SKILL.md` (one sentence: Pressure size serves the eight Medium surface responses; progressive Replace section untouched).
  - Rule 1 fix: `aquarelleRecordState.tipClones.test.ts` payload key pin (see Deviations).

## Task Commits

Each task was committed atomically:

1. **Task 1: Package law — solidPressureRadius gates on the 8 surface responses, attach gate follows, isSolidResponseId retired, SOLID_RESPONSE_IDS untouched** - `7cad94c9c` (feat)
2. **Task 2: App record gate uses isSurfaceBristleResponseId; ring and band pins follow the eight Medium responses** - `a7f40ee31` (feat)
3. **Task 3: Skill docs + tipClones payload pin** - `f0b0b6011` (docs)

**Plan metadata:** not committed here — the orchestrator handles the docs-artifact commit (Step 8).

Measured from the plan ledger (`$(git rev-parse --git-dir)/gsd-plan-head-before-261221-kwj-01` = `e27154fdaf47594beea8fe4fadce1d0830777c06`): `commits: 3`, HEAD after = `f0b0b60119e861403257145e44ad1bb858eecc67`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — exported `SURFACE_BRISTLE_RESPONSE_IDS` (8 ids); `solidPressureRadius` gate swap; `SOLID_RESPONSE_IDS` untouched; doc comments
- `packages/efx-watercolor/src/playground/brushes.ts` — imports `SURFACE_BRISTLE_RESPONSE_IDS`; derived `BRISTLE_RESPONSE_IDS`
- `packages/efx-watercolor/src/playground/brushBridge.ts` — attach gate `isSurfaceBristleResponse(base)`; `isSolidResponseId` deleted
- `packages/efx-watercolor/src/playground/index.ts` — `isSolidResponseId` export removed
- `packages/efx-watercolor/src/playground/Engine.ts` — comment-only `brushRadius` update (solidFilm/solidDig untouched)
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` — 8-response serve / inert list / Gouache two-laws combine
- `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` — retirement pin, attach for 8, two-laws combine, ordered footprint on real `Engine.brushRadius`, source pins
- `packages/efx-watercolor/src/playground/brushBridge.test.ts` — source pin: retired `isSolidResponseId`, attach gate count 1
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — import drop + record gate `isSurfaceBristleResponseId`
- `app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts` — record gate for all 8 / none for round/pen/flat/Lift
- `app/src/components/physic-paint/engine/aquarelleFootprint.ts` — comment-only law update
- `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` — ring growth for the 8, mouse identity, `'round'` inert
- `app/src/components/physic-paint/view/aquarelleStrokeBand.ts` — comment-only law update
- `app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts` — Gouache radius + optional 250 px across-band growth pin
- `app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts` — payload key pin includes `solidPressureSize` (Rule 1)
- `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` — shipped law rewritten
- `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` — SOLID_RESPONSE_IDS clarification + routing source
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — dynamic-size row updated
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — 8-response gate + pins + UAT pointer
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — description updated
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — one sentence: Pressure size serves the eight Medium surface responses

## Decisions Made

- **Set source of truth in the leaf `bristles.ts`**: `SURFACE_BRISTLE_RESPONSE_IDS` exported there; `brushes.ts` derives `BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])` — no reverse import (a cycle would TDZ at module evaluation).
- **`SOLID_RESPONSE_IDS` untouched**: 2 ids, still gates `solidFilm` / `solidDig` only; the Pressure size gate is the surface-bristle set.
- **`isSolidResponseId` retired** from `brushBridge.ts` and the package root export; the record gate and attach gate share `isSurfaceBristleResponseId` / `isSurfaceBristleResponse(base)`.
- **Engine read unchanged**: `solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)` — the two laws combine naturally.
- **Probe decision: unit pins only** — the medium-engine probe exposes no Pressure size row and its scenario lists are closed (contract: "else unit pins only"); the ordered-footprint pin on the real `Engine.brushRadius` (`bristle-round`, Pressure size 0 vs 500) stands in.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `aquarelleRecordState.tipClones.test.ts` payload key pin broke under the new surface gate**
- **Found during:** Task 3 (full app suite)
- **Issue:** The test pins the exact sorted payload keys for the default tip `bristle-round` (`['brushId', 'color', 'params', 'timestamp', 'tool', 'toolOverrides']`). `bristle-round` is now a Medium surface response, so `buildAquarelleStrokePayload()` legitimately carries `solidPressureSize` — the payload key list grew by one.
- **Fix:** Added `solidPressureSize` to the expected sorted key list with a comment (the clone feature itself still adds no key: no `textureId` / `textureRotation` without a texture).
- **Files modified:** `app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts`
- **Verification:** `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts` — 9 passed.
- **Committed in:** `f0b0b6011` (Task 3 commit)

**2. [Rule 3 - Out of scope] Pre-existing app vitest failures in unrelated files**
- **Found during:** Task 3 (full app suite)
- **Issue:** `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed: `TypeError: scratchCtx.getImageData is not a function` at `physicsPaintReferenceColorGrade.ts:228`) and `app/src/lib/projectIoFailureDialog.test.ts` (1 failed: wiring pin, one `reportLatchedIoFailure` call site in `autoSave.ts`); the known flaky `physicPaintBridge.test.ts` timeout also appeared in 2 of the 3 full runs. Pre-existing, unrelated to this diff (logged in the 261221-fte `deferred-items.md`).
- **Fix:** Not fixed (scope boundary) — recorded here, excluded from this plan's gate judgement.
- **Files modified:** none
- **Verification:** Re-run at HEAD: 3 failed files / 10 failed tests (PhysicsPaintReferenceGhost 8, projectIoFailureDialog 1, physicPaintBridge 1); `physicPaintBridge.test.ts` in isolation: 222 passed | 1 skipped (223).
- **Committed in:** not applicable (out of scope)

---

**Total deviations:** 2 documented (1 test pin fix, 1 out-of-scope pre-existing failure log)
**Impact on plan:** No law changed. The tipClones key pin update is the direct consequence of the intended gate extension for the default tip `bristle-round`.

## Gate Matrix — Commands Run and Results

| Gate | Command | Result |
| --- | --- | --- |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed, 1647 passed | 8 skipped (1655) |
| Task 1 focused package suite | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts` | 6 files, 211 passed |
| Task 2 focused app suite | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts` | 3 files, 83 passed |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| App suite (full) | `pnpm --dir app exec vitest run` | 3 failed files | 522 passed | 2 skipped (527); 10 failed | 11219 passed | 1 skipped | 96 todo (11326) — all 10 in the 3 known pre-existing files (PhysicsPaintReferenceGhost 8, projectIoFailureDialog 1, physicPaintBridge flaky 1); touched files green |
| Flaky re-run in isolation | `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` | 222 passed | 1 skipped (223) |

### Unit-pin evidence (the contract's pins)

- **Surface ids non-zero**: `solidPressureRadius(id, 200, 1, H)` closeTo `200/(2*H)` for all 8 ids; 0 at pressure 0; growth clamped 0..500 (600 → 500, −5 → 0).
- **Pen / watercolor still 0**: `['round','pen','detail','flat']` → `solidPressureRadius(id, 500, 1, H)` toBe 0; `realPen` / `'bristle-round'` attach absent for `['round','flat','pen','detail']`.
- **Record + attach gates for the 8**: `buildBrushForStroke(id, { solidPressureSize: 200 })` carries 200 for all 8; app record gate returns the live Pressure size for all 8 (default 50, 0, 200) and `undefined` for `'round'` / `'pen'` / `'flat'` and under Lift.
- **Two laws combine via real `Engine.brushRadius`**: `presetBrush('bristle-round')` with `engine.stroke = { sizePr: 1 }` — `setSolidTuning({ pressureSize: 0 })` equals the taper-only base `(b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) * SIZE_MULT_AT_HALF * 0.8`; `setSolidTuning({ pressureSize: 500 })` equals base `+ 500/(2*H)` (strictly greater). Also `sizedBrush('bristle-round', 500)` at `sizePr` 1 and 0.4.
- **`SOLID_RESPONSE_IDS` still the 2 Solid ids and still gates solidFilm/solidDig**: `[...SOLID_RESPONSE_IDS]` exactly `['bristle-solid','bristle-solid-paint']`; `ENGINE` contains `const solidDig = SOLID_RESPONSE_IDS.has(b.id);` and `const solidFilm = SOLID_RESPONSE_IDS.has(b.id);` (count of `SOLID_RESPONSE_IDS.has(b.id)` == 2); `solidPressureRadius` gate line contains `SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)` and not `SOLID_RESPONSE_IDS.has(brushId)`; `bristles.ts` import-free.
- **`isSolidResponseId` retired**: absent from the bridge module namespace, `brushBridge.ts`, `index.ts`; no non-test source in `packages/efx-watercolor/src` or `app/src` references it.
- **Ring / band preview = render**: footprint grows every surface id by `500/(2*H)` at `sizePressure: 1` with `pressureSize: 500` and stays base at `sizePressure: 0`; Gouache radius grows `(500 * 0.6)/(2 * height)`; straight Gouache band grows 250 px across at p = 1 with Pressure size 500; `'round'` / pen / lift / mouse byte-identical.

### Probe decision

- Unit pins only. The medium-engine probe (`packages/efx-watercolor/probe/medium-engine/probe.ts`) exposes no Pressure size row and its scenario lists are closed (adding a scenario would require a closed-list entry + baseline); the ordered-footprint pin on the real `Engine.brushRadius` (`bristle-round`, Pressure size 0 vs 500) stands in, per the contract's "else unit pins only". The 8 live UAT rows below are the visual acceptance.

### Guardrails

- **Taper untouched**: the preset `BrushPreset.pressureSize` exponent law is unchanged; the px addition stacks on it without double-counting.
- **No UI change**: the Render-tab Pressure size row is unchanged; no new control, no per-response default (one document value).
- **Pen 1B, Watercolor and Lift untouched**: all return 0 / carry no per-stroke field.
- **Old recordings**: absent `solidPressureSize` keeps the document-value fallback (the same `??` law) — flagged in UAT row 8; no backward-compat shim.
- **No new dependency**; no new sampler / shader / uniform; `vitest run` only (never watch); no server started; no push.
- **`SOLID_RESPONSE_IDS` byte-identical** — `solidFilm` / `solidDig` pins intact (`relief.test.ts`, `solidMarker.test.ts`, `solidPressureSize.test.ts`).

## Pending Live UAT Rows (user-side — NOT claimed complete by automation)

1. **Gouache (bristle-round), pen pressure, Pressure size 0 vs 500 → live:** the stroke grows by up to 500 px at full pressure with the new value (on top of the taper); 0 = the taper only.
2. **Acrylic / Impasto soft / Impasto hard / Chalk / Fiber soft → live:** same law on each.
3. **Solid Bristle / Solid paint → live:** unchanged (they already had it).
4. **Cursor ring on Gouache with Pressure size 500, pen → live:** the ring matches the grown footprint (preview = render).
5. **Mouse on Gouache → live:** no addition (base only) — unchanged.
6. **Pen 1B / Watercolor brushes → live:** unchanged (no addition).
7. **Change the row with strokes already painted → live + re-render:** they keep their recorded footprint — no re-render (the debug-fix law holds for all 8).
8. **Re-render / reopen / replay → re-render + replay:** per-stroke `solidPressureSize` replays exactly.

## Known Stubs

None — no placeholder values, no unwired data sources.

## Threat Flags

None — no new trust boundary, endpoint, file access or schema change. The plan's threat register mitigations (T-261221-kwj-01..05, plus T-261221-kwj-SC no new dependency) are implemented and pinned: the gate is the closed membership set `SURFACE_BRISTLE_RESPONSE_IDS` (8 explicit ids, never a prefix predicate) with `'pen'`/`'round'`/`'detail'`/`'flat'` exactly 0, growth clamped 0..500 and pressure clamped 0..1 (`solidPressureSize.test.ts` / `solidTuning.test.ts`); `SOLID_RESPONSE_IDS` byte-identical with the solidFilm/solidDig source pins; `bristles.ts` stays import-free (no module-evaluation cycle) and the package build + check + full suite pass; record gate and attach gate both derive from `presetFor` → `isSurfaceBristleResponse` (same 8; legacy fallback flagged in UAT row 8); default-50 footprint change accepted as the artist ruling and judged by live UAT rows 1-3; no new dependency.

## Issues Encountered

- The full app suite surfaced the pre-existing payload-key pin in `aquarelleRecordState.tipClones.test.ts` for the default tip `bristle-round` (now a surface response → payload carries `solidPressureSize`); fixed as Deviation 1.
- Pre-existing unrelated app failures in `PhysicsPaintReferenceGhost.test.ts` and `projectIoFailureDialog.test.ts`, plus the flaky `physicPaintBridge.test.ts` timeout (passes in isolation) — recorded as Deviation 2.

## Auth Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 261221-kwj / 01 executed; all three task commits on `gsd/phase-67-decal-relief-paper-grain`; working tree clean apart from this SUMMARY and the pre-existing modified `67-BEADS-RECALL.md` (neither committed here — the orchestrator handles the docs-artifact commit).
- Pending: the 8 live UAT rows above (artist sign-off; the default-50 calibration is the main open question); no code blocker.
- Deferred (out of scope): the pre-existing app test failures noted in Deviation 2.

---
*Phase: 261221-kwj*
*Completed: 2026-12-21*

## Self-Check: PASSED

- SUMMARY file exists: `.planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md` (frontmatter `status: complete`)
- Task commits are ancestors of HEAD: `7cad94c9c`, `a7f40ee31`, `f0b0b6011`
- All 21 source/doc files listed under key-files exist in the working tree
- Measured: `commits: 3` from ledger `e27154fdaf47594beea8fe4fadce1d0830777c06` to `f0b0b60119e861403257145e44ad1bb858eecc67`

---

## UAT approval (2026-12-21)

**Artist UAT: APPROVED (2026-12-21)** — live Studio verification approved the
8 pending rows above: the Pressure size px addition on the eight Medium
surface responses (Gouache, Acrylic, Impasto soft/hard, Chalk, Fiber soft —
stacking on the preset taper), Solid Bristle / Solid paint unchanged, the
cursor ring match (preview = render), mouse / Pen 1B / Watercolor unchanged,
no re-render when changing the row with strokes already painted, and exact
per-stroke `solidPressureSize` replay on re-render / reopen.
