---
phase: 261230-jsj
reviewed: 2026-12-30T14:01:18Z
depth: quick
files_reviewed: 34
files_reviewed_list:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - .claude/skills/efx-studio-paint/SKILL.md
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
findings:
  critical: 0
  warning: 0
  info: 5
  total: 5
status: issues_found
---

# Phase 261230-jsj: Code Review Report

**Reviewed:** 2026-12-30T14:01:18Z
**Depth:** quick
**Files Reviewed:** 34
**Status:** issues_found

## Summary

Quick-depth review (pattern scan + targeted reads of every changed source region) of the four commits `fb6927608..7151328a8` (Dab brush — fifth colour mode).

No critical or warning findings. The core data flow was traced and verified consistent:

- **Mode exclusivity ring** (`view/aquarelleAutoColor.ts`): every setter clears the sibling modes before its compare-then-write early return; `aquarelleColorMode()` precedence is reveal > spray > dab > auto > normal; the R cycle is normal -> Auto color -> Photo reveal -> Photo spray -> Dab brush -> normal (both `cycleAquarelleColorMode` and the shortcuts-help copy match); `persistAquarelleAutoColor` still writes exactly the five stored keys; `deactivateAquarelleAutoColorForManualPick` clears dab before the auto early return.
- **Snapshot gate** (`view/aquarelleRecordState.ts:2022-2037`) and **live gate** (`engine/AquarelleCanvasLayer.tsx:508-516`) read the same predicate — non-Lift + `isDabBrushResponseId(brushId, tool)` — with no photo-availability requirement; spray keeps its Medium-surface + availability gate.
- **Press seam** (`PhysicsPaintStudio.tsx:3217-3233`): dab pushes `pushAquarellePhotoTipSource(() => null)`; the layer wrapper (`AquarelleCanvasLayer.tsx:1205-1216`) falls back to `(strokeBaseColor ?? colorRef.current).toLowerCase()` per emitted tip; `onStrokeEnd` (lines 1090-1092) writes the all-or-nothing `photoTips` + `tipColors` pair only when both exist, so a non-qualifying dab stroke never records a lone bag.
- **Engine** (`packages/efx-watercolor/src/playground/Engine.ts`): Cmd-print gate (line 4338) now reads the spray-only `photoSprayArmed` marker (`setPhotoSprayArmed`, line 3040), armed by the layer from `sprayEnabledForSelection` only and re-applied at pointerdown by the window-capture `reopenSettleOnPaint` listener before the engine's canvas listener — fail-closed for dab. `coverRect` (line 5586) grows by `spread` for any bag-carrying stroke. The non-bristle arm scales `tipAmount` (c0/c1 incl. `scatteringDeposit`) by `tipDepositScale = 1 - opacityJitter * opU` and `tipCoverDensity` into `coverPass` / `coverageDeposit`; the bristle arm keeps `tipAmount === amount` and its `tipBodyAlpha` law byte-identical (neutral path has `tipScale = 1`).
- **Response predicates**: `WATERCOLOR_RESPONSE_IDS` is exactly the eleven watercolor-group presets in `BRUSH_PRESETS` (round, detail, rigger, flat, hake, filbert, mop, sponge, spatter, sumi, dagger — Pen 1B excluded); `brushBridge.resolveStrokeBrush` attaches the bag for surface-or-watercolor while the oil-large default mask (`sprayDefaultMask`) and `solidPressureSize` stay `photoSurface`-only; `isWatercolorResponseId('')` falling back to `round` is the documented accepted loss and matches the engine's own `presetFor('')` fallback (the lift and record fallbacks land on `filbert` / `wc/round-medium`, both watercolor).
- **UI**: all five surface updates use signals only (no `useState`), mixed-case copy, `aria-selected` / `aria-expanded` / `disabled` gating matches the spray precedent; the four passive `void` reads are complete and the counts in the comments match; no secrets, dangerous functions, debug artifacts, empty catches, or commented-out code were found in the scanned source files.

Five info-level quality items are listed below.

## Narrative Findings (AI reviewer)

### IN-01: Dead RED-run `typeof` guards left in six test `beforeEach` blocks

**File:** `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts:152` (also `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts:58`, `app/src/components/physic-paint/view/PhysicsPaintAutoColorMenu.test.ts:242`, `app/src/components/physic-paint/view/RightPanelColorModesTab.test.ts:154`, `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts:1270`, `app/src/components/sidebar/ForegroundBackgroundSwatch.test.ts:159`)
**Issue:** Each file imports `setAquarelleDabBrushEnabled` as an ESM named import and then guards the reset with `if (typeof setAquarelleDabBrushEnabled === 'function') setAquarelleDabBrushEnabled(false);` under a `// quick 261230-jsj: RED-run guard` comment. The guard is inert: a missing named export fails at module evaluation before the `typeof` ever runs, and if the binding were ever non-function at runtime the guard would silently skip the dab-mode reset between tests — leaking session state across tests (flaky ordering) instead of failing loudly. Now that the export exists this is dead code in six files.
**Fix:** Replace the guarded call with the direct reset and drop the RED-run comment in all six files:
```ts
setAquarelleDabBrushEnabled(false);
```

### IN-02: Press seam dab branch omits the response-family gate

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:3219-3222`
**Issue:** The live gate (`AquarelleCanvasLayer.tsx:513-516`) and the record gate (`aquarelleRecordState.ts:2028-2029`) require `isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)`, but the press seam installs `() => null` for any non-Lift dab press (`mode === 'dab' && aquarelleActiveTool.peek() !== 'lift'`). No corruption today: when the selection is outside the dab family (e.g. Pen 1B, or a cross-family tool/tip pair) the bag is never bound, so the engine never calls the source, `strokeTipColors` stays empty and the all-or-nothing pair drops the record. It is the only one of the three dab seams that skips the family predicate, so a future change that calls the tip-colour source outside the bag path would silently record base-colour tips in a state the other two gates refuse (the spray branch already fails closed with `null`).
**Fix:** Mirror the live/record gate in the seam (peek reads only):
```ts
if (
  mode === 'dab' &&
  aquarelleActiveTool.peek() !== 'lift' &&
  isDabBrushResponseId(aquarelleSelectedTipId.peek() ?? '', aquarelleActiveTool.peek())
) {
  pushAquarellePhotoTipSource(() => null);
  return;
}
```

### IN-03: `DabBrushPanel` duplicates the `PhotoSprayPanel` slider rows verbatim

**File:** `app/src/components/physic-paint/view/PhysicsPaintAutoColorPanels.tsx:344-411` (vs `PhotoSprayPanel` at 233-336)
**Issue:** The five `SliderStepper` rows (Dabs, Spread, Size jitter, Rotation jitter, Opacity jitter) are byte-identical between `DabBrushPanel` and `PhotoSprayPanel` except for the ariaLabel prefix (`Dab brush ` vs `Photo spray `) and the gate function (`dabGated` vs `sprayGated`). Any future slider added to one panel (a new `Photo tips` field) has to be remembered in the other or the shared `aquarellePhotoTips` state becomes editable from one surface but not the other.
**Fix:** Extract a shared `PhotoTipsSliders` helper used by both panels:
```tsx
function PhotoTipsSliders({ prefix, disabled }: { prefix: string; disabled: boolean }) {
  const photoTips = aquarellePhotoTips.value;
  return (
    <>
      <SliderStepper label="Dabs" value={photoTips.count} min={PHOTO_TIPS_COUNT_MIN} max={PHOTO_TIPS_COUNT_MAX} step={1} precision={0} ariaLabel={`${prefix} dabs`} disabled={disabled} studioBar onChange={(v) => setAquarellePhotoTips({ count: v })} />
      {/* …the four jitter rows… */}
    </>
  );
}
// DabBrushPanel: <PhotoTipsSliders prefix="Dab brush" disabled={dabGated} />
// PhotoSprayPanel: <PhotoTipsSliders prefix="Photo spray" disabled={sprayGated} />
```

### IN-04: Stale "four-accordion" keywords remain in two skill descriptions

**File:** `.claude/skills/efx-paint-auto-color/SKILL.md:3` and `.claude/skills/efx-studio-paint/SKILL.md:3`
**Issue:** Both description keyword lists now carry the old and the new phrasing side by side: `four-accordion dropdown, five-accordion dropdown, …` (efx-paint-auto-color) and `288 px four-accordion menu, 288 px five-accordion menu, …` (efx-studio-paint). The "four-accordion" keyword is factually wrong after 261230-jsj and the same line documents the menu as five accordions.
**Fix:** Drop `four-accordion dropdown` from `.claude/skills/efx-paint-auto-color/SKILL.md:3` and `288 px four-accordion menu` from `.claude/skills/efx-studio-paint/SKILL.md:3`, keeping the `five-accordion` keywords.

### IN-05: New dab tip-source test re-implements the layer wrapper instead of exercising it

**File:** `app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts:685-710` (mirror at lines 698-703)
**Issue:** The test "the () => null tip source resolves to the stroke base colour per emitted tip through the sink twin" writes a local `resolve` that copies the wrapper logic `(hex ?? strokeBaseColor).toLowerCase()` and the `source(u, 1 - v)` flip. The sink twin contract (last registration wins, push forwards) is genuinely pinned, but the fallback itself is asserted against a re-implementation, so a change to the real wrapper in `AquarelleCanvasLayer.tsx:1210-1215` (e.g. dropping `.toLowerCase()` or changing the `strokeBaseColor ?? colorRef.current` fallback) would not fail this test.
**Fix:** Either extract the wrapper body into an exported pure helper (e.g. `resolveAquarellePhotoTipColor(hex, strokeBaseColor, colorRefCurrent)`) and import it in the test, or note in the test title that the fallback is a behavioural spec pinned separately by the layer test.

---

_Reviewed: 2026-12-30T14:01:18Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
