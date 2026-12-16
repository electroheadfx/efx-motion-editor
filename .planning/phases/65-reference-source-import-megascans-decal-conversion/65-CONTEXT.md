# Phase 65: Reference Source Import & Megascans Decal Conversion - Context

**Gathered:** 2026-12-14
**Status:** Ready for planning

<domain>
## Phase Boundary

The reference source becomes a real project asset: picking a PNG or JPEG through the existing picker makes it the placed image (alpha honored when RGBA), and importing a Quixel Megascans decal pack converts it on import into its Specular/Glossiness PBR set (Diffuse/basecolor, Specular, Gloss, Opacity/alpha, AO, Normal, plus the height map for relief) — deterministic, pure, re-runnable, honoring the JSON `colorSpace` per map and the OpenGL (green-up) normal convention.

Delivers:

- **Pack entry**: the existing gallery Import accepts the pack's `<id>.json`; the converter reads the JSON + sibling maps and shows a picker-inline progress bar.
- **Conversion**: 6 WebP maps (source resolution as-is; lossy q80 — D-09 superseded 2026-12-16) written in the pack's own folder; originals moved to `original_quixel_files/`; a new additive `.mce` manifest key records the decal set (Rust `MceProject` mirrored in the same change).
- **Channels**: every converted map is RGBA — RGB = the map, A = the decal Opacity mask. The Height asset combines Bump + Displacement when both are present (recentred); fallback to the single available one.
- **Color**: pixels kept as shipped; the JSON `colorSpace` recorded per map; consumers linearise on use.
- **Gallery**: one selectable Diffuse tile per converted pack; single-select reference picker; conversion auto-selects the Diffuse → Confirm sets the source.

Requirements in scope: **PROJ-01, PROJ-02, PROJ-11**.

Does **not** add:

- The Paint button / stamp (Phase 66), undo/commit/cache (Phase 67), relief × paper mix (Phase 68).
- Reference source as a sequence (`sourceFrameRefs` — deferred to v2); `roughness`/`cavity` maps; PBR shading of spec/normal/AO; any brush/tip path.
- Image bytes in scripts; a copy of the pack inside the `.mce` (disk-reference law).
- A `.mce` schema break — the new manifest key is additive and mirrored in Rust in the same pass.

</domain>

<decisions>
## Implementation Decisions

### Decal pack entry (q7)

- **D-01:** **The existing gallery Import accepts the pack's `<id>.json`.** Through the picker's existing Import dialog (full-area `BackgroundAssetPickerView`) the user chooses the pack's JSON file sitting in the folder with its maps (sample: `/Volumes/T7/Téléchargements/military_oldbunker_tunnel_decal_concrete_damage_07_xflqebws_4k/xflqebws.json`). The app reads the JSON and runs the converter; the converted result lands in the gallery and is selectable there. No new mount point.
- **D-02:** **The converter shows a progress bar inline in the picker** — the picker stays visible; the grid refreshes when conversion completes.
- **D-03:** **Malformed or incomplete pack = fail closed.** Missing/unreadable map or malformed JSON → named error in the picker status; nothing written; originals not moved. The strict required roles are the five PBR maps (basecolor, specular, gloss, ao, normal) plus at least one of bump or displacement. Superseded 2026-12-16 by UAT gap G-65-4: the opacity map is optional — when the opacity row is absent, every converted output carries a constant 255 opaque alpha and displacement normalization covers all pixels; a present opacity row that is missing, unreadable or dimension-mismatched still fails closed before any write.
- **D-04:** **Re-run: detect → skip, refresh.** If the converted maps + manifest record already exist for that pack (a re-pick of `<id>.json`, e.g. from `original_quixel_files/`), conversion is skipped — no files written, library unchanged; gallery refreshes and the Diffuse tile is auto-selected.
- **D-05:** **Cancel/failure is atomic.** Outputs are staged under temp names and originals are moved only on success; Cancel/failure removes partial outputs, originals stay in place, no manifest record — picker back to idle.

### PBR map contents

- **D-06:** **The converted PBR set = Diffuse, Specular, Gloss, AO, Normal, Height — all RGBA with A = opacity mask** (straight, non-premultiplied). RGB = the map; alpha = the decal Opacity map. Diffuse RGB = basecolor. Outside-opacity garbage (e.g. normal saturated at 1,1,1) is transparent via the mask. — **Reversibility:** costly — the converted-asset channel convention is consumed by the stamp (Phase 66) and relief (Phase 68); changing it later re-converts every pack.
- **D-07:** **Height = one `_Height` asset built from BOTH maps when present** — Bump (micro) + Displacement (macro), recentred; fallback to whichever single one exists; neither → named error. Exact mix weights and the depth-0 neutral stay design question 9 (Phase 68). — **Reversibility:** costly — the combined Height asset is what Phase 68's relief reads; changing the combination later re-converts packs.
- **D-08:** **Color space: keep pixels + record the JSON `colorSpace` per map; linearise on use.** No baked colour transform in the converted maps. The JSON is the authority and was verified against the sample pack: sRGB maps (Basecolor, AO, Specular) are sRGB-encoded and Linear maps (Bump, Displacement, Gloss, Normal, Opacity) are truly linear; the normal is OpenGL green-up (G vs d/drow positive, R vs d/dcol negative). — **Reversibility:** reversible — a consumer-side interpretation choice; no re-conversion needed.
- **D-09:** **Converted output = source resolution as-is (the pack's 1K/2K/4K, no downscale) + lossy WebP q80.** **SUPERSEDED 2026-12-16 (user decision, commit 516632c61):** the original lossless profile is replaced by lossy WebP q80 — `lossless = 0`, `quality = 80`, `method = 4`, `exact = 1` (RGB kept under alpha 0); the alpha plane is losslessly compressed (`alpha_compression = 1`, `alpha_quality = 100`, CR-11 fix `f70ede92b`). 4K maps ~16–24 MB → ~1–2 MB and encode ~25 s → ~1 s; bit-exact determinism still holds (identical input bytes → identical outputs). Verify with `sips` (Apple ImageIO oracle) that the RGBA WebP decodes, including a uniform map. Note: the reference hydrate's 2048 decode cap must not re-downscale the source at stamp time (ghost/render parity — carried into Phase 66).

### Converted asset home (q6 — wording revised)

- **D-10:** **Converted maps are written in the pack's own folder; the original Quixel files are moved into `original_quixel_files/` inside it; converted assets are referenced by path — never copied/imported into the `.mce` project.** Revises design question 6 and PROJ-02's "imported into the project image library" wording: converted files are a library reference, not a package import (disk-reference law). — **Reversibility:** costly — moving to a package import later needs a migration of saved references and a re-conversion.
- **D-11:** **Naming = source basename + role**: `xflqebws_4K_Diffuse.webp` (from `xflqebws_4K_Basecolor.jpg`), `xflqebws_4K_Specular.webp`, `xflqebws_4K_Gloss.webp`, `xflqebws_4K_AO.webp`, `xflqebws_4K_Normal.webp`, `xflqebws_4K_Height.webp` (from Bump/Displacement).
- **D-12:** **The gallery shows one selectable Diffuse tile per converted pack** — Specular/Gloss/AO/Normal/Height stay hidden files (not tiles). Only what is stampable is listed.
- **D-13:** **Decal-set metadata carrier = a new additive `.mce` manifest key** (like `audio_assets`): per pack — id, absolute folder path, Diffuse + companion map paths, per-map `colorSpace`, thumbnail path. **Rust `MceProject` mirrored in the same change**; reopen reads the manifest only. — **Reversibility:** costly — a persisted manifest field reaches both TS and Rust; removal is a contract change.
- **D-14:** **Thumbnail home = the pack folder** (`…_Diffuse_thumb.webp` beside the converted maps); the manifest record carries its absolute path; the gallery shows it via `assetUrl`.
- **D-15:** **Reference identity = library-style ref, no copy** — a library ref variant (id + absolute `source_path`, `MceImageRef`-shaped) for the Diffuse, in the same id space and resolver as project images, but never copied into the project. Missing file → the existing missing state. — **Reversibility:** costly — a new ref variant reaches the manifest model (TS + Rust) and the reference resolver.

### Picker selection

- **D-16:** **The reference picker becomes single-select** (like the audio picker): Confirm emits exactly one id — one placed image. Existing saved sequences still render; new picks are one image.
- **D-17:** **After a decal conversion the Diffuse tile is auto-selected; the user clicks Confirm once** to set the reference source (same Confirm path as any image pick).

### Requirement amendments (locked docs must be updated to match)

- **PROJ-02 / design question 6** → "imported into the project image library" becomes a **library reference by path** — converted maps live in the pack folder, referenced from the manifest, never copied into the `.mce` (D-10).
- **ROADMAP Phase 65 SC2** → "each map honors the JSON colorSpace" = record the JSON `colorSpace` per map and linearise on use (D-08); "the pack's height map (`bump` or `displacement`)" = one `_Height` asset from both when present, single fallback (D-07).
- **PROJ-11 "project library asset (relative path)"** → library reference by path (library-style ref, no copy) (D-15).
- **ROADMAP Phase 65 SC1** → the reference picker is single-select (D-16); a decal conversion auto-selects its Diffuse (D-17).

### Claude's Discretion

- Where the converter runs (Rust vs renderer) given the 2 MB chunk budget and "decoder rides the Studio lazy boundary"; all disk IO stays in Rust (package fs scope).
- Progress bar widget/copy and the named-error copy in the picker status.
- The manifest key name (e.g. `decal_sets`), the decal record field shape, and the library-ref-variant field names.
- The exact Height combination formula (Bump + Displacement recentring) — direction is D-07; exact weights/depth-0 neutral stay q9 (Phase 68).
- Re-run detection key (pack id / paths / converted-file presence).
- How the decal tile joins the gallery listing response (merged into `images` vs a sibling list like `audioAssets`).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone spec (frozen once discuss engages)
- `SPECS/v2.2.1/image-projection-decals.md` — the milestone source of truth: PROJ-01..13, §4 Megascans conversion table (measured facts), §5 design questions, §6 out of scope, §7 guardrails, §8 verification plan, §9 anchors.
- `SPECS/v2.2.1/README.md` — milestone index.
- `.planning/REQUIREMENTS.md` — PROJ-01, PROJ-02, PROJ-11 (this phase); v2 deferred; out of scope; traceability.
- `.planning/ROADMAP.md` §"Phase 65: Reference Source Import & Megascans Decal Conversion" — goal, success criteria, q6/q7, guardrails.

### Sample pack (observed facts)
- `/Volumes/T7/Téléchargements/military_oldbunker_tunnel_decal_concrete_damage_07_xflqebws_4k/xflqebws.json` — maps[] rows `{name, type, uri, resolution, mimeType, bitDepth, colorSpace, tier, contentLength}`; `id` = "xflqebws"; `semanticTags.name`; root `<id>_4K_<Name>.jpg` = tier_1 4K JPEG entries (basename + contentLength match).

### Project laws
- `app/src/lib/mceFieldContract.test.ts` — the field-diff pin: the new manifest key must be declared in BOTH TS and Rust in the same pass.
- `app/src/types/project.ts` (`MceProject`, `MceImageRef`, `MceAudioAssetRef`) + `app/src-tauri/src/models/project.rs` — co-change manifest model sites.
- `app/src/stores/imageStore.ts` — `toMceImages` / `loadFromMceImages` / `audioAssets` manifest patterns.
- `app/src/lib/physicPaintBridge.ts` — `requestImageLibrary` / `requestImageImport`, `PHYSIC_PAINT_IMAGE_LIBRARY_*` / `PHYSIC_PAINT_IMAGE_IMPORT_*` events, `applyPhysicPaintImageLibraryRequest`, `applyPhysicPaintImageImportRequest`.
- `app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx` — picker controller + view; the `kind: 'audio'` single-select precedent; `buildConfirmedImageIds`.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `sharedPickerPorts` (dialog filters), `referencePicker`, `handleConfirmReferencePicker`.
- `app/src/stores/efxPaintStore.ts` — `setPhotoReferenceSource` (validation, revision bump, undo descriptor).
- `app/src/efx-paint/document/efxPaintDocument.ts` — `PhotoReferenceTrack` / `PhotoReferenceTransform` / `sourceFrameRefs`.
- `app/src/stores/physicPaintStore.ts` — `hydrateReferenceSourceImagesFromLibrary`, `getReferenceSourceFrameVerdict`, `_decodeEfxAssetBytes` (2048-px cap), `registerReferenceSourceImage`.
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` + `physicsPaintPhotoReferenceController.ts` — the Photo Reference modal (Import/Replace source; source facts).
- `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts` — ghost draw (`drawReferenceGhost`, `shouldDrawReferenceGhost`).
- `app/src-tauri/src/services/image_pool.rs` — existing `process_image` import (the path decals do NOT follow).
- `app/src-tauri/src/services/frame_codec.rs` — `WebPLosslessCodec` precedent.
- `.planning/milestones/v2.2.0-phases/64-medium-engine/64-CONTEXT.md`, `.planning/milestones/v2.2.0-phases/63-brush-tip-pipeline/63-CONTEXT.md` — prior-phase established patterns.

### Skills
- `efx-preact-reactivity` — signals-only reactivity rules for any Preact surface.
- `efx-studio-paint` (router) → `efx-paint-parity-cache` (KEY = CACHE; Phase 67), `efx-paint-emboss-light` (relief field; Phase 68).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`useBackgroundAssetPickerController` + `BackgroundAssetPickerView`** — the picker; its `kind: 'audio'` branch is the single-select precedent D-16 mirrors for the reference picker. Ports: `requestLibrary`, `importFiles`, `openDialog`, `sortImages`, `refreshLibrary`.
- **`sharedPickerPorts`** — Studio bridge ports (`requestImageImport`, `openNativeImageDialog` with extension filter list — will need `.json` for pack selection).
- **`applyPhysicPaintImageLibraryRequest` / `applyPhysicPaintImageImportRequest`** — main-realm library/import handlers; the decal listing joins the library result (like `audioAssets` only for audio).
- **`setPhotoReferenceSource(layerId, sourceFrameRefs)`** — ref validation, same-source no-op, revision bump, undo descriptor.
- **`hydrateReferenceSourceImagesFromLibrary` / `hydrateReferenceSourceImages`** — ref → URL → bytes → `registerReferenceSourceImage`; `_decodeEfxAssetBytes` caps at 2048 px (D-09 note). The decal Diffuse resolver joins this path.
- **`MceImageRef`** — `{ id, original_filename, relative_path, thumbnail_relative_path, width, height, format }` in TS and Rust.
- **`PhysicPaintAudioAssetRef { id, name, sourcePath }`** — disk-reference precedent (absolute path, never copied).
- **`PhysicsPaintPhotoReferenceDialog`** — Import/Replace source opens the picker; source facts chip `{sourceCount} image(s)` + filenames tooltip.
- **Rust `process_image`** — existing import copy + thumbnail (PNG/JPEG path unchanged).
- **`WebPLosslessCodec`** — lossless WebP with exact alpha precedent.

### Established Patterns

- Preact signals only, no `useState`; compare-then-write; identity-stable effect deps (`efx-preact-reactivity`).
- All package/cache/disk IO through Rust commands — renderer plugin-fs forbidden on package/cache paths (`efxPaintPackageIoBoundary.test.ts` static scan).
- New persisted fields declared in BOTH TS and Rust in the same pass (`mceFieldContract.test.ts` tripwire); serde silently drops undeclared keys.
- Fail-closed total parsers; named failure copy.
- Determinism/bit-identity gates; `vitest run` never watch; do not start the dev server; chunk budget 2 MB — new UI/decoder rides the Studio lazy boundary.
- Disk-reference law: heavy media never enters the `.mce`; absolute paths; missing file = accepted loss (audio precedent).
- No backward compatibility needed for additive defaults.

### Integration Points

- **Picker Import** (`sharedPickerPorts.openDialog`, `requestImageImport`) — extend for `.json` pack selection + conversion trigger.
- **Main-realm manifest** — `buildMceProject()` `images` array (`imageStore.toMceImages`) + the new additive decal-set root key; Rust `MceProject` mirrored; `imageStore.loadFromMceImages` reopen pattern.
- **Gallery listing** (`requestImageLibrary` → `PhysicPaintImageLibraryResult`) — decal Diffuse refs merged into the listing / a sibling list; tile thumbnail resolved via `assetUrl` from an absolute path.
- **Reference source resolution** (`hydrateReferenceSourceImages*`, `_decodeEfxAssetBytes`, `getReferenceSourceFrameVerdict`) — resolve the library-style decal ref by absolute path; missing → existing missing state.
- **Photo Reference modal** — source facts; Phase 66 adds the Paint button.
- **Project open / launch hydration** — `usePhysicsPaintLaunchIntegration`, `hydrateReferenceSourceImagesFromLibrary` must resolve decal refs from the manifest.

</code_context>

<specifics>
## Specific Ideas

- User (entry): "I can import via gallery import, instead I choose the quixel json in folder that contain the files exemple: /Volumes/T7/Téléchargements/military_oldbunker_tunnel_decal_concrete_damage_07_xflqebws_4k/xflqebws.json. Then you read the file, open the converter with a progress bar, when image are converted with the color image and the relief map for studio, maybe it maybe inserted in webp channel+alpha ? In gallery I can choose the converted quixel image."
- User (home): "One selectable Diffuse tile per converted pack (Specular/Gloss/AO/Normal/Height stay hidden files). Converted maps are written in the pack's own folder, the original Quixel files are moved into original_quixel_files/ inside it, and the converted assets are referenced by path — never copied/imported into the .mce project."
- User (output): "Respect the source resolution as-is (the pack's 1K/2K/4K, no downscale) + lossless WebP." Rationale: the canvas can vary and placement already resizes the image; lossless keeps the JPEG-decoded pixels bit-exact — no second lossy generation on Normal/Bump/Gloss (data maps, not photos), and trivial bit-exact re-runnable determinism; 15–20 MB per pack on disk (disk-refs) is acceptable. Verify at implementation: `sips` (Apple ImageIO oracle) decodes lossless RGBA, including a uniform map; the reference hydrate's 2048 decode cap must not re-downscale the source at stamp time (ghost/render parity).
- User (height): "Height = one _Height asset built from BOTH maps when present — Bump (micro) + Displacement (macro), recentred; fallback to whichever single one exists; neither → named error." Plus relief-field facts: the relief field is R16F signed paint thickness (0 = neutral, not 0.5-centred; emboss shades only c > 0; negative = Lift erosion); paper height `uPaper.g` is 0..1 with ~0.5 mid (shading uses `paper.g − 0.5`). Bump measured mean/median 0.502 → 0.5-centred ✓, signed = v − 0.5; Displacement 8-bit JPEG normalized `true = 0.306 + 7.0359·v` → 0.306..3.589, absolute and unsigned — needs a neutral plane + normalization before adding to Bump (opaque-region mean/median is the candidate zero; weights and depth-0 neutral stay q9).
- Sample-pack measurements (2026-12-14): opacity coverage 22.5%; AO opaque mean 0.733; Specular raw mean 0.185 → linearised 0.029 (dielectric ≈ 0.04); `corr(rough, 1−gloss) = 0.995`; bump median 0.502; normal mean RGB ≈ (0.508, 0.504, 0.937), G vs d(bump)/drow +0.43, R vs d(bump)/dcol −0.45 (σ2) → OpenGL green-up.
- Standing expectation: the gallery must only offer what is stampable — a label or greyed control is not delivery.

</specifics>

<deferred>
## Deferred Ideas

- **Reference source as a sequence** (`sourceFrameRefs` frame-aligned verdict) — v2 (REQUIREMENTS v2).
- **roughness / cavity** maps — carried by the pack, not converted (v2 requirements).
- **Per-texel sheen / normal / AO shading** of the converted PBR maps — deferred to a shading law (v2 requirements).
- **Height mix weights + depth-0 neutral (q9)** — Phase 68 discuss/planning.
- **Relink for a moved pack folder** — not in v1; missing shows the existing missing state (PROJ-11).

### Reviewed Todos (not folded)

- `261024-frame-fade-compositing.md` — "Frame fade — compositing/export cumulative-frame crossfade". Matched only on keywords `opacity`/`source` (score 0.6); already reviewed and not folded in Phases 63 and 64 — unrelated. Not folded.

</deferred>

---

*Phase: 65-Reference Source Import & Megascans Decal Conversion*
*Context gathered: 2026-12-14*
