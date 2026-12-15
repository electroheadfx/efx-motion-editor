# Phase 65 — UI Review

**Audited:** 2026-12-15
**Baseline:** abstract 6-pillar standards (no UI-SPEC.md exists for phase 65)
**Screenshots:** not captured (no dev server on localhost:3000/5173/8080 — code-only audit)
**Interaction captures:** off (workflow.ui_interaction_capture is false)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 2/4 | Progress copy is now specific, but `Error: ` leaks into the alert, multi-pack newlines collapse, decal tiles/chip show the raw Diffuse basename, and the empty state still promises drag-and-drop with no mention of decal packs |
| 2. Visuals | 3/4 | Progressbar blocker resolved (track + accent fill + percent text); loading has no visual and the error alert co-renders with the empty-state copy |
| 3. Color | 2/4 | Progress/empty text uses `--color-text-dim` = `#555555` on the hardcoded `#1b1d1f` surface (2.27:1 contrast in the default dark theme); fill correctly reuses the accent token |
| 4. Typography | 3/4 | Progress text now declared 12px/1.4 with tabular-nums; 10px ellipsized tile labels remain the only weak tier |
| 5. Spacing | 3/4 | Progress block spacing matches the alert rhythm (12px bottom, 8px text top); a couple of off-scale 2px/6px values remain |
| 6. Experience Design | 2/4 | BLOCKER: tiles are mouse-only and the focus handoff lands on a disabled Confirm; Confirm during conversion aborts the conversion and leaves the picker open |

**Overall: 15/24**

---

## Top 3 Priority Fixes

1. **BLOCKER — Picker tiles are mouse-only and focus never lands in the picker** — keyboard users cannot select any tile (including the auto-selected Diffuse decal tile they must be able to toggle/confirm), and on close focus is lost. `BackgroundAssetPickerView.tsx:583-589` renders each tile as `<div onClick aria-pressed>` with no `role="button"`, `tabIndex` or key handler; the open effect (`:490`) focuses `confirmButtonRef` which is `disabled` whenever `selectedIds` is empty (`:620`, cleared at open `:158`), so `.focus()` is a no-op; the return-focus target is captured after the parent already unmounted the reference dialog (`PhysicsPaintStudioView.tsx:690`), so restoring focus hits a detached node. Fix: render tiles as `<button type="button" aria-pressed={selected}>` (or add role/tabIndex/Enter+Space), move initial focus to the picker heading or Import button (or the selected tile when one exists), and restore focus to the dialog opener from the parent when the picker closes (re-focus the dialog's Import control after it re-mounts).
2. **WARNING — Confirm during a conversion aborts the conversion and leaves the picker open** — while `status.kind === 'converting'` the grid stays interactive and Confirm becomes enabled once any tile is clicked (`BackgroundAssetPickerView.tsx:579-610`, `:620`); the confirm handler publishes "Reference source replaced." then calls `referencePicker.cancel()` (`PhysicsPaintStudio.tsx:12452-12453`), which takes the converting branch (`BackgroundAssetPickerView.tsx:200-224`) and returns without closing the picker, after firing `cancelDecalImport`. The user sees a success message, the picker stays open, and the in-flight conversion is killed. Fix: disable tile selection and Confirm while converting (keep the progress context), or have the confirm handler close the picker through a dedicated close path that never enters the converting abort branch; do not auto-overwrite a user selection made during conversion (`:306-308`).
3. **WARNING — Decal display copy still exposes raw Diffuse filenames and stale image-only instructions** — `decalSetToLibraryRef` sets `original_filename` from the Diffuse path basename (`imageStore.ts:48-52`, e.g. `xflqebws_4K_Diffuse.webp`), which the picker tile label (`BackgroundAssetPickerView.tsx:438`), the photo-reference source chip (`PhysicsPaintPhotoReferenceDialog.tsx:245-247`, `{sourceCount} image(s)` plus tooltip via `resolveFilename` at `PhysicsPaintStudio.tsx:7855/7904`) show verbatim, even though the decal set carries a semantic `name` (`types/project.ts:315`, set at `decal_conversion.rs:156-160`/`:1126-1128`). The reference-mode empty state still says "Drag & drop images here or use Import button" (`:576`) — no drag-and-drop handler exists — and neither the title (`PhysicsPaintStudio.tsx:13157` "Import reference images") nor the empty copy ever mentions `.json` decal packs. Fix: use `set.name` for `original_filename`/display, rename the chip to the pack (e.g. "1 decal" or the pack name), add reference-mode empty/helper copy that names the accepted PNG/JPEG and `.json` decal pack inputs, and remove the drag-and-drop promise.

---

## Detailed Findings

### Pillar 1: Copywriting (2/4)

- **Resolved since previous review:** the progress line is specific and properly punctuated — `Converting decal pack… ${percent}%` (`BackgroundAssetPickerView.tsx:562`); the Rust named errors are still detailed (`decal_conversion.rs:125-367`). No new copy regressions introduced by 65-09/65-10.
- **[WARNING] Developer `Error: ` prefix leaks into the picker alert.** `status.value = { kind: 'error', message: String(error) }` at `BackgroundAssetPickerView.tsx:287` (conversion failure) and `:324` (outer catch). `importDecalPacks` throws `new Error(result.error ?? 'Decal import failed')` / `new Error(result.errors.join('\n'))` (`PhysicsPaintStudio.tsx:12282-12285`), so the alert reads `Error: decal pack: missing required map role …`. Pinned by `BackgroundAssetPickerView.test.ts:1080` (`expect(status.message).toBe(\`Error: ${namedError}\`)`). Fix: `error instanceof Error ? error.message : String(error)` and update the pin.
- **[WARNING] Multi-pack error newlines collapse.** `PhysicsPaintStudio.tsx:12285` joins per-file errors with `'\n'`, but `.physics-paint-background-picker-status` (`physicsPaintStudio.css:10181-10190`) has no `white-space: pre-line`, so several failing packs render as one run-on sentence in the `role="alert"` block (`BackgroundAssetPickerView.tsx:566-570`).
- **[WARNING] Decal tiles and source chip show the raw Diffuse basename.** `imageStore.ts:48-52` (`decalSetToLibraryRef`) sets `original_filename: diffusePath.replace(/\\/g, '/').split('/').pop() ?? diffusePath`; the tile maps `name: ref.original_filename` (`BackgroundAssetPickerView.tsx:437-438`); the reference dialog chip shows `{sourceCount} image(s)` with `title={filenames.join('\n')}` (`PhysicsPaintPhotoReferenceDialog.tsx:245-247`) where `resolveFilename` resolves `getById(ref)?.original_path` (`PhysicsPaintStudio.tsx:7855`, `:7904`) → `libraryRefToImportedImage` (`imageStore.ts:61-71`) → the same Diffuse basename. The semantic `MceDecalSet.name` (`types/project.ts:313-321`) is preserved in `toMceDecalSets` (`imageStore.ts:217`) but never used for display.
- **[WARNING] Reference-mode empty state copy is stale and misleading.** `BackgroundAssetPickerView.tsx:576` renders `'Drag & drop images here or use Import button'` for image and reference kinds. No drop/drag handler exists in the picker or the Studio view (grep for `onDrop|onDragOver|dragover|dragenter` returns none in these files), and the `.json` decal-pack path (`PhysicsPaintStudio.tsx:12275` dialog filter) is never mentioned in any picker chrome; the title is `'Import reference images'` (`PhysicsPaintStudio.tsx:13157`) and the button is a bare `Import` (`BackgroundAssetPickerView.tsx:538`).
- **[minor]** `'Decal import is unavailable'` (`BackgroundAssetPickerView.tsx:255`) lacks the terminal period used by sibling errors (`:166`, `:241`); the progress label says "decal pack" singular during multi-pack conversion (`:562`).
- **Positive:** Confirm/Cancel/Import labels are consistent with the existing picker; the decal error and re-run/partial copy paths (`BackgroundAssetPickerView.test.ts` c6/c7) assert named errors rather than generic "Something went wrong".

### Pillar 2: Visuals (3/4)

- **Resolved since previous review (previous BLOCKER):** the inline progressbar now has real structure — `.physics-paint-background-picker-progress-track` (6px height, 3px radius, `rgba(255,255,255,0.14)`, overflow hidden, CSS `10196-10201`), `-progress-fill` (100% height, accent token, 160ms width ease, CSS `10203-10208`), `-progress-text` (block, 12px, tabular-nums, CSS `10210-10217`), and the view wraps the fill in the track (`BackgroundAssetPickerView.tsx:555-560`) while the grid stays visible during conversion (`:544-565`). The phase's primary new feedback is now visible and legible in structure.
- **[WARNING] Loading state has no visual.** `openPicker` sets `{ kind: 'loading' }` (`BackgroundAssetPickerView.tsx:160`) but the view branches only on `converting` (`:544`), `error` (`:566`) and `empty|grid` (`:571`). On a first open `entries` is empty, so the empty-state line flashes while the library request is pending; there is no skeleton/spinner/loading line anywhere in the view. `Import` stays enabled during loading (`:535`).
- **[WARNING] Error alert and empty-state copy render simultaneously.** `{error ? <div … role="alert">…}` (`:566`) and `{empty ? <div … empty>…}` (`:571`) are independent conditionals: a failed decal import or library load that leaves no entries shows the red alert and "Drag & drop images here or use Import button" stacked in the same body.
- **[minor] Decal (Diffuse) tiles are visually indistinguishable from imported-image tiles.** `buildGalleryEntries` lists images first then decal refs (`BackgroundAssetPickerView.tsx:422-442`) into one grid; all tiles share identical chrome (`physicsPaintStudio.css:10242-10263`) with no badge, label or grouping, and the 10px nowrap ellipsized name overlay (`CSS 10272-10285`) truncates hash-prefixed filenames so similar packs read the same at a glance.
- **[minor] No completion feedback beyond the selection ring.** When conversion settles, the progress block disappears and status goes `idle` (`BackgroundAssetPickerView.tsx:305-309`); the only cue is the selected Diffuse tile's border/check (`CSS 10260-10263`, `10287-10301`).
- **Positive:** tile geometry is consistent with the existing picker — 4-column grid (`CSS 10234-10240`), 4/3 aspect, 1px border `#3a3c3e`, 4px radius, hover accent border `10256-10258`, selected accent border + 2px ring `10260-10263`, top-left check badge `10287-10301`; focus-visible outline retained (`:10320-10323`). No icon-only buttons added.

### Pillar 3: Color (2/4)

- **[WARNING] Progress and empty-state text fail contrast in the default theme.** `.physics-paint-background-picker-progress-text` (`physicsPaintStudio.css:10215`) and `.physics-paint-background-picker-empty span` (`:10229`) use `color: var(--color-text-dim, #8a9199)`. `--color-text-dim` is always defined — `#555555` in `:root, [data-theme="dark"]` (`index.css:37`, the default theme per `themeManager.ts:37`), `#808080` in medium (`index.css:143`), `#888888` in light (`index.css:238`) — so the `#8a9199` fallback never applies. On the picker's hardcoded `#1b1d1f` background (`CSS 10140`) that is **2.27:1** (dark/default) and **4.28:1** (medium), both below WCAG AA 4.5:1 for 12px text; the intended fallback `#8a9199` would have been 5.31:1. The same token drives the empty-state line, so the dim tier of the whole picker is low-contrast in the default theme.
- **[minor] Mixed hardcoded-dark surface and theme tokens.** The picker hardcodes dark surfaces/borders/text (`#1b1d1f` `:10140`, `#3e3f41` `:10152`/`:10311`, `#111315` `:10252`, `#e6e9ec` `:10141`, `#fff`) while layering theme-dependent tokens on top (`var(--color-accent, #2d5be3)` ×8, `var(--color-text-dim, #8a9199)` ×2). In the light theme the accent shifts to `#2250CC` (`index.css:226`) on an unchanged dark panel — a pre-existing pattern the new progress rules extend.
- **Positive:** `.physics-paint-background-picker-progress-fill` uses `var(--color-accent, #2d5be3)` (`CSS 10206`), matching Confirm (`:10169-10170`), tile hover/selected (`:10257`, `:10261-10262`), check badge (`:10297`) and focus-visible (`:10321`); accent usage is bounded to interactive/status elements (8 occurrences in the block) — no 60/30/10 overuse. Error alert keeps the existing red family (`:10184-10187`, `#ff9999` at 8.27:1 on the picker surface). No new hex/rgb literals in the TSX; the only inline style is the percent width.

### Pillar 4: Typography (3/4)

- **Resolved since previous review:** `.physics-paint-background-picker-progress-text` now declares `font-size: 12px`, `line-height: 1.4`, `font-variant-numeric: tabular-nums` (`physicsPaintStudio.css:10210-10217`) — the percent ladder no longer reflows and matches the status/empty 12px tier.
- **[minor] Tile labels remain the weakest tier.** `.physics-paint-background-picker-tile-name` is 10px/1.3 with single-line ellipsis (`CSS 10272-10285`), so long hash-prefixed Diffuse basenames truncate mid-token (naming is covered in Pillar 1). The 12px progress/empty text is legible in size but fails contrast (Pillar 3).
- **Positive:** the picker's declared type scale stays disciplined — 14px/600 title (`:10155-10160`), 12px status (`:10188`), 12px progress (`:10213`), 12px empty (`:10230`), 10px tile name (`:10280`), 11px/700 check (`:10299-10300`); explicit weights are only 600 and 700; no arbitrary font sizes or weights added in TSX.

### Pillar 5: Spacing (3/4)

- **Resolved since previous review:** the progress block now participates in the picker's rhythm — `.physics-paint-background-picker-progress` `margin-bottom: 12px` (`CSS 10192-10194`), `.physics-paint-background-picker-progress-text` `margin-top: 8px` (`:10212`), track `height: 6px` (`:10197`), matching the status block's `margin-bottom: 12px` (`:10182`). Previous "no spacing on progress" WARNING is closed.
- **[minor]** Track height 6px / border-radius 3px (`CSS 10197-10198`) match the `WatercolorTipImportDialog` precedent but sit off the picker's 4px scale; tile-name padding `2px 4px` (`:10277`) has a 2px vertical value; check badge is 18px (`:10294-10295`). All pre-existing except the progress block.
- **Positive:** the rest of the picker is on consistent 4px multiples — body padding 16px (`:10178`), grid gap 16px (`:10239`), bar padding `8px 16px` with 8px gaps (`:10148-10150`, `:10306-10309`), tile gap 4px (`:10246`), check offset 4px (`:10289-10290`); no arbitrary `[Npx]`/`[Nrem]` values in the TSX; only the inline percent `width` style is dynamic.

### Pillar 6: Experience Design (2/4)

- **Resolved since previous review:** the post-conversion refresh-window cancel race is closed — the conversion run is hook-stable in `activeConversionRef` (`BackgroundAssetPickerView.tsx:144-145`), cancel reads the ref, gates `cancelDecalImport` on `conversionInFlight` (`:200-224`), cancelled checks follow every reference-flow await (`:294`, `:301`, `:304`), the outer catch suppresses error for a cancelled run (`:323`), and the attempt token guards `importing` teardown (`:333-335`); pinned by tests c11/c12/c13 (`BackgroundAssetPickerView.test.ts:1187-1320`). 65-10 adds the Rust pending-cancel registry and a no-timeout decal import path (`decalConversion.ts:98-102`, `physicPaintBridge.ts` `timeoutMs = kind === 'decal' ? 0 : 15_000`).
- **[BLOCKER] Picker tiles are not keyboard-operable and the focus handoff/restore is broken.**
  - Tiles render as `<div … onClick={() => props.onToggleSelect(entry.id)} aria-pressed={selected}>` with no `role="button"`, no `tabIndex`, no `onKeyDown` (`BackgroundAssetPickerView.tsx:583-589`); `aria-pressed` on a generic `div` is invalid and there is no keyboard path to select a source or toggle off the auto-selected Diffuse decal. The view's only focusable elements are Import, Confirm and Cancel.
  - On open the effect calls `confirmButtonRef.current?.focus()` (`:490`) while `Confirm` is `disabled={props.selectedIds.length === 0}` (`:620`) and `openPicker` clears the selection (`:158`); browsers do not focus disabled buttons, so the intended handoff is a no-op and focus stays on `<body>`.
  - The return-focus capture (`:486`) runs after the parent has already hidden the reference dialog while the picker is open (`PhysicsPaintStudioView.tsx:690` `referenceDialog && !pickerOpen`), so `returnFocusRef.current` is a detached node; the restore `.focus()` (`:492`) is a no-op and the dialog re-mounts without focus.
  - Fix: make tiles real buttons (or role/tabIndex/Enter+Space); focus a non-disabled target (heading/Import, or the selected tile); restore focus from the parent when `pickerOpen` flips false (e.g. refocus the dialog Import control once it re-mounts).
- **[WARNING] Confirm during a conversion aborts the conversion and leaves the picker open.** While `status.kind === 'converting'` the grid remains clickable and Confirm enables as soon as a tile is chosen (`BackgroundAssetPickerView.tsx:579-610`, `:620`). `handleConfirmReferencePicker` applies the source, publishes "Reference source replaced.", then calls `referencePicker.cancel()` (`PhysicsPaintStudio.tsx:12452-12453`), which lands in the converting branch (`BackgroundAssetPickerView.tsx:200-224`): it flags the run cancelled, fires `cancelDecalImport`, clears `selectedIds`, sets idle and **returns without closing** the picker. The user confirms, sees success copy, and the picker stays open with the conversion killed. Related: a tile clicked mid-conversion is silently replaced by the auto-selected Diffuse on completion (`:306-308`).
- **[WARNING] Loading state has no visual** (also Pillar 2). The controller distinguishes `loading` (`:160`) but the view renders neither a spinner nor a loading line — the stale empty-state copy displays and Import is clickable while the library listing is pending.
- **[minor] Cancel has two meanings with one label.** In the footer the button is always "Cancel" (`:625-627`); during `converting` it aborts the conversion and keeps the picker open (`:200-224`), while at idle it closes the picker (`:226-228`). A label or secondary hint that reads "Stop conversion" in the converting state would remove the ambiguity.
- **Positive:** the converting state exposes a correct ARIA progressbar (`role="progressbar"`, `aria-label="Decal conversion progress"`, `aria-valuemin/max/now`, `:547-554`); progress updates are monotonic, active-path and payload-shape guarded (`:273-280`, `isDecalConversionProgress` `decalConversion.ts:27-42`); the subscription disposes exactly once; cancel keeps the picker open at idle and fires `cancelDecalImport` for active paths only; late rejection after cancel is swallowed; total failure surfaces the named error; partial success and re-run skip auto-select the first decal id (`:306-308`); reference gallery single-select toggle replaces/clears (D-16, `:186-188`); Import/Confirm disabled states exist; `role="alert"` on the error block; focus-visible outline on picker controls (`CSS 10320-10323`).

---

## Files Audited

- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/stores/imageStore.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/lib/decalConversion.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/types/project.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/index.css
- /Users/lmarques/Dev/efx-motion-editor/app/src/lib/themeManager.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src-tauri/src/services/decal_conversion.rs (error copy + decal set name/tokens)
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-01..65-10-PLAN.md
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-01..65-10-SUMMARY.md
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-UI-REVIEW.md (previous audit, superseded)
