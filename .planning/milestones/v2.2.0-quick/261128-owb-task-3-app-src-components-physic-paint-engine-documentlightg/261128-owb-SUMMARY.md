---
phase: quick/261128-owb
plan: 01
status: complete
subsystem: physic-paint light gesture coalescer (64-18 CR-02)
tags: [test-only, light-gesture, fixture-fix, quick]
key-files:
  created: []
  modified:
    - app/src/components/physic-paint/engine/documentLightGesture.test.ts
decisions:
  - "The purity test's drag end is derived as `(DEFAULT_LIGHT.azimuth + 25) % 360` (155) instead of the literal 130: lightSignature maps an absent light and the explicit DEFAULT_LIGHT to the same 'default' signature, so a drag landing on the canonical default is the coinciding-drag null case covered by the two null tests. Production code is correct and untouched."
metrics:
  tasks: 1
  files_modified: 1
  duration: ~3 min
  completed: 2026-11-28
commits:
  - hash: 24c205ad0
    message: "test(physic-paint): derive the light-gesture purity drag end from DEFAULT_LIGHT"
---

# Quick 261128-owb: Derive the light-gesture purity drag end from DEFAULT_LIGHT

The 64-18 coalescer purity test now drags to a DEFAULT_LIGHT-derived azimuth that can never canonicalize to the pre-gesture absent light, so the gesture is a real change and `coalesceLightGesture` takes its non-null branch — production sources byte-identical.

## What changed

`app/src/components/physic-paint/engine/documentLightGesture.test.ts`, purity test
`'is pure: it mints a fresh id per call and never mutates its inputs'` only:

- Declared `const dragEndAzimuth = (DEFAULT_LIGHT.azimuth + 25) % 360;` (155) after
  `const before = ...`, with a comment stating why it is derived (absent light and explicit
  DEFAULT_LIGHT share the `'default'` signature; this test needs a real change).
- Added the fixture-invariant guard `expect(dragEndAzimuth).not.toBe(DEFAULT_LIGHT.azimuth);`
  before the drag, so a zero offset fails loudly at the guard instead of as a mysterious null.
- Replaced the drag fixture `[90, 130]` with `[90, dragEndAzimuth]` (the leading 90 kept: the
  release light is compared against the pre-gesture light, so only the landing value matters).
- Added the release-landing pin `expect(release.light!.azimuth).toBe(dragEndAzimuth);`.

Every pre-existing purity/id assertion is present verbatim and green: `expect(one).not.toBeNull()`,
`expect(two).not.toBeNull()`, the `if (!one || !two) throw` guard,
`expect(one.operationId).not.toBe(two.operationId)`, `expect(one.before).toBe(before)`,
`expect(two.before).toBe(before)`, `expect(getDocument(layerId)).toBe(release)`,
`expect(release.documentRevision).toBe(revision)`, `expect(release.light).toBe(releaseLight)`.
The other four tests and the `dragAzimuth` helper are untouched.

## Gate results

| Gate | Baseline (HEAD bdbd98444/275a4eb8a) | After |
|------|--------------------------------------|-------|
| `pnpm --dir app exec vitest run src/components/physic-paint/engine/documentLightGesture.test.ts` | 1 failed \| 4 passed (5) — `expected null not to be null` at :132 | **5 passed / 0 failed** |
| `pnpm --dir app exec tsc --noEmit` | exit 0 | **exit 0** |
| Diff scope (`git diff --name-only -- app/src`) | 0 paths | **exactly** `app/src/components/physic-paint/engine/documentLightGesture.test.ts`; 0 paths under `packages/` |
| `pnpm --dir app exec vitest run` (full app suite) | — | Test Files 1 failed \| 467 passed \| 2 skipped (470); Tests 1 failed \| 9905 passed \| 1 skipped \| 96 todo (10003) |

Production byte-identity confirmed at commit time: `git diff bdbd98444..HEAD` for
`documentLightGesture.ts`, `efxPaintStore.ts` and `physicsPaintStudioSettings.ts` is empty (0 lines).

## Full-suite residual failures (sibling-owned, unedited)

One residual failure in the full app-suite run, outside this plan's `files_modified`:

```
FAIL  src/lib/physicPaintBridge.test.ts > 63-05 brush-tip realm channels > catalog pull
      > removes its one-shot listener when no receiver answers (bounded wait)
Error: Test timed out in 20000ms.
```

Sibling-owned by 261128-owc (load-sensitive flake, as anticipated by the batch
constraints). Not edited. `src/components/physic-paint/view/brushGroupMedium.test.ts`
(sibling 261128-owa, fixed by 275a4eb8a) is green in this run, and
`documentLightGesture.test.ts` is green in the full run.

## Deviations from Plan

None - plan executed exactly as written. No auth gates. No threat flags (test-only fixture
change; no new surface).

## Commit

```
24c205ad0 test(physic-paint): derive the light-gesture purity drag end from DEFAULT_LIGHT
1 file changed, 11 insertions(+), 1 deletion(-)
```

Only `app/src/components/physic-paint/engine/documentLightGesture.test.ts` was staged (by
explicit path). No `.planning/`, `.beads/` or other artifact staged; `git status --porcelain`
shows no stray non-`.planning` changes after the commit.

## Self-Check: PASSED

- File exists: `app/src/components/physic-paint/engine/documentLightGesture.test.ts` — FOUND
- Commit exists: `24c205ad0` is HEAD — FOUND
