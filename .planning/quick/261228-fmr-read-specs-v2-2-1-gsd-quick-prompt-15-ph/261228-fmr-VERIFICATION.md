---
phase: 261228-fmr
verified: 2026-12-28T12:24:48Z
status: human_needed
score: 4/6 must-haves verified
covered_files: [
  ".claude/skills/efx-paint-auto-color/SKILL.md",
  ".claude/skills/efx-paint-photo-placement/SKILL.md",
  ".claude/skills/efx-studio-paint/SKILL.md",
  ".planning/quick/261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph/261228-fmr-PLAN.md",
  ".planning/quick/261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph/261228-fmr-SUMMARY.md",
  "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx",
  "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.ts",
  "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx",
  "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts",
  "app/src/components/physic-paint/view/aquarelleAutoColor.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.test.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.ts",
  "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts",
  "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts",
  "app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts",
  "app/src/components/sidebar/ForegroundBackgroundSwatch.tsx",
  "app/src/stores/aquarelleBrushResponses.ts",
  "packages/efx-watercolor/src/adapter/engineAdapter.ts",
  "packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts",
  "packages/efx-watercolor/src/bake/aquarelleBake.ts",
  "packages/efx-watercolor/src/engine/deposit.ts",
  "packages/efx-watercolor/src/engine/fluid.test.ts",
  "packages/efx-watercolor/src/payload/codec.test.ts",
  "packages/efx-watercolor/src/payload/toStudioStroke.test.ts",
  "packages/efx-watercolor/src/payload/toStudioStroke.ts",
  "packages/efx-watercolor/src/playground/Engine.ts",
  "packages/efx-watercolor/src/playground/blender.test.ts",
  "packages/efx-watercolor/src/playground/edgeRidge.test.ts",
  "packages/efx-watercolor/src/playground/photoPrint.test.ts",
  "packages/efx-watercolor/src/playground/scattering.test.ts",
  "packages/efx-watercolor/src/playground/shaders.ts",
  "packages/efx-watercolor/src/playground/solidMarker.test.ts"
]
covered_digest: "v5:sha256:7b3fdbd3501a7d1002b5f431502197016bdb2768381d9f30ea358afaa1602b9b"
behavior_unverified: 2
overrides_applied: 0
behavior_unverified_items:
  - truth: "Photo reveal is a photo-print stroke: while aquarellePhotoRevealEnabled is ON and the active tool is not lift, a Medium (surface-bristle) stroke deposits the frame's photo-base pixel through the shipped tip shape, pressure dynamics and relief; pressure scales the print alpha continuously (opaque at full pressure); no photo pixel or no placement deposits nothing (no Blend fallback)."
    test: "In the live Studio on a frame with a photo placement, paint over it, toggle photo reveal (R), brush with a Medium response and vary pen pressure light to full; then brush over blank paper and on a frame with no photo placement."
    expected: "Printed photo pixels appear where the brush passes with the Medium tip shape and relief; light pressure is faint/translucent, full pressure opaque; blank paper stays blank; a placement-less frame deposits nothing (no crash, no Blend fallback)."
    why_human: "The print law is GPU shader code (uPrintA/uPrintB gathers/consumers); vitest has no WebGL2, photoPrint.test.ts is a source-literal pin, and no probe scenario exercises photoPrint — only the live app can confirm rendered pixels. Confirms SPEC rows 1-4."
  - truth: "Live = committed: the live print reads the frame's photo base raster (placement-only) through the new engine photo-base channel; the channel is gated by the record (reveal ON or the frame's script holding a recorded photoPrint stroke), never by the session-only reveal signal alone, and both live and bake supply the cumulative photo placements preceding the stroke in payload order; undo/redo, leave-reopen and the Play Script bake replay the recorded photoPrint stroke identically."
    test: "Paint a photo-reveal stroke in the live Studio, undo/redo it, close and reopen the project, then run Play Script bake for the same frame; also two reveal strokes separated by a later photo placement."
    expected: "The reveal stroke replays with the same photo pixels and transparency in all paths — live equals committed; each stroke replays against its own cumulative placement set."
    why_human: "syncPhotoBase is source-pinned only (aquarelleLayerContract.test.ts) and the bake seam is unit-tested with stub seams (aquarelleBake.photoBase.test.ts); the end-to-end live raster decode -> engine channel -> reopen -> bake replay needs the running WebGL app with a real photo file. Confirms SPEC row 7."
human_verification:
  - test: "Behavior-unverified invariant — on a frame with a photo placement, paint over it, toggle photo reveal (R), brush with a Medium response at light then full pen pressure; then brush over blank paper and on a frame with no placement"
    expected: "Printed photo pixels appear where the brush passes with the Medium tip shape and relief; light pressure faint/translucent, full pressure opaque; blank paper stays blank; a placement-less frame deposits nothing (no crash, no Blend)"
    why_human: "GPU shader print law (uPrintA/uPrintB); vitest has no WebGL2, photoPrint.test.ts is a source pin, no probe scenario exercises photoPrint — maps to SPEC rows 1-4"
  - test: "Behavior-unverified invariant — paint a reveal stroke live, undo/redo, close and reopen, then Play Script bake; two reveal strokes separated by a later placement"
    expected: "The reveal stroke replays identically in every path — live = committed; cumulative placements per stroke"
    why_human: "syncPhotoBase is source-pinned only and the bake seam is unit-tested with stub seams; end-to-end replay needs the running WebGL app — maps to SPEC row 7"
  - test: "SPEC row 1 — photo placement on the frame; paint over it; toggle photo reveal (R) and brush with the Medium response"
    expected: "the photo's pixels come back where the brush passes — the photo, not colour pixels; the tip shape and the paint's relief are there"
    why_human: "live pen gesture over a placed photo on the canvas — artist UAT"
  - test: "SPEC row 2 — light pen pressure vs full pen pressure in photo reveal"
    expected: "the printed photo is faint / translucent at light pressure and opaque at full pressure"
    why_human: "live pen pressure on the tablet"
  - test: "SPEC row 3 — photo reveal over blank paper / far from the photo"
    expected: "nothing is deposited — blank stays blank"
    why_human: "live canvas content under the pointer"
  - test: "SPEC row 4 — photo reveal on a frame without a photo placement"
    expected: "nothing is deposited (no crash, no Blend)"
    why_human: "live run on a frame with no placement"
  - test: "SPEC row 5 — toggle photo reveal off (R again)"
    expected: "back to paint mode as before — the brush lays pigment again (Auto-color as it was)"
    why_human: "live paint-mode restoration on the canvas"
  - test: "SPEC row 6 — while in photo reveal, switch Auto-color ON (the Auto-color button / menu)"
    expected: "back to paint mode — photo reveal is off"
    why_human: "live button / menu interaction and the visible mode cue"
  - test: "SPEC row 7 — undo / redo, leave-reopen, Play Script bake"
    expected: "the reveal stroke replays identically — live = committed"
    why_human: "end-to-end live-vs-committed visual replay in the app"
  - test: "SPEC row 8 — rail FG/BG thumb in each colour source"
    expected: "manual = the FG colour square; Auto-color canvas = Pipette orange; Auto-color photo = Image orange; Photo reveal = ImagePlus sky; pick a colour -> back to the FG colour square"
    why_human: "live visual readout of the rail thumb (vnode tests pin the icon/colour/title choice; artist confirms the look)"
  - test: "SPEC row 9 — Auto-color menu in photo reveal"
    expected: "the Photo reveal toggle is checked; the Auto-color row and its options are disabled; toggle it off -> the menu state returns as before"
    why_human: "live menu interaction and the visible disabled styling"
  - test: "SPEC row 10 — mode OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical"
    why_human: "live regression session after reveal use (probe compares + baselines already prove the automated half)"
---

# Quick Task 261228-fmr: Photo reveal print + colour-source thumb + Auto-color menu reveal toggle — Verification Report

**Task Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-15-photo-reveal-print-colour-modes.md and implement it exactly — (1) photo-reveal photo-print law: while `aquarellePhotoRevealEnabled` is ON the active Medium stroke deposits the photo placement's own pixel (the frame's photo base raster) through the shipped tip shape/pressure/relief; pressure scales the print's transparency; no photo pixel or no placement → nothing; recorded so undo/redo, leave-reopen and Play Script bake replay identically (live = committed); existing records and baselines byte-identical. (2) colour-source thumb: the rail FG/BG swatch shows the active source (FG colour = manual; Lucide Pipette = Auto-color canvas; Image = Auto-color photo; ImagePlus sky = Photo reveal), manual colour pick returns to manual colour. (3) Auto-color menu: a Photo reveal (R) toggle row, checked in reveal, Auto-color row disabled while reveal is on, persisted pref untouched. Shortcuts help unchanged; skill docs updated.
**Verified:** 2026-12-28T12:24:48Z
**Status:** human_needed
**Re-verification:** No — initial verification

Commits verified: `313744998` (Task 1 — 15 files, +1092 / −62), `28c2aafd3` (Task 2 — 13 files, +457 / −95), `dfaeefcf7` (Task 3 — 9 files, +628 / −48); full task diff `f2174405f..HEAD` = 38 files (+2488 / −205, including the two PLAN revision commits `f9b10cb20` / `6a60ce0e7`). `261228-fmr-SUMMARY.md` is on disk untracked (the orchestrator commits it in Step 8); working tree otherwise clean.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Photo reveal is a photo-print stroke: while aquarellePhotoRevealEnabled is ON and the active tool is not lift, a Medium (surface-bristle) stroke deposits the frame's photo-base pixel through the shipped tip shape, pressure dynamics and relief; pressure scales the print alpha continuously (opaque at full pressure); no photo pixel or no placement deposits nothing (no Blend fallback). | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `packages/efx-watercolor/src/playground/Engine.ts`: `Tool` union adds `'photoPrint'` (94), `STROKE_LABEL` 621, `dabPhotoPrint` 856/5272, `case 'photoPrint'` 5281, print guard 5287 (`this.dabPhotoPrint && (!isSurfaceBristleResponse(this.brush) \|\| !this.photoPrintBound())` breaks — placed above the Blend guard, so no Blend fallback), `printGatherProgram` 6405-6436, `gatherProgram` print branch 6453, `bindGather` binds `uPrintA`/`uPrintB` on units 14/15 (6836-6840) and forces `uSmear` 0 (6778), `photoPrintBound()` 2646-2647 (`photoBaseTarget !== null`), `setPhotoBase` 2738-2760 (`convertPhotoBase` 2686-2697, `releasePhotoBasePair` 2700-2705), spacing 5258-5259. `shaders.ts`: extended gather `float shape;` 1882, `g.shape = clamp(body * dryEdge * alongFade * trailSupport, 0.0, 1.0)` 2124, `if (uTipMix > 0.0) g.shape *= tipMask(uv);` 2179; `BRISTLE_PRINT_UNIFORMS` + 4 print gathers 2234-2238; `PRINT_ALPHA` 4547-4548 (`clamp(g.shape, 0.0, 1.0) * clamp(uPressure, 0.0, 1.0) * step(1.0 / 255.0, texture(uPrintB, vUv).a)` — white photo pixel → alpha 0 in `pigmentFromDisplayGLSL`, `spectral.ts` 229-266); `photoPrintDeposit` 4555-4560, `photoPrintCover` 4562-4567, 12 print consumers 4569-4586, `baseCanvasFS` 4617. `photoPrint.test.ts` (489 lines, 21 tests pass) is a **source-scan pin** (its own comment: vitest has no WebGL2); no probe scenario exercises `photoPrint` (grep over `packages/efx-watercolor/probe/` empty; no print baseline exists). Code present and wired; rendered pixels/deposition unexercised — see Human Verification (invariant 1; SPEC rows 1-4). |
| 2 | Live = committed: the live print reads the frame's photo base raster (placement-only) through the new engine photo-base channel; the channel is gated by the record (reveal ON or the frame's script holding a recorded photoPrint stroke), never by the session-only reveal signal alone, and both live and bake supply the cumulative photo placements preceding the stroke in payload order; undo/redo, leave-reopen and the Play Script bake replay the recorded photoPrint stroke identically. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `app/src/components/physic-paint/view/aquarelleRecordState.ts`: `aquarelleStrokeTool()` 864-868 returns `'photoPrint'` under reveal unless lift; `aquarelleStrokeParams()` 871-873 returns live `aquarelleParams.value` (`PHOTO_REVEAL_BLEND_PARAMS` deleted); cumulative selectors `getAquarellePhotoEventsBefore` 3871-3878 and `getAquarellePhotoPrintStrokesForFrame` 3887-3896 (executed in `aquarelleRecordState.test.ts`, 19 passed). `AquarelleCanvasLayer.tsx`: `syncPhotoBase` 1225-1262 (called at mount 1263 and tick 1631) — gate `reveal ? 'reveal' : printStrokes.length > 0 ? 'script' : 'off'`, key `frame:gate:revision:version:WxH`, placements `getRecordedAquarellePhotoEvents()` under reveal else `getAquarellePhotoEventsBefore(last print stroke)`, raster via `createAquarellePhotoBaseRaster` (`physicPaintStore.getReferenceSourceBytes` → `getDecodedImage`), `engine.setPhotoBase(...)`; never `getAquarellePhotoEventsForFrame` / `underlayUrlRef` / `setUnderlay` (source pins in `aquarelleLayerContract.test.ts`, 37 passed). Bake seam `aquarelleBake.ts`: `setPhotoBase` 653, fail-closed precondition `'photoBaseRaster needs the setPhotoBase adapter seam'` 676-679 / legacy 1452-1453, clears 697 / 1277 / 1490, per-stroke bind `bindPhotoBase` 1093-1106 + legacy 1542-1543, `photoBaseBeforeStroke` snapshot map 966-986, ReplayState `photoBase` 1081/1286 — executed by `aquarelleBake.photoBase.test.ts` (17 tests pass, stub seams: bind order, cumulative snapshot, clears, fail-closed). `syncPhotoBase` itself is source-pinned only and the end-to-end live/reopen/bake replay identity needs the running WebGL app — see Human Verification (invariant 2; SPEC row 7). |
| 3 | A reveal stroke records tool 'photoPrint' (via aquarelleStrokeTool), validated fail-closed by the payload codec, the Roto script schema and AQTL (v15, tool code 5); every non-reveal record and every existing probe baseline stays byte-identical. | ✓ VERIFIED | `aquarelleRecordState.ts` 864-868 → `snapshotAquarelleRecord` uses `aquarelleStrokeTool()` (1905); `AquarelleTool` / `AQUARELLE_TOOLS` append `'photoPrint'` (`toStudioStroke.ts` 74, 77-83); `PAYLOAD_TOOL_TO_ENGINE.photoPrint = 'photoPrint'` (`engineAdapter.ts` 224), `engineToolForAquarelleTool` 235; `ENGINE_TOOLS` append + CPU-oracle `case 'photoPrint':` no-op arm (`deposit.ts` 51-56, 431); AQTL v15 `SCRIPT_TIMELINE_BINARY_VERSION = 15` (`scriptTimelineCodec.ts` 203), read set includes 15 (225), `TOOL_NAMES` index 5 `'photoPrint'` (331), `TOOL_CODE_BY_NAME.photoPrint = 5` (339), writer 840, reader 1385, version check 1699, tool-membership fail-closed check 1936; v14 still decodes, unknown code fails closed; `saveBrushResponse` refuses `'photoPrint'` (`aquarelleBrushResponses.ts` 358); selection row maps `photoPrint` → `'brush'` (`aquarelleStrokeSelection.ts` 564); `handleVectorCommit` records `tool: snap.tool` (`AquarelleCanvasLayer.tsx` 809). Executed: `scriptTimelineCodec.test.ts` 84 + `.photo` 30 + `.colorStops` 8, `studioScriptSnapshotCodec.test.ts` 34, `physicsPaintRotoScriptSchema.test.ts` 55, `aquarelleStrokeSelection.test.ts` 130, `toStudioStroke.test.ts` 36, `codec.test.ts` 47, `blender.test.ts` 35, `engine/fluid.test.ts` 17 — all pass. Baselines: `git diff f2174405f..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` empty; `git status --porcelain -- .../baselines` empty; all 4 probe compares PASS 12/12 fields equal (see Probe Execution). |
| 4 | The rail FG/BG swatch shows the active colour source: FG colour (manual), Lucide Pipette #f59e0b (Auto-color canvas), Image #f59e0b (Auto-color photo), ImagePlus #38bdf8 (Photo reveal); a manual colour pick clears reveal. | ✓ VERIFIED | `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx`: narrow signal reads 41-43 (`aquarelleAutoColorEnabled` / `aquarelleAutoColorSource` / `aquarellePhotoRevealEnabled`), `colorSource: manual \| canvas \| photo \| reveal` 44-50 (precedence reveal > Auto-color: source `photo` → `photo`, else `canvas`; else `manual`), `sourceIcon` 81-88 (`Pipette` #f59e0b / `Image` #f59e0b / `ImagePlus` #38bdf8, size 16, aria-hidden), `data-color-source` 117, manual = FG colour square 120-121, icon states = `#1f2937` flex chip 122-127, mode titles 133-141 (`Photo reveal — press R to return to paint`); BG square (title 108) and the `MiniColorPickerPopover` mount 149-157 unchanged. Manual pick exit: `handleManualColorChanged` (`PhysicsPaintStudio.tsx` 2836-2839) calls `deactivateAquarelleAutoColorForManualPick()` (on the rail as `onActiveColorChanged: handleManualColorChanged`, 8177) and `deactivateAquarelleAutoColorForManualPick` clears reveal FIRST (`aquarelleAutoColor.ts` 152-157) before the Auto-color early return; `setAquarelleAutoColorEnabled(true)` clears reveal before its early return (58). Executed: `ForegroundBackgroundSwatch.test.ts` 8 passed (renders the component and walks vnodes for every state, precedence, BG state and picker targets), `aquarelleAutoColor.test.ts` 22 passed (incl. deactivate reveal-first + persisted prefs untouched). |
| 5 | The Auto-color menu has a Photo reveal (R) toggle row under the Auto-color row; while reveal is ON the Auto-color row and its options render disabled and the stored Auto-color state is preserved. | ✓ VERIFIED | `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx`: the Photo reveal row (152-162) sits directly under the Auto-color checkbox row (138-151); `checked={reveal}` (155), `disabled={disabled}` (156), `onChange={() => toggleAquarellePhotoReveal()}` (157-159) — never persists, never closes the menu; reveal-gated disabled law: Auto-color checkbox `disabled={disabled \|\| reveal}` (142), grid px buttons (170), source buttons (193), `SliderStepper` (213); `effectiveSource` still renders the stored marks (75, 188-189). Stored state preserved: reveal is a session signal (`aquarelleAutoColor.ts` 64-83, never in `persistAquarelleAutoColor` 185-195 which writes only `{ enabled, gridPx, source, resamplePx }`). Executed: `PhysicsPaintAutoColorButton.test.ts` 23 passed (reveal row, disabled law, no-persist, menu stays open). |
| 6 | The three skill docs record the photo-print law, the colour-source thumb states and the menu toggle; the 10 SPEC UAT rows stand PENDING in the SUMMARY. | ✓ VERIFIED | `.claude/skills/efx-studio-paint/SKILL.md` (Blend entry photo-print update), `.claude/skills/efx-paint-photo-placement/SKILL.md` (`## Photo reveal mode + hold-to-peek (quick 261227-qi8; photo print 261228-fmr)` — photo-print law, colour-source thumb, menu toggle), `.claude/skills/efx-paint-auto-color/SKILL.md` (reveal section + Seams row) — keyword greps pass. Shortcuts help unchanged: `physicsPaintShortcutsHelp.ts` 54-55 (`R` = Toggle photo reveal, `H` = Hold to show photo); the file is not in `git diff --name-only f2174405f..HEAD` (grep for shortcut/help: no match, exit 1). `261228-fmr-SUMMARY.md` lines 336-354: the 10 SPEC acceptance rows, all **PENDING**, line 353 `Live UAT status: PENDING (10/10 rows)` — none marked done. SUMMARY untracked on disk (orchestrator commits it in Step 8). |

**Score:** 4/6 truths verified (2 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | exists and passes | ✓ VERIFIED | 489 lines; 21 tests pass (`pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts`); source-scan pins of the print law (vitest has no WebGL2) |
| `packages/efx-watercolor/src/playground/Engine.ts` | declares Tool member 'photoPrint' and public setPhotoBase | ✓ VERIFIED | `Tool` union line 94 `'brush' \| 'water' \| 'blender' \| 'lift' \| 'photoPrint'`; `setPhotoBase` 2738-2760; `photoPrintBound()` 2646; `case 'photoPrint'` 5281, guard 5287; `printGatherProgram` 6405-6436, branch 6453; `uPrintA`/`uPrintB` 6836-6840 |
| `packages/efx-watercolor/src/playground/shaders.ts` | exports the 12 print consumer shaders and 4 print gathers | ✓ VERIFIED | `BRISTLE_PRINT_UNIFORMS` + 4 print gathers 2234-2238 (extended gather `float shape;` 1882, `g.shape` 2124, tip mask 2179); `photoPrintDeposit` 4555-4560, `photoPrintCover` 4562-4567, 12 print consumers 4569-4586; `PRINT_ALPHA` 4547-4548; `baseCanvasFS` 4617 |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | renders Pipette / Image / ImagePlus by colour source | ✓ VERIFIED | `sourceIcon` 81-88 (Pipette #f59e0b, Image #f59e0b, ImagePlus #38bdf8, size 16); `data-color-source` 117; derivation 44-50; titles 133-141 |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | carries the Photo reveal toggle row | ✓ VERIFIED | 152-162 (`checked={reveal}`, `disabled={disabled}`, `onChange` → `toggleAquarellePhotoReveal`); disabled law 142, 170, 193, 213 |
| `.planning/quick/261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph/261228-fmr-SUMMARY.md` | lists the 10 UAT rows PENDING | ✓ VERIFIED | lines 336-354: 10-row table all PENDING; line 353 `PENDING (10/10 rows)`; untracked on disk — orchestrator commits |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | gatherProgram print branch selects the print gather/consumer programs; bindGather binds uPrintA/uPrintB | WIRED | `gatherProgram` print branch 6453 → `printGatherProgram` 6405-6436; `bindGather` 6836-6840 binds `uPrintA` unit 14 / `uPrintB` unit 15 (`BRISTLE_PRINT_UNIFORMS` 2234-2238); the 12 consumers 4569-4586 reference the extended gather |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `packages/efx-watercolor/src/playground/Engine.ts` | `syncPhotoBase` → `engine.setPhotoBase(createAquarellePhotoBaseRaster(...))` | WIRED | `syncPhotoBase` 1225-1262 (mount 1263, tick 1631): gate + key `frame:gate:revision:version:WxH` + placement-only raster; `engine.setPhotoBase` via adapter interface 391 / impl 797-799 → `Engine.ts` 2738; never the underlay path (contract pins in `aquarelleLayerContract.test.ts`) |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | `aquarelleStrokeTool()` returns 'photoPrint' → `TOOL_CODE_BY_NAME.photoPrint = 5` (AQTL v15) | WIRED | `aquarelleStrokeTool` 864-868 → `snapshotAquarelleRecord` 1905; `TOOL_NAMES` 331 / `TOOL_CODE_BY_NAME.photoPrint = 5` 339; writer 840 / reader 1385; version 15 (203, 225, 1699); membership check 1936; round-trip tests pass |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | `aquarelleAutoColorEnabled` / `aquarelleAutoColorSource` / `aquarellePhotoRevealEnabled` reads | WIRED | imports 5-9; reads 41-43; derivation 44-50; `ForegroundBackgroundSwatch.test.ts` 8 passed |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | `toggleAquarellePhotoReveal` + reveal-gated disabled rows | WIRED | import 54; row 152-162 calls `toggleAquarellePhotoReveal()` (`aquarelleAutoColor.ts` 81-83); `disabled \|\| reveal` at 142 / 170 / 193 / 213; `PhysicsPaintAutoColorButton.test.ts` 23 passed |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `ForegroundBackgroundSwatch.tsx` | `autoColorOn`, `autoColorSource`, `photoReveal` → `colorSource` | live signals `aquarelleAutoColorEnabled` / `aquarelleAutoColorSource` / `aquarellePhotoRevealEnabled` written by the Auto-color menu, the R toggle and the manual-pick deactivation | Yes — live signal state, no literal | ✓ FLOWING |
| `PhysicsPaintAutoColorButton.tsx` | `reveal`, `enabled`, `gridPx`, `source`, `resamplePx` | live signals from `aquarelleAutoColor.ts`; reveal via `toggleAquarellePhotoReveal` | Yes — live state | ✓ FLOWING |
| Engine photo-print channel | `uPrintA` / `uPrintB` photo base | `syncPhotoBase` → `createAquarellePhotoBaseRaster(placements)` → decoded photo bytes (`physicPaintStore.getReferenceSourceBytes` → `getDecodedImage`) → `engine.setPhotoBase` → `convertPhotoBase` → `uPrintA`/`uPrintB` units 14/15 → print consumers | Yes at the data-source layer (cumulative placement records + decoded bytes; pending decode → null); GPU consumption unexercised at runtime | ✓ FLOWING (record/raster level) — runtime consumption is behavior-unverified |
| `AquarelleCanvasLayer` `syncPhotoBase` | placements / gate / key | `getRecordedAquarellePhotoEvents()` / `getAquarellePhotoEventsBefore(last print stroke)`; `getAquarellePhotoPrintStrokesForFrame(frame)`; key `frame:gate:revision:version:WxH` | Yes — real record state, no static fallback | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package touched-area batch — photoPrint law pins, shipped-engine regression pins (blender, edgeRidge, scattering, solidMarker), bake photoBase seam, payload codec + toStudioStroke, engine CPU oracle | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/blender.test.ts src/playground/edgeRidge.test.ts src/playground/scattering.test.ts src/playground/solidMarker.test.ts src/bake/aquarelleBake.photoBase.test.ts src/payload/toStudioStroke.test.ts src/payload/codec.test.ts src/engine/fluid.test.ts` | 9 files, 324 passed (photoPrint 21, blender 35, edgeRidge 26, scattering 67, solidMarker 58, bake photoBase 17, toStudioStroke 36, codec 47, engine/fluid 17) | ✓ PASS |
| App touched-area batch — auto-color state, record-state selectors, selection mapping, menu toggle, swatch thumb, codec v15 round-trips, snapshot, Roto schema, canvas-layer contract | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/aquarelleRecordState.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/sidebar/ForegroundBackgroundSwatch.test.ts src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts` | 11 files, 450 passed (autoColor 22, recordState 19, strokeSelection 130, AutoColorButton 23, Swatch 8, codec 84, colorStops 8, photo 30, snapshot 34, Roto schema 55, layerContract 37) | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Baselines untouched | `git diff --name-only f2174405f..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines` and `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty (no output) | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| photo-blend | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-blend --scenario photo-blend` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-blend` | PASS — all 12 fields equal vs baseline (512x512; digests 2ef0cde0 / 72bd70df / 97c0dc09 / 44e9fa5b) | ✓ PASS |
| blender | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` | PASS — all 12 fields equal vs baseline (digests 1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb) | ✓ PASS |
| neutral-identity | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | PASS — all 12 fields equal vs baseline (256x256; digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d) | ✓ PASS |
| watercolor-50 | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50` | PASS — all 12 fields equal vs baseline (1080x1080; digests 2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f) | ✓ PASS |

Probe runs were executed by the verifier in this pass (headless Chrome WebGL2); afterwards `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` stayed empty. No probe scenario exercises `photoPrint` (grep over the probe directory is empty; no print baseline exists) — nothing to compare for the new tool.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `packages/efx-watercolor/src/playground/photoPrint.test.ts` | fmr-01 | 21 | 0 | No | Value — source-literal pins of the print gather shape, print alpha, 12 consumers, guards, constants | PASS — source-scan only (vitest has no WebGL2); rendered-pixel proof is live UAT (SPEC rows 1-4) |
| `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` | fmr-02 | 17 | 0 | No | Behavioral — executes the bake through stub seams (bind order, cumulative snapshot, clears, fail-closed precondition) | PASS |
| `packages/efx-watercolor/src/playground/blender.test.ts` | fmr-03/04 | 35 | 0 | No | Value/Behavioral | PASS |
| `packages/efx-watercolor/src/payload/toStudioStroke.test.ts` + `codec.test.ts` | fmr-03 | 36 + 47 | 0 | No | Behavioral — payload round-trip + fail-closed membership | PASS |
| `app/src/components/physic-paint/performance/scriptTimelineCodec*.test.ts` (84 + 8 + 30) + `studioScriptSnapshotCodec.test.ts` (34) + `physicsPaintRotoScriptSchema.test.ts` (55) | fmr-03 | 84/8/30/34/55 | 0 | No | Behavioral — encode → decode round-trips, v14 readable, unknown code fails closed | PASS |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts` | fmr-05 | 8 | 0 | No | Behavioral — executes the component, walks vnodes for every colour-source state, precedence, BG state, picker targets and FG/BG pick writes | PASS |
| `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` | fmr-05 | 22 | 0 | No | Behavioral — real signals; deactivate reveal-first, persisted prefs untouched | PASS |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` | fmr-06 | 23 | 0 | No | Behavioral — executes the component vnode for the reveal row, disabled law, no-persist, menu stays open | PASS |
| `app/src/components/physic-paint/view/aquarelleRecordState.test.ts` | fmr-02 | 19 | 0 | No | Behavioral — executes the routing helpers + cumulative selectors | PASS |
| `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` | fmr-02 | 37 | 0 | No | Existence/source pins — `syncPhotoBase` call site, gate/key, no underlay path | PASS — source-scan; runtime replay is live UAT (SPEC row 7) |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0 — `photoPrint.test.ts` pins literal strings from the imported shader source, not generated expected values; no capture/generate/baseline script in the new test files.
**Insufficient assertions:** 0 blockers — the two source-scan suites pin the formula text; their runtime proof is delegated to the live UAT rows and recorded as the two behavior-unverified truths.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| fmr-01 | Task 1 | photo-print engine law (shape/relief/pressure alpha/no-photo-no-deposit/no Blend fallback) | ✓ SATISFIED (automated) — rendering is live UAT | `photoPrint.test.ts` (21 pass); `aquarelleBake.photoBase.test.ts` (17); `codec.test.ts` (47); 4 probe compares PASS, baselines byte-identical; live rendering = SPEC rows 1-4 PENDING |
| fmr-02 | Task 1 §8/§12 + Task 2 §4/§6 | photo base source + live = committed (engine channel + bake seam + cumulative selectors + record-gated live syncPhotoBase) | ✓ SATISFIED (automated) — replay is live UAT | `aquarelleBake.photoBase.test.ts` (17 pass); `aquarelleRecordState.test.ts` (19 pass, selectors); `aquarelleLayerContract.test.ts` (37 pass, syncPhotoBase pins); end-to-end replay = SPEC row 7 PENDING |
| fmr-03 | Task 1 §10 + Task 2 §1-§6 | recorded identity (photoPrint payload + AQTL v15 + routing + selection + vector-commit record path) | ✓ SATISFIED | `scriptTimelineCodec*.test.ts` (84 + 8 + 30), `studioScriptSnapshotCodec.test.ts` (34), `physicsPaintRotoScriptSchema.test.ts` (55), `aquarelleRecordState.test.ts` (19), `aquarelleStrokeSelection.test.ts` (130), `aquarelleLayerContract.test.ts` (37), `blender.test.ts` (35), `toStudioStroke.test.ts` (36), `engine/fluid.test.ts` (17) |
| fmr-04 | Task 1 + Task 3 gates | byte-identical existing records/baselines (shipped shaders untouched, moved pins only) | ✓ SATISFIED | 4 probe compares PASS (12/12 fields equal each); `git diff f2174405f..HEAD -- .../baselines` empty; `photoPrint.test.ts` neutral-gather + shipped-consumer pins; existing-engine test batch 324 passed |
| fmr-05 | Task 3 §1-§2 | colour-source thumb + manual-pick exit | ✓ SATISFIED | `ForegroundBackgroundSwatch.test.ts` (8 pass); `aquarelleAutoColor.test.ts` (22 pass, deactivate reveal-first); Studio wiring `onActiveColorChanged: handleManualColorChanged` (`PhysicsPaintStudio.tsx` 8177, `handleManualColorChanged` 2836-2839) |
| fmr-06 | Task 3 §3 | Auto-color menu Photo reveal toggle + disabled law | ✓ SATISFIED | `PhysicsPaintAutoColorButton.test.ts` (23 pass) |
| fmr-07 | Task 3 §4 | skill docs | ✓ SATISFIED | three SKILL.md files changed in `dfaeefcf7`; keyword greps pass |
| fmr-08 | Task 3 §5-§6 | gate set + SUMMARY with the 10 UAT rows PENDING | ✓ SATISFIED | this report's Behavioral Spot-Checks + Probe Execution; `261228-fmr-SUMMARY.md` lines 336-354 list 10 rows PENDING |

Quick task — no `REQUIREMENTS.md` phase mapping applies; requirement IDs come from the PLAN frontmatter (`fmr-01`..`fmr-08`). SPEC acceptance rows 1-10 are live UAT (human) — PENDING, listed under Human Verification Required.

Decision Coverage: skipped — no CONTEXT.md in the phase directory (no `<decisions>` block to check).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | Debt-marker gate: `git diff f2174405f..HEAD` grep for `TBD` / `FIXME` / `XXX` | — | No added matches — clean |
| — | — | Skipped-test scan on the new/modified test files (`it.skip`, `describe.skip`, `test.skip`, `xit`, `xdescribe`, `xtest`, `.pending`, `it.todo`, `test.todo`, `@pytest.mark.skip`, `#[ignore]`) | — | No matches — clean |
| — | — | Circular-test scan (`writeFileSync` / `writeFile` in the new test files) | — | No matches — clean |
| — | — | Stub scan on the changed source files | — | No stub, placeholder or hollow-prop introduced |

### Human Verification Required

Live UAT per SPEC "Acceptance — live UAT (human)" (rows 1-10, all recorded PENDING in SUMMARY.md; automated verification is not live UAT — artist sign-off required). Items 1-2 are the two behavior-unverified truths (`behavior_unverified_items`), mapped to the SPEC rows they confirm.

#### 1. Photo-print law renders correctly (behavior-unverified invariant — SPEC rows 1-4)

**Test:** On a frame with a photo placement, paint over it, toggle photo reveal (R), and brush with a Medium response; vary pen pressure light → full; then brush over blank paper and on a frame with no photo placement.
**Expected:** Printed photo pixels appear where the brush passes — the frame's own photo pixel through the Medium tip shape and relief; light pressure is faint/translucent, full pressure opaque; blank paper stays blank; a placement-less frame deposits nothing (no crash, no Blend fallback).
**Why human:** the print law is GPU shader code (`uPrintA`/`uPrintB` gathers/consumers) — vitest has no WebGL2, `photoPrint.test.ts` is a source-literal pin, and no probe scenario exercises `photoPrint`; only the live app can confirm rendered pixels.

#### 2. Live = committed replay identity (behavior-unverified invariant — SPEC row 7)

**Test:** Paint a photo-reveal stroke in the live Studio, undo/redo it, close and reopen the project, then run Play Script bake for the same frame; also two reveal strokes separated by a later placement.
**Expected:** The reveal stroke replays with the same photo pixels and transparency in all paths — live equals committed; each stroke replays against its own cumulative placement set.
**Why human:** `syncPhotoBase` is source-pinned only (`aquarelleLayerContract.test.ts`) and the bake seam is unit-tested with stub seams; the end-to-end live raster decode → engine channel → reopen → bake replay needs the running WebGL app with a real photo file.

#### 3. SPEC row 1 — Photo pixels come back where the brush passes

**Test:** Photo placement on the frame; paint over it; toggle photo reveal (R) and brush with the Medium response
**Expected:** the photo's pixels come back where the brush passes — the photo, not colour pixels; the tip shape and the paint's relief are there
**Why human:** live pen gesture over a placed photo on the canvas — the printed look, tip shape and relief feel are artist UAT (SPEC acceptance row 1).

#### 4. SPEC row 2 — Pressure scales print transparency

**Test:** Light pen pressure vs full pen pressure in photo reveal
**Expected:** the printed photo is faint / translucent at light pressure and opaque at full pressure
**Why human:** live pen pressure on the tablet (SPEC acceptance row 2).

#### 5. SPEC row 3 — Reveal over blank paper

**Test:** Photo reveal over blank paper / far from the photo
**Expected:** nothing is deposited — blank stays blank
**Why human:** live canvas content under the pointer (SPEC acceptance row 3).

#### 6. SPEC row 4 — Reveal on a frame without a photo placement

**Test:** Photo reveal on a frame without a photo placement
**Expected:** nothing is deposited (no crash, no Blend)
**Why human:** live run on a frame with no placement (SPEC acceptance row 4).

#### 7. SPEC row 5 — Toggle reveal off returns to paint mode

**Test:** Toggle photo reveal off (R again)
**Expected:** back to paint mode as before — the brush lays pigment again (Auto-color as it was)
**Why human:** live paint-mode restoration on the canvas (SPEC acceptance row 5).

#### 8. SPEC row 6 — Auto-color ON clears reveal

**Test:** While in photo reveal, switch Auto-color ON (the Auto-color button / menu)
**Expected:** back to paint mode — photo reveal is off
**Why human:** live button / menu interaction and the visible mode cue (SPEC acceptance row 6).

#### 9. SPEC row 7 — Undo / redo, leave-reopen, Play Script bake

**Test:** Undo / redo, leave-reopen, Play Script bake
**Expected:** the reveal stroke replays identically — live = committed
**Why human:** end-to-end live-vs-committed visual replay in the app (SPEC acceptance row 7).

#### 10. SPEC row 8 — Rail FG/BG thumb in each colour source

**Test:** Rail FG/BG thumb in each colour source
**Expected:** manual = the FG colour square; Auto-color canvas = `Pipette` orange; Auto-color photo = `Image` orange; Photo reveal = `ImagePlus` sky; pick a colour → back to the FG colour square
**Why human:** live visual readout of the rail thumb — the render-level vnode tests pin the icon/colour/title choice; the artist confirms the look (SPEC acceptance row 8).

#### 11. SPEC row 9 — Auto-color menu in photo reveal

**Test:** Auto-color menu in photo reveal
**Expected:** the "Photo reveal" toggle is checked; the Auto-color row and its options are disabled; toggle it off → the menu state returns as before
**Why human:** live menu interaction and the visible disabled styling (SPEC acceptance row 9).

#### 12. SPEC row 10 — Mode OFF afterwards, existing behaviour unchanged

**Test:** Mode OFF afterwards, another stroke / tool
**Expected:** unchanged — every existing record and baseline byte-identical
**Why human:** live regression session after reveal use — the probe compares and baselines already prove the automated half (SPEC acceptance row 10).

### Gaps Summary

No blocking gaps. 4 of 6 must-have truths are VERIFIED against the codebase (not SUMMARY claims); 2 are ⚠️ PRESENT_BEHAVIOR_UNVERIFIED — the photo-print GPU law and the end-to-end live = committed replay identity are present and wired but no behavioural test exercises them (vitest has no WebGL2, `photoPrint.test.ts` is a source-literal pin, no probe scenario touches `photoPrint`, `syncPhotoBase` is source-pinned only, and the bake seam is unit-tested with stub seams). All 6 must-have artifacts pass existence / substance / wiring checks, all 5 key links are WIRED, the data-flow trace reaches real placement records and decoded photo bytes, the touched-area vitest batches pass (package 9 files / 324; app 11 files / 450), both typechecks exit 0, the 4 probe compares re-run by the verifier PASS with all 12 fields equal (photo-blend, blender, neutral-identity, watercolor-50), baselines are byte-identical in git, and no debt markers or skipped tests were added. The 10 SPEC acceptance rows remain PENDING as live UAT — automated verification is not live UAT, no done is claimed. Status: human_needed. Note: `261228-fmr-SUMMARY.md` is untracked on disk (the orchestrator commits it in Step 8).

---

_Verified: 2026-12-28T12:24:48Z_
_Verifier: Claude (gsd-verifier)_
