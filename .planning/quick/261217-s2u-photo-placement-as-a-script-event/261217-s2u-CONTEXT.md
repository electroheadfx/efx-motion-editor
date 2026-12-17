# Quick Task 261217-s2u: photo placement as a script event — the reference Paint becomes a script object, not just a cache stamp - Context

**Gathered:** 2026-12-17
**Status:** Ready for planning

<domain>
## Task Boundary

photo placement as a script event — the reference Paint becomes a script object, not just a cache stamp

### Problem (live UAT, after Phase 66)

Phase 66's Photo Reference Paint composites the placed image straight into the key's committed raster
(the key payload) and purges the key's aquarelle script (D-08). The stamped photo lives ONLY in that
cache: once the artist paints a stroke and any re-render happens (re-render/Apply, a pressure-size
param change, a stroke modification), the key is rebuilt from the script — which holds only strokes —
and the photo disappears from the canvas.

The artist's design: painting a photo must create a NEW SCRIPT OBJECT alongside the strokes — a photo
placement — holding the photo's definition (source, transform: position, size, rotation) and its
opacity. The photo is part of the script like the strokes: a re-render/bake reproduces it, on canvas
it reads as a wireframe placeholder (a rectangle with a diagonal bar), and rasterization projects it
into the cache and clears it like the strokes.

### Grounded facts (reuse — do not reinvent)

- Reference Paint handler: `PhysicsPaintStudio.tsx:11060` `referencePaintImplRef.current` — placement
  `resolveReferenceDrawPlacement` (~`:111..`), `renderReferenceStampPixels` (`:11172`),
  `composeStampPixels(keyTransmittance, sourcePixels, w, h, opacity)` (`:11180`), payload upsert
  (`:11195`), script purge `purgeAquarelleFrameScript` + sheet reset (`:11233`). The shared stamp law
  lives in `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts` (white-matted
  transmittance, straight-alpha source-over).
- Reference data: `PhotoReferenceTrack` (`app/src/efx-paint/document/efxPaintDocument.ts:179`) —
  `sourceFrameRefs` (library asset ids), transform `{scaleX, scaleY, rotation}`;
  `physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame)`
  (`app/src/stores/physicPaintStore.ts:~2356`) returning a Verdict `{ ref, bytes, clamped }`. ONE
  photo reference slot per document (`sourceFrameRefs` is a sequence, one source frame per timeline
  frame).
- Script payload event union: `AquarellePayloadEvent = StudioStroke<AquarelleStrokePayload> |
  AquarelleDryEvent` (`packages/efx-watercolor/src/...:32`). The Dry event is the precedent for a
  distinguished payload event kind: `{ kind: 'dry', tick, recordedOrder }` (`:20`), one ordering law
  `payloadEventOrderKey` / `comparePayload...` in `packages/efx-watercolor/src/payload/codec.ts`
  (`isDryEventShape`, `serialize`, `parse`; schemaVersion 1, optional additions).
- Script timeline store: `app/src/components/physic-paint/view/aquarelleRecordState.ts` —
  `payloadTimeline`, `emitAquarelleDry`, eventsForFrame (`:3531`),
  `hasAquarelleScriptForFrame` / `hasAquarellePaintScriptForFrame` (`:3616`). App-side timeline codec:
  `app/src/components/physic-paint/performance/...` (codec file).
- Bake: `bakeAquarelleEventsToFrame`
  (`app/src/components/physic-paint/roto/...controller.ts:4260`) — walks the event list in
  `packages/efx-watercolor/src/bake/aquarelleBake.ts:556, 744, 1170` (`isAquarelleDryEvent` branches).
- Raster: `rasterOneKeyCore` (`PhysicsPaintStudio.tsx:10966`) — capture → verify retained raster →
  clear engine ledger + reload → purge both scripts.
- Canvas overlay: `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx`.
- Stroke list (the Studio stroke settings dialog):
  `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` rows +
  `strokeSettingsModel.ts` (`filterStrokeListRows`, `StrokeList...`).
- Auto-color (quick 261217-lze): `view/aquarelleAutoColor.ts` — `aquarelleAutoColorEnabled` /
  `aquarelleAutoColorGridPx` / `aquarelleAutoColorSource` (`'canvas' | 'photo'`,
  `paintPreferences.ts:64`); `view/aquarellePhotoPick.ts` — `createPhotoPickSampler` (`:164`: the
  single Photo Reference first, the visible Background as fallback), `photoPixelHex` (`:81`).
- Photo Reference modal: `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx`.

### Requirements

- A new script event kind — **photo placement** (same shape family as Dry: a distinguished payload
  event in the one timeline union, ordered by the one ordering law, ties broken by recordedOrder).
  Ties the source ref (`verdict.ref`), the placement `PhotoReferenceTransform`, the opacity, and what
  the bake needs to place the source at key resolution.
- The reference Paint records the placement event; re-render parity: any re-render over a key with a
  photo event reproduces the photo (the bake composites its placement with the Phase-66 stamp law:
  `resolveReferenceDrawPlacement` + `renderReferenceStampPixels` + `composeStampPixels`).
- On canvas the photo placement shows a rectangle with a diagonal bar.
- **The photo object appears in the strokes list** (`PhysicsPaintStrokeSettingsDialog`), as its own
  row with an icon.
- **Designate the reference in the list**: selecting the photo object in the list makes it the colour
  reference for Auto-color in `photo` mode, so THAT image is sampled with its placement, dimensions,
  position and rotation (today `createPhotoPickSampler` reads the single document `photoReference`,
  then the Background).
- **The reference modal gets a collapsible list** to pick the colour reference (the photo object used
  by Auto-color `photo` mode).
- **Delete the reference** from the strokes list or from the reference modal → a re-render runs
  without the image. A rasterized key has no script object, so it exposes nothing to delete.
- A full Raster projects the photo placement into the key cache and clears the script object like
  the strokes (`rasterOneKeyCore`).
- The event round-trips the AQTL payload codec and the timeline codec: save + reopen keeps the
  placement.

### Guardrails

- Load the paint family router `efx-studio-paint`, then `efx-paint-parity-cache` (KEY = CACHE,
  durable base, capture merge) and `efx-preact-reactivity` (signals only, no `useState`).
- No change to the Phase-66 stamp law (placement mapping, straight alpha, white-matted
  transmittance).
- The AQTL payload codec stays total: an unknown event kind is refused/skipped, never crashes.
- No stroke/deposit/brush changes; no UI/CSS contract tests; inactive = native disabled; no standing
  warning lines.
- `vitest run` only — never watch; do not start the dev server.

### Acceptance (live UAT, user side)

1. Paint a photo on a key → the photo is on the key. Re-render / change a brush parameter / modify a
   stroke → the photo stays (it no longer disappears).
2. The photo placement shows in the strokes list with its icon, and on canvas as a wireframe
   rectangle with a diagonal bar.
3. Designate the photo object in the list → Auto-color `photo` mode samples that image at its
   placement (position, dimension, rotation).
4. The reference modal's collapsible list selects the colour reference.
5. Delete the photo object from the list → a re-render runs without the image; a rasterized key
   exposes nothing to delete.
6. Raster (rasterize all) → the photo is projected into the cache and the object disappears, like
   strokes.
7. Save + reopen → the photo placement is kept and renders the same.
8. Painting a stroke over the photo still shows the photo underneath (Phase-66 pickup holds).

</domain>

<decisions>
## Implementation Decisions

### Event model & ordering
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

### Reference designation scope
- **Per key**: the designation is tied to the key / its script. Selecting a photo object in the
  strokes list designates it for that key as the Auto-color `photo` colour reference.
- **Deletion fallback**: when the designated photo object is deleted or missing on that frame, fall
  back to the document's Photo Reference, then the visible Background (today's chain).

### Migration
- **Leave opaque**: no retrofit. Keys stamped in the Phase-66 cache-only era keep their cached
  raster photo; the new event model applies to new paints only.

### Claude's Discretion
- Placeholder drawing law details (overlay rectangle at the placement with a diagonal bar;
  selected/unselected styling) — not discussed.
- Event kind naming and exact payload field names / codec schema shape — not discussed.
- The collapsible list UI in the reference modal — not discussed.
- Any other implementation detail not explicitly decided above.

</decisions>

<specifics>
## Specific Ideas

No specific requirements beyond the decisions and grounded facts above.

</specifics>

<canonical_refs>
## Canonical References

- Phase 66 Photo Reference Paint stamp law: `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts`
- Quick 261217-lze auto-color: `view/aquarelleAutoColor.ts`, `view/aquarellePhotoPick.ts`
- AQTL payload codec: `packages/efx-watercolor/src/payload/codec.ts`
- Bake: `packages/efx-watercolor/src/bake/aquarelleBake.ts`

</canonical_refs>
