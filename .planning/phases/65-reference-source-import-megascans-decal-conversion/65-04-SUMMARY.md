---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 04
subsystem: reference-reopen-hydration
tags: [typescript, rust, serde, preact-signals, tdd, decals, manifest]
requires:
  - phase: 65-05
    provides: "imageStore decalSets/libraryDecalRefs, loadFromLibraryDecalRefs and synthetic getById over decal library refs"
  - phase: 65-06
    provides: "Reference hydration fallback decalRefs, projectStore buildMceProject decal_sets emit and hydrateFromMce loadFromMceDecalSets"
  - phase: 65-07
    provides: "decal_sets manifest key in TS and Rust MceProject, fail-closed readMceDecalSets reader and dual-language field contract"
provides:
  - "Exported buildLaunchLibrary(library): undefined unless ok with projectDir or decalRefs; otherwise {images (empty when projectDir empty), projectDir, decalRefs}; the launch hook loads decal refs via imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? []) after loadFromMceImages and passes the same launchLibrary to both hydrations"
  - "Exported resolveReferenceSourceAssetUrls(ref, fallback?) returning matching URLs in order imageStore project_path, fallback decalRef source_path, fallback image projectDir join, [] for unknown; hydrateReferenceSourceImagesFromLibrary delegates to it"
  - "Missing-state pins: missing decal Diffuse decode null yields one decode-failed missing entry, empty registered and null getReferenceSourceFrameVerdict; unknown ref yields asset-not-found with no decode; manifest decal ref resolves exactly one declared source_path URL"
  - "Fail-closed decal_sets reader negative matrix extended (companion role keys, bare-filename paths, blank id/name) and blank-string rejection tightened in readNonEmptyString"
  - "Disk-reference reopen pin: byte-equal decal_sets manifest paths, no image bytes in the manifest, manifest-alone restored reference resolution, updateProjectPaths no-rewrite"
  - "Rust serde decal_sets pins: absent key loads empty vec, empty vec serializes with the key omitted, absolute folder/thumbnail/six map paths round-trip byte-equal through MceDecalSet and MceProject"
affects:
  - 65-06
  - 65-07
actuals:
  tokens: 9939
  tasks: 2
  commits: 3
plan_head_before: 9e90fdcca2b9b1c29c37fa3b0b324afc958aafd9
plan_head_after: d9f0250971ac1ef216336207dcdf6eeb304e9247
tech-stack:
  added: []
  patterns:
    - "A launch hook library helper returns undefined only when the result is unusable (not ok, or no projectDir and no decalRefs); one shared launchLibrary object feeds both background and reference hydrations so reopened decal refs resolve identically"
    - "One exported resolver (resolveReferenceSourceAssetUrls) is the single URL-order authority for reference hydration in production and tests; the production wrapper delegates to it"
    - "Manifest integrity pins assert byte equality of JSON path strings and absence of byte-carrying payloads on both the TS manifest and the Rust MceProject serde side"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts
    - app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts
    - app/src/stores/physicPaintStore.ts
    - app/src/stores/physicPaintStore.test.ts
    - app/src/lib/mceDecalSets.ts
    - app/src/lib/mceDecalSets.test.ts
    - app/src/stores/projectStore.test.ts
    - app/src-tauri/src/services/project_io.rs
key-decisions:
  - "buildLaunchLibrary returns undefined unless the library result is ok and carries projectDir or decalRefs; when ok it returns images (empty array when projectDir is empty), projectDir and decalRefs (?? []); the launch hook loads decal refs through imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? []) after loadFromMceImages and before either hydration, passing the same launchLibrary to both hydrateBackgroundSourceImagesFromLibrary and hydrateReferenceSourceImagesFromLibrary (D-13, D-15)."
  - "resolveReferenceSourceAssetUrls returns every matching URL in priority order: imageStore.getById(ref) project_path assetUrl, then matching fallback decalRef source_path assetUrl (absolute, never projectRoot-joined), then matching fallback image projectDir/relative_path assetUrl; unknown refs return []. hydrateReferenceSourceImagesFromLibrary delegates to the exported resolver so production and tests share one order (D-15)."
  - "Missing decal state is pinned as existing behavior: decode null on the declared URL yields one missing {reason:'decode-failed'}, registered empty, no throw and a null getReferenceSourceFrameVerdict; an unknown ref yields {reason:'asset-not-found'} with no decode call; a manifest decal ref resolves exactly one URL (its declared absolute source_path), proving no guessed second path (PROJ-11, D-15)."
  - "The decal_sets reader's readNonEmptyString was tightened to reject whitespace-only id/name/color_space while returning valid strings verbatim; the negative matrix adds companion roles roughness/cavity, bare-filename paths and blank strings (D-13, T-65-16)."
  - "The disk-reference reopen pin asserts buildMceProject decal_sets byte-equal to the store, no data:/base64/byte-array payload in the manifest, photoReference sourceFrameRefs carrying only ids, reopen from the manifest alone restoring decal sets and library refs with resolveReferenceSourceAssetUrls(decalId) === [assetUrl(diffusePath)], and updateProjectPaths leaving every decal path untouched (D-10, D-13, PROJ-11)."
  - "Rust test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip pins serde(default) on the absent key, skip_serializing_if on the empty vec (key omitted) and byte-equal round-trip of folder/thumbnail/six map absolute paths through MceDecalSet and MceProject (D-13)."
patterns-established:
  - "Shared reference-source URL resolver: imageStore primary, manifest decal fallback absolute path, picker image fallback, tried in order until one decodes."
  - "Reopen integrity pins drive node tests with stubbed Image/document globals so fire-and-forget hydration resolves null without unhandled rejections."
  - "Dual-language manifest pins pair TS JSON path byte-equality with Rust serde absent-key, omit-empty and round-trip assertions."
requirements-completed: [PROJ-11, PROJ-02]
coverage:
  - id: D1
    description: "Launch loads manifest decal refs after project images and passes the same launchLibrary carrying decalRefs to both background and reference hydrations; exported buildLaunchLibrary returns undefined for not-ok or empty projectDir+decalRefs and otherwise carries images/projectDir/decalRefs; exported resolveReferenceSourceAssetUrls follows imageStore, decal fallback source_path and image fallback order with [] for unknown; production hydrateReferenceSourceImagesFromLibrary delegates to it; a reopened document naming a restored decal ref registers bytes and reports content"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts#65-04 launch library decal refs (D-13, D-15)"
        status: pass
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#65-04 reference resolver and reopen hydration (D-13, D-15)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts src/lib/mceDecalSets.test.ts src/stores/projectStore.test.ts (211 passed, 9 todo)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A missing decal Diffuse decodes null -> exactly one missing decode-failed entry, registered empty, no throw and null getReferenceSourceFrameVerdict (existing missing state); an unknown reference ref yields asset-not-found with no decode call and a null verdict; a manifest decal ref resolves exactly one URL (its declared absolute source_path) with no guessed second path"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/stores/physicPaintStore.test.ts#65-04 reference resolver and reopen hydration (D-13, D-15) > MISSING DECAL FILE / ASSET NOT FOUND / CONTROL"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts (included in the 211 passed run)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Save/reopen keeps decal_sets absolute paths byte-equal with no projectRoot join, the serialized manifest carries no data URL, base64 or byte array, the restored photoReference source id resolves through the manifest alone, updateProjectPaths leaves decal paths untouched; Rust serde deserializes absent decal_sets as an empty vec, omits the key when empty, and round-trips folder/thumbnail/six map absolute paths byte-equal through MceDecalSet and MceProject"
    requirement: PROJ-11
    verification:
      - kind: unit
        ref: "app/src/stores/projectStore.test.ts#65-06 decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15) > disk-reference reopen: manifest decal_sets carry byte-equal absolute paths and no image bytes, and the restored reference resolves from the manifest alone"
        status: pass
      - kind: integration
        ref: "cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets (test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip and test_decal_sets_roundtrip_preserves_absolute_paths ok, 2 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The fail-closed decal_sets reader rejects non-array root, null/array entries, null maps, missing and unknown keys at set/maps/map-entry levels, extra companion roles such as roughness or cavity, non-string/empty/blank id, name and color_space, relative and bare-filename paths without a leading slash at folder/thumbnail/map positions, and non-positive/fractional/string dimensions, throwing a named Error with the label and offending key or path"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/lib/mceDecalSets.test.ts#readMceDecalSet (Phase 65 D-13/D-15 fail-closed reader) and readMceDecalSets (Phase 65 D-13/D-15 manifest root reader)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/mceDecalSets.test.ts (included in the 211 passed run)"
        status: pass
    human_judgment: false
duration: 8min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 04: Reopen Decal Refs, Shared Reference Resolver, Missing State and Manifest Integrity Summary

**Reopen now loads manifest decal refs at launch, resolves a decal Diffuse through one shared absolute-path resolver with the existing missing state, and pins fail-closed reader plus TS/Rust manifest path integrity across save, reopen and project move**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-15T11:42:04Z
- **Completed:** 2026-12-15T11:50:31Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Exported `buildLaunchLibrary` from `usePhysicsPaintLaunchIntegration.ts` with the documented shapes (undefined when not ok, or no projectDir and no decalRefs; otherwise images, projectDir and decalRefs ?? []), loaded decal refs through `imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? [])` right after `loadFromMceImages` and before both hydrations, and passed the same `launchLibrary` object to `hydrateBackgroundSourceImagesFromLibrary` and `hydrateReferenceSourceImagesFromLibrary` (D-13, D-15).
- Exported `resolveReferenceSourceAssetUrls(ref, fallback?)` from `physicPaintStore.ts` implementing the priority order imageStore `project_path`, fallback decalRef absolute `source_path`, fallback image projectDir join, `[]` for unknown; pointed `hydrateReferenceSourceImagesFromLibrary` at it so production and tests share one URL-order authority (D-15).
- Pinned the existing missing state: a missing decal Diffuse decoding null yields one `{ref, reason:'decode-failed'}` missing entry, empty registered, no throw and a null `getReferenceSourceFrameVerdict`; an unknown ref yields `asset-not-found` with no decode call and a null verdict; a control row proves a manifest decal ref resolves exactly one declared `source_path` URL with no guessed second path (PROJ-11).
- Extended the fail-closed reader negative matrix (companion map roles roughness/cavity, bare-filename paths at folder/thumbnail/map positions, blank whitespace id/name) and tightened `readNonEmptyString` to reject whitespace-only strings while returning valid strings verbatim (D-13, T-65-16).
- Added the disk-reference reopen pin in `projectStore.test.ts`: manifest `decal_sets` byte-equal to the store, no `data:`, `base64` or byte-array payload in the manifest, photoReference source refs carrying only ids, reopen from the manifest alone restoring decal sets, derived library refs and the reference id, resolving through `resolveReferenceSourceAssetUrls(decalId)` to the declared absolute `source_path`, and `updateProjectPaths` leaving every decal path untouched (D-10, D-13, PROJ-11).
- Extended Rust `project_io.rs` with `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip`: absent `decal_sets` key deserializes to an empty vec, an empty vec serializes with the key omitted, and a set with absolute folder, thumbnail and six map paths round-trips byte-equal through `MceDecalSet` and `MceProject` (D-13).

## Task Commits

Each task was committed atomically (Task 1 TDD RED → GREEN):

1. **Task 1 (RED): Reopen loads decal library refs and resolves the reference through the manifest** - `d2950fa91` (test)
2. **Task 1 (GREEN): Reopen loads decal library refs and resolves the reference through the manifest** - `c69cfa229` (feat)
3. **Task 2: Missing decal file shows the existing missing state and manifest integrity stays fail-closed** - `d9f025097` (fix)

**Plan metadata:** final `docs(65-04)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts` - exported `buildLaunchLibrary`, `loadFromLibraryDecalRefs(library.decalRefs ?? [])` after `loadFromMceImages`, shared `launchLibrary` passed to both hydrations
- `app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts` - `65-04 launch library decal refs (D-13, D-15)` describe: five `buildLaunchLibrary` shape rows and two launch source-contract ordering rows
- `app/src/stores/physicPaintStore.ts` - exported `resolveReferenceSourceAssetUrls`; `hydrateReferenceSourceImagesFromLibrary` resolveAssetUrls delegates to it
- `app/src/stores/physicPaintStore.test.ts` - `65-04 reference resolver and reopen hydration (D-13, D-15)` describe: four resolver rows, reopen and fallback-only hydration rows, missing decal file, asset-not-found and single-URL control rows
- `app/src/lib/mceDecalSets.ts` - `readNonEmptyString` rejects whitespace-only strings while returning valid strings verbatim (Rule 2 auto-fix)
- `app/src/lib/mceDecalSets.test.ts` - negative matrix rows for companion roles roughness/cavity, blank whitespace id/name and bare-filename paths
- `app/src/stores/projectStore.test.ts` - disk-reference reopen pin: manifest byte equality, no byte payload, manifest-alone reopen and resolver hit, updateProjectPaths no-rewrite
- `app/src-tauri/src/services/project_io.rs` - imported `MceDecalSet`; added `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip`

## Decisions Made

- `buildLaunchLibrary` returns undefined unless the library result is ok and carries `projectDir` or `decalRefs`; when ok it returns `images` (empty array when `projectDir` is empty), `projectDir` and `decalRefs` (`?? []`); the launch hook loads decal refs through `imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? [])` after `loadFromMceImages` and before either hydration, passing the same `launchLibrary` to both `hydrateBackgroundSourceImagesFromLibrary` and `hydrateReferenceSourceImagesFromLibrary` (D-13, D-15).
- `resolveReferenceSourceAssetUrls` returns every matching URL in priority order: imageStore `getById(ref)` `project_path` assetUrl, then matching fallback decalRef `source_path` assetUrl (absolute, never projectRoot-joined), then matching fallback image `projectDir/relative_path` assetUrl; unknown refs return `[]`. `hydrateReferenceSourceImagesFromLibrary` delegates to it so production and tests share one order (D-15).
- Missing decal state is pinned as existing behavior: decode null on the declared URL yields one missing `{reason:'decode-failed'}`, registered empty, no throw and a null `getReferenceSourceFrameVerdict`; an unknown ref yields `{reason:'asset-not-found'}` with no decode call; a manifest decal ref resolves exactly one URL (its declared absolute `source_path`), proving no guessed second path (PROJ-11, D-15).
- The decal_sets reader's `readNonEmptyString` was tightened to reject whitespace-only id/name/color_space while returning valid strings verbatim; the negative matrix adds companion roles roughness/cavity, bare-filename paths and blank strings (D-13, T-65-16).
- The disk-reference reopen pin asserts `buildMceProject` `decal_sets` byte-equal to the store, no `data:`/`base64`/byte-array payload in the manifest, photoReference `sourceFrameRefs` carrying only ids, reopen from the manifest alone restoring decal sets and library refs with `resolveReferenceSourceAssetUrls(decalId) === [assetUrl(diffusePath)]`, and `updateProjectPaths` leaving every decal path untouched (D-10, D-13, PROJ-11).
- Rust `test_decal_sets_absent_key_empty_vec_and_absolute_path_roundtrip` pins `serde(default)` on the absent key, `skip_serializing_if` on the empty vec (key omitted) and byte-equal round-trip of folder/thumbnail/six map absolute paths through `MceDecalSet` and `MceProject` (D-13).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Rejected blank whitespace strings in the decal_sets reader**
- **Found during:** Task 2 (reader negative matrix)
- **Issue:** `readNonEmptyString` accepted whitespace-only values (`'   '`, `'\t\n'`) for `id`, `name` and `color_space`; the task's behavior requires blank id/name rejected and T-65-16 requires fail-closed on malformed manifest entries.
- **Fix:** Changed the length check to `value.trim().length === 0` while still returning valid strings verbatim; added negative matrix rows for blank id/name.
- **Files modified:** app/src/lib/mceDecalSets.ts, app/src/lib/mceDecalSets.test.ts
- **Verification:** vitest reader matrix included in the 211 passed run; `tsc --noEmit` exit 0
- **Committed in:** `d9f025097` (part of Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Closes the blank-string gap the plan's own negative matrix requires; no scope creep.

## Issues Encountered

- The supplied `<project_root_pin>` guard block compares the pinned root against itself and fails `pin-unbound` on the legitimate root; verified `git rev-parse --show-toplevel` = `/Users/lmarques/Dev/efx-motion-editor` and branch `gsd/phase-65-reference-source-import-megascans-decal-conversion` directly before edits and commits, as in prior phase 65 plans.
- RED evidence TAP capture: the first run merged stderr (`2>&1`), so Vite's Sourcemap warning lines preceded `TAP version 13` and `gsd_run check tdd-red-evidence` returned `INVALID_RED (invalid_record) Unsupported report format`. Re-ran vitest with stdout to `task1-red-tap.txt` and stderr to `task1-red-stderr.txt`; the record then validated `RED_EVIDENCE_OK`.
- The MISSING DECAL FILE row initially held both the imageStore library decal ref and the fallback `decalRefs`, so the shared resolver returned two identical URLs (imageStore primary + fallback) and the decode stub was called twice. The row now resolves through the manifest-loaded imageStore alone (`resolveReferenceSourceAssetUrls(ref)`), restoring the declared one-URL expectation.
- The node test environment has no `Image`/`document`; the projectStore reopen pin stubs `Image` (src setter queues `onerror`) and `document` (`createElement`/`body.appendChild`) so the fire-and-forget reference hydration resolves null without unhandled rejections, and calls `vi.unstubAllGlobals()` in a `finally`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Reopen path is closed by manifest alone: launch loads decal refs into the Studio imageStore and passes them to both hydrations, the shared resolver resolves a decal Diffuse through its declared absolute `source_path` via `assetUrl`, and missing/unknown refs report the existing missing state.
- Manifest integrity is pinned on both languages: byte-equal absolute paths across save/reopen/move, no image bytes in the manifest, absent-key default and omit-empty serde contract.
- Verify evidence: `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` 2 passed; `vitest run src/stores/physicPaintStore.test.ts src/lib/mceDecalSets.test.ts src/stores/projectStore.test.ts` 211 passed | 9 todo; `tsc --noEmit` exit 0.
- No blockers for the remaining phase work; PROJ-11 and PROJ-02 are claimed by this plan through the ready-ids gate.

---

*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## TDD Gate Compliance

- **Task 1 RED:** `d2950fa91` (`test(65-04): add failing launch decal refs and reference resolver tests`) — target `src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts > 65-04 launch library decal refs (D-13, D-15) > buildLaunchLibrary returns undefined when the library result is not ok` failed on planned assertions (missing `buildLaunchLibrary`/`resolveReferenceSourceAssetUrls` exports and missing launch-hook source markers); 160 collected, 147 passed, 13 failed; classification verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-04/task1-red.json`, raw `.gsd/tdd-evidence/65-04/task1-red-tap.txt`).
- **Task 1 GREEN:** `c69cfa229` — descends from RED; `vitest run src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts src/stores/physicPaintStore.test.ts` 160 passed and `tsc --noEmit` exit 0.
- **Task 2 (plain `type="auto"`, no TDD gate):** `d9f025097` — implementation, tests and reader tightening; verify `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets` 2 passed, `vitest run src/stores/physicPaintStore.test.ts src/lib/mceDecalSets.test.ts src/stores/projectStore.test.ts` 211 passed | 9 todo, `tsc --noEmit` exit 0.
- **Semantic assessment:** every RED failure was a planned assertion against not-yet-existing symbols/source markers; no import, syntax, setup or fixture faults; no pre-existing test regressed.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 8 modified files found on disk.
- All 3 task commits found in HEAD ancestry: `d2950fa91`, `c69cfa229`, `d9f025097`.
