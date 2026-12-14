# Quick 261206-dui: Solid Bristle Q2 (relief map adaptation) — Research

**Researched:** 2026-12-06
**Domain:** efx-watercolor display shader, bristle gather generator, probe harness — all in-repo, no external packages
**Confidence:** HIGH — every discrete anchor below was re-read in this session

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Surface-law gate (sticky sheet flag)
- The first Solid Bristle stroke marks the sheet; from then on the whole sheet
  renders the study surface law. Existing brushes never set the flag, so their
  renders and relief bytes stay byte-identical by construction.
- The flag is sheet-sticky like `bristleContent`: it must ride the sheet
  snapshot (`captureSheet`/`restoreSheet`, `SheetSnapshot`) so a key revisit or
  an adopted bake sheet keeps the law, and `clear()`/`resetSheet()` drop it.
- Consequence accepted: a sheet mixing Solid Bristle with other brushes is
  re-lit whole by the new surface.
- A new per-pixel law mask target is OUT (the spec allows one only if the
  measurement proves the need).

#### Film path (keep the shipped R16F thickness, normalize in the display)
- No deposit change: the engine's additive R16F relief thickness and its
  per-dab writers (`reliefFS`, `bristleReliefFS`) are untouched, so existing
  relief bytes and the raw relief digest are identical by construction.
- The study's bounded film is a DISPLAY mapping of the existing tooth-gated
  thickness (the gather's coverage already gates the deposit by the tooth),
  calibrated so the surface pass reads the study's film range.
- R16F vs R32F is decided by measurement: half-float precision on the ±1/±2 px
  surface gradients; keep R16F unless the gate proves banding. A precision
  failure would need a response-only second target — report before adding one.

#### Tooth source (paper height channel, one tooth for both)
- `paper.g` — the document-space, full-resolution RGBA8 paper height the stamps
  already read — is THE tooth for the Solid Bristle response, driving both the
  deposit gate (response-gated gather threshold calibrated to this field) and
  the lit relief burial (`tooth × depth × exp(−film × 400)`).
- The procedural `grainHeight` (streak-rotated) is not the display's tooth.
- The existing paper path stays untouched for existing brushes (paper presets,
  `uTexture` strength, non-bristle stamps byte-identical).

#### Light & constants (document light + study preset)
- The sheet's existing `LightSettings` (DEFAULT_LIGHT 130°/38°/1) drive the new
  surface, consistent with the shipped emboss law; no second light.
- The study's law constants are baked in: wide diffuse normal mix 0.8,
  central differences at ±1 and ±2 px, 8-direction groove occlusion at radii
  3/7, hue-tinted shadow, flat-paper-subtracted Blinn gloss, shadeLift 0.7,
  shade floor/ceiling 0.55/1.45, cavity 0.07, gloss 0.06, shine 33,
  bodyGrain 0.35, paperDepth calibrated to the engine's paper channel.
- No new UI sliders; the law is a response-gated display law.

### Claude's Discretion
- Shader organisation (uniform-gated block inside `displaySource` vs a
  generated variant), uniform names, and the exact normalisation constant
  mapping R16F thickness → the study's film, provided existing brushes render
  byte-identically (a uniform gate that evaluates to no-op) and both display
  variants (`displayFS`, `displayLayerFS`) share ONE source.
- Probe scene names, gate names and report fields (additive only), the
  cost-measurement method at 1080²/2K within the probe harness, and the exact
  test split between unit pins and probe gates.

### Deferred Ideas (OUT OF SCOPE)
None recorded — CONTEXT.md has no `## Deferred Ideas` section. The SPEC's §Q2
Non-goals also stay out: the Q1 tracer, record fields beyond the existing,
pickup/pressure, UI sliders, and a new render target unless measurement proves
it [CITED: SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md:144-146].
</user_constraints>

## Summary

Q2 ports spike-012's relief system (bounded film + tooth burial + rich surface pass) as a NEW engineered law gated to the Solid Bristle response, with a hard byte-identity contract for every existing brush. The governing identity mechanism in this codebase is **permutation generation**: one generator emits a neutral text (literally the pre-change bytes) and a law-bearing variant, and the engine selects a compiled program — code added anywhere shifts driver codegen by ~1 LSB, so an in-shader "disabling uniform" is not identity-safe [VERIFIED: packages/efx-watercolor/src/playground/shaders.ts:1041-1043 — "Adding code to a program shifts the driver's codegen by ~1 LSB even when the new block never runs. The law therefore ships as a PERMUTATION from this ONE generator:"]. The research below applies that pattern twice: a third template parameter on `displaySource` (display side) and a third combination of `bristleGatherSource` (deposit side).

The sticky sheet flag mirrors `bristleContent` at every plumbing site; the Studio's frame/persistence path is `engine.clear()` then `restoreSheet(cached)` [VERIFIED: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:950, 1243, 1314], so the flag must ride `SheetSnapshot`. `DocumentSnapshot` needs nothing: `restore()` has no production consumer and already leaves `bristleContent` stale — the new flag mirrors that precedent, and the gap is flagged, not widened.

The deposit gate is brush-strict (selected by `bristle-solid` per stroke — never by the sheet flag), so a marked sheet re-lights whole (accepted) but can never change another brush's deposit or relief bytes. R16F stays unless the gradient gate fails; if it fails, report before adding any target (a response-only R32F target would also break the one-thickness-target pin). The "engine budget" in the SPEC's cost gate has NO recorded number anywhere — it must be operationalized with the user (Assumption A1).

**Primary recommendation:** Land in three law waves behind an instrument-only wave: W0 probe instrumentation + pre-change captures (no refresh), W1 display surface law + sticky flag, W2 gather deposit gate + precision measurement, W3 packaged cost + Studio UAT. All identity guarantees follow by construction; the probe gates only prove them.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Study surface shading (film + buried tooth, occlusion, gloss) | Display shader (`displaySource` variants) | — | A display law over existing fields; no deposit change (locked) |
| Deposit tooth gate | Bristle gather generator (`bristleGatherSource` surface variant) | — | The gather owns the per-dab threshold; its coverage already gates all three writers |
| Sticky "sheet carries the law" state | Engine sheet state (`SheetSnapshot`) | App sheet cache (AquarelleCanvasLayer) | Sheet-sticky like `bristleContent`; rides the existing snapshot seam |
| Raw relief identity proof | Probe harness (instrument only) | — | No raw relief digest exists today; must be added additively |
| Precision decision (R16F vs R32F) | Probe measurement over the relief target | — | SPEC open ruling: decided in Q2 by measurement |

## Findings

### A. Surface block injection — a third `displaySource` template parameter; program selection IS the gate

**Verified facts.**
- One generator, two shipped outputs, layer text injected as empty strings: `function displaySource(layer: boolean): string {` [VERIFIED: shaders.ts:2785]; `export const displayFS = displaySource(false);` [VERIFIED: shaders.ts:3136]; `export const displayLayerFS = displaySource(true);` [VERIFIED: shaders.ts:3144]. Generator doc: "The layer text is injected as empty strings into the shipped variant, so the two can never drift structurally." [VERIFIED: shaders.ts:2782-2784].
- The layer union-thickness tap helper: `const reliefAt = (uv: string) => layer ? \`texture(uRelief, ${uv}).x + (...)layerAeff * texture(uLayerRelief, ${uv}).x)\` : \`texture(uRelief, ${uv}).x\`` [VERIFIED: shaders.ts:2859-2862].
- Paper texel: `vec4 paper = mix(texture(uPaper, uv), vec4(0.5), uFlat);` [VERIFIED: shaders.ts:2951]. Channel law: "r = lit relief (0.5 flat), g = height, b = mottle, a = fleck." [VERIFIED: shaders.ts:2627-2628].
- Emboss block to replace in the surface variant: five relief taps ±1, `float shade = 1.0;` … `shade = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.0, EMBOSS_SHADE_MAX);` [VERIFIED: shaders.ts:2994-3028]; constants `const float EMBOSS_GAIN = 2.3;` / `const float EMBOSS_SHADE_MAX = 1.5;` / `const float EMBOSS_SPEC_GAIN = 1.0;` / `const float EMBOSS_SPEC_GLOSS = 16.0;` / `const float EMBOSS_SPEC_DEPTH_LO = 0.05;` / `const float EMBOSS_SPEC_DEPTH_HI = 0.35;` [VERIFIED: shaders.ts:2897-2911].
- Mode sinks: mode 4 `o = vec4(pigment * alpha * shade, alpha);` [VERIFIED: shaders.ts:3087]; mode 2 `o = vec4(lit, 1.0);` [VERIFIED: shaders.ts:3097]; `vec3 paperCol = paperColour(paper, uMode == 3 ? vec3(1.0) : uPaperTint);` [VERIFIED: shaders.ts:3102]; `vec3 litLinear = shade == 1.0 ? rgb : fromSRGB(lit);` / `vec3 col = litLinear * paperCol;` [VERIFIED: shaders.ts:3114-3115]; `o = vec4(toSRGB(col), 1.0);` [VERIFIED: shaders.ts:3127].
- Every uniform the surface law needs is already declared and bound by `drawDisplay`: `uPaper` unit 5 [VERIFIED: Engine.ts:5160], `uRelief` unit 7 [VERIFIED: Engine.ts:5187], light azimuth/elevation/intensity [VERIFIED: Engine.ts:5197-5201], `uSpecHalf` [VERIFIED: Engine.ts:5211], `uFlat` [VERIFIED: Engine.ts:5178].

**Recommended mechanism (decisive).**
- Change the generator to `function displaySource(layer: boolean, surface = false): string`. `surface = false` emits the exact current text → `displayFS` / `displayLayerFS` stay byte-identical by construction; the existing emboss/parity/purity pins stay green untouched.
- Add two generated exports: `displaySurfaceFS = displaySource(false, true)` and `displaySurfaceLayerFS = displaySource(true, true)`. The surface block is ONE template string interpolated identically into both, so the two variants can never drift — the same parity-by-construction pin that guards the emboss today [VERIFIED: packages/efx-watercolor/src/playground/emboss.test.ts:299-302 — "carries the identical term in displayLayerFS — live layer parity by construction"].
- In the surface variant, replace ONLY the `float shade = 1.0; { … }` block (2994-3028) with the study surface block, and insert the paper-term modulations around `paperCol`/`col` (3102-3127). Keep the `shade` variable contract so the shipped `lit`/pigment/alpha lines (3038-3088) are reused verbatim. No new sampler, no new uniform, no new target.
- **The gate is program selection, not a uniform.** `drawDisplay` picks among four programs (display / displayLayer / displaySurface / displaySurfaceLayer) keyed on `layerLive` [VERIFIED: Engine.ts:5151-5153 — `const p = layerLive ? this.programs.displayLayer : this.programs.display;`] AND the new sheet flag. The surface pair compiles LAZILY on the first marked render, mirroring `this.gatherLaw ??=` [VERIFIED: Engine.ts:4324-4329; lazy-compile pins at featherNoise.test.ts:552-553]. This is strictly stronger than a "uniform gate that evaluates to no-op": an uncompiled program cannot shift any other program's bytes.
- **Mode discipline** (follows the shipped emboss's own split; no new mode machinery):

| Mode | Surface law does | Alpha |
|---|---|---|
| 4 pigment (Studio compositor live) | study normal/shade folded into `shade`; scales premultiplied pigment only | untouched (darkness alpha; 3084-3087 unchanged) |
| 2 transparent export | shade on the transmittance only (`lit`) | opaque 1.0 (3097) |
| 0 screen | paper tint `·(0.976 + 0.035·th)`, paper shade `1 + 0.10·(shade−1) − 0.25·occ`, additive flat-paper-subtracted glint after `col` | 1.0 |
| 1 paper export / 3 white export | same paper terms (mode 3 keeps the white base at 3102) | 1.0 |

- **Whole-sheet law, by design.** Unlike the emboss (a zero-gradient term, inert on flat paper), the study surface lights the buried tooth and paper terms everywhere — this IS the accepted "re-lit whole" consequence and why the flag is sheet-sticky. The burial (`tooth × depth × exp(−film × 400)`) rides the same `surf` field the normals sample, so it works in mode 4 through the pigment shade while paper TINT stays structurally absent from mode 4.
- **uFlat honesty.** Gate every study term by `(1.0 - uFlat)`, like the shipped block does at 3026, so region picking stays truthful on a marked sheet.
- **Exports of a marked sheet bind the surface program too.** Program selection must NOT reuse `layerLive`'s `target === null` condition for the surface flag — the sheet carries the law, and capture parity (live vs committed) demands the same shading in both; `layerLive` keeps choosing only between layer and non-layer variants within the marked/unmarked pair.

### B. Sticky flag plumbing — mirror `bristleContent` at seven sites; DocumentSnapshot untouched

`bristleContent` is the exact precedent: interface field [VERIFIED: Engine.ts:272 — `bristleContent: boolean;`], engine field [VERIFIED: Engine.ts:784 — `private bristleContent = false;`], captured [VERIFIED: Engine.ts:1667 — `return { whole, bristleContent: this.bristleContent, wetPeak: this.wetPeak, wetAgo: … };`], restored [VERIFIED: Engine.ts:1684 — `this.bristleContent = s.bristleContent;`], dropped by wipe [VERIFIED: Engine.ts:2718 and 2746 — `this.bristleContent = false;`], set once per stroke [VERIFIED: Engine.ts:4087-4091 — `private beginBristles(radiusValue: number): void { … this.bristleContent = true;`].

| # | Site | Anchor | Change (recommended name `surfaceLaw`) |
|---|---|---|---|
| 1 | Engine field beside `bristleContent` | Engine.ts:784 | `private surfaceLaw = false;` |
| 2 | Set once per Stroke in `stamp()` | Engine.ts:3496-3500 (`const bristle = isBristleResponse(b); if (bristle && this.bristleStroke !== s) {`) | inside the block: `if (b.id === 'bristle-solid') this.surfaceLaw = true;` — deterministic from the stroke script; the predicate exists [VERIFIED: brushes.ts:349 `'bristle-solid',` inside `BRISTLE_RESPONSE_IDS`; brushes.ts:703 `id: 'bristle-solid', name: 'Solid Bristle', …`] |
| 3 | `SheetSnapshot` | Engine.ts:270-280 | add `surfaceLaw: boolean;` beside `bristleContent` |
| 4 | `captureSheet` | Engine.ts:1665-1668 | carry `surfaceLaw: this.surfaceLaw` |
| 5 | `restoreSheet` | Engine.ts:1679-1696 | `this.surfaceLaw = s.surfaceLaw === true;` beside the 1684 line |
| 6 | `clear()` | Engine.ts:2718 | `this.surfaceLaw = false;` |
| 7 | `resetSheet()` | Engine.ts:2746 | `this.surfaceLaw = false;` |
| 8 | `drawDisplay` program pick + lazy compile | Engine.ts:5151-5153; 669-672 pattern | four-way selection; `surfacePrograms ??=` first marked render |

**Explicitly NOT changed.** `DocumentSnapshot` [VERIFIED: Engine.ts:289-296] — no `bristleContent` today; `restore()` [VERIFIED: Engine.ts:1699-1749] never touches it and has no production caller (the Studio path is clear()+restoreSheet: AquarelleCanvasLayer.tsx:1243, 1314, then 950/1263). Mirroring the precedent here keeps the quick honest: restore() would leave the new flag stale exactly as it leaves `bristleContent`; record the gap in the SUMMARY, do not widen the quick. Undo does not un-mark (the decision is "from then on the whole sheet renders" — sticky until clear/reset).

### C. Deposit gate on `paper.g` — third generator combination, brush-strict selection

**Recommended mechanism (decisive).**
- Generalize to `export function bristleGatherSource(extended: boolean, surface = false): string` [current signature VERIFIED: shaders.ts:1051]. `surface = false` emits the exact current texts, so `BRISTLE_GATHER = bristleGatherSource(true)` [VERIFIED: shaders.ts:1767] and `BRISTLE_GATHER_NEUTRAL = bristleGatherSource(false)` [VERIFIED: shaders.ts:1769] and every consumer stay byte-identical; the Spec-11 permutation pins (featherNoise.test.ts:484-485) stay green without edits.
- Add four surface consumers (deposit, cover, relief, cover-layer) composing a new `${BRISTLE_GATHER_SURFACE}` — a mirror of the extended consumer set (the extended programs are `bristleDepositExtendedFS`, `bristleCoverExtendedFS`, `bristleReliefExtendedFS`, `bristleCoverLayerExtendedFS` [VERIFIED: Engine.ts:4324-4329]). The surface variant composes on the EXTENDED body (feather law included): Spec 11's extended law is identity-equivalent at its neutral anchor, so selection need not read the feather sliders and one permutation replaces two.
- **Selection is brush-strict, per stroke:** `this.brush.id === 'bristle-solid'` → surface programs; else the existing `featherLawActive()` logic [VERIFIED: Engine.ts:4338-4344]. Decoupled from the sticky flag on purpose: a marked sheet re-lights (display) but never changes another brush's deposit or relief bytes.
- The gate itself: swap the TOOTH band of `float height = mix(grainHeight(css, uAxis), 0.5, rimClean);` [VERIFIED: shaders.ts:1104; neutral twin at 1173] to read `texture(uPaper, vUv).g` through calibration uniforms; keep the streak/cloud bands (they carry the Q1-approved broken-lane character). The threshold consumer stays `float threshold = uGrain * (1.0 - height) - 0.25 + featherShift;` [VERIFIED: shaders.ts:1582]. The surface variant declares `uniform sampler2D uPaper;` and its calibration uniforms; everything else is bound by the ONE binder.
- Sampler unit: gather units 0-10 are taken (0-4 reservoirs/tip, 5/6 smear snapshots, 7 times, 8/9 prev, 10 prevCover) [VERIFIED: Engine.ts:4348-4455]; unit 11 is free. Bind it UNCONDITIONALLY like the Spec-11 pair — "the neutral program does not declare them (missing locations are null)" [VERIFIED: Engine.ts:4380-4382].
- Calibration constants live in `bristles.ts` and arrive as uniforms (the Spec-11 pattern, e.g. `uFeatherReach` bound at 4367). Starting values are ASSUMED (A2).
- **Burial is NOT in the gather.** The study's film-coupled arm (`min(0.65, h·12)`) reads accumulated height — a feedback read the gather cannot make. The locked decision pairs burial with the DISPLAY lit relief; implement it there only.
- Ship vs gate: ship the gate in its own wave behind the A/B look gate (pre-change captures + Studio UAT). Frozen-seam check: tip law untouched [VERIFIED: SPECS/…:143 — "Frozen. The 261203-h8x tip sampling (no tip changes in this quick)."]; existing brushes byte-identical by construction; no new target; paper path untouched for existing brushes. No conflict.

### D. R16F precision measurement — gradient-vs-ulp gate with a law-mismatch discriminator

**Design (probe instrument, additive report fields).**
- Read the relief target directly with `readHalf` — the established instrument [VERIFIED: packages/efx-watercolor/probe/medium-engine/probe.ts:7341-7351 — `const rows = internals.g.readHalf(internals.relief.views[0]!, sheet, sheet, 1, { x0, y0, x1, y1 })` inside `reliefBandStats`].
- Over the stroke band, compute: median covered height `h̄` (h > 0), `u = ulp_half(h̄)` (2^(floor(log2 h̄) − 10)), median / p5 / p95 of `|d1| = |(h(x+1) − h(x−1))/2|` and `|d2| = |(h(x+2) − h(x−2))/4|`, and `zeroFrac` (fraction of interior samples with d1 exactly 0).
- **PASS (keep R16F):** `median|d1| ≥ 4·u` — the lit gradient spans at least four quantization steps, so the ±1/±2 px normals carry ≥ 4 distinguishable levels and cannot band.
- **Precision-vs-law discriminator:** (a) precision loss has a quantization signature — gradient mass clustered at multiples of `u`, raised `zeroFrac`, while the band's mean/peak/roughness still match calibration; (b) half-float ulp is relative to h, so re-running the same stroke at 2K must NOT move the gradient statistics — if canvas size moves them, the cause is the law/sampling, not precision; (c) law mismatch shows as mean/peak off calibration or roughness scaling with the normalisation constant.
- **FAIL → STOP and report** before adding a response-only R32F target: the film path is frozen and the pack pins exactly one thickness allocation [VERIFIED: packages/efx-watercolor/src/playground/relief.test.ts:131-140 — one match and it must be `this.relief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);`]. A precision failure needs an explicit user ruling (the same SPEC open ruling: "Relief precision: R16F vs R32F decided in Q2 by measurement" [VERIFIED: SPECS/…:224]).

### E. Probe gates — the minimal runnable set

Harness facts: the committed reference is never written by the gate runner — "Writes /tmp/medium-engine/<name>.json. The committed reference lives at probe/medium-engine/baselines/<name>.json and is NEVER written by this script — a gate run must not be able to move its own target." [VERIFIED: run.mjs:376-378]. Compare modes: FIELDS/DIGESTS [VERIFIED: compare.mjs:198-199]; additive blocks "compared when both sides carry them" (the RELIEF_SMOOTH_FIELDS precedent) [VERIFIED: compare.mjs:201-211]; `REFERENCE_OPTIONAL` exists only for one pre-pigment baseline [VERIFIED: compare.mjs:232-235]. `--brush <id>` exists [VERIFIED: run.mjs:105, 236, 396]. bakeMs/renderMs are printed, never compared (cost recorded, not gated — CONTEXT). No committed baseline references `bristle-solid` (verified by grep over baselines/), so no shipped baseline can be invalidated by the solid row's look change.

| Gate | Scene / command | Bar |
|---|---|---|
| G1 raw relief byte-identity, existing brushes | instrument-only `digestRelief` added to captures; `--scenario neutral-identity`, `watercolor-50`, `bristle-tip`, `emboss-smooth` (bristle-round / non-bristle); `compare.mjs <gate> --other /tmp/q2-pre-<gate>.json` | every `digestRelief` equal; export digests equal to committed baselines and the SPEC frozen pairs (acrylic `1379f37c / 5572b9d4 / f3726c85 / f015702d`; watercolor `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` [VERIFIED: SPECS/…:34-37]). **No baseline refresh on pass** (Q1 precedent: "No baseline was refreshed; every compare ran against the committed files"). |
| G2 new-response relief present | `--scenario bristle-tip --brush bristle-solid --size 1080` (+2K) | `reliefBandStats` mean/peak/roughness > 0 and differ from the pre-change solid capture (the gate changes the response's coverage by design) |
| G3 study surface provably differs from shipped emboss | same solid scene, post-change capture vs `/tmp/q2-pre-…`; `compare.mjs <gate> --differs-from <pre>` | all three DIGESTS differ, dims agree [VERIFIED: compare.mjs:3377-3429 — any `equal` digest fails the verdict; dimension mismatch fails at 3393-3399; DIGESTS at 198] |
| G4 per-stroke determinism | same script twice (`--other` same-session equality); re-bake parity (committed == re-baked); plus a determinismContract arm | byte-identical bytes/digests |
| G5 live↔committed parity | edge-rim Committed/Live pairs with the solid brush and Edge 100 (`--scenario edge-rim --brush bristle-solid --edge 100`); the capture fields exist (`edgeRimLightLateralCommitted/Live`, `edgeRimLightTipCommitted/Live` [VERIFIED: probe.ts:6666-6671]); `edgeRimScript` hardcodes `brushId: 'bristle-round'` twice [VERIFIED: probe.ts:6149, 6156] — extend with a brush/params operand, default unchanged | within `EDGE_POLISH_P95 = 1` (1/255) [VERIFIED: compare.mjs:1622] |
| G6 packaged cost | `--size 1080` and `--size 2048`, marked solid scene | cost printed (bakeMs/renderMs + the new occlusion reading); "within the engine budget" has NO recorded number — A1 checkpoint |

Instrumentation to add (W0, additive only): (1) `digestRelief` = FNV-1a over the full-sheet `readHalf` of `internals.relief.views[0]` on every capture — NOT in `FIELDS` (would force re-baselining); compare it via the "when both sides carry them" block pattern, exactly like the smooth/blur field groups. (2) A `surfacePrecisionReport` (D's stats, printed). (3) The edge-rim brush operand. Pre-change captures come from an INSTRUMENT-ONLY commit (the Q1 `/tmp/q1-pre-baseline/` workflow); baseline files are never touched.

Occlusion cost note: the surface block per fragment ≈ 9 surf samples for the ±1/±2 normals (each = 1 relief + 1 paper fetch) + 8 directions × 2 radii = 16 surf samples for the groove occlusion → ~50 texture fetches vs the shipped emboss's 5 relief taps. This block is the cost driver to measure at both sizes; the 8-way occlusion reading must be reported separately.

### F. Test/pin strategy — one new pin file; every existing law pin stays green unchanged

New `packages/efx-watercolor/src/playground/surfaceLaw.test.ts`:
1. **Neutral purity:** `displayFS` / `displayLayerFS` contain none of the surface tokens (e.g. `uSolidTooth`, `shadeLift`, the ±2 texel tap, the occlusion loop); the emboss needles still match exactly (no byte drift).
2. **Surface tokens present** in `displaySurfaceFS`: ±2 texel central-difference taps, wide mix 0.8, 8-direction loop with radii 3/7, `0.7` shadeLift, floor/ceiling `0.55`/`1.45`, cavity `0.07`, gloss `0.06`/shine `33`, bodyGrain `0.35`, `exp(−h*400)` burial.
3. **One source, both variants:** each surface needle appears identically in `displaySurfaceFS` and `displaySurfaceLayerFS` (mirror the emboss parity pin, emboss.test.ts:299-302); the layer variant carries the layer `reliefAt` union text (2859-2862).
4. **Declaration parity:** the surface variants' sampler-name set equals `displayFS`'s shipped ten (`uCover, uFixedA, uFixedB, uInkA, uInkB, uPaper, uRef, uRelief, uUnderlay, uWet` — pinned today at emboss.test.ts:286-289).
5. **Flag plumbing:** `Engine.ts` contains the seven sites from B (field, stamp set on `b.id === 'bristle-solid'`, SheetSnapshot field, captureSheet carry, restoreSheet assign, clear/resetSheet false, drawDisplay selection).
6. **Lazy compile:** `this.surfacePrograms ??=` + `S.displaySurfaceFS` / `S.displaySurfaceLayerFS` appear only inside the lazy block (the featherNoise.test.ts:552-553 pattern).
7. **Gather surface variant:** `bristleGatherSource(true)`/`(false)` exports unchanged (featherNoise pins 484-485 stay green); `bristleGatherSource(true, true)` carries the feather-law body AND `texture(uPaper, vUv).g`; neutral and extended texts contain no `uPaper`; `bindGather` binds `uPaper` at unit 11 unconditionally.
8. **Selection is brush-strict:** the gather selection reads `this.brush.id === 'bristle-solid'` (pin the source line); the flag never enters gatherProgram.

Files that must stay green WITHOUT edits: `emboss.test.ts` (five taps / ten samplers / two normalize at 277-297; displayLayerFS parity at 299-302), `featherNoise.test.ts` (permutation identity 484-485; neutral purity + lazy-compile pins), `relief.test.ts` (one HALF_FLOAT_R allocation at 131-140; the three drawRelief sites), `scattering.test.ts`, `determinismContract.test.ts` (the two-run arm at 318; emboss arms at 368-404 as the template for an optional surface arm), `harness.test.ts` (probe-harness contract).

### G. Pitfalls — see `## Common Pitfalls`

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json` [VERIFIED: .planning/config.json:13], so this section is required.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (package script `"test": "vitest run"` [VERIFIED: packages/efx-watercolor/package.json:63]; no package vitest config — defaults) |
| Config file | none — package defaults; repo `test_command` is `pnpm --filter efx-motion-editor exec vitest run` [VERIFIED: .planning/config.json:15] |
| Quick run command | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/surfaceLaw.test.ts src/playground/emboss.test.ts src/playground/featherNoise.test.ts src/playground/relief.test.ts` |
| Full suite command | `pnpm --filter @efxlab/efx-watercolor exec vitest run` (package) and `pnpm --filter efx-motion-editor exec vitest run` (app gate, after `pnpm --filter @efxlab/efx-watercolor build` rebuilds dist) |

### Gates → Test Map
| Gate (from CONTEXT/SPEC) | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| Identity: raw relief digest, existing brushes | neutral gather/display texts unchanged; flag never fires | unit (text pins) + probe | surfaceLaw pins + G1 `run.mjs`/`compare.mjs --other` | ❌ surfaceLaw.test.ts is Wave 0; probe `digestRelief` is Wave 0 |
| New-response relief present | solid gather writes tooth-gated thickness | probe | G2 reliefBandStats capture | ❌ (reliefBandStats exists; scene operand exists) |
| Surface ≠ shipped emboss | new display law renders differently on a marked sheet | probe (`--differs-from`) | G3 | ❌ pre-change capture set is Wave 0 |
| Live↔committed parity | surface law identical open-layer vs committed | probe | G5 (edge-rim + solid brush operand) | ❌ brush operand is Wave 0 |
| Per-stroke determinism | replay == first paint | unit + probe | determinismContract arm; G4 same-session `--other` | ✅ pattern exists (determinismContract.test.ts:318) |
| Cost 1080²/2K + occlusion | within engine budget | probe (printed) | G6 | ❌ precision/occlusion report is Wave 0/2 |
| Sticky flag plumbing | snapshot carries, wipe drops, first solid stroke sets | unit | surfaceLaw.test.ts pins + captureSheet/restoreSheet text pins | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** quick run command (surfaceLaw + emboss + featherNoise + relief).
- **Per wave merge:** full package suite; plus the probe gates for that wave.
- **Phase gate:** full package suite + app suite (after dist rebuild) + the full probe gate set; Studio UAT row recorded last.

### Wave 0 Gaps
- [ ] `packages/efx-watercolor/src/playground/surfaceLaw.test.ts` — the new pin set (F).
- [ ] Probe `digestRelief` instrumentation + `surfacePrecisionReport` fields (additive; NOT in FIELDS).
- [ ] Edge-rim brush/params operand (probe.ts:6127-6160 default unchanged).
- [ ] Instrument-only pre-change capture set in `/tmp/q2-pre/` (neutral-identity, watercolor-50, bristle-tip, emboss-smooth × solid/round as applicable) with G1 equality proven against committed baselines — no refresh.

## Common Pitfalls

1. **Editing the neutral text "harmlessly".** What goes wrong: a token added to `displaySource(false)` or `bristleGatherSource(false)` shifts driver codegen ~1 LSB and every identity digest moves. Why: driver codegen is text-sensitive even for dead code [VERIFIED: shaders.ts:1041-1043]. Avoid: all new law lives inside the `surface` parameter branch; the neutral branch is the current text verbatim; prove with the text pins + G1.
2. **Applying the deposit gate sheet-wide.** What goes wrong: coupling the gather variant to the sticky flag changes bristle-round/pen deposit bytes on a mixed sheet — breaking "existing brushes byte-identical by construction". Avoid: gather selection is `brush.id === 'bristle-solid'` only; the flag governs the display alone.
3. **Paper terms leaking into mode 4 or mode 2.** What goes wrong: the Studio compositor (mode 4) stacks with real alpha over the app's own paper; adding paper tint/shade there double-papers and breaks live/committed alpha parity; mode 2 is the transmittance storage format. Avoid: the mode table in Finding A; alpha lines 3084-3087 untouched.
4. **Forgetting the layer variant's union thickness.** What goes wrong: the live open stroke lights only committed relief while committed lights the union — the parity gate fails at the layer edge. Avoid: the surface block samples through the SAME `${reliefAt(...)}` helper; parity pin in F3; G5 measures it.
5. **Refreshing a baseline to make a gate pass.** What goes wrong: moving a pinned target destroys the identity evidence; the shipped baselines predate the emboss/sheen/gather and are identity references, never convenience snapshots. Avoid: baselines are read-only; pre-change captures live in /tmp; on equal digests no refresh, on unequal digests STOP and diagnose.
6. **Committing the generated probe bundle.** `probe.bundle.js` is esbuild output (gitignored, rebuilt by run.mjs) — never stage it.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The "engine budget" for G6 has no recorded number in the SPEC or anywhere in-repo; the cost gate needs a user-named bar at plan time (e.g. a % over the shipped emboss display cost at 1080²) | E/G6 | The cost wave cannot pass/fail without it; planner must add a checkpoint |
| A2 | Calibration constants (R16F thickness → study film normalisation, paper-tooth remap lo/hi, burial depth, surf gain 100) are STARTING values seeded from the study, tuned on the probe | C/D | Look calibration iterations; values live in one place (bristles.ts) by design |
| A3 | The study equations ported in CONTEXT (surf = h·relief·100 + paperAt; paperAt = tooth·paperDepth·6·max(exp(−h·400), bodyGrain); the shade/cavity/gloss chain) are taken as canonical from the spike sources, not re-derived here | All findings | If the study sources disagree, the UAT look gate is the arbiter |

## Sources

### Primary (HIGH confidence — read in this session)
- `packages/efx-watercolor/src/playground/Engine.ts` — MODE map (301), RELIEF_BUMP (320), RELIEF_GAIN (344), relief target (1030), SheetSnapshot (270-280), captureSheet/restoreSheet/restore (1640-1749), clear/resetSheet (2718/2746), stamp set site (3496-3500), beginBristles (4087-4091), gatherLaw/gatherProgram/featherLawActive (669-672, 4320-4344), programs literal (914, 960), drawDisplay (5145-5234).
- `packages/efx-watercolor/src/playground/shaders.ts` — codegen law (1041-1043), gather generator (1051), height/threshold (1104, 1173, 1582), gather exports (1767-1769), bristleReliefFS (1983-1996), paper channel (2627-2643), displaySource (2785-3129), emboss consts (2897-2911), mode sinks (3087/3097/3102/3114-3127), displayFS/displayLayerFS exports (3136/3144).
- `packages/efx-watercolor/src/playground/brushes.ts` — BRISTLE_RESPONSE_IDS (342-351), isBristleResponse (353-355), bristle-solid row (703).
- `packages/efx-watercolor/src/playground/emboss.test.ts` — taps/samplers/normalize pins (277-297), displayLayerFS parity (299-302).
- `packages/efx-watercolor/src/playground/relief.test.ts` — one HALF_FLOAT_R target (131-140).
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — reliefBandStats (7341-7384), edgeRimScript (6127-6160), live/committed fields (6666-6671).
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — baseline-never-written rule (376-378), `--brush` (105, 236, 396).
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — DIGESTS/FIELDS (198-199), additive field blocks (201-230), REFERENCE_OPTIONAL (232-235), EDGE_POLISH_P95 (1622).
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — restoreSheet (950, 1263), clear (1243, 1314), frame restore (1314-1323).
- `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` — frozen identities (34-37), §Q2 gates (138-141), frozen tip (143), relief-precision ruling (224).
- `.planning/config.json` — nyquist_validation (13), test_command (15).

### Secondary (MEDIUM confidence — cited from prior session reads / project skills)
- `.planning/spikes/012-dry-bristle-hybrid/study-src/renderer.js:47-145` (surface pass), `engine.js:688-806` (deposit gate) — via CONTEXT.md §Specific Ideas.
- `.planning/quick/261206-bz1-…/261206-bz1-SUMMARY.md` — Q1 no-baseline-refresh precedent, q1pre-* workflow, solid/round digest-identical pin note.
- `Skill("spike-findings-efx-motion-editor")` `references/bristle-deposit.md`, `references/measurement-harness.md`; `Skill("efx-studio-paint")` — emboss/parity laws, harness idiom.
- `featherNoise.test.ts` / `determinismContract.test.ts` — permutation and determinism pin patterns (verified by grep this session: 484-485, 552-553, 318).

### Tertiary (LOW confidence)
- None — no web sources used; this is a pure in-repo port against a canonical local study.

## Metadata

**Confidence breakdown:**
- Injection mechanism: HIGH — generator structure, identity law and all insertion anchors read verbatim this session.
- Flag plumbing: HIGH — every site verified; one deliberate non-change (DocumentSnapshot) reasoned from no-production-consumer.
- Deposit gate: HIGH on mechanism identity; MEDIUM on calibration constants (A2).
- Precision design: HIGH on the instrument; the 4·u bar is a reasoned engineering threshold, MEDIUM until measured.
- Cost: LOW on the bar (A1 — no recorded number), HIGH on the measurement method (printed, never compared).

**Research date:** 2026-12-06
**Valid until:** next change to `displaySource`, `bristleGatherSource`, `SheetSnapshot`, or the probe capture schema (this document pins those seams; re-verify anchors if any of them moves).

## Planner Handoff

Suggested wave slicing (each wave ends at a user gate; TDD pin-first where marked):

- **W0 — instrument only (no law).** Add `digestRelief` + `surfacePrecisionReport` to probe captures (additive, outside FIELDS); add the brush/params operand to `edgeRimScript` (default `bristle-round`, existing baselines untouched); produce `/tmp/q2-pre/` captures from this commit; prove G1 equality against the committed baselines and the SPEC frozen digests; no refresh, ever.
- **W1 — display surface law + sticky flag (pin-first: surfaceLaw.test.ts).** `displaySource(layer, surface = false)` + the two surface exports; the lazy `surfacePrograms` pair; `drawDisplay` four-way selection; the seven flag sites + `SheetSnapshot` field. Probe G3 (differs-from) + G4 (determinism).
- **W2 — gather deposit gate + precision.** `bristleGatherSource(extended, surface = false)` + four surface consumers + brush-strict selection + `uPaper` on gather unit 11 + constants in `bristles.ts`; probe G1 (identity), G2 (relief present), G5 (parity), D precision decision (HOLD R16F or STOP and report).
- **W3 — cost + UAT + close.** G6 at 1080²/2K with the occlusion reading; the A1 budget checkpoint; Studio UAT row; SUMMARY records the law, the constants, the precision verdict, and the `restore()` stale-flag gap note.

Plan-time checkpoints to insert: (1) A1 budget number from the user; (2) the UAT look gate after W1+W2 (one row covering the response surface + mixed-sheet re-light); (3) the precision STOP if D fails.
