---
phase: 261217-lze-full-auto-color-sample-the-canvas-color-
verified: 2026-12-17T15:37:32Z
status: human_needed
score: 5/6 must-haves verified
covered_files:
  - .planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-PLAN.md
  - .planning/quick/261217-lze-full-auto-color-sample-the-canvas-color-/261217-lze-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/view/RightPanelColorTab.tsx
  - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/lib/paintPreferences.autoColor.test.ts
  - app/src/lib/paintPreferences.ts
  - app/src/main.tsx
covered_digest: "v4:sha256:dadbc228424a376127b27681a58b82f16b0070e507d34e3779f124e6b8481eec"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "With Auto-color ON, pressing the canvas with a paint tool samples the visible composite under the pointer in the selected 2×2 / 4×4 / 16×16 CSS-px grid centred on the pointer, sets the brush colour to the alpha-weighted average, and the whole stroke paints in that colour until pointer release; the palette swatch and hex show the sampled colour."
    test: "With Auto-color ON (try 4 px then 16 px), press on the canvas over a two-colour boundary with a paint tool and drag; watch the palette swatch/hex at press and the stroke colour from first dab to release."
    expected: "At press the swatch/hex switch to the grid average; the first dab and the entire stroke use the sampled colour until pointer release; nothing reverts at pointerup."
    why_human: "The grid math is unit-tested and source pins cover the capture→handler→sink order, but no test drives a real pointer press through the engine; the ordering invariant (sampled pigment wins the first dab before the per-rAF setPigment from colorRef) and the live stroke colour are only observable in the running Studio."
human_verification:
  - test: "Auto-color ON, 16 px, over a canvas painted with two distinct colours: paint a stroke across the boundary."
    expected: "The stroke paints in the averaged colour, constant for the whole stroke (first dab included), and the palette swatch/hex shows it."
    why_human: "Live paint rendering and the press→first-dab pigment ordering are not exercised by any automated test."
  - test: "Sample on an existing painted stroke vs blank paper with Auto-color ON."
    expected: "The visible composite under the pointer (paint + paper + photos; beneath composite, cached base, live sheet, reference ghost) is what is averaged."
    why_human: "Requires the live Studio canvas stack with real rendered layers."
  - test: "On a two-colour boundary, paint with 2 px, then 4 px, then 16 px."
    expected: "The three grid sizes give visibly different sampled colours (the 16 px sample mixes both colours)."
    why_human: "Unit tests pin exact hex values on a synthetic boundary; visual distinction in the Studio is a human check."
  - test: "Release, then press elsewhere; press an empty/transparent area."
    expected: "The next stroke samples the new colour; pressing an empty/transparent area keeps the current colour (never black / #000000)."
    why_human: "Runtime release→re-press flow; empty-sample behaviour is unit-tested only at the sampler level."
  - test: "Auto-color OFF (default): paint as before."
    expected: "Painting behaves exactly as before — no re-sampling, palette unchanged, press not consumed."
    why_human: "Byte-identical OFF behaviour is pinned by source tests and code inspection; final confirmation is live UAT."
  - test: "Paint an auto-color stroke, then re-bake / reload / replay the frame."
    expected: "The recorded stroke re-bakes / reloads / replays in the sampled colour (live = committed parity)."
    why_human: "The recorded colour comes from colorRef.current via existing machinery; the end-to-end replay is runtime-only."
  - test: "Toggle Auto-color ON and pick 16 px, close and reopen Studio."
    expected: "The toggle is ON and 16 px is selected, in both the sidebar palette and the detached sheet."
    why_human: "Persistence round-trip and hydration are unit-tested; the visible UI state after a real Studio reopen is a human check."
  - test: "Inspect the Auto-color row and 2 px / 4 px / 16 px segmented control in the palette."
    expected: "Rendered after the swatch grid using the existing toggle-row / segmented-row styles, natively disabled when the palette is disabled, active button reflects the current grid."
    why_human: "Visual layout and appearance are live-UAT territory (no UI/CSS contract tests)."
---

# Quick 261217-lze: Auto-color — Verification Report

**Phase Goal:** auto-color — sample the canvas color at press and paint the stroke with it. A brush parameter in the color palette named Auto-color; when ON, at capture-phase pointerdown the brush samples the visible canvas composite in a 2×2 / 4×4 / 16×16 screen-CSS-px grid centred on the pointer (alpha-weighted mean), sets the brush colour synchronously and the stroke paints in it until release. Sample-once-at-press only (no continuous re-sampling). Empty sample keeps the current colour (never #000000). Auto-color OFF → byte-identical to previous behaviour. Locked decisions: screen CSS px grid, centred on pointer, sampled colour stays on the brush after release, toggle + grid size persist in paintPreferences.
**Verified:** 2026-12-17T15:37:32Z
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md; REVIEW.md follow-ups checked below)

Verified against commits `027ad0277`, `1b1acb1d6`, `05bb88920`, `30b5237c4` (base `add0b07c3`) and the working tree.

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | With Auto-color ON, pressing the canvas with a paint tool samples the visible composite under the pointer in the selected 2×2 / 4×4 / 16×16 CSS-px grid centred on the pointer, sets the brush colour to the alpha-weighted average, and the whole stroke paints in that colour until pointer release; the palette swatch and hex show the sampled colour. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Sampler (`aquarelleColorPicker.ts:392-459`) is unit-tested; capture seam (`PhysicsPaintStudioView.tsx:304`) sits after the block gate (297) before intent (305); handler (`PhysicsPaintStudio.tsx:2898-2920`) writes `handleActiveColorChanged(hex)` + `paintStore.setForeground(hex)` + `pushAquarelleLivePigment(hex)`; layer sink calls `engine.setPigment(pigmentFromHex(hex))` (`AquarelleCanvasLayer.tsx:950`). No test drives a real press→stroke; see Human Verification. |
| 2   | The sample is the visible composite bottom→top (beneath composite/paper monitors, cached base, live sheet, reference ghost; a photo layer wins in its cells) — paint already on the canvas is included; a transparent cell does not darken the average (premultiplied mean). | ✓ VERIFIED | `sampleAquarelleStackColorGrid` reads the same layer order as `sampleAquarelleStackColor` (beneath/beneathCanvas → cached base → live transmittance paint → reference ghost, `aquarelleColorPicker.ts:411-434`); photo cells win outright (`:443-444`, strict hex via `:323-333`). Tests: premultiplied mean `'#ffffff'`, photo wins `'#123456'`, malformed photo hex ignored, boundary 16 px `'#60009f'` — all pass (`aquarelleColorPicker.test.ts:585-644`). |
| 3   | Grid sizes 2×2, 4×4 and 16×16 produce different averages on a two-colour boundary; the grid is measured in screen (CSS) px and cells outside the canvas are skipped (counted as transparent). | ✓ VERIFIED | Grid cells built from `clientX/clientY` against `getBoundingClientRect()` in CSS px, centred on the pointer (`aquarelleColorPicker.ts:303-320`); out-of-bounds cells keep the N² denominator (`:441-442`). Tests: 2/4 px → `'#0000ff'`, 16 px → `'#60009f'`; out-of-bounds → `'#ff0000'`; centring test (`aquarelleColorPicker.test.ts:585-591, 646-661`) — pass. |
| 4   | After release the sampled colour stays on the brush; an empty sample keeps the current colour (never #000000); the recorded stroke carries the sampled colour so live = committed parity holds with no stroke-payload field added. | ✓ VERIFIED | Empty sample returns `null` (test `:610-620`) and the handler writes only when `hex !== null` (`PhysicsPaintStudio.tsx:2915-2919`); nothing resets the colour at release (colour lives in `settings.color`, written via `handleActiveColorChanged`); recorded stroke reads `color: colorRef.current` (`AquarelleCanvasLayer.tsx:837`), `colorRef.current = props.color` (`:687`); no stroke-payload field added (diff since `add0b07c3` touches no stroke record type). |
| 5   | Auto-color OFF (the default) leaves painting byte-identical to today: the handler returns before any DOM read or colour write and the press is never consumed. | ✓ VERIFIED | `aquarelleAutoColorEnabled` defaults `false` (`aquarelleAutoColor.ts:24`); handler's first statement is `if (!aquarelleAutoColorEnabled.peek()) return;` (`PhysicsPaintStudio.tsx:2899`); handler slice has no `preventDefault`/`stopPropagation`/`setPointerCapture` and capture order `block < auto-color < intent` pinned by tests (`PhysicsPaintStudio.test.ts:3886-3908`, `aquarelleColorPicker.test.ts:719-729`) — pass; `handleAquarelleColorPick` refactor preserves guards/return and closure deps (`currentFrame` moved into `buildAquarellePickSource`). |
| 6   | The Auto-color toggle and grid size persist in app-config.json (`autoColorEnabled`, `autoColorGridPx`) and rehydrate on mount, shared by both palette mount points (sidebar and detached sheet). | ✓ VERIFIED | `loadAutoColorPreferences` / `saveAutoColorPreferences` (`paintPreferences.ts:75-84`, keys :68-69) tested for empty store, round-trip, clamp to 4, strict-`true` enabled, key literals (`paintPreferences.autoColor.test.ts`); one-shot hydration test (`aquarelleAutoColor.test.ts:39-80`) — both pass; `RightPanelColorTab.tsx:74` hydrates and `:266-274` persists; `main.tsx:112` awaits hydration before Studio render; both mount points render the same component without edits (`PhysicsPaintRightPanel.tsx:496`, `PhysicsPaintDetachedTabModal.tsx:338`). |

**Score:** 5/6 truths verified (1 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleColorPicker.ts` | `sampleAquarelleStackColorGrid` + helpers, no new import line | ✓ VERIFIED | 2 import lines kept (import-line pin test passes); grid sampler exported (`:392`). |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | signals, grid types/normalizer, compare-then-write setters | ✓ VERIFIED | Signals + setters; after WR-01 fix the grid union/constants/normalizer are single-sourced in `paintPreferences.ts` and re-exported; one-shot hydration + serialized save queue live here (`:39-58`). |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | live-pigment sink exports | ✓ VERIFIED | `AquarelleLivePigmentSink`, `registerAquarelleLivePigmentSink`, `pushAquarelleLivePigment` (`:524-537`) matching the existing sink idiom. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | register sink with literal `engine.setPigment(pigmentFromHex(hex))`, unregister before `engine.destroy()` | ✓ VERIFIED | Registration at `:950`; unregister at `:1462` before `engine.destroy()` at `:1487`; `setPigment(` == `setPigment(pigmentFromHex(` == 3 (scattering pin passes). |
| `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` | non-consuming `onAutoColorSample` prop + capture call | ✓ VERIFIED | Prop `:102`, call `:304` between block gate and intent, returns void. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | `handleAquarelleAutoColorSample`, shared `buildAquarellePickSource`, wiring | ✓ VERIFIED | `buildAquarellePickSource` `:2827-2867`; handler `:2898-2920` (guards + sample + writes); `canvasStackPropsMemo` deps `:11843`, prop `:11937`. |
| `app/src/components/physic-paint/view/RightPanelColorTab.tsx` | Auto-color toggle + 2/4/16 px segmented row, hydration + persistence | ✓ VERIFIED | Toggle `:395-403`, segmented row `:405-418`, handlers `:266-274`, mount hydration `:74`. |
| `app/src/lib/paintPreferences.ts` | `AutoColorPreferences`, load/save with clamp, keys | ✓ VERIFIED | `:57-84`; keys single-occurrence pinned by test. |
| `app/src/main.tsx` | pre-render hydration (WR-01 fix) | ✓ VERIFIED | `:112` awaits `hydrateAquarelleAutoColorOnce()` before `render(<PhysicsPaintStudio />)` (`:113`). |
| `app/src/lib/paintPreferences.autoColor.test.ts` | new prefs test | ✓ VERIFIED | 5 tests pass. |
| `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` | its own test file (added by WR-01 fix) | ✓ VERIFIED | 2 tests pass (hydrate-once + save ordering). |
| Test files (`aquarelleColorPicker.test.ts`, `PhysicsPaintStudio.test.ts`, `PhysicsPaintPalette.test.ts`, `PhysicsPaintRightPanel.test.ts`) | grid-law, state, wiring, capture-order pins; mocks extended | ✓ VERIFIED | 60 / 511 / 14 / 45 tests — all pass. |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `PhysicsPaintStudioView.tsx` | `PhysicsPaintStudio.tsx` | `onPointerDownCapture` → `props.onAutoColorSample?.(event, currentTarget)` after block gate, before `onInputIntent`; handler passed through `canvasStackPropsMemo.resolve` | WIRED | `PhysicsPaintStudioView.tsx:297-305`; `PhysicsPaintStudio.tsx:11843, 11937`; order pinned by two tests. |
| `PhysicsPaintStudio.tsx` | `aquarelleColorPicker.ts` | `handleAquarelleAutoColorSample` → `buildAquarellePickSource` (shared with `handleAquarelleColorPick`) → `sampleAquarelleStackColorGrid({ stack, clientX, clientY, gridPx: aquarelleAutoColorGridPx.peek(), paintCanvas, beneathCanvas, photoSampler })` | WIRED | `PhysicsPaintStudio.tsx:2827-2867, 2898-2920`. |
| `PhysicsPaintStudio.tsx` | `AquarelleCanvasLayer.tsx` | `pushAquarelleLivePigment(hex)` → sink callback → `engine.setPigment(pigmentFromHex(hex))`; unregistered in `cleanupRef` before `engine.destroy()` | WIRED | `PhysicsPaintStudio.tsx:2918` → `aquarelleRecordState.ts:528-537` → `AquarelleCanvasLayer.tsx:950, 1462, 1487`. |
| `RightPanelColorTab.tsx` | `paintPreferences.ts` | toggle / grid buttons → `setAquarelleAutoColorEnabled` / `setAquarelleAutoColorGridPx` + `persistAquarelleAutoColor` (→ `saveAutoColorPreferences`); mount effect → `hydrateAquarelleAutoColorOnce` (→ `loadAutoColorPreferences`) | WIRED | Routed through the `aquarelleAutoColor` module one-shot wrappers per the WR-01 fix (`RightPanelColorTab.tsx:74, 266-274`; `aquarelleAutoColor.ts:39-58`). |
| `PhysicsPaintStudio.tsx` | `aquarelleAutoColor.ts` | `aquarelleAutoColorEnabled.peek()` gates the press sample; `aquarelleAutoColorGridPx.peek()` sizes the grid (dispatch-time reads) | WIRED | `PhysicsPaintStudio.tsx:2899, 2910`; no render-body subscription in Studio. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `RightPanelColorTab.tsx` | `aquarelleAutoColorEnabled.value` / `aquarelleAutoColorGridPx.value` | module signals hydrated from `app-config.json` (`loadAutoColorPreferences` via one-shot hydrate, awaited pre-render in `main.tsx:112`) and written by the toggle/grid handlers | Yes | ✓ FLOWING |
| `PhysicsPaintStudio.tsx` handler | `hex` | `sampleAquarelleStackColorGrid` reading real canvases (`exportCanvas` / store flattened composite / photo sampler / DOM canvases) | Yes | ✓ FLOWING |
| `AquarelleCanvasLayer.tsx` | `engine.setPigment(pigmentFromHex(hex))` via live-pigment sink | `pushAquarelleLivePigment(hex)` from the sampled hex | Yes | ✓ FLOWING (runtime pigmentation itself in Human Verification) |
| `AquarelleCanvasLayer.tsx` recorded stroke | `color: colorRef.current` | `props.color` ← `settings.color` ← `handleActiveColorChanged(hex)` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Grid-law + auto-color state + prefs tests | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleAutoColor.test.ts src/lib/paintPreferences.autoColor.test.ts` | 3 files, 67 tests passed | ✓ PASS |
| Palette, studio, seam-contract pins | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPalette.test.ts src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/aquarelleCoverSeamContract.test.ts` | 4 files, 588 tests passed | ✓ PASS |
| Watercolor `setPigment(` count pin | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/scattering.test.ts` | 67 tests passed | ✓ PASS |
| TypeScript | `pnpm --filter efx-motion-editor run typecheck` | exit 0, no errors | ✓ PASS |

Not re-run by the verifier: the full app and watercolor suites (executor reported 498 files / 10737 passed and 59 files / 1504 passed respectively). The targeted suites above cover every file touched by this task.

### Probe Execution

None — this quick task declares no probes and its success criteria do not mention probes/probe scripts.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| lze-01 | 01 | Grid sampling law (2/4/16 CSS px centred on pointer, per-cell composite then premultiplied mean, empty → null) + unit tests | ✓ SATISFIED | `aquarelleColorPicker.ts:392-459`; 6 grid-law tests pass. |
| lze-02 | 01 | Auto-color state module signals/setters + paintPreferences load/save + 2/4/16 segmented control + hydration | ✓ SATISFIED | `aquarelleAutoColor.ts`, `paintPreferences.ts:56-84`, `RightPanelColorTab.tsx:395-418`; prefs + state + UI pins pass. |
| lze-03 | 01 | Non-consuming capture seam, handler guards, shared pick-source, synchronous live-pigment sink, recorded colour = sampled | ✓ SATISFIED | Seam/view/wiring/sink all verified (links 1-3); runtime press→stroke behaviour carried in Human Verification. |
| lze-04 | 01 | Palette shows the sampled colour + shared toggle/grid UI | ✓ SATISFIED | Handler writes `handleActiveColorChanged(hex)` + `paintStore.setForeground(hex)` → `settings.color` → palette swatch/hex (same path as the eyedropper); UI in shared `RightPanelColorTab` inherited by both mount points. |
| lze-05 | 01 | OFF → previous behaviour + no regression | ✓ SATISFIED | Early-return first statement; OFF path has no DOM read/colour write; capture seam non-consuming; all pinned suites + typecheck pass; no new dependency. |

No orphaned requirements: this is a quick task; `lze-01..lze-05` are declared in the plan frontmatter and all are mapped to the implementation above (no separate REQUIREMENTS.md entry exists for quick tasks).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None — no `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers added in the diff; no stub implementations, empty handlers, or disconnected data sources in the changed files. | — | — |

### Code Review Follow-ups (REVIEW.md, fixed in `30b5237c4`)

| Item | Finding | Verification |
| ---- | ------- | ------------ |
| WR-01 | Prefs re-hydrated on every Color-tab mount, racing in-flight saves and exposing stale defaults | ✓ FIXED — `hydrateAquarelleAutoColorOnce()` is a module one-shot (`aquarelleAutoColor.ts:39-48`), called from `main.tsx:112` before render (closes the stale-default window) and idempotently from `RightPanelColorTab.tsx:74`; `persistAquarelleAutoColor()` serializes saves through a promise queue (`:50-58`). Regression tests in `aquarelleAutoColor.test.ts` (hydrate-once + save ordering) pass. |
| IN-01 | Grid-size union/normalizer duplicated between `paintPreferences.ts` and `aquarelleAutoColor.ts` | ✓ FIXED — single-sourced in `paintPreferences.ts:57-73`; `aquarelleAutoColor.ts:12-22` re-exports. |
| IN-02 | Exported sampler lower-bounded `gridPx` but did not upper-bound it | ✓ FIXED — `Math.min(16, ...)` clamp at `aquarelleColorPicker.ts:404`. |

### Human Verification Required

### 1. Auto-color ON: press samples and the whole stroke paints in the averaged colour

**Test:** With Auto-color ON (try 4 px then 16 px), press on the canvas over a two-colour boundary with a paint tool and drag.
**Expected:** At press the palette swatch/hex switch to the grid average; the first dab and the entire stroke use the sampled colour until pointer release; nothing reverts at pointerup.
**Why human:** The grid math is unit-tested and source pins cover the capture→handler→sink order, but no test drives a real pointer press through the engine — the "sampled pigment wins the first dab" ordering invariant and the live stroke colour are only observable in the running Studio.

### 2. 16 px stroke across a two-colour boundary

**Test:** Auto-color ON, 16 px, over a canvas painted with two distinct colours: paint a stroke across the boundary.
**Expected:** The stroke paints in the averaged colour, constant for the whole stroke (first dab included), and the palette swatch/hex shows it.
**Why human:** Live paint rendering and the press→first-dab pigment ordering are not exercised by any automated test.

### 3. Sampling includes existing paint (visible composite)

**Test:** Sample on an existing painted stroke vs blank paper with Auto-color ON.
**Expected:** The visible composite under the pointer (paint + paper + photos; beneath composite, cached base, live sheet, reference ghost) is what is averaged.
**Why human:** Requires the live Studio canvas stack with real rendered layers.

### 4. 2 px / 4 px / 16 px differ on a two-colour boundary

**Test:** On a two-colour boundary, paint with 2 px, then 4 px, then 16 px.
**Expected:** The three grid sizes give visibly different sampled colours (the 16 px sample mixes both colours).
**Why human:** Unit tests pin exact hex values on a synthetic boundary; visual distinction in the Studio is a human check.

### 5. Release + press elsewhere resamples; empty area keeps colour

**Test:** Release, then press elsewhere; press an empty/transparent area.
**Expected:** The next stroke samples the new colour; pressing an empty/transparent area keeps the current colour (never black / `#000000`).
**Why human:** Runtime release→re-press flow; empty-sample behaviour is unit-tested only at the sampler level.

### 6. Auto-color OFF is unchanged

**Test:** Auto-color OFF (default): paint as before.
**Expected:** Painting behaves exactly as before — no re-sampling, palette unchanged, press not consumed.
**Why human:** Byte-identical OFF behaviour is pinned by source tests and code inspection; final confirmation is live UAT.

### 7. Recorded auto-color stroke parity (re-bake / reload / replay)

**Test:** Paint an auto-color stroke, then re-bake / reload / replay the frame.
**Expected:** The recorded stroke re-bakes / reloads / replays in the sampled colour (live = committed parity).
**Why human:** The recorded colour comes from `colorRef.current` via existing machinery; the end-to-end replay is runtime-only.

### 8. Persistence across Studio reopen in both palette mount points

**Test:** Toggle Auto-color ON and pick 16 px, close and reopen Studio.
**Expected:** The toggle is ON and 16 px is selected, in both the sidebar palette and the detached sheet.
**Why human:** Persistence round-trip and hydration are unit-tested; the visible UI state after a real Studio reopen is a human check.

### 9. Auto-color row and segmented control appearance

**Test:** Inspect the Auto-color row and 2 px / 4 px / 16 px segmented control in the palette.
**Expected:** Rendered after the swatch grid using the existing toggle-row / segmented-row styles, natively disabled when the palette is disabled, active button reflects the current grid.
**Why human:** Visual layout and appearance are live-UAT territory (no UI/CSS contract tests).

### Gaps Summary

No blocking gaps. Every artifact exists, is substantive and wired; all targeted tests and the typecheck pass; the three REVIEW.md follow-ups (WR-01, IN-01, IN-02) are fixed and regression-tested. One truth (the press→sample→paint-stroke runtime behaviour) remains present-but-behavior-unverified because no automated test drives a real pointer press through the engine, and the live UAT rows (including visual appearance and persistence across a real Studio reopen) are pending on the user side.

---

_Verified: 2026-12-17T15:37:32Z_
_Verifier: Claude (gsd-verifier)_
