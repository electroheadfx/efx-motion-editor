---
phase: 261217-lze
plan: 01
subsystem: studio-paint
tags: [auto-color, eyedropper, sampling, paint-preferences, preact-signals]
requires: []
provides:
  - sampleAquarelleStackColorGrid (2/4/16 CSS-px grid centred on the pointer, premultiplied mean, empty → null)
  - aquarelleAutoColor signals + compare-then-write setters
  - synchronous live-pigment sink (registerAquarelleLivePigmentSink / pushAquarelleLivePigment)
  - non-consuming onAutoColorSample capture seam + Studio handler
  - persisted autoColorEnabled / autoColorGridPx prefs + RightPanelColorTab toggle and 2/4/16 px control
affects: [studio-paint, studio-color-palette, aquarelle-press-path]
actuals:
  tokens: 11662
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns:
    - "grid sampler reuses the pipette's bottom→top composite law, one bounding-box getImageData per layer"
    - "app-owned sink registry for the synchronous engine pigment hand-off at press"
key-files:
  created:
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/lib/paintPreferences.autoColor.test.ts
  modified:
    - app/src/components/physic-paint/view/aquarelleColorPicker.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/RightPanelColorTab.tsx
    - app/src/lib/paintPreferences.ts
    - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
key-decisions:
  - "Grid-averaging law: per-cell composite bottom→top (the exact sampleAquarelleStackColor law; photo wins outright in its cells), then an alpha-weighted (premultiplied) mean across the N² cells; avgA < PICK_MIN_ALPHA → null (empty sample keeps the current colour)"
  - "UI inside RightPanelColorTab (both mount points inherit it): physics-paint-onion-toggle-row checkbox 'Auto-color' + physics-paint-segmented-row role=group aria-label 'Auto-color sample size' with '2 px' / '4 px' / '16 px' buttons; default grid 4 px"
  - "Synchronous pigment: live-pigment sink in aquarelleRecordState, registered by AquarelleCanvasLayer right after the attach-time setPigment and unregistered in cleanupRef before engine.destroy() — no rAF-order race before the first dab"
  - "Guards (all .peek()): Auto-color enabled first, then primary button, aquarelleSelectMode, isPlaying, lift tool / pen eraser end, vector pen / open path edit; handler returns void and never consumes the press"
  - "Shared buildAquarellePickSource() extracts the exportCanvas / getFlattenedFrameExcluding / createPhotoPickSampler plumbing; exportCanvas('transparent' count stays 2"
requirements-completed: [lze-01, lze-02, lze-03, lze-04, lze-05]
duration: 3min
completed: 2026-12-17
status: complete
---

# Quick 261217-lze: Auto-color — Summary

**Press-time 2/4/16 CSS-px grid sampling of the visible canvas composite sets the brush colour and paints the whole stroke in it, with a persisted toggle + grid-size control in the shared color palette**

## Performance

- **Duration:** 3min
- **Started:** 2026-12-17T15:24:54Z
- **Completed:** 2026-12-17T15:28:17Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments

- `sampleAquarelleStackColorGrid` in `aquarelleColorPicker.ts`: same bottom→top composite law as the eyedropper over a 2×2 / 4×4 / 16×16 CSS-px grid centred on the pointer; one bounding-box `getImageData` per layer (try/catch, swallowed); alpha-weighted (premultiplied) mean; `avgA < PICK_MIN_ALPHA` → `null` (never `#000000`).
- `aquarelleAutoColor.ts`: `aquarelleAutoColorEnabled` / `aquarelleAutoColorGridPx` signals, `AUTO_COLOR_GRID_PX_VALUES` `[2, 4, 16]`, default 4, `normalizeAutoColorGridPx`, compare-then-write setters.
- Synchronous live-pigment sink (`registerAquarelleLivePigmentSink` / `pushAquarelleLivePigment`) in `aquarelleRecordState.ts`, registered by `AquarelleCanvasLayer` at attach and unregistered in `cleanupRef.current` before `engine.destroy()`; the press handler pushes the sampled hex so the first dab reads it with no rAF-order race.
- Non-consuming `onAutoColorSample` capture seam in `PhysicsPaintStudioView.tsx` (after the `blockPaintPointerDown` gate, before `onInputIntent`); `handleAquarelleAutoColorSample` in `PhysicsPaintStudio.tsx` with picker-parity guards and shared `buildAquarellePickSource()`.
- `RightPanelColorTab`: Auto-color checkbox + 2/4/16 px segmented control, hydrated from `loadAutoColorPreferences()` on mount and persisted via `saveAutoColorPreferences()` on every toggle/click; both palette mount points inherit it with no mount-point edit.
- Tests: grid-law unit tests (boundary, premultiplied alpha, empty, photo, out-of-bounds, centring), auto-color state tests, prefs round-trip/clamp test with mocked `LazyStore`, wiring + capture-order source pins.

## Task Commits

Each task was committed atomically:

1. **Task 1: Press-time grid sample → live pigment → recorded colour (tracer)** - `027ad0277` (feat)
2. **Task 2: Persist Auto-color prefs + 2/4/16 px grid control** - `1b1acb1d6` (feat)
3. **Task 3: Capture-order pins, full gates, SUMMARY** - `05bb88920` (test)

**Plan metadata:** docs commit handled by the orchestrator (Step 8) — SUMMARY/STATE not committed here.

_Note: Task 1 and Task 2 ran RED→GREEN (tests extended/created and observed failing before implementation); the failing RED evidence was captured at the start of each task._

## Files Created/Modified

- `app/src/components/physic-paint/view/aquarelleColorPicker.ts` — `sampleAquarelleStackColorGrid` + `gridCells` / `hexToPickRgba` / `readCanvasGridAtUvs` (no new import line)
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` (new) — auto-color signals, grid types, normalizer, compare-then-write setters
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `AquarelleLivePigmentSink`, `registerAquarelleLivePigmentSink`, `pushAquarelleLivePigment`
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — registers the live-pigment sink (`engine.setPigment(pigmentFromHex(hex))`), unregisters in cleanup before `engine.destroy()`
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — `onAutoColorSample` prop + capture call between block gate and intent
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `buildAquarellePickSource`, `handleAquarelleColorPick` rewrite, `handleAquarelleAutoColorSample`, `canvasStackPropsMemo` deps + prop
- `app/src/components/physic-paint/view/RightPanelColorTab.tsx` — Auto-color toggle + 2/4/16 px segmented control, hydration and persistence
- `app/src/lib/paintPreferences.ts` — `AutoColorPreferences`, `loadAutoColorPreferences`, `saveAutoColorPreferences` (keys `autoColorEnabled` / `autoColorGridPx`, each literal once via module consts)
- `app/src/components/physic-paint/view/aquarelleColorPicker.test.ts` — grid-law tests, auto-color state tests, wiring pins
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — capture-order pin + non-consuming handler pin
- `app/src/lib/paintPreferences.autoColor.test.ts` (new) — mocked-`LazyStore` round-trip / clamp / key-pin tests
- `app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts` — paintPreferences mock extended + Auto-color UI source pins
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts` — paintPreferences mock extended (`loadAutoColorPreferences` / `saveAutoColorPreferences`)

## Decisions Made

- **Grid-averaging law:** per-cell composite bottom→top (the exact `sampleAquarelleStackColor` law — photo wins outright in its cells), then an alpha-weighted (premultiplied) mean across the N² cells; `avgA < PICK_MIN_ALPHA` → `null` (empty sample keeps the current colour).
- **UI placement/shape:** inside `RightPanelColorTab` after the swatch grid — `physics-paint-onion-toggle-row` checkbox labelled "Auto-color", then `physics-paint-segmented-row` (role="group", aria-label "Auto-color sample size") with "2 px" / "4 px" / "16 px" (`physics-paint-segmented-button` + `active`, `aria-pressed`, native `disabled={props.disabled}`). Default grid 4 px.
- **Synchronous pigment:** app-owned live-pigment sink registered by `AquarelleCanvasLayer` (not widening `AquarelleEnginePort`), invoked synchronously in the press path.
- **Guards (all `.peek()`):** `if (!aquarelleAutoColorEnabled.peek()) return;` first, then `event.button !== 0`, `aquarelleSelectMode.peek()`, `isPlaying`, lift tool / pen eraser end, `vectorPenActive.peek() || pathEditMutationId.peek() !== null`. Handler returns `void`.
- **Shared pick-source:** `buildAquarellePickSource()` keeps the `exportCanvas('transparent'` count at 2.
- **Keys via module consts:** `AUTO_COLOR_ENABLED_KEY` / `AUTO_COLOR_GRID_PX_KEY` so each key literal appears exactly once in `paintPreferences.ts` (satisfies the `[HEAD=0 EXPECT==1]` key pins while load+save both use the key).

## Deviations from Plan

None - plan executed exactly as written.

## Count-pin baselines (after implementation)

| Pin | Baseline | Observed |
|-----|----------|----------|
| `aquarelleColorPicker.ts` import lines (exact array pin) | [HEAD=2 EXPECT==2] | 2 |
| `exportCanvas('transparent'` in comment-stripped PhysicsPaintStudio.tsx | [HEAD=2 EXPECT==2] | 2 |
| `setPigment(` in AquarelleCanvasLayer.tsx | [HEAD=2 EXPECT==3] | 3 |
| `setPigment(pigmentFromHex(` in AquarelleCanvasLayer.tsx | [HEAD=2 EXPECT==3] | 3 |
| `onColorPick: handleAquarelleColorPick` in PhysicsPaintStudio.tsx | [HEAD=1 EXPECT==1] | 1 |
| `onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;` in PhysicsPaintStudioView.tsx | [HEAD=0 EXPECT==1] | 1 |
| `props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);` in PhysicsPaintStudioView.tsx | [HEAD=0 EXPECT==1] | 1 |
| `onAutoColorSample: handleAquarelleAutoColorSample,` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `sampleAquarelleStackColorGrid` in aquarelleColorPicker.ts | [HEAD=0 EXPECT==1] | 1 |
| `registerAquarelleLivePigmentSink(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `pushAquarelleLivePigment(` in aquarelleRecordState.ts | [HEAD=0 EXPECT==1] | 1 |
| `registerAquarelleLivePigmentSink(` in AquarelleCanvasLayer.tsx | [HEAD=0 EXPECT==1] | 1 |
| `engine.setPigment(pigmentFromHex(hex))` in AquarelleCanvasLayer.tsx | [HEAD=0 EXPECT==1] | 1 |
| `pushAquarelleLivePigment(hex)` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `if (!aquarelleAutoColorEnabled.peek()) return;` in PhysicsPaintStudio.tsx | [HEAD=0 EXPECT==1] | 1 |
| `'autoColorEnabled'` in paintPreferences.ts | [HEAD=0 EXPECT==1] | 1 |
| `'autoColorGridPx'` in paintPreferences.ts | [HEAD=0 EXPECT==1] | 1 |
| `aria-label="Auto-color sample size"` in RightPanelColorTab.tsx | [HEAD=0 EXPECT==1] | 1 |
| `Auto-color` in RightPanelColorTab.tsx | [HEAD=0 EXPECT==1] | 2 (label `Auto-color` + `aria-label="Auto-color sample size"` — both required by the spec; substring overlap, not an extra control) |

## Gates Run

| Gate | Result |
|------|--------|
| Task 1: `vitest run aquarelleColorPicker.test.ts aquarelleCoverSeamContract.test.ts PhysicsPaintStudio.test.ts` | 3 files, 588 passed |
| Task 1: `vitest run src/playground/scattering.test.ts` (efx-watercolor) | 67 passed |
| Task 2: `vitest run paintPreferences.autoColor.test.ts PhysicsPaintRightPanel.test.ts PhysicsPaintPalette.test.ts PhysicsPaintRightSidebar.test.ts aquarelleColorPicker.test.ts` | 5 files, 135 passed |
| Task 3: `pnpm --filter efx-motion-editor exec vitest run` (full app suite) | 498 passed \| 2 skipped (500 files); 10737 passed \| 1 skipped \| 96 todo |
| Task 3: `pnpm --filter @efxlab/efx-watercolor exec vitest run` (full watercolor suite) | 59 passed; 1504 passed \| 8 skipped |
| Task 3: `pnpm --filter efx-motion-editor run typecheck` | clean (tsc --noEmit, no errors) |

## Live UAT (APPROVED 2026-12-17 — artist's live pass)

| # | Acceptance item (user-side live UAT) | Status |
|---|---|---|
| 1 | Auto-color ON, 16 px, over a two-colour boundary — the stroke paints in the averaged colour, constant for the whole stroke, and the palette swatch/hex shows it | APPROVED |
| 2 | Sampling includes existing paint — the visible composite under the pointer (paint + paper + photos) is what is averaged | APPROVED |
| 3 | 2 px / 4 px / 16 px give visibly different sampled colours on a boundary | APPROVED |
| 4 | Release + press elsewhere resamples; press an empty/transparent area keeps the current colour (never black) | APPROVED |
| 5 | Auto-color OFF is unchanged — painting behaves exactly as before | APPROVED |
| 6 | Recorded auto-color stroke re-bakes / reloads / replays in the sampled colour (live = committed) | APPROVED |
| 7 | Persistence — toggle ON + grid size (and Canvas/Photo source) survive close/reopen Studio | APPROVED |

Artist approved live UAT 2026-12-17.

## Self-Check: PASSED

- Files exist: `aquarelleColorPicker.ts`, `aquarelleAutoColor.ts`, `aquarelleRecordState.ts`, `AquarelleCanvasLayer.tsx`, `PhysicsPaintStudioView.tsx`, `PhysicsPaintStudio.tsx`, `RightPanelColorTab.tsx`, `paintPreferences.ts`, new tests — verified below.
- Commits exist and are ancestors of HEAD: `027ad0277`, `1b1acb1d6`, `05bb88920` — verified below.
- Plan commits measured from ledger: `plan_head_before=add0b07c3b71367dcb7d4be4a02d66ce6f3fd24d`, `plan_head_after=05bb88920a3e14e19a5cd1369a0d9c1801f68961`, `commits=3`.

## UAT follow-up — Auto-color sample source (commit 879dc9bbf)

User decision 2026-12-17: Auto-color gets a sample-source choice, persisted with the toggle and grid size:

- **Canvas** (default) — the visible composite bottom→top (photo, beneath, cached base, live paint, ghost): paint on top of the photo is read.
- **Photo** — the photo source only (Photo Reference, then Background): no photo cell → the cell contributes nothing; off-photo → empty sample keeps the current colour.

`sampleAquarelleStackColorGrid` gained `source?: 'canvas' | 'photo'` (default `canvas`); `autoColorSource` joins `autoColorEnabled` / `autoColorGridPx` in `paintPreferences` (`canvas | photo`, clamped to default `canvas`); `RightPanelColorTab` renders a `Canvas` / `Photo` segmented control (`aria-label="Auto-color sample source"`).

Gates: vitest 6 files / 643 tests passed; `tsc --noEmit` clean.

Code-review fixes (WR-01 one-shot hydration + serialized saves; IN-01 grid union single-sourced; IN-02 sampler clamp) landed in commit 30b5237c4.

## UAT follow-ups — Photo-mode fixes (2026-12-17, same quick)

- **Photo source reads a hidden Photo Reference** (`bef248cf5`): the ghost's `visibleInStudio` is a placement-aid toggle; a stamped key has no other photo source, so the Auto-color Photo source samples the placed reference anyway (`createPhotoPickSampler(..., { includeHiddenReference: true })`); the pipette keeps the visible-only law.
- **Transparent photo pixel = no photo pixel** (`2e14a7547`): the source pixel's own alpha is gated by `PICK_MIN_ALPHA` — a PNG cut-out's transparent margin no longer reads RGB 0,0,0 as `#000000`; an empty sample keeps the current colour (also fixes the 1×1 pipette falling through to the visible layer beneath).
- **Reference decode warmed at Studio boot** (`3af2a71b4`): with the ghost hidden, nothing decoded the reference source after a project reopen, so the first Photo press started the decode and sampled nothing; the ghost-layer effect now warms the shared decode cache regardless of visibility. Also: a failed one-shot auto-color hydration retries on the next call instead of latching.
