---
phase: 261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/photoPrint.test.ts
  - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
  - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
  - .claude/skills/efx-paint-photo-placement/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md
autonomous: true
requirements: [suy-01, suy-02, suy-03, suy-04]

estimate:
  tokens: 70000
  raw_tokens: 70000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "suy-01: the photoPrint dab guard (`Engine.ts:5404`) becomes `if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;` (the 9 Medium bristle responses — 8 surface + Pen 1B — + the 11 watercolor responses); `shaders.ts` adds ONLY additive neutral print exports: `BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`` (derived from the EXTENDED `BRISTLE_GATHER` — it computes g.shape, the print-alpha operand; NEVER from the non-extended `BRISTLE_GATHER_NEUTRAL`) + `bristleDepositPrintNeutralFS` / `bristleCoverPrintNeutralFS` / `bristleCoverLayerPrintNeutralFS` / `bristleMarkerPrintNeutralFS` via the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker` helpers; `Engine.gatherProgram`'s non-surface branch (after the `isSurfaceBristleResponse` block closes, before the non-surface `if (this.basePickupActive()) return this.baseGatherProgram(which, false);`) returns `this.printGatherNeutralProgram(which)` for the four which values when `this.dabPhotoPrint` (bristleRelief excluded — the pen relief stays the neutral relief gather); `printGatherNeutralProgram` is one lazy `gatherPrintNeutral` record of the 4 neutral print programs (no offset/corner variants — tipOffset 1 and corner are surface-only); the layer path (`bristleLayerInk` gathers through the same `gatherProgram`) is covered; `SURFACE_BRISTLE_RESPONSE_IDS` stays the 8 surface responses and the shared print law (photoPrintBound, bindGather print binds, print alpha, bristleInk's `!this.dabPhotoPrint` arms, the surface-only marker, relief) is unchanged; the `solidMarker.test.ts` comment-stripped Engine count pins move with these edits inside Task 1 — the `'bristleCoverLayer' | 'bristleMarker'` union 11 → 13 (the new `gatherPrintNeutral` field type + the `printGatherNeutralProgram` signature), `isSurfaceBristleResponse(this.brush)` 11 → 10 (the guard leaves the surface predicate) and `isBristleResponse(this.brush)` 3 → 4 (the guard joins it)."
    - "suy-02: new package helper `isBristleResponseId(brushId)` in `brushBridge.ts` = `isBristleResponse(presetFor(brushId))` (the 9 Medium bristle responses), exported at the package root (`index.ts`); `resolveStrokeBrush`'s photoTips attach gate becomes `(isBristleResponse(base) || isWatercolorResponse(base))` while `sprayDefaultMask` and `solidPressureSize` stay surface-only reads of `photoSurface`; the three spray gates read `isBristleResponseId`: the record snapshot spray arm (`aquarelleRecordState.ts`), `sprayEnabledForSelection` (`AquarelleCanvasLayer.tsx`), `autoColorSprayDisabled` (`PhysicsPaintAutoColorPanels.tsx`); `isDabBrushResponseId(brushId, 'brush')` returns `isBristleResponseId(brushId)` (tool 'watercolor' unchanged) so the Paint-tab dab group shows on Pen 1B; `isSurfaceBristleResponseId` stays the 8 surface responses (tipOffset / solidPressureSize record gates untouched); a source-pin describe in `aquarelleLayerContract.test.ts` covers the live gates (`sprayEnabledForSelection` reads `isBristleResponseId`, `dabEnabledForSelection` colour-mode arm admits `photo`, the `isBristleResponseId,` package import)."
    - "suy-03: the stamp tip loop is `if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {` (a photoPrint stroke with a bag scatters `count` tips exactly like a brush stroke; the seeded draw order is untouched); the new pointerdown-only `Stroke` flag `sprayCmdPrint: boolean` defaults false in the `scriptBegin` literal and the pointerdown literal, is computed `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;` BEFORE the `tool = 'photoPrint'` retool line (which stays verbatim) and is written into the pointerdown stroke literal — never recorded (no payload/codec change); the tip colour source condition is `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null` (the reveal+dab `() => null` source fills one base-colour hex per tip → the recorded `{ photoTips, tipColors }` pair; the spray Cmd print never calls it → no pair); the dab colour-mode arm is `normal | auto | photo` at the snapshot gate (`aquarelleRecordState.ts`), the live bind (`dabEnabledForSelection`, `AquarelleCanvasLayer.tsx`) and the press seam (`PhysicsPaintStudio.tsx`); the `AquarelleGlobalsPanel.tsx` dab lock is spray-only: `const dabModeLocked = dabColorMode === 'spray';` and the spray title ternary keeps only its spray arm (the reveal title leaves; comments rewritten); the spray branch / lock / title stay; a recorded photoPrint stroke carrying photoTips replays scatter (replay flag false) and a recorded photoPrint stroke without the bag stays the single neutral tip."
    - "suy-04: the probe `photo-tips` scenario appends two plain Pen 1B photo rows — `penPrint` (a Pen 1B `photoPrint` stroke over a synthetic photo base bound with `engine.setPhotoBase(canvas, 1)`) and `revealDabScatter` (a Pen 1B photoPrint stroke carrying the photoTips bag with the `() => null` tip source recording base-colour tipColors) — their `pass` folded into `photoTipsCapture.pass`, `rows` keys appended after `jitter`, `PHOTO_TIPS_ROWS` in `harness.test.ts` extended to match; `baselines/photo-tips.json` re-recorded (`node run.mjs --gate photo-tips --scenario photo-tips` → copy /tmp/medium-engine/photo-tips.json → `node compare.mjs photo-tips` exits 0) and EVERY OTHER baseline digest byte-identical; the four skill docs describe the new laws; the full gate chain green (app tsc, app vitest, package build/check/vitest); payload/codec/AQTL untouched; no new dependency; `261230-suy-SUMMARY.md` written with suy-01..suy-04 evidence and the spec acceptance rows 1-11 verbatim PENDING."
  artifacts:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/brushBridge.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "BRISTLE_PRINT_GATHER_NEUTRAL + the four *PrintNeutralFS exports -> S.bristle*PrintNeutralFS inside printGatherNeutralProgram's lazy gatherPrintNeutral literal"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "gatherProgram non-surface branch (after isSurfaceBristleResponse closes, before basePickupActive(false)) -> printGatherNeutralProgram(which) for bristleDeposit | bristleCover | bristleCoverLayer | bristleMarker when dabPhotoPrint"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "pointerdown const sprayCmdPrint (computed before the tool = 'photoPrint' retool) -> Stroke.sprayCmdPrint -> the stamp tip-loop condition + the tipColorSource condition"
    - from: packages/efx-watercolor/src/playground/brushBridge.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "isBristleResponseId (root export) -> the spray arm + dab arm gates; isDabBrushResponseId('brush') -> isBristleResponseId"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "the live gates mirror the snapshot gate: isBristleResponseId + the normal|auto|photo dab colour-mode arm; the tip-source wrapper's () => null source records the base-colour tipColors pair when the print stroke scatters"
---

<objective>
Quick 261230-suy — `SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md`, implemented exactly. Engine + app, no payload / codec / AQTL change.

The law (from the spec):
- §1 Pen 1B photo reveal (suy-01): the `photoPrint` dab guard admits `isBristleResponse(this.brush)` (the 9 Medium bristle responses — 8 surface + Pen 1B) beside the watercolor group; the pen runs the NEUTRAL print gather — 4 new additive shader exports derived from the extended `BRISTLE_GATHER` + `BRISTLE_PRINT_UNIFORMS` through the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker` helpers, selected in `gatherProgram`'s non-surface branch via `printGatherNeutralProgram` (the layer path is the same gatherProgram); the shared print law is unchanged.
- §2 Pen 1B Photo spray + Dab brush (suy-02): new `isBristleResponseId` (9 responses, package root export); the photoTips attach gate becomes `isBristleResponse(base) || isWatercolorResponse(base)` (`sprayDefaultMask` + `solidPressureSize` stay surface-only); the three spray gates and `isDabBrushResponseId('brush')` read it.
- §3 Dab brush in Photo reveal (suy-03): the stamp tip loop scatters when a bag is bound (`b.photoTips !== undefined`) except the Photo spray Cmd print (new pointerdown-only `Stroke` flag `sprayCmdPrint: boolean`, never recorded); the print-scatter tips call `tipColorSource` (the reveal+dab `() => null` source records the `{ photoTips, tipColors }` pair); the dab colour-mode arm gains `photo` at the snapshot gate, the live bind and the press seam; the `AquarelleGlobalsPanel` dab lock narrows to Photo spray only (`dabModeLocked = dabColorMode === 'spray'`; the reveal lock + title leave).
- §4 Not changed + gates (suy-04): `SURFACE_BRISTLE_RESPONSE_IDS` stays the 8 surface responses; no surface permutation for Pen 1B; the watercolor reveal laws, the Photo spray Cmd print (single neutral tip), the spray default dab image, `syncPhotoBase`, the Auto-color reference source, the samplers, payload / codec / AQTL untouched; every existing record and baseline byte-identical except the re-recorded `baselines/photo-tips.json` (two appended probe rows); skill docs + SUMMARY.

Purpose: the artist can paint the photo (Photo reveal) with Pen 1B or with the Dab brush, and the pen gets the photo/dab tools.

Requirement map: suy-01 → Task 1; suy-02 → Task 2; suy-03 → Task 1 (engine half: tip loop, `sprayCmdPrint`, tip colour source) + Task 2 (app gates + lock); suy-04 → Task 3.

Output: neutral print gathers + Pen 1B print admission; `isBristleResponseId` + widened gates; reveal+dab scatter; rewritten pins/tests; two probe rows + re-recorded photo-tips baseline; skill docs; `261230-suy-SUMMARY.md`.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-22-pen-1b-photo-reveal-spray-dab-and-dab-reveal.md
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/shaders.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushes.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushBridge.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/index.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/probe.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/harness.test.ts
@/Users/lmarques/Dev/efx-motion-editor/.planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-CONTEXT.md
@/Users/lmarques/Dev/efx-motion-editor/.planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-RESEARCH.md

Anchors verified 2026-12-30 against HEAD cd9938729 (branch dev; re-verify with a grep before editing — line numbers drift):

- `packages/efx-watercolor/src/playground/shaders.ts`: `BRISTLE_GATHER` L2216 (extended — computes `g.shape`); `BRISTLE_GATHER_NEUTRAL` L2218 (NOT extended — no `g.shape`; never a base for the print gather); `BRISTLE_PRINT_UNIFORMS` L2259-2267; `BRISTLE_PRINT_GATHER` L2269 + `_CORNER` L2270 + `_OFFSET` L2271 + `_OFFSET_CORNER` L2272; print derive block L4597-4646 (`photoPrintDeposit`/`photoPrintCover` L4604-4609 replace `BRISTLE_GATHER`; `photoPrintMarker` L4636-4638); last surface print export `bristleMarkerPrintOffsetCornerFS` ends L4646, then the `261222-fhh` comment + `bristleReliefUnifiedFS` L4651.
- `packages/efx-watercolor/src/playground/Engine.ts`: guard L5404 (+ comment L5397-5403); `dabPhotoPrint` set at L5383 (`this.dabPhotoPrint = s.tool === 'photoPrint';`); `photoPrintBound()` L2696 (`return this.photoBaseTarget !== null;`); tip loop L5640 (`if (b.photoTips === undefined || this.dabPhotoPrint) {`) + scatter draw order L5647-5651; tip colour source L5670-5675; `bristleInk` scatter arg L5721 / `photoInk` L5723 / print arms L5814/5824/5841; `Stroke` interface L533-546 (`smoothRelief` L533, `photoFluid` L540, `directLevel` L546); `scriptBegin` literal L2985-2998 (`smoothRelief,` / `photoFluid,`); pointerdown literal L4351-4362 and the Cmd retool L4338 (`if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';`); `photoFluid` press law L4350; `gatherPrint`/`gatherPrintCorner`/`gatherPrintOffset`/`gatherPrintOffsetCorner` fields L955-958; `printGatherProgram` L6681-6716; `gatherProgram` L6718-6776 (surface print branch L6733, surface-branch close L6764, non-surface `if (this.basePickupActive()) return this.baseGatherProgram(which, false);` L6765); `layerStrokeActive` L1781-1783; `bristleLayerInk` gathers L7383/7414/7442; `bristleInk` marker L7241 (`if (isSurfaceBristleResponse(this.brush))`); `layerStrokeActive` + `photoBaseTarget` L1020.
- `packages/efx-watercolor/src/playground/brushes.ts`: `BRISTLE_RESPONSE_IDS` L397 (8 surface + `'pen'`), `isBristleResponse` L399, `isSurfaceBristleResponse` L414, `isWatercolorResponse` L421.
- `packages/efx-watercolor/src/playground/brushBridge.ts`: imports L36-44 (already imports `isBristleResponse`); `resolveStrokeBrush` L235-303 (`photoSurface` L250, `sprayDefaultMask` L256-259, `solidPressureSize` L290-292, photoTips attach L299-301); `isSurfaceBristleResponseId` L331-333; `isWatercolorResponseId` L341-343; `isDabBrushResponseId` L352-356.
- `packages/efx-watercolor/src/playground/index.ts` L77-87: the brushBridge export list (`isDabBrushResponseId,` L79, `isSurfaceBristleResponseId,` L80, `isWatercolorResponseId,` L82).
- `app/src/components/physic-paint/view/aquarelleRecordState.ts`: package import list L48-69 (`isDabBrushResponseId,` L58, `isSurfaceBristleResponseId,` L59 — still used at L2078 tipOffset + L2089 solidPressureSize: KEEP it); photoTips snapshot gate L2098-2119 (spray arm L2107 `isSurfaceBristleResponseId(selection.brushId) &&`, dab arm L2110 `(colorMode === 'normal' || colorMode === 'auto') &&`).
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`: import L30-31 (`isDabBrushResponseId,` L30, `isSurfaceBristleResponseId,` L31 — the only use is L513: swap to `isBristleResponseId,`); live gates L504-518 (`sprayEnabledForSelection` L510-513, `dabEnabledForSelection` L514-518 with the colour-mode arm at L516); bag bind L555-563; `setPhotoSprayArmed` L569; pair record gate L1093-1095; tip-source wrapper L1208-1219 (`const resolved = (hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase();` / `strokeTipColors.push(resolved);`).
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` L3229-3245: press seam `handleAquarellePhotoTipsPress` — the dab branch at L3231 `if (aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())) {` pushes `pushAquarellePhotoTipSource(() => null);`.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx`: import L18-22 (`isSurfaceBristleResponseId,` L20 — only use at L86); `autoColorSprayDisabled` L80-88 (`!isSurfaceBristleResponseId(aquarelleSelectedTipId.value)` L86).
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`: dab-group render-body reads L198-221 (`dabBrushVisible` L203-205; `dabColorMode` L211-215; `dabModeLocked` L216 `const dabModeLocked = dabColorMode === 'photo' || dabColorMode === 'spray';`; `dabModeLockedTitle` L217-221 with the spray + reveal arms); group comment L206-210; group JSX L660-717.
- Tests: `packages/efx-watercolor/src/playground/photoPrint.test.ts` (`PRINT_GUARD` L376-378, gatherProgram pins L512-549, admission test L666-710, pointerdown pin L954-963, orb-2 pins L971-974); `packages/efx-watercolor/src/playground/brushBridge.test.ts` (pen bag-less L682-697, `isDabBrushResponseId` L768-785, root exports L791-799); `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts` (`StrokeLike` L124-140, `EngineInternals` L176-236, `MakeOptions` L237-247, `makeEngine` L249-340, `makeStroke` L343-363, pin L949); `app/.../aquarelleRecordState.photoTipsRecord.test.ts` (matrix L382, reveal lock L659-669, pen drop L695-719); `app/.../AquarelleGlobalsPanel.test.ts` (spray lock L1930-1957, reveal lock L1960-1984, interactive L1986-2012, subscription L2014-2041, pen gate L2065-2095); `app/.../PhysicsPaintAutoColorMenu.test.ts` (non-surface tip L1172-1174, source pin L1406); `app/.../RightPanelColorModesTab.test.ts` (non-surface tip L378-380); `app/.../PhysicsPaintStudio.test.ts` (press-seam pin L10946-10979, `(mode === 'normal' || mode === 'auto') &&` L10961).
- Tests (suy revisions): `packages/efx-watercolor/src/playground/solidMarker.test.ts` reads `Engine.ts` through its own `stripComments` (the `ENGINE` const, L75-81) and carries three count pins Task 1's Engine edits move — L801 `'bristleCoverLayer' | 'bristleMarker'` 11, L1259 `isSurfaceBristleResponse(this.brush)` 11, L1260 `isBristleResponse(this.brush)` 3 (measured at HEAD cd9938729). `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` reads `AquarelleCanvasLayer.tsx` verbatim as `layer` at module scope — the home of the live-gate source pins (no `AquarelleCanvasLayer.test.ts` exists).
- Probe: `packages/efx-watercolor/probe/medium-engine/probe.ts` — `photo-tips` scenario starts L17809; `photoTipsSource` L17835-17836; `runLiveArm` L17917+; rows assembled at the `dabEngine.bristleTravel = bristleTravelOriginal` line L18239 then `photoTipsCapture = { brush, thresholds, rows: { colourPosition, replayDigest, liveVsReplay, perf, jitter }, pass: ... }` (L18240-18256); `photoTipsCapture` declared L13463 (`let photoTipsCapture: Record<string, unknown> | null = null`); `ScriptEntry` L798-850 (`tool?: 'lift' | 'water' | 'blender'` — extend with `'photoPrint'`); `blenderEntry` L10192-10216 (tool union `'brush' | 'blender' | 'water'`, `brushId: BLENDER_SCENE_BRUSH` fixed → build the pen entries inline or widen it with an optional `brushId`); `makeStroke` L933-970 (`tool: entry.tool ?? 'brush'`); `photo-blend` L17246-17280 (synthetic canvas precedent: `document.createElement('canvas')` + 2D fill); `harness.test.ts` L4943 `PHOTO_TIPS_ROWS = ['colourPosition', 'replayDigest', 'liveVsReplay', 'perf', 'jitter']`, L4967 `expect(Object.keys(PHOTO_TIPS.rows)).toEqual(PHOTO_TIPS_ROWS)`; baselines in `probe/medium-engine/baselines/`; `run.mjs` writes ONLY `/tmp/medium-engine/<gate>.json`; `compare.mjs <gate>` compares /tmp against `baselines/<gate>.json`.
- Skill docs: `.claude/skills/efx-paint-photo-placement/SKILL.md` L168-170; `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` L51-57; `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` L361-364 (the family gate), L428-443 (the probe scene + baseline line), L426-434 (the rcz dab lock bullet), L361+; `.claude/skills/efx-paint-auto-color/SKILL.md` L3 (description keywords), L250-266 (dab gate + record gate), L426-434 (Paint-tab dab lock).

Key conventions:
- Preact + @preact/signals: narrow `.value` reads in render bodies, `.peek()` in handlers, compare-then-write setters, no `useState`.
- pnpm from the repo root only: `pnpm --dir packages/efx-watercolor exec vitest run <files>`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir app exec vitest run <files>`, `pnpm --dir app exec tsc --noEmit`. NEVER watch mode. Do NOT run the dev server — the artist runs the app. Never push. IMPORTANT: app `tsc` and app `vitest` resolve `@efxlab/efx-watercolor` from `packages/efx-watercolor/dist` (no tsconfig path, no vitest alias — the vite alias in app/vite.config.ts is not merged into vitest.config.ts), so whenever a task changes package exports, `pnpm --dir packages/efx-watercolor run build` MUST run before any `pnpm --dir app ...` tsc/vitest step (`run check` is `tsc --noEmit` and emits nothing).
- tsconfig `noUnusedLocals` / `noUnusedParameters` — no dead imports (in `AquarelleCanvasLayer.tsx` the `isSurfaceBristleResponseId` import becomes `isBristleResponseId`; in `aquarelleRecordState.ts` KEEP `isSurfaceBristleResponseId` for the tipOffset / solidPressureSize gates).
- Source-text pin tests read files via `readFileSync`; `enginePhotoTips.test.ts` strips comments (`stripComments`) before pinning — pins there must match the code token, not prose. `photoPrint.test.ts` pins raw `ENGINE_SOURCE` substrings.
- Byte-identical guardrail: every engine change is gated on `dabPhotoPrint` (guard, gatherProgram branch) or on `b.photoTips` + the flag (tip loop, tipColorSource) — non-print / non-bag paths evaluate exactly as before. Additive shader exports only — never edit `BRISTLE_GATHER`, `BRISTLE_GATHER_NEUTRAL`, `BRISTLE_PRINT_UNIFORMS` or the `photoPrint*` helpers.
- Tolerated pre-existing app test failures (leave alone; fix any NEW failure in a file this quick touched): `PhysicsPaintReferenceGhost.test.ts` (x8), `src/lib/projectIoFailureDialog.test.ts`, `PhysicsPaintLoopClipRail.test.ts`, flaky `src/lib/physicPaintBridge.test.ts`.
- Use the Write/Edit tools — never heredocs.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Pen 1B photo reveal in the engine — the neutral print gathers, the guard, the gatherProgram branch, the reveal+dab scatter (suy-01 + the engine half of suy-03)</name>
  <files>
    packages/efx-watercolor/src/playground/shaders.ts
    packages/efx-watercolor/src/playground/Engine.ts
    packages/efx-watercolor/src/playground/photoPrint.test.ts
    packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
    packages/efx-watercolor/src/playground/solidMarker.test.ts
  </files>
  <behavior>
    - RED first: the new/rewritten pins and behaviour tests fail before the implementation (the guard still excludes pen, the neutral exports and the branch do not exist, the tip loop reads `this.dabPhotoPrint` unguarded by the flag, `sprayCmdPrint` does not exist).
    - The guard admits Pen 1B: the new guard literal replaces the old one; `isBristleResponse(pen)` is true (the 9 bristle responses), `isSurfaceBristleResponse(pen)` stays false, the 11 watercolor ids keep their arm, the 8 surface ids keep their surface arm (their surface gather is unchanged).
    - solidMarker.test.ts (comment-stripped Engine count pins, same task): the `'bristleCoverLayer' | 'bristleMarker'` union count 11 → 13 (the `gatherPrintNeutral` field type + the `printGatherNeutralProgram` signature), `isSurfaceBristleResponse(this.brush)` 11 → 10 (the guard leaves the surface predicate), `isBristleResponse(this.brush)` 3 → 4 (the guard joins it).
    - Shaders (additive only): `BRISTLE_PRINT_GATHER_NEUTRAL` is `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}` (derived from the EXTENDED neutral gather, NOT from the non-extended one); `bristleDepositPrintNeutralFS` / `bristleCoverPrintNeutralFS` / `bristleCoverLayerPrintNeutralFS` / `bristleMarkerPrintNeutralFS` exist and are built with `photoPrintDeposit` / `photoPrintCover` (x2) / `photoPrintMarker` from `BRISTLE_PRINT_GATHER_NEUTRAL`; every existing print export stays byte-identical.
    - `printGatherNeutralProgram(which)` exists above `gatherProgram` (directly after `printGatherProgram`), with the lazy field `gatherPrintNeutral` typed `Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null` and the four `S.bristle*PrintNeutralFS` program literals; no offset or corner variants; `gatherProgram`'s non-surface branch (after the surface block closes, before `if (this.basePickupActive()) return this.baseGatherProgram(which, false);`) returns `printGatherNeutralProgram(which)` for the four which values when `dabPhotoPrint`; `bristleRelief` is NOT print-swapped.
    - Tip loop: `if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {` — a photoPrint stroke with a bag and `sprayCmdPrint: false` scatters `count` tips with the same seeded draw order; a photoPrint stroke with `sprayCmdPrint: true` (or no bag) is the single neutral tip with zero seeded draws; a brush stroke (non-print) is unchanged.
    - Tip colour source: `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null` — a print scatter calls the source once per tip (the returned hex drives the tip pigment); the spray Cmd print never calls it (0 calls, no tipColors).
    - `sprayCmdPrint` is a `Stroke` boolean: `sprayCmdPrint: false,` in the scriptBegin literal; in pointerdown a `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;` computed BEFORE the (verbatim, unchanged) `if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';` retool line, carried into the pointerdown stroke literal; never recorded (no payload / codec change; the flag appears nowhere under `src/payload/`).
    - Behaviour (enginePhotoTips.test.ts, the prototype-engine idiom with `photoBaseTarget` seeded): a Pen 1B photoPrint stroke with a photo base bound passes the guard and paints; without a photo base it breaks (0 stubs); print + bag scatters (count tips, source calls count, rng draws > 0); `sprayCmdPrint: true` keeps ONE tip and 0 source calls; a print stroke without the bag stays one tip; the non-print brush path is byte-identical (existing digests).
    - Existing behaviour is unchanged for every non-print / non-bag path (all existing tests stay green after their pin rewrites).
  </behavior>
  <precondition>
    `git rev-parse --short HEAD` is cd9938729 and the working tree is clean apart from untracked `.planning/quick/261230-suy-.../` — the spec anchors were verified against this commit.
  </precondition>
  <action>
    RED first: extend the tests (C + D below) and run `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/enginePhotoTips.test.ts` — the new assertions must FAIL (guard still excludes pen, the neutral exports and the branch do not exist, `sprayCmdPrint` does not exist).

    Then implement (every edit lands with its test updates in the same task):
    A. `packages/efx-watercolor/src/playground/shaders.ts`:
       1. After `export const BRISTLE_PRINT_GATHER_OFFSET_CORNER = ...` (L2272) add:
          `export const BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`;`
          with a comment: quick 261230-suy — the neutral (extended, non-surface) print gather for Pen 1B photo reveal; built from the EXTENDED `BRISTLE_GATHER` because the print alpha reads `g.shape` (the non-extended neutral gather does not compute it); the surface print gathers stay byte-identical.
       2. After `bristleMarkerPrintOffsetCornerFS` (L4646) and before the `261222-fhh` comment (L4649) add the four neutral exports:
          `export const bristleDepositPrintNeutralFS = photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_NEUTRAL);`
          `export const bristleCoverPrintNeutralFS = photoPrintCover(bristleCoverFS, BRISTLE_PRINT_GATHER_NEUTRAL);`
          `export const bristleCoverLayerPrintNeutralFS = photoPrintCover(bristleCoverLayerFS, BRISTLE_PRINT_GATHER_NEUTRAL);`
          `export const bristleMarkerPrintNeutralFS = photoPrintMarker(bristleMarkerFS, BRISTLE_PRINT_GATHER_NEUTRAL);`
          (the helpers are function declarations — hoisted above this block; no change to them).
       3. Do NOT edit `BRISTLE_GATHER`, `BRISTLE_GATHER_NEUTRAL`, `BRISTLE_PRINT_UNIFORMS`, any existing print export, or the three helpers.
    B. `packages/efx-watercolor/src/playground/Engine.ts`:
       1. `Stroke` interface (L533-546): add `sprayCmdPrint: boolean;` after `photoFluid: boolean;` with a comment: quick 261230-suy — pointerdown-only; true ONLY when the pointerdown Cmd override retools a spray press to `photoPrint`; a brush stroke never carries a bag into print; fixed at stroke start like smoothRelief; NEVER recorded (replay strokes enter via scriptBegin → false).
       2. `scriptBegin` literal (L2985-2998): add `sprayCmdPrint: false,` after `photoFluid,`.
       3. Pointerdown (~L4338): immediately BEFORE the existing `if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';` line add `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;` (keep the retool line verbatim — the existing pin reads it); add `sprayCmdPrint,` after `photoFluid,` in the pointerdown stroke literal (~L4356). The const must be computed BEFORE the retool mutates `tool`.
       4. Guard (L5404): change `!isSurfaceBristleResponse(this.brush)` to `!isBristleResponse(this.brush)`; rewrite the comment at L5397-5403 (quick 261230-suy: the reveal admits the 9 Medium bristle responses — 8 surface + Pen 1B — beside the 11 watercolor responses; Pen 1B runs the NEUTRAL print gather selected in gatherProgram's non-surface branch; the surface permutations stay the 8 surface responses).
       5. Field: after `private gatherPrintOffsetCorner: ... = null;` (L958) add
          `private gatherPrintNeutral: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;`
          with a comment (quick 261230-suy: the neutral print record for Pen 1B photo reveal — the four `*PrintNeutralFS` programs, lazy; no offset / corner variants — tipOffset 1 and the corner seal are surface-only).
       6. Method `printGatherNeutralProgram`: insert directly AFTER `printGatherProgram` (ends L6716) and BEFORE `private gatherProgram(` (L6718):
          `private printGatherNeutralProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program { this.gatherPrintNeutral ??= { bristleDeposit: this.g.program(S.bristleDepositPrintNeutralFS), bristleCover: this.g.program(S.bristleCoverPrintNeutralFS), bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintNeutralFS), bristleMarker: this.g.program(S.bristleMarkerPrintNeutralFS) }; return this.gatherPrintNeutral[which]; }`
          with a short doc comment referencing gatherProgram's non-surface branch.
       7. `gatherProgram`: insert between the surface block's closing `}` (L6764) and `if (this.basePickupActive()) return this.baseGatherProgram(which, false);` (L6765):
          `if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherNeutralProgram(which);`
          with a comment (quick 261230-suy: the non-surface print branch — the mirror of the surface print branch above; Pen 1B runs the neutral print gather; the layer path's bristleLayerInk gathers through this same branch; bristleRelief is not print-swapped). The `which` union includes `bristleRelief` — the condition excludes it.
       8. Tip loop (L5640): `if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {`; rewrite the comment above (L5636-5638, orb-2): the spray Cmd print is the ONE neutral tip (no scatter, no seeded draws); a reveal+dab print stroke scatters like a brush stroke (quick 261230-suy).
       9. Tip colour source (L5672): `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null`.
       10. Do NOT touch: `photoPrintBound`, `bindGather`'s print binds, the print alpha, `bristleInk`'s `if (!this.dabPhotoPrint)` arms + the surface-only marker, the relief path, `layerStrokeActive`, `bristleLayerInk`, `layerStrokeActive`, the scatter draw order, `setPhotoSprayArmed`, `photoFluid`.
    C. `packages/efx-watercolor/src/playground/photoPrint.test.ts`:
       1. `PRINT_GUARD` (L376-378) → `"if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;"`. Add a `NEUTRAL_PRINT_BRANCH` const holding the new gatherProgram branch literal (beside `PRINT_BRANCH` L381-382).
       2. Admission test (L666-710): rename (`the print guard admits the nine bristle responses and the watercolor group`); keep the watercolor loop + the 8-surface loop; replace the "Pen 1B is admitted by neither arm" block with: `pen` exists, `isBristleResponse(pen)` true, `isSurfaceBristleResponse(pen)` false, `brushGroupOf(pen)` not 'watercolor', and the guard's `isBristleResponse(this.brush)` arm admits it; assert `!isBristleResponse(pen)` false and the old exclusion is gone.
       3. Gather-program pin test (L512-549): add `expect(ENGINE_SOURCE).toContain('private printGatherNeutralProgram(')`, the exact signature `private printGatherNeutralProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {`, `expect(ENGINE_SOURCE).toContain('private gatherPrintNeutral:')` + the full field literal `private gatherPrintNeutral: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;`, the four program literals (`bristleDeposit: this.g.program(S.bristleDepositPrintNeutralFS),` etc.) and the ordering: `printGatherNeutralProgramAt` >= 0 and < `gatherProgramAt`; inside `gp` (`sliceBetween(ENGINE_SOURCE, 'private gatherProgram(', 'private featherLawActive(')`) `neutralAt = gp.indexOf(NEUTRAL_PRINT_BRANCH)` > `baseAt` (the surface-branch basePickupActive line) and < `gp.indexOf('if (this.basePickupActive()) return this.baseGatherProgram(which, false);')`.
       4. Shader pins (new test in the same file): read `shaders.ts` (add a `SHADERS_SOURCE` read if absent) and assert `BRISTLE_PRINT_GATHER_NEUTRAL` export literal ``export const BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}`;``, the four `*PrintNeutralFS` export literals (`photoPrintDeposit(bristleDepositFS, BRISTLE_PRINT_GATHER_NEUTRAL)`, `photoPrintCover(bristleCoverFS, ...)`, `photoPrintCover(bristleCoverLayerFS, ...)`, `photoPrintMarker(bristleMarkerFS, ...)`), and that the existing `BRISTLE_PRINT_GATHER` line stays.
       5. Pointerdown pin test (L954-963): keep the existing retool pin; add `expect(pointerdown).toContain("const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;")` and `expect(pointerdown.indexOf('const sprayCmdPrint =')).toBeLessThan(pointerdown.indexOf("tool = 'photoPrint';"))`; pin `sprayCmdPrint: false,` in the scriptBegin literal slice (`sliceBetween(ENGINE_SOURCE, 'scriptBegin(', ...)` up to the literal close) and `sprayCmdPrint,` in the pointerdown literal; assert the flag is never recorded: read `packages/efx-watercolor/src/payload/toStudioStroke.ts` + `codec.ts` (from the test file's dir: `../payload/...`) and assert neither contains `sprayCmdPrint`.
       6. Orb-2 pin test (L971-974, rename): replace the two literals with `'if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {'` and `'b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null'`.
    D. `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts`:
       1. `StrokeLike`: `tool: 'brush' | 'photoPrint'`; add `sprayCmdPrint: boolean`. `makeStroke` default adds `sprayCmdPrint: false`.
       2. `EngineInternals`: add `photoBaseTarget: Record<string, never> | null` (the guard reads `photoPrintBound()` = `photoBaseTarget !== null`; nothing else touches it on the stubbed path); `makeEngine` seeds `engine.photoBaseTarget = null`; `MakeOptions` gains `photoBase?: boolean` and `makeEngine` seeds `engine.photoBaseTarget = options.photoBase ? {} : null`; add `dabPhotoPrint?: never` need not be seeded (`stamp` sets it from `s.tool`).
       3. Helper `penBrush(photoTips?: PhotoTipsBag): Brush` = `{ ...buildBrush(preset('pen')), ...(photoTips ? { photoTips: { ...photoTips } } : {}) }`.
       4. Pin L949 → the new tip-loop literal; add pins for the tip-colour-source literal and the guard literal (the `ENGINE` there is comment-stripped — pin code only).
       5. New describe `quick 261230-suy — the print scatters with a bag:`
          - `a Pen 1B photoPrint stroke passes the guard when a photo base is bound and paints`: `makeEngine(penBrush(), { photoBase: true })`, `stampOnce(engine, makeStroke({ tool: 'photoPrint' }))` → non-empty `log.ink` (or carrier); the same engine with `photoBase` false → empty log (guard break).
          - `a print stroke with a bag scatters count tips and calls the tip colour source once per tip`: pen (or bristle-round) brush + PHOTO_BAG, `{ photoBase: true, source: twoColourSource }`, `makeStroke({ tool: 'photoPrint' })` → `log.source.length === PHOTO_BAG.count`, `log.ink.length` matches the brush-scatter shape, `rngCalls() > 0`, tip pigments take both hexes.
          - `sprayCmdPrint keeps the ONE neutral tip and never calls the source`: the same with `makeStroke({ tool: 'photoPrint', sprayCmdPrint: true })` → 1 tip, 0 source calls, `rngCalls() === 0` (compare with the bag-less `makeStroke({ tool: 'photoPrint' })` digest — equal).
          - `a print stroke without the bag stays the single neutral tip`: bag-less pen print → 1 tip, 0 source calls.
          - `the non-print brush scatter is unchanged`: existing dab tests remain the proof (no new pin needed beyond keeping them green).
       6. Re-run the whole file. Fix only what this task changed; do not touch unrelated tests.
    E. `packages/efx-watercolor/src/playground/solidMarker.test.ts` (comment-stripped Engine count pins this task's Engine edits move — same-task pin rewrites, run after the Engine edits land, not RED-first):
       1. L801 (`'bristleCoverLayer' | 'bristleMarker'` union count): the `gatherPrintNeutral` field type and the `printGatherNeutralProgram` signature each add one occurrence → `.toBe(13)` (was 11). Rewrite the comment above it (five gather maps + the gatherProgram `which` parameter + five gatherPrint record fields + the two print-gather signatures = 13) and refresh the title baseline to `[HEAD=11 EXPECT==13]`.
       2. L1259 (`isSurfaceBristleResponse(this.brush)`): the L5404 print guard leaves the surface predicate → `.toBe(10)` (was 11). Update the comment block above it (quick 261230-suy: the stamp() photo-print guard was the eleventh surface site; the pen print admission moves it onto the nine-bristle predicate, so the ten remaining surface sites stay surface-strict) and refresh the title to `[HEAD=11 EXPECT==10]`.
       3. L1260 (`isBristleResponse(this.brush)`): the same guard swap adds one occurrence → `.toBe(4)` (was 3); refresh the title (`the layer and carrier gates plus the print guard [HEAD=3 EXPECT==4]`).
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/enginePhotoTips.test.ts src/playground/solidMarker.test.ts && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>
    The photoPrint guard admits `isBristleResponse(this.brush)`; the four neutral print shader exports exist (derived from the extended `BRISTLE_GATHER` + `BRISTLE_PRINT_UNIFORMS` via the shipped helpers) and `gatherProgram`'s non-surface branch selects `printGatherNeutralProgram` before the non-surface `basePickupActive` line; the tip loop scatters a photoPrint stroke with a bag unless `sprayCmdPrint`, the tip colour source condition admits print-scatter tips (and excludes the spray Cmd print), `sprayCmdPrint` is a pointerdown-only Stroke flag computed before the retool and never recorded; the new + rewritten engine pins and behaviour tests pass, the solidMarker.test.ts count pins are updated to the post-edit counts (union 13, surface 10, bristle 4) and the package type check is clean.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: `isBristleResponseId` + the widened attach/spray/dab gates + the reveal colour-mode arm + the spray-only dab lock (suy-02 + the app half of suy-03)</name>
  <files>
    packages/efx-watercolor/src/playground/brushBridge.ts
    packages/efx-watercolor/src/playground/index.ts
    packages/efx-watercolor/src/playground/brushBridge.test.ts
    app/src/components/physic-paint/view/aquarelleRecordState.ts
    app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <behavior>
    - RED first: the rewritten/new assertions fail before the implementation (the predicate, the widened gates and the sprayed lock do not exist yet).
    - `isBristleResponseId(brushId)` = `isBristleResponse(presetFor(brushId))` — the 9 Medium bristle responses (8 surface + 'pen'): true for the 8 surface ids and 'pen'; false for the 11 watercolor ids, 'blender'/'lift'/''/an unknown id; re-exported at the package root; `isSurfaceBristleResponseId` stays the 8 surface responses (pen false).
    - `buildBrushForStroke('pen', { photoTips })` attaches the bag (`photoTips` equal to the bag) and NEVER the default dab image (`textureId === null`, `tipData === DEFAULT_MASK` false) — the surface default mask and solidPressureSize stay surface-only; watercolor responses still attach the bag and never the mask; surface responses unchanged.
    - `isDabBrushResponseId('pen', 'brush')` true; `('pen', 'watercolor')` false; the cross-family pairs stay false; every other tool fails closed.
    - Snapshot gate (`aquarelleRecordState.ts`): spray + pen + photo availability → the five-field bag; reveal + dab ON + bristle-round → the bag (photo colour mode arm); reveal + dab ON + pen → the bag (the spec's reveal + dab + pen row); reveal + dab ON + non-bristle (round/flat) → no bag (cross-family); reveal + dab OFF → no bag; spray mode still ignores the dab toggle (no bag without availability, spray bag with it); Lift → no bag; pen in normal/auto dab → bag.
    - Live bind (`AquarelleCanvasLayer.tsx`): `sprayEnabledForSelection` reads `isBristleResponseId` (pen + availability → true); `dabEnabledForSelection` colour-mode arm is `normal | auto | photo`; `setPhotoSprayArmed` unchanged (the layer calls it with the widened value → Cmd press retools on Pen 1B spray); the new live-gate source-pin describe in `aquarelleLayerContract.test.ts` pins the gate slice and the `isBristleResponseId,` package import, so an unedited gate fails the suite.
    - Press seam (`PhysicsPaintStudio.tsx`): the dab branch mode arm is `normal | auto | photo` with the `() => null` source unchanged.
    - `autoColorSprayDisabled` (`PhysicsPaintAutoColorPanels.tsx`): enabled for 'pen' (availability true, non-lift); still disabled for a non-bristle tip ('round'), null tip, Lift, no availability, or a disabled caller.
    - `AquarelleGlobalsPanel.tsx` lock: `dabModeLocked = dabColorMode === 'spray'` (spray locks + spray title); reveal is interactive with no title (the reveal lock + its title are gone); Solid color / Auto color interactive as today; the spray lock tests stay; the pen on the Medium tool now renders the dab group.
    - `PhysicsPaintStudio.test.ts` press-seam pin reads the new `(mode === 'normal' || mode === 'auto' || mode === 'photo') &&`; `PhysicsPaintAutoColorMenu.test.ts` source pin reads `isBristleResponseId`.
  </behavior>
  <action>
    RED first: write the test changes (C, E below) and run `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — the new assertions must FAIL (the live-gate source pins fail while `AquarelleCanvasLayer.tsx` still reads `isSurfaceBristleResponseId` and the two-mode colour arm).

    Then implement (every edit lands with its test updates in the same task):
    A. `packages/efx-watercolor/src/playground/brushBridge.ts`:
       1. Add beside `isSurfaceBristleResponseId` (L331-333):
          `export function isBristleResponseId(brushId: string): boolean { return isBristleResponse(presetFor(brushId)) }`
          with a doc comment: quick 261230-suy — the 9 Medium bristle responses (the 8 surface + Pen 1B); the shared predicate of the photoTips attach gate, the three spray gates and the dab-brush gate; the surface gates (tipOffset, solidPressureSize, burial, marker) stay `isSurfaceBristleResponseId`.
       2. `resolveStrokeBrush` photoTips attach gate (L299-301): replace `(photoSurface || isWatercolorResponse(base))` with `(isBristleResponse(base) || isWatercolorResponse(base))`; update the comment at L293-298 (the nine Medium bristle responses + the eleven watercolor-group responses; the Photo spray default dab image and solidPressureSize stay surface-only — `photoSurface` unchanged). KEEP `const photoSurface = isSurfaceBristleResponse(base)` and its `sprayDefaultMask` / `solidPressureSize` uses (L256-259, L290-292); update the `photoSurface` comment at L246-249 if it says the attach gates are the same predicate.
       3. `isDabBrushResponseId` (L352-356): `if (tool === 'brush') return isBristleResponseId(brushId)` (was `isSurfaceBristleResponseId`); update its doc comment (L345-351) — Pen 1B joins the Medium dab set; `'watercolor'` unchanged.
    B. `packages/efx-watercolor/src/playground/index.ts`: add `isBristleResponseId,` to the brushBridge export block (L78-87; keep `isSurfaceBristleResponseId,`).
    C. `packages/efx-watercolor/src/playground/brushBridge.test.ts`:
       1. L682-697 test (rename: `bristle responses attach the bag but never the default mask (quick 261230-suy)`): keep round/sponge; change `pen` to `expect(pen.photoTips).toEqual(BAG); expect(pen.textureId).toBe(null); expect(pen.tipData === DEFAULT_MASK).toBe(false);`.
       2. L768-785: `isDabBrushResponseId('pen', 'brush')` → true (move it into the true test, rename the false test to drop `pen` from the title); `('pen', 'watercolor')` stays false.
       3. Root exports test (L791-799): add `expect(indexSource.includes('isBristleResponseId,')).toBe(true)`.
       4. New describe `isBristleResponseId (quick 261230-suy)`: true for the 8 surface ids + 'pen'; false for the 11 watercolor ids, 'blender', 'lift', '', 'nope'; and `isSurfaceBristleResponseId('pen') === false` stays.
    D. App gates (production code):
       1. `app/src/components/physic-paint/view/aquarelleRecordState.ts`: import list — add `isBristleResponseId,` beside `isDabBrushResponseId,` (L58); KEEP `isSurfaceBristleResponseId,` (still used L2078 + L2089); spray arm L2107 → `isBristleResponseId(selection.brushId) &&`; dab arm L2110 → `(colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&`; update the comment at L2098-2102 (the dab now normal/auto/photo — reveal+dab scatters; no photo availability requirement — the dab law; spray branch owns the bag in spray).
       2. `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`: import L31 swap `isSurfaceBristleResponseId,` → `isBristleResponseId,` (the only use was L513 — verify with a grep before removing); L513 → `isBristleResponseId(selection.brushId);`; L516 → `(colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&`; update the comment L504-509.
       3. `app/src/components/physic-paint/PhysicsPaintStudio.tsx` L3231: `(mode === 'normal' || mode === 'auto')` → `(mode === 'normal' || mode === 'auto' || mode === 'photo')`; update the comment above (the dab branch now also fires in Photo reveal — the reveal+dab scatter; the `() => null` source unchanged).
       4. `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx`: import L20 swap `isSurfaceBristleResponseId,` → `isBristleResponseId,`; L86 → `!isBristleResponseId(aquarelleSelectedTipId.value)`; update the `autoColorSprayDisabled` comment (the 9 Medium bristle responses — 8 surface + Pen 1B).
       5. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx`: L216 → `const dabModeLocked = dabColorMode === 'spray';`; L217-221 → `const dabModeLockedTitle = dabColorMode === 'spray' ? 'Photo spray — the spray uses the dab with photo colour' : undefined;`; rewrite the render-body comment (L206-210) and the group comment (L655-659) — the lock is Photo spray only (quick 261230-suy: in Photo reveal the dab is live and scatters the reveal print); keep the narrow reads of the three mode signals + `aquarelleColorModeFrom` untouched.
    E. App tests:
       NOTE: after A + B (the package now exports `isBristleResponseId`) and before ANY `pnpm --dir app ...` vitest/tsc step, run `pnpm --dir packages/efx-watercolor run build` — app tsc/vitest resolve `@efxlab/efx-watercolor` from `packages/efx-watercolor/dist`, and the new export must be in dist before app source can import it (Task 2 verify opens with the build for the same reason).
       1. `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts`:
          - L382 matrix test (`records nothing under Lift, or for non-surface responses, even in spray mode`): in spray mode keep `['round', 'flat']` bag-less; add a pen arm — with availability true + spray + pen → the five-field bag; availability false → no bag for pen.
          - L659-669 reveal test: `bristle-round` + dab ON + reveal → the bag now (five-field `{ count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 1 }`); toggle stays ON; add: reveal + dab ON + `pen` → the five-field bag (the spec's reveal + dab + pen row); add: reveal + dab ON + `round` → no bag (cross-family); reveal + dab OFF + `bristle-round` → no bag.
          - L695-719 (`drops the bag on cross-family pairs, pen and Lift...`): remove the pen expectations (pen now attaches) — add a pen normal-mode dab → bag assertion (or a new test); keep cross-family + Lift; add spray-mode-with-dab-ON + availability true → the spray bag (already covered by L671-693, so rename/trim only).
       2. `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts`:
          - The reveal lock test (L1960-1984) → rewrite: `the Photo reveal mode keeps the group interactive (the quick 261230-suy reveal arm leaves)` — `setAquarellePhotoRevealEnabled(true)`: toggle `disabled === false`, `dabToggleRaw()!.props?.['title']` undefined, `groupTitles(tree)` empty, sliders follow `!dabBrushOn`; leaving reveal changes nothing.
          - Subscription test (L2014-2041): after `setAquarellePhotoRevealEnabled(true)` → runs 5, the switch is NOT disabled (`false`), no reveal title (`groupTitles(tree!)` empty). Keep the spray assertions (runs 2 locked, 3 unlock, 4 auto unlock).
          - L2092-2095: pen on the Medium tool now renders the dab group (`expect(dabGroupRaw(), 'Pen 1B on the Medium tool').toBeTruthy()`); pen on the Watercolor tool stays undefined; rename the test.
          - Keep the spray lock test (L1930-1957) verbatim — the spray lock + title stay.
       3. `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts`: L1172-1174 change the non-bristle tip to `'round'` (disabled) and add `'pen'` → enabled (availability true); L1406 `expect(PANELS_SOURCE).toContain('isBristleResponseId');` (substring of the old literal does not match — safe).
       4. `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` L378-380: non-bristle tip → `'round'`; add `aquarelleSelectedTipId.value = 'pen'` → the spray tab is enabled (`disabled === false`) with availability true.
       5. `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` L10961: `expect(handler).toContain("(mode === 'normal' || mode === 'auto' || mode === 'photo') &&");`.
       6. `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — the spec §Gates "the live gates" unit test (the file already reads `AquarelleCanvasLayer.tsx` verbatim as `layer` at module scope; there is no `AquarelleCanvasLayer.test.ts`). Append a new describe `quick 261230-suy live photo gates` at the end of the file:
          - slice: `const sprayAt = layer.indexOf('const sprayEnabledForSelection ='); const gates = layer.slice(sprayAt, layer.indexOf('engine.setBrush(buildBrushForStroke(selection.brushId, {', sprayAt));`
          - it('sprayEnabledForSelection reads isBristleResponseId — the nine bristle responses'): `expect(gates).toContain('isBristleResponseId(selection.brushId);')`, `expect(gates).toContain("colorMode === 'spray' &&")`, `expect(gates).toContain('aquarellePhotoTipsAvailable.value &&')`.
          - it('dabEnabledForSelection admits the photo colour mode'): `expect(gates).toContain("(colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&")`, `expect(gates).toContain('isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value);')`.
          - it('imports isBristleResponseId from the package for the widened spray gate'): `const importBlock = layer.slice(0, layer.indexOf("} from '@efxlab/efx-watercolor';"));` then `expect(importBlock).toContain('\n  isBristleResponseId,\n')`.
          These fail before D.2 lands (the old predicate and the two-mode colour arm) and pass after it.
       7. Re-run each file whole; leave unrelated tests alone.
    Run the task verify.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor exec vitest run src/playground/brushBridge.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <done>
    `isBristleResponseId` is exported at the package root and drives the photoTips attach gate, the three spray gates and `isDabBrushResponseId('brush')`; `sprayDefaultMask` and `solidPressureSize` stay surface-only; the dab colour-mode arm is `normal | auto | photo` at the snapshot gate, the live bind and the press seam; the `AquarelleGlobalsPanel` dab lock is spray-only (the reveal lock + title gone); the live-gate source pins in `aquarelleLayerContract.test.ts` cover the spray/dab gates; the rewritten package/app tests pass and both type checks are clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Probe rows (Pen 1B print, reveal+dab scatter) + re-recorded photo-tips baseline + skill docs + full gate chain + SUMMARY (suy-04)</name>
  <files>
    packages/efx-watercolor/probe/medium-engine/probe.ts
    packages/efx-watercolor/probe/medium-engine/harness.test.ts
    packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
    .claude/skills/efx-paint-photo-placement/SKILL.md
    .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    .claude/skills/efx-paint-auto-color/SKILL.md
    .planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md
  </files>
  <action>
    A. `packages/efx-watercolor/probe/medium-engine/probe.ts`:
       1. `ScriptEntry` (L798-850): extend the `tool?:` union with `'photoPrint'` (comment: quick 261230-suy — the Pen 1B photo-print rows replay through the same script path; `makeStroke` already forwards `entry.tool ?? 'brush'` to `toStudioStroke`, and `photoPrint` is a first-class AquarelleTool).
       2. In the `photo-tips` scenario, immediately BEFORE `dabEngine.bristleTravel = bristleTravelOriginal` (L18239), append the two rows (plain Pen 1B strokes — the existing brush id `'pen'`, NOT a new brush; a photo base bound via `engine.setPhotoBase(canvas, 1)`):
          - Build a synthetic photo canvas from `photoTipsSource` (the scenario's two-colour split, e.g. a `document.createElement('canvas')` of `sheet x sheet` — the `photo-blend` precedent — filled `BLENDER_MIX_RED` where u < 0.5 and `BLENDER_MIX_BLUE` elsewhere; draw it so `engine.setPhotoBase(canvas, 1)` binds a real photo base; remember to clear the photo base / reset the sheet between arms as `freshSheet()` does — check whether resetSheet clears it and restore with `setPhotoBase(null)` if needed).
          - Entry helper: build pen ScriptEntry objects inline (tool `'photoPrint'`, `brushId: 'pen'`, `params: { ...STROKE_PARAMS }` — or the pen's shipped record bag — and optional `photoTips`/`tipColors`); do NOT change `blenderEntry`'s fixed `brushId` if you can build the entries inline cleanly.
          - Row `penPrint`: live arm — `freshSheet()`, `engine.setPhotoBase(canvas, 1)`, `engine.setBrush(buildBrushForStroke('pen', {}))`, then the live queue cadence (`engine.scriptBegin('photoPrint', first.x, first.y, first.p, 'Stroke')`, `live.queue.push(...)` + `engine.tick(END_DT)` per point, `engine.scriptEnd()`, tick, `settleAll()`, `liveDigest()`), a replay arm (freshSheet + `setPhotoBase(canvas, 1)` + `adapter.applyStroke(makeStroke(penPrintEntry))` + `settleAll()` + `liveDigest()`), and region evidence via `photoTipsRegion(left)` / `photoTipsRegion(right)` — the pen reveals the photo (left red share, right blue share above the area-zero thresholds; no `far` deposits). Fields: e.g. `{ liveDigest, replayDigest, left, right, far, pass }` with `pass` = live digest === replay digest, left.redShare > left.blueShare and > 0, right.blueShare > right.redShare and > 0, `blankAllZero(far)`.
          - Row `revealDabScatter`: the reveal+dab scatter — `freshSheet()`, `engine.setPhotoBase(canvas, 1)`, a `'pen'` brush (the existing Pen 1B brush id, per the CONTEXT.md locked decision — both rows are plain Pen 1B strokes) carrying `photoTips: photoTipsBag`, `engine.setTipColorSource(() => null)` (the reveal+dab base-colour source, mirroring the app's press seam), a `photoPrint` live stroke across the boundary; collect the returned hexes (the source returns null → the app records the base colour; in the probe record `tipColors` = `photoTipsPoints`-count × the stroke base colour, e.g. `Array.from({ length: count }, () => BLENDER_MIX_RED)`? — the exact recorded tipColors must be the base colour hex the app records: the layer wrapper pushes `(hex ?? (strokeBaseColor ?? color))`; the probe's reveal+dab arm uses a fixed base colour, e.g. `BLENDER_MIX_RED`); then record the entry `{ tool: 'photoPrint', photoTips: photoTipsBag, tipColors }` and replay twice through `adapter.applyStroke` (fresh sheet + `setPhotoBase`) → equal digests; a bag-less control (single tip) digest differs (the scatter is real). Fields: e.g. `{ scatterDigest, replayDigest, singleDigest, scatterDiffersFromSingle, pass }`.
          - Fold both rows into `photoTipsCapture`: `rows: { ...existing, penPrint: rowPenPrint, revealDabScatter: rowRevealDabScatter }` (append AFTER `jitter`) and `pass: ...existing conjunction && rowPenPrint.pass && rowRevealDabScatter.pass`.
       3. `harness.test.ts` L4943: `PHOTO_TIPS_ROWS = ['colourPosition', 'replayDigest', 'liveVsReplay', 'perf', 'jitter', 'penPrint', 'revealDabScatter']`; adjust any other photo-tips row pin that breaks.
       4. Re-record: `cd packages/efx-watercolor/probe/medium-engine && node run.mjs --gate photo-tips --scenario photo-tips` (writes `/tmp/medium-engine/photo-tips.json`; run.mjs ships `wc/default-oil-large`), copy `/tmp/medium-engine/photo-tips.json` → `baselines/photo-tips.json`, then `node compare.mjs photo-tips` (exit 0). No other baseline file may change (`git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` lists ONLY `photo-tips.json`).
       NOTE: if the run needs a browser/Chrome, follow the existing `run.mjs` harness as-is (do not modify run.mjs/compare.mjs).
    B. Skill docs (keyword-rich, standards not incident reports):
       1. `.claude/skills/efx-paint-photo-placement/SKILL.md` L168-170: Pen 1B is now admitted through `isBristleResponse(this.brush)` beside the watercolor group; document the four neutral print gathers (`BRISTLE_PRINT_GATHER_NEUTRAL`, `bristle*PrintNeutralFS`, derived from the extended `BRISTLE_GATHER`) + the `gatherProgram` non-surface branch via `printGatherNeutralProgram` (layer path covered); `SURFACE_BRISTLE_RESPONSE_IDS` stays 8.
       2. `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` L51-57: update the Pen 1B exception note — the photo/dab tools are now admitted (photo reveal via the neutral print gather, spray + dab gates via `isBristleResponseId`); the surface routing stays the 8 surface responses (do not re-add `pen` to the surface set).
       3. `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md`: the family gate L361-364 (`isBristleResponse(base) || isWatercolorResponse(base)` — Pen 1B now carries the bag; `sprayDefaultMask` + `solidPressureSize` stay surface-only); the three spray gates + `isDabBrushResponseId('brush')` read `isBristleResponseId`; the dab colour-mode arm `normal | auto | photo` (snapshot, live, press seam) and the reveal+dab scatter law (`sprayCmdPrint` keeps the spray Cmd print single-tip; `{ photoTips, tipColors }` pair); the Paint-tab dab lock bullet (L426-434) → spray only; the probe scene section L428-443 → the two new rows + re-recorded baseline.
       4. `.claude/skills/efx-paint-auto-color/SKILL.md`: description keywords (L3) — add `isBristleResponseId`, "Pen 1B photo reveal / spray / dab", "reveal + dab scatter", "sprayCmdPrint"; the dab gate section L250-266 → `normal | auto | photo`; the Paint-tab dab lock section L426-434 → spray only (the reveal arm removed; the reveal+dab scatter).
    C. Full gate chain from the repo root, in order: `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run`; `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` (green except the tolerated pre-existing failures — fix any NEW failure in a file this quick touched); `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` shows only `photo-tips.json`; confirm payload/codec/AQTL untouched (`git status --porcelain packages/efx-watercolor/src/payload` empty).
    D. Write `.planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md` in English: status; requirements suy-01..suy-04 with evidence for each; files modified; the gate results verbatim; the decisions (the neutral print gather derived from the extended `BRISTLE_GATHER`; `printGatherNeutralProgram` + `gatherPrintNeutral`; `sprayCmdPrint` pointerdown-only / never recorded; tip-colour-source condition; `isBristleResponseId`; attach gate; the `photo` colour-mode arm; spray-only dab lock; the probe rows `penPrint` / `revealDabScatter` + the re-recorded baseline; the skill docs); and an "Artist live-UAT — PENDING" section with the spec acceptance rows 1-11 VERBATIM, each marked PENDING:
           - 1 | Photo reveal ON, Pen 1B, reveal stroke over the photo | the photo pixels are revealed through the pen's tip; light press faint, firm press full, repeated passes accumulate; Opacity / Edge blur behave as on the Medium rows
           - 2 | Photo reveal ON, Pen 1B, no photo on the key | nothing paints
           - 3 | Photo reveal ON, Dab brush ON (e.g. Solid Bristle) | the reveal stroke scatters: each tip reveals the photo at its landing position; undo/redo, leave-reopen and Play Script bake replay identically
           - 4 | Photo reveal ON, Dab brush OFF | single tip (unchanged)
           - 5 | Photo reveal ON, Dab brush ON, Watercolor response | scatter reveal (fluid reveal law unchanged)
           - 6 | Photo spray ON, Pen 1B (photo placement on the key) | the spray paints photo-coloured pen tips; the spray panel is enabled on Pen 1B; Cmd + press on the pen spray = plain single-tip print
           - 7 | Solid color, Dab brush ON, Pen 1B | the Paint-tab Dab brush group shows on Pen 1B and the pen scatters normal-colour pen dabs (per-response memory)
           - 8 | Photo spray mode ON vs Photo reveal mode ON | spray: the Dab brush group stays locked with its title; reveal: the group is interactive (Quick 21 lock removed for reveal only)
           - 9 | Photo reveal ON + Dab brush ON + Pen 1B | scatter reveal with the pen tip (both features together)
           - 10 | Photo reveal ON + Dab brush ON, then toggle Dab OFF and paint again | the next stroke is the single-tip print; the recorded strokes replay their own shape
           - 11 | Existing records, existing baselines | unchanged — every existing baseline digest byte-identical; no payload/codec/AQTL change
       Then run `git status` and report the changed files (do not commit unless the orchestrator asks).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir app exec tsc --noEmit && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && (cd packages/efx-watercolor/probe/medium-engine && node compare.mjs photo-tips) && test -z "$(git status --porcelain packages/efx-watercolor/src/payload)" && bash -c 'out=$(git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines); n=$(printf "%s\n" "$out" | grep -c "photo-tips.json" || true); total=$(printf "%s\n" "$out" | grep -c . || true); [ "$n" = "1" ] && [ "$total" = "1" ] || { printf "%s\n" "$out"; exit 1; }; out2=$(pnpm --dir app exec vitest run 2>&1 || true); printf "%s\n" "$out2" | grep -q "Test Files" || { printf "%s\n" "app vitest did not run"; exit 1; }; fail=$(printf "%s\n" "$out2" | grep -E "^ FAIL " | grep -vE "PhysicsPaintReferenceGhost|projectIoFailureDialog|PhysicsPaintLoopClipRail|physicPaintBridge" || true); if [ -n "$fail" ]; then printf "%s\n" "$fail"; exit 1; fi; printf "%s\n" "$out2" | tail -4'</automated>
  </verify>
  <done>
    The probe `photo-tips` scenario carries the two appended Pen 1B rows (`penPrint`, `revealDabScatter`) and `baselines/photo-tips.json` is re-recorded (`compare.mjs photo-tips` exit 0) with every other baseline byte-identical; `harness.test.ts`'s `PHOTO_TIPS_ROWS` matches; the four skill docs describe the new laws; the full gate chain is green (app tsc + app vitest; package build/check/vitest); payload/codec/AQTL untouched; `261230-suy-SUMMARY.md` exists with suy-01..suy-04 evidence and the spec acceptance rows 1-11 verbatim PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| photoPrint dab guard + gather selection | the print gather substitution is gated on `dabPhotoPrint` and the response family; Pen 1B must take the NEUTRAL print gather only — never a surface permutation, never the non-extended gather (the print alpha would read a missing `g.shape`) |
| per-stroke flag `sprayCmdPrint` | pointerdown-only; preserves the orb-2 spray Cmd print as the ONE neutral tip (no scatter, no seeded draws, no tip colours); must never be recorded or decoded from a record |
| record boundary (`{ photoTips, tipColors }`) | the reveal+dab scatter must record the pair (self-contained replay); the spray Cmd print must never record tipColors (no pair) — the condition is gated on both the bag and the flag |
| baseline / record identity | every existing baseline digest byte-identical except the re-recorded `baselines/photo-tips.json`; no payload/codec/AQTL change; no new dependency |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261230-suy-01 | Tampering | shader gather substitution (`shaders.ts` + `Engine.gatherProgram`) | high | mitigate | additive-only exports (`BRISTLE_PRINT_GATHER_NEUTRAL` built from the extended `BRISTLE_GATHER`; the four `*PrintNeutralFS` via the shipped helpers); the non-surface branch is gated on `dabPhotoPrint` and the four `which` values only (`bristleRelief` excluded); existing exports untouched; pinned by `photoPrint.test.ts` shader/gather pins and the package vitest + check |
| T-261230-suy-02 | Tampering | tip loop + `sprayCmdPrint` (`Engine.ts`) | medium | mitigate | the flag is computed before the retool, defaults false in `scriptBegin` and the pointerdown literal, never recorded (payload/codec contain no `sprayCmdPrint` — pinned); the tip-loop + tip-colour-source conditions gate the scatter on the flag; behaviour tests (scatter count, spray Cmd single tip 0 source calls) in `enginePhotoTips.test.ts` |
| T-261230-suy-03 | Elevation of privilege (capability widening) | `isBristleResponseId` gates (`brushBridge.ts`, app seams) | medium | mitigate | the widening uses ONE predicate (the 9 bristle responses) and leaves `isSurfaceBristleResponseId` / `photoSurface` untouched for the surface-only features (sprayDefaultMask, solidPressureSize, tipOffset, burial, marker); unit matrices in brushBridge.test.ts + the app snapshot/live/panel pins; `tsc --noEmit` catches dead imports |
| T-261230-suy-04 | Tampering | reveal+dab record pair / replay parity | medium | mitigate | the print-scatter tips call `tipColorSource` only when not the spray Cmd print → the `{ photoTips, tipColors }` pair recorded; the probe `revealDabScatter` row proves live = replay digest and differs from the single-tip control; the spray Cmd print no-source path pinned |
| T-261230-suy-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependency and no install task in this plan — `package.json`, lockfiles and `Cargo.toml` untouched; the package-legitimacy gate is not triggered; no payload/codec/AQTL edit |
</threat_model>

<verification>
- `pnpm --dir packages/efx-watercolor exec vitest run src/playground/photoPrint.test.ts src/playground/enginePhotoTips.test.ts src/playground/solidMarker.test.ts src/playground/brushBridge.test.ts` — green (neutral print gathers + guard + branch pins; scatter/sprayCmdPrint/tip-source behaviour; predicate matrices; the solidMarker Engine count pins at 13 / 10 / 4).
- `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts src/components/physic-paint/view/RightPanelColorModesTab.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — green (snapshot/live/panel gates; the live-gate source pins; spray-only dab lock; press-seam arm).
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run` — green.
- `cd packages/efx-watercolor/probe/medium-engine && node compare.mjs photo-tips` — exit 0; `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` lists only `photo-tips.json`.
- `pnpm --dir app exec vitest run` — green except the tolerated pre-existing failures; no NEW failure in a file this quick touched.
- `git status --porcelain packages/efx-watercolor/src/payload` — empty (no payload / codec / AQTL change).
- `grep -n "BRISTLE_PRINT_GATHER_NEUTRAL\|bristleDepositPrintNeutralFS\|printGatherNeutralProgram\|gatherPrintNeutral" packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/Engine.ts` — the neutral print gathers + branch present.
- `grep -n "isBristleResponseId" packages/efx-watercolor/src/playground/brushBridge.ts packages/efx-watercolor/src/playground/index.ts app/src/components/physic-paint/view/aquarelleRecordState.ts app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` — predicate defined, exported, used at the widened gates.
- `grep -n "dabModeLocked" app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` — spray-only lock.
- Live UAT (artist, screenshots — no automated UI test): the acceptance rows 1-11 in the SUMMARY.
</verification>

<success_criteria>
- suy-01: the photoPrint guard admits `isBristleResponse(this.brush)`; the four neutral print gathers exist and are selected in `gatherProgram`'s non-surface branch via `printGatherNeutralProgram`; the layer path is covered; the shared print law and `SURFACE_BRISTLE_RESPONSE_IDS` (8) are unchanged; the solidMarker.test.ts count pins are updated in the same task (union 13, surface 10, bristle 4).
- suy-02: `isBristleResponseId` (9 bristle responses) is exported and drives the photoTips attach gate, the three spray gates and `isDabBrushResponseId('brush')`; `sprayDefaultMask` + `solidPressureSize` stay surface-only; the live gates are pinned by the `aquarelleLayerContract.test.ts` source pins.
- suy-03: the tip loop + tip-colour-source conditions gate the reveal+dab scatter on the bag and the pointerdown-only `sprayCmdPrint` flag; the dab colour-mode arm is `normal | auto | photo` at snapshot / live bind / press seam; the `AquarelleGlobalsPanel` dab lock is spray-only.
- suy-04: the probe `photo-tips` scenario carries the two appended Pen 1B rows; `baselines/photo-tips.json` re-recorded with every other baseline byte-identical; skill docs updated; full gate chain green; `261230-suy-SUMMARY.md` written with suy-01..suy-04 evidence and acceptance rows 1-11 verbatim PENDING.
- No new dependency, no payload/codec/AQTL change, no CSS rule change, no dev server, no watch mode.
</success_criteria>

<assumption_delta_decision>
no change — the neutral print gather is additive (lazy, first Pen 1B print); the pointerdown-only `sprayCmdPrint` flag is never recorded; the predicate widening is app/engine-side only; no payload/codec/AQTL change; no new dependency.
</assumption_delta_decision>

<output>
Create `.planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md` when done
</output>
