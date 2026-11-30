---
status: resolved
trigger: "Studio move stroke mode: 'Hide the committed sheet' stops working after repeated toggling / stroke duplication, and strokes sometimes go invisible (no renderer) with Re-render failing to restore them."
created: 2026-11-30
updated: 2026-11-30
resolved: 2026-11-30
---

# studio-hide-cache-toggle

## Symptoms

DATA_START

**Expected behavior (user):**
"It works one time then when I check off, it show some strokes and get some invisible stroke, its like too a cache corruption I dont understand at all."

**Actual behavior (user):**
"After toggling buttons hide cache canvas, it works, then when I switch on back, works, but the second time I switch off, no work the cache still visible all time, and sometimes it corrupt some stroke to make them invisible I dont know how."

**Errors:**
Silent — no errors, no logs, no toast, no visible warning.

**Timeline:**
Earlier release (predates the 261130 lasso/delete work).

**Reproduction:**
1. In Studio Move/Edit stroke mode, toggle "Hide the committed sheet" off, then on. It works.
2. Toggle it off a second time: the committed cache stays visible ("no work the cache still visible all time").
3. Sometimes, around this toggle/duplicate activity, a stroke becomes invisible — selected with its selection box and curve visible, but no rendered pigment (screenshot 1, stroke #6).
4. Duplicating that stroke yields a VISIBLE clone (screenshot 2, #8) that works.
5. Moving the clone reveals the original invisible stroke (#6) still at its old position, rendered only as its curve (screenshot 3).
6. The Re-render button does NOT render the invisible stroke.

**User's framing:**
"That's why I got these invisibles strokes on my keys, I can see them only and I edit them."

DATA_END

## Current Focus

hypothesis: The cache eye is a two-consumer display toggle (DOM cached base +
  engine underlay). Once the live sheet is SEEDED — any re-render/Apply bake
  adopts a sheet, and every Move/Duplicate/Delete does reset + full
  `applyAquarelleTimeline` re-bake — `syncUnderlay` forces `url = null,
  visible = false` regardless of `frozenCacheVisible`, and
  `aquarelleBaseCompositedLive` steps the cached base aside. The committed
  paint then lives in the live engine canvas, the eye has no display target
  left, and the toggle is a no-op: "works once, then stops".
test: `aquarelleLayerContract.test.ts` — new pin
  `CACHE EYE: hiding the committed sheet also hides a SEEDED live sheet (2026-11-30)`
  (RED before the fix: the live canvas had no eye-aware visibility state).
expecting: RED before the fix; GREEN after adding the CSS-only hide of the live
  canvas while `!frozenCacheVisible && aquarelleSheetSeeded`.
next_action: done — fix landed; live UAT rows below.
reasoning_checkpoint: The committed paint is inside the live sheet exactly when
  `aquarelleSheetSeeded` is true. Hiding it cannot be done by hiding the
  cached-base layer or unbinding the underlay (both already absent). The only
  remaining display target is the live canvas itself.
tdd_checkpoint: RED at 17:29:28 (1 failed / 32), GREEN at 17:29:38 (32/32).

## Evidence

- timestamp: 2026-11-30
  checked: the eye path end to end — `scriptStrokeEdition.ts:302-307`
    (`frozenCacheVisible` signal + compare-then-write setter),
    `PhysicsPaintStrokeSettingsDialog.tsx:477,1133-1150` (the eye button,
    `onClick={() => setFrozenCacheVisible(!frozenCacheVisible.peek())}`; the
    comment states it is "ALWAYS available (Draft and Live, both views, never
    disabled)"), `AquarelleCachedBaseLayer.tsx:209` (render-body subscription,
    `hidden = !cacheVisible || props.hidden`), `AquarelleCanvasLayer.tsx:940-970`
    (`syncUnderlay`), `:1334` (`aquarelleBaseCompositedLive`), CSS
    `physicsPaintStudio.css:9502-9545`.
  found: On a NON-seeded sheet the toggle is sound and repeatable: the cached
    DOM base hides via `cacheVisible`, the engine underlay is unbound by
    `syncUnderlay`, the live canvas stays visible.
  implication: the "works once" report cannot be a plain signal/memo/render
    staleness defect on that path.

- timestamp: 2026-11-30
  checked: `AquarelleCanvasLayer.tsx:940-970` and `:1329-1337`.
  found: `const seeded = aquarelleSheetSeeded.value; const url = seeded ? null :
    underlayUrlRef.current; const visible = seeded ? false :
    frozenCacheVisible.value;` — when seeded, the eye value is not consulted at
    all. `aquarelleBaseCompositedLive = painted && (underlayApplied ||
    aquarelleSheetSeeded.value)` hides the cached DOM layer for the same state.
  implication: a seeded sheet makes the eye a no-op by construction — the
    committed paint sits in the live engine canvas, which the eye never hides.

- timestamp: 2026-11-30
  checked: every setter of `aquarelleSheetSeeded` (grep): `restoreCachedSheet`
    (`AquarelleCanvasLayer.tsx:920-928`), `adoptSheet` (`:1236-1245`);
    `resetSheet` (`:1222-1229`) and unmount cleanup clear it. Producers:
    `bakeAquarelleEventsToFrame` `onSheet` seam
    (`physicsPaintRotoPlayScriptController.ts:4334-4339`) wired at
    `PhysicsPaintStudio.tsx:2272` (`onSheet: (sheet) =>
    aquarelleAdoptSheetRef.current?.(target.appFrame, sheet)`).
  found: every Move/Duplicate/Delete handler resets the sheet and re-applies
    the whole frame script through the shared Apply pipeline:
    `PhysicsPaintStudio.tsx:9555-9556` (delete), `:9679-9680` (move),
    `:9783-9784` (duplicate) → `applyAquarelleTimeline` →
    `dispatchApply` → `applyAquarelleEvents` → bake → `onSheet` → `adoptSheet`
    → `aquarelleSheetSeeded = true`. The user's Move/Edit toggling and
    duplicating therefore seeds the sheet on the first edit; every eye toggle
    after it is dead.
  implication: this IS the reported reboot-free "second time I switch off, no
    work" — it reproduces with the exact workflow in the report (duplication in
    Move/Edit stroke mode).

- timestamp: 2026-11-30
  checked: `AquarelleCanvasLayer.tsx:1393-1498` (render tree) and the canvas
    `style` object.
  found: the eye-controlled hide targets a single `<canvas
    class="aquarelle-live-canvas">`; `AquarelleStrokeOverlay` and
    `VectorPathOverlay` are SIBLINGS after it. `visibility: hidden` on the
    canvas therefore hides the sheet without hiding selection boxes/curves, and
    leaves the engine, the sheet cache and every capture/save/export seam
    untouched (display-only contract, `261101-o2m D-02`).
  implication: the minimal fix is a CSS visibility condition on the canvas —
    no engine state, no capture, no seed mutation.

- timestamp: 2026-11-30
  checked: the bake seam for the adopt sheet —
    `bakeAquarelleEventsToFrame` (`physicsPaintRotoPlayScriptController.ts:4245-4362`)
    bakes `input.events` only; `createDefaultAquarelleAdapter` (`:4415-4436`)
    carries size/paper/light/seed only; the durable base enters the picture
    only in the publish closure (`PhysicsPaintStudio.tsx:2285-2360`,
    base × bake for the key's BYTES). The skill's live-seed doc claims "The
    live engine then holds the committed base" after a re-render.
  found: that claim holds only when the frame's durable base is KNOWN EMPTY
    (the bake then IS the whole content). For an `authority-base`
    (non-empty pre-script) key the adopted sheet is strokes-only while
    `seeded = true` hides the committed base from display after every script
    edit/re-render; the committed cache stays correct on disk.
  implication: a real, code-proven second defect of the same display family.
    NOT changed in this session: it is display-behavioral for a key class that
    needs live UAT (project rule: live evidence for cross-webview render
    behavior), and the reported invisible stroke is selectable (see below),
    i.e. not explainable as base-only raster pigment.

- timestamp: 2026-11-30
  checked: the "selectable stroke absent from the re-bake" hypothesis — every
    `payloadTimeline` mutation in `aquarelleRecordState.ts`
    (translate 1387/1421; appearance 1578/1687, 1729/1775, 1830/1883,
    1917/1936; transform 2034/2088; stack-step swap 2129-2156; reorder
    2212-2248; delete splice 2277-2278; purge 2309-2313/2343-2346; undo
    reinsert 2374-2376; record push 2407; snapshot restore 2450-2544; remap
    2620-2700), plus the edit-snapshot machinery in
    `aquarelleStrokeSelection.ts:870-944,1494-1514` (before/after snapshot
    pairs capture timeline + tombstones + registry by reference; restore order
    is registry → markers → timeline) and the selection list's tombstone
    filter (`aquarelleStrokeSelection.ts:510-616`,
    `getAquarelleEventsForFrame` at `aquarelleRecordState.ts:2844-2853`).
  found: every path keeps the registry, the timeline and the deletion markers
    in lockstep; no static path drops an event while leaving an unmarked
    registry entry. A stroke with a selection box therefore has a timeline
    event, and the re-render bake replays every event of the frame.
  implication: the orphan-registry hypothesis is NOT supported statically.
    Remaining candidates for a deterministically invisible yet selectable
    stroke (needs live evidence): (a) a paint-seed re-roll
    (`261031-cf9`, `beginAquarellePaintSeedRerollEdit`) that landed a
    near-negative pigment result for that mutationId — the clone carries a new
    id hence a different seed, which matches "duplicate is visible"; (b) the
    authority-base display hole above when the stroke's pigment also lives in
    the committed base. Neither is reproducible without the live project + the
    DEV probe.

## Eliminated

- Stale signal/memo on the plain toggle path: `AquarelleCachedBaseLayer` is a
  render-body subscriber; `syncUnderlay` is a per-rAF compare-then-write; the
  engine underlay image is re-created per bind; the DOM cache hide is
  one-way CSS. The toggle is sound while the sheet is not seeded.
- `underlayUrlRef` staleness: assigned from props on every render
  (`AquarelleCanvasLayer.tsx:645`), read per tick.
- Overlay/canvas z-order or hit-test corruption: the hidden target is only the
  sheet canvas; overlays are siblings (evidence above).
- Registry/timeline divergence (selectable stroke with no event): every
  mutation site is lockstep; the snapshot restore is lockstep (evidence above).
- Program-monitor double draw / seed degeneracy of a stable id: a stroke that
  was visible on the live sheet with the same mutationId would bake with the
  same seed (`committedVsSeeded {0,0,0}` determinism); ruled out as a cause of
  a toggle-induced disappearance.

## Resolution

- **root_cause:** The cache eye (`frozenCacheVisible`) governs only the
  non-seeded display: the DOM cached base layer and the engine underlay. A
  SEEDED live sheet carries the committed paint as engine state, and
  `syncUnderlay` hard-codes `visible = false, url = null` for it while
  `aquarelleBaseCompositedLive` keeps the cached base hidden — so after any
  re-bake adopted a sheet (a re-render, an Apply, or the reset + full-script
  re-apply that every Move/Duplicate/Delete in Move/Edit stroke mode runs) the
  eye had no display target left and the toggle did nothing. That is the
  report's "works one time ... the second time I switch off, no work the cache
  still visible all time".
- **fix:** `AquarelleCanvasLayer.tsx` — while the eye is OFF and the sheet is
  seeded, hide the live canvas itself through the canvas style
  (`visibility: eyeHidesSeededSheet ? 'hidden' : undefined`, with
  `eyeHidesSeededSheet = !frozenCacheVisible.value &&
  aquarelleSheetSeeded.value`). Display-only, exactly like the cached-base
  hide: no engine call, no capture/save/export sees the eye, and the
  selection/vector overlays (canvas siblings) stay visible so curves remain
  inspectable while the sheet is hidden. The eye now toggles on EVERY frame
  state: blank (live strokes only), painted (live strokes only) and seeded
  (the seeded sheet — which is the committed picture — is hidden).
- **files_changed:** `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`,
  `app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts`,
  `.claude/skills/efx-studio-paint/SKILL.md`,
  `.claude/skills/efx-studio-paint/references/live-seed.md`
- **pin:** `aquarelleLayerContract.test.ts` — "CACHE EYE: hiding the committed
  sheet also hides a SEEDED live sheet (2026-11-30)": pins the eye-aware
  visibility expression, the display-only contract (the layer never writes
  `frozenCacheVisible`), and the canvas-before-overlays sibling order. RED at
  base (17:29:28, 1 failed / 32), GREEN after the fix (17:29:38, 32/32).
- **verification:** `vitest run src/components/physic-paint/engine` — 21 files
  / 323 tests pass; `PhysicsPaintStudio.test.ts` — 461/461 pass;
  `tsc --noEmit` clean. Live UAT (user runs the dev server — do NOT start it)
  pending: (1) toggle off/on/off repeatedly on a first-visit key; (2) do the
  same after a duplicate/move/delete and after a Re-render — the toggle must
  hide/show the sheet every time; (3) selection boxes/curves remain visible
  while the sheet is hidden; (4) save/export/reopen while the eye is off
  produce the same pixels as with it on.
- **follow-ups (recorded, not changed — need live evidence):**
  1. ADOPT SHEET ≠ COMMITTED BASE for `authority-base` keys: the bake has no
     base input, so `adoptSheet` seeds a strokes-only sheet and hides the
     committed base from display after any edit/re-render on a key with a
     non-empty pre-script base. Candidate fix: pass `target.durableBaseKind`
     through `onSheet` and only treat a known-empty-base bake as
     base-carrying. Verify live first on a raster-backed key.
  2. INVISIBLE-YET-SELECTABLE STROKE: no static orphan path; prime suspect is
     a paint-seed re-roll (`261031-cf9`) that gave that mutationId a
     near-negative pigment result (the clone's new id yields a different seed,
     matching the repro). Next repro: capture the frame's
     `getAquarelleEventsForFrame` payload + the stroke's `params` /
     `paintSeedSalt` and the bake diagnostics (`/tmp/efx-aquarelle-render-split.json`).
