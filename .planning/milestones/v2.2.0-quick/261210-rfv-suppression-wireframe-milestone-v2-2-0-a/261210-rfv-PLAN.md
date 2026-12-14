---
phase: 261210-rfv
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/scriptStrokeEdition.ts
  - app/src/components/physic-paint/view/aquarelleVectorPathCommit.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/studioOperationLatch.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/components/physic-paint/engine/committedFrameRelight.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
  - app/src/components/physic-paint/view/vectorPathHandles.ts
  - app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
  - app/src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/engine/committedFrameRelight.test.ts
  - app/src/efx-paint/compositor/vectorStrokeExportParity.test.ts
  - app/src/efx-paint/compositor/efxPaintCompositeCache.test.ts
  - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts
  - app/src/components/physic-paint/view/aquarelleWetPaintGate.test.ts
  - app/src/components/physic-paint/view/AquarelleToolRow.test.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/view/studioOperationLatch.test.ts
autonomous: true
requirements: [261210-rfv]
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 3
  confidence: high

must_haves:
  truths:
    - "Draft is the only view latch on the paint stack: scriptStrokeEdition exports no wireframe signal, setter, settle-in-flight flag or message; setDraftMode's off-guard is dirty-only exactly as before 61-18 (D-rfv-02)."
    - "The rail renders no Wireframe control and imports no VectorSquare; Select and the water button enable/disable exactly on the shipped expressions, and no gate anywhere references a wireframe latch (D-rfv-01, D-rfv-03)."
    - "Draft ON still draws the bold contour and suspends the bake; turning Draft OFF still settles through the same handleDraftToggle path with no refusal; Preview size still draws the recorded-pressure band as the editing envelope (D-rfv-04)."
    - "The select/drag/transform overlay, the pen draw surface and every gesture render byte-identically for their own states; their leaves mount on select/drag/transform or pen/edit alone (D-rfv-04)."
    - "projectVectorPath carries no alwaysEnvelope option; the envelope exists only for a non-uniform width profile, and the overlay's construction envelope is gated on previewStrokeSize AND hasRecordedPressureProfile (D-rfv-04)."
    - "A session-only view flag never reaches persisted bytes: the export-parity and cache-key pins are re-expressed Draft-only and stay green (D-rfv-05)."
    - "Repo-wide, the word wireframe survives only in app/src/components/canvas/PaintOverlay.tsx (the editor's FX-stroke selection wireframe, D-35, a different feature); app/src otherwise carries zero occurrences of the latch tokens, alwaysEnvelope or VectorSquare (D-rfv-06)."
    - "Affected suites and pnpm --dir app run typecheck are green; the artist's Studio UAT is recorded PENDING in the SUMMARY, never claimed passed (D-rfv-06)."
  artifacts:
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/view/aquarelleVectorPathCommit.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  key_links:
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/scriptStrokeEdition.ts
      via: "the settle path calls setDraftMode whose off-guard is `if (!on && draftPixelsDirty.value) return;` — the 61-18 wireframe refusal block in the Studio and the message constant are gone in the same plan"
    - from: app/src/components/physic-paint/engine/VectorPathOverlay.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      via: "the envelope is drawn from buildStrokeBand only when previewStrokeSize && hasRecordedPressureProfile(stroke); the 62-03 band pins are retargeted to that shipped gate with enterPathEdit mounting the surface"
    - from: app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
      to: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      via: "onToggleWireframe is removed end-to-end: rail props, parent memo deps and the prop line; handleToggleWireframe is deleted from the Studio"
    - from: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
      to: app/src/components/physic-paint/view/studioOperationLatch.ts
      via: "the Dry/rebake disable expressions keep only the shipped rail gate; the operation latch no longer ORs wireframeSettleInFlight, and the top bar's ActionStack import chain loads with no dangling export"
---

<objective>
Delete the Studio wireframe feature entirely. Wireframe is redundant once the bold contour hugs the paint: Draft + Preview size + Select/Move already give the construction view. The latch (61-13/61-18/61-25/61-26/61-17/61-17) and everything that exists only for it go; Draft, the settle, Preview size, the select overlay and every gesture stay byte-identical for their own states.

Purpose: one view latch instead of two, no hidden gate that can refuse Select/Dry/settle, no alwaysEnvelope option carried by the shipped preview path, and no dead wireframe pins in the suites.

Output: 14 sources and 15 suites scrubbed; the repo-wide token inventory reduced from 30 files at HEAD to exactly app/src/components/canvas/PaintOverlay.tsx (D-35, untouched); affected suites + app typecheck green; artist Studio UAT PENDING in the SUMMARY.

Source audit (all items COVERED):
- GOAL (quick description, four-part remove list: rail entry + latch wiring; the scriptStrokeEdition latch module incl. the setDraftMode refusal clause; the Studio wiring incl. settle refusal, route member, gates, Draft-switch copy, heartbeat/relight terms, dry gate; the overlay branches plus wireframe-only tests and comments) — Tasks 1-3; decision trace D-rfv-01..06.
- REQ (261210-rfv: one focused quick in milestone v2.2.0, after quick A's UAT approval) — this single plan; requirements frontmatter.
- RESEARCH (Level 0: pure internal removal following existing patterns; no new dependency, no external API, no DISCOVERY.md needed. HEAD re-verified 2026-12-10: 30 files carry the bare word; 19 carry the latch tokens; PaintOverlay.tsx:382-389/792-796 is the D-35 FX selection wireframe — excluded, never touched).
- CONTEXT (no CONTEXT.md for a quick; the description's Remove list and Guardrails are the locked decisions D-rfv-01..06 below).
- Excluded (never planned): Draft behaviour, the settle law, Preview size, the select overlay, gestures, painting gates that did not exist for wireframe, document/schema/persistence, PaintOverlay.tsx's renderFxWireframe (D-35), the un-used-by-production `alwaysEnvelope` is NOT excluded: verified wireframe-only (production pass-through is `alwaysEnvelope: wireframe`), it goes with the feature.

API checkpoint: No external API integration and no package installs: pure in-repo deletion; no network, no endpoint, no schema file, no persisted format field.

TDD shape: not applicable — deletion-only quick, no new behaviour to drive RED->GREEN. Suites are revised in the same task as the code they pin so every task ends green on its own suite set. Baseline at HEAD (2026-12-10): the 15 affected suites + 5 guard suites run 1044 tests, 1043 pass, 1 fails — physicsPaintHandToolWiring.test.ts pins a stale rail import line (`Scan` where the source has `Spline`); Task 2 rewrites that pin to the post-removal line, fixing the drift.

Decision trace:
- D-rfv-01 rail entry — Task 2 (PhysicsPaintToolRail.tsx + its suite).
- D-rfv-02 latch module — Task 1 (scriptStrokeEdition.ts + its suite); studioOperationLatch.ts seam lands in Task 1 so Task 2's top-bar import chain stays loadable (its source-pin suite runs in Task 3).
- D-rfv-03 Studio wiring — Task 3 (PhysicsPaintStudio.tsx + its suite; studioOperationLatch.test.ts source pins).
- D-rfv-04 overlays + alwaysEnvelope — Task 2 (both overlays, vectorPathHandles.ts, the 62-03 retarget).
- D-rfv-05 tests/comments — each task owns the suites whose pins it rewrites; non-wireframe pins preserved verbatim.
- D-rfv-06 guardrails/verify — Task 3's final gates + verification section; UAT PENDING.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md

# Read once each (patterns to mirror, not to re-derive):
@app/src/components/physic-paint/view/scriptStrokeEdition.ts
@app/src/components/physic-paint/view/studioOperationLatch.ts
@app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
@app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
@app/src/components/physic-paint/engine/VectorPathOverlay.tsx
@app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
@app/src/components/physic-paint/view/vectorPathHandles.ts
@app/src/components/physic-paint/PhysicsPaintStudio.tsx

# Skill discipline:
# - Preact/signals: consult efx-preact-reactivity. Removal must not change any signal
#   subscription shape or setter idempotency: the Draft signal, draftPixelsDirty,
#   strokeSizePreview and cache-eye reads keep their exact narrow-leaf reads.
# - No efx-studio-paint / efx-paint skill needed: nothing here changes what paint looks
#   like — the wireframe view latch and its chrome are display-only; the engine untouched.

# Live facts verified 2026-12-10 (re-verify with grep, do not blind-trust line numbers):
# - Latch module: scriptStrokeEdition.ts:239 wireframeMode, 248 WIREFRAME_SETTLE_REFUSED_MESSAGE,
#   266-270 setWireframeMode, 277/280-283 wireframeSettleInFlight + setter, 285 settle promise,
#   294-308 runWireframeOffTransition; setDraftMode 196-224 with the 61-18 refusal clause.
# - Route: aquarelleVectorPathCommit.ts:28 resolveVectorCommitRoute({ draft, wireframe }) = draft || wireframe.
# - Select entry refusal: aquarelleStrokeSelection.ts setAquarelleSelectMode gate `on && wireframeMode.peek()`.
# - Operation latch: studioOperationLatch.ts:32 import + :65 OR term wireframeSettleInFlight.
# - Studio: imports 331-346; paint-row 2785-2788; picker 2863-2865; Shift+A 2890-2902; relight
#   runner 3022; relight gate 3056; settleDraftScript refusal 5817-5825; handleToggleWireframe
#   5890-5903; dry 7270; toolRailPropsMemo deps 7718 / prop 7725; bake route 9218; vector edit
#   commit 11157-11177; heartbeat 12080 (ORs draftMode/draftPixelsDirty — gate STAYS, only the
#   wireframe term goes, verified not wireframe-only).
# - Rail: lucide import line 3; wireframe import 26; onToggleWireframe 91/102-103/331-332/347/360;
#   wireframeActive 130; railDisabled 134; isActive 143; wireframeReason 147-149; button block 260-274.
# - Top bar: import 30; rebake railDisabled 326; DryButton 346-361. No top-bar wireframe TOGGLE exists.
# - Dialog: import 78; wireframeOn 478-481; Draft title/disabled; onClick guard 1075-1076.
# - Overlays: VectorPathOverlay.tsx wireframe read 893-895, showStructure 971-972, envelope gate
#   1001, alwaysEnvelope pass-throughs 1012/1027, renderPath param 500, spine/rungs 580-688;
#   ScriptStrokeOverlay.tsx mount guard 233-235, interactive 239/249/961-979, band 647-673,
#   centreline 797. vectorPathHandles.ts options 370 + condition 382.
# - Tests: VectorPathOverlay.test.ts 62-03 describe 2985-3201 owns ALL of pressureStroke/mouseStroke/
#   ringOf/bandRingOf/anchorRingOf/envelopeDOf (local helpers); anchorRingOf uses the removed
#   alwaysEnvelope -> prune it + the projectVectorPath/resolveAquarelleCurveMode imports; the two
#   all-sentinel tests exist only through the wireframe view -> delete. The 61-25 describe's three
#   wireframe cases go; Preview chrome stays. PhysicsPaintStudio.test.ts is source-pin based
#   (readFileSync) and needs the Studio edits before its pins can pass -> Task 3.
# - Commands: pnpm --dir app exec vitest run <app-relative paths>; pnpm --dir app run typecheck.
#   NEVER watch mode; NEVER start the dev server (the user runs it). Existing test setup only.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Delete the wireframe latch from the state modules (seam layer)</name>
  <files>
    app/src/components/physic-paint/view/scriptStrokeEdition.ts
    app/src/components/physic-paint/view/aquarelleVectorPathCommit.ts
    app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    app/src/components/physic-paint/view/studioOperationLatch.ts
    app/src/components/physic-paint/view/strokeSettingsModel.ts
    app/src/components/physic-paint/engine/committedFrameRelight.ts
    app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
    app/src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts
    app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    app/src/components/physic-paint/engine/committedFrameRelight.test.ts
    app/src/efx-paint/compositor/vectorStrokeExportParity.test.ts
    app/src/efx-paint/compositor/efxPaintCompositeCache.test.ts
  </files>
  <action>
    (a) scriptStrokeEdition.ts (D-rfv-02) — revert setDraftMode (~196-224) to the shipped guard: the OFF branch refuses only on `!on && draftPixelsDirty.value`, and the 61-18 docblock paragraph about the wireframe refusal (~202-207) goes; keep every Draft/dirty/preview/cache-eye export and comment byte-identical. Delete the wireframeMode signal (~239), WIREFRAME_SETTLE_REFUSED_MESSAGE (~248), setWireframeMode (~266-270), wireframeSettleInFlight (~277), setWireframeSettleInFlight (~280-283), the module-private settle promise (~285) and runWireframeOffTransition (~294-308), with their docblocks. Clean the module header of any wireframe mention. Do NOT reorder the remaining exports (their pins read adjacent lines).
    (b) aquarelleVectorPathCommit.ts — resolveVectorCommitRoute's latches parameter becomes `{ draft: boolean }` only; the body is `latches.draft ? 'defer-pixels' : 'rebake'`; the docblock (~24) says Draft defers (no wireframe clause).
    (c) aquarelleStrokeSelection.ts — drop the wireframeMode import; in setAquarelleSelectMode delete `if (on && wireframeMode.peek()) return;` and the 61-17 comment above it; nothing else in the module changes.
    (d) studioOperationLatch.ts — drop wireframeSettleInFlight from the scriptStrokeEdition import (~32) and its OR term from the latch expression (~65); header comments (~5, ~17) drop the "wireframe settle" clause. This seam MUST land here, not in Task 3: PhysicsPaintCanvasActionStack.tsx (imported by PhysicsPaintTopBar.tsx, whose suite runs in Task 2) imports this module, so a dangling export would break Task 2's module graph.
    (e) strokeSettingsModel.ts — the enterPaintedCurve docblock (~802) drops the stale "bracket the wireframe and" clause; the shipped path-edit-latch sentence stays.
    (f) committedFrameRelight.ts — the comment (~22) lists only "(playing, Draft)".
    Tests in the same task: scriptStrokeEdition.test.ts — drop the runWireframeOffTransition/setWireframeMode/wireframeMode imports (~38/59/65) and the setWireframeMode reset (~117-119); DELETE the whole describe 'scriptStrokeEdition — wireframe holds Draft (61-18)' (~614-697, 5 tests including the WIREFRAME_SETTLE_REFUSED_MESSAGE literal pin); the 61-27 busy-copy comment (~704) loses "like its wireframe sibling". aquarelleVectorPathCommit.test.ts — header comment (~8); rewrite the rebake test to the two Draft-only cases: `{ draft: false }` -> 'rebake', `{ draft: true }` -> 'defer-pixels'. aquarelleStrokeSelection.test.ts — drop the wireframeMode import (~121) and the reset (~575); clean the header comment (~569-570); in '61-17 G-6 Select entry releases the vector pen' delete exactly the two wireframe tests ('refuses Select entry while the wireframe view is on', 'still turns Select off while the wireframe view is on') and keep the other three verbatim. committedFrameRelight.test.ts — comment (~136). vectorStrokeExportParity.test.ts — imports (~59-60); SESSION_ONLY_IDENTIFIERS (~115-119) drops 'wireframeMode'; rewrite the view-flags test to Draft-only: with setDraftMode(true) then off, the document and snapshot byte sequences are identical and never contain 'draftMode' — the persistence law is preserved, only the wireframe twin removed. efxPaintCompositeCache.test.ts — imports (~26-27); drop setWireframeMode(false) in beforeEach (~690); rewrite the key test to Draft-only: toggling Draft leaves the flattened key byte-identical.
    Constraints: no watch mode; never start the dev server; no behaviour change for Draft/settle/preview/persistence.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/committedFrameRelight.test.ts src/efx-paint/compositor/vectorStrokeExportParity.test.ts src/efx-paint/compositor/efxPaintCompositeCache.test.ts && for f in app/src/components/physic-paint/view/scriptStrokeEdition.ts app/src/components/physic-paint/view/aquarelleVectorPathCommit.ts app/src/components/physic-paint/view/aquarelleStrokeSelection.ts app/src/components/physic-paint/view/studioOperationLatch.ts app/src/components/physic-paint/engine/committedFrameRelight.ts app/src/components/physic-paint/view/strokeSettingsModel.ts; do n=$(grep -cE 'wireframe|Wireframe|alwaysEnvelope|VectorSquare' "$f"); echo "$n $f"; test "$n" -eq 0 || exit 1; done</automated>
  </verify>
  <done>
    scriptStrokeEdition exports no wireframe symbol and setDraftMode's off-guard is dirty-only; resolveVectorCommitRoute takes Draft alone; Select entry has no wireframe refusal; the operation latch and both comments carry no wireframe term; the 6 suites are green with the persistence pins re-expressed Draft-only. Grep gate values: every listed file 0 [HEAD: scriptStrokeEdition=23, aquarelleVectorPathCommit=3, aquarelleStrokeSelection=4, studioOperationLatch=4, committedFrameRelight=1, strokeSettingsModel=1; EXPECT=0].
  </done>
</task>

<task type="auto">
  <name>Task 2: Delete the wireframe branches from the view leaves (overlays, rail, top bar, dialog)</name>
  <files>
    app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    app/src/components/physic-paint/view/vectorPathHandles.ts
    app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx
    app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts
    app/src/components/physic-paint/view/PhysicsPaintToolRail.test.ts
    app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    app/src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts
    app/src/components/physic-paint/view/aquarelleWetPaintGate.test.ts
    app/src/components/physic-paint/view/AquarelleToolRow.test.tsx
  </files>
  <action>
    (a) ScriptStrokeOverlay.tsx (D-rfv-04) — drop the wireframeMode import (~68); the imports that existed only for the wireframe band (aquarelleSolidTuning, getRecordedAquarelleStroke ~75-76, buildStrokeBand ~78) become unused and go. Delete the wireframe read (~225-228) and the solidPressureSize read (~232). The mount guard becomes the shipped select/drag/transform guard: return null when selectMode, moveArmed, drag and transformPreview are all off (~233-235). The `interactive` const (~239) is now always true: delete it, the dead `if (!interactive && strokes.length === 0) return null;` early return (~249), and the display-only root branch (~961-979); the interactive root stays. Delete the wireframeStroke/vectorOwned/wireframeBandPx block (~647-659); the band expression reverts to the shipped `previewStrokeSize && props.port.bandFor !== undefined ? props.port.bandFor(entry, size) : undefined` (~667-673); the centreline condition becomes `bandPath === null` (~797). Comments ~631-635, ~794-796, ~961-965 lose the wireframe clause.
    (b) VectorPathOverlay.tsx — drop the wireframeMode import (~61); clean draftPreviewPointsOf's comment (~449) and renderPath's docblock (~473-494); renderPath loses its wireframe parameter (~500). markerStroke is always OUTLINE_LIGHT (~528). showEnvelope becomes `preview` (~531). Delete the spine wireframe branch (~580-639) keeping the shipped dark-under + accent-on pair, and delete the rungs block (~640-688). Delete the wireframe read (~893-895); showStructure becomes `penActive || editTargetMutationId !== null` (~971-972). The envelope gate becomes `previewStrokeSize && hasRecordedPressureProfile(stroke)` (~1001). Drop the `alwaysEnvelope: wireframe` pass-throughs (~1012, ~1027) and the alwaysEnvelope member of drawnPathOf's options (~416) with its pass-through (~435). Both renderPath call sites drop the wireframe argument (~1391-1399, ~1413-1421).
    (c) vectorPathHandles.ts — projectVectorPath's options drop alwaysEnvelope (~370); the envelope condition becomes `!isUniformWidthProfile(normalised)` (~382); the docblock clause (~358-361) goes. This removes the option's only production purpose (verified: production passed `alwaysEnvelope: wireframe`).
    (d) PhysicsPaintToolRail.tsx (D-rfv-01) — the lucide import line becomes `Droplets, Eraser, MemoryStick, Paintbrush, Pen, PenTool, Pipette, Spline` (no VectorSquare). Drop the wireframeMode/wireframeSettleInFlight import (~26). Remove onToggleWireframe end-to-end: WatercolorRail props (~91, 102-103), PhysicsPaintToolRailProps (~331-332), impl threading (~347, 360). Delete wireframeActive (~130); railDisabled is the disabled prop alone (~134); isActive loses `&& !wireframeActive` (~143); delete wireframeReason (~147-149). The water button's disabled becomes `railDisabled || (id === 'water' && !wetAvailable)` with the shipped title; Select's disabled becomes `railDisabled || !selectAvailable.value` with the shipped title; the 61-25 picker comment (~204-207) loses the wireframe clause. DELETE the whole wireframe button block (~260-274: data-testid 'aquarelle-wireframe-toggle', aria-label 'Wireframe', the Wireframe title, the VectorSquare icon).
    (e) PhysicsPaintTopBar.tsx — drop the import (~30); TopBarRebakeButton's railDisabled is the disabled prop (~326); TopBarDryButton (~346-361): title always 'Flash-dry the sheet (F). Recorded in the script.', disabled = railDisabled, no wireframe read; comments ~346-348 collapse.
    (f) PhysicsPaintStrokeSettingsDialog.tsx — drop the import (~78); delete wireframeOn (~478-481); the Draft switch title restores the shipped 'Draft — suspend the watercolor re-render until you turn it off' and loses disabled={wireframeOn}; delete the onClick wireframe guard (~1075-1076) and its comment.
    (g) PhysicsPaintCanvasActionStack.tsx — the comment (~17) drops the "wireframe gates ride along" clause.
    Tests in the same task: VectorPathOverlay.test.ts is the hard one — (1) afterEach (~287) drops the wireframe reset and the import goes; (2) 'draws no structure on an idle frame' (~335): delete the wireframe enable and the not-null follow-up, keep the null assertion, adjust the comment; (3) DELETE the whole describe 'VectorPathOverlay — the wireframe drawing law (61-13)' (~1530-1726, ~10 tests incl. the buildStrokeBand import pins); (4) in '61-25 UI-03/UI-04 — the band, marker and chrome law' delete exactly the three wireframe cases ('keeps the wireframe envelope for a uniform profile whatever the switch says', 'gives the wireframe envelope the same band law...', 'keeps the bounds box and serial badge in the wireframe-only view...') and keep every Preview/editing-chrome test; (5) '62-03 — the construction-view envelope in the ONE overlay' retargets to the shipped Preview gate: keep 'draws nothing for an anchorless painted stroke' untouched; in 'draws the recorded pressure band...' replace the wireframe mount with `setStrokeSizePreview(true); enterPathEdit(String(EDIT_ID));`, keep the bandRing equality, drop the anchorRingOf non-vacuity line (the removed alwaysEnvelope was its only source) and retitle to the Preview-size envelope; DELETE 'keeps the shipped anchor-width envelope for the all-sentinel mouse profile' and 'keeps the anchor envelope for an all-sentinel mouse profile even with recorded ticks' (an all-sentinel profile has no recorded pressure, so the shipped Preview law draws no envelope — these existed only through the wireframe view); retarget 'draws no envelope for either profile while both display gates are off' by removing the wireframe reset, retitling to "while the Preview-size gate is off", keeping the spine-count-2 and zero-envelope assertions; retarget 'rebuilds the band from the new samples after a revision bump', 'honors the live Pressure size in the recorded-pressure envelope' (261210-ptw) and 'draws the pressure band for a real-pressure profile even with recorded ticks' (261210-qvw) by replacing the wireframe mount with `setStrokeSizePreview(true); enterPathEdit(String(<that test's mutation id>))` and keeping every bandRing/envelopeDOf/tuning-refit assertion; finally delete the anchorRingOf helper and prune the now-unused projectVectorPath (~77) and resolveAquarelleCurveMode (~28) imports, keeping paintedStroke/pressureStroke/mouseStroke/ringOf/bandRingOf/envelopeDOf. The file must end with zero wireframe occurrences. ScriptStrokeOverlay.visibility.test.ts — comments only (~12, ~250). PhysicsPaintToolRail.test.ts — drop the import (~23); rename RailPropsWithWireframe to RailPropsWithMotionBoundaries (keep motionBoundariesAvailable, drop onToggleWireframe); rename resetWireframeSignals to resetDraftSignals (keep the Draft resets); DELETE the describes 'WatercolorRail — the wireframe latch (61-13)' (~254) and 'WatercolorRail — the wireframe gates (61-13 Task 3)' (~326-480); the lucide mock drops VectorSquare. PhysicsPaintTopBar.test.ts — drop the import (~36); rewrite 'the Dry button keeps the rail gate and its record-path wiring' (~1567-1594): disabled false -> enabled + shipped title + onClick wiring, disabled true -> still disabled; delete the wireframe on/off and settle-in-flight cases. physicsPaintHandToolWiring.test.ts — the rail import-line pin (~40) becomes `import { Droplets, Eraser, MemoryStick, Paintbrush, Pen, PenTool, Pipette, Spline } from 'lucide-preact';` (this also repairs the stale `Scan` expectation that fails at HEAD); the isActive pin (~59-62) becomes `'!selectActive && !pickerActive && !motionBoundaryActive && !penActive && active === id;'`; clean comments ~35/59. aquarelleWetPaintGate.test.ts — the rail expression pin (~118-120) becomes `disabled={railDisabled || (id === 'water' && !wetAvailable)}`; drop the 61-13 comment. AquarelleToolRow.test.tsx — comment (~277).
    Constraints: the select overlay, pen surface and every gesture stay byte-identical for their own states; never touch app/src/components/canvas/PaintOverlay.tsx (D-35); no watch mode; never start the dev server.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts src/components/physic-paint/view/aquarelleWetPaintGate.test.ts src/components/physic-paint/view/AquarelleToolRow.test.tsx && for f in app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx app/src/components/physic-paint/engine/VectorPathOverlay.tsx app/src/components/physic-paint/view/vectorPathHandles.ts app/src/components/physic-paint/view/PhysicsPaintToolRail.tsx app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx app/src/components/physic-paint/engine/VectorPathOverlay.test.ts; do n=$(grep -cE 'wireframe|Wireframe|alwaysEnvelope|VectorSquare' "$f"); echo "$n $f"; test "$n" -eq 0 || exit 1; done</automated>
  </verify>
  <done>
    The rail renders no Wireframe control and imports no VectorSquare; the top bar and settings dialog carry no wireframe gate or copy; both overlays mount and draw exactly the shipped states; vectorPathHandles has no alwaysEnvelope; the 10 suites are green — including the previously failing physicsPaintHandToolWiring pin, now grounded on the real post-removal import line; the 62-03 recorded-pressure pins survive under the Preview-size gate; grep gate 0 on every listed file [HEAD: ScriptStrokeOverlay=23, VectorPathOverlay=22, vectorPathHandles=4, ToolRail=33, TopBar=9, Dialog=9, ActionStack=1, VectorPathOverlay.test=49; EXPECT=0].
  </done>
</task>

<task type="auto">
  <name>Task 3: Delete the wireframe wiring from the Studio, close the operation-latch pins, run the repo-wide gates</name>
  <files>
    app/src/components/physic-paint/PhysicsPaintStudio.tsx
    app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    app/src/components/physic-paint/view/studioOperationLatch.test.ts
  </files>
  <action>
    (a) PhysicsPaintStudio.tsx (D-rfv-03) — imports (~331-346): drop runWireframeOffTransition, setWireframeMode, wireframeMode, wireframeSettleInFlight, WIREFRAME_SETTLE_REFUSED_MESSAGE. Paint-row tool handler (~2785-2788) and picker toggle (~2863-2865): delete the wireframe refusal, keeping the shipped guards. Shift+A selection handler (~2890-2902): delete the wireframe re-check, keep the authoritative Select re-check (61-26 WR-01) and update its comment. Relight runner (~3022): delete the wireframe early-return. Relight gate (~3056): `const blocked = isPlaying || draftMode.value;` and the comment (~3037-3053) loses the wireframe clause. settleDraftScript (~5817-5825): delete the wireframe refusal block and its comment; the Draft settle flow is untouched. DELETE handleToggleWireframe (~5890-5903). Dry handler (~7270): `if (staticControlsLocked) return;`. toolRailPropsMemo (~7718): deps drop handleToggleWireframe and the onToggleWireframe prop line (~7725) goes. bakeAquarelleVectorCommit (~9218): `resolveVectorCommitRoute({ draft: draftMode.peek() })`. commitAquarelleVectorPathEdit (~11157-11177): drop the wireframe read and the `|| wireframe`; `if (draft)`. Heartbeat effect (~12080): `const active = draftMode.value || draftPixelsDirty.value;` — the gate STAYS (verified it ORs Draft/dirty; the wireframe term was the only wireframe part). Comments ~2539-2542 (operation-latch list), ~9212-9220, ~9438, ~11172 lose the wireframe clause.
    (b) PhysicsPaintStudio.test.ts — drop the five wireframe imports (~8-13) and the Draft-switch read comment (~72). Rewrite the isActive/Select-disable source pins (~3211-3224) to `!selectActive && !pickerActive && !motionBoundaryActive && !penActive` and `disabled={railDisabled || !selectAvailable.value}`. Heartbeat pin (~6313) becomes `'const active = draftMode.value || draftPixelsDirty.value;'`. Commit-gate pins (~6875, ~8545) become `if (draft) {`. Rewrite the 261116-qhm test 'writes no wireframe or Draft latch from the entry' (~7069-7085) Draft-only. Route pins (~7113, ~7193, ~7201) become `resolveVectorCommitRoute({ draft: draftMode.peek() })` with comments cleaned. DELETE describe '61-18 the wireframe settle refusal in the Studio' (~7225, 2 tests) — delete only that describe, the 61-27 IN-02/IN-03 describes that follow are preserved verbatim. DELETE describe '61-13 wireframe latch — session-only, Draft-generalising' (~7612, 11 tests) and describe '61-13 wireframe gates — reasons, Draft ownership, idempotency' (~7854, 5 tests). In '61-26 WR-01 — Shift+A under the wireframe leaves no orphan selection' (~8199): delete the test 'refuses up front on the wireframe view...' and KEEP 're-checks the authoritative Select entry before any selection write'; retitle the describe and clean its comment. Comments ~8355, ~8482, ~8812, ~8817 cleaned. The relight test 'the run refuses while playing, while Draft is on and while wireframe is up' (~8849): drop the wireframe assertion, retitle to playing+Draft; assertion ~8853 and the gate pin (~8930) become 'isPlaying || draftMode.value'. After the edits the file must carry zero wireframe occurrences.
    (c) studioOperationLatch.test.ts — drop the wireframeMode import (~16) and the wireframe resets (~52/59/75); rewrite the source pin (~113) to assert the latch expression with no wireframe term; the Dry source pin (~196) becomes `'if (staticControlsLocked) return;'` (this pins the Studio edit of step (a) — it can only pass after it); comment ~24 cleaned.
    Constraints: no document/schema change; no watch mode; never start the dev server; UAT stays PENDING.
  </action>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/studioOperationLatch.test.ts && pnpm --dir app run typecheck && test -z "$(grep -rnE 'wireframe|Wireframe|alwaysEnvelope|VectorSquare' app/src --include='*.ts' --include='*.tsx' | grep -v '^app/src/components/canvas/PaintOverlay.tsx:')" && test "$(grep -rl 'wireframe\|Wireframe' app/src --include='*.ts' --include='*.tsx' | wc -l | tr -d ' ')" = "1" && grep -q 'PaintOverlay' <(grep -rl 'wireframe\|Wireframe' app/src --include='*.ts' --include='*.tsx')</automated>
  </verify>
  <done>
    The Studio has no wireframe handler, gate, route member, refusal, heartbeat/relight term or rail prop; its two suites are green with every surviving pin (Draft settle, 61-26 re-check, relight Draft gate, route Draft-only, Dry source line) grounded on the real source; typecheck is green; the repo-wide token grep is empty outside app/src/components/canvas/PaintOverlay.tsx and the inventory is exactly that one file [HEAD=30 files EXPECT=1]; git status shows exactly the 29 files in files_modified.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| deleted module exports -> remaining importers | The latch symbols are imported across 18 files; a dangling named import throws at module load in vitest and in the app bundle. |
| view latch -> painting/Dry/Select controls | A leftover gate could silently disable controls (or a removed gate could leave one enabled) — user-visible authority over the canvas. |
| wireframe token -> D-35 FX selection wireframe | app/src/components/canvas/PaintOverlay.tsx renders a different wireframe (the editor's FX-stroke selection outline); a sloppy repo-wide sweep would delete it. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261210-rfv-01 | Tampering (stale references) | scriptStrokeEdition.ts exports and their 18 importers | high | mitigate | Task order follows the module graph (seams -> leaves -> Studio); studioOperationLatch.ts lands with its importer chain one task earlier than its source-pin suite; typecheck (noUnusedLocals covers tests) plus the repo-wide token grep close the gate in Task 3. |
| T-261210-rfv-02 | Elevation of privilege (control state) | rail Select/water buttons, Dry/rebake buttons, Draft switch | medium | mitigate | Every gate rewrite is pinned by its suite against the shipped expression (rail tests, top-bar Dry test, dialog Draft title/disabled, settle/relight/route pins) and verified live by the artist UAT row "nothing disables painting except the tools that already did". |
| T-261210-rfv-03 | Tampering (collateral deletion) | app/src/components/canvas/PaintOverlay.tsx renderFxWireframe (D-35) | medium | mitigate | The file is absent from files_modified; the final inventory gate asserts exactly one file retains the word and that it is PaintOverlay.tsx — any other survivor or an emptied PaintOverlay fails the gate. |
| T-261210-rfv-SC | Tampering (supply chain) | package installs | low | accept | No package-manager installs and no new dependency: pure in-repo deletion; no legitimacy gate needed. |
</threat_model>

<verification>
All commands run from the repo root; vitest paths are app-relative under the app/ package. Never watch mode; never start the dev server.

- Seam suites (Task 1): `pnpm --dir app exec vitest run src/components/physic-paint/view/scriptStrokeEdition.test.ts src/components/physic-paint/view/aquarelleVectorPathCommit.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/committedFrameRelight.test.ts src/efx-paint/compositor/vectorStrokeExportParity.test.ts src/efx-paint/compositor/efxPaintCompositeCache.test.ts`
- View-leaf suites (Task 2): `pnpm --dir app exec vitest run src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/view/PhysicsPaintToolRail.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts src/components/physic-paint/view/physicsPaintHandToolWiring.test.ts src/components/physic-paint/view/aquarelleWetPaintGate.test.ts src/components/physic-paint/view/AquarelleToolRow.test.tsx`
- Studio suites (Task 3): `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/view/studioOperationLatch.test.ts`
- Import-chain guards: `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts`
- App typecheck: `pnpm --dir app run typecheck`
- Repo-wide token gate: `grep -rnE 'wireframe|Wireframe|alwaysEnvelope|VectorSquare' app/src --include='*.ts' --include='*.tsx'` shows only app/src/components/canvas/PaintOverlay.tsx lines (D-35); inventory `grep -rl 'wireframe\|Wireframe' app/src --include='*.ts' --include='*.tsx'` lists exactly that one file [HEAD=30 files EXPECT=1]. Baselines at HEAD per file: scriptStrokeEdition=23, aquarelleVectorPathCommit=3, aquarelleStrokeSelection=4, studioOperationLatch=4, committedFrameRelight=1, strokeSettingsModel=1, ScriptStrokeOverlay=23, VectorPathOverlay=22, vectorPathHandles=4, PhysicsPaintToolRail=33, PhysicsPaintTopBar=9, PhysicsPaintStrokeSettingsDialog=9, PhysicsPaintCanvasActionStack=1, PhysicsPaintStudio=35; all EXPECT=0.
- Scope check: `git status --short` shows exactly the 29 files in files_modified; `git diff --name-only | grep -iE 'schema|\.mce|package\.json'` is empty (no document/schema/package change).
- Full affected set (HEAD baseline: 20 suites, 1044 tests, 1043 pass, the one failure being the stale Scan pin Task 2 fixes): the three suite groups above plus the import-chain guards.
- Artist Studio UAT (PENDING in the SUMMARY, never claimed passed): Draft ON still shows the bold contours and suspends the bake; turning Draft OFF settles exactly as before; Select and Move behave exactly as before; the rail shows no Wireframe entry anywhere; nothing disables painting except the tools that already did (Select with nothing selectable, water without wet paint, etc.); Preview size still draws the recorded-pressure band while a path is being edited.
</verification>

<success_criteria>
- The wireframe latch module is gone: no wireframeMode, setWireframeMode, wireframeSettleInFlight, setWireframeSettleInFlight, runWireframeOffTransition or WIREFRAME_SETTLE_REFUSED_MESSAGE anywhere in app/src.
- The rail has no Wireframe control and no VectorSquare import; onToggleWireframe is removed end-to-end (props, Studio handler, memo deps).
- Draft, the settle, Preview size, the select overlay and every gesture are byte-identical for their own states; the heartbeat and relight gates stay (Draft/dirty own them) with only the wireframe term dropped.
- vectorPathHandles has no alwaysEnvelope; the overlay envelope draws only under previewStrokeSize AND hasRecordedPressureProfile; the 61-25/62-03 pressure pins survive under that gate.
- 20 suites green (1044 tests) including the previously failing physicsPaintHandToolWiring pin; `pnpm --dir app run typecheck` green.
- The repo-wide inventory is exactly app/src/components/canvas/PaintOverlay.tsx (the D-35 FX selection wireframe, untouched); every latch token and alwaysEnvelope/VectorSquare is absent elsewhere.
- No document/schema/persistence change; exactly the 29 listed files modified; the SUMMARY records the artist UAT as PENDING.
</success_criteria>

<output>
Create `.planning/quick/261210-rfv-suppression-wireframe-milestone-v2-2-0-a/261210-rfv-01-SUMMARY.md` when done. Record the artist Studio UAT as PENDING with the verification rows above; never claim it passed.
</output>
