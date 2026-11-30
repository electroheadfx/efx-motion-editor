---
status: resolved
trigger: |
  In studio any Issue: delete stroke do not delete, it delete but stroke come back.
  Sometimes I have plenty strokes I delete them, it looks like deleted but all the stroke still back
  sometimes I have invisible strokes, re-render make them appear, I dont understand how it happen.
  Its an update regression.
created: 2026-11-30T00:00:00.000Z
updated: 2026-11-30T16:00:00.000Z
goal: find_and_fix
symptoms_prefilled: true
root_cause: |
  handleAquarelleDeleteStrokes began the script edit (beginAquarelleDeleteEdit) BEFORE
  awaiting ensureAquarelleDurableBase. The durable-base recovery inverts the key payload
  against a bake of the CURRENT timeline; with the delete already applied it forged a base
  that still held the deleted pigment (or, when every stroke was gone, pinned the whole
  pre-delete payload as the base). The publish composites base x bake, so the committed
  image resurrected the strokes while the live sheet adopted the raw bake and showed them
  gone. Both reported shapes follow: cache resurrection on re-render/navigation, and the
  inverse when the publish refused after the sheet had already baked the deleted state —
  the script kept strokes that the sheet/cache no longer showed until a re-render.
  Only delete had this ordering; move/appearance/transform, the manual re-render and the
  undo/redo replay all recover the base before mutating.
fix: |
  Reordered the delete handler to the shared law: open the edit gate, await the durable-base
  recovery on the PRE-edit timeline, re-check the frame, abort fail-closed when the base is
  unprovable (nothing touched), then read Draft/surface state and begin the edit. Pins
  updated/added in PhysicsPaintStudio.test.ts.
verification: |
  vitest run src/components/physic-paint -> 285 files / 7242 tests pass.
  tsc --noEmit clean.
  Live UAT: APPROVED 2026-11-30.
files_changed:
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts (pre-existing stale pin, 261128-pfd)
  - .claude/skills/efx-studio-paint/SKILL.md (parity rule 6 records the ordering law)
---

# Debug Session: studio-delete-stroke-reappear

DATA_START

## Symptoms

### Expected behavior

1. Deleting strokes in Studio — via the Stroke List panel (`deleteStrokes(ids)`) or via canvas
   selection + Delete/Backspace — must permanently remove those strokes from the key/frame:
   the script/record list drops them AND the canvas repaints without them, and they stay gone
   through navigation, re-render, Studio reopen, and save/reload.
2. The rendered pixels and the stroke record list must never diverge.

### Actual behavior

1. **Delete appears to work, then reverts.** Deleting one or many strokes looks successful, then
   the strokes come back after a repaint/re-render or a frame navigation.
2. **Invisible strokes.** Some frames show fewer strokes than the script knows about; forcing a
   re-render makes the missing strokes appear.
3. **Intermittent; suspected frame-state corruption.** Not reproducible on demand; occurred
   several times, "now working"; user suspects a *corrupted frame*.

### Error messages

None observed — user has not checked the console during an occurrence.

### Timeline

Believed a regression, but the user cannot name the update. The defective ordering predates
quick-261101-o2m (that quick's pins explicitly preserved it as "Live ordering, deliberately
untouched"), so the bug is old; it only fires on frames whose durable base is unresolved.

### Reproduction

- Both delete entry points observed (Stroke List panel, canvas selection + Delete).
- Medium not isolated.
- Cannot be reproduced on demand. Requires a key with recorded strokes, NO durable-base entry
  (legacy key / lost pin) and a committed payload — the recovery branch.

## Project constraints

- Do NOT run the dev server (the user runs it). `vitest run` only.
- KEY = CACHE: a key opens on its committed image; the durable base is the pre-script pixels a
  bake composites over.

## Root cause (confirmed by source trace)

```
handleAquarelleDeleteStrokes:
  const editId = beginAquarelleDeleteEdit(frameIds);     // script mutated HERE
  ...
  await ensureAquarelleDurableBaseRef.current(playFrame); // recovery reads the POST-delete timeline
```

`ensureAquarelleDurableBase` -> `resolveScriptBase` -> recovery branch (`durable-base-unknown`
with a committed payload) bakes `aquarelleRecoveryEvents(appFrame)` = `getAquarelleEventsForFrame`
= the CURRENT timeline, then `recoverAquarelleDurableBase({ displayBytes: payload, scriptBytes })`
inverts and validates against that payload. With the delete already applied:

- **Some strokes remain:** `base' = payload / bake(post-delete)` keeps the deleted pigment in the
  base; the publish composites `base' x bake` and the committed image resurrects the strokes.
  The live sheet adopts the RAW bake (no base) so the canvas shows them gone.
- **All strokes deleted:** `hasAquarelleScriptForFrame` is now false, so the pin path treats the
  whole pre-delete payload as the durable base and PERSISTS it (`pinScriptBase`, persistPin).
  Every later bake composites the entire old image back.
- **Recovery/validation refuses:** the apply still bakes and the `onSheet` adopt installs the
  deleted-state sheet before the publish fails closed. The handler then rolls the script back,
  so the script owns strokes the sheet/cache no longer show -> "invisible strokes"; a re-render
  replays the script and they reappear.

Only delete had this ordering. Verified correct elsewhere: move (`ensure` before
`beginAquarelleMoveEdit`), appearance/transform, the manual re-render (`handleRebakeScript`:
"mint the re-roll edit AFTER the durable-base recovery"), and undo/redo
(`runAquarelleScriptReplay`: ensure-base precedes prepare/restore).

## Evidence

- timestamp: 2026-11-30 — delete handler: `beginAquarelleDeleteEdit(frameIds)` at the gesture,
  `await ensureAquarelleDurableBaseRef.current(playFrame)` inside the async IIFE (the adjacent
  comment already claimed "BEFORE the edit changes the script").
- timestamp: 2026-11-30 — `aquarelleRecoveryEvents = (appFrame) => getAquarelleEventsForFrame(appFrame)`
  (PhysicsPaintStudio.tsx:8329) — the recovery bakes the live timeline, no pre-edit snapshot.
- timestamp: 2026-11-30 — `recoverAquarelleDurableBase` inverts `displayBytes` against
  `scriptBytes`; its own provenance note says the recombination is tautological for any S, so a
  mismatched pair still passes when the structure correlation stays high.
- timestamp: 2026-11-30 — publish composites `durableBaseBytes x frame.bytes` for
  `durableBaseKind: 'pixels'`; the live engine adopts `frame.bytes` (the raw bake) via `onSheet`.
- timestamp: 2026-11-30 — `handleRebakeScript` comment: "mint the re-roll edit AFTER the
  durable-base recovery (which can bump the revision)" — the intended law.
- timestamp: 2026-11-30 — existing pin "keeps the durable-base ensure at its Live index (delete
  after the begin...)" encoded the defect, not a rationale.
- timestamp: 2026-11-30 — RED pin reproduced: `the recovery precedes the mutation: expected
  2353 to be less than 1277`.

## Fix

`app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `handleAquarelleDeleteStrokes`:

1. Read `playFrame` once; open the shared edit gate (`setAquarelleDeleteInFlight(true)`) at the
   gesture, BEFORE the async recovery, so the whole delete is single-flight.
2. `await ensureAquarelleDurableBaseRef.current(playFrame)` on the PRE-edit timeline.
3. Re-check `launchContextRef.current?.startFrame === playFrame` (the recovery can run seconds).
4. `if (!baseOk)` -> fail closed with `AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL` BEFORE the script
   moves (previously the publish refused after the sheet was reset and baked).
5. Read Draft / surface state after the recovery (WR-03), then `beginAquarelleDeleteEdit`, mark
   dirty in the same synchronous stack, and keep the rest of the Live/Draft tails unchanged.

Tests: new `261130 delete recovers the durable base before it mutates the script` (ordering,
gate window, navigation guard, fail-closed abort, post-await Draft read); the two legacy pins
that encoded the old order were rewritten; one stale unrelated pin fixed
(`onStrokeEnd(tool, smoothRelief)`, from 261128-pfd).

## Verification

- `vitest run src/components/physic-paint` -> 285 files / 7242 tests pass.
- `tsc --noEmit` clean.
- Live UAT: APPROVED 2026-11-30 — deletes stay deleted; no recurrence of the inverse
  (invisible strokes after a re-render).

## Known residual (not fixed here)

A base already forged and PERSISTED by the old order cannot be told apart from a legitimate
base after the fact. Existing corrupted frames need the session/node repair path: Trash/Clear
on the frame deletes the key's durable-base entry, so the next stroke re-pins a fresh base
(Trash also clears that frame's paint/script).

## Eliminated

- Stroke List filter/index mapping (quick-261130-k7o): both delete entry points converge on the
  same handler, and the failure is frame-state dependent, not row-selection dependent.
- Undo/redo replay: `runAquarelleScriptReplay` recovers the base before the snapshot swap.
- Move / appearance / transform: `ensureAquarelleDurableBase` precedes every mutation.
- Stale sheet-cache restore: the sheet cache key is a canonical digest of the whole event list,
  so a post-delete script can never restore a pre-delete sheet.
