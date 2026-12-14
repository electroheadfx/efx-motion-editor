---
phase: 261210-fzs
plan: 01
subsystem: ui
tags: [preact, signals, color-picker, fg-bg-swatch, studio, paint-store]

# Dependency graph
requires:
  - phase: 261004-hwa
    provides: FG/BG swatch component + paintStore fg/bg block (setForeground, swapFgBg, resetFgBg)
  - phase: 261112-lq4
    provides: RightPanelColorTab HSV box + hue strip drawing/cursor law reused verbatim
provides:
  - MiniColorPickerPopover component (HSV box + hue strip + corner X) for the Studio rail swatch
  - paintStore.setBackground — idempotent, session-only background setter
  - Background promote behavior (setActiveFromBackground) fully removed
affects: [studio-sidebar, paint-store]

actuals:
  tokens: 4674
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Target-keyed remount: `key={pickerTarget.value}` re-seeds the popover's useSignal on square switch"
    - "Outside-click dismissal: capture-phase pointerdown listener mounted only while the callout is; host exempt via [data-fg-bg-swatch-host]"

key-files:
  created:
    - app/src/components/sidebar/MiniColorPickerPopover.tsx
  modified:
    - app/src/components/sidebar/ForegroundBackgroundSwatch.tsx
    - app/src/stores/paintStore.ts
    - app/src/stores/paintStore.fgBg.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css

key-decisions:
  - "Both squares target the same ONE mini callout; FG picks ride setForeground + onActiveColorChanged, BG picks write ONLY setBackground (D-fzs-04)"
  - "Box release = selection close; hue release never closes; outside capture-phase pointerdown + corner X close; colors apply live so every close path keeps them (D-fzs-03)"
  - "useSignal for picker target and HSV draft (no useState); useCallback-stable close/color callbacks; no Escape handling (D-fzs-05)"
  - "Background promote (setActiveFromBackground) retired per user request — clean break, zero references"

patterns-established:
  - "Mini color callout anchored to the swatch host's Tailwind `relative` container, arrow via rotated ::before square continuing the panel border"

requirements-completed: [261210-fzs]

coverage:
  - id: D1
    description: "paintStore.setBackground writes only the background swatch, idempotent, never persists, never touches brushColor/foregroundColor"
    requirement: "261210-fzs"
    verification:
      - kind: unit
        ref: "app/src/stores/paintStore.fgBg.test.ts#setBackground updates only the background swatch / is idempotent / swatch actions never persist"
        status: pass
    human_judgment: false
  - id: D2
    description: "Both rail squares open the mini color picker callout; FG picks move the brush color, BG picks change only the background square; box release closes, hue release stays, outside click and X close; X-swap / D-reset unchanged"
    requirement: "261210-fzs"
    verification:
      - kind: other
        ref: "pnpm --dir app run typecheck (green) + pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts (10 pass) + grep removal gate 0"
        status: pass
    human_judgment: true
    rationale: "Layout, arrow geometry, palette and all pointer close/release semantics are live-UAT territory by project rule (no UI/CSS contract tests); Studio UAT APPROVED by the artist 2026-12-10."

duration: 3min
completed: 2026-12-10
status: complete
---

# Quick 261210-fzs: Studio mini swatch color picker

**Clicking either square of the Studio rail FG/BG swatch opens ONE mini Color-tab-style callout (HSV box + hue strip + corner X) that live-applies color and auto-closes on a box release, never on a hue release — FG picks move the brush color, BG picks write only the background swatch.**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-12-10T10:40:32Z
- **Completed:** 2026-12-10T10:43:23Z
- **Tasks:** 3/3
- **Files modified:** 5 (1 created, 4 modified)

## Accomplishments
- NEW `MiniColorPickerPopover` — miniature Color-tab surface: 160x110 HSV canvas redrawn with the shipped hue/white/black gradient law, `.physics-paint-color-cursor`, reused `.physics-paint-hue-strip` / `.physics-paint-hue-cursor`, corner X (lucide), live `onColorChange` per drag move.
- `ForegroundBackgroundSwatch` rewired: `pickerTarget` useSignal, `useCallback`-stable `closePicker` / `handlePickerColor`, keyed remount per target, outside-click exemption via `data-fg-bg-swatch-host`.
- `paintStore.setBackground` — compare-then-write idempotent, session-only; pins "a BG pick never moves the brush color".
- Background promote (`setActiveFromBackground`) deleted with its test — removal gate `[HEAD=5 EXPECT=0]` verified at 0 references.
- Callout CSS: panel `rgba(24,26,30,0.96)` / border / radius 10 / texture-menu shadow / z-index 80, rotated-square `::before` arrow pointing back at the squares, hue-strip spacing, close-button hover.

## Task Commits

Each task was committed atomically:

1. **Task 1: paintStore.setBackground — idempotent background setter (TDD)** — `5a5080643` (feat)
2. **Task 2: Mini picker end-to-end on the FG square (tracer)** — `3681200b3` (feat)
3. **Task 3: Background target + retire the promote behavior** — `84f38d4aa` (feat)
4. **Beads artifact refresh (hook-regenerated)** — `411c5c6b6` (chore)

## Files Created/Modified
- `app/src/components/sidebar/MiniColorPickerPopover.tsx` (new) — mini picker surface + close semantics + outside-click listener
- `app/src/components/sidebar/ForegroundBackgroundSwatch.tsx` — target signal, color routing, keyed popover render, new titles
- `app/src/stores/paintStore.ts` — added `setBackground`; deleted `setActiveFromBackground`
- `app/src/stores/paintStore.fgBg.test.ts` — added 2 setBackground tests + persistence-list entry; deleted promote test
- `app/src/components/physic-paint/physicsPaintStudio.css` — callout panel/arrow/box/close CSS block

## Commands Run
- `pnpm --dir app exec vitest run src/stores/paintStore.fgBg.test.ts` — RED first (3 failed on missing method), then GREEN: 11 pass at Task 1/2, 10 pass at Task 3 (promote test removed)
- `pnpm --dir app run typecheck` — green after each task (one path-depth fix in Task 2: `../../lib/colorUtils`)
- Removal gate: `grep -rn 'setActiveFromBackground' app/src | wc -l` → `0` [HEAD=5 EXPECT=0] PASS

## Removal Gate

Baseline at plan time [HEAD=5 EXPECT=0]: definition (paintStore.ts:615), BG-square caller (ForegroundBackgroundSwatch.tsx:41), test title + 2 calls (paintStore.fgBg.test.ts:66,67,101). Final: 0 references in `app/src`; typecheck proves no caller survived.

## Decisions Made
- D-fzs-01 both squares open the picker; promote retired.
- D-fzs-02 mini scope only (no hex, no palette, no persistence).
- D-fzs-03 close semantics: box release closes, hue release never, outside pointerdown + X close, live writes keep the color on every path.
- D-fzs-04 FG = setForeground + onActiveColorChanged; BG = setBackground ONLY (structurally unreachable for onActiveColorChanged).

## Deviations from Plan

None — plan executed exactly as written (one immediate fix during Task 2: the new file's relative import depth, `../../lib/colorUtils`, caught by the verify typecheck).

## Issues Encountered
None.

## Known Stubs
None.

## Threat Flags
None — no new network/file/auth surface; session-only UI state; no dependency added.

## User Setup Required
None — no external service configuration required.

## Studio UAT — APPROVED (2026-12-10, artist-side)
The artist approved the Studio UAT on 2026-12-10:
- click the FG square: callout opens right of the swatch with the arrow pointing at the squares;
- click the BG square: same callout, targeting the background color;
- drag on the HSV box: color updates live (FG: brush color follows; BG: only the background square changes); release on the box: color selected, callout auto-closes;
- drag and release on the hue strip: color updates, callout STAYS open;
- click outside the callout: it closes, color kept; click the corner X: it closes, color kept;
- while open on FG, click the BG square: the picker switches target and re-seeds with the background color;
- X-swap and D-reset (keyboard) still swap/reset the two squares as before.

## Next Phase Readiness
Automated gates green (focused suite + typecheck + removal gate), no out-of-scope file touched; Studio UAT APPROVED 2026-12-10 — quick closed.

---
*Quick: 261210-fzs*
*Completed: 2026-12-10*

## Self-Check: PASSED

- All 5 code files + this SUMMARY exist on disk.
- All 4 commits exist on `dev` and are ancestors of HEAD (`5a5080643`, `3681200b3`, `84f38d4aa`, `411c5c6b6`).
- Measured commits from the plan ledger base `3a08af624`: 4.
