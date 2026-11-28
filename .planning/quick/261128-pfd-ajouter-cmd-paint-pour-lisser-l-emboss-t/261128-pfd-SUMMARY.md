---
phase: 261128-pfd
plan: 01
status: complete
subsystem: engine
tags: [relief-smoothing, emboss, diffusion, probe-gate, cmd-modifier, ux]

requires: []
provides:
  - "Cmd-held relief-only smoothing stroke: the emboss's fine tooth decays, the paint and its band mass do not move"
  - "relief-blur probe scenario and --relief-blur relation (roughness/mean/peak/pigment at before/after/after2)"
  - "the Paint Tools help row for Cmd + drag"
affects: [relief-smooth, studio-paint-shortcuts, medium-engine-probe]

actuals:
  tokens: 27000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Pair-symmetric diffusion: each (centre, neighbour) pair carries the mean of the two dab masks in BOTH directions, so a mask gradient over a non-flat field cannot pump mass out of the band"
    - "Stroke-boundary capture: a relief-only pass reads its pigment before any fix, so the identity bar measures the pass itself, not settleFS's ink->fixed housekeeping"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
    - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts

key-decisions:
  - "The plan's pinned centre-mask form `mix(c, avg, uRate * mask * gate)` is a measured net sink (a mask gradient over a non-flat field pumps mass out): kernel 2 rate 0.3 eroded the band mean -8.3 % per pass, kernel 3 rate 0.3 eroded -16.7 %. Replaced with the pair-symmetric flow after the plan's own sanctioned retune space proved unable to pass both Task 3 bars (Rule 1: a blur must redistribute, never erode — the mean bar's stated physics)."
  - "Calibrated at the top of the declared bands: kernel 3, rate 0.3, deadband 1e-4. Kernel 2 fails the gentle roughness bar (-15.0 %), kernel 4 passes it (-28.3 %) but erodes the mean -4.2 % through the wider rim; kernel 3 is the only point where the mean is EXACT and one pass clears the bar (-20.8 %)."
  - "relief-blur reads pigment from the ink+fixed absorbance fields, captured at the stroke boundary (smoothing entries fixAfter:false; the impasto's fix runs to completion via postFixSettle:90): the shaded exports move with displayFS's emboss shade term by construction, and the first fix over a dry band flushes residual mobile ink into the fp16 fixed field (-0.25 %, housekeeping, proven by a second pass being exact)."
  - "No bar was widened and no baseline relaxed: pigment identity is EXACT (0.064504 at all three captures), the 0.8 roughness bar and the +-5 % mean bar are unchanged from the plan."

requirements-completed: [EMB-SM-01, EMB-SM-02, EMB-SM-03, EMB-SM-04, EMB-SM-05, EMB-SM-06, EMB-SM-07, EMB-SM-08]
---

# Quick 261128-pfd: Cmd + drag smooths the emboss instead of painting

**Cmd-held strokes diffuse the existing relief field in place — the emboss's fine tooth decays, the paint and its band mass stay put, and nothing but the relief field is touched.**

The artist's request, verbatim:

> "Ajouter cmd + paint pour lisser l'emboss tres doucement au lieu de peindre (en peignant un flou qui l'applatit doucement). Auparavant il avait été implémenté puis abandonné parce que lissage d'emboss était trop brutale. Peut etre existe-t-il encore le code."

## Why the abandoned 261123-jak/kpy reading failed (three measured defects)

The reverted modifier (ca6ad738d) failed on three counts, all of them measured:

1. It wrote relief **with no ink**, exposing the paint dab's paper-tooth gate and tip crumble — the smooth band showed texture the paint did not have.
2. It composed with `gl.MAX`, which **replaced** the local height instead of enhancing it.
3. Even anchored correctly, it produced a smooth band the paint never had.

This quick ships the artist's own reading instead: a diffusion of the EXISTING thickness — identically zero on bare paper, zero where the field is locally flat, no pigment, no water, no sim wake.

## The shipped law

`reliefSmoothFS` (packages/efx-watercolor/src/playground/shaders.ts) — 5-tap cross at the document-texel kernel radius, soft round dab mask, presence gate, deadband, **pair-symmetric flow**:

```glsl
float dabMask(vec2 uv){
  vec2 q = uv - uPoint; q.x *= uAspect;
  return 1.0 - smoothstep(0.0, 1.0, dot(q, q) / (uRadius * uRadius));
}
void main(){
  float c = texture(uRelief, vUv).r;
  float L = texture(uRelief, vUv - vec2(uTexel.x * uTap, 0.0)).r;
  float R = texture(uRelief, vUv + vec2(uTexel.x * uTap, 0.0)).r;
  float D = texture(uRelief, vUv - vec2(0.0, uTexel.y * uTap)).r;
  float U = texture(uRelief, vUv + vec2(0.0, uTexel.y * uTap)).r;
  float avg = (c + L + R + D + U) / 5.0;
  float gate = (c > 0.0 ? 1.0 : 0.0) * step(uDeadband, abs(avg - c));
  float m0 = dabMask(vUv);
  float flow =
      ((m0 + dabMask(vUv - vec2(uTexel.x * uTap, 0.0))) * 0.5) * (L - c)
    + ((m0 + dabMask(vUv + vec2(uTexel.x * uTap, 0.0))) * 0.5) * (R - c)
    + ((m0 + dabMask(vUv - vec2(0.0, uTexel.y * uTap))) * 0.5) * (D - c)
    + ((m0 + dabMask(vUv + vec2(0.0, uTexel.y * uTap))) * 0.5) * (U - c);
  o0 = vec4(c + uRate * gate * flow / 5.0, 0.0, 0.0, 0.0);
}
```

Properties: a constant field and a linear ramp are fixed points; bare paper is never written (`c > 0` gate); the deadband writes nothing where the field is locally flat; every written value is a convex mix of the centre and the local 5-tap hull (rate <= 0.3, pair mask <= 1), so the peak never rises; and because each (centre, tap) pair carries the SAME weight in both directions, a mask gradient over a non-flat field cannot pump mass out of the band. The only residual non-conservation is the presence gate's own rim (a lit texel beside bare paper pulls toward the zero it may not fill back) — the mean bar caps exactly that.

Final calibration (Engine.ts, all inside the plan's declared bands): `RELIEF_SMOOTH_KERNEL = 3` (band 1-4), `RELIEF_SMOOTH_RATE = 0.3` (band 0.04-0.30), `RELIEF_SMOOTH_DEADBAND = 1e-4` (band 1e-4-2e-3).

### Why the flow is pair-symmetric (deviation, Rule 1)

The plan's Task 1 text pinned `mix(c, avg, uRate * mask * gate)` — the centre's own mask weighting every neighbour's flow. Measured on the relief-blur relation at the sanctioned band ceiling (rate 0.3, deadband 1e-4, the plan's own box):

| shipped form | kernel | roughness before → after (1 pass) | band mean before → after |
| --- | --- | --- | --- |
| centre-mask mix | 2 | 0.000381 → 0.000324 (**-15.0 %**, bar needs -20 %) | 0.0024 → 0.0022 (**-8.3 %**, bar allows 5 %) |
| centre-mask mix | 3 | 0.000806 → 0.000613 (-24.0 %) | 0.0024 → 0.0020 (**-16.7 %**) |
| centre-mask mix | 4 | — (same sink family) | — (predicted worse; not run) |
| **pair-symmetric** | 3 | 0.000806 → 0.000638 (**-20.8 %**, pass) | 0.0024 → 0.0024 (**exact**, pass) |
| pair-symmetric | 4 | 0.001320 → 0.000946 (-28.3 %, pass) | 0.0024 → 0.0023 (-4.2 %, pass but rim-eroding) |

The centre-mask form was also measured at rate 1.2 (a diagnostic outside the band): roughness -36.6 % but mean -33 %. No point inside the declared bands satisfies both bars with it — the operator is a net sink (per pair the flow net is `(A_i - A_j)(v_j - v_i)/5`, negative on positive ridges), which is precisely what the mean bar's stated physics forbids ("a blur redistributes, it never erodes"). The pair-symmetric form keeps the identical interior smoothing (for interior pairs both forms agree exactly) and removes only the boundary asymmetry. Kernel 3 is the shipped stencil: kernel 2 cannot reach the gentle bar, and kernel 4 starts eroding the band rim through the presence gate (-4.2 %). The shader pins in relief.test.ts were updated to the shipped law with the measured reason recorded there.

## Undo rect and scratch lifecycle

- **Undo rect:** each dab's `touch(grown, false)` covers the write footprint PLUS the kernel margin (`ceil(RELIEF_SMOOTH_KERNEL) + 1` texels a side) with `wake = false` — pool 0 snapshots `this.relief`, and the fluid sim never wakes.
- **Scratch lifecycle:** one lazy document-sized `reliefScratch` (HALF_FLOAT_R, LINEAR), reused only at the same `dw x dh`; a non-null stale target is disposed by `ensureReliefScratch()` on a dimension change. Both full-clear paths (`createDocument()` and `Engine.restore()`) null the field beside `forgetLayer()` BEFORE `disposeTargets()` frees every target, so even a same-size `restore()` re-allocates on the next smoothing dab instead of blitting into a deleted framebuffer. The pass never touches ink/fixed/wet/cover/lastTouch.

## The flag chain

`smoothRelief?: true` rides the shipped recording path end to end: Cmd latch in `processInput` -> `stamp()`'s brush-case FIRST statement (before any brush read or bristle seeding) -> `onStrokeEnd(tool, smoothRelief)` -> the recorded StudioStroke payload (`toStudioStroke` conditional spread, `codec.isStrokeShape` present-must-be-true) -> AQTL vector-block **bit 7** (bit-only marker, no payload byte, legacy 5/6 accepted-and-discarded, 0x100 now the next reserved bit) -> reopen rebuild -> Duplicate clone carrier -> Roto script copy/schema -> `scriptBegin`'s 11th argument in the adapter -> replay. The probe drives the same projection, never a private branch.

## Probe readings (relief-blur, gate 261128-pfd)

The scenario: a +15 impasto over the plan-01 stroke geometry, then TWO Cmd-held smoothing passes over the SAME path. The impasto's fix runs to completion (postFixSettle 90) before the baseline capture; the smoothing entries capture at their stroke boundary (`fixAfter: false`) — the exact instrument the pigment-identity bar needs.

| reading | before | after (1 pass) | after2 (2 passes) |
| --- | --- | --- | --- |
| reliefRoughness | 0.000806 | **0.000638** (-20.8 %) | **0.000568** (-29.5 %) |
| reliefMean | 0.0024 | **0.0024** (exact) | **0.0024** (exact) |
| reliefPeak | 0.0659 | 0.0553 | 0.0490 |
| pigmentMean (ink+fixed absorbance) | 0.064504 | **0.064504** (exact) | **0.064504** (exact) |

Deterministic: an identical re-run reproduced every digit. The signed-emboss relation was re-run as a non-interference proof (`--scenario emboss-smooth`, `compare --relief-smooth`): PASS, with the shipped box and readings unchanged.

## Gate results

- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate 261128-pfd --scenario relief-blur` + `compare.mjs 261128-pfd --relief-blur` — **RESULT: PASS** (the smoothing relation holds; 0 alpha-law failures).
- `pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts` — **33/33 passed** (Task 1's gate, pins updated to the shipped law and calibration).
- `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` — **212/212 passed** (the probe contract, including the scenario closed-list agreement).
- `pnpm --dir packages/efx-watercolor exec vitest run` — **44 files, 1193 passed, 8 skipped**.
- `pnpm --dir packages/efx-watercolor run check` (tsc --noEmit) — clean.
- `pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts` — **11/11 passed**.
- Signed-emboss non-interference: `--scenario emboss-smooth` + `compare --relief-smooth` — PASS.

## Deviations from the plan

1. **[Rule 1 - Bug] The pinned centre-mask mix is a net sink; the shipped law is the pair-symmetric flow** (commit 73d32d702). Found during Task 3 STEP 4 when no in-band retune could satisfy both declared bars. Bars unchanged; full response surface above; shader pins updated with the measured reason.
2. **Probe script restructure — stroke-boundary captures** (reliefBlurScript): smoothing entries carry `fixAfter: false`, the impasto entry `postFixSettle: 90`. The first fix over a dry band flushes residual mobile ink into the fp16 fixed field (-0.25 %, engine housekeeping every touch-only stroke triggers; a second identical pass moves the value not at all). This lets the pigment bar pass as EXACT identity — the plan's >=0.999 relaxation was NOT used.
3. **Pigment instrument = ink+fixed absorbance fields** (`reliefBandAbsorbance`), not the shaded export: displayFS scales every display mode by its emboss `shade` term, so a relief-only pass necessarily moves the shaded sheet (measured +0.84 % with zero pigment movement).
4. **Constants retuned within the declared bands** (kernel 2 -> 3, rate 0.12 -> 0.3, deadband 5e-4 -> 1e-4) and mirrored in relief.test.ts, per STEP 4.
5. **EMBOSS_SMOOTH_BOX kept at its shipped value** `{0.24, 0.24, 0.76, 0.68}` (a wide diagnostic box used mid-investigation was reverted) so the signed-emboss relation's readings stay unchanged.

No bar was widened, no bar was skipped, and no committed baseline was edited.

## Live UAT rows — PASSED (UAT-APPROVED live 2026-11-28)

The artist approved all seven rows live on 2026-11-28 ("approvated UAT").

1. **Live flatten** — in the Studio canvas, hold Cmd and drag the brush across a painted, embossed band: the emboss flattens gently where the brush passes, the paint and its colour do not move, and no band edge appears at the dab rim. **PASSED**
2. **Repeated passes** — dragging again over the same band flattens it further; a single quick swipe barely changes it. **PASSED**
3. **Bare paper** — a Cmd-held stroke over bare paper gains nothing (no relief, no pigment) and the cursor reads no paint. **PASSED**
4. **Undo / Redo** — Undo restores the emboss exactly and Redo re-applies it, with the fluid sim asleep (no wash movement on either). **PASSED**
5. **Settle and re-render** — after the stroke settles and after one forced re-render (G), the effect is unchanged. **PASSED**
6. **Reopen and reload** — leave the frame and reopen the key (then reload the project): the stroke still reads as smoothing with no pigment added, and a FRESH Cmd + drag after the reopen still flattens the emboss instead of erasing it or silently doing nothing (the same-size restore re-allocates the scratch). **PASSED**
7. **Duplicate and Roto copy** — Duplicate the smoothing stroke (and copy it through a Roto script): the copy is still a smoothing stroke when replayed. **PASSED**

## Self-Check: PASSED

- Commits verified as ancestors of HEAD: 570043661 (the law), 1bf43b285 (the flag chain), 73d32d702 (pair-symmetric fix + calibration), 4eda2b05b (relief-blur relation + help row).
- Working tree clean apart from this SUMMARY and the plan file (intentionally uncommitted; the orchestrator handles the docs commit).
- All named gates re-run and green on the final tree (probe relation PASS, relief.test.ts 33/33, harness 212/212, package suite 1193 passed / 8 skipped, tsc clean, shortcuts 11/11, signed-emboss non-interference PASS).
