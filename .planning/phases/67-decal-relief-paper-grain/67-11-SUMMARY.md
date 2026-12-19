---
phase: 67-decal-relief-paper-grain
plan: 11
subsystem: efx-paint-photo-reference-dialog
tags: [efx-paint, photo-reference, relief-depth, controller, dialog, studio-wiring, tdd, fixtures, app]
requires:
  - 67-08
  - 67-09
  - 67-10
provides:
  - "PhysicsPaintPhotoReferencePorts gains setReliefDepth(layerId, reliefDepth) (default fail-closed { ok: false, reason: 'no-photo-reference' }); the controller exposes reliefDepthPercent (Math.round(track.reliefDepth * 100), DEFAULT_RELIEF_DEPTH_PERCENT = 100 with no track) and commitReliefDepth(percent) (drops non-finite, calls setReliefDepth(layerId, percent / 100)) (D-01, D-03)"
  - "PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE = 'Relief depth needs a decal with a Height map' exported; the dialog gains the optional reliefDepthAvailable prop and renders the Relief depth row (aria-label 'Relief depth', role slider, aria-valuemin 0, aria-valuemax 100, aria-valuenow reliefDepthPercent, output readout, disabled when !hasSource || reliefDepthAvailable === false, title PHOTO_REFERENCE_EMPTY_SOURCE / PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE) inside the Compositing accordion after the Opacity block (D-02, D-03)"
  - "Studio imports setPhotoReferenceReliefDepth, routes ports.setReliefDepth to it, derives referencePaintReliefDepthAvailable from imageStore.decalSets membership of the live verdict ref (D-02), passes reliefDepthAvailable through the referenceDialog bundle + memo deps, and forwards reliefDepth: referenceTrack.reliefDepth into recordAquarellePhotoPlacement (D-01)"
  - "The last two photo-event fixtures (physicsPaintRotoScriptClipboard.photo.test.ts photoEvent + photoInput, studioScriptSnapshotController.photo.test.ts fixturePhoto) carry reliefDepth: 1; whole-app tsc --noEmit exits 0 — the required-field ripple started in 67-03 is closed"
affects:
  - 67-04
  - 67-06
actuals:
  tokens: 7868
  tasks: 2
  commits: 3
plan_head_before: 4c55388a0d343fb0b1440db5baa1d4b241fdea87
plan_head_after: 8c29806550671140d99084ea41d04c20b1c72798
tech-stack:
  added: []
  patterns:
    - "Display-preference controller plumbing: read a 0..100 percent from the accepted track (default constant when no track) + commit(percent) that drops non-finite input and routes percent / 100 through a fail-closed port"
    - "Dialog disabled/title gate composed at the view: !hasSource -> PHOTO_REFERENCE_EMPTY_SOURCE, reliefDepthAvailable === false -> PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE, otherwise enabled; native disabled attribute, no warning line"
    - "Studio availability predicate from decal-set membership: imageStore.decalSets.value.some((set) => set.id === verdict.ref) feeds the memoized dialog bundle and its memo dep list"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
    - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
key-decisions:
  - "The Relief depth row sits inside the Compositing accordion right after the Opacity block so the first output/aria-label lookups in the existing dialog tests stay bound to Opacity."
  - "The controller drops a non-finite percent before calling setReliefDepth(layerId, percent / 100); the store's setPhotoReferenceReliefDepth remains the fail-closed range authority (D-01)."
  - "referencePaintReliefDepthAvailable is true only when the live verdict ref names an imageStore.decalSets entry (a converted decal always carries a Height map, D-02); a plain image source disables the row with PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE and no source shows PHOTO_REFERENCE_EMPTY_SOURCE."
  - "The Paint record call forwards referenceTrack.reliefDepth verbatim from the live track the handler already holds — never a stale closure — into the required AquarellePhotoPlacementInput.reliefDepth field (T-67-24)."
  - "The relief block reuses the opacity block's CSS selectors via grouped selectors (.physics-paint-photo-reference-relief / -relief-labels / -relief output) instead of duplicating the styling."
patterns-established:
  - "Percent-slider display preference: controller percent read + commit(percent) over a fail-closed port; view renders the custom rail/fill/thumb + invisible range input pattern and the disabled/title gate."
  - "Studio dialog bundle growth: a new availability input joins the memo dep list, the bundle literal, and the text-pin tests together (bundle literal, props interface, destructured props, mutation forbid list)."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "Controller exposes reliefDepthPercent (default 100 without a track, Math.round(track.reliefDepth * 100) otherwise) and commitReliefDepth(percent) routing percent / 100 through the fail-closed setReliefDepth port and dropping non-finite input"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#usePhysicsPaintPhotoReferenceController (50-UAT, dialog state machine) > reliefDepthPercent reads the track depth and commitReliefDepth routes percent / 100 through setReliefDepth (D-01, D-03)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#usePhysicsPaintPhotoReferenceController (50-UAT, dialog state machine) > reports the defaults when no photo/reference track exists (empty-source state)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Dialog renders the Relief depth slider row in the Compositing accordion after Opacity — role slider, aria-valuemin 0 / aria-valuemax 100 / aria-valuenow, 40% readout, disabled + title gate for no source and reliefDepthAvailable false, onInput commits 25 -> 0.25; CSS shares the opacity block selectors"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog view (50-UAT, render + accessibility) > renders the Relief depth slider with the live aria-valuenow and readout (D-02, D-03)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog view (50-UAT, render + accessibility) > disables the Relief depth slider without a source or for a non-decal source and titles the gate (D-02)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog view (50-UAT, render + accessibility) > commits the Relief depth slider percent through setReliefDepth (D-03)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#quick 261218-vgz — PhysicsPaintPhotoReferenceDialog accordions, geometry and compositing > renders the Relief depth slider inside the Compositing accordion after the Opacity slider"
        status: pass
    human_judgment: false
  - id: D3
    description: "Studio imports setPhotoReferenceReliefDepth, routes the setReliefDepth port, derives referencePaintReliefDepthAvailable from decal-set membership, passes reliefDepthAvailable through the memoized dialog bundle, and records reliefDepth: referenceTrack.reliefDepth in the Reference Paint payload"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#Physics Paint photo reference dialog mount + Escape re-lock (50-UAT/50-05, S5/D-13/D-06) > wires the section ports to the store setters (display preferences)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#Physics Paint photo reference dialog structural lock (WR-03) > feeds the photo reference dialog from a memo whose input list carries no reveal term"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-01 reference Paint handler contract (D-01, D-02, D-03, D-14, PROJ-04) > records the placement payload from the live reference track and rolls back on a failed re-render"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > imports the resolver and computes paintAvailability from live Studio state"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > passes paintAvailability through the referenceDialog bundle and re-resolves on every availability input"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint append ordering (D-08, D-09, D-15, PROJ-04; 261217-s2u D-01, D-02) > never mutates the reference placement state from the paint path"
        status: pass
    human_judgment: false
  - id: D4
    description: "The last two photo-event fixtures carry reliefDepth: 1 and the whole-app tsc --noEmit exits 0 (the required-field reliefDepth ripple is closed)"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts (8 passed) + app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts (12 passed)"
        status: pass
      - kind: automated_ui
        ref: "pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit (546 tests passed, tsc exit 0)"
        status: pass
    human_judgment: false
duration: 3 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 11: Relief Depth Modal Row + Studio Wiring + Ripple-Closing tsc Gate Summary

**Photo Reference Relief depth slider (controller port + dialog row in the Compositing accordion) wired to setPhotoReferenceReliefDepth, gated on decal-set membership, recorded into the AquarellePhotoEvent, with whole-app tsc --noEmit green**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-19T10:51:02Z
- **Completed:** 2026-12-19T10:54:20Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts`: adds the `setReliefDepth` port (Phase 67 PROJ-13 D-01, default `{ ok: false, reason: 'no-photo-reference' }`), `reliefDepthPercent` (Math.round(track.reliefDepth * 100), `DEFAULT_RELIEF_DEPTH_PERCENT = 100` with no track), `commitReliefDepth(percent)` (drops non-finite input, calls `setReliefDepth(layerId, percent / 100)`), `PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE = 'Relief depth needs a decal with a Height map'`, and the header-comment display-preference note.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx`: imports the gate copy, gains the optional `reliefDepthAvailable` prop (last member, destructured), and renders the Relief depth row after the Opacity block inside the Compositing accordion — wrapper `physics-paint-photo-reference-relief`, labels `physics-paint-photo-reference-relief-labels`, `<output>{reliefDepthPercent}%</output>`, and the custom slider (rail/fill/thumb + range input `id="physics-photo-reference-relief-depth"`, `aria-label="Relief depth"`, role slider, `aria-valuemin={0}`/`aria-valuemax={100}`/`aria-valuenow={reliefDepthPercent}`, disabled when `!hasSource || reliefDepthAvailable === false`, title `PHOTO_REFERENCE_EMPTY_SOURCE` / `PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE`, `onInput` -> `commitReliefDepth(Number(value))`).
- `app/src/components/physic-paint/physicsPaintStudio.css`: the relief block shares the opacity block, labels and output rules via grouped selectors.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts`: `makeTrack` gains `reliefDepth: 1`; `createHarness` gains the `setReliefDepth` fake (track-null fail-closed, else mutates `state.track.reliefDepth`); adds the no-track default, controller read/commit, slider view, disabled/title gate, onInput commit and Compositing ordering rows.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: imports `setPhotoReferenceReliefDepth`; routes `setReliefDepth` to it in `photoReferenceSectionPortsRef`; computes `referencePaintReliefDepthAvailable = referencePaintSourceVerdict !== null && imageStore.decalSets.value.some((set) => set.id === referencePaintSourceVerdict.ref)` (D-02); adds it to the `referenceDialogPropsMemo` deps; passes `reliefDepthAvailable` in the bundle after `paintAvailability`; forwards `reliefDepth: referenceTrack.reliefDepth` into `recordAquarellePhotoPlacement` (D-01).
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`: pins the setReliefDepth port line; updates the exact memo bundle, props interface and destructured props literals; pins `reliefDepth: referenceTrack.reliefDepth,`; adds `setPhotoReferenceReliefDepth` to the mutation forbid list; pins the availability line + decal-set membership expression; adds `referencePaintReliefDepthAvailable` to the memo deps loop and the `reliefDepthAvailable` bundle prop.
- Fixture sweep: `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts` (`photoEvent` createPhotoEvent input + `photoInput` literal) and `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts` (`fixturePhoto`) each add `reliefDepth: 1,` beside `blendMode`.
- Verify: Task 1 dialog test 82 passed. Task 2 watercolor build OK, Studio + clipboard.photo + snapshot.photo 546 passed (3 files), `tsc --noEmit` exit 0.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN for Task 1):

1. **Task 1 (RED): add failing test for relief depth controller and dialog row** - `520bd8f26` (test)
2. **Task 1 (GREEN): add relief depth controller port and dialog row** - `6aefcd63d` (feat)
3. **Task 2: wire relief depth through Studio and sweep photo fixtures** - `8c2980655` (feat)

**Plan metadata:** final `docs(67-11)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` - setReliefDepth port, reliefDepthPercent, commitReliefDepth, PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE, DEFAULT_RELIEF_DEPTH_PERCENT, default port fail-closed, header note
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` - reliefDepthAvailable prop, Relief depth row (slider + readout + disabled/title gate) in the Compositing accordion after Opacity
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` - harness track reliefDepth + setReliefDepth fake; controller, slider, gate, commit and ordering rows
- `app/src/components/physic-paint/physicsPaintStudio.css` - relief block shares the opacity block/labels/output selectors
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - setPhotoReferenceReliefDepth import + port, referencePaintReliefDepthAvailable, memo dep + reliefDepthAvailable bundle prop, reliefDepth record line
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated bundle/props/destructure literals, port + payload pins, mutation forbid entry, availability + memo dep pins
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts` - `reliefDepth: 1` in photoEvent + photoInput fixtures
- `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts` - `reliefDepth: 1` in fixturePhoto

## Decisions Made

- The Relief depth row sits inside the Compositing accordion right after the Opacity block so the first `<output>` and `aria-label` lookups in the existing dialog test stay bound to Opacity.
- The controller drops a non-finite percent before calling `setReliefDepth(layerId, percent / 100)`; the store's `setPhotoReferenceReliefDepth` remains the fail-closed range authority (D-01).
- `referencePaintReliefDepthAvailable` is true only when the live verdict ref names an `imageStore.decalSets` entry (a converted decal always carries a Height map, D-02); a plain image source disables the row with `PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE`, no source shows `PHOTO_REFERENCE_EMPTY_SOURCE`.
- The Paint record call forwards `referenceTrack.reliefDepth` verbatim from the live track the handler already holds (never a stale closure) into the required `AquarellePhotoPlacementInput.reliefDepth` field (T-67-24).
- The relief block reuses the opacity block's CSS selectors via grouped selectors instead of duplicating the styling.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's modal row + Studio wiring slice is complete: the Relief depth control renders in the Photo Reference modal's Compositing accordion, defaults 100%, disables for a non-decal source, and commits through `setPhotoReferenceReliefDepth` (display preference).
- The whole-app `tsc --noEmit` gate is green again — the required `reliefDepth` field ripple that started in 67-03 is closed; later app tsc gates (67-04/67-06) are unblocked.
- No blockers.

---

## TDD Gate Compliance

- **Task 1 RED:** `520bd8f26` (`test(67-11): add failing test for relief depth controller and dialog row`) — target `PhysicsPaintPhotoReferenceDialog.test.ts > usePhysicsPaintPhotoReferenceController (50-UAT, dialog state machine) > reliefDepthPercent reads the track depth and commitReliefDepth routes percent / 100 through setReliefDepth (D-01, D-03)` failed with `expected undefined to be 40` (no controller `reliefDepthPercent`); 82 collected, 76 passed, 6 failed — the no-track row failed `expected undefined to be 100` and the four view rows failed `Missing element with aria-label Relief depth`; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-11/record-task1.json`, raw `.gsd/tdd-evidence/67-11/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `6aefcd63d` — descends from RED; Task 1 verify command exits 0: 82 passed.
- **Task 2:** `8c2980655` — `type="auto"` (no TDD gate); Task 2 verify command exits 0: watercolor build OK, 546 tests passed (3 files), `tsc --noEmit` exit 0.
- **Semantic assessment:** every RED failure was the planned Task 1 behavior — absent `reliefDepthPercent` controller field and absent Relief depth slider row; no import, syntax, fixture or load faults; no pre-existing assertion was loosened (the Studio text-pin literals were extended, never weakened).
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- Verified files exist: `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts`, `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx`, `app/src/components/physic-paint/physicsPaintStudio.css`, `app/src/components/physic-paint/PhysicsPaintStudio.tsx`, `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`, `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts`, `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts`, `.planning/phases/67-decal-relief-paper-grain/67-11-SUMMARY.md`
- Verified commits are ancestors of HEAD: `520bd8f26`, `6aefcd63d`, `8c2980655`
