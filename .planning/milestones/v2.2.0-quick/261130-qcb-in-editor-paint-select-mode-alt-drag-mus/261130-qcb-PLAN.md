---
phase: 261130-qcb
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/canvas/PaintOverlay.tsx
  - app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts
autonomous: true
requirements: [261130-qcb]
estimate:
  tokens: 15000
  raw_tokens: 30000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "Alt held BEFORE the press on an already-selected stroke: the shipped Phase 23 path is unchanged — clones of the whole selection are created at pointerdown, selection switches to the clones, originals stay in place, and the clones drag."
    - "Alt pressed DURING the drag: on the next non-zero pointermove the in-flight gesture converts in place — originals are restored to their press-time positions, clones are created from the CURRENT dragged geometry with fresh ids, selection switches to the clones, and that same event's delta (and every later one) drags the clones. Live feedback, not only at drop."
    - "Alt held only at the drop (pointerup altKey true, after a real drag): the same duplicate outcome is produced at pointerup through the same promotion helper, and the drop finalizes as a duplicate."
    - "No Alt at any point: the plain move is unchanged and finalizes with its existing 'Transform elements' undo entry."
    - "A promoted gesture produces exactly ONE undo entry — 'Duplicate N element(s)' removing the clones. The move's own 'Transform elements' entry is never pushed because the promotion precedes the isDuplicating finalize, making the move branch unreachable."
    - "A click with NO actual move never promotes, even if Alt is held at the drop; promotion is gated on a committed non-zero drag delta (hasDragged), while the press-time Alt path keeps cloning immediately as shipped."
  artifacts:
    - app/src/components/canvas/PaintOverlay.tsx — beginDuplicateGesture + promoteSelectDragToDuplicate helpers, hasDragged gate, promotion calls in the select-drag pointermove branch and the select finalize
    - app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts — source-contract pins (region slices, helper-body side effects, call ordering)
  key_links:
    - from: app/src/components/canvas/PaintOverlay.tsx
      to: app/src/components/canvas/PaintOverlay.tsx
      via: "handlePointerMove select-drag branch -> promoteSelectDragToDuplicate, gated e.altKey && !isDuplicating.current && hasDragged.current, placed BEFORE the selected-set read so the offset loop moves the clones in the same event"
    - from: app/src/components/canvas/PaintOverlay.tsx
      to: app/src/components/canvas/PaintOverlay.tsx
      via: "handlePointerUp select finalize -> same promotion gate, placed BEFORE the isDuplicating.current finalize so the Duplicate undo branch owns the drop"
    - from: app/src/components/canvas/PaintOverlay.tsx
      to: app/src/components/canvas/PaintOverlay.tsx
      via: "promoteSelectDragToDuplicate: captureElementSnapshot(current dragged) -> restoreElementSnapshot(transformSnapshot press-time) -> structuredClone + crypto.randomUUID clones -> selectedStrokeIds switch -> re-snapshot the clones; no dragging-flag or history writes"
---

<objective>
Make Alt+drag duplicate in the main Editor's paint Select tool work when Alt is pressed at ANY time during the drag — at the press (shipped), during the drag (new live promotion), or only at the drop (new drop-time promotion) — instead of the snapshot-only decision at pointerdown.

Purpose: today the duplicate decision is read only at pointerdown (`if (e.altKey)` in `handleSelectPointerDown`). The pointermove select-drag branch and the pointerup select finalize never read `e.altKey`, so pressing Alt mid-gesture does nothing. The user wants the same duplicate outcome however late Alt arrives, with live feedback and one undo entry.

Output: two extracted/named helpers (`beginDuplicateGesture`, `promoteSelectDragToDuplicate`), a `hasDragged` gate, two promotion call sites, and a source-contract regression suite in a `.test.ts` file.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `app/src/components/canvas/PaintOverlay.tsx` (behavior)
- `app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts` (new, contract test)

Do NOT touch, for any reason:
- Brush / eraser / pen / shape / fill tools, the pen handler's own `e.altKey` use (handle drag, ~line 1406), the transform (scale/rotate) paths, eyedropper or any colour-pick behavior. Alt in Select mode is ONLY duplicate/move — no pickup, no new eyedropper anywhere.
- `captureElementSnapshot` / `restoreElementSnapshot` (lines ~308-330) — reuse them, do not rewrite.
- The pointer-capture calls, the FX re-render tails (`reRenderFrameFx`), and the paintVersion bump+subscribe effect (pinned by `app/src/paintVersionDisciplineContract.test.ts`).
- The undo branch code of the drop finalize (the `isDuplicating.current` block, ~line 1897) — only its reachability changes.

# Current tree facts (verified 2026-11-30, branch dev, 2413 lines)

- Refs: `transformSnapshot` :547, `transformLayerId` :548, `transformFrame` :549, `isDuplicating` :558, `duplicateCloneIds` :559.
- `handleSelectPointerDown` :942. Handle transform branches :954-1014. `findElementAtPoint` hit :1016. Selected-hit branch :1021; `if (e.altKey)` press-time clone block :1022-1061 (structuredClone + `crypto.randomUUID()`, push clones, `paintStore.selectedStrokeIds.value = new Set(cloneIds)`, `isDuplicating.current = true`, `duplicateCloneIds.current = cloneIds`, `transformSnapshot.current = captureElementSnapshot(frameData.elements, new Set(cloneIds))`, `transformLayerId/transformFrame`, `isDragging.current = true`, `dragStart.current = {x: point.x, y: point.y}`, markDirty + paintVersion++ + invalidateFrameFxCache, capture done by caller); plain drag `else` :1062-1070 sets `isDragging`, `dragStart`, and `transformSnapshot.current = captureElementSnapshot(paintFrame.elements, selected)` :1066.
- `handlePointerMove` :1311. Select-drag branch :1683-1738: marker comment `// Handle select-mode drag (move selected strokes)` :1683; point/dx/dy :1685-1687; `dragStart.current` update :1688; layer/frame fetch + null guard :1690-1694; `const selected = paintStore.selectedStrokeIds.peek();` :1696; offset loop :1697-1730; dirty/FX/preview :1732-1737; ends at `if (!isDrawing.current) return;` :1740.
- `handlePointerUp` :1771. Select finalize :1889-1990: `// Finalize select-mode drag` :1889; isDragging/dragStart reset :1890-1892; `dragLayerId`/`dragFrame` consts :1894-1895; `if (isDuplicating.current)` duplicate-undo block :1897-1937 (description `Duplicate ${cloneIds.length} element(s)` :1913); move-undo `else if` :1938-1972; FX tail + release :1974-1989.
- `getProjectPoint` :637 and `requestPreview` :904 are in scope inside the component. `paintStore.getFrame` returns the LIVE frame object (stores/paintStore.ts :147-149), so a refetch and `paintFrame` are the same object.
- `isDragging` is set only by the two select-drag paths (:1055, :1064) and consumed only at :1684 and :1890 — the promotion call sites are select-drag-exclusive by construction.
- Shipped law to preserve: Phase 23 D-01/D-02/D-03/D-09 (Alt at pointerdown duplicates the selection; clones drag; one undo removes clones) — UAT-approved.

# Laws to implement

1. **Press-time law (unchanged).** Extract the existing :1022-1061 block into nested `beginDuplicateGesture(pointX, pointY, frameData, selected, layerId, frame)` with the SAME side effects in the SAME order (clone loop with `structuredClone` + fresh `crypto.randomUUID()` ids, push clones, switch selection to clones, isDuplicating, duplicateCloneIds, snapshot the clones, transformLayerId/transformFrame, start the drag, dirty + preview). The caller keeps the `frameData` null guard, `setPointerCapture`, `syncStyleToSelection`, `requestPreview`, `preventDefault`. This is a pure extraction — no behavior change.
2. **Promotion law (new).** `promoteSelectDragToDuplicate(layerId, frame)` converts an in-flight plain move into a duplicate, in this exact order:
   - `if (!transformSnapshot.current) return;` (defensive: without the press-time snapshot the originals cannot be restored, so the gesture stays a plain move with its normal undo)
   - fetch the frame (`paintStore.getFrame(layerId, frame)`), null-guard; read the current selection (still the original ids), empty-guard
   - `const dragged = captureElementSnapshot(frameData.elements, selected);` — the CURRENT dragged geometry
   - `restoreElementSnapshot(frameData.elements, transformSnapshot.current);` — originals back to their press-time positions
   - build clones by iterating `dragged` (`structuredClone` + fresh `crypto.randomUUID()`), push them, collect `cloneIds`
   - `paintStore.selectedStrokeIds.value = new Set(cloneIds);` then `isDuplicating.current = true; duplicateCloneIds.current = cloneIds;`
   - `transformSnapshot.current = captureElementSnapshot(frameData.elements, new Set(cloneIds));` (re-snapshot against the new selected set), `transformLayerId.current = layerId; transformFrame.current = frame;`
   - `paintStore.markDirty(layerId, frame); paintStore.paintVersion.value++; paintStore.invalidateFrameFxCache(layerId, frame); requestPreview();`
   - The helper does NOT re-arm the dragging ref (the drop path has already cleared it), does NOT write dragStart, and does NOT record history — the drop finalize owns the single undo entry.
3. **Move-site law.** In the select-drag branch of `handlePointerMove`, after the layer/frame null guard and BEFORE the `const selected = paintStore.selectedStrokeIds.peek();` read: mark `hasDragged.current = true` when `dx !== 0 || dy !== 0`, then `if (e.altKey && !isDuplicating.current && hasDragged.current) promoteSelectDragToDuplicate(layerId, frame);`. The existing `dragStart.current` update stays where it is; the offset loop below then moves the (now selected) clones with this event's delta — live promotion.
4. **Drop-site law.** In the select finalize of `handlePointerUp`, after the `dragLayerId`/`dragFrame` consts and BEFORE `if (isDuplicating.current)`: `if (e.altKey && !isDuplicating.current && hasDragged.current) promoteSelectDragToDuplicate(dragLayerId, dragFrame);`. The finalize then naturally takes the duplicate branch → exactly one `Duplicate N element(s)` undo entry.
5. **Click law.** Add `const hasDragged = useRef(false);` beside the duplicate refs. Reset it to false in `handleSelectPointerDown` inside the `else if (selected.has(hitStrokeId))` branch before the `if (e.altKey)` split (covers both drag paths). Only a non-zero delta sets it. Promotion (both sites) requires it, so a zero-movement press-release never duplicates via the NEW paths, and the press-time Alt-and-click behavior is untouched.
6. **Placement law.** Both helpers are nested `function` declarations inside the component (they use the refs and `requestPreview`), placed immediately above `handleSelectPointerDown`, `beginDuplicateGesture` first then `promoteSelectDragToDuplicate`. The contract test slices each body by the `\n  function ` boundary.

# Test rules

- `vitest run` only, NEVER watch. Package manager is pnpm. Do not start the dev server or the Tauri app (the artist runs live UAT).
- Vitest collects only `src/**/*.test.ts` — the new file MUST be `.test.ts` (a `.test.tsx` target exits 0 while running nothing).
- Source-contract pattern (established in `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`): read `./PaintOverlay.tsx` with `readFileSync(fileURLToPath(new URL(...)))` and assert markers, region slices and call ordering. No DOM mount, no component import.
- Typecheck norm is `pnpm -C app run typecheck` (`tsc --noEmit`).
- Commands below assume cwd at the checkout root.

# HEAD baselines (recorded 2026-11-30, branch dev; grep with full-line comments filtered via `grep -vE '^[[:space:]]*(//|\*)'`)

- `function beginDuplicateGesture` in PaintOverlay.tsx: HEAD=0 EXPECT=1
- `function promoteSelectDragToDuplicate` in PaintOverlay.tsx: HEAD=0 EXPECT=1
- `hasDragged` in PaintOverlay.tsx: HEAD=0 EXPECT=5 (declaration + press reset + move set + two promotion guards)
- `e.altKey` in PaintOverlay.tsx: HEAD=2 EXPECT=4 (pen handler + press path unchanged; two new guards)
- `eyedropper` in PaintOverlay.tsx: HEAD=2 EXPECT=2 (no new pick behavior)
- Baseline suites green today: `src/components/canvas/motionPath.test.ts`, `src/paintVersionDisciplineContract.test.ts`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: RED — source-contract suite for Alt-drag duplicate promotion</name>
  <files>app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts</files>
  <behavior>
    The suite reads `./PaintOverlay.tsx` as text (no component import) and pins:
    - Press-time path unchanged: the `handleSelectPointerDown` region contains `if (e.altKey)`, `beginDuplicateGesture(`, and `hasDragged.current = false`; the `beginDuplicateGesture` body contains `crypto.randomUUID()`, `duplicateCloneIds.current = cloneIds`, `paintStore.selectedStrokeIds.value = new Set(cloneIds)`.
    - Mid-drag promotion: the move-branch region (between `// Handle select-mode drag (move selected strokes)` and `if (!isDrawing.current) return;`) contains `e.altKey`, `!isDuplicating.current`, `hasDragged.current` and `promoteSelectDragToDuplicate(`, and the promotion call index is BEFORE the `const selected = paintStore.selectedStrokeIds.peek();` index (so the offset loop moves the clones).
    - Drop-time promotion: the finalize region (between `// Finalize select-mode drag` and `} else if (transformSnapshot.current`) contains the same three guard tokens and the promotion call, and its index is BEFORE `if (isDuplicating.current)`.
    - Promotion helper law: its body contains `if (!transformSnapshot.current) return;`, and `captureElementSnapshot(` index < `restoreElementSnapshot(` index < first `crypto.randomUUID()` index (snapshot dragged -> restore originals -> clone); it contains `paintStore.selectedStrokeIds.value = new Set(cloneIds)`, `isDuplicating.current = true`, `duplicateCloneIds.current = cloneIds`, `markDirty(`, `paintVersion.value++`, `invalidateFrameFxCache(`, `requestPreview()`; it does NOT contain `/isDragging\s*\.\s*current\s*=\s*true/` and does NOT contain `pushAction(` (one undo entry only).
    - The single duplicate undo description survives: source contains `` Duplicate ${cloneIds.length} element(s) ``.
    All cases FAIL against HEAD (helpers absent, guard tokens absent) — that is the expected RED.
  </behavior>
  <action>
Create `app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts` with a small `region(startMarker, endMarker)` helper that asserts both markers exist and returns the slice plus the start index. Slice the four regions named in the behavior block, and slice each helper body from `function <name>(` to the next `\n  function ` occurrence. Write the assertions listed in the behavior block (vitest `describe`/`it`, `toContain` / `toBeGreaterThan` on `indexOf`, one `not.toMatch` and one `not.toContain` scoped to the promotion helper body only). Run the suite and confirm it FAILS at HEAD for the expected reasons (missing helper definitions and missing guard tokens) — do not weaken an assertion to make it pass before the implementation exists.
  </action>
  <verify>
    <automated>if pnpm -C app exec vitest run src/components/canvas/PaintOverlay.altDragDuplicate.test.ts; then echo "EXPECTED RED BUT PASSED"; exit 1; else echo "RED confirmed"; fi</automated>
  </verify>
  <done>The contract suite exists as a `.test.ts`, fails at HEAD only on the expected missing-implementation assertions, and encodes every law from the truth table above.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: GREEN — extract the duplicate helpers and wire mid-drag / drop-time Alt promotion</name>
  <files>app/src/components/canvas/PaintOverlay.tsx</files>
  <behavior>
    Truth table the implementation must satisfy (the Task 1 suite is the executable spec):
    1. Alt at press on an already-selected stroke -> duplicate immediately (shipped, unchanged).
    2. Alt pressed mid-drag -> next non-zero pointermove converts the in-flight move into a duplicate: originals restored to press-time positions, clones carry the dragged geometry, selection switches to the clones, further movement drags the clones.
    3. Alt held only at the drop -> same duplicate outcome at pointerup, finalized as a duplicate.
    4. No Alt anywhere -> plain move, existing 'Transform elements' undo.
    5. Exactly one undo entry for a duplicate ('Duplicate N element(s)'); no move entry.
    6. Zero-movement press-release never promotes, even with Alt at the drop; the press-time Alt path is untouched.
    Out of scope: colour picking / eyedropper, brush-family tools, transform (scale/rotate) paths.
  </behavior>
  <action>
In `app/src/components/canvas/PaintOverlay.tsx`:
1. Add `const hasDragged = useRef(false);` beside `isDuplicating`/`duplicateCloneIds` (:557-559) with a one-line doc: true once the current select-drag has committed a non-zero delta; gates mid-drag and drop-time Alt promotion.
2. Extract the press-time Alt block (:1022-1061) into a nested `function beginDuplicateGesture(pointX: number, pointY: number, frameData: PaintFrame, selected: Set<string>, layerId: string, frame: number): void` placed immediately above `handleSelectPointerDown`, preserving the exact side effects and order described in Laws §1. In `handleSelectPointerDown`'s `else if (selected.has(hitStrokeId))` branch set `hasDragged.current = false;` before the `if (e.altKey)` split, then call the helper (same `frameData` null guard, then `setPointerCapture` as today); keep the plain-drag `else` branch and everything after it unchanged.
3. Add nested `function promoteSelectDragToDuplicate(layerId: string, frame: number): void` immediately after `beginDuplicateGesture`, implementing Laws §2 exactly (guard, capture dragged, restore originals, clone from the captured map with fresh UUIDs, switch selection, isDuplicating/duplicateCloneIds, re-snapshot clones, transformLayerId/Frame, dirty + paintVersion++ + invalidate + requestPreview). Inside this helper body keep comments free of assignment-shaped flag text and of history-push calls (the contract test pins their absence there).
4. In the select-drag branch of `handlePointerMove` (:1683-1738): after `if (!paintFrame) return;` and before the `const selected = paintStore.selectedStrokeIds.peek();` read, add `if (dx !== 0 || dy !== 0) hasDragged.current = true;` and `if (e.altKey && !isDuplicating.current && hasDragged.current) promoteSelectDragToDuplicate(layerId, frame);` with a `// 261130-qcb` comment. Do not reorder or remove the existing offset loop or the dirty/FX/preview tail.
5. In `handlePointerUp`'s select finalize (:1889+): after the `dragLayerId`/`dragFrame` consts and before `if (isDuplicating.current)`, add the same gate with `e.altKey` calling `promoteSelectDragToDuplicate(dragLayerId, dragFrame)` plus a `// 261130-qcb` comment. Leave the duplicate-undo branch, the move-undo `else if`, the FX tail and the pointer-capture release untouched.
6. Do not touch any other handler, helper, or tool; no new imports.
  </action>
  <verify>
    <automated>pnpm -C app exec vitest run src/components/canvas/PaintOverlay.altDragDuplicate.test.ts src/paintVersionDisciplineContract.test.ts && pnpm -C app run typecheck</automated>
  </verify>
  <done>The contract suite is green; typecheck is clean; the paintVersion contract suite stays green; the diff is confined to the two declared files; all six truth-table rows hold by construction of the helper ordering and guards.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer input (client gesture) -> in-memory paint document | untrusted coordinates and modifier state drive in-place element mutation and the undo stack; nothing is persisted or executed |
| promotion helper -> undo history | one gesture must yield one history entry; the helper itself writes none |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-qcb-01 | Tampering (data integrity) | `promoteSelectDragToDuplicate` | medium | mitigate | The originals are restored by id from the press-time `transformSnapshot`; when it is missing the helper returns and the gesture keeps its plain-move undo, so originals are never stranded at dragged positions with no way back. The contract test pins the guard and the capture->restore->clone order. |
| T-261130-qcb-02 | Denial of service / duplication storm | move-branch promotion | medium | mitigate | `!isDuplicating.current` makes promotion once-per-gesture and `hasDragged.current` forbids click promotion; clone count is bounded by the selection size, and promotion runs only on non-zero pointer deltas, never per frame. |
| T-261130-qcb-03 | Repudiation (undo integrity) | drop finalize ordering | medium | mitigate | Promotion is ordered before `if (isDuplicating.current)`, so a promoted gesture takes only the single `Duplicate N element(s)` branch; the move branch is unreachable. Pinned by the ordering assertion in the contract suite. |
| T-261130-qcb-SC | Tampering | package installs | low | accept | No npm/pip/cargo install task in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — only `app/src/components/canvas/PaintOverlay.tsx` and `app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts` (plus the plan/summary themselves).
2. `pnpm -C app exec vitest run src/components/canvas/PaintOverlay.altDragDuplicate.test.ts src/paintVersionDisciplineContract.test.ts` — green.
3. `pnpm -C app run typecheck` — clean.
4. Full app suite, background, run only (never watch), if time allows: `pnpm -C app exec vitest run`. Record any unrelated pre-existing failure by exact test name in the SUMMARY; do not fix it here.
5. Grep gates on the final tree (comment lines filtered with `grep -vE '^[[:space:]]*(//|\*)'`):
   - `function beginDuplicateGesture` in PaintOverlay.tsx = 1 [HEAD=0 EXPECT=1]
   - `function promoteSelectDragToDuplicate` in PaintOverlay.tsx = 1 [HEAD=0 EXPECT=1]
   - `hasDragged` in PaintOverlay.tsx >= 5 [HEAD=0 EXPECT>=5]
   - `e.altKey` in PaintOverlay.tsx = 4 [HEAD=2 EXPECT=4]
   - `eyedropper` in PaintOverlay.tsx = 2 [HEAD=2 EXPECT=2]
6. No dev server started; no watch mode; no colour-pick behavior added anywhere.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Select tool on a frame with a stroke selected; hold Alt and drag -> duplicate drags, originals stay (shipped path, regression row).
2. Start a plain drag (no Alt), press Alt mid-drag -> the clone detaches at that instant: originals snap back to where they were at press, the clone continues under the pointer. Release -> exactly one Undo step named "Duplicate N element(s)" removes the clones.
3. Start a plain drag (no Alt), release the mouse WITH Alt held -> same duplicate outcome at drop, one undo entry.
4. Plain drag with no Alt at any point -> moves as today, Undo is "Transform elements".
5. Click a selected stroke without moving, with Alt pressed only at release -> no duplicate, no spurious undo entry (plain click behavior).
6. Alt-click a selected stroke without moving -> still duplicate-and-keep (shipped press-time behavior).
</verification>

<success_criteria>
- Alt is honored at press, mid-drag, and drop in the Editor's paint Select tool; promotion is live and idempotent (once per gesture).
- Originals are restored to their press-time positions on promotion; clones carry the dragged geometry; selection follows the clones.
- Exactly one undo entry per duplicate gesture; plain moves keep their existing undo; no color-pick or other tool behavior changes.
- The contract suite is a `.test.ts`, green, with the press-time path, both promotion sites, helper-body ordering and single-undo law pinned.
- Typecheck clean; the paintVersion discipline contract stays green; the diff is confined to the two declared files.
- The six live UAT rows are handed to the artist as PENDING (project rule: no done before UAT).
</success_criteria>

<output>
Create `.planning/quick/261130-qcb-in-editor-paint-select-mode-alt-drag-mus/261130-qcb-SUMMARY.md` when done
</output>
