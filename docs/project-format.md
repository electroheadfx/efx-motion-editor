# Project Format — `.mce`

[← Back to README](../README.md)

A portable package: the `project.mce` manifest, one `layers/<layerId>.json` sub-file per changed paint layer, and `frames/<layerId>/<keyId>.webp` frame media — references only, never inline payloads or machine-local paths.

- Saves are digest-verified, changed-files-only, and published atomically; audio stays a disk reference, never copied into the package.
- v1.0.0 is a clean break: pre-v1.0 Physics Paint data is refused with an explicit rejection dialog, never migrated.
- Paint-layer extras added since: the document light, the Solid Tuning bag and the per-stroke Medium parameters (see [Medium Engine](medium-engine.md)) persist as optional additive fields.
- Brush tips live outside the package: the machine-level tip library at `~/.config/efx-motion/brushes/` holds the content-addressed mask WebPs; strokes record only the tip id and per-stroke rotation (see [Brush Tips](brush-tips.md)).
