---
phase: 261219-p9u
plan: 01
subsystem: ui
tags: [preact, signals, vitest, watercolor-engine, slider-stepper, photo-reference, auto-color]

# Dependency graph
requires: []
provides:
  - DEFAULT_LIGHT 35/39/1 and SOLID_PRESSURE_SIZE 50 as the shipped engine defaults (package dist rebuilt)
  - Photo Reference import defaults reliefDepth 0.2, saturation 0.1, contrast 0.1 (store newTrack + controller no-track fallbacks)
  - Photo Reference modal's six numeric rows on the shared Studio SliderStepper (studioBar), mixed-case copy, dialog-wide uppercase opt-out
  - CLAUDE.md "# UI copy" no-uppercase rule
  - Auto-color trigger as a true two-click toggle coupled to its options menu with persistence
affects: [studio-paint, photo-reference, auto-color, decal-relief, emboss-light, solid-bristle]

# Actuals (#2632) — pairs with the plan's estimate (tokens 50000, tasks 3).
# Same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 19843
  tasks: 3
  commits: 3
plan_head_before: 6edcbd276f68b82b7402c196f45390bd315ed697
plan_head_after: 07cdc6c8862688fe62b9b631aab90ecc87b4981f

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "SliderStepper (studioBar) rows inside block wrappers where the stepper's inline flex: 1 1 0 must stay inert"
    - "Dialog-wide text-transform: none opt-out beats the global Studio button uppercase rule"
    - "Explicit-branch toggle handler (closed -> open + enable + persist; open -> close + disable + persist)"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/emboss.test.ts
    - packages/efx-watercolor/src/determinismContract.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/stores/efxPaintStore.ts
    - app/src/stores/efxPaintStore.photoReference.test.ts
    - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - CLAUDE.md
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-photo-placement/references/photo-placement.md

key-decisions:
  - "Artist ruling 2026-12-19: paint light 35/39/1, Pressure size default 50, Quixel/Megascan import defaults saturation 10%, contrast 10%, relief depth 20%"
  - "Six Photo Reference numeric rows use the shared Studio SliderStepper with min/max commit clamps and onChange-only wiring (no onCommit: the controller commit helpers have no equality guard)"
  - "The whole Photo Reference dialog (audio dialog included) opts out of the global button uppercase via one dialog-wide rule; CLAUDE.md records the project-wide no-uppercase UI copy rule"
  - "Auto-color trigger click is a two-branch toggle coupled to the menu; both branches persist through persistAquarelleAutoColor"

requirements-completed: [p9u-01, p9u-02, p9u-03, p9u-04]

coverage:
  - id: D1
    description: "Shipped defaults: DEFAULT_LIGHT 35/39/1 and Pressure size default 50; package dist rebuilt"
    requirement: p9u-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/emboss.test.ts + determinismContract.test.ts + solidTuning.test.ts (72 passed)"
        status: pass
    human_judgment: true
    rationale: "The 35/39/1 light look and the 50 px pressure growth are visual judgments on the Studio canvas"
  - id: D2
    description: "Photo Reference import defaults 10/10/20 (store newTrack + controller no-track fallbacks)"
    requirement: p9u-02
    verification:
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts#defaults + src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#controller defaults"
        status: pass
    human_judgment: true
    rationale: "The imported reference look at 10/10/20 is a live visual check"
  - id: D3
    description: "Six numeric Photo Reference rows on the Studio SliderStepper, mixed-case copy, no uppercase in the modal CSS"
    requirement: p9u-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#SliderStepper rows + aquarelleColorPicker.test.ts#photo-reference SliderStepper pin"
        status: pass
    human_judgment: true
    rationale: "SliderStepper look and mixed-case copy in the live modal are visual checks"
  - id: D4
    description: "CLAUDE.md '# UI copy' no-uppercase rule and dialog-wide CSS opt-out"
    requirement: p9u-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleColorPicker.test.ts#dialog-wide text-transform: none pin"
        status: pass
    human_judgment: true
    rationale: "Uppercase absence across the modal (audio dialog included) is a live visual check"
  - id: D5
    description: "Auto-color trigger toggles: click 1 ON + menu open + persisted, click 2 menu closed + OFF + persisted; title names the toggle"
    requirement: p9u-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts#toggle contract + title test"
        status: pass
    human_judgment: true
    rationale: "Two-click toggle persistence across Studio reopen is a live UAT row"

# Metrics
duration: 6min
completed: 2026-12-19
status: complete
---

# Quick Task 261219-p9u: UI arrangement in Studio image reference Summary

**Studio defaults aligned to the artist's working setup (paint light 35/39/1, Pressure size 50, image-import grade 10/10/20), the Photo Reference modal rebuilt on the shared Studio SliderStepper with mixed-case copy, and the Auto-color trigger turned into a two-click toggle.**

## Performance

- **Duration:** 6min
- **Started:** 2026-12-19T17:23:15Z
- **Completed:** 2026-12-19T17:29:41Z
- **Tasks:** 3
- **Files modified:** 24

## Accomplishments

- `DEFAULT_LIGHT = { azimuth: 35, elevation: 39, intensity: 1 }` and `SOLID_PRESSURE_SIZE = 50` shipped; `packages/efx-watercolor` rebuilt to dist so the app resolves the new values; skill docs and comments quote the new defaults.
- Quixel/Megascan image imports: `setPhotoReferenceSource` creates the track with `reliefDepth 0.2, saturation 0.1, contrast 0.1`; controller no-track fallbacks mirror 20 / 10 / 10 (hue and exposure stay 0; absent fields on an old track still read neutral 0).
- Opacity, Hue, Saturation, Contrast, Exposure and Relief depth render through the shared Studio `SliderStepper` (`studioBar`, `min`/`max` commit clamps, `onChange`-only) inside block wrappers; the local `BipolarSlider` helper and all custom slider markup/CSS are deleted; the relief wrapper carries the gate title.
- Dialog-wide mixed-case opt-out (`.physics-paint-photo-reference-dialog button, .physics-paint-photo-reference-dialog .physics-paint-photo-reference-label { text-transform: none; }`); the label rule drops its uppercase transform and tracking; the audio-only opt-out is folded into the dialog-wide rule; CLAUDE.md gains the "# UI copy" no-uppercase rule ("No More", never "NO MORE").
- Auto-color trigger is a true toggle: closed click -> menu open + ON + persist; open click -> menu closed + OFF + persist; title reads "Turn on Auto-color and open options" / "Turn off Auto-color and close options"; capture listeners, trigger exemption and menu rows unchanged.

## Task Commits

Each task was committed atomically:

1. **Task 1: Shipped defaults — paint light 35/39/1 and bristle Pressure size 50** - `271e97f5d` (feat)
2. **Task 2: Photo Reference modal — import defaults 10/10/20, SliderStepper rows, mixed-case copy, CLAUDE.md UI rule** - `0c4a95363` (feat)
3. **Task 3: Auto-color trigger toggle — click 1 ON + menu open, click 2 menu closed + OFF** - `07cdc6c88` (feat)

**Plan metadata:** orchestrator's Step 8 docs commit (not made by the executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` — `DEFAULT_LIGHT` literal 35/39/1 + ruling comment.
- `packages/efx-watercolor/src/playground/bristles.ts` — `SOLID_PRESSURE_SIZE = 50` + comments (band 0..500 and law unchanged).
- `packages/efx-watercolor/src/playground/emboss.test.ts`, `src/determinismContract.test.ts`, `src/playground/solidTuning.test.ts` — new default pins (solidTuning second test arithmetic follows the shipped 50).
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx`, `physicsPaintRightPanelPaperSingleHome.test.ts` — comment-only 50 default notes.
- `app/src/stores/efxPaintStore.ts` — `newTrack` defaults reliefDepth 0.2, saturation 0.1, contrast 0.1 + ruling doc comment.
- `app/src/stores/efxPaintStore.photoReference.test.ts` — default baselines 0.2 / 0.1 / 0.1; no-op relief test uses the new default 0.2.
- `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` — `DEFAULT_RELIEF_DEPTH_PERCENT = 20`, `DEFAULT_SATURATION_PERCENT = 10`, `DEFAULT_CONTRAST_PERCENT = 10` no-track fallbacks.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` — six `SliderStepper` rows, wrappers, `BipolarSlider` deleted.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` — SliderStepper DOM assertions (via function-vnode props), relief commit via value-box `onBlur`, ordering tests re-derived in single flattened passes.
- `app/src/components/physic-paint/view/aquarelleColorPicker.test.ts` — old range-input CSS pin replaced by the SliderStepper + dialog-wide opt-out pins.
- `app/src/components/physic-paint/physicsPaintStudio.css` — custom slider block deleted, label mixed case, dialog-wide opt-out, slider-field/relief wrapper min-width rule.
- `CLAUDE.md` — "# UI copy" no-uppercase rule.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` — `onTriggerClick` two-branch toggle + toggle title.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — toggle contract test (both branches + persistence) and title assertions.
- `.claude/skills/efx-paint-emboss-light/SKILL.md`, `efx-paint-solid-bristle/references/dynamic-size.md`, `efx-paint-solid-bristle/references/verification-gates.md` — Task 1 defaults quoted (35/39/1, 50).
- `.claude/skills/efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md`, `.claude/skills/efx-paint-photo-placement/SKILL.md` + `references/photo-placement.md` — relief/grade defaults moved to 20 % / 10/10 and SliderStepper rows (deviation 3).

## Decisions Made

- New-track import defaults and controller no-track fallbacks are kept in lockstep (20 / 10 / 10); the `?? 0` absent-field fallback for old tracks stays neutral.
- SliderStepper rows pass `min`/`max` (commit clamps) rather than `sliderMin`/`sliderMax`, and wire only `onChange` — `onCommit` would double-fire the port because controller commit helpers have no equality guard.
- The relief gate title lives on the wrapper div (`SliderStepper` has no `title` prop).
- Auto-color trigger handler uses two explicit branches rather than a negated toggle, and persists in both branches.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] solidTuning shipped-default pressure-footprint test assumed the old 200 default**
- **Found during:** Task 1 (Shipped defaults)
- **Issue:** The second shipped-default test (`the shipped default 200 grows the REAL footprint only with REAL pen pressure`) renders via `makeRadiusEngine`, which uses `DEFAULT_SOLID_TUNING`; with `SOLID_PRESSURE_SIZE = 50` its `+20` / `+50` arithmetic and title would have stayed at 200-scale expectations.
- **Fix:** Retitled the test to the 50 default and updated the arithmetic to `shipped + 20 / (2 * 1080)` at sizePr 0.4 and `shipped + 50 / (2 * 1080)` at sizePr 1 (10 px base + 50 -> 60 px at full pressure).
- **Files modified:** packages/efx-watercolor/src/playground/solidTuning.test.ts
- **Verification:** solidTuning.test.ts 35 tests pass.
- **Committed in:** 271e97f5d (Task 1 commit)

**2. [Rule 1 - Bug] Store no-op test used 0.5 as "the current default"**
- **Found during:** Task 2 (Photo Reference modal)
- **Issue:** The same-value no-op test called `setPhotoReferenceReliefDepth(layerId, 0.5)` expecting a no-op; after the default moved to 0.2 that write is a real change.
- **Fix:** The no-op write now passes `0.2` (the new default).
- **Files modified:** app/src/stores/efxPaintStore.photoReference.test.ts
- **Verification:** efxPaintStore.photoReference.test.ts 19 tests pass.
- **Committed in:** 0c4a95363 (Task 2 commit)

**3. [Rule 1 - Bug] Skill docs quoted the old relief/grade defaults and the deleted BipolarSlider**
- **Found during:** Task 2 (Photo Reference modal)
- **Issue:** `.claude/skills/efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md` and `.claude/skills/efx-paint-photo-placement/SKILL.md` + `references/photo-placement.md` described relief depth default 50 % / 0.5, grade 0 and `BipolarSlider` rows — false after Task 2's ship.
- **Fix:** Updated to the shipped defaults (relief 20 % / 0.2, new-track saturation / contrast 0.1, hue / exposure 0), Studio SliderStepper rows, while keeping the dated UAT history notes truthful (annotated with the 261219-p9u move).
- **Files modified:** .claude/skills/efx-paint-decal-relief/SKILL.md, .claude/skills/efx-paint-decal-relief/references/decal-relief.md, .claude/skills/efx-paint-photo-placement/SKILL.md, .claude/skills/efx-paint-photo-placement/references/photo-placement.md
- **Verification:** grep shows no remaining stale "default 50" relief / "new-track default 0.5" / `BipolarSlider` mentions in `.claude/skills`.
- **Committed in:** 0c4a95363 (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (3 Rule 1)
**Impact on plan:** All auto-fixes were necessary for test coherence or doc truth directly caused by the shipped changes. No scope creep.

## Issues Encountered

None - all three tasks passed their gates on the first run.

## Gates

- **Task 1:** `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/emboss.test.ts src/determinismContract.test.ts src/playground/solidTuning.test.ts` (72 passed) → `pnpm --filter @efxlab/efx-watercolor run build` (ok) → `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` (18 passed) → `pnpm --filter efx-motion-editor run typecheck` (clean).
- **Task 2:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/stores/efxPaintStore.photoReference.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (696 passed) → typecheck (clean).
- **Task 3:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts src/components/physic-paint/view/aquarelleAutoColor.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts` (84 passed) → typecheck (clean).
- **Final re-run at HEAD:** package tests 72 passed; app 7 files / 732 tests passed; typecheck clean.

## Count-pin results (HEAD -> after)

| File | Literal | HEAD | After |
|------|---------|------|-------|
| Engine.ts | `azimuth: 125, elevation: 75, intensity: 2` | 1 | 0 |
| Engine.ts | `azimuth: 35, elevation: 39, intensity: 1` | 0 | 1 |
| emboss.test.ts | `azimuth: 125, elevation: 75, intensity: 2` | 2 | 0 |
| emboss.test.ts | `azimuth: 35, elevation: 39, intensity: 1` | 0 | 2 |
| bristles.ts | `SOLID_PRESSURE_SIZE = 200` / `= 50` | 1 / 0 | 0 / 1 |
| efxPaintStore.ts | `reliefDepth: 0.5,` / `0.2,` | 1 / 0 | 0 / 1 |
| efxPaintStore.ts | `saturation: 0,` / `0.1,` | 1 / 0 | 0 / 1 |
| efxPaintStore.ts | `contrast: 0,` / `0.1,` | 1 / 0 | 0 / 1 |
| physicsPaintPhotoReferenceController.ts | `DEFAULT_RELIEF_DEPTH_PERCENT = 50` / `= 20` | 1 / 0 | 0 / 1 |
| PhysicsPaintPhotoReferenceDialog.tsx | `BipolarSlider` / `type="range"` / `physics-paint-photo-reference-slider-input` | 5 / 3 / 3 | 0 / 0 / 0 |
| PhysicsPaintPhotoReferenceDialog.tsx | `SliderStepper` | 4 | 10 |
| PhysicsPaintPhotoReferenceDialog.tsx | `reveal` (case-insensitive) | 2 | 2 |
| physicsPaintStudio.css | `text-transform: uppercase;` in region 7115-8440 | 1 | 0 |
| physicsPaintStudio.css | `.physics-paint-photo-reference-slider-input` | 2 | 0 |
| PhysicsPaintAutoColorButton.tsx | `setAquarelleAutoColorMenuOpen(!open)` | 1 | 0 |
| PhysicsPaintAutoColorButton.tsx | `persistAquarelleAutoColor()` | 3 | 5 |
| PhysicsPaintAutoColorButton.tsx | `setAquarelleAutoColorEnabled(true)` / `(false)` | 0 / 0 | 1 / 1 |

## Live UAT rows handed to the user

- Paint light look at 35/39/1 on a fresh document (the sheet grain keeps its own baked light).
- Pressure size growth 50 px at full pen pressure (10 px base → 60 px).
- Reference import look at 10/10/20 (saturation 10%, contrast 10%, relief depth 20%).
- SliderStepper rows mixed-case with the Studio look; numeric entry clamps to each row's range.
- No uppercase anywhere in the Photo Reference modal (audio dialog included).
- Auto-color two-click toggle: click 1 = ON + menu open, click 2 = menu closed + OFF; the ON state persists across a Studio reopen.

## Threat Flags

None - no new network, IPC, persistence or trust-boundary surface introduced.

## Known Stubs

None.

## Next Phase Readiness

- All four artist items ship behind green tests and typecheck; the watercolor package dist is rebuilt.
- Remaining step: live Studio UAT on the six rows above.

---
*Quick task: 261219-p9u*
*Completed: 2026-12-19*

## Self-Check: PASSED

- FOUND: .planning/quick/261219-p9u-ui-arrangement-in-studio-image-reference/261219-p9u-SUMMARY.md
- FOUND: 271e97f5d
- FOUND: 0c4a95363
- FOUND: 07cdc6c88

