---
phase: 261218-qrc
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
  - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
  - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/RightPanelColorTab.tsx
  - app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx
  - app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTrackRow.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTrackRow.test.tsx
  - app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.test.ts
autonomous: true
requirements:
  - qrc-01
  - qrc-02
  - qrc-03
  - qrc-04
estimate:
  tokens: 55000
  raw_tokens: 110000
  tasks: 3
  confidence: med
must_haves:
  truths:
    - "With Auto-color ON in Studio, choosing a colour manually (right-panel Color tab, tool-rail active colour, color-pad/eyedropper pick, FG/BG swap, FG/BG reset) turns Auto-color OFF, persists that OFF state, and the chosen colour is what paints; Auto-color's own press-time canvas sampling never deactivates it."
    - "Auto-color's own sampling, its enabled guard and the brush-defaults colour sink are byte-identical to HEAD after the change (auto-color does not switch itself off)."
    - "The canvas action stack sits at the RIGHT-MIDDLE of the canvas (not bottom-left) and contains, top to bottom: Re-render, Undo/Redo, Photo reference, Auto-color, Dry; the hover/focus reveal and glass look are unchanged."
    - "The Photo reference button (camera icon, aria-label 'Photo reference settings') is the 3rd child of the stack (after the history group) and opens the reference dialog; the camera button is gone from every track column strip (TrackColumnStrip, TrackRow, TrackHeaderColumn, WorkflowStrip)."
    - "Auto-color lives only in the canvas-toolbar mini dropdown (PhysicsPaintAutoColorButton, mounted before Dry in the stack): the toggle, the 2/4/16 px sample-size row and the Canvas/Photo sample-source row live in the dropdown, any selection/toggle closes the dropdown, the icon is orange while Auto-color is ON and normal while OFF, and the right-sidebar Color tab renders no auto-color controls anywhere."
    - "Auto-color preferences still hydrate at Studio boot (main.tsx:112) and persist through the existing setAquarelleAutoColor* + persistAquarelleAutoColor path; no new dependency, no new persistence key."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
  key_links:
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "handleManualColorChanged(color) -> deactivateAquarelleAutoColorForManualPick() then handleActiveColorChanged(color); routed from handleAquarelleColorPick, keyboard swapFgBg/resetFgBg, toolRailPropsMemo onActiveColorChanged and rightPanelPropsMemo onColorChange"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
      via: "viewModel.photoReferenceAction = { hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0, onOpenReference } passed as a top-level view prop"
    - from: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
      via: "photoReferenceAction?.hasReference / photoReferenceAction?.onOpenReference -> hasReference / onOpenReference props on the {!pickerOpen ? ...} mount"
    - from: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
      via: "<PhysicsPaintAutoColorButton disabled={gated} /> rendered between the photo-reference button and TopBarDryButton"
    - from: app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
      to: app/src/components/physic-paint/view/aquarelleAutoColor.ts
      via: "aquarelleAutoColorEnabled/aquarelleAutoColorGridPx/aquarelleAutoColorSource signals + aquarelleAutoColorMenuOpen + setAquarelleAutoColorEnabled/GridPx/Source + persistAquarelleAutoColor"
---

<objective>
Implement the four Studio paint UI arrangement items of quick task 261218-qrc:
1. Choosing a colour manually while Auto-color is ON deactivates Auto-color so the chosen colour paints.
2. Move the Photo reference camera button into the canvas action stack, right after the Undo/Redo history group.
3. Move the canvas action stack from the canvas bottom-left to the canvas right-middle.
4. Move the Auto-color controls (toggle, sample size, sample source) out of the right-sidebar Color tab into the canvas action stack before Dry — as a mini dropdown opened from an icon button that is orange while Auto-color is ON; selecting or toggling closes the dropdown.

Purpose: one canvas toolbar for editing actions, Auto-color reachable next to Dry without opening the right panel, and manual colour choice always wins over Auto-color.
Output: updated aquarelleAutoColor state module, new PhysicsPaintAutoColorButton component + dropdown, relocated/expanded canvas action stack, slimmed RightPanelColorTab, removed track-strip camera button, updated CSS and tests.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
Project: /Users/lmarques/Dev/efx-motion-editor (Preact + @preact/signals, NOT React; app in app/, pnpm).
Roadmap: /Users/lmarques/Dev/efx-motion-editor/.planning/ROADMAP.md (Milestone v2.2.1)
CLAUDE.md rules: never start the dev server; run vitest only via `vitest run` (never watch); follow the efx-preact-reactivity rules (module signals, compare-then-write setters, narrow signal reads, writes only in event handlers, useEffect only for external window listeners).
Reference screenshot (already inspected): /Users/lmarques/Desktop/Capture d’écran 2026-12-18 à 18.33.48.png — bottom-left vertical glass stack = re-render / undo / redo / Dry; camera Photo Reference icon in the Tracks strip; right sidebar Color tab auto-color block circled.

Where things live at HEAD:
- Auto-color state: app/src/components/physic-paint/view/aquarelleAutoColor.ts (signals aquarelleAutoColorEnabled / aquarelleAutoColorGridPx / aquarelleAutoColorSource, compare-then-write setters, hydrateAquarelleAutoColorOnce, persistAquarelleAutoColor with serialized saveQueue). Preferences persist through app/src/lib/paintPreferences.ts (loadAutoColorPreferences/saveAutoColorPreferences); the Studio window hydrates once at boot in app/src/main.tsx:112 before render.
- Auto-color UI today: app/src/components/physic-paint/view/RightPanelColorTab.tsx (checkbox row "Auto-color" + two segmented rows "Auto-color sample size" / "Auto-color sample source").
- Canvas action stack today: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx (TopBarRebakeButton → PhysicsPaintHistoryGroup → TopBarDryButton), mounted in PhysicsPaintStudioView.tsx behind `{!pickerOpen ? (...) : null}`, styled in physicsPaintStudio.css (.physics-paint-canvas-action-stack, currently `bottom: 16px; left: 16px`).
- Photo reference button today: track-strip camera button in PhysicsPaintTrackRow.tsx (PhysicsPaintTrackColumnStrip, class physics-paint-track-column-photo), driven by photoReference/onOpenReference props threaded WorkflowStrip → physicsPaintTrackHeaderColumn → TrackColumnStrip from PhysicsPaintStudio.tsx's viewModel.workflow block.
- Studio viewModel is an object literal at PhysicsPaintStudio.tsx (~line 13433), spread into <PhysicsPaintStudioView {...viewModel} operationInFlight={operationInFlight} /> (~line 13674).
- Dropdown/open-state pattern to copy: app/src/components/physic-paint/view/PhysicsPaintTextureMenu.tsx (useRef + useEffect while open: capture pointerdown outside menu & trigger, capture Escape with preventDefault/stopPropagation; cleanup on close) and its node-env test PhysicsPaintTextureMenu.test.ts (mocks preact/hooks: useRef → {current: initial}, useEffect → no-op).
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Auto-color deactivates on manual colour pick + menu-open signal</name>
  <files>
    app/src/components/physic-paint/view/aquarelleAutoColor.ts
    app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 2795-2960, 7415-7465, 7880-7900, 8150-8235, 13425-13475)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 1770-1790, 3890-3930)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleColorPicker.test.ts (lines 835-885)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts (lines 535-560)
  </read_first>
  <behavior>
    - deactivateAquarelleAutoColorForManualPick, when aquarelleAutoColorEnabled is true: sets it false and calls persistAquarelleAutoColor() once — the hoisted prefsBridge.save spy is called with {enabled: false, gridPx, source} (current grid/source preserved). When already false: no state write, no save (save spy call count unchanged).
    - aquarelleAutoColorMenuOpen defaults to false; setAquarelleAutoColorMenuOpen(true) sets it true; calling it again with the same value does not notify subscribers (compare-then-write, matching the existing setters).
    - PhysicsPaintStudio.tsx: handleManualColorChanged is declared exactly once as a useCallback that calls deactivateAquarelleAutoColorForManualPick() then handleActiveColorChanged(color) with deps [handleActiveColorChanged]; it is the only wrapper — the raw handleActiveColorChanged stays for auto-color sampling and brush defaults.
    - The pick handler slice (const handleAquarelleColorPick → const handleAquarelleAutoColorSample) contains handleManualColorChanged(hex) and does NOT contain handleActiveColorChanged(hex); the auto-color handler slice (const handleAquarelleAutoColorSample → const handleToggleAquarellePicker) contains handleActiveColorChanged(hex) and does NOT contain handleManualColorChanged.
  </behavior>
  <action>
    In app/src/components/physic-paint/view/aquarelleAutoColor.ts:
    1. Update the module header comment so the listed UI home is PhysicsPaintAutoColorButton (canvas action stack) instead of RightPanelColorTab; keep the note that the Studio press handler shares the signals.
    2. Add export function deactivateAquarelleAutoColorForManualPick(): void — early-return when aquarelleAutoColorEnabled.peek() is false; otherwise call setAquarelleAutoColorEnabled(false) then persistAquarelleAutoColor().
    3. Add export const aquarelleAutoColorMenuOpen = signal(false) and export function setAquarelleAutoColorMenuOpen(next: boolean): void — compare-then-write like setAquarelleAutoColorEnabled.

    In app/src/components/physic-paint/PhysicsPaintStudio.tsx:
    4. Extend the existing import from './view/aquarelleAutoColor' (line 113) with deactivateAquarelleAutoColorForManualPick.
    5. Immediately after handleActiveColorChanged (ends line 2804) add: const handleManualColorChanged = useCallback((color: string) => { deactivateAquarelleAutoColorForManualPick(); handleActiveColorChanged(color); }, [handleActiveColorChanged]); — this is the single manual-colour entry point that deactivates Auto-color.
    6. Rewire ALL manual-colour call sites to handleManualColorChanged, swapping dependency arrays where present:
       - handleAquarelleColorPick (~line 2922): call handleManualColorChanged(hex); deps become [buildAquarellePickSource, handleManualColorChanged, isPlaying].
       - keyboard swapFgBg (~line 7428) and resetFgBg (~line 7455): pass paintStore.foregroundColor.peek() to handleManualColorChanged instead of handleActiveColorChanged.
       - toolRailPropsMemo (~line 7888): dep list entry + `onActiveColorChanged: handleManualColorChanged,`.
       - rightPanelPropsMemo (~line 8153): dep list entry + onColorChange body becomes `handleManualColorChanged(color); paintStore.setForeground(color);`.
    7. DO NOT touch these three Auto-color / brush-default sites (they keep handleActiveColorChanged): registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged) (~line 2811); the handleAquarelleAutoColorSample body — its `if (!aquarelleAutoColorEnabled.peek()) return;` guard and its handleActiveColorChanged(hex) call (~lines 2932-2949); and `onAutoColorSample: handleAquarelleAutoColorSample,` in the canvas view props.

    Tests:
    8. app/src/components/physic-paint/view/aquarelleAutoColor.test.ts: add a describe for deactivateAquarelleAutoColorForManualPick (ON → false + one save with {enabled:false, gridPx, source}; OFF → no save, state stays false). Because persistAquarelleAutoColor serializes on a module-level saveQueue, use vi.resetModules() + dynamic import of the module inside each case (re-applying the vi.hoisted prefsBridge spies) and await persistence with vi.waitFor on the save spy. Add a describe for aquarelleAutoColorMenuOpen default false and compare-then-write setter.
    9. app/src/components/physic-paint/PhysicsPaintStudio.test.ts: add source pins in the auto-color wiring area (near the 3897-3926 capture pins): `const handleManualColorChanged = useCallback(` appears once; `deactivateAquarelleAutoColorForManualPick();` appears once; `handleManualColorChanged(hex);` appears once; `handleManualColorChanged(paintStore.foregroundColor.peek());` appears twice; `handleManualColorChanged(color);` appears once; `onActiveColorChanged: handleManualColorChanged,` appears once; and the three guards stay at their HEAD counts — `registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged)` once, `if (!aquarelleAutoColorEnabled.peek()) return;` once, `onAutoColorSample: handleAquarelleAutoColorSample,` once. Add the two slice assertions from <behavior> (pick handler slice contains handleManualColorChanged(hex) and not handleActiveColorChanged(hex); auto-color handler slice contains handleActiveColorChanged(hex) and not handleManualColorChanged).
  </action>
  <acceptance_criteria>
    - aquarelleAutoColor.ts exports deactivateAquarelleAutoColorForManualPick and aquarelleAutoColorMenuOpen / setAquarelleAutoColorMenuOpen; the unit tests prove ON→OFF persists once and OFF→OFF persists nothing, and the menu-open signal is compare-then-write.
    - PhysicsPaintStudio.tsx declares handleManualColorChanged once (deactivateAquarelleAutoColorForManualPick then handleActiveColorChanged) and routes every manual colour path (color-pad pick, right-panel onColorChange, tool-rail onActiveColorChanged, keyboard swapFgBg/resetFgBg) through it.
    - Auto-color press sampling, its enabled guard, the brush-defaults sink registration and onAutoColorSample are unchanged from HEAD, and the new source pins prove it.
    - The listed vitest files pass with no new failures.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts</automated>
  </verify>
  <fails_when>Any listed test fails; handleManualColorChanged is called from handleAquarelleAutoColorSample or from the brush-defaults sink; deactivation writes/saves when Auto-color is already off; a manual colour path still calls handleActiveColorChanged directly.</fails_when>
  <done>Manual colour selection turns an ON Auto-color state off and persists it; Auto-color sampling and brush defaults are untouched; tests pass.</done>
</task>

<task type="auto">
  <name>Task 2: Canvas action stack at right-middle with Photo reference + Auto-color dropdown</name>
  <files>
    app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/physicsPaintStudio.css
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTextureMenu.tsx
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTextureMenu.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx (lines 480-560, 600-645)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx (lines 13425-13475)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css (lines 1490-1595)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelColorTab.tsx (lines 400-445 — markup to move)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.test.ts (lines 1770-1790)
  </read_first>
  <action>
    1. Create app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx — exported component PhysicsPaintAutoColorButton({ disabled }: { disabled: boolean }) rendering the canvas-toolbar Auto-color trigger + mini dropdown. Follow the PhysicsPaintTextureMenu pattern and efx-preact-reactivity rules (narrow signal reads in render body, writes only in handlers, useEffect only for the window listeners):
       - Anchor: a div class="physics-paint-auto-color-anchor" with a ref (menuRef) wrapping trigger and menu.
       - Signal reads: enabled = aquarelleAutoColorEnabled.value, open = aquarelleAutoColorMenuOpen.value, gridPx = aquarelleAutoColorGridPx.value, source = aquarelleAutoColorSource.value.
       - Trigger button: type="button", class `physics-paint-icon-button physics-paint-auto-color-button` plus ` is-on` when enabled, data-auto-color-trigger="true", disabled={disabled}, aria-label="Auto-color", title shows on/off hint, aria-haspopup="menu", aria-expanded={open}, onClick calls setAquarelleAutoColorMenuOpen(!open). Icon: Palette from lucide-preact, size 16, aria-hidden="true".
       - When open, render div class="physics-paint-auto-color-menu" role="menu" aria-label="Auto-color options" containing, in order:
         a) the Auto-color checkbox row — label class="physics-paint-onion-toggle-row" with input type="checkbox" checked={enabled} disabled={disabled}, onChange reads event.target.checked, calls setAquarelleAutoColorEnabled(next), persistAquarelleAutoColor(), setAquarelleAutoColorMenuOpen(false); span text "Auto-color".
         b) the sample-size segmented row — div class="physics-paint-segmented-row" aria-label="Auto-color sample size" mapping AUTO_COLOR_GRID_PX_VALUES to buttons class `physics-paint-segmented-button` (+ ` active` when gridPx === value), aria-pressed, disabled={disabled}, label `${value} px`, onClick calls setAquarelleAutoColorGridPx(value), persistAquarelleAutoColor(), setAquarelleAutoColorMenuOpen(false).
         c) the sample-source segmented row — div class="physics-paint-segmented-row" aria-label="Auto-color sample source" mapping AUTO_COLOR_SOURCE_VALUES to buttons with the same button classes/aria-pressed/disabled, label source === 'canvas' ? 'Canvas' : 'Photo', title 'Sample the visible canvas (paint included)' / 'Sample the photo only', onClick calls setAquarelleAutoColorSource(value), persistAquarelleAutoColor(), setAquarelleAutoColorMenuOpen(false).
       - useEffect with deps [open]: when open, add window capture pointerdown listener that closes the menu (setAquarelleAutoColorMenuOpen(false)) when the event target is outside menuRef.current and not inside a `[data-auto-color-trigger]` element; add window capture keydown listener that on Escape closes the menu and calls event.preventDefault() + event.stopPropagation(); cleanup removes both listeners. Do nothing while closed.

    2. app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx:
       - Extend PhysicsPaintCanvasActionStackProps with hasReference?: boolean and onOpenReference?: () => void.
       - Import Camera from lucide-preact and PhysicsPaintAutoColorButton from './PhysicsPaintAutoColorButton'.
       - Render order inside the stack div (data-testid="physics-topbar-actions"): TopBarRebakeButton, PhysicsPaintHistoryGroup, the new photo-reference button, PhysicsPaintAutoColorButton, TopBarDryButton. The photo button is: type="button", class `physics-paint-icon-button physics-paint-canvas-photo-reference-button` + ` has-reference` when hasReference, disabled={gated}, aria-label="Photo reference settings", title="Photo reference settings", onClick={() => onOpenReference?.()}, child Camera size 16 aria-hidden="true". Render PhysicsPaintAutoColorButton as `<PhysicsPaintAutoColorButton disabled={gated} />`.
       - Update the header comment (bottom-left → canvas right-middle). Keep the component hook-free and free of signal assignments (pinned: no useEffect, no `.value =`).

    3. app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx:
       - Add optional prop photoReferenceAction?: { hasReference: boolean; onOpenReference?: () => void } to the props interface and destructure it.
       - In the existing `{!pickerOpen ? ( <PhysicsPaintCanvasActionStack ... /> ) : null}` mount add hasReference={photoReferenceAction?.hasReference === true} and onOpenReference={photoReferenceAction?.onOpenReference}; update the mount comment (TOP-LEFT → RIGHT-MIDDLE). Leave the pickerOpen gating and all other stack wiring intact.

    4. app/src/components/physic-paint/PhysicsPaintStudio.tsx:
       - In the viewModel object literal (~line 13433): remove `photoReference: multiTrackRowBundle.photoReference,` and `onOpenReference: () => { referenceDialogOpen.value = true; },` from the workflow block; add a top-level key `photoReferenceAction: { hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0, onOpenReference: () => { referenceDialogOpen.value = true; }, },` beside the other top-level viewModel keys (the onOpenReference literal must exist exactly once in the file).

    5. app/src/components/physic-paint/physicsPaintStudio.css:
       - In the .physics-paint-canvas-action-stack block (lines ~1495-1525): replace `bottom: 16px;` and `left: 16px;` with `top: 50%; right: 16px; transform: translateY(-50%);`; change the block comment to canvas RIGHT-MIDDLE. Keep z-index 10, display/flex/gap/padding/opacity/pointer-events/transition and the glass recipe (border, radius 14px, gradient, rgba(28, 30, 34, 0.55), backdrop-filter blur(18px) saturate(1.7), shadows), the hover/focus-within reveal rule, the 30px button sizing, 16px img sizing, history-group and active-orange/busy rules unchanged.
       - Add rules in the action-stack section (after the generic .physics-paint-icon-button rules so they win):
         - .physics-paint-canvas-photo-reference-button.has-reference { color: #7799bb; border-color: #4a5a6e; }
         - .physics-paint-auto-color-anchor { position: relative; display: inline-flex; }
         - .physics-paint-icon-button.physics-paint-auto-color-button.is-on { color: #f59e0b; border-color: #f59e0b; }
         - .physics-paint-icon-button.physics-paint-auto-color-button.is-on:hover:not(:disabled) { color: #fbbf24; border-color: #fbbf24; }
         - .physics-paint-auto-color-menu { position: absolute; right: calc(100% + 10px); top: 50%; transform: translateY(-50%); z-index: 80; display: flex; flex-direction: column; gap: 8px; width: 184px; padding: 8px 10px; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 10px; background: rgba(24, 26, 30, 0.96); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55); }
         - .physics-paint-auto-color-menu .physics-paint-segmented-row { gap: 6px; }
       (The menu opens to the LEFT of the right-edge stack via right: calc(100% + 10px), vertically centred on the trigger.)

    6. Tests:
       - New app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts modeled on PhysicsPaintTextureMenu.test.ts (node env; mock preact/hooks so useRef returns {current: initial} and useEffect is a no-op; mock ../../../lib/paintPreferences via importOriginal + vi.hoisted load/save spies; reset the aquarelleAutoColor signals in beforeEach). Cover: disabled trigger renders no menu; clicking the trigger opens the menu; open menu renders the Auto-color checkbox, the 2 px / 4 px / 16 px buttons and Canvas / Photo, with active class + aria-pressed following the signals; clicking 16 px sets gridPx 16, closes the menu and persists once; clicking Photo sets source 'photo', closes and persists; toggling the checkbox flips enabled, closes and persists; the trigger has class is-on when enabled (and not when off); disabled natively disables trigger and menu controls; source pins for the capture pointerdown listener, the [data-auto-color-trigger] exemption, the capture Escape handler, `aquarelleAutoColorMenuOpen` and `data-auto-color-trigger`; CSS pins: the `.physics-paint-auto-color-button.is-on` block contains `color: #f59e0b`, and the `.physics-paint-auto-color-menu` block contains `position: absolute`, `right: calc(100% + 10px)`, `z-index: 80`.
       - Update PhysicsPaintCanvasActionStack.test.ts: baseStackProps adds hasReference: false and onOpenReference: () => {}; order test expects 5 children [TopBarRebakeButton, PhysicsPaintHistoryGroup, photo button (type 'button', aria-label 'Photo reference settings'), PhysicsPaintAutoColorButton, TopBarDryButton] and every child receives disabled={false}; gating test loops all children for disabled true/false and the data-busy attribute; add photo-button tests (has-reference class when hasReference is true; click calls onOpenReference once); CSS pins — the .physics-paint-canvas-action-stack block contains `top: 50%`, `right: 16px`, `transform: translateY(-50%)` and does NOT contain `bottom: 16px` or `left: 16px`, while keeping the existing recipe pins; add `.physics-paint-canvas-photo-reference-button.has-reference` block contains `color: #7799bb`; mount pins in the view add `hasReference={photoReferenceAction?.hasReference === true}` and `onOpenReference={photoReferenceAction?.onOpenReference}`; keep the ActionStack no-useEffect / no-`.value =` source pins.
       - Update PhysicsPaintStudio.test.ts (photo/reference pin ~line 1780): replace the `photoReference: multiTrackRowBundle.photoReference,` expectation with `photoReferenceAction: {` plus `hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0,`; keep the `onOpenReference: () => { referenceDialogOpen.value = true; },` pin unchanged.
  </action>
  <acceptance_criteria>
    - PhysicsPaintAutoColorButton.tsx exists and renders the trigger + dropdown from the four Auto-color signals; any toggle or selection persists via persistAquarelleAutoColor and closes the menu; the trigger button shows ` is-on` only while enabled; ESC and outside-pointerdown close it while open only.
    - PhysicsPaintCanvasActionStack renders five children in order: TopBarRebakeButton, PhysicsPaintHistoryGroup, the photo-reference button (aria-label "Photo reference settings", Camera icon, disabled=gated, invokes onOpenReference), PhysicsPaintAutoColorButton, TopBarDryButton.
    - PhysicsPaintStudioView accepts photoReferenceAction and passes hasReference / onOpenReference to the stack; PhysicsPaintStudio supplies it from multiTrackRowBundle.photoReference (hasReference true iff sourceFrameRefs is non-empty) and referenceDialogOpen.
    - CSS: the action stack block is positioned top: 50%; right: 16px; transform: translateY(-50%) with no bottom/left pinning; new photo has-reference, is-on (orange #f59e0b), anchor and menu rules exist; no existing glass/reveal rule changed.
    - The listed vitest files and the typecheck pass.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintStudioView.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/scriptSelectionDeselect.test.ts && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>Any listed test fails; typecheck fails; the stack still sits at bottom/left; the stack order differs from the 5-child order; the menu stays open after a toggle/selection; the is-on class is missing while enabled; the menu opens to the right of the stack or is not vertically centred on its trigger.</fails_when>
  <done>The canvas action stack is at the right-middle with re-render, undo/redo, photo reference, auto-color (dropdown, orange when on), dry in that order; the auto-color dropdown behaves and persists; tests and typecheck pass.</done>
</task>

<task type="auto">
  <name>Task 3: Remove Auto-color from the Color tab and the camera from track strips</name>
  <files>
    app/src/components/physic-paint/view/RightPanelColorTab.tsx
    app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx
    app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.tsx
    app/src/components/physic-paint/view/PhysicsPaintTrackRow.tsx
    app/src/components/physic-paint/physicsPaintStudio.css
    app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
    app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    app/src/components/physic-paint/view/PhysicsPaintTrackRow.test.tsx
    app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.test.ts
  </files>
  <read_first>
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/RightPanelColorTab.tsx
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx (lines 155-170, 620-640, 6305-6325)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.tsx (lines 20-35, 130-145, 195-230)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTrackRow.tsx (lines 25-35, 1785-1850)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css (lines 7010-7060)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts (lines 10-30, 120-135, 600-660)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleColorPicker.test.ts (lines 835-885)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTrackRow.test.tsx (lines 660-710)
    /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintTrackHeaderColumn.test.ts (lines 655-685)
    /Users/lmarques/Dev/efx-motion-editor/app/src/main.tsx (lines 105-115 — Studio boot hydration that stays)
  </read_first>
  <action>
    A. RightPanelColorTab.tsx — remove every auto-color surface (the Studio canvas dropdown from Task 2 is now the only home; the Studio window still hydrates at boot via main.tsx:112, and the editor window no longer has any auto-color UI, so nothing else needs the mount-time hydrate):
       1. Delete the import block from './aquarelleAutoColor' (lines ~17-30: the signals, setters, persist function, hydrate function, and the AUTO_COLOR_* constants/types) and any type-only import that becomes unused.
       2. In the mount effect (line ~78) remove the `void hydrateAquarelleAutoColorOnce().catch(...)` call; keep loadRecentColors / loadFavoriteColors / loadHiddenPaletteColors and the rest of the effect.
       3. Delete the three handlers (~lines 270-283): handleAutoColorToggle, handleAutoColorGridChange, handleAutoColorSourceChange.
       4. Delete the three JSX blocks (~lines 404-443): the Auto-color toggle input row, the segmented row with aria-label "Auto-color sample size", and the segmented row with aria-label "Auto-color sample source". Leave the rest of the palette intact (recent colours, favourites, hidden palette, hex field, etc.).
       5. Make sure no reference to the auto-color module, its handlers or its labels remains in the file.

    B. Track-strip camera removal (the Photo reference button now lives in the canvas action stack from Task 2):
       1. PhysicsPaintTrackRow.tsx: in PhysicsPaintTrackColumnStripProps (~line 1791) delete hasReference and onOpenReference (and their doc comments); delete them from the destructure (~line 1825); delete the camera button block (~lines 1836-1845, the button with class physics-paint-track-column-photo, aria-label "Photo reference settings", Camera icon); remove Camera from the lucide-preact import (~line 30) and refresh the strip doc comment so it no longer mentions the camera.
       2. physicsPaintTrackHeaderColumn.tsx: delete the photoReference? and onOpenReference? props (~lines 136-140), their destructure (~line 200), the <PhysicsPaintTrackColumnStrip ... hasReference={...} onOpenReference={...} /> arguments (~lines 222-223), and PhotoReferenceTrack from the efxPaintDocument type import (~line 29) if it becomes unused.
       3. PhysicsPaintWorkflowStrip.tsx: delete the photoReference? and onOpenReference? props (~lines 630-635) with their comment, the photoReference / onOpenReference forwarding (~lines 6314-6315), and PhotoReferenceTrack from the efxPaintDocument type import (~line 161) if unused.
       4. physicsPaintStudio.css: delete the four track-photo rules and their comment (~lines 7020-7054): .physics-paint-track-column-photo, its :hover rule, its :focus-visible rule, and .physics-paint-track-column-photo.has-reference — and keep the neighboring sound-launcher comment/rules. No other CSS in this file changes in this task.

    C. Tests:
       1. PhysicsPaintPalette.test.ts: delete the `describe('Auto-color palette controls (quick 261217-lze)', ...)` block (~lines 603-653) and the `import { aquarelleAutoColorSource, setAquarelleAutoColorSource } from './aquarelleAutoColor';` line (~line 128). Leave the hoisted paintPreferences mocks as-is (harmless). Add a small describe asserting the Color tab source has no auto-color surface: the RightPanelColorTab.tsx text does not contain 'aquarelleAutoColor', 'Auto-color', 'Auto-color sample size', or 'Auto-color sample source'.
       2. aquarelleColorPicker.test.ts: replace the `it('RightPanelColorTab renders the Auto-color toggle')` test (~lines 875-880) with (a) negative pins on RightPanelColorTab.tsx (does not contain 'Auto-color' or 'aquarelleAutoColorEnabled' or 'physics-paint-onion-toggle-row' from the auto-color row) and (b) new-home pins on PhysicsPaintAutoColorButton.tsx: contains 'Auto-color', 'AUTO_COLOR_GRID_PX_VALUES', 'AUTO_COLOR_SOURCE_VALUES', 'aria-label="Auto-color sample size"', 'aria-label="Auto-color sample source"', 'aquarelleAutoColorEnabled.value', 'aquarelleAutoColorSource.value', 'persistAquarelleAutoColor', 'aquarelleAutoColorMenuOpen', 'data-auto-color-trigger'. Keep every other pin in the file (capture wiring, sample handler, sinks) untouched.
       3. PhysicsPaintTrackRow.test.tsx: replace the `describe('PhysicsPaintTrackColumnStrip — 50-UAT photo/reference camera icon (S1, modal redesign)', ...)` block (~lines 670-707) with a negative describe: the rendered strip has no element with class physics-paint-track-column-photo and no button with aria-label "Photo reference settings"; the Add track and Document sound buttons still render.
       4. physicsPaintTrackHeaderColumn.test.ts: invert the `it('renders the photo/reference camera icon in the top strip (50-UAT redesign)', ...)` test (~lines 667-678) so it asserts absence: after expanding the strip, no node has class physics-paint-track-column-photo and none has aria-label "Photo reference settings".
       5. In PhysicsPaintTrackRow.test.tsx / physicsPaintTrackHeaderColumn.test.ts, drop from their fixtures any hasReference / onOpenReference props and any photoReference data that only existed for the camera button, so the files stay type-clean.
  </action>
  <acceptance_criteria>
    - RightPanelColorTab.tsx contains no auto-color imports, handlers, hydration call or JSX; the rest of the palette is unchanged.
    - PhysicsPaintWorkflowStrip, physicsPaintTrackHeaderColumn and PhysicsPaintTrackRow no longer accept or forward photoReference / onOpenReference / hasReference and render no track-column camera button; the CSS no longer contains the track-photo rules.
    - The updated negative/positive pins pass; the full Studio vitest suite and the typecheck pass.
    - No other consumer of photoReference or the track camera remains broken (typecheck proves it).
  </acceptance_criteria>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run && pnpm --filter efx-motion-editor run typecheck</automated>
  </verify>
  <fails_when>The full vitest run or typecheck fails; any auto-color surface remains in RightPanelColorTab; any track strip still renders the camera button; stale unused imports remain in the touched files.</fails_when>
  <done>Auto-color lives only in the canvas-toolbar dropdown; the track strips carry no camera button; full tests + typecheck pass.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Studio child webview → main-webview preference IPC | loadAutoColorPreferences / saveAutoColorPreferences cross the webview bridge; values are producer-controlled local prefs |
| User pointer/keyboard input → global capture listeners | window-level capture pointerdown / keydown listeners installed by PhysicsPaintAutoColorButton while the dropdown is open |
| Studio viewModel → canvas action stack | photoReferenceAction.hasReference / onOpenReference cross from PhysicsPaintStudio into PhysicsPaintStudioView |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261218-qrc-01 | Tampering | aquarelleAutoColor.ts setters/persistence + lib/paintPreferences IPC | low | mitigate | gridPx/source values are constrained to the literal unions AUTO_COLOR_GRID_PX_VALUES / AUTO_COLOR_SOURCE_VALUES and normalized on hydrate by the existing normalizers; deactivation persists only the boolean enabled=false through the existing serialized saveQueue; no new key, no new storage path |
| T-261218-qrc-02 | Tampering | PhysicsPaintStudio.tsx manual colour paths (handleManualColorChanged) | low | mitigate | every manual colour entry point routes through the single wrapper that deactivates Auto-color first; source pins prove the auto-color sample handler and brush-defaults sink keep the raw handleActiveColorChanged so Auto-color cannot switch itself off or stay stale-ON |
| T-261218-qrc-03 | Denial of service | PhysicsPaintAutoColorButton.tsx capture listeners | low | mitigate | listeners are installed only while the dropdown is open (useEffect deps [open]) and removed on cleanup; Escape closes only while open with preventDefault/stopPropagation so the key cannot leak into Studio shortcuts; the trigger is disabled when the stack is gated |
| T-261218-qrc-04 | Tampering | photo-reference button wiring (PhysicsPaintStudio → PhysicsPaintStudioView → PhysicsPaintCanvasActionStack) | low | mitigate | hasReference is derived read-only from multiTrackRowBundle.photoReference.sourceFrameRefs.length; onClick only flips the existing local referenceDialogOpen signal; the button inherits the stack's gated disabled state |
| T-261218-qrc-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies — Palette and Camera icons come from the already-installed lucide-preact; the package-legitimacy gate is not triggered |
</threat_model>

<verification>
Per-task gates (cwd = repo checkout root):
- Task 1: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
- Task 2: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/PhysicsPaintStudioView.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/scriptSelectionDeselect.test.ts && pnpm --filter efx-motion-editor run typecheck`
- Task 3: `pnpm --filter efx-motion-editor exec vitest run && pnpm --filter efx-motion-editor run typecheck`

Count-pin baselines measured at HEAD (grep -cF per file; informational — the executable assertions live in the tests above):
| File | Literal | HEAD | Expected after |
|------|---------|------|----------------|
| aquarelleAutoColor.ts | deactivateAquarelleAutoColorForManualPick | 0 | 1 (export declaration) |
| aquarelleAutoColor.ts | aquarelleAutoColorMenuOpen | 0 | 1 (signal declaration) |
| PhysicsPaintStudio.tsx | deactivateAquarelleAutoColorForManualPick | 0 | 2 (import + wrapper call) |
| PhysicsPaintStudio.tsx | const handleManualColorChanged = useCallback( | 0 | 1 |
| PhysicsPaintStudio.tsx | registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged) | 1 | 1 (unchanged) |
| PhysicsPaintStudio.tsx | if (!aquarelleAutoColorEnabled.peek()) return; | 1 | 1 (unchanged) |
| PhysicsPaintStudio.tsx | onAutoColorSample: handleAquarelleAutoColorSample, | 1 | 1 (unchanged) |
| PhysicsPaintStudio.tsx | photoReference: multiTrackRowBundle.photoReference, | 1 | 0 |
| PhysicsPaintStudio.tsx | onOpenReference: () => { referenceDialogOpen.value = true; }, | 1 | 1 |
| PhysicsPaintStudio.tsx | hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0, | 0 | 1 |
| PhysicsPaintStudio.tsx | photoReferenceAction: { | 0 | 1 |
| PhysicsPaintStudioView.tsx | photoReferenceAction | 0 | 4 (prop decl, destructure, two mount literals) |
| PhysicsPaintCanvasActionStack.tsx | PhysicsPaintAutoColorButton | 0 | 2 (import + JSX) |
| PhysicsPaintCanvasActionStack.tsx | physics-paint-canvas-photo-reference-button | 0 | 1 |
| RightPanelColorTab.tsx | aquarelleAutoColor | 9 | 0 |
| RightPanelColorTab.tsx | Auto-color | 3 | 0 |
| RightPanelColorTab.tsx | persistAquarelleAutoColor | 4 | 0 |
| RightPanelColorTab.tsx | handleAutoColor | 6 | 0 |
| PhysicsPaintWorkflowStrip.tsx | photoReference | 2 | 0 |
| PhysicsPaintWorkflowStrip.tsx | onOpenReference | 2 | 0 |
| physicsPaintTrackHeaderColumn.tsx | photoReference | 3 | 0 |
| physicsPaintTrackHeaderColumn.tsx | onOpenReference | 3 | 0 |
| physicsPaintTrackHeaderColumn.tsx | hasReference | 1 | 0 |
| PhysicsPaintTrackRow.tsx | physics-paint-track-column-photo | 1 | 0 |
| PhysicsPaintTrackRow.tsx | hasReference | 3 | 0 |
| PhysicsPaintTrackRow.tsx | onOpenReference | 3 | 0 |
| PhysicsPaintTrackRow.tsx | Camera | 3 | 0 |
| physicsPaintStudio.css | physics-paint-track-column-photo | 4 | 0 |
| physicsPaintStudio.css | .physics-paint-canvas-action-stack block | bottom: 16px / left: 16px | top: 50% / right: 16px / transform: translateY(-50%) (block-scoped) |
</verification>

<success_criteria>
- User item 1: manual colour selection in Studio (Color tab, tool-rail active colour, color-pad/eyedropper pick, FG/BG swap, FG/BG reset) turns Auto-color OFF and persists it; Auto-color's own sampling is untouched; tests + source pins prove both.
- User item 2: the Photo reference camera button sits in the canvas action stack right after Undo/Redo, opens the reference dialog, shows the has-reference tint when a reference exists, and is removed from every track strip.
- User item 3: the canvas action stack is positioned at the canvas right-middle (top: 50%; right: 16px; translateY(-50%)) with the glass look and hover/focus reveal unchanged; the zoom pill and selection behaviours are untouched.
- User item 4: Auto-color and its options live in a mini dropdown opened from the orange-when-on icon button in the stack before Dry; toggling or selecting closes the dropdown; the right-sidebar Color tab renders no auto-color controls.
- Targeted tests, the full Studio vitest run and typecheck pass; no new dependency; SUMMARY records the gates, the pin baselines and the live UAT rows handed to the user (manual pick deactivates auto-color and the chosen colour paints on the next stroke; swap/reset/eyedropper likewise; auto-color sampling unchanged; photo reference button placed after redo and opens the dialog; stack at right-middle; auto-color absent from the Color tab; dropdown opens before Dry, closes on select/toggle, icon orange when on; prefs rehydrate after Studio reopen).
</success_criteria>

<output>
Create `.planning/quick/261218-qrc-ui-arrangement-in-studio-1-in-studio-pai/261218-qrc-SUMMARY.md` when done
</output>
