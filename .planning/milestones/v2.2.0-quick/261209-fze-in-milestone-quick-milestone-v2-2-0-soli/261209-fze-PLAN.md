---
phase: 261209-fze
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/motionLayer.test.ts
  - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
  - .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md
autonomous: false
requirements: [261209-fze]
estimate:
  tokens: 45000              # calibrated: raw 90000 x factor 0.5 (48 samples) — inside the 100000 smart-zone budget
  raw_tokens: 90000
  tasks: 3
  confidence: high           # derived from the 48-sample calibration history, never self-rated
must_haves:
  truths:
    - "Every Medium bristle response — BRISTLE_RESPONSE_IDS: bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, pen — paints through the ONE surface gather: gatherProgram selects the surface permutations by isBristleResponse(this.brush), so the study/study-family sampler, the paper-tooth height, the per-texel surface marker and the Emboss-driven surface apply to every bristle stroke."
    - "Each brush keeps its OWN identity from its preset: physics, tip, feather/fiber rows and its own Emboss row (the surface amplitude). The pressure-free film and the fixed SOLID_EMBOSS_REFERENCE relief arm stay bristle-solid-only (solidFilm untouched) and no gather law is forked."
    - "The per-texel marker is stamped by every bristle deposit (bristleInk) and unioned by every bristle layer merge (mergeStrokeLayer pass 4); drawDisplay picks the surface display per draw by markerContent or a live bristle layer and binds uSolidLive for it; motionLayerActive opens the motion layer for every bristle response."
    - "The three tip rows reach every bristle response: Tip blur and Sampling act on every TEXTURED tip through the shared sampler (the study arm still keyed by isStudyTipTexture), Motion blur opens the directional layer for every bristle response; on untextured presets (Gouache Round, Acrylic brush, Pen 1B) Tip blur/Sampling are inert by identity — no mask is bound — documented, not a defect."
    - "Bristle Solid is byte-identical: every changed predicate is still true for it and uTipStudyRibbon still resolves 1 through its study texture; the three study crops at the tip rows 0 plus the solid landing capture sha-match pre/post; shaders.ts is untouched, so no shader permutation byte moves."
    - "The other seven presets change BY DESIGN and are demonstrably live: each pre/post pigment capture differs and is shown with its own default tip at ONE fixed harness bag on the acceptance contact sheet (the sheet judges routing liveness, tip/physics fidelity and the identity controls; per-preset landing-bag lighting/fiber character is the Studio UAT's judgment); no non-bristle brush changes (the neutral Watercolor capture's four digests are identical pre/post)."
    - "The surface/marker cost added to every bristle stroke is measured and reported (bakeMs/renderMs per preset pre/post from the real-engine harness); the blocking artist checkpoint reviews the sheet and the cost BEFORE Studio UAT; Studio UAT stays PENDING (human_needed) in the SUMMARY with the post-UAT skill-record follow-up."
  artifacts:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
    - .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "gatherProgram, bristleInk, mergeStrokeLayer pass 4, drawDisplay and motionLayerActive route on isBristleResponse(this.brush) — the closed eight-id set"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "BRISTLE_GATHER_SURFACE (already shipped, byte-untouched) becomes the deposit/merge gather for every bristle response; displaySurfaceFS/displaySurfaceLayerFS shade every marker-bearing sheet"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "bristleInk stamps the marker and mergeStrokeLayer unions it; drawDisplay's solidPick reads markerContent/layerLive, so deposit and display agree per texel"
    - from: packages/efx-watercolor/probe/medium-engine/run.mjs
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the per-preset pre/post bristle-tip captures and their bakeMs/renderMs are the acceptance evidence for the routing and its cost"
    - from: packages/efx-watercolor/src/playground/solidMarker.test.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the rewritten and new pins assert the isBristleResponse predicate at the gather selection, the direct stamp, the merge union, the display pick and uSolidLive"
---

<objective>
Route EVERY bristle-brush response of the Medium tool through the ONE Solid Bristle engine — the surface gather (study-family sampler, paper-tooth height, per-texel surface marker, Emboss-driven surface), the three live tip rows (Tip blur / Sampling / Motion blur) and the study crops — instead of the current `brush.id === 'bristle-solid'` brush-strict gates. The gather variants, sampler and tuning rows become shared machinery; per-brush identity stays in BRUSH_PRESETS (physics, tip, feather/fiber bags, Emboss amplitude). Bristle Solid must remain byte-identical; the other seven presets change BY DESIGN; the three study crops' law is untouched.

The seven strict gates at HEAD 4f9373ab8, all in `packages/efx-watercolor/src/playground/Engine.ts`:
1. `motionLayerActive()` (line 1232) — `this.brush.id === 'bristle-solid' && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0`.
2. `mergeStrokeLayer` pass 4 (line 1630, used at 1648 and 1654) — `const solidStroke = this.brush.id === 'bristle-solid';`.
3. `solidFilm` (line 3834) — KEEP: the pressure-free film and the fixed SOLID_EMBOSS_REFERENCE relief arm are the Solid Bristle identity law (pinned by solidMotif.test.ts:105/110/118; do NOT touch).
4. `gatherProgram` surface selection (line 4684) — `if (this.brush.id === 'bristle-solid') {`.
5. `bindGather` study ribbon (line 4859) — `... this.brush.id === 'bristle-solid' && isStudyTipTexture(this.brush.textureId) ? 1 : 0`.
6. `bristleInk` marker stamp (line 4995) — `if (this.brush.id === 'bristle-solid') {`.
7. `drawDisplay` (lines 5624 / 5736) — `solidPick` and `uSolidLive`.

No shader edit exists in this quick: the surface permutation `BRISTLE_GATHER_SURFACE` already carries BOTH tip branches (the `uTipStudyRibbon` study arm AND the shared non-study cumulative-arc branch with the uTipBlur mip bias + uTipSample S1 taps) and the paper-tooth `SOLID_HEIGHT`; the surface display (`displaySurfaceFS` / `displaySurfaceLayerFS`) already shades by `uMarker`/`uSolidGain`. Routing is pure Engine wiring.

Scope resolution (spec vs code — documented, not silently dropped). The task's preset list names `spatter` and omits `pen`; the code's closed bristle set is `BRISTLE_RESPONSE_IDS` (brushes.ts:343-352) = bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, pen. `spatter` is `group: 'watercolor'` (brushes.ts:532) and paints through the Watercolor wash deposit, never the bristle carrier (`isBristleResponse` gates the carrier entry at Engine.ts:3625/3682/3829) — forcing it through the bristle gather would fork the gather law the task forbids. The plan therefore scopes to `isBristleResponse()`: all eight Medium bristle responses including Pen 1B, excluding spatter. If the artist wants Spatter re-grouped as a Medium response, that is a separate preset decision, never a side effect of this quick.

Identity reasoning (Bristle Solid byte-for-byte). For `bristle-solid` every replaced predicate evaluates exactly as before: `isBristleResponse` is true, `isStudyTipTexture(brush.textureId)` is true (its preset carries `SOLID_TIP_TEXTURE_ID`), `solidFilm` is untouched, and every shared gather/display branch was already the one solid ran. The marker stamp, merge union, display pick and motion gate are logically identical for it. The three study crops and the solid landing scene must sha-match pre/post.

Source audit:
- GOAL (quick 261209-fze): share the Medium engine across every bristle response; per-brush identity from presets; no forked gather law — COVERED by Task 1 and its pins.
- REQ (261209-fze): strict gates routed via isBristleResponse; solidFilm kept; pins rewritten RED-first only where the routing makes them unreachable; study crops' law untouched; measured surface/marker cost; per-preset before/after sheets BEFORE live UAT; no new UI; vitest run only — COVERED by Tasks 1-3.
- RESEARCH: none (no RESEARCH.md); ground truth verified at HEAD 4f9373ab8 in Engine.ts (1232, 1357, 1630-1648, 3834-3881, 4684-4703, 4859, 4995-5005, 5624-5739), brushes.ts (343-352, 532, presets 573-800), shaders.ts (1197-1355, 1487-1528, 1945, 3802-3821), and the three pin files. No open items.
- CONTEXT: the orchestrator's guardrails (other seven change by design; pins only where unreachable; study crops untouched; measured cost; sheets before UAT; no new UI; vitest run only; rebuild package dist; no push) — every item maps to a task or a verify gate.

Output: the shared routing with RED-first pins, the per-preset before/after contact sheet + cost table accepted at a blocking checkpoint, determinism + full suite/check/build, and a SUMMARY with the measured cost and the Studio UAT marked PENDING (human_needed).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/brushes.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/motionLayer.test.ts
@packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
@packages/efx-watercolor/src/playground/solidMotif.test.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs

Load Skill("efx-studio-paint") before touching the engine: the One Law (a dab REPLACES pigment), the surface law (marker = the per-texel surface weight; Emboss as the ONE amplitude; `DEFAULT_LIGHT`), the tip sampler rows (Blur = mip pre-filter, Sampling = the S1 along-arc union, Motion = the 261208-ize directional layer blur) and the stroke-layer machinery are this quick's subject. Load Skill("spike-findings-efx-motion-editor") before running the harness (references/measurement-harness.md: the real engine in headless Chrome, never the dev server, never a CPU re-implementation; byte-identical neutrality control before believing any delta).

What already exists and must NOT be rebuilt:
- The surface gather: `BRISTLE_GATHER_SURFACE = bristleGatherSource(true, true)` (shaders.ts:1958) — the EXTENDED gather with ONLY the tooth operand swapped for `paper.g` (SOLID_HEIGHT, 1197/1227) and tipMask replaced by STUDY_TIP_MASK (1249-1355). STUDY_TIP_MASK's non-study branch is the shared cumulative-arc sampler carrying uTipBlur (mip bias) and the uTipSample S1 taps; the study branch is gated by `uTipStudyRibbon > 0.5`.
- The consumer permutations: `bristleDepositSurfaceFS` ... `bristleMarkerSurfaceFS` (shaders.ts:3802-3821), one `.replace` each on the extended consumer strings.
- The surface display: `displaySurfaceFS` / `displaySurfaceLayerFS` (displaySource(false,true) / (true,true)) — uMarker (unit 14), uSolidGain, the seven tuning uniforms; the layer arm adds uSolidLive and uLayerLaw (unit 15).
- The marker sheet state: allocated unconditionally as the doc pair (`this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_R], gl.NEAREST)`, Engine.ts:1130), carried in docTargets, snapshot, upload re-derivation (`markerContent` at 1865), undo/redo StepMeta.
- The tip rows UI: RightPanelLightTab.tsx renders Tip blur / Sampling / Motion blur unconditionally (driven by `aquarelleSolidTuning`), and RightPanelSettingsTab.tsx shows `MediumSettingsPanel` for the `brush` tool — every Medium response already sees the rows. NO UI change is allowed or needed.

The predicate's closed set (`isBristleResponse`) is already imported in Engine.ts and already gates the carrier entry; this quick only widens WHERE the existing helpers are consulted.
</context>

<shared_routing>
<!-- The EXACT edits, applied VERBATIM by the executor in Task 1 after the RED pins. Line anchors are at HEAD 4f9373ab8. Engine.ts only; shaders.ts, bristles.ts and brushes.ts stay byte-identical. -->

<edit_motion_gate>
In `motionLayerActive()` (~1231-1233), replace the return:

```ts
  private motionLayerActive(): boolean {
    return isBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;
  }
```

Doc comment (~1227-1230): "Solid Bristle only" becomes: the Motion row's live arm for every bristle response; 0 is off; read LIVE, never captured at open.
</edit_motion_gate>

<edit_merge_union>
In `mergeStrokeLayer` (~1630), rename the gate variable and share it (apply all three uses):

```ts
    const surfaceStroke = isBristleResponse(this.brush);
    if (surfaceStroke) {
```

(line ~1648) `if (surfaceStroke) this.markerContent = true;`
(line ~1654) `if (surfaceStroke) g.blit(this.marker.write.views[0]!, rect.x0, rect.y0, this.marker.read.views[0]!, rect.x0, rect.y0, w, h);`

The pass-4 body (program bind, uMarkerS/uLayerLaw binds, edgeBlurUniforms, draw into marker.write) is byte-identical. Comment (~1625-1629): the union now belongs to every bristle layer merge.
</edit_merge_union>

<edit_gather_selection>
In `gatherProgram` (~4684), replace the selection predicate:

```ts
    if (isBristleResponse(this.brush)) {
```

The gatherSurface lazy-init block and its return are byte-identical. Comment (~4678-4683): the selection stays BRUSH-strict (never the sheet marker), now family-strict — every bristle response runs the surface permutation; the feather-law fallback below is retained for non-bristle callers and for the permutation source pins, but no bristle response reaches it.
</edit_gather_selection>

<edit_study_ribbon>
In `bindGather` (~4859), replace the study-ribbon bind:

```ts
    gl.uniform1f(p.u.uTipStudyRibbon!, isStudyTipTexture(this.brush.textureId) ? 1 : 0);
```

(The study arm's LAW in the shader is untouched; only the brush-id condition drops. `isStudyTipTexture` implies the Solid Bristle family's own crops, so the arm remains exclusive to them.)
</edit_study_ribbon>

<edit_direct_stamp>
In `bristleInk` (~4995), replace the stamp predicate:

```ts
    if (isBristleResponse(this.brush)) {
```

The stamp body (gatherProgram('bristleMarker'), bindGather, ONE/ONE_MINUS_SRC_ALPHA, draw into marker.read, markerContent = true) is byte-identical. Comment (~4991-4994): every bristle deposit stamps the surface law with the SAME gather permutation it deposited through.
</edit_direct_stamp>

<edit_display_pick>
In `drawDisplay` (~5624), replace the pick:

```ts
    const solidPick = this.markerContent || (layerLive && isBristleResponse(this.brush));
```

(~5736) replace the live-surface flag:

```ts
      if (layerLive) gl.uniform1f(p.u.uSolidLive, isBristleResponse(this.brush) ? 1 : 0);
```

Everything else in the solidPick block (surfacePrograms lazy pair, uMarker unit 14, uSolidGain, the seven tuning binds, uLayerLaw unit 15) is byte-identical. Comment (~5619-5623): the surface permutation is picked per draw by content for every bristle stroke; a marker-empty non-bristle sheet keeps the shipped neutral program.
</edit_display_pick>

<kept_identity>
`solidFilm` (~3829-3881) is NOT touched:

```ts
        const solidFilm = b.id === 'bristle-solid';
        ...
        const reliefAmount = solidFilm
          ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN
          : P.emboss * amount * RELIEF_GAIN * embossPress;
```

The pressure-free film (`0.4 + 0.6 * pr` replaced) and the fixed deposit reference stay Solid Bristle's identity law, pinned byte-identically in solidMotif.test.ts:105/110/118.
</kept_identity>

<comment_sweep>
Comment-only rewrites where the prose asserts brush-strictness or "Solid Bristle only" — the gatherSurface field doc (~695-701: "selected BRUSH-STRICT (`brush.id === 'bristle-solid'`, never the sheet flag)" becomes family-strict via `isBristleResponse`, and "every other brush keeps the shipped neutral/extended gather bytes" becomes "every non-bristle caller keeps ..."), the surfacePrograms field doc (~706-710: "a session that never paints a bristle-solid stroke" becomes "a session that never paints a bristle response"), the marker doc (~765/837), the marker allocation note (~1129), the undo-restore note (~3174), the beginBristles note (~4445), the display pick comment (~5619-5623), the motion doc (~1227-1230) and the motion display comment (~5625). The two field docs sit INSIDE comments, so the comment-stripped count pin cannot catch them — they must be swept by hand. Do NOT reintroduce the literal `this.brush.id === 'bristle-solid'` anywhere (the count pin requires 0).
</comment_sweep>
</shared_routing>

<render_matrix>
<!-- Exact harness commands. cwd = repository root. The harness rebuilds its bundle from src on each run, so a capture always reflects the working tree. bristle-tip exports ONLY <gate>-pigment.png (+ <gate>.json). No temp mask/manifest entry is needed: every preset tip used here is a committed bundled mask. -->

```
render() {
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "$1" --scenario bristle-tip \
    --brush "$2" --stroke-size 256 --size 1024 "${@:3}"
}
```

Per-preset set (the preset's OWN default tip — `bristle-solid`'s landing bag applies automatically; every other preset runs the tip scene's line bag):

| preset | operands |
|---|---|
| round | `--brush bristle-round` |
| acrylic | `--brush bristle-acrylic` |
| impasto-soft | `--brush bristle-impasto-soft --texture wc/default-wootha-charcoal-017` |
| impasto-hard | `--brush bristle-impasto-hard --texture wc/default-wootha-charcoal-006` |
| chalk | `--brush bristle-chalk --texture wc/default-wootha-charcoal-006` |
| fiber-soft | `--brush bristle-fiber-soft --texture wc/default-wootha-050` |
| solid | `--brush bristle-solid --texture wc/default-bristle-solid` |
| pen | `--brush pen` |

Cell parameters, IDENTICAL before and after (the sheet isolates the ENGINE routing, so a row's diff is the routing and nothing else): every non-solid cell runs the tip scene's line bag — the acrylic Medium record with `body 0` (water 26 / load 100 / flow 60 / bleed 22 / dry 70 / edge 65 / granulation 25 / viscosity 90 / emboss 0 / feather 85 / featherNoise 20 / pickup 100 / refill 0 / wetSeconds 12 / edgeFade 0 / edgeFalloff 50 / edgeBlur 0 / edgeBlurFalloff 50 / featherFalloff 50), fiber rows at their canonical defaults (warp 100, line/cell/value 0), `lift`, `size = --stroke-size` — plus that preset's own physics and tip record via `--brush` and the `--texture` mask above. The solid and study cells run the Solid landing bag (`solidLandingParams`: preset defaults through `toEngineParams`, sizePx 120, emboss 1); the wc control is the plan-01 neutral stroke. Consequence, stated so the checkpoint does not over-claim: NO non-solid cell shows Emboss-driven relief lighting (all run emboss 0), and no cell shows that preset's own Feather/Feather-noise/Fiber landing rows — those are Studio UAT judgments, where each preset's defaults apply (Engine.ts never reads preset `.defaults`; the Studio does).

Capture functions:

```
preset_set() {
  local p="$1"     # pre | post | post2
  render "fze-$p-round"        bristle-round
  render "fze-$p-acrylic"      bristle-acrylic
  render "fze-$p-impasto-soft" bristle-impasto-soft --texture wc/default-wootha-charcoal-017
  render "fze-$p-impasto-hard" bristle-impasto-hard --texture wc/default-wootha-charcoal-006
  render "fze-$p-chalk"        bristle-chalk        --texture wc/default-wootha-charcoal-006
  render "fze-$p-fiber-soft"   bristle-fiber-soft   --texture wc/default-wootha-050
  render "fze-$p-solid"        bristle-solid        --texture wc/default-bristle-solid
  render "fze-$p-pen"          pen
  # the three study crops (identity set)
  render "fze-$p-study1"       bristle-solid        --texture wc/default-bristle-solid
  render "fze-$p-study2"       bristle-solid        --texture wc/default-bristle-solid-02
  render "fze-$p-study3"       bristle-solid        --texture wc/default-bristle-solid-03
  # the non-bristle control: the plan-01 neutral single stroke (digest gate only)
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "fze-$p-wc" --size 1024
}
```

Cost table (16 captures; bakeMs/renderMs come from the report JSON, printed by run.mjs as `bake`/`render` lines):

```
node -e '
const fs = require("fs");
const ps = ["round","acrylic","impasto-soft","impasto-hard","chalk","fiber-soft","solid","pen"];
for (const p of ps) for (const ph of ["pre","post"]) {
  const j = JSON.parse(fs.readFileSync(`/tmp/medium-engine/fze-${ph}-${p}.json`));
  console.log(`${p}\t${ph}\tbrush=${j.brush}\tbake=${j.bakeMs}ms\trender=${j.renderMs}ms\tsheet=${j.width}x${j.height}`);
}' > /tmp/medium-engine/fze-cost.txt
test "$(cat /tmp/medium-engine/fze-cost.txt | wc -l | tr -d ' ')" = "16"
```

Identity gates (exactly equal, pre vs post): `fze-*-study1|study2|study3` and `fze-*-solid` pigment PNGs; `fze-*-wc` four digests.
```
for k in solid study1 study2 study3; do cmp -s /tmp/medium-engine/fze-pre-$k-pigment.png /tmp/medium-engine/fze-post-$k-pigment.png || exit 1; done
node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-pre-wc.json"));const b=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post-wc.json"));for(const k of ["digestPaper","digestTransparent","digestWhite","digestPigment"]) if(a[k]!==b[k]) process.exit(1)'
```

Difference gates (each of the seven non-solid presets must DIFFER pre vs post — the routing is live everywhere it must be):
```
for p in round acrylic impasto-soft impasto-hard chalk fiber-soft pen; do
  cmp -s /tmp/medium-engine/fze-pre-$p-pigment.png /tmp/medium-engine/fze-post-$p-pigment.png
  test $? -eq 1 || exit 1   # 1 = genuinely different; 0 (identical) and 2 (read error) both fail
done
```

Acceptance contact sheet (8 rows, before | after):
```
magick montage -label '%t' \
  /tmp/medium-engine/fze-pre-round-pigment.png         /tmp/medium-engine/fze-post-round-pigment.png \
  /tmp/medium-engine/fze-pre-acrylic-pigment.png       /tmp/medium-engine/fze-post-acrylic-pigment.png \
  /tmp/medium-engine/fze-pre-impasto-soft-pigment.png  /tmp/medium-engine/fze-post-impasto-soft-pigment.png \
  /tmp/medium-engine/fze-pre-impasto-hard-pigment.png  /tmp/medium-engine/fze-post-impasto-hard-pigment.png \
  /tmp/medium-engine/fze-pre-chalk-pigment.png         /tmp/medium-engine/fze-post-chalk-pigment.png \
  /tmp/medium-engine/fze-pre-fiber-soft-pigment.png    /tmp/medium-engine/fze-post-fiber-soft-pigment.png \
  /tmp/medium-engine/fze-pre-solid-pigment.png         /tmp/medium-engine/fze-post-solid-pigment.png \
  /tmp/medium-engine/fze-pre-pen-pigment.png           /tmp/medium-engine/fze-post-pen-pigment.png \
  -tile 2x8 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/fze-engine-contact.png
```
(if the label font is unavailable, montage without -label; the row order is spelled out at the checkpoint.)

Determinism (Task 3): re-render the whole preset_set as `post2` and
```
for k in round acrylic impasto-soft impasto-hard chalk fiber-soft solid pen study1 study2 study3; do
  cmp -s /tmp/medium-engine/fze-post-$k-pigment.png /tmp/medium-engine/fze-post2-$k-pigment.png || exit 1
done
node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post-wc.json"));const b=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post2-wc.json"));for(const k of ["digestPaper","digestTransparent","digestWhite","digestPigment"]) if(a[k]!==b[k]) process.exit(1)'
```
Record the printed bake/render times for all 16 captures in the SUMMARY (pre vs post per preset).
</render_matrix>

<pins>
<!-- Exact pin rewrites, written RED-first in Task 1 (tests commit first, source second). Baselines recorded as [HEAD=<n> EXPECT<op><n>]. No other test file changes; solidMotif.test.ts, edgeBlur.test.ts, coverageLifecycle.test.ts and relief.test.ts stay byte-identical. -->

<solid_marker>
solidMarker.test.ts:
- Header items 6/7 (~27-33): "the direct path's dedicated bristleMarker stamp" and "a live bristle-solid layer" become the shared-routing wording (comment-only).
- Test `the fourth merge pass is the strokeLayerMarkerFS union` (~757-771): the slice anchor becomes `sliceBetween(ENGINE, 'const surfaceStroke = isBristleResponse(this.brush);', 'this.markerContent = true;')`; the blit pin becomes `'if (surfaceStroke) g.blit(this.marker.write.views[0]!, rect.x0, rect.y0, this.marker.read.views[0]!, rect.x0, rect.y0, w, h);'`; retitle to the shared union.
- Test `picks by content per DRAW` (~796-808): the pin becomes `'const solidPick = this.markerContent || (layerLive && isBristleResponse(this.brush));'`; retitle "markerContent, or a live bristle layer". The `surfacePrograms ??=` count (1), the constructed-program negatives and the bindTex(14/15) counts stay byte-identical.
- Test `binds uSolidLive and uLayerLaw on the layer surface arm only` (~822-828): the pin becomes `"if (layerLive) gl.uniform1f(p.u.uSolidLive, isBristleResponse(this.brush) ? 1 : 0);"`; the uLayerLaw pin is byte-identical.
- Test `selects the surface consumers ONLY for the bristle-solid brush` (~1056-1072): retitle "selects the surface consumers for every bristle response"; the pin becomes `expectContains(gatherProgram, 'if (isBristleResponse(this.brush)) {')`; KEEP `gatherProgram.includes('markerContent') === false` (never the sheet marker), the `this.gatherSurface ??=` pin and the five aliases; RE-POINT the ordering pin so its left operand is the branch that SURVIVES: `expect(gatherProgram.indexOf('if (isBristleResponse(this.brush)) {')).toBeLessThan(gatherProgram.indexOf('if (!this.featherLawActive())'))`. The removed brush-id literal must NOT stay as the left operand — after the edit its `indexOf` is -1 and the pin would pass vacuously; the surviving branch's existence is already pinned by the `expectContains` line directly above, so the ordering cannot degenerate.
- NEW `it` block (in the same describe, e.g. `labels the direct deposit stamp and closes the solid-id gates`):
  - `const ink = sliceBetween(ENGINE, 'private bristleInk(', 'private bristleSnapshot(')`; `expectContains(ink, 'if (isBristleResponse(this.brush)) {')` — the direct stamp.
  - `expect((ENGINE.match(/this\.brush\.id === 'bristle-solid'/g) ?? []).length, 'no brush-id gate survives [HEAD=7 EXPECT==0]').toBe(0)`
  - `expect((ENGINE.match(/b\.id === 'bristle-solid'/g) ?? []).length, 'solidFilm keeps the identity law [HEAD=1 EXPECT==1]').toBe(1)`
  `ENGINE` in this file is already comment-stripped (line 69), so prose cannot satisfy the counts. The counts use the file's existing `(ENGINE.match(/.../g) ?? []).length` idiom (the surfacePrograms/gatherSurface one-definition pins): solidMarker.test.ts defines only `sliceBetween` (131), `expectContains` (163) and `expectNotContains` (167) — there is NO `countOccurrences` here and none is added, so a bare `countOccurrences(...)` would throw `ReferenceError` in RED and stay unreachable in GREEN.
</solid_marker>

<motion_layer>
motionLayer.test.ts (~207-231, test `adds the motion arm to the layer gate and reads the row live`):
- Replace the motionLayerActive pin with
    `"return isBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;"`
- Retitle the assertion comment: the Motion row is live for every bristle response, not Solid Bristle alone.
- Every other pin in the file is byte-identical (the gate string, the reach, the lifecycle, the binding counts).
</motion_layer>

<engine_tip_identity>
engineTipIdentity.test.ts (~111-115, test `scopes the study sampler to the Solid Bristle crops (2026-12-07)`):
- Replace the pin with `"gl.uniform1f(p.u.uTipStudyRibbon!, isStudyTipTexture(this.brush.textureId) ? 1 : 0);"`
- Retitle "scopes the study sampler to the study crops (isStudyTipTexture)"; update the comment: 0 is the shared non-study sampler branch for every other bound tip.
- The `uTipStudyRibbon` binding count (1) is unchanged.
</engine_tip_identity>

<red_proof>
Against the SHIPPED source the focused suite fails exactly on these pins: the new strings are absent, `surfaceStroke` is absent, the negative count finds 7 (`this.brush.id === 'bristle-solid'`), and the study-ribbon pin misses. Record the RED output. After the source edit all focused suites are GREEN.
</red_proof>
</pins>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Route every bristle response through the shared Medium engine — PRE evidence, pins RED-first, source GREEN, POST evidence + cost + acceptance sheet</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/motionLayer.test.ts, packages/efx-watercolor/src/playground/engineTipIdentity.test.ts</files>
  <precondition>The harness is runnable from the repository root (headless Chrome available through the probe driver; `node packages/efx-watercolor/probe/medium-engine/run.mjs` builds and runs), `magick` is on PATH, and no app server is running. The working tree is clean except planning artifacts, and `git diff --quiet 4f9373ab8 -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts packages/efx-watercolor/src/playground/brushes.ts` exits 0 at start (HEAD is 4f9373ab8 or a descendant with no law-file change since planning); if it does not, substitute the actual starting commit as the base in every `git diff --quiet 4f9373ab8` gate and note the substitution in the SUMMARY.</precondition>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN). Per <pins>:
    - solidMarker.test.ts: the merge slice anchor + surfaceStroke blit pin, the solidPick pin, the uSolidLive pin, the gather-selection pin (isBristleResponse) with the ordering re-pointed at the surviving branch, and the NEW direct-stamp + closed-gate count pins (inline `match` counts, no helper) [HEAD=7 EXPECT==0] / [HEAD=1 EXPECT==1] — every new ROUTING string is absent at HEAD (the `b.id` count is a keeper: it already reads 1 and must stay 1).
    - motionLayer.test.ts: the motionLayerActive return pin.
    - engineTipIdentity.test.ts: the uTipStudyRibbon texture-only pin.
    RED proof: the focused command below fails on the new pins against the shipped source.
    Then implement per <shared_routing>: the six shared predicates + the comment sweep, leaving solidFilm and every shader/bristles/brushes byte untouched.
  </behavior>
  <action>
    Follow <shared_routing> and <pins> verbatim. Order:
    1. Capture the PRE set on the SHIPPED tree: `preset_set pre` (11 bristle-tip captures + the neutral wc control) and the cost table — all to /tmp/medium-engine. These are the before/after evidence and the cost baseline.
    2. Write the pin rewrites + new pins; run the focused suites and RECORD the RED output; commit the tests only: test(261209-fze-01): route every bristle response through the shared engine (RED).
    3. Implement the six shared predicates (motionLayerActive, mergeStrokeLayer pass 4 with the surfaceStroke rename, gatherProgram, bindGather's study ribbon, bristleInk's direct stamp, drawDisplay's solidPick/uSolidLive) and the comment sweep. Do NOT touch solidFilm, shaders.ts, bristles.ts, brushes.ts, or any app file. Run the focused suites GREEN; commit: feat(261209-fze-01): share the Medium engine across every bristle response.
    4. Capture the POST set (`preset_set post`), the cost table, the identity gates (solid + three study crops byte-equal; wc digests equal), the difference gates (the seven non-solid presets each differ), and build the acceptance contact sheet.
    5. Record the RED/GREEN evidence, the gate results and the cost table for the checkpoint and the SUMMARY.
    Never push; never start the app server; vitest run only, never watch; never edit shaders.ts in this quick.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/motionLayer.test.ts src/playground/engineTipIdentity.test.ts src/playground/solidMotif.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/edgeBlur.test.ts && for k in solid study1 study2 study3; do cmp -s /tmp/medium-engine/fze-pre-$k-pigment.png /tmp/medium-engine/fze-post-$k-pigment.png || exit 1; done && node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-pre-wc.json"));const b=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post-wc.json"));for(const k of ["digestPaper","digestTransparent","digestWhite","digestPigment"]) if(a[k]!==b[k]) process.exit(1)' && for p in round acrylic impasto-soft impasto-hard chalk fiber-soft pen; do cmp -s /tmp/medium-engine/fze-pre-$p-pigment.png /tmp/medium-engine/fze-post-$p-pigment.png; test $? -eq 1 || exit 1; done && git diff --quiet 4f9373ab8 -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts packages/efx-watercolor/src/playground/brushes.ts && test "$(cat /tmp/medium-engine/fze-cost.txt | wc -l | tr -d ' ')" = "16" && test -f /tmp/medium-engine/fze-engine-contact.png</automated>
    [VALIDATED: bash -n over the body and node --check over both node -e payloads — exit 0 at plan time; `git diff --quiet 4f9373ab8 -- <the three law files>` exits 0 on the untouched HEAD tree]
    HEAD baselines: `this.brush.id === 'bristle-solid'` count in comment-stripped Engine.ts is 7, expectation 0; `b.id === 'bristle-solid'` count is 1, expectation 1. The focused suites are RED on the new pins before the source edit (recorded) and GREEN after. The four identity captures (solid + three study crops) are byte-equal pre/post; the wc control's four digests are equal; the seven non-solid pigment captures each DIFFER (cmp exit 1 — not a read error, which also fails); the cost table has one row per preset per phase; the contact sheet exists.
  </verify>
  <done>Every Medium bristle response runs the one surface gather (gatherProgram routes on isBristleResponse), the direct deposit stamp and the layer-merge union cover every bristle response, drawDisplay picks the surface display by markerContent/live-bristle-layer, the study ribbon is texture-keyed, and motionLayerActive gates motion for every bristle response; solidFilm and shaders.ts are byte-identical; the seven non-solid presets visibly differ pre/post while Bristle Solid and the three study crops sha-match; the acceptance sheet and cost table exist; the new pins close the brush-id gates (count 7 to 0).</done>
</task>

<task type="checkpoint:human-verify" gate="blocking">
  <name>Artist acceptance: per-preset before/after engine-routing sheet + cost (BEFORE Studio UAT)</name>
  <files>/tmp/medium-engine/fze-engine-contact.png, /tmp/medium-engine/fze-cost.txt</files>
  <what-built>
    Every Medium bristle response now paints through the ONE Solid Bristle engine: the same surface gather (real paper-tooth height, the shared stroke-anchored tip sampler, the per-texel surface marker, the Emboss-driven surface at the stroke's OWN amplitude) and the same Motion-blur gate. Each brush keeps its own identity from its preset: its physics and tip record are live on every cell (`--brush` resolves the preset), and in the Studio its own feather/fiber/Emboss landing bag applies. Bristle Solid is unchanged (identity control); the other seven brushes change BY DESIGN and each was captured before/after with its own default tip at identical operands. The surface/marker cost added to every bristle stroke is measured as bakeMs/renderMs per preset.

    The sheet: 8 rows, BEFORE (shipped code) left, AFTER (shared routing) right — Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B. Every non-solid cell runs ONE fixed harness bag (the tip scene's acrylic line record at Body 0 / Emboss 0 / Feather 85 / Feather noise 20 / Dry 70 / Pickup 100; fiber rows at their canonical defaults), so BEFORE and AFTER differ only by the engine routing. The Solid Bristle row and the three study crops run the Solid landing bag. The SOLID BRISTLE row must read IDENTICAL (the byte-identity control, sha-proven). fze-cost.txt lists bake/render ms per preset per phase.
  </what-built>
  <how-to-verify>
    Open the sheet and the cost file. Judge per row what the cells actually show:
    - Identity control: the AFTER Solid Bristle cell is pixel-identical to its BEFORE cell (sha-proven); the three study crops sha-match too (their gates are recorded in the SUMMARY).
    - Per row, the seven that change by design: compare BEFORE vs AFTER at the SAME fixed bag. The AFTER mark must still carry that preset's own tip character and physics (judge against its own BEFORE cell, never against the Solid Bristle look); the diff must be the shared gather's lawful effect — the stroke-anchored arc sampler replacing the dab-space footprint on textured tips, paper.g as the tooth height, the per-texel marker on the display — never the preset's character being replaced. A cell that loses its tip character is a REJECT.
    - The cost table shows the added bake/render per preset; flag any preset whose cost reads unacceptable.
    NOT judged on this sheet (Studio UAT territory, where each preset's landing bag applies — Engine.ts never reads preset defaults): per-preset Emboss-driven relief lighting (every sheet cell runs Emboss 0), the presets' own Feather/Feather-noise and Fiber rows, and the live Tip blur / Sampling / Motion blur rows. In the Studio, Fiber soft and Pen sit at Emboss 0 in their OWN presets — their relief light stays off until the Emboss row is raised (their surface amplitude, not a defect); each preset's Emboss row is its own surface amplitude.
    ACCEPT -> proceed to the final gates, suite/check/build and the PENDING Studio UAT.
    ADJUST -> capture operands only: name the cell and the operand (e.g. a different bundled mask or stroke size for that cell) — no source or preset edit, because this quick keeps brushes.ts byte-identical. A requested per-preset value change (e.g. that preset's Emboss default) is OUT OF SCOPE here: record it and file it as a follow-up quick; it cannot be accepted as a routed fix in this quick. Never fork the gather law and never add a per-brush engine path. The executor re-renders the named cells and re-presents THIS checkpoint.
    REJECT with a visual reason -> stop and report; the mechanism (one shared engine) is the quick's mandate and the next round must keep it.
  </how-to-verify>
  <resume-signal>ACCEPT / ADJUST (cell + capture operand + reason) / REJECT (visual reason)</resume-signal>
  <verify>
    <automated>test -f /tmp/medium-engine/fze-engine-contact.png && test -f /tmp/medium-engine/fze-cost.txt && test "$(cat /tmp/medium-engine/fze-cost.txt | wc -l | tr -d ' ')" = "16" && test -f /tmp/medium-engine/fze-post-solid-pigment.png && test -f /tmp/medium-engine/fze-post-chalk-pigment.png</automated>
    [UNVALIDATABLE: every file it probes is created by task 1]
  </verify>
  <done>The artist's decision (ACCEPT / ADJUST with the named cell+operand / REJECT with the visual reason) is recorded with the sheet path and the cost table in the SUMMARY draft; on ADJUST the named cells are re-rendered before resuming (a preset-value request is recorded as a follow-up quick and never applied here); the executor STOPS here until the decision is recorded.</done>
</task>

<task type="auto">
  <name>Task 3: Final gates — determinism, full suite/check/build, SUMMARY with measured cost and PENDING UAT</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/motionLayer.test.ts, packages/efx-watercolor/src/playground/engineTipIdentity.test.ts, .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md</files>
  <precondition>The artist's ACCEPT decision (or the recorded ADJUST followed by ACCEPT) from the checkpoint is on record. If the decision is REJECT or absent, halt — do not finalize a rejected routing.</precondition>
  <reversibility rating="reversible">The quick changes six predicate call sites to an existing helper; every change is a one-commit revert and no data format moves.</reversibility>
  <action>
    Finalize exactly as accepted:
    1. Determinism: re-render the whole preset_set as `post2` and byte-compare all 11 pigment captures and the wc digests against `post`.
    2. Re-run the identity gates (solid + three study crops byte-equal, wc digests equal) and the seven-preset difference gates; confirm the contact sheet matches the accepted captures.
    3. Run the full package suite (vitest run only, never watch), `pnpm --dir packages/efx-watercolor run check`, and `pnpm --dir packages/efx-watercolor run build` so the artist's Studio UAT (a fresh app build resolving the package dist) runs the shared routing.
    4. Write .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md: the routing map (the six predicates and what stayed solidFilm), the scope note (BRISTLE_RESPONSE_IDS; spatter excluded as a Watercolor response; Pen 1B included), the identity/difference/determinism gate results with digests, the measured cost table (bakeMs/renderMs per preset pre/post + deltas), the acceptance record + sheet path, the known-and-intended carve-outs (untextured presets' tip rows inert by identity; each preset's own Emboss row as surface amplitude; Fiber soft/Pen at Emboss 0), the Studio UAT rows marked PENDING (human_needed) — never passed — and the post-UAT follow-up: record the shared-engine rule in the efx-studio-paint skill once the artist approves.
    Never push; do not commit the SUMMARY (the orchestrator commits planning docs afterwards); commit nothing that is already committed by Task 1.
  </action>
  <verify>
    <automated>for k in round acrylic impasto-soft impasto-hard chalk fiber-soft solid pen study1 study2 study3; do cmp -s /tmp/medium-engine/fze-post-$k-pigment.png /tmp/medium-engine/fze-post2-$k-pigment.png || exit 1; done && node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post-wc.json"));const b=JSON.parse(fs.readFileSync("/tmp/medium-engine/fze-post2-wc.json"));for(const k of ["digestPaper","digestTransparent","digestWhite","digestPigment"]) if(a[k]!==b[k]) process.exit(1)' && for k in solid study1 study2 study3; do cmp -s /tmp/medium-engine/fze-pre-$k-pigment.png /tmp/medium-engine/fze-post-$k-pigment.png || exit 1; done && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && test -f .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md && grep -q 'human_needed' .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md && git diff --quiet 4f9373ab8 -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts packages/efx-watercolor/src/playground/brushes.ts && test -z "$(git status --porcelain -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts packages/efx-watercolor/src/playground/brushes.ts)"</automated>
    [VALIDATED: bash -n over the body and node --check over the node -e payload — exit 0 at plan time; `git diff --quiet 4f9373ab8 -- <the three law files>` exits 0 on the untouched HEAD tree]
  </verify>
  <done>The 11 pigment captures and the wc digests re-render byte-identically (determinism); the four identity captures still match pre/post; the full package suite / check / build are green; shaders.ts, bristles.ts and brushes.ts are byte-identical to the phase base 4f9373ab8 with no uncommitted edits (the base-commit diff, not a bare worktree diff, so a committed edit during the phase also fails); and the SUMMARY records the routing map, the scope note, the gate results with digests, the measured cost table, the acceptance record, the carve-outs, the post-UAT skill-record follow-up, and the Studio UAT as PENDING (human_needed).</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tuning signal -> shared tip rows | uTipBlur/uTipSample/uTipMotionBlur flow from the one panel bag into every bristle response (bands clamp 0..1000/0..5000/0..1000); motionLayerActive reads the row LIVE per bind and per dab |
| preset -> engine routing | the brush preset (id, tip texture, Emboss row, feather/fiber bags) is the only per-brush input; isBristleResponse is the closed-set predicate; no per-brush engine branch may appear |
| marker -> display | the marker is the per-texel surface weight; a stale/misrouted marker would light the wrong texels or the wrong sheet |
| harness -> repository | captures and the contact sheet land in /tmp only; no capture may be committed |
| shared routing -> cost | the marker stamp and surface display program now run for every bristle stroke; the added bake/render cost must be measured and accepted |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261209-fze-01 | Tampering | Engine.ts shared predicates (gatherProgram, bristleInk stamp, merge pass 4, solidPick, uSolidLive, motionLayerActive, study ribbon) | high | mitigate | Exact new strings pinned RED-first; the negative count `this.brush.id === 'bristle-solid'` is 0 [HEAD=7 EXPECT==0] and `b.id === 'bristle-solid'` is 1 (solidFilm kept); the four identity captures sha-match pre/post; the full suite/check/build and the determinism re-render bound the wiring |
| T-261209-fze-02 | Denial of service | per-dab marker stamp + surface display/program compile now on every bristle stroke | medium | accept | The marker target already exists in docTargets (no allocation); the surface permutations already ship; the added work is one gather draw + one dab-rect draw per dab and the surface display on marker-bearing sheets; bakeMs/renderMs are measured per preset pre/post and shown at the blocking checkpoint |
| T-261209-fze-03 | Tampering | pin rewrites masking a real regression | medium | mitigate | Only the enumerated pins change; solidMotif solidFilm pins, edgeBlur/coverageLifecycle/relief pins and every shader pin stay byte-identical; the seven-preset difference gates and the wc identity gate prove the routing is live exactly where intended |
| T-261209-fze-04 | Repudiation | acceptance before Studio UAT | low | mitigate | Blocking artist checkpoint records ACCEPT/ADJUST before any UAT; the SUMMARY records the decision and keeps UAT PENDING (human_needed) |
| T-261209-fze-SC | Tampering | package installs | low | accept | No package is installed; the quick edits existing workspace-package source and renders through the committed harness |

Security posture: ASVS L1 review, block on high — no high threat is left unmitigated. ai-integration, assumption-delta and schema-gate hooks: not applicable (no external API, no schema change, no new data format).
</threat_model>

<verification>
Run from the repository root.

1. `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/motionLayer.test.ts src/playground/engineTipIdentity.test.ts src/playground/solidMotif.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/edgeBlur.test.ts`
2. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — vitest run only, never watch)
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build` (local dist for the Studio UAT; dist is not committed)

Identity gates (byte-identical): `fze-{pre,post}-solid-pigment.png` and `fze-{pre,post}-study{1,2,3}-pigment.png` compare equal; `fze-{pre,post}-wc` (the neutral plan-01 stroke) carry identical digestPaper/digestTransparent/digestWhite/digestPigment.
Difference gates: each of `round, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, pen` differs pre vs post (the routing is live on every one of the seven that must change) — `cmp` exit 1 specifically; a read error (exit 2) fails too.
Determinism: the 11 post captures and the wc digests re-render byte-identically (post vs post2).
Grep gates (comment-stripped Engine.ts): `this.brush.id === 'bristle-solid'` count 0 [HEAD=7 EXPECT==0]; `b.id === 'bristle-solid'` count 1 [HEAD=1 EXPECT==1]; the six new routing strings present.
Untouched gates: `git diff --quiet 4f9373ab8 -- packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/bristles.ts packages/efx-watercolor/src/playground/brushes.ts` — diffed against the PHASE BASE commit, so a committed edit during this phase fails as well (a bare `git diff` compares worktree against index and would pass it) — plus an empty `git status --porcelain` on those paths; no app file in `git status`.
Cost: `/tmp/medium-engine/fze-cost.txt` has 16 rows (8 presets x pre/post) with bakeMs/renderMs; the SUMMARY tabulates them with deltas.

Studio UAT (human_needed — recorded PENDING in the SUMMARY, never claimed here):
- One stroke with EACH of the eight Medium bristle responses: Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B.
- Each responds to Tip blur / Sampling (where its preset binds a tip mask) and to Motion blur and the surface relief; each keeps its own character (chalk stays chalk, impasto stays impasto, fibers stay streaked, pen fine, round springy, acrylic even).
- Solid Bristle and the three study crops still paint exactly as approved.
- Known and intended: Tip blur/Sampling are inert on the untextured presets (Gouache Round, Acrylic brush, Pen 1B — no mask by preset identity); each preset's Emboss row is its own surface amplitude (Fiber soft and Pen sit at 0, surface light off until the row is raised).
</verification>

<success_criteria>
- Every Medium bristle response (BRISTLE_RESPONSE_IDS, Pen 1B included, spatter excluded as a Watercolor response) paints through the ONE surface gather, sampler and indicator machinery; each brush keeps its own laws and params from its preset; the gather law is never forked.
- The six shared predicates replace every `this.brush.id === 'bristle-solid'` gate (count 7 to 0), and `solidFilm` alone keeps the Solid Bristle identity law (count stays 1).
- Bristle Solid and the three study crops are byte-identical pre/post; the neutral Watercolor control's digests are identical; shaders.ts, bristles.ts and brushes.ts are byte-identical to the phase base 4f9373ab8 (committed or uncommitted changes both fail the gate); no UI change exists.
- The seven non-solid presets change by design, each pre/post capture differs, and the artist ACCEPTS the per-preset sheet and the measured surface/marker cost at the blocking checkpoint BEFORE any Studio UAT.
- The measured cost (bakeMs/renderMs per preset pre/post) is recorded in the SUMMARY.
- Determinism re-renders byte-identically; the full package suite, check and build are green on the clean tree; the Studio UAT rows are PENDING (human_needed) and the post-UAT skill-record follow-up is documented.
</success_criteria>

<output>
Create `.planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md` when done (do not commit it — the orchestrator commits planning docs)
</output>
