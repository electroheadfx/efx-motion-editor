# Phase 67: Relief, Grain & Light Response - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-19
**Phase:** 67-Relief, Grain & Light Response (ex-68; renumbered — old phase 67 "Projection Commit Integrity" removed as superseded by quick 261217-s2u)
**Areas discussed:** Relief depth control, Paper-grain mix law, Height → relief encoding, PBR map use (q5), Brush relief legibility (PROJ-14), Light response (PROJ-17)

---

## Area selection

**Question:** Which areas do you want to discuss for Decal Relief & Paper Grain?

| Option | Description | Selected |
|--------|-------------|----------|
| Relief depth control | Where the depth/strength lives and its default (modal per placement / Light tab document-level / fixed law constant) | ✓ |
| Paper-grain mix law | Per-texel mix of decal height with the document paper tooth (`uPaper.g`) | ✓ |
| Height → relief encoding | 0.5-centred `_Height` into the signed R16F relief field; amplitude calibration | ✓ |
| PBR map use (q5) | Height-only boundary vs AO/Normal modulation; accumulation law | ✓ |

---

## Relief depth control

**Question 1:** Where should the relief depth control live?

| Option | Description | Selected |
|--------|-------------|----------|
| Modal · per placement | 'Relief depth' row in the Photo Reference modal beside Blend mode / Overlay opacity; recorded in the photo event at Paint time (AQTL payload bump) | ✓ |
| Light tab · document-level | One document-level render setting in the Light tab applied to every decal placement at bake | |
| Fixed law · no UI | No control; a calibrated strength always applies; depth 0 only the neutral identity | |

**User's choice:** Modal · per placement.
**Notes:** Each placement keeps its own depth; re-renders reproduce it exactly (recorded in the event).

**Question 2:** What should the default Relief depth be when a decal with a Height asset is painted?

| Option | Description | Selected |
|--------|-------------|----------|
| On — default 1.0 | Relief shows as soon as a decal with a Height asset is painted; a plain image source has no relief (row disabled/absent) | ✓ |
| Off — default 0 | Opt-in; default Paint leaves the relief field byte-identical | |
| Subtle — default 0.5 | A softer default so paper grain dominates | |

**User's choice:** On — default 1.0.

**Question 3:** What range should the Relief depth control span?

| Option | Description | Selected |
|--------|-------------|----------|
| 0–100%, default 100% | Slider beside Overlay opacity; 0% exact neutral, 100% the calibrated full-relief law | ✓ |
| Multiplier 0–4, default 1 | Multiplier stepper like the Light intensity row | |
| 0–5 row, default 1 | Like the acrylic Emboss amplitude row | |

**User's choice:** 0–100%, default 100%.

---

## Paper-grain mix law

**Question 1:** How should the decal height mix per texel with the document paper tooth (`uPaper.g`, sampled at document uv)?

| Option | Description | Selected |
|--------|-------------|----------|
| Additive tooth | `relief = depth · (decalSigned + w · (uPaper.g − 0.5))` — decal keeps full height, weighted tooth term rides on top | ✓ |
| Linear mix with weight | `h = mix(decalHeight, paperTooth, w)` — tooth replaces a share of the decal amplitude | |
| Multiplicative modulation | `h = decalSigned · (1 + m · (uPaper.g − 0.5))` — tooth modulates the decal height; flat decal adds no paper relief | |

**User's choice:** Additive tooth (recommended).

**Question 2:** How strong should the paper-tooth term be relative to the decal height (weight w)?

| Option | Description | Selected |
|--------|-------------|----------|
| Balanced — w 0.25 | About a quarter of the decal's signed height range; calibration start, UAT may retune | ✓ |
| Strong grain — w 0.5 | Half the decal's weight | |
| Subtle — w 0.1 | A light tooth whisper | |

**User's choice:** Balanced — w 0.25.

**Question 3:** How should the source's alpha mask and the Overlay opacity gate the relief deposit?

| Option | Description | Selected |
|--------|-------------|----------|
| Same mask as stamp | `deposit = depth · mix · source alpha · overlay opacity`; transparent texels untouched; opacity scales relief | ✓ |
| Alpha mask only | Relief ignores the Overlay opacity | |
| Whole footprint | Tooth fills the whole transformed rectangle incl. transparent texels | |

**User's choice:** Same mask as stamp.

**Question 4 (freeform "Other"):** The user added a new requirement — **PROJ-15** (thickness-gated paper tooth):
"The paper-tooth term must be thickness-gated — same gate law as the brush side (PROJ-15): weight the tooth term by what remains transparent above the paper — full grain where the paint is thin / semi-transparent, fading to zero where it is opaque or built from several stacked strokes. An opaque decal placement must not show the canvas weave on top of its relief; a semi-transparent placement (low Overlay opacity / alpha) lets the tooth through. Share one gate law between brush deposits and decal deposits, exact neutral at full coverage."

**Confirmations (plain text):**
- Gate input = the accumulated composite above the paper at that texel: the decal's own mask (source alpha × Overlay opacity) combined with any paint above it (sheet transmittance / coverage), so stacked strokes and opaque paint fade the tooth to zero too. — User: "Yes".
- The thickness-gated tooth-term law does not exist on the brush side yet: this phase introduces the one shared gate law and wires it into both brush deposits and decal deposits (brush-side retrofit included). — User: "Yes".

---

## Height → relief encoding

**Question 1:** How should the 0.5-centred `_Height` asset map into the signed R16F relief field (the existing emboss only shades texels with c > 0)?

| Option | Description | Selected |
|--------|-------------|----------|
| Positive offset 0..1 | `c = depth · H` (H 0..1, mid 0.5); every masked texel c > 0 — peaks AND valleys shade; slopes identical to signed height; flat height exactly neutral; existing emboss law untouched | ✓ |
| Signed around zero | `c = depth · (H − 0.5)` — valleys drop out of the `c > 0` gate; seam at the zero contour; needs the gate widened | |
| Change the emboss gate | Widen the gate to shade signed `|c|` fields for every paint — changes the existing law for all strokes | |

**User's choice:** Positive offset 0..1.

**Question 2:** What should Relief depth 100% mean in relief thickness units?

| Option | Description | Selected |
|--------|-------------|----------|
| 1:1 — H spans 0..1 | At 100%, c spans [0..1] thickness units (mid ≈ 0.5, top of the sheen gate 0.35) — comparable to thick acrylic paint; calibration start | ✓ |
| Half — H spans 0..0.5 | A lighter film | |
| Double — H spans 0..2 | A heavier, bolder relief | |

**User's choice:** 1:1 — H spans 0..1.

**Question 3:** How should the decal's relief combine with existing paint relief and repeated Paints?

| Option | Description | Selected |
|--------|-------------|----------|
| Additive, like a dab | Deposit adds to the relief field; decal over strokes adds on paint thickness; repeated Paint adds again; paint relief stacks on decal height | ✓ |
| Replace inside mask | Decal height sets the field inside its mask; idempotent repeats | |
| Max of the two | Field keeps the larger of paint thickness and decal height | |

**User's choice:** Additive, like a dab.

**Question 4 (freeform "Other"):** The user added a new requirement — **PROJ-16** (Cmd-held relief erosion):
"Add to scope (brush relief law): the Cmd-held relief-only stroke should ERODE / DIG the relief — subtract height along the stroke, down to a hole (c reaches 0 and the paper shows) — instead of the current relief smoothing (261128-pfd 5-tap diffusion). It stays a relief-only stroke (never paints pigment), replays deterministically as erosion, and keeps its recorded stroke flag (repurpose the current smoothRelief bit)."

**Follow-up answers (plain text):**
- Strength law — reversed dab: the dig follows the brush's own Emboss amount and pen pressure (the same dab that deposits, negative); harder press / higher Emboss digs deeper; repeated passes dig down to the hole, clamped at c = 0.
- Footprint mask — the brush tip's own footprint, the same footprint law as the deposit: reuse `reliefFS` with a negative `uAmount` so the stamp/relief uniform-set lockstep is kept.
- Paper tooth — gated by the paper tooth like deposits (same `reliefFS` tooth gate), not tooth-free: one law, erosion = negative deposit.

---

## PBR map use (q5)

**Question 1:** Which converted maps should Phase 67 consume?

| Option | Description | Selected |
|--------|-------------|----------|
| Height only — confirm boundary | Relief reads only the `_Height` asset RGB + A opacity mask; Specular/Gloss/Normal/AO carried-not-lit (spec §6) | ✓ |
| Height + AO modulation | AO also modulates the relief deposit — beyond spec §6 | |
| Normal feeds the emboss | Tangent-space Normal drives emboss normals instead of central differences | |

**User's choice:** Height only — confirm boundary.

**Question 2:** Which height map feeds the relief — the D-07 combined `_Height` asset, or a single source?

| Option | Description | Selected |
|--------|-------------|----------|
| Combined `_Height` asset | RGB = 0.5-centred combined height (Bump + Displacement 0.5/0.5, recentred, single fallback), A = opacity mask; already shipped — no re-conversion | ✓ |
| Bump only | Micro height only — re-conversion needed | |
| Displacement only | Macro shape only — re-conversion needed | |

**User's choice:** Combined `_Height` asset.

---

## Brush relief legibility (PROJ-14) — added in "explore more"

The user added the area before context write-up:
"Brush relief legibility (propose PROJ-14): relief reads on dark pigments and thick strokes at high Emboss amplitude — crests lift above the unshaded pigment (light/sheen) instead of saturating at the multiplicative clamp, and shadows never crush to black; the relief normal is smoothed (no 1-texel speckle or hard/pixelized emboss at high amplitude); live, committed and re-render agree."

**Question 1:** How should crests lift above the unshaded pigment instead of saturating at the multiplicative clamp?

| Option | Description | Selected |
|--------|-------------|----------|
| Additive crest glint | Specular sheen becomes a true additive white highlight over the shaded colour (the Solid Bristle study glint route); diffuse stays pigment-space | ✓ |
| Additive whole lit term | Both diffuse lift and sheen add as light above the pigment | |
| Raise multiplicative cap | Keep multiplicative shade, raise the 1.5 clamp — still capped by the paper | |

**User's choice:** Additive crest glint.

**Question 2:** How should shadows be floored so they never crush to black?

| Option | Description | Selected |
|--------|-------------|----------|
| Shade floor | Clamp the shade at a calibration floor (0.35 start, UAT retunes) — pigment colour survives in shadow | ✓ |
| Transmittance-space floor | Bound at `mix(tMin, tSrgb, k)` — keeps a fixed share of the pigment hue | |
| Soft-knee shadow curve | Smooth saturating curve instead of a hard clamp | |

**User's choice:** Shade floor.

**Question 3:** How should the relief normal be smoothed?

| Option | Description | Selected |
|--------|-------------|----------|
| Wider difference stride | Central difference from taps 2–3 document texels apart; flat field still n = (0,0,1) exactly | ✓ |
| Averaged 5-tap normal | Average several 1-texel central differences over a small cross | |
| Pre-blurred height taps | Small Gaussian-weighted height stencil for the normal | |

**User's choice:** Wider difference stride.

---

## Light response (PROJ-17) — added in "explore more"

The user added the area before context write-up:
"Light response (next free id, PROJ-17): the Light panel drives a raking-light response — grazing elevation produces the strong crest highlight and shadow of the artist reference studies; all existing neutral identities stay exact (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0)."

**Question 1:** What shape should the raking-light response take?

| Option | Description | Selected |
|--------|-------------|----------|
| Physical Lambert contrast | Diffuse stays `dot(n, L) − L.z` against the flat normal; elevation acts through L — grazing → strong lit/shadow contrast, high elevation → neutral; no extra gain knob | ✓ |
| Grazing contrast boost | Linear Lambert × an elevation-dependent gain curve exaggerating grazing | |
| Add a raking shadow term | Extra directional shadow term for slopes facing away at grazing | |

**User's choice:** Physical Lambert contrast.

**Question 2:** Should the default light (DEFAULT_LIGHT 125°/75°/2) change, or stay?

| Option | Description | Selected |
|--------|-------------|----------|
| Keep DEFAULT_LIGHT 125/75/2 | Defaults unchanged; the artist lowers elevation in the Light panel for the raking look | ✓ |
| Lower default elevation | Change the default elevation toward a raking angle | |
| Boost default intensity | Raise default intensity | |

**User's choice:** Keep DEFAULT_LIGHT 125/75/2.

**Also noted by the user (roadmap amendments):** "the Phase 67 roadmap text was never amended — its title, goal, requirements (PROJ-13..17), success criteria and guardrails (the 'existing Light/emboss law untouched' guardrail is superseded by PROJ-14/15/16/17) must be updated when CONTEXT.md is written, together with the PROJ-15 and PROJ-16 amendments."
- Title chosen: **"Relief, Grain & Light Response"**.

---

## Claude's Discretion

- Exact widget/labels/styling and disabled-state copy for the Relief depth row; depth draft carrier before Paint.
- AQTL payload/codec bump for the event depth field.
- Where the decal relief deposit lands in the bake pipeline (adapter seam vs engine method).
- Exact normal stride (2–3 texels), shade floor value within the 0.35 start, emboss gain re-calibration.
- Falloff shape of the shared thickness-gated tooth gate and which engine quantity it reads.
- Exact erosion calibration against Emboss amount/pressure; schema/codec handling of the repurposed flag.

## Deferred Ideas

- None — the discussion stayed within scope; PROJ-14/15/16/17 were folded into the phase by the user during discuss.
- Reviewed todo not folded: `261024-frame-fade-compositing.md` (keyword-only match, unrelated).
