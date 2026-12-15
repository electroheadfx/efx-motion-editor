---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 03
subsystem: reference-picker-conversion-ux
tags: [typescript, preact-signals, tdd, decals, reference-picker]
requires:
  - phase: 65-02
    provides: "Decal conversion progress event subscription and cancel command seam (subscribeDecalConversionProgress, cancelDecalConversion, isDecalConversionProgress, DecalConversionProgress) in app/src/lib/decalConversion.ts"
  - phase: 65-06
    provides: "Reference picker kind 'reference', Diffuse tile, JSON routing to importDecalPacks, Studio import/refresh ports and buildConfirmedReferenceIds"
provides:
  - "Reference picker single-select across images and decal refs via isSingleSelectKind, total buildConfirmedReferenceIds (at most one listed id) and reopen/failed-load selection and decalRefs reset"
  - "Case-insensitive .json path split (isDecalPackJsonPath): JSON to importDecalPacks, PNG/JPEG verbatim to importFiles; missing importDecalPacks port fails closed with 'Decal import is unavailable'"
  - "Inline conversion state machine: status kind converting with monotonic active-path progress, inline role=progressbar, atomic cancel to idle calling cancelDecalImport for active paths, and first-Diffuse auto-select after conversion or re-run skip"
  - "Exported buildGalleryEntries listing (projectDir-joined image thumbnails then one Diffuse tile per decal ref from the absolute thumbnail_path via assetUrl); the view renders every tile from entry.thumbnailUrl"
  - "Studio referencePicker-only subscribeConversionProgress/cancelDecalImport wiring and refreshDecalLibrary failed-result fallback to the controller's current refs"
affects:
  - 65-04
actuals:
  tokens: 16027
  tasks: 3
  commits: 5
plan_head_before: 770d9f436055c324978312a90f3ea761c3e8daea
plan_head_after: 1085dd91b4e7bea13b339b07ac5a0d6eabbcb22f
tech-stack:
  added: []
  patterns:
    - "A controller-owned conversion run object (active json path set, cancelled flag, subscribed flag, one-shot unsubscribe) is shared by importImages and cancel() so a cancel atomically stops progress, ignores the late outcome and cancels only the active json paths"
    - "Reference-mode dialog paths split by a case-insensitive .json suffix helper: JSON to importDecalPacks, image paths verbatim to importFiles; the reference picker is single-select like audio, while image/audio rows keep their existing selection behavior"
    - "Gallery listing is a pure exported buildGalleryEntries helper returning { id, name, thumbnailUrl } entries; reference appends one Diffuse tile per validated decal ref from the absolute thumbnail_path, so companion maps can never appear"
    - "Studio wiring puts the decal conversion ports only on the referencePicker controller instance, never sharedPickerPorts/backgroundPicker/audioPicker"
    - "TAP-safe RED evidence: scalar/JSON.stringify assertions and short missing-marker throws keep failure diagnostics single-line; stderr redirected separately so TAP stdout begins with 'TAP version 13'"
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
    - app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "isSingleSelectKind(kind) returns true for audio and reference and is used by toggleSelect so both single-select branches replace-or-clear while the image branch stays multi-select; isDecalPackJsonPath(path) is a case-insensitive .json suffix check used by importImages for kind reference (D-01, D-16, T-65-14)."
  - "openPicker resets selectedIds, decalRefs and status loading on every open; a failed requestLibrary clears decalRefs so stale decal tiles never survive an error or reopen (D-16)."
  - "buildConfirmedReferenceIds walks selectedIds in order and returns the first id present in the listed images or decal refs as a single-element array, returning [] when none match; stale, duplicate and mixed selections never emit two ids (D-16, D-15, T-65-11)."
  - "During a reference conversion the controller exposes status kind converting with percent starting at 0; the listener accepts only valid isDecalConversionProgress payloads whose jsonPath is in the active set and whose percent is not lower than the current one, and is unsubscribed exactly once on settle or cancel (D-02, T-65-12)."
  - "cancel() while converting marks the run cancelled, unsubscribes, keeps the picker open at idle, clears selectedIds, and fires cancelDecalImport (swallowing errors) with the active json paths only; a cancelled late resolve/rejection never refreshes, selects or shows an error, while an idle cancel still closes the picker (D-04, D-05, T-65-12)."
  - "A total conversion failure (importDecalPacks rejects with the Studio-joined named per-file errors and no decal ids) sets status error with that message and selects nothing; a partial multi-pack result and a re-run skip auto-select the first decal id and settle idle (D-03, D-17)."
  - "In reference mode a missing importDecalPacks port fails closed with status error 'Decal import is unavailable' and writes nothing; PNG/JPEG paths always travel verbatim to importFiles (no kind override) through the untouched project image import and hydrate byte path (D-01, D-08, PROJ-01)."
  - "buildGalleryEntries returns image entries first (name original_filename, thumbnailUrl assetUrl(projectDir + thumbnail_relative_path)) and, only for kind reference, one entry per decal ref (name ref.original_filename, thumbnailUrl assetUrl(ref.thumbnail_path)); the view renders tiles from entry.thumbnailUrl (D-12, D-14, T-65-13)."
  - "refreshDecalLibrary calls requestImageLibrary and on ok loads result.decalRefs through imageStore.loadFromLibraryDecalRefs and returns them; on a failed result it returns the controller's current refs (referencePicker.decalRefs.peek()) without throwing so valid tiles are kept (D-15)."
  - "Studio wires subscribeConversionProgress: subscribeDecalConversionProgress and cancelDecalImport: (paths) => Promise.all(paths.map((path) => cancelDecalConversion(path))).then(() => undefined) ONLY on the referencePicker controller instance; the reference dialog filter keeps json after the image extensions and both Photo Reference source-facts resolveFilename call sites read imageStore.getById(sourceRef)?.original_path (D-01, D-15, T-65-14, T-65-15)."
patterns-established:
  - "A picker controller owns its in-flight conversion run object and exposes an idempotent stop-subscription helper so progress events can never write after settle/cancel."
  - "Exported pure listing/route helpers (buildGalleryEntries, isDecalPackJsonPath, isSingleSelectKind) are pinned by source-contract tests so view and controller cannot drift."
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "Reference picker is single-select across images and decal refs with Confirm disabled at zero selection and buildConfirmedReferenceIds returning at most one listed id; PNG/JPEG picks travel verbatim to importFiles while JSON packs route to importDecalPacks; reopen resets selection/status and failed loads clear decalRefs; audio single-select and image multi-select regressions pass"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference hardening and PNG/JPEG route (65-03 Task 1 RED)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-03 reference picker hardening source contract (D-01, D-08, D-15, D-16)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (524 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Reference conversion shows an inline role=progressbar driven by monotonic progress for active json paths only, cancels atomically to idle calling cancelDecalImport for active paths and ignoring the cancelled outcome, auto-selects the first Diffuse id after conversion or re-run skip, surfaces the joined named error on total failure and settles idle on partial multi-pack results; Studio wires subscribeConversionProgress/cancelDecalImport only on the referencePicker controller"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-03 reference conversion progress and cancel wiring (Task 2 RED)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (524 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "buildGalleryEntries lists image entries then one Diffuse tile per decal ref from the absolute thumbnail_path through assetUrl with no companion maps, image kind keeps the projectDir thumbnail join, image-kind JSON stays on importFiles, refreshDecalLibrary loads and returns decal refs and falls back to current refs without throwing on failure, json dialog extension is reference-only and both source-facts resolveFilename call sites read imageStore.getById(sourceRef)?.original_path"
    requirement: PROJ-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts#BackgroundAssetPickerView reference listing contract (65-03 Task 3)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#65-03 reference listing, refresh and source facts contract (Task 3)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts (524 passed)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit (exit 0)"
        status: pass
    human_judgment: false
duration: 8min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 03: Reference Picker Hardening, Inline Conversion Progress/Cancel, Diffuse Auto-Select and Listing Contract Summary

**The reference picker is now single-select across images and decal refs, routes pack JSON to the converter behind an inline progressbar with atomic cancel-to-idle and first-Diffuse auto-select, lists one Diffuse tile per pack from its absolute thumbnail path, and lets PNG/JPEG ride the untouched import and alpha path**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-15T11:33:45Z
- **Completed:** 2026-12-15T11:41:17Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Hardened the reference picker single-select flow: `isSingleSelectKind` drives `toggleSelect` (replace-or-clear for audio and reference, image multi-select unchanged), `openPicker` resets selection/status/decalRefs on every open and failed load, and `buildConfirmedReferenceIds` returns at most one listed id across image, decal, mixed, stale, duplicate and empty inputs (D-15, D-16, T-65-11).
- Added `isDecalPackJsonPath` and routed reference dialog paths by suffix: `.json` packs go only to `importDecalPacks` (missing port fails closed with status error `Decal import is unavailable`), PNG/JPEG go verbatim to `importFiles`, and mixed dialogs split each path to its own port (D-01, D-08, PROJ-01).
- Built the conversion state machine: status gains a `converting` variant with percent, a `converting` computed signal, optional `subscribeConversionProgress`/`cancelDecalImport` ports, a shared `activeConversion` run with one-shot unsubscribe, monotonic active-path progress filtering, atomic cancel-to-idle that cancels active paths only and ignores late outcomes, first-Diffuse auto-select after conversion/re-run skip, named total-failure error, and partial multi-pack success (D-02, D-03, D-04, D-05, D-17, T-65-12).
- Rendered the inline conversion `role="progressbar"` (aria-valuemin 0, aria-valuemax 100, aria-valuenow percent, fill width and percent text) while the picker grid stays visible (D-02).
- Added exported `buildGalleryEntries` so reference galleries list image entries then one Diffuse tile per decal ref from `assetUrl(ref.thumbnail_path)` (name `ref.original_filename`), never companion maps; the view renders every tile from `entry.thumbnailUrl` (D-12, D-14, T-65-13).
- Wired Studio ports only on the reference picker: `subscribeConversionProgress: subscribeDecalConversionProgress`, `cancelDecalImport` over `cancelDecalConversion` per active path, and `refreshDecalLibrary` returning the current refs without throwing on a failed `requestImageLibrary` (D-15). Pinned reference-only `json` dialog extension and both `resolveFilename` call sites reading `imageStore.getById(sourceRef)?.original_path` (T-65-14, T-65-15).

## Task Commits

Each task was committed atomically (TDD tasks RED → GREEN):

1. **Task 1 (RED): Reference picker single-select hardening and the PNG/JPEG alpha route** - `d35ce4d9d` (test)
2. **Task 1 (GREEN): Reference picker single-select hardening and the PNG/JPEG alpha route** - `bacd1f8d1` (feat)
3. **Task 2 (RED): Inline conversion progress bar, Cancel during conversion and Diffuse auto-select** - `df0d65b94` (test)
4. **Task 2 (GREEN): Inline conversion progress bar, Cancel during conversion and Diffuse auto-select** - `d4135f78c` (feat)
5. **Task 3: Reference listing contract: one Diffuse tile per pack, JSON boundary and source facts** - `1085dd91b` (feat)

**Plan metadata:** final `docs(65-03)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` - `isSingleSelectKind`, `isDecalPackJsonPath`, `buildGalleryEntries`, `isDecalConversionProgress` import, `converting` status variant/computed signal, optional conversion ports, `activeConversion` run + `stopConversionSubscription`, `openPicker` reset, reference path split/route, progress subscription, cancel converting branch, auto-select, view progressbar and tile rendering from `entry.thumbnailUrl`
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts` - 26 new 65-03 rows across three describes: hardening/PNG-JPEG route (h1–h9), conversion progress/cancel/auto-select (c1–c10), listing contract (t1–t7)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - imports `cancelDecalConversion`/`subscribeDecalConversionProgress`; reference-picker-only conversion ports; `refreshDecalLibrary` failed-result fallback to `referencePicker.decalRefs.peek()`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - 11 new 65-03 source-contract rows in three describes; updated the existing 65-06 `refreshDecalLibrary` marker list to the new fallback source

## Decisions Made

- `isSingleSelectKind(kind)` returns true for audio and reference and is used by `toggleSelect` so both single-select branches replace-or-clear while the image branch stays multi-select; `isDecalPackJsonPath(path)` is a case-insensitive `.json` suffix check used by `importImages` for kind reference (D-01, D-16, T-65-14).
- `openPicker` resets `selectedIds`, `decalRefs` and status loading on every open; a failed `requestLibrary` clears `decalRefs` so stale decal tiles never survive an error or reopen (D-16).
- `buildConfirmedReferenceIds` walks `selectedIds` in order and returns the first id present in the listed images or decal refs as a single-element array, returning `[]` when none match; stale, duplicate and mixed selections never emit two ids (D-16, D-15, T-65-11).
- During a reference conversion the controller exposes status kind `converting` with percent starting at 0; the listener accepts only valid `isDecalConversionProgress` payloads whose `jsonPath` is in the active set and whose percent is not lower than the current one, and is unsubscribed exactly once on settle or cancel (D-02, T-65-12).
- `cancel()` while converting marks the run cancelled, unsubscribes, keeps the picker open at idle, clears `selectedIds`, and fires `cancelDecalImport` (swallowing errors) with the active json paths only; a cancelled late resolve/rejection never refreshes, selects or shows an error, while an idle cancel still closes the picker (D-04, D-05, T-65-12).
- A total conversion failure (`importDecalPacks` rejects with the Studio-joined named per-file errors and no decal ids) sets status error with that message and selects nothing; a partial multi-pack result and a re-run skip auto-select the first decal id and settle idle (D-03, D-17).
- In reference mode a missing `importDecalPacks` port fails closed with status error `Decal import is unavailable` and writes nothing; PNG/JPEG paths always travel verbatim to `importFiles` (no kind override) through the untouched project image import and hydrate byte path (D-01, D-08, PROJ-01).
- `buildGalleryEntries` returns image entries first (name `original_filename`, thumbnailUrl `assetUrl(projectDir + thumbnail_relative_path)`) and, only for kind reference, one entry per decal ref (name `ref.original_filename`, thumbnailUrl `assetUrl(ref.thumbnail_path)`); the view renders tiles from `entry.thumbnailUrl` (D-12, D-14, T-65-13).
- `refreshDecalLibrary` calls `requestImageLibrary` and on ok loads `result.decalRefs` through `imageStore.loadFromLibraryDecalRefs` and returns them; on a failed result it returns the controller's current refs (`referencePicker.decalRefs.peek()`) without throwing so valid tiles are kept (D-15).
- Studio wires `subscribeConversionProgress: subscribeDecalConversionProgress` and `cancelDecalImport: (paths) => Promise.all(paths.map((path) => cancelDecalConversion(path))).then(() => undefined)` ONLY on the `referencePicker` controller instance; the reference dialog filter keeps `json` after the image extensions and both Photo Reference source-facts `resolveFilename` call sites read `imageStore.getById(sourceRef)?.original_path` (D-01, D-15, T-65-14, T-65-15).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- RED evidence TAP capture: the first capture merged stderr (`2>&1`), so Vite's Sourcemap warning lines preceded `TAP version 13` and `gsd_run check tdd-red-evidence` returned `INVALID_RED (invalid_record) Unsupported report format`. Re-ran vitest with stdout redirected to `taskN-red-tap.txt` and stderr to `taskN-red-stderr.txt`; both records then validated `RED_EVIDENCE_OK`.
- Task 2 RED test TS: `controller.status.value.kind` typed as `unknown` on the duck-typed controller; fixed by reading status through the `statusOf(controller)` helper.
- Task 3 source-contract row initially flagged the word "throws" in the `refreshDecalLibrary` comment as a forbidden marker; narrowed the forbidden list to `throw new` / `throw Error`.
- The supplied `<project_root_pin>` guard block compares the pinned root against itself and fails `pin-unbound` on the legitimate root; verified `git rev-parse --show-toplevel` = `/Users/lmarques/Dev/efx-motion-editor` and branch `gsd/phase-65-reference-source-import-megascans-decal-conversion` directly before edits/commits, as in 65-06.
- Task 3 required `refreshDecalLibrary` to fall back to the controller's current refs on a failed fetch (instead of 65-06's `[]`); the existing 65-06 test marker list was updated to pin the new fallback lines.

## TDD Gate Compliance

- **Task 1 RED:** `d35ce4d9d` (`test(65-03): pin reference picker single-select hardening and PNG/JPEG route`) — target `src/components/physic-paint/view/BackgroundAssetPickerView.test.ts > BackgroundAssetPickerView reference hardening and PNG/JPEG route (65-03 Task 1 RED) > (h1) reopening the picker clears a previous selection and status; a failed reopen clears decalRefs and selection` failed on planned assertions (selection/decalRefs reset, missing helpers); classification verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-03/task1-red.json`, raw `.gsd/tdd-evidence/65-03/task1-red-tap.txt`).
- **Task 1 GREEN:** `bacd1f8d1` — descends from RED; `vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` and `tsc --noEmit` green.
- **Task 2 RED:** `df0d65b94` (`test(65-03): pin reference conversion progress, cancel and auto-select`) — target `src/components/physic-paint/view/BackgroundAssetPickerView.test.ts > BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED) > (c1) reference conversion drives converting status from 0 through active-path progress and settles idle with the first decal auto-selected` failed on planned assertions; classification verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/65-03/task2-red.json`, raw `.gsd/tdd-evidence/65-03/task2-red-tap.txt`).
- **Task 2 GREEN:** `d4135f78c` — descends from RED; `vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` and `tsc --noEmit` green.
- **Task 3 (plain `type="auto"`, no TDD gate):** `1085dd91b` — implementation plus contract pins; final verify run `vitest run` over the two files 524 passed, `tsc --noEmit` exit 0.
- **Semantic assessment:** every RED failure was a planned assertion against not-yet-existing pre-GREEN symbols/behavior; no import, syntax, setup or fixture faults; no pre-existing test regressed.
- **REFACTOR:** none committed (not needed).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The reference picker UX contract is complete and pinned: single-select, PNG/JPEG verbatim route, inline conversion progress/cancel/auto-select, one Diffuse tile per pack from its absolute thumbnail path, reference-only JSON boundary, and source-facts filename through `imageStore.getById`.
- Remaining plan in the phase: 65-04 (reopen loads decal refs, manifest resolver order, missing state, integrity pins). No blockers from 65-03.
- Verify evidence: `vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` 524 passed; `tsc --noEmit` exit 0.
- PROJ-01 and PROJ-02 are claimed by this plan; the ready-ids gate resolves PROJ-01 for completion now while PROJ-02 stays shared with 65-04.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 4 modified files found on disk.
- All 5 task commits found in HEAD ancestry: `d35ce4d9d`, `bacd1f8d1`, `df0d65b94`, `d4135f78c`, `1085dd91b`.
