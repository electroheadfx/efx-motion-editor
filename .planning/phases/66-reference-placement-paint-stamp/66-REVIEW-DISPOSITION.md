---
phase: 66
review: 66-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: open
    title: "Render-body decode readiness probe in the Studio root spins an unbounded decode/re-render loop on decode failure and decodes un-gated"
  - id: CR-02
    severity: critical
    disposition: open
    title: "Successful Paint still never refreshes the displayed key base or the repaint merge base (carry-over of prior CR-04)"
  - id: WR-01
    severity: warning
    disposition: open
    title: "Key-scoped purge unconditionally clears the shared frame serial counter when other-key same-frame strokes survive, and leaves the frame script-owned"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Unscripted Paint never re-checks script ownership after the decode/encode awaits"
  - id: CR-03
    severity: critical
    disposition: open
    title: "Post-purge failure arms claim \"nothing changed\" after irreversibly purging the script and deleting durable bases"
  - id: CR-04
    severity: critical
    disposition: open
    title: "Successful Paint never refreshes the displayed key base or the repaint merge base"
  - id: CR-05
    severity: critical
    disposition: open
    title: "Paint composes from a pre-flush key snapshot — scripted branch overwrites flushed pixels; non-scripted branch drops pending live pixels"
  - id: IN-01
    severity: info
    disposition: open
    title: "Success path leaves prior error capsule state (`applyStatus: 'error'`, `applyMessage`, `lastError`) untouched"
  - id: IN-02
    severity: info
    disposition: open
    title: "Impossible-state guard — `if (launch === null) return;` in the dialog-triggered Paint handler"
  - id: IN-03
    severity: info
    disposition: open
    title: "Scripted-key confirmation ignores availability changes while open"
open: 10
total: 10
recorded: 2026-12-16T18:23:03.543Z
---

# Phase 66: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | open | - |
| CR-02 | critical | open | - |
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| CR-03 | critical | open | - (not in the current review) |
| CR-04 | critical | open | - (not in the current review) |
| CR-05 | critical | open | - (not in the current review) |
| IN-01 | info | open | - (not in the current review) |
| IN-02 | info | open | - (not in the current review) |
| IN-03 | info | open | - (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
