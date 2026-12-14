---
phase: 261212-p1x
plan: 01
status: complete
subsystem: studio-paint
tags: [preact, signals, brush-tips, clones, mask-registry, tauri, rust, webp, replay-parity]

# Dependency graph
requires:
  - phase: quick 261116-inu
    provides: the machine tip library (catalog.json + content-addressed WebP), the one catalog store and the renderer scan/decode orchestration
  - phase: quick 261211-gcn-ish (261115-oh9 / 261116-inu)
    provides: the texture axis selection law (aquarelleBrushForActiveTool), the recorded textureId/textureRotation pair and the capture pointerdown seed seam
provides:
  - cloneIdFor/baseIdForCloneId + CLONE_VARIANT_COUNT — the strict `${baseId}#vN` law (N 0..3) shared by every resolver
  - one resolveTextureMask (registered clone bytes else base bytes) shared by resolveStrokeBrush/strokeTipData/isTexturedBristleResponse; isStudyTipTexture normalizes clone ids
  - Rust clones.json lenient scan leg (catalog-grade validation, 4096 cap) on BrushLibraryScanResponse
  - cross-realm payload `clones` leg behind the fail-closed whole-payload guard
  - boot/delete clone registration beside the bundled masks in both realms
  - scripts/gen-tip-clones.mjs — deterministic flip + border-weighted displacement generator with a byte-exact self-test
  - per-stroke clone allocation (app-side Math.random), capture-block live bind, record/stdout parity and the passive dices+count chip indicator
affects: [Tips strip, texture selection / record path, PaintScript replay, machine tip library, cross-realm brush catalog]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 32023
  tasks: 3
  commits: 3
  plan_head_before: 6a401a52f14a64e5f7ee6b1cfdc5d52d2f3ab8f1
  plan_head_after: 39422203c886470f51ae4f67d360fdba8e93856d

metrics:
  duration: "~1h50m (two sessions; three task commits 18:46-19:01 local)"
  completed: 2026-12-12

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Clone ids are PLAIN mask-registry entries: `${baseId}#vN` is not a catalog row, never pickable, never a stored-file identity"
    - "One clone→base fallback in the package registry resolver; a missing clone resolves the base bytes and never a substitute tip"
    - "Optional payload legs behind the fail-closed whole-payload guard (hasOnlyKeys checks PRESENT keys only — the maskBase64 precedent)"
    - "Per-stroke allocation: plain module state set at paint pointerdown, read through the ONE selection law, cleared at stroke end — never a signal, never the engine RNG"
    - "Capture-block applyLiveConfig: the pending clone binds on the engine before its own pointerdown (the per-rAF bind would win only after the first dab)"

key-files:
  created:
    - packages/efx-watercolor/src/brushes/cloneIds.ts
    - packages/efx-watercolor/src/brushes/cloneIds.test.ts
    - scripts/gen-tip-clones.mjs
    - app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts
    - app/src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts
    - app/src/components/physic-paint/view/aquarelleTipCloneWiring.test.ts
  modified:
    - packages/efx-watercolor/src/brushes/index.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/brushBridge.test.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - app/src-tauri/src/commands/brush_library.rs
    - app/src/lib/ipc.ts
    - app/src/lib/brushLibrary.ts
    - app/src/lib/brushLibrary.test.ts
    - app/src/stores/aquarelleBrushCatalog.ts
    - app/src/stores/aquarelleBrushCatalog.test.ts
    - app/src/types/physicPaint.ts
    - app/src/lib/physicPaintBridge.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts
    - app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts
    - app/src/components/physic-paint/view/WatercolorTextureStrip.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css

key-decisions:
  - "D-p1x-01 strict id law: cloneIdFor mints `${baseId}#vN` (N 0..3) and baseIdForCloneId is the exact inverse; base ids can never contain '#'"
  - "D-p1x-02 one resolver: a registered clone stamps its own bytes else the base bytes; a missing clone id degrades to the base tip and never a substitute"
  - "D-p1x-03 per-stroke allocation: one clone at paint pointerdown via app-side Math.random (never engine.setRandom); cleared at stroke end; vector commits receive a null pending"
  - "D-p1x-04 passive indicator: dices + count span on the Tips chip, no onClick, no selection write"
  - "D-p1x-05 generator law: flip first (exact byte mirror), then a per-variant border-weighted bilinear displacement (fade 0 at the chip border), lossless WebP, content-addressed write, manifest upsert preserving other bases"
  - "D-p1x-06 clones are not counted in loadBrushLibrary().loaded (row semantics stay catalog-entry-only); a failed clone decode shrinks the dice count, never crashes"
  - "D-p1x-07 advisory resolution: a pen-eraser-end gesture while the Brush tool is selected clears the freshly allocated clone in the capture block before the live bind — small and safe (no layer→Studio signature change), so the allocation never rides an erase"

requirements-completed: [261212-p1x]

# Coverage metadata (#1602)
coverage:
  - id: T1
    description: "Package clone-id law and clone→base resolution"
    requirement: 261212-p1x
    verification:
      - "package cloneIds + brushBridge suites (33 focused / 1441 full)"
      - "package tsc + dist build"
    human_judgment: false
  - id: T2
    description: "Rust clones.json scan + wire/payload legs + boot/delete registration + dev generator"
    requirement: 261212-p1x
    verification:
      - "cargo test --manifest-path app/src-tauri/Cargo.toml brush_library (32 passed)"
      - "node scripts/gen-tip-clones.mjs --self-test (determinism/mirrors/border/upsert/timing)"
      - "focused app suites (240 passed | 1 skipped)"
    human_judgment: false
  - id: T3
    description: "Per-stroke allocation, recording parity, replay parity, dices indicator"
    requirement: 261212-p1x
    verification:
      - "Task 3 focused suite (22 passed) + affected light/catalog suites"
      - "full package suite (1441 passed | 8 skipped), package check/build, app tsc"
      - "full app suite: only the 4 documented pre-existing failures remain (deferred-items.md)"
    human_judgment: false
  - id: UAT
    description: "Live Studio UAT: paint a stroke with a cloned tip, observe per-stroke variation and the dices chip; verify replay after undo/move/frame change"
    requirement: 261212-p1x
    verification: []
    human_judgment: true
---

# Quick 261212-p1x: Studio paint per-tip variation clones — Summary

Developer-chosen textured tips gain four deterministic internal clone masks stored in the machine tip library as plain `${baseId}#vN` registry entries; each paint stroke allocates one clone app-side at pointerdown, binds it on the live engine before the first dab, records it as the stroke's `textureId`, and every replay path reproduces the same bytes without re-rolling — with a passive dices+count chip on cloned tips.

## What changed

### Task 1 — package clone-id law (`6726e98c2`)

- `cloneIds.ts`: `CLONE_VARIANT_COUNT = 4`, `cloneIdFor(baseId, variant)` (null for an invalid base or variant), `baseIdForCloneId(id)` (strict `/^([^#]+)#v([0-3])$/`), exported from `./brushes` and the root.
- `brushBridge.ts`: the ONE `resolveTextureMask(brushId, textureId)` — a registered clone stamps clone bytes under the clone id; otherwise the clone id degrades to its base id and base bytes; `resolveStrokeBrush`, `strokeTipData` and `isTexturedBristleResponse` all route through it.
- `brushes.ts`: `isStudyTipTexture` normalizes clone ids to their base before the study-set lookup, so a study-tip clone keeps the study sampler law.

### Task 2 — storage, wire and the generator (`967f47804`)

- Rust (`brush_library.rs`): `clones.json` (`{version:1, entries:[{baseDigest,digest,variant}]}`) scanned leniently — both digests 64-lower-hex, variant 0..3, base present in the lenient catalog, (base,variant) deduped, file regular/size-capped/non-symlinked/512×512, 4096-entry cap; hostile rows drop individually; surfaced as `clones` on the scan response. No new command, no renderer-named path.
- Renderer: `ipc.ts` clone entry + required `clones` field; catalog store gains `AquarelleCloneRow`/`cloneRows`/`replaceCloneRows` (compare-then-write, one generation bump), `libraryRowFor` normalizes clone ids to the base row, the payload emits a `clones` leg (mask omitted when unresolved) and the applier decodes it into the one `replaceMaskRegistry([...masks, ...cloneMasks, ...builtinMaskEntries()])`; `brushLibrary.ts` registers boot clones as `${baseId}#vN` and the delete path drops only the deleted base's clones (bundled masks survive).
- `types/physicPaint.ts`: optional `clones` leg behind `hasOnlyKeys` + `isPhysicPaintBrushCatalogCloneEntry` (baseId bounded, variant integer 0..3, maskBase64 strict-decodes to `TIP_MASK_BYTES`); any malformed member refuses the payload whole.
- `scripts/gen-tip-clones.mjs`: `--id wc/custom-… [--id …] [--root …] [--amplitude 0.04..0.08] [--magick …]`; per variant: exact flip (identity/H/V/HV) then a seeded (FNV-1a + mulberry32) 32×32 bilinear displacement field faded to zero at the border; lossless WebP write with a refuse-to-differ overwrite rule, sha256 content addressing, atomic manifest upsert that preserves other bases; `--self-test` proves determinism, exact mirrors, border equality, upsert preservation and <50 ms variants in a temp root.

### Task 3 — allocation, parity and the indicator (`39422203c`)

- `aquarelleRecordState.ts`: module `pendingStrokeCloneId` + `allocateAquarelleStrokeClone(random = Math.random)` (null under Lift, no texture, or no registered clones of the selected base; candidates sorted, index clamped), `clearAquarelleStrokeClone`, `peekAquarelleStrokeCloneId`; the paint response prefers a pending clone whose mask still resolves and degrades to the selected base; `resetAquarelleRecordState` clears it.
- `PhysicsPaintStudio.tsx`: allocation inside `handleAquarelleStrokeWillStart` after the mutation-id reservation; clear beside the pending-mutation-ref clear in `handleAquarelleStrokeEnd`.
- `AquarelleCanvasLayer.tsx`: the capture pointerdown re-applies `applyLiveConfig` inside the willStart block after the seed, so the clone binds before the engine's own pointerdown; a Lift gesture (lift tool or pen eraser end) clears the allocation first.
- `WatercolorTextureStrip.tsx` + CSS: a per-base `cloneCountById` walk of `listRegisteredMaskIds()`; each cloned chip renders one passive `span.watercolor-texture-chip-clones` with a `Dices` icon (11 px, aria-hidden) and the count — no onClick, no selection write; the Default chip never shows one.

## Deviations from Plan

### Auto-fixed / plan-driven adjustments

**1. [Rule 1 - test pin] `aquarelleLightRenderPaths` counted 2 `applyLiveConfig` call sites**
- **Found during:** Task 3 full app gate
- **Issue:** The source pin asserted exactly two `applyLiveConfig(engine, getLightRef.current, getPaperSeedRef.current)` call sites; the plan's capture-block call makes three.
- **Fix:** The pin now expects 3 with a comment naming the capture-pointerdown call (the deliberate clone bind).
- **Files modified:** `app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts`
- **Commit:** `39422203c`

**2. [Rule 1 - build] unused static import broke app `tsc`**
- **Found during:** Task 3 app `tsc --noEmit` (TS6133)
- **Issue:** Task 2's test edit left `applyBrushCatalogPayload` as an unused static import (the test addresses it through a dynamically imported module namespace).
- **Fix:** Removed the static import; the dynamic-namespace tests still pass.
- **Files modified:** `app/src/stores/aquarelleBrushCatalog.test.ts`
- **Commit:** `39422203c`

### Advisory note resolution

The execution prompt's advisory suggested gating Task 3's allocation on the capture handler's `liftGesture` (a pen-eraser end while Brush is selected) if small and safe. Implemented in the smallest safe form: the capture block calls `clearAquarelleStrokeClone()` when `liftGesture` is true, right after the willStart allocation and before the live bind — no layer→Studio signature change. The lift-TOOL refusal stays inside the allocation helper. See D-p1x-07.

### Test-count notes

- Full app suite: 10324 passed / 4 failed — the 4 failures are the documented pre-existing set (WR-12 AQTL pins, Pen `sizePx` 10→12 literal, and a known `physicPaintBridge` load flake that passed in isolation). See `deferred-items.md` beside this summary. No failure touches a file this quick changed.

## Auth gates

None.

## Known Stubs

None — no placeholder data, hardcoded empties, or unwired components were introduced.

## Threat Flags

None beyond the plan's threat model — the clones leg rides the planned T-01..T-06 mitigations (validated rows, capped leg, digest-only paths, fail-closed guard, app-side RNG only).

## UAT (artist, pending)

1. Import/keep a textured tip, run `node scripts/gen-tip-clones.mjs --id <tip id>` (restart or trigger a boot scan), confirm the Tips chip shows the dices + 4.
2. Paint several strokes with that tip: each stroke varies; the chip count never changes and clicking it still only picks the base.
3. Undo, move the frame and re-render: the same strokes keep their own variation (no re-roll).
4. Delete the base tip: the dices count disappears; a stroke recorded with a clone replays the base bytes.

## Self-Check: PASSED
