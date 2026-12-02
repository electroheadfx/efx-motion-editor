---
phase: 261202-gwp
plan: 01
subsystem: testing
tags: [vitest, fake-timers, tauri-event-bridge, flaky-test, bounded-wait, physic-paint-bridge]
requires: []
provides:
  - "physicPaintBridge.test.ts round-trip tests independent of the wall clock under full-suite load"
  - "stub-window __TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener guard for stray real-Tauri unlistens"
affects: [physicPaintBridge]
tech-stack:
  added: []
  patterns:
    - "Pre-warm the dynamically imported, mocked transport before opening a bounded wait (identity pin proves the mock)"
    - "Run production bounded waits on the fake clock in round-trip tests that do not assert the timeout"
    - "Stub __TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener on the bridge test window (never __TAURI_INTERNALS__)"
key-files:
  created: []
  modified:
    - app/src/lib/physicPaintBridge.test.ts
key-decisions:
  - "Fake timers instead of raising the test budget: the production 15 s bounded wait is pinned by its own test; this test asserts the round trip, not the timeout"
  - "Pre-warm resolves the mocked event module BEFORE the bounded window so module-graph resolution cannot stretch the round trip"
  - "Stub only __TAURI_EVENT_PLUGIN_INTERNALS__ (never __TAURI_INTERNALS__/__TAURI__) so isTauriRuntime() stays false for the CustomEvent tests"
requirements-completed: [GWP-DIAGNOSIS-RECORDED, GWP-ROUNDTRIP-OFF-THE-CLOCK, GWP-UNLISTEN-GUARDED, GWP-PRODUCTION-UNCHANGED, GWP-ISOLATION-GREEN, GWP-FULL-SUITE-TWICE-GREEN, GWP-SINGLE-COMMIT]
actuals:
  tokens: 1076
  tasks: 3
  commits: 1
duration: ~7min
completed: 2026-12-02
status: complete
---

# Quick 261202-gwp: Fix the flaky physicPaintBridge full-suite run — Summary

**The three `requestPhysicPaintBrushImport` round-trip tests now pre-warm the mocked transport and run the production 15 s bounded wait on the fake clock, and a stray real-Tauri unlisten is inert against the stub window — test-only, production bytes untouched.**

## Performance

- **Duration:** ~7 min
- **Tasks:** 3/3
- **Files modified:** 1 (test-only, +34/-2 lines)
- **Commits:** 1 atomic commit

## Diagnosis (Task 1 — one full-suite run only)

- Starting point: HEAD `1ec03c995`, tree clean apart from the untracked quick directory.
- Isolation baseline: `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` → `186 passed | 1 skipped (187)` in 3.82 s, target file green. The single `.skip(` is at line 4159 (`closes the native physics paint window...`), not the named round-trip test.
- Single full-suite diagnosis run (`/tmp/261202-gwp/full-before.log`, `EXIT=0`): `Test Files 477 passed | 2 skipped (479)`; `Tests 10133 passed | 1 skipped | 96 todo (10230)`; `✓ src/lib/physicPaintBridge.test.ts (187 tests | 1 skipped) 7213ms`; zero failure rows naming the file; zero Unhandled Rejection/Error blocks.
- **Verdict: NOT REPRODUCED on run 1.** Per the plan, proceeding on the measured mechanism recorded in bead efx-motion-editor-4ro.53 (2026-12-02 11:09): `PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000` (physicPaintBridge.ts:180) fires under full-suite CPU contention before the mocked round trip resolves, yielding `{ok:false, reason:'timed-out'}` at `expect(result.ok).toBe(true)` at physicPaintBridge.test.ts:8463 (~15.3 s in); secondary signature: an unhandled rejection reading `undefined.unregisterListener` when a stray real `_unlisten` runs against the stub window. The suite was not looped for diagnosis.

## Edits (Task 2 — test-only, `app/src/lib/physicPaintBridge.test.ts`)

1. **`installBridgeWindow()` (lines 8233-8251)** — new member `__TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: vi.fn() }` at line 8243 (comment 8240-8242), inserted after `location` and before the CALL-time timer delegation. No `__TAURI_INTERNALS__`/`__TAURI__` added, so `isTauriRuntime()` (physicPaintBridge.ts:4912-4915) stays false for the CustomEvent tests.
2. **Named test `answers with the same operationId and publishes the catalog before the answer` (line 8436)** — mocked-transport pre-warm after `markTauriRuntime()`: comment 8458-8460, `const eventApi = await import('@tauri-apps/api/event')` at 8461, `expect(eventApi.emitTo).toBe(emitTo)` identity pin at 8462. `vi.useFakeTimers();` at 8473 immediately before the request (comment 8470-8472). The request now runs in `try { ... } finally { cleanup(); }` at 8474-8480, so cleanup always runs. All assertions after the block and the closing `}, 20_000);` are unchanged.
3. **WR-04 catalog-publish-rejects test (line 8528)** — same pre-warm (comment 8552-8554, import 8555, `expect(eventApi.emitTo).toBeDefined()` at 8556) and `vi.useFakeTimers();` at 8562 immediately before `requestPhysicPaintBrushImport`; rest byte-identical.
4. **encode-failed test (line 8584)** — same pre-warm (comment 8606-8608, import 8609, `toBeDefined` at 8610) and `vi.useFakeTimers();` at 8616; rest byte-identical.

Why this works: `installBridgeWindow` delegates `window.setTimeout` to the global timer at CALL time (lines 8244-8246), so with the fake clock installed before the request the production 15 s timer can never expire while the promise-driven mocked round trip is in flight. Same idiom as the pre-existing bounded-wait test (`vi.useFakeTimers();` at 8750).

## Verification

- **Isolation after the edits:** `EXIT=0`, `186 passed | 1 skipped (187)` in 3.80 s (`/tmp/261202-gwp/isolation-after.log`), file marker `✓ src/lib/physicPaintBridge.test.ts`.
- **Pins intact:** production constant `PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000;` exactly once; non-comment `expect(` = 811 (HEAD 808 + 3 pre-warm pins); `it(`/`test(` declarations = 153; `}, 20_000);` = 5; `.skip(` = 1; `.only(` = 0; `vi.useFakeTimers();` = 4 (HEAD 1 + 3); `__TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: vi.fn() }` = 1; the three test titles verbatim.
- **Production/config unchanged:** `git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts` is empty; `git diff --stat` is +34/-2 in the test file only.

## Full-suite attempts (all logs preserved under /tmp/261202-gwp/)

| # | Log | Purpose | Test Files | Tests | physicPaintBridge verdict | Exit |
|---|-----|---------|------------|-------|---------------------------|------|
| 1 | full-before.log | diagnosis (the ONE run) | 477 passed \| 2 skipped (479) | 10133 passed \| 1 skipped \| 96 todo (10230) | ✓ (187 tests \| 1 skipped) 7213ms | 0 |
| 2 | full-after-1.log | gate run 1 | 477 passed \| 2 skipped (479) | 10133 passed \| 1 skipped \| 96 todo (10230) | ✓ (187 tests \| 1 skipped) 7418ms | 0 |
| 3 | full-after-2.log | gate run 2 | 477 passed \| 2 skipped (479) | 10133 passed \| 1 skipped \| 96 todo (10230) | ✓ (187 tests \| 1 skipped) 8007ms | 0 |

- **Final gate: TWO CONSECUTIVE file-green runs** (full-after-1 and full-after-2, started back to back with no edit in between). Neither gate log contains a `❯`/`FAIL` row naming the file, and neither contains an Unhandled Rejection/Error block. Zero unrelated failures in either gate run.
- The flake did not reproduce on the single diagnosis run; the fix is validated by construction (deterministic fake clock, pre-warmed mock, guarded unlisten) plus three green full-suite runs of the same file.

## Commit

- `98a9be5d604a4e5efece55b9eb1208d6e0a6e6e0` — `test(261202-gwp-01): keep the brush-import round trip off the real clock`
- `git show --name-only --format= HEAD` lists exactly `app/src/lib/physicPaintBridge.test.ts`. Measured commits since the pre-plan HEAD (`1ec03c995`): 1. No file deletions in the commit.

## Deviations from Plan

None — plan executed exactly as written (the diagnosis non-reproduction is the plan's documented step-5 path, not a deviation).

## Known Stubs

None.

## Confirmations

- **Nothing was pushed.** No `git push` or any remote operation was run.
- **Beads untouched by the executor.** Only `bd show efx-motion-editor-4ro.53` was read for context; no `bd` mutation was run. The orchestrator owns the verdict/close.
- **No `.planning/` artifact was staged or committed** — this SUMMARY and the quick PLAN.md remain untracked working-tree artifacts for the orchestrator. ROADMAP.md was not touched.

## Self-Check: PASSED

- `[ -f /Users/lmarques/Dev/efx-motion-editor/app/src/lib/physicPaintBridge.test.ts ]` — FOUND.
- `[ -f /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261202-gwp-fix-the-flaky-physicpaintbridge-full-sui/261202-gwp-SUMMARY.md ]` — FOUND.
- `git merge-base --is-ancestor 98a9be5d6 HEAD` — FOUND (HEAD is `98a9be5d6`).
