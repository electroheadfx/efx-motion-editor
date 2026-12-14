---
phase: 261208-hyo
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - .planning/quick/261208-hyo-in-milestone-quick-milestone-v2-2-0-soli/261208-hyo-SUMMARY.md
autonomous: false
requirements: [261208-hyo]
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Sampling no longer scales the chip's texture-Y frequency: the non-study tipMask branch samples every read at the natural chip size (alongPx / hw * 0.5 + 0.5, no gain) and densifies with along-arc shifted MAX taps whose phase dose scales with uTipSample — the motion row's mechanism, stamp size constant, no vertical squash."
    - "Sampling 0 is byte-identical: the new arm is mix-gated by step(1e-4, uTipSample), dU = uTipMotionBlur * 0.0025 equals the old expression exactly at gain 1, and pre/post harness captures of the artist's text tip at Sampling 0 (straight + --curve 100) hash equal."
    - "The study branch, tipTap (upright mapping, recorded uTipRotation, mip-LOD tip blur) and the three bundled study crops (wc/default-bristle-solid, -02, -03) stay byte-identical at Sampling 0 and 5000, straight, before/after the edit."
    - "The Motion blur row keeps its physical dose blur*0.005 half-widths at every Sampling value (dU no longer multiplies any sampling gain)."
    - "The artist judges rendered contact sheets (shipped reference + three candidates: S1 union-7, S2 mirror-7, S3 union-13) at a blocking-human checkpoint BEFORE the live law is written; the picked candidate id is implemented verbatim."
    - "The Studio visual UAT (text tip + Wootha, vertical/horizontal/curved: high Sampling densifies into continuous paint with no vertical squash; 0 unchanged) stays PENDING (human_needed) in the SUMMARY — never claimed as passed."
  artifacts:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
  key_links:
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/solidMotif.test.ts
      via: "the new-law tokens (u formula, dU formula, the picked arm) pinned as source strings and green after the edit; the retired frequency-gain token absent from the surface gather"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/solidMarker.test.ts
      via: "the same tokens inside the surface tipMask token loop; study-branch and tipTap pins untouched and still green"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "bindGather uploads uTipSample / uTipMotionBlur from solidTuning (lines ~4640-4641) — binding path unchanged; the new law consumes the same uniforms"
    - from: packages/efx-watercolor/probe/medium-engine/run.mjs
      to: app/src/assets/brush-tips/manifest.json
      via: "a TEMPORARY wc/default-tmp-text-tip entry resolves the artist's extracted 512² alpha; reverted before any commit"
---

<objective>
Replace the Solid Bristle Sampling law in the non-study branch of the surface tipMask: stop multiplying the texture-Y frequency (which vertically squashes the stamp) and densify along the stroke with the Motion blur row's along-arc shifted-tap MAX mechanism (stamp size constant). The artist picks the look from rendered candidates FIRST; the live law is written only after that pick.

Purpose: the artist's explicit replacement direction (2026-12-08) — Sampling must read as "the motion row's look without the vertical stretch". History binding: along-stroke tiling, whole-chip per-dab stamps, brush-direction rotation, across-only lanes and any removal of the tip's visible character were rejected; Sampling 0 must remain the shipped one-chip-per-diameter cadence byte-identically.

Process (the RULE, encoded below): Task 1 renders a shipped-law reference matrix and THREE candidate laws through the real engine (headless Chrome harness — never the app server) with the artist's text tip and Wootha 002, and saves contact sheets; Task 2 is a blocking-human checkpoint where the artist picks S1 / S2 / S3 from the images; Task 3 implements the picked candidate verbatim, rewrites the Sampling pins, proves the byte identities, and rebuilds the local package dist for the Studio UAT. Candidate shader edits are TEMPORARY and restored; nothing candidate-specific is committed.

Deviation note: Task 1 carries type="auto", not "tracer" — the orchestrator's mandated experiment-first structure (candidates -> artist checkpoint -> live law) makes the candidate render the lead slice; the production slice is Task 3 after the pick.

Guardrails (hard): only the non-study branch of the surface tipMask and the Sampling pins change — the study branch, tipTap (upright mapping, recorded rotation, mip blur), the motion seven-tap chain, and every other brush stay byte-identical; `vitest run` only, never watch; no app server launch; no git push; the temporary mask + manifest entry are never committed.

Source audit:
- GOAL (quick 261208-hyo description): replace the frequency-scaling Sampling law with along-arc shifted taps; render candidates first; Sampling 0 byte-identical — COVERED by tasks 1-3.
- REQ (261208-hyo): the RULE (candidates -> checkpoint -> live law), the guardrails (branch-only edit, study crops + text-tip identities, dist rebuild, vitest run only) and the artist UAT rows — COVERED by tasks 1-3 and the verification block.
- RESEARCH: no RESEARCH.md; ground truth is the current law (shaders.ts lines ~1298-1352), the pins (solidMarker.test.ts ~904-980, solidMotif.test.ts ~155-214), the harness operands (run.mjs usage line ~397, tip operands ~794-837, texture resolution ~718-753) and the SolidTuning bands (bristles.ts ~440-470). No open items.
- CONTEXT: the planning-context guardrails (render harness candidates FIRST; text tip + Wootha straight and curved; temp manifest revert; Sampling-0 identity; study crops identity; pins rewrite; dist rebuild; UAT pending) — every item maps to a task or verify step.

Output: three candidate contact sheets + the shipped reference sheet at /tmp/medium-engine/hyo-{ref,s1,s2,s3}-contact.png, the artist's recorded pick, the picked law live in the surface gather with rewritten pins, byte-identity proofs, a rebuilt dist, and a SUMMARY that records the pick, the gates and the PENDING Studio UAT rows.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/solidMotif.test.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs

Load Skill("efx-studio-paint") before touching the sampler or its comments, and Skill("spike-findings-efx-motion-editor") before running the harness (references/measurement-harness.md: real engine in headless Chrome, never a CPU re-implementation, never the dev server).

Current law (shaders.ts, non-study branch of the surface tipMask, ~1324-1351): u = (alongPx / hw) * repeatGain * 0.5 + 0.5 with repeatGain = 1 + clamp(uTipSample,0,5000)*0.015 — the frequency multiply that squeezes the stamp vertically; dU = uTipMotionBlur * 0.0025 * repeatGain (the coupling to retire); seven MAX motion taps at u ± dU fractions; tail smoothstep(uRough*0.45, +0.5). The study branch above it (uTipStudyRibbon > 0.5) and tipTap are untouchable.
</context>

<sampling_candidates>
<!-- The three candidate laws. Applied VERBATIM by the executor (task 1 temporarily per candidate; task 3 for the picked id). All share the same base edit and differ only in the sampling arm. -->

Shared base replacement (all candidates), in the non-study branch of tipMask:
1. Delete the frequency-gain declaration line (the gain token built from uTipSample * 0.015) and replace the arc coordinate line with exactly:
   `  float u = (alongPx / hw) * 0.5 + 0.5;`
2. Replace the motion-tap dose line with exactly:
   `  float dU = uTipMotionBlur * 0.0025;`
3. Keep the jitter block (e0 / e1 / sj), `float t = tipTap(v, fract(u), sj);`, the seven-tap MAX motion chain ending in `step(1e-4, uTipMotionBlur));`, and the tail `float th = uRough * 0.45; return smoothstep(th, th + 0.5, t2);` byte-identical.
4. Insert the picked candidate's arm between the motion-chain statement and `float th`.
Byte identity at uTipSample = 0: mix(x, y, step(1e-4, 0)) returns x exactly (the motion row's shipped precedent), and (a / b) * 0.5 and (a / b) * 1.0 * 0.5 plus blur * 0.0025 vs blur * 0.0025 * 1.0 are IEEE-identical.

Candidate S1 — "union-7" (six shifted taps + base over up to one chip cycle):
```
  // Sampling (S1): densify along the ARC with shifted full-size taps — the
  // motion row's MAX mechanism at a phase dose; the chip is never stretched.
  // 0 = the shipped one-chip cadence; 5000 unions a full chip cycle.
  float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;
  float sMax = max(tipTap(v, fract(u + sDose * 0.1667), sj),
    max(tipTap(v, fract(u + sDose * 0.3333), sj),
      max(tipTap(v, fract(u + sDose * 0.5), sj),
        max(tipTap(v, fract(u + sDose * 0.6667), sj),
          max(tipTap(v, fract(u + sDose * 0.8333), sj),
            tipTap(v, fract(u + sDose), sj))))));
  t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));
```
Pins for S1: 'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;', 'tipTap(v, fract(u + sDose * 0.1667), sj)', 't2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));'

Candidate S2 — "mirror-7" (the motion row's own symmetric lattice, sampling dose; 2.5 chip cycles at 5000):
```
  // Sampling (S2): the SAME symmetric MAX lattice the motion row runs, driven
  // by the sampling dose — seven ghosted reads over the arc, stamp size
  // constant; 0 = the shipped one-chip cadence.
  float sD = clamp(uTipSample, 0.0, 5000.0) * 0.0005;
  t2 = mix(
    t2,
    max(t2, max(max(tipTap(v, fract(u + sD), sj), tipTap(v, fract(u - sD), sj)),
      max(tipTap(v, fract(u + sD * 0.6667), sj),
        max(tipTap(v, fract(u - sD * 0.6667), sj),
          max(tipTap(v, fract(u + sD * 0.3333), sj),
            tipTap(v, fract(u - sD * 0.3333), sj)))))),
    step(1e-4, uTipSample));
```
Pins for S2: 'float sD = clamp(uTipSample, 0.0, 5000.0) * 0.0005;', 'tipTap(v, fract(u + sD), sj)', 'tipTap(v, fract(u - sD), sj)'

Candidate S3 — "union-13" (twelve shifted taps + base over the same one-cycle span; smoothest, costliest):
```
  // Sampling (S3): a dense twelve-tap union across the same phase span — the
  // smooth variant of S1 (more taps, same dose), maximal continuity at 5000.
  float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;
  float sMax = max(tipTap(v, fract(u + sDose * 0.0833), sj),
    max(tipTap(v, fract(u + sDose * 0.1667), sj),
      max(tipTap(v, fract(u + sDose * 0.25), sj),
        max(tipTap(v, fract(u + sDose * 0.3333), sj),
          max(tipTap(v, fract(u + sDose * 0.4167), sj),
            max(tipTap(v, fract(u + sDose * 0.5), sj),
              max(tipTap(v, fract(u + sDose * 0.5833), sj),
                max(tipTap(v, fract(u + sDose * 0.6667), sj),
                  max(tipTap(v, fract(u + sDose * 0.75), sj),
                    max(tipTap(v, fract(u + sDose * 0.8333), sj),
                      max(tipTap(v, fract(u + sDose * 0.9167), sj),
                        tipTap(v, fract(u + sDose), sj))))))))))));
  t2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));
```
Pins for S3: 'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;', 'tipTap(v, fract(u + sDose * 0.0833), sj)', 't2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));'

Shared pins (both test files, after the pick): 'float u = (alongPx / hw) * 0.5 + 0.5;', 'float dU = uTipMotionBlur * 0.0025;', plus expectNotContains(surface, 'repeatGain') so the frequency scaling can never return. The study pins, tipTap pins and the motion tap tokens stay untouched.
</sampling_candidates>

<render_matrix>
<!-- Exact harness commands. cwd = repository root. Results: /tmp/medium-engine/<gate>.json + <gate>-{transparent,coverage,pigment}.png. -->

Artist's text tip extraction (both tasks that render; TEMPORARY, never committed):
```
magick "/Users/lmarques/.config/efx-motion/brushes/96fe3fe8b93001b9afff84f7069fa763615cab4f5c3d952a3ea9b39508862ab4.webp" -alpha extract -depth 8 gray:- > app/src/assets/brush-tips/tmp-text-tip.mask
test "$(stat -f%z app/src/assets/brush-tips/tmp-text-tip.mask)" = "262144"
```
Then TEMPORARILY append to the tips array of app/src/assets/brush-tips/manifest.json (Edit tool, valid JSON): {"id":"wc/default-tmp-text-tip","name":"TMP Text Tip","file":"tmp-text-tip.mask"}

Render helper + matrices:
```
render() {
  node packages/efx-watercolor/probe/medium-engine/run.mjs --gate "$1" --scenario bristle-tip --brush bristle-solid \
    --stroke-size 256 --size 1024 --texture "$2" --tip-sample "$3" --curve "$4"
}
matrix() {
  local p="$1"
  render "hyo-$p-t0s"     wc/default-tmp-text-tip 0    0
  render "hyo-$p-t0c"     wc/default-tmp-text-tip 0    100
  render "hyo-$p-t1000s"  wc/default-tmp-text-tip 1000 0
  render "hyo-$p-t2500s"  wc/default-tmp-text-tip 2500 0
  render "hyo-$p-t5000s"  wc/default-tmp-text-tip 5000 0
  render "hyo-$p-t5000c"  wc/default-tmp-text-tip 5000 100
  render "hyo-$p-w5000s"  wc/default-wootha-002    5000 0
  render "hyo-$p-w5000c"  wc/default-wootha-002    5000 100
}
matrix ref            # shipped law, BEFORE any edit
# per candidate: apply its arm, then matrix s1 / s2 / s3, then
#   git checkout -- packages/efx-watercolor/src/playground/shaders.ts
```
(curve 0 returns the exact straight line — probe.ts curvedLine bend <= 0, so always passing --curve is safe.)

Contact sheet per prefix (white-flattened so the paint reads on paper):
```
magick montage -label '%t' \
  /tmp/medium-engine/hyo-s1-t0s-transparent.png /tmp/medium-engine/hyo-s1-t0c-transparent.png \
  /tmp/medium-engine/hyo-s1-t1000s-transparent.png /tmp/medium-engine/hyo-s1-t2500s-transparent.png \
  /tmp/medium-engine/hyo-s1-t5000s-transparent.png /tmp/medium-engine/hyo-s1-t5000c-transparent.png \
  /tmp/medium-engine/hyo-s1-w5000s-transparent.png /tmp/medium-engine/hyo-s1-w5000c-transparent.png \
  -tile 4x2 -geometry +4+4 -background '#ffffff' -alpha remove /tmp/medium-engine/hyo-s1-contact.png
```
(If the label font is unavailable, montage without -label — the per-candidate mapping is spelled out at the checkpoint.)

Identity gates (task 1): for each candidate X in s1 s2 s3:
`cmp -s /tmp/medium-engine/hyo-ref-t0s-transparent.png /tmp/medium-engine/hyo-X-t0s-transparent.png` and the t0c pair; plus the differs sanity `! cmp -s /tmp/medium-engine/hyo-ref-t5000s-transparent.png /tmp/medium-engine/hyo-X-t5000s-transparent.png`.

Task 3 identity captures (same render helper):
- Before the shader edit: hyo-pre-t0s / hyo-pre-t0c (text tip, Sampling 0, straight + curve) and hyo-pre-study{1,2,3}-{0,5000} with --texture wc/default-bristle-solid / -02 / -03 (straight).
- After the shader edit: the same eight gates renamed hyo-post-*.
- Final-law evidence for the SUMMARY (not identity-gated): hyo-final-{t5000s,t5000c,w5000s,w5000c}.
</render_matrix>

<tasks>

<task type="auto">
  <name>Task 1: Render the shipped reference and the three Sampling candidates to contact sheets — temporary edits only</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask</files>
  <precondition>ImageMagick is on PATH as magick (true at HEAD: /opt/homebrew/bin/magick) and headless Chrome is available through the probe driver (probe.bundle.js present).</precondition>
  <action>
Extract the artist's text tip alpha to a 512² R8 mask and verify it is exactly 262144 bytes, then TEMPORARILY add the wc/default-tmp-text-tip manifest entry — both per <render_matrix>. Render the shipped-law reference matrix first (prefix ref). Then, for each candidate in S1, S2, S3: apply that candidate's exact sampler arm from <sampling_candidates> to the non-study branch of the surface tipMask in packages/efx-watercolor/src/playground/shaders.ts (shared base replacement + the candidate arm; touch nothing else), render its matrix (prefix s1 / s2 / s3), and restore the file with `git checkout -- packages/efx-motion-editor`-relative path packages/efx-watercolor/src/playground/shaders.ts before the next candidate. Build the four contact sheets (ref, s1, s2, s3) per <render_matrix>. Run the identity gates: every candidate's t0s and t0c transparent PNG must be byte-identical (cmp -s) to the reference's, and each candidate's t5000s must differ from the reference's. Run NO test suite while the temporary manifest entry exists. Finally revert: `git checkout -- app/src/assets/brush-tips/manifest.json`, delete app/src/assets/brush-tips/tmp-text-tip.mask, and confirm `git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts` is empty. Never stage or commit the temporary entry, mask or candidate shader edits. Record in your report the gate-name -> candidate mapping (one line per candidate) for the checkpoint.
  </action>
  <verify>
    <automated>test -f /tmp/medium-engine/hyo-ref-contact.png && test -f /tmp/medium-engine/hyo-s1-contact.png && test -f /tmp/medium-engine/hyo-s2-contact.png && test -f /tmp/medium-engine/hyo-s3-contact.png && cmp -s /tmp/medium-engine/hyo-ref-t0s-transparent.png /tmp/medium-engine/hyo-s1-t0s-transparent.png && cmp -s /tmp/medium-engine/hyo-ref-t0c-transparent.png /tmp/medium-engine/hyo-s1-t0c-transparent.png && cmp -s /tmp/medium-engine/hyo-ref-t0s-transparent.png /tmp/medium-engine/hyo-s2-t0s-transparent.png && cmp -s /tmp/medium-engine/hyo-ref-t0c-transparent.png /tmp/medium-engine/hyo-s2-t0c-transparent.png && cmp -s /tmp/medium-engine/hyo-ref-t0s-transparent.png /tmp/medium-engine/hyo-s3-t0s-transparent.png && cmp -s /tmp/medium-engine/hyo-ref-t0c-transparent.png /tmp/medium-engine/hyo-s3-t0c-transparent.png && ! cmp -s /tmp/medium-engine/hyo-ref-t5000s-transparent.png /tmp/medium-engine/hyo-s1-t5000s-transparent.png && test ! -e app/src/assets/brush-tips/tmp-text-tip.mask && test -z "$(git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts)"</automated>
    HEAD baseline: the shipped law renders; every candidate's Sampling-0 output equals the reference bytes; the three high-Sampling outputs differ; the tree is restored.
  </verify>
  <done>Four contact sheets exist at /tmp/medium-engine/hyo-{ref,s1,s2,s3}-contact.png; each candidate's Sampling-0 renders (straight + curve) are byte-identical to the shipped reference and its Sampling-5000 render is visibly different; each candidate's mapping is recorded; the temporary manifest entry and mask are gone and shaders.ts is clean.</done>
</task>

<task type="checkpoint:decision" gate="blocking-human">
  <name>Artist picks the Sampling law from the rendered candidates</name>
  <files>/tmp/medium-engine/hyo-ref-contact.png, /tmp/medium-engine/hyo-s1-contact.png, /tmp/medium-engine/hyo-s2-contact.png, /tmp/medium-engine/hyo-s3-contact.png</files>
  <decision>Which candidate Sampling law should replace the texture-Y frequency scaling?</decision>
  <context>
Show the artist the four contact sheets (top row: text tip Sampling 0 straight, 0 curved, 1000 straight, 2500 straight; bottom row: text tip 5000 straight, 5000 curved, Wootha 002 5000 straight, 5000 curved). The first sheet is the SHIPPED law — its high-Sampling cells show the vertical squash the artist is replacing; the others are the candidates (each Sampling-0 cell is byte-identical to the shipped one).

Absolute paths:
- shipped reference: /tmp/medium-engine/hyo-ref-contact.png
- candidate S1 (union-7): /tmp/medium-engine/hyo-s1-contact.png
- candidate S2 (mirror-7): /tmp/medium-engine/hyo-s2-contact.png
- candidate S3 (union-13): /tmp/medium-engine/hyo-s3-contact.png

One line per candidate:
- S1 union-7 — six shifted MAX taps + the base, phases spanning up to one full chip cycle at uTipSample 5000; stamp size constant, no stretch.
- S2 mirror-7 — the motion row's own symmetric ±dS, ±2dS/3, ±dS/3 lattice at the sampling dose (sD = sample × 0.0005 in u; 2.5 chip cycles at 5000).
- S3 union-13 — twelve shifted MAX taps + the base over the same one-cycle span; smoothest union, costliest (twelve extra texel taps per fragment).

The live law is NOT written before this pick. If none of the three reads right, reply "none" with the visual reason instead of picking — the quick returns for re-candidating.
  </context>
  <options>
    <option id="S1">
      <name>S1 — union-7 (phase union, one chip cycle)</name>
      <pros>Densifies into continuous paint while every tap keeps the chip's full size and shape; the tightest reading of "sampling without the vertical stretch"; moderate cost (six extra taps).</pros>
      <cons>Seven discrete phases over one cycle can leave slight stepping at the extreme top value.</cons>
    </option>
    <option id="S2">
      <name>S2 — mirror-7 (the motion row's own lattice)</name>
      <pros>Literally reuses the mechanism the artist pointed at (seven symmetric MAX taps); symmetric ghosting keeps the tip character legible at mid values.</pros>
      <cons>Reads as a smear of ghosted copies more than a repetition density; sparser phase coverage at the top (2.5 cycles over seven taps).</cons>
    </option>
    <option id="S3">
      <name>S3 — union-13 (dense phase union)</name>
      <pros>Smoothest continuity at high Sampling (twelve phases over one cycle); the safest top-end merge.</pros>
      <cons>Costliest candidate: twelve extra clamped texel taps per fragment in the surface gather.</cons>
    </option>
  </options>
  <verify>
    <automated>test -f /tmp/medium-engine/hyo-ref-contact.png && test -f /tmp/medium-engine/hyo-s1-contact.png && test -f /tmp/medium-engine/hyo-s2-contact.png && test -f /tmp/medium-engine/hyo-s3-contact.png</automated>
  </verify>
  <done>The artist's pick (S1, S2 or S3 — or "none" with a reason) is recorded with the four contact-sheet paths; the executor STOPS here and resumes task 3 only with the recorded pick.</done>
  <resume-signal>Select: S1, S2 or S3 — or reply none with the reason</resume-signal>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Implement the artist-picked candidate, rewrite the Sampling pins, prove the identities, rebuild dist</name>
  <files>packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, app/src/assets/brush-tips/manifest.json, app/src/assets/brush-tips/tmp-text-tip.mask</files>
  <precondition>The artist's pick from checkpoint C1 was recorded (S1, S2 or S3); the resume message carries it. If the pick is "none" or absent, halt and return CHECKPOINT REACHED — do not choose a law on the artist's behalf.</precondition>
  <reversibility rating="reversible">A two-line base edit plus a small MAX-tap arm inside one gather branch; Sampling 0 is gated back to the shipped bytes and the study branch is untouched, so a revert (or a later law) is a one-commit operation.</reversibility>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN). In BOTH packages/efx-watercolor/src/playground/solidMotif.test.ts (the non-study law test, ~171-214) and packages/efx-watercolor/src/playground/solidMarker.test.ts (the surface token loop, ~904-980):
    - Replace the frequency-gain token and the gain-multiplied u formula with 'float u = (alongPx / hw) * 0.5 + 0.5;'.
    - Replace the gain-multiplied dU token with 'float dU = uTipMotionBlur * 0.0025;'.
    - Add the picked candidate's three tokens from <sampling_candidates> (S1 / S2 / S3 listed there).
    - Add expectNotContains(surface, 'repeatGain') so the frequency scaling can never return.
    - Update the stale law comments above these pins to the new mechanism (along-arc shifted MAX taps, stamp size constant, 0 = the shipped one-chip cadence); keep every study-branch pin, every tipTap pin and every motion-tap token byte-identical.
    RED proof: solidMotif.test.ts and solidMarker.test.ts fail on the new tokens against the shipped shader.
  </behavior>
  <action>
Implement the ARTIST-PICKED candidate (one of S1 / S2 / S3 from checkpoint C1) verbatim from <sampling_candidates> into the NON-STUDY branch of the surface tipMask in packages/efx-watercolor/src/playground/shaders.ts: apply the shared base replacement (natural-size arc coordinate, dU = uTipMotionBlur * 0.0025 — the motion row's physical dose blur*0.005 half-widths at every Sampling value) and insert the picked arm after the seven-tap motion chain. Rewrite only the branch comments that describe the retired frequency scaling (the arc coordinate now runs at the chip's natural size; Sampling unions shifted full-size reads instead of stretching). Do NOT touch the study branch, tipTap, the upright mapping, the jitter block, the motion tap chain, the tail smoothstep, the uniform block or any other brush. Provenance of the pick, the pre/post captures, ordering constraints and the revert of the temporary manifest entry are defined in <render_matrix>: capture the hyo-pre-* identity gates BEFORE the shader edit (recreate the temporary mask + manifest entry first), then write the pins (RED), then the shader (GREEN), then the hyo-post-* gates and the hyo-final-* evidence gates, then revert the temporary manifest entry and mask before running any suite or build. Finally run the full package suite, `pnpm --dir packages/efx-watercolor run check` and `pnpm --dir packages/efx-watercolor run build` so the artist's Studio UAT (a fresh app build resolving the package dist) runs the new law. Never stage the temporary entry, mask or /tmp captures; never push; never start the app server.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && shasum -a 256 /tmp/medium-engine/hyo-pre-*.png | sed 's/hyo-pre-/hyo-X-/' | sort > /tmp/medium-engine/hyo-pre.sha && shasum -a 256 /tmp/medium-engine/hyo-post-*.png | sed 's/hyo-post-/hyo-X-/' | sort > /tmp/medium-engine/hyo-post.sha && diff /tmp/medium-engine/hyo-pre.sha /tmp/medium-engine/hyo-post.sha && test -z "$(grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep 'repeatGain')"</automated>
    HEAD baseline (measured): 4 lines carry the retired gain token in shaders.ts (3 code lines after comment filtering); the two pinned suites green before this task. The identity diff must be empty (8 pre/post PNG sets: text tip t0 straight + curve, study crops 1/2/3 at Sampling 0 and 5000).
  </verify>
  <done>The picked law is live in the non-study branch only; the two sampling suites pin the new formula, dose and arm with the retired gain token absent; the full package suite, check and build are green; the pre/post sha256 diff is empty for the text tip at Sampling 0 (straight + curve) and for the three study crops at Sampling 0 and 5000; the temporary mask/manifest entry are gone and uncommitted; the SUMMARY records the pick, the gates and the PENDING Studio UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tuning signal -> GPU uniforms | uTipSample / uTipMotionBlur cross from the panel/app into shader state (existing clamped path, unchanged) |
| repository -> harness | a TEMPORARY manifest entry + R8 mask let the harness read the artist's private tip; must never reach a commit |
| shader source -> rendered pixels | one branch edit changes what every Solid Bristle non-study stroke looks like |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261208-hyo-01 | Tampering | surface gather tipMask (new MAX-tap arm) | low | mitigate | All taps read clamped UVs from one sampler; the dose is clamp-bounded and step-gated; no new uniform, sampler or texture unit; the study branch and tipTap are untouched and pinned. |
| T-261208-hyo-02 | Repudiation | temporary wc/default-tmp-text-tip manifest entry + tmp-text-tip.mask | medium | mitigate | Task 1 and task 3 revert with `git checkout -- app/src/assets/brush-tips/manifest.json`, delete the mask, and gate `git status --porcelain` empty; the items are never staged. |
| T-261208-hyo-03 | Denial of service | extra texel taps in the surface gather | low | accept | The surface gather runs only for Solid Bristle strokes; S1/S3 add 6/12 taps and S2 adds 6; the artist's pick trades continuity against cost, and no other brush path changes. |
| T-261208-hyo-SC | Tampering | package installs | low | accept | No package is installed; the quick edits existing workspace-package source and renders through the committed harness. |
</threat_model>

<verification>
Run from the repository root.

1. `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts`
2. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — `vitest run` only, never watch)
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build` (local dist for the Studio UAT; dist is not committed)

Identity gates (byte-identical, sha256 diff empty): text tip at Sampling 0 straight + curve; wc/default-bristle-solid, -02, -03 at Sampling 0 and 5000 (straight). Sampling-5000 text tip and Wootha renders differ from the shipped reference by design (the new look).

Grep gate (comment-filtered — the retired gain token exists only in the surface branch at HEAD): `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep -c "repeatGain"` [HEAD=3 EXPECT==0].

Tree hygiene: `git status --porcelain -- app/src/assets/brush-tips packages/efx-watercolor/src/playground/shaders.ts` empty after each render task's revert; the temporary mask file absent.

Studio UAT (artist, user-side — record as PENDING rows in the SUMMARY, never claim as passed; the verifier must not mark the visual row done):
- Text tip + Wootha, vertical / horizontal / curved strokes: high Sampling densifies into continuous paint with NO vertical squash; the tip keeps its visible character at mid values.
- Sampling 0: the painted motif is unchanged from the shipped build.
- Motion blur still smears along the arc identically at every Sampling value.
</verification>

<success_criteria>
- The artist judged rendered contact sheets (shipped reference vs S1 / S2 / S3) at a blocking-human checkpoint and their pick is implemented verbatim in the non-study branch — no frequency gain remains.
- Sampling 0 renders of the artist's text tip (straight + curve) are byte-identical before/after; the three study crops are byte-identical at Sampling 0 and 5000; every other brush path is untouched.
- dU = uTipMotionBlur * 0.0025 at all Sampling values (the physical dose no longer scales with Sampling).
- solidMotif.test.ts and solidMarker.test.ts pin the new law (formula, dose, picked arm) and the absence of the retired gain token; the study and tipTap pins stay green; the full package suite, check and build pass.
- Candidate shader edits and the temporary manifest entry/mask are fully reverted and never committed; the SUMMARY records the pick, gates and the PENDING artist UAT rows (human_needed).
</success_criteria>

<output>
Create `.planning/quick/261208-hyo-in-milestone-quick-milestone-v2-2-0-soli/261208-hyo-SUMMARY.md` when done — record the artist's pick, the three contact-sheet paths, the identity-gate evidence (sha256 diff), the grep gate baseline, the rebuilt dist, and the Studio UAT rows as PENDING (artist-side).
</output>
