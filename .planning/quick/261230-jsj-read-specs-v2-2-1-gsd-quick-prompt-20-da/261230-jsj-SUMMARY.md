---
phase: 261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da
plan: 01
subsystem: paint
tags: [dab-brush, photo-tips, photo-spray, watercolor, solid-bristle, auto-color, colour-mode, studio-paint, probe]

requires:
  - phase: 261229-fu7
    provides: "photoTips bag (count/spread/sizeJitter/rotationJitter/opacityJitter) + tipColors series + the projected dab law"
  - phase: 261230-7c0
    provides: "FG-thumb four-accordion Auto-color menu, sidebar Color sub-tabs, colour-mode signals and the exclusivity ring"

provides:
  - "Dab brush — fifth session-only paint mode: aquarelleDabBrushEnabled + setAquarelleDabBrushEnabled, five-mode aquarelleColorMode() (reveal > spray > dab > auto > normal), five-step R cycle, 'dab' accordion + sidebar sub-tab, DabBrushPanel + autoColorDabDisabled (no photo check), FG cue data-color-source=\"dab\" (Paintbrush #f472b6)"
  - "WATERCOLOR_RESPONSE_IDS (11 ids), isWatercolorResponseId(brushId), isDabBrushResponseId(brushId, tool) exported from the package root; resolveStrokeBrush attaches photoTips for surface-or-watercolor responses"
  - "Engine: spray-only Cmd-print marker photoSprayArmed + setPhotoSprayArmed(armed) (fail-closed); coverRect spread ungated from bristle; non-bristle per-tip depositScale = 1 - opacityJitter*opU (tipAmount, tipCoverDensity); the bristle law stays byte-identical"
  - "Record option (a): dab strokes record the five-field photoTips bag + tipColors = the stroke base colour repeated per emitted tip (() => null tip-colour source + layer null-sample fallback); zero codec/Roto/AQTL change; live == replay"
  - "Four skill docs updated (photo-tips.md, efx-paint-solid-bristle, efx-paint-auto-color, efx-studio-paint)"

affects: [app/src/components/physic-paint/view/aquarelleAutoColor.ts, app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx, app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx, app/src/components/physic-paint/view/RightPanelColorModesTab.tsx, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/brushBridge.ts]

actuals:
  tokens: 340000
  basis: touched
  tasks: 3
  commits: 4
  plan_head_before: 05a1150bee27668f1446e586c7125fa5b675e0e4
  plan_head_after: 7151328a89265eee9fb9b2949b364b634c5d8053

tech-stack:
  added: []
  patterns:
    - "Session-only paint mode: a boolean signal (never persisted) whose setter clears the sibling modes; one aquarelleColorMode() precedence (reveal > spray > dab > auto > normal)"
    - "Spray-only Cmd-print marker: Engine.photoSprayArmed armed per selection by the layer in applyLiveConfig (fail-closed default false)"
    - "Shared photoTips bag recorded in two modes; dab tip colours come from the null-returning tip-colour source (option a) and the layer's null-sample fallback"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx
    - app/src/components/physic-paint/view/RightPanelColorModesTab.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx

key-decisions:
  - "Record option (a): the dab stroke records the five-field photoTips bag + tipColors = the stroke's base colour repeated per emitted tip — dab mode installs the null-returning source () => null and the layer wrapper's null-sample fallback (hex ?? strokeBaseColor ?? colorRef.current, lowercased) records the base colour; zero codec / Roto / AQTL change; the replay feeds the recorded series (live = committed)."
  - "Spray-only Cmd-print marker: Engine.photoSprayArmed (default false) + setPhotoSprayArmed(armed); the pointerdown Cmd gate reads the marker, never the bag; the layer arms it only when spray + availability + surface response — a dab stroke can never become a photo print."
  - "Watercolor opacityJitter per-tip deposit scale: tipDepositScale = 1 - (opacityJitter ?? 0) * opU; tipScale = tip.depositScale ?? 1; tipAmount = bristle ? amount : amount * tipScale; tipCoverDensity = coverDensity * tipScale (c0/c1 incl. scatteringDeposit(P.body, tipAmount), coverPass + coverageDeposit) — the bristle arm and neutral path stay byte-identical."
  - "Shared five-slider state: the dab reuses aquarellePhotoTips + the five setAquarellePhotoTips fields (Dabs 2..8 shared); aquarelleDabBrushEnabled is session-only and NEVER persisted — persistAquarelleAutoColor keeps its five keys (enabled, gridPx, source, resamplePx, photoRevealOpacity)."
  - "Predicate names: WATERCOLOR_RESPONSE_IDS (11 ids: round, detail, rigger, flat, hake, filbert, mop, sponge, spatter, sumi, dagger) in bristles.ts; isWatercolorResponse in brushes.ts; isWatercolorResponseId(brushId) and isDabBrushResponseId(brushId, tool) exported at the package root via brushBridge.ts through the one presetFor resolution; tool ids other than 'brush'/'watercolor' fail closed."
  - "Paintbrush #f472b6 glyph for the dab mode everywhere: fifth accordion, sidebar sub-tab, right-pane glyph, FG swatch thumb; FG cue data-color-source=\"dab\" title 'Dab brush — press R to return to paint'."
  - "Oil-large default dab image stays surface-only (resolveStrokeBrush mask attach unchanged); only the photoTips bag attach widens to surface-or-watercolor."
  - "coverRect spread reach grows for ANY bag-carrying stroke (the bristle && gate removed) — the non-bristle cover pass runs per tip."

patterns-established:
  - "A fifth session-only paint mode slotted into the colour-mode ring (normal → Auto color → Photo reveal → Photo spray → Dab brush → normal; precedence reveal > spray > dab > auto > normal)"
  - "One response-predicate family (surface 8 ids + watercolor 11 ids) read identically by the bridge, the snapshot record gate and the live layer binding"

requirements-completed: [jsj-01, jsj-02, jsj-03, jsj-04, jsj-05, jsj-06]

coverage:
  - id: D1
    description: "Fifth colour mode 'dab' — aquarelleDabBrushEnabled + setAquarelleDabBrushEnabled, exclusivity ring, five-mode aquarelleColorMode() (reveal > spray > dab > auto > normal), five-step R cycle, never persisted (five persist keys intact)"
    requirement: "jsj-01"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (46 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Root-exported WATERCOLOR_RESPONSE_IDS (11 ids), isWatercolorResponseId, isDabBrushResponseId(brushId, tool); resolveStrokeBrush attaches the photoTips bag for surface-or-watercolor responses; autoColorDabDisabled with no photo check"
    requirement: "jsj-02"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/bristles.test.ts + brushBridge.test.ts; app PhysicsPaintAutoColorMenu.test.ts (42 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Engine dab deposit — spray-only Cmd-print marker photoSprayArmed + setPhotoSprayArmed(armed) (fail-closed), coverRect spread ungated, non-bristle per-tip depositScale = 1 - opacityJitter*opU (tipAmount, tipCoverDensity), bristle law byte-identical"
    requirement: "jsj-03"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts + photoPrint.test.ts + coverage.test.ts + scattering.test.ts (package vitest 2160 passed | 8 skipped)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Record option (a) — the snapshot gate records the five-field bag in dab mode with no photo requirement; dab mode installs () => null so the layer records the base-colour tipColors series; pair all-or-nothing; zero codec/Roto/AQTL change; live == replay"
    requirement: "jsj-04"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts (23 passed) + PhysicsPaintStudio.test.ts (545 passed)"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips — RESULT: PASS, all 12 fields equal (photo-tips vs baseline)"
        status: pass
    human_judgment: false
  - id: D5
    description: "UI surfaces — fifth accordion data-accordion=\"dab\" with DabBrushPanel (five shared-state rows, dab ariaLabels, no Photo opacity row/Default), fifth sidebar sub-tab, FG cue data-color-source=\"dab\" (Paintbrush #f472b6, 'Dab brush — press R to return to paint'), right-pane glyph, shortcuts help R copy"
    requirement: "jsj-05"
    verification:
      - kind: unit
        ref: "PhysicsPaintAutoColorMenu.test.ts (42) + RightPanelColorModesTab.test.ts (9) + ForegroundBackgroundSwatch.test.ts (14) + PhysicsPaintRightPanel.test.ts (46) + physicsPaintShortcutsHelp.test.ts (14) + PhysicsPaintRightSidebar.test.ts (11)"
        status: pass
    human_judgment: true
    rationale: "The fifth-mode placement was rejected on artist live UAT and revised by 261230-llr (independent Paint-tab toggle, four colour modes restored); the shipped design was APPROVED (artist) live UAT 2026-12-30 via 261230-llr (12/12 rows) + 261230-mz4 (10/10 rows)."
  - id: D6
    description: "Four skill docs updated (photo-tips.md Dab brush section with the option (a) record; efx-paint-solid-bristle, efx-paint-auto-color, efx-studio-paint keywords/mode law)"
    requirement: "jsj-06"
    verification:
      - kind: other
        ref: "git show 7151328a8 --stat (4 .claude/skills files, 250 insertions / 84 deletions)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Live UAT — spec acceptance rows 1–11 (Medium + Watercolor dab in the normal palette colour, photo-less key, the five sliders, exclusivity, five-step R cycle, Cmd+paint = dab not photo print, undo/redo + reopen + Play Script bake replay, Photo spray byte-identical, everything else byte-identical)"
    verification: []
    human_judgment: true
    rationale: "The jsj fifth-mode design was rejected on artist live UAT and revised by 261230-llr (independent Paint-tab toggle, four colour modes restored) + 261230-mz4 (per-response memory, Reset defaults, scripts keep the dab); the shipped design was APPROVED (artist) live UAT 2026-12-30 (llr 12/12 + mz4 10/10 rows)."

duration: 17min
completed: 2026-12-30
status: complete
---

# Phase 261230-jsj Plan 01: Dab brush — normal-colour projected multi-tip dab (Medium + Watercolor) Summary

**The Dab brush — a fifth session-only paint mode — scatters `count` projected tips per dab in the normal palette colour on the 8 Medium surface responses and the 11 Watercolor responses, sharing the five-slider photoTips bag with Photo spray while recording the base colour per emitted tip (option a) and never arming the photo-print marker**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-30T13:39:16Z
- **Completed:** 2026-12-30T13:56:00Z (approx)
- **Tasks:** 3
- **Files modified:** 34 (31 source/test files + 4 skill docs — 1 test file counted in source/test, 34 tracked files changed: 1668 insertions, 223 deletions)

## Accomplishments
- Package slice (Task 1): `WATERCOLOR_RESPONSE_IDS` (11 ids) + `isWatercolorResponse` (brushes.ts); `isWatercolorResponseId(brushId)` + `isDabBrushResponseId(brushId, tool)` exported at the package root; `resolveStrokeBrush` attaches the `photoTips` bag for surface-or-watercolor responses (oil-large default mask and `solidPressureSize` stay surface-only); Engine spray-only Cmd-print marker `photoSprayArmed` / `setPhotoSprayArmed(armed)` read by the pointerdown Cmd gate; `coverRect` spread ungated from `bristle`; non-bristle per-tip `depositScale = 1 − opacityJitter·opU` feeding `tipAmount` (c0/c1 incl. `scatteringDeposit(P.body, tipAmount)`) and `tipCoverDensity` (coverPass + coverageDeposit) while the bristle law stays byte-identical.
- App slice (Task 2): session-only `aquarelleDabBrushEnabled` + exclusive setter ring, five-mode `aquarelleColorMode()` (reveal > spray > dab > auto > normal), five-step R cycle (normal → Auto color → Photo reveal → Photo spray → Dab brush → normal), `'dab'` accordion id/label/activation; `autoColorDabDisabled` (no photo check) + `DabBrushPanel` (five shared-state SliderStepper rows, dab ariaLabels, no Photo opacity row / Default reset); fifth accordion `data-accordion="dab"` (Paintbrush #f472b6) in the Auto-color menu; fifth sidebar Color sub-tab; FG thumb `data-color-source="dab"`; right-pane glyph; shortcuts help R copy; snapshot gate records the five-field bag in dab mode; `applyLiveConfig` binds the bag in dab mode and calls `setPhotoSprayArmed(sprayEnabledForSelection)`; `handleAquarellePhotoTipsPress` pushes `() => null` in dab mode (record option (a)).
- Skill docs (Task 3): `photo-tips.md` new `## Dab brush (quick 261230-jsj)` section + five-mode colour paragraph; `efx-paint-solid-bristle/SKILL.md` keywords; `efx-paint-auto-color/SKILL.md` five-mode section + five-accordion menu + dab gate; `efx-studio-paint/SKILL.md` router keywords + colour-mode block.
- Gates (Task 3): package build/check/vitest green; app tsc clean; app full vitest green except tolerated pre-existing failures + one pre-existing unrelated failure (logged in `deferred-items.md`); photo-tips probe PASS with every baseline file unchanged; 8 targeted app test files 739/739.

## Task Commits

Each task was committed atomically on `dev`:

1. **Task 1 (tracer, tdd): Package slice — watercolor response set, dab gates, spray-only Cmd marker, watercolor tip deposit scale** - `fb6927608` (feat) — 11 files, 466 insertions / 35 deletions
2. **Task 2 (auto, tdd): App slice — fifth colour mode, UI surfaces, record gate** - `3b66b2172` (feat) — 18 files, 950 insertions / 103 deletions
3. **Task 3: Sidebar lucide import pin for the Dab brush Paintbrush glyph** - `46662726d` (test) — 1 file
4. **Task 3: Skill docs (photo-tips, solid-bristle, auto-color, studio-paint)** - `7151328a8` (docs) — 4 files, 250 insertions / 84 deletions

**Plan metadata:** orchestrator docs commit (SUMMARY/STATE/PLAN not committed by the executor)

_Note: TDD tasks landed as single `feat(...)` commits — see `## TDD Gate Compliance`._

## Files Created/Modified
- `packages/efx-watercolor/src/playground/bristles.ts` - `WATERCOLOR_RESPONSE_IDS` (11 ids)
- `packages/efx-watercolor/src/playground/brushes.ts` - `isWatercolorResponse`
- `packages/efx-watercolor/src/playground/brushBridge.ts` - `isWatercolorResponseId`, `isDabBrushResponseId`; `resolveStrokeBrush` bag attach widened to surface-or-watercolor
- `packages/efx-watercolor/src/playground/index.ts` - root exports of the three new symbols
- `packages/efx-watercolor/src/playground/Engine.ts` - `photoSprayArmed`/`setPhotoSprayArmed`, pointerdown Cmd gate reads the marker, `coverRect` spread ungated, tips tuple `depositScale?`, `tipDepositScale`/`tipAmount`/`tipCoverDensity`
- `packages/efx-watercolor/src/playground/{bristles,brushBridge,enginePhotoTips,photoPrint,coverage,scattering}.test.ts` - predicate matrix, attach gate, marker/scale/coverRect pins, byte-identity arms
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` - `aquarelleDabBrushEnabled`/`setAquarelleDabBrushEnabled`, exclusivity ring, five-mode colourMode, five-step R cycle, `'dab'` accordion id
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` - `AUTO_COLOR_SUB_TAB_LABELS.dab`, activation branch, `autoColorDabDisabled`, `DabBrushPanel`, `PhotoSprayPanel` dab row labels
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx` - fifth accordion `data-accordion="dab"` (Paintbrush #f472b6, `autoColorDabDisabled`, `DabBrushPanel`)
- `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` - five tab ids, dab gate, `DabBrushPanel` branch
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` - Paintbrush #f472b6 glyph in the colorMode chain + passive void read
- `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` - `colorSource` adds `'dab'`, Paintbrush 16 #f472b6, title 'Dab brush — press R to return to paint'
- `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` - R copy 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray → Dab brush'
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` - snapshot `photoTips` gate: spray (unchanged) OR dab (not Lift + `isDabBrushResponseId`, no photo requirement)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` - `sprayEnabledForSelection`/`dabEnabledForSelection`, bag binding, `engine.setPhotoSprayArmed(sprayEnabledForSelection)`
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - `handleAquarellePhotoTipsPress` dab branch pushing `() => null`
- App tests: `aquarelleAutoColor.test.ts`, `PhysicsPaintAutoColorMenu.test.ts`, `RightPanelColorModesTab.test.ts`, `PhysicsPaintRightPanel.test.ts`, `ForegroundBackgroundSwatch.test.ts`, `physicsPaintShortcutsHelp.test.ts`, `aquarelleRecordState.photoTipsRecord.test.ts`, `PhysicsPaintStudio.test.ts`, `PhysicsPaintRightSidebar.test.ts` (import pin)
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` - five-mode paragraph + `## Dab brush (quick 261230-jsj)` section + seam table rows
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` - dab keywords + reference table row
- `.claude/skills/efx-paint-auto-color/SKILL.md` - five colour modes, exclusivity ring, five-accordion menu, `autoColorDabDisabled`, dab record gate, FG cue, seams rows
- `.claude/skills/efx-studio-paint/SKILL.md` - router keywords, R-cycle/menu/sub-tab/glyph/thumb updates + `**Dab brush (quick 261230-jsj):**` paragraph

## Requirements Evidence

- **jsj-01** — `aquarelleDabBrushEnabled` + `setAquarelleDabBrushEnabled`, exclusivity ring, five-mode `aquarelleColorMode()` (reveal > spray > dab > auto > normal), five-step R cycle, `'dab'` accordion id/label/activation, never persisted (five persist keys intact).
  Evidence: `aquarelleAutoColor.test.ts` (46 passed: five-mode cycle incl. dab steps, exclusivity both ways, `deactivateAquarelleAutoColorForManualPick` leaves dab, five-keys persist test + sibling); `PhysicsPaintStudio.test.ts`, `PhysicsPaintAutoColorMenu.test.ts` green.
- **jsj-02** — Root-exported `WATERCOLOR_RESPONSE_IDS` (11 ids), `isWatercolorResponseId(brushId)`, `isDabBrushResponseId(brushId, tool)`; `resolveStrokeBrush` attaches the bag for surface-or-watercolor responses with oil-large default mask + `solidPressureSize` surface-only; `autoColorDabDisabled` with no photo check.
  Evidence: `bristles.test.ts` + `brushBridge.test.ts` (predicate matrix, attach gate, Pen 1B/Blend/Water/Lift exclusion); `PhysicsPaintAutoColorMenu.test.ts` (42 passed — dab gate enabled without photo availability on brush+bristle-round and watercolor+round; disabled on Lift / null tip / pen / cross-family); package vitest 2160 passed | 8 skipped.
- **jsj-03** — Engine `setPhotoSprayArmed` + fail-closed `photoSprayArmed` marker read by the pointerdown Cmd gate; `coverRect` spread ungated from `bristle`; non-bristle per-tip `depositScale` (`tipAmount` + `tipCoverDensity`); bristle law byte-identical; neutral path (no bag / 3-field bag) scale 1.
  Evidence: `enginePhotoTips.test.ts` (+197 lines), `photoPrint.test.ts` (marker pins), `coverage.test.ts`, `scattering.test.ts`; package vitest green `Test Files  80 passed (80)` / `Tests  2160 passed | 8 skipped (2168)`.
- **jsj-04** — Snapshot gate records the five-field bag in dab mode (surface on brush, watercolor on watercolor, no photo requirement) with the spray gate unchanged; dab mode installs `() => null` so the layer records the base-colour `tipColors` series; pair all-or-nothing; zero codec/Roto/AQTL change; live == replay.
  Evidence: `aquarelleRecordState.photoTipsRecord.test.ts` (23 passed: dab snapshot gate matrix + payload + sink `() => null` twin records the base colour lowercased repeated count times); `PhysicsPaintStudio.test.ts` (545 passed: handler pins); photo-tips probe PASS + all baselines unchanged (photo spray byte-identical).
- **jsj-05** — Fifth accordion `data-accordion="dab"` + `DabBrushPanel` (five shared-state rows, dab ariaLabels, no Photo opacity row / Default button) + fifth sidebar sub-tab + FG cue `data-color-source="dab"` (Paintbrush `#f472b6`, 'Dab brush — press R to return to paint') + right-pane glyph + shortcuts help R copy; mixed case only.
  Evidence: `PhysicsPaintAutoColorMenu.test.ts` (42: five accordion ids, 12 menu buttons, dab panel controls, no photo-opacity slider), `RightPanelColorModesTab.test.ts` (9: five labelled tabs + dab gate), `ForegroundBackgroundSwatch.test.ts` (14: dab cue + title + glyph), `PhysicsPaintRightPanel.test.ts` (46: dab glyph #f472b6 size 14), `physicsPaintShortcutsHelp.test.ts` (14), `PhysicsPaintRightSidebar.test.ts` (11), `PhysicsPaintStudio.test.ts`.
- **jsj-06** — Four skill docs updated; this SUMMARY written with jsj-01..jsj-06 evidence and acceptance rows 1–11 verbatim PENDING; all gates green; photo-tips probe clean and baselines unchanged.
  Evidence: `git show 7151328a8 --stat` (4 files); gate outputs below; `git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines` empty.

## Gate Results (Verbatim)

### Package build (`pnpm --dir packages/efx-watercolor run build`)
```
ESM ⚡️ Build success in 44ms
DTS ⚡️ Build success in 1526ms
BUILD_EXIT=0
```

### Package check (`pnpm --dir packages/efx-watercolor run check`)
```
> @efxlab/efx-watercolor@0.1.0 check /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor
> tsc --noEmit

CHECK_EXIT=0
```
(no compiler output)

### Package vitest (`pnpm --dir packages/efx-watercolor exec vitest run`)
```
 Test Files  80 passed (80)
      Tests  2160 passed | 8 skipped (2168)
   Start at  14:51:34
   Duration  4.17s (transform 3.21s, setup 0ms, collect 12.26s, tests 11.90s, environment 8ms, prepare 2.65s)
```
EXIT=0 (log: /tmp/jsj-pkg-vitest.log)

### App tsc (`pnpm --dir app exec tsc --noEmit`)
Clean — no output, exit 0.

### App vitest — final run (`pnpm --dir app exec vitest run`, after the sidebar pin fix)
```
 Test Files  3 failed | 533 passed | 2 skipped (538)
      Tests  10 failed | 11625 passed | 1 skipped | 96 todo (11732)
   Start at  14:54:01
   Duration  27.20s (transform 17.94s, setup 0ms, collect 185.36s, tests 86.86s, environment 47ms, prepare 16.28s)
```
APP_VITEST_EXIT=1 (log: /tmp/jsj-app-vitest-final.log). Failing files:
- `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 failed (tolerated pre-existing: `TypeError: scratchCtx.getImageData is not a function`)
- `src/lib/projectIoFailureDialog.test.ts` — 1 failed (tolerated pre-existing: `expected 1 to be 2` at line 155)
- `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` — 1 failed (NOT in the tolerated list; verified pre-existing/unrelated: `TypeError: Cannot read properties of undefined (reading 'value')` at `PhysicsPaintScriptsPanel.tsx:68` — `library.recoveryReady.value`; the read was introduced by commit `1e179ae90` (quick 261230-gft, before the jsj base `05a1150be`); no jsj commit touched the Scripts panel or the LoopClip test; logged in `deferred-items.md`, not fixed — out of scope)
- `src/lib/physicPaintBridge.test.ts` — passed in this run (tolerated flaky: timed out `Test timed out in 20000ms` in the earlier full run)

Earlier full run (before the sidebar pin fix, log /tmp/jsj-app-vitest.log):
```
 Test Files  5 failed | 531 passed | 2 skipped (538)
      Tests  12 failed | 11623 passed | 1 skipped | 96 todo (11732)
```
— the extra failure was `PhysicsPaintRightSidebar.test.ts` (our own lucide import pin, fixed in `46662726d`).

### Targeted 8-file app run (Task 2 verify set)
```
 ✓ src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts (14 tests) 3ms
 ✓ src/components/sidebar/ForegroundBackgroundSwatch.test.ts (14 tests) 4ms
 ✓ src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts (23 tests) 7ms
 ✓ src/components/physic-paint/view/RightPanelColorModesTab.test.ts (9 tests) 159ms
 ✓ src/components/physic-paint/view/aquarelleAutoColor.test.ts (46 tests) 878ms
 ✓ src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts (42 tests) 480ms
 ✓ src/components/physic-paint/PhysicsPaintStudio.test.ts (545 tests) 176ms
 ✓ src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts (46 tests) 66ms
 Test Files  8 passed (8)
      Tests  739 passed (739)
   Duration  2.17s (transform 2.42s, setup 0ms, collect 7.19s, tests 1.77s, environment 1ms, prepare 240ms)
```

### Photo-tips probe run (`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips`)
```
[probe] bundling probe.ts (gate=photo-tips) ...
[probe] running headless Chrome (WebGL2) ...

================ medium-engine pixel gate ================
gate      : photo-tips
scenario  : photo-tips
brush     : bristle-round
emboss    : (absent)
body      : (absent)
light     : az 130 / el 38 pinned, intensity 1
bake      : 5671 ms (script + settle, exports excluded)
render    : 32 ms (exports + readbacks)
sheet     : 512x512 (1048576 bytes/export)
renderer  : WebKit WebGL
paper     : 3b9d2354
transparent: 60c4867c
white     : f46dbb85
pigment   : 35163704
result JSON: /tmp/medium-engine/photo-tips.json
total probe: 11044 ms
=========================================================
```

### Photo-tips probe compare (`node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips`)
```
============ medium-engine pixel-gate compare ============
mode      : committed baseline
capture   : /tmp/medium-engine/photo-tips.json
reference : /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json

capture   : bake 5671 ms | render 32 ms
baseline  : bake 5728 ms | render 30 ms

equal     digestPaper        3b9d2354
equal     digestTransparent  60c4867c
equal     digestWhite        f46dbb85
equal     digestPigment      35163704
equal     byteLength         1048576
equal     width              512
equal     height             512
equal     opaqueExportMinAlpha 255
equal     opaqueExportMinAlphaSurface paper
equal     visibleAlphaMaxDelta 0
equal     visibleAlphaSamples 6098
equal     visibleAlphaWorstAt x=154,y=240

RESULT: PASS — all 12 fields equal (photo-tips vs baseline)
=========================================================
COMPARE_EXIT=0
```

### Baselines git status (`git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines`)
```
(empty output — exit 0; every baseline unchanged; probe/ink-parity/probe.bundle.js untouched)
```

## Decisions Made
- **Record option (a)** — the dab stroke records the five-field `photoTips` bag + `tipColors` = the stroke's base colour repeated per emitted tip: dab mode installs the null-returning source `() => null` and the layer wrapper's null-sample fallback records `strokeBaseColor` (lowercased); zero codec / Roto / AQTL change; the replay feeds the recorded series (live = committed).
- **Spray-only Cmd-print marker** — `Engine.photoSprayArmed` (default false) + `setPhotoSprayArmed(armed)`; the pointerdown Cmd gate reads the marker (never the bag); the layer arms it only when spray + availability + surface response — a dab stroke can never become a photo print.
- **Watercolor opacityJitter per-tip deposit scale** — `tipDepositScale = 1 − (opacityJitter ?? 0) * opU`, `tipScale = tip.depositScale ?? 1`, `tipAmount = bristle ? amount : amount * tipScale`, `tipCoverDensity = coverDensity * tipScale` (c0/c1 incl. `scatteringDeposit(P.body, tipAmount)`, coverPass + coverageDeposit); the bristle arm stays byte-identical.
- **Shared five-slider state** — the dab reuses `aquarellePhotoTips` + `setAquarellePhotoTips` (Dabs 2..8 shared); `aquarelleDabBrushEnabled` is session-only and never persisted (the five persist keys are intact).
- **Predicate names** — `WATERCOLOR_RESPONSE_IDS` (11 ids) in `bristles.ts`; `isWatercolorResponse` in `brushes.ts`; `isWatercolorResponseId(brushId)` + `isDabBrushResponseId(brushId, tool)` exported at the package root via `brushBridge.ts` (one `presetFor` resolution; other tools fail closed).
- **Paintbrush `#f472b6` glyph** — fifth accordion, sidebar sub-tab, right-pane glyph, FG swatch thumb; FG title 'Dab brush — press R to return to paint'.
- **Oil-large default dab image stays surface-only** — only the `photoTips` bag attach widens to surface-or-watercolor.
- **coverRect spread ungated** — the `bristle &&` gate is gone so the non-bristle cover pass runs per tip for any bag-carrying stroke.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Menu control count pin 11 → 12 in `PhysicsPaintAutoColorMenu.test.ts`**
- **Found during:** Task 2 (app slice — test run)
- **Issue:** `disabled natively disables every menu control` expected 11 buttons; the fifth dab summary button legitimately makes 12.
- **Fix:** Updated the expected length to 12 ('five summaries + three sizes + two sources + two Default resets').
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts`
- **Committed in:** `3b66b2172` (Task 2 commit)

**2. [Rule 1 - Bug] `PhysicsPaintRightSidebar.test.ts` lucide import pin update**
- **Found during:** Task 3 (full app vitest run)
- **Issue:** The sidebar test pinned the exact lucide import line `import { GripHorizontal, Image, ImagePlus, SprayCan } from 'lucide-preact'`; Task 2's `PhysicsPaintRightPanel.tsx` adds `Paintbrush` for the dab glyph.
- **Fix:** Pin updated to `import { GripHorizontal, Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact'` (comment cites 261230-jsj). File passes (11/11).
- **Files modified:** `app/src/components/physic-paint/view/PhysicsPaintRightSidebar.test.ts`
- **Committed in:** `46662726d`

---

**Total deviations:** 2 auto-fixed (2 Rule 1 — both test pins broken by the plan's own intentional changes)
**Impact on plan:** No scope creep — both pins track the plan's own deliverables.

## TDD Gate Compliance

**Violation: missing RED commits for the two `tdd="true"` tasks.**

- **Task 1 (tracer, tdd="true")** landed as a single `feat(261230-jsj): dab brush package slice — ...` commit (`fb6927608`) containing tests and implementation together; no preceding `test(261230-jsj): ...` RED commit exists.
- **Task 2 (auto, tdd="true")** landed as a single `feat(261230-jsj): dab brush app slice — ...` commit (`3b66b2172`); no preceding `test(261230-jsj): ...` RED commit exists.
- No `.gsd/tdd-evidence/261230-jsj-01/` RED evidence record was persisted for either task (`gsd_run check tdd-red-evidence` RED_EVIDENCE_OK was never recorded).
- The plan frontmatter is `type: execute` (task-level `tdd="true"` attributes only), so the plan-level TDD gate did not run.
- All tests added with both tasks pass (package 2160 passed | 8 skipped; targeted app 739/739), but the TDD commit-scope contract (RED commit → GREEN commit) was not satisfied.

## Issues Encountered
- Full app vitest surfaced two failures outside the tolerated list: our own `PhysicsPaintRightSidebar.test.ts` import pin (fixed in `46662726d`) and the pre-existing unrelated `PhysicsPaintLoopClipRail.test.tsx.test.ts` failure (`library.recoveryReady.value` undefined at `PhysicsPaintScriptsPanel.tsx:68`, introduced by `1e179ae90` quick 261230-gft before the jsj base; untouched by jsj — logged in `deferred-items.md`, not fixed, out of scope).
- Flaky tolerated `physicPaintBridge.test.ts` timed out once (`Test timed out in 20000ms`) and passed in the final run.

## User Setup Required
None - no external service configuration required.

## Artist live-UAT — SUPERSEDED by 261230-llr; APPROVED through the chain (artist live UAT 2026-12-30)

Automated verification is not live UAT. On artist live UAT the fifth-mode placement below was **rejected** — the artist asked for Dab brush as an independent toggle usable with Solid color; 261230-llr revised the UX (independent Paint-tab toggle, four colour modes restored, 4-step R) and 261230-mz4 added per-response memory, Reset defaults and script replay. The shipped design was **APPROVED** by the artist on 2026-12-30 (llr 12/12 rows + mz4 10/10 rows). The jsj rows below are kept verbatim as history — every one is **SUPERSEDED**.

| # | Step | Expected | Status |
|---|------|----------|--------|
| 1 | Medium tool + a surface response, open the Dab brush accordion (FG thumb) | the mode activates; the five rows (Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter) show; painting scatters `count` tips per dab in the normal palette colour | SUPERSEDED (via 261230-llr) |
| 2 | Watercolor tool + a watercolor response, Dab brush ON | painting scatters `count` tips per dab in the normal palette colour (the watercolor look, spread across the tip disc) | SUPERSEDED (via 261230-llr) |
| 3 | Dab brush OFF (Solid color) | the shipped single-tip brush — unchanged | SUPERSEDED (via 261230-llr) |
| 4 | Dab brush ON on a key with no photo placement | works — no photo required | SUPERSEDED (via 261230-llr) |
| 5 | Adjust each slider (Dabs, Spread, Size jitter, Rotation jitter, Opacity jitter) | the stroke changes accordingly (Dabs 2..8; the jitters on the Medium arm) | SUPERSEDED (via 261230-llr) |
| 6 | While in Dab brush, select Solid color / Auto color / Photo reveal / Photo spray | dab turns off (exclusive); selecting Dab brush again turns the others off and Auto-color OFF | SUPERSEDED (via 261230-llr) |
| 7 | Bare R | cycles normal → Auto color → Photo reveal → Photo spray → Dab brush → normal | SUPERSEDED (via 261230-llr) |
| 8 | Cmd + paint on a dab-brush stroke (Medium) | a dab stroke, NOT a photo print | SUPERSEDED (via 261230-llr) |
| 9 | Undo / redo, leave-reopen, Play Script bake | the dab stroke replays identically — live = committed | SUPERSEDED (via 261230-llr) |
| 10 | Photo spray (photo placement, spray mode) | today's photo-colour tips, byte-identical | SUPERSEDED (via 261230-llr) |
| 11 | Dab brush OFF afterwards, another stroke / tool | unchanged — every existing record and baseline byte-identical | SUPERSEDED (via 261230-llr) |

- Live UAT status: **APPROVED through the chain** — 261230-llr (12/12 rows) + 261230-mz4 (10/10 rows), artist live UAT 2026-12-30.

## Next Phase Readiness
- Live-approved via the chain — artist UAT APPROVED 2026-12-30 (llr 12/12 + mz4 10/10 rows); all six requirements have passing evidence; the photo-tips probe compares clean and every baseline is byte-identical.
- The dab-brush chain (261230-jsj → 261230-llr → 261230-mz4) is complete; no follow-up engineering identified.
- Note: TDD gate compliance violation documented above (missing RED commits).

---
*Phase: 261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da*
*Completed: 2026-12-30 — design superseded by 261230-llr; live UAT APPROVED (artist) 2026-12-30 through the chain*

## Self-Check: PASSED

- Files: this SUMMARY exists; deliverable files verified on disk (bristles.ts, brushBridge.ts, Engine.ts, aquarelleAutoColor.ts, PhysicsPaintAutoColorPanels.tsx, AquarelleCanvasLayer.tsx, photo-tips.md + the other 27 tracked files in the 4 commits).
- Commits: fb6927608, 3b66b2172, 46662726d, 7151328a8 are ancestors of HEAD (7151328a8; 4 commits, ledger base 05a1150bee27668f1446e586c7125fa5b675e0e4).
- Coverage: `gsd-tools query uat.classify-coverage --summary 261230-jsj-SUMMARY.md` — exit 0, 7 deliverables (5 auto-passed, 2 human-judgment: D5 UI live UAT, D7 live UAT rows 1–11), `errors: []`, `missing_block: false`.
