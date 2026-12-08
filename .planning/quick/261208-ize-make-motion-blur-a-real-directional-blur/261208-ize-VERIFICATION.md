---
phase: 261208-ize
verified: 2026-12-08T15:32:54Z
status: human_needed
score: 9/9 must-haves verified
covered_files:
  - ".planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-PLAN.md"
  - ".planning/quick/261208-ize-make-motion-blur-a-real-directional-blur/261208-ize-SUMMARY.md"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/bristles.ts"
  - "packages/efx-watercolor/src/playground/coverageLifecycle.test.ts"
  - "packages/efx-watercolor/src/playground/edgeBlur.test.ts"
  - "packages/efx-watercolor/src/playground/engineScriptWidth.test.ts"
  - "packages/efx-watercolor/src/playground/motionLayer.test.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
  - "packages/efx-watercolor/src/playground/solidMotif.test.ts"
covered_digest: "v4:sha256:fcb4cecffbff8bc2b30fe2d60b959cf80d2a11eac1129d50fb95a38833698710"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Studio UAT — Solid Bristle Motion blur at 1000 on the artist's text tip and Wootha, on horizontal, vertical, 45-degree and curved strokes, then at 0 against the shipped build"
    expected: "One continuous camera-shutter directional smear of the painted mark along the stroke's own travel (no repeated glyph copies, no density banding, no fade); 0 unchanged from the shipped build; live row changes re-blur the already-painted stroke"
    why_human: "Visual judgment in the live Studio (WebGL2); vitest has no WebGL2 and the verifier cannot run the app — the SUMMARY records this UAT as PENDING, never passed"
---

# Quick 261208-ize: Motion Blur — Real Directional Layer Vector Blur — Verification Report

**Task Goal:** Motion blur must be a REAL directional vector blur of the painted stroke along the brush travel — a pure normalised directional convolution of the stroke layer's film along a per-texel travel-direction field (live display and stroke-end commit bind the same blurred mirror film, live = committed), following curves, keeping the mark visible (no fade), Motion blur 0 byte-identical, applied to all Solid Bristle tips (artist ruling 2026-12-08), every other brush / study-crop-at-0 / Edge stroke unchanged. The Motion blur row (0..1000) is the live strength knob.
**Verified:** 2026-12-08T15:32:54Z
**Status:** human_needed (automated verdict clean; Studio visual UAT pending by design)
**Re-verification:** No — initial verification

**Authoritative source note:** the plan's law sections describe an earlier round; per the task instruction the committed source at HEAD is authoritative. The approved pure 17-tap normalised convolution is commits `bd27afa5d` (tests), `44c38c23e` (test tighten), `6473cf696` (source); `b88dac9a0`/`6398e10ed` (first law) and `2273ce138`/`1c0d5e5ca` (union round) are superseded and their forms are pinned out of the source. HEAD is `6473cf696`; the working tree carries only the modified PLAN.md and the untracked SUMMARY.md.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Motion blur is a real directional blur: a pure normalised directional convolution of the stroke layer's film along a per-texel travel-direction field (17 symmetric triangle-weighted taps at q = i/8 − 1, divisor Σw_used, raw fallback) | ✓ VERIFIED | `shaders.ts:2432-2479` `STROKE_LAYER_MOTION`: `for (int i = 0; i < 17; i++)`, `float q = float(i) * 0.125 - 1.0;`, `float w = 1.0 - abs(q);`, `return wsum > 1e-6 ? sum / wsum : v;`; direction read from `uMlbDir`; NO union with the raw film, NO mask-confined pair (`grep mlbMask\|mlbPair` = 0), no centre-anchored delta (`(texture(fieldTex, tap).x - v)` count = 0, pinned) |
| 2 | Direction is the stroke's own motion field: each dab writes its local travel tangent (`tipStrokeAngle`) into the RG16F direction target over the dab rect grown by the reach, so straight/90/45/curved strokes follow their travel | ✓ VERIFIED | `Engine.ts:5196-5220` dir write `gl.uniform2f(q.u.uDirVec!, Math.cos(this.tipStrokeAngle), Math.sin(this.tipStrokeAngle));` inside `bristleLayerInk`; dir target RG16F NEAREST (`Engine.ts:1251`); rendered cells distinct per direction (fix4/r3: h1000 `863d5033`, v1000 `b562256d`, d1000 `63a04f68`, c1000 `0622613d`) |
| 3 | The mark stays visible (no fade): whole weighted average, centre included; border taps drop and the divisor renormalises, conserving mass | ✓ VERIFIED | `Σw_used` normalisation (`shaders.ts:2457, 2478`); rendered contact sheet shows continuous marks at 1000; row at 0 recovers the shipped mark |
| 4 | Live = committed: the live display and the stroke-end merge bind the SAME refreshed mirror film; `uBlurOn` is forced 0 while a motion stroke is live | ✓ VERIFIED | merge binds `Engine.ts:1585-1636` (`motion ? this.motionInk!… : this.layerInk!…`, cover/relief/law); display binds `Engine.ts:5628-5739` (units 10-13/15); both call `refreshMotionMirror()` first; `edgeBlurUniforms` `Engine.ts:1522`: `this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0`; call-count pins (7 gate, 2 refresh, 2 begin) pass |
| 5 | Motion blur 0 is byte-identical: no layer opened by motion, shipped textures bound, retired chain value-equal at 0 | ✓ VERIFIED | Arithmetic: `motionLayerActive()` false → gate OR unchanged, reach 0, ternaries resolve to else arms, `float t2 = t;` equals the retired `mix(t, chain, step(1e-4, 0))`; 8/8 pre/post identity gates reproduced (text tip 0 in 4 geometries, 3 study crops at 0, round brush at 1000); fresh probe at motion 0 byte-identical to the shipped build |
| 6 | Applied to all Solid Bristle tips (artist ruling 2026-12-08): study crops change at 1000, stay identical at 0 | ✓ VERIFIED | Gate is `brush.id === 'bristle-solid' && clamp(tipMotionBlur, 0, 1000) > 0` (`Engine.ts:1232`) — tip-independent; the 3 study-m1000 pairs DIFFER (pre vs post); fresh probe `wc/default-bristle-solid` at 1000 reproduces the approved live digest `518c0ade` and differs from its 0 render |
| 7 | Every other brush / study-crop-at-0 / Edge stroke unchanged | ✓ VERIFIED | Round-brush control at motion 1000 byte-identical (`e2d68b8a…`); study crops at 0 identity (`4c406478…`, `3e1fc87c…`, `16af8e3b…`); `STROKE_LAYER_BLUR` snippet untouched by the 382ee3032→HEAD diff (5 hunks only: tipMask chain + comments, snippet/program additions); `uBlurOn` binds the shipped value for every non-motion stroke; edgeBlur/coverageLifecycle/relief suites green |
| 8 | The Motion row (0..1000) is the live strength knob: reach = row/1000 × SOLID_MOTION_REACH_RADII × stroke radius each way, constant 1.5 | ✓ VERIFIED | `Engine.ts:1239-1242`: `(clamp(tipMotionBlur,0,1000)/1000) * SOLID_MOTION_REACH_RADII * this.mlbStrokeRadius * this.dh`; `bristles.ts:433` `SOLID_MOTION_REACH_RADII = 1.5`; pinned by motionLayer.test.ts; Wootha 0 vs 1000 differ (`1ff566e0` vs `391e5720`) |
| 9 | Studio visual UAT is recorded PENDING (human_needed), never passed | ✓ VERIFIED (as recorded) | SUMMARY section "Studio UAT — PENDING (human_needed, artist-side)" with unchecked boxes and "never claimed as passed here"; coverage D2 `human_judgment: true`, `verification: []`; drives the pending human item below |

**Score:** 9/9 truths verified (0 present, behavior-unverified; 0 overrides)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/efx-watercolor/src/playground/shaders.ts` | Motion snippet + three programs + retired chain removal | ✓ VERIFIED | `STROKE_LAYER_MOTION` at 2432 (17-tap pure convolution), `strokeLayerDirFS` 2518, `strokeLayerMotionFilmFS` 2534, `strokeLayerMotionInkFS` 2560, `float t2 = t;` at 1341 |
| `packages/efx-watercolor/src/playground/Engine.ts` | Gate, reach, mirror lifecycle, dir write, shared bindings | ✓ VERIFIED | Fields 881-889, `motionLayerActive` 1231, `mlbReachTexels` 1239, `ensureMotionMirror` 1248, `beginMotionMirror` 1262, `refreshMotionMirror` 1284, gate 1357, commit grow 1481, `uBlurOn` 1522, merge binds 1585-1636, dir write 5196-5220, display binds 5628-5739 |
| `packages/efx-watercolor/src/playground/bristles.ts` | Reach constant + doc rewrite | ✓ VERIFIED | `SOLID_MOTION_REACH_RADII = 1.5` at 433; `tipMotionBlur` doc rewritten to the real directional law |
| `packages/efx-watercolor/src/playground/motionLayer.test.ts` | Law/lifecycle/binding pins (8 tests) | ✓ VERIFIED | 8 active tests; all pass; pins the kernel, the programs, the retired forms (EXPECT==0), the reach, the one-mirror bindings, the constants |
| Modified test files (`solidMotif`, `solidMarker`, `edgeBlur`, `coverageLifecycle`, `relief`, `engineScriptWidth`) | Motion-row pins updated; S1/tipTap/study pins kept | ✓ VERIFIED | 165 focused tests pass; the engineScriptWidth harness seeds `brush.id` so the shipped gate arithmetic is exercised |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `Engine.ts` (dir write) | `shaders.ts` (`mlbField`/`mlbProduct`) | each dab stamps `tipStrokeAngle` into `layerDir`; the mirror programs read `uMlbDir` and convolve the raw layer film | ✓ WIRED | Engine 5196-5220 → shaders 2444/2465 |
| `Engine.refreshMotionMirror` | display + merge consumers | one refresh function; display and merge bind the same `motionInk`/`motionFilm` targets after it | ✓ WIRED | Engine 1585/1586 and 5628/5629; both ternaries present exactly once each; `countOccurrences('this.refreshMotionMirror()') === 2` pinned |
| `bristles.SOLID_MOTION_REACH_RADII` | kernel step + dir-write growth + commit grow | `mlbReachTexels()` feeds `uMlbReach`, the dir/dirty rect growth and `Math.ceil(Math.max(layerBlurRadius, mlbReachTexels)) + 1` | ✓ WIRED | bristles 433 → Engine 1241/1481/5199 |
| `shaders.ts` (snippet) | `motionLayer.test.ts` | retirement pinned: `float t2 = t;` presence, old-chain multiline negative (EXPECT==0), `seven MAX` prose count 0 | ✓ WIRED | 8/8 motionLayer tests green |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `strokeLayerMotionFilmFS` / `strokeLayerMotionInkFS` | `coverB`, normalised relief/law, ink pair | real GPU passes over the raw layer's `layerFilm`/`layerRelief`/`layerInk` textures (not constants — sampled per texel along `uMlbDir`) | Yes — probe renders show direction-dependent pixels; digests distinct per direction | ✓ FLOWING |
| display/merge consumers | `uLayerA/B/Cover/Relief/Law` | bound to the refreshed mirror targets while motion is live, else the raw layer | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Focused law/lifecycle suites | `pnpm --dir packages/efx-watercolor exec vitest run motionLayer solidMotif solidMarker edgeBlur coverageLifecycle relief engineScriptWidth` | 7 files, 165 passed | ✓ PASS |
| Full package suite (SUMMARY claims 51 files / 1355 passed / 8 skipped) | `pnpm --dir packages/efx-watercolor exec vitest run` | 51 files, 1355 passed, 8 skipped (1363), exit 0 — exact match | ✓ PASS |
| Type check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | ✓ PASS |
| Build | `pnpm --dir packages/efx-watercolor run build` | exit 0, dist rebuilt (DTS success) | ✓ PASS |
| Shipped-build identity, 8 cells | `shasum` pre vs post (and r3-post) across the 8 identity cells | empty diff — text tip 0 straight/90/45/curved, 3 study crops at 0, round at 1000 | ✓ PASS |
| Study-m1000 difference (all-tips ruling) | `cmp` pre vs post live1/2/3 | 3/3 DIFFER | ✓ PASS |
| Determinism at the approved law | r3 re-render (16:26, post-commit) vs fix4 (16:16) | byte-identical on all six re-rendered cells; m0 stable at `ab6d95b7` across every render | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| Study tip at Motion 0 (current tree) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate ize-verify-study1 --scenario bristle-tip --brush bristle-solid --stroke-size 256 --size 1024 --texture wc/default-bristle-solid --tip-motion-blur 0` | pigment `9b37f65b`; PNG byte-identical to the approved capture (`4c406478…`) and the shipped-build bytes | ✓ PASS |
| Study tip at Motion 1000 (current tree) | same with `--tip-motion-blur 1000 --gate ize-verify-live1` | pigment `518c0ade`; PNG byte-identical to the recorded approved-law capture (`f9bda48f…`); differs from the Motion-0 render | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| 261208-ize | PLAN frontmatter | Real directional motion blur + identity/difference gates + PENDING UAT | ✓ SATISFIED (automated scope) | Commits `bd27afa5d`/`44c38c23e`/`6473cf696`; full suite/check/build green; identity/difference/determinism gates reproduced; UAT recorded PENDING |

No REQUIREMENTS.md mapping applies (quick task); no orphaned requirements.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| motionLayer.test.ts | 261208-ize | 8 | 0 | No (source-scan pins, no generated fixtures) | Value (exact literal counts / EXPECT==0) | ✓ |
| solidMotif / solidMarker / edgeBlur / coverageLifecycle / relief / engineScriptWidth | 261208-ize | 157 | 0 | No | Value/behavioral | ✓ |

Disabled tests on requirements: 0. Circular patterns: 0. Expected-value provenance for the visual gates: VALID (real-engine headless renders compared against the shipped-build captures). Insufficient assertions: 0.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No `TBD`/`FIXME`/`XXX` in any modified source/test file | — | None |
| — | — | No placeholder/empty-implementation stubs in the motion path | — | None |

### Documentation Nits (non-blocking, informational)

- SUMMARY quotes the straight-1000 digest as `063d5033`; the actual capture digest is `863d5033` (one-nibble typo; every other quoted digest matches).
- SUMMARY says "the 7 identity post cells"; the identity set has 8 cells (4 text-tip + 3 study + round) — all confirmed identical.
- SUMMARY's harness line names `--tip-sample <0|1000>`; the actual operand used is `--tip-motion-blur` (confirmed by the captures' JSON `tipTuning.tipMotionBlur`).
- The plan-named sheet paths `/tmp/medium-engine/ize-motion-contact.png|crops.png` (15:49) belong to the superseded first law; the artist-approved sheet is the `ize-fix4-contact.png`/`ize-fix4-crops.png` pair (16:16, pure convolution) that the SUMMARY correctly references. The `ize-final-*` set is likewise stale relative to HEAD; the SUMMARY's determinism claim is supported by the current-tree fix4 and r3 re-renders instead.

None of these affect the goal: the law in source is the approved one, and the identity/difference/determinism evidence is present and consistent.

### Human Verification Required

1. **Studio UAT — the directional motion blur judged live**
   - **Test:** In the Studio app (fresh build against the rebuilt package dist), paint Solid Bristle strokes with the artist's text tip and Wootha on horizontal, 45-degree, vertical and curved strokes at Motion blur 1000, then at 0 against the shipped build. Also sweep the row live mid-stroke.
   - **Expected:** One continuous camera-shutter directional smear of the painted mark along the stroke's own travel — no repeated glyph copies, no density banding, no fade; 0 unchanged from the shipped build; a live row change re-blurs the already-painted stroke (live = committed). Known and intended: motion supersedes Edge blur while live; the impasto blurs with the film.
   - **Why human:** Visual judgment in the live Studio (WebGL2 + GPU); vitest has no WebGL2 and the verifier cannot run the app. The SUMMARY records this UAT as PENDING (human_needed) — never passed.

### Gaps Summary

None blocking. The approved law (pure 17-tap normalised directional convolution of the stroke-layer film along the per-texel travel vector) is live in the committed source; motion 0 and every other brush/study-at-0/Edge path are byte-identical; the Motion row is the reach knob (constant 1.5); the retired tipMask chain is gone with the S1/tipTap/study pins intact; the full suite/check/build are green and the identity/difference/determinism evidence is reproduced (including a fresh current-tree probe that reproduces the approved digests). The only remaining gate is the artist's Studio visual UAT, recorded PENDING — hence `human_needed`, not `passed`.

---

_Verified: 2026-12-08T15:32:54Z_
_Verifier: Claude (gsd-verifier)_
