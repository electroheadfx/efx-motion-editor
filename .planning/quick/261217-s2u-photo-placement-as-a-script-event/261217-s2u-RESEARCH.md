# Quick Task 261217-s2u: Photo placement as a script event — Research

**Researched:** 2026-12-17
**Domain:** EFX Studio Paint — Aquarelle payload event union (package), AQTL timeline codec, bake replay, Phase-66 reference stamp law, Auto-color photo sampling, stroke list UI
**Confidence:** HIGH (all claims read from source this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Event model & ordering
- Photo placement is a **timeline event by tick**: a new payload event kind, same shape family as
  `AquarelleDryEvent`, interleaved with strokes/Dry under the existing tick + recordedOrder ordering
  law, round-tripping the one AQTL payload codec. Not a separate per-key placement list.
- **Append, no purge**: Reference Paint no longer clears the key's script. The placement event joins
  existing strokes by tick order; the old D-08 purge is retired. Re-render reproduces strokes + photo
  together.
- **Missing source at re-render: skip the photo event.** If the placement's library asset can no
  longer be resolved, the bake skips that placement and still renders the strokes; no crash.
- **Payload carries: source ref (library asset id) + `PhotoReferenceTransform` + opacity.** The
  source is resolved at bake time and stamped at the key's resolution (no snapshot of key size).

#### Reference designation scope
- **Per key**: the designation is tied to the key / its script. Selecting a photo object in the
  strokes list designates it for that key as the Auto-color `photo` colour reference.
- **Deletion fallback**: when the designated photo object is deleted or missing on that frame, fall
  back to the document's Photo Reference, then the visible Background (today's chain).

#### Migration
- **Leave opaque**: no retrofit. Keys stamped in the Phase-66 cache-only era keep their cached
  raster photo; the new event model applies to new paints only.

### Claude's Discretion
- Placeholder drawing law details (overlay rectangle at the placement with a diagonal bar;
  selected/unselected styling) — not discussed.
- Event kind naming and exact payload field names / codec schema shape — not discussed.
- The collapsible list UI in the reference modal — not discussed.
- Any other implementation detail not explicitly decided above.

### Deferred Ideas (OUT OF SCOPE)
None listed in CONTEXT.md.
</user_constraints>

## Summary

The task turns the Phase-66 Photo Reference Paint from a cache-only stamp (which purges the key's script) into a script event. The event model has a complete precedent in the Dry event: `AquarelleDryEvent` is a distinguished payload union member threaded through ~22 non-test files (payload union/order, codec, adapter, bake, app AQTL codec, record state, snapshot, Roto script schema, clipboard, duplicate, library, Play controller, Studio, selection). Every one of those sites must gain a third arm, because most of them test `!isAquarelleDryEvent(event)` to mean "is a stroke" — a photo event would be cast to `StudioStroke` and crash at `pts.length`/`engine.mutationId`.

The Phase-66 stamp law (`resolveReferenceDrawPlacement` → `renderReferenceStampPixels` → `composeStampPixels`, with the `keyPixelsToTransmittance` read law) is reusable verbatim and must not change. But it lives in app DOM code (`document.createElement('canvas')`, `physicsPaintReferenceStamp.ts:175-180`) while the bake loop is in the DOM-free `packages/efx-watercolor`; the bake-time placement therefore needs a host-supplied per-frame seam. `AquarelleBakeOptions.poseFrame` (line 189, applied only in the progressive path at line 1031, never in the legacy path) is the shape precedent. Three latent gaps: (1) there is no public store API to resolve a reference source by arbitrary `sourceRef` — `_referenceSourceImages` is module-private and `getReferenceSourceFrameVerdict` resolves per *frame*; (2) `eventMutationId` returns `undefined` for non-strokes and `pruneWatercolorEventsToLiveKeys` **drops** unanchored non-Dry events, so a photo event would vanish on snapshot restore unless anchored or kept like Dry; (3) the Reference Paint handler purges the script and deletes the durable-base markers — retiring the purge must obey the parity-cache durable-base rule (recover the base on the PRE-edit timeline before any script mutation) and must not let the cache stamp and the event each contribute the photo twice.

**Primary recommendation:** add a third `AquarellePayloadEvent` member (kind, `tick`, `recordedOrder`, key frame, `sourceRef`, `PhotoReferenceTransform`, `opacity`, stable id) with its own guard/order arm/factory + codec arm (`schemaVersion` stays 1, optional addition); replace `!isAquarelleDryEvent(...)` stroke assumptions with an explicit stroke-type guard everywhere; apply the Phase-66 stamp law through a new host callback on the bake (both produce paths) so the package stays DOM-free; resolve source bytes through a new store accessor (`getReferenceSourceBytes(ref)`); and thread the designated placement into `createPhotoPickSampler` ahead of the existing reference → background chain.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Photo placement payload event, ordering, guard, factory | Package (`@efxlab/efx-watercolor/payload`) | — | The one payload union + ordering law live in `dryEvent.ts`; package is DOM-free |
| AQTL binary/JSON timeline codec + Roto script schema + snapshot | App codec/performance + roto/schema | — | AQTL is app-side (`performance/scriptTimelineCodec.ts`); Roto script guards are app-side duplicates |
| Recording a placement (Reference Paint) | Studio (`PhysicsPaintStudio.tsx`) + record state (`aquarelleRecordState.ts`) | Store (`physicPaintStore`) | The handler owns guards, decode, encode, publish; record state owns the one `payloadTimeline` |
| Bake replay + photo stamp compositing | App host (`physicsPaintRotoPlayScriptController.ts`) wrapping package bake | Package bake loop (event classification only) | Stamp law needs DOM canvas (`renderReferenceStampPixels`); package bake stays DOM-free |
| Canvas placeholder (rectangle + diagonal bar) | Browser / Client overlay (`ScriptStrokeOverlay.tsx`) | — | Pure canvas overlay drawing, reuses `transformBoundsCore` / placement math |
| Strokes-list row, designation, delete, modal collapsible list | Browser / Client UI (`PhysicsPaintStrokeSettingsDialog`, `PhysicsPaintPhotoReferenceDialog`) + per-key signal | Record state (delete/timeline mutation) | UI writes signals; script mutations go through record state |
| Auto-color `photo` sampling of the designated placement | App view (`aquarellePhotoPick.ts` `createPhotoPickSampler`) | `physicPaintStore` decode cache | Sampler already owns the normalized-space inverse mapping |
| Raster projection into key cache + purge | Studio (`rasterOneKeyCore`) | Record state (`purgeAquarelleFrameScript`) | One per-key ordering contract already exists |

## Standard Stack

No external packages are installed by this phase — everything is in-repo. (Package Legitimacy Audit: N/A — no new package.)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@efxlab/efx-watercolor` (workspace pkg, `packages/efx-watercolor`) | in-repo | payload union, codec, bake, adapter | One payload union, one ordering law, one codec `[VERIFIED: packages/efx-watercolor/src/payload/dryEvent.ts:32-34]` |
| `@preact/signals` | repo override `^2.12.0` | UI/session state | `efx-preact-reactivity` rule: signals only, no `useState`; compare-then-write setters `[VERIFIED: app/src/components/physic-paint/view/aquarelleAutoColor.ts:36-57]` |
| `lucide-preact` | app dependency | row/list icons | Already imported by the reference dialog `[VERIFIED: app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx:2]` |
| `vitest` | `^2.1.9` (app + package) | tests (`vitest run` only) | `[VERIFIED: app/package.json:52]`; config `app/vitest.config.ts`, package script `"test": "vitest run"` `[VERIFIED: packages/efx-watercolor/package.json:63]` |

## Architecture Patterns

### The Dry event — the precedent to copy (verbatim values)

The union, guard, ordering law and factory `[VERIFIED: packages/efx-watercolor/src/payload/dryEvent.ts:20-26, 32-34, 37-41, 54-59, 65-73, 80-88]`:

```ts
export interface AquarelleDryEvent {
  kind: 'dry'
  tick: number
  recordedOrder: number
}

export type AquarellePayloadEvent =
  | StudioStroke<AquarelleStrokePayload>
  | AquarelleDryEvent

export function isAquarelleDryEvent(value: unknown): value is AquarelleDryEvent {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return v['kind'] === 'dry'
}

export function payloadEventOrderKey(event: AquarellePayloadEvent): PayloadEventOrderKey {
  if (isAquarelleDryEvent(event)) {
    return { tick: event.tick, recordedOrder: event.recordedOrder }
  }
  return { tick: event.ticks, recordedOrder: event.recordedOrder }
}
// comparePayloadEvents: tick first, then recordedOrder; never throws
// createDryEvent: RangeError unless tick is a non-negative integer and recordedOrder finite
```

The payload codec (`codec.ts`) is total and fail-closed: `serialize` branches `isAquarelleDryEvent` → `cloneDryForWire` `{kind:'dry', tick, recordedOrder}` then `isStrokeShape`; `parse` requires `schemaVersion === 1`, then `isDryEventShape` / `isStrokeShape`, else `null` `[VERIFIED: packages/efx-watercolor/src/payload/codec.ts:38, 91-101, 209-211, 219-233, 241-248]`. `schemaVersion` stays 1 because additions are optional: *"`anchors`, `curveMode` and `textureId` are optional additions whose ABSENCE is the documented state, not a legacy path"* `[VERIFIED: packages/efx-watercolor/src/payload/codec.ts:14-18]`. `isDryEventShape` rejects a Dry that carries `'pts' | 'brushId' | 'brush' | 'tool'` `[VERIFIED: packages/efx-watercolor/src/payload/codec.ts:97-99]` — a photo shape guard should reject the same stroke keys.

### Integration map — every site that must learn the third arm

**A. Package (`packages/efx-watercolor/src`)**

| File | Sites (lines) | Required change |
|------|---------------|-----------------|
| `payload/dryEvent.ts` | 20-26, 32-34, 37-41, 54-59, 65-73, 80-88 | Add `AquarellePhotoEvent`, `isAquarellePhotoEvent`, an arm in `payloadEventOrderKey` (event's own `tick`, dry-style), a `createPhotoEvent` with the same RangeError domain doors |
| `payload/index.ts` | barrel exports | Export the new module (or extend the existing one) |
| `payload/codec.ts` | 38, 91-101, 209-211, 219-233, 241-248 | Add `isPhotoEventShape` (finite numbers, non-empty `sourceRef`, no `pts/brushId/brush/tool`), `clonePhotoForWire`, a `serialize` arm and a `parse` arm (before `isStrokeShape`); unknown kinds still fall to `return null` at 247 |
| `adapter/engineAdapter.ts` | `acceptEvent` 151-157; `applyStroke` 674-709 | `acceptEvent` round-trips through codec. `applyStroke`: add a photo-event early return (no engine effect); line 683 `if (!parsed || isAquarelleDryEvent(parsed)) return` must also exclude a parsed photo event or it is pushed into `strokes` (684) and `configure(parsed)` treats it as a stroke |
| `bake/aquarelleBake.ts` | `poseFrame` 189 (applied 1031, progressive only); strokes collection 554-557; dry grouping 736-772; timed dry fire 910-912, 927-929; fallback 934-936; legacy loop 1166-1178; encode calls 1036, 1218 | Exclude photo events from `strokes` at 556 (`!isAquarelleDryEvent` currently admits them) and skip them in the legacy loop at 1170-1180 (1180 casts to stroke). They cost no tick and feed no adapter call. Add a per-output-frame compositing hook applied before `encodeWebp` on both produce paths (see Open Question 1) |

**B. App AQTL codec (`app/src/components/physic-paint/performance/scriptTimelineCodec.ts`)**

| Site (lines) | Detail |
|---|---|
| 151, 160 | `export const SCRIPT_TIMELINE_BINARY_VERSION = 7;` `const SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5, 6, 7]);` — version law at 117-128: every new marker bumped the version; an older reader refuses unknown tags/versions fail-closed |
| 25 | `//  EVENT: u8 kind (1 = stroke, 2 = dry).` |
| 288-290 | `isDryEvent(event)` = `(event as { kind?: unknown }).kind === 'dry'` |
| 914-917, 940-949 | `encodeDry` writes `u32 tick` + `f64 recordedOrder`; encode loop writes `u8(2)` dry, else `u8(1)` stroke + points |
| 1288-1292 | `decodeDry` |
| 1346-1360 | decode loop: `kind === 1` stroke, `kind === 2` dry, else `fail('invalid-tag', ...)` |
| 1411-1420 | `validateJsonEvent`: `event['kind'] === 'dry'` branch validates tick/recordedOrder and returns; otherwise stroke validation |

Add kind tag 3 + `encodePhoto`/`decodePhoto` + JSON validation branch + a version bump (`SCRIPT_TIMELINE_BINARY_VERSION` 8, add 8 to the read set) following the v5/v6/v7 precedent documented at 88-96, 117-128. The JSON baseline (`encodeScriptTimelineJson`, 1380-1389) is plain `JSON.stringify` — a new branch in `validateJsonEvent` is what makes the JSON path accept the event.

**C. Record state (`app/src/components/physic-paint/view/aquarelleRecordState.ts`) — the highest-breakage file**

- One array: `const payloadTimeline: AquarellePayloadEvent[] = [];` (3501); `getRecordedAquarellePayloadTimeline` 3515-3517; `getRecordedAquarelleDryEvents` 3504-3508.
- **Unguarded `event.engine` reads after the Dry check** — these THROW on a union member without `engine`:
  - `getAquarelleEventsForFrame` (3531-3540): `if (isAquarelleDryEvent(event)) return true; if (event.playFrame !== playFrame) return false; const mutationId = (event.engine as AquarelleStrokePayload).mutationId;`
  - `hasAquarelleScriptForFrame` (3576-3583), `hasAquarelleScriptForKey` (3594-3605), `hasAquarellePaintScriptForFrame` (3617-3627) — same pattern.
  - `isAquarelleEventRenderVisible` (3561-3568) is safe (`engine?.hidden` optional chain) but must return `true` for a photo event.
- Guard sites to extend (grep list, non-test): 1789, 2595, 2780, 2791, 2861, 2963, 2985, 3007, 3123, 3302.
  - `purgeAquarelleFrameScript` (2959-2990): survivor predicate `(event) => !isAquarelleDryEvent(event) && event.playFrame === frame` (2985) — a photo event must count as a frame survivor (preventing a zero-return 'stale' when a frame holds strokes + photo) and must be spliced by a Raster purge.
  - `restoreAquarelleRecordTimeline` (3123 dry branch) and `remapAquarelleScriptsForRecords` (3302 dry branch): push the photo event verbatim, bump `recordClockTick` from its `tick`.
- Emit + delete: mirror `emitAquarelleDry` (3639-3644: `createDryEvent(Math.max(0, Math.trunc(tick)), Date.now())`, push, fire sinks) and the key-anchor map used by `hasAquarelleScriptForKey` (`aquarelleStrokeKeyIds.get(mutationId)`, 3602). Add `recordAquarellePhotoPlacement(...)`, `getRecordedAquarellePhotoEvents()`, `deleteAquarellePhotoPlacement(...)`.
- Note “has script” semantics: `hasAquarellePaintScriptForFrame` excludes lift-only timelines because their bake is blank; a photo-only timeline bakes a non-blank image, so the photo event should count as paint script. This function feeds `resolveFrameScriptOwner` → Raster availability.
- Do NOT change the tick/recordedOrder law. Dry uses `aquarelleRecordClock()` for tick and `Date.now()` for recordedOrder; the Play merge breaks recordedOrder ties in favour of the stroke: `if (drys[dryIndex]!.recordedOrder < strokeOrder)` → stroke first on a tie `[VERIFIED: app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:4597-4601]`.

**D. Roto Play/Script controller (`app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts`)**

| Site (lines) | Detail |
|---|---|
| `encodeAquarelleWebpFrame` 4204-4217 | canvas → `drawImage` → `getImageData` → `encodeWebpFrame({rgba,width,height})`; passed as `encodeWebp` |
| `bakeAquarelleEventsToFrame` 4260-4401 | builds adapter (4311-4318) + `defaultCreateAquarelleBake(adapter, {...})` (4325-4343) with `frameCount: 1` (4335), `settle: input.settle ?? 'dry'` (4338), `encodeWebp: encodeAquarelleWebpFrame` (4329); wet filter drops only Dry: `input.events.filter((event) => !isAquarelleDryEvent(event))` (4353-4355); `bake.bake(events)` (4356) |
| `applyAquarelleEventsToKey` 4413-4470 | forwards to `bakeAquarelleEventsToFrame` (4447-4459) then `publish` (4461-4467) |
| `aquarelleEventsFromScript` 4506-4615 | persisted-first returns `script.aquarelleEvents` as-is (4510-4512); otherwise merges `getRecordedAquarelleDryEvents()` by recordedOrder (4590-4615) — session photo events are NOT in that list; a photo merge (or unified accessor) is required on this branch |
| Play bake 2714-2758 | `encodeWebp: encodeAquarelleWebpFrame` (2718), `frameCount` (2723), `poseFrame: mode === 'progressive' ? createAquarelleDeformPoser(...) : undefined` (2737) |

The bake is the ONE shared replay (`bakeAquarelleEventsToFrame` is called by Apply at `PhysicsPaintStudio.tsx:2288` → `applyAquarelleEvents`, and by the two recovery bakes at `PhysicsPaintStudio.tsx:8567` and `8912`). The publish composite path (`PhysicsPaintStudio.tsx:2322-2430`) merges `durableBaseBytes` × baked sheet via `composeRotoScriptRebakeFrame` (2386-2391) or publishes the raw bake when the base is known-empty (2380-2383).

**E. Snapshot controller (`app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts`)**

- `pruneWatercolorEventsToLiveFrames` (329-338): `if (isAquarelleDryEvent(event)) return true; return typeof event.playFrame === 'number' && liveFrames.has(event.playFrame);` — fine for a photo event that carries `playFrame`.
- `pruneWatercolorEventsToLiveKeys` (357-399): a non-Dry event with no `mutationId` is dropped — `if (mutationId === undefined) continue;` at 389-390 after the Dry branch (384). A photo event would be silently lost on restore; keep it like Dry or give it an anchor.
- `eventMutationId` (408-411): `if (isAquarelleDryEvent(event)) return undefined; return event.engine?.mutationId;` — photo event falls to `event.engine?.mutationId` → `undefined` (safe optional chain, returns undefined).
- Remaining Dry guards: 451, 480, 496, 622, 1154.

**F. Persisted Roto script schema (`app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts`)**

Dry is persisted as a zero-point stroke entry with `engine: { kind: 'dry', tick, recordedOrder }` (158-175) and rebuilt from `isAquarelleDryMarker(stroke.engine)` (252-256: `events.push({ kind: 'dry', tick: ..., recordedOrder: ... })`). Guards: `isAquarelleDryMarker` 561-563, `isEnvelopeStrokeAquarelle` 571-604 (dry branch 575-587: pts 0, ticks 0, cuisson 0, motion null, brushId = engine id, empty overrides, traceSeed 0, safeInteger recordedOrder, playFrame null, color null), `isEnginePayloadAquarelleDry` 658-663. The schema deliberately duplicates codec guards: *"Duplicated deliberately — a saved Roto script can reach this guard without ever calling the codec."* (620-621). A photo event needs its own persisted marker + guard + reconstruction here or saved Roto scripts will refuse the document.

**G. Clipboard, duplicate, library, diagnostics, Studio counts, selection, memory**

| File | Dry-guard lines | Action |
|---|---|---|
| `roto/physicsPaintRotoScriptClipboard.ts` | 738, 1080, 1219, 1544, 1557, 1583, 1589, 1664, 1767 | Clone/copy/bake-event maps; `countAquarelleStrokeEvents` (1544) counts `!isAquarelleDryEvent` as strokes; 1219 and 1080 and 738 pass non-Dry to `withAquarelleReplayGrid` |
| `roto/physicsPaintRotoDuplicateScript.ts` | 181-231 (`Exclude<AquarellePayloadEvent, AquarelleDryEvent>`), 249-259 (252 skip) | `Exclude` must also exclude the photo member; `copyAquarelleScriptToFrame` must carry or handle the placement |
| `roto/physicsPaintRotoScriptLibrary.ts` | 350-364 (359) | `referencedCustomBrushIds` skips Dry then reads `event.engine.brushId/textureId` — photo must skip |
| `performance/moveProvenanceCapture.ts` | 95-151 (108) | Diagnostic event map: `{ dry: true }` arm; add photo arm |
| `PhysicsPaintStudio.tsx` | 4310 (paste ids), 4444 / 5619 (stroke counts), 11481-11487 (`getAquarelleSeedEvents`: `isAquarelleDryEvent(event) ? { ...event } : withAquarelleReplayGrid(event)` at 11484) | Pass photo events through verbatim (clone), never through `withAquarelleReplayGrid` |
| `view/aquarelleStrokeSelection.ts` | 519 (`listSelectableAquarelleStrokes` stack walk), 1123 (undo restore filter), 1381 (clone stack order) | Exclude photo events from the stroke-only stack walk; the photo row is a separate list branch (see H) |
| `performance/scriptMemorySnapshot.ts` 92; `performance/studioScriptMemoryGauge.ts` 101 | `dryEvents: readonly AquarelleDryEvent[]` input and `getRecordedAquarelleDryEvents()` | Optional: a `photoEvents` stat beside `dryEvents` |
| `engine/aquarelleSheetSignature.ts` | 179-183 `hasCacheableScript` (`Array.isArray(events) && events.length > 0`), 190-197 (`writeText(digest, 'v1:')` + generic `writeValue`) | No code change needed — the generic walk covers any new kind; adding an event changes the digest (intended cache miss). But a photo-only frame now reads as "has script" |

**H. Strokes list, overlay, reference modal, auto-color, raster, Paint handler — the app surfaces**

- Strokes list model: `view/aquarelleStrokeSelection.ts:509-620` walks `getAquarelleEventsForFrame(playFrame)` skipping Dry (519) then the `getRecordedAquarelleStrokeEntries()` registry (543-618) to build `SelectableAquarelleStroke` rows (lift branch 569-599, paint branch 600-617). Types: `ScriptStrokeTool = 'brush' | 'watercolor' | 'water' | 'pen' | 'lift'` (scriptStrokeEdition.ts:59), filter union 71-78, `SelectableScriptStroke` requires `mutationId: number`, `kind: 'paint' | 'lift'`, `tool`, `bounds`, `pointsPx`, `stackPosition`, `stackTotal` (80-150). Filters/labels: `STROKE_TOOL_LABELS` 316-322, `STROKE_FILTER_ORDER` 475-489, `strokeRowFilterValue` 381-405, `matchesStrokeTypeFilter` 427-433, `filterStrokeListRows` 536-546, `strokeListSummary` 617-628 (counts paint vs erasers), `listStrokeToolOptions` 494-503. Dialog row derivation at `view/PhysicsPaintStrokeSettingsDialog.tsx:688, 1288`. A photo row needs a new row kind/label/filter arm (or a parallel row model) and an icon (`lucide-preact` already used).
- Selection/identity: selection, undo, transform, reorder, delete and anchors are keyed by numeric `mutationId` (`aquarelleStrokeKeyIds`, `deletedAquarelleStrokeIds`, `getRecordedAquarelleStrokeEntries`). A photo event has no stroke mutationId — either mint an id in a disjoint space or keep the photo row out of the stroke-selection channel and drive designation with its own per-key signal.
- Canvas placeholder: `engine/ScriptStrokeOverlay.tsx` (ONE script-edition overlay; constants `SELECTED_STROKE_COLOR = '#38bdf8'`, `TRANSFORM_HANDLE_COLOR = '#f59e0b'`, `LIFT_RIBBON_COLOR = '#ef4444'`; draws outlines/bounds/handles). Bounds math already exists: `transformBoundsCore(transform, baseWidth, baseHeight, zoom, canvasWidth, canvasHeight)` (`view/PhysicsPaintReferenceTransform.ts:64-99`), used by the ghost and handles (`PhysicsPaintReferenceGhost*`, `PhysicsPaintReferenceTransformHandles`). The rectangle + diagonal bar draws at the placement bounds in canvas space.
- Reference modal: `view/PhysicsPaintPhotoReferenceDialog.tsx` props `{ open, layerId, ports, onClose, onImportSource, onPaint, paintAvailability }` (43-58); content sections 195-301 (Overlay opacity 196-233, toggles 235-258, source chip 262-273, actions 275-291 with Remove reference 280-290, Paint button 292-301). State gets `usePhysicsPaintPhotoReferenceController({ layerId, ports })` (75). The collapsible list is a new section here (discretion) reading per-key photo events + delete/designate actions.
- Auto-color: signals `aquarelleAutoColorEnabled` (36), `aquarelleAutoColorGridPx` (38), `aquarelleAutoColorSource` (40) in `view/aquarelleAutoColor.ts`; persistence via `lib/paintPreferences.ts` (`'canvas' | 'photo'`). Pick plumbing in `PhysicsPaintStudio.tsx` `buildAquarellePickSource` (2827-2879): `photoSampler = createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight)` (2864) and `photoSourceSampler = createPhotoPickSampler(..., { includeHiddenReference: true })` (2865-2871). `handleAquarelleColorPick` (2884-2905) uses `photoSampler`; `handleAquarelleAutoColorSample` (2910-2933) uses `photoSourceSampler` with `source: aquarelleAutoColorSource.peek()` (2923) and `photoSampler: photoSourceSampler` (2926), then `handleActiveColorChanged(hex); paintStore.setForeground(hex); pushAquarelleLivePigment(hex)` (2929-2931).
- Sampler hook point: `view/aquarellePhotoPick.ts` `createPhotoPickSampler(layerId, frame, projectWidth, projectHeight, options?)` (164-209): `referenceSampled = document.photoReference !== null && (document.photoReference.visibleInStudio || includeHiddenReference)` (175-177); closure tries the reference (verdict → `getDecodedImage` → `photoPixelAt(referencePlacement(...))` → `readImagePixelHex`, 181-191), then Background (192-206). `referencePlacement` (104-123) is `centerU: 0.5 + transform.x / projectWidth`, `centerV: 0.5 + transform.y / projectHeight`, `widthU: imageWidth / projectWidth`, `heightV: imageHeight / projectHeight`, `rotationDeg: transform.rotation`, `scaleX`, `scaleY` — reuse it verbatim for a placement event's `PhotoReferenceTransform`. (CONTEXT calls the pixel reader `photoPixelHex` at `:81`; the actual export is `readImagePixelHex` at line 81.)
- Raster: `PhysicsPaintStudio.tsx` `rasterOneKeyCore(frame, stillValid)` (10978-11016): guard `owner === null → 'skipped'` (10985), flush (10987), re-check, retained-raster check (10991), preview reload (10994-10999), `if (purgeAquarelleFrameScript(frame) === 0) return 'stale';` (11007), durable-base deletes (11011-11014), `'rastered'` (11015).
- Reference Paint handler: `referencePaintImplRef.current` (11070-11315). Guards 11073-11078; launch/layer/frame 11088-11091; real key cell 11100-11104; `scripted = resolveFrameScriptOwner(frame, resolveScriptCell(frame)) !== null` 11105-11106; track must exist, be visible and `opacity > 0` 11107-11111; verdict/image 11112-11117; flush 11121; post-flush scripted re-check 11126-11130; renderSource/keyId/keyBytes 11134-11144; content revision 11145-11163; decode key 11168-11174; `zoom = keyWidth / projectCanvasWidth` 11175; placement 11176-11183; `sourcePixels = renderReferenceStampPixels(...)` 11184; `keyTransmittance = keyPixelsToTransmittance(decodedKey.rgba)` 11191; `stampedPixels = composeStampPixels(keyTransmittance, sourcePixels, keyWidth, keyHeight, referenceTrack.opacity)` 11192; `bytes = await encodeWebpFrame(...)` 11193; post-encode scripted re-check 11202-11206; payload 11207; **scripted branch purges the script** 11213-11244 (`purgeAquarelleFrameScript(frame, keyId)` 11231, `applyFrameModuleState(frame)` 11236, `void studioScriptSnapshot.persistAfterPurge()` 11237); `upsertCachedFrame(payload, ..., keyId, expectedContentRevision, trackId)` 11261; durable-base marker deletes 11270-11273; `aquarelleResetSheetRef.current?.()` 11283; displayed-base reload 11294; `physicPaintVersion.value++` 11295; `publishOperationResult('Painted to key')` 11300.

  With the locked “append, no purge”: keep the guards/flush/decode/encode; replace the scripted purge branch (11213-11244) and `persistAfterPurge` with recording the placement event on the key (append to `payloadTimeline`, anchored to `keyId`), and do not delete the durable-base markers (11270-11273) — the base still predates the script. Whether the cache is still stamped directly or rebuilt from the event is Open Question 3.

### Phase-66 stamp law — reuse verbatim, do not change

| Function | Location | Verbatim law |
|---|---|---|
| `resolveReferenceDrawPlacement` | `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts:40-55` | `centerX: targetWidth / 2 + transform.x * zoom`, `centerY: targetHeight / 2 + transform.y * zoom`, `drawWidth: sourceWidth * zoom * transform.scaleX`, `drawHeight: sourceHeight * zoom * transform.scaleY`, `rotationDegrees: transform.rotation` |
| `renderReferenceStampPixels` | `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts:246-259` | key-sized canvas, `drawReferencePlacement(ctx, source, placement, 1)`, `getImageData` |
| `drawReferencePlacement` | same file 210-237 | prefiltered source (power-of-two halving, `selectReferencePrefilterSize`), `globalAlpha = opacity`, `source-over`, translate → rotate → drawImage centered |
| `composeStampPixels` | same file 93-138 | straight-alpha source-over; `const sa = (source[i + 3] / 255) * clampedOpacity;` (114); `sa === 0` leaves dest untouched (115-121); `outAlpha = sa + da * (1 - sa)` (123); throws `RangeError` on bad w/h or buffer length |
| `keyPixelsToTransmittance` | same file 153-173 | white-matte: `t = c·a + 255·(1 − a)`, alpha 255 (158-171); throws if length % 4 |
| DOM-only | same file 175-180 | `createCanvas` uses `document.createElement('canvas')` — cannot be imported by the package bake |

The transmittance read law is load-bearing: feeding raw decode RGBA to `composeStampPixels` wrote real-alpha pixels and broke `isFullyOpaqueRaster`/underlay binding (`PhysicsPaintStudio.tsx:11185-11190`). Any bake-time compositing must white-matte the bake RGBA before `composeStampPixels`.

### Source resolution — the gap

- `PhotoReferenceTransform { x, y, scaleX, scaleY, rotation }` `[VERIFIED: app/src/efx-paint/document/efxPaintDocument.ts:161-167]`; `PhotoReferenceTrack { id, sourceFrameRefs: readonly string[], revision, visibleInStudio, opacity, transform, transformLocked }` `[VERIFIED: app/src/efx-paint/document/efxPaintDocument.ts:179-187]`; `photoReference: PhotoReferenceTrack | null`.
- Store: `const _referenceSourceImages = new Map<string, Uint8Array>();` + `export function registerReferenceSourceImage(sourceRef: string, bytes: Uint8Array): void {` `[VERIFIED: app/src/stores/physicPaintStore.ts:761-762]`. `ReferenceSourceFrameVerdict { ref, bytes, clamped }` (2356-2360). `_resolveReferenceSourceImage(document, frame)` picks `sourceFrameRefs[min(frame, len-1)]` and `_referenceSourceImages.get(ref)` (2369-2377). Public read: `getReferenceSourceFrameVerdict(layerId, frame)` (4202-4206) — resolved for a *frame*, not for an arbitrary ref. `getDecodedImage(bytes): ImageBitmap | null` (4218-4220) is the shared decode-once cache and returns null while pending or failed (comment 4212-4216). `getDecodedImageStatus(bytes)` (4227-4232) reports `'ready' | 'failed' | 'pending'`.
- A placement event stores `verdict.ref` (the library asset id). At bake time the event's ref may not be the current frame's resolved ref (frames move, sources are replaced). **There is no exported lookup by ref today** — add `getReferenceSourceBytes(sourceRef): Uint8Array | null` (or equivalent) to `physicPaintStore`, and handle `getDecodedImage` returning null (pending) per the locked decision (skip the placement, render strokes, no crash).

### Auto-color designation — how it hooks in

`createPhotoPickSampler` (164-209) is the ONE photo sampling seam for both the 1×1 picker and the Auto-color grid. A per-key designated placement is inserted ahead of the current `referenceSampled` branch:

1. Resolve the designated photo event for `(layerId, frame)` (per-key; selection in the list writes a per-key signal).
2. Resolve its `sourceRef` bytes via the new store accessor + `getDecodedImage` (null → fall through).
3. Build `PhotoPickPlacement` from the event's `PhotoReferenceTransform` with the exact `referencePlacement` formula (image natural size via the decoded `ImageBitmap.width/height`), then `photoPixelAt` → `readImagePixelHex`.
4. On null (outside photo, transparent pixel, missing/deleted designation) → today’s chain: document Photo Reference → visible Background.

### Placeholder overlay, list row, modal — sketch (discretion details)

- Overlay: draw the placement rectangle from `transformBoundsCore`/ghost bounds plus a diagonal bar; reuse `SELECTED_STROKE_COLOR`/`OUTLINE_*` for selected/unselected (ScriptStrokeOverlay.tsx constants).
- List: one row per photo placement on the frame, own icon, chip/name; selecting it sets the per-key designation signal (and/or selects it like a stroke). Delete button (or the modal list’s delete) calls the record-state delete and triggers the re-render path.
- Modal: a collapsible list section listing the frame/key’s photo placement objects with designate + delete; reads from record state through the existing `ports` seam to honour the thin-render-shell rule (component comment 30-41).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Photo placement geometry | A new center/scale/rotation formula | `resolveReferenceDrawPlacement` (PhysicsPaintReferenceTransform.ts:40-55) | Ghost draw and Paint stamp already share it (preview = render at any zoom) |
| Photo compositing | A new alpha blender | `composeStampPixels` + `keyPixelsToTransmittance` + `renderReferenceStampPixels` | Straight-alpha source-over + white-matted transmittance is the tested Phase-66 law |
| Placement → pixel sampling | A new inverse transform | `photoPixelAt` + `referencePlacement` + `readImagePixelHex` (aquarellePhotoPick.ts:49-123) | Same normalized sheet space as the picker |
| Source decode | A second `new Image()` path | `physicPaintStore.getDecodedImage` (+ `getDecodedImageStatus`) | Shared LRU decode-once cache (image decode storms memory) |
| Event ordering | A sort in a second array / per-key list | `payloadEventOrderKey` / `comparePayloadEvents` + one `payloadTimeline` | Locked decision: one union, one ordering law, one codec |
| Bounds for the placeholder | Ad-hoc rectangle math | `transformBoundsCore` (PhysicsPaintReferenceTransform.ts:64-99) | Same convention as ghost/handles |
| Id generation | Random ids | Record clock (`aquarelleRecordClock`) + `Date.now()` recordedOrder / reserved mutationId pattern | Replay determinism |

## Common Pitfalls

1. **`!isAquarelleDryEvent(event)` is used as “is a stroke”.** Casting a photo event to `StudioStroke` then reading `pts.length`, `engine.mutationId`, `engine.brushId` throws. Sites: `aquarelleBake.ts:556, 1180`; `scriptTimelineCodec` has explicit tags (safe); `clipboard:1544`; `duplicate:181-231` (`Exclude`); `library:359`; `Studio:4310, 4444, 5619`; `snapshot:372, 496, 622`; `recordState` body. Fix by introducing an explicit stroke predicate/three-way switch.
2. **Unguarded `event.engine` after the Dry check** in `aquarelleRecordState.ts:3537, 3580, 3599, 3621` — immediate TypeError on any photo event in the timeline; `getAquarelleEventsForFrame` runs on every frame listing.
3. **Snapshot restore silently drops the placement.** `pruneWatercolorEventsToLiveKeys` (384-396) skips Dry, then `if (mutationId === undefined) continue;` — a photo event hits that. Keep it like Dry or anchor it.
4. **`withAquarelleReplayGrid` on non-Dry events** (`Studio:11484`, `clipboard:738, 1080, 1219`) mutates stroke clones — photo must pass through untouched.
5. **AQTL binary is strict.** Unknown tag → `invalid-tag` fail (`scriptTimelineCodec.ts:1359`); unknown version → `unsupported-version` (1310). Adding a tag without bumping `SCRIPT_TIMELINE_BINARY_VERSION`/read set breaks the reader; bumping without adding the version to the read set breaks old files.
6. **Roto script schema duplicates the payload codec guards** (comment 620-621) — add the photo marker there or a saved script refuses to load.
7. **Durable base before script mutation (parity-cache rule 6).** Recover the durable base on the PRE-edit timeline before the append; an inversion done against a post-edit bake forges the base. Retiring the purge means the Paint press becomes a script mutation — it falls under the same law. Also avoid double-contributing the photo (cache stamp + event): any later re-render merges base × bake, and if the base already holds the stamped photo while the bake also applies the event the photo appears twice.
8. **White-matte before `composeStampPixels`** — feed `keyPixelsToTransmittance(rgba)` (bake output is engine `exportCanvas('transparent')` RGBA); raw RGBA breaks opaque-sheet/underlay laws (`PhysicsPaintStudio.tsx:11185-11190`).
9. **The stamp law is DOM code.** `renderReferenceStampPixels` uses `document.createElement` — keep compositing on the app side; the package bake may only carry an event-classification arm + a host callback.
10. **Photo event on the non-persisted script merge path**: `aquarelleEventsFromScript` only merges `getRecordedAquarelleDryEvents()` (4590-4615). Session photo events must ride a similar merge there, or Play/Apply will bake strokes without the photo.
11. **`getDecodedImage` can return null while pending** (4212-4216) — a re-render triggered right after import must skip the photo (locked) rather than crash or hang; never await in a tight loop.
12. **Preact reactivity / test rules**: signals only, no `useState`, compare-then-write, no render-body writes (`efx-preact-reactivity`); no UI/CSS contract tests; inactive = native disabled; no standing warning lines; `vitest run` only, never watch; never start the dev server.
13. **`hasCacheableScript(events)` = `events.length > 0`** (`aquarelleSheetSignature.ts:179-183`) — a photo-only timeline counts as a script and will participate in cache remember/restore; verify that path's expectations.
14. **Legacy bake path** (`aquarelleBake.ts:1166-1178`) also exists and casts non-Dry to stroke at 1180 — a photo event there is a crash unless skipped.

## Code Examples

### 1. New union member skeleton (shape only — names are discretion)

```ts
// packages/efx-watercolor/src/payload/photoEvent.ts (new) — modelled on dryEvent.ts:20-88
export interface AquarellePhotoEvent {
  kind: 'photo'                 // event kind name is Claude's discretion
  tick: number                  // non-negative integer host tick (createPhotoEvent RangeError door)
  recordedOrder: number         // finite; tie-break under (tick, recordedOrder)
  id: number                    // stable identity for list/selection/snapshot anchors (DISCRETION)
  playFrame: number             // per-key anchor (key's app frame)
  sourceRef: string             // the library asset id (verdict.ref at record time)
  transform: { x: number; y: number; scaleX: number; scaleY: number; rotation: number }
  opacity: number
}
export function isAquarellePhotoEvent(value: unknown): value is AquarellePhotoEvent { /* kind === 'photo' */ }
```

Codec arms: `isPhotoEventShape` rejects `'pts' | 'brushId' | 'brush' | 'tool'` (mirror `isDryEventShape`, codec.ts:97-99); `parse` tries dry → photo → stroke → null; `serialize` dry → photo → stroke. `payloadEventOrderKey`: photo → `{ tick: event.tick, recordedOrder: event.recordedOrder }`.

### 2. Bake-time stamp composite (app-side, reuse the Phase-66 chain)

```ts
// app side, inside the bake wrapper (or a new bake option receiving (frame, frameIndex))
// frame: CanvasImageSource captured by adapter.captureFrame() → engine.exportCanvas('transparent')
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
ctx.drawImage(frame, 0, 0, width, height);
const rgba = ctx.getImageData(0, 0, width, height).data;               // sheet RGBA
const transmittance = keyPixelsToTransmittance(rgba);                  // white-matte read law
const zoom = width / projectCanvasWidth;                              // PhysicsPaintStudio.tsx:11175
const placement = resolveReferenceDrawPlacement(transform, image.width, image.height, zoom, width, height);
const sourcePixels = renderReferenceStampPixels(image, placement, width, height);
const stamped = composeStampPixels(transmittance, sourcePixels, width, height, opacity); // Phase-66 law
// → encodeWebpFrame({ rgba: stamped, width, height })
```

(`resolveReferenceDrawPlacement` / `renderReferenceStampPixels` / `composeStampPixels` / `keyPixelsToTransmittance` are the exact calls the current Paint handler makes at `PhysicsPaintStudio.tsx:11176-11193`.)

### 3. Sampler hook (aquarellePhotoPick.ts:164-209)

```ts
// Ahead of the existing reference branch, when a designated photo placement exists for this key:
const bytes = physicPaintStore.getReferenceSourceBytes(event.sourceRef);        // NEW accessor
const image = bytes ? physicPaintStore.getDecodedImage(bytes) : null;         // null while pending
if (image) {
  const pixel = photoPixelAt(referencePlacementWith(image.width, image.height, event.transform, projectWidth, projectHeight), u, v);
  if (pixel) { const hex = readImagePixelHex(image, pixel.x, pixel.y); if (hex !== null) return hex; }
}
// else fall through: document.photoReference placement → visible Background (unchanged)
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The photo placement event carries `playFrame` (key anchor) in addition to the three payload fields listed in CONTEXT | Summary / Code Examples | Without a frame anchor `getAquarelleEventsForFrame`, snapshot prune and per-key designation cannot resolve it; planner should confirm |
| A2 | The designation (which placement is the Auto-color photo reference) is per-key session/script state; whether it persists across save/reopen is unspecified | Auto-color | Could require an event field (e.g. `designated: true`) or snapshot term |
| A3 | Play/Apply across multiple frames should show the photo on each rendered output frame whose script owns the placement | Bake seam | If not, per-frame filtering changes the bake hook design |
| A4 | The persisted Roto-script form of the photo event should mirror the Dry marker (a zero-point stroke entry with a `kind:'photo'` engine slot) rather than a new top-level array | Roto script schema | Schema shape is explicitly discretion; either works if guarded in both reader and writer |
| A5 | Vitest config for the package is implicit (no `vitest.config.*` under `packages/efx-watercolor`; script is `vitest run`) | Validation | If a config exists elsewhere the commands hold anyway |

## Open Questions

1. **Where does the bake apply the photo?** Options: (a) a new host callback option on `AquarelleBakeOptions` (sibling of `poseFrame` at 189, applied beside line 1031 AND in the legacy path before 1218) receiving `(frame, frameIndex)`; (b) wrapping the app-supplied `encodeWebp` (`encodeAquarelleWebpFrame`, 4204-4217) — the callback has no frame index, so multi-frame Play cannot filter per key; (c) composing in the publish step (`PhysicsPaintStudio.tsx:2322-2430` / `composeRotoScriptRebakeFrame`) — only the single-frame Apply path sees `durableBaseBytes`. Recommendation: (a); it keeps the package DOM-free, is frame-index aware and matches the `poseFrame` precedent.
2. **Event identity and anchoring.** Selection/undo/anchors are keyed by numeric `mutationId`; a photo event needs its own stable id and key anchor or must be explicitly kept (Dry-like) across `pruneWatercolorEventsToLiveKeys` (384-396) and `mergeStudioScriptSnapshotContent` (422+). Decide: reuse a numeric id space or a separate `photoId`.
3. **What the Reference Paint handler does to the cache now.** (i) Append the event + re-render via the bake (no direct stamp) — single source of truth, slower; (ii) stamp the cache as today + append the event + adjust the durable base so the next re-render does not double-apply the photo (the base is currently inverted from the pre-edit timeline); (iii) append the event + stamp without touching durable-base markers (risk: recovery inverts payload against a bake that now includes the photo). Must satisfy parity-cache rule 6 and avoid double stamping.
4. **Persisted Roto script shape** for the photo event (see A4).
5. **Is selecting the photo row in the strokes list a full stroke selection (transform handles, appearance) or designation only?** CONTEXT only specifies designation; the placeholder overlay rectangle + bar suggests at least listing/selecting.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest `^2.1.9` (app + package) |
| Config file | `app/vitest.config.ts`; package uses `vitest run` script (no config found in `packages/efx-watercolor`) |
| Quick run command | `pnpm --dir packages/efx-watercolor exec vitest run <file>` / `pnpm --dir app exec vitest run <file>` |
| Full suite command | `pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run` (config `workflow.test_command`: `pnpm --filter efx-motion-editor exec vitest run`) |

### Phase Requirements → Test Map
| Req | Behavior | Test Type | Automated Command | File Exists? |
|-----|----------|-----------|-------------------|--------------|
| R1 new event kind (union, order, codec) | payload union/ordering/codec round-trip; unknown kind refused | unit | `pnpm --dir packages/efx-watercolor exec vitest run src/payload/codec.test.ts` | ✅ extend `codec.test.ts` + new event test |
| R2 Reference Paint records placement; re-render reproduces photo via Phase-66 law | bake composites placement; skip on missing source; strokes still render | unit + probe | `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` | ✅ stamp tests exist; new bake-composite test ❌ Wave 0 |
| R3 canvas placeholder (rectangle + diagonal bar) | overlay draws at placement bounds | manual/UAT (no UI/CSS contract tests) | — (live UAT row) | n/a |
| R4 photo object row in strokes list with icon | listing/filter/label model admits photo row | unit | `pnpm --dir app exec vitest run src/components/physic-paint/view/strokeSettingsModel.test.ts` | ✅ extend |
| R5 designate → Auto-color `photo` samples THAT image at its placement; fallback chain | sampler picks designated placement → reference → background | unit | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarellePhotoPick.test.ts` | ✅ extend |
| R6 reference modal collapsible list (select colour reference) | list renders per-key placements; designate/delete actions | manual/UAT | — (live UAT row) | n/a |
| R7 delete placement → re-render without image; rasterized key exposes nothing | record-state delete; purge; script truth | unit | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.delete.test.ts` + `.purge.test.ts` | ✅ extend |
| R8 Raster projects placement into cache and clears object | `rasterOneKeyCore` + `purgeAquarelleFrameScript` remove photo events | unit | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts` | ✅ extend |
| R9 save + reopen keeps placement | AQTL codec + snapshot + Roto script schema round-trip; restore keeps anchors | unit | `pnpm --dir app exec vitest run src/components/physic-paint/performance/` (scriptTimelineCodec tests) + `aquarelleRecordState.restore.test.ts` | ✅ extend |
| R10 stroke over photo keeps photo underneath | Phase-66 pickup parity (no stamp-law change) | probe/UAT | existing `physicsPaintReferenceStamp.test.ts` / live UAT | ✅ |

### Sampling Rate
- **Per task commit:** package vitest run for touched package files + app vitest run for touched app files
- **Per wave merge:** full `vitest run` in both packages
- **Phase gate:** full suite green before UAT; live UAT rows 1-8 from CONTEXT

### Wave 0 Gaps
- [ ] `packages/efx-watercolor/src/payload/photoEvent.test.ts` — guard/order/factory (covers R1)
- [ ] `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` — photo excluded from strokes, ticks unchanged, missing source skip (covers R2)
- [ ] `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts` — bake composite reuses stamp law (covers R2/R10)
- [ ] `app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts` — binary + JSON round-trip, unknown tag refused, old versions read (covers R9)
- [ ] `app/src/components/physic-paint/view/aquarellePhotoPick.test.ts` — extend with designated-placement branch + fallback (covers R5)
- [ ] `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts` — prune/merge keeps placement (covers R9)

## Security Domain

`security_enforcement` is not disabled (absent in `config.json`); this phase is in-repo script data, no auth/session/network surface. Applicable ASVS category: **V5 Input Validation** — the payload codec (`codec.ts` `parse`, total/fail-closed, `schemaVersion` refusal at 243) and the AQTL decoder (`scriptTimelineCodec.ts` — validates magic/version/lengths before allocating, fail-closed, 1294-1374) are the untrusted-input doors. The new photo shape guard must reject non-finite numbers, negative/oversized dimensions, empty `sourceRef`, and stroke keys, and the AQTL decoder must refuse unknown tags (currently `fail('invalid-tag', ...)` at 1359) without crashing. No crypto, no credentials, no filesystem paths added.

## Sources

### Primary (HIGH confidence — read this session)
- `packages/efx-watercolor/src/payload/dryEvent.ts:20-88` — union, guard, ordering, factory
- `packages/efx-watercolor/src/payload/codec.ts:1-110, 205-290` — schemaVersion 1 law, dry shape, serialize/parse
- `packages/efx-watercolor/src/adapter/engineAdapter.ts:145-157, 670-709` — acceptEvent / applyStroke dry seam
- `packages/efx-watercolor/src/bake/aquarelleBake.ts:160-260, 545-575, 730-790, 895-950, 985-1075, 1160-1270` — options (`poseFrame` 189), dry branches, capture/encode
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts:1-140, 280-290, 905-960, 1280-1440` — AQTL v7, tags, version law, JSON validation
- `app/src/components/physic-paint/view/aquarelleRecordState.ts:3460-3645` — one timeline, dry branches, unguarded engine reads
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx:2820-2935, 10960-11320, 2270-2430, 8550-8600, 8895-8950` — pick plumbing, raster/paint handlers, publish composite, recovery bakes
- `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts:85-260` — stamp law
- `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts:25-70` — placement + bounds
- `app/src/components/physic-paint/view/aquarellePhotoPick.ts:1-209` — sampler, pixel mapping, placements
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts:1-93` — auto-color signals
- `app/src/efx-paint/document/efxPaintDocument.ts:155-188` — PhotoReferenceTransform / Track
- `app/src/stores/physicPaintStore.ts:761-762, 2345-2380, 4170-4235` — reference source images, verdict, decode
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:2690-2820, 4195-4470, 4500-4620` — encode, bake helper, apply, events merge
- `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts:320-430` — prune/merge/eventMutationId
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts:145-270, 555-665` — persisted dry marker + guards
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts:505-625` — list rows
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts:50-170` — row types/filters/signals
- `app/src/components/physic-paint/view/strokeSettingsModel.ts:310-440, 455-740` — labels/filters/summary/bundle
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx:1-306` — modal structure
- `app/src/components/physic-paint/engine/aquarelleSheetSignature.ts:165-198` — cacheable script + digest
- `.planning/quick/261217-s2u-photo-placement-as-a-script-event/261217-s2u-CONTEXT.md` — locked decisions

### Secondary (MEDIUM confidence)
- `.claude/skills/efx-paint-parity-cache/SKILL.md` (via session context) — parity-cache rules 1-8, capture merge, durable base law
- `.claude/skills/efx-studio-paint/SKILL.md` (via session context) — one dab law, gates

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all in-repo, versions read from package.json; no new dependencies
- Architecture: HIGH — Dry precedent fully enumerated with line numbers; stamp law read verbatim
- Pitfalls: HIGH — each pitfall tied to a specific read line (unguarded engine reads, `!isDry` stroke assumptions, snapshot drop)

**Research date:** 2026-12-17
**Valid until:** 2027-01-16
