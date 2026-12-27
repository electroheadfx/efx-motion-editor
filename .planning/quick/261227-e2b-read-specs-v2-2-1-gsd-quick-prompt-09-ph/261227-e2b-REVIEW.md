---
phase: 261227-e2b
reviewed: 2026-12-27T11:19:48Z
depth: quick
files_reviewed: 20
files_reviewed_list:
  - .claude/skills/efx-paint-parity-cache/SKILL.md
  - .claude/skills/efx-paint-photo-placement/SKILL.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/photo-blend.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.photoBase.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 261227-e2b: Code Review Report

**Reviewed:** 2026-12-27T11:19:48Z
**Depth:** quick
**Files Reviewed:** 20
**Status:** issues_found

## Summary

Reviewed quick task 261227-e2b (photo blend: Blend tool picks over a photo placement base, engine stroke-scoped base pickup, bake `photoBaseRaster` seam, probe `photo-blend` scenario, skill doc updates). Pattern-matching scans plus targeted reading of the changed regions found no secrets, no dangerous functions (`eval`/`innerHTML`/`exec`/`system`), no empty catch blocks, no commented-out code, and no CI/CD workflow files in scope. The `console.log` writes in `probe.ts` and `run.mjs` are the documented probe harness output, not debug leftovers.

One logic defect was found in the timed bake walk: a zero-point stroke following a photo placement consumes the pending placement snapshot without ever binding the photo base, so the base stays unbound for that stroke and all later strokes in the timed path. Two duplication findings are informational.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Zero-point stroke after a photo placement swallows the snapshot — photo base never bound in the timed bake path

**File:** `packages/efx-watercolor/src/bake/aquarelleBake.ts:1120-1124`
**Issue:** `photoBaseBeforeStroke` is built by walking events (lines 956-976): the first stroke event after a photo event receives the cumulative snapshot and clears `changed = false`. That includes a zero-point stroke (`pts.length === 0`). In the timed walk (`walkWindow`), the zero-point branch at lines 1120-1124 reports the stroke as fed and `continue`s **before** `bindPhotoBase(entry.stroke, state)` is reached at line 1140. Consequences:
- The bind for the snapshot attached to the zero-point stroke never happens.
- `changed` was already cleared when the map was built, so every later stroke has no `photoBaseBeforeStroke` entry — later Blend strokes over that placement also run without any photo base bound (Blend picks nothing).
The non-timed path does not have this bug: lines 1168-1182 iterate `frameStrokes` and call `bindPhotoBase` before `feedSliced([entry])` for every entry, so the zero-point stroke's entry binds there. No test in `aquarelleBake.photoBase.test.ts` covers a zero-point stroke after a placement.

**Fix:**
```ts
if (pts.length === 0) {
  // Bind a pending photo base before reporting this stroke done, so a
  // zero-point stroke after a placement cannot swallow the snapshot.
  await bindPhotoBase(entry.stroke, state)
  await reportFed(entry.stroke, state.report)
  continue
}
```
(Alternatively, skip zero-point strokes when building `photoBaseBeforeStroke` at lines 963-975 so the snapshot attaches to the next stroke with points — the timed walk already handles the zero-point stroke trivially in that case.)

## Info

### IN-01: Duplicated events walk derives photo placement ordering twice

**File:** `packages/efx-watercolor/src/bake/aquarelleBake.ts:918-940`
**Issue:** `photosByFrame` (lines 918-940) and `photoBaseBeforeStroke` (lines 956-976) each walk `events` with the same `isAquarellePhotoEvent` / `isAquarelleDryEvent` / stroke pattern to associate pending placements with the next stroke (one keyed by frame, the other by stroke object). Two parallel derivations of the same ordering are easy to drift if the photo-event rules change (e.g., the zero-point handling in WR-01).
**Fix:** Derive both from one pass (e.g., collect `photosByStroke: Map<Stroke, AquarellePhotoEvent[]>` once and compute `photosByFrame` from `startFrameOf`), or share a small iterator helper.

### IN-02: `createAquarellePhotoBaseRaster` duplicates the normal/non-normal stamp orchestration of `createAquarellePhotoCompositor`

**File:** `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts:786-810`
**Issue:** The all-normal fast path (`composeStampBytes` → `combinePhotoUnderSheetPixels`) and the sequential `composeSingleStamp` loop mirror lines 704-739 of `createAquarellePhotoCompositor` with the sheet/coverage/relief/occlusion arguments removed. If the placement-combine law changes, the two orchestrations need to be updated in tandem.
**Fix:** Extract a shared helper, e.g. `combineResolvedPlacements(resolved, baseT, width, height, combine)` taking a callback `(currentT, stampT, presence, occlusion, blendMode) => Uint8Array`, and call it from both builders.
