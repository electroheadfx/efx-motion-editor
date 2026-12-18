# Sheet cache, seams and caveats

Reference for `Skill("efx-paint-parity-cache")` (part of the `efx-studio-paint`
family). The numbered parity laws live in the SKILL.md; this file carries the
sheet-cache cost, the seams map and the known caveats.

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
