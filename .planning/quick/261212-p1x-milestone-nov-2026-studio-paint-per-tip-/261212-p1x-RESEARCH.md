# Quick Task 261212-p1x: Studio paint per-tip variation clones - Research

**Researched:** 2026-12-12
**Domain:** Machine brush-tip library + watercolor textureId seam (efx-watercolor / Studio paint)
**Confidence:** HIGH on mechanism and seams; MEDIUM on the Rust clone-manifest shape (new code, design choice)

## Summary

A painted tip already travels the engine as a plain mask-registry id behind `textureId` — `resolveStrokeBrush` resolves it, `brush.textureId` rides the GPU cache key, and every replay path (live rAF bind, bake, Roto, script play) funnels through the same `buildBrushForStroke` seam. Clones as `${baseId}#vN` registry entries therefore need ZERO shader and ZERO paint-law change, as CONTEXT.md states.

Two seams need real work beyond registry entries. **First, storage:** the machine tip library is Rust-owned at `~/.config/efx-motion/brushes` (HOME env var, deliberately not macOS `~/Library/Application Support`), and the scan's forged-row gate drops any catalog row whose id is not `wc/custom-<digest[..12]>` — so `${baseId}#vN` rows need a Rust read-path change plus lockstep wire type + guard + payload + applier changes. **Second, allocation:** the live engine re-binds its brush every rAF from the one selection law (`aquarelleBrushForActiveTool`), so a clone chosen at pointerdown must enter that same law for the stroke's duration (and be recorded by the existing stroke-end snapshot), not merely be pushed onto the engine once.

**Primary recommendation:** store clones in a new `clones.json` manifest beside `catalog.json` (separate Rust scan leg — leaves the catalog's forged-id gate, delete/rotation mutations and chip listing untouched), resolve `${baseId}#vN` through ONE helper in `brushBridge.ts` that both `resolveStrokeBrush` and `isTexturedBristleResponse` use, and thread a pending-stroke clone id through `aquarelleBrushForActiveTool` so live bind and record can never disagree.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Clone bytes storage + enumeration | Rust backend (`brush_library.rs`) | — | Library root and scan are Rust-owned; renderer never reads files (T-07) |
| Clone generation (dev-side) | Dev script (`scripts/`) | — | Pre-generated only; not shipped code (build-brush-tips precedent) |
| Clone → base fallback resolution | Package core (`brushBridge.ts`) | — | The one seam live/bake/Roto share; Preact-free |
| Per-stroke allocation | Studio child (capture-phase pointerdown) | — | Before first dab; app-side random; never the engine RNG |
| Recording + replay of clone id | Existing stroke payload + `engineAdapter.configure` | — | textureId already round-trips through codec + Roto schema |
| Dices indicator | Studio view (`TextureChip`) | — | Passive; derived from registry ids |

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Clone origin & storage (SUPERSEDES the original per-tip action spec):** Dev-side pre-generated ONLY. Clone masks live in the machine tip library (user folder `~/.config/efx-motion`), never in the `.mce` project. Only developer-chosen tips get clones. There is NO artist generation path: no per-tip action, no regenerate, no removal. No app-side regeneration and no project persistence. On open, clones load from the user folder. An unresolved recorded `${baseId}#vN` resolves to `${baseId}` (same tip, no variation) — never crash, never substitute a different tip.
- **Activation (SUPERSEDES the original per-response toggle spec):** No per-response toggle. Activation is AUTOMATIC: painting with a tip that has clones in the registry allocates one clone per stroke; a tip without clones paints its base. The dices icon + count in the Brush tab → Tips chip is a PASSIVE indicator shown when the registry has clones for that tip. No click behavior. The recorded textureId remains the single source of truth; nothing consults any toggle at replay time.
- **Displacement amplitude:** Amplitude as a FRACTION of the mask, not fixed px: ~4–8% of the 512 px chip (~20–40 mask px), sampled on a 16–32 px coarse grid, bilinearly interpolated, fading to 0 at the chip borders. Fixed px values are rejected: 3 mask px ≈ 0.7 paint px at a 120 px brush reads as no variation.
- **Carried over unchanged:** 4 clones: identity, H, V, HV flips; each with an independent border-weighted cloud displacement. Flips are exact byte mirrors; generation is a pure function of (base mask bytes, clone index). No shader change and no engine paint-law change. Clones are plain mask-registry entries `${baseId}#vN`; GPU cache key stays `response|texture`. At artist paint time with a cloned tip selected: choose one clone with app-side random (true random at pointerdown), set it on the LIVE engine brush before the first dab, and record it as the stroke's textureId. Re-render, script play, move/duplicate/undo and Roto ALWAYS replay the recorded id and never re-roll. Allocation is never retroactive; existing strokes stay byte-identical. Do not consume the engine RNG stream (bristle sets must not shift). A tip without clones is byte-identical to today: no registry writes, no stroke-payload change. Deterministic generation target < 50 ms per tip, no spinner. Gates: `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`; rebuild the package dist before app gates if the package API changes. Do not run the dev server; live UAT is the artist's.

### Claude's Discretion
- Exact displacement field construction (noise/hash scheme), per-clone independent seeds, and the coarse-grid ≤32 px sampling details.
- The dev-side generation entry point (script location/CLI shape) and the developer-chosen tip allowlist mechanism.
- How the clone files are named/laid out inside the machine tip library, consistent with existing tip file conventions.

### Deferred Ideas (OUT OF SCOPE)
None declared — CONTEXT.md carries no Deferred section. Task Boundary in CONTEXT.md (`## Task Boundary`) is the scope fence: optional 4-clone set, `${baseId}#vN` registry entries, per-stroke random allocation, recorded id is replay truth.

## Findings — the six research questions

### Q1. Machine tip library: where clones live and load

- **Root (user's premise CONFIRMED):** `~/.config/efx-motion/brushes` on macOS — HOME env var, explicitly not the `dirs` crate. `[VERIFIED: app/src-tauri/src/commands/brush_library.rs:132-135]` — `PathBuf::from(std::env::var("HOME").unwrap_or_else(|_| "/tmp".into())).join(".config/efx-motion/brushes")`.
- **File format:** one lossless WebP per entry, alpha = mask, RGB = 255, `<sha256>.webp`; read back by extracting alpha at exactly 512×512 / 262,144 bytes. Catalog is `catalog.json` `{ version: 1, entries }`. `[VERIFIED: app/src-tauri/src/commands/brush_library.rs:137-143]`, `[VERIFIED: app/src-tauri/src/services/frame_codec.rs:42-69,155-174]`.
- **Id law:** `format!("wc/custom-{}", &digest[..12])` `[VERIFIED: brush_library.rs:303-305]`; digest = exactly 64 lower-case hex `[VERIFIED: brush_library.rs:147-152]`.
- **BLOCKER for catalog-row reuse:** the lenient scan drops forged rows: `if !valid_digest(&entry.digest) || entry.id != id_for_digest(&entry.digest) { continue; }` `[VERIFIED: brush_library.rs:239]`. A `${baseId}#vN` catalog row would be DROPPED on scan. Mutations also rewrite the whole catalog (`read_catalog`/`write_catalog` :180-209), so a new field on rows must be added to the Rust struct or it is silently dropped.
- **Implication:** a Rust read-path change is REQUIRED. Recommended: new `clones.json` beside `catalog.json` (`{ version: 1, entries: [{ baseDigest|baseId, digest, variant }] }`), read by a scan leg with the same lenient/validation discipline, returned as a separate `clones` array in the scan response. This leaves the catalog forged-id gate, delete/rotation mutations and chip listing untouched. (Alternative: add `variantOf` to catalog rows + relax the id gate — touching every catalog consumer; not recommended.)
- **Bundled tips are NOT in the machine folder** (correcting a task premise): they are APP ASSETS `wc/default-*` loaded per-realm via `import.meta.glob('../assets/brush-tips/*.mask')` `[VERIFIED: app/src/stores/builtinBrushTips.ts:86-90,115-117]`. Clones keyed by baseId string work uniformly for bundled and imported bases, but only library-folder files can carry clone bytes.
- **Boot:** main realm `loadBrushLibrary()` then `loadBuiltinBrushTips()` `[VERIFIED: app/src/main.tsx:118-131]`; Studio realm only `loadBuiltinBrushTips()` `[VERIFIED: main.tsx:105-112]` — clones reach the Studio solely via the cross-realm payload.
- **App orchestration:** `loadBrushLibrary()` → decode each digest → `registerMask(entry.id, mask)` → `replaceLibraryEntries` → `publishBrushCatalog()` (REPLACE-ONLY). Delete rebuilds the registry: `replaceMaskRegistry([...remainingMasks, ...builtinMaskEntries()])` `[VERIFIED: app/src/lib/brushLibrary.ts:111-145]` — clone masks must be unioned here too. Studio applier: `replaceMaskRegistry([...masks, ...builtinMaskEntries()])` `[VERIFIED: app/src/stores/aquarelleBrushCatalog.ts:470-503]`; payload builder `buildBrushCatalogPayload` `[VERIFIED: aquarelleBrushCatalog.ts:430-447]`.
- **Wire guard is exact-keyed:** entry `hasOnlyKeys(['tip', 'digest', 'textureRotation', 'maskBase64'])` `[VERIFIED: app/src/types/physicPaint.ts:3151-3164]`; payload `hasOnlyKeys(['libraryRevision', 'entries', 'unavailableTipIds'])`, refuses unknown keys WHOLE `[VERIFIED: physicPaint.ts:3172-3181]`; digest guard `/^[0-9a-f]{64}$/` `[VERIFIED: physicPaint.ts:3092-3094]`. Tip wire accepts any non-empty string id (`isTipRecord`: only `typeof rec.id !== 'string' || rec.id.length === 0`) `[VERIFIED: packages/efx-watercolor/src/brushes/pack.ts:49-64]` — so `#` in ids passes the pack carrier.
- **Chips must not list clones:** `libraryRows` → `libraryRowToTip` `[VERIFIED: aquarelleBrushCatalog.ts:202-216]` → `customBrushTips` → `textureEntries` renders every row as a chip `[VERIFIED: WatercolorTextureStrip.tsx:71-86,172-227]`. A separate `clones` leg (not `entries`) keeps clones out of the strip by construction.

### Q2. textureId seam: live bind, record, replay

- **ONE resolution seam:** `resolveStrokeBrush` — `const mask = textureId ? resolveMask(textureId) : null`; `textureId: mask ? textureId : null` `[VERIFIED: packages/efx-watercolor/src/playground/brushBridge.ts:101-126]`. `buildBrushForStroke` wraps it `[VERIFIED: brushBridge.ts:150-171]`. This is where the `${baseId}#vN` → `${baseId}` fallback belongs — it serves live (`applyLiveConfig`), bake/replay (`engineAdapter.configure`) and Roto alike.
- **Duplicate direct resolve:** `isTexturedBristleResponse` calls `resolveMask(textureId)` directly `[VERIFIED: brushBridge.ts:135-142]` — must use the same helper or a missing clone loses the stroke-anchored law.
- **Live bind per rAF:** `applyLiveConfig` reads `aquarelleBrushForActiveTool()` and binds `engine.setBrush(buildBrushForStroke(selection.brushId, { textureId: selection.textureId, ... }))` `[VERIFIED: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:401-425]`; also `engine.clearTipTextures()` on maskGeneration change (:374-378). A clone chosen only at pointerdown would be overwritten by the next rAF unless it enters the selection law.
- **Selection law + record:** `aquarelleBrushForActiveTool` `[VERIFIED: app/src/components/physic-paint/view/aquarelleRecordState.ts:1297-1324]`; `aquarellePaintResponse` guards `textureId: textureId !== null && resolveMask(textureId) !== null ? textureId : null` `[VERIFIED: aquarelleRecordState.ts:1331-1347]`; `snapshotAquarelleRecord` records textureId/rotation `[VERIFIED: aquarelleRecordState.ts:1448-1483]`; `buildAquarelleStrokePayload` spreads conditionally `[VERIFIED: aquarelleRecordState.ts:1486-1511]`.
- **Pointerdown hook (allocations belongs here):** capture-phase window listener registered BEFORE the engine's own `[VERIFIED: AquarelleCanvasLayer.tsx:1179-1214]` — carries the lift refusal, `cancelPendingDrySettleCaptures()`, and `if (mutationId !== null) engine.setRandom(strokeRandomForMutationId(mutationId))` (:1210-1211). Clone allocation: same handler, skip when `liftGesture` or `painting`/`disabledRef`, pick with app-side `Math.random()` (NOT `strokeRandomForMutationId` — engine RNG stream must not shift), write the pending clone into the selection law AND bind `engine.setBrush(...)` synchronously so the first dab uses it.
- **MutationId seam:** `handleAquarelleStrokeWillStart` allocates the mutationId and stashes it `[VERIFIED: app/src/components/physic-paint/PhysicsPaintStudio.tsx:9271-9275]`; stroke end consumes it (:9276-9281) — the pending-clone id can ride the same ref lifecycle (set/cleared with the pending mutationId).
- **Stroke-end record:** spreads `textureId` only when `recordedTool !== 'lift' && snap.textureId !== null` `[VERIFIED: AquarelleCanvasLayer.tsx:812-823]` — if the snapshot's selection law returns the clone, recording needs no new code.
- **Replay:** `engineAdapter.configure` binds `textureId: tool === 'lift' ? null : payload.textureId ?? null` `[VERIFIED: packages/efx-watercolor/src/adapter/engineAdapter.ts:422-448]`. Payload/Roto/codec all accept any non-empty string: `[VERIFIED: packages/efx-watercolor/src/payload/codec.ts:143-150]`, `[VERIFIED: app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts:534,613-622]` (accepts integer `textureRotation` in −180..180; note the refusal-describe path at :535 still refuses rotation — pre-existing inconsistency, exercised only by clone strokes if they ever carry rotation).
- **GPU identity:** `brushTipCacheKey` = `` `${b.id}|${b.textureId ?? ''}` `` `[VERIFIED: packages/efx-watercolor/src/playground/brushes.ts:178-180]` — a registered clone id keeps its own cache entry; a missing clone resolved to the base bytes should key as the base id.
- **GOTCHA — study tips:** `STUDY_TIP_TEXTURE_IDS` = the three `wc/default-bristle-solid*` ids, "Explicit ids, never a prefix predicate"; `isStudyTipTexture` does exact Set membership `[VERIFIED: brushes.ts:373-390]`. A REGISTERED study-tip clone must still take the study sampling law — normalize the clone id to its base before the Set lookup (a `baseIdForCloneId` helper, not a prefix shortcut).

### Q3. Mask registry

Any non-empty string id with exactly `TIP_MASK_BYTES` (262,144) is writable; `#` is unrestricted. `isWritable` `[VERIFIED: packages/efx-watercolor/src/brushes/maskRegistry.ts:36-41]`; `registerMask`/`replaceMaskRegistry`/`resetMaskRegistry`/`resolveMask`/`listRegisteredMaskIds`/`maskGeneration` `[VERIFIED: maskRegistry.ts:47-90]`. `TIP_MASK_EDGE = 512`, `TIP_MASK_BYTES = 262144` `[VERIFIED: packages/efx-watercolor/src/brushes/deriveMask.ts:49-52]`. `replaceMaskRegistry` REPLACES — every registry rebuild (library delete, Studio payload apply) must union clone entries or they vanish. The dices count is derivable from `listRegisteredMaskIds()` filtered by `baseIdForCloneId(id) === baseId` (change signal: `maskGeneration`/`brushCatalogGeneration`).

### Q4. Tips chip UI (dices + count, passive)

`TextureChip` is the mount point: button with `data-testid={`watercolor-texture-chip-${textureId ?? 'default'}`}`, a 44px mask canvas, and a name span `[VERIFIED: app/src/components/physic-paint/view/WatercolorTextureStrip.tsx:121-170]`; the strip renders sections from `textureSections` and already re-renders on `brushCatalogGeneration` `[VERIFIED: WatercolorTextureStrip.tsx:172-227]`. Add an inline, non-interactive span (lucide `Dices` + count, e.g. `title="N variations"`) inside the chip when the registry holds clones for that id; no click handler, no selection write. `Dices` exists in lucide-preact `[VERIFIED: app/node_modules/lucide-preact/dist/esm/icons/dices.mjs]`; import precedent `[VERIFIED: WatercolorBrushLibrary.tsx:65]`. Because clones never enter `aquarelleSelectedTextureId`, the chip highlight and the response/tool memory restore paths (`restoreAquarelleTextureId`) stay untouched.

### Q5. Dev-side generation entry point

Precedents: `scripts/build-brush-tips.ts` (run once by hand, not in any build/package step) and `scripts/gen-bristle-solid-mask.mjs` (plain .mjs, ImageMagick for geometry, writes raw 262,144-byte masks, FNV-1a digest) `[VERIFIED: scripts/ headers]`. Recommended: `scripts/gen-tip-clones.mjs` — CLI takes the developer-chosen tip (`--id wc/custom-…` or `--digest`, repeatable), reads `~/.config/efx-motion/brushes/catalog.json`, decodes `<digest>.webp` alpha to R8 via `magick` (7.1.2 verified), derives 4 variants purely from (base mask bytes, variant index) with a mulberry32-style seeded field (precedent `[VERIFIED: packages/efx-watercolor/src/adapter/engineAdapter.ts:148-157]`), border-weighted fade, 16–32 px coarse grid bilinear, 4–8% amplitude; writes lossless WebP (alpha = mask, RGB = 255) per variant plus sha256, and upserts `clones.json`. Determinism: variant BYTES are the pure function; file digests are content addresses only. Suggested variant law (discretion): `variant_n = displace(flip_n(base), seed = hash(baseDigest, n))` — flip first so "exact byte mirrors" is defined on the base, H/V/HV = exact byte mirrors before displacement.

### Q6. Tests and gates

Existing homes: `packages/efx-watercolor/src/playground/brushBridge.test.ts` (fallback + resolution law), `app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts` ("live, bake and replay agree on the (brushId, textureId) pair"). Add: package unit tests for `baseIdForCloneId` + clone→base fallback + study-tip normalization; app tests for the pending-clone selection law (allocate → snapshot records clone; cleared after stroke end; never writes `aquarelleSelectedTextureId`), allocation helper range/random separation, and the TextureChip indicator. Gates per CONTEXT: package `vitest run`, app `vitest run`, `tsc --noEmit`; rebuild package dist before app gates if package API changes — app vitest has NO aliases and resolves the package through dist `[VERIFIED: app/vitest.config.ts:1-11]`. Rust compiles via the app build (cargo 1.93.1 available); no dev server.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Clone→base id parsing | Ad-hoc string splits at each call site | ONE `baseIdForCloneId` in the package | Three consumers (resolve, study-tip predicate, chip count) must agree |
| Deterministic field noise | New hash family | mulberry32/FNV-1a precedents | Already the engine/script convention |
| Live/record binding | A second brush getter for clone strokes | The pending-clone inside `aquarelleBrushForActiveTool` | The one-law comment exists precisely to prevent live/record divergence |
| Mask registration | Appending to the registry ad hoc | `replaceMaskRegistry` unions at every rebuild, as today | Replace-only law drops anything not unioned |
| Randomness | Engine RNG / `strokeRandomForMutationId` | `Math.random()` + recorded id | Engine stream must not shift; recorded id is replay truth |

## Common Pitfalls

1. **Catalog forged-id gate** silently drops `${baseId}#vN` rows — the scan change (or a separate manifest leg) is mandatory, and Rust mutations rewrite the whole catalog.
2. **Payload guards are exact-keyed and fail-closed** — a `clones` leg requires lockstep type + `hasOnlyKeys` + builder + applier changes or every payload is refused whole.
3. **Per-rAF live bind overwrites a one-shot pointerdown brush** — the clone must live in the selection law for the stroke duration.
4. **`isStudyTipTexture` exact Set** — registered clones of the three study tips must normalize to base or they change sampling law.
5. **Registry replacements** (library delete, Studio payload apply) drop un-unioned clone masks.
6. **Lift must never allocate or record a clone** — gate the allocation on the same `liftGesture` the capture handler already computes.
7. **Vector strokes have no engine pointerdown** — `handleAquarelleStrokeEnd` already tolerates a pending-less commit; keep clone allocation paint-only and never retroactive.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Rust scan should expose clones via a separate `clones.json` leg rather than catalog rows | Q1 | Planner chooses catalog fields instead; larger Rust/wire delta, same seams |
| A2 | Variant law order (flip then displace) | Q5 | Flip/displace order is Claude's discretion; bytes differ, contract unaffected |
| A3 | Clone strokes record `textureRotation` via base-row lookup (clones have no library row) | Q2 | If left as today's `?? 0`, rotated base tips lose rotation on clone strokes |
| A4 | Pending-clone threaded through `aquarelleBrushForActiveTool` (vs a parallel getter) | Q2 | Alternative wiring could split live/record — the exact divergence the one-law guards against |

## Validation Architecture

Config: `workflow.nyquist_validation: true` (exists — section included).

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (app + package), run mode only |
| Config file | `app/vitest.config.ts` (no aliases — dist resolution) |
| Quick run | `pnpm --dir packages/efx-watercolor exec vitest run <file>` / `pnpm --dir app exec vitest run <file>` |
| Full suite | `pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run` |

### Phase Requirements → Test Map (UAT rows → automated floor)
| Req | Behavior | Test Type | Command | File Exists? |
|-----|----------|-----------|---------|--------------|
| UAT-1 | No-clone tips byte-identical | unit | package `vitest run brushBridge.test.ts` | ✅ extend |
| UAT-2 | Dices + count shown for cloned tip | unit | app `vitest run` (TextureChip/new view test) | ❌ Wave 0 |
| UAT-3 | Allocation recorded; replay never re-rolls | unit | app `vitest run aquarelleTextureParity.test.ts` + recordState test | ✅ extend |
| UAT-4 | Reopen replays recorded clone | unit | package `brushBridge.test.ts` fallback + payload round-trip | ✅ extend |
| UAT-5 | Missing clone resolves to base, never crashes | unit | package `brushBridge.test.ts` | ✅ extend |

### Wave 0 Gaps
- [ ] TextureChip indicator test (new file or additive to a view test)
- [ ] Pending-clone allocation test (recordState/engine seam)
- [ ] Rust scan clone-leg test (if Rust unit tests exist in `brush_library.rs`) — else covered by app-level guard tests
- [ ] Rebuild package dist before app gates if package API changes

## Security Domain

ASVS V5 (input validation) applies at every new boundary: `clones.json` rows validated exactly like catalog rows (64-hex digests, variant bounded 0–3, file regular/size-capped/non-symlinked 512×512); the wire guard stays fail-closed whole-payload; ids remain non-empty bounded strings. No auth/session/crypto surface is touched. Threat pattern: a hostile `clones.json` claiming a clone id pointing at forged bytes — mitigation is digest-validation + the fixed library root (no renderer-supplied paths, T-07) + `.webp` dimension gate.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | dev script, tests | ✓ | v24.15.0 | — |
| pnpm | gates | ✓ | 10.27.0 | — |
| ImageMagick (`magick`) | clone WebP encode/decode | ✓ | 7.1.2-24 | package `deriveMask`/hand decode (not preferred) |
| cargo | Rust scan change build | ✓ | 1.93.1 | — |

## Open Questions (RESOLVED)

1. **Clone enumeration vs base deletion:** if the artist deletes the base tip, its clones' manifest rows reference a missing base. **RESOLVED:** the scan drops orphan clones — `read_clone_entries_lenient` keeps a row only when its `baseDigest` has a catalog row, and boot also filters clone rows by surviving base, so no invisible clone can ever allocate (plan Task 2, Rust Test 1 + App Test 5).
2. **Rotation on clone strokes:** clones have no library row. **RESOLVED:** A3 adopted — `libraryRowFor` normalizes clone ids through `baseIdForCloneId`, so a clone stroke records the BASE row's `textureRotation` (plan Task 2 App Test 6; Task 3 Test 2).
3. **Roto `textureRotation` describe-path inconsistency** (`:535` refuses what `:613-622` accepts): pre-existing. **RESOLVED:** no new schema handling — existing Roto schema `textureId`/`textureRotation` round-trip tests (`physicsPaintRotoScriptSchema.test.ts` "textureRotation on the script engine slot", `physicsPaintRotoDuplicateScript.test.ts` textureId preservation) cover the carrier, and the plan's parity extension pins a recorded clone id replaying to the same (brushId, textureId) pair without re-rolling (plan Task 3 Test 4).

## Metadata

**Confidence breakdown:**
- Seams & storage facts: HIGH — every claim read from source this session with verbatim lines
- Design (manifest leg, pending-clone wiring): MEDIUM — new code, multiple valid shapes; recommendation justified in-session
- Dev script mechanics: MEDIUM-HIGH — precedents verified; encoding path standard

**Research date:** 2026-12-12
**Valid until:** ~2027-01-12 (stable internal codebase; re-check only if brush library or textureId seam changes)
