---
phase: 261212-p1x
reviewed: 2026-12-12T18:09:05Z
depth: quick
files_reviewed: 25
files_reviewed_list:
  - app/src-tauri/src/commands/brush_library.rs
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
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
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 261212-p1x: Code Review Report

**Reviewed:** 2026-12-12T18:09:05Z
**Depth:** quick (pattern pass + semantic focus on the six requested areas)
**Files Reviewed:** 25
**Status:** issues_found

## Summary

Reviewed the per-tip variation-clone quick (the three commits `6726e98c2`,
`967f47804`, `39422203c`): the clone-id grammar, the Rust lenient `clones.json`
scan leg, the cross-realm wire leg and its fail-closed guard, the per-stroke
allocation/recording lifecycle, the registry replace-only unions and the
dev-side generator. No `<structural_findings>` or external-reviewer evidence
was supplied, so there is no fallow section.

The declared laws hold under tracing: `cloneIdFor`/`baseIdForCloneId` are a
strict inverse (`^([^#]+)#v([0-3])$`), the fallback never substitutes a foreign
tip (unregistered clone → base bytes + base id, then procedural tip), the study
tip check normalizes clone ids, allocation is app-side `Math.random` only (the
engine's per-mutation stream is untouched), every production registry
replacement includes clone masks + bundled assets (boot, payload apply, delete),
`map` rotation resolves clones to their base row, and the generator is
deterministic with exact flips, a zero-exact border ring, a preserving atomic
manifest upsert and a digest-collision overwrite refusal (`--self-test` green).

The known non-issues were confirmed and are not re-flagged: the four documented
pre-existing full-suite failures, the `aquarelleLightRenderPaths` pin now
expecting 3 `applyLiveConfig` call sites, and the generator's `--amplitude`
UsageError wording. No hardcoded secrets, dangerous functions, debug artifacts,
empty catches or commented-out code appear in the added diff lines (the
`console.log` hits are the dev CLI's own output).

Three warnings and two info items follow. The main robustness gap is that the
pending per-stroke clone has no cleanup on the two gesture-interruption paths
that never reach the Studio's stroke-end handler, so a stale clone can be
recorded by the next vector commit.

## Warnings

### WR-01: Pending stroke clone survives gestures that never forward a stroke end — the next vector commit records a stale variation

**File:** `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:788`, `:1416-1445`, `:710-731`; `app/src/components/physic-paint/view/aquarelleRecordState.ts:1392-1395`

**Issue:** The pending clone (`pendingStrokeCloneId`) is cleared in exactly three
production places: the Studio stroke-end handler
(`PhysicsPaintStudio.tsx:9293`), the lift-gesture pointerdown branch
(`AquarelleCanvasLayer.tsx:1216`) and the record-state reset
(`aquarelleRecordState.ts:3214`). Allocation happens once per paint pointerdown.
Every ordinary stroke reaches the Studio clear — but two interruption paths do
not:

1. The engine's stroke-end handler early-returns on a zero-sample stroke
   (`if (recorded.points.length === 0) return;`, line 788) **before** forwarding
   to `onStrokeEndRef` (line 847). The branch is currently believed unreachable
   through this engine (pointerdown always pushes one sample), but it exists
   precisely as "a stroke ended without a record" — and as written it is the one
   branch that ends the stroke lifecycle silently, skipping the new cleanup.
2. A canvas remount mid-stroke: the canvas is keyed `${width}x${height}`
   (line 1565), so a resize remounts it, `attachEngine(null)` runs, and the
   cleanup closure (lines 1416-1445) destroys the engine without emitting any
   stroke end. Neither the Studio clear nor the lift clear runs.

Either leak leaves `pendingStrokeCloneId` set. The next consumer is
`handleVectorCommit` (lines 710-731), which builds the vector stroke from
`snapshotAquarelleRecord()`; `aquarellePaintResponse()` prefers the pending
clone while its mask resolves (`aquarelleRecordState.ts:1392-1395`). So one
vector stroke silently records a random `${baseId}#vN` variation instead of the
selected base tip — and the recorded `textureId` is permanent replay truth.
The Studio's own comment at `PhysicsPaintStudio.tsx:9284-9286` ("a vector
commit ... simply receives whatever was pending — or a fresh allocation")
confirms no allocation exists on the vector path, so "whatever was pending"
can only ever be a leftover. The same window also feeds
`aquarellePaintFullPressureSize`/`aquarellePaintSizePx` with the stale clone.

**Fix:** Clear in both interruption paths. The layer already imports
`clearAquarelleStrokeClone` (line 57):

```ts
const recorded = recordRawSamples(raw);
if (recorded.points.length === 0) {
  // A stroke that ends without a record never reaches the Studio's
  // stroke-end clear — drop the reserved clone here.
  clearAquarelleStrokeClone();
  return;
}
```

and add `clearAquarelleStrokeClone();` to the `cleanupRef.current` closure
(beside `cancelPendingDrySettleCaptures()`). Belt-and-braces, clear at the top
of `handleVectorCommit` before the snapshot — that path never allocates a
clone, so any pending clone there is stale by construction.

### WR-02: The clones wire guard accepts duplicate `(baseId, variant)` slots

**File:** `app/src/types/physicPaint.ts:3219-3225`

**Issue:** The payload guard refuses duplicate ids on the `entries` leg
(lines 3223-3224) but not duplicate slots on the `clones` leg. Two rows for the
same `${baseId}#vN` with different `maskBase64` values pass validation;
`applyBrushCatalogPayload` (`aquarelleBrushCatalog.ts:558-573`) then registers
both masks and `replaceMaskRegistry` keeps the LAST one — payload order decides
which variation bytes a recorded stroke replays, and `cloneRows` carries the
duplicate into later republished payloads. The native scan leg already dedupes
slots (`seen_slots`, `brush_library.rs:332`), so the wire guard is the outlier
at the trust boundary: the stated fail-closed posture is "refuse the payload
whole on any ambiguity".

**Fix:**

```ts
if (value.clones !== undefined) {
  if (!Array.isArray(value.clones) || value.clones.length > PHYSIC_PAINT_BRUSH_CATALOG_MAX_ENTRIES) return false;
  if (!value.clones.every(isPhysicPaintBrushCatalogCloneEntry)) return false;
  const slots = value.clones.map((clone) => `${clone.baseId}#${clone.variant}`);
  if (new Set(slots).size !== slots.length) return false;
}
```

### WR-03: `clones.json` manifest read skips the regular-file/symlink gates the mask reader applies — a FIFO at the manifest path hangs the boot scan

**File:** `app/src-tauri/src/commands/brush_library.rs:301-310`

**Issue:** `read_clone_entries_lenient` opens with `fs::metadata(&path)` (which
follows symlinks) and a `len()` check only, then calls `fs::read`. A FIFO named
`clones.json` reports `len() == 0`, passes both checks, and blocks the boot scan
forever — the exact hazard the mask-file gate documents and guards against
(comment at lines 343-347: "A FIFO or a device is not a regular file and is
refused here — before any `open`, which on a FIFO would block the boot scan
forever"). A symlinked manifest is followed and parsed; its bytes only feed
digest-validated rows, so there is no path traversal — the read is merely an
unbounded, non-regular-file read on a new boot-scan surface. The mutation reader
`read_catalog` (lines 213-229) shows the correct posture:
`reject_symlink` + `metadata.is_file()` before the read. The same shape already
exists for `catalog.json`'s lenient reader (lines 249-259); fix both with the
shared gate while touching this leg.

**Fix:**

```rust
let path = clones_path(root);
if reject_symlink(&path, "brush library clones").is_err() {
    return Vec::new();
}
let Ok(metadata) = fs::metadata(&path) else {
    return Vec::new();
};
if !metadata.is_file() || metadata.len() > MAX_CATALOG_BYTES {
    return Vec::new();
}
```

## Info

### IN-01: Clone slot ids are not content-addressed — regeneration changes replay bytes under the same recorded id

**File:** `packages/efx-watercolor/src/brushes/cloneIds.ts`; `scripts/gen-tip-clones.mjs`

**Issue:** A stroke records `${baseId}#vN`; the replay bytes are whatever the
machine's current `clones.json` maps to that slot. Regenerating with a different
`--amplitude` (or a different ImageMagick version) writes the variation at a new
digest and re-points the manifest — silently changing the look of already-saved
strokes — while base tips stay immutable (`wc/custom-<digest12>` is
content-derived). This is inherent to the slot-id design (the recorded id is the
declared replay truth; there is no per-clone content address), so it is a
documented tradeoff, not a blocker. If immutable replay is wanted later, embed
the clone digest in the recorded id (e.g. `${baseId}#vN@<digest12>`) and resolve
content-addressed; meantime the UAT/docs should state "regenerating variations
changes the look of existing strokes".

**Fix:** No code change required for this quick; record the consequence where
the generator is documented.

### IN-02: Deleting a base texture leaves its clone files and `clones.json` rows behind

**File:** `app/src-tauri/src/commands/brush_library.rs:513-535`

**Issue:** `delete_library_entry_at` removes `<digest>.webp` and the catalog row
only. The base's clone WebPs and manifest rows stay on disk. The session drops
the clone rows from the store (`brushLibrary.ts:150-154`) and the lenient scan
drops the rows as orphans — but re-importing the same bytes (same digest → same
`wc/custom-<digest12>` id) re-lists the old clones immediately, and disk is
never reclaimed. If content identity ("same bytes, same identity, same
variations") is the intended law, document it; otherwise delete should also drop
the base's manifest rows (and unreferenced clone files).

**Fix:** If a full delete is wanted: in `delete_library_entry_at`, after the
catalog rewrite, `retain` the clone manifest rows where `base_digest != digest`
and rewrite atomically; remove dropped rows' files when no catalog row or
surviving clone row references them.

---

_Reviewed: 2026-12-12T18:09:05Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
