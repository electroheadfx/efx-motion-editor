---
status: resolved
trigger: |
  Studio brush tips fan and enlarge at high-rotation curve apexes (milestone v2.2.0; before the last Draft quick).
  Artist report: Studio brushes that bind the Medium's tips (bristle responses + study-tip textures, e.g. bristle-round / bristle-solid with wc/default-bristle-solid*) paint a FAN of bristle hairs at high-rotation segments (loop apexes, sharp reversals): the tip reads as rotated against the path and enlarged, instead of narrowing toward the extreme angle.
  Reproduces with Pressure size = 0 — the dynamic-size term is ruled out (artist-verified). Stroke bodies read correctly; only the tips at the turns fan/spike.
  User asks: "In any quick there is already a issue with that, maybe its a regression from this gsd quick?"
created: 2026-12-11
updated: 2026-12-11
---

# Symptoms

- expected: At high turn rate the tip should shrink toward the extreme angle (foreshorten); no fan, no enlargement.
- actual: A fan of bristle hairs at the apex; the tip reads rotated against the path and enlarged.
- errors: None (visual render defect; no console error reported).
- timeline: Present in milestone v2.2.0, before the last Draft quick (quick-261211-gp1 / -gem are UI/roto-only and postdate it).
- reproduction: Studio brush bound to a Medium tip (bristle-round / bristle-solid + study-tip texture wc/default-bristle-solid*), draw loops / sharp reversals in Studio. Reproduces with Pressure size = 0.

# Live evidence

- Screenshot: /Users/lmarques/Desktop/Capture d’écran 2026-12-11 à 12.52.18.png (red brush, fanning spikes at loop apexes and reversals, right side shows heavy fan cluster).

# Code anchors (HEAD 0c795cb39 → workspace)

- Stable heading law: packages/efx-watercolor/src/playground/tipHeading.ts (held heading + net-chord window; TIP_CURVATURE_MAX_RADII = 2).
- Engine frame: packages/efx-watercolor/src/playground/Engine.ts trace() ~3740-3810 (trusted per-stamp analytic frame vs micro-segment hold; tipStrokeAngle / tipCurvature / tipFrameExact), fallback ~4182-4190, uniforms ~4900-4925.
- Tip sampling: surface gather replaces tipMask with the study/anchored law (packages/efx-watercolor/src/playground/shaders.ts:1945). Study branch samples in uTipStrokeAxis with acrossX = qs.x - 0.5*uTipCurvature*qs.y²*uRadius (shaders.ts:1325-1326, 1507-1511). Non-surface gather keeps the dab-space branch when uTipStrokeAnchored < 0.5 (shaders.ts:1491-1508) and documents the curve fan verbatim.
- Marker: isTexturedBristleResponse (packages/efx-watercolor/src/playground/brushBridge.ts:135-142) requires a bristle response; record marker at app/src/components/physic-paint/view/aquarelleRecordState.ts:1505 and app/src/components/physic-paint/view/vectorPathHandles.ts:1023.

# Regression context

- tipHeading.ts has exactly ONE commit: 8d1a1eae3 feat(261209-q4m-01) "one stable stroke-heading law for the anchored tip frame" (UAT-approved 2026-12-09). Prime suspect.
- Post-q4m sampling quicks 261209-qxd (44155c934) and 261209-rlo (8c27b6ebb) were fully reverted in b6f8bc7a7 — verify the revert is full for per-dab uTipSample state.
- 261209-fze (413a4dace) shared the Medium engine across bristle responses; 261209-hck (372e2c596) restricted surface routing to the seven bristle-* responses. These widened the anchored/study path's exposure.
- 261209-ndg (3df6b4046) is the Pressure size law; artist ruled it out with Pressure size = 0.
- Quicks after 2026-12-09: p1l, mto, fzs, rfv, gem, gp1 — UI/roto only, no tip sampling changes.

# Hypotheses (do not assume)

- A. The per-stamp analytic frame rotates the full-size chip through a fast apex; the union of many orientations reads as a fan.
- B. The held heading keeps the pre-apex axis across the turn; the chip's lanes cross the stroke at an angle and its full extent reads wider.
- C. The curvature correction at the ±2/r clamp shifts the across by up to a full chip width at the edge, distorting/enlarging the sampled mask.

Artist's expected behavior: foreshorten toward the extreme angle — no current law does this.

# Constraints (hard)

- No blind constant retuning (tipHeading constants are pinned; only a Studio UAT may change them). No second heading/curvature law.
- Do not touch Pressure size, the dynamic-size law, the Wootha/non-study tip law, or the approved Solid Bristle UAT behavior unless the evidence proves it is the cause.
- No unit-only conclusion: the fan is a live-render judgment; the checkpoint MUST carry a before/after crop of the same loop.
- Never run Vitest in watch mode; never start the dev server (user runs it).

# Investigation checklist

1. Reproduce and capture the failing stroke record: tool, brushId, textureId, tipStrokeAnchored, toolOverrides (rotation/aspect/angleJitter/scatter), points around the apex.
2. Determine the branch actually used: surface gather vs base gather, uTipStudyRibbon, uTipStrokeAnchored, per-dab path (stampScripted -> tipMask).
3. Instrument the apex: approx vs minTravel (trusted vs held), heading.angle vs segment tangent, tipStableCurvature (clamped?), per-stamp u, brush rotation/angle, uTipStrokeAxis, uTipCurvature, uRadius.
4. Single-variable runs on the SAME loop geometry: (a) curvature correction forced to 0; (b) heading law forced to the analytic frame; (c) tip forced to the anchored branch; (d) same tip painted by the Medium tool (Solid Bristle). Each run names the responsible term.
5. Slow apex vs fast apex on the same geometry, to separate the q4m hold (micro segments) from the per-stamp analytic rotation (trusted segments).
6. Regression check: diff behavior at 8d1a1eae3^ vs HEAD for the same loop; confirm whether q4m introduced the fan.

# Evidence

- 2026-12-11 probe harness (scratch, not repo): /tmp/tip-fan/entry.ts + /tmp/tip-fan/run.mjs — real WatercolorEngine in headless Chrome (WebGL2/swiftshader), bristle-solid + wc/default-bristle-solid (study tip), anchored, cold paper, seeded RNG, setSolidTuning({ pressureSize: 0 }) to match the artist's ruled-out condition. Deterministic per config.
- Artist screenshot crops (1:1 and upscaled): the painted scene is cursive loops; at EACH apex a half-dome star of straight thin hairs radiates ~1.5-2 stroke widths beyond the stroke band, while the loop legs show clean parallel lanes. See /tmp/tip-fan/crops/artist-word-2x.png and /tmp/tip-fan/crops/artist-apexright2-5x.png (sources: the artist screenshot in Live evidence).
- Control texture=none (same tight-apex geometry: path=endloop loopR 0.03, Size 12, samples 160): the gather alone renders a porous blob with NO spikes (/tmp/tip-fan/out/ring12-notip-pigment.png). The study tip mask is the spike source; the bristle gather does not fan.
- Control anchored=0 is a NO-OP for study tips: the study arm returns before the uTipStrokeAnchored test (shaders.ts:1266-1298). Study tips are always stroke-anchored; the "tip forced anchored" isolation item is vacuous.
- q4m regression check: trusted-regime renders are byte-identical pre-q4m (51a7d2073) vs HEAD — endloop loopR 0.15 (311 dabs, md5 6a3f13a5), fast loop Size 12 (481 dabs, md5 identical). The frames differ only where the new 2/r clamp binds (hairpin fast κ 198.9 pre vs 65.8 HEAD) and in the micro hold (ring κ 31.99 both, md5 differs) — both trees render the SAME structural apex fan. The artist's scale (κ·r ≈ 0.3-1 « TIP_CURVATURE_MAX_RADII = 2) never reaches the clamp.
- Commit order: fze (413a4dace) and hck (372e2c596) landed BEFORE q4m (8d1a1eae3). The shared-engine routing — the change that first brings the study sampler to the artist's Studio brushes — is the v2.2.0 exposure change, and it predates q4m. The qxd/rlo revert is irrelevant: the study arm ignores uTipSample entirely.
- Root cause: STUDY_TIP_MASK paints the comb at FULL width on every dab, each dab in its own per-stamp stroke frame (uTipStrokeAxis = the analytic or held tangent). Overlap makes the across index dab-invariant only through the per-dab quadratic curvature correction; through an apex the union of rotated full-width combs leaves the outer lanes (|v-0.5| large) uncovered — isolated strands sticking out outside the stroke band, i.e. the fan/enlargement. No law narrows the across span as the turn steepens. The turn angle over one brush radius is exactly |uTipCurvature| * uRadius.
- Fix direction (gated by the TDD test): in the study arm, narrow the across span toward the stroke centerline — span = 0.5 / (1 + |uTipCurvature| * uRadius) — and cull |v - 0.5| > span before the mask read. Identity at zero turn (span 0.5 is the shipped v ∈ [0,1] domain), reuses the already-bound uniforms, adds no tunable constant, study arm only, tipHeading constants untouched.
- TDD RED: packages/efx-watercolor/src/playground/studyTipForeshorten.test.ts — 3 failed / 3 passed 2026-12-11 13:58 (the three law pins fail: span line, cull order, no-new-uniform; the identity, non-study byte-identity and constant pins pass).
- TDD GREEN (2026-12-11 13:59): the span bound landed in the STUDY_TIP_MASK study arm — packages/efx-watercolor/src/playground/shaders.ts after the v mapping and before the mask read: `float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius); if (abs(v - 0.5) > span) return 0.0;` (+10 lines incl. the mechanism comment; no other arm touched). Gated test 6/6 passed.
- After capture (2026-12-11 14:00): /tmp/tip-fan/run.mjs --name ring12-after --path endloop --loopR 0.03 --samples 160 --sizePx 12 — the before flags recovered from ring12-before.json (preset default sizePx is 33.86→paramsSize 1.058; the before run used sizePx 12→paramsSize 0.375; the first after attempt without --sizePx 12 was discarded on that mismatch). After records 145 dabs, samples 160, brushRadius 0.030393, paramsSize 0.375 and |max| curvature 31.992 — identical to ring12-before.
- After evidence on the identical loop: matched crops 260×260 at offset (382,382) from both full pigment exports, 3× enlarged — /tmp/tip-fan/crops/ring12-fix-before-3x.png and /tmp/tip-fan/crops/ring12-fix-after-3x.png (1×: ring12-fix-before-crop.png / ring12-fix-after-crop.png; full: out/ring12-before-pigment.png / out/ring12-after-pigment.png). Measured on the full exports: loop-area ink max radial extent 59.5 px → 45.9 px (−23%), ink pixels 8714 → 7428 (−15%); the per-pixel diff is confined to x 452-571 / y 453-568 — the straight approach legs are byte-identical.
- Package gates (2026-12-11 14:01): `pnpm vitest run` (packages/efx-watercolor) 54 files / 1395 passed / 8 skipped; `pnpm check` (tsc --noEmit) clean; `pnpm build` (tsup) success, dist/ rebuilt so the app's live Studio UAT runs the fix.
- Working tree at checkpoint: modified packages/efx-watercolor/src/playground/shaders.ts (+10 lines); untracked studyTipForeshorten.test.ts and this session file. Nothing committed (commit happens only on the terminal path, after UAT).
- Live Studio UAT 2026-12-11: PASSED. Artist verdict (verbatim, data only): "congrats it was fixed, UAT approbated !" — on the real Studio brushes (bristle-round / bristle-solid + wc/default-bristle-solid*) the tip now foreshortens toward the extreme angle at loop apexes and reversals; no fan, no enlargement. No collateral change reported on straight legs, Wootha/non-study tips, or Solid Bristle UAT behavior.

# Eliminated

- Pressure size / dynamic size (artist ruled out with Pressure size 0; ndg out of scope).
- q4m stable heading as the VISIBLE cause: trusted frames identical pre/post wherever the 2/r clamp does not bind, and the artist's κ·r stays below the clamp; the fan renders in both trees.
- The curvature-clamp over-read (hyp C) at the artist's scale: the clamp is never reached, and the correction is exact for constant curvature (the probe loop renders lanes hugging the circle).
- The bristle gather alone (texture=none control): no spikes without the tip mask.
- qxd/rlo revert residue: the study arm reads none of the sampler rows (uTipSample/uTipBlur are non-study only).
- Wootha / non-study tip arms: untouched; the study arm exists only in the surface gather permutation.

## Current Focus

- hypothesis: CONFIRMED and FIXED — A (the study sampler's full-width comb stamped in the per-stamp stroke frame) is the fan: at high-rotation apexes the union of rotated combs leaves its outer lanes uncovered; no law foreshortened the tip toward the turn. q4m is NOT the visible cause (byte-identical trusted frames, clamp unreached at the artist's scale); v2.2.0's shared-engine routing (fze/hck, both before q4m) is what exposed the study sampler to the artist's brushes.
- test: GREEN — packages/efx-watercolor/src/playground/studyTipForeshorten.test.ts 6/6; the span = 0.5/(1+|uTipCurvature|*uRadius) line and the narrowed v cull are in the study arm exactly where pinned.
- expecting: artist's live Studio UAT — the foreshortening must read as the tip narrowing toward the extreme angle (no fan, no enlargement) on the real Studio brushes (bristle-round / bristle-solid + wc/default-bristle-solid*), with the straight legs unchanged and no collateral change to Wootha/non-study tips or Solid Bristle UAT behavior.
- next_action: DONE — UAT PASSED 2026-12-11; resolution recorded, session archived to resolved/, fix + test + session committed as one atomic commit (no push; the user owns push).
- reasoning_checkpoint: the artist crops (loops + half-dome stars), the texture=none control (no spikes without the mask), and the pre/post-q4m identity bound the mechanism to the study tip's across mapping; the fix reuses the existing turn-rate uniform, adds no constant, and leaves every other tip law byte-identical. Probe after-fix: loop band −23% radial extent, legs byte-identical, all gates green.

## Resolution

root_cause: "The study tip sampler (STUDY_TIP_MASK in the surface gather) stamps the comb at FULL width on every dab, each dab in its own per-stamp stroke frame (uTipStrokeAxis = the analytic or held tangent). Overlap makes the across index dab-invariant only through the per-dab quadratic curvature correction; through a high-rotation apex the union of rotated full-width combs leaves the outer lanes (|v−0.5| large) uncovered — isolated strands sticking out beyond the stroke band, i.e. the fan/enlargement. No law narrowed the across span as the turn steepened; the turn angle over one brush radius is exactly |uTipCurvature| * uRadius. q4m (8d1a1eae3) is NOT the visible cause: trusted-regime frames are byte-identical pre/post wherever the 2/r clamp does not bind, and the artist's scale (κ·r ≈ 0.3-1) never reaches the clamp — the fan renders in both trees. v2.2.0's shared-engine routing (fze 413a4dace + hck 372e2c596, both before q4m) is the exposure change that first brought the study sampler to the artist's Studio brushes."
fix: "APPLIED and committed on dev after the live Studio UAT approval (single local commit; no push). packages/efx-watercolor/src/playground/shaders.ts, tipMask study arm (+10 lines incl. mechanism comment): after the v mapping and before the mask read — `float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius); if (abs(v - 0.5) > span) return 0.0;`. The across span narrows toward the stroke centerline by the turn angle over one brush radius. Identity at zero turn (span 0.5 is the shipped v ∈ [0,1] domain), never widens, reuses already-bound uniforms, adds no tunable constant, study arm only; tipHeading constants untouched. TDD-gated: packages/efx-watercolor/src/playground/studyTipForeshorten.test.ts (new, 6 pins)."
verification: "TDD RED then GREEN 2026-12-11 13:58-13:59: the 3 law pins failed first (span line, cull order, no-new-uniform), then 6/6 passed after the span bound landed in the study arm. Probe before/after on the SAME loop (endloop loopR 0.03, samples 160, sizePx 12, bristle-solid + wc/default-bristle-solid, anchored, cold paper, seeded RNG, pressureSize 0; 145 dabs both runs, |max| curvature 31.992 both): loop-area ink max radial extent 59.5 px → 45.9 px (−23%), ink pixels 8714 → 7428 (−15%); per-pixel diff confined to x 452-571 / y 453-568 — the straight approach legs are byte-identical. Matched crops: /tmp/tip-fan/crops/ring12-fix-before-3x.png and ring12-fix-after-3x.png (full exports /tmp/tip-fan/out/ring12-before-pigment.png / ring12-after-pigment.png). Package gates 2026-12-11 14:01: `pnpm vitest run` (packages/efx-watercolor) 54 files / 1395 passed / 8 skipped; `pnpm check` (tsc --noEmit) clean; `pnpm build` (tsup) success with dist/ rebuilt so the live Studio UAT ran the fix. LIVE STUDIO UAT: PASSED 2026-12-11 on the real Studio brushes (bristle-round / bristle-solid + wc/default-bristle-solid*); artist verdict (verbatim, data only): 'congrats it was fixed, UAT approbated !' — tip foreshortens toward the extreme angle, no fan, no enlargement, no collateral change on straight legs."
files_changed:
  - packages/efx-watercolor/src/playground/shaders.ts (+10 lines, study arm span bound)
  - packages/efx-watercolor/src/playground/studyTipForeshorten.test.ts (new, TDD gate, 6 pins)
