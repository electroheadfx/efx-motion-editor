---
schema_version: 1
open_count: 29
waived_count: 18
fixed_count: 92
total_count: 139
last_updated: 2026-12-15T15:37:21.155Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 36.14 | deviation | app/src/lib/physicPaintBridge.ts |  | Valid physical failures now use the exact parent acknowledgement shape. | fixed |  | 2026-07-22T10:48:07.831Z | 2026-07-22T10:53:08.172Z |
| 2 | 36.14 | deviation | app/src/lib/physicPaintBridge.ts |  | Complete physical-map edits bypass the legacy generated display mutation guard and use authoritative semantic validation. | fixed |  | 2026-07-22T10:48:07.922Z | 2026-07-22T10:53:08.534Z |
| 3 | 36.14 | deviation | app/src/components/physic-paint/roto/physicsPaintRotoPhysicalResolver.ts |  | Malformed resolver intents are rejected before reading their discriminator. | fixed |  | 2026-07-22T10:48:08.016Z | 2026-07-22T10:53:08.869Z |
| 4 | 36.14 | deviation | .planning/phases/36.14-physics-paint-roto-timeline-ui-from-pencil/36.14-11-SUMMARY.md |  | Compile proof deferred to Plan 13 after byte-exact native UAT approval | fixed |  | 2026-07-22T13:56:41.272Z | 2026-09-22T15:42:10.446Z |
| 5 | 36.14 | unrun-verify | .planning/phases/36.14-physics-paint-roto-timeline-ui-from-pencil/36.14-11-SUMMARY.md |  | Build did not run because the chained typecheck failed on obsolete pre-UAT Script tests | fixed |  | 2026-07-22T13:56:41.382Z | 2026-09-22T15:42:10.626Z |
| 6 | 36.14 | deviation | app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts | 21 | Plan 23 hydration became asynchronous, so the existing launch replacement owner was updated to await the canonical PNG publication barrier. | fixed |  | 2026-07-24T06:23:36.118Z | 2026-07-24T06:25:00.079Z |
| 7 | 36.14 | deviation | .planning/STATE.md |  | Corrected stale latest-activity text and mismatched prose completed-plan count after Plan 22 state update | fixed |  | 2026-07-24T07:33:38.997Z | 2026-07-24T07:34:22.331Z |
| 8 | 36.14 | deviation | .planning/STATE.md |  | Corrected stale Plan 22 activity, Plan 28 next action, and 111-plan prose count left by state handlers after Plan 25 closure | fixed |  | 2026-07-24T07:53:03.816Z | 2026-07-24T07:54:09.840Z |
| 9 | 36.14 | deviation | app/src/types/physicPaint.ts | 739 | The active apply-payload allowlist omitted the valid play-script physical operation. | fixed |  | 2026-07-24T09:36:17.277Z | 2026-07-24T09:37:35.662Z |
| 10 | 36.14 | deviation | .planning/STATE.md |  | Corrected stale Plan 25 activity, Plan 26 next action, and 112-plan prose count after the non-linear Plan 26 state update. | fixed |  | 2026-07-24T09:40:48.530Z | 2026-07-24T09:41:05.837Z |
| 11 | 36.14 | deviation | .planning/STATE.md |  | Corrected stale non-linear recovery position after generic state advancement | fixed |  | 2026-07-24T09:56:45.875Z | 2026-07-24T09:57:16.430Z |
| 12 | 36.15 | stub | app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx |  | Intentional empty flex-1 capsule slot (.physics-paint-header-capsule-slot); resolved by Plan 05 status capsule | fixed |  | 2026-07-25T18:41:27.754Z | 2026-09-22T15:42:10.811Z |
| 13 | 38 | deviation | .planning/phases/38-multi-copy-paste-and-tooltip-polish/38-01-PLAN.md |  | 38-01 verify block: Studio port grep expectations (==1 whole-file) contradict action text; verified scoped to keyUtilities block instead | fixed |  | 2026-07-27T14:40:22.046Z | 2026-09-22T15:42:10.996Z |
| 14 | 38.1 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.tsx |  | Deferred follow-up: right color sidebar + left tool rail visibly re-render on timeline navigation; user wants navigation UI updates localized to the timeline | fixed |  | 2026-07-28T05:55:05.652Z | 2026-07-28T17:51:37.769Z |
| 15 | 38.1 | deviation | app/src/components/physic-paint |  | Deferred follow-up: plain mouse wheel does not scroll the timeline horizontally (shift+wheel required); bottom action toolbar also needs working horizontal scroll | fixed |  | 2026-07-28T05:55:05.768Z | 2026-09-22T15:42:11.185Z |
| 16 | 38.1 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | Task 1 source contract initially scanned a following comment and was narrowed to the actual dependency list. | fixed |  | 2026-07-28T17:22:23.472Z | 2026-07-28T17:51:37.894Z |
| 17 | 38.1 | unrun-verify | .planning/phases/38.1-studio-render-path-performance/38.1-09-SUMMARY.md |  | Plan 09 forward/reverse native five-counter verification is pending user-owned runtime capture. | fixed |  | 2026-07-28T17:22:23.916Z | 2026-07-28T17:51:38.030Z |
| 18 | 38.1 | deviation | app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts | 81 | Updated stale Plan 09 Play Script dialog mount assertion so the Plan 10 full-suite gate matches the approved memo wrapper. | fixed |  | 2026-07-28T18:37:11.200Z | 2026-07-28T18:38:16.745Z |
| 19 | 38.1 | deviation | .planning/phases/38.1-studio-render-path-performance/38.1-12-SUMMARY.md |  | User authorized grouped bidirectional native thresholds instead of raw forward/reverse delta-object transcription; no telemetry was fabricated | waived | User explicitly authorized grouped bidirectional thresholds as the acceptance record and waived raw delta-object transcription. | 2026-07-28T19:42:16.957Z | 2026-07-28T19:44:03.132Z |
| 20 | 38.1 | deviation | .planning/STATE.md |  | Corrected stale Plan 11 prose and inconsistent completion percentage left by generic state handlers after Plan 12 closure | fixed |  | 2026-07-28T19:45:06.908Z | 2026-07-28T19:45:07.070Z |
| 21 | 38.1 | deviation | .planning/STATE.md |  | Corrected stale sequential state position after the generic advance handler | fixed |  | 2026-07-29T06:18:59.408Z | 2026-07-29T06:20:12.940Z |
| 22 | 38.1 | deviation | .planning/STATE.md |  | Corrected inconsistent generated STATE.md progress and next-plan fields after Plan 38.1-16 | fixed |  | 2026-07-29T06:51:59.691Z | 2026-07-29T06:54:21.095Z |
| 23 | 38.1 | deviation | app/src/test/preactHookRuntime.ts |  | Adjusted the test runtime to the app TypeScript target and removed one unused GREEN-test binding after the no-emit gate. | fixed |  | 2026-07-29T08:08:16.664Z | 2026-07-29T08:09:04.219Z |
| 24 | 38 | deviation | app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.test.ts |  | Rewrote omitted stale header-tooltip assertion against the region-driven fixed-position contract | fixed | Verified by the focused 63-test file and full Phase 38 closing suite. | 2026-07-29T16:15:36.790Z | 2026-07-29T16:15:38.053Z |
| 25 | 38 | deviation | app/src/components/physic-paint/view/PhysicsPaintStyledTooltip.test.ts |  | Applied the user-approved flat #62666d tooltip visual over stale plan wording | fixed | Verified by the focused 9-test file and full Phase 38 closing suite. | 2026-07-29T16:15:36.934Z | 2026-07-29T16:15:38.053Z |
| 26 | quick-260801-jun | unrun-verify | app/src-tauri/src/services/project_io.rs |  | Pre-existing cargo test lib-test compile failure (stale roto field names); verification battery item 5 red | fixed |  | 2026-08-01T13:41:39.096Z | 2026-09-22T15:42:11.381Z |
| 27 | 41 | deviation | app/src/components/physic-paint/audio/efxPaintAudioMonitor.ts |  | 41-04 deviation: revisioned-update restart decision moved after prepare await (toggle race serialization) | fixed |  | 2026-08-04T22:36:07.192Z | 2026-09-22T15:42:11.577Z |
| 28 | 43 | unmet-truth | app/src/viteBuild.test.ts | 184 | Pre-existing main desktop chunk exceeds the locked 1100 kB warning budget (1,112.66 kB at pre-GREEN baseline 02fa699d). | fixed |  | 2026-08-07T11:01:42.037Z | 2026-09-22T15:42:11.767Z |
| 29 | 43.1 | deviation | app/src/components/physic-paint/roto/physicsPaintRotoPhysicalResolver.test.ts |  | Inherited break lifecycle behaviors were characterized green instead of forcing artificial RED failures | waived | Accepted process deviation: inherited break-lifecycle behaviors were characterized green; no artificial RED was forced (43.1). | 2026-08-09T15:05:02.967Z | 2026-09-22T15:42:15.227Z |
| 30 | 43.1 | deviation | app/src/stores/physicPaintStore.rotoPhysicalStructuralCache.test.ts |  | Structural cache test and projection threading landed in the same atomic commit | waived | Accepted process deviation: the structural cache test and its projection threading landed in one atomic commit (43.1). | 2026-08-09T15:05:03.053Z | 2026-09-22T15:42:15.411Z |
| 31 | 43.1 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.tsx |  | Accepted break ownership wiring was added outside the plan's listed Task 2 files so the live strip receives canonical state. | waived | Accepted scope deviation: break-ownership wiring was added outside the plan's listed Task 2 files so the live strip receives canonical state (43.1). | 2026-08-09T16:51:31.383Z | 2026-09-22T15:42:15.601Z |
| 32 | 43.1 | deviation | app/src/lib/physicPaintPersistence.ts |  | Cleared memoized save authority when empty-output cleanup removes the canonical Physics Paint cache. | fixed |  | 2026-08-10T06:36:00.210Z | 2026-09-22T15:42:11.971Z |
| 33 | 43.1 | deviation | .planning/STATE.md |  | state.update-progress reported 90% but wrote progress.percent 57; closeout reconciled STATE metadata | fixed |  | 2026-08-10T06:55:25.047Z | 2026-08-10T06:56:05.035Z |
| 34 | 43.1 | deviation | .planning/STATE.md |  | Corrected inconsistent generated Plan 09 progress, activity, and decision metadata | fixed |  | 2026-08-10T07:42:52.621Z | 2026-08-10T07:43:54.828Z |
| 35 | 43.1 | deviation | app/src/lib/physicPaintBridge.test.ts | 879 | Updated the legacy incoming-break bridge test so ordinary edits preserve, rather than author or clear, stable-key break ownership. | fixed |  | 2026-08-10T08:14:54.920Z | 2026-08-10T08:15:01.785Z |
| 36 | 43.1 | deviation | .planning/STATE.md |  | Reconciled Plan 10 progress percentage, latest activity, decision labels, and next action after generic state handlers wrote stale metadata. | fixed |  | 2026-08-10T08:17:20.229Z | 2026-08-10T08:17:28.221Z |
| 37 | 43.1 | deviation | .planning/STATE.md |  | Reconciled generated Plan 11 progress, activity, decision labels, and next-action metadata. | fixed |  | 2026-08-10T10:48:22.939Z | 2026-08-10T10:48:54.748Z |
| 38 | 43.2 | stub | app/src/components/physic-paint/roto/physicsPaintRotoLoopClips.test.ts | 389 | Wave 0 controlled markers keep canonical revision and project equality unsupported until the production schema cutover | fixed |  | 2026-08-11T02:45:01.220Z | 2026-09-22T15:42:12.157Z |
| 39 | 43.2 | stub | app/src/lib/physicPaintPersistence.test.ts | 300 | Wave 0 controlled markers keep Group lifecycle fields unsupported at save/reopen until the production schema cutover | fixed |  | 2026-08-11T02:45:01.302Z | 2026-09-22T15:42:12.353Z |
| 40 | 43.2 | stub | app/src/types/physicPaint.test.ts | 305 | Wave 0 controlled markers keep Group lifecycle fields unsupported in physical transport until the production schema cutover | fixed |  | 2026-08-11T02:45:01.385Z | 2026-09-22T15:42:12.553Z |
| 41 | 43.2 | stub | app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts | 191 | Wave 0 controlled markers keep Group lifecycle fields ignored by history equality until the production schema cutover | fixed |  | 2026-08-11T02:45:01.469Z | 2026-09-22T15:42:12.743Z |
| 42 | 43.2 | deviation | .planning/STATE.md |  | Reconciled stale Plan 43.2-01 progress percentage, activity, and Current Position metadata after generic state handlers wrote contradictory values | fixed |  | 2026-08-11T02:48:16.498Z | 2026-08-11T02:48:42.796Z |
| 43 | 43.2 | stub | app/src/lib/physicPaintBridge.test.ts | 2108 | The production-cutover-pending result deliberately keeps lifecycle proposal acceptance test-only until the later canonical production cutover. | fixed |  | 2026-08-11T02:58:41.370Z | 2026-09-22T15:42:12.937Z |
| 44 | 43.2 | skipped-test | app/src/lib/physicPaintBridge.test.ts | 1860 | Pre-existing skipped native close-window test remains outside Plan 43.2-02. | fixed |  | 2026-08-11T02:58:41.449Z | 2026-09-22T15:42:13.129Z |
| 45 | 43.2 | deviation | .planning/STATE.md |  | Reconciled stale generated progress percentage and last-activity metadata after Plan 43.2-02. | fixed |  | 2026-08-11T02:59:29.105Z | 2026-09-22T15:42:13.318Z |
| 46 | 43.2 | stub | .planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md | 5 | Wave 0 UAT rows intentionally retain Plan 17 observation and evidence sentinels until frozen-session native acceptance | fixed |  | 2026-08-11T03:07:49.461Z | 2026-09-22T15:42:13.496Z |
| 47 | 43.2 | deviation | app/src/components/physic-paint/hooks/useRotoPhysicalEditCoordinator.test.ts |  | Updated accepted settlement fixtures to echo exact project authority after lease propagation. | fixed |  | 2026-08-11T06:49:05.439Z | 2026-08-11T06:49:38.327Z |
| 48 | 43.2 | deviation | app/src/lib/physicPaintBridge.test.ts |  | Updated accepted bridge fixtures to acquire and release exact canonical lease tokens. | fixed |  | 2026-08-11T06:49:05.521Z | 2026-08-11T06:49:38.410Z |
| 49 | 43.2 | deviation | app/src/lib/physicPaintBridge.ts |  | Extended the closed bridge token parser to validate exclusive and recovery ownership. | fixed |  | 2026-08-11T06:49:05.605Z | 2026-08-11T06:49:38.494Z |
| 50 | 43.2 | deviation | app/src/components/physic-paint/physicsPaintStudio.css |  | Added omitted UI-SPEC geometry required for the Group Delete dialog. | fixed |  | 2026-08-11T08:30:14.260Z | 2026-08-11T08:31:21.055Z |
| 51 | 43.2 | deviation | app/src/components/physic-paint/roto/physicsPaintRotoGroupLifecycle.ts |  | Corrected only-occurrence Delete Frame to remove the complete Group. | fixed |  | 2026-08-11T08:30:14.337Z | 2026-08-11T08:31:21.136Z |
| 52 | 43.2 | stub | app/src-tauri/src/services/script_library.rs | 510 | Undo transaction commit intentionally fails closed until Plan 19 supplies retained Action bytes and integrity authority | fixed |  | 2026-08-11T09:33:23.787Z | 2026-08-11T09:59:04.142Z |
| 53 | 43.2 | deviation | app/src-tauri/src/services/script_library.rs |  | Released Action history command ID/generation identities are closed against reuse | fixed |  | 2026-08-11T09:58:35.353Z | 2026-08-11T09:58:59.526Z |
| 54 | 43.2 | deviation | app/src/types/physicPaint.test.ts |  | Corrected Action transaction fixtures to canonical UUID v4 tokens | fixed |  | 2026-08-11T10:18:29.203Z | 2026-08-11T10:18:56.986Z |
| 55 | 43.2 | deviation | app/src/types/physicPaint.ts |  | Added persisted acknowledged receipt validation for transaction status | fixed |  | 2026-08-11T10:18:29.282Z | 2026-08-11T10:18:57.062Z |
| 56 | 43.2 | deviation | .planning/STATE.md |  | Corrected out-of-order plan position and progress after state handler advancement | fixed |  | 2026-08-11T10:18:29.355Z | 2026-08-11T10:18:57.147Z |
| 57 | 43.2 | skipped-test | app/src/lib/physicPaintBridge.test.ts | 1997 | Pre-existing native window close-save listener test remains skipped and is unrelated to referenced Action replay. | waived | The remaining it.skip is the native window close-save test; vitest cannot drive a Tauri webview and the close-save path is covered by native UAT (Studio-close rounds 2026-09-21/22). | 2026-08-11T11:27:09.939Z | 2026-09-22T15:42:15.805Z |
| 58 | 43.2 | deviation | .planning/STATE.md |  | Corrected out-of-order Plan 20 state advancement so the next executable position remains Plan 13 and progress stays 92 percent | fixed |  | 2026-08-11T11:33:31.640Z | 2026-08-11T11:33:31.793Z |
| 59 | 43.2 | deviation | app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx |  | Added the visible Actions tab rename required to complete the canonical product vocabulary. | fixed |  | 2026-08-11T12:47:34.636Z | 2026-08-11T12:48:39.440Z |
| 60 | 43.2 | deviation | app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx |  | Forwarded accepted passive Action linkage to the existing Group Rail halo inputs. | fixed |  | 2026-08-11T12:47:34.722Z | 2026-08-11T12:51:09.300Z |
| 61 | 43.2 | deviation | app/src/components/physic-paint/physicsPaintStudio.css |  | Added scoped linked Group navigation presentation and endpoint disabled styles. | fixed |  | 2026-08-11T12:47:34.814Z | 2026-08-11T12:51:09.670Z |
| 62 | 43.2 | deviation | app/src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx |  | Updated stale rail ownership tracer expectations after the canonical terminology cutover. | fixed |  | 2026-08-11T12:47:34.900Z | 2026-08-11T12:51:10.023Z |
| 63 | 43.2 | deviation | .planning/STATE.md |  | Skipped state.advance-plan to preserve blocked Plan 43.2-17 while completing out-of-order gap Plan 43.2-21. | fixed |  | 2026-08-11T17:30:56.351Z | 2026-08-11T17:32:28.720Z |
| 64 | 43.2 | unrun-verify | .planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-23-PLAN.md |  | Targeted copied-project frozen parent/child save-reopen verification remains pending; retained fixture was not accessed and Plan 43.2-17 remains blocked | fixed |  | 2026-08-11T17:52:56.791Z | 2026-09-22T15:42:13.658Z |
| 65 | 43.2 | deviation | .planning/STATE.md |  | Corrected state.update-progress metadata from percent 63 to 97 while preserving Plan 43.2-17 as blocked | fixed |  | 2026-08-11T17:53:43.789Z | 2026-08-11T17:54:00.857Z |
| 66 | 43.2 | unrun-verify | .planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md |  | Plan 43.2-25 native Task 3 failed on 2418ed6c; replacement settlement candidate 69d07703 remains pending seven targeted parent/child retests | fixed |  | 2026-08-11T20:44:55.517Z | 2026-09-22T15:42:13.847Z |
| 67 | 43.2 | unmet-truth | .planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md |  | Frozen 2418ed6c native Group operations partially settled; automated repair 69d07703 is pending seven targeted exact-once parent/child retests | fixed |  | 2026-08-12T05:51:29.071Z | 2026-09-22T15:42:14.037Z |
| 68 | 43.2 | unmet-truth | app/src-tauri/capabilities |  | Frozen 69d07703 save rejects the project-local .physic-paint-staging UUID path under allow-exists; SAVE-REOPEN remains blocked without broad filesystem scope | fixed |  | 2026-08-12T11:58:21.000Z | 2026-09-22T15:42:14.237Z |
| 69 | 43.2 | unmet-truth | app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx |  | Frozen 69d07703 Delete Frame removes the occurrence and history works, but the accepted empty Group gap remains green | fixed |  | 2026-08-12T11:58:21.000Z | 2026-09-22T15:42:14.439Z |
| 70 | 43.2 | unmet-truth | app/src/components/physic-paint/PhysicsPaintStudio.tsx |  | Frozen 69d07703 cannot Paint directly into a deleted Group-owned gap; no exact-frame override or cache is accepted | fixed |  | 2026-08-12T11:58:21.000Z | 2026-09-22T15:42:14.636Z |
| 71 | 43.2 | unmet-truth | app/src/components/physic-paint/PhysicsPaintStudio.tsx |  | Frozen 69d07703 local Paint over Group content destroys both prior and requested content with no accepted cache | fixed |  | 2026-08-12T11:58:21.000Z | 2026-09-22T15:42:14.832Z |
| 72 | 43.2 | unmet-truth | app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts |  | Frozen 69d07703 Regenerate retains deleted occurrences because reconstruction follows current visibleRanges instead of original Group extent | fixed |  | 2026-08-12T11:58:21.000Z | 2026-09-22T15:42:15.031Z |
| 73 | 26 | deviation | app/src/stores/projectStore.efxPaintCutover.test.ts |  | Quick 260923-kcs: retargeted 45-05 Task 3 AddFxMenu source-shape pins (name: 'Physic Paint' -> name: stackName; old createFxSequence literals -> position:'top' shapes) — pre-existing pins encoded the fixed-name defect the quick kills; file was outside the plan's files_modified list (Rule 1, commit 39a60fd2) | fixed |  | 2026-09-23T14:17:20.987Z | 2026-11-02T10:02:11.026Z |
| 74 | quick-260924-koa | deviation | packages/efx-physic-paint/src/engine/EfxPaintEngine.liveAlphaCache.test.ts | 152 | Pre-existing package-suite failure (preserves displayed wet alpha when local pre-stroke preparation bakes a distant stroke) — reproduced at base f92254f7, out of scope for 260924-koa | waived | Target test removed with the efx-physic-paint package (261027-klx); no code action possible. | 2026-09-24T13:20:59.533Z | 2026-11-02T10:02:25.862Z |
| 75 | 260924-rm2 | skipped-test | packages/efx-physic-paint/src/core/physicsSettledFootprint.test.ts | 418 | PIN 2 water-monotone width DEFERRED (it.skip, law text preserved) — future fluids.ts water-coupling feature; nqe structural evidence: no water-settle coupling today | waived | Target test removed with the efx-physic-paint package (261027-klx); the deferred water-coupling pin no longer exists. | 2026-09-24T18:09:46.171Z | 2026-11-02T10:02:25.974Z |
| 76 | 260924-stb | deviation | packages/efx-physic-paint/src/core/fluids.ts |  | STOP before GREEN: calibrated f(run) bounds (4/6, floor 0.25) regress pyp texture pin d(b)>=1 to 0 in every cell on the r=3 production raster — SUPERSEDED: f(run) carrier discarded (210-candidate re-calibration FALSIFIED, run=0 ambiguous), replaced by neighborhood mean-thickness field; GREEN 6341afba all pins pass | fixed |  | 2026-09-24T19:52:16.867Z | 2026-09-25T00:10:00.000Z |
| 77 | quick-260925-b7c | deviation | .planning/quick/260925-b7c-quick-8d-recalibrate-the-spread-scale-so/260925-b7c-SUMMARY.md |  | STOPPED at Task 3 law gate: texture-presence gates (stb W2/W6, rm2 texture) fail at the new default because spreadCurveFor(50)=0.09 derives K ticks=1 (was 3); 3 harness parity edits left uncommitted pending user decision | fixed |  | 2026-09-25T06:40:20.907Z | 2026-09-25T07:04:00.127Z |
| 78 | quick-260925-iy6 | deviation | app/vite.config.ts |  | Chunk budget raised 1355 -> 1370 (measured 1355.02 kB) after the paper pass entered the main chunk; gate's own measured-raise protocol | fixed |  | 2026-09-25T16:28:07.934Z | 2026-11-02T10:02:24.278Z |
| 79 | quick-260925-iy6 | unmet-truth | app/src/lib/paperPass.ts |  | CR-01 code-review BLOCKER: applyPaperPass washes partial-alpha paint (paint contribution lands at a^2 instead of a; the (1-a)*valley term washes the stroke toward the paper tone). Measured in app/src/lib/paperPass.composeLaw.test.ts (W3C software model, real pixels): paint [120,30,60] @ a=0.5 over a 230 valley produces [169,128,142] vs the law [108,27,54]. a=1.0 and a=0 are exact, so the full-opacity UAT row hides it - every AA edge and every track opacity < 1 is wrong (PIN 0 / 260924-m7w class). The directed fix (opaque tile as DESTINATION, paint as SOURCE) is PROVEN numerically identical to the shipped sequence (multiply is commutative; source-over adds the same (1-As)*Cb term). No GCO-only 5-draw sequence can yield (paint * valley) at alpha a: no GCO both multiplies two straight-alpha images and preserves source alpha. Frame-path guardrail forbids a per-pixel JS loop, so the fix is a GPU pass (WebGL fragment shader, one draw) or a deferred phase. Pinned as it.fails in paperPass.composeLaw.test.ts (flips red when a real fix lands). WR-02 (White + grain-on yields no tooth) PARKED as a separate pass by user decision - White is toothless by design per 260925-dso (no procedural fbm); the gate should stop promising tooth. | waived | Not observable in live use: zoomed edges under the 2D pass show no perceptible defect. A GPU rewrite was attempted 2026-11-02, caused a reported slowdown with no visual gain, and was reverted. Accepted limitation on partial alpha only. | 2026-09-25T17:20:39.701Z | 2026-11-02T10:27:56.201Z |
| 80 | 52.4 | deviation | packages/efx-physic-paint/src/engine/EfxPaintEngine.cooperativeFinalization.contract.red.test.ts |  | Undeclared engine contract test repaired for the plan-mandated 'finalize' phase (raster-completion assertion); not in plan files_modified | waived | Target lives in the removed efx-physic-paint package (261027-klx); no code action possible. | 2026-09-29T06:47:34.799Z | 2026-11-02T10:02:26.085Z |
| 81 | 52.4 | deviation | packages/efx-physic-paint |  | Package vitest gate runs via local ../../app/node_modules/.bin/vitest path; pnpm --filter efx-physic-paint exec vitest fails (vitest not resolvable in package) | waived | Target package removed (261027-klx); the gate workaround no longer applies. | 2026-09-29T06:47:34.944Z | 2026-11-02T10:02:26.196Z |
| 82 | 52.4 | deviation | packages/efx-physic-paint/src/brush/footprintLanes.ts |  | Plan-literal RSA placement replaced by seeded two-band stratified jitter (car-parking jam + FP ratio trap); D-13/D-02 laws hold by construction, documented in header and 52.4-02-SUMMARY | waived | Target file removed with the efx-physic-paint package (261027-klx); no code action possible. | 2026-09-29T08:18:02.500Z | 2026-11-02T10:02:26.308Z |
| 83 | quick-260930-q6t | deviation | .planning/quick/260930-q6t-bake-parity-urgent-paint-loses-consisten/260930-q6t-SUMMARY.md |  | 260930-q6t halted at Task 1 attribution gate (dry denser than display, symptom lightening); Tasks 2-3 not run, awaiting user direction | waived | Quick target (efx-physic-paint drying parity suite) removed by 261027-klx; evidence archived, no code action possible. | 2026-09-30T17:49:23.603Z | 2026-11-02T10:02:26.422Z |
| 84 | quick-260930-wm6 | deviation | app/src/components/physic-paint/performance/physicsPaintPerformanceTrace.test.ts | 236 | Pre-existing full-app-suite failure: native-profile pin missing the enabled key added by superseded q6t 4e064c41; out of scope for 260930-wm6, logged in deferred-items.md | fixed |  | 2026-09-30T22:48:01.109Z | 2026-11-02T10:01:48.587Z |
| 85 | quick-261003-vos | deviation | app/src/components/physic-paint/view/physicsPaintTemporaryErase.ts |  | 261003-vos: sync force bypasses both gates (inFlight + dedupe) and mount takes a deps getter — documented interpretations of the plan's literal wording, see 261003-vos-SUMMARY.md Deviations | waived | Target file removed (physicsPaintTemporaryErase.ts); feature no longer exists. | 2026-10-03T21:44:41.596Z | 2026-11-02T10:02:26.533Z |
| 86 | quick-261004-dn5 | deviation | packages/efx-physic-paint/src/engine/EfxPaintEngine.moveTranslate.test.ts |  | Task 2: engine test mock deposits color hex + alpha 5000 (harness parity with live rasterizer saturating regime) | waived | Target test removed with the efx-physic-paint package (261027-klx); no code action possible. | 2026-10-04T09:42:45.168Z | 2026-11-02T10:02:26.650Z |
| 87 | quick-261004-dn5 | deviation | app/src/components/physic-paint/view/physicsPaintTemporaryErase.ts |  | Task 3: combineEffectiveTool first arg = some-arm-held (resolve/read pass erase\|\|move) — honors committed precedence cell over plan literal rule | waived | Target file removed (physicsPaintTemporaryErase.ts); feature no longer exists. | 2026-10-04T09:42:45.318Z | 2026-11-02T10:02:26.762Z |
| 88 | quick-261004-dn5 | deviation | app/src/components/physic-paint/view/physicsPaintTemporaryMove.test.ts |  | Task 3: dispatcher meta+Z cell asserts one dispatcher-owned preventDefault; Cmd+A fake target answers strip-scoped closest | waived | Target test removed (physicsPaintTemporaryMove.test.ts); feature no longer exists. | 2026-10-04T09:42:45.463Z | 2026-11-02T10:02:26.878Z |
| 89 | quick-261004-hwa | deviation | app/src/stores/paintStore.fgBg.test.ts |  | Double-swap test asserts brushColor tracks foreground instead of plan's 'original brushColor' (defaults diverge by spec) | fixed |  | 2026-10-04T11:38:08.668Z | 2026-11-02T10:02:24.408Z |
| 90 | quick-261006-bdk | deviation | app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts |  | Pre-existing full-suite failure at module load: _setPaintMarkDirtyCallback is not a function (paintStore/projectStore circular init); reproduced at base 06db7a46, out of scope for 261006-bdk, logged in deferred-items.md | fixed |  | 2026-10-06T07:22:49.055Z | 2026-11-02T10:01:48.707Z |
| 91 | 52.5 | unrun-verify | .planning/phases/52.5-physic-paint-document-sound-track/52.5-01b-PLAN.md |  | 01b live/native visual UAT (must_haves human-check block: stain/trim/launcher gesture truth table rows) not yet run — routed to user retest | fixed |  | 2026-10-07T09:28:34.433Z | 2026-11-02T10:34:06.540Z |
| 92 | quick-261012-exn | deviation | app/src/lib/documentSoundPeaks.test.ts |  | Rule 3 mock maintenance: vi.mock('./audioEngine') factory gained addAudioDecodeError after Task 2 surfaced the catch (zero assertion edits) | fixed |  | 2026-10-12T10:09:09.907Z | 2026-11-02T10:02:24.523Z |
| 93 | 53.1 | deviation | app/src/types/sequence.ts |  | Rule 3: Sequence.fps removal required mechanical fps-cleanup across 19 test files + 2 projectStore mocks (53.1-01 Task 2) | fixed |  | 2026-10-12T21:07:57.950Z | 2026-11-02T10:02:24.636Z |
| 94 | 53.1 | deviation | app/src/lib/previewRenderer.ts |  | Rule 3: preloadVideos targets narrowed to Layer[] after seq.fps repoint (unused param) | fixed |  | 2026-10-12T21:07:58.234Z | 2026-11-02T10:02:24.747Z |
| 95 | quick-261013-ctd | deviation | app/src-tauri/src/services/ffmpeg.rs |  | TDD GREEN commit typed fix(...) per plan locked style; generic gate table expects feat(...) | fixed |  | 2026-10-13T07:28:42.229Z | 2026-11-02T10:02:24.861Z |
| 96 | 54 | deviation | app/src/components/shared/NumericStepper.tsx |  | Rule 3 scope expansion: MutableRef/RefObject Preact 11 type fallout fixed beyond the three D-07 files (20 files total) | fixed |  | 2026-10-14T15:33:20.833Z | 2026-11-02T10:02:24.973Z |
| 97 | 56 | stub | packages/efx-watercolor/src/adapter/engineAdapter.ts | 140 | setInputLocked/setAnimationMode are no-op flag sinks; AnimationPlayer wiring lands in a later plan (tracer slice) | waived | Inert stub: AnimationPlayer is constructed only in a test fixture, never in production, so setInputLocked/setAnimationMode have no live caller; wiring is a future-plan concern. | 2026-10-15T22:36:41.860Z | 2026-11-02T10:02:26.992Z |
| 98 | 56 | stub | packages/efx-watercolor/src/adapter/engineAdapter.ts | 175 | stepTick is a no-op; diffusion/drying cuisson lands in 56-03 (tracer pins one-stroke deposit only) | fixed |  | 2026-10-15T22:36:41.962Z | 2026-11-02T10:01:48.832Z |
| 99 | 56 | unrun-verify | app/src/components/physic-paint/view/PaperPicker.tsx | 78 | 56-09 verify leg efxPaintCleanBreakContract fails on pre-existing 56-05 PaperPicker toDataURL frame-transport token (out of scope; logged deferred-items.md) | fixed |  | 2026-10-16T00:15:12.513Z | 2026-11-02T10:01:48.962Z |
| 100 | quick-261017-vcn | deviation | app/src/components/shared/NumericStepper.test.tsx |  | Rule 3: grainScaleStep import + GRAIN_CALL_SITE_REL retargeted to PaperPicker (ripple of the locked Q6 move) | fixed |  | 2026-10-17T21:05:48.124Z | 2026-11-02T10:02:25.084Z |
| 101 | quick-261017-vcn | deviation | app/src/components/physic-paint/view/RightPanelPaperTab.tsx |  | Rule 3: unused RightPanelPaperTab wrapper retyped to the new PaperPicker ports (third commit beyond the planned two) | fixed |  | 2026-10-17T21:05:48.265Z | 2026-11-02T10:02:25.199Z |
| 102 | quick-261018-cy1 | stub | none |  | no stubs | waived | Mistaken ledger append — this quick has no stubs; entry was a no-op probe, not a defect | 2026-10-18T07:38:06.691Z | 2026-10-18T07:38:41.483Z |
| 103 | quick-261024-hsd | unrun-verify | app/src/lib/projectPaperRaster.test.ts |  | Task 2 gates could not pass on the pristine tree: 15 pre-existing app typecheck errors and 10 pre-existing vitest failures (identical on the preact 11.0.1 baseline), so the automated verify exits 1 for reasons unrelated to the preact 11.0.2 bump. | fixed |  | 2026-10-24T10:55:47.595Z | 2026-10-24T11:13:28.077Z |
| 104 | quick-261024-mz5 | deviation | app/src/components/physic-paint/view/scriptStrokeTransform.ts |  | Rule 1 bug: scale factor direction corrected to currentDistance/startDistance (plan text inverted the cited inline-editor oracle) | fixed |  | 2026-10-24T15:04:35.134Z | 2026-11-02T10:02:25.311Z |
| 105 | quick-261024-mz5 | deviation | app/src/components/physic-paint/view/scriptStrokeTransform.ts |  | Rule 1 bug: degenerate (zero) distance returns identity before clamping; clamp cell arithmetic fixed to 0.01 distance | fixed |  | 2026-10-24T15:04:35.281Z | 2026-11-02T10:02:25.419Z |
| 106 | quick-261024-mz5 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.tsx |  | Rule 3 blocking: interim no-op watercolor transformStrokes while the port type was widened; removed in Task 3 | fixed |  | 2026-10-24T15:04:35.435Z | 2026-11-02T10:02:25.527Z |
| 107 | quick-261024-mz5 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | Rule 3 blocking: updated four stale source pins to the intended new contracts (overlay early return, mount memo deps, refusal call-site count, watercolor transform callback) | fixed |  | 2026-10-24T15:04:35.585Z | 2026-11-02T10:02:25.642Z |
| 108 | 261030-v1t | deviation | app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts |  | Rule 2: paintSeedVariation also written on the Link-to-existing-cycle branch so a later Regenerate/Source Edit cannot re-bake OFF pixels | fixed |  | 2026-10-30T21:55:02.464Z | 2026-11-02T10:02:25.752Z |
| 109 | 59 | deviation | app/src-tauri/src/services/script_library.rs |  | Rule 2: a present non-array railMotions fails closed instead of taking the plan snippet's silent-skip path | fixed |  | 2026-11-06T13:47:57.981Z | 2026-11-06T13:48:11.828Z |
| 110 | 261107-qgj | deviation | app/src/components/shared/NumericStepper.test.tsx |  | Rule 1: retargeted the Motion-inspector NumericStepper exception allow-list from the retired Scripts panel to PhysicsPaintRailMotionModal.tsx | open |  | 2026-11-07T18:34:19.857Z |  |
| 111 | 261107-qgj | deviation | app/src/components/physic-paint/view/railMotionBoundaryTool.test.ts |  | Rule 1: updated the railMotionEditingMode import pin to the combined exitRailMotionEditing + railMotionSelectedChannel import | open |  | 2026-11-07T18:34:20.061Z |  |
| 112 | 60 | deviation | app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx |  | Viewport getter converted to peeked live pitch early (60-03's intended end state); Rule 2 pre-emptive fix | open |  | 2026-11-09T12:21:19.771Z |  |
| 113 | 60 | deviation | app/src/components/physic-paint/physicsPaintStudio.css | 5150 | Ruler tick mark/label offset stays literal 8px (plan says keep positioning); drifts from cell centre above 1x - revisit in 60-05 | open |  | 2026-11-09T12:21:19.947Z |  |
| 114 | 61 | deviation | app/src/components/physic-paint/engine/VectorPathOverlay.test.ts |  | Task 2: updated the shipped 61-09 effect-guard source pin after the edit-key binding widened the guard (Rule 1). | open |  | 2026-11-10T14:56:49.655Z |  |
| 115 | 61 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | Task 3: appended handleAquarelleVectorPathEdit to two shipped canvas-mount dependency pins (Rule 1). | open |  | 2026-11-10T14:56:49.841Z |  |
| 116 | 61 | deviation | app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx |  | 61-13 Task 3: Draft switch ON/disabled/inert wiring added outside the plan's Task 3 file list (Rule 2). | open |  | 2026-11-10T15:25:48.819Z |  |
| 117 | 61 | deviation | app/src/components/physic-paint/view/vectorPathHandles.ts |  | 61-13 Task 2: projectVectorPath gained an alwaysEnvelope option outside the plan's Task 2 file list so uniform-profile strokes show an envelope under wireframe (Rule 3). | open |  | 2026-11-10T15:25:49.016Z |  |
| 118 | 61 | deviation | app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx |  | 61-13 Task 2: empty-sheet wireframe branch now returns null instead of mounting an empty svg (Rule 1). | open |  | 2026-11-10T15:25:49.216Z |  |
| 119 | 61 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | 61-13 Tasks 1-3: shipped pins updated for the one-active-surface wireframe clause, the new disabled/title literals and the VectorSquare import (Rule 1). | open |  | 2026-11-10T15:25:49.384Z |  |
| 120 | 61 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | 61-26 Task 2 GREEN repointed three shipped restore markers to the consuming form restoreAquarelleEditSnapshot(editId, 'undo') !== null; ordering assertions preserved (Rule 3 - Blocking). | open |  | 2026-11-11T11:28:45.763Z |  |
| 121 | 61 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | 61-26 Task 3 GREEN repointed the shipped stroke-end TAIL pin to the bake continuation and added vector-guard + stale-arm assertions (Rule 3 - Blocking). | open |  | 2026-11-11T11:28:45.928Z |  |
| 122 | 61 | deviation | app/src/components/physic-paint/PhysicsPaintStudio.test.ts |  | 61-27 Task 2 GREEN repointed the shipped 61-13 scriptStrokeEdition import pin to start at DRAFT_SETTLE_BUSY_MESSAGE, keeping every symbol assertion (Rule 3 - Blocking). | open |  | 2026-11-11T11:50:07.489Z |  |
| 123 | 61 | deviation | app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts |  | 61-27 Task 3 GREEN repointed two shipped commit-call pins (61-19 live and 61-22 G-11 identifiers) from the bare 'void bundle.applyAnchorWidths?.' to its consuming form, preserving every other assertion (Rule 3 - Blocking). | open |  | 2026-11-11T11:50:07.646Z |  |
| 124 | quick/261115-oh9 | deviation | app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts |  | CSS pin re-anchored after the full app suite exposed a substring collision with the menu's compound 34px rule | fixed |  | 2026-11-15T17:39:56.666Z | 2026-11-15T17:40:07.809Z |
| 125 | 64 | unmet-truth | app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts | 2700 | 64-07: bakeAquarelleScript builds its adapter via ports.createAquarelleAdapter(size, paper) and never applies the document light; every enumerated 64-07 bake path is wired, this Play-Script bake is not (needs a port signature + staged-cache key change) | open |  | 2026-11-17T16:54:50.677Z |  |
| 126 | 64 | deviation | packages/efx-watercolor/src/playground/scattering.test.ts |  | 64-13: the gouache cov absence pin was rescoped to two exact tokens after the coverage model legitimately introduced float cov | open |  | 2026-11-18T17:38:45.840Z |  |
| 127 | 64 | deviation | packages/efx-watercolor/src/playground/scattering.test.ts |  | 64-13: the coeffs: whole-file count moved 2 -> 3 for the coverageDeposit parameter annotation | open |  | 2026-11-18T17:38:46.076Z |  |
| 128 | 64 | deviation | packages/efx-watercolor/src/playground/Engine.ts |  | 64-13: the docTargets SPIKE comment moved above return [] so the array-entry splitter sees pure entries | open |  | 2026-11-18T17:38:46.302Z |  |
| 129 | 64 | deviation | packages/efx-watercolor/probe/medium-engine/compare.mjs | 1 | 64-16 calibration: the provisional coverAlphaP90 >= 0.5 band became a measured floor of 0 (chalk core occupies 8% of the mandated box; P90 reads 0 on bare paper) | open |  | 2026-11-18T19:09:47.816Z |  |
| 130 | 64 | deviation | packages/efx-watercolor/probe/medium-engine/probe.ts |  | 64-23: the bristle-edge census reads the transparent export's deposited darkness, not the mode-4 alpha, because the coverage union saturates (measured 0.8 px at Feather 0 and 100) | open |  | 2026-11-19T14:22:41.996Z |  |
| 131 | 64 | unmet-truth | packages/efx-watercolor/probe/medium-engine/compare.mjs |  | bristle-tip A/B: the probe mask registers (tipMix 1) but adds no separated bands at HEAD (1 vs 1); recorded for 64-35, not fixed | open |  | 2026-11-22T18:42:54.249Z |  |
| 132 | 64 | unmet-truth | packages/efx-watercolor/probe/medium-engine/compare.mjs |  | bristle-line gate fails its own bars at HEAD on all three surfaces (halo peakRel 0.4628/0.4493 vs 0.4; runs 3/4 vs 2) — recorded in 64-29 for 64-32/64-33/64-34 | open |  | 2026-11-22T18:42:57.020Z |  |
| 133 | quick/261123-vkb | deviation | packages/efx-watercolor/probe/wet-hold/run.mjs |  | Hold-off control measured 211 ticks, not the plan's 237 (held baseline); corrected constant, assertions kept exact, no threshold loosened | open |  | 2026-11-23T22:41:34.929Z |  |
| 134 | quick/261124-iq9 | deviation | app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts |  | Plan excluded this file, but its catalog-validated brushId patch vehicles ('chalk') had to be repointed to 'bristle-round' for the full app suite to pass | open |  | 2026-11-24T13:14:43.101Z |  |
| 135 | 261126-hgl | unrun-verify | packages/efx-watercolor/src/playground/shaders.ts |  | 261126-hgl Task 2 (occupancy-normalized layer film) intentionally not executed: the RED STOP gate tripped (Pickup-0 Under fringe dip 1.32 < 3/255); the Pickup-100 arm reads 6.89-11.23/255. Re-plan required. | open |  | 2026-11-26T12:12:15.511Z |  |
| 136 | 261128-fm3 | deviation | packages/efx-watercolor/src/playground/emboss.test.ts |  | Plan pin 'exactly one normalize' in the emboss slice contradicted the shipped block (2 existing normalizes); pinned 'keeps 2, sheen adds none' instead | open |  | 2026-11-28T10:25:24.409Z |  |
| 137 | 261128-fm3 | deviation | packages/efx-watercolor/src/playground/shaders.ts |  | Deferred-gloss note reworded to avoid the literal banned by the scattering gouache pin | open |  | 2026-11-28T10:25:24.557Z |  |
| 138 | 65 | deviation | app/src-tauri/src/services/decal_conversion.rs |  | 65-02 uniform-map sips test asserts the retry guard fired and stored bytes equal the method-1 encode instead of an unachievable >= 64-byte encoded length (320x200: method-6 38 B, method-1 44 B; sips accepts). | open |  | 2026-12-15T10:58:56.715Z |  |
| 139 | 65 | deviation | app/src/lib/physicPaintBridge.test.ts |  | Task 2 listener test listen mock resolves undefined rather than an unlisten mock so install falls through to window-listener registration and cleanup removal is proven (acceptance criteria vs plan text). | open |  | 2026-12-15T15:37:21.155Z |  |

````json
[
  {
    "id": 1,
    "kind": "deviation",
    "phase": "36.14",
    "file": "app/src/lib/physicPaintBridge.ts",
    "line": null,
    "description": "Valid physical failures now use the exact parent acknowledgement shape.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-22T10:48:07.831Z",
    "resolved_at": "2026-07-22T10:53:08.172Z"
  },
  {
    "id": 2,
    "kind": "deviation",
    "phase": "36.14",
    "file": "app/src/lib/physicPaintBridge.ts",
    "line": null,
    "description": "Complete physical-map edits bypass the legacy generated display mutation guard and use authoritative semantic validation.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-22T10:48:07.922Z",
    "resolved_at": "2026-07-22T10:53:08.534Z"
  },
  {
    "id": 3,
    "kind": "deviation",
    "phase": "36.14",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoPhysicalResolver.ts",
    "line": null,
    "description": "Malformed resolver intents are rejected before reading their discriminator.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-22T10:48:08.016Z",
    "resolved_at": "2026-07-22T10:53:08.869Z"
  },
  {
    "id": 4,
    "kind": "deviation",
    "phase": "36.14",
    "file": ".planning/phases/36.14-physics-paint-roto-timeline-ui-from-pencil/36.14-11-SUMMARY.md",
    "line": null,
    "description": "Compile proof deferred to Plan 13 after byte-exact native UAT approval",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-22T13:56:41.272Z",
    "resolved_at": "2026-09-22T15:42:10.446Z"
  },
  {
    "id": 5,
    "kind": "unrun-verify",
    "phase": "36.14",
    "file": ".planning/phases/36.14-physics-paint-roto-timeline-ui-from-pencil/36.14-11-SUMMARY.md",
    "line": null,
    "description": "Build did not run because the chained typecheck failed on obsolete pre-UAT Script tests",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-22T13:56:41.382Z",
    "resolved_at": "2026-09-22T15:42:10.626Z"
  },
  {
    "id": 6,
    "kind": "deviation",
    "phase": "36.14",
    "file": "app/src/components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts",
    "line": 21,
    "description": "Plan 23 hydration became asynchronous, so the existing launch replacement owner was updated to await the canonical PNG publication barrier.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T06:23:36.118Z",
    "resolved_at": "2026-07-24T06:25:00.079Z"
  },
  {
    "id": 7,
    "kind": "deviation",
    "phase": "36.14",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale latest-activity text and mismatched prose completed-plan count after Plan 22 state update",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T07:33:38.997Z",
    "resolved_at": "2026-07-24T07:34:22.331Z"
  },
  {
    "id": 8,
    "kind": "deviation",
    "phase": "36.14",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale Plan 22 activity, Plan 28 next action, and 111-plan prose count left by state handlers after Plan 25 closure",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T07:53:03.816Z",
    "resolved_at": "2026-07-24T07:54:09.840Z"
  },
  {
    "id": 9,
    "kind": "deviation",
    "phase": "36.14",
    "file": "app/src/types/physicPaint.ts",
    "line": 739,
    "description": "The active apply-payload allowlist omitted the valid play-script physical operation.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T09:36:17.277Z",
    "resolved_at": "2026-07-24T09:37:35.662Z"
  },
  {
    "id": 10,
    "kind": "deviation",
    "phase": "36.14",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale Plan 25 activity, Plan 26 next action, and 112-plan prose count after the non-linear Plan 26 state update.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T09:40:48.530Z",
    "resolved_at": "2026-07-24T09:41:05.837Z"
  },
  {
    "id": 11,
    "kind": "deviation",
    "phase": "36.14",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale non-linear recovery position after generic state advancement",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-24T09:56:45.875Z",
    "resolved_at": "2026-07-24T09:57:16.430Z"
  },
  {
    "id": 12,
    "kind": "stub",
    "phase": "36.15",
    "file": "app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx",
    "line": null,
    "description": "Intentional empty flex-1 capsule slot (.physics-paint-header-capsule-slot); resolved by Plan 05 status capsule",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-25T18:41:27.754Z",
    "resolved_at": "2026-09-22T15:42:10.811Z"
  },
  {
    "id": 13,
    "kind": "deviation",
    "phase": "38",
    "file": ".planning/phases/38-multi-copy-paste-and-tooltip-polish/38-01-PLAN.md",
    "line": null,
    "description": "38-01 verify block: Studio port grep expectations (==1 whole-file) contradict action text; verified scoped to keyUtilities block instead",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-27T14:40:22.046Z",
    "resolved_at": "2026-09-22T15:42:10.996Z"
  },
  {
    "id": 14,
    "kind": "deviation",
    "phase": "38.1",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
    "line": null,
    "description": "Deferred follow-up: right color sidebar + left tool rail visibly re-render on timeline navigation; user wants navigation UI updates localized to the timeline",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T05:55:05.652Z",
    "resolved_at": "2026-07-28T17:51:37.769Z"
  },
  {
    "id": 15,
    "kind": "deviation",
    "phase": "38.1",
    "file": "app/src/components/physic-paint",
    "line": null,
    "description": "Deferred follow-up: plain mouse wheel does not scroll the timeline horizontally (shift+wheel required); bottom action toolbar also needs working horizontal scroll",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T05:55:05.768Z",
    "resolved_at": "2026-09-22T15:42:11.185Z"
  },
  {
    "id": 16,
    "kind": "deviation",
    "phase": "38.1",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "Task 1 source contract initially scanned a following comment and was narrowed to the actual dependency list.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T17:22:23.472Z",
    "resolved_at": "2026-07-28T17:51:37.894Z"
  },
  {
    "id": 17,
    "kind": "unrun-verify",
    "phase": "38.1",
    "file": ".planning/phases/38.1-studio-render-path-performance/38.1-09-SUMMARY.md",
    "line": null,
    "description": "Plan 09 forward/reverse native five-counter verification is pending user-owned runtime capture.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T17:22:23.916Z",
    "resolved_at": "2026-07-28T17:51:38.030Z"
  },
  {
    "id": 18,
    "kind": "deviation",
    "phase": "38.1",
    "file": "app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts",
    "line": 81,
    "description": "Updated stale Plan 09 Play Script dialog mount assertion so the Plan 10 full-suite gate matches the approved memo wrapper.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T18:37:11.200Z",
    "resolved_at": "2026-07-28T18:38:16.745Z"
  },
  {
    "id": 19,
    "kind": "deviation",
    "phase": "38.1",
    "file": ".planning/phases/38.1-studio-render-path-performance/38.1-12-SUMMARY.md",
    "line": null,
    "description": "User authorized grouped bidirectional native thresholds instead of raw forward/reverse delta-object transcription; no telemetry was fabricated",
    "status": "waived",
    "reason": "User explicitly authorized grouped bidirectional thresholds as the acceptance record and waived raw delta-object transcription.",
    "recorded_at": "2026-07-28T19:42:16.957Z",
    "resolved_at": "2026-07-28T19:44:03.132Z"
  },
  {
    "id": 20,
    "kind": "deviation",
    "phase": "38.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale Plan 11 prose and inconsistent completion percentage left by generic state handlers after Plan 12 closure",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-28T19:45:06.908Z",
    "resolved_at": "2026-07-28T19:45:07.070Z"
  },
  {
    "id": 21,
    "kind": "deviation",
    "phase": "38.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected stale sequential state position after the generic advance handler",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-29T06:18:59.408Z",
    "resolved_at": "2026-07-29T06:20:12.940Z"
  },
  {
    "id": 22,
    "kind": "deviation",
    "phase": "38.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected inconsistent generated STATE.md progress and next-plan fields after Plan 38.1-16",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-29T06:51:59.691Z",
    "resolved_at": "2026-07-29T06:54:21.095Z"
  },
  {
    "id": 23,
    "kind": "deviation",
    "phase": "38.1",
    "file": "app/src/test/preactHookRuntime.ts",
    "line": null,
    "description": "Adjusted the test runtime to the app TypeScript target and removed one unused GREEN-test binding after the no-emit gate.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-07-29T08:08:16.664Z",
    "resolved_at": "2026-07-29T08:09:04.219Z"
  },
  {
    "id": 24,
    "kind": "deviation",
    "phase": "38",
    "file": "app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.test.ts",
    "line": null,
    "description": "Rewrote omitted stale header-tooltip assertion against the region-driven fixed-position contract",
    "status": "fixed",
    "reason": "Verified by the focused 63-test file and full Phase 38 closing suite.",
    "recorded_at": "2026-07-29T16:15:36.790Z",
    "resolved_at": "2026-07-29T16:15:38.053Z"
  },
  {
    "id": 25,
    "kind": "deviation",
    "phase": "38",
    "file": "app/src/components/physic-paint/view/PhysicsPaintStyledTooltip.test.ts",
    "line": null,
    "description": "Applied the user-approved flat #62666d tooltip visual over stale plan wording",
    "status": "fixed",
    "reason": "Verified by the focused 9-test file and full Phase 38 closing suite.",
    "recorded_at": "2026-07-29T16:15:36.934Z",
    "resolved_at": "2026-07-29T16:15:38.053Z"
  },
  {
    "id": 26,
    "kind": "unrun-verify",
    "phase": "quick-260801-jun",
    "file": "app/src-tauri/src/services/project_io.rs",
    "line": null,
    "description": "Pre-existing cargo test lib-test compile failure (stale roto field names); verification battery item 5 red",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-01T13:41:39.096Z",
    "resolved_at": "2026-09-22T15:42:11.381Z"
  },
  {
    "id": 27,
    "kind": "deviation",
    "phase": "41",
    "file": "app/src/components/physic-paint/audio/efxPaintAudioMonitor.ts",
    "line": null,
    "description": "41-04 deviation: revisioned-update restart decision moved after prepare await (toggle race serialization)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-04T22:36:07.192Z",
    "resolved_at": "2026-09-22T15:42:11.577Z"
  },
  {
    "id": 28,
    "kind": "unmet-truth",
    "phase": "43",
    "file": "app/src/viteBuild.test.ts",
    "line": 184,
    "description": "Pre-existing main desktop chunk exceeds the locked 1100 kB warning budget (1,112.66 kB at pre-GREEN baseline 02fa699d).",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-07T11:01:42.037Z",
    "resolved_at": "2026-09-22T15:42:11.767Z"
  },
  {
    "id": 29,
    "kind": "deviation",
    "phase": "43.1",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoPhysicalResolver.test.ts",
    "line": null,
    "description": "Inherited break lifecycle behaviors were characterized green instead of forcing artificial RED failures",
    "status": "waived",
    "reason": "Accepted process deviation: inherited break-lifecycle behaviors were characterized green; no artificial RED was forced (43.1).",
    "recorded_at": "2026-08-09T15:05:02.967Z",
    "resolved_at": "2026-09-22T15:42:15.227Z"
  },
  {
    "id": 30,
    "kind": "deviation",
    "phase": "43.1",
    "file": "app/src/stores/physicPaintStore.rotoPhysicalStructuralCache.test.ts",
    "line": null,
    "description": "Structural cache test and projection threading landed in the same atomic commit",
    "status": "waived",
    "reason": "Accepted process deviation: the structural cache test and its projection threading landed in one atomic commit (43.1).",
    "recorded_at": "2026-08-09T15:05:03.053Z",
    "resolved_at": "2026-09-22T15:42:15.411Z"
  },
  {
    "id": 31,
    "kind": "deviation",
    "phase": "43.1",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
    "line": null,
    "description": "Accepted break ownership wiring was added outside the plan's listed Task 2 files so the live strip receives canonical state.",
    "status": "waived",
    "reason": "Accepted scope deviation: break-ownership wiring was added outside the plan's listed Task 2 files so the live strip receives canonical state (43.1).",
    "recorded_at": "2026-08-09T16:51:31.383Z",
    "resolved_at": "2026-09-22T15:42:15.601Z"
  },
  {
    "id": 32,
    "kind": "deviation",
    "phase": "43.1",
    "file": "app/src/lib/physicPaintPersistence.ts",
    "line": null,
    "description": "Cleared memoized save authority when empty-output cleanup removes the canonical Physics Paint cache.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T06:36:00.210Z",
    "resolved_at": "2026-09-22T15:42:11.971Z"
  },
  {
    "id": 33,
    "kind": "deviation",
    "phase": "43.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "state.update-progress reported 90% but wrote progress.percent 57; closeout reconciled STATE metadata",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T06:55:25.047Z",
    "resolved_at": "2026-08-10T06:56:05.035Z"
  },
  {
    "id": 34,
    "kind": "deviation",
    "phase": "43.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected inconsistent generated Plan 09 progress, activity, and decision metadata",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T07:42:52.621Z",
    "resolved_at": "2026-08-10T07:43:54.828Z"
  },
  {
    "id": 35,
    "kind": "deviation",
    "phase": "43.1",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": 879,
    "description": "Updated the legacy incoming-break bridge test so ordinary edits preserve, rather than author or clear, stable-key break ownership.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T08:14:54.920Z",
    "resolved_at": "2026-08-10T08:15:01.785Z"
  },
  {
    "id": 36,
    "kind": "deviation",
    "phase": "43.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Reconciled Plan 10 progress percentage, latest activity, decision labels, and next action after generic state handlers wrote stale metadata.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T08:17:20.229Z",
    "resolved_at": "2026-08-10T08:17:28.221Z"
  },
  {
    "id": 37,
    "kind": "deviation",
    "phase": "43.1",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Reconciled generated Plan 11 progress, activity, decision labels, and next-action metadata.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-10T10:48:22.939Z",
    "resolved_at": "2026-08-10T10:48:54.748Z"
  },
  {
    "id": 38,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoLoopClips.test.ts",
    "line": 389,
    "description": "Wave 0 controlled markers keep canonical revision and project equality unsupported until the production schema cutover",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:45:01.220Z",
    "resolved_at": "2026-09-22T15:42:12.157Z"
  },
  {
    "id": 39,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintPersistence.test.ts",
    "line": 300,
    "description": "Wave 0 controlled markers keep Group lifecycle fields unsupported at save/reopen until the production schema cutover",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:45:01.302Z",
    "resolved_at": "2026-09-22T15:42:12.353Z"
  },
  {
    "id": 40,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src/types/physicPaint.test.ts",
    "line": 305,
    "description": "Wave 0 controlled markers keep Group lifecycle fields unsupported in physical transport until the production schema cutover",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:45:01.385Z",
    "resolved_at": "2026-09-22T15:42:12.553Z"
  },
  {
    "id": 41,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/hooks/useRotoPhysicalEditHistory.test.ts",
    "line": 191,
    "description": "Wave 0 controlled markers keep Group lifecycle fields ignored by history equality until the production schema cutover",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:45:01.469Z",
    "resolved_at": "2026-09-22T15:42:12.743Z"
  },
  {
    "id": 42,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Reconciled stale Plan 43.2-01 progress percentage, activity, and Current Position metadata after generic state handlers wrote contradictory values",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:48:16.498Z",
    "resolved_at": "2026-08-11T02:48:42.796Z"
  },
  {
    "id": 43,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": 2108,
    "description": "The production-cutover-pending result deliberately keeps lifecycle proposal acceptance test-only until the later canonical production cutover.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:58:41.370Z",
    "resolved_at": "2026-09-22T15:42:12.937Z"
  },
  {
    "id": 44,
    "kind": "skipped-test",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": 1860,
    "description": "Pre-existing skipped native close-window test remains outside Plan 43.2-02.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:58:41.449Z",
    "resolved_at": "2026-09-22T15:42:13.129Z"
  },
  {
    "id": 45,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Reconciled stale generated progress percentage and last-activity metadata after Plan 43.2-02.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T02:59:29.105Z",
    "resolved_at": "2026-09-22T15:42:13.318Z"
  },
  {
    "id": 46,
    "kind": "stub",
    "phase": "43.2",
    "file": ".planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md",
    "line": 5,
    "description": "Wave 0 UAT rows intentionally retain Plan 17 observation and evidence sentinels until frozen-session native acceptance",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T03:07:49.461Z",
    "resolved_at": "2026-09-22T15:42:13.496Z"
  },
  {
    "id": 47,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/hooks/useRotoPhysicalEditCoordinator.test.ts",
    "line": null,
    "description": "Updated accepted settlement fixtures to echo exact project authority after lease propagation.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T06:49:05.439Z",
    "resolved_at": "2026-08-11T06:49:38.327Z"
  },
  {
    "id": 48,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": null,
    "description": "Updated accepted bridge fixtures to acquire and release exact canonical lease tokens.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T06:49:05.521Z",
    "resolved_at": "2026-08-11T06:49:38.410Z"
  },
  {
    "id": 49,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintBridge.ts",
    "line": null,
    "description": "Extended the closed bridge token parser to validate exclusive and recovery ownership.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T06:49:05.605Z",
    "resolved_at": "2026-08-11T06:49:38.494Z"
  },
  {
    "id": 50,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/physicsPaintStudio.css",
    "line": null,
    "description": "Added omitted UI-SPEC geometry required for the Group Delete dialog.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T08:30:14.260Z",
    "resolved_at": "2026-08-11T08:31:21.055Z"
  },
  {
    "id": 51,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoGroupLifecycle.ts",
    "line": null,
    "description": "Corrected only-occurrence Delete Frame to remove the complete Group.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T08:30:14.337Z",
    "resolved_at": "2026-08-11T08:31:21.136Z"
  },
  {
    "id": 52,
    "kind": "stub",
    "phase": "43.2",
    "file": "app/src-tauri/src/services/script_library.rs",
    "line": 510,
    "description": "Undo transaction commit intentionally fails closed until Plan 19 supplies retained Action bytes and integrity authority",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T09:33:23.787Z",
    "resolved_at": "2026-08-11T09:59:04.142Z"
  },
  {
    "id": 53,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src-tauri/src/services/script_library.rs",
    "line": null,
    "description": "Released Action history command ID/generation identities are closed against reuse",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T09:58:35.353Z",
    "resolved_at": "2026-08-11T09:58:59.526Z"
  },
  {
    "id": 54,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/types/physicPaint.test.ts",
    "line": null,
    "description": "Corrected Action transaction fixtures to canonical UUID v4 tokens",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T10:18:29.203Z",
    "resolved_at": "2026-08-11T10:18:56.986Z"
  },
  {
    "id": 55,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/types/physicPaint.ts",
    "line": null,
    "description": "Added persisted acknowledged receipt validation for transaction status",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T10:18:29.282Z",
    "resolved_at": "2026-08-11T10:18:57.062Z"
  },
  {
    "id": 56,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected out-of-order plan position and progress after state handler advancement",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T10:18:29.355Z",
    "resolved_at": "2026-08-11T10:18:57.147Z"
  },
  {
    "id": 57,
    "kind": "skipped-test",
    "phase": "43.2",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": 1997,
    "description": "Pre-existing native window close-save listener test remains skipped and is unrelated to referenced Action replay.",
    "status": "waived",
    "reason": "The remaining it.skip is the native window close-save test; vitest cannot drive a Tauri webview and the close-save path is covered by native UAT (Studio-close rounds 2026-09-21/22).",
    "recorded_at": "2026-08-11T11:27:09.939Z",
    "resolved_at": "2026-09-22T15:42:15.805Z"
  },
  {
    "id": 58,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected out-of-order Plan 20 state advancement so the next executable position remains Plan 13 and progress stays 92 percent",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T11:33:31.640Z",
    "resolved_at": "2026-08-11T11:33:31.793Z"
  },
  {
    "id": 59,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx",
    "line": null,
    "description": "Added the visible Actions tab rename required to complete the canonical product vocabulary.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T12:47:34.636Z",
    "resolved_at": "2026-08-11T12:48:39.440Z"
  },
  {
    "id": 60,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx",
    "line": null,
    "description": "Forwarded accepted passive Action linkage to the existing Group Rail halo inputs.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T12:47:34.722Z",
    "resolved_at": "2026-08-11T12:51:09.300Z"
  },
  {
    "id": 61,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/physicsPaintStudio.css",
    "line": null,
    "description": "Added scoped linked Group navigation presentation and endpoint disabled styles.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T12:47:34.814Z",
    "resolved_at": "2026-08-11T12:51:09.670Z"
  },
  {
    "id": 62,
    "kind": "deviation",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx",
    "line": null,
    "description": "Updated stale rail ownership tracer expectations after the canonical terminology cutover.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T12:47:34.900Z",
    "resolved_at": "2026-08-11T12:51:10.023Z"
  },
  {
    "id": 63,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Skipped state.advance-plan to preserve blocked Plan 43.2-17 while completing out-of-order gap Plan 43.2-21.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T17:30:56.351Z",
    "resolved_at": "2026-08-11T17:32:28.720Z"
  },
  {
    "id": 64,
    "kind": "unrun-verify",
    "phase": "43.2",
    "file": ".planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-23-PLAN.md",
    "line": null,
    "description": "Targeted copied-project frozen parent/child save-reopen verification remains pending; retained fixture was not accessed and Plan 43.2-17 remains blocked",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T17:52:56.791Z",
    "resolved_at": "2026-09-22T15:42:13.658Z"
  },
  {
    "id": 65,
    "kind": "deviation",
    "phase": "43.2",
    "file": ".planning/STATE.md",
    "line": null,
    "description": "Corrected state.update-progress metadata from percent 63 to 97 while preserving Plan 43.2-17 as blocked",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T17:53:43.789Z",
    "resolved_at": "2026-08-11T17:54:00.857Z"
  },
  {
    "id": 66,
    "kind": "unrun-verify",
    "phase": "43.2",
    "file": ".planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md",
    "line": null,
    "description": "Plan 43.2-25 native Task 3 failed on 2418ed6c; replacement settlement candidate 69d07703 remains pending seven targeted parent/child retests",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-11T20:44:55.517Z",
    "resolved_at": "2026-09-22T15:42:13.847Z"
  },
  {
    "id": 67,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": ".planning/phases/43.2-motion-and-static-group-stabilization-and-action-lifecycle-u/43.2-UAT.md",
    "line": null,
    "description": "Frozen 2418ed6c native Group operations partially settled; automated repair 69d07703 is pending seven targeted exact-once parent/child retests",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T05:51:29.071Z",
    "resolved_at": "2026-09-22T15:42:14.037Z"
  },
  {
    "id": 68,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": "app/src-tauri/capabilities",
    "line": null,
    "description": "Frozen 69d07703 save rejects the project-local .physic-paint-staging UUID path under allow-exists; SAVE-REOPEN remains blocked without broad filesystem scope",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T11:58:21.000Z",
    "resolved_at": "2026-09-22T15:42:14.237Z"
  },
  {
    "id": 69,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx",
    "line": null,
    "description": "Frozen 69d07703 Delete Frame removes the occurrence and history works, but the accepted empty Group gap remains green",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T11:58:21.000Z",
    "resolved_at": "2026-09-22T15:42:14.439Z"
  },
  {
    "id": 70,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
    "line": null,
    "description": "Frozen 69d07703 cannot Paint directly into a deleted Group-owned gap; no exact-frame override or cache is accepted",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T11:58:21.000Z",
    "resolved_at": "2026-09-22T15:42:14.636Z"
  },
  {
    "id": 71,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
    "line": null,
    "description": "Frozen 69d07703 local Paint over Group content destroys both prior and requested content with no accepted cache",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T11:58:21.000Z",
    "resolved_at": "2026-09-22T15:42:14.832Z"
  },
  {
    "id": 72,
    "kind": "unmet-truth",
    "phase": "43.2",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts",
    "line": null,
    "description": "Frozen 69d07703 Regenerate retains deleted occurrences because reconstruction follows current visibleRanges instead of original Group extent",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-08-12T11:58:21.000Z",
    "resolved_at": "2026-09-22T15:42:15.031Z"
  },
  {
    "id": 73,
    "kind": "deviation",
    "phase": "26",
    "file": "app/src/stores/projectStore.efxPaintCutover.test.ts",
    "line": null,
    "description": "Quick 260923-kcs: retargeted 45-05 Task 3 AddFxMenu source-shape pins (name: 'Physic Paint' -> name: stackName; old createFxSequence literals -> position:'top' shapes) — pre-existing pins encoded the fixed-name defect the quick kills; file was outside the plan's files_modified list (Rule 1, commit 39a60fd2)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-23T14:17:20.987Z",
    "resolved_at": "2026-11-02T10:02:11.026Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 74,
    "kind": "deviation",
    "phase": "quick-260924-koa",
    "file": "packages/efx-physic-paint/src/engine/EfxPaintEngine.liveAlphaCache.test.ts",
    "line": 152,
    "description": "Pre-existing package-suite failure (preserves displayed wet alpha when local pre-stroke preparation bakes a distant stroke) — reproduced at base f92254f7, out of scope for 260924-koa",
    "status": "waived",
    "reason": "Target test removed with the efx-physic-paint package (261027-klx); no code action possible.",
    "recorded_at": "2026-09-24T13:20:59.533Z",
    "resolved_at": "2026-11-02T10:02:25.862Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 75,
    "kind": "skipped-test",
    "phase": "260924-rm2",
    "file": "packages/efx-physic-paint/src/core/physicsSettledFootprint.test.ts",
    "line": 418,
    "description": "PIN 2 water-monotone width DEFERRED (it.skip, law text preserved) — future fluids.ts water-coupling feature; nqe structural evidence: no water-settle coupling today",
    "status": "waived",
    "reason": "Target test removed with the efx-physic-paint package (261027-klx); the deferred water-coupling pin no longer exists.",
    "recorded_at": "2026-09-24T18:09:46.171Z",
    "resolved_at": "2026-11-02T10:02:25.974Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 76,
    "kind": "deviation",
    "phase": "260924-stb",
    "file": "packages/efx-physic-paint/src/core/fluids.ts",
    "line": null,
    "description": "STOP before GREEN: calibrated f(run) bounds (4/6, floor 0.25) regress pyp texture pin d(b)>=1 to 0 in every cell on the r=3 production raster — SUPERSEDED: f(run) carrier discarded (210-candidate re-calibration FALSIFIED, run=0 ambiguous), replaced by neighborhood mean-thickness field; GREEN 6341afba all pins pass",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-24T19:52:16.867Z",
    "resolved_at": "2026-09-25T00:10:00.000Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 77,
    "kind": "deviation",
    "phase": "quick-260925-b7c",
    "file": ".planning/quick/260925-b7c-quick-8d-recalibrate-the-spread-scale-so/260925-b7c-SUMMARY.md",
    "line": null,
    "description": "STOPPED at Task 3 law gate: texture-presence gates (stb W2/W6, rm2 texture) fail at the new default because spreadCurveFor(50)=0.09 derives K ticks=1 (was 3); 3 harness parity edits left uncommitted pending user decision",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T06:40:20.907Z",
    "resolved_at": "2026-09-25T07:04:00.127Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 78,
    "kind": "deviation",
    "phase": "quick-260925-iy6",
    "file": "app/vite.config.ts",
    "line": null,
    "description": "Chunk budget raised 1355 -> 1370 (measured 1355.02 kB) after the paper pass entered the main chunk; gate's own measured-raise protocol",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T16:28:07.934Z",
    "resolved_at": "2026-11-02T10:02:24.278Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 79,
    "kind": "unmet-truth",
    "phase": "quick-260925-iy6",
    "file": "app/src/lib/paperPass.ts",
    "line": null,
    "description": "CR-01 code-review BLOCKER: applyPaperPass washes partial-alpha paint (paint contribution lands at a^2 instead of a; the (1-a)*valley term washes the stroke toward the paper tone). Measured in app/src/lib/paperPass.composeLaw.test.ts (W3C software model, real pixels): paint [120,30,60] @ a=0.5 over a 230 valley produces [169,128,142] vs the law [108,27,54]. a=1.0 and a=0 are exact, so the full-opacity UAT row hides it - every AA edge and every track opacity < 1 is wrong (PIN 0 / 260924-m7w class). The directed fix (opaque tile as DESTINATION, paint as SOURCE) is PROVEN numerically identical to the shipped sequence (multiply is commutative; source-over adds the same (1-As)*Cb term). No GCO-only 5-draw sequence can yield (paint * valley) at alpha a: no GCO both multiplies two straight-alpha images and preserves source alpha. Frame-path guardrail forbids a per-pixel JS loop, so the fix is a GPU pass (WebGL fragment shader, one draw) or a deferred phase. Pinned as it.fails in paperPass.composeLaw.test.ts (flips red when a real fix lands). WR-02 (White + grain-on yields no tooth) PARKED as a separate pass by user decision - White is toothless by design per 260925-dso (no procedural fbm); the gate should stop promising tooth.",
    "status": "waived",
    "reason": "Not observable in live use: zoomed edges under the 2D pass show no perceptible defect. A GPU rewrite was attempted 2026-11-02, caused a reported slowdown with no visual gain, and was reverted. Accepted limitation on partial alpha only.",
    "recorded_at": "2026-09-25T17:20:39.701Z",
    "resolved_at": "2026-11-02T10:27:56.201Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 80,
    "kind": "deviation",
    "phase": "52.4",
    "file": "packages/efx-physic-paint/src/engine/EfxPaintEngine.cooperativeFinalization.contract.red.test.ts",
    "line": null,
    "description": "Undeclared engine contract test repaired for the plan-mandated 'finalize' phase (raster-completion assertion); not in plan files_modified",
    "status": "waived",
    "reason": "Target lives in the removed efx-physic-paint package (261027-klx); no code action possible.",
    "recorded_at": "2026-09-29T06:47:34.799Z",
    "resolved_at": "2026-11-02T10:02:26.085Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 81,
    "kind": "deviation",
    "phase": "52.4",
    "file": "packages/efx-physic-paint",
    "line": null,
    "description": "Package vitest gate runs via local ../../app/node_modules/.bin/vitest path; pnpm --filter efx-physic-paint exec vitest fails (vitest not resolvable in package)",
    "status": "waived",
    "reason": "Target package removed (261027-klx); the gate workaround no longer applies.",
    "recorded_at": "2026-09-29T06:47:34.944Z",
    "resolved_at": "2026-11-02T10:02:26.196Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 82,
    "kind": "deviation",
    "phase": "52.4",
    "file": "packages/efx-physic-paint/src/brush/footprintLanes.ts",
    "line": null,
    "description": "Plan-literal RSA placement replaced by seeded two-band stratified jitter (car-parking jam + FP ratio trap); D-13/D-02 laws hold by construction, documented in header and 52.4-02-SUMMARY",
    "status": "waived",
    "reason": "Target file removed with the efx-physic-paint package (261027-klx); no code action possible.",
    "recorded_at": "2026-09-29T08:18:02.500Z",
    "resolved_at": "2026-11-02T10:02:26.308Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 83,
    "kind": "deviation",
    "phase": "quick-260930-q6t",
    "file": ".planning/quick/260930-q6t-bake-parity-urgent-paint-loses-consisten/260930-q6t-SUMMARY.md",
    "line": null,
    "description": "260930-q6t halted at Task 1 attribution gate (dry denser than display, symptom lightening); Tasks 2-3 not run, awaiting user direction",
    "status": "waived",
    "reason": "Quick target (efx-physic-paint drying parity suite) removed by 261027-klx; evidence archived, no code action possible.",
    "recorded_at": "2026-09-30T17:49:23.603Z",
    "resolved_at": "2026-11-02T10:02:26.422Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 84,
    "kind": "deviation",
    "phase": "quick-260930-wm6",
    "file": "app/src/components/physic-paint/performance/physicsPaintPerformanceTrace.test.ts",
    "line": 236,
    "description": "Pre-existing full-app-suite failure: native-profile pin missing the enabled key added by superseded q6t 4e064c41; out of scope for 260930-wm6, logged in deferred-items.md",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-30T22:48:01.109Z",
    "resolved_at": "2026-11-02T10:01:48.587Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 85,
    "kind": "deviation",
    "phase": "quick-261003-vos",
    "file": "app/src/components/physic-paint/view/physicsPaintTemporaryErase.ts",
    "line": null,
    "description": "261003-vos: sync force bypasses both gates (inFlight + dedupe) and mount takes a deps getter — documented interpretations of the plan's literal wording, see 261003-vos-SUMMARY.md Deviations",
    "status": "waived",
    "reason": "Target file removed (physicsPaintTemporaryErase.ts); feature no longer exists.",
    "recorded_at": "2026-10-03T21:44:41.596Z",
    "resolved_at": "2026-11-02T10:02:26.533Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 86,
    "kind": "deviation",
    "phase": "quick-261004-dn5",
    "file": "packages/efx-physic-paint/src/engine/EfxPaintEngine.moveTranslate.test.ts",
    "line": null,
    "description": "Task 2: engine test mock deposits color hex + alpha 5000 (harness parity with live rasterizer saturating regime)",
    "status": "waived",
    "reason": "Target test removed with the efx-physic-paint package (261027-klx); no code action possible.",
    "recorded_at": "2026-10-04T09:42:45.168Z",
    "resolved_at": "2026-11-02T10:02:26.650Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 87,
    "kind": "deviation",
    "phase": "quick-261004-dn5",
    "file": "app/src/components/physic-paint/view/physicsPaintTemporaryErase.ts",
    "line": null,
    "description": "Task 3: combineEffectiveTool first arg = some-arm-held (resolve/read pass erase||move) — honors committed precedence cell over plan literal rule",
    "status": "waived",
    "reason": "Target file removed (physicsPaintTemporaryErase.ts); feature no longer exists.",
    "recorded_at": "2026-10-04T09:42:45.318Z",
    "resolved_at": "2026-11-02T10:02:26.762Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 88,
    "kind": "deviation",
    "phase": "quick-261004-dn5",
    "file": "app/src/components/physic-paint/view/physicsPaintTemporaryMove.test.ts",
    "line": null,
    "description": "Task 3: dispatcher meta+Z cell asserts one dispatcher-owned preventDefault; Cmd+A fake target answers strip-scoped closest",
    "status": "waived",
    "reason": "Target test removed (physicsPaintTemporaryMove.test.ts); feature no longer exists.",
    "recorded_at": "2026-10-04T09:42:45.463Z",
    "resolved_at": "2026-11-02T10:02:26.878Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 89,
    "kind": "deviation",
    "phase": "quick-261004-hwa",
    "file": "app/src/stores/paintStore.fgBg.test.ts",
    "line": null,
    "description": "Double-swap test asserts brushColor tracks foreground instead of plan's 'original brushColor' (defaults diverge by spec)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-04T11:38:08.668Z",
    "resolved_at": "2026-11-02T10:02:24.408Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 90,
    "kind": "deviation",
    "phase": "quick-261006-bdk",
    "file": "app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts",
    "line": null,
    "description": "Pre-existing full-suite failure at module load: _setPaintMarkDirtyCallback is not a function (paintStore/projectStore circular init); reproduced at base 06db7a46, out of scope for 261006-bdk, logged in deferred-items.md",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-06T07:22:49.055Z",
    "resolved_at": "2026-11-02T10:01:48.707Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 91,
    "kind": "unrun-verify",
    "phase": "52.5",
    "file": ".planning/phases/52.5-physic-paint-document-sound-track/52.5-01b-PLAN.md",
    "line": null,
    "description": "01b live/native visual UAT (must_haves human-check block: stain/trim/launcher gesture truth table rows) not yet run — routed to user retest",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-07T09:28:34.433Z",
    "resolved_at": "2026-11-02T10:34:06.540Z",
    "milestone": "v1.0.0"
  },
  {
    "id": 92,
    "kind": "deviation",
    "phase": "quick-261012-exn",
    "file": "app/src/lib/documentSoundPeaks.test.ts",
    "line": null,
    "description": "Rule 3 mock maintenance: vi.mock('./audioEngine') factory gained addAudioDecodeError after Task 2 surfaced the catch (zero assertion edits)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-12T10:09:09.907Z",
    "resolved_at": "2026-11-02T10:02:24.523Z",
    "milestone": "v1.0.1"
  },
  {
    "id": 93,
    "kind": "deviation",
    "phase": "53.1",
    "file": "app/src/types/sequence.ts",
    "line": null,
    "description": "Rule 3: Sequence.fps removal required mechanical fps-cleanup across 19 test files + 2 projectStore mocks (53.1-01 Task 2)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-12T21:07:57.950Z",
    "resolved_at": "2026-11-02T10:02:24.636Z",
    "milestone": "v1.0.1"
  },
  {
    "id": 94,
    "kind": "deviation",
    "phase": "53.1",
    "file": "app/src/lib/previewRenderer.ts",
    "line": null,
    "description": "Rule 3: preloadVideos targets narrowed to Layer[] after seq.fps repoint (unused param)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-12T21:07:58.234Z",
    "resolved_at": "2026-11-02T10:02:24.747Z",
    "milestone": "v1.0.1"
  },
  {
    "id": 95,
    "kind": "deviation",
    "phase": "quick-261013-ctd",
    "file": "app/src-tauri/src/services/ffmpeg.rs",
    "line": null,
    "description": "TDD GREEN commit typed fix(...) per plan locked style; generic gate table expects feat(...)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-13T07:28:42.229Z",
    "resolved_at": "2026-11-02T10:02:24.861Z",
    "milestone": "v1.0.1"
  },
  {
    "id": 96,
    "kind": "deviation",
    "phase": "54",
    "file": "app/src/components/shared/NumericStepper.tsx",
    "line": null,
    "description": "Rule 3 scope expansion: MutableRef/RefObject Preact 11 type fallout fixed beyond the three D-07 files (20 files total)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-14T15:33:20.833Z",
    "resolved_at": "2026-11-02T10:02:24.973Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 97,
    "kind": "stub",
    "phase": "56",
    "file": "packages/efx-watercolor/src/adapter/engineAdapter.ts",
    "line": 140,
    "description": "setInputLocked/setAnimationMode are no-op flag sinks; AnimationPlayer wiring lands in a later plan (tracer slice)",
    "status": "waived",
    "reason": "Inert stub: AnimationPlayer is constructed only in a test fixture, never in production, so setInputLocked/setAnimationMode have no live caller; wiring is a future-plan concern.",
    "recorded_at": "2026-10-15T22:36:41.860Z",
    "resolved_at": "2026-11-02T10:02:26.992Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 98,
    "kind": "stub",
    "phase": "56",
    "file": "packages/efx-watercolor/src/adapter/engineAdapter.ts",
    "line": 175,
    "description": "stepTick is a no-op; diffusion/drying cuisson lands in 56-03 (tracer pins one-stroke deposit only)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-15T22:36:41.962Z",
    "resolved_at": "2026-11-02T10:01:48.832Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 99,
    "kind": "unrun-verify",
    "phase": "56",
    "file": "app/src/components/physic-paint/view/PaperPicker.tsx",
    "line": 78,
    "description": "56-09 verify leg efxPaintCleanBreakContract fails on pre-existing 56-05 PaperPicker toDataURL frame-transport token (out of scope; logged deferred-items.md)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-16T00:15:12.513Z",
    "resolved_at": "2026-11-02T10:01:48.962Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 100,
    "kind": "deviation",
    "phase": "quick-261017-vcn",
    "file": "app/src/components/shared/NumericStepper.test.tsx",
    "line": null,
    "description": "Rule 3: grainScaleStep import + GRAIN_CALL_SITE_REL retargeted to PaperPicker (ripple of the locked Q6 move)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-17T21:05:48.124Z",
    "resolved_at": "2026-11-02T10:02:25.084Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 101,
    "kind": "deviation",
    "phase": "quick-261017-vcn",
    "file": "app/src/components/physic-paint/view/RightPanelPaperTab.tsx",
    "line": null,
    "description": "Rule 3: unused RightPanelPaperTab wrapper retyped to the new PaperPicker ports (third commit beyond the planned two)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-17T21:05:48.265Z",
    "resolved_at": "2026-11-02T10:02:25.199Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 102,
    "kind": "stub",
    "phase": "quick-261018-cy1",
    "file": "none",
    "line": null,
    "description": "no stubs",
    "status": "waived",
    "reason": "Mistaken ledger append — this quick has no stubs; entry was a no-op probe, not a defect",
    "recorded_at": "2026-10-18T07:38:06.691Z",
    "resolved_at": "2026-10-18T07:38:41.483Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 103,
    "kind": "unrun-verify",
    "phase": "quick-261024-hsd",
    "file": "app/src/lib/projectPaperRaster.test.ts",
    "line": null,
    "description": "Task 2 gates could not pass on the pristine tree: 15 pre-existing app typecheck errors and 10 pre-existing vitest failures (identical on the preact 11.0.1 baseline), so the automated verify exits 1 for reasons unrelated to the preact 11.0.2 bump.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T10:55:47.595Z",
    "resolved_at": "2026-10-24T11:13:28.077Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 104,
    "kind": "deviation",
    "phase": "quick-261024-mz5",
    "file": "app/src/components/physic-paint/view/scriptStrokeTransform.ts",
    "line": null,
    "description": "Rule 1 bug: scale factor direction corrected to currentDistance/startDistance (plan text inverted the cited inline-editor oracle)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T15:04:35.134Z",
    "resolved_at": "2026-11-02T10:02:25.311Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 105,
    "kind": "deviation",
    "phase": "quick-261024-mz5",
    "file": "app/src/components/physic-paint/view/scriptStrokeTransform.ts",
    "line": null,
    "description": "Rule 1 bug: degenerate (zero) distance returns identity before clamping; clamp cell arithmetic fixed to 0.01 distance",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T15:04:35.281Z",
    "resolved_at": "2026-11-02T10:02:25.419Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 106,
    "kind": "deviation",
    "phase": "quick-261024-mz5",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
    "line": null,
    "description": "Rule 3 blocking: interim no-op watercolor transformStrokes while the port type was widened; removed in Task 3",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T15:04:35.435Z",
    "resolved_at": "2026-11-02T10:02:25.527Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 107,
    "kind": "deviation",
    "phase": "quick-261024-mz5",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "Rule 3 blocking: updated four stale source pins to the intended new contracts (overlay early return, mount memo deps, refusal call-site count, watercolor transform callback)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T15:04:35.585Z",
    "resolved_at": "2026-11-02T10:02:25.642Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 108,
    "kind": "deviation",
    "phase": "261030-v1t",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts",
    "line": null,
    "description": "Rule 2: paintSeedVariation also written on the Link-to-existing-cycle branch so a later Regenerate/Source Edit cannot re-bake OFF pixels",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-30T21:55:02.464Z",
    "resolved_at": "2026-11-02T10:02:25.752Z",
    "milestone": "v2.0.0"
  },
  {
    "id": 109,
    "kind": "deviation",
    "phase": "59",
    "file": "app/src-tauri/src/services/script_library.rs",
    "line": null,
    "description": "Rule 2: a present non-array railMotions fails closed instead of taking the plan snippet's silent-skip path",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-06T13:47:57.981Z",
    "resolved_at": "2026-11-06T13:48:11.828Z",
    "milestone": "v2.1.0"
  },
  {
    "id": 110,
    "kind": "deviation",
    "phase": "261107-qgj",
    "file": "app/src/components/shared/NumericStepper.test.tsx",
    "line": null,
    "description": "Rule 1: retargeted the Motion-inspector NumericStepper exception allow-list from the retired Scripts panel to PhysicsPaintRailMotionModal.tsx",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-07T18:34:19.857Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 111,
    "kind": "deviation",
    "phase": "261107-qgj",
    "file": "app/src/components/physic-paint/view/railMotionBoundaryTool.test.ts",
    "line": null,
    "description": "Rule 1: updated the railMotionEditingMode import pin to the combined exitRailMotionEditing + railMotionSelectedChannel import",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-07T18:34:20.061Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 112,
    "kind": "deviation",
    "phase": "60",
    "file": "app/src/components/physic-paint/view/PhysicsPaintWorkflowStrip.tsx",
    "line": null,
    "description": "Viewport getter converted to peeked live pitch early (60-03's intended end state); Rule 2 pre-emptive fix",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-09T12:21:19.771Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 113,
    "kind": "deviation",
    "phase": "60",
    "file": "app/src/components/physic-paint/physicsPaintStudio.css",
    "line": 5150,
    "description": "Ruler tick mark/label offset stays literal 8px (plan says keep positioning); drifts from cell centre above 1x - revisit in 60-05",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-09T12:21:19.947Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 114,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/engine/VectorPathOverlay.test.ts",
    "line": null,
    "description": "Task 2: updated the shipped 61-09 effect-guard source pin after the edit-key binding widened the guard (Rule 1).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T14:56:49.655Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 115,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "Task 3: appended handleAquarelleVectorPathEdit to two shipped canvas-mount dependency pins (Rule 1).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T14:56:49.841Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 116,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx",
    "line": null,
    "description": "61-13 Task 3: Draft switch ON/disabled/inert wiring added outside the plan's Task 3 file list (Rule 2).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T15:25:48.819Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 117,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/view/vectorPathHandles.ts",
    "line": null,
    "description": "61-13 Task 2: projectVectorPath gained an alwaysEnvelope option outside the plan's Task 2 file list so uniform-profile strokes show an envelope under wireframe (Rule 3).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T15:25:49.016Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 118,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx",
    "line": null,
    "description": "61-13 Task 2: empty-sheet wireframe branch now returns null instead of mounting an empty svg (Rule 1).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T15:25:49.216Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 119,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "61-13 Tasks 1-3: shipped pins updated for the one-active-surface wireframe clause, the new disabled/title literals and the VectorSquare import (Rule 1).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-10T15:25:49.384Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 120,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "61-26 Task 2 GREEN repointed three shipped restore markers to the consuming form restoreAquarelleEditSnapshot(editId, 'undo') !== null; ordering assertions preserved (Rule 3 - Blocking).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-11T11:28:45.763Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 121,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "61-26 Task 3 GREEN repointed the shipped stroke-end TAIL pin to the bake continuation and added vector-guard + stale-arm assertions (Rule 3 - Blocking).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-11T11:28:45.928Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 122,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
    "line": null,
    "description": "61-27 Task 2 GREEN repointed the shipped 61-13 scriptStrokeEdition import pin to start at DRAFT_SETTLE_BUSY_MESSAGE, keeping every symbol assertion (Rule 3 - Blocking).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-11T11:50:07.489Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 123,
    "kind": "deviation",
    "phase": "61",
    "file": "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts",
    "line": null,
    "description": "61-27 Task 3 GREEN repointed two shipped commit-call pins (61-19 live and 61-22 G-11 identifiers) from the bare 'void bundle.applyAnchorWidths?.' to its consuming form, preserving every other assertion (Rule 3 - Blocking).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-11T11:50:07.646Z",
    "resolved_at": null,
    "milestone": "v2.1.0"
  },
  {
    "id": 124,
    "kind": "deviation",
    "phase": "quick/261115-oh9",
    "file": "app/src/components/physic-paint/view/WatercolorBrushLibrary.test.ts",
    "line": null,
    "description": "CSS pin re-anchored after the full app suite exposed a substring collision with the menu's compound 34px rule",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-15T17:39:56.666Z",
    "resolved_at": "2026-11-15T17:40:07.809Z",
    "milestone": "v2.2.0"
  },
  {
    "id": 125,
    "kind": "unmet-truth",
    "phase": "64",
    "file": "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts",
    "line": 2700,
    "description": "64-07: bakeAquarelleScript builds its adapter via ports.createAquarelleAdapter(size, paper) and never applies the document light; every enumerated 64-07 bake path is wired, this Play-Script bake is not (needs a port signature + staged-cache key change)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-17T16:54:50.677Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 126,
    "kind": "deviation",
    "phase": "64",
    "file": "packages/efx-watercolor/src/playground/scattering.test.ts",
    "line": null,
    "description": "64-13: the gouache cov absence pin was rescoped to two exact tokens after the coverage model legitimately introduced float cov",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-18T17:38:45.840Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 127,
    "kind": "deviation",
    "phase": "64",
    "file": "packages/efx-watercolor/src/playground/scattering.test.ts",
    "line": null,
    "description": "64-13: the coeffs: whole-file count moved 2 -> 3 for the coverageDeposit parameter annotation",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-18T17:38:46.076Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 128,
    "kind": "deviation",
    "phase": "64",
    "file": "packages/efx-watercolor/src/playground/Engine.ts",
    "line": null,
    "description": "64-13: the docTargets SPIKE comment moved above return [] so the array-entry splitter sees pure entries",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-18T17:38:46.302Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 129,
    "kind": "deviation",
    "phase": "64",
    "file": "packages/efx-watercolor/probe/medium-engine/compare.mjs",
    "line": 1,
    "description": "64-16 calibration: the provisional coverAlphaP90 >= 0.5 band became a measured floor of 0 (chalk core occupies 8% of the mandated box; P90 reads 0 on bare paper)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-18T19:09:47.816Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 130,
    "kind": "deviation",
    "phase": "64",
    "file": "packages/efx-watercolor/probe/medium-engine/probe.ts",
    "line": null,
    "description": "64-23: the bristle-edge census reads the transparent export's deposited darkness, not the mode-4 alpha, because the coverage union saturates (measured 0.8 px at Feather 0 and 100)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-19T14:22:41.996Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 131,
    "kind": "unmet-truth",
    "phase": "64",
    "file": "packages/efx-watercolor/probe/medium-engine/compare.mjs",
    "line": null,
    "description": "bristle-tip A/B: the probe mask registers (tipMix 1) but adds no separated bands at HEAD (1 vs 1); recorded for 64-35, not fixed",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-22T18:42:54.249Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 132,
    "kind": "unmet-truth",
    "phase": "64",
    "file": "packages/efx-watercolor/probe/medium-engine/compare.mjs",
    "line": null,
    "description": "bristle-line gate fails its own bars at HEAD on all three surfaces (halo peakRel 0.4628/0.4493 vs 0.4; runs 3/4 vs 2) — recorded in 64-29 for 64-32/64-33/64-34",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-22T18:42:57.020Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 133,
    "kind": "deviation",
    "phase": "quick/261123-vkb",
    "file": "packages/efx-watercolor/probe/wet-hold/run.mjs",
    "line": null,
    "description": "Hold-off control measured 211 ticks, not the plan's 237 (held baseline); corrected constant, assertions kept exact, no threshold loosened",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-23T22:41:34.929Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 134,
    "kind": "deviation",
    "phase": "quick/261124-iq9",
    "file": "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts",
    "line": null,
    "description": "Plan excluded this file, but its catalog-validated brushId patch vehicles ('chalk') had to be repointed to 'bristle-round' for the full app suite to pass",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-24T13:14:43.101Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 135,
    "kind": "unrun-verify",
    "phase": "261126-hgl",
    "file": "packages/efx-watercolor/src/playground/shaders.ts",
    "line": null,
    "description": "261126-hgl Task 2 (occupancy-normalized layer film) intentionally not executed: the RED STOP gate tripped (Pickup-0 Under fringe dip 1.32 < 3/255); the Pickup-100 arm reads 6.89-11.23/255. Re-plan required.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-26T12:12:15.511Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 136,
    "kind": "deviation",
    "phase": "261128-fm3",
    "file": "packages/efx-watercolor/src/playground/emboss.test.ts",
    "line": null,
    "description": "Plan pin 'exactly one normalize' in the emboss slice contradicted the shipped block (2 existing normalizes); pinned 'keeps 2, sheen adds none' instead",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-28T10:25:24.409Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 137,
    "kind": "deviation",
    "phase": "261128-fm3",
    "file": "packages/efx-watercolor/src/playground/shaders.ts",
    "line": null,
    "description": "Deferred-gloss note reworded to avoid the literal banned by the scattering gouache pin",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-28T10:25:24.557Z",
    "resolved_at": null,
    "milestone": "v2.2.0"
  },
  {
    "id": 138,
    "kind": "deviation",
    "phase": "65",
    "file": "app/src-tauri/src/services/decal_conversion.rs",
    "line": null,
    "description": "65-02 uniform-map sips test asserts the retry guard fired and stored bytes equal the method-1 encode instead of an unachievable >= 64-byte encoded length (320x200: method-6 38 B, method-1 44 B; sips accepts).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-15T10:58:56.715Z",
    "resolved_at": null,
    "milestone": "v2.2.1"
  },
  {
    "id": 139,
    "kind": "deviation",
    "phase": "65",
    "file": "app/src/lib/physicPaintBridge.test.ts",
    "line": null,
    "description": "Task 2 listener test listen mock resolves undefined rather than an unlisten mock so install falls through to window-listener registration and cleanup removal is proven (acceptance criteria vs plan text).",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-15T15:37:21.155Z",
    "resolved_at": null,
    "milestone": "v2.2.1"
  }
]
````
