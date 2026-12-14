# Deferred items — quick 261207-hnq (out-of-scope discoveries)

Pre-existing failures found while running the full app suite for Task 3's
verify gate. Each one is proven independent of this quick (none of the files
below import anything changed here; each drift commit predates the quick's
base, 3d68be8d8). Not fixed — out of scope per the deviation scope boundary.

## app suite — pre-existing red (4 files / 5 tests)

| File | Test | Root cause | Proof |
|------|------|-----------|-------|
| `app/src/stores/aquarelleBrushCatalog.test.ts` | bundled masks payload keeps 23 | `app/src/assets/brush-tips/manifest.json` grew to 24 tips in `222a973c1`; the expectation stayed 23 (`131f684ac`) | `222a973c1` is an ancestor of the pre-quick HEAD |
| `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` | retired AQTL body (WR-12) | codec rejects its own fixture (\"point count exceeds the remaining body bytes\"); codec imports only app `scriptTimelineCodec`, no package runtime | failing pin introduced by `236a5583e` (\"add failing pins for the AQTL v5 hidden marker\") — pre-quick, app-only module graph |
| `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` | AQTL_RETIRED + genuine v3 restore (2 tests) | same codec rejection as above | same |
| `app/src/components/physic-paint/view/brushGroupMedium.test.ts` | cross-group Pen pick lands the Pen bag | Pen record `sizePx` changed 10 → 12 in `b528e6f5db` (261202-m70 follow-up); the test still expects `aquarellePaintCanonicalFromPx(10)` | `b528e6f5db` is an ancestor of the pre-quick HEAD; `brushes.ts` untouched by this quick |

Also observed once: `app/src/lib/physicPaintBridge.test.ts` timeouts under the
full-suite load on the realm import round-trip (20 s cap); it passes in
isolation and on the next full run — flaky, not a regression.

## Fresh-build note

These failures appear with a freshly built package dist (`pnpm --dir
packages/efx-watercolor run build`). This quick's package changes only ADD
exports and tuning uniforms — the manifest, brush records and script codecs
are untouched — so the failures are the pre-quick tree's own state, not an
artifact of the rebuild.

Fixed in Quick (not deferred): `app/src/components/physic-paint/roto/
physicsPaintRotoPlayScriptApplyBake.test.ts` mocked the package root without
the new `DEFAULT_SOLID_TUNING` / `SOLID_TUNING_BANDS` exports; the mock now
supplies them (commit `6c34ec2a1`, Rule 1 auto-fix).
