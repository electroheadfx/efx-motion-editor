---
phase: 261129-fxe
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/shaders.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
autonomous: true
requirements: [261129-fxe]

must_haves:
  truths:
    - "Falloff 0 still softens the contour: the reach has a 4-texel floor, so a normal acrylic stroke shows a visible edge band at any Edge blur > 0 (the live report: falloff 0 read as no blur)."
    - "Falloff 100 is a PROGRESSIVE edge band, never a whole-brush blur: the reach is capped at 16 document texels, so on a ~48 px stroke the masked band fades inward and the exact-zero core stays byte-identical (the live report: falloff 100 blurred the entire ~40 px stroke uniformly)."
    - "The blur is CONFINED to the masked band: `slbPair = min(mC, mT)`, so a zero-mask interior tap never exchanges with a masked tap. The old mean pair dragged the core at half weight even where its own mask was zero. Mass conservation and the convex-mix property are unchanged (min is symmetric)."
    - "The neutral branch, the D-05 product gather, live = committed and the previous seven bars are unchanged."
  artifacts:
    - "packages/efx-watercolor/src/playground/Engine.ts — EDGE_BLUR_REACH_MIN 4 / EDGE_BLUR_REACH_MAX 16 and the mix() bind"
    - "packages/efx-watercolor/src/playground/shaders.ts — slbPair returns min(mC, mT); the mask/reach doc block updated"
    - "packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs — bars (h) thin-core preservation and (i) falloff-0 visibility"
    - "packages/efx-watercolor/src/playground/edgeBlur.test.ts — pins for the new constants, the mix bind and the min pair"
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "uBlurReach = mix(4, 16, falloff); slbPair = min(mC, mT) — the engine and the mask agree"
    - from: packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs
      to: packages/efx-watercolor/probe/medium-engine/probe.ts
      via: "the thin 48 px band cell (`--band 48`) drives bars (h) and (i)"
---

<objective>
Fix the live UAT defects of quick 261128-r9p (Edge blur): falloff 0 was invisible and falloff 100 blurred the whole brush. Two law changes — a 4..16 texel reach ramp (floor + cap) and a mask-confined symmetric pair — plus a thin-stroke probe regression that makes both defects impossible to ship again.

D-06 (artist, 2026-11-29, live UAT). The old mask had reach = falloff × 40 texels and pair = ½(mC + mT). At a ~40 px stroke: falloff 0 collapsed the 8 reach probes onto the point itself (the mask only covered the 1–2 anti-aliased texels → invisible), and falloff 100 put the probes outside the mark from anywhere (the mask saturated to 1 across the whole stroke → uniform blur). The mean pair also let a masked band tap exchange with a zero-mask interior tap at half weight, so even a correctly shaped mask would drag the core. Both are fixed here; the D-05 mass-conserving product gather and live = committed are untouched.
</objective>

<tasks>

<task type="auto">
  <name>Task 1: Law — 4..16 reach ramp + mask-confined pair, with pins</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/edgeBlur.test.ts, packages/efx-watercolor/src/playground/shaders.test.ts</files>
  <action>
    D-06 in Engine.ts: replace `EDGE_BLUR_REACH_MAX = 40` with `EDGE_BLUR_REACH_MIN = 4` and `EDGE_BLUR_REACH_MAX = 16` (new declared band 4..16; document the measured reason: the 40 ceiling saturated any brush narrower than ~80 px). `edgeBlurUniforms` binds `uBlurReach = EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(edgeBlurFalloff, 0, 1)`. Keep EDGE_BLUR_RADIUS_MAX = 24 and every other bind unchanged.
    D-06 in shaders.ts: `slbPair(mC, mT)` returns `min(mC, mT)` instead of `0.5 * (mC + mT)`. Update the STROKE_LAYER_BLUR header: the pair is still symmetric (mass conservation, convex mix, peak never rises), but a zero-mask interior is now EXACTLY protected — the blur is confined to the masked band and its outward spill. Update any comment that still describes the mean pair.
    Pins: edgeBlur.test.ts asserts the two constants (4 / 16), the mix bind expression, and `min(mC, mT)`; shaders.test.ts literals that quote the pair formula move to the min form. Update deliberately, never weaken.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/edgeBlur.test.ts src/playground/shaders.test.ts && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>The constants are 4 / 16 and bound through the mix; slbPair is min; the neutral branch, the product gather and the merge/display consumers are untouched; the two suites and the package typecheck are green.</done>
</task>

<task type="auto">
  <name>Task 2: Thin-stroke regression, sweep, full gates, SUMMARY</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts</files>
  <action>
    Add a `--band <px>` operand to the `edge-blur` scene (default 300 = the shipped thick scene; the stroke geometry is the scene's existing band logic with this brush size). Refuse it on every other scenario (own message). Forward it in run.mjs; pin the operand and its refusal in harness.test.ts.
    edgeBlur.mjs: keep bars (a)–(g) unchanged EXCEPT the M-02a display-reading refinement below; add the thin-stroke cells (`--band 48`) and two bars:
    M-02a (2026-11-29, after the D-06 sweep): the D-06 `min` pair correctly enlarges the exact-zero region R to the whole zero-mask band (18k texels vs r9p's 5), but the shipped display's 5-tap `uFilmBlur` polish and the emboss gradient still read film ONE texel outside R. Two single boundary texels therefore moved 2 LSB while the committed FILM stayed byte-identical at all 35 combinations. The DISPLAY reading is therefore evaluated over R ERODED by 1 texel (the texels whose 5-tap polish footprint lies entirely inside R); the FILM byte identity remains over the FULL R; the ≤ 1 LSB ceiling is unchanged; an empty eroded region makes the display reading `n/a` (never a pass, never a fail). This is an instrument correction of the same kind as M-02, not a ceiling change.
    (h) THIN CORE PRESERVATION — on the 48 px band at blur 100 / falloff 100, the exact-zero core region R is NON-EMPTY, the committed FILM digest over R equals the blur-0 thin capture byte for byte, and the display max delta over R is <= 1 LSB. This is the regression for BOTH live defects (mask saturation at 40 texels and the mean-pair core drag).
    (i) FALLOFF-0 VISIBILITY — on the thin band at blur 40 / falloff 0, the 0.05 darkness foot is at least 2 texels beyond the blur-0 thin foot (the edge visibly softens at falloff 0).
    Print the readings for (h)/(i) with their line, and exit non-zero on any failure. Re-run `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-fxe`. If ANY bar fails: STOP, do not relax or reinterpret a bar, report the exact per-bar readings.
    On green: full gates — `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir packages/efx-watercolor run check`, the neutral pair `compare.mjs 261128-r9p-post --other 261128-r9p-pre` (0 differing / 0 missing), the `edge-layer --edge 0` structural gate, and the `watercolor-50` reproduction at `--size 1080` (0 differing; the 5 pre-existing census fields stay deferred). Then write 261129-fxe-SUMMARY.md with `status: complete`, the bar readings (old seven + new h/i), the gate results, the pin-update ledger, and the live UAT rows.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-fxe && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir app exec tsc --noEmit && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>All nine bars PASS (including thin-core preservation and falloff-0 visibility); the thin core is non-empty and byte-identical at falloff 100; falloff 0 softens the thin contour; the previous bars and gates stay green; the SUMMARY carries the readings and the UAT rows; the handover says automated-ready until live UAT passes.</done>
</task>

</tasks>

<verification>
Probe and unit gates (must all pass before handover):
- `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-fxe` — nine bars PASS.
- The neutral pair, the structural gate and the watercolor-50 reproduction as in quick 261128-r9p.
- `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir packages/efx-watercolor run check` — green.

Live UAT rows (artist, Studio canvas, acrylic brush, Medium panel > Paint & reservoir):
1. Falloff 0 + Edge blur 40/100 on a thin stroke — the contour is visibly softened; the interior keeps its density.
2. Falloff 50 — a moderate progressive edge band, core still solid.
3. Falloff 100 — a deep edge band; the middle of the brush stays crisp, no whole-brush blur (the live report's fixed case).
4. Sweep falloff 0→100 — the band widens monotonically, no hard inner edge.
5. The previous rows still hold: live = committed, over a committed base (no pale fringe), undo/redo including the spill, no stall, Opacity 50 composition.
</verification>

<success_criteria>
- EDGE_BLUR_REACH_MIN 4 / EDGE_BLUR_REACH_MAX 16, bound through the mix; slbPair = min (symmetric, mass-conserving).
- Falloff 0 visibly softens the edge; falloff 100 keeps a byte-identical core on a 48 px stroke.
- The seven previous bars plus the two new thin-stroke bars pass; no bar relaxed.
- All gates green; 5 live UAT rows recorded and pending the artist.
</success_criteria>
