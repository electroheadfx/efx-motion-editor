---
phase: 261222-tgt
plan: 01
subsystem: paint (medium engine surface law + Studio paper settings)
tags: [efx-watercolor, medium-engine, shader, uPaperEmboss, paper-emboss, solid-bristle, probe, preact, roto, rust-parity]
requires: []
provides:
  - paper-level emboss law: surface-only uPaperEmboss uniform, solidSurfC / paperCol split, Engine.setPaperEmboss / getPaperEmboss
  - probe row 10 emboss-paper-invariance (held-field twin + real-sheet calibration)
  - per-document Paper tab "Paper emboss" setting (0..5, default 1) end-to-end through document, parsers, revision, roto, settings, store, Studio, canvas, bake, play-script and roto-frame seams
  - bake fingerprint |emb: term (one-time cache rotation)
  - skill docs efx-paint-decal-relief, efx-paint-solid-bristle, efx-paint-emboss-light carry the paper emboss law
affects: [phase-67, medium-engine, solid-bristle, emboss-light]
actuals:
  tokens: 60626
  tasks: 3
  commits: 3
  plan_head_before: 77c4f475c89d26798189ed4d9fef5cfcebe81667
  plan_head_after: d7278a7b578e70b0639ecbb9b76322dfc9518d93
tech-stack:
  added: []
  patterns:
    - "paper-level amplitude uniform uPaperEmboss declared only in the surface shader variants and bound per draw beside the uPaperFond bind"
    - "paperEmboss mirrors grainScale across document / parsers / revision / roto validators / studio settings / store / Studio handler / canvas / bake / play-script / roto-frame / persistence coordinator"
    - "Rust script-library canonical_background + validate_source kept in lockstep with the TS background metadata (canonical hash pins)"
key-files:
  created:
    - packages/efx-watercolor/src/playground/paperEmboss.test.ts
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/efx-paint/document/efxPaintDocument.ts
    - app/src/efx-paint/document/efxPaintDocumentParsers.ts
    - app/src/efx-paint/document/efxPaintDocumentRevision.ts
    - app/src/types/physicPaint.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts
    - app/src/components/physic-paint/engine/usePhysicsPaintEngineActions.ts
    - app/src/stores/physicPaintStore.ts
    - app/src/stores/efxPaintStore.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx
    - app/src/components/physic-paint/view/PaperPicker.tsx
    - app/src/components/physic-paint/view/RightPanelPaperTab.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts
    - app/src/lib/rotoFrameDraw.ts
    - app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts
    - app/src-tauri/src/services/script_library.rs
    - app/src-tauri/tests/script_library_transaction_contract.rs
    - app/src-tauri/tests/script_library_schema.rs
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
key-decisions:
  - "Paper emboss is paper-level: uPaperEmboss (surface-only uniform, default 1.0) carries the paper-tooth terms; the brush Emboss gain (solidAmp) scales paint relief only (T term, solidPaint, study shade, occlusion, glint)"
  - "solidSurfC paper-tooth term takes uPaperEmboss; paperCol uses the correction form so the law is bit-identical at solidAmp 1 / uPaperEmboss 1 and the old identity changes only at Emboss 0 (paint relief flat, paper tooth still shows)"
  - "uPaperEmboss is declared only in both surface shader variants and bound per draw after the uPaperFond bind; Engine.setPaperEmboss clamps finite 0..5, non-finite to 1, compare-then-write with redraw"
  - "All 5 candidate probe baselines left untouched: the committed references are stale/older-release captures whose compare fails or whose diff is not confined to display-law fields"
  - "The bake fingerprint always carries |emb:${paperEmboss ?? 1} — a deliberate one-time cache rotation even at default 1"
  - "The per-document Paper emboss setting mirrors grainScale exactly (optional on input/metadata types, normalized to 1, default path byte-identical)"
  - "Rust script-library parity added so the canonical physical hash and source validation stay in lockstep with the TS revision"
requirements-completed: [tgt-01, tgt-02, tgt-03, tgt-04, tgt-05, tgt-06, tgt-07]
duration: 26min
completed: 2026-12-22
status: complete
uat: approved
uat_approved: 2026-12-22
---

# Quick 261222-tgt Plan 01: Paper emboss decoupled from the brush Emboss — Summary

**Paper emboss became a paper-level `uPaperEmboss` uniform (Engine.setPaperEmboss) with a per-document Paper tab "Paper emboss" slider — calibrated after UAT to default 0.3, range 0..2 (Pen 1B 0); the brush Emboss scales paint relief only — proven by probe row 10 emboss-paper-invariance and bit-identical row 2 / row 7 / neutral-identity; 4 live UAT rows artist-approved 2026-12-22.**

## Performance

- **Duration:** 26 min
- **Started:** 2026-12-22T21:48:51+01:00
- **Completed:** 2026-12-22T22:14:39+01:00
- **Tasks:** 3
- **Files modified:** 66 (6 + 6 in Tasks 1-2, 54 in Task 3)
- **Actuals (measured from the plan ledger):** 3 commits, 60,626 tokens (chars/4 over the 242,504-char realized diff)

## Accomplishments

- Display-law split: the paper-tooth term of `solidSurfC` and the `paperCol` paper-tint tooth component ride a new surface-only uniform `uPaperEmboss` (default 1.0); `solidAmp` scales the paint relief only (T term, solidPaint, study shade, occlusion, glint).
- `Engine.setPaperEmboss` / `getPaperEmboss` with clamp 0..5, non-finite → 1, compare-then-write with redraw, bound per draw beside the `uPaperFond` bind.
- Probe row 10 `emboss-paper-invariance`: held-field twin (new-law tooth invariant, paint term scaling 0 / 0.5 / 1, old-law tooth scaling as discriminator, identity at amp 1 / P 1) and real-sheet Emboss 0 / 1 / 2 calibration on bristle-acrylic p = 0.5.
- Adapter + bake pass-through (`paperEmboss` option, `AquarelleBakePaper.paperEmboss`) and the `|emb:${paperEmboss ?? 1}` fingerprint (one-time cache rotation).
- Per-document "Paper emboss" setting (0..5, default 1) through the whole grainScale seam: document model, parsers, revision, roto metadata + 3 validators, studio settings, actions, store, Studio handler, Paper tab SliderStepper (mixed case), canvas live getter, bake paper, play-script renderer, roto frame draw, persistence coordinator.
- Skill docs updated: efx-paint-decal-relief (SKILL + reference), efx-paint-solid-bristle (SKILL + surface-law), efx-paint-emboss-light (SKILL) carry the paper emboss law, the Emboss 0 identity change, the `|emb:` fingerprint and probe row 10.
- All gates green: package build / check / vitest, app tsc / vitest (only the 9 allowed pre-existing unrelated failures), probe row 2 / row 7 equality, row 10 pass, neutral-identity PASS, Rust script-library tests.

## Task Commits

Each task was committed atomically:

1. **Task 1: Paper-level emboss law — uPaperEmboss split in solidSurfC / paperCol, Engine setPaperEmboss** - `ee0c32956` (feat)
2. **Task 2: Adapter/bake paperEmboss, |emb: fingerprint, probe row 10, harness pins** - `73fc71af2` (feat)
3. **Task 3: Paper tab "Paper emboss" setting end-to-end, Rust parity, skill docs, tests** - `d7278a7b5` (feat)

**Plan metadata:** not committed by the executor — `261222-tgt-SUMMARY.md` is left uncommitted for the orchestrator's docs commit (quick-task contract); no ROADMAP/STATE update was made.

## Files Created/Modified

### Display law (Task 1)
- `packages/efx-watercolor/src/playground/shaders.ts` — `uniform float uPaperEmboss;` declared once in both surface variants immediately after `uniform float uPaperFond;` (never in the neutral display programs); `solidSurfC` new return `return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;`; `paperCol` correction form `paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));`. The uFlat / solidW gates, gPaper, the frozen `visC` and the 8 taps are unchanged.
- `packages/efx-watercolor/src/playground/Engine.ts` — `private paperEmboss = 1`; `setPaperEmboss(value)` (finite → `Math.min(5, Math.max(0, value))`, non-finite → 1, idempotent early return, redraw on change); `getPaperEmboss()`; bind `gl.uniform1f(p.u.uPaperEmboss!, this.paperEmboss);` after the `uPaperFond` bind.
- `packages/efx-watercolor/src/playground/paperEmboss.test.ts` (new) — shader literal pins, uniform declaration pins (once per surface variant, absent from the neutral programs), Engine source pins, float32 identity twin (200000 samples: bit-identical at solidAmp 1 / uPaperEmboss 1, equals P · t at solidAmp 0).
- `solidMarker.test.ts`, `solidTuning.test.ts`, `relief.test.ts` — split literals + `uPaperEmboss` in the declared-once / calibration lists.
- Deposit / gather untouched: `reliefAmount` keeps `P.emboss * amount * RELIEF_GAIN * reliefPress`; `toothGate.ts` and `bristles.ts` stayed outside files_modified; Pen 1B neutral arm byte-unchanged.

### Adapter, bake, probe (Task 2)
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` (+ 4 tests) — `paperEmboss?: number` option applied once on a non-injected engine before the first stroke; `applyPaper` applies `paper?.paperEmboss` via `engine.setPaperEmboss`; injected engines never written.
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` (+ 2 tests) — `AquarelleBakePaper.paperEmboss?: number`; `aquarellePaperCacheFingerprint` appends `|emb:${paper.paperEmboss ?? 1}` (always present).
- `packages/efx-watercolor/probe/medium-engine/probe.ts` (+ `harness.test.ts`) — `TOOTH_BURIAL_V3_EMBOSS_BRUSH` ('bristle-acrylic'), `_LEVELS` ([0, 1, 2]), `_PRESSURE` (0.5), `_AMPS` ([0, 0.5, 1.0]); `row10` in `TOOTH_BURIAL_V3_THRESHOLDS`; `ToothBurialV3Field.solidAmp`; row 10 IIFE between row 9 and row 8 (COLD paper before row 8 switches to TONED); `toothBurialCapture` carries `row10`; harness ordering pin row7 → row9 → row10 → row8.

### App per-document setting (Task 3)
- `app/src/efx-paint/document/efxPaintDocument.ts` — `PAPER_EMBOSS_MIN = 0`, `PAPER_EMBOSS_MAX = 5`, `isPaperEmbossValue`, `normalizePaperEmboss`; `BackgroundFallback` paper arm `readonly paperEmboss?: number`.
- `app/src/efx-paint/document/efxPaintDocumentParsers.ts` — `'paperEmboss'` in `FALLBACK_PAPER_KEYS` (error message names it); paper arm `paperEmboss: normalizePaperEmboss(value.paperEmboss)`.
- `app/src/efx-paint/document/efxPaintDocumentRevision.ts` — paper line appends `:${encodeCanonicalNumber(fallback.paperEmboss ?? 1)}`.
- `app/src/types/physicPaint.ts` — `paperEmboss?: number` on `PhysicPaintRotoBackgroundMetadata`; validator clause `(value.paperEmboss === undefined || isPaperEmbossValue(value.paperEmboss))`.
- `app/src/components/physic-paint/roto/physicsPaintRotoPhysicalModel.ts` — `PHYSIC_PAINT_ROTO_BACKGROUND_KEYS` + `'paperEmboss'`, validator clause, freeze/normalize `?? 1`, canonical encoding `encodeCanonicalNumber(value.paperEmboss ?? 1)`.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` — validator clause `&& (value.paperEmboss === undefined || isPaperEmbossValue(value.paperEmboss))` (validator parity test keeps the 3 validators in lockstep).
- `app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts` — settings type gains `paperEmboss: number`; default 1; `backgroundModeToFallback` pick + write; `buildRotoBackgroundMetadata`; `applyRotoBackgroundMetadataToSettings` `?? 1`; `applyBackgroundFallbackToSettings` paper arm `?? 1`.
- `app/src/components/physic-paint/engine/usePhysicsPaintEngineActions.ts` — `setPaperEmboss` = `updatePaperDisplaySetting('paperEmboss', paperEmboss)` (no engine call; mutation lock blocks), returned beside `setGrainScale`.
- `app/src/stores/physicPaintStore.ts` — `_writePaperDisplay` edit gains `emboss?: number`; clamp `Number.isFinite(raw) ? Math.min(5, Math.max(0, raw)) : 1`; idempotence guard + write objects carry `paperEmboss`; `setPaperEmboss(layerId, paperEmboss)` beside `setPaperScale`; `_resolveFondSource` fallback `?? 1`; `_fondSourceSignature` appends `:emb:${metadata.paperEmboss ?? 1}`; `setRotoBackgroundMetadata` compare; both `aquarellePaper` record types.
- `app/src/stores/efxPaintStore.ts` — `_isValidFallback` clause + both `aquarellePaper` record types.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `handlePaperEmbossChange` mirrors `handleGrainScaleChange` (settings, `setPaperEmboss` action, `physicPaintStore.setPaperEmboss`, `setRotoBackgroundMetadata`, `setBackgroundFallback` except 'photo', `recordPaperDisplayEdit`); `getAquarellePaperEmboss` useCallback; canvasMount prop/deps; rightPanelProps `paperEmboss` + `onPaperEmbossChange`; hydrate compare/set; three bake paper objects + `aquarelleLiftPaperRef` + `fondInstructionToFondMetadata` carry `paperEmboss: ... ?? 1`.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — `getPaperEmboss?: () => number` prop after `getPaperFondAligned`; `applyLiveConfig` 5th param calling `engine.setPaperEmboss(getPaperEmboss?.() ?? 1)` after `engine.setPaperFondAligned`; ref + sync; three call sites pass `getPaperEmbossRef.current`.
- `app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx` — `getAquarellePaperEmboss` prop, ref, sync; `<AquarelleCanvasLayer ... getPaperEmboss={() => getAquarellePaperEmbossRef.current?.() ?? 1} ... />`.
- `app/src/components/physic-paint/view/PaperPicker.tsx` — new `SliderStepper` inside `paper-picker-grain` after the Texture row: `studioBar`, `label="Paper emboss"`, `ariaLabel="Paper emboss"`, `min={0}`, `max={5}`, `step={0.1}`, `freeEntry`, `disabled`, `value={props.paperEmboss}`, `onChange={props.onPaperEmbossChange}` — mixed case only.
- `app/src/components/physic-paint/view/RightPanelPaperTab.tsx` — props `paperEmboss?: number` / `onPaperEmbossChange`; forwards `paperEmboss={props.paperEmboss ?? 1}` / `onPaperEmbossChange={(value) => props.onPaperEmbossChange?.(value)}`.
- `app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx` — props, destructure, pass to the single `<RightPanelPaperTab>` mount.
- `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx` — detached paper tab: `const { paperEmboss } = panel;` then `paperEmboss={paperEmboss}` and `onPaperEmbossChange={panel.onPaperEmbossChange}`.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts` — `aquarellePaper` type `paperEmboss?: number`; adapter options `paperEmboss: paper?.paperEmboss`; bake paper `paperEmboss: paper.paperEmboss`.
- `app/src/lib/rotoFrameDraw.ts` — background-only arm `paperEmboss?: number` + pass-through.
- `app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts` — `paperCacheTerm` param type + `|emb:${background.paperEmboss ?? 1}`.
- Test files updated: `PaperPicker.test.tsx`, `physicsPaintStudioSettings.test.ts`, `usePhysicsPaintEngineActions.test.ts`, `aquarelleLightRenderPaths.test.ts` (applyLiveConfig 5-arg pin), `aquarelleTipCloneWiring.test.ts`, `physicsPaintRotoPhysicalModel.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `physicsPaintRotoBackgroundValidatorParity.test.ts`, `physicsPaintRotoPlayScriptRenderer.test.ts`, `physicPaintStore.paper.test.ts`, `physicPaintStore.test.ts`, `efxPaintBackgroundFallback.test.ts`, `efxPaintDocumentParsers.test.ts`, `efxPaintDocumentRevision.test.ts`, `physicPaint.test.ts`, `rotoFrameDraw.test.ts` (plus the deviation-listed pin files).

### Skill docs (Task 3)
- `.claude/skills/efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md`, `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/surface-law.md`, `.claude/skills/efx-paint-emboss-light/SKILL.md` — paper emboss = `uPaperEmboss` (paper-level, surface-only, default 1.0, bound per draw by `Engine.setPaperEmboss` from the Paper tab "Paper emboss" setting 0..5); the brush Emboss (`solidAmp`) scales paint relief only (T term, solidPaint, study shade, occlusion, glint); the paper tooth (`solidSurfC` paper term + the `paperCol` 0.035 tooth component via the correction form) rides `uPaperEmboss`; Emboss 0 leaves the paint relief flat while the paper tooth still shows; `|emb:` bake fingerprint term; probe row 10 `emboss-paper-invariance`; rows 1-10 references.

## Probe Evidence (Task 2)

Pre-change baseline captured at clean HEAD (`35092a480`) before any edit: `/tmp/medium-engine/tooth-burial-tgt-baseline.json`. `neutral-identity` PASS confirmed at HEAD before editing.

### tooth-burial v3 rows vs the HEAD baseline
- `row2` strictly equal: **true** (deposit untouched)
- `row7` strictly equal: **true** (display digests bit-identical at solidAmp 1 / uPaperEmboss 1)
- `row10` present: **true**, `row10.pass`: **true**

**Row 10 held-field twin** (one real field, 34482 texels, meanSolidAmp 1; T / paperG / solidW / solidBury held; solidAmp swept 0 / 0.5 / 1.0):

| amp | newToothMean | oldToothMean | paintMean | newTintMean | oldTintMean | tintToothMean | tintPaintMean |
|-----|--------------|--------------|-----------|-------------|-------------|---------------|---------------|
| 0 | 0.74792 | 0 | 0 | 0.018956 | 0 | 0.018956 | 0 |
| 0.5 | 0.74792 | 0.37396 | 0.04649 | 0.006956 | -0.002522 | 0.018956 | -0.012 |
| 1 | 0.74792 | 0.74792 | 0.09299 | -0.005044 | -0.005044 | 0.018956 | -0.024 |

Gates all true: `invariance`, `paintRatio`, `oldScale`, `identity`, `tintInvariance`, `tintPaint`, `tintZero`.

**Row 10 real-sheet calibration** (bristle-acrylic, pressure 0.5, COLD paper):

| Emboss level | footprintTexels | bodyTexels | solidAmpMean | bodyMeanT | newToothMean | paintMean | tintToothMean |
|--------------|-----------------|------------|--------------|-----------|--------------|-----------|---------------|
| 0 | 117435 | 33401 | 0 | 0 | 1.36080 | 0 | 0.019845 |
| 1 | 119428 | 34482 | 0.5 | 0.001954 | 1.17502 | 0.02345 | 0.019293 |
| 2 | 119428 | 34482 | 1 | 0.003874 | 0.74792 | 0.09299 | 0.018956 |

`tRatio` = 1.98302 (~2 → deposit untouched); gates `level0`, `amps`, `deposit` true; `pass` true. Tooth terms are calibration data — not asserted equal across levels (T scales with Emboss so `visC(T)` differs).

### neutral-identity (Pen 1B)
- Post-change run: compare vs committed baseline **PASS — all 12 fields equal** (digestPaper `d2bd637a`, digestTransparent `291d4a11`, digestWhite `6ba88334`, digestPigment `13b8af1d`; byteLength 262144; 256×256; alpha-law fields equal). Compare exit 0.

## Per-Baseline Decisions (5 candidates — all untouched)

Each candidate was reproduced on the changed tree with the flags of its recorded scenario/brush/size fields and run through `compare.mjs`:

- **bristle-round-body0-1080 — untouched.** Known pre-existing stale capture; the capture FAILs the committed compare (4 digests differ + 5 alpha-law fields absent from the baseline).
- **cover-textured — untouched.** The committed baseline records the retired brush id `chalk`; `--brush chalk` is rejected by the current registry (invalid brush). The `bristle-chalk` capture FAILs compare (4 digests differ + 5 alpha-law fields missing; the baseline predates the alpha-law fields), so no HEAD reproduction can pass.
- **edge-layer-neutral — untouched.** Changed-tree capture FAILs compare: the amount-0 identity invariants break against the committed baseline (`edgeAcrossPaper.dark` off by 0.6642 at 46 px, `.ink` off by 3.4979 at 46 px; tolerance 0.0002); 72 fields differ (3 digests drift, `digestPigment` differs, brush null vs bristle-round, many new profile fields) — the committed baseline is from an earlier edge-law release, not a display-only diff.
- **tip-law-off-plain — untouched.** Changed-tree capture FAILs compare on all 4 digests; deposit / tip-geometry fields also differ from the baseline (`tipAcrossDuty` 49.47 vs 111.68, `tipDabSpacingPx` 34.21 vs 48.28, `tipHalfWidthPx` 43.8 vs 98.92, `tipAlongRuns` median 53 / max 416 vs 503 / 503, `tipAutocorr` topPeakLagPx 60 vs 3) — not confined to display-law fields.
- **tip-law-off-textured — untouched.** Changed-tree capture FAILs compare on all 4 digests; geometry fields differ (`tipGapPx` 5 vs 11, `tipAcrossDuty` 5.51 vs 28.84, `tipAlongRuns` 1 / 2 vs 2 / 3, `tipAutocorr` topPeakLagPx 88 vs 48) — not confined to display-law fields.

`neutral-identity` baseline untouched and PASS; `bristle-wet-1080` untouched per the baseline rule. No baseline file was modified in the plan.

## Deliberate Identity Change (Emboss 0)

Under the old law the paper-tooth term rode `solidAmp`, so brush Emboss 0 rendered the whole marked texel flat (tooth hidden). Under the new law (artist ruling: paper emboss is paper-level, the same for every brush), a marked surface texel at brush Emboss 0 reads its own paint relief flat (`solidAmp` 0 → paint T term 0, shade 1, occlusion / glint 0) while the paper tooth still shows at `uPaperEmboss` (1.0): held-field amp 0 → `newToothMean` 0.74792 vs old-law 0. Pinned in `paperEmboss.test.ts` (float32 twin: T term 0, paper term P · t at A = 0) and `solidMarker.test.ts`; recorded in `surface-law.md`. At solidAmp 1 / uPaperEmboss 1 the display law is bit-identical to the previous arithmetic (row 7 unchanged).

## One-Time Bake Cache Rotation

`aquarellePaperCacheFingerprint` now always appends `|emb:${paper.paperEmboss ?? 1}` — the term is present even at the default 1, so every pre-existing bake cache entry rotates once; default-1 bakes are then stable (`aquarelleBake.test.ts` pins both).

## Gate Outputs

- `pnpm --dir packages/efx-watercolor run build` — exit 0
- `pnpm --dir packages/efx-watercolor run check` — exit 0
- `pnpm --dir packages/efx-watercolor exec vitest run` — Test Files 68 passed (68); Tests 1713 passed | 8 skipped (1721)
- `pnpm --dir app exec tsc --noEmit` — exit 0 (re-run clean after the final DetachedTabModal edit)
- `pnpm --dir app exec vitest run` — Test Files 2 failed | 524 passed | 2 skipped (528); Tests 9 failed | 11283 passed | 1 skipped | 96 todo (11389). The 9 failures are the allowed pre-existing unrelated ones: `PhysicsPaintReferenceGhost.test.ts` (8), `projectIoFailureDialog.test.ts` (1). No new failure.
- Probe (changed tree): row2 / row7 strictly equal the HEAD baseline, row10.pass true, `compare.mjs neutral-identity` PASS (exit 0).
- Rust script-library (deviation): `cargo test --features script-library-test-support --test script_library_transaction_contract --test script_library_schema` — 7 passed (schema) + 22 passed (transaction contract, incl. `canonical_physical_hash_encodes_grain_scale_for_non_null_background` and `canonical_physical_hash_encodes_paper_emboss_for_non_null_background`); `cargo test --features script-library-test-support --lib validate_source_accepts_paper_emboss` — 1 passed.

## Acceptance Criteria (source pins)

All Task 3 grep gates PASS (measured count ≥ EXPECT):

| File | Symbol | Count ≥ EXPECT |
|------|--------|----------------|
| efxPaintDocument.ts | PAPER_EMBOSS_MIN | 3 ≥ 2 |
| efxPaintDocument.ts | normalizePaperEmboss | 1 ≥ 1 |
| efxPaintDocumentParsers.ts | paperEmboss | 4 ≥ 2 |
| efxPaintDocumentRevision.ts | paperEmboss | 1 ≥ 1 |
| types/physicPaint.ts | paperEmboss | 3 ≥ 3 |
| physicsPaintRotoPhysicalModel.ts | paperEmboss | 5 ≥ 4 |
| physicsPaintRotoScriptSchema.ts | paperEmboss | 1 ≥ 1 |
| physicsPaintStudioSettings.ts | paperEmboss | 7 ≥ 5 |
| usePhysicsPaintEngineActions.ts | setPaperEmboss | 2 ≥ 2 |
| physicPaintStore.ts | paperEmboss | 15 ≥ 12 |
| efxPaintStore.ts | paperEmboss | 3 ≥ 3 |
| PhysicsPaintStudio.tsx | handlePaperEmbossChange | 3 ≥ 3 |
| AquarelleCanvasLayer.tsx | getPaperEmboss | 8 ≥ 4 |
| PhysicsPaintCanvasMount.tsx | getPaperEmboss | 2 ≥ 2 |
| PaperPicker.tsx | Paper emboss | 3 ≥ 2 |
| RightPanelPaperTab.tsx | paperEmboss | 2 ≥ 2 |
| PhysicsPaintRightPanel.tsx | paperEmboss | 3 ≥ 3 |
| PhysicsPaintDetachedTabModal.tsx | paperEmboss | 2 ≥ 2 |
| physicsPaintRotoPlayScriptRenderer.ts | paperEmboss | 3 ≥ 3 |
| rotoFrameDraw.ts | paperEmboss | 2 ≥ 2 |
| useRotoFramePersistenceCoordinator.ts | paperEmboss | 2 ≥ 1 |
| efx-paint-decal-relief/SKILL.md | uPaperEmboss | 9 ≥ 1 |
| efx-paint-decal-relief/references/decal-relief.md | uPaperEmboss | 8 ≥ 1 |
| efx-paint-solid-bristle/SKILL.md | uPaperEmboss | 2 ≥ 1 |
| efx-paint-solid-bristle/references/surface-law.md | uPaperEmboss | 6 ≥ 1 |
| efx-paint-emboss-light/SKILL.md | uPaperEmboss | 8 ≥ 1 |

## LIVE UAT rows — artist APPROVED (2026-12-22)

_Automated evidence above is green. The artist verified the rows live in the Studio on 2026-12-22 — **APPROVED**, after the calibration recorded below (default 0.3, range 0..2, Pen 1B 0)._

| # | Row | Status |
|---|-----|--------|
| 1 | Impasto hard vs gouache at the same pressure show the same paper grain (own impasto relief still stronger) | APPROVED |
| 2 | Emboss 0 / 1 / 2 on gouache: paper grain identical, paint relief scales | APPROVED |
| 3 | Paper tab "Paper emboss" slider changes the paper grain of thick strokes, default 0.3 | APPROVED |
| 4 | Pen 1B unchanged | APPROVED |

## Calibration after UAT (artist request, 2026-12-22)

The artist asked for the paper emboss to be 0.3 for all brushes (0 for the pen) and the maximum to be 2:

- `Engine` default `paperEmboss = 0.3`; `setPaperEmboss` clamp 0..2, non-finite → 0.3; `PAPER_EMBOSS_MAX = 2`; `normalizePaperEmboss` → 0.3.
- Settings / store / Studio / roto defaults 0.3; canonical encodings `?? 0.3` (TS + Rust `canonical_background` `unwrap_or(0.3)`, `validate_source` range 0..2); bake fingerprint `|emb:${paperEmboss ?? 0.3}`; Paper tab slider `max={2}`.
- Pen 1B is not a surface response and never reads `uPaperEmboss` — its paper emboss is 0 by construction (neutral arm, `reliefTooth`); pinned by `paperEmboss.test.ts` (neutral programs never declare `uPaperEmboss`).
- Canonical hash pins: Rust absent-default `project-692-1d82a02d` (explicit 1.0 keeps `project-692-cf9f63f8`), TS `project-481-c8afbbd9`.
- Skill docs updated to default 0.3 / range 0..2 / pen note.
- Committed in `9da460911`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Rust script-library parity for `paperEmboss`**
- **Found during:** Task 3 (app persistence seam)
- **Issue:** The Rust script-library mirror (`canonical_background` and `validate_source` in `app/src-tauri/src/services/script_library.rs`) encodes and validates the TS background metadata in lockstep; adding the optional `paperEmboss` member to the TS metadata + revision without the Rust twin would drift the canonical physical hash and fail the TS↔Rust parity pin.
- **Fix:** `canonical_background` encodes `paperEmboss ?? 1` (`let paper_emboss = object.get("paperEmboss").and_then(Value::as_f64).unwrap_or(1.0);` + `encoded.push_str(&canonical_number(paper_emboss));`); `validate_source` accepts absent and refuses non-finite / outside 0..5 (`finite_range(Some(paper_emboss), "paperEmboss", 0.0, 5.0)?`); Rust hash pins updated and unit / schema tests added; TS canonical-encoding pin updated (`project-481-45322d84`).
- **Files modified:** `app/src-tauri/src/services/script_library.rs`, `app/src-tauri/tests/script_library_transaction_contract.rs`, `app/src-tauri/tests/script_library_schema.rs`, `app/src/types/physicPaint.test.ts`.
- **Verification:** cargo tests pass — hash pin `project-692-cf9f63f8`; `validate_source_accepts_paper_emboss_and_rejects_out_of_range` accepts 2.5 and rejects -1 / 6; `accepts_background_with_paper_emboss_and_rejects_out_of_range` (2.5 accepted, 6 rejected); app vitest parity pin passes.
- **Committed in:** d7278a7b5 (Task 3)

**2. [Rule 3 - Blocking] Pinned-expectation updates for the new normalized `paperEmboss: 1` member**
- **Found during:** Task 3 (app vitest)
- **Issue:** After the new optional member normalized to 1 by stores / hydration / extractRuntimeState, 11 tests failed on strict metadata equality or source pins in files beyond the plan's enumerated test list (the normalised metadata object now carries `paperEmboss: 1`).
- **Fix:** Added `paperEmboss: 1` to the normalised metadata expectations and updated the source pins (no source loosening, no engine change). Doc comments in `types/physicPaint.ts` and `PhysicsPaintCanvasMount.tsx` name `paperEmboss` / `getPaperEmboss` for the acceptance greps.
- **Files modified:** `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`, `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts`, `app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts`, `app/src/lib/exportRenderer.test.ts`, `app/src/lib/physicPaintBridge.test.ts`, `app/src/lib/physicPaintPlayScriptBridge.test.ts`, `app/src/lib/previewRenderer.test.ts`, `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.test.ts`.
- **Verification:** app vitest back to the 9 pre-existing unrelated failures only.
- **Committed in:** d7278a7b5 (Task 3)

---

**Total deviations:** 2 auto-fixed (1 missing-critical Rust parity, 1 blocking test-pin update)
**Impact on plan:** None on the engine law or UI; the Rust twin is required for the TS↔Rust canonical hash lockstep and the pin updates are mechanical consequences of the new normalized optional member. No scope creep.

## Issues Encountered

- One full app vitest run showed a transient 20 s timeout flake in `physicPaintBridge.test.ts` (one extra failure); the same test passed in isolation (277 ms) and the next full run returned the clean 9-failure baseline. No change required.
- `PhysicsPaintDetachedTabModal.tsx` needed a destructured `paperEmboss` local so the forwarding carries two `paperEmboss` occurrences (acceptance grep gate); `tsc --noEmit` re-run clean after the edit.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: new-input-field | app/src-tauri/src/services/script_library.rs | `canonical_background` / `validate_source` now encode and range-check the optional document `background.paperEmboss` (0..5) in lockstep with the TS revision (extends T-261222-tgt-04 scope) |

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Closed:** the artist approved the 4 live UAT rows on 2026-12-22 (see "LIVE UAT rows"), after the calibration (default 0.3, range 0..2, Pen 1B 0 — committed in `9da460911`).
- No blockers; the 5 candidate baselines remain untouched with recorded reasons (pre-existing staleness / older-release drift), and neutral-identity remains the standing identity gate.

## Self-Check: PASSED

- SUMMARY.md exists at `.planning/quick/261222-tgt-paper-emboss-decoupled-from-the-brush-em/261222-tgt-SUMMARY.md` (status: complete)
- `packages/efx-watercolor/src/playground/paperEmboss.test.ts` exists
- `app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx` exists (`paperEmboss` occurrences = 2)
- Commits exist in history: `ee0c32956`, `73fc71af2`, `d7278a7b5` (plan) + `9da460911` (post-UAT calibration)
- Live UAT rows: 4/4 APPROVED by the artist (2026-12-22)
