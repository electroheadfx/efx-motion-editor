---
phase: 261230-7c0-auto-color-dropdown-follow-up-261229-srh
verified: 2026-12-30T05:30:14Z
status: human_needed
score: 6/6 must-haves verified
covered_files: [
  ".claude/skills/efx-paint-auto-color/SKILL.md",
  ".claude/skills/efx-paint-photo-placement/SKILL.md",
  ".claude/skills/efx-paint-solid-bristle/SKILL.md",
  ".claude/skills/efx-paint-solid-bristle/references/photo-tips.md",
  ".claude/skills/efx-studio-paint/SKILL.md",
  ".planning/quick/261230-7c0-auto-color-dropdown-follow-up-261229-srh/261230-7c0-PLAN.md",
  ".planning/quick/261230-7c0-auto-color-dropdown-follow-up-261229-srh/261230-7c0-SUMMARY.md",
  "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
  "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
  "app/src/components/physic-paint/physicsPaintStudio.css",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx",
  "app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts",
  "app/src/components/physic-paint/view/RightPanelColorModesTab.tsx",
  "app/src/components/physic-paint/view/aquarelleAutoColor.ts",
  "app/src/components/physic-paint/view/aquarelleColorPicker.test.ts",
  "app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts",
  "app/src/components/sidebar/ForegroundBackgroundSwatch.tsx",
  "app/src/components/sidebar/MiniColorPickerPopover.tsx"
]
covered_digest: "v5:sha256:ff52edf43b93ec47f56d4f623905376362d65c5ab8822d39933e61c1f1a9d048"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open the Auto-color menu from the FG colour thumb"
    expected: "Exactly one card background (the accordions card), no second wrapper surface"
    why_human: "Visual surface appearance is live-UAT territory; the CSS pin proves the rule has no own background but only the artist can confirm the rendered popup shows one surface"
  - test: "Click the FG thumb again (open, then closed)"
    expected: "The menu closes; clicking it while closed re-opens it"
    why_human: "Live click feel in the tools rail against the real window; unit tests simulate the handler only"
  - test: "Click the BG thumb"
    expected: "The BG mini colour picker still opens (unchanged)"
    why_human: "Live popover placement/behaviour against the real rail"
  - test: "Look at the canvas right toolbar"
    expected: "No longer shows the Auto-color palette icon"
    why_human: "Visual absence in the live Studio"
  - test: "Look at the right-sidebar Color tab"
    expected: "Shows the icon-only sub-tab row (Color / Auto color / Photo reveal / Photo spray) instead of the plain picker"
    why_human: "Visual appearance / layout of the sidebar sub-tab row"
  - test: "Click each sub-tab in the right-sidebar Color tab"
    expected: "Activates its mode like the accordion summary; the top-pane tab label follows (Color / Auto color / Photo reveal / Photo spray)"
    why_human: "Live end-to-end click + label change in the running app"
  - test: "Inspect the Photo spray sub-tab with the spray gate off (no photo tips / Lift tool)"
    expected: "The Photo spray sub-tab is disabled, like the accordion summary"
    why_human: "Live state of the spray gate in the real document"
---

# Quick Task 261230-7c0: Auto-color dropdown follow-up — Verification Report

**Phase Goal:** Auto-color dropdown follow-up (261229-srh follow-up): one background, FG-thumb trigger, right-sidebar Color-tab subtab variant
**Verified:** 2026-12-30T05:30:14Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | 7c0-01: One background — wrapper positioning/width only (`left: calc(100% + 10px)`, width 288px, z-index 80), accordions card (#1a222c) the single surface, four accordions unchanged | ✓ VERIFIED | `physicsPaintStudio.css:1644-1651` — `.physics-paint-auto-color-menu` has `position: absolute; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); z-index: 80; width: 288px;` and no `background:`/`border:`/`border-radius:`/`padding:`/`box-shadow:`/`right:`. Card at `:2194-2201` keeps `background: #1a222c`. CSS diff deletes `.physics-paint-auto-color-anchor`, the `.physics-paint-auto-color-button` cue rules (.is-on/.is-photo-reveal/.is-photo-spray + hovers) and `.physics-paint-canvas-action-stack:has(.physics-paint-auto-color-menu)`; accordion block untouched. Menu renders the four `data-accordion="color|auto|reveal|spray"` roots with `aria-expanded`/`data-open` (`PhysicsPaintAutoColorMenu.tsx:130-268`). |
| 2   | 7c0-02: Action stack no longer seats the Auto-color button; tools-rail FG thumb toggles the four-accordion menu (`data-auto-color-trigger`, `aria-haspopup=menu`, `aria-expanded`); BG thumb keeps MiniColorPickerPopover; FG thumb and menu keep disabled gating (rail disabled OR operationInFlight latch by identity) | ✓ VERIFIED | `PhysicsPaintCanvasActionStack.tsx:91-124` — 5 children (Rebake, history group, reference, sound, `TopBarDryButton` last = children[4]); zero `PhysicsPaintAutoColorButton`/`auto-color`/`photoSourceAvailable`/`photoRevealFollowOpacity`/`onManualColorChange` in the file. `ForegroundBackgroundSwatch.tsx:142-181` — FG button `data-auto-color-trigger="true"`, `aria-haspopup="menu"`, `aria-expanded={menuOpen}`, `disabled={disabled}`, onClick `setAquarelleAutoColorMenuOpen(!menuOpen)`; BG square opens `MiniColorPickerPopover` (target 'bg'; `handlePickerColor` writes only `paintStore.setBackground`, lines 90-94, 183-191); host mounts `<PhysicsPaintAutoColorMenu disabled photoSourceAvailable photoRevealFollowOpacity onManualColorChange />` (193-198). Menu: hooks before `if (!open) return null;` (81-116); capture pointerdown exempts `target.closest('[data-auto-color-trigger]')`, Escape closes with preventDefault/stopPropagation, deps `[open]` (93-114). Gating: `PhysicsPaintToolRail.tsx:145` `const swatchDisabled = railDisabled || operationInFlight?.value === true;` passed as `disabled={swatchDisabled}` (270-274); `operationInFlight` rides the toolRail bundle by identity (`PhysicsPaintStudio.tsx:8224, 8232`). Tests: ForegroundBackgroundSwatch.test.ts (12 tests incl. toggle/no-picker/gating/BG pick), PhysicsPaintToolRail.test.ts, PhysicsPaintCanvasActionStack.test.ts (15), PhysicsPaintAutoColorMenu.test.ts (37) — all pass. |
| 3   | 7c0-03: Auto color / Photo reveal / Photo spray panel contents live in one shared module rendered by both the menu and the sidebar sub-tab variant — no duplicated controls | ✓ VERIFIED | `PhysicsPaintAutoColorPanels.tsx` (307 lines) exports `AUTO_COLOR_SUB_TAB_LABELS`, `activateAutoColorMode`, `autoColorSprayDisabled`, `AutoColorPanel`, `PhotoRevealPanel`, `PhotoSprayPanel`. Menu imports/renders the three panels (`PhysicsPaintAutoColorMenu.tsx:51-57, 197-200, 228-231, 259-262`); `RightPanelColorModesTab.tsx:21-28, 126-141` renders the same three by identity. Grep for the control aria-labels (`Auto-color sample size`, `Auto-color sample source`, `Auto-color re-sample distance`, `Photo spray dabs/spread`, `Photo reveal opacity override`) matches only `PhysicsPaintAutoColorPanels.tsx` in app/src (non-test). `autoColorSprayDisabled` is the single spray gate used by both the menu spray summary (`Menu:245`) and the sidebar spray tab (`RightPanelColorModesTab:90`). |
| 4   | 7c0-04: Studio passes `photoSourceAvailable` / `photoRevealFollowOpacity` / `onManualColorChange` (renamed from `onActiveColorChanged`) + `operationInFlight` by identity into the tools-rail bundle; no longer passes the three props to `PhysicsPaintCanvasActionStack` or `PhysicsPaintStudioView` | ✓ VERIFIED | `PhysicsPaintStudio.tsx:8200` (`autoColorPhotoAvailable`) and `:8205-8212` (`photoRevealFollowOpacity`) hoisted before the toolRail memo `:8224`; deps array adds `autoColorPhotoAvailable, photoRevealFollowOpacity, operationInFlight`; bundle carries `onManualColorChange: handleManualColorChanged,` (8229), `photoSourceAvailable: autoColorPhotoAvailable,` (8230), `photoRevealFollowOpacity,` (8231), `operationInFlight,` (8232). `onActiveColorChanged: handleManualColorChanged,` count in Studio = 0. ViewModel literal no longer carries the three properties (diff removes them at ~14174-14192). `PhysicsPaintStudioView.tsx` grep for the three props = zero (interface + destructure removed, ActionStack mount args removed — diff lines 555-700). ActionStack props interface drops the three. RightPanel memo deps add both primitives (8500) and return object adds `photoSourceAvailable`/`photoRevealFollowOpacity` (8593-8594). tsc exit 0; Studio test 541 passed (incl. count-0 negative pin). |
| 5   | 7c0-05: Right-sidebar Color tab renders an icon-only sub-tab row (Color / Auto color / Photo reveal / Photo spray) replacing the plain picker; active follows the mode, click activates via `activateAutoColorMode`; top-pane tab label follows the active sub-tab | ✓ VERIFIED | `RightPanelColorModesTab.tsx:76-112` — `role="tablist" aria-label="Color modes"` class `physics-paint-color-mode-tabs`, four `role="tab"` buttons in fixed order color/auto/reveal/spray (`data-color-mode`, class + `active`, `aria-selected`, aria-label/title from `AUTO_COLOR_SUB_TAB_LABELS`, glyphs: foreground colour dot / `Image` 14 #f59e0b / `ImagePlus` 14 #38bdf8 / `SprayCan` 14 #a78bfa, `disabled={id === 'spray' ? autoColorSprayDisabled(disabled) : disabled}`, onClick no-op if active else `activateAutoColorMode(id)`). Active = `aquarelleAccordionIdForColorMode(aquarelleColorMode())` after the three `void …value` reads (68-72); `role="tabpanel"` renders only the active panel — color → `RightPanelColorTab`, else the shared panels (113-142). `PhysicsPaintRightPanel.tsx:282-283` `colorModeTabLabel` from the same helper; label `{tab === 'color' ? colorModeTabLabel : TOP_PANE_TAB_LABELS[tab]}` (484); color branch renders `RightPanelColorModesTab` inside the existing `physics-paint-single-tab-panel` wrapper (530-537) with no new role added. `PhysicsPaintDetachedTabModal.tsx:52, 338-345` color branch renders the variant forwarding `photoSourceAvailable`/`photoRevealFollowOpacity`. CSS sub-tab rules at `physicsPaintStudio.css:2365-2418`. Tests: RightPanelColorModesTab.test.ts (9 tests — activation/persist counts, active click no-op, spray gate, panel forwarding), PhysicsPaintRightPanel.test.ts (46, dynamic label), PhysicsPaintPalette.test.ts (13), module-gate + RightSidebar suites pass unchanged. |
| 6   | 7c0-06: Pinned tests updated, tsc clean, vitest green except the two tolerated pre-existing files, five skill docs describe the new seat + sidebar variant | ✓ VERIFIED | `pnpm --dir app exec tsc --noEmit` exit 0. Targeted run of the 12 touched test files: 12 passed / 791 tests (250 + 541 Studio). Full suite (`pnpm --dir app exec vitest run`, run once): Test Files 3 failed \| 533 passed \| 2 skipped (538); Tests 10 failed \| 11588 passed — the 3 failing files are the two tolerated pre-existing ones (`PhysicsPaintReferenceGhost.test.ts` 8, `projectIoFailureDialog.test.ts` 1) plus the documented pre-existing load-sensitive timeout flake in untouched `src/lib/physicPaintBridge.test.ts` (1 test, timed out at 20000ms; verified passing in isolation via `-t "answers with the same operationId"` → 1 passed). Skills: zero `PhysicsPaintAutoColorButton`/`is-photo-spray`/`is-photo-reveal` matches in `.claude/skills`; the five docs describe the FG-thumb trigger, one-background menu and the `RightPanelColorModesTab` variant. `261230-7c0-SUMMARY.md` exists with per-requirement coverage and 7 artist UAT rows PENDING. No changes to `app/src/lib`, package.json, lockfiles or Cargo.toml; `persistAquarelleAutoColor` still writes the same five keys (`aquarelleAutoColor.ts:316-327`, unchanged in the diff — comment-only change to the file). |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.tsx` | Menu-only four-accordion wrapper (renamed from PhysicsPaintAutoColorButton) | ✓ VERIFIED | 270 lines; returns null when closed (hooks first); root `role="menu" aria-label="Auto-color options"`; no trigger button, no `Palette`, no anchor, no `role="tablist"`; imports/renders the shared panels; open-state capture pointerdown/Escape effect deps `[open]` |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx` | Shared panels + helpers | ✓ VERIFIED | 307 lines; exports `AUTO_COLOR_SUB_TAB_LABELS` (Object.freeze), `activateAutoColorMode`, `autoColorSprayDisabled`, `AutoColorPanel`, `PhotoRevealPanel`, `PhotoSprayPanel`; hook-free signal reads |
| `app/src/components/physic-paint/view/RightPanelColorModesTab.tsx` | Sidebar sub-tab variant | ✓ VERIFIED | 145 lines; tablist + 4 tabs + tabpanel; reuses shared panels + `activateAutoColorMode` + `autoColorSprayDisabled`; `RightPanelColorTab` for the color sub-tab |
| `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts` | New behaviour pins | ✓ VERIFIED | 472 lines; 9 tests covering tablist order, active-follow, activation law (persist counts), active-click no-op, spray gate + disabled, panel prop forwarding |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | FG thumb trigger + menu mount | ✓ VERIFIED | `data-auto-color-trigger`, `aria-haspopup="menu"`, `aria-expanded`, `disabled`; toggles `aquarelleAutoColorMenuOpen`; BG-only mini picker; mounts the menu |
| `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` | Dynamic top-pane label + variant mount | ✓ VERIFIED | `colorModeTabLabel`; label ternary; color branch renders `RightPanelColorModesTab` |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Positioning-only menu rule + sub-tab rules | ✓ VERIFIED | Menu rule 1644-1651; card 2194-2201 untouched; sub-tab rules 2365-2418; stale rules deleted |
| `.planning/quick/261230-7c0-auto-color-dropdown-follow-up-261229-srh/261230-7c0-SUMMARY.md` | SUMMARY with evidence + PENDING UAT | ✓ VERIFIED | Present; 6 requirement coverage entries; 7 artist live-UAT rows PENDING |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | Deleted (renamed) | ✓ VERIFIED | File absent; zero non-comment references remain (only negative test pins and the rename header comment) |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `ForegroundBackgroundSwatch.tsx` | `PhysicsPaintAutoColorMenu.tsx` | renders the menu inside the 34 px host; FG button toggles `setAquarelleAutoColorMenuOpen(!menuOpen)` with `data-auto-color-trigger` + `aria-expanded` | WIRED | `ForegroundBackgroundSwatch.tsx:14, 142-181, 193-198` |
| `PhysicsPaintAutoColorMenu.tsx` | `PhysicsPaintAutoColorPanels.tsx` | renders `AutoColorPanel` / `PhotoRevealPanel` / `PhotoSprayPanel`, calls `activateAutoColorMode` / `autoColorSprayDisabled` | WIRED | `PhysicsPaintAutoColorMenu.tsx:51-57, 127, 197-200, 228-231, 245, 259-262` |
| `RightPanelColorModesTab.tsx` | `PhysicsPaintAutoColorPanels.tsx` | reuses shared panels + `activateAutoColorMode` + `autoColorSprayDisabled` | WIRED | `RightPanelColorModesTab.tsx:21-28, 90, 93, 126-141` |
| `RightPanelColorModesTab.tsx` | `RightPanelColorTab.tsx` | renders `RightPanelColorTab` as the color sub-tab panel | WIRED | `RightPanelColorModesTab.tsx:20, 118-125` |
| `PhysicsPaintStudio.tsx` | `PhysicsPaintToolRail.tsx` | toolRail bundle: `photoSourceAvailable: autoColorPhotoAvailable`, `photoRevealFollowOpacity`, `onManualColorChange: handleManualColorChanged`, `operationInFlight` (by identity); rail leaf computes `swatchDisabled = railDisabled \|\| operationInFlight?.value === true` | WIRED | `PhysicsPaintStudio.tsx:8224-8232`; `PhysicsPaintToolRail.tsx:145, 270-274, 356-359` |
| `PhysicsPaintRightPanel.tsx` | `RightPanelColorModesTab.tsx` | color branch renders the variant; label = `AUTO_COLOR_SUB_TAB_LABELS[aquarelleAccordionIdForColorMode(aquarelleColorMode())]` | WIRED | `PhysicsPaintRightPanel.tsx:282-283, 484, 530-537` |
| `ForegroundBackgroundSwatch.tsx` | `physicsPaintStudio.css` | `.physics-paint-auto-color-menu` absolute, `left: calc(100% + 10px)`, 288 px, z-index 80, no own background (host has `relative` Tailwind utility) | WIRED | `physicsPaintStudio.css:1644-1651`; host `class="relative shrink-0"` (Tailwind v4) |

### Data-Flow Trace (Level 4)

These are event-driven control components reading signals directly in their render bodies (no fetch/store indirection to trace). Spot checks:

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `RightPanelColorModesTab.tsx` | `active`, `foreground` | `aquarelleColorMode()` / signal reads (`aquarelleAutoColorEnabled` etc.) + `paintStore.foregroundColor` | Yes — live signals, subscribed render body | ✓ FLOWING |
| `PhysicsPaintAutoColorPanels.tsx` | `gridPx` / `source` / `resamplePx` / `photoRevealOpacity` / `photoTips` | `aquarelleAutoColor*` + `aquarellePhotoRevealOpacity` + `aquarellePhotoTips` signals | Yes — live signal reads, setters persist via `persistAquarelleAutoColor()` | ✓ FLOWING |
| `PhysicsPaintAutoColorMenu.tsx` | `open`, `collapsed`, `foreground` | `aquarelleAutoColorMenuOpen`, `aquarelleAutoColorAccordionCollapsed`, `paintStore.foregroundColor` | Yes — live signals | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| TypeScript | `pnpm --dir app exec tsc --noEmit` | exit 0, no output | ✓ PASS |
| Targeted tests (12 touched files incl. Studio) | `pnpm --dir app exec vitest run <11 files>` + Studio file | 11 files/250 tests + Studio 541 tests — all passed | ✓ PASS |
| Full app suite (run once) | `pnpm --dir app exec vitest run` | 3 failed files: PhysicsPaintReferenceGhost.test.ts (8, tolerated), projectIoFailureDialog.test.ts (1, tolerated), physicPaintBridge.test.ts (1, known load-sensitive 20s timeout flake in an untouched file) | ✓ PASS within allow-list |
| Flaky bridge test in isolation | `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts -t "answers with the same operationId"` | 1 passed (222 skipped) | ✓ PASS |
| Stale skill refs | `grep -rn "PhysicsPaintAutoColorButton\|is-photo-spray\|is-photo-reveal" .claude/skills/` | zero matches | ✓ PASS |
| Stale app/src refs | `grep -rn "PhysicsPaintAutoColorButton\|physics-paint-auto-color-anchor\|onActiveColorChanged" app/src` | only negative test pins + one rename header comment | ✓ PASS |
| Old `:has()` z-index rule | `grep -rn "physics-paint-canvas-action-stack:has" app/src` | zero matches | ✓ PASS |

### Probe Execution

N/A — no probes declared or implied by this quick task.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 7c0-01 | Task 1 (G) | One background in the Auto-color dropdown | ✓ SATISFIED | CSS rule positioning/width only; card single surface; stale rules deleted; menu CSS pin test passes |
| 7c0-02 | Task 1 (A–D, H) | Trigger moves to the FG colour thumb; action stack seat removed; gating parity | ✓ SATISFIED | Swatch trigger + menu mount; ActionStack 5 children; rail `swatchDisabled`; 4 test files pass |
| 7c0-03 | Task 1 (A, B) | Shared panels module reused by both seats | ✓ SATISFIED | `PhysicsPaintAutoColorPanels.tsx` imported by menu + sidebar variant; control aria-labels exist only there |
| 7c0-04 | Task 1 (E, F) | Studio → toolRail threading; View/ActionStack drop the three props | ✓ SATISFIED | Hoisted consts, memo deps + bundle pins; StudioView/ActionStack greps zero; Studio test passes |
| 7c0-05 | Task 2 (A–E) | Right-sidebar Color-tab sub-tab variant + dynamic top-pane label | ✓ SATISFIED | `RightPanelColorModesTab.tsx` + RightPanel/DetachedModal wiring; 9 + 46 tests pass; module-gate/RightSidebar suites unchanged |
| 7c0-06 | Task 1 (H) + Task 2 (E) + Task 3 | Pinned tests updated, tsc clean, vitest green (allow-list), 5 skill docs, SUMMARY | ✓ SATISFIED | Gates run above; docs grep zero stale; SUMMARY present with PENDING UAT rows |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — no TBD/FIXME/XXX in phase-modified source files; no console.log/warn/debug in new components; no `useState` in the new/rewritten code; no skipped/disabled tests in the touched test files | — | — |

No orphaned/dead code found: `PhysicsPaintAutoColorButton.tsx` is fully removed, and there remain no non-comment imports of it.

### Human Verification Required

This is a UI presentation/seat task — the artist's live UAT is explicitly pending (SUMMARY: 7 rows PENDING). All automated evidence is green.

#### 1. One background in the open Auto-color menu

**Test:** Open the Auto-color menu from the FG colour thumb in the tools rail.
**Expected:** Exactly one card background (the accordions card #1a222c), no second wrapper surface.
**Why human:** Visual surface appearance; CSS pins prove the rule has no own background but the rendered popup needs the artist's eye.

#### 2. FG thumb toggles the menu

**Test:** Click the FG thumb again (with the menu open), then click it while closed.
**Expected:** The menu closes; clicking it again re-opens it.
**Why human:** Live click behaviour against the real rail (unit tests simulate the handler only).

#### 3. BG thumb keeps its mini picker

**Test:** Click the BG thumb.
**Expected:** The BG mini colour picker still opens (unchanged).
**Why human:** Live popover placement/behaviour.

#### 4. Canvas right toolbar without the palette icon

**Test:** Look at the canvas right action stack.
**Expected:** No Auto-color palette icon; the stack has Re-render, Undo/Redo, Photo reference, Document sound, Flash-dry.
**Why human:** Visual absence in the live Studio.

#### 5. Sidebar Color tab sub-tab row

**Test:** Open the right-sidebar Color tab.
**Expected:** The icon-only sub-tab row (Color / Auto color / Photo reveal / Photo spray) replaces the plain picker.
**Why human:** Visual layout/appearance of the new sub-tab row.

#### 6. Sub-tab click activates the mode; top-pane label follows

**Test:** Click each sub-tab.
**Expected:** The mode activates like the accordion summary; the top-pane tab label follows (Color / Auto color / Photo reveal / Photo spray).
**Why human:** Live end-to-end click + label update in the running app.

#### 7. Photo spray sub-tab disabled when gated

**Test:** With the spray gate off (no photo tips / Lift tool), inspect the Photo spray sub-tab.
**Expected:** Disabled, like the accordion summary.
**Why human:** Live state of the spray gate in a real document.

### Gaps Summary

No gaps found. All six must-have truths are verified at the code and test level (6/6), all artifacts are substantive and wired, all seven key links are WIRED, the gates pass within the documented allow-list (two tolerated pre-existing files + one pre-existing load-sensitive timeout flake in an untouched file that passes in isolation), and no anti-patterns were found. The status is `human_needed` because this is a UI presentation change whose acceptance is the artist's live UAT — the seven rows above remain PENDING until that check.

---

_Verified: 2026-12-30T05:30:14Z_
_Verifier: Claude (gsd-verifier)_
