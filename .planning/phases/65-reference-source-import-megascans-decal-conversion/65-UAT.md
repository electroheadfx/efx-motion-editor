---
status: testing
phase: 65-reference-source-import-megascans-decal-conversion
source: [65-VERIFICATION.md]
started: 2026-12-15T18:15:49Z
updated: 2026-12-16T12:27:05Z
---

## Current Test

number: 8
name: Live re-UAT of G-65-4: convert the real 8K no-opacity Quixel pack (/Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json) in the Photo Reference picker, then Confirm the auto-selected Diffuse tile
expected: |
  Conversion completes instead of failing with 'decal pack: missing required map role opacity': inline progressbar shows the milestones (15/18/90/95/98), no 60 s watchdog timeout during the long lossless encodes, the Diffuse tile appears and auto-selects, and one Confirm sets the reference source with no error status
awaiting: user response

## Tests

### 1. Open the Photo Reference picker, pick a PNG and separately an RGBA PNG/JPEG, confirm; also close the picker while a pending image import is still running, then reopen it
expected: Tile imports into the project image library and becomes the placed reference with alpha honored; Confirm emits exactly one id; a second pick replaces the first; tap clears; after the close-during-import test, the reopened picker listing and status are not clobbered by the stale import (WR-16 still allows the stale write)
result: pass

### 2. Pick a Quixel pack JSON in the reference dialog, observe conversion progress, wait for the Diffuse tile to appear and auto-select, then Confirm
expected: A styled inline progressbar (track, accent fill, percent text) is visible during conversion and progresses through the milestones (15/18/90/95/98); after success the Diffuse tile is auto-selected and one Confirm sets the reference source
result: pass

### 3. Start a single-pack and a multi-pack decal conversion and press Cancel while it runs; press Cancel during the short window before the converting state appears; re-import the same pack right after cancelling a still-running conversion and cancel the retry; run two overlapping cancelled imports of the same pack and cancel both before either conversion starts
expected: Picker returns to idle with no refresh, auto-select or error status; conversion stops; queued packs do not convert; picker is never stuck importing or converting. Fixed: cancel during the registration await (WR-10), failed request dispatch releases the batch (WR-11), cancel after the post-finalize checkpoint is honored, batch ids isolate overlapping retries (CR-08), the watchdog cancels server work (WR-12), cancel for a queued path active under another batch records pending (WR-14), and two live batches cancelling the same queued path keep both pending owners so each queued conversion starts cancelled with no outputs written and originals unmoved (WR-18)
result: pass

### 4. Convert a real high-resolution pack whose lossless encode stages take longer than 60 s (8K)
expected: No 15 s timeout (CR-03); progress at 15/18/90/95/98 during the long encodes resets the 60 s watchdog so a healthy conversion completes; if the watchdog fires, the picker shows 'Decal conversion timed out' and the Rust conversion is cancelled with no outputs or originals moved
result: issue
reported: "work but I need to make work with decals without alpha: \"Error: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json: decal pack: missing required map role opacity\""
severity: major

### 5. Save the project, reopen it, remove one converted decal Diffuse file on disk, then reopen again
expected: The reopened doc shows the reference from the manifest by absolute path; the missing file shows the existing missing state with no crash and no fallback path
result: pass

### 6. Re-convert a pack with pre-existing outputs and cancel after finalize, mid-move and after the last move; convert a pack whose sources share a case-folded basename; simulate a failed copy fallback; attempt two overlapping conversions of the same pack via a symlinked or dot-segment path spelling; try two distinct pack folders that differ only by letter case on a case-sensitive APFS volume
expected: Pre-existing converted outputs are restored byte-for-byte and originals are never overwritten or deleted (CR-04/CR-05/WR-06/WR-07/CR-07/CR-08 closed for identical normalized folder keys); duplicate case-folded basenames are rejected up front; a failed copy leaves no partial file; dot-segment/symlink spellings resolve to one identity (WR-13 closed). Known pending edge cases: WR-15 (case-differing folders on a case-sensitive APFS volume collapse to one key) and WR-17 (dot-segment/symlink JSON path stores canonical folder_path but raw-spelled maps.*.path/thumbnail_path)
result: pass

### 7. Navigate the reference picker with the keyboard only; close it and check focus restoration
expected: Tiles are focusable and selectable with Enter/Space; initial focus lands on a control in the picker; focus returns to the dialog opener
result: pass

### 8. Live re-UAT of G-65-4: convert the real 8K no-opacity Quixel pack (/Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json) in the Photo Reference picker, then Confirm the auto-selected Diffuse tile
expected: Conversion completes instead of failing with 'decal pack: missing required map role opacity': inline progressbar shows the milestones (15/18/90/95/98), no 60 s watchdog timeout during the long lossless encodes, the Diffuse tile appears and auto-selects, and one Confirm sets the reference source with no error status
result: [pending]

## Summary

total: 8
passed: 6
issues: 1
pending: 1
skipped: 0
blocked: 0

## Gaps

- gap_id: G-65-4
  truth: "A real high-resolution decal pack converts through the milestone progress with no 15 s timeout; decal packs without an opacity (alpha) map are accepted and convert as opaque"
  status: resolved
  resolved_by: 65-16-PLAN.md
  resolved_at: 2026-12-16
  reason: "User reported: work but I need to make work with decals without alpha: \"Error: /Volumes/T7/Téléchargements/forest_nordic_rock_mossy_rough_05_xiembdz_8k/xiembdz.json: decal pack: missing required map role opacity\""
  severity: major
  test: 4
  root_cause: "decal_conversion.rs makes the Quixel opacity map role mandatory in parse_pack (require_role(\"opacity\", take(\"opacity\")) at :232 raises at :160) and convert_pack_with_cancel threads a non-optional opacity GrayImage through the pipeline (:1143, :1169, :1199-1207, :1212, :1252, :1278). The real pack xiembdz.json has 72 map rows (ao, basecolor, bump, cavity, displacement, gloss, normal, roughness, specular) and zero opacity rows, so it fails at parse time. Nothing downstream requires an opacity channel: MceDecalMaps is six RGBA maps + thumbnail (opacity baked into alpha in project.rs:432-456 / types/project.ts:297-317), and every TS consumer reads paths/dimensions only — an all-255 alpha needs no consumer change. Phase 65 D-03 (strict six maps incl. opacity) is superseded by this gap."
  artifacts:
    - path: "app/src-tauri/src/services/decal_conversion.rs"
      issue: "ValidatedPack.opacity non-optional (:117); require_role(\"opacity\", ...) (:232); resolve_map_path(\"opacity\", ...) (:1143); opacity in originals source list (:1169); decode/dimension check (:1199-1207); Diffuse alpha (:1212); build_map_rgba alpha (:1252, :985-1000); build_height_rgba alpha + opaque mask (:1278, :1032-1061)"
    - path: ".planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md"
      issue: "D-03 strict-six-maps decision (opacity mandatory) to supersede"
  missing:
    - "Make opacity optional in parse_pack (Option<ValidatedRow>, drop require_role(\"opacity\", ...))"
    - "Carry Option through convert_pack_with_cancel: skip resolve_map_path/originals-source/decode/dimension-check when absent; treat absence as a constant 255 mask in Diffuse alpha, build_map_rgba and build_height_rgba opaque mask/normalization"
    - "Add tests: pack with no opacity row converts (all six output alphas = 255, displacement normalization over all pixels); existing opacity-present tests stay valid"
  debug_session: .planning/debug/decal-pack-without-alpha.md
