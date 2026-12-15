---
phase: 65
review: 65-REVIEW.md
titles: json
findings:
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
open: 21
total: 21
recorded: 2026-12-15T13:57:02.415Z
---

# Phase 65: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-06 | critical | open | - |
| CR-07 | critical | open | - |
| WR-06 | warning | open | - |
| WR-07 | warning | open | - |
| WR-08 | warning | open | - |
| WR-09 | warning | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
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
