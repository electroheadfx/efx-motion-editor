---
phase: 261213-tpo-tip-offset-and-render-persistence
verified: 2026-12-13T18:21:23Z
status: human_needed
score: 7/7 must-haves verified
covered_files: [".claude/skills/efx-paint-parity-cache/SKILL.md", ".claude/skills/efx-paint-solid-bristle/SKILL.md", ".planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-PLAN.md", ".planning/quick/261213-tpo-tip-offset-and-render-persistence/261213-tpo-SUMMARY.md", "app/src/components/physic-paint/PhysicsPaintStudio.test.ts", "app/src/components/physic-paint/PhysicsPaintStudio.tsx", "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx", "app/src/components/physic-paint/engine/VectorPathOverlay.test.ts", "app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts", "app/src/components/physic-paint/engine/documentLightGesture.test.ts", "app/src/components/physic-paint/engine/documentLightGesture.ts", "app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts", "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts", "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts", "app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts", "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts", "app/src/components/physic-paint/performance/scriptTimelineCodec.ts", "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts", "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts", "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts", "app/src/components/physic-paint/view/BrushResponsePanel.test.ts", "app/src/components/physic-paint/view/BrushResponsePanel.tsx", "app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx", "app/src/components/physic-paint/view/MediumSettingsPanel.tsx", "app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx", "app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx", "app/src/components/physic-paint/view/PhysicsPaintSettingsModal.tsx", "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx", "app/src/components/physic-paint/view/RightPanelLightTab.tsx", "app/src/components/physic-paint/view/RightPanelSettingsTab.tsx", "app/src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts", "app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts", "app/src/components/physic-paint/view/aquarelleRecordState.ts", "app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts", "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts", "app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts", "app/src/components/physic-paint/view/vectorPathHandles.ts", "app/src/efx-paint/document/efxPaintDocument.ts", "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts", "app/src/efx-paint/document/efxPaintDocumentParsers.ts", "app/src/efx-paint/document/efxPaintDocumentRevision.test.ts", "app/src/efx-paint/document/efxPaintDocumentRevision.ts", "app/src/efx-paint/document/paintDocumentSolidTuning.test.ts", "app/src/stores/efxPaintStore.ts", "app/src/stores/physicPaintStore.ts", "packages/efx-watercolor/probe/medium-engine/probe.ts", "packages/efx-watercolor/probe/medium-engine/run.mjs", "packages/efx-watercolor/probe/medium-engine/tipLaw.mjs", "packages/efx-watercolor/src/adapter/engineAdapter.test.ts", "packages/efx-watercolor/src/adapter/engineAdapter.ts", "packages/efx-watercolor/src/payload/codec.ts", "packages/efx-watercolor/src/payload/toStudioStroke.ts", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/brushBridge.test.ts", "packages/efx-watercolor/src/playground/brushBridge.ts", "packages/efx-watercolor/src/playground/brushes.ts", "packages/efx-watercolor/src/playground/engineTipOffset.test.ts", "packages/efx-watercolor/src/playground/index.ts", "packages/efx-watercolor/src/playground/shaders.ts", "packages/efx-watercolor/src/playground/solidMarker.test.ts", "packages/efx-watercolor/src/playground/solidMotif.test.ts", "packages/efx-watercolor/src/playground/surfaceLaw.test.ts"]
covered_digest: "v4:sha256:ad9eaaad5582c8e6898c2a4c358b87c6d5fecd5ca2bfb5f81718876f0eeb59f6"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "Tip offset 1 probe identity bars compare exit 0 against their committed 2026-12-03 baselines (BAR-IDENTITY tip-law-off-textured / tip-law-off-plain, and BAR-BEAD-GONE s64)"
    addressed_in: "Follow-up quick (deferred-items.md item 1)"
    evidence: "Reproduced at plan base commit 3dd3fb9d6 in a throwaway linked worktree: byte-identical digests on every shared probe cell (off-textured 04435d93, off-plain a6d24b64, paper digests identical, ladder cells identical, 2145f170 for both s64 arms) and the exact same 3 failures. The divergence is baseline/environment paper-rendering drift since 2026-12-03, not a regression of this quick; offset-1 output is byte-identical to the shipped sampler at HEAD."
human_verification:
  - test: "Imported chip: set Tip offset to 1, then 2, then 4 on a surface bristle tool and paint the same zig-zag."
    expected: "Offset 1 reproduces the shipped look; 2 and 4 show wider spacing between impressions with the impression size unchanged (chip never stretched)."
    why_human: "Visual character of the painted result (chip shape, gap dryness) is a judgment call; the probe pins geometry, not the artist's look."
  - test: "Tip offset 0: click once on the canvas, then drag, then click again."
    expected: "A click stamps one impression; a drag never repeats the impression; a fresh click stamps a second stroke."
    why_human: "Live input cadence and perceived stamping are interactive behavior; automated tests pin the engine contract, not the live feel."
  - test: "Set different Tip offsets per brush response, switch responses/tools back and forth, then replay via Apply, reveal and project reopen."
    expected: "Each response keeps its offset across switches; Apply/reveal/reopen replays keep the recorded spacing exactly as painted."
    why_human: "Cross-surface session memory and replay parity are only observable in the running Studio."
  - test: "Change Render-tab rows (e.g. Azimuth, Tip blur, Motion blur), reopen the project, re-render, and Undo."
    expected: "Rows persist across reopen; re-render uses them; one re-bake per gesture; Undo restores both the values and the pixels."
    why_human: "Persistence + undo pixel restoration is a live document round-trip; unit tests pin the store contract, not the visible relight."
  - test: "Artist judges the gap edges at offset > 1."
    expected: "The artist decides whether hard gap edges are acceptable (no fade was implemented by design)."
    why_human: "Explicitly deferred to human aesthetic judgment in the plan."
---

# Phase 261213-tpo: Tip offset (sample spacing) + Render-tab parameters are project state Verification Report

**Phase Goal:** Deliver quick 261213-tpo: a per-response "Tip offset" brush parameter (integer 0..16; 0 = stamp mode, 1 = shipped law, N = N-diameter impression spacing with dry gaps, chip never stretched; recorded per stroke only for surface bristle responses), and make the ONE Render-tab SolidTuning bag project state that every play/render bake resolves from the paint document instead of session memory.
**Verified:** 2026-12-13T18:21:23Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | Tip offset 0 (stamp mode) leaves exactly ONE full-footprint impression per paint stroke — click stamps, drag never repeats, every bake (Apply, PlayScript, reveal, lift-erase recovery) stamps the same single impression; the recorded stroke keeps its full path | ✓ VERIFIED | `Engine.ts`: `stampMode = surfaceStroke && (this.brush.tipOffset ?? 1) === 0` (4035) forces hold off (4047) and suppresses every trace emission via `else if (!stampMode)` at 4228/4252 while `s.travelled`/`s.x`/`s.y` advance; the first-contact dab in `processInput` (3723) is stamp-ungated; `stampDistPx = max(alongPx, r·dh·1.35)` (5324–5327) deposits the single stamp through the §5.4 landing ramp. Behavioral pins in `engineTipOffset.test.ts` (stamp-once, travel, hold-off) pass; probe BAR-OFFSET-STAMP PASS: exactly 1 dab, 273.73 px recorded travel, period null. Bakes route through the same `trace`. |
| 2   | Tip offset 1 is byte-identical to the shipped sampler: probe shipped/offset-1 captures compare exit 0 against baselines, so no quiet path, replay, bake or export changes | ✓ VERIFIED | Shipped `STUDY_TIP_MASK` / `BRISTLE_GATHER_SURFACE` bytes untouched (`git diff` empty on those bodies; `surfaceLaw.test.ts` pins study-arm byte identity); offset programs are built only by `.replace()` and `gatherProgram` selects them only when `(this.brush.tipOffset ?? 1) !== 1` (5207–5225); probe in-run digest equality shipped == offset-1 (04435d93 both arms), and every shared probe cell at HEAD is byte-identical to base 3dd3fb9d6. The committed-baseline refresh leg is deferred — environment drift proven pre-existing (see Deferred Items). |
| 3   | Tip offset N (2..16) keeps the chip footprint (never stretched): one impression maps across 2 half-widths, along-stroke period is N diameters, dry paper between impressions | ✓ VERIFIED | `shaders.ts`: `uCycle = fract((alongPx / hw) * 0.5 / uTipOffset)`; `if (uTipOffset > 1.5 && uCycle > 1.0 / uTipOffset) return 0.0`; `u = uCycle * uTipOffset + 0.5` — chip maps once per cycle, dry remainder. Probe BAR-OFFSET-PERIOD PASS: N=2 period 347.16 px == 2×2×86.79 halfW invariant (delta 0.16 px), N=4 694.32 px, duty shares inside declared bands. Pins in `solidMotif.test.ts` (whole-chip once per period, `uCycle * N + 0.5` mapping) and `surfaceLaw.test.ts` pass. |
| 4   | A recorded tipOffset (0 or 2..16) round-trips record → payload JSON → AQTL v7 → SNP1 snapshot → every replay path — including the PlayScript in-memory-fallback projection and every duplicate/clone rebuild copying tipOffset beside textureId/textureRotation/tipStrokeAnchored — each replay stamps/tiles exactly like live (live = committed) | ✓ VERIFIED | `toStudioStroke.ts` carries tipOffset on both shapes (119, 225; spread gated `!== undefined && tool !== 'lift'` at 336); `payload/codec.ts` present-rule integer 0..16 (147–153); AQTL v7 marker in `scriptTimelineCodec.ts` (11th marker, read versions {3,4,5,6,7}, fail-closed invalid-value, v6 compat); fallback projection `physicsPaintRotoPlayScriptController.ts` (4551); duplicate/clone seams in `physicsPaintRotoDuplicateScript.ts` (229), `aquarelleStrokeSelection.ts` (1230), `vectorPathHandles.ts` (131, 1030); schema present-rule (`physicsPaintRotoScriptSchema.ts` 538–543, 647–651). Codec round-trip/refusal/v6-compat, snapshot, schema, duplicate, clone and reopenTexture tests pass (1134/1134 app suite). |
| 5   | The per-response Tip offset is captured and restored with the response's params/textureId on response and tool switches; an absent value means 1 | ✓ VERIFIED | `aquarelleRecordState.ts`: memory entries carry `readonly tipOffset` (772, 789) with capture/equal/restore (851–883, 920–967); `aquarelleTipOffset = signal<number>(1)` (318); restore from timeline (3029–3060); stroke rebuild (3318). `aquarelleRecordState.sessionMemory.test.ts` pins "a memory that never set it restores 1" — passes. |
| 6   | A non-default Render-tab SolidTuning persists in the paint document, is applied once to every bake engine before the first stroke, survives reopen and undo/redo, and rotates the document revision and cache terms exactly once per gesture | ✓ VERIFIED | Document member + fail-closed exact-member parser (`efxPaintDocument.ts` 290; `efxPaintDocumentParsers.ts` 643–671, frozen, bands, null≠absence); canonical revision term (`efxPaintDocumentRevision.ts` 262–282); ONE clamped writer `setDocumentSolidTuning` (`efxPaintStore.ts` 1153–1200, revision-idempotent); gesture coalescer `coalesceTuningGesture` (`documentLightGesture.ts`); applied once pre-first-stroke on constructed engines only (`engineAdapter.ts` 406–408, never injected); `tuningCacheTerm` beside `lightCacheTerm` at all 3 cache-revision sites (`useRotoFramePersistenceCoordinator.ts` 345, 400, 625); mount/undo hydration + single-flight relight (`PhysicsPaintStudio.tsx` 3046–3057, 3124–3171, 6809–6821). Tests pass: paintDocumentSolidTuning, parsers, revision, coordinator, studio settings. |
| 7   | No Render-tab or Medium-panel row writes session-only state: every tuning row writes through the one document writer, and the live mirror stays hydrated from the document for the engine and the cursor ring | ✓ VERIFIED | `RightPanelLightTab.tsx` four Brush & tip rows and `MediumSettingsPanel.tsx` ten tuning rows all go through `onSolidTuningChange`/`onSolidTuningCommit` props — the only `setAquarelleSolidTuning` call sites outside hydration/handlers are the two handler functions in `PhysicsPaintStudio.tsx` (`handleDocumentSolidTuningChange` 3147, `handleDocumentSolidTuningCommit` 3159) which write the document first and mirror the signal; `hydrateSolidTuningFromDocument` re-syncs on mount and on undo/redo (`syncBackgroundSettingsFromDocument` tuning diff 6809–6821). No panel-local session state remains (grep-verified). |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | Tip offset 1 identity bars vs the committed 2026-12-03 baselines (BAR-IDENTITY ×2) and BAR-BEAD-GONE s64 | Follow-up quick (deferred-items.md item 1) | Reproduced at base 3dd3fb9d6 in a throwaway worktree: identical digests on every shared cell and the identical 3 failures. Paper-rendering environment drift since 2026-12-03; re-capturing committed baselines is a deliberate separate act. NOT a regression of this quick — offset-1 output is byte-identical to shipped at HEAD. |

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/brushes.ts` | `Brush.tipOffset` | ✓ VERIFIED | Line 179; documented as NOT part of `brushTipCacheKey`. |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | options + normalization + `isSurfaceBristleResponseId` | ✓ VERIFIED | `normalizeTipOffset` (trunc, <0/>16/non-finite→1), conditional spread only when ≠1, brushId predicate. |
| `packages/efx-watercolor/src/playground/index.ts` | barrel export | ✓ VERIFIED | Line 61. |
| `packages/efx-watercolor/src/playground/shaders.ts` | offset permutations (gap tiling + stamp branch) | ✓ VERIFIED | Period law + stamp branch before the study gate; shipped bytes untouched; 10 FS derivatives selectable via `bristleGatherSource(offset)`. |
| `packages/efx-watercolor/src/playground/Engine.ts` | uniform bind, program selection, dab suppression | ✓ VERIFIED | 4035/4047/4228/4252, gatherProgram 5207–5225, uniform 5358, stampDistPx 5324–5327. |
| `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` | offset 0/1/2+ rows | ✓ VERIFIED | BAR-OFFSET-STAMP / BAR-OFFSET-IDENTITY / BAR-OFFSET-PERIOD all PASS. |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | tipOffset both shapes | ✓ VERIFIED | 119, 225, spread 336 (lift-gated). |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | present-rule + refusal member | ✓ VERIFIED | 538–543, 647–651 (`engine.tipOffset`). |
| `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts` | duplicate copy | ✓ VERIFIED | Line 229 conditional spread. |
| `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` | clone copy | ✓ VERIFIED | Line 1230. |
| `app/src/components/physic-paint/view/vectorPathHandles.ts` | vector-commit record | ✓ VERIFIED | 131, 1030. |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v7 marker | ✓ VERIFIED | Version 7, read set {3,4,5,6,7}, encoder refusal `invalid-value`, decoder `version >= 7` + `value > 16` refusal. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | signal + memory capture/restore | ✓ VERIFIED | 318/321–327, 772–789, 851–883, 920–967, 1569–1572, 1609. |
| `BrushResponsePanel.tsx, MediumSettingsPanel.tsx` | Tip offset row | ✓ VERIFIED | SliderStepper 0..16 (`BrushResponsePanel.tsx` 92–103); dedicated `TipOffsetRow` (`MediumSettingsPanel.tsx` 107–153). |
| `efxPaintDocument.ts + parsers + revision` | solidTuning member | ✓ VERIFIED | Optional-additive member, exact-member fail-closed parse with bands, canonical revision term. |
| `app/src/stores/efxPaintStore.ts` | ONE writer | ✓ VERIFIED | `setDocumentSolidTuning` 1153–1200: resolve over DEFAULT, clamp, freeze, revision idempotence. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | handlers, coalescer, hydration, signature, bake sites | ✓ VERIFIED | 928–930, 1440, 1662, 2311, 3022–3057, 3113–3171, 6809–6821, 8138–8140, 8518, 8861. |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `aquarelleRecordState.ts` | `brushBridge.ts` | payload → adapter → `buildBrushForStroke({tipOffset})` → Engine uniform | WIRED | Signal read at snapshot (1569–1572), payload spread (1609); adapter passes `tipOffset` (466); Engine binds uniform every gather draw (5358). |
| `AquarelleCanvasLayer.tsx` | `Engine.ts` | per-tick brush build → setBrush | WIRED | Live per-tick `tipOffset: aquarelleTipOffset.value` (430); vector-commit spread (736–738); stroke-end record (859–861, lift-gated). |
| `efxPaintDocument.ts` | `engineAdapter.ts` | document.solidTuning → Apply port + 2 reveal bakes + 2 lift-erase recoveries + renderer → options → `setSolidTuning` once pre-first-applyStroke | WIRED | Adapter 406–408 applies once on constructed engines, never injected; call sites: Apply 2311, reveal 2495/2704, renderer 86/180, lift-erase 8518/8861; PlayScript bake input 4282/4317/4423/4453/4479/4495. |
| `efxPaintStore.ts` | `PhysicsPaintStudio.tsx` | descriptor → coalescer → ONE ledger entry + revision bump + single-flight relight | WIRED | Handler commit 3159–3171: `coalesceTuningGesture`, ONE `recordBackgroundEdit`, ONE `committedFrameRelight.request()`; `_notifyChange` single revision bump in the store. |
| `useRotoFramePersistenceCoordinator.ts` | `efxPaintDocumentRevision.ts` | `tuningCacheTerm` beside `lightCacheTerm` | WIRED | Reader 262, term 325, used at all three `buildRotoRealCacheRevision` sites (345, 400, 625). |
| `physicsPaintRotoPlayScriptController.ts` | `toStudioStroke.ts` | in-memory fallback projection copies `stored.tipOffset` conditional spread → bake | WIRED | Line 4551 projection; adapter creation passes payloads through `toStudioStroke`. |
| `physicsPaintRotoDuplicateScript.ts` | `aquarelleStrokeSelection.ts` | both copy a present tipOffset → re-record → Duplicate / +Key / Apply-paste | WIRED | 229 and 1230 conditional spreads; clone/duplicate tests pass. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Tip offset live path | `aquarelleTipOffset` | User control → `setAquarelleTipOffset` (clamped) → signal read per tick | Yes | ✓ FLOWING |
| Tip offset replay path | recorded `tipOffset` | Stroke record → payload JSON / AQTL v7 / SNP1 → replay → `Brush.tipOffset` | Yes | ✓ FLOWING |
| SolidTuning bake path | `document.solidTuning` | `getDocumentSolidTuning()` → adapter option → `engine.setSolidTuning` once → gather uniforms | Yes | ✓ FLOWING |
| SolidTuning cache path | `solidTuningSignature` | document revision term → cache revision → re-bake invalidation | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package builds (dist tests depend on it) | `pnpm --dir packages/efx-watercolor build` | exit 0 | ✓ PASS |
| Package test suite (sampler law, stamp mode, offset pins) | `vitest run` in `packages/efx-watercolor` | 178/178 passed | ✓ PASS |
| Adapter contract (apply-once, never-injected, tipOffset lift-gate) | `vitest run src/adapter/engineAdapter.test.ts` | 48 passed, 8 skipped (pre-existing `describe.skipIf(!gpu)` suites) | ✓ PASS |
| App test suite (codec, memory, snapshot, schema, persistence, seams) | `vitest run` in `app` | 1134/1134 passed | ✓ PASS |
| Typecheck | project typecheck | clean | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| BAR-OFFSET-STAMP | `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs --sweep 261213-tpo` | 1 dab, 273.73 px recorded travel, period null | ✓ PASS |
| BAR-OFFSET-IDENTITY | same | offset-1 digest == freshly rendered shipped digest (04435d93) | ✓ PASS |
| BAR-OFFSET-PERIOD | same | N=2 period 347.16 px (2×2×86.79, delta 0.16 px), N=4 694.32 px, duty shares in bands | ✓ PASS |
| BAR-IDENTITY tip-law-off-textured | same | FAILED vs committed 2026-12-03 baseline (capture 81f45be0/04435d93 vs baseline f69b420b/de9827d4) | FAILED — deferred (pre-existing environment drift, reproduced byte-identically at base 3dd3fb9d6) |
| BAR-IDENTITY tip-law-off-plain | same | FAILED vs committed baseline, same drift class | FAILED — deferred (same proof) |
| BAR-BEAD-GONE s64 | same | FAILED — both law arms render byte-identically (both 2145f170) on this machine | FAILED — deferred (same proof) |

The three failures are NOT caused by this quick: the same probe run at plan base 3dd3fb9d6 in a throwaway linked worktree produced byte-identical digests on every shared cell and the identical 3 failures. All phase-introduced bars (Offset stamp/identity/period) PASS.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| 261213-tpo | 261213-tpo-PLAN.md | Tip offset (sample spacing) + Render-tab parameters as project state reaching every play/render | ✓ SATISFIED (automated legs) | All 7 truths verified; 5 UAT rows intentionally pending as human verification. |

Note: quick task inside the Nov 2026 milestone; no standalone ROADMAP phase or REQUIREMENTS.md entry exists for this id (confirmed absent from `.planning/milestones/v2.1.0-REQUIREMENTS.md`).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No debt markers (TBD/FIXME/XXX) in any of the 67 changed files | — | None |
| `aquarelleRecordState.ts` | — | `AQUARELLE_PLACEHOLDER_MAX_BYTES` constant name | ℹ️ Info | Pre-existing constant (placeholder-stroke byte cap), not a stub |
| `shaders.ts` | — | `return 0.0` in the offset dry-remainder branch | ℹ️ Info | Legitimate shader law (dry paper between impressions), not an empty implementation |

No stubs, no empty implementations, no hardcoded-empty data reaching render, no orphaned wiring found across the changed set.

### Human Verification Required

1. **Imported chip spacing (offset 1 / 2 / 4)**

   **Test:** Set Tip offset to 1, then 2, then 4 on a surface bristle tool and paint the same zig-zag.
   **Expected:** Offset 1 reproduces the shipped look; 2 and 4 show wider spacing with the impression size unchanged.
   **Why human:** The painted look (chip shape, gap dryness) is an artist judgment; the probe pins geometry, not appearance.

2. **Stamp mode (offset 0)**

   **Test:** Click once, drag, then click again.
   **Expected:** One impression per click; a drag never repeats; a fresh click stamps a second stroke.
   **Why human:** Live input cadence is interactive behavior; automated tests pin the engine contract, not the live feel.

3. **Per-brush offset across switches and replays**

   **Test:** Set different Tip offsets per response, switch responses/tools back and forth, then Apply / reveal / reopen.
   **Expected:** Each response keeps its offset across switches; replays keep the recorded spacing.
   **Why human:** Cross-surface session memory and replay parity are only observable in the running Studio.

4. **Render rows persist across reopen, re-render, Undo**

   **Test:** Change Render rows (Azimuth, Tip blur, Motion blur…), reopen the project, re-render, Undo.
   **Expected:** Values persist; re-render uses them; one re-bake per gesture; Undo restores values and pixels.
   **Why human:** Visible relight and undo pixel restoration are live document round-trips.

5. **Artist judges gap edges at offset > 1**

   **Test:** Inspect the dry edges at offsets 2..16.
   **Expected:** The artist decides whether hard gap edges are acceptable (no fade implemented by design).
   **Why human:** Explicitly deferred to aesthetic judgment in the plan.

### Gaps Summary

No gaps. All 7 must-have truths are verified in the codebase with behavioral tests and probe pixels; all 17 artifacts exist substantively and are wired; all 7 key links are connected; data flows from controls/document to every play/render consumer. One deferred item (tipLaw baseline refresh — environment drift proven pre-existing at base 3dd3fb9d6) is out of this quick's scope. Status is `human_needed` solely because the plan's five UAT rows are intentionally pending by design.

---

_Verified: 2026-12-13T18:21:23Z_
_Verifier: Claude (gsd-verifier)_
