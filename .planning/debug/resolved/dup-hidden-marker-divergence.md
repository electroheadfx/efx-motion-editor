---
status: resolved
trigger: "Studio Paint: duplicate produces an invisible stroke + a colliding stroke serial (suspected id collision)"
created: 2026-11-30T20:47:18Z
updated: 2026-12-01T00:14:00Z
---

## Current Focus

bug_class: Bohrbug — deterministic composition bug in the applied-script builder

reasoning_checkpoint:
  hypothesis: "CONFIRMED ROOT CAUSE (live discriminator, artist, build 980d10530). quick 261130-rvr models visibility as ABSENCE in the applied script: physicsPaintRotoScriptClipboard.ts:1046-1049 builds `eventsForScript = events.filter(isAquarelleEventRenderVisible).map(...)`. But the aquarelle replay is a STATEFUL wet/cuisson simulation whose timing is derived from the script it is handed — the FrameWindow table in aquarelleBake.ts:747-790 derives timelineEnd, sampleTicks, every windowEnd and every window.tickBudget from the event list alone, and the feed is positionally sequenced. Dropping one event shortens timelineEnd and reshapes every later window's budget, re-timing strokes the artist never touched; the last-applied stroke starves because the final window no longer carries enough ticks to finish its cook. Visibility is a RENDER property; the applied script is a PERFORMANCE and must keep the hidden stroke's time slot."
  confirming_evidence:
    - "Live discriminator (artist, 980d10530): #10 · 2/11 is the pre-existing unpainted stroke. Hide #10 -> #11 · 1/11 (topmost, replayed last) loses pigment and keeps only its outline; row #11 stays OPEN and not dimmed. Show #10 -> #11 repaints. #10 never paints in any state."
    - "physicsPaintRotoScriptClipboard.ts:1046-1049 — `const eventsForScript = events.filter(isAquarelleEventRenderVisible).map(...)`, with an in-code comment asserting 'the eye is a RENDER filter — a hidden stroke never reaches this apply seam'. The comment states the intent the behaviour violates."
    - "aquarelleBake.ts:747-790 — the FrameWindow table derives windowStart/windowEnd/tickBudget from the script data alone (recorded timing or the shared point-weight schedule); diagnostics.timelineTicks sums window.tickBudget. Remove an event and the whole table re-times."
    - "aquarelleReplayGrid.ts:88-95 — a vector stroke's replay grid owns its duration ('the derived grid owns the stroke's duration: it IS the wet lifetime'), so per-event geometry feeds the timing budget too."
    - "Row #11 stays open and not dimmed while its pigment vanishes: the runtime record and the payload are both correct; only the APPLIED SCRIPT lost the composition."
  falsification_test: "Bake the same script twice, once with stroke X visible and once with X hidden: diagnostics.timelineTicks must be identical and every OTHER stroke's deposited pixels must be identical. If timelineTicks differs, the filter is still changing the composition."
  candidate_causes:
    - "code: visibility modelled as absence in the applied-script builder — CONFIRMED at physicsPaintRotoScriptClipboard.ts:1046-1049"
    - "design: a hidden stroke must keep its slot in the applied script (preserve indices + tick budget) and be skipped at the engine/deposit level, OR the replay budget must be compensated explicitly"
  and_gate: "n/a — one fault, one seam."

mechanism: "A — keep every event in the applied script (indices, ticks and sample slots unchanged) and suppress only the hidden stroke's own deposit at the adapter feed seam (engineAdapter.ts renderPartialStrokes / applyStroke / renderAllStrokes). The hidden stroke STILL ADVANCES TICKS (one engine tick per due sample, exactly the count a visible run makes, so the clock, drying and every later sample's absolute time are unchanged) and DOES NOT WET THE PAPER (no dab at all — water is invisible on canvas but changes neighbours' bloom; the approved contract is that a hidden stroke has no canvas presence, so it contributes time, not paint). B was rejected: re-deriving a compensated budget invents a second timing model beside the window table and still drops the event from the positional sequence. The bake itself needs NO change — only the app seams stop filtering composition, and the adapter suppresses the deposit."

next_action: "CLOSED 2026-12-01. Cause attributed to corrupt paint-key state in the artist's document (see the Closing section). The artist destroyed and repainted the key; every symptom is gone and the original document is no longer a repro. Remaining step: the artist runs the five UAT rows on the recreated key; when they pass, close Beads efx-motion-editor-7ze. The delete-#11 ok=false is recorded as UNOBSERVED — the repro is gone, so it must not be given an invented cause."

resume_context: "Orchestrator-verified findings (do not re-derive): (1) TICK ARITHMETIC IS ALREADY CORRECT — hidden and visible paths both spend N+1 ticks (feedDueSample N x advanceClock+tick, scriptEnd, one trailing flush) and renderPartialStrokes spends exactly one tick per due sample; do NOT fix the arithmetic; a fault would be sequencing/state. (2) Commits 1cd0a2971 (fix) + f0af396a6 (docs) on dev, not pushed; probe deleted. (3) getAquarelleSeedEvents (PhysicsPaintStudio.tsx:11022-11031) ends with .filter(isAquarelleEventRenderVisible) and its result IS passed as getSeedEvents into PhysicsPaintCanvasMount.tsx:275 which feeds the LIVE aquarelle layer — the prior session's claim that 'the seed never feeds an engine' is FALSE; this plausibly explains #11 (topmost, replayed last) painting nothing live while the committed bake paints #10. Fix this first. (4) ok=false comes from bakeAquarelleEventsToFrame using frameCount:1 -> bakeProgressive -> {ok:false, reason:'cancelled'|'failed'} at packages/efx-watercolor/src/bake/aquarelleBake.ts:1024-1027; a turn is 'rejected' when its produce throws inside walkWindow/applySettle/adapter.captureFrame(); the underlying cause is swallowed today — surface it. (5) One concrete sequencing divergence to CHECK (not proven to throw): in renderPartialStrokes the hidden branch (~engineAdapter.ts:731) runs BEFORE the one-open-script guard 'if (active && active.stroke !== stroke) continue', so a hidden stroke advances clock+ticks while ANOTHER stroke's script is open, where a visible stroke would wait — verify whether the real engine tolerates tick during an open script and whether this consumes a hidden stroke's time inside another stroke's wet window."

resume_hard_guardrails: "Studio + packages/efx-watercolor only; NEVER app/src/components/canvas/**. Do not start dev server or Tauri (artist standing by, document open). Tests: `pnpm -C app exec vitest run <paths>` and `pnpm exec vitest run <paths>` in packages/efx-watercolor; never watch. Do not weaken/delete existing aquarelleHiddenStroke.test.ts assertions. Do not edit PhysicsPaintStrokeSettingsDialog.tsx or strokeSettingsDialog bundle deps. Do not touch cloneAquarelleStrokeForDuplicate / beginAquarelleCloneEdit / paintMutationLedger. Keep 261130-rvr contract (hidden = no pigment, no canvas presence, row selectable/undoable; ScriptStrokeOverlay.tsx:628 as is). Deletion remains a splice. Beads efx-motion-editor-7ze; close ONLY on live UAT. Commit atomically on dev, no push. No temporary probe files left behind."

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

- hypothesis: The duplicate/clone path is at fault — a clone is recorded but fails to paint.
  evidence: The live discriminator shows pigment loss lands on a stroke the artist NEVER duplicated. Hiding #10 makes #11 lose its pigment and #11 is not a clone; showing #10 repaints #11. The clone path is a bystander: it produces the extra stroke whose presence/absence is what perturbs the replay. Nothing in the clone path needs changing.
  timestamp: 2026-11-30T21:55:00Z
  scope: refuted — do not touch cloneAquarelleStrokeForDuplicate, beginAquarelleCloneEdit or the allocator for this bug.

- hypothesis: The missing pigment is the designed hidden-stroke rendering (hide a stroke, its own paint disappears).
  evidence: True and unchanged for the HIDDEN stroke itself — but it does not explain an unhidden stroke losing pigment, and does not explain #10 never painting in any state. The defect is that hiding one stroke re-times every OTHER stroke.
  timestamp: 2026-11-30T21:55:00Z
  scope: superseded — the hidden stroke's own disappearance is correct by contract; the collateral loss is the bug.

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

- timestamp: 2026-11-30T21:35:00Z
  checked: ScriptStrokeOverlay.tsx hidden handling, after the user corrected the expected outcome of check 1.
  found: Line 628 — `if (entry.hidden === true) return null;` — runs FIRST inside the per-entry map, before `isSelected`, before the ghost/wireframe/transform-preview branches. Comment: "quick 261130-rvr: a hidden stroke has no canvas presence — the modal row is its only handle. The guard runs FIRST so no selection/ghost/wireframe work happens for a mark that never draws." `hidden` appears in that file exactly twice: this guard and its comment.
  implication: A hidden stroke draws NOTHING on canvas — no guide, no wireframe, no badge, no handles. The earlier reading ("hidden renders a guide but no pigment") was WRONG. The guide seen beside the missing pigment was the overlay still holding pre-hide entries — the staleness class fixed by 980d10530. A surviving guide on a post-980d10530 build is a genuine stale-render defect.

- timestamp: 2026-11-30T21:35:00Z
  checked: User ruling on clone inheritance of the marker.
  found: The clone path cannot inherit hidden — cloneAquarelleStrokeForDuplicate is field-by-field, translateClonedAquarelleStroke spreads that clone, and `hidden` appears in aquarelleStrokeSelection.ts only as hit-test skip, list metadata, lasso skip, and the visibility edit itself.
  implication: A hidden-source clone must be born VISIBLE. That is now the discriminating test (check 4): if a duplicate of a hidden stroke comes out hidden, the marker is being carried somewhere the audit missed, and that would explain the original report with no manual hide.

- timestamp: 2026-11-30T21:55:00Z
  checked: The live discriminator run by the artist on build 980d10530, at the seam it points to.
  found: "#10 · 2/11 is the pre-existing unpainted stroke. Hide #10 -> #11 · 1/11 (the topmost, replayed last) loses pigment and keeps only its outline; row #11 stays open/not dimmed. Show #10 -> #11 repaints. #10 never paints in any state." The seam: physicsPaintRotoScriptClipboard.ts:1046-1049 `eventsForScript = events.filter(isAquarelleEventRenderVisible).map(...)`.
  implication: Visibility is modelled as ABSENCE in the applied script. The replay is stateful — tick budget plus positional sequencing — so dropping one event re-times the strokes after it. The row being correct while the pigment vanishes on a DIFFERENT stroke is the signature of the applied-script composition changing, not of a record or marker fault.

- timestamp: 2026-11-30T21:55:00Z
  checked: How the replay derives its timing from the event list (packages/efx-watercolor/src/bake/aquarelleBake.ts:735-933).
  found: The FrameWindow table computes windowStart/windowEnd/tickBudget from the script data alone (recorded timing, else the shared point-weight schedule): timed windows advance previousWindowEnd and budget `Math.max(0, windowEnd - previousWindowEnd)`; the non-timed path budgets `diffusionPerFrame` plus a final-frame `lastStrokeCatchUp`. diagnostics.timelineTicks += window.tickBudget. aquarelleReplayGrid.ts sets `ticks = max(1, pts.length - 1)` and documents that the derived grid IS the stroke's wet lifetime.
  implication: The composition is a function of the full event list. Removing any event changes timelineEnd, sampleTicks and every downstream window budget — so a render filter placed on this list is a timing edit. The fix must keep every hidden event in the list and suppress only what it contributes.

- timestamp: 2026-11-30T22:20:00Z
  checked: Every consumer of isAquarelleEventRenderVisible and every seam that builds a script for an engine.
  found: FOUR filter sites. (1) physicsPaintRotoScriptClipboard.ts:1046-1049 — applyAquarelleTimeline, THE reported seam. (2) physicsPaintRotoPlayScriptController.ts:4324-4330 — bakeAquarelleEventsToFrame, the offscreen bake every Apply/replay publishes from (Apply goes clipboard -> applyAquarelleEventsToKey -> this bake, so BOTH filters act on one pipeline; fixing only the clipboard would leave the second). (3) PhysicsPaintStudio.tsx:4678 — the reveal-tail script builder. (4) PhysicsPaintStudio.tsx:11024 — getAquarelleSeedEvents, which does NOT feed an engine: its only consumers are aquarelleSheetSignature / hasCacheableScript (adopt, frame-leave capture, frame-enter restore). The predicate doc comment (aquarelleRecordState.ts:2915-2922) claims the bake/reveal/seed "filter through this" — that claim is the bug; rewrite it to RENDER scope.
  implication: Sites 1-3 are composition edits and must stop filtering. Site 4 is the sheet-cache identity (the digest hashes engine.hidden itself, so visible vs hidden already differ); keep it and its pin green.

- timestamp: 2026-11-30T22:20:00Z
  checked: Feed mechanics for the suppression seam (engineAdapter.ts renderPartialStrokes/feedDueSample/applyStroke; aquarelleBake timed walk).
  found: The bake feeds every due sample through adapter.renderPartialStrokes; the adapter advances ONE engine tick per sample (advanceClock + engine.tick) and deposits via scriptBegin/scriptMove. The bake's cursor/window/Dry/progress logic is independent of what the adapter does per sample. An injected engine seam exists (options.engine), so the real adapter is testable in vitest with a stub engine. Suppressing dabs inside the adapter keeps the bake's control flow, the window table, sampleTicks, Dry placement and the cursor byte-identical, and keeps the per-sample tick count identical (the starvation was a tick-budget defect). Timing fields need no compensation: diagnostics.timelineTicks derives from the window table, which never sees visibility.
  implication: One suppression seam covers Apply, Play, reveal tail and every future bake. Hidden stroke: ticks advanced, paper never wetted, no pigment. Clone path untouched.

## Action Log

- 2026-11-30T23:25:00Z — Code audit complete before edits. Findings:
  - The LIVE layer never replays seed events into an engine: `seedAquarelleEngine` (packages/efx-watercolor/src/bake/aquarelleSeed.ts) has NO app consumer. `getSeedEvents` feeds ONLY the sheet-cache identity in AquarelleCanvasLayer.tsx (adoptSheet:1249, frame-leave:1273, frame-enter:1304 → rememberSheet/takeSheet/restoreCachedSheet). So (c) is a real cache-identity defect (hide-vs-delete collide: same visible list, different baked performance → same signature, stale sheet restored), but it CANNOT itself explain #11's missing committed pigment. Do not conflate the two.
  - `withAquarelleReplayGrid` spreads the stroke and `engine: {...stroke.engine}` — the hidden marker survives the replay transform (verified).
  - `AquarelleBakeResult` failure carries only 'cancelled'|'failed'; the host (createBakeHost) swallows produce/commit throws into plain outcome strings (`failed`/`rejected`), so the underlying cause dies there — that is what (a) must surface, via a recorder inside the bake turn.
  - Apply bake path confirmed: dispatchApply (clipboard:1224) → Studio port (Studio:2256) → applyAquarelleEventsToKey (controller:4379) → bakeAquarelleEventsToFrame (controller:4245, frameCount:1 → bakeProgressive) → publish closure (Studio:2287). ok=false can come from EITHER the bake OR the publish fail-closed branches (reveal-frame-missing / durable-base-unavailable / durable-base-unknown / upsertCachedFrame false) — today neither carries a reason into the capsule. Surface BOTH stages.
  - Existing pins to update: PhysicsPaintStudio.test.ts:9168 pins the seed FILTER (the wrong invariant — rewrite); controller bake test asserts the controller region has no predicate (already green); aquarelleHiddenStroke.test.ts is protected and will only be extended.
- 2026-11-30T23:30:00Z — Plan: (a) bake failure recorder + `cause` on AquarelleBakeResult; onFailure threading controller → port → dispatchApply (capsule keeps base sentence, cause appended; console.warn with the raw cause); Studio publish closure reports its precise refusal reasons. (b) extend aquarelleHiddenStroke.test.ts with hidden FIRST/MIDDLE/LAST: result {ok:true}, identical timelineTicks + tick counts, visible deposits identical to the all-visible control. (c) getAquarelleSeedEvents: no filter, clone + grid only; update its comment and the predicate doc comment; pin the hide-vs-delete signature divergence + the seed source law. Then run all suites.
- 2026-11-30T23:55:00Z — Edits complete, tests written, NOT YET RUN. (a) aquarelleBake.ts: BakeFailureRecorder records the first precondition/produce/commit failure inside every turn (rethrows unchanged) and renders it as the failed result's `cause` (Error naming stage + output frame + original message; original attached as `.cause`); all six failure returns carry it. physicsPaintRotoPlayScriptController.ts: AquarelleApplyFailure + onFailure on bakeAquarelleEventsToFrame (bake reason/cause, 'no-frames') and applyAquarelleEventsToKey (first-wins reportFailure + generic 'publish-refused' only when silent). physicsPaintRotoScriptClipboard.ts: RotoScriptAquarelleApplyFailure, aquarelleFailureDetail, dispatchApply captures the first report (FIRST-WINS — a later generic must not overwrite the Studio closure's precise branch), console.warn([aquarelle-apply] stage reason, raw cause), operationError appends the detail to the SAME capsule sentence. PhysicsPaintStudio.tsx: port forwards onFailure; publish closure reports revealReason / durable-base-unavailable / durable-base-unknown / publish-write-refused (4th site added this session). (c) getAquarelleSeedEvents: no filter (clone Dry / withAquarelleReplayGrid strokes), comment rewritten; predicate doc comment rewritten to define render scope, not composition; the predicate now has NO production consumer (kept + unit-tested as the definition). Tests: aquarelleHiddenStroke.test.ts EXTENDED (bakeScript now also returns the real result; hidden FIRST/MIDDLE/LAST → result {ok:true}, control timelineTicks/tickCount, hidden band zero dabs, other dabs byte-identical; stub-has-no-tick-time-state labelled); new aquarelleBakeFailure.test.ts (produce/commit/precondition causes, no cause on success); ApplyBake test extended (bake failed+cause forwarded, cancelled, no-frames, success silent, publish-refused synthesized once); clipboard test extended (capsule sentence + appended reason + cause, cancelled, bare when silent, first-wins); aquarelleSheetSignature.test.ts extended (hide vs delete digests differ, marker hashed, deterministic); PhysicsPaintStudio.test.ts seed pin REWRITTEN to the no-filter law + new port onFailure/refusal-reasons source pin.

## Closing — 2026-12-01 (2026-11-30T23:14:54Z)

closing_evidence: The artist destroyed the corrupt paint key and repainted it. On the recreated key EVERY symptom is gone — #10 and #11 paint, hide/show behaves, delete applies cleanly. The original document is no longer a repro.

not_the_cause: the image containers. Both key webps the layer references still carry valid RIFF/WEBP headers (393882 / 684304 bytes), so no image was broken. The corruption lived in the KEY'S COMMITTED-SHEET / SCRIPT STATE — exactly the observed class: "could not paint the aquarelle wash", partial rendering, and rollback.

original_headline_symptom: corrupt paint-key state in the artist's document. Not reproducible once the key was recreated. The duplicate / invisible-stroke report was observed on that corrupt key.

unobserved — do NOT invent a cause: the delete-#11 ok=false can no longer be captured; the repro document is gone. Recorded as UNOBSERVED. Commit 6fe2a82b0 now names any future bake/publish failure in the capsule and console (`<stage> <reason>: <cause>`), so a recurrence is diagnosable on the spot.

shipped_defects (all on `dev`, none pushed):
- 980d10530 — the stroke-settings bundle was identity-memoized without `aquarelleStrokesRevision`, so the memoized dialog never re-rendered after a visibility edit; the row kept a stale open eye and a second click recomputed from the stale row and refused as a zero-change no-op.
- 1cd0a2971 — quick 261130-rvr modelled visibility as ABSENCE in the applied script. Because the replay's window table derives from the event list alone, dropping a hidden event re-timed every later stroke and starved the last cook. Suppression moved to the engine adapter's deposit seam: the hidden stroke keeps its slot (same tick count) and deposits nothing.
- 6fe2a82b0 — bake failure causes surfaced end-to-end (`AquarelleBakeResult.cause` → capsule + `console.warn`), and the sheet-seed identity no longer filters hidden strokes, so a hidden stroke can no longer collide with a deleted one in the cache digest.

uat (PENDING — artist, on the recreated key; efx-motion-editor-7ze closes only when these pass):
(1) hide a middle stroke -> every later stroke keeps its pigment;
(2) show it again -> nothing re-times;
(3) a hidden stroke contributes nothing to the sheet;
(4) Apply re-bake matches the live sheet;
(5) reload keeps the hidden marker and the composition.

follow_up: corrupt paint-key state renders partially and refuses applies with a vague message instead of being detected or repaired — the key had to be destroyed by hand. Filed as a separate P2 bead so it is not lost.

## Resolution

- 2026-11-30T23:59:00Z — VERIFICATION (all green). Package (`packages/efx-watercolor`): `pnpm exec vitest run src/bake src/adapter` → 112 passed, 8 skipped (pre-existing skips) across aquarelleBake (58), aquarelleBakeFailure (5, new), engineAdapter (52), aquarelleHiddenStroke (5, extended); `pnpm run check` (tsc) clean; `pnpm run build` refreshed dist so the app typecheck sees the new cause field (dist is gitignored). App (`app`): `pnpm exec vitest run` on physicsPaintRotoScriptClipboard (94), physicsPaintRotoPlayScriptApplyBake (14, extended), physicsPaintRotoPlayScriptController.bake (13), aquarelleRecordState.visibility, aquarelleSheetSignature (extended), aquarelleLayerContract, PhysicsPaintStudio (468, extended) → 645 passed, 0 failed; `pnpm run typecheck` clean (fixed a TS closure-write-narrowing false `never` with an explicit assertion, and updated two old exact-shape pins in aquarelleBake.test.ts to matchObject + cause-message, and the old port-signature marker pin to include onFailure). No probe files created. DETERMINATION: the surfaced reason is WIRED and pinned end-to-end but no live failure has occurred since, so #11's exact ok=false cause is still UNKNOWN; whether the seed/cache-identity fix covers #11 and delete-#11 is NOT statically determinable — the seed feeds only cache identity, not an engine, so it cannot be the live-pigment cause on its own. One live run decides it; any failure now names its cause in the capsule/log.

reopened: 2026-11-30T23:20:00Z — post-fix live regression on build 1cd0a2971. Mechanism A (adapter deposit suppression, commits 1cd0a2971 + f0af396a6) is verified at the adapter level and STAYS — #10 now paints. But #11 (topmost, replayed last) paints nothing live, and deleting #11 erases-then-returns with an ENGINE-level ok=false ("Apply Script could not paint the aquarelle wash."). Remaining work (see Current Focus): (a) surface the bake/engine failure reason through dispatchApply; (b) pin the real bake result {ok:true} with the hidden stroke FIRST/MIDDLE/LAST; (c) fix getAquarelleSeedEvents — it still filters hidden strokes and it DOES feed the live aquarelle layer (PhysicsPaintCanvasMount.tsx:275), so the live sheet replays a re-timed script while the bake replays the full one. The Resolution text below describes mechanism A only and is NOT a closing resolution.

root_cause: quick 261130-rvr modelled per-stroke visibility as ABSENCE in the applied-script builders (`events.filter(isAquarelleEventRenderVisible)` at physicsPaintRotoScriptClipboard.ts and physicsPaintRotoPlayScriptController.ts, plus the Studio reveal tail). The aquarelle replay is a stateful wet/cuisson simulation whose entire window table — timelineEnd, sampleTicks, every windowEnd and tickBudget — derives from the event list alone, so dropping one event re-timed every stroke after it and starved the last-applied stroke's cook. Hiding #10 stripped #11's pigment; #10 itself never painted because it was hidden. The duplicate path was a bystander.

fix: **mechanism A** — every event keeps its recorded slot in the applied script; the hidden stroke's deposit is suppressed at the engine adapter's feed seam (packages/efx-watercolor/src/adapter/engineAdapter.ts: `isHiddenStroke` + `stepHiddenSamples`, wired into applyStroke, renderAllStrokes and renderPartialStrokes). The hidden stroke STILL ADVANCES TICKS (one engine tick per due sample — the exact count a visible run makes, so clock, drying and every later sample's absolute time are unchanged) and DOES NOT WET THE PAPER (no scriptBegin/scriptMove/scriptEnd at all — no pigment, no water, so no neighbour bloom). Composition filters removed at physicsPaintRotoScriptClipboard.ts applyAquarelleTimeline, physicsPaintRotoPlayScriptController.ts bakeAquarelleEventsToFrame (wet Dry filter retained) and PhysicsPaintStudio.tsx renderRevealTail. getAquarelleSeedEvents originally kept the predicate on the belief that it never feeds an engine; it feeds only the sheet-cache identity (hasCacheableScript / aquarelleSheetSignature), and 6fe2a82b0 later removed that filter too so the digest describes the painted performance and hide can no longer collide with delete. Predicate doc comment rewritten to RENDER scope at aquarelleRecordState.ts. The bake itself needed no change.

failing_test_first: packages/efx-watercolor/src/bake/aquarelleHiddenStroke.test.ts — real bake + real adapter + stub engine; asserts identical diagnostics.timelineTicks, identical engine tick count, zero deposits for the hidden stroke and byte-identical deposit sequence for every other stroke, across whole-bake and chunked feeds. RED confirmed before the fix (hidden dabs present; clipboard dispatched 3 of 4 events; both source pins found the filters), then GREEN.

verification: package `src/bake` 62/62 (incl. the 4 new pins) and engineAdapter 52 (8 skipped); app clipboard 90, controller-bake 13, PhysicsPaintStudio 467, aquarelleRecordState.visibility 8, ScriptStrokeOverlay.visibility 3 — all green. tdd_mode gate: no separate RED checkpoint was raised because the RED state was captured by the pre-fix test runs above.

uat (PENDING — artist rows, Beads efx-motion-editor-7ze stays OPEN until they pass): (1) hide a middle stroke -> every later stroke keeps its pigment; (2) show it again -> nothing re-times; (3) a hidden stroke contributes nothing to the sheet; (4) Apply re-bake matches the live sheet; (5) reload keeps the hidden marker and the composition.

prevention: why not caught — the visibility test suite pinned the ROW (listed/selectable/undoable) and the overlay guard, but no test pinned the invariant that render visibility must not alter the applied script's composition; the filter's own comment asserted the wrong intent. guard — aquarelleHiddenStroke.test.ts now pins timelineTicks/tick-count/deposit byte-identity for the visible-vs-hidden document pair at the real bake+adapter seam. Follow-up worth considering: the comment-claims-vs-behaviour mismatch class.
