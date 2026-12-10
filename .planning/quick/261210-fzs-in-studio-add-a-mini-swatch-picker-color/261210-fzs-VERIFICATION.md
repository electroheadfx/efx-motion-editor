---
phase: 261210-fzs
verified: 2026-12-10T10:45:52Z
status: human_needed
score: 4/7 must-haves verified
covered_files: [".planning/quick/261210-fzs-in-studio-add-a-mini-swatch-picker-color/261210-fzs-PLAN.md", ".planning/quick/261210-fzs-in-studio-add-a-mini-swatch-picker-color/261210-fzs-SUMMARY.md", "app/src/components/physic-paint/physicsPaintStudio.css", "app/src/components/sidebar/ForegroundBackgroundSwatch.tsx", "app/src/components/sidebar/MiniColorPickerPopover.tsx", "app/src/stores/paintStore.fgBg.test.ts", "app/src/stores/paintStore.ts"]
covered_digest: "v4:sha256:6d43106fa8bc89770c08fa244ddb1d6de2a2fc1c38d5ed520582c4f443d3c0db"
behavior_unverified: 3
overrides_applied: 0
behavior_unverified_items:
  - truth: "Clicking the FG or BG square opens the separate mini callout anchored right of the swatch with a pointing arrow"
    test: "In the Studio, click the FG square, then close, then click the BG square"
    expected: "One bordered callout opens just right of the swatch each time; the arrow (rotated-square ::before) points back at the squares; BG click opens targeting the background color, not a promote"
    why_human: "Click-to-open is a state transition no test exercises (UI/CSS contract tests are forbidden by project rule); arrow geometry and anchoring are visual properties"
  - truth: "Box release selects and auto-closes the callout; hue drag/release never closes it"
    test: "Drag on the HSV box and release; then reopen, drag and release on the hue strip"
    expected: "Box release applies the picked color and closes the callout; hue release updates the color and the callout STAYS open"
    why_human: "Pointer-capture gesture semantics are runtime behavior with no automated coverage (live-UAT territory per plan and project rule)"
  - truth: "Outside click, corner X, and target-switch-while-open behave per spec and every close path keeps the applied color"
    test: "Open the FG callout: (1) click elsewhere, (2) reopen and click the X, (3) reopen and click the BG square while open; then inspect both squares and the brush color"
    expected: "Each path closes or target-switches as specified; the picked color is kept on every close; switching to BG re-seeds the picker with the background color; BG picks change ONLY the background square (brush color and foreground untouched); X-swap / D-reset shortcuts still work"
    why_human: "Runtime interaction paths (outside pointerdown listener, keyed remount re-seed, cross-seam brush-color behavior) are not exercised by any test; visual confirmation is user-side UAT"
human_verification:
  - test: "Click the FG square, then the BG square"
    expected: "One bordered callout opens just right of the swatch for each; the arrow shape points back at the two squares; BG opens targeting the background color (no promote behavior)"
    why_human: "Arrow geometry, anchoring, and click-to-open are visual/runtime; cannot be proven statically and UI contract tests are forbidden"
  - test: "Drag on the HSV box, release; then drag and release on the hue strip"
    expected: "Box: color applies live, release selects it and auto-closes. Hue: color applies live, release NEVER closes"
    why_human: "Pointer gesture semantics are runtime behavior (live UAT)"
  - test: "FG pick then BG pick; check the brush color and the two squares"
    expected: "FG pick moves the brush color and the front square; BG pick changes ONLY the back square — brush color, settings.color, and the foreground square never move"
    why_human: "Cross-seam brush-color follow is user-visible runtime behavior"
  - test: "Open on FG, click outside; reopen, click the corner X; reopen, click the BG square while open"
    expected: "Outside click closes and keeps the color; X closes and keeps the color; clicking the other square switches the target in place and re-seeds with that square's current color"
    why_human: "Outside-listener dismissal, X close, and keyed-remount re-seed are runtime interaction paths with no automated coverage"
  - test: "Press X and D while in the Studio (keyboard)"
    expected: "X still swaps foreground/background and D still resets to black/white; both typecheck-verified calls remain wired"
    why_human: "Shortcut end-to-end behavior is user-side UAT"
  - test: "Visually confirm the mini picker scope"
    expected: "HSV canvas box + hue strip + corner close X only — no hex input, no palette grid, no recent/favorite state"
    why_human: "Absence of extra UI is statically verified in code, but final visual confirmation is user-side UAT"

---

# Phase 261210-fzs: Studio mini swatch color picker Verification Report

**Phase Goal:** In studio, add a mini swatch/picker color modal which opens when clicking the Foreground or Background color in the left sidebar tools. The modal is anchored near the FG/BG swatch with a UI border/shape pointing at it. Press-drag applies color live; releasing on the box selects the color and auto-closes the modal. Changing color on the hue zone does not close the modal. Clicking outside the modal closes it, and the modal has a close button at the corner.
**Verified:** 2026-12-10T10:45:52Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | Clicking FG or BG square opens ONE callout right of the swatch with a pointing arrow; BG targets background; promote removed with zero refs [HEAD=5 EXPECT=0] | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Structure fully verified: FG `onClick` sets `pickerTarget='fg'`, BG sets `'bg'` (ForegroundBackgroundSwatch.tsx:71-73, 88-90); one conditional render with `key={pickerTarget.value}` (93-101); CSS anchors right `left: calc(100% + 12px)` + rotated `::before` arrow (physicsPaintStudio.css:1780-1805); removal gate re-run → 0 references; typecheck proves no dangling caller. Click-to-open runtime + arrow visual route to human verification |
| 2   | Mini Callout: 160x110 HSV box with s/v cursor + hue strip with hue cursor, shipped Color-tab drawing law and cursor classes; NO hex/palette/recent state, nothing persisted | ✓ VERIFIED | MiniColorPickerPopover.tsx: canvas `width={160} height={110}` (129-133); hue/white/black gradient effect identical to RightPanelColorTab.tsx:83-93; reuses `.physics-paint-color-cursor` / `.physics-paint-hue-strip` / `.physics-paint-hue-cursor` (shipped at physicsPaintStudio.css:1746-1774); no input/palette/persistence anywhere in the component (173 lines read in full) |
| 3   | Press-drag applies LIVE: FG writes `setForeground` + `onActiveColorChanged`; BG writes ONLY idempotent `setBackground` — brush color / settings.color / foreground never move on a BG pick | ✓ VERIFIED | `handlePickerColor` branches on `pickerTarget.peek()`: fg → `paintStore.setForeground` + `onActiveColorChanged?.(color)`; bg → `paintStore.setBackground` only (ForegroundBackgroundSwatch.tsx:32-42); `onActiveColorChanged` is structurally unreachable in the bg branch; setter semantics pinned by passing unit tests (setBackground leaves foregroundColor/brushColor untouched); live emission on every move via `emitHsv` (MiniColorPickerPopover.tsx:74-78, 139, 162) |
| 4   | Releasing the pointer on the box selects the displayed color and auto-CLOSES; hue drag/release NEVER closes | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Handlers present and wired: box `onPointerUp` → `onClose()` (MiniColorPickerPopover.tsx:140-146); hue `onPointerUp` only clears the flag, no close (163-167). Gesture runtime no test exercises (UI contract tests forbidden) — see behavior_unverified_items |
| 5   | Outside capture-phase pointerdown (listener only while open, ignoring callout + swatch host) closes; corner X closes; clicking the OTHER square switches target in place with keyed re-seed; every close path keeps the color | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Structure verified: `window.addEventListener('pointerdown', handler, true)` in an effect inside the conditionally-mounted popover with cleanup (MiniColorPickerPopover.tsx:100-109); exemptions: `rootRef.contains(hit)` + `hit.closest('[data-fg-bg-swatch-host]')`; X button `onClick={onClose}` (119-127); host keyed remount re-seeds `initialColor` per target (ForegroundBackgroundSwatch.tsx:93-101); live writes happen during the drag so close paths keep the color. Runtime interaction paths route to human verification |
| 6   | `paintStore.setBackground` compare-then-write idempotent session-only setter; focused vitest suite + typecheck pin automated claims; NO UI/CSS contract tests | ✓ VERIFIED | paintStore.ts:590-598 exact compare-then-write guard; suite re-run: 10/10 pass; `pnpm --dir app run typecheck` green; test file contains only store unit tests (as required); no persistence path (verified in test: `saveBrushColor` not called) |
| 7   | Studio live UAT human, PENDING in SUMMARY, never claimed passed | ✓ VERIFIED | SUMMARY.md "Studio UAT — PENDING (user-side, never claimed as passed)" section present with the checklist; no pass claim anywhere in the SUMMARY |

**Score:** 4/7 truths verified (3 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/sidebar/MiniColorPickerPopover.tsx` | Mini HSV box + hue strip + X surface | ✓ VERIFIED | 173 lines; real canvas gradients, real pointer handlers, real outside listener; imported and rendered by the swatch host — WIRED |
| `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` | Rewired host with target signal + routing | ✓ VERIFIED | `useSignal` target, useCallback-stable close/color callbacks, keyed popover render, `data-fg-bg-swatch-host`; rendered by the Studio rail (PhysicsPaintToolRail.tsx:279) — WIRED |
| `app/src/stores/paintStore.ts` | `setBackground` added, promote deleted | ✓ VERIFIED | setter at 595-598; `setActiveFromBackground` gone (grep 0); `swapFgBg`/`resetFgBg` intact (601-622) |
| `app/src/stores/paintStore.fgBg.test.ts` | setBackground tests + promote test removed | ✓ VERIFIED | 10 tests, all passing on re-run; setBackground writes-only-background, idempotence, and non-persist assertions present |
| `app/src/components/physic-paint/physicsPaintStudio.css` | Callout panel/arrow/box/close block | ✓ VERIFIED | .physics-paint-mini-color-popover block at 1780-1845 (panel, ::before arrow, box-wrap, box, hue-strip margin, close button + hover) — all classes consumed by the popover |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| ForegroundBackgroundSwatch.tsx | MiniColorPickerPopover.tsx | `pickerTarget` signal → keyed render; `handlePickerColor` routing | WIRED | Import + JSX render with target/initialColor/onColorChange/onClose; key remount per target |
| MiniColorPickerPopover.tsx | app/src/lib/colorUtils.ts | `hexToRgba`→`rgbToHsv` seed; `hsvToRgb`→`rgbaToHex` emit | WIRED | All four imports used at seed (line 28-31), draw (58), emit (75-77); all four exported functions confirmed in colorUtils.ts |
| ForegroundBackgroundSwatch.tsx | PhysicsPaintStudio.tsx seam | `onActiveColorChanged` → rail → toolRailPropsMemo → `handleActiveColorChanged` | WIRED | Rail passes the prop (PhysicsPaintToolRail.tsx:279); Studio plumbs it at 7719; `handleActiveColorChanged` is compare-then-write on settings.color (2755-2757) |
| physicsPaintStudio.css | ForegroundBackgroundSwatch.tsx host | `.physics-paint-mini-color-popover` anchored to the host's Tailwind `relative` container | WIRED | Host has `class="relative"` (ForegroundBackgroundSwatch.tsx:54); Tailwind imported (index.css:1); popover absolute `left: calc(100% + 12px)`; arrow `::before` present — actual geometry is live-UAT |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| ForegroundBackgroundSwatch.tsx | `fg` / `bg` | `paintStore.foregroundColor.value` / `backgroundColorSwatch.value` | Yes — real store signals, written by the picker | ✓ FLOWING |
| MiniColorPickerPopover.tsx | `hsv` seed | `initialColor` (fg or bg store value) → `hexToRgba`/`rgbToHsv` | Yes — real conversion of the live swatch color | ✓ FLOWING |
| MiniColorPickerPopover.tsx | canvas pixels | `hsvToRgb` gradients per hue (same law as Color tab) | Yes — computed gradients, not a mock/placeholder | ✓ FLOWING |
| MiniColorPickerPopover.tsx → host | `onColorChange(hex)` | `hsvToRgb` → `rgbaToHex` per move | Yes — routes into real store setters | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Focused fg/bg store suite | `pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts` | 10/10 tests passed | ✓ PASS |
| App typecheck | `pnpm --dir app run typecheck` | `tsc --noEmit` clean | ✓ PASS |
| Promote removal gate | `test "$(grep -rn 'setActiveFromBackground' app/src \| wc -l)" -eq 0` | 0 references | ✓ PASS |
| UI gesture behavior | n/a — dev server must not be run; no UI contract tests per project rule | — | ? SKIP (human verification) |

### Probe Execution

Not applicable — no probe scripts declared in the PLAN/SUMMARY and this is not a migration/tooling phase.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261210-fzs | 261210-fzs-PLAN.md | Studio mini swatch/picker color callout on the FG/BG swatch | ✓ SATISFIED (automated/static); final acceptance pending UAT | Implementation + automated gates verified above; no REQUIREMENTS.md milestone mapping (quick task), no orphaned requirements |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER markers in any of the 5 changed files; no stub returns, no hardcoded-empty props, no useState in the new code | — | None |

### Deferred Items

None — the live UAT is the acceptance act for this quick task (user-side), not work assigned to a later milestone phase.

### Human Verification Required

The three behavior-unverified truths and the plan's declared UAT checklist collapse into these user-side checks:

#### 1. Callout opens from both squares, anchored with pointing arrow

**Test:** In the Studio, click the FG square; close; click the BG square.
**Expected:** One bordered callout opens just right of the swatch each time; the rotated-square arrow points back at the two squares; the BG click opens the picker targeting the background color (no promote).
**Why human:** Arrow geometry/anchoring are visual; click-to-open is a runtime transition with no automated coverage (UI contract tests forbidden).

#### 2. Box release closes; hue release never closes

**Test:** Drag on the HSV box and release; reopen, drag and release on the hue strip.
**Expected:** Box release applies the picked color and auto-closes; hue release updates the color and the callout stays open.
**Why human:** Pointer-capture gesture semantics are runtime behavior (live UAT).

#### 3. FG vs BG color routing

**Test:** Make an FG pick, then a BG pick; inspect the brush color and both squares.
**Expected:** FG pick moves the brush color and front square; BG pick changes ONLY the back square — brush color, settings.color, and foreground square never move.
**Why human:** Cross-seam brush-color follow is user-visible runtime behavior.

#### 4. Close paths and target switch

**Test:** Open on FG and click outside; reopen and click the X; reopen and click the BG square while open.
**Expected:** Outside click and X close the callout keeping the color; clicking the other square switches target in place and re-seeds with that square's current color.
**Why human:** Outside-listener dismissal, X close, and keyed-remount re-seed are runtime interaction paths.

#### 5. Keyboard shortcuts unaffected

**Test:** Press X and D in the Studio.
**Expected:** X swaps fg/bg; D resets to black/white.
**Why human:** Shortcut end-to-end behavior is user-side.

#### 6. Mini scope visual confirmation

**Test:** Open the picker and look at its contents.
**Expected:** HSV box + hue strip + corner X only — no hex input, no palette grid, no recent/favorite colors.
**Why human:** Statically verified absent in code; final visual confirmation is user-side.

### Gaps Summary

No gaps. All five artifacts exist, are substantive, wired, and data-flowing; all four key links are wired; no anti-patterns or debt markers; the focused suite (10/10), typecheck, and the removal gate (0 references) all pass on re-run. The remaining uncertainty is entirely runtime/visual: the pointer-gesture close semantics, outside-click/target-switch interactions, and the arrow geometry/palette look. These are live-UAT territory by project rule (no UI/CSS contract tests) and are recorded as behavior-unverified items and human verification checks — the phase status is therefore `human_needed`, not `passed`.

---

_Verified: 2026-12-10T10:45:52Z_
_Verifier: Claude (gsd-verifier)_
