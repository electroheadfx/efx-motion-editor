---
status: awaiting-live-recheck
trigger: "Studio Paint: duplicate produces an invisible stroke + a colliding stroke serial (suspected id collision)"
created: 2026-11-30T20:47:18Z
updated: 2026-11-30T21:20:00Z
---

## Current Focus

bug_class: designed behavior misread as a defect, plus one separate UI-staleness defect already fixed in 980d10530

reasoning_checkpoint:
  hypothesis: "The 'clone paints only a guide line' observation is the HIDDEN stroke 3440 — a clone of 3437 — behaving exactly as quick 261130-rvr specifies. The ONE render-visibility predicate excludes it from pigment (no paint), while the listing/overlay deliberately keeps the FULL timeline so a hidden stroke stays selectable and undoable (guide/outline plus serial badge still drawn). 'Guide present, paint absent' is therefore the designed hidden-stroke rendering, not a duplicate-path fault. The row/sheet disagreement that made the state look contradictory was a SEPARATE stale render — the stroke-settings bundle was identity-memoized without aquarelleStrokesRevision, so the memoized dialog never re-rendered after a visibility edit and a second click recomputed 'hide' from the stale row and refused as a zero-change no-op. That defect is FIXED and committed as 980d10530. With it fixed, the artist would have seen a closed eye on 3440 and read the guide line as 'hidden', not as 'a broken clone'."
  confirming_evidence:
    - "Decoded saved snapshot (frame 0, 28 events / 10 Dry): 3434 #ff6633, 3435 #1178bc, 3436 #f9e01c, 3437 #249e90, 3438 #9f7324, 3439 #9f7324, 3440 #249e90 hidden:true (pts 37, ticks 37 — same shape counts as 3437, i.e. its clone), then 3444 (clone of 3438), 3443 (clone of 3439), 3445 (clone of 3435), 3446 (clone of 3434). Frame 1: 2537-2541. NO duplicate mutationIds anywhere. 3440 is the ONLY entry carrying hidden."
    - "The invisible clone is 3440: a clone of 3437, same colour and same point/tick counts. It is the sole hidden entry — so the stroke the artist saw as 'painted nothing, guide only' is the hidden one."
    - "aquarelleRecordState.ts:2914-2924 doc comment: isAquarelleEventRenderVisible is 'the ONE render-visibility predicate' consumed by live replay, the offscreen bake, the reveal tail and the live seed, while 'record, listing, truth and copy paths keep the FULL timeline so a hidden stroke stays selectable, undoable and reapplicable'. A hidden stroke is therefore deliberately listed (guide/badge) and deliberately not painted."
    - "Static audit outcome: no writer in app/src/components/physic-paint/** can mint payload-hidden plus runtime-visible. toStudioStroke is the sole producer of engine.hidden and reads only the runtime top-level field; updateAquarelleStrokesHiddenInScript writes both surfaces atomically at the same payload index; every other mutator spreads and reprojects."
  falsification_test: "On a build containing 980d10530: if a clone of a VISIBLE stroke still paints only a guide line while its eye reads open, the designed-behaviour explanation is refuted and the base∘script composite for the clone becomes the target. If the eye and the sheet agree and visible clones paint, the reported fault was the fixed staleness plus this designed hidden rendering, and no duplicate defect exists."
  candidate_causes:
    - "closed: stale identity-memoized stroke-settings bundle — fixed 980d10530"
    - "designed: hidden stroke renders guide/badge but no pigment (quick 261130-rvr) — not a defect"
    - "open only if re-test refutes: clone pigment loss through the base∘script composite (live apply, offscreen bake, committed sheet adoption)"
  and_gate: "n/a — the two reported symptoms are now attributed to one fixed defect and one designed behaviour. The re-test decides whether a third, composite-side fault exists."

next_action: LIVE RE-TEST on a build containing 980d10530 (no instrumentation, no rebuild-by-agent). Ask the artist to: (1) hide a stroke via the eye and confirm the row's eye flips AND the sheet drops its pigment while its guide/badge remains; (2) unhide it and confirm the pigment returns; (3) duplicate a VISIBLE stroke (row action and Alt+drag) and confirm the clone PAINTS pigment at the offset position with its own serial. If all three hold, close this session as no-defect (designed behaviour + 980d10530). Only if (3) fails — a visible clone painting only a guide line with an open eye — pursue the base∘script composite: live apply, offscreen bake, committed sheet adoption.

## Symptoms

expected: Duplicating a stroke in Studio Paint records a clone that is listed, gets its own unique serial, and PAINTS pigment at the offset position. Its eye state in the stroke list matches what the sheet renders.
actual: A duplicated stroke adds a stack entry and a canvas label but paints NO pigment — only a thin guide/wireframe line appears where the clone should be. One duplicate produced TWO canvas labels both starting `#1` (`#1 · 10/11` and `#1 · 11/11`) while stackTotal jumped 9 -> 11. Other clones do paint (a duplicated red vertical renders doubled).
errors: None reported by the artist. No console errors supplied. The only capture file in /tmp from this session (efx-aquarelle-render-split.json, build debug-watercolor-loop-render-split-9, 2026-11-30T20:33Z) is a script-bake/render-split harness and carries NO duplicate telemetry.
reproduction: Studio Paint only (the inline editor is not involved). Duplicate a stroke via either the stroke-row action or Alt+drag.
started: 2026-11-30, artist report. Per-stroke visibility (quick 261130-rvr) was UAT-approved the same day; the duplicate bug was deferred in commit ebddafb13.

## Eliminated

- hypothesis: The clone renders invisibly because the allocator handed out a mutationId already belonging to a recorded stroke, and a mutationId-keyed cache/sheet let the clone open the source's committed image or nothing.
  evidence: The decoded saved snapshot contains NO duplicate mutationIds on any frame. The invisible stroke is 3440, a distinct clone of 3437, present in the payload with the hidden marker rather than aliased onto another stroke's record.
  timestamp: 2026-11-30T20:47:18Z
  scope: fully refuted — the id-collision seam is closed.

- hypothesis: The double `#1` canvas label (`#1 · 10/11` and `#1 · 11/11`) proves a serial collision that must be explained in code.
  evidence: User ruling 2026-11-30T21:15Z: serials are a SESSION map only and are never persisted; the saved timeline has no duplicated mutationIds, so there is no persisted state to prove a collision against. Reconstructing serials from two screenshots cannot separate a real counter fault from a capture/read artifact. Dropped by user decision — do not spend a static pass on it.
  timestamp: 2026-11-30T21:15:00Z

- hypothesis: The row/sheet disagreement on the hidden marker is produced by a writer that mints the marker in only one of the two storage locations.
  evidence: Exhaustive writer audit found no such writer: toStudioStroke is the sole producer of engine.hidden and reads only the runtime top-level field; updateAquarelleStrokesHiddenInScript writes both surfaces atomically; all other mutators spread and reproject. The real cause was a UI staleness defect, not a marker-skew writer — the stroke-settings bundle was identity-memoized without aquarelleStrokesRevision, so the row kept a stale open eye while the sheet correctly re-baked. Fixed and committed as 980d10530.
  timestamp: 2026-11-30T21:15:00Z
  scope: closed by user decision — do NOT re-investigate, and do not edit PhysicsPaintStrokeSettingsDialog.tsx or the strokeSettingsDialog bundle deps.

## Evidence

- timestamp: 2026-11-30T20:47:18Z
  checked: The two marker readers, at the lines the artist's session cited.
  found: aquarelleStrokeSelection.ts:568 — `const hidden = stroke.hidden === true;` (TOP-LEVEL stroke field, used for the row's pressed/dim state). aquarelleRecordState.ts:2924 — `isAquarelleEventRenderVisible` returns `(event as { engine?: AquarelleStrokePayload }).engine?.hidden !== true`.
  implication: The marker has two storage locations with two readers. Later audit proved no writer can set only one — the storage split is sound by construction.

- timestamp: 2026-11-30T20:47:18Z
  checked: /tmp/efx-aquarelle-render-split.json (74 KB, build debug-watercolor-loop-render-split-9, updated 2026-11-30T20:33:13Z — timestamps match the artist's 21:30/21:33 screenshots at UTC+1).
  found: 62 events, all script-bake / script-bake-result / route-result / script-move-entry / script-move-result. Move entries carry `requestedIds` and `frameIds` as COUNTS (2, 2, 1, 1), never id lists. `events` on bake payloads is an integer count (21 -> 22 -> 23), not an array.
  implication: Real evidence the session was live at those times, but a different harness — it cannot resolve ids and is not evidence for this bug.

- timestamp: 2026-11-30T20:56:41Z
  checked: Decoded the artist's saved snapshot (SNP1 container, decodeStudioScriptSnapshot with identity projectId e800acc6-d74d-428d-86d1-482935f4b909 / layerId 119b5287-0662-44e5-93b2-21d19a02bcb5 / trackId 7d380929-cb4e-4080-9bc8-fad8e6b7ed86) via a temporary probe test (deleted afterwards).
  found: 28 events (10 Dry). Frame 0: 3434 #ff6633, 3435 #1178bc, 3436 #f9e01c, 3437 #249e90, 3438 #9f7324, 3439 #9f7324, 3440 #249e90 hidden:true (pts 37, ticks 37 — same shape counts as 3437, i.e. a clone), then 3444 (clone of 3438), 3443 (clone of 3439), 3445 (clone of 3435), 3446 (clone of 3434). Frame 1: 2537-2541. NO duplicate mutationIds anywhere. 3440 is the ONLY entry carrying hidden.
  implication: The invisible clone is 3440, a clone of 3437, and it is the sole hidden entry. The stroke the artist saw as "painted nothing, guide only" is the hidden one — the designed hidden-stroke rendering.

- timestamp: 2026-11-30T20:56:41Z
  checked: Writer audit of aquarelleRecordState.ts — every path that writes the hidden marker or projects between payload and runtime.
  found: updateAquarelleStrokesHiddenInScript replaces the runtime stroke in place and reprojects toStudioStroke at the SAME payload index (both surfaces, one bump); restoreAquarelleRecordTimeline is the only payload→runtime reverse-projection (engine.hidden → top-level, 2550/2579) and is used by the AQTL reopen path; all other writers (translate 1367, appearance 1509, curve mode 1763, path edit 1875, seed bump 1957, transform 2050, step 2177 + withRecordedSlot, place 2260, remap 2639) spread the runtime stroke and reproject or spread the entry. toStudioStroke (packages/efx-watercolor/src/payload/toStudioStroke.ts:303) is the SOLE producer of engine.hidden and reads ONLY the runtime top-level field.
  implication: engine.hidden can only become true via toStudioStroke of a runtime stroke that HAD hidden, or via an entry spread that carries it. A record-state writer alone cannot create payload-hidden + runtime-visible.

- timestamp: 2026-11-30T20:56:41Z
  checked: Payload→runtime/copy projections that DROP the hidden marker.
  found: cloneAquarelleStrokeForDuplicate (aquarelleStrokeSelection.ts:1173-1222) copies fields by name and does NOT copy hidden; aquarelleStrokeFromScriptEvent (physicsPaintRotoDuplicateScript.ts:181-225) rebuilds from a payload event and DROPS engine.hidden; the aquarelleEventsFromScript fallback project() (physicsPaintRotoPlayScriptController.ts:4450-4528) builds strokes from stored payload without hidden, then toStudioStroke drops engine.hidden.
  implication: Each drops hidden on BOTH surfaces (consistent-visible), so a clone can never INHERIT the marker. 3440's hidden marker was therefore minted by the artist's own visibility toggle after the duplicate, not by the clone.

- timestamp: 2026-11-30T20:56:41Z
  checked: Serial reconstruction against the artist's two screenshots.
  found: At 21:30 (9 strokes) serials 1-9 map 3434=1 … 3440=7 (hidden, no canvas label), 3443=8, 3444=9 — positions match clone-above-source. At 21:33 (11 strokes), clones 3445 (of 3435) and 3446 (of 3434) both render serial 1 at positions 10/11 and 11/11, while serial 1 was already held by 3434.
  implication: DROPPED by user ruling 2026-11-30T21:15Z. Serials are a session-only map and are never persisted, so there is no persisted state to prove a collision against. No further work on this thread.

- timestamp: 2026-11-30T21:15:00Z
  checked: User rulings on the two open threads.
  found: (1) The eye-vs-sheet pairing was NOT a misread — it was a stale render, fixed and committed as 980d10530 (stroke-settings bundle identity-memoized without aquarelleStrokesRevision). Thread closed; do not edit PhysicsPaintStrokeSettingsDialog.tsx or the strokeSettingsDialog bundle deps. (2) Drop the #1/#1 contradiction as a screenshot misread. (3) Retarget at the only unexplained observation — but re-test first on a build with 980d10530.
  implication: The remaining question is empirical, not static: does an UNHIDDEN clone still paint only a guide line?
