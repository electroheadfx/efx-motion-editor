# Quick Task 270101-kz9: Medium relief crest light - Research

**Researched:** 2027-01-01
**Domain:** efx-watercolor Medium surface display shader (`shaders.ts`), calibration constant (`bristles.ts`), medium-engine probe (`probe/medium-engine/`)
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Gain calibration
- Probe-tune `RELIEF_CREST_GAIN`: step the constant up (e.g. 2.0 → 2.5 → 3.0 → 4.0) until `darkCrestContrast` reads ≥ +0.15 sRGB on the dark stroke while `lightControl` stays unclipped; commit the tuned value + the re-baselined `relief-crest.json`.

#### Mode-4 neutral gate
- Add a `crestLift == 0.0` term to the mode-4 neutral shortcut on the surface arm ONLY (the surface-only form of the neutral gate): `shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0`. Neutral (non-surface) displayFS / displayLayerFS bytes stay identical. The crest lift always flows through `lit` in mode 4 (live = committed).

#### Probe sheet size
- `relief-crest` scenario defaults to sheet size 512 (like `watercolor-gradient`).

#### Dark pigment
- `darkCrestContrast` dark stroke pigment is `#2a1a12`.

### Claude's Discretion
- Exact probe stroke geometry / script details beyond the rows the spec names; the `lightControl` light-pigment colour; exact wording of the new comments and skill-doc paragraphs.

### Deferred Ideas (OUT OF SCOPE)
None listed in CONTEXT.md. Spec non-goals bind: no deposit/gather/relief-field/leveling/Replace/ridge/taper/burial change; no codec/AQTL/record/payload/fingerprint change; no new sampler/uniform; no UI row; mode 5 `reliefShade` export unchanged.
</user_constraints>

## Summary

The law is four small edits in `shaders.ts` `displaySource` (surface arm of `embossBlock` + the transmittance sink + the surface-only `neutralGate`), one exported constant in `bristles.ts`, one new probe scenario `relief-crest` registered in `probe.ts` + `run.mjs` (no `compare.mjs` registration — baseline mode compares `FIELDS` generically), and a short list of test-pin updates. Neutral display bytes stay untouched by construction: every new line rides the existing `surface ? … : ''` ternaries.

**Primary recommendation:** declare `float crestLift = 0.0;` after `vec3 nSurf` (line 3932) and compute it AFTER the `shade = …` line (3994) — this keeps the two contiguous substring pins `solidMarker.test.ts:438` and `:484` green with zero edits beyond the 4 pins that genuinely change (254, 1384, lightResponse 176, and the harness scenario pins).

## The Law — exact edit anchors

### 1. `bristles.ts` — new constant

- `packages/efx-watercolor/src/playground/bristles.ts:351-358` [VERIFIED: bristles.ts:351-358]:
  `export const SOLID_SHADE_MIN = 0.66;` / `export const SOLID_SHADE_MAX = 1.34;` / `export const SOLID_SHADE_LIFT = 0.5;` / `export const SOLID_CAVITY = 0.035;` / `export const SOLID_GLOSS = 0.03;`
- Add `export const RELIEF_CREST_GAIN = 2.0;` beside them (spec range 351-371), house-style doc comment (calibration start; live UAT may retune; the law does not change).

### 2. `shaders.ts` — four surface-arm edits

Verified anchors (`packages/efx-watercolor/src/playground/shaders.ts`):

| Line | Verbatim text | Edit |
|---|---|---|
| 9-14 | `SOLID_NORMAL_STEEP,` `SOLID_NORMAL_STEEP_FAR,` `SOLID_SHADE_MAX,` `SOLID_SHADE_MIN,` `SOLID_TOOTH_HI,` `SOLID_TOOTH_LO,` (import from `./bristles`) | add `RELIEF_CREST_GAIN,` to the import |
| 26 | `const glslFloat = (value: number): string => (Number.isInteger(value) ? \`${value}.0\` : String(value));` | use `glslFloat(RELIEF_CREST_GAIN)` in the compute line |
| 3930-3932 | `  float crestGlint = neutralCrestGlint * (1.0 - solidW);` / `  float occ = 0.0;` / `  vec3 nSurf = vec3(0.0, 0.0, 1.0);` | declare `float crestLift = 0.0;` beside crestGlint — **after line 3932** keeps the pin at `solidMarker.test.ts:438` green (that pin requires `crestGlint` → `occ` → `nSurf` contiguous); directly after 3930 breaks it |
| 3940 | `  if (uFlat < 0.5 && solidW > 0.0){` | study block guard — unchanged |
| 3993 | `    float studyShadeC = clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${glslFloat(SOLID_SHADE_MIN)}, ${glslFloat(SOLID_SHADE_MAX)});` | unchanged |
| 3994 | `    shade = neutralShade + solidW * (studyShadeC - neutralShade);` | add after it (still inside the block before the 3995 backtick): `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * ${glslFloat(RELIEF_CREST_GAIN)};` — inserting BEFORE 3994 breaks the contiguous pin at `solidMarker.test.ts:484` |
| 4003-4004 (neutral arm) | `  float shade = 1.0;` / `  float crestGlint = 0.0;` | unchanged — **note: the neutral arm has no `crestLift` identifier** |
| 4145 | `  const neutralGate = surface ? ' && uPaperFond < 0.5' : '';` | change the surface arm to `' && uPaperFond < 0.5 && crestLift == 0.0'` (neutral arm stays `''`; sole usage is 4360) |
| 4294 | `  vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;` | unchanged |
| 4298 | `  lit += vec3(crestGlint);` | insert a NEW surface-only fragment right after it (`${crestLiftAdd}`), before `${fondComp}` (4299): `if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));` |
| 4302-4305 | `  if (uMode == 5){` `    o = vec4(floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, clamp(crestGlint, 0.0, 1.0), 0.0, 1.0);` | unchanged — mode 5 keeps `shade` + `crestGlint` only |
| 4360 | `    if (shade == 1.0 && crestGlint == 0.0${neutralGate}){` | becomes `… && uPaperFond < 0.5 && crestLift == 0.0){` on the surface variants automatically |
| 4396 | `  vec3 litLinear = shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit);` | leave untouched (spec/CONTEXT scope the gate change to 4360; this line is shared with the neutral variants) |

**The apply line MUST be a `surface ? '…' : ''` fragment** (defined beside `neutralGate`, ~4145). Emitted unconditionally it references an undeclared identifier in `displayFS`/`displayLayerFS` (their arm has no `crestLift`, 4003-4004) → GL link failure + neutral byte change. Define e.g. `const crestLiftAdd = surface ? '\n  if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));' : '';`.

**Where the lift meets the shipped paths:** mode 2 `o = vec4(lit, 1.0);` (4378), mode 4 `litMin` else branch (4366-4367), `litLinear = … fromSRGB(lit)` (4396), and `fondComp` (4134-4141, applied at 4299 AFTER the add → the aligned-fond pre-compensation sees the lifted `lit` and clamps to 1). Alpha is never scaled directly.

## Probe scenario `relief-crest` — insertion map

### `probe.ts` (`packages/efx-watercolor/probe/medium-engine/probe.ts`)

- **12853-12854** `const solidScene = scenario === 'solid-mixed' || … || scenario === 'watercolor-gradient'` → add `|| scenario === 'relief-crest'`. Rationale in the comment at 12847-12852: solid scenes read the ON-SCREEN display and `fitCanvas` measures the CSS box — a detached canvas collapses to 2×2; the styled off-screen canvas is required.
- **13466-13471** capture declaration pool (`let watercolorGradientCapture: Record<string, unknown> | null = null`) → add `let reliefCrestCapture: Record<string, unknown> | null = null`.
- **17817** `if (scenario === 'watercolor-gradient') {` — the scene template (helpers: `engine.setSolidTuning({ pressureSize: 0 })` 17818, `blenderStrokeParams`, `blenderRun`, `makeStroke`, `adapter.applyStroke`, settle loop, `adapter.fix`, `drain`-style settle, `exportCanvas`, `digestCanvas`, rows/thresholds/pass capture object). Add the `relief-crest` scene block beside it (or after the photo-tips block). A simpler template for stroke + drain + layer arm is `solid-emboss-pair` at 13620-13754.
- **18704** `if (scenario === 'watercolor-gradient') return` → add `if (scenario === 'relief-crest') return` (the shared stroke loop must not run a second drive — the scene drives its own rows).
- **19193** `const watercolorGradientReport = scenario === 'watercolor-gradient' && watercolorGradientCapture !== null ? watercolorGradientCapture : {}` → add the `reliefCrestReport` twin.
- **19242** `...watercolorGradientReport,` → add `...reliefCrestReport,` beside it (the shared `writeResult` keeps `digestPaper`/`digestTransparent`/`digestWhite`/`digestPigment` — required by run.mjs result parsing).
- **19346** closed-list guard ends `… && raw !== 'watercolor-gradient') {` → append `&& raw !== 'relief-crest'` before `) {`.
- **19353** error message: insert `"relief-crest", ` after `"watercolor-gradient", ` (tail `"edge-rim", "pickup-under" or "bristle-tip")` stays — pins rely on it).
- **18797-18801** — the scene inherits the pinned light: `engine.setLight({ azimuth: PROBE_LIGHT_AZIMUTH, elevation: PROBE_LIGHT_ELEVATION, intensity: light === undefined ? 1 : light })` (default intensity 1).
- Useful helpers: `solidSurfaceReport` 7781 (intensity 1 vs 0 held-field export twin, painted-texel mask from `exportCanvas('pigment')` alpha ≥ 8, mean/max/p95 luma delta), `meanRgbRect` 2862, `regionDigest` 7762, `screenPixels` 7844 / `digestScreenPixels` 7857 / `screenPairDiff` 7869, `digestCanvas` 487, `solidEmbossPair*` 10038-10056, `blenderStrokeParams` 10183, `blenderRun` 10225.

### `run.mjs` (`packages/efx-watercolor/probe/medium-engine/run.mjs`)

- **438** usage string ends `…|photo-tips|watercolor-gradient]` → append `|relief-crest]`.
- **512** closed list ends `… && scenarioRaw !== 'watercolor-gradient') {` → append ` && scenarioRaw !== 'relief-crest'` before `) {`.
- **514** error message: insert `"relief-crest", ` after `"watercolor-gradient", `.
- **640-641** `if (scenarioRaw === 'watercolor-gradient' && sizeRaw === undefined) size = 512` → add `if (scenarioRaw === 'relief-crest' && sizeRaw === undefined) size = 512`.
- Output path: `outDir = '/tmp/medium-engine'` (430), `resultPath = join(outDir, \`${gate}.json\`)` (1188) → `/tmp/medium-engine/relief-crest.json`. run.mjs NEVER writes baselines.

### `compare.mjs` — no edit needed

- Baseline mode compares `FIELDS` (199) against `join(here, 'baselines', \`${gate}.json\`)` (2964); `SCENARIO_INVARIANTS` (2638-2651) has no `watercolor-gradient` entry → a new scenario needs no registration. `watercolor-gradient` proves the pattern.

### Commands (from repo root)

```bash
node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-crest --scenario relief-crest
cp /tmp/medium-engine/relief-crest.json packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json
node packages/efx-watercolor/probe/medium-engine/compare.mjs relief-crest      # PASS
node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity  # PASS (neutral bytes untouched)
```

### Probe rows (spec gates)

`rows` keys: `darkCrestContrast`, `lightControl`, `flatNeutral`, `embossZero`, `replayDigest`, `liveVsCommitted`; capture shape like `watercolor-gradient.json` (`gate`, `scenario`, `brush`, `width`/`height` 512, `thresholds`, `rows`, `pass`, `verdict: 'MEDIUM-ENGINE CAPTURED'`).

- **`darkCrestContrast`** — dark stroke `#2a1a12` (CONTEXT); crest gain on vs the term-off **gate-0** control twin. Recommendation: the held-field intensity-1 vs intensity-0 export twin (the `solidSurfaceReport` pattern, 7789-7798, restores intensity after). At intensity 0, `studyShadeC = clamp(1 + 0·(studyShade − 1)) = 1` → `max(studyShadeC − 1.0, 0.0) = 0` → `crestLift = 0` exactly (the term is provably off; same reason "Light Intensity 0 → no crest light" UAT row 5). Read mean luma lift over painted texels (pigment alpha ≥ 8 mask); target ≥ +0.15 sRGB.
- **`lightControl`** — light pigment stroke; assert crests not clipped (the shader's `min(…, vec3(1.0))` bound holds; e.g. no pixel saturates / the lift stays under the paper-white ceiling). Pigment colour is Claude's discretion.
- **`flatNeutral`** — flat field: exact zero lift, digest equality with gain 0 (flat field → `nd = (0,0,1)` → `studyShade = 1` → `studyShadeC = 1` → `crestLift = 0`; the unlit export digest equals the lit export digest).
- **`embossZero`** — Emboss 0 → identity (`engine.setParams({ emboss: 0 })`, cf. 13667/13714; `solidAmp` 0 → `crestLift 0`, flat relief).
- **`replayDigest`** — replay digest equality (fresh-sheet replays agree; `watercolor-gradient` pattern).
- **`liveVsCommitted`** — screen digests equal (`screenPixels`/`digestScreenPixels`/`screenPairDiff`).

**No runtime knob isolates the crest term alone.** `crestLift` is compile-time (`RELIEF_CREST_GAIN`). Every runtime dial that zeroes `studyShadeC − 1` also kills the multiplicative study shade: `setLight({ intensity: 0 })` (unlit), `setSolidTuning({ shadeLift: 0 })` (`shadeLift` band min 0, `SOLID_TUNING_BANDS` 515), `setParams({ emboss: 0 })` (flattens relief). The probe/engine expose no shader-source override (`engine.g.program(S.displaySurfaceFS)`, Engine.ts:1374/7994; adapter options are `light` / `solidTuning` / `paperFondAligned` / `paperEmboss`). The intensity-0 twin is the clean "gate-0" control (see Assumptions A1).

### `harness.test.ts` pins (`probe/medium-engine/harness.test.ts`)

| Line | Pin | Update |
|---|---|---|
| 3562-3563 | closed-list substrings ending `&& raw !== 'watercolor-gradient')` / `scenarioRaw !== 'watercolor-gradient')` | append `&& … !== 'relief-crest')` |
| 3941, 4143, 4184, 4415, 4717, 4848, 4978 | RUN usage tail pins ending `\|…\|watercolor-gradient]` | append `\|relief-crest]` |
| 4650-4665 | `readdirSync(BASELINES).sort()` exact array | insert `'relief-crest.json',` between `'red-over-blue-50.json',` and `'tip-law-off-plain.json',` |
| 5179-5287 | watercolor-gradient describe block (registration pins 5204-5221, baseline structure 5223-5286) | copy as the template for a new `relief-crest` block; pin the new registration strings (`if (scenario === 'relief-crest') {`, `if (scenario === 'relief-crest') return`, report const, `...reliefCrestReport,`, `\|\| scenario === 'relief-crest'`, `&& raw !== 'relief-crest'`, RUN closed list, usage, size default), baseline shape (6 rows, thresholds, pass, verdict) |

Pin 5218 (`'"watercolor-gradient", '` comma-space) survives as long as the error-message insert keeps `"watercolor-gradient", ` followed by the new name.

## Test pins to update (package vitest)

| File:line | Current pin | Why it breaks | Fix |
|---|---|---|---|
| `src/playground/solidMarker.test.ts:254` | `expect((generator.match(/: '';/g) ?? []).length, 'ten surface-only fragments fall back to the empty string').toBe(10)` | the new `crestLiftAdd` fragment adds one `: '';` → 11 | update count + comment text |
| `src/playground/solidMarker.test.ts:438` | contiguous `'\n  float shade = neutralShade;\n  float crestGlint = neutralCrestGlint * (1.0 - solidW);\n  float occ = 0.0;\n  vec3 nSurf = vec3(0.0, 0.0, 1.0);'` | breaks only if `crestLift` is declared between 3930 and 3932 | declare it AFTER `vec3 nSurf` (3932) → pin stays green; else update pin |
| `src/playground/solidMarker.test.ts:484` | contiguous chunk `occ = gsum / … ;\n    float studyShadeC = clamp(…);\n    shade = neutralShade + solidW * (studyShadeC - neutralShade);` | breaks if the `crestLift = …` line goes between studyShadeC and the `shade =` line | insert AFTER the `shade = …;` line (3994) → pin stays green; else update pin |
| `src/playground/solidMarker.test.ts:1384` | `expectContains(variant, 'if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5){')` | the surface guard gains `&& crestLift == 0.0` (CONTEXT) | update to `'… && uPaperFond < 0.5 && crestLift == 0.0){'` |
| `src/playground/lightResponse.test.ts:176` | surface-branch guard `? 'if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5){'` | same | update the surface string (neutral string stays `'if (shade == 1.0 && crestGlint == 0.0){'`) |

**Recommended new pins** (same files): surface variants contain `float crestLift = 0.0;`, the compute line with `${glsl(RELIEF_CREST_GAIN)}`, the apply line; neutral `displayFS`/`displayLayerFS` contain no `crestLift` (add `'crestLift'` to the forbidden-token list at `solidMarker.test.ts` 213-239).

**Pins that must stay green untouched:** neutral emboss pins (`emboss.test.ts:178,227,260,284,285`; `lightResponse.test.ts:132-139`; `solidMarker.test.ts:195-239` neutral section) — proof of neutral byte-identity; sampler budget `decalNormal.test.ts:156-159` (`displayFS` 11 · `displayLayerFS` 15 · `displaySurfaceFS` 12 · `displaySurfaceLayerFS` 16) — no new sampler; `relief.test.ts`, `toothGate.test.ts`, `shaders.test.ts`; `solidTuning.test.ts:563` pins the `studyShadeC` text itself (unchanged). `solidMarker.test.ts:246` fragment-name list is a subset check (adding the new fragment name is optional, never breaks). No vitest config in the package → `pnpm --dir packages/efx-watercolor exec vitest run` discovers `probe/medium-engine/harness.test.ts` too.

## Skill docs to update (on disk)

1. `/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md`
   - `**Shading law (one source, displaySource).**` section lines 254-288. The sheen paragraph (280-288) states "a true additive white glint is out of scope" — add the crest-light surface law here (surface permutations only; `crestLift = solidAmp · max(studyShadeC − 1, 0) · RELIEF_CREST_GAIN`; additive `lit` with `vec3(1.0, 0.98, 0.94)`, `min(…, 1)` paper-white bound; neutral arm untouched).
   - "Exact neutral identity" (272-278) — can note the neutral arm is untouched by the surface crest term.
   - "Seams and files" table row at 313 lists `shaders.ts` (`displaySource` emboss block …) — add `RELIEF_CREST_GAIN` (`bristles.ts`) / `crestLift`.
2. `/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/surface-law.md`
   - Add a bold-lead paragraph after "**The hue tint is the study's whole-colour law**" (84-99) — the surface law doc's one-paragraph-per-law house style — describing the crest light + constant.
   - Update the `neutralGate` sentence at 176-177 (`neutralGate` reads `&& uPaperFond < 0.5`) to `&& uPaperFond < 0.5 && crestLift == 0.0`.
   - Optional: the study-term summary at 10-15 and the probe gate line 254-260.

## Pitfalls

1. **Neutral compile break / byte drift** — the neutral arm declares only `float shade = 1.0;` / `float crestGlint = 0.0;` (shaders.ts 4003-4004). Any unconditional mention of `crestLift` fails the `displayFS`/`displayLayerFS` GL compile and breaks the `neutral-identity` baseline. Gate the declaration (surface arm), the compute (inside the surface-only study block) and the apply (new `surface ? … : ''` fragment) — never share the line.
2. **The `: '';` count pin** — `solidMarker.test.ts:254` pins 10 fragments; the new `crestLiftAdd` makes 11 (update pin + comment).
3. **Contiguous-chunk pins** — `solidMarker.test.ts:438` and `:484`; choose insertion points (after 3932 / after 3994) to keep both green.
4. **Guard pins** — `solidMarker.test.ts:1384` and `lightResponse.test.ts:176` break on the CONTEXT-mandated `&& crestLift == 0.0` gate extension (update); the neutral-arm string stays `if (shade == 1.0 && crestGlint == 0.0){`.
5. **Sampler budget stands** (11/15/12/16) — no new sampler/uniform; do not touch `decalNormal.test.ts`.
6. **Mode 5** (`reliefShade` export, 4302-4305) exports `shade` + `crestGlint` only — never fold `crestLift` into `crestGlint`.
7. **Baseline is committed by hand** — run.mjs writes only `/tmp/medium-engine/relief-crest.json`; copy it into `baselines/`. The run must still emit the four digest strings (`digestPaper`/`digestTransparent`/`digestWhite`/`digestPigment`) — keep the shared `writeResult` spread.
8. **Sheet size default** — without the run.mjs 640-641 style `size = 512` line for `relief-crest`, the run uses the default sheet size and the baseline width/height break.
9. **Probe scene needs `solidScene` membership** (probe.ts 12854) — without the styled off-screen canvas `fitCanvas` collapses the drawing buffer to 2×2.
10. **Gain calibration loop** — edit `RELIEF_CREST_GAIN` in `bristles.ts` (2.0 → 2.5 → 3.0 → 4.0), re-run the probe each step (run.mjs bundles src each run — no separate build), stop when `darkCrestContrast` ≥ +0.15 sRGB and `lightControl` unclipped; commit the tuned constant + the re-baselined `relief-crest.json`.
11. **`litLinear` neutral-condition line (4396) is shared** — leave untouched (out of scope; neutral byte-identity).
12. **`baselines/` exact-list pin** — `harness.test.ts` 4650-4665 compares `readdirSync(BASELINES).sort()` exactly; forgetting `'relief-crest.json'` fails the harness test after the file is copied.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | "the term-off gate-0 control twin" is the intensity-0 held-field export twin (studyShadeC = 1 → crestLift = 0 exactly; same sheet, light restored after) | Probe rows | If a literal gain-0 shader twin is expected, the probe has no shader-override hook — would need an engine change (out of scope). Low risk: the intensity-0 twin is the only in-scope way to force `crestLift == 0` at runtime, and it matches UAT row 5 semantics. |

## Open Questions

None — all four decisions are locked in CONTEXT.md; the remaining choices (`lightControl` pigment colour, probe stroke geometry, comment/skill wording) are Claude's discretion and carry recommendations above.

## Sources

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` — the task authority (law, anchors, probe rows, gates, UAT rows, non-goals).
- `packages/efx-watercolor/src/playground/shaders.ts` — anchors read this session (9-14, 26, 3894-4008, 4128-4152, 4288-4402).
- `packages/efx-watercolor/src/playground/bristles.ts` — 336-380, 480-560.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts`, `lightResponse.test.ts`, `decalNormal.test.ts` — pins read this session.
- `packages/efx-watercolor/probe/medium-engine/probe.ts` (12845-12860, 13450-13480, 13615-13645, 17810-17840, 18685-18715, 18795-18805, 19193, 19235-19252, 19346-19353), `run.mjs` (430, 438, 512, 514, 640-641, 1188), `compare.mjs` (199, 2638-2655, 2941-2964), `harness.test.ts` (3562-3563, 3941-4978, 4615-4668, 5179-5287).
- `.claude/skills/efx-paint-emboss-light/SKILL.md` (254-329), `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` (full).
