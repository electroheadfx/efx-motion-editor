---
phase: 261128-owa
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
autonomous: true
requirements: [OWA-PEN-BAG]
estimate:
  tokens: 14000
  raw_tokens: 28000
  tasks: 1
  confidence: high
must_haves:
  truths:
    - "The Pen pick pins the nine medium keys the Pen bag names — granulation 25, load 100, pickup 0, edgeFade 0, dry 0, feather 100, featherNoise 60, featherFalloff 0, emboss 0 — through its own Pen helper, never the Gouache bag's."
    - "On a Pen pick the acrylic record is proven on exactly the nine medium keys the Pen bag does not name (water, flow, bleed, edge, viscosity, body, refill, wetSeconds, edgeFalloff), so the record still lands first."
    - "The Pen pick still performs exactly two spread writes on `aquarelleParams` (record then bag) and exactly one write on `aquarelleSelectedMediumId`."
    - "The stale Feather expectation is gone: the landed Feather is the Pen bag's 100, not the acrylic record's 85."
    - "The Pen pigment '#333537' lands through the one colour sink on a real pick, and the sink is unregistered before the test returns."
    - "Every Gouache (bristle-round) case still uses the untouched acrylic helpers, and no production or package file changes."
    - "The full app suite has no failure in `brushGroupMedium.test.ts`; any remaining failure belongs only to the sibling-owned known reds at the batch base (`documentLightGesture`, load-sensitive `physicPaintBridge`), and the suite is fully green once those items merge."
    - "Exactly one code file changed and exactly one atomic commit exists for this item."
  artifacts:
    - path: app/src/components/physic-paint/view/brushGroupMedium.test.ts
      provides: "a Pen-specific bag/record partition (PEN_BAG_KEYS, PEN_BAG, PEN_RECORD_ONLY_KEYS, expectPenRecordMinusBag, expectPenBag) beside the untouched acrylic pair, plus the rewritten Pen seam test with the pigment assertion"
  key_links:
    - from: app/src/components/physic-paint/view/brushGroupMedium.test.ts
      to: app/src/components/physic-paint/view/aquarellePaintControls.ts
      via: "pickAquarelleBrush('pen') → applyAquarelleMedium('acrylic') then applyAquarelleBrushDefaults('pen') — the two-spread order the bag-write count pins"
    - from: app/src/components/physic-paint/view/brushGroupMedium.test.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "applyAquarelleBrushDefaults maps the preset bag's grain → granulation and inverts opacity 100 → edgeFade 0; those two mappings are why PEN_BAG_KEYS names granulation/edgeFade, not grain/opacity"
    - from: app/src/components/physic-paint/view/brushGroupMedium.test.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "the `pen` preset's `defaults` bag is the independent expectation the helpers pin"
---

<objective>
Rewrite the Pen case of `brushGroupMedium.test.ts` so a Pen pick carries its own landing-bag expectation (the bag's nine medium keys), while the acrylic record is checked only on the nine medium keys the Pen bag does not name.

Purpose: the Pen bag changed on 2026-11-27 (Gouache Round's shared physics with a fine-pen landing bag). The seam test still applies the Gouache bag's four-key split to a Pen pick, so the app suite fails at HEAD: `acrylic.featherNoise is the record's: expected 60 to be 20`. The two-spread-write and one-id laws are fine; only the bag/record partition is stale.

Output: one edited test file — a Pen bag/record partition and a rewritten Pen test that also proves the Pen pigment reaches the one colour sink on a real pick — with every existing law assertion kept and strengthened.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/CLAUDE.md
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/brushGroupMedium.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarellePaintControls.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushes.ts
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/mediums.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts

# Scope (LOCKED by the batch item)

- TEST-ONLY. The only file this plan may modify is `app/src/components/physic-paint/view/brushGroupMedium.test.ts`. `brushes.ts`, `aquarelleRecordState.ts`, `aquarellePaintControls.ts`, `documentLightGesture.ts` and `physicPaintBridge.ts` must show no diff.
- Do not weaken, loosen or delete assertions. `vitest run` only — never watch mode. Do not run the app server.
- One atomic commit.

# Grounding (measured this session — trust these over assumptions)

- At HEAD `bdbd9844`, `pnpm --dir app exec vitest run src/components/physic-paint/view/brushGroupMedium.test.ts` reports `15 passed | 1 failed`; the failure is the Pen test, thrown from `expectAcrylicRecordMinusBag` (line 117) reached at line 366: `acrylic.featherNoise is the record's: expected 60 to be 20`.
- At HEAD `bdbd9844`, the full app suite reports `Test Files 2 failed | 466 passed | 2 skipped (470)` and `Tests 2 failed | 9904 passed | 1 skipped | 96 todo (10003)`. The two failing files are `src/components/physic-paint/engine/documentLightGesture.test.ts` (line 132 — sibling batch item 261128-owb) and this item's `brushGroupMedium.test.ts`. `physicPaintBridge.test.ts` PASSED in that run; it is the load-sensitive target of sibling item 261128-owc.
- The Pen preset's bag (`packages/efx-watercolor/src/playground/brushes.ts`, `id: 'pen'`): `sizePx 10, grain 25, load 100, pickup 0, opacity 100, dry 0, feather 100, featherNoise 60, featherFalloff 0, emboss 0, color '#333537'`. Eleven keys; the compile-time table and the direct-application laws are already pinned in `packages/efx-watercolor/src/playground/brushes.test.ts` and `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — this plan does not duplicate those; it pins the SEAM (record then bag, write counts) with the bag's own values.
- `applyAquarelleBrushDefaults` (`aquarelleRecordState.ts` lines 322-346) maps the bag onto the live params: `sizePx → size` via `aquarellePaintCanonicalFromPx`, `grain → granulation`, `opacity → edgeFade = 100 − opacity`, `load/pickup/dry/feather/featherNoise/featherFalloff/emboss` verbatim, and `color` to the registered colour sink. ONE compare-then-write spread; keys the bag does not name are never touched.
- The acrylic record (`mediums.ts`, `id: 'acrylic'`): `water 26, load 100, flow 60, bleed 22, dry 70, edge 65, granulation 25, viscosity 90, body 100, emboss 0, feather 85, pickup 100, refill 0, wetSeconds 12, edgeFade 0, edgeFalloff 50, featherNoise 20, featherFalloff 50`.
- The seam order (`aquarellePaintControls.ts` lines 88-102): `selectAquarelleTip` → conditional `applyAquarelleMedium(group)` → unconditional `applyAquarelleBrushDefaults(presetId)` → one `commitAquarelleSelectionAppearance` patch of `{ brushId, toolOverrides }`.
- The Pen medium keys that DIFFER between record and bag are dry (70 vs 0), pickup (100 vs 0), feather (85 vs 100), featherNoise (20 vs 60) and featherFalloff (50 vs 0); granulation, load, edgeFade and emboss coincide. The five differing keys are what prove the bag landed last.
- `resetState()` / the file's `afterEach` do NOT clear the module-level colour sink (`aquarelleRecordState.ts` lines 354-365; only the returned unregister clears it). A leaked sink would fire on every later Pen pick in this file.
- `vitest.config.ts` collects `src/**/*.test.ts`; the targeted single-file invocation is valid.
- Project laws: `pnpm` (not npm) and `vitest run` (never watch).
</context>

<tasks>

<task type="auto">
  <name>Task 1: give the Pen pick its own landing-bag partition in the response-group seam test</name>
  <files>app/src/components/physic-paint/view/brushGroupMedium.test.ts</files>
  <action>
    Edit ONLY `app/src/components/physic-paint/view/brushGroupMedium.test.ts`.

    1) Import `registerAquarelleBrushDefaultsColorSink` from `./aquarelleRecordState` (add it to the existing import list, beside `applyAquarelleMedium`).

    2) Beside the existing acrylic pair (after `RECORD_ONLY_KEYS` / `expectAcrylicBag`, around line 126), add a Pen partition with a comment recording the store's two mappings: `applyAquarelleBrushDefaults` lands the bag's `grain` on the Granulation row (`granulation`) and stores its displayed `opacity` inverted (`edgeFade` = 100 − opacity); `sizePx` lands as `size` and `color` goes to the colour sink, so neither is a `MediumParamKey`:
       - `const PEN_BAG_KEYS: readonly MediumParamKey[] = ['granulation', 'load', 'pickup', 'edgeFade', 'dry', 'feather', 'featherNoise', 'featherFalloff', 'emboss'];` (declaration order follows the bag's own order after the grain/opacity mapping).
       - `const PEN_BAG: Readonly<Partial<Record<MediumParamKey, number>>> = { granulation: 25, load: 100, pickup: 0, edgeFade: 0, dry: 0, feather: 100, featherNoise: 60, featherFalloff: 0, emboss: 0 };`
       - `const PEN_RECORD_ONLY_KEYS = MEDIUM_KEYS.filter((key) => !PEN_BAG_KEYS.includes(key));` — resolves to exactly nine keys: water, flow, bleed, edge, viscosity, body, refill, wetSeconds, edgeFalloff.
       - `expectPenRecordMinusBag()`: for each `PEN_RECORD_ONLY_KEYS` key expect `aquarelleParams.value[key]` toBe `mediumById('acrylic')!.params[key]`, failure message `acrylic.<key> is the record's (the Pen bag does not name it)`.
       - `expectPenBag()`: for each `PEN_BAG_KEYS` key expect `aquarelleParams.value[key]` toBe `PEN_BAG[key]`, failure message `pen bag.<key>`.
       The two helpers cover all eighteen `MEDIUM_KEYS` exactly once (9 + 9), exhaustive by construction.

    3) Rewrite the Pen test `a cross-group pick of Pen lands the acrylic record then the Pen bag` (around lines 349-374). Keep every existing law assertion verbatim in intent: the two-spread-write count ("the record plus the bag, two spread writes" = 2), the one-medium-id count (= 1), `aquarelleSelectedMediumId.value` = 'acrylic', exactly one selection patch, and `calls[0]!.patch.brushId` = 'pen'. Keep the `size` assertion against `aquarellePaintCanonicalFromPx(10)`.
       Replace `expectAcrylicRecordMinusBag()` with `expectPenRecordMinusBag()`, and replace the four loose `load`/`pickup`/`dry`/`feather` expectations with `expectPenBag()` — a strict strengthening: nine labelled bag keys replace four loose values, and the stale Feather expectation (the acrylic record's 85) becomes the bag's 100.
       Add the pigment assertion for the same pick: declare a `colors: string[]`, register `registerAquarelleBrushDefaultsColorSink((color) => colors.push(color))` under a `const unregister`, await `pickAquarelleBrush('pen')` inside a try, call `unregister()` in the finally (the module-level sink is NOT cleared by `resetState`), then after the other assertions expect `colors` toEqual `['#333537']` — exactly one delivery, because the seam applies the bag once per pick.

    4) Leave `ACRYLIC_BAG_KEYS`, `ACRYLIC_BAG`, `RECORD_ONLY_KEYS`, `expectAcrylicRecordMinusBag`, `expectAcrylicBag` and every other test case untouched: the Gouache cases keep their four-bag-key / fourteen-record-key split. Do not edit the file header. Do not touch any production or package file.

    5) Run the targeted test, then the full app suite, then commit ONE atomic commit containing the test file (plus any `.planning/**/BEADS-RECALL.md` or `*-BEADS.md` the Beads hooks wrote this session, per the standing rule — never `.beads/`): `test(studio-paint): give the Pen pick its own landing-bag expectation`.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/brushGroupMedium.test.ts && node -e "const {execSync}=require('child_process');const wt=execSync('git status --porcelain').toString().split('\n').filter(Boolean).map(l=>l.trim().split(/\s+/).pop()).filter(f=>!f.startsWith('.planning/')&&!f.startsWith('.beads/'));const head=execSync('git show --name-only --pretty=format: HEAD').toString().split('\n').filter(Boolean).filter(f=>!f.startsWith('.planning/'));const files=wt.length?wt:head;if(files.length===0)throw new Error('no code change detected outside .planning/ — the test edit is missing');if(files.length!==1||files[0]!=='app/src/components/physic-paint/view/brushGroupMedium.test.ts')throw new Error('scope violated: '+JSON.stringify(files));console.log('scope OK: only the Pen seam test is modified')" && (OUT=$(pnpm --dir app exec vitest run 2>&1); RC=$?; FAILS=$(printf '%s\n' "$OUT" | grep -E '^( )+FAIL ' | sed 's/ >.*//' | sort -u); printf '%s\n' "$FAILS"; test -z "$(printf '%s\n' "$FAILS" | grep brushGroupMedium)" && test -z "$(printf '%s\n' "$FAILS" | grep -v 'documentLightGesture.test.ts' | grep -v 'physicPaintBridge.test.ts' | grep -v '^$')" && printf 'full app suite rc=%s — brushGroupMedium is green; any remaining FAIL is a sibling-owned known red\n' "$RC")</automated>
  </verify>
  <done>
    The targeted file is 16/16 green (was 15 passed / 1 failed at HEAD). The Pen test pins the nine Pen-bag medium keys and the nine record-only keys from the acrylic record, still proves two spread writes and one medium id and one selection patch, and asserts the pigment '#333537' arrives once through the unregistered colour sink. The Gouache cases and the acrylic helpers are untouched. `git` shows exactly one changed code file; the full app suite has no failure in this file, and any remaining failure belongs only to the known sibling targets (`documentLightGesture`, and the load-sensitive `physicPaintBridge`). One atomic commit exists.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| test expectations → the seam law | this item changes only what is asserted; a weakened or deleted assertion would silently retire the record-then-bag / two-spread / one-id laws |
| test-only scope → production | the item must not edit `brushes.ts`, `aquarelleRecordState.ts`, `aquarellePaintControls.ts`, `documentLightGesture.ts` or `physicPaintBridge.ts` |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-OWA-01 | Tampering | `brushGroupMedium.test.ts` assertions | medium | mitigate | The Pen partition is exhaustive (9 bag keys + 9 record keys = all 18 medium keys); every removed loose expectation is replaced by a labelled helper that covers it and eight more; the write-count, id-count and patch assertions are kept verbatim; the diff is reviewed against the item's law list |
| T-OWA-02 | Elevation of privilege | test-only scope | medium | mitigate | The task verify's scope node check requires exactly one changed code file — the test — both before and after the commit |
| T-OWA-SC | Tampering | package installs | low | accept | No dependency or install task exists in this item; no package file is touched |
</threat_model>

<verification>
| # | Gate | Command | Bar |
|---|------|---------|-----|
| 1 | Target file | `pnpm --dir app exec vitest run src/components/physic-paint/view/brushGroupMedium.test.ts` | 16/16 green `[HEAD=15 passed / 1 failed EXPECT==16 passed / 0 failed]` |
| 2 | Law preservation | diff review of the Pen test | two spread writes (2), one medium id (1), one patch, record-then-bag order, size via `aquarellePaintCanonicalFromPx(10)` — all intact; no assertion removed without a stronger replacement |
| 3 | Partition exactness | review of `PEN_RECORD_ONLY_KEYS` | nine bag keys + nine record keys cover all eighteen `MEDIUM_KEYS` exactly once; `granulation`/`edgeFade` are in the bag set (grain/opacity mappings), `edgeFalloff` stays in the record set |
| 4 | Pigment | the Pen test | `colors` equals `['#333537']` exactly once; the sink is unregistered in a `finally` before the test returns |
| 5 | Scope | task verify node check | exactly one changed code file: `app/src/components/physic-paint/view/brushGroupMedium.test.ts`; no production/package diff |
| 6 | Full app suite | `pnpm --dir app exec vitest run` | no `brushGroupMedium` failure; remaining failures — if any — are only the batch-base known reds owned by sibling items (`documentLightGesture.test.ts`, and the load-sensitive `physicPaintBridge.test.ts`). At the batch base `[HEAD=2 failed files / 9904 passed EXPECT==1 failed file / 9905 passed in an isolated worktree; fully green once sibling items 261128-owb/owc merge]` |
| 7 | Commit | `git log -1 --stat` | one atomic commit, message `test(studio-paint): give the Pen pick its own landing-bag expectation`, touching the test file (+ Beads planning artifacts if any), never `.beads/` |
</verification>

<success_criteria>
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` is fully green (16/16), and the failure `acrylic.featherNoise ... expected 60 to be 20` no longer reproduces.
- The Pen test owns a Pen bag expectation: granulation 25, load 100, pickup 0, edgeFade 0, dry 0, feather 100, featherNoise 60, featherFalloff 0, emboss 0, plus the 10 px size and the '#333537' pigment.
- The record is asserted only on the nine medium keys the Pen bag does not name, so the record-then-bag ordering stays proven.
- The two-spread-write, one-medium-id and one-selection-patch laws are unchanged; no assertion is weakened or deleted; the Gouache cases and the acrylic helpers are untouched.
- Exactly one code file changes; the full app suite has no failure in this file; one atomic commit exists; `vitest run` only, no watch, no server.
</success_criteria>

<output>
Create `.planning/quick/261128-owa-task-2-app-src-components-physic-paint-view-brushgroupmedium/261128-owa-SUMMARY.md` when done, carrying: the exact partition (PEN_BAG_KEYS / PEN_RECORD_ONLY_KEYS and the grain→granulation, opacity→edgeFade mappings), the assertions kept and added, the targeted and full-suite gate results with the sibling-owned residual failures named, the scope check output, and the commit hash. End status: automated-ready.
</output>
