# Solid Bristle — response identity, the shared engine rule, study tips

`bristle-solid` is the Medium group's eighth response: `BRUSH_PRESETS` group
`acrylic`, right before `bristle-solid-paint` (with `pen` last) — id in
`BRISTLE_RESPONSE_IDS`, sharing `ACRYLIC_RESPONSE_PHYSICS`. Landing bag: size
120 px, grain 35, load 43, pickup 100, dry 0, feather noise 5 / falloff 100,
fiber warp 50 (line/cells/value 0), emboss 1, edgeBlur 0, `textureId` =
`wc/default-brush-011`.
Solid paint (`bristle-solid-paint`, the ninth response) is the same physics +
landing bag duplicated with the `Knife-paint-001` tip
(`wc/default-knife-paint-001`); the Solid family id set `SOLID_RESPONSE_IDS`
(bristles.ts, 2 ids) gates the pressure-free film only — `solidFilm` /
`solidDig` (quick 261214, artist UAT 2026-12-14) — and is NOT the Pressure
size gate (quick 261221-kwj: `solidPressureRadius` gates on
`SURFACE_BRISTLE_RESPONSE_IDS`, the eight Medium surface responses). The
preset stays PRESSURE-INVARIANT like the study (`pressureSize` 0; the ink
concentration and film are pressure-free).

**THE SHARED ENGINE RULE (quicks 261209-fze + 261209-hck, artist UAT
2026-12-09).** All EIGHT surface bristle responses — `BRISTLE_RESPONSE_IDS`
minus `pen`: bristle-round, bristle-acrylic, bristle-impasto-soft,
bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid,
bristle-solid-paint — paint
through the ONE engine described in this section: the surface gather
permutation, the stroke-anchored tip sampler (the study arm only for the study
crops; the shared non-study arc branch for every other bound tip), the
per-texel RG16F surface marker (R law weight / G gain-weighted numerator), the
per-stroke Emboss surface display (the Emboss row is the stroke's own
amplitude, read back from the marker and applied once per texel) and the three
live rows (Tip blur / Sampling / Motion blur). Routing is the closed predicate
`isSurfaceBristleResponse` (brushes.ts), reading `SURFACE_BRISTLE_RESPONSE_IDS`
(bristles.ts — `BRISTLE_RESPONSE_IDS` adds `'pen'` on top of the 8-id set);
the Engine consults it at exactly EIGHT sites (motionLayerActive,
mergeStrokeLayer pass 4, gatherProgram surface selection, bristleInk stamp,
drawDisplay solidPick, drawDisplay uSolidLive + uSolidLiveGain, the trace
look-ahead hold gate, the tip-offset dab schedule `tipOffsetDabAllowed`) and
keeps the family predicate `isBristleResponse` at three sites (edge-layer gate
+ the two carrier gates) — both counts are pinned in tests. NEVER fork the
gather law per brush; per-brush identity comes from BRUSH_PRESETS (physics,
tip, feather/fiber row values, its own Emboss row as the default per-stroke
surface amplitude — written into the RG16F marker's G lane at paint time, so a
committed stroke keeps the amplitude it was painted with). `solidFilm`
(`SOLID_RESPONSE_IDS.has(b.id)` — Solid Bristle + Solid paint; the Solid film
family gate — Pressure size gates on `SURFACE_BRISTLE_RESPONSE_IDS`) keeps the
Solid family identity law (pressure-free film; the solid film deposits at the
fixed `SOLID_EMBOSS_REFERENCE`, the per-stroke Emboss gain rides the surface
marker's G lane), and the study
arm (`uTipStudyRibbon`) stays `isStudyTipTexture`-keyed so only the three
study crops sample the study branch.

**Paper-free gather + calibrated film reference (quick 261221-vac).** The
surface gather is paper-free: `SOLID_HEIGHT = '  float height = 0.5;'` —
`uPaper`, `uSolidToothLo` and `uSolidToothHi` are dropped from
`SOLID_GATHER_UNIFORMS` and `bindGather`, so the relief field measures the
paint's own thickness. The paper tooth is display-only, gated by the normalized
film law `toothVisibility(thickness, filmRef)` (`TOOTH_BURIAL_FRACTION` 0.5,
`MEDIUM_FILM_REFERENCE` via `filmReferenceFor`, GLSL `uToothFilmRef`;
`TOOTH_BURIAL_THICKNESS` 0.008 raw fallback). Documented limit:
`bristle-solid` and `bristle-solid-paint` are pressure-invariant by shipped
law — their `MEDIUM_FILM_REFERENCE` entries are calibrated, not used for the
light/accumulation probe rows.

**Pen 1B exception (artist decision 2026-12-09).** `pen` stays a full bristle
response (carrier, physics, relief, edge layer) but is EXCLUDED from the
surface routing: its fine-edge identity does not need the surface features,
and the shared routing measured +40 % bake on it (159 → 222 ms; 164 ms after
the exclusion, byte-identical to its shipped pre-share look). Do not re-add
`pen` to the surface set without an artist decision.

**Bundled study tips.** `wc/default-bristle-solid` (the artist's bristle-01
crop), `-02` and `-03` are 512² R8 masks derived deterministically
from the artist's square crops of the spike-012 demo tip (the committed
derivation reproduces them byte-identically). Provenance: artist-authorized
crops; the redistribution licence is a release gate. Every bundled/imported
mask is a full 512² square — the study sampler reads the whole U/V square: no
used-U fraction, no stamp-aspect constant.
