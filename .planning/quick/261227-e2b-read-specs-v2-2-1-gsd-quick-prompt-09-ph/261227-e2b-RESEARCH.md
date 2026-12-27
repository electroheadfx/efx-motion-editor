# Quick 261227-e2b: Blend over a projected photo — Research

**Researched:** 2026-12-27
**Domain:** EFX watercolor WebGL2 engine — underlay base pickup (261217-h8y), photo display-only gate (261220-f3y), pigment-free Blend (Quick 08, 261226-qeu), bake replay, medium-engine probe
**Confidence:** HIGH — every anchor below was opened and quoted verbatim in-tree this session (`dev` HEAD `60db5e274`); spec anchors (verified against `aa0df5faa`) still hold.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Live gate seam
- Per-dab engine flag (user choice, recommended): decouple convert from select — the underlay base is still converted on a photo frame (`convertUnderlay` runs; `underlayBase` stays available), while `basePickupActive()` becomes `underlayBase exists AND (underlayPickup OR active dab is the pigment-free Blend, dabBlend)`.
- Pigment dabs on a photo frame select exactly today's non-base path — 261220-f3y stays byte-identical for pigment-bearing brushes.
- A Blend dab selects the base carrier/gather programs (the photo placement is the Blend's pickup canvas).

#### Bake base supply
- App-supplied raster callback (user choice, recommended): the app produces the placement's base raster through the existing placement pipeline (grade / blend / opacity applied — the photo as it sits under the sheet) and hands it to the bake through a new optional bake option.
- The bake binds the raster through the engine's underlay base conversion at the placement's script position (event index), before replaying the events that follow it.

#### Bake scoping & ordering
- Blend-scoped, cumulative, ordered (user choice, recommended): the photo base binds at the placement's event index; only Blend dabs select it (pigment dabs never — parity with live 261220-f3y); a Blend recorded before the placement picks nothing; multiple active placements composite cumulatively into the bound base (what the live underlay carries).

### Claude's Discretion
- Exact seam names/signatures (new optional bake option, engine flag), the under-sheet raster's exact pixel composition, and the probe row layout — the plan settles them against the live anchors.

### Deferred Ideas (OUT OF SCOPE)
- No Blend redefinition (Quick 08's law is the Blend); no photo-tips change (Quick 11); no photo pickup for pigment-bearing brushes (261220-f3y holds); no new payload field / event kind / codec change.
</user_constraints>

## Summary

The live path is one boolean: `AquarelleCanvasLayer.syncUnderlay` computes `basePickup = !(events?.some(isAquarellePhotoEvent) ?? false)` and calls `engine.setUnderlay(image, basePickup)`; the engine's `convertUnderlay()` today *refuses to convert* when `underlayPickup === false` and `basePickupActive()` returns `underlayTex != null && underlayBase != null`. Quick 09 decouples conversion from selection: `convertUnderlay()` always converts (when `underlayTex` exists), and `basePickupActive()` becomes `underlayTex != null && underlayBase != null && (underlayPickup !== false || dabBlend === true)`. `dabBlend` already exists (per-dab, `stamp()` line 5117) and is read by carrier/gather/snapshot — all six `basePickupActive()` call sites are inside the dab chain, so a stroke-scoped selector is a one-expression change plus the conversion gate.

Two non-obvious blockers surfaced that the spec does not name explicitly:

1. **The Blend woken-sheet guard** (`Engine.ts:5128`) breaks the Blend dab on a photo frame whose live sheet is blank (`hasPaint === false`, `wetPeak === 0` — the KEY = CACHE start: blank sheet + bound underlay). Without widening this guard (or an equivalent photo-base clause) the Blend over the photo deposits nothing in the primary live path. `blender.test.ts:78-79` literal-pins this guard line.
2. **The bake does not replay photo placements in script order per stroke** for the progressive path: `photosByFrame` (aquarelleBake.ts:880-911) attaches pending photos to the *next stroke's startFrame*, so photos in one frame bucket can trail an earlier same-window stroke. Binding at window start would let a Blend recorded before the placement pick the photo up. Binding must occur inside `walkWindow` (events ordered `beginTick`/recordedOrder) or via a per-stroke `drysBeforeStroke`-style map — the legacy path (1338-1444) already iterates events in exact order, so it has the placement's event index for free.

**Primary recommendation:** Engine-side: change `convertUnderlay` to always convert; rewrite `basePickupActive()` to the stroke-scoped selector and widen the Blend woken-sheet guard for the photo-base case; add an adapter extension seam `setUnderlay(source, basePickup)` (cast pattern, exactly like `depositDecalRelief`); add one optional `AquarelleBakeOptions` callback that returns the placement base raster for the cumulative active placements, invoked at the placement's script position in both bake paths (legacy inline; progressive inside `walkWindow`); app passes a `createAquarellePhotoBaseRaster`-style producer built from the existing `resolvePlacements` + `composeStampBytes` pipeline; new probe scenario + baseline; rewrite the f3y pins to the stroke-scoped law and update the layer-contract test comment block (the layer literals themselves stay valid).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Per-frame photo gate (live) | App layer (`AquarelleCanvasLayer.syncUnderlay`) | Engine flag (`underlayPickup`) | Layer resolves frame → events → `basePickup`; engine only stores it |
| Underlay conversion + selector | Engine (`WatercolorEngine`) | — | One selector `basePickupActive()` gates carrier / gather / snapshot / `uBaseA-uBaseB` binds |
| Blend deposit path | Engine (`stamp` / `carrierPass` / `bindGather` / `bristleInk`) | — | Already shipped (Quick 08): `dabBlend`, `ZERO_PIGMENT`, convex lerp, `uBlend` |
| Placement base raster production | App compositor (`physicsPaintPhotoPlacementBake.ts`) | — | Grade / blend / opacity / occlusion pipeline is app-side |
| Bake binding + ordering | Bake (`aquarelleBake.ts`) | Adapter seam (`engineAdapter.ts`) | Bake owns event order/timeline; adapter forwards to `engine.setUnderlay` |
| Evidence | Probe `probe/medium-engine` | `baselines/photo-blend.json` | Scenario + colour-position + live-vs-bake digest + neutral identity |

## Standard Stack

No new packages. Existing stack only: TypeScript, WebGL2 engine (`packages/efx-watercolor`), vitest (`vitest run`, never watch — CLAUDE.md), medium-engine probe harness (headless Chrome).

## Architecture Patterns

### Data flow (today → Quick 09 additions marked ★)

```
LIVE (Studio)                                          BAKE (replay)
AquarelleCanvasLayer.syncUnderlay (1097-1150)          createAquarelleBake(adapter, options)
  events = getSeedEventsRef.current?.(frame)             ★ option: photo base raster callback
  basePickup = !(events?.some(isAquarellePhotoEvent))    ★ adapter seam: setUnderlay(raster, false)
  engine.setUnderlay(image, basePickup)  L1142                   │
        │ SKIP if (!url || !visible) → setUnderlay(null)         ▼
        ▼                                                bake walks events in script order
WatercolorEngine.setUnderlay(source, basePickup)          ★ at the placement's position:
  stores underlayTex + underlayPickup; calls               callback(active placements) → raster
  convertUnderlay()  (★ now converts ALWAYS)               seam.setUnderlay(raster, false)
        │                                                         │
        ▼                                                         ▼
basePickupActive() = underlayTex != null && underlayBase != null
                   && (underlayPickup !== false || dabBlend === true)
        │                               │
        ▼                               ▼
Blend dab (dabBlend true)         pigment dab (dabBlend false)
 base carrier/gather/snapshot      neutral programs (f3y byte-identical)
 reads c_sheet + c_base*(1-cs) → convex lerp → bristleDepositFS
```

### Pattern 1: Stroke-scoped engine selector (live + bake share it)

What exists today (verbatim, `Engine.ts:2569-2571`, `2580-2585`, `951`):

```ts
private basePickupActive(): boolean {
  return this.underlayTex != null && this.underlayBase != null;
}
```
```ts
private convertUnderlay(): void {
  if (this.underlayTex === null) return;
  if (this.underlayPickup === false) {
    this.releaseUnderlayBase();
    return;
  }
```
```ts
private underlayPickup = true;
```

`[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:2569-2571, 2580-2585, 951]`

Proposed shape (prototype-safe: `undefined` field → `!== false` is `true`, matching the existing h8y harness; `dabBlend === true` is strict so `undefined` → `false`):

```ts
private basePickupActive(): boolean {
  return (
    this.underlayTex != null &&
    this.underlayBase != null &&
    (this.underlayPickup !== false || this.dabBlend === true)
  );
}
// convertUnderlay(): drop the `underlayPickup === false` early-return entirely
// (conversion is now decoupled from selection; null guard + allocation stay).
```

`dabBlend` snapshot (`Engine.ts:5115-5117`): `this.dabBlend = s.tool === 'blender';` — set before the `case 'blender':` switch and read by every base-program decision: carrier select 6008, `uBaseA/uBaseB` 6108-6111, surface gather 6222, neutral gather 6253, `bindGather` `uBaseB` 6503, snapshot select 6718-6720 and binds 6730-6733, snapshot gate 6638. **All six `basePickupActive()` call sites are inside `stamp()`** (carrier → gather → snapshot), so the per-dab flag is always fresh for them.

`[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:5117, 6008, 6108-6111, 6222, 6253, 6503, 6718-6720, 6730-6733]`

### Pattern 2: The live layer gate needs NO expression change

`AquarelleCanvasLayer.tsx:1132-1133` and `1142` (verbatim):

```ts
const events = getSeedEventsRef.current?.(frame) ?? null;
const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);
```
```ts
engine.setUnderlay(opaque ? image : null, basePickup);
```

`[VERIFIED: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:1132-1133, 1142]`

Under the new engine semantics `basePickup = false` on a photo frame now means **"convert but select only for Blend dabs"**. The layer's pinned strings in `aquarelleLayerContract.test.ts` (690-736) stay green verbatim; only the test's f3y comment block should be rewritten to the stroke-scoped law. The `!url || !visible` branch (`1121-1126`) still tears the underlay down (`engine.setUnderlay(null)`), and the seeded path (`aquarelleSheetSeeded.value` → `url = null`, 1102-1104) is untouched.

### Pattern 3: Adapter extension seam (bake → engine)

`createAquarelleEngineAdapter` returns an object (engineAdapter.ts:661+) with **no** `setUnderlay` seam today. The established extension-seam idiom (host `EngineAdapter` interface stays unchanged; cast detection in the bake, optional call):

```ts
// engineAdapter.ts:719-731 — the template to copy
depositDecalRelief(raster, width, height, depth, opacity): void {
  if (disposed || !engine) return
  engine.depositDecalRelief(raster, width, height, depth, opacity)
}
```

`[VERIFIED: packages/efx-watercolor/src/adapter/engineAdapter.ts:719-731]`

New seam (name is Claude's Discretion — suggested `setUnderlay`):

```ts
setUnderlay(source: HTMLCanvasElement | ImageBitmap | null, basePickup = true): void {
  if (disposed) return
  engine?.setUnderlay(source as HTMLCanvasElement | null, basePickup)
}
```

Note the engine signature itself: `setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void` (`Engine.ts:2605`) — the app raster producer returns a canvas (`document.createElement('canvas')`), so no signature widening is needed. The adapter already imports `isAquarellePhotoEvent` and returns early on photo events in `applyStroke` (`engineAdapter.ts:787`: `if (isAquarellePhotoEvent(stroke)) return;`) — leave that; binding lives at a separate seam.

### Pattern 4: Bake option + binding point (both paths)

`AquarelleBakeOptions` (aquarelleBake.ts:172-309) has `compositePhotoPlacements` (219-227) and `depositPhotoRelief` (243-246) but **no base-raster option**. Add one optional callback, e.g.:

```ts
/** Quick 09: supplies the placement base raster for the cumulative active placements
 *  (photo as it sits under the sheet: grade/blend/opacity applied) at a script position. */
photoBaseRaster?: (
  placements: readonly AquarellePhotoEvent[],
  // optional: eventIndex/frameIndex for diagnostics
) => CanvasImageSource | null | Promise<CanvasImageSource | null>
```

Binding points, per path:

- **Legacy** (no `frameCount`; `aquarelleBake.ts:1338-1444`): the loop iterates events in exact recorded order. At `isAquarellePhotoEvent(event)` (1342-1347) after `activePhotos.push(event)` → `const raster = await options.photoBaseRaster?.(activePhotos.slice())` → `seams.setUnderlay?.(raster ?? null, false)`. Because the event `eventIndex` is the placement's exact script position, a Blend recorded before it is already dispatched earlier — ordering is exact. Must run inside the same adapter chain (`scheduleAdapter`) so the bind lands before the following stroke's `applyStroke`.
- **Progressive / timed** (`bakeProgressive`, 608-1261): event loop today only feeds `strokes` (653-657). `photosByFrame` (880-911) attaches pending photos to the **next stroke's `startFrameOf`** (`frame = startFrameOf.get(stroke)`, 889) — this is *frame granularity*, not script order. Correct approach: build a per-stroke placement map mirroring `drysBeforeStroke` (842-855: `drysBeforeStroke.set(stroke, pendingDrys)`) — e.g. `photosBeforeStroke: Map<stroke, AquarellePhotoEvent[]>`, and inside `walkWindow` (1012-1087) at the first feed of a stroke (`fed === 0`, right beside the `drysBeforeStroke` loop at 1048-1052) bind the cumulative placements (all placements recorded before this stroke) before `feedSliced`. Trailing placements (no following stroke) only matter for produce-time compositing, never for a Blend (no stroke follows). The non-timed fallback path (`else` branch, 1072-1086) iterates `window.frameStrokes` in order — bind before each entry's `feedSliced` there. **Never bind at window start** — a Blend earlier in the same window would see the photo.
- **ON (`paintSeedVariation`)** (1150-1167): `seams.resetSheet!()` then a fresh replay 0..lastWindow; `walkWindow` is shared → per-stroke binding repeats automatically. **But** `resetSheet()` does not touch `underlayTex`/`underlayBase` (`Engine.ts:940-942`: "NOT a docTargets() entry: clear()/resetSheet() wipe docTargets, and the pair must survive them"), so a replay would inherit the previous replay's last-bound photo → the ON path must clear the underlay at replay start (`seams.setUnderlay?.(null)` before the walk when `frameIndex > 0`/each replay) so an early Blend doesn't pick up a photo that appears later.
- **Cumulative**: pass the *cumulative* active placements (`[...previous, ...newlyAdded]` — the same shape as `activePhotosByFrame[frameIndex]`) to the callback so the app produces one raster for all active placements (what the live underlay carries). Re-invoke on every new placement.

### Pattern 5: App raster producer (reuse the placement pipeline)

`physicsPaintPhotoPlacementBake.ts` already has every piece (all app-side):

- `resolvePlacements(placements, width, resolveImage)` (422-458) — zoom = `width / placement.projectWidth`, colour grade fields.
- `composeStampBytes(resolved, width, height)` (493-552) → `{ stampT, presence, occlusion }` (`stampT` = white-matted transmittance of ALL placements with normal compose).
- `composeSingleStamp(entry, width, height)` (559-618) for non-normal modes.
- `combinePhotoUnderSheetPixels(sheetT, stampT, ...)` (208) / `combinePhotoByCoveragePixels` (319).
- `createAquarellePhotoCompositor(deps)` (670-747): doc says "composes the stamps over a white-matted transmittance starting point, then combines the sheet over the photo".

`[VERIFIED: app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts:389-410, 422-458, 670-672, 692-709]`

Recommended producer (new export beside the compositor, e.g. `createAquarellePhotoBaseRaster`): for the cumulative placements → `resolvePlacements` → `attachOcclusionImages` (if needed) → all-normal: `composeStampBytes` → `combinePhotoUnderSheetPixels(whiteSheetT, stampT, width, height, 'normal', presence, null, occlusion)`; non-normal: sequential `composeSingleStamp` + `combinePhotoUnderSheetPixels(currentT, stampT, ..., entry.blendMode)` from `currentT = whiteSheetT`. `whiteSheetT` = all-255 transmittance (blank sheet = white). Return the canvas. Failure → `null` (fail-soft like the compositor's `catch { return frame }`). Recommended since "the photo as it sits under the sheet" is exactly the compositor's stamp compose over a white sheet; the sheet's own paint is replayed by the bake, so the base raster must be photo-only.

Both app bake call sites (`physicsPaintRotoPlayScriptController.ts:2719-2746` `bakeAquarelleScript`; `4357-4384` `bakeAquarelleEventsToFrame`) already own the `resolveImage` closure (`physicPaintStore.getReferenceSourceBytes` + `getDecodedImage`) and the `createDecalOcclusionImageLoader(imageStore.decalSets.value)` — wire the new option beside `compositePhotoPlacements` at both sites with the same resolver deps.

### Anti-Patterns to Avoid

- **Binding the photo base at frame/window start** in `bakeProgressive` — a Blend recorded before the placement in the same window would pick the photo up (violates acceptance row 5 / spec law 3).
- **Releasing `underlayBase` when `underlayPickup === false`** — that is the current `convertUnderlay` gate line; keeping it makes the photo base unavailable to Blend dabs.
- **Touching the layer gate expression** (`basePickup = !(events?.some(isAquarellePhotoEvent) ?? false)`) — unchanged, keeps `aquarelleLayerContract.test.ts:690-736` literals green.
- **Adding a second selector** for base pickup — h8y pin: "basePickupActive() stays the ONE selector" (`underlayPickup.test.ts:749`).
- **A new payload field / event kind / codec change** — forbidden by spec non-goals.
- **Rebinding the underlay to a photo-only base on non-photo frames** — plain frames keep `underlayPickup = true` and today's h8y law byte-identically.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Base selection for Blend dabs | New shader/uniform path | Existing `basePickupActive()` selector + `bristleCarrierBaseFS` / 30 base gather permutations / `bristleCanvasBaseFS` | Shipped h8y conversion already implements `c_eff = c_sheet + c_base*(1-cs)`, union cover, always-wet base |
| Blend deposit | Any new blend math | Quick 08: `dabBlend`, `blendWeight`/`blendSpread` (`blendLaw.ts`), `ZERO_PIGMENT` (Engine.ts:416), `uBlend`, convex lerp through `bristleInk`→`bristleDepositFS` | Spec law 2: no new law |
| Placement raster | Re-deriving grade/transform/occlusion | `resolvePlacements` / `composeStampBytes` / `combinePhotoUnderSheetPixels` (`physicsPaintPhotoPlacementBake.ts`) | The live placement pipeline, one source |
| Bake→engine underlay channel | New host `EngineAdapter` interface member | Cast extension seam (pattern at `engineAdapter.ts:719-744`, `aquarelleBake.ts:621-627`) | Host interface stays unchanged; h8y/shipped seams all ride this |
| Probe photo texture | New image asset plumbing | `probe/photo-underlay/probe.ts` pattern (`PHOTO_DATA_URL` from `./photoData.ts`, `engine.setUnderlay(canvas, basePickup)`) | Proven in the f3y scratch probe |
| Writing text to the engine in tests | Real WebGL | `Object.create(WatercolorEngine.prototype)` harness (`underlayPickup.test.ts:668-713` `convertHarness`) | Prototype-safe fields; no WebGL2 needed |

## Common Pitfalls

### Pitfall 1: the Blend's woken-sheet guard blocks the Blend on a fresh photo frame — REQUIRED change

**What goes wrong:** `Engine.ts:5127-5128` (verbatim):

```ts
// 261226-qeu: a Blend dab only runs for a surface-bristle response with
// blendStrength > 0 on a woken sheet (hasPaint || wetPeak > 0).
if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0))) break;
```

`[VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:5127-5128]`

`hasPaint` is `this.everPainted !== null` (`Engine.ts:2534-2536`), `everPainted` is set only by deposits/restore — on a fresh photo key (KEY = CACHE: blank sheet + cached underlay bound, `AquarelleCanvasLayer.tsx:1151-1152` comment) `hasPaint === false` and `wetPeak === 0`, so the Blend dab `break`s before `bristleSnapshot` / carrier / gather — nothing is picked up even with `basePickupActive()` true.

**How to avoid:** widen the guard with a photo-base clause (inside the guard `blend === true` ⇒ `dabBlend === true`, so the clause is just "a photo base is bound": `this.underlayTex != null && this.underlayPickup === false`, or a named helper like `photoBaseBound()`). Keeping it tied to `underlayPickup === false` leaves plain frames (underlayPickup true) byte-identical and the `blankInert` probe row (no underlay at all) untouched.

**Warning signs:** `blender.test.ts:78-79` pins the exact guard literal (`BLEND_GUARD`); that pin must be rewritten with the guard. Reviewing the probe: `blankInert` (probe.ts:16531-16578) runs with NO underlay — still passes.

### Pitfall 2: `underlayPickup === false` today means "never convert" — decouple convert from select

`convertUnderlay` early-returns + releases when `underlayPickup === false` (lines 2582-2585 above). The f3y harness cases (`underlayPickup.test.ts:753-783`) pin that behaviour: `convertHarness({ underlayPickup: false, withBase: true })` expects `calls === ['dispose']` and `basePickupActive() === false`. Under Quick 09 those outcomes invert: conversion always runs (`['target','program','bind','disable','uniform1i','draw']`) and `basePickupActive()` is `false` for a pigment dab, `true` for a `dabBlend` dab. Rewrite the f3y describe to the stroke-scoped law and keep the h8y harness cases (`underlayPickup: true` and undefined → unchanged). Also pinned and to be rewritten: `'return this.underlayTex != null && this.underlayBase != null;'` (`underlayPickup.test.ts:750`, and again at 241-244 h8y prototype-safety block) and `'if (this.underlayPickup === false) {'` (741). The h8y counts (constructor programs 23, `allocateTargets` 21 — `underlayPickup.test.ts:224, 235`) must stay unchanged: no new program, no new target (the pair stays lazily allocated in `convertUnderlay`).

### Pitfall 3: pinned literals in the Quick 08 test block the code you will edit

`blender.test.ts` literal pins touching Quick 09 edits:
- `78-79` `BLEND_GUARD` — the woken-sheet guard line (Pitfall 1).
- `246-253` `private dabBlend = false;` + `this.dabBlend = s.tool === 'blender';` after `dabTiltY` — unchanged (keep order).
- `304-309` `if (this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0) this.bristleSnapshot(rect);` — unchanged.
- `320-351` carrier / gather `uBlend`, `ZERO_PIGMENT`, `uBlendIgnoreMask` — unchanged.
Do not reorder `stamp()`'s head or the `case 'blender': case 'brush': {` adjacency (pins at 234-244).

### Pitfall 4: bake grouping attaches photos to the NEXT stroke's startFrame — not script order

`photosByFrame` (aquarelleBake.ts:880-911) collects `pendingPhotos` and stores them under `startFrameOf.get(stroke)` of the next stroke → frame granularity. In a timed window, multiple strokes can share a frame; the feed loop in `walkWindow` (1028-1058) iterates `timed` in beginTick order. Therefore:
- bind the base **per stroke** at its first feed (`fed === 0`) using a `photosBeforeStroke` map (mirror `drysBeforeStroke`, 842-855) so the bind happens before `feedSliced` of the stroke that follows the placement and after the fully-fed strokes that precede it;
- the fallback (no recorded timing) branch iterates `window.frameStrokes` in order (1076-1081) — bind before each entry;
- the legacy path (1338-1444) already walks events in order — bind inside `scheduleAdapter` at `isAquarellePhotoEvent(event)` (1342-1347).
- `activePhotosByFrame` (903-911) remains the source for produce-time compositing — do not conflate the two.

### Pitfall 5: `paintSeedVariation` replays and `resetSheet` keep the underlay pair

`resetSheet()` and `clear()` do not touch `underlayTex`/`underlayBase` (`Engine.ts:940-942`: "NOT a docTargets() entry: clear()/resetSheet() wipe docTargets, and the pair must survive them"). ON replays (1150-1167) re-walk `walkWindow` from scratch — without clearing the underlay at replay start, a Blend in an early window would pick up the photo bound during the previous replay's late window. Clear (`seams.setUnderlay?.(null)`) at each replay start before the 0..lastWindow loop; also clear at the end of a bake if the same adapter is reused (not the case today — one bake per adapter — but cheap). `resizeDocument` already calls `releaseUnderlayBase()` before `dw/dh` change (2164) and re-converts — no change needed. `destroy` (4052-4053) and the `setUnderlay(null)` branch (2607-2613) release as today.

### Pitfall 6: live base = committed key cache (photo + committed paint); bake base = placement raster only

Live on a photo frame: `underlayUrl` = the committed key cache (`aquarelleCachedBaseUrl` → `underlayUrl`), which includes the photo *and* committed paint; this session's new strokes live in the sheet. The base gather reads `c_eff = c_sheet + c_base * (1 − cs)` (`shaders.ts:4538-4544`). Bake: the replayed strokes deposit on the sheet; the bound base is the placement raster (photo only). The `(1 − cs)` weighting uses the sheet cover `cs` — in bake that includes the *replayed committed* strokes, in live only the new strokes. The blend pickups can therefore differ slightly where committed paint overlaps the photo. This is the exact thing the **live-vs-bake digest** probe row must measure; if it diverges, the plan may need the app to supply the committed cache variant or accept a tolerance. Do not silently pass a tolerance — record the measured delta.

`[VERIFIED: packages/efx-watercolor/src/playground/shaders.ts:4538-4544]` (canvas law quote above) and `Engine.ts:6106-6111` (`uBaseA/uBaseB` binding).

### Pitfall 7: the sheet-seeded path binds NO underlay

`AquarelleCanvasLayer.tsx:1102-1104`: `const seeded = aquarelleSheetSeeded.value; const url = seeded ? null : underlayUrlRef.current;` → when the sheet is a restored capture (`aquarelleSheetSeeded` true), `syncUnderlay` takes the `!url || !visible` branch → `engine.setUnderlay(null)`. That path has the committed base in the sheet's own ink/cover (restored capture) → `hasPaint` true → the Blend picks up the sheet ink via the neutral path (no base needed, no f3y change). Quick 09 adds nothing here; do not try to bind the underlay when seeded (the comment at 1098-1101 warns it would multiply the base under its own copy).

### Pitfall 8: `blendIgnoreMask` OFF (blank-paper gate) reads SHEET cover only

The three blend gather consumers carry the gate `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));` (`shaders.ts:2259, 2412, 3010`). The base snapshot keeps `oB.a` as the SHEET cover: "oB.a stays the SHEET cover (the gather derives the union from it plus uBaseB.a)" (`shaders.ts:4650-4652`). With the default ON (`blendIgnoreMask` 1 — 261227-ctf), the gate is skipped and the photo-base Blend deposits from the base pickup. With Ignore paint mask OFF, a blank sheet's `snapB.a` is 0 → the Blend is masked out even over a photo unless the gate is rewritten (base union form exists: `baseUnionGate`, 4667-4672, used on the `smear *=` solid gate, not the blank-paper gate). See Open Questions — scope call.

### Pitfall 9: non-normal placement `blendMode` and the under-sheet raster

`createAquarellePhotoCompositor` is all-normal fast path (`composeStampBytes`) or sequential `combinePhotoUnderSheetPixels(currentT, stampT, ..., entry.blendMode)` from the sheet (704-739). For the base raster the sheet is not known during replay — recommend composing over a white/blank sheet (`whiteSheetT`) for all modes; the resulting base is "the photo as it sits under a blank sheet". State this in the plan; the probe should use a normal placement.

### Pitfall 10: `dabBlend` is never reset outside a dab

`this.dabBlend` is assigned at the top of every `stamp()` (5117) and not cleared at stroke end. All `basePickupActive()` reads are inside the dab chain (after 5117) so the stale value is harmless today — but any future/other read (e.g. a redraw path) would see the last dab's flag. Keep the selector reads inside the dab chain; optionally clear `this.dabBlend = false` at the stroke-end/`scriptEnd` seam if one exists, but do not depend on it. Do not make `basePickupActive()` cheap to call from non-dab code assuming freshness.

### Pitfall 11: prototype harnesses, layers, and probe closed lists

- `basePickupActive()` must stay nullish-strict (`!= null`) for prototype-created harnesses; the new `dabBlend === true` needs strict `===` (undefined → false) while `underlayPickup !== false` keeps undefined → true (h8y harness cases at `underlayPickup.test.ts:769-783`).
- `probe/medium-engine` closed lists to extend for a new scenario (e.g. `photoBlend`): `probe.ts` scenario-name guard (`17814`), `run.mjs` guard (`484`) + usage (`410`) + `scenarioRaw === 'blender'` size default (`605`), `harness.test.ts` scenario union pins (`3937`, `4139-4180`) and the blender registration describe (`4385+`). The medium-engine probe has **no** underlay/photo machinery today (`grep setUnderlay probe/medium-engine` → none) — copy the `probe/photo-underlay/probe.ts` pattern (`PHOTO_DATA_URL`, `engine.setUnderlay(canvas, basePickup)`).
- Engine probe scene pattern: `freshSheet()` → `paint(entry)` via `adapter.applyStroke(makeStroke(entry)); settleAll();`; `blenderEntry`/`blenderStrokeParams` already exist (probe.ts:10118-10165). Underlay bind is engine-side (`setUnderlay` is not an adapter seam on the live path either — the probe can patch or call engine directly as `photo-underlay` does).

## Code Examples

### Verbatim: the engine gate + selector to rewrite (`Engine.ts:2569-2571`)

```ts
private basePickupActive(): boolean {
  return this.underlayTex != null && this.underlayBase != null;
}
```

### Verbatim: `setUnderlay` (`Engine.ts:2605-2629`, key lines)

```ts
setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void {
  ...
  this.underlayTex = tex;
  this.underlayPickup = basePickup;
  this.convertUnderlay();
  this.redraw();
}
```

### Verbatim: bake seams cast (`aquarelleBake.ts:621-627`)

```ts
const seams = adapter as EngineAdapter<AquarelleStrokePayload> & {
  isAwake?: () => boolean
  fix?: () => void
  skipTicks?: (fromTick: number, toTick: number) => void
  setPaintSeedFrame?: (frame: number | null) => void
  resetSheet?: () => void
}
```

### Verbatim: the timed feed loop head where photos must bind (`aquarelleBake.ts:1048-1054`)

```ts
if (fed === 0) {
  for (const dry of drysBeforeStroke.get(entry.stroke) ?? []) {
    adapter.applyStroke(dry as unknown as StudioStroke<AquarelleStrokePayload>)
  }
}
// The adapter ticks once per fed sample.
await feedSliced([{ stroke: entry.stroke, pointCount }])
```

### Verbatim: the legacy path's photo branch (`aquarelleBake.ts:1342-1347`)

```ts
if (isAquarellePhotoEvent(event)) {
  // quick 261217-s2u (D-01): a photo placement is not a stroke turn —
  // it accumulates and joins the next stroke's produce hook.
  activePhotos.push(event)
  continue
}
```

### Verbatim: the app compositor entry (`physicsPaintPhotoPlacementBake.ts:670-672`)

```ts
export function createAquarellePhotoCompositor(
  deps: AquarellePhotoCompositorDeps,
): PhotoPlacementCompositor {
```

### Verbatim: the layer-contract f3y pins that stay green (`aquarelleLayerContract.test.ts:722-724`)

```ts
expectSync('const events = getSeedEventsRef.current?.(frame) ?? null;');
expectSync('const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);');
expectSync('engine.setUnderlay(opaque ? image : null, basePickup);');
```

## Validation Architecture

`nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (`vitest run` — never watch, CLAUDE.md) |
| Config | existing package configs (`packages/efx-watercolor`, `app`) |
| Quick run | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/underlayPickup.test.ts src/playground/blender.test.ts` |
| Full suite | `pnpm --dir packages/efx-watercolor exec vitest run` and `pnpm --dir app exec vitest run`; `pnpm --dir app exec tsc --noEmit` |

### Phase Requirements → Test Map
| Requirement (spec) | Behaviour | Test type | Automated command | File Exists? |
|---|---|---|---|---|
| Law 1 — stroke-scoped live gate | Blend dab on `underlayPickup=false` → `basePickupActive() true`; pigment dab → false | unit (source pin + prototype harness) | `... underlayPickup.test.ts` | ✅ rewrite f3y describe (715-784) |
| Law 1 — f3y pigment unchanged | `underlayPickup=false` + `dabBlend` false → neutral programs | prototype harness | same | ✅ |
| Law 1 — layer gate unchanged | layer literals stay, comment block restated | source pin | `... aquarelleLayerContract.test.ts` | ✅ (comment only) |
| Law 2 — Blend guard unblocked on photo base; blank-inert stays | `BLEND_GUARD` pin rewritten; blankInert probe green | source pin + probe | `... blender.test.ts` + probe | ✅ |
| Law 3 — bake binds photo base at placement's position; Blend before placement picks nothing; live-vs-bake digest | unit pins on bake option seam + probe digest | unit + probe | new `*.test.ts` in `packages/efx-watercolor/src/bake`; probe | ❌ Wave 0 |
| Law 5 — probe photo scene + neutral identity | new scenario baseline + existing baselines byte-identical | probe harness | `node probe/medium-engine/run.mjs --gate blender?` (headless Chrome) | ❌ Wave 0 |

### Wave 0 Gaps
- Bake photo-base binding unit test (new file or extend existing bake test) — covers law 3 ordering + cumulative + ON replay reset.
- Probe scenario registration (probe.ts / run.mjs / harness.test.ts closed lists) + `baselines/<scenario>.json`.
- Adapter `setUnderlay` seam test (extension seam forwarding + disposed guard).
- No framework install needed.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | On a fresh photo key the live path is blank sheet + bound underlay (`hasPaint === false`) so the Blend guard widening is required for acceptance row 1 | Pitfall 1 | If a restored/seeded sheet always has paint in the UAT scenario, the guard change could look optional — but without it the probe/blank-sheet live case fails |
| A2 | All `basePickupActive()` reads happen inside `stamp()` after `dabBlend` is set (verified by grep of the call sites; the six sites are within carrierPass/gatherProgram/bindGather/bristleSnapshot) | Pattern 1 | A non-dab path reading `basePickupActive()` would see a stale `dabBlend` |
| A3 | The live underlay URL always includes the photo (committed key cache) — from the 261220-f3y layer comment ("baked INTO the committed frame") | Pitfall 6 | If the underlay can be paint-only on a photo frame, live pickup loses the photo |

## Open Questions

1. **Ignore paint mask OFF + photo base**: with `blendIgnoreMask < 0.5` the gather's blank-paper gate (`texture(uSnapB, vUv).a`, sheet cover only — `shaders.ts:2259, 2412, 3010`) masks a Blend dab on a blank sheet even when the photo base is bound (the base union weight is not in that gate; `baseUnionGate` only replaces the smear solid gate). The default is ON (261227-ctf) so the main path works. Should the photo base count as the "paint mask" when Ignore paint mask is OFF (i.e. rewrite the blank-paper gate to the union weight for Blend dabs), or is the OFF path intentionally sheet-cover-only?
   - What we know: default ON path is unaffected; blank-paper gate currently reads `snapB.a` only.
   - What's unclear: whether the artist expects Ignore-paint-mask-OFF to still blend the photo.
   - Recommendation: treat as out of scope unless the user rules otherwise; document the limitation in SKILL.md if left.

## Environment Availability

Skipped — code-only change in existing TS/vitest/engine packages; no new external dependencies. Probe runs through the existing headless-Chrome harness.

## Sources

### Primary (HIGH confidence — files opened this session, verbatim quotes above)
- `packages/efx-watercolor/src/playground/Engine.ts` — 416 (`ZERO_PIGMENT`), 842/5117 (`dabBlend`), 935-953 (underlay fields), 2534-2536 (`hasPaint`), 2569-2629 (`basePickupActive`, `convertUnderlay`, `releaseUnderlayBase`, `setUnderlay`), 5120-5128 (`case 'blender'` guard), 6008-6113 (`carrierPass` base carrier + units 11/12), 6221-6262 (`gatherProgram`), 6285-6344 (`baseGatherProgram`), 6503 (`bindGather` unit 12), 6638 (snapshot gate), 6716-6735 (`bristleSnapshot`), 7449-7451 (display underlay)
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — 685-750 (`getSeedEvents` prop refs, `underlayUrlRef`), 1085-1150 (`syncUnderlay`), 1102-1104 (seeded → null)
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` — 172-309 (`AquarelleBakeOptions`), 608-670 (`bakeProgressive` head, seams), 793-911 (`startFrameOf`, `drysBeforeStroke`, `photosByFrame`, `activePhotosByFrame`), 940-997 (windows), 1012-1087 (`walkWindow`), 1116-1235 (per-frame loop), 1279-1461 (legacy path)
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — 215-221 (tool map, `blender: 'blender'`), 661-800 (return object, `resetSheet`, `depositDecalRelief`/`depositDecalNormal` seams, `applyStroke` photo early-return 787)
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — 2682-2790 (`bakeAquarelleScript`), 4282-4404 (`bakeAquarelleEventsToFrame`)
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` — 389-410 (`PhotoPlacementCompositor`, deps), 422-458 (`resolvePlacements`), 493-618 (`composeStampBytes`/`composeSingleStamp`), 670-747 (`createAquarellePhotoCompositor`)
- `packages/efx-watercolor/src/payload/photoEvent.ts` — 47-78 (`AquarellePhotoEvent` fields), 110 (`isAquarellePhotoEvent`)
- `packages/efx-watercolor/src/playground/shaders.ts` — 2244-2259 / 2400-2412 / 2998-3010 (blank-paper gate), 4538-4564 (canvas law + `CARRIER_BASE_WETAT`), 4650-4681 (base snapshot comment + `baseUnionGate`/`baseUnionTarget`), 4683-4690 (30 base consumers)
- `packages/efx-watercolor/src/playground/underlayPickup.test.ts` — 241-244, 668-713 (`convertHarness`), 715-784 (f3y describe)
- `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts` — 690-736 (PHOTO PICKUP GATE)
- `packages/efx-watercolor/src/playground/blender.test.ts` — 78-79 (`BLEND_GUARD`), 234-253, 304-351
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — 10118-10165 (blender helpers), 16417 (`if (scenario === 'blender') {`), 16531-16578 (blankInert), 17814 (scenario guard); `run.mjs` 410/484/605; `harness.test.ts` 3937, 4139-4180, 4385+ (blender registration)
- `packages/efx-watercolor/probe/photo-underlay/probe.ts` — underlay canvas + `engine.setUnderlay(underlay, true/false)` template
- `.claude/skills/efx-studio-paint/SKILL.md` — Blend entry (Quick 08 law + 261227-ctf `blendIgnoreMask`), probe description (`probe/medium-engine --scenario blender`, baseline `baselines/blender.json`)
- `SPECS/v2.2.1/GSD-QUICK-PROMPT-09-photo-blend-projected-photo.md` — the law, acceptance table, gates, non-goals

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; engine + bake + app anchors quoted
- Architecture: HIGH — every seam and gate read verbatim this session; the two required extras (Blend guard, per-stroke bake ordering) derived directly from the quoted lines
- Pitfalls: HIGH for 1-5, 7-8, 10-11 (code-quoted); MEDIUM for 6 (live-vs-bake algebraic delta is reasoned from the shader canvas law, to be measured by the probe)

**Research date:** 2026-12-27
**Valid until:** ~30 days (stable internal codebase; anchors at `dev` HEAD `60db5e274`)
