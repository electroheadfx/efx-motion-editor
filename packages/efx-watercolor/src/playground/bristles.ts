// ============================================================
//  bristles.ts — the deterministic per-bristle set (64-21).
//
//  DETERMINISM CONTRACT: the whole bristle set is a pure function of ONE
//  seeded stream — the stroke's `traceSeed` RNG, installed per stroke by the
//  adapter. Nothing here reads wall-clock time, `Math.random`, or engine
//  state, and the module imports nothing.
//
//  RNG draws happen in a fixed order; changing it changes every bristle, so
//  the order is part of the record's meaning, not an implementation detail:
//    per run header: `run`, `d`, `f`, `p`, value pick, value multiplier
//                    (exactly ONE multiplier draw, in all three value bands)
//    per bristle:    `across`, `radiusScale`, `touchReach`, `loadRate`,
//                    `initialLoad`, `seed`, `valueJitter`
//  One draw per field even when a run is clipped by `count` — a run that ends
//  past the last bristle still consumed its whole header, so the stream stays
//  aligned whatever the count.
//
//  Port of the reference brush's bristle discretisation (§4.1) and
//  per-bristle/tuft jitter (§4.2) from
//  /Users/lmarques/Dev/craft-brushes/notes/brush-blending.md. Read-as-law
//  source: spike 002 (`sources/002-acrylic-bristle-deposit/src/bristles.ts`).
//
//  64-22 adds the gather's two constants here, beside the stroke's other
//  constants: §6's softness (0.09), which never moves, and Studio's Feather
//  reach — one declaration, read by the engine's binder.
//
//  64-23 adds the trace and edge laws — §4.3 (dryness, streak, broken),
//  §4.4 (the paper-tooth threshold), §4.5 (the wide/local body), §5.3 (rim
//  contact), §5.4 (the staggered landing) and §5.5 (the rim coverage bias) —
//  as §6's eight declared constants plus ten pure formulas. Each formula is
//  the tested twin of an expression in the gather's GLSL: `shaders.ts` must
//  carry the same expression, and the engine binds these constants as
//  uniforms, so a second copy of any number fails a source pin.
//
//  64-24 adds the §3.4 wetness gate: `LAST_TOUCH_DRY_SECONDS` (the last-touch
//  field's one-week cleared sentinel), `bristleWetness` (the carrier's
//  timestamp law in mode 1) and `bristleTouchValue` (`bristleTouchFS`'s mix).
//  The engine imports the sentinel — this module never imports anything.
//
//  261119-pod adds the §3.3 deposit smear (its 6 px hash cell and 0.8 clamp)
//  and its two pure twins. `bristleSmearRate` IS the Pickup 1:1 mapping
//  (D-A): one knob, no second curve. Each twin mirrors one expression in
//  `shaders.ts`; the engine binds the constants as uniforms, so a literal
//  that replaces a declared constant, or a second copy of a law, fails the
//  source pins. Feather never widens §6's band: it raises the §4.4 paper
//  threshold radially (`BRISTLE_FEATHER_REACH`), so F0 keeps the reference's
//  full stroke and F1 opens the rim into dry specks. It never scales the
//  film's depth — that law wrote the artist's pale lane (see the constant).
//
//  THE §4.4 NAME COLLISION: `BRISTLE_GRAIN` (1.2) is the paint's paper-tooth
//  scale from §6 — NOT `Brush.grain` (0..1, the dry re-threshold the engine's
//  footprint mask has always read). They are different quantities that share
//  a word, exactly like the Stam solver's "viscosity" gotcha: the gather's
//  `uGrain` receives `BRISTLE_GRAIN`, the footprint mask keeps the brush's
//  grain, and neither is ever interchanged.
//
//  Layout per bristle (stride 8):
//    0 across      normalised across-position, -1..1   (§4.1 shape.x)
//    1 radiusScale tuft radius multiplier               (§4.2 shape.y)
//    2 touchReach  pressure needed to print             (§4.2 shape.z)
//    3 loadRate    per-bristle depletion multiplier     (§4.2 shape.w)
//    4 seed        stable per-bristle noise seed        (§3.1 state.z)
//    5 valueJitter colour multiplier                    (§4.2 state.w)
//    6 initialLoad pigment charge at stroke start       (§3.1 paint.w)
//    7 spare
// ============================================================

/** The reference's bristle cap: the set never exceeds a `1 × 256` texture (§4.1). */
export const BRISTLE_CAP = 256;
/** The reference's fixed inter-bristle spacing, in document pixels (§4.1). */
export const BRISTLE_SPACING_PX = 1.1;
/** The reference's bristle floor: small brushes pack tighter, not fewer (§4.1). */
export const BRISTLE_MIN = 40;
/**
 * §6 `paint.softness` — the REFERENCE's band, and its only one: the reference
 * has no Feather control, so every reference stroke uses this 0.09. It is a
 * constant in Studio too: Feather thins the film radially instead of touching
 * this band (a wider band ADDS paint — the inverted first cut). It remains the
 * neutral fallback for a missing / non-finite band width.
 */
export const BRISTLE_SOFTNESS = 0.09;
/**
 * Studio-only Feather (D-22; artist's rulings 2026-11-19, 2026-11-20, and the
 * 2026-11-22 pale-line rows): Feather owns the mark's EDGE, and F0 must read
 * CLEAN. Two earlier cuts were rejected: widening the threshold band lowered
 * the threshold and ADDS paint (the control read inverted); a lateral fade on
 * the coverage alone was erased by the dab-over-dab lerp, so F0/F100 differed
 * only by display blur. The 2026-11-20 law thinned the carried film at the
 * LATERAL rim — and wrote a continuous pale line (ENCLOSED 7.54 % in 231-px
 * runs at the artist's parameters): a depth fade gives the texel a small
 * deposit weight, and the dab lerp then holds the old film for ~100 px of
 * travel, so every pale cell froze into a lane. Its along-only selector was
 * rejected in UAT as a tiled band motif. The shipped law raises the §4.4
 * paper TOOTH threshold at the lateral rim and never scales the film's
 * depth: the edge opens into full-depth specks over paper, the way a drying
 * brush ends, and the rag comes from the paper (no along period). This
 * constant is the fraction of the silhouette the threshold opens over at F1
 * (`featherStart = edge · (1 - reach)`): F0 is a crisp edge, F1 opens the
 * outer band while the core stays loaded.
 *
 * 2026-11-20, the artist's live F100 report: at 0.65 the fade covered the
 * outer two-thirds of the silhouette, so F100 washed the stroke's body out
 * and where two feathered strokes met both films thinned to nothing — read as
 * a white glow seam. 0.30 keeps the mark's body solid and opens only the
 * outer rim.
 */
export const BRISTLE_FEATHER_REACH = 0.3;
/**
 * 2026-11-22 (the pale-line rows): how far the paper-tooth THRESHOLD rises at
 * the rim when Feather is 1, scaled by uFeather and ramped from `featherStart`
 * to BRISTLE_FEATHER_EDGE. 0.35 opens the rim into full-depth tooth specks
 * over paper without eating the loaded body — measured at the artist's
 * parameters: the core keeps 0.69-0.72 darkness out to 56 px, the specks
 * begin at ~64 px, and the fringe reaches paper by ~96 px. Feather never
 * scales the film's depth (that law wrote the pale lane); see
 * BRISTLE_FEATHER_REACH.
 */
export const BRISTLE_FEATHER_SHIFT = 0.35;
/**
 * The stroke's LEADING end cap: the fraction of the dab's forward half over
 * which the front of the mark fades. The start of a stroke is soft through
 * the reference's staggered landing ramp; without a matching takeoff the mark
 * ended on a hard dab edge (artist: "la fin est trop dure, elle devrait être
 * comme le début"). 2026-11-20: the cap no longer mixes toward
 * BRISTLE_FEATHER_REACH — that constant was lowered for the SIDES, which
 * made Feather shorten the ends. The cap now carries the gain at every
 * Feather, and the gather breaks it into hairs like the landing does.
 */
export const BRISTLE_FEATHER_CAP = 0.5;
/**
 * 2026-11-20 (artist: the end "like cutted by a knife"): the along-cap fade's
 * gain. The cap fraction above was tuned on small marks; on a 100 px brush it
 * spans ~30 px and reads as a cut. 1.8 lengthens the taper while leaving the
 * LATERAL fade (which owns its own constants) untouched.
 */
export const BRISTLE_CAP_GAIN = 1.8;
/**
 * 2026-11-20 (the artist's Dry re-range): the end transition's WIDTH follows
 * Dry. Dry 0 is a wet brush, and its end read as a long wet fade — it now
 * ends on a short, crisp taper. The ramp reaches full width at
 * BRISTLE_DRY_CAP_FULL, the acrylic default (Dry 70), so the validated
 * default is unchanged and Dry 100 keeps the width the artist approved.
 * The floor keeps the fade non-zero at Dry 0 (a zero width collapses
 * smoothstep's edges and hard-cuts every hair).
 */
export const BRISTLE_DRY_CAP_FLOOR = 0.12;
/** The Dry value (0..1) where the end cap reaches its full width. */
export const BRISTLE_DRY_CAP_FULL = 0.7;
/**
 * 2026-11-23 (the acrylic end-block): the stroke's TAKEOFF — the paper-tooth
 * threshold rise over the outer LEADING band of every dab, scaled by the same
 * `0.3 + 0.7 * uPressure` factor the coverage carries. A stroke ends on its
 * last running dab's leading frontier: every earlier frontier is repainted by
 * the dabs ahead, so the end that survives is exactly the band no later dab
 * covers. The along cap only fades DEPTH, and the deposit lerp holds film the
 * running dabs already committed (a small weight a keeps it for ~100 px), so
 * a depth fade cannot open that frontier — measured: the stopped end was a
 * wall at x = 1015 on every row, flat over 83 % of the width. Raising the
 * SAME paper threshold the Feather law uses turns the frontier into
 * full-depth tooth specks (no partial-depth window, no along-periodic motif):
 * at the acrylic record's parameters the stopped end reads 21.9 % flat / 12 px
 * longest same-x run (mouse 25.3 % / 34 px, decay 20.1 % / 17 px, mouse-lift
 * 10.4 % / 6 px, bake 23.7 % / 15 px) against the body's 0.578 darkness, and
 * the approved pen-lift end is unchanged (1.8 %). 1.1 clears a full-pressure
 * body (1.0 · 0.97) against the paper threshold's -0.25 floor, so a mouse
 * stop opens the frontier like a pen lift.
 */
export const BRISTLE_TAKEOFF_SHIFT = 1.1;
/**
 * end-cap-du-brush (2026-12-25, UAT #5, artist ruling: "I prefer you end cap
 * like the cap start"): the end-cap TAIL threshold — a bristle (brush)
 * sample whose would-be footprint radius falls below this fraction of the
 * body radius (the maximum radius over a bounded history of processed
 * samples) is an END-CAP TAIL sample: the pen is lifting and its pressure
 * is collapsing while the hand keeps travelling. That sample is held back
 * instead of stamped (Engine.holdTailSample → s.tailSamples): on recovery
 * the tail is replayed as-is, and on the ending tick it is replayed with
 * the pressure pinned to the body anchor, so the stroke keeps its full body
 * width to the end and the shipped end cap closes it like the start cap. At
 * or above this fraction the sample is full body width and processes
 * normally.
 */
export const BRISTLE_END_CAP_FULL_FRAC = 0.9;
/**
 * end-cap-du-brush (2026-12-25, UAT #5): the held-tail sample budget. A
 * pen-lift pressure collapse is a few events; a tail that stays held past
 * this many samples without recovering is not a lift — it is the stroke
 * simply thinning (a deliberate slow fade, a long light drag). Engine then
 * re-baselines the body radius to the tail and replays the held samples as
 * they were (own pressures), so a genuinely lighter stroke still paints at
 * its own width.
 */
export const BRISTLE_END_CAP_TAIL_MAX = 96;
/**
 * 2026-11-20 (the artist's large-brush steps; "samples should be proportional
 * to the size of the brush, to not slow down normal size brush"): the dab
 * chain is SUPERSAMPLED with the brush's canonical Size — the 3D motion
 * supersampling law — so a large tip motif is re-sampled more finely instead
 * of repeating as visible steps. Gated on the canonical Size (the slider the
 * artist reads), never on the document-pixel radius, which moves with the
 * sheet resolution. The per-dab ink divides by the same factor, so the wash
 * per distance is unchanged — only the sampling.
 *
 * 2026-11-20 (the artist's explicit table, after both the linear and the
 * exponential first passes): <50 → 1x, 100 → 2x, 200 → 4x, 240 → 8x,
 * 300 → 16x, 340 → 30x, above 340 → 50x. Interpolated linearly between the
 * anchors; the jump above 340 is a STEP, exactly as specified. Cost is the
 * trade the artist accepted ("increase sampling, but it increases render"):
 * big sizes stamp far more dabs; ≤50 is untouched.
 */
export const BRISTLE_SAMPLE_TABLE: ReadonlyArray<readonly [sizePx: number, scale: number]> = Object.freeze([
  [0, 1],
  [50, 1],
  [100, 2],
  [200, 4],
  [240, 8],
  [300, 16],
  [340, 30],
] as const);
/** Above this canonical Size the factor steps to {@link BRISTLE_SAMPLE_ABOVE}. */
export const BRISTLE_SAMPLE_ABOVE_PX = 340;
/** The step value above BRISTLE_SAMPLE_ABOVE_PX. */
export const BRISTLE_SAMPLE_ABOVE = 50;

/** The motion-supersampling factor for a canonical Size in px (1 = off). */
export function bristleSampleScale(sizePx: number): number {
  if (!Number.isFinite(sizePx)) return BRISTLE_SAMPLE_ABOVE;
  if (sizePx > BRISTLE_SAMPLE_ABOVE_PX) return BRISTLE_SAMPLE_ABOVE;
  const table = BRISTLE_SAMPLE_TABLE;
  for (let i = 1; i < table.length; i += 1) {
    const [x1, y1] = table[i]!;
    if (sizePx > x1) continue;
    const [x0, y0] = table[i - 1]!;
    if (x1 === x0) return y1;
    return y0 + ((sizePx - x0) / (x1 - x0)) * (y1 - y0);
  }
  return BRISTLE_SAMPLE_ABOVE;
}

/**
 * The lateral threshold shift's start anchor for Feather > 0. The 2026-11-20
 * white-seam ruling supersedes the earlier "even F0 keeps a soft lateral
 * edge" cut: at F0 the gather applies NONE of this shift — the rim is the
 * thresholded bristle coverage, so a drying stroke breaks into hairs instead
 * of fading into a blurred band over the paper. From Feather > 0 the shift
 * opens from this fraction of the silhouette and widens to
 * BRISTLE_FEATHER_REACH at F1 (its strength is also scaled by uFeather, so
 * the edge grows continuously from the ragged F0 rim).
 */
export const BRISTLE_FEATHER_MIN = 0.18;
/**
 * Where the mark's SILHOUETTE sits, in fractions of the nominal bristle
 * footprint radius. The outer third of the footprint is intermittent bristle
 * spill: the reference's visible half-width measures ~0.66 of it (probe:
 * 19 px visible vs 29 px nominal at size 19). Studio's analytic edge anchors
 * here, so Feather opens the edge WITHOUT resizing the brush — an edge at
 * the full nominal radius made F0 50 % wider than F100 (measured: 29 px vs
 * 18.5 px) and the slider read as a size control.
 */
export const BRISTLE_FEATHER_EDGE = 0.66;
/**
 * The display polish's one strength: a 5-tap soften of the PAINT FILM only
 * (never the paper), for every bristle sheet regardless of Feather. The
 * gather deposits near-binary coverage, so the mark's rim stair-steps at
 * document resolution; the artist asked for a slight blur to tame that.
 * Display-only — it never touches the stored film.
 */
export const BRISTLE_FILM_BLUR = 0.35;

// ------------------------- the trace and edge constants (64-23) -------------------------

/**
 * §6 `paint.grain` — the paint's paper-tooth scale: `threshold = 1.2·(1 − height) − 0.25`
 * maps the whole paper-height range into [−0.25, 0.95]. NOT `Brush.grain` (0..1, the
 * footprint mask's dry re-threshold): see the header's §4.4 collision note.
 */
export const BRISTLE_GRAIN = 1.2;

// ------------------------- Solid Bristle corrective (261206-gjh, 2026-12-06) -------------------------
//
//  SPIKE 012 IS THE ARBITER. The Q2/Q2b surface and tip laws were rejected at
//  Studio UAT because the calibration assumed the study's film SATURATES at
//  1.0 and because the default tip was a synthetic lane stencil rather than
//  the demo's sampled tip. The corrective ships the study's tip sampler and
//  the study page's HYBRID surface amplitude (the artist's read at the study
//  amplitude stayed aggressive; the hybrid preset is the page's own
//  compromise between the timid 011 emboss and the aggressive study one).
//
//  THE STUDY'S FILM IS THIN. The headless study engine
//  (`spike-012/study-src/engine.js`) run on the reference pinkSweep with the
//  demo tip and the artist's exact panel values (size 120, load 0.43,
//  dry 0.26, flow 0.86, paper 0.40 / scale 1.2, body grain 0.11) reads
//  ph median 0.0051, p90 0.0143, p99 0.0303, max 0.0736; its surf at
//  relief 0.35 reads median 0.46, p90 0.83, max 2.71 relief units with a
//  mean gradient of 0.16 units/px. The per-dab `min(1−h, ·)` saturation
//  never engages on one stroke, and for non-negative increments the additive
//  accumulation plus a display `min(1, ·)` is the same recurrence — no
//  saturating film deposit pass is required.
//
//  THE Q2 DISPLAY OVERSHOT ~15x. It mapped the engine's accumulated
//  thickness through 10.8 × 50 = 540 units per thickness unit against the
//  study's 35 (relief 0.35 × 100), putting every normal past the
//  normalisation knee: Emboss 2→5 moved the measured response only
//  10.59→10.99. The display now maps the film (SOLID_FILM_SCALE) through the
//  study page's HYBRID amplitude and the artist's own normal softening.
//
//  EMBOSS IS APPLIED ONCE, PER STROKE. The solid film is deposited at a
//  fixed reference (SOLID_EMBOSS_REFERENCE — the engine value at the UI's
//  row 2); each stroke's own gain is written into the RG16F marker's G lane
//  at paint time and the display derives the per-texel amplitude from it
//  (quick 261220-ibm). Q2b scaled the stored thickness by the paint-time row
//  AND the display scaled it again, making the surface ∝ emboss².
//
//  THE ONE calibration-delivery rule (quick 261207-hnq): the DISPLAY
//  calibration ships as SURFACE-program uniforms whose defaults are the
//  exported constants below (DEFAULT_SOLID_TUNING), bound per draw from the
//  engine's tuning bag — the Medium panel tunes the look live with no shader
//  recompile, and the neutral display permutations still declare none of
//  them. The GATHER constants are runtime uniforms as before; the three
//  sampler values (along stretch, tip alpha low/high) join the bag.

/**
 * The display mapping of the engine's R16F relief thickness into the study's
 * film — CALIBRATED, not assumed. With the artist's square tip (bristle-01),
 * the anchored sampler and the 2026-12-06 landing bag (size 120, load 43,
 * dry 26, Pickup 100, Feather noise 5), the headless probe (straight line,
 * 1080²) reads the covered film median 0.006397 / p90 0.007744 / p99 0.008881
 * / peak 0.009499. The study reference (spike-012 engine.js at the artist's
 * panel values, pinkSweep) reads 0.0051 / 0.0143 / 0.0303 / 0.0736. The
 * engine's film is denser and much flatter (no lift-dab/clump tail), so the
 * scale matches the study's FILM TERM at the MEDIAN: 0.0051/0.006397 = 0.797
 * -> 0.8. Every quantile above the median stays below the study's, which is
 * the softer read the artist asked for; matching the tail would lift the whole
 * mark. Q2b's 10.8 mapped a thickness peak to a nominal saturated film 1.0 the
 * study never reaches.
 */
export const SOLID_FILM_SCALE = 0.8;
/** The surface amplitude. The artist's read at his settings still called the
 *  study's aggressive preset too harsh, so the display uses the study page's
 *  HYBRID amplitude preset (renderer.js SURFACE_PRESETS.hybrid): Relief height
 *  0.30 × 100 shading units — the page's own compromise, half-way between the
 *  timid 011 emboss (0.12) and the aggressive study one (0.50). The Emboss row
 *  scales this amplitude ONCE, per stroke (quick 261220-ibm). */
export const SOLID_RELIEF_UNITS = 30;
/** The artist's Paper grain (0.40): the thickness-gated paper tooth,
 *  tooth × uSolidPaperDepth × 6 × toothVisibility(thickness) — full on thin
 *  paint, buried at TOOTH_BURIAL_THICKNESS (261220-gs6; no Body grain floor). */
export const SOLID_PAPER_DEPTH = 0.4;
/** The hybrid preset's shade clamp (renderer.js shadeFloor / shadeMax). */
export const SOLID_SHADE_MIN = 0.66;
export const SOLID_SHADE_MAX = 1.34;
/** The hybrid preset's shade lift (0.50; the study preset's 0.70 read harsh). */
export const SOLID_SHADE_LIFT = 0.5;
/** The hybrid preset's cavity (0.035; the shader doubles it, renderer.js). */
export const SOLID_CAVITY = 0.035;
/** The hybrid preset's gloss (0.03; the shader multiplies by 0.32, renderer.js). */
export const SOLID_GLOSS = 0.03;
/** The Medium relief crest light (quick 270101-kz9, SPECS/v2.2.1 Quick 24):
 *  the additive crest lift on the surface display arm —
 *  `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * RELIEF_CREST_GAIN`,
 *  added to the lit transmittance as `crestLift * solidW * vec3(1.0, 0.98,
 *  0.94)` and clamped at 1 (the paper white). Crest-only: exactly 0 at the
 *  flat field (studyShadeC 1) and on the shadow side (studyShadeC < 1), and it
 *  scales through studyShadeC (Light Intensity, Shade lift), solidAmp (the
 *  per-stroke Emboss amplitude) and solidW (the marker union weight).
 *  Calibration ACCEPTED at 4.0 (quick 270101-kz9) — the probe scene
 *  `relief-crest` stepped the gain 2.0 -> 2.5 -> 3.0 -> 4.0 and the dark
 *  stroke's darkCrestContrast.meanPositiveLift read 0.0198 / 0.0241 / 0.0285 /
 *  0.0371 (maxLift 0.1862 / 0.2243 / 0.2633 / 0.3383). The SPEC's original
 *  >= 0.15 mean bar would need a gain near 16 (the measured max studyShadeC - 1
 *  is ~0.085) and would blow the crests, so the human accepted 4.0 and the
 *  probe bars were recalibrated to the achieved read: crestLiftMin 0.03 (the
 *  measured 0.0371 clears it) and crestMaxLiftMin 0.3 (maxLift 0.3383 clears
 *  it). lightControl clips 0 real-paint texels; the single clipped texel is a
 *  near-paper fringe texel (gate luma 178.8 = 0.7011) excluded by the probe's
 *  documented nearPaperLumaMin 0.7 criterion. No UI row: the existing Shade
 *  lift row is the master. */
export const RELIEF_CREST_GAIN = 4.0;
/** The diffuse normal's steepness at 1 and 2 px, softened 25 % below the study
 *  shader's 1.2 / 1.8. The artist asked for a softer read beyond what the
 *  Emboss row can do; the heights, shade lift, cavity and gloss carry the rest
 *  of the hybrid preset's amplitude. */
export const SOLID_NORMAL_STEEP = 0.9;
export const SOLID_NORMAL_STEEP_FAR = 1.35;
/** The engine emboss value at the UI's row 2 (the study reference look). The
 *  solid film deposits at this fixed reference; each stroke's own Emboss row
 *  scales the surface once, through the gain captured in the RG16F marker at
 *  paint time (quick 261220-ibm). Since 261206-q3u the dab amount is
 *  pressure-free (the solid conc gate), so this reference is applied directly
 *  — no pressure division remains. */
export const SOLID_EMBOSS_REFERENCE = 0.02;
/** The paper.g gather band: the surface gather maps paper.g into the [0, 1]
 *  tooth the shipped threshold consumes. The paper field's height channel
 *  composes to roughly 0.2..0.8 about a 0.5 mean, and the procedural tooth it
 *  replaces is a 0..1 value-noise mix with the same 0.5 mean — mapping the
 *  central [0.25, 0.75] band onto the full tooth band keeps that mean
 *  (threshold at rest = the shipped 0.5) with a matching spread. The display
 *  maps the same way, so the surface's buried tooth and the gather's gate read
 *  one field. The gather arm of the one rule: runtime uniforms. */
export const SOLID_TOOTH_LO = 0.25;
export const SOLID_TOOTH_HI = 0.75;
/** The bundled Solid Bristle default tip id (the artist's bristle-01 square
 *  crop of the demo tip). Every bundled and imported mask is a full 512²
 *  square, so the study sampler reads the whole U/V square — no used-U
 *  fraction and no stamp aspect constant survive. */
export const SOLID_TIP_TEXTURE_ID = 'wc/default-bristle-solid';
/** The study's contact threshold (engine.js TIP_LO/TIP_HI): alpha is culled
 *  at ≤ 0.004 and deposited through smoothstep(0.005, 0.22). The partial
 *  clump rims survive; dense clumps deposit fully. */
export const SOLID_TIP_ALPHA_LO = 0.005;
export const SOLID_TIP_ALPHA_HI = 0.22;

// ------------------------- Solid Bristle live tuning (quick 261207-hnq) -------------------------
/**
 * The Solid Bristle tuning bag (quick 261207-hnq): the ten values the Medium
 * panel exposes, keyed exactly as the surface programs and the gather bind
 * them. The defaults ARE the shipped calibration constants above — a session
 * that never touches the panel renders the shipped look, and the defaults
 * stay the recoverable bag for a later bake (this quick is live-only).
 */
export interface SolidTuning {
  filmScale: number;
  reliefUnits: number;
  shadeLift: number;
  cavity: number;
  gloss: number;
  paperDepth: number;
  alongStretch: number;
  alphaLo: number;
  alphaHi: number;
  /** 2026-12-08: the tip's PRE-BLUR (0..1000, default 0 — the artist's
   *  order: Blur is not a smear, it filters the MASK itself (a mip-LOD bias
   *  on the uploaded full mip chain, capped at LOD 7.2) before any sampling, so the whole chip
   *  stamps softer). The panel slider runs 0..1000 linearly over this band
   *  (SOLID_TUNING_BANDS). */
  tipBlur: number;
  /** 2026-12-08: the non-study tip's along-stroke REPETITION multiplier
   *  (panel band 0..10000, default 0 — the artist's definition of Sampling:
   *  raise it and the chip repeats more often down the stroke; the trace
   *  turns continuous at 5000, where the shader's one-chip-cycle clamp
   *  saturates, so the band's top half is a smooth saturated range, never a
   *  coarser union). The chip itself is never stretched or phase-shifted per
   *  dab. The panel slider runs 0..10000 linearly over this band
   *  (SOLID_TUNING_BANDS). */
  tipSample: number;
  /** 2026-12-08, round 4 (the artist's definition): MOTION blur (0..1000;
   *  0 = off) — the REAL directional blur of the painted stroke image. While
   *  a Solid Bristle stroke with this row > 0 is live, the engine REPLACES
   *  the stroke layer's film with its directional convolution along the
   *  per-texel travel direction (17 symmetric triangle-weighted taps,
   *  Σw_used renormalised at the borders, STROKE_LAYER_MOTION); the row
   *  scales the reach only. The panel slider runs 0..1000 linearly over this
   *  band (SOLID_TUNING_BANDS). */
  tipMotionBlur: number;
  /** 2026-12-09 (artist decision, second design): the Solid-Bristle-only
   *  DYNAMIC SIZE row — the px of extra footprint DIAMETER gained at full pen
   *  pressure (band 0..500, default 50; 0 = shipped byte-identical). At
   *  full pressure a 10 px base paints 60 px with the default 50; a
   *  pressure-less pointer (mouse/trackpad) adds nothing and paints exactly
   *  the Size-set base. Applied by solidPressureRadius inside
   *  Engine.brushRadius; every other response id adds 0, so no preset
   *  exponent is double-counted. */
  pressureSize: number;
}
/** The stroke-anchored tip's along-stretch (the former engine-local
 *  TIP_ALONG_STRETCH): the sampler's lane length in tip-space units. */
export const SOLID_ALONG_STRETCH = 150;
/** The non-study tip sampler's shipped state: Blur 0 (the raw chip),
 *  Sampling 0 (one chip per diameter; raising it multiplies the chip's
 *  along-stroke repetition), Motion blur 0. The Render tab's rows adjust
 *  all three live. */
export const SOLID_TIP_BLUR = 0;
export const SOLID_TIP_SAMPLE = 0;
export const SOLID_TIP_MOTION_BLUR = 0;
/** The sampler rows' internal ceilings (2026-12-08, the artist's order: the
 *  trace only turns continuous at very high repetition; Blur pre-filters
 *  the mask up to a 2x2 mip). Each panel slider rides 0..its max linearly,
 *  step 1, precision 0 (SOLID_TUNING_BANDS). */
export const SOLID_TIP_BLUR_MAX = 1000;
export const SOLID_TIP_SAMPLE_MAX = 10000;
export const SOLID_TIP_MOTION_BLUR_MAX = 1000;
/** 261208-ize: Motion blur — the REAL directional blur of the painted stroke
 *  image (the artist's definition: "vector blur, called in video motion
 *  blur"). While a Solid Bristle stroke with the row > 0 is live, the engine
 *  convolves the stroke layer's film along the per-texel travel direction;
 *  the row 0..1000 maps linearly to a reach of up to this many stroke radii
 *  each way (0 = off, byte-identical). Not a mask resample, not a union of
 *  impressions — a blur of the paint. */
export const SOLID_MOTION_REACH_RADII = 1.5;
/** 2026-12-09 (artist decision, second design): the Render tab's
 *  "Max size" row — DYNAMIC SIZE. At full pen pressure the footprint
 *  grows by up to this many px of DIAMETER on top of the Size-set base (10 px
 *  base + 50 → 60 px at full pressure); with no pen pressure (mouse/trackpad)
 *  the footprint stays exactly the base. quick 261221-kwj (artist ruling
 *  2026-12-21): this document default serves the eight Medium surface
 *  responses (was Solid family only — the gate inside `solidPressureRadius`
 *  is `SURFACE_BRISTLE_RESPONSE_IDS`). quick 261224-j3y (artist ruling
 *  2026-12-24): the surface base is pressure-invariant (`pressureTaperFactor`
 *  returns 1 → the base is `size[1]`), so this px addition is the ONLY
 *  pressure-size term — diameter(p) = brushPx + maxPx·p, and Max size 0 is
 *  exactly the Brush size at every pressure. */
export const SOLID_PRESSURE_SIZE = 50;
/** The row's ceiling (SOLID_TUNING_BANDS): 500 px of extra diameter at full
 *  pressure. The addition only ever GROWS the footprint, so no dab-floor
 *  hazard exists at any setting. */
export const SOLID_PRESSURE_SIZE_MAX = 500;
/** The shipped defaults — one key per tuning row, each the calibration
 *  constant above. Frozen: callers copy before mutating (the engine bag and
 *  the app signal both start from a spread copy). */
export const DEFAULT_SOLID_TUNING: SolidTuning = Object.freeze({
  filmScale: SOLID_FILM_SCALE,
  reliefUnits: SOLID_RELIEF_UNITS,
  shadeLift: SOLID_SHADE_LIFT,
  cavity: SOLID_CAVITY,
  gloss: SOLID_GLOSS,
  paperDepth: SOLID_PAPER_DEPTH,
  alongStretch: SOLID_ALONG_STRETCH,
  alphaLo: SOLID_TIP_ALPHA_LO,
  alphaHi: SOLID_TIP_ALPHA_HI,
  tipBlur: SOLID_TIP_BLUR,
  tipSample: SOLID_TIP_SAMPLE,
  tipMotionBlur: SOLID_TIP_MOTION_BLUR,
  pressureSize: SOLID_PRESSURE_SIZE,
});
export interface SolidTuningBand {
  min: number;
  max: number;
  step: number;
  precision: number;
}
/** The ONE band table (D-4): the panel sliders and BOTH clamp sites (app
 *  setter, engine setter) read min/max/step/precision here. The tip-alpha
 *  bands never overlap (low ≤ 0.04 < 0.05 ≤ high), so the gather's
 *  smoothstep(lo, hi) edges stay ordered no matter what the panel commits. */
export const SOLID_TUNING_BANDS: Record<keyof SolidTuning, SolidTuningBand> = {
  filmScale: { min: 0.2, max: 2, step: 0.01, precision: 2 },
  reliefUnits: { min: 5, max: 60, step: 1, precision: 0 },
  shadeLift: { min: 0, max: 1.2, step: 0.01, precision: 2 },
  cavity: { min: 0, max: 0.15, step: 0.005, precision: 3 },
  gloss: { min: 0, max: 0.15, step: 0.005, precision: 3 },
  paperDepth: { min: 0, max: 1, step: 0.01, precision: 2 },
  alongStretch: { min: 20, max: 400, step: 5, precision: 0 },
  alphaLo: { min: 0.001, max: 0.04, step: 0.001, precision: 3 },
  alphaHi: { min: 0.05, max: 0.5, step: 0.005, precision: 3 },
  // The sampler rows sit AT their minimum by default (0 = shipped).
  // 2026-12-08 (artist): all three panel sliders ride these internal bands
  // linearly. Tip blur PRE-FILTERS the mask (mip LOD, 1000 caps at the ~3px
  // mip — the stamp stays visible); Sampling multiplies the chip's along
  // repetition (the trace turns continuous only at the top); Motion blur is
  // the engine's real directional blur of the stroke layer film and reaches
  // 1000 (SOLID_MOTION_REACH_RADII at the top — a pure normalised
  // convolution; the row scales reach, never the kernel's average).
  tipBlur: { min: 0, max: SOLID_TIP_BLUR_MAX, step: 1, precision: 0 },
  tipSample: { min: 0, max: SOLID_TIP_SAMPLE_MAX, step: 1, precision: 0 },
  tipMotionBlur: { min: 0, max: SOLID_TIP_MOTION_BLUR_MAX, step: 1, precision: 0 },
  // 2026-12-09 (artist decision, second design): the Render tab's Pressure
  // size row — extra footprint DIAMETER in px at full pen pressure, linear
  // 0..500, step 1. 0 disables it (the shipped byte-identical footprint);
  // a mouse (no pen pressure) always paints the Size-set base.
  pressureSize: { min: 0, max: SOLID_PRESSURE_SIZE_MAX, step: 1, precision: 0 },
};

/**
 * quick 261221-kwj: the eight shared Medium SURFACE responses — the surface
 * routing set (`isSurfaceBristleResponse` in brushes.ts), Pen 1B excluded.
 * Source of truth lives in this leaf module (bristles.ts imports nothing) so
 * brushes.ts can derive its family set without a cycle. The Pressure size law
 * (`solidPressureRadius` below) gates on THIS set (artist ruling 2026-12-21:
 * the row serves every Medium response).
 */
export const SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set([
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'bristle-solid',
  'bristle-solid-paint',
]);

/**
 * quick 261230-jsj: the eleven watercolor-group responses served by the Dab
 * brush beside the eight Medium surface responses. Explicit ids — never
 * derive via brushGroupOf (DEFAULT_MEDIUM_ID = 'watercolor' is a trap). The
 * source of truth lives in this leaf module (bristles.ts imports nothing);
 * the predicate `isWatercolorResponse` lives in brushes.ts beside
 * `isSurfaceBristleResponse`.
 */
export const WATERCOLOR_RESPONSE_IDS: ReadonlySet<string> = new Set([
  'round',
  'detail',
  'rigger',
  'flat',
  'hake',
  'filbert',
  'mop',
  'sponge',
  'spatter',
  'sumi',
  'dagger',
]);

/** The Solid family ids: Solid Bristle and its duplicate Solid paint. This is
 *  the Solid FILM family (Engine.ts solidFilm / solidDig) — NOT the Pressure
 *  size gate any more (quick 261221-kwj: Pressure size reads
 *  SURFACE_BRISTLE_RESPONSE_IDS above). */
export const SOLID_RESPONSE_IDS: ReadonlySet<string> = new Set([
  'bristle-solid',
  'bristle-solid-paint',
]);

/**
 * 2026-12-09 (the artist's decision, second design): the ONE DYNAMIC-SIZE
 * law — the footprint radius addition (document heights) that grows the brush
 * with REAL pen pressure. The engine footprint (Engine.brushRadius) and the
 * app cursor ring (aquarelleFootprintFor) both import THIS function, so the
 * two can never drift.
 *
 *   extraRadius = (amount / 2) · clamp01(pressure) / docHeight
 *
 * `amount` is the Render tab's Max size value in the SAME px the size
 * controls display (the diameter at the working height): at full pressure the
 * painted diameter grows by exactly `amount` px (10 px base + 200 → 210 px),
 * linearly with pressure; pressure 0 (a mouse/trackpad has no pen pressure)
 * adds nothing, so the mark stays exactly the Size-set base. quick
 * 261221-kwj (artist ruling 2026-12-21): the gate is the surface-bristle set
 * (the eight Medium surface responses, SURFACE_BRISTLE_RESPONSE_IDS above) —
 * Pen 1B, the watercolor responses and unknown ids return exactly 0. quick
 * 261224-j3y (artist ruling 2026-12-24): the surface base is pressure-
 * invariant (`pressureTaperFactor` below returns 1 → the base is `size[1]`),
 * so this px addition is the ONLY pressure-size term — diameter(p) = brushPx
 * + maxPx·p; Max size 0 is exactly the Brush size at every pressure. A
 * non-finite amount or pressure and a missing height read as 0 (the shipped
 * footprint); the setters clamp the amount to 0..SOLID_PRESSURE_SIZE_MAX
 * first.
 */
export function solidPressureRadius(
  brushId: string,
  amount: number,
  pressure: number,
  docHeight: number,
): number {
  if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;
  const growth = Number.isFinite(amount)
    ? Math.min(Math.max(amount, 0), SOLID_PRESSURE_SIZE_MAX)
    : 0;
  if (growth === 0) return 0;
  const p = clamp01(Number.isFinite(pressure) ? pressure : 0);
  const h = Number.isFinite(docHeight) && docHeight > 0 ? docHeight : 0;
  if (p === 0 || h === 0) return 0;
  return (growth * p) / (2 * h);
}

/**
 * quick 261224-j3y (artist ruling 2026-12-24): the ONE base-size pressure law
 * shared by Engine.brushRadius, aquarelleFootprint.brushRadius and
 * aquarelleStrokeBand.paintRadiusDocFor, so the three mirrors cannot drift.
 *
 * The eight Medium surface responses (SURFACE_BRISTLE_RESPONSE_IDS above)
 * have a pressure-INVARIANT base: this returns exactly 1 at every pressure and
 * exponent, so the base footprint becomes the full-pressure `Brush.size[1]` —
 * Max size 0 paints exactly the Brush size, and `solidPressureRadius` is the
 * ONLY pressure-size term (diameter(p) = brushPx + maxPx·p). Every other brush
 * (watercolor responses, Pen 1B) keeps the preset BrushPreset.pressureSize
 * exponent taper: clamp01(pressure)^exponent, a non-finite pressure reading as
 * 0 (never NaN). This module stays import-free.
 */
export function pressureTaperFactor(brushId: string, pressure: number, exponent: number): number {
  if (SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 1;
  return Math.pow(clamp01(Number.isFinite(pressure) ? pressure : 0), exponent);
}

/** §4.3 `paint.streak` — how early in the drying process the dashes start (0.9). */
export const BRISTLE_STREAK = 0.9;
/** §4.3 `paint.streakLength` — the dash wavelength along the stroke, in CSS px (18). */
export const BRISTLE_STREAK_LENGTH = 18;
/** §4.4 `streakShare` — how much of the paper height is brush-local streaks vs cloud (0.15). */
export const BRISTLE_STREAK_SHARE = 0.15;
/** §5.3 `rimContact` — the global amplitude of the rim's contact wobble (0.45). */
export const BRISTLE_RIM_CONTACT = 0.45;
/** §4.3/§4.5 `hairs` — how hard dryness cuts, and how much the body reads local (0.45). */
export const BRISTLE_HAIRS = 0.45;
/** §5.5 `dryEdge` — the coverage multiplier the outermost bristles sink to (0.35). */
export const BRISTLE_DRY_EDGE = 0.35;
/** §5.4 `paint.landing` — the spread of the staggered landing (1.6). */
export const BRISTLE_LANDING = 1.6;

// ------------------------- Spec 10: the stroke layer's lateral alpha -------------------------
//
//  Edge transparency (amount, 0..1) and Edge falloff (shape bias, 0..1) shape
//  ONE lateral factor on the per-stroke translucent LAYER's alpha — the
//  stroke's own deposited paint, never the gather film. The factor spans the
//  WHOLE lateral coordinate, from the centre line (u = 0, weight 1) to the
//  stroke's VISUAL edge (u = 1, weight 1 − amount) — there is no opaque
//  plateau: at amount 100 only the centre line retains full alpha. The shape
//  bias's exponent is the tested twin `edgeFalloffExponent` below.
/** The lateral field's anchor, in nominal-footprint units (0.9): the engine
 *  writes `u = clamp(|across| / (uRadius · BRISTLE_LAYER_EDGE), 0, 1)` into
 *  layerFilm attachment 1, so u = 1 is the stroke's visible edge.
 *
 *  261126: measured at 2048 on the shipped edge-layer scene (radius 55 px),
 *  the layer's own cover_L rows read a plateau to ~33 px, the 0.9-of-peak
 *  silhouette at ~35 px, half-cover at ~39.5 px, 5 % at ~46 px and zero at
 *  ~50-52 px. The old anchor (BRISTLE_FEATHER_EDGE, 0.66 ⇒ saturation at
 *  36 px) clamped to u = 1 INSIDE the visible deposit, then applied a 0.30
 *  start plateau on top — two plateaus at once, which is the solid core the
 *  artist reported. 0.9 places u = 1 at the coverage's visible end, where the
 *  fringe is under 2-5 % cover, so the fade spans the full mark. */
export const BRISTLE_LAYER_EDGE = 0.9;

// ------------------------- v6.4: the corner tip fade's band -------------------------
//
//  The artist's direction after the v6.3 UAT ("at corner or fast/violent or
//  abrupt curve, you could fade start and end tip with a noise ... more
//  natural brush instead to have geometry in angle strokes"): a dab the
//  corner seal adopted dissolves its chip's HARD along-ends over a band of
//  the chip cycle, ragged by the feather law's document cloud (see the
//  corner permutation in shaders.ts). The band is the dissolve's reach from
//  each along end as a fraction of ONE chip cycle (the gather's along u
//  advances one cycle every 2·hw px), so the taper scales with the brush.
//  This is ONE engine constant, not an artist-facing knob; the shipped value
//  is the render-pick result of the UAT candidates (subtle / medium /
//  strong = 0.07 / 0.12 / 0.20 probed on the artist's own failing strokes).
export const TIP_CORNER_FADE_BAND = 0.12;

// ------------------------- the contact pressure law (spike 004) -------------------------
//
//  The pointer's pressure is NOT the pressure the reference's carrier and
//  gather read. `press()` (app.js:445) seeds the brush at 0.3·penPressure and
//  `update()` (app.js:521-531) converges it, each frame, toward
//    mix(pressureSlow 1, pressureFast 0.42, speedRamp) · penPressure · attackRamp
//  with speedRamp = smoothstep(0, pressureSpeed 1.4, speed / shortSide) and
//  attackRamp = smoothstep(0, attack 0.018 · shortSide, distance). A fast mouse
//  drag therefore paints at ~0.42, not 1.0 — and BOTH the coverage factor
//  (0.3 + 0.7·pressure) and the touch gate follow it, which is the whole of
//  the reference's core porosity. The engine keeps its authored pressure for
//  the footprint/radius (Studio's size law) and feeds this contact pressure to
//  the bristle carrier and gather only.
export const BRISTLE_PRESSURE_SLOW = 1;
export const BRISTLE_PRESSURE_FAST = 0.42;
export const BRISTLE_PRESSURE_SPEED = 1.4;
export const BRISTLE_PRESSURE_ATTACK = 0.018;
export const BRISTLE_PRESSURE_ATTACK_FLOOR = 0.45;
/** `press()`: the brush starts a stroke at 0.3·penPressure. */
export const BRISTLE_PRESSURE_START = 0.3;

/**
 * §3.1: the reference's brush contact pressure. `speed` is in document heights
 * per second (app.js divides device px/s by the short side), `strokeDistPx`
 * is the brush's cumulative path in document texels, `docShortPx` the
 * document's short side. A non-finite argument reads as the neutral pen
 * pressure 1 / zero speed / zero distance, never NaN.
 *
 * `pressureLink` (0..1, quick 261121-umu) is how much the authored pen
 * pressure enters this CONTACT gate: 1 keeps the shipped formula exactly; 0
 * makes the gate independent of the authored pen while the speed and attack
 * ramps still apply — a light press then thins the mark through the footprint,
 * not through the gate. A non-finite link reads as 1 (the never-NaN contract).
 *
 * `speedLink` (0..1, 2026-11-21) is how much the HAND SPEED enters the same
 * gate: 1 keeps the shipped formula exactly; 0 removes the speed ramp, so a
 * fast hand deposits like a slow one and the Dry law alone decides whether the
 * paint runs out. A non-finite link reads as 1.
 */
export function bristleContactPressure(
  penPressure: number,
  speed: number,
  strokeDistPx: number,
  docShortPx: number,
  pressureLink = 1,
  speedLink = 1,
): number {
  const authored = Number.isFinite(penPressure) ? clamp01(penPressure) : 1;
  const link = Number.isFinite(pressureLink) ? clamp01(pressureLink) : 1;
  // mix(1, authored, link), associated so link 1 returns `authored` exactly.
  const pen = authored + (1 - authored) * (1 - link);
  const v = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const d = Number.isFinite(strokeDistPx) ? Math.max(0, strokeDistPx) : 0;
  const reach = Number.isFinite(docShortPx) && docShortPx > 0 ? BRISTLE_PRESSURE_ATTACK * docShortPx : 0;
  const speedLinkClamped = Number.isFinite(speedLink) ? clamp01(speedLink) : 1;
  // `× 1` is exact in IEEE, so the shipped link 1 is bit-identical.
  const speedRamp = smoothstep(0, BRISTLE_PRESSURE_SPEED, v) * speedLinkClamped;
  const attackRamp = reach > 0 ? smoothstep(0, reach, d) : 1;
  return (
    mix(BRISTLE_PRESSURE_SLOW, BRISTLE_PRESSURE_FAST, speedRamp) *
    pen *
    mix(BRISTLE_PRESSURE_ATTACK_FLOOR, 1, attackRamp)
  );
}

// ------------------------- the §3.4 wetness gate (64-24) -------------------------

/**
 * D-24: the last-touch field's CLEARED value — one week before the clock's
 * zero. A cleared R32F reads 0, which the gate would read as "touched at t = 0"
 * and every texel would start wet; −604800 s makes `exp(−age / wetSeconds)`
 * 0 to float precision for any tack time. The only cleared value the engine
 * ever writes into the field, declared HERE with the module's other laws and
 * imported by `Engine.ts` — never a second copy.
 */
export const LAST_TOUCH_DRY_SECONDS = -604800;

// ------------------------- the §3.3 smear (261119-pod) -------------------------

/**
 * §3.3 `smear`: the reference hashes in bands ALONG the stroke —
 * `floor(distanceAlong / 6)` at 1080 device pixels (app.js:1191-1193). The
 * 6 px period is the reference's own number, restated as a declared constant
 * so the gather's uniform and the twin cannot drift.
 */
export const BRISTLE_SMEAR_PERIOD_PX = 6;

/**
 * §3.3: `carried = mix(carried, canvas, clamp(smear, 0, cap))` — the clamp
 * on how much of the pre-dab snapshot one deposit texel may inherit.
 * 2026-11-20 (artist): raised from the reference's 0.8 to 1.0. The Pickup
 * knob now carries its own response curve (2x at 100 %), the cap was binding
 * across most of the contact band, and the artist's maximum must read as a
 * full wet-on-wet pull — the strongest texels may adopt the sheet's colour
 * outright.
 */
export const BRISTLE_SMEAR_CAP = 1.0;

/**
 * 2026-11-26 (the artist's big-brush smoothing): the canonical-Size band where
 * the big-brush laws blend in — 0 at 200 px, 1 at 300 px. Above 200 px the
 * smear's per-cell hash tiles read as pixelation on big brushes (measured on
 * the live yellow/pink overlap: hard 6-px rectangles in the colour blend) and
 * the cap alpha's per-hair stagger reads as a pale cap line. Both blend onto
 * their smooth arms; at or below 200 px every term reduces to the shipped law.
 */
export const BRISTLE_BIG_FROM_PX = 200;
export const BRISTLE_BIG_TO_PX = 300;

/**
 * 261126-rov: the seeded interior displacement. The dark bristle-run bands
 * read the run lattice; a per-stroke seeded Perlin fBm displacing the lattice
 * lookup breaks the straight stripes while the coverage/film laws stay
 * untouched. Every brush size is displaced; the fragment's Pickup gate
 * (uSmear 0..0.15) keeps Pickup 0 byte-identical. The pickup/blend colour
 * lines have NO field of their own (the artist's live ruling): they follow
 * the body lattice with no micro displacement. Engine.bindGather binds these
 * as uniforms, so the shader cannot drift from the twins.
 */
/** The three-octave fBm's cells per half-width (across, along). */
export const BRISTLE_DISPLACE_CELLS_X = 0.5;
export const BRISTLE_DISPLACE_CELLS_Y = 0.6;
/** The lookup displacement at gate 1 and full interior, across units. */
export const BRISTLE_DISPLACE_AMP = 0.5;
/** The interior mask: full displacement inside 0.75, zero past 0.95. */
export const BRISTLE_DISPLACE_RIM_INNER = 0.75;
export const BRISTLE_DISPLACE_RIM_OUTER = 0.95;
/** The two per-stroke seed coordinates derive from the recorded bristle set. */
export const BRISTLE_DISPLACE_SEED_A = 137;
export const BRISTLE_DISPLACE_SEED_B = 149;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * §4.1: `count = round(clamp(2·halfWidth / 1.1, 40, 256))`.
 * `halfWidthPx` is the footprint half-width in document texels (the
 * reference's device pixels). A non-finite or non-positive half-width maps to
 * the floor: a stroke always prints some bristles.
 */
export function bristleCount(halfWidthPx: number): number {
  if (!Number.isFinite(halfWidthPx) || halfWidthPx <= 0) return BRISTLE_MIN;
  return clamp(
    Math.round(clamp((2 * halfWidthPx) / BRISTLE_SPACING_PX, BRISTLE_MIN, BRISTLE_CAP)),
    BRISTLE_MIN,
    BRISTLE_CAP,
  );
}

/**
 * 64-22 (D-22): the gather's coverage band. The reference's 0.09 is a
 * constant: Feather never widens it (a wider band lowers the threshold and
 * ADDS paint — the inverted first cut the artist rejected). The argument is
 * kept so every recorded call site and the replay record stay stable.
 */
export function gatherSoftness(_feather: number): number {
  // The band is the reference's constant; Feather never widens it (that was
  // the inversion: a wider band lowers the threshold and ADDS paint).
  return BRISTLE_SOFTNESS;
}

/**
 * Spec 10: `e = 2^(2b - 1)` — the falloff shape bias as the fade's exponent,
 * clamped to `[0.5, 2]`. Canonical falloff 0 / 50 / 100 maps to 0.5 / 1 / 2:
 * the broad fade, linear, and the rim fade. A non-finite bias reads as linear
 * (1): a missing record key replays the neutral shape, never NaN.
 */
export function edgeFalloffExponent(bias: number): number {
  if (!Number.isFinite(bias)) return 1;
  return clamp(2 ** (2 * clamp01(bias) - 1), 0.5, 2);
}

// ------------------------- Spec 11: the feather noise's band-relative scale -------------------------
//
//  The feather band is radius-relative, so at small brush sizes it is
//  narrower than the paper's cloud features and the rim reads smooth.
//  Feather noise mixes a brush-relative grain into the paper tooth, its
//  feature size derived from the BAND (a fixed number of features across
//  it), with a pixel floor so the specks stay visible on tiny brushes.
//  These values are STARTING POINTS calibrated by the `feather-noise`
//  probe — the shader reads them as uniforms and never re-types a literal,
//  and the twins below are the one tested source of the period and the zoom.

/** Spec 11: the number of grain features the band holds (the band's width / this = the period). */
export const FEATHER_NOISE_FEATURES = 4;
/** Spec 11: the grain's pixel floor — below it the band holds 1–2 lobes, accepted as the floor limit. */
export const FEATHER_NOISE_MIN_PX = 2;
/** Spec 11: the period ceiling — a wide brush never carries cloud-sized specks. */
export const FEATHER_NOISE_MAX_PX = 16;
/** Spec 11: the tooth's shortest period — the reference the zoom maps the derived period onto. */
export const FEATHER_NOISE_REFERENCE_PX = 1.1;
/**
 * Spec 11 amendment 2026-11-26b: the body profile's depth multiplier. The grain
 * weight is `mix(FLOOR, 1, u^(e · DEPTH))` over the Edge-transparency span, so
 * a smaller value opens the profile deeper sooner. Starting point — tuned by
 * the `feather-noise` probe.
 */
export const FEATHER_NOISE_DEPTH = 0.5;
/**
 * Spec 11 amendment 2026-11-26d: the grain's weight on the centre line. The
 * artist's ruling is that the grain fills the brush BODY — at Edge 100 the rim
 * fades out, so rim-weighted grain would read as a border only. The floor keeps
 * the paper visible (mix, never replace) while the grain spans the whole body.
 * Starting point — tuned by the `feather-noise` probe (range 0.6–0.9).
 */
export const FEATHER_NOISE_FLOOR = 0.75;
/**
 * Spec 11 amendment 2026-11-26e (the artist's yellow-curve ruling): the
 * BODY-WIDE threshold rise at noise 100. Swapping the tooth texture alone is
 * invisible inside the mark — the body's coverage is ~1, so the threshold
 * passes everywhere and a different tooth changes nothing (measured: core
 * variation 0.0028 -> 0.0024). Raising the threshold INTO the tooth's range
 * makes the paper punch specks through the whole body, which is the interior
 * break-up the artist drew. Threshold-only: no depth fade, no lane risk.
 * Starting point — tuned by the `feather-noise` probe (range 0.5–1.2).
 */
export const FEATHER_NOISE_LIFT = 1.4;

/**
 * The re-index's NEUTRAL slider value (artist ruling 2026-11-27k): 20 is the
 * delivered base look — the shipped Feather edge with no cloud break-up — and
 * the default. 0 is the clean edge (see `featherEdgeClean`); above 20 the
 * cloud erosion rises to the full break-up at 100. The slider arrives
 * normalised (0..1). 20 canonical is exactly 0.2, so the UI's 20 round-trips
 * to this value with no float drift.
 */
export const FEATHER_NOISE_NEUTRAL = 0.2;

/**
 * The Feather-noise BREAK-UP DRIVE (artist re-index 2026-11-27k). The recorded
 * slider is the artist's scale; the cloud erosion reads this drive:
 *   0 .. 20   -> 0                   (no break-up: the clean edge at 0, the
 *                                     shipped base from 20 on)
 *   20 .. 100 -> (n - 0.2) / 0.8     (light at 40, medium at 60, full at 100)
 * Linear, so every value in between interpolates. A non-finite slider reads
 * 0 (the neutral break-up): a missing record key replays the base shape.
 */
export function featherNoiseDrive(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return clamp01((clamp01(n) - FEATHER_NOISE_NEUTRAL) / (1 - FEATHER_NOISE_NEUTRAL));
}

/**
 * The re-index's EDGE-CLEAN weight (artist ruling 2026-11-27k): the shipped
 * Feather edge raggedness is scaled by smoothstep(0, 20, slider) — 0 at
 * slider 0 (a CLEAN edge, zero rim noise) rising to 1 at the neutral 20 (the
 * delivered base look). Past 20 it stays 1: the break-up owns every change
 * above 20. A non-finite slider reads 1 — a missing record key replays the
 * base edge, never NaN.
 */
export function featherEdgeClean(n: number): number {
  if (!Number.isFinite(n)) return 1;
  const t = clamp01(clamp01(n) / FEATHER_NOISE_NEUTRAL);
  return t * t * (3 - 2 * t);
}

/**
 * Spec 11: `period = clamp(bandPx / FEATURES, MIN, MAX)` — the grain's feature
 * period in document px, derived from the feather band's width. A non-finite
 * or non-positive band reads the floor: a tiny brush always gets visible
 * specks, never a zero period.
 */
export function featherNoisePeriodPx(bandPx: number): number {
  if (!Number.isFinite(bandPx) || bandPx <= 0) return FEATHER_NOISE_MIN_PX;
  return clamp(bandPx / FEATHER_NOISE_FEATURES, FEATHER_NOISE_MIN_PX, FEATHER_NOISE_MAX_PX);
}

/**
 * Spec 11: `rimScale = REFERENCE_PX / period` — the zoom the shader applies to
 * the paper sampling coordinate, so the derived period is what the mark
 * actually shows. Total and strictly positive: the period is never zero.
 */
export function featherNoiseScale(bandPx: number): number {
  return FEATHER_NOISE_REFERENCE_PX / featherNoisePeriodPx(bandPx);
}

// ------------------------- the trace and edge formulas (64-23) -------------------------
//
//  Each function below is the tested twin of one expression in the gather's
//  GLSL (shaders.ts, BRISTLE_GATHER). The constants above are bound as
//  uniforms, so the fragment and these helpers cannot drift: a literal that
//  replaces a declared constant fails the source pins in bristles.test.ts.
//  Every helper is pure and total — no clock, no RNG, no module state — and a
//  non-finite argument returns the neutral value documented on it, never NaN.

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fract = (v: number) => v - Math.floor(v);

/**
 * §4.3: `dryness = clamp((1 − load)·streak·1.6, 0, 1)` — how far a bristle has
 * dried. A loaded bristle (load 1) is 0; load 0.5 is 0.72; load 0 saturates at
 * 1. A non-finite load reads as fully loaded (0): a missing record key replays
 * a solid stroke, never a broken one.
 */
export function bristleDryness(load: number): number {
  const l = Number.isFinite(load) ? load : 1;
  return clamp((1 - l) * BRISTLE_STREAK * 1.6, 0, 1);
}

/**
 * §4.3: `broken = mix(1, smoothstep(0.3, 0.7, streak), dryness·hairs)` — the
 * stroke eating itself. A loaded bristle returns exactly 1 at any noise; as it
 * dries the term becomes the thresholded along-stroke noise at the `hairs`
 * weight, so each bristle prints in dashes whose wavelength is
 * `STREAK_LENGTH` and whose phase is its own seed. A non-finite load reads as
 * fully loaded and a non-finite noise as the smooth peak (1): both replay the
 * solid look.
 */
export function bristleBroken(load: number, streakNoise: number): number {
  const dryness = bristleDryness(load);
  const noise = Number.isFinite(streakNoise) ? streakNoise : 1;
  return mix(1, smoothstep(0.3, 0.7, noise), dryness * BRISTLE_HAIRS);
}

/**
 * §4.4: `threshold = grain·(1 − height) − 0.25` — the paper tooth as a bar,
 * not a texture. At grain 1.2 a peak (height 1) maps to −0.25 (any coverage
 * deposits) and a valley (height 0) to 0.95 (only a nearly solid load does).
 * A non-finite grain replays §6's `BRISTLE_GRAIN`; a non-finite height reads
 * as no tooth (0), so missing paper data never invents peaks.
 */
export function bristleThreshold(grain: number, height: number): number {
  const g = Number.isFinite(grain) ? grain : BRISTLE_GRAIN;
  const h = Number.isFinite(height) ? height : 0;
  return g * (1 - h) - 0.25;
}

/**
 * §4.4: `smoothstep(threshold − softness, threshold + softness, coverage)` —
 * the band the threshold is smoothed by. At coverage = threshold it is exactly
 * 0.5; it saturates at 0 below the low edge and 1 above the high edge. A width
 * of exactly 0 is the law's own limit: a HARD step (Feather 0 has no feather).
 * A non-finite coverage prints nothing (0), a non-finite threshold reads as no
 * tooth (0), and a non-finite or negative width replays the reference's own
 * band (0.09) — the band widens only through `gatherSoftness`.
 */
export function bristleSoftnessBand(coverage: number, threshold: number, softness: number): number {
  const c = Number.isFinite(coverage) ? coverage : 0;
  const t = Number.isFinite(threshold) ? threshold : 0;
  if (softness === 0) return c >= t ? 1 : 0;
  const s = Number.isFinite(softness) && softness > 0 ? softness : BRISTLE_SOFTNESS;
  return smoothstep(t - s, t + s, c);
}

/**
 * §5.4: `landing = (0.04 + 0.7·fract(seed·13.7)²)·landing` — how many brush
 * widths a bristle must travel before it prints at all. At the reference's
 * landing 1.6 the offset spans [0.064, 1.184), squared so most bristles land
 * early and a few land late. A non-finite seed reads as 0 → the earliest
 * landing (0.064).
 */
export function bristleLandingOffset(seed01: number): number {
  const seed = Number.isFinite(seed01) ? seed01 : 0;
  const f = fract(seed * 13.7);
  return (0.04 + 0.7 * f * f) * BRISTLE_LANDING;
}

/**
 * §5.4: `landed = smoothstep(offset, offset + 0.12, strokeDistance/halfWidth)` —
 * the per-bristle landing ramp. A non-finite offset lands at 0; a non-finite
 * distance reads as fully landed (1), i.e. no ramp — the pre-64-23 look.
 */
export function bristleLanded(offset: number, distOverHalfWidth: number): number {
  const o = Number.isFinite(offset) ? offset : 0;
  const d = Number.isFinite(distOverHalfWidth) ? distOverHalfWidth : 1;
  return smoothstep(o, o + 0.12, d);
}

/**
 * §5.3: `rim = 0.25 + 0.75·smoothstep(0.45, 1, |across|)` — the share of the
 * contact wobble this bristle receives: a quarter at the centre, the full
 * amount at the extreme edge. A non-finite across reads as the centre.
 */
export function bristleRim(across: number): number {
  const a = Number.isFinite(across) ? Math.abs(across) : 0;
  return 0.25 + 0.75 * smoothstep(0.45, 1, a);
}

/**
 * §5.5: `dryEdge = mix(1, dryEdge, smoothstep(0.3, 1.05, |across|))` — the rim
 * coverage bias: 1 at the core, §6's `BRISTLE_DRY_EDGE` (0.35) at the rim. A
 * non-finite across reads as no bias (1).
 */
export function bristleEdgeBias(across: number): number {
  const a = Number.isFinite(across) ? Math.abs(across) : 0;
  return mix(1, BRISTLE_DRY_EDGE, smoothstep(0.3, 1.05, a));
}

/**
 * §4.5: `body = mix(wide/5·presence, local, hairs)` — the wide brush body
 * versus the fine per-bristle fibres, mixed by the same `hairs` that breaks a
 * drying stroke. The caller supplies `presence = min(profileSum/0.5, 1)`. A
 * non-finite wide/local/presence reads as 0; a non-finite hairs reads as 1
 * (local only — 64-22's body), so a missing key replays the shipped look.
 */
export function bristleBody(wide: number, local: number, presence: number, hairs: number): number {
  const w = Number.isFinite(wide) ? wide : 0;
  const l = Number.isFinite(local) ? local : 0;
  const p = Number.isFinite(presence) ? presence : 0;
  const h = Number.isFinite(hairs) ? hairs : 1;
  return mix((w / 5) * p, l, h);
}

/**
 * §4.5/§5.5: `coverage = body·(0.3 + 0.7·pressure)·edgeBias` — the coverage
 * the threshold is tested against. Pressure arrives from the engine's existing
 * pressure law (§5.2, untouched); this helper only formats it. A non-finite
 * body prints nothing (0), a non-finite pressure reads as the 0.3 floor, and a
 * non-finite edge bias reads as no bias (1).
 */
export function bristleCoverage(body: number, pressure: number, edgeBias: number): number {
  const b = Number.isFinite(body) ? body : 0;
  const p = Number.isFinite(pressure) ? pressure : 0;
  const e = Number.isFinite(edgeBias) ? edgeBias : 1;
  return b * (0.3 + 0.7 * p) * e;
}

// ------------------------- the §3.4 wetness laws (64-24) -------------------------

/**
 * §3.4: `wetness = exp(−age / wetSeconds)` — how much of its paint a texel
 * still gives up. `age` is SECONDS since the last touch (the last-touch
 * field, on the virtual clock) and `wetSeconds` is the paint's tack time,
 * floored at 1 so a zero or negative record value can never divide by zero.
 * A negative or non-finite age reads as 1 — a future timestamp is not yet
 * old, and a missing one must replay the fresh look, never NaN. The result
 * is clamped to 0..1 (exact float: `exp(−600/7)` is ~6e−38, still finite).
 */
export function bristleWetness(ageSeconds: number, wetSeconds: number): number {
  if (!Number.isFinite(ageSeconds) || ageSeconds < 0) return 1;
  const tau = Number.isFinite(wetSeconds) && wetSeconds > 1 ? wetSeconds : 1;
  return clamp01(Math.exp(-ageSeconds / tau));
}

/**
 * §3.4 / the touch stamp: `value = prev + (now − prev)·clamp01(mask)` — the
 * exact law `bristleTouchFS` runs, and the tested twin of its
 * `mix(prev, uNow, weight)`. Mask 0 leaves the field untouched, mask 1
 * writes `now`, and the result always lies between the two inputs. Total:
 * a non-finite prev reads as `now` (nothing to keep), a non-finite now as
 * the kept value, a non-finite mask as 0 (a missing weight records no
 * touch), and two missing times as 0 — never NaN.
 */
export function bristleTouchValue(prev: number, now: number, mask: number): number {
  const p = Number.isFinite(prev) ? prev : Number.isFinite(now) ? now : 0;
  const n = Number.isFinite(now) ? now : p;
  const m = Number.isFinite(mask) ? clamp01(mask) : 0;
  return p + (n - p) * m;
}

// ------------------------- the §3.3 smear and four-side Feather twins (261119-pod) -------------------------

/**
 * 261119-pod (D-A): the §3.3 smear rate IS the Pickup global — one knob, two
 * laws. Canonical 0..100 maps 1:1 onto 0..1 before it reaches the engine, so
 * Pickup 0 returns EXACTLY 0 (the guard skips the snapshot read AND the
 * weight is zero — belt and braces) and Pickup 100 returns EXACTLY 1. A
 * non-finite value reads as 0: a missing key never invents a smear.
 */
export function bristleSmearRate(pickup: number): number {
  return Number.isFinite(pickup) ? clamp01(pickup) : 0;
}

/**
 * §3.3: `smear = pickup · wet · hash` clamped to `[0, BRISTLE_SMEAR_CAP]` —
 * how far one deposit texel is carried toward the pre-dab snapshot. `wet` is
 * the gather's own wetness (age off the snapshot's cover alpha) and `hash` is
 * the reference's `hash21(nearest, floor(along / period))`. Monotone in each
 * argument and exactly 0 at rate 0. Any non-finite argument reads as 0 — a
 * missing term replays the dry look, never NaN.
 */
export function bristleSmearWeight(rate: number, wet: number, hash: number): number {
  if (!Number.isFinite(rate) || !Number.isFinite(wet) || !Number.isFinite(hash)) return 0;
  return clamp(rate * wet * hash, 0, BRISTLE_SMEAR_CAP);
}

export interface BristleSet {
  readonly count: number;
  /** The 8-float records, count × 8. */
  readonly data: Float32Array;
}

/**
 * Port of the reference's `C()` (app.js:363), notes §4.2:
 *  - bristles are generated in runs of 3–17 sharing radius/touch/load/value,
 *  - 18 % of runs are 0.94–0.99 (dark fibres), 12 % 1.02–1.06 (light),
 *  - per bristle: ±30 % of a spacing of positional jitter, edge bristles
 *    thicker and drier, and a fine ±4 % value jitter.
 *
 * `rng` is the stroke's seeded generator. The call order is the determinism
 * contract (see the file header): changing it changes every bristle.
 */
export function makeBristles(count: number, rng: () => number): BristleSet {
  const n = clamp(Math.trunc(count), BRISTLE_MIN, BRISTLE_CAP);
  const data = new Float32Array(n * 8);
  const spacing = 2 / n;
  let i = 0;
  while (i < n) {
    // §4.2 run header — ONE draw per field, even when the run is clipped.
    const run = 3 + Math.floor(rng() * 14);
    const d = 0.75 + rng() * 0.6;
    const f = (rng() - 0.5) * 0.16;
    const p = 0.88 + rng() * 0.12;
    const valuePick = rng();
    let m: number;
    if (valuePick < 0.18) m = 0.94 + rng() * 0.05;
    else if (valuePick < 0.3) m = 1.02 + rng() * 0.04;
    else m = 0.96 + rng() * 0.08;
    for (let k = 0; k < run && i < n; k += 1, i += 1) {
      // §4.1: across-position jitter is ±30 % of one spacing — the difference
      // between a comb and a brush.
      const across = -1 + (i + 0.5) * spacing + (rng() - 0.5) * 0.6 * spacing;
      // app.js C(): `o(0.55, 1, |across|)` — the radial weight is LINEAR, never
      // a smoothstep. It scales touchReach and loadRate, not the radius.
      const edge = clamp(Math.abs(across), 0.55, 1);
      // app.js C(): `l = 0.75 + a()*0.95` — the radius scale is plain per
      // bristle. The edge-thickening `g` law is shape.w (loadRate): the rim
      // bristles are NOT thicker, they DRY FIRST.
      const radiusScale = 0.75 + rng() * 0.95;
      // §4.2: touchReach is how much pressure a bristle needs to print.
      const touchReach = clamp(0.04 + 0.3 * rng() * rng() + 0.42 * edge + f, 0, 0.92);
      // app.js C(): `g = d·(0.88 + a()·0.24)·(1 + 1.4·radial)` — the rim dries first.
      const loadRate = d * (0.88 + rng() * 0.24) * (1 + 1.4 * edge);
      // §4.2: the rim starts with less paint.
      const initialLoad = p * (1 - 0.3 * edge * rng());
      // §3.1: a stable per-bristle noise seed (state.z).
      const seed = rng();
      // §4.2: the run's value multiplier with a fine ±4 % fibre jitter.
      const valueJitter = m * (1 + (rng() * 2 - 1) * 0.04);
      const base = i * 8;
      data[base] = across;
      data[base + 1] = radiusScale;
      data[base + 2] = touchReach;
      data[base + 3] = loadRate;
      data[base + 4] = seed;
      data[base + 5] = valueJitter;
      data[base + 6] = initialLoad;
      data[base + 7] = 0;
    }
  }
  return { count: n, data };
}
