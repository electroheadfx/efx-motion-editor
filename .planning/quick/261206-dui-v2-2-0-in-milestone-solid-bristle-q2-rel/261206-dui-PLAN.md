---
phase: 261206-dui
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
  - .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md
autonomous: true
requirements: [261206-dui]
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "Existing brushes stay byte-identical (D-2): neutral-identity and watercolor-50 match their committed baselines, and the round bristle-tip, emboss-smooth and feather-noise post-change captures equal their pre-change captures field for field AND on digestRelief (the raw R16F relief bytes) — the gather tooth gate is brush-strict and the display surface is sheet-gated, so an existing-brush sheet evaluates neither."
    - "A sheet whose first bristle-solid stroke lands renders the study surface (D-1, D-3): the solid capture differs from its pre-change emboss rendering on the paper, transparent and white digests (compare --differs-from asserts exactly those three) AND on digestPigment (an explicit G3 assertion, because --differs-from never compares it), its digestRelief differs from pre (G2 — the response's deposit moved), and surfacePrecision reports positive coverage and relief statistics at 1080² and 2K."
    - "The surface flag is sheet-sticky like bristleContent: set only by a bristle-solid stroke's first dab, carried by SheetSnapshot through captureSheet/restoreSheet, dropped by clear()/resetSheet(); a mixed sheet re-lights whole (accepted, D-1); DocumentSnapshot is deliberately untouched and the restore() stale-flag gap is recorded in the SUMMARY."
    - "Precision is ruled (D-2): R16F holds at 1080² and 2K — surfacePrecision.d1MedianUlps at or above 4 at both sizes, where d1 is the normalized |d1| = |h(x+1) − h(x−1)| / 2 gradient (d2 likewise |h(x+2) − h(x−2)| / 4), the exact normalization the 4-ulp bar is calibrated against — or the plan STOPS and reports the measured numbers with no second target added."
    - "The surface law is deterministic and parity-clean: a repeat solid render is digest-identical (G4), and the edge-rim solid live-vs-committed settle stays within EDGE_POLISH_P95 = 1 (G5)."
    - "Cost is measured and within the bar (D-6): bakeMs/renderMs deltas at 1080² and 2K with the 8-way occlusion (16 taps) included in the measured display cost; added display draw at or below 8.3 ms at 1080² and at or below 16.7 ms at 2K; over budget STOPS and reports before any optimisation."
    - "Studio UAT is recorded human_needed: the artist picks Solid Bristle, paints, and judges the study surface and the mixed-sheet re-light — the live session is the authority; the agent runs no dev server and pushes nothing."
  artifacts:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "beginBristles sets surfaceLaw only when this.brush.id is 'bristle-solid'; the flag rides SheetSnapshot (captureSheet/restoreSheet) and picks the lazy surface display programs in drawDisplay, independent of the target === null layerLive condition"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "BRISTLE_GATHER_SURFACE plus the four .replace(BRISTLE_GATHER, ...) surface consumers; Engine.gatherProgram selects them brush-strict through this.gatherSurface ??="
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "the one calibration-delivery rule: SOLID_TOOTH_LO/HI are GATHER calibration uploaded as the uSolidToothLo/uSolidToothHi uniforms (the Spec-11 pattern), SOLID_FILM_SCALE/SOLID_PAPER_DEPTH are DISPLAY calibration interpolated into the generated surface sources at generation time (no display program declares or uploads a calibration uniform) — one source in bristles.ts, never re-typed"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/compare.mjs
      via: "digestRelief (FNV-1a over the full-sheet relief readHalf) is compared only when both captures carry it, outside FIELDS; the q2pre-* same-session names make every identity gate a --other compare"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "bindGather binds uPaper on free unit 11 (0–10 taken) and uploads SOLID_TOOTH_LO/HI unconditionally; neutral programs do not declare them"
---

<objective>
Ship Solid Bristle Q2: the response's sheet renders the spike-012 study's relief system — a bounded film coupled to the paper tooth plus the rich surface pass — gated to a sheet-sticky flag that only a bristle-solid stroke sets, while every existing brush keeps the shipped display bytes and the shipped raw relief bytes. The 261203-h8x tip law is frozen; no tip change lands here.

Purpose: prove the study's surface law can ride the shipped display and the shipped additive R16F relief without a deposit rewrite (D-2: the study's bounded film is a DISPLAY mapping; the relief target and its writers stay untouched, so existing relief bytes are identical by construction). Cost and precision are decided by measurement, not by assumption (D-2, D-6).

Output: generated display surface variants plus the sticky flag in `Engine.ts`; a brush-strict paper.g gather tooth band; calibration constants in `bristles.ts`; a new `surfaceLaw.test.ts` pin file; additive probe instruments (`digestRelief`, `surfacePrecision`) and the edge-rim brush operand; the full G1–G6 gate matrix with measured numbers; `261206-dui-SUMMARY.md` with `status: complete` and the Studio UAT row human_needed.

Source audit (all items COVERED):
- GOAL (SPEC §Q2): relief system = film height coupled to the paper tooth plus the rich surface pass, gated to the response; existing brushes keep the shipped relief bytes and the raw relief digest; tip frozen; cost gate; Studio UAT — Task 1 (instruments + pre-change reference), Task 2 (display surface + sticky flag), Task 3 (gather tooth gate + precision ruling + gates). COVERED.
- REQ (the six gates G1 identity, G2 new-response relief present, G3 study surface differs via --differs-from, G4 per-stroke determinism, G5 live-vs-committed parity, G6 cost at 1080²/2K, plus Studio UAT human_needed) — Task 2 (G3, G4 pre-check) and Task 3 (full matrix + SUMMARY). COVERED.
- RESEARCH: permutation generators `displaySource(layer, surface=false)` / `bristleGatherSource(extended, surface=false)`; 7–8 flag plumbing sites; brush-strict gather selection ('bristle-solid', never the sheet flag); four surface consumers on the EXTENDED body; `uPaper` on gather unit 11; calibration constants in `bristles.ts`; `digestRelief` (FNV-1a over full-sheet readHalf, additive OUTSIDE FIELDS, compared when both sides carry it); `surfacePrecisionReport`; `edgeRimScript` brush operand; pre-change captures taken from an instrument-only commit; never refresh a committed baseline; new `surfaceLaw.test.ts`; existing emboss/featherNoise/relief/determinism pins stay green WITHOUT edits — Tasks 1–3. COVERED.
- CONTEXT D-1..D-6 + Claude's discretion (shader organisation via generated variants, uniform names, normalisation constants, probe scene/report names additive, cost-measurement method, test split) — Tasks 1–3. COVERED.
- Excluded (never planned): a per-pixel law mask target (D-1 OUT); R32F or any second target (a precision failure STOPS and reports — adding one is a separate decision); new UI sliders (D-4); tip-law changes (D-5, frozen 261203-h8x); DocumentSnapshot change (no production consumer; the restore() stale-flag gap is recorded in the SUMMARY).

Decision trace:
- D-1 sticky sheet flag mirroring `bristleContent`, riding SheetSnapshot; mixed sheets re-light whole — Task 2.
- D-2 keep the additive R16F relief thickness and its writers; the study film is a display mapping; R16F-vs-R32F decided by measurement, STOP before adding a target — Task 3 precision verdict.
- D-3 `paper.g` is THE tooth for the response's deposit gate AND the lit burial; existing paper path untouched for existing brushes — Tasks 2–3.
- D-4 the sheet's document LightSettings drive the surface; the study preset constants are baked; no second light, no new sliders — Task 2 (reusing the shipped uSpecHalf half-vector).
- D-5 frozen: 261203-h8x tip sampling, no tip change anywhere — all tasks.
- D-6 cost gate: record bakeMs/renderMs deltas plus the 8-way occlusion reading at 1080² and 2K; bar 8.3 ms / 16.7 ms added; STOP over budget before optimising; compare.mjs cost semantics unchanged (durations printed, never compared) — Tasks 1 and 3.
- Discretion: uniform-gated block vs generated variant (resolved: generated variant, neutral emits empty strings), uniform names, normalisation constants, probe names and additive report fields, cost method within the harness, unit-vs-probe test split — Tasks 1–3.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-CONTEXT.md
@.planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-RESEARCH.md
@SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md
@.planning/spikes/012-dry-bristle-hybrid/study-src/renderer.js
@.planning/spikes/012-dry-bristle-hybrid/study-src/engine.js
@.planning/quick/261206-bz1-v2-2-0-in-milestone-solid-bristle-q1-tip/261206-bz1-SUMMARY.md
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/emboss.test.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/compare.mjs
</context>

<tasks>

<task type="execute">
  <name>Task 1: Instrument the probe (digestRelief, surfacePrecision, edge-rim brush operand) and capture the pre-change reference set</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts</files>
  <action>
    Instrument-only commit, then captures — in that order (the pre-change reference must be produced by an instrument-only tree so every later --other compare isolates the engine change). No engine file is touched here. probe.bundle.js is generated and gitignored — never stage or hand-edit it. Committed baselines are NEVER written by run.mjs or by this task (run.mjs only writes /tmp/medium-engine/&lt;gate&gt;.json; baselines are refresh-only by explicit human action, which this quick does not authorize).

    Step A — probe.ts:
    (1) Add `digestRelief`: the FNV-1a digest (seed 0x811c9dc5, the same primitive `fnvBytes` at probe.ts:5143 other identity fields share) over the FULL-SHEET relief target read as half-float bytes — `new Uint8Array(internals.g.readHalf(internals.relief.views[0]!, sheet, sheet, 1).buffer)` — formatted exactly like the existing digests (8 lowercase hex via `(hash >>> 0).toString(16).padStart(8, '0')`). Emit it in the report literal beside digestPaper/digestTransparent/digestWhite/digestPigment (probe.ts:10690–10726). Additive OUTSIDE compare.mjs's FIELDS list — committed baselines that predate the field keep comparing clean.
    (2) Add `surfacePrecisionReport(...)` beside reliefBandStats (probe.ts:7341–7384; follow its relief-target access pattern): emit a `surfacePrecision` object ONLY when `scenario === 'bristle-tip'` and the resolved brush is 'bristle-solid' (both in Task 1's capture set and post-change). Read the relief target full-sheet via readHalf (gl.ts:200). Over covered texels (relief value above 0): medianFilm (median of the raw coverage-weighted film values), ulp = 2^(floor(log2(medianFilm)) − 10), and central differences at ±1 px and ±2 px (document texels) normalized EXACTLY as RESEARCH D defines them — |d1| = |h(x + 1) − h(x − 1)| / 2 and |d2| = |h(x + 2) − h(x − 2)| / 4 — then expressed in ulps (the divisors are load-bearing: the 4-ulp PASS bar is calibrated against these normalized values, and dropping them would double the measured d1 and halve the bar's strictness); report the flat numeric fields `coveredTexels, medianFilm, ulp, d1MedianUlps, d1P5Ulps, d1P95Ulps, d2MedianUlps, d2P5Ulps, d2P95Ulps, zeroFraction, reliefMean, reliefPeak, reliefRoughness, reliefCoverage`. reliefRoughness is the mean absolute ±1 px deviation; reliefCoverage is the covered share. Additive outside FIELDS; absent for every other scenario/brush.
    (3) Parameterize `edgeRimScript(brushId = 'bristle-round')` (probe.ts:6127–6160): both hardcoded `brushId: 'bristle-round'` literals become the parameter, and the edge-rim gate passes the resolved brush through. resolvedBrush's default for edge-rim stays 'bristle-round', so every default invocation is byte-identical.
    (4) harness.test.ts: run it; if a pin went stale on the new code update the pin to the shipped literal (never revert code to a stale pin), and add compact pins for the exact strings you wrote: the digestRelief readHalf/FNV lines and its placement outside FIELDS, the surfacePrecision trigger condition and field names (including the exact d1/d2 normalization formulas — the / 2 and / 4 divisors — so the 4-ulp bar can never silently drift from the statistic it gates), and the edgeRimScript parameterization. Pin the exact strings; do not paraphrase.

    Step B — compare.mjs:
    Add an additive digestRelief compare in the same shape as the RELIEF_SMOOTH_FIELDS / EDGE_STUDIO_FIELDS blocks (compare.mjs:3505–3541): in `--other` mode only, when BOTH captures carry digestRelief as a string, compare them and count a mismatch as differing. One-sided absence is NOT a failure. Do NOT add digestRelief to FIELDS and do NOT add bakeMs/renderMs to any comparison — cost semantics stay unchanged (durations printed, never compared).

    Step C — commit the instrument (code only): `feat(261206-dui): instrument the relief digest and surface precision report`.

    Step D — pre-change reference captures (cwd repo root; every command exits 0):
    - `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` (committed baseline; proves the instrument changed nothing).
    - `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` (committed baseline).
    - `run.mjs --gate q2pre-bristle-tip-round --scenario bristle-tip --brush bristle-round --size 1080`
    - `run.mjs --gate q2pre-bristle-tip-round-2k --scenario bristle-tip --brush bristle-round --size 2048`
    - `run.mjs --gate q2pre-bristle-tip-solid --scenario bristle-tip --brush bristle-solid --size 1080`
    - `run.mjs --gate q2pre-bristle-tip-solid-2k --scenario bristle-tip --brush bristle-solid --size 2048`
    - `run.mjs --gate q2pre-emboss-smooth --scenario emboss-smooth --brush bristle-round --size 1080`
    - `run.mjs --gate q2pre-emboss-solid --scenario emboss-smooth --brush bristle-solid --size 1080`
    - `run.mjs --gate q2pre-feather-noise --scenario feather-noise --brush bristle-round --size 1080`
    - `run.mjs --gate q2pre-edge-rim-round --scenario edge-rim --brush bristle-round --edge 100`
    - `run.mjs --gate q2pre-edge-rim-solid --scenario edge-rim --brush bristle-solid --edge 100`
    These are the same-session identity references every later --other / --differs-from operand resolves (gate names under /tmp/medium-engine/, never absolute paths). Do not refresh any committed baseline; a digest mismatch on neutral-identity or watercolor-50 is an identity failure — STOP and report.
  </action>
  <verify>
    <automated>
pnpm --filter @efxlab/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts || exit 1
pnpm --filter @efxlab/efx-watercolor exec vitest run || exit 1
node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity || exit 1
node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity || exit 1
node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 || exit 1
node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50 || exit 1
node -e "const fs=require('node:fs'); const need=['q2pre-bristle-tip-round','q2pre-bristle-tip-round-2k','q2pre-bristle-tip-solid','q2pre-bristle-tip-solid-2k','q2pre-emboss-smooth','q2pre-emboss-solid','q2pre-feather-noise','q2pre-edge-rim-round','q2pre-edge-rim-solid']; for (const g of need) { const r = JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8')); if (typeof r.digestRelief !== 'string' || !/^[0-9a-f]{8}$/.test(r.digestRelief)) throw new Error(g+': digestRelief missing or malformed: '+r.digestRelief); } const s = JSON.parse(fs.readFileSync('/tmp/medium-engine/q2pre-bristle-tip-solid.json','utf8')); if (!s.surfacePrecision || typeof s.surfacePrecision.d1MedianUlps !== 'number' || !(s.surfacePrecision.coveredTexels >= 1)) throw new Error('q2pre-bristle-tip-solid: surfacePrecision absent or empty'); const r0 = JSON.parse(fs.readFileSync('/tmp/medium-engine/q2pre-bristle-tip-round.json','utf8')); if (r0.surfacePrecision !== undefined) throw new Error('surfacePrecision must be solid-only'); console.log('pre-change reference set complete: 9 q2pre captures with digestRelief, surfacePrecision on the solid captures only');" || exit 1
test -z "$(git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines)" || { echo 'a committed baseline file was modified — never refresh a baseline in this quick'; exit 1; }
echo 'Task 1 green: instrument committed, pre-change reference captured, committed baselines untouched'
    </automated>
  </verify>
  <done>The probe emits digestRelief for every capture (FNV-1a over the full-sheet relief readHalf, outside FIELDS) and surfacePrecision for the bristle-solid bristle-tip scene only; compare.mjs compares digestRelief only when both captures carry it and compares no durations; edgeRimScript takes the resolved brush with the bristle-round default intact; the harness suite and the full package suite exit 0 with pins matching the shipped literals; the 9 q2pre captures plus the two committed-baseline checks exist under /tmp/medium-engine with no committed baseline modified; the instrument commit is in git.</done>
  <reversibility rating="reversible">Probe-harness instrumentation only: additive report fields, an additive compare block and a default-preserving operand. A revert restores the exact previous harness bytes; the captures live in /tmp.</reversibility>
</task>

<task type="execute">
  <name>Task 2: Port the study surface law into generated display variants and land the sheet-sticky surface flag</name>
  <files>packages/efx-watercolor/src/playground/surfaceLaw.test.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts</files>
  <action>
    Tests first, implementation second. The surface law is a GENERATED VARIANT, never a uniform-gated block in the shared text: `displaySource(layer, surface=false)` and the two new exports must leave `displayFS` / `displayLayerFS` byte-identical to today, so every shipped shading pin and every export path is untouched by construction. Port the equations from the RUNNING reference — never re-derive: renderer.js:47–145 (the surface pass) and engine.js:688–806 (deposit/tooth/burial); the study preset constants are in app.jsx.

    Step A — pins in the new packages/efx-watercolor/src/playground/surfaceLaw.test.ts (mirror the emboss.test.ts strip-comments style):
    (1) Neutral purity: `displaySource(false)` and `displaySource(true)` carry NO surface tokens; the neutral insertions are the empty string; `displayFS` and `displayLayerFS` still contain the shipped emboss block (five relief taps, ten samplers, two normalize calls) and the shared sink lines. The existing emboss.test.ts and featherNoise.test.ts pins are NOT edited.
    (2) Surface content: `displaySurfaceFS` and `displaySurfaceLayerFS` contain the study law tokens — the burial constant 400 and exp term, shadeLift 0.7, floor 0.55 and ceiling 1.45, cavity 0.07, gloss 0.06, shine 33, the flat-paper Blinn subtraction, the wide normal mix 0.8, groove radii 3/7, the hue-tint exponent, and the paper tint coefficients 0.976/0.035.
    (3) One source: both surface variants carry the SAME surface block substring (derive both from the one generator; pin the structure), and the neutral and surface variants share the sink lines.
    (4) Declaration parity: the surface display programs declare the same ten samplers as the neutral ones (uInkA, uInkB, uFixedA, uFixedB, uWet, uPaper, uRef, uRelief, uCover, uUnderlay) — no new sampler, because the display already binds uPaper at unit 5 and the existing `paper` sample is in scope — and NO new uniform: SOLID_FILM_SCALE/SOLID_PAPER_DEPTH are interpolated into the generated surface text at generation time (the display arm of the one calibration-delivery rule), so pin that no uSolid calibration uniform is declared by any display program.
    (5) Flag plumbing: Engine declares `private surfaceLaw = false`; SheetSnapshot (Engine.ts:270) carries `surfaceLaw: boolean`; captureSheet (1665) returns it, restoreSheet (1679) adopts it, clear() (2718) and resetSheet() (2746) drop it, beginBristles (4087) sets it ONLY when `this.brush.id === 'bristle-solid'`.
    (6) Lazy compile: `this.surfacePrograms ??=` compiles the two surface programs on first use (never at construction), and drawDisplay's pick is four-way over surfaceLaw × layerLive, NOT tied to layerLive's `target === null` condition.
    RED first: run the new file without the implementation and confirm it fails for these reasons; commit `test(261206-dui): pin the study surface render`.

    Step B — implementation:
    (1) bristles.ts: add the calibration constants beside BRISTLE_GRAIN (253) — `SOLID_TOOTH_LO`, `SOLID_TOOTH_HI` (the paper.g gather fit) and `SOLID_FILM_SCALE`, `SOLID_PAPER_DEPTH` (the display mapping of the R16F thickness into the study's film and the burial depth). Calibrate against the document paper channel (RGBA8 g) and the measured relief range from Task 1's surfacePrecision. ONE calibration-delivery rule, obeyed by every action, pin and bind in this plan: DISPLAY calibration is compile-time — shaders.ts imports SOLID_FILM_SCALE/SOLID_PAPER_DEPTH and interpolates their values into the generated surface sources, so no display program declares or uploads a surface calibration uniform; GATHER calibration is runtime — the uSolidToothLo/uSolidToothHi uniforms of the surface gather (Task 3). One source in bristles.ts for all four, never re-typed.
    (2) shaders.ts: `displaySource(layer: boolean, surface = false)`; keep the shipped text verbatim when surface is false. When surface is true, emit, in place of the shipped emboss block, the study surface computation producing the same `float shade` (so the shared sink lines 3030–3088 stay verbatim and reused): film h = reliefAt(uv) scaled by SOLID_FILM_SCALE; paperAt = paper.g × SOLID_PAPER_DEPTH × 6 × max(exp(−h×400), 0.35); surf = h×0.5×100 + paperAt; normals from central differences at ±1 px and ±2 px with the wide diffuse mix 0.8 (mirror the study's 1.2/1.8 gains exactly); diffuse against the sheet's document light (the shipped uLightAzimuth/uLightElevation/uLightIntensity uniforms — the study's L, D-4, no second light); shade = 1 + 0.7×(diff − L.z); 8-direction groove occlusion at radii 3/7 px with the study's light bias, shade *= 1 − clamp(0.07×2×occ, 0, 0.5); clamp shade to [0.55, diameter 1.45]. Keep `occ` in an outer-scope local for the paper terms.
    (3) Hue-tinted shadow: after the shared `vec3 lit = vec3(tMin) + (tSrgb − vec3(tMin)) × shade;` line, the surface variant emits ONE insertion that recomputes `lit` with the study's per-channel power (exponent = 1 + 0.25×chroma×3×(1 − hue), hue from tSrgb) when shade is below 1.0. The float `shade` and every shipped line stay byte-identical in the neutral variant; the insertion is surface-only text.
    (4) Paper terms: insert into the paper branch AFTER the mode-2 and mode-4 returns (line 3101 onward, so alpha and transmittance are untouched by construction): modulate paperCol by the study's paper shade (1 + 0.10×(shade−1) − 0.25×occ) and tint (0.976 + 0.035×the study's paper-shade term), and add the flat-paper-subtracted Blinn glint (half-vector = the shipped uSpecHalf — normalize(L + (0,0,1)) — reuse it, no new uniform) as the study's additive term scaled by 0.06×0.32×coverage×vec3(1.0, 0.98, 0.94), gated by (1 − uFlat). Modes 2 and 4 return before this block, so their bytes and alpha are structurally untouched.
    (5) Export `displaySurfaceFS = displaySource(false, true)` and `displaySurfaceLayerFS = displaySource(true, true)`.
    (6) Engine.ts: add the surfaceLaw field and the five plumbing sites from the pins; extend captureSheet/restoreSheet/clear/resetSheet beside bristleContent (1667/1684/2718/2746); set it in beginBristles only for 'bristle-solid' (4091); in drawDisplay replace the two-way program pick (5151–5153) with the four-way pick plus `this.surfacePrograms ??= { surface: this.g.program(S.displaySurfaceFS), surfaceLayer: this.g.program(S.displaySurfaceLayerFS) }`; upload NO surface calibration uniform — the display pair is baked into the generated text, so the surface programs bind exactly the shipped display uniform set and the ten samplers. No new UI slider, no second light, no target, no tip change.
    (7) DocumentSnapshot is deliberately NOT extended (no production consumer constructs it); note the restore() stale-flag gap for the SUMMARY: restoring a DocumentSnapshot does not reset the live surfaceLaw.
    GREEN: rerun the pins. Commit `feat(261206-dui): render the study surface for bristle-solid sheets`.

    Step C — prove the surface is visible (G3) and deterministic (G4 pre-check):
    - `run.mjs --gate q2-bristle-tip-solid --scenario bristle-tip --brush bristle-solid --size 1080`
    - `compare.mjs q2-bristle-tip-solid --differs-from q2pre-bristle-tip-solid` — the three --differs-from digests (paper, transparent, white) must differ — AND an explicit digestPigment difference assertion on the same two captures, because --differs-from's DIGESTS list never compares digestPigment. If, and only if, the failure lines are the bristle-tip scenario's own invariant bars (never a capture-equality failure), re-assert on the invariant-free scene: `run.mjs --gate q2-emboss-solid --scenario emboss-smooth --brush bristle-solid --size 1080` then `compare.mjs q2-emboss-solid --differs-from q2pre-emboss-solid`, plus the same digestPigment assertion on that pair; record BOTH readings in the SUMMARY and use the emboss pair for Task 3's final G3.
    - Determinism: `run.mjs --gate q2-det-check --scenario bristle-tip --brush bristle-solid --size 1080` then `compare.mjs q2-bristle-tip-solid --other q2-det-check` (fallback: the same two commands on emboss-smooth with names q2-det-emboss-check / q2-emboss-solid). A repeat render must be digest-identical.
  </action>
  <verify>
    <automated>
pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/surfaceLaw.test.ts src/playground/emboss.test.ts src/playground/featherNoise.test.ts src/playground/relief.test.ts || exit 1
( node packages/efx-watercolor/probe/medium-engine/run.mjs --gate q2-bristle-tip-solid --scenario bristle-tip --brush bristle-solid --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs q2-bristle-tip-solid --differs-from q2pre-bristle-tip-solid && node -e "const fs=require('node:fs'); const rd=(g)=>JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8')); const a=rd('q2-bristle-tip-solid'), p=rd('q2pre-bristle-tip-solid'); if (typeof a.digestPigment !== 'string' || typeof p.digestPigment !== 'string') throw new Error('G3: digestPigment missing on a capture'); if (a.digestPigment === p.digestPigment) throw new Error('G3: digestPigment did not differ from pre — --differs-from covers only paper/transparent/white'); console.log('G3 pigment differs: '+a.digestPigment+' vs pre '+p.digestPigment);" ) || ( node packages/efx-watercolor/probe/medium-engine/run.mjs --gate q2-emboss-solid --scenario emboss-smooth --brush bristle-solid --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs q2-emboss-solid --differs-from q2pre-emboss-solid && node -e "const fs=require('node:fs'); const rd=(g)=>JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8')); const a=rd('q2-emboss-solid'), p=rd('q2pre-emboss-solid'); if (typeof a.digestPigment !== 'string' || typeof p.digestPigment !== 'string') throw new Error('G3: digestPigment missing on a capture'); if (a.digestPigment === p.digestPigment) throw new Error('G3: digestPigment did not differ from pre (emboss fallback)'); console.log('G3 pigment differs (fallback): '+a.digestPigment+' vs pre '+p.digestPigment);" ) || { echo 'G3 failed on BOTH scenes — a real failure, not a scenario-invariant fallback'; exit 1; }
( node packages/efx-watercolor/probe/medium-engine/run.mjs --gate q2-det-check --scenario bristle-tip --brush bristle-solid --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs q2-bristle-tip-solid --other q2-det-check ) || ( node packages/efx-watercolor/probe/medium-engine/run.mjs --gate q2-det-emboss-check --scenario emboss-smooth --brush bristle-solid --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs q2-emboss-solid --other q2-det-emboss-check ) || { echo 'G4 repeat-render equality failed on BOTH scenes'; exit 1; }
echo 'Task 2 green: surface pins green, neutral pins untouched, G3 differs, G4 repeat equal'
    </automated>
  </verify>
  <done>The new surfaceLaw.test.ts pins are green and the shipped emboss/featherNoise/relief pins pass WITHOUT edits (neutral display bytes unchanged); the bristle-solid bristle-tip capture (or the recorded emboss-smooth fallback) differs from its pre-change emboss rendering on the three --differs-from digests (paper, transparent, white) and on digestPigment (the explicit assertion, since --differs-from does not compare it); a repeat render of the solid surface is digest-identical; the SheetSnapshot round-trip and clear/resetSheet drop semantics are pinned; no gather, tip, target or UI change landed yet.</done>
  <reversibility rating="reversible">Generated program variants plus an in-memory sheet flag: neutral text is pinned byte-identical and no serializer changes, so a revert restores the shipped display exactly.</reversibility>
</task>

<task type="execute">
  <name>Task 3: Gate the Solid Bristle gather on paper.g, rule on R16F precision, run the full gate matrix and write the measured SUMMARY</name>
  <files>packages/efx-watercolor/src/playground/surfaceLaw.test.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/bristles.ts, .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md</files>
  <action>
    Pins first, then the brush-strict gather tooth gate, then measurement. Measurement and reporting never change a law, bar or baseline; no dev server; vitest run only (never watch); no push.

    Step A — pins in surfaceLaw.test.ts (RED first, then GREEN):
    (1) `bristleGatherSource(extended, surface = false)` exists; `BRISTLE_GATHER` and `BRISTLE_GATHER_NEUTRAL` are byte-identical to today; `BRISTLE_GATHER_SURFACE` is the EXTENDED body with ONLY the tooth operand replaced — pin the full replacement line `float height = mix(clamp((texture(uPaper, css / uSheet).g - uSolidToothLo) / max(uSolidToothHi - uSolidToothLo, 1e-4), 0.0, 1.0), 0.5, rimClean);` (the rimClean mix is preserved, so the feather-edge clean gesture stays live for bristle-solid), the surface-only declarations of `uniform sampler2D uPaper;` and the two calibration uniforms, and that the rimClean definition, the streak line, the cloud line and the threshold consumer `uGrain × (1.0 − height) − 0.25 + featherShift` are unchanged.
    (2) The four surface consumers (bristleDepositSurfaceFS, bristleCoverSurfaceFS, bristleReliefSurfaceFS, bristleCoverLayerSurfaceFS) each compose their EXTENDED consumer via ONE `.replace(BRISTLE_GATHER, () => BRISTLE_GATHER_SURFACE)` — the neutral consumers and the extended aliases stay untouched.
    (3) Brush-strict selection: gatherProgram returns the surface programs only when `this.brush.id === 'bristle-solid'` (never the sheet flag), lazily via `this.gatherSurface ??=` with the same four targets; bindGather binds uPaper at free unit 11 (0–10 taken) and uploads SOLID_TOOTH_LO/SOLID_TOOTH_HI unconditionally (missing locations are null on neutral programs).

    Step B — implementation:
    (1) shaders.ts: `bristleGatherSource(extended: boolean, surface = false)`; the surface gather = the extended body with the SINGLE tooth-line replace and nothing else: the shipped `float height = mix(grainHeight(css, uAxis), 0.5, rimClean);` becomes the full line `float height = mix(clamp((texture(uPaper, css / uSheet).g - uSolidToothLo) / max(uSolidToothHi - uSolidToothLo, 1e-4), 0.0, 1.0), 0.5, rimClean);` — only the tooth operand changes, so the rimClean feather-edge clean gesture is explicitly PRESERVED for bristle-solid, and the streak/cloud bands, the rimClean definition and the threshold consumer `uGrain × (1.0 − height) − 0.25 + featherShift` are untouched. The surface variant additionally declares `uniform sampler2D uPaper;`, `uniform float uSolidToothLo;` and `uniform float uSolidToothHi;` (the gather arm of the one calibration-delivery rule: gather constants are runtime uniforms; the display constants stay interpolated). Export BRISTLE_GATHER_SURFACE plus the four surface consumer aliases. NOTE: the surface consumers must be built from the SAME template text as the extended ones (replace on the exported consumer strings), so they can never drift.
    (2) bristles.ts: land the calibrated SOLID_TOOTH_LO/HI values (fit paper.g's document-channel range into the procedural tooth band's scale) beside Task 2's constants; record the values for the SUMMARY.
    (3) Engine.ts: gatherProgram adds the brush-strict branch (surface programs lazily through this.gatherSurface, mirroring this.gatherLaw at 4324); bindGather binds this.paper.tex[0] at unit 11 and uploads the two gather calibration uniforms uSolidToothLo/uSolidToothHi unconditionally (gather calibration is runtime; the display calibration stays baked into the generated text — one rule, both arms).
    GREEN: rerun the surfaceLaw pins. Commit `feat(261206-dui): gate the Solid Bristle gather on the paper tooth`.

    Step C — final captures and the gate matrix (cwd repo root):
    (1) `run.mjs --gate q2-final-solid-1080 --scenario bristle-tip --brush bristle-solid --size 1080`
    (2) `run.mjs --gate q2-final-solid-repeat --scenario bristle-tip --brush bristle-solid --size 1080`
    (3) `run.mjs --gate q2-final-solid-2k --scenario bristle-tip --brush bristle-solid --size 2048`
    (4) `run.mjs --gate q2-final-solid-2k-repeat --scenario bristle-tip --brush bristle-solid --size 2048`
    (5) `run.mjs --gate q2-final-round-1080 --scenario bristle-tip --brush bristle-round --size 1080`
    (6) `run.mjs --gate q2-final-round-2k --scenario bristle-tip --brush bristle-round --size 2048`
    (7) `run.mjs --gate q2-final-emboss-round --scenario emboss-smooth --brush bristle-round --size 1080`
    (8) `run.mjs --gate q2-final-feather-round --scenario feather-noise --brush bristle-round --size 1080`
    (9) `run.mjs --gate q2-final-edge-rim-solid --scenario edge-rim --brush bristle-solid --edge 100`
    (10) `run.mjs --gate q2-final-edge-rim-round --scenario edge-rim --brush bristle-round --edge 100`

    G1 identity (existing brushes, D-2): `compare.mjs q2-final-round-1080 --other q2pre-bristle-tip-round`, `compare.mjs q2-final-round-2k --other q2pre-bristle-tip-round-2k`, `compare.mjs q2-final-emboss-round --other q2pre-emboss-smooth`, `compare.mjs q2-final-feather-round --other q2pre-feather-noise`, `compare.mjs q2-final-edge-rim-round --other q2pre-edge-rim-round` — every field, every digest AND digestRelief equal; plus `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` and `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` against the committed baselines. No baseline refresh is authorized.

    G2 new-response relief present: from the JSON, assert digestRelief(q2-final-solid-1080) differs from digestRelief(q2pre-bristle-tip-solid) (the response's deposit moved), and surfacePrecision on both final solid captures has coveredTexels at or above 1 and reliefCoverage, reliefMean, reliefPeak and reliefRoughness all above 0.

    G3 study surface differs: `compare.mjs q2-final-solid-1080 --differs-from q2pre-bristle-tip-solid` (asserts paper, transparent and white) PLUS an explicit digestPigment difference assertion on the same two captures — `--differs-from` asserts only DIGESTS = ['digestPaper','digestTransparent','digestWhite'], so the pigment sheet needs its own check. If and only if the failure is the bristle-tip scenario's own invariant bars, use `run.mjs --gate q2-final-emboss-solid --scenario emboss-smooth --brush bristle-solid --size 1080` + `compare.mjs q2-final-emboss-solid --differs-from q2pre-emboss-solid` and the same digestPigment assertion on that pair; record both readings.

    G4 determinism: `compare.mjs q2-final-solid-1080 --other q2-final-solid-repeat` and `compare.mjs q2-final-solid-2k --other q2-final-solid-2k-repeat` (or the recorded emboss fallback names) — exit 0.

    G5 live-vs-committed parity (D-1, D-4): from q2-final-edge-rim-solid, compute the settle over the paired finite stations of edgeRimProfiles lateral and tip × dark and chroma: p95 of the per-station absolute difference multiplied by 255 must be at or below EDGE_POLISH_P95 (1), over at least 8 paired stations. Record the value. Also G1's edge-rim round --other compare proves the existing brush scene untouched.

    G6 cost (D-6): from the captures, record bakeMs and renderMs at 1080² and 2K for q2pre-bristle-tip-solid / q2pre-bristle-tip-solid-2k (pre) and q2-final-solid-1080 + q2-final-solid-repeat / q2-final-solid-2k + q2-final-solid-2k-repeat (post). Added display cost per size = median of the two post renderMs readings minus the pre renderMs. PASS when the 1080² delta is at or below 8.3 ms and the 2K delta at or below 16.7 ms. The 8-way occlusion reading is recorded as the 16 taps (8 directions × radii 3/7 px) inside the measured display delta — the harness has no separate stage timer, so the total delta bounds it; state this in the SUMMARY. Over budget: STOP, report the measured numbers, do not optimise.

    Step D — suites and build: `pnpm --filter @efxlab/efx-watercolor exec vitest run` fully green (the existing emboss/featherNoise/relief/determinism pins never edited); `pnpm --filter @efxlab/efx-watercolor build` regenerates dist and the .d.ts (the SheetSnapshot interface changed). No app file changes, so no app suite/typecheck gate is required.

    Step E — write `261206-dui-SUMMARY.md` with frontmatter `status: complete` at top level: the exact commands and exit codes; the G1 identity readings (committed baselines plus every q2pre --other compare); G2's digestRelief comparison and relief statistics; G3's primary/fallback readings; G4's repeat equality; G5's settle value; G6's bakeMs/renderMs table, the computed added display cost per size, the 16-tap occlusion note and the verdict; the precision verdict (R16F held, with d1MedianUlps and the d2 diagnostics at both sizes — or the STOP state and its numbers, with no target added); every baked constant and calibration value (SOLID_TOOTH_LO/HI, SOLID_FILM_SCALE, SOLID_PAPER_DEPTH, the study preset constants); the mixed-sheet re-light acceptance; the restore() stale-flag gap (DocumentSnapshot deliberately untouched); the no-baseline-refresh statement; the frozen 261203-h8x tip statement; and the Studio UAT row human_needed (pick Solid Bristle, paint a stroke, judge the study surface and the mixed-sheet re-light). The executor commits code only; the SUMMARY and plan docs are committed by the orchestrator.
  </action>
  <verify>
    <automated>
pnpm --filter @efxlab/efx-watercolor exec vitest run || exit 1
pnpm --filter @efxlab/efx-watercolor build || exit 1
B=packages/efx-watercolor/probe/medium-engine
node $B/run.mjs --gate q2-final-solid-1080 --scenario bristle-tip --brush bristle-solid --size 1080 || exit 1
node $B/run.mjs --gate q2-final-solid-repeat --scenario bristle-tip --brush bristle-solid --size 1080 || exit 1
node $B/run.mjs --gate q2-final-solid-2k --scenario bristle-tip --brush bristle-solid --size 2048 || exit 1
node $B/run.mjs --gate q2-final-solid-2k-repeat --scenario bristle-tip --brush bristle-solid --size 2048 || exit 1
node $B/run.mjs --gate q2-final-round-1080 --scenario bristle-tip --brush bristle-round --size 1080 || exit 1
node $B/run.mjs --gate q2-final-round-2k --scenario bristle-tip --brush bristle-round --size 2048 || exit 1
node $B/run.mjs --gate q2-final-emboss-round --scenario emboss-smooth --brush bristle-round --size 1080 || exit 1
node $B/run.mjs --gate q2-final-feather-round --scenario feather-noise --brush bristle-round --size 1080 || exit 1
node $B/run.mjs --gate q2-final-edge-rim-solid --scenario edge-rim --brush bristle-solid --edge 100 || exit 1
node $B/run.mjs --gate q2-final-edge-rim-round --scenario edge-rim --brush bristle-round --edge 100 || exit 1
node $B/run.mjs --gate neutral-identity || exit 1
node $B/compare.mjs neutral-identity || exit 1
node $B/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 || exit 1
node $B/compare.mjs watercolor-50 || exit 1
node $B/compare.mjs q2-final-round-1080 --other q2pre-bristle-tip-round || exit 1
node $B/compare.mjs q2-final-round-2k --other q2pre-bristle-tip-round-2k || exit 1
node $B/compare.mjs q2-final-emboss-round --other q2pre-emboss-smooth || exit 1
node $B/compare.mjs q2-final-feather-round --other q2pre-feather-noise || exit 1
node $B/compare.mjs q2-final-edge-rim-round --other q2pre-edge-rim-round || exit 1
( node $B/compare.mjs q2-final-solid-1080 --differs-from q2pre-bristle-tip-solid && node -e "const fs=require('node:fs'); const rd=(g)=>JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8')); const a=rd('q2-final-solid-1080'), p=rd('q2pre-bristle-tip-solid'); if (typeof a.digestPigment !== 'string' || typeof p.digestPigment !== 'string') throw new Error('G3: digestPigment missing on a capture'); if (a.digestPigment === p.digestPigment) throw new Error('G3: digestPigment did not differ from pre — --differs-from covers only paper/transparent/white'); console.log('G3 pigment differs: '+a.digestPigment+' vs pre '+p.digestPigment);" && node $B/compare.mjs q2-final-solid-1080 --other q2-final-solid-repeat && node $B/compare.mjs q2-final-solid-2k --other q2-final-solid-2k-repeat ) || ( node $B/run.mjs --gate q2-final-emboss-solid --scenario emboss-smooth --brush bristle-solid --size 1080 && node $B/compare.mjs q2-final-emboss-solid --differs-from q2pre-emboss-solid && node -e "const fs=require('node:fs'); const rd=(g)=>JSON.parse(fs.readFileSync('/tmp/medium-engine/'+g+'.json','utf8')); const a=rd('q2-final-emboss-solid'), p=rd('q2pre-emboss-solid'); if (typeof a.digestPigment !== 'string' || typeof p.digestPigment !== 'string') throw new Error('G3: digestPigment missing on a capture'); if (a.digestPigment === p.digestPigment) throw new Error('G3: digestPigment did not differ from pre (emboss fallback)'); console.log('G3 pigment differs (fallback): '+a.digestPigment+' vs pre '+p.digestPigment);" && node $B/run.mjs --gate q2-final-det-emboss --scenario emboss-smooth --brush bristle-solid --size 1080 && node $B/compare.mjs q2-final-emboss-solid --other q2-final-det-emboss ) || { echo 'G3/G4 failed on BOTH scenes'; exit 1; }
node -e "const fs=require('node:fs'); const B='/tmp/medium-engine/'; const rd=(g)=>JSON.parse(fs.readFileSync(B+g+'.json','utf8')); const pre=rd('q2pre-bristle-tip-solid'); const a=rd('q2-final-solid-1080'); const b=rd('q2-final-solid-2k'); if (pre.digestRelief === a.digestRelief) throw new Error('G2: the solid digestRelief did not move — the response relief is unchanged'); for (const [g,r] of [['1080',a],['2k',b]]) { const s=r.surfacePrecision; if (!s) throw new Error('G2: surfacePrecision absent at '+g); for (const k of ['reliefCoverage','reliefMean','reliefPeak','reliefRoughness']) if (!(s[k] > 0)) throw new Error('G2: '+k+' is not positive at '+g+': '+s[k]); if (!(s.d1MedianUlps >= 4)) throw new Error('PRECISION STOP at '+g+': d1MedianUlps '+s.d1MedianUlps+' is below 4 ulps — STOP and report; do not add a target'); } console.log('G2 positive; precision: d1MedianUlps 1080='+a.surfacePrecision.d1MedianUlps+' 2k='+b.surfacePrecision.d1MedianUlps+' (d2 1080='+a.surfacePrecision.d2MedianUlps+' 2k='+b.surfacePrecision.d2MedianUlps+')');" || exit 1
node -e "const fs=require('node:fs'); const r=JSON.parse(fs.readFileSync('/tmp/medium-engine/q2-final-edge-rim-solid.json','utf8')); const p=r.edgeRimProfiles; if (!p) throw new Error('G5: edgeRimProfiles absent'); const deltas=[]; for (const axis of ['lateral','tip']) for (const [c,l] of [['committedDark','liveDark'],['committedChroma','liveChroma']]) { const A=p[axis][c]||[], L=p[axis][l]||[]; for (let i=0;i<A.length;i+=1) { if (Number.isFinite(A[i]) && Number.isFinite(L[i])) deltas.push(Math.abs(A[i]-L[i])*255); } } if (deltas.length < 8) throw new Error('G5: only '+deltas.length+' paired stations'); deltas.sort((x,y)=>x-y); const idx=Math.min(deltas.length-1, Math.floor(deltas.length*0.95)); const p95=deltas[idx]; if (p95 > 1) throw new Error('G5: live-vs-committed settle p95 '+p95+' exceeds EDGE_POLISH_P95 1'); console.log('G5 parity: p95 '+p95.toFixed(3)+' over '+deltas.length+' paired stations (bar 1)');" || exit 1
node -e "const fs=require('node:fs'); const B='/tmp/medium-engine/'; const rd=(g)=>JSON.parse(fs.readFileSync(B+g+'.json','utf8')); const med=(x,y)=>(x+y)/2; const pre=rd('q2pre-bristle-tip-solid'), pre2=rd('q2pre-bristle-tip-solid-2k'); const p1=rd('q2-final-solid-1080'), p2=rd('q2-final-solid-repeat'), p3=rd('q2-final-solid-2k'), p4=rd('q2-final-solid-2k-repeat'); const rows=[['1080',pre.renderMs,med(p1.renderMs,p2.renderMs),8.3],['2K',pre2.renderMs,med(p3.renderMs,p4.renderMs),16.7]]; for (const [label,preMs,postMs,bar] of rows) { const added=postMs-preMs; console.log('cost '+label+': bake pre='+(label==='1080'?pre.bakeMs:pre2.bakeMs)+' post='+(label==='1080'?med(p1.bakeMs,p2.bakeMs):med(p3.bakeMs,p4.bakeMs))+' ms | render pre='+preMs+' post='+postMs+' ms | added display '+added.toFixed(1)+' ms (bar '+bar+', 16-tap occlusion included)'); if (!(added <= bar)) throw new Error('COST STOP at '+label+': added '+added+' ms is over '+bar+' ms — STOP and report the measured cost before optimising'); } console.log('G6 cost within bar');" || exit 1
test -z "$(git status --porcelain packages/efx-watercolor/probe/medium-engine/baselines)" || { echo 'a committed baseline file was modified — never refresh a baseline in this quick'; exit 1; }
test -f .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md || { echo 'SUMMARY missing'; exit 1; }
grep -q '^status: complete' .planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md || { echo 'SUMMARY must carry status: complete at top level'; exit 1; }
echo 'Task 3 gate matrix green: identity, relief present, differs, determinism, parity, cost all measured; baselines untouched'
    </automated>
  </verify>
  <done>The full package suite exits 0 with the shipped emboss/featherNoise/relief/determinism pins never edited and the package builds; G1 shows every existing-brush capture equal to its pre-change reference field for field and on digestRelief and both committed baselines clean with no refresh; G2 shows the solid digestRelief moved and positive relief statistics at both sizes; G3 shows the study surface differs from the shipped emboss on the paper, transparent and white digests (--differs-from) and on digestPigment (the explicit assertion), primary or recorded fallback; G4 shows repeat renders digest-identical; G5 shows the edge-rim solid settle within EDGE_POLISH_P95 = 1 with its value recorded; G6 shows the added display cost within 8.3 ms at 1080² and 16.7 ms at 2K with the bakeMs/renderMs table and the 16-tap occlusion note recorded; the precision verdict (R16F held with the d1/d2 numbers, or the STOP state with no target added) is recorded; the SUMMARY carries status: complete, the constants, the mixed-sheet acceptance, the restore() stale-flag gap and the Studio UAT row human_needed; no committed baseline was refreshed and probe.bundle.js was never staged.</done>
  <reversibility rating="reversible">Reporting plus a brush-strict, lazily compiled gather variant with calibrated constants; a revert restores the shipped gather, and no data format changed.</reversibility>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| probe captures to committed baselines | run.mjs writes /tmp/medium-engine only; a committed baseline is read-only for this quick. |
| brush identity to law selection | The brush id selects the gather tooth gate and the sheet flag; both are internal compile/stroke-time values, never user text. |
| paper asset to shader | The bundled document paper channel (RGBA8 g) feeds the tooth gate and the burial — repo-owned bytes at a fixed size. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261206-dui-01 | Tampering | committed baselines under probe/medium-engine/baselines | high | mitigate | Identity is enforced against read-only committed baselines plus q2pre same-session captures; Task 1 and Task 3 verify commands fail if git status shows any baseline file modified, and no refresh path is authorized in this quick. |
| T-261206-dui-02 | Tampering | probe gate names vs committed names | medium | mitigate | Pre-change and final captures use the q2pre-* / q2-final-* namespaces, so a same-session compare can never alias a committed baseline (compare resolves committed names first). |
| T-261206-dui-03 | Elevation of privilege | surface flag scope | low | accept | The sticky flag only widens the display law on a sheet the artist already marked with a bristle-solid stroke; clear/resetSheet drop it and SheetSnapshot carries it (D-1 acceptance, mixed sheets re-light whole). |
| T-261206-dui-SC | Tampering | npm/pip/cargo installs | high | accept | No package-manager installs occur; package.json files are untouched and dist is rebuilt from workspace sources. |
</threat_model>

<verification>
1. `pnpm --filter @efxlab/efx-watercolor exec vitest run` — fully green, with emboss/featherNoise/relief/determinism pins never edited.
2. Neutral byte-identity: displayFS and displayLayerFS unchanged (pinned); the new surface pins green.
3. G1: q2-final round (1080/2K), emboss-smooth and feather-noise captures equal their q2pre references field for field and on digestRelief; neutral-identity and watercolor-50 match committed baselines with no refresh.
4. G2: solid digestRelief differs from pre; surfacePrecision relief statistics positive at 1080² and 2K.
5. G3: solid capture differs from the shipped emboss rendering on the paper, transparent and white digests (--differs-from) AND on digestPigment (the explicit assertion, since --differs-from never compares it; primary bristle-tip or the recorded invariant-free emboss fallback).
6. G4: repeat solid renders are digest-identical at 1080² and 2K.
7. G5: edge-rim solid live-vs-committed settle p95 at or below EDGE_POLISH_P95 = 1, value recorded.
8. G6: added display cost at or below 8.3 ms at 1080² and 16.7 ms at 2K from bakeMs/renderMs deltas, with the 16-tap occlusion included; over budget STOPs before any optimisation.
9. Precision verdict recorded using the RESEARCH D normalization (|d1| = |h(x+1) − h(x−1)| / 2, |d2| = |h(x+2) − h(x−2)| / 4) — R16F held with numbers, or STOP with no target added.
10. SUMMARY written with status: complete, constants, cost numbers, the restore() stale-flag gap and the Studio UAT row human_needed.
</verification>

<success_criteria>
- A sheet's first bristle-solid stroke marks it; the whole sheet renders the study surface law; the flag rides SheetSnapshot and clear/resetSheet drop it (D-1).
- Existing brushes are byte-identical at the gate level (display pins, identity baselines, q2pre --other equality including digestRelief) — the relief target and its writers were never touched (D-2).
- The Solid Bristle gather reads paper.g as its tooth (brush-strict) and the display buries the lit relief with the study's paperAt law (D-3).
- The study constants are baked with the document light; no new slider, light, target or tip change (D-4, D-5).
- R16F holds by measurement (d1MedianUlps at or above 4 at both sizes) or the STOP state is reported with no target added (D-2).
- Cost is measured within the sub-frame bar with the 8-way occlusion included in the measured display delta (D-6).
- Every gate G1–G6 has a measured value in the SUMMARY; the Studio UAT row is explicitly human_needed; nothing was pushed; no committed baseline was refreshed.
</success_criteria>

<output>
Create `.planning/quick/261206-dui-v2-2-0-in-milestone-solid-bristle-q2-rel/261206-dui-SUMMARY.md` when done
</output>
