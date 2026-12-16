---
phase: "65"
slug: "reference-source-import-megascans-decal-conversion"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-15"
---

# Phase 65 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| pack JSON and sibling map files → Rust converter | Untrusted on-disk pack describes paths and map roles that drive file writes | Pack JSON + 4K map paths (untrusted paths) |
| pack folder → filesystem writes | Staged outputs and moved originals are the only writes; any failure must leave the folder untouched | WebP raster bytes, original map files |
| converter → picker UI | Progress events cross the Tauri event bus from Rust to the renderer | `decal-conversion-progress` payload (jsonPath, percent) |
| manifest decal_sets → TS reader and Rust MceProject | The manifest is read and written by both languages; serde drops undeclared keys and the reader trusts nothing | `.mce` manifest JSON (absolute decal paths) |
| TS wire types ↔ Rust wire types | The field-contract test compares both source trees | snake_case wire keys |
| main realm library result decalRefs → Studio launch hook and stores | Decal refs cross the Tauri event wire at launch | Decal library refs (absolute paths) |
| manifest decal absolute paths → renderer hydration | The renderer fetches bytes through assetUrl under the efxasset protocol | efxasset URLs (absolute paths) |
| project move rewriting → decal absolute paths | Project-root changes must not rewrite decal paths | `updateProjectPaths` rewrite |
| reference picker UI → main realm library and import bridge | Library listings, import results and decal refs cross the Tauri event wire | Library/import payloads |
| decal conversion progress and cancel events → picker controller | Event payloads and cancel acks cross the Tauri event bus into renderer state | Progress/cancel payloads |
| native dialog paths → importer routing | User-chosen paths decide whether the decal converter or the image importer runs | Native dialog file paths |
| manifest decal refs → gallery tiles and source facts | Absolute thumbnail and source paths flow into assetUrl and UI text | Absolute paths, filenames |
| filesystem pack JSON path → import bridge | User-chosen .json paths drive the decal converter through importDecals | Pack JSON path |
| absolute decal paths → imageStore synthetic records | Converted set paths flow into refs and thumbnails | Ref fields (absolute paths) |
| converter output → Apple ImageIO | The platform decoder must accept every generated lossless WebP | WebP bytes |

---

## Threat Register

Executed register: 17 plans (65-01…65-17), 67 rows — 50 numbered `T-65-xx` rows (1 critical, 13 high, 26 medium, 10 low — all `mitigate`) plus `T-65-SC` ×17. Verified at ASVS level 1 against the implementation; every row CLOSED.

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-65-SC ×17 (all executed plans) | Tampering | npm/pip/cargo installs | high | mitigate | No `package.json`, lockfile, `Cargo.toml` or `Cargo.lock` changed across `8e9f3540b..HEAD` (plan 65-15 changed none across `2e1d4a6bd..HEAD`; plan 65-16 changed none across `0a684a02b..HEAD`; plan 65-17 changed none across `77de96926..HEAD`) | closed |
| T-65-01 | Tampering | `services/decal_conversion.rs` pack JSON parser | medium | mitigate | Strict typed parse: six roles once each + bump-or-displacement, rejects `..`/absolute uri segments, `contentLength` checks (11 hits), resolves only under the JSON parent; names role+path in the error and writes nothing on failure | closed |
| T-65-02 | Tampering | `lib.rs` `mime_for_efxasset_path` | low | mitigate | `lib.rs:483-490` explicit `webp => Some("image/webp")` arm; pinned by the MIME test | closed |
| T-65-04 | Tampering | dual-language manifest model | medium | mitigate | `types/project.ts:280-328` + `models/project.rs` declare `MceDecalSet`/`MceDecalMaps`/`MceDecalMapEntry`/`MceLibraryImageRef` with identical snake_case keys; `mceFieldContract.test.ts` pins (no ALLOWED_ONE_LANGUAGE addition) | closed |
| T-65-05 | Repudiation | tracer partial output writes | medium | mitigate | `services/decal_conversion.rs:409-430` uuid-suffixed temp sibling + `sync_all` + rename; failed thumbnail write removes the renamed Diffuse | closed |
| T-65-06 | Tampering | `services/decal_conversion.rs` staging and originals move | high | mitigate | All seven outputs staged under temp names; final renames only after all encodes succeed; originals moved last; failure/cancel removes temps and renamed outputs, leaves originals | closed |
| T-65-07 | Denial of Service | 4K lossless encode loop | medium | mitigate | `is_cancelled` checks at `:738,826,879,894,935`; async command; bounded to six roles + height + thumbnail, one buffer at a time | closed |
| T-65-08 | Spoofing | `decal-conversion-progress` payload | low | mitigate | `decalConversion.ts:24` `isDecalConversionProgress` exact keys (`jsonPath`, integer `percent` 0..100); invalid payloads dropped; picker filters by active jsonPath set | closed |
| T-65-09 | Tampering | re-run skip condition | medium | mitigate | `decal_conversion.rs:747` skip only when `existing.folder_path == pack_folder` and all seven outputs exist; zero writes/moves; missing file runs full conversion | closed |
| T-65-10 | Repudiation | determinism and Apple decodability | medium | mitigate | `decal_conversion.rs:2206` byte-identical two-conversion test; `:2364` sips oracle on all seven outputs incl. uniform map; trivial-payload method-1 retry | closed |
| T-65-11 | Spoofing | `BackgroundAssetPickerView` reference Confirm | medium | mitigate | `BackgroundAssetPickerView.tsx:361,473` `buildConfirmedReferenceIds` at most one id present in listed images or decal refs; single-select toggle; stale ids emit nothing | closed |
| T-65-12 | Tampering | conversion cancel and progress race | medium | mitigate | Active jsonPath set filters progress; listener unsubscribed on settle/cancel (`unsubscribe` held on the controller); `cancelDecalImport` for active paths only; cancelled outcome never refreshes/selects/errors | closed |
| T-65-13 | Information Disclosure | decal thumbnail and source URLs | low | mitigate | Tile and hydration URLs come only from manifest-declared absolute paths through `assetUrl` (`physicPaintStore.ts:940-943`); renderer never reads the filesystem | closed |
| T-65-14 | Tampering | dialog extension filters and JSON routing | low | mitigate | `.json` offered only by the reference picker and routed to `importDecalPacks` only for kind reference; PNG/JPEG route to `importFiles`; case-insensitive extension check | closed |
| T-65-15 | Spoofing | source-facts filename and listing identity | low | mitigate | `PhysicsPaintStudio.tsx:7855,7904` `resolveFilename` → `imageStore.getById(...).original_path`; listing entries from validated library/import payloads only | closed |
| T-65-16 | Tampering | manifest `decal_sets` paths | high | mitigate | `mceDecalSets.ts:43-72` fail-closed reader requires exact keys and absolute paths; no projectRoot join; `updateProjectPaths` untouched | closed |
| T-65-17 | Tampering | launch library `decalRefs` | medium | mitigate | `types/physicPaint.ts:3026,3068,3106` total `isMceLibraryImageRef` guard on both result shapes before the hook; `loadFromLibraryDecalRefs` validates every ref before writing | closed |
| T-65-18 | Information Disclosure | missing-file reference probe | low | mitigate | `physicPaintStore.ts` `resolveReferenceSourceAssetUrls` builds URLs only from library `project_path` or manifest `source_path` via `assetUrl`; missing file → decode-failed/asset-not-found, null verdict | closed |
| T-65-19 | Repudiation | project move path rewriting | medium | mitigate | `imageStore.ts:415` `updateProjectPaths` maps `images` only; `decalSets`/`libraryDecalRefs` byte-equal across save/reopen/move (pinned in `projectStore.test.ts` + `project_io.rs`) | closed |
| T-65-20 | Elevation of Privilege | renderer hydration port | low | mitigate | Hydration reads bytes only through `assetUrl` within the existing efxasset allowed roots; no direct filesystem read | closed |
| T-65-21 | Spoofing | `physicPaint.ts` decalRefs wire guards | medium | mitigate | Exact-key guards + `isMceLibraryImageRef` on both result shapes; unknown keys or malformed refs reject the whole payload before any store | closed |
| T-65-22 | Tampering | `physicPaintBridge.ts` importDecals port | medium | mitigate | `physicPaintBridge.ts:2966` only `.json` (case-insensitive) reaches `convertDecalPack`; folder resolution covers `original_quixel_files` re-pick; thrown port maps to named error | closed |
| T-65-23 | Information Disclosure | imageStore decal getById synthetic record | low | mitigate | `imageStore.ts:182` `loadFromLibraryDecalRefs` validates every entry before write; `:307` `getById` exposes only ref fields derived from the converted set | closed |
| T-65-24 | Spoofing | `BackgroundAssetPickerView` reference Confirm | medium | mitigate | Single-select toggle across images and decal refs; `buildConfirmedReferenceIds` at most one id; `setPhotoReferenceSource` the only document writer | closed |
| T-65-25 | Tampering | dialog extension filters and JSON routing in reference picker | low | mitigate | `.json` offered only by the reference picker; routed to `importDecalPacks` only for kind reference; PNG/JPEG → `importFiles`; background/audio filters unchanged | closed |
| T-65-26 | Tampering | manifest `decal_sets` emit and hydrate | medium | mitigate | `imageStore.ts:196-217` `loadFromMceDecalSets` validates via `readMceDecalSets` before any write, `toMceDecalSets` emits fresh copies; `projectStore.ts:461` emits; `updateProjectPaths` leaves decal paths untouched | closed |
| T-65-27 | Tampering | `mceDecalSets.ts` reader | high | mitigate | Fail-closed reader checks exact key sets at every level, absolute paths, non-empty `color_space`, positive integer dimensions; every failure throws a named error naming label + key/path | closed |
| T-65-28 | Tampering | dual-language manifest model | medium | mitigate | `models/project.rs:41` + `types/project.ts:34` `decal_sets` with serde default/skip; `mceFieldContract.test.ts:430` pins; round-trip test proves absolute paths byte-equal | closed |
| T-65-29 | Tampering | `services/decal_conversion.rs` staged output finalize and rollback | high | mitigate | `StagedOutput.backup_path` (:419) + `restore_backup` (:469); finalize moves an existing destination to a dot-prefixed uuid `.bak` sibling (:525-532); rollback restores every backup (:579-580); backups deleted only after originals move; byte-identical restore tests | closed |
| T-65-30 | Tampering | `services/decal_conversion.rs` originals preflight and move rollback | high | mitigate | `preflight_originals_move` fails closed on duplicate basenames and existing destinations before any write; `move_file` refuses an existing destination; `move_originals` restores moved pairs in reverse and never deletes a pre-existing file | closed |
| T-65-31 | Tampering | `BackgroundAssetPickerView.tsx` conversion run holder and cancel branch | high | mitigate | `ConversionRun` held in `useRef` (:144) survives re-renders; `cancel()` flags the run, unsubscribes, clears importing, bumps `importAttemptRef` (:223); c11 re-render cancel test | closed |
| T-65-32 | Tampering | `BackgroundAssetPickerView.tsx` post-conversion refresh window | medium | mitigate | `conversionInFlight` gate (:98, :209) keeps cancel from re-issuing `cancelDecalImport`; cancelled checks after every await; c12/c13 tests | closed |
| T-65-33 | Denial of Service | `physicsPaintStudio.css` inline conversion progressbar | low | mitigate | four `.physics-paint-background-picker-progress*` CSS rules (grep count 4) plus the track wrapper in the view; c9 CSS assertions | closed |
| T-65-34 | Tampering | `physicPaintBridge.ts` importDecals loop and batch clear | high | mitigate | `outcome.error === DECAL_CONVERSION_CANCELLED_ERROR` breaks the loop (:2974); `await clearDecalConversionCancels(paths)` in finally (:2987); bridge tests cover cancel loop and throw | closed |
| T-65-35 | Tampering | `physicPaintBridge.ts` requestImageImport timeout | high | mitigate | `timeoutMs = kind === 'decal' ? 0 : 15_000` (:3179); timer armed only when `timeoutMs > 0` (:3189-3190); timeout test spies | closed |
| T-65-36 | Tampering | `commands/decal_conversion.rs` pending-cancel registry and clear command | medium | mitigate | `DecalCancelRegistry` with `pending` HashSet (:14-16); `begin_conversion` consumes a pending cancel once (:24-28); `clear_pending_cancels` removes only named pending paths (:48-50), never active flags; unit tests | closed |
| T-65-37 | Tampering | `services/decal_conversion.rs` post-finalize cancel boundary (`complete_after_finalize`, `move_originals`, `commit_staged`) | high | mitigate | `is_cancelled` re-checks in `move_originals_with` (:718, :744) restore moved pairs in reverse; `complete_after_finalize_with` re-checks cancel (:780, :801) and rolls back outputs and originals before `commit_staged`; commit is the durable point after which cancel is no longer accepted; cancel-boundary tests (:2253, :2667, :2887) | closed |
| T-65-38 | Tampering | `services/decal_conversion.rs` `move_file`, `commit_staged`, `preflight_originals_move` | medium | mitigate | `copy_file_with_cleanup` removes a partial destination on failure (:612-620); `commit_staged` retries backup removal once and returns leftovers (:596-603); `preflight_originals_move` compares basenames lowercased (:680-682); tests inject a failing copy, a directory-blocked backup removal and a case-only duplicate (:2521) | closed |
| T-65-39 | Tampering | `commands/decal_conversion.rs` batch registration and pending-cancel set | high | mitigate | `register_decal_conversion_batch` records `batch_paths` (:29); pending cancels only for registered paths (:77-78); `clear_pending_cancels` removes named paths from `pending` and `batch_paths` (:84-87); bridge registers before the loop and clears in finally; tests | closed |
| T-65-40 | Tampering | `commands/decal_conversion.rs` begin/finish exclusivity | high | mitigate | `begin_conversion` refuses an active json path or an active pack folder key with a named error (:47-49); `finish_conversion` removes only the pointer-equal flag and its folder entry (:63-70); folder key from `pack_folder_key` (:108) | closed |
| T-65-41 | Tampering | `lib/decalConversion.ts` and `lib/physicPaintBridge.ts` batch registration seam | medium | mitigate | `registerDecalConversionBatch` invokes the registered command with a copied array (`decalConversion.ts:105`); bridge awaits registration before the first conversion (:2965) and fails closed on non-ok; dead catch removed; tests assert order, copied args and error path | closed |
| T-65-42 | Tampering | `lib/physicPaintBridge.ts` decal inactivity watchdog in `requestImageImport` | medium | mitigate | `DECAL_IMPORT_PROGRESS_WATCHDOG_MS = 60_000` (:3181) armed at request start (:3204) and reset only on progress passing `isDecalConversionProgress` whose `jsonPath` is in the requested paths (:3210); expiry resolves failed `Decal conversion timed out` (:3205); finally clears timer and unlistens (:3225); image 15s timeout unchanged (:3216) | closed |
| T-65-43 | Denial of Service | `lib/physicPaintBridge.ts` `emitResult` in `installPhysicPaintImageImportListener` | medium | mitigate | awaited `emitTo` wrapped in try/catch that logs and continues (:3236-3241) to the window `CustomEvent` fallback (:3245); test rejects `emitTo` and asserts no throw and dispatched fallback | closed |
| T-65-44 | Tampering | `BackgroundAssetPickerView.tsx` and `PhysicsPaintStudio.tsx` batch registration port | medium | mitigate | picker awaits the optional `beginDecalConversionBatch` port with the json paths before creating the conversion run (:268), setting converting status or calling `importDecalPacks`; Studio's port awaits `registerDecalConversionBatch` and throws the result error on non-ok (:12292-12293); tests pin pending-registration state and Studio wiring | closed |
| T-65-45 | Tampering | `commands/decal_conversion.rs` `DecalCancelRegistry` | high | mitigate | `next_batch` assigns strictly increasing batch ids from 1 (`:22,30-32`); registration, pending cancels, cancel-in-batch and `finish_batch` (`:115`) are scoped to the owning batch; tests pin that an old batch's finish or late cancel cannot remove or cancel a new batch | closed |
| T-65-46 | Tampering | `services/decal_conversion.rs` folder identity and `physicPaintBridge.ts` folder lookup | high | mitigate | `normalize_pack_folder` (`:344`) canonicalizes when resolvable else lexical normalisation and `folder_identity_key` (`:371`) folds case only on macOS/Windows; `pack_folder_key` (`:385`), `resolve_decal_pack_folder` (`commands:231`) and `decalFolderMatchKey` (`physicPaintBridge.ts:3008`) serve exclusivity, the D-04 compare, `folder_path` and the bridge match; tests cover dot segments, symlinks and case folding | closed |
| T-65-47 | Tampering | `physicPaintBridge.ts` `requestImageImport` emitTo dispatch and Studio `importDecalPacks` cleanup | medium | mitigate | rejected `emitTo('main')` caught and mapped to `Image import request failed: ...` (`physicPaintBridge.ts:3265`) with the batch finished; Studio `importDecalPacks` finishes in `finally` and logs non-ok (`PhysicsPaintStudio.tsx:12293-12294,12309-12311`) | closed |
| T-65-48 | Tampering | `BackgroundAssetPickerView.tsx` importImages registration and dialog awaits | medium | mitigate | re-checks `open.value` and `importAttemptRef` after the `openDialog` and `beginDecalConversionBatch` awaits (`:252-288`); a late-resolved batch calls `finishDecalConversionBatch` (`:288`); close bumps the attempt token and clears importing (`:238-246`) | closed |
| T-65-49 | Denial of Service | decal progress watchdog and Rust progress emissions | medium | mitigate | encode-bracketing milestones 15/18/90/95/98 (`services/decal_conversion.rs:1168-1255`); on 60s expiry the bridge sends a batch-scoped cancel for every requested path before resolving the timeout result | closed |
| T-65-50 | Tampering | `services/decal_conversion.rs` optional opacity validation (`parse_pack`, `convert_pack_with_cancel`, `build_map_rgba`, `build_height_rgba`) | medium | mitigate | `parse_pack` takes opacity optionally (`take("opacity")` :234) while basecolor/specular/gloss/ao/normal stay `require_role` strict (:231-236) and bump-or-displacement stays required; a present opacity row still resolves, decodes and dimension-checks through the existing named-error fail-closed paths (pinned by `opacity_row_present_but_file_missing_still_fails_closed` and `rejects_opacity_dimension_mismatch_and_writes_nothing`); absence maps to a constant 255 alpha at every site (`stage_named_map` :952, `build_map_rgba` :990, `build_height_rgba` :1019) | closed |
| T-65-51 | Tampering | `services/decal_conversion.rs` output destination vs pack source path (`convert_pack_with_cancel`) | critical | mitigate | All seven destinations computed right after `output_prefix` (:1279-1285) and compared canonicalized against every source (JSON file plus resolved map paths) at :1286-1313 before the first decode (:1315) and first staging write (:1360); collision fails closed with `decal pack: output {} collides with a pack source file` (:1309); regression tests `rejects_specular_uri_colliding_with_diffuse_output` (:2017), `rejects_json_file_named_like_an_output` (:2049), `rejects_symlink_alias_colliding_with_output` (:2080) assert the named error, byte-identical `tree_snapshot` and no `original_quixel_files` | closed |

*Status: open · closed · open — below {block_on} threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

No accepted risks.

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-15 | 34 | 34 | 0 | orchestrator L1 verification (ASVS 1 short-circuit, threat register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-15

## Security Audit 2026-12-15

| Metric | Count |
|---|---|
| Threats found | 45 |
| Closed | 45 |
| Open | 0 |

## Security Audit 2026-12-15

| Metric | Count |
|---|---|
| Threats found | 57 |
| Closed | 57 |
| Open | 0 |

## Security Audit 2026-12-15

| Metric | Count |
|---|---|
| Threats found | 63 |
| Closed | 63 |
| Open | 0 |

## Security Audit 2026-12-16

| Metric | Count |
|---|---|
| Threats found | 65 |
| Closed | 65 |
| Open | 0 |

## Security Audit 2026-12-16

| Metric | Count |
|---|---|
| Threats found | 67 |
| Closed | 67 |
| Open | 0 |
