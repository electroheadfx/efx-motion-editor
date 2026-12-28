---
phase: 261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph
plan: 01
subsystem: paint-engine
tags: [photo-reveal, photo-reveal-opacity, photoRevealOpacity, applyPhotoRevealOpacity, photoRevealFollowOpacity, photoRevealFollowOpacityPercent, photoBasePickupRaster, syncPhotoBase, aquarelleBake, auto-color-dropdown, tablist, role-tab, role-tabpanel, Photo-opacity, Default-reset, paintPreferences, aquarelleAutoColor, aquarellePhotoSource, medium-engine, probe, skill-doc]

requires:
  - phase: 261228-jgk
    provides: "reference-first reveal photo source: resolvePhotoReferencePlacementAt, photoBaseReference, PRINT_PRESS_FULL"
  - phase: 261228-moi
    provides: "the Auto-color dropdown mode switch (replaced here by the two-tab strip), watercolor admission, the Opacity ceiling"
  - phase: 261228-obg
    provides: "watercolor reveal source-over photoInk, photoPrint script save, setPhotoBase / setUnderlay / bindPhotoBase contracts"
  - phase: 261227-e2b
    provides: "Blend pickup over the committed key cache: setUnderlay(pickup, false) + setPhotoBase(raster) split"
provides:
  - "the two-tab Auto-color dropdown (Auto color | Photo reveal: role=tablist strip, two role=tab buttons with aria-selected + .active, one rendered role=tabpanel; Auto color -> setAquarelleAutoColorEnabled(true) + persistAquarelleAutoColor(); Photo reveal -> setAquarellePhotoRevealEnabled(true) session-only; menu stays open; old mode switch removed; 28 px scoped CSS)"
  - "the persisted Auto-color pref photoRevealOpacity (0..100 integer percent or null = follow the compositing) + AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY + normalizeAutoColorPhotoRevealOpacity; signal aquarellePhotoRevealOpacity + compare-then-write setAquarellePhotoRevealOpacity, hydrated by hydrateAquarelleAutoColorOnce and persisted in the 5-field persistAquarelleAutoColor save"
  - "the shared pure placement rule applyPhotoRevealOpacity(placements, overridePercent) (null -> same array; set -> copies with opacity = clamp(override / 100, 0, 1)) + photoRevealFollowOpacityPercent(reference, recorded) (reference wins -> last recorded -> null)"
  - "live syncPhotoBase reads aquarellePhotoRevealOpacity.value, key appends ':' + (photoOpacity ?? 'follow') after height, engine.setPhotoBase(builder(applyPhotoRevealOpacity(placements, photoOpacity)))"
  - "aquarelleBake optional photoBasePickupRaster (precondition 'photoBasePickupRaster needs the photoBaseRaster option'): bind split setUnderlay(pickup, false) + setPhotoBase(raster) at the timed and legacy bind sites; absent -> shipped same-raster bind"
  - "controller Play + Apply bake sites: photoBaseRasterBuilder const, photoBaseRaster wrapper reading aquarellePhotoRevealOpacity.peek(), conditional photoBasePickupRaster spread"
  - "the Photo reveal tab's Photo opacity SliderStepper (label 'Photo opacity', ariaLabel 'Photo reveal opacity override', 0..100 step 1 precision 0, persist on commit) + Default reset (null + persist, disabled while following); photoRevealFollowOpacity threaded Studio -> PhysicsPaintStudioView -> PhysicsPaintCanvasActionStack -> PhysicsPaintAutoColorButton"
  - "skill docs: efx-paint-photo-placement and efx-paint-auto-color rewritten for the two-tab dropdown and the paint-only photo-reveal opacity override"
affects: [efx-paint-photo-placement skill, efx-paint-auto-color skill, PhysicsPaintAutoColorButton, physicsPaintStudio.css, packages/efx-watercolor bake, app paintPreferences, aquarelleAutoColor, aquarellePhotoSource]

actuals:
  tokens: 296000
  basis: touched
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Persisted nullable percent pref (0..100 int | null = follow): normalizeAutoColorPhotoRevealOpacity degrades non-finite to null and clamps/rounds; compare-then-write signal setter; the hydrate/persist snapshot carries every auto-color field"
    - "One pure placement transform applyPhotoRevealOpacity applied at every reveal photo-base build (live + bake); null -> array identity keeps the shipped law byte-identical"
    - "Bake option split photoBasePickupRaster: the 261227-e2b Blend pickup keeps the un-overridden compositing raster via setUnderlay(pickup, false) while setPhotoBase receives the overridden reveal raster; pickup without base fails closed"
    - "Sidebar tab idiom scoped into the 184 px Auto-color menu: role=tablist / role=tab / one rendered role=tabpanel, aria-selected + .active mirror the mode; 28 px CSS sits after the base sidebar tab rules beside the Stroke settings tabs"
    - "Follow display thread: Studio viewModel reads efxPaintVersion + aquarelleStrokesRevision, computes photoRevealFollowOpacityPercent, threads it through View -> ActionStack -> Button"

key-files:
  created: []
  modified:
    - app/src/lib/paintPreferences.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarellePhotoSource.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - .claude/skills/efx-paint-photo-placement/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "photoBasePickupRaster is decided at bake creation from aquarellePhotoRevealOpacity.peek(): the controller builds photoBaseRaster as a wrapper around photoBaseRasterBuilder(applyPhotoRevealOpacity(placements, aquarellePhotoRevealOpacity.peek())) and spreads photoBasePickupRaster only when the Blend pickup applies (the un-overridden builder output) — the peek is taken once per bake, so a re-render / re-bake reads the current override (a paint setting read at build time, like the reference itself)."
  - "applyPhotoRevealOpacity returns the placements array identity when the override is null (shipped law byte-identical) and otherwise copies each placement with opacity = Math.min(1, Math.max(0, overridePercent / 100)), never mutating the originals."
  - "Follow display order: photoRevealFollowOpacityPercent(reference, recorded) — the resolved reference placement's opacity percent rounded wins, else the last recorded placement's percent rounded, else null; the slider shows photoRevealOpacity ?? photoRevealFollowOpacity ?? 0."
  - "The 28 px two-tab CSS is scoped by .physics-paint-auto-color-menu .physics-paint-auto-color-tabs / .physics-paint-auto-color-tabs .physics-paint-options-tab(.active) / .physics-paint-auto-color-tab-panel and placed after the base sidebar tab rules (Stroke settings tabs idiom); compound specificity (0,2,0 / 0,3,0 vs 0,1,0 / 0,2,0) plus source order win the cascade."
  - "The live syncPhotoBase key appends ':' + (photoOpacity ?? 'follow') after height so a row change rebinds the photo base on the next tick; the 'follow' segment keeps the shipped key shape when the override is absent."
  - "Tab activation laws: Auto color tab calls setAquarelleAutoColorEnabled(true) then persistAquarelleAutoColor(); Photo reveal tab calls setAquarellePhotoRevealEnabled(true) only (session-only, never persists, stored Auto-color state untouched); the menu stays open on a tab switch; the active tab mirrors aquarellePhotoRevealEnabled."
  - "Default reset sets the override to null and persists (disabled while already following); the SliderStepper onChange sets the override with no save and onCommit persists once; the slider is disabled only by the component disabled prop."
  - "TDD task 1 (tdd=\"true\") committed as one atomic feat per task per project precedent (plan type execute; 'commit each task atomically') — no separate RED test-commit was created."
  - "The pre-existing RightSidebar rule() helper pins the FIRST '.physics-paint-options-tab {' match — the qv5 scoped override moved below the base sidebar tab rules instead of touching the pin (Rule 1 auto-fix, commit 564c3e78c)."

patterns-established:
  - "Nullable percent pref + compare-then-write signal + one pure placement transform: the override is read at build time (live value / bake peek), never recorded per stroke."
  - "Bake option split: a second raster option (photoBasePickupRaster) carries the un-overridden compositing raster while the reveal raster carries the paint override; supplying pickup without base fails closed."
  - "Scoped tab strip reusing the sidebar tab chrome — placement after the base rule set keeps first-match CSS pins intact."

requirements-completed: [qv5-01, qv5-02, qv5-03, qv5-04, qv5-05]

coverage:
  - id: D1
    description: "Two-tab Auto-color dropdown (Auto color | Photo reveal): role=tablist strip with two role=tab buttons (aria-selected, .active) and one rendered role=tabpanel per tab; Auto color tab activates setAquarelleAutoColorEnabled(true) + persistAquarelleAutoColor(); Photo reveal tab activates setAquarellePhotoRevealEnabled(true) only (session-only); menu stays open; old mode switch removed; 28 px scoped CSS"
    requirement: qv5-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (26 passed: tabs/tabByText/tabPanels, activation laws, exclusivity, menu stays open, old switch absent, scoped CSS pins); app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts (photoRevealFollowOpacity wiring pin)"
        status: pass
    human_judgment: true
    rationale: "The sidebar tab look, the active-tab mirror of the mode and the open-menu tab switch are visual / interaction behaviour — APPROVED (artist) 2026-12-28; automated pin tests are green."
  - id: D2
    description: "Photo opacity pref + row + Default reset + follow thread: photoRevealOpacity 0..100 integer or null = follow in paintPreferences (key, normalizeAutoColorPhotoRevealOpacity, load/save); signal aquarellePhotoRevealOpacity + compare-then-write setAquarellePhotoRevealOpacity (hydrate/persist 5-field); SliderStepper 'Photo opacity' (ariaLabel 'Photo reveal opacity override', 0..100 step 1 precision 0, persist on commit) + Default reset; photoRevealFollowOpacityPercent (reference -> last recorded -> null) threaded Studio -> View -> ActionStack -> Button"
    requirement: qv5-02
    verification:
      - kind: unit
        ref: "app/src/lib/paintPreferences.autoColor.test.ts (normalize / round-trip / 5 keys); app/src/components/physic-paint/view/aquarelleAutoColor.test.ts (signal, compare-then-write setter, hydrate/persist); app/src/components/physic-paint/view/aquarellePhotoSource.test.ts (photoRevealFollowOpacityPercent); app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (slider + commit persist + Default reset); app/src/components/physic-paint/PhysicsPaintStudio.test.ts (photoRevealFollowOpacity thread, 536 passed)"
        status: pass
    human_judgment: true
    rationale: "That the row reads the compositing opacity while following, that override 100 / 60 / 0 paint as stated, and that Default returns to the 40 % law (SPEC rows 4-9) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D3
    description: "Override scope — reveal photo base only: applyPhotoRevealOpacity (null -> same array; set -> copied placements, opacity clamp 0..1) at live syncPhotoBase (key ':' + (photoOpacity ?? 'follow'), setPhotoBase(builder(applyPhotoRevealOpacity(placements, photoOpacity)))) and at the Play + Apply bake sites (photoBaseRaster wrapper reading aquarellePhotoRevealOpacity.peek()); aquarelleBake photoBasePickupRaster (Blend pickup keeps the compositing raster via setUnderlay(pickup, false), setPhotoBase gets the overridden raster; pickup without base fails closed); ghost / compositor / H peek / Photo Reference dialog Opacity / payload untouched"
    requirement: qv5-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarellePhotoSource.test.ts (applyPhotoRevealOpacity identity + copies + clamp); app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts (syncPhotoBase key + override call); packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts (4 pickup-split tests, 29 passed); app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts (count-2 builder / pickup pins)"
        status: pass
      - kind: integration
        ref: "probe compare.mjs photo-blend / blender / neutral-identity / watercolor-50 — all 12 fields equal; baselines byte-identical"
        status: pass
    human_judgment: true
    rationale: "That the reveal paints at the override while the projection / ghost stays at 40 %, that H peek stays at the compositing opacity and that a re-render / re-bake reflects the current override (SPEC rows 4-12) is the artist's live UAT — APPROVED (artist) 2026-12-28."
  - id: D4
    description: "Parity & tests: pref load/save/normalize, setter compare-then-write, placement opacity mapping (reference + recorded placements), follow-percent helper, syncPhotoBase key + overridden setPhotoBase, bake pickup split + precondition, controller builder/pickup pins, dropdown row pins, untouched pins (peek, ghost, compositor, Blend pickup), mock shapes photoRevealOpacity: null in PhysicsPaintRightPanel.test.ts and PhysicsPaintPalette.test.ts"
    requirement: qv5-04
    verification:
      - kind: integration
        ref: "Task 3 automated chain: package build/check/vitest (78 files, 1996 passed | 8 skipped), app tsc, app vitest JSON allow-list (only pre-existing failures), four probe pairs PASS, baselines byte-identical"
        status: pass
    human_judgment: false
  - id: D5
    description: "Skill docs + gates + SUMMARY: efx-paint-photo-placement and efx-paint-auto-color carry the qv5 law (two-tab dropdown, Photo opacity row + Default reset, photoRevealOpacity pref/signal, applyPhotoRevealOpacity at live + bake, photoBasePickupRaster Blend split, untouched compositing paths, keyword greps); full gate chain exit 0; SUMMARY carries the 12 SPEC UAT rows verbatim"
    requirement: qv5-05
    verification:
      - kind: other
        ref: "grep keyword gates: photoRevealOpacity + photoBasePickupRaster (efx-paint-photo-placement); photoRevealOpacity + 'Photo opacity' + tablist (efx-paint-auto-color)"
        status: pass
      - kind: integration
        ref: "Task 3 verify chain: package build/check/vitest, app tsc + vitest allow-list, four probe run+compare pairs, baselines byte-identical, skill greps, SUMMARY gates"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-28
status: complete
uat: approved
uat_approved: 2026-12-28
plan_head_before: 574f79433da93194f5482acbce212f7108f1ee40
commits: 4
plan_head_after: 304726a3e9cffb9077851b246b6ad14d895343e9
---

# Phase 261228-qv5: Photo-reveal opacity override + two-tab Auto-color dropdown (SPECS/v2.2.1/GSD-QUICK-PROMPT-19-photo-reveal-opacity-override.md)

**Paint-only photo-reveal opacity override: persisted Auto-color pref `photoRevealOpacity` (0..100 % or null = follow) feeds `applyPhotoRevealOpacity` at the live `syncPhotoBase` (key segment `(photoOpacity ?? 'follow')`) and every bake path (`photoBaseRaster` wrapper, Bake `photoBasePickupRaster` split keeps the Blend pickup on the compositing raster), and the Auto-color dropdown becomes a two-tab strip (Auto color | Photo reveal) with the Photo opacity row + Default reset.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-19-photo-reveal-opacity-override.md` (read specs v2.2.1, Quick 19).

## Performance

- **Duration:** 14 min (quick task)
- **Started:** 2026-12-28T18:48:53Z
- **Completed:** 2026-12-28T19:02:25Z
- **Tasks:** 3
- **Files changed:** 22 unique files across the 4 commits (0 created, 22 modified: 14 in Task 1; 8 in Task 2; physicsPaintStudio.css again in the CSS fix; 2 skill docs in Task 3); SUMMARY left for the orchestrator docs commit.

## The law (quick 261228-qv5)

- **§1 Two-tab Auto-color dropdown (qv5-01, Task 2).** `PhysicsPaintAutoColorButton.tsx`: the moi mode-switch button is replaced by a `role="tablist"` strip (`class="physics-paint-options-tabs physics-paint-auto-color-tabs"`, `aria-label="Auto-color mode"`) holding two `role="tab"` buttons — `Auto color` (`aria-selected={!reveal}`, `.active`, onClick `setAquarelleAutoColorEnabled(true); persistAquarelleAutoColor();`) and `Photo reveal` (`aria-selected={reveal}`, onClick `setAquarellePhotoRevealEnabled(true)` only — session-only, never persists, stored Auto-color state untouched). Exactly one `role="tabpanel"` body renders per state: the Auto color panel (`aria-label="Auto color options"`) carries the shipped grid px row (2 / 4 / 16 px), the Canvas / Photo source row and the Re-sample stepper (no longer reveal-gated); the Photo reveal panel (`aria-label="Photo reveal options"`) carries the Photo opacity row. `{reveal ? … : …}` leaves the menu open on a tab switch; the active tab mirrors `aquarellePhotoRevealEnabled`; labels are mixed case; no checkbox input. The trigger button, bare R, Escape / outside-click close untouched. `physicsPaintStudio.css`: four scoped blocks (28 px `.physics-paint-auto-color-menu .physics-paint-auto-color-tabs`, `.physics-paint-auto-color-tabs .physics-paint-options-tab` flex 1 1 0 / height 28 px / padding 0 4px / font-size 11 px / line-height 28 px / white-space nowrap, the `.active` border-bottom-color `#181a1e !important`, `.physics-paint-auto-color-tab-panel` flex column gap 8 px min-width 0) placed after the base sidebar tab rules (Stroke settings tabs idiom), and `.physics-paint-auto-color-photo-opacity-reset` added to the photo-reference geometry-reset selector lists.
- **§2 The Photo opacity pref + signal + row + follow thread (qv5-02, Tasks 1 + 2).** `paintPreferences.ts`: `AutoColorPreferences.photoRevealOpacity: number | null`; `AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY = 'photoRevealOpacity'`; `normalizeAutoColorPhotoRevealOpacity(x)` (non-number / non-finite -> null; else `Math.min(100, Math.max(0, Math.round(x)))`); load + save normalize. `aquarelleAutoColor.ts`: signal `aquarellePhotoRevealOpacity` (default null) + compare-then-write `setAquarellePhotoRevealOpacity`, hydrated by `hydrateAquarelleAutoColorOnce`, persisted by `persistAquarelleAutoColor` (5-field save object). `aquarellePhotoSource.ts`: `photoRevealFollowOpacityPercent(reference, recorded)` — the resolved reference placement's `Math.round(opacity * 100)` wins, else the last recorded placement's percent, else null. UI row: `SliderStepper` `label="Photo opacity"`, `ariaLabel="Photo reveal opacity override"`, min 0, max 100, step 1, precision 0, `disabled={disabled}`, value `photoRevealOpacity ?? photoRevealFollowOpacity ?? 0`, `onChange={(value) => setAquarellePhotoRevealOpacity(value)}`, `onCommit={() => persistAquarelleAutoColor()}`; Default button (`class="physics-paint-auto-color-photo-opacity-reset"`, `disabled={disabled || photoRevealOpacity === null}`, `title="Follow the compositing opacity"`) sets `null` + persists. Studio: viewModel `photoRevealFollowOpacity` reads `efxPaintVersion` + `aquarelleStrokesRevision` and computes `photoRevealFollowOpacityPercent(launchContext ? resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) : null, getRecordedAquarellePhotoEvents())`; threaded `PhysicsPaintStudio` -> `PhysicsPaintStudioView` -> `PhysicsPaintCanvasActionStack` -> `PhysicsPaintAutoColorButton`.
- **§3 The override — reveal photo base only (qv5-03, Task 1).** `aquarellePhotoSource.ts`: ONE shared pure rule `applyPhotoRevealOpacity(placements, overridePercent)` — `null` returns the placements array identity; set copies each placement `{ ...placement, opacity: Math.min(1, Math.max(0, overridePercent / 100)) }` (originals never mutated). Live `AquarelleCanvasLayer.syncPhotoBase`: reads `const photoOpacity = aquarellePhotoRevealOpacity.value;`, key appends `+ ':' + (photoOpacity ?? 'follow')` after height, `engine.setPhotoBase(builder(applyPhotoRevealOpacity(placements, photoOpacity)))`. Bake `aquarelleBake.ts`: optional `photoBasePickupRaster`; precondition `'photoBasePickupRaster needs the photoBaseRaster option'` at `bakeProgressive` + legacy; bind split `setUnderlay(pickup, false)` only when pickup != null (else `setUnderlay(raster, false)`) and always `setPhotoBase(raster)` — the 261227-e2b Blend pickup keeps the compositing-opacity raster while the reveal print reading gets the overridden one. Controller `physicsPaintRotoPlayScriptController.ts`: at the Play and Apply sites a `photoBaseRasterBuilder` const, a `photoBaseRaster` wrapper calling `photoBaseRasterBuilder(applyPhotoRevealOpacity(placements, aquarellePhotoRevealOpacity.peek()))`, option `photoBaseRaster,` + conditional `photoBasePickupRaster` spread. NOT changed: ghost (`drawReferenceGhost`), placement compositor/bake (`combinePhotoByCoveragePixels`), H peek (`planPhotoPeekDraws`), Photo Reference dialog Opacity, payload / AQTL (v16), no per-stroke record.
- **§4 Parity & tests (qv5-04, Tasks 1 + 2 + Task 3 gate chain).** Pins moved and added in `paintPreferences.autoColor.test.ts` (5-field prefs, normalize, round-trip 60, out-of-range save, 5 literal keys), `aquarelleAutoColor.test.ts` (mock shapes, reset, signal/setter/hydrate/persist), `aquarellePhotoSource.test.ts` (identity via `toBe`, override 60 on reference + recorded, clamp, empty, reference wins -> 40, last recorded 60, 0.405 -> 41, null), `aquarelleLayerContract.test.ts` (syncPhotoBase key order + override call), `aquarelleBake.photoBase.test.ts` (4 pickup-split tests), `physicsPaintRotoPlayScriptController.photoBake.test.ts` (count-2 builder / pickup pins), `PhysicsPaintAutoColorButton.test.ts` (rewritten: tab helpers, 26 tests), `PhysicsPaintCanvasActionStack.test.ts` (prop wiring pin), `PhysicsPaintStudio.test.ts` (line 2511 import pin -> two-symbol literal; new qv5 describe, 2 tests; 536 passed), `PhysicsPaintRightPanel.test.ts` + `PhysicsPaintPalette.test.ts` (mock shapes `photoRevealOpacity: null`).
- **§5 Skill docs (qv5-05, Task 3).** `.claude/skills/efx-paint-photo-placement/SKILL.md` — description keywords `photoRevealOpacity, applyPhotoRevealOpacity, photoRevealFollowOpacityPercent, photoBasePickupRaster, Photo opacity, two-tab dropdown, tablist, role=tab, role=tabpanel, Photo reveal tab`; the "One mode switch" bullet replaced by "Two-tab dropdown (quick 261228-qv5)" + "Photo reveal opacity override (quick 261228-qv5)". `.claude/skills/efx-paint-auto-color/SKILL.md` — description drops the mode-switch phrase for the qv5 keywords; new "Two-tab Auto-color dropdown (quick 261228-qv5)" + "Photo opacity row + Default reset (quick 261228-qv5)" bullets; Seams row names `PhysicsPaintAutoColorButton.tsx` (two-tab Auto color | Photo reveal dropdown, Photo opacity row + Default reset).

## Task Commits

Each task was committed atomically:

1. **Task 1: Paint-only photo-reveal opacity override — pref + signal + shared placement rule -> live syncPhotoBase + bake pickup split** - `931181ca8` (feat) — 14 files (+497/-47)
2. **Task 2: Two-tab Auto-color dropdown (Auto color | Photo reveal) + Photo opacity row + Default reset + photoRevealFollowOpacity thread** - `330106952` (feat) — 8 files (+511/-304)
3. **CSS auto-fix (Rule 1, part of Task 2 scope)** - `564c3e78c` (fix) — 1 file (+30/-29)
4. **Task 3: Skill docs — two-tab Auto-color dropdown + photo-reveal opacity override** - `304726a3e` (docs) — 2 files (+91/-33)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `app/src/lib/paintPreferences.ts` — `photoRevealOpacity: number | null`, `AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY`, `normalizeAutoColorPhotoRevealOpacity`, load/save normalize.
- `app/src/lib/paintPreferences.autoColor.test.ts` — 5-field prefs, normalize tests, round-trip 60, out-of-range save, 5 literal keys.
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` — `aquarellePhotoRevealOpacity` signal, `setAquarellePhotoRevealOpacity` compare-then-write, hydrate + 5-field persist, re-export normalize.
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` — mock shapes, beforeEach reset, new signal / setter / hydrate / persist describe.
- `app/src/components/physic-paint/view/aquarellePhotoSource.ts` — `applyPhotoRevealOpacity` + `photoRevealFollowOpacityPercent`.
- `app/src/components/physic-paint/view/aquarellePhotoSource.test.ts` — new qv5 describes.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — `syncPhotoBase` reads the override, key embeds `(photoOpacity ?? 'follow')`, `setPhotoBase` gets the overridden placements.
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — syncPhotoBase pins + key order.
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` — `photoBasePickupRaster` option, precondition in bakeProgressive + legacy, bind split.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts` — 4 pickup-split tests.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — Play + Apply sites: `photoBaseRasterBuilder` const, `photoBaseRaster` wrapper, conditional `photoBasePickupRaster` spread.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts` — qv5 count-2 pins.
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts`, `app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts` — mock shapes gain `photoRevealOpacity: null`.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` — two-tab strip (`role=tablist` / two `role=tab` / one rendered `role=tabpanel`), Photo opacity SliderStepper, Default reset, `photoRevealFollowOpacity` prop.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — rewritten for the tabs + slider + Default reset + CSS pins (26 tests).
- `app/src/components/physic-paint/physicsPaintStudio.css` — scoped tab CSS + reset-button class (moved below the base sidebar tab rules in `564c3e78c`).
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx` + `.test.ts` — `photoRevealFollowOpacity` prop wiring + pin.
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — prop + pass to the stack.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` + `.test.ts` — viewModel `photoRevealFollowOpacity` (efxPaintVersion + aquarelleStrokesRevision reads; `photoRevealFollowOpacityPercent(resolvePhotoReferencePlacementAt(...), getRecordedAquarellePhotoEvents())`), import pin moved to the two-symbol literal, qv5 thread describe.
- `.claude/skills/efx-paint-photo-placement/SKILL.md`, `.claude/skills/efx-paint-auto-color/SKILL.md` — qv5 law docs + keyword lists.

## Pins moved

- `PhysicsPaintAutoColorButton.test.ts` — switch helpers -> tab helpers (`tabs` / `tabByText` / `tabPanels`), moi describe -> qv5 describe (tab strip roles / aria-selected / both activation laws / menu stays open / per-tab exclusivity / old switch absent / Photo opacity slider values + onCommit + Default reset + disabled / COMPONENT_SOURCE + CSS pins); 5-field save assertions.
- `aquarelleLayerContract.test.ts` — `setPhotoBase` expectation -> `applyPhotoRevealOpacity` call + key pin (`':' + (photoOpacity ?? 'follow')` order after height).
- `paintPreferences` / `aquarelleAutoColor` prefs objects and key counts — 4 keys -> 5 keys.
- `PhysicsPaintStudio.test.ts` — line 2511 `aquarellePhotoSource` import pin -> `"import { photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from './view/aquarellePhotoSource';"` + new `quick 261228-qv5 photoRevealFollowOpacity thread (Studio)` describe (2 tests).
- Re-sample + Studio pins — Re-sample stepper no longer reveal-gated (panel-based exclusivity); Studio viewModel pin for `photoRevealFollowOpacity`.
- `PhysicsPaintRightPanel.test.ts` / `PhysicsPaintPalette.test.ts` — mock shapes carry `photoRevealOpacity: null`.
- No other pins moved: peek / ghost / compositor / Blend pickup pins untouched; `coverage.test.ts` unchanged and green.

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| qv5-01 two-tab dropdown | Task 2 §1 | `PhysicsPaintAutoColorButton.test.ts` (26 passed), `PhysicsPaintCanvasActionStack.test.ts`, scoped CSS pins |
| qv5-02 Photo opacity pref + row + follow thread | Task 1 + Task 2 §2 | `paintPreferences.autoColor.test.ts`, `aquarelleAutoColor.test.ts`, `aquarellePhotoSource.test.ts`, `PhysicsPaintAutoColorButton.test.ts`, `PhysicsPaintStudio.test.ts` (536 passed) |
| qv5-03 override scope (reveal photo base only) | Task 1 §3 | `aquarellePhotoSource.test.ts`, `aquarelleLayerContract.test.ts`, `aquarelleBake.photoBase.test.ts` (29 passed), `physicsPaintRotoPlayScriptController.photoBake.test.ts`, probe compares PASS, baselines byte-identical |
| qv5-04 parity & tests | Tasks 1 + 2 + Task 3 gate chain | gate table below |
| qv5-05 skill docs + gates + SUMMARY | Task 3 §5 | keyword greps PASS; gate table below; this file |

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup ESM + DTS build success) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS (tsc --noEmit exit 0) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 78 files passed, 1996 passed | 8 skipped (2004) |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| 2b app suite | full app vitest JSON + node allow-list | PASS — only pre-existing failures (`src/lib/projectIoFailureDialog.test.ts`, `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`); 11606 tests, 11500 passed, 9 failed all inside the two allow-listed files, 1 skipped, 96 todo |
| 3a photo-blend probe | `run.mjs --gate photo-blend --scenario photo-blend` + `compare.mjs photo-blend` | PASS — all 12 fields equal (paper 2ef0cde0 / transparent 72bd70df / white 97c0dc09 / pigment 44e9fa5b, 512x512) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb, 512x512) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — all 12 fields equal (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, 256x256) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — all 12 fields equal (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f, 1080x1080) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | PASS — baselines byte-identical (status empty) |
| 4 skill doc greps | photoRevealOpacity + photoBasePickupRaster (efx-paint-photo-placement); photoRevealOpacity + `Photo opacity` + tablist (efx-paint-auto-color) | PASS |
| 5 SUMMARY | this file | exists, non-empty, 12 SPEC UAT rows verbatim, 12 status cells awaiting artist sign-off |

## Decisions Made

- `photoBasePickupRaster` is decided at bake creation from `aquarellePhotoRevealOpacity.peek()`: the controller builds `photoBaseRaster` as a wrapper around `photoBaseRasterBuilder(applyPhotoRevealOpacity(placements, aquarellePhotoRevealOpacity.peek()))` and spreads `photoBasePickupRaster` only when the Blend pickup applies (the un-overridden builder output) — the peek is taken once per bake, so a re-render / re-bake reads the current override (a paint setting read at build time, like the reference itself).
- `applyPhotoRevealOpacity` returns the placements array identity when the override is null (shipped law byte-identical) and otherwise copies each placement with `opacity = Math.min(1, Math.max(0, overridePercent / 100))`, never mutating the originals.
- Follow display order: `photoRevealFollowOpacityPercent(reference, recorded)` — the resolved reference placement's opacity percent rounded wins, else the last recorded placement's percent rounded, else null; the slider shows `photoRevealOpacity ?? photoRevealFollowOpacity ?? 0`.
- The 28 px two-tab CSS is scoped by `.physics-paint-auto-color-menu .physics-paint-auto-color-tabs` / `.physics-paint-auto-color-tabs .physics-paint-options-tab(.active)` / `.physics-paint-auto-color-tab-panel` and placed after the base sidebar tab rules (Stroke settings tabs idiom); compound specificity (0,2,0 / 0,3,0 vs 0,1,0 / 0,2,0) plus source order win the cascade.
- The live `syncPhotoBase` key appends `':' + (photoOpacity ?? 'follow')` after height so a row change rebinds the photo base on the next tick; the `'follow'` segment keeps the shipped key shape when the override is absent.
- Tab activation laws: Auto color tab calls `setAquarelleAutoColorEnabled(true)` then `persistAquarelleAutoColor()`; Photo reveal tab calls `setAquarellePhotoRevealEnabled(true)` only (session-only, never persists, stored Auto-color state untouched); the menu stays open on a tab switch; the active tab mirrors `aquarellePhotoRevealEnabled`.
- Default reset sets the override to null and persists (disabled while already following); the SliderStepper `onChange` sets the override with no save and `onCommit` persists once; the slider is disabled only by the component `disabled` prop.
- TDD task 1 (`tdd="true"`) committed as one atomic feat per task per project precedent (plan type execute; "commit each task atomically") — no separate RED test-commit was created.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Scoped Auto-color tab CSS shadowed the base sidebar tab rule in the RightSidebar first-match pin**
- **Found during:** Task 3 (full gate chain — app vitest allow-list)
- **Issue:** `PhysicsPaintRightSidebar.test.ts` `rule(selector)` matches the FIRST `selector\s*{` in `physicsPaintStudio.css`. The qv5 scoped rule `.physics-paint-auto-color-tabs .physics-paint-options-tab {` (placed at line 1710, above the base `.physics-paint-options-tab {` at 2179) contains the literal `.physics-paint-options-tab {`, so `rule('.physics-paint-options-tab')` returned the scoped block — missing `text-transform: none` and `min-width: 0` — and 2 pre-existing assertions failed.
- **Fix:** Moved the qv5 scoped tab CSS block below the base sidebar tab rules, right after `.physics-paint-stroke-settings-tabs .physics-paint-options-tab.active` (the existing scoped-override neighborhood); cascade unchanged (compound specificity + source order still win). No pin edited, no selector renamed, same 28 px look.
- **Files modified:** `app/src/components/physic-paint/physicsPaintStudio.css`
- **Verification:** `PhysicsPaintRightSidebar.test.ts` (11 passed) + `PhysicsPaintAutoColorButton.test.ts` (26 passed); full app suite allow-list green.
- **Committed in:** `564c3e78c` (separate fix commit, Task 2 scope)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** No scope creep — the CSS move keeps the planned look and the pre-existing CSS pin intact; one extra fix commit (`564c3e78c`) added to the measured commit count (4).

## Issues Encountered

- `src/lib/physicPaintBridge.test.ts` (test "63-05 brush-tip realm channels import round trip through the main realm answers with the same operationId and publishes the catalog before the answer") timed out at its 20 s budget in two full-suite runs while the host was under heavy external load (load average ~30 on 16 cores from mediaanalysisd + Backblaze). It passes alone (222 passed | 1 skipped, 3.0 s) and passed in the final full-suite verify run — a pre-existing contention flake noted in the test's own comment ("Re-importing the whole bridge graph under full-suite CPU contention is the slow part"). No code change; not caused by the qv5 diff.
- No other failures: package build / check / suite, app tsc, the four probe compares and the baselines check passed on first execution once the CSS rule placement was fixed.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-28)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-28.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Open the Auto-color dropdown | two tabs — `Auto color` and `Photo reveal` (sidebar tab look); the active tab is the current mode; selecting a tab activates its mode and shows only its settings; the menu stays open on a tab switch | APPROVED |
| 2 | Auto color tab | only the Auto-color settings: sample size 2/4/16 px, source Canvas/Photo, Re-sample | APPROVED |
| 3 | Photo reveal tab | only the Photo-reveal settings: the Photo opacity override row | APPROVED |
| 4 | Photo reference Opacity e.g. 40 %; photo reveal (R) with the Medium response | the photo reveals at the compositing opacity (40 %) — today's law unchanged | APPROVED |
| 5 | Auto-color dropdown: set the Photo opacity override to 100; paint photo reveal over the photo | the photo reveals at full strength (100 %) — the projection/ghost stays at 40 % | APPROVED |
| 6 | Override at e.g. 60; paint, then several passes | the reveal paints at the override opacity; the compositing stays at 40 % | APPROVED |
| 7 | Override 0 | the reveal deposits nothing (empty photo base) | APPROVED |
| 8 | Default reset (follow the compositing) | the row reads the compositing opacity again; the reveal paints at 40 % as in row 4 | APPROVED |
| 9 | Hold H (peek) with an override active | the peek shows the photo at the compositing opacity (unchanged) | APPROVED |
| 10 | Undo / redo, leave-reopen, Apply, Play Script bake | the reveal strokes replay with the same opacity (the bake reads the same override) | APPROVED |
| 11 | Change the override after painting (re-render / re-bake) | the re-render reflects the current override (a paint setting read at build time, like the reference itself) | APPROVED |
| 12 | Trigger button, bare R, manual colour pick | unchanged — the three-mode cycle, the trigger toggle, the manual pick's reveal clear; existing records byte-identical | APPROVED |

- Live UAT status: **APPROVED** (12/12 rows) — artist live UAT 2026-12-28.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe compares unchanged, baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-28)

_All 12 rows above: artist APPROVED live in the Studio on 2026-12-28._

- Shipped law accepted as-is — no retune. Post-qv5 fixes approved in the same live UAT session: the Auto-color trigger only opens/closes the menu and never changes the paint colour mode — Photo reveal stays ON (a14073bca); the script save accepts photo placement markers — Rust `validate_engine_payload_photo` (dd8007e8d).

## Next Phase Readiness

- The Auto-color dropdown is a two-tab strip (Auto color | Photo reveal) reusing the sidebar tab idiom at 28 px; selecting a tab activates its mode (`Auto color` persists, `Photo reveal` is session-only); the menu stays open; the old mode switch is gone.
- `photoRevealOpacity` (0..100 integer or null = follow) is a persisted Auto-color pref; the Photo reveal tab's Photo opacity row edits it (persist on commit) and Default returns to follow; the follow display reads the resolved reference placement, else the last recorded placement, else 0.
- The override applies ONLY to the reveal photo base — live `syncPhotoBase` (key `(photoOpacity ?? 'follow')`) and every bake path (`photoBaseRaster` wrapper at Play + Apply); the Blend pickup keeps the compositing raster through `photoBasePickupRaster`; ghost, compositor, H peek, Photo Reference dialog Opacity and payload / AQTL v16 untouched.
- Automated proof: package build / check / suite (78 files, 1996 passed | 8 skipped), app tsc + suite (pre-existing failures only), probe photo-blend / blender / neutral-identity / watercolor-50 compares unchanged, baselines byte-identical, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph*
*Completed: 2026-12-28 — artist UAT APPROVED 2026-12-28 (12/12 rows)*

## Self-Check: PASSED

- FOUND: `.planning/quick/261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph/261228-qv5-SUMMARY.md`
- FOUND: 931181ca8 (ancestor of HEAD)
- FOUND: 330106952 (ancestor of HEAD)
- FOUND: 564c3e78c (ancestor of HEAD)
- FOUND: 304726a3e (ancestor of HEAD)
- Ledger: plan_head_before `574f79433da93194f5482acbce212f7108f1ee40`, plan_head_after `304726a3e9cffb9077851b246b6ad14d895343e9`, measured commits 4 (= frontmatter `commits: 4`)
- Coverage block: `uat.classify-coverage` → mode coverage, total 5 (D1–D5), `missing_block: false`, `errors: []`; D4/D5 auto-passed; D1–D3 human judgment (artist APPROVED 2026-12-28)
- UAT rows: 12 SPEC rows verbatim, 12 status cells; SUMMARY gates exit 0
