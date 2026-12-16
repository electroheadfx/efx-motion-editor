---
phase: "65"
slug: "reference-source-import-megascans-decal-conversion"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-15"
---

# Phase 65 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 2.1.9 (app) + cargo test (Rust, `app/src-tauri`) |
| **Config file** | `app/vitest.config.ts` |
| **Quick run command** | `pnpm --filter efx-motion-editor exec vitest run <file>` |
| **Full suite command** | `pnpm --filter efx-motion-editor exec vitest run` |
| **Estimated runtime** | ~3 min full app suite (collect + run); single test file 3–5 s; `cargo test … decal` ~55 s |

---

## Sampling Rate

- **After every task commit:** Run the task's `<automated>` verify command (targeted test file + `tsc --noEmit`, or `cargo test … decal_conversion`)
- **After every plan wave:** Run `pnpm run build` and the full suite `pnpm --filter efx-motion-editor exec vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 55 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 65-01-01 | 01 | 1 | PROJ-02, PROJ-11 | T-65-01, T-65-02, T-65-04, T-65-05 | Fail-closed pack parse; webp mime arm; dual-language wire types; atomic temp+rename outputs | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-02-01 | 02 | 2 | PROJ-02 | — | N/A | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-02-02 | 02 | 2 | PROJ-02 | — | N/A | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-02-03 | 02 | 2 | PROJ-02 | — | N/A | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-03-01 | 03 | 4 | PROJ-01, PROJ-02 | T-65-11, T-65-14 | Single-select Confirm; json only from the reference picker; PNG/JPEG route unchanged | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-03-02 | 03 | 4 | PROJ-01, PROJ-02 | T-65-12, T-65-13 | Progress filtered to active json paths; atomic cancel; URLs only from manifest paths | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-03-03 | 03 | 4 | PROJ-01, PROJ-02 | T-65-13, T-65-15 | Tile and source facts derive only from validated manifest/library payloads | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-04-01 | 04 | 4 | PROJ-11, PROJ-02 | T-65-16, T-65-17, T-65-18 | Fail-closed reader; wire-guard decalRefs; no arbitrary path fallback | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.test.ts src/stores/physicPaintStore.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-04-02 | 04 | 4 | PROJ-11, PROJ-02 | T-65-19, T-65-20 | Absolute decal paths untouched by updateProjectPaths; efxasset roots unchanged | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets && pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts src/lib/mceDecalSets.test.ts src/stores/projectStore.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-05-01 | 05 | 2 | PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/types/physicPaint.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-05-02 | 05 | 2 | PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts src/components/physic-paint/bridge/physicsPaintBridgeTransport.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-06-01 | 06 | 3 | PROJ-01, PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/stores/physicPaintStore.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-06-02 | 06 | 3 | PROJ-01, PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-06-03 | 06 | 3 | PROJ-01, PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/stores/projectStore.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-07-01 | 07 | 2 | PROJ-02, PROJ-11 | — | N/A | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_sets && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-07-02 | 07 | 2 | PROJ-02, PROJ-11 | — | N/A | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/mceDecalSets.test.ts src/lib/mceFieldContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-08-01 | 08 | 3 | PROJ-02, PROJ-11 | T-65-29 | Backup-aware rollback restores pre-existing outputs; commit deletes backups | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-08-02 | 08 | 3 | PROJ-02, PROJ-11 | T-65-30 | Duplicate-basename fail-closed preflight; non-destructive originals move | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-09-01 | 09 | 5 | PROJ-01, PROJ-02 | T-65-31, T-65-32 | Render-stable run holder; refresh-window cancel; attempt-token isolation | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-09-02 | 09 | 5 | PROJ-02 | T-65-33 | Progressbar track, fill and text styled; track wrapper | unit | `test "$(grep -cE '^\.physics-paint-background-picker-progress(-track|-fill|-text)? \{' app/src/components/physic-paint/physicsPaintStudio.css)" -ge 4 && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-10-01 | 10 | 4 | PROJ-02 | T-65-36 | Pending cancel consumed once; clear removes only pending, never active | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-10-02 | 10 | 4 | PROJ-01, PROJ-02 | T-65-34, T-65-35 | Bridge loop breaks on cancel; batch clear in finally; kind-aware timeout | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-11-01 | 11 | 5 | PROJ-02, PROJ-11 | T-65-37 | Cancel re-checked across move_originals and before commit_staged; reverse-restore on cancel; commit is durable | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-11-02 | 11 | 5 | PROJ-02, PROJ-11 | T-65-38 | Copy fallback removes partial destination; backup leftovers reported; case-folded duplicate preflight | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-12-01 | 12 | 6 | PROJ-01, PROJ-02 | T-65-39, T-65-40 | Pending cancels scoped to registered batch; path and folder exclusivity; identity-checked finish | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-12-02 | 12 | 6 | PROJ-01, PROJ-02 | T-65-41 | Register-before-convert with copied array; fail-closed non-ok; dead catch removed | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-13-01 | 13 | 7 | PROJ-01, PROJ-02 | T-65-42 | 60s inactivity watchdog reset only by valid progress for requested path; finally clears timer and listeners | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-13-02 | 13 | 7 | PROJ-01, PROJ-02 | T-65-43 | emitTo wrapped in try/catch; window fallback still dispatched | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-14-01 | 14 | 7 | PROJ-01, PROJ-02 | T-65-44 | Picker awaits registration before converting; Studio port throws on non-ok | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-15-01 | 15 | 8 | PROJ-01, PROJ-02, PROJ-11 | T-65-45, T-65-46, T-65-49 | Batch-scoped cancel registry, normalized pack-folder identity and encode progress milestones | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-15-02 | 15 | 8 | PROJ-01, PROJ-02, PROJ-11 | T-65-46, T-65-47, T-65-49 | Batch-id seams, guarded emitTo dispatch, timeout cancel and normalized folder lookup | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/decalConversion.test.ts src/lib/physicPaintBridge.test.ts src/types/physicPaint.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-15-03 | 15 | 8 | PROJ-01, PROJ-02, PROJ-11 | T-65-47, T-65-48 | Picker registration-abort guard, Studio batch-id ports and finally finish | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/BackgroundAssetPickerView.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 65-16-01 | 16 | 9 | PROJ-01, PROJ-02 | T-65-50 | Optional opacity role; absent = constant 255 opaque mask across Diffuse, named maps and Height; full-pixel displacement normalisation; present-but-broken opacity still fails closed | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |
| 65-16-02 | 16 | 9 | PROJ-01 | — | N/A | other | `grep -qF "opacity map is optional" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md && grep -qF "G-65-4" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md && ! grep -qF "six PBR maps (basecolor, specular, gloss, opacity, ao, normal) are strict" .planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md` | ✅ | ✅ green |
| 65-17-01 | 17 | 10 | PROJ-02 | T-65-51 | Canonicalized output-destination-vs-source collision guard fails closed before first decode/staging write; named collision error; byte-identical pack tree on collision | unit | `cargo test --manifest-path app/src-tauri/Cargo.toml decal_conversion && cargo check --manifest-path app/src-tauri/Cargo.toml` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

All 35 tasks carry an `<automated>` verify block. Every block was executed at GREEN during its plan; at validation time the phase-65 test files run green (11 files / 1111 passed) and `cargo test … decal` runs green (36 passed), and the three gap-closure plans ran their suites green (cargo decal_conversion 45→51 passed; BackgroundAssetPickerView 53 passed; decalConversion + physicPaintBridge 216 passed, 1 skipped; full suite 10,569 passed), and the final gap-closure plans 11–14 ran green (cargo decal_conversion 65 passed; full suite 10,577 passed), and gap-closure plan 15 ran green (cargo decal_conversion 79 passed; Task 2 vitest files 297 passed, 1 skipped; Task 3 vitest files 533 passed; `tsc --noEmit` exit 0; full suite 10,586 passed on the post-merge rerun), and gap-closure plan 16 ran green (cargo decal_conversion 85 passed, 0 failed; `cargo check` exit 0; Task 2 grep verify exit 0; full suite 494 files / 10,586 passed, 1 skipped, 96 todo on the post-merge gate), and gap-closure plan 17 ran green (cargo decal_conversion 89 passed, 0 failed, 207 filtered out; `cargo check` exit 0; 3 new collision regression tests; full suite 494 files / 10,586 passed, 1 skipped, 96 todo on the post-merge gate).

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements — no stubs, fixtures or framework installs were needed.

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none were MISSING)
- [x] No watch-mode flags
- [x] Feedback latency < 55s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-16 (automated reconstruction from PLAN/SUMMARY artifacts; 3/3 requirement IDs mapped, 35/35 tasks carry automated verify, all phase-65 test files and cargo decal suites green)

## Validation Audit 2026-12-15

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
