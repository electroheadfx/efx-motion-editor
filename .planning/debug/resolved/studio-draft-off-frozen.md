---
status: resolved
trigger: |
  Studio Draft toggle: OFF leaves the watercolor render frozen

  Symptom (artist, live): in the Studio Move/Edit stroke sheet (Watercolor), toggle
  Draft ON, edit, toggle Draft back OFF -> no re-render; the committed sheet stays
  hidden/frozen. Regression: it worked before.

  Known chain (do not re-derive): the OFF click routes to bundle.settleDraft() ->
  settleDraftScript() (PhysicsPaintStudio.tsx:5815). It no-ops only when Draft is
  OFF and pixels are clean; it REFUSES (Draft stays ON, sheet stays hidden) on
  wireframeMode or a busy gate (physical lock / applying / mutationLocked /
  script-edit in flight), publishing DRAFT_SETTLE_BUSY_MESSAGE or
  WIREFRAME_SETTLE_REFUSED_MESSAGE; a failed apply publishes an error and leaves
  Draft ON. Switch reads draftMode and is disabled while wireframe is on.

  Reproduce with the artist and record BEFORE touching code: (a) does the switch
  stay ON or flip OFF, (b) any status-capsule message, (c) rail Wireframe toggle
  (VectorSquare) state, (d) does frame navigation / sheet close / play re-render?
  Root-cause the refusal or the re-apply (applyAquarelleTimeline) first; fix with
  one pinned regression test; live Studio UAT on the actual toggle.
created: 2026-12-10
updated: 2026-12-10
goal: find_and_fix
resolved: 2026-12-10
---

# Debug Session: studio-draft-off-frozen

DATA_START

## Symptoms

### Expected behavior

Toggling Draft OFF in the Studio Move/Edit stroke sheet (Watercolor) settles the draft script and re-renders the committed aquarelle sheet. The switch position always reflects the real draft state.

### Actual behavior

Regression (worked before). Two distinct failure signatures observed live by the artist (2026-12-10):

1. **Frozen render:** Draft ON, edit, Draft OFF -> no re-render; the committed sheet stays hidden/frozen.
2. **State/UI desync (artist-suspected signal/render issue):**
   - After several ON/OFF cycles, the render stops arriving (switch stays OFF).
   - OR: Draft is ON, switch OFF -> the render DOES arrive BUT the switch stays ON and the preview behaves as if Draft is still off ("it does the inverse of the draft").
   - Sometimes the very first paint after opening does not work.
   - Sometimes Draft is ON and the switch cannot be turned back OFF at all.

### Error messages (verbatim, artist-reported)

- `Apply Script could not paint the aquarelle wash.: publish publish-write-refused`
- `Frame change is busy - try again.` — appears when clicking another frame while Draft is ON.

### Timeline

Regression: it worked before; failure observed live 2026-12-10 in the running app. Exact regression commit/when unknown.

### Reproduction

1. Open Studio Move/Edit stroke sheet on a Watercolor layer.
2. Toggle Draft ON.
3. Edit (stroke script / move / etc.).
4. Toggle Draft OFF -> render frozen (or desync signature above). Repeat ON/OFF several times.
5. Also try: while Draft is ON, click another frame -> "Frame change is busy - try again."

### Artist live observations recorded BEFORE code changes (2026-12-10)

- (a) Switch state: **inconsistent** — first time often works; after several ON/OFF cycles either the render never arrives (switch OFF) or the render arrives while the switch stays ON (inverse apparent behavior). Artist suspects a state/signal render issue.
- (b) Status capsule: **two messages seen** — `Apply Script could not paint the aquarelle wash.: publish publish-write-refused` (apply failure), and `Frame change is busy - try again.` (busy gate, when changing frame with Draft ON).
- (c) Rail Wireframe toggle (VectorSquare): **not definitively recorded** — artist reported confusion/inverse toggle behavior instead. Verify VectorSquare state during live repro; check `wireframeMode` at settle time.
- (d) Recovery: **switching to the Brush tool re-renders the sheet** (only confirmed recovery). Frame navigation / sheet close / play recovery NOT confirmed.

## Known chain (DO NOT re-derive — start from here)

- OFF click routes to `bundle.settleDraft()` -> `settleDraftScript()` (`PhysicsPaintStudio.tsx:5815`).
- No-ops ONLY when Draft is OFF and pixels are clean.
- REFUSES (Draft stays ON, sheet stays hidden) on `wireframeMode` or a busy gate (physical lock / applying / `mutationLocked` / script-edit in flight) — publishes `DRAFT_SETTLE_BUSY_MESSAGE` or `WIREFRAME_SETTLE_REFUSED_MESSAGE`.
- A failed apply publishes an error and leaves Draft ON.
- The switch reads `draftMode` and is disabled while wireframe is ON.

User-directed root-cause priorities, in order:
1. The REFUSAL path (wireframe / busy gates) — why a gate stays latched across ON/OFF cycles.
2. The RE-APPLY path (`applyAquarelleTimeline`) — the `publish-write-refused` failure.
3. The state/UI desync signature (render arrives but `draftMode`/switch do not settle) — possible signal/render staleness.

## Prior-session context (consult, do not assume)

- `.planning/debug/studio-blend-off-corruption.md` — publish/channel family: stale gates, `publish` rejects, reference-only record equality (`payloadContentEqual` fix). The `publish publish-write-refused` message may share the publication-lock/channel root.
- `.planning/debug/studio-track-physical-edits.md` — physical edit coordinator / locks.
- `.planning/debug/phase-36-13-toggle-refresh.md` — prior toggle/refresh desync.
- Sheet/paint parity laws: `efx-paint-parity-cache` skill (live = committed, bake path) and `efx-studio-paint` router — load before touching the paint render path.

## Guardrails (hard constraints)

- This is a Tauri/cross-webview live path: **live or on-disk evidence is the verdict; unit probes alone are not admissible.**
- Root-cause the refusal or the re-apply FIRST; ONE root cause, ONE fix.
- Fix live behavior first, then **one pinned regression test**.
- Live Studio UAT on the actual Draft toggle before close.
- User runs the app (do not start the server). `vitest run` only, never watch.
- Record the Wireframe (VectorSquare) state and capsule message during the next live repro.

## Current Focus

- status: RESOLVED 2026-12-10 — live Studio UAT confirmed by the user; session archived.
- confirmed: route `changed:false` no-op mapping fixed (useRotoFramePersistenceCoordinator.ts:183); pinned regression test green; Draft OFF settles and re-renders across repeated ON/OFF cycles live.
- next_action: none — closed. Follow-ups (if any) recorded in Resolution.follow_ups.
- reasoning_checkpoint:
    hypothesis: "routeRotoPhysicalPaintFrame maps the store's benign no-op `{ok:true, changed:false}` (payload content-identical to committed) into `{ok:false, reason:'lease-or-settlement-rejected'}`, so settleDraftScript's re-bake publish always fails on an unchanged payload, leaving Draft ON and the committed sheet hidden."
    confirming_evidence:
      - "Live capture /tmp/efx-aquarelle-render-split.json: 9 identical-bake settles; first route ok, all 8 retries refused with revision unchanged — pins the refusal to the synchronous content-token no-op."
      - "physicPaintStore.ts:5965 returns {ok:true, changed:false, contentRevision} on nextRevision===currentRevision; parent-side applyCanvas (4570-4575) treats !changed as success — the route is the only consumer converting it to rejection."
      - "Pinned test RED reproduced exactly: received {ok:false, reason:'lease-or-settlement-rejected'}, expected {ok:true, kind:'ordinary-key', contentRevision:'rev-1'}."
    falsification_test: "If, with the fix applied, the pinned test still fails OR any consumer contract test (upsertCachedFrame callers) regresses, the hypothesis is wrong."
    fix_rationale: "All upsertCachedFrame callers want the same end state — content present exactly once. An unchanged payload already achieves it, so refuse only on !update.ok. This is the root cause (no-op semantics), not a symptom patch."
    blind_spots: "Live cross-webview behavior (sheet adoption, cache eye) not observable in unit tests; the busy-gate refusals (wireframe/mutationLocked) are separate paths not exercised here but were NOT the observed failure signature."
    candidate_causes:
      - "code: route treats changed:false as rejection (confirmed, this fix)"
      - "config: none found (no consumer pattern-matches the reason string)"
      - "environment: cross-webview latency would be async — impossible synchronously here"
      - "data: identical bake bytes confirmed the no-op input, not an independent cause"
    and_gate: "no — the no-op refusal alone explains every observed signature (permanent retry failure, inverse switch, apply-failure message); no independent second condition required."
- specialist_hint: typescript
- tdd_checkpoint:
    test_file: app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts
    test_name: "Phase 43.2 production Paint target routing > accepts an ordinary real key whose payload is already committed (changed:false is a benign no-op)"
    status: green
    failure_output: |
      RED (pre-fix): AssertionError: expected { ok: false, …(1) } to deeply equal { Object (ok, kind, ...) }
      - Expected: { ok: true, kind: 'ordinary-key', keyId: 'ordinary-8', contentRevision: 'rev-1' }
      + Received: { ok: false, reason: 'lease-or-settlement-rejected' }
      1 failed | 40 passed
      GREEN (post-fix): 41 passed (41) — full file.

## Evidence

- timestamp: 2026-12-10T (session resume)
  checked: knowledge base + prior sessions (studio-blend-off-corruption, studio-track-physical-edits, phase-36-13-toggle-refresh, watercolor-loop-render-split)
  found: publish/gate family precedent: benign state wrongly treated as rejection; `publish-write-refused` originates at PhysicsPaintStudio.tsx:2456 when `rotoPersistence.upsertCachedFrame` returns false.
  implication: prioritize the publication path, not the busy gates.

- timestamp: 2026-12-10T15:45Z (on-disk capture, artist live repro today)
  checked: /tmp/efx-aquarelle-render-split.json (45 events, 2026-12-10 14:45:38–14:51:50 UTC, build debug-watercolor-loop-render-split-9)
  found: 9 settle bakes on frame 0 (track 7d380929, key 5bd1dc32), ALL with identical bake bytes digest `66c1c:3db979e4` (19 events, durableBase known-empty, ~3.9s bake each). FIRST settle route-result `{ok:true, kind:ordinary-key}` (documentRevision 39a5680e→219dd45f, publish ok). ALL 8 subsequent settles: route-result `{ok:false, reason:"lease-or-settlement-rejected"}`, revision unchanged (219dd45f) — `script-bake-after-publish bakeOk:false`, display ink frozen at 53.94.
  implication: the dominant live failure is the publish route refusing. The identical payload + unchanged revision + synchronous store call pins the refusal to `changed:false` (the store's content-token no-op), not revision/lease/parse (all impossible synchronously here).

- timestamp: 2026-12-10T15:47Z
  checked: route + store code (useRotoFramePersistenceCoordinator.ts:161-227, physicPaintStore.ts:5931-5972, 4547-4590, 1086-1109)
  found: `updateRotoPhysicalRealKeyPayload` returns `{ok:true, changed:false, contentRevision}` when `nextRevision === currentRevision` (identical content token). The route refuses `!update.ok || !update.changed` → `lease-or-settlement-rejected`. The parent-side `applyCanvas` (line 4570-4575) treats `!update.ok` as failure and `!update.changed` as SUCCESS — the route is the only consumer that converts a no-op into a rejection.
  implication: ROOT CAUSE CONFIRMED — a no-op re-bake publish (content already committed) is reported as a hard failure, so the Draft settle can never complete on an unchanged bake; Draft stays ON and the committed sheet stays hidden by the Draft-owned cache eye. Release evidence: the same refusal hits every re-bake caller (settle, move, delete, appearance) whenever the compiled payload equals the stored one.

- timestamp: 2026-12-10T15:49Z
  checked: settle success/failure arms (PhysicsPaintStudio.tsx:5815-5888) and applyTriqueTimeline failure surface (physicsPaintRotoScriptClipboard.ts:1044-1107, 1254-1290)
  found: on `ok === false` the settle publishes `buildRotoScriptApplyRefusalMessage(error)` = `Apply Script could not paint the aquarelle wash.: publish publish-write-refused` (verbatim artist message), leaves draftMode ON and draftPixelsDirty true, no snapshot restore — "the next exit retries". The bake's sheet is adopted into the live engine during the bake regardless of publish success, which is why the artist sometimes sees the render arrive while the switch stays ON.
  implication: the artist's two quoted messages and the inverse-switch observation all follow from the refusal; the identity-missing / durable-base refusals do not occur (durableBase known-empty in the capture).

- timestamp: 2026-12-10T15:50Z
  checked: who calls routeRotoPhysicalPaintFrame / updateOrdinaryKey
  found: the route is called only from `upsertCachedFrame` (line 544); `updateOrdinaryKey` only inside the route. upsertCachedFrame's other callers (capture commit, settle publish, apply/delete path) all want the same end state (content present once) — a no-op is success for all of them.
  implication: fixing the route's no-op semantics is the ONE minimal fix; no caller relies on changed:false being a rejection (to verify in tests before the fix).

- timestamp: 2026-12-10T15:55Z (pre-fix consumer verification)
  checked: all production references to `lease-or-settlement-rejected` and `changed:false` (grep across app/src)
  found: no production code pattern-matches the reason string (only the route's own return, its type, and a comment). The comment at PhysicsPaintStudio.tsx:9125-9129 (261028-k03c D7) documents the SAME `changed:false` no-op being treated as a rejection on the lift-erase commit — worked around there with a blind second attempt; a second refusal reports AQUARELLE_LIFT_FAILURE_MESSAGE and rolls back the merge base even though content is already present. Route ports type confirms `updateOrdinaryKey` returns `{ ok: true; changed: boolean; contentRevision }`.
  implication: consumer check PASSED — the route is the single place that converts `changed:false` into a rejection; fixing it removes the Draft-settle freeze and also makes the lift-erase retry semantics honest (already-present content = success). Proceed to RED test.

- timestamp: 2026-12-10T15:58Z (TDD RED confirmed)
  checked: `pnpm --dir app exec vitest run src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts` with the new pinned test
  found: new test fails exactly as the live bug: received `{ ok:false, reason:'lease-or-settlement-rejected' }`, expected `{ ok:true, kind:'ordinary-key', contentRevision:'rev-1' }`. 1 failed | 40 passed — the failure is precisely the mapping under fix, fixtures intact.
  implication: RED reproduced deterministically; root cause is now pinned by test. Ready for GREEN (one-line semantics change at useRotoFramePersistenceCoordinator.ts:183).

- timestamp: 2026-12-10T16:02Z (TDD GREEN)
  checked: fix applied at useRotoFramePersistenceCoordinator.ts:183 — refuse only on `!update.ok`; `ok && !changed` now returns `{ ok:true, kind:'ordinary-key', keyId, contentRevision }` with a comment explaining the benign no-op (all upsertCachedFrame callers want the same end state; applyCanvas already treats !changed as success).
  found: `pnpm --dir app exec vitest run src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts` -> 41 passed (41). The pinned test flipped RED->GREEN with no fixture changes.
  implication: the no-op refusal is removed; settle/lift-erase/move re-bakes of an unchanged payload now report success instead of `lease-or-settlement-rejected`.

- timestamp: 2026-12-10T16:04Z (guard gates)
  checked: `pnpm --dir app exec tsc --noEmit` and full `pnpm --dir app exec vitest run` (single pass, never watch).
  found: tsc clean (no output). Full suite: 4 failed | 10265 passed | 1 skipped | 96 todo (485 files, 17.4s). The 4 failures are in studioScriptSnapshotCodec.test.ts (WR-12 retired AQTL), studioScriptSnapshotController.test.ts (2x AQTL_RETIRED), brushGroupMedium.test.ts (Pen bag size) — none touch the paint route. Baseline check (stashed the source fix, reran those 3 files): identical 4 failed | 138 passed on the pre-fix base.
  implication: all 4 failures are pre-existing and unrelated; fix introduces zero regressions. Guardrail verdict: accepted (pinned test flip + tsc clean + baseline-equal suite).

- timestamp: 2026-12-10T15:23Z (live Studio UAT — user-confirmed)
  checked: the artist toggled the actual Draft switch live in the Studio Move/Edit stroke sheet. Draft ON, edit, Draft OFF, across repeated ON/OFF cycles.
  found: Draft OFF settles and re-renders the committed sheet every cycle; the switch matches reality every cycle; no `publish publish-write-refused` capsule; recovery-by-tool-switch no longer needed.
  implication: the original failure signatures (frozen render, inverse switch, permanent retry refusal on unchanged bake) are all gone live. Verification complete — session resolved.

## Resolution

root_cause: routeRotoPhysicalPaintFrame converted the store's benign content-token no-op `{ok:true, changed:false}` (compiled payload already committed for the key) into `{ok:false, reason:'lease-or-settlement-rejected'}`. Every Draft-settle re-bake of an unchanged payload therefore failed its publish (publish-write-refused), settleDraftScript left Draft ON and the committed sheet hidden by the Draft-owned cache eye — permanently, since each retry re-baked the identical payload and was refused identically (live capture: 9 identical settles, 1 ok + 8 refused).
fix: useRotoFramePersistenceCoordinator.ts:183 — refuse only on `!update.ok`; on `ok && !changed` return success `{ok:true, kind:'ordinary-key', keyId, contentRevision}`. Pinned regression test: "accepts an ordinary real key whose payload is already committed (changed:false is a benign no-op)".
verification: pinned test RED->GREEN (41/41 file); tsc --noEmit clean; full suite 10265 passed with only the 4 pre-existing failures (verified identical on pre-fix base); LIVE STUDIO UAT CONFIRMED by the user 2026-12-10 — Draft OFF settles and re-renders the committed sheet across repeated ON/OFF cycles, the switch matches reality, no `publish publish-write-refused` capsule.
files_changed:
  - app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts
  - app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts
follow_ups:
  - "The lift-erase commit workaround at PhysicsPaintStudio.tsx:9125-9129 (261028-k03c D7 blind second attempt) now retries a benign no-op it will never see — harmless, cleanup candidate, not urgent."
  - "guardrail_verdict: accepted (pinned-test flip + tsc clean + baseline-equal full suite)."

DATA_END
