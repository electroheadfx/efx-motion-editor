---
phase: 65-reference-source-import-megascans-decal-conversion
plan: 13
subsystem: decal-import-watchdog-and-emit-guard
tags: [tauri, bridge, decal-conversion, timeout, watchdog, error-handling, tdd]
requires:
  - phase: 65-10
    provides: "kind-aware requestImageImport where decal requests had no fixed timeout and a DECAL_CONVERSION_CANCELLED_ERROR literal, plus the bridge importDecals port"
  - phase: 65-12
    provides: "batch-scoped decal cancel registration and bridge importDecals batch register-before-convert with awaited finally clear"
provides:
  - "Progress-driven decal inactivity watchdog in requestImageImport: DECAL_IMPORT_PROGRESS_WATCHDOG_MS (60 000 ms) armed at request start and re-armed only by a decal-conversion-progress event passing isDecalConversionProgress whose jsonPath is one of the requested paths; expiry resolves the failed Decal conversion timed out result; finally clears the timer and both unlistens"
  - "Non-decal requestImageImport keeps its fixed 15 000 ms timeout and Image import request timed out error"
  - "installPhysicPaintImageImportListener emitResult wraps the awaited main-realm eventApi.emitTo in try/catch, logs with console.error, never rethrows and still dispatches the window CustomEvent/postMessage fallbacks"
affects: [65-14]
actuals:
  tokens: 4547
  tasks: 2
  commits: 4
plan_head_before: f219156bb00259b8b206497a398106b8d4e2530d
plan_head_after: d428a9a555b949190f3af808991450264d583961
tech-stack:
  added: []
  patterns:
    - "Progress-driven inactivity watchdog: per-request armWatchdog closure clears and re-arms a window.setTimeout(DECAL_IMPORT_PROGRESS_WATCHDOG_MS) only for progress events accepted by the isDecalConversionProgress total guard whose jsonPath is in the requested paths Set; request start arms the initial timer and finally clears timers and unlistens"
    - "Listener test event mock keyed per event name (Map<eventName, handler>) so the result and decal-conversion-progress listeners are routed separately without the production event to spy on"
    - "Main-realm result emitter guards its awaited Tauri emitTo in try/catch, logs with console.error and falls through to the window CustomEvent + postMessage fallbacks"
key-files:
  created: []
  modified:
    - app/src/lib/physicPaintBridge.ts
    - app/src/lib/physicPaintBridge.test.ts
key-decisions:
  - "Decal import requests are bounded by a 60 000 ms progress-driven inactivity watchdog (DECAL_IMPORT_PROGRESS_WATCHDOG_MS) armed at start and reset only by a progress event that passes isDecalConversionProgress and whose jsonPath is one of the requested paths; expiry resolves failedImageImportResult(operationId, 'Decal conversion timed out')."
  - "The progress listener is registered before emitTo so no progress event can be missed; invalid payloads and foreign-path progress leave the current timer untouched."
  - "Non-decal requests keep the fixed 15 000 ms timeout and the 'Image import request timed out' error; finally clears the timeout/watchdog timers and releases the progress and result listeners."
  - "installPhysicPaintImageImportListener's emitResult wraps the awaited eventApi.emitTo in try/catch that logs with console.error and continues without rethrowing, so a rejected emit never rejects the request handler or skips the window fallback."
  - "The listener test's event mock resolves listen with undefined so installPhysicPaintImageImportListener falls through to its window-listener registration path and the returned cleanup removes the request-event and message listeners."
requirements-completed: [PROJ-01, PROJ-02]
coverage:
  - id: D1
    description: "A decal import request arms a 60 000 ms progress-driven inactivity watchdog reset only by validated progress for a requested path, resolves Decal conversion timed out on expiry with cleanup in finally, while non-decal requests keep the fixed 15 000 ms Image import request timed out timeout"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT TIMEOUT: decal arms a 60 000 ms progress watchdog reset only by valid requested-path progress; image keeps 15 000 ms"
        status: pass
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > REQUEST IMPORT: requestImageImport forwards kind decal and defaults to image"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts (210 passed, 1 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A rejected main-realm emitTo is caught and logged via console.error without rejecting the request handler, the window CustomEvent fallback still dispatches the invalid-operation result detail, and the listener cleanup removes its window listeners"
    requirement: PROJ-01
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#65-05 decal bridge branch, importDecals port and imageStore decal refs > IMAGE IMPORT LISTENER: a rejected main-realm emitTo is caught, logged and the window CustomEvent fallback still dispatches"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec tsc --noEmit"
        status: pass
    human_judgment: false
duration: 5min
completed: 2026-12-15
status: complete
---

# Phase 65 Plan 13: Progress-Driven Decal Inactivity Watchdog and Guarded Main-Realm Emit Summary

**Decal import requests are now bounded by a 60 000 ms progress-driven inactivity watchdog reset only by validated requested-path progress, and the main-realm image-import result emitter survives a rejected Tauri emitTo while still dispatching its window CustomEvent fallback**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-15T15:32:23Z
- **Completed:** 2026-12-15T15:36:46Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- `requestImageImport` now imports `DECAL_CONVERSION_PROGRESS_EVENT` and `isDecalConversionProgress` and defines `DECAL_IMPORT_PROGRESS_WATCHDOG_MS = 60_000`. A decal request listens for the result event and the progress event, arms a 60 000 ms watchdog at start, and clears/re-arms it only on a progress payload that passes `isDecalConversionProgress` and whose `jsonPath` is one of the requested paths. Expiry resolves `failedImageImportResult(operationId, 'Decal conversion timed out')`; `finally` clears the timeout and watchdog and calls both unlistens. Non-decal requests keep the fixed 15 000 ms timeout and `Image import request timed out`.
- `installPhysicPaintImageImportListener`'s `emitResult` wraps `await eventApi.emitTo?.(...)` in try/catch, logs with `console.error` and continues to the unchanged window `dispatchEvent` CustomEvent and `postMessage` fallbacks, so a rejected main-realm emit never rejects the request handler.
- Tests pin the watchdog arm/reset/non-reset/expiry/cleanup and image timeout behavior with per-event listen routing, and pin the rejected-emit fallback, `console.error` logging, dispatched CustomEvent detail and window-listener cleanup.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): Progress-driven decal inactivity watchdog in requestImageImport** - `962a2bba9` (test)
2. **Task 1 (GREEN): Progress-driven decal inactivity watchdog in requestImageImport** - `afa83fde8` (fix)
3. **Task 2 (RED): Guard the main-realm import result emit and pin the window fallback** - `6ccd83328` (test)
4. **Task 2 (GREEN): Guard the main-realm import result emit and pin the window fallback** - `d428a9a55` (fix)

**Plan metadata:** final `docs(65-13)` commit.

## Files Created/Modified

- `app/src/lib/physicPaintBridge.ts` - imports `DECAL_CONVERSION_PROGRESS_EVENT` and `isDecalConversionProgress`; adds `DECAL_IMPORT_PROGRESS_WATCHDOG_MS`; `requestImageImport` arms a 60 000 ms progress-driven watchdog for decal requests with reset only on validated requested-path progress, resolves `Decal conversion timed out` on expiry, keeps the image 15 000 ms timeout, and releases timers/unlistens in finally; `installPhysicPaintImageImportListener`'s `emitResult` wraps the awaited `emitTo` in try/catch with `console.error` logging and continues to the window fallbacks.
- `app/src/lib/physicPaintBridge.test.ts` - rewrites the REQUEST IMPORT TIMEOUT row and per-event listen routing for the REQUEST IMPORT row; adds the IMAGE IMPORT LISTENER row rejecting `emitTo`, invoking the captured request handler with an invalid payload, and asserting the CustomEvent fallback, `console.error`, and `removeEventListener` cleanup.

## Decisions Made

- Decal requests use a 60 000 ms progress-driven inactivity watchdog instead of a fixed total timeout; only a payload accepted by `isDecalConversionProgress` with a requested `jsonPath` resets it.
- The decal progress listener is registered before `emitTo`; the initial watchdog is armed before the emit as well, and finally clears timers and both unlistens.
- Non-decal (image/audio) requests keep the 15 000 ms timeout and `Image import request timed out` error unchanged.
- `emitResult` catches and logs a rejected `emitTo` with `console.error` and never rethrows, preserving the window CustomEvent and postMessage fallbacks.
- The listener test's `listen` mock resolves `undefined` (keeping the captured request handler keyed by event name) so install takes the window-listener registration path and the returned cleanup is proven to call `removeEventListener`.

## Deviations from Plan

### Test-mock deviation

**1. [Plan text vs acceptance criteria] Listener test's `listen` mock resolves undefined instead of returning an unlisten mock**
- **Found during:** Task 2 (Guard the main-realm import result emit and pin the window fallback)
- **Issue:** `installPhysicPaintImageImportListener` returns early with `if (unlisten) return unlisten;` when the Tauri `listen` resolves to a truthy unlisten, so the window listeners are never registered and the returned cleanup cannot be proven to call `removeEventListener` (which the acceptance criteria require).
- **Fix:** The event mock captures the request handler keyed by event name and returns `undefined`; the test then exercises the fallback window-listener registration and asserts the returned cleanup calls `removeEventListener` for the request event and `message`.
- **Files modified:** app/src/lib/physicPaintBridge.test.ts
- **Verification:** the new listener row fails RED without the emit guard and passes GREEN.
- **Committed in:** `6ccd83328` (RED), `d428a9a55` (GREEN)

---

**Total deviations:** 1 (test-mock deviation; no auto-fix rules triggered)
**Impact on plan:** No production behavior change; resolves a contradiction between the plan's literal mock wording and its cleanup acceptance criterion.

## Issues Encountered

- The first Task 2 RED tap capture via pnpm carried pnpm's failure-summary lines in stdout, which the strict TAP parser rejects (`Non-TAP data in report`, `Malformed TAP`); rerunning the narrowed target with `./node_modules/.bin/vitest` produced clean TAP and `.gsd/tdd-evidence/65-13/task2-red.json` verified as `RED_EVIDENCE_OK`.

## TDD Gate Compliance

- **Task 1 RED:** `962a2bba9` (`test(65-13): add failing decal watchdog and per-event listen tests`) — narrowed run of `REQUEST IMPORT TIMEOUT` failed with AssertionError (expected spy to be called 2 times, but got 1: only the result listener registered, no progress listener or 60 000 ms watchdog); record `.gsd/tdd-evidence/65-13/task1-red.json` verdict `RED_EVIDENCE_OK`.
- **Task 1 GREEN:** `afa83fde8` (`fix(65-13): bound decal import requests with a progress-driven watchdog`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts` 209 passed, 1 skipped; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Task 2 RED:** `6ccd83328` (`test(65-13): pin guarded main-realm emit with window fallback test`) — narrowed run of `IMAGE IMPORT LISTENER` failed with AssertionError (`promise rejected "Error: emit rejected" instead of resolving` at physicPaintBridge.test.ts:10008); record `.gsd/tdd-evidence/65-13/task2-red.json` verdict `RED_EVIDENCE_OK`.
- **Task 2 GREEN:** `d428a9a55` (`fix(65-13): guard main-realm import result emit against transport rejection`) — descends from RED; `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts` 210 passed, 1 skipped; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0.
- **Semantic assessment:** both RED failures are assertion failures inside the target test bodies against the missing planned behavior (no fixture, setup or import fault).
- **REFACTOR:** none committed (not needed).

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-65-42 mitigated by the 60 000 ms progress-driven inactivity watchdog reset only on validated requested-path progress, the named expiry error and finally cleanup, with tests for reset, non-reset on invalid/foreign progress, expiry and unchanged image timeout; T-65-43 mitigated by the try/catch around the awaited `emitTo` with `console.error` logging and continued window fallback dispatch, pinned by the listener test; T-65-SC no dependency added.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 65-14 can rely on a bounded decal request (60 000 ms inactivity watchdog) and a main-realm result emit that survives transport rejection while still dispatching the window fallback.
- Verification is green: `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts` (210 passed, 1 skipped), `pnpm --filter efx-motion-editor exec tsc --noEmit` (exit 0). No blockers.

---
*Phase: 65-reference-source-import-megascans-decal-conversion*
*Completed: 2026-12-15*

## Self-Check: PASSED

- `app/src/lib/physicPaintBridge.ts` found on disk.
- `app/src/lib/physicPaintBridge.test.ts` found on disk.
- `962a2bba9` found in git history.
- `afa83fde8` found in git history.
- `6ccd83328` found in git history.
- `d428a9a55` found in git history.
