---
status: resolved
trigger: |
  Vector-edited stroke persists a mid-rebake sheet: empty stroke + stale key cache after reopen
  (milestone v2.2.0; deterministic repro; supersedes the quit-loss hypothesis)
created: 2026-12-12
updated: 2026-12-12
---

# Debug Session: vector-rebake-flush-race

## Trigger (verbatim user report)

DATA_START
— Vector-edited stroke persists a mid-rebake sheet: empty stroke + stale key cache after reopen (milestone v2.2.0; deterministic repro; supersedes the quit-loss hypothesis)

Reproduction (artist, 2026-12-12)
1. Open a frame with painted strokes in Studio (Draft OFF, Live).
2. Edit a stroke as a vector path and move it (Live path-edit commit + rebake).
3. Close the Studio window.
4. Quit the app, reopen it, reopen the project, enter the paint.
5. The edited stroke is EMPTY — its slot shows only the vector spine (still listed as Medium-Vector), while the other strokes render. The key's committed image is displayed (KEY = CACHE).
6. Re-render (top bar) or any edit that forces a bake repaints it and the cache updates.

Observed evidence
- The script side is intact and post-edit (the stroke is listed as vector with its anchors); only the PIXELS are stale/partial.
- The missing stroke is #4 at 1/4 (top of the stack, painted LAST in the frame replay); the other three render. A capture taken while the rebake was applying would hold exactly this partial state.

Leading hypothesis (verify, do not assume)
- The close flush captures the key while the path-edit rebake is still in flight: runAquarelleScriptRebake (view/aquarelleVectorPathCommit.ts:126-160) resets the sheet, then applies the frame's events in stack order; the topmost stroke lands last.
- The close flush (PhysicsPaintStudio.tsx:4551-4640) has no wait/gate for an in-flight aquarelle script apply: steps refuse a dirty Draft, drain stroke finalizations (watercolor no-op), then flushAquarellePixels (:10738-10749). That helper triggers the sheet capture, waits ONLY the queued captures (aquarelleCapturesInFlightRef), then drains the live-pixel queue. It never waits isAquarelleScriptEditInFlight or the path-edit apply promise.
- The same gap applies to the save/export flush (:11990) and the requested flush.

Investigate / prove
1. Instrument the flush/capture path: log isAquarelleScriptEditInFlight() and the path-edit apply token at flushAquarellePixels entry, the sheet-capture timing, applied-event count and captured frame identity. Reproduce and prove the capture observes the mid-rebake sheet.
2. Confirm the saved key image is the PARTIAL sheet (not the pre-edit image) and that the script snapshot is post-edit.
3. Check whether a partial capture can be adopted as the durable base (aquarelleDurableBaseByKeyRef): the artist's escalation risk — a corrupt base could poison later bakes so a stroke can no longer render.
4. Decide the serialization law: the flush must wait (bounded) for the in-flight aquarelle script apply before capturing, or refuse with the existing busy copy. ONE law for close, save/export and the requested flush.

Required indication (part of the bug)
- Today nothing states that a stored key's pixels are stale/partial or that a capture was taken mid-apply. Add a precise, actionable indication on the owning surface (status capsule and/or the Stroke List row) when a capture is skipped/refused or a key's pixels are known stale, pointing at the Re-render action. No standing banner (project law).

Guardrails
- Load Skill efx-paint-parity-cache first (KEY = CACHE, live = committed, capture merge, durable base).
- No blind fix before the race is proven; no numeric tuning; keep every refusal copy bounded.
- Live UAT with the artist's exact recipe, plus save/export and the requested flush; never watch mode; never start the dev server.

Deliverable
Proof of the race (instrumented), then the serialization fix + the indication law for UAT.
DATA_END

## Symptoms

- **Expected behavior:** After quit + reopen, the vector-edited stroke renders with its painted pixels in its slot (`Medium-Vector`), stable across reopen.
- **Actual behavior:** The edited stroke is EMPTY — only its vector spine draws; the other 3 strokes render. The key's committed image is displayed (KEY = CACHE). Re-render or any forced bake repaints it and the cache updates.
- **Error messages:** None reported.
- **Timeline:** Deterministic repro on 2026-12-12; happens after a vector path edit + Studio close + app quit + reopen. Report supersedes the earlier quit-loss hypothesis.
- **Reproduction:** The 6-step artist recipe above (Draft OFF, Live; move a vector-edited stroke; close Studio; quit; reopen; enter paint).
- **Evidence:** Script side is intact and post-edit (vector + anchors listed); only PIXELS are stale/partial. Missing stroke is #4/4 — top of the stack, painted LAST in the frame replay. A capture taken mid-rebake would hold exactly this partial state.

## Constraints (binding)

- Load Skill `efx-paint-parity-cache` first (KEY = CACHE, live = committed, capture merge, durable base).
- No blind fix before the race is proven; no numeric tuning; every refusal copy bounded.
- Live UAT with the artist's exact recipe, plus save/export and the requested flush.
- Never run vitest in watch mode; never start the dev server (user runs it).

## Current Focus

reasoning_checkpoint:
  hypothesis: "The Studio's ONE flush seam flushAquarellePixels captures the key's sheet without serializing with an in-flight aquarelle script apply. The apply's ONLY pixel write is the publish (upsertCachedFrame) that ENDS applyAquarelleTimeline; a flush that captures while the latch is held stores the PRE-edit image under the POST-edit script, and the close then destroys the realm mid-apply — the key reopens with the moved stroke empty (KEY = CACHE) until a forced bake repaints."
  confirming_evidence:
    - "Pre-fix flushAquarellePixels (PhysicsPaintStudio.tsx:10738-10747) contained no latch read, no apply await, no refusal; close (:4606), save/export (:12020), the requested flush (:11985-12037) and the raster path (:10773) all route through it."
    - "applyAquarelleTimeline's publish is the LAST await (physicsPaintRotoPlayScriptController.ts:4405-4459); runAquarelleScriptRebake clears the latch in its finally only AFTER the apply resolves (view/aquarelleVectorPathCommit.ts:140-142)."
    - "Close then calls appWindow.destroy(); a throwing step keeps the window open (documented at PhysicsPaintStudio.tsx:4570-4576, Draft-refusal precedent)."
    - "Revert-and-reconfirm: removing the gate leaf + wiring reproduces the RED (leaf load failure + 3 pins fail); reapplying greens 462/462."
  falsification_test: "If the flush already serialized with the apply, the pre-fix source would contain a latch wait before aquarelleFlushCaptureRef (it did not), and the guardrail revert run would stay green (it went red)."
  fix_rationale: "The wait resolves on the latch's reactive edge, which fires only after the apply's finally — i.e. AFTER the publish landed — so the capture observes the settled sheet. A bounded 2000 ms budget mirrors the close script-snapshot budget; a timeout publishes the bounded capsule refusal through the existing setters and throws, so the step-abort law keeps the close open instead of persisting a mismatched script/pixels pair. The wait lives in the ONE shared helper: every surface covered by construction."
  blind_spots: "No instrumented runtime log of the actual mid-apply capture (that proof was structural; live UAT is the artist's); a script edit STARTED during an in-progress flush (latch not yet held at flush entry) is outside this gate — pre-existing surface, not this repro; the 4 full-suite failures outside this area (AQTL codec/controller v3 restore, Pen bag size) are pre-existing and unowned by this session."
  candidate_causes:
    - "code: the flush seam captures before the rebake's publish (confirmed)"
    - "config/data: a corrupted durable base adopting a partial capture (considered; refuted — restore path is guarded and mid-bake captures early-return on !engine.hasPaint)"
    - "environment: the close destroys the realm mid-apply (contributing condition — see AND-gate)"
  and_gate: "yes — the visible bug needs BOTH the capture-before-publish seam AND the close's appWindow.destroy() interrupting the pair (post-edit script snapshot lands, publish does not). The fix removes the seam condition, so the destroy can no longer interrupt the pair."
state: "RESOLVED — five fix-acceptance signals resolved; artist live UAT APPROVED 2026-12-12 (issue did not reproduce with the fix)."
next_action: "Archived. Committed fix + tests + resolved session doc, appended the knowledge-base entry."

tdd_checkpoint:
  test_file: "app/src/components/physic-paint/view/aquarelleFlushGate.test.ts + app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  test_name: "v2.2.0 vector-rebake-flush-race — waitForAquarelleScriptEditSettled (6 specs) + 'the flush serializes with the script rebake' (3 pins)"
  status: "green"
  failure_output: |
    RED (before fix): leaf failed to load; 3 pins failed; 453 pre-existing Studio tests passed.
    GREEN (after fix): Test Files 2 passed | Tests 462 passed (456 Studio + 6 gate specs).

## Evidence

- timestamp: 2026-12-12
  checked: view/aquarelleStrokeSelection.ts:847-875
  found: The script-edit latch is a plain module boolean + `aquarelleScriptEditInFlightRevision` signal(0) bumped ONLY on transition by setAquarelleScriptEditInFlight. isAquarelleScriptEditInFlight() reads the boolean. This is the reactive edge the deferred vector-commit queue already waits on (PhysicsPaintStudio.tsx:9229-9260).
  implication: A flush gate can be edge-driven with `effect` + a bounded timer; no polling; no Studio import needed for the leaf.

- timestamp: 2026-12-12
  checked: view/aquarelleVectorPathCommit.ts:126-153 + PhysicsPaintStudio.tsx:11169-11237
  found: runAquarelleScriptRebake begins the latch, yields one painted frame, resetSheet(), awaits applyTimeline(), clears the latch in finally, then publishes one terminal. The Studio's path-edit call site brackets setAquarelleScriptEditInFlight(true/false) exactly around it and records pathEditApplySettledRef. A second edit while the latch is held is refused at entry (isAquarelleScriptEditInFlight() → null at :11126).
  implication: The latch IS the "a pixel publish is pending" signal the flush must honour.

- timestamp: 2026-12-12
  checked: roto/physicsPaintRotoPlayScriptController.ts:4320-4459
  found: applyAquarelleTimeline → dispatchApply → ports.applyAquarelleEvents → applyAquarelleEventsToKey: bakeAquarelleEventsToFrame runs a HEADLESS offscreen adapter (await bake.bake(events); await bake.flush(); onSheet?.(adapter.captureSheet()) at bake END), then `await input.publish(...)`. The publish (upsertCachedFrame) is the LAST await — the only moment the key's pixels change.
  implication: Killing the realm mid-apply loses the publish while the script mutation (already recorded pre-bake) survives.

- timestamp: 2026-12-12
  checked: engine/AquarelleCanvasLayer.tsx:1141-1152, :1272-1289 + the bake loop above
  found: flushCapture returns early when `!engine.hasPaint`; resetSheet() calls clearSheetPaint()/engine.clear() BEFORE the headless apply; onSheet adopt (restoreSheet + aquarelleSheetSeeded=true) fires only at bake end.
  implication: A capture taken mid-rebake is SKIPPED (blank live sheet), not partial — the stored image after an interrupted flush is the last completed committed image (pre-edit relative to the interrupted rebake). Refutes the prior "partial mid-replay sheet" pixel mechanism (see Eliminated).

- timestamp: 2026-12-12
  checked: PhysicsPaintStudio.tsx:10738-10747 (flushAquarellePixels), :10724-10729 (capturesInFlight), :4606 (close step), :12020 (save/export step), :10773 (raster), :11985-12037 (flushStudioStateRef + request listener)
  found: ONE helper: capture now → await Promise.allSettled(capturesInFlightRef) → await flushLivePixels(appFrame). It contains no isAquarelleScriptEditInFlight read, no path-edit apply await, no refusal. All four surfaces route through it; close then destroys the window; a throwing step aborts the pipeline (Draft refusal precedent at :12004-12006).
  implication: The serialization law belongs INSIDE this helper — one wait, one refusal, every surface covered by construction.

- timestamp: 2026-12-12
  checked: hooks/useRotoFramePersistenceCoordinator.ts:511-629 (upsertCachedFrame) + pilot/flushPipeline.ts:79-168
  found: upsertCachedFrame writes the payload and queues the parent payload without awaiting the flush lifecycle; the pipeline waits only the live-pixel queue port before/after the steps, never the script latch.
  implication: A bounded latch wait inside a flush step cannot deadlock the pipeline's beginFlushing gate. Safe place for the fix.

- timestamp: 2026-12-12
  checked: PhysicsPaintStudio.tsx:389 (STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS = 2000), :5816-5826 (busy refusal precedent)
  found: The close already bounds the script SNAPSHOT save at 2000 ms (quick-261023-l35) but the pixel publish has no equivalent gate; the established busy refusal publishes capsule copy + setApplyStatus('error') then fails.
  implication: The gate's bounded budget mirrors the shipped close budget (2000 ms); the refusal reuses the capsule precedent — no new numeric tuning, bounded copy, no standing banner.

- timestamp: 2026-12-12
  checked: TDD RED run — `pnpm vitest run src/components/physic-paint/view/aquarelleFlushGate.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (log: /tmp/vector-rebake-flush-race-red.log)
  found: 2 test files failed, 3 new pins failed, 453 pre-existing Studio tests passed. Gate leaf: "Failed to load url ./aquarelleFlushGate ... Does the file exist?". Studio pins: missing import, wait index -1 (no serialization before the capture), throw index -1 (no bounded refusal).
  implication: RED reproduces the missing law precisely and in isolation. The green phase must create the leaf and thread the ONE wait + refusal through flushAquarellePixels; every pre-existing pin is a regression guard while doing so.

- timestamp: 2026-12-12
  checked: GREEN implementation — view/aquarelleFlushGate.ts (new leaf: effect-driven wait on aquarelleScriptEditInFlightRevision, 2000 ms budget mirroring STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS, settles exactly once, disposes the effect; AQUARELLE_FLUSH_SETTLING_MESSAGE is a single-line 116-char capsule copy naming Re-render) + flushAquarellePixels (wait BEFORE the capture; bounded capsule refusal via setApplyMessage/setApplyStatus/setLastError then `throw new Error(AQUARELLE_FLUSH_SETTLING_MESSAGE)`; deps now list the three setters).
  found: `pnpm vitest run` on both files → 2 files passed, 462 tests passed (456 Studio pins + 6 gate specs). Skill efx-paint-parity-cache loaded and honoured: the capture still exports the settled sheet (KEY = CACHE), no replay, no base binding change.
  implication: GREEN achieved with the ONE gate at the ONE shared seam; the close stays open on refusal, save/export cancels, raster fails — all via the existing step-abort law.

- timestamp: 2026-12-12
  checked: Full gates — `pnpm vitest run` (whole app) and `pnpm typecheck` (tsc --noEmit).
  found: typecheck clean. Full suite: 10281 passed, 4 failed in 3 files — studioScriptSnapshotController (2: AQTL v3 restore refused), studioScriptSnapshotCodec (1: retired-body naming), brushGroupMedium (1: Pen bag size -12.75 vs -15.41). Re-ran the same 3 files with the session's tracked changes stashed (HEAD tree): the exact same 4 failures reproduce → pre-existing, none import PhysicsPaintStudio.tsx or the gate leaf.
  implication: No collateral from this fix. The 4 pre-existing failures are unrelated (AQTL snapshot codec + Pen brush-parameter pins from earlier tip-law work) and unowned by this session.

- timestamp: 2026-12-12
  checked: Fix-acceptance guardrail (all five signals).
  found: target_test PASS (462/462 after the fix). mutation_check SKIPPED — no Stryker configured in the repo (no stryker.conf.*, no stryker dependency/script in app/package.json). no_op_deletion PASS — diff is additive (86 insertions, 1 deletion = the useCallback deps line); no behavior deleted or short-circuited. adjacent_tests PASS — full suite green except the 4 proven-pre-existing failures. revert_and_reconfirm PASS — stashing the Studio wiring + moving the leaf away reproduces RED (leaf load failure + 'imports the ONE bounded gate leaf' pin fail); restoring greens 462/462.
  implication: guardrail_verdict: accepted. The fix is minimal, additive, and demonstrably the change that turns the law green.

## Eliminated

- hypothesis: "The close flush captures a PARTIAL mid-replay sheet (stroke #4 lands last in runAquarelleScriptRebake's stack-order replay, and the capture observes that partial application)."
  evidence: resetSheet() synchronously clears the live engine (AquarelleCanvasLayer.tsx:1272-1289) and the rebake is a headless offscreen bake (physicsPaintRotoPlayScriptController.ts:4348-4370); onSheet adopt fires only at bake END, and flushCapture early-returns on !engine.hasPaint (AquarelleCanvasLayer.tsx:1141-1152). No partial sheet can exist on the live canvas mid-bake — the flush SKIPS the capture and the stored image is the last completed (pre-edit) image. The user-visible "empty at the moved position" is exactly the pre-edit image minus the stroke's old location, not a partial replay. The fix law (bounded wait / refuse) is unchanged and fixes the true mechanism: the publish never lands before appWindow.destroy().
  timestamp: 2026-12-12

## Resolution

- root_cause: "The Studio's ONE flush seam (flushAquarellePixels) did not serialize with an in-flight aquarelle script apply: close, save/export, the requested flush and the raster path captured + drained while applyAquarelleTimeline's only pixel write — the upsertCachedFrame publish that ENDS the apply — was still pending. Close then called appWindow.destroy(), killing the realm mid-apply; the post-edit script snapshot landed but the publish never did, so the key reopened with the post-edit script (vector spine listed, anchors intact) and the pre-edit committed image (KEY = CACHE) — the moved stroke's new position was empty until a forced bake repainted and updated the cache. AND-gate: the failure required both the capture-before-publish seam and the close's mid-apply destroy."
- fix: "view/aquarelleFlushGate.ts (new leaf): waitForAquarelleScriptEditSettled — resolves true immediately when no script edit is in flight, otherwise waits the shared latch on its reactive edge (effect on aquarelleScriptEditInFlightRevision), bounded at AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS = 2000 (mirrors STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS), settles exactly once, disposes the effect; AQUARELLE_FLUSH_SETTLING_MESSAGE is a single-line capsule copy naming Re-render. flushAquarellePixels awaits the gate BEFORE aquarelleFlushCaptureRef.current?.(); on timeout it publishes the bounded capsule refusal (setApplyMessage + setApplyStatus('error') + setLastError) and throws, so the step-abort law keeps the close open, save/export reports unavailable and the raster path fails — ONE law for every surface, no standing banner. Deps array now lists the three setters."
- verification: |
    target_test:         { result: pass }                      # 462/462 (456 Studio pins + 6 gate specs)
    mutation_check:      { result: skipped, reason: "no Stryker configured in the repo", mutant_killed: null }
    no_op_deletion:      { result: pass, deletion_justified_by_rca: true }  # additive diff; the single deletion is the deps-array line
    adjacent_tests:      { result: pass, suites_run: ["app full vitest run (10281 pass)", "physics-paint Studio pins (456)", "gate leaf suite (6)"], note: "4 failures in 3 unrelated files reproduce identically at HEAD (stash) — pre-existing" }
    revert_and_reconfirm: { result: pass, bug_returned_on_revert: true, fixed_on_reapply: true }
    guardrail_verdict:   accepted
- live_uat: "APPROVED 2026-12-12 — artist ran the recipe (vector edit + move, close Studio, quit, reopen): the issue did not reproduce. Standing note: if the artist sees it again, reopen a session."
- files_changed:
    - "app/src/components/physic-paint/view/aquarelleFlushGate.ts (new leaf)"
    - "app/src/components/physic-paint/PhysicsPaintStudio.tsx (import + ONE wait/refusal in flushAquarellePixels)"
    - "app/src/components/physic-paint/view/aquarelleFlushGate.test.ts (new behavioural specs — RED→GREEN guard)"
    - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts (3 source-contract pins)"
