# Quick Task 270101-kz9: Medium relief crest light — Context

**Gathered:** 2027-01-01
**Status:** Ready for planning

<domain>
## Task Boundary

Implement `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` exactly.

Medium relief crest light — make the Medium surface relief read on dark and same-colour paint. ONE additive crest light in `packages/efx-watercolor/src/playground/shaders.ts` `displaySource` surface arm (`embossBlock`): `float crestLift = 0.0;` beside `crestGlint`; inside the `uFlat < 0.5 && solidW > 0.0` study block after `studyShadeC` compute `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * RELIEF_CREST_GAIN`; add it to the transmittance on the surface permutations only (`if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));`). Constant `RELIEF_CREST_GAIN = 2.0` in `bristles.ts` beside the `SOLID_*` calibration constants, interpolated with `glslFloat`. New probe scenario `relief-crest` + committed baseline. No new sampler/uniform, no deposit/gather/relief-field/leveling change, no codec/AQTL/record change, no UI row. Update the emboss-light + solid-bristle skill docs.

</domain>

<decisions>
## Implementation Decisions

### Gain calibration
- Probe-tune `RELIEF_CREST_GAIN`: step the constant up (e.g. 2.0 → 2.5 → 3.0 → 4.0) until `darkCrestContrast` reads ≥ +0.15 sRGB on the dark stroke while `lightControl` stays unclipped; commit the tuned value + the re-baselined `relief-crest.json`.

### Mode-4 neutral gate
- Add a `crestLift == 0.0` term to the mode-4 neutral shortcut on the surface arm ONLY (the surface-only form of the neutral gate): `shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0`. Neutral (non-surface) displayFS / displayLayerFS bytes stay identical. The crest lift always flows through `lit` in mode 4 (live = committed).

### Probe sheet size
- `relief-crest` scenario defaults to sheet size 512 (like `watercolor-gradient`).

### Dark pigment
- `darkCrestContrast` dark stroke pigment is `#2a1a12`.

### Claude's Discretion
- Exact probe stroke geometry / script details beyond the rows the spec names; the `lightControl` light-pigment colour; exact wording of the new comments and skill-doc paragraphs.

</decisions>

<specifics>
## Specific Ideas

- Follow `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` literally: anchors, law, evidence rows, gates and non-goals are all fixed there.
- Probe row list: `darkCrestContrast`, `lightControl`, `flatNeutral`, `embossZero`, `replayDigest`, `liveVsCommitted`.
- Gates: package vitest (emboss, decalNormal budget, relief, shaders, toothGate), app tsc --noEmit, app vitest run, `compare.mjs relief-crest` PASS, `compare.mjs neutral-identity` PASS.
- Live UAT rows 1-11 from the spec.

</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` — the task spec (anchors verified against `2c5ccfebf`).
- `packages/efx-watercolor/src/playground/shaders.ts` — `displaySource` `embossBlock` surface arm, `hueTint`, `glint`, `fondComp`, `lit += vec3(crestGlint)`.
- `packages/efx-watercolor/src/playground/bristles.ts` — `SOLID_*` calibration constants.
- `packages/efx-watercolor/probe/medium-engine/` — `probe.ts`, `run.mjs`, `harness.test.ts`, `compare.mjs`, `baselines/`.
- Skills: `efx-paint-emboss-light` SKILL.md, `efx-paint-solid-bristle` references/surface-law.md.

</canonical_refs>
