---
phase: 261221-om0
verified: 2026-12-21T18:01:54Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-decal-relief/SKILL.md"
  - ".claude/skills/efx-paint-decal-relief/references/decal-relief.md"
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/solid-tuning.md"
  - ".claude/skills/efx-paint-solid-bristle/references/surface-law.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-PLAN.md"
  - ".planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-SUMMARY.md"
  - "packages/efx-watercolor/probe/medium-engine/compare.mjs"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/probe/medium-engine/run.mjs"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.ts"
covered_digest: "v4:sha256:1a97cbea2c6e65bb44c478e22910626a9a1c9f691c11c3a15fe8ae9d5696295c"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Row 1 — Thin wash / light single stroke (Studio live during stroke + after settle)"
    expected: "The paper grain shows as today"
    why_human: "Artist visual judgment on the live Studio look — automation cannot judge how the grain reads on a thin wash"
  - test: "Row 2 — Thick impasto (stacked strokes, knife-like) — Studio live + committed + re-render"
    expected: "NO paper grain — neither in the emboss shading nor in the colour; pure paint"
    why_human: "Artist visual judgment on a real stacked-paint look — probe proves the gated terms, not the perceived grain"
  - test: "Row 3 — A thick stroke's feathered / sketched edge (Studio live during stroke)"
    expected: "The grain returns on the thin edge"
    why_human: "Live visual check of the feathered rim on the artist's stroke"
  - test: "Row 4 — A pressure ramp thin → thick (Studio live during stroke)"
    expected: "The grain fades out and is gone at ≈ half film"
    why_human: "Live pen-pressure interaction on a real stroke — the fade curve is a visual judgment"
  - test: "Row 5 — Bare paper (Studio live + export)"
    expected: "Full tooth, unchanged"
    why_human: "Live visual + export comparison against the current bare-paper look"
  - test: "Row 6 — Watercolor (Studio live)"
    expected: "Unchanged"
    why_human: "Live regression look check on the watercolor surface"
  - test: "Row 7 — Leave/reopen + forced re-render (re-render after reopen)"
    expected: "live = committed = export"
    why_human: "Real reopen + forced re-render flow in the Studio — display-only law cannot be fully observed headlessly"
---

# Phase 261221-om0: Paper tooth burial by thickness — Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-02-paper-tooth-burial.md and implement it exactly. Scope: paper tooth burial by thickness — normalized film per Medium response (MEDIUM_FILM_REFERENCE, 1 = a full film), toothVisibility = toothGate(clamp01(film / 0.5)) so the grain is gone at half film; the colour channel's paperColour texture multiply (uTexture lit-relief/mottle/fleck) follows the same gate; thin sketched edges lift the tooth automatically; bare paper + watercolor identity; no new UI row, no deposit change. Probe the per-response film distribution for the reference table; UAT rows 1-7.
**Verified:** 2026-12-21T18:01:54Z (HEAD `47c096861`, commits `f56e12fe7`, `85c436e58`, `47c096861`)
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Normalized film law: `film = thickness / MEDIUM_FILM_REFERENCE[responseId]` (0..1+, 1 = a full film of this medium), `toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))` with `TOOTH_BURIAL_FRACTION = 0.5` — full tooth at film 0, exactly zero at film >= 0.5. `MEDIUM_FILM_REFERENCE` is a per-response constant table for the eight Medium surface responses (calibrated on the probe reliefPeak, 1 = a full film), NOT a canonical param / UI row; a response without an entry (Pen 1B, watercolor, unknown ids) keeps the raw `TOOTH_BURIAL_THICKNESS` 0.008 gate; watercolor untouched (no film reference, no change). | ✓ VERIFIED | `toothGate.ts` L59 `TOOTH_BURIAL_FRACTION = 0.5`, L71-80 frozen `MEDIUM_FILM_REFERENCE` with exactly the 8 `bristle-*` ids (0.05 / 0.0246 / 0.0959 / 0.0813 / 0.0499 / 0.006 / 0.0293 / 0.0293), L87-90 `filmReferenceFor` (finite > 0 else 0), L100-104 `toothVisibility(thickness, filmRef = 0)` — fail-closed non-finite guard, normalized branch `toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))`, legacy `toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))` byte-identical; `toothGate.test.ts` 17 tests pass (normalized table at ref 0.0095: 0→1, 0.25→0.5, 0.125→0.84375, 0.375→0.15625, 0.5→0 exact, ref→0, 2·ref→0, −1→1; legacy fallback omitted/0/NaN/−1; fail-closed non-finite thickness; 8-id table shape; `filmReferenceFor` hits and 0 for `round`, `wc/round-small`, `''`, `bristle-unknown`); no param/UI file outside the package + skills diff (`git diff --name-only ee17f9a02..47c096861`); watercolor ids are not in the table → filmRef 0 → legacy gate unchanged; probe fallback rows (round, filmRef 0) reproduce 0.5 / 0 |
| 2 | Colour channel follows the same gate: `paperColourVis(paper, base, vis)` multiplies the `uTexture` lit-relief (`paper.r`) and mottle (`paper.b`) terms and the fleck term by `vis`; `displaySource`'s paper line calls `paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(${reliefAt('uv')}))`. Bare paper (thickness 0 -> vis 1) keeps the full texture (identity); thick paint reads as pure paint; the paper TINT base stays; `paperColour` delegates at vis 1.0 so `paperSwatchFS` / `paperSheetFS` stay byte-identical. | ✓ VERIFIED | `shaders.ts` L3254-3259 `paperColourVis`: `float tex = uTexture * vis;` feeds both the lit-relief/mottle term `base * (1.0 + tex * ((paper.r - 0.5) * 0.32 + (paper.b - 0.5) * uMottle * 2.0))` and the fleck `float fl = (paper.a - 0.5) * 2.0 * tex` (base tint untouched); L3260-3262 `paperColour` delegates `return paperColourVis(paper, base, 1.0);`; L4015 displaySource paper line `vec3 paperCol = paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(${reliefAt('uv')}));`; `paperSwatchFS`/`paperSheetFS` unchanged `vec3 c = paperColour(paper, uPaperTint);`; pins in `relief.test.ts` (expanded `displayFS`/`displaySurfaceFS` literal, `displayLayerFS`/`displaySurfaceLayerFS` `paperColourVis(..., toothVisibility(` + `layerReplaceW`, swatch/sheet delegate) and `scattering.test.ts` L290 pass; probe colour rows: bare tooth 1 differingBytes 201255, thin tooth 0.896 differingBytes 200104, half tooth 0 differingBytes 0, thick tooth 0 differingBytes 0 |
| 3 | One emboss law for both arms: `reliefTooth` (the surface neutral taps) and `solidSurf`'s tooth term both call the same `toothVisibility` (the GLSL snippet declares one `uniform float uToothFilmRef`; `Engine.setBrush` sets `this.toothFilmRef = filmReferenceFor(b.id)` and `drawDisplay` binds `uToothFilmRef`). Thin sketched edges are automatic: the local thickness falls to 0 at the footprint rim -> the tooth returns. | ✓ VERIFIED | `shaders.ts` L120 `uniform float uToothFilmRef;` (one declaration inside the ONE `TOOTH_GATE_GLSL`, interpolated once via `toothHelpers` — test pins count 1); L128-131 `toothVisibility` normalized branch `if (uToothFilmRef > 0.0) return toothGate(clamp(thickness / uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0));` before the legacy return; L141 `reliefTooth(... toothVisibility(thickness) ...)` unchanged; L3563 `solidSurf` `... * toothVisibility(thickness)` unchanged (both arms read the one function); `Engine.ts` L60 import, L663 `private toothFilmRef = 0;`, L3044 `this.toothFilmRef = filmReferenceFor(b.id);` in `setBrush`, L6607 `gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef);` in `drawDisplay` beside the uFlat bind (L6606 unchanged); `relief.test.ts` Engine source pins pass; probe: thin-rim taps are paper-seed dependent (thinRimDifferingBytes 94916, thinRimTexels 102705) while buried interior is 0 |
| 4 | Identity: bare paper full tooth (toothVisibility(0, ref) === 1); `reliefTooth(uv, 0) = 0` exact; `toothVisibility` with omitted / 0 / non-finite / negative filmRef keeps today's raw gate byte-for-byte; watercolor byte-identical (default emboss 0 -> relief 0 -> vis 1 -> paperColourVis identity); deposits untouched (`reliefFS` / `decalReliefFS` stay pure thickness, no tooth token); display-only law (live = committed = re-render); no new sampler (display sampler budget 11/15/12/16 unchanged). | ✓ VERIFIED | `toothGate.test.ts` pins: `toothVisibility(0, REF) === 1` L131, legacy omitted/0/NaN/negative L141-148, non-finite thickness fails closed L150-153; `reliefTooth` formula `thickness * (1.0 + ...)` → 0 at thickness 0 (line unchanged, pinned in every display variant); deposit purity re-checked programmatically: `reliefFS` (1451 chars) and `decalReliefFS` (239 chars) contain none of `TOOTH_GATE_GLSL`/`toothGate`/`toothVisibility`/`uToothFilmRef`/`toothHelpers`; `relief.test.ts` deposit-purity test passes; diff touches no deposit/bake/cache code (shaders diff = TOOTH_GATE_GLSL, PAPER_COLOUR, displaySource paper line only; Engine diff = import + field + setBrush + drawDisplay bind); neutral-identity probe compare `RESULT: PASS — all 12 fields equal`; `decalNormal.test.ts` budget pins 11/15/12/16 pass (uniform is a float, not a sampler) |
| 5 | Probe evidence: scene `tooth-burial` (default brush `bristle-solid`, sheet 1024) captures `filmReferenceFor(brush)` (`filmRef`), `burialRaw = 0.5 * filmRef`, the per-response film distribution (`surfacePrecisionReport` -> `reliefPeak`), an emboss proof on a real stroke (paper-seed toggle: buried-interior mode-5 bytes identical across seeds, thin-rim bytes differ), a colour proof on decal-relief bands (`exportCanvas('paper', true)` vs `('paper', false)`: bare/thin differingBytes > 0, half/thick === 0, tooth rows 1 / >0.5 / 0 / 0) and fallback rows (`round`, filmRef 0: deposit 0.004 differs at tooth 0.5, deposit 0.008 identical at tooth 0); all 8 Medium responses calibrated into `MEDIUM_FILM_REFERENCE` within 5 % of the measured reliefPeak; neutral-identity compare PASS. | ✓ VERIFIED | Re-ran `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` + the plan assertion script → `tooth-burial assertions OK`; JSON: brush `bristle-solid`, filmRef 0.0293, burialRaw 0.01465, filmDistribution {reliefPeak 0.0293426513671875, medianFilm 0.01285552978515625, filmP90 0.02337646484375, filmP99 0.026519775390625, coveredTexels 260274}, emboss {seedA 0.021141508361324668, seedB 1.0211415083613247, buriedInteriorTexels 98326, buriedInteriorDifferingBytes 0, thinRimTexels 102705, thinRimDifferingBytes 94916}, colour [bare 1 / 201255, thin 0.896 / 200104, half 0 / 0, thick 0 / 0], fallbackFilmRef 0, fallbackRows [legacy-thin 0.5 / 183331, legacy-buried 0 / 0]; independently re-ran all 8 responses (path `--brush <id>`): every filmRef within 5 % (errors 0.001 %–0.577 %) and every response shows buried 0 / thin > 0 / half 0 / thick 0; scene registered in probe.ts (L11906, resolvedBrush default L10699, solidScene L10792, shared-loop skip L12089, report spread L12617), run.mjs (usage L404, validation L478, message L480, size 1024 default L599), compare.mjs L306, harness.test.ts L3556/3557/3935/3950/4137/4158-4176 (239 tests pass); neutral-identity run + compare → `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `TOOTH_BURIAL_FRACTION`, calibrated `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`, normalized `toothVisibility` | ✓ VERIFIED | 104 lines; exports all four; frozen 8-entry table; legacy gate preserved |
| `packages/efx-watercolor/src/playground/toothGate.test.ts` | Normalized-law describe + legacy/fail-closed/table pins | ✓ VERIFIED | 183 lines; 17 tests pass (new `describe('normalized medium film burial (261221-om0)')` L123-183) |
| `packages/efx-watercolor/src/playground/shaders.ts` | `uToothFilmRef` + normalized branch in `TOOTH_GATE_GLSL`; `paperColourVis`; displaySource paper line | ✓ VERIFIED | L16 import, L116-131 snippet, L3250-3262 `PAPER_COLOUR`, L4015 paper line |
| `packages/efx-watercolor/src/playground/Engine.ts` | `toothFilmRef` field, setBrush reads `filmReferenceFor(b.id)`, drawDisplay binds `uToothFilmRef` | ✓ VERIFIED | L60 import, L663 field, L3044 setBrush, L6607 bind |
| `packages/efx-watercolor/src/playground/relief.test.ts` | Gate body + display-variant colour gate + Engine bind pins | ✓ VERIFIED | +31 lines; `gates the display paper colour channel with toothVisibility (261221-om0)` + `binds the per-response film reference…` tests; pass |
| `packages/efx-watercolor/src/playground/scattering.test.ts` | displayFS paper literal updated | ✓ VERIFIED | L290 `paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(texture(uRelief, uv).x))`; pass |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | relief-tap count pin 5 → 6 (paper-colour gate read) | ✓ VERIFIED | L199-201 count pin 6 with 261221-om0 comment (deviation 4, justified — the new `reliefAt('uv')` read); 49 tests pass |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `tooth-burial` scene: helpers, Phase A film distribution + seed-toggle emboss proof, Phase B colour bands + fallback rows, registration, report spread | ✓ VERIFIED | +327 lines; helpers L10082-10182; scene L11895-12058; resolvedBrush L10699; solidScene L10792; skip L12089; report L12572/12617; raw `readScenario` L12721/12727 |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` | `--scenario tooth-burial`, size 1024 default, message/usage | ✓ VERIFIED | L404 usage `…|tooth-burial]`, L478 validation tail, L480 message, L599 `if (scenarioRaw === 'tooth-burial' && sizeRaw === undefined) size = 1024` |
| `packages/efx-watercolor/probe/medium-engine/compare.mjs` | Bristle predicate includes `tooth-burial` | ✓ VERIFIED | L306 `data.scenario === 'tooth-burial'` |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | Registration + chain-tail + usage pins | ✓ VERIFIED | 239 tests pass; new describe L4158-4176; chain tails L3556/3557; usage L3935/4137; for-loop L3950 |
| `.claude/skills/efx-paint-decal-relief/SKILL.md` | Normalized film law, 8-row calibrated table, colour gate, limits, probe gates | ✓ VERIFIED | L125-162 normalized law, L187-194 documented limits, L228/248 seams/gates |
| `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` | Formula, calibration procedure, probe fields, identity, limits | ✓ VERIFIED | L10/30/32/54/57/91 formula + legacy fallback, L118-122 documented limits, L171 tests |
| `.claude/skills/efx-paint-emboss-light/SKILL.md` | Thickness-gated paragraph → normalized film + `uToothFilmRef` + colour gate | ✓ VERIFIED | L31-38, L177 seams |
| `.claude/skills/efx-studio-paint/SKILL.md` | Core-law Paper tooth bullet + debugging discipline + gates | ✓ VERIFIED | L73-81, L107, L164-167 |
| `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` | Stale raw-burial wording → normalized film | ✓ VERIFIED | Updated (deviation 5, justified by Task 3 acceptance) |
| `.claude/skills/efx-paint-solid-bristle/references/solid-tuning.md` | Stale raw-burial wording → normalized film | ✓ VERIFIED | Updated (deviation 5) |
| `.planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-SUMMARY.md` | SUMMARY with calibrated table, probe evidence, limits, 7 pending UAT rows | ✓ VERIFIED | 314 lines; table L169-183, probe evidence L185-204, limits L206-210, gates L212-222, 7 PENDING UAT rows L224-236 |

**Note:** `gsd_run query verify.artifacts` returned `{ all_passed: false, passed: 0, total: 0, artifacts: [] }` (exit 1) — the quick PLAN lists artifacts as bare path strings, not `{path}` objects — so artifact verification was performed manually (existence, substance, wiring above).

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | `TOOTH_BURIAL_FRACTION` (via `glslFloat`) and `TOOTH_BURIAL_THICKNESS` interpolated into `TOOTH_GATE_GLSL`; `toothVisibility` gains the `uToothFilmRef` branch before the legacy return; `reliefTooth` and `solidSurf` read it unchanged | WIRED | shaders.ts L16 import; L118-119 const interpolations; L129 normalized branch verbatim; L130 legacy return verbatim; L141 `reliefTooth`; L3563 `solidSurf`; relief.test.ts pins pass |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | `setBrush(b)` sets `this.toothFilmRef = filmReferenceFor(b.id)` -> `drawDisplay` binds `gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef)` beside the uFlat bind -> every display variant's `toothVisibility` | WIRED | Engine.ts L60 import; L3044 `this.toothFilmRef = filmReferenceFor(b.id);`; L6607 `gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef);` right after L6606 uFlat bind; relief.test.ts Engine source pins pass; probe runs the real engine through displayFS with the uniform live |
| `packages/efx-watercolor/src/playground/shaders.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | displaySource paper line `paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(${reliefAt('uv')}))`; `paperColour` delegates to `paperColourVis(paper, base, 1.0)` so paperSwatchFS/paperSheetFS stay identity | WIRED | shaders.ts L4015 call; L3261 delegate; L3272/L3289 swatch/sheet `paperColour(paper, uPaperTint)`; `reliefAt('uv')` layer expansion L3499-3502 references `layerReplaceW`/`layerAeff` declared L3450-3451 inside main before L4015 (in scope); relief.test.ts variant pins pass; probe colour proof confirms the runtime path (half/thick diff 0) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/src/playground/toothGate.ts` | `tooth-burial` scene imports `filmReferenceFor`, `toothVisibility`, `TOOTH_BURIAL_FRACTION`, `TOOTH_BURIAL_THICKNESS`; calibrates `MEDIUM_FILM_REFERENCE` from `surfacePrecisionReport(...).reliefPeak`; seeds the emboss proof with `engine.getPaperSeed()` / `setPaperSeed(seed + 1)` and the colour proof with `depositDecalRelief` + `exportCanvas('paper', true|false)`; harness.test.ts pins the registration | WIRED | probe.ts L257-263 import; L11908/11912/12008/12031/12055 uses; L11929-11933 seed toggle; L12000-12003 deposit + export; L12035 `toothBurialCapture`; probe ran (`tooth-burial assertions OK`) and harness.test.ts 239 pass |

**Note:** `gsd_run query verify.key-links` returned `all_verified: false` / `detail: "Target not referenced in source"` for the links — the verb looks for the literal `to` path text inside the `from` file, while these links are source-level (compiled-in GLSL / imports / same-file interpolation); all four were verified manually against the source and by running the probe (above).

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `shaders.ts` display variants — `toothVisibility(thickness)` | `uToothFilmRef` uniform | `Engine.setBrush` ← `filmReferenceFor(b.id)` ← frozen `MEDIUM_FILM_REFERENCE` table (response preset id of the active brush) | Yes — probe: `bristle-solid` → 0.0293, all 8 responses resolve their calibrated value | ✓ FLOWING |
| `shaders.ts` `displaySource` paper line — `vis` | `toothVisibility(${reliefAt('uv')})` | the document R16F relief field `uRelief` (deposited thickness; layer arm unions live layer relief) | Yes — probe colour bands read tooth 1 / 0.896 / 0 / 0 from real deposited thickness | ✓ FLOWING |
| `shaders.ts` `paperColourVis` — `tex` | `uTexture * vis` | paper preset `uTexture` (0 flat sheet, 1 full relief) × the tooth gate | Yes — probe `exportCanvas('paper', true|false)` diff: bare 201255 differing bytes, half/thick 0 | ✓ FLOWING |
| `shaders.ts` emboss arms `reliefTooth` / `solidSurf` — tooth term | `toothVisibility(thickness)` × `texture(uPaper, uv).g` | paper height seed + relief field | Yes — probe seed toggle: buried interior 0 differing bytes, thin rim 94916 differing bytes | ✓ FLOWING |
| `probe.ts` `tooth-burial` output JSON | `toothBurialCapture` | `surfacePrecisionReport` reliefPeak, seed-toggle shade diff, band diffs | Yes — `/tmp/medium-engine/tooth-burial.json` written and read back by the assertion chain | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Normalized tooth law + all tooth-gate pins (TS twin, shaders, Engine, sampler budget, deposit purity) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/scattering.test.ts src/playground/solidMarker.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts` | 6 files, 201 tests passed (17 + 39 + 67 + 49 + 12 + 17) | ✓ PASS |
| Probe registration pins | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 1 file, 239 tests passed | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed (67); 1658 passed \| 8 skipped (1666) | ✓ PASS |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`, no output) | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| Tooth-burial probe + assertion chain | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` + the plan's node assertion script | `tooth-burial assertions OK`; exit 0 | ✓ PASS |
| 8-response calibration guard | `for id in <8 surface ids>; do run.mjs --gate tooth-burial --scenario tooth-burial --brush $id; done` + 5 % check | All 8 within 5 % (errors 0.001 %–0.577 %); buried 0 / thin > 0 / half 0 / thick 0 for every response | ✓ PASS |
| Neutral-identity baseline | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` | ✓ PASS |
| The two pre-existing app test files | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/lib/projectIoFailureDialog.test.ts` | 2 failed files, 9 failed / 23 passed — `scratchCtx.getImageData is not a function` (test stub) and `autoSave.ts` pin expected 1 to be 2; files outside the quick diff | ℹ️ PRE-EXISTING (deferred-items.md) — not a phase gap |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| Medium-engine probe `tooth-burial` | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` | exit 0, `/tmp/medium-engine/tooth-burial.json`; assertion chain OK (see Truth 5) | ✓ PASS |
| Medium-engine probe `neutral-identity` + compare | `node … run.mjs --gate neutral-identity && node … compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal` | ✓ PASS |
| 8-response calibration re-run | `run.mjs --gate tooth-burial --scenario tooth-burial --brush <id>` × 8 | all within 5 % of measured reliefPeak | ✓ PASS |
| Conventional `scripts/*/tests/probe-*.sh` | `find scripts -path '*/tests/probe-*.sh'` | none in this project — the medium-engine node harness is the probe contract | N/A |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `src/playground/toothGate.test.ts` | om0-01 | 17 | 0 | No | Value (`toBe` exact numeric) | ✓ PASS — exact normalized-law/value pins |
| `src/playground/relief.test.ts` | om0-02 | 39 | 0 | No | Value/source-string pins (gate body, variants, Engine bind, deposit purity) | ✓ PASS |
| `src/playground/scattering.test.ts` | om0-02 | 67 | 0 | No | Source-string pin (displayFS paper literal) | ✓ PASS |
| `src/playground/solidMarker.test.ts` | om0-02 | 49 | 0 | No | Value/source pins (relief-tap count 6, neutral variants) | ✓ PASS |
| `src/playground/decalNormal.test.ts` | om0-02 | 12 | 0 | No | Sampler budget pins 11/15/12/16 | ✓ PASS |
| `probe/medium-engine/harness.test.ts` | om0-03 | 239 | 0 | No (temp fixtures only test compare.mjs; expected values from probe evidence JSON + plan properties) | Source-string + fixture assertions | ✓ PASS |
| Probe assertion chain (plan verify) | om0-03 | n/a | 0 | No (probe measures the real engine; thresholds are property assertions: tooth exactly 1/0, differingBytes > 0 / === 0, ≤ 5 % guard) | Behavioral (runtime export bytes) | ✓ PASS |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| om0-01 | 261221-om0 (Task 1) | Law 1 TS twin: `TOOTH_BURIAL_FRACTION`, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`, normalized `toothVisibility` + unit pins | ✓ SATISFIED | Truth 1; `toothGate.ts` + `toothGate.test.ts` 17 tests |
| om0-02 | 261221-om0 (Task 1) | Law 1 GLSL + Law 2: `uToothFilmRef` + normalized branch in `TOOTH_GATE_GLSL`, `paperColourVis` colour gate, Engine wire, source pins | ✓ SATISFIED | Truths 2-4; shaders.ts L116-131/L3250-3262/L4015, Engine.ts L60/L663/L3044/L6607; focused suite 201 tests |
| om0-03 | 261221-om0 (Task 2) | Probe scene `tooth-burial`: per-response distribution → calibrated `MEDIUM_FILM_REFERENCE`, thin/half/thick rows in both terms, bare/fallback identities, neutral-identity PASS | ✓ SATISFIED | Truth 5; probe run + assertion chain OK; 8-response calibration re-run; harness.test.ts 239 tests; neutral-identity PASS |
| om0-04 | 261221-om0 (Task 3) | Documented limits, skill docs, full gate matrix, build, SUMMARY with the 7 pending live UAT rows | ✓ SATISFIED | Skill docs (4 required + 2 extra solid-bristle references) updated; full package suite 67/1658, package check exit 0, app tsc exit 0 (app vitest 9 pre-existing failures in 2 out-of-diff files logged in deferred-items.md); SUMMARY L224-236 carries the 7 PENDING UAT rows |

**Orphaned requirements:** none — `.planning/REQUIREMENTS.md` maps no requirement ID to quick `261221-om0` (quick-local IDs only, all four claimed by the plan).

**Decision coverage:** not evaluated — no CONTEXT.md exists for this quick (gate skipped cleanly).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` debt markers in any of the modified implementation/probe/test files (scan clean) | — | — |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` | — | Pre-existing failure (8 tests, `scratchCtx.getImageData is not a function` — test stub lacks the graded scratch-canvas methods); file NOT modified by this quick | ℹ️ Info | Recorded in `deferred-items.md`; not a phase gap |
| `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failure (1 test, `autoSave.ts` `reportLatchedIoFailure` source-pin count 1 vs 2); file NOT modified by this quick | ℹ️ Info | Recorded in `deferred-items.md`; not a phase gap |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | 10099-10103 | Deviation from plan: `toothBurialParams` returns the canonical Studio bag (not `toEngineParams`) and uses `emboss || 1` for fiber-soft's landing bag | ℹ️ Info | Justified auto-fix (Deviation 1, 3 in SUMMARY): the probe adapter maps params once; single-mapping is the Studio contract. Verified by the measured reliefPeak within 5 % for all 8 responses |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | 199-201 | Deviation from plan: relief-read count pin 5 → 6 | ℹ️ Info | Justified (Deviation 4): the colour gate adds one `reliefAt('uv')` read in displaySource; pin updated with comment |
| `.claude/skills/efx-paint-solid-bristle/references/surface-law.md`, `solid-tuning.md` | — | Deviation from plan: 2 extra skill references updated from stale raw-burial wording | ℹ️ Info | Justified (Deviation 5) by Task 3 acceptance ("no skill still presents the raw TOOTH_BURIAL_THICKNESS gate as the current law for Medium responses") |

### Human Verification Required

The 7 live Studio UAT rows from the spec's Acceptance table are pending (artist sign-off). None are code gaps; automation cannot judge the visible paper-grain look on the artist's screen over the Studio live / committed / re-render surfaces.

#### 1. Row 1 — Thin wash / light single stroke
**Test:** Paint a thin wash / light single stroke; observe during the stroke and after settle.
**Expected:** The paper grain shows as today.
**Why human:** Artist visual judgment on the live Studio look.

#### 2. Row 2 — Thick impasto (stacked strokes, knife-like)
**Test:** Stack thick knife-like strokes; observe live, committed, and after a re-render.
**Expected:** NO paper grain — neither in the emboss shading nor in the colour; pure paint.
**Why human:** Artist visual judgment on a real stacked-paint look.

#### 3. Row 3 — A thick stroke's feathered / sketched edge
**Test:** Paint a thick stroke with a feathered / sketched edge; observe during the stroke.
**Expected:** The grain returns on the thin edge.
**Why human:** Live visual check of the feathered rim.

#### 4. Row 4 — A pressure ramp thin → thick
**Test:** Draw a real pen-pressure ramp thin → thick; observe during the stroke.
**Expected:** The grain fades out and is gone at ≈ half film.
**Why human:** Live pen-pressure interaction — the fade is a visual judgment.

#### 5. Row 5 — Bare paper
**Test:** Look at bare paper live and in an export.
**Expected:** Full tooth, unchanged.
**Why human:** Live visual + export comparison against the current bare-paper look.

#### 6. Row 6 — Watercolor
**Test:** Paint watercolor; observe live.
**Expected:** Unchanged.
**Why human:** Live regression look check on the watercolor surface.

#### 7. Row 7 — Leave/reopen + forced re-render
**Test:** Leave and reopen the document, force a re-render.
**Expected:** live = committed = export.
**Why human:** Real reopen + forced re-render flow in the Studio.

### Gaps Summary

No gaps. All five must-have truths, all 17 artifacts (+ the 2 extra skill references and the probe scene files), and all four key links were verified against the actual code at HEAD `47c096861` (not just the SUMMARY): the normalized film tooth law in the TS twin (`TOOTH_BURIAL_FRACTION` 0.5, frozen 8-response calibrated `MEDIUM_FILM_REFERENCE`, `filmReferenceFor` failing closed to 0, `toothVisibility(thickness, filmRef = 0)` with the legacy raw 0.008 fallback and fail-closed non-finite guard); the GLSL `uToothFilmRef` uniform + normalized branch before the untouched legacy return; the `paperColourVis` colour gate with the `paperColour` vis-1.0 delegate and the displaySource paper line gated by `toothVisibility(reliefAt(uv))`; the Engine `setBrush` → `filmReferenceFor(b.id)` → `drawDisplay` `uToothFilmRef` bind; deposit purity (`reliefFS` / `decalReliefFS` free of tooth tokens), unchanged sampler budget 11/15/12/16, no param/UI/deposit/watercolor change (diff strictly inside `packages/efx-watercolor/**` + `.claude/skills/**`); the `tooth-burial` probe scene registered and re-run (assertion chain OK, evidence numbers matching the SUMMARY); all 8 responses independently re-calibrated within 5 % (errors 0.001 %–0.577 %); neutral-identity `RESULT: PASS — all 12 fields equal`; focused tooth-gate suite 201 passed, harness 239 passed, full package 67 files / 1658 passed | 8 skipped, package `check` exit 0, app `tsc --noEmit` exit 0; skill docs updated with the normalized law, colour gate and documented limits; SUMMARY carries the calibrated table, probe evidence and the 7 live UAT rows marked PENDING. The 9 app-suite failures are pre-existing in 2 out-of-diff files (`PhysicsPaintReferenceGhost.test.ts` ×8, `projectIoFailureDialog.test.ts` ×1), confirmed by re-running just those files, and logged in `deferred-items.md`.

The phase exits as `human_needed` because the spec's 7 Acceptance rows are live artist UAT items that remain pending — automated-ready only; none of the rows is marked verified.

---

_Verified: 2026-12-21T18:01:54Z_
_Verifier: Claude (gsd-verifier)_
