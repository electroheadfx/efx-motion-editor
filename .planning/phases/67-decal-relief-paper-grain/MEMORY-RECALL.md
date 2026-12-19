# Memory Recall (MemPalace)

_Wing: efx_motion_editor · Mode: augment · Transport: mcp_
_Vector search disabled this run (HNSW index stale) — recall was BM25-only; 46,477 drawers searchable._

## Prior decisions

- **Decal relief depth control (Phase 67)** — decided 2026-12-19: per-placement Relief depth row in the Photo Reference modal (0–100%, default 100%, 0% neutral), recorded in the photo event — KG fact `decal_relief_depth_control_(phase_67)` → `decided`, valid_from 2026-12-19.
- **Additive tooth relief (Phase 67)** — `relief = depth·(H + 0.25·(uPaper.g − 0.5))` at document uv, stamp mask, `c = depth·H` 1:1, additive — KG entity `additive_tooth_relief_=…`, valid_from 2026-12-19.
- **PROJ-16 Cmd-held relief erosion** — Cmd-held relief stroke = negative `reliefFS` deposit (Emboss × pressure, tip, tooth gate), clamp c = 0, `smoothRelief` bit — KG fact `PROJ-16 Cmd-held relief erosion` → `decided`, valid_from 2026-12-19.
- **The relief field** — `LayerId 'relief'` R16F target + `reliefFS` footprint program; per-dab deposit law `reliefAmount = P.emboss × ink amount`, additive ONE/ONE; Lift erosion under ZERO / ONE_MINUS_SRC_COLOR; WholeDoc carry, resize copy, positional undo pairing — `64-03-SUMMARY.md` (drawer_efx_motion_editor_milestones_8a56d68bc54bf64f8d3cf52b).
- **Emboss law + neutral gates** — `litDelta = uLightIntensity · (dot(n,L) − L.z) · uReliefBump · EMBOSS_GAIN`; `shade = clamp(1 + litDelta·(1 − uFlat), 0, EMBOSS_SHADE_MAX)`; gate ONLY the lit delta with `(1 − uFlat)` (a region pick must stay exactly 1.0); the `− L.z` subtraction is what makes a zero gradient exactly neutral. Byte-identity laws: emboss 0 and light intensity 0 leave the pre-milestone render untouched — `64-04-PLAN.md` (drawer_efx_motion_editor_planning_f6b323fafcb2181a21286e43), `64-04-PLAN.md` objective (drawer_efx_motion_editor_planning_cdbeacc0678ab2ebf1691054).

## Patterns

- **Additive crest glint route** — the surface (Solid Bristle) study path already composites an additive white glint on top of the shaded colour; PROJ-14's D-16 mirrors that route for the neutral path — `67-CONTEXT.md` code_context.
- **Coverage channel (64-14)** — `cover` is a fifth HALF_FLOAT_R pool-0 format; coverage does not decay through settle and near-white paint keeps its opacity when the water dries; undo/redo restore it — the natural input for the thickness-gated paper-tooth law — `64-14-PLAN.md` (drawer_efx_motion_editor_planning_a8576067c86ce3c23f35574c).
- **Paper-tooth constants** — `BRISTLE_GRAIN = 1.2`; the `grainHeight` trio; `uPaper` (r lit relief, g height 0..1 mid ~0.5, b mottle, a fleck) at document uv — `64-22-PLAN.md` / `64-23-PLAN.md` (drawer_efx_motion_editor_planning_4fa19a6e27a1c60c09faa3f8 / …b7471e1f6cef76aeb67afa29).
- **Exact neutral identities** — `shade == 1` must emit byte-identical legacy lines; the flat-field zero relies on `dot(n,L) − L.z` and `pow(H.z, g)` NOT being precomputed; the emboss fold happens before the ONE `shade` clamp; alpha is never scaled by light — `64-04-PLAN.md`.
- **Light state** — `DEFAULT_LIGHT { azimuth 125, elevation 75, intensity 2 }`, `Engine.drawDisplay` builds `uSpecHalf = normalize(L + (0,0,1))` once per draw; the Light panel (`RightPanelLightTab`) ranges unchanged — `64-CONTEXT.md` decisions D-06..D-09.

## Surprises / gotchas

- **Vector search is stale** — 769 of 46,477 drawers (2%) missing from the HNSW index; recall fell back to BM25 only. Unrelated to planning; note in case a weak recall seems missing detail (`mempalace repair` is the fix).
- **The Lift erosion precedent already uses ZERO / ONE_MINUS_SRC_COLOR subtractive blending** on the relief target — the PROJ-16 dig is a sibling of an existing pattern, not a new mechanism — `64-03-SUMMARY.md`.
- **Region picks (`uFlat` 1) multiply the whole shade** would black out every pick — the `(1 − uFlat)` gate must stay on the lit delta only — `64-04-PLAN.md`.
