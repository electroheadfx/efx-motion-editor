---
phase: 261220-ibm
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/gl.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/lastTouch.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  - .planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md
autonomous: true
requirements:
  - ibm-01
  - ibm-02
  - ibm-03
  - ibm-04
estimate:
  tokens: 40000
  raw_tokens: 80000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Per-stroke Emboss: the surface marker target is RG16F (HALF_FLOAT_RG, NEAREST) — R = the per-dab union law weight w, G = the gain-weighted numerator a·w written at paint time from the stroke's own gain (bristleMarkerFS: `o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);`). The display reads `vec2 solidK = texture(uMarker, uv).xy` and computes the per-texel amplitude `solidAmp = solidK.y / max(solidM, 1e-5)`. Two committed strokes painted at Emboss rows 4 and 2 keep ampMean/gain ≈ 1 (0.02 and 0.01), and changing the selected Emboss row to 0.5 or 0 afterwards leaves every committed box digest byte-identical."
    - "Live = committed = re-render parity: the layer arm unions the open stroke's own gain — `float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);`, `float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - solidL);`, `float solidAmp = (solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL) / max(solidM, 1e-5);` — where `uSolidLiveGain` is bound in drawDisplay from `this.surfaceGain()`; merge pass 4 (`strokeLayerMarkerFS`) writes the same formula `w = 1.0 - (1.0 - m.x) * (1.0 - law); o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, 0.0, 0.0);` with `uMarkerGain` bound from the same `this.surfaceGain()`. The solid-emboss-pair probe pins `layerDirectMarkerDigest === layerMarkerDigest`, `layerCommittedBoxDigest === layerSwitchBoxDigest`, and records the live/committed screen digests + pair diff as evidence only."
    - "ONE Emboss application law and exact neutral: `uSolidGain` is deleted from shaders and Engine; the amplitude is applied once per texel through `solidAmp`, passed to `solidPaint(thickness, amp)` / `solidSurf(thickness, tooth, amp)` (8 solidSurf calls + center + gsum = 10 `, solidAmp)` sites per display variant) and multiplying the hueTint gate (`solidAmp > 0.0`), paperTint and glint. Gain 0 writes G = 0 → solidAmp 0 → flat study shade (shade stays neutralShade; the study block and tint delta vanish). A negative emboss clamps to 0 through `Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE`. No response applies Emboss twice; skill docs describe the per-stroke RG marker law."
    - "Signed emboss dig untouched: the `reliefDig` / `bristleReliefErode` path and its `SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN` dig sites (Engine lines 4484 and 4547) are unchanged — Cmd+drag still erodes relief with its own emboss timing and the MAX pass still clamps the negative dig at 0."
    - "16-texture-unit display budget intact: `uMarkerGain` and `uSolidLiveGain` are float uniforms (no new sampler); display sampler counts stay displayFS 11 / displayLayerFS 15 / displaySurfaceFS 12 / displaySurfaceLayerFS 16 (decalNormal.test.ts untouched); the displaySource `: '';` count stays 8; `bindTex(14,` / `bindTex(15,` stay each 1; `bristleCoverLayerFS` o2 stays byte-identical."
    - "New probe scene `solid-emboss-pair` runs headless, writes /tmp/medium-engine/solid-emboss-pair.json with verdict 'MEDIUM-ENGINE CAPTURED', and proves per-stroke amplitude, box-digest invariance across row switches, replay determinism and the layer arm parity; harness.test.ts / run.mjs / compare.mjs carry the scene registration pins; full gate matrix green; SUMMARY lists the pending live UAT rows naming live / committed / re-render surfaces."
  artifacts:
    - packages/efx-watercolor/src/playground/gl.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "bristleMarkerFS and strokeLayerMarkerFS declare `uniform float uMarkerGain;`; Engine binds `this.surfaceGain()` at the four sites (bristleInk stamp `m.u.uMarkerGain`, bristleLayerInk fallback `law.u.uMarkerGain`, merge pass 4 `k.u.uMarkerGain`, drawDisplay `p.u.uSolidLiveGain`); `private surfaceGain(): number { return Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE; }`"
    - from: packages/efx-watercolor/src/playground/gl.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "readHalf accepts channels 1 | 2 | 4 with the direct band16 for channels !== 4 and a per-channel copy loop; Engine captureWhole reads the marker with 2 (`marker: read(this.marker.read.views[0], 2),`) and uploadWhole uploads with `gl.RG`; the marker target allocates `[HALF_FLOAT_RG]`"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "surfaceWeight emits `vec2 solidK = texture(uMarker, uv).xy`, `solidM`, `solidAmp` and `solidW = solidM`; solidAmp feeds solidSurf/solidPaint in the study block, the hueTint gate, paperTint and the glint — ONE amplitude application per texel, mirroring the literal strokeLayerMarkerFS merge formula"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/run.mjs
      via: "the `solid-emboss-pair` scenario is literal-identical in the three closed chains: probe.ts readScenario (`raw !== 'solid-emboss-pair'`) + error message, run.mjs scenario chain (`scenarioRaw !== 'solid-emboss-pair'`) + message + usage, compare.mjs bristle predicate (`data.scenario === 'solid-emboss-pair'`); harness.test.ts pins the tails"
    - from: .claude/skills/efx-paint-solid-bristle/references/surface-law.md
      to: .claude/skills/efx-paint-emboss-light/SKILL.md
      via: "both skill docs drop the ONE-action 'Emboss row is the ONE amplitude control' / 'uSolidGain' wording and describe the per-stroke RG16F marker law (G lane gain at paint time, solidAmp in display, uSolidLiveGain / uMarkerGain float uniforms, budget 11/15/12/16 unchanged)"
---

<objective>
Make Emboss a PER-STROKE amplitude: every committed texel keeps the Emboss response it was painted with, independent of the currently selected Emboss row.

Purpose: Emboss is applied once, in the display, from a global uniform `uSolidGain` bound from the CURRENT selection's `params.emboss` (`gl.uniform1f(p.u.uSolidGain, Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE);` at Engine.ts line 6577). The surface marker target is a single-channel HALF_FLOAT_R texture whose lane is the law weight `w` (the per-dab union of the raw gather alpha). Consequences: every committed texel on the sheet takes the LIVE Emboss row; moving the Emboss slider re-lights every stroke already painted; two strokes painted at different rows cannot keep their own response.

Fix (per-stroke Emboss — the marker becomes RG16F: R = law weight w, G = gain-weighted numerator a·w, written at paint time with the stroke's own gain g = surfaceGain()):
- Marker writers: `bristleMarkerFS` (direct sheet stamp) writes `o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);`; merge pass 4 (`strokeLayerMarkerFS`) writes the RG union `w = 1.0 - (1.0 - m.x) * (1.0 - law)` and `G = m.y * (1.0 - law) + uMarkerGain * law` with `law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0)`. Both read the float uniform `uMarkerGain` bound from `this.surfaceGain()`.
- Display: `surfaceWeight` emits `vec2 solidK = texture(uMarker, uv).xy;`. Direct arm: `float solidM = solidK.x;` and `float solidAmp = solidK.y / max(solidM, 1e-5);`. Layer arm: `float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);`, `float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - solidL);`, `float solidAmp = (solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL) / max(solidM, 1e-5);` where `uSolidLiveGain` is bound in drawDisplay from `this.surfaceGain()`. `solidW = solidM`.
- Amplitude application (ONE per texel): `solidPaint(thickness, amp)` and `solidSurf(thickness, tooth, amp)` take the amp parameter; the study block appends `, solidAmp` to all 8 `solidSurf(...)` calls, `float center = solidPaint(..., solidAmp);` and the gsum `solidPaint(..., solidAmp)`; the hueTint gate becomes `solidAmp > 0.0`; paperTint and the glint multiply by `solidAmp` in place of `uSolidGain`. The `uSolidGain` uniform is DELETED.
- Engine: one `private surfaceGain(): number` helper; four binds (bristleInk stamp, bristleLayerInk fallback, merge pass 4, drawDisplay layer arm); marker allocated `[HALF_FLOAT_RG]`, pool entry 6 = `HALF_FLOAT_RG`, captureWhole reads 2 channels, uploadWhole uploads `gl.RG`; `gl.ts` `readHalf` accepts `channels: 1 | 2 | 4`.
- `bristles.ts` comments and the paint skill docs are rewritten to the per-stroke marker law; `MediumSettingsPanel.tsx` comment refreshed.

Output: `gl.ts` (2-channel readHalf); `shaders.ts` (uMarkerGain in bristleMarkerFS/strokeLayerMarkerFS; uSolidLiveGain in surfaceUniforms; RG lanes + solidAmp in surfaceWeight; amp-parameter surfaceHelpers; study block/hueTint/paperTint/glint on solidAmp; export docs); `Engine.ts` (surfaceGain, 4 binds, RG marker alloc/capture/upload, comment rewrites); `bristles.ts` (comments); updated package tests; the `solid-emboss-pair` probe scene + runner/compare/harness pins; skill docs; `MediumSettingsPanel.tsx` comment; SUMMARY with pending live UAT rows.

Guardrails honoured (verbatim from the task): ONE Emboss application law (+ skill docs updated); live = committed = re-render parity; signed emboss dig still uses its own emboss and negative clamps to 0; 16-texture-unit display budget pin (11/15/12/16) intact; gates incl. a new probe scene + live UAT rows naming live / committed / re-render surfaces.

Out of scope (noted residuals): `bristleCoverLayerFS` o2 (`o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);`) is NOT changed — the layerFilm attachment 2 G lane is never read (`slbCover` reads `.x`; consumers read only `.x`); the live layer gain comes from the float `uSolidLiveGain` / `uMarkerGain`, never from the film G lane. The `layerFilm` / `motionFilm` target literals (Engine 1380 / 1502, motionLayer.test.ts:256, solidMarker.test.ts:743, coverageLifecycle.test.ts:591) are not the history pool literal — untouched. The signed dig sites (Engine 4484, 4547), `reliefDig`, `bristleReliefErode`, `brushRelief`, `drawRelief` are untouched. `solidMarkerStats` in the probe keeps reading 1 channel (lane R still measures surface coverage). No new slider: the Emboss 0..5 row is the per-stroke amplitude. Decal relief (Phase 67: `depositDecalRelief`, decal normal/AO, mode 5) untouched.

Requirement map (frontmatter requirement IDs → guardrail acceptance items):
- ibm-01 → the per-stroke RG16F surface marker (R law weight, G gain-weighted numerator), per-texel `solidAmp`, `uMarkerGain` / `uSolidLiveGain`, `surfaceGain()`, 2-channel `readHalf` (Task 1).
- ibm-02 → ONE Emboss application law: `uSolidGain` deleted, `solidPaint`/`solidSurf` take the amp, study block + hueTint + paperTint + glint scale by `solidAmp`; skill docs rewritten (Tasks 1, 3).
- ibm-03 → live = committed = re-render parity + `solid-emboss-pair` probe scene + harness/runner/compare pins (Task 2).
- ibm-04 → guardrails: signed dig untouched, 16-unit budget, dist rebuild, full gate matrix, SUMMARY with pending live UAT rows (Tasks 1-3).

Planning note (single plan): the quick workflow mandates one plan with 1-3 focused tasks, so this plan is not split. The estimate is calibrated — raw projection 80000 × factor 0.5 = 40000 tokens (`estimate-calibration`: factor 0.5, sample_count 48 → confidence high), inside the smart-zone budget. Task 1 is the tracer slice (gl.ts + shaders.ts + Engine.ts + bristles.ts + test pins, RED first); Task 2 adds the `solid-emboss-pair` probe scene and its registrations; Task 3 rewrites the skill docs + app comment, rebuilds dist, runs the full gate matrix and writes the SUMMARY.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-paint-emboss-light/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-paint-solid-bristle/references/surface-law.md
@.claude/skills/efx-paint-solid-bristle/references/shared-engine.md
@.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
@.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Per-stroke Emboss end-to-end — RG16F surface marker (R law weight, G gain-weighted numerator), per-texel solidAmp, uSolidLiveGain and uMarkerGain binds</name>
  <files>packages/efx-watercolor/src/playground/gl.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/coverageLifecycle.test.ts, packages/efx-watercolor/src/playground/scattering.test.ts, packages/efx-watercolor/src/playground/lastTouch.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/gl.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/shaders.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/bristles.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/solidMarker.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md
  </read_first>
  <behavior>
    - RED first: edit the six test files BEFORE any source edit; run `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/relief.test.ts src/playground/coverageLifecycle.test.ts src/playground/scattering.test.ts src/playground/lastTouch.test.ts` and confirm the new pins fail on the old source.
    - solidMarker.test.ts: rewrite the header items about the marker (RG16F two-lane marker: R = union law weight, G = gain-weighted numerator; solidAmp = G / max(R, 1e-5); uSolidGain deleted); in the neutral-display token list (~line 205) replace `'uSolidGain'` with `'uSolidLiveGain'` and add `'uMarkerGain'`; replace the solidPaint literal (~254) with `'float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * uSolidReliefUnits; }'`; replace BOTH old solidSurf literals (~255 and ~366) with `'return amp * (h * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * toothVisibility(thickness));'`; replace the glint literal (~299) with `'col += solidW * solidAmp * uLightIntensity * specT * uSolidGloss * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);'`; replace the two paperTint literals (~302 and ~420) with `'paperCol *= 1.0 + (1.0 - uFlat) * solidW * solidAmp * ((0.976 + 0.035 * solidTooth(uv))'`; update the ~415 comment (solidAmp in place of gain); replace the negative paperTint pin (~423) with `expectNotContains(variant, 'paperCol *= 1.0 + solidW * solidAmp')`; add the token `'vec2 solidK = texture(uMarker, uv).xy;'` to the tokens list and add the per-variant pin `expect((variant.match(/, solidAmp\)/g) ?? []).length, 'ten solidAmp call sites').toBe(10)` (8 solidSurf taps + center + gsum). Weight union test (~457-468): surfaceFS pins `'float solidM = solidK.x;'` and `'float solidAmp = solidK.y / max(solidM, 1e-5);'`; surfaceLayerFS pins `'float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);'`, `'float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - solidL);'`, `'float solidAmp = (solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL) / max(solidM, 1e-5);'`; the negative pin becomes `expectNotContains(surfaceLayerFS(), 'float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - uSolidLive * uEdgeFade')`; retitle the describe to the amplitude law. Declarations (~505): `[...uniformNames(displayFS), 'uMarker', 'uSolidLiveGain', ...CALIBRATION_UNIFORMS].sort()`; the layer list (~513) becomes `'uMarker', 'uSolidLive', 'uSolidLiveGain', 'uLayerLaw', ...CALIBRATION_UNIFORMS`; neutral never-declares list (~546) becomes `['uMarker', 'uSolidLiveGain', 'uSolidLive', 'uLayerLaw']`. Marker lifecycle: retitle the alloc test (~569) to a two-channel HALF_FLOAT_RG NEAREST ping-pong pair and pin `'this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);'`; the pool-0 literal (~579) becomes `'{ formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R], documents: 2 }'`; capture pin (~603) becomes `'marker: read(this.marker.read.views[0], 2),'`; upload pin (~605) becomes `'for (const t of [this.marker.read, this.marker.write]) up(t.tex[0], gl.RG, whole.layers.marker);'`. Stamp body (~696): `'o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);'` and add `expectContains(markerFS(), 'uniform float uMarkerGain;')`; the stamp slice (~721-729) adds `expectContains(stamp, 'gl.uniform1f(m.u.uMarkerGain!, this.surfaceGain());')`; the fallback slice (~761-775) adds `expectContains(fallback, 'gl.uniform1f(law.u.uMarkerGain!, this.surfaceGain());')`; the merge slice (~777-791) adds `expectContains(merge, 'gl.uniform1f(k.u.uMarkerGain!, this.surfaceGain());')`. Merge shader test (~793-804): add pins `'uniform float uMarkerGain;'`, `'vec2 m = texture(uMarkerS, uv).xy;'`, `'float law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);'`, `'float w = 1.0 - (1.0 - m.x) * (1.0 - law);'` and replace the old `o0 = vec4(1.0 - (1.0 - texture(uMarkerS, uv).x)...` pin with `'o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, 0.0, 0.0);'`. drawDisplay test (~830-840): replace the old uSolidGain bind pin with `expectContains(draw, 'if (layerLive) gl.uniform1f(p.u.uSolidLiveGain, this.surfaceGain());')`; add `expectContains(ENGINE, 'private surfaceGain(): number {')`, `expect((ENGINE.match(/this\.surfaceGain\(\)/g) ?? []).length).toBe(4)` and `expectNotContains(ENGINE, 'uSolidGain')`; KEEP `'  SOLID_EMBOSS_REFERENCE,'`, the `bindTex(14,`/`bindTex(15,` each-1 pins, the `: '';` count-8 pin (~242) and the sampler budget pins (11/15/12/16 via decalNormal.test.ts) untouched.
    - solidTuning.test.ts: line ~428 → `source.includes('float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * ')`; line ~462 message string → `'bound from this.solidTuning beside the surface binds'`; line ~496 → `source.includes('float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * uSolidReliefUnits; }')`; line ~501 → `source.includes('return amp * (h * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * toothVisibility(thickness));')`; line ~515 → `source.includes('col += solidW * solidAmp * uLightIntensity * specT * uSolidGloss * 0.32 * covT')`.
    - relief.test.ts: the pool-0 formats array (~203-210) sixth entry `'HALF_FLOAT_R'` → `'HALF_FLOAT_RG'`; the `formats[formats.length - 2]` pin (~254) → `'HALF_FLOAT_RG'`; the surface solidSurf literal (~429) → `'return amp * (h * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * toothVisibility(thickness));'`.
    - coverageLifecycle.test.ts:321 pool literal → `'formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R]'` (6th entry HALF_FLOAT_RG).
    - scattering.test.ts:469 pool literal → `'{ formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R], documents: 2 }'`.
    - lastTouch.test.ts:158 pool literal → `'formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R]'`.
  </behavior>
  <action>
Implement the per-stroke Emboss tracer slice end-to-end across gl.ts, the GLSL marker/display laws and the Engine binds, RED first.

1. packages/efx-watercolor/src/playground/gl.ts — `readHalf` (lines ~194-238):
   - Widen the signature `channels: 1 | 4` → `channels: 1 | 2 | 4` and the doc "(1 or 4) per texel" → "(1, 2 or 4)".
   - `const band16 = direct && channels === 1 ? new Uint16Array(rw * rows * 4) : null;` → `const band16 = direct && channels !== 4 ? new Uint16Array(rw * rows * 4) : null;` (channels 1 and 2 both take the direct HALF_FLOAT band path).
   - Keep the `if (direct && channels === 4)` fast path and the non-direct `if (channels === 4)` branch byte-identical.
   - Replace the single-lane copy (`const base = y * rw; for (let i = 0, m = n * rw; i < m; i++) out[base + i] = src[i * 4];`) with the per-channel copy: `const base = y * rw * channels; for (let i = 0, m = n * rw; i < m; i++) { for (let c = 0; c < channels; c++) out[base + i * channels + c] = src[i * 4 + c]; }` (channels 1 reads the same lane R as before; channels 2 reads R and G).
   - `uploadHalf` doc (~280): "`format` is RGBA or RED to match it." → "`format` is RGBA, RG or RED to match it."

2. packages/efx-watercolor/src/playground/shaders.ts:
   - `bristleMarkerFS` (~2319-2341): add `uniform float uMarkerGain;` after `layout(location=0) out vec4 o0;`; change the write to `o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);`; rewrite the doc comment block (the marker is RG: R = the per-dab union law weight — the raw gather alpha, union blend ONE / ONE_MINUS_SRC_ALPHA — and G = the gain-weighted numerator `uMarkerGain * g.alpha` written with the stroke's own Emboss gain at paint time).
   - `strokeLayerMarkerFS` (~2920-2938): add `uniform float uMarkerGain;` after `uniform sampler2D uMarkerS, uLayerLaw;`; replace the body with `vec2 uv = gl_FragCoord.xy / uOutSize;` then `vec2 m = texture(uMarkerS, uv).xy;`, `float law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);`, `float w = 1.0 - (1.0 - m.x) * (1.0 - law);`, `o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, 0.0, 0.0);`; rewrite the doc comment (the merge unions BOTH lanes: R = `1 − (1 − m_S)·(1 − law)` on the sheet marker's R, G = the old numerator kept on the unmarked part plus the live stroke's own gain on the law part — the exact formula the layer display arm evaluates with uSolidLiveGain).
   - `surfaceUniforms` (~3342-3357): DELETE the line `uniform float uSolidGain;             // Emboss / 0.02: 0 = no response, 1 = the study reference`; inside the inner `${layer ? ... : ''}` template insert `uniform float uSolidLiveGain;         // the open stroke's own Emboss gain` between `uniform float uSolidLive;             // 1 while the open stroke is bristle-solid` and `uniform sampler2D uLayerLaw;          // layerFilm attachment 2: the raw gather alpha`. Keep the six calibration uniforms and their comments.
   - `surfaceWeight` (~3432-3451): emit `vec2 solidK = texture(uMarker, uv).xy;`; the layer-only line `float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);`; `float solidM = ${layer ? '1.0 - (1.0 - solidK.x) * (1.0 - solidL)' : 'solidK.x'};`; `float solidAmp = ${layer ? '(solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL)' : 'solidK.y'} / max(solidM, 1e-5);`; `float solidW = solidM;`. Keep the inner `${layer ? ... : ''}` template with NO extra semicolon inside the ternary (the displaySource `: '';` count-8 pin must hold). Rewrite the two comment blocks: R is the union law weight, G the gain-weighted numerator; solidAmp is the per-texel Emboss gain (G / R; layer arm unions the live stroke's own gain via uSolidLiveGain, the same formula the fourth merge pass writes); solidW 0 texels keep the shipped neutral output exactly; solidAmp 0 (Emboss 0 or a negative clamped gain) renders the marked texel flat.
   - `surfaceHelpers` (~3452-3482): `float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * uSolidReliefUnits; }` and `float solidSurf(float thickness, float tooth, float amp){` with `float h = thickness * uSolidFilmScale;` and `return amp * (h * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * toothVisibility(thickness));` (the exact literals pinned by the tests). Rewrite the comment block: drop the "uSolidGain is the ONE Emboss application / the live row scales the whole surface once" sentences and describe the per-stroke amp (the amplitude was written into the marker G lane at paint time; the display applies it once per texel through solidAmp).
   - Study block (~3539-3592): keep the guard `if (uFlat < 0.5 && solidW > 0.0){`; append `, solidAmp` to ALL 8 `solidSurf(...)` calls, e.g. `float hL1 = solidSurf(${reliefAt('uv - vec2(uTexel.x, 0.0)')}, solidTooth(uv - vec2(uTexel.x, 0.0)), solidAmp);` through `float hU2 = solidSurf(${reliefAt('uv + vec2(0.0, 2.0 * uTexel.y)')}, solidTooth(uv + vec2(0.0, 2.0 * uTexel.y)), solidAmp);`; `float center = solidPaint(${reliefAt('uv')}, solidAmp);`; `gsum += w * clamp((solidPaint(${reliefAt('uv + d * (rr * uTexel)')}, solidAmp) - center) / rr, 0.0, 1.0);` — total `, solidAmp)` occurrences per display variant = 10 (8 solidSurf + center + gsum). Rewrite the prose comment above the block (per-texel amplitude from the marker: gain 0 yields a flat study shade (1.0), not the shipped emboss of the deposited film; uFlat 1 skips the block).
   - hueTint (~3656): `if (uFlat < 0.5 && solidW > 0.0 && solidAmp > 0.0){` (was `uSolidGain > 0.0`); update the comment to say solidAmp.
   - paperTint (~3676): `paperCol *= 1.0 + (1.0 - uFlat) * solidW * solidAmp * ((0.976 + 0.035 * solidTooth(uv)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0);` and update the comment to solidAmp.
   - glint (~3692): `col += solidW * solidAmp * uLightIntensity * specT * uSolidGloss * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);` and update the comment to solidAmp.
   - Export docs (~3976-3992): displaySurfaceFS → "Declares uMarker (unit 14) only on top of displayFS's exact uniform set; the per-texel marker is RG (R law weight, G gain-weighted numerator) and every study-only term is marker- and amplitude-weighted."; displaySurfaceLayerFS → "Declares uMarker, uSolidLive, uSolidLiveGain and uLayerLaw (unit 15)."
   - Do NOT touch `bristleCoverLayerFS` o2 (`o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);`), any sampler declaration or the decalNormalDetail budget block.

3. packages/efx-watercolor/src/playground/Engine.ts:
   - Add `private surfaceGain(): number { return Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE; }` immediately before `private drawDisplay(` (line ~6460).
   - Bind `this.surfaceGain()` at four sites:
     (1) bristleInk stamp block (~5837): inside `if (isSurfaceBristleResponse(this.brush)) { const m = this.gatherProgram('bristleMarker'); m.bind(); this.bindGather(m, x, y, r, angle, pr, alongPx, endCap);` add `gl.uniform1f(m.u.uMarkerGain!, this.surfaceGain());` right after bindGather;
     (2) bristleLayerInk fallback (~6026): inside `const law = this.gatherProgram('bristleMarker'); law.bind(); this.bindGather(law, x, y, r, angle, pr, alongPx, endCap);` add `gl.uniform1f(law.u.uMarkerGain!, this.surfaceGain());` right after bindGather;
     (3) merge pass 4 (~1759-1769): after `gl.uniform1i(k.u.uLayerLaw!, g.bindTex(1, motion ? this.motionFilm!.tex[2]! : this.layerFilm!.tex[2]!));` and before `gl.uniform2f(k.u.uOutSize!, this.dw, this.dh);` add `gl.uniform1f(k.u.uMarkerGain!, this.surfaceGain());`;
     (4) drawDisplay: right after `if (layerLive) gl.uniform1f(p.u.uSolidLive, isSurfaceBristleResponse(this.brush) ? 1 : 0);` add `if (layerLive) gl.uniform1f(p.u.uSolidLiveGain, this.surfaceGain());`.
   - Delete the global bind (line 6577) `gl.uniform1f(p.u.uSolidGain, Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE);` and rewrite its comment block (~6568-6576) to the per-stroke law: the amplitude is the marker's G lane written at paint time; the selected Emboss row only drives the NEXT stroke; solid film still deposits at the fixed `SOLID_EMBOSS_REFERENCE`; a negative emboss clamps to 0 through surfaceGain; gain 0 renders a flat study shade.
   - Rewrite the comment at ~4544 (`// in the display (\`uSolidGain\`).`) to the per-stroke marker wording.
   - Marker storage: line 1256 `this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);` (comment ~1252-1255: RG16F two-lane marker — R law weight, G gain-weighted numerator); line 1311 pool literal 6th entry → `HALF_FLOAT_RG` (comment ~1304-1309: "Q2b's surface marker (RG16F) inserts SIXTH"); captureWhole line 1933 `const read = (fb: WebGLFramebuffer, ch: 1 | 2 | 4) => (r ? g.readHalf(fb, dw, dh, ch, r) : new Uint16Array(0));`; line 1950 `marker: read(this.marker.read.views[0], 2),`; uploadWhole line 1997 `up(t.tex[0], gl.RG, whole.layers.marker);` (keep the re-derive loop over `mk.length`).
   - Do NOT change the signed-dig sites (4484, 4547), `reliefDig`, `bristleReliefErode`, `drawRelief`, `bristleReliefPass`, the LayerId union, document comments and `SOLID_EMBOSS_REFERENCE` import.

4. packages/efx-watercolor/src/playground/bristles.ts: rewrite the three comments — ~283-287 (EMBOSS IS APPLIED ONCE, IN THE DISPLAY → per-stroke: the amplitude is written into the surface marker's G lane at paint time and applied once per texel in the display), ~313-318 (SOLID_RELIEF_UNITS "The Emboss row scales this amplitude ONCE, in the display." → per-stroke marker wording), ~339-344 (SOLID_EMBOSS_REFERENCE: the solid film deposits at this fixed reference; the paint-time Emboss gain rides the marker; no `uSolidGain` mention). `SOLID_EMBOSS_REFERENCE = 0.02` stays.

5. Update the six test files per `<behavior>`, then run RED → GREEN: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/relief.test.ts src/playground/coverageLifecycle.test.ts src/playground/scattering.test.ts src/playground/lastTouch.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts && pnpm --dir packages/efx-watercolor run check`. emboss.test.ts and decalNormal.test.ts stay untouched and must stay green (raw emboss block + sampler budget 11/15/12/16).

Acceptance: the marker is RG16F and both lanes are written at paint time with the stroke's own gain; the display computes the per-texel amplitude and applies it once; the live layer arm unions the live gain through uSolidLiveGain; `uSolidGain` is deleted; no new sampler; the signed dig is untouched.
  </action>
  <acceptance_criteria>
    - gl.ts: `readHalf` accepts `channels: 1 | 2 | 4`; the direct band16 covers channels 1 and 2; the per-channel copy reads R for channels 1 and R+G for channels 2; `uploadHalf` doc mentions RG.
    - shaders.ts: `bristleMarkerFS` writes `o0 = vec4(g.alpha, uMarkerGain * g.alpha, 0.0, g.alpha);` and declares `uniform float uMarkerGain;`; `strokeLayerMarkerFS` writes `o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, 0.0, 0.0);` with the `w`/`law` lines exact; `surfaceUniforms` has no uSolidGain and declares `uniform float uSolidLiveGain;` only in the layer arm; `surfaceWeight` emits `vec2 solidK = texture(uMarker, uv).xy;` with the exact `solidL`/`solidM`/`solidAmp` literals per arm; `solidPaint(float thickness, float amp)` and `solidSurf(float thickness, float tooth, float amp)` return the exact amp literals; each display variant has 10 `, solidAmp)` sites; hueTint gate is `solidAmp > 0.0`; paperTint and glint use solidAmp; `uSolidGain` is gone from shaders.ts; the displaySource `: '';` count stays 8.
    - Engine.ts: `private surfaceGain(): number {` exists; `this.surfaceGain()` appears 4 times (stamp, fallback, merge pass 4, drawDisplay); `this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);`; pool-0 literal 6th entry HALF_FLOAT_RG; `marker: read(this.marker.read.views[0], 2),`; `up(t.tex[0], gl.RG, whole.layers.marker);`; no `uSolidGain` in Engine.ts (the only survivor in the package is the new `expectNotContains(ENGINE, 'uSolidGain')` pin in solidMarker.test.ts); the signed dig sites (lines 4484, 4547) still read `SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`.
    - Source-pin baselines hold: `uSolidGain` in packages/efx-watercolor/src [HEAD=34 EXPECT==1]; `texture(uMarker, uv).x` in packages/efx-watercolor/src [HEAD=5 EXPECT==0]; `o0 = vec4(g.alpha, 0.0, 0.0, g.alpha)` in packages/efx-watercolor/src [HEAD=2 EXPECT==0]; `uMarkerGain` in shaders.ts [HEAD=0 EXPECT==4] and in Engine.ts [HEAD=0 EXPECT==3]; `uSolidLiveGain` in shaders.ts [HEAD=0 EXPECT==2] and in Engine.ts [HEAD=0 EXPECT==1]; `private surfaceGain(): number` in Engine.ts [HEAD=0 EXPECT==1]; `this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);` in packages/efx-watercolor/src [HEAD=0 EXPECT==2]; `FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R` in packages/efx-watercolor/src [HEAD=0 EXPECT==5]; `marker: read(this.marker.read.views[0], 2),` in packages/efx-watercolor/src [HEAD=0 EXPECT==2]; `gl.RG, whole.layers.marker` in packages/efx-watercolor/src [HEAD=0 EXPECT==2]; `channels: 1 | 4` in gl.ts [HEAD=1 EXPECT==0]; `channels === 1` in gl.ts [HEAD=1 EXPECT==0]; `SOLID_EMBOSS_REFERENCE` lines in Engine.ts [HEAD=5 EXPECT==4] (import, 4484, 4547, surfaceGain body). Unchanged: `bindTex(14,` / `bindTex(15,` each 1; display sampler counts 11/15/12/16; `o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);` pin; `, solidAmp)` per variant 10 (pinned in solidMarker.test.ts).
    - The six updated test files, emboss.test.ts and decalNormal.test.ts are green; `pnpm --dir packages/efx-watercolor run check` passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/relief.test.ts src/playground/coverageLifecycle.test.ts src/playground/scattering.test.ts src/playground/lastTouch.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <fails_when>A new sampler is declared in any display variant (16-unit budget) or the decalNormal sampler lists are edited; `bristleCoverLayerFS` o2 is changed; an extra ternary/semicolon breaks the `: '';` count-8 pin; a `uSolidGain` reference survives outside the new negative pin; the signed dig sites (4484, 4547) are touched; `surfaceGain` does not clamp negative emboss to 0; the layer arm drops `solidL` or the display formula diverges from strokeLayerMarkerFS; `resize`/target allocator lists lose the RG marker or `channels === 4` branches are reworked; the relief pool formats literal count drifts from 5.
  </fails_when>
  <done>The RG16F surface marker carries the per-stroke gain (G lane) beside the union law weight (R lane); the display computes solidAmp per texel and applies it once across the study block, hue tint, paper tint and glint; the live layer arm unions the live gain via uSolidLiveGain and merge pass 4 writes the same law; uSolidGain is deleted; the targeted package tests, emboss/decalNormal budget pins and the package typecheck pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Probe scene solid-emboss-pair — per-stroke amplitude readback, box-digest invariance across row switches, layer-arm parity + harness/runner/compare pins</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/probe.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/run.mjs
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/compare.mjs
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/harness.test.ts
  </read_first>
  <behavior>
    - RED first: update harness.test.ts BEFORE the probe/run/compare edits; `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` fails on the new pins.
    - harness.test.ts (~3556-3557): the two chain-tail pins become `"raw !== 'edge-blur' && raw !== 'solid-mixed' && raw !== 'solid-twin' && raw !== 'solid-parity' && raw !== 'solid-emboss-pair')"` and `"scenarioRaw !== 'edge-blur' && scenarioRaw !== 'solid-mixed' && scenarioRaw !== 'solid-twin' && scenarioRaw !== 'solid-parity' && scenarioRaw !== 'solid-emboss-pair')"`.
    - harness.test.ts (~3932): the usage pin becomes `'relief-blur|edge-blur|solid-mixed|solid-twin|solid-parity|solid-emboss-pair]'`. The shared-loop skip pin (~3937) `"if (scenario === 'solid-mixed' || scenario === 'solid-twin' || scenario === 'solid-parity') return"` STAYS VERBATIM (the new scene gets its own skip line after it). The loop at ~3941 becomes `['solid-mixed', 'solid-twin', 'solid-parity', 'solid-emboss-pair']` (the loop asserts PROBE `scenario === '<name>'` and COMPARE `data.scenario === '<name>'`).
    - harness.test.ts (~4079-4087): add `'...solidEmbossPairReport,'` to the spread list. Add pins: `expectContains(PROBE, "if (scenario === 'solid-emboss-pair') {")`, `expectContains(PROBE, "if (scenario === 'solid-emboss-pair') return")`, `expectContains(PROBE, 'const SOLID_EMBOSS_PAIR_ROWS')`, `expectContains(PROBE, 'function solidMarkerAmpStats(')`, `expectContains(PROBE, 'let solidEmbossPairCapture')`, `expectContains(RUN, "scenarioRaw !== 'solid-emboss-pair'")`, `expectContains(PROBE, "raw !== 'solid-emboss-pair'")`.
    - Do not touch the `--texture` gate pins (~1824/1828): the gate stays bristle-tip / solid-mixed / solid-parity only.
  </behavior>
  <action>
Add the `solid-emboss-pair` probe scene proving per-stroke Emboss end-to-end (readback, box-digest invariance, replay determinism, layer parity), and register it across probe.ts, run.mjs, compare.mjs and harness.test.ts.

1. packages/efx-watercolor/probe/medium-engine/probe.ts — widen the read helpers:
   - Line ~3823 and ~3892: `const read = (fb: WebGLFramebuffer, channels: 1 | 4) =>` → `channels: 1 | 2 | 4`.
   - Line ~7269-7273 (`LineEngineInternals.readHalf`): `channels: 1 | 4` → `channels: 1 | 2 | 4`.
   - `digestMarker` (~7591): `internals.g.readHalf(internals.marker.read.views[0]!, sheet, sheet, 1, rect)` → `..., 2, rect)` and rewrite its doc comment (HALF_FLOAT_RG two-lane marker — R law weight, G gain-weighted numerator).
   - Add `function solidMarkerAmpStats(engine: WatercolorEngine, sheet: number, rect?: { x0: number; y0: number; x1: number; y1: number }): { paintedTexels: number; ampCounted: number; ampMean: number; ampMin: number; ampMax: number; gMax: number }` directly after `solidMarkerStats` (~7621): read `internals.g.readHalf(internals.marker.read.views[0]!, sheet, sheet, 2, rect)`; loop `for (let i = 0; i < rows.length; i += 2)`; `const r = fromHalf(rows[i]!)`, `const g = fromHalf(rows[i + 1]!)`; count paintedTexels where r > 0; gPeak = max g; where r > 0.05 accumulate amp = g / r into count/sum/min/max; return `{ paintedTexels, ampCounted, ampMean: count > 0 ? round6(sum / count) : 0, ampMin: count > 0 ? round6(min) : 0, ampMax: count > 0 ? round6(max) : 0, gMax: round4(gPeak) }`.
   - Add the scene helpers after `solidStrokeRect` (~9886), before the readTipTexture comment (~9888): `const SOLID_EMBOSS_PAIR_PAD = 0.1;`; `const SOLID_EMBOSS_PAIR_ROWS = [{ y: 0.8, emboss: 4 }, { y: 0.5, emboss: 2 }, { y: 0.2, emboss: 0 }] as const;`; `function solidEmbossPairBox(y: number): BandBox { return { x0: 0.05, y0: y - SOLID_EMBOSS_PAIR_PAD, x1: 0.95, y1: y + SOLID_EMBOSS_PAIR_PAD }; }`; `function solidEmbossPairRect(sheet: number, y: number): { x0: number; y0: number; x1: number; y1: number }` (same LINE_X0/LINE_X1/pad lift as `solidStrokeRect` but with `y` in place of LINE_Y: x0 floor((LINE_X0 − PAD)·sheet) clamped ≥ 0, y0 floor((y − PAD)·sheet) clamped ≥ 0, x1 ceil((LINE_X1 + PAD)·sheet) clamped ≤ sheet, y1 ceil((y + PAD)·sheet) clamped ≤ sheet); `function solidEmbossPairScript(strokeSize: number): readonly ScriptEntry[] { return SOLID_EMBOSS_PAIR_ROWS.map((row) => ({ ...bristleTipScript('bristle-solid', strokeSize, row.emboss)[0]!, points: straightLine(row.y) })); }`.

2. probe.ts capture declaration (right after `solidParityCapture`'s declaration, ~11016) — `let solidEmbossPairCapture: { … } | null = null` with required fields: rowAEmboss, rowBEmboss, rowCEmboss (number); rowAPaint, rowBPaint, rowCPaint, rowAAmpAfterB, rowAAmpAfterC, replayPaintA, replayPaintB, replayPaintC, layerDirectAmp, layerAmp (the solidMarkerAmpStats object shape); rowABoxDigest, rowABoxAfterB, rowABoxAfterC, rowBBoxDigest, rowBBoxAfterC, rowCBoxDigest, switchBoxA, switchBoxB, switchBoxC, zeroBoxA, zeroBoxB, zeroBoxC, replayBoxA, replayBoxB, replayBoxC, layerDirectMarkerDigest, liveScreenDigest, committedScreenDigest, layerMarkerDigest, layerCommittedBoxDigest, layerSwitchBoxDigest (string); layerEmboss (number); screenPairDiffValue `{ differingBytes: number; maxAbsDelta: number; p95AbsDelta: number }`.

3. probe.ts scene block — insert AFTER the solid-parity block's closing brace (~11154) and BEFORE the `if (scenario === 'bristle-tip') {` block (~11157): `if (scenario === 'solid-emboss-pair') {` with locals `const rows = solidEmbossPairScript(strokeSize)`, `rectAt(i)` = `solidEmbossPairRect(sheet, SOLID_EMBOSS_PAIR_ROWS[i]!.y)`, `boxAt(i)` = `solidEmbossPairBox(SOLID_EMBOSS_PAIR_ROWS[i]!.y)`, `drain()` = the bounded settle drain (`let settleDrain = 0; while (adapter.isAwake() && settleDrain < 1200) { adapter.stepTick(0); settleDrain += 1 }`), `paintRow(i)` = `adapter.applyStroke(makeStroke(rows[i]!)); for (let tick = 0; tick <= SETTLE_TICKS; tick += 1) adapter.stepTick(tick); adapter.fix(); drain();`.
   - Phase 1 (three rows on one sheet): `pinStrokeStart(engine)`; `paintRow(0)` → `rowAEmboss = engine.params.emboss`, `rowAPaint = solidMarkerAmpStats(engine, sheet, rectAt(0))`, `rowABoxDigest = regionDigest(engine.exportCanvas('transparent'), boxAt(0), sheet)`; `paintRow(1)` → `rowBEmboss`, `rowBPaint`, `rowBBoxDigest` (boxAt(1)), `rowABoxAfterB` (boxAt(0)), `rowAAmpAfterB` (rectAt(0)); `paintRow(2)` → `rowCEmboss`, `rowCPaint`, `rowCBoxDigest` (boxAt(2)), `rowABoxAfterC` (boxAt(0)), `rowBBoxAfterC` (boxAt(1)), `rowAAmpAfterC` (rectAt(0)).
   - Row switch: `engine.setParams({ emboss: 0.5 })` → `switchBoxA/B/C` = `regionDigest(engine.exportCanvas('transparent'), boxAt(i), sheet)`; `engine.setParams({ emboss: 0 })` → `zeroBoxA/B/C` the same way.
   - Replay: `adapter.resetSheet(); pinStrokeStart(engine);` `paintRow(0)` → `replayPaintA` + `replayBoxA`; `paintRow(1)` → `replayPaintB` + `replayBoxB`; `paintRow(2)` → `replayPaintC` + `replayBoxC`.
   - Direct twin: `adapter.resetSheet(); pinStrokeStart(engine); paintRow(0);` → `layerDirectMarkerDigest = digestMarker(engine, sheet, rectAt(0))`, `layerDirectAmp = solidMarkerAmpStats(engine, sheet, rectAt(0))`.
   - Layer arm: `adapter.resetSheet(); pinStrokeStart(engine);` build `const rowABase = rows[0]!` and `const layerStroke = makeStroke({ ...rowABase, params: { ...(rowABase.params as Record<string, number>), edgeFade: 45 } })`; `adapter.renderPartialStrokes([{ stroke: layerStroke, pointCount: Number.MAX_SAFE_INTEGER }])`; `layerEmboss = engine.params.emboss`; `const livePixels = screenPixels(engine)`; `liveScreenDigest = digestScreenPixels(livePixels)`; `(engine as unknown as { processInput: (dt: number) => void }).processInput(1 / 60)`; `const committedPixels = screenPixels(engine)`; `committedScreenDigest = digestScreenPixels(committedPixels)`; `screenPairDiffValue = screenPairDiff(livePixels, committedPixels)`; `adapter.stepTick(0); for (let tick = 0; tick <= SETTLE_TICKS; tick += 1) adapter.stepTick(tick); adapter.fix(); drain();` → `layerMarkerDigest = digestMarker(engine, sheet, rectAt(0))`, `layerAmp = solidMarkerAmpStats(engine, sheet, rectAt(0))`, `layerCommittedBoxDigest = regionDigest(engine.exportCanvas('transparent'), boxAt(0), sheet)`; `engine.setParams({ emboss: 0 })` → `layerSwitchBoxDigest`.
   - Assign `solidEmbossPairCapture = { … }` with every field declared above.

4. probe.ts registration:
   - `solidScene` (~10494-10495): append ` || scenario === 'solid-emboss-pair'`.
   - Shared stroke loop (~11178): leave the existing `if (scenario === 'solid-mixed' || scenario === 'solid-twin' || scenario === 'solid-parity') return` byte-identical; add a new line right after it: `if (scenario === 'solid-emboss-pair') return`.
   - visibleAlpha chain (~11326): append `||` + newline + `      scenario === 'solid-emboss-pair'` before the `?`.
   - readScenario chain (~11798): append ` && raw !== 'solid-emboss-pair'` right before the closing `)`.
   - readScenario message (~11804): insert `"solid-emboss-pair", ` right after `"solid-parity", `.
   - Report (~11652-11653): add `const solidEmbossPairReport = scenario === 'solid-emboss-pair' && solidEmbossPairCapture !== null ? solidEmbossPairCapture : {}`; in writeResult spread `...solidEmbossPairReport,` right after `...solidParityReport,` (~11694).

5. packages/efx-watercolor/probe/medium-engine/run.mjs:
   - Usage line (~404): `…|solid-mixed|solid-twin|solid-parity]` → `…|solid-mixed|solid-twin|solid-parity|solid-emboss-pair]`.
   - Scenario chain (~478): append ` && scenarioRaw !== 'solid-emboss-pair'` before `) {`.
   - Message (~480): insert `"solid-emboss-pair", ` right after `"solid-parity", `.
   - Do not touch the `--texture` gate (~718-719) or the neutral-gate operand handling.

6. packages/efx-watercolor/probe/medium-engine/compare.mjs — bristle predicate (~294-299): append ` ||\n    data.scenario === 'solid-emboss-pair'` after `data.scenario === 'solid-parity'` and add a comment line (quick 261220-ibm adds the solid-emboss-pair scene — the same bristle gather, parity-style, so the clause set stays identical).

7. Update harness.test.ts per `<behavior>`, then run the scene: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair` (writes /tmp/medium-engine/solid-emboss-pair.json), assert the JSON with node -e (see verify), and run `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts`.

Acceptance: `solid-emboss-pair` runs headless; the JSON shows the per-stroke amplitude values (row A ≈ 0.02, row B ≈ 0.01, row C flat 0 with painted texels), box-digest invariance across row switches and replay, layer parity; harness green.
  </action>
  <acceptance_criteria>
    - probe.ts: `channels: 1 | 2 | 4` appears 3 times (3823, 3892, 7273); `channels: 1 | 4` [HEAD=3 EXPECT==0]; `readHalf(internals.marker.read.views[0]!, sheet, sheet, 2` [HEAD=0 EXPECT==2] (digestMarker + solidMarkerAmpStats); `scenario === 'solid-emboss-pair'` [HEAD=0 EXPECT==5] (solidScene, shared-loop skip, scene block, visibleAlpha, report); `if (scenario === 'solid-emboss-pair') return` [HEAD=0 EXPECT==1]; ` && raw !== 'solid-emboss-pair')` [HEAD=0 EXPECT==1]; `"solid-emboss-pair", ` [HEAD=0 EXPECT==1].
    - run.mjs: `solid-parity|solid-emboss-pair]` [HEAD=0 EXPECT==1]; ` && scenarioRaw !== 'solid-emboss-pair')` [HEAD=0 EXPECT==1]; `"solid-emboss-pair", ` [HEAD=0 EXPECT==1]; the `--texture` gate lines untouched.
    - compare.mjs: `data.scenario === 'solid-emboss-pair'` [HEAD=0 EXPECT==1].
    - harness.test.ts: `solid-parity|solid-emboss-pair]` [HEAD=0 EXPECT==1]; the updated chain-tail pins and spread pin green; the shared-loop skip pin and the `--texture` gate pins untouched.
    - `/tmp/medium-engine/solid-emboss-pair.json` exists with verdict 'MEDIUM-ENGINE CAPTURED' and the node -e assertions (see verify) pass: rowAEmboss ≈ 0.0004, rowBEmboss ≈ 0.0002, rowCEmboss === 0; rowA ampMean ≈ 0.02, rowB ≈ 0.01, ratio in (1.8, 2.2); row A/B ampMin/ampMax within ±15 % of the gain and gMax > 0; row C paintedTexels > 0, ampCounted > 0, ampMean/ampMin/ampMax/gMax === 0; digest chains A: rowABoxDigest === rowABoxAfterB === rowABoxAfterC === switchBoxA === zeroBoxA === replayBoxA; B: rowBBoxDigest === rowBBoxAfterC === switchBoxB === zeroBoxB === replayBoxB; C: rowCBoxDigest === switchBoxC === zeroBoxC === replayBoxC; amp JSON equality rowAPaint === rowAAmpAfterB === rowAAmpAfterC === replayPaintA, rowBPaint === replayPaintB, rowCPaint === replayPaintC; layerDirectMarkerDigest === layerMarkerDigest, layerDirectAmp.ampMean ≈ 0.02, layerAmp.ampMean ≈ 0.02, layerAmp.gMax > 0, layerEmboss ≈ 0.0004, layerCommittedBoxDigest === layerSwitchBoxDigest; liveScreenDigest/committedScreenDigest are strings and screenPairDiffValue.differingBytes is a number (EVIDENCE ONLY — never assert 0 or equality).
    - `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` passes.
  </acceptance_criteria>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair && node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("/tmp/medium-engine/solid-emboss-pair.json","utf8"));const fail=[];const ok=(c,m)=>{if(!c)fail.push(m)};const near=(a,b,t)=>!(Math.abs(a-b)>t);ok(j.verdict==="MEDIUM-ENGINE CAPTURED","verdict");ok(near(j.rowAEmboss,0.0004,1e-9),"rowAEmboss");ok(near(j.rowBEmboss,0.0002,1e-9),"rowBEmboss");ok(j.rowCEmboss===0,"rowCEmboss");ok(near(j.rowAPaint.ampMean,0.02,0.002),"rowA ampMean");ok(near(j.rowBPaint.ampMean,0.01,0.001),"rowB ampMean");const ratio=j.rowAPaint.ampMean/Math.max(j.rowBPaint.ampMean,1e-9);ok(ratio>1.8&&!(ratio>2.2),"ratio");ok(j.rowAPaint.ampMin>0&&j.rowAPaint.ampMax>0,"rowA amp bounds");ok(j.rowBPaint.ampMin>0&&j.rowBPaint.ampMax>0,"rowB amp bounds");ok(near(j.rowAPaint.ampMin,0.02,0.003)&&near(j.rowAPaint.ampMax,0.02,0.003),"rowA amp tol");ok(near(j.rowBPaint.ampMin,0.01,0.0015)&&near(j.rowBPaint.ampMax,0.01,0.0015),"rowB amp tol");ok(j.rowAPaint.gMax>0&&j.rowBPaint.gMax>0,"gMax AB");ok(j.rowCPaint.paintedTexels>0&&j.rowCPaint.ampCounted>0,"rowC painted");ok(j.rowCPaint.ampMean===0&&j.rowCPaint.ampMin===0&&j.rowCPaint.ampMax===0,"rowC amp zero");ok(j.rowCPaint.gMax===0,"rowC gMax");ok(j.rowABoxDigest===j.rowABoxAfterB&&j.rowABoxAfterB===j.rowABoxAfterC&&j.rowABoxAfterC===j.switchBoxA&&j.switchBoxA===j.zeroBoxA&&j.zeroBoxA===j.replayBoxA,"rowA box chain");ok(j.rowBBoxDigest===j.rowBBoxAfterC&&j.rowBBoxAfterC===j.switchBoxB&&j.switchBoxB===j.zeroBoxB&&j.zeroBoxB===j.replayBoxB,"rowB box chain");ok(j.rowCBoxDigest===j.switchBoxC&&j.switchBoxC===j.zeroBoxC&&j.zeroBoxC===j.replayBoxC,"rowC box chain");ok(JSON.stringify(j.rowAPaint)===JSON.stringify(j.rowAAmpAfterB)&&JSON.stringify(j.rowAAmpAfterB)===JSON.stringify(j.rowAAmpAfterC)&&JSON.stringify(j.rowAAmpAfterC)===JSON.stringify(j.replayPaintA),"rowA amp chain");ok(JSON.stringify(j.rowBPaint)===JSON.stringify(j.replayPaintB),"rowB replay");ok(JSON.stringify(j.rowCPaint)===JSON.stringify(j.replayPaintC),"rowC replay");ok(j.layerDirectMarkerDigest===j.layerMarkerDigest,"layer marker digest");ok(near(j.layerDirectAmp.ampMean,0.02,0.002),"layer direct amp");ok(near(j.layerAmp.ampMean,0.02,0.002),"layer committed amp");ok(j.layerAmp.gMax>0,"layer gMax");ok(near(j.layerEmboss,0.0004,1e-9),"layer emboss");ok(j.layerCommittedBoxDigest===j.layerSwitchBoxDigest,"layer box switch");ok(typeof j.liveScreenDigest==="string"&&typeof j.committedScreenDigest==="string","screen digests");ok(j.screenPairDiffValue&&typeof j.screenPairDiffValue.differingBytes==="number","screen diff");if(fail.length){console.error("FAIL",fail);process.exit(1)}console.log("solid-emboss-pair assertions OK")' && pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts</automated>
  </verify>
  <fails_when>The probe/run/compare scenario chains drift (a name accepted in one closed list but not the others); the shared-loop skip old pin is edited instead of adding a new skip line; the `--texture` gate is widened; a live/committed screen-pair equality is asserted as 0 (it is evidence only); the scene reads the marker with channels 1 or asserts raw box digests change across the row switch (they must not); harness.test.ts pins are relaxed instead of updated.
  </fails_when>
  <done>The `solid-emboss-pair` scene captures the per-stroke amplitude readback, the box-digest invariance across row switches (0.5 / 0), the replay determinism and the layer-arm parity; the runner/compare/harness register the scene literal-identically; the JSON assertions and harness pass.</done>
</task>

<task type="auto">
  <name>Task 3: Skill docs ONE-law rewrite + MediumSettingsPanel comment, dist rebuild, full gate matrix, SUMMARY with pending live UAT rows</name>
  <files>.claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-solid-bristle/references/surface-law.md, .claude/skills/efx-paint-solid-bristle/references/shared-engine.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, app/src/components/physic-paint/view/MediumSettingsPanel.tsx, .planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  </read_first>
  <action>
Update the paint skill docs and the one app comment to the per-stroke Emboss law, rebuild dist, run the full gate matrix and write the SUMMARY. Never start the dev server; vitest run only (never watch); never push; no new dependency.

1. Skill docs (markdown only — keep the keyword-rich standards, no incident-report prose):
   - .claude/skills/efx-paint-solid-bristle/references/surface-law.md (lines ~15-19): replace the paragraph "The **Emboss row is the ONE amplitude control**: 0 returns the shipped shade exactly, ascending rows scale the study delta; Bristle Solid's deposit uses the fixed reference (`SOLID_EMBOSS_REFERENCE`), every other surface response uses its own Emboss row, and no response applies Emboss twice." with the per-stroke marker RG law: the surface marker is RG16F — R = union law weight, G = gain-weighted numerator written at paint time (`bristleMarkerFS`, merge pass 4 `strokeLayerMarkerFS` via `uMarkerGain`); the display computes `solidAmp = solidK.y / max(solidM, 1e-5)` (layer arm unions the live gain via `uSolidLiveGain`); the amplitude is applied ONCE per texel across the study block, hue tint, paper tint and glint; gain 0 (Emboss 0 or a negative clamped gain) → flat study shade; solid film deposits at the fixed `SOLID_EMBOSS_REFERENCE`; no response applies Emboss twice.
   - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md: rewrite line ~23 ("the Emboss-driven surface display"), line ~33 ("its own Emboss row as the surface amplitude"), line ~35 ("pressure-free film + fixed `SOLID_EMBOSS_REFERENCE` relief") to the per-stroke marker law wording; update line ~28 ("drawDisplay solidPick, drawDisplay uSolidLive") to include the `uSolidLiveGain` bind WITHOUT changing the "exactly EIGHT sites" `isSurfaceBristleResponse` count (no new call site — the binds reuse `layerLive` and `surfaceGain()`).
   - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md line ~5: Engine.ts mentions (surfaceLaw, the marker target, the drawDisplay surface binds) → RG16F two-lane marker, `surfaceGain`, drawDisplay binds (`uMarker` / `uSolidLiveGain`).
   - .claude/skills/efx-paint-solid-bristle/SKILL.md line ~26 router row ("The surface law (displaySurfaceFS / displaySurfaceLayerFS, the per-pixel marker, the Emboss row)") → per-stroke marker wording.
   - .claude/skills/efx-paint-emboss-light/SKILL.md: line 3 description phrase "the acrylic Emboss 0..5 row as the ONE amplitude" → per-stroke amplitude wording (written into the RG16F surface marker G lane at paint time, applied once per texel in the display); add a per-stroke Emboss paragraph in the "Thickness = the emboss map" section (~lines 25-34): amplitude lives in the marker G lane at paint time, `uMarkerGain`/`uSolidLiveGain` are float uniforms, sampler counts 11/15/12/16 unchanged, signed emboss dig unchanged.
   - .claude/skills/efx-paint-decal-relief/SKILL.md has no `uSolidGain` mention — no edit.
   - No `uSolidGain` literal survives in `.claude/skills` (currently 0).

2. app/src/components/physic-paint/view/MediumSettingsPanel.tsx line ~21 comment `//  beside uSolidGain (D-2/D-6).` → rewrite to the per-stroke surface marker wording (comment only; no code change).

3. Rebuild and run the full gate matrix from the repo root:
   - `pnpm --dir packages/efx-watercolor run build`
   - `pnpm --dir packages/efx-watercolor exec vitest run`
   - `pnpm --dir app exec vitest run`
   - `pnpm --dir packages/efx-watercolor run check`
   - `pnpm --dir app exec tsc --noEmit`
   - `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity`
   - `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`

4. Write `.planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md` per the summary template: status, files changed, commands run and their results, the solid-emboss-pair probe outcome (the readback numbers, the box-digest invariance, the layer parity, the recorded screen digests/diff), the ONE-law note (per-stroke RG16F marker; `uSolidGain` deleted; the signed dig untouched; 16-unit budget intact), and the live UAT rows below marked user-side/pending (never claimed complete by automation):
   - Live: with an open Edge stroke (Edge blur > 0) painted at a row different from the sheet's previous strokes, the live stroke shows its own Emboss response and matches the committed look after release.
   - Committed: two Solid Bristle strokes painted at different Emboss rows (e.g. 4 and 2) keep their own response — selecting another Emboss row afterwards does not re-light committed strokes.
   - Re-render: Apply / Play / undo-redo / export re-renders each stroke with its committed amplitude (the re-rendered sheet equals the live sheet).
   - Emboss 0: a stroke painted at row 0 stays flat after the row changes; a stroke painted at row 2 stays lit when the selected row is 0.
   - Signed dig: Cmd+drag still erodes relief with its own emboss and clamps at 0; a negative emboss never lights a surface.
   - Budget: live Medium strokes and the surface display still boot on a 16-texture-unit GPU (sampler counts 11/15/12/16).
  </action>
  <acceptance_criteria>
    - The five skill docs describe the per-stroke RG16F marker law (no stale "ONE amplitude control", `uSolidGain`, or "the live row scales the whole surface once" claims); the shared-engine "exactly EIGHT sites" count is unchanged; no `uSolidGain` in `.claude/skills`.
    - MediumSettingsPanel.tsx comment no longer names `uSolidGain`; `uSolidGain` in app/src [HEAD=1 EXPECT==0]; `uSolidGain` in packages/efx-watercolor/src + app/src [HEAD=35 EXPECT==1] (the sole survivor is the `expectNotContains(ENGINE, 'uSolidGain')` pin in solidMarker.test.ts).
    - Dist rebuilt; both full vitest suites, both typechecks, the neutral-identity baseline gate (run + compare) pass; the solid-emboss-pair probe gate from Task 2 stays green.
    - The SUMMARY records every command and result, the probe outcome, and lists the live UAT rows as pending/user-side, naming live / committed / re-render surfaces.
    - No dev server started, no watch mode, no push, no new dependency.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir app exec tsc --noEmit && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity</automated>
  </verify>
  <fails_when>Any suite, typecheck or baseline gate fails; a skill doc still claims the Emboss row is the one global amplitude or names `uSolidGain`; the MediumSettingsPanel comment keeps `uSolidGain`; the shared-engine "exactly EIGHT sites" count is changed; the SUMMARY claims the live UAT rows complete by automation.
  </fails_when>
  <done>The skill docs and the app comment describe the per-stroke Emboss law; dist rebuilt; every gate green; the SUMMARY is written with the gate results, the probe outcome and the pending live UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| paint-time gain -> surface marker G lane | `this.surfaceGain()` (clamped 0..1 Emboss / `SOLID_EMBOSS_REFERENCE`) crosses into the RG16F marker through bristleMarkerFS / strokeLayerMarkerFS via `uMarkerGain`; the display reads it back as `solidAmp = G / max(R, 1e-5)` — a stale or divergent marker formula re-lights every committed stroke |
| live layer law -> display layer arm | `uSolidLiveGain` (float) and `slbCover(uLayerLaw, uv)` cross into the surfaceLayerFS `solidAmp` formula; merge pass 4 must write the identical union so live = committed |
| marker RG bytes -> undo / snapshot / resize | `captureWhole` reads 2 channels and `uploadWhole` uploads `gl.RG` (`readHalf` widened 1 | 2 | 4); a channel mismatch corrupts the restored sheet |
| display samplers -> GPU link budget | A new sampler in any display variant would exceed `MAX_TEXTURE_IMAGE_UNITS` (16) and kill the live stroke render |
| probe JSON -> gate assertions | The `solid-emboss-pair` capture reads the new RG lanes via the probe `readHalf`; assertions are ratio/tolerance based because the probe double-converts emboss |

## STRIDE Threat Register

Threat IDs are unique for this quick task (`T-261220-ibm-*`).

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|----------|-----------------|
| T-261220-ibm-01 | Tampering (wrong render output) | committed strokes still take the live Emboss row, or per-texel amplitude drifts from the stroke's gain (marker G/R algebra wrong) | high | mitigate | RG marker law pinned in shaders (bristleMarkerFS/strokeLayerMarkerFS/surfaceWeight literal pins); `solidAmp = G / max(R, 1e-5)`; the solid-emboss-pair probe asserts ampMean ≈ 0.02 / 0.01 / 0 and box-digest invariance across row switches (0.5 / 0) and replay |
| T-261220-ibm-02 | Tampering (live ≠ committed) | the open layer stroke shows one amplitude live and commits another (uSolidLiveGain vs merge pass 4 divergence) | high | mitigate | the layer `solidAmp` formula and strokeLayerMarkerFS write the SAME union; both bind `this.surfaceGain()`; probe pins layerDirectMarkerDigest === layerMarkerDigest and layerCommittedBoxDigest === layerSwitchBoxDigest |
| T-261220-ibm-03 | Tampering (neutral identity) | gain 0 or negative emboss still lights a surface, or a non-surface texel changes | high | mitigate | G = uMarkerGain · g.alpha is 0 at gain 0; solidAmp 0 gates hueTint (`solidAmp > 0.0`) and paperTint/glint multiply by solidAmp; the study block returns neutralShade at amp 0; `surfaceGain` clamps negatives with Math.max(0, …); neutral-identity probe gate in Task 3 |
| T-261220-ibm-04 | Tampering (signed dig regression) | the signed relief erosion path now uses the per-stroke gain or loses its negative clamp | medium | mitigate | the signed dig sites (Engine 4484, 4547) and `reliefDig`/`bristleReliefErode` are untouched; `SOLID_EMBOSS_REFERENCE` count in Engine pinned to 4; live UAT row for Cmd+drag |
| T-261220-ibm-05 | Denial of service (GPU link / texture units) | a new sampler pushes a display variant past 16 units and the live paint render dies | high | mitigate | no new sampler (`uMarkerGain`, `uSolidLiveGain` are float uniforms); decalNormal.test.ts budget pin 11/15/12/16 stays green; full package suite gate |
| T-261220-ibm-06 | Tampering (channel read / upload mismatch) | the RG marker is read with 1 channel or uploaded with gl.RED, corrupting undo/snapshot/resize | medium | mitigate | readHalf widened 1 | 2 | 4 with per-channel copy; captureWhole `read(..., 2)` and uploadWhole `gl.RG` pinned; solidMarker.test.ts lifecycle pins |
| T-261220-ibm-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency is introduced by this plan; a blocking human checkpoint is required before any [ASSUMED]/[SUS] package install (none present in this plan) |
</threat_model>

<verification>
Per-task automated gates are in each `<task>`; phase-level gates (from the repo root):

1. Targeted package pins after Task 1:
   `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/relief.test.ts src/playground/coverageLifecycle.test.ts src/playground/scattering.test.ts src/playground/lastTouch.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts`
   `pnpm --dir packages/efx-watercolor run check`
2. Probe gate after Task 2:
   `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate solid-emboss-pair --scenario solid-emboss-pair` + the node -e JSON assertions in the Task 2 `<verify>`
   `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts`
3. Full gate matrix after Task 3:
   `pnpm --dir packages/efx-watercolor run build`
   `pnpm --dir packages/efx-watercolor exec vitest run`
   `pnpm --dir app exec vitest run`
   `pnpm --dir packages/efx-watercolor run check`
   `pnpm --dir app exec tsc --noEmit`
   `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity`
   `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`
4. Live UAT (user-side, after execution) — naming the surfaces (live = open Edge layer stroke; committed = after stroke end / merge; re-render = Apply / Play / undo-redo / export):
   - Live: an open Edge stroke (Edge blur > 0) painted at a row different from previous strokes shows its own Emboss response live and matches the committed look after release.
   - Committed: two Solid Bristle strokes painted at rows 4 and 2 keep their own response — selecting another Emboss row afterwards does not re-light committed strokes.
   - Re-render: a re-render keeps each stroke's committed amplitude (the re-rendered sheet equals the live sheet).
   - Emboss 0: a stroke painted at row 0 stays flat after the row changes; a stroke painted at row 2 stays lit when the selected row is 0.
   - Signed dig: Cmd+drag still erodes relief with its own emboss and clamps at 0; a negative emboss never lights a surface.
   - Budget: live Medium strokes and the surface display still boot on a 16-texture-unit GPU (sampler counts 11/15/12/16).

Count-pin baselines at HEAD (source counts, must hold after the plan):

| Pin | Baseline |
|-----|----------|
| `uSolidGain` in packages/efx-watercolor/src + app/src | [HEAD=35 EXPECT==1] |
| `uSolidGain` in packages/efx-watercolor/src | [HEAD=34 EXPECT==1] |
| `uSolidGain` in app/src | [HEAD=1 EXPECT==0] |
| `texture(uMarker, uv).x` in packages/efx-watercolor/src | [HEAD=5 EXPECT==0] |
| `o0 = vec4(g.alpha, 0.0, 0.0, g.alpha)` in packages/efx-watercolor/src | [HEAD=2 EXPECT==0] |
| `uMarkerGain` in shaders.ts | [HEAD=0 EXPECT==4] |
| `uMarkerGain` in Engine.ts | [HEAD=0 EXPECT==3] |
| `uSolidLiveGain` in shaders.ts | [HEAD=0 EXPECT==2] |
| `uSolidLiveGain` in Engine.ts | [HEAD=0 EXPECT==1] |
| `this.surfaceGain()` in Engine.ts | [HEAD=0 EXPECT==4] |
| `private surfaceGain(): number` in Engine.ts | [HEAD=0 EXPECT==1] |
| `this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);` in packages/efx-watercolor/src | [HEAD=0 EXPECT==2] |
| `FLOAT_R, HALF_FLOAT_RG, HALF_FLOAT_R` in packages/efx-watercolor/src | [HEAD=0 EXPECT==5] |
| `marker: read(this.marker.read.views[0], 2),` in packages/efx-watercolor/src | [HEAD=0 EXPECT==2] |
| `gl.RG, whole.layers.marker` in packages/efx-watercolor/src | [HEAD=0 EXPECT==2] |
| `channels: 1 \| 4` in gl.ts | [HEAD=1 EXPECT==0] |
| `channels: 1 \| 4` in probe/medium-engine/probe.ts | [HEAD=3 EXPECT==0] |
| `channels: 1 \| 2 \| 4` in gl.ts | [HEAD=0 EXPECT==1] |
| `channels: 1 \| 2 \| 4` in probe/medium-engine/probe.ts | [HEAD=0 EXPECT==3] |
| `channels === 1` in gl.ts | [HEAD=1 EXPECT==0] |
| `SOLID_EMBOSS_REFERENCE` lines in Engine.ts | [HEAD=5 EXPECT==4] |
| `scenario === 'solid-emboss-pair'` in probe.ts | [HEAD=0 EXPECT==5] |
| `if (scenario === 'solid-emboss-pair') return` in probe.ts | [HEAD=0 EXPECT==1] |
| ` && raw !== 'solid-emboss-pair')` in probe.ts | [HEAD=0 EXPECT==1] |
| ` && scenarioRaw !== 'solid-emboss-pair')` in run.mjs | [HEAD=0 EXPECT==1] |
| `solid-parity\|solid-emboss-pair]` in run.mjs | [HEAD=0 EXPECT==1] |
| `solid-parity\|solid-emboss-pair]` in harness.test.ts | [HEAD=0 EXPECT==1] |
| `"solid-emboss-pair", ` in probe.ts | [HEAD=0 EXPECT==1] |
| `"solid-emboss-pair", ` in run.mjs | [HEAD=0 EXPECT==1] |
| `data.scenario === 'solid-emboss-pair'` in compare.mjs | [HEAD=0 EXPECT==1] |
| `: '';` in the displaySource generator slice (solidMarker.test.ts pin) | [HEAD=8 EXPECT==8] |
| `bindTex(14,` / `bindTex(15,` in Engine.ts | [HEAD=1/1 EXPECT==1/1] |
| display sampler counts: displayFS 11 / displayLayerFS 15 / displaySurfaceFS 12 / displaySurfaceLayerFS 16 (decalNormal.test.ts, untouched) | [HEAD=11/15/12/16 EXPECT==11/15/12/16] |
| `o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);` (bristleCoverLayerFS, untouched) | [HEAD=1 EXPECT==1] |
| `, solidAmp)` per display variant (pinned in solidMarker.test.ts, not grep) | [HEAD=0 EXPECT==10] |

(The 1 surviving `uSolidGain` is the `expectNotContains(ENGINE, 'uSolidGain')` pin in solidMarker.test.ts; `motionLayer.test.ts` and the layerFilm/motionFilm target lines (Engine 1380 / 1502, solidMarker.test.ts:743, coverageLifecycle.test.ts:591) are untouched and excluded from the pool-literal pins. `channels: 1 | 4` occurrences in probe/port-comparison/probe.ts and probe/pickup-collapse/probe.ts are untouched — the pin is scoped to probe/medium-engine/probe.ts.)
</verification>

<success_criteria>
- All `must_haves.truths` hold, backed by the updated source pins, the numeric mirrors, the `solid-emboss-pair` probe assertions, the full gate matrix and the neutral-identity baseline gate.
- Emboss is per-stroke: the surface marker is RG16F (R = union law weight, G = gain-weighted numerator written at paint time with `this.surfaceGain()`); the display computes `solidAmp = G / max(R, 1e-5)`; committed strokes keep their own response across Emboss row switches; live = committed = re-render parity (layer arm `uSolidLiveGain`, merge pass 4 `uMarkerGain`).
- ONE Emboss application law: `uSolidGain` deleted; `solidPaint`/`solidSurf` take the amp; study block (10 `, solidAmp)` sites), hueTint, paperTint and glint scale by solidAmp; gain 0 / negative → flat study shade; no double application; skill docs updated.
- Guardrails: signed emboss dig untouched (Engine 4484, 4547; negative clamp at 0); no new sampler (16-unit budget 11/15/12/16); `: '';` count 8; `gl.RG` marker capture/upload; replay determinism; the `solid-emboss-pair` probe and the full gate matrix green.
- Both full suites, both typechecks, the dist rebuild, the neutral-identity gate and the solid-emboss-pair gate pass; the SUMMARY lists the live UAT rows as pending with the surfaces named live / committed / re-render.
</success_criteria>

<output>
Create `.planning/quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/261220-ibm-SUMMARY.md` when done
</output>
