---
phase: 261209-qxd
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .planning/quick/261209-qxd-dynamic-sampling-with-real-pen-pressure-/261209-qxd-SUMMARY.md
autonomous: true
requirements: [261209-qxd]
estimate:
  tokens: 30000
  raw_tokens: 60000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "The Render tab's Sampling row gains a per-dab pen-pressure law: samplingEff = clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX), where base = SolidTuning.tipSample (the Sampling row), pressureSize = SolidTuning.pressureSize (the Pressure size row, 0..500 used directly in sampling units), and t = the SAME real per-dab pen pressure the dynamic-size law reads (stroke.sizePr, 0..1; mouse/trackpad t = 0)."
    - "Pressure 0 returns exactly base (byte-identical uniform): a mouse/trackpad paints exactly the Sampling-row value at any row setting, and Pressure size 0 is byte-identical at every pressure — the shipped sampling everywhere."
    - "At full pen pressure the added sampling equals the Pressure size value (base 1000 + pressureSize 500 -> 1500; base 0 + default 200 -> 200; base 1000 + default 200 -> 1200); the t² rise keeps light pressure near base and climbs on strong pressure."
    - "The law is gated to 'bristle-solid' exactly like solidPressureRadius: the six other surface responses (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft) and every other response id keep EXACTLY base sampling under pen pressure."
    - "ONE pure law lives in bristles.ts beside solidPressureRadius, exported and unit-tested; Engine.bindGather's uTipSample bind is its only runtime consumer, fed from this.stroke?.sizePr ?? 0. The shader (its uTipSample clamp and the S1 union law), the dynamic size law, the footprint, the q4m tip-heading law, edge/opacity, fibers, emboss, the Tip blur and Motion blur rows, and the hover cursor ring are untouched."
    - "Deterministic and parity-safe: the per-dab value derives only from the recorded stroke.sizePr (itself derived only from the recorded raw sample p at the two existing processInput sites) — the same stroke script produces the same value, and the bake replay recomputes it identically through the same code path."
    - "Studio live UAT (human, PENDING in the SUMMARY): Solid Bristle with Sampling 1000 / Pressure size 200 — light pen pressure near base density, strong pressure visibly denser along the chip; Pressure size 0 identical to today at any pressure; mouse identical to today; live stroke = re-render/bake; the six other surface responses unchanged."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "bindGather binds uTipSample to solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0) — the ONE consumer of the ONE law"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "processInput sets s.sizePr = q.p >= 0 ? clamp(q.p, 0, 1) : 0 at the two existing sites (the dynamic-size law's own source); bindGather reads this.stroke?.sizePr ?? 0 at the same per-dab cadence, so the sampling value rides the identical real-pen-pressure source"
    - from: packages/efx-watercolor/src/bake/aquarelleBake.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the bake adapter replays the recorded script samples through the same processInput/bindGather path; sizePr is recomputed from the recorded p, so the re-render binds the same per-dab uTipSample — no new state, no new record field"
---

<objective>
Add the per-dab real-pen-pressure Sampling law to Solid Bristle (Medium) in Studio: the Render tab's Sampling row becomes a base that the Pressure size row grows per dab with the real pen pressure, `samplingEff = clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX)`.

Purpose: today Sampling is a flat constant on every dab; the artist wants strong pen pressure to visibly densify the chip repetition while light pressure stays near the base — reusing the SAME real per-dab pen pressure (stroke.sizePr) the approved dynamic-size law already reads, and the SAME Pressure size row (0..500) as its amplitude. The existing shader clamp and the S1 union sampling law stay untouched; only the number fed to `uTipSample` changes, per dab.

Output: one exported pure law in `bristles.ts` (`solidTipSampleEffective`), wired into the `uTipSample` bind in `Engine.bindGather`, unit-tested beside the existing `solidPressureRadius` tests, with the affected source pins updated and the focused paint skill aligned.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/solidTuning.test.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@packages/efx-watercolor/src/playground/shaders.ts

Load `Skill("efx-studio-paint")` then `Skill("efx-paint-solid-bristle")` before editing (the router's one dab law, the SolidTuning bag, the S1 union sampling law and the pressure-size precedent are its laws), and `Skill("efx-paint-parity-cache")` for the bake/determinism contract (live = committed; the replay is the arbiter; never replay strokes to "fix" a render).

Project rules: NEVER run the dev server; NEVER run vitest in watch mode (`vitest run` only); pnpm, not npm. The app resolves `@efxlab/efx-watercolor` from `packages/efx-watercolor/dist`, so run `pnpm --dir packages/efx-watercolor run build` after source edits before the app typecheck.

Current state at HEAD (verified 2026-12-09):
- `bristles.ts`: `solidPressureRadius` at :535 (gated to `'bristle-solid'`, returns 0 for every other id); `SOLID_TIP_SAMPLE_MAX = 10000` (:435, the tipSample band ceiling); `SOLID_PRESSURE_SIZE_MAX = 500` (:456); module-private `clamp`/`clamp01` (:721-722); `DEFAULT_SOLID_TUNING` carries `tipSample: 0`, `pressureSize: 200` (:472/:474).
- `Engine.ts`: `Stroke.sizePr` declared at :437 and set at exactly two sites (:3626, :3662 — `s.sizePr = q.p >= 0 ? clamp(q.p, 0, 1) : 0`, the dynamic-size law's real-pressure gate, pinned by tests); read by `brushRadius` at :3585. `bindGather` binds `uTipSample` from `this.solidTuning.tipSample` at :4914 (beside `uTipBlur` :4913 / `uTipMotionBlur` :4915; statement ends at the line's `;`).
- `shaders.ts`: the surface gather declares `uniform float uTipSample;` (:1222) and clamps it in the shader (`float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;` :1345) — both stay untouched.
- Tests: `solidTuning.test.ts` holds the sibling `solidPressureRadius` suite plus a comment-stripped `ENGINE` source const (:169) and the `BRISTLES` namespace cast (:67); `solidMarker.test.ts` pins the exact uTipSample bind statement (RAW_ENGINE via `stripComments`, :71, pin at :1099).
- `probe/medium-engine/tipLaw.mjs` runs its cells on `bristle-round` (the bristle-solid gate leaves them byte-identical); the committed probe baselines under `probe/medium-engine/baselines/` contain no bristle-solid capture.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The per-dab pen-pressure Sampling law end-to-end — pure law, unit pins, and the uTipSample bind</name>
  <files>packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts</files>
  <reversibility rating="reversible">Pure math function plus a one-statement uniform-bind change; no shader, no record, no persisted format — git reverts trivially.</reversibility>
  <precondition>The working tree is at the HEAD state described in context: `solidTuning.test.ts` carries the `solidPressureRadius` suite and the comment-stripped ENGINE const, and `Engine.bindGather` binds uTipSample directly from the tuning bag; if either anchor has moved, re-locate it before editing (the law is inserted beside `solidPressureRadius`, the bind is replaced in place).</precondition>
  <behavior>
    Write the pins FIRST and watch them fail (RED — the law does not exist, so the namespace-cast symbol is undefined and the static pins miss), then implement (GREEN).

    In solidTuning.test.ts (new describe after the Pressure size suite, reusing the existing `BRISTLES` namespace cast and comment-stripped `ENGINE` const; add `solidTipSampleEffective?: (brushId: string, base: number, pressureSize: number, pressure: number) => number` to the cast):
    - EXPORT: `typeof BRISTLES.solidTipSampleEffective` is 'function'.
    - EXACT BASE (byte-identity): base 1000, pressureSize 200 — at pressure 0 the result is EXACTLY 1000 (toBe, never closeTo); at pressureSize 0 the result is EXACTLY 1000 at pressures 0, 0.4 and 1.
    - FORMULA: base 1000 + pressureSize 500 at pressure 1 -> 1500; base 1000 + default 200 at pressure 1 -> 1200; the t² rise: pressure 0.5 adds 25 % of the row (1000 + 500·0.25 = 1125), pressure 0.25 adds 6.25 %, so light pressure stays near base and strong pressure climbs.
    - SHIPPED ROWS: base 0 (the Sampling default) + pressureSize 200 at pressure 1 -> 200.
    - GATE: every other id — 'round', 'bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'pen' — returns EXACTLY the base (1000) even at pressure 1 with pressureSize 500.
    - CLAMP: base 9900 + 500 at pressure 1 -> 10000 (SOLID_TIP_SAMPLE_MAX); base 10000 stays 10000; a negative base reads 0; pressureSize 600 reads as 500 (SOLID_PRESSURE_SIZE_MAX) and -5 reads 0.
    - GUARDS: a non-finite base reads 0; a non-finite pressureSize or pressure reads as the base (mouse semantics); non-finite inputs never yield NaN.
    - DETERMINISM: two identical calls return exactly equal values.
    - ENGINE PINS (comment-stripped source): `ENGINE` contains `solidTipSampleEffective(` (the bind call); contains `this.stroke?.sizePr ?? 0` at the sampling bind; `ENGINE` has exactly ONE `p.u.uTipSample!` occurrence (no second bind added); the old direct-bag bind statement is gone. Untouched guards: `solidPressureRadius(` still appears twice in Engine (import + brushRadius call), `s.sizePr = q.p >= 0` still appears twice, and the shader's sDose clamp line is still exactly present in shaders.ts.

    In solidMarker.test.ts (the pin at :1099, inside the bindGather slice "binds the study stamp threshold from the engine tuning bag"): the uTipSample assertion changes from the old direct-bag statement to the law — keep the uTipBlur and uTipMotionBlur pins byte-identical, replace only the uTipSample line with pins that the bind slice contains `solidTipSampleEffective(` and `this.stroke?.sizePr ?? 0`, and update that test's comment to name the per-dab pen-pressure law (quick 261209-qxd).
  </behavior>
  <action>
    In packages/efx-watercolor/src/playground/bristles.ts, insert ONE exported pure function immediately AFTER `solidPressureRadius` (which ends at :550), with a JSDoc block naming the formula, the Solid-Bristle gate, the exact-base identities (pressure 0 / mouse / Pressure size 0), the clamp ceilings and the determinism source (the recorded stroke sample pressure only):

    `export function solidTipSampleEffective(brushId: string, base: number, pressureSize: number, pressure: number): number`

    Body contract: `b` = the finite-guarded base clamped to 0..SOLID_TIP_SAMPLE_MAX (non-finite -> 0); if `brushId !== 'bristle-solid'` return `b`; `growth` = the finite-guarded pressureSize clamped to 0..SOLID_PRESSURE_SIZE_MAX (non-finite -> 0); `p` = clamp01 of the finite-guarded pressure (non-finite -> 0); if `growth === 0` or `p === 0` return `b` (the early exits preserve byte-identity: base is returned unchanged, no arithmetic); otherwise return `Math.min(b + growth * p * p, SOLID_TIP_SAMPLE_MAX)`. Use the module-private `clamp`/`clamp01` and the existing exported constants — no retyped literals, no rounding (the uniform is a float and the shader already clamps). Do NOT add it to index.ts: no app consumer exists; the engine and the unit tests import from './bristles' directly. Do not modify `solidPressureRadius`, the SolidTuning fields (optionally one JSDoc line on `tipSample` naming the per-dab composition), the band table or the defaults.

    In packages/efx-watercolor/src/playground/Engine.ts: add `solidTipSampleEffective` to the existing `./bristles` import list (beside `solidPressureRadius`, :50). In `bindGather`, replace the uTipSample statement at :4914 with the composed bind: `gl.uniform1f(p.u.uTipSample!, solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0));` — `this.brush.id` is the existing gate source (brushRadius reads b.id), and `this.stroke?.sizePr ?? 0` is the SAME real per-dab pen-pressure read the dynamic-size law uses (:3585); at no stroke (display picks) it reads the mouse value, base sampling. Update the adjacent comment (the sampler-rows block, :4906-4912) to name the per-dab law: samplingEff = clamp(base + pressureSize · sizePr², 0, SOLID_TIP_SAMPLE_MAX), bristle-solid only, exactly base at pressure 0 / mouse / every other response, and state that the shader's own clamp and the S1 union law are unchanged.

    Do NOT touch: the two `s.sizePr` set sites (:3626/:3662), `brushRadius`/`solidPressureRadius`, the shaders (`uTipSample` declaration and its sDose clamp), the Tip blur and Motion blur binds, the tip-heading law, the edge/opacity/fibers/emboss paths, the six other surface responses' routing, any record field or capture path, and the cursor ring (it draws the footprint, not the taps). Keep new comments free of tokens pinned by the comment-stripped grep gates (do not restate the removed bind statement anywhere in code).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts src/playground/surfaceLaw.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build</automated>
    Count gates (comment lines filtered; run against the tree, cwd at the checkout root):
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "export function solidTipSampleEffective"` [HEAD=0 EXPECT==1]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidTipSampleEffective"` [HEAD=0 EXPECT>=2] (import + the bind call)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);"` [HEAD=1 EXPECT==0] (the old direct-bag bind is replaced, not duplicated)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "p.u.uTipSample!"` [HEAD=1 EXPECT==1 GUARD MUTATION: adding a second uTipSample bind] (exactly one bind)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "this.stroke?.sizePr ?? 0"` [HEAD=1 EXPECT==2] (dynamic size at HEAD + the sampling bind)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidPressureRadius"` [HEAD=2 EXPECT==2 GUARD MUTATION: folding the sampling term into brushRadius]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "s.sizePr = q.p >= 0"` [HEAD=2 EXPECT==2 GUARD MUTATION: rewiring the real-pressure gate]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep -c "float sDose = clamp(uTipSample, 0.0, 5000.0) \* 0.0002;"` [HEAD=1 EXPECT==1 GUARD MUTATION: editing the shader clamp or the S1 union law] (the shader clamp stays)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/solidMarker.test.ts | grep -c "gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);"` [HEAD=1 EXPECT==0]
    HEAD baseline (measured 2026-12-09): the four focused suites are green at HEAD; package check and build green; Engine comment-stripped counts solidPressureRadius 2 / s.sizePr-gate 2 / uTipSample bind 1.
  </verify>
  <done>The ONE law exists, exported from bristles.ts, gated to 'bristle-solid', clamped to SOLID_TIP_SAMPLE_MAX, with exact-base identities at pressure 0 / mouse / pressureSize 0 and the t² rise pinned; every other response id returns exactly base; the uTipSample bind composes the law from the tuning bag and the stroke's real per-dab sizePr; the old direct-bag bind is gone from Engine and its marker pin is updated to the law; the four focused suites, package check and package build are green; the shader, the dynamic-size law, the sizePr set sites, the sampler-row neighbors and the ring are untouched.</done>
</task>

<task type="auto">
  <name>Task 2: Align the paint skill, run the full gate sweep, and write the quick SUMMARY</name>
  <files>.claude/skills/efx-paint-solid-bristle/SKILL.md, .planning/quick/261209-qxd-dynamic-sampling-with-real-pen-pressure-/261209-qxd-SUMMARY.md</files>
  <action>
    Update .claude/skills/efx-paint-solid-bristle/SKILL.md, minimal and keyword-rich (no incident narrative):
    - In the tip-sampler paragraph (the "three live Render-tab rows" sentence), append the per-dab pen-pressure sampling law: samplingEff = clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX), where base is the Sampling row and pressureSize is the Pressure size row (0..500, used directly in sampling units) and t is the SAME real per-dab pen pressure the dynamic-size law reads (stroke.sizePr; mouse/trackpad t = 0); bristle-solid only (the six other surface responses keep base sampling); pressure 0 / Pressure size 0 / mouse -> exactly base (byte-identical); the t² rise keeps light pressure near base; the shader clamp and the S1 union law are untouched; the per-dab value derives only from the recorded sample pressure (live = bake).
    - In the Pressure size paragraph (the 261209-ndg decision text), add one sentence: the row also scales Sampling per dab through the same real pressure (0 disables both additions; a mouse adds nothing), so the one row is the artist's pressure amplitude for size AND density.
    - In the seams table, extend the `bristles.ts` row's law list with `solidTipSampleEffective` beside `solidPressureRadius`.
    Leave the two approved laws' wording (dynamic size, stable heading) intact; change nothing else.

    Run the full gate sweep from the checkout root and record results in the SUMMARY:
    1. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — vitest run only, never watch; includes the probe harness source pins)
    2. `pnpm --dir packages/efx-watercolor run check`
    3. `pnpm --dir packages/efx-watercolor run build`
    4. `pnpm --dir app run typecheck` (the app resolves the package from dist; no app source changed, so the app suite is not required for this quick — record that rationale)

    Write `.planning/quick/261209-qxd-dynamic-sampling-with-real-pen-pressure-/261209-qxd-SUMMARY.md` with: the must-haves status, the changed files, the gate results (including the task-1 grep-gate table with before/after values), the determinism note (the uniform value derives only from the recorded sample pressure through the existing sizePr sites; no new state), and the Studio UAT rows marked PENDING (human_needed, user-side, never claimed as passed):
    - Solid Bristle, Sampling 1000, Pressure size 200: light pen pressure paints near the base chip density, strong pressure visibly denser along the chip.
    - Pressure size 0: identical to today at any pen pressure and any Sampling value.
    - Mouse / trackpad: identical to today (base sampling) at any rows.
    - A live stroke equals its re-render/bake (force a re-render and compare).
    - The six other surface responses keep today's sampling under pen pressure.
    - The hover cursor ring is unchanged.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && pnpm --dir app run typecheck</automated>
    Count gates (skill doc): `grep -c "pen-pressure sampling" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -c "solidTipSampleEffective" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=1].
    HEAD baseline (measured 2026-12-09): the full engine suite is green; package check/build green; app typecheck green.
  </verify>
  <done>The skill states the per-dab pen-pressure sampling law (formula, gate, exact-base identities, determinism) and lists the law in its seams row; the full engine suite, package check, package build and app typecheck are green; the SUMMARY records the gate evidence and the PENDING Studio UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer/stylus pressure stream -> Stroke.sizePr -> uTipSample uniform | Untrusted device input crosses into a per-dab shader uniform that shapes the surface-response stamp density |
| tuning bag (app signal -> engine setter) -> per-dab composition | Session-tuned row values cross into the per-dab law; a bad value must never poison the uniform |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261209-qxd-01 | Tampering | solidTipSampleEffective <- sample pressure / tuning rows | low | mitigate | Non-finite guards on base, pressureSize and pressure (NaN/Infinity read as 0/base); base clamped to 0..SOLID_TIP_SAMPLE_MAX and growth to 0..SOLID_PRESSURE_SIZE_MAX inside the law; the existing setters already band-clamp; the unchanged shader re-clamps to 0..5000, so no out-of-band value can reach the sampler. |
| T-261209-qxd-02 | Denial of service | per-dab cost in bindGather | low | accept | The law is O(1) scalar arithmetic (a few Number.isFinite/min/max ops), no allocations, no loops — the per-dab bind cadence is unchanged. |
| T-261209-qxd-SC | Tampering | package installs | low | accept | No dependency is added, removed or updated; only workspace source, one test file, and one skill document are edited. |
</threat_model>

<verification>
Run from the repository root (vitest run only, never watch; never start the dev server):

1. Focused (task 1): `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts src/playground/surfaceLaw.test.ts`
2. Full engine suite (task 2): `pnpm --dir packages/efx-watercolor exec vitest run`
3. `pnpm --dir packages/efx-watercolor run check`
4. `pnpm --dir packages/efx-watercolor run build`
5. `pnpm --dir app run typecheck`

Grep gates (HEAD baselines measured 2026-12-09; comment-filtered):
- bristles.ts `export function solidTipSampleEffective` 0 -> 1
- Engine.ts `solidTipSampleEffective` 0 -> >= 2 (import + bind)
- Engine.ts old direct-bag uTipSample bind 1 -> 0
- Engine.ts `p.u.uTipSample!` 1 -> 1 (exactly one bind)
- Engine.ts `this.stroke?.sizePr ?? 0` 1 -> 2 (dynamic size + sampling bind)
- Engine.ts `solidPressureRadius` 2 -> 2 (mutation guard — dynamic-size law untouched)
- Engine.ts `s.sizePr = q.p >= 0` 2 -> 2 (mutation guard — real-pressure gate untouched)
- shaders.ts sDose clamp line 1 -> 1 (shader untouched)
- solidMarker.test.ts old direct-bag uTipSample bind 1 -> 0
- SKILL.md "pen-pressure sampling" 0 -> >= 1; "solidTipSampleEffective" 0 -> >= 1

No new pixel probe is added: the change is a per-dab uniform VALUE whose pixel judgment is the Studio UAT row (the paint family's "a law change shown in a probe or a live UAT row" gate is satisfied by the live row). The committed tipLaw probe cells run on bristle-round, which the 'bristle-solid' gate leaves byte-identical, and the probe baselines contain no bristle-solid capture; determinism/parity is by construction — the value derives only from the recorded sample pressure at the two existing sizePr sites, the same source the approved dynamic-size law reads, so live and bake replay bind the same per-dab number.

Studio UAT (artist, user-side — PENDING rows in the SUMMARY, never claimed as passed):
- Solid Bristle, Sampling 1000, Pressure size 200: light pen pressure paints near the base density, strong pressure visibly denser along the chip.
- Pressure size 0: identical to today at any pen pressure.
- Mouse/trackpad: identical to today at any rows.
- Live stroke equals its re-render/bake.
- The six other surface responses unchanged under pen pressure; the hover cursor ring unchanged.
</verification>

<success_criteria>
- ONE exported pure law in bristles.ts (`solidTipSampleEffective`) implements clamp(base + pressureSize · t², 0, SOLID_TIP_SAMPLE_MAX), gated to 'bristle-solid', with exact-base identities pinned at pressure 0 / mouse / Pressure size 0 and full-pressure additions equal to the Pressure size value (base 1000 + 500 -> 1500; base 0 + default 200 -> 200; base 1000 + default 200 -> 1200).
- The six other surface responses and every other response id return exactly base sampling under pen pressure.
- Engine.bindGather's uTipSample bind is the law's only runtime consumer, fed from this.stroke?.sizePr ?? 0 — the same real per-dab pen-pressure source as the dynamic-size law; the bake replay recomputes it identically (no new state, no record field).
- The shader (uTipSample clamp, S1 union law), the dynamic-size law, the footprint, the tip-heading law, edge/opacity, fibers, emboss, the Tip blur and Motion blur rows, and the cursor ring are untouched — pinned by the unchanged guards and the updated marker pin.
- Focused suites, the full engine suite, package check/build and app typecheck are green; the skill documents the law; the SUMMARY records the gate evidence and the PENDING Studio UAT rows.
</success_criteria>

<output>
Create `.planning/quick/261209-qxd-dynamic-sampling-with-real-pen-pressure-/261209-qxd-SUMMARY.md` when done
</output>
