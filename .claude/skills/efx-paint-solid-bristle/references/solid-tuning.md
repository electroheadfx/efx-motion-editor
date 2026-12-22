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
alpha low / high, Paper depth (the thickness-gated paper tooth); the Render tab exposes Pressure
size first, then the three sampler rows (linear over SOLID_TUNING_BANDS; live
on every surface response, the first row scaling the Solid Bristle footprint
only — Pen 1B keeps its pre-share path). Both panels' rows are
document-driven props (change + commit), never signal writers. The watercolor
panel stays watercolor-only.

Quick 261220-gs6 removed the `bodyGrain` floor (clean break): the solid-surf
tooth term is `toothVisibility(thickness)` — the same thickness-gated display
law as the emboss taps — and a legacy `solidTuning` bag still carrying
`bodyGrain` is rejected fail-closed as unknown members (re-create or use a
fresh document).

Relief grain leveling is NOT a `SolidTuning` field (quick 261222-fhh): the
Medium burial thickness is the frozen per-response `MEDIUM_BURIAL_THICKNESS`
table (`burialThickFor(brush.id)` — `uMarkerBurial` / `uSolidBurialThick`,
legacy 0.008), and the equalization constants `LEVEL_BASE` 0.85 /
`REPLACE_KEEP_BASE` 0.92 with `levelRadiusPx = clamp(rStart · 0.45, 4, 20)`
are fixed (`toothGate.ts`). The bag keeps its 13 values; `Paper depth`
(`uSolidPaperDepth`) stays the display paper-depth row and `13-key` is
unchanged.
