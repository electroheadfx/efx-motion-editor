---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 06
subsystem: reference-picker-studio-manifest-wiring
tags: [typescript, preact-signals, tdd, decals, reference-picker, manifest, image-store]
requires:
  - phase: 65-05
    provides: "importDecals port, requestImageImport kind widening, imageStore decalSets/libraryDecalRefs/getById synthetic record"
  - phase: 65-07
    provides: "MceProject.decal_sets additive key and fail-closed readMceDecalSets reader"
provides:
  - "hydrateReferenceSourceImagesFromLibrary fallback decalRefs leg resolving absolute source_path after the imageStore.getById lookup"
  - "BackgroundAssetPickerView kind 'reference': decalRefs signal, single-select, buildConfirmedReferenceIds, JSON routing to importDecalPacks, first-Diffuse auto-select and Diffuse tile from absolute thumbnail_path"
  - "Studio reference picker wiring: json dialog filter only there, requestImageImport kind decal with total-failure throw and partial decalRefs load, refreshDecalLibrary, hydrate fallback decalRefs and render props"
  - "imageStore.loadFromMceDecalSets/toMceDecalSets mapper pair; projectStore buildMceProject decal_sets emit and hydrateFromMce restore"
affects:
  - 65-04
actuals:
  tokens: 13863
  tasks: 3
  commits: 6
plan_head_before: da598b85b3fe4034937001632d0eb91f0975ed80
plan_head_after: 7b611f87143ea4a10ea4eeb183ba34dcda488c63
tech-stack:
  added: []
  patterns:
    - "Reference picker reuses the audio single-select branch and adds buildConfirmedReferenceIds returning at most one listed id; stale ids emit nothing"
    - "Reference-mode import splits dialog paths by case-insensitive .json extension: JSON to importDecalPacks, the rest to importFiles, then refreshLibrary + refreshDecalLibrary and auto-select the first decal id"
    - "Studio importDecalPacks throws per-file errors only when decalRefs is empty and errors is non-empty (D-03 total failure), while a partial multi-pack result loads its decalRefs without throwing"
    - "Manifest decal_sets round-trips through a fail-closed mapper pair: readMceDecalSets validates before any store write; toMceDecalSets returns fresh copies of sets and six map entries"
    - "TAP-safe RED assertions: scalar/JSON.stringify comparisons and short missing-marker throws keep failure diagnostics single-line"
key-files:
  created: []
  modified:
    - app/src/stores/physicPaintStore.ts
    - app/src/stores/physicPaintStore.test.ts
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/stores/imageStore.ts
    - app/src/stores/projectStore.ts
    - app/src/stores/projectStore.test.ts
key-decisions:
  - "hydrateReferenceSourceImagesFromLibrary pushes assetUrl(decalRef.source_path) for a fallback decalRef match after the imageStore.getById lookup and before the fallback image path join (D-15)."
  - "The reference picker is single-select (same branch as audio) and buildConfirmedReferenceIds returns at most one id present in the listed images or decal refs; stale ids emit nothing (D-16, T-65-24)."
  - "Reference-mode import routes .json paths case-insensitively to importDecalPacks and image paths to importFiles, then refreshes both listings and auto-selects the first converted decal id (D-01, D-12, D-14, D-17, T-65-25)."
  - "Studio importDecalPacks throws the joined per-file errors only when result.decalRefs is empty and errors is non-empty so the named conversion error reaches the picker status (D-03); a partial result with decalRefs loads them via loadFromLibraryDecalRefs and returns ids without throwing."
  - "json is offered only by the reference picker's dialog filter; background and audio filters stay unchanged."
  - "loadFromMceDecalSets validates through readMceDecalSets before any write and batch-replaces decalSets plus derived libraryDecalRefs; toMceDecalSets returns fresh copies; updateProjectPaths leaves decal absolute paths untouched (D-13, T-65-26)."
patterns-established:
  - "A picker kind fills its own listing signal only for its kind and clears it otherwise (including failed library loads); kind-specific confirm emitters return a bounded id list."
  - "Manifest emit/hydrate for an absolute-path collection pairs a fail-closed reader with fresh-copy emitters and adds pins for no projectRoot join and no updateProjectPaths rewrite."
requirements-completed: [PROJ-01, PROJ-02, PROJ-11]
coverage:
  - id: D1
    description: "hydrateReferenceSourceImagesFromLibrary resolves a fallback decalRef by absolute source_path after the imageStore.getById lookup, registers bytes, and the getById synthetic record supplies source_path as project_path and original_filename as original_path"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#65-06 reference hydration: fallback decalRefs (D-15)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts (134 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Reference picker kind 'reference' fills decalRefs only for reference, single-selects, buildConfirmedReferenceIds returns at most one listed id, JSON paths route to importDecalPacks while images route to importFiles with first-Diffuse auto-select, missing port fails closed and a rejected import sets status error; the Diffuse tile renders from the absolute thumbnail_path"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView kind='reference' (65-06 Task 2 RED)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Studio wires the reference picker kind 'reference' with the json dialog filter only there, requestImageImport(paths, 'decal') total-failure throw vs partial decalRefs load, refreshDecalLibrary, hydrate fallback decalRefs and kind/decalRefs render props"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-06 reference picker decal wiring (D-01/D-03/D-12/D-14/D-15/D-16/D-17)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "projectStore emits decal_sets from imageStore.toMceDecalSets with absolute paths byte-equal and fresh copies, hydrates through loadFromMceDecalSets with no projectRoot join, updateProjectPaths leaves decal paths untouched, and loadFromMceDecalSets fails closed on malformed entries before writing"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/stores/projectStore.test.ts#65-06 decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/projectStore.test.ts (42 passed, 9 todo)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 06: Reference Hydration Decal Fallback, Reference Picker Decal Tile and Studio Wiring, Manifest decal_sets Emit/Hydrate Summary

**The reference picker now routes pack JSONs to the decal importer, lists one Diffuse tile per decal ref from its absolute thumbnail path, single-selects and auto-selects the converted Diffuse, while the Studio wires the import/refresh/hydrate ports and the manifest persists decal_sets through a fail-closed mapper pair**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-15T11:19:00Z
- **Completed:** 2026-12-15T11:28:55Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- `app/src/stores/physicPaintStore.ts`: `hydrateReferenceSourceImagesFromLibrary` accepts optional `fallback.decalRefs` (`MceLibraryImageRef[]`) and pushes `assetUrl(candidate.source_path)` after the `imageStore.getById` lookup and before the fallback image path join, so a decal ref supplied only through the fallback registers its absolute source bytes (D-15).
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx`: `BackgroundAssetPickerKind` gains `'reference'`; controller gains the `decalRefs` signal (filled only for reference, cleared on image/audio and failed library loads), single-select for reference, `importDecalPacks`/`refreshDecalLibrary` ports, reference-mode import splitting `.json` paths (case-insensitive) to `importDecalPacks` and image paths to `importFiles` with `refreshLibrary` + `refreshDecalLibrary` and first-decal auto-select; exported `buildConfirmedReferenceIds` returns at most one listed id; unified entries carry `thumbnailUrl` so the decal tile renders `assetUrl(ref.thumbnail_path)` with name `ref.original_filename` (D-01, D-12, D-14, D-16, D-17).
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`: reference picker created with kind `'reference'` and a json-enabled dialog filter only there (background/audio filters unchanged); `importDecalPacks` calls `requestImageImport(paths, 'decal')`, throws for `!ok`/terminal `error`/joined per-file errors only when `decalRefs` is empty (D-03), loads non-empty `decalRefs` via `loadFromLibraryDecalRefs` and returns their ids without throwing on partial errors; `refreshDecalLibrary` calls `requestImageLibrary()` and loads `decalRefs`; `handleConfirmReferencePicker` passes `decalRefs: referencePicker.decalRefs.peek()` in the hydrate fallback; render passes `kind: 'reference'` and `decalRefs`.
- `app/src/stores/imageStore.ts` + `app/src/stores/projectStore.ts`: `loadFromMceDecalSets` validates through `readMceDecalSets` before any write and batch-replaces `decalSets` + derived `libraryDecalRefs`; `toMceDecalSets` returns fresh copies of sets and six map entries; `buildMceProject` emits `decal_sets: imageStore.toMceDecalSets()`, `hydrateFromMce` calls `imageStore.loadFromMceDecalSets(project.decal_sets ?? [])`, and `updateProjectPaths` stays untouched so decal absolute paths are never rewritten (D-13, T-65-26).

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Reference hydration resolves a fallback decalRef by absolute source_path** - `16f716194` (test)
2. **Task 1 (GREEN): Reference hydration resolves a fallback decalRef by absolute source_path** - `43f3db7ae` (feat)
3. **Task 2 (RED): Reference picker Diffuse tile, JSON routing, Studio wiring and Diffuse auto-select** - `8ac2d7e7c` (test)
4. **Task 2 (GREEN): Reference picker Diffuse tile, JSON routing, Studio wiring and Diffuse auto-select** - `6216d2db4` (feat)
5. **Task 3 (RED): Manifest decal_sets emit, hydrate and store mapper pair** - `a6283fbe4` (test)
6. **Task 3 (GREEN): Manifest decal_sets emit, hydrate and store mapper pair** - `7b611f871` (feat)

**Plan metadata:** final `docs(65-06)` commit.

## Files Created/Modified

- `app/src/stores/physicPaintStore.ts` - `hydrateReferenceSourceImagesFromLibrary` fallback `decalRefs` leg and `MceLibraryImageRef` import
- `app/src/stores/physicPaintStore.test.ts` - 2 reference hydration rows (fallback decal leg, imageStore synthetic-record leg)
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` - reference kind, `decalRefs` signal, ports, single-select, `buildConfirmedReferenceIds`, JSON routing/auto-select, `thumbnailUrl` entries/tile
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` - 7 reference-mode controller and source-contract rows
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - reference picker kind/filter/ports/refresh, hydrate fallback `decalRefs`, render props
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - 4 reference wiring source-contract rows
- `app/src/stores/imageStore.ts` - `loadFromMceDecalSets` / `toMceDecalSets` mapper pair
- `app/src/stores/projectStore.ts` - `buildMceProject` `decal_sets` emit and `hydrateFromMce` restore
- `app/src/stores/projectStore.test.ts` - 7 decal_sets emit/hydrate/mapper/fail-closed pins

## Decisions Made

- `hydrateReferenceSourceImagesFromLibrary` pushes `assetUrl(decalRef.source_path)` for a fallback decalRef match after the `imageStore.getById` lookup and before the fallback image path join (D-15).
- The reference picker is single-select (same branch as audio) and `buildConfirmedReferenceIds` returns at most one id present in the listed images or decal refs; stale ids emit nothing (D-16, T-65-24).
- Reference-mode import routes `.json` paths case-insensitively to `importDecalPacks` and image paths to `importFiles`, then refreshes both listings and auto-selects the first converted decal id (D-01, D-12, D-14, D-17, T-65-25).
- Studio `importDecalPacks` throws the joined per-file errors only when `result.decalRefs` is empty and errors is non-empty so the named conversion error reaches the picker status (D-03); a partial result with `decalRefs` loads them via `loadFromLibraryDecalRefs` and returns ids without throwing.
- `json` is offered only by the reference picker's dialog filter; background and audio filters stay unchanged.
- `loadFromMceDecalSets` validates through `readMceDecalSets` before any write and batch-replaces `decalSets` plus derived `libraryDecalRefs`; `toMceDecalSets` returns fresh copies; `updateProjectPaths` leaves decal absolute paths untouched (D-13, T-65-26).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The supplied `<project_root_pin>` guard block compares the pinned root against itself (sentinel clause substituted the pinned root on both sides), so running it verbatim fails with `pin-unbound` on the legitimate root. The substantive condition was verified directly before every commit — `git rev-parse --show-toplevel` equals `/Users/lmarques/Dev/efx-motion-editor` and branch is `gsd/phase-65-reference-source-import-megascans-decal-conversion`. No root mismatch occurred.
- RED evidence kept TAP-safe by design: controller assertions compare scalars/`JSON.stringify` strings, Studio source-contract rows throw short missing-marker lists instead of `expect(studio).toContain` (the 13k-line source would break TAP), so all classifier verdicts were `RED_EVIDENCE_OK` on first validation.

## TDD Gate Compliance

- **Task 1 RED:** `16f716194` (`test(65-06): add failing reference hydration decal fallback tests`) — target `src/stores/physicPaintStore.test.ts > physicPaintStore > getFlattenedFrame > 65-06 reference hydration: fallback decalRefs (D-15) > FALLBACK DECAL LEG...` failed on the scalar requested URL assertion (fallback image join vs absolute `source_path`); classifier verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-06/task1-red.json`, raw `.gsd/tdd-evidence/65-06/task1-red-tap.txt`).
- **Task 1 GREEN:** `43f3db7ae` — descends from RED; `vitest run src/stores/physicPaintStore.test.ts` 134 passed; `tsc --noEmit` exit 0.
- **Task 2 RED:** `8ac2d7e7c` (`test(65-06): add failing reference picker decal wiring tests`) — 11 new rows failed on planned assertions (missing `decalRefs` signal, multi-select accumulation, missing `buildConfirmedReferenceIds`, `importDecalPacks` never called, missing-port not erroring, rejected import not erroring, missing view markers, 4 Studio missing-marker rows); 487 tests collected, 476 passed, 11 failed; classification verdict `RED_EVIDENCE_OK`, target `src/components/physic-paint/view/BackgroundAssetPickerView.test.ts > BackgroundAssetPickerView kind='reference' (65-06 Task 2 RED) > (r1) ...` (record `.gsd/tdd-evidence/65-06/task2-red.json`, raw `.gsd/tdd-evidence/65-06/task2-red-tap.txt`).
- **Task 2 GREEN:** `6216d2db4` — descends from RED; `vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 487 passed; `tsc --noEmit` exit 0.
- **Task 3 RED:** `a6283fbe4` (`test(65-06): add failing decal_sets manifest emit and hydrate pins`) — 6 of 7 new rows failed on planned assertions (missing `decal_sets` key, hydrate length 0, missing mapper pair symbols, hydrate not throwing on malformed entry); the no-remap row passed as a pin on existing `updateProjectPaths`; 51 tests collected, 45 ok, 6 failed; classification verdict `RED_EVIDENCE_OK`, target `src/stores/projectStore.test.ts > 65-06 decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15) > emit: ...` (record `.gsd/tdd-evidence/65-06/task3-red.json`, raw `.gsd/tdd-evidence/65-06/task3-red-tap.txt`).
- **Task 3 GREEN:** `7b611f871` — descends from RED; `vitest run src/stores/projectStore.test.ts` 42 passed / 9 todo; `tsc --noEmit` exit 0.
- **Semantic assessment:** every RED failure was a planned assertion against not-yet-existing pre-GREEN symbols/behavior; no import, syntax, setup or fixture faults; no pre-existing test regressed.
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-24 single-select plus `buildConfirmedReferenceIds` at-most-one listed id with stale ids emitting nothing; T-65-25 json dialog extension only on the reference picker with case-insensitive `.json` routing to `importDecalPacks` and PNG/JPEG staying in `importFiles`; T-65-26 fresh-copy `toMceDecalSets`, fail-closed `readMceDecalSets` before any store write, and `updateProjectPaths` untouched; no dependency added (T-65-SC).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The reference picker now routes pack JSONs through `requestImageImport(paths, 'decal')`, loads decal refs into `imageStore`, hydrates the confirmed reference through `hydrateReferenceSourceImagesFromLibrary` with the picker fallback, and the manifest round-trips `decal_sets` through the fail-closed mapper pair.
- Verification is green: `vitest run src/stores/physicPaintStore.test.ts src/stores/projectStore.test.ts src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 663 passed / 9 todo; `tsc --noEmit` exit 0. No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- All 9 modified files found on disk.
- All 6 task commits found in HEAD ancestry: `16f716194`, `43f3db7ae`, `8ac2d7e7c`, `6216d2db4`, `a6283fbe4`, `7b611f871`.
