---
phase: 65-reference-source-import-megascans-decal-conversion
epic: efx-motion-editor-8iq
open: 27
closed: 8
blocking_open: 27
diverged: 27
generated_from: "bd list --parent efx-motion-editor-8iq --all --json -n 0"
generated_at: 2026-12-16T12:08:13Z
---

# BEADS.md: 65-reference-source-import-megascans-decal-conversion

| Issue | Title | Status | Task Status | Plan Task | Blocked By |
|-------|-------|--------|-------------|-----------|------------|
| efx-motion-editor-8iq.35 | 65-17.1 Fail closed when a decal output destination collides with a pack source (CR-10) | open | done | 65-17 | efx-motion-editor-8iq.34 |
| efx-motion-editor-8iq.34 | 65-16.2 Supersede D-03 strict opacity wording in 65-CONTEXT.md | open | done | 65-16 | efx-motion-editor-8iq.33 |
| efx-motion-editor-8iq.33 | 65-16.1 Make decal opacity optional end-to-end with a constant 255 opaque fallback | open | done | 65-16 | efx-motion-editor-8iq.32 |
| efx-motion-editor-8iq.32 | 65-15.3 Picker registration-abort guard with batch cleanup; Studio batch-id ports and finally finish | open | done | 65-15 | efx-motion-editor-8iq.31 |
| efx-motion-editor-8iq.31 | 65-15.2 Batch-id seams, guarded emitTo dispatch, timeout cancel and normalized folder lookup in the TS bridge and wire types | open | done | 65-15 | efx-motion-editor-8iq.30 |
| efx-motion-editor-8iq.30 | 65-15.1 Batch-scoped cancel registry, normalized pack-folder identity and encode progress milestones in Rust | open | done | 65-15 | efx-motion-editor-8iq.29, efx-motion-editor-8iq.28, efx-motion-editor-8iq.24, efx-motion-editor-8iq.26 |
| efx-motion-editor-8iq.29 | 65-14.1 Picker awaits batch registration before converting; Studio wires the registration port | open | done | 65-14 | efx-motion-editor-8iq.26 |
| efx-motion-editor-8iq.28 | 65-13.2 Guard the main-realm import result emit and pin the window fallback | open | done | 65-13 | efx-motion-editor-8iq.27 |
| efx-motion-editor-8iq.27 | 65-13.1 Progress-driven decal inactivity watchdog in requestImageImport | open | done | 65-13 | efx-motion-editor-8iq.22, efx-motion-editor-8iq.26 |
| efx-motion-editor-8iq.26 | 65-12.2 TS batch registration seam, bridge register-before-convert and dead-catch removal | open | done | 65-12 | efx-motion-editor-8iq.25 |
| efx-motion-editor-8iq.25 | 65-12.1 Batch-scoped pending cancels, per-pack exclusivity and identity-checked finish in the Rust registry | open | done | 65-12 | efx-motion-editor-8iq.22, efx-motion-editor-8iq.24, efx-motion-editor-8iq.20 |
| efx-motion-editor-8iq.24 | 65-11.2 Clean up failed move_file copies, report backup leftovers and fold duplicate basenames | open | done | 65-11 | efx-motion-editor-8iq.23 |
| efx-motion-editor-8iq.23 | 65-11.1 Honor cancellation through the originals move and before commit_staged | open | done | 65-11 | efx-motion-editor-8iq.22, efx-motion-editor-8iq.18 |
| efx-motion-editor-8iq.22 | 65-10.2 Bridge loop break, batch cancel clear and kind-aware request timeout | open | done | 65-10 | efx-motion-editor-8iq.21 |
| efx-motion-editor-8iq.21 | 65-10.1 Rust pending-cancel registry and clear command for queued decal packs | open | done | 65-10 | efx-motion-editor-8iq.18, efx-motion-editor-8iq.4, efx-motion-editor-8iq.11 |
| efx-motion-editor-8iq.20 | 65-09.2 Progressbar track, fill and text styled in picker CSS | open | done | 65-09 | efx-motion-editor-8iq.19 |
| efx-motion-editor-8iq.19 | 65-09.1 Render-stable conversion run with cancel across the refresh window | open | done | 65-09 | efx-motion-editor-8iq.7 |
| efx-motion-editor-8iq.18 | 65-08.2 Originals preflight duplicate-basename guard and non-destructive move | open | done | 65-08 | efx-motion-editor-8iq.17 |
| efx-motion-editor-8iq.17 | 65-08.1 Staging rollback preserves pre-existing outputs across re-conversion failure or cancel | open | done | 65-08 | efx-motion-editor-8iq.4 |
| efx-motion-editor-8iq.16 | 65-07.2 Fail-closed decal-set reader and dual-language field contract pins | closed | done | 65-07 | efx-motion-editor-8iq.15 |
| efx-motion-editor-8iq.15 | 65-07.1 decal_sets manifest key on MceProject in both languages and serde round-trip | closed | done | 65-07 | efx-motion-editor-8iq.1 |
| efx-motion-editor-8iq.14 | 65-06.3 Manifest decal_sets emit, hydrate and store mapper pair | open | done | 65-06 | efx-motion-editor-8iq.13 |
| efx-motion-editor-8iq.13 | 65-06.2 Reference picker Diffuse tile, JSON routing, Studio wiring and Diffuse auto-select | open | done | 65-06 | efx-motion-editor-8iq.12 |
| efx-motion-editor-8iq.12 | 65-06.1 Reference hydration resolves a fallback decalRef by absolute source_path | open | done | 65-06 | efx-motion-editor-8iq.16, efx-motion-editor-8iq.11 |
| efx-motion-editor-8iq.11 | 65-05.2 Bridge decal branch, importDecals port and imageStore decal refs | closed | done | 65-05 | efx-motion-editor-8iq.10 |
| efx-motion-editor-8iq.10 | 65-05.1 Decal result wire guards and the decal gallery kind | closed | done | 65-05 | efx-motion-editor-8iq.1 |
| efx-motion-editor-8iq.9 | 65-04.2 Missing decal file shows the existing missing state and manifest integrity stays fail-closed | open | done | 65-04 | efx-motion-editor-8iq.8 |
| efx-motion-editor-8iq.8 | 65-04.1 Reopen loads decal library refs and resolves the reference through the manifest | open | done | 65-04 | efx-motion-editor-8iq.14, efx-motion-editor-8iq.16, efx-motion-editor-8iq.11 |
| efx-motion-editor-8iq.7 | 65-03.3 Reference listing contract: one Diffuse tile per pack, JSON boundary and source facts | open | done | 65-03 | efx-motion-editor-8iq.6 |
| efx-motion-editor-8iq.6 | 65-03.2 Inline conversion progress bar, Cancel during conversion and Diffuse auto-select | open | done | 65-03 | efx-motion-editor-8iq.5 |
| efx-motion-editor-8iq.5 | 65-03.1 Reference picker single-select hardening and the PNG/JPEG alpha route | open | done | 65-03 | efx-motion-editor-8iq.4, efx-motion-editor-8iq.14 |
| efx-motion-editor-8iq.4 | 65-02.3 Determinism gate and Apple ImageIO oracle | closed | done | 65-02 | efx-motion-editor-8iq.3 |
| efx-motion-editor-8iq.3 | 65-02.2 Fail-closed staging, cancel, originals move, re-run skip and progress events | closed | done | 65-02 | efx-motion-editor-8iq.2 |
| efx-motion-editor-8iq.2 | 65-02.1 The full PBR map set and the single _Height asset | closed | done | 65-02 | efx-motion-editor-8iq.1 |
| efx-motion-editor-8iq.1 | 65-01.1 End-to-end: a Quixel decal pack JSON converts to a lossless WebP Diffuse and a typed decal_set over the IPC seam | closed | done | 65-01 |  |
