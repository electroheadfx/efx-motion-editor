---
phase: 261130-qyg
plan: 01
subsystem: ui
tags: [studio, physic-paint, move-edit, select-mode, alt-drag, duplicate, picker, undo, quick]

requires:
  - phase: quick-261030-cnq
    provides: the Alt-hold temporary picker arming hook (useAquarelleColorPicker) — the ONE refused write joins it
  - phase: quick-261022-tv1
    provides: the shipped whole-selection move law (ScriptStrokeOverlay drag, beginAquarelleMoveEdit, px→UV once)
  - phase: quick-261024-mz5
    provides: the transform-handle capability-as-optional-prop law and the multi-select batch gestures
  - phase: quick-261116-u63
    provides: beginAquarelleCloneEdit — one duplicate = ONE edit, allocate-all-before-record, clone placed above its source
  - phase: quick-261130-lxs
    provides: the shipped freehand lasso gesture and the capability-absent surface pins the new Alt law must not move

provides:
  - The Alt picker arm is refused while aquarelleSelectMode is on (one refused write); keyup/blur/hidden releases stay unconditional
  - "ScriptStrokeOverlay gains the optional onDuplicateStrokes capability: Alt press STAGES the shipped delete target (altAtPress/altSeen), the release resolves duplicate vs delete"
  - "Sticky Alt: seen at the press, on any move, or only at the drop, a crossed release duplicates; a mid-drag Alt can never delete (T-01)"
  - translateClonedAquarelleStroke + beginAquarelleCloneEdit({ translate }) — clones born at source + UV delta inside the ONE existing allocate-all-before-record edit
  - handleAquarelleDuplicateStrokes(ids, deltaPx?) — px→UV converted once before the durable-base await, translate carried into the clone edit; every shipped handler law untouched, ensure-count stays 11
  - Capability threaded RAW through AquarelleCanvasLayer → PhysicsPaintCanvasMount (never ref-wrapped), so absence stays the shipped press-time delete

affects: [studio-paint, move-edit-select-mode, alt-gestures, stroke-duplicate, stroke-settings-dialog]

actuals:
  tokens: 17010
  tasks: 3
  commits: 3
  plan_head_before: 542755d00eb0681290f42011915459c504462ea5
  plan_head_after: e3e6da8e0746bd02ff3dfd888b4e8be05d7b1100

tech-stack:
  added: []
  patterns:
    - "Capability-as-optional-prop for gestures: the prop's absence IS the gate (same law as onTransformStrokes) — RAW pass-through at every mount seam, never a ref forwarder (a wrapper would make the capability always-present)"
    - "Release-resolved Alt on a capable surface: altAtPress stages the shipped delete target, altSeen is sticky through moves, the drop decides duplicate vs move vs delete — nothing commits at the press"
    - "Birth-offset clone: translateClonedAquarelleStroke REPLACES the cloned graph (mirrors translateAquarelleStrokesInScript), and the translated clone is what the allocator + record seam see inside the existing allocate-all-before-record invariant"
    - "Overlay render tests without DOM: vi.mock preact/hooks + materialize/walk the vnode tree and call the pointer handlers directly (shipped lasso harness reused)"

key-files:
  created:
    - app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts
  modified:
    - app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts

key-decisions:
  - "The picker refusal lives ONLY at the keydown arm (`event.key === 'Alt' && !aquarelleSelectMode.peek()`); every release path (keyup, blur, document hidden, unmount) stays unconditional so a hold can never stick"
  - "The import edge stays acyclic: hook → aquarelleStrokeSelection → aquarelleColorPicker; aquarelleColorPicker.ts keeps its pinned two-import one-way edge (T-04)"
  - "On a duplicate-capable surface Alt+press captures the pointer and stages the shipped target (`current.has(hit) ? [...current] : [hit]`) WITHOUT any selection write — a sub-threshold release fires the shipped delete, a crossed release duplicates; Alt+empty keeps the shipped early return"
  - "Alt is sticky by design: altSeen is recorded before the threshold test on any move, and the release uses `gesture.altSeen || event.altKey`, so pressing Alt mid-drag and releasing it before the drop still duplicates"
  - "Without the capability Alt+press keeps the shipped press-time delete byte-identically (capability-absent surfaces never reach the new branch)"
  - "The duplicate reuses the ONE existing handler: an optional pixel delta converts once via aquarelleEnginePixelDeltaToUv BEFORE the durable-base await and lands as `translate` on beginAquarelleCloneEdit; the Stroke Settings list-row call site stays byte-identical (no delta, clones in place)"
  - "translate uses replace-never-mutate (source clone keeps its graph; sources asserted untouched) and returns the SAME reference on a zero/non-finite delta (the shipped move no-op law, T-03)"

requirements-completed: [261130-qyg]

coverage:
  - id: D1
    description: "Studio Move/Edit (A) with Alt held shows no pipette visor and samples no colour; entering Select while Alt is held still leaves the picker disarmed"
    requirement: "261130-qyg"
    verification:
      - kind: unit
        ref: "src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts#the Alt picker arming gate (261130-qyg)"
        status: pass
    human_judgment: true
    rationale: "The visor and colour sampling are visual/behavioural in the live Studio; unit tests pin the signal gate only"
  - id: D2
    description: "Alt+drag duplicates the dragged selection translated by the drop delta at any Alt timing (press, mid-drag, drop) with one undo entry; Alt+click without movement keeps the shipped delete, now resolved on release"
    requirement: "261130-qyg"
    verification:
      - kind: unit
        ref: "src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts"
        status: pass
      - kind: unit
        ref: "src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts#born-offset duplicates (261130-qyg)"
        status: pass
      - kind: unit
        ref: "src/components/physic-paint/PhysicsPaintStudio.test.ts#wires the Alt+drag duplicate capability through every seam (261130-qyg)"
        status: pass
    human_judgment: true
    rationale: "Live UAT rows 2-4, 7-8 exercise the actual drag, the Draft/Live re-bake and the vector-path clone in the Studio"
  - id: D3
    description: "Capability-absent surfaces and every non-Alt gesture are unchanged; outside Move/Edit the picker behaves exactly as shipped"
    requirement: "261130-qyg"
    verification:
      - kind: unit
        ref: "src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts#the capability-absent surface keeps the shipped press-time delete"
        status: pass
      - kind: unit
        ref: "src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts"
        status: pass
      - kind: unit
        ref: "src/components/physic-paint/view/aquarelleColorPicker.test.ts"
        status: pass
    human_judgment: false

duration: ~35min
completed: 2026-11-30
status: complete
uat: pending
---

# Quick 261130-qyg: Studio Physic Paint Move/Edit (Select, A) Alt behavior

**Move/Edit now owns Alt end to end: no pipette visor or colour pick anywhere in Select, a crossed Alt release duplicates the dragged selection exactly translated by the drop delta (sticky at press, mid-drag or drop) as ONE translated clone edit, and Alt+click without movement keeps the shipped delete — now resolved on release.**

## Performance

- **Duration:** ~35 min (approx., across the compacted session; commits 19:42 → 19:49 CET)
- **Tasks:** 3/3
- **Commits:** 3 source commits (measured `git rev-list --count 542755d0..HEAD` = 3)
- **Files modified:** 11 (2 created, 9 modified) — exactly the plan's declared set

## Commits

| Commit | Message |
|--------|---------|
| d0c3673db | feat(261130-qyg-01): refuse the Alt picker arm while Move/Edit is on |
| 6db63d106 | feat(261130-qyg-02): stage Alt at the press and duplicate on the drop |
| e3e6da8e0 | feat(261130-qyg-03): thread the Alt duplicate capability to the Studio |

## Accomplishments

### Task 1 — the picker arming gate

- `useAquarelleColorPicker.ts`: the Alt keydown arm now consults `aquarelleSelectMode.peek()` — the ONE refused write. Every release path (keyup, window blur, document hidden, unmount cleanup) stays unconditional; the capture-phase wiring is untouched (the Photo Reference dialog's `stopPropagation` cannot swallow the arming path).
- New `useAquarelleColorPicker.test.ts` (no DOM): `preact/hooks` mocked so `useEffect` is captured, `window`/`document` stubbed, the registered listeners called directly. 8 cases: arming outside Select, refusal inside Select, enter-Select-while-held disarm, unconditional keyup release, blur/hidden release while Select is ON, cleanup disarm, plus two source pins (exactly one `aquarelleSelectMode.peek()`, exact import list proves the one-way edge, capture-phase registrations).
- Import edge stays acyclic: hook → `aquarelleStrokeSelection` → `aquarelleColorPicker`; the colorPicker module keeps its pinned two-import edge (T-04).

### Task 2 — the overlay release law + the born-offset clone (TDD)

- RED first: extended `aquarelleStrokeSelection.clone.test.ts` (`translateClonedAquarelleStroke` + born-offset `beginAquarelleCloneEdit`) and created `ScriptStrokeOverlay.altDuplicate.test.ts` (15 cases: staging, whole-set/non-member duplicate, sticky mid-drag Alt, Alt-first-at-drop, sub-threshold release delete, Alt+empty early return, capability-absent press-time delete, shipped plain/Cmd/Shift/handle gestures, 3 source-pin tests). RED run: 14 failed for exactly the expected reasons.
- `ScriptStrokeOverlay.tsx`: optional `onDuplicateStrokes?` prop (absent-means-no-behaviour, same law as `onTransformStrokes`). `ScriptDragGesture` gains `altAtPress` + mutable `altSeen`. New pointerdown branch BEFORE the shipped Alt delete: on a capable surface an Alt press with a hit stages `current.has(hit) ? [...current] : [hit]`, captures the pointer and returns — no script write, no selection write, no delete. `handlePointerMove` records `altSeen` on any Alt move BEFORE the threshold test (sticky). Release: sub-threshold + `altAtPress` + capable → `onDeleteStrokes(gesture.mutationIds)`; crossed + (`altSeen || event.altKey`) + capable → `onDuplicateStrokes(gesture.mutationIds, dxPx, dyPx)`; else the shipped move.
- `AquarelleStrokeOverlay.tsx`: optional prop forwarded RAW so absence propagates.
- `aquarelleStrokeSelection.ts`: `translateClonedAquarelleStroke` (points x/y, every anchor x/y and stored in/out endpoints; ticks/params/timestamp/playFrame/texture keys untouched; absent anchors stay absent; same reference on zero/non-finite delta) and `BeginAquarelleCloneEditOptions.translate` — the translated clone is what the allocator and the record seam see, inside the existing allocate-all-before-record invariant.

### Task 3 — the Studio capability

- `AquarelleCanvasLayer.tsx` + `PhysicsPaintCanvasMount.tsx`: optional duplicate callbacks forwarded RAW (never ref-wrapped) — absence IS the capability gate.
- `PhysicsPaintStudio.tsx`: `handleAquarelleDuplicateStrokes(ids, deltaPx?)` converts the pixel delta once with `aquarelleEnginePixelDeltaToUv` BEFORE the durable-base await (the move-handler seam) and passes `translate` into `beginAquarelleCloneEdit`. Every shipped law untouched: guard order, ensure-before-mutate, Draft read after the await, single in-flight gate, Draft synchronous branch, Live reset → apply → record-on-success → snapshot restore + named error, selection to `edit.newIds` on success only. The list-row call site stays byte-identical. The mount factory supplies the capability with a per-resolve closure over the stable useCallback; deps append `handleAquarelleDuplicateStrokes` after `handleAquarelleVectorPathEdit`.
- `PhysicsPaintStudio.test.ts`: the moved deps pins updated (3 sites) plus a new seam test pinning the mount/layer/adapter declarations, the raw passes, the factory line, `deltaPx?:`, the UV conversion before the await and the exactly-ONE recovery call in the duplicate handler region.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Mount factory closure needed explicit parameter types**
- **Found during:** Task 3 (typecheck)
- **Issue:** `onAquarelleDuplicateStrokes: (mutationIds, dxPx, dyPx) => ...` in the untyped memo factory object literal produced TS7006 implicit-any errors (the factory return is not contextually typed).
- **Fix:** annotated `(mutationIds: readonly number[], dxPx: number, dyPx: number)`; the new studio pin was split into two substrings so it survives the wrap without weakening the law.
- **Files modified:** `PhysicsPaintStudio.tsx`, `PhysicsPaintStudio.test.ts`
- **Verification:** `tsc --noEmit` exit 0; Studio suite green.
- **Committed in:** e3e6da8e0 (Task 3 commit)

### Test-authoring corrections (no production code)

**1. Transform-handle Alt test:** the selection box resolves AT RENDER from the live selection, so the harness now sets the selection BEFORE mounting — a handle cannot be pressed while the box does not exist (mirrors the Studio). No assertion weakened.
**2. Picker harness typing (Task 1):** captured effects typed `Array<() => unknown>` and listener members given optional event params so the stubbed-listener casts typecheck; the document stub is returned by the harness (the window stub has no `document`).
**3. Two more deps-array pins:** the delete-wiring test and the 61-10 vector-path wiring test also pin the exact canvas-mount deps substring, so both were updated identically with `handleAquarelleVectorPathEdit, handleAquarelleDuplicateStrokes]` — pins the same change moves, no assertion weakened or deleted.

**Total deviations:** 1 auto-fixed (Rule 3) + 3 test-authoring corrections
**Impact on plan:** none on behavior; the type annotation and pin splits were required to keep typecheck and the source pins honest.

## Gate Results (verbatim, final tree)

1. **File scope:** `git diff --name-only 542755d0..HEAD` → exactly the 11 declared files, all under `app/src/components/physic-paint/`; zero changes under `app/src/components/canvas/`; `PaintOverlay.tsx`, `view/aquarelleColorPicker.ts`, `view/scriptStrokeEdition.ts` untouched.
2. **Typecheck:** `pnpm -C app run typecheck` (`tsc --noEmit`) → exit 0.
3. **Targeted suites:** `vitest run useAquarelleColorPicker.test.ts aquarelleColorPicker.test.ts aquarelleStrokeSelection.clone.test.ts ScriptStrokeOverlay.altDuplicate.test.ts ScriptStrokeOverlay.lasso.test.ts VectorPathOverlay.test.ts aquarelleLayerContract.test.ts PhysicsPaintStudio.test.ts` → `Test Files 8 passed (8)` / `Tests 701 passed (701)`.
4. **Full app suite (run mode, background):** `Test Files 1 failed | 475 passed | 2 skipped (478)` / `Tests 1 failed | 10076 passed | 1 skipped | 96 todo (10174)`. The one failure is the KNOWN pre-existing full-parallel flake in `src/lib/physicPaintBridge.test.ts` — `answers success when the catalog publish rejects after the mutation landed (WR-04)` (already recorded by quick 261130-lxs; that file imports no `components/physic-paint` module). In isolation: `src/lib/physicPaintBridge.test.ts` → `186 passed | 1 skipped (187)`. Not fixed here (out of scope, pre-existing).
5. **Grep gates (final tree):** `onDuplicateStrokes` in `ScriptStrokeOverlay.tsx` = 6 [EXPECT >= 4]; `onDuplicateStrokes?` in `AquarelleStrokeOverlay.tsx` = 1 [EXPECT 1]; `onDuplicateStrokes?` in `AquarelleCanvasLayer.tsx` = 1 [EXPECT 1]; `onAquarelleDuplicateStrokes?` in `PhysicsPaintCanvasMount.tsx` = 1 [EXPECT 1]; `onAquarelleDuplicateStrokes: (mutationIds` in `PhysicsPaintStudio.tsx` = 1 [EXPECT 1]; `altAtPress` in `ScriptStrokeOverlay.tsx` = 4 [EXPECT >= 3]; `translateClonedAquarelleStroke` in `aquarelleStrokeSelection.ts` = 2 [EXPECT >= 2]; `aquarelleSelectMode.peek()` in `hooks/useAquarelleColorPicker.ts` = 1 [EXPECT 1]; `await ensureAquarelleDurableBaseRef.current(` in `PhysicsPaintStudio.tsx` = 11 [EXPECT 11].
6. **Discipline:** no dev server or Tauri app started; `vitest run` only, never watch; no hit-testing, picker-sampling, AQTL, cache or export changes; diff confined to the 11 declared files.

## Live UAT Rows (PENDING — the artist runs these)

1. Studio Move/Edit (A) with strokes selected: hold Alt — NO pipette visor appears and the cursor does not change; clicking does not change the active colour.
2. Alt+drag a stroke (Alt held from the press) past a few pixels and release: a duplicate of the dragged selection appears offset by the drag, the originals stay in place, the clones are selected, and ONE undo removes the duplicates.
3. Drag a stroke with no Alt, press Alt mid-drag (keep holding), release: the same duplicate result; the stroke never deletes.
4. Alt+click a stroke without moving: it is deleted exactly as before (a member of a multi-selection deletes the whole selection; a non-member deletes only itself); nothing duplicates.
5. No Alt: drag-move still moves the selection and Cmd/Shift clicks still toggle/add; the transform handles still work.
6. Outside Move/Edit (a paint tool): hold Alt — the pipette visor appears and clicking samples the colour (shipped behaviour intact).
7. Draft mode: Alt+drag duplicate produces one undo entry and the Draft pixels are marked dirty; Live: the sheet re-bakes once and the result matches the two originals' appearance (same brush, colour and texture, just offset).
8. A vector (anchored) stroke duplicated by Alt+drag keeps its path shape, offset with the stroke.

## Known Stubs

None.

## Threat Flags

None — the register dispositions are applied: T-01 the delete fires only on a sub-threshold release whose press held Alt (a crossed release or a mid-drag Alt can never delete; the target is the shipped press-time resolution); T-02 the translated clone is a replacement graph inside allocate-all-before-record, sources asserted untouched; T-03 non-finite/zero deltas are no-ops at both the px→UV bridge and the translate helper; T-04 the picker arm is refused at the keydown while Select is on and the two-import one-way edge is pinned. No new input parsing, network, filesystem, persistence, dependency, or data flow.

## Issues Encountered

None beyond the diagnosed test-harness ordering (selection-before-mount for the transform box) and the known pre-existing full-parallel flake described in Gate 4.

## Self-Check

- SUMMARY.md exists with `status: complete` (UAT `pending`).
- Three task commits exist on `dev` (`git merge-base --is-ancestor` verified: d0c3673db, 6db63d106, e3e6da8e0).
- Both created files exist; the code diff is exactly the 11 declared files.
- Self-Check: PASSED

## Next Phase Readiness

The Studio Move/Edit surface now owns Alt completely: no visor/pick inside Select, a duplicate at any Alt timing as ONE translated clone edit, and the shipped delete resolved on release. The eight live UAT rows are handed to the artist as PENDING (project rule: no done before UAT). Nothing else is blocked.

---
*Quick: 261130-qyg*
*Completed: 2026-11-30 (automated gates green; live UAT pending)*
