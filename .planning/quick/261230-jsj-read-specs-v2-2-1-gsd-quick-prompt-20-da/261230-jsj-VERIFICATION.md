---
phase: 261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da
verified: 2026-12-30T14:06:25Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da/261230-jsj-PLAN.md
  - .planning/quick/261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da/261230-jsj-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts
  - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
  - app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
  - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
  - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.test.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/photoPrint.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
covered_digest: "v5:sha256:76f9d385400101f63ae3ef65cad3e3e994b83f3fa44cbcf4030c8ac94a61694d"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Acceptance row 1 — Medium tool + a surface response, open the Dab brush accordion (FG thumb)"
    expected: "the mode activates; the five rows (Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter) show; painting scatters count tips per dab in the normal palette colour"
    why_human: "Live UAT acceptance row 1 — PENDING. Rendered multi-tip scatter and palette colour are visual behaviours not observable in unit tests."
  - test: "Acceptance row 2 — Watercolor tool + a watercolor response, Dab brush ON"
    expected: "painting scatters count tips per dab in the normal palette colour (the watercolor look, spread across the tip disc)"
    why_human: "Live UAT acceptance row 2 — PENDING. Live rendered watercolor-arm look must be seen by the artist."
  - test: "Acceptance row 3 — Dab brush OFF (Solid color)"
    expected: "the shipped single-tip brush — unchanged"
    why_human: "Live UAT acceptance row 3 — PENDING. Visual comparison against the shipped brush."
  - test: "Acceptance row 4 — Dab brush ON on a key with no photo placement"
    expected: "works — no photo required"
    why_human: "Live UAT acceptance row 4 — PENDING. Live document state (no photo placement) with the mode ON."
  - test: "Acceptance row 5 — Adjust each slider (Dabs, Spread, Size jitter, Rotation jitter, Opacity jitter)"
    expected: "the stroke changes accordingly (Dabs 2..8; the jitters on the Medium arm)"
    why_human: "Live UAT acceptance row 5 — PENDING. Per-slider visual effect on the stroke."
  - test: "Acceptance row 6 — While in Dab brush, select Solid color / Auto color / Photo reveal / Photo spray"
    expected: "dab turns off (exclusive); selecting Dab brush again turns the others off and Auto-color OFF"
    why_human: "Live UAT acceptance row 6 — PENDING. Interactive mode exclusivity across the UI surfaces."
  - test: "Acceptance row 7 — Bare R"
    expected: "cycles normal → Auto color → Photo reveal → Photo spray → Dab brush → normal"
    why_human: "Live UAT acceptance row 7 — PENDING. Live keyboard cycling in the Studio."
  - test: "Acceptance row 8 — Cmd + paint on a dab-brush stroke (Medium)"
    expected: "a dab stroke, NOT a photo print"
    why_human: "Live UAT acceptance row 8 — PENDING. Live modifier-key painting interaction."
  - test: "Acceptance row 9 — Undo / redo, leave-reopen, Play Script bake"
    expected: "the dab stroke replays identically — live = committed"
    why_human: "Live UAT acceptance row 9 — PENDING. Cross-session replay and bake must be observed live."
  - test: "Acceptance row 10 — Photo spray (photo placement, spray mode)"
    expected: "today's photo-colour tips, byte-identical"
    why_human: "Live UAT acceptance row 10 — PENDING. Visual regression check of the existing spray look."
  - test: "Acceptance row 11 — Dab brush OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical"
    why_human: "Live UAT acceptance row 11 — PENDING. Existing-record regression check in the live app."
---

# Phase 261230-jsj: Dab brush — Verification Report

**Phase Goal:** Dab brush — the photo-spray projected multi-tip dab (the five-field photoTips bag, the shared aquarellePhotoTips state and five sliders) usable with the NORMAL colour: a new session-only exclusive paint mode 'dab' beside Solid color | Auto color | Photo reveal | Photo spray (state + setters + R cycle + accordion 'Dab brush' + sidebar Color-tab sub-tab + FG thumb cue); the bag attaches with NO photo requirement and NO tip colour source for the Medium tool's 8 surface responses AND the Watercolor tool's watercolor-group responses; the Engine tip loop runs the non-bristle watercolor arm per tip; the Cmd-print spray gate must not fire on a dab stroke; the record carries the bag and the replay reproduces it; Photo spray / reveal / auto laws and every existing record and probe baseline byte-identical; skill docs updated.
**Verified:** 2026-12-30T14:06:25Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | jsj-01: `aquarelleDabBrushEnabled` + `setAquarelleDabBrushEnabled(next)` session-only (never persisted); exclusivity ring both ways; `AquarelleColorMode` = 'photo' \| 'spray' \| 'dab' \| 'auto' \| 'normal' with precedence reveal > spray > dab > auto > normal; bare R cycles normal → Auto color → Photo reveal → Photo spray → Dab brush → normal; `AutoColorAccordionId` gains 'dab'; `AUTO_COLOR_SUB_TAB_LABELS.dab = 'Dab brush'`; `aquarelleAccordionIdForColorMode('dab') === 'dab'`; `activateAutoColorMode('dab')` → `setAquarelleDabBrushEnabled(true)`; `persistAquarelleAutoColor` keeps exactly its five keys | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: signal + setter (exclusivity clears reveal/spray and turns Auto-color OFF + persists once), sibling setters clear dab, `aquarelleColorMode()` 5-mode precedence, 5-step R cycle, persist writes exactly `enabled/gridPx/source/resamplePx/photoRevealOpacity`; `PhysicsPaintAutoColorPanels.tsx` label + `activateAutoColorMode('dab')`; pinned by `aquarelleAutoColor.test.ts` (46 tests incl. 5 persist keys with dab ON, exclusivity both ways, 5-step cycle) |
| 2 | jsj-02: `WATERCOLOR_RESPONSE_IDS` (11 watercolor-group ids) in `bristles.ts` + package root; `isWatercolorResponse` in `brushes.ts`; `isWatercolorResponseId(brushId)` + `isDabBrushResponseId(brushId, tool)` exported from `brushBridge.ts` + package root through the ONE `presetFor`; `isDabBrushResponseId` true iff (tool 'brush' + 8 surface responses) or (tool 'watercolor' + 11 watercolor responses), false for every other tool and 'pen'; `resolveStrokeBrush` attaches the bag for surface-or-watercolor; oil-large default mask + `solidPressureSize` stay surface-only; Pen 1B / Blend / Water / Lift out | ✓ VERIFIED | `bristles.ts` `WATERCOLOR_RESPONSE_IDS` (11 ids: round, detail, rigger, flat, hake, filbert, mop, sponge, spatter, sumi, dagger); `brushes.ts` `isWatercolorResponse(b) = WATERCOLOR_RESPONSE_IDS.has(b.id)`; `brushBridge.ts` predicates via `presetFor`; `index.ts` root exports (also present in built `dist` index.mjs / index.d.ts); `resolveStrokeBrush` attaches `photoTips` on `photoSurface \|\| isWatercolorResponse(base)`, `sprayDefaultMask` + `solidPressureSize` stay `photoSurface`-only; pinned by `bristles.test.ts` (+48) and `brushBridge.test.ts` (+97: predicate matrix incl. pen/cross-family false, watercolor bag attaches without default mask, root-export pins) |
| 3 | jsj-03: Engine `private photoSprayArmed = false` + `setPhotoSprayArmed(armed)`; pointerdown Cmd gate reads the marker (NOT the bag), fail-closed; coverRect spread reach grows for ANY bag-carrying stroke (`bristle &&` gate gone); non-bristle tip arm scales deposit by `depositScale = 1 − opacityJitter·opU` (`tipAmount` into c0/c1 incl. `scatteringDeposit(P.body, tipAmount)`, `tipCoverDensity` into coverPass + coverageDeposit); bristle arm byte-identical (`tipAmount === amount`), bag absent / 3-field bag → scale 1, zero extra rng draws | ✓ VERIFIED | `packages/efx-watercolor/src/playground/Engine.ts`: `private photoSprayArmed = false` (L888), `setPhotoSprayArmed` (L3040), Cmd gate `if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint'` (L4338); coverRect `r * (1 + b.sizeJitter + b.scatter + (b.photoTips !== undefined ? b.photoTips.spread : 0))` (L5586); `tipDepositScale = 1 - (photoTips.opacityJitter ?? 0) * opU` (L5657), `tipScale = tip.depositScale ?? 1`, `tipAmount = bristle ? amount : amount * tipScale`, `tipCoverDensity = coverDensity * tipScale` (L5681-5686) into c0/c1 and coverPass/coverageDeposit; bristle path `tipBodyAlpha` law unchanged; pinned by `enginePhotoTips.test.ts` (+197: source pins + behavioral watercolor tip loop live == constant == replay digest, body-85 cover arm and body-0 brushInk arm opacityJitter scaling), `photoPrint.test.ts` (+12), `coverage.test.ts` (+4), `scattering.test.ts` (+10); full package suite passes (2160) |
| 4 | jsj-04: record option (a) — snapshot gate records the five-field bag in dab mode (not Lift; surface response + Medium tool OR watercolor response + Watercolor tool; NO `aquarellePhotoTipsAvailable` requirement) and keeps the unchanged spray gate; dab installs the null-returning source `() => null`; layer wrapper null-sample fallback records the stroke base colour per emitted tip; `onStrokeEnd` writes the pair all-or-nothing; ZERO codec / Roto schema / AQTL change; replay reproduces live identically | ✓ VERIFIED | `aquarelleRecordState.ts` L2022-2037 snapshot gate (`colorMode === 'dab' && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` with `aquarelleActiveTool.value !== 'lift'`, no availability; spray branch unchanged); `PhysicsPaintStudio.tsx` L3217-3225 dab (non-lift) → `pushAquarellePhotoTipSource(() => null)`; `AquarelleCanvasLayer.tsx` L1205-1216 wrapper null fallback `(hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase()` pushes per emitted tip; `onStrokeEnd` L1090-1092 writes `photoTips` + `tipColors` only when both exist; `git diff --name-only 05a1150be..HEAD` = 34 files, none in codec/Roto/AQTL/payload; replay digest == live digest in `enginePhotoTips.test.ts`; pinned by `aquarelleRecordState.photoTipsRecord.test.ts` (+135 snapshot-gate matrix + `() => null` sink twin) and `PhysicsPaintStudio.test.ts` |
| 5 | jsj-05: UI — 5th accordion `data-accordion="dab"` 'Dab brush' (Lucide `Paintbrush` `#f472b6`); `DabBrushPanel` (five `SliderStepper` rows bound to shared `aquarellePhotoTips`, dab ariaLabels 'Dab brush dabs\|spread\|size jitter\|rotation jitter\|opacity jitter', NO Photo opacity row, NO Default button); `autoColorDabDisabled(disabled)` = disabled \|\| Lift \|\| null tip \|\| response outside the two families (NO photo check); sidebar 5th 'Dab brush' sub-tab gated by `autoColorDabDisabled`; FG thumb `data-color-source="dab"` + `Paintbrush` `#f472b6` + title 'Dab brush — press R to return to paint'; top-pane Color tab glyph `Paintbrush` `#f472b6`; shortcuts help R copy 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray → Dab brush'; mixed case only | ✓ VERIFIED | `PhysicsPaintAutoColorMenu.tsx` 5th accordion `data-accordion="dab"`, `Paintbrush size={14} color="#f472b6"`, `autoColorDabDisabled`, `void aquarelleDabBrushEnabled.value`; `PhysicsPaintAutoColorPanels.tsx` `DabBrushPanel` + `autoColorDabDisabled`; `RightPanelColorModesTab.tsx` `COLOR_MODE_TAB_IDS` includes 'dab', dab gate + `DabBrushPanel` branch; `ForegroundBackgroundSwatch.tsx` colorSource 'dab' (precedence reveal > spray > dab > auto), `Paintbrush size={16} color="#f472b6"`, title 'Dab brush — press R to return to paint'; `PhysicsPaintRightPanel.tsx` `Paintbrush` dab glyph; `physicsPaintShortcutsHelp.ts` R copy; signals only (no `useState`), mixed case (review-checked); pinned by Menu (42), RightPanel (46), ColorModesTab (9), Swatch (14), RightSidebar (11), shortcutsHelp (14) — all pass |
| 6 | jsj-06: four skill docs updated; `261230-jsj-SUMMARY.md` with per-requirement evidence and acceptance rows 1–11 verbatim PENDING; package build + check + vitest green; app tsc clean + full vitest green except tolerated pre-existing failures; photo-tips probe compares clean with every baseline unchanged | ✓ VERIFIED | `photo-tips.md` new `## Dab brush (quick 261230-jsj)` section (+135 lines); `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md` keyword lines updated; SUMMARY has 18 PENDING occurrences (rows 1–11); re-ran myself: package vitest `80 passed (80)` / `2160 passed \| 8 skipped (2168)`, package build exit 0, package check exit 0, app `tsc --noEmit` exit 0, full app vitest `533 passed \| 3 failed (538)` files / `11625 passed \| 10 failed` tests (same 3 tolerated pre-existing files), photo-tips probe `RESULT: PASS — all 12 fields equal`, `git status --porcelain packages/efx-watercolor/probe` empty |
| 7 | Every existing law byte-identical: Photo spray gate (surface-only + availability), photo sampler, oil-large default mask, Photo reveal, Auto-color sampling, photoPrint tool, Pen 1B / Blend / Water / Lift exclusion; every existing record decodes; every probe baseline digest unchanged; no new dependency, no payload/codec/Roto/AQTL change, no persisted key, no dev server | ✓ VERIFIED | `git diff --name-only 05a1150be..HEAD` = 34 files, none in payload/codec/Roto/AQTL/probe/baselines; no `package.json` change; `persistAquarelleAutoColor` still exactly 5 keys; `sprayDefaultMask` / `solidPressureSize` / spray snapshot gate unchanged in diff context; `photoPrint` gate now driven by spray-only marker default false; behavioral: photo-tips probe PASS (digests paper 3b9d2354, transparent 60c4867c, white f46dbb85, pigment 35163704), package suite 2160 pass, app suite only the 3 pre-existing failing files (`PhysicsPaintReferenceGhost`, `projectIoFailureDialog`, `PhysicsPaintLoopClipRail` — the latter documented in deferred-items.md, introduced by `1e179ae90` before base `05a1150be`) |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/bristles.ts` | `WATERCOLOR_RESPONSE_IDS` 11-id Set | ✓ VERIFIED | Exists, substantive, exported; used by `brushes.ts` |
| `packages/efx-watercolor/src/playground/brushes.ts` | `isWatercolorResponse` | ✓ VERIFIED | Mirrors `isSurfaceBristleResponse`; `BRISTLE_RESPONSE_IDS` keeps watercolor presets non-bristle |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | `isWatercolorResponseId` / `isDabBrushResponseId` + attach gate | ✓ VERIFIED | One `presetFor` resolution; attach on surface-or-watercolor; mask/size surface-only |
| `packages/efx-watercolor/src/playground/index.ts` | Root exports | ✓ VERIFIED | Exports all three new symbols; present in dist build |
| `packages/efx-watercolor/src/playground/Engine.ts` | marker + coverRect + per-tip deposit scale | ✓ VERIFIED | Lines 888, 3040, 4338, 5586, 5657, 5681-5686; behavioral tests pass |
| `packages/efx-watercolor/src/playground/{enginePhotoTips,brushBridge,bristles,photoPrint,coverage,scattering}.test.ts` | New + updated pins | ✓ VERIFIED | +197 / +97 / +48 / +12 / +4 / +10; all pass in package suite (2160) |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | mode signal + setter + ring + cycle + persist | ✓ VERIFIED | Signal L146; exclusivity; 5-mode precedence; 5-step cycle; 5 persist keys |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` | `DabBrushPanel` + `autoColorDabDisabled` + label | ✓ VERIFIED | 5 SliderStepper rows, dab ariaLabels, no Photo opacity, no Default |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx` | 5th accordion `data-accordion="dab"` | ✓ VERIFIED | `Paintbrush` #f472b6, gate, `void` passive read |
| `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` | 5th sub-tab | ✓ VERIFIED | `COLOR_MODE_TAB_IDS` includes 'dab'; `DabBrushPanel` branch |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | top-pane glyph | ✓ VERIFIED | `Paintbrush` #f472b6 for dab |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | `data-color-source="dab"` cue | ✓ VERIFIED | colorSource 'dab', Paintbrush 16 #f472b6, title 'Dab brush — press R to return to paint' |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | R copy 5-step | ✓ VERIFIED | 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray → Dab brush' |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | dab snapshot gate | ✓ VERIFIED | L2022-2037; spray gate unchanged |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | live bag bind + marker + sink wrapper | ✓ VERIFIED | L552 bag on spray-or-dab; L566 `setPhotoSprayArmed(sprayEnabledForSelection)`; L1205-1216 null fallback |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | dab press seam `() => null` | ✓ VERIFIED | L3217-3225 |
| `app/src/components/physic-paint/{PhysicsPaintStudio,view/aquarelleAutoColor,view/PhysicsPaintAutoColorMenu,view/PhysicsPaintRightPanel,view/PhysicsPaintRightSidebar,view/RightPanelColorModesTab,view/aquarelleRecordState.photoTipsRecord,view/physicsPaintShortcutsHelp}.test.ts`, `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts` | App test pins | ✓ VERIFIED | 9 changed test files, 750 tests, all pass |
| `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md`, `.claude/skills/efx-paint-solid-bristle/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md`, `.claude/skills/efx-studio-paint/SKILL.md` | Skill docs updated | ✓ VERIFIED | New Dab brush section + keyword lines |
| `.planning/quick/261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da/261230-jsj-SUMMARY.md` | Per-requirement evidence + rows 1–11 PENDING | ✓ VERIFIED | 18 PENDING markers |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `packages/efx-watercolor/src/playground/brushes.ts` | `packages/efx-watercolor/src/playground/bristles.ts` | `WATERCOLOR_RESPONSE_IDS` — `isWatercolorResponse(b) = WATERCOLOR_RESPONSE_IDS.has(b.id)`; re-exported via `playground/index.ts` | WIRED | Import present in `brushes.ts`; set exported in `bristles.ts` and `index.ts`; `bristles.test.ts` pins 11 ids + disjoint from 8 surface + pen excluded |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | `packages/efx-watercolor/src/playground/brushes.ts` | `isDabBrushResponseId(brushId, tool)` via ONE `presetFor`; `resolveStrokeBrush` attaches `photoTips` on `photoSurface \|\| isWatercolorResponse(base)`; mask/size stay `photoSurface`-only | WIRED | Predicate matrix and attach gate pinned by `brushBridge.test.ts` (+97) |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `packages/efx-watercolor/src/playground/Engine.ts` | `applyLiveConfig`: bag on `sprayEnabledForSelection \|\| dabEnabledForSelection`; `engine.setPhotoSprayArmed(sprayEnabledForSelection)`; sink wrapper `(hex ?? strokeBaseColor ?? colorRef.current).toLowerCase()` per tip | WIRED | L503-516 gates, L552 bag, L566 marker, L1205-1216 wrapper — read in source; no direct app test pins these gates (maintained by code review + package pin tests; flagged info-level) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `handleAquarellePhotoTipsPress`: dab (non-lift) → `pushAquarellePhotoTipSource(() => null)`; spray branch unchanged | WIRED | L3217-3225 verified; `PhysicsPaintStudio.test.ts` passes (545) |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` | `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx`, `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` | `DabBrushPanel` + `autoColorDabDisabled` rendered by 5th accordion (`data-accordion="dab"`) and 5th sub-tab; both activate via `activateAutoColorMode('dab')` → `setAquarelleDabBrushEnabled(true)` | WIRED | Verified in source; Menu (42) + ColorModesTab (9) tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `DabBrushPanel` sliders (`PhysicsPaintAutoColorPanels.tsx`) | `aquarellePhotoTips.value` five fields | Shared `aquarellePhotoTips` signal — the same state read by `AquarelleCanvasLayer.tsx:552` for the bag | Yes — signal read/write round-trip; layer binds the same five fields into the engine bag | ✓ FLOWING |
| `autoColorDabDisabled` gate (Menu + ColorModesTab) | `aquarelleSelectedTipId`, `aquarelleActiveTool`, family predicates | Live selection/tool signals + `isDabBrushResponseId` | Yes — gate tests exercise enabled/disabled matrix (no photo availability check) | ✓ FLOWING |
| FG thumb `colorSource` cue (`ForegroundBackgroundSwatch.tsx`) | `aquarelleColorMode()` derived from the four mode signals | `aquarelleAutoColor.ts` | Yes — precedence reveal > spray > dab > auto; Swatch test pins dab cue and precedence | ✓ FLOWING |
| Engine tip loop (`Engine.ts`) non-bristle arm | `photoTips` bag fields + `tip.depositScale` | Layer bag bind at L552; per-tip draw from bag presence-gated rng | Yes — behavioral live == constant == replay digest test in `enginePhotoTips.test.ts` | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package full suite | `pnpm --dir packages/efx-watercolor exec vitest run` | `Test Files 80 passed (80)`; `Tests 2160 passed \| 8 skipped (2168)` | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0; dist contains the new root exports | ✓ PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Changed app test files (9) | `pnpm --dir app exec vitest run <9 changed test files>` | `Test Files 9 passed (9)`; `Tests 750 passed (750)` | ✓ PASS |
| Full app suite (run once) | `pnpm --dir app exec vitest run` | `Test Files 3 failed \| 533 passed \| 2 skipped (538)`; `Tests 10 failed \| 11625 passed \| 1 skipped \| 96 todo (11732)` — failing files: `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1) — all documented pre-existing, untouched by this quick | ✓ PASS (only tolerated pre-existing failures) |
| Photo-tips probe | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` | `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)` | ✓ PASS |
| Probe baselines untouched | `git status --porcelain packages/efx-watercolor/probe` | empty | ✓ PASS |
| Debt markers in changed lines | `git diff 05a1150be..HEAD` grep TBD/FIXME/XXX/TODO | 0 matches | ✓ PASS |
| Scope guard | `git diff --name-only 05a1150be..HEAD` | 34 files — no payload/codec/Roto/AQTL/probe/baseline, no package.json | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `photo-tips` scenario | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` | PASS — all 12 fields equal; baseline digests: paper `3b9d2354`, transparent `60c4867c`, white `f46dbb85`, pigment `35163704` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| jsj-01 | PLAN `requirements` | Mode + state (dab signal, exclusivity ring, precedence, R cycle, labels, persist 5 keys) | ✓ SATISFIED | Truth 1 evidence; `aquarelleAutoColor.test.ts` 46 pass |
| jsj-02 | PLAN `requirements` | Predicates + bridge attach gate | ✓ SATISFIED | Truth 2 evidence; `bristles.test.ts` + `brushBridge.test.ts` pass |
| jsj-03 | PLAN `requirements` | Engine marker + coverRect + per-tip deposit scale | ✓ SATISFIED | Truth 3 evidence; `enginePhotoTips.test.ts` behavioral digest test pass |
| jsj-04 | PLAN `requirements` | Record option (a) + replay | ✓ SATISFIED | Truth 4 evidence; `photoTipsRecord.test.ts` + `PhysicsPaintStudio.test.ts` pass |
| jsj-05 | PLAN `requirements` | UI surfaces (accordion, panel, sub-tab, FG thumb, glyph, shortcuts) | ✓ SATISFIED | Truth 5 evidence; all UI test files pass |
| jsj-06 | PLAN `requirements` | Docs + SUMMARY + gates + probe | ✓ SATISFIED | Truth 6 evidence; gates re-run green, probe PASS |

No jsj-IDs exist in the milestone REQUIREMENTS.md (quick task — requirement IDs declared in the PLAN only). No orphaned requirements found.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | 503-566 | Layer gates (`sprayEnabledForSelection` / `dabEnabledForSelection` / `setPhotoSprayArmed`) have no direct app test pin | ℹ️ Info | Gates are source-verified; marker behaviour pinned in package (`photoPrint.test.ts`), record gate in app tests; live UAT covers behaviour |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | 3219-3222 | Press seam dab branch installs `() => null` for any non-lift dab press without re-checking `isDabBrushResponseId` (review IN-02) | ℹ️ Info | No corruption today: bag only binds in-family so the source is never called out-of-family; noted as hardening |
| `.claude/skills/efx-paint-auto-color/SKILL.md:3`, `.claude/skills/efx-studio-paint/SKILL.md:3` | 3 | Stale "four-accordion" keywords remain beside "five-accordion" (review IN-04) | ℹ️ Info | Keyword list only; not a functional issue |
| 6 test files | `beforeEach` | Dead RED-run `typeof` guards around `setAquarelleDabBrushEnabled` (review IN-01) | ℹ️ Info | Inert guard; reset still runs |
| `aquarelleRecordState.photoTipsRecord.test.ts` | 685-710 | Test re-implements the layer wrapper's null-sample fallback (review IN-05) | ℹ️ Info | Fallback asserted against a local twin; sink contract genuinely pinned |

No blockers, no `TBD`/`FIXME`/`XXX` debt markers in any changed file.

### Human Verification Required

The task's acceptance table is live UAT (artist). Rows 1–11 remain PENDING — all automated gates pass.

#### 1. Medium tool + Dab brush accordion (row 1) — PENDING

**Test:** Medium tool + a surface response, open the Dab brush accordion (FG thumb).
**Expected:** the mode activates; the five rows (Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter) show; painting scatters `count` tips per dab in the normal palette colour.
**Why human:** Live rendered tip scatter and palette colour are visual behaviours.

#### 2. Watercolor tool + Dab brush ON (row 2) — PENDING

**Test:** Watercolor tool + a watercolor response, Dab brush ON.
**Expected:** painting scatters `count` tips per dab in the normal palette colour (the watercolor look, spread across the tip disc).
**Why human:** Live watercolor-arm look must be seen by the artist.

#### 3. Dab brush OFF (row 3) — PENDING

**Test:** Dab brush OFF (Solid color).
**Expected:** the shipped single-tip brush — unchanged.
**Why human:** Visual comparison against the shipped brush.

#### 4. No photo placement (row 4) — PENDING

**Test:** Dab brush ON on a key with no photo placement.
**Expected:** works — no photo required.
**Why human:** Live document state (no photo placement) with the mode ON.

#### 5. Sliders (row 5) — PENDING

**Test:** Adjust each slider (Dabs, Spread, Size jitter, Rotation jitter, Opacity jitter).
**Expected:** the stroke changes accordingly (Dabs 2..8; the jitters on the Medium arm).
**Why human:** Per-slider visual effect on the stroke.

#### 6. Mode exclusivity (row 6) — PENDING

**Test:** While in Dab brush, select Solid color / Auto color / Photo reveal / Photo spray.
**Expected:** dab turns off (exclusive); selecting Dab brush again turns the others off and Auto-color OFF.
**Why human:** Interactive mode exclusivity across the UI surfaces.

#### 7. Bare R cycle (row 7) — PENDING

**Test:** Bare R.
**Expected:** cycles normal → Auto color → Photo reveal → Photo spray → Dab brush → normal.
**Why human:** Live keyboard cycling in the Studio.

#### 8. Cmd + paint (row 8) — PENDING

**Test:** Cmd + paint on a dab-brush stroke (Medium).
**Expected:** a dab stroke, NOT a photo print.
**Why human:** Live modifier-key painting interaction.

#### 9. Replay / bake (row 9) — PENDING

**Test:** Undo / redo, leave-reopen, Play Script bake.
**Expected:** the dab stroke replays identically — live = committed.
**Why human:** Cross-session replay and bake must be observed live.

#### 10. Photo spray regression (row 10) — PENDING

**Test:** Photo spray (photo placement, spray mode).
**Expected:** today's photo-colour tips, byte-identical.
**Why human:** Visual regression check of the existing spray look.

#### 11. Existing records regression (row 11) — PENDING

**Test:** Dab brush OFF afterwards, another stroke / tool.
**Expected:** unchanged — every existing record and baseline byte-identical.
**Why human:** Existing-record regression check in the live app.

### Gaps Summary

No gaps. All 7 must-have truths (jsj-01..jsj-06 + the byte-identical existing-law truth) are VERIFIED against the codebase, all five key links are WIRED, all artifacts exist and are substantive, the package build/check/vitest, app typecheck and app vitest (only tolerated pre-existing failures, re-run and reconciled), and the photo-tips probe (all 12 fields equal, baselines untouched) all pass when re-run by the verifier. The 11 live-UAT acceptance rows remain PENDING — the phase awaits the artist's live UAT, hence status `human_needed`. The three tolerated pre-existing app test failures are documented in `deferred-items.md` and untouched by this quick.

---

_Verified: 2026-12-30T14:06:25Z_
_Verifier: Claude (gsd-verifier)_
