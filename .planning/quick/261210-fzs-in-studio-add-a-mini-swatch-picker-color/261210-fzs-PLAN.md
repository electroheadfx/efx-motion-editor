---
phase: 261210-fzs
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/stores/paintStore.ts
  - app/src/stores/paintStore.fgBg.test.ts
  - app/src/components/sidebar/MiniColorPickerPopover.tsx
  - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
autonomous: true
requirements: [261210-fzs]
estimate:
  tokens: 30000
  raw_tokens: 60000
  tasks: 3
  confidence: med

must_haves:
  truths:
    - "Clicking the FOREGROUND square OR the BACKGROUND square in the Studio left tool rail opens ONE mini color-picker callout anchored just right of the swatch — bordered panel with an arrow shape pointing back at the two squares. The background click opens the picker targeting the background swatch; the old promote-background-to-foreground click behavior and its store method are removed with zero references left in app/src [HEAD=5 EXPECT=0] (D-fzs-01)."
    - "The callout is a miniature of the Color tab: an HSV canvas box (~160x110) with a saturation/value cursor and a hue strip with a hue cursor, reusing the shipped Color-tab drawing law and cursor classes; NO hex input, NO palette grid, NO recent/favorite state, nothing persisted (D-fzs-02)."
    - "Press-drag on the box applies the color LIVE: FG target writes paintStore.setForeground + onActiveColorChanged (brush color follows, the same seam the Color tab uses); BG target writes ONLY the new idempotent paintStore.setBackground — brush color, settings.color, and the foreground swatch never move on a BG pick (D-fzs-04)."
    - "Releasing the pointer on the box selects the displayed color and auto-CLOSES the callout; dragging and releasing on the hue strip never closes it (D-fzs-03)."
    - "Outside-click (capture-phase pointerdown, listener mounted only while the callout is open, ignoring the callout itself and the swatch host) closes it, and the corner X button closes it; clicking the OTHER square while open switches the target in place, re-seeding the picker with that target's current color (keyed remount); every close path keeps the live-applied color (D-fzs-03/D-fzs-05)."
    - "paintStore.setBackground(color) is a compare-then-write idempotent session-only setter following the setForeground precedent (same color = zero writes, no persistence, no brushColor touch); the focused vitest suite and app typecheck pin every automated claim. Layout, arrow geometry, and palette are live-UAT territory — NO UI/CSS contract tests (project rule)."
    - "Studio live UAT (human, PENDING in the SUMMARY, never claimed as passed): both squares open the callout with the arrow pointing at them; drag/release on the box picks and closes; hue drag/release stays open; outside click and X close; FG picks move the brush color; BG picks change only the background square; X-swap and D-reset still work."
  artifacts:
    - app/src/components/sidebar/MiniColorPickerPopover.tsx
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/stores/paintStore.ts
    - app/src/stores/paintStore.fgBg.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
  key_links:
    - from: app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
      to: app/src/components/sidebar/MiniColorPickerPopover.tsx
      via: "the host's `pickerTarget` useSignal ('fg' | 'bg' | null) opens the target-keyed popover (`key={pickerTarget.value}` forces a re-seed remount when the clicked square changes); the host's handlePickerColor routes FG picks through paintStore.setForeground + onActiveColorChanged and BG picks through paintStore.setBackground"
    - from: app/src/components/sidebar/MiniColorPickerPopover.tsx
      to: app/src/lib/colorUtils.ts
      via: "hexToRgba -> rgbToHsv seeds the picker at open; hsvToRgb -> rgbaToHex emits every live color during box and hue drags — the RightPanelColorTab conversion law, no new color math"
    - from: app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "onActiveColorChanged is the Studio's handleActiveColorChanged seam (compare-then-write settings.color, ~line 2755) already plumbed through toolRailPropsMemo (~line 7719) and the rail — FG picks ride it; BG picks NEVER call it"
    - from: app/src/components/physic-paint/physicsPaintStudio.css
      to: app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
      via: ".physics-paint-mini-color-popover is absolutely positioned against the swatch host's Tailwind `relative` container (left: calc(100% + 12px), top: 50%, translateY(-50%), z-index 80) with a ::before rotated-square arrow whose two outward borders continue the panel border, pointing at the squares"
---

<objective>
In the Studio, clicking the foreground OR background square of the left-rail FG/BG swatch opens a mini color-picker callout anchored beside the swatch: a miniature of the Color-tab selector (HSV box + hue strip + corner close X, no hex/palette), live-applying color while dragging, auto-closing on box release, never closing on hue release, closing on outside click or the X, and targeting the foreground brush color or the background swatch color depending on which square was clicked.

Purpose: the user's request — "a mini swatch/picker color modal which opens when I click on color Foreground or Background in left sidebar tools... like a mini color selector from color tab... when I release, it selects the color and the modal auto-closes... Changing color on hue zone does not close the modal. Click out of the modal closes it, and modal has too a close button at corner". The background click's old seek-and-promote behavior is explicitly REPLACED by picker-open targeting the background swatch.

Output: a new MiniColorPickerPopover component, the rewired ForegroundBackgroundSwatch host (open-target signal, stable callbacks, keyed remount), paintStore.setBackground (idempotent), the promote method removed with its test case, the callout CSS block (panel + arrow + corner X, Studio popover palette), and green focused suite + typecheck. Visual validation is user-side (live UAT); no dev server, pnpm only, `vitest run` only.

Source audit (all items COVERED):
- GOAL (user description above: open on FG/BG click, callout shape near the swatch, mini Color-tab surface, drag/release selects + closes, hue never closes, outside/× close, corner close button) — Tasks 2-3; decision trace D-fzs-01..05. COVERED.
- REQ (261210-fzs: one focused quick) — all tasks; requirements frontmatter. COVERED.
- RESEARCH (no external research needed: every library is in-tree — @preact/signals useSignal, preact/hooks, lucide-preact X, colorUtils; the efx-preact-reactivity skill is mandatory discipline) — Task 1-3 actions cite it. COVERED.
- CONTEXT (orchestrator-verified seams: swatch component, rail render, Color-tab pattern, paintStore block, Studio color seam, CSS palette; no CONTEXT.md — sane-defaults trace D-fzs-01..07 below) — Decision trace. COVERED.
- Excluded (never planned): Escape-to-close (not in the user spec; avoids racing Studio Escape routing), hex input / palette / recent colors in the mini picker (user asked "mini"), persistence of swatch colors (session-only law), floatingSheetStack wiring (the callout is NOT a floating sheet), any Color-tab/rail/engine change.
</objective>

Assumptions (explicit per the quick-task sane-defaults mandate):
- D-fzs-01 (targets): both squares open the picker — FG square targets foregroundColor, BG square targets backgroundColorSwatch; the BG promote behavior is retired (user explicit).
- D-fzs-02 (mini scope): HSV box + hue strip + corner X only; same conversion and drawing law as RightPanelColorTab; no hex field, no palette grid, no favorites.
- D-fzs-03 (close semantics): box pointerup closes (the release IS the selection); hue pointerup never closes; outside capture-phase pointerdown closes; the X closes; all close paths keep the live-applied color because writes happen continuously during the drag, not at close.
- D-fzs-04 (color seams): FG pick = `paintStore.setForeground(color)` + `onActiveColorChanged?.(color)` (both idempotent — the same pair the Color tab drives, Studio ~line 8044); BG pick = `paintStore.setBackground(color)` ONLY — never onActiveColorChanged, never brushColor.
- D-fzs-05 (signal discipline): open target is a host `useSignal` (NO useState); `closePicker`/`handlePickerColor` are `useCallback`-stable so the popover's outside-click effect dependency is identity-stable; the window listener is registered only while the popover is mounted and removed on cleanup; popover remounts via `key` on target change so its internal HSV state re-seeds from the clicked target; no signal writes in render.
- D-fzs-06 (store hygiene): setBackground is compare-then-write idempotent like setForeground; the promote method (whose only production caller is the BG square) and its tests are deleted — clean break, zero references.
- D-fzs-07 (style): callout matches the Studio popover palette — panel `rgba(24,26,30,0.96)`, border `1px rgba(255,255,255,0.12)`, radius 10, texture-menu shadow, `z-index: 80`; arrow is a `::before` rotated square with matching background and left/bottom borders; reuses the shipped `.physics-paint-color-cursor` / `.physics-paint-hue-strip` / `.physics-paint-hue-cursor` classes.

Decision trace:
- D-fzs-01 both squares open, promote retired — Task 2 (fg open), Task 3 (bg open + promote removal).
- D-fzs-02 mini surface — Task 2 (popover component).
- D-fzs-03 close semantics — Task 2 (box/hue/X/outside handlers).
- D-fzs-04 color seams — Task 1 (setter), Task 2 (routing, FG + BG branches).
- D-fzs-05 signal discipline — Task 2 (useSignal target, useCallback deps, mounted-only listener, keyed remount).
- D-fzs-06 store hygiene + removal — Task 1 (add), Task 3 (remove + tests).
- D-fzs-07 callout style — Task 2 (CSS block).

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md

# Read once each (patterns to mirror, not to re-derive):
@app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
@app/src/components/physic-paint/view/RightPanelColorTab.tsx
@app/src/components/physic-paint/view/PhysicsPaintTextureMenu.tsx
@app/src/stores/paintStore.ts
@app/src/stores/paintStore.fgBg.test.ts
@app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
@app/src/components/physic-paint/physicsPaintStudio.css
@app/src/lib/colorUtils.ts

# Skill discipline:
# - Skill('efx-preact-reactivity'): useSignal for component state (no useState), useCallback-stable
#   deps for effects, compare-then-write store setters, listener only while mounted, no signal
#   writes in render, no image-decode paths (canvas gradient fills only).
# - Skill('efx-studio-paint'): the picker changes what the brush paints only through the EXISTING
#   color seam (settings.color / setForeground); no engine, shader, or paint-law file is touched.

# Live facts verified 2026-12-10 (re-verify if the tree moved):
# - The promote method `setActiveFromBackground` has exactly 5 references in app/src today:
#   paintStore.ts:615 (definition), ForegroundBackgroundSwatch.tsx:41 (its only production
#   caller), paintStore.fgBg.test.ts:66,67,101 (test title + 2 calls). Baseline [HEAD=5 EXPECT=0].
# - paintStore has NO setBackground today (the Studio's destructured `setBackground` at
#   PhysicsPaintStudio.tsx ~2747 is an unrelated engine-scoped action; no collision).
# - paintStore.fgBg.test.ts stubs projectStore + brushP5Adapter + paintPreferences and calls
#   paintStore.reset() per test — the new setter tests reuse that harness unchanged.
# - The swatch is rendered ONLY by the Studio rail: PhysicsPaintToolRail.tsx ~279 inside a
#   `<div style={{marginTop:'8px'}}>`; onActiveColorChanged flows from PhysicsPaintStudio.tsx
#   ~7719 (toolRailPropsMemo, identity-stable handleActiveColorChanged) — no rail/prop change
#   is needed by this plan.
# - Tailwind v4 is imported in app/src/index.css line 1, so the swatch container's `relative`
#   class really positions (the shipped absolute squares prove it); the popover's absolute
#   anchoring to that container works. `.physics-paint-tool-rail` has no overflow clipping; the
#   studio root is overflow:hidden but the callout stays inside it.
# - RightPanelColorTab drag pattern: onPointerDown -> setPointerCapture + apply; onPointerMove
#   while a ref flag; onPointerUp clears the flag (and emits the commit). The hue-strip and
#   cursor classes (.physics-paint-hue-strip / -hue-cursor / -color-cursor) are generic and
#   reused verbatim by the mini surface.
# - colorUtils: hexToRgba (3/6/8-digit hex), rgbaToHex, rgbToHsv and hsvToRgb all use h/s/v in
#   0..1 — exactly the Color tab's percentages contract.
# - No test imports ForegroundBackgroundSwatch; no colorUtils unit test exists. UI/CSS contract
#   tests are forbidden (feedback_no_ui_css_tests) — typecheck + store suite are the automated
#   gates, geometry/palette are live-UAT.
# - Keep changes scoped: no Color-tab refactor, no rail change, no floatingSheetStack wiring.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: paintStore.setBackground — idempotent background setter (test-first)</name>
  <files>
    app/src/stores/paintStore.ts
    app/src/stores/paintStore.fgBg.test.ts
  </files>
  <behavior>
    - Test 1: setBackground('#ff0000') writes backgroundColorSwatch to '#ff0000' and leaves foregroundColor at its pre-call value and brushColor unchanged (the picker-pick-targets-one-slot law).
    - Test 2: with the background already '#ff0000', setBackground('#ff0000') is a no-op — compare-then-write guard, the signal keeps its value (mirrors the setForeground idempotence test).
    - Test 3: swatch actions including setBackground never persist — saveBrushColor is not called (extend the existing persistence test's action list).
    - All existing tests keep passing unchanged (setForeground, swap, reset, promote test still green at this task boundary).
  </behavior>
  <action>
    Write the failing assertions FIRST (RED — the suite fails because the method does not exist), then implement to GREEN.

    (a) In paintStore.fgBg.test.ts, inside the existing describe: add the setBackground tests (behavior 1-2 above) and add a setBackground call to the non-persist action list in the existing persistence test. Reuse the existing mock harness verbatim — no new mocks.

    (b) In paintStore.ts, add `setBackground(color: string): void` to the paintStore object immediately after `setForeground` (the fg/bg swatch block, ~line 585): compare-then-write guard `if (backgroundColorSwatch.peek() === color) return;` then `backgroundColorSwatch.value = color;`. Session-only — never persisted, never touches brushColor, foregroundColor, or FX (comment cites D-fzs-04/D-fzs-06 and the idempotent-setter rule). Do NOT touch `setActiveFromBackground` in this task — it still has a caller until Task 3, so every intermediate state stays typecheck-green.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    paintStore.setBackground exists with the compare-then-write guard; the focused suite pins its three behaviors alongside the untouched existing tests; app typecheck is green.
  </done>
</task>

<task type="tracer">
  <name>Task 2: Mini picker end-to-end on the FG square — open beside the swatch, live drag, release closes</name>
  <files>
    app/src/components/sidebar/MiniColorPickerPopover.tsx (new)
    app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    app/src/components/physic-paint/physicsPaintStudio.css
  </files>
  <action>
    Wire ONE path end-to-end: click FG square -> callout anchored at the swatch -> drag applies the brush color live -> box release closes -> hue/outside/X paths behave per spec.

    (a) NEW app/src/components/sidebar/MiniColorPickerPopover.tsx — the mini surface. Export `type MiniColorPickerTarget = 'fg' | 'bg'` and `MiniColorPickerPopover({ target, initialColor, onColorChange, onClose })`. Interior:
    - Local state: `const hsv = useSignal(hsvFromHex(initialColor))` via a small `hsvFromHex` helper (hexToRgba -> rgbToHsv). useSignal keeps the FIRST value; the host's target-keyed remount is what re-seeds across squares (comment this).
    - Refs: rootRef, canvasRef, hueRef, draggingBox, draggingHue (booleans — the Color-tab pattern).
    - Canvas box: `<canvas width={160} height={110} class="physics-paint-mini-color-box">` inside `.physics-paint-mini-color-box-wrap`; a `useEffect` on `hsv.value.h` redraws exactly like RightPanelColorTab (~lines 78-95): fill `hsvToRgb(h,1,1)`, white-gradient horizontally, black-gradient vertically. Reuse `.physics-paint-color-cursor` for the s/v cursor (left s*100%, top (1-v)*100%, backgroundColor = current hex).
    - Box drag: onPointerDown sets draggingBox + setPointerCapture + applies the pointer position; onPointerMove updates s/v (keeping h) while dragging; onPointerUp clears the flag AND calls onClose() — the release IS the selection close (D-fzs-03). A plain click also picks-and-closes via the same up handler.
    - Hue strip: a `.physics-paint-hue-strip` div with `aria-label="Hue"`, same capture pattern, pointerup clears the flag and NEVER closes; reuse `.physics-paint-hue-cursor` positioned at h*100%.
    - One emit law used by both drags: compute `hsvToRgb(next.h, next.s, next.v)` -> `rgbaToHex`, write the hsv signal, call `onColorChange(hex)`.
    - Corner close: a `.physics-paint-mini-color-close` button with the lucide-preact `X` icon (size 12), `onClick={onClose}`, title/aria-label "Close" — top-right corner.
    - Outside-click: while mounted (the popover only mounts while open), register `window.addEventListener('pointerdown', handler, true)`; ignore targets inside rootRef and inside `[data-fg-bg-swatch-host]` (the host owns its own target switch); otherwise onClose(); cleanup removes the listener. Effect dep is `[onClose]` — the host supplies a useCallback-stable callback (D-fzs-05).
    - Root: `role="dialog"`, `aria-label` = 'Foreground color picker' / 'Background color picker' by target, `data-testid="fg-bg-mini-picker"`, class `physics-paint-mini-color-popover`, ref rootRef. Do NOT add Escape handling (out of spec — avoids racing Studio Escape routing).

    (b) Rewire app/src/components/sidebar/ForegroundBackgroundSwatch.tsx:
    - Imports: `useCallback` (preact/hooks), `useSignal` (@preact/signals), the popover + type.
    - `const pickerTarget = useSignal<MiniColorPickerTarget | null>(null);`
    - `const closePicker = useCallback(() => { pickerTarget.value = null; }, [pickerTarget]);` — stable for the listener dep.
    - `const handlePickerColor = useCallback((color: string) => { if (pickerTarget.peek() === 'fg') { paintStore.setForeground(color); onActiveColorChanged?.(color); } else if (pickerTarget.peek() === 'bg') { paintStore.setBackground(color); } }, [pickerTarget, onActiveColorChanged]);` — FG rides the Color-tab seam (D-fzs-04); the 'bg' branch is in place now and becomes reachable in Task 3.
    - FG square onClick -> `pickerTarget.value = 'fg'` (remove the old no-op onActiveColorChanged refresh read). BG square keeps its CURRENT onClick in this task (Task 3 rewires it).
    - Add `data-fg-bg-swatch-host` to the 34x34 container div; render, inside it: `{pickerTarget.value !== null && <MiniColorPickerPopover key={pickerTarget.value} target={pickerTarget.value} initialColor={pickerTarget.value === 'fg' ? fg : bg} onColorChange={handlePickerColor} onClose={closePicker} />}` — the key forces the re-seed remount when the clicked square changes.
    - Keep both squares' styling/borders/comments; the container's Tailwind `relative` class anchors the popover (verified).

    (c) Append the CSS block to app/src/components/physic-paint/physicsPaintStudio.css after `.physics-paint-hue-cursor` (~line 1787), palette per D-fzs-07:
    - `.physics-paint-mini-color-popover`: position absolute; left calc(100% + 12px); top 50%; transform translateY(-50%); z-index 80; width 176px; padding 8px; border 1px solid rgba(255,255,255,0.12); border-radius 10px; background rgba(24,26,30,0.96); box-shadow 0 16px 40px rgba(0,0,0,0.55).
    - `::before` arrow: content ''; position absolute; left -6px; top calc(50% - 5px); width/height 10px; transform rotate(45deg); matching background; border-left + border-bottom 1px solid rgba(255,255,255,0.12) — the two outward edges continue the panel border, pointing at the squares.
    - `.physics-paint-mini-color-box-wrap`: position relative; height 110px; border-radius 6px; overflow hidden. `.physics-paint-mini-color-box`: display block; width/height 100%; cursor crosshair.
    - `.physics-paint-mini-color-popover .physics-paint-hue-strip { margin-top: 8px; }`.
    - `.physics-paint-mini-color-close`: position absolute; top 2px; right 2px; z-index 1; 16x16 inline-flex centered; border none; border-radius 4px; background rgba(0,0,0,0.35); color #f4f7fa; cursor pointer; plus a hover background rgba(255,255,255,0.14).
    - No floatingSheetStack / portal wiring — the callout lives in normal flow inside the rail's subtree.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts</automated>
  </verify>
  <done>
    Clicking the FG square renders the bordered callout to its right with the left-pointing arrow, the 160x110 HSV canvas + reused hue strip + corner X; box drags apply the brush color live through setForeground + onActiveColorChanged and a box release closes the callout; hue drags/releases never close it; outside pointerdown and the X close it; every close path keeps the applied color; the outside listener exists only while the callout is mounted; typecheck and the focused store suite are green. Live visuals remain user-side UAT.
  </done>
</task>

<task type="auto">
  <name>Task 3: Background target — the BG square opens the picker; retire the promote behavior</name>
  <files>
    app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    app/src/stores/paintStore.ts
    app/src/stores/paintStore.fgBg.test.ts
  </files>
  <action>
    <!-- planner-discipline-allow: setActiveFromBackground -->
    (a) ForegroundBackgroundSwatch.tsx — BG square onClick -> `pickerTarget.value = 'bg'`; delete the old promote call and its onActiveColorChanged refresh read. BG live picks already route through the Task-2 handlePickerColor 'bg' branch: ONLY paintStore.setBackground runs — brush color, settings.color, and the foreground square never move on a BG pick (D-fzs-04; comment this guarantee). Update both square titles to describe the new click (open the mini color picker) while keeping the D-reset / X-swap hints accurate.

    (b) paintStore.ts — delete the store's promote-background-to-front method and its docblock (the exact symbol is pinned by this plan's removal gate; its ONLY production caller was the BG square's old click). Keep swapFgBg and resetFgBg (the X and D shortcuts in physicsPaintStudioKeyboard.ts use them — untouched).

    (c) paintStore.fgBg.test.ts — delete the promote test case (title + body, ~lines 66-71) and remove the promote call from the persistence test's action list (~line 101). The Task-1 setBackground tests and every other test stay green.

    (d) Run the final scoped chain (verify block) and record the removal-gate result in the SUMMARY with the baseline [HEAD=5 EXPECT=0].
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts && pnpm --dir app run typecheck && test "$(grep -rn 'setActiveFromBackground' app/src | wc -l)" -eq 0</automated>
  </verify>
  <done>
    Both squares open the mini picker — FG targets the brush color (setForeground + onActiveColorChanged), BG targets only the background swatch (setBackground; the handler branch never calls onActiveColorChanged); the promote method and its tests are deleted with zero references left in app/src [HEAD=5 EXPECT=0]; X-swap and D-reset shortcuts still compile and pass typecheck; the focused suite and typecheck are green.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer/touch gestures -> popover handlers | untrusted gesture input (any pointer, any device) crosses into color writes; handled in event handlers only, never in render |
| popover -> paintStore | color writes cross into session state; routed through idempotent setters (setForeground / setBackground), never persistence |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261210-FZS-01 | Tampering | box/hue drag handlers (MiniColorPickerPopover.tsx) | low | accept | mirrors the shipped RightPanelColorTab capture pattern (setPointerCapture + boolean refs + apply-on-move); worst case of a missed up is a stale flag cleared by the next pointerdown, no state corruption |
| T-261210-FZS-02 | Denial of service | outside-click effect + live color writes | low | mitigate | listener registered only while the callout is mounted, removed on cleanup; `onClose`/`onColorChange` are useCallback-stable (no effect re-fire per render); every write path is compare-then-write (setForeground/setBackground idempotent, handleActiveColorChanged compares) so a drag can never drive a render loop |
| T-261210-FZS-03 | Tampering | BG color routing | low | mitigate | ONE routing point (handlePickerColor): the 'bg' branch calls paintStore.setBackground only — onActiveColorChanged is structurally unreachable for BG picks, so a background pick can never alter the brush color |
| T-261210-FZS-04 | Information disclosure | popover state | low | accept | session-only UI state; no new data surface, no persistence, no network/file IO |
| T-261210-FZS-SC | Tampering | package installs | high | mitigate | no dependency is added by this plan (lucide-preact/@preact/signals already in app/package.json); any install during execution requires the package-legitimacy gate + blocking human checkpoint |
</threat_model>

<verification>
1. Focused automated chain: `pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts && pnpm --dir app run typecheck` — green (Task 3 repeats it with the removal gate).
2. Removal gate: `test "$(grep -rn 'setActiveFromBackground' app/src | wc -l)" -eq 0` [HEAD=5 EXPECT=0] — the promote method, its swatch call, and both test references are gone; typecheck proves no caller survived.
3. No UI/CSS contract tests (project rule): callout position, arrow geometry, and palette are live-UAT territory; automated coverage is the store setter suite + typecheck by design.
4. No engine, shader, paint-law, rail, Color-tab, or floatingSheetStack file is modified (files_modified is the complete scope).
5. Live UAT (user-side, pending — never claim passed): in the Studio —
   - click the FG square: callout opens right of the swatch with the arrow pointing at the squares;
   - click the BG square: same callout, targeting the background color;
   - drag on the HSV box: color updates live (FG: brush color follows; BG: only the background square's color changes); release on the box: color selected, callout auto-closes;
   - drag and release on the hue strip: color updates, callout STAYS open;
   - click outside the callout: it closes, color kept; click the corner X: it closes, color kept;
   - while open on FG, click the BG square: the picker switches target and re-seeds with the background color;
   - X-swap and D-reset (keyboard) still swap/reset the two squares as before.
</verification>

<success_criteria>
- Both rail squares open ONE mini color-picker callout anchored beside the swatch with a pointing arrow; the background click no longer promotes — the promote behavior is fully removed.
- The callout is the miniature Color-tab surface (HSV box + hue strip + corner X; no hex/palette/persistence) with live color, release-to-close on the box, hue-never-closes, outside-click and X close, target-switch while open, and colors kept on every close.
- FG picks ride the existing brush-color seam; BG picks write only the background swatch via the new idempotent setter — the brush color never moves on a BG pick.
- Focused vitest suite + app typecheck green; removal gate at zero [HEAD=5 EXPECT=0]; no out-of-scope file touched; SUMMARY records UAT as pending.
</success_criteria>

<output>
Create `.planning/quick/261210-fzs-in-studio-add-a-mini-swatch-picker-color/261210-fzs-SUMMARY.md` when done (English; list files changed, commands run with results, the removal-gate outcome, and the pending user-side UAT checklist; never mark UAT done).
</output>
