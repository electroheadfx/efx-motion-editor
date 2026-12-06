# Quick Task 261206-gjh: Solid Bristle Q2b (corrective) - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning

<domain>
## Task Boundary

Corrective quick for the rejected Solid Bristle Q2 (261206-dui). The Q2 surface law was
rejected at Studio UAT on 2026-12-06; the artist selected four corrective directions
before implementation. This quick executes those directions:

1. per-pixel surface isolation (a law marker, not a sheet-sticky re-light),
2. Emboss drives the surface amplitude,
3. a generated deterministic mask as the default tip (reference look, never the asset),
4. the mask carries the dotted lanes (no procedural dot law on the deposit).

</domain>

<decisions>
## Implementation Decisions

### Gating — per-pixel law marker
- A new per-pixel marker target records which texels were painted by the Solid Bristle
  response; the display blends the shipped emboss and the study surface per texel. (Artist
  ruling, 2026-12-06: "Per-pixel law marker".)
- D-1 (whole-sheet re-light via a sheet-sticky flag) is REJECTED. A mixed sheet keeps each
  stroke's law: existing Medium/Watercolor strokes never lose their shipped relief bytes or
  their shipped display look.
- The marker is written only by the bristle-solid deposit path; every other brush never
  allocates or touches it, so existing-brush renders stay byte-identical.

### Amplitude — Emboss drives the surface
- The existing Emboss row (0..5 UI, stored 1:1, engine /100) drives the study surface:
  0 = no surface response, the study preset (engine 0.02) = the reference look, 5 = strong.
- The baked study gains are replaced by the row; the shade clamp widens so Emboss is
  monotone at every value (UAT: "Emboss 1 changes nothing" must be fixed).
- The paper term follows the same gain, so lowering Emboss at the sheet level means less
  paper lift, not only less film shade.

### Default tip — generated mask + frozen anchored law
- Solid Bristle ships a NEW generated, deterministic 512x512 mask built from the study's
  clump statistics (never the reference asset): ~7 lanes across, dotted along the stroke,
  dot length ~8 px, ~12% solid coverage, with the measured duty/pitch/jitter.
- The mask is bundled under `wc/default-bristle-solid` and set as the Solid Bristle row's
  default `textureId`. The frozen 261203-h8x `tipStrokeAnchored` sampling is reused as-is;
  no tip-law change.
- Existing bundled tips, their masks, their manifest entries and every other brush's
  default texture stay untouched.

### Lane character — the mask carries the dots
- The dotted/broken deposit comes from the generated mask's dot field, not from a new
  procedural dot law in the gather. The gather's tooth/relief path and the frozen tip
  sampling are the only consumers.
- With no user texture pick the default generated mask supplies the reference lanes; with a
  user pick the picked texture keeps honoring the same (frozen) sampling.

### Claude's Discretion
- Exact marker format (R8 vs bit-packed), marker lifetime/undo semantics, and the display
  blend implementation are engineering choices constrained by: existing-brush byte
  identity, live-committed parity, and the cost bar.
- The generated mask's exact noise recipe and file encoding (must be deterministic and
  reproducible from a committed generator script) are engineering choices constrained by
  the measured clump statistics.

### Resolved engineering defaults (from 261206-gjh-RESEARCH.md, no open questions)
- Marker: single-channel `HALF_FLOAT_R`, `NEAREST` filtering, following the
  `relief`/`lastTouch` sheet-state pattern (reuses readHalf/WholeDoc/history plumbing; R8
  would need a new format, a byte readback and a widened WholeDoc type).
- Negative Emboss (signed erase-emboss bag) yields surface gain 0 — erase never paints an
  inverted surface; consistent with "0 = no surface response".
- Glint and the paper/occlusion lift follow the marker AND the Emboss gain.
- Display: keep the neutral generators untouched; marker-empty sheets keep the shipped
  program byte-identically. The blended program computes the neutral shade verbatim, the
  gained study shade, and mixes by the per-texel marker; every study-only term is
  marker-weighted.
- New display sampler at unit 14, with a boot assert on MAX_TEXTURE_IMAGE_UNITS >= 16.
- Mask: committed deterministic Node generator writes the 262,144-byte asset; manifest
  entry in lexicographic order (the new entry sorts first); dot alpha near-full inside the
  lanes so the frozen roughness smoothstep carve does not erase them.

</decisions>

<specifics>
## Specific Ideas

- The Q2 root-cause readings (in `261206-dui-SUMMARY.md`): the surface program is selected
  per DRAW by the sticky flag and shades bare paper, so re-light is by construction; Emboss
  is inert because `SOLID_FILM_SCALE 10.8 x 50` saturates the [0.55, 1.45] clamp at every
  Emboss >= 1; the procedural tip is 14 straight segments vs the study's ~7 dotted lanes;
  the bundled masks are continuous and `roughness 0.4` makes hard stripes.
- Study statistics measured from the reference tip (statistics only, never the asset):
  474x910, ~7 lanes across, ~16 dots per column, dot length ~8 px, 12.4 % solid coverage,
  mean alpha 32.3.
- UAT acceptance: the spike-012 magenta sweep — broken, dotted bristle lanes with granular
  deposits.

</specifics>

<canonical_refs>
## Canonical References

- `.planning/quick/261206-dui-.../261206-dui-SUMMARY.md` — UAT failure record, root causes,
  the four selected corrective options.
- `.planning/quick/261206-dui-.../261206-dui-PLAN.md` and `-RESEARCH.md` — the Q2
  implementation (surface law, flag plumbing, probes) this quick corrects.
- `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` — milestone quicks spec (Q2).
- `.planning/spikes/012-dry-bristle-hybrid/study-src/renderer.js`, `engine.js` — the study
  surface and deposit laws.
- `Skill("efx-studio-paint")` — paint laws; `Skill("spike-findings-efx-motion-editor")` —
  measured spike laws and harness.

</canonical_refs>
