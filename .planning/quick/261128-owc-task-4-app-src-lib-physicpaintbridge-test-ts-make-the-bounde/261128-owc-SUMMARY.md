---
phase: 261128-owc
plan: 01
status: complete
subsystem: testing
tags: [vitest, fake-timers, tauri-bridge, flake-fix, bounded-wait]

requires:
  - phase: 261128-owa
    provides: brushGroupMedium acrylic.featherNoise fix (full-suite dependency)
  - phase: 261128-owb
    provides: documentLightGesture purity-drag fix (full-suite dependency)
provides:
  - "deterministic settlement-driven fake-timer advancement in the catalog-pull bounded-wait test"
  - "two consecutive full app-suite green runs after the 261128 batch"
affects: [physicPaintBridge, 63-05-brush-tip-realm-channels]

actuals:
  tokens: 380
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns:
    - "Settlement loop over fake timers: `while (!settled) await vi.runAllTimersAsync();` instead of a fixed advance sequence, for waits registered behind a dynamic-import/listen chain"

key-files:
  created: []
  modified:
    - app/src/lib/physicPaintBridge.test.ts

key-decisions:
  - "Advance fake timers until the request settles rather than a single Promise.all + one runAllTimersAsync: the single-shot form can sample zero timers, resolve, and leave the later-registered 5 s wait unfired (measured on a disposable probe)"
  - "No timeout, config, assertion or budget change: the out-of-scope import-round-trip load flake is reported and retried, never edited"

requirements-completed: [BRIDGE-WAIT-DETERMINISTIC, BRIDGE-ASSERTIONS-INTACT, BRIDGE-SCOPE-TEST-ONLY, BRIDGE-GATE-TWICE-GREEN, BRIDGE-ONE-COMMIT]

coverage:
  - id: D1
    description: "The catalog-pull bounded-wait test advances fake timers in a settlement loop so the 5 s bounded wait fires regardless of when the dynamic-import/listen chain registers it"
    requirement: BRIDGE-WAIT-DETERMINISTIC
    verification:
      - kind: unit
        ref: "app/src/lib/physicPaintBridge.test.ts#removes its one-shot listener when no receiver answers (bounded wait)"
        status: pass
      - kind: integration
        ref: "pnpm --dir app exec vitest run (full app suite, two consecutive runs)"
        status: pass
    human_judgment: false
  - id: D2
    description: "One atomic test-only commit containing exactly app/src/lib/physicPaintBridge.test.ts; production sources and configs byte-identical"
    requirement: BRIDGE-SCOPE-TEST-ONLY
    verification:
      - kind: manual_procedural
        ref: "git show --name-only --format= HEAD (single path); git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts (empty)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-11-28
---

# Quick 261128-owc: Bridge bounded-wait test settlement loop Summary

**The catalog-pull bounded-wait test now advances fake timers until `requestPhysicPaintBrushCatalog()` settles, so the late-registered 5 s wait always fires under full-suite load; two consecutive full app-suite runs are green with zero failures.**

## Performance

- **Duration:** ~12 min (targeted run + 4 full-suite attempts)
- **Tasks:** 2
- **Files modified:** 1 (`app/src/lib/physicPaintBridge.test.ts`, +8 / -4)

## The exact edit

In `describe('63-05 brush-tip realm channels') > describe('catalog pull') > it('removes its one-shot listener when no receiver answers (bounded wait)')`:

- Replaced the two-line contention comment with a self-contained comment stating the law: the bounded wait is registered only after the request's dynamic import of the event module settles, which under full-suite load can land AFTER any fixed advance, leaving the 5 s timer unfired; keep advancing until the request settles, and `runAllTimersAsync` also runs timers scheduled while it runs.
- Replaced `await vi.advanceTimersByTimeAsync(1); await vi.advanceTimersByTimeAsync(5_000); await pending;` with:

```ts
      let settled = false;
      void pending.then(() => { settled = true; }, () => { settled = true; });
      while (!settled) await vi.runAllTimersAsync();
      await pending;
```

- Kept byte-identical: `vi.resetModules();`, the `unlisten` spy, the `@tauri-apps/api/event` `doMock`, `installBridgeWindow();`, `markTauriRuntime();`, `vi.useFakeTimers();`, the bridge import, `const pending = ...`, `expect(unlisten).toHaveBeenCalledTimes(1);` and the `}, 20_000);` budget.

## Verification

### Targeted

`pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts -t "removes its one-shot listener when no receiver answers"` → **1 passed / 186 skipped** (1 file passed; test 60 ms, total 1.85 s).

### Full app-suite attempts (gate: two CONSECUTIVE zero-failure runs, max 6 attempts)

| # | Files | Tests | Result |
|---|-------|-------|--------|
| 1 | 470 (1 failed / 467 passed / 2 skipped) | 10003 (1 failed / 9905 passed / 1 skipped / 96 todo) | RED — out-of-scope pre-existing flake |
| 2 | 470 (1 failed / 467 passed / 2 skipped) | 10003 (1 failed / 9905 passed / 1 skipped / 96 todo) | RED — same out-of-scope flake |
| 3 | 470 (468 passed / 2 skipped) | 10003 (9906 passed / 1 skipped / 96 todo) | **GREEN (1 of 2 consecutive)** |
| 4 | 470 (468 passed / 2 skipped) | 10003 (9906 passed / 1 skipped / 96 todo) | **GREEN (2 of 2 consecutive)** |

- Attempts 1 and 2 failed only on the pre-existing out-of-scope load flake `63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` — `AssertionError: expected false to be true` at `physicPaintBridge.test.ts:8463` (`expect(result.ok).toBe(true)`, its own 15 s bridge wait expiring). It runs BEFORE the changed test, so this diff cannot affect it; recorded and retried only, never edited.
- The bounded-wait test never failed or timed out in any attempt.
- Attempts 3 and 4 are the final two consecutive green runs: exit 0, zero failures, totals exactly at the plan's expected 470 files / 10003 tests (9906 passed / 1 skipped / 96 todo).

### Pins intact

- Loop literal present: `grep -qF "while (!settled) await vi.runAllTimersAsync();"` → pass.
- `expect(unlisten).toHaveBeenCalledTimes(1);` byte-identical → pass.
- Per-test budget `}, 20_000);` unchanged → pass.
- Non-comment `expect(` count = **808** (HEAD baseline 808) → pass.

## Scope

- `git status --porcelain` at commit time: sole modified code file = `app/src/lib/physicPaintBridge.test.ts` (untracked `.planning/quick-batches/` and quick directories are orchestrator artifacts, left alone; `.planning/STATE.md` was already modified by the orchestrator and was not staged).
- `app/src/lib/physicPaintBridge.ts`, `app/vitest.config.ts`, `app/vite.config.ts` byte-identical (empty `git status --porcelain --` on all three).
- No timeout increase, no config change, no new real-time sleep, no package install.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The documented pre-existing load flake (import round trip through the main realm) appeared on the first two attempts and cleared on attempts 3-4. Reported, not fixed: out of scope and in another test's territory.

## Commit

- `3f6475e2c` — `test(261128-owc-01): advance the bridge bounded-wait test until the request settles` — exactly one file (`app/src/lib/physicPaintBridge.test.ts`). Nothing pushed.

## User Setup Required

None - no external service configuration required.

## Self-Check: PASSED

- `app/src/lib/physicPaintBridge.test.ts` — modified and committed in `3f6475e2c` (FOUND).
- Commit `3f6475e2c` is on HEAD; `git show --name-only --format= HEAD` lists only `app/src/lib/physicPaintBridge.test.ts`.
