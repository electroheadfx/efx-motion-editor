---
phase: 261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/bristles.test.ts
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md
autonomous: true
requirements:
  - pep-01
  - pep-02
  - pep-03
  - pep-04
  - pep-05
  - pep-06
  - pep-07
estimate:
  tokens: 24000
  raw_tokens: 48000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "makeBristles (§4.2) narrows ONLY the two coloured run-reflectance bands: 18 % of runs dark m = 0.94 + rng() * 0.05 (0.94–0.99, was 0.8 + rng() * 0.12), 12 % light m = 1.02 + rng() * 0.04 (1.02–1.06, was 1.04 + rng() * 0.08); the neutral else band 0.96 + rng() * 0.08 (0.96–1.04), the pick thresholds 0.18 / 0.3, the ±4 % per-fibre jitter (valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)) and the exact RNG draw order/count (6 per run header — one multiplier draw in all three bands — 8 per bristle) are unchanged; the doc comment above makeBristles states 0.94–0.99 / 1.02–1.06."
    - "bristles.test.ts pins the new bands through scripted headers (dark m in [0.94, 0.99), light m in [1.02, 1.06), thresholds 0.1799 / 0.18 / 0.2999 / 0.3, neutral band 0.96–1.04, the ±4 % jitter on top of the narrowed multiplier, the same draw count 4 * 6 + 40 * 8 in all three bands) and a geometry-neutrality pin (identical tail stream across dark / light / neutral → identical geometry slots 0,1,2,3,4,6,7 for all 40 bristles and identical draw counts; only slot 5 differs, in the first run); the existing draw-count and constant-stream pins (m = 1.0, 0.98) stay green."
    - "No other law moves: Engine.beginBristles level = -Math.log(vj) via LEVEL_COEFFS, the shaders carrier refill float level = -log(state.w), the geometry fields, the relief/coverage path, probe.ts and harness.test.ts are untouched (no edits to Engine.ts, shaders.ts, probe.ts, harness.test.ts, scattering.test.ts)."
    - "The tooth-burial probe capture after the change: digestRelief and digestPaper equal the pre-change baseline; every row's pass verdict equals the baseline (row7 / row10 / row11 / row12 true, rows 2-6 and row9 false as at HEAD, row1 / row8 have no pass field); row12.pass true; only the paint-colour digests differ — digestPigment, digestWhite, digestTransparent and row7.reliefReplaceZero.transparentDigest / pigmentDigest / screenDigest / inkADigest / inkBDigest (plus any row8 screen diagnostics and any tiny pickup drift through the samePaint gate — recorded, not failed)."
    - "The four live UAT rows are recorded PENDING in the SUMMARY: single Medium strokes on white paper (Gouache, Acrylic, Impasto hard) show no dark ribbon inside the stroke, only subtle ±4 % fibre texture; repaint over a stroke that showed bands adds no band; the bristle-streak look is otherwise unchanged (no flat plastic stroke); replay / re-render identical."
    - "Gates green: package vitest run; app vitest run; app tsc --noEmit; the tooth-burial probe re-captured and passing the allowlist diff gate; the narrowed bands noted in efx-paint-solid-bristle (spike-findings sources untouched)."
  artifacts:
    - "packages/efx-watercolor/src/playground/bristles.ts (makeBristles: m = 0.94 + rng() * 0.05 dark / m = 1.02 + rng() * 0.04 light / else 0.96 + rng() * 0.08 unchanged; doc comment 0.94–0.99 / 1.02–1.06)"
    - "packages/efx-watercolor/src/playground/bristles.test.ts (narrowed-band pins, boundaries, per-fibre jitter, draw count across bands, geometry-neutrality, source literal pins)"
    - ".claude/skills/efx-paint-solid-bristle/SKILL.md + references/surface-law.md + references/verification-gates.md + references/seams-and-files.md (§4.2 run value-jitter bands note)"
    - ".planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md (re-baselined pigment digests, gates, four UAT rows PENDING)"
  key_links:
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "makeBristles valueJitter (data[base+5]) feeds beginBristles' level = -Math.log(vj) flat-absorbance offset through LEVEL_COEFFS — untouched consumer, now fed the narrowed ranges"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "the tooth-burial scene's bristle strokes call makeBristles through the engine; digestPigment / digestWhite / digestTransparent + row7 paint/ink digests re-baseline while digestRelief / digestPaper and the row verdicts stay"
    - from: packages/efx-watercolor/src/playground/bristles.test.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "scripted-header band pins + source literal pins hold the new literals"
---

<objective>
Quick 261223-pep (milestone v2.2.1): soften the §4.2 bristle run value-jitter — no more dark bands inside a Medium stroke. The artist reported (2026-12-23) that a single Medium stroke shows a darker ribbon ~15–25 px wide (sometimes none, sometimes two) and repainting hides or adds them. The cause is the §4.2 run value-jitter in `makeBristles` (packages/efx-watercolor/src/playground/bristles.ts): 18 % of runs pick a dark reflectance multiplier (0.80–0.92) and 12 % a light one (1.04–1.12). Narrow the two coloured bands to 0.94–0.99 (dark) and 1.02–1.06 (light); the neutral band (0.96–1.04), the pick thresholds (0.18 / 0.3), the ±4 % per-fibre jitter and the exact RNG draw order/count stay unchanged. Update the doc comment above `makeBristles`, add pins for the new ranges, re-baseline the tooth-burial probe pigments (T-based readings expected unchanged), note the narrowed bands in the efx-paint-solid-bristle skill, and record the four live UAT rows PENDING.

Purpose: remove the visible dark ribbon inside a single Medium stroke while keeping the bristle-streak look (the ±4 % fibre texture and every other law untouched).

Output: two narrowed literals + doc comment in makeBristles, new scripted pins in bristles.test.ts (ranges, boundaries, jitter, draw count, geometry-neutrality, source literals), a re-baselined tooth-burial capture (paint digests recorded, T digests + row verdicts unchanged), four skill doc updates, gates green, and the four live UAT rows recorded PENDING in the SUMMARY.

Scope boundary (do NOT touch): `Engine.ts` (incl. its historical comment ~5524-5525 that names the old 0.80–0.92 measurement), `shaders.ts` (`float level = -log(state.w);` carrier refill), `scattering.test.ts` (level pins), `probe.ts`, `harness.test.ts`, `run.mjs`, `compare.mjs`, any other law, any other preset/default. The standalone study sources in `.claude/skills/spike-findings-efx-motion-editor/**` hold the original study values and are historical copies — never edit them.

Requirement map:
- pep-01: narrow the two coloured §4.2 run value-jitter bands in makeBristles + doc comment (Task 1)
- pep-02: pins for the new ranges, boundaries, ±4 % jitter, draw count, geometry-neutrality, source literals (Task 1)
- pep-03: geometry / T field / coverage unchanged — same draws, paint colour only (Tasks 1 + 2)
- pep-04: tooth-burial probe re-baselined — T digests + row verdicts unchanged, pigment digests recorded (Task 2 + Task 3)
- pep-05: skill docs note the narrowed bands in efx-paint-solid-bristle, spike-findings untouched (Task 2)
- pep-06: gates green — package vitest, app tsc, app vitest, probe re-captured and passing (Task 3)
- pep-07: four live UAT rows recorded PENDING in the SUMMARY (Task 3)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/bristles.test.ts

Anchor spot-check at HEAD c2f7a1588 (verified during planning — line numbers may drift by a few lines; grep the exact identifier to relocate):

- packages/efx-watercolor/src/playground/bristles.ts: doc comment block 1123-1132; the band line to change is 1126 ` *  - 18 % of runs are 0.80–0.92 (dark fibres), 12 % 1.04–1.12 (light),` (en-dash characters); `export function makeBristles(count: number, rng: () => number): BristleSet` at 1133; the run header loop 1138-1148: `const run = 3 + Math.floor(rng() * 14);` (1140), `const d = 0.75 + rng() * 0.6;` (1141), `const f = (rng() - 0.5) * 0.16;` (1142), `const p = 0.88 + rng() * 0.12;` (1143), `const valuePick = rng();` (1144), `if (valuePick < 0.18) m = 0.8 + rng() * 0.12;` (1146, CHANGE to `m = 0.94 + rng() * 0.05`), `else if (valuePick < 0.3) m = 1.04 + rng() * 0.08;` (1147, CHANGE to `m = 1.02 + rng() * 0.04`), `else m = 0.96 + rng() * 0.08;` (1148, UNCHANGED). Per-bristle loop 1149-1179: `const valueJitter = m * (1 + (rng() * 2 - 1) * 0.04);` (1169), `data[base + 5] = valueJitter;` (1176). Draw order per run header: run, d, f, p, valuePick, m (one m draw in every band); per bristle: across, radiusScale, touchReach (two draws rng()*rng()), loadRate, initialLoad, seed, valueJitter — 6 + 8. Nothing else in the file changes.
- packages/efx-watercolor/src/playground/Engine.ts: `private beginBristles(radiusValue: number)` 5484-5553 (UNTOUCHED): reads `set.data[base + 5]!` as `vj` (5517) and computes `const level = -Math.log(vj);` (5529) added through `LEVEL_COEFFS` into the pigment coefficient arrays a/b; `c.set([... , vj], ...)` (5541) uploads state.w = valueJitter. Comment 5523-5526 carries the 2026-11-22 historical measurement "0.80–0.92 on 18 % of runs" — historical note, OUT OF SCOPE (leave untouched).
- packages/efx-watercolor/src/playground/shaders.ts: 1060 `float level = -log(state.w);` — the carrier refill target (UNTOUCHED). samePaint cosine gate at 1026-1036 (pickup) — untouched law; a tiny pickup drift driven by the changed paint colour is possible and is recorded, not failed.
- packages/efx-watercolor/src/playground/bristles.test.ts: helpers `mulberry32` (58), `shifted` (70), `constant` (82), `clampEdge` (102), `expectContains` (93), `expectNotContains` (97), `SOURCE` (53); describe 'makeBristles — a pure function of the seeded stream' 128-171 (draw-count test 143-159: `constant(0)` → dark pick 0, `constant(0.5)` → neutral, `constant(0.999)` → neutral; asserts `14 * 6 + 40 * 8`, `4 * 6 + 40 * 8`, `3 * 6 + 40 * 8`; clipped-run test 161-170); describe 'makeBristles — the run structure (§4.2)' 173-268 (`shares one run multiplier in valueJitter, within ±4 %` 197-211 with header `[0.5, 0.5, 0.5, 0.5, 0.5, 0.5]` + `mulberry32(21)` tail; `pins the exact law on a constant stream` 213-229 expecting `data[5]` ≈ 1.0; `spans the documented per-bristle bands` 231-247; `is monotone...` 249-267); describe 'the 8-float stride and the field order' 270-310 (`preserves the header call order` 289-309: header `[0.5, 0.75, 0.25, 0.5, 0.5, 0.25]` → neutral pick → m = 0.98, expects `data[5]` ≈ 0.98); describe 'the determinism contract in source' 312-334 (not-contains pins: 'Math.random(', 'Date.now(', 'performance.now(', 'new Date(', "from './Engine'", "from './shaders'"). The `constant(0.5)` and header-order pins are neutral-band pins and stay green untouched; the `constant(0)` stream exercises the dark branch (valuePick 0).
- Test mechanics to reuse: a scripted header array of six draws `[run, d, f, p, valuePick, mDraw]` with a constant 0.5 tail gives run length `3 + Math.floor(0.5 * 14) = 10` (bristles 0..9), and per-bristle valueJitter = `m * (1 + (0.5 * 2 - 1) * 0.04) = m` exactly — so `set.data[k * 8 + 5]` for k in 0..9 reads the run multiplier m directly. Later headers on a constant 0.5 tail are neutral (m = 1.0).
- packages/efx-watercolor/probe/medium-engine/probe.ts: tooth-burial scenario runs its own rows; row7 13866-13924 (`reliefReplaceZero` digests 13870-13879, paperTint, pass = T-based tint drift); row8 screen-luma diagnostics (`corrScreenPaperLuma` etc., no pass field — may drift, recorded); report digests 16103-16109 (`digestPaper`, `digestTransparent`, `digestWhite`, `digestPigment`, `digestRelief` = FNV-1a over the full-sheet HALF_FLOAT_R relief bytes); capture written to /tmp/medium-engine/tooth-burial.json; run.mjs defaults tooth-burial size to 1024 (run.mjs ~597); headless Chrome WebGL2, the run takes several minutes. `harness.test.ts` pins probe source literals for rows 1-12 but nothing about value jitter. No committed tooth-burial baseline exists in `probe/medium-engine/baselines/` (neutral-identity baseline uses the watercolor 'round' brush — no bristles — unaffected).
- Pre-change baseline capture (the clean tree at HEAD c2f7a1588; `/tmp/medium-engine/tooth-burial.json` currently holds it): digestPaper c9084134, digestTransparent 215d0eb4, digestWhite 8ad7deed, digestPigment 0dbdefdf, digestRelief 4c8e3431; row pass: row2-6 false, row7 true, row9 false, row10 true, row11 true, row12 true, row1 and row8 have no pass field; row7.reliefReplaceZero: transparentDigest 64bcab7c, pigmentDigest 25f3819a, screenDigest 69550c4d, reliefDigest 43732e61, inkADigest 4eab6a78, inkBDigest 5d7a9c58, coverDigest 0dca3073, markerDigest 9f15c5dd. Rows 2-6 and row 9 are FALSE at HEAD (pre-existing calibration residuals recorded in the 261222-fhh SUMMARY) — "rows 1-11 keep passing" means their verdicts and readings stay identical to the baseline, not that they turn true.
- Expected diff surface after the change: digestPigment, digestWhite, digestTransparent, row7.reliefReplaceZero.{transparentDigest, pigmentDigest, screenDigest, inkADigest, inkBDigest} (paint colour; inkA/inkB are the carrier coefficient targets holding the level offset), and row8.* screen diagnostics. Everything else — digestRelief, digestPaper, all row numeric readings and pass verdicts, row7.reliefReplaceZero.{reliefDigest, coverDigest, markerDigest}, row9-12 T-target digests, row11.layerParity, row11.replay, row12.control/replay, paperSwatch/paperSheet digests — must be byte-identical to the baseline. There is NO `digestCoverage` key in the capture; the coverage-related digests are row7.reliefReplaceZero.coverDigest / markerDigest and the T digest digestRelief.
- Skill docs (no existing value-jitter mention in the efx-paint-solid-bristle skill): .claude/skills/efx-paint-solid-bristle/SKILL.md — description line 3 (long single line: add the narrowed bands phrase + keywords before "Load before touching..."), body water-dilution paragraph 31-36 (append a short §4.2 note after it), routing table line 26 (surface law row — optionally mention the §4.2 bands); references/surface-law.md ends at 251 after the water-dilution paragraph (append a new bold paragraph); references/verification-gates.md 208 lines, last bullet is "Surface routing counts stay pinned" at 205-208 (insert the new bullet before it, after the water-dilution bullet 179-204); references/seams-and-files.md 13 lines — append a new table row at the end (after the Medium Settings sheet row, line 13).

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root (pnpm is `pnpm --dir <pkg> ...`; never npm).
- Never start the dev server. Never run vitest in watch mode — always `vitest run`.
- Max 3 tasks per quick plan; commits are owned by the orchestrator (do not commit yourself).
- No fenced code blocks inside `<action>`; describe identifiers/signatures/behavior in prose. Comment-text discipline: never write into a source comment a token a nearby test pin forbids verbatim (the bristles.ts not-contains pins are listed above; the band doc comment line uses en-dash ranges like the existing comment).
- Update literals to the exact new source, never loosen or delete an assertion.
- Baseline first: BEFORE any edit, copy the HEAD tooth-burial capture to /tmp/medium-engine/tooth-burial-pep-baseline.json (verify its digests match the values above; if absent or mismatched, run the probe once on the untouched tree first). The probe is slow (several minutes) — never re-run it unnecessarily.
- Record every UAT row as PENDING in the SUMMARY (no done before live UAT). Pre-existing unrelated app test failures may remain; every test touched by this plan must pass.
- The change is two literals + one comment line: the narrowed bands bring the dark multiplier close to 1 (0.94–0.99 vs 0.80–0.92), so the visible dark ribbon inside a stroke softens while the neutral ±4 % fibre texture and all geometry stay identical.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: narrow the two coloured §4.2 run value-jitter bands in makeBristles + doc comment + new scripted pins</name>
  <files>
    packages/efx-watercolor/src/playground/bristles.ts,
    packages/efx-watercolor/src/playground/bristles.test.ts
  </files>
  <behavior>
    - Dark band: 18 % of runs (valuePick < 0.18) m = 0.94 + rng() * 0.05 → m in [0.94, 0.99); old literal 0.8 + rng() * 0.12 absent from the source.
    - Light band: 12 % of runs (valuePick in [0.18, 0.3)) m = 1.02 + rng() * 0.04 → m in [1.02, 1.06); old literal 1.04 + rng() * 0.08 absent from the source.
    - Thresholds unchanged: pick 0.1799 → dark (m = 0.94 + 0.5 * 0.05 = 0.965 with mDraw 0.5), pick 0.18 → light (1.02 + 0.5 * 0.04 = 1.04), pick 0.2999 → light (1.04), pick 0.3 → neutral (0.96 + 0.5 * 0.08 = 1.0); neutral endpoints mDraw 0 → 0.96 and mDraw 0.999 → 0.96 + 0.999 * 0.08 (in [0.96, 1.04)).
    - Per-fibre ±4 % jitter still multiplies the narrowed multiplier: dark pick 0.05, mDraw 0.5 (m = 0.965) with constant 0 tail → valueJitter ≈ 0.965 * 0.96 = 0.9264; constant 0.999 tail → 0.965 * (1 + (0.999 * 2 - 1) * 0.04) ≈ 1.00352.
    - Draw count unchanged across all three bands: a scripted header + constant 0.5 tail consumes 4 * 6 + 40 * 8 = 344 draws for makeBristles(40) whether the pick is dark (0.05), light (0.2) or neutral (0.5) — exactly one multiplier draw per header in every band.
    - Geometry-neutral: three streams sharing the same mulberry32(21) tail and the same mDraw 0.5, differing only in the valuePick slot (0.05 / 0.2 / 0.5), produce identical geometry slots 0,1,2,3,4,6,7 for all 40 bristles and identical draw counts; slot 5 is identical for bristles 10..39 and differs for bristles 0..9 (dark < neutral < light) — same draws, same geometry, only the reflectance multiplier (paint colour) moves.
    - Source pins: the three band literals exist verbatim; the doc comment line states 0.94–0.99 / 1.02–1.06; the neutral literal and the thresholds 0.18 / 0.3 remain.
    - The existing pins stay green: draw counts with constant(0) / constant(0.5) / constant(0.999), the constant-stream m = 1.0 and m = 0.98 pins, the ±4 % sharing test, scattering.test.ts level pins.
  </behavior>
  <action>
Step 0 (BEFORE any edit — the tree is clean at HEAD c2f7a1588): snapshot the pre-change tooth-burial baseline. The file /tmp/medium-engine/tooth-burial.json currently holds the HEAD capture; verify its values match the recorded HEAD digests (digestPaper c9084134, digestTransparent 215d0eb4, digestWhite 8ad7deed, digestPigment 0dbdefdf, digestRelief 4c8e3431; row pass: row2-6 false, row7 true, row9 false, row10 true, row11 true, row12 true). If the file is missing or any value differs, first run `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` at the untouched tree (headless Chrome, several minutes), then copy the capture to /tmp/medium-engine/tooth-burial-pep-baseline.json. If the values match, copy directly (`cp /tmp/medium-engine/tooth-burial.json /tmp/medium-engine/tooth-burial-pep-baseline.json`). Do not edit anything before the baseline copy exists.

1. RED-first pins in packages/efx-watercolor/src/playground/bristles.test.ts. Add a new describe block `'makeBristles — the narrowed §4.2 run value-jitter bands (quick 261223-pep)'` after the run-structure describe (which ends at line 268) — or extend the existing run-structure describe; keep the existing tests byte-unchanged. Use the scripted-header pattern already in the file (header array of six draws `[0.5, 0.5, 0.5, 0.5, valuePick, mDraw]`, reader returning header draws in order then 0.5 constantly → run length 10, per-bristle jitter factor 1.0, so `set.data[k * 8 + 5]` for k in 0..9 equals m; later headers on the constant 0.5 tail are neutral). Pin:
   a. dark band: pick 0.05 with mDraw 0 → 0.94, mDraw 0.5 → 0.965, mDraw 0.999 → 0.94 + 0.999 * 0.05; every bristle k in 0..9 reads that m (toBeCloseTo, 6); assert the value is >= 0.94 - 1e-9 and < 0.99; `expectNotContains(SOURCE, '0.8 + rng() * 0.12')`.
   b. light band: pick 0.2 with mDraw 0 → 1.02, mDraw 0.5 → 1.04, mDraw 0.999 → 1.02 + 0.999 * 0.04; every bristle k in 0..9; assert >= 1.02 - 1e-9 and < 1.06; `expectNotContains(SOURCE, '1.04 + rng() * 0.08')`.
   c. boundaries + neutral band: with mDraw 0.5, pick 0.1799 → 0.965 (dark), pick 0.18 → 1.04 (light), pick 0.2999 → 1.04 (light), pick 0.3 → 1.0 (neutral); neutral endpoints pick 0.5: mDraw 0 → 0.96 and mDraw 0.999 → 0.96 + 0.999 * 0.08 (assert < 1.04).
   d. per-fibre ±4 % jitter: header pick 0.05, mDraw 0.5 (m = 0.965) with constant(0) tail → data[5] ≈ 0.965 * 0.96 = 0.9264; with constant(0.999) tail → data[5] ≈ 0.965 * (1 + (0.999 * 2 - 1) * 0.04) (toBeCloseTo, 6).
   e. draw count across bands: three counting streams (scripted header with pick 0.05 / 0.2 / 0.5 and mDraw 0.5, then a counted constant 0.5 tail) → makeBristles(40, rng) consumes exactly 4 * 6 + 40 * 8 = 344 draws in each of the three bands.
   f. geometry-neutral: three streams with header pick 0.05 / 0.2 / 0.5, same mDraw 0.5, same fresh mulberry32(21) tail, each wrapped by a draw counter → makeBristles(40) each; assert the three draw counts are equal; for every bristle i in 0..39 and every geometry slot s in [0, 1, 2, 3, 4, 6, 7] both coloured sets equal the neutral set exactly (toBe); for bristles 0..9 slot 5 satisfies dark < neutral < light (and dark ≈ neutral * 0.965, light ≈ neutral * 1.04, toBeCloseTo 5); for bristles 10..39 slot 5 is identical across the three sets.
   g. source literals: `expectContains(SOURCE, 'if (valuePick < 0.18) m = 0.94 + rng() * 0.05;')`, `expectContains(SOURCE, 'else if (valuePick < 0.3) m = 1.02 + rng() * 0.04;')`, `expectContains(SOURCE, 'else m = 0.96 + rng() * 0.08;')`, `expectContains(SOURCE, '18 % of runs are 0.94–0.99 (dark fibres), 12 % 1.02–1.06 (light),')` (en-dash characters, exactly as in the doc comment you will write in step 2). Put these with the existing source-contract describe or inside the new describe.
   Run `pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts` and observe the new pins fail against the unchanged bristles.ts (RED: dark reads 0.86 / light reads 1.08 at mDraw 0.5, source literals missing).

2. packages/efx-watercolor/src/playground/bristles.ts — exactly three lines:
   a. doc comment line 1126: ` *  - 18 % of runs are 0.80–0.92 (dark fibres), 12 % 1.04–1.12 (light),` becomes ` *  - 18 % of runs are 0.94–0.99 (dark fibres), 12 % 1.02–1.06 (light),` (leave the surrounding comment lines untouched).
   b. line 1146: `if (valuePick < 0.18) m = 0.8 + rng() * 0.12;` becomes `if (valuePick < 0.18) m = 0.94 + rng() * 0.05;`.
   c. line 1147: `else if (valuePick < 0.3) m = 1.04 + rng() * 0.08;` becomes `else if (valuePick < 0.3) m = 1.02 + rng() * 0.04;`.
   Leave line 1148 `else m = 0.96 + rng() * 0.08;`, the thresholds 0.18 / 0.3, the `valuePick = rng()` draw, the per-bristle `valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)` and everything else in the file untouched. Do NOT touch Engine.ts (including the historical 0.80–0.92 comment at ~5524-5525), shaders.ts, scattering.test.ts, probe.ts, harness.test.ts or run.mjs.

3. Run the targeted tests to GREEN: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts src/playground/scattering.test.ts` (scattering.test.ts pins `const level = -Math.log(vj);` and `float level = -log(state.w);` — it must stay green untouched).
  </action>
  <verify>
    <automated>test -f /tmp/medium-engine/tooth-burial-pep-baseline.json && pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts src/playground/scattering.test.ts</automated>
  </verify>
  <done>
    makeBristles narrows only the two coloured bands (dark m = 0.94 + rng() * 0.05 in [0.94, 0.99), light m = 1.02 + rng() * 0.04 in [1.02, 1.06)), neutral 0.96 + rng() * 0.08 unchanged, thresholds / draw order / ±4 % jitter unchanged, doc comment states 0.94–0.99 / 1.02–1.06; bristles.test.ts pins the ranges, boundaries, jitter, draw count across bands, geometry-neutrality and the source literals; the existing draw-count and constant-stream pins stay green; the pre-change tooth-burial baseline copy exists at /tmp/medium-engine/tooth-burial-pep-baseline.json; the targeted tests pass.
  </done>
</task>

<task type="auto">
  <name>Task 2: re-baseline the tooth-burial probe capture (T unchanged, pigment digests only) + skill docs note</name>
  <files>
    .claude/skills/efx-paint-solid-bristle/SKILL.md,
    .claude/skills/efx-paint-solid-bristle/references/surface-law.md,
    .claude/skills/efx-paint-solid-bristle/references/verification-gates.md,
    .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  </files>
  <behavior>
    - Post-change tooth-burial capture: digestRelief and digestPaper equal the baseline; every row pass verdict equals the baseline; row12.pass true; every leaf outside the paint allowlist (digestPigment, digestWhite, digestTransparent, row7.reliefReplaceZero.{transparentDigest, pigmentDigest, screenDigest, inkADigest, inkBDigest}, row8.*) is identical to the baseline.
    - digestPigment, digestWhite and digestTransparent all differ from the baseline (the narrowed paint colour reaches the real engine through the shipped adapter strokes); the changed paths and old → new values are printed for the SUMMARY.
    - Any row8 screen diagnostics change and any tiny samePaint pickup drift are printed and recorded as evidence, not treated as failures; an unexpected diff (T digest, row numeric reading, verdict) is diagnosed, never silenced by editing thresholds or the law.
    - Skill docs in efx-paint-solid-bristle record the narrowed §4.2 run value-jitter bands, the unchanged thresholds / ±4 % jitter / draw order, the paint-only nature (geometry / T / coverage identical), the probe re-baseline and the four live UAT rows PENDING; spike-findings sources untouched.
  </behavior>
  <action>
1. Run the post-change tooth-burial probe from the repo checkout root: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (headless Chrome WebGL2, default 1024 sheet, several minutes; writes /tmp/medium-engine/tooth-burial.json).
2. Diff it against /tmp/medium-engine/tooth-burial-pep-baseline.json with the node script in the verify block. It walks the capture, hard-fails on any changed leaf outside the paint allowlist (digestPigment, digestWhite, digestTransparent, row7.reliefReplaceZero.{transparentDigest, pigmentDigest, screenDigest, inkADigest, inkBDigest}, row8.*), requires all three top-level pigment digests to differ from the baseline, requires row12.pass === true, and prints every changed path with old → new values. Read the output: the expected picture is the five top-level digests (digestRelief and digestPaper equal, digestPigment / digestWhite / digestTransparent re-baselined), the row7 colour digests changed, every row verdict equal to the baseline (row7 / row10 / row11 / row12 true; rows 2-6 and row9 false, pre-existing; row1 / row8 no pass field), row12.pass true, and possibly row8 screen diagnostics drift (recorded, not a failure). If the script reports an unexpected diff: a T/geometry reading changing means the change leaked beyond paint colour (check the draws in makeBristles were untouched — same 6 + 8 order); a row verdict flip must be investigated and reported; a tiny numeric drift through the samePaint pickup gate is recorded as evidence, not chased — never edit thresholds, never re-tune the bands to force a match. Keep the printed old → new digest values for the SUMMARY (Task 3 also re-reads both JSON files).
3. Skill docs — note the narrowed §4.2 run value-jitter bands in .claude/skills/efx-paint-solid-bristle only (never .claude/skills/spike-findings-efx-motion-editor/**):
   a. references/surface-law.md — append a new bold paragraph after the water-dilution paragraph (file ends at line 251), in the existing style: "**The §4.2 run value-jitter bands (quick 261223-pep).**" — makeBristles narrows only the two coloured run-reflectance bands: 18 % of runs dark m = 0.94 + rng() * 0.05 (0.94–0.99, was 0.80–0.92), 12 % light m = 1.02 + rng() * 0.04 (1.02–1.06, was 1.04–1.12); the neutral else band m = 0.96 + rng() * 0.08 (0.96–1.04), the value-pick thresholds 0.18 / 0.3, the ±4 % per-fibre jitter (valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)) and the exact RNG draw order/count (6 per run header — one multiplier draw in all three bands — 8 per bristle) are unchanged. Only the reflectance multiplier moves: the bristle geometry is identical (same draws) and the T field (thickness) / coverage are unchanged; Engine.beginBristles still applies the multiplier as the flat absorbance offset level = -Math.log(vj) through LEVEL_COEFFS, shaders.ts carrier refill float level = -log(state.w) untouched. Pinned in bristles.test.ts (scripted-header band ranges + boundaries, per-fibre jitter, draw count, geometry-neutrality across bands, source literals). Probe tooth-burial: digestRelief / digestPaper and every row verdict unchanged; pigment digests (digestPigment, digestWhite, digestTransparent, row7.reliefReplaceZero pigment / ink digests) re-baselined; row8 screen diagnostics recorded. The standalone study sources in spike-findings-efx-motion-editor keep the original study values (historical copies — never edit).
   b. references/verification-gates.md — insert a new bullet before the final "Surface routing counts stay pinned" bullet (lines 205-208), after the water-dilution bullet: "- §4.2 run value-jitter bands (quick 261223-pep; live UAT rows PENDING): `pnpm --dir packages/efx-watercolor exec vitest run src/playground/bristles.test.ts src/playground/scattering.test.ts` — dark 18 % of runs m = 0.94 + rng() * 0.05 (0.94–0.99), light 12 % m = 1.02 + rng() * 0.04 (1.02–1.06), neutral else m = 0.96 + rng() * 0.08 (0.96–1.04) unchanged; pick thresholds 0.18 / 0.3, ±4 % fibre jitter, 6 header draws (one multiplier draw in every band) + 8 per-bristle draws; geometry slots identical across bands (same draws → same T field); the constant-stream pins m = 1.0 / 0.98 and the const level = -Math.log(vj) / float level = -log(state.w) flat-absorbance pins in scattering.test.ts. Probe gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — digestRelief / digestPaper and every row verdict unchanged from the pre-change capture (rows 2-6 and 9 were already false; row 7 / 10 / 11 / 12 true; row 12.pass true), digestPigment / digestWhite / digestTransparent + row7.reliefReplaceZero paint / ink digests re-baselined (recorded in the pep SUMMARY), any row 8 screen / samePaint pickup drift recorded not failed. Live UAT rows PENDING: single Medium strokes on white paper (Gouache, Acrylic, Impasto hard) → no dark ribbon inside the stroke, only subtle ±4 % fibre texture; repaint over a stroke that showed bands → no band appears; bristle-streak look unchanged (no flat plastic stroke); replay / re-render identical.".
   c. SKILL.md — line 3 description: before the closing "Load before touching..." sentence add the phrase "the §4.2 run value-jitter bands (quick 261223-pep: makeBristles dark 18 % 0.94–0.99, light 12 % 1.02–1.06, neutral 0.96–1.04 unchanged, thresholds / ±4 % jitter / 6 + 8 draw order unchanged, paint colour only — geometry / T / coverage identical, probe tooth-burial pigment digests re-baselined)" and add the keywords "§4.2, value jitter, valueJitter, run value-jitter, run multiplier, makeBristles, dark band, light band, value-jitter bands" to the keyword list. After the water-dilution paragraph (lines 31-36) add a short paragraph: "The §4.2 run value-jitter bands (quick 261223-pep): `makeBristles` narrows only the two coloured run-reflectance bands — dark 18 % of runs 0.94–0.99 (was 0.80–0.92), light 12 % 1.02–1.06 (was 1.04–1.12); neutral 0.96–1.04, thresholds 0.18 / 0.3, ±4 % fibre jitter and the 6 + 8 draw order unchanged — so the dark ribbon inside a Medium stroke softens while geometry / T / coverage stay identical (paint colour only); probe tooth-burial pigment digests re-baselined; details in `references/surface-law.md` and `references/verification-gates.md`." Optionally add the §4.2 bands phrase to the surface-law routing row (line 26).
   d. references/seams-and-files.md — append a new table row at the end of the table (after the Medium Settings sheet row, line 13): "| §4.2 run value-jitter bands (quick 261223-pep) | `bristles.ts` (`makeBristles`: dark 18 % `m = 0.94 + rng() * 0.05`, light 12 % `m = 1.02 + rng() * 0.04`, neutral `else` `0.96 + rng() * 0.08`; thresholds 0.18 / 0.3; `valueJitter = m * (1 + (rng() * 2 - 1) * 0.04)`), `Engine.ts` (`beginBristles`: `const level = -Math.log(vj)` through `LEVEL_COEFFS` — untouched), `shaders.ts` (`float level = -log(state.w);` — untouched), `bristles.test.ts` (band ranges, boundaries, geometry-neutrality, draw count, source literal pins), probe `tooth-burial` (pigment digests re-baselined) |".
   Keep the existing skill-doc text intact (do not renumber or delete rows/bullets). Do not touch any file under .claude/skills/spike-findings-efx-motion-editor/.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial && node -e "const fs=require('fs');const A=JSON.parse(fs.readFileSync('/tmp/medium-engine/tooth-burial-pep-baseline.json','utf8')),B=JSON.parse(fs.readFileSync('/tmp/medium-engine/tooth-burial.json','utf8'));const cap=x=>x.scenarios?x.scenarios['tooth-burial']||x:x;const a=cap(A),b=cap(B);const ALLOW=[/^digestPigment$/,/^digestWhite$/,/^digestTransparent$/,/^row7\.reliefReplaceZero\.(transparentDigest|pigmentDigest|screenDigest|inkADigest|inkBDigest)$/,/^row8\./];const diffs=[];(function walk(x,y,p){if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'&&Array.isArray(x)===Array.isArray(y)){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))walk(x[k],y[k],p?p+'.'+k:k);return}diffs.push(p)})(a,b,'');const bad=diffs.filter(p=>!ALLOW.some(r=>r.test(p)));if(bad.length){console.error('UNEXPECTED DIFFS',bad);process.exit(1)}for(const k of ['digestPigment','digestWhite','digestTransparent'])if(!diffs.includes(k)){console.error('paint digest unchanged',k);process.exit(1)}if(b.row12?.pass!==true){console.error('row12 failed');process.exit(1)}const at=(o,p)=>p.split('.').reduce((s,k)=>s==null?s:s[k],o);console.log('T digests unchanged; paint digests re-baselined:');for(const p of diffs)console.log(' ',p,at(a,p),'->',at(b,p))"</automated>
  </verify>
  <done>
    The post-change tooth-burial capture diffs against /tmp/medium-engine/tooth-burial-pep-baseline.json with only the paint allowlist changed: digestRelief and digestPaper equal the baseline, every row verdict equals the baseline (row7 / row10 / row11 / row12 true; rows 2-6 and row9 false as at HEAD), row12.pass true; digestPigment, digestWhite, digestTransparent and the row7 colour digests differ and their old → new values are printed; any row8 diagnostics drift is recorded; the four efx-paint-solid-bristle docs (SKILL.md, surface-law.md, verification-gates.md, seams-and-files.md) record the narrowed §4.2 run value-jitter bands and the probe re-baseline; spike-findings untouched.
  </done>
</task>

<task type="auto">
  <name>Task 3: full gates + SUMMARY (re-baselined digests recorded, four live UAT rows PENDING)</name>
  <files>
    .planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md
  </files>
  <behavior>
    - Gates green: package build + check + full vitest run; app tsc --noEmit; app full vitest run. Pre-existing unrelated app failures may remain and are named in the SUMMARY; every test touched by this plan passes.
    - SUMMARY records: the bristles.ts change (two literals + doc comment), the pins added to bristles.test.ts, the probe baseline vs re-baselined digest values (old → new for digestPigment, digestWhite, digestTransparent and the row7 paint/ink digests; row8 drift if any), the unchanged T evidence (digestRelief, digestPaper, row verdicts identical, row12.pass true, replay/layer parity equal), the gates outputs, the skill doc updates, and the FOUR live UAT rows PENDING.
  </behavior>
  <action>
1. Print the recorded digest values for the SUMMARY from the two capture files (no probe re-run needed): a node one-liner reading /tmp/medium-engine/tooth-burial-pep-baseline.json and /tmp/medium-engine/tooth-burial.json, printing old → new for digestPigment, digestWhite, digestTransparent and row7.reliefReplaceZero.{transparentDigest, pigmentDigest, screenDigest, inkADigest, inkBDigest}, plus the unchanged digestRelief / digestPaper values, the row pass verdicts and the internal parity booleans (row11.layerParity.digestEqual, row11.replay.digestEqual, row12.control.digestEqual, row12.replay.digestEqual) and the count of row8 diff paths (if any).
2. Run the full gates from the repo checkout root, in this order: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir app exec vitest run`. Fix every failure this change caused; pre-existing unrelated app test failures may remain — record their names in the SUMMARY. Do not re-run the tooth-burial probe unless a gate forces a code change (if it does, re-run Task 2's verify command afterwards).
3. Write .planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md recording:
   - What changed: packages/efx-watercolor/src/playground/bristles.ts makeBristles band line 1126 doc comment (0.94–0.99 / 1.02–1.06), line 1146 m = 0.94 + rng() * 0.05, line 1147 m = 1.02 + rng() * 0.04; neutral else band, thresholds 0.18 / 0.3, ±4 % jitter and the 6 + 8 draw order unchanged; nothing else touched (Engine.ts, shaders.ts, probe.ts, harness.test.ts, run.mjs, spike-findings sources untouched).
   - Pins added to bristles.test.ts (list each test name): dark band range, light band range, thresholds + neutral band, per-fibre ±4 % jitter, draw count 344 across the three bands, geometry-neutrality (same tail stream → identical geometry slots + draw counts, slot 5 only), source literal pins; the existing draw-count and constant-stream pins stayed green untouched.
   - Probe re-baseline table: baseline values (digestPaper c9084134, digestTransparent 215d0eb4, digestWhite 8ad7deed, digestPigment 0dbdefdf, digestRelief 4c8e3431; row7.reliefReplaceZero transparentDigest 64bcab7c, pigmentDigest 25f3819a, screenDigest 69550c4d, reliefDigest 43732e61, inkADigest 4eab6a78, inkBDigest 5d7a9c58, coverDigest 0dca3073, markerDigest 9f15c5dd) vs the new measured values; state that digestRelief, digestPaper, row7.reliefReplaceZero.{reliefDigest, coverDigest, markerDigest} and every row verdict/numeric reading are unchanged (rows 2-6 and row9 false are pre-existing; row7 / row10 / row11 / row12 true; row 12.pass true), that the pigment digests are the new baseline, and record any row8 screen-diagnostics / samePaint pickup drift as evidence, not a failure. Note determinism/replay untouched (row11.layerParity/replay, row12.control/replay digestEqual true).
   - Gates: the exact outputs/status (package build, check, vitest run; app tsc --noEmit; app vitest run; tooth-burial probe diff gate) and any pre-existing unrelated failures by name.
   - Skill docs: the four efx-paint-solid-bristle files updated (SKILL.md, references/surface-law.md, references/verification-gates.md, references/seams-and-files.md); spike-findings sources untouched.
   - LIVE UAT ROWS (record all four as PENDING — automated-ready, not done until the artist approves live): 1) single Medium strokes on white paper (Gouache, Acrylic, Impasto hard) → no dark ribbon inside the stroke, only subtle ±4 % fibre texture; 2) repaint over a stroke that showed bands → no band appears; 3) bristle-streak look overall unchanged (no flat plastic stroke); 4) replay / re-render identical.
   - Status line: UAT PENDING.
  </action>
  <verify>
    <automated>test -f .planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md && pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run</automated>
  </verify>
  <done>
    Package build/check/vitest, app tsc --noEmit and app vitest pass (pre-existing unrelated failures named); the SUMMARY records the change, the new pins, the probe old → new digest values (T digests + row verdicts unchanged, pigment digests re-baselined), the gates, the skill-doc updates, and the four live UAT rows PENDING at /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Engine dab path (`makeBristles`) → paint colour / relief targets | the value-jitter multiplier feeds the flat absorbance offset `-ln(vj)`; the narrowed bands must change paint colour only, never the bristle geometry, the T field or coverage |
| probe tooth-burial capture → recorded re-baseline | the re-baseline must accept only the pigment-colour digests; T digests, row readings, verdicts and row12.pass stay pinned to the pre-change baseline |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261223-pep-01 | Tampering | makeBristles run-header band literals (bristles.ts 1146-1148) | high | mitigate | only the two `m` literals + the doc comment line change; thresholds 0.18 / 0.3, neutral else band, ±4 % jitter and the per-field draw order untouched; scripted-header range pins + boundary pins + source literal pins; existing draw-count pins stay green |
| T-261223-pep-02 | Tampering | T field / coverage guardrail (same draws → same geometry) | high | mitigate | geometry-neutrality pin (identical tail stream across dark / light / neutral → identical geometry slots + draw counts, only slot 5 differs); probe diff gate: digestRelief / digestPaper and every row verdict / numeric reading / row12.pass identical to the pre-change baseline; only the paint allowlist may differ |
| T-261223-pep-03 | Repudiation | probe re-baseline silent drift | medium | mitigate | explicit allowlist diff walker (digestPigment, digestWhite, digestTransparent, row7 paint/ink digests, row8.*); any other changed leaf fails the gate; old → new paint digests recorded in the SUMMARY; samePaint pickup drift recorded, never chased by editing thresholds |
| T-261223-pep-04 | Tampering | stale docs / historical copies | low | mitigate | skill docs updated in efx-paint-solid-bristle only; spike-findings-efx-motion-editor sources untouched (historical study values); Engine.ts historical measurement comment intentionally not edited (out of scope) |
| T-261223-pep-SC | Tampering | npm/pnpm installs | high | mitigate | no new dependencies in this quick task — no package-manager install steps |
</threat_model>

<verification>
- Package: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run` pass (bristles.test.ts + scattering.test.ts included).
- App: `pnpm --dir app exec tsc --noEmit` and `pnpm --dir app exec vitest run` pass (pre-existing unrelated failures named in the SUMMARY).
- Probe: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` then the allowlist node diff against /tmp/medium-engine/tooth-burial-pep-baseline.json — digestRelief / digestPaper, every row verdict/reading and row12.pass identical to the baseline; digestPigment / digestWhite / digestTransparent + row7 paint/ink digests changed and recorded as the new baseline.
- Skill docs: efx-paint-solid-bristle (SKILL.md + references/surface-law.md, verification-gates.md, seams-and-files.md) records the narrowed §4.2 bands; no spike-findings edits.
- SUMMARY records the change, pins, old → new digests, gates and the four live UAT rows PENDING.
</verification>

<success_criteria>
- makeBristles narrows only the two coloured §4.2 bands: dark 18 % m = 0.94 + rng() * 0.05 (0.94–0.99), light 12 % m = 1.02 + rng() * 0.04 (1.02–1.06); neutral 0.96 + rng() * 0.08 (0.96–1.04), thresholds 0.18 / 0.3, ±4 % per-fibre jitter and the 6 + 8 draw order unchanged; doc comment updated; nothing else in bristles.ts, Engine.ts, shaders.ts, probe.ts, harness.test.ts or run.mjs changes.
- bristles.test.ts pins the new ranges, boundaries, jitter, draw count across bands, geometry-neutrality and source literals; existing draw-count and constant-stream pins (m = 1.0, 0.98) stay green.
- Tooth-burial capture: digestRelief / digestPaper and every row verdict/reading equal the pre-change baseline (rows 2-6 and 9 were already false; row7 / 10 / 11 / 12 stay true; row12.pass true); only the paint-colour digests differ and are recorded as the new baseline (row8 diagnostics / samePaint pickup drift recorded, not failed).
- Skill docs in efx-paint-solid-bristle note the narrowed bands; spike-findings sources untouched.
- Full gates green; the four live UAT rows are recorded PENDING in /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md.
</success_criteria>

<output>
Create `.planning/quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/261223-pep-SUMMARY.md` when done
</output>
