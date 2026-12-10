---
phase: 261210-rfv
plan: 01
subsystem: studio-paint
tags: [wireframe-removal, draft-mode, operation-latch, preact-signals, deletion-refactor, source-pins]

# Dependency graph
requires:
  - phase: 261130-gto
    provides: the ONE operation-in-flight latch over the shipped gates
  - phase: 261101-o2m (61-18 / 61-26 / 61-27 / 62-03 / 62-04)
    provides: the Draft settle path, the Shift+A re-check, and the Preview-size envelope gate this plan keeps as the shipped laws
provides:
  - zero wireframe construction-view surface across app/src except the editor's FX-stroke PaintOverlay (D-35)
  - Draft is the only view latch on the paint stack; the latch ORs only the shipped gates
  - every affected source pin re-targeted to the shipped post-removal laws
affects: [studio-paint, draft-mode, vector-path-overlay, operation-latch]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 43000
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Module-graph-ordered deletion: seams -> view leaves -> Studio, three atomic commits"
    - "Source pins re-targeted to the shipped laws instead of deleted where the law survives"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/view/aquarelleVectorPathCommit.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/studioOperationLatch.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    - app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts
    - app/src/components/physic-paint/view/studioOperationLatch.test.ts
    - app/src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts

key-decisions:
  - "Cascade deletion over surgical gating: the latch is removed at every read, not neutralized at each site"
  - "Kept the surviving suites whole by retargeting their wireframe-specific pins to the shipped gates (IN-02 marker, settle/Dry guards, isActive clause list) rather than deleting the coverage"
  - "Preserved the deleted 61-25 rail coverage with a new shipped paint-row copy test and a retargeted picker test"
  - "Skipped the plan's literal process-substitution gate clause (unsupported in the executor shell) with an equivalent literal-path assertion — exactly one remaining file, PaintOverlay.tsx"

patterns-established:
  - "Deletion refactors keep their regression value by re-pinning the shipped post-removal laws, never by leaving stale literals"
  - "Every negative token pin must itself avoid the token, or the repo-wide gate fails on the pin"

requirements-completed: [261210-rfv]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The wireframe latch is gone from the state modules, the view leaves and the Studio; Draft remains the only view latch and the settle/Dry/heartbeat/relight guards are the shipped post-removal forms"
    requirement: "261210-rfv"
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/studioOperationLatch.test.ts (458 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec vitest run (Task 2 scope, 10 suites / 299 passed)"
        status: pass
      - kind: other
        ref: "pnpm --dir app run typecheck"
        status: pass
    human_judgment: false
  - id: D2
    description: "Repo-wide token gate: zero occurrences of wireframe/Wireframe/alwaysEnvelope/VectorSquare in app/src except app/src/components/canvas/PaintOverlay.tsx"
    requirement: "261210-rfv"
    verification:
      - kind: other
        ref: "grep -rnE 'wireframe|Wireframe|alwaysEnvelope|VectorSquare' app/src --include='*.ts' --include='*.tsx' (empty outside PaintOverlay.tsx; inventory exactly 1 file, asserted by path)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Artist Studio UAT: Draft on/off, rail, Dry, select/drag/transform, pen and Preview-size envelope all behave as before with no wireframe control anywhere"
    requirement: "261210-rfv"
    verification: []
    human_judgment: true
    rationale: "Live visual/gesture behavior in the Studio is user-side judgment; automated pins cannot stand in for the artist's UAT."

# Metrics
duration: 14min
completed: 2026-12-10
commits: 3
plan_head_before: 9fc2cea86369bf9086b4456be41b7311c74ac558
plan_head_after: dac56e67a01d9ac3f5442330e8017678a72cd014
status: complete
---

# Quick 261210-rfv: Suppression wireframe (milestone v2.2.0) Summary

**The Studio's wireframe construction view is gone end-to-end — 29 files, +242/−1749 — leaving Draft as the only view latch and every surviving law pinned as shipped.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-10T19:54Z region (plan commit 9fc2cea86)
- **Completed:** 2026-12-10
- **Tasks:** 3
- **Files modified:** 29 (+242 / −1749)

## Accomplishments

- Task 1 (`a2cda4601`) deleted the wireframe latch from the state modules: scriptStrokeEdition exports no wireframe signal/setter/settle flag/message; aquarelleVectorPathCommit carries no `alwaysEnvelope` option; aquarelleStrokeSelection, studioOperationLatch, strokeSettingsModel and committedFrameRelight lost their wireframe terms.
- Task 2 (`e5e3fb0e8`) removed the wireframe branches from the view leaves: VectorPathOverlay envelope now gates on `previewStrokeSize && hasRecordedPressureProfile(stroke)`; ScriptStrokeOverlay mounts on select/drag/transform alone; the rail lost the Wireframe control and its VectorSquare import; top bar, stroke-settings dialog and action stack de-branched.
- Task 3 (`dac56e67a`) deleted the Studio wiring: every wireframe read/write (select, picker, Shift+A, relight, settle, bake, vector commit, heartbeat, Dry) and `handleToggleWireframe` are gone; `settleDraftScript` starts on the shipped Draft guard; Dry keeps `if (staticControlsLocked) return;`; the latch ORs only `applying || capturesInFlight || pathEditRebakeActive || isAquarelleScriptEditInFlight()`.
- Repo-wide gate green: the word `wireframe` survives in exactly ONE file, `app/src/components/canvas/PaintOverlay.tsx` (D-35 FX-stroke selection wireframe — never touched).

## Task Commits

| Task | Description | Commit | Files |
| ---- | ----------- | ------ | ----- |
| 1 | delete the wireframe latch from the state modules | `a2cda4601` | 12 seam/source-pin files |
| 2 | remove the wireframe branches from the view leaves | `e5e3fb0e8` | 14 view-leaf/test files |
| 3 | remove the Studio wiring, close the latch pins | `dac56e67a` | 3 files (+74 / −567) |

## Verification

- Task 2 scope: 10 suites / 299 tests passed.
- Task 3 scope: `PhysicsPaintStudio.test.ts` + `studioOperationLatch.test.ts` — 2 suites / 458 tests passed.
- `pnpm --dir app run typecheck` — clean (no TS errors).
- Token gate in `app/src` (`.ts`/`.tsx`): zero `wireframe|Wireframe|alwaysEnvelope|VectorSquare` matches outside `PaintOverlay.tsx`; inventory is exactly 1 file and it is `app/src/components/canvas/PaintOverlay.tsx`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Dry tooltip pin quoted vs JSX attribute**
- **Found during:** Task 2 (AquarelleToolRow.test.tsx)
- **Issue:** the pin scanned for `'Flash-dry…'` (single-quoted literal) but the top bar carries the copy as a JSX attribute `title="…"`; the pin read -1.
- **Fix:** pin changed to `topBarSource.indexOf(\`title="${DRY_TOOLTIP}"\`)`.
- **Files modified:** app/src/components/physic-paint/view/AquarelleToolRow.test.tsx
- **Commit:** e5e3fb0e8

**2. [Rule 3 - Blocking] Stale lucide import pin after the VectorSquare removal**
- **Found during:** Task 2 (physicsPaintHandToolWiring.test.ts)
- **Issue:** the pinned lucide import literal was byte-stale once `VectorSquare` left the rail import.
- **Fix:** re-pinned the shipped import and the shipped `isActive` expression.
- **Files modified:** app/src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts
- **Commit:** e5e3fb0e8

**3. [Rule 3 - Blocking] IN-02 settle-block end marker referenced a deleted docblock**
- **Found during:** Task 3 (PhysicsPaintStudio.test.ts)
- **Issue:** the IN-02 slice bound on `// 61-13 (D-16): the wireframe latch.`, which this plan deletes — the suite would throw on the missing end marker.
- **Fix:** retargeted the end marker to the surviving CR-01 docblock line and dropped the wireframe-precedence assertions.
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.test.ts
- **Commit:** dac56e67a

**4. [Rule 1 - Bug] Unused declarations after the large deletions**
- **Found during:** Task 3 (typecheck)
- **Issue:** `beforeEach`, `effect`, the scriptStrokeEdition import block (`draftMode`, `draftPixelsDirty`, `setDraftPixelsDirty`) and the `strokeSettingsDialog` fixture became unused once the 61-13/61-18 describes were deleted (TS6133/TS6192).
- **Fix:** pruned all four declarations; typecheck clean.
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.test.ts (+ studioOperationLatch.test.ts import prune)
- **Commit:** dac56e67a

**5. [Rule 3 - Blocking] "Verbatim" pins vs the zero-token gate**
- **Found during:** Task 3
- **Issue:** the plan asked to keep 61-27 IN-02/IN-03 pins "verbatim", but they carried wireframe literals — keeping them verbatim would fail the plan's own repo-wide token gate. Likewise a negative pin naming `beginCurveWireframeBracket` would itself register the token.
- **Fix:** kept the tests, re-targeted only their wireframe-specific fragments to the shipped laws; deleted the negative literal pin (its intent — "no Draft latch written from the entry" — survives in the retitled qhm test).
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.test.ts, app/src/components/physic-paint/view/studioOperationLatch.test.ts
- **Commit:** dac56e67a

**6. [Rule 2 - Coverage] Preserved the deleted 61-25 rail coverage**
- **Found during:** Task 2 (PhysicsPaintToolRail.test.ts)
- **Issue:** the plan deletes the 61-25 describe wholesale, which also removed the only pins on the shipped paint-row titles.
- **Fix (judgment within plan intent):** kept the describe as `WatercolorRail — 61-25 UI-01`, retargeted the picker test to the shipped state and added a paint-row copy test pinning `Medium (B) / Watercolor (N) / Water (W) — needs standing water / Pen (P) / Eraser (E)`.
- **Files modified:** app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts
- **Commit:** e5e3fb0e8

### Harness note (not a code deviation)

The plan's final gate clause `grep -q 'PaintOverlay' <(grep -rl …)` uses process substitution, which the executor shell does not support (returns 1 with empty substitution). The equivalent assertion was run instead — `test "$(grep -rl …)" = "app/src/components/canvas/PaintOverlay.tsx"` — proving the same fact: the single remaining file is PaintOverlay.

## Auth Gates

None.

## Known Stubs

None. No stubs, TODOs or placeholder data were introduced; this is a deletion-only refactor.

## Threat Flags

None. No new endpoints, auth paths, file access or trust-boundary surface.

## Artist Studio UAT — PENDING

Not claimed passed. The artist should verify in the live Studio:

| # | Live check | Expected |
|---|------------|----------|
| 1 | Rail has no Wireframe control; Select / Water / Pen / Eraser enable exactly as before | only shipped tools; no regression |
| 2 | Draft on/off: bold contour on, bake suspended, turning off settles normally | identical pre-removal behavior, no refusal |
| 3 | Select / drag / transform overlay and pen draw surface | byte-identical rendering |
| 4 | Preview size on a recorded-pressure stroke in path edit | pressure band envelope only |
| 5 | Dry (top-bar) and F | flash-dry runs, recorded in the script |

## Next Step

Awaiting artist Studio UAT. Then `/gsd-verify-work` (or close the quick per project convention).

## Self-Check: PASSED
