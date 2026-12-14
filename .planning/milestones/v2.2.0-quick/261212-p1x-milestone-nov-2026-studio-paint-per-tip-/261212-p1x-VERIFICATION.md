---
phase: 261212-p1x
verified: 2026-12-12T18:25:24Z
status: passed
score: 7/7 must-haves verified
covered_files:
  - .planning/quick/261212-p1x-milestone-nov-2026-studio-paint-per-tip-/261212-p1x-PLAN.md
  - .planning/quick/261212-p1x-milestone-nov-2026-studio-paint-per-tip-/261212-p1x-SUMMARY.md
  - app/src-tauri/src/commands/brush_library.rs
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/engine/aquarelleLightRenderPaths.test.ts
  - app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/WatercolorTextureStrip.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.tipClones.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleTipCloneWiring.test.ts
  - app/src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts
  - app/src/lib/brushLibrary.test.ts
  - app/src/lib/brushLibrary.ts
  - app/src/lib/ipc.ts
  - app/src/lib/physicPaintBridge.test.ts
  - app/src/stores/aquarelleBrushCatalog.test.ts
  - app/src/stores/aquarelleBrushCatalog.ts
  - app/src/types/physicPaint.ts
  - packages/efx-watercolor/src/brushes/cloneIds.test.ts
  - packages/efx-watercolor/src/brushes/cloneIds.ts
  - packages/efx-watercolor/src/brushes/index.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - scripts/gen-tip-clones.mjs
covered_digest: "v4:sha256:e513c9b4dfea6201323cf024eb83df06e76bedb4394320a5e7c2b26e85154985"
behavior_unverified: 1
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 6/7
  gaps_closed:
    - "All listed gates green (D-09) — the stale aquarelleLayerContract source pin was updated to the block form at commit da1ae799b; the named file is 32/32 and the full app suite reports only the 4 documented pre-existing failures"
  gaps_remaining: []
  regressions: []
behavior_unverified_items:
  - truth: "A tip WITH clones allocates one clone per new paint stroke at the capture pointerdown and the LIVE engine brush binds that clone before the first dab (plan truth 2 — the ordering half)"
    test: "In Studio, select a cloned tip and paint a stroke; inspect that the very first dab already stamps the allocated variation (not the base mask), and that the recorded textureId equals the clone the live brush bound."
    expected: "The clone is bound before the engine's own canvas pointerdown, so dab one already paints the variation; allocation and recording are one id."
    why_human: "The ordering (window-capture pointerdown → willStart allocation → applyLiveConfig inside the same block) is pinned only by source-region assertions (aquarelleTipCloneWiring.test.ts); no test mounts the WebGL engine, so the runtime bind-before-first-dab behavior is unexercised by the automated suite. Allocation/selection/record/clear themselves ARE behaviorally exercised (record-state + parity suites)."
human_verification:
  - test: "Clone binds before the first dab (behavior-unverified ordering): in Studio, select a cloned tip, paint one stroke, and confirm the first dab already stamps the allocated variation and the recorded textureId equals the live-bound clone."
    expected: "The very first dab paints the variation (not the base mask); allocation and recording are one id."
    why_human: "Ordering is source-pinned only (capture pointerdown → willStart allocation → applyLiveConfig in the same block); no test mounts the WebGL engine."
  - test: "Import/keep a textured tip, run `node scripts/gen-tip-clones.mjs --id <tip id>`, restart (or trigger a boot scan), paint several strokes with that tip."
    expected: "Each stroke varies; the Tips chip shows the dices + 4; the chip stays a base pick (clicking still only selects the base); the count never changes while painting."
    why_human: "Live WebGL engine + visual judgment."
  - test: "Undo, move the frame, change frames and re-render; reopen a project whose strokes recorded clones with the clone masks present."
    expected: "Every stroke keeps its own variation (no re-roll) through re-render, move, duplicate, undo, script play and Roto."
    why_human: "End-to-end Studio replay; the automated parity suite covers the shared buildBrushForStroke seam only."
  - test: "Delete the base tip (or move clones.json aside) and replay a stroke recorded with a clone."
    expected: "The stroke replays the base tip's bytes; no crash; no different tip appears; the dices count disappears."
    why_human: "Live Studio replay with a mutated machine tip library."
  - test: "Paint and replay with a tip that has no clones."
    expected: "Byte-identical to today."
    why_human: "Live Studio replay; byte identity of the rendered result is a visual/end-to-end judgment."
---

# Quick Task 261212-p1x: Studio paint per-tip variation clones — Verification Report

**Phase Goal:** Give textured tips an optional set of 4 clone masks (identity/H/V/HV flips, each with an independent border-weighted cloud displacement), dev-side pre-generated into the machine tip library as `${baseId}#vN` mask-registry entries. Painting with a cloned tip allocates one clone per stroke at random at pointerdown, binds it on the LIVE engine brush before the first dab, and records it as the stroke textureId; every replay path replays the recorded id. No toggle, no per-tip action; a passive dices+count indicator shows in the Tips chip. No shader or paint-law change. A recorded clone id missing from the machine tip library resolves to the base tip; a tip without clones stays byte-identical.

**Verified:** 2026-12-12T18:25:24Z
**Status:** human_needed
**Re-verification:** Yes — after gap closure (previous report `gaps_found`, 6/7)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A tip WITHOUT clones paints, records and replays byte-identically to today: no clone registry writes, exact pre-change payload key set (D-08) | ✓ VERIFIED | Implementation unchanged since the prior pass (the only commit after it is `da1ae799b`, a single test-file pin). `allocateAquarelleStrokeClone` still returns null with no registered clones; the `tipClones` payload-key-set pin and allocation no-op tests pass in the full app suite (file not among the 3 failing files). |
| 2 | A tip WITH clones allocates exactly one clone per paint stroke with app-side Math.random at the capture pointerdown, the LIVE engine brush binds it before the first dab, and the stroke records it as textureId (D-03, D-07) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Allocation/selection/record/clear behaviorally tested (`aquarelleRecordState.ts:1336-1394`: plain module state, `allocateAquarelleStrokeClone(random = Math.random)`, paint response prefers the pending clone only while `resolveMask` succeeds, reset clears; call sites `PhysicsPaintStudio.tsx:9280`/`:9293`). The live bind-before-first-dab ORDERING is only source-pinned (wiring suite: `applyLiveConfig` at `AquarelleCanvasLayer.tsx:1231` inside the `if (!painting && !disabledRef.current)` capture block); no test mounts the engine. See Human Verification. |
| 3 | Re-render, script play, move, duplicate, undo and Roto replay the recorded `${baseId}#vN` id through buildBrushForStroke and never re-roll; the clone mask resolves to the same bytes the live stroke stamped (D-03, D-07) | ✓ VERIFIED | `aquarelleTextureParity.test.ts` (passed in the full app suite) proves allocate → payload carries clone → serialize→parse→`buildBrushForStroke` twice yields the same tip bytes/fields as the live brush, pending clone unchanged, clone bytes differ from base. Replay paths allocate nothing (the sole allocation call site is the capture willStart). Unchanged since the prior pass. |
| 4 | A recorded clone id missing from the machine tip library resolves to the base tip's mask (same tip, no variation), never crashes, never substitutes; base also absent → procedural tip (D-02) | ✓ VERIFIED | `brushBridge.ts:110-120` `resolveTextureMask` (registered clone keeps its id/bytes; else base id/bytes; neither → null → procedural tip); the package clone block in `brushBridge.test.ts` passed in the full package suite (1441 passed). Unchanged since the prior pass. |
| 5 | A registered clone of a study tip keeps the study sampling law (`isStudyTipTexture` normalizes the clone id), and a clone stroke records its BASE row's textureRotation (D-06) | ✓ VERIFIED | `brushes.ts:394` `STUDY_TIP_TEXTURE_IDS.has(baseIdForCloneId(textureId) ?? textureId)`; package tests pass in the full package suite. `libraryRowFor` normalizes clone ids to the base row (`aquarelleBrushCatalog.ts:272`); the `tipClones` rotation test passes in the full app suite. Unchanged since the prior pass. |
| 6 | The Brush tab → Tips chip shows a passive lucide Dices icon + registered-clone count when the registry holds clones for that tip; no click behavior; never writes aquarelleSelectedTextureId (D-04) | ✓ VERIFIED | `WatercolorTextureStrip.tsx:176-186` renders one `span.watercolor-texture-chip-clones` with `data-clone-count`, `title = n variations`, `Dices size={11} aria-hidden`; no onClick; count walk at `:207-211`, prop at `:247` (Default chip forced 0). Component test passes in the full app suite. CSS rule at `physicsPaintStudio.css:2803`. Unchanged since the prior pass. |
| 7 | Clone mask bytes live only in the machine tip library and the cross-realm snapshot; no clone bytes/rows/catalog rows/chip entries in the .mce project; project data only carries the recorded stroke textureId string (D-01, D-03) | ✓ VERIFIED | Rust reads/writes `clones.json` + content-addressed WebPs only under the HOME library root (`clones_path`, `mask_path`; no command takes a path). Renderer clone masks ride only the `clones` leg of the brush-catalog realm snapshot; no clone references exist in project/pack/save code; the payload codec carries `textureId` as a bounded string and the wire guard strict-decodes any `maskBase64` to exactly `TIP_MASK_BYTES`. Unchanged since the prior pass. |
| — | Success criterion / gate: "All listed gates green" (D-09; Task 3 done: package+app vitest, app tsc) | ✓ VERIFIED | Gap closed at `da1ae799b`: the pin now asserts `if (recorded.points.length === 0) {` (`aquarelleLayerContract.test.ts:704`) matching source `AquarelleCanvasLayer.tsx:792`. Named run 32/32 PASS. Full app suite: 4 failed / 10325 passed / 1 skipped — exactly the 4 documented pre-existing failures in 3 untouched files. App tsc exit 0; package 1441 passed / 8 skipped + check exit 0; generator self-test PASS; Rust `brush_library` 33/33 green. |

**Score:** 6/7 truths verified (1 present, behavior-unverified)

### Advisory (New Scope, Unevidenced)

None. The only Step 7 candidates re-checked this pass were clean: no TBD/FIXME/XXX markers in any of the 26 changed non-planning files, no new stub/hardcoded-empty patterns (no source change since the prior pass except the one-line test pin), and the `it.skip` in `physicPaintBridge.test.ts:4165` is pre-existing (provenance `ad11e96e9`, not in the quick's diff). The cosmetic `gen-tip-clones.mjs` parseArgs message issue is pre-existing, dev-only, already recorded in `deferred-items.md`, and does not affect any must-have (the `next === undefined` check at line 185 is dead because `next` is a function; the message always prints the parsed value).

## Required Artifacts

The automated `query verify.artifacts` verb returned `{all_passed:false, passed:0, total:0}` (exit 1) because this plan declares `must_haves.artifacts` as plain path strings, which the verb does not parse into `{path, provides}` objects; every artifact was verified manually at levels 1-3 (re-checked at HEAD; implementation files are unchanged since the prior pass).

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/brushes/cloneIds.ts` | strict `${baseId}#vN` law, 4 variants, zero imports | ✓ VERIFIED | 51 lines; `CLONE_VARIANT_COUNT = 4` (:21), `cloneIdFor` (:36, null out-of-law), `baseIdForCloneId` (:47, strict `/^([^#]+)#v([0-3])$/`); exported via `brushes/index.ts` (`export * from './cloneIds'`) and the package root; imported by brushBridge, brushes, aquarelleRecordState, aquarelleBrushCatalog, brushLibrary, WatercolorTextureStrip. |
| `packages/efx-watercolor/src/playground/brushBridge.ts` | one clone→base resolver shared by resolveStrokeBrush / strokeTipData / isTexturedBristleResponse | ✓ VERIFIED | `resolveTextureMask` (:110-120) reused at `:134` and `:169`; `resolvedId` carried into the brush textureId; packaged dist carries the exports (app tests resolve them). |
| `app/src-tauri/src/commands/brush_library.rs` | lenient `clones.json` scan leg, catalog-grade validation, cap, orphan/dedup drops | ✓ VERIFIED | `BrushLibraryCloneEntry` (:100 camelCase), `clones` on `BrushLibraryScanResponse` (:135-137), `clones_path` (:170), `read_clone_entries_lenient` (:302-): both digests 64 lower hex, variant ≤3, base in catalog set, slot dedupe, usable 512×512 non-symlinked file, `MAX_CLONE_ENTRIES` 4096 (:47), symlink gates; scan wires the leg at `:393-397`. Rust suite 33/33 green. |
| `app/src/lib/ipc.ts` | `BrushLibraryCloneEntry` + required `clones` on the scan result | ✓ VERIFIED | Present (required field matching Rust camelCase serialization). |
| `app/src/stores/aquarelleBrushCatalog.ts` | clone rows, payload leg, applier union, `libraryRowFor` base normalization | ✓ VERIFIED | `cloneRows`/`replaceCloneRows` (:214-237, compare-then-write), `libraryRowFor` base normalization (:272), builder emits `clones` (:500-501), applier decodes+unions (:565-576), reset clears (:432-438). |
| `app/src/lib/brushLibrary.ts` | boot decode+register clone ids; delete filters clones, keeps siblings+bundled | ✓ VERIFIED | Boot registers `cloneIdFor(baseId, clone.variant)` then one `replaceCloneRows` (:99-107); delete filters clone rows by surviving base ids and rebuilds the registry (:151-166). |
| `app/src/types/physicPaint.ts` | optional `clones` leg behind fail-closed whole-payload guard + duplicate slot refusal | ✓ VERIFIED | `isPhysicPaintBrushCatalogCloneEntry` (:3191) and payload leg validation (:3221). |
| `scripts/gen-tip-clones.mjs` | deterministic dev generator, 4 flips + border-weighted displacement, manifest upsert, self-test, never in a build step | ✓ VERIFIED | 26 KB; FNV-1a + mulberry32 32×32 grid, amplitude ×512, border fade to 0, lossless WebP, sha256 content addressing, refuse-to-differ overwrite, atomic per-base upsert; no reference from any build/config file. `--self-test` PASS this pass (5.28-10.42 ms/variant). |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | pending clone module state + allocate/clear/peek; paint response prefers it; reset clears | ✓ VERIFIED | `pendingStrokeCloneId` (:1336), `allocateAquarelleStrokeClone` (:1347), `clearAquarelleStrokeClone` (:1369), `peekAquarelleStrokeCloneId` (:1374); paint response prefers pending only while it resolves (:1393-1394); reset clears (:3214). |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | allocate in willStart, clear beside the pending mutation ref at stroke end | ✓ VERIFIED | `allocateAquarelleStrokeClone()` at `:9280`, `clearAquarelleStrokeClone()` at `:9293`. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | capture-block live bind; stroke-end/lift/cleanup/vector clears | ✓ VERIFIED | Capture listener (window, capture=true): willStart allocation, lift-gesture clear (:1226), then `applyLiveConfig` (:1231) inside the same `!painting && !disabledRef.current` block; clears at the vector-commit top (:714), the zero-sample block (:792-796, the guard the updated pin asserts), and the engine cleanup (:1450). |
| `app/src/components/physic-paint/view/WatercolorTextureStrip.tsx` | per-base clone count + passive Dices span, no click/selection write | ✓ VERIFIED | `cloneCountById` walk of `listRegisteredMaskIds()` (:207-211); `cloneCount` prop (:133, :247); span rendered only when >0 (:176-186); Default chip forced 0; no onClick. CSS `.watercolor-texture-chip-clones` at `physicsPaintStudio.css:2803`. |

Supporting (plan-implied): `aquarelleLayerContract.test.ts` — the pre-existing zero-sample source pin updated to the block form (the gap-closure change).

## Key Link Verification

`query verify.key-links` returned 0/5 (`Target not referenced in source`) because the heuristic looks for a literal target-path reference, which cross-language (Rust↔TS) and indirect (module-graph) links never carry. All five links were verified manually (unchanged since the prior pass):

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/src-tauri/src/commands/brush_library.rs` | `app/src/lib/ipc.ts` | scan response `clones` array; per-row validation, malformed rows drop individually | WIRED | `BrushLibraryScanResponse.clones` serialized camelCase; TS `BrushLibraryScanResult.clones` required; Rust tests prove per-row drops, orphan drop, slot dedupe, cap, file gates. |
| `app/src/lib/brushLibrary.ts` | `app/src/stores/aquarelleBrushCatalog.ts` | boot decode/register + `replaceCloneRows`; delete filters clones and unions masks | WIRED | `cloneIdFor(baseId, variant)` + `registerMask` + `replaceCloneRows` before one publish; delete path keeps sibling clones and bundled masks in the one registry rebuild (tests cover both). |
| `app/src/stores/aquarelleBrushCatalog.ts` | `app/src/types/physicPaint.ts` | builder emits `clones`; applier unions decoded masks; `libraryRowFor` base normalization | WIRED | `buildBrushCatalogPayload` emits `{baseId, variant, maskBase64?}`; `applyBrushCatalogPayload` decodes and unions into the single `replaceMaskRegistry`; `libraryRowFor('...#vN')` returns the base row. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `packages/efx-watercolor/src/playground/brushBridge.ts` | allocate → paint response prefers pending → snapshot records → `buildBrushForStroke` resolves with clone→base fallback | WIRED | Allocation filters registered `${baseId}#vN` of the selected base; paint response prefers the pending clone; snapshot/payload carry it; replay parity test proves identical bytes. |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | capture pointerdown runs willStart then `applyLiveConfig`; stroke end clears | WIRED | Capture listener calls `onStrokeWillStartRef.current?.()` then `applyLiveConfig(...)` in the same block; Studio clears at stroke end; lift gesture and interrupted/vector paths clear. |

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| Rust scan → renderer | `scanned.data.clones` | real `clones.json` read + per-digest WebP file validation | Yes | ✓ FLOWING |
| Boot registration | clone masks | `ipcBrushLibraryDecode(clone.digest)` → `registerMask` | Yes (decoded 262144 bytes) | ✓ FLOWING |
| Catalog snapshot | `payload.clones[].maskBase64` | `resolveMask(cloneId)` in the main realm | Yes (omitted when unresolved) | ✓ FLOWING |
| Studio applier | decoded clone masks | `decodeBridgeBase64` → `replaceMaskRegistry` beside bundled entries | Yes | ✓ FLOWING |
| Tips chip count | `cloneCountById` | `listRegisteredMaskIds()` registry walk, re-rendered on `brushCatalogGeneration` | Yes (registry, not a static literal) | ✓ FLOWING |
| Stroke record | `textureId` | pending clone from allocation → `aquarellePaintResponse` → snapshot | Yes | ✓ FLOWING |

No static returns, hardcoded empties or unpopulated props found in the clone paths.

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Previously failing gate test (the closed gap) | `pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleLayerContract.test.ts` | 32 passed / 32 | ✓ PASS (was 1 failed / 31 passed) |
| Full app suite (once) | `pnpm --dir app exec vitest run` | 4 failed / 10325 passed / 1 skipped / 96 todo (492 files: 3 failed / 487 passed / 2 skipped) | ✓ PASS — the 4 failing tests are exactly the documented pre-existing set (WR-12 codec, 2 WR-12 controller cases, Pen bag size); the known `physicPaintBridge` load flake passed; none of the failing files is in the quick's diff |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 1441 passed / 8 skipped (56 files) | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Generator determinism/mirrors/border/upsert/timing | `node scripts/gen-tip-clones.mjs --self-test` | PASS; 5.28-10.42 ms/variant; temp root only | ✓ PASS |
| Rust lenient clone scan | `cargo test --manifest-path app/src-tauri/Cargo.toml brush_library` | 33 passed / 0 failed (exit 0) | ✓ PASS |

## Probe Execution

No `scripts/**/tests/probe-*.sh` probes exist and the plan declares none. The closest declared runnable check — `scripts/gen-tip-clones.mjs --self-test` — was executed by the verifier in its own process at HEAD and passed (above).

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261212-p1x | 261212-p1x-PLAN.md | Quick task inside milestone v2.2.0: per-tip variation clones | ✓ SATISFIED | Not present in `.planning/REQUIREMENTS.md` (quick tasks have no roadmap row). All 7 plan truths check out in code (one behavior-unverified); the plan's all-gates-green criterion is now met apart from the documented pre-existing failures. |

Orphaned requirements: none (no REQUIREMENTS.md rows map to this quick).

### Decision Coverage

Handler output: `{ skipped: true, reason: "no trackable decisions" }` (the quick CONTEXT `<decisions>` block is prose-form, not tracked by the gate). Manual check of D-01…D-09 at HEAD: D-01 (dev-only generation, machine library) honored; D-02 (missing clone → base, never substitute) honored; D-03 (automatic activation, recorded textureId is replay truth) honored; D-04 (passive dices+count) honored; D-05 (flips + border-weighted fraction amplitude, deterministic) honored by the generator and its self-test; D-06 (no shader/paint-law change; GPU key `response|texture`) honored — `git diff` shows no shader/engine-law file modified and `brushes.ts` changes only `isStudyTipTexture`; D-07 (app-side random at pointerdown, live bind, replay recorded id, never retroactive) honored; D-08 (no-clone byte identity) honored; D-09 (gates) now honored.

## Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| cloneIds.test.ts | 261212-p1x | 5 | 0 | No | Value | OK |
| brushBridge.test.ts (clone block) | 261212-p1x | 28 | 0 | No | Value/behavioral (byte equality, cache key) | OK |
| aquarelleRecordState.tipClones.test.ts | 261212-p1x | 9 | 0 | No | Behavioral (allocate→select→record→clear) | OK |
| aquarelleTextureParity.test.ts | 261212-p1x | 5 | 0 | No | Behavioral (live vs serialize/parse/replay bytes) | OK |
| watercolorTextureStrip.clones.test.ts | 261212-p1x | 4 | 0 | No | Behavioral (component vnode materialization) | OK |
| aquarelleTipCloneWiring.test.ts | 261212-p1x | 5 | 0 | No | Source-region pin (by repo convention; the engine cannot mount in vitest) | Limited — accounted as behavior-unverified for the ordering truth |
| brushLibrary.test.ts / aquarelleBrushCatalog.test.ts / physicPaintBridge.test.ts | 261212-p1x | 21 / rest / 193 | 0 | No | Behavioral + guard cases | OK |
| aquarelleLayerContract.test.ts | 261212-p1x (gate) | 32 | 0 | No | Source-region pin asserting the zero-sample block guard | OK — the stale pin is updated and green |

Disabled tests on requirements: 0 (the one `it.skip` in `physicPaintBridge.test.ts:4165` is pre-existing, provenance `ad11e96e9`, not introduced by this quick and not the only proof of any plan truth). Circular patterns: none (the generator self-test compares two independent runs plus independent mirror/border oracles, not the system against itself). Insufficient assertions: none identified.

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX/TODO/placeholder/hardcoded-empty stubs in any of the 26 changed non-planning files | — | Clean |
| — | — | No shader or paint-law file changed (`git diff` over the phase range) | — | Clean (D-06) |
| `scripts/gen-tip-clones.mjs` | 185 | Dead `next === undefined` check in the `--amplitude` UsageError message (always prints the parsed value) | ℹ️ Info | Cosmetic, dev-only script; pre-existing; recorded in deferred-items.md; no gate or must-have impact |

## Human Verification Required

The live Studio UAT is the artist's; the dev server was not run.

1. **Clone binds before the first dab (behavior-unverified ordering)**
   **Test:** In Studio, select a cloned tip and paint one stroke; inspect that the very first dab already stamps the allocated variation (not the base mask), and that the recorded textureId equals the clone the live brush bound.
   **Expected:** The clone is bound before the engine's own canvas pointerdown, so dab one already paints the variation; allocation and recording are one id.
   **Why human:** The ordering (window-capture pointerdown → willStart allocation → `applyLiveConfig` inside the same block) is pinned only by source-region assertions; no test mounts the WebGL engine.

2. **Cloned tip paints per-stroke variation**
   **Test:** Import/keep a textured tip, run `node scripts/gen-tip-clones.mjs --id <tip id>`, restart (or trigger a boot scan), paint several strokes with that tip.
   **Expected:** Each stroke varies; the Tips chip shows the dices + 4; the chip stays a base pick (clicking still only selects the base); the count never changes while painting.
   **Why human:** Live WebGL engine + visual judgment; the bind-before-first-dab ordering is source-pinned only.

3. **Replay stability**
   **Test:** Undo, move the frame, change frames and re-render; reopen a project whose strokes recorded clones with the clone masks present.
   **Expected:** Every stroke keeps its own variation (no re-roll) through re-render, move, duplicate, undo, script play and Roto.
   **Why human:** End-to-end Studio replay; the automated parity suite covers the shared `buildBrushForStroke` seam only.

4. **Missing clone degrades to base**
   **Test:** Delete the base tip (or move `clones.json` aside) and replay a stroke recorded with a clone.
   **Expected:** The stroke replays the base tip's bytes; no crash; no different tip appears; the dices count disappears.
   **Why human:** Live Studio replay with a mutated machine tip library.

5. **No-clone tip unchanged**
   **Test:** Paint and replay with a tip that has no clones.
   **Expected:** Byte-identical to today.
   **Why human:** Live Studio replay; byte identity of the rendered result is a visual/end-to-end judgment.

## Gaps Summary

No automated gaps remain. The single prior gap — the gate truth "All listed gates green" — is closed and re-verified at HEAD: review-fix commit `221c7c7f0` changed the zero-sample stroke-end return into a guarded block, and commit `da1ae799b` updated the pre-existing source pin in `aquarelleLayerContract.test.ts:704` to assert `if (recorded.points.length === 0) {`, matching `AquarelleCanvasLayer.tsx:792`. The previously failing named file now passes 32/32 in isolation, and the full app suite reports exactly the 4 documented pre-existing failures (WR-12 codec case, 2 WR-12 controller cases, Pen bag size) in 3 files the quick never touched; the known `physicPaintBridge` load flake passed. Package suite (1441 passed / 8 skipped), package check, app tsc, the generator self-test and the Rust `brush_library` suite (33/33) are green.

The only outstanding item is the behavior-unverified half of truth 2 (the live bind-before-first-dab ordering is source-pinned but no test mounts the WebGL engine), plus the artist Studio UAT that is pending by design. Both are human-verification items, not automated gaps — hence `human_needed`, not `gaps_found`.

## Live UAT — APPROVED (2026-12-13)

The artist validated the feature live in the Studio on 2026-12-13: cloned-tip
strokes vary per stroke (the clone is bound on the live engine before the first
dab), replay (undo / frame move / re-render) keeps each stroke's recorded
variation, a missing clone degrades to the base tip without a crash, and a
no-clone tip is unchanged. The same pass covered the tips-chip child-count
badge, the Studio delete cascade (base + children rows and files removed, shared
content addresses kept) and the `studio-tips` management CLI
(list --category, generate/preview with `--amplitude <a|min..max>`, rename,
move built-in↔custom, attach/detach/delete/import). Status: passed.

---

_Verified: 2026-12-12T18:25:24Z_
_UAT approved: 2026-12-13 (artist)_
_Verifier: Claude (gsd-verifier)_
