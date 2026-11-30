---
phase: 261130-rvr
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.test.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/payload/codec.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/view/scriptStrokeEdition.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
autonomous: true
requirements: [261130-rvr]
estimate:
  tokens: 46000
  raw_tokens: 92000
  tasks: 3
  confidence: med
must_haves:
  truths:
    - "In the Studio paint stroke-settings modal List tab (NOT the inline editor), EVERY stroke row shows an eye button that reflects that stroke's hidden state (Eye = visible, EyeOff = hidden, aria-pressed on the hidden state) and toggles ONLY its own stroke."
    - "Clicking the eye on a visible stroke (Live) re-bakes the sheet WITHOUT that stroke in ONE undo step; clicking it on a hidden stroke re-renders it with the exact same paint (no seed re-roll — the hidden toggle never touches params, points or seeds), also ONE undo step."
    - "Undo/redo walk visibility: undo of a hide restores the stroke to the sheet, redo hides it again."
    - "Draft mode: the eye toggles the Draft preview immediately (the stroke's on-canvas outline disappears/returns) and marks the draft pixels dirty; the next settle commits the same visibility through the ONE recompute."
    - "Hidden strokes stay hidden after save and reopen: the AQTL snapshot round-trips the marker, and the JSON carriers accept it (present-must-be-true)."
    - "A hidden stroke has no canvas presence: it is skipped by hit-test, drag/move/transform presses and freehand lasso; it remains listed and selectable in the modal (its eye is the only handle) and is created VISIBLE by Duplicate (the clone builder copies fields explicitly and never copies the marker)."
    - "Every script RENDER excludes hidden strokes through ONE predicate (isAquarelleEventRenderVisible): the live replay seam (applyAquarelleTimeline), the offscreen bake helper (bakeAquarelleEventsToFrame), the reveal tail render and the live seed. The recorded timeline, modal listing, stack order, frame truth (getAquarelleFrameTruth / hasAquarelleScriptForFrame), script copy/duplicate-frame and undo-edit building keep the FULL timeline, so a frame whose only stroke is hidden still counts as painted and nothing is deleted."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "the row eye calls the new optional bundle.setStrokesHidden([stroke.mutationId], !hidden); the Studio wires it to handleAquarelleVisibilityStrokes — the appearance handler's exact guard order, durable-base await, post-await Draft read and Draft/Live tails"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      via: "handleAquarelleVisibilityStrokes calls beginAquarelleVisibilityEdit(frameIds, hidden): ONE snapshot-pair edit that calls updateAquarelleStrokesHiddenInScript and deliberately does NOT bumpAquarellePaintSeedSalts"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: packages/efx-watercolor/src/payload/toStudioStroke.ts
      via: "updateAquarelleStrokesHiddenInScript rebuilds the runtime stroke with hidden: true (or removes the key) and re-projects through toStudioStroke, whose conditional-LAST spread writes the marker into the payload"
    - from: app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "applyAquarelleTimeline's eventsForScript seam filters every event through isAquarelleEventRenderVisible before the replay grid — every live apply/edit/undo/draft-settle/relight path inherits the law"
    - from: app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "bakeAquarelleEventsToFrame filters input.events through the same predicate before bake.bake(), so lift recovery, the lift base bake, Apply-to-key and every offscreen bake agree with the live sheet"
---

<objective>
Add a per-stroke eye toggle to the Studio paint stroke-settings modal (List tab): hiding a stroke removes it from the Studio render and from every script render (Live re-bake, Draft preview, offscreen bake, reveal tail), showing it restores the identical paint, each toggle is one undoable script edit, and the flag persists through save/reopen.

Purpose: the artist places many strokes per frame and currently has no way to isolate a mark's contribution to the paint: the only options are delete (destructive) or undo (global). A visibility marker on the recorded stroke — the same record that drives every replay — gives a reversible, per-stroke render switch that composes with Draft/Live, undo history and the KEY=CACHE law (the re-bake produces the committed image the key opens on).

Output: a `hidden?: true` marker on the runtime stroke and engine payload; a marker-only visibility edit (`beginAquarelleVisibilityEdit` / `updateAquarelleStrokesHiddenInScript`); one render-scope predicate (`isAquarelleEventRenderVisible`) applied at the four render seams; a Studio handler + bundle capability + modal eye row button; canvas hit-test/lasso/outline exclusions; AQTL v5 persistence (presence byte) with a v3/v4 reader; JSON validator rules; and the tests pinning all of it.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `packages/efx-watercolor/src/payload/toStudioStroke.ts` + `toStudioStroke.test.ts`
- `packages/efx-watercolor/src/payload/codec.ts` + `codec.test.ts`
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` + `aquarelleRecordState.visibility.test.ts` (new)
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` + `aquarelleStrokeSelection.test.ts`
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts`
- `app/src/components/physic-paint/view/strokeSettingsModel.ts`
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` + `PhysicsPaintStrokeSettingsDialog.test.ts`
- `app/src/components/physic-paint/physicsPaintStudio.css`
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts` + `physicsPaintRotoScriptClipboard.test.ts`
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` + `physicsPaintRotoPlayScriptController.bake.test.ts` (source-pin only there)
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` + `physicsPaintRotoScriptSchema.test.ts`
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` + `scriptTimelineCodec.test.ts` + `studioScriptSnapshotCodec.test.ts`
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` + `ScriptStrokeOverlay.visibility.test.ts` (new)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` + `PhysicsPaintStudio.test.ts` (moved-pin updates only)

Do NOT touch, for any reason:
- The inline EDITOR paint surface (`app/src/components/canvas/**`). This quick is Studio-only.
- `getAquarelleEventsForFrame` (`aquarelleRecordState.ts:2844-2853`) and `hasAquarelleScriptForFrame` (`:2861-2868`): they are the FULL-timeline truth used by the listing, stack order, frame truth, copy/duplicate-frame (`PhysicsPaintStudio.tsx:4140/4155/4166/4287-4294`), `getAquarelleFrameTruth` (`:5459-5468`) and `ownsRecordedStrokes` (`:4866`). Hidden strokes MUST stay in them.
- `cloneAquarelleStrokeForDuplicate` (`aquarelleStrokeSelection.ts:1161`): field-by-field by design; `hidden` is deliberately NOT copied (a duplicated stroke is born visible).
- `bumpAquarellePaintSeedSalts` on the visibility path: an unhide must replay the SAME seed (the curve-mode wrapper at `aquarelleStrokeSelection.ts:1406-1420` documents this exact no-bump precedent).
- The Studio stroke-settings header buttons (duplicate/delete) and `stroke-settings-cache-visibility` (`PhysicsPaintStrokeSettingsDialog.tsx:1129-1151`).
- Export capture, the frozen cache, the durable-base/bake architecture itself, and every existing appearance/move/transform/delete/duplicate handler behavior.

# THE LAW (decided here, do not re-derive)

`hidden` is a RENDER-INPUT marker on the recorded script stroke, exactly like `smoothRelief`/`vectorDrawn`: `hidden?: true` on `AquarelleStroke` and `AquarelleStrokePayload`; present must be `true`; absent means visible; a visible record carries NO key. It rides `toStudioStroke` (conditional-LAST spread) into `payloadTimeline`/`recordedStrokeEntries`, the undo snapshots, AQTL v5 and the JSON carriers.

Rendering law: ONE predicate, `isAquarelleEventRenderVisible(event)` (Dry always true; else `(event.engine).hidden !== true`), applied at every script render seam. Record/listing/truth/copy paths keep the full timeline. A hidden stroke therefore keeps its stack position, its row, its undo history and its serial; it merely paints nothing.

# Verified anchors (branch dev, 2026-11-30 — re-read to confirm, do not re-derive)

Record + projection:
- `packages/efx-watercolor/src/payload/toStudioStroke.ts:86-134` `AquarelleStrokePayload` (smoothRelief?: true at `:133`); `:172-211` `AquarelleStroke` runtime (smoothRelief at `:210`); `:259-292` the ONE projection tail — conditional spreads, smoothRelief written LAST at `:290`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts:1509-1691` `updateAquarelleStrokesInScript` (validate-whole-patch-first, dedupe targets, `index = payloadTimeline.indexOf(entry)`, `nextStroke` spread, `toStudioStroke(nextStroke)`, `recordedStrokes.set` + `recordedStrokeEntries.set` + `payloadTimeline[index] = nextEntry`, ONE `bumpAquarelleStrokesRevision()`); `:2440-2531` `restoreAquarelleRecordTimeline` (reverse markers `:2473-2491`, spreads `:2514-2519`, `toStudioStroke(stroke)` at `:2521`); `:2844-2853` `getAquarelleEventsForFrame`; `:2861-2868` `hasAquarelleScriptForFrame`.
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts:1161-1214` `cloneAquarelleStrokeForDuplicate` (explicit fields; no `hidden`); `:1386-1404` `beginAquarelleAppearanceEdit` (the snapshot-pair shape to mirror: `clearAquarelleStrokeDrag()` -> in-flight guard -> normalize -> `captureAquarelleSnapshot()` -> update fn, 0 refuses -> `storeAquarelleEdit({ before, after })`) and its seed-bump comment at `:1397-1401`; `:1406-1420` curve-mode wrapper's "Deliberately does NOT call bumpAquarellePaintSeedSalts" precedent; `:467-490` `hitTestAquarelleStroke` (skip chain `:476-478`); `:510-616` `listSelectableAquarelleStrokes` (row metadata `:555-566`, spreads at `:591` and `:612`); `:642` `lassoSelectAquarelleStrokes`.
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts:80` `SelectableScriptStroke` (smoothRelief?: boolean at `:133`).
- `app/src/components/physic-paint/view/strokeSettingsModel.ts:663` `listStrokes(...)`; `:701` `duplicateStrokes?` (add the new optional member beside it).

Modal:
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx:5` already imports `Eye, EyeOff` from `lucide-preact`; `:636-637` bundle destructure (`deleteStrokes`, `duplicateStrokes`); rows `:1289-1414` — wrapper `:1293-1325` (`class={...is-selected...}` at `:1297`, select onClick), row button `:1326-1366`, duplicate sibling `:1367-1386` (stopPropagation law), delete sibling `:1387-1405`, serial `:1406-1411`; cache-eye precedent `:1129-1151` (aria-pressed + sentence-case title).
- `app/src/components/physic-paint/physicsPaintStudio.css:2165-2219`: chrome `:2169-2219` (26x26, opacity 0, reveal on hover/focus-within/is-selected `:2189-2194`, delete red `:2199-2203`, duplicate blue `:2205-2211`, focus-visible `:2213-2219`).

Render seams:
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts:1013-1068` `applyAquarelleTimeline`; the ONE projection seam `:1041-1043` (`eventsForScript = events.map(...)`); the module already imports from `'../view/aquarelleRecordState'` (`:6-24`).
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:4245-4362` `bakeAquarelleEventsToFrame` — events consumed at `:4320-4326` (the wet-mode Dry filter); imports from `'../view/aquarelleRecordState'` at `:42`.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: `renderRevealTail` `:4649-4699` (script build `:4668-4675`); reveal slice call `:4899-4913` (events at `:4900-4903`); live seed `:10938-10944` (`getAquarelleSeedEvents`, the "EXACTLY as applyAquarelleTimeline transforms it" contract); recovery events `:8324-8329` + bake `:8398`; lift base-bake events `:8729-8750`; appearance-handler TEMPLATE `:9843-9911` (guards `:9847-9850`, `aquarelleStrokesOnFrame` `:9854`, durable-base await `:9857`, post-await `draftMode.peek()` `:9861`, edit `:9864`, Draft tail `:9868-9874`, Live tail `:9875-9899`, deps `:9900-9911`); bundle `:12638-12659` (`duplicateStrokes` at `:12647`; keep every pinned call string byte-identical).
- Full-timeline consumers that MUST keep `getAquarelleEventsForFrame`: `:3015` (relight — goes through the seam), `:4140/4155/4166/4287-4294` (copy/duplicate ports), `:5459-5468` (frame truth), `:9212/:11107` (applyTimeline ports — seam), the selection listing `aquarelleStrokeSelection.ts:518-523` (stack order).

Persistence:
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`: header `:17-108` (engine block `:32-41`; vector-block placement `:42-44`; "a ninth marker must bump the format" `:74-76`; VERSION LAW `:97-103`); `SCRIPT_TIMELINE_BINARY_VERSION = 4` at `:124`; `SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4])` `:131`; encoder textureRotation `:793-819` then `const pts` `:821`; decoder textureRotation `:1102-1131` then `pointCount` `:1133`; engine rebuild `:1142-1161` (smoothRelief spread `:1160`).
- `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.ts`: SNAP container v5; the `aqtl-retired` guard retires only AQTL v1-2 and delegates version handling to the inner codec — NO SNAP version bump (prove with a round-trip test).
- `packages/efx-watercolor/src/payload/codec.ts:101-144` `isStrokeShape` (present-must-be-true rules `:128-134`; `cloneStrokeForWire` spreads `...stroke.engine` so the marker passes through untouched).
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts:598-629` `isEnginePayloadAquarelleStroke` (smoothRelief rule `:627`).

Tests:
- New record-state suite: copy the fixture style of `app/src/components/physic-paint/view/aquarelleRecordState.appearanceColor.test.ts` / `.delete.test.ts`.
- New overlay suite: copy the harness of `app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts` (`vi.mock('preact/hooks')`, `materialize`/`walk`, no DOM).
- Existing suites to extend: `aquarelleStrokeSelection.test.ts`, `PhysicsPaintStrokeSettingsDialog.test.ts`, `physicsPaintRotoScriptClipboard.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `scriptTimelineCodec.test.ts`, `studioScriptSnapshotCodec.test.ts`, `PhysicsPaintStudio.test.ts`, package `codec.test.ts`, package `toStudioStroke.test.ts`. `physicsPaintRotoPlayScriptController.bake.test.ts` gets a SOURCE pin only (the helper instantiates a real offscreen adapter).
- Vitest collects `src/**/*.test.ts` ONLY (never `.test.tsx`). App runs MUST use `pnpm -C app exec vitest run <paths>` (the app `test` script is bare `vitest` = watch; never watch). Package tests: `pnpm -C packages/efx-watercolor exec vitest run <paths>`.
- Build/resolution: `app/vite.config.ts:156-166` aliases `@efxlab/efx-watercolor` (+ `/payload`) to SOURCE, so vitest sees package-src changes immediately; but `app/tsconfig.json` has no package path mapping, so `pnpm -C app run typecheck` reads the package's gitignored `dist/*.d.ts`. Run `pnpm -C packages/efx-watercolor build` BEFORE every app typecheck that follows a package-src type change.

# HEAD baselines (recorded 2026-11-30, branch dev; run the gates on the final tree)

- `setStrokesHidden` anywhere under `app/src` + `packages/efx-watercolor/src`: HEAD=0.
- `updateAquarelleStrokesHiddenInScript`: HEAD=0.
- `beginAquarelleVisibilityEdit`: HEAD=0.
- `isAquarelleEventRenderVisible`: HEAD=0.
- `stroke-settings-row-visibility`: HEAD=0.
- `hidden` in `packages/efx-watercolor/src/payload/toStudioStroke.ts`: HEAD=0.
- `SCRIPT_TIMELINE_BINARY_VERSION = 4`: HEAD=1 (becomes `= 5`).
- `await ensureAquarelleDurableBaseRef.current(` in `PhysicsPaintStudio.tsx`: HEAD=11 -> EXPECT=12 (the new visibility handler adds exactly one recovery call, mirroring the appearance handler).
- Baseline suites green today: `aquarelleRecordState.*.test.ts`, `aquarelleStrokeSelection*.test.ts`, `PhysicsPaintStrokeSettingsDialog.test.ts`, `ScriptStrokeOverlay.lasso.test.ts`, `physicsPaintRotoScriptClipboard*.test.ts`, `physicsPaintRotoPlayScriptController*.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `scriptTimelineCodec.test.ts`, `studioScriptSnapshotCodec.test.ts`, package `codec.test.ts` + `toStudioStroke.test.ts`, `PhysicsPaintStudio.test.ts`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Studio eye toggle, Live end-to-end — marker, visibility edit, live replay seam, handler, modal row</name>
  <files>packages/efx-watercolor/src/payload/toStudioStroke.ts, packages/efx-watercolor/src/payload/toStudioStroke.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts, app/src/components/physic-paint/view/scriptStrokeEdition.ts, app/src/components/physic-paint/view/strokeSettingsModel.ts, app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx, app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts, app/src/components/physic-paint/physicsPaintStudio.css, app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts</files>
  <behavior>
    Marker + projection:
    - `toStudioStroke` writes `hidden: true` into `engine` ONLY when the runtime stroke carries it, as the LAST optional key (after the smoothRelief spread); a stroke without it stays byte-identical (no `hidden: undefined` residue).
    - `updateAquarelleStrokesHiddenInScript(ids, hidden)` returns 0 and changes nothing (no revision bump) when the batch is empty, ids are unknown/deleted, or every target is already at the requested state; a hide writes `hidden: true`, an unhide REMOVES the key; the stroke object is replaced at the SAME payloadTimeline index, recordedStrokes/recordedStrokeEntries both update, one revision bump per effective batch; points, params, anchors, seeds, colour and every other key survive untouched (the unhide render is texture-identical).
    - `isAquarelleEventRenderVisible(event)` is true for Dry events and for strokes without the marker, false only for `engine.hidden === true`.
    - `beginAquarelleVisibilityEdit(ids, hidden)` stores ONE snapshot-pair edit (edit id on success, null on zero-change/in-flight), clears the ghost drag first, and NEVER calls `bumpAquarellePaintSeedSalts` (the stroke's params and traceSeed are unchanged after hide+show).
    - Listing metadata: `listSelectableAquarelleStrokes` rows carry `hidden: true` for hidden strokes (both lift and paint branches), and hidden strokes are STILL LISTED.
    - Live replay seam: `applyAquarelleTimeline` filters its events through `isAquarelleEventRenderVisible` before the replay-grid map; the clipboard suite proves a hidden stroke event is dropped while Dry and visible events keep their order and identity transforms.
    Dialog:
    - Each row renders `stroke-settings-row-visibility-${mutationId}` (a sibling button after the row button, before the duplicate) with `aria-pressed` on the hidden state, Eye icon when visible / EyeOff when hidden, sentence-case Show/Hide title; clicking it calls `setStrokesHidden([mutationId], true|false)` and does NOT change the selection; the row wrapper gains `is-hidden` when hidden; without `setStrokesHidden` the button is absent (absence gate).
    - CSS: the new class joins the 26x26 chrome + reveal + focus-visible selector lists; a hidden row's eye is always visible (opacity 1, pointer-events auto) and the row body is dimmed; the hover tint stays neutral (not the duplicate blue, not the delete red).
  </behavior>
  <action>
1. RED first.
   a) Create `app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts` (copy the fixture/harness style of `aquarelleRecordState.appearanceColor.test.ts`): record two strokes on one frame, then assert the `updateAquarelleStrokesHiddenInScript` laws from <behavior> (hide -> payloadTimeline entry has `engine.hidden === true` and the recorded stroke has `hidden: true`; unhide -> key absent again; zero-change/no-target -> returns 0 with `aquarelleStrokesRevision.value` unmoved; one bump on an effective batch), the `isAquarelleEventRenderVisible` truth table exercised on the timeline (`getAquarelleEventsForFrame(frame)` keeps both strokes; filtering through the predicate keeps only the visible one plus Dry), and a `restoreAquarelleRecordTimeline`-independent snapshot-restore check via `beginAquarelleVisibilityEdit` in `aquarelleStrokeSelection.test.ts` if the cross-module harness fits there (do not import the selection module into the record-state suite if the existing suites keep them separate — mirror whatever `aquarelleRecordState.delete.test.ts` does for begin edits).
   b) Extend `aquarelleStrokeSelection.test.ts`: `beginAquarelleVisibilityEdit` stores one edit, returns null on a re-run with the same state, and leaves the stroke's `params` (seed salt key, if any) and `traceSeed` byte-identical across hide->show.
   c) Extend `PhysicsPaintStrokeSettingsDialog.test.ts`: per-row eye testid, aria-pressed flips with `stroke.hidden`, EyeOff rendered when hidden, click calls the bundle's `setStrokesHidden` with `[id]` and the inverse state, selection setter NOT called on that press, absent-capability renders no button. Follow the file's existing mock-bundle + materialize style.
   d) Extend `packages/efx-watercolor/src/payload/toStudioStroke.test.ts`: conditional-LAST spread — hidden runtime stroke projects `engine.hidden === true`; a plain stroke's key set is unchanged.
   e) Extend `physicsPaintRotoScriptClipboard.test.ts`: the `applyAquarelleTimeline` seam drops a hidden stroke event and keeps Dry + visible events, order and grid transform intact (source pin acceptable only if the file's apply harness is not directly drivable — prefer the executable seam if the file already exercises it).
   f) Extend `PhysicsPaintStudio.test.ts` moved pins: the `await ensureAquarelleDurableBaseRef.current(` count pin becomes 12, and any bundle pin gains the new member (update only pins this change moves; never weaken others).
2. `packages/efx-watercolor/src/payload/toStudioStroke.ts`: add `hidden?: true` to `AquarelleStrokePayload` (after `smoothRelief`, doc: 261130-rvr Studio visibility marker, absent = visible, present must be true, a render-input marker like vectorDrawn/smoothRelief) and to `AquarelleStroke`; in the projection engine object add `...(s.hidden === true ? { hidden: true as const } : {})` AFTER the smoothRelief spread as the new LAST key (every pre-existing key position unchanged).
3. `app/src/components/physic-paint/view/aquarelleRecordState.ts`:
   - Add `updateAquarelleStrokesHiddenInScript(mutationIds, hidden): number` right after `updateAquarelleStrokesInScript` (`:1691`): validate `typeof hidden === 'boolean'` (else 0); resolve targets exactly like the appearance path (dedupe via a seen set, `recordedStrokes` + `recordedStrokeEntries` lookups, skip deleted, `index = payloadTimeline.indexOf(entry)`, skip `(stroke.hidden === true) === hidden` as zero-change); if no targets return 0; per target build `const nextStroke = { ...stroke }` then set `nextStroke.hidden = true` for a hide or `delete nextStroke.hidden` for a show (marker-only: never touch points/params/anchors/seeds), `const nextEntry = toStudioStroke(nextStroke)`, write both maps and `payloadTimeline[index] = nextEntry`; ONE `bumpAquarelleStrokesRevision()`; return the target count.
   - Add `isAquarelleEventRenderVisible(event: AquarellePayloadEvent): boolean` next to `getAquarelleEventsForFrame`: Dry -> true; else `(event.engine as AquarelleStrokePayload).hidden !== true`. Doc: the ONE render-scope predicate; every script render filters through it; the full timeline (listing/stack/truth/copy) never does.
   - Do NOT modify `getAquarelleEventsForFrame`/`hasAquarelleScriptForFrame` (add a one-line comment pointing render consumers at the predicate).
4. `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`:
   - Add `beginAquarelleVisibilityEdit(mutationIds: number | readonly number[], hidden: boolean): number | null` next to `beginAquarelleAppearanceEdit`: `clearAquarelleStrokeDrag()`; `if (aquarelleScriptEditInFlight) return null;`; `normalizeAquarelleMutationIds`; empty -> null; `const before = captureAquarelleSnapshot()`; `if (updateAquarelleStrokesHiddenInScript(ids, hidden) === 0) return null;`; NO `bumpAquarellePaintSeedSalts` (comment: visibility is not appearance — an unhide must replay the same seed; cite the curve-mode wrapper precedent); `const after = captureAquarelleSnapshot()`; `return storeAquarelleEdit({ before, after })`.
   - Listing row build (`:555-566`): `const hidden = stroke.hidden === true;` and add `...(hidden ? { hidden: true as const } : {})` to BOTH the lift and paint row pushes (after the smoothRelief spread). Display metadata; no selection/hit/bounds change here.
5. `app/src/components/physic-paint/view/scriptStrokeEdition.ts`: `SelectableScriptStroke` gains `readonly hidden?: boolean;` after `smoothRelief?` (doc: 261130-rvr row metadata; absent = visible).
6. `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts`: import `isAquarelleEventRenderVisible` from `'../view/aquarelleRecordState'`; at the seam (`:1041-1043`) filter before the map: `events.filter(isAquarelleEventRenderVisible).map(...)`; update the comment to state the render-scope law (hidden strokes never reach a replay; the recorded timeline stays unfiltered).
7. `app/src/components/physic-paint/view/strokeSettingsModel.ts`: after `duplicateStrokes?` (`:701`) add `readonly setStrokesHidden?: (ids: readonly number[], hidden: boolean) => boolean | Promise<boolean> | void;` with a doc line pointing at the eye row.
8. `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx`: destructure `const setStrokesHidden = bundle.setStrokesHidden;` beside `:636-637`; row wrapper class gains `is-hidden`; insert the eye sibling button between the row button (`:1366`) and the duplicate block (`:1367`) with the exact testid/aria/title/icon/stopPropagation law from <behavior> (Eye/EyeOff are already imported at line 5).
9. `app/src/components/physic-paint/physicsPaintStudio.css`: add `.physics-paint-stroke-settings-list-row-visibility` to the chrome list (`:2169-2170`), the reveal list (`:2189-2194`) and the focus-visible list (`:2213-2214`); add the neutral hover tint, the always-visible rule for `.physics-paint-stroke-settings-list-item.is-hidden .physics-paint-stroke-settings-list-row-visibility`, and the dimmed row body `.is-hidden .physics-paint-stroke-settings-list-row { opacity: 0.55; }` with the 261130-rvr comment.
10. `app/src/components/physic-paint/PhysicsPaintStudio.tsx`:
   - Add `handleAquarelleVisibilityStrokes` right after `handleAquarelleAppearanceStrokes` (`:9911`), mirroring its template EXACTLY: the four peek guards, `const playFrame = launchContextRef.current?.startFrame ?? 0;`, `aquarelleStrokesOnFrame(ids, playFrame)`, empty -> false, `await ensureAquarelleDurableBaseRef.current(playFrame)`, `const draft = draftMode.peek()` AFTER the await, `beginAquarelleVisibilityEdit(frameIds, hidden)` -> null -> false, Draft tail (`recordAquarelleScriptEdit`, `setDraftPixelsDirty(true)`, `setLastError(null)`, `clearOwnedScriptApplyRefusal()`, return true), Live tail (`setAquarelleScriptEditInFlight(true)`, reset sheet, `applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame))`, on success record/clear/true, on failure `restoreAquarelleEditSnapshot(editId, 'undo')` + named refusal 'Could not re-apply the watercolor script — the stroke visibility was restored.' + `setApplyStatus('error')` + owned-refusal ref, finally clear the in-flight flag); same deps array shape as the appearance handler.
   - Bundle (`:12638-12659`): add `setStrokesHidden: (ids, hidden) => handleAquarelleVisibilityStrokes(ids, hidden),` after the `duplicateStrokes` entry, keeping every existing pinned string byte-identical.
  </action>
  <verify>
    <automated>pnpm -C packages/efx-watercolor build && pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm -C packages/efx-watercolor exec vitest run src/payload/toStudioStroke.test.ts</automated>
  </verify>
  <done>In the Studio modal a row's eye hides/shows that stroke end-to-end on the Live path: the marker rides the record and the projection, the seam filters every live replay, one snapshot-pair edit (no seed re-roll) is one undo step, the row reflects the state with correct chrome, and the record-state/selection/dialog/clipboard/Studio-pin/package suites plus typecheck are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Preview + canvas law — overlay skip, hit/lasso exclusion, and the offscreen/seed/reveal render seams</name>
  <files>app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx, app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts</files>
  <behavior>
    Overlay preview (Draft + Live, both views): the shared `ScriptStrokeOverlay` draws NOTHING for an entry whose row carries `hidden: true` — no outline, no wireframe band, no selection/ghost/handles, even if its id sits in the selection (the modal row can select it). Visible entries render byte-identically to today.
    Canvas selection: `hitTestAquarelleStroke` skips hidden strokes (a click passes through to the next visible stroke underneath or nothing); `lassoSelectAquarelleStrokes` never adds a hidden stroke; the modal listing still includes it with `hidden: true` metadata.
    Offscreen bake: `bakeAquarelleEventsToFrame` bakes only the render-visible events (same predicate), so lift recovery, the lift base bake and Apply-to-key all agree with the live sheet; the recorded timeline still feeds the copy/truth paths unfiltered.
    Live seed: `getAquarelleSeedEvents(frame)` equals what `applyAquarelleTimeline` now replays (hidden filtered, then the grid transform), keeping the seed==commit parity contract.
    Reveal tail: `renderRevealTail` builds its script from the render-visible events, so hidden strokes never appear in reveal-tail bakes.
  </behavior>
  <action>
1. RED first: create `app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts` by copying the harness of `ScriptStrokeOverlay.lasso.test.ts` (hooks mock, materialize/walk, no DOM): mount a port whose `listStrokes` returns one visible and one `hidden: true` entry, and assert the rendered tree contains geometry only for the visible stroke (count/paths pinned to the visible entry, none matching the hidden one); assert a selected hidden entry still draws nothing; reuse the file's render helper — no new harness style. Extend `aquarelleStrokeSelection.test.ts`: hit-test returns null over a hidden stroke's ribbon and hits the visible stroke underneath; lasso over a hidden-only stroke selects nothing; listing keeps the hidden row with `hidden: true`. Extend `physicsPaintRotoPlayScriptController.bake.test.ts` with a SOURCE pin (readFileSync, the lasso-test style): the events handed to `bake.bake(...)` are the `isAquarelleEventRenderVisible`-filtered list composed with the shipped wet-mode Dry filter (the helper spins a real offscreen adapter — do not build a fake bake here).
2. `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx`: in the drawn map (`:623`), after `strokes.map((entry) => {` insert `if (entry.hidden === true) return null;` as the FIRST statement (before selection/ghost/wireframe work), with a 261130-rvr comment: a hidden stroke has no canvas presence; the modal row is its only handle.
3. `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts`: in `hitTestAquarelleStroke` (`:467-490`) add `if (stroke.hidden === true) continue;` to the skip chain (after the deleted/frame/filter checks, with the 261130-rvr comment); in `lassoSelectAquarelleStrokes` (`:642`) skip `entry.hidden === true` inside its loop.
4. `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts`: import `isAquarelleEventRenderVisible` from `'../view/aquarelleRecordState'`; at `:4320-4326` compute `const visible = input.events.filter(isAquarelleEventRenderVisible);` then keep the wet-mode Dry filter composed on top (`const events = input.settle === 'wet' ? visible.filter((event) => !isAquarelleDryEvent(event)) : visible;`). Comment: render scope only; the recorded timeline and copy paths stay full.
5. `app/src/components/physic-paint/PhysicsPaintStudio.tsx`:
   - `getAquarelleSeedEvents` (`:10938-10944`): import `isAquarelleEventRenderVisible` from `'./view/aquarelleRecordState'` (extend the existing record-state import) and insert `.filter(isAquarelleEventRenderVisible)` between `getAquarelleEventsForFrame(frame)` and the `.map(...)` grid transform — the seed then equals the commit by construction; update the comment to say so.
   - `renderRevealTail` (`:4668-4675`): `aquarelleEvents: input.events.filter(isAquarelleEventRenderVisible)` with the render-scope comment.
   - Update the `PhysicsPaintStudio.test.ts` pins this moves (seed body string, any import-list pin); do not add new recovery calls (ensure count stays 12).
  </action>
  <verify>
    <automated>pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts</automated>
  </verify>
  <done>Hidden strokes have no canvas presence (outline, hit, drag, lasso) while staying listed/selectable in the modal, and every offscreen/seed/reveal render seam excludes them through the one predicate; the overlay, lasso, selection, bake/controller and Studio-pin suites plus typecheck are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Persistence — AQTL v5 presence byte, JSON validators, reopen reverse projection</name>
  <files>app/src/components/physic-paint/performance/scriptTimelineCodec.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts, app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts, packages/efx-watercolor/src/payload/codec.ts, packages/efx-watercolor/src/payload/codec.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts</files>
  <behavior>
    AQTL v5: the version field is 5; the decoder reads v3, v4 AND v5. The stroke body carries a `u8 hidden presence` byte AFTER the textureRotation presence and BEFORE pointCount; the encoder writes 0 when the marker is absent and 1 (present-must-be-true, other values refuse with a typed codec error) when `hidden === true`. A v5 round-trip preserves the marker on hidden strokes and keeps a visible stroke's key set byte-identical to v4 behavior. A v4 body (no hidden byte) still decodes, marker absent; a v3 body still decodes. The SNAP container stays version 5 and round-trips a hidden stroke through its watercolor section unchanged.
    JSON carriers: `isStrokeShape` (payload codec) and `isEnginePayloadAquarelleStroke` (Roto schema) accept `hidden` absent or `true` and refuse any other present value (present-must-be-true, the vectorDrawn/smoothRelief rule, duplicated at both boundaries).
    Reopen: `restoreAquarelleRecordTimeline` reverse-projects `engine.hidden === true` onto the rebuilt runtime stroke with a conditional spread (absent stays absent), so a reopened hidden stroke is STILL hidden and still lists; `toStudioStroke` re-projects it back into the payload.
  </behavior>
  <action>
1. RED first. Extend `scriptTimelineCodec.test.ts`: build a v5 round-trip with one hidden and one visible stroke (assert marker preserved / key absent, deep-equal event shapes otherwise); a v4 fixture (the suite's existing v3/v4 body builders — reuse them, do not invent a parallel encoder) with no hidden byte decodes marker-absent and re-encodes as v5 with the 0 byte; the version constant/read-set pins. Extend `studioScriptSnapshotCodec.test.ts`: SNAP round-trip with a hidden stroke (container version still 5). Extend package `codec.test.ts` and `physicsPaintRotoScriptSchema.test.ts`: present-must-be-true for `hidden` (`hidden: false`/`hidden: 0` refused, `hidden: true` and absent accepted). Extend `aquarelleRecordState.visibility.test.ts`: serialize the timeline through the codec, restore via `restoreAquarelleRecordTimeline`, and assert the runtime stroke still carries `hidden: true` and the re-projection keeps it (visible strokes keep the absent key).
2. `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`:
   - `SCRIPT_TIMELINE_BINARY_VERSION = 5` (`:124`, update its comment); `SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5])` (`:131`, update the comment: v3 = rotation-less, v4 = hidden-less, v5 adds the hidden presence byte).
   - Header doc (`:17-108`): bump the version line (`:18`), extend the engine-block paragraph (`:36-41`) with the u8 hidden presence written AFTER textureRotation and BEFORE pointCount, update the "a ninth marker must bump the format" paragraph (`:74-76`) to record that quick 261130-rvr IS that bump and the marker rides its OWN presence byte (no vectorFlag claimed), and update the VERSION LAW (`:97-103`) to "v5 is the ONE encoded version; the decoder reads v3, v4 and v5".
   - Encoder: after the textureRotation block (`:819`), before `const pts = stroke.pts` (`:821`), write the presence byte: undefined -> `writer.u8(0)`; present-and-not-true -> `fail('invalid-value', 'engine.hidden must be true when present')`; else `writer.u8(1)`.
   - Decoder: after the `if (version >= 4)` textureRotation block (`:1131`), before `const pointCount = reader.u32()` (`:1133`): `let hidden = false; if (version >= 5) hidden = reader.presence('engine.hidden');`.
   - Engine rebuild (`:1142-1161`): add `...(hidden ? { hidden: true as const } : {})` LAST, after the smoothRelief spread.
3. `packages/efx-watercolor/src/payload/codec.ts`: in `isStrokeShape`, after the smoothRelief rule (`:133-134`), add the hidden present-must-be-true rule with the 261130-rvr/vectorDrawn comment. Do not touch `cloneStrokeForWire` (its `...stroke.engine` spread already carries the marker).
4. `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts`: in `isEnginePayloadAquarelleStroke`, after `:627`, add `if (value.hidden !== undefined && value.hidden !== true) return false;` with the duplicated-boundary comment.
5. `app/src/components/physic-paint/view/aquarelleRecordState.ts` `restoreAquarelleRecordTimeline` (`:2440-2531`): compute `const hidden = engine.hidden === true ? true : undefined;` beside the other reverse markers and add `...(hidden !== undefined ? { hidden } : {})` to the rebuilt stroke's conditional spreads (after smoothRelief, `:2517`). No other change.
  </action>
  <verify>
    <automated>pnpm -C packages/efx-watercolor build && pnpm -C app run typecheck && pnpm -C app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts && pnpm -C packages/efx-watercolor exec vitest run src/payload/codec.test.ts src/payload/toStudioStroke.test.ts && pnpm -C packages/efx-watercolor run check</automated>
  </verify>
  <done>A hidden stroke survives save/reopen through AQTL v5 (with v3/v4 bodies still readable), the SNAP container and both JSON carriers accept the marker only as present-true, the restore path re-materializes it, and the codec/snapshot/schema/record-state/package suites plus both typechecks are green.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| modal row press -> script edit | a UI click mints a script mutation that every later replay, bake and export depends on |
| recorded script -> render seams | four independent render consumers (live replay, offscreen bake, reveal tail, live seed) must agree on scope or the sheet duplicates/erases content |
| persisted snapshot -> reopen | AQTL/SNAP/JSON bytes decide the reopened visibility; a malformed marker must refuse, never corrupt |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-rvr-01 | Tampering (script integrity) | `updateAquarelleStrokesHiddenInScript` / `beginAquarelleVisibilityEdit` | high | mitigate | Marker-only edit: the stroke is rebuilt by spread with ONLY the `hidden` key added/removed at the SAME payloadTimeline index; whole-batch validation before any write; zero-change batches refuse with no revision bump; one snapshot pair = one undo. Tests pin the no-op, the one-bump, the untouched params/seeds and the snapshot restore. |
| T-261130-rvr-02 | Information disclosure (hidden content resurrected) | the four render seams | high | mitigate | ONE predicate (`isAquarelleEventRenderVisible`) applied at applyAquarelleTimeline, bakeAquarelleEventsToFrame, renderRevealTail and the live seed; the full-timeline consumers (listing, stack order, frame truth, copy, ownsRecordedStrokes) are listed and pinned as MUST-NOT-FILTER; targeted suites pin each side plus the bake source pin. |
| T-261130-rvr-03 | Denial of service / data loss (reopen) | scriptTimelineCodec v5, SNAP, JSON validators, restore | medium | mitigate | Versioned presence byte with a v3/v4 reader (the rotation-byte precedent); present-must-be-true at all three boundaries; SNAP delegates and is proven by round-trip; a malformed byte/field refuses with the typed error instead of guessing. Round-trip + legacy-read tests. |
| T-261130-rvr-04 | Repudiation (silent scope drift) | Studio wiring | low | mitigate | The handler mirrors the appearance template verbatim (guard order, durable-base await before mutation, Draft read after the await, single in-flight gate, restore-on-failure); the ensure-count pin moves 11 -> 12 only by the one new handler call; every pinned bundle string stays byte-identical. |
| T-261130-rvr-SC | Tampering | package installs | low | accept | No npm/pip/cargo install exists in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — every changed path is one of the declared files (plus the plan/summary). Zero changes under `app/src/components/canvas/` (inline editor untouched).
2. `pnpm -C packages/efx-watercolor build && pnpm -C app run typecheck && pnpm -C packages/efx-watercolor run check` — clean (the package build runs FIRST after any package-src type change; the app tsconfig resolves the package dist d.ts).
3. Targeted suites, all green (run once, never watch):
   `pnpm -C app exec vitest run src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
   and `pnpm -C packages/efx-watercolor exec vitest run src/payload/codec.test.ts src/payload/toStudioStroke.test.ts`
4. Full app suite, background, run only: `pnpm -C app exec vitest run`. An unrelated pre-existing failure is recorded by exact name in the SUMMARY and not fixed here.
5. Grep baselines on the final tree:
   - `setStrokesHidden` under `app/src`: >= 4 (model type, dialog destructure + guard + call, Studio bundle) [HEAD=0]
   - `updateAquarelleStrokesHiddenInScript` in `aquarelleRecordState.ts`: >= 2 (declaration + call from the selection wrapper is out of file — expect declaration + doc reference) [HEAD=0]
   - `beginAquarelleVisibilityEdit` in `aquarelleStrokeSelection.ts`: >= 1; in `PhysicsPaintStudio.tsx`: = 1 [HEAD=0]
   - `isAquarelleEventRenderVisible` in `aquarelleRecordState.ts`: >= 1; in `physicsPaintRotoScriptClipboard.ts`: >= 1; in `physicsPaintRotoPlayScriptController.ts`: >= 1; in `PhysicsPaintStudio.tsx`: >= 2 (seed + reveal tail) [HEAD=0]
   - `stroke-settings-row-visibility` in `PhysicsPaintStrokeSettingsDialog.tsx`: >= 2 (testid + class); in `physicsPaintStudio.css`: >= 3 [HEAD=0]
   - `hidden?: true` in `packages/efx-watercolor/src/payload/toStudioStroke.ts`: = 2 [HEAD=0]
   - `SCRIPT_TIMELINE_BINARY_VERSION = 5`: = 1 [HEAD=1 for `= 4`]
   - `await ensureAquarelleDurableBaseRef.current(` in `PhysicsPaintStudio.tsx`: = 12 [HEAD=11 EXPECT=12]
   - `getAquarelleEventsForFrame(` stays unfiltered at the full-timeline sites (spot-check `:5459-5468` frame truth, `:4140/4155/4166` copy, `:4287-4294` ports).
6. No dev server started; no watch mode; no edit to `app/src/components/canvas/**`, `getAquarelleEventsForFrame`, `hasAquarelleScriptForFrame`, `cloneAquarelleStrokeForDuplicate`, or `bumpAquarellePaintSeedSalts`.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Studio paint (NOT the inline editor): open the stroke settings modal, List tab — every stroke row shows an eye button between the row label and the duplicate/trash actions.
2. Live: click the eye on a visible stroke — the sheet re-renders WITHOUT that stroke in ONE undoable step; the row stays listed, dimmed, showing EyeOff; its canvas outline is gone.
3. Click the eye again — the stroke returns with the exact same boundaries/texture as before (same seed), one more undo step.
4. Undo once (after a hide): the stroke reappears on the sheet; redo: it hides again.
5. Draft mode: toggling the eye hides/shows the stroke's canvas outline immediately and marks the draft; after the next settle the Draft preview matches; switching Draft OFF commits the same visibility in one step.
6. Move/Edit (A): a hidden stroke cannot be clicked, dragged or transform-grabbed; a freehand lasso over it selects nothing; the modal row is still selectable and its eye still works.
7. Save and reopen the project (or close/reopen the Studio): hidden strokes are still hidden, visible ones still visible; hiding a stroke never deletes it (row, serial and undo history intact).
8. A frame whose only stroke is hidden still counts as painted (no empty-frame promotion); Duplicate of a stroke from a hidden row creates a VISIBLE copy.

Planned-without-UAT risks: the eye's exact placement/hover feel inside the row is a visual judgment; the Draft settle timing row depends on the artist's Draft workflow.
</verification>

<success_criteria>
- Every Studio stroke row has an eye that reflects and toggles that stroke's hidden state in one undoable edit (no seed re-roll, no deletion, no serial/stack change).
- Live hides/shows re-bake the sheet correctly; Draft previews hide/show immediately and settle through the ONE recompute; undo/redo walk the visibility.
- Every script render seam excludes hidden strokes through ONE predicate; the recorded timeline, listing, stack order, frame truth and copy paths keep the full script (hidden-only frames stay painted, nothing resurrects in a bake, nothing disappears from the record).
- Hidden strokes persist through AQTL v5 (with v3/v4 still readable), the SNAP container and both JSON validators; a reopen restores them hidden.
- Canvas hit-test/drag/lasso and the overlay outline ignore hidden strokes; the modal remains the only handle.
- Typecheck clean (package check + app typecheck), targeted suites green, diff confined to the declared files, no editor/inline-paint change.
- The eight live UAT rows are handed to the artist as PENDING (the project's "no done before UAT" rule).
</success_criteria>

<output>
Create `.planning/quick/261130-rvr-in-studio-paint-not-editor-on-stroke-mod/261130-rvr-SUMMARY.md` when done
</output>
