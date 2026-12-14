# Quick Task 261206-dui: v2.2.0 in-milestone — Solid Bristle Q2 (relief map adaptation) - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning

<domain>
## Task Boundary

Execute `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q2: the Solid
Bristle response renders the spike-012 study's relief system — film height
coupled to the paper tooth plus the rich surface pass — gated to the response,
with existing brushes keeping the shipped relief bytes and the raw relief
digest. The 261203-h8x tip sampling is frozen; no tip changes.

Gates: raw relief identity for existing brushes; new-response relief present;
live↔committed parity; per-stroke determinism; packaged cost at 1080²/2K with
the 8-way occlusion measured and within the engine budget; Studio UAT.
</domain>

<decisions>
## Implementation Decisions

### Surface-law gate (sticky sheet flag)
- The first Solid Bristle stroke marks the sheet; from then on the whole sheet
  renders the study surface law. Existing brushes never set the flag, so their
  renders and relief bytes stay byte-identical by construction.
- The flag is sheet-sticky like `bristleContent`: it must ride the sheet
  snapshot (`captureSheet`/`restoreSheet`, `SheetSnapshot`) so a key revisit or
  an adopted bake sheet keeps the law, and `clear()`/`resetSheet()` drop it.
- Consequence accepted: a sheet mixing Solid Bristle with other brushes is
  re-lit whole by the new surface.
- A new per-pixel law mask target is OUT (the spec allows one only if the
  measurement proves the need).

### Film path (keep the shipped R16F thickness, normalize in the display)
- No deposit change: the engine's additive R16F relief thickness and its
  per-dab writers (`reliefFS`, `bristleReliefFS`) are untouched, so existing
  relief bytes and the raw relief digest are identical by construction.
- The study's bounded film is a DISPLAY mapping of the existing tooth-gated
  thickness (the gather's coverage already gates the deposit by the tooth),
  calibrated so the surface pass reads the study's film range.
- R16F vs R32F is decided by measurement: half-float precision on the ±1/±2 px
  surface gradients; keep R16F unless the gate proves banding. A precision
  failure would need a response-only second target — report before adding one.

### Tooth source (paper height channel, one tooth for both)
- `paper.g` — the document-space, full-resolution RGBA8 paper height the stamps
  already read — is THE tooth for the Solid Bristle response, driving both the
  deposit gate (response-gated gather threshold calibrated to this field) and
  the lit relief burial (`tooth × depth × exp(−film × 400)`).
- The procedural `grainHeight` (streak-rotated) is not the display's tooth.
- The existing paper path stays untouched for existing brushes (paper presets,
  `uTexture` strength, non-bristle stamps byte-identical).

### Light & constants (document light + study preset)
- The sheet's existing `LightSettings` (DEFAULT_LIGHT 130°/38°/1) drive the new
  surface, consistent with the shipped emboss law; no second light.
- The study's law constants are baked in: wide diffuse normal mix 0.8,
  central differences at ±1 and ±2 px, 8-direction groove occlusion at radii
  3/7, hue-tinted shadow, flat-paper-subtracted Blinn gloss, shadeLift 0.7,
  shade floor/ceiling 0.55/1.45, cavity 0.07, gloss 0.06, shine 33,
  bodyGrain 0.35, paperDepth calibrated to the engine's paper channel.
- No new UI sliders; the law is a response-gated display law.

### Cost gate (sub-frame bar, measured)
- Record `bakeMs` / `renderMs` deltas plus the 8-way occlusion reading at
  1080² and 2K. PASS if the added display cost keeps a full-document display
  draw within one 60 fps frame: <= 8.3 ms added at 1080², <= 16.7 ms at 2K.
- Over budget: STOP and report the measured cost before optimising.
- `compare.mjs` cost semantics stay unchanged (durations printed, never
  compared by the comparator); the bar is an explicit measured verdict in the
  SUMMARY, computed from the recorded numbers.

### Claude's Discretion
- Shader organisation (uniform-gated block inside `displaySource` vs a
  generated variant), uniform names, and the exact normalisation constant
  mapping R16F thickness → the study's film, provided existing brushes render
  byte-identically (a uniform gate that evaluates to no-op) and both display
  variants (`displayFS`, `displayLayerFS`) share ONE source.
- Probe scene names, gate names and report fields (additive only), the
  cost-measurement method at 1080²/2K within the probe harness, and the exact
  test split between unit pins and probe gates.
</decisions>

<specifics>
## Specific Ideas

- The study's canonical reference: spike-012 clone build
  `.planning/spikes/012-dry-bristle-hybrid/brush-demo/dist/index.html` (sources
  `study-src/renderer.js`, `engine.js`, `app.jsx`), surface law at
  `renderer.js:47-145`, deposit/tooth/burial at `engine.js:688-806`.
- Study equations to port: `paperAt = tooth · paperDepth · 6 · max(exp(−h·400),
  bodyGrain)`; `surf = h · relief · 100 + paperAt`; normals from ±1/±2 px
  central differences with the wide mix; groove occlusion 8 directions × radii
  3/7 weighted toward the light; `shade = 1 + shadeLift·(diff − L.z)`,
  `shade *= 1 − clamp(cavity·2·occ, 0, 0.5)`, clamp [floor, max]; hue-tinted
  self-shadow; Blinn spec with the flat-paper subtraction; paper colour
  `uPaper·(0.976 + 0.035·th)`, paper shade `1 + 0.10·(shade−1) − 0.25·occ`.
- Engine anchors: `Engine.ts` relief target R16F (1030), `bristleReliefPass`
  (3823), `drawDisplay` uniforms (5145-5234), `RELIEF_GAIN` 1.5, `RELIEF_BUMP`
  1.0, `bristleContent` sheet-sticky flag and `SheetSnapshot` (1667);
  `shaders.ts` `displaySource` emboss block (2988-3028), `PAPER_COLOUR`, paper
  RGBA8 (r lit, g height, b mottle, a fleck).
- Probe instruments: `probe/medium-engine` `run.mjs --gate <name>
  --scenario <s> --brush bristle-solid --emboss N --size 1080|2048`; the probe
  reads the relief target directly (`probe.ts:7341 reliefBandStats`, doc-field
  relief bytes `probe.ts:5265`); `compare.mjs` baseline equality; `bakeMs` /
  `renderMs` are printed, never compared (cost is recorded, not gated).
</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md` §Q2 (+ frozen seams
  and open rulings).
- Spike 012: `.planning/spikes/012-dry-bristle-hybrid/README.md` (Axis 1/2,
  port plan), `study-src/renderer.js` (surface pass), `study-src/engine.js`
  (deposit film/tooth/burial), `study-src/app.jsx` (presets/defaults).
- Shipped laws: `.claude/skills/efx-studio-paint/SKILL.md` (emboss law,
  parity rules), `Skill("spike-findings-efx-motion-editor")`
  (`references/bristle-deposit.md`, `references/measurement-harness.md`).
- Q1 record: `.planning/quick/261206-bz1-.../261206-bz1-SUMMARY.md` and
  `261203-h8x` (frozen tip law).
</canonical_refs>
