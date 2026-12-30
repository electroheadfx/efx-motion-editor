---
phase: 261230-fe1-in-studio-change-modals-positions-set-ph
plan: 01
subsystem: ui
tags: [floating-dialog-seat, window-center, photo-reference-dialog, document-sound-modal, mutual-exclusion, studio]

requires:
  - phase: 261218-vgz
    provides: "Photo Reference dialog session drag memory + canvas-region first-open seat; Document sound modal canvas left-top seat + session memory; Document sound launcher in the canvas action stack"
  - phase: 261230-7c0
    provides: "dev tree at HEAD 2cf8ba67a (studio CSS + tests baseline)"

provides:
  - "floatingDialogWindowSeat.ts — ONE shared windowCenterSeatOffset(surface) helper: first-open seat centred in the window on both axes from the surface's own rendered rect (Math.round((window.innerWidth - width) / 2) / ((window.innerHeight - height) / 2), clamped >= 0), null when the surface or window measures zero (card stays at its origin)"
  - "Photo Reference dialog + Document sound modal both call windowCenterSeatOffset(surface) in the before-paint useLayoutEffect([open]); rememberedOffset / rememberedAudioOffset session drag memory and the translate reapply are unchanged; the old canvas-region seat constants/functions deleted from both views"
  - "Mutual exclusion: openReferenceDialog sets audioModalTarget.value = null before opening; shared openAudioModal(clipId) opener closes the Photo Reference dialog through closeReferenceDialog() only when referenceDialogOpen.peek() is true — used by toggleDocumentSoundModal (both open branches), audioSectionPortsRef.onSelectClip and onDocumentSoundDblClick"
  - "Source-grep test assertions updated in the three existing test files to the new seat + exclusivity laws; physicsPaintStudio.css seat comment rewritten (no selector/declaration change)"
affects: [app/src/components/physic-paint/view/floatingDialogWindowSeat.ts, PhysicsPaintPhotoReferenceDialog, PhysicsPaintAudioModalView, PhysicsPaintStudio, physicsPaintStudio.css]

actuals:
  tokens: 29000
  basis: touched
  tasks: 2
  commits: 2
  plan_head_before: 2cf8ba67abd1ee7cd12fedccba728db2768efdc8
  plan_head_after: 4e46a483284038b485e11e6727e1804bb601a9a4

tech-stack:
  added: []
  patterns:
    - "Shared seat helper module (floatingDialogWindowSeat.ts, banner-comment style of floatingSheetStack.ts): the two Studio floating cards delegate to ONE window-center seat so they can never diverge; each card centres its own rendered size (reference 300 px, audio 340 px)"
    - "One shared sound-modal opener openAudioModal(clipId): every open path (canvas-stack toggle, sidebar Audio row click, timeline sound-band dblclick) routes through it; the cross-close goes through the ONE close path closeReferenceDialog guarded on referenceDialogOpen.peek() (no store write when already closed); callbacks only, never during render"
    - "Signal writes are equality-guarded (@preact/signals), so the unconditional audioModalTarget.value = null in openReferenceDialog is a safe no-op when the sound modal is already closed"

key-files:
  created:
    - app/src/components/physic-paint/view/floatingDialogWindowSeat.ts
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css

key-decisions:
  - "One shared windowCenterSeatOffset(surface) helper in floatingDialogWindowSeat.ts (both axes centred, null when unmeasurable) — both dialog views delegate to it so the two cards can never diverge (261230-fe1-01)."
  - "Position memory unchanged: rememberedOffset / rememberedAudioOffset still win after a drag; the before-paint useLayoutEffect([open]) and the header drag clamps are untouched; only the first-open seat call changed to windowCenterSeatOffset(surface) (261230-fe1-01)."
  - "Mutual exclusion: openReferenceDialog clears audioModalTarget; all three sound-modal open paths route through one openAudioModal(clipId) that closes the Photo Reference dialog via closeReferenceDialog() only when referenceDialogOpen.peek() is true; closing one modal never opens the other (261230-fe1-02)."

patterns-established:
  - "Cross-modal exclusivity through ONE shared opener + the ONE close path (closeReferenceDialog) — no duplicated close logic, guarded on .peek() so an already-closed modal costs no store write"

requirements-completed: []

coverage:
  - id: D1
    description: "Photo Reference dialog first-opens beside the canvas action stack, vertically centred in the canvas region (height only, from its own rendered size) via the shared rightCanvasCenterSeatOffset helper"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#dialog position memory + first-open seat"
        status: pass
    human_judgment: true
    rationale: "Seat is visual layout in the live app — APPROVED (artist) live UAT 2026-12-30 after UAT round 1 (window-centred → beside the canvas action stack, vertically centred); the source-grep test pins the shared helper call and the seat law."
  - id: D2
    description: "Document sound modal first-opens at the same seat via the shared rightCanvasCenterSeatOffset helper"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts#quick 261230-fe1 — sound modal first-open seat is the shared right-canvas centre-height law with session memory"
        status: pass
    human_judgment: true
    rationale: "Seat is visual layout in the live app — APPROVED (artist) live UAT 2026-12-30; same seat as the Photo Reference card."
  - id: D3
    description: "Opening the Photo Reference dialog closes the Document sound modal (openReferenceDialog clears audioModalTarget)"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#auto-switches Visibility on when the dialog opens with a selected source (quick 261218-vgz UAT round 4)"
        status: pass
    human_judgment: true
    rationale: "Live interaction behaviour (opening one card visibly closes the other) — APPROVED (artist) live UAT 2026-12-30; the source-grep pins the openReferenceDialog body."
  - id: D4
    description: "Opening the Document sound modal from every entry point (canvas-stack toggle, sidebar Audio row click, timeline sound-band dblclick) closes the Photo Reference dialog through closeReferenceDialog"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#header launcher auto-selects the first clip (empty state at zero); dblclick targets the clip"
        status: pass
    human_judgment: true
    rationale: "Live interaction behaviour from three entry points — APPROVED (artist) live UAT 2026-12-30; each path closes the reference dialog."
  - id: D5
    description: "Three focused source-grep test files updated to the new laws and green; tsc --noEmit clean"
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts"
        status: pass
      - kind: other
        ref: "pnpm --filter efx-motion-editor run typecheck"
        status: pass
    human_judgment: false

duration: 2min
completed: 2026-12-30
status: complete
---

# Phase 261230-fe1 Plan 01: Studio Change modals — window-centred seats + mutual exclusion Summary

**Both Studio floating cards (Photo Reference, Document sound) first-open centred in the window via one shared `windowCenterSeatOffset` helper, and opening either modal closes the other from every entry point**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-12-30T10:09:43Z
- **Completed:** 2026-12-30T10:11:20Z
- **Tasks:** 2
- **Files modified:** 8 (1 created, 7 modified)

## Accomplishments
- New `app/src/components/physic-paint/view/floatingDialogWindowSeat.ts` — ONE shared `windowCenterSeatOffset(surface)` helper (centred on both axes from the surface's own rendered rect, `null` when the surface/window measures zero); the canvas-region seat constants/functions (`CANVAS_SEAT_PADDING_PX`, `rightCanvasSeatOffset`, `leftCanvasSeatOffset`) are gone from both dialog views.
- `PhysicsPaintPhotoReferenceDialog.tsx` and `PhysicsPaintAudioModalView.tsx` call `windowCenterSeatOffset(surface)` in their before-paint `useLayoutEffect([open])`; session drag memory, the translate reapply, the header drag handlers and their clamps are untouched.
- Mutual exclusion: `openReferenceDialog` clears `audioModalTarget`; the shared `openAudioModal(clipId)` opener (used by `toggleDocumentSoundModal`'s two open branches, `audioSectionPortsRef.onSelectClip` and `onDocumentSoundDblClick`) closes the Photo Reference dialog through `closeReferenceDialog()` only when `referenceDialogOpen.peek()` is true.
- The three existing source-grep test files updated to the new laws (no new test files); `physicsPaintStudio.css` seat comment rewritten (comment-only, no selector/declaration change).

## Task Commits

Each task was committed atomically:

1. **Task 1: Shared window-centre seat helper + both dialog views + their source-grep tests** - `dae817d1d` (feat)
2. **Task 2: Mutual exclusion — Studio open/close wiring + Studio source-grep test update** - `4e46a4832` (feat)

**Plan metadata:** not committed by the executor — the orchestrator handles the docs commit (SUMMARY / STATE / PLAN).

## Files Created/Modified
- `app/src/components/physic-paint/view/floatingDialogWindowSeat.ts` (new) — shared `windowCenterSeatOffset(surface)` first-open seat helper
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` — imports + calls the shared helper; old canvas seat deleted
- `app/src/components/physic-paint/view/PhysicsPaintAudioModalView.tsx` — imports + calls the shared helper; old canvas seat deleted
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` — seat assertions updated to the shared helper law
- `app/src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts` — describe/it renamed + seat assertions updated to the shared helper law
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — openReferenceDialog clears audioModalTarget; openAudioModal shared opener; three call sites routed through it
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — openReferenceDialog literal + audio opener assertions updated
- `app/src/components/physic-paint/physicsPaintStudio.css` — seat comment only (both cards first-open centred via windowCenterSeatOffset)

## Decisions Made
- One shared seat helper so the two cards can never diverge; each card centres its own rendered size (reference 300 px, audio 340 px).
- Cross-modal close always through the ONE close path `closeReferenceDialog` (ghost hidden, geometry re-locked exactly as an X/Escape close), guarded on `referenceDialogOpen.peek()` so an already-closed reference dialog costs no store write.
- `openReferenceDialog`'s `audioModalTarget.value = null` is equality-guarded by @preact/signals — safe no-op when the sound modal is already closed.
- `openAudioModal` is declared as a const before `toggleDocumentSoundModal`; the earlier ports-ref arrow calls it on click only (after initialisation) — never during render.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. A pre-existing stray working-tree modification at `.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md` was left untouched (not staged/committed), per dispatch constraints.

## User Setup Required

None - no external service configuration required.

## Verification

- `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/view/PhysicsPaintAudioModalView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` — 3 files, 654 tests passed.
- `pnpm --filter efx-motion-editor run typecheck` — clean (both task checkpoints).
- `grep -n "windowCenterSeatOffset"` — definition in floatingDialogWindowSeat.ts + import and call in each dialog view.
- `grep -nE "openAudioModal|audioModalTarget\.value = null" PhysicsPaintStudio.tsx` — shared opener + three call sites + null clears (toggle close branch, audioModal.onClose, openReferenceDialog).

## Artist live-UAT — APPROVED (artist live UAT 2026-12-30)

Automated verification is not live UAT. Every acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-30 (artist confirmation: "approbated UAT"), after one live-UAT follow-up round (UAT round 1, below).

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Open Photo Reference from the canvas-stack camera icon | card shows beside the canvas action stack, vertically centred in the canvas region (height only — not centred on width) | APPROVED |
| 2 | Open Document sound | its card opens at the same seat (beside the canvas action stack, vertically centred) | APPROVED |
| 3 | With the reference dialog open, click the Document sound button | the reference dialog closes and the sound modal opens | APPROVED |
| 4 | With the sound modal open, click the camera icon | the sound modal closes and the reference dialog opens | APPROVED |
| 5 | With the reference dialog open, click a sidebar Audio row | the reference dialog closes and the sound modal opens on that clip | APPROVED |
| 6 | With the reference dialog open, dblclick a timeline sound band | the reference dialog closes and the sound modal opens on that clip | APPROVED |
| 7 | Drag either card, close, reopen | the dragged position is remembered | APPROVED |

- Live UAT status: **APPROVED** (7/7 rows) — artist live UAT 2026-12-30.
- Deterministic pre-UAT state: all gates green (three focused test files 654/654; tsc --noEmit clean).

### UAT round 1 (artist, 2026-12-30) — seat law revised

Artist feedback (screenshot): both cards must open near the canvas action stack like the earlier right-canvas seat — centred on height only, NOT centred on width.
- `floatingDialogWindowSeat.ts` → `floatingDialogSeat.ts`, exporting `rightCanvasCenterSeatOffset(surface)`: x = right edge of the canvas region just left of `.physics-paint-canvas-action-stack` (`stackRect.left - 8`, fallback `canvasRect.right - 16`) minus the surface width; y = vertically centred in the canvas region (`canvasRect.top + (canvasRect.height - surfaceRect.height) / 2`, clamped >= canvasRect.top).
- Both dialog views, the CSS seat comment and the two source-grep seat tests updated to the new helper name/law; mutual exclusion unchanged.
- Gates re-run: three focused test files 654/654; tsc --noEmit clean.

## Next Phase Readiness

- Window-centred first-open seats + mutual exclusion wired end to end; session drag memory and drag clamps unchanged; no persisted state, no new dependency, no CSS layout change beyond the seat comment.
- Open: none — artist live UAT APPROVED 2026-12-30 (7/7 rows).

---
*Phase: 261230-fe1-in-studio-change-modals-positions-set-ph*
*Completed: 2026-12-30 — live UAT APPROVED (artist) 2026-12-30 (7/7 rows)*

## Self-Check: PASSED

- Created files exist: 1/1 (`floatingDialogWindowSeat.ts`); modified files exist (`PhysicsPaintPhotoReferenceDialog.tsx`, `PhysicsPaintAudioModalView.tsx`, `PhysicsPaintStudio.tsx`, the three test files, `physicsPaintStudio.css`).
- Commits exist as ancestors of HEAD: 2/2 (`dae817d1d`, `4e46a4832`).
- Measured commit count matches frontmatter: `git rev-list --count 2cf8ba67abd1ee7cd12fedccba728db2768efdc8..HEAD` = 2; `plan_head_after` = `4e46a483284038b485e11e6727e1804bb601a9a4`.
- Coverage block classified by `gsd_run query uat.classify-coverage`: exit 0, JSON, `missing_block: false`, `errors: []`, 5 entries (D5 auto-passed; D1–D4 `human_judgment: true` with rationales — live UAT rows APPROVED 2026-12-30).
