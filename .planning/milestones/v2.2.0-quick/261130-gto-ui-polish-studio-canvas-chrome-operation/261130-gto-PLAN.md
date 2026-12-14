---
phase: 261130-gto
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
  - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts
  - app/src/components/physic-paint/view/scriptSelectionDeselect.ts
  - app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts
  - app/src/components/physic-paint/view/studioOperationLatch.ts
  - app/src/components/physic-paint/view/studioOperationLatch.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
autonomous: true
requirements: [261130-gto]
estimate:
  tokens: 90000
  raw_tokens: 45000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "Re-render, Undo, Redo and Flash-dry render in ONE vertical floating stack at the canvas TOP-LEFT, in that order (Undo/Redo as one segmented pair), with the bottom-right zoom pill's glass chrome and the same hover-reveal on the canvas region."
    - "Every moved action keeps its shipped testid, aria-label, title and shortcut hint; its disabled rules (frame availability, wireframe mode, Studio lock) still hold."
    - "The apply progress pill renders at the CENTER of the canvas region with unchanged progressbar semantics, x/y counter, and stand-down while the rebake veil is up."
    - "While any studio operation is in flight (script apply, path-edit re-bake, undo/redo replay, script edit, capture settlement, wireframe settle) the four actions are disabled with a busy cursor and refuse programmatic re-entry via the menu (Cmd+Z), Shift+R and F; they re-enable only at the operation's terminal."
    - "Each moved action paints the orange fill + glow while pressed and returns to its normal chrome on release."
    - "No history/ledger/engine-law change: the 62-04 pending path-edit undo branch, playback, the capture flush and the rebake veil semantics are untouched."
  artifacts:
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
    - app/src/components/physic-paint/view/studioOperationLatch.ts
    - app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts
    - app/src/components/physic-paint/view/studioOperationLatch.test.ts
    - "`.physics-paint-canvas-action-stack` rules and the centered `.physics-paint-apply-progress` rule in app/src/components/physic-paint/physicsPaintStudio.css"
  key_links:
    - from: app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
      to: app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx
      via: "picker-gated render immediately after the zoom pill inside the canvas region"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: app/src/components/physic-paint/view/studioOperationLatch.ts
      via: "useComputed(() => isStudioOperationInFlight({ applying, capturesInFlight }))"
    - from: app/src/components/physic-paint/PhysicsPaintStudio.tsx
      to: "undo / redo / handleRebakeScript / dryAquarelleSheet"
      via: "operationInFlight.peek() guards at each of the four action entry points"
    - from: aquarelleCapturesInFlightRef
      to: captureInFlightRevision
      via: "notifyCaptureInFlightChanged() at the capture Set add and delete sites"
---

<objective>
Polish the Studio canvas chrome and gate the four canvas actions behind one operation latch.

1. Move Re-render (Shift+R), Undo, Redo and Flash-dry (F) out of `physics-paint-topbar-actions` (inside `PhysicsPaintTopBar`) into ONE vertical floating stack at the canvas top-left: the zoom pill's glass chrome (`PhysicsPaintCanvasZoomBar`), vertical orientation, hover-reveal on the canvas region, same order, disabled states, titles and shortcuts. Undo/Redo stay one segmented pair.
2. Move the apply progress pill (`PhysicsPaintApplyProgressPill`) from the canvas bottom edge to the CENTER of the canvas. Progressbar semantics, the x/y counter and the rebake veil are unchanged.
3. One operation-in-progress latch: while a script apply, path-edit re-bake, undo/redo replay, or capture/cache settle is in flight, the four actions are disabled (busy cursor, no re-entry) and refuse programmatic re-entry (menu Cmd+Z, Shift+R, F). Re-enable only on the operation's terminal. Derived from the existing gates only — no timers, no duplicated booleans.
4. While pressed, each moved action shows the orange fill + glow (the zoom pill's pressed orange), back to normal on release.

Guardrails: no history/ledger/engine-law change; playback unchanged; every testid/ARIA contract preserved.

Purpose: the canvas owns its chrome — actions where the work happens, a centered progress readout, and one coherent busy state instead of four drifting gates.
Output: a canvas action stack component + latch module, the CSS move/center, and updated pins across six test files.
</objective>

<execution_context>
@.claude/gsd-core/workflows/execute-plan.md
@.claude/gsd-core/templates/summary.md
</execution_context>

<context>
# HARD SCOPE

Only these files may change (repo-root-relative):
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx` (new)
- `app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts` (new)
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx`
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts`
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx`
- `app/src/components/physic-paint/physicsPaintStudio.css`
- `app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts`
- `app/src/components/physic-paint/view/scriptSelectionDeselect.ts`
- `app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts`
- `app/src/components/physic-paint/view/studioOperationLatch.ts` (new)
- `app/src/components/physic-paint/view/studioOperationLatch.test.ts` (new)
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx`
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`

Do NOT touch: `PhysicsPaintCanvasZoomBar.tsx`, `PhysicsPaintApplyProgressPill`'s component body (only its CSS anchor changes), `PathEditRebakeVeil` (component or rules), `physicsPaintStudioKeyboard.ts` (the Studio handlers are the single choke point), `scriptStrokeEdition.ts`, `vectorPathSession.ts`, the engine, the ledger/history hooks, or any export/persistence path.

# Test rules

- `vitest run` only, never watch. Package manager is pnpm.
- Do not run the dev server or any Tauri app.
- Vitest collects only `.test.ts` — a `.test.tsx` target runs nothing; every verify target below is `.test.ts`.
- Typecheck command: `pnpm --dir app run typecheck`. Filtered suites: `pnpm --dir app exec vitest run <paths relative to app/>`.

# Reactivity rules (efx-preact-reactivity skill — mandatory)

- Prefer signals/computeds over hooks. The latch is ONE `useComputed` created in the Studio body (pattern already shipped at `watercolorMoveAvailable`).
- Narrow reads live in leaf components: the stack reads `busy.value` in its own render body; the Studio passes the computed by identity.
- Plain refs stay truth; revision signals are reactive edges only (the shipped `aquarelleScriptEditInFlightRevision` idiom, Studio lines ~9245-9251). No signal writes in render bodies, no effect loops.
- Idempotent setters; identity-stable callback deps (the latch computed keeps identity, so adding it to deps does not churn).

# Studio paint rule (efx-studio-paint skill)

This plan changes chrome only. Paint output, compositing laws, live↔committed parity, capture merge and seeds must not change. If any edit would alter what the paint looks like, stop and report.

# HEAD baselines (recorded 2026-11-30, branch dev)

- `setPathEditRebakeActive(` in `PhysicsPaintStudio.tsx`: HEAD=2, keep EXPECT=2 — the veil test (`PhysicsPaintPathEditRebakeVeil.test.ts:183`) pins exactly two call sites. Do not add any.
- `aquarelleCapturesInFlightRef.current.add(run)`: HEAD=1, keep it verbatim (pinned by `PhysicsPaintStudio.test.ts:2351` and `:6562`); the notify call is a separate new line after it.
- `notifyCaptureInFlightChanged()` in the Studio: HEAD=0 → EXPECT=2 (add site + finally delete site).
- `.physics-paint-topbar-actions` CSS rules: HEAD=2 (lines ~543 and ~701) → EXPECT=0 after Task 1.
- `operationInFlight`: HEAD=0 (no name collision anywhere in `app/src`).
- Exact deps-string pins that this plan invalidates and must update in the same change (`PhysicsPaintStudio.test.ts` lines 3460, 3465, 8432, 8444):
  - undo: `}, [rotoMoveHistoryUndo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, runScriptReplay, operationInFlight]);`
  - redo: `}, [rotoMoveHistoryRedo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, operationInFlight]);`
- Existing pins the plan must keep passing unchanged: `physicsPaintCanvasZoomWiring.test.ts`, `PhysicsPaintPathEditRebakeVeil.test.ts`, `aquarelleDryWiring.test.ts`, `AquarelleToolRow.test.tsx`, `physicsPaintStudioKeyboard.test.ts`.
- Negative source pins must run on comment-stripped source (`stripComments` pattern already in `PhysicsPaintTopBar.test.ts`) so header prose can never self-invalidate.

# Why the bar keeps the five action props

`PhysicsPaintTopBarProps` still declares `historyAvailability`, `onUndo`, `onRedo`, `rebakeAvailable`, `onRebakeScript`: the Studio's `topBar` memo (`topBarPropsMemo.resolve`) ships them in the bundle and the view's stack consumes them via `ComponentProps<typeof MemoizedPhysicsPaintTopBar>`. The bar itself stops destructuring/rendering them — the same "kept on the contract, never read" precedent as `brushSize`/`opacity`.
</context>

<tasks>

<task type="tracer">
  <name>Task 1: Move the action quartet into a canvas-top-left glass stack</name>
  <files>app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx, app/src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts, app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx, app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts, app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx, app/src/components/physic-paint/physicsPaintStudio.css</files>
  <behavior>
    - Failing pins first (RED): the new stack test asserts the container class `physics-paint-canvas-action-stack`, the preserved `data-testid="physics-topbar-actions"`, `role="group"` + `aria-label="Canvas actions"`, and children in the shipped order [TopBarRebakeButton, history group (undo, redo), TopBarDryButton].
    - The stack derives its disabled state from `disabled` and the optional `busy` signal (`busy.value === true` read narrowly), and stamps `data-busy="true"` while busy.
    - The bar no longer renders the cluster; the stack test's stripped-source pin proves `data-testid="physics-topbar-actions"` is absent from `PhysicsPaintTopBar.tsx`, and no `.physics-paint-topbar-actions` rule remains in the stylesheet.
    - CSS pins: absolute top-left 16px, z-index 10, column direction, hidden-then-hover/focus reveal, glass recipe markers, 30px buttons / 16px glyphs, vertical segmented history pair, orange `:active:not(:disabled)` fill + glow, `cursor: progress` under `[data-busy='true']`.
  </behavior>
  <action>
Write the RED test first, watch it fail (missing module), then implement.

1. In `PhysicsPaintTopBar.tsx`: add and export `PhysicsPaintHistoryGroup` — the `div.physics-paint-history-group` with `data-testid="physics-history-group"` and the two `PhysicsPaintHistoryActionButton`s (undo item then redo item, driven by the existing `TOP_BAR_HISTORY_ITEMS`). Keep `TopBarRebakeButton`, `TopBarDryButton`, `PhysicsPaintHistoryActionButton` exported exactly as shipped (their leaf self-gates on `wireframeSettleInFlight` / `wireframeMode` stay). Remove the `div.physics-paint-topbar-actions` block from `PhysicsPaintTopBar` and stop destructuring `historyAvailability`/`onUndo`/`onRedo`/`rebakeAvailable`/`onRebakeScript` in it; keep those five fields on `PhysicsPaintTopBarProps` (the topBar bundle contract) with a short comment stating they now feed the canvas stack.

2. New `PhysicsPaintCanvasActionStack.tsx` exporting `PhysicsPaintCanvasActionStack`: props `disabled: boolean`, `busy?: ReadonlySignal<boolean>`, `rebakeAvailable: ReadonlySignal<boolean>`, `onRebakeScript: () => void`, `historyAvailability: ReadonlySignal<PaintHistoryAvailability>` (type from `../types/paintCore`), `onUndo: () => void`, `onRedo: () => void`. Read `const busy = props.busy?.value === true;` in the render body, compute `gated = disabled || busy`, render a `div` with class `physics-paint-canvas-action-stack`, `data-testid="physics-topbar-actions"` (testid preserved), `role="group"`, `aria-label="Canvas actions"`, and `data-busy="true"` only while busy. Children in order: `TopBarRebakeButton`, `PhysicsPaintHistoryGroup`, `TopBarDryButton` — every one receives `disabled={gated}`; the history group receives `historyAvailability`/`onUndo`/`onRedo`; the rebake button receives `rebakeAvailable`/`onRebakeScript`. No signal writes, no effects.

3. In `PhysicsPaintStudioView.tsx`: import the stack; immediately after the `{!pickerOpen ? <PhysicsPaintCanvasZoomBar /> : null}` line render `{!pickerOpen ? <PhysicsPaintCanvasActionStack disabled={topBar.disabled === true} rebakeAvailable={topBar.rebakeAvailable} onRebakeScript={topBar.onRebakeScript} historyAvailability={topBar.historyAvailability} onUndo={topBar.onUndo} onRedo={topBar.onRedo} /> : null}` — region sibling after the zoom bar, so the zoom-wiring index pins (bar after viewport close and after the apply pill) still hold.

4. In `physicsPaintStudio.css`: delete BOTH `.physics-paint-topbar-actions` blocks (the ~543-561 block and the duplicate ~701-704 block) and their comments. Keep every `.physics-paint-history-group` base rule and `.physics-paint-topbar-primary .physics-paint-topbar-size`. Add `.physics-paint-canvas-action-stack`: `position: absolute; top: 16px; left: 16px; z-index: 10; display: inline-flex; flex-direction: column; align-items: center; gap: 4px; padding: 4px; opacity: 0; pointer-events: none; transition: opacity 140ms ease;` with the zoom pill's glass recipe (border `1px solid rgba(255, 255, 255, 0.14)`, `border-radius: 14px`, the same gradient + `rgba(28, 30, 34, 0.55)` background, `backdrop-filter: blur(18px) saturate(1.7)`, the triple box-shadow). Reveal: `.physics-paint-canvas-region:hover .physics-paint-canvas-action-stack, .physics-paint-canvas-action-stack:focus-within { opacity: 1; pointer-events: auto; }`. Size the buttons 30px square with 16px glyph images. Vertical segmented history: under the stack scope set the group to `flex-direction: column`, first button `border-top-left-radius: 8px; border-top-right-radius: 8px` and no bottom corners, last button bottom corners 8px, no top corners, `margin-left: 0; margin-top: -1px`. Press state: `.physics-paint-canvas-action-stack .physics-paint-icon-button:active:not(:disabled)` with `background: #f59e0b; color: #241a05;` the ring `inset 0 0 0 1px rgba(251, 191, 36, 0.6)` plus the glow `0 0 14px rgba(245, 158, 11, 0.55)`, and its `img { filter: brightness(0); opacity: 0.85; }` so glyphs read dark on orange like the tool rail's active state. Busy cursor: `.physics-paint-canvas-action-stack[data-busy='true']` and `.physics-paint-canvas-action-stack[data-busy='true'] .physics-paint-icon-button:disabled { cursor: progress; }` (specificity beats the base not-allowed rule).

5. Rewrite `PhysicsPaintTopBar.test.ts` pins that assumed the cluster lived in the bar:
   - The `quick-261112 top-bar action cluster` describe (lines ~1349-1483): its first test ("seats Re-render, Undo, Redo and Flash-dry at the head of the settings cluster") becomes a negative: no primary child has class `physics-paint-topbar-actions`, and the stripped bar source does not contain `data-testid="physics-topbar-actions"` nor render `TopBarRebakeButton`/`PhysicsPaintHistoryActionButton`/`TopBarDryButton` mounts (the leaf exports remain, so pin the mount usage, not the export). Keep the leaf tests (rebake availability/title, count-free history, Dry gates) unchanged. Keep the `.physics-paint-history-group` base CSS pins and the Brush-size `flex: 1 1 140px; max-width: 480px` pins. Replace the "centers the trio..." test with one that keeps the primary-cluster pins (`.physics-paint-topbar-primary` contains `flex: 1 1 auto` and `container-type: inline-size`) and asserts the retired `.physics-paint-topbar-actions` selector has no rule.
   - The Water/Pen test (lines ~550-581): replace the "primary has a physics-paint-topbar-actions child" expectation with a negative (`primaryDesc.some(class === 'physics-paint-topbar-actions')` is false) while keeping the "settings removed, primary shell stays" assertions.

6. New `PhysicsPaintCanvasActionStack.test.ts` (node env, `.test.ts`): source + vnode pins per the behavior block. Include the CSS assertions via the same `readFileSync` + `getCssRuleBlock` + `stripComments` helpers used in `PhysicsPaintTopBar.test.ts`, a vnode-children helper, and a source pin that the stack literal appears exactly once in `PhysicsPaintStudioView.tsx`, after `</PhysicsPaintCanvasZoomViewport>` and after the zoom-bar literal (so the zoom-wiring suite's ordering contract is mirrored, not weakened).
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts</automated>
  </verify>
  <done>The bar renders no action cluster; the stack renders picker-gated in the canvas region with the pinned order, testids, glass CSS, hover-reveal, vertical segmented history, orange press and busy cursor; both suites and typecheck pass; `physicsPaintCanvasZoomWiring.test.ts` still passes unchanged.</done>
</task>

<task type="auto">
  <name>Task 2: Center the apply pill and exempt the stack from the region deselect</name>
  <files>app/src/components/physic-paint/physicsPaintStudio.css, app/src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts, app/src/components/physic-paint/view/scriptSelectionDeselect.ts, app/src/components/physic-paint/view/scriptSelectionDeselect.test.ts</files>
  <action>
1. In `physicsPaintStudio.css`, change only the anchor of `.physics-paint-apply-progress`: replace `bottom: 8px; left: 50%; transform: translateX(-50%);` with `top: 50%; left: 50%; transform: translate(-50%, -50%);`. Keep every other declaration (`display`, gap, min-width, padding, border, radius, background, shadow, `pointer-events: none`, `z-index: 60`) and every `-track`/`-fill`/`-label` rule byte-identical. Update the block's comment to say "centered over the canvas region while an apply drains".

2. In `PhysicsPaintApplyProgressPill.test.ts`, rewrite the last test (currently pins `bottom: 8px`): the `.physics-paint-apply-progress` rule must contain `top: 50%`, `left: 50%`, `transform: translate(-50%, -50%)`, `z-index: 60`, and must not contain `bottom: 8px`. Leave the four semantics tests (canvas-region placement, strip removal, progressbar subscription, veil stand-down) untouched.

3. In `scriptSelectionDeselect.ts`, append `.physics-paint-canvas-action-stack` to `KEEP_SELECTION_WITHIN` with a one-line comment: the canvas action stack is view chrome, so pressing Undo/Redo/Dry/Re-render with a Move/Select set must not drop the selection (the zoom pill's shipped exemption). No other logic change.

4. In `scriptSelectionDeselect.test.ts`, add one expectation in the "keeps the selection inside the canvas sheet and selection-scoped chrome" test: a plain click on `.physics-paint-canvas-action-stack` returns false.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts src/components/physic-paint/view/scriptSelectionDeselect.test.ts</automated>
  </verify>
  <done>The pill is centered in the canvas region with its semantics and veil stand-down intact; a plain click on the stack keeps the stroke selection; both suites and typecheck pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: One operation-in-flight latch over the existing gates</name>
  <files>app/src/components/physic-paint/view/studioOperationLatch.ts, app/src/components/physic-paint/view/studioOperationLatch.test.ts, app/src/components/physic-paint/PhysicsPaintStudio.tsx, app/src/components/physic-paint/PhysicsPaintStudio.test.ts</files>
  <behavior>
    - `isStudioOperationInFlight({ applying: true, capturesInFlight: false })` is true; all-quiet inputs are false.
    - Each existing gate alone makes it true and its terminal makes it false again: `pathEditRebakeActive`, `wireframeSettleInFlight`, `isAquarelleScriptEditInFlight()`.
    - A computed wrapping the latch observes a plain-ref capture change only after `notifyCaptureInFlightChanged()` bumps `captureInFlightRevision` (the reactive-edge contract; the ref stays truth).
    - Studio source pins: one `useComputed` latch wired from `isStudioOperationInFlight`; exactly two `notifyCaptureInFlightChanged()` calls (capture add + finally delete); `operationInFlight.peek()` guards in `undo`, `redo`, `handleRebakeScript` and `dryAquarelleSheet`; `operationInFlight={operationInFlight}` on the view; the 62-04 pending path-edit branch byte-intact; `setPathEditRebakeActive(` still exactly 2 occurrences in the Studio.
  </behavior>
  <action>
RED first: write `studioOperationLatch.test.ts` (node env) with the unit rows above plus the Studio source pins, run it failing, then implement.

1. New `studioOperationLatch.ts` (view dir): export `captureInFlightRevision = signal(0)`; `notifyCaptureInFlightChanged()` bumping it; and `isStudioOperationInFlight(input: { applying: boolean; capturesInFlight: boolean })` that (a) reads `void aquarelleScriptEditInFlightRevision.value;` and `void captureInFlightRevision.value;` as reactive edges, then (b) returns the OR of `input.applying`, `input.capturesInFlight`, `pathEditRebakeActive.value`, `wireframeSettleInFlight.value`, `isAquarelleScriptEditInFlight()`. Import from `./aquarelleStrokeSelection`, `./scriptStrokeEdition`, `./vectorPathSession`. No timers, no new booleans of state.

2. In `PhysicsPaintStudio.tsx`, right after `isPhysicalMutationLocked` (~line 2518-2521 — `rotoScript` and `aquarelleCapturesInFlightRef` are both declared above), add `const operationInFlight = useComputed(() => isStudioOperationInFlight({ applying: rotoScript.applying.value, capturesInFlight: aquarelleCapturesInFlightRef.current.size > 0 }));` (one narrow computed, identity-stable). Import the latch helpers.

3. At the capture Set sites (~10582-10583): keep the pinned `aquarelleCapturesInFlightRef.current.add(run)` line verbatim, add `notifyCaptureInFlightChanged();` on the next line, and inside the existing `.finally` delete callback add the second `notifyCaptureInFlightChanged();` after the delete. Exactly two call sites.

4. Guards — each as its own line so the shipped exact-string pins survive:
   - `undo` (~6743): after `if (isPlaying) return false;` add `if (operationInFlight.peek()) return false;`. Leave the 62-04 pending-path-edit branch below untouched (it stays the shipped code; the latch is what disables Undo during the rebake window, per requirement 3). Add `operationInFlight` to the deps array.
   - `redo` (~6770): same guard line after `if (isPlaying) return false;`; add `operationInFlight` to the deps.
   - `handleRebakeScript` (~6439): after `if (staticControlsLocked) return;` add `if (operationInFlight.peek()) return;`; keep every existing guard; add `operationInFlight` to the deps.
   - Keyboard actions `dryAquarelleSheet` (~7241): keep the pinned `if (staticControlsLocked || wireframeMode.peek()) return;` line, add `if (operationInFlight.peek()) return;` after it. No change to `physicsPaintStudioKeyboard.ts` — the Studio handlers are the single choke point for buttons, menu Cmd+Z/Cmd+Shift+Z, Shift+R and F.
   - `rebakeAquarelleScript` needs no extra guard (it calls `handleRebakeScript`, now guarded).

5. Pass the latch to the view: `PhysicsPaintStudioView` gets an optional prop `operationInFlight?: ReadonlySignal<boolean>`; render `<PhysicsPaintStudioView {...viewModel} operationInFlight={operationInFlight} />` (~12819); in the view's stack render add `busy={operationInFlight}` to the Task-1 stack element.

6. Update the four exact deps-string pins in `PhysicsPaintStudio.test.ts` (3460, 3465, 8432, 8444) to the new arrays listed in the context baselines, and adjust the two comments that say "exactly that one dependency" / "leaves redo exactly as shipped" to name the operation latch guard. Do not change any other assertion in those suites; the 62-04 structural tests must still pass unmodified.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/studioOperationLatch.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts</automated>
  </verify>
  <done>The latch reports true for each existing gate and false at rest; the four actions disable with busy cursor and refuse menu/keyboard re-entry while in flight and re-enable at the terminal; the capture ref changes wake the computed through the revision edge; the Studio source pins and the full `PhysicsPaintStudio.test.ts` suite pass with typecheck.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| user input → canvas chrome | pointer/keyboard events reach the moved action buttons; no data crosses a realm boundary here |
| Studio render → engine | unchanged: this plan edits chrome and action gating only, never the paint/apply law |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-gto-01 | Tampering | moved Undo/Redo/Re-render/Dry handlers | low | accept | Chrome relocation only; the four handlers keep their shipped guards and the same single choke points. No new input surface, no new privileged path. |
| T-261130-gto-02 | Denial of service (availability) | operation latch | low | mitigate | The latch derives from existing gates only (no timers); the latch test pins every gate's true→false terminal so a stuck busy state fails a test instead of silently disabling the actions. |
| T-261130-gto-SC | Tampering | package installs | low | accept | No npm/pip/cargo install task exists in this plan; the package-legitimacy gate is not applicable. |
</threat_model>

<verification>
## Plan-level checks (executor runs these)

1. `git diff --name-only` — every changed path is one of the 13 declared files (plus the plan/summary themselves).
2. `pnpm --dir app run typecheck` — clean.
3. Targeted suites, all green:
   - `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintCanvasActionStack.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/PhysicsPaintApplyProgressPill.test.ts src/components/physic-paint/view/scriptSelectionDeselect.test.ts src/components/physic-paint/view/studioOperationLatch.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts`
4. Full suite in the background: `pnpm --dir app exec vitest run` (run, never watch). If an unrelated pre-existing failure surfaces, record its exact name in the SUMMARY and do not fix it here.
5. Grep baselines on the final tree (comment-stripped checks live in the new tests):
   - `setPathEditRebakeActive(` in `PhysicsPaintStudio.tsx` = 2 [HEAD=2 EXPECT=2]
   - `aquarelleCapturesInFlightRef.current.add(run)` = 1 [HEAD=1 EXPECT=1]
   - `notifyCaptureInFlightChanged()` in `PhysicsPaintStudio.tsx` = 2 [HEAD=0 EXPECT=2]
   - `.physics-paint-topbar-actions` in `physicsPaintStudio.css` = 0 [HEAD=2 EXPECT=0]
6. No dev server started; no watch mode.

## Live UAT rows the ARTIST runs (PENDING — automated checks are necessary, not sufficient)

1. Hover the canvas: the vertical glass stack appears at the TOP-LEFT with Re-render, Undo, Redo (one segmented pair) and Flash-dry, in that order; moving off the canvas hides it.
2. Tooltips and shortcuts are unchanged: Re-render (Shift+R), Undo/Redo, Flash-dry (F); Undo/Redo share one seam vertically.
3. Press and hold each action: orange fill + glow, same orange as the zoom pill's pressed state; release returns to normal.
4. Start a script apply: the progress pill appears at the CENTER of the canvas with its x/y counter; a path-edit re-bake still shows the veil and the pill stands down.
5. During an apply / re-render / undo replay / capture settle the four actions are visibly disabled with a busy cursor; Cmd+Z, Shift+R and F do nothing; at the terminal they re-enable.
6. Clicking an action with a Move/Select stroke set keeps the selection (undo does not deselect first).
</verification>

<success_criteria>
- The quartet lives in ONE canvas-top-left vertical glass stack with the zoom pill's chrome, hover-reveal, preserved order/testids/ARIA/titles/shortcuts and a vertical segmented Undo/Redo pair.
- The apply pill is centered; progressbar semantics, counter and veil stand-down unchanged.
- One latch, derived only from the existing gates, disables the four actions (busy cursor) and refuses programmatic re-entry while any listed operation is in flight; it re-enables at the terminal.
- Orange press fill + glow on every moved action; normal chrome on release.
- All targeted suites and the full suite pass; typecheck clean; diff confined to the declared files; the 62-04 branch and the paint/engine law untouched.
- The six live UAT rows are handed to the artist as PENDING.
</success_criteria>

<output>
Create `.planning/quick/261130-gto-ui-polish-studio-canvas-chrome-operation/261130-gto-SUMMARY.md` when done
</output>
