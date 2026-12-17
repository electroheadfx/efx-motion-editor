# Deferred items — quick 261217-s2u

Out-of-scope findings from the Task 3 full-gate run (not caused by this plan's changes).

## 1. `src/lib/projectIoFailureDialog.test.ts` — wiring pin fails on `src/main.tsx`

- **Gate:** `pnpm --filter efx-motion-editor exec vitest run`
- **Failure:** `src/lib/projectIoFailureDialog.test.ts:149` —
  `src/main.tsx carries one dialog site per console.error site`:
  `expected 4 to be 3 // Object.is equality`.
- **Cause:** commit `30b5237c4` (`fix(261217-lze): one-shot auto-color hydration
  and serialized saves (WR-01)`) added a fourth `console.error` call in
  `app/src/main.tsx:112`
  (`console.error('Failed to load auto-color preferences', loadError)`),
  without a matching failure-surface call or a pin update.
- **Pre-existing proof:** `30b5237c4` is an ancestor of the plan's ledger base
  commit `302dc9204188c06ea1f1ff52c95225424403b120`
  (`git merge-base --is-ancestor 30b5237c4 302dc9204…` succeeds); `main.tsx`
  and the test file were untouched by this plan (no diff across the plan's
  commits).
- **Disposition:** out of scope per executor scope boundary — logged, not fixed.
- **Fix when picked up:** decide whether the auto-color hydration load error
  should go through `reportLatchedIoFailure` / the failure dialog, or update the
  `['src/main.tsx', 3]` row in `projectIoFailureDialog.test.ts` to 4 plus a
  matching `failureSurfaceCalls` count.
- **Resolved 2026-12-18:** `app/src/main.tsx:112` now logs the non-critical
  preference-load failure with `console.warn` (the neighbouring startup
  loaders' idiom — `loadBrushLibrary` / `loadBuiltinBrushTips`) — the pin is
  back to 3/3 without a bogus project-IO dialog;
  `projectIoFailureDialog.test.ts` green (15/15).
