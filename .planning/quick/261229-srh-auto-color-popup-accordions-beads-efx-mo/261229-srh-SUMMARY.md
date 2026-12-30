---
phase: 261229-srh-auto-color-popup-accordions-beads-efx-mo
plan: 01
subsystem: paint-engine
tags: [auto-color-dropdown, accordion-popup, mini-color-picker, manual-color-seam, studio-bar, skill-doc]

requires:
  - phase: 261229-orb
    provides: "three-tab 280 px Auto-color dropdown (Auto color | Photo reveal | Photo spray), trigger click = open/close menu only, Photo opacity row + Default reset, is-photo-spray cue"
  - phase: 261229-m9x
    provides: "Photo spray mode + sliders (dabs / spread / size / rotation / opacity jitter), aquarellePhotoTips"
  - phase: 261229-fu7
    provides: "photoTips bag + tipColors pair (Photo spray)"
  - phase: 261218-qrc
    provides: "the canvas action stack seat + the PhysicsPaintAutoColorButton mini dropdown"
  - phase: 261210-fzs
    provides: "MiniColorPickerPopover (the rail swatch mini HSV picker)"
provides:
  - "Four-accordion Auto-color popup (288 px menu, radius 12): one `.physics-paint-auto-color-accordions` card (#1a222c, border #2a3540, radius 10) holding Color | Auto color | Photo reveal | Photo spray (data-accordion / data-open, aria-expanded 36 px summaries, 14 px leads, 12 px ChevronDown rotate 180deg, 0fr->1fr 220 ms grid panels); no role=tablist / role=tab / role=tabpanel remains"
  - "Activation + collapse laws: opening an accordion activates its mode (Color -> deactivateAquarelleAutoColorForManualPick, Auto color -> setAquarelleAutoColorEnabled(true) + persist, Photo reveal -> setAquarellePhotoRevealEnabled(true), Photo spray -> setAquarellePhotoSprayEnabled(true)); clicking the open accordion collapses it via the transient aquarelleAutoColorAccordionCollapsed signal (reset inside setAquarelleAutoColorMenuOpen(true) before the compare-then-write early return); aquarelleAccordionIdForColorMode maps the mode to the accordion id"
  - "Panel content: Sample size / Sample source captions + equal-segment tracks (active #365ed6); studioBar on all 8 SliderSteppers; full-width 28 px Default reset (Photo reveal + Photo spray shared); spray accordion native-disabled gate (sprayAccordionDisabled); segmented option clicks keep the menu open"
  - "MiniColorPickerBody extraction (MiniColorPickerPopover API unchanged, ForegroundBackgroundSwatch untouched): the Color accordion hosts the live HSV box (116 px, radius 8) + hue strip; a pick sets paintStore.setForeground and calls onManualColorChange"
  - "onManualColorChange threaded PhysicsPaintStudio viewModel (onManualColorChange: handleManualColorChanged) -> PhysicsPaintStudioView -> PhysicsPaintCanvasActionStack -> PhysicsPaintAutoColorButton"
  - "Five skill docs updated to the four-accordion 288 px popup law (no tab-era wording left); full gate chain green (two tolerated pre-existing failures aside)"
affects: [app aquarelleAutoColor, PhysicsPaintAutoColorButton + test, MiniColorPickerPopover, physicsPaintStudio.css, PhysicsPaintStudio, PhysicsPaintStudioView, PhysicsPaintCanvasActionStack + test, PhysicsPaintStudio.test, skill docs efx-paint-auto-color + efx-paint-photo-placement + efx-paint-solid-bristle (+ references/photo-tips.md) + efx-studio-paint]

actuals:
  tokens: 251000
  basis: touched
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "Accordion card idiom (reused from the Photo Reference modal): one group card (#1a222c, #2a3540, radius 10) + sibling border-top roots + 36 px summaries + 0fr->1fr 220 ms grid panels; base CSS rules precede their [data-open='true'] overrides (cssBlock() in tests resolves the FIRST match)"
    - "Transient collapse derived from aquarelleColorMode(): expandedAccordion = collapsed === activeAccordion ? null : activeAccordion — no persisted payload change (persistAquarelleAutoColor keeps its 5 keys)"
    - "MiniColorPickerBody extraction: the popover keeps rootRef / outside-click capture / dialog root / X close and delegates the HSV surface; popover and Color accordion share one component"
    - "Manual colour seam: a live pick calls paintStore.setForeground(color) + onManualColorChange?.(color); the Studio handleManualColorChanged runs deactivateAquarelleAutoColorForManualPick + compare-then-write set once per pick"
    - "Renamed spray gate: sprayTabDisabled -> sprayAccordionDisabled (same formula: disabled || !sprayAvailable || activeTool === 'lift' || selectedTipId === null || !isSurfaceBristleResponseId(selectedTipId))"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/sidebar/MiniColorPickerPopover.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "No persisted payload change — the collapse is transient: aquarelleAutoColorAccordionCollapsed is a session-only signal (never hydrated, never persisted); persistAquarelleAutoColor keeps exactly its 5 keys (enabled, gridPx, source, resamplePx, photoRevealOpacity); aquarelleColorMode(), the four colour-mode signals, their exclusivity setters and bare R are untouched."
  - "The collapse reset sits inside setAquarelleAutoColorMenuOpen(next) when next=true BEFORE the compare-then-write early return, so re-asserting open while already open still clears the collapse; the existing menuOpen notify counts stay true->+1, true again->+0, false->+1 and closing leaves the collapse."
  - "Accordion click law: clicking an inactive summary clears the collapse then activates its mode; clicking the active accordion toggles collapsed (collapsed === id ? null : id) and never changes the mode; the trigger click, trigger cues/titles and the open-state listener effect stay byte-identical."
  - "MiniColorPickerBody extraction keeps the popover module API identical: MiniColorPickerTarget + MiniColorPickerPopover stay exported (ForegroundBackgroundSwatch.test.ts mocks that module); MiniColorPickerPopover delegates the HSV surface to the new MiniColorPickerBody."
  - "Studio manual-colour seam reused unchanged: onManualColorChange: handleManualColorChanged (the existing useCallback — deactivateAquarelleAutoColorForManualPick + compare-then-write set) threaded through the view and the ActionStack; the Color panel calls paintStore.setForeground(color) + onManualColorChange?.(color) per live pick."
  - "288 px menu (radius 12) + full-width 28 px Default reset: the base reset rule was split into the geometry reset (unchanged 24 px) and the auto-color reset (width 100%; height 28 px; padding 0 10px); shared hover/focus-visible/disabled selector lists kept."
  - "studioBar on all 8 SliderSteppers (Re-sample, two Photo opacity rows, five spray rows); segmented option clicks DROP setAquarelleAutoColorMenuOpen(false) so the menu stays open."

patterns-established:
  - "Accordion state = one signal (active id derived from aquarelleColorMode()) + one transient collapsed id; the expanded id is derived (collapsed === active ? null : active) — no duplicate open flags."
  - "Extracting a picker surface keeps the popover shell (outside-click, close on box release, hue release never closes) around one reusable MiniColorPickerBody."

requirements-completed: [srh-01, srh-02, srh-03, srh-04, srh-05, srh-06]

coverage:
  - id: D1
    description: "Accordion structure + design tokens: `.physics-paint-auto-color-accordions` card (#1a222c, border #2a3540, radius 10) holding four roots Color | Auto color | Photo reveal | Photo spray (data-accordion, data-open, aria-expanded 36 px summaries, 14 px leads, 12 px ChevronDown, grid 0fr->1fr 220 ms); 288 px menu radius 12; Color hex meta while collapsed; no tab roles/classes left"
    requirement: srh-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (accordion helpers, four roots order, width 288 px pin, CSS tokens pins, negative tab ARIA/class pins; 43 tests)"
        status: pass
    human_judgment: true
    rationale: "The 288 px menu + accordion card look (pen.dev credit tokens, spacing, chevron rotate) is the artist's live UAT — APPROVED (artist) 2026-12-30."
  - id: D2
    description: "Activation + collapse laws: opening an accordion activates its mode; clicking the open accordion collapses it (mode stays) via transient aquarelleAutoColorAccordionCollapsed reset inside setAquarelleAutoColorMenuOpen(true); aquarelleAccordionIdForColorMode mapping; segmented clicks keep the menu open; spray native-disable gate"
    requirement: srh-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (aquarelleAutoColorAccordionCollapsed describe, 4 tests: defaults/compare-then-write, mapping, open reset, never hydrated) + PhysicsPaintAutoColorButton.test.ts (collapse + open-reset + activation click tests)"
        status: pass
    human_judgment: true
    rationale: "Live accordion open/collapse feel and mode activation across the four accordions are the artist's live UAT — APPROVED (artist) 2026-12-30."
  - id: D3
    description: "Panel content: Sample size / Sample source captions + equal-segment tracks (active #365ed6) + Re-sample; Photo reveal (Photo opacity + full-width 28 px Default); Photo spray (five sliders + shared Photo opacity + Default); Color (MiniColorPickerBody HSV box 116 px radius 8 + hue strip); studioBar on all 8 SliderSteppers"
    requirement: srh-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (captions, aria-labels, tracked segments, studioBar pins on all 8 SliderSteppers, Default reset CSS pins)"
        status: pass
    human_judgment: true
    rationale: "The studioBar sliders and full-width Default look in the reveal/spray panels is the artist's live UAT — APPROVED (artist) 2026-12-30."
  - id: D4
    description: "MiniColorPickerBody extraction (popover API unchanged) + Color live-pick seam threaded Studio -> view -> ActionStack -> button (onManualColorChange: handleManualColorChanged)"
    requirement: srh-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (Color panel MiniColorPickerBody + live-pick seam) + PhysicsPaintStudio.test.ts (261229-srh onManualColorChange thread describe) + PhysicsPaintCanvasActionStack.test.ts (stack threads onManualColorChange onto children[4])"
        status: pass
    human_judgment: true
    rationale: "That a live mini-palette pick paints the foreground and turns Auto-color OFF in the live app is the artist's live UAT — APPROVED (artist) 2026-12-30."
  - id: D5
    description: "Test reconciliation: rewritten accordion pins, collapse/open-reset/Color live-pick pins, thread pins; aquarelleColorPicker.test.ts source pins and ForegroundBackgroundSwatch.test.ts stay green"
    requirement: srh-05
    verification:
      - kind: unit
        ref: "targeted re-run: 4 files 166 passed (Task 1: aquarelleAutoColor 40, PhysicsPaintAutoColorButton 43, ForegroundBackgroundSwatch 10, aquarelleColorPicker 73); 3 files 562 passed (Task 2: PhysicsPaintStudio 540, PhysicsPaintCanvasActionStack 15, PhysicsPaintStudioView 7)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Five skill files updated to the four-accordion 288 px popup (efx-paint-auto-color, efx-paint-photo-placement, efx-paint-solid-bristle + references/photo-tips.md, efx-studio-paint); no tab-era wording left"
    requirement: srh-06
    verification:
      - kind: other
        ref: "grep over the five skill files for three-tab | tablist | role=tab | tabpanel | 280 px | sprayTabDisabled | Photo reveal tab | Photo spray tab -> no matches"
        status: pass
    human_judgment: false
  - id: D7
    description: "Full gate chain (app tsc --noEmit + full app vitest run with only the two tolerated pre-existing failures) + this SUMMARY"
    requirement: srh-06
    verification:
      - kind: other
        ref: "section 'Gate results' below — all PASS"
        status: pass
    human_judgment: false

duration: ~10min
completed: 2026-12-29
status: complete
plan_head_before: f17ebf101ec0762f82a18162c5d9c488f3e896a0
commits: 5
plan_head_after: 41adc944f37916094a02d9958b18f263609724a8
---

# Phase 261229-srh: Four-accordion Auto-color popup (Color | Auto color | Photo reveal | Photo spray) with live mini palette

**The Auto-color popup becomes one accordion card — Color first with the live HSV mini palette, then Auto color, Photo reveal, Photo spray — in a 288 px menu (radius 12), with accordion-mode activation, a transient collapse signal reset on menu open, studioBar sliders, a full-width Default reset and the Studio manual-colour seam threaded to the Color panel; five skill docs match.**

Contract: quick description `261229-srh` (artist follow-up: compact settings card in the Photo Reference accordion language, manual palette one glance away). Estimate (plan): ~48k tokens, 3 tasks, 17 files (incl. SUMMARY).

## Accomplishments

- **srh-01 — Accordion structure + design tokens** (`physicsPaintStudio.css`, `PhysicsPaintAutoColorButton.tsx`): `.physics-paint-auto-color-menu` width 288 px, border-radius 12 px; ONE `.physics-paint-auto-color-accordions` card (flex column, background #1a222c, border 1px solid #2a3540, border-radius 10 px, overflow hidden) holding four `.physics-paint-auto-color-accordion` roots in the fixed order Color | Auto color | Photo reveal | Photo spray (`data-accordion` = 'color' | 'auto' | 'reveal' | 'spray'; `data-open` = 'true' | 'false'; sibling border-top #2a3540). Each summary is a `physics-paint-auto-color-accordion-summary` button (36 px row, 12 px / 600 #7e8894 -> #ffffff when open, `aria-expanded`, hover #c6cfd8, focus-visible outline 2px #f5a623 offset -2px, disabled opacity 0.45) with a heading span (lead + label) and a trailing span (Color-only collapsed hex meta #6e7986 11px + 12 px `ChevronDown` rotating 180deg when open). Leads: Color 14 px `.physics-paint-auto-color-color-dot` in the current foreground; Auto color `Image` #f59e0b; Photo reveal `ImagePlus` #38bdf8; Photo spray `SprayCan` #a78bfa. Panels always mount (`.physics-paint-auto-color-accordion-panel` grid 0fr -> 1fr 220 ms, body min-height 0 overflow hidden, body-inner padding 2px 10px 10px). The tab strip CSS + every `role="tablist"` / `role="tab"` / `role="tabpanel"` / `aria-selected` / tab class removed; base `.physics-paint-options-tab` rules for other surfaces kept.
- **srh-02 — Activation + collapse laws** (`aquarelleAutoColor.ts`, `PhysicsPaintAutoColorButton.tsx`): `AutoColorAccordionId` type; transient `aquarelleAutoColorAccordionCollapsed` signal (never persisted, never hydrated) + compare-then-write `setAquarelleAutoColorAccordionCollapsed`; `aquarelleAccordionIdForColorMode(mode)` (photo -> 'reveal', spray -> 'spray', auto -> 'auto', else 'color'); `setAquarelleAutoColorMenuOpen(next)` starts with `if (next) setAquarelleAutoColorAccordionCollapsed(null);` BEFORE the compare-then-write early return (menuOpen notify counts unchanged). Component derives `activeAccordion` + `expandedAccordion = collapsed === activeAccordion ? null : activeAccordion`; summary click: active -> toggle collapsed (mode stays active), inactive -> clear collapse then activate ('color' -> `deactivateAquarelleAutoColorForManualPick()`, 'auto' -> `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()`, 'reveal' -> `setAquarellePhotoRevealEnabled(true)`, 'spray' -> `setAquarellePhotoSprayEnabled(true)`); `sprayTabDisabled` renamed `sprayAccordionDisabled` (same formula); segmented option clicks DROP `setAquarelleAutoColorMenuOpen(false)` (menu stays open); trigger button, `onTriggerClick`, open-state effect and every trigger cue/title byte-identical.
- **srh-03 — Panel content + studioBar + full-width Default** (`PhysicsPaintAutoColorButton.tsx`, `physicsPaintStudio.css`): Auto color panel — captions `Sample size` / `Sample source` over two `.physics-paint-auto-color-segmented-track` groups (`role="group"`, aria-label "Auto-color sample size" / "Auto-color sample source", equal segments flex 1 1 0, active #365ed6, dark track #141a21 radius 8) + Re-sample `SliderStepper`; Photo reveal panel — Photo opacity `SliderStepper` + full-width 28 px Default reset (`physics-paint-auto-color-photo-opacity-reset`, title "Follow the compositing opacity"); Photo spray panel — five spray `SliderStepper`s (`disabled={disabled || sprayAccordionDisabled}`) + the shared Photo opacity row + its Default reset; Color panel — inline `MiniColorPickerBody` (box-wrap override height 116 px radius 8). All 8 SliderSteppers pass `studioBar`. Base reset CSS split: geometry reset keeps `height: 24px`, auto-color reset gets `width: 100%; height: 28px; padding: 0 10px;`; shared hover / focus-visible / disabled selector lists unchanged.
- **srh-04 — MiniColorPickerBody extraction + manual-colour seam** (`MiniColorPickerPopover.tsx`, `PhysicsPaintStudio.tsx`, `PhysicsPaintStudioView.tsx`, `PhysicsPaintCanvasActionStack.tsx`, `PhysicsPaintAutoColorButton.tsx`): new exported `MiniColorPickerBody({ initialColor, onColorChange, onBoxRelease })` owns the `useSignal(hsvFromHex(initialColor))` draft, refs, dragging flags, hue drawing effect (`[hsv.value.h]` deps), emit/apply pointer handlers and returns the box-wrap + cursor then hue strip + cursor fragment (`onBoxRelease` on box pointerup; hue release never closes). `MiniColorPickerPopover` keeps rootRef, the outside-click capture effect (same exemptions), the dialog root, the X close button and renders `MiniColorPickerBody` with `onBoxRelease={onClose}`; module exports stay `MiniColorPickerTarget` + `MiniColorPickerPopover` + the new `MiniColorPickerBody`. Seam: `PhysicsPaintStudio` viewModel gains `onManualColorChange: handleManualColorChanged,` right after the `photoRevealFollowOpacity` IIFE; `PhysicsPaintStudioView` adds the prop, destructures `photoRevealFollowOpacity, onManualColorChange,` and passes `onManualColorChange={onManualColorChange}` to the stack; the stack forwards it to `<PhysicsPaintAutoColorButton ... onManualColorChange={onManualColorChange} />`; the Color panel's `onColorChange` calls `paintStore.setForeground(color)` + `onManualColorChange?.(color)`.
- **srh-05 — Tests**: `aquarelleAutoColor.test.ts` new `aquarelleAutoColorAccordionCollapsed (quick 261229-srh)` describe (4 tests: defaults/compare-then-write, mapping, open reset, never hydrated); `PhysicsPaintAutoColorButton.test.ts` rewritten to the accordion helpers/pins (43 tests: four roots order, 288 px + CSS token pins, negative tab ARIA/class pins, click tests keep menu open, collapse + open-reset + Color live-pick seam, studioBar pins on all 8 SliderSteppers); `PhysicsPaintStudio.test.ts` new `261229-srh onManualColorChange thread (Studio)` describe + `PhysicsPaintCanvasActionStack.test.ts` thread + view wiring pins; `aquarelleColorPicker.test.ts` (73) + `ForegroundBackgroundSwatch.test.ts` (10) stay green.
- **srh-06 — Skill docs + gates + SUMMARY**: `.claude/skills/efx-paint-auto-color/SKILL.md` + `.claude/skills/efx-paint-photo-placement/SKILL.md` rewritten to the four-accordion 288 px popup law (keywords, accordion bullet, Photo opacity row, seams table); `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/photo-tips.md` four-accordion wording + Photo spray accordion panel + `sprayAccordionDisabled`; `.claude/skills/efx-studio-paint/SKILL.md` keyword `288 px four-accordion menu` + accordion popup summary replacing the stale 261228-moi mode-switch sentence. No tab-era wording survives in the five files.

**New literals pinned:**

```ts
// app/src/components/physic-paint/view/aquarelleAutoColor.ts
export type AutoColorAccordionId = 'color' | 'auto' | 'reveal' | 'spray';
export const aquarelleAutoColorAccordionCollapsed = signal<AutoColorAccordionId | null>(null);
export function aquarelleAccordionIdForColorMode(mode: AquarelleColorMode): AutoColorAccordionId
export function setAquarelleAutoColorMenuOpen(next: boolean): void {
  if (next) setAquarelleAutoColorAccordionCollapsed(null);
  if (aquarelleAutoColorMenuOpen.peek() === next) return;
  aquarelleAutoColorMenuOpen.value = next;
}
```

**Record notes:** no persisted payload change; no codec rule change; no Roto schema change; no AQTL version bump; no persisted prefs key added (`persistAquarelleAutoColor` keeps its 5 keys: enabled, gridPx, source, resamplePx, photoRevealOpacity); `aquarelleAutoColorAccordionCollapsed` is session-only and never hydrated.

## Task Commits

Each task was committed atomically (code only; SUMMARY/PLAN left uncommitted for the orchestrator docs commit):

1. **Task 1 RED: four-accordion Auto color popup pins** — `40a9b71b4` (test) — 2 files (+686/−236)
2. **Task 1 GREEN: four-accordion Auto-color popup with Color mini palette** — `36f381d7c` (feat) — 5 files (+632/−304)
3. **Task 2 RED: onManualColorChange thread pins** — `a08074c5d` (test) — 2 files (+31/−0)
4. **Task 2 GREEN: thread onManualColorChange from Studio to Auto-color button** — `205d7f655` (feat) — 3 files (+12/−2)
5. **Task 3 docs: four-accordion Auto-color popup in five skill docs** — `41adc944f` (docs) — 5 files (+121/−86)

**Measured commits:** `git rev-list --count f17ebf101ec0762f82a18162c5d9c488f3e896a0..HEAD` = 5 — `plan_head_before` `f17ebf101ec0762f82a18162c5d9c488f3e896a0`, `plan_head_after` `41adc944f37916094a02d9958b18f263609724a8`.

## Gate results

TDD RED was observed before every GREEN:

- Task 1 RED (`40a9b71b4`): aquarelleAutoColor.test.ts 4 of 43 failed (new collapse/mapping pins against absent exports), PhysicsPaintAutoColorButton.test.ts rewritten accordion pins failed against the 3-tab component (2-file junit run: exit 1, 83 testcases, 35 failures) — `gsd-tools check tdd-red-evidence .gsd/tdd-evidence/261229-srh-01/record-task1-accordion.json --raw` returned `RED_EVIDENCE_OK`.
- Task 2 RED (`a08074c5d`): 3 of 555 tests failed (Studio viewModel pin, ActionStack vnode thread test, ActionStack view wiring pin); every pre-existing test passed — `gsd-tools check tdd-red-evidence .gsd/tdd-evidence/261229-srh-02/record-task2-thread.json --raw` returned `RED_EVIDENCE_OK`.

Task 3 automated verify chain (plan `<verify>`) — all PASS:

| Gate | Command | Result |
| --- | --- | --- |
| 1 app types | `pnpm --dir app exec tsc --noEmit` | PASS — exit 0, no type errors |
| 2 full app suite | `pnpm --dir app exec vitest run` | PASS within allow-list — Test Files 2 failed \| 533 passed \| 2 skipped (537); Tests 9 failed \| 11579 passed \| 1 skipped \| 96 todo (11685); only the two tolerated pre-existing files fail (`src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` 8, `src/lib/projectIoFailureDialog.test.ts` 1) |
| 3 Task 1 targeted re-run | `pnpm --dir app exec vitest run aquarelleAutoColor.test.ts PhysicsPaintAutoColorButton.test.ts ForegroundBackgroundSwatch.test.ts aquarelleColorPicker.test.ts` | PASS — 4 files, 166 passed (40 + 43 + 10 + 73) |
| 4 Task 2 targeted re-run | `pnpm --dir app exec vitest run PhysicsPaintStudio.test.ts PhysicsPaintCanvasActionStack.test.ts PhysicsPaintStudioView.test.ts` | PASS — 3 files, 562 passed (540 + 15 + 7) |
| 5 skill docs wording | grep over the five skill files for `three-tab\|tablist\|role=tab\|tabpanel\|280 px\|sprayTabDisabled\|Photo reveal tab\|Photo spray tab` | PASS — no matches |

## Files Created/Modified

**Created:** none.

**App (`app/src/components`):**
- `physic-paint/view/aquarelleAutoColor.ts` (+ `aquarelleAutoColor.test.ts`) — `AutoColorAccordionId`, `aquarelleAutoColorAccordionCollapsed`, `setAquarelleAutoColorAccordionCollapsed`, `aquarelleAccordionIdForColorMode`, open reset in `setAquarelleAutoColorMenuOpen`; new test describe (4 tests)
- `sidebar/MiniColorPickerPopover.tsx` — exported `MiniColorPickerBody`; popover delegates and keeps its API (outside-click, dialog root, X close, box-release close)
- `physic-paint/view/PhysicsPaintAutoColorButton.tsx` (+ test) — four-accordion menu body, activation + collapse click law, panel content (captions, segmented tracks, Photo opacity + Default, spray sliders, `MiniColorPickerBody` Color panel), `sprayAccordionDisabled`, `studioBar`; test rewritten to accordion pins
- `physic-paint/physicsPaintStudio.css` — menu 288 px radius 12; accordion block (card, summaries, chevron, grid panels, fields, captions, segmented track, mini color box-wrap override); deleted tab strip + `.physics-paint-segmented-row` menu rule; reset rule split (auto-color reset full-width 28 px)
- `physic-paint/PhysicsPaintStudio.tsx` — `onManualColorChange: handleManualColorChanged,` in the viewModel
- `physic-paint/view/PhysicsPaintStudioView.tsx` — `onManualColorChange` prop, destructure, pass to stack
- `physic-paint/view/PhysicsPaintCanvasActionStack.tsx` (+ test) — `onManualColorChange` prop + forward to `PhysicsPaintAutoColorButton`
- `physic-paint/PhysicsPaintStudio.test.ts` — `261229-srh onManualColorChange thread (Studio)` describe

**Skill docs (all five updated):**
- `.claude/skills/efx-paint-auto-color/SKILL.md` — keywords (288 px menu, accordion / aria-expanded / data-open / data-accordion, Color / Auto color / Photo reveal / Photo spray accordion, collapsed meta, MiniColorPickerBody, four-accordion dropdown), Photo spray third accordion heading, four-accordion bullet block, Photo opacity bullet (studioBar, full-width 28 px Default, shared spray row), Auto color accordion / bare R, seams row
- `.claude/skills/efx-paint-photo-placement/SKILL.md` — keywords (288 px menu, four-accordion dropdown, accordion, aria-expanded, data-open, Color accordion, Photo reveal accordion), Photo spray accordion bullet, four-accordion dropdown bullet block, Photo reveal accordion hosts row
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — description + router table row: four-accordion Auto-color dropdown (Color | Auto color | Photo reveal | Photo spray)
- `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` — colour-mode bullet (four-accordion), Photo spray accordion panel section (`data-accordion="spray"`, `data-open`, studioBar, `sprayAccordionDisabled`), seams row
- `.claude/skills/efx-studio-paint/SKILL.md` — keyword `288 px four-accordion menu`; stale mode-switch sentence replaced with the four-accordion popup summary

**Planning (uncommitted — orchestrator docs commit):**
- `.planning/quick/261229-srh-auto-color-popup-accordions-beads-efx-mo/261229-srh-SUMMARY.md` (this file)

## Decisions Made

- The collapse is transient: `aquarelleAutoColorAccordionCollapsed` is never persisted and never hydrated; `persistAquarelleAutoColor` keeps its exact 5 keys. The active accordion is derived from `aquarelleColorMode()` via `aquarelleAccordionIdForColorMode` and the expanded id is derived (`collapsed === active ? null : active`) — no duplicate open flags.
- The collapse reset sits inside `setAquarelleAutoColorMenuOpen(next)` when `next === true` BEFORE the compare-then-write early return, so re-asserting open while already open still clears the collapse; menuOpen notify counts unchanged.
- `MiniColorPickerBody` extraction keeps the popover API identical (ForegroundBackgroundSwatch untouched); the Color panel reuses the same HSV surface inline.
- The Studio's existing `handleManualColorChanged` useCallback is threaded unchanged as `onManualColorChange` — deactivate Auto-color (clears reveal + spray too) then compare-then-write set; the Color panel calls `paintStore.setForeground(color)` + `onManualColorChange?.(color)` per live pick.
- The menu is 288 px (radius 12) and the Default reset is full-width 28 px (base reset split so the geometry reset keeps 24 px); all 8 SliderSteppers pass `studioBar`; segmented option clicks keep the menu open.

## Deviations from Plan

1. **[Rule 1 - Bug] Test assertion prop-key fix inside Task 1 GREEN (`36f381d7c`)** — two lines in `PhysicsPaintAutoColorButton.test.ts` asserted `node.props?.ariaLabel === 'Auto-color sample size'` on the plain `<div class="physics-paint-auto-color-segmented-track">`; a DOM attribute `aria-label` lands in `props['aria-label']` (camelCase `ariaLabel` is SliderStepper's prop, not the div's). Fixed both lines to `node.props?.['aria-label']` so the sample-size/sample-source track assertion is real and the negative check is not vacuous. Test-only change.
2. **Doc-only alignment (`41adc944f`)**: `efx-studio-paint/SKILL.md` still carried a stale paragraph describing the retired 261228-moi two-position mode switch inside the Auto-color menu; replaced with the four-accordion popup summary (the plan asked to align body mentions of the popup — the stale sentence contradicted the accordion law). No other unrelated bullets touched.

## Issues Encountered

- The one test failure after the Task 1 GREEN implementation (line 1464 `props?.ariaLabel`) was fixed as deviation 1 above; re-ran: 4 files, 166 tests passed, tsc clean.
- None else — no blocking issue; no package install attempted.

## Pre-existing issues (not fixed)

- App vitest allow-list: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failures) and `src/lib/projectIoFailureDialog.test.ts` (1 failure) — untouched, out of scope.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Threat surface scan

No new security-relevant surface beyond the plan's threat_model (T-261229-srh-01..03 + SC): the Color panel's live pick calls `paintStore.setForeground(color)` + `onManualColorChange?.(color)` only; the Studio passes `onManualColorChange: handleManualColorChanged` (deactivateAquarelleAutoColorForManualPick + compare-then-write set) through view + stack; Studio/ActionStack tests pin the whole chain and the manual-colour wrapper occurrence counts; no raw colour path bypasses deactivation; no new dependencies (package.json, lockfiles, Cargo.toml untouched).

## Live UAT — artist follow-up acceptance rows (all APPROVED, artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist confirmation: "approbated UAT").

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | open the Auto-color popup | four accordions with the active mode expanded | APPROVED |
| 2 | click Color | live mini palette picks paint the foreground and turn Auto-color OFF | APPROVED |
| 3 | click the open accordion | collapses, mode stays | APPROVED |
| 4 | click another | re-activates | APPROVED |
| 5 | segmented options | keep the menu open | APPROVED |
| 6 | reveal/spray panels | show studioBar sliders + full-width Default | APPROVED |
| 7 | menu 288 px radius 12 and the credit tokens | match the pen.dev frames | APPROVED |

- Live UAT status: **APPROVED** (7/7 rows) — artist live UAT 2026-12-30.
- Deterministic pre-UAT state: all gates green (this SUMMARY — app tsc clean; full app suite except the two allow-listed pre-existing failures; targeted Task 1 166 + Task 2 562 passed; TDD RED validated both tasks).

## Live UAT — artist APPROVED (2026-12-30)

- Artist verdict: approved — 7/7 rows accepted as shipped (artist confirmation 2026-12-30: "approbated UAT").

## Next Phase Readiness

- All six requirements delivered: four-accordion 288 px popup with the pen.dev tokens and no tab roles; activation + collapse laws with the transient reset on menu open, trigger unchanged, segmented clicks keeping the menu open, spray native-disable gate kept; panel content (captions + equal-segment tracks + studioBar SliderSteppers + full-width 28 px Default + Color mini palette); MiniColorPickerBody extraction (popover API unchanged) and the manual-colour seam threaded Studio -> view -> stack -> button; reconciled tests; five skill docs + full gate chain + SUMMARY.
- No format change: no persisted pref key, codec rule, Roto schema or AQTL version touched; the collapse state is session-only.
- Open: the two pre-existing app test files.

---
*Phase: 261229-srh-auto-color-popup-accordions-beads-efx-mo*
*Completed: 2026-12-29 — live UAT APPROVED (artist) 2026-12-30 (7/7 rows)*

## Self-Check: PASSED

- Created files exist: n/a — no files created by this plan (`MiniColorPickerBody` is an exported function inside `app/src/components/sidebar/MiniColorPickerPopover.tsx`, committed in `36f381d7c`; all other changes are edits to existing files).
- Commits exist as ancestors of HEAD: 5/5 (`40a9b71b4`, `36f381d7c`, `a08074c5d`, `205d7f655`, `41adc944f`).
- Measured commit count matches frontmatter: `git rev-list --count f17ebf101ec0762f82a18162c5d9c488f3e896a0..HEAD` = 5.
- Coverage block classified by `gsd_run query uat.classify-coverage`: exit 0, JSON, `missing_block: false`, `errors: []`, 7 entries (D1–D4 `human_judgment: true` with rationales — artist live UAT rows APPROVED; D5–D7 auto-passed with verification).
- Live UAT rows: 7/7 APPROVED (artist live UAT 2026-12-30).
