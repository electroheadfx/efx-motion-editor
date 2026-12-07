---
phase: 261207-pan
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
  - .planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md
autonomous: true
requirements: [261207-pan]
estimate:
  tokens: 16000
  raw_tokens: 32000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "On the bristle-solid response with a NON-study tip (uTipStudyRibbon = 0, e.g. Wootha 002), the surface gather samples the chip ALONG the stroke continuously: mask X stays the dab-frame across (chip profile spans the brush width, turning with the stroke direction), mask Y is the pixel's own cumulative travel arc repeating every SOLID_TIP_SAMPLE_PX = 40 document texels, sampled at 1 - fract(phase) (the upright row flip). No per-dab phase, no per-dab hash slice — a vertical stroke repeats the chip rows down the stroke with no blank gaps between copies."
    - "The phase is the study branch's construction uAlongPx - qs.y * hw over uTipStrokeAxis, never the dab offset: overlapping dabs land on the same phase, so there is no step or seam at dab boundaries, and a bigger brush spans more repeats automatically."
    - "The recorded uTipRotation still applies to the ACROSS read only (the shipped rotated dab frame, tq.x); it never enters the tiled phase, so it cannot skew the repeats."
    - "The 3 Solid Bristle study crops (uTipStudyRibbon = 1) take the approved stroke-anchored sampler byte-identically; BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL (every other brush) keep the shipped dab-stamp law byte-identically; no other uniform, law, brush or UI changes."
    - "All five surface programs compile in real WebGL2 (headless-Chrome harness) and a bundled wc/default-wootha-002 mask provably reaches the page (tipTextureId echo, tipMix 1, tipNote null)."
    - "The artist's Studio UAT (Wootha 002 on Solid Bristle: vertical and horizontal row continuity; the 3 study crops unchanged) is recorded PENDING in the SUMMARY — not marked done here (no done before UAT)."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
    - .planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "SOLID_TIP_SAMPLE_PX = 40 is imported into the Engine and bound unconditionally as uTipSamplePx in bindGather, immediately beside the existing uTipAlphaLo/uTipAlphaHi pair"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "the uTipSamplePx bind feeds the surface-only uniform declared in SOLID_GATHER_UNIFORMS; the non-study arm of STUDY_TIP_MASK divides the travel arc by it (max-guarded) for the tiled phase"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "gatherProgram selects the surface permutations ONLY for brush.id === 'bristle-solid', so the tiled arm reaches no other brush; the study gate uTipStudyRibbon keeps the 3 crops on the approved sampler"
---

<objective>
Tile the non-study tips on the Solid Bristle response along the stroke: replace the once-per-dab chip stamp with a continuous stroke-anchored sampler whose repeat phase is the pixel's own cumulative travel arc (every SOLID_TIP_SAMPLE_PX = 40 document texels), while the dab frame keeps the chip's profile ACROSS the brush width and the recorded tip rotation.

Purpose: the artist's defect on Wootha 002 over bristle-solid — the chip is stamped once per dab, so its rows repeat with BLANK GAPS between copies; the rows must be sampled along the stroke until they are continuous. The 3 Solid Bristle study crops keep their approved sampler untouched.

Source audit (all items COVERED):
- GOAL (quick 261207-pan description): along-stroke sampling for the non-Solid-Bristle tips on the bristle-solid response only, stop once-per-dab stamping — Task 1.
- CONTEXT: the exact law (dab frame ACROSS; ALONG = uAlongPx - along-offset via uTipStrokeAxis, fract'd, never per-dab; SOLID_TIP_SAMPLE_PX start 40 as a new bristles.ts constant bound beside the tip-alpha pair; upright row flip 1 - y; uTipRotation applied to the across read, tiled axis never skewed) — Task 1.
- GUARDRAILS: only the uTipStudyRibbon = 0 branch of the surface tipMask + one constant + one uniform bind + source pins; no other brush/law/UI — Tasks 1-2 (SUMMARY guardrail statement).
- UAT: Wootha 002 vertical/horizontal continuity and the 3 study crops unchanged, Studio fully restarted, memory feedback_tip_law_solid_bristle.md updated after UAT — Task 2 (pending rows + follow-up).
- Not planned (out of scope by the task): any change to the study branch, BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL, display programs, dab/concentration/surface laws, UI.

Output: the constant + surface uniform + Engine bind, the rewritten non-study tipMask arm, the three updated pin files, and 261207-pan-SUMMARY.md with measured evidence and pending UAT.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/solidMotif.test.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/engineTipIdentity.test.ts
@packages/efx-watercolor/probe/medium-engine/run.mjs

Load Skill("efx-studio-paint") before touching the surface gather or its tip law, and
Skill("spike-findings-efx-motion-editor") for the headless-Chrome harness pattern.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Tile the non-study tip along the travel arc — constant → uniform → bind → surface gather, pinned and compiled</name>
  <files>packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/engineTipIdentity.test.ts, packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts</files>
  <behavior>
    Write and update the pins FIRST and watch them fail (RED), then implement (GREEN).
    - RED: solidMotif.test.ts expects the tiled non-study arm and rejects the per-dab dab-stamp; solidMarker.test.ts expects the new uniform declaration and the new bind; engineTipIdentity.test.ts expects exactly ONE uTipSamplePx bind. With the shipped source the new expectations fail (the old dab-stamp arm is still present).
    - GREEN: after the constant, the uniform declaration, the bind and the branch rewrite land, the three files pass in full; every pre-existing pin in them (study branch, neutral/non-surface arms, the study-crop selector bind) stays green unmodified except where this plan says to update it.
  </behavior>
  <action>
    Scope discipline: touch ONLY the uTipStudyRibbon = 0 arm of the surface tipMask (STUDY_TIP_MASK in shaders.ts), ONE new constant in bristles.ts, ONE uniform declaration in the surface-only uniform fragment, ONE Engine import + ONE Engine bind, and the three named pin files. Do not touch the study arm, BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL, the shared tipMask template in the gather source at line ~1422, the display programs, any dab/concentration/surface law, or any UI.

    Step A — RED pins:
    (1) solidMotif.test.ts: update law 4 in the file-header comment to describe the tiled non-study law (dab-frame across + travel-arc along, every SOLID_TIP_SAMPLE_PX, never per-dab). Replace the it 'gives every other tip the shipped dab-space footprint law' with an it that slices BRISTLE_GATHER_SURFACE from 'float tipMask(vec2 uv){' through the tiled return anchor 'return smoothstep(th, th + 0.5, t2);' and asserts the tiled arm: the shipped dab-frame lines verbatim ('vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;', 'q.y /= max(uTipAspect, 1e-3);', 'float a = uTipRotation;', 'vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));'), the arc construction ('vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;', 'float hw = max(uHalfWidthPx, 1.0);', 'float arcPx = uAlongPx - qs.y * hw;'), the exact sample line 'vec2 suv = vec2(clamp(tq.x * 0.5 + 0.5, 0.0, 1.0), 1.0 - fract(arcPx / max(uTipSamplePx, 1.0)));', 'float t2 = textureLod(uTip, suv, 0.0).r;', 'float th = uRough * 0.45;', 'return smoothstep(th, th + 0.5, t2);' and the surface declaration 'uniform float uTipSamplePx;'. Negatives on the tipMask slice: no uDisplaceSeed, no uJitter, and none of the per-dab dab-stamp statements (the e0/e1 uPoint hash, the shipped clamped tq-scale suv, the plain texture(uTip) read). Describe the removed statements in prose in the test comment; the needles live in the test file and the gate reads the gather source.
    (2) solidMarker.test.ts section 9: update the surface token list (currently the study tokens plus 'vec2 q = ...', 'float th = uRough * 0.45;', 'return smoothstep(th, th + 0.5, t2);') to ADD 'float arcPx = uAlongPx - qs.y * hw;', the exact suv line above, 'float t2 = textureLod(uTip, suv, 0.0).r;' and 'uniform float uTipSamplePx;'; keep the existing study tokens and the q/th/return tokens; update the explanatory comment block above the list to the tiled non-study law.
    (3) solidMarker.test.ts section 10 ('binds the study stamp threshold...'), extend the bind assertions with the exact bind line 'gl.uniform1f(p.u.uTipSamplePx!, SOLID_TIP_SAMPLE_PX);' and the Engine import entry '  SOLID_TIP_SAMPLE_PX,'.
    (4) engineTipIdentity.test.ts: extend the study-sampler scoping test (or add a sibling it) with ENGINE_SOURCE.split('uTipSamplePx').length - 1 === 1 (the ONE gather binding, from the compile-time constant, never the tuning bag) and the exact bind line. ENGINE_SOURCE is the RAW Engine.ts text, so the Engine comment near the bind must NOT repeat the token (the uTipStudyRibbon precedent).

    Step B — GREEN implementation:
    (1) bristles.ts: beside SOLID_TIP_ALPHA_LO/SOLID_TIP_ALPHA_HI add 'export const SOLID_TIP_SAMPLE_PX = 40;' with a doc comment: the non-study surface tip's along repeat in DOCUMENT texels — the chip's full height repeats every N texels of the pixel's cumulative travel arc; a fixed law constant (no tuning row, no UI).
    (2) shaders.ts: in SOLID_GATHER_UNIFORMS (the surface-only fragment that already declares uTipAlphaLo/uTipAlphaHi/uTipStudyRibbon) add 'uniform float uTipSamplePx;' beside the alpha pair with a short comment (the tiled along repeat, document texels). Rewrite ONLY the non-uTipStudyRibbon arm of STUDY_TIP_MASK (everything after the study branch's closing brace up to the function's final brace) to the following law, in this order: keep the shipped dab-frame statements verbatim (q from uAxis, the uTipAspect divide, a = uTipRotation, tq); compute qs in the stroke frame exactly as the study arm does; hw = max(uHalfWidthPx, 1.0); arcPx = uAlongPx - qs.y * hw; then the exact sample line 'vec2 suv = vec2(clamp(tq.x * 0.5 + 0.5, 0.0, 1.0), 1.0 - fract(arcPx / max(uTipSamplePx, 1.0)));', 'float t2 = textureLod(uTip, suv, 0.0).r;', keep 'float th = uRough * 0.45;' and 'return smoothstep(th, th + 0.5, t2);'. The tiled phase must never read the dab offset, the per-dab hash or uJitter; the rotation must never touch the phase; textureLod at LOD 0 is mandatory (an implicit-derivative mip pick at the fract wrap would print a seam line at every repeat). Comment rationale: mask X = dab-frame across (profile spans the brush width, the follow rotation turns it with the stroke; the recorded rotation keeps working through tq.x, which is exactly the rotated-axis across), mask Y = upright-flipped travel phase (image top at t = 1, same convention as the study arm). Update the stale prose above STUDY_TIP_MASK that still says every other tip takes the shipped dab-space law.
    (3) Engine.ts: add SOLID_TIP_SAMPLE_PX to the './bristles' import list in alphabetical position (between SOLID_EMBOSS_REFERENCE and SOLID_TOOTH_HI); bind 'gl.uniform1f(p.u.uTipSamplePx!, SOLID_TIP_SAMPLE_PX);' immediately after the uTipAlphaHi bind in bindGather, with a comment that describes it WITHOUT repeating the uniform token (the count pin).
    (4) Run Step A's three vitest files until green.

    Step C — compile proof (real WebGL2, headless Chrome): run the medium-engine harness on the bristle-solid brush with the real bundled Wootha 002 mask bytes and assert the report echo. This compiles all five surface permutations lazily at the first dab (gatherProgram builds the bristleDeposit/Cover/Relief/CoverLayer/Marker surface programs together) and paints the exact uTipStudyRibbon = 0 arm through a non-study mask.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/engineTipIdentity.test.ts && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002 && node -e "const r=JSON.parse(require('node:fs').readFileSync('/tmp/medium-engine/pan-tip-tile.json','utf8')); if(r.tipTextureId!=='wc/default-wootha-002'||r.tipMix!==1||r.tipNote!==null) throw new Error('wootha mask did not reach the bristle-solid page: '+JSON.stringify({tipTextureId:r.tipTextureId,tipMix:r.tipMix,tipNote:r.tipNote})); console.log('surface programs compiled; tiled non-study arm painted')"</automated>
  </verify>
  <done>The three pin files are green in full; the study arm, BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL are byte-identical to HEAD (their pins untouched); the surface gather declares uTipSamplePx and its non-study arm tiles the chip every 40 document texels of the pixel's travel arc with the upright row flip and an LOD-0 read; the recorded rotation reaches only the across read; the headless harness run compiles every surface program and echoes the real Wootha 002 mask (tipTextureId wc/default-wootha-002, tipMix 1, tipNote null).</done>
  <reversibility rating="reversible">One constant, one uniform, one bind and one shader-branch arm; a revert restores the previous dab-stamp arm exactly — no document format, record or persistence change.</reversibility>
</task>

<task type="auto">
  <name>Task 2: Full engine gates, fresh dist for the Studio, and the measured SUMMARY with pending UAT</name>
  <files>.planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md</files>
  <action>
    Evidence and reporting only — do not change any law, pin or threshold; never run the dev server (the user runs it); vitest run only (never watch); no push.
    Step 1 — full gates: run the package typecheck and the FULL engine suite (pnpm --dir packages/efx-watercolor run check, then pnpm --dir packages/efx-watercolor exec vitest run) and record the pass/fail counts against the HEAD baseline (package suite green at HEAD).
    Step 2 — Studio dist: run pnpm --dir packages/efx-watercolor run build so the app resolves the new shader text from dist (local, uncommitted); the artist must fully restart the Studio because the surface programs compile at startup.
    Step 3 — write 261207-pan-SUMMARY.md with: the law as implemented (dab-frame across, SOLID_TIP_SAMPLE_PX 40 travel-arc phase, upright 1 - y, LOD 0, rotation on the across read only); the exact files changed; the test evidence (three pin files, full suite counts, typecheck, build, the harness gate name and the route report echo tipTextureId/tipMix/tipNote plus the capture PNG path); the guardrail statement (study branch untouched, non-surface gathers byte-identical, no other brush/law/UI change); and these Studio UAT rows marked PENDING for the artist — restart the Studio fully first, then Wootha 002 on the Solid Bristle brush: (a) vertical stroke — the white row repeats continuously down the stroke with no blank gaps between repetitions; (b) horizontal stroke — same, turning with the stroke direction; (c) the 3 Solid Bristle crops paint exactly as before (unchanged sampler). Add the post-UAT follow-up line: after the artist signs, update the memory feedback_tip_law_solid_bristle.md — the quick is NOT done before UAT.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run build && test -s .planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md</automated>
  </verify>
  <done>Package typecheck, the full engine suite and the dist build all exit 0; the SUMMARY exists with the measured evidence, the guardrail statement, the harness capture echo, and the three Studio UAT rows explicitly pending plus the post-UAT memory follow-up; nothing pushed, no dev server run.</done>
  <reversibility rating="reversible">Reporting only; no law, pin, threshold or baseline change.</reversibility>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| app brush state -> gather uniforms | The active texture id and recorded tip rotation reach the surface gather through uniforms; the new uniform itself is a compile-time constant, not user input. |
| shader source -> WebGL2 driver | The rewritten branch must compile and link on the real GPU (verified headlessly). |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-pan-01 | Denial of service | surface tipMask tiled arm (division by uTipSamplePx) | low | mitigate | The phase divides by max(uTipSamplePx, 1.0); the value is bound from the module constant SOLID_TIP_SAMPLE_PX = 40, never from user or document state, so the guard is defensive only. |
| T-261207-pan-02 | Tampering | surface gather selection | low | mitigate | The surface permutations are selected brush-strictly (brush.id === 'bristle-solid') and the study crops stay behind the uTipStudyRibbon gate; the three pin files lock the branch text and the one-bind count, so no other brush can reach the tiled arm. |
| T-261207-pan-SC | Tampering | npm/pip/cargo installs | low | accept | No package-manager installs occur in this quick; package.json files are untouched and dist is rebuilt from the same workspace sources. |
</threat_model>

<verification>
1. `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts src/playground/engineTipIdentity.test.ts` — green (updated tiled-law pins + the one uTipSamplePx bind).
2. `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate pan-tip-tile --scenario bristle-tip --brush bristle-solid --size 1024 --texture wc/default-wootha-002` plus the report echo assertion — all five surface programs compile in real WebGL2 and the real Wootha 002 mask reaches the page (tipTextureId, tipMix 1, tipNote null).
3. `pnpm --dir packages/efx-watercolor run check` and the full engine suite — exit 0.
4. `pnpm --dir packages/efx-watercolor run build` — fresh dist for the Studio; the artist restarts the Studio fully before UAT.
5. SUMMARY written with the measured evidence, the guardrail statement and the pending UAT rows.
</verification>

<success_criteria>
- On bristle-solid with a non-study tip, the chip tiles along the stroke every SOLID_TIP_SAMPLE_PX = 40 document texels of the pixel's own travel arc, upright (1 - y), LOD 0, dab-frame across, rotation on the across read only — no per-dab phase or hash.
- No step or seam at dab boundaries (the phase is dab-invariant), and a bigger brush spans more repeats automatically.
- The 3 Solid Bristle study crops and every non-surface gather are byte-identical to HEAD; no other brush, law or UI changed.
- The surface programs compile in real WebGL2 and the harness proves the Wootha 002 bytes reached the page.
- The Studio UAT rows (vertical/horizontal continuity, study crops unchanged) are pending for the artist, and the post-UAT memory update is recorded as the follow-up.
</success_criteria>

<output>
Create `.planning/quick/261207-pan-in-milestone-quick-milestone-v2-2-0-soli/261207-pan-SUMMARY.md` when done
</output>
