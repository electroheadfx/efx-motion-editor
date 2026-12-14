# Phase 65: Reference Source Import & Megascans Decal Conversion - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-14
**Phase:** 65-Reference Source Import & Megascans Decal Conversion
**Areas discussed:** Decal pack entry, PBR map contents, Converted asset home, Picker selection, Decal-set metadata carrier, Re-run & cancel, Thumbnail home, Reference identity & missing

---

## Decal pack entry

| Option | Description | Selected |
|--------|-------------|----------|
| Picker top-bar action | A new "Import decal pack…" button in the picker's top bar opens a folder picker | |
| JSON in Import dialog | Extend the existing Import file dialog to also accept .json — picking <id>.json runs the pack conversion | ✓ (free-text) |
| Modal button | A second "Import decal pack…" button in the Photo Reference dialog | |

**User's choice:** "I can import via gallery import, instead I choose the quixel json in folder that contain the files exemple: /Volumes/T7/Téléchargements/military_oldbunker_tunnel_decal_concrete_damage_07_xflqebws_4k/xflqebws.json. Then you read the file, open the converter with a progress bar, when image are converted with the color image and the relief map for studio, maybe it maybe inserted in webp channel+alpha ? In gallery I can choose the converted quixel image."
**Notes:** Entry = existing gallery Import accepting the pack's `<id>.json` in its folder; converter reads the JSON; converted result selectable in the gallery.

| Option | Description | Selected |
|--------|-------------|----------|
| Modal progress dialog | A centered dialog over the picker with a progress bar, blocking | |
| Picker inline progress | A progress bar in the picker's status area while converting; picker stays visible | ✓ |
| Converter window | The converter opens as its own full-area surface showing progress | |

**User's choice:** Picker inline progress
**Notes:** Provider ("progress bar") naming was kept from the user's first answer; the UI container is the picker itself.

---

## PBR map contents

| Option | Description | Selected |
|--------|-------------|----------|
| Alpha = opacity | RGB = Diffuse colour, A = decal Opacity; height separate asset | |
| Alpha = relief height | RGB = Diffuse colour, A = height map; Opacity separate | |
| Alpha = opacity, height in A of a 2nd image | Two WebP assets: Diffuse (RGB + A opacity) and Height (grey + A opacity mask) | ✓ |

**User's choice:** Alpha = opacity, height in A of a 2nd image
**Notes:** Diffuse WebP = RGB colour + A opacity; Height WebP = grey height + A opacity mask; Specular/Gloss/AO/Normal as separate assets.

| Option | Description | Selected |
|--------|-------------|----------|
| Tag + keep pixels | Converted maps keep source pixels; each asset records its JSON colorSpace | |
| Linearise sRGB maps | Decode sRGB-declared maps to linear in the converted output | |
| Keep pixels + linearise on use | Converted files keep source pixels; the recorded colorSpace tells each consumer when to linearise | ✓ |

**User's choice:** "I dont know if the file are linear or not, please make research or analyse the images example in /Volumes/T7/Téléchargements/military_oldbunker_tunnel_decal_concrete_damage_07_xflqebws_4k if files are linear" → after analysis → **Keep pixels + linearise on use**
**Notes:** Analysis of the sample pack (2026-12-14) confirmed the JSON colorSpace is trustworthy: Specular raw mean 0.185 → linearised 0.029 (dielectric ≈ 0.04); AO raw opaque mean 0.733; `corr(rough, 1−gloss)` 0.995; opacity coverage 22.5%; bump median 0.502 (0.5-centred); normal mean RGB ≈ (0.508, 0.504, 0.937), G vs d(bump)/drow +0.43, R vs d(bump)/dcol −0.45 → OpenGL green-up; basecolor displays correctly as sRGB.

| Option | Description | Selected |
|--------|-------------|----------|
| Bump | The 0.5-centred height map as the Height asset | (superseded) |
| Displacement | The metric height as the Height asset | |
| Both as separate assets | Convert both; Phase 68 decides | |

**User's choice (revised later):** "Height = one _Height asset built from BOTH maps when present — Bump (micro) + Displacement (macro), recentred; fallback to whichever single one exists; neither → named error. The six PBR maps (basecolor, specular, gloss, opacity, ao, normal) stay strict: missing/unreadable/malformed JSON → named error, nothing written, originals not moved."
**Notes:** Relief-field facts given: relief field is R16F signed paint thickness (0 = neutral, not 0.5-centred; emboss shades only c > 0); paper height uPaper.g is 0..1 with ~0.5 mid. Bump signed = v − 0.5; Displacement `true = 0.306 + 7.0359·v` (0.306..3.589) needs a neutral plane + normalization before adding to Bump (opaque-region mean/median candidate zero). Weights and depth-0 neutral stay design question 9 (Phase 68).

| Option | Description | Selected |
|--------|-------------|----------|
| All maps: A = opacity mask | Every converted asset is RGBA with the decal opacity mask in alpha | ✓ |
| Diffuse + Height + Normal | Only those three masked; Specular/Gloss/AO RGB only | |
| Diffuse + Height only | Rest plain RGB from the pack | |

**User's choice:** All maps: A = opacity mask

| Option | Description | Selected |
|--------|-------------|----------|
| 4K lossy WebP q92 | Keep 4096², lossy quality ~92 + alpha (~3–4 MB per pack) | |
| 4K lossless WebP | Keep 4096² bit-exact pixels (~15–20 MB per pack) | ✓ (free-text) |
| Cap 2048² lossy q92 | Downscale to 2048² (~1.5 MB per pack) | |

**User's choice:** "Respect the source resolution as-is (the pack's 1K/2K/4K, no downscale) + lossless WebP."
**Notes:** Rationale: the canvas can vary and placement already resizes; lossless keeps JPEG-decoded pixels bit-exact (no second lossy generation on Normal/Bump/Gloss); 15–20 MB per pack on disk (disk-refs) acceptable. Verify with `sips` (Apple ImageIO oracle) that lossless RGBA decodes, including a uniform map; the reference hydrate's 2048 decode cap must not re-downscale the source at stamp time (ghost/render parity).

| Option | Description | Selected |
|--------|-------------|----------|
| Strict set, named error | Six PBR maps + Bump + Opacity must all resolve; any failure = named error | ✓ (free-text) |
| Bump → Displacement fallback | Same strict, but Bump falls back to Displacement | (folded into height rule) |
| Convert what's present | Skip missing roles, partial set written | |

**User's choice:** Height = one _Height asset from both maps when present (Bump + Displacement, recentred); fallback to whichever single one exists; neither → named error. The six PBR maps stay strict: missing/unreadable/malformed JSON → named error, nothing written, originals not moved.

---

## Converted asset home

| Option | Description | Selected |
|--------|-------------|----------|
| Diffuse only tile | One selectable tile per pack; other maps stay library assets | ✓ (free-text) |
| All six maps as tiles | Every converted map has its own tile | |
| One pack tile + hidden rest | Diffuse-only with a decal-set badge | |

**User's choice:** "One selectable Diffuse tile per converted pack (Specular/Gloss/AO/Normal/Height stay hidden files). Converted maps are written in the pack's own folder, the original Quixel files are moved into original_quixel_files/ inside it, and the converted assets are referenced by path — never copied/imported into the .mce project."
**Notes:** Revises design question 6 / PROJ-02's "imported into the project image library" wording — converted files are a library reference, not a package import.

| Option | Description | Selected |
|--------|-------------|----------|
| <packId>_<Role>.webp | Machine name from the JSON id (xflqebws_Diffuse.webp) | |
| Human name + role | From semanticTags.name | |
| Source basename + role | xflqebws_4K_Diffuse.webp (from Basecolor), xflqebws_4K_Height.webp (from Bump) | ✓ |

**User's choice:** Source basename + role

---

## Picker selection

| Option | Description | Selected |
|--------|-------------|----------|
| Single-select reference picker | Like the audio picker — one id via Confirm | ✓ |
| Keep multi-select as-is | Existing sequence behavior untouched | |

**User's choice:** Single-select reference picker
**Notes:** Existing saved sequences still render; new picks are one image (sequence source deferred to v2).

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-select Diffuse → Confirm | Converter auto-selects the Diffuse tile; user clicks Confirm once | ✓ |
| Conversion sets it directly | Sets source immediately, closes picker | |
| User picks tile → Confirm | Gallery refreshes unselected; user clicks the tile then Confirm | |

**User's choice:** Auto-select Diffuse → Confirm

---

## Decal-set metadata carrier

| Option | Description | Selected |
|--------|-------------|----------|
| Manifest key (Rust mirrored) | New additive .mce root key (like audio_assets): id, absolute folder path, Diffuse + companion paths, per-map colorSpace, thumbnail path; Rust MceProject mirrored | ✓ |
| Pack-folder sidecar JSON | Converter writes a sidecar beside the WebPs; manifest stores only its path | |
| Both: sidecar + manifest ref | Sidecar for self-description + manifest key for reopen/gallery | |

**User's choice:** Manifest key (Rust mirrored)

---

## Re-run & cancel

| Option | Description | Selected |
|--------|-------------|----------|
| Detect → skip, refresh | Existing converted maps + manifest record → skip conversion; no files written; refresh + auto-select Diffuse | ✓ |
| Re-convert deterministically | Always rewrite identical lossless WebPs | |

**User's choice:** Detect → skip, refresh

| Option | Description | Selected |
|--------|-------------|----------|
| Cancel → cleanup, untouched | Staged temp outputs; originals moved only on success; cancel removes partials, originals stay, no record | ✓ |
| No cancel, run to completion | Progress bar runs to the end | |

**User's choice:** Cancel → cleanup, untouched

---

## Thumbnail home

| Option | Description | Selected |
|--------|-------------|----------|
| Pack folder thumbnail | Converter writes a small thumbnail beside the converted maps; manifest carries its absolute path | ✓ |
| Project thumbnail copy | Small derived thumbnail in project images/.thumbs/ | |
| Live decode in the grid | No thumbnail file | |

**User's choice:** Pack folder thumbnail

---

## Reference identity & missing

| Option | Description | Selected |
|--------|-------------|----------|
| Decal record id | Ref stays a string id looked up in decal records | |
| Absolute path as ref | sourceFrameRefs stores the Diffuse's absolute path directly | |
| Library-style ref, no copy | Library ref variant (id + absolute source_path, MceImageRef-shaped), same id space/resolver, never copied | ✓ |

**User's choice:** Library-style ref, no copy
**Notes:** Missing file → existing missing state (PROJ-11).

---

## Claude's Discretion

- Where the converter runs (Rust vs renderer) given the 2 MB chunk budget; all disk IO stays in Rust.
- Progress bar widget/copy and the named-error copy in the picker status.
- Manifest key name (e.g. `decal_sets`), decal record field shape, library-ref variant field names.
- The exact Height combination formula (Bump + Displacement recentring) — direction fixed; weights/depth-0 neutral stay q9 (Phase 68).
- Re-run detection key (pack id / paths / converted-file presence).
- How the decal tile joins the gallery listing response (merged into `images` vs a sibling list like `audioAssets`).

## Deferred Ideas

- Reference source as a sequence (`sourceFrameRefs`) — v2
- `roughness` / `cavity` maps — carried by the pack, not converted
- Per-texel sheen / normal / AO shading of the converted PBR maps — deferred to a shading law
- Height mix weights + depth-0 neutral (q9) — Phase 68
- Relink for a moved pack folder — not in v1 (missing shows the existing missing state)
- Reviewed not folded: `261024-frame-fade-compositing.md` (unrelated; already reviewed in Phases 63/64)
