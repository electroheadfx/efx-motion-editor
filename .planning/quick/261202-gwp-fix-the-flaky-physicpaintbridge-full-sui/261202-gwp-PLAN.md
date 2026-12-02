---
phase: 261202-gwp
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/lib/physicPaintBridge.test.ts
autonomous: true
requirements: [GWP-DIAGNOSIS-RECORDED, GWP-ROUNDTRIP-OFF-THE-CLOCK, GWP-UNLISTEN-GUARDED, GWP-PRODUCTION-UNCHANGED, GWP-ISOLATION-GREEN, GWP-FULL-SUITE-TWICE-GREEN, GWP-SINGLE-COMMIT]
estimate:
  tokens: 24000
  raw_tokens: 24000
  tasks: 3
  confidence: med
must_haves:
  truths:
    - "The named round-trip test can no longer resolve {ok:false, reason:'timed-out'} from wall-clock load: requestPhysicPaintBrushImport's production 15 s bounded wait lives on the fake clock (vi.useFakeTimers() before the request, never advanced), so only the promise-driven mocked round trip decides the result."
    - "The mocked @tauri-apps/api/event module is instantiated and proven to be the mock BEFORE the bounded window opens, so no module-graph resolution happens inside the timed round trip."
    - "A stray real-Tauri unlisten running against the stub window cannot reject with 'undefined.unregisterListener': installBridgeWindow() provides __TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener, and it does NOT add __TAURI_INTERNALS__ (which would flip isTauriRuntime() for the CustomEvent tests)."
    - "Every existing assertion, test title, .skip state and test budget is preserved: non-comment expect( count >= 811, it(/test( declarations = 153, .only( = 0, .skip( = 1, '}, 20_000);' = 5 — and the production constant PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000 is byte-identical."
    - "app/src/lib/physicPaintBridge.test.ts passes in isolation (186 passed / 1 skipped) and is green in two consecutive full app-suite runs; the target test never appears in a failure list."
    - "The work lands as ONE atomic commit containing exactly app/src/lib/physicPaintBridge.test.ts; nothing is pushed; bead efx-motion-editor-4ro.53 is not touched by the executor."
  artifacts:
    - path: app/src/lib/physicPaintBridge.test.ts
      provides: "the stub-window __TAURI_EVENT_PLUGIN_INTERNALS__ unlisten guard, the pre-warmed mocked event module, and the fake-clock round trip in the three requestPhysicPaintBrushImport tests of 'import round trip through the main realm'"
  key_links:
    - from: app/src/lib/physicPaintBridge.test.ts
      to: app/src/lib/physicPaintBridge.ts
      via: "requestPhysicPaintBrushImport (lines 3143-3172) awaits import('@tauri-apps/api/event'), listen(...), then window.setTimeout(resolveResult, PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS) — the constant is 15_000 at line 180; installBridgeWindow's stub window delegates setTimeout to the global timer at CALL time (test lines 8241-8242), so vi.useFakeTimers() installed before the request owns that wait"
    - from: app/src/lib/physicPaintBridge.test.ts
      to: node_modules/@tauri-apps/api/event.js
      via: "the real _unlisten reads window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener (event.js line 43); a stray cross-test real listener's unlisten otherwise rejects with the measured 'undefined.unregisterListener' error"
---

<objective>
Remove the wall-clock race that makes the 63-05 brush-import round-trip test flaky under full-suite CPU contention: keep the mocked round trip off the real clock, pre-warm the dynamically imported transport outside the bounded window, and make a stray real-Tauri unlisten inert. Test-only; the production 15 s timeout semantics stay byte-identical.

Purpose: `requestPhysicPaintBrushImport` (app/src/lib/physicPaintBridge.ts lines 3143-3172) arms a hard-coded 15 s bounded wait (`PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000`, line 180). Under full-suite load the mocked round trip has been measured resolving AFTER that real timer fired (~15.3 s in), returning `{ ok: false, reason: 'timed-out' }` and failing `expect(result.ok).toBe(true)` at physicPaintBridge.test.ts:8463 (bead efx-motion-editor-4ro.53, comment 2026-12-02 11:09; reproduced again by quick 261202-gjj). The secondary signature is an unhandled rejection reading `undefined.unregisterListener` when the real `_unlisten` runs against the test's stub window. The test's own 20 s budget (raised by commit cd45d158e) cannot help: the 15 s production timer expires first.

Why fake timers and not a bigger timeout: the bounded wait is NOT a property this test asserts (it has its own test: "removes its one-shot listener when no receiver answers (bounded wait)"). `installBridgeWindow()` already delegates `window.setTimeout` at CALL time specifically so `vi.useFakeTimers()` governs bridge waits (test lines 8240-8242), and the same pattern is already proven in this file (test line 8718). On the fake clock the 15 s timer cannot expire while the round trip is in flight, so CPU contention can no longer convert a successful import into a false timeout. The same exposure exists in the two sibling tests of the same describe that also await `requestPhysicPaintBrushImport` (WR-04 catalog-publish failure at line 8510 and encode-failed at line 8559), so the fix covers the describe rather than one test.

Output: one edited test file, an isolation-green run, two consecutive full app-suite runs with the file green, and one atomic commit.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@app/src/lib/physicPaintBridge.test.ts
@app/src/lib/physicPaintBridge.ts
@node_modules/@tauri-apps/api/event.js

Load `Skill("efx-async-orchestration")` before reasoning about the bounded-wait race (project mandate for timeout/async-bridge diagnosis).

**Mandated order (user guardrail): DIAGNOSIS FIRST.** Task 1 reproduces under a full app suite and records the failing reason plus any teardown stack BEFORE any code change. Task 2 applies the fix. Task 3 runs the gates.

**Measured baselines at HEAD `1ec03c995` (tree clean, verified 2026-12-02):**
- Isolation: `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` → 186 passed / 1 skipped (187), target test green.
- Grep baselines in `app/src/lib/physicPaintBridge.test.ts`: non-comment `expect(` = 808; `it(`/`test(` declarations = 153; `vi.useFakeTimers();` = 1; `__TAURI_EVENT_PLUGIN_INTERNALS__` = 0; `}, 20_000);` = 5; `.skip(` = 1; `.only(` = 0.
- `app/src/lib/physicPaintBridge.ts`: `PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000;` appears exactly once (line 180).
- Toolchain: Vitest 2.1.9; app config `include: ['src/**/*.test.ts', '../packages/efx-paint-host/src/**/*.test.ts']`, no fake-timer/timeout config. Full suite ≈470 test files, ~10,230 tests, roughly 30-60 s per run on this machine. Last known full-suite totals (gjj, everything else green): 10,132 passed / 1 failed / 1 skipped / 96 todo.
- The app `test` script is watch mode (`vitest`); the gates MUST use `pnpm --dir app exec vitest run`. The dev server must never be started.

**Planner-side disposable validation (edit applied, measured, reverted — tree restored clean by `cmp` before this plan):** the exact edits specified in Task 2 produced the targeted test green (~0.3 s) and the whole file green (186 passed / 1 skipped in 4.35 s). This pre-validates the mechanism; it does NOT replace Task 1's mandated reproduction.

**Locked law (this quick; do not weaken):**
1. TEST-ONLY. The only tracked file this plan edits is `app/src/lib/physicPaintBridge.test.ts`. `app/src/lib/physicPaintBridge.ts`, `app/vitest.config.ts`, `app/vite.config.ts` and every other source file stay byte-identical.
2. Do NOT raise `PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS`, do NOT add `.skip`/`.only`/retry wrappers, do NOT filter the test out, do NOT use `--no-verify`. Keep the production 15 s semantics intact.
3. No assertion is weakened or deleted; the `}, 20_000);` budgets are unchanged.
4. `vitest run` only, never watch. Never start the dev server. Never push. Never touch beads — the orchestrator closes `efx-motion-editor-4ro.53` with the verdict.
5. Full-suite runs exceed the 10-minute Bash cap in the worst case: start them with the Bash tool's `run_in_background=true`, wait for the completion notification, never a sleep/poll loop. Preserve every log under `/tmp/261202-gwp/`.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Reproduce the full-suite flake and capture evidence (no code change)</name>
  <files>app/src/lib/physicPaintBridge.test.ts</files>
  <read_first>app/src/lib/physicPaintBridge.test.ts lines 8270-8504 (the '63-05 brush-tip realm channels' describe, installBridgeWindow, markTauriRuntime, and the named round-trip test); app/src/lib/physicPaintBridge.ts lines 179-182 (the 15 s constant) and 3143-3172 (requestPhysicPaintBrushImport: dynamic import, listen, window.setTimeout, await resultPromise); the bead comment efx-motion-editor-4ro.53 2026-12-02 11:09 via `bd show efx-motion-editor-4ro.53`.</read_first>
  <action>
    This task makes NO tracked-file change. Work under /tmp/261202-gwp (create the directory).

    1. Confirm the starting point: `git rev-parse --short HEAD` prints 1ec03c995 (or record the actual HEAD) and `git status --porcelain` shows no modified tracked file (untracked .planning quick dirs are expected). Record both in /tmp/261202-gwp/diagnosis.txt.

    2. Isolation baseline: run `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts > /tmp/261202-gwp/isolation-before.log 2>&1; echo "EXIT=$?" >> /tmp/261202-gwp/isolation-before.log`. Confirm the log contains '186 passed | 1 skipped' and the named test is green. Append its summary lines to diagnosis.txt.

    3. Full-suite attempt (exactly ONE for diagnosis): start `pnpm --dir app exec vitest run > /tmp/261202-gwp/full-before.log 2>&1; echo "EXIT=$?" >> /tmp/261202-gwp/full-before.log` with the Bash tool's run_in_background=true, then WAIT for the completion notification (do not sleep or poll). Do NOT start a second full-suite run for diagnosis.

    4. Extract the evidence into /tmp/261202-gwp/diagnosis.txt:
       - the aggregate 'Test Files' and 'Tests' lines plus the exit code;
       - whether `physicPaintBridge.test.ts` failed, and if so the failing test's full title, its reported duration (~15.3 s expected), and the assertion text (`expect(result.ok).toBe(true)` received false);
       - when the log contains an 'Unhandled Rejection' or 'Unhandled Error' block, append the block with 15 following lines (`grep -n -A 15`) — the expected stack names the unlisten path reading `undefined.unregisterListener`;
       - state explicitly which signature was observed: (a) production 'timed-out' at ~15 s, (b) unlisten unhandled rejection, (c) both, or (d) not reproduced.
    5. If the flake did NOT reproduce, write 'not reproduced on run 1; proceeding on the measured mechanism recorded in bead efx-motion-editor-4ro.53 (2026-12-02 11:09)' in diagnosis.txt and proceed — do not loop the suite.
    6. If a DIFFERENT failure signature appears (for example a 20 s test-budget timeout, a different assertion, or a stack that is neither of the two measured signatures), record it and STOP to report: the planned fix targets the two measured signatures only.

    Do not edit, stage or commit any file in this task. Temporary instrumentation is not needed: the measured mechanism and the reproduced timing come from the preserved log.
  </action>
  <verify>
    <automated>test -s /tmp/261202-gwp/isolation-before.log && grep -qE "Tests +186 passed \| 1 skipped" /tmp/261202-gwp/isolation-before.log</automated>
    <automated>test -s /tmp/261202-gwp/full-before.log && grep -q "physicPaintBridge.test.ts" /tmp/261202-gwp/full-before.log</automated>
    <automated>test -s /tmp/261202-gwp/diagnosis.txt && grep -q "physicPaintBridge.test.ts" /tmp/261202-gwp/diagnosis.txt</automated>
    <automated>[ -z "$(git status --porcelain -- app/src/lib/physicPaintBridge.test.ts app/src/lib/physicPaintBridge.ts)" ]</automated>
  </verify>
  <done>diagnosis.txt records the HEAD, the isolation baseline (186 passed / 1 skipped), the single full-suite attempt's totals, and either the reproduced failure evidence (title, ~15 s duration, assertion text and/or the full unhandled-error block) or the explicit non-reproduction note; no tracked file was modified.</done>
</task>

<task type="auto">
  <name>Task 2: Pre-warm the mocked transport, keep the round trip off the real clock, guard the unlisten path</name>
  <files>app/src/lib/physicPaintBridge.test.ts</files>
  <read_first>app/src/lib/physicPaintBridge.test.ts lines 8233-8247 (installBridgeWindow; setTimeout/clearTimeout delegate at CALL time), 8249-8268 (markTauriRuntime; __TAURI_INTERNALS__ stub), 8429-8671 (the whole 'import round trip through the main realm' describe — the named test at 8432, WR-04 at 8510, encode-failed at 8559); app/src/lib/physicPaintBridge.ts lines 3143-3268 (requestPhysicPaintBrushImport, the main-realm installer, publishPhysicPaintBrushCatalog) and 4912-4915 (isTauriRuntime checks only __TAURI_INTERNALS__ / __TAURI__ / isTauri); node_modules/@tauri-apps/api/event.js lines 42-48 (the real _unlisten reads window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener then invoke) and core.js line 201-203 (invoke reads window.__TAURI_INTERNALS__.invoke).</read_first>
  <action>
    Make exactly these four edits in app/src/lib/physicPaintBridge.test.ts and nothing else.

    EDIT A — installBridgeWindow() (lines 8233-8247): after the `location: { origin: 'http://localhost:1420' },` member and before the `// Delegate at CALL time ...` comment, add the member `__TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: vi.fn() }` with a short comment: a stray real-Tauri unlisten can run against this stub window after a mock reset, and the real _unlisten reads unregisterListener off this object, so without the stub it rejects with 'undefined.unregisterListener'. Do NOT add `__TAURI_INTERNALS__` or `__TAURI__` to this stub — isTauriRuntime() (physicPaintBridge.ts:4912-4915) would then be true for the CustomEvent tests that install this window without markTauriRuntime(), rerouting them through the Tauri branch.

    EDIT B — named test 'answers with the same operationId and publishes the catalog before the answer' (starts line 8432): after `markTauriRuntime();` (line 8452) and before `const bridge = await import('./physicPaintBridge');` insert a pre-warm of the mocked transport with a comment (the round trip dynamically imports this module three times; resolving it under load is what can stretch the round trip): `const eventApi = await import('@tauri-apps/api/event');` followed by `expect(eventApi.emitTo).toBe(emitTo);` — the identity pin proves the pre-warm resolved the mock factory's emitTo, not the real module. Then replace the three lines `const cleanup = await bridge.installPhysicPaintBrushImportListener();` / `const result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(7), 'stamp.png');` / `cleanup();` with a fake-clock block plus deterministic teardown: install fake timers immediately before the request via `vi.useFakeTimers();` with a comment that the 15 s bounded wait is production behavior pinned by its own test and this test asserts the round trip, so on the fake clock a load-delayed round trip cannot become a false 'timed-out'; declare `let result: Awaited<ReturnType<typeof bridge.requestPhysicPaintBrushImport>>;`; then `try { result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(7), 'stamp.png'); } finally { cleanup(); }` so cleanup always runs. Every assertion after that block and the closing `}, 20_000);` stay byte-identical.

    EDIT C — WR-04 test 'answers success when the catalog publish rejects after the mutation landed (WR-04)' (starts line 8510): after `markTauriRuntime();` and the console.warn spy, before `const bridge = await import('./physicPaintBridge');`, add the same pre-warm comment and `const eventApi = await import('@tauri-apps/api/event'); expect(eventApi.emitTo).toBeDefined();`. Insert `vi.useFakeTimers();` on its own line immediately before `const result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(2), 'larch.png');`. Keep the rest of the body, `cleanup();` and assertions byte-identical.

    EDIT D — encode-failed test 'answers {ok:false, reason:encode-failed} when the library IPC rejects (WR-04)' (starts line 8559): identical treatment — pre-warm (`const eventApi = await import('@tauri-apps/api/event'); expect(eventApi.emitTo).toBeDefined();`) after markTauriRuntime()/the warn spy and before the bridge import, plus `vi.useFakeTimers();` immediately before `const result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(5), 'pine.png');`. Keep the rest byte-identical.

    Do NOT touch the CustomEvent test at line 8604, the malformed-request test at 8648, the catalog-pull describe, any imports at the top of the file, any assertion, any budget, the file title, or any production/config file.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts > /tmp/261202-gwp/isolation-after.log 2>&1 && grep -qE "Tests +186 passed \| 1 skipped \(187\)" /tmp/261202-gwp/isolation-after.log && grep -qE "✓ src/lib/physicPaintBridge\.test\.ts" /tmp/261202-gwp/isolation-after.log</automated>
    <automated>[ "$(grep -c 'PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000;' app/src/lib/physicPaintBridge.ts)" = "1" ] # [HEAD=1 EXPECT==1 GUARD MUTATION: changing or removing the production 15 s constant moves or zeroes this count]</automated>
    <automated>[ -z "$(git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts)" ]</automated>
    <automated>[ "$(grep -c '__TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: vi.fn() }' app/src/lib/physicPaintBridge.test.ts)" = "1" ] # [HEAD=0 EXPECT==1] the guarded unlisten path</automated>
    <automated>[ "$(grep -c 'vi.useFakeTimers();' app/src/lib/physicPaintBridge.test.ts)" = "4" ] # [HEAD=1 EXPECT==4] the three round-trip tests join the existing bounded-wait test</automated>
    <automated>[ "$(grep -v '^[[:space:]]*//' app/src/lib/physicPaintBridge.test.ts | grep -c 'expect(')" -ge 811 ] # [HEAD=808 EXPECT>=811] three pre-warm pins added, none removed</automated>
    <automated>[ "$(grep -cE '^[[:space:]]*(it|test)\(' app/src/lib/physicPaintBridge.test.ts)" = "153" ] # [HEAD=153 EXPECT==153 GUARD MUTATION: adding, removing or renaming a test declaration moves this count]</automated>
    <automated>[ "$(grep -c '}, 20_000);' app/src/lib/physicPaintBridge.test.ts)" = "5" ] # [HEAD=5 EXPECT==5 GUARD MUTATION: editing or deleting a per-test budget moves this count]</automated>
    <automated>[ "$(grep -c '\.skip(' app/src/lib/physicPaintBridge.test.ts)" = "1" ] # [HEAD=1 EXPECT==1 GUARD MUTATION: skipping another test (including the target) moves this count]</automated>
    <automated>[ "$(grep -c '\.only(' app/src/lib/physicPaintBridge.test.ts)" = "0" ] # [HEAD=0 EXPECT==0 GUARD MUTATION: adding .only anywhere makes this count non-zero]</automated>
    <automated>grep -qF "answers with the same operationId and publishes the catalog before the answer" app/src/lib/physicPaintBridge.test.ts && grep -qF "answers success when the catalog publish rejects after the mutation landed (WR-04)" app/src/lib/physicPaintBridge.test.ts && grep -qF "answers {ok:false, reason:encode-failed} when the library IPC rejects (WR-04)" app/src/lib/physicPaintBridge.test.ts</automated>
  </verify>
  <done>The three requestPhysicPaintBrushImport tests in 'import round trip through the main realm' pre-warm the mocked transport and run the production bounded wait on the fake clock; installBridgeWindow stubs __TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener; the whole file passes in isolation (186 passed / 1 skipped); the production 15 s constant, every assertion, budget and skip state are byte-identical; no production/config file changed.</done>
</task>

<task type="auto">
  <name>Task 3: Two consecutive full app-suite runs with the file green, scope audit, ONE atomic commit</name>
  <files>app/src/lib/physicPaintBridge.test.ts</files>
  <read_first>the Task 2 verify output and /tmp/261202-gwp/isolation-after.log; this plan's locked law block; /tmp/261202-gwp/diagnosis.txt from Task 1.</read_first>
  <action>
    1. Full-suite run 1: start `pnpm --dir app exec vitest run > /tmp/261202-gwp/full-after-1.log 2>&1; echo "EXIT=$?" >> /tmp/261202-gwp/full-after-1.log` with the Bash tool's run_in_background=true and wait for the completion notification (no sleep/poll). Then IMMEDIATELY start run 2 the same way into full-after-2.log, with no edit between the two runs. Allow at most 4 full-suite runs in total if unrelated flakes force retries.

    2. Judge the gate per log with Vitest's per-file markers: a run is FILE-GREEN when the log shows the pass marker line (`✓ src/lib/physicPaintBridge.test.ts (...)`) AND shows neither the failure marker (`❯ src/lib/physicPaintBridge.test.ts` / a `FAIL` row naming it) nor an 'Unhandled Rejection'/'Unhandled Error' block whose following 10 lines name that file. Record each attempt's exit code, aggregate 'Test Files'/'Tests' lines and file verdict in the SUMMARY.
       - If the target file is RED in either run (any of its tests failing, including the production 'timed-out' signature or the unlisten unhandled rejection): STOP and report — the fix is insufficient. Do not raise a timeout, do not skip, do not retry into silence.
       - If a DIFFERENT file fails, record it as out-of-scope and continue until you have TWO CONSECUTIVE file-green runs; report every unrelated failure name.
    3. Scope audit: `git status --porcelain` must show app/src/lib/physicPaintBridge.test.ts as the ONLY modified tracked file (untracked .planning artifacts are expected — leave them). Confirm `app/src/lib/physicPaintBridge.ts`, `app/vitest.config.ts` and `app/vite.config.ts` are unchanged.
    4. Stage exactly `app/src/lib/physicPaintBridge.test.ts` (never `git add -A`, never stage .planning/ or .beads/) and create ONE commit with message `test(261202-gwp-01): keep the brush-import round trip off the real clock`. Verify `git show --name-only --format= HEAD` lists exactly that one path. Never push. Do not run any bd command.
  </action>
  <verify>
    <automated>test -s /tmp/261202-gwp/full-after-1.log && test -s /tmp/261202-gwp/full-after-2.log && grep -qE "✓ src/lib/physicPaintBridge\.test\.ts" /tmp/261202-gwp/full-after-1.log && grep -qE "✓ src/lib/physicPaintBridge\.test\.ts" /tmp/261202-gwp/full-after-2.log</automated>
    <automated>! grep -qE "(❯|FAIL).*physicPaintBridge\.test\.ts" /tmp/261202-gwp/full-after-1.log && ! grep -qE "(❯|FAIL).*physicPaintBridge\.test\.ts" /tmp/261202-gwp/full-after-2.log</automated>
    <automated>[ "$(git show --name-only --format= HEAD)" = "app/src/lib/physicPaintBridge.test.ts" ]</automated>
    <automated>[ "$(git log -1 --format=%s)" = "test(261202-gwp-01): keep the brush-import round trip off the real clock" ]</automated>
    <automated>[ -z "$(git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts)" ]</automated>
  </verify>
  <done>Two consecutive full app-suite runs are file-green for app/src/lib/physicPaintBridge.test.ts (attempt count and any unrelated failure recorded); the commit contains exactly that one path with the expected message; production/config files are byte-identical; nothing pushed; beads untouched.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| test harness → bridge module | the test drives requestPhysicPaintBrushImport and reads its public result; no network, persistence, native IPC or user input crosses here (the transport module is mocked, the native library write is mocked) |

Test-only timing-harness edit: no new attack surface, no package install, no schema/migration, no production render or persistence path change.

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261202-GWP-01 | Tampering | `app/src/lib/physicPaintBridge.test.ts` assertions and skip state | low | mitigate | Positive gates pin the three test titles, the non-comment `expect(` floor (811 vs 808 at HEAD), the 153 `it(`/`test(` declarations, the five `}, 20_000);` budgets, `.skip(`=1 and `.only(`=0, so the law cannot be silenced by deleting, loosening or filtering tests. |
| T-261202-GWP-02 | Tampering (scope) | the working tree | low | mitigate | The commit is staged by explicit path and proven with `git show --name-only`; the scope audit requires the test file to be the only modified tracked file and checks the bridge source and both vitest/vite configs are untouched. |
| T-261202-GWP-03 | Repudiation | flaky-gate evidence | low | mitigate | Every full-suite run and the diagnosis are preserved as logs under `/tmp/261202-gwp/` and summarized with totals and verdicts; the gate is two consecutive file-green runs, not a single green sample. |
| T-261202-GWP-SC | Tampering | npm/pip/cargo installs | high | accept | No package-manager install is in scope; every gate uses the already-installed app toolchain (`pnpm --dir app exec vitest run`). |
</threat_model>

<verification>
- Diagnosis first (Task 1): one full-suite attempt logged at /tmp/261202-gwp/full-before.log, with diagnosis.txt recording the HEAD, isolation baseline (186 passed / 1 skipped), aggregate totals, and either the reproduced failure evidence (title, ~15 s duration, `expect(result.ok).toBe(true)` false and/or the full unlisten unhandled-error block) or an explicit non-reproduction note plus the bead's measured mechanism.
- Isolation (Task 2): `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts` → 186 passed / 1 skipped; the named test green.
- Production unchanged: `PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_TIMEOUT_MS = 15_000;` still exactly once in app/src/lib/physicPaintBridge.ts; `git status --porcelain -- app/src/lib/physicPaintBridge.ts app/vitest.config.ts app/vite.config.ts` empty.
- Pins intact: `__TAURI_EVENT_PLUGIN_INTERNALS__` stub present once; `vi.useFakeTimers();` count 4 (1 at HEAD + 3 added); non-comment `expect(` >= 811; `it(`/`test(` = 153; `}, 20_000);` = 5; `.skip(` = 1; `.only(` = 0; three titles verbatim.
- Gates (Task 3): TWO CONSECUTIVE full app-suite runs (`pnpm --dir app exec vitest run`, background, logs preserved) in which app/src/lib/physicPaintBridge.test.ts is file-green; any unrelated pre-existing failure is recorded, never edited; any failure of the target file stops the run.
- Commit: one atomic commit, exactly `app/src/lib/physicPaintBridge.test.ts`; nothing pushed; bead efx-motion-editor-4ro.53 untouched by the executor.
- Mechanism proof: on the fake clock the production 15 s timer is never advanced, so wall-clock contention cannot resolve the request as 'timed-out'; the pre-warm identity pin proves the mocked transport is already instantiated before the bounded window; the stub-window `__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener` makes the real `_unlisten` path inert instead of rejecting.
</verification>

<success_criteria>
- The named round-trip test (and its two sibling bounded-wait tests in the same describe) are wall-clock independent: the production 15 s timer lives on the fake clock and cannot expire mid-flight under full-suite load.
- A stray real-Tauri unlisten against the stub window can no longer reject with `undefined.unregisterListener`.
- No assertion, test title, skip state, test budget, production source or config is changed; the production 15 s semantics stay byte-identical.
- The file is green in isolation and in two consecutive full app-suite runs, with all evidence preserved under /tmp/261202-gwp/.
- The work lands as one atomic test-only commit; nothing pushed; beads untouched.
</success_criteria>

<output>
Create `.planning/quick/261202-gwp-fix-the-flaky-physicpaintbridge-full-sui/261202-gwp-SUMMARY.md` when done — record the diagnosis evidence and verdict (reproduced signature or non-reproduction), the exact edits with line anchors, the isolation result, every full-suite attempt with totals and file verdicts, the final two consecutive file-green runs, the commit hash, and confirm nothing was pushed and beads were not touched. Do not stage the SUMMARY in the code commit.
</output>
