---
phase: "66"
slug: "reference-placement-paint-stamp"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-16"
---

# Phase 66 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 2.1.9 (app) |
| **Config file** | `app/vitest.config.ts` |
| **Quick run command** | `pnpm --filter efx-motion-editor exec vitest run <file>` |
| **Full suite command** | `pnpm --filter efx-motion-editor exec vitest run` |
| **Estimated runtime** | ~26 s full app suite; single test file 1–4 s |

---

## Sampling Rate

- **After every task commit:** Run the task's `<automated>` verify command (targeted test file(s) + `tsc --noEmit`)
- **After every plan wave:** Run `pnpm run build` and the full suite `pnpm --filter efx-motion-editor exec vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 66-01-01 | 01 | 1 | PROJ-03, PROJ-04, PROJ-05, PROJ-07, PROJ-12 | T-66-01, T-66-02, T-66-03 | Buffer lengths validated before indexing; opacity clamped to [0,1]; prefilter dims sanitized positive; draw clamped to key bounds; canonical content-revision CAS on the key write with in-flight guard | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-02-01 | 02 | 2 | PROJ-06, PROJ-04 | T-66-04, T-66-05 | Ordered disabled-reason resolver returns the exact locked strings; no raw input reaches the DOM | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-02-02 | 02 | 2 | PROJ-06, PROJ-04 | T-66-04, T-66-05 | Paint button uses the native disabled attribute + locked title from Studio-computed availability; disabled click and Cmd/Ctrl+Enter are ignored | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-03-01 | 03 | 3 | PROJ-04, PROJ-05, PROJ-07, PROJ-12 | T-66-06, T-66-07, T-66-08 | Scripted-key Paint is Cancel-first and cancelling leaves key bytes, script state and live buffers untouched | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-03-02 | 03 | 3 | PROJ-04, PROJ-05, PROJ-07, PROJ-12 | T-66-06, T-66-07, T-66-08 | Purge runs only after flush, retained-raster check and preview reload; stale or failed pre-purge guards leave both stores untouched; post-purge revision CAS | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-03-03 | 03 | 3 | PROJ-04, PROJ-05, PROJ-07, PROJ-12 | T-66-06, T-66-07, T-66-08 | Determinism/no-op identities and the no-brush contract: the reference flow never imports the tip/dab/engine pipeline | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-04-01 | 04 | 2 | PROJ-03 | T-66-09 | Ghost placement/sampler share the stamped-placement helper; no new surface, preview = render at any zoom | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-05-01 | 05 | 4 | PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12 | T-66-12 | Key-scoped purge: events anchored to another keyId survive a key-scoped purge; same-key anchored and unanchored same-frame events removed; unscoped callers unchanged; single revision bump | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-05-02 | 05 | 4 | PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12 | T-66-10, T-66-11, T-66-13 | Semantic stillValid + stillOnTrack guards across awaits, post-flush key snapshot, key-scoped purge, honest 'purged' failure copy, post-commit durable-base delete, capsule reset, non-null launch assertion | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/aquarelleRecordState.purge.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-06-01 | 06 | 5 | PROJ-04, PROJ-06, PROJ-12 | T-66-14 | referenceDecoded is a required resolver input; REFERENCE_DECODE_REASON after sourceMissing and before the cell checks; Studio derives missing/decoded from one verdict read and re-resolves the memo on the decoded flag | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-06-02 | 06 | 5 | PROJ-04, PROJ-06, PROJ-12 | T-66-15 | Scripted-key confirmation requires !paintDisabled, closes on a disabled flip, cannot be resurrected, confirmPaint early-returns, confirm button natively disabled | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-07-01 | 07 | 6 | PROJ-04, PROJ-06, PROJ-12 | T-66-16 | Decode failure latch: a failed token in _compositorDecodeFailed returns null with no re-arm and no version bump; getDecodedImageStatus is a pure ready/pending/failed read; reset and new-bytes registration clear the latch | unit | `pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-07-02 | 07 | 6 | PROJ-04, PROJ-06, PROJ-12 | T-66-16, T-66-17 | Tri-state referenceDecodeStatus: pending → REFERENCE_DECODE_REASON, failed → REFERENCE_DECODE_FAILED_REASON after sourceMissing; Studio decodes only inside a gated leaf useEffect with an idempotent probe and no render-body getDecodedImage call | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-08-01 | 08 | 7 | PROJ-04, PROJ-06, PROJ-07, PROJ-12 | T-66-18 | Key-scoped purge deletes the frame serial counter only when no same-frame non-Dry survivor remains; surviving other-key serials are untouched and the next stroke continues above them | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.purge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-08-02 | 08 | 7 | PROJ-04, PROJ-06, PROJ-07, PROJ-12 | T-66-19 | hasAquarelleScriptForKey(frame, keyId) is key-aware (unanchored or own-key strokes only); resolveFrameScriptOwner delegates to it so the handler and the key-scoped purge agree | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/frameScriptOwnership.test.ts src/components/physic-paint/view/aquarelleRecordState.purge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 66-08-03 | 08 | 7 | PROJ-04, PROJ-06, PROJ-07, PROJ-12 | T-66-20 | Paint handler re-checks script ownership after encode in both directions; a mismatch reports "The key's script changed — nothing changed." and returns before any purge, CAS write or durable-base delete | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

All 16 tasks (7 phase tasks + 9 gap-closure tasks) carry an `<automated>` verify block and every block was executed at GREEN during its plan (TDD RED→GREEN evidence recorded per plan). Plan verify commands were written with `app/`-prefixed paths; `pnpm --filter … exec` runs in `app/`, so the working invocation is the `src/...` form shown above (66-04 documented this as a Rule 3 invocation-only deviation). At validation time the full suite is green: 497 files passed / 2 skipped, 10,714 passed / 1 skipped / 96 todo; `pnpm run build` exits 0.

> **D-09 superseded (2026-12-17, `451af6bf0`):** the scripted-key Cancel-first confirmation was removed after live UAT — Paint stamps directly (script still purged per D-08). Row 66-03-01's confirmation clause, row 66-06-02 (confirmation gating) and the manual "Scripted-key Cancel-first confirmation overlay" check below are historical; the direct-Paint pins replace them.

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements — no stubs, fixtures or framework installs were needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Photo Reference dialog Paint footer button appearance and native disabled title | PROJ-04 | visual/live surface | Open Studio → Photo Reference dialog; confirm the full-width Paint footer button (Stamp icon) with the locked title in each disabled state |
| Stamped key look in the Studio canvas after Paint | PROJ-05 | visual/live surface | Place the reference, click Paint; confirm the key shows the placed source at the overlay opacity and repeated Paints accumulate |
| ~~Scripted-key Cancel-first confirmation overlay~~ (superseded — direct Paint, D-09 removed 2026-12-17) | PROJ-04 | visual/live surface | ~~Paint a scripted key; confirm the Cancel-first confirmation names the script clear and Cancel is focused first~~ — now: Paint a scripted key; it stamps immediately and the script is silently purged |
| Ghost preview = rendered stamp at any zoom | PROJ-03 | visual/live surface | Zoom in/out with the ghost visible; confirm the ghost matches the stamped result |

All automated behaviors otherwise map to passing unit tests in the Per-Task Verification Map.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none were MISSING)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (automated reconstruction from PLAN/SUMMARY artifacts; 6/6 phase requirement IDs mapped — PROJ-03, PROJ-04, PROJ-05, PROJ-06, PROJ-07, PROJ-12; 11/11 tasks carry automated verify; full suite 10,701 passed). Gap-closure audit 2026-12-16: plans 66-05 and 66-06 added 4 tasks, all COVERED (targeted 5 files / 601 tests green); 0 gaps. Gap-closure audit 2026-12-17: plans 66-07 and 66-08 added 5 tasks, all COVERED (16/16 tasks automated; full suite 497 files / 10,714 passed); 0 gaps.

## Validation Audit 2026-12-16

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
