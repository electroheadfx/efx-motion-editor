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
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md
autonomous: false
requirements: [261208-ize]
estimate:
  tokens: 55000
  raw_tokens: 110000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Motion blur is a REAL DIRECTIONAL VECTOR BLUR at deposit: every Solid Bristle dab is stamped as a dense sweep of full-weight impressions of the APPLIED mark — the same gather (tip mask, pickup, carrier), the same carried paint — spread along the stroke's own per-dab travel vector (tipStrokeAngle). The lerp union of the impressions is one continuous streaked smear of the deposited ink (a video/camera-shutter exposure), never a tip-mask resample and never a small set of displaced field reads; the offset-0 impression is always present and the union only ever adds, so the mark can never fade at high values."
    - "The sweep follows curves: each dab's impressions lie on that dab's local tangent and reuse the same aspect-corrected stroke frame that anchors the tip (tipStrokeAngle / uTipStrokeAxis), so straight, 45°, 90° and curved strokes all smear along their travel."
    - "Motion blur 0 is byte-identical: motionBlurDose() is exactly 0 (the row's 0 or any non-bristle-solid brush), so the widened rects collapse to the shipped 1.6 and 2 extents, the snapshot guard is the Pickup-only guard, n = 1, the single impression sits at offset 0 and the tipMask chain removal returns t2 = t exactly — proven by the pre/post sha256 gates (11) and the harness m0/w0 equalities."
    - "The artist judges rendered contact sheets (shipped reference + V1 shutter + V2 trail + V3 tent, seven cells each) at a blocking-human checkpoint BEFORE the live law is written; the picked kernel is implemented verbatim and the final captures reproduce the picked candidate's pigment bytes. The rejected families (round 1: D1/D2/D3 mask taps; round 2: E1/E2/E3 displaced wet-cover resamples) are dead and are not re-proposed."
    - "Density calibration comes FIRST: the impression count follows one rule (odd, >= 3 while motion > 0, step target <= 2 document texels until the cap binds), and a rendered ladder (caps 17 / 25 / 33) proves no repeated glyph lattice before the artist is shown any sheet; the calibrated cap is recorded and pinned."
    - "The study branch, tipTap, the S1 Sampling arm, the uniform declarations and every other brush stay byte-identical; the retired seven-tap MAX chain cannot return (negative pin); the widened per-stamp coverRect protection and the pickup-or-motion snapshot guard are pinned; the Studio visual UAT stays PENDING (human_needed) in the SUMMARY — never claimed as passed."
  artifacts:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/coverage.test.ts
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "bindGather is re-bound per impression with the shifted dab centre — the SAME gather permutation the deposit, cover and marker draws run, so the sweep can never drift from the shipped deposit law"
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "SOLID_MOTION_REACH_RADII / SOLID_MOTION_STEP_PX / SOLID_MOTION_MAX_IMPRESSIONS consumed by motionBlurDose() and the bristleInk sweep; the calibrated values are pinned"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/coverage.test.ts
      via: "the per-stamp coverRect protection widens by the sweep reach (2 + dose * reach) so the fixed pool's undo tiles cover every impression; the existing exact-string pin is rewritten"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/solidMotif.test.ts
      via: "the seven-tap chain removal pinned as t2 = t plus the old-chain multiline negative; S1/tipTap/study pins untouched"
    - from: packages/efx-watercolor/probe/medium-engine/run.mjs
      to: app/src/assets/brush-tips/manifest.json
      via: "a TEMPORARY wc/default-tmp-text-tip entry resolves the artist's extracted 512² alpha; reverted before any commit"
---

<objective>
Replace the Solid Bristle Motion blur law — for the THIRD and final planning round — with a TRUE VECTOR BLUR at deposit. The artist's governing verdicts (verbatim, 2026-12-08):

Round 1 (mask-tap candidates): "None reads as a real directional smear. All three only re-sample the tip mask ... instead of smearing the deposited ink. Re-candidate with the blur applied to the APPLIED coverage along the travel direction (a travel-direction accumulation of the deposit that keeps the centre read — no fade), not to mask taps."

Round 2 (displaced wet-cover resamples): "All I SEE HAVE NOT Directionnal blur at ALL ... do you know vector blur (called in video motion blur)?"

Engineering translation: a vector blur is the INTEGRATION OF THE PAINTED MARK ALONG ITS MOTION VECTOR — the camera-shutter exposure integral. This plan realises it at the only place the engine can integrate an applied mark correctly: DEPOSIT. Each bristle dab is stamped as N dense, FULL-WEIGHT impressions of the complete applied mark (the same gather the shipped dab runs: tip mask, pickup, carrier — the carried paint), displaced along the dab's OWN travel vector (the per-dab tangent the tip frame already uses, so the smear follows curves). The shipped lerp union of the impressions is one continuous streaked smear; the offset-0 impression is always present, and the union only ever adds coverage, so the centre can never fade. Row 0 is N = 1 at offset 0 — the shipped single impression, byte-identical. No tip-mask arm remains: the seven-tap MAX chain is deleted outright.

Prerequisite (committed, do NOT redo): the harness `--angle` operand landed as 0f7fd96c0 (test) and 382ee3032 (feat); HEAD is 382ee3032. The round-2 cells stay at /tmp/medium-engine/ize-{ref,e1,e2,e3}-*; they are NOT re-rendered. The temp manifest entry and mask from earlier rounds were reverted and never committed.

Process (the RULE): Task 1 renders a fresh shipped-law reference, calibrates the impression density, and renders THREE sweep-kernel candidates through the real engine (headless Chrome — never the app server) with the Engine sweep applied TEMPORARILY; Task 2 is a blocking-human checkpoint where the artist picks V1 / V2 / V3 (or none); Task 3 writes the pins RED-first, implements the picked kernel + the Engine sweep + the shader chain removal, proves the byte identities, and rebuilds the local package dist for the Studio UAT.

Deviation note: Task 1 carries type="auto", not "tracer" — the mandated experiment-first structure (candidates -> artist checkpoint -> live law) makes the candidate render the lead slice; the production slice is Task 3 after the pick.

Guardrails (hard): the shader edit is ONLY the removal of the motion chain inside the non-study branch of the surface tipMask (replaced by `float t2 = t;`); the Engine edit is the motionBlurDose() helper, the bristleInk sweep loop, the widened rect/guard/snapshot and the widened per-stamp coverRect protection; the study branch, tipTap, the upright mapping, the S1 Sampling arm, the tail smoothstep, the uniform names/types/values and every other brush stay byte-identical; `vitest run` only, never watch; no app server launch; no git push; the temporary mask + manifest entry are never committed and NO test suite runs while they exist.

Source audit:
- GOAL (quick 261208-ize): a real directional vector blur of the deposited ink along travel, following curves, never fading at high values; Motion blur 0 byte-identical; Solid Bristle only — COVERED by tasks 1-3.
- REQ (261208-ize): candidates on straight, curved AND 45° strokes before any live law; artist blocking checkpoint; guardrails (branch-only shader edit, study crops + other-brush identities, dist rebuild, vitest run only); Studio UAT rows PENDING — COVERED by tasks 1-3 and the verification block.
- RESEARCH: no RESEARCH.md; ground truth verified at HEAD 382ee3032: shaders.ts tipMask non-study branch (1335-1362: the dU seven-tap chain + the S1 arm), Engine bristleInk (4763-4835: the four sheet draws + marker), eachDab (3897-3933: tipStrokeAngle), bindGather (4549-4688), the snapshot guard (4772), bristleSnapshot (4845), bristleTouch (4872), the coverRect protection (3769-3775), solidTuning band (bristles.ts 450-470), the harness operands (run.mjs --tip-motion-blur / --angle / --curve). No open items.
- CONTEXT: the planning guardrails (vector-blur family; applied-mark sweep; density before sheets; temp manifest revert; motion-0 identity; study crops + other-brush identity; pins rewrite; dist rebuild; UAT pending) — every item maps to a task or verify step.

Output: four contact sheets at /tmp/medium-engine/ize-{ref,v1,v2,v3}-contact.png plus the density calibration sheet, the artist's recorded pick, the picked kernel live at deposit with rewritten pins, byte-identity proofs over 11 gates, a rebuilt dist, and a SUMMARY recording the pick, the calibrated density, the timings, the gates and the PENDING Studio UAT rows.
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
@packages/efx-watercolor/src/playground/scattering.test.ts
@packages/efx-watercolor/src/playground/coverage.test.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs
@packages/efx-watercolor/probe/medium-engine/probe.ts

Load Skill("efx-studio-paint") before touching the deposit or its comments (the ONE deposit law: a dab REPLACES pigment by `a = gather.coverage` — `ink <- ink(1-a) + carried*a` on ink, the same weight on `fixed`, `cover <- cover(1-a) + bodyAlpha*a`). The sweep's union of N impressions is exactly the stroke's own multi-dab union law applied inside one dab. Load Skill("spike-findings-efx-motion-editor") before running the harness (references/measurement-harness.md: the real engine in headless Chrome, never a CPU re-implementation, never the dev server).

Why this is a vector blur and not the rejected families: the probe scene paints ONE dab at a time; a camera's motion blur is the scene averaged over the shutter — i.e. the mark smeared along its velocity. Displaced reads of the TIP MASK (round 1) change the mask's density, not the ink; displaced reads of the WET COVER field (round 2) produce discrete ghost copies of a structured field (the blocky glyph lattice). Stamping the COMPLETE APPLIED MARK at dense sub-pixel-step displacements along the travel vector (this plan) integrates the paint itself: below the tip's feature scale the impressions merge into one continuous streak; the sweep per dab uses that dab's local tangent, so it follows curves; and because the union of the shipped lerp only ever ADDS coverage, no value fades.

Where the law lives: the sweep is a DEPOSIT law in `Engine.bristleInk` (the sheet arm — the layer early-return precedes it). The shader edit is purely subtractive: the old dU/seven-tap MAX block is replaced by `float t = tipTap(v, fract(u), sj); float t2 = t;`, keeping the S1 arm (it already starts from `t2`), the tail, the study branch and the uniform declarations byte-identical. `uTipMotionBlur` stays declared and bound (names/types/values untouched); no gather arm reads it after this plan.

Frame math (aspect-corrected, doc heights): `tipStrokeAngle` is the stroke's per-dab direction in aspect-corrected document space (set by `eachDab` from s.dx/s.dy, or the analytic tangent). A step of s doc-height units along travel therefore lands at `ox = (cos(angle) * s) / aspect` in uv.x (aspect = dw/dh — the same `p.x *= uSheetAspect` correction the gather applies) and `oy = sin(angle) * s` in uv.y. Each impression re-binds `bindGather` with `(x + ox, y + oy)` and draws scissored to its own 1.6 stampRect.

Scope notes (documented, not defects):
- The sweep is the SHEET arm's law. While the stroke layer is open (Opacity < 100 or Edge blur > 0) `bristleInk` returns into `bristleLayerInk` with a single impression — Motion blur is inert there (the prior chain densified the layer's mask; the vector blur does not). The Studio UAT runs at the shipped defaults (Opacity 100 = stored edgeFade 0 = the sheet path).
- The emboss/thickness pass (`bristleReliefPass`) is additive and stays ONCE at the dab's true position: the smear extensions carry paint, not impasto.
- `bristleTouch` stays once per dab on its 1.6 rect (the wetness reference): the smear extension does not read as freshly wet to later pickups.
- The carried pigment, Body alpha and scatter are identical for every impression (the sweep deposits the SAME paint, only displaced) — the reference's canvas-average semantics stay out (a true per-impression weight would require a new uniform inside the shared gather fragment; union placement density is the weighting mechanism instead — see V3).
</context>

<sweep_law>
<!-- The EXACT Engine + shader edits. Applied VERBATIM by the executor: temporarily per candidate in Task 1, finally in Task 3 for the picked kernel. -->

<engine_helpers>
<!-- (a) In Engine.ts, insert this private helper immediately BEFORE bristleInk's doc comment (before `private bristleInk(` — the doc block starting "bristleInk — the reference's ONE lerp" stays attached to bristleInk): -->

```ts
  /**
   * 261208-ize: the live Motion blur row's normalized dose (0..1). Only the
   * Solid Bristle bag owns the row; every other brush reads exactly 0, so
   * every rect, guard and loop keyed on it is the shipped one to the byte.
   */
  private motionBlurDose(): number {
    return this.brush.id === 'bristle-solid' ? clamp(this.solidTuning.tipMotionBlur, 0, 1000) * 0.001 : 0;
  }
```

<!-- (b) In Engine.ts bristleInk, replace this exact shipped span:

    const rect = this.stampRect(x, y, r, this.dw, this.dh, 1.6);
    this.touch(rect);
    // 261119-pod (§3.3): copy the PRE-DAB canvas once, AFTER the rect
    // bookkeeping and BEFORE the first deposit draw, only at Pickup > 0 —
    // Pickup 0 skips the draw entirely and the weight is zero besides.
    if (this.params.pickup > 0) this.bristleSnapshot(rect);

with: -->

```ts
    // 261208-ize: Motion blur is a VECTOR BLUR at deposit — the applied dab
    // is swept along the stroke's own travel vector as dense full-weight
    // impressions (see the sweep below), so the ONE pre-dab snapshot, the
    // undo tiles and the dirty region must cover the swept area: the rect
    // widens by the sweep reach and the snapshot is taken at Pickup > 0 OR
    // a live Motion blur. Motion 0 keeps the shipped 1.6 extent and the
    // Pickup-only guard exactly (the byte-identity gates).
    const mw = this.motionBlurDose();
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 1.6 + mw * SOLID_MOTION_REACH_RADII);
    this.touch(rect);
    // 261119-pod (§3.3): copy the PRE-DAB canvas once, AFTER the rect
    // bookkeeping and BEFORE the first deposit draw — at Pickup > 0, and at
    // Motion blur > 0 so every impression's pickup reference is pre-sweep.
    if (this.params.pickup > 0 || mw > 0) this.bristleSnapshot(rect);
```

<!-- (c) Still in bristleInk, replace the whole sheet-arm deposit block — from `    const d = this.gatherProgram('bristleDeposit');` through the marker block's closing `    }` (just before the method's final `  }`) — with this sweep loop. The layer early-return and every line before it are untouched. `<KERNEL>` is exactly ONE of the three candidate lines from <kernels>. -->

```ts
    // 261208-ize: the VECTOR BLUR sweep — N dense, full-weight impressions of
    // the APPLIED dab displaced along the stroke's own travel vector (the
    // camera-shutter exposure integral of the paint). The shipped lerp union
    // of the impressions is one continuous streak; the offset-0 impression is
    // always present and the union only adds, so the centre never fades.
    // Motion 0 is N = 1 at offset 0: the shipped single impression, byte for
    // byte. The direction is this dab's local tangent (tipStrokeAngle), so
    // the smear follows curves per dab, never the stroke chord.
    const span = mw * SOLID_MOTION_REACH_RADII * r;                 // doc heights
    let n = 1;
    if (mw > 0) {
      // Density: one impression per SOLID_MOTION_STEP_PX of span, capped;
      // odd so the centre impression sits at offset 0 exactly.
      n = Math.min(
        SOLID_MOTION_MAX_IMPRESSIONS,
        Math.max(3, Math.ceil((span * this.dh) / SOLID_MOTION_STEP_PX) + 1),
      );
      if (n % 2 === 0) n = Math.min(n + 1, SOLID_MOTION_MAX_IMPRESSIONS);
    }
    const aspect = this.dw / this.dh;
    const tx = Math.cos(this.tipStrokeAngle);
    const ty = Math.sin(this.tipStrokeAngle);
    for (let i = 0; i < n; i++) {
      // <KERNEL> — the offset s (doc heights) along the travel vector.
      const ox = (tx * s) / aspect;
      const oy = ty * s;
      const dr = this.stampRect(x + ox, y + oy, r, this.dw, this.dh, 1.6);
      const d = this.gatherProgram('bristleDeposit');
      d.bind();
      this.bindGather(d, x + ox, y + oy, r, angle, pr, alongPx, endCap);
      gl.uniform1f(d.u.uScatter!, scatter);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      // 1) ink *= (1 - a) — the lerp's first half.
      gl.uniform1i(d.u.uMode!, 1);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
      g.draw(this.ink.read, dr);
      // 1b) the SAME attenuation on the settled pool (ink + fixed).
      g.draw(this.fixed, dr);
      // 2) + carried * a — the lerp's carried half.
      gl.uniform1i(d.u.uMode!, 0);
      gl.blendFunc(gl.ONE, gl.ONE);
      g.draw(this.ink.read, dr);
      gl.disable(gl.BLEND);
      // 3) cover <- cover*(1 - a) + bodyAlpha*g.alpha*a on the same weight.
      const c = this.gatherProgram('bristleCover');
      c.bind();
      this.bindGather(c, x + ox, y + oy, r, angle, pr, alongPx, endCap);
      gl.uniform1f(c.u.uCoverTarget!, bodyAlpha);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      g.draw(this.cover.read, dr);
      gl.disable(gl.BLEND);
      // Solid Bristle Q2b (261206-gjh): the per-texel surface marker unions
      // the RAW gather alpha along the same sweep, so the surface law follows
      // the smear it belongs to.
      if (this.brush.id === 'bristle-solid') {
        const m = this.gatherProgram('bristleMarker');
        m.bind();
        this.bindGather(m, x + ox, y + oy, r, angle, pr, alongPx, endCap);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        g.draw(this.marker.read, dr);
        gl.disable(gl.BLEND);
        this.markerContent = true;
      }
    }
```

<!-- (d) In the stamp function's per-stamp protection block (~3769), replace exactly

          const coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter), this.dw, this.dh, 2);

     with: -->

```ts
          const coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter), this.dw, this.dh, 2 + this.motionBlurDose() * SOLID_MOTION_REACH_RADII);
```

<!-- (e) Add to the './bristles' import list in Engine.ts: SOLID_MOTION_MAX_IMPRESSIONS, SOLID_MOTION_REACH_RADII, SOLID_MOTION_STEP_PX. -->
</engine_helpers>

<engine_constants>
<!-- In bristles.ts, insert immediately after `export const SOLID_TIP_MOTION_BLUR_MAX = 1000;` (~line 421): -->

```ts
/** 261208-ize: Motion blur — the VECTOR BLUR at deposit (round 3, the
 *  artist's definition: "vector blur, called in video motion blur"). The
 *  applied dab is swept along the stroke's own travel vector in N dense
 *  full-weight impressions — the camera-shutter exposure integral of the
 *  paint — so the mark reads as ONE continuous streak that follows curves
 *  and never fades (the offset-0 impression is always in the sweep and the
 *  union only adds). Row 0..1000 maps linearly to a reach of up to
 *  SOLID_MOTION_REACH_RADII radii per dab. Not a mask resample. */
export const SOLID_MOTION_REACH_RADII = 1.5;
/** The sweep's density bound: one impression per this many document texels
 *  of span (until SOLID_MOTION_MAX_IMPRESSIONS binds — the calibration
 *  ladder in the plan fixes the cap so no glyph lattice can show). */
export const SOLID_MOTION_STEP_PX = 2;
/** The impression cap per dab (odd on purpose: the centre impression sits at
 *  offset 0 exactly). 25 = the calibrated default of the 2026-12-08 ladder;
 *  raise only if the rendered ladder shows stepped repetition. */
export const SOLID_MOTION_MAX_IMPRESSIONS = 25;
```
</engine_constants>

<shader_removal>
<!-- In shaders.ts STUDY_TIP_MASK, replace this exact span (the non-study branch, ~1335-1349):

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
  // Motion blur moved to DEPOSIT (2026-12-08, round 3 — the vector blur): the
  // Engine sweeps the APPLIED dab along the stroke's travel vector in dense
  // impressions (bristleInk), so the tip mask carries NO motion arm. The
  // retired chain only re-read the mask at shifted arc coordinates — density,
  // never a smear of the paint.
  float t = tipTap(v, fract(u), sj);
  float t2 = t;
```

<!-- The S1 arm below (~1350-1360, `float sDose` ... `t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));`) and the tail `float th = uRough * 0.45; return smoothstep(th, th + 0.5, t2);` are BYTE-IDENTICAL. -->
</shader_removal>

<identity_arithmetic>
At Motion blur 0 (the row's 0, or ANY non-bristle-solid brush at any value): motionBlurDose() = clamp(0, 0, 1000) * 0.001 = 0 (the ternary's else arm is the literal 0 for every other brush) — `1.6 + 0 * 1.5 = 1.6` and `2 + 0 * 1.5 = 2` exactly (IEEE), the snapshot guard reduces to `pickup > 0`, span = 0, n = 1, and the loop's single pass computes s = 0 (the kernel's `n > 1` ternary), ox = 0/aspect = 0, oy = 0, dr = the shipped 1.6 stampRect, bindGather(x + 0, y + 0, ...) — the shipped GL call sequence with identical uniforms and rects. The shader: `t2 = t` replaces `mix(t, chain, step(1e-4, 0))` whose value was t exactly (finite chain at 0); the S1 arm and tail are untouched. Both identities are ALSO proven empirically (harness m0/w0 byte equalities in Task 1; the 11 pre/post sha gates in Task 3).
</identity_arithmetic>
</sweep_law>

<kernels>
<!-- The three candidates differ ONLY in the <KERNEL> line(s). All share: full-weight impressions (the gather's own alpha — no per-impression weight, which the shared gather fragment cannot express without a new uniform), the offset-0 impression always present, reach = mw * 1.5 radii, the calibrated odd impression count. Applied VERBATIM. -->

Candidate V1 — "shutter" (symmetric exposure; the canonical camera-shutter vector blur):

```ts
      const s = n > 1 ? (i / (n - 1) - 0.5) * span : 0;
```
The mark is swept symmetrically ±span/2 about its true position: the stroke blurs fore and aft, both ends feather symmetrically, the interior texture stre
aks along travel. The most literal reading of a video vector blur.

Candidate V2 — "trail" (one-sided directional smear behind the travel):

```ts
      const s = n > 1 ? -(i / (n - 1)) * span : 0;
```
The impression at 0 is the true mark; the sweep extends BACKWARD along −travel only: the leading edge stays the crisp mark, the tail drags — an unmistakable one-way comet/smear.

Candidate V3 — "tent" (density-weighted exposure; dense at the centre, sparse at both ends):

```ts
      const q = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const s = span * 0.5 * q * Math.abs(q);
```
Offsets follow the inverse CDF of a triangular density over ±span/2 (dense near offset 0, sparse at the extremes): the union builds strongest at the mark and tapers in impression density toward both ends — a classic weighted shutter. NOTE (state in the SUMMARY): the engine's lerp union cannot scale a single impression's deposit weight without a new uniform inside the shared gather fragment, so the weighting is realised as offset DENSITY, not fractional per-impression alpha.

Pins (after the pick; replace <PICKED> with the winner's line(s) above, verbatim, as an ENGINE_SOURCE pin in scattering.test.ts):
- V1 pin: 'const s = n > 1 ? (i / (n - 1) - 0.5) * span : 0;'
- V2 pin: 'const s = n > 1 ? -(i / (n - 1)) * span : 0;'
- V3 pins: 'const q = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;' and 'const s = span * 0.5 * q * Math.abs(q);'
</kernels>

<pins>
<!-- Exact pin rewrites. Written RED-first in Task 3 (tests commit first, source second). All other pins in these files stay byte-identical. -->

solidMotif.test.ts (the test at ~171-222, 'gives every other tip the ARC-anchored stroke-frame law ...'):
- DELETE these expectContains needles: 'float dU = uTipMotionBlur * 0.0025;' / 'tipTap(v, fract(u + dU), sj)' / 'tipTap(v, fract(u - dU), sj)' / 'step(1e-4, uTipMotionBlur));'
- ADD: expectContains(surface, 'float t2 = t;')
- ADD negative (baseline [HEAD=1 EXPECT==0], verified): expectNotContains(surface, 'max(max(\n      tipTap')
- KEEP every S1/sampling pin ('float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;', the six shifted tap pins, the Sampling mix gate), every tipTap pin, 'float t = tipTap(v, fract(u), sj);', both existing negatives and every study-branch pin; update the motion prose to the deposit-time vector blur.

solidMarker.test.ts (the surface token loop ~932-967):
- DELETE these tokens from the loop: 'float dU = uTipMotionBlur * 0.0025;' / 'tipTap(v, fract(u + dU), sj)' / 'tipTap(v, fract(u - dU), sj)' / 'step(1e-4, uTipMotionBlur));'
- ADD token: 'float t2 = t;'
- ADD negative (same multiline token as above, baseline [HEAD=1 EXPECT==0]).
- KEEP 'uniform float uTipMotionBlur;' (the declaration stays), every S1/tipTap/study token, both existing negatives; update the motion prose (~924-927).

scattering.test.ts:
- Replace the snapshot test (~1690) — rename it to 'takes the snapshot after touch(rect), before the first sweep impression, at Pickup > 0 or a live Motion blur' and rewrite:
  touchAt = ink.indexOf('this.touch(rect);')
  snapAt = ink.indexOf('if (this.params.pickup > 0 || mw > 0) this.bristleSnapshot(rect);')
  depositAt = ink.indexOf('g.draw(this.ink.read, dr);')
  keep the touchAt < snapAt < depositAt ordering and the bristleSnapshot slice pins (unchanged).
- ADD (ENGINE_SOURCE / ink slice):
  "return this.brush.id === 'bristle-solid' ? clamp(this.solidTuning.tipMotionBlur, 0, 1000) * 0.001 : 0;"
  'const mw = this.motionBlurDose();'
  'this.stampRect(x, y, r, this.dw, this.dh, 1.6 + mw * SOLID_MOTION_REACH_RADII);'
  'const span = mw * SOLID_MOTION_REACH_RADII * r;'
  'const tx = Math.cos(this.tipStrokeAngle);'
  'const ty = Math.sin(this.tipStrokeAngle);'
  'for (let i = 0; i < n; i++) {'
  'const ox = (tx * s) / aspect;'
  'const oy = ty * s;'
  'const dr = this.stampRect(x + ox, y + oy, r, this.dw, this.dh, 1.6);'
  'this.bindGather(d, x + ox, y + oy, r, angle, pr, alongPx, endCap);'
  'this.bindGather(c, x + ox, y + oy, r, angle, pr, alongPx, endCap);'
  'this.bindGather(m, x + ox, y + oy, r, angle, pr, alongPx, endCap);'
  plus the PICKED kernel pin from <kernels>.
- ADD the calibrated constants pin (import the three names from './bristles'): SOLID_MOTION_REACH_RADII === 1.5, SOLID_MOTION_STEP_PX === 2, SOLID_MOTION_MAX_IMPRESSIONS === <calibrated n from Task 1> (odd).

coverage.test.ts (~218, the per-stamp protections test):
- Replace the exact-string pin with: 'const coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter), this.dw, this.dh, 2 + this.motionBlurDose() * SOLID_MOTION_REACH_RADII);'
- The rest of the block (touch(coverRect) before protectHistory(1, ...), before eachDab, no .protect in the callback) is unchanged.

Comment-only rewrites (same edits, Task 3; no code change):
- shaders.ts ~1314-1317 (the 'Motion blur is seven MAX taps along the ARC ...' bullet) -> the vector-blur-at-deposit description.
- shaders.ts ~1214-1218 (SOLID_GATHER_UNIFORMS comment, 'Motion blur is the arc smear.') and the uTipMotionBlur declaration comment ~1222 -> deposit-time sweep; declaration kept for the gather's binding table.
- Engine.ts bindGather comment ~4634-4637 ('Motion blur stays the arc smear') -> the deposit-time sweep sentence only.
- bristles.ts tipMotionBlur doc ~399-402 and the SOLID_TUNING_BANDS comment ~465-466 -> the vector-blur description (names/types/values untouched).
- solidMotif.test.ts (~176-180) and solidMarker.test.ts (~924-927) motion prose -> the vector-blur description.
</pins>

<render_matrix>
<!-- Exact harness commands. cwd = repository root. The bristle-tip scenario exports ONLY <gate>-pigment.png (+ <gate>.json) — there is no -transparent artifact (the 261208-hyo deviation, learned). The committed --angle operand and the round-2 cells /tmp/medium-engine/ize-{ref,e1,e2,e3}-* stay as-is; the rejected families are NOT re-rendered. -->

Artist's text tip extraction (TEMPORARY, never committed):
```
magick "/Users/lmarques/.config/efx-motion/brushes/96fe3fe8b93001b9afff84f7069fa763615cab4f5c3d952a3ea9b39508862ab4.webp" -alpha extract -depth 8 gray:- > app/src/assets/brush-tips/tmp-text-tip.mask
test "$(stat -f%z app/src/assets/brush-tips/tmp-text-tip.mask)" = "262144"
```
Then TEMPORARILY append to the tips array of app/src/assets/brush-tips/manifest.json (Edit tool, valid JSON): {"id":"wc/default-tmp-text-tip","name":"TMP Text Tip","file":"tmp-text-tip.mask"}

Render helper + matrices:
```
render() {
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "$1" --scenario bristle-tip --brush bristle-solid \
    --stroke-size 256 --size 1024 --texture "$2" --tip-motion-blur "$3" "${@:4}"
}
matrix() {
  local p="$1"
  render "ize-$p-m0"     wc/default-tmp-text-tip 0
  render "ize-$p-h1000"  wc/default-tmp-text-tip 1000
  render "ize-$p-v1000"  wc/default-tmp-text-tip 1000 --angle 90
  render "ize-$p-d1000"  wc/default-tmp-text-tip 1000 --angle 45
  render "ize-$p-c1000"  wc/default-tmp-text-tip 1000 --curve 100
  render "ize-$p-w0"     wc/default-wootha-002    0
  render "ize-$p-w1000"  wc/default-wootha-002    1000
}
matrix ref            # shipped law, BEFORE any temporary candidate edit
# per candidate: apply <sweep_law> (helpers + constants + shader removal) with
# that candidate's <KERNEL>, then matrix v1 / v2 / v3, then
#   git checkout -- packages/efx-watercolor/src/playground/shaders.ts \
#     packages/efx-watercolor/src/playground/Engine.ts packages/efx-watercolor/src/playground/bristles.ts
```

Density calibration (BEFORE any candidate sheet; on the V1 candidate state, straight 1000 cell only):
```
for cap in 17 25 33; do
  # temporarily set SOLID_MOTION_MAX_IMPRESSIONS = $cap in bristles.ts, then:
  render "ize-cal-$cap" wc/default-tmp-text-tip 1000
  magick /tmp/medium-engine/ize-cal-$cap-pigment.png -crop 700x420+162+302 +repage -resize 200% /tmp/medium-engine/ize-cal-$cap-crop.png
done
magick montage -label '%t' /tmp/medium-engine/ize-cal-17-crop.png /tmp/medium-engine/ize-cal-25-crop.png /tmp/medium-engine/ize-cal-33-crop.png \
  -tile 3x1 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/ize-cal-contact.png
```
Pick the SMALLEST cap whose 200% crop shows no repeated glyph copies / stepped beats along the streak (one continuous smear only). Record the calibrated cap; every subsequent matrix uses it. If even 33 repeats, STOP: keep the crops, return CHECKPOINT REACHED with the evidence — do not show defect sheets and do not raise the cap silently.

Contact sheet per prefix (white-flattened so the paint reads on paper):
```
magick montage -label '%t' \
  /tmp/medium-engine/ize-v1-m0-pigment.png /tmp/medium-engine/ize-v1-h1000-pigment.png \
  /tmp/medium-engine/ize-v1-v1000-pigment.png /tmp/medium-engine/ize-v1-d1000-pigment.png \
  /tmp/medium-engine/ize-v1-c1000-pigment.png /tmp/medium-engine/ize-v1-w0-pigment.png \
  /tmp/medium-engine/ize-v1-w1000-pigment.png \
  -tile 4x2 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/ize-v1-contact.png
```
(repeat for ref / v2 / v3; if the label font is unavailable, montage without -label — the per-cell mapping is spelled out at the checkpoint.)

Candidate identity gates (Task 1): for each candidate X in v1 v2 v3:
- cmp -s /tmp/medium-engine/ize-ref-m0-pigment.png /tmp/medium-engine/ize-$X-m0-pigment.png
- cmp -s /tmp/medium-engine/ize-ref-w0-pigment.png /tmp/medium-engine/ize-$X-w0-pigment.png
- ! cmp -s /tmp/medium-engine/ize-ref-h1000-pigment.png /tmp/medium-engine/ize-$X-h1000-pigment.png
- ! cmp -s /tmp/medium-engine/ize-ref-v1000-pigment.png /tmp/medium-engine/ize-$X-v1000-pigment.png
- ! cmp -s /tmp/medium-engine/ize-ref-d1000-pigment.png /tmp/medium-engine/ize-$X-d1000-pigment.png
- ! cmp -s /tmp/medium-engine/ize-ref-c1000-pigment.png /tmp/medium-engine/ize-$X-c1000-pigment.png
(The m0/w0 equalities double as the motion-0 render identity of the candidate shader removal + Engine edit. "Visibly smears" is the artist's call at the checkpoint; the byte gates only prove the law is live at every direction.)

Task 3 identity captures (same render helper; pre BEFORE any source edit — the same hygiene order as 261208-hyo: pre captures with the temp entry, revert it, RED/GREEN suites on the clean tree, recreate the temp entry for post/final, revert before the full suite/check/build):
- Text tip at Motion blur 0: ize-pre-t0s (straight), ize-pre-t0v (--angle 90), ize-pre-t0d (--angle 45), ize-pre-t0c (--curve 100).
- Study crops (straight): ize-pre-study{1,2,3}-m0 and -m1000 with --texture wc/default-bristle-solid / wc/default-bristle-solid-02 / wc/default-bristle-solid-03.
- Another brush: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate ize-pre-round --scenario bristle-tip --brush bristle-round --stroke-size 256 --size 1024 --texture wc/default-wootha-002 --tip-motion-blur 1000` (motion 1000 must be a no-op for a non-bristle-solid brush).
- 11 gates total; the same set repeats after the edit as ize-post-*.
```
shasum -a 256 /tmp/medium-engine/ize-pre-*.png  | sed 's/ize-pre-/ize-X-/'  | sort > /tmp/medium-engine/ize-pre.sha
shasum -a 256 /tmp/medium-engine/ize-post-*.png | sed 's/ize-post-/ize-X-/' | sort > /tmp/medium-engine/ize-post.sha
diff /tmp/medium-engine/ize-pre.sha /tmp/medium-engine/ize-post.sha
```
Final-law evidence (not identity-gated; must equal the picked candidate's cells): ize-final-{h1000,v1000,d1000,c1000,w1000} with the same geometry operands as the matrix cells, then
`for k in h1000 v1000 d1000 c1000 w1000; do cmp -s /tmp/medium-engine/ize-final-$k-pigment.png /tmp/medium-engine/ize-<pick>-$k-pigment.png || exit 1; done`
(<pick> = v1, v2 or v3, resolved from the checkpoint record; record the digestPigment pairs in the SUMMARY).
</render_matrix>

<tasks>

<task type="auto">
  <name>Task 1: Render the shipped reference, calibrate the sweep density, and render the three vector-blur candidates to contact sheets</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask</files>
  <precondition>ImageMagick is on PATH as magick (true at HEAD: /opt/homebrew/bin/magick), headless Chrome is available through the probe driver (probe.bundle.js present), no app server is running, and HEAD is 382ee3032 (the committed --angle operand — do NOT redo it).</precondition>
  <action>
Follow <render_matrix> in this exact order.
1. Extract the artist's text tip alpha to a 512² R8 mask (exactly 262144 bytes) and TEMPORARILY add the wc/default-tmp-text-tip manifest entry. With the tree untouched, render the shipped reference matrix (prefix ref) — its 1000 cells show the old seven-tap mask densification the artist is replacing.
2. Apply the <sweep_law> edits (Engine helper + prologue + coverRect widening + bristles constants + the exact shader removal) with the V1 <KERNEL> (temporary; constants imported into Engine.ts).
3. Density calibration per <render_matrix>: caps 17 / 25 / 33 on the straight 1000 cell, 200% crops, montage. Choose the smallest cap with no repeated glyph copies; record it and keep it for every matrix. If even 33 repeats, return CHECKPOINT REACHED with the crops (do not proceed to sheets).
4. Render V1's matrix at the calibrated cap; restore the three touched files; apply V2 (same base, V2 kernel) and render; restore; apply V3 and render; restore. Record the capture wall times the harness prints for ref-h1000 and each candidate's h1000 (one line per candidate).
5. Build the four contact sheets and run the candidate identity gates per <render_matrix> (each candidate's m0 and w0 byte-identical to the reference; h1000/v1000/d1000/c1000 all different).
6. Run NO test suite while the temporary manifest entry exists. Revert the temporary entry (`git checkout -- app/src/assets/brush-tips/manifest.json`), delete app/src/assets/brush-tips/tmp-text-tip.mask, and confirm `git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/Engine.ts packages/efx-watercolor/src/playground/bristles.ts` is empty. Never stage or commit the temporary entry, mask or candidate edits. Record the calibrated cap, the gate -> candidate mapping and the timings for the checkpoint.
  </action>
  <verify>
    <automated>for f in ref v1 v2 v3; do for c in m0 h1000 v1000 d1000 c1000 w0 w1000; do test -f /tmp/medium-engine/ize-$f-$c-pigment.png || exit 1; done; done && for f in ref v1 v2 v3; do test -f /tmp/medium-engine/ize-$f-contact.png || exit 1; done && test -f /tmp/medium-engine/ize-cal-contact.png && for c in 17 25 33; do test -f /tmp/medium-engine/ize-cal-$c-pigment.png && test -f /tmp/medium-engine/ize-cal-$c-crop.png || exit 1; done && for x in v1 v2 v3; do cmp -s /tmp/medium-engine/ize-ref-m0-pigment.png /tmp/medium-engine/ize-$x-m0-pigment.png && cmp -s /tmp/medium-engine/ize-ref-w0-pigment.png /tmp/medium-engine/ize-$x-w0-pigment.png && ! cmp -s /tmp/medium-engine/ize-ref-h1000-pigment.png /tmp/medium-engine/ize-$x-h1000-pigment.png && ! cmp -s /tmp/medium-engine/ize-ref-v1000-pigment.png /tmp/medium-engine/ize-$x-v1000-pigment.png && ! cmp -s /tmp/medium-engine/ize-ref-d1000-pigment.png /tmp/medium-engine/ize-$x-d1000-pigment.png && ! cmp -s /tmp/medium-engine/ize-ref-c1000-pigment.png /tmp/medium-engine/ize-$x-c1000-pigment.png || exit 1; done && test ! -e app/src/assets/brush-tips/tmp-text-tip.mask && test -z "$(git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts packages/efx-watercolor/src/playground/Engine.ts packages/efx-watercolor/src/playground/bristles.ts)"</automated>
    HEAD baseline: the shipped harness renders; every candidate's Motion-blur-0 output equals the reference bytes (also proving the motion-0 identity of the temporary Engine sweep and shader removal); every candidate's high-value output differs at all four directions; the calibration ladder exists and its chosen cap is recorded.
  </verify>
  <done>Four contact sheets exist at /tmp/medium-engine/ize-{ref,v1,v2,v3}-contact.png plus the calibration sheet; the calibrated impression cap is recorded; each candidate's motion-0 renders are byte-identical to the shipped reference and its h1000/v1000/d1000/c1000 renders differ; the capture timings and the gate -> candidate mapping are recorded; the temporary manifest entry, mask and all candidate shader/Engine/bristles edits are gone and uncommitted.</done>
</task>

<task type="checkpoint:decision" gate="blocking-human">
  <name>Artist picks the vector-blur sweep kernel from the rendered candidates</name>
  <files>/tmp/medium-engine/ize-ref-contact.png, /tmp/medium-engine/ize-v1-contact.png, /tmp/medium-engine/ize-v2-contact.png, /tmp/medium-engine/ize-v3-contact.png, /tmp/medium-engine/ize-cal-contact.png</files>
  <decision>Which deposition-time vector-blur sweep should replace the seven-tap mask densification as the Motion blur law?</decision>
  <context>
THE MECHANISM CHANGED: Motion blur is now a real VECTOR BLUR — the painted mark itself is integrated along its motion vector, exactly like video/camera-shutter motion blur. At every dab the engine stamps the complete applied mark (the same tip, the same carried paint, the same pickup) as a dense sweep of full-weight impressions along that dab's travel direction; the impressions are so close that they merge into ONE continuous streaked smear of the deposit — not a mask resample (round 1's failure) and not a handful of displaced field reads (round 2's blocky lattice). The sweep uses each dab's own local tangent, so the smear follows curves. The undilated centre impression is always in the sweep and the union only adds paint, so the mark can NEVER fade at high values. The impression density was calibrated before these sheets (see /tmp/medium-engine/ize-cal-contact.png, 200% crops: the chosen cap shows no repeated glyph copies).

Each contact sheet has seven cells: top row = text tip Motion blur 0 straight, 1000 straight, 1000 at --angle 90, 1000 at --angle 45; bottom row = text tip 1000 curved (--curve 100), Wootha 002 0 straight, Wootha 002 1000 straight. The first sheet is the SHIPPED law (the old densification). Every motion-0 cell on every sheet is byte-identical to the shipped one.

WHAT TO LOOK FOR:
- One continuous smear of the APPLIED paint along the travel direction on the 1000 cells — straight, 45°, 90° and curved: no repeated glyph copies, no stepped lattice, no density banding.
- The direction must READ: at --angle 90 the streak must lie vertical, at 45° diagonal, and on the curved cell it must follow the bend dab by dab.
- No fade: the mark's centre stays as strong as at 0; the smear only extends it.
- The Wootha 1000 cells (organic chip) must show the same dragged, streaked texture.

Absolute paths:
- shipped reference: /tmp/medium-engine/ize-ref-contact.png
- candidate V1 (shutter): /tmp/medium-engine/ize-v1-contact.png
- candidate V2 (trail): /tmp/medium-engine/ize-v2-contact.png
- candidate V3 (tent): /tmp/medium-engine/ize-v3-contact.png

One line per candidate:
- V1 shutter — the mark swept symmetrically ±reach/2 about its true position: a camera-shutter blur, both ends feather symmetrically; the most literal vector-blur read.
- V2 trail — the true mark plus a one-sided trail behind the travel: leading edge crisp, tail drags; the most directional comet/smear read.
- V3 tent — symmetric sweep with the impressions DENSEST at the centre and sparse at the ends (a weighted shutter realised as offset density): strongest centre, tapered ends.

All three scale continuously with the row (reach = row * 1.5 radii at 1000) and 0 is byte-identical. At the shipped defaults the law runs on the sheet path (Opacity 100); the layer path (Opacity < 100 / Edge blur > 0) deposits once per dab by design. The rejected families (round 1 mask taps; round 2 displaced wet-cover reads) are dead; do not offer them.

The live law is NOT written before this pick. If none of the three reads right, reply "none" with the visual reason instead of picking — the quick returns for re-candidating.
  </context>
  <options>
    <option id="V1">
      <name>V1 — shutter (symmetric exposure sweep)</name>
      <pros>Unmistakably a vector blur: the applied mark is integrated both fore and aft, so every stroke-end and every curve envelope shows the same symmetric streak; the texture drags along travel.</pros>
      <cons>The leading edge blurs too — the stroke's front loses its crispness at high values.</cons>
    </option>
    <option id="V2">
      <name>V2 — trail (one-sided sweep behind the travel)</name>
      <pros>Maximally directional: the leading edge keeps the true mark and the tail drags behind — the classic comet smear; the direction read is the strongest of the three.</pros>
      <cons>One-sided by construction — the blur leans backward; if a symmetric exposure is the wanted look, this overdoes the direction.</cons>
    </option>
    <option id="V3">
      <name>V3 — tent (density-weighted symmetric sweep)</name>
      <pros>Weighted like a photographic shutter: the centre accumulates most, the ends taper; the most "exposure-like" falloff of the streak's intensity in the geometry.</pros>
      <cons>With the union composite the taper shows mainly at the streak's extremes; the tail tips can read sparser than V1's even spread.</cons>
    </option>
  </options>
  <verify>
    <automated>test -f /tmp/medium-engine/ize-ref-contact.png && test -f /tmp/medium-engine/ize-v1-contact.png && test -f /tmp/medium-engine/ize-v2-contact.png && test -f /tmp/medium-engine/ize-v3-contact.png && test -f /tmp/medium-engine/ize-cal-contact.png</automated>
  </verify>
  <done>The artist's pick (V1, V2 or V3 — or "none" with a reason) and the calibrated impression cap are recorded with the contact-sheet paths; the executor STOPS here and resumes task 3 only with the recorded pick.</done>
  <resume-signal>Select: V1, V2 or V3 — or reply none with the reason</resume-signal>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Implement the artist-picked vector-blur sweep and the shader chain removal, rewrite the pins, prove the identities, rebuild dist</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/scattering.test.ts, packages/efx-watercolor/src/playground/coverage.test.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask, .planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md</files>
  <precondition>The artist's pick from checkpoint C1 was recorded (V1, V2 or V3) together with the calibrated impression cap from Task 1. If the pick is "none" or absent, halt and return CHECKPOINT REACHED — do not choose a law or a density on the artist's behalf.</precondition>
  <reversibility rating="reversible">One helper, one loop body, one guard/rect widening, three constants and one shader-span removal; Motion blur 0 is gated back to the shipped bytes, the S1 arm, the study branch and every other brush are untouched, so a revert (or a later law) is a one-commit operation.</reversibility>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN). Per <pins>:
    - solidMotif.test.ts and solidMarker.test.ts: delete the four old motion needles/tokens (dU, both shifted tap reads, the motion mix gate), add 'float t2 = t;', add the old-chain multiline negative (baseline [HEAD=1 EXPECT==0]); keep every S1/sampling/tipTap/study pin, 'float t = tipTap(v, fract(u), sj);' and both existing negatives byte-identical; update the motion prose.
    - scattering.test.ts: rewrite the snapshot test (new name, 'if (this.params.pickup > 0 || mw > 0) this.bristleSnapshot(rect);', 'g.draw(this.ink.read, dr);', the touch < snap < deposit ordering) and add the motionBlurDose / rect / span / travel / loop / kernel pins plus the calibrated constants pins.
    - coverage.test.ts: replace the exact coverRect pin with the widened form.
    - RED proof: the three files fail on the new tokens against the shipped source (missing text / the old-chain negative finding the shipped chain).
    Then implement per <sweep_law>: motionBlurDose + the bristleInk prologue and sweep loop with the PICKED kernel verbatim, the widened coverRect protection, the three SOLID_MOTION_* constants (calibrated cap) and the exact shader-span removal. Update the comments listed in <pins> (comment-only).
  </behavior>
  <action>
Implement the ARTIST-PICKED kernel (V1 / V2 / V3 from checkpoint C1) verbatim from <sweep_law> and <kernels>. Do NOT touch the study branch, tipTap, the upright mapping, the jitter block, the S1 Sampling arm, the tail smoothstep, the uniform declarations or any other brush/code.
Provenance, pre/post captures, ordering constraints and the revert of the temporary manifest entry are defined in <render_matrix>: recreate the temporary mask + manifest entry first and capture the ize-pre-* identity gates (11) BEFORE any source edit; revert the temporary entry; run the focused suites to record the RED failure and commit the tests only as test(261208-ize-01); implement the shader + Engine + bristles edits and commit as feat(261208-ize-01); recreate the temporary entry, capture ize-post-* (same 11 gates) and ize-final-* (the five evidence gates), and verify the final pigment bytes equal the picked candidate's matrix cells. Revert the temporary entry and mask before running any suite or build. Finally run the full package suite, `pnpm --dir packages/efx-watercolor run check` and `pnpm --dir packages/efx-watercolor run build` so the artist's Studio UAT (a fresh app build resolving the package dist) runs the new law. Write the SUMMARY at the plan's output path recording the pick, the calibrated cap, the gates, the digest pairs, the capture timings and the Studio UAT rows as PENDING (human_needed) — never passed. Never stage the temporary entry, mask or /tmp captures; never push; never start the app server; `vitest run` only, never watch.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/scattering.test.ts src/playground/coverage.test.ts src/playground/solidTuning.test.ts && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && shasum -a 256 /tmp/medium-engine/ize-pre-*.png | sed 's/ize-pre-/ize-X-/' | sort > /tmp/medium-engine/ize-pre.sha && shasum -a 256 /tmp/medium-engine/ize-post-*.png | sed 's/ize-post-/ize-X-/' | sort > /tmp/medium-engine/ize-post.sha && diff /tmp/medium-engine/ize-pre.sha /tmp/medium-engine/ize-post.sha && test -z "$(perl -0777 -ne 'print "HIT" if /max\(max\(\n      tipTap/' packages/efx-watercolor/src/playground/shaders.ts)" && test "$(grep -v '^//' packages/efx-watercolor/src/playground/shaders.ts | grep -v '^ *//' | grep -c 'step(1e-4, uTipMotionBlur')" = "0" && test ! -e app/src/assets/brush-tips/tmp-text-tip.mask && test -z "$(git status --porcelain -- app/src/assets/brush-tips)"</automated>
    HEAD baseline: the old-chain multiline token count is 1 at HEAD, expectation 0; the motion mix-gate count is 1 at HEAD, expectation 0. The pinned suites are green before this task's edits and RED on the new tokens after the test commit. The sha diff must be empty over the 11 pre/post PNG sets (text tip at Motion blur 0 straight / 90° / 45° / curved, three study crops at 0 and 1000, and the bristle-round + Wootha capture at 1000). Final-law gates compare ize-final-{h1000,v1000,d1000,c1000,w1000} byte-for-byte with ize-<pick>-*.
  </verify>
  <done>The picked kernel is live at deposit only; the shader's seven-tap chain is gone (t2 = t, negative pin); both gather test files pin t2 and the negative with the S1/tipTap/study pins untouched; scattering.test.ts pins motionBlurDose, the pickup-or-motion snapshot guard, the widened rects, the sweep loop and the calibrated constants; coverage.test.ts pins the widened coverRect protection; the focused suites, the full package suite, check and build are green; the pre/post sha256 diff is empty over the 11 identity gates; the final capture bytes equal the picked candidate's matrix cells; the temporary mask/manifest entry are gone and uncommitted; the SUMMARY records the pick, the calibrated cap, the gates, the digests, the timings and the PENDING Studio UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tuning signal -> deposit loop | uTipMotionBlur flows from the panel/app into shader state (band-clamped 0..1000); the Engine now reads the same bag value per dab via motionBlurDose() |
| snapshot texture -> gather | every sweep impression reads uSnapA/uSnapB/uTimes inside the surface tipMask — stale or out-of-rect reads would paint from wrong state; the snapshot is taken once pre-sweep over the widened rect |
| Engine rects -> deposit draws | the widened stampRect/touch/coverRect extend the undo tiles, dirty region and fixed-pool protection at motion > 0 |
| deposit loop -> GPU | N impressions re-run the four deposit draws + marker per dab — the only cost and state surface added |
| repository -> harness | a TEMPORARY manifest entry + R8 mask let the harness read the artist's private tip; must never reach a commit |
| shader source -> rendered pixels | one subtractive branch edit (chain removal) plus the deposit sweep change what every Solid Bristle Motion-blur stroke looks like |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261208-ize-01 | Tampering | Engine.bristleInk sweep loop + motionBlurDose | low | mitigate | The dose is brush-gated to bristle-solid and clamped [0,1]; n is bounded (<= SOLID_MOTION_MAX_IMPRESSIONS, odd, 1 at motion 0); every impression draws scissored to its own 1.6 stampRect inside the snapshot/touch rects; the same gather permutation runs for deposit, cover and marker; no new uniform, sampler or texture unit; the chosen law is pinned and the pre/post render identities cover motion 0. |
| T-261208-ize-02 | Denial of service | N x deposit draws on the solid surface brush | low | accept | n <= 25 (calibrated) x 5 draws per dab, only while the artist raises a row that defaults to 0; the layer arm still deposits once; harness capture timings are recorded and the Studio UAT rows include the live-feel check. |
| T-261208-ize-03 | Repudiation | temporary wc/default-tmp-text-tip manifest entry + tmp-text-tip.mask | medium | mitigate | Task 1 and task 3 revert with `git checkout -- app/src/assets/brush-tips/manifest.json`, delete the mask, gate `git status --porcelain` empty, never stage the items, and run no test suite while the entry exists. |
| T-261208-ize-04 | Tampering | widened stampRect/touch + coverRect protection | low | mitigate | Only bristle-solid with dose > 0 widens; motion 0 keeps 1.6 and 2 exactly (pinned strings + the 11 render-identity gates); the widened areas are covered by touch/protectHistory so undo stays total over the swept paint. |
| T-261208-ize-SC | Tampering | package installs | low | accept | No package is installed; the quick edits existing workspace-package source and renders through the committed harness. |

Security posture: ASVS L1 review, block on high — no high threat exists. ai-integration, assumption-delta and schema-gate hooks: not applicable (no external API, no pluralization change, no ORM schema).
</threat_model>

<verification>
Run from the repository root.

1. `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/scattering.test.ts src/playground/coverage.test.ts src/playground/solidTuning.test.ts`
2. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — `vitest run` only, never watch)
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build` (local dist for the Studio UAT; dist is not committed)

Task 1 gates: four contact sheets + the calibration sheet exist; every candidate's m0 and w0 pigment PNGs are byte-identical to the reference's; every candidate's h1000/v1000/d1000/c1000 differs; the calibrated impression cap is recorded.

Identity gates (byte-identical, sha256 diff empty): text tip at Motion blur 0 straight / 90° / 45° / curved; wc/default-bristle-solid, -02, -03 at Motion blur 0 and 1000 (straight); bristle-round + Wootha 002 at 1000. Final-law evidence: the motion-1000 captures reproduce the picked candidate's matrix cells byte-for-byte.

Grep gates: the retired chain's multiline token count is 0 (HEAD baseline 1); the retired motion mix-gate count is 0 (HEAD baseline 1).

Studio UAT (human_needed — recorded PENDING in the SUMMARY, never claimed here):
- Motion blur reads as ONE continuous directional vector-blur smear of the deposited paint along the stroke's travel at any direction (horizontal, vertical, 45°, curved) — no repeated glyph copies, no density banding, no fade-out at high values; 0 unchanged from the shipped build.
- Judge with the artist's text tip and Wootha on straight, 45°, vertical and curved strokes at a high Motion blur value, then at 0 against the shipped build. Known and intended at the defaults: the law runs on the sheet path (Opacity 100 / Edge blur 0); the layer path deposits once per dab; the smear extensions carry paint but not emboss thickness.
</verification>

<success_criteria>
- Motion blur is a TRUE VECTOR BLUR: dense full-weight impressions of the applied mark swept per dab along the stroke's own travel vector, unioned by the shipped lerp into one continuous streak that follows curves and never fades; the rejected mask-tap and displaced-cover families are not re-proposed.
- Density is calibrated from a rendered ladder (no repeated glyph copies) BEFORE the artist sees any sheet; the calibrated cap is recorded and pinned.
- Four contact sheets exist and the artist's pick is recorded at the blocking-human checkpoint before any live law is written.
- The picked kernel is live at deposit; the seven-tap MAX chain is gone (negative pin); Motion blur 0 is byte-identical (arithmetic shown + 11 sha gates green).
- The snapshot guard (pickup-or-motion), the widened rects and the widened per-stamp coverRect protection are live and pinned; the study branch, tipTap, the S1 Sampling arm, the uniform declarations and every other brush are byte-identical.
- The focused suites, full package suite, check and build are green; the local dist is rebuilt for the Studio UAT.
- The SUMMARY records the pick, the calibrated cap, the gates, the digest pairs, the timings and the Studio UAT rows as PENDING (human_needed).
</success_criteria>

<output>
Create `.planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md` when done
</output>
