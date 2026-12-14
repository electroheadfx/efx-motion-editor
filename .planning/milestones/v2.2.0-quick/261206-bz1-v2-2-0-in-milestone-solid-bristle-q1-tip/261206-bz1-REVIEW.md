---
phase: 261206-bz1
reviewed: 2026-12-06T08:40:44Z
depth: quick
files_reviewed: 13
files_reviewed_list:
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintBrushMenu.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/aquarellePresetSelection.test.ts
  - app/src/components/physic-paint/view/brushGroups.test.ts
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/tipLaw.mjs
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/dryMedia.test.ts
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
status: issues_found
---

# Phase 261206-bz1: Code Review Report

**Reviewed:** 2026-12-06T08:40:44Z
**Depth:** quick
**Files Reviewed:** 13
**Status:** issues_found

## Summary

Quick 261206-bz1 (Solid Bristle Q1 tip tracer, diff `49b45b9ad..53bbddce0`) adds the `bristle-solid` preset row plus its landing bag (compile-time table, `packages/efx-watercolor/src/playground/brushes.ts`), extends the dev-only probe harness (`tipLaw.mjs` `--brush`/`--texture` moved-cell operands, `run.mjs` bundled-mask byte plumbing, `probe.ts` `registerMask`, `compare.mjs` bundled namespace), and updates test pins across 8 test files.

Verified against the frozen 261203-h8x tip law: the diff touches no shader, `Engine`, `brushBridge`, or codec file — adding a table row and probe-only plumbing cannot change the render behavior of existing brushes. The moved-cell arms are genuinely exercised (the bundled `wc/` manifest → 262144-byte length check → base64 page-query → exact-length `registerMask` → `resolveMask`-driven `tipMix === 1` chain fails loudly at every hop), and the default tipLaw cell's fixed gate names and digest pinning remain intact (11/11 digest-equal default captures per the SUMMARY). The efx-watercolor engine suite is green (47 files / 1251 passed / 8 skipped).

Two warnings and four info items follow. The most actionable is WR-01: the reviewed diff updates the pin tests but leaves a red Pen-size pin in the same file, declared as pre-existing in the SUMMARY — a submitted quick that touches those pins and still ships a failing test degrades the suite's signal. WR-02 is a diagnostic mislabel in `tipLaw.mjs`: on moved cells the "shipped" arm is a live capture, but failure/waiver text still calls it the "committed pre-change baseline", which can mislead whoever debugs a future ladder run. No BLOCKERs were found.

## Warnings

### WR-01: Stale Pen size pin leaves the app suite red in a file this diff edits

**File:** `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts:402`
**Issue:** `expect(aquarelleParams.value.size).toBe(aquarellePaintCanonicalFromPx(10))` contradicts the shipped Pen bag `sizePx: 12` (`packages/efx-watercolor/src/playground/brushes.ts:734`). Running the app suite fails this test: expected `-15.405475508456291` (canonical 10 px), received `-12.750175782799811` (canonical 12 px). The regression pre-dates this quick (commit b528e6f5d changed the pins from `sizePx: 10` to `12` without updating this expectation) and is declared as a pre-existing failure in the quick's SUMMARY, but this quick edits this exact file (adds the `bristle-solid` bag to `SIX_BAGS` and re-pins sibling tests) and still ships it red. The same stale expectation exists at `app/src/components/physic-paint/view/brushGroupMedium.test.ts:454`. The header comment at line 17 ("size from 10 px") is stale for the same reason.
**Fix:**

```ts
// aquarelleBrushDefaults.test.ts:402
expect(aquarelleParams.value.size).toBe(aquarellePaintCanonicalFromPx(12));
```

Also update the file header comment (line 17) to "size from 12 px" and the matching expectation at `brushGroupMedium.test.ts:454`.

### WR-02: Moved-cell "shipped" arm is mislabelled as the committed baseline in tipLaw diagnostics

**File:** `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs:486`
**Issue:** For the default cell, the behavior cell's `shippedArm` is the committed pre-change baseline and `shippedName: 'committed pre-change baseline'` is accurate. But the harness now supports a moved cell (`--brush`/`--texture`), where line 435 sets `const shipped = nonDefaultCell ? offTextured : readShippedBaseline()` — on moved cells the behavior cell's shipped arm is the **live off capture**, not a committed baseline (the BAR-SHIPPED-DEFECT banner at lines 437-441 even prints "n/a (non-default cell)"). Yet `texturedCells` still hardcodes `shippedName: 'committed pre-change baseline'` for the behavior entry, so the failure/waiver text at lines 516, 529, 556, and 562 reports comparisons against a "committed pre-change baseline" that was never read on moved-cell runs. The comparison itself is correct (live arm vs anchored arm); only the provenance label printed to the operator is wrong, which can send a future ladder debugging session hunting for a committed capture that was not used.
**Fix:**

```js
// tipLaw.mjs:486
shippedName: nonDefaultCell ? `live ${GATE.offTextured}` : 'committed pre-change baseline',
```

## Info

### IN-01: PASS banner overclaims byte-exact flag-off identity for moved cells

**File:** `packages/efx-watercolor/probe/medium-engine/tipLaw.mjs:704`
**Issue:** The final `console.log` unconditionally prints "…flag-off identity is byte-exact", but on moved cells the committed-baseline compares are skipped (BAR-IDENTITY is gated by `if (!nonDefaultCell)` at line 665) — identity is proven only for the marker-drop compare, not against any committed capture. The PASS text therefore asserts more than was measured when `--brush`/`--texture` are used.
**Fix:** Branch the banner, e.g. `console.log(\`PASS: the anchored tip law holds on the behavior cell and every ladder rung; flag-off identity ${nonDefaultCell ? 'holds (live arms)' : 'is byte-exact'}\`)`.

### IN-02: Stale "only probe/tip-ab is registered" parenthetical in compare.mjs

**File:** `packages/efx-watercolor/probe/medium-engine/compare.mjs:1415`
**Issue:** The unknown-texture failure message still says `(only "probe/tip-ab" is registered — an unknown id must fall back)`, but the page can now also register bundled `wc/*` masks via the `BUNDLED_TIP_PREFIX` branch directly above. The failure condition itself is still right (this branch is only reached for ids that are neither `probe/tip-ab` nor `wc/`), but the parenthetical contradicts the surrounding code.
**Fix:** Change the parenthetical to `(only "probe/tip-ab" and the bundled "wc/" masks are registered — an unknown id must fall back)`.

### IN-03: `SIX_BAGS` constant name is stale after the seventh bag

**File:** `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts:104` (and `packages/efx-watercolor/src/playground/brushes.test.ts:495`)
**Issue:** Both `SIX_BAGS` constants now hold seven entries (the six original acrylic bags plus `bristle-solid`), while the surrounding test titles already say "seven". The constant name now lies about its own size, inviting a future maintenance slip when an eighth bag lands.
**Fix:** Rename to `ACRYLIC_BAGS` (or `RESPONSE_BAGS`) in both files and update the two iteration sites (`aquarelleBrushDefaults.test.ts:347`, `brushes.test.ts:625`).

### IN-04: Solid Bristle has no painted swatch while its seven Medium siblings do

**File:** `app/src/components/physic-paint/view/brushResponseThumbAssets.ts:4` (map at lines 22-30)
**Issue:** `BRUSH_RESPONSE_THUMB_BY_PRESET` maps the seven pre-existing Medium responses to artist-painted `.webp` swatches, but has no entry for `bristle-solid`, so the new row's thumb falls back to the procedural canvas renderer — a visual inconsistency within the same group. The doc comment at line 4 ("The seven Medium (acrylic) factory responses use the swatches") is also stale now that the group has eight responses. The file is outside the diff, so this may be a deliberate deferral until a painted asset exists; it was not declared either way in the SUMMARY.
**Fix:** Either add a `bristle-solid` swatch crop and update the comment to "The eight Medium (acrylic) factory responses", or add a one-line comment in the map noting the canvas fallback is intentional pending the painted asset.

---

_Reviewed: 2026-12-06T08:40:44Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
