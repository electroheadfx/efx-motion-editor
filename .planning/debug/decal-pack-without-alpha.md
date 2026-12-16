---
status: diagnosed
trigger: "Test 4 UAT — decal pack without opacity map rejected: Error: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json: decal pack: missing required map role opacity"
created: 2026-12-16T00:00:00Z
updated: 2026-12-16T00:00:00Z
---

## Current Focus
<!-- OVERWRITE on each update - reflects NOW -->

hypothesis: CONFIRMED — parse_pack requires the opacity map role unconditionally (require_role("opacity", ...) at decal_conversion.rs:232), and convert_pack_with_cancel threads a non-optional opacity GrayImage through every output; Quixel packs that ship no opacity map are rejected before conversion. No downstream consumer assumes an opacity map/channel exists.
test: done — traced opacity from parse_pack through convert_pack_with_cancel and through the TS consumers (mceDecalSets, imageStore, picker, reference hydration/ghost, photo pick, handles); inspected the real pack JSON.
expecting: n/a — root cause established
next_action: report ROOT CAUSE FOUND (find_root_cause_only; no fix applied)

reasoning_checkpoint:
  hypothesis: "decal_conversion.rs treats the Megascans `opacity` map role as mandatory (parse_pack require_role at line 232) and carries a non-optional opacity GrayImage through every converted output, so any pack whose JSON has no opacity row — e.g. Quixel surface pack xiembdz.json — fails closed at parse time with 'decal pack: missing required map role opacity', even though the converted outputs and every downstream consumer work fine with an opaque (alpha 255) mask."
  confirming_evidence:
    - "The user's pack JSON has 72 map rows covering ao, basecolor, bump, cavity, displacement, gloss, normal, roughness, specular — zero `opacity` rows; all other required roles are present."
    - "decal_conversion.rs:232 `let opacity = require_role(\"opacity\", take(\"opacity\"))?;` and :160 format `decal pack: missing required map role {role}` — the error matches the user report verbatim."
    - "ValidatedPack.opacity is a non-optional ValidatedRow (:117); convert_pack_with_cancel resolves, decodes, dimension-checks and consumes opacity unconditionally at :1143, :1169, :1199-1207, :1212, :1252, :1278 (and build_height_rgba's opaque mask :1032-1061)."
    - "MceDecalSet/MceDecalMaps (Rust models/project.rs:432-456; TS types/project.ts:297-317) hold only the six converted maps + thumbnail — there is no opacity file/entry; opacity is baked as alpha into the six RGBA WebP outputs."
    - "TS decal reader/consumers (lib/mceDecalSets.ts exact-key reader; imageStore.decalSetToLibraryRef; picker thumbnail; reference hydration via canvas; drawReferenceGhost drawImage; aquarellePhotoPick forces a:1; transform handles read width/height) never require or inspect an opacity channel — an all-255 alpha needs no downstream change."
  falsification_test: "Would be disproved if a pack with no opacity row failed later (e.g. in output staging or the picker/reference display) for a reason tied to missing alpha, or if any consumer read a separate opacity file. Neither holds: downstream only reads the six converged paths/dimensions and drawImage honors whatever alpha is present."
  fix_rationale: "Root cause is the mandatory opacity role in parse_pack + the non-optional opacity image through the conversion; treating absence as an opaque (255) mask at those points removes the rejection without touching downstream consumers."
  blind_spots: "The Phase 67 stamp / Phase 68 relief consumers are not implemented yet (no such phase folders); the frozen spec (SPECS/v2.2.1 §PROJ-07) honors source alpha, so an opaque mask simply stamps fully opaque — no conflicting contract found."
  candidate_causes:
    - "code: require_role(\"opacity\", ...) at decal_conversion.rs:232 plus the non-optional opacity GrayImage threaded through convert_pack_with_cancel (:1143..:1278)"
    - "data: the Quixel pack JSON xiembdz.json ships no `opacity` map row at all (it is a surface-style pack: ao, basecolor, bump, cavity, displacement, gloss, normal, roughness, specular)"
    - "spec/design: phase 65 decision D-03 (65-CONTEXT.md) declared the six PBR maps incl. opacity strict — superseded by UAT gap G-65-4 which asks no-alpha packs to convert as opaque"
  and_gate: "yes — failure requires BOTH a pack JSON lacking an opacity row (data) AND the conversion making opacity mandatory (code); neither alone produces this error. Product decision D-03 explains why the code was written strict and the new UAT requirement overturns it."

## Symptoms
<!-- Written during gathering, then IMMUTABLE -->

expected: A real high-resolution decal pack converts through the milestone progress with no 15 s timeout; decal packs without an opacity (alpha) map are accepted and convert as opaque
actual: User reported: work but I need to make work with decals without alpha: "Error: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json: decal pack: missing required map role opacity"
errors: Error: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json: decal pack: missing required map role opacity
reproduction: Test 4 in UAT — pick the Quixel pack JSON /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json (a real 8K pack that has no opacity/alpha map) in the reference dialog
started: Discovered during UAT

## Eliminated
<!-- APPEND only - prevents re-investigating -->

- hypothesis: The frontend/TS decal reader or downstream consumer assumes a separate opacity map file or an opacity/alpha channel exists, so making opacity optional would break the consumer.
  evidence: MceDecalMaps has no opacity entry (types/project.ts:297-317, models/project.rs:432-456); lib/mceDecalSets.ts validates exactly the six map keys + thumbnail; imageStore.decalSetToLibraryRef uses maps.diffuse.path + thumbnail_path; the picker tile uses thumbnail_path; reference hydration decodes bytes via canvas and drawReferenceGhost uses ctx.drawImage (honors whatever alpha the WebP carries); aquarellePhotoPick forces a:1 and reads RGB only; transform handles read image width/height only. No code inspects or requires an opacity channel.
  timestamp: 2026-12-16T00:00:00Z

- hypothesis: The failure is the high-resolution timeout path (CR-03 fixed 15 s timer / WR-12 watchdog) rather than validation.
  evidence: The user reported the conversion "work[s]" (high-res path completed); the error text is the parse-stage named error from require_role; CR-03/WR-12 verified closed in 65-VERIFICATION.md (watchdog in physicPaintBridge.ts:3197-3241; 15 s armed only for non-decal).
  timestamp: 2026-12-16T00:00:00Z

- hypothesis: The pack JSON is malformed or missing some other role/file.
  evidence: xiembdz.json parses and carries basecolor, specular, gloss, ao, normal, bump, displacement (all present as flat-root 4K JPGs); only the `opacity` row is absent.
  timestamp: 2026-12-16T00:00:00Z

## Evidence
<!-- APPEND only - facts discovered -->

- timestamp: 2026-12-16T00:00:00Z
  checked: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json
  found: 72 map rows with types {ao, basecolor, bump, cavity, displacement, gloss, normal, roughness, specular}; no `opacity` row exists. Flat-root 4K JPGs present for Basecolor/AO/Bump/Cavity/Displacement/Gloss/Normal/Roughness/Specular. (Folder name says 8k; JSON/file resolution is 4096x4096, irrelevant to the failure.)
  implication: A legitimate Quixel pack ships without an opacity map; the packing shape is the data half of the root cause.

- timestamp: 2026-12-16T00:00:00Z
  checked: app/src-tauri/src/services/decal_conversion.rs parse_pack (:163-253) and require_role (:159-161)
  found: :232 `let opacity = require_role("opacity", take("opacity"))?;`; :159-161 `require_role` returns `decal pack: missing required map role {role}`. ValidatedPack.opacity is a non-optional ValidatedRow (:117).
  implication: Raising the exact user error. This is the validation gate that rejects the pack.

- timestamp: 2026-12-16T00:00:00Z
  checked: convert_pack_with_cancel (:1104-1375) and helpers (:947-1088)
  found: opacity is hard-wired throughout: resolve_map_path("opacity", ...) :1143; added to the originals-move sources :1169; decode_map(...).to_luma8() :1199; dimension check :1201-1207; Diffuse alpha from opacity luma :1212; stage_named_map alpha :1252 -> build_map_rgba (:985-1000); build_height_rgba alpha :1278 and displacement normalization/opaque mask (:1032-1061).
  implication: Making opacity optional must touch parse_pack, path resolution, the originals source list, decoding/dim check, and every alpha source — not just the parse gate. Absence should mean a constant 255 (opaque) mask.

- timestamp: 2026-12-16T00:00:00Z
  checked: MceDecalSet/MceDecalMaps wire types (app/src-tauri/src/models/project.rs:432-456; app/src/types/project.ts:297-317; app/src/lib/mceDecalSets.ts)
  found: six maps (diffuse, specular, gloss, ao, normal, height) + thumbnail_path + width/height; no opacity field. Reader expects exactly those keys. Opacity is embedded as alpha in all six WebP outputs (module doc :4-11) and .mce schema carries no opacity entry.
  implication: No manifest/schema change needed; an opaque pack still produces the same MceDecalSet.

- timestamp: 2026-12-16T00:00:00Z
  checked: TS consumers — imageStore.decalSetToLibraryRef (stores/imageStore.ts:48-59), BackgroundAssetPickerView.tsx gallery (thumbnails via thumbnail_path), physicPaintBridge.ts importDecals (:2965-3000), physicPaintStore reference hydration (:864-914 _decodeEfxAssetBytes; :1000-1035), PhysicsPaintReferenceGhost.ts drawReferenceGhost (:61-87), aquarellePhotoPick.ts readImagePixelHex (:79-99), PhysicsPaintReferenceTransformHandles (dimensions only)
  found: none require or inspect an opacity map/channel; drawImage honors whatever alpha the decoded WebP carries; globalAlpha = track.opacity; photo pick reads RGB only (a:1).
  implication: An opaque (alpha=255) converted set flows through unchanged: picker tile renders, reference ghost draws fully opaque (modulo the overlay opacity slider).

- timestamp: 2026-12-16T00:00:00Z
  checked: tests in decal_conversion.rs and phase 65 plan/context docs
  found: no test directly asserts missing-opacity rejection; `rejects_missing_required_role_and_writes_nothing` removes specular; `rejects_opacity_dimension_mismatch_and_writes_nothing` only applies when opacity exists; fixture `standard_rows`/`save_standard_maps` always include opacity. 65-CONTEXT.md D-03 declared the six PBR maps strict and 65-02-PLAN spec-less probe said missing opacity fails closed — the UAT gap G-65-4 supersedes that requirement.
  implication: Fix direction: make opacity optional (opaque fallback) + update docs/decisions, add tests for a no-opacity pack (all outputs alpha 255, Height displacement normalization over all pixels).

- timestamp: 2026-12-16T00:00:00Z
  checked: .planning/debug/knowledge-base.md
  found: no matching prior entry for decal/opacity validation.
  implication: No known-pattern shortcut; proceed with direct analysis (done).

## Resolution
<!-- OVERWRITE as understanding evolves -->

root_cause: "decal_conversion.rs makes the Quixel `opacity` map role mandatory in parse_pack (require_role(\"opacity\", take(\"opacity\")) at line 232 → line 160 'decal pack: missing required map role opacity'), and convert_pack_with_cancel threads a non-optional opacity GrayImage through path resolution, originals move sources, decode/dimension check, Diffuse alpha, all named-map alpha, and Height alpha/opaque mask (:1143, :1169, :1199-1207, :1212, :1252, :1278). A real Quixel pack that ships no opacity map (xiembdz.json: 72 rows of ao/basecolor/bump/cavity/displacement/gloss/normal/roughness/specular, zero opacity rows) is therefore rejected before any write. The strictness matches phase 65 decision D-03; UAT gap G-65-4 now requires no-alpha packs to convert as opaque. Downstream, no consumer assumes an opacity map exists — MceDecalMaps has no opacity field and TS consumers only read the six converted paths + dimensions and honor whatever alpha the WebP carries — so an opaque (alpha 255) fallback needs no downstream change."
fix:
verification:
files_changed: []
