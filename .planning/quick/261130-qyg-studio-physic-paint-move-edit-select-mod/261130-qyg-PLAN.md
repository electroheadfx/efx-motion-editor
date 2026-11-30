---
phase: 261130-qyg
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts
  - app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
autonomous: true
requirements: [261130-qyg]
estimate:
  tokens: 36000
  raw_tokens: 72000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "In Studio Move/Edit (A) mode, holding Alt shows NO pipette visor and samples no colour; the sheet keeps the paint cursor. Entering Move/Edit while Alt is held still leaves the picker disarmed."
    - "Alt+press on a stroke (or on a member of the current selection) and a drag past the 3px threshold duplicates the dragged selection on RELEASE, translated by the press-to-release pixel delta: originals stay in place, the clones land above their sources and become the selection, and the whole duplicate is ONE undo entry (one script edit, one re-bake)."
    - "Alt pressed mid-drag (or first seen at the drop) produces the same duplicate; a mid-drag Alt never deletes."
    - "Alt+click without crossing the 3px threshold still performs the shipped delete ON RELEASE — the whole selection when the hit belongs to it, else the hit alone — with no duplicate and no visor. The selection the delete targets is resolved at press under the shipped law."
    - "Without Alt the shipped drag-move, plain click, Cmd/Ctrl toggle, Shift add and transform handles are unchanged; an overlay/port without the new capability keeps the shipped press-time Alt delete byte-identically."
    - "Outside Move/Edit, holding Alt still arms the pipette exactly as shipped (visor + pick), and the picker's sampling/refusal law and the one-way import edge of aquarelleColorPicker.ts are untouched."
    - "The clone translation mirrors the one translate law (points x/y, every anchor x/y, stored in/out handle endpoints; ticks/params/recordedOrder/playFrame/kind/width/colour untouched; absent anchors stay absent), and the duplicate preserves every Studio handler law: guard order, durable-base await BEFORE mutation, Draft read AFTER the await, single in-flight gate, Draft synchronous / Live reset-apply-restore, selection switched to the clones on success only."
  artifacts:
    - app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  key_links:
    - from: app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "the Alt keydown arm is refused while aquarelleSelectMode.peek() is on (hook -> strokeSelection -> colorPicker stays acyclic; aquarelleColorPicker.ts keeps its two-import one-way edge and the global keyup/disarm paths always land)"
    - from: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "the optional onDuplicateStrokes prop threaded ScriptStrokeOverlay -> AquarelleStrokeOverlay -> AquarelleCanvasLayer -> PhysicsPaintCanvasMount -> the Studio's handleAquarelleDuplicateStrokes(ids, delta); the prop's absence is the capability gate (same law as onTransformStrokes)"
    - from: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      to: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      via: "the drag gesture carries altAtPress (press-time Alt staged the release) and altSeen (Alt at press or any move); release: crossed + duplicate-capable + altSeen/altKey -> onDuplicateStrokes; crossed plain -> onMoveStrokes; sub-threshold + altAtPress -> onDeleteStrokes"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "handleAquarelleDuplicateStrokes gains an optional pixel delta, converts once with aquarelleEnginePixelDeltaToUv and passes beginAquarelleCloneEdit(..., { keyId, translate }) so the clones are born offset in ONE edit"
    - from: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "translateClonedAquarelleStroke mirrors translateAquarelleStrokesInScript's mapping (points + anchors + in/out endpoints) on the fresh clone graph, never mutating live sources"
---

<objective>
Make Alt in the Studio (Physic Paint) Move/Edit (Select, A) surface mean STRICTLY the stroke laws: no pipette visor and no colour pick while Move/Edit is on, Alt+drag (held at press OR pressed mid-drag) duplicates the dragged selection translated by the drag delta at the drop with ONE undo entry, and Alt+click without movement keeps the shipped stroke delete (now resolved on release because the press must wait to see whether a drag follows).

Purpose: this extends the Alt=duplicate law to the Studio surface that quick 261130-qcb missed. The true Studio surface is the shared script-edition overlay; `app/src/components/canvas/PaintOverlay.tsx` must NOT be touched — its 261130-qcb Alt+drag duplicate promotion is INTENTIONALLY RETAINED (already committed, consistent with the Alt=duplicate law); this quick is Studio-only and adds no editor change. Today the eyedropper visor leaks into Select (any Alt keydown arms it) and Alt+press deletes immediately, so no Alt+drag is possible at all.

Output: one arming gate in the picker hook, one Alt staging/duplicate release law in the shared overlay, an optional duplicate capability threaded through the adapter chain to the Studio, one translated clone option on the existing clone builder, and the wiring/tests that pin it.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts`
- `app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts` (new)
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts`
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx`
- `app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx`
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts` (new)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`
- `app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx`
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` (source-pin updates only)

VERIFIED CHAIN CORRECTION: the investigation sketched `AquarelleStrokeOverlay -> PhysicsPaintCanvasMount -> Studio`, but the overlay is mounted INSIDE `AquarelleCanvasLayer.tsx` (line ~1487). The layer is therefore a required link and is listed above. Nothing else.

Do NOT touch, for any reason:
- `app/src/components/canvas/PaintOverlay.tsx`. The Alt+drag duplicate promotion shipped there by quick 261130-qcb is INTENTIONALLY RETAINED (already committed on `dev`, consistent with the Alt=duplicate law); this quick is Studio-only and makes no editor change, and it must not revert or alter the editor behaviour.
- `app/src/components/physic-paint/view/aquarelleColorPicker.ts` — its import list is pinned to exactly two lines (T-61-60, `aquarelleColorPicker.test.ts:420-430`); the picker must never import `aquarelleStrokeSelection`.
- The sampling law (`sampleAquarelleStackColor`), `handleAquarelleColorPick`'s `aquarelleSelectMode` refusal, hit-testing, AQTL, caches, export.
- `view/scriptStrokeEdition.ts` — the capability rides an optional OVERLAY PROP, not a new port member, so the port interface and every other adapter stay byte-identical (absence of the prop is the gate, the shipped `onTransformStrokes` / `onStrokeDoubleClick` law).

# Verified anchors (branch dev, 2026-11-30 — re-read to confirm, do not re-derive)

Picker:
- `hooks/useAquarelleColorPicker.ts:17` — `if (event.key === 'Alt') setAquarellePickerAltHeld(true);` (the leak: arms on ANY Alt keydown).
- `view/aquarelleColorPicker.ts:42-46` `aquarellePickerActive` = (latched || altHeld) && no path edit; `:63-73` `setAquarellePickerAltHeld` compare-then-write (arm refused during a path edit, release always lands); `:80-83` `disarmAquarellePicker`.
- `view/aquarelleStrokeSelection.ts:354-403` `setAquarelleSelectMode` disarms the picker on ENTRY only; `:121` `aquarelleSelectMode = scriptSelectMode`.
- `PhysicsPaintStudio.tsx:2791-2793` `handleAquarelleColorPick` refuses while Select is on (keep byte-identical); `:2859-2867` toggle.

Overlay gesture:
- `engine/ScriptStrokeOverlay.tsx:164-185` props; `:95-103` `ScriptDragGesture` (mutable `started` — can gain fields); `:306-398` `handlePointerDown`; `:337` `const current = scriptSelectedStrokeIds.peek();`; `:338-345` the shipped Alt branch (immediate delete, `current.has(hit) ? [...current] : [hit]`); `:366-377` empty-hit branch; `:378-398` plain-hit drag arm; `:400-447` move (drag branch `:446`), `:460-511` up (release tail `:508-511`), `:516-526` cancel.
- `engine/AquarelleStrokeOverlay.tsx:62-96` — the adapter; port merge at `:72-80`; the ONE `ScriptStrokeOverlay` render.
- `engine/AquarelleCanvasLayer.tsx:541/547/553` optional callbacks; refs `:611-612`, assignments `:640-641`; overlay mount `:1487-1493`.
- `engine/PhysicsPaintCanvasMount.tsx:92-94` props; refs `:123-125`; `:149-151` assignments; layer pass `:286-288`.

Studio duplicate law:
- `PhysicsPaintStudio.tsx:9729-9819` `handleAquarelleDuplicateStrokes(ids)` — guards (locked / applying / real cell / in-flight) -> `aquarelleStrokesOnFrame` -> `await ensureAquarelleDurableBaseRef.current(playFrame)` -> `const draft = draftMode.peek()` AFTER the await -> `beginAquarelleCloneEdit(frameIds, allocator, { keyId })` in try/catch -> Draft (select `edit.newIds`, record undo, dirty) / Live (reset sheet, `applyAquarelleTimeline`, select clones + record on success, `restoreAquarelleEditSnapshot` + named error on failure).
- `:9624-9720` `handleAquarelleMoveStrokes` shows the px->UV conversion: `aquarelleEnginePixelDeltaToUv({ x: dxPx, y: dyPx }, { width: canvasWidth, height: canvasHeight })` (imported at `:145` from `./engine/aquarelleStrokeBridge`).
- `:11193` the canvas mount memo deps; `:11237-11240` mount props; `:12486-12645` the Stroke Settings bundle with `duplicateStrokes: (ids) => handleAquarelleDuplicateStrokes(ids)` at `:12629` (must keep this exact call string — pinned at `PhysicsPaintStudio.test.ts:4447`).

Clone builder:
- `view/aquarelleStrokeSelection.ts:1161-1210` `cloneAquarelleStrokeForDuplicate` (field-by-field re-allocation; anchors in/out copied per key); `:1218-1223` `BeginAquarelleCloneEditOptions { keyId?, now? }`; `:1243-1314` `beginAquarelleCloneEdit` (allocate-all-before-record, place above source, `translate` absent today); `:726-739` `aquarelleScriptStrokeEditionPort`.
- The ONE translation law to mirror: `view/aquarelleRecordState.ts:1367-1425` `translateAquarelleStrokesInScript` — points x/y, every anchor x/y, in/out endpoints; ticks/params/recordedOrder/playFrame/kind/width/colour untouched; `anchors === undefined` stays undefined; zero/non-finite delta changes nothing.

Tests:
- `engine/ScriptStrokeOverlay.lasso.test.ts` is the harness to copy (mock `preact/hooks`, `materialize`/`walk`/`render`, `pointerEvent` with the capture trio); `VectorPathOverlay.test.ts` is the same family. Vitest collects `src/**/*.test.ts` only (never `.test.tsx`).
- Existing pins that MUST stay green as-is: `ScriptStrokeOverlay.lasso.test.ts` "Alt deletes the whole selection" (`:609-634`) and "Alt+empty keeps the shipped early return" (`:636-648`) use a port WITHOUT the new capability — the absence law.
- Pins that MUST be UPDATED with the wiring: `PhysicsPaintStudio.test.ts:3698-3706` (mount/layer/overlay prop strings + the exact canvasMount deps substring ending `handleAquarelleVectorPathEdit]`); `:5829` counts `await ensureAquarelleDurableBaseRef.current(` occurrences = 11 — REUSING the duplicate handler keeps 11 (do not add a 12th recovery call).

# HEAD baselines (recorded 2026-11-30, branch dev; run the gates on the final tree)

- `onDuplicateStrokes` in `ScriptStrokeOverlay.tsx`: HEAD=0 -> EXPECT>=4 (optional prop declaration, the pointerdown capability arm, the crossed-release capability check + call, the sub-threshold capability check).
- `onDuplicateStrokes?` in `AquarelleStrokeOverlay.tsx`: HEAD=0 -> EXPECT=1.
- `onDuplicateStrokes?` in `AquarelleCanvasLayer.tsx`: HEAD=0 -> EXPECT=1.
- `onAquarelleDuplicateStrokes?` in `PhysicsPaintCanvasMount.tsx`: HEAD=0 -> EXPECT=1.
- `onAquarelleDuplicateStrokes: (mutationIds` in `PhysicsPaintStudio.tsx`: HEAD=0 -> EXPECT=1.
- `altAtPress` in `ScriptStrokeOverlay.tsx`: HEAD=0 -> EXPECT>=3 (field + press arm + release).
- `translateClonedAquarelleStroke` in `aquarelleStrokeSelection.ts`: HEAD=0 -> EXPECT>=2 (the exported declaration plus its call inside `beginAquarelleCloneEdit`).
- `translate` in `BeginAquarelleCloneEditOptions`: HEAD=0 -> EXPECT=1.
- `aquarelleSelectMode.peek()` in `hooks/useAquarelleColorPicker.ts`: HEAD=0 -> EXPECT=1.
- `onColorPick: handleAquarelleColorPick`, `if (aquarelleSelectMode.peek()) return false;` (Studio) and the colorPicker import-list pin (2 lines) stay EXACTLY as shipped.
- Baseline suites green today: `ScriptStrokeOverlay.lasso.test.ts`, `aquarelleStrokeSelection.clone.test.ts`, `VectorPathOverlay.test.ts`, `PhysicsPaintStudio.test.ts`, `aquarelleColorPicker.test.ts`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Refuse the Alt picker arm while Move/Edit is on</name>
  <files>app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts, app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts</files>
  <behavior>
    - Select mode OFF + Alt keydown => `aquarellePickerAltHeld.value` true and `aquarellePickerActive.value` true (shipped arming).
    - Select mode ON (scriptSelectMode on) + Alt keydown => `aquarellePickerAltHeld.value` stays false and `aquarellePickerActive.value` stays false.
    - Alt keyup always releases (`setAquarellePickerAltHeld(false)`) even while Select is on.
    - Entering Select while Alt is armed still disarms through the shipped entry choke point; window blur / document hidden still release.
    - Source pin: the hook consults `aquarelleSelectMode.peek()` BEFORE arming; the capture-phase keydown/keyup listener registrations remain exactly as shipped; the hook imports only `disarmAquarellePicker`, `setAquarellePickerAltHeld` and `aquarelleSelectMode`.
  </behavior>
  <action>
1. RED first: create `app/src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts` (.test.ts — vitest never collects .tsx). Mock `preact/hooks` so `useEffect` captures the effect function instead of scheduling it (`vi.mock('preact/hooks', ...)` with `useEffect: (fn: () => void) => { captured.push(fn); }`), record the captured unregister, install `window`/`document` stubs (`addEventListener`/`removeEventListener`/`visibilityState: 'visible'`), run the captured effect once per test, then drive the registered keydown/keyup listeners directly. Import `aquarellePickerActive`, `aquarellePickerAltHeld`, `setAquarellePickerAltHeld` from `../view/aquarelleColorPicker` and `setAquarelleSelectMode` from `../view/aquarelleStrokeSelection` (exported at `aquarelleStrokeSelection.ts:354`; `setAquarelleSelectMode` drives `scriptSelectMode` through the shipped entry choke point, unlike `setScriptSelectMode` imported directly from `../view/scriptStrokeEdition`); reset all signals in beforeEach/afterEach (`disarmAquarellePicker()`, select mode off) and `vi.unstubAllGlobals()`. Add a source pin on the hook text: the Alt keydown branch reads `aquarelleSelectMode.peek()` and refuses the arm, and both capture-phase registrations are present.

2. `app/src/components/physic-paint/hooks/useAquarelleColorPicker.ts`:
   - Import `aquarelleSelectMode` from `../view/aquarelleStrokeSelection` (hook -> strokeSelection -> colorPicker is acyclic; never add this import to `aquarelleColorPicker.ts`).
   - In `handleKeyDown`, for `event.key === 'Alt'`: arm ONLY when `!aquarelleSelectMode.peek()`. Comment the law: Move/Edit owns Alt (the delete/duplicate gesture), so the visor must never appear there; the arming write is the ONLY refusal, the keyup/blur/hidden release paths stay unconditional so the hold can never stick.
   - Do not touch `aquarelleColorPicker.ts`, the capture-phase wiring, or the effect cleanup.
  </action>
  <verify>
    <automated>pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts</automated>
  </verify>
  <done>Alt arms the picker only outside Move/Edit; with Select on, Alt keydown leaves altHeld/active false and no visor can render; releases still always land; the hook suite and the shipped picker pins are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Translated clone builder + the Alt staging/duplicate release law in the shared overlay</name>
  <files>app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts, app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx, app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx, app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts</files>
  <behavior>
    Clone translation (pure + edit):
    - `translateClonedAquarelleStroke(stroke, dxUv, dyUv)` moves every point x/y and every anchor x/y INCLUDING stored `in`/`out` endpoints; `p/tx/ty/tw`, ticks, params, timestamp, playFrame, tool, colour, texture keys, `kind`, anchor `width`/`color` are untouched; `anchors === undefined` stays absent (no key added); a zero or non-finite delta returns the SAME object reference.
    - `beginAquarelleCloneEdit(ids, allocator, { translate: { dxUv, dyUv } })` records clones born at source+delta while the SOURCES keep their exact points; clone ids are fresh, the clone lands directly ABOVE its source, one edit id, selection untouched; WITHOUT `translate` the output is byte-identical to today.
    Overlay gesture (all cases driven with the lasso-test harness; the capability arrives through the overlay prop, not the port):
    - Capable overlay + Alt+press on a hit: NOTHING is deleted or duplicated at press, the selection is NOT rewritten (the delete target must stay the shipped one), the pointer is captured, `preventDefault` fired once.
    - Alt+press then a drag >= 3px then release: exactly ONE `onDuplicateStrokes(mutationIds, dxPx, dyPx)` call — the whole selection when the hit was a member, the hit alone otherwise — with no `onMoveStrokes`, no `onDeleteStrokes`, and the ghost signal cleared.
    - Plain press, then Alt seen on a move (or only at the release), drag >= 3px: same ONE duplicate with the ids captured by the plain press; a mid-drag Alt is STICKY even if Alt is released before pointerup.
    - Alt+press then a sub-threshold release: `onDeleteStrokes` fires ON RELEASE with the shipped target (whole selection when the hit is a member, else the hit alone); no duplicate, no move.
    - Alt+empty press on a capable overlay: shipped early return (no capture, no callbacks, no lasso).
    - Capability ABSENT: Alt+press still deletes IMMEDIATELY at pointerdown with no capture — byte-identical shipped behavior. No-Alt drags still call `onMoveStrokes` only; Cmd/Shift presses still toggle/add with no gesture; lasso/transform gestures never see the duplicate path.
  </behavior>
  <action>
1. RED first: extend `app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts` with a new describe for `translateClonedAquarelleStroke` (pure cases above, using the file's `point()`/`anchor()`/`stroke()` fixtures) and a `beginAquarelleCloneEdit` + `translate` case (record a two-point source at known UV, clone with `{ translate: { dxUv: 0.25, dyUv: -0.125 } }`, assert the recorded clone's points and its anchors'/in/out offset, the source unchanged, the clone above the source in `frameIds`). Create `app/src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts` by copying the harness shape from `ScriptStrokeOverlay.lasso.test.ts` (hooks mock, materialize/walk/render, `pointerEvent` capture trio). Mount with `selectMode: true` and an `onDuplicateStrokes` spy for the capable cases; mount a plain port with NO `onDuplicateStrokes` for the absence law. Confirm the new cases fail.

2. `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`:
   - Add `translateClonedAquarelleStroke(stroke: AquarelleStroke, dxUv: number, dyUv: number): AquarelleStroke` next to `cloneAquarelleStrokeForDuplicate`: early-return the SAME reference on non-finite or zero delta; otherwise spread the stroke, map points (x/y only), and map anchors with a local mapper that moves x/y and moves stored `in`/`out` endpoints while preserving `kind`, optional `width`/`color` and the absent-means-absent contract (do NOT import `mapAnchorList`; it is private to `aquarelleRecordState.ts` — mirror its shape, and say so in the doc comment referencing `translateAquarelleStrokesInScript`).
   - `BeginAquarelleCloneEditOptions` gains `readonly translate?: { readonly dxUv: number; readonly dyUv: number };`. In `beginAquarelleCloneEdit`, apply `translateClonedAquarelleStroke` to each clone immediately after `cloneAquarelleStrokeForDuplicate` and BEFORE the allocator/record, so ids are minted on the final geometry and the allocate-all-before-record invariant is untouched. Do not touch `clearAquarelleStrokeDrag`, the key-anchor law, the placement, or the seed-salt comment (a duplicate still needs no salt bump).

3. `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx`:
   - Props: add optional `onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;` with the absent-means-no-behaviour doc (same law as `onTransformStrokes` / `onStrokeDoubleClick`).
   - `ScriptDragGesture` gains `altAtPress: boolean` (Alt held at press staged the release) and `altSeen: boolean` (Alt at press OR seen on any later move). Both are written at the two drag-arm sites (`started: false` neighbours).
   - `handlePointerDown`, BEFORE the shipped `if (event.altKey)` branch and AFTER `hit`/`current` resolve: when `event.altKey && props.onDuplicateStrokes !== undefined`, `hit === null` keeps the shipped early return; otherwise arm a `drag` gesture with `mutationIds: current.has(hit) ? [...current] : [hit]` (the shipped delete target, resolved at press), `altAtPress: true`, `altSeen: true`, capture the pointer and return. NO selection write here — the delete target fidelity depends on it; the duplicate handler switches the selection to the clones on success. The shipped `if (event.altKey)` immediate-delete branch stays for capability-absent surfaces, byte-identical.
   - `handlePointerMove`: for a `drag` gesture, set `altSeen = true` when `event.altKey` before the threshold test; the rest of the drag branch is unchanged.
   - `handlePointerUp` (drag branch, after the existing `clearScriptStrokeDrag()`): compute `const duplicate = gesture.altSeen || event.altKey;`. If `crossed`: when `props.onDuplicateStrokes !== undefined && duplicate`, call `props.onDuplicateStrokes(gesture.mutationIds, dxPx, dyPx)` and return; else keep the shipped `props.onMoveStrokes(...)`. If NOT crossed: when capability present and `gesture.altAtPress`, call `props.onDeleteStrokes(gesture.mutationIds)`; otherwise return (shipped). Never delete on a crossed release; never duplicate without the capability.
   - Update the header comment block (the Alt+click law now stages press->release on capable surfaces; absence keeps the press-time delete).
   - No hooks, no signal reads beyond the shipped ones, no aquarelle import.

4. `app/src/components/physic-paint/engine/AquarelleStrokeOverlay.tsx`: add optional `onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;` to the props type and forward it to `ScriptStrokeOverlay` as `onDuplicateStrokes={props.onDuplicateStrokes}` — the RAW optional value, so absence stays absence. No other edit.
  </action>
  <verify>
    <automated>pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts</automated>
  </verify>
  <done>The clone builder can be born offset under the one translate law (units proven on the pure helper and on the recorded clone), the overlay stages Alt+press into a duplicate-on-crossed-release / delete-on-click law while the absence of the prop keeps the shipped press-time delete, and the alt-duplicate, clone, lasso and overlay-render suites plus typecheck are green.</done>
</task>

<task type="auto">
  <name>Task 3: Thread the duplicate capability to the Studio and commit it as one translated clone edit</name>
  <files>app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts</files>
  <action>
1. `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` (mount parent of the overlay, `:1487-1493`): add an optional `onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;` beside `onMoveStrokes` (`:547`) and pass `onDuplicateStrokes={props.onDuplicateStrokes}` RAW to `<AquarelleStrokeOverlay>` — do NOT wrap it in a ref forwarder (a wrapper would make the capability always-present and defeat the absence gate); add a short comment saying so. No ref needed: absence must propagate.

2. `app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx`: add `onAquarelleDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;` beside `onAquarelleMoveStrokes` (`:93`) and pass `onDuplicateStrokes={props.onAquarelleDuplicateStrokes}` RAW on `<AquarelleCanvasLayer>` (`:286-288`). Raw for the same absence-gate reason (the sibling callbacks use refs because they are always supplied; this one is the capability signal).

3. `app/src/components/physic-paint/PhysicsPaintStudio.tsx`:
   - Extend the existing `handleAquarelleDuplicateStrokes` (`:9729`) with an optional pixel delta — signature `(ids: readonly number[], deltaPx?: { readonly dxPx: number; readonly dyPx: number })`. Keep EVERY shipped law byte-identical (guards order, `aquarelleStrokesOnFrame`, `await ensureAquarelleDurableBaseRef.current(playFrame)` BEFORE mutating, `const draft = draftMode.peek()` AFTER the await, try/catch allocator, Draft synchronous branch, Live reset -> apply -> record-on-success -> `restoreAquarelleEditSnapshot` + named error -> `finally setAquarelleScriptEditInFlight(false)`, selection to `edit.newIds` on success only). No second recovery call (the ensure-count pin must stay 11).
   - After `frameIds` resolve (before the await, mirroring the move handler at `:9646-9649`), convert once when a delta was passed: `aquarelleEnginePixelDeltaToUv({ x: deltaPx.dxPx, y: deltaPx.dyPx }, { width: canvasWidth, height: canvasHeight })`; pass `beginAquarelleCloneEdit(frameIds, allocator, delta === null ? { keyId } : { keyId, translate: { dxUv: delta.x, dyUv: delta.y } })`. The dialog call `duplicateStrokes: (ids) => handleAquarelleDuplicateStrokes(ids)` (`:12629`) stays byte-identical (pin `PhysicsPaintStudio.test.ts:4447`).
   - Canvas mount memo (`:11193` deps, factory at `:11202-11242`): add `onAquarelleDuplicateStrokes: (mutationIds, dxPx, dyPx) => handleAquarelleDuplicateStrokes(mutationIds, { dxPx, dyPx }),` inside the factory and append `handleAquarelleDuplicateStrokes` to the deps array AFTER `handleAquarelleVectorPathEdit` (the handler is a stable useCallback; the adapter closure is created per memo resolve, never per render). Do not reorder existing deps.
   - Do not touch `handleAquarelleColorPick`, the pick handlers, or any other handler.

4. `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — update ONLY the source pins this change moves, in the "261022-tv1 watercolor stroke move wiring" describe (`:3697-3707`) and its neighbours:
   - The exact canvasMount deps substring now ends `..., handleAquarelleVectorPathEdit, handleAquarelleDuplicateStrokes]` — update the pinned string identically.
   - Add pins: the mount's `onAquarelleDuplicateStrokes?:` declaration and its raw pass-through to the layer; the layer's `onDuplicateStrokes?:` declaration and raw pass to the overlay; the overlay adapter's optional `onDuplicateStrokes?:`; the duplicate handler contains `deltaPx?:` and `aquarelleEnginePixelDeltaToUv(` and `translate: { dxUv: delta.x, dyUv: delta.y }`; the ensure-count pin at `:5829` stays `11` (prove the reuse: the duplicate handler region contains exactly ONE `await ensureAquarelleDurableBaseRef.current(` call).
   - Do not weaken or delete any shipped assertion.
  </action>
  <verify>
    <automated>pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts</automated>
  </verify>
  <done>The Studio supplies the duplicate capability through the layer and mount; Alt+drag reaches the ONE existing duplicate handler with a pixel delta that lands as `translate` on the clone edit (guards, await order, Draft/Live tails unchanged, 11 recovery calls); the Studio pins, lasso, alt-duplicate, clone and layer-contract suites plus typecheck are green.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer input (client gesture) -> script edit | untrusted pointer coordinates/keys decide between move, delete and duplicate; the delete/duplicate commits reach the recorded script |
| overlay -> Studio handler | the overlay forwards captured ids + a pixel delta; the Studio resolves frame scope, durable base, Draft/Live apply |
| keydown (window) -> picker signals | the Alt key arms a sampling tool; Select must not be able to arm it |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-qyg-01 | Tampering (destructive edit) | `ScriptStrokeOverlay` Alt release branch | high | mitigate | Delete fires ONLY on a sub-threshold release whose press held Alt (`altAtPress`); a crossed release can never delete, a mid-drag Alt can never delete, and the delete target is the shipped press-time resolution. Tests pin all four outcomes. |
| T-261130-qyg-02 | Tampering (shared mutable graph) | `translateClonedAquarelleStroke` / clone batch | medium | mitigate | The clone is already a field-by-field re-allocation; translation REPLACES the cloned stroke and its anchors/points (never mutates sources), sources keep their exact geometry (asserted), and ids are allocated on the final geometry inside the existing allocate-all-before-record invariant. |
| T-261130-qyg-03 | Spoofing (input integrity) | non-finite pointer deltas / stale ids | low | mitigate | `aquarelleEnginePixelDeltaToUv` returns 0 for non-finite input; `translateClonedAquarelleStroke` returns the clone unchanged on non-finite/zero deltas; stale/foreign ids are dropped by `aquarelleStrokesOnFrame` before the edit, exactly as the move path does. |
| T-261130-qyg-04 | Information disclosure (sampling while editing) | picker visor / `aquarellePickerActive` | medium | mitigate | The Alt arm is refused at the keydown while `aquarelleSelectMode` is on; the shipped sampling refusal in `handleAquarelleColorPick` stays untouched as the second leg; the colorPicker module keeps its two-import one-way edge (pinned). |
| T-261130-qyg-SC | Tampering | package installs | low | accept | No npm/pip/cargo install exists in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — every changed path is one of the 11 declared files (plus the plan/summary themselves). Zero changes under `app/src/components/canvas/`.
2. `pnpm -C app run typecheck` — clean.
3. Targeted suites, all green (run once, never watch):
   `pnpm -C app exec vitest run src/components/physic-paint/hooks/useAquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleColorPicker.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/aquarelleLayerContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
4. Full app suite, background, run only: `pnpm -C app exec vitest run`. An unrelated pre-existing failure is recorded by exact name in the SUMMARY and not fixed here.
5. Grep baselines on the final tree (values per the HEAD baselines block):
   - `onDuplicateStrokes` in `ScriptStrokeOverlay.tsx` >= 4 [HEAD=0 EXPECT>=4]
   - `onDuplicateStrokes?` in `AquarelleStrokeOverlay.tsx` = 1 [HEAD=0 EXPECT=1]
   - `onDuplicateStrokes?` in `AquarelleCanvasLayer.tsx` = 1 [HEAD=0 EXPECT=1]
   - `onAquarelleDuplicateStrokes?` in `PhysicsPaintCanvasMount.tsx` = 1 [HEAD=0 EXPECT=1]
   - `onAquarelleDuplicateStrokes: (mutationIds` in `PhysicsPaintStudio.tsx` = 1 [HEAD=0 EXPECT=1]
   - `altAtPress` in `ScriptStrokeOverlay.tsx` >= 3 [HEAD=0 EXPECT>=3]
   - `translateClonedAquarelleStroke` in `aquarelleStrokeSelection.ts` >= 2 [HEAD=0 EXPECT>=2]
   - `aquarelleSelectMode.peek()` in `hooks/useAquarelleColorPicker.ts` = 1 [HEAD=0 EXPECT=1]
   - `await ensureAquarelleDurableBaseRef.current(` in `PhysicsPaintStudio.tsx` = 11 [HEAD=11 EXPECT=11]
6. No dev server started; no watch mode; no edit to `app/src/components/canvas/PaintOverlay.tsx`, `view/aquarelleColorPicker.ts`, `view/scriptStrokeEdition.ts`, the sampling law or the hit-test.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Studio Move/Edit (A) with strokes selected: hold Alt — NO pipette visor appears and the cursor does not change; clicking does not change the active colour.
2. Alt+drag a stroke (Alt held from the press) past a few pixels and release: a duplicate of the dragged selection appears offset by the drag, the originals stay in place, the clones are selected, and ONE undo removes the duplicates.
3. Drag a stroke with no Alt, press Alt mid-drag (keep holding), release: the same duplicate result; the stroke never deletes.
4. Alt+click a stroke without moving: it is deleted exactly as before (a member of a multi-selection deletes the whole selection; a non-member deletes only itself); nothing duplicates.
5. No Alt: drag-move still moves the selection and Cmd/Shift clicks still toggle/add; the transform handles still work.
6. Outside Move/Edit (a paint tool): hold Alt — the pipette visor appears and clicking samples the colour (shipped behaviour intact).
7. Draft mode: Alt+drag duplicate produces one undo entry and the Draft pixels are marked dirty; Live: the sheet re-bakes once and the result matches the two originals' appearance (same brush, colour and texture, just offset).
8. A vector (anchored) stroke duplicated by Alt+drag keeps its path shape, offset with the stroke.
</verification>

<success_criteria>
- Move/Edit owns Alt: no visor, no colour pick, while the picker remains exactly as shipped outside Select.
- Alt+drag duplicates (Alt at press, mid-drag, or at the drop) with the clone translated by the pixel delta, originals preserved, clones selected, ONE undo entry; Alt+click without movement keeps the shipped delete, now resolved on release.
- Capability-absent surfaces keep the shipped press-time delete byte-identically; without Alt every shipped gesture is unchanged.
- The duplicate preserves every Studio handler law (guards, durable-base await before mutation, Draft read after the await, single in-flight gate, Draft/Live tails, selection on success only) and mints no second recovery call.
- Typecheck clean; the targeted suites green; the diff confined to the 11 declared files; no ROADMAP/docs changes by the executor.
- The eight live UAT rows are handed to the artist as PENDING (the project's "no done before UAT" rule).
</success_criteria>

<output>
Create `.planning/quick/261130-qyg-studio-physic-paint-move-edit-select-mod/261130-qyg-SUMMARY.md` when done
</output>
