# Requirements: EFX-Motion Editor — v2.2.1 Image Projection (Reference Overlay) & Megascans Decals

**Defined:** 2026-12-14
**Core Value:** Users can import key photographs, arrange them into timed sequences with FX layers, preview in real-time, and export as PNG image sequences — the complete stop-motion-to-cinema pipeline must work end-to-end.

**Source of truth:** `SPECS/v2.2.1/image-projection-decals.md` (index `SPECS/v2.2.1/README.md`) — the milestone scope, frozen once discuss engages. Its §5 design questions stay open for discuss/planning.

## v1 Requirements

### Image Projection (PROJ)

- [x] **PROJ-01**: **Import.** Pick/import a PNG or JPEG image as the reference source through the existing picker; it becomes the placed image (alpha honored when RGBA).
- [x] **PROJ-02**: **Megascans conversion on import.** A Quixel decal pack (`<id>.json` + maps) is converted on import into its PBR decal set — Specular/Glossiness: Diffuse (`basecolor`), Specular, Glossiness (`gloss`), Opacity (alpha), AO, Normal — honouring the JSON `colorSpace` per map and the OpenGL (green-up) normal convention. Deterministic, pure, re-runnable; converted assets are library references by path, never copied into the `.mce`.
- [ ] **PROJ-03**: **Placement.** Place the source with the existing reference tools: move, resize, rotate (handles), transparency (overlay opacity). Preview = render: the ghost shows exactly what Paint will stamp.
- [ ] **PROJ-04**: **Paint.** A Paint button in the modal stamps the placed image into the current track's current key image, honoring the transform, the overlay opacity and the image alpha.
- [ ] **PROJ-05**: **Repeat.** After a Paint the placement stays usable: move it and Paint again, or pick another image — projections accumulate on the same key.
- [ ] **PROJ-06**: **Target.** Always the current track and the current key (the selected real key of the active track); disabled with a visible reason when there is no current key.
- [ ] **PROJ-07**: **Composite law.** Source-over at the key's resolution: `alpha = source alpha × overlay opacity`; straight (non-premultiplied) alpha; transparent texels leave the key pixels untouched. Same source bytes + transform + opacity ⇒ identical pixels.
- [ ] **PROJ-08**: **Undo / redo.** Each Paint is one discrete undoable edit; undo restores the key image exactly; redo re-applies.
- [ ] **PROJ-09**: **Key script interplay.** After a Paint the key image is the committed projection: reopening, re-render and subsequent strokes keep it (durable-base / script rules — settle in discuss).
- [ ] **PROJ-10**: **Cache / live = committed.** The key's sheet signature/cache invalidates on Paint so live, playback and re-render agree.
- [x] **PROJ-11**: **Source reference.** The source stays a library reference by absolute path (never copied into the project); image bytes never enter a script; a missing asset shows the existing missing state.
- [ ] **PROJ-12**: **No brush path.** The image is never a brush tip or a stroke tool: no engine dab/deposit, no tip changes (`deriveMask`/tip import untouched), no RGBA tip management.
- [ ] **PROJ-13**: **Relief / bump with paper grain.** The decal's height (`bump` or `displacement`) feeds the relief map, **mixed with the document's paper texture**: the projected relief combines the Quixel bump with the sheet's paper tooth (`uPaper.g`, the document paper height) so the existing Light/emboss shades decal relief and paper grain together. Depth 0 leaves the relief field untouched (exact neutral).

## v2 Requirements

Deferred — acknowledged but not in the v2.2.1 roadmap.

- Per-texel sheen / normal / AO shading of the converted Specular/Gloss/Normal/AO maps in the projection — deferred to a shading law (the relief is v1's one shading input)
- `roughness` (the gloss inverse) and `cavity` (detail mask) from the decal pack — carried by the pack, deferred
- Reference source as a sequence (`sourceFrameRefs` — the frame-aligned verdict) — one image at a time in v1

## Out of Scope

Explicitly excluded. Documented to prevent scope creep (spec §6).

| Feature | Reason |
|---------|--------|
| Brush/tip involvement — engine dab/deposit, RGBA tip management, `deriveMask` / tip-import change | The simplified path: the reference overlay places the image; a Paint button stamps it — no brushes |
| PBR shading of the converted Specular/Gloss/Normal/AO maps in the projection | The relief (Quixel height mixed with the paper texture) is the one shading input; normal/gloss/spec are carried, not lit |
| Image bytes in scripts; a copy of the source beyond the existing library import | The source stays a project library asset |
| Tiling; animated/moving projections; live/streaming decal layer | v1 is a static stamp per Paint |
| New document render target beyond the key image; `.mce` schema break | Additive only; Rust `MceProject` mirrored in the same change if a field is added |
| Multi-key / multi-track projection in one action | Always the current track and the current key |

## Traceability

Which phases cover which requirements. Populated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PROJ-01 | Phase 65 | Complete |
| PROJ-02 | Phase 65 | Complete |
| PROJ-03 | Phase 66 | Gaps Found |
| PROJ-04 | Phase 66 | Gaps Found |
| PROJ-05 | Phase 66 | Gaps Found |
| PROJ-06 | Phase 66 | Gaps Found |
| PROJ-07 | Phase 66 | Gaps Found |
| PROJ-08 | Phase 67 | Pending |
| PROJ-09 | Phase 67 | Pending |
| PROJ-10 | Phase 67 | Pending |
| PROJ-11 | Phase 65 | Complete |
| PROJ-12 | Phase 66 | Gaps Found |
| PROJ-13 | Phase 68 | Pending |

**Coverage:**
- v1 requirements: 13 total (PROJ-01..13)
- Mapped to phases: 13 (Phase 65: 3 · Phase 66: 6 · Phase 67: 3 · Phase 68: 1)
- Unmapped: 0

---
*Requirements defined: 2026-12-14*
*Last updated: 2026-12-14 after v2.2.1 roadmap creation (Phases 65-68; 13/13 mapped)*
