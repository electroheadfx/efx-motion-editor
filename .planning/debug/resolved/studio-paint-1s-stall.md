---
status: resolved
trigger: "Studio paint ~1s stalls — BLOCKING (no interruption during painting). Hard rule: the artist must NEVER be interrupted during painting — no stalls, no ruptures. Any interruption of the paint flow is a blocking bug and takes priority over closing/merging the phase and over regenerating the phase verification. Symptom: during a Studio paint session the paint flow freezes for ~1 second, intermittently and regularly, while painting continuously (strokes back to back). After the stall, painting is fluid again. The same ~1s stall also happens at the START of painting after switching tool, tip or brush response. It shows up when a lot of painting accumulates. User hypothesis (grounded in code): autosave fires during active painting. app/src/lib/autoSave.ts re-arms a 2s debounce on every physicPaintVersion bump; the bump fires at stroke finalize (PhysicsPaintStudio.tsx canvasCompletedMutationImplRef.current), so 2s after a stroke ends the debounce calls projectStore.saveProject({ skipPaintFlush: true }) — a full document re-serialize + disk write — right in the middle of the next strokes; there is also a 60s safety-net interval. Expected behaviour per the user: Studio must defer saving while painting — save only after several seconds (~3-5s) without painting activity, plus flush on pause/blur/close. Also test the first-paint-after-switch stall (tool/tip/brush response) — may be shader/pipeline recompile or sampler re-binding (new 67 shader permutations), possibly separate from autosave. Context: branch gsd/phase-67-decal-relief-paper-grain (Phase 67 + quick 261219-p9u). Unknown whether the stall predates it — check if cheap."
created: 2026-12-19
updated: 2026-12-19 (resolved — live UAT passed)
---

# Debug Session: studio-paint-1s-stall

## Symptoms

- **Expected behavior:** Studio never interrupts painting. Autosave is deferred while painting: save only after ~3-5s without paint activity, plus flush on pause/blur/close. No ~1s stall at the start of painting after switching tool, tip or brush response.
- **Actual behavior:** Paint flow freezes ~1s intermittently and regularly during continuous back-to-back strokes; fluid again after the stall. Same ~1s stall at the START of painting after switching tool, tip or brush response. Appears when a lot of painting accumulates.
- **Errors:** None observed — a silent freeze.
- **Timeline:** Unknown whether it predates branch gsd/phase-67-decal-relief-paper-grain (Phase 67 decal relief + quick 261219-p9u). Check if cheap.
- **Reproduction:** Paint continuously (strokes back to back) with a lot of accumulated painting; also switch tool/tip/brush response then start painting.

## Suspected causes (from user, grounded in code)

- **H1 — autosave during painting:** `app/src/lib/autoSave.ts` re-arms a 2s debounce on every `physicPaintVersion` bump. The bump fires at stroke finalize (`PhysicsPaintStudio.tsx` `canvasCompletedMutationImplRef.current`), so 2s after a stroke ends the debounce calls `projectStore.saveProject({ skipPaintFlush: true })` — a full document re-serialize + disk write — right in the middle of the next strokes. There is also a 60s safety-net interval.
- **H2 — first-paint-after-switch stall (possibly separate):** shader/pipeline recompile or sampler re-binding on tool/tip/brush-response switch (new Phase 67 shader permutations).

## Constraints

- Blocking high-priority bug: the artist must NEVER be interrupted during painting.
- Claude does NOT run the app — the user runs it and does live UAT.
- Tests: `vitest run` only, never watch mode.
- Preact + @preact/signals — follow `efx-preact-reactivity` skill if touching components/stores/signals.
- Paint skills family: load `Skill("efx-studio-paint")` router before changing anything that affects what paint looks like.
- Fix should ride existing machinery; defer saving while painting (expected: save after ~3-5s idle, flush on pause/blur/close).

## Current Focus

- hypothesis: H1 CONFIRMED BY MEASUREMENT — the main-window autosave is a ~1 s stall machine: `persist.total` 1034 ms (`persist.commit` 719 ms, `persist.media` 235 ms), and the Studio's rAF starved in 3 chunks (230/265/224 ms) exactly inside the save window (capture 2026-12-19 ~22:09). H3 REFUTED (snapshot.encode n=75, 2–4 ms). H2 (first-paint-after-switch stall) UNVERIFIED — not reproduced in the demo (user had NOT changed tip); no GL compile sample ≥10 ms appeared (`gl.linkProgram` / `gl.getProgramParameter` / `gl.compileShader` probe armed).
- next_action: LIVE UAT of the autosave deferral fix (files below) — user paints a real session; confirm no stalls during painting, save lands ~4 s after pause, flush on blur/close. Re-run the H2 check in the same session (switch tip!) with the /tmp capture still armed.
- reasoning_checkpoint: see Evidence entries 2026-12-19T22:20Z
- tdd_checkpoint: unit tests written and green (physicPaintActivity.test.ts 14; autoSave.studioPaintActivity.test.ts 5; affected suites 562 passed; tsc clean)

## Fix (implemented 2026-12-19, awaiting live UAT)

- **`app/src/lib/physicPaintActivity.ts`** (NEW, cross-realm leaf module, mirrors physicPaintDraftMode.ts): event `physic-paint:paint-activity`, `STUDIO_PAINT_IDLE_SAVE_DELAY_MS = 4000`; main-realm clock `lastStudioPaintActivityAt` + `studioPaintDeferRemainingMs(now)`; `installPhysicPaintActivityListener()` (listens activity + `physic-paint:window-closed` → clear gate + flush); `publishStudioPaintActivity()` (Studio realm, emitTo main, never throws).
- **`app/src/lib/autoSave.ts`**: extracted `attemptSave()`; `runDebouncedSave()` re-arms the 2 s debounce by `studioPaintDeferRemainingMs` while the artist is painting; the 60 s interval skips while deferring; `setStudioPaintActivityHandlers({onActivity: scheduleSave, onFlush: flushStudioPaintSave})` registered in startAutoSave / cleared in stopAutoSave; `flushStudioPaintSave()` clears the debounce and saves immediately.
- **`app/src/components/physic-paint/bridge/useStudioPaintActivityPublisher.ts`** (NEW): Studio-side hook — window capture listeners for pointerdown/move/up/cancel + wheel (painting strokes do NOT pass through the drag-hook gesture scheduler); throttled `active:true` reading ≤1/s + 1 s keepalive while active; 1.2 s quiet → `active:false` reading carrying the last activity instant; window blur → flush reading.
- **`app/src/components/physic-paint/PhysicsPaintStudio.tsx`**: mounts `useStudioPaintActivityPublisher()`.
- **`app/src/main.tsx`**: `await installPhysicPaintActivityListener()` beside the draft-mode install.
- Tests: `app/src/lib/physicPaintActivity.test.ts` (14), `app/src/lib/autoSave.studioPaintActivity.test.ts` (5, deferral/keepalive/interval/flush/window-closed).

## Instrumentation (TEMPORARY, uncommitted working-tree edits, 2026-12-19)

- `app/src/components/physic-paint/performance/physicsPaintPerformanceTrace.ts` — TEMP DEBUG block (`STALL_CAPTURE_DEV`, armed in DEV inside Tauri via `__TAURI_INTERNALS__` check): MessageChannel JS-gap probe (>120 ms) + rAF-gap probe (>120 ms) + WebGL2 prototype timing (linkProgram / getProgramParameter / compileShader ≥10 ms → telemetry samples `gl.*`) ; every 2 s writes `{name, clock{dateNowMs,perfNowMs}, jsGaps, rafGaps, summary, samples(last 300), counters}` to `/tmp/efx-stall-capture-studio.json` (Studio window, pathname `/physics-paint`) and `/tmp/efx-stall-capture-main.json` (main window) via `write_debug_capture`.
- `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts` — `snapshot.encode` sync-cpu sample around `encodeStudioScriptSnapshot` in prepareSave.
- Profile flag `efx.physicsPaint.profile=1` already set in user storage → existing `recordPhysicsPaintPerformance` samples (persist.* autosave stages in main window; bridge.applyEncode etc. in Studio) are collected.
- Validation: vitest physicsPaintPerformanceTrace.test.ts 13 passed; studioScriptSnapshotController suites 105 passed; tsc --noEmit clean.

## Architecture notes (verified 2026-12-19)

- **Two webviews, two JS realms.** Main window runs `startAutoSave()` (main.tsx:134). The Studio is a SEPARATE Tauri window `efx-physic-paint` (lib.rs:213-271) at route `/physics-paint` (main.tsx:51 branch) and does NOT call startAutoSave. `physicPaintVersion` is per-realm; the child's stroke-finalize bump (PhysicsPaintStudio.tsx:8333) does NOT directly re-arm the parent's autoSave.
- **Parent bump path:** child stroke end → useRotoFramePersistenceCoordinator.upsertCachedFrame → queueParentPayload(kind 'apply-canvas') → sendPhysicPaintApplyPayload (emitTo 'main', toTransportPayload base64 of frame bytes) → parent applyPhysicPaintPayload → physicPaintStore.applyCanvas → updateRotoPhysicalRealKeyPayload/upsertRealRotoKeyFrame → _notifyVisualChange → `physicPaintVersion.value++` (physicPaintStore.ts:2796) → parent autoSave effect (autoSave.ts:81-85) re-arms the 2s debounce.
- **autoSave.ts:** 2s debounce (cleared+re-armed on every bump) and a 60s setInterval, both: if filePath && isDirty && (paintVersionsChanged() || nonPaintDirty) → saveProject({skipPaintFlush:true}) (autoSave.ts:44-51, 93-102).
- **saveProject skipPaintFlush path (projectStore.ts:971-1039):** savePaintData (legacy efx paintStore dirty frames — none in Studio) → cleanupOrphanedPaintFiles (exists+readDir) → buildEfxPaintDocuments → serializeRuntimeIntoDocument per active physic-paint layer (extractRuntimeStateForDocument + 2× buildEfxPaintDocumentRevision — each parseEfxPaintDocument + canonical encode + hash) → savePackage (efxPaintPersistence.ts:1123): preparePackageLayer (parse + docrev + compositerev + payload content tokens O(1) 64-byte head/tail) → manifest → per-changed-key media writes (sha256HexBytes async + IPC) → derived cache leg (fingerprint + per-frame tokens; 324 frames on disk in user project) → staged commit transaction over IPC. The runtime doc has 5 realKeyRecords; persisted layer JSON is 3.7 KB; frames dir 126 MB/324 webp; scripts 5.1 MB (snap 1.9 MB for the track).
- **Studio-side per-stroke sync work:** sendPhysicPaintApplyPayload → toTransportPayload (base64 of rendered frame webp) synchronously on the Studio thread at stroke end (stage bridge.applyEncode).
- **Studio script snapshot controller (studioScriptSnapshotController.ts):** markDirty() arms ONE 800ms debounce (`if (saveTimer !== null) return;` — NOT reset by later marks) → drainSaves → prepareSave → encodeStudioScriptSnapshot (binary codec, whole accumulated timeline) synchronously on the Studio main thread → commitSave (IPC). Live snapshot 1.9 MB.
- **Lazy GL program compiles at stroke start (packages/efx-watercolor Engine.ts):** trace() warms corner surface gather — `warmCornerSurfaceGather()` compiles 5 programs (bristleDeposit/Cover/Relief/CoverLayer/Marker SurfaceCorner) on the first live surface trace per engine instance (idempotent ??=); `gatherSurface` compiles 5 programs on first surface stamp (5421); `gatherLaw` 5 on featherLawActive; `warmOffsetSurfaceGather`/`warmOffsetCornerSurfaceGather` 5 each when tipOffset ≠ 1; `baseGatherProgram` when basePickupActive. GL.program (gl.ts:68) compiles+links synchronously and reads LINK_STATUS (forced sync wait). Memoized per engine instance — a compile only happens once per permutation per Studio session.
- **Prior art:** resolved session `periodic-global-stalls-macos` (2026-09-11) measured ~4.4 s main-thread blocks with exact 60 s spacing + debounce alignment = autosave full-document serialize (pre-52.1/52.2 save path). The save path has since been reworked (52.1 skip + 52.2 change tokens) — whether the modern save still costs ~1 s is unmeasured.
- **Profile flag is ON in the user's storage:** `efx.physicsPaint.profile=1` found in the app's LocalStorage sqlite — `recordPhysicsPaintPerformance` samples are being collected (dev build). `startPhysicsPaintStallDiagnostics()` is NOT auto-started; the `window.__EFX_PHYSICS_PAINT_PROFILE__` hook exists in DEV in both windows. `write_debug_capture` writes `/tmp/efx-stall-capture.json` (or `-{name}.json`, name [a-z0-9-]+).

## Hypotheses

- H1: parent-window autosave (2s debounce re-armed by apply-canvas bumps at stroke finalize; plus 60s safety interval) fires saveProject mid-painting → ~1s stall felt in the Studio. Expected fix per user: defer while painting — save after ~3-5s without paint activity + flush on pause/blur/close.
- H2: first-paint-after-switch stall = synchronous GL program compile/link on the Studio main thread at stroke start (warmCornerSurfaceGather 5 programs, gatherSurface 5 programs, etc.), or another first-paint-per-permutation cost (tip mask decode/upload, base gather).
- H3: Studio snapshot controller 800ms-debounced encode of the whole 1.9 MB script timeline on the Studio main thread (fires during continuous painting since the timer is not re-armed by later marks).
- H4: something else on the Studio main thread (to be named by the capture).

## Evidence

- timestamp: 2026-12-19T22:20:00Z
  checked: /tmp/efx-stall-capture-main.json + /tmp/efx-stall-capture-studio.json (user demo 22:08:57–22:11:12 local, 140 s, continuous painting 41→135 s, 75 strokes/snapshot encodes)
  found: ONE main-window autosave: persist.total 1034 ms (commit 719, media 235, layers 11, manifest 10), ending 22:09:09 — project frames mtime 22:09:08 confirms. Autosave start = 1.987 s after the stroke's apply-payload emit (2 s debounce exact). Studio rAF gaps 230/265/224 ms fall INSIDE the save window (JS-gap probe silent → frame starvation, not a Studio JS block). Studio docSync push at Studio start: 661 ms total — docSyncCheckpoint 123 + docSyncProject 147 + docSyncEncode 86 + docSyncEmit 303, JS gap 579 ms, rAF gap 408 ms. snapshot.encode n=75, p50 2 ms, max 4 ms. bridge.applyEncode n=1 (0 ms), webp encode 13 ms. No gl.* samples ≥10 ms.
  implication: autosave = measured ~1 s stall machine, magnitude matches the report; snapshot encode refuted; docSync = another ~0.6 s Studio block on structural changes.

- timestamp: 2026-12-19T22:20:00Z
  checked: why the user felt no slowdown in the demo ("done, but I not had slowdown here" / "in the demo I have not changed of tip")
  found: during the 94 s of continuous painting (41→135 s) NO apply-canvas payloads were delivered (live sheet accumulates; commits only at flush points) → parent physicPaintVersion never bumped → no debounce re-arm, 60 s interval skipped (paintVersionsChanged false) → no save fired while painting. The one autosave ran at 11–12 s, before painting started. Tip was not changed → the switch stall was not exercised.
  implication: to feel the stall the session needs commits during painting; the fix must gate on Studio paint activity (not on parent bumps, which are absent during live-sheet painting).

- timestamp: 2026-12-19T22:20:00Z
  checked: user report "The slowdown when happen is fixed by quit studio and re-open"
  found: closing the Studio flushes a save (project.mce/layers/frame mtime 22:12:22) → recordSaved() → paintVersionsChanged false → reopened session (live-sheet painting, no commits) produces no bumps → no saves → no stalls until the next commit.
  implication: consistent with H1 (no separate accumulation state required to explain the workaround).

- timestamp: 2026-12-19T22:00:00Z
  checked: autoSave.ts (full file), main.tsx entry routing, lib.rs Studio window creation
  found: autoSave runs ONLY in the main window; Studio is a separate webview without startAutoSave. Parent's physicPaintVersion bumps via apply-canvas payloads from the child (physicPaintStore.applyCanvas → _notifyVisualChange → physicPaintVersion++). 2s debounce re-armed per bump; 60s interval always fires while dirty.
  implication: the user's chain holds through the bridge (not via the child's own signal). During back-to-back painting (<2s between stroke finalizes) the debounce defers until a ≥2s gap; the 60s interval fires regardless → matches "intermittently and regularly".

- timestamp: 2026-12-19T22:00:00Z
  checked: projectStore.saveProject skipPaintFlush path + efxPaintPersistence.savePackage + prepareEfxPaintCacheLeg
  found: no single obvious 1s sync hotspot statically; candidates are the parses/revisions (O(doc), doc is small: 5 records/3.7 KB layer json), frame-token loops (O(1)/frame), async IPC writes, and the parent-window thread being busy.
  implication: cannot name the cost statically — needs measurement.

- timestamp: 2026-12-19T22:00:00Z
  checked: packages/efx-watercolor Engine.ts lazy program compiles + gl.ts GL.program
  found: 5-program compile groups compiled synchronously at stroke start (warmCornerSurfaceGather via trace(); gatherSurface via gatherProgram first stamp). Memoized per engine instance.
  implication: H2 mechanism exists for the first use of a permutation in a Studio session; attribution needs timestamps.

## Eliminated

- hypothesis: H3 (Studio script-snapshot 800 ms-debounced encode of the whole timeline stalls the Studio main thread)
  evidence: measured twice — snapshot.encode n=75 samples during 94 s of continuous painting, p50 2 ms, p95 3 ms, max 4 ms (timeline restored from the 1.9 MB .snap). Far from ~1 s.
  timestamp: 2026-12-19

- hypothesis: H1 detail — the child's own stroke-finalize bump re-arms the main autosave directly
  evidence: separate JS realms (Studio is the `efx-physic-paint` Tauri window). The parent bump comes only from the bridge's apply-canvas payloads (applyCanvas → _notifyVisualChange → physicPaintVersion++). During live-sheet painting there are NO apply payloads at all (measured).
  timestamp: 2026-12-19

## Resolution

root_cause: The main-window autosave fires `saveProject({skipPaintFlush:true})` on fixed timers — a 2 s debounce re-armed by the parent-realm `physicPaintVersion` bumps (each stroke's apply-canvas payload delivery) and a 60 s safety-net interval — regardless of whether the artist is painting in the Studio window. A measured autosave costs ~1 s (`persist.total` 1034 ms: commit 719, media 235) and starves the Studio's frame cadence for its whole window (3 rAF gaps of 230/265/224 ms inside the 1034 ms save) → the felt ~1 s paint freeze when it lands mid-painting. A secondary ~0.6 s Studio-main-thread block exists in the gesture-idle documentSync push (JS gap 579 ms, rAF 408 ms) on structural changes; not the reported paint-loop stall (no structural change during painting).
fix: Defer autosave while Studio paint activity is fresh — the Studio publishes pointer/wheel activity (throttled 1/s + keepalive, 1.2 s quiet → idle) over a new `physic-paint:paint-activity` bridge event; the main realm holds the 2 s debounce and the 60 s interval until `STUDIO_PAINT_IDLE_SAVE_DELAY_MS` (4000 ms) of quiet, then saves; Studio blur and window close flush immediately.
verification: LIVE UAT PASSED 2026-12-19 (user: "I didn't have none slowdown, all work... approbated UAT"). Post-fix capture (/tmp/efx-stall-capture-main.json, 22:22): 3 autosaves (persist.total 1253/139/500 ms) — #1 before painting began; #2 and #3 landed ~3.2 s and ~3.7 s after the last snapshot.encode (last stroke ≈ 4 s+ quiet, the 4 s gate), #3 = Studio close flush (rAF stops). None during painting. The ~1 s save cost itself persists (save #1 1253 ms with Studio rAF gaps 279/320/276/223 ms inside it) — the deferral keeps it out of painting. Unit: physicPaintActivity.test.ts 14 passed; autoSave.studioPaintActivity.test.ts 5 passed; affected suites 562 passed; tsc --noEmit clean. TEMP instrumentation (/tmp probes, snapshot.encode sample) reverted before commit. Note: H2 (first-paint-after-switch stall) was never reproduced — user did not change tip in either session — flagged for revisit if it recurs.
files_changed:
  - app/src/lib/physicPaintActivity.ts (new)
  - app/src/lib/physicPaintActivity.test.ts (new)
  - app/src/lib/autoSave.ts
  - app/src/lib/autoSave.studioPaintActivity.test.ts (new)
  - app/src/components/physic-paint/bridge/useStudioPaintActivityPublisher.ts (new)
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/main.tsx
  - (TEMPORARY, to revert before commit: app/src/components/physic-paint/performance/physicsPaintPerformanceTrace.ts TEMP block; app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts snapshot.encode sample)
oracle_type: measured (live /tmp capture)

