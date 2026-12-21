# Deferred Items — 261221-fte

Out-of-scope discoveries, not fixed (scope boundary). None are touched by this
quick's diff (zero diff between `35446e69a` and `73f279d99` for the files and
their sources below); they fail identically without this plan's changes.

## Pre-existing app vitest failures (unrelated files)

- **`app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`** —
  8 failed: `TypeError: scratchCtx.getImageData is not a function` at
  `src/components/physic-paint/view/PhysicsPaintReferenceGhost.ts:119`
  (`drawReferenceGhost`; also line 230 `scratchCtx.createImageData`).
- **`app/src/lib/projectIoFailureDialog.test.ts`** — 1 failed: wiring pin
  "autoSave.ts reports a latched failure at BOTH save call sites and clears the
  latch on a recorded save" — `AssertionError: expected 1 to be 2` (only one
  `reportLatchedIoFailure` call site exists in `src/lib/autoSave.ts`).
  (Also logs `Failed to show the project IO failure dialog: Error:
  window.__TAURI_INTERNALS__.invoke is not a function` in the jsdom env.)
- **`app/src/components/physic-paint/view/physicPaintBridge.test.ts`** —
  flaky timeout observed during one full app-suite run.

Reproduce (HEAD):

```bash
pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts src/lib/projectIoFailureDialog.test.ts
# Test Files 2 failed (2) | Tests 9 failed | 23 passed (32)
```
