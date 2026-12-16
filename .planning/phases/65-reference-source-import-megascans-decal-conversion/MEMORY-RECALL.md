# Memory Recall (MemPalace)

_Wing: efx_motion_editor · Mode: augment · Transport: mcp_

## Prior decisions
- **D-01 (Phase 50)** — Reuse the Phase 49 asset-picker variant (`BackgroundAssetPickerView`) for the reference source: images-only, full-area, Confirm/Cancel. No new picker surface. — `.planning/phases/50-photo-reference-track/50-CONTEXT.md`, room `decisions`
- **D-02 (Phase 50)** — Reference source is one still image OR one ordered sequence (natural filename sort); a single image is a cycle of length 1. — `50-CONTEXT.md`, room `decisions`
- **D-03 (Phase 50)** — Source is replaceable via the row Import control; replacement bumps the source revision (REF-04). One source at a time. — `50-CONTEXT.md`, room `decisions`
- **D-03 (Phase 52.5)** — Import/replace/remove goes through the SAME shared media gallery (`BackgroundAssetPickerView`) used for reference-image and Background import — audio reuses it; no separate file picker, no second gallery, no new import path. — `.planning/phases/52.5-physic-paint-document-sound-track/52.5-CONTEXT.md`, room `decisions`
- **D-06 / D-09..D-12 (Phase 50)** — Reference overlay NEVER enters the flattened raster, main preview, or export; ghost overlay + toggle; `visibleInStudio` persisted in the document; opacity slider in the right panel. — `50-CONTEXT.md`, room `decisions`
- **Audio asset ref precedent** — `PhysicPaintAudioAssetRef { id, name, sourcePath }` is the disk-reference shape (absolute path, never copied into the `.mce`); `audioAssets` joins the manifest as a root key. — `app/src/types/project.ts` / phase 52.5 drawers

## Patterns
- Shared picker ports (`requestLibrary`, `importFiles`, `openDialog`, `sortImages`, `refreshLibrary`) + main-realm library/import handlers (`applyPhysicPaintImageLibraryRequest`, `applyPhysicPaintImageImportRequest`) are the established import seam. — phase 50/52.5 drawers, room `decisions`
- `kind: 'audio'` branch in the picker is the single-select precedent (Confirm emits one id). — CONTEXT.md canonical refs (cross-checked against `BackgroundAssetPickerView.tsx`)
- Disk-reference law: heavy media lives on disk with absolute paths; missing file = existing missing state. — `52.5-CONTEXT.md`
- Path-confinement precedent (outside this wing, idea only): "paths must stay inside the declared exchange/session folder" — `.efx-planning/research/roto-data-contract.md`, room `planning`

## Surprises / gotchas
- **MemPalace vector search is disabled** — HNSW index holds 45,708 elements vs 46,477 embeddings (769 drawers missing, 2% > threshold). Results this run are BM25-only (`fallback: bm25_only_via_sqlite`); recall quality is limited until `mempalace repair`. — `mempalace_search` fallback metadata
- **KG now records Phase 65 delivered** — `Phase 65 —delivered→ "Reference source import & Megascans decal conversion complete (65-15 gap closure)"`, valid_from 2026-12-15. — `mempalace_kg_query("decal conversion")`
- No palace drawer or KG fact covers decal-pack output-path confinement / CR-09 specifically (gap-closure recall 2026-12-16 returned only unrelated older-phase items).
- Re-recall for the CR-10 gap-closure round (2026-12-16, output-destination vs pack-source collision) returned the same unrelated older-phase items and the same two Phase 65 KG facts — nothing new in the palace.
- No prior phase covered decal-pack conversion or WebP PBR map conversion; Phase 65 is new ground beyond the picker/reference-overlay reuse above.
