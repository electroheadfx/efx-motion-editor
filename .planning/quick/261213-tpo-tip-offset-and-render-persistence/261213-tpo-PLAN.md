---
phase: 261213-tpo-tip-offset-and-render-persistence
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  # surfaceLaw.test.ts is NEW (absent at HEAD — deleted in 924c07f5d); Task 1 recreates it with the offset pins only
  - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - packages/efx-watercolor/src/playground/engineTipOffset.test.ts
  - packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  - app/src/components/physic-paint/view/vectorPathHandles.ts
  - app/src/components/physic-paint/view/BrushResponsePanel.tsx
  - app/src/components/physic-paint/view/BrushResponsePanel.test.ts
  - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
  - app/src/components/physic-paint/view/RightPanelSettingsTab.tsx
  - app/src/components/physic-paint/view/RightPanelLightTab.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
  - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
  - app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts
  - app/src/components/physic-paint/engine/documentLightGesture.ts
  - app/src/components/physic-paint/engine/documentLightGesture.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts
  - app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts
  - app/src/efx-paint/document/efxPaintDocument.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.ts
  - app/src/efx-paint/document/efxPaintDocumentRevision.ts
  - app/src/efx-paint/document/paintDocumentSolidTuning.test.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.test.ts
  - app/src/efx-paint/document/efxPaintDocumentRevision.test.ts
  - app/src/stores/efxPaintStore.ts
  - app/src/stores/physicPaintStore.ts
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-parity-cache/SKILL.md
  - .planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md
autonomous: true
requirements: [261213-tpo]
estimate:
  tokens: 200000
  raw_tokens: 100000
  tasks: 5
  confidence: low
must_haves:
  truths:
    - "Tip offset 0 (stamp mode) leaves exactly ONE full-footprint impression per paint stroke — a click with no movement stamps, a drag never repeats, and every bake (Apply, PlayScript, reveal, lift-erase recovery) stamps the same single impression; the recorded stroke keeps its full path."
    - "Tip offset 1 is byte-identical to the shipped sampler: the probe's shipped/offset-1 captures compare exit 0 against their committed baselines, so no quiet path, replay, bake or export changes."
    - "Tip offset N (2..16) keeps the chip footprint (never stretched): one mask impression maps across 2 half-widths, the along-stroke period is N diameters, and dry paper shows between impressions."
    - "A recorded tipOffset (0 or 2..16) round-trips record → payload JSON → AQTL v7 → SNP1 snapshot → every replay path — including the PlayScript in-memory-fallback projection and every duplicate/clone rebuild, which copy tipOffset beside textureId/textureRotation/tipStrokeAnchored — and each replay stamps/tiles exactly like the live stroke (live = committed)."
    - "The per-response Tip offset is captured and restored with the response's params/textureId on response and tool switches; an absent value means 1."
    - "A non-default Render-tab SolidTuning persists in the paint document, is applied once to every bake engine before the first stroke, survives project reopen and undo/redo, and rotates the document revision and cache terms exactly once per gesture."
    - "No Render-tab or Medium-panel row writes session-only state: every tuning row writes through the one document writer, and the live mirror stays hydrated from the document for the engine and the cursor ring."
  artifacts:
    - "packages/efx-watercolor/src/playground/brushes.ts — Brush.tipOffset"
    - "packages/efx-watercolor/src/playground/brushBridge.ts — BrushStrokeOptions.tipOffset, normalization, and the isSurfaceBristleResponseId record gate"
    - "packages/efx-watercolor/src/playground/index.ts — isSurfaceBristleResponseId barrel export"
    - "packages/efx-watercolor/src/playground/shaders.ts — offset gather permutations (gap tiling + stamp branch)"
    - "packages/efx-watercolor/src/playground/Engine.ts — uTipOffset bind, offset program selection, stamp-mode dab suppression"
    - "packages/efx-watercolor/probe/medium-engine/tipLaw.mjs — offset 0 / 1 / 2+ rows"
    - "packages/efx-watercolor/src/payload/toStudioStroke.ts — tipOffset on both stroke shapes"
    - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts — tipOffset present-rule on the saved-Roto-script carrier + engine.tipOffset refusal member"
    - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts — duplicate copy carries tipOffset beside textureId/textureRotation/tipStrokeAnchored"
    - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts — duplicate clone carries tipOffset"
    - "app/src/components/physic-paint/view/vectorPathHandles.ts — VectorStrokeSource.tipOffset → vector-commit record"
    - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts — AQTL v7 marker"
    - "app/src/components/physic-paint/view/aquarelleRecordState.ts — aquarelleTipOffset signal + memory capture/restore"
    - "app/src/components/physic-paint/view/BrushResponsePanel.tsx, MediumSettingsPanel.tsx — Tip offset row"
    - "app/src/efx-paint/document/efxPaintDocument.ts + parsers + revision — solidTuning member"
    - "app/src/stores/efxPaintStore.ts — setDocumentSolidTuning (the ONE writer)"
    - "app/src/components/physic-paint/PhysicsPaintStudio.tsx — tuning handlers, coalescer, hydration, signature, all bake call sites"
  key_links:
    - from: "app/src/components/physic-paint/view/aquarelleRecordState.ts"
      to: "packages/efx-watercolor/src/playground/brushBridge.ts"
      via: "buildAquarelleStrokePayload tipOffset → payload → adapter.configure → buildBrushForStroke({tipOffset}) → Brush.tipOffset → Engine gather uniform"
    - from: "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx"
      to: "packages/efx-watercolor/src/playground/Engine.ts"
      via: "per-tick buildBrushForStroke({tipOffset: aquarelleTipOffset.value}) → engine.setBrush"
    - from: "app/src/efx-paint/document/efxPaintDocument.ts"
      to: "packages/efx-watercolor/src/adapter/engineAdapter.ts"
      via: "document.solidTuning → documentSolidTuning() → Apply port + 2 reveal bakes + 2 lift-erase recoveries + renderer → AquarelleAdapterOptions.solidTuning → engine.setSolidTuning (once, before first applyStroke)"
    - from: "app/src/stores/efxPaintStore.ts"
      to: "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
      via: "setDocumentSolidTuning descriptor → gesture coalescer → ONE ledger entry + documentRevision bump + single-flight relight"
    - from: "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts"
      to: "app/src/efx-paint/document/efxPaintDocumentRevision.ts"
      via: "tuningCacheTerm beside lightCacheTerm in recordsAsRuntimeFrames + accepted-frame cacheRevision"
    - from: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts"
      to: "packages/efx-watercolor/src/payload/toStudioStroke.ts"
      via: "in-memory-fallback projection copies stored.tipOffset with the same conditional spread as textureId/textureRotation/tipStrokeAnchored → toStudioStroke(raw) → StudioStroke.engine.tipOffset → bake"
    - from: "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts"
      to: "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"
      via: "aquarelleStrokeFromScriptEvent and cloneAquarelleStrokeForDuplicate copy a present tipOffset (conditional spread) → re-record → Duplicate / +Key / Apply-paste replay"
---

<objective>
Deliver quick 261213-tpo: a per-response "Tip offset" brush parameter (integer 0..16; 0 = stamp mode, 1 = shipped law, N = N-diameter impression spacing with dry gaps, chip never stretched; recorded per stroke only for surface bristle responses), and make the ONE Render-tab SolidTuning bag project state that every play/render bake resolves from the paint document instead of session memory.

Purpose: the artist's spacing control must reach every play/render exactly as painted, and Render settings must survive save/reopen and re-render.
Output: package sampler law + probe rows, record/payload/AQTL/snapshot plumbing, bake wiring, document persistence with undo/redo, updated skills and SUMMARY with the Render/Brush audit table.

Note: the five tasks below are the user-mandated breakdown (locked, in order); they intentionally exceed the usual 2–3-task plan sizing.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/skills/efx-studio-paint/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-paint-parity-cache/SKILL.md

Locked laws (verbatim intent, all tasks must honor):
- L1 sampler (non-study tip arm only — imported chips and every surface response's non-study tips; study crops keep alongStretch and sampler rows stay non-study): offset >= 1 → one chip cycle spans offset × (2 × hw); the mask maps once across the first 2×hw of each period (chip never stretched); the remainder of the period is dry; offset = 1 collapses the dry remainder to zero = the shipped expression (and the engine never compiles the offset permutation at 1, so bytes are identical); no sub-1 non-zero values. Sampling / Tip blur / Motion blur behave as today; in stamp mode Sampling and Motion blur are inert, Tip blur still pre-filters the mask.
- L2 stamp mode (offset 0): exactly ONE dab per stroke at first contact (click with no movement still stamps), sampled in the DAB frame (the shipped dab-space tipMask reference at packages/efx-watercolor/src/playground/shaders.ts:1551 — aspect squash, uAxis frame, response roughness threshold; fetched through the tipTap rotation/lens so the uTipBlur mip pre-filter still applies), deposited through the NORMAL dab pipeline (carrier/pickup, film, transparency/edge layer, emboss, surface marker — every brush parameter, first contact's pressure and footprint). Every later dab suppressed while position/travel still advance; the stroke records its full path; replay stamps once identically. Corner span culls do not apply. Paint strokes only (lift shape law untouched).
- L3 storage (per brush, per stroke): dedicated optional payload field `tipOffset?: number` (integer, absent = 1) beside textureId/textureRotation; written by the record-time snapshot ONLY for a surface bristle response with value !== 1. Live value is a per-response session value (aquarelleTipOffset signal) captured/restored with params/textureId in the brush-response and tool memory entries. NOT in AquarelleToolOverrides, NOT in SolidTuning, NOT in catalog.json.
- L4 payload plumbing: payload/codec.ts JSON validation (integer 0..16); AQTL scriptTimelineCodec.ts gains a presence byte + value AFTER the last marker (tipStrokeAnchored; never in the flags byte; follow the marker-count law — an 11th marker bumps the version); studioScriptSnapshotCodec.ts round-trips it (via embedded AQTL); buildBrushForStroke takes it on BrushStrokeOptions and sets Brush.tipOffset (absent = 1), paint only; the bake adapter passes the recorded payload value; the live layer passes the live value.
- L5 UI: full row "Tip offset" with the brush response settings — BrushResponsePanel beside the response multipliers, plus the Medium panel block for the brush module; SliderStepper studioBar, min 0, max 16, step 1, precision 0. Never in Render.
- L6 Render persistence: EfxPaintDocument.solidTuning?: SolidTuning (optional-additive light/paperSeed law: factory never writes; parser fail-closed on the exact key set; one revision term; ONE store writer setDocumentSolidTuning mirroring setDocumentLight with SOLID_TUNING_BANDS clamps; per-gesture coalescer + ONE ledger entry; document is the authority). AquarelleAdapterOptions.solidTuning applied ONCE before the first applyStroke via engine.setSolidTuning (never on an injected live-seed engine), forwarded through bakeAquarelleEventsToFrame / applyAquarelleEventsToKey / RotoRevealRenderInput, resolved from the document at every call site (Apply port, the 2 lift-erase recoveries, the 2 store reveal/create bakes). Live mirror hydrated from the document at Studio mount and after undo/redo; Render rows and Medium panel rows all write through the document. The tuning signature joins getContentSignature and the coordinator cache term beside lightCacheTerm; commit requests the single-flight relight; syncBackgroundSettingsFromDocument re-hydrates and relights on undo/redo.
- L7 identity/parity gates: offset 0 and 1 exact, byte-identical vs the probe suite; a stamp-mode stroke bakes identically live and committed; a non-default Render tuning survives project reopen and re-render.

Out of scope (locked): no catalog.json / Rust / CLI schema change; no change to the 8 multipliers or their bands; no study-arm or alongStretch change; no stretch of the chip; no fade at gap edges (UAT decides); no non-zero Studio default (ships at 1); no document version bump.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Package sampler — Tip offset law, stamp mode, probe rows</name>
  <files>packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/brushBridge.ts, packages/efx-watercolor/src/playground/brushBridge.test.ts, packages/efx-watercolor/src/playground/index.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/surfaceLaw.test.ts (NEW file), packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/engineTipOffset.test.ts (NEW file), packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/tipLaw.mjs</files>
  <behavior>
    - buildBrushForStroke normalizes tipOffset to an integer 0..16 (anything else → 1) and writes Brush.tipOffset only when the normalized value differs from 1; brushTipCacheKey is unaffected.
    - isSurfaceBristleResponseId (brushId form, exported from the package root) is true for the seven surface ids and false for pen and unknown ids.
    - gatherProgram selects the shipped surface programs at offset 1, the offset permutation at 0/N, and composes the corner fade on top only when the live corner dose > 0.
    - A scripted paint stroke on a surface bristle response at offset 0 emits exactly one dab; s.travelled and the stroke position still advance through every later segment, catch-up and end-cap.
    - Offset N tiles one chip cycle per N diameters with a dry remainder; offset 1 output is byte-identical to the shipped engine.
  </behavior>
  <action>
    Package sampler, end to end, one tracer through every layer this quick touches (bridge → shader permutation → engine bind/selection → dab suppression → probe).

    brushes.ts: add `tipOffset?: number` to Brush beside textureId/textureRotation — a shader-uniform field, explicitly NOT part of brushTipCacheKey (the tip bytes never change); document 0 = stamp mode, absent = 1.

    brushBridge.ts: add `tipOffset?: number` to BrushStrokeOptions; add a local normalizer (finite number, trunc, integer 0..16, else 1); in buildBrushForStroke set `tipOffset` on the returned brush only when the normalized value is not 1 (conditional spread, so every existing brush object keeps its exact pre-change shape and offset-1 output stays byte-identical). Both the no-overrides and overrides return paths carry it. Per L4 this is paint-path only — lift callers simply never pass it.

    Also in brushBridge.ts: add the brushId-form record predicate `isSurfaceBristleResponseId(brushId: string)` beside isTexturedBristleResponse — `isSurfaceBristleResponse(presetFor(brushId))` (the package predicate takes a brush OBJECT and is not exported from the package root; the app's record gate needs the brushId signature the app can import). Export it from playground/index.ts beside isTexturedBristleResponse. Unknown ids resolve through presetFor to 'round', which is not a surface response — false.

    shaders.ts (the delicate part): do NOT edit the shipped STUDY_TIP_MASK text or BRISTLE_GATHER_SURFACE bytes — adding inert text shifts driver codegen ~1 LSB and breaks byte identity. Build NEW permutations beside them:
    (a) Declare uTipOffset only in an offset uniform preamble (the TIP_CORNER_FADE_UNIFORMS precedent), never in SOLID_GATHER_UNIFORMS.
    (b) STUDY_TIP_MASK_OFFSET = the corner-preamble pattern applied to a copy of STUDY_TIP_MASK whose non-study arm (the branch after `uTipStudyRibbon`, never the study crop) gains two things: (1) the offset period mapping — one chip cycle spans `uTipOffset * 2 * hw` px; inside each cycle the mask maps once across the first `2 * hw` using the shipped along coordinate expression, and the rest of the cycle returns zero coverage (dry floor); at offset 1 that remainder is empty and the expression reduces to the shipped `alongPx / (2*hw) + 0.5` mapping; (2) at the top of the non-study arm, the stamp branch: when `uTipOffset < 0.5`, sample the FULL tip in the DAB frame — p = uv − uPoint, p.x *= uSheetAspect, q = (dot(p, uAxis), dot(p, perp)) / uRadius, q.y /= max(uTipAspect, 1e-3), fetch through the tipTap rotation/lens (so uTipBlur's mip bias pre-filters; Sampling and Motion blur are inert) and threshold smoothstep(uRough * 0.45, + 0.5). The stamp branch returns before the span/corner culls (no arc union). Keep the non-study arm's single `float th = uRough * 0.45;` literal as the corner patch anchor — return the stamp branch's smoothstep inline with a different literal form, or apply the corner patch first and then insert the stamp branch — and verify the composed offset+corner text carries the fade body only in the offset arm.
    (c) STUDY_TIP_MASK_OFFSET_CORNER = the existing corner substitution (TIP_CORNER_FADE_BODY at the `float th` anchor) applied to STUDY_TIP_MASK_OFFSET.
    (d) bristleGatherSource gains an `offset` flag selecting these bodies; thread it through the same FIVE surface exports (Deposit / Cover / Relief / CoverLayer / Marker) as new named siblings (SurfaceOffsetFS / SurfaceOffsetCornerFS) beside the shipped and corner exports. The offset set MUST compile in bake engines (stamp mode bakes); the offset+corner set stays live-only like the corner set (its dose is live-only).

    Engine.ts: read the brush value as `this.brush.tipOffset ?? 1`. Add lazy caches for the five offset programs and the five offset+corner programs (mirror warmCornerSurfaceGather). gatherProgram for isSurfaceBristleResponse: offset !== 1 → offset set, composed with the corner set when tipCornerFade > 0; offset === 1 → the existing corner/shipped selection unchanged. Bind uTipOffset every gather draw with the shipped one-binder pattern (null locations in programs that do not declare it are ignored). Stamp-mode suppression: in the ONE dab-emission path, when the active brush is a surface bristle response with tipOffset exactly 0, only the existing first-contact dab in processInput (!s.started branch) stamps; every later emission from trace (segment subdivision, catch-up, end-cap) is skipped while s.travelled and s.x/s.y still advance; force holdTail false in stamp mode so the look-ahead queue never holds; the held flush then has nothing to stamp. Do not gate non-surface responses or lift.

    Probe (packages/efx-watercolor/probe/medium-engine): run.mjs gains `--tip-offset <0..16>` (validated; default = absent = shipped), threaded into the page; probe.ts reads it (mirror readTipLaw) and passes tipOffset into every buildBrushForStroke call used by the bristle-tip / solid scenarios' stroke engine projection. tipLaw.mjs adds declared offset rows with their bars BEFORE capture, never revised to fit: offset-0 stamp-once (exactly one impression, travel advances, two identical captures compare exit 0); offset-1 identity vs the committed shipped captures through compare.mjs; offset-2 and offset-4 period rows (impression period = N diameters, dry remainder present, footprint unchanged) — echo the operand and the resolved period in the report like the existing bars.

    Pins: brushBridge.test.ts (normalizer, conditional presence, absent = 1, cache key unchanged; isSurfaceBristleResponseId true for every surface id, false for pen and unknown ids); surfaceLaw.test.ts — NEW file (it was deleted in 924c07f5d; recreate it here carrying ONLY the offset surface-law pins: selection at 1/0/N, corner composition, uTipOffset declared only in offset variants, stamp branch text only in the offset permutation); solidMotif.test.ts (one motif per path/size/direction preserved at offset N; stamp mode yields one impression); new engineTipOffset.test.ts (scripted-feed stamp-once + travel/position advance + hold disabled + non-surface responses unaffected).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor build && pnpm --dir packages/efx-watercolor exec vitest run src/playground/surfaceLaw.test.ts src/playground/solidMotif.test.ts src/playground/brushBridge.test.ts src/playground/engineTipOffset.test.ts && node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs</automated>
  </verify>
  <done>Offset 0/1/2/4 probe rows pass their declared bars; offset-1 and shipped-identity captures compare exit 0 against committed baselines; a stamp-mode scripted stroke emits exactly one dab and bakes byte-identically on repeat; buffer/bristle tests green; no shipped surface program bytes changed; isSurfaceBristleResponseId is exported from the package root; the new surfaceLaw.test.ts and engineTipOffset.test.ts exist and pass.</done>
  <beads-id>auto</beads-id>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Record path — payload, AQTL v7, snapshot, per-response memory, UI row</name>
  <files>packages/efx-watercolor/src/payload/toStudioStroke.ts, packages/efx-watercolor/src/payload/codec.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.ts, app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts, app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts, app/src/components/physic-paint/view/vectorPathHandles.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/engine/VectorPathOverlay.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts, app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts, app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts, app/src/components/physic-paint/view/BrushResponsePanel.tsx, app/src/components/physic-paint/view/BrushResponsePanel.test.ts, app/src/components/physic-paint/view/MediumSettingsPanel.tsx, app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx, app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts</files>
  <behavior>
    - AquarelleStrokePayload and AquarelleStroke carry an optional integer tipOffset 0..16; toStudioStroke spreads it only when present and the tool is not lift.
    - payload codec rejects a present tipOffset that is not an integer inside 0..16 (absent is valid).
    - AQTL round-trips a recorded tipOffset (presence + value after the tipStrokeAnchored marker); v3..v6 files decode with the field absent and re-encode unstyled; a v7 file with a corrupt value is refused, not coerced.
    - A surface bristle response — isSurfaceBristleResponseId(snap.brushId) — at value !== 1 records tipOffset; the value survives response/tool switches through the memory entries and a restore.
    - Every copy/duplicate rebuild carries a present tipOffset beside its texture markers: aquarelleStrokeFromScriptEvent and cloneAquarelleStrokeForDuplicate copy it conditionally; absent stays absent; the vector-commit record carries it through buildVectorStroke.
    - A saved Roto script that carries a tipOffset outside integer 0..16 is refused at load with engine.tipOffset named; absent remains valid.
  </behavior>
  <action>
    Storage + record plumbing (L3/L4/L5). Trace every seam against the existing textureId/textureRotation/tipStrokeAnchored precedent; do not add a second convention.

    toStudioStroke.ts: add `tipOffset?: number` to AquarelleStrokePayload and to the runtime AquarelleStroke. In toStudioStroke spread it conditionally beside textureId/textureRotation: only when `s.tipOffset !== undefined` and `s.tool !== 'lift'` — absent stays absent (byte-identity law for every pre-change stroke).

    payload/codec.ts: in the stroke-shape validation, when tipOffset is present it must be an integer inside 0..16 (follow the fail-closed style of the other optional fields; absent remains valid). cloneStrokeForWire already spreads engine fields, so no second path.

    physicsPaintRotoScriptSchema.ts: isEnginePayloadAquarelleStroke duplicates the payload stroke-shape rules for a saved Roto script that can reach this guard without ever calling the codec — add the matching present-rule for tipOffset (typeof number, Number.isInteger, 0..16; absent valid) beside the textureRotation rule, and name `engine.tipOffset` in describeEngineRefusal (the same one-line member pattern as engine.textureRotation). Pin both in physicsPaintRotoScriptSchema.test.ts: 0/2/16 valid, 1.5/-1/17/'2' refused, absent valid.

    scriptTimelineCodec.ts (AQTL): bump SCRIPT_TIMELINE_BINARY_VERSION to 7 and add 7 to SCRIPT_TIMELINE_BINARY_READ_VERSIONS. Add an 11th marker AFTER the tipStrokeAnchored presence byte: u8 presence, then u8 value when present — never in the flags byte. Document the marker-count law in the header comments (lines ~43–110) beside the tipStrokeAnchored entry: an 11th marker bumps the format, not claims a value. Encoder: fail('invalid-value') on a non-integer or out-of-range value; absent writes presence 0. Decoder: gate the read on `version >= 7`, rebuild the engine with the conditional spread so a plain stroke never gains a `tipOffset: undefined` residue. Decode v3..v6 unchanged.

    studioScriptSnapshotCodec: the AQTL body is embedded; verify with a round-trip test that tipOffset survives SNP1 encode/decode (no code change expected — if the field list is enumerated anywhere in the snapshot codec, extend it).

    aquarelleRecordState.ts: add `aquarelleTipOffset = signal<number>(1)` and `setAquarelleTipOffset(value)` — integer 0..16 (trunc; non-finite → 1), compare-then-write, beside aquarelleSolidTuning. Extend BOTH memory entry shapes (AquarelleResponseMemoryEntry, AquarelleToolMemoryEntry) with tipOffset and its capture/equal/restore functions, exactly like textureId — a response that never set it restores 1. Snapshot + payload: in snapshotAquarelleRecord and buildAquarelleStrokePayload include tipOffset only when `isSurfaceBristleResponseId(brushId)` (the brushBridge brushId-form predicate Task 1 adds and the package root exports) is true AND the value !== 1 (the L3 record gate; never a medium check). Add the field to restoreAquarelleRecordTimeline (AquarelleStroke rebuild) and getRecordedAquarellePayload with the same conditional spread.

    AquarelleCanvasLayer.tsx: pass `tipOffset: aquarelleTipOffset.value` on the live buildBrushForStroke call; in the onStrokeEnd record literal spread tipOffset under the same gate as the snapshot (isSurfaceBristleResponseId(brushId), value !== 1, tool !== lift). The vector-commit path is NOT a literal in this file — the stroke is built by buildVectorStroke (view/vectorPathHandles.ts, called here ~716): add `tipOffset?: number` to VectorStrokeSource and copy it conditionally inside the builder beside tipStrokeAnchored (so absent stays absent and the builder's shape law holds), and pass `tipOffset: aquarelleTipOffset.value` under the same gate in this layer's buildVectorStroke source literal.

    Copy/duplicate seams — every rebuild of a recorded stroke carries the full recorded marker set: physicsPaintRotoDuplicateScript.ts's aquarelleStrokeFromScriptEvent gains the conditional tipOffset spread beside its tipStrokeAnchored spread (the rebuild behind copyAquarelleScriptToFrame — the ONE seam behind Duplicate / +Key / Apply-paste), and aquarelleStrokeSelection.ts's cloneAquarelleStrokeForDuplicate gains the same beside its tipStrokeAnchored spread. translateClonedAquarelleStroke already spreads `...clone`, so the Alt+drag translate path needs no change.

    UI (L5): BrushResponsePanel gains a full-width "Tip offset" row beside the multipliers — SliderStepper studioBar, min 0, max 16, step 1, precision 0, value from aquarelleTipOffset, onChange setAquarelleTipOffset. MediumSettingsPanel gains the same row (a dedicated row, NOT a TuningRow — tipOffset is not a SolidTuning field) grouped with the sampler rows. Never in RightPanelLightTab.

    Pins to update/add: scriptTimelineCodec.test.ts (new marker round-trip, v6 absence, corrupt value refusal, absent key-set), studioScriptSnapshotCodec.test.ts (round-trip), aquarelleRecordState.sessionMemory.test.ts (capture/restore beside textureId, default 1), aquarelleRecordState.reopenTexture.test.ts (restore path), physicsPaintRotoScriptSchema.test.ts (the load guard: valid 0/2/16, refused 1.5/-1/17/'2', absent valid, engine.tipOffset named), physicsPaintRotoDuplicateScript.test.ts (a source event carrying tipOffset 0 and 2..16 copies it; absent stays absent), aquarelleStrokeSelection.clone.test.ts (the clone carries a present tipOffset; absent stays absent), VectorPathOverlay.test.ts (a gated vector commit carries tipOffset; an untextured/non-surface response does not), BrushResponsePanel.test.ts (row band + write), MediumSettingsPanel.test.tsx (the new row), and the source-scan expectations in physicsPaintRightPanelPaperSingleHome.test.ts only if the panel's signal read shape changes (it should not in this task).
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/view/BrushResponsePanel.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts</automated>
  </verify>
  <done>AQTL v7 round-trips tipOffset and still decodes v3–v6; a corrupt value is refused by the codec AND by the saved-Roto-script guard (engine.tipOffset named); the record gate (isSurfaceBristleResponseId) writes the field only for surface bristle responses at value !== 1; the duplicate copy seam, the selection clone seam and the vector-commit record all carry a present value and keep absent absent; the memory restore returns the response's own value and 1 by default; both panels show the 0..16 integer row; no pre-change stroke bytes move.</done>
  <reversibility rating="costly">The AQTL version bump is a forward-only script-format change (project no-backward-compat law); it is mandated and settled by L4, so no new checkpoint.</reversibility>
  <beads-id>auto</beads-id>
</task>

<task type="auto">
  <name>Task 3: Bakes — adapter offset + SolidTuning pass-through, replay parity</name>
  <files>packages/efx-watercolor/src/adapter/engineAdapter.ts, packages/efx-watercolor/src/adapter/engineAdapter.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts, app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts</files>
  <action>
    Make every bake consume the recorded offset and the document tuning (L4 bake half + the L6 adapter seam).

    engineAdapter.ts: add `solidTuning?: SolidTuning` to AquarelleAdapterOptions; apply it ONCE beside light/paperSeed — gated `if (!injectedEngine)` and only when supplied — via engine.setSolidTuning before the first applyStroke (the engine setter owns the band clamping and compare-gates its repaint; absent leaves the engine default; never write it onto an injected live-seed engine). In configure(), extend the buildBrushForStroke options with `tipOffset: tool === 'lift' ? undefined : payload.tipOffset` — payload = stroke.engine (AquarelleStrokePayload) is the ONE recorded carrier in this path (StudioStroke<P>.engine is the payload; the host StudioStroke itself has no tipOffset field at HEAD), so the law's `payload.tipOffset ?? stroke.tipOffset` collapses to the payload read; a lift never carries it.

    physicsPaintRotoPlayScriptController.ts: thread `solidTuning?: SolidTuning` through bakeAquarelleEventsToFrame input and pass it to createDefaultAquarelleAdapter (add it as the sixth parameter beside holdWet and forward into createAquarelleEngineAdapter options); applyAquarelleEventsToKey gains the same optional input and forwards it unchanged to the bake (plain pass-through — no resolution, no default, no second copy, mirroring light/paperSeed). The in-memory fallback projection must also carry the recorded offset: aquarelleEventsFromScript's project() copies `stored.tipOffset` with the same conditional spread as its textureId/textureRotation/tipStrokeAnchored spreads (the persisted-first branch already carries it through the script schema's engine spread; the fallback is the exposed seam, and it feeds the PlayScript bake plus the reveal tail/run scriptEvents).

    physicsPaintRotoPlayScriptRenderer.ts: RotoRevealRenderInput gains `solidTuning?: SolidTuning`; the reveal adapter creation passes it beside light/paperSeed.

    Tests: engineAdapter.test.ts (configure passes the payload tipOffset to the brush; lift drops it; injected engines receive no tuning write and a supplied tuning reaches setSolidTuning exactly once); physicsPaintRotoPlayScriptApplyBake.test.ts (an offset-0 recorded stroke bakes to exactly ONE impression and a second bake is byte-identical; an offset-2 stroke tiles at the probe's period; an in-memory-fallback script with no persisted aquarelleEvents replays the recorded tipOffset from the recorded payload — the projection seam pin; live path uses the same sampler); controller.bake.test.ts and renderer.test.ts (solidTuning forwarded untouched to the adapter options). Use the existing adapter/probe doubles; never a second engine.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/adapter/engineAdapter.test.ts && pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts</automated>
  </verify>
  <done>A recorded stamp-mode stroke bakes one impression on every path and a re-bake is byte-identical; an offset-N stroke bakes the probe's tiling; the PlayScript in-memory fallback replays the recorded spacing exactly like the persisted-first branch; the adapter applies the supplied SolidTuning once on constructed engines and never on injected ones; Apply/reveal/controller tests green.</done>
  <beads-id>auto</beads-id>
</task>

<task type="auto" tdd="true">
  <name>Task 4: Render persistence — document SolidTuning, ONE writer, relight, hydration, all call sites</name>
  <files>app/src/efx-paint/document/efxPaintDocument.ts, app/src/efx-paint/document/efxPaintDocumentParsers.ts, app/src/efx-paint/document/efxPaintDocumentRevision.ts, app/src/efx-paint/document/paintDocumentSolidTuning.test.ts, app/src/efx-paint/document/efxPaintDocumentParsers.test.ts, app/src/efx-paint/document/efxPaintDocumentRevision.test.ts, app/src/stores/efxPaintStore.ts, app/src/stores/physicPaintStore.ts, app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts, app/src/components/physic-paint/engine/documentLightGesture.ts, app/src/components/physic-paint/engine/documentLightGesture.test.ts, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts, app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts, app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts, app/src/components/physic-paint/view/RightPanelLightTab.tsx, app/src/components/physic-paint/view/MediumSettingsPanel.tsx, app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx, app/src/components/physic-paint/view/RightPanelSettingsTab.tsx, app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx, app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx, app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts</files>
  <behavior>
    - A document with a non-default solidTuning re-encodes it unchanged; a document without it encodes exactly as before (no manufactured default).
    - The parser refuses a present solidTuning with unknown/missing members or out-of-band/non-finite values; undefined is the only absence.
    - One gesture of tuning edits produces exactly ONE ledger entry, ONE documentRevision bump, and ONE relight request; an unchanged write is a no-op.
    - After undo/redo or reopen, the live mirror and every subsequent bake carry the document's tuning.
  </behavior>
  <action>
    Implement L6 exactly as the light migration (Phase 64-05/64-21) did for LightSettings; mirror its seams rather than inventing new ones.

    Document model: efxPaintDocument.ts adds `readonly solidTuning?: SolidTuning` (type-only import; export a PaintDocumentSolidTuning alias beside PaintDocumentLight). Factory untouched.

    Parser: efxPaintDocumentParsers.ts adds 'solidTuning' to DOCUMENT_KEYS and the unknown-members message; new normalizeDocumentSolidTuning mirroring normalizeDocumentLight — undefined stays absent; a plain record with EXACTLY the SOLID_TUNING keys (derive the set from DEFAULT_SOLID_TUNING) and every field a finite number inside its SOLID_TUNING_BANDS range; else throw; return a frozen record; conditional spread into the parsed document. Import DEFAULT_SOLID_TUNING and SOLID_TUNING_BANDS from @efxlab/efx-watercolor (the store already imports DEFAULT_LIGHT from that root).

    Revision: efxPaintDocumentRevision.ts adds a tuningTerm in encodeValidatedEfxPaintDocumentContent beside lightTerm — absent contributes NO term; present encodes each field canonically in a fixed key order, so a tuning change rotates the revision and every derived cache key, and an untouched document encodes exactly as before.

    Store (efxPaintStore.ts): add 'set-document-solid-tuning' to BackgroundEditOperationKind; add setDocumentSolidTuning(layerId, patch: Partial<SolidTuning>) mirroring setDocumentLight — resolve over `document.solidTuning ?? DEFAULT_SOLID_TUNING`, clamp each patched field into its SOLID_TUNING_BANDS [min, max] with a finite fallback to the default's field, freeze, canonical-revision idempotence compare, single documentRevision bump, single _notifyChange, descriptor {operationId, operationKind, before, after}; a no-op returns a null descriptor; absent document fails closed. The store file physicPaintStore.ts's two renderRotoRevealFrames call sites (~2473 creation bake, ~2680 tail bake) add `solidTuning: document.solidTuning` beside light/paperSeed.

    Studio (PhysicsPaintStudio.tsx): add `documentSolidTuning()` resolving the active layer's document (undefined allowed). Extend getContentSignature with `solidTuningSignature(documentSolidTuning())`. Apply port (~2262) and the two lift-erase recoveries (~8397, ~8739) pass `solidTuning: documentSolidTuning()`. Add writeDocumentSolidTuning/handleDocumentSolidTuningChange/handleDocumentSolidTuningCommit mirroring the light handlers: change writes setDocumentSolidTuning and immediately mirrors setAquarelleSolidTuning(patch) for the live engine + cursor; commit coalesces the parked descriptor with coalesceTuningGesture, records ONE rotoMoveHistory.recordBackgroundEdit, and requests committedFrameRelight.request(). The relight bake path (applyAquarelleTimeline through applyAquarelleEventsToKey) now carries the document tuning; advance the tuning-sync signature only after a real bake (mirror lastSyncedLightSignatureRef). Extend syncBackgroundSettingsFromDocument: hydrate the mirror from the document on the first call (no relight) and, on any later call (undo/redo/document switch) where the tuning signature differs, re-hydrate the mirror AND request the single-flight relight — the existing light diff keeps its behavior. Right-panel props factory passes solidTuning (the live mirror value) + the two handlers beside light.

    Geometry/coalescer: physicsPaintStudioSettings.ts adds solidTuningSignature(tuning | undefined) beside lightSignature — 'default' when absent or equal to DEFAULT_SOLID_TUNING, else a canonical per-field term. documentLightGesture.ts adds coalesceTuningGesture(first, after) with the same null/equality law via solidTuningSignature (same descriptor shape; reuse the BackgroundEditDescriptor type).

    Coordinator: useRotoFramePersistenceCoordinator.ts adds getDocumentSolidTuning to RotoPersistenceInput and tuningCacheTerm(tuning) beside lightCacheTerm; include it in recordsAsRuntimeFrames' cacheRevision and the accepted-frame cacheRevision (all three lightCacheTerm sites get the tuning sibling).

    UI write-through: RightPanelLightTab's four "Brush & tip" rows (Pressure size / Tip blur / Sampling / Motion blur) stop calling setAquarelleSolidTuning and call new props onSolidTuningChange/onSolidTuningCommit (the panels render from the solidTuning prop). MediumSettingsPanel's ten tuning rows likewise move from direct signal writes to the same two props (keep reading the value from the passed bag, not the signal). Thread `solidTuning`, `onSolidTuningChange`, `onSolidTuningCommit` through RightPanelSettingsTab, PhysicsPaintRightPanel and PhysicsPaintDetachedTabModal (whose RightPanelLightTab rendering must forward them) — mirror exactly how light/onLightChange/onLightCommit travel today. Tip offset stays signal-driven (it is a brush parameter, task 2) and never appears in Render.

    Tests: new paintDocumentSolidTuning.test.ts mirroring paintDocumentLight.test.ts (absent-additive, exact-member fail-closed, round-trip, revision rotation); efxPaintDocumentParsers.test.ts and efxPaintDocumentRevision.test.ts additions; PhysicsPaintStudio.test.ts + useRotoPhysicalEditHistory.test.ts writer pins (one writer, one ledger entry per gesture, undo restores value and pixels via the relight request, no-op unchanged); documentLightGesture.test.ts coalescer twin; MediumSettingsPanel.test.tsx and physicsPaintRightPanelPaperSingleHome.test.ts updated for the prop-driven rows; coordinator cache-term test coverage through the existing persistence tests.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/efx-paint/document/paintDocumentSolidTuning.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts src/efx-paint/document/efxPaintDocumentRevision.test.ts src/components/physic-paint/engine/documentLightGesture.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts</automated>
  </verify>
  <done>A non-default tuning persists, reopens, survives undo/redo and re-render; every bake resolves it from the document; one gesture = one ledger entry + one revision bump + one relight; absent stays absent so untouched documents keep byte-identical encodings; no Render row writes session-only state.</done>
  <beads-id>auto</beads-id>
</task>

<task type="auto">
  <name>Task 5: Skills + SUMMARY — Tip offset law and the Render/Brush audit table</name>
  <files>.claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-parity-cache/SKILL.md, .planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md</files>
  <action>
    Document the shipped laws where future work will look for them.

    .claude/skills/efx-paint-solid-bristle/SKILL.md: extend the sampler paragraph with the Tip offset law — per-response integer 0..16 recorded per stroke for surface bristle responses only; 0 = stamp mode (one full-tip dab sampled in the dab frame, every later dab suppressed while travel advances, paint only); 1 = shipped law and byte-identical; N = one chip cycle per N diameters with a dry remainder, chip never stretched, study crops and alongStretch untouched; Sampling/Motion blur inert in stamp mode, Tip blur still pre-filters. Add the offset gather permutations to the corner/permutation paragraph (offset set bakes; offset+corner set stays live-only) and a seams-row/file mention plus the probe gate line (tipLaw.mjs offset rows).

    .claude/skills/efx-paint-parity-cache/SKILL.md: one-paragraph addition — every bake adapter now receives the document's SolidTuning (applied once before the first stroke, never on an injected live-seed engine), resolved from the document at every Apply/reveal/recovery call site; add solidTuning to the bake-related seam list where light/paperSeed are named.

    SUMMARY (261213-tpo-SUMMARY.md): standard GSD summary plus a mandatory audit table with two sections — (1) every Render-tab parameter (Azimuth, Elevation, Intensity, Pressure size, Tip blur, Sampling, Motion blur, plus the Medium panel's ten Surface law / Study sampler / Paper terms rows): parameter → project state (document.solidTuning or light) → the play/render consumer that reads it; (2) every Brush-tab parameter (Size, the 8 response multipliers, textureId, textureRotation, tipStrokeAnchored, and the new Tip offset): parameter → per-stroke record field → the replay paths that consume it (Apply, PlayScript bake including the in-memory fallback projection, reveal, lift-erase recovery, and the Duplicate / +Key / Apply-paste copy seams). Mark the five UAT rows PENDING — never claim them passed. Record gates run, deviations (including the adapter fallback resolution in Task 3), and any declared seams.
  </action>
  <verify>
    <automated>test -f .planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md && rg -n "Tip offset" .claude/skills/efx-paint-solid-bristle/SKILL.md && rg -n "solidTuning|SolidTuning" .claude/skills/efx-paint-parity-cache/SKILL.md</automated>
  </verify>
  <done>Both skills state the new laws with their seams and gates; the SUMMARY audit table covers every Render and Brush parameter with its project/record carrier and consumer, and lists the UAT rows as PENDING.</done>
  <beads-id>auto</beads-id>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| project file → payload JSON / AQTL / SNP1 decoders | recorded strokes are untrusted input on load/reopen |
| project file → document parser | document.solidTuning is untrusted input on load |
| UI patch → store writer → engine uniform | a tampered patch must never reach the shader out of band |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261213-tpo-01 | Tampering | scriptTimelineCodec.ts AQTL v7 tipOffset byte | high | mitigate | Decoder validates presence/value (integer 0..16) and refuses malformed files with the codec's existing error; corrupt values are never coerced; pinned in scriptTimelineCodec.test.ts |
| T-261213-tpo-02 | Tampering | payload/codec.ts stroke JSON tipOffset + saved Roto script carrier | high | mitigate | isStrokeShape rejects a present non-integer/out-of-range value; the saved-Roto-script guard isEnginePayloadAquarelleStroke enforces the same present-rule and names engine.tipOffset in describeEngineRefusal (the schema path never calls the codec); brushBridge independently normalizes to integer 0..16 (defense in depth) |
| T-261213-tpo-03 | Tampering | efxPaintDocumentParsers.ts document solidTuning | medium | mitigate | Fail-closed exact-member record: null is not absence, unknown/missing members throw, every field finite and inside SOLID_TUNING_BANDS; the store writer clamps its input patches; pinned in paintDocumentSolidTuning.test.ts |
| T-261213-tpo-04 | Tampering | Engine uTipOffset uniform from a brush object | low | mitigate | The engine reads brush.tipOffset ?? 1 and the shader treats any value below 0.5 as stamp mode with the period floored at 1; the bridge is the only writer of Brush.tipOffset |
| T-261213-tpo-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependencies are introduced by this quick; package-legitimacy gate is not triggered (no install tasks). Reserved row. |
</threat_model>

<verification>
Run from the checkout root; never watch mode; never start the dev server; no push.

1) Package build (dist tests depend on it):
`pnpm --dir packages/efx-watercolor build`

2) Package law gates:
`pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/surfaceLaw.test.ts src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/tipHeading.test.ts src/playground/engineTipHeading.test.ts src/playground/brushBridge.test.ts src/playground/engineTipOffset.test.ts`

3) Probe bar (offset rows declared in the script):
`node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs`

4) App suites (record state, codecs, adapter/bakes, PlayScript controller/renderer, engine layer, panels, document parsers/store):
`pnpm --dir app exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.test.ts src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts src/components/physic-paint/view/BrushResponsePanel.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/engine/documentLightGesture.test.ts src/components/physic-paint/engine/committedFrameRelight.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts src/efx-paint/document/paintDocumentSolidTuning.test.ts src/efx-paint/document/efxPaintDocumentParsers.test.ts src/efx-paint/document/efxPaintDocumentRevision.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts`

5) Typecheck:
`pnpm --dir app run typecheck`

Checkpoint notes: API coverage — every change is additive-optional (Brush.tipOffset, BrushStrokeOptions.tipOffset, payload/runtime tipOffset, AquarelleAdapterOptions.solidTuning, bake/reveal inputs, document.solidTuning); no breaking signature changes, expected detected:false. Assumption-Delta — no research assumptions change (likely no-change). Schema push — skipped (no ORM).

UAT (PENDING — never claimed passed):
- Imported chip: Tip offset 1 = the shipped look; 2 and 4 show wider spacing with the impression size unchanged.
- Tip offset 0: a click stamps one impression; a drag never repeats; a fresh click stamps a second stroke.
- Per-brush offset across response switches; Apply/reveal/reopen replays keep the recorded spacing.
- Render rows persist across reopen, re-render uses them, one re-bake per gesture, Undo restores both value and pixels.
- Artist judges the gap edges at offset > 1 (no fade implemented — UAT decides).
</verification>

<success_criteria>
- Task 1–5 complete with their automated gates green.
- Offset 1 byte-identical to the shipped sampler (probe identity bars compare exit 0); offset 0 stamps exactly once live and on every bake; offset N tiles at N diameters with a dry remainder and an unstretched chip.
- tipOffset round-trips every record/codec/replay path — including the PlayScript in-memory fallback, the saved-Roto-script load guard, and every duplicate/clone copy seam — for surface bristle responses only; lift untouched.
- Render-tab SolidTuning is document state, resolved at every play/render call site, hydrated into the live mirror, with one ledger entry and one relight per gesture and absent-additive encodings.
- All five UAT rows listed as PENDING in the SUMMARY; the audit table covers every Render and Brush parameter with its carrier and consumer.
</success_criteria>

<output>
Create `.planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md` when done. Commits use the conventional-commit scope `261213-tpo`.
</output>
