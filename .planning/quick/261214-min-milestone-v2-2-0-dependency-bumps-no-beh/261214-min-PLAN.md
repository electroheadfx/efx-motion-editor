---
phase: 261214-min-milestone-v2-2-0-dependency-bumps-no-beh
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/package.json
  - packages/efx-paint-host/package.json
  - package.json
  - pnpm-lock.yaml
  - app/src/components/physic-paint/pilot/finalizationMachine.ts
  - app/src/components/physic-paint/pilot/finalizationMachine.test.ts
  - app/src/components/physic-paint/pilot/finalizationQueue.ts
  - app/src/components/physic-paint/pilot/finalizationQueue.test.ts
  - app/src/components/physic-paint/pilot/flushPipeline.ts
  - app/src/components/physic-paint/pilot/flushPipeline.test.ts
  - packages/efx-paint-host/src/bake/bakeHost.ts
  - packages/efx-paint-host/src/bake/bakeHost.test.ts
  - app/src/efx-paint/host-split/hostImportGraphContract.test.ts
autonomous: true
requirements: [261214-min]
user_setup: []
estimate:
  tokens: 12000
  raw_tokens: 24000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "app/package.json carries exact pins preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12 and effect 4.2.1 (no ^ or ~), and packages/efx-paint-host/package.json carries effect 4.2.1 — both effect pins are identical."
    - "The root pnpm.overrides floors are raised to preact ^11.3.0 and @preact/signals ^2.12.0 (existing caret style), and pnpm-lock.yaml resolves preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12 and effect 4.2.1 with no stale entries for the old versions; `pnpm install --frozen-lockfile` succeeds."
    - "Typecheck is green for app and all three workspace packages (`pnpm --dir app exec tsc --noEmit`; efx-paint-host, efx-watercolor, efx-spectral `run check`)."
    - "`pnpm --dir app exec vitest run` and `pnpm --dir packages/efx-paint-host exec vitest run` are green (never watch mode); the dev server and tauri are never started."
    - "Any type/API breakage from the bumps is fixed minimally at the source with no intended behavior change; a break that is not a small fix stops the executor and reports which bump plus errors instead of reverting the bumps."
  artifacts:
    - app/package.json
    - packages/efx-paint-host/package.json
    - package.json
    - pnpm-lock.yaml
  key_links:
    - from: app/package.json
      to: package.json
      via: "root pnpm.overrides replaces the direct dependency specifiers in pnpm-lock.yaml (the app importer currently shows preact ^11.2.0 and @preact/signals ^2.11.3), so the override floors must move with the pins or pnpm install can keep the old resolutions"
    - from: packages/efx-paint-host/package.json
      to: app/package.json
      via: "same pnpm workspace — both effect pins must be the identical exact 4.2.1"
    - from: app/src/components/physic-paint/pilot/finalizationMachine.ts
      to: app/src/components/physic-paint/pilot/finalizationQueue.ts
      via: "sole xstate import in the app is finalizationMachine (D-17, setup schemas plus types and createActor); the effect imports (Effect, Fiber, Queue) live in finalizationQueue and bakeHost"
    - from: packages/efx-paint-host/src/bake/bakeHost.ts
      to: packages/efx-paint-host/dist/index.mjs
      via: "app imports the built dist of efx-paint-host (gitignored, imports effect at runtime); rebuild with tsup whenever its src changes so the app consumes the fixed 4.2.1 effect code"
---

<objective>
Bump four direct dependencies in `app/package.json` — `preact` 11.2.0 to 11.3.0, `@preact/signals` 2.11.3 to 2.12.0, `xstate` 6.0.0-beta.7 to 6.0.0-beta.12, `effect` 4.0.0-rc.115 to 4.2.1 — and the matching `effect` pin in `packages/efx-paint-host/package.json` (4.0.0-rc.115 to 4.2.1), keeping every pin exact (no `^` or `~`), refresh `pnpm-lock.yaml` with `pnpm install` from the repo root, fix any type/API breakage at the source, and pass the typecheck plus vitest-run gates with no intended behavior change.

Purpose: land the v2.2.0 dependency bump cleanly. `xstate` beta.7 to beta.12 and `effect` rc.115 to 4.2.1 are the likely breakage points; `preact` 11.3.0 and `@preact/signals` 2.12.0 should be drop-in. If a break is not a small fix, the executor stops and reports which bump instead of reverting everything.

Output: exact pins in both manifests, refreshed lockfile, minimal source adaptations (if any) for the XState/Effect/Preact API shifts, green typecheck (app plus workspace packages) and green `vitest run` (app plus efx-paint-host), and the summary file.

Observed at planning time (2026-12-14, branch dev):
- All four target versions exist on npm: preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1.
- Root `package.json` `pnpm.overrides` carries `preact: ^11.2.0` and `@preact/signals: ^2.11.3`. pnpm overrides replace direct dependency specifiers in the lockfile (the app importer currently shows `specifier: ^11.2.0` / `version: 11.2.0` and `specifier: ^2.11.3` / `version: 2.11.3`, not the exact pins), so leaving the old floors lets `pnpm install` keep the old resolutions. Task 1 raises the override floors to `^11.3.0` / `^2.12.0` (existing caret style) so the lockfile actually moves; `app/package.json` keeps the exact pins.
- `xstate` is imported in ONE app file: `app/src/components/physic-paint/pilot/finalizationMachine.ts` (`setup` with `schemas` plus `types`, `createActor`); its test is `finalizationMachine.test.ts`.
- `effect` (`Effect, Fiber, Queue`) is imported in `app/src/components/physic-paint/pilot/finalizationQueue.ts` and `packages/efx-paint-host/src/bake/bakeHost.ts`; `app/src/efx-paint/host-split/hostImportGraphContract.test.ts` mentions the effect import string only as a matcher fixture. Related tests: `finalizationQueue.test.ts`, `flushPipeline.test.ts`, `bakeHost.test.ts`.
- `packages/*/dist` is gitignored; the app imports `@efxlab/efx-paint-host` from `dist/index.mjs` (which imports `effect` at runtime), so a source fix in efx-paint-host needs `pnpm --dir packages/efx-paint-host run build`.
- Root `package.json` has no `typecheck` script; `app/package.json` has `typecheck: tsc --noEmit` and a WATCH-mode `test: vitest` (never invoke it — use `exec vitest run`); each workspace package has `check: tsc --noEmit` and `test: vitest run`.

Source audit (all items COVERED):
- GOAL (quick description): the five bumps, exact pins, lockfile refresh from root, typecheck plus vitest-run gate, source fixes with stop-and-report — Tasks 1-3.
- REQ (261214-min): this plan; `requirements: [261214-min]`.
- RESEARCH: none (quick mode, no research phase); target versions verified on npm at planning time.
- CONTEXT: none declared; constraints from the quick brief (exact pins, both effect pins match, no dev server or tauri, never vitest watch, docs artifacts left to the orchestrator, hook-modified `64-BEADS-RECALL.md` untouched).
- Excluded: other dependency updates, any behavior change, docs/STATE edits and commits (orchestrator), dev server or tauri runs, pushes.

API checkpoint: no external API/SDK/service integration (dependency bump only). Skipped, no matrix fabricated.
Schema checkpoint: no ORM or database. Skipped.
Assumption-Delta: no identity-model change. No-change.
TDD shape: `workflow.tdd_mode` is enabled but this quick adds no behavior — the existing test suites are the regression contract; no `type: tdd` task, and assertions are never weakened to mask a behavior change.
Ordering rationale: single plan, wave 1. Task 1 lands the pins plus lockfile. Task 2 adapts any type/API breakage from the new versions and proves typecheck. Task 3 runs the full vitest gates, re-checks typecheck, and completes/commits.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@pnpm-workspace.yaml
@app/package.json
@packages/efx-paint-host/package.json
@package.json
@pnpm-lock.yaml
# Project laws:
# - pnpm (not npm); workspace = app + packages/*; packageManager pnpm@10.27.0.
# - Never start the dev server or tauri; never run vitest in watch mode (use `vitest run`).
# - `pnpm --dir app test` is watch-mode — never call it; use `pnpm --dir app exec vitest run`.
# - Skills to load in Task 2: efx-async-orchestration (XState v6 machines, Effect v4 queues), effect-ts (Effect v4), efx-preact-reactivity (signals).
# - Do not commit quick-task docs (PLAN/SUMMARY/STATE); the orchestrator handles the docs commit. Leave `.planning/phases/64-medium-engine/64-BEADS-RECALL.md` untouched.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Bump the five exact pins, align the preact/signals override floors, refresh pnpm-lock.yaml</name>
  <files>app/package.json, packages/efx-paint-host/package.json, package.json, pnpm-lock.yaml</files>
  <action>
    Edit the manifests (keep exact pins, no `^` or `~`) and refresh the lockfile from the repo root.

    1) `app/package.json` `dependencies`: `"preact": "11.2.0"` to `"preact": "11.3.0"`; `"@preact/signals": "2.11.3"` to `"@preact/signals": "2.12.0"`; `"xstate": "6.0.0-beta.7"` to `"xstate": "6.0.0-beta.12"`; `"effect": "4.0.0-rc.115"` to `"effect": "4.2.1"`.

    2) `packages/efx-paint-host/package.json` `dependencies`: `"effect": "4.0.0-rc.115"` to `"effect": "4.2.1"` (must equal the app pin exactly).

    3) Root `package.json` `pnpm.overrides`: `"preact": "^11.2.0"` to `"preact": "^11.3.0"` and `"@preact/signals": "^2.11.3"` to `"@preact/signals": "^2.12.0"`. Why: pnpm overrides replace direct dependency specifiers in the lockfile (the app importer currently shows preact `^11.2.0` / `11.2.0` and signals `^2.11.3` / `2.11.3`), so leaving the old floors lets `pnpm install` keep the old resolutions even after the exact pins change. Keep the override caret style; the two manifests keep the exact pins.

    4) From the repo root run `pnpm install` (no `--frozen-lockfile`; it must rewrite `pnpm-lock.yaml`). Do not run `pnpm update` for any other dependency, do not run the dev server or tauri, and do not touch unrelated working-tree files (leave `.planning/phases/64-medium-engine/64-BEADS-RECALL.md` as-is).

    5) If `pnpm install` errors on an override or peer conflict, resolve it only within these four packages (re-check the override floors; never loosen the exact pins or drop the bump) and report any resolution that cannot land the exact target versions.

    Commit this slice (the two manifests, root `package.json`, `pnpm-lock.yaml`) with conventional-commit scope `261214-min`, e.g. `chore(261214-min): bump preact, signals, xstate and effect pins`. Do not stage `.planning/` files.
  </action>
  <verify>
    <automated>node -e 'const fs=require("fs");const app=JSON.parse(fs.readFileSync("app/package.json","utf8"));const host=JSON.parse(fs.readFileSync("packages/efx-paint-host/package.json","utf8"));const root=JSON.parse(fs.readFileSync("package.json","utf8"));const want={"preact":"11.3.0","@preact/signals":"2.12.0","xstate":"6.0.0-beta.12","effect":"4.2.1"};for(const k of Object.keys(want)){if(app.dependencies[k]!==want[k])throw new Error("app pin "+k+"="+app.dependencies[k]);if(/^[~^]/.test(app.dependencies[k]))throw new Error("range pin "+k);}if(host.dependencies.effect!=="4.2.1"||host.dependencies.effect!==app.dependencies.effect)throw new Error("effect pins differ");if(root.pnpm.overrides.preact!=="^11.3.0"||root.pnpm.overrides["@preact/signals"]!=="^2.12.0")throw new Error("override floors not bumped");const lock=fs.readFileSync("pnpm-lock.yaml","utf8");for(const s of ["preact@11.3.0","@preact/signals@2.12.0","xstate@6.0.0-beta.12","effect@4.2.1"])if(!lock.includes(s))throw new Error("lock missing "+s);for(const s of ["preact@11.2.0","@preact/signals@2.11.3","xstate@6.0.0-beta.7","effect@4.0.0-rc.115"])if(lock.includes(s))throw new Error("lock still has "+s);const ver=p=>JSON.parse(fs.readFileSync(p,"utf8")).version;if(ver("app/node_modules/preact/package.json")!=="11.3.0")throw new Error("installed preact "+ver("app/node_modules/preact/package.json"));if(ver("app/node_modules/@preact/signals/package.json")!=="2.12.0")throw new Error("installed signals "+ver("app/node_modules/@preact/signals/package.json"));if(ver("app/node_modules/xstate/package.json")!=="6.0.0-beta.12")throw new Error("installed xstate "+ver("app/node_modules/xstate/package.json"));if(ver("app/node_modules/effect/package.json")!=="4.2.1")throw new Error("installed app effect "+ver("app/node_modules/effect/package.json"));if(ver("packages/efx-paint-host/node_modules/effect/package.json")!=="4.2.1")throw new Error("installed host effect "+ver("packages/efx-paint-host/node_modules/effect/package.json"));console.log("bump OK");'</automated>
    <automated>pnpm install --frozen-lockfile</automated>
  </verify>
  <done>app/package.json has exact pins preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1; packages/efx-paint-host/package.json has exact effect 4.2.1 (identical); root pnpm.overrides floors are ^11.3.0 and ^2.12.0; pnpm-lock.yaml was refreshed by pnpm install from the repo root and resolves the four new versions with no stale old-version entries; all installed package versions and `pnpm install --frozen-lockfile` pass; the slice is committed with scope 261214-min; no `.planning/` file was staged.</done>
</task>

<task type="auto">
  <name>Task 2: Typecheck gate — adapt xstate/effect/preact API and type breakage at the source</name>
  <files>app/src/components/physic-paint/pilot/finalizationMachine.ts, app/src/components/physic-paint/pilot/finalizationMachine.test.ts, app/src/components/physic-paint/pilot/finalizationQueue.ts, app/src/components/physic-paint/pilot/finalizationQueue.test.ts, app/src/components/physic-paint/pilot/flushPipeline.ts, app/src/components/physic-paint/pilot/flushPipeline.test.ts, packages/efx-paint-host/src/bake/bakeHost.ts, packages/efx-paint-host/src/bake/bakeHost.test.ts, app/src/efx-paint/host-split/hostImportGraphContract.test.ts</files>
  <action>
    Run the typechecks and adapt any breakage from the bumped libraries at the source, minimally and with no intended behavior change.

    Load the `efx-async-orchestration` skill (XState v6 lifecycle machines, Effect v4 queues) and the `effect-ts` skill (Effect v4) before editing; load `efx-preact-reactivity` before touching any Preact/signals code.

    Run `pnpm --dir app exec tsc --noEmit`, `pnpm --dir packages/efx-paint-host run check`, `pnpm --dir packages/efx-watercolor run check` and `pnpm --dir packages/efx-spectral run check`. Known integration surface for the two risky bumps: xstate is imported only by `app/src/components/physic-paint/pilot/finalizationMachine.ts` (setup with schemas plus types, createActor; test `finalizationMachine.test.ts`); effect imports only `Effect, Fiber, Queue` in `app/src/components/physic-paint/pilot/finalizationQueue.ts` and `packages/efx-paint-host/src/bake/bakeHost.ts` (tests `finalizationQueue.test.ts`, `flushPipeline.test.ts`, `bakeHost.test.ts`); `app/src/efx-paint/host-split/hostImportGraphContract.test.ts` contains an effect import line only as a matcher fixture. `@preact/signals` 2.12.0 and preact 11.3.0 type drift may surface in app signals code.

    Fix every error at the source with the smallest API adaptation that preserves the existing states/events/guards/transitions, turn concurrency 2, queue/fiber interruption semantics and all exported contracts. Do not redesign, do not change behavior, and do not weaken assertions to hide a behavior difference. If `packages/efx-paint-host/src` changes, run `pnpm --dir packages/efx-paint-host run build` afterwards — the app consumes the gitignored `packages/efx-paint-host/dist/index.mjs`, which imports effect at runtime.

    Stop rule: if a break is not a small fix (for example a removed API needing a redesign, a behavior change that fails tests and needs a product decision, or cascading edits beyond a handful of files), STOP and report in your final message and the SUMMARY exactly which bump caused it, the affected files and the verbatim errors. Leave all bumps in place — never revert the version pins or lockfile to get back to green.

    Commit any source changes with scope `261214-min` (for example `fix(261214-min): adapt finalization machine to xstate beta.12`); skip the commit if no source file changed. Do not stage `.planning/` files.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-paint-host run build</automated>
    <automated>pnpm --dir app exec tsc --noEmit</automated>
    <automated>pnpm --dir packages/efx-paint-host run check</automated>
    <automated>pnpm --dir packages/efx-watercolor run check</automated>
    <automated>pnpm --dir packages/efx-spectral run check</automated>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/pilot/finalizationMachine.test.ts src/components/physic-paint/pilot/finalizationQueue.test.ts src/components/physic-paint/pilot/flushPipeline.test.ts src/efx-paint/host-split/hostImportGraphContract.test.ts</automated>
    <automated>pnpm --dir packages/efx-paint-host exec vitest run src/bake/bakeHost.test.ts</automated>
  </verify>
  <done>All four typechecks exit 0 (app tsc --noEmit; efx-paint-host, efx-watercolor, efx-spectral run check); efx-paint-host dist is rebuilt from the current source; focused pilot/host tests pass; any fix is a minimal API adaptation with no behavior change and is committed with scope 261214-min; or the executor stopped and reported the offending bump plus verbatim errors with the bumps left in place.</done>
</task>

<task type="auto">
  <name>Task 3: Full vitest-run gates, final typecheck re-check, summary and commit</name>
  <files>app/src/components/physic-paint/pilot/finalizationMachine.ts, app/src/components/physic-paint/pilot/finalizationQueue.ts, app/src/components/physic-paint/pilot/flushPipeline.ts, packages/efx-paint-host/src/bake/bakeHost.ts, app/src/efx-paint/host-split/hostImportGraphContract.test.ts</files>
  <action>
    Run the full test gate and finish the quick task.

    Run the test suites from the repo root in RUN mode only: `pnpm --dir app exec vitest run` and `pnpm --dir packages/efx-paint-host exec vitest run`. Never invoke `pnpm --dir app test` or `pnpm --dir app run test` (the app `test` script is watch-mode `vitest`). Never start the dev server or tauri.

    If tests fail because of a small API adaptation left over from a bump, fix it at the source (rebuild efx-paint-host with `pnpm --dir packages/efx-paint-host run build` when its src changes) and re-run the affected suite plus the full gates. Same stop rule as Task 2: if a failure reflects a behavior change or needs more than a small fix, STOP and report which bump, the failing tests and verbatim errors; leave the bumps in place — do not revert pins or lockfile and do not weaken or delete tests to pass.

    Then re-run `pnpm --dir app exec tsc --noEmit` and `pnpm --dir packages/efx-paint-host run check` after any last source edit. Write the SUMMARY at `.planning/quick/261214-min-milestone-v2-2-0-dependency-bumps-no-beh/261214-min-SUMMARY.md` with `status: complete` frontmatter (or `status: blocked` with the stop-and-report detail) and include the final installed versions and gate results. Commit any test/source fixes with scope `261214-min`; never stage PLAN/SUMMARY/STATE or other `.planning/` docs — the orchestrator handles the docs commit. Do not push.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run</automated>
    <automated>pnpm --dir packages/efx-paint-host exec vitest run</automated>
    <automated>pnpm --dir app exec tsc --noEmit</automated>
    <automated>pnpm --dir packages/efx-paint-host run check</automated>
  </verify>
  <done>The full app vitest suite and the efx-paint-host vitest suite pass in run mode (never watch); final app typecheck and efx-paint-host check pass; the SUMMARY file exists at the quick-task path with status complete (or blocked with the stop report); any late source/test fixes are committed with scope 261214-min; no dev server or tauri was started and nothing was pushed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| workspace manifests → npm registry via pnpm install | exact pins fetch four existing packages at new versions and rewrite pnpm-lock.yaml |
| pnpm-lock.yaml → node_modules | lockfile resolution (plus root pnpm.overrides floors) governs which code versions ship in app and efx-paint-host |
| bumped library API → app and host source | new xstate/effect/preact types and runtime semantics change compilation and behavior |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261214-min-01 | Tampering | pnpm-lock.yaml / node_modules resolution | medium | mitigate | Bump exact pins in both manifests AND raise the root pnpm.overrides floors (leaving old floors lets pnpm keep preact 11.2.0 / @preact/signals 2.11.3); run `pnpm install` from repo root only; assert resolved lockfile entries and installed package.json versions; `pnpm install --frozen-lockfile` must succeed. |
| T-261214-min-02 | Tampering | Silent behavior change hidden by weakened test assertions | medium | mitigate | Behavior-change gate: existing app + efx-paint-host suites must pass unmodified in behavior; fixes limited to minimal source API adaptation; stop-and-report if a failure is not a small fix; never revert pins to get green. |
| T-261214-min-SC | Tampering | npm/pip/cargo installs | high | mitigate | Dependency bump only — no new package names, no new dependencies. The four target versions (preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1) were verified to exist on npm at planning time and stay exact-pinned (no ranges); no package-legitimacy checkpoint needed. Reserved row. |
</threat_model>

<verification>
Run from the checkout root; never watch mode; never start the dev server or tauri; no push.

1) Pins + lockfile (Task 1):
- manifest/lockfile/installed-version node assertion (Task 1 verify)
- `pnpm install --frozen-lockfile` succeeds

2) Typecheck (Task 2):
- `pnpm --dir packages/efx-paint-host run build`
- `pnpm --dir app exec tsc --noEmit`
- `pnpm --dir packages/efx-paint-host run check`
- `pnpm --dir packages/efx-watercolor run check`
- `pnpm --dir packages/efx-spectral run check`
- focused tests: app `src/components/physic-paint/pilot/finalizationMachine.test.ts`, `src/components/physic-paint/pilot/finalizationQueue.test.ts`, `src/components/physic-paint/pilot/flushPipeline.test.ts`, `src/efx-paint/host-split/hostImportGraphContract.test.ts`; efx-paint-host `src/bake/bakeHost.test.ts`

3) Full test gate (Task 3):
- `pnpm --dir app exec vitest run`
- `pnpm --dir packages/efx-paint-host exec vitest run`
- re-run `pnpm --dir app exec tsc --noEmit` and `pnpm --dir packages/efx-paint-host run check`

Checkpoint notes: API coverage — dependency bump only, no external API integration (skipped, no matrix). Assumption-Delta — no model change (no-change). Schema push — no ORM (skipped). TDD — tdd_mode enabled but no behavior added; existing suites are the contract; no `type: tdd` task; assertions never weakened.
</verification>

<success_criteria>
- `app/package.json` pins preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12 and effect 4.2.1 exactly (no `^`/`~`); `packages/efx-paint-host/package.json` pins effect 4.2.1 exactly (identical to app).
- Root `pnpm.overrides` floors are `preact ^11.3.0` and `@preact/signals ^2.12.0`; `pnpm-lock.yaml` resolves the four new versions with no stale old-version entries; `pnpm install --frozen-lockfile` succeeds.
- Typecheck is green for app and all three workspace packages; app and efx-paint-host `vitest run` suites are green (never watch); the dev server and tauri were never started.
- Any breakage was fixed minimally at the source with no intended behavior change; if a break was not a small fix, the executor stopped and reported which bump with verbatim errors while leaving the bumps in place.
- Code changes are committed with scope `261214-min`; docs artifacts (PLAN/SUMMARY/STATE) and the hook-modified Beads recall file were not committed by the executor.
</success_criteria>

<output>
Create `.planning/quick/261214-min-milestone-v2-2-0-dependency-bumps-no-beh/261214-min-SUMMARY.md` when done. Commits use the conventional-commit scope `261214-min`. Do not commit PLAN/SUMMARY/STATE — the orchestrator handles the docs commit.
</output>
