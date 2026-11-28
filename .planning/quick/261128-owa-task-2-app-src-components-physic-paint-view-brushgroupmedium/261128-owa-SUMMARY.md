---
phase: 261128-owa
plan: 01
status: complete
requirements: [OWA-PEN-BAG]
files_modified:
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
commit: 275a4eb8a
gate_status: automated-ready
---

# Quick 261128-owa — the Pen pick owns its landing-bag expectation

**One-liner:** the Pen seam case in `brushGroupMedium.test.ts` now pins the Pen bag's nine medium keys and checks the acrylic record only on the nine keys that bag does not name, with the Pen pigment proven once through the colour sink.

## Problem

The Pen bag changed on 2026-11-27 (Gouache Round's shared physics with a fine-pen landing bag: eleven keys incl. `featherNoise 60` and `color '#333537'`). The seam test still applied the Gouache four-key split to a Pen pick, so the app suite failed at the batch base with `acrylic.featherNoise is the record's: expected 60 to be 20` (thrown from `expectAcrylicRecordMinusBag`, line 117, reached at the Pen case). The two-spread-write and one-id laws were fine; only the bag/record partition was stale.

## What changed (TEST-ONLY — one file)

`app/src/components/physic-paint/view/brushGroupMedium.test.ts`, three edits:

1. **Import** — added `registerAquarelleBrushDefaultsColorSink` to the `./aquarelleRecordState` import list, beside `applyAquarelleMedium`.
2. **Pen partition** (beside the untouched acrylic pair) — a comment records the store's two mappings: `applyAquarelleBrushDefaults` lands the preset's `grain` on the Granulation row (`granulation`) and its displayed `opacity` (100 = opaque) inverted on `edgeFade` (= 100 − opacity); `sizePx` lands as `size` and `color` goes to the colour sink, so neither is a `MediumParamKey`. Then:
   - `PEN_BAG_KEYS` = `granulation, load, pickup, edgeFade, dry, feather, featherNoise, featherFalloff, emboss` (nine keys, bag order after the mappings)
   - `PEN_BAG` = `granulation 25, load 100, pickup 0, edgeFade 0, dry 0, feather 100, featherNoise 60, featherFalloff 0, emboss 0`
   - `PEN_RECORD_ONLY_KEYS = MEDIUM_KEYS.filter((key) => !PEN_BAG_KEYS.includes(key))` — exactly nine: `water, flow, bleed, edge, viscosity, body, refill, wetSeconds, edgeFalloff`
   - `expectPenRecordMinusBag()` — each record-only key equals `mediumById('acrylic')!.params[key]`, message `acrylic.<key> is the record's (the Pen bag does not name it)`
   - `expectPenBag()` — each bag key equals `PEN_BAG[key]`, message `pen bag.<key>`
   - The two helpers cover all eighteen `MEDIUM_KEYS` exactly once (9 + 9), exhaustive by construction.
3. **Pen test rewrite** (`a cross-group pick of Pen lands the acrylic record then the Pen bag`):
   - **Kept**: bag-write count = 2 ("the record plus the bag, two spread writes"), id-write count = 1, `aquarelleSelectedMediumId` = `'acrylic'`, exactly one selection patch with `patch.brushId` = `'pen'`, `size` = `aquarellePaintCanonicalFromPx(10)`.
   - **Strengthened**: `expectAcrylicRecordMinusBag()` → `expectPenRecordMinusBag()`; the four loose `load`/`pickup`/`dry`/`feather` expectations → `expectPenBag()` (nine labelled bag keys); the stale Feather expectation (record's 85) is now the bag's 100.
   - **Added**: a `colors: string[]` filled by `registerAquarelleBrushDefaultsColorSink`, registered under `const unregister`, pick awaited in a `try` with `unregister()` in `finally` (the module-level sink is NOT cleared by `resetState`); final assertion `colors` toEqual `['#333537']` — exactly one delivery, because the seam applies the bag once per pick.
   - `ACRYLIC_BAG_KEYS`, `ACRYLIC_BAG`, `RECORD_ONLY_KEYS`, `expectAcrylicRecordMinusBag`, `expectAcrylicBag` and every Gouache case are untouched; the file header is untouched.

No assertion was weakened or deleted; no production or package file changed.

## Gates

| Gate | Result |
|------|--------|
| Targeted file | `pnpm --dir app exec vitest run src/components/physic-paint/view/brushGroupMedium.test.ts` → **16 passed (16), 0 failed** (base: 15 passed / 1 failed) |
| Full app suite | `pnpm --dir app exec vitest run` → Test Files **1 failed \| 467 passed \| 2 skipped (470)**; Tests **1 failed \| 9905 passed \| 1 skipped \| 96 todo (10003)** |
| Scope check | plan's node scope check → `scope OK: only the Pen seam test is modified` |
| Law preservation | two spread writes / one medium id / one selection patch / record-then-bag order / size via `aquarellePaintCanonicalFromPx(10)` all intact |
| Commit | `275a4eb8a` — exactly one file: `app/src/components/physic-paint/view/brushGroupMedium.test.ts` |

### Sibling-owned residual failure (named verbatim, not touched)

`src/components/physic-paint/engine/documentLightGesture.test.ts` — one failure at line 132 in `64-18 coalesceLightGesture > is pure: it mints a fresh id per call and never mutates its inputs`: `AssertionError: expected null not to be null`. Owned by sibling batch item **261128-owb**; the full suite is fully green once that item merges. `physicPaintBridge.test.ts` (sibling item **261128-owc**, load-sensitive) PASSED in this run; if it is red in a later run it remains sibling-owned.

Base comparison: batch base HEAD `bdbd9844` was 2 failed files / 9904 passed; this run (HEAD `1792f9bdb` + this commit) is 1 failed file / 9905 passed — the delta is exactly this item's fixed Pen case.

## Status

Automated-ready. `vitest run` only, no watch, no dev server, nothing pushed, no tree other than the one test file committed.
