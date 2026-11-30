---
phase: 261130-qyg
verified: 2026-11-30T18:54:34Z
status: passed
score: 7/7 must-haves verified
covered_files: [".planning/quick/261130-qyg-studio-physic-paint-move-edit-select-mod/261130-qyg-PLAN.md", ".planning/quick/261130-qyg-studio-physic-paint-move-edit-select-mod/261130-qyg-SUMMARY.md", "app/src/components/physic-paint/PhysicsPaintStudio.test.ts", "app/src/components/physic-paint/PhysicsPaintStudio.tsx", "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx", "app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx", "app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx", "app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts", "app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx", "app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts", "app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts", "app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts", "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"]
covered_digest: "v4:sha256:720432c71b17e213493c3dedf371f7ff91d900e11fbf4bd495ad4b4b053f13c5"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261130-qyg: Studio Physic Paint Move/Edit (Select, A) Alt behavior — Verification Report

**Goal:** In the Studio (Physic Paint) Move/Edit (Select) mode, holding Alt must NOT arm the colour picker/visor; Alt+drag duplicates the dragged strokes at the drop (originals stay in place), whether Alt is held at press or pressed mid-drag; a sub-threshold Alt press-release (click) keeps the shipped stroke delete.

**Verified:** 2026-11-30T18:54:34Z (tree at `e3e6da8e0`, branch `dev`)
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | In Studio Move/Edit (A) mode, holding Alt shows NO pipette visor and samples no colour; the sheet keeps the paint cursor. Entering Move/Edit while Alt is held still leaves the picker disarmed. | ✓ VERIFIED | `useAquarelleColorPicker.ts:26` — `if (event.key === 'Alt' && !aquarelleSelectMode.peek()) setAquarellePickerAltHeld(true);` is the only production arm write (grep: no other `setAquarellePickerAltHeld(true)` outside tests). Visor is gated by the one armed verdict (`AquarellePickerVisor.tsx:17` and `AquarelleCanvasLayer.tsx:171` both return null unless `aquarellePickerActive.value`), which is `(latched \|\| altHeld) && no path edit` — both stay false in Select. Second leg shipped intact: `PhysicsPaintStudio.tsx:2793` `if (aquarelleSelectMode.peek()) return false;`. `setAquarelleSelectMode(true)` disarms through the shipped entry choke point. Behavioral hook suite passes (8 cases incl. refusal, auto-repeat, enter-while-held, releases). |
| 2 | Alt+press on a stroke (or on a member of the current selection) and a drag past the 3px threshold duplicates the dragged selection on RELEASE, translated by the press-to-release pixel delta: originals stay in place, the clones land above their sources and become the selection, and the whole duplicate is ONE undo entry (one script edit, one re-bake). | ✓ VERIFIED | `ScriptStrokeOverlay.tsx:360-383` stages `mutationIds: current.has(hit) ? [...current] : [hit]`, `altAtPress: true`, no selection/script write, captures pointer; `:570-577` crossed release calls `onDuplicateStrokes(gesture.mutationIds, dxPx, dyPx)` and returns before `onMoveStrokes`. Behavioral suite pins whole-set duplicates, non-member single duplicate, exactly one call, no move/delete, ghost cleared, selection untouched. Clone side: `translateClonedAquarelleStroke` + `beginAquarelleCloneEdit({ translate })` record the clone at source+delta (behavioral test asserts translated points/anchors, source identity unchanged, clone directly above, one edit id, undo restores the frame). Studio: selection switches to `edit.newIds` on success only; one `recordAquarelleScriptEdit(edit.editId)`; Live applies once. |
| 3 | Alt pressed mid-drag (or first seen at the drop) produces the same duplicate; a mid-drag Alt never deletes. | ✓ VERIFIED | `ScriptStrokeOverlay.tsx:473` records `altSeen` on any Alt move BEFORE the threshold test; `:572` `const duplicate = gesture.altSeen \|\| event.altKey;`. Delete on release requires `gesture.altAtPress` (`:565`), so a mid-drag Alt can never delete. Two behavioral tests pin sticky mid-drag Alt (released before drop) and Alt-first-at-drop, each asserting exactly one duplicate and no delete/move. |
| 4 | Alt+click without crossing the 3px threshold still performs the shipped delete ON RELEASE — the whole selection when the hit belongs to it, else the hit alone — with no duplicate and no visor. The delete target is resolved at press under the shipped law. | ✓ VERIFIED | `ScriptStrokeOverlay.tsx:560-568` — sub-threshold + `altAtPress` + capability → `props.onDeleteStrokes(gesture.mutationIds)` with the press-resolved target; the capable press branch writes no selection so the target fidelity holds. Behavioral tests pin whole-selection and hit-alone deletes on release, no duplicate/move, and nothing deleted at press. |
| 5 | Without Alt the shipped drag-move, plain click, Cmd/Ctrl toggle, Shift add and transform handles are unchanged; an overlay/port without the new capability keeps the shipped press-time Alt delete byte-identically. | ✓ VERIFIED | `git show 6db63d106` shows the shipped `if (event.altKey)` immediate-delete branch untouched; capability checks are `props.onDuplicateStrokes !== undefined` everywhere, and the plain press arm sets `altAtPress: false, altSeen: false`. Behavioral tests pin plain drag=move, Cmd toggle, Shift add, Alt+handle=transform; the capability-absent suite pins the press-time delete with no capture and no second delete on release. The shipped lasso suite (capability absent) stays green. |
| 6 | Outside Move/Edit, holding Alt still arms the pipette exactly as shipped (visor + pick), and the picker's sampling/refusal law and the one-way import edge of `aquarelleColorPicker.ts` are untouched. | ✓ VERIFIED | The gate is empty when Select is off, so the arm is byte-equivalent outside Select; behavioral test "arms on Alt exactly as shipped while Move/Edit is OFF". `aquarelleColorPicker.ts` is not in the diff (its two-import one-way edge stands); hook imports exactly `disarmAquarellePicker`, `setAquarellePickerAltHeld`, `aquarelleSelectMode` (source-pinned). `aquarelleColorPicker.test.ts` (45 tests) green. |
| 7 | The clone translation mirrors the one translate law (points x/y, every anchor x/y, stored in/out endpoints; ticks/params/recordedOrder/playFrame/kind/width/colour untouched; absent anchors stay absent), and the duplicate preserves every Studio handler law: guard order, durable-base await BEFORE mutation, Draft read AFTER the await, single in-flight gate, Draft synchronous / Live reset-apply-restore, selection switched to the clones on success only. | ✓ VERIFIED | `translateClonedAquarelleStroke` mirrors `translateAquarelleStrokesInScript` (`aquarelleRecordState.ts:1395-1409`) point/anchor mapping exactly; zero/non-finite returns the same reference; `AquarellePoint`/`VectorAnchor` types show no field is dropped. `beginAquarelleCloneEdit` applies the translate immediately after the fresh clone and BEFORE `allocateMutationId` (allocate-all-before-record preserved). Final handler read in full: guard order (locked → applying/mutationLocked → real cell → in-flight), `aquarelleStrokesOnFrame`, px→UV conversion BEFORE `await ensureAquarelleDurableBaseRef.current(playFrame)`, `draftMode.peek()` AFTER the await, try/catch allocator, Draft synchronous tail, Live reset → `applyAquarelleTimeline` → record/select on success → `restoreAquarelleEditSnapshot` + named error, `finally setAquarelleScriptEditInFlight(false)`. Ensure-count stays 11 (exactly one call in the handler — source-pinned). Clone + Studio pin tests green. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Deferred Items

None — quick task, no later milestone phase scopes this work.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts` | arming gate | ✓ VERIFIED | Exists, 54 lines; gate at the one arm write; releases unconditional; capture-phase wiring unchanged |
| `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` | Alt staging + release law | ✓ VERIFIED | 990 lines; optional `onDuplicateStrokes?` prop, `altAtPress`/`altSeen` fields, staged press, sticky move, release resolves duplicate/delete/move |
| `app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx` | adapter raw forward | ✓ VERIFIED | Optional prop forwarded RAW (`onDuplicateStrokes={props.onDuplicateStrokes}`) |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | layer raw forward | ✓ VERIFIED | Optional prop declared beside `onMoveStrokes` and passed RAW to the adapter (no ref wrapper) |
| `app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx` | mount raw forward | ✓ VERIFIED | Optional `onAquarelleDuplicateStrokes?` passed RAW to the layer |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` | translate helper + clone option | ✓ VERIFIED | `translateClonedAquarelleStroke` + `BeginAquarelleCloneEditOptions.translate`, applied before id allocation |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | handler + capability supply | ✓ VERIFIED | `deltaPx?` parameter, conversion before the await, `translate` into the clone edit, capability closure in the canvas-mount factory, dep appended after `handleAquarelleVectorPathEdit` |
| `app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts` | behavioral gate suite | ✓ VERIFIED | Created; 8 behavioral/source-pin cases; no skips |
| `app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts` | behavioral gesture suite | ✓ VERIFIED | Created; 15 cases (staging, whole-set/non-member, sticky, Alt-at-drop, sub-threshold delete, Alt+empty, capability-absent, shipped gestures, 3 source pins); no skips |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts` | translation + born-offset suite | ✓ VERIFIED | Extended with `translateClonedAquarelleStroke` (3 cases) and born-offset `beginAquarelleCloneEdit` (2 cases); no skips |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `hooks/useAquarelleColorPicker.ts` | `view/aquarelleStrokeSelection.ts` | arming gate read | ✓ WIRED | `aquarelleSelectMode.peek()` (exactly 1 occurrence, source-pinned); `aquarelleColorPicker.ts` keeps its two-import one-way edge (file untouched) |
| `engine/ScriptStrokeOverlay.tsx` | `PhysicsPaintStudio.tsx` | capability chain | ✓ WIRED | Overlay ← adapter (raw) ← layer (raw) ← mount (raw) ← `PhysicsPaintStudioView` `{...props.mount}` (`canvasMount` from the Studio factory) — all four seams read in source; only one production render site of each |
| `engine/ScriptStrokeOverlay.tsx` | `engine/ScriptStrokeOverlay.tsx` | gesture law | ✓ WIRED | press stages / move sticky / release resolves; behaviorally tested with exact id arrays and pixel deltas |
| `PhysicsPaintStudio.tsx` | `view/aquarelleStrokeSelection.ts` | duplicate handler | ✓ WIRED | `handleAquarelleDuplicateStrokes(ids, deltaPx?)` → `aquarelleEnginePixelDeltaToUv` → `beginAquarelleCloneEdit(..., { keyId, translate: { dxUv, dyUv } })`; list-row call site stays byte-identical (`duplicateStrokes: (ids) => handleAquarelleDuplicateStrokes(ids),`, pinned) |
| `view/aquarelleStrokeSelection.ts` | `view/aquarelleRecordState.ts` | mirrored translate law | ✓ WIRED | Helper field set matches `mapAnchorList`/`translateAquarelleStrokesInScript` (points x/y; anchors x/y, stored in/out, kind/width/color; absent stays absent; zero/non-finite no-op); sources replace-not-mutate, asserted |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Studio duplicate handler | `frameIds` / `edit.newIds` | `aquarelleStrokesOnFrame` over the recorded registry → `beginAquarelleCloneEdit` record seam | Yes — clones recorded into the real script/timeline, selection and undo fed from `edit` | ✓ FLOWING |
| Overlay duplicate call | `gesture.mutationIds` / `dxPx, dyPx` | live hit test + captured selection at press; pointer delta at release | Yes — no literals or mocks | ✓ FLOWING |
| Picker visor | `aquarellePickerActive` | `(latched \|\| altHeld) && pathEditMutationId === null` | Yes — `altHeld` never set in Select | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Picker gate, overlay Alt law, clone translation, shipped picker pins, Studio wiring pins | `pnpm -C app exec vitest run src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` | `Test Files 6 passed (6)` / `Tests 566 passed (566)` | ✓ PASS |
| TypeScript | `pnpm -C app run typecheck` | `tsc --noEmit` exit 0 | ✓ PASS |
| Grep baselines (final tree) | see counts | `onDuplicateStrokes` ScriptStrokeOverlay = 6 (≥4); `onDuplicateStrokes?` adapter = 1; layer = 1; mount = 1; Studio capability line = 1; `aquarelleSelectMode.peek()` hook = 1; `translateClonedAquarelleStroke` = 2; `altAtPress` = 4 (≥3); `await ensureAquarelleDurableBaseRef.current(` = 11 | ✓ PASS |
| File scope | `git diff --name-only 542755d00..e3e6da8e0` | exactly the 11 declared files; zero changes under `app/src/components/canvas/` (PaintOverlay.tsx untouched); `view/aquarelleColorPicker.ts` and `view/scriptStrokeEdition.ts` untouched | ✓ PASS |

### Probe Execution

Not applicable — no probe scripts declared by this quick task.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| 261130-qyg | 261130-qyg-PLAN.md | Studio Move/Edit Alt: no picker/visor, Alt+drag duplicate at the drop, Alt+click keeps the delete | ✓ SATISFIED (code) | Quick tasks are not mapped in `.planning/REQUIREMENTS.md`; coverage declared in the SUMMARY (`D1`-`D3`) maps to truths 1-5 and the named suites, all green. Live confirmation is the artist's UAT (below), tracked by project rule. |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `ScriptStrokeOverlay.altDuplicate.test.ts` | 261130-qyg | 15 | 0 | No | Behavioral (exact callback args, selection state, capture calls) | PASS |
| `useAquarelleColorPicker.test.ts` | 261130-qyg | 8 | 0 | No | Behavioral (signals after driven listeners) + source pins | PASS |
| `aquarelleStrokeSelection.clone.test.ts` | 261130-qyg | extended +5 | 0 | No | Value (toBeCloseTo 1e-12) + behavioral (undo restores frame) | PASS |
| `PhysicsPaintStudio.test.ts` | 261130-qyg | 462 total | 0 | No | Source pins (wiring/order), shipped behavior unchanged | PASS |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | None | — | No TBD/FIXME/XXX/TODO/HACK markers in any changed file; no stub returns, no hollow props, no disabled tests. `.pending` grep hits were `.pendingOperationId`/`.pendingPathEditApply` false positives. |

### Decision Coverage

Skipped — the quick task carries no CONTEXT.md `<decisions>` block.

### Human Verification Required

None raised by this verification pass. The eight live UAT rows in the PLAN/SUMMARY remain PENDING with the artist by project rule ("no done before UAT"); per the orchestrator they are tracked as the artist's UAT and do not constitute a verification gap for this quick.

### Gaps Summary

No gaps. All seven must-have truths are verified against the final tree: the picker arm is refused in Select with every release path unconditional, the overlay stages Alt at the press and resolves duplicate/delete/move on release with sticky mid-drag Alt, the translated clone mirrors the one translate law inside the existing one-edit invariant, the Studio handler preserves every shipped law with the UV conversion before the durable-base await, and the capability is threaded RAW through the full chain with `PaintOverlay.tsx` untouched. Targeted suites (566 tests) and typecheck pass on `e3e6da8e0`. The one full-suite failure reported by the executor (`src/lib/physicPaintBridge.test.ts` WR-04) is a pre-existing parallel-load flake confirmed passing in isolation by the orchestrator and is not a gap.

---

_Verified: 2026-11-30T18:54:34Z_
_Verifier: Claude (gsd-verifier)_
