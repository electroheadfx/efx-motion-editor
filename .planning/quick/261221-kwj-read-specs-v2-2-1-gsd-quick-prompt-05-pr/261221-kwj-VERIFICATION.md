---
phase: 261221-kwj
verified: 2026-12-21T14:30:38Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/dynamic-size.md"
  - ".claude/skills/efx-paint-solid-bristle/references/seams-and-files.md"
  - ".claude/skills/efx-paint-solid-bristle/references/shared-engine.md"
  - ".claude/skills/efx-paint-solid-bristle/references/verification-gates.md"
  - ".planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-PLAN.md"
  - ".planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md"
  - "app/src/components/physic-paint/engine/aquarelleFootprint.test.ts"
  - "app/src/components/physic-paint/engine/aquarelleFootprint.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeBand.ts"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/bristles.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.test.ts"
  - "packages/efx-watercolor/src/playground/brushBridge.ts"
  - "packages/efx-watercolor/src/playground/brushes.ts"
  - "packages/efx-watercolor/src/playground/index.ts"
  - "packages/efx-watercolor/src/playground/solidPressureSize.test.ts"
  - "packages/efx-watercolor/src/playground/solidTuning.test.ts"
covered_digest: "v4:sha256:84c031e4cd5891f39fe5715f986487aa302f242405bd764ac335adcf11cac619"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Gouache (bristle-round), pen pressure, Pressure size 0 vs 500 (live Studio)"
    expected: "The stroke grows by up to 500 px at full pressure with the new value (on top of the taper); 0 = the taper only"
    why_human: "Artist live Studio visual check — unit pins prove the law, not the visible stroke"
  - test: "Acrylic / Impasto soft / Impasto hard / Chalk / Fiber soft (live Studio)"
    expected: "Same law on each — the stroke grows by up to the Pressure size at full pen pressure on top of the preset taper"
    why_human: "Artist live Studio visual check on the remaining five surface responses"
  - test: "Solid Bristle / Solid paint (live Studio)"
    expected: "Unchanged (they already had it)"
    why_human: "Live visual regression check against the shipped Solid look"
  - test: "Cursor ring on Gouache with Pressure size 500, pen (live Studio)"
    expected: "The ring matches the grown footprint (preview = render)"
    why_human: "Live canvas interaction — the ring is only visible with a real pen"
  - test: "Mouse on Gouache (live Studio)"
    expected: "No addition (base only) — unchanged"
    why_human: "Live pointer check"
  - test: "Pen 1B / Watercolor brushes (live Studio)"
    expected: "Unchanged (no addition)"
    why_human: "Live visual regression check on the excluded responses"
  - test: "Change the Pressure size row with strokes already painted (live Studio)"
    expected: "They keep their recorded footprint — no re-render (the debug-fix law holds for all 8)"
    why_human: "Live session behavior across open layers"
  - test: "Re-render / reopen / replay"
    expected: "Per-stroke solidPressureSize replays exactly"
    why_human: "Replay parity on a user-side recorded script"
---

# Phase 261221-kwj: Pressure size for every Medium response Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md and implement it exactly. Scope: the Pressure size px addition (solidPressureRadius) applies to all eight Medium surface responses — the gate becomes the surface-bristle set (SURFACE_BRISTLE_RESPONSE_IDS / isSurfaceBristleResponse), the per-stroke solidPressureSize record + attach gates follow the same set, pen/watercolor/lift keep none; the px addition stacks on the preset pressureSize exponent taper; Engine.brushRadius read unchanged; ring + stroke band follow; SOLID_RESPONSE_IDS untouched (solidFilm/solidDig); retire isSolidResponseId. Update the pins; skill docs; UAT rows.
**Verified:** 2026-12-21T14:30:38Z (HEAD `f0b0b6011`, 3 commits `7cad94c9c`, `a7f40ee31`, `f0b0b6011`)
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | `solidPressureRadius` (bristles.ts) gates on the surface-bristle set — the 8 shared surface responses — formula unchanged `(growth·clamp01(pressure))/(2·docHeight)`, growth clamped 0..500, 0 at amount 0 / pressure 0 / missing height; `'pen'`, `'round'`/`'detail'`/`'flat'` and unknown ids return 0; `SOLID_RESPONSE_IDS` untouched (2 Solid ids) still gates `solidFilm` / `solidDig` | ✓ VERIFIED | `bristles.ts` L524 `SURFACE_BRISTLE_RESPONSE_IDS` (8 explicit ids), L539-541 `SOLID_RESPONSE_IDS` (2 ids), L567-582 `solidPressureRadius` with gate L573 `if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;`, L455 `SOLID_PRESSURE_SIZE = 50`, L459 `SOLID_PRESSURE_SIZE_MAX = 500`, 0 `import` lines; `brushes.ts` L8 imports the set, L377 `BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])`, L394-396 `isSurfaceBristleResponse` reads the same set; `Engine.ts` L4529 `solidDig` / L4556 `solidFilm` still `SOLID_RESPONSE_IDS.has(b.id)` (grep count 2); dist probe: 8 surface ids return `0.23148148 = 500/(2·1080)` at amount 500 p 1, `pen`/`round`/`detail`/`flat`/`unknown` 0, p=0 / amount=0 / h=0 → 0; pins `solidPressureSize.test.ts` (`SURFACE_BRISTLE_RESPONSE_IDS is the eight surface responses, Pen 1B excluded`, `SOLID_RESPONSE_IDS stays the two Solid family ids`, `solidPressureRadius gates on SURFACE_BRISTLE_RESPONSE_IDS, never on SOLID_RESPONSE_IDS`, `bristles.ts stays import-free`, `Engine.ts keeps the Solid film gates and the unchanged brushRadius read`) and `solidTuning.test.ts` (`serves every Medium surface response`, `stays inert for pen and watercolor responses`) pass |
| 2 | Per-stroke `solidPressureSize` record gate (`snapshotAquarelleRecord`) and attach gate (`resolveStrokeBrush`) cover the same 8 surface responses; `'pen'`, watercolor presets and Lift carry no field; `isSolidResponseId` retired from brushBridge.ts and the package root export; no non-test source references it | ✓ VERIFIED | `brushBridge.ts` L44 imports only `SOLID_PRESSURE_SIZE_MAX` from bristles, L215-217 attach gate `...(solidPressureSize !== undefined && isSurfaceBristleResponse(base) ? { solidPressureSize } : {})`, L247-249 `isSurfaceBristleResponseId` = `isSurfaceBristleResponse(presetFor(brushId))`, `isSolidResponseId` absent (grep 0); `index.ts` L67 `isSurfaceBristleResponseId` kept, `isSolidResponseId` gone; `aquarelleRecordState.ts` L56 import swapped, L1719-1722 record gate `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)`, payload spread L1764-1765, reopen L3233/L3265, serial L3547-3548, tipOffset gate L1709 (2 `isSurfaceBristleResponseId(` uses); `grep -rn isSolidResponseId app/src packages/efx-watercolor/src --include=*.ts --include=*.tsx` (non-test) → none; dist probe: `'isSolidResponseId' in root exports: false`, `'isSurfaceBristleResponseId' in root exports: true`; pins `solidPressureSize.test.ts` (`isSurfaceBristleResponseId is the Pressure size id gate; isSolidResponseId is retired`, `buildBrushForStroke attaches solidPressureSize for every Medium surface response`, `never attaches to another response, even when the option is supplied`), `brushBridge.test.ts` 34 tests incl. `isSurfaceBristleResponseId is the record gate — eight surface ids, not pen` and `the Pressure size attach gates on the surface-bristle predicate; isSolidResponseId is retired`, app `aquarelleRecordState.solidPressureSizeRecord.test.ts` 6 tests (`records the live Pressure size for every Medium surface response (default 50 included)`, `records nothing for every other response`, `the lift tool never carries the field`, `buildAquarelleStrokePayload carries the conditional spread`) |
| 3 | `Engine.brushRadius` read unchanged: `solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)`; for the 6 non-solid surface responses the px addition stacks on the preset `pressureSize` exponent taper; mouse (`sizePr` 0) adds nothing; default `SOLID_PRESSURE_SIZE` 50 now applies to all 8 | ✓ VERIFIED | `Engine.ts` L3888-3893 unchanged expression with L3891 `b.solidPressureSize ?? this.solidTuning.pressureSize` and L52 import; diff across `7cad94c9c`/`a7f40ee31`/`f0b0b6011` on Engine.ts is comment-only (25 lines, all comments); `SOLID_PRESSURE_SIZE` L455 = 50 (unchanged value); gate swap in `solidPressureRadius` makes both laws combine without touching the taper (`brushes.ts` exponent untouched); pins `solidPressureSize.test.ts` (`bristle-round: the px addition stacks on the preset taper (two laws combine)`, `ordered footprint on the REAL Engine.brushRadius: Gouache grows with the document Pressure size`, `the per-stroke solidPressureSize wins over the document tuning bag`, `a recorded 0 stays at the shipped footprint even when the document tuning grows`, `a legacy stroke (absent field) falls back to the document tuning bag`, `a mouse (sizePr 0) adds nothing whatever the recorded value`, `a watercolor response stays inert even if the field is present`, `pins the per-stroke read with the document-tuning fallback (source)`) and `solidTuning.test.ts` (`Gouache combines the preset taper and the px addition (two laws combine)`, `the shipped default is 50 px of extra diameter at full pen pressure`, `the shipped default 50 grows the REAL footprint only with REAL pen pressure`, `v = 0 through the REAL setter leaves the engine footprint byte-identical`) pass |
| 4 | Cursor ring (`aquarelleFootprintFor`) and stroke band (`paintRadiusDocFor` / `buildStrokeBand`) inherit the addition for all 8 responses through the same package export `solidPressureRadius` — no change to call sites; preview = render pins updated (`bristle-round` grows at Pressure size 500, `'round'` / pen / lift stay byte-identical) | ✓ VERIFIED | `aquarelleFootprint.ts` L29 import, L208 `solidPressureRadius(...)` call (diff comment-only, 11 lines); `aquarelleStrokeBand.ts` L67 import, L179 `+ solidPressureRadius(brush.id, pressureSize, clamped, docHeight)` (diff 12 lines, comments + reflow); pins `aquarelleFootprint.test.ts` 34 tests incl. `grows every Medium surface response — the px addition stacks on the taper` and `is inert for watercolor responses — their own exponent owns the taper`; `aquarelleStrokeBand.test.ts` 43 tests incl. `grows a straight Gouache (bristle-round) band by 250 px at p=1 with Pressure size 500`, `keeps mouse, pen, round and lift geometry byte-identical with a live tuning`, `is the exact shipped law at Pressure size 0, the mouse sentinel, pen and other responses`; verifier re-run: focused app 4 files / 92 tests passed |
| 5 | Unit pins updated; full gate matrix green (package build + check + vitest run; app vitest run; app tsc); skill docs updated; SUMMARY records the 8 pending live UAT rows (contract Acceptance table) | ✓ VERIFIED | Verifier re-run: focused package 3 files / 94 passed; full package 67 files passed, 1647 passed \| 8 skipped; `pnpm --dir packages/efx-watercolor run check` exit 0; focused app 4 files / 92 passed; full app 523 files passed, 11220 tests passed, 2 failed files (pre-existing `PhysicsPaintReferenceGhost.test.ts` 8 tests + `projectIoFailureDialog.test.ts` 1 test — untouched files, logged in `.planning/quick/261221-fte-.../deferred-items.md`), `physicPaintBridge.test.ts` passed this run; `pnpm --dir app exec tsc --noEmit` exit 0; dist rebuilt at HEAD (probe above); skill docs inspected in `f0b0b6011` (dynamic-size.md rewritten to the 8-response law naming `SURFACE_BRISTLE_RESPONSE_IDS`, `SOLID_RESPONSE_IDS` left to solidFilm/solidDig, `isSolidResponseId` retired; verification-gates.md names the 8-response gate + 8 pending live UAT rows; shared-engine.md, seams-and-files.md, both SKILL.md updated); SUMMARY L260-269 `## Pending Live UAT Rows (user-side — NOT claimed complete by automation)` with rows 1..8 |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/bristles.ts` | `SURFACE_BRISTLE_RESPONSE_IDS` leaf export, gate swap in `solidPressureRadius`, `SOLID_RESPONSE_IDS` untouched, import-free | ✓ VERIFIED | Set L524 (8 ids), gate L573, `SOLID_RESPONSE_IDS` L539-541 untouched, `SOLID_PRESSURE_SIZE` 50 / MAX 500 L455/L459; 0 imports; substance + wiring confirmed by pins and dist probe |
| `packages/efx-watercolor/src/playground/brushes.ts` | Imports the set, derives `BRISTLE_RESPONSE_IDS`, predicate reads the same set | ✓ VERIFIED | L8 import, L377 derived set (same 9 incl. `'pen'`), L394-396 `isSurfaceBristleResponse` |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | Attach gate on `isSurfaceBristleResponse(base)`, `isSurfaceBristleResponseId`, `isSolidResponseId` retired | ✓ VERIFIED | L215-217, L247-249; `isSolidResponseId` absent; `SOLID_RESPONSE_IDS` import dropped (L44) |
| `packages/efx-watercolor/src/playground/index.ts` | `isSolidResponseId` export removed; `isSurfaceBristleResponseId` kept | ✓ VERIFIED | L67 kept; L33-34 pressure-size consts exported; root-exports probe confirms |
| `packages/efx-watercolor/src/playground/Engine.ts` | `brushRadius` read unchanged, `solidDig`/`solidFilm` untouched | ✓ VERIFIED | L3888-3893 read; L4529/L4556 solid gates; diff comment-only |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | 8-response serve, pen/watercolor inert, two-laws-combine pins | ✓ VERIFIED | 37 tests pass (`serves every Medium surface response`, `stays inert for pen and watercolor responses`, `Gouache combines the preset taper and the px addition (two laws combine)`) |
| `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` | Gate/retirement/attach/two-laws/ordered-footprint/source pins | ✓ VERIFIED | 23 tests pass; includes ordered-footprint pin on REAL `Engine.brushRadius` and source pins on bristles/Engine |
| `packages/efx-watercolor/src/playground/brushBridge.test.ts` | `isSurfaceBristleResponseId` 8-id pin + retirement source pin | ✓ VERIFIED | 34 tests pass; `isSurfaceBristleResponseId is the record gate — eight surface ids, not pen`, `the Pressure size attach gates on the surface-bristle predicate; isSolidResponseId is retired` |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | Record gate → `isSurfaceBristleResponseId`; payload/reopen/serial untouched | ✓ VERIFIED | L1719-1722 gate; L1764-1765 payload spread; L3233/L3265 reopen; L3547-3548 serial; no `isSolidResponseId` reference |
| `app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts` | Record gate pins for the 8 / none for round, pen, flat / none under Lift | ✓ VERIFIED | 6 tests pass |
| `app/src/components/physic-paint/engine/aquarelleFootprint.test.ts` | `bristle-round` + all 8 grow; `'round'`/pen/lift unchanged | ✓ VERIFIED | 34 tests pass |
| `app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts` | Gouache band grows; `'round'`/pen/lift/mouse byte-identical | ✓ VERIFIED | 43 tests pass |
| `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` | Rewritten to the 8-response law | ✓ VERIFIED | `SURFACE_BRISTLE_RESPONSE_IDS` named, 8 responses listed, two-laws formula, record+attach gates, `isSolidResponseId` retired, `SOLID_RESPONSE_IDS` Solid-film only, default 50 all 8, legacy fallback, `Engine.brushRadius` read |
| `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` | 8-response gate bullet + 8 pending live UAT rows pointer | ✓ VERIFIED | L14-35 of the file list the 8 `SURFACE_BRISTLE_RESPONSE_IDS`, two laws combine, `'pen'`/`'round'` 0, 8 pending live UAT rows |
| `.planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md` | Executor summary with the 8 pending live UAT rows | ✓ VERIFIED | Present (untracked — orchestrator commit); `## Pending Live UAT Rows` at L260, rows 1..8 at L262-269 |

**Note:** `gsd_run query verify.artifacts` returned `{ all_passed: false, passed: 0, total: 0, artifacts: [] }` (exit 1) — the quick PLAN lists artifacts as bare path strings, not `{path}` objects — artifact verification was performed manually (existence, substance, wiring above).

Also changed beyond the plan's artifact list (all inspected): `aquarelleFootprint.ts` / `aquarelleStrokeBand.ts` (comment-only), `shared-engine.md`, `seams-and-files.md`, `efx-paint-solid-bristle/SKILL.md`, `efx-paint-emboss-light/SKILL.md`, and `aquarelleRecordState.tipClones.test.ts` (payload key list now includes `'solidPressureSize'` for the default `bristle-round` tip — Deviation 1, see Gaps Summary).

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/bristles.ts` | `packages/efx-watercolor/src/playground/brushes.ts` | `SURFACE_BRISTLE_RESPONSE_IDS` declared in the import-free leaf `bristles.ts`, imported by `brushes.ts` → `BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])` → `isSurfaceBristleResponse` | WIRED | `bristles.ts` L524 export (0 imports); `brushes.ts` L8 import, L377 derive, L394-396 predicate; pins `bristles.ts stays import-free` and `SURFACE_BRISTLE_RESPONSE_IDS is the eight surface responses, Pen 1B excluded` pass |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | `packages/efx-watercolor/src/playground/brushes.ts` | `resolveStrokeBrush` attach gate `solidPressureSize !== undefined && isSurfaceBristleResponse(base)`; `isSurfaceBristleResponseId` = `isSurfaceBristleResponse(presetFor(brushId))` | WIRED | L40 import, L215-217 attach, L247-249 id form; source pin asserts `isSurfaceBristleResponse(base)` count 1 and `isSolidResponseId` absent |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `packages/efx-watercolor/src/playground/brushBridge.ts` | `snapshotAquarelleRecord` gate `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)` → payload spread → `engineAdapter.ts` L505 → `buildBrushForStroke` L476 → `Brush.solidPressureSize` → `Engine.brushRadius` | WIRED | L56 import, L1719-1722 gate, L1764-1765 / L3233+3265 / L3547-3548 carry the field; `engineAdapter.ts` L505 `solidPressureSize: tool === 'lift' ? undefined : payload.solidPressureSize`; app record test 6 tests pass |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/bristles.ts` | `Engine.brushRadius` unchanged read `+ solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)`; `SOLID_RESPONSE_IDS` stays for `solidFilm` / `solidDig` | WIRED | L52 import, L3888-3893 call, L3891 fallback read; L4529/L4556 solid gates untouched; `ordered footprint on the REAL Engine.brushRadius` pin passes |
| `app/src/components/physic-paint/engine/aquarelleFootprint.ts` | `packages/efx-watercolor/src/playground/bristles.ts` | `aquarelleFootprintFor` (`solidPressureRadius`) and `aquarelleStrokeBand.ts` `paintRadiusDocFor` (`+ solidPressureRadius`) share the same export; live + stroke-selection wiring feeds the same values | WIRED | footprint L29 import / L208 call; band L67 import / L179 call; live brush `AquarelleCanvasLayer.tsx` L450 `solidPressureSize: aquarelleSolidTuning.value.pressureSize` (+ record spreads L762-763 / L893-894); band preview `aquarelleStrokeSelection.ts` L729-736 `stroke.solidPressureSize ?? aquarelleSolidTuning.value.pressureSize`; app pins 92 passed |

**Note:** `gsd_run query verify.key-links` returned `verified: false` / `detail: "Target not referenced in source"` for all 5 links (exit 1) — the verb looks for the literal `to` path text inside the `from` file, while these links are relative-import / self-file wirings with prose `via` descriptions. All five were verified manually against the source (above).

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `Engine.ts` `brushRadius` px addition | `b.solidPressureSize ?? this.solidTuning.pressureSize`, `this.stroke?.sizePr` | per-stroke recorded value (record gate → payload → engineAdapter → buildBrushForStroke) with the document tuning bag fallback; `sizePr` from raw pen sample | Yes (live signal / recorded payload / real pen pressure) | ✓ FLOWING |
| `aquarelleFootprintFor` cursor ring | `input.pressureSize`, `input.sizePressure` | `aquarelleStrokeSelection.ts` L729-736 / `AquarelleCanvasLayer.tsx` L450 (`aquarelleSolidTuning.value.pressureSize`) | Yes | ✓ FLOWING |
| `paintRadiusDocFor` stroke band | `pressureSize`, `pressure` | `buildStrokeBand` callers pass recorded `stroke.solidPressureSize ?? aquarelleSolidTuning.value.pressureSize` and the real stroke pressure | Yes | ✓ FLOWING |
| `aquarelleRecordState` per-stroke record | `aquarelleSolidTuning.value.pressureSize` | live signal gated by `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)` | Yes (signal read at capture time) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Dist gate behavior (8 surface ids non-zero; pen/watercolor/unknown 0; zero inputs 0; retirement) | `node --input-type=module -e "…import('./packages/efx-watercolor/dist/index.mjs')…"` | all 8 surface ids → `0.23148148148148148` = 500/(2·1080) at p 1; `pen`/`round`/`detail`/`flat`/`unknown` → 0; p=0 / amount=0 / h=0 → 0; `'isSolidResponseId' in exports: false`; `'isSurfaceBristleResponseId' in exports: true` | ✓ PASS |
| Package Pressure size pins (gate, attach, retirement, two laws combine, ordered real `Engine.brushRadius`) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts` | 3 files, 94 tests passed (23 + 37 + 34) | ✓ PASS |
| App ring / band / record / tipClones pins | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts` | 4 files, 92 tests passed (6 + 34 + 43 + 9) | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed, 1647 passed \| 8 skipped | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Full app suite | `pnpm --dir app exec vitest run` | 523 files passed; 2 failed files — `PhysicsPaintReferenceGhost.test.ts` (8) + `projectIoFailureDialog.test.ts` (1), both pre-existing, untouched by this diff, logged in `.planning/quick/261221-fte-.../deferred-items.md`; 11220 tests passed \| 1 skipped \| 96 todo | ✓ PASS (in-scope) — pre-existing, see Anti-Patterns |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| — (none declared or available) | `find scripts -path '*/tests/probe-*.sh'` → none; no probe path in PLAN/SUMMARY | The contract's probe bullet says: a pressure stroke on `bristle-round` at Pressure size 0 / 500 orders the footprint (cheap row if the probe supports it; else unit pins only). The medium-engine probe exposes no Pressure size row and its scenario lists are closed; the ordered-footprint unit pin on the real `Engine.brushRadius` (`ordered footprint on the REAL Engine.brushRadius: Gouache grows with the document Pressure size`) stands in per the contract's "else unit pins only" | N/A — unit pins only per contract |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| kwj-01 | 261221-kwj-01 | `solidPressureRadius` gate on the 8 surface responses + `SOLID_RESPONSE_IDS` untouched (solidFilm/solidDig) | ✓ SATISFIED | Truth 1; `solidPressureSize.test.ts` + `solidTuning.test.ts`; dist probe |
| kwj-02 | 261221-kwj-01 | Record + attach gates for the 8 + `isSolidResponseId` retired + Engine read unchanged / two laws combine | ✓ SATISFIED | Truth 2 + Truth 3; `brushBridge.test.ts`, `solidPressureSize.test.ts`, app record test; root-exports probe |
| kwj-03 | 261221-kwj-02 | App record gate + ring / band pins follow automatically | ✓ SATISFIED | Truth 2 + Truth 4; app 4 files / 92 tests |
| kwj-04 | 261221-kwj-03 | Skill docs updated + full gate matrix + SUMMARY with the 8 pending live UAT rows | ✓ SATISFIED | Truth 5; docs diff `f0b0b6011`; SUMMARY L260-269 |

**Orphaned requirements:** none — `.planning/REQUIREMENTS.md` maps no requirement ID to quick `261221-kwj` (quick-local IDs only, all four claimed by the plan).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` markers in any of the 21 changed files (scan clean); no `.skip(` / `.only(` in the touched test files; the only "not available" hit is the legit WebGL2 error string `Engine.ts:1102` | — | — |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | 448-449 | Stale comment above the live brush still says "the bridge attaches it to the Solid family only" (actual attach gate is unchanged and now uses `isSurfaceBristleResponse`) | ℹ️ Info | Wording only, non-functional; file untouched by this diff — optional follow-up |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failures (8 + 1) in files NOT modified by this phase | ℹ️ Info | Logged in `.planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/deferred-items.md`; not a phase gap |

### Human Verification Required

The 8 live Studio UAT rows from the spec's Acceptance table are pending (artist sign-off). None are code gaps; automation cannot judge the visible stroke growth, pointer feel or replay parity on the artist's own script.

#### 1. Gouache (bristle-round), pen pressure, Pressure size 0 vs 500
**Test:** Studio, Gouache brush, pen pressure strokes at Pressure size 0 and at 500.
**Expected:** The stroke grows by up to 500 px at full pressure with the new value (on top of the taper); 0 = the taper only.
**Why human:** Artist live Studio visual check — unit pins prove the law, not the visible stroke.

#### 2. Acrylic / Impasto soft / Impasto hard / Chalk / Fiber soft
**Test:** Pen-pressure stroke with each of the five remaining surface responses.
**Expected:** Same law on each — the stroke grows by up to the Pressure size at full pen pressure on top of the preset taper.
**Why human:** Artist live Studio visual check on the remaining surface responses.

#### 3. Solid Bristle / Solid paint
**Test:** Pen-pressure stroke with Solid Bristle and Solid paint.
**Expected:** Unchanged (they already had it).
**Why human:** Live visual regression check against the shipped Solid look.

#### 4. Cursor ring on Gouache with Pressure size 500, pen
**Test:** Hover/press a pen over the Gouache canvas with Pressure size 500.
**Expected:** The ring matches the grown footprint (preview = render).
**Why human:** Live canvas interaction — the ring is only visible with a real pen.

#### 5. Mouse on Gouache
**Test:** Mouse/trackpad stroke on Gouache.
**Expected:** No addition (base only) — unchanged.
**Why human:** Live pointer check.

#### 6. Pen 1B / Watercolor brushes
**Test:** Pen-pressure stroke with Pen 1B and with Watercolor brushes.
**Expected:** Unchanged (no addition).
**Why human:** Live visual regression check on the excluded responses.

#### 7. Change the Pressure size row with strokes already painted
**Test:** Paint strokes with pen pressure, then change the Pressure size row.
**Expected:** They keep their recorded footprint — no re-render (the debug-fix law holds for all 8).
**Why human:** Live session behavior across open layers.

#### 8. Re-render / reopen / replay
**Test:** Re-render, reopen the document, and replay a recorded script.
**Expected:** Per-stroke `solidPressureSize` replays exactly.
**Why human:** Replay parity on a user-side recorded script.

### Gaps Summary

No gaps. All five must-have truths, all 15 artifacts and all 5 key links were verified against the actual code at HEAD `f0b0b6011` (not just the SUMMARY): the gate swap to `SURFACE_BRISTLE_RESPONSE_IDS` (8 surface responses, leaf `bristles.ts` stays import-free), the derived `BRISTLE_RESPONSE_IDS` in `brushes.ts`, the attach gate (`isSurfaceBristleResponse(base)`) and record gate (`isSurfaceBristleResponseId`), the retirement of `isSolidResponseId` (absent from source, `brushBridge.ts` and the root export), the untouched `SOLID_RESPONSE_IDS` (still gating `solidFilm`/`solidDig`), the unchanged `Engine.brushRadius` read with the two laws combining (proven by the ordered-footprint pin on the real engine), the ring and band inheriting the addition through the same package export, the updated pins, the skill docs and the SUMMARY's 8 pending live UAT rows. Re-run gates: focused package 3 files / 94 passed, focused app 4 files / 92 passed, full package 67 files / 1647 passed | 8 skipped, package `check` exit 0, app `tsc --noEmit` exit 0; the full app suite's only 2 failing files are pre-existing and unrelated (untouched files, logged in the prior quick's `deferred-items.md`).

Deviation 1 (executor, accepted): `aquarelleRecordState.tipClones.test.ts` payload key list now includes `'solidPressureSize'` — the default tip `bristle-round` is a surface response so the payload carries the field; the clone feature still adds no key. This is the intended law, not a stub or scope change.

The phase exits as `human_needed` because the contract's 8 Acceptance rows are live artist UAT items that remain pending.

---

_Verified: 2026-12-21T14:30:38Z_
_Verifier: Claude (gsd-verifier)_
