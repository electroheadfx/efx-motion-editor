---
phase: 270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi
verified: 2027-01-01T18:28:45Z
status: human_needed
score: 11/11 must-haves verified
covered_files:
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .planning/quick/270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi/270101-kz9-PLAN.md
  - .planning/quick/270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi/270101-kz9-SUMMARY.md
  - packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/lightResponse.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
covered_digest: "v5:sha256:7a1fecd0b7c3497ebbf15c067fd4bba2169e035f70811746ecc172c170d3599a"
behavior_unverified: 0
overrides_applied: 3
overrides:
  - must_have: "relief-crest probe thresholds { crestLiftMin: 0.15 }"
    reason: "Human decision 2027-01-01: the +0.15 sRGB mean lift bar was unreachable on the locked gain ladder 2.0 / 2.5 / 3.0 / 4.0 (measured 0.0198 / 0.0241 / 0.0285 / 0.0371; the measured max studyShadeC - 1 is ~0.085, so 0.15 would need a gain near 16, rejected as blowing the crests). Gain accepted at 4.0 and the probe bars recalibrated to the achieved read: crestLiftMin 0.03, crestMaxLiftMin 0.3, plus nearPaperLumaMin 0.7 excluding near-paper fringe texels from the lightControl clip count. Committed baseline relief-crest.json records pass true at those bars."
    accepted_by: "Laurent Marques (artist)"
    accepted_at: "2027-01-01T15:10:00Z"
  - must_have: "RELIEF_CREST_GAIN probe-tuned darkCrestContrast meanPositiveLift at least +0.15 sRGB"
    reason: "Human decision 2027-01-01: RELIEF_CREST_GAIN committed at 4.0 (ladder stop) with the probe bars recalibrated to crestLiftMin 0.03 (measured meanPositiveLift 0.0371) and crestMaxLiftMin 0.3 (measured maxLift 0.3383); the tuned 4.0 and the re-baselined relief-crest.json are committed together (e6e6e6af0), test pins stay value-agnostic via glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)."
    accepted_by: "Laurent Marques (artist)"
    accepted_at: "2027-01-01T15:10:00Z"
  - must_have: "litLinear stays shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit)"
    reason: "Human-approved review WR-01 fix (commit c227ed172): the surface arm's paper-path neutral shortcut also closes while any crest light is present — surface-only litLinearCrestGate emits 'shade == 1.0 && crestGlint == 0.0 && crestLift == 0.0 ? rgb : fromSRGB(lit)'; the neutral arm's litLinear is unchanged. The crest lift always flows through lit on the paper path as well."
    accepted_by: "Laurent Marques (artist)"
    accepted_at: "2027-01-01T17:00:00Z"
human_verification:
  - test: "Dark-on-dark — a dark pigment stroke (dark brown / near-black) with a Medium surface response"
    expected: "light-facing ridge crests read brighter (lit ridges); shadow sides stay deep; the relief reads where today it is flat"
    why_human: "Live visual look of the crest light on dark paint in the running app (SPEC acceptance row 1 — live UAT is the authority)"
  - test: "Same-colour second stroke over a dried stroke"
    expected: "the new stroke's own relief shows lit crests — no colour contrast needed"
    why_human: "Live visual look over a dried stroke (SPEC acceptance row 2)"
  - test: "Light / medium paint at the artist's usual settings"
    expected: "unchanged look — no blown-out white crests, the shipped relief read stays"
    why_human: "Live visual check that ordinary paint is not blown out (SPEC acceptance row 3)"
  - test: "Emboss 0"
    expected: "flat paint relief (crest light 0; paper tooth still at Paper emboss)"
    why_human: "Live look at Emboss 0 in the running app (SPEC acceptance row 4)"
  - test: "Light Intensity 0"
    expected: "unlit — no crest light, no shade"
    why_human: "Live look with the light off (SPEC acceptance row 5)"
  - test: "Region pick (flat read)"
    expected: "unshaded sheet"
    why_human: "Live region-pick display behavior (SPEC acceptance row 6)"
  - test: "Shade lift row (Settings → Surface law) 0 → high"
    expected: "0 kills the crest light and the shade; raising it strengthens both"
    why_human: "Live slider response of the crest light (SPEC acceptance row 7)"
  - test: "Azimuth / Elevation sweep (Render tab)"
    expected: "the lit crest side follows the light direction"
    why_human: "Live light-direction sweep in the running app (SPEC acceptance row 8)"
  - test: "Opacity < 100 + Edge blur (open stroke layer)"
    expected: "live = committed"
    why_human: "Live open-stroke-layer rendering parity (SPEC acceptance row 9)"
  - test: "Undo / redo, old recorded strokes, re-render / replay"
    expected: "identical — the crest light is a display law, replay produces it bit-equal"
    why_human: "Live undo/redo and replay check (SPEC acceptance row 10)"
  - test: "Pen 1B / watercolor strokes on the same sheet"
    expected: "unchanged neutral emboss (no crest light)"
    why_human: "Live neutral-path regression check (SPEC acceptance row 11)"
---

# Quick 270101-kz9: Medium relief crest light — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` and implement it exactly. Medium relief crest light — ONE additive crest light in `packages/efx-watercolor/src/playground/shaders.ts` displaySource surface arm (`crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * RELIEF_CREST_GAIN`; applied as `min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0))` at the transmittance, surface permutations only); `RELIEF_CREST_GAIN` in `bristles.ts`; new probe scenario `relief-crest` + committed baseline; `compare.mjs relief-crest` PASS + neutral-identity PASS; package vitest (emboss, decalNormal budget, relief, shaders, toothGate) + app `tsc --noEmit` + app vitest run; skill docs updated. Never start the dev server, never run vitest watch, never push. Live UAT rows 1-11 remain PENDING — live UAT.
**Verified:** 2027-01-01T18:28:45Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | kz9-01: displaySource's surface arm declares `float crestLift = 0.0;` beside crestGlint (after nSurf), computes `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * glslFloat(RELIEF_CREST_GAIN)` inside the `uFlat < 0.5 && solidW > 0.0` study block directly after studyShadeC, and applies `if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));` at the transmittance right after `lit += vec3(crestGlint);` on the surface permutations only (embedded at the top of the existing fondComp surface template literal, `''` for neutral) | ✓ VERIFIED | `shaders.ts:3934` `float crestLift = 0.0;` directly after `vec3 nSurf = vec3(0.0, 0.0, 1.0);` (:3933) — inside the surface branch of `embossBlock` (`surface ? … : ` neutral arm starts :3998-3999); `:3997` compute inside `if (uFlat < 0.5 && solidW > 0.0){` (:3942) directly after `shade = neutralShade + solidW * (studyShadeC - neutralShade);` (:3996); apply at the first line of the existing `fondComp` surface template (:4137-4147, neutral fallback the same `: '';`) → `${fondComp}` sits at :4312 directly after `lit += vec3(crestGlint);` (:4311). No new `${...}` interpolation / no new surface fragment. Pins `solidMarker.test.ts:462-497` + `lightResponse.test.ts:171-184` green. |
| 2 | kz9-01: `export const RELIEF_CREST_GAIN` lives in bristles.ts beside the SOLID_* calibration constants (doc-commented; committed value is the probe-tuned one), is imported in shaders.ts and interpolated with glslFloat — no new sampler, no new uniform; the 16-unit display budget (displayFS 11 · displayLayerFS 15 · displaySurfaceFS 12 · displaySurfaceLayerFS 16) is unchanged | ✓ VERIFIED | `bristles.ts:359-379` JSDoc + `export const RELIEF_CREST_GAIN = 4.0;` right after `SOLID_GLOSS` (:358) and before `SOLID_NORMAL_STEEP` (:384); `shaders.ts:9` destructured import; `:3997` `glslFloat(RELIEF_CREST_GAIN)`; diff adds no uniform/sampler declaration (shaders.ts diff = 5 hunks, all crestLift/neutralGate/litLinearCrestGate); `decalNormal.test.ts` 12 tests green (16-unit budget pins). |
| 3 | kz9-01: the mode-4 neutral shortcut on the surface arm only reads `if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0){`; the neutral guard stays `if (shade == 1.0 && crestGlint == 0.0){`; neutral displayFS/displayLayerFS carry no crestLift token (byte-identical text); litLinear clause | ⚠ PASSED (override) | `shaders.ts:4153` `const neutralGate = surface ? ' && uPaperFond < 0.5 && crestLift == 0.0' : '';` → surface guard at :4373; neutral `neutralGate` = '' → `if (shade == 1.0 && crestGlint == 0.0){`; neutral variants carry no `crestLift` token (`lightResponse.test.ts:183` pin passes; `solidMarker.test.ts:235` forbidden-token list gains `'crestLift'`); neutral bytes proven by the re-run `neutral-identity` compare PASS. **Override: approved deviation 3 (review WR-01, commit c227ed172)** — the plan's literal "litLinear stays `shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit)`" clause is superseded: surface-only `litLinearCrestGate` (:4158) makes the surface arm read `shade == 1.0 && crestGlint == 0.0 && crestLift == 0.0 ? rgb : fromSRGB(lit)` (:4412); the neutral arm's litLinear is unchanged. |
| 4 | kz9-01: exact zero at the flat field and on the shadow side; scales through studyShadeC, solidAmp, solidW and the uFlat guard; bounded `min(lit, vec3(1.0))`; alpha law (tMin) untouched; mode 5 export NOT widened; no deposit/gather/relief-field/leveling/Replace/ridge/taper/burial change; no codec/AQTL/record/payload/fingerprint change; no new UI row; no new dependency | ✓ VERIFIED | Law `max(studyShadeC - 1.0, 0.0)` → 0 at studyShadeC ≤ 1 (`shaders.ts:3997`); committed baseline `flatNeutral` `exactBytesEqual true` / `maxAbsLumaDelta 0`, `embossZero` `ampMax 0` / `gMax 0` / `centerBandDigestsEqual true` / `centerBandMaxLift 0`; alpha block (`tMin`/`lit` :4305-4311) and the mode 5 line (:4315-4318, `clamp(crestGlint, 0.0, 1.0)`) unchanged in the diff; `git diff --stat 2c5ccfebf..HEAD` = 11 files, all `packages/efx-watercolor` (bristles.ts, shaders.ts, two test files, probe.ts, run.mjs, harness.test.ts, compare.mjs, baselines/relief-crest.json) + two skill docs — no app source (no new UI row), no `package.json` / lockfile (no new dependency), no codec/AQTL/payload/fingerprint file touched. |
| 5 | kz9-02: the probe scenario relief-crest exists (registered in probe.ts and run.mjs closed lists, usage string, usage doc and default sheet 512) and captures rows darkCrestContrast, lightControl, flatNeutral, embossZero, replayDigest, liveVsCommitted; baselines/relief-crest.json is copied verbatim from run.mjs and compare.mjs relief-crest passes | ⚠ PASSED (override) | `probe.ts:18082` scene block (`:18086` `engine.setLight({ azimuth: PROBE_LIGHT_AZIMUTH, elevation: PROBE_LIGHT_ELEVATION, intensity: 1 })`), `:12868` solidScene chain `|| scenario === 'relief-crest'`, `:13488` `let reliefCrestCapture`, `:19053` early return, `:19546`/`:19596` report const + spread, `:19700` closed list, `:19707` invalid message; `run.mjs:412` usage doc, `:445` usage string `|…|relief-crest]`, `:519` closed list, `:521` invalid message, `:649-650` default sheet 512; six rows captured in `reliefCrestCapture` (`probe.ts:18366-18388`); `baselines/relief-crest.json` committed (`e2f42f6ed`); re-run this pass: `compare.mjs relief-crest` → `RESULT: PASS — all 12 fields equal and the scenario invariants hold (relief-crest vs baseline)`. **Override: approved deviation 1** — thresholds are the recalibrated `{ crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }` (`probe.ts:18093`), not the plan's literal `{ crestLiftMin: 0.15 }`; the committed baseline echoes those bars (`thresholds` block in the JSON). (Also note approved deviation 4: `compare.mjs` gained `reliefCrestFailures` registered in `SCENARIO_INVARIANTS` at :2712 — the plan said compare.mjs untouched; the compare output now enforces the six row passes.) |
| 6 | kz9-02: RELIEF_CREST_GAIN is probe-tuned — stepped up from 2.0 (2.0 → 2.5 → 3.0 → 4.0) until darkCrestContrast reads at least +0.15 sRGB on the dark stroke while lightControl.clippedPainted stays 0 — and the tuned value + re-baselined relief-crest.json are committed together; test pins are value-agnostic via glsl(BRISTLES_NS.RELIEF_CREST_GAIN!) | ⚠ PASSED (override) | `bristles.ts:379` committed `RELIEF_CREST_GAIN = 4.0` (JSDoc :367-378 records the ladder 2.0 → 2.5 → 3.0 → 4.0 and the measured 0.0198 / 0.0241 / 0.0285 / 0.0371, maxLift 0.1862 / 0.2243 / 0.2633 / 0.3383); committed baseline `darkCrestContrast` pigment `#2a1a12`, `meanPositiveLift 0.0371`, `maxLift 0.3383`, `clippedPainted 0` (fringeClipped 4), `lightControl` pigment `#6f6558`, `clippedPainted 0`; gain + baseline committed together in `e6e6e6af0`; `solidMarker.test.ts:475` pin is value-agnostic via `glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)`. **Override: approved deviation 1** — the original +0.15 sRGB bar was unreachable on the locked ladder (would need gain ≈ 16, rejected as blowing the crests); the human accepted 4.0 and recalibrated the bars to `crestLiftMin 0.03` + `crestMaxLiftMin 0.3` (both cleared by the measured 0.0371 / 0.3383). |
| 7 | kz9-02: harness.test.ts pins the scenario registration (both closed lists, usage bracket, default sheet, capture let, report const/spread) and the baseline structure (gate/scenario relief-crest, brush bristle-solid, 512×512, verdict MEDIUM-ENGINE CAPTURED, pass, rows keys, thresholds echo, per-row evidence), and the sorted baselines list gains relief-crest.json while every existing baseline stays byte-identical | ✓ VERIFIED | `harness.test.ts:5318+` `describe('medium-engine probe — relief-crest scenario')`: registration pins `:5330-5358` (incl. `'relief-crest': reliefCrestFailures,` :5353 and `function reliefCrestFailures(data) {` :5354), baseline structure :5361-5385 (six rows keys, gate/scenario/brush/512×512/pass true/verdict/visible-alpha skip, thresholds echo :5379), per-row evidence :5387+; closed-list tails :3562-3563; usage-bracket pins :3941, :4143, :4184, :4415, :4718, :4849, :4979, :5220; sorted baselines list `'relief-crest.json'` :4659; harness run this pass 281 passed; existing baselines byte-identical (re-run compares PASS: neutral-identity, watercolor-50, color-stops). |
| 8 | kz9-03: gates green — package build + check, package vitest (emboss, decalNormal 16-unit budget, relief, shaders, toothGate, solidMarker, lightResponse, harness pins), app tsc --noEmit, app vitest run; probe runs + compare.mjs PASS for relief-crest, neutral-identity, watercolor-50 --size 1080 and color-stops; git status on baselines shows only relief-crest.json added — no new dependency, no dev server, nothing pushed | ✓ VERIFIED | Re-run this pass: `pnpm --dir packages/efx-watercolor run check` exit 0; `run build` ESM + DTS Build success; `exec vitest run` → 80 files / 2193 passed \| 8 skipped (`harness.test.ts` 281 passed); `pnpm --dir app exec tsc --noEmit` exit 0; `pnpm --dir app exec vitest run` → 4 failed \| 534 passed \| 2 skipped files (11 failed \| 11740 passed tests) — the 4 failing files are pre-existing failures outside this quick's touched files (no app source in the diff): `PhysicsPaintReferenceGhost.test.ts` (8, jsdom `getImageData`), `PhysicsPaintLoopClipRail.test.tsx.test.ts` (1), `PhysicsPaintWorkflowStrip.viewport.test.ts` (1, `233px` vs `225px`), `projectIoFailureDialog.test.ts` (1); probes re-run: `relief-crest` compare PASS, `neutral-identity` compare PASS, `watercolor-50` (`--scenario watercolor-50 --size 1080`) compare PASS, `color-stops` (`--scenario color-stops`) compare PASS; `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` empty (relief-crest.json added in commit `e6e6e6af0`, every other baseline unchanged); diff has no package.json/lockfile; `git branch -r --contains HEAD` empty and `origin/dev..HEAD` = the 6 quick commits (nothing pushed); no dev server started by this verification. |
| 9 | kz9-03: existing neutral pins stay green without edits (emboss.test.ts neutral displayFS pins, lightResponse neutral loops, scattering.test.ts); the neutral forbidden-token list gains only 'crestLift'; the surface pins are updated with the law (solidMarker guard literal, lightResponse surface guard literal) | ✓ VERIFIED | Diff touches only `solidMarker.test.ts` + `lightResponse.test.ts` among playground tests (emboss/decalNormal/relief/shaders/toothGate/scattering untouched); targeted 7-file run → 229 passed; forbidden-token list adds exactly one line `'crestLift',` (`solidMarker.test.ts:235`); surface guard literals updated (`solidMarker.test.ts:1420`, `lightResponse.test.ts:197`); surface litLinear pin updated (`lightResponse.test.ts:149`); fragment-name list gains `litLinearCrestGate` and the `: '';` count 10 → 11 (`solidMarker.test.ts:247/256`) — per approved deviation 3. |
| 10 | kz9-04: skill docs updated — efx-paint-emboss-light SKILL.md (crest light law beside the glint, neutralGate surface guard + crestLift, exact neutral / mode-4 note, Seams table, relief-crest gate) and efx-paint-solid-bristle references/surface-law.md (Study crest light paragraph, neutralGate sentence, probe gate line) | ✓ VERIFIED | `SKILL.md`: :79 neutralGate `&& crestLift == 0.0` surface-only; :99 crest light in the Emboss amplitude-scaled list (`RELIEF_CREST_GAIN`); :295-322 "Medium relief crest light (quick 270101-kz9)" paragraph (law, zero guarantees, neutral byte identity, mode-4 guard, litLinear gate WR-01, mode 5 not widened, no UI row, probe scene + recalibrated bars); Seams rows :351 and :354; verification gate :506-512 relief-crest. `surface-law.md`: :103-132 crest light paragraph (formula, `RELIEF_CREST_GAIN = 4.0`, zero guarantees, scale chain, bound, surface-only, mode-4 guard, litLinear gate, probe scene); :213 UAT round-1 `uPaperFond < 0.5 && crestLift == 0.0`; probe gate :300-303. |
| 11 | kz9-04: 270101-kz9-SUMMARY.md records what changed per requirement, the gate commands and outcomes verbatim, the tuned RELIEF_CREST_GAIN + light pigment hex + calibration steps, the design decisions, and the SPEC acceptance table rows 1-11 VERBATIM each marked PENDING — live UAT | ✓ VERIFIED | `270101-kz9-SUMMARY.md`: kz9-01..kz9-04 accomplishment sections; Gates verbatim (:206-268); calibration ladder + LIGHT_PIGMENT sweep table (:142-163); final capture table with the committed values (`darkCrestContrast` 0.0371 / 0.3383, `lightControl` `#6f6558` clippedPainted 0, flatNeutral exact bytes, embossZero amp 0, replay `939bf478`, liveVsCommitted `79eb58ba`); Design Decisions + Deviations (:270-345); code-review resolution WR-01/WR-02 (:347-355); SPEC acceptance table :367-379 — rows 1-11 match the spec lines 87-99 verbatim, each marked `PENDING — live UAT`. |

**Score:** 11/11 truths verified (3 passed via documented human-approved override; 0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/bristles.ts` | `RELIEF_CREST_GAIN` beside SOLID_* | ✓ VERIFIED | :359-379 JSDoc + `= 4.0` after `SOLID_GLOSS` (:358); imported by shaders.ts. |
| `packages/efx-watercolor/src/playground/shaders.ts` | crestLift declaration / compute / apply in the fondComp surface template / neutralGate crestLift term / litLinearCrestGate | ✓ VERIFIED | :3934, :3997, :4137-4147, :4153, :4158, :4312, :4373, :4412 (all surface-gated). |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | guard pin, neutral token `'crestLift'`, crest law pins | ✓ VERIFIED | :235, :247/:256, :462-497, :1420. |
| `packages/efx-watercolor/src/playground/lightResponse.test.ts` | surface guard literal, crest ordering pin, neutral absence | ✓ VERIFIED | :149, :171-184, :197. |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | relief-crest scene | ✓ VERIFIED | :12868, :13486-13488, :18082-18388, :19052-19053, :19546, :19596, :19700-19707. |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` | scenario closed list + usage + default sheet 512 | ✓ VERIFIED | :412, :445, :519, :521, :649-650. |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | relief-crest describe + registration pins | ✓ VERIFIED | :5318+, :3562-3563, usage pins, :4659. |
| `packages/efx-watercolor/probe/medium-engine/compare.mjs` | reliefCrestFailures registered in SCENARIO_INVARIANTS + alpha-law bristle clause (approved deviations 4 + the auto-fixed clause) | ✓ VERIFIED | :298-310 alpha-law clause; :2647-2695 `reliefCrestFailures`; :2712 `'relief-crest': reliefCrestFailures,`. |
| `packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json` | committed baseline, six rows pass | ✓ VERIFIED | Exists, committed `e2f42f6ed`; `pass: true`, verdict MEDIUM-ENGINE CAPTURED, thresholds echo, all six rows pass; compare PASS. |
| `.claude/skills/efx-paint-emboss-light/SKILL.md` | crest light law + gates | ✓ VERIFIED | :79, :99, :295-322, :351, :354, :506-512. |
| `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` | crest light paragraph + neutralGate sentence + probe gate | ✓ VERIFIED | :103-132, :213, :300-303. |
| `.planning/quick/…/270101-kz9-SUMMARY.md` | evidence + decisions + UAT rows PENDING | ✓ VERIFIED | Present (untracked, orchestrator commits); rows 1-11 verbatim PENDING — live UAT. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `bristles.ts` | `shaders.ts` | `RELIEF_CREST_GAIN` import → `glslFloat(RELIEF_CREST_GAIN)` in the study crestLift compute line | WIRED | `shaders.ts:9` import; `:3997` interpolation inside the study block. |
| `shaders.ts` | `solidMarker.test.ts` | surface-only crestLift lines + neutralGate crestLift term → guard literal + forbidden-token + contiguous pins (`glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)`) | WIRED | Pins :235, :462-497, :1420; solidMarker 59 tests pass. |
| `shaders.ts` | `lightResponse.test.ts` | mode-4 surface guard literal + crest apply order (glint < crest < mode 5 < mode 4) | WIRED | Pins :149, :171-184, :197; lightResponse 19 tests pass. |
| `probe.ts` | `shaders.ts` | relief-crest scene drives the real engine (probe bundles src via esbuild) → export transparent at intensity 1 vs 0 → lift report | WIRED | Scene `:18082-18388`; re-run capture pass true; `compare.mjs relief-crest` PASS. |
| `run.mjs` | `probe.ts` | scenario closed lists literal-identical + default sheet 512 | WIRED | `run.mjs:519` tail `&& scenarioRaw !== 'relief-crest'` = `probe.ts:19700` tail; harness closed-list pins :3562-3563 pass. |
| `harness.test.ts` | `baselines/relief-crest.json` | registration pins + baseline structure + thresholds echo + row evidence | WIRED | Harness 281 passed. |
| `baselines/relief-crest.json` | `compare.mjs` | mode 1 fresh capture vs committed baseline field-by-field + scenario invariant | WIRED | Re-run `compare.mjs relief-crest` PASS (all 12 fields equal + scenario invariants hold). |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `shaders.ts` surface arm — `crestLift` | `solidAmp` (marker G/R gain) × `max(studyShadeC - 1, 0)` × `RELIEF_CREST_GAIN` | `surfaceWeight` marker read (solidAmp/solidW) + study block normal/shade (`studyShadeC` :3995) | Yes — probe `darkCrestContrast` positiveTexels 6461, meanPositiveLift 0.0371, maxLift 0.3383 at intensity 1 vs 0; `embossZero` ampMax 0 → lift 0 | ✓ FLOWING |
| `shaders.ts` transmittance apply | `lit` (transmittance) | `fondComp` surface template interpolated at `${fondComp}` :4312 after `lit += vec3(crestGlint);` | Yes — `flatNeutral` exact byte equality lit vs gate; `lightControl` clippedPainted 0 / maxChannelLit 243 | ✓ FLOWING |
| `relief-crest` baseline | six rows (measured numbers) | probe scene drives the shipped engine via `setLight`, `applyStroke`, `exportCanvas` intensity 1/0, `solidMarkerAmpStats`, `screenPixels` | Yes — fresh re-run capture compares equal to the committed baseline (all 12 fields + scenario invariant) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Crest-law pins (declaration / compute / apply / order / neutral absence / guard literals) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/lightResponse.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/toothGate.test.ts` | 7 files, 229 passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 80 files passed, 2193 passed \| 8 skipped | ✓ PASS |
| Harness pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 1 file, 281 passed | ✓ PASS |
| Package typecheck + build | `pnpm --dir packages/efx-watercolor run check` / `run build` | exit 0 / ESM + DTS Build success | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App test suite | `pnpm --dir app exec vitest run` | 4 failed \| 534 passed \| 2 skipped files; 11 failed \| 11740 passed — all 4 failing files pre-existing outside the touched files (no app source in the diff) | ✓ PASS (pre-existing failures recorded) |
| Baselines directory status | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | empty (relief-crest.json committed, no other baseline changed) | ✓ PASS |
| Branch not pushed | `git branch -r --contains HEAD`; `git log origin/dev..HEAD --oneline` | empty; 6 quick commits ahead | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| `relief-crest` capture + compare | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-crest --scenario relief-crest` then `compare.mjs relief-crest` | capture exit 0 (512×512, brush bristle-solid, total probe 1839 ms); `RESULT: PASS — all 12 fields equal and the scenario invariants hold` | ✓ PASS |
| `neutral-identity` identity | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| `watercolor-50` identity | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| `color-stops` identity | `run.mjs --gate color-stops --scenario color-stops` then `compare.mjs color-stops` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |

Note: `--gate watercolor-50 --size 1080` without `--scenario watercolor-50` reads the `neutral` scenario by default and fails 6 fields — the documented plan-command omission also recorded in the 270101-fsi SUMMARY; with the scenario flag it reproduces the committed baseline exactly.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| kz9-01 | plan 01 Task 1 | crest light law in the surface arm + `RELIEF_CREST_GAIN` + mode-4 surface guard + neutral byte identity + pins | ✓ SATISFIED | Truths 1-4: `shaders.ts:3934/:3997/:4141/:4153/:4158/:4412`; `bristles.ts:379`; tests 229 passed; neutral-identity compare PASS. |
| kz9-02 | plan 01 Task 2 | relief-crest probe scene (six rows) + tuned gain + committed baseline + harness pins | ✓ SATISFIED | Truths 5-7: `probe.ts:18082-18388`; `run.mjs:519/:649`; `baselines/relief-crest.json`; compare relief-crest PASS; harness 281 passed; calibration accepted at 4.0 (override). |
| kz9-03 | plan 01 Tasks 1-3 | package + app gates green; probes compare PASS; baselines only relief-crest.json added; no new dependency | ✓ SATISFIED | Truths 8-9: build/check/vitest green; app tsc exit 0; app vitest 4 pre-existing failures outside the diff; 4 compare PASS; baselines status clean; no lockfile diff. |
| kz9-04 | plan 01 Task 3 | skill docs updated + SUMMARY with UAT rows 1-11 verbatim PENDING | ✓ SATISFIED | Truths 10-11: both skill docs carry the crest law + guard + gate; SUMMARY rows verbatim PENDING — live UAT. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers or `console.log`/`console.debug` in the lines added since `2c5ccfebf`; no `.skip`/`.only` added; no stub; no empty catch; no new dependency; no secrets | — | None |

### Advisory (New Scope, Unevidenced)

None — initial verification (no prior gap-closure contract).

### Human Verification Required

Live UAT (visual look, light-direction sweep, live/committed open-stroke parity) — the 11 SPEC acceptance rows. The SPEC states "Acceptance — live UAT (human)"; the SUMMARY records rows 1-11 verbatim each marked `PENDING — live UAT` (no done before live UAT).

1. **Dark-on-dark** — a dark pigment stroke (dark brown / near-black) with a Medium surface response → light-facing ridge crests read brighter (lit ridges); shadow sides stay deep; the relief reads where today it is flat (row 1)
2. **Same-colour second stroke over a dried stroke** → the new stroke's own relief shows lit crests — no colour contrast needed (row 2)
3. **Light / medium paint at the artist's usual settings** → unchanged look — no blown-out white crests, the shipped relief read stays (row 3)
4. **Emboss 0** → flat paint relief (crest light 0; paper tooth still at Paper emboss) (row 4)
5. **Light Intensity 0** → unlit — no crest light, no shade (row 5)
6. **Region pick (flat read)** → unshaded sheet (row 6)
7. **Shade lift row (Settings → Surface law) 0 → high** → 0 kills the crest light and the shade; raising it strengthens both (row 7)
8. **Azimuth / Elevation sweep (Render tab)** → the lit crest side follows the light direction (row 8)
9. **Opacity < 100 + Edge blur (open stroke layer)** → live = committed (row 9)
10. **Undo / redo, old recorded strokes, re-render / replay** → identical — the crest light is a display law, replay produces it bit-equal (row 10)
11. **Pen 1B / watercolor strokes on the same sheet** → unchanged neutral emboss (no crest light) (row 11)

### Gaps Summary

No programmatic gaps. All 11 must-have truths are satisfied (3 via human-approved overrides: the recalibrated calibration bars at gain 4.0 with the near-paper fringe exclusion, and the WR-01 surface litLinear crest gate). All artifacts exist, are substantive, wired, and data flows (probe capture reproduces the committed baseline; identity baselines unchanged); package build/check/vitest green (80 files / 2193 passed | 8 skipped), app `tsc --noEmit` exit 0, app vitest failures are pre-existing outside the touched files, all four probe compares PASS, baselines show only `relief-crest.json` added, nothing pushed. Status is `human_needed` solely because the SPEC acceptance rows 1-11 are live UAT and remain PENDING — live UAT is the authority.

---

_Verified: 2027-01-01T18:28:45Z_
_Verifier: Claude (gsd-verifier)_
