---
phase: 261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe
plan: 01
subsystem: paint-photo-reveal
tags: [physic-paint, aquarelle, photo-reveal, photo-spray, dab-brush, pen-1b, neutral-print-gather, preact-signals, tdd, probe]

# Dependency graph
requires: []
provides:
  - "Pen 1B photo reveal in the engine: the photoPrint dab guard reads isBristleResponse(this.brush) (9 Medium bristle responses + the 11 watercolor responses); the NEUTRAL print gathers BRISTLE_PRINT_GATHER_NEUTRAL (from the EXTENDED BRISTLE_GATHER) + the four *PrintNeutralFS via printGatherNeutralProgram in gatherProgram's non-surface print branch; SURFACE_BRISTLE_RESPONSE_IDS stays 8"
  - "sprayCmdPrint pointerdown-only Stroke flag (never recorded) keeps the spray Cmd print the ONE neutral tip; the tip loop scatters a photoPrint stroke carrying the bag; the tip colour source admits print-scatter tips so the reveal+dab print records the { photoTips, tipColors } pair"
  - "isBristleResponseId(brushId) = isBristleResponse(presetFor(brushId)) (9 Medium bristle responses: the 8 surface responses + Pen 1B), exported at the package root; drives the photoTips attach gate (with isWatercolorResponse), the three spray gates and isDabBrushResponseId('brush'); sprayDefaultMask + solidPressureSize stay surface-only"
  - "the dab colour-mode arm is normal | auto | photo at all three seams (record snapshot, live bind, press seam) — reveal+dab scatters the reveal print; AquarelleGlobalsPanel dab lock is spray-only (dabModeLocked = dabColorMode === 'spray')"
  - "probe photo-tips scenario rows penPrint + revealDabScatter + re-recorded baselines/photo-tips.json (compare PASS; every other baseline byte-identical); PHOTO_TIPS_ROWS seven rows; five skill docs updated"
affects: [efx-paint-photo-placement, efx-paint-solid-bristle, efx-paint-auto-color, efx-studio-paint, AquarelleGlobalsPanel, PhysicsPaintStudio, AquarelleCanvasLayer, aquarelleRecordState]

# Actuals (#2632) — same estimateTokens scale (chars/4) as the plan's estimate: Read output (~1.05M chars) + diff (159,347 chars: 74,541 committed + 84,806 Task 3 working tree) + verification output (~40k chars).
actuals:
  tokens: 300000
  basis: touched
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "neutral print gathers derived from the EXTENDED BRISTLE_GATHER (the print alpha reads g.shape) — NEVER from the non-extended BRISTLE_GATHER_NEUTRAL; one lazy gatherPrintNeutral record behind printGatherNeutralProgram, no offset/corner variants (surface-only)"
    - "pointerdown-only Stroke flag (sprayCmdPrint) computed BEFORE the tool retool and defaulted false in scriptBegin — never recorded, never decoded"
    - "ONE widened family predicate isBristleResponseId for the photo gates; the surface predicate (isSurfaceBristleResponseId / photoSurface) stays the 8 surface responses for the surface-only features"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/photoPrint.test.ts
    - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/brushBridge.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "BRISTLE_PRINT_GATHER_NEUTRAL = `${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}` — derived from the EXTENDED gather because print alpha reads g.shape; the four neutral print consumers built via the shipped photoPrintDeposit / photoPrintCover / photoPrintMarker helpers; no offset/corner variants (tipOffset 1 and corner are surface-only)"
  - "printGatherNeutralProgram(which) is one lazy gatherPrintNeutral record keyed by bristleDeposit | bristleCover | bristleCoverLayer | bristleMarker; gatherProgram's non-surface branch returns it before baseGatherProgram, gated on this.dabPhotoPrint and the four which values only (bristleRelief stays the neutral relief gather)"
  - "The photoPrint dab guard reads isBristleResponse(this.brush) — the 9 Medium bristle responses (8 surface + Pen 1B) + the watercolor group — and stays behind photoPrintBound(); SURFACE_BRISTLE_RESPONSE_IDS stays the 8 surface responses (Pen 1B never joins the surface routing)"
  - "sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed computed BEFORE the tool = 'photoPrint' retool; pointerdown-only, false in scriptBegin, never recorded (no payload/codec/AQTL change)"
  - "Tip loop: if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) — a photoPrint stroke with a bag scatters count tips; the spray Cmd print keeps the ONE neutral tip"
  - "Tip colour source: b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null — the reveal+dab print fills one base-colour hex per tip and records the { photoTips, tipColors } pair; the spray Cmd print never samples the source"
  - "isBristleResponseId(brushId) = isBristleResponse(presetFor(brushId)) (9 ids), exported at the package root; the photoTips attach gate is isBristleResponse(base) || isWatercolorResponse(base); sprayDefaultMask + solidPressureSize stay surface-only reads of photoSurface"
  - "isDabBrushResponseId(brushId, 'brush') returns isBristleResponseId(brushId) (tool 'watercolor' unchanged) — the Paint-tab dab group shows on Pen 1B"
  - "The dab colour-mode arm is normal | auto | photo at the record snapshot (aquarelleRecordState), the live bind (dabEnabledForSelection, AquarelleCanvasLayer) and the press seam (PhysicsPaintStudio); the reveal+dab scatter scatters the reveal print"
  - "AquarelleGlobalsPanel dab lock is spray-only: const dabModeLocked = dabColorMode === 'spray'; the reveal arm and its title are removed (the Quick 21 lock narrowed to Photo spray)"
  - "Probe rows are plain Pen 1B strokes (existing 'pen' brush id) over a synthetic two-colour photo base bound with engine.setPhotoBase(photoBaseCanvas, 1); penPrint = live digest === replay digest + left red / right blue shares + far blank; revealDabScatter = scatter digest === replay twice, differs from the bag-less single tip, sourceCalls === tipColorsLength"
  - "No new dependency, no persisted key, no payload/codec/AQTL change; every other baseline byte-identical"

patterns-established:
  - "Neutral (non-surface) print gather family for the Pen 1B exception — derived from the extended gather, selected in gatherProgram's non-surface branch under dabPhotoPrint"
  - "ONE widened family predicate (isBristleResponseId) for photo/dab capabilities beside the untouched surface predicate for surface-only features"

requirements-completed: [suy-01, suy-02, suy-03, suy-04]

# Measured from the plan ledger (.git/gsd-plan-head-before-261230-suy-01) (#3968).
commits: 3
plan_head_before: cd99387293965b345f6113c83d8be8d6ef8765ac
plan_head_after: d86aa740ec270d0a51b8b03b598ad8d66d05a625

coverage:
  - id: D1
    description: "Pen 1B photo reveal in the engine — the photoPrint dab guard reads isBristleResponse(this.brush) (9 Medium bristle responses + watercolor, behind photoPrintBound()), the NEUTRAL print gather BRISTLE_PRINT_GATHER_NEUTRAL + four *PrintNeutralFS via printGatherNeutralProgram in gatherProgram's non-surface print branch; sprayCmdPrint pointerdown-only flag keeps the spray Cmd print the ONE neutral tip; the tip loop scatters a print bag; the tip colour source admits print-scatter tips"
    requirement: "suy-01"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts#the print guard admits the nine bristle responses and the watercolor group"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts#derives the neutral print gather from the EXTENDED gather and the four neutral print consumers"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts#threads the pointerdown-only sprayCmdPrint flag through the Stroke field and scriptBegin, never recorded"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/photoPrint.test.ts#a print dab scatters with a bag; the spray Cmd print keeps the ONE neutral tip and never samples the source (quick 261230-suy)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts#quick 261230-suy — the print scatters with a bag (4 tests)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#selects the marker program through the brush-strict gather map (Engine count pins 13 / 10 / 4)"
        status: pass
      - kind: integration
        ref: "packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json rows.penPrint (node compare.mjs photo-tips PASS)"
        status: pass
    human_judgment: false
  - id: D2
    description: "isBristleResponseId (9 Medium bristle responses = the 8 surface responses + Pen 1B) exported at the package root; the photoTips attach gate is isBristleResponse(base) || isWatercolorResponse(base) (sprayDefaultMask / solidPressureSize stay surface-only); the three spray gates (record snapshot, sprayEnabledForSelection, autoColorSprayDisabled) read isBristleResponseId; isDabBrushResponseId('brush') → isBristleResponseId"
    requirement: "suy-02"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/brushBridge.test.ts#isBristleResponseId (quick 261230-suy)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts#quick 261230-suy live photo gates"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts#the Photo spray summary is natively disabled without availability, on lift, or for a null / non-surface tip (Pen 1B enabled)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts#the Photo spray sub-tab is disabled by the spray gate and the disabled prop disables all four tabs (Pen 1B enabled)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts#records nothing under Lift, or for non-bristle responses, even in spray mode; Pen 1B records the bag"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts#bristle responses attach the bag but never the default mask (quick 261230-suy)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Dab colour-mode arm normal | auto | photo at the snapshot, live-bind and press seam (reveal+dab scatter records { photoTips, tipColors }); the AquarelleGlobalsPanel dab lock is spray-only (dabModeLocked = dabColorMode === 'spray', spray title only); a recorded photoPrint stroke carrying the bag replays scatter; the probe revealDabScatter row proves live = replay twice and differs from the single tip"
    requirement: "suy-03"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts#dabEnabledForSelection admits the photo colour mode"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts#with the toggle ON in Photo reveal mode, the dab scatters the reveal print (quick 261230-suy)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts#the Photo reveal mode keeps the group interactive (the quick 261230-suy reveal arm leaves)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#installs the Photo spray press seam on the stack pointerdown capture beside onAutoColorSample, non-consuming"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts#sprayCmdPrint keeps the ONE neutral tip and never calls the source"
        status: pass
      - kind: integration
        ref: "packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json rows.revealDabScatter (scatterDigest 9e906cc9 = replay twice, singleDigest b6f646f5, sourceCalls 545 = tipColorsLength 545)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Probe photo-tips scenario rows penPrint + revealDabScatter, PHOTO_TIPS_ROWS seven rows in harness.test.ts, re-recorded baselines/photo-tips.json (compare.mjs photo-tips PASS, every other baseline byte-identical), five skill docs, full gate chain green (package build/check/vitest, app tsc, app vitest except the tolerated pre-existing failures), payload/codec/AQTL untouched"
    requirement: "suy-04"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts#records the Pen 1B photo reveal row and records the reveal+dab scatter row (269 tests)"
        status: pass
      - kind: other
        ref: "cd packages/efx-watercolor/probe/medium-engine && node compare.mjs photo-tips (RESULT: PASS — all 12 fields equal)"
        status: pass
      - kind: other
        ref: "pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run (80 files, 2170 passed | 8 skipped)"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec tsc --noEmit (exit 0); pnpm --dir app exec vitest run (533 passed files, 10 tolerated pre-existing failures in ReferenceGhost / projectIoFailureDialog / LoopClipRail)"
        status: pass
      - kind: other
        ref: "git status --porcelain packages/efx-watercolor/src/payload (empty); baselines shows only photo-tips.json"
        status: pass
    human_judgment: false
  - id: D5
    description: "Artist live UAT rows 1-11 — Pen 1B photo reveal look (press faint/firm, accumulate, Opacity/Edge blur), no-photo no-paint, reveal+dab scatter + replay, spray on Pen 1B + Cmd print single tip, dab group on Pen 1B in Solid color, spray-locked vs reveal-interactive dab group, combined reveal+dab+Pen 1B, toggle-off single tip, existing records/baselines unchanged"
    verification: []
    human_judgment: true
    rationale: "The live look of the Pen 1B reveal (press response, accumulation), the spray tips and the Paint-tab dab-group lock need the artist's eyes in the running app; live UAT is the authority — APPROVED (artist) live UAT 2026-12-31 (11/11 rows)"

# Metrics
duration: 14min
completed: 2026-12-31
status: complete
---

# Quick 261230-suy: Pen 1B photo reveal / spray / dab + Dab brush in Photo reveal Summary

**Pen 1B joins photo reveal through a NEUTRAL print gather derived from the extended `BRISTLE_GATHER` (guard now `isBristleResponse(this.brush)`), `isBristleResponseId` widens the spray/dab gates to the 9 Medium bristle responses, the dab colour-mode arm admits `photo` (reveal+dab scatters the reveal print) and the Paint-tab dab lock narrows to Photo spray only**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-31T10:44:50Z
- **Completed:** 2026-12-31T10:58:20Z
- **Tasks:** 3
- **Files modified:** 28 (5 package source/test Task 1; 14 package+app Task 2; 2 probe + 1 baseline + 5 skill docs + 1 scattering pin Task 3)

## Accomplishments

- **Pen 1B photo reveal (suy-01):** `shaders.ts` adds additive `BRISTLE_PRINT_GATHER_NEUTRAL = \`${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}\`` (from the EXTENDED gather — print alpha reads `g.shape`) + `bristleDepositPrintNeutralFS` / `bristleCoverPrintNeutralFS` / `bristleCoverLayerPrintNeutralFS` / `bristleMarkerPrintNeutralFS` via the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker` helpers (L4660+). `Engine.ts`: the `photoPrint` dab guard (L5425) is now `if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;`; `gatherPrintNeutral` field (L970) + `printGatherNeutralProgram(which)` (L6748) + `gatherProgram` non-surface branch (L6810) returns the neutral print program for `bristleDeposit | bristleCover | bristleCoverLayer | bristleMarker` under `this.dabPhotoPrint` (`bristleRelief` excluded — the neutral relief gather stays); `SURFACE_BRISTLE_RESPONSE_IDS` stays the 8 surface responses.
- **Reveal+dab scatter + spray Cmd print (suy-01/suy-03):** `Stroke` field `sprayCmdPrint: boolean` (L546; `scriptBegin` default false L3005; pointerdown literal L4376) computed `const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;` (L4354) BEFORE the `tool = 'photoPrint'` retool — pointerdown-only, never recorded. Tip loop L5664: `if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {` — a photoPrint stroke with a bag scatters `count` tips; the spray Cmd print keeps the ONE neutral tip. Tip colour source L5696: `b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null` — the reveal+dab print records the `{ photoTips, tipColors }` pair; the spray Cmd print never samples the source.
- **Widened gates (suy-02):** `isBristleResponseId(brushId)` in `brushBridge.ts` L343 (`isBristleResponse(presetFor(brushId))` — the 9 Medium bristle responses: the 8 surface responses + Pen 1B), exported at the package root (`index.ts`); the `resolveStrokeBrush` photoTips attach gate is `isBristleResponse(base) || isWatercolorResponse(base)` while `sprayDefaultMask` + `solidPressureSize` stay surface-only reads of `photoSurface`; the three spray gates read `isBristleResponseId` — record snapshot (`aquarelleRecordState.ts`), `sprayEnabledForSelection` (`AquarelleCanvasLayer.tsx` L515), `autoColorSprayDisabled` (`PhysicsPaintAutoColorPanels.tsx` L88); `isDabBrushResponseId(brushId, 'brush')` returns `isBristleResponseId(brushId)`.
- **Dab in Photo reveal + spray-only lock (suy-02/suy-03):** the dab colour-mode arm is `normal | auto | photo` at the record snapshot, the live bind (`dabEnabledForSelection`) and the press seam (`PhysicsPaintStudio.tsx`); `AquarelleGlobalsPanel.tsx` L218 `const dabModeLocked = dabColorMode === 'spray';` + spray-only `dabModeLockedTitle` (`Photo spray — the spray uses the dab with photo colour`) — the Quick 21 reveal arm and its title are removed.
- **Probe + baseline (suy-04):** `probe.ts` `photo-tips` scenario appends two Pen 1B rows — `penPrint` (L18310: synthetic two-colour `photoBaseCanvas` bound with `engine.setPhotoBase(photoBaseCanvas, 1)`, live cadence vs replay, left red / right blue shares, far blank; live = replay digest `b5247ce4`) and `revealDabScatter` (L18380: `photoTips: photoTipsBag` + counting `() => null` tip colour source recording `BLENDER_MIX_RED` tipColors, live = replay twice `9e906cc9`, differs from the bag-less single-tip `b6f646f5`, `sourceCalls` 545 = `tipColorsLength` 545); folded into `photoTipsCapture.rows` after `jitter` (L18409-18410) and `.pass`. `harness.test.ts` `PHOTO_TIPS_ROWS` seven rows (L4950) + pins + two behaviour tests. `baselines/photo-tips.json` re-recorded: report digests paper `cc32bb42` / transparent `b6f646f5` / white `d4116587` / pigment `67623388` (unchanged), bake 7443 ms, render 30 ms, pass true, verdict `MEDIUM-ENGINE CAPTURED`; `node compare.mjs photo-tips` → RESULT: PASS (all 12 fields equal). Every other baseline byte-identical.
- **Skill docs:** `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` + `references/photo-tips.md` + `SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` describe the neutral print gathers, `isBristleResponseId`, the spray-only dab lock, the reveal+dab scatter and the two probe rows.
- **Full gate chain green** (package build/check/vitest, app tsc, app vitest except the tolerated pre-existing failures); payload/codec/AQTL untouched; no new dependency.

## Task Commits

Each task was committed atomically:

1. **Task 1 (suy-01): Pen 1B photo reveal — neutral print gathers, guard, branch, reveal+dab scatter** - `b0aee945b` (feat)
2. **Task 2 (suy-02): isBristleResponseId + widened photo gates + reveal colour-mode arm + spray-only dab lock** - `ab0cc7ecb` (feat)
3. **Task 3 (suy-04): probe rows penPrint + revealDabScatter, re-recorded photo-tips baseline, skill docs** - `d86aa740e` (feat)

**Plan metadata:** committed by the orchestrator (SUMMARY/STATE/PLAN left uncommitted by the executor).

## Requirements evidence

- **suy-01** (Pen 1B photo reveal + neutral print gathers + reveal+dab scatter): `shaders.ts` L2279 `export const BRISTLE_PRINT_GATHER_NEUTRAL = \`${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}\`;` + the four `*PrintNeutralFS` exports (L4660+) via the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker`; `Engine.ts` guard L5425 (the eight-id surface set stays: `SURFACE_BRISTLE_RESPONSE_IDS` untouched); `gatherPrintNeutral` L970, `printGatherNeutralProgram` L6748 (lazy record, no offset/corner variants, four keys), `gatherProgram` non-surface branch L6810 gated on `this.dabPhotoPrint`; `sprayCmdPrint` field L546 / default L3005 / computed L4354 / literal L4376; tip loop L5664; tip colour source L5696. `solidMarker.test.ts` Engine count pins moved 11 → 13 (union), 11 → 10 (`isSurfaceBristleResponse(this.brush)`), 3 → 4 (`isBristleResponse(this.brush)`). Tests: `photoPrint.test.ts` 4 new + rewritten pins, `enginePhotoTips.test.ts` describe `quick 261230-suy — the print scatters with a bag` (4 tests: Pen 1B photoPrint paints when the photo base is bound; a print stroke with a bag scatters count tips and calls the source once per tip; sprayCmdPrint keeps the ONE neutral tip and never calls the source; bag-less stays the single neutral tip); Task 1 verify: `photoPrint.test.ts` + `enginePhotoTips.test.ts` + `solidMarker.test.ts` → 3 files, 158 passed (re-run 11:57, unchanged files since `b0aee945b`); probe `penPrint` row PASS (live = replay `b5247ce4`, left redShare 0.9979 / blueShare 0.0021, right blueShare 0.9991 / redShare 0.0009, far all zero).
- **suy-02** (isBristleResponseId + widened gates): `brushBridge.ts` L343 `export function isBristleResponseId(brushId: string): boolean`; `index.ts` root export; attach gate `isBristleResponse(base) || isWatercolorResponse(base)`; `isDabBrushResponseId(brushId, 'brush')` → `isBristleResponseId(brushId)`; `sprayEnabledForSelection` (`AquarelleCanvasLayer.tsx` L515), `autoColorSprayDisabled` (`PhysicsPaintAutoColorPanels.tsx` L88), record snapshot spray arm (`aquarelleRecordState.ts`) all read `isBristleResponseId`. Tests: `brushBridge.test.ts` describe `isBristleResponseId (quick 261230-suy)` (3 tests incl. root re-export); `aquarelleLayerContract.test.ts` describe `quick 261230-suy live photo gates` (3 tests); `aquarelleRecordState.photoTipsRecord.test.ts` (`records nothing under Lift, or for non-bristle responses, even in spray mode; Pen 1B records the bag`, `bristle responses attach the bag but never the default mask (quick 261230-suy)`, `drops the bag on cross-family pairs and Lift with the toggle ON; Pen 1B records the bag in normal mode`); `PhysicsPaintAutoColorMenu.test.ts` + `RightPanelColorModesTab.test.ts` (Pen 1B → spray enabled; non-bristle `round` → disabled; `PANELS_SOURCE` contains `isBristleResponseId`).
- **suy-03** (dab colour-mode arm `normal | auto | photo` + spray-only lock + recorded print stroke scatter replay): snapshot dab arm `(colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo')` (`aquarelleRecordState.ts`), live `dabEnabledForSelection` (`AquarelleCanvasLayer.tsx`), press seam (`PhysicsPaintStudio.tsx`; test pin L10963 `(mode === 'normal' || mode === 'auto' || mode === 'photo') &&` inside `installs the Photo spray press seam…`); `AquarelleGlobalsPanel.tsx` L218-219 `dabModeLocked` / `dabModeLockedTitle` spray-only (+ switch/slider `disabled`/`title` L668-714). Tests: `aquarelleLayerContract.test.ts` `dabEnabledForSelection admits the photo colour mode`; `aquarelleRecordState.photoTipsRecord.test.ts` `with the toggle ON in Photo reveal mode, the dab scatters the reveal print (quick 261230-suy)`; `AquarelleGlobalsPanel.test.ts` `the Photo reveal mode keeps the group interactive (the quick 261230-suy reveal arm leaves)`; probe `revealDabScatter` row PASS.
- **suy-04** (probe rows + baseline + skill docs + gates + SUMMARY): `probe.ts` rows `penPrint` (L18310) / `revealDabScatter` (L18380) + `photoTipsCapture.rows` after `jitter` (L18409-18410); `harness.test.ts` `PHOTO_TIPS_ROWS` seven rows (L4950) + new tests `records the Pen 1B photo reveal row: the neutral print gather reveals the photo and replays (quick 261230-suy)` and `records the reveal+dab scatter row: live = replay twice and differs from the single tip (quick 261230-suy)`; `baselines/photo-tips.json` re-recorded (compare PASS, only file under `baselines/` changed); the five skill docs; the full gate chain below; this SUMMARY with acceptance rows 1-11 PENDING.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/shaders.ts` - `BRISTLE_PRINT_GATHER_NEUTRAL` (from the extended `BRISTLE_GATHER`) + four `*PrintNeutralFS` neutral print gathers via the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker` helpers
- `packages/efx-watercolor/src/playground/Engine.ts` - photoPrint dab guard `isBristleResponse(this.brush)`; `gatherPrintNeutral` + `printGatherNeutralProgram` + `gatherProgram` non-surface branch; `sprayCmdPrint` Stroke flag (pointerdown-only, never recorded); tip loop and tip colour source conditions
- `packages/efx-watercolor/src/playground/photoPrint.test.ts` - neutral-gather / guard / branch / sprayCmdPrint pins and print-scatter tests
- `packages/efx-watercolor/src/playground/enginePhotoTips.test.ts` - describe `quick 261230-suy — the print scatters with a bag` behaviour tests (prototype engine)
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` - Engine count pins 13 / 10 / 4
- `packages/efx-watercolor/src/playground/scattering.test.ts` - 64-21 carrier pin counts two `isBristleResponse(` call sites in the brush case (carrier gate + the photoPrint dab guard) + guard line pin
- `packages/efx-watercolor/src/playground/brushBridge.ts` - `isBristleResponseId`; attach gate `isBristleResponse(base) || isWatercolorResponse(base)`; `isDabBrushResponseId('brush')` → `isBristleResponseId`; `sprayDefaultMask` / `solidPressureSize` stay on `photoSurface`
- `packages/efx-watercolor/src/playground/index.ts` - root export of `isBristleResponseId`
- `packages/efx-watercolor/src/playground/brushBridge.test.ts` - `isBristleResponseId (quick 261230-suy)` matrices + re-export pin
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - press-seam dab gate `normal | auto | photo`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - press-seam arm pin
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` - `sprayEnabledForSelection` reads `isBristleResponseId`; `dabEnabledForSelection` admits `photo`
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` - describe `quick 261230-suy live photo gates` (3 source pins)
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` - `dabModeLocked = dabColorMode === 'spray'`; spray-only title
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` - reveal arm removed; group interactive in Photo reveal test
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` - `autoColorSprayDisabled` reads `isBristleResponseId`
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` - Pen 1B spray enabled, `round` disabled, source pin `isBristleResponseId`
- `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` - Photo spray sub-tab enabled for Pen 1B, disabled for `round`
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - snapshot spray arm `isBristleResponseId`; dab arm `normal | auto | photo`
- `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` - attach/spray/dab snapshot tests (Pen 1B, reveal scatter, no bag on Lift/cross-family)
- `packages/efx-watercolor/probe/medium-engine/probe.ts` - `ScriptEntry.tool` union + `'photoPrint'`; synthetic `photoBaseCanvas`; rows `penPrint` + `revealDabScatter`; `photoTipsCapture.rows` / `.pass`
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` - `PHOTO_TIPS_ROWS` seven rows + pins + two row tests
- `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json` - re-recorded (penPrint + revealDabScatter)
- `.claude/skills/efx-paint-photo-placement/SKILL.md` - Pen 1B photo reveal bullet (neutral print gathers, guard, branch), sprayCmdPrint + tip loop/source conditions
- `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md` - family predicate counts (`isBristleResponse` four sites; surface predicate regex pin 10); Pen 1B exception admits the photo/dab tools; surface-only list unchanged
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` - attach gate, spray gates, dab `normal | auto | photo`, reveal+dab scatter, spray-only lock, engine bullet, probe rows
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` - description/router keywords (dab lock in Photo spray only, `isBristleResponseId`, `sprayCmdPrint`, reveal+dab scatter, probe rows)
- `.claude/skills/efx-paint-auto-color/SKILL.md` - description keywords, Photo spray 9-response gate, dab gate arm, spray-only lock, Cmd-print bullet

## Gate results (verbatim)

Task 1 targeted (re-run 11:57, files unchanged since `b0aee945b`):

```
 Test Files  3 passed (3)
      Tests  158 passed (158)
```

Task 2 targeted (re-run 11:57, files unchanged since `ab0cc7ecb`):

```
      Tests  54 passed (54)

 Test Files  6 passed (6)
      Tests  734 passed (734)
```

Task 3 full gate chain (from the repo root, this session):

- `pnpm --dir packages/efx-watercolor run build` → tsup ESM + DTS build success.
- `pnpm --dir packages/efx-watercolor run check` → `tsc --noEmit` exit 0.
- `pnpm --dir packages/efx-watercolor exec vitest run` →

```
 Test Files  80 passed (80)
      Tests  2170 passed | 8 skipped (2178)
   Start at  11:55:31
   Duration  4.27s (transform 3.29s, setup 0ms, collect 12.97s, tests 12.36s, environment 0ms, prepare 2.69s)
```

- `pnpm --dir app exec tsc --noEmit` → exit 0 (clean).
- `cd packages/efx-watercolor/probe/medium-engine && node compare.mjs photo-tips` → `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)`, exit 0 (all digests equal: paper `cc32bb42`, transparent `b6f646f5`, white `d4116587`, pigment `67623388`; bake 7443 ms, render 30 ms).
- `git status --porcelain packages/efx-watercolor/src/payload` → empty (payload/codec/AQTL untouched).
- `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` → only `M packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json` (1 line).
- `pnpm --dir app exec vitest run` → exactly the tolerated pre-existing failures:

```
 Test Files  3 failed | 533 passed | 2 skipped (538)
      Tests  10 failed | 11678 passed | 1 skipped | 96 todo (11785)
   Start at  11:55:54
   Duration  27.88s (transform 18.71s, setup 0ms, collect 189.40s, tests 89.35s, environment 48ms, prepare 17.03s)
```

  Failed files (tolerated pre-existing): `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1); flaky `physicPaintBridge.test.ts` did not fail this run; no NEW failure in any file this quick touched.

## Decisions Made

- The neutral print gather is derived from the EXTENDED `BRISTLE_GATHER` (`BRISTLE_PRINT_GATHER_NEUTRAL = \`${BRISTLE_GATHER}${BRISTLE_PRINT_UNIFORMS}\``) — the print alpha reads `g.shape`, which the non-extended neutral gather lacks; the four consumers reuse the shipped `photoPrintDeposit` / `photoPrintCover` / `photoPrintMarker` helpers.
- `printGatherNeutralProgram(which)` + `gatherPrintNeutral` — one lazy record keyed by the four print `which` values, selected in `gatherProgram`'s non-surface branch (after the surface block, before `baseGatherProgram`) under `this.dabPhotoPrint`; `bristleRelief` is excluded (neutral relief gather); no offset/corner variants (surface-only); the layer path (`bristleLayerInk`) goes through the same `gatherProgram`.
- `sprayCmdPrint` is pointerdown-only (`e.metaKey && tool === 'brush' && this.photoSprayArmed`, computed before the retool), defaults false in `scriptBegin`, is never recorded and never decoded.
- The tip loop scatters a `photoPrint` stroke carrying the bag unless `sprayCmdPrint`; the tip colour source condition excludes the spray Cmd print so the reveal+dab print records `{ photoTips, tipColors }` and the spray Cmd print records no pair.
- `isBristleResponseId` is the ONE widened predicate for the photo/dab capabilities (9 Medium bristle responses); the surface predicate (`isSurfaceBristleResponseId` / `photoSurface`) stays the 8 surface responses for `sprayDefaultMask`, `solidPressureSize`, `tipOffset`, burial and the marker.
- The attach gate is `isBristleResponse(base) || isWatercolorResponse(base)`; the dab gate gains the `photo` colour-mode arm at all three seams; the Paint-tab dab lock narrows to Photo spray (`dabModeLocked = dabColorMode === 'spray'`), the reveal arm + title removed.
- The probe rows use the existing `'pen'` brush id over a synthetic two-colour photo base (`engine.setPhotoBase(photoBaseCanvas, 1)`, restored with `setPhotoBase(null)`); the reveal+dab arm's counting source returns null and records `BLENDER_MIX_RED` per tip; `penPrint` is live-cadence vs replay equality; `revealDabScatter` is scatter = replay twice and differs from the bag-less single-tip control.
- Skill docs describe the new laws with keyword-rich standards in the five files (four planned + the solid-bristle `SKILL.md` description/router — see Deviations).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale scattering.test.ts source pin after the photoPrint guard move (quick 261230-suy)**
- **Found during:** Task 3 (full package vitest run)
- **Issue:** `scattering.test.ts` L492-495 pinned exactly ONE `isBristleResponse(` call site in the `case 'brush': {` slice; Task 1's `photoPrint` dab guard (`if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;`) legitimately lives in that slice, so the count was 2 → `expected 2 to be 1`.
- **Fix:** updated the pin to `.toBe(2)` with a message naming the carrier gate + the `photoPrint` dab guard (quick 261230-suy), and added an `expectContains` pin for the guard line.
- **Files modified:** `packages/efx-watercolor/src/playground/scattering.test.ts`
- **Verification:** `pnpm --dir packages/efx-watercolor exec vitest run` → 80 files, 2170 passed | 8 skipped; `pnpm --dir packages/efx-watercolor run check` clean.
- **Committed in:** `d86aa740e` (Task 3 commit)

**2. [Rule 2 - Missing Critical] Fifth skill doc (solid-bristle SKILL.md description/router) updated for consistency**
- **Found during:** Task 3 (skill docs)
- **Issue:** the plan's Task 3 B listed four skill docs, but `.claude/skills/efx-paint-solid-bristle/SKILL.md`'s description and `references/` router row still described the Quick 21 lock as "locked in Photo spray / Photo reveal", the dab gate without the `photo` arm, and the old response gate — contradicting the four updated docs (documentation consistency requirement).
- **Fix:** updated the description keywords (dab lock in Photo spray only, `isBristleResponseId`, Pen 1B photo reveal / spray, reveal + dab scatter, `sprayCmdPrint`, probe rows incl. penPrint / revealDabScatter) and the router photo-tips row (gate in normal/auto/photo mode at all three seams, `isBristleResponseId`).
- **Files modified:** `.claude/skills/efx-paint-solid-bristle/SKILL.md`
- **Verification:** keyword/description consistency with `references/photo-tips.md` and `references/shared-engine.md`; no code impact.
- **Committed in:** `d86aa740e` (Task 3 commit)

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical). No architectural change; no scope creep — both fixes keep the quick's own deliverables consistent.

## Issues Encountered

- The `scattering.test.ts` pin (deviation 1) surfaced only in the full package vitest run (Task 1's targeted run covered `photoPrint.test.ts`, `enginePhotoTips.test.ts`, `solidMarker.test.ts`). Fixed in Task 3 and the whole package suite re-run green.
- Pre-existing tolerated app failures left untouched (out of scope).

## TDD Gate Compliance

**Both `tdd="true"` tasks landed as single `feat(...)` commits; no separate `test(...)` RED commit exists.**

- **Task 1 (tracer, tdd="true")** — tests and implementation landed in `b0aee945b`; no separate RED commit.
- **Task 2 (auto, tdd="true")** — tests and implementation landed in `ab0cc7ecb`; no separate RED commit.
- No `.gsd/tdd-evidence/quick-261230-suy/` RED evidence record was persisted.
- The plan frontmatter is `type: execute` (task-level `tdd="true"` attributes only), so the plan-level TDD gate did not run.
- All tests added with both tasks pass (Task 1 targeted: 3 files / 158 passed; Task 2 targeted: brushBridge 54 passed + 6 app files / 734 passed; full package: 2170 passed | 8 skipped), but the TDD commit-scope contract (RED commit → GREEN commit) was not satisfied.

## User Setup Required

None - no external service configuration required.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-31)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-31 (artist: "approbated UAT"). The automated tests pin the engine law, the gates, the record pair and the probe rows; live UAT is the authority.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo reveal ON, Pen 1B, reveal stroke over the photo | the photo pixels are revealed through the pen's tip; light press faint, firm press full, repeated passes accumulate; Opacity / Edge blur behave as on the Medium rows | APPROVED |
| 2 | Photo reveal ON, Pen 1B, no photo on the key | nothing paints | APPROVED |
| 3 | Photo reveal ON, Dab brush ON (e.g. Solid Bristle) | the reveal stroke scatters: each tip reveals the photo at its landing position; undo/redo, leave-reopen and Play Script bake replay identically | APPROVED |
| 4 | Photo reveal ON, Dab brush OFF | single tip (unchanged) | APPROVED |
| 5 | Photo reveal ON, Dab brush ON, Watercolor response | scatter reveal (fluid reveal law unchanged) | APPROVED |
| 6 | Photo spray ON, Pen 1B (photo placement on the key) | the spray paints photo-coloured pen tips; the spray panel is enabled on Pen 1B; Cmd + press on the pen spray = plain single-tip print | APPROVED |
| 7 | Solid color, Dab brush ON, Pen 1B | the Paint-tab Dab brush group shows on Pen 1B and the pen scatters normal-colour pen dabs (per-response memory) | APPROVED |
| 8 | Photo spray mode ON vs Photo reveal mode ON | spray: the Dab brush group stays locked with its title; reveal: the group is interactive (Quick 21 lock removed for reveal only) | APPROVED |
| 9 | Photo reveal ON + Dab brush ON + Pen 1B | scatter reveal with the pen tip (both features together) | APPROVED |
| 10 | Photo reveal ON + Dab brush ON, then toggle Dab OFF and paint again | the next stroke is the single-tip print; the recorded strokes replay their own shape | APPROVED |
| 11 | Existing records, existing baselines | unchanged — every existing baseline digest byte-identical; no payload/codec/AQTL change | APPROVED |

## Next Phase Readiness

- Pen 1B photo reveal (neutral print gathers + guard + branch), the widened `isBristleResponseId` gates, the reveal+dab scatter and the spray-only dab lock are in code, tested and documented in the five skill docs.
- No new dependency; no persisted key; no payload/codec/AQTL change; every baseline byte-identical except the re-recorded `baselines/photo-tips.json`.
- Artist live UAT APPROVED 2026-12-31 (11/11 rows). The orchestrator committed this SUMMARY with STATE.md/PLAN.md.

## Self-Check: PASSED

- SUMMARY.md exists: FOUND `.planning/quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/261230-suy-SUMMARY.md`
- Commits are ancestors of HEAD: FOUND `b0aee945b`, `ab0cc7ecb`, `d86aa740e`
- Skill files exist: FOUND `efx-paint-photo-placement/SKILL.md`, `efx-paint-solid-bristle/references/shared-engine.md`, `efx-paint-solid-bristle/references/photo-tips.md`, `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`
- Coverage block: `gsd_run query uat.classify-coverage` exit 0, `errors: []`, `missing_block: false` (D1-D4 auto-covered pass, D5 artist live UAT APPROVED 2026-12-31 (11/11 rows))
- Plan ledger: `plan_head_before` cd99387293965b345f6113c83d8be8d6ef8765ac -> `plan_head_after` d86aa740ec270d0a51b8b03b598ad8d66d05a625, measured commits 3
