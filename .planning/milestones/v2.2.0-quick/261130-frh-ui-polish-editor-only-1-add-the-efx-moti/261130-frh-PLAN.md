---
phase: 261130-frh
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/layout/Toolbar.tsx
  - app/src/components/layout/Toolbar.brandAndExport.test.ts
  - app/src/components/sidebar/PhysicPaintProperties.tsx
  - app/src/components/sidebar/PhysicPaintProperties.test.ts
autonomous: true
requirements: [261130-frh]
estimate:
  tokens: 12000
  raw_tokens: 24000
  tasks: 2
  confidence: high

must_haves:
  truths:
    - "The editor top bar shows the EFX Motion mark (the same asset and alt the Studio top bar renders, 30×30) at the far left, before the New button, in every theme."
    - "The Export toolbar button renders in the theme accent blue (resting) and the accent-hover blue on hover; its Download icon, its 'Export (Cmd+Shift+E)' title and the Cmd+Shift+E shortcut are unchanged."
    - "A single click anywhere on the Physics Paint sidebar card opens the Studio at the current editor frame when the context is valid; the existing opening guard still prevents a second open while one is in flight."
    - "An invalid-context card is inert: no open attempt, no hover tint, no pointer cursor, not keyboard-focusable — and the existing warning copy still renders."
    - "The card's second row reads Edit plus the live current frame number; stepping the timeline updates the number without a remount."
    - "Delete Roto still renders only when the current frame owns a roto frame; clicking it deletes that frame and never opens the Studio."
    - "The redundant launch button is gone from the card; when valid the card is keyboard-operable (role=button, Tab stop, Enter and Space) and Space does not also start playback."
    - "No Studio component, engine, persistence or schema file is modified."
  artifacts:
    - "app/src/components/layout/Toolbar.tsx — the 30×30 mark img before New and the accent-classed Export button"
    - "app/src/components/sidebar/PhysicPaintProperties.tsx — the one-click card contract (valid-gated role/tabIndex/hover/keyboard, Edit row, nested-control guard)"
    - "app/src/components/layout/Toolbar.brandAndExport.test.ts — new source-scan pin for the mark and the Export recolor"
    - "app/src/components/sidebar/PhysicPaintProperties.test.ts — the card-contract pins rewritten from the double-click era to the single-click era"
  key_links:
    - from: app/src/components/layout/Toolbar.tsx
      to: app/public/img/efx-logo.png
      via: "the 30×30 img src=\"/img/efx-logo.png\" alt=\"EFX Motion\" — the identical asset the Studio top bar renders"
    - from: app/src/components/layout/Toolbar.tsx
      to: app/src/index.css
      via: "the Export button class reads bg-(--color-accent) / hover:bg-(--color-accent-hover), the tokens redefined per theme"
    - from: app/src/components/sidebar/PhysicPaintProperties.tsx
      to: app/src/lib/physicPaintBridge.ts
      via: "card onClick -> handleOpenCanvas -> openPhysicPaintForLayer(layer) — the existing single launch path, unchanged"
    - from: app/src/components/sidebar/PhysicPaintProperties.tsx
      to: app/src/stores/timelineStore.ts
      via: "the Edit row and the open target read timelineStore.currentFrame.value live — never hardcoded"
---

<objective>
Polish the editor chrome, editor only: add the EFX Motion mark at the far left of the editor top bar (same asset and 30×30 size as the Studio top bar), recolor the Export toolbar button to the theme accent blue, and turn the Physics Paint sidebar card into a one-click launch surface — launch button removed, "Edit" + live frame row, orange hover tint, keyboard-operable, invalid context inert.

Purpose: three concrete affordance fixes the artist asked for — brand presence in the editor, a non-warm Export action, and a Studio entry that no longer needs a double-click or a separate button. Hard guardrails: no Studio component change, no persistence or schema change.
Output: two source files edited, two source-contract test files (one new, one rewritten); automated gates green; live UAT rows listed for the artist to run themselves.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/layout/Toolbar.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/sidebar/PhysicPaintProperties.tsx
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/sidebar/PhysicPaintProperties.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/layout/Toolbar.noModuleSwitcher.test.ts
@/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx

HARD SCOPE (constraint): editor only. PhysicsPaintTopBar.tsx is a READ-ONLY reference for the logo markup (src, alt, 30×30) — do NOT modify it, do not touch any other Studio component, any store, any engine file, or anything persistence/schema related. The writable set is exactly the four files in `files_modified`.

Test rules (project): vitest RUN only, never watch mode. Package manager is pnpm — never npm. Do NOT start the dev server (the artist runs it). A `.test.tsx` file would NOT be collected by this repo's vitest config (app/vitest.config.ts includes only `src/**/*.test.ts`) — both pins in this plan are `.test.ts` source scans, which is the established idiom for these two files.

Reactivity rules (efx-preact-reactivity skill): no new useState/signals here — the card's `errorMessage`/`opening` useState pair is existing locality state and stays; hover is pure CSS; no render-body signal writes; no effect changes.

HEAD baselines (from STATE.md, 2026-11-29): app suite 9919 passed with ONLY the documented pre-existing failure `aquarelleLiftEraseContract` (its pin calls `onStrokeEnd(tool)` while the source ships `onStrokeEnd(tool, smoothRelief)` since 1bf43b285). Both tsc clean. Treat that one failure as the allowed pre-existing, or fewer.

Known interaction the plan must preserve: CanvasArea registers window-level Space handlers that only skip INPUT/TEXTAREA/contentEditable — a focused role=button div is NOT skipped, so the card's Space activation must stop propagation or Space would also toggle playback.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Editor top bar — EFX mark before New + accent-blue Export</name>
  <files>app/src/components/layout/Toolbar.tsx, app/src/components/layout/Toolbar.brandAndExport.test.ts</files>
  <behavior>
    Source-scan pin in app/src/components/layout/Toolbar.brandAndExport.test.ts (the Toolbar.noModuleSwitcher.test.ts idiom: read Toolbar.tsx, strip block and line comments with a local stripComments helper before every assertion — the negative scan must never trip on a comment):
    - expect(body).toContain('src="/img/efx-logo.png"')
    - expect(body).toContain('alt="EFX Motion"')
    - expect(body).toContain('width={30}') and expect(body).toContain('height={30}')
    - Mark precedes New: const logoIdx = body.indexOf('/img/efx-logo.png'); const newIdx = body.indexOf('title="New (Cmd+N)"'); expect(logoIdx).toBeGreaterThanOrEqual(0); expect(newIdx).toBeGreaterThan(logoIdx)
    - expect(body).not.toContain('F97316')  // the Export button's warm literal was the file's only occurrence
    - Export button slice: const exportIdx = body.indexOf('title="Export (Cmd+Shift+E)"'); expect(exportIdx).toBeGreaterThan(0); const exportBlock = body.slice(exportIdx - 400, exportIdx); expect(exportBlock).toContain('bg-(--color-accent)'); expect(exportBlock).toContain('hover:bg-(--color-accent-hover)')
    - expect(body).toContain('Download size={16}')
  </behavior>
  <action>
    Write the test first and run it — it must FAIL (no mark in Toolbar.tsx; the Export button still carries the warm-orange background/brightness pair). Then edit app/src/components/layout/Toolbar.tsx ONLY:

    1. Brand mark — insert as the FIRST child of the toolbar root div, immediately after `<div class="flex items-center gap-1 h-11 w-full bg-(--color-bg-toolbar) px-3 shrink-0">` and before the New button block:
       `<img src="/img/efx-logo.png" alt="EFX Motion" width={30} height={30} class="h-[30px] w-[30px] shrink-0 object-contain" />`
       with a one-line comment citing PhysicsPaintTopBar.tsx as the source of the asset and the 30×30 size. No import, no new dependency, no separator/divider (not requested).
    2. Export button (currently the file's ONLY warm-orange background literal, with a brightness hover, at the bottom of the toolbar next to Settings): replace that class string with exactly:
       `flex items-center justify-center rounded-[5px] bg-(--color-accent) hover:bg-(--color-accent-hover) w-8 h-8 cursor-pointer transition-colors`
       Everything else in that button stays byte-identical: `<Download size={16} class="text-white" />`, `title="Export (Cmd+Shift+E)"`, the editorMode toggle onClick. No active-state conditional — the accent IS the resting color.
    3. Do not touch any other button, and do not touch any other file: the orange literals in ExportProgress.tsx, ExportView.tsx and AddFxMenu.tsx are out of scope and stay.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/layout/Toolbar.brandAndExport.test.ts src/components/layout/Toolbar.noModuleSwitcher.test.ts</automated>
  </verify>
  <done>The new pin and the existing no-module-switcher pin pass; Toolbar.tsx renders the 30×30 mark as the first toolbar child before New and the Export button carries the accent/hover token pair with its icon, title and handler unchanged; typecheck exits 0.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Physics Paint card — one-click open, Edit row, orange hover, launch button out</name>
  <files>app/src/components/sidebar/PhysicPaintProperties.tsx, app/src/components/sidebar/PhysicPaintProperties.test.ts</files>
  <behavior>
    Rewrite app/src/components/sidebar/PhysicPaintProperties.test.ts to the new card contract. KEEP unchanged every pin that still holds: both action titles ('Open Roto paint at the current editor frame.' / 'Delete the Roto paint frame at the current editor frame.'), the bridge single-path pins (openPhysicPaintForLayer(layer), no openPhysicPaintCanvas(, the payload helper slice), 'Select a physics paint layer and frame first.', 'disabled:opacity-50 disabled:cursor-not-allowed', the SliderStepper/opacity pins, the display-name pins, the accent borderLeft pin and the no-accent-hex pin. DELETE the launch-button label pin ("'Opening Roto paint...' / 'Roto paint'") and the whole 'splits double-click...' describe. ADD a 'single-click card contract' describe with these pins on the loaded, unstripped source:
    - expect(source).not.toContain('onDblClick')
    - const cardClickCount = (source.match(/onClick=\{handleOpenCanvas\}/g) ?? []).length; expect(cardClickCount).toBe(1)
    - expect(source).toContain('if (!validContext || opening) return;')   // the no-double-open/busy guard survives verbatim
    - expect(source).not.toContain("'Opening Roto paint...'"); expect(source).not.toContain(": 'Roto paint'")
    - expect(source).toContain('>Edit<'); expect(source).not.toContain('Current frame'); expect(source).toContain('{currentFrame}')
    - expect(source).toContain('bg-(--sidebar-input-bg)'); expect(source).toContain("style={{ borderLeft: '2px solid var(--color-accent)' }}")
    - const hoverCount = (source.match(/hover:bg-\[#FF6633\]\/15/g) ?? []).length; expect(hoverCount).toBe(1); expect(source).toContain("validContext && !opening ? 'cursor-pointer hover:bg-[#FF6633]/15' : 'cursor-default'")
    - expect(source).toContain("role={validContext ? 'button' : undefined}"); expect(source).toContain('tabIndex={validContext ? 0 : undefined}'); expect(source).toContain('onKeyDown={validContext ? handleCardKeyDown : undefined}'); expect(source).toContain('aria-busy')
    - Handle the keyboard activation: expect(source).toContain("event.key === 'Enter'"); expect(source).toContain("event.key === ' '")
    - const stopCount = (source.match(/stopPropagation/g) ?? []).length; expect(stopCount).toBe(2)  // one in the Delete Roto onClick, one in handleCardKeyDown (the CanvasArea Space guard)
    - Delete guard: const deleteIdx = source.indexOf('Delete Roto'); const deleteBlock = source.slice(source.lastIndexOf('<button', deleteIdx), source.indexOf('</button>', deleteIdx)); expect(deleteBlock).toContain('event.stopPropagation()')
    - expect(source).toContain('hasCurrentRotoFrame ?')   // Delete Roto stays conditional
  </behavior>
  <action>
    Rewrite the affected pins first and run them — RED. Then edit app/src/components/sidebar/PhysicPaintProperties.tsx ONLY:

    1. Remove the full-width accent launch button and its busy label entirely (the whole button block, nothing reused). Keep the "Delete Roto" button block, its hasCurrentRotoFrame condition and its title.
    2. Single click: bind the card div's click directly to the existing handleOpenCanvas (`onClick={handleOpenCanvas}`). Its first line — `if (!validContext || opening) return;` — stays verbatim: that is the inert-when-invalid rule AND the no-double-open/busy guard. Delete both double-click bindings and their now-dead handler functions (one on the card body, one on the layer-name label): clicking the layer name now opens too, the old carve-out is gone.
    3. Card styling: move the resting background OUT of the inline style into the class list as `bg-(--sidebar-input-bg)` — an inline background-color would defeat the hover class (inline styles win). Keep the accent borderLeft inline exactly as shipped. The class becomes a template literal whose tail is exactly: `${validContext && !opening ? 'cursor-pointer hover:bg-[#FF6633]/15' : 'cursor-default'}`. #FF6633 is the app's orange token value (--color-dot-orange); the literal is used because no `bg-(--var)/opacity` combination exists in the codebase — the arbitrary-hex + slash-opacity hover idiom is established (ShaderBrowser.tsx). The resting background must not change.
    4. Accessibility + inertness: `role={validContext ? 'button' : undefined}`, `tabIndex={validContext ? 0 : undefined}`, `aria-busy={opening ? 'true' : undefined}`; add `handleCardKeyDown` (Enter or Space -> preventDefault -> handleOpenCanvas) bound only when valid via `onKeyDown={validContext ? handleCardKeyDown : undefined}`. The handler MUST also call `event.stopPropagation()` on the handled keys before opening: CanvasArea's window-level Space handlers skip only INPUT/TEXTAREA/contentEditable, so without it Space on the focused card would also toggle playback (add the why in a one-line comment). Keep the card's existing open-action title string (the positive pin in the behavior block) on the card element.
    5. Row copy: the second row's left label becomes the literal `Edit` (same span styling as the Layer row label); its right value stays `{currentFrame}` with tabular-nums — a live timeline read, never hardcoded.
    6. Delete Roto: its onClick becomes `(event) => { event.stopPropagation(); deleteCurrentRotoFrame(); }` with a comment that the block is a SIBLING of the clickable card, so a click can never bubble into the card today — the guard keeps that true if the layout is later nested. Keep its conditional render and the disabled/cursor classes.
    7. Untouched: the invalid-context warning copy, the apply-error line and its event listener, the blend-mode/opacity controls, the display-name derivation.
    8. Keep source comments free of quoted removed copy (this test file does not strip comments; a comment naming a removed label in quotes would trip a negative pin). No Studio file, no store, no persistence/schema code.
  </action>
  <verify>
    <automated>pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/sidebar/PhysicPaintProperties.test.ts</automated>
  </verify>
  <done>The rewritten pin file passes; a single click on a valid card opens the Studio through the unchanged guarded bridge; the card is inert and unfocusable when invalid while the warning stays; the row reads Edit + the live frame; the orange hover appears only when valid and not opening; Delete Roto keeps its condition, its copy and never opens the Studio; typecheck exits 0.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none added | UI chrome only: one static image asset path, one static token class pair, one local click/keyboard handler. No new input parsing, no network, no persistence, no data flow crossing. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-frh-01 | Tampering | app/src/components/layout/Toolbar.tsx, app/src/components/sidebar/PhysicPaintProperties.tsx | low | accept | The mark is a build-time static asset under app/public/img; the Export class is a static theme token; the card click reuses the existing bridge whose validateOpenRequest re-validates the launch request fail-closed. No new attack surface. |
| T-261130-frh-SC | Tampering | pnpm/package installs | low | accept | No dependency is added or updated; package.json and the lockfile are outside the writable scope (four files only). |
</threat_model>

<verification>
Plan-level checks (run all; report verbatim):
1. `git diff --stat` names exactly the four files in `files_modified` — no PhysicsPaintTopBar.tsx, no Studio component, no store, no engine, no persistence/schema file.
2. `pnpm --dir app run typecheck` — exit 0.
3. Both filtered pin runs green (Task 1 and Task 2 commands).
4. Full app suite: `pnpm --dir app exec vitest run` — may take several minutes; run it in the background and read the summary line. The ONLY allowed failure is the documented pre-existing `aquarelleLiftEraseContract` stale pin (STATE.md 2026-11-29: pin calls `onStrokeEnd(tool)`, source ships `onStrokeEnd(tool, smoothRelief)`); fewer failures is fine; any other failing test name fails the gate — report it, do not silence it.
5. Never vitest watch mode. Do not start the dev server.

Live UAT rows (the ARTIST runs these — do not claim visual verification as automated):
1. Editor top bar shows the EFX Motion mark at the far left, before New, ~30×30, undistorted, on the dark and light themes.
2. Export button is accent blue; hover lightens to accent-hover; Download icon white; title reads Export (Cmd+Shift+E); Cmd+Shift+E still toggles the Export view.
3. One click anywhere on the Physics Paint card (Layer row, layer name, frame row) opens the Studio at the current frame.
4. Two rapid clicks do not open a second Studio / no re-open while opening.
5. Invalid context: the card shows the existing warning, has no orange hover and no pointer cursor, is not keyboard-focusable, and clicking does nothing.
6. The card row reads "Edit" + the current frame number; stepping the timeline updates the number live.
7. Delete Roto appears only when the current frame has a roto frame; clicking it deletes that frame and never opens the Studio.
8. Keyboard: with a valid card, Tab reaches it; Enter and Space each open the Studio, and Space does NOT also start playback.
9. The resting card background is unchanged from before; the hover tint is orange and clears on leave.
</verification>

<success_criteria>
- Toolbar.tsx: mark img (src /img/efx-logo.png, alt EFX Motion, 30×30) is the first toolbar child before New; the Export button carries bg-(--color-accent)/hover:bg-(--color-accent-hover) with icon, title and handler unchanged; no warm-orange literal remains in the file.
- PhysicPaintProperties.tsx: no launch button; card onClick opens via the unchanged guarded bridge; role/tabIndex/onKeyDown/hover gated on validContext (and !opening); title kept; Edit + live {currentFrame} row; Delete Roto conditional with a stopPropagation guard; warning and error copy untouched; handleCardKeyDown stops propagation so Space never double-fires playback.
- Both source-contract files pass, typecheck is clean, the diff is confined to the four declared files.
- SUMMARY records the gate results and lists the live UAT rows as PENDING (nothing claimed passed).
</success_criteria>

<output>
Create /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261130-frh-ui-polish-editor-only-1-add-the-efx-moti/261130-frh-SUMMARY.md when done — list the two source changes, the rewritten/new pins, the gate results verbatim, and the live UAT rows as PENDING the artist.
</output>
