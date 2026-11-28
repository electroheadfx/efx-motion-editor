---
phase: 261128-ow9
plan: 01
status: complete
type: execute
wave: 1
subsystem: efx-watercolor
tags: [test, dry-media, brush-presets, shader-pins]
requires:
  - "brushes.ts ACRYLIC_RESPONSE_PHYSICS — Pen 1B shares Gouache Round's physics record (artist's ruling 2026-11-27, roughness 0.4)"
provides:
  - "dryMedia.test.ts DRY_IDS = ['bristle-round', 'pen'] — the preset-table order of the two dry responses"
  - "replay pin (roughness > 0, stampJitter === 0, two buildBrush passthroughs) evaluated per dry id"
affects:
  - packages/efx-watercolor/src/playground/dryMedia.test.ts
tech-stack:
  added: []
  patterns: ["test realigns to the shipped preset table; assertions only strengthened (per-id loop), never weakened"]
key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/dryMedia.test.ts
decisions:
  - "DRY_IDS lists both shared-physics responses in table order; toEqual on the filtered id list keeps order part of the law"
  - "Comment-only refresh of the header, DRY_IDS comment, test title and stampJitter comment; the three stampFS pins and the third it block stay byte-identical"
metrics:
  duration: "~1 min"
  tasks: 2
  files: 1
  completed: 2026-11-28
actuals:
  tokens: 749
  tasks: 2
  commits: 1
commits: 1
plan_head_before: bdbd984446a4c757f19b72e753cb74203da2fca7
plan_head_after: 1792f9bdb0a7c4e15534fe30e00930c2bffaeb0d
---

# Quick 261128-ow9 Plan 01: Dry media stamp law shared with Pen 1B Summary

## Outcome

The dry-media stamp-law test now matches the shipped preset table: `DRY_IDS` is `['bristle-round', 'pen']`, the stale "one surviving bristle response" wording is gone from every comment and the second test's title, and the `buildBrush` replay pin evaluates its four facts for both dry ids. The source (`brushes.ts`) was already correct and untouched — the test was the stale side of the RED pair.

## Results

- Targeted gate: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/dryMedia.test.ts` → **3/3 passed** (baseline at HEAD `bdbd98444`: 1 passed / 2 failed).
- Full package gate: `pnpm --dir packages/efx-watercolor exec vitest run` → **44 files passed, 1176 passed / 8 skipped, 0 failed** (baseline: 1174 passed / 2 failed / 8 skipped — matches the plan's expected totals exactly).
- Structure gates (final file): `DRY_IDS` literal exact (grep -F hit), `expect(stampFS).toContain` count **3** (>= 3), `expect(` count **10** (>= 10, same as HEAD — no assertion deleted).
- Scope audit: `git status --porcelain` showed the test file as the only modified tracked file; no change under `app/` and none in `brushes.ts`, `shaders.ts`, `aquarelleRecordState.ts`, `documentLightGesture.ts`, `physicPaintBridge.ts`. Untracked `.planning/` orchestrator artifacts were left alone.

## Edits Made

All edits in `packages/efx-watercolor/src/playground/dryMedia.test.ts` only:

1. Header block — kept the Phase 64 (MED-29) history sentence; replaced the single-response clause with the current law: quick 261124-iq9 retires all but the acrylic family, and the 2026-11-27 ruling makes Pen 1B a derivative of Gouache Round sharing `ACRYLIC_RESPONSE_PHYSICS` (roughness 0.4), so the dry path covers the TWO surviving bristle responses while the smooth-path law still covers the eleven watercolour presets.
2. `DRY_IDS` comment — now plural, names the two surviving dry-bristle responses and the shared `ACRYLIC_RESPONSE_PHYSICS` source of their roughness.
3. `DRY_IDS` — `['bristle-round', 'pen']` (table order; `toEqual` keeps order part of the law).
4. Second `it` title — "only the dry-bristle responses opt into the dry path, and buildBrush keeps the fields for replay".
5. Replay-pin comment — keeps the quick 261124-iq9 attribution and the "no surviving preset declares stampJitter > 0" fact; states both Medium responses spread `ACRYLIC_RESPONSE_PHYSICS` and inherit base jitter 0; notes the shader's jitter SUPPORT stays pinned above.
6. Replay pin — now a loop over `DRY_IDS`: per id, finds the preset (non-null assertion as before), builds the brush once into a local, and asserts the same four facts (`preset.roughness > 0`, `preset.stampJitter === 0`, `brush.roughness === preset.roughness`, `brush.stampJitter === preset.stampJitter`).

The first `it` block (three `stampFS` pins: the `uniform float uRough, uJitter;` declaration, the sharp `mix(...)` line, the rotated-tip `uv` line) and the third `it` block are byte-identical to HEAD.

## Deviations from Plan

None — plan executed exactly as written. No Rule 1-4 deviations.

## Auth Gates

None.

## Known Stubs

None.

## Threat Flags

None — test-only pin edit; no new surface (matches the plan's threat register, all mitigations held: positive structure gates + explicit-path staging verified with `git show --stat`).

## Commits

- `1792f9bdb` — `test(261128-ow9-01): share the dry media stamp law with Pen 1B` (1 file, +21/−16)

Nothing pushed. SUMMARY not staged.

## Self-Check: PASSED

- `packages/efx-watercolor/src/playground/dryMedia.test.ts` — FOUND (modified, committed in `1792f9bdb`)
- Commit `1792f9bdb` — FOUND on HEAD; `git show --name-only` lists exactly the one test file
