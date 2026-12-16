---
phase: 65
review: 65-REVIEW.md
titles: json
findings:
  - id: CR-11
    severity: critical
    disposition: open
    title: "Lossy q80 profile sets `alpha_compression = 0`, storing every non-opaque alpha plane raw (uncompressed)"
  - id: WR-22
    severity: warning
    disposition: open
    title: "Cancel/finish/clear commands silently skip their work on a poisoned registry mutex and still return `Ok(())`"
  - id: WR-23
    severity: warning
    disposition: open
    title: "`begin_conversion` reports a batch-membership miss as \"cancelled\", aborting the rest of the selection on a duplicate path"
  - id: WR-24
    severity: warning
    disposition: open
    title: "Already-defended-elsewhere — `clear_decal_conversion_cancels` command, `clear_pending_cancels` helper and TS export have no production callers and duplicate `finish_batch`"
  - id: IN-14
    severity: info
    disposition: open
    title: "`subscribeDecalConversionProgress` silently swallows dynamic-import and `listen` failures"
  - id: IN-15
    severity: info
    disposition: open
    title: "`select_candidate` prefers the flat-root file while `resolve_map_path` prefers the tier uri path, and the direct uri path skips the `contentLength` check"
  - id: CR-10
    severity: critical
    disposition: open
    title: "Output destination colliding with a pack source file destroys the original and returns success with a dangling map path"
  - id: CR-09
    severity: critical
    disposition: open
    title: "`output_prefix` fallback builds output paths from unvalidated `pack.id`/`resolution`, escaping the pack folder"
  - id: WR-20
    severity: warning
    disposition: open
    title: "`validate_uri` accepts Windows root-relative and drive-relative URIs, escaping the pack folder on Windows"
  - id: WR-21
    severity: warning
    disposition: open
    title: "Impossible-state guard — `build_height_rgba`'s \"missing bump or displacement\" return and `(None, None)` arm are unreachable from any caller"
  - id: WR-19
    severity: warning
    disposition: open
    title: "Impossible-state guard — orphan-batch branch in `clear_pending_cancels` cannot occur (and its doc claims a registration clear it does not perform)"
  - id: IN-13
    severity: info
    disposition: open
    title: "Stale doc comment on `cancel_decal_conversion` promises a pending cancel it never records"
  - id: IN-10
    severity: info
    disposition: open
    title: "A panic inside conversion leaks the active path and folder entries in the global registry"
  - id: WR-18
    severity: warning
    disposition: open
    title: "Second batch-scoped cancel overwrites another live batch's pending cancel for the same path"
  - id: WR-14
    severity: warning
    disposition: open
    title: "`request_cancel` early return drops a batch-scoped pending cancel when the path is active under another batch"
  - id: WR-15
    severity: warning
    disposition: open
    title: "Platform-based case folding collapses distinct folders on case-sensitive macOS/Windows volumes"
  - id: WR-16
    severity: warning
    disposition: open
    title: "WR-10 picker abort guard does not cover the post-import/refresh awaits"
  - id: WR-17
    severity: warning
    disposition: open
    title: "`folder_path` is normalized but persisted map and thumbnail paths keep the raw `pack_folder`"
  - id: IN-11
    severity: info
    disposition: open
    title: "Dead `clear_decal_conversion_cancels` machinery and stale doc comment"
  - id: IN-12
    severity: info
    disposition: open
    title: "Duplicate `finishDecalConversionBatch` on the emit-rejection path"
  - id: CR-08
    severity: critical
    disposition: open
    title: "Batch registration has no batch identity — an overlapping retry's batch is cleared or cancelled by the previous run"
  - id: WR-10
    severity: warning
    disposition: open
    title: "Cancel during the batch-registration await closes the picker but the conversion still starts and runs uncancelled"
  - id: WR-11
    severity: warning
    disposition: open
    title: "Batch registration and pending cancels leak when a decal request never reaches the main realm"
  - id: WR-12
    severity: warning
    disposition: open
    title: "Progress watchdog can expire during a healthy long lossless encode and does not cancel the conversion it abandons"
  - id: WR-13
    severity: warning
    disposition: open
    title: "Pack-folder exclusivity and existing-set lookup key on unnormalized path strings"
  - id: IN-06
    severity: info
    disposition: open
    title: "Stale `#[allow(dead_code)]` on `complete_after_finalize_with`"
  - id: IN-07
    severity: info
    disposition: open
    title: "Case-insensitive basename preflight over-rejects on case-sensitive filesystems and has Unicode gaps"
  - id: IN-08
    severity: info
    disposition: open
    title: "`restore_moved_originals` silently swallows restore failures"
  - id: IN-09
    severity: info
    disposition: open
    title: "Empty `original_quixel_files` directory is left behind on a mid-move cancel"
  - id: CR-06
    severity: critical
    disposition: open
    title: "Stale pending cancel survives the batch and silently cancels the next import of a pack"
  - id: CR-07
    severity: critical
    disposition: open
    title: "Overlapping conversions of the same pack overwrite the active cancel flag, break cancel, and interleave finalize/rollback on the same outputs"
  - id: WR-06
    severity: warning
    disposition: open
    title: "`move_file` copy fallback leaks a partial destination when `fs::copy` fails"
  - id: WR-07
    severity: warning
    disposition: open
    title: "Cancel is ignored after the post-finalize checkpoint while originals are moved and committed"
  - id: WR-08
    severity: warning
    disposition: open
    title: "Decal import request has no bounded wait and no progress watchdog; a lost or rejected result event hangs the picker in `converting` forever"
  - id: WR-09
    severity: warning
    disposition: open
    title: "Already-defended-elsewhere — unreachable `.catch` on the non-rejecting `clearDecalConversionCancels` promise"
  - id: IN-04
    severity: info
    disposition: open
    title: "`commit_staged` silently ignores backup removal failures, leaving hidden `.bak` files"
  - id: IN-05
    severity: info
    disposition: open
    title: "Duplicate-basename preflight is case-sensitive and misses collisions on case-insensitive filesystems"
  - id: CR-01
    severity: critical
    disposition: open
    title: "`activeConversion` is a plain local reset on every Studio render, so Cancel never cancels"
  - id: CR-02
    severity: critical
    disposition: open
    title: "Cancelling a multi-pack conversion does not stop queued packs and leaves the picker stuck importing"
  - id: CR-03
    severity: critical
    disposition: open
    title: "Fixed 15 s `requestImageImport` timeout aborts decal conversions that are still running"
  - id: CR-04
    severity: critical
    disposition: open
    title: "`cleanup_staged` deletes pre-existing outputs overwritten during re-conversion"
  - id: CR-05
    severity: critical
    disposition: open
    title: "Originals-move preflight misses duplicate basenames among pack sources and overwrites a user original"
  - id: WR-01
    severity: warning
    disposition: open
    title: "Per-file decal conversion errors are silently discarded when any pack succeeds"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Multi-pack progress is monotonic per run and sticks at 100% for every pack after the first"
  - id: WR-03
    severity: warning
    disposition: open
    title: "Decal identity handling is folder-only on lookup/skip and id-only on registration, dropping or returning stale sets"
  - id: WR-04
    severity: warning
    disposition: open
    title: "Windows absolute paths are rejected by the manifest reader and are inconsistent across TS/Rust folder comparisons"
  - id: WR-05
    severity: warning
    disposition: open
    title: "`importDecalPacks` replaces the child realm's entire decal-ref registry with only the current batch"
  - id: IN-01
    severity: info
    disposition: open
    title: "Decal refs produce a duplicate asset URL in `resolveReferenceSourceAssetUrls`"
  - id: IN-02
    severity: info
    disposition: open
    title: "Progress subscription silently swallows listen failures and its callback ignores disposal"
  - id: IN-03
    severity: info
    disposition: open
    title: "Library failure results are rejected by the result guard, turning named errors into a 15 s timeout (pre-existing, newly load-bearing for decal refresh)"
open: 50
total: 50
unparsed: 10
recorded: 2026-12-16T14:08:05.861Z
---

# Phase 65: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-11 | critical | open | - |
| WR-22 | warning | open | - |
| WR-23 | warning | open | - |
| WR-24 | warning | open | - |
| IN-14 | info | open | - |
| IN-15 | info | open | - |
| CR-10 | critical | open | - (not in the current review) |
| CR-09 | critical | open | - (not in the current review) |
| WR-20 | warning | open | - (not in the current review) |
| WR-21 | warning | open | - (not in the current review) |
| WR-19 | warning | open | - (not in the current review) |
| IN-13 | info | open | - (not in the current review) |
| IN-10 | info | open | - (not in the current review) |
| WR-18 | warning | open | - (not in the current review) |
| WR-14 | warning | open | - (not in the current review) |
| WR-15 | warning | open | - (not in the current review) |
| WR-16 | warning | open | - (not in the current review) |
| WR-17 | warning | open | - (not in the current review) |
| IN-11 | info | open | - (not in the current review) |
| IN-12 | info | open | - (not in the current review) |
| CR-08 | critical | open | - (not in the current review) |
| WR-10 | warning | open | - (not in the current review) |
| WR-11 | warning | open | - (not in the current review) |
| WR-12 | warning | open | - (not in the current review) |
| WR-13 | warning | open | - (not in the current review) |
| IN-06 | info | open | - (not in the current review) |
| IN-07 | info | open | - (not in the current review) |
| IN-08 | info | open | - (not in the current review) |
| IN-09 | info | open | - (not in the current review) |
| CR-06 | critical | open | - (not in the current review) |
| CR-07 | critical | open | - (not in the current review) |
| WR-06 | warning | open | - (not in the current review) |
| WR-07 | warning | open | - (not in the current review) |
| WR-08 | warning | open | - (not in the current review) |
| WR-09 | warning | open | - (not in the current review) |
| IN-04 | info | open | - (not in the current review) |
| IN-05 | info | open | - (not in the current review) |
| CR-01 | critical | open | - (not in the current review) |
| CR-02 | critical | open | - (not in the current review) |
| CR-03 | critical | open | - (not in the current review) |
| CR-04 | critical | open | - (not in the current review) |
| CR-05 | critical | open | - (not in the current review) |
| WR-01 | warning | open | - (not in the current review) |
| WR-02 | warning | open | - (not in the current review) |
| WR-03 | warning | open | - (not in the current review) |
| WR-04 | warning | open | - (not in the current review) |
| WR-05 | warning | open | - (not in the current review) |
| IN-01 | info | open | - (not in the current review) |
| IN-02 | info | open | - (not in the current review) |
| IN-03 | info | open | - (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
