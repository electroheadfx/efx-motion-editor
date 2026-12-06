# Quick Task 261206-bz1: v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer) - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning

<domain>
## Task Boundary

v2.2.0 in-milestone — Solid Bristle Q1 (tip tracer), per
`SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q1. One selectable
Solid Bristle response painting through the shipped per-bristle gather and the
shipped tip pipeline. No new pass, no new target, no clump law. The 261203-h8x
tip law is frozen — reuse `tipStrokeAnchored`, never re-derive; existing brushes
stay byte-identical; no reference tip asset; no new pass/target; no dev server;
no push. Gates: identity digests, per-stroke determinism, BEAD-GONE /
CONTINUITY / ACROSS non-collapse, Studio UAT.

</domain>

<decisions>
## Implementation Decisions

### Landing bag values (LOCKED)
- Seed `bristle-solid`'s `defaults` bag from the study's stored
  reference-session panel values — the set labelled `MAGENTA_BRISTLES` in
  `brush-demo/src/app.jsx` (README §98): size 120, opacity 1, load 0.43,
  dryness 0.26, flowJit 0.86 (plus the study-only fields that have no Studio
  control), mapped onto the existing controls (size, load, pickup, dry, emboss,
  grain, feather, fiber, edgeBlur).
- **No colour is ported.** The study's `'#e020d0'` is test ink only; the
  landing bag has no colour field and the response paints with the artist's
  selected pigment.
- `DRY_BRISTLES` is a demo chip only — not the landing source.

### Tip-law probe target (LOCKED)
- Do BOTH: extend `tipLaw.mjs` with `--brush` / `--texture` arguments whose
  defaults reproduce the existing behavior cell byte-identically (BAR-IDENTITY
  still passes).
- Run BEAD-GONE / CONTINUITY / ACROSS on `bristle-solid` + `probe/tip-ab`
  (same deterministic instrument as 261203-h8x), AND probe the production
  textured binding with a bundled `wc/default-*` mask.

### Library row placement (LOCKED)
- Append `bristle-solid` **before Pen 1B** — Pen stays last (the m70 pattern).
- No existing id renamed or reordered; `bristle-round` stays the acrylic
  group's first preset (the family's landing brush never moves).

### Claude's Discretion
- Exact mapping of the study's non-matching fields (bristles, drag, viscosity,
  length) onto the Studio controls, guided by the study's meaning of each field.
- Procedural `bristleTip` stays the default tip (`textureId: null`); textured
  tips opt into the anchored law automatically through `BRISTLE_RESPONSE_IDS`
  + `isTexturedBristleResponse`.
- Which bundled `wc/default-*` mask to use for the production-binding probe.

</decisions>

<specifics>
## Specific Ideas

- The study look reference is the spike clone build
  `.planning/spikes/012-dry-bristle-hybrid/brush-demo/dist/index.html` — the
  look target only, never an implementation source.
- The study's "Bristles 34" has no direct Studio control (the gather's bristle
  count is per-response engine law); do not invent a control.
- The dry-media re-threshold is `roughness > 0` — already 0.4 in
  `ACRYLIC_RESPONSE_PHYSICS`; the new row spreads that physics record.

</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q1 — the scope and
  gates.
- `.planning/quick/261203-h8x-continuous-tip-motif-for-textured-acryli/261203-h8x-SUMMARY.md`
  — the frozen tip law, probe bars and identity gate values.
- `.planning/spikes/012-dry-bristle-hybrid/README.md` and
  `brush-demo/src/app.jsx` — the MAGENTA_BRISTLES panel values and study caveats.
- `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` — the bar matrix to
  extend additively.
- `packages/efx-watercolor/probe/medium-engine/baselines/` — identity baselines
  (neutral-identity, watercolor-50, tip-law-off-*).

</canonical_refs>
