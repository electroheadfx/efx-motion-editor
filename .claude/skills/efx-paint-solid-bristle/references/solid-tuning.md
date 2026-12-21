# Live tuning (SolidTuning)

**Live tuning (quick 261207-hnq; document-persisted since quick 261213-tpo
L6).** `SolidTuning` (13 values) is the paint-layer DOCUMENT's optional
`solidTuning` member: absent ≡ the package `DEFAULT_SOLID_TUNING` (the shipped
calibration renders identically with no member), a present bag is an
exact-member fail-closed record validated to `SOLID_TUNING_BANDS`, and the
canonical revision carries a `solidTuning:` term whenever the member exists —
so a tuning edit rotates the revision and every cache key riding it (the
coordinator's `tuningCacheTerm`). The ONE writer `setDocumentSolidTuning`
clamps each field to its band, falls a non-finite value back to the default,
and returns `null` for a revision-identical write. A tuning drag parks its
FIRST descriptor and the release boundary coalesces the span through
`coalesceTuningGesture` (canonical `solidTuningSignature`) into ONE ledger
entry + ONE relight — the light gesture's exact law (64-18).
`aquarelleSolidTuning` is only the ENGINE's session projection: hydrated from
the document at Studio mount and after undo/redo (the sync diff requests the
single-flight relight), mirrored on every per-move write.
`AquarelleCanvasLayer` feeds the bag to `Engine.setSolidTuning` and the
working height to `Engine.setWorkingHeight` every tick; the setter
compare-gates the repaint. The floating Settings sheet's Medium panel exposes
Film scale / Relief height / Shade lift / Cavity / Gloss, Along stretch / Tip
alpha low / high, Paper depth (the relative paper-tooth modulation weight, law 3 — default 0.4; the tooth is the normalized film gate `toothVisibility(thickness, filmRef)`); the Render tab exposes Pressure
size first, then the three sampler rows (linear over SOLID_TUNING_BANDS; live
on every surface response, the first row scaling the Solid Bristle footprint
only — Pen 1B keeps its pre-share path). Both panels' rows are
document-driven props (change + commit), never signal writers. The watercolor
panel stays watercolor-only.

Quick 261220-gs6 removed the `bodyGrain` floor (clean break): the solid-surf
tooth term is `toothVisibility(thickness)` — the same thickness-gated display
law as the emboss taps — and a legacy `solidTuning` bag still carrying
`bodyGrain` is rejected fail-closed as unknown members (re-create or use a
fresh document). Since quick 261221-vac the gate is the normalized film law
`toothVisibility(thickness, filmRef)` (filmRef = the response's
`MEDIUM_FILM_REFERENCE` entry, `TOOTH_BURIAL_FRACTION` 0.5; raw 0.008 fallback),
and the surface emboss is relative (law 3) so the paper tooth can never
out-shout the paint relief.
