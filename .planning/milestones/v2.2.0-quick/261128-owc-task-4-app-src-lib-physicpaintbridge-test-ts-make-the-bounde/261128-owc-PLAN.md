---
phase: 261128-owc
plan: 01
type: execute
wave: 2
depends_on: ["261128-owa", "261128-owb"]
files_modified:
  - app/src/lib/physicPaintBridge.test.ts
autonomous: true
requirements: [BRIDGE-WAIT-DETERMINISTIC, BRIDGE-ASSERTIONS-INTACT, BRIDGE-SCOPE-TEST-ONLY, BRIDGE-GATE-TWICE-GREEN, BRIDGE-ONE-COMMIT]
estimate:
  tokens: 12000
  raw_tokens: 24000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "The bounded-wait test settles deterministically: it keeps advancing fake timers with vi.runAllTimersAsync() until requestPhysicPaintBrushCatalog() resolves, so the 5 s bounded-wait timer is fired even when its registration lands AFTER both of the old fixed advances would have run."
    - "The test body no longer depends on a fixed advance timing guess: the advancement is a settlement loop (`while (!settled) await vi.runAllTimersAsync();`), and a single Promise.all + one runAllTimersAsync is NOT used because it can sample zero timers before the request registers its wait and then resolve unfired."
    - "No assertion is weakened or deleted and no budget is changed: `expect(unlisten).toHaveBeenCalledTimes(1);` stays byte-identical, the per-test `}, 20_000);` budget stays, no vitest.config.ts edit and no timeout increase."
    - "No production/source file changes: app/src/lib/physicPaintBridge.ts (including PHYSIC_PAINT_BRUSH_CATALOG_REQUEST_TIMEOUT_MS = 5_000 and the window.setTimeout registration) and every other source file stay byte-identical; the only modified tracked file is app/src/lib/physicPaintBridge.test.ts."
    - "The gate is two CONSECUTIVE full app-suite runs with zero failures (`pnpm --dir app exec vitest run`), after the two sibling dependencies 261128-owa and 261128-owb have landed; the bounded-wait test must not fail in any attempt, and an out-of-scope pre-existing load flake is reported and retried, never edited."
    - "The work lands as ONE atomic commit containing exactly app/src/lib/physicPaintBridge.test.ts, and nothing is pushed."
  artifacts:
    - path: app/src/lib/physicPaintBridge.test.ts
      provides: "the bounded-wait test's settlement-driven fake-timer advancement, the refreshed contention comment, and the untouched assertion and 20_000 ms test budget"
  key_links:
    - from: app/src/lib/physicPaintBridge.test.ts
      to: app/src/lib/physicPaintBridge.ts
      via: "requestPhysicPaintBrushCatalog() awaits the dynamic import('@tauri-apps/api/event') and listen(...) BEFORE registering window.setTimeout(resolveReceived, PHYSIC_PAINT_BRUSH_CATALOG_REQUEST_TIMEOUT_MS) (= 5_000 at line 181; registration at line 3300); the test's installBridgeWindow window.setTimeout delegates to the global timer at CALL time (test lines 8241-8242), so the fake clock only fires that wait if the test advances AFTER the registration point"
    - from: app/src/lib/physicPaintBridge.test.ts
      to: vitest fake timers
      via: "vi.runAllTimersAsync() runs every timer including ones scheduled during its own run and yields a real macrotask between timer callbacks; looped until the request settles, it lets the late dynamic-import/listen chain progress and then fires the bounded wait it registers"
---

<objective>
Make the catalog-pull bounded-wait test deterministic under full-suite CPU load by replacing its two fixed fake-timer advances with a settlement-driven advancement loop, test-only, with no config, timeout or assertion change.

Purpose: `requestPhysicPaintBrushCatalog()` (app/src/lib/physicPaintBridge.ts lines 3288-3309) reaches `window.setTimeout(resolveReceived, PHYSIC_PAINT_BRUSH_CATALOG_REQUEST_TIMEOUT_MS)` (line 3300, constant 5_000 at line 181) only after awaiting a dynamic `import('@tauri-apps/api/event')` (line 3289) and `listen(...)` (line 3297). The test installs fake timers before importing the bridge and `installBridgeWindow()` delegates `window.setTimeout` to the global timer at call time (test lines 8241-8242), so the 5 s wait lives on the fake clock. The old body advances 1 ms, advances 5,000 ms, THEN awaits the request. Under full-suite load the dynamic-import/listen chain settles after both advances, the 5 s timer is registered afterwards and is never fired, and `await pending` hangs to the 20,000 ms test budget. That exact failure was reproduced in this item's baseline measurement.

Why a loop rather than a single Promise.all: a settlement probe (measured, disposable, deleted) modelled the same late registration with a 30 ms real async chain. The old two-shot advance left the request pending (timer registered but unfired); `Promise.all([pending, vi.runAllTimersAsync()])` ALSO left it pending, because runAllTimersAsync can sample zero timers, resolve, and never run the wait registered moments later; only `while (!settled) await vi.runAllTimersAsync()` settled and fired the wait. The loop preserves the item's intent (advance with a pattern that runs timers scheduled during the import) while being safe by construction.

Output: the rewritten bounded-wait test in app/src/lib/physicPaintBridge.test.ts, a targeted green run, two consecutive full app-suite green runs, and one atomic test commit.

**Dependency rationale (why depends_on is not empty):** this item's gate is the FULL app suite green twice. At HEAD `bdbd98444` that suite is red on two tests owned by this batch's sibling items: `app/src/components/physic-paint/view/brushGroupMedium.test.ts` (`acrylic.featherNoise expected 20, received 60`) = 261128-owa, and `app/src/components/physic-paint/engine/documentLightGesture.test.ts` (`expected null not to be null`) = 261128-owb. Both were measured failing at HEAD on 2026-11-28. `261128-ow9` touches the package suite (`packages/efx-watercolor`), which `app/vitest.config.ts` does NOT include, so it is not a dependency.

**Baseline (measured 2026-11-28 at HEAD `bdbd98444`, tree clean except untracked `.planning/quick-batches/` and sibling quick dirs):**
- Full app suite run 1 (HEAD): 470 files — 3 failed | 465 passed | 2 skipped; 10003 tests — 3 failed | 9903 passed | 1 skipped | 96 todo. Failures: `physicPaintBridge.test.ts > 63-05 brush-tip realm channels > catalog pull > removes its one-shot listener when no receiver answers (bounded wait)` — **Test timed out in 20000ms (20,003 ms reported)** — plus the two sibling failures above.
- Full app suite run 2 (HEAD): 470 files — 2 failed | 466 passed | 2 skipped; 10003 tests — 2 failed | 9904 passed | 1 skipped | 96 todo; the bounded-wait test PASSED. The flake is therefore load-dependent, exactly as the item states; a red first attempt is not proof the fix failed, and a green single run is not proof it works.
- Local fix validation (temporary edit, reverted; tree restored): targeted `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts -t "removes its one-shot listener when no receiver answers"` → 1 passed / 186 skipped in 75 ms. Four full-suite runs with the loop: the bounded-wait test never failed; two runs were red only on the two sibling tests (9904 passed); two runs showed a SEPARATE pre-existing load flake in `63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` (15,259 ms, `expect(result.ok).toBe(true)` received false — its own 15 s bridge wait expired). That test runs BEFORE the changed test in file order, so this diff cannot cause it; it is out of scope and must be reported, never edited in this item.
- Vitest 2.1.9; app vitest config: `include: ['src/**/*.test.ts', '../packages/efx-paint-host/src/**/*.test.ts']`, no fake-timer or timeout config. Full-suite wall time is roughly 30-60 s per run on this machine.

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@app/src/lib/physicPaintBridge.test.ts
@app/src/lib/physicPaintBridge.ts

**Locked law (this quick; do not weaken):**
1. TEST-ONLY. The only file this plan edits is `app/src/lib/physicPaintBridge.test.ts`. `physicPaintBridge.ts`, `vitest.config.ts`, `vite.config.ts` and every other production/source file stay byte-identical.
2. The advancement is settlement-driven: `let settled = false; void pending.then(() => { settled = true; }, () => { settled = true; }); while (!settled) await vi.runAllTimersAsync(); await pending;`. No fixed `advanceTimersByTimeAsync` sequence remains in this test.
3. `vi.useFakeTimers()` stays where it is (before the bridge import) and `installBridgeWindow()` / `markTauriRuntime()` / the `@tauri-apps/api/event` mock / the test title stay unchanged.
4. No assertion is weakened or deleted: `expect(unlisten).toHaveBeenCalledTimes(1);` is copied through verbatim, and the per-test budget `}, 20_000);` is unchanged. No vitest config change, no timeout increase, no new real-time sleep.
5. `vitest run` only, never watch. Never start the dev server. Never push.

**Guardrails.** Commit exactly one path, named explicitly — never `git add -A`, never stage `.planning/`, `.beads/` or this quick's SUMMARY (the orchestrator owns those). If `pnpm` reports a missing install, report it; do not reach for `npx`. Do not fix the two sibling tests or the import-round-trip flake from this item — they are other items' scope / a reported pre-existing flake.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Replace the bounded-wait test's fixed two-shot advance with a settlement loop</name>
  <files>app/src/lib/physicPaintBridge.test.ts</files>
  <read_first>app/src/lib/physicPaintBridge.test.ts lines 8704-8724 (the full bounded-wait test: current comment, mock, fake-timer install, bridge import, the two advanceTimersByTimeAsync calls, the preserved assertion and the `}, 20_000);` budget) and lines 8233-8247 (installBridgeWindow — `window.setTimeout`/`window.clearTimeout` delegate to the global timers at CALL time so vi.useFakeTimers() governs them); app/src/lib/physicPaintBridge.ts lines 3280-3309 (requestPhysicPaintBrushCatalog: dynamic event-module import, listen, then window.setTimeout at line 3300) and line 181 (PHYSIC_PAINT_BRUSH_CATALOG_REQUEST_TIMEOUT_MS = 5_000, read-only); app/vitest.config.ts (confirm no config change is needed).</read_first>
  <action>
    Make exactly these edits in `app/src/lib/physicPaintBridge.test.ts`, inside `describe('63-05 brush-tip realm channels') > describe('catalog pull')`, in the test `it('removes its one-shot listener when no receiver answers (bounded wait)')` (test starts line 8706):

    1. Replace the two-line comment above the test (currently "Same contention note as above: the bounded wait is advanced with fake / timers, so only the module re-import is real time.") with a self-contained comment stating the real law: the bounded wait is registered only after the request's dynamic import of the event module settles; under full-suite load that can land AFTER a fixed advance, leaving the 5 s timer unfired; keep advancing until the request settles, and runAllTimersAsync also runs timers scheduled while it runs.

    2. Keep verbatim: `vi.resetModules();`, the `const unlisten = vi.fn();`, the `vi.doMock('@tauri-apps/api/event', () => ({ listen: vi.fn(async () => unlisten), emitTo: vi.fn(async () => undefined) }))` block, `installBridgeWindow();`, `markTauriRuntime();`, `vi.useFakeTimers();`, `const bridge = await import('./physicPaintBridge');`, `const pending = bridge.requestPhysicPaintBrushCatalog();`, `expect(unlisten).toHaveBeenCalledTimes(1);` and the closing `}, 20_000);`.

    3. Replace the fixed advancement — the `await vi.advanceTimersByTimeAsync(1);` line and the `await vi.advanceTimersByTimeAsync(5_000);` line, followed by `await pending;` — with this settlement loop between `const pending = ...` and the assertion:
       `let settled = false;`
       `void pending.then(() => { settled = true; }, () => { settled = true; });`
       `while (!settled) await vi.runAllTimersAsync();`
       `await pending;`
       Both fulfillment and rejection handlers are provided so the floating `.then` never produces an unhandled rejection; the first `await vi.runAllTimersAsync()` yields a real macrotask, letting the request's dynamic-import/listen chain progress, and the following iterations fire the bounded wait as soon as it is registered. Do NOT use a single `Promise.all([pending, vi.runAllTimersAsync()])` — measured on a disposable probe, it can sample zero timers, resolve, and leave the later-registered wait unfired.

    Do not touch any other test, do not change the test title, do not add a real-time sleep, and do not edit any file other than this test file.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts -t "removes its one-shot listener when no receiver answers"</automated>
    <automated>grep -qF "while (!settled) await vi.runAllTimersAsync();" app/src/lib/physicPaintBridge.test.ts</automated>
    <automated>grep -qF "expect(unlisten).toHaveBeenCalledTimes(1);" app/src/lib/physicPaintBridge.test.ts</automated>
    <automated>grep -qF "}, 20_000);" app/src/lib/physicPaintBridge.test.ts</automated>
    <automated>[ "$(grep -v '^[[:space:]]*//' app/src/lib/physicPaintBridge.test.ts | grep -c 'expect(')" -ge 808 ] # [HEAD=808 EXPECT>=808 @bdbd98444 GUARD MUTATION: deleting or loosening any assertion drops the non-comment expect count below 808]</automated>
  </verify>
  <done>The bounded-wait test uses the settlement loop, the targeted run is green (1 passed / 186 skipped), the assertion and the 20,000 ms budget are byte-identical, and the non-comment expect count is still at least the measured 808.</done>
</task>

<task type="auto">
  <name>Task 2: Two consecutive full app-suite greens, scope audit and the single atomic commit</name>
  <files>app/src/lib/physicPaintBridge.test.ts</files>
  <read_first>app/src/lib/physicPaintBridge.test.ts as changed by Task 1; the Task 1 verify output; this plan's baseline block (expected failure names and the measured import-round-trip flake).</read_first>
  <action>
    1. Run the full app suite with `pnpm --dir app exec vitest run` from the repo root, saving each log (for example `/tmp/owc-run-N.log`). The item is satisfied when you have TWO CONSECUTIVE runs with zero failures; record every attempt and its totals. The expected green totals after this batch's fixes are 470 files (468 passed / 2 skipped) and 10003 tests (9906 passed / 1 skipped / 96 todo); judge the gate on ZERO failures, not on an exact count drift.
    2. Diagnose any red attempt before retrying:
       - If `removes its one-shot listener when no receiver answers (bounded wait)` fails or times out, the fix is insufficient: STOP and report — do not raise the timeout and do not change the config.
       - If `brushGroupMedium.test.ts` (`acrylic.featherNoise expected 20, received 60`) or `documentLightGesture.test.ts` (`expected null not to be null`) fails, the sibling dependencies 261128-owa / 261128-owb did not land in this base: STOP and report; do not edit those files.
       - If `63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` fails (its own 15 s bridge wait expiring, or a runner-level error pointing at its `cleanup()`), that is the measured out-of-scope pre-existing load flake: record it and retry; never edit that test and never treat it as a reason to change this item.
       - Any other failure: STOP and report it as out of scope.
       - Allow at most 6 full-suite attempts; if two consecutive greens cannot be obtained, STOP and report every attempt's failure list.
    3. Scope audit: `git status --porcelain` must show `app/src/lib/physicPaintBridge.test.ts` as the only modified tracked file; untracked orchestrator artifacts (`.planning/quick-batches/`, this quick's directory, sibling quick dirs) are expected — leave them alone. Confirm `app/src/lib/physicPaintBridge.ts` and `app/vitest.config.ts` are unchanged.
    4. Stage exactly the one path, `app/src/lib/physicPaintBridge.test.ts`, and create ONE commit with the message `test(261128-owc-01): advance the bridge bounded-wait test until the request settles` (matching the repo's `test(<quick>-<plan>): ...` style). Never `git add -A`; never stage `.planning/` or `.beads/`. Prove it with `git show --name-only --format= HEAD` (one path) and `git log -1 --format=%s`. Never push.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run</automated>
    <automated>pnpm --dir app exec vitest run</automated>
    <automated>[ "$(git show --name-only --format= HEAD)" = "app/src/lib/physicPaintBridge.test.ts" ]</automated>
    <automated>[ "$(git log -1 --format=%s)" = "test(261128-owc-01): advance the bridge bounded-wait test until the request settles" ]</automated>
    <automated>[ -z "$(git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts)" ]</automated>
  </verify>
  <done>Two consecutive full app-suite runs have zero failures (attempt count and any retried out-of-scope flake recorded); the bounded-wait test never failed; the atomic commit contains exactly app/src/lib/physicPaintBridge.test.ts and nothing else; no production/config file moved and nothing was pushed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| test file → bridge module | the test only drives the module's public request function and reads its one-shot unlisten spy; no runtime input, persistence or network crosses here |

Test-only timer-advancement edit: no new attack surface, no network, no file IO, no schema/migration, no package install, no production render path change.

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-OWC-01 | Tampering | `physicPaintBridge.test.ts` assertions | low | mitigate | Positive gates keep the exact loop literal, the exact `expect(unlisten).toHaveBeenCalledTimes(1);`, the exact `}, 20_000);` budget and a non-comment `expect(` floor of 808 (measured at HEAD), so the law cannot be silenced by deleting or loosening pins. |
| T-261128-OWC-02 | Tampering (scope) | the working tree | low | mitigate | The commit is staged by explicit path and proven with `git show --name-only`; the scope audit requires the test file to be the only modified tracked file and checks `physicPaintBridge.ts`, `vitest.config.ts` and `vite.config.ts` are untouched. |
| T-261128-OWC-SC | Tampering | npm/pip/cargo installs | high | accept | No package-manager install is in scope; the gates use the already-installed app toolchain. |
</threat_model>

<verification>
- Targeted: `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts -t "removes its one-shot listener when no receiver answers"` → 1 passed / 186 skipped (measured 75 ms with the loop applied).
- Full gate: two consecutive `pnpm --dir app exec vitest run` runs with zero failures, after the sibling dependencies land; expected 470 files / 10003 tests, 9906 passed / 1 skipped / 96 todo / 0 failed. Baseline at HEAD without the sibling fixes: run 1 = 3 failed (bounded-wait timeout 20,003 ms + the two siblings), run 2 = 2 failed (siblings only).
- Mechanism proof: the bounded-wait 5 s timer is registered at app/src/lib/physicPaintBridge.ts line 3300 only after the dynamic import at 3289 and listen at 3297; the settlement loop fires it whenever it appears (probe: old fixed advance and single Promise.all both left it unfired; the loop fired it).
- Pins intact: exact assertion line, exact `}, 20_000);`, loop literal present, non-comment `expect(` count >= 808 (HEAD baseline 808), 153 `it(` declarations unchanged.
- Scope: `git status --porcelain` shows only `app/src/lib/physicPaintBridge.test.ts` modified; `physicPaintBridge.ts`, `vitest.config.ts` and `vite.config.ts` byte-identical; no timeout or config change.
- Out-of-scope flake: the import-round-trip test is reported and retried only; it is never edited, because it runs before the changed test and the diff cannot affect it.
- Commit: one atomic commit, exactly one file; nothing pushed; `.planning` artifacts not staged.
</verification>

<success_criteria>
- The bounded-wait test advances fake timers only as long as needed for the request to settle, so the 5 s wait is always fired regardless of when the dynamic import registers it.
- Every assertion and the 20,000 ms test budget survive unchanged; no config, timeout or production file changes.
- Two consecutive full app-suite runs are green with zero failures (after 261128-owa and 261128-owb), any out-of-scope load flake is recorded and reported rather than edited, and the work lands as one atomic test commit.
</success_criteria>

<output>
Create `.planning/quick/261128-owc-task-4-app-src-lib-physicpaintbridge-test-ts-make-the-bounde/261128-owc-SUMMARY.md` when done — record the exact edit, the targeted result, every full-suite attempt with its failure list, the final two consecutive green totals, the out-of-scope flake observation (if any), and the single commit hash. Do not stage the SUMMARY in the code commit.
</output>
