---
phase: 261208-ize
plan: 01
subsystem: paint-engine
tags: [solid-bristle, motion-blur, directional-blur, stroke-layer, mirror-program, tdd, artist-uat]

# Dependency graph
requires:
  - phase: 261208-hyo
    provides: S1 union-7 Sampling law in the surface gather
  - phase: 261207-hnq
    provides: SolidTuning bag and the live sampler uniforms (uTipSample, uTipMotionBlur)
  - phase: 261206-q3u
    provides: deterministic stroke-anchored surface sampler (no per-stroke phase)
provides:
  - "real directional (camera-shutter) Motion blur: pure normalised convolution of the stroke layer film along the per-texel travel vector"
  - "17-tap symmetric triangle kernel, reach = row/1000 * 1.5 * stroke radius each way"
  - "pre-blur mirror program architecture that fits the 16-texture-unit ceiling"
  - "live = committed by construction (display and merge bind the same mirror textures)"
  - "Motion 0 and every non-solid brush byte-identical to the shipped build"
  - "rebuilt local package dist for the artist's Studio UAT"
affects: [Studio Solid Bristle motion-blur UAT]

# Actuals (#2632) — pairs with the plan's estimate; chars/4 over the realized diff.
actuals:
  tokens: 18600
  tasks: 3
  commits: 7
  plan_head_before: 5953f34d7
  plan_head_after: 6473cf696

tech-stack:
  added: []
  patterns:
    - "Directional blur as a pre-blurred mirror of the stroke layer, not an inline shader arm — the display/merge shader sources stay byte-identical"
    - "Per-texel vector field stamped into an RG16F NEAREST target over each dab rect"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - app/src/... (no app change — package dist rebuilt only)

key-decisions:
  - "Pure normalised directional convolution (17 triangle taps) REPLACES the film; the rejected rounds preserved glyph structure via union with the raw film or a mask-confined min pair — the artist approved the pure blur"
  - "The pre-blur mirror exists because the live solid-layer display already binds all 16 texture units; Engine.ts enforces MAX_TEXTURE_IMAGE_UNITS >= 16, so an inline arm had no unit left — mirror programs have free units and the display/merge sources do not change"
  - "D-05: raw cover multiplies the raw channel BEFORE the kernel — blur(a0*channel0), never blur(a0)*blur(c0)"
  - "Out-of-sheet taps are DROPPED and the weight sum renormalises (mass conserved at borders); a zero direction vector or zero weight sum returns the raw sample"
  - "Motion 0 is a structural branch: motionLayerActive() false, reach 0, no dir write, no mirror bind — byte-identical by arithmetic plus empirical gates"
  - "While motion is live the stroke runs on the stroke layer, so pickup uses the layer's smooth arm and Edge blur is superseded (uBlurOn forced 0)"

patterns-established:
  - "Vector-blur beauty passes live in mirror programs bound only by the display/commit sites; the shader sources of display/merge never learn the law"
  - "A live row change re-blurs the already-painted stroke through the same mirror, proving live = committed without a re-stroke"

requirements-completed: [261208-ize]

coverage:
  - id: D1
    description: "Real directional layer vector blur live in the solid stroke-layer path, with Motion 0 and every non-solid brush byte-identical, tested GREEN-first after RED pins"
    requirement: "261208-ize"
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/motionLayer.test.ts#8 tests: snippet defined once, 17-tap kernel, mirror programs, pure replace, gate/reach/lifecycle, one mirror, constants"
        status: pass
      - kind: integration
        ref: "probe/medium-engine run.mjs bristle-tip: 8/8 motion-0 and study identity cells byte-identical to the shipped build"
        status: pass
      - kind: integration
        ref: "probe/medium-engine run.mjs bristle-tip: 7 blurred/difference cells differ per direction (h/v/d/c) and by strength (w0 vs w1000)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Studio visual UAT of the directional motion blur with the artist's text tip and Wootha, judged against the contact-sheet reference"
    verification:
      - kind: human
        ref: "Artist Studio UAT — APPROVED 2026-12-09"
        status: pass
    human_judgment: true
    rationale: "Whether the live smear reads as a real camera-shutter directional blur along the stroke — and that Motion 0 matches the shipped build — is the artist's live Studio call; vitest has no WebGL2 and screenshots cannot carry that judgment."

duration: ~2h (session split across captures, the artist checkpoint and finalization)
completed: 2026-12-08
status: complete
---

# Quick 261208-ize Plan 01: Motion Blur — Real Directional Layer Vector Blur Summary

**Motion blur now smears the painted stroke image as a pure normalised directional (camera-shutter) convolution of the stroke layer's film along the per-texel travel vector — 17 triangle taps over reach = row/1000 × 1.5 stroke radii each way, live = committed, byte-identical at Motion 0.**

## The approved law

- **Pure normalised convolution.** `STROKE_LAYER_MOTION` samples the layer's channel 17 times along ±dir at q = i/8 − 1, weight `1 − |q|`, and returns `Σ w · tex / Σ w` over the taps actually used (out-of-sheet taps are dropped and the weight sum renormalises — mass is conserved at borders). Zero direction vector or zero weight sum returns the raw sample. There is **no union with the raw film, no cover rim mask, no min-confined pair and no centre-anchored delta** — the rejected round-3 forms preserved glyph structure and are pinned out.
- **D-05:** the raw cover multiplies the raw channel BEFORE the kernel — `blur(a0 · channel0)`, never `blur(a0) · blur(c0)`. This applies to the ink pair (the blur is normalised by the convolution of the raw cover), the film/[cover, law] pair and relief.
- **The convolution REPLACES the film.** The display is the blurred film; the commit merges the blurred film. Live = committed by construction.

## Reach

    reach = (clamp(uTipMotionBlur, 0, 1000) / 1000) * SOLID_MOTION_REACH_RADII * mlbStrokeRadius * dh

`SOLID_MOTION_REACH_RADII = 1.5` (in `bristles.ts`), `mlbStrokeRadius` captured at the first dab, `dh` the document-to-texel factor. The Motion blur row (0..1000) is the live strength knob; at 1000 the smear reaches 1.5 × the stroke radius in each direction.

## Mirror-program architecture and why (the texture-unit ceiling)

The live solid-layer display already binds all 16 texture units (0–9 sheet, 10–13 layer, 14 marker, 15 layer law) and `Engine.ts` enforces `MAX_TEXTURE_IMAGE_UNITS >= 16`, so unit 16 does not exist. An inline blur arm in `displayLayerFS`/merge would have had no sampler unit left. Instead three mirror programs run BEFORE display/commit:

- `strokeLayerDirFS` stamps `vec4(uDirVec, 0, 0)` (cos/sin of the tip stroke angle) into an RG16F NEAREST direction target over each dab rect grown by the reach.
- `strokeLayerMotionFilmFS` writes `coverB = mlbField(uCoverR)` and the normalised products `o1 = mlbProduct(relief, cover)`, `o2 = mlbProduct(law, cover)`.
- `strokeLayerMotionInkFS` writes the normalised ink-pair products.

The display and merge then bind the mirror targets in place of the raw layer textures. The **display/merge shader SOURCES stay byte-identical** — only bindings change — so live and committed read the exact same blurred film.

Lifecycle: lazy allocation (`ensureMotionMirror`), zeroed once per stroke (`beginMotionMirror`), incremental refresh over the dirty union of dab rects grown by 2 × reach, full region on a reach change (`refreshMotionMirror`), reused when fresh. The commit rect grows by `ceil(max(layerBlurRadius(), mlbReachTexels())) + 1` and `touch(expanded, false)` runs before the merge so the spill enters the undo snapshot. Mirror transient ≈ 26 B/px.

## Identity and difference gates

Harness: `node packages/efx-watercolor/probe/medium-engine/run.mjs --scenario bristle-tip --brush bristle-solid --stroke-size 256 --size 1024 --texture <mask> --tip-sample <0|1000> --curve <0|100>` (real engine, headless Chrome; emits `<gate>-pigment.png`), digest corroborated by the JSON `digestPigment`.

### Identity — 8/8 byte-identical to the shipped build (motion-0 and study cells)

| Gate | Cell | sha256 |
|------|------|--------|
| t0s | text tip, Motion 0, straight | `ab6d95b7…ce8cf42` |
| t0v | text tip, Motion 0, vertical | `c92d41e4…e747a68` |
| t0d | text tip, Motion 0, diagonal | `e08f3858…ede29c` |
| t0c | text tip, Motion 0, curved | `5aeb2cf9…b0603ea` |
| study1 | `wc/default-bristle-solid` | `4c406478…de5db473` |
| study2 | `-02` | `3e1fc87c…f3060c50a8` |
| study3 | `-03` | `16af8e3b…ce1fd4611e` |
| round | round brush control | `e2d68b8a…651865cd27d` |

Baselines are the `ize-pre-*` captures taken before the first law commit (`6398e10ed`); the current-tree `ize-r3-post-*` re-renders match byte-for-byte. This proves Motion 0 and every other brush render untouched.

### Difference — blurred cells differ by direction and strength (by design)

- Text tip at Motion 1000: straight `063d5033`, vertical `b562256d`, diagonal `63a04f68`, curved `0622613d` — each distinct, tracing the per-texel travel vector.
- Wootha: 0 `1ff566e0` vs 1000 `391e5720` — the row is the knob; 0 recovers the shipped mark (`e02c69fe`).
- **Study-crop difference gate (all-tips ruling):** the shipped build's study 1000 digests equal its study 0 digests (`9b37f65b`, `1b56b5d4`, `c797a63b`) — the retired tip-mask motion chain never ran on the study branch. The current tree at study 1000 (live1 `518c0ade`, live2 `cda47232`, live3 `83b68964`) now differs — the real blur is the same law on every solid tip, exactly as the all-tips ruling intends.

### Determinism

A re-render of all 7 evidence cells (m0/h1000/v1000/d1000/c1000/w0/w1000) and the 7 identity post cells on the current tree is byte-identical to the artist-approved `ize-fix4` set.

## Verification

| Gate | Result |
|------|--------|
| `pnpm --dir packages/efx-watercolor exec vitest run` | 51 files, 1355 passed, 8 skipped (1363) — exit 0 |
| `pnpm --dir packages/efx-watercolor run check` | exit 0 (tsc --noEmit) |
| `pnpm --dir packages/efx-watercolor run build` | exit 0 — dist rebuilt (ESM 38 ms, DTS 1417 ms); dist gitignored, not committed |
| identity sha256 diff | empty (8/8) |
| difference gate | 3/3 study-m1000 differ from shipped; blurred cells distinct per direction |
| Temp hygiene | `tmp-text-tip.mask` absent; `git status --porcelain -- app/src/assets/brush-tips` empty; manifest reverted |

## TDD evidence

- **RED:** pins written first (`motionLayer.test.ts`, 8 tests) and committed before the law; the target tests failed on the first planned new-law token.
- **GREEN:** the 17-tap convolution, mirror programs, Engine lifecycle and bindings made the pins pass.
- The pins lock the law tokens (kernel taps/weights, `blur(a0·c0)`, replace form, no union/mask-pair/delta), the gate/reach/lifecycle/call counts, the one-mirror live=commit binding, and the constants (`SOLID_MOTION_REACH_RADII === 1.5`, `SOLID_TIP_MOTION_BLUR_MAX === 1000`).

## Timings

Per-capture total probe wall time 1415–1645 ms; `bakeMs` 150–412 ms (the curved cell slowest, ~397–412 ms); `renderMs` 85–115 ms. The mirror runs only when motion is live, so a Motion-0 stroke pays nothing.

## Carve-outs

- **Motion strokes run on the stroke layer**, so colour pickup uses the layer's smooth arm (no sheet cover smear) and **Edge blur is superseded while motion is live** (`uBlurOn` forced 0). After the stroke commits, the sheet holds the blurred film and Edge blur is irrelevant to it.
- **Opacity < 100 / Edge-blur strokes without motion are unchanged** — the structural branch leaves the shipped layer path intact.
- **Impasto (relief) blurs with the film** — the relief product is in the same mirror pass.
- **Motion 0 is byte-identical** to the shipped build (arithmetic branch plus the 8 identity gates).

## Task Commits

1. **First law (superseded)** — `b88dac9a0`, `6398e10ed`
2. **Union round (superseded)** — `2273ce138`, `1c0d5e5ca`
3. **Pure convolution — APPROVED** — `bd27afa5d`, `44c38c23e`, `6473cf696`

Measured from the plan ledger: `plan_head_before` 5953f34d7 → `plan_head_after` 6473cf696, 7 commits; diff over packages + app = 74,401 chars (≈18,600 tokens at chars/4). Docs artifacts (SUMMARY/STATE) are left to the orchestrator.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/shaders.ts` — `STROKE_LAYER_MOTION` snippet (17-tap kernel, `mlbField`, `mlbProduct`), `strokeLayerDirFS`, `strokeLayerMotionFilmFS`, `strokeLayerMotionInkFS`
- `packages/efx-watercolor/src/playground/Engine.ts` — mirror fields, allocate/begin/refresh, gate/binding ternaries, dir write, commit grow, `uBlurOn` suppression, reach from `SOLID_MOTION_REACH_RADII`
- `packages/efx-watercolor/src/playground/bristles.ts` — `SOLID_MOTION_REACH_RADII = 1.5`; `tipMotionBlur` doc rewritten to the real directional law
- `packages/efx-watercolor/src/playground/motionLayer.test.ts` — 8 law/lifecycle pins
- `packages/efx-watercolor/src/playground/solidMotif.test.ts`, `solidMarker.test.ts` — motion-row pins updated off the retired tip-mask motion chain

## Decisions Made

- Implemented the pure normalised convolution verbatim; the previously attempted union and mask-confined min-pair rounds are gone from source and pinned out.
- Kept the display/merge shader sources unchanged and paid the price in mirror passes — this is the only architecture that fits the 16-unit ceiling without touching the shipped display path.

## Deviations from Plan

### Process notes

**1. [Process] Identity gates measured on the `-pigment.png` export suffix**
- The render matrix names `-transparent.png` artifacts; the bristle-tip scenario emits only `<gate>-pigment.png`. Comparisons use the actual exports, corroborated independently by the JSON `digestPigment` values.
- Verified: diff empty; digest pairs match.

**2. [Process] The on-disk plan's law text is an older round; the committed source is authoritative**
- Per the task prompt, the plan's 9-tap mask-confined text was ignored in favour of the committed 17-tap pure convolution (`6473cf696`). Source was read and confirmed to carry the approved law before any capture was trusted.
- No source change; captures re-rendered on the current tree.

---

**Total deviations:** 2 process-only (0 law/code deviations).
**Impact on plan:** None behavioral; both deviations measure the true artifacts and the true law.

## Issues Encountered

None.

## Studio UAT — APPROVED (2026-12-09, artist-side)

Judged live in Studio and approved by the artist on 2026-12-09.

- [x] Text tip + Wootha, vertical / horizontal / diagonal / curved strokes: Motion 1000 reads as a real camera-shutter directional blur along the stroke, not a uniform smear or a glyph-preserving ghost.
- [x] Motion 0: the painted motif is unchanged from the shipped build.
- [x] Live row changes re-blur the already-painted stroke (live = committed).
- [x] Motion + Sampling compose; Edge blur is superseded while motion is live (confirm expected).

The local package dist was rebuilt so a fresh app build picks up the law.

## Known Stubs

None — the law is live in the shipped stroke-layer path; no placeholder or unwired path.

## Threat Flags

None — no new uniform, sampler, texture unit or endpoint beyond the mirror targets; temp manifest/mask never staged and reverted.

## Next Phase Readiness

- The law is live in the package source and the rebuilt local dist; the Studio UAT rows above are the only remaining gate.
- If the artist rejects the look live, the pure-convolution round is three commits (`bd27afa5d`, `44c38c23e`, `6473cf696`) over the superseded rounds; reverting to the shipped tip-mask chain is a single revert series and re-render.

---
*Quick: 261208-ize (in-milestone, v2.2.0 Solid Bristle)*
*Completed: 2026-12-08*
*Status: complete — Studio UAT APPROVED 2026-12-09 (artist-side)*

## Self-Check: PASSED

- SUMMARY file exists at the plan's output path; Studio UAT approved 2026-12-09.
- All 7 commits (b88dac9a0, 6398e10ed, 2273ce138, 1c0d5e5ca, bd27afa5d, 44c38c23e, 6473cf696) are ancestors of HEAD.
- Temp mask absent; `git status --porcelain -- app/src/assets/brush-tips` empty; modified law/source files committed, tree carries only the pre-existing modified PLAN.md and the untracked SUMMARY (docs commit left to the orchestrator).
