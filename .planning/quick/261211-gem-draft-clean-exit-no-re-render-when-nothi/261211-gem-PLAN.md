---
phase: 261211-gem
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
autonomous: true
requirements: [261211-gem]
estimate:
  tokens: 30000
  raw_tokens: 60000
  tasks: 1
  confidence: high

must_haves:
  truths:
    - "A CLEAN Draft exit (Draft ON, draftPixelsDirty false) resolves true synchronously after the single-flight join and the busy gates, flips Draft OFF through setDraftMode(false) only, and runs no invalidateLivePixels, no durable-base recovery, no sheet reset, no recompute, no markDirty, no notifySourceRevision and no applyFrameModuleState (D-gem-01, D-gem-02, D-gem-04)."
    - "A DIRTY Draft keeps the full settle byte-identical: invalidate -> ensure base -> reset sheet -> apply timeline -> dirty clear -> Draft clear -> markDirty -> notifySourceRevision -> applyFrameModuleState, in that order (D-gem-03)."
    - "The clean flip goes through the ONE latch setter, so the frozen cache returns visible and Preview stroke turns off; draftPixelsDirty stays the ONE memory — no second flag, no per-frame map, no new signal, and scriptStrokeEdition.ts is byte-identical to HEAD (D-gem-04)."
    - "Every settle consumer keeps its contract on a clean exit: the track switch commits, play toggles, frame navigation captures and proceeds, the save/export flush passes its first step, the last-stroke-delete retry resolves, and the Draft switch/dialog close flip OFF instantly (D-gem-05)."
    - "The top-bar Re-render (handleRebakeScript) still forces the bake untouched; Draft OFF with dirty pixels (failed Live re-bake tail) still takes the full settle; the busy refusal copy and the frame-navigation law are untouched (D-gem-06)."
  artifacts:
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  key_links:
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/scriptStrokeEdition.ts
      via: "the clean exit flips Draft OFF only through setDraftMode(false); the shipped setter restores frozenCacheVisible and strokeSizePreview (runtime law pinned in scriptStrokeEdition.test.ts)"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/scriptStrokeEdition.ts
      via: "draftPixelsDirty.peek() is the sole discriminator of the clean branch; every Draft-path commit arms it (move, delete, vector, path edit, transform, duplicate, appearance, visibility, curve, reorder, place, undo-restore tail) and shouldDeferSave reads the same flag"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.test.ts
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "source-pin tests slice the settleDraftScript region and assert the clean branch shape plus the single-flight -> busy -> clean -> full-settle ordering"
---

<objective>
Make Draft OFF reuse the displayed cache when nothing was modified. Today every Draft exit runs the full recompute because the settle's clean no-op requires `!draftMode.peek() && !draftPixelsDirty.peek()` — a state that cannot exist at a Draft exit (Draft is ON). The Studio already carries the modification memory (`draftPixelsDirty`): every Draft-path commit arms it, and `shouldDeferSave` is keyed on the same flag, so a clean Draft session deferred nothing. With clean pixels the frozen sheet IS the committed render, so the bake is redundant for every consumer.

Purpose: a Draft ON -> Draft OFF cycle with no edits becomes instant — no invalidate, no durable-base recovery, no sheet reset, no recompute, no snapshot/revision/module write — while a dirty Draft keeps today's full settle byte-identical.

Output: one clean-exit branch in `settleDraftScript` (PhysicsPaintStudio.tsx) placed after the single-flight join and the busy gates; new source pins in PhysicsPaintStudio.test.ts; the affected Studio/settle suites and `pnpm --dir app run typecheck` green; artist Studio UAT recorded PENDING.

Source audit (all items COVERED):
- GOAL (quick description: clean Draft exit skips the re-render) — the single task; decision trace D-gem-01..06.
- REQ (261211-gem: one focused quick in milestone v2.2.0, run first) — this plan; requirements frontmatter.
- RESEARCH (Level 0: internal control-flow change following existing patterns; no new dependency, no external API, no DISCOVERY.md). Anchors re-verified at HEAD 0c795cb39 on 2026-12-11: `settleDraftScript` 5801-5865 (clean no-op 5802-5804, single-flight 5805-5806, busy gates 5807-5823, run 5824-5859 with invalidate 5828 / ensure 5831 / reset 5832 / apply 5833 / dirty clear 5849 / Draft clear 5850 / markDirty 5853 / notify 5854 / applyFrameModuleState 5855, promise registration 5860-5864); `setDraftMode` scriptStrokeEdition.ts:211-217 with `draftPixelsDirty` 188; `shouldDeferSave` 1425; the dirty arming sites 6385/9182/9231/9407/9410/9515/9527/9649/9767/9848/9936/10008/10109/10175/10239/11139; consumers: track switch 5882-5907 (bypass 5892-5894), play 5916-5920, navigation gate 5958-5960, delete retry 9564-9574, save/export flush 11983-11992, bundle 12740-12741; `handleRebakeScript` 6426-6459 (no Draft read — forces the bake) and `armDraftBase` 5770-5796.
- CONTEXT (no CONTEXT.md in quick mode; the user intention's Change and Guardrails are the locked decisions D-gem-01..06).
- Excluded (never planned): the dirty full settle, `handleRebakeScript`, `armDraftBase`, the engine, the save/export contract, the frame-navigation law, the refusal copy, the Draft-path edit handlers (they already arm dirty), any document/schema/persisted field, any new signal or second flag.

API checkpoint: no external API/SDK/service integration and no package installs — pure in-repo control-flow change; no network, no endpoint, no schema file, no persisted format field. Skipped.

Assumption checkpoint: no singular->plural, required->optional or derived->chosen transition. Skipped.

TDD shape: `workflow.tdd_mode` is enabled and this is business logic with defined I/O — the task carries `tdd="true"`: write the new pins FIRST (RED at HEAD — the clean branch does not exist), then implement the branch (GREEN). The suite is source-pin based (the Studio reads `PhysicsPaintStudio.tsx` with `readFileSync`), so every assertion names an exact source literal; existing settle pins stay untouched and must remain green.

Decision trace:
- D-gem-01 clean guard + synchronous flip — the settle branch (`draftMode.peek() && !draftPixelsDirty.peek()` -> `setDraftMode(false)` + `Promise.resolve(true)`).
- D-gem-02 ordering — clean branch AFTER the single-flight join and the four-term busy gate, BEFORE the full-settle async run; no promise registration on the clean path (it is synchronous, so no race window).
- D-gem-03 dirty path byte-identical — the run block and its deps array are not edited; pinned by an ordered nine-step assertion.
- D-gem-04 ONE memory — no second flag/map/signal; `scriptStrokeEdition.ts` hash-equal to HEAD; the flip goes through the setter (cache eye + Preview), never a raw signal write.
- D-gem-05 consumers — the clean exit returns the same `true` contract; the existing consumer pins (navigation, play, save/export, delete retry, switch) run green untouched.
- D-gem-06 guardrails — `handleRebakeScript`/`armDraftBase`/busy copy untouched; Draft OFF + dirty still takes the full settle (the clean guard requires Draft ON).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md

# Read once each (patterns to mirror, not to re-derive):
@app/src/components/physic-paint/PhysicsPaintStudio.tsx
@app/src/components/physic-paint/PhysicsPaintStudio.test.ts
@app/src/components/physic-paint/view/scriptStrokeEdition.ts
@app/src/components/physic-paint/view/scriptStrokeEdition.test.ts

# Skill discipline:
# - efx-async-orchestration (MANDATORY): settleDraftScript is the ONE Draft lifecycle exit. Keep the
#   single-flight promise and the busy gates AHEAD of both branches; the clean exit is synchronous
#   (no await, no new async turn, no new flag/FSM/queue) so it cannot race an in-flight edit whose
#   defer-pixels decision depends on Draft. The settle still never rejects; it resolves false only on
#   the shipped busy refusal. Do not mirror the settle state into any new boolean.
# - efx-paint-parity-cache (MANDATORY): live = committed, KEY = CACHE, strokes are NEVER replayed.
#   At a clean Draft the frozen sheet IS the committed render, so skipping the bake is correct; the
#   durable-base recovery is skipped only when no pre-edit divergence exists (the arm at Draft ON
#   already resolved the frame's base). No capture/sheet-cache semantics change.
# - efx-preact-reactivity: `.peek()` reads only inside the callback (no subscription); the flip is the
#   idempotent signal setter; no render-body write; no new signal, no useState.

# Suite style (do not re-derive): PhysicsPaintStudio.test.ts reads PhysicsPaintStudio.tsx with
# readFileSync and asserts exact source literals; describes use a local regionOf(start, end) helper.
# Existing settle pins that MUST stay green:
# - 'settles the Draft script once...' (~5985): no-op literal, single-flight literal, the run's
#   invalidate/ensure/reset/apply containment, and apply -> setDraftPixelsDirty(false) ->
#   setDraftMode(false) -> markDirty ordering (all still hold with the clean branch added).
# - '61-27 IN-02' busy pins (~7199): the busy block text and its resolve false.
# - Global count pins the branch must not disturb: buildRotoScriptApplyRefusalMessage mentions = 16
#   (~2560) and `await ensureAquarelleDurableBaseRef.current(` calls = 12 (~5943) across the Studio.
# - Edit-arming pins (~6040 describe): every Draft-path edit contains setDraftPixelsDirty(true).

# Commands: pnpm --dir app exec vitest run <app-relative paths>; pnpm --dir app run typecheck.
# NEVER watch mode; NEVER start the dev server (the user runs it). Existing test setup only.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Clean Draft exit — skip the recompute when nothing diverged, pinned RED -> GREEN</name>
  <files>
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  </files>
  <behavior>
    New describe `quick 261211-gem — the clean Draft exit skips the recompute` in PhysicsPaintStudio.test.ts, placed immediately after the `quick 261101-o2m — Draft mode session seam` describe (~6038). Local regionOf helper identical in shape to the neighbours; settle region = from `const settleDraftScript = useCallback` to `const navigateToSyncedPhysicalFrame`. Clean guard literal: `if (draftMode.peek() && !draftPixelsDirty.peek()) {`; branch slice = from the guard to the next `\n    }`.
    - Test 1 (clean path — D-gem-01/04): the branch contains `setDraftMode(false);` and `return Promise.resolve(true);`; it contains NONE of `invalidateLivePixels`, `ensureAquarelleDurableBaseRef`, `aquarelleResetSheetRef`, `applyAquarelleTimeline`, `studioScriptSnapshot.markDirty`, `notifySourceRevision`, `applyFrameModuleState`, `setDraftPixelsDirty`, `buildRotoScriptApplyRefusalMessage`; it never writes `draftMode.value`, `setFrozenCacheVisible` or `setStrokeSizePreview` directly (the ONE setter owns the cache eye and Preview — the runtime law is already pinned in scriptStrokeEdition.test.ts).
    - Test 2 (ordering — D-gem-02): inside the settle region, strict source order: the OFF+clean no-op `if (!draftMode.peek() && !draftPixelsDirty.peek()) return Promise.resolve(true);` < `if (draftSettlePromiseRef.current) return draftSettlePromiseRef.current;` < the busy gate (first `isAquarelleScriptEditInFlight()`) < the clean guard < `const run = (async () => {` < `rotoPersistence.invalidateLivePixels(playFrame);`. The run still registers `draftSettlePromiseRef.current = run;` and clears it with `draftSettlePromiseRef.current = null;` (joining an in-flight settle unchanged).
    - Test 3 (dirty path unchanged — D-gem-03): the slice from `const run = (async () => {` contains, in order: `rotoPersistence.invalidateLivePixels(playFrame);`, `await ensureAquarelleDurableBaseRef.current(playFrame);`, `aquarelleResetSheetRef.current?.();`, `await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));`, `setDraftPixelsDirty(false);`, `setDraftMode(false);`, `studioScriptSnapshot.markDirty();`, `rotoScript.notifySourceRevision();`, `applyFrameModuleState(playFrame);`; the clean guard reads `!draftPixelsDirty.peek()` (the dirty flag is the sole discriminator — every Draft-path edit still arms it).
  </behavior>
  <action>
    Step A — RED. Add the new describe above to PhysicsPaintStudio.test.ts first; do not touch any existing test. Run `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts -t "quick 261211-gem"` and confirm the new pins fail because the clean branch does not exist (the guard literal is missing). Record that RED observation for the SUMMARY.
    Step B — GREEN. In app/src/components/physic-paint/PhysicsPaintStudio.tsx, inside `settleDraftScript` (~5801-5865), insert the clean Draft exit between the closing brace of the busy-gate block (`return Promise.resolve(false);` then `}` at 4-space indent, ~5823) and `const run = (async () => {` (~5824): a comment naming quick-261211-gem that states the law (a clean Draft session armed nothing, so the frozen sheet IS the committed render; the flip completes the exit — no invalidate, no base recovery, no reset, no bake, no deferred snapshot/revision/module write since shouldDeferSave never engaged), then `if (draftMode.peek() && !draftPixelsDirty.peek()) {`, then `setDraftMode(false);`, then `return Promise.resolve(true);`. The branch is synchronous: no setAquarelleScriptEditInFlight, no promise registration (the single-flight join above already covers a concurrent dirty settle; a synchronous flip has no race window). Also update the docblock above `settleDraftScript` (~5762-5768) so "The ONE recompute lives in settleDraftScript" notes that a clean Draft session leaves through that seam with no recompute, while a dirty one runs it.
    Do NOT change: the OFF+clean no-op literal (~5804), the single-flight join (~5806), the four-term busy gate and its copy (~5813-5823), the run block and its finally (~5824-5862), the deps array (~5865), `handleRebakeScript` (~6426), `armDraftBase` (~5770), `switchActiveTrack`, `handleToggleRotoPlayback`, `navigateToSyncedPhysicalFrame`, `flushStudioStateRef`, the bundle, the dialog, or any other file. The clean branch must not contain `await ensureAquarelleDurableBaseRef.current(` (keeps the 12-call pin) nor `buildRotoScriptApplyRefusalMessage` (keeps the 16-mention pin).
    Step C — rerun `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts -t "quick 261211-gem"` (GREEN), then the full affected suite set and typecheck in the verify below. Never watch mode; never start the dev server.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts src/efx-paint/compositor/efxPaintCompositeCache.test.ts src/efx-paint/compositor/vectorStrokeExportParity.test.ts && pnpm --dir app run typecheck && test "$(git hash-object app/src/components/physic-paint/view/scriptStrokeEdition.ts)" = "$(git rev-parse HEAD:app/src/components/physic-paint/view/scriptStrokeEdition.ts)" && test "$(git hash-object app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx)" = "$(git rev-parse HEAD:app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx)" && test "$(git hash-object app/src/components/physic-paint/view/strokeSettingsModel.ts)" = "$(git rev-parse HEAD:app/src/components/physic-paint/view/strokeSettingsModel.ts)" && SCOPE=$(git diff --name-only -- app) && test -z "$(printf '%s\n' "$SCOPE" | grep -vE '^app/src/components/physic-paint/PhysicsPaintStudio\.(tsx|test\.ts)$')"</automated>
  </verify>
  <done>
    The clean branch exists in settleDraftScript after the single-flight join and the busy gates and before the full-settle run: guard `if (draftMode.peek() && !draftPixelsDirty.peek()) {`, body `setDraftMode(false);` + `return Promise.resolve(true);`, nothing else. The dirty run and its deps are untouched; handleRebakeScript, armDraftBase, the engine, the save/export contract, the frame-navigation law and the refusal copy are untouched. The 9 affected suites are green (the 261101-o2m settle pins, the 61-27 busy pins, the edit-arming pins, the Draft runtime laws included); `pnpm --dir app run typecheck` is green; scriptStrokeEdition.ts, PhysicsPaintStrokeSettingsDialog.tsx and strokeSettingsModel.ts are hash-equal to HEAD; `git diff --name-only -- app` lists exactly the two files_modified (the .planning plan/SUMMARY are outside app/). The SUMMARY records the RED observation, the GREEN run, and the artist Studio UAT as PENDING — never claimed passed.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Draft session memory -> engine pixels | The clean branch trusts `draftPixelsDirty` as the sole proof that the sheet equals the committed script; a Draft-path mutation that missed the flag would leave Draft OFF over stale pixels. |
| settle seam -> in-flight edits | The clean flip decides whether an edit that is still running must bake; the busy gates and single-flight join guard that window. |
| Draft exit -> persisted snapshot / main-realm autosave | The skipped `markDirty`/publish path must stay safe because `shouldDeferSave` and the main gate read the same dirty signal. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261211-gem-01 | Tampering (stale pixels) | settleDraftScript clean branch | high | mitigate | The branch matches only `draftMode.peek() && !draftPixelsDirty.peek()`; every Draft-path commit's `setDraftPixelsDirty(true)` is pinned by the existing edit-arming tests; the UAT rows "move a stroke then Draft OFF re-bakes and the move persists" and "vector/delete edits re-bake" close the live direction. |
| T-261211-gem-02 | Elevation (race) | settle ordering | medium | mitigate | The clean branch sits AFTER the single-flight join and the four-term busy gate (new ordering pins); it is synchronous, so no in-flight edit can slip between the dirty read and the flip. |
| T-261211-gem-03 | Tampering (display state) | Draft flip | low | mitigate | Draft OFF only through `setDraftMode(false)`; the setter's cache-eye/Preview forcing is pinned at runtime in scriptStrokeEdition.test.ts; the branch is pinned against raw `draftMode.value`/`setFrozenCacheVisible`/`setStrokeSizePreview` writes. |
| T-261211-gem-04 | Scope creep (parity regression) | handleRebakeScript, engine, snapshot | medium | mitigate | Explicit out-of-scope list; hash gates prove the state module, dialog and model are untouched; the existing rebake/save/export/navigation pins run in the verify set; typecheck green. |
| T-261211-gem-SC | Tampering (supply chain) | package installs | low | accept | No package-manager installs and no new dependency: pure in-repo control-flow change; no legitimacy gate needed. |
</threat_model>

<verification>
All commands run from the repo root; vitest paths are app-relative under the app/ package. Never watch mode; never start the dev server.

- Core suite: `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts` — the new clean-exit describe plus every existing settle/exit/edit pin (261101-o2m settle test ~5985, 61-27 busy test ~7214, the five-exits describe ~6199, the edit-arming describe ~6040) stays green.
- Cross-surface suites: `pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/view/strokeSettingsModel.test.ts src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts src/efx-paint/compositor/efxPaintCompositeCache.test.ts src/efx-paint/compositor/vectorStrokeExportParity.test.ts`
- App typecheck: `pnpm --dir app run typecheck`
- Scope/guard gates: scriptStrokeEdition.ts (the ONE memory), PhysicsPaintStrokeSettingsDialog.tsx and strokeSettingsModel.ts hash-equal to HEAD; `git diff --name-only -- app` lists exactly the two files_modified; no schema/.mce/package.json change.
- RED/GREEN evidence for the SUMMARY: the `-t "quick 261211-gem"` run fails at HEAD for the missing branch, then passes after the edit.
- Artist Studio UAT (PENDING in the SUMMARY, never claimed passed): Draft ON, touch nothing, Draft OFF — instant with no re-render and the frame shows the cached pixels; Draft ON, move a stroke, Draft OFF — re-bake as today and the move persists; Draft ON clean + frame navigation / track switch / play — no bake hitch; the top-bar Re-render still forces the bake.
</verification>

<success_criteria>
- A clean Draft exit flips Draft OFF synchronously through setDraftMode(false) and resolves true, running none of the recompute/snapshot/revision/module steps.
- A dirty Draft (and Draft OFF with dirty pixels) takes the byte-identical full settle; the busy gate still refuses ahead of both branches and an in-flight settle is still joined.
- `draftPixelsDirty` remains the ONE memory: scriptStrokeEdition.ts hash-equal to HEAD, no new signal/flag/field, no document/schema change.
- handleRebakeScript, armDraftBase, the engine, the save/export contract, the frame-navigation law and the refusal copy are untouched.
- The 9 affected suites and `pnpm --dir app run typecheck` are green; exactly the two files_modified changed under app/.
- The SUMMARY records the RED->GREEN evidence and the artist Studio UAT as PENDING.
</success_criteria>

<output>
Create `.planning/quick/261211-gem-draft-clean-exit-no-re-render-when-nothi/261211-gem-01-SUMMARY.md` when done. Record the RED observation, the GREEN runs, and the artist Studio UAT as PENDING with the verification rows above; never claim it passed.
</output>
