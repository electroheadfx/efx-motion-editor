---
phase: 261209-fze
plan: 01
subsystem: paint-engine
tags: [medium-engine, shared-routing, bristle-response, surface-gather, tip-sampler, motion-blur, solid-bristle, tdd, artist-accept]

# Dependency graph
requires:
  - phase: 261206-q3u
    provides: deterministic stroke-anchored surface sampler (no per-stroke phase)
  - phase: 261206-gjh
    provides: per-texel surface marker, the surface display programs and the marker union (Q2b)
  - phase: 261208-ize
    provides: the Motion blur directional layer (the motion arm this quick opens to every bristle response)
  - phase: 261208-hyo
    provides: the S1 union-7 Sampling law in the shared non-study arc sampler
  - phase: 261207-hnq
    provides: SolidTuning bag and the live sampler uniforms (uTipBlur / uTipSample / uTipMotionBlur)
provides:
  - "isBristleResponse (BRISTLE_RESPONSE_IDS) as the ONE routing predicate for the surface gather, the direct marker stamp, the layer-merge union, the surface display pick, the study-ribbon bind and the motion gate"
  - "every one of the eight Medium bristle responses paints through the Solid Bristle surface engine; Bristle Solid and the three study crops stay byte-identical"
  - "measured surface/marker cost per preset pre/post (bakeMs +50..+63ms on the seven newly routed, +7ms on Solid Bristle; renderMs flat within noise)"
affects: [Studio UAT of the eight Medium bristle responses, efx-studio-paint skill (shared-engine rule post-UAT)]

# Actuals (#2632) — pairs with the plan's estimate; chars/4 over the realized diff.
actuals:
  tokens: 6742
  tasks: 3
  commits: 2
  plan_head_before: edbecc976
  plan_head_after: 413a4dace

tech-stack:
  added: []
  patterns:
    - "Family-strict routing: an existing closed-set predicate (isBristleResponse) gates every shared-engine call site; no per-brush engine branch appears (negative count this.brush.id === 'bristle-solid' 7 -> 0)"
    - "Identity kept in presets, not in the engine: solidFilm alone keeps the Solid Bristle pressure-free film and the fixed SOLID_EMBOSS_REFERENCE relief arm; each preset's Emboss row is its own surface amplitude"

key-files:
  created:
    - .planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/engineTipIdentity.test.ts

key-decisions:
  - "Route on isBristleResponse (the closed BRISTLE_RESPONSE_IDS set), never on a per-brush branch: an eight-id family gate replaces every brush-id gate; Spatter stays a Watercolor response and never enters the bristle carrier"
  - "KEEP solidFilm (b.id === 'bristle-solid'): the pressure-free film and the fixed SOLID_EMBOSS_REFERENCE relief arm are the Solid Bristle identity law pinned by solidMotif.test.ts; only the six routing call sites move"
  - "The study ribbon is keyed by the TEXTURE alone (isStudyTipTexture) so its 0 arm is the shared non-study stroke-anchored arc sampler for every other bound tip"
  - "The gather selection stays brush-strict (never the sheet marker), now family-strict; the feather-law fallback is retained for non-bristle callers and the permutation source pins"
  - "No shader/bristles/brushes edit: BRISTLE_GATHER_SURFACE and the surface display already carry both tip branches and the paper-tooth height — routing is pure Engine wiring"

patterns-established:
  - "Shared engine, per-preset identity: the engine owns the mechanism (gather, sampler, marker, display, motion gate); BRUSH_PRESETS owns each brush's laws (physics, tip, feather/fiber bags, Emboss amplitude)"
  - "A closed-set predicate is the routing seam: widening a shared capability means replacing brush-id equality with the family predicate, then pinning the old literal count to 0 [HEAD=7 EXPECT==0]"

requirements-completed: [261209-fze]

coverage:
  - id: D1
    description: "All six brush-strict routing gates moved to isBristleResponse; solidFilm kept; Bristle Solid + three study crops byte-identical; seven other presets change by design (TDD RED-first pins, GREEN source)"
    requirement: "261209-fze"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#49 tests: shared merge union (surfaceStroke), solidPick/uSolidLive isBristleResponse pins, family-strict gather selection, direct-stamp + closed-gate counts (7 -> 0 / b.id stays 1)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/motionLayer.test.ts#8 tests: motionLayerActive returns isBristleResponse(this.brush) && row > 0"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/engineTipIdentity.test.ts#8 tests: uTipStudyRibbon keyed by isStudyTipTexture alone"
        status: pass
      - kind: integration
        ref: "probe/medium-engine bristle-tip: identity cells solid/study1/study2/study3 byte-equal pre/post; seven non-solid cells cmp exit 1; wc control digests equal"
        status: pass
      - kind: integration
        ref: "probe/medium-engine bristle-tip: full preset_set re-render (post2) byte-identical to post for all 11 pigment captures; wc digests equal"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run — 51 files, 1356 passed, 8 skipped"
        status: pass
    human_judgment: false
  - id: D2
    description: "Per-preset before/after engine-routing contact sheet + measured cost accepted by the artist at the blocking checkpoint before Studio UAT"
    requirement: "261209-fze"
    verification:
      - kind: manual_procedural
        ref: "Artist checkpoint ACCEPT 2026-12-09 — /tmp/medium-engine/fze-engine-contact.png + /tmp/medium-engine/fze-cost.txt (signature 16162e03…feed64 rebuilt identically at finalization)"
        status: pass
    human_judgment: true
    rationale: "Whether each routed cell still carries its preset's own tip character and physics at the fixed bag — and whether the added bake cost is acceptable — is the artist's visual judgment; the sheet makes the before/after legible but cannot automate the call."
  - id: D3
    description: "Studio live UAT: one stroke with each of the eight Medium bristle responses, tip rows / motion / surface behavior, and the Solid Bristle + study-crop identity in the live Studio"
    requirement: "261209-fze"
    verification: []
    human_judgment: true
    rationale: "PENDING (human_needed): the Studio applies each preset's own landing bag (Engine.ts never reads preset .defaults), so per-preset Emboss relief, Feather/Feather-noise and Fiber rows only exist live. The artist must paint with each response before this quick is visually complete."

duration: ~16min (PRE/POST captures, RED/GREEN, artist checkpoint, final gates)
completed: 2026-12-09
status: complete
---

# Quick 261209-fze Plan 01: Every Medium Bristle Response Through the Shared Engine Summary

**All eight Medium bristle responses (BRISTLE_RESPONSE_IDS — Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B) now paint through the ONE Solid Bristle surface engine — the surface gather, the stroke-anchored tip sampler, the per-texel surface marker, the surface display and the Motion blur gate — while Bristle Solid and the three study crops stay byte-identical, the seven other presets change by design and were ACCEPTED on the per-preset contact sheet, and the added surface/marker cost is measured at +50..+63 ms bake per newly routed preset.**

## Routing map — the six shared predicates (Engine.ts)

Every `this.brush.id === 'bristle-solid'` gate became `isBristleResponse(this.brush)`; the source is byte-identical elsewhere.

| # | Call site (≈line) | Shipped (HEAD 4f9373ab8) | Now |
|---|---|---|---|
| 1 | `motionLayerActive()` ~1232 | `this.brush.id === 'bristle-solid' && clamp(tipMotionBlur,0,1000) > 0` | `isBristleResponse(this.brush) && clamp(tipMotionBlur,0,1000) > 0` |
| 2 | `mergeStrokeLayer` pass 4 ~1635 | `const solidStroke = this.brush.id === 'bristle-solid'` gating the union draw, `markerContent = true` and the marker copy-back | `const surfaceStroke = isBristleResponse(this.brush)` at all three uses; the pass-4 body (program, uMarkerS/uLayerLaw, edgeBlurUniforms, draw) is unchanged |
| 3 | `gatherProgram` surface selection ~4691 | `if (this.brush.id === 'bristle-solid') {` | `if (isBristleResponse(this.brush)) {` — brush-strict, now family-strict; the lazy `gatherSurface` block and return unchanged |
| 4 | `bindGather` study ribbon ~4866 | `... \|\| this.brush.id === 'bristle-solid' && isStudyTipTexture(...) ? 1 : 0` | `isStudyTipTexture(this.brush.textureId) ? 1 : 0` — the 0 arm is the shared non-study arc sampler |
| 5 | `bristleInk` direct stamp ~5005 | `if (this.brush.id === 'bristle-solid') {` | `if (isBristleResponse(this.brush)) {` — every bristle deposit stamps the law with the SAME gather permutation it deposited through |
| 6 | `drawDisplay` ~5635 / ~5747 | `solidPick` and `uSolidLive` keyed on `bristle-solid` | `const solidPick = this.markerContent \|\| (layerLive && isBristleResponse(this.brush));` and `if (layerLive) gl.uniform1f(p.u.uSolidLive, isBristleResponse(this.brush) ? 1 : 0);` |

**Kept — `solidFilm` ~3839:** `const solidFilm = b.id === 'bristle-solid';` is untouched. The pressure-free film (`0.4 + 0.6 * pr` replaced) and the fixed `SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN` relief arm stay Solid Bristle's identity law (pinned byte-identically by solidMotif.test.ts:105/110/118). The comment sweep removed every "Solid Bristle only" brush-strict prose assertion.

Counts in the comment-stripped Engine.ts (the pins' instrument): `this.brush.id === 'bristle-solid'` **7 → 0** [HEAD=7 EXPECT==0]; `b.id === 'bristle-solid'` **1 → 1** [HEAD=1 EXPECT==1].

No shader/bristles/brushes edit: `BRISTLE_GATHER_SURFACE` already carries BOTH tip branches (study arm + the shared non-study cumulative-arc branch with uTipBlur mip bias and uTipSample S1 taps) and the paper-tooth `SOLID_HEIGHT`; `displaySurfaceFS`/`displaySurfaceLayerFS` already shade by `uMarker`/`uSolidGain`. Routing is pure Engine wiring.

## Scope note — BRISTLE_RESPONSE_IDS, Pen 1B included, Spatter excluded

The task's preset list named `spatter` and omitted `pen`; the code's closed bristle set is `BRISTLE_RESPONSE_IDS` (brushes.ts:343-352) = bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, **pen**. `spatter` is `group: 'watercolor'` (brushes.ts) and paints through the Watercolor wash deposit, never the bristle carrier (`isBristleResponse` gates the carrier entry), so forcing it through the bristle gather would fork the gather law the quick forbids. The quick therefore scopes to `isBristleResponse()`: **all eight Medium bristle responses including Pen 1B, excluding Spatter**. Re-grouping Spatter as a Medium response would be a separate preset decision, never a side effect of this quick.

## Gate results — identity, difference, determinism

Harness: `node packages/efx-watercolor/probe/medium-engine/run.mjs --scenario bristle-tip --brush <id> --stroke-size 256 --size 1024 [--texture <mask>]` (real engine in headless Chrome; emits `<gate>-pigment.png` + JSON). PRE captures on the shipped tree, POST on HEAD `413a4dace`; the tree was clean at both. The non-solid cells run ONE fixed harness bag (the tip scene's acrylic line record at body 0 / emboss 0 / feather 85 / featherNoise 20 / dry 70 / pickup 100, fiber rows at canonical defaults) plus that preset's own physics and tip via `--brush`/`--texture`; Solid and the study cells run the Solid landing bag. Proof that BEFORE vs AFTER differs only by routing: the two trees differ only in the six predicates.

### Identity — byte-equal pre vs post (`cmp -s`)

| Gate | Operands | sha256 (post, = pre) |
|---|---|---|
| solid | `--brush bristle-solid --texture wc/default-bristle-solid` | `4c4064783eb51b91…` |
| study1 | `--brush bristle-solid --texture wc/default-bristle-solid` | `4c4064783eb51b91…` |
| study2 | `--brush bristle-solid --texture wc/default-bristle-solid-02` | `3e1fc87c8e6aac13…` |
| study3 | `--brush bristle-solid --texture wc/default-bristle-solid-03` | `aa9d5a608eaf7692…` |

(The study1 gate uses the same operands as the solid gate, so their files coincide by construction.)

**Non-bristle control** (`--scenario neutral`, the plan-01 single stroke): all four digests identical pre/post/post2 — `digestPaper 9252bf2e`, `digestTransparent 12a8fa32`, `digestWhite e9958441`, `digestPigment a13f697a`.

### Difference — each of the seven non-solid presets differs pre vs post (`cmp` exit 1, not a read error)

| Preset | Operands | pre digestPigment | post digestPigment |
|---|---|---|---|
| round | `--brush bristle-round` | `10828f86` | `5f150e06` |
| acrylic | `--brush bristle-acrylic` | `10828f86` | `5f150e06` |
| impasto-soft | `--brush bristle-impasto-soft --texture wc/default-wootha-charcoal-017` | `3c9475a1` | `7686883b` |
| impasto-hard | `--brush bristle-impasto-hard --texture wc/default-wootha-charcoal-006` | `45294290` | `53e4dca6` |
| chalk | `--brush bristle-chalk --texture wc/default-wootha-charcoal-006` | `45294290` | `53e4dca6` |
| fiber-soft | `--brush bristle-fiber-soft --texture wc/default-wootha-050` | `6b71a242` | `e6c3a986` |
| pen | `--brush pen` | `10828f86` | `5f150e06` |

### Determinism — post2 re-render of the whole preset_set

All **11 pigment captures** (round, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, solid, pen, study1, study2, study3) are byte-identical `post2` vs `post`; the wc control's four digests are identical `post2` vs `post` (`9252bf2e / 12a8fa32 / e9958441 / a13f697a`). The routing is deterministic.

## Measured cost (real-engine harness, 1024² sheet, 256px stroke)

`bakeMs` = script + settle (the paint cost; exports excluded). `renderMs` = the export/readback phase.

| Preset | bake pre | bake post | Δ bake | render pre | render post | Δ render |
|---|---|---|---|---|---|---|
| round | 164 | 214 | **+50** | 112 | 107 | −5 |
| acrylic | 163 | 217 | **+54** | 111 | 108 | −3 |
| impasto-soft | 151 | 208 | **+57** | 110 | 111 | +1 |
| impasto-hard | 150 | 207 | **+57** | 116 | 110 | −6 |
| chalk | 148 | 205 | **+57** | 112 | 107 | −5 |
| fiber-soft | 151 | 211 | **+60** | 111 | 117 | +6 |
| solid | 206 | 213 | +7 | 95 | 96 | +1 |
| pen | 159 | 222 | **+63** | 109 | 109 | 0 |
| wc control | 29 | 32 | +3 | 89 | 89 | 0 |

Interpretation: Bristle Solid already ran the surface machinery pre, so its +7 ms is noise-level baseline; the seven newly routed presets each gain the per-dab surface gather + marker stamp and the merge union, +50..+63 ms bake on this scene. `renderMs` is flat within noise — the export phase does not pay for the routing. The wc control's +3 ms is neutral noise (no code path changed for it). The artist reviewed this table at the checkpoint and ACCEPTED.

## TDD evidence

- **RED (test commit `5cb55625b`):** the pin rewrites and the new pins were written first. Re-derived at finalization against the shipped `4f9373ab8` Engine.ts: **7 failed / 58 passed** — exactly the planned pins: merge-union anchor (`surfaceStroke`), `solidPick`, `uSolidLive`, family-strict gather selection, the new direct-stamp + closed-gate counts, `motionLayerActive`, and the `uTipStudyRibbon` texture-only pin. The negative count found 7 `this.brush.id === 'bristle-solid'` hits.
- **GREEN (feat commit `413a4dace`):** the six shared predicates + comment sweep; the 7 focused files (164 tests) pass, the full suite passes.
- The pins lock: the new routing strings, the absent brush-id literal (0), solidFilm's kept `b.id` (1), the study-ribbon texture key, and the re-pointed gatherSelection ordering pin on the SURVIVING branch (never a vacuous −1 `indexOf` comparison).

## Verification

| Gate | Result |
|---|---|
| Focused suites (solidMarker, motionLayer, engineTipIdentity, solidMotif, coverageLifecycle, relief, edgeBlur) | 7 files, **164 passed** — exit 0 |
| `pnpm --dir packages/efx-watercolor exec vitest run` (never watch) | **51 files, 1356 passed, 8 skipped (1364)** — exit 0 |
| `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) |
| `pnpm --dir packages/efx-watercolor run build` | exit 0 — dist rebuilt (ESM 34 ms, DTS 1375 ms) for the Studio UAT; dist gitignored, not committed |
| Identity gates | solid/study1/study2/study3 pigment PNGs byte-equal pre/post |
| Difference gates | 7/7 non-solid presets `cmp` exit 1 pre vs post |
| Determinism | 11/11 pigment captures byte-equal post2 vs post; wc digests equal |
| Untouched-law gate | `git diff --quiet 4f9373ab8 -- shaders.ts bristles.ts brushes.ts` exit 0; `git status --porcelain` on those paths empty (diffed against the PHASE BASE, so a committed in-phase edit would also fail) |
| Contact sheet | accepted sheet `/tmp/medium-engine/fze-engine-contact.png` (2064×8256, signature `16162e0358e2121d1422175ccda3f28e55295ce91437edafc814da1d12feed64`) rebuilt from the current captures → **identical signature** |
| Grep gates (comment-stripped Engine.ts) | `this.brush.id === 'bristle-solid'` 0 [HEAD=7]; `b.id === 'bristle-solid'` 1 [HEAD=1]; all six routing strings present |

## ACCEPT record (blocking artist checkpoint)

- **Decision: ACCEPT** — the artist reviewed the per-preset before/after contact sheet and the cost table (Task 2 `checkpoint:human-verify gate="blocking"`).
- Sheet: `/tmp/medium-engine/fze-engine-contact.png` — 8 rows, BEFORE (shipped) left / AFTER (shared routing) right: Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B.
- Cost: `/tmp/medium-engine/fze-cost.txt` (16 rows, 8 presets × pre/post).
- Accepted on 2026-12-09; Task 3 proceeded only after this record.

## Known and intended carve-outs

- **Sheet bag notes:** every non-solid sheet cell runs ONE fixed harness bag (tip scene acrylic line record: water 26 / load 100 / flow 60 / bleed 22 / dry 70 / edge 65 / granulation 25 / viscosity 90 / emboss 0 / feather 85 / featherNoise 20 / pickup 100 / refill 0 / wetSeconds 12 / edgeFade 0 / edgeFalloff 50 / edgeBlur 0 / edgeBlurFalloff 50 / featherFalloff 50; fiber rows warp 100, line/cell/value 0) + the preset's own physics/tip via `--brush`/`--texture`. Consequently NO non-solid sheet cell shows Emboss-driven relief lighting (all run emboss 0) and no cell shows that preset's own Feather/Feather-noise/Fiber landing rows — those are Studio UAT judgments, where each preset's defaults apply (Engine.ts never reads preset `.defaults`; the Studio does).
- **Presets that coincide at the fixed bag (expected, not a defect):** Gouache Round, Acrylic brush and Pen 1B all spread `ACRYLIC_RESPONSE_PHYSICS` and bind no tip mask, so at the one fixed line bag their cells are byte-identical to each other pre and post (`10828f86` → `5f150e06`); their identity differs only in their landing bags (opacity, grain, emboss, feather rows) — Studio UAT territory. Impasto hard and Chalk likewise share physics + the charcoal-006 mask + the line bag and coincide (`45294290` → `53e4dca6`); their landing bags (Emboss, feather) differ in the Studio.
- **Untextured presets' inert tip rows:** on Gouache Round, Acrylic brush and Pen 1B, Tip blur and Sampling are INERT BY IDENTITY — those presets bind no tip mask, so the rows have nothing to act on. Motion blur is live for every bristle response. Documented, not a defect.
- **Per-preset Emboss amplitude:** each preset's Emboss row is its own surface amplitude. Fiber soft and Pen sit at Emboss 0 in their OWN presets — their surface relief light stays off until the row is raised (their amplitude, not a missed wiring). Bristle Solid keeps the fixed `SOLID_EMBOSS_REFERENCE` arm via `solidFilm`.
- **Spatter** remains a Watercolor response (see scope note); no Watercolor path changed — the neutral control's digests are identical pre/post.
- **No UI change exists or was needed:** RightPanelLightTab already renders Tip blur / Sampling / Motion blur for every `brush` tool; RightPanelSettingsTab already shows MediumSettingsPanel for every Medium response.

## Studio UAT — APPROVED (2026-12-09, artist-side)

Judged live in Studio and approved by the artist on 2026-12-09, on the COMBINED final state of this quick and its follow-up 261209-hck (which took Pen 1B back out of the shared surface routing by artist decision — fine-edge identity + measured +40 % bake it does not need; pen byte-identical to its shipped pre-share look). The row set below was judged with that final routing: the seven surface bristle responses share the engine; Pen 1B keeps its own fast path.

| # | UAT row | Status |
|---|---|---|
| 1 | One stroke with EACH of the eight Medium bristle responses: Gouache Round, Acrylic brush, Impasto soft, Impasto hard, Chalk, Fiber soft, Solid Bristle, Pen 1B | PASS — approved 2026-12-09 (Pen 1B on its fast path per 261209-hck) |
| 2 | Each responds to Tip blur / Sampling where its preset binds a tip mask, and to Motion blur on every response | PASS — approved 2026-12-09 (surface responses; Pen 1B rows inert by its exclusion) |
| 3 | Each keeps its own character — chalk stays chalk, impasto stays impasto, fibers stay streaked, pen fine, round springy, acrylic even | PASS — approved 2026-12-09 |
| 4 | The surface relief responds per preset on its own Emboss amplitude (Fiber soft / Pen at 0 until raised) | PASS — approved 2026-12-09 |
| 5 | Solid Bristle and the three study crops still paint exactly as approved | PASS — approved 2026-12-09 |

Known and intended during UAT: tip rows inert on the untextured presets; each preset's Emboss row is its own surface amplitude (Fiber soft and Pen at 0).

## Post-UAT follow-up

- **DONE (2026-12-09):** the shared-engine rule is recorded in the `efx-studio-paint` skill WITH the Pen 1B exception — the seven surface bristle responses (BRISTLE_RESPONSE_IDS minus Pen 1B) paint through the ONE surface gather / stroke-anchored tip sampler / per-texel marker / surface display / Motion gate; routing is `isSurfaceBristleResponse` (derived from `isBristleResponse` by subtraction); `solidFilm` alone keeps the Solid Bristle identity law; per-brush identity comes from BRUSH_PRESETS; Pen 1B keeps its own fast path (artist: fine-edge identity + measured +40 % bake it does not need).

## Task commits

1. `5cb55625b` — test(261209-fze-01): route every bristle response through the shared engine (RED)
2. `413a4dace` — feat(261209-fze-01): share the Medium engine across every bristle response

Measured from the plan base: `plan_head_before edbecc976` → `plan_head_after 413a4dace`, **2 commits**; realized code diff = 26,970 chars over the four files (≈6,742 tokens at chars/4). No docs artifacts were committed by the executor; the SUMMARY/STATE are left to the orchestrator. Nothing was pushed.

## Files created/modified

- `packages/efx-watercolor/src/playground/Engine.ts` — six shared predicates + comment sweep (+75/−64); `solidFilm` untouched; no shader/bristles/brushes change
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — shared merge union anchor, solidPick/uSolidLive pins, family-strict gather selection with the ordering re-pointed at the surviving branch, NEW direct-stamp + closed-gate count pins (+29/−14)
- `packages/efx-watercolor/src/playground/motionLayer.test.ts` — motionLayerActive return pin (+4/−2)
- `packages/efx-watercolor/src/playground/engineTipIdentity.test.ts` — uTipStudyRibbon texture-only pin (+6/−5)
- `.planning/quick/261209-fze-in-milestone-quick-milestone-v2-2-0-soli/261209-fze-SUMMARY.md` — this file

## Decisions made

- The routing predicate is `isBristleResponse` everywhere; the brush-id literal is pinned to zero so no per-brush engine branch can reappear.
- `solidFilm` is the only surviving `bristle-solid` identity gate, pinned to one occurrence.
- The study-ribbon bind is texture-keyed (`isStudyTipTexture`), preserving the study arm's exclusivity to the family's own crops while the 0 arm serves every other bound tip.
- The gather selection remains brush-strict (never the sheet marker) — now family-strict; the feather-law fallback is retained for non-bristle callers and the permutation source pins.

## Deviations from plan

### Process notes

1. **[Process] Contact-sheet rebuild required an explicit font path**
   - The plan's montage command uses `-label '%t'`; ImageMagick cannot read a default label font in this environment (`unable to read font ''`), and the plan explicitly allows building without labels. The accepted sheet is unlabeled (2064×8256 = 2×8 tiles at 1024px + 4px margins). The finalization rebuild used `-font /System/Library/Fonts/Helvetica.ttc` without labels and produced the **identical pixel signature** to the accepted sheet. No artifact was replaced.
2. **[Process] RED proof re-derived at finalization**
   - The RED output from Task 1 was not persisted to disk; at finalization the shipped `4f9373ab8` Engine.ts was temporarily restored (tests at HEAD), the focused suite run (7 failed / 58 passed, exactly the planned pins), then the HEAD Engine.ts restored byte-identically (`cmp` verified; `git status` clean) and the focused suite re-run GREEN. The tree has no uncommitted source change.
3. **[Process] Determinism re-render ran on the same clean tree as POST**
   - HEAD and the working tree were unchanged between the POST captures and the post2 re-render (clean status; no source edit in between), so the byte-equal result measures the engine, not the tree.

**Total deviations:** 3 process-only (0 code/law deviations).
**Impact on plan:** None behavioral; all gates ran on the true artifacts and the true tree.

## Issues encountered

None blocking. The montage font quirk (see deviations) was the only friction; it was resolved without touching any accepted artifact.

## Self-Check: PASSED

- `413a4dace` and `5cb55625b` are ancestors of HEAD (`git merge-base --is-ancestor` exit 0).
- `/tmp/medium-engine/fze-engine-contact.png`, `/tmp/medium-engine/fze-cost.txt` (16 rows), the 11 post + 11 post2 pigment captures and `fze-post-wc.json` / `fze-post2-wc.json` all exist.
- `packages/efx-watercolor/src/playground/Engine.ts` restored byte-identically after the RED re-derivation; `git status --short` shows no source change.
