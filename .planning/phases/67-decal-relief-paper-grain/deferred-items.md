# Phase 67 Deferred Items

## Deferred Items

### efxPaintPersistenceMultiTrackRoundTrip.test.ts photoReference round-trip equality fails until the store newTrack literal carries reliefDepth (67-10 scope)
- **Status:** resolved (67-10 Task 1, commit `3783a3b91`; `src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts` 3 passed)
- **File:** app/src/stores/efxPaintPersistenceMultiTrackRoundTrip.test.ts
- **Found during:** 67-09 post-task ripple sanity check (after Task 1 added the required `reliefDepth` field to `PhotoReferenceTrack`)
- **Owner:** 67-10 Task 1 — adds `reliefDepth: 1` to the `setPhotoReferenceSource` frozen `newTrack` literal in `app/src/stores/efxPaintStore.ts`
- **Issue:** the test `photo reference track survives serialize → parse → hydrate with all six fields intact and idempotent` asserts `expect(parsed.photoReference).toEqual(preSave)` where `preSave` comes from `getDocument('layer-L')?.photoReference` built by `setPhotoReferenceSource`. The parser now returns `reliefDepth: 1` (the legacy default), while the store's `newTrack` literal in `app/src/stores/efxPaintStore.ts` does not carry `reliefDepth` yet, so the `toEqual` at line 174 fails on the extra `reliefDepth: 1` key.
- **Resolution:** 67-10 Task 1 adds `reliefDepth: 1,` to the `newTrack` literal in `app/src/stores/efxPaintStore.ts`; the test then passes with no change to the test itself. Not fixed in 67-09: `efxPaintStore.ts` is outside this plan's files and owned by 67-10.
