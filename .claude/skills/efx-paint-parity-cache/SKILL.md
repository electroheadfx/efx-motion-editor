---
name: efx-paint-parity-cache
description: EFX paint live/committed parity, bake and sheet cache — per-stroke seeds (strokeRandomForMutationId), KEY = CACHE (a key opens on its committed image and strokes are NEVER replayed), the sheet cache (captureSheet/restoreSheet, last-touch ages, 3-frame/256 MB LRU), the underlay vs restored-sheet rules, the capture merge (coverage-composite vs base:null), re-render adoption (onSheet → adoptSheet), first-paint pickup parity and cache cost, and recover-the-durable-base before every script edit. Keywords: live vs committed, parity, re-render, bake, replay, KEY=CACHE, sheet cache, capture merge, underlay, pickup, first paint, per-stroke seed, stroke script, durable base, undo, adoptSheet, canvas sheet, cached base, corner tip hold, live-only hold, scripted feed identity, SolidTuning bake pass-through, render-param persistence, tuningCacheTerm, tipOffset replay. Load before touching the bake path, the sheet/cache lifecycle, capture, per-stroke seeds, the SolidTuning bake seam, or any script-edit base recovery.
---

# EFX Paint — live/committed parity and the sheet cache

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). References: `references/live-seed.md`,
`references/compositing-parity.md`.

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
   sheet. Never bind the base under a RESTORED sheet — that counts the
   committed paint twice.
4. **Capture: export the sheet, then merge only what it does not contain.**
   Restored sheet (`aquarelleSheetSeeded`): the exported sheet ALREADY carries
   the committed paint, so the capture merges with `base: null` — the sheet
   alone is the stored result. Blank key: the ordinary capture exports the
   transparent sheet AND `exportCanvas('coverage')` in the same turn and
   merges with `mergeBlend: 'coverage-composite'`: `t' = t_sheet x
   t_base^(1 - cover)`. Roto-owned composites (Lift punches, Apply over group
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

## Sheet cache: cost and guarded surfaces

- **Cost.** Key leave: pixel capture + one GPU readback of the sheet
  (`captureSheet`, everPainted rect). Key return (visited this session): one
  texture upload (`restoreSheet`). Key return (not visited): nothing — the
  sheet starts blank over the cached image. No stroke replay anywhere in the
  Studio.
- **Cache law.** Entries are keyed by the frame's script signature (mutation
  id + sample count per event); any script edit mismatches and the key opens
  blank over its cache. Bounded: 3 frames / 256 MB, LRU; a single sheet over
  half the budget is never cached.
- **Clocks.** A sheet stores last-touch as AGES, not stamps: a bake runs a
  virtual clock from 0, and restoring raw stamps onto the live clock would
  read as ancient (no wetness, no blend). `restoreSheet` re-stamps as
  `now - age` after its `resetSheet()` re-bases `nowSec()` to ~0.
- **Known residual.** On a first-visit key (blank sheet) the first strokes do
  not pick up the committed base; they still paint and composite correctly
  over the cached image. One manual re-render adopts the sheet and restores
  blend/pickup. The sanctioned direction for base pickup without a re-render
  is a pickup-side read of the committed cache image (shader change + UAT),
  never a replay.

## Seams and files

| Concern | File |
| --- | --- |
| Replay/bake (the arbiter) | `packages/efx-watercolor/src/bake/aquarelleBake.ts`, `adapter/engineAdapter.ts` |
| Sheet cache (capture/restore, KEY = CACHE) | `playground/Engine.ts` (`captureSheet`/`restoreSheet`, last-touch ages), `AquarelleCanvasLayer.tsx` (`rememberSheet`/`takeSheet`/`restoreCachedSheet`, script signature) |
| Re-render adoption (bake sheet → live) | `bakeAquarelleEventsToFrame` (`onSheet`), `adapter.captureSheet`, `AquarelleCanvasLayer.adoptSheet`, `PhysicsPaintStudio.tsx` (`aquarelleAdoptSheetRef`) |
| Restored capture branch | `PhysicsPaintStudio.tsx` (`handleAquarelleCaptureFrame` → `base: null` while `aquarelleSheetSeeded`) |
| First-paint probe / cache cost | `packages/efx-watercolor/probe/pickup-collapse/` (`app-live`, `app-bake`, `app-seedcost`) |
| Per-stroke seed parity | `engineAdapter.ts` (`strokeRandomForMutationId`), `paintMutationLedger.ts` |
| Live surface | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` |
| Committed base display | `.../engine/AquarelleCachedBaseLayer.tsx` (pigment-alpha conversion; steps aside while composited) |
| Canvas stack | `.../engine/PhysicsPaintCanvasMount.tsx` |
| Engine port (Roto/Studio boundary) | `.../engine/aquarelleEnginePort.ts` |
| Capture merge | `roto/physicsPaintRotoAlphaMerge.ts`, `hooks/useRotoFramePersistenceCoordinator.ts` |
| Render-param persistence (quick 261213-tpo) | `PhysicsPaintStudio.tsx` (`writeDocumentSolidTuning`, one `setDocumentSolidTuning(` site; `handleDocumentSolidTuningChange/Commit`; mount + sync hydration), `engine/physicsPaintStudioSettings.ts` (`solidTuningSignature`, `coalesceTuningGesture`), `useRotoFramePersistenceCoordinator.ts` (`tuningCacheTerm` beside `lightCacheTerm` at all three `buildRotoRealCacheRevision(` sites), package `adapter/engineAdapter.ts` (`options.solidTuning` one pre-stroke write on constructed engines; `payload.tipOffset` under the lift gate) |
| Capture handler, stroke end | `PhysicsPaintStudio.tsx` (`handleAquarelleCaptureFrame`, `handleAquarelleStrokeWillStart/End`) |
| Probe harness / gates | `packages/efx-watercolor/probe/port-comparison/` |

Known caveats:

- The cover channel is Body-weighted (`T = bodyAlpha x carried alpha`). At low
  Body the merge retains slightly more base than the engine's raw `1 - a`
  attenuation. If a low-Body stroke reads too blue, export the raw attenuation
  union instead of the cover channel.
- The Lift punch preview lives on the cached base canvas; with the base stepped
  aside during a live composite the preview is only visible when the live sheet
  is empty (the shipped flow). Do not "fix" this by stacking the base.
- The cache eye (`frozenCacheVisible`) disables the underlay and hides the
  cached base — both display-only. On a SEEDED (restored) sheet the committed
  paint is in the live sheet itself, so the eye hides the live canvas (CSS
  only) while keeping the selection/vector overlays: the toggle works on every
  frame state (2026-11-30). The committed paint and the seeded live sheet are
  ONE image; there is no separate base to show while it is hidden.
- **Draft owns both Watercolor view preferences (2026-11-30, artist).** Every
  GENUINE `setDraftMode` transition drives them as Preview stroke = Draft and
  the cache eye = !Draft: Draft ON HIDES the committed sheet (so the draft
  edits read on their own), Draft OFF shows it again. The forcing is one-shot:
  both controls stay clickable and a manual change wins until the next
  transition. A refused Draft leave (dirty pixels / wireframe) writes nothing,
  so it forces nothing. Wireframe ON routes through the same latch and
  therefore drives both too. Pin: `scriptStrokeEdition.test.ts` (the Draft
  laws) and `strokeSettingsModel.test.ts` (the eye/preview under Draft).
- On a first-visit key the sheet is blank over the cached image: instant, but
  the first strokes do not pick up/blend with the committed base until ONE
  manual re-render adopts the bake's sheet. That residual is by design; never
  "fix" it by replaying strokes.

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
- a probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render)
