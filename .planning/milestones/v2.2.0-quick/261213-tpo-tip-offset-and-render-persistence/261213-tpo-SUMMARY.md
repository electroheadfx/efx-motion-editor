---
phase: 261213-tpo
plan: 01
status: complete
subsystem: studio-paint
tags: [preact, signals, tip-sampler, solid-bristle, solid-tuning, document-persistence, aqtl, probe, webgl]

# Dependency graph
requires:
  - phase: quick 261203-h8x
    provides: the stroke-anchored tip law, the tipLaw probe bars/baselines and the tip spectrum prose
  - phase: quick 261206-dui / 261207-hnq / 261209-ndg
    provides: the SolidTuning bag, the Medium panel rows and the Pressure size law
  - phase: 64-07 / 64-21 (MED-17 / MED-02)
    provides: the document light / paperSeed pre-stroke adapter pass-through precedent
provides:
  - Brush.tipOffset sampler law 0..16 — 0 = stamp mode (one dab per stroke), 2..16 = one chip cycle per N diameters with a dry remainder, 1 = shipped bytes (never compiled)
  - isSurfaceBristleResponseId brushId-form predicate exported from the package root
  - tipOffset record → payload JSON → AQTL v7 / SNP1 snapshot → every replay path + every duplicate/clone/vector-commit copy seam (surface bristle responses only)
  - document.solidTuning — exact-member fail-closed parse, canonical revision term, ONE clamped writer, coalesced one-entry gesture, mount/undo hydration + single-flight relight
  - AquarelleAdapterOptions.solidTuning applied ONCE pre-first-stroke on constructed bake engines (never injected ones)
affects: [Render tab, Medium panel, tip sampler, AQTL script format, PlayScript bakes, reveal bakes, lift-erase recovery, Roto duplicate seams, efx-paint document store]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 88166
  tasks: 5
  commits: 7
  plan_head_before: 3dd3fb9d6e94c46b4b8a2a6a52a2289de1a4b1d0
  plan_head_after: b7850c980c271cdfc4e4ea877b610b2590a8d4b2

metrics:
  duration: "~1h10m (two executor sessions; task commits 18:43-19:17 local)"
  completed: 2026-12-13

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The offset sampler is a NEW inert permutation beside the shipped bytes (STUDY_TIP_MASK_OFFSET + offset-corner twin); offset 1 never compiles it, so shipped/offset-1 bytes are identical by construction"
    - "Stamp mode is a dab-stream suppression, not a shader trick: the first-contact impression is the ONE dab, later emissions are skipped while travelled/x/y/heading still advance (the record keeps the full path)"
    - "tipOffset is a BRUSH record field beside textureId/textureRotation (conditional spread, absent = 1) — never a SolidTuning field, never in catalog.json"
    - "AQTL marker-count law: the 11th marker bumps the binary version to v7 (presence byte + value after tipStrokeAnchored, never in the flags byte)"
    - "Document SolidTuning mirrors the light/paperSeed law: optional-additive member, exact-member fail-closed parse, one canonical revision term, ONE clamped store writer with a null descriptor for a revision-identical write"
    - "The live aquarelleSolidTuning signal is only the ENGINE's projection of the document; both panels' rows write through the document writer (change + commit)"

key-files:
  created:
    - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
    - packages/efx-watercolor/src/playground/engineTipOffset.test.ts
    - app/src/efx-paint/document/paintDocumentSolidTuning.test.ts
  modified:
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/probe/medium-engine/{probe.ts,run.mjs,tipLaw.mjs}
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/vectorPathHandles.ts
    - app/src/components/physic-paint/view/{BrushResponsePanel.tsx,MediumSettingsPanel.tsx,RightPanelLightTab.tsx,RightPanelSettingsTab.tsx,PhysicsPaintRightPanel.tsx,PhysicsPaintDetachedTabModal.tsx}
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/roto/physicsPaintRoto{ScriptSchema,DuplicateScript,PlayScriptController,PlayScriptRenderer}.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts
    - app/src/efx-paint/document/{efxPaintDocument.ts,efxPaintDocumentParsers.ts,efxPaintDocumentRevision.ts}
    - app/src/stores/efxPaintStore.ts
    - app/src/stores/physicPaintStore.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-parity-cache/SKILL.md

requirements-completed: [261213-tpo]
---

# Quick 261213-tpo: Tip offset and Render persistence Summary

**A per-response "Tip offset" 0..16 sampler (0 = one-dab stamp mode, N = N-diameter chip periods with dry gaps, 1 = byte-identical shipped) recorded on every surface-bristle stroke through payload/AQTL v7/SNP1 and every replay + copy seam, plus the ONE Render-tab SolidTuning bag migrated to document state with a fail-closed parser, a clamped single writer, a coalesced one-entry gesture and every bake resolving it from the document.**

## Performance

- **Duration:** ~1h10m across two executor sessions (task commits 18:43–19:17 local)
- **Started:** 2026-12-13 (plan committed 18:08)
- **Completed:** 2026-12-13T19:17 local
- **Tasks:** 5/5
- **Files modified:** 67 (4155 insertions, 264 deletions from the plan base)

## Accomplishments

- Tip offset sampler law in the package: `Brush.tipOffset`, bridge normalization (integer 0..16, absent = 1, conditional spread), `STUDY_TIP_MASK_OFFSET` + offset-corner permutations (period mapping + dab-frame stamp branch), lazy offset program caches and gather selection, and stamp-mode dab suppression while the path/record advance.
- `isSurfaceBristleResponseId(brushId)` exported from the package root as the ONE record gate (true for the seven surface responses, false for Pen 1B and unknown ids).
- Full record plumbing: `tipOffset` on the payload + runtime stroke, codec present-rule (integer 0..16), saved-Roto-script guard naming `engine.tipOffset`, AQTL v7 round-trip (v3–v6 still decode with the field absent), SNP1 round-trip, per-response/per-tool memory capture/restore (default 1), and every copy seam (script-event rebuild, selection clone, vector-commit builder) carrying a present value while absent stays absent.
- UI: full "Tip offset" row (SliderStepper, 0..16, step 1, precision 0) in `BrushResponsePanel` and in the Medium panel's sampler group — never in Render, never session-only.
- Bake parity: the adapter passes the recorded payload offset under the lift gate and applies a supplied `SolidTuning` once before the first stroke on constructed engines; PlayScript controller/renderer thread the tuning as a plain pass-through; the in-memory fallback projection copies the recorded `tipOffset`.
- Render persistence (L6): optional-additive `document.solidTuning` with an exact-member fail-closed parser, a canonical revision term, `setDocumentSolidTuning` as the ONE clamped writer (null descriptor on a revision-identical write), `solidTuningSignature` + `coalesceTuningGesture`, the coordinator `tuningCacheTerm` at all three cache-revision sites, mount/undo hydration with the single-flight relight, and every bake call site resolving the bag from the document (Apply port, two lift-erase recoveries, both store reveal bakes).
- Probe: `--tip-offset` operand, dab/travel census, and declared offset bars — BAR-OFFSET-STAMP (1 dab, 273.73 px recorded travel, period null, 7 bands), BAR-OFFSET-IDENTITY (offset-1 digest === freshly rendered shipped digest, compare exit 0), BAR-OFFSET-PERIOD (N=2 period 347.16 px, delta 0.16 px; N=4 duty share 0.188; half-width invariant 86.79 px in all arms).
- Skills updated: the Tip offset law + offset permutations + gate line in `efx-paint-solid-bristle`; the document-SolidTuning bake seam + parity gate + `tuningCacheTerm` row in `efx-paint-parity-cache`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Package sampler — Tip offset law, stamp mode, probe rows** - `327de8087` (feat)
2. **Task 2: Record path — payload, AQTL v7, snapshot, per-response memory, UI row** - `ac911b1d5` (feat)
3. **Task 3: Bakes — adapter offset + SolidTuning pass-through, replay parity** - `ab3bc28f3` (feat)
4. **Task 4: Render persistence — document SolidTuning, ONE writer, relight, hydration** - `faf9e0dbb` (feat)
5. **Task 1 rework: fold the stamp-mode gate into trace's one surface consult** - `31115349a` (fix)
6. **Task 4 follow-up: pass the document SolidTuning to both reveal bakes** - `e3033d56a` (fix)
7. **Task 5: Skills — Tip offset law and the SolidTuning bake seam** - `b7850c980` (docs)
8. **UAT follow-up rev 2–5: whole-tip px sampler, three-mode switch, final UI, record-gate pin, HMR guard** - `ed772cd3e` (feat)

_Plan metadata commit (SUMMARY/STATE) is handled by the orchestrator's docs step._

## Decisions Made

- **ONE `surfaceStroke` consult** in `Engine.trace` serves both the stamp-mode gate and the look-ahead hold gate, keeping the closed `isSurfaceBristleResponse` surface-site count at exactly seven (`solidMarker.test.ts` pin).
- **Stamp mode binds a landed stroke distance** (`uStrokeDistPx = max(alongPx, r·dh·1.35)`) for the single impression only, because §5.4's landing ramp deposits nothing at zero travel; `uAlongPx` keeps the true path.
- **AQTL v7 marker placement** after `tipStrokeAnchored` (presence byte + u8 value), never in the flags byte; the decoder gates the read on `version >= 7` and rebuilds with a conditional spread so pre-change strokes never gain a `tipOffset: undefined` residue.
- **The adapter reads `tipOffset` from the payload** (`stroke.engine`) — the ONE recorded carrier at HEAD; a lift never passes it (declared seam, see Deviations).
- **Document SolidTuning mirrors light/paperSeed**, including the "never write an injected live-seed engine" rule and reading until tuned; the session signal is only the engine's projection.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stamp-mode first-contact impression deposited nothing at zero travel**
- **Found during:** Task 1 (probe offset-0 row)
- **Issue:** The §5.4 landing ramp staggers every bristle in over the first brush widths of TRAVEL; at first contact `landed` is 0 for every bristle, so the one stamp-mode dab deposited an empty footprint.
- **Fix:** In stamp mode the gather binds `uStrokeDistPx = max(alongPx, r·dh·1.35)` (clears the 1.184 max ramp) while `uAlongPx` keeps the true path; every non-stamp gather binds the shipped `alongPx` unchanged.
- **Files modified:** `packages/efx-watercolor/src/playground/Engine.ts`
- **Verification:** Probe BAR-OFFSET-STAMP (1 dab, bands 7, 273.73 px recorded travel) + `engineTipOffset.test.ts` stamp-once pins.
- **Committed in:** `327de8087` (Task 1 commit)

**2. [Rule 3 - Blocking] The first stamp-mode gate added an eighth surface predicate site**
- **Found during:** Task 1 gate (`solidMarker.test.ts` closed-count pin expected seven `isSurfaceBristleResponse(this.brush)` sites)
- **Issue:** Gating stamp mode with its own surface consult broke the closed surface-site count and the four-parameter→`bristleGatherSource` signature pin.
- **Fix:** Fold both trace gates into ONE shared `surfaceStroke` consult; extend the pins to the offset/offset-corner permutation maps (six union declarations, four-parameter `bristleGatherSource`).
- **Files modified:** `Engine.ts`, `engineTipOffset.test.ts`, `solidMarker.test.ts`
- **Verification:** Package suite green; probe offset rows unchanged.
- **Committed in:** `31115349a`

**3. [Rule 2 - Missing Critical] Both store reveal bakes missing the document SolidTuning**
- **Found during:** Task 5 verification sweep (Task 4's action lists `physicPaintStore.ts` with `solidTuning: document.solidTuning` at the two `renderRotoRevealFrames` sites — never implemented)
- **Issue:** Creation and tail reveal bakes rendered with engine defaults instead of the document's tuning (violates L6's "document is the authority at every call site").
- **Fix:** Added `solidTuning: document.solidTuning` beside light/paperSeed at both call sites and a source pin (`aquarelleLightRenderPaths.test.ts`, the STORE light pin's tuning sibling).
- **Files modified:** `app/src/stores/physicPaintStore.ts`, `app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts`
- **Verification:** 23-file app gate green (1134 tests) + typecheck.
- **Committed in:** `e3033d56a`

**Declared seam (Task 3 plan text):** the bake adapter resolves the recorded offset from `stroke.engine.tipOffset` only — the payload is the ONE recorded carrier in that path at HEAD (`StudioStroke` itself has no `tipOffset`), so the law's `payload.tipOffset ?? stroke.tipOffset` collapses to the payload read. A lift never carries one.

---

**Total deviations:** 3 auto-fixed (1 bug, 1 blocking, 1 missing critical) + 1 declared seam.
**Impact on plan:** All fixes are required for correctness (the stamp must deposit; the closed surface-count law; L6's document authority). No architectural change, no scope creep.

## Issues Encountered

- **Probe identity bars fail against the committed 2026-12-03 baselines on this machine — pre-existing, not caused by this quick.** The tipLaw run reports 3 failures: `BAR-IDENTITY tip-law-off-textured` and `tip-law-off-plain` differ from their committed baselines in all four digests (including `digestPaper`, which is stroke-independent), and `BAR-BEAD-GONE s64` compares two arms that render byte-identically on this environment. Diagnosis: the SAME probe run at the plan base `3dd3fb9d6` in a throwaway worktree (probe bundles `src/` directly; the package build is irrelevant) produced the exact same 3 failures with byte-identical digests on every shared cell — proving shipped rendering is untouched by this quick and the divergence is environment/baseline drift (Chrome/WebGL paper rendering since Dec 3). All NEW offset bars pass. Logged in `deferred-items.md`; no baseline was re-captured (out of scope; a baseline refresh is a separate, deliberate act).
- The probe script requires `--sweep <label>` (the plan's gate line omits it); run as `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep 261213-tpo`.

## Gates Run (this session, final state)

| Gate | Command | Result |
|---|---|---|
| Package build | `pnpm --dir packages/efx-watercolor build` | PASS (ESM + DTS) |
| Package law suite | `pnpm --dir packages/efx-watercolor exec vitest run` (8 files) | PASS — 178/178 |
| Probe | `node …/tipLaw.mjs --sweep 261213-tpo` | Offset bars PASS (STAMP / IDENTITY / PERIOD); 3 pre-existing baseline-drift failures reproduced at base |
| App suite | `pnpm --dir app exec vitest run` (23 files incl. the plan's 21 + coordinator + render-path pins) | PASS — 1134/1134 |
| Typecheck | `pnpm --dir app run typecheck` | PASS |

## Render / Brush audit table

### 1. Render tab — every parameter → project state → play/render consumer

| Parameter | Project state | Consumers |
|---|---|---|
| Azimuth | `document.light.azimuth` (PaintDocumentLight, 64-07) | live `AquarelleCanvasLayer` applyLiveConfig getter; Apply port; 2 lift-erase recoveries; store reveal creation + tail bakes; PlayScript bake + reveal renderer (adapter `light`) |
| Elevation | `document.light.elevation` | same as Azimuth |
| Intensity | `document.light.intensity` | same as Azimuth |
| Pressure size | `document.solidTuning.pressureSize` | live `Engine.setSolidTuning` per tick (compare-gated); every bake via `AquarelleAdapterOptions.solidTuning` (adapter applies once pre-first-stroke on constructed engines): Apply port, 2 lift-erase recoveries, 2 store reveal bakes, PlayScript bake, reveal renderer |
| Tip blur | `document.solidTuning.tipBlur` | same consumers as Pressure size |
| Sampling | `document.solidTuning.tipSample` | same consumers as Pressure size |
| Motion blur | `document.solidTuning.tipMotionBlur` | same consumers as Pressure size |
| Film scale (Medium) | `document.solidTuning.filmScale` | same consumers as Pressure size |
| Relief height (Medium) | `document.solidTuning.reliefUnits` | same |
| Shade lift (Medium) | `document.solidTuning.shadeLift` | same |
| Cavity (Medium) | `document.solidTuning.cavity` | same |
| Gloss (Medium) | `document.solidTuning.gloss` | same |
| Along stretch (Medium) | `document.solidTuning.alongStretch` | same |
| Tip alpha low (Medium) | `document.solidTuning.alphaLo` | same |
| Tip alpha high (Medium) | `document.solidTuning.alphaHi` | same |
| Paper depth (Medium) | `document.solidTuning.paperDepth` | same |
| Body grain (Medium) | `document.solidTuning.bodyGrain` | same |

All rows are document-driven props (change + commit); the live `aquarelleSolidTuning` signal is hydrated from the document and is only the engine/cursor projection. `tuningCacheTerm` joins every cache revision beside `lightCacheTerm`; one gesture = one ledger entry + one revision bump + one relight.

### 2. Brush tab — every parameter → per-stroke record field → replay paths

Replay paths abbreviated: **A** = Apply bake (PlayScript controller → adapter), **P** = PlayScript bake (incl. the in-memory fallback projection), **R** = reveal bake (creation + tail), **L** = lift-erase recovery, **D** = Duplicate / +Key / Apply-paste copy seams.

| Parameter | Per-stroke record field | Consumed by |
|---|---|---|
| Size | `stroke.size` (+ pressure-size law) | A, P, R, L, D |
| Tip multiplier | `toolOverrides.tip` | A, P, R, L, D |
| Aspect | `toolOverrides.aspect` | A, P, R, L, D |
| Rotation | `toolOverrides.rotation` | A, P, R, L, D |
| SizeCurve | `toolOverrides.sizeCurve` | A, P, R, L, D |
| Scatter | `toolOverrides.scatter` | A, P, R, L, D |
| Capacity | `toolOverrides.capacity` | A, P, R, L, D |
| Grain | `toolOverrides.grain` | A, P, R, L, D |
| Wet round | `toolOverrides.wetRound` | A, P, R, L, D |
| textureId | `tipTextureId` (payload `textureId`) | A, P, R, L, D |
| textureRotation | `tipTextureRotation` (payload `textureRotation`) | A, P, R, L, D |
| tipStrokeAnchored | `tipStrokeAnchored` | A, P, R, L, D |
| **Tip offset** (new) | `tipOffset` — surface bristle responses only, value !== 1, never lift, absent = 1 | live per-tick brush bind (`aquarelleTipOffset`); A (adapter `payload.tipOffset` under the lift gate); P (persisted engine spread + in-memory fallback projection); R (recorded payload); L (payload read, lift drops it); D (`physicsPaintRotoDuplicateScript`, `aquarelleStrokeSelection` clone, `vectorPathHandles` vector commit) |

## UAT (APPROVED 2026-12-13 — artist's live pass)

| Row | Status |
|---|---|
| Imported chip: Tip spacing Normal = the shipped look; Spray 2 / 4 = footprint-sized impressions spaced 2x / 4x with paper between, live while painting | APPROVED |
| Projection (offset 0): a click stamps one full impression; a drag never repeats; a fresh click stamps a second stroke | APPROVED |
| Per-brush spacing across response switches (mode + pitch remembered per response); Apply/reveal/reopen replay the recorded value identically | APPROVED |
| Render rows persist across reopen, re-render uses them, one re-bake per gesture, Undo restores both value and pixels | APPROVED |
| Gap edges at offset > 1: whole chip along the ends, no fade implemented — artist accepted | APPROVED |

### UAT follow-up rounds (rev 2–5, same day)

The first UAT pass rejected the shipped look and drove four law revisions:

- **rev 2 — whole-tip impression, not an arc slice.** The offset gather's `tipMask` now stamps the WHOLE tip in the DAB frame (aspect squash, `uAxis`, raw LOD 0), and the SPACING moved to the engine: `tipOffsetDabAllowed` in `stamp()` — the first dab always stamps, then each dab banks `bristleTravel` px until the pitch completes. The first-contact landing ramp binds `uStrokeDistPx = max(alongPx, r·dh·1.35)` on every non-1 offset so the first impression deposits.
- **rev 3 — pitch in DOCUMENT PIXELS.** The unit is document px (1 ≈ the shipped stream, 75 = every 75 px, 1920 = the whole 1080p screen), never brush widths; the record domain widened to the u16 `TIP_OFFSET_MAX`; the slider ceiling is the working canvas' larger dimension.
- **rev 4 — three paint modes.** The Paint tab's first row became a mode switch: Spray (0) | Normal (1, Sampling applies) | Offset (slider, min 1). Mode + pitch ride the per-response memory beside the recorded number.
- **rev 5 — final UI ruling.** Labels renamed **Projection | Brush | Spray**; internal mode ids follow (`projection | brush | spray`); **Brush is the default** until the response says otherwise; the switch is a full-width GROUP band with equal-thirds buttons and an ORANGE active state; extra gap under the band. The record gate was pinned per response (`aquarelleRecordState.tipOffsetRecord.test.ts`: Projection writes 0, Spray its pitch, Brush records nothing, Pen 1B excluded).
- **HMR guard:** a stale mounted engine kept the old prototype through hot swaps (UAT's "nothing is logic" round); `AquarelleCanvasLayer` now reloads on an `@efxlab/efx-watercolor` update in dev.

The recorded STROKE still carries only the ONE number (`tipOffset` 0 / absent / N); the mode/step pair stays a session-only, per-response UI label. Saved brush responses carrying their own spacing setup are a deliberate follow-up (artist's plan), not part of this quick.

## Known Stubs

None — no placeholder values or unwired data sources were introduced. (`physicPaintStore.ts`'s "placeholder" comments are pre-existing prose about frame staging.)

## Threat Flags

None beyond the plan's `<threat_model>`: every new surface is an additive-optional field behind a fail-closed validator (AQTL v7 value rule, payload present-rule, saved-script guard, document exact-member parser) and the bridge normalizes the uniform input; no new endpoints or file-access patterns.

## Next Phase Readiness

- DONE: all five tasks' gates green (see Gates Run) and the artist's live UAT APPROVED 2026-12-13 after the rev 2–5 follow-up rounds above. Next known follow-up (outside this quick): saved brush responses carrying their own tip-spacing setup.
- Debt tracked: the tipLaw baseline drift (`.planning/quick/261213-tpo-tip-offset-and-render-persistence/deferred-items.md`) — refresh the Dec-3 baselines in a dedicated quick before relying on BAR-IDENTITY again.

---
*Quick: 261213-tpo-tip-offset-and-render-persistence*
*Completed: 2026-12-13*

## Self-Check: PASSED

- FOUND: .planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md
- FOUND: 327de8087, ac911b1d5, ab3bc28f3, faf9e0dbb, 31115349a, e3033d56a, b7850c980, ed772cd3e (all ancestors of HEAD)
- Task 5 gate: SUMMARY present; `rg "Tip offset"` in efx-paint-solid-bristle (5 hits); `rg "solidTuning|SolidTuning"` in efx-paint-parity-cache (6 hits)
