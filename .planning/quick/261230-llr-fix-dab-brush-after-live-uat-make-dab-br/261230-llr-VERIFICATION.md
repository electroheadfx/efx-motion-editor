---
phase: 261230-llr-fix-dab-brush-after-live-uat-make-dab-br
verified: 2026-12-30T15:11:09Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-PLAN.md
  - .planning/quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/261230-llr-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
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
  - app/src/components/physic-paint/view/panelSplitShell.test.tsx
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts
  - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
covered_digest: "v5:sha256:7d43366095f4302bff36dbe061fdc226d921e5cbe3d78e65627523f77343907d"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Acceptance row 1 — Medium tool + a surface response: the Paint tab shows the 'Dab brush' group (switch + Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter); Solid color chosen, toggle ON"
    expected: "painting scatters count tips per dab in the normal palette colour — the artist's exact complaint fixed"
    why_human: "Live UAT acceptance row 1 — PENDING. Visible Paint-tab placement and live multi-tip scatter in the palette colour are not observable in unit tests."
  - test: "Acceptance row 2 — Watercolor tool + a watercolor response, toggle ON"
    expected: "painting scatters count tips per dab in the normal palette colour (the watercolor look)"
    why_human: "Live UAT acceptance row 2 — PENDING. Live rendered watercolor-arm look must be seen by the artist."
  - test: "Acceptance row 3 — Toggle OFF (Solid color)"
    expected: "the shipped single-tip brush — unchanged"
    why_human: "Live UAT acceptance row 3 — PENDING. Visual comparison against the shipped brush."
  - test: "Acceptance row 4 — Toggle ON on a key with no photo placement"
    expected: "works — no photo required"
    why_human: "Live UAT acceptance row 4 — PENDING. Live document state (no photo placement) with the toggle ON."
  - test: "Acceptance row 5 — Adjust each slider (Dabs 2..8; Spread; Size jitter; Rotation jitter; Opacity jitter)"
    expected: "the stroke changes accordingly"
    why_human: "Live UAT acceptance row 5 — PENDING. Per-slider visual effect on the stroke."
  - test: "Acceptance row 6 — The four colour modes stay Solid color / Auto color / Photo reveal / Photo spray; toggling the Dab brush does not change the colour mode and a colour-mode pick does not turn the toggle off; the toggle works with Solid color and Auto color"
    expected: "choose colour with Solid color then toggle Dab brush ON — the spec ask"
    why_human: "Live UAT acceptance row 6 — PENDING. Interactive independence across the visible UI surfaces."
  - test: "Acceptance row 7 — Bare R"
    expected: "cycles normal → Auto color → Photo reveal → Photo spray → normal (4 steps); the toggle is not touched"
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
  - test: "Acceptance row 11 — Toggle OFF afterwards, another stroke / tool"
    expected: "unchanged — every existing record and baseline byte-identical"
    why_human: "Live UAT acceptance row 11 — PENDING. Existing-record regression check in the live app."
  - test: "Acceptance row 12 — Pen 1B / Blend / Water / Lift"
    expected: "no Dab brush group, no dab record — out"
    why_human: "Live UAT acceptance row 12 — PENDING. Live tool/response exclusion check across the Paint tab."
---

# Phase 261230-llr: Dab brush as an independent Paint-tab toggle — Verification Report

**Phase Goal:** Fix dab brush after live UAT: make Dab brush an independent session-only toggle (Paint-tab Dab brush group — switch + five sliders), usable with Solid color / Auto color — restore the four colour modes (Solid color | Auto color | Photo reveal | Photo spray), the 4-step R cycle, the four sidebar Color sub-tabs, four menu accordions, the FG-thumb cue and the shortcuts-help copy; dab bag gate = toggle ON + isDabBrushResponseId + non-lift on the normal/auto colour modes; Photo spray / Photo reveal laws unchanged; tests + skill docs updated.
**Verified:** 2026-12-30T15:11:09Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | llr-01: four colour modes restored + independent dab toggle — `AquarelleColorMode` = 'photo' \| 'spray' \| 'auto' \| 'normal'; `aquarelleColorMode()` precedence reveal > spray > auto > normal; `cycleAquarelleColorMode` 4-step ring normal → Auto color → Photo reveal → Photo spray → normal; `AutoColorAccordionId` 4 ids; `aquarelleAccordionIdForColorMode` 4 mappings; `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` plain compare-then-write session-only toggle; no colour-mode setter clears it, it clears nothing, never persisted (persist keeps exactly five keys) | ✓ VERIFIED | `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: L163 union `'photo' \| 'spray' \| 'auto' \| 'normal'`; L165-169 precedence; L172 `AutoColorAccordionId` 4 ids; L179-190 4 mappings; L147-152 signal + compare-then-write setter; setters L75-88 / L104-109 / L123-134 and `deactivateAquarelleAutoColorForManualPick` L313-321 contain no dab write (comments only); L350-361 `persistAquarelleAutoColor` five keys; L204-220 4-step cycle. Pinned behaviorally by `aquarelleAutoColor.test.ts` (46 tests: 4-step ring with persist counts 1/2/3 and dab still ON after every step; toggle independence both ways; manual pick leaves dab ON; five-keys persist sibling with dab ON) — re-run by verifier, pass |
| 2 | llr-02: the Paint tab renders the 'Dab brush' group in `AquarelleGlobalsPanel.tsx` when `activeTool !== 'lift'` AND `isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool)`: wrapper `data-testid="aquarelle-param-group-dabBrush"`, `<RuleSectionHeader text="Dab brush" />`, one GlobalSwitch `aquarelle-dab-brush-toggle` label 'Dab brush' bound to the toggle, then FIVE GlobalSliders bound to the shared `aquarellePhotoTips` / `setAquarellePhotoTips` (Dabs PHOTO_TIPS_COUNT_MIN..MAX; Spread / Size jitter / Rotation jitter / Opacity jitter 0..100 → /100), disabled while OFF; NO photo requirement | ✓ VERIFIED | `AquarelleGlobalsPanel.tsx` L63 package import (`isDabBrushResponseId, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN`), L68/L70/L81/L89 imports, L197-201 render-body narrow reads + visibility predicate, L629-685 the group (rule header, switch testId L640, five sliders L644-683 with `disabled={!dabBrushOn}` and `/100` scaling). `grep aquarellePhotoTipsAvailable` on the panel → 0 hits (no photo requirement). Pinned by `AquarelleGlobalsPanel.test.ts` describe `quick 261230-llr — the Paint-tab Dab brush group` (L1799+, hidden default, render/disabled, switch flip + no prefs save, slider writes, visibility matrix) — 68 tests pass |
| 3 | llr-03: the three dab gates key on the toggle — snapshot `aquarelleRecordState.ts` dab branch = `aquarelleDabBrushEnabled.value && (colorMode === 'normal' \|\| colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)` under the unchanged outer not-lift guard; live `AquarelleCanvasLayer.tsx` `dabEnabledForSelection` same toggle condition with not-lift, photoTips binds when spray \|\| dab, `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged; press seam `PhysicsPaintStudio.tsx` dab branch = `aquarelleDabBrushEnabled.peek() && (mode === 'normal' \|\| mode === 'auto') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())` → `pushAquarellePhotoTipSource(() => null)`; spray branches byte-identical; `packages/efx-watercolor/src` untouched | ✓ VERIFIED | snapshot L2026-2042 (`aquarelleActiveTool.value !== 'lift' && ((colorMode === 'spray' && isSurfaceBristleResponseId(...) && aquarellePhotoTipsAvailable.value) \|\| (aquarelleDabBrushEnabled.value && (colorMode === 'normal' \|\| colorMode === 'auto') && isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)))`); layer L509-518 + L555 + L569; studio L3219-3235. Spray-related diff since jsj base `07394d1e1` is comments/imports only. `git diff --stat 07394d1e1..HEAD -- packages/` empty. Pinned by `aquarelleRecordState.photoTipsRecord.test.ts` toggle-gate matrix (L591-771: normal no-photo, auto, watercolor, follows setAquarellePhotoTips, OFF, reveal, spray both avail states, cross-family/pen/lift, payload, `() => null` sink twin) and `PhysicsPaintStudio.test.ts` L10956-10958 handler pins — all pass |
| 4 | llr-04: every fifth-mode UI surface reverted — menu 4 accordions (color, auto, reveal, spray) with no Paintbrush import; panels drop DabBrushPanel / autoColorDabDisabled / dab label / dab activation branch; `RightPanelColorModesTab` 4 sub-tabs `['color','auto','reveal','spray']`; right-panel glyph chain drops the dab branch + Paintbrush import; FG swatch drops the 'dab' colorSource / glyph / title; shortcuts help R = 'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'; mixed case only | ✓ VERIFIED | `PhysicsPaintAutoColorMenu.tsx` L40 lucide import `{ ChevronDown, Image, ImagePlus, SprayCan }`, accordions at L139/180/211/242 only; `PhysicsPaintAutoColorPanels.tsx` L52-60 four labels, L67-81 `activateAutoColorMode` ends at `spray`, no `autoColorDabDisabled`/`DabBrushPanel`; `RightPanelColorModesTab.tsx` L42 `COLOR_MODE_TAB_IDS = ['color', 'auto', 'reveal', 'spray']`, panel chain ends with PhotoSprayPanel; `PhysicsPaintRightPanel.tsx` L3 lucide import without Paintbrush, glyph chain L486-497 ends `SprayCan`; `ForegroundBackgroundSwatch.tsx` L3 lucide import without Paintbrush, L75 colorSource type has no 'dab'; `physicsPaintShortcutsHelp.ts` L61 R row 4-step. `grep -rn "'dab'" app/src` (non-test) → 0 hits. Pinned by Menu (37), ColorModesTab, RightPanel (46), RightSidebar (lucide pin L179), Swatch, shortcutsHelp (L114) tests — pass |
| 5 | llr-05: the 9 app test files jsj touched updated to the toggle model + `AquarelleGlobalsPanel.test.ts` gains the dab-group describe — every targeted vitest run green, `tsc --noEmit` clean | ✓ VERIFIED | Re-ran by verifier: 11 touched test files (the 9 + AquarelleGlobalsPanel + panelSplitShell deviation) → `Test Files 11 passed (11)`, `Tests 828 passed (828)`; `pnpm --dir app exec tsc --noEmit` exit 0. Test assertions inspected (not vacuous): 4-step ring with per-step dab-still-ON and persist counts; toggle independence its; five-keys persist sibling; snapshot toggle-gate matrix; handler source pins |
| 6 | llr-06: the four skill docs describe the independent-toggle model; `261230-llr-SUMMARY.md` written with llr-01..llr-06 evidence and the live-UAT rows verbatim PENDING; package build + check + vitest green; app tsc clean + full vitest green except the tolerated pre-existing failures; photo-tips probe runs and compares clean with every baseline unchanged | ✓ VERIFIED | Docs: `photo-tips.md` `## Dab brush — the independent Paint-tab toggle (quick 261230-llr)` + colour-modes section; `efx-paint-solid-bristle/SKILL.md` description includes `aquarelle-param-group-dabBrush` / `aquarelle-dab-brush-toggle` / `aquarelleDabBrushEnabled`; `efx-paint-auto-color/SKILL.md` 15 toggle hits; `efx-studio-paint/SKILL.md` 6 hits; remaining "fifth" strings are negative/historical mentions only. SUMMARY acceptance table rows 1–12 all PENDING. Re-ran by verifier: package `run check` exit 0, package `run build` exit 0, package vitest `80 passed (80)` / `2160 passed \| 8 skipped (2168)`; app tsc exit 0; full app vitest `3 failed \| 533 passed \| 2 skipped (538)` files / `10 failed \| 11629 passed` tests — failing files `PhysicsPaintReferenceGhost` (8), `projectIoFailureDialog` (1), `PhysicsPaintLoopClipRail` (1), all tolerated pre-existing (flaky physicPaintBridge passed this run); probe `RESULT: PASS — all 12 fields equal`; `git status --porcelain` clean except the untracked quick dir |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | 4-mode union, precedence, 4-step cycle, 4 accordion ids, independent toggle, 5-key persist | ✓ VERIFIED | L147-152 toggle; L163-169 mode; L172-190 accordion; L204-220 cycle; L350-361 persist 5 keys |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | Paint-tab Dab brush group | ✓ VERIFIED | L629-685: RuleSectionHeader + GlobalSwitch + 5 GlobalSliders, disabled while OFF, visibility L199-201; 710 lines total |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` | DabBrushPanel / autoColorDabDisabled / dab label removed | ✓ VERIFIED | 4 labels L52-60; activateAutoColorMode ends at spray L67-81; no dab symbols |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx` | 4 accordions, no Paintbrush | ✓ VERIFIED | lucide L40; accordions color/auto/reveal/spray only |
| `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` | 4 sub-tabs | ✓ VERIFIED | L42 `['color', 'auto', 'reveal', 'spray']` |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | glyph chain without Paintbrush dab branch | ✓ VERIFIED | L3 lucide import; L486-497 chain |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | no 'dab' colorSource/glyph/title | ✓ VERIFIED | L3 lucide import; L75 colorSource union |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | R = 4-step copy | ✓ VERIFIED | L61 `'Cycle colour mode: normal → Auto color → Photo reveal → Photo spray'` |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | toggle-keyed snapshot dab gate | ✓ VERIFIED | L2026-2042; spray clause unchanged |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | toggle-keyed live gate, `photoTips` on spray \|\| dab, spray-only marker | ✓ VERIFIED | L509-518, L555-563, L569 |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | toggle-keyed press seam → `() => null` | ✓ VERIFIED | L3219-3235; spray branch unchanged |
| 11 touched app test files (9 jsj + AquarelleGlobalsPanel + panelSplitShell) | updated to the toggle model | ✓ VERIFIED | 828 tests pass; panelSplitShell deviation commit `2ac450a75` narrows a stale `not.toContain('Spread')` to a `physics-spread` id absence pin |
| `.claude/skills/.../{photo-tips.md,efx-paint-solid-bristle/SKILL.md,efx-paint-auto-color/SKILL.md,efx-studio-paint/SKILL.md}` | independent-toggle docs | ✓ VERIFIED | commit `fff13bc6c` 4 files, 262+/222−; greps confirm model content, fifth-mode remnants are negative/historical |
| `.planning/quick/.../261230-llr-SUMMARY.md` | llr-01..llr-06 evidence + rows 1–12 PENDING | ✓ VERIFIED | Exists (44 KB); coverage block D1–D7; acceptance table all PENDING |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `AquarelleGlobalsPanel.tsx` | `aquarelleAutoColor.ts` | GlobalSwitch `aquarelle-dab-brush-toggle`, `checked={dabBrushOn}` from `aquarelleDabBrushEnabled.value`, `onChange setAquarelleDabBrushEnabled(next)` | WIRED | L638-643 + L197 + L89 import; panel tests flip the switch and assert `aquarelleDabBrushEnabled.value === true` |
| `AquarelleGlobalsPanel.tsx` | `aquarelleRecordState.ts` | five GlobalSliders reading `aquarellePhotoTips.value` → `setAquarellePhotoTips({...})`; visibility via `aquarelleBrushForActiveTool().brushId` + `isDabBrushResponseId` | WIRED | L644-683, L198-201, imports L68/L70/L81; panel tests assert slider writes (count 7, spread 0.25, sizeJitter 0.6, rotationJitter 0.3, opacityJitter 0.8) |
| `aquarelleRecordState.ts` | `aquarelleAutoColor.ts` | snapshot gate `aquarelleDabBrushEnabled.value && (colorMode === 'normal' \|\| colorMode === 'auto') && isDabBrushResponseId(...)` under the outer not-lift guard; spray branch byte-identical | WIRED | L2026-2042; `isDabBrushResponseId` package import L58; `aquarelleDabBrushEnabled` import L79; matrix tests pass |
| `AquarelleCanvasLayer.tsx` | `packages/efx-watercolor/src/playground/Engine.ts` | `applyLiveConfig`: `photoTips` when `sprayEnabledForSelection \|\| dabEnabledForSelection`; `engine.setPhotoSprayArmed(sprayEnabledForSelection)` unchanged; package side untouched | WIRED | L509-518, L555-563, L569, import L92/L30; `git diff 07394d1e1..HEAD -- packages/` empty; probe PASS |
| `PhysicsPaintStudio.tsx` | `AquarelleCanvasLayer.tsx` | `handleAquarellePhotoTipsPress` dab branch (toggle && normal\|auto && not lift && isDabBrushResponseId) → `pushAquarellePhotoTipSource(() => null)`; spray branch byte-identical | WIRED | L3219-3235; imports L121/L301/L408; `PhysicsPaintStudio.test.ts` L10956-10958 pins the toggle gate expressions |
| `aquarelleAutoColor.ts` | `PhysicsPaintStudio.tsx` | four-mode `aquarelleColorMode()` + 4-step `cycleAquarelleColorMode`; the independent `aquarelleDabBrushEnabled` toggle the three gates read | WIRED | L163-169, L204-220, L147-152; studio imports `aquarelleColorMode`, `aquarelleDabBrushEnabled`, `cycleAquarelleColorMode` (L121) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Dab brush group sliders (`AquarelleGlobalsPanel.tsx` L644-683) | `aquarellePhotoTips.value` five fields | Shared `aquarellePhotoTips` signal — the same state the snapshot gate (`aquarelleRecordState.ts` L2036-2041) and the layer bag (L555-562) read | Yes — signal read/write round-trip; panel tests assert both display defaults and writes | ✓ FLOWING |
| Dab brush switch (`AquarelleGlobalsPanel.tsx` L638-643) | `aquarelleDabBrushEnabled.value` | `aquarelleAutoColor.ts` signal read by the snapshot, live and press gates | Yes — toggle setter wired, independence tested both ways | ✓ FLOWING |
| Snapshot photoTips bag (`aquarelleRecordState.ts` L2026-2042) | `aquarelleDabBrushEnabled`, `aquarelleColorMode()`, `selection.brushId`, `aquarelleActiveTool` | Live session signals | Yes — behavioral gate-matrix tests (13 cases incl. payload + null-sink twin) | ✓ FLOWING |
| Live brush bag (`AquarelleCanvasLayer.tsx` L555-563) | `sprayEnabledForSelection \|\| dabEnabledForSelection` → `photoTips` | Same signals via `aquarelleBrushForActiveTool()` | Yes — pre-existing engine `setBrush` path; no direct app test pin (same as jsj; see anti-patterns, Info) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| ---------- | ------- | ------ | ------ |
| 11 touched app test files (9 jsj + AquarelleGlobalsPanel + panelSplitShell) | `pnpm --dir app exec vitest run <11 files>` | `Test Files 11 passed (11)`; `Tests 828 passed (828)` | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0, no output | ✓ PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Package build | `pnpm --dir packages/efx-watercolor run build` | exit 0; ESM 46ms + DTS 1545ms; `git status --porcelain packages/` still empty | ✓ PASS |
| Package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | `Test Files 80 passed (80)`; `Tests 2160 passed \| 8 skipped (2168)` | ✓ PASS |
| Full app vitest (run once) | `pnpm --dir app exec vitest run` | `Test Files 3 failed \| 533 passed \| 2 skipped (538)`; `Tests 10 failed \| 11629 passed \| 1 skipped \| 96 todo (11736)` — failing files: `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1) — all tolerated pre-existing; flaky `physicPaintBridge` passed this run | ✓ PASS (only tolerated pre-existing failures) |
| Package sources untouched since jsj base | `git diff --stat 07394d1e1..HEAD -- packages/` | empty | ✓ PASS |
| Probe baselines untouched | `git status --porcelain` | only `?? .planning/quick/261230-llr-.../` | ✓ PASS |
| Debt markers in changed files | `grep -nE "TBD\|FIXME\|XXX"` across `git diff --name-only 07394d1e1..HEAD` | 0 matches | ✓ PASS |
| No residual 'dab' colour mode | `grep -rn "'dab'\|\"dab\"\|=== 'dab'" app/src --include=*.ts --include=*.tsx` (excl. tests) | 0 matches | ✓ PASS |
| Scope guard | `git diff --stat 07394d1e1..HEAD` | 26 files, 831+/929− — no package.json, no payload/codec/Roto/AQTL, no package sources/baselines | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `photo-tips` scenario | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs photo-tips` | exit 0; renderer WebKit WebGL; paper `3b9d2354`, transparent `60c4867c`, white `f46dbb85`, pigment `35163704`; `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| llr-01 | PLAN `requirements` | four colour modes + independent session-only dab toggle + 5-key persist | ✓ SATISFIED | Truth 1; aquarelleAutoColor.ts + tests |
| llr-02 | PLAN `requirements` | Paint-tab Dab brush group (switch + five sliders, no photo requirement) | ✓ SATISFIED | Truth 2; AquarelleGlobalsPanel.tsx L629-685 + tests |
| llr-03 | PLAN `requirements` | toggle-keyed snapshot/live/press gates; spray byte-identical; package untouched | ✓ SATISFIED | Truth 3; three gate sites read; matrix + pin tests; probe PASS; packages diff empty |
| llr-04 | PLAN `requirements` | every fifth-mode UI surface reverted | ✓ SATISFIED | Truth 4; six UI files read; no `'dab'` remnants |
| llr-05 | PLAN `requirements` | 9 test files updated + panel describe; targeted green + tsc clean | ✓ SATISFIED | Truth 5; re-ran 828 tests + tsc |
| llr-06 | PLAN `requirements` | four skill docs + SUMMARY + full gates + probe | ✓ SATISFIED | Truth 6; docs grepped; SUMMARY rows PENDING; gates re-run |

No llr-IDs exist in the milestone REQUIREMENTS.md (quick task — requirement IDs declared in the PLAN only). No orphaned requirements found.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | 509-569 | Live gates (`sprayEnabledForSelection` / `dabEnabledForSelection` / `setPhotoSprayArmed`) have no direct app test pin (pre-existing gap carried from jsj) | ℹ️ Info | Gates source-verified; record gate and press seam pinned in app tests; live UAT rows 1–2 cover runtime |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts` | lucide mock | `Paintbrush: Icon` kept in the mock (deviation from plan step K) because `AquarelleToolRow` still imports `Paintbrush` for the Medium tool-row glyph | ℹ️ Info | Documented deviation; mock entry is inert for colour-mode glyphs; no functional effect |
| `app/src/components/physic-paint/view/panelSplitShell.test.tsx` | 114-127 | Stale `not.toContain('Spread')` negative scan replaced with a `physics-spread` id absence pin | ℹ️ Info | Legitimate auto-fix (commit `2ac450a75`); the new group's "Spread" slider is a shared photo-tips row; the old Brush bag's slider id stays excluded |
| SUMMARY | TDD section | Missing RED commits for the two `tdd="true"` tasks (documented in SUMMARY) | ℹ️ Info | Process note only — tests and implementation landed together; plan is `type: execute`; all added tests pass |

No blockers, no `TBD`/`FIXME`/`XXX` debt markers in any changed file.

### Human Verification Required

The task's acceptance table is live UAT (artist). Rows 1–12 remain PENDING — all automated gates pass.

#### 1. Medium tool + surface response, Solid color + toggle ON (row 1) — PENDING

**Test:** Medium tool + a surface response: the Paint tab shows the "Dab brush" group (switch + Dabs / Spread / Size jitter / Rotation jitter / Opacity jitter); Solid color chosen, toggle ON.
**Expected:** painting scatters `count` tips per dab in the normal palette colour — the artist's exact complaint fixed.
**Why human:** Visible Paint-tab placement and live multi-tip scatter in the palette colour are not observable in unit tests.

#### 2. Watercolor tool + watercolor response, toggle ON (row 2) — PENDING

**Test:** Watercolor tool + a watercolor response, toggle ON.
**Expected:** painting scatters `count` tips per dab in the normal palette colour (the watercolor look).
**Why human:** Live rendered watercolor-arm look must be seen by the artist.

#### 3. Toggle OFF (row 3) — PENDING

**Test:** Toggle OFF (Solid color).
**Expected:** the shipped single-tip brush — unchanged.
**Why human:** Visual comparison against the shipped brush.

#### 4. No photo placement (row 4) — PENDING

**Test:** Toggle ON on a key with no photo placement.
**Expected:** works — no photo required.
**Why human:** Live document state (no photo placement) with the toggle ON.

#### 5. Sliders (row 5) — PENDING

**Test:** Adjust each slider (Dabs 2..8; Spread; Size jitter; Rotation jitter; Opacity jitter).
**Expected:** the stroke changes accordingly.
**Why human:** Per-slider visual effect on the stroke.

#### 6. Four colour modes stay; toggle independent (row 6) — PENDING

**Test:** The four colour modes stay Solid color / Auto color / Photo reveal / Photo spray; toggling the Dab brush does not change the colour mode and a colour-mode pick does not turn the toggle off; the toggle works with Solid color and Auto color.
**Expected:** choose colour with Solid color then toggle Dab brush ON — the spec ask.
**Why human:** Interactive independence across the visible UI surfaces.

#### 7. Bare R cycle (row 7) — PENDING

**Test:** Bare R.
**Expected:** cycles normal → Auto color → Photo reveal → Photo spray → normal (4 steps); the toggle is not touched.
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

**Test:** Toggle OFF afterwards, another stroke / tool.
**Expected:** unchanged — every existing record and baseline byte-identical.
**Why human:** Existing-record regression check in the live app.

#### 12. Tool/response exclusion (row 12) — PENDING

**Test:** Pen 1B / Blend / Water / Lift.
**Expected:** no Dab brush group, no dab record — out.
**Why human:** Live tool/response exclusion check across the Paint tab.

### Gaps Summary

No gaps. All 6 must-have truths (llr-01..llr-06) are VERIFIED against the codebase, all six key links are WIRED, all artifacts exist and are substantive, and every gate claim in the SUMMARY was re-run by the verifier and reconciled: 11 touched app test files 828 passed; app `tsc --noEmit` exit 0; package check/build exit 0; package vitest 80 files / 2160 passed | 8 skipped; full app vitest 10 failed / 11629 passed — the 10 failures only in the three tolerated pre-existing files (PhysicsPaintReferenceGhost x8, projectIoFailureDialog, PhysicsPaintLoopClipRail; flaky physicPaintBridge passed); photo-tips probe `RESULT: PASS — all 12 fields equal`; probe baselines and `packages/efx-watercolor/src` untouched (`git diff 07394d1e1..HEAD -- packages/` empty). The 12 live-UAT acceptance rows remain PENDING — the phase awaits the artist's live UAT, hence status `human_needed`.

---

_Verified: 2026-12-30T15:11:09Z_
_Verifier: Claude (gsd-verifier)_
