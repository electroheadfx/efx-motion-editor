---
phase: 67-decal-relief-paper-grain
plan: 03
subsystem: watercolor-photo-payload
tags: [aqtl, binary-codec, watercolor, photo-placement, relief, tdd, wire-format]
requires:
  - 67-02
provides:
  - "AquarellePhotoEvent carries reliefDepth: number (0..1, 1 = 100%, 0 = exact neutral); isAquarellePhotoEvent rejects missing/non-finite/out-of-range; createPhotoEvent throws RangeError 'createPhotoEvent: reliefDepth must be a finite number within 0..1'; clonePhotoEvent copies it (PROJ-13, D-01, D-03)"
  - "AQTL SCRIPT_TIMELINE_BINARY_VERSION = 10, read set adds 10 while v3..v9 stay readable; v10 appends f64 reliefDepth after the u8 blend code — one-photo fixture body is 116 bytes (blend at 107, reliefDepth at 108); v9 (trim 8) decodes as reliefDepth 1, v8 (trim 9) as blendMode normal / reliefDepth 1 (D-01..D-03)"
  - "encodePhoto validates reliefDepth finite 0..1 and writes it after the blend byte; decodePhoto reads it on v10+ and rejects out-of-range with invalid-value; validateJsonEvent requires reliefDepth with no default (json-invalid)"
  - "Roto script schema photo enumerate writes reliefDepth into the engine slot, rebuild reads it back, isEnginePayloadAquarellePhoto rejects missing/non-finite/out-of-range reliefDepth"
affects:
  - 67-08
  - 67-09
  - 67-10
  - 67-11
actuals:
  tokens: 8855
  tasks: 3
  commits: 6
plan_head_before: bc90672af1655117fabf0604dc1de7e8b955582e
plan_head_after: 28882b7a9823943349775175b8f5bf6a09e26208
tech-stack:
  added: []
  patterns:
    - "Version-gated trailing wire field: a new payload field appends after the last v9 field and is read only from version >= 10, so older buffers default (reliefDepth 1) instead of migrating"
    - "Fail-closed reliefDepth domain: one finite 0..1 law repeated at the payload guard, constructor RangeError door, binary encode/decode and JSON validate arms"
key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/payload/photoEvent.ts
    - packages/efx-watercolor/src/payload/photoEvent.test.ts
    - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
key-decisions:
  - "reliefDepth is a required field on AquarellePhotoEvent, the JSON photo arm and the roto script photo marker with NO default; only legacy AQTL v9/v8 binary buffers default to reliefDepth 1 on decode (v8 also keeps blendMode normal) (D-01..D-03)."
  - "AQTL bumps v9 -> v10 by appending the f64 reliefDepth after the u8 blend code; the read set adds 10 and keeps 3..9; the 116-byte one-photo layout is pinned at blend offset 107 and reliefDepth offset 108 (D-01, T-67-04)."
  - "The exact RangeError door 'createPhotoEvent: reliefDepth must be a finite number within 0..1' and the finite 0..1 guard are mirrored in isAquarellePhotoEvent and isEnginePayloadAquarellePhoto."
  - "JSON photo arm has no reliefDepth default: missing, non-finite or out-of-range fails json-invalid, matching the required blendMode law."
patterns-established:
  - "New AQTL payload field: append after the previous trailing field, gate the decoder read on the new version, pin the exact byte offsets and body length, and add vN-1/vN-2 trim tests for the default."
  - "Required photo placement field sweep: payload interface/guard/constructor/clone first, then binary codec, then roto schema enumerate/rebuild/guard."
requirements-completed: [PROJ-13]
coverage:
  - id: D1
    description: "AquarellePhotoEvent.reliefDepth (0..1) on the interface, isAquarellePhotoEvent guard, createPhotoEvent RangeError door and clonePhotoEvent copy; bake photo fixture carries reliefDepth 1"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoEvent.test.ts#createPhotoEvent > returns the full photo event with a copied transform"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoEvent.test.ts#createPhotoEvent > rejects every invalid field with a named RangeError"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoEvent.test.ts#createPhotoEvent > clonePhotoEvent copies the transform and keeps every field"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoEvent.test.ts#isAquarellePhotoEvent > accepts a created event and rejects non-photo values"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts#aquarelleBake photo events"
        status: pass
    human_judgment: false
  - id: D2
    description: "AQTL v10 photo arm: f64 reliefDepth after the blend byte, 116-byte one-photo layout (blend 107, reliefDepth 108), reliefDepth round-trip 0/0.5/1, v9 (trim 8) and v8 (trim 9) decode as reliefDepth 1 (v8 blend normal), encode/decode fail closed on invalid reliefDepth, version pins 10"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > encodes at header version 10 and round-trips [stroke, photo, dry] in order"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > pins the one-photo fixture layout including the trailing blend code and reliefDepth"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > round-trips reliefDepth values 0, 0.5 and 1 through the trailing f64"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > reads a genuine v8 photo buffer (trimmed blend byte and reliefDepth) as normal / depth 1"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > reads a genuine v9 photo buffer (trimmed reliefDepth) as the encoded blend mode and depth 1"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > fails invalid-value on a tag-3 body with reliefDepth 1.5"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > fails invalid-value on a tag-3 body with a NaN reliefDepth"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#AQTL v10 photo event kind > rejects an invalid photo at encode time with invalid-value"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts#AQTL packed binary codec > pins the magic/version constants"
        status: pass
    human_judgment: false
  - id: D3
    description: "JSON photo arm requires reliefDepth with no default: missing or invalid fails json-invalid"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#script timeline JSON baseline — photo event > fails json-invalid on a photo with a missing or invalid reliefDepth (no JSON default)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts#script timeline JSON baseline — photo event > round-trips a photo through encodeScriptTimelineJson / decodeScriptTimelineJson"
        status: pass
    human_judgment: false
  - id: D4
    description: "Roto script schema round-trips reliefDepth (enumerate engine slot + rebuild event) and isEnginePayloadAquarellePhoto rejects missing, out-of-range (1.5) and NaN reliefDepth"
    requirement: PROJ-13
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts#quick 261217-s2u photo placement persists as a zero-point photo marker > serializes [stroke, photo, dry] with the photo marker carrying every placement field"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts#quick 261217-s2u photo placement persists as a zero-point photo marker > aquarellePersistedToRuntime rebuilds the photo event deep-equal to the original with a copied transform"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts#quick 261217-s2u isEnginePayloadAquarellePhoto > accepts the valid photo marker engine and rejects each malformed field"
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 03: Photo ReliefDepth Wire Contract Summary

**AquarellePhotoEvent gains reliefDepth (0..1), carried through a fail-closed AQTL v10 photo body (f64 after the blend byte, 116-byte fixture, v9/v8 default 1) and the roto script schema round-trip, with the JSON photo arm requiring reliefDepth**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-19T10:27:28Z
- **Completed:** 2026-12-19T10:32:02Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- `packages/efx-watercolor/src/payload/photoEvent.ts`: `AquarellePhotoEvent` gains `reliefDepth: number` (doc comment names D-01/D-03: 0..1, 1 = 100%, 0 = exact neutral); `isAquarellePhotoEvent` guards finite 0..1 beside the opacity guard; `createPhotoEvent` throws `RangeError('createPhotoEvent: reliefDepth must be a finite number within 0..1')` and returns it; `clonePhotoEvent` copies it. `photoEvent.test.ts` pins the full event, the RangeError matrix (-0.1, 1.1, NaN, undefined), the clone copy and the guard; `aquarelleBake.photoEvent.test.ts` photo fixture carries `reliefDepth: 1`.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`: `SCRIPT_TIMELINE_BINARY_VERSION = 10`, `SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5, 6, 7, 8, 9, 10])`, VERSION LAW comment rewritten (v10 is the ONE encoded version; the photo body appends the f64 reliefDepth after the blend byte; a v9 photo decodes as reliefDepth 1 and a v8 photo as blendMode normal / reliefDepth 1). `encodePhoto` validates reliefDepth finite 0..1 with `fail('invalid-value', 'photo.reliefDepth must be a finite number within 0..1')` and writes `writer.f64(assertFinite(event.reliefDepth, 'photo.reliefDepth'))` after `writer.u8(blendCode)`. `decodePhoto` reads `const reliefDepth = version >= 10 ? assertFinite(reader.f64(), 'photo.reliefDepth') : 1;`, rejects `< 0 || > 1` with `invalid-value`, and includes `reliefDepth` in the returned event. `validateJsonEvent`'s photo block requires reliefDepth finite 0..1 with `json-invalid` (no default).
- `scriptTimelineCodec.photo.test.ts` pins the v10 layout (body 116, blend 107, reliefDepth 108), the reliefDepth round-trip over 0 / 0.5 / 1, genuine v9 (trim 8) and v8 (trim 9) buffers defaulting to reliefDepth 1, decode/encode invalid-value rows for reliefDepth 1.5 and NaN, and the JSON missing/invalid reliefDepth rows; `scriptTimelineCodec.test.ts` version pins move 9 -> 10 at all five sites (436, 1180, 1360, 1471, 1506) with updated comments.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts`: the photo enumerate writes `reliefDepth: event.reliefDepth` into the engine slot, the rebuild reads `reliefDepth: photo.reliefDepth` back into the event, and `isEnginePayloadAquarellePhoto` rejects missing/non-finite/out-of-range reliefDepth after the blendMode check; `physicsPaintRotoScriptSchema.photo.test.ts` fixture carries `reliefDepth: 0.8` with engine-slot, round-trip and guard rows.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Pin reliefDepth on the watercolor photo event payload** - `59bfe48bf` (test)
2. **Task 1 (GREEN): Add reliefDepth to the watercolor photo event payload** - `b4ec1e768` (feat)
3. **Task 2 (RED): Pin AQTL v10 photo reliefDepth layout and legacy defaults** - `bb3011ba7` (test)
4. **Task 2 (GREEN): AQTL v10 photo arm with trailing f64 reliefDepth** - `7803e5e87` (feat)
5. **Task 3 (RED): Pin reliefDepth in the roto script schema photo marker** - `9acc609e3` (test)
6. **Task 3 (GREEN): Round-trip reliefDepth in the roto script schema photo marker** - `28882b7a9` (feat)

**Plan metadata:** final `docs(67-03)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/payload/photoEvent.ts` - `reliefDepth` on the interface, guard, createPhotoEvent RangeError door, clone copy; header comment updated
- `packages/efx-watercolor/src/payload/photoEvent.test.ts` - reliefDepth fixture (0.8), expected event, RangeError rows, clone assertion, guard missing/invalid rows, parser reject rows
- `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` - makePhoto fixture carries `reliefDepth: 1`
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` - AQTL v10 (VERSION 10, read set +10, VERSION LAW and body-layout comments), encodePhoto validation + trailing f64, decodePhoto version>=10 read and range check, JSON reliefDepth requirement
- `app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts` - v10 layout constants (PHOTO_RELIEF_DEPTH_OFFSET 108, ONE_PHOTO_BYTE_LENGTH 116), reliefDepth round-trip, v8 trim 9 / v9 trim 8 default tests, invalid-value and json-invalid rows, version pins 10
- `app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts` - five version pins 9 -> 10 and neighboring comments
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` - photo enumerate/rebuild carry reliefDepth; isEnginePayloadAquarellePhoto reliefDepth guard; guard doc comment updated
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts` - fixture reliefDepth 0.8, engine-slot and round-trip assertions, guard false rows (1.5, NaN, missing) and valid loop

## Decisions Made

- reliefDepth is a required field on `AquarellePhotoEvent`, the JSON photo arm and the roto script photo marker with no default; only legacy AQTL v9/v8 binary buffers default to reliefDepth 1 on decode (v8 also keeps blendMode normal) (D-01..D-03).
- AQTL bumps v9 -> v10 by appending the f64 reliefDepth after the u8 blend code; the read set adds 10 and keeps 3..9; the 116-byte one-photo layout is pinned at blend offset 107 and reliefDepth offset 108 (D-01, T-67-04).
- The exact RangeError door `'createPhotoEvent: reliefDepth must be a finite number within 0..1'` and the finite 0..1 guard are mirrored in `isAquarellePhotoEvent` and `isEnginePayloadAquarellePhoto`.
- The JSON photo arm has no reliefDepth default: missing, non-finite or out-of-range fails `json-invalid`, matching the required blendMode law.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The app resolves `@efxlab/efx-watercolor` through package exports to the gitignored `dist` declarations, so `pnpm --filter @efxlab/efx-watercolor run build` was run after Task 1 GREEN before any app-side test relied on the new `reliefDepth` field.
- The whole-app `tsc --noEmit` is intentionally NOT run in this plan: the required `reliefDepth` field starts the type ripple at out-of-scope photo call sites (record state, track literals, etc.), closed by plans 67-08..67-11 per the plan's verification section.
- Pre-existing observation (out of scope, untouched): the `parse refuses malformed photo shapes` test rows omit `schemaVersion` so they fail at the version check regardless of shape; left as-is.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- PROJ-13's wire-contract slice is complete: `reliefDepth` survives the payload event, the AQTL v10 codec and the roto script schema round-trip, with fail-closed guards and v9/v8 defaults of 1.
- Task verify commands all exit 0: watercolor photoEvent + bake 20 passed and package `check` exit 0 (package build exit 0); app codec photo 24 + codec 81 = 105 passed; app roto schema photo 8 passed.
- No blockers; remaining PROJ-13 slices (record state/fixtures, track reliefDepth, store setter, modal row + app tsc) belong to 67-08..67-11.

---
*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `59bfe48bf` (`test(67-03): pin reliefDepth on the watercolor photo event payload`) — target `photoEvent.test.ts > createPhotoEvent > returns the full photo event with a copied transform` failed on the planned assertions (expected event missing reliefDepth, no RangeError for reliefDepth, clone reliefDepth undefined, guard accepts missing reliefDepth); watercolor 2 files, 20 collected, 16 passed, 4 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-03/record-task1.json`, raw `.gsd/tdd-evidence/67-03/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `b4ec1e768` — descends from RED; Task 1 verify command exits 0: 20 passed, package `check` exit 0; package build exit 0.
- **Task 2 RED:** `bb3011ba7` (`test(67-03): pin AQTL v10 photo reliefDepth layout and legacy defaults`) — target `scriptTimelineCodec.photo.test.ts > AQTL v10 photo event kind > encodes at header version 10 and round-trips [stroke, photo, dry] in order` failed (header version 9, body length 108, DataView out of bounds, decoded events missing reliefDepth, no-throw on invalid encode/JSON); app 2 files, 105 collected, 89 passed, 16 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-03/record-task2.json`, raw `.gsd/tdd-evidence/67-03/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `7803e5e87` — descends from RED; Task 2 verify command exits 0: 105 passed.
- **Task 3 RED:** `9acc609e3` (`test(67-03): pin reliefDepth in the roto script schema photo marker`) — target `physicsPaintRotoScriptSchema.photo.test.ts > quick 261217-s2u photo placement persists as a zero-point photo marker > serializes [stroke, photo, dry] with the photo marker carrying every placement field` failed (engine slot missing reliefDepth, rebuild missing reliefDepth in both round-trip tests, guard accepts invalid/missing reliefDepth); app 8 collected, 4 passed, 4 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-03/record-task3.json`, raw `.gsd/tdd-evidence/67-03/runtime-task3-red.junit.xml`).
- **Task 3 GREEN:** `28882b7a9` — descends from RED; Task 3 verify command exits 0: 8 passed.
- **Semantic assessment:** every RED failure was a planned reliefDepth assertion against the not-yet-implemented field (expected-object diff, missing RangeError door, missing clone field, guard true for missing/invalid, version/body-length pins, DataView out-of-bounds, no-throw on invalid reliefDepth encode/JSON, missing schema slot); no import, syntax, setup or load faults; no pre-existing assertion was loosened; behavior-preserving test additions (bake fixture, guard valid loop) passed by construction.
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 8 modified files found on disk.
- All 6 task commits found in HEAD ancestry: `59bfe48bf`, `b4ec1e768`, `bb3011ba7`, `7803e5e87`, `9acc609e3`, `28882b7a9`.
