---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 05
subsystem: bridge-types-store
tags: [typescript, preact-signals, tauri-events, decals, bridge, guards, image-store]
requires:
  - phase: 65-01
    provides: "convertDecalPack(jsonPath, existing) seam, MceDecalSet/MceLibraryImageRef wire types and the convert_decal_pack Tauri command"
provides:
  - "isMceLibraryImageRef total guard and decalRefs validation on both library/import result guards plus the decal gallery kind"
  - "PhysicPaintImageLibraryStatePorts.getDecalRefs and PhysicPaintImageImportStatePorts.importDecals (convertDecalPack over pack folders, existing-set match, non-.json rejection)"
  - "applyPhysicPaintImageImportRequest decal branch with named missing-port/throw/null errors and verbatim per-file errors"
  - "requestImageImport kind widened to 'image' | 'audio' | 'decal'"
  - "imageStore decalSets/libraryDecalRefs signals, addDecalSet, toMceLibraryDecalRefs, loadFromLibraryDecalRefs and getById decal synthetic record"
affects:
  - 65-06
  - 65-07
actuals:
  tokens: 10020
  tasks: 2
  commits: 4
plan_head_before: 2a52c032408556423aea101716fc833dcd96e365
plan_head_after: ab731ab4efe2fe539187b6b1567802d04b1f1035
tech-stack:
  added: []
  patterns:
    - "Fail-closed wire guards: hasOnlyKeys exact-key lists plus total per-entry guards (isMceLibraryImageRef) before any store write"
    - "Main-realm import handler branches mirror audio: missing port / throw / null each map to a named ok:false error; success keeps per-file errors verbatim"
    - "Decal library refs are absolute-path disk references; imageStore.getById synthesizes an ImportedImage view (project_path = source_path) without copying media"
key-files:
  created: []
  modified:
    - app/src/types/physicPaint.ts
    - app/src/types/physicPaint.test.ts
    - app/src/lib/physicPaintBridge.ts
    - app/src/lib/physicPaintBridge.test.ts
    - app/src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts
    - app/src/stores/imageStore.ts
key-decisions:
  - "imageStore.getById resolves decal refs to a synthetic ImportedImage whose project_path is source_path and thumbnail_path is the ref thumbnail_path (T-65-23) — only ref fields are exposed."
  - "importDecals resolves the pack folder as the JSON parent, or the grandparent when the parent is original_quixel_files, and passes the existing decal_set matching folder_path to convertDecalPack."
  - "The import decal branch mirrors audio: missing port → 'Decal import is unavailable', throw → 'Decal import failed: <error>', null → 'Decal import failed', success → images: [] with errors verbatim and decalRefs carrying refs."
  - "requestImageImport forwards kind ?? 'image' with kind widened to 'image' | 'audio' | 'decal'; requestImageLibrary kind stays 'image' | 'audio' (its image branch always carries decalRefs)."
patterns-established:
  - "Decal library refs derived from a converted MceDecalSet: id, original_filename = basename(maps.diffuse.path), source_path = maps.diffuse.path, thumbnail_path, width, height, format 'webp'"
  - "loadFromLibraryDecalRefs validates the whole entry list before a single batch write and names the offending index in the thrown error"
requirements-completed: [PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "isMceLibraryImageRef validates the seven exact wire keys (non-empty strings, positive integer dims); both result guards accept valid/absent decalRefs and reject malformed refs or unknown keys; isGalleryKind and both request kinds accept decal"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/types/physicPaint.test.ts#decal library ref guards (65-05, D-03, D-12, D-15, T-65-21)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/types/physicPaint.test.ts (70 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Library branch returns decalRefs from getDecalRefs (default []); import decal branch maps missing port/throw/null to named ok:false errors and success to ok:true with images [], verbatim errors and decalRefs; requestImageImport forwards kind 'decal' with 'image' default"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs (10 tests)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts#image library bridge pair decalRefs: [] exact shape"
        status: pass
    human_judgment: false
  - id: D3
    description: "importDecals rejects non-.json paths, resolves pack folder including original_quixel_files, passes the existing decal_set for that folder to convertDecalPack, adds each converted set to imageStore, and returns refs plus verbatim per-file errors (thrown port → null)"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMPORT DECALS PORT: rejects non-json paths, resolves original_quixel_files folders, passes the existing set and adds each converted set"
        status: pass
    human_judgment: false
  - id: D4
    description: "imageStore holds decalSets/libraryDecalRefs signals with idempotent addDecalSet, toMceLibraryDecalRefs mapping Diffuse path and thumbnail, validating loadFromLibraryDecalRefs, getById decal synthetic record preferring image matches, and reset clearing both signals"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMAGE STORE: addDecalSet is idempotent by id and marks dirty; toMceLibraryDecalRefs maps the Diffuse path"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMAGE STORE: loadFromLibraryDecalRefs validates every entry before writing and throws a named error on a malformed ref"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMAGE STORE: getById resolves a decal ref and decal set to a synthetic ImportedImage and prefers an image match"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMAGE STORE: reset clears decalSets and libraryDecalRefs"
        status: pass
    human_judgment: false
duration: 10min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 05: Bridge Decal Branch, importDecals Port and imageStore Decal Refs Summary

**Decal results cross the main-realm bridge under fail-closed isMceLibraryImageRef guards, pack JSONs convert through the importDecals port into imageStore decalSets/libraryDecalRefs, and getById resolves a decal ref to a synthetic absolute-path ImportedImage**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-15T11:00:19Z
- **Completed:** 2026-12-15T11:10:08Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- `types/physicPaint.ts`: `isMceLibraryImageRef` total guard (exact 7 keys, non-empty strings, positive integer width/height), `decalRefs?: MceLibraryImageRef[]` on both library and import result shapes with fail-closed validation in both `hasOnlyKeys` guards, `isGalleryKind` accepts `decal`, and both request `kind` fields widen to `'image' | 'audio' | 'decal'` (T-65-21).
- `lib/physicPaintBridge.ts`: `getDecalRefs` port on the library state (image branch returns `decalRefs`, audio branch unchanged), `importDecals` port on the import state with the decal branch mirroring audio (missing port → `'Decal import is unavailable'`, throw → `'Decal import failed: <error>'`, null → `'Decal import failed'`, success → `ok: true`, `images: []`, verbatim errors, `decalRefs`), folder resolution handling `original_quixel_files`, existing-set match by `folder_path`, non-`.json` rejection, `requestImageImport` kind widened and forwarded (T-65-22).
- `stores/imageStore.ts`: `decalSets` and `libraryDecalRefs` signals, idempotent dirty-marking `addDecalSet`, `toMceLibraryDecalRefs` (Diffuse path → source_path/original_filename, set thumbnail, width/height, format `webp`), validating all-or-nothing `loadFromLibraryDecalRefs` naming the bad index, `getById` decal branch returning a synthetic `ImportedImage` (prefers a real image match), and `reset()` clearing both signals (T-65-23).
- Production library state wires `getDecalRefs: () => imageStore.toMceLibraryDecalRefs()`; the transport test's exact library result assertion now includes `decalRefs: []`.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Decal result wire guards and the decal gallery kind** - `23c853462` (test)
2. **Task 1 (GREEN): Decal result wire guards and the decal gallery kind** - `cb23a7be5` (feat)
3. **Task 2 (RED): Bridge decal branch, importDecals port and imageStore decal refs** - `394f74ef6` (test)
4. **Task 2 (GREEN): Bridge decal branch, importDecals port and imageStore decal refs** - `ab731ab4e` (feat)

**Plan metadata:** final `docs(65-05)` commit.

## Files Created/Modified

- `app/src/types/physicPaint.ts` - `isMceLibraryImageRef`, `decalRefs` on both result shapes/guards, decal gallery kind, widened request kinds
- `app/src/types/physicPaint.test.ts` - 6 new guard rows (70 tests total)
- `app/src/lib/physicPaintBridge.ts` - `getDecalRefs`/`importDecals` ports, decal import branch, `resolveDecalPackFolder`, production `getDecalRefs` wiring, `requestImageImport` kind widening
- `app/src/lib/physicPaintBridge.test.ts` - 10 new decal bridge/port/imageStore rows (202 tests total, 1 skipped pre-existing)
- `app/src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts` - exact library result expectation gains `decalRefs: []`
- `app/src/stores/imageStore.ts` - decal signals, helpers, store methods, `getById` decal branch, reset cleanup

## Decisions Made

- `imageStore.getById` synthesizes an `ImportedImage` from a decal ref (`project_path` = `source_path`, `thumbnail_path` = ref thumbnail) and prefers a real `images` match; the synthetic view exposes only ref fields (T-65-23).
- `importDecals` resolves the pack folder as the JSON parent, or its grandparent when the parent is named `original_quixel_files`, and passes the `decal_set` matching `folder_path` to `convertDecalPack`.
- The decal import branch mirrors the audio branch exactly: named errors for missing port/throw/null and per-file errors preserved verbatim even when `decalRefs` is empty.
- `requestImageImport` forwards `kind ?? 'image'` with kind widened to `'image' | 'audio' | 'decal'`; `requestImageLibrary` kind stays `'image' | 'audio'` because its image branch always carries `decalRefs`.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- First Task 2 RED evidence validation returned `INVALID_RED` (`invalid_record`: non-TAP data / malformed TAP) because a failing `toEqual` emitted a multiline YAML diagnostic in TAP, and Vitest's sourcemap warning preceded `TAP version 13`. Fixed by adding scalar `Array.isArray` / `typeof` assertions ahead of equality assertions and by recording the TAP output from `TAP version 13`; re-validated `RED_EVIDENCE_OK`.

## TDD Gate Compliance

- **Task 1 RED:** `23c853462` (`test(65-05): add failing decal result wire guard tests`) — 6 new guard rows failed on planned assertions against a stub `isMceLibraryImageRef`; classifier verdict `RED_EVIDENCE_OK` before GREEN.
- **Task 1 GREEN:** `cb23a7be5` (`feat(65-05): add decalRefs result guards and decal gallery kind`) — descends from the RED commit; `vitest run src/types/physicPaint.test.ts` 70 passed, `tsc --noEmit` clean.
- **Task 2 RED:** `394f74ef6` (`test(65-05): add failing decal bridge branch and imageStore decal ref tests`) — 8 new bridge/port/imageStore rows failed on planned assertions.
- **Task 2 GREEN:** `ab731ab4e` (`feat(65-05): wire decal branch, importDecals port and imageStore decal refs`) — descends from the RED commit; `vitest run src/lib/physicPaintBridge.test.ts src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts` 247 passed / 1 skipped, `tsc --noEmit` clean.
- **RED evidence (Task 2):** command `pnpm --silent --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts --reporter=tap-flat`, exit code 1; target test `src/lib/physicPaintBridge.test.ts > 65-05 decal bridge branch, importDecals port and imageStore decal refs > LIBRARY: the image branch returns decalRefs from getDecalRefs and defaults to [] when the port is absent`; classifier verdict `RED_EVIDENCE_OK` (202 tests collected, 8 failed on planned assertions, no import/syntax/setup faults). Record: `.gsd/tdd-evidence/65-05/red.json` (self-ignored; overwritten by Task 2 after Task 1's validated verdict).
- **Semantic assessment:** all Task 2 failures were expected-false / expected-function / expected-array assertions on unimplemented bridge/port/imageStore symbols; no fixture or load faults.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-21 exact-key guards on both result shapes, T-65-22 `.json`-only importDecals with `original_quixel_files` folder resolution and folder-scoped existing set, T-65-23 validating `loadFromLibraryDecalRefs` and ref-only synthetic `getById` records were implemented as planned; no dependencies added (T-65-SC).

## Next Phase Readiness

- 65-06 can consume `imageStore.libraryDecalRefs` / `decalSets` and `getById` to list the Diffuse tile, hydrate the reference and persist the manifest; `requestImageImport(..., 'decal')` forwards the kind through the main-realm handler.
- Verify is green: `vitest run src/types/physicPaint.test.ts src/lib/physicPaintBridge.test.ts src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts` (317 passed, 1 pre-existing skipped), `tsc --noEmit` clean. No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 6 modified files found on disk.
- All 4 task commits found in HEAD ancestry: `23c853462`, `cb23a7be5`, `394f74ef6`, `ab731ab4e`.
