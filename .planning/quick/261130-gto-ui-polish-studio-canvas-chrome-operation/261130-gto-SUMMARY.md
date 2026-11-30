---
phase: 261130-gto
plan: 01
status: complete
subsystem: ui
tags: [preact, signals, canvas-chrome, glass-stack, operation-latch, source-scan-pins]

requires:
  - quick: 261104-uyv
    provides: "the floating zoom pill at the canvas bottom-right — the glass chrome recipe, the hover-reveal idiom and the keep-selection exemption"
  - quick: 261029-lsr
    provides: "the manual Re-render escape hatch (rail button + Shift+R) through handleRebakeScript"
provides:
  - "Canvas action stack: Re-render, Undo|Redo (ONE segmented pair) and Flash-dry in ONE vertical glass stack at the canvas TOP-LEFT — the zoom pill's chrome, hidden-until-hover/focus, preserved testid/ARIA/titles/shortcuts, 30px buttons, orange press fill+glow, busy cursor"
  - "The apply progress pill centered over the canvas region; progressbar semantics, x/y counter and veil stand-down unchanged"
  - "One operation-in-flight latch (studioOperationLatch) derived ONLY from the shipped gates — script apply, capture settle, path-edit rebake, wireframe settle, script edit; the four actions disable and refuse menu/keyboard re-entry (Cmd+Z, Shift+R, F) until the terminal"
  - "The keep-selection law extends to the stack — pressing any action never drops the Move/Select stroke set"
affects: [studio-canvas-chrome, live-uat]

actuals:
  tokens: 17261
  tasks: 3
  commits: 3
plan_head_before: 7913e0980d99829384dec34586c9c2e44aeef0da
plan_head_after: 2be691341b36b6808bbabd7773be127eccf0bca1

tech-stack:
  added: []
  patterns:
    - "Leaf exports stay in PhysicsPaintTopBar.tsx while the canvas stack mounts them: negative source pins scope to the bar SHELL slice (from `export function PhysicsPaintTopBar(`) so the exported PhysicsPaintHistoryGroup can still mount the two history buttons"
    - "Operation latch = ONE useComputed over shipped gates; the capture Set stays a plain ref and a revision signal (captureInFlightRevision) is the reactive edge — the shipped aquarelleScriptEditInFlightRevision idiom, no timers, no new booleans of state"
    - "Guards written as one `operationInFlight.peek()` line per entry point so every exact-string deps pin survives; the pinned staticControlsLocked/wireframeMode lines stay verbatim above them"
    - "Top-bar props kept on the contract but never read by the bar shell (the brushSize/opacity precedent) — the Studio's topBar memo bundle still ships the five action fields to the view's stack"
    - "Glass chrome copied from the zoom pill verbatim: rgba border 0.14, 14px radius, the same gradient + rgba(28,30,34,0.55), blur(18px) saturate(1.7), the triple box-shadow"

key-files:
  created:
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    - app/src/components/physic-paint/view/studioOperationLatch.ts
    - app/src/components/physic-paint/view/studioOperationLatch.test.ts
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts
    - app/src/components/physic-paint/view/scriptSelectionDeselect.ts
    - app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts

key-decisions:
  - "PhysicsPaintHistoryGroup is exported from PhysicsPaintTopBar.tsx (plan directive) and mounts the two shipped history buttons; the bar shell no longer renders any action mount, so the negative pins slice the source from the bar-shell function onward — comment-stripped — instead of scanning the whole module."
  - "The five action fields stay on PhysicsPaintTopBarProps (the topBar bundle contract) with a doc comment; the bar shell stops destructuring them (the brushSize/opacity 'kept, never read' precedent)."
  - "The undo guard sits AFTER `if (isPlaying) return false;` and BEFORE the 62-04 pending path-edit branch: requirement 3 deliberately disables Undo during the rebake window through the latch, while the 62-04 branch stays byte-intact below (still covering the token-cancel/deferred-settle windows where pathEditRebakeActive is already false)."
  - "Capture notify = exactly two call sites: the Set add line (kept verbatim after the pinned add(run) line) and the existing .finally delete callback (notify after the delete). The revision bump is intentionally unconditional — it is a revision edge, not settable state."
  - "The apply pill keeps every shipped declaration except the anchor: top/left 50% + translate(-50%, -50%); z-index 60, pointer-events none, progressbar semantics, x/y counter and veil stand-down are untouched."

requirements-completed: [261130-gto]

coverage:
  - id: D1
    description: "Re-render, Undo|Redo and Flash-dry live in ONE vertical glass stack at the canvas top-left, zoom-pill chrome, hover/focus reveal, preserved order/testid/ARIA/titles/shortcuts; the bar renders no action cluster"
    requirement: "261130-gto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts (9 tests) + PhysicsPaintTopBar.test.ts (55 tests)"
        status: pass
    human_judgment: true
    rationale: "Pins prove the vnodes, order, wiring and CSS declarations; only the artist can judge the rendered glass chrome, the hover reveal feel and the segmented seam in the live app."
  - id: D2
    description: "The apply progress pill renders at the CENTER of the canvas region; semantics, counter and rebake-veil stand-down unchanged"
    requirement: "261130-gto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts (5 tests)"
        status: pass
    human_judgment: true
    rationale: "The rule position is pinned; only a live apply shows the centered pill over the real canvas and the veil standing it down."
  - id: D3
    description: "ONE operation latch disables the four actions with a busy cursor and refuses Cmd+Z / Shift+R / F while any listed operation is in flight; re-enables at the terminal"
    requirement: "261130-gto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/studioOperationLatch.test.ts (9 tests) + PhysicsPaintStudio.test.ts (459 tests)"
        status: pass
    human_judgment: true
    rationale: "The gate truth table and the source guards are pinned; the live busy cursor, the disabled quartet during a real apply/re-render/undo replay/capture settle and the keyboard refusals need the artist's run."
  - id: D4
    description: "Each moved action shows the orange fill + glow while pressed, back to normal on release"
    requirement: "261130-gto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts — 'pins the 30px buttons, the vertical segmented pair and the orange press'"
        status: pass
    human_judgment: true
    rationale: "CSS declarations are pinned; the pressed feel and the exact orange match with the zoom pill are visual."
  - id: D5
    description: "Clicking an action with a Move/Select stroke set keeps the selection"
    requirement: "261130-gto"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts (4 tests)"
        status: pass
    human_judgment: true
    rationale: "The exemption predicate is pinned; the live undo-with-selection flow is the artist's row."
---

# Quick 261130-gto: Studio canvas chrome polish and the one operation latch

**The Studio's Re-render / Undo|Redo / Flash-dry quartet now floats as ONE vertical glass stack at the canvas top-left (the zoom pill's chrome and hover reveal, every testid/ARIA/title/shortcut preserved); the apply pill centers over the canvas; and one computed latch derived only from the shipped gates disables the four actions with a busy cursor — refusing Cmd+Z, Shift+R and F — until the operation's terminal.**

Chrome and gating only: no history/ledger/engine change, playback untouched, the 62-04 pending path-edit undo branch byte-intact, `setPathEditRebakeActive(` still exactly 2 call sites.

## What shipped

### Task 1 — `1a121520e` (tracer)

- `PhysicsPaintTopBar.tsx`: new exported `PhysicsPaintHistoryGroup` (the segmented `div.physics-paint-history-group`, `data-testid="physics-history-group"`, undo then redo from the shipped `TOP_BAR_HISTORY_ITEMS`); the `div.physics-paint-topbar-actions` block is deleted from the bar shell, which stops destructuring the five action fields; the five fields stay on `PhysicsPaintTopBarProps` with a "consumed by the canvas stack" comment; `TopBarRebakeButton`, `TopBarDryButton`, `PhysicsPaintHistoryActionButton` unchanged.
- New `PhysicsPaintCanvasActionStack.tsx`: `div.physics-paint-canvas-action-stack` with the preserved `data-testid="physics-topbar-actions"`, `role="group"`, `aria-label="Canvas actions"`, `data-busy` only while busy; children in the shipped order `[TopBarRebakeButton, PhysicsPaintHistoryGroup, TopBarDryButton]`, all gated on `disabled || busy.value === true`; no effects, no signal writes.
- `PhysicsPaintStudioView.tsx`: the stack mounts once, picker-gated, immediately after the zoom-bar literal (region sibling after the clipping viewport), fed by the same topBar bundle.
- `physicsPaintStudio.css`: both `.physics-paint-topbar-actions` rule blocks (and comments) deleted; the new stack block carries the zoom pill's glass recipe, hidden-until-hover/focus reveal (`.physics-paint-canvas-region:hover …` + `:focus-within`), 30px buttons / 16px glyphs, vertical segmented pair (top/bottom corner radii, `margin-top: -1px`), the orange `:active:not(:disabled)` fill+glow with dark glyphs, and `cursor: progress` under `[data-busy='true']` (specificity beats the base not-allowed rule).

### Task 2 — `d4f19764c`

- `.physics-paint-apply-progress` anchor changed only: `top: 50%; left: 50%; transform: translate(-50%, -50%);` (was `bottom: 8px; … translateX(-50%)`); every other declaration byte-identical.
- `scriptSelectionDeselect.ts`: `KEEP_SELECTION_WITHIN` gains `.physics-paint-canvas-action-stack` with the one-line view-chrome comment; the test gains the plain-click expectation.
- `PhysicsPaintApplyProgressPill.test.ts`: the last test now pins the centered anchor (`top/left 50%`, the translate, `z-index: 60`, no `bottom: 8px`); the four semantics tests untouched.

### Task 3 — `2be691341` (tdd)

- New `studioOperationLatch.ts`: `captureInFlightRevision = signal(0)`, `notifyCaptureInFlightChanged()`, and `isStudioOperationInFlight({ applying, capturesInFlight })` reading `void aquarelleScriptEditInFlightRevision.value; void captureInFlightRevision.value;` as the reactive edges, then OR of `applying`, `capturesInFlight`, `pathEditRebakeActive.value`, `wireframeSettleInFlight.value`, `isAquarelleScriptEditInFlight()`. No timers, no effects.
- `PhysicsPaintStudio.tsx`: ONE `const operationInFlight = useComputed(() => isStudioOperationInFlight({ applying: rotoScript.applying.value, capturesInFlight: aquarelleCapturesInFlightRef.current.size > 0 }));` right after `isPhysicalMutationLocked`; `notifyCaptureInFlightChanged()` at the capture add line and inside the existing `.finally` delete callback (exactly two sites, the pinned `add(run)` line verbatim); `if (operationInFlight.peek()) return false;` guards in `undo` and `redo` after the `isPlaying` guard, `if (operationInFlight.peek()) return;` in `handleRebakeScript` after the `staticControlsLocked` guard and in `dryAquarelleSheet` after the pinned `staticControlsLocked || wireframeMode` line; the three deps arrays gain `operationInFlight`.
- `PhysicsPaintStudioView.tsx`: optional `operationInFlight?: ReadonlySignal<boolean>` prop; the stack receives `busy={operationInFlight}`; the Studio renders `<PhysicsPaintStudioView {...viewModel} operationInFlight={operationInFlight} />`.
- `PhysicsPaintStudio.test.ts`: the four exact deps-string pins updated to the new arrays; the two comments reframed ("exactly that one dependency" now also names the latch; "leaves redo exactly as shipped" became "keeps redo minimal — only the operation latch guard joins the shipped body").

## Gate results (verbatim, final tree)

1. **Diff scope** — exactly the 13 declared files plus the one deviation file (module-gate test): `14 files changed, 907 insertions(+), 128 deletions(-)`. No engine, no ledger/history hook, no persistence, no `physicsPaintStudioKeyboard.ts`, no `PhysicsPaintCanvasZoomBar.tsx`.
2. **Typecheck** — `pnpm --dir app run typecheck` exit 0 (Task 1, Task 2 and Task 3 checkpoints and again on the final tree).
3. **Six targeted suites** —

```
 Test Files  6 passed (6)
      Tests  541 passed (541)
```

4. **Neighbouring pins unchanged** — `physicsPaintCanvasZoomWiring.test.ts` (8), `PhysicsPaintPathEditRebakeVeil.test.ts` (9), `aquarelleDryWiring.test.ts` (7), `physicsPaintStudioKeyboard.test.ts` (161), `AquarelleToolRow.test.tsx.test.ts` launcher (10): all pass.
5. **Full app suite** — `pnpm --dir app exec vitest run`:

```
 Test Files  1 failed | 470 passed | 2 skipped (473)
      Tests  1 failed | 9945 passed | 1 skipped | 96 todo (10043)
```

The one failure is the DOCUMENTED pre-existing stale pin, not from this diff (its target file `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` is byte-identical to the plan head — `git diff 7913e0980..HEAD` touches it 0 times, and its fixture still calls `onStrokeEnd(tool)` while the source ships `onStrokeEnd(tool, smoothRelief)` since `1bf43b285`): `aquarelleLiftEraseContract.test.ts > records the ENGINE-resolved tool per stroke, never a stale carried value`. Reported, not fixed here.
6. **Grep baselines** — `setPathEditRebakeActive(` = 2 [HEAD=2 EXPECT=2]; `aquarelleCapturesInFlightRef.current.add(run)` = 1 [HEAD=1 EXPECT=1]; `notifyCaptureInFlightChanged()` in the Studio = 2 [HEAD=0 EXPECT=2]; `.physics-paint-topbar-actions` in the CSS = 0 [HEAD=2 EXPECT=0].
7. No dev server started; `vitest run` only, never watch.

## TDD evidence (Task 3)

RED first: `studioOperationLatch.test.ts` ran against the missing module →

```
 FAIL  src/components/physic-paint/view/studioOperationLatch.test.ts
Error: Failed to load url ./studioOperationLatch ... Does the file exist?
 Test Files  1 failed (1) / Tests  no tests
```

GREEN after the module + Studio wiring: latch suite 9/9 and `PhysicsPaintStudio.test.ts` 459/459.

## Task Commits

1. **Task 1: move the canvas action quartet into a top-left glass stack** — `1a121520e` (feat)
2. **Task 2: center the apply pill and keep the stroke selection on stack clicks** — `d4f19764c` (feat)
3. **Task 3: one operation-in-flight latch over the shipped gates** — `2be691341` (feat)

Measured: `git rev-list --count 7913e0980..HEAD` = 3; docs commit handled by the orchestrator, not here.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Retargeted the shipped `<TopBarDryButton` mount pin in `physicsPaintRightPanelModuleGate.test.ts`**
- **Found during:** Task 1 (bar de-cluster)
- **Issue:** that suite (outside the plan's HARD SCOPE) pinned `expect(topBar, 'Flash-dry mounts in the top bar').toMatch(/<TopBarDryButton\b/)` — the shipped contract that the bar renders the Dry button. The plan moves the mount into `PhysicsPaintCanvasActionStack`, so the pin became false and the suite failed.
- **Fix:** test-only retarget — the Dry mount assertion now reads `PhysicsPaintCanvasActionStack.tsx`, joined by two new stack pins (`<TopBarRebakeButton`, `<PhysicsPaintHistoryGroup`); the bar's `<PhysicsPaintHistoryActionButton`, `onUndo`/`onRedo` and contract-field pins stayed (still true through the exported group and the five kept props).
- **Files modified:** app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
- **Verification:** the full module-gate suite passes; no production code changed for this fix.
- **Committed in:** `1a121520e` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Test-pin retarget only — the moved mount is exactly the plan's intent; no scope creep, no production behavior change.

## Issues Encountered

- **Full-suite pre-existing stale pin** — see Gate 5 above; documented in STATE.md's 2026-11-29 baseline and repeated in quick 261130-frh. Untouched file, untouchable by a source-scan of a file this diff never changes.
- **New test path bug caught by its own RED** — the latch test first resolved the Studio at `../../PhysicsPaintStudio.tsx` (ENOENT); fixed to `../PhysicsPaintStudio.tsx`. No production impact.

## Known Stubs

None — no hardcoded empty values, no placeholder copy, no unwired data sources. The stack reads the same topBar bundle and the same latch the Studio ships.

## Threat Flags

None — no new network, auth, file-access or persistence surface. The four handlers keep their shipped guards at the same single choke points; the latch derives from existing gates only (threat T-261130-gto-02 mitigated: the latch test pins every gate's true→false terminal, so a stuck busy state fails a test instead of silently disabling the actions).

## Live UAT rows — PENDING the artist (NOTHING claimed passed)

1. Hover the canvas: the vertical glass stack appears at the TOP-LEFT with Re-render, Undo, Redo (one segmented pair) and Flash-dry, in that order; moving off the canvas hides it.
2. Tooltips and shortcuts are unchanged: Re-render (Shift+R), Undo/Redo, Flash-dry (F); Undo/Redo share one seam vertically.
3. Press and hold each action: orange fill + glow, same orange as the zoom pill's pressed state; release returns to normal.
4. Start a script apply: the progress pill appears at the CENTER of the canvas with its x/y counter; a path-edit re-bake still shows the veil and the pill stands down.
5. During an apply / re-render / undo replay / capture settle the four actions are visibly disabled with a busy cursor; Cmd+Z, Shift+R and F do nothing; at the terminal they re-enable.
6. Clicking an action with a Move/Select stroke set keeps the selection (undo does not deselect first).

## Files Created/Modified

- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx` (created) — the top-left glass stack
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts` (created) — 9 vnode/source/CSS pins
- `app/src/components/physic-paint/view/studioOperationLatch.ts` (created) — the ONE latch module + capture revision edge
- `app/src/components/physic-paint/view/studioOperationLatch.test.ts` (created) — 9 unit + Studio-wiring pins
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` (modified) — history group extracted; cluster removed from the shell
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` (modified) — cluster pins became negatives
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` (modified) — stack mount + `operationInFlight` prop/`busy` wiring
- `app/src/components/physic-paint/physicsPaintStudio.css` (modified) — stack rules; top-bar cluster rules deleted; pill centered
- `app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts` (modified) — centered-anchor pin
- `app/src/components/physic-paint/view/scriptSelectionDeselect.ts` (modified) — stack is view chrome
- `app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts` (modified) — stack click keeps the set
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (modified) — latch computed, capture notifies, four guards, view prop
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` (modified) — four deps pins updated
- `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` (modified) — mount pin retargeted (deviation)

---
*Quick: 261130-gto*
*Completed: 2026-11-30*

## Self-Check: PASSED

- FOUND: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
- FOUND: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
- FOUND: app/src/components/physic-paint/view/studioOperationLatch.ts
- FOUND: app/src/components/physic-paint/view/studioOperationLatch.test.ts
- FOUND: 1a121520e (Task 1 commit, ancestor of HEAD)
- FOUND: d4f19764c (Task 2 commit, ancestor of HEAD)
- FOUND: 2be691341 (Task 3 commit, ancestor of HEAD)
