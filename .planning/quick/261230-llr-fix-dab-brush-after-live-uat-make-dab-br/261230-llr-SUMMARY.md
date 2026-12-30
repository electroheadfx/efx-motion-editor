---
phase: 261230-llr-fix-dab-brush-after-live-uat-make-dab-br
plan: 01
subsystem: paint
tags: [dab-brush, colour-modes, independent-toggle, photo-tips, paint-tab, aquarelle-globals-panel, solid-bristle, watercolor, revert, skill-docs]

requires:
  - phase: 261230-jsj
    provides: "the dab brush engine seam as shipped — isDabBrushResponseId(brushId, tool) + the 8 surface / 11 watercolor response sets, the five-field photoTips bag + tipColors series, the spray-only photoSprayArmed Cmd marker, the per-tip depositScale — kept UNTOUCHED (packages/efx-watercolor/src unchanged)"
  - phase: 261230-7c0
    provides: "four-accordion Auto-color menu, FG-thumb trigger, sidebar Color sub-tabs, four-mode aquarelleColorMode() + 4-step R cycle (the state 261230-jsj had turned into five modes)"
  - phase: 261229-m9x
    provides: "aquarellePhotoTips five-field state shared by Photo spray — reused by the Dab brush"
  - phase: 261229-srh
    provides: "four-accordion popup structure (Color | Auto color | Photo reveal | Photo spray)"

provides:
  - "Four colour modes restored: AquarelleColorMode = photo | spray | auto | normal; aquarelleColorMode() precedence reveal > spray > auto > normal; 4-step R ring normal → Auto color → Photo reveal → Photo spray → normal; 4 accordion ids; 4 sub-tab ids; every fifth-mode UI surface reverted"
  - "Independent session-only dab toggle: aquarelleDabBrushEnabled (default false) + setAquarelleDabBrushEnabled plain compare-then-write; never cleared by a colour-mode change, clears nothing, never persisted (persistAquarelleAutoColor keeps its five keys)"
  - "Toggle gate at the three seams: aquarelleDabBrushEnabled && (colorMode === normal || colorMode === auto) && not-lift && isDabBrushResponseId(brushId, activeTool) — snapshot aquarelleRecordState.ts, live AquarelleCanvasLayer.tsx (photoTips when spray || dab; setPhotoSprayArmed(sprayEnabledForSelection) unchanged), press seam PhysicsPaintStudio.tsx (() => null tip source, record option (a) unchanged); spray branches byte-identical"
  - "Paint-tab Dab brush group in AquarelleGlobalsPanel.tsx: data-testid aquarelle-param-group-dabBrush, RuleSectionHeader 'Dab brush', GlobalSwitch aquarelle-dab-brush-toggle, five GlobalSliders bound to the shared aquarellePhotoTips (Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter), disabled while OFF, no photo requirement"
  - "Four skill docs updated to the independent-toggle model (photo-tips.md, efx-paint-solid-bristle/SKILL.md, efx-paint-auto-color/SKILL.md, efx-studio-paint/SKILL.md)"

affects: [app/src/components/physic-paint/view/aquarelleAutoColor.ts, app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx, app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx, app/src/components/physic-paint/view/RightPanelColorModesTab.tsx, app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx, app/src/components/sidebar/ForegroundBackgroundSwatch.tsx, app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/PhysicsPaintStudio.tsx, .claude/skills/efx-paint-solid-bristle/references/photo-tips.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-auto-color/SKILL.md, .claude/skills/efx-studio-paint/SKILL.md]

actuals:
  tokens: 230000
  basis: touched
  tasks: 3
  commits: 4
  plan_head_before: 07394d1e1e44e298b6900783a37f048a73cc2033
  plan_head_after: fff13bc6c0e1e22608a9223c48212a6bf9c92f05

tech-stack:
  added: []
  patterns:
    - "Independent session-only paint toggle: a boolean signal OUTSIDE the colour-mode ring — plain compare-then-write setter, never persisted, never cleared by (nor clearing) the colour modes — read by the snapshot, live and press gates"
    - "Paint-tab module group bound to the shared aquarellePhotoTips state with no photo requirement (Dab brush): RuleSectionHeader + one GlobalSwitch + five GlobalSliders, disabled while OFF, visibility from isDabBrushResponseId"
    - "Restored four-mode colour ring: aquarelleColorMode() precedence reveal > spray > auto > normal, 4-step R cycle; fifth-mode glyphs/imports removed cleanly (noUnusedLocals catches dead dab imports)"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts
    - app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
    - app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/panelSplitShell.test.tsx (deviation fix, not in the plan files_modified)
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Four colour modes restored (artist live-UAT rejection of the jsj fifth mode): AquarelleColorMode = photo | spray | auto | normal; aquarelleColorMode() precedence reveal > spray > auto > normal (never 'dab'); R walks normal → Auto color → Photo reveal → Photo spray → normal (4 steps); four accordion ids, four sub-tab labels."
  - "Independent session-only dab toggle: aquarelleDabBrushEnabled + setAquarelleDabBrushEnabled plain compare-then-write; the dab-clearing lines in setAquarelleAutoColorEnabled / setAquarellePhotoRevealEnabled / setAquarellePhotoSprayEnabled / deactivateAquarelleAutoColorForManualPick are gone; the toggle clears nothing; never persisted — persistAquarelleAutoColor keeps exactly its five keys (enabled, gridPx, source, resamplePx, photoRevealOpacity)."
  - "Toggle gate at the three seams: aquarelleDabBrushEnabled && (colorMode === normal || colorMode === auto) && not-lift && isDabBrushResponseId(brushId, activeTool) — snapshot aquarelleRecordState.ts, live AquarelleCanvasLayer.tsx (photoTips when spray || dab; engine.setPhotoSprayArmed(sprayEnabledForSelection) unchanged) and press seam PhysicsPaintStudio.tsx → pushAquarellePhotoTipSource(() => null)."
  - "Paint-tab Dab brush group in AquarelleGlobalsPanel.tsx — wrapper data-testid aquarelle-param-group-dabBrush, RuleSectionHeader 'Dab brush', GlobalSwitch testId aquarelle-dab-brush-toggle, five GlobalSliders (Dabs PHOTO_TIPS_COUNT_MIN..MAX; Spread / Size jitter / Rotation jitter / Opacity jitter 0..100, ×100 display, /100 write) bound to the shared aquarellePhotoTips, disabled while OFF, visible when activeTool !== lift && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool), no photo requirement (never reads aquarellePhotoTipsAvailable)."
  - "Record option (a) unchanged from jsj: the dab press branch pushes () => null and the layer null-sample fallback records the base colour per emitted tip; zero codec / Roto / AQTL change; packages/efx-watercolor/src untouched."
  - "Photo spray byte-identical: sprayEnabledForSelection, the spray snapshot/press branches, setPhotoSprayArmed(sprayEnabledForSelection), PhotoSprayPanel and autoColorSprayDisabled untouched."
  - "UI reverts: PhysicsPaintAutoColorMenu 4 accordions (no Paintbrush), PhysicsPaintAutoColorPanels drops DabBrushPanel / autoColorDabDisabled / dab label / dab activation branch, RightPanelColorModesTab 4 sub-tabs, PhysicsPaintRightPanel glyph chain without Paintbrush, ForegroundBackgroundSwatch without 'dab' colorSource/glyph/title, physicsPaintShortcutsHelp R = Cycle colour mode: normal → Auto color → Photo reveal → Photo spray."
  - "PhysicsPaintRightPanel.test.ts keeps Paintbrush: Icon in its lucide mock — AquarelleToolRow still imports Paintbrush for the Medium tool row glyph (deviation from the plan step that said remove it)."

patterns-established:
  - "Independent session-only paint toggle: a boolean signal outside the colour-mode ring — plain compare-then-write, never persisted, never clearing or cleared by the modes — read by the snapshot, live and press gates"
  - "Paint-tab group bound to the shared aquarellePhotoTips state with no photo requirement (Dab brush) beside the four-colour-mode UI"

requirements-completed: [llr-01, llr-02, llr-03, llr-04, llr-05, llr-06]

coverage:
  - id: D1
    description: "Four colour modes restored — AquarelleColorMode = photo | spray | auto | normal; aquarelleColorMode() precedence reveal > spray > auto > normal; 4-step cycleAquarelleColorMode ring normal → Auto color → Photo reveal → Photo spray → normal; AutoColorAccordionId 4 ids; aquarelleAccordionIdForColorMode 4 mappings"
    requirement: "llr-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (4-step ring + 4-mapping accordion map; green in the 9-file Task 1 verify run, 748 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Independent session-only dab toggle — aquarelleDabBrushEnabled default false; setAquarelleDabBrushEnabled plain compare-then-write that clears nothing; no colour-mode setter or deactivateAquarelleAutoColorForManualPick clears it; never persisted (persistAquarelleAutoColor keeps exactly five keys)"
    requirement: "llr-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (independence both ways + five-keys persist sibling; green in the 9-file Task 1 verify run, 748 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Three dab gates keyed on the toggle in normal or auto mode with isDabBrushResponseId (not Lift) — snapshot aquarelleRecordState.ts, live AquarelleCanvasLayer.tsx (photoTips when spray or dab; setPhotoSprayArmed spray-only unchanged), press seam PhysicsPaintStudio.tsx (null tip source, record option (a) unchanged); spray branches byte-identical; packages/efx-watercolor/src untouched"
    requirement: "llr-03"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts + app/src/components/physic-paint/PhysicsPaintStudio.test.ts (toggle-gate matrix + handler pins; green in the 9-file Task 1 verify run, 748 passed)"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips — RESULT: PASS — all 12 fields equal (photo-tips vs baseline)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Paint-tab 'Dab brush' group in AquarelleGlobalsPanel.tsx — wrapper data-testid aquarelle-param-group-dabBrush, RuleSectionHeader 'Dab brush', GlobalSwitch aquarelle-dab-brush-toggle, five GlobalSliders bound to the shared aquarellePhotoTips (Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter), disabled while OFF, visible on the 8 Medium surface responses and the 11 watercolor responses, no photo requirement"
    requirement: "llr-02"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts (68 passed, incl. the new dab-group describe)"
        status: pass
    human_judgment: true
    rationale: "The artist's live UAT rejected the previous fifth-mode placement — the visible Paint-tab group (presence, placement, live painting in the normal palette colour) requires the artist's live check in the running app — APPROVED (artist) live UAT 2026-12-30 (12/12 rows)."
  - id: D5
    description: "Every fifth-mode UI surface reverted — PhysicsPaintAutoColorMenu 4 accordions (no Paintbrush import, no dab accordion); PhysicsPaintAutoColorPanels drops DabBrushPanel, autoColorDabDisabled, the dab label and activation branch; RightPanelColorModesTab 4 sub-tabs color/auto/reveal/spray; PhysicsPaintRightPanel glyph chain without Paintbrush; ForegroundBackgroundSwatch without dab colorSource/glyph/title; physicsPaintShortcutsHelp R = Cycle colour mode: normal → Auto color → Photo reveal → Photo spray; PhysicsPaintRightSidebar lucide import pin"
    requirement: "llr-04"
    verification:
      - kind: unit
        ref: "PhysicsPaintAutoColorMenu.test.ts + RightPanelColorModesTab.test.ts + PhysicsPaintRightPanel.test.ts + PhysicsPaintRightSidebar.test.ts + ForegroundBackgroundSwatch.test.ts + physicsPaintShortcutsHelp.test.ts (green in the 9-file Task 1 verify run, 748 passed)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Four skill docs describe the independent-toggle model — photo-tips.md (four colour modes restored, toggle gate, Paint-tab group, record option (a) unchanged, package unchanged) + efx-paint-solid-bristle/SKILL.md + efx-paint-auto-color/SKILL.md + efx-studio-paint/SKILL.md"
    requirement: "llr-06"
    verification:
      - kind: other
        ref: "grep sweep across the four files — only intentional historical/negative mentions of the rejected fifth mode remain"
        status: pass
      - kind: other
        ref: "git show fff13bc6c --stat (4 files, 262 insertions / 222 deletions)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Live UAT — acceptance rows 1–12 (Paint-tab Dab brush group on Medium and Watercolor, Solid color + toggle ON scatters count tips in the normal palette colour, five sliders, four colour modes stay, R 4-step and toggle untouched, Cmd+paint = dab not photo print, undo/redo + leave-reopen + Play Script bake replay, Photo spray byte-identical, toggle OFF untouched, Pen 1B/Blend/Water/Lift out)"
    verification: []
    human_judgment: true
    rationale: "Requires the artist's live app session (screenshots) — APPROVED (artist) live UAT 2026-12-30 (12/12 rows)."

duration: 18min
completed: 2026-12-30
status: complete
---

# Phase 261230-llr Plan 01: Dab brush as an independent Paint-tab toggle — four colour modes restored Summary

**Restored the four colour modes (Solid color | Auto color | Photo reveal | Photo spray) and turned the Dab brush into an independent, session-only Paint-tab toggle (one switch + the five shared photoTips sliders) gated by `aquarelleDabBrushEnabled && (normal || auto) && isDabBrushResponseId` at the snapshot, live and press seams — the artist's "choose color with solid color, then toggle dab brush" ask**

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-30T14:49:57Z
- **Completed:** 2026-12-30T15:08:29Z (approx)
- **Tasks:** 3
- **Files modified:** 26 tracked files changed across 4 commits (831 insertions, 929 deletions) — 25 planned code/test + skill files and one deviation test file

## Accomplishments
- **Four colour modes restored (llr-01, llr-04):** `AquarelleColorMode = 'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` precedence reveal > spray > auto > normal; `cycleAquarelleColorMode` back to the 4-step ring normal → Auto color → Photo reveal → Photo spray → normal; `AutoColorAccordionId` 4 ids; `AQUARELLE` accordion mapping 4 entries; menu 4 accordions, sidebar 4 sub-tabs, FG swatch and top-pane glyph chain without the `Paintbrush` glyph, shortcuts help R 4-step.
- **Independent session-only dab toggle (llr-01):** `aquarelleDabBrushEnabled` (default false) + `setAquarelleDabBrushEnabled` plain compare-then-write; the dab-clearing lines removed from the three colour-mode setters and `deactivateAquarelleAutoColorForManualPick`; the toggle clears nothing; never persisted (`persistAquarelleAutoColor` keeps exactly its five keys).
- **Toggle gate at three seams (llr-03):** `aquarelleDabBrushEnabled && (colorMode === 'normal' || colorMode === 'auto') && not-lift && isDabBrushResponseId(brushId, activeTool)` in the snapshot (`aquarelleRecordState.ts`), live (`AquarelleCanvasLayer.tsx` — `photoTips` when `sprayEnabledForSelection || dabEnabledForSelection`, `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged) and press seam (`PhysicsPaintStudio.tsx` → `pushAquarellePhotoTipSource(() => null)`). Spray branches byte-identical; `packages/efx-watercolor/src` untouched.
- **Paint-tab "Dab brush" group (llr-02):** `AquarelleGlobalsPanel.tsx` renders `data-testid="aquarelle-param-group-dabBrush"` with `<RuleSectionHeader text="Dab brush" />`, one `GlobalSwitch` (`aquarelle-dab-brush-toggle`) and five `GlobalSlider`s bound to the shared `aquarellePhotoTips` (Dabs 2..8, Spread / Size jitter / Rotation jitter / Opacity jitter 0..100), disabled while OFF, visible when `activeTool !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)`, with no photo requirement.
- **Fifth-mode UI surfaces reverted (llr-04):** `PhysicsPaintAutoColorMenu` 4 accordions (no `Paintbrush`), `PhysicsPaintAutoColorPanels` drops `DabBrushPanel` / `autoColorDabDisabled` / dab label / dab activation branch, `RightPanelColorModesTab` 4 sub-tabs, `PhysicsPaintRightPanel` glyph chain without `Paintbrush`, `ForegroundBackgroundSwatch` without the `'dab'` colorSource/glyph/title, `physicsPaintShortcutsHelp` R = `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'`.
- **Tests updated (llr-05):** the 9 app test files jsj touched updated to the toggle model (4-step ring + toggle independence, 4 accordions, 4 sub-tabs, toggle-gate matrix, handler pins) and `AquarelleGlobalsPanel.test.ts` gains the dab-group describe — targeted runs green, `tsc --noEmit` clean; full app vitest shows only the tolerated pre-existing failures (plus one stale negative scan found and fixed in a separate deviation commit).
- **Skill docs (llr-06):** `photo-tips.md`, `efx-paint-solid-bristle/SKILL.md`, `efx-paint-auto-color/SKILL.md`, `efx-studio-paint/SKILL.md` describe the independent-toggle model; the photo-tips probe ran and compared clean with every baseline byte-identical.

## Task Commits

Each task was committed atomically on `dev`:

1. **Task 1 (tracer, tdd): Restore the four colour modes, make the Dab brush an independent session-only toggle, key the snapshot/live/press dab gates on it, revert every fifth-mode UI surface, update the 9 app test files** - `34f496bb9` (fix) — 19 files, 291 insertions / 705 deletions
2. **Task 2 (auto, tdd): Paint-tab "Dab brush" group in AquarelleGlobalsPanel — one toggle switch + five shared photo-tips sliders, with render tests** - `847458a56` (feat) — 2 files, 269 insertions / 1 deletion
3. **Task 3 (deviation fix): panelSplitShell negative scan after the Paint-tab Dab brush group** - `2ac450a75` (fix) — 1 file, 9 insertions / 1 deletion
4. **Task 3: Skill docs to the independent-toggle model** - `fff13bc6c` (docs) — 4 files, 262 insertions / 222 deletions

**Plan metadata:** orchestrator docs commit (SUMMARY/STATE/PLAN not committed by the executor)

_Note: TDD tasks landed as single `fix(...)` / `feat(...)` commits — see `## TDD Gate Compliance`._

## Files Created/Modified
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` - four colour modes restored; dab toggle plain compare-then-write, clears/cleared by nothing, never persisted
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` - 4-step ring + toggle independence + five-keys persist sibling
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` - drops `DabBrushPanel`, `autoColorDabDisabled`, the dab label and the dab activation branch
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx` - 4 accordions again, no `Paintbrush` import, no dab accordion
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts` - 4 accordions / 11 menu buttons / 4-literal source pins
- `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` - `COLOR_MODE_TAB_IDS = ['color','auto','reveal','spray']`, spray is the last branch
- `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` - four labelled tabs, dab gate block removed
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` - glyph chain without the Paintbrush branch / import / passive read
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts` - dab glyph block removed; lucide mock keeps `Paintbrush: Icon` for AquarelleToolRow (deviation)
- `app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts` - lucide import pin back to `GripHorizontal, Image, ImagePlus, SprayCan`
- `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` - no `'dab'` colorSource / glyph / title; 4-mode comments
- `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts` - dab tests removed; precedence reveal > spray > auto
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` - R entry `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'`
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` - R description expectation 4-step
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - snapshot dab gate keyed on the toggle in normal|auto mode (spray clause byte-identical)
- `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts` - toggle-gate matrix (normal/auto/watercolor/reveal/spray/cross-family/pen/lift)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` - `dabEnabledForSelection` keyed on the toggle; `photoTips` when spray || dab; `setPhotoSprayArmed(sprayEnabledForSelection)` unchanged
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - `handleAquarellePhotoTipsPress` dab branch keyed on the toggle → `pushAquarellePhotoTipSource(() => null)`; spray branch byte-identical
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - handler slice pins on the toggle gate; `isDabBrushResponseId` import pin
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` - Paint-tab "Dab brush" group (one GlobalSwitch `aquarelle-dab-brush-toggle` + five GlobalSliders bound to `aquarellePhotoTips`) between Grain and the groups map
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` - new describe `quick 261230-llr — the Paint-tab Dab brush group` (hidden default, render, switch flip, slider writes, visibility matrix, no photo requirement)
- `app/src/components/physic-paint/view/panelSplitShell.test.tsx` - stale negative-scan fix (deviation, commit `2ac450a75`): dropped `'Spread'` substring, added walk-based `physics-spread` id absence pin
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` - colour-modes section + "Dab brush — the independent Paint-tab toggle (quick 261230-llr)" section + seams table rows
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` - description keywords + index row (four-accordion menu, dab toggle)
- `.claude/skills/efx-paint-auto-color/SKILL.md` - four colour modes restored, independent dab toggle section, four-accordion menu, FG cue, sidebar sub-tabs, seams rows
- `.claude/skills/efx-studio-paint/SKILL.md` - router keywords, R-cycle 4-step, four-accordion block, dab-toggle paragraph

## Requirements Evidence

- **llr-01** — `AquarelleColorMode` = `'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` precedence reveal > spray > auto > normal; `cycleAquarelleColorMode` 4-step ring; `AutoColorAccordionId` 4 ids / 4 mappings; `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` plain compare-then-write toggle (nothing clears it, it clears nothing, never persisted — persist keeps five keys).
  Evidence: `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` updated (4-step ring with persist counts 2/3, accordion map 4 entries, toggle independence both ways, five-keys persist sibling) — green in the 9-file Task 1 verify run (748 passed); `tsc --noEmit` clean.
- **llr-02** — Paint-tab "Dab brush" group in `AquarelleGlobalsPanel.tsx`: wrapper `aquarelle-param-group-dabBrush`, `RuleSectionHeader` 'Dab brush', `GlobalSwitch` `aquarelle-dab-brush-toggle`, five `GlobalSlider`s (Dabs 2..8, Spread / Size jitter / Rotation jitter / Opacity jitter 0..100 → /100) bound to the shared `aquarellePhotoTips`, disabled while OFF, visible on the 8 Medium surface responses + 11 watercolor responses, no photo requirement.
  Evidence: `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` (68 passed, incl. the new dab-group describe: hidden default, render/labels/disabled, switch flip + no prefs save, slider writes + defaults, visibility matrix, source pin without `aquarellePhotoTipsAvailable`); `tsc --noEmit` clean.
- **llr-03** — the snapshot gate, the live gate and the press seam all key the dab branch on `aquarelleDabBrushEnabled` + (normal or auto) + `isDabBrushResponseId(brushId, tool)` (not Lift); the spray branches are byte-identical; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged; `packages/efx-watercolor/src` untouched.
  Evidence: `aquarelleRecordState.photoTipsRecord.test.ts` (toggle-gate matrix + payload + `() => null` sink twin) + `PhysicsPaintStudio.test.ts` (handler pins on `aquarelleDabBrushEnabled.peek()`, `(mode === 'normal' || mode === 'auto')`, `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())`, unchanged spray pins) — green in the 9-file Task 1 verify run; photo-tips probe compare PASS; `git status --porcelain packages/efx-watercolor/src` empty.
- **llr-04** — every fifth-mode UI surface reverted: menu 4 accordions (no `Paintbrush`), panels drop `DabBrushPanel` / `autoColorDabDisabled` / dab label / dab branch, 4 sidebar sub-tabs `['color','auto','reveal','spray']`, right-panel glyph chain without Paintbrush, FG swatch without `'dab'` colorSource/glyph/title, shortcuts help R = `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'`; mixed case only.
  Evidence: `PhysicsPaintAutoColorMenu.test.ts`, `RightPanelColorModesTab.test.ts`, `PhysicsPaintRightPanel.test.ts`, `PhysicsPaintRightSidebar.test.ts`, `ForegroundBackgroundSwatch.test.ts`, `physicsPaintShortcutsHelp.test.ts` — green in the 9-file Task 1 verify run (748 passed); `tsc --noEmit` clean (noUnusedLocals catches dead dab imports).
- **llr-05** — the 9 app test files updated to the toggle model + `AquarelleGlobalsPanel.test.ts` gains the dab-group describe; all targeted vitest runs green; `tsc --noEmit` clean.
  Evidence: Task 1 verify 9 files / 748 tests passed; Task 2 verify `AquarelleGlobalsPanel.test.ts` 68 passed; full app vitest final run 11 failed / 11628 passed — the 11 failures are the tolerated pre-existing set only (see Gate Results).
- **llr-06** — four skill docs describe the independent-toggle model; this SUMMARY written with llr-01..llr-06 evidence and acceptance rows 1–12 verbatim PENDING; package build + check + vitest green; app tsc clean + full vitest green except the tolerated pre-existing failures; photo-tips probe runs and compares clean with every baseline file unchanged.
  Evidence: commit `fff13bc6c` (4 files, 262+/222−); gate outputs below; `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` empty.

## Gate Results (Verbatim)

### Package build (`pnpm --dir packages/efx-watercolor run build`) — re-run at SUMMARY time
```
ESM ⚡️ Build success in 46ms
DTS Build start
DTS ⚡️ Build success in 1551ms
DTS dist/index.d.ts                   183.80 KB
DTS dist/papers.d.ts                  2.66 KB
DTS dist/brushes.d.ts                 8.51 KB
DTS dist/payload.d.ts                 4.11 KB
DTS dist/bake.d.ts                    17.99 KB
DTS dist/tips-DA8z3PEm.d.ts           2.33 KB
DTS dist/toStudioStroke-D4FMRgQt.d.ts 32.49 KB
BUILD_EXIT=0
```
(During Task 3 execution the same build exited 0 — DTS output listed.)

### Package check (`pnpm --dir packages/efx-watercolor run check`) — re-run at SUMMARY time
```
> @efxlab/efx-watercolor@0.1.0 check /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor
> tsc --noEmit

CHECK_EXIT=0
```

### Package vitest (`pnpm --dir packages/efx-watercolor exec vitest run`) — Task 3 execution
```
 Test Files  80 passed (80)
      Tests  2160 passed | 8 skipped (2168)
```
EXIT=0 (package untouched — jsj's suite still passes).

### App tsc (`pnpm --dir app exec tsc --noEmit`)
Clean — no output, exit 0 (run twice: Task 1 verify and Task 2 verify).

### Task 1 targeted verify (9 files)
```
pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts \
  src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts \
  src/components/physic-paint/view/RightPanelColorModesTab.test.ts \
  src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts \
  src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts \
  src/components/sidebar/ForegroundBackgroundSwatch.test.ts \
  src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts \
  src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts \
  src/components/physic-paint/PhysicsPaintStudio.test.ts
```
9 files, 748 tests passed; exit 0.

### Task 2 targeted verify
```
pnpm --dir app exec vitest run src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
```
68/68 passed; exit 0.

### Full app vitest — first run (before the panelSplitShell fix)
```
 Test Files  4 failed | 532 passed | 2 skipped (538)
      Tests  11 failed | 11628 passed | 1 skipped | 96 todo (11736)
```
APP_VITEST_EXIT=1. Failing files:
- `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 failed (tolerated pre-existing)
- `src/lib/projectIoFailureDialog.test.ts` — 1 failed (tolerated pre-existing)
- `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts` — 1 failed (tolerated pre-existing)
- `src/components/physic-paint/view/panelSplitShell.test.tsx` — 1 failed (NEW — our own stale negative scan, fixed in `2ac450a75`):
```
AssertionError: expected 'Reset Save user setting Medium Gouach…' not to contain 'Spread'
```
Received: `"Reset Save user setting Medium Gouache Opacity Grain Dab brush Dab brush Dabs Spread Size jitter Rotation jitter Opacity jitter Paint & reservoir Pigment Blend Edge blur Edge blur falloff Drying Dry speed Noise Feather noise Feather falloff Fibers Fiber warp Fiber line Fiber cells Fiber value Relief Emboss Edge thickness Pressure thickness"`

### Targeted panelSplitShell re-run (after the fix commit `2ac450a75`)
```
pnpm --dir app exec vitest run src/components/physic-paint/view/panelSplitShell.test.tsx
```
12/12 passed; exit 0.

### Full app vitest — final run (after `2ac450a75`)
```
 Test Files  4 failed | 532 passed | 2 skipped (538)
      Tests  11 failed | 11628 passed | 1 skipped | 96 todo (11736)
```
APP_VITEST_EXIT=1. Failing files — the tolerated pre-existing set only:
- `src/lib/physicPaintBridge.test.ts` — 1 failed (tolerated flaky 20 s timeout; passed in the first run)
- `src/lib/projectIoFailureDialog.test.ts` — 1 failed (tolerated pre-existing)
- `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.ts` — 1 failed (tolerated pre-existing)
- `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 failed (tolerated pre-existing)

### Photo-tips probe run (`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips`)
```
gate      : photo-tips
scenario  : photo-tips
brush     : bristle-round
bake      : 5851 ms
render    : 30 ms
sheet     : 512x512
renderer  : WebKit WebGL
paper     : 3b9d2354
transparent: 60c4867c
white     : f46dbb85
pigment   : 35163704
result JSON: /tmp/medium-engine/photo-tips.json
total probe: 11239 ms
```
exit 0.

### Photo-tips probe compare (`node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips`)
```
RESULT: PASS — all 12 fields equal (photo-tips vs baseline)
```
exit 0 — equal: `digestPaper 3b9d2354`, `digestTransparent 60c4867c`, `digestWhite f46dbb85`, `digestPigment 35163704`, `byteLength 1048576`, `width 512`, `height 512`, `opaqueExportMinAlpha 255`, `opaqueExportMinAlphaSurface paper`, `visibleAlphaMaxDelta 0`, `visibleAlphaSamples 6098`, `visibleAlphaWorstAt x=154,y=240`.

### Untouched-surface git status
```
git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines   → (empty, exit 0)
git status --porcelain packages/efx-watercolor/src                             → (empty, exit 0)
git status --porcelain packages/efx-watercolor/probe                           → (empty, exit 0)
```

## Decisions Made
- **Four colour modes restored** — `AquarelleColorMode` = `'photo' | 'spray' | 'auto' | 'normal'`; `aquarelleColorMode()` precedence reveal > spray > auto > normal (never `'dab'`); `cycleAquarelleColorMode` 4-step ring normal → Auto color → Photo reveal → Photo spray → normal; four accordion ids; four sub-tab labels. The dab toggle is NOT a colour mode: R never cycles it, a colour-mode change never clears it and it never clears the modes.
- **Independent session-only toggle** — `aquarelleDabBrushEnabled` (default false) + `setAquarelleDabBrushEnabled` plain compare-then-write: the dab-clearing lines in `setAquarelleAutoColorEnabled`, `setAquarellePhotoRevealEnabled`, `setAquarellePhotoSprayEnabled` and `deactivateAquarelleAutoColorForManualPick` are removed; never persisted — `persistAquarelleAutoColor` keeps exactly its five keys (`enabled`, `gridPx`, `source`, `resamplePx`, `photoRevealOpacity`).
- **Toggle gate law** — `aquarelleDabBrushEnabled && (colorMode === 'normal' || colorMode === 'auto') && not-lift && isDabBrushResponseId(brushId, activeTool)` at the snapshot (`aquarelleRecordState.ts`), live (`AquarelleCanvasLayer.tsx`: `photoTips` when `spray || dab`; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged) and press seam (`PhysicsPaintStudio.tsx` → `pushAquarellePhotoTipSource(() => null)`).
- **Paint-tab "Dab brush" group** — in `AquarelleGlobalsPanel.tsx` (the fu7 "Photo tips" group idiom): wrapper `data-testid="aquarelle-param-group-dabBrush"`, `<RuleSectionHeader text="Dab brush" />`, one `GlobalSwitch` (`testId="aquarelle-dab-brush-toggle"`, label 'Dab brush'), five `GlobalSlider`s bound to the shared `aquarellePhotoTips` (Dabs `PHOTO_TIPS_COUNT_MIN..MAX`; Spread / Size jitter / Rotation jitter / Opacity jitter 0..100, `Math.round(x*100)` display, `/100` write), disabled while OFF, visible when `activeTool !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)`, no photo requirement (the panel never reads `aquarellePhotoTipsAvailable`).
- **Record option (a) unchanged** — the dab press branch pushes `() => null`; the layer null-sample fallback records the stroke base colour lowercased per emitted tip; zero codec / Roto / AQTL change; `packages/efx-watercolor/src` untouched.
- **Photo spray byte-identical** — `sprayEnabledForSelection`, the spray snapshot/press branches, `setPhotoSprayArmed(sprayEnabledForSelection)`, `PhotoSprayPanel` and `autoColorSprayDisabled` are untouched.
- **UI reverts** — `PhysicsPaintAutoColorMenu` 4 accordions (no Paintbrush import/glyph), `PhysicsPaintAutoColorPanels` drops `DabBrushPanel` / `autoColorDabDisabled` / dab label / dab activation branch, `RightPanelColorModesTab` 4 sub-tabs, `PhysicsPaintRightPanel` glyph chain without Paintbrush, `ForegroundBackgroundSwatch` without `'dab'` colorSource/glyph/title, `physicsPaintShortcutsHelp` R = `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'`; dead dab imports removed (noUnusedLocals).
- **Lucide mock deviation** — `PhysicsPaintRightPanel.test.ts` keeps `Paintbrush: Icon` in its mock because `AquarelleToolRow` still imports `Paintbrush` for the Medium tool row glyph.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `panelSplitShell.test.tsx` stale negative scan collided with the new Dab brush group**
- **Found during:** Task 3 (full app vitest run)
- **Issue:** the test `watercolor branch does not render the Brush param bag` asserted `expect(text).not.toContain('Spread')`. The old Brush param bag's "Spread" slider was deleted with engine 1 (261027-klx) and the new Paint-tab Dab brush group legitimately renders a "Spread" row (shared photo-tips slider) on the watercolor branch — `AssertionError: expected 'Reset Save user setting Medium Gouach…' not to contain 'Spread'`.
- **Fix:** dropped the `'Spread'` substring assertion; added a walk-based pin that the old Brush bag's slider id `physics-spread` is absent (comment cites quick 261230-llr); the file was NOT in the plan's `files_modified`.
- **Files modified:** `app/src/components/physic-paint/view/panelSplitShell.test.tsx`
- **Verification:** targeted run `pnpm --dir app exec vitest run src/components/physic-paint/view/panelSplitShell.test.tsx` → 12/12 passed; full app suite re-run showed only the tolerated pre-existing failures.
- **Committed in:** `2ac450a75`

**2. [Rule 3 - Blocking] `PhysicsPaintRightPanel.test.ts` keeps `Paintbrush: Icon` in its lucide mock**
- **Found during:** Task 1 (test edits)
- **Issue:** the plan's step K said to remove `Paintbrush: Icon` from the lucide mock; the panel tree still renders `AquarelleToolRow`, which imports `Paintbrush` for the Medium tool row glyph (`AquarelleToolRow.tsx:36`) — without the mock entry the render test fails.
- **Fix:** kept `Paintbrush: Icon` in the mock with a comment that it serves `AquarelleToolRow` (not any colour-mode glyph — the top-pane Color tab uses Image / ImagePlus / SprayCan again).
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts`
- **Verification:** file green in the 9-file Task 1 verify run; `tsc --noEmit` clean.
- **Committed in:** `34f496bb9` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 Rule 1 bug, 1 Rule 3 blocking)
**Impact on plan:** No scope creep — one stale test assertion that collided with the plan's own new Paint-tab group, and one mock entry kept because the glyph is still used by the tool row.

## TDD Gate Compliance

**Violation: missing RED commits for the two `tdd="true"` tasks** (same precedent as quick 261230-jsj).

- **Task 1 (tracer, tdd="true")** landed as a single `fix(261230-llr): restore the four colour modes; dab brush is an independent toggle` commit (`34f496bb9`) containing tests and implementation together; no preceding `test(261230-llr): ...` RED commit exists.
- **Task 2 (auto, tdd="true")** landed as a single `feat(261230-llr): Paint-tab Dab brush group — independent toggle + five shared photo-tips sliders` commit (`847458a56`); no preceding RED commit exists.
- No `.gsd/tdd-evidence/261230-llr-01/` RED evidence record was persisted.
- The plan frontmatter is `type: execute` (task-level `tdd="true"` attributes only), so the plan-level TDD gate did not run.
- All tests added with both tasks pass (Task 1 targeted 748 passed; Task 2 targeted 68 passed; package 2160 passed | 8 skipped), but the TDD commit-scope contract (RED commit → GREEN commit) was not satisfied.

## Issues Encountered
- Full app vitest surfaced one new failure: our own stale negative-scan assertion in `panelSplitShell.test.tsx` (the new Dab brush group renders "Spread" on the watercolor branch) — fixed in `2ac450a75`; the final full run shows only the tolerated pre-existing failures.
- Tolerated flaky `physicPaintBridge.test.ts` timed out in the final full run and passed in the first run.
- The plan's Task 1 step K instruction to remove `Paintbrush: Icon` from the lucide mock was not applicable (see deviation 2 — the glyph is still used by `AquarelleToolRow`).

## User Setup Required
None - no external service configuration required.

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist: "approbated UAT", after the 261230-mz4 follow-up — per-response dab memory, Paint-tab Reset defaults, scripts keep the dab on replay).

| # | Step | Expected | Status |
|---|------|----------|--------|
| 1 | Medium tool + a surface response: the Paint tab shows the "Dab brush" group (switch + Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter); Solid color chosen, toggle ON | painting scatters `count` tips per dab in the normal palette colour — the artist's exact complaint fixed | APPROVED |
| 2 | Watercolor tool + a watercolor response, toggle ON | painting scatters `count` tips per dab in the normal palette colour (the watercolor look) | APPROVED |
| 3 | Toggle OFF (Solid color) | the shipped single-tip brush — unchanged | APPROVED |
| 4 | Toggle ON on a key with no photo placement | works — no photo required | APPROVED |
| 5 | Adjust each slider (Dabs 2..8; Spread; Size jitter; Rotation jitter; Opacity jitter) | the stroke changes accordingly | APPROVED |
| 6 | The four colour modes stay Solid color / Auto color / Photo reveal / Photo spray; toggling the Dab brush does not change the colour mode and a colour-mode pick does not turn the toggle off; the toggle works with Solid color and Auto color | choose colour with Solid color then toggle Dab brush ON — the spec ask | APPROVED |
| 7 | Bare R | cycles normal → Auto color → Photo reveal → Photo spray → normal (4 steps); the toggle is not touched | APPROVED |
| 8 | Cmd + paint on a dab-brush stroke (Medium) | a dab stroke, NOT a photo print | APPROVED |
| 9 | Undo / redo, leave-reopen, Play Script bake | the dab stroke replays identically — live = committed | APPROVED |
| 10 | Photo spray (photo placement, spray mode) | today's photo-colour tips, byte-identical | APPROVED |
| 11 | Toggle OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical | APPROVED |
| 12 | Pen 1B / Blend / Water / Lift | no Dab brush group, no dab record — out | APPROVED |

- Live UAT status: **APPROVED** (12/12 rows) — artist live UAT 2026-12-30, after the 261230-mz4 follow-up (per-response memory + Reset defaults + scripts keep the dab).

## Next Phase Readiness
- Live-approved — artist UAT APPROVED 2026-12-30 (12/12 rows; follow-up 261230-mz4 approved in the same session); all six requirements have passing evidence; the photo-tips probe compares clean and every baseline is byte-identical.
- No follow-up engineering has been identified; the dab-brush chain (261230-jsj → 261230-llr → 261230-mz4) is complete.
- Note: TDD gate compliance violation documented above (missing RED commits).

---
*Phase: 261230-llr-fix-dab-brush-after-live-uat-make-dab-br*
*Completed: 2026-12-30 — live UAT APPROVED (artist) 2026-12-30*

## Self-Check: PASSED

- Files: this SUMMARY exists; deliverable files verified on disk (aquarelleAutoColor.ts, AquarelleGlobalsPanel.tsx, panelSplitShell.test.tsx, photo-tips.md, the three SKILL.md files, and the 26 tracked files in the 4 commits).
- Commits: 34f496bb9, 847458a56, 2ac450a75, fff13bc6c are all ancestors of HEAD (fff13bc6c; 4 commits measured from ledger base 07394d1e1e44e298b6900783a37f048a73cc2033).
- Coverage: `gsd-tools query uat.classify-coverage --summary 261230-llr-SUMMARY.md` — exit 0, 7 deliverables (5 auto-passed, 2 human-judgment: D4 Paint-tab Dab brush group live check, D7 live UAT rows 1–12), `errors: []`, `missing_block: false`.
