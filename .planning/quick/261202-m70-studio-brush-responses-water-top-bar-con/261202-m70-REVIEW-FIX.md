---
phase: 261202-m70
fixed_at: 2026-12-02T17:31:00Z
review_path: .planning/quick/261202-m70-studio-brush-responses-water-top-bar-con/261202-m70-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 261202-m70: Code Review Fix Report

**Fixed at:** 2026-12-02T17:31:00Z
**Source review:** `.planning/quick/261202-m70-studio-brush-responses-water-top-bar-con/261202-m70-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (CR-01, WR-01, WR-02, IN-01, IN-02)
- Fixed: 5
- Skipped: 0

**Environment:** `workflow.use_worktrees` is `false`, so every fix was applied and committed in the main checkout on `dev` (no isolated worktree was created). All verification runs below are reproducible from this tree.

## Fixed Issues

### CR-01: `ipcBrushResponsesScan` reads `.entries` off a bare array

**Files modified:** `app/src/lib/ipc.ts`, `app/src/lib/brushResponsesHome.test.ts` (new), `app/src/stores/aquarelleBrushResponses.test.ts`
**Commit:** `4daa931ff`
**Applied fix:** `ipcBrushResponsesScan` now consumes the bare `Vec<BrushResponseEntry>` the Rust command resolves with; the phantom `BrushResponsesScanResult` envelope type was deleted. The source-string pin over `brushResponsesHome.ts` was replaced by a behavioral suite that mocks `invoke` with the production shape and proves `loadBrushResponses()` populates the store (revision bump included), plus failure and merge-answer coverage.

### WR-01: Mutation responses echoed semantically-invalid catalog rows

**Files modified:** `app/src-tauri/src/commands/brush_responses.rs`
**Commit:** `86a83c84a`
**Applied fix:** Added `retain_valid_unique_entries` (drop every row failing `valid_entry`, keep the first of each id) and applied it centrally in `read_catalog`, so every mutation answer — and every rewrite — stays within the lenient scan's row set while refusals still leave the file byte-identical. The lenient scan now reuses the same helper. New Rust tests pin save/rename/delete/merge answers against a catalog holding a parseable-but-invalid row and a duplicate id, and prove a zero-import merge rewrites nothing.

### WR-02: Rust counted name length in Unicode scalars, the renderer in UTF-16 units

**Files modified:** `app/src/types/physicPaint.ts`, `app/src/stores/aquarelleBrushResponses.ts`, `app/src/components/physic-paint/view/AquarelleUserResponseDialog.tsx`, `app/src-tauri/src/commands/brush_responses.rs`, `app/src/lib/physicPaintBridge.test.ts`, `app/src/stores/aquarelleBrushResponses.test.ts`, `app/src/components/physic-paint/view/AquarelleUserResponses.test.ts`
**Commit:** `e10db8842`
**Applied fix:** The wire guard, the store's payload filter and the store's save/rename refusals now count code points (`[...name].length`) against one exported `SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS` constant, matching Rust's `chars().count()`. Save/rename refuse an overlong name locally (no mutation sent), and the dialog input carries the same `maxLength`. Rust + TS tests pin the 40-emoji name Rust suffixes (` 2` yields 42 code points / 82 UTF-16 units) as renderer-valid, and 81 code points as refused.

### IN-01: Save dialog's custom-texture gate used `peek()` in the render body

**Files modified:** `app/src/components/physic-paint/view/AquarelleUserResponseDialog.tsx`, `app/src/components/physic-paint/view/AquarelleUserResponses.test.ts`
**Commit:** `582b77a23`
**Applied fix:** The visual gate now reads `aquarelleSelectedTextureId.value` (narrow subscription) so the hint/disabled state cannot lag a texture change; `confirm` keeps its fresh `peek()` re-check and still fails closed. A source pin covers the render-body read and the behavioral re-check.

### IN-02: `applyBrushResponsesPayload` doc comment contradicted its code

**Files modified:** `app/src/stores/aquarelleBrushResponses.ts`
**Commit:** `670f5126c`
**Applied fix:** Comment-only correction: the production hook's strict `isPhysicPaintBrushResponsesPayload` guard refuses whole payloads first; the function's per-entry filtering only matters for direct/defensive callers. No behavior change.

## Skipped Issues

None — all five findings were fixed.

## Verification (run mode, main checkout)

- `pnpm --dir app exec vitest run src/lib/brushResponsesHome.test.ts src/stores/aquarelleBrushResponses.test.ts` — 2 files, 29 tests passed (CR-01 regression included).
- `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` — 28 passed, 0 failed (WR-01 + WR-02 Rust tests included).
- `pnpm --dir app exec vitest run src/lib/physicPaintBridge.test.ts src/stores/aquarelleBrushResponses.test.ts src/components/physic-paint/view/AquarelleUserResponses.test.ts src/lib/brushResponsesHome.test.ts` — 4 files, 237 passed, 1 skipped.
- `pnpm --dir app run typecheck` — clean.
- `pnpm --dir app exec vitest run` (full app suite) — 481 files passed, 2 skipped; 10,225 tests passed, 1 skipped, 96 todo; 0 failed.
- `cargo test --manifest-path app/src-tauri/Cargo.toml` (full Rust suite) — 194 lib + 20 + 39 + 4 + 21 passed, 0 failed.
- `pnpm --dir packages/efx-watercolor exec vitest run` — 47 files, 1,239 passed, 8 skipped.

**Scope:** the five fix commits touch only files in the quick-task diff plus the new `app/src/lib/brushResponsesHome.test.ts`; no paint-engine, shader, deposit/compositing or recorded-stroke file changed. No dev server was started.

---

_Fixed: 2026-12-02T17:31:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
