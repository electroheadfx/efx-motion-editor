---
name: efx-paint-parity-cache
description: EFX paint live/committed parity, bake and sheet cache — per-stroke seeds (strokeRandomForMutationId), KEY = CACHE (a key opens on its committed image and strokes are NEVER replayed), the sheet cache (captureSheet/restoreSheet, last-touch ages, 3-frame/256 MB LRU), the underlay vs restored-sheet rules, the capture merge (coverage-composite vs base:null, the dab law over photo frames — never a photo-under-sheet pigment-alpha blend), re-render adoption (onSheet → adoptSheet), first-paint pickup parity and cache cost, and recover-the-durable-base before every script edit. Keywords: live vs committed, parity, re-render, bake, replay, KEY=CACHE, sheet cache, capture merge, coverage-composite, underlay, pickup, first paint, per-stroke seed, stroke script, durable base, undo, adoptSheet, canvas sheet, cached base, corner tip hold, live-only hold, scripted feed identity, SolidTuning bake pass-through, tuningCacheTerm, tipOffset replay, zero-base floor, pow(0,0), one resolved base, placeholder display fallback, key payload base, resolveAquarelleBaseFrame, AQUARELLE_PLACEHOLDER_MAX_BYTES, physicalSourceKeyPayloadFrame, getKeyPayloadFrame. Load before touching the bake path, the sheet/cache lifecycle, capture, per-stroke seeds, the SolidTuning bake seam, or any script-edit base recovery. Photo placements: Skill("efx-paint-photo-placement"); decal relief: Skill("efx-paint-decal-relief"); editor display: Skill("efx-paint-editor-composite"); auto-color: Skill("efx-paint-auto-color").
---

# EFX Paint — live/committed parity and the sheet cache

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). References: `references/live-seed.md`,
`references/compositing-parity.md`, `references/sheet-cache.md` (cost, seams
map, caveats). Sibling skills: `efx-paint-photo-placement` (photo placement
script event + bake dab law), `efx-paint-decal-relief` (relief depth, decal
normal/AO, the shade fold, the ghost relief preview), `efx-paint-editor-composite`
(cache → editor display), `efx-paint-auto-color` (Auto-color + photo colour
reference).

## Live / committed parity (shipped 2026-11-21)

1. **Per-stroke seed.** The Studio reserves the stroke's mutation id at
   pointerdown (`onStrokeWillStart`) and seeds the engine with
   `strokeRandomForMutationId(id)` before the first dab; stroke end accepts
   that reserved id (`allocateStrokeMutation(..., reservedMutationId)`). Live
   and every re-bake then share one random stream.
2. **KEY = CACHE: a key opens on its cache and strokes are NEVER replayed**
   (artist decision 2026-11-22, supersedes the live-seed replay). The
   displayed base is the key's committed cached image; the live sheet starts
   blank. A key revisited in the SAME session uploads the exact sheet it was
   left with (`Engine.captureSheet()` / `restoreSheet()`, validated by the
   frame's script signature) — an upload, never a replay. `seedAquarelleEngine`
   stays in the package for probe/parity work; the Studio layer never calls
   it. Do not reintroduce a stroke replay under any name.
3. **The underlay is the base, never stacked.** `syncUnderlay` binds `null`
   while `aquarelleSheetSeeded`; `aquarelleBaseCompositedLive = painted &&
   (underlayApplied || aquarelleSheetSeeded)`. A BLANK first-visit key binds
   the cached image as the underlay. The underlay path (`engine.setUnderlay`,
   `t' = t_sheet x t_base^(1 - cover)`, render-only) is for every non-restored
   sheet. The base term is floored at `fromSRGB(1/255)` before the pow
   (zero-base floor, 261220-f3y — an exact-zero base annihilates the paint and
   GLSL `pow(0.0, 0.0)` is undefined). Never bind the base under a RESTORED
   sheet — that counts the committed paint twice. Base PICKUP is
   stroke-scoped (quick 261227-e2b): the underlay base converts whenever
   the underlay exists, and `basePickupActive()` = underlayBase exists AND
   (underlayPickup OR the active dab is the pigment-free Blend, `dabBlend`).
   A photo frame binds the underlay with `basePickup = false`: the photo
   base converts, but only the Blend dab picks the photo's colours up and
   re-deposits them locally with the brush tip and relief — pigment-bearing
   dabs on a photo frame keep the neutral programs (261220-f3y, no photo
   pickup). The bake binds the app-supplied `photoBaseRaster` at the
   placement's script position through the adapter `setUnderlay(raster,
   false)` seam (cumulative active placements, cleared at bake start and
   after an ON resetSheet replay, Blend-before-placement never picks it up,
   missing seam fails closed) — live = committed (`--scenario photo-blend`,
   `baselines/photo-blend.json`).
4. **Capture: export the sheet, then merge only what it does not contain.**
   Restored sheet (`aquarelleSheetSeeded`): the exported sheet ALREADY carries
   the committed paint, so the capture merges with `base: null` — the sheet
   alone is the stored result. Blank key: the ordinary capture exports the
   transparent sheet AND `exportCanvas('coverage')` in the same turn and
   merges with `mergeBlend: 'coverage-composite'`: `t' = t_sheet x
   t_base^(1 - cover)` — the merge LUT and the photo-bake LUT floor the base
   byte at `fromSRGB(1/255)` like the live `displayFS` (zero-base floor
   261220-f3y; ONE law, THREE sites — display, merge, photo bake). THE SAME
   LAW COVERS PHOTO-PLACEMENT FRAMES (2026-12-18
   UAT): the committed base already carries the photo (the bake stamps it
   under the sheet), so the new dab replaces it by coverage and the photo
   survives only where the dab does not reach. NEVER composite the photo (or
   the base) under the dab by pigment alpha (`sheet − min + (min/255)·photo`
   — the retired `photo-under-sheet` commit blend): it re-applies old strokes
   or fuses the photo into every dab ("premultiplied all my paint on photo").
   The BAKE's photo compositor applies the same dab law — `t_sheet x
   t_stamp^(1 - cover)` from the coverage raster the bake captures with the
   frame (`captureCoverageFrame` on the adapter; `combinePhotoByCoveragePixels`)
   — with the pigment-alpha combine only as the no-coverage fallback. Roto-owned
   composites (Lift punches, Apply over group
   bases) keep their `pigment-alpha` law. A re-render adopts its bake engine's
   exact sheet into the live layer (`onSheet` → `adoptSheet`), so painting
   after one re-render blends and picks up with no replay and no rebake per
   stroke.
5. **Alpha is darkness.** `alpha = 1 - min(t)` in mode 4 and in
   `rasterAlpha.ts`; the coverage channel drives deposition, erode, the wet
   gate and the base-replacement weight — never display opacity.
6. **Recover the durable base BEFORE the script mutation (2026-11-30).**
   Every script edit — delete, move, appearance, transform, Apply, manual
   re-render, undo/redo — must `ensureAquarelleDurableBase` on the PRE-edit
   timeline. The recovery inverts the key payload against a bake of the
   *current* timeline (`recoverAquarelleDurableBase`), so a post-edit bake
   forges the base: the removed pigment stays in it, or — with every stroke
   gone — `hasRecordedStrokes` flips false and the whole pre-edit payload is
   PINNED as the base (`persistPin`). The publish composites `base x bake`,
   so the edit resurrects in the cache while the live sheet (the raw bake)
   shows it applied; when the recovery instead refuses after the bake, the
   adopted sheet hides strokes the rolled-back script still owns. Delete was
   the one handler that mutated first — the other five already recover before
   their begin. A base already forged and persisted cannot be told apart from
   a legitimate one; Trash/Clear on the frame drops the key's base entry so
   the next stroke re-pins.
7. **The corner tip hold is LIVE-ONLY (2026-12-11).** The Solid Bristle
   look-ahead buffer holds and corner-seals dabs only on the interactive
   pointer feed; the scripted adapter feed (`SCRIPT_POINTER`) never holds and
   never compiles the corner gather permutation, so bake/replay/export stay
   byte-identical by construction. Never route a scripted feed through the
   hold/seal path.
8. **Render params are committed state (quick 261213-tpo, L6).** The
   paint-layer document's optional `solidTuning` member is the Render/Medium
   parameter authority. Live, `AquarelleCanvasLayer` feeds it to
   `Engine.setSolidTuning` every tick (the setter compare-gates the repaint);
   every bake path threads the same bag down as
   `AquarelleAdapterOptions.solidTuning`, and the package adapter
   (`adapter/engineAdapter.ts`) applies it ONCE before the first
   `applyStroke` on a constructed engine — an injected engine (the live seed
   path) is never written, the same pass-through family as `light` /
   `paperSeed` / `holdWet`. An absent bag resolves to
   `DEFAULT_SOLID_TUNING`, so live = committed across a re-render. The
   recorded per-response `tipOffset` rides the same `configure()` seam →
   `buildBrushForStroke` (never on a lift; `brushBridge` normalises outside
   the u16 domain 0..TIP_OFFSET_MAX to the shipped 1; the Studio row caps its
   slider at the working canvas extent) — the STROKE snapshot is the replay
   authority, exactly like `textureId` / `textureRotation`.
9. **ONE resolved base for the live underlay and the capture pin (quick
   261230-oqo).** The Studio underlay URL and the capture merge pin MUST
   resolve the same committed base frame. A display lookup can return a
   ≤256-byte transparent placeholder (settle-commit placeholder, stale
   generated source, or a null lookup) while the key payload holds the real
   paint; the capture pin already prefers the key payload (`displayUsable` /
   `aquarelleKeyPayloadRef`, `PhysicsPaintStudio.tsx` L11324-11353), but the
   reference loader painted the bare display bytes — the live underlay failed
   `isFullyOpaqueRaster` and the Studio showed `fond x t_sheet` (pale) while
   the commit merged `t' = t_sheet x t_base^(1 - cover)` (denser editor
   cache). The resolver `resolveAquarelleBaseFrame(displayFrame,
   keyPayloadFrame, placeholderMaxBytesExclusive =
   AQUARELLE_PLACEHOLDER_MAX_BYTES)` (`roto/aquarelleFrameBytes.ts`, the ONE
   home of the threshold 256) orders: usable display (> threshold) → usable
   key payload (> threshold) → the display frame as-is (a reference-only
   record never throws — `hasUsableFrameBytes` is the one guard). The loader
   (`useRotoReferenceController.ts`) takes the optional `getKeyPayloadFrame`
   callback (wired by `loadCachedRotoReferenceFrame` through
   `physicalSourceKeyPayloadFrame(currentInput.getPhysicalRenderSource(frame))`
   — loop-placeholder rejected, no generated-staleness filter) and uses ONE
   `baseFrame` for the paint bytes, the content token
   (`baseFrame.contentRevision`) and the repaint base; `explicitBytes` still
   overrides only the painted bytes. Without the option the loader behaves as
   before. The Studio imports `AQUARELLE_PLACEHOLDER_MAX_BYTES` from
   `roto/aquarelleFrameBytes.ts`; the capture pin text is unchanged.

## Sheet cache, seams and caveats

-> `references/sheet-cache.md` (sheet-cache cost, cache law, clocks, known
residual, the seams-and-files map, the known caveats incl. the Draft eye law
and the first-visit residual).

## Verification gates

- first-paint probe: `probe/pickup-collapse` `app-live` vs `app-bake` at
  `--gap 20000`; FINAL PIXELS must be identical; pickup-0 control unmixed on
  both
- cache cost: `app-seedcost --sheet WxH --base-samples N`; record the capture
  and restore phases
- render-param parity (quick 261213-tpo): a bake with the document's
  `solidTuning` set renders with that exact bag (the adapter writes it once
  pre-stroke); an absent bag reproduces the engine defaults; a recorded
  `tipOffset` replays the same offset gather permutation live and in every
  re-bake, and a lift never carries one
- one resolved base (quick 261230-oqo): `aquarelleFrameBytes.test.ts` pins
  the resolver precedence (usable display > usable payload > display as-is,
  threshold 256, reference-only no-throw); `useRotoReferenceController.test.ts`
  pins a placeholder display + usable key payload painting the payload URL as
  the live underlay (repaint base + content token from the payload), the
  display-wins case, the dirty restore, the `explicitBytes` override and
  `physicalSourceKeyPayloadFrame`; a live UAT row: paint a wash in the
  Studio, close/return to the editor — the committed cache keeps the Studio
  density (paper texture shows through), re-open the key — same density
  (KEY = CACHE)
- a probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render)
