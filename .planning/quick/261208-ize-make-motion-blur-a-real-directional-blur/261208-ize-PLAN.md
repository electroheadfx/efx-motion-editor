---
phase: 261208-ize
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/motionLayer.test.ts
  - .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md
autonomous: false
requirements: [261208-ize]
estimate:
  tokens: 200000
  raw_tokens: 100000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "Motion blur on a Solid Bristle stroke renders as a REAL DIRECTIONAL BLUR of the painted stroke image: the open stroke layer's film and cover are convolved along the stored per-texel travel direction (9 symmetric triangle-weighted taps, mask-confined pair, centre-anchored delta) before the live display and the stroke-end commit read them — a video/camera-shutter vector blur of the paint, never a tip-mask resample and never a union of displaced impressions."
    - "The direction is the stroke's own motion field: every dab writes its LOCAL travel tangent (tipStrokeAngle, the per-dab tangent eachDab already maintains for the tip frame) into an RG16F direction target over the dab rect grown by the blur reach, so straight strokes blur along the drag, 90-degree and 45-degree strokes along those drags, and curved strokes follow the bend dab by dab."
    - "Motion blur 0 is byte-identical: the layer gate, the mirror lifecycle, every binding and both expanded rects take their shipped values by arithmetic; the tipMask seven-tap chain is gone with t2 = t equal in value to the retired mix; the 8 pre/post sha256 identity gates pass."
    - "Live = committed: the live display and the stroke-end merge bind the SAME refreshed mirror targets, so what the artist sees while painting is exactly what commits, and the bake replays the same law through the same layer machinery."
    - "Edge-blur strokes and every other brush are unchanged: the merge and display shader sources are untouched (the Edge snippet text is byte-identical), edgeBlurUniforms binds the shipped value at motion 0, and a motion stroke supersedes Edge blur while it is live (documented carve-out)."
    - "The bundled study crops stay byte-identical at Motion blur 0 and change BY DESIGN at 1000 (difference gates, the artist's 2026-12-08 all-tips ruling); the artist accepts the rendered four-direction sheet at a blocking checkpoint BEFORE the Studio UAT, which stays PENDING (human_needed) in the SUMMARY."
  artifacts:
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "bristleLayerInk's per-dab direction write fills layerDir; the mirror programs' mlbField/mlbProduct read it to blur the raw layer film along the stored vector"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "refreshMotionMirror rebuilds motionInk/motionFilm once per dirty frame and once at commit; drawDisplay and mergeStrokeLayer bind the same mirror targets, so live = committed by construction"
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "SOLID_MOTION_REACH_RADII feeds mlbReachTexels, which sets the kernel step, the direction-write growth and the commit grow together"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/solidMotif.test.ts
      via: "the seven-tap chain removal pinned as float t2 = t plus the old-chain multiline negative; the S1 arm, tipTap and every study pin stay byte-identical"
---

<objective>
Replace the Solid Bristle Motion blur law — FOURTH planning round, after three rejected proposals — with what the artist has been asking for since round 2: a REAL DIRECTIONAL BLUR of the painted stroke image. The artist's governing verdicts (verbatim, 2026-12-08):

Round 1 (tip-mask taps): "only re-sample the tip mask ... instead of smearing the deposited ink."
Round 2 (displaced wet-cover reads): "just you trying to do a sampling AGAIN ... do you know vector blur (called in video motion blur)?"
Round 3 (exposure-sweep unions): "why you dont apply just a blur ?" — "so 3 times you lied me to say me that you understood I want motion blur ?"

The orchestrator has told the artist the next delivery is a REAL blur of the painted stroke image. This plan delivers exactly that, and nothing else: ONE blur law, with the Motion row as the only knob. No tap/union/resample law of a mask or coverage field, no candidate picking among sampling variants.

THE MECHANISM. While a Solid Bristle stroke with Motion blur > 0 is live, the engine opens the existing stroke layer (the one the Edge/Opacity system already uses) and maintains a per-stroke BLUR MIRROR: two dedicated passes convolve the layer's raw film — cover, ink pair, thickness, surface law — along the per-texel TRAVEL DIRECTION stored by each dab. The kernel is the Edge-blur law's own shape (same cover-derived rim mask, same mask-confined min pair, same centre-anchored delta form, same blurred-product commitment), with 9 symmetric taps weighted (1 − |q|) at q = i/4 − 1 along ±dir: the camera-shutter exposure integral of the paint. The centre texel always keeps full weight, so the mark can never fade. The live display and the stroke-end commit then bind the MIRROR textures instead of the raw layer textures — with uBlurOn forced 0, the shipped neutral coefficient mix against the blurred film IS the film law — so what the artist sees while painting is exactly what commits, and the bake replays the same law. The Motion row (0..1000) scales the reach only: 0 is byte-identical (no layer by motion, no dirs, no mirror, shipped bindings).

DOCUMENTED DEVIATION from the orchestrator's point-validated design — placement, not law. The validated design called for the mlb helpers INLINE in the display and merge shaders, sampling a direction texture at "texture unit 16". Verification found that impossible: Engine.ts:954-957 enforces MAX_TEXTURE_IMAGE_UNITS >= 16, and the live solid layer display already binds EVERY unit 0-15 (0-9 the sheet, 10-13 the layer, 14 the marker, 15 the layer law) — unit 16 does not exist (GLES3 minimum is 16 units, indices 0-15; Apple GPUs expose exactly the minimum). The law is therefore implemented as a PRE-BLUR MIRROR in two dedicated programs (which have free units), and the display/merge shader SOURCES stay byte-identical: they only change WHICH textures they bind while a motion stroke is live. The kernel, the direction field, the reach formula, the mask-confined pair and the centre-anchored form are exactly the validated law; live = committed now holds by construction (both consumers read the same mirror), and the Edge law's shader text is untouched — a strictly smaller blast radius than the inline design.

Prerequisite (committed, do NOT redo): the harness `--angle` operand landed as 0f7fd96c0 (test) and 382ee3032 (feat). The .planning plan-doc commit 5953f34d7 touched only this PLAN.md. The temp manifest entry and mask from earlier rounds were reverted and never committed.

Guardrails (hard): the shader edits are (a) the additive STROKE_LAYER_MOTION snippet + three new program exports, (b) the SUBTRACTIVE seven-tap chain removal inside the non-study tipMask branch (replaced by `float t2 = t;`), (c) comment-only rewrites; the merge/display program SOURCES keep their exact bytes. The Engine edits are the motion gate/helpers, the mirror lifecycle and the binding ternaries; the edgeBlurUniforms uBlurOn value is identical at motion 0. `vitest run` only, never watch; no app server; no git push; the temporary mask + manifest entry are never committed and NO test suite runs while they exist; the artist acceptance checkpoint runs BEFORE any Studio UAT and the Studio UAT stays PENDING (human_needed).

Source audit:
- GOAL (quick 261208-ize): a real directional blur of the painted stroke image along travel, following curves, never fading; Motion blur 0 byte-identical; Solid Bristle only — COVERED by tasks 1-3.
- REQ (261208-ize): implement + pins RED-first, render the harness matrix (m0 byte-identical; m1000 directional at straight/90/45/curved + Wootha), blocking artist acceptance with the four-direction sheet, then identity + difference gates, full suite/check/build, SUMMARY with UAT PENDING — COVERED by tasks 1-3.
- RESEARCH: no RESEARCH.md; ground truth verified at HEAD dev (382ee3032): shaders.ts tipMask non-study branch (1335-1349 chain + 1350-1360 S1 arm), STROKE_LAYER_BLUR (2352-2412), merge/cover/relief/marker programs (2541-2652), displaySource layerMix (3087-3125); Engine.ts maxUnits (954-957), docTargets/layerTargets (1171-1199), layer lifecycle (1212-1395), mergeStrokeLayer (1415-1511), eachDab tipStrokeAngle (3897-3933), bindGather uTipMotionBlur/uTipStrokeAxis (4641/4646), bristleInk (4763-4835), bristleLayerInk (4933-5019), drawDisplay (5408-5534), program registry (~1018-1027); bristles.ts (390-470); the exact pins in solidMotif/solidMarker/edgeBlur/coverageLifecycle/relief tests. No open items.
- CONTEXT: the user rules (real blur only; vitest run only; no server; no push; temp entry never committed; checkpoint before UAT; UAT PENDING; motion-0 identity; every other brush/crop identical at 0; Edge strokes unchanged) — every item maps to a task or a verify gate.

Output: the live motion mirror blur with rewritten pins (RED-first), the four-direction acceptance contact sheet, the 8 identity + 3 study-m1000 difference gates, green suite/check/build for the Studio UAT dist, and a SUMMARY with the law description, reach formula, timings, carve-outs and PENDING UAT.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/solidMotif.test.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/edgeBlur.test.ts
@packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
@packages/efx-watercolor/src/playground/relief.test.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs
@packages/efx-watercolor/probe/medium-engine/probe.ts

Load Skill("efx-studio-paint") before touching the layer or its comments: the stroke layer is the transient per-stroke film (ink pair RGBA16F, layerFilm [cover, lateral-dead, law], layerRelief, mergeRelief), opened by layerStrokeActive, shown live by displayLayerFS as the SAME coefficient mix the stroke-end merge commits, committed once inside the stroke's undo transaction. The motion law rides that machinery untouched — it only changes what the live display and the merge READ while a motion stroke is live. Load Skill("spike-findings-efx-motion-editor") before running the harness (references/measurement-harness.md: the real engine in headless Chrome, never a CPU re-implementation, never the dev server; byte-identical neutrality control before believing any delta).

Where the law lives: the blur is GPU work in two new dedicated programs (strokeLayerMotionFilmFS pass B, strokeLayerMotionInkFS pass A) fed by the snippet STROKE_LAYER_MOTION; the direction field is written per dab by a third trivial program (strokeLayerDirFS). The Engine owns the lifecycle (ensure/begin/refresh) and the binding switch. The tipMask edit is purely subtractive: the old dU/seven-tap MAX block becomes `float t = tipTap(v, fract(u), sj); float t2 = t;`, keeping the S1 arm (it already starts from t2), the tail, the study branch and the uniform declarations byte-identical. `uTipMotionBlur` stays declared and bound (the gather's binding table is untouched); no gather arm reads it after this plan.

Determinism and replay: every dir value derives from tipStrokeAngle, a pure function of the dab script; the mirror is recomputed from the raw layer by deterministic GPU passes. The re-bake replays the stroke script through scriptBegin/scriptDab/scriptEnd, which opens and commits the SAME layer through the same code, so the replay renders what first paint rendered.

The live = committed proof (normalised-convolution algebra), for every consumer:
- Edge law (uBlurOn > 0): aEff = weight·slbCover(raw) and contribution = weight·slbProduct(raw) = weight·K⊛(a0·c0).
- Motion binding (uBlurOn 0, mirror bound): slbCover returns the raw mirror cover = coverB = K⊛(a0); slbProduct returns coverB·(K⊛(a0·c0)/coverB) = K⊛(a0·c0); the shipped neutral mix/e laws then compute film_S·(1 − weight·coverB) + weight·K⊛(a0·c0) on BOTH sides (the merge's passes and the display's layer block, the relief path relief_S + weight·K⊛(a0·relief), the marker path's union on K⊛(a0·law), and the cover pass's union at weight·coverB). The live display and the commit therefore evaluate ONE blur over ONE film, by construction. The Edge law itself never runs with these bindings (motion forces uBlurOn 0), and the Edge law's bytes at Edge blur > 0 / motion 0 are unchanged because its uniform value and its bound textures are unchanged.

Scope notes (documented, not defects):
- A motion stroke runs on the LAYER path (the gate opens the layer for it). The layer's deposit law equals the sheet law per dab (Skill("efx-studio-paint")'s one law), and the layer's pickup arm rides the ink, so colour pickup composes with the blur.
- The thickness (relief) blurs WITH the film — the impasto smears along the stroke, which is the physically consistent read of a planar blur.
- Motion supersedes Edge blur while both are > 0 (edgeBlurUniforms forces uBlurOn 0 under the motion arm, and the mirror is the blur). Motion 0 or any non-motion stroke binds the Edge law exactly as shipped.
- The mirror is transient (~26 B/px: RG16F dir + 2xRGBA16F ink + 3xR16F film), allocated lazily on the first motion dab and reused across strokes; it is cleared once per stroke and refreshed incrementally (a dirty union of each dab rect grown by 2x reach), plus one final refresh at the commit — never a full-sheet pass per frame.
</context>

<motion_blur_law>
<!-- The EXACT edits, applied VERBATIM by the executor in Task 1 after the RED pins. -->

<shader_snippet>
<!-- In shaders.ts, insert immediately AFTER the closing backtick of STROKE_LAYER_BLUR (line 2412, `}`;`), BEFORE the STROKE_LAYER_ALPHA doc comment: -->

```ts
/**
 * quick 261208-ize — THE MOTION LAYER BLUR: a REAL directional blur of the
 * stroke layer's film along the stored per-texel travel direction.
 *
 * Sibling of STROKE_LAYER_BLUR and deliberately built from the same law: the
 * SAME cover-derived rim mask (D-03 mean9), the SAME mask-confined min pair
 * (D-06), the SAME centre-anchored delta form, the SAME product-before-pair
 * commitment (D-05: one blurred product per channel, never the product of two
 * blurred fields). What differs is the TAP SET: 9 symmetric taps along ±dir at
 * quarter steps (q = i/4 − 1 in [-1, 1]) with triangle weights (1 − |q|) —
 * the camera-shutter exposure integral; the weights sum to 4 (fixed divisor
 * 4; out-of-sheet channel taps DROPPED, never renormalised), so every output
 * is a convex mix and the centre texel never fades.
 *
 * NEUTRAL BY BRANCH: uMlbOn is 0 unless a Solid Bristle motion stroke is
 * live; every helper then returns its raw sample. The merge and display
 * programs never declare these uniforms — the Edge law's text stays
 * byte-identical. Only the motion mirror programs interpolate this snippet.
 */
export const STROKE_LAYER_MOTION = `
uniform float uMlbOn;       // 1 while a Solid Bristle motion stroke is live
uniform float uMlbReach;    // the row's reach in document texels, each way
uniform vec2 uMlbSheet;     // the sheet size, document texels
uniform sampler2D uMlbDir;  // RG16F: the per-texel travel unit vector

float mlbMask(sampler2D coverTex, vec2 uv){
  if (uMlbOn <= 0.0) return 0.0;
  float m = clamp(texture(coverTex, uv).x, 0.0, 1.0);
  vec2 step0 = uMlbReach / max(uMlbSheet, vec2(1.0));
  for (int i = 0; i < 8; i++){
    float a = float(i) * 0.7853981633974483;               // π/4
    vec2 tap = uv + vec2(cos(a), sin(a)) * step0;
    if (tap.x >= 0.0 && tap.y >= 0.0 && tap.x <= 1.0 && tap.y <= 1.0){
      m += clamp(texture(coverTex, tap).x, 0.0, 1.0);
    }
  }
  return clamp(2.0 * (1.0 - m / 9.0), 0.0, 1.0);
}

// D-06: the mask-CONFINED pair — min, never the mean (the mean would drag a
// zero-mask core at half weight; min exchanges exactly nothing).
float mlbPair(float mC, float mT){
  return min(mC, mT);
}

// The blurred raw field along ±dir: centre-anchored delta over 9 symmetric
// triangle-weighted taps. A zero direction vector degrades to the identity.
float mlbField(sampler2D fieldTex, sampler2D coverTex, vec2 uv){
  float v = texture(fieldTex, uv).x;
  if (uMlbOn <= 0.0) return v;
  vec2 dv = texture(uMlbDir, uv).xy;
  vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);
  vec2 step1 = dir * (uMlbReach / max(uMlbSheet, vec2(1.0)));
  float mC = mlbMask(coverTex, uv);
  float sum = 0.0;
  for (int i = 0; i < 9; i++){
    float q = float(i) * 0.25 - 1.0;
    vec2 tap = uv + step1 * q;
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    sum += (1.0 - abs(q)) * mlbPair(mC, mlbMask(coverTex, tap)) * (texture(fieldTex, tap).x - v);
  }
  return v + sum * 0.25;
}

// D-05: the ONE committed-channel gather — the raw cover multiplies the raw
// channel BEFORE the pair weight: blur(a0·channel0), never blur(a0)·blur(c0).
vec4 mlbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv){
  vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);
  if (uMlbOn <= 0.0) return v;
  vec2 dv = texture(uMlbDir, uv).xy;
  vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);
  vec2 step1 = dir * (uMlbReach / max(uMlbSheet, vec2(1.0)));
  float mC = mlbMask(coverTex, uv);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 9; i++){
    float q = float(i) * 0.25 - 1.0;
    vec2 tap = uv + step1 * q;
    if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;
    sum += (1.0 - abs(q)) * mlbPair(mC, mlbMask(coverTex, tap)) * (texture(coverTex, tap).x * texture(channelTex, tap) - v);
  }
  return v + sum * 0.25;
}`;
```
</shader_snippet>

<shader_programs>
<!-- In shaders.ts, insert immediately AFTER the strokeLayerClearFS export (its closing `}`;` at ~2443), BEFORE the bristleCoverLayerFS doc comment. Use `${HEADER}` exactly as strokeLayerClearFS does. Then register all three programs in the Engine beside the other strokeLayer* entries (see engine_wiring G). -->

```ts
/**
 * quick 261208-ize — the DIRECTION WRITE: one tiny pass stamps a dab's local
 * travel tangent (tipStrokeAngle — the per-dab field eachDab maintains; NEVER
 * the brush angle the gather rotates by) into the RG16F direction target over
 * the dab rect grown by the blur reach.
 */
export const strokeLayerDirFS = `${HEADER}
uniform vec2 uDirVec;      // the dab's travel tangent, aspect-corrected doc frame
layout(location=0) out vec4 o0;
void main(){
  o0 = vec4(uDirVec, 0.0, 0.0);
}`;

/**
 * quick 261208-ize — MOTION MIRROR PASS B (runs FIRST): the directional blur
 * of the raw layer FILM. o0 is the raw-field blurred cover (the ONE weight);
 * the relief is stored NORMALISED by that cover (product / cover, guarded);
 * the law channel is a raw-field blur, exactly the value the Edge law's
 * slbCover(layerLaw) would return. The merge and the display then bind these
 * textures in place of the raw layer, with uBlurOn forced 0 — the shipped
 * neutral mix against the blurred film IS the film law (see the plan's
 * algebra), so live = committed by construction.
 */
export const strokeLayerMotionFilmFS = `${HEADER}
uniform vec2 uOutSize;
uniform sampler2D uCoverR;   // raw layer cover (layerFilm attachment 0)
uniform sampler2D uReliefR;  // raw layer thickness (layerRelief)
uniform sampler2D uLawR;     // raw layer surface law (layerFilm attachment 2)
layout(location=0) out vec4 o0;   // coverB
layout(location=1) out vec4 o1;   // reliefB / coverB
layout(location=2) out vec4 o2;   // lawB
${STROKE_LAYER_MOTION}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  float coverB = mlbField(uCoverR, uCoverR, uv);
  float inv = coverB > 1e-4 ? 1.0 / coverB : 0.0;
  o0 = vec4(coverB, 0.0, 0.0, 0.0);
  o1 = vec4(mlbProduct(uReliefR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);
  o2 = vec4(mlbField(uLawR, uCoverR, uv), 0.0, 0.0, 0.0);
}`;

/**
 * quick 261208-ize — MOTION MIRROR PASS A: the ink pair's directional blur,
 * normalised by pass B's blurred cover so the shipped neutral mix
 * (mix(film_S, layerA, weight·coverB)) reconstructs weight·blur(a0·channel0).
 * Runs AFTER pass B; reads the CURRENT raw layer ink (the read halves are the
 * authoritative deposit state inside a stroke).
 */
export const strokeLayerMotionInkFS = `${HEADER}
uniform vec2 uOutSize;
uniform sampler2D uCoverR;   // raw layer cover (the product + mask operand)
uniform sampler2D uCoverB;   // pass B's blurred cover (the divisor)
uniform sampler2D uInkAR;    // raw layer ink, A half
uniform sampler2D uInkBR;    // raw layer ink, B half
layout(location=0) out vec4 o0;   // blur(a0·inkA) / coverB
layout(location=1) out vec4 o1;   // blur(a0·inkB) / coverB
${STROKE_LAYER_MOTION}
void main(){
  vec2 uv = gl_FragCoord.xy / uOutSize;
  float coverB = texture(uCoverB, uv).x;
  float inv = coverB > 1e-4 ? 1.0 / coverB : 0.0;
  o0 = mlbProduct(uInkAR, uCoverR, uv) * inv;
  o1 = mlbProduct(uInkBR, uCoverR, uv) * inv;
}`;
```
</shader_programs>

<shader_removal>
<!-- In shaders.ts STUDY_TIP_MASK's non-study branch, replace this exact span (lines 1335-1349, verbatim at HEAD):

  // The arc smear dose stays blur*0.005 half-widths at every Sampling value:
  // u advances 0.5 per half-width, so dU is the physical smear.
  float dU = uTipMotionBlur * 0.0025;
  float t = tipTap(v, fract(u), sj);
  float t2 = mix(
    t,
    max(max(
      tipTap(v, fract(u + dU), sj),
      tipTap(v, fract(u - dU), sj)),
      max(t, max(
        tipTap(v, fract(u + dU * 0.6667), sj),
        max(tipTap(v, fract(u - dU * 0.6667), sj),
          max(tipTap(v, fract(u + dU * 0.3333), sj),
            tipTap(v, fract(u - dU * 0.3333), sj)))))),
    step(1e-4, uTipMotionBlur));

with: -->

```
  // Motion blur moved to the ENGINE's stroke layer (2026-12-08, round 3 — the
  // real directional blur): the layer film is convolved along the per-dab
  // travel direction (STROKE_LAYER_MOTION), so the tip mask carries NO motion
  // arm. The retired chain only re-read the mask at shifted arc coordinates —
  // density, never a smear of the paint.
  float t = tipTap(v, fract(u), sj);
  float t2 = t;
```

<!-- The S1 arm below (`float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;` ... `t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));`) and the tail `float th = uRough * 0.45; return smoothstep(th, th + 0.5, t2);` are BYTE-IDENTICAL. -->
</shader_removal>

<engine_wiring>
<!-- Every Engine.ts edit, verbatim. Line anchors are at HEAD dev (382ee3032). -->

<A_fields>
<!-- After the layer field declarations (~865-874, after `private layerRect: Rect | null = null;`): -->

```ts
  /** 261208-ize: the motion mirror — the directional blur of this stroke's
   *  layer film. layerDir is the RG16F per-texel travel vector; motionInk is
   *  the normalised blurred ink pair; motionFilm is [coverB, reliefB/coverB,
   *  lawB]. Allocated lazily on the first motion dab, zeroed once per stroke,
   *  disposed with the document through layerTargets(). */
  private layerDir: Target | null = null;
  private motionInk: DoubleTarget | null = null;
  private motionFilm: Target | null = null;
  private motionMirrorStroke: Stroke | null = null;
  private motionMirrorDirty: Rect | null = null;
  private motionMirrorFull = false;
  private motionMirrorFresh = false;
  private motionMirrorReach = -1;
  private mlbStrokeRadius = 0;
```
</A_fields>

<B_programs>
<!-- In the program registry beside the other strokeLayer* entries (~1018-1027), following the same pattern: -->

```ts
      this.programs.strokeLayerDir = this.g.program(S.strokeLayerDirFS);
      this.programs.strokeLayerMotionInk = this.g.program(S.strokeLayerMotionInkFS);
      this.programs.strokeLayerMotionFilm = this.g.program(S.strokeLayerMotionFilmFS);
```
</B_programs>

<C_helpers>
<!-- Insert these five methods BETWEEN layerTargets() (its closing `}` before `private layerStrokeActive(`) and layerStrokeActive(). Order matters: motionLayerActive must precede the layerStrokeActive slice used by the pins. -->

```ts
  /** 261208-ize: the Motion blur row's live arm — Solid Bristle only, and 0 is
   *  off (no layer by motion, no mirror, no dirs: the bytes are the shipped
   *  ones). Read LIVE, never captured at open, so the row moves the display
   *  and the commit together. */
  private motionLayerActive(): boolean {
    return this.brush.id === 'bristle-solid' && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;
  }

  /** 261208-ize: the Motion row's reach in document texels each way —
   *  dose(0..1) · SOLID_MOTION_REACH_RADII · the stroke radius captured at the
   *  first dab (doc heights -> texels through dh). Exactly 0 when the motion
   *  arm is off, so every rect and bind stays the shipped one. */
  private mlbReachTexels(): number {
    if (!this.motionLayerActive() || this.mlbStrokeRadius <= 0) return 0;
    return (clamp(this.solidTuning.tipMotionBlur, 0, 1000) / 1000) * SOLID_MOTION_REACH_RADII * this.mlbStrokeRadius * this.dh;
  }

  /** 261208-ize: allocate the motion mirror on demand (it survives strokes;
   *  forgetLayer() nulls, createDocument disposes through docTargets). The
   *  direction is NEAREST — texel-exact travel vectors, never interpolated
   *  across a tangent discontinuity. */
  private ensureMotionMirror() {
    if (this.layerDir !== null && this.motionInk !== null && this.motionFilm !== null) return;
    const { gl, g } = this;
    this.layerDir = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);
    this.motionInk = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    this.motionFilm = g.target(this.dw, this.dh, [HALF_FLOAT_R, HALF_FLOAT_R, HALF_FLOAT_R], gl.LINEAR);
  }

  /** 261208-ize: per-stroke mirror preparation. The targets are zeroed ONCE
   *  per stroke — the refresh below only rewrites the stroke's own footprint,
   *  so any texel it has not touched must read cover 0 (a stale mirror would
   *  ghost the previous stroke through the consumers' cover gate). A mid-
   *  stroke Motion 0->>0 start needs the same zeroing, hence the stroke guard
   *  rather than an openLayer-only call site. */
  private beginMotionMirror() {
    this.ensureMotionMirror();
    if (this.motionMirrorStroke === this.layerStroke) return;
    this.motionMirrorStroke = this.layerStroke;
    const { g } = this;
    g.clearTarget(this.layerDir!);
    g.clearTarget(this.motionInk!.read);
    g.clearTarget(this.motionInk!.write);
    g.clearTarget(this.motionFilm!);
    this.motionMirrorDirty = null;
    this.motionMirrorFull = true;
    this.motionMirrorFresh = false;
    this.motionMirrorReach = -1;
  }

  /** 261208-ize: rebuild the motion mirror — the directional blur of the raw
   *  layer film, in the Edge law's confined-pair centre-anchored form, along
   *  the stored per-texel travel vector. Called by the live display before its
   *  binds and by the commit before its passes; a clean mirror (fresh at the
   *  same reach) is reused, so the cost is at most one refresh per dirty
   *  display frame plus one at the commit. Pass B (film) runs first; pass A
   *  (ink) divides by pass B's blurred cover. */
  private refreshMotionMirror() {
    if (!this.motionLayerActive() || this.layerStroke === null || this.layerRect === null) return;
    this.beginMotionMirror();
    const reach = this.mlbReachTexels();
    if (this.motionMirrorFresh && this.motionMirrorReach === reach) return;
    const { gl, g } = this;
    let region: Rect;
    if (this.motionMirrorFull || this.motionMirrorReach !== reach || this.motionMirrorDirty === null) {
      // The full read footprint: the layer rect grown by the reach (the raw
      // layer is cover 0 everywhere else, so outside this region the mirror
      // value is the begin() zero and every consumer gates it out).
      const grow = Math.ceil(reach) + 1;
      region = {
        x0: Math.max(0, this.layerRect.x0 - grow),
        y0: Math.max(0, this.layerRect.y0 - grow),
        x1: Math.min(this.dw, this.layerRect.x1 + grow),
        y1: Math.min(this.dh, this.layerRect.y1 + grow),
      };
    } else {
      region = this.motionMirrorDirty;
    }
    // Pass B: the film mirror — blurred cover, normalised relief, blurred law.
    const f = this.programs.strokeLayerMotionFilm;
    f.bind();
    gl.disable(gl.BLEND);
    gl.uniform1f(f.u.uMlbOn!, 1);
    gl.uniform1f(f.u.uMlbReach!, reach);
    gl.uniform2f(f.u.uMlbSheet!, this.dw, this.dh);
    gl.uniform1i(f.u.uMlbDir!, g.bindTex(0, this.layerDir!.tex[0]!));
    gl.uniform1i(f.u.uCoverR!, g.bindTex(1, this.layerFilm!.tex[0]!));
    gl.uniform1i(f.u.uReliefR!, g.bindTex(2, this.layerRelief!.tex[0]!));
    gl.uniform1i(f.u.uLawR!, g.bindTex(3, this.layerFilm!.tex[2]!));
    gl.uniform2f(f.u.uOutSize!, this.dw, this.dh);
    g.draw(this.motionFilm!, region);
    // Pass A: the ink pair, normalised by pass B's blurred cover.
    const a = this.programs.strokeLayerMotionInk;
    a.bind();
    gl.disable(gl.BLEND);
    gl.uniform1f(a.u.uMlbOn!, 1);
    gl.uniform1f(a.u.uMlbReach!, reach);
    gl.uniform2f(a.u.uMlbSheet!, this.dw, this.dh);
    gl.uniform1i(a.u.uMlbDir!, g.bindTex(0, this.layerDir!.tex[0]!));
    gl.uniform1i(a.u.uCoverR!, g.bindTex(1, this.layerFilm!.tex[0]!));
    gl.uniform1i(a.u.uCoverB!, g.bindTex(2, this.motionFilm!.tex[0]!));
    gl.uniform1i(a.u.uInkAR!, g.bindTex(3, this.layerInk!.read.tex[0]!));
    gl.uniform1i(a.u.uInkBR!, g.bindTex(4, this.layerInk!.read.tex[1]!));
    gl.uniform2f(a.u.uOutSize!, this.dw, this.dh);
    g.draw(this.motionInk!.read, region);
    this.motionMirrorFresh = true;
    this.motionMirrorFull = false;
    this.motionMirrorDirty = null;
    this.motionMirrorReach = reach;
  }
```
</C_helpers>

<D_gate>
<!-- layerStrokeActive (~1212-1220): the return gains the motion arm. -->

```ts
    return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())
      && s.tool === 'brush' && isBristleResponse(this.brush);
```
</D_gate>

<E_lifecycle>
<!-- openLayer (~1250-1265): AFTER the existing clears/field sets, before the method returns, add the per-stroke motion resets:

    this.motionMirrorStroke = null;
    this.motionMirrorFresh = false;
    this.mlbStrokeRadius = 0;

("the first motion dab's beginMotionMirror clears the targets" — no open-time clear needed.)

discardLayer (~1273-1285): with the unconditional bookkeeping resets AFTER the `if (this.layerOpen) { ... }` guard (where layerOpen/layerStroke/layerRect are reset), add the same three lines:
    this.motionMirrorStroke = null;
    this.motionMirrorFresh = false;
    this.mlbStrokeRadius = 0;

forgetLayer (~1288-1298): with the other nulls, add:
    this.layerDir = null;
    this.motionInk = null;
    this.motionFilm = null;
    this.motionMirrorStroke = null;
    this.motionMirrorDirty = null;
    this.motionMirrorFull = false;
    this.motionMirrorFresh = false;
    this.motionMirrorReach = -1;
    this.mlbStrokeRadius = 0;
(forgetLayer still never disposes — disposal rides docTargets/disposeTargets.)

commitLayer (~1305-1331): replace the grow line exactly:
    const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;
(at motion 0 and for every Edge stroke, max(layerBlurRadius, 0) = layerBlurRadius — the shipped grow.)

layerTargets (~1196-1199): keep the pinned guard line and the five entries VERBATIM, then append the mirror entries:

```ts
  private layerTargets(): Target[] {
    if (this.layerInk === null || this.layerFilm === null || this.layerRelief === null || this.mergeRelief === null) return [];
    const targets: Target[] = [this.layerInk.read, this.layerInk.write, this.layerFilm, this.layerRelief, this.mergeRelief];
    // 261208-ize: the motion mirror rides the document accounting too (only
    // allocated for a motion stroke; never a null in the list).
    if (this.motionInk !== null) targets.push(this.motionInk.read, this.motionInk.write);
    if (this.motionFilm !== null) targets.push(this.motionFilm);
    if (this.layerDir !== null) targets.push(this.layerDir);
    return targets;
  }
```

edgeBlurUniforms (~1356-1365): replace the uBlurOn bind exactly:
    gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);
(a motion stroke supersedes Edge blur while it is live; motion 0 and every non-motion stroke bind the shipped value.) The other three binds and the call sites are unchanged.
-->
</E_lifecycle>

<F_merge_bindings>
<!-- mergeStrokeLayer (~1415-1511). At the top, after `this.mergeDraws++;`: -->

```ts
    // 261208-ize: a motion stroke's commit reads the SAME mirror the live
    // display shows — refresh it (incremental; a clean mirror is reused)
    // before the passes bind it. Live = committed by construction.
    const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    if (motion) this.refreshMotionMirror();
```

<!-- Pass 1 binds become: -->
```ts
    gl.uniform1i(m.u.uLayerA!, g.bindTex(4, motion ? this.motionInk!.read.tex[0]! : this.layerInk!.read.tex[0]!));
    gl.uniform1i(m.u.uLayerB!, g.bindTex(5, motion ? this.motionInk!.read.tex[1]! : this.layerInk!.read.tex[1]!));
    gl.uniform1i(m.u.uCoverL!, g.bindTex(6, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
```
<!-- Pass 2 cover bind: -->
```ts
    gl.uniform1i(c.u.uCoverL!, g.bindTex(1, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
```
<!-- Pass 3 binds: -->
```ts
    gl.uniform1i(r.u.uReliefL!, g.bindTex(1, motion ? this.motionFilm!.tex[1]! : this.layerRelief!.tex[0]!));
    gl.uniform1i(r.u.uCoverL!, g.bindTex(2, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
```
<!-- Pass 4 law bind: -->
```ts
      gl.uniform1i(k.u.uLayerLaw!, g.bindTex(1, motion ? this.motionFilm!.tex[2]! : this.layerFilm!.tex[2]!));
```
<!-- Everything else in mergeStrokeLayer (blend states, edgeBlurUniforms calls, the copy-back blits, the last-touch stamp) is unchanged. Out-of-mirror texels read the begin() zero: coverB 0 -> aEff 0 -> the endpoint copies the sheet; relief weight 0; law union no-op. -->
</F_merge_bindings>

<G_display_bindings>
<!-- drawDisplay (~5408-5534). After the solidPick const, before the program pick: -->

```ts
    // 261208-ize: a live Solid Bristle motion stroke binds its blur MIRROR
    // instead of the raw layer — the SAME targets the merge commits. The
    // refresh is incremental; a clean mirror is reused.
    const motion = layerLive && this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    if (motion) this.refreshMotionMirror();
```

<!-- The layerLive bind block (10-13) becomes: -->
```ts
      gl.uniform1i(p.u.uLayerA, g.bindTex(10, motion ? this.motionInk!.read.tex[0] : this.layerInk!.read.tex[0]));
      gl.uniform1i(p.u.uLayerB, g.bindTex(11, motion ? this.motionInk!.read.tex[1] : this.layerInk!.read.tex[1]));
      gl.uniform1i(p.u.uLayerCover, g.bindTex(12, motion ? this.motionFilm!.tex[0] : this.layerFilm!.tex[0]));
      gl.uniform1i(p.u.uLayerRelief, g.bindTex(13, motion ? this.motionFilm!.tex[1] : this.layerRelief!.tex[0]));
```
<!-- The uSolidLive/uLayerLaw lines (5528/5531); the law bind becomes: -->
```ts
      if (layerLive) gl.uniform1i(p.u.uLayerLaw, g.bindTex(15, motion ? this.motionFilm!.tex[2] : this.layerFilm!.tex[2]));
```
<!-- Everything else in drawDisplay is unchanged (the display/merge shader SOURCES never change; with uBlurOn 0 the shipped neutral layer block reads the mirror: slbCover(uLayerCover) returns coverB, slbProduct returns the blurred product, the blurInk correction is 0 by construction, and the relief/marker arms evaluate the blurred law — the algebra in <context>). -->
</G_display_bindings>

<H_dir_write>
<!-- bristleLayerInk (~4933-5019): insert at the method's END, AFTER the final `this.layerRect = union(this.layerRect, rect);` line, using the method's dab `rect` local: -->

```ts
    // 261208-ize: the per-texel travel-direction field. Every texel the blur
    // can reach from this dab must carry this dab's LOCAL TANGENT — the same
    // tipStrokeAngle eachDab maintains for the tip frame, NEVER the brush
    // angle the gather rotates by — so the write rect grows by the blur
    // reach. The raw film change also invalidates the mirror over reach +
    // reach around the dab rect (a later refresh rewrites that union only).
    if (this.motionLayerActive()) {
      this.beginMotionMirror();
      if (this.mlbStrokeRadius <= 0) this.mlbStrokeRadius = r;
      const reach = this.mlbReachTexels();
      const grow = Math.ceil(reach) + 1;
      const dirRect = {
        x0: Math.max(0, rect.x0 - grow),
        y0: Math.max(0, rect.y0 - grow),
        x1: Math.min(this.dw, rect.x1 + grow),
        y1: Math.min(this.dh, rect.y1 + grow),
      };
      const q = this.programs.strokeLayerDir;
      q.bind();
      gl.disable(gl.BLEND);
      gl.uniform2f(q.u.uDirVec!, Math.cos(this.tipStrokeAngle), Math.sin(this.tipStrokeAngle));
      g.draw(this.layerDir!, dirRect);
      const spill = grow + Math.ceil(reach);
      const dirty = {
        x0: Math.max(0, rect.x0 - spill),
        y0: Math.max(0, rect.y0 - spill),
        x1: Math.min(this.dw, rect.x1 + spill),
        y1: Math.min(this.dh, rect.y1 + spill),
      };
      this.motionMirrorDirty = this.motionMirrorDirty === null ? dirty : union(this.motionMirrorDirty, dirty);
      this.motionMirrorFresh = false;
    }
```
</H_dir_write>

<I_imports_comments>
<!-- Engine.ts: add SOLID_MOTION_REACH_RADII to the './bristles' import list. Comment-only rewrites: the bindGather comment near the uTipMotionBlur bind (~4634-4637, "Motion blur stays the arc smear") -> one sentence: the row now scales the stroke layer's directional blur reach; the gather binds it for the panel but no gather arm reads it. bristles.ts: the tipMotionBlur doc (~399-403, "seven MAX-combined taps along the cumulative stroke ARC...") and the SOLID_TUNING_BANDS comment (~461-466, "Motion blur runs seven MAX taps and reaches 1000 (no average, no fade)") -> the real directional layer-blur description (names/types/values untouched). shaders.ts: the sampler-rows bullet (~1314-1317, "Motion blur is seven MAX taps along the ARC...") and the SOLID_GATHER_UNIFORMS uTipMotionBlur declaration comment (~1214-1222) -> deposit-time engine blur; the declaration and its binding stay. solidMotif.test.ts (~176-180) and solidMarker.test.ts (~921-927) motion prose -> the directional layer blur. -->
</I_imports_comments>
</engine_wiring>

<bristles_constants>
<!-- In bristles.ts, insert immediately after `export const SOLID_TIP_MOTION_BLUR_MAX = 1000;` (line 421): -->

```ts
/** 261208-ize: Motion blur — the REAL directional blur of the painted stroke
 *  image (the artist's definition: "vector blur, called in video motion
 *  blur"). While a Solid Bristle stroke with the row > 0 is live, the engine
 *  convolves the stroke layer's film along the per-texel travel direction;
 *  the row 0..1000 maps linearly to a reach of up to this many stroke radii
 *  each way (0 = off, byte-identical). Not a mask resample, not a union of
 *  impressions — a blur of the paint. */
export const SOLID_MOTION_REACH_RADII = 1.5;
```
</bristles_constants>
</motion_blur_law>

<motion0_identity>
At Motion blur 0 — the row's 0, or ANY non-bristle-solid brush at any value — the shipped bytes are reproduced EXACTLY, by construction at every edit site:

1. `motionLayerActive()` = `brush.id === 'bristle-solid' && clamp(tipMotionBlur, 0, 1000) > 0` = false. The gate's new disjunct contributes false: `(edgeFade > 0 || edgeBlur > 0 || false)` = the shipped OR, so no layer is opened by motion and every non-solid brush's gate value is the shipped one.
2. `mlbReachTexels()` = 0 (the motion arm is off): `commitLayer`'s grow = `Math.ceil(Math.max(layerBlurRadius(), 0)) + 1` = the shipped `Math.ceil(layerBlurRadius()) + 1`; `refreshMotionMirror()` early-returns; the dir-write block is skipped (no allocation, no dir draws, no dirty marks).
3. `edgeBlurUniforms` binds `this.params.edgeBlur > 0 && !false ? 1 : 0` = the shipped expression's value for every stroke without a motion arm — Edge strokes keep uBlurOn exactly as before (and any stroke with the row > 0 on a non-solid brush too).
4. All binding ternaries reduce to their else arms: merge pass 1/2/3/4 bind `this.layerInk!.read.tex[...]`, `this.layerFilm!.tex[...]`, `this.layerRelief!.tex[0]!`; the display binds units 10-13/15 to the raw layer exactly as at HEAD. The merge/display shader SOURCES are untouched, so their programs are byte-identical.
5. The tipMask: the retired line evaluated `t2 = mix(t, chain, step(1e-4, uTipMotionBlur))`; at uTipMotionBlur = 0 the gate is `step(1e-4, 0) = 0`, and GLSL mix(x, y, 0) returns x EXACTLY (the chain is finite, so y·0 contributes exactly 0). The replacement `float t2 = t;` is the same value — the S1 arm below (which starts from t2) and the tail smoothstep are byte-identical.

Both the arithmetic above and the empirical proof are required: the 8 pre/post sha256 identity gates (text tip at 0 in four geometries, the three study crops at 0, the bristle-round + Wootha pair at 1000) plus the full suite.
</motion0_identity>

<pins>
<!-- Exact pin rewrites. Written RED-first in Task 1 (tests commit first, source second). All other pins in these files stay byte-identical. Baselines are recorded as [HEAD=<n> EXPECT<op><n>]. -->

<solid_motif>
solidMotif.test.ts (the test at ~171-222, 'gives every other tip the ARC-anchored stroke-frame law...'):
- Prose ~176-180: replace "Motion blur is seven MAX taps along the arc in half-widths." with "Motion blur is a real directional blur of the stroke layer's film in the engine (STROKE_LAYER_MOTION); the mask carries no motion arm."
- REPLACE lines ~190-192 (the comment + `expectContains(surface, 'float dU = uTipMotionBlur * 0.0025;')`) with:
    expectContains(surface, 'float t2 = t;')
- DELETE lines ~209-211 (the comment "The motion taps shift the ARC (u +- dU)..." and the two expectContains: `'tipTap(v, fract(u + dU), sj)'`, `'tipTap(v, fract(u - dU), sj)'`).
- KEEP line ~212 `expectNotContains(surface, 'vec2(fract(u), v)')`.
- REPLACE line ~213 (`expectContains(surface, 'step(1e-4, uTipMotionBlur));')`) with the retired-chain negative:
    // The retired seven-tap MAX chain may never return [HEAD=1 EXPECT==0].
    expectNotContains(surface, 'max(max(\n      tipTap')
- KEEP every other pin byte-identical: the S1 block (`'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;'`, `'tipTap(v, fract(u + sDose * 0.1667), sj)'`, `'t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));'`), every tipTap/rotation/Blur/study pin, `'float t = tipTap(v, fract(u), sj);'`, `expectNotContains(surface, 'repeatGain')`, and the tail pins `'float th = uRough * 0.45;'` / `'return smoothstep(th, th + 0.5, t2);'`.
</solid_motif>

<solid_marker>
solidMarker.test.ts (the surface token loop ~932-967):
- Prose ~921-927: replace "Motion blur runs seven MAX taps along the arc in half-widths." with "Motion blur is a real directional blur of the stroke layer's film in the engine; the mask carries no motion arm."
- DELETE these tokens from the loop: 'float dU = uTipMotionBlur * 0.0025;' (~943), 'tipTap(v, fract(u + dU), sj)' (~956), 'tipTap(v, fract(u - dU), sj)' (~957), 'step(1e-4, uTipMotionBlur));' (~958).
- ADD token: 'float t2 = t;'
- ADD after the loop: `// The retired seven-tap MAX chain may never return [HEAD=1 EXPECT==0].` + `expectNotContains(surface, 'max(max(\n      tipTap')`
- KEEP 'uniform float uTipMotionBlur;' (~966 — the declaration stays), every S1/tipTap/study/Blur token, `expectNotContains(surface, 'vec2(fract(u), v)')` and `expectNotContains(surface, 'repeatGain')`.
</solid_marker>

<edge_blur>
edgeBlur.test.ts — the shared-literal count pins now cover BOTH kernels (the motion snippet duplicates the mask/pair/product law inside its own template). Update, with a one-line comment on each:
- Line ~209 `countOccurrences(SHADERS, 'return min(mC, mT);')`: 1 -> 2 (slbPair + mlbPair).
- Line ~213 `countOccurrences(SHADERS, 'vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);')`: 1 -> 2 (slbProduct + mlbProduct).
- Line ~223 `countOccurrences(SHADERS, 'float m = clamp(texture(coverTex, uv).x, 0.0, 1.0);')`: 1 -> 2 (slbMask + mlbMask).
- Line ~225 `countOccurrences(SHADERS, 'return clamp(2.0 * (1.0 - m / 9.0), 0.0, 1.0);')`: 1 -> 2.
- Line ~227 `countOccurrences(SHADERS, 'if (tap.x >= 0.0 && tap.y >= 0.0 && tap.x <= 1.0 && tap.y <= 1.0){')`: 1 -> 2.
- Line ~229 `countOccurrences(SHADERS, 'if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;')`: 2 -> 4 (slbCover + slbProduct + mlbField + mlbProduct).
- Lines ~153/156/215/216/217/218/233-239 are UNCHANGED (`${STROKE_LAYER_BLUR}` stays 5; the 16-ring/`i % 8`/uBlurOn pins stay; uBlurReach/uBlurSheet stay 1).
- Engine pins:
  - Line ~440 gate: -> `expect(gate.includes('return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())')).toBe(true)`
  - Line ~448 uBlurOn bind: -> `expect(bind.includes('gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);')).toBe(true)`
  - Line ~461 `countOccurrences(ENGINE, 'this.edgeBlurUniforms(')` stays 5 (no new call sites).
  - Line ~491 grow: -> `expect(body.includes('const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;')).toBe(true)`
- Header law list (~11-66): extend law 2's prose with one line — a SIBLING snippet STROKE_LAYER_MOTION (defined once, two mirror-program consumers) reuses the same masked law with 9 directional taps; the Edge snippet's five consumers are unchanged.
</edge_blur>

<coverage_lifecycle>
coverageLifecycle.test.ts:
- Lines ~575-578 gate: replace the expectContains string with
    'return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && s.tool === \'brush\' && isBristleResponse(this.brush);'
- Line ~625 grow: replace 'const grow = Math.ceil(this.layerBlurRadius()) + 1;' with 'const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;'
- Lines ~734-740 layerTargets: KEEP both pins (the five entries + the exact guard line); they now live in `const targets: Target[] = [...]` exactly as before.
- Lines ~742-759 forgetLayer reset list: ADD 'this.layerDir = null;', 'this.motionInk = null;', 'this.motionFilm = null;', 'this.motionMirrorStroke = null;', 'this.motionMirrorDirty = null;', 'this.motionMirrorFull = false;', 'this.motionMirrorFresh = false;', 'this.motionMirrorReach = -1;', 'this.mlbStrokeRadius = 0;'. KEEP the deleteTexture/disposeTarget negatives.
- The discard pins (~658-687) are UNCHANGED (the `this.layerInk!` count stays 2; the discard motion resets are plain field assignments after the guard): extend the unconditional-reset loop (~680) with 'this.motionMirrorStroke = null;', 'this.motionMirrorFresh = false;', 'this.mlbStrokeRadius = 0;'.
</coverage_lifecycle>

<relief>
relief.test.ts (~771-777, 'never opens the edge layer for a smoothing stroke'): replace the expect string with the new gate (same two-line string as coverageLifecycle above). Everything else is unchanged.
</relief>

<motion_layer>
motionLayer.test.ts — NEW file, the edgeBlur.test.ts harness pattern (stripComments / sliceBetween / countOccurrences; read ENGINE.ts and shaders.ts and bristles.ts from source):

Imports: describe/expect/it from vitest; readFileSync/dirname/resolve/fileURLToPath; from './shaders': strokeLayerCoverFS, strokeLayerDirFS, strokeLayerMarkerFS, strokeLayerMergeFS, strokeLayerMotionFilmFS, strokeLayerMotionInkFS, strokeLayerReliefFS, displayLayerFS; from './bristles': SOLID_MOTION_REACH_RADII, SOLID_TIP_MOTION_BLUR_MAX. Copy stripComments/countOccurrences/sliceBetween verbatim from edgeBlur.test.ts; strip ENGINE and SHADERS immediately.

1) 'defines STROKE_LAYER_MOTION exactly once and interpolates it exactly twice':
   - countOccurrences(SHADERS, 'export const STROKE_LAYER_MOTION = ') === 1
   - countOccurrences(SHADERS, '${STROKE_LAYER_MOTION}') === 2
   - for [strokeLayerMotionFilmFS, strokeLayerMotionInkFS]: includes each of 'float mlbMask(sampler2D coverTex, vec2 uv)', 'float mlbPair(float mC, float mT)', 'float mlbField(sampler2D fieldTex, sampler2D coverTex, vec2 uv)', 'vec4 mlbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv)'.
   - displayLayerFS.includes('mlb') === false; strokeLayerMergeFS.includes('mlb') === false (the consumers' SOURCE never changes).

2) 'the kernel: symmetric triangle-weighted taps along the stored direction':
   - countOccurrences(SHADERS, 'for (int i = 0; i < 9; i++){') === 2
   - countOccurrences(SHADERS, 'float q = float(i) * 0.25 - 1.0;') === 2
   - countOccurrences(SHADERS, '(1.0 - abs(q))') === 2
   - countOccurrences(SHADERS, 'sum * 0.25') === 2
   - countOccurrences(SHADERS, 'vec2 tap = uv + step1 * q;') === 2
   - countOccurrences(SHADERS, 'vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);') === 2
   - 'uniform float uMlbOn;' === 1; 'uniform float uMlbReach;' === 1; 'uniform vec2 uMlbSheet;' === 1; 'uniform sampler2D uMlbDir;' === 1
   - countOccurrences(SHADERS, 'if (uMlbOn <= 0.0)') === 3 (mask + both gathers return raw)
   - The retired mean pair may not return in either kernel: countOccurrences(SHADERS, '0.5 * (mC + mT)') === 0.

3) 'the mirror programs: film normalise, ink normalise, one dir write':
   - strokeLayerMotionFilmFS includes 'float coverB = mlbField(uCoverR, uCoverR, uv);', 'o0 = vec4(coverB, 0.0, 0.0, 0.0);', 'o1 = vec4(mlbProduct(uReliefR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);', 'o2 = vec4(mlbField(uLawR, uCoverR, uv), 0.0, 0.0, 0.0);'
   - strokeLayerMotionInkFS includes 'uniform sampler2D uCoverB;', 'o0 = mlbProduct(uInkAR, uCoverR, uv) * inv;', 'o1 = mlbProduct(uInkBR, uCoverR, uv) * inv;'
   - strokeLayerDirFS includes 'o0 = vec4(uDirVec, 0.0, 0.0);'

4) 'the engine: gate, reach, lifecycle and the shared mirror':
   - gate = sliceBetween(ENGINE, 'private layerStrokeActive(s: Stroke): boolean {', 'private ensureLayer()'); gate.includes the new two-line return (same string as coverageLifecycle) and "&& s.tool === 'brush' && isBristleResponse(this.brush);".
   - active = sliceBetween(ENGINE, 'private motionLayerActive()', 'private mlbReachTexels()'); contains "return this.brush.id === 'bristle-solid' && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;".
   - reach = sliceBetween(ENGINE, 'private mlbReachTexels()', 'private ensureMotionMirror()'); contains 'if (!this.motionLayerActive() || this.mlbStrokeRadius <= 0) return 0;' and 'return (clamp(this.solidTuning.tipMotionBlur, 0, 1000) / 1000) * SOLID_MOTION_REACH_RADII * this.mlbStrokeRadius * this.dh;'.
   - ENGINE contains each field declaration: 'private layerDir: Target | null = null;', 'private motionInk: DoubleTarget | null = null;', 'private motionFilm: Target | null = null;', 'private motionMirrorStroke: Stroke | null = null;', 'private motionMirrorDirty: Rect | null = null;', 'private motionMirrorFull = false;', 'private motionMirrorFresh = false;', 'private motionMirrorReach = -1;', 'private mlbStrokeRadius = 0;'.
   - ensure = sliceBetween(ENGINE, 'private ensureMotionMirror()', 'private beginMotionMirror()'); contains 'this.layerDir = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);', 'this.motionInk = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);', 'this.motionFilm = g.target(this.dw, this.dh, [HALF_FLOAT_R, HALF_FLOAT_R, HALF_FLOAT_R], gl.LINEAR);'.
   - begin = sliceBetween(ENGINE, 'private beginMotionMirror()', 'private refreshMotionMirror()'); contains 'if (this.motionMirrorStroke === this.layerStroke) return;', 'g.clearTarget(this.layerDir!);', 'g.clearTarget(this.motionInk!.read);', 'g.clearTarget(this.motionInk!.write);', 'g.clearTarget(this.motionFilm!);', 'this.motionMirrorFull = true;'.
   - refresh = sliceBetween(ENGINE, 'private refreshMotionMirror()', 'private layerStrokeActive('); contains 'if (this.motionMirrorFresh && this.motionMirrorReach === reach) return;', 'this.motionMirrorFull || this.motionMirrorReach !== reach || this.motionMirrorDirty === null', 'gl.uniform1f(f.u.uMlbOn!, 1);', 'g.draw(this.motionFilm!, region);', 'g.draw(this.motionInk!.read, region);', 'this.motionMirrorFresh = true;'.
   - countOccurrences(ENGINE, 'this.motionLayerActive()') === 7; countOccurrences(ENGINE, 'this.refreshMotionMirror()') === 2; countOccurrences(ENGINE, 'this.beginMotionMirror()') === 2.

5) 'the commit and the live display bind ONE mirror (live = committed)':
   - ENGINE contains 'const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;' and 'const motion = layerLive && this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;' (exactly once each).
   - merge binds: contains each of the six ternary bind strings from <F_merge_bindings>; countOccurrences(ENGINE, 'motion ? this.motionInk!.read.tex') === 4; /* 2 merge binds + 2 display binds */ countOccurrences(ENGINE, 'motion ? this.motionFilm!.tex[0]!') === 3; the tex[1]! and tex[2]! ternaries once each.
   - display binds: contains 'g.bindTex(10, motion ? this.motionInk!.read.tex[0] : this.layerInk!.read.tex[0])', the unit-11/12/13 ternaries, and 'g.bindTex(15, motion ? this.motionFilm!.tex[2] : this.layerFilm!.tex[2])'.
   - commit: contains 'const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;'.
   - edgeBlurUniforms: contains 'gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);'.
   - dir write: contains 'gl.uniform2f(q.u.uDirVec!, Math.cos(this.tipStrokeAngle), Math.sin(this.tipStrokeAngle));', 'if (this.mlbStrokeRadius <= 0) this.mlbStrokeRadius = r;', 'this.motionMirrorDirty === null ? dirty : union(this.motionMirrorDirty, dirty)'.

6) 'the row is the only knob: constants and the retired prose':
   - SOLID_MOTION_REACH_RADII === 1.5 (and > 0).
   - SOLID_TIP_MOTION_BLUR_MAX === 1000.
   - countOccurrences(BRISTLES_SOURCE, 'seven MAX') === 0 [HEAD=1 EXPECT==0].
   - countOccurrences(SHADERS_SOURCE (comments stripped), 'max(max(\n      tipTap') === 0 [HEAD=1 EXPECT==0] — the chain is gone from the shader, not just unpinned.
</motion_layer>
</pins>

<render_matrix>
<!-- Exact harness commands. cwd = repository root. The bristle-tip scenario exports ONLY <gate>-pigment.png (+ <gate>.json) — there is no -transparent artifact (the 261208-hyo deviation, learned). The committed --angle operand (0f7fd96c0 test / 382ee3032 feat) stays as-is. The harness rebuilds its bundle from src on each run, so post-edit captures always reflect the working tree. -->

Artist's text tip extraction (TEMPORARY, never committed):
```
magick "/Users/lmarques/.config/efx-motion/brushes/96fe3fe8b93001b9afff84f7069fa763615cab4f5c3d952a3ea9b39508862ab4.webp" -alpha extract -depth 8 gray:- > app/src/assets/brush-tips/tmp-text-tip.mask
test "$(stat -f%z app/src/assets/brush-tips/tmp-text-tip.mask)" = "262144"
```
Then TEMPORARILY append to the tips array of app/src/assets/brush-tips/manifest.json (Edit tool, valid JSON): {"id":"wc/default-tmp-text-tip","name":"TMP Text Tip","file":"tmp-text-tip.mask"}

Render helper + capture sets:
```
render() {
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "$1" --scenario bristle-tip --brush bristle-solid \
    --stroke-size 256 --size 1024 --texture "$2" --tip-motion-blur "$3" "${@:4}"
}
identity() {
  local p="$1"
  render "ize-$p-t0s"    wc/default-tmp-text-tip 0
  render "ize-$p-t0v"    wc/default-tmp-text-tip 0 --angle 90
  render "ize-$p-t0d"    wc/default-tmp-text-tip 0 --angle 45
  render "ize-$p-t0c"    wc/default-tmp-text-tip 0 --curve 100
  render "ize-$p-study1" wc/default-bristle-solid    0
  render "ize-$p-study2" wc/default-bristle-solid-02 0
  render "ize-$p-study3" wc/default-bristle-solid-03 0
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "ize-$p-round" --scenario bristle-tip \
    --brush bristle-round --stroke-size 256 --size 1024 --texture wc/default-wootha-002 --tip-motion-blur 1000
}
live() {
  local p="$1"
  render "ize-$p-live1" wc/default-bristle-solid    1000
  render "ize-$p-live2" wc/default-bristle-solid-02 1000
  render "ize-$p-live3" wc/default-bristle-solid-03 1000
}
evidence() {
  render ize-final-m0    wc/default-tmp-text-tip 0
  render ize-final-h1000 wc/default-tmp-text-tip 1000
  render ize-final-v1000 wc/default-tmp-text-tip 1000 --angle 90
  render ize-final-d1000 wc/default-tmp-text-tip 1000 --angle 45
  render ize-final-c1000 wc/default-tmp-text-tip 1000 --curve 100
  render ize-final-w0    wc/default-wootha-002    0
  render ize-final-w1000 wc/default-wootha-002    1000
}
```

Identity gates (byte-identical, sha256 diff empty over the 8 sets):
```
shasum -a 256 /tmp/medium-engine/ize-pre-*.png  | sed 's/ize-pre-/ize-X-/'  | sort > /tmp/medium-engine/ize-pre.sha
shasum -a 256 /tmp/medium-engine/ize-post-*.png | sed 's/ize-post-/ize-X-/' | sort > /tmp/medium-engine/ize-post.sha
diff /tmp/medium-engine/ize-pre.sha /tmp/medium-engine/ize-post.sha
```
Law-live difference gates (the artist's 2026-12-08 all-tips ruling — motion 1000 on the study crops changes BY DESIGN):
```
for k in live1 live2 live3; do ! cmp -s /tmp/medium-engine/ize-pre-$k-pigment.png /tmp/medium-engine/ize-post-$k-pigment.png || exit 1; done
```

Evidence (Task 1; Task 3 re-renders the same set as ize-final2-* and byte-compares for determinism):
- ize-final-{m0,h1000,v1000,d1000,c1000,w0,w1000} at the same geometry operands.
- Four-direction acceptance sheet (7 cells, 4x2):
```
magick montage -label '%t' \
  /tmp/medium-engine/ize-final-m0-pigment.png /tmp/medium-engine/ize-final-h1000-pigment.png \
  /tmp/medium-engine/ize-final-v1000-pigment.png /tmp/medium-engine/ize-final-d1000-pigment.png \
  /tmp/medium-engine/ize-final-c1000-pigment.png /tmp/medium-engine/ize-final-w0-pigment.png \
  /tmp/medium-engine/ize-final-w1000-pigment.png \
  -tile 4x2 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/ize-motion-contact.png
```
- 200% direction crops (the smear read):
```
for k in h1000 v1000; do
  magick /tmp/medium-engine/ize-final-$k-pigment.png -crop 700x420+162+302 +repage -resize 200% /tmp/medium-engine/ize-final-$k-crop.png
done
magick montage -label '%t' /tmp/medium-engine/ize-final-h1000-crop.png /tmp/medium-engine/ize-final-v1000-crop.png \
  -tile 2x1 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/ize-motion-crops.png
```
(if the label font is unavailable, montage without -label — the per-cell mapping is spelled out at the checkpoint.)

Determinism (Task 3): re-render the evidence set as ize-final2-* and
`for k in m0 h1000 v1000 d1000 c1000 w0 w1000; do cmp -s /tmp/medium-engine/ize-final-$k-pigment.png /tmp/medium-engine/ize-final2-$k-pigment.png || exit 1; done`
Record the capture wall times run.mjs prints for final-{m0,h1000,v1000,d1000,c1000,w1000} in the SUMMARY.
</render_matrix>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Implement the motion layer directional blur — pins RED-first, source GREEN, evidence matrix rendered</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/edgeBlur.test.ts, packages/efx-watercolor/src/playground/coverageLifecycle.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/motionLayer.test.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask</files>
  <precondition>The harness --angle operand is committed (382ee3032), ImageMagick is on PATH as magick, headless Chrome is available through the probe driver (probe.bundle.js present), and no app server is running. The artist's text-tip webp exists at the path in <render_matrix>.</precondition>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN). Per <pins>:
    - motionLayer.test.ts (new): the snippet/program/kernel/engine/binding/constant pins of <motion_layer> — every one fails against the shipped source.
    - solidMotif.test.ts / solidMarker.test.ts: delete the four retired motion needles/tokens (dU, both shifted tap reads, the motion mix gate), add 'float t2 = t;', add the old-chain multiline negative [HEAD=1 EXPECT==0]; keep every S1/tipTap/study token, 'float t = tipTap(v, fract(u), sj);' and both existing negatives byte-identical; update the motion prose.
    - edgeBlur.test.ts: the six shared-literal count updates, the gate/uBlurOn/grow engine pins, the header law-list prose.
    - coverageLifecycle.test.ts / relief.test.ts: the gate string, the grow string, the forgetLayer/discard additions, the layerTargets note.
    RED proof: the focused command below fails on the new pins against the shipped source (missing t2/strings; the negative FINDING the shipped chain).
    Then implement per <motion_blur_law>: the STROKE_LAYER_MOTION snippet + three program exports + the tipMask removal; the Engine fields/registry/helpers/lifecycle/bindings/dir write; the bristles constant; the comment-only rewrites.
  </behavior>
  <action>
    Follow <motion_blur_law> and <pins> verbatim. Do NOT touch the study branch of the tipMask, the S1 arm, the tail smoothstep, the uniform declarations, the merge/display shader source text, or any other brush.
    Order (the 261208-hyo hygiene — the temp entry and the suite never coexist):
    1. Extract the artist's text tip alpha to a 512² R8 mask (exactly 262144 bytes) and TEMPORARILY add the wc/default-tmp-text-tip manifest entry.
    2. Capture the PRE identity set (8) and the study-m1000 live pairs (3) with the SHIPPED code: identity pre; live pre.
    3. Revert the temporary entry (`git checkout -- app/src/assets/brush-tips/manifest.json`), delete the mask, confirm `git status --porcelain -- app/src/assets/brush-tips` is empty.
    4. Write the pin rewrites + the new motionLayer.test.ts; run the focused suites and RECORD the RED output; commit the tests only: test(261208-ize-01): pin the motion layer directional blur (RED).
    5. Implement the source edits; run the focused suites GREEN; commit: feat(261208-ize-01): a real directional blur of the stroke layer film.
    6. Recreate the temporary entry; capture the POST identity set (8), the study-m1000 live pairs (3 post) and the evidence set (ize-final-*); build the acceptance sheet + 200% crops; run the sha identity gates and the study difference gates; record the capture timings. Revert the temporary entry and mask; confirm git status clean for the tips dir.
    Never run a test suite while the temporary entry exists; never stage or commit the temporary entry, mask or /tmp captures; never push; never start the app server; vitest run only, never watch.
  </action>
  <verify>
    <automated>cd /Users/lmarques/Dev/efx-motion-editor && pnpm --dir packages/efx-watercolor exec vitest run src/playground/motionLayer.test.ts src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/edgeBlur.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts && shasum -a 256 /tmp/medium-engine/ize-pre-*.png | sed 's/ize-pre-/ize-X-/' | sort > /tmp/medium-engine/ize-pre.sha && shasum -a 256 /tmp/medium-engine/ize-post-*.png | sed 's/ize-post-/ize-X-/' | sort > /tmp/medium-engine/ize-post.sha && diff /tmp/medium-engine/ize-pre.sha /tmp/medium-engine/ize-post.sha && for k in live1 live2 live3; do ! cmp -s /tmp/medium-engine/ize-pre-$k-pigment.png /tmp/medium-engine/ize-post-$k-pigment.png || exit 1; done && test -f /tmp/medium-engine/ize-motion-contact.png && test -f /tmp/medium-engine/ize-motion-crops.png && test ! -e app/src/assets/brush-tips/tmp-text-tip.mask && test -z "$(git status --porcelain -- app/src/assets/brush-tips)"</automated>
    HEAD baseline: the old-chain multiline token count is 1 at HEAD, expectation 0 [HEAD=1 EXPECT==0]; the motion mix-gate count is 1 [HEAD=1 EXPECT==0]; 'seven MAX' prose count is 1 in bristles.ts [HEAD=1 EXPECT==0]. The focused suites are RED on the new pins before the source edit (recorded) and GREEN after. The sha diff must be EMPTY over the 8 pre/post identity PNGs (text tip at Motion 0 straight/90/45/curved, three study crops at Motion 0, the bristle-round + Wootha capture at 1000); the three study-m1000 pairs must EACH DIFFER (the law is live on all tips by the artist's 2026-12-08 ruling).
  </verify>
  <done>The motion law is live: a Solid Bristle stroke at Motion > 0 opens the layer and the display/merge read the freshly misrepresented-free mirror (direction field per dab, 9-tap triangle-weighted symmetric exposure, reach = dose x 1.5 x first-dab radius); the tipMask chain is gone (t2 = t, negative pin); motionLayer.test.ts pins the snippet, programs, kernel, lifecycle and shared bindings; the six existing suites are green with their pins rewritten; the pre/post sha diff is empty and the three study-m1000 pairs differ; the acceptance sheet and 200% direction crops exist; the temp mask/entry are gone and uncommitted; every git-visible capture is outside the repo.</done>
</task>

<task type="checkpoint:human-verify" gate="blocking">
  <name>Artist acceptance: the four-direction directional-blur sheet (BEFORE Studio UAT)</name>
  <files>/tmp/medium-engine/ize-motion-contact.png, /tmp/medium-engine/ize-motion-crops.png</files>
  <what-built>
    Motion blur on a Solid Bristle stroke is now a REAL BLUR of the painted stroke image — not a sampling law. While a stroke with the Motion row > 0 is live, the engine keeps the stroke in its normal transient layer and computes a DIRECTIONAL BLUR of that layer's film, convolved along the stroke's OWN TRAVEL DIRECTION (each dab writes its local tangent, so curves follow the bend). The blur is the camera-shutter form: 9 symmetric taps along the direction with triangle weights (the centre keeps full weight, so the mark NEVER fades), confined to the stroke's rim the same way the shipped Edge blur is, and the live display and the committed sheet read the SAME blurred film — what you see is what commits. The Motion row (0..1000) scales HOW FAR the paint is smeared (up to 1.5 stroke radii each way at 1000); 0 is byte-identical to the shipped build.

    The sheet: top row = text tip Motion 0 (the reference), Motion 1000 straight, 1000 at --angle 90 (vertical stroke), 1000 at --angle 45; bottom row = text tip 1000 curved (--curve 100), Wootha 002 at 0, Wootha 002 at 1000. /tmp/medium-engine/ize-motion-crops.png shows the straight and vertical 1000 cells at 200% for the smear read.
  </what-built>
  <how-to-verify>
    Open both PNGs. Judge:
    - The 1000 cells read as ONE continuous directional smear of the painted mark along the stroke's travel — straight blurs along the drag, the --angle 90 cell vertically, the --angle 45 cell diagonally, the curved cell along the bend, dab by dab. No repeated glyph copies, no density banding, no lace pattern.
    - No fade: the centre of the mark is as strong as at 0; the blur only extends it. The direction must be the STROKE's motion, not the brush's orientation.
    - The Wootha 1000 cell shows the same dragged texture on its organic chip.
    - The Motion-0 cell is the shipped look.
    ACCEPT -> proceed to the final gates, the suite/check/build and the PENDING Studio UAT.
    ADJUST -> a PARAMETER change only (the reach constant SOLID_MOTION_REACH_RADII, or the tap weighting/tap count inside the same one-kernel law): state which and why; the executor edits the parameter, re-renders the sheet and re-presents THIS checkpoint.
    REJECT with a visual reason -> stop and report; the mechanism is the validated real-blur law and the next round must keep it. Never re-offer mask taps, wet-cover resamples or exposure-sweep unions; never pick among sampling variants.
    Carry-outs to confirm you accept (or flag now): a motion stroke runs on the stroke layer, so it supersedes Edge blur while live and blurs the impasto WITH the paint; the row is read live, so dragging it mid-stroke re-blurs what is already painted on a stroke that opened with the layer (the open/closed decision is fixed at stroke start).
  </how-to-verify>
  <resume-signal>ACCEPT / ADJUST (parameter + reason) / REJECT (visual reason)</resume-signal>
  <verify>
    <automated>test -f /tmp/medium-engine/ize-motion-contact.png && test -f /tmp/medium-engine/ize-motion-crops.png && test -f /tmp/medium-engine/ize-final-h1000-pigment.png && test -f /tmp/medium-engine/ize-final-v1000-pigment.png && test -f /tmp/medium-engine/ize-final-d1000-pigment.png && test -f /tmp/medium-engine/ize-final-c1000-pigment.png && test -f /tmp/medium-engine/ize-final-w1000-pigment.png</automated>
  </verify>
  <done>The artist's decision (ACCEPT / ADJUST with the exact parameter / REJECT with the visual reason) is recorded with the sheet paths in the SUMMARY draft; on ADJUST the parameters are applied and the sheet re-rendered before resuming; the executor STOPS here until the decision is recorded.</done>
</task>

<task type="auto">
  <name>Task 3: Final gates — identity + difference, determinism, full suite/check/build, SUMMARY with PENDING UAT</name>
  <files>packages/efx-watercolor/src/playground/motionLayer.test.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/edgeBlur.test.ts, packages/efx-watercolor/src/playground/coverageLifecycle.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask, .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md</files>
  <precondition>The artist's ACCEPT decision (or the recorded ADJUST followed by ACCEPT) from checkpoint C1 is on record. If the decision is REJECT or absent, halt — do not finalize a rejected law.</precondition>
  <reversibility rating="reversible">All source changes are additive besides one subtractive tipMask span; Motion 0 gates every path back to the shipped bytes; a revert is a one-commit operation.</reversibility>
  <action>
    Finalize the law exactly as accepted:
    1. Recreate the temporary mask + manifest entry; re-run the identity set as ize-post-* (overwrite), the study-m1000 pairs (live post), the evidence set as ize-final-* and a SECOND render of the same set as ize-final2-*; run the sha identity gates (pre vs post EMPTY diff over the 8), the three study difference gates (each pair DIFFERS), and the determinism gate (final vs final2 byte-identical for all 7 cells); rebuild the acceptance sheet + crops from the accepted captures; record the printed capture wall times.
    2. Revert the temporary entry and mask; confirm `git status --porcelain -- app/src/assets/brush-tips` is empty. Run NO suite while the entry exists.
    3. Run the full package suite (vitest run only, never watch), `pnpm --dir packages/efx-watercolor run check`, and `pnpm --dir packages/efx-watercolor run build` so the artist's Studio UAT (a fresh app build resolving the package dist) runs the new law.
    4. Write .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md: the law description (the mirror directional blur, one kernel, the row as the only knob), the reach formula (dose/1000 x SOLID_MOTION_REACH_RADII x first-dab radius, doc texels each way), the pinned constants, the acceptance record + sheet paths, the identity/difference/determinism gate results with digests, the capture timings, the known-and-intended carve-outs (layer path; motion supersedes Edge while live; impasto blurs with the film; live row changes re-blur; the mirror's ~26 B/px transient and incremental refresh), and the Studio UAT rows marked PENDING (human_needed) — never passed.
    Never push; never stage the temp entry, mask or /tmp captures.
  </action>
  <verify>
    <automated>cd /Users/lmarques/Dev/efx-motion-editor && shasum -a 256 /tmp/medium-engine/ize-pre-*.png | sed 's/ize-pre-/ize-X-/' | sort > /tmp/medium-engine/ize-pre.sha && shasum -a 256 /tmp/medium-engine/ize-post-*.png | sed 's/ize-post-/ize-X-/' | sort > /tmp/medium-engine/ize-post.sha && diff /tmp/medium-engine/ize-pre.sha /tmp/medium-engine/ize-post.sha && for k in live1 live2 live3; do ! cmp -s /tmp/medium-engine/ize-pre-$k-pigment.png /tmp/medium-engine/ize-post-$k-pigment.png || exit 1; done && for k in m0 h1000 v1000 d1000 c1000 w0 w1000; do cmp -s /tmp/medium-engine/ize-final-$k-pigment.png /tmp/medium-engine/ize-final2-$k-pigment.png || exit 1; done && test ! -e app/src/assets/brush-tips/tmp-text-tip.mask && test -z "$(git status --porcelain -- app/src/assets/brush-tips)" && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && test -f .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md && grep -q 'human_needed' .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md
  </verify>
  <done>The 8 identity gates diff empty (pre vs post), the 3 study-m1000 pairs differ, the 7 evidence cells re-render byte-identically (determinism), the full package suite / check / build are green on the clean tree, the temp mask/entry are gone and uncommitted, and the SUMMARY records the law, the reach formula, the timings, the carve-outs and the Studio UAT as PENDING (human_needed).</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tuning signal -> motion arm | uTipMotionBlur flows from the panel/app into the engine bag (band-clamped 0..1000); motionLayerActive reads it LIVE per bind and per dab |
| layer film -> mirror -> consumers | the mirror is derived state; a stale or wrongly bound mirror would show/commit the wrong pixels (ghosting, double blur or the wrong stroke's film) |
| undo -> spill | the commit grows the merge rect by the motion reach and touch(expanded, false) saves the spill before the merge |
| repository -> harness | a TEMPORARY manifest entry + R8 mask let the harness read the artist's private tip; must never reach a commit |
| mirror cost -> frame time | two 9-tap passes over a dirty union region per dirty display frame, plus once at commit; the direction write is one trivial quad per dab |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|-----------|-----------|----------|-------------|-----------------|
| T-261208-ize-01 | Tampering | Engine mirror lifecycle + binding ternaries | medium | mitigate | The mirror is zeroed once per stroke (beginMotionMirror) and refreshed from the RAW layer over an incremental dirty union before every consumer; merge and display bind the SAME targets (pinned strings); motionLayer.test.ts pins every lifecycle/binding literal; the 8 identity + 3 difference gates and the determinism re-render bound the behaviour empirically |
| T-261208-ize-02 | Denial of service | mirror refresh cost on a live stroke | medium | accept | The kernel is bounded (9 taps; two passes) and runs over the dirty union of dab rects grown by 2x reach — at most once per dirty display frame plus once at the commit; the direction write is one quad per dab; a clean mirror is reused; the harness prints capture wall times recorded in the SUMMARY and the Studio UAT includes the live-feel check |
| T-261208-ize-03 | Repudiation | temporary wc/default-tmp-text-tip manifest entry + tmp-text-tip.mask | medium | mitigate | Tasks 1 and 3 revert with `git checkout -- app/src/assets/brush-tips/manifest.json`, delete the mask, gate `git status --porcelain` empty, never stage the items, and run no test suite while the entry exists |
| T-261208-ize-04 | Tampering | edgeBlurUniforms suppression / Edge-law regression | low | mitigate | The merge/display shader SOURCES are untouched (byte-identical Edge text); uBlurOn binds the shipped value at motion 0 and for every non-motion stroke (pinned string); the Edge pins are rewritten only where the shared literals legitimately count the sibling snippet; coverageLifecycle/relief/edgeBlur gate pins rewritten RED-first |
| T-261208-ize-SC | Tampering | package installs | low | accept | No package is installed; the quick edits existing workspace-package source and renders through the committed harness |

Security posture: ASVS L1 review, block on high — no high threat exists. ai-integration, assumption-delta and schema-gate hooks: not applicable (no external API, no pluralization change, no ORM schema).
</threat_model>

<verification>
Run from the repository root.

1. `pnpm --dir packages/efx-watercolor exec vitest run src/playground/motionLayer.test.ts src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/edgeBlur.test.ts src/playground/coverageLifecycle.test.ts src/playground/relief.test.ts`
2. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — `vitest run` only, never watch)
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build` (local dist for the Studio UAT; dist is not committed)

Identity gates (byte-identical, sha256 diff EMPTY over the 8): text tip at Motion 0 straight / 90 / 45 / curved; wc/default-bristle-solid, -02, -03 at Motion 0 ONLY (straight); bristle-round + Wootha 002 at 1000. Law-live difference gates: the three study crops at Motion 1000, each pre/post pair must DIFFER (the artist's 2026-12-08 all-tips ruling). Determinism: the 7 evidence cells re-render byte-identically (final vs final2).

Grep gates: the retired chain's multiline token count is 0 (HEAD baseline 1); the retired motion mix-gate count is 0 (HEAD baseline 1); 'seven MAX' prose in bristles.ts is 0 (HEAD baseline 1).

Artifact gates: STROKE_LAYER_MOTION defined exactly once, interpolated exactly twice; the display/merge program sources contain no mlb identifiers; motionLayer.test.ts pins the snippet, the three programs, the lifecycle and the shared bindings; the acceptance sheet and crops exist.

Studio UAT (human_needed — recorded PENDING in the SUMMARY, never claimed here):
- Motion blur reads as ONE continuous directional blur of the painted mark along the stroke's travel at any direction (horizontal, vertical, 45 degrees, curved) — no repeated glyph copies, no density banding, no fade-out at high values; 0 unchanged from the shipped build.
- Judge with the artist's text tip and Wootha on straight, 45-degree, vertical and curved strokes at a high Motion blur value, then at 0 against the shipped build. Known and intended: the law runs on the stroke layer (motion supersedes Edge blur while live; the impasto blurs with the film; a live row change re-blurs the painted stroke).
</verification>

<success_criteria>
- Motion blur is a REAL DIRECTIONAL BLUR of the painted stroke image: the stroke layer's film is convolved along the per-texel travel direction (9 symmetric triangle-weighted taps, mask-confined, centre-anchored) — one law, the row as the only knob; the rejected sampling families and the exposure-sweep unions are dead and not re-proposed.
- The direction field is per-dab local tangent (tipStrokeAngle) written over each dab rect grown by the reach, so straight, 45-degree, 90-degree and curved strokes blur along their own travel.
- Live = committed by construction: display and merge bind the same refreshed mirror; the bake replays the same law.
- Motion blur 0 is byte-identical (arithmetic shown + 8 identity gates + the full suite); the tipMask chain is gone (negative pin); the S1/tipTap/study pins and both existing negatives are untouched.
- Edge-blur strokes and every other brush are unchanged; the merge/display shader sources keep their exact bytes; a motion stroke's Edge suppression is a pinned, documented carve-out.
- The study crops stay byte-identical at Motion 0 and differ at 1000 (difference gates); the artist ACCEPTS the four-direction sheet at the blocking checkpoint before any Studio UAT.
- The full package suite, check and build are green on the clean tree; the temp mask/entry are gone and uncommitted; the SUMMARY records the law, the reach formula, the timings, the carve-outs and the Studio UAT rows as PENDING (human_needed).
</success_criteria>

<output>
Create `.planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md` when done
</output>
