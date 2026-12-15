# Phase 65 — UI Review

**Audited:** 2026-12-15
**Baseline:** abstract 6-pillar standards (no UI-SPEC.md exists for phase 65)
**Screenshots:** not captured (no dev server)
**Interaction captures:** off (workflow.ui_interaction_capture is false)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 2/4 | Named Rust errors surface, but picker shows `Error: ` prefix, multi-pack newline errors collapse, and decal tiles named by raw Diffuse filename |
| 2. Visuals | 2/4 | BLOCKER: the new inline progressbar has zero CSS rules — no track, invisible 0-height fill, unstyled text |
| 3. Color | 2/4 | New progress element has no track or accent fill; fill should use the picker's `--color-accent` language |
| 4. Typography | 3/4 | Existing picker scale is disciplined; new progress text inherits undeclared default size/weight |
| 5. Spacing | 2/4 | Progress block contributes no margin/padding/height — breaks the picker's vertical rhythm |
| 6. Experience Design | 3/4 | Strong ARIA progressbar, guarded monotonic progress, atomic cancel; cancel-during-refresh race re-selects after cancel; tiles not keyboard-focusable |

**Overall: 14/24**

---

## Top 3 Priority Fixes

1. **BLOCKER — Inline conversion progressbar is unstyled and invisible** — The three new classes `.physics-paint-background-picker-progress`, `-progress-fill`, `-progress-text` (BackgroundAssetPickerView.tsx:516,524,527) have no CSS rule anywhere in the app. The fill `<div>` carries only `width: ${percent}%` inline (line 525) with no height or background, so it renders 0px tall; there is no track and the text renders as bare inherited text. Users converting a 4K Megascans pack (multi-second) see only "Converting decal pack… 0%" with no moving bar — the contracted D-02 inline progressbar is effectively absent. Fix: add rules in `app/src/components/physic-paint/physicsPaintStudio.css` after `.physics-paint-background-picker-status` (~line 10190) — e.g. `.physics-paint-background-picker-progress { height: 6px; margin-bottom: 12px; border-radius: 3px; background: rgba(255,255,255,0.14); overflow: hidden; }`, `.physics-paint-background-picker-progress-fill { height: 100%; background: var(--color-accent, #2d5be3); transition: width 160ms ease; }`, `.physics-paint-background-picker-progress-text { display: block; margin-top: 8px; font-size: 12px; color: var(--color-text-dim, #8a9199); }` (or mirror the inline-styled pattern in WatercolorTipImportDialog.tsx:148-180).
2. **WARNING — Picker error copy leaks developer formatting and collapses line breaks** — `status.value = { kind: 'error', message: String(error) }` (BackgroundAssetPickerView.tsx:270, also :301) renders `Error: ` before the curated Rust message (`new Error('decal pack: ...')` in PhysicsPaintStudio.tsx:12282-12285); the test at BackgroundAssetPickerView.test.ts:990 currently pins `Error: ${namedError}`. Multi-pack failures join per-file messages with `'\n'` (PhysicsPaintStudio.tsx:12285), but `.physics-paint-background-picker-status` (CSS 10181-10190) has no `white-space: pre-line`, so the joined errors render as one run-on line. Fix: surface `error instanceof Error ? error.message : String(error)` at :270/:301, add `white-space: pre-line` to the status rule, and update the pin at test :990.
3. **WARNING — Decal tiles and the source-facts chip use the raw Diffuse filename, not the pack name** — `decalSetToLibraryRef` derives `original_filename` from the Diffuse path basename (imageStore.ts:52, e.g. `xflqebws_4K_Diffuse.webp`), and the picker tile label (BackgroundAssetPickerView.tsx:406) plus the reference dialog's source chip tooltip (PhysicsPaintPhotoReferenceDialog.tsx:245-247 via PhysicsPaintStudio.tsx:7855/7904 `resolveFilename`) render that opaque basename, truncated to ellipsis at 10px (CSS 10245-10258). Users cannot tell packs apart beyond the hash prefix. Fix: carry the decal set's semantic `set.name` into the library ref/display projection (a display-name field or `original_filename: set.name`) and use it for the tile label, `title` tooltip, and source chip filenames. Related: the reference-mode empty state still says "Drag & drop images here or use Import button" (BackgroundAssetPickerView.tsx:542) — no drag-and-drop exists in this view and the copy never mentions decal pack `.json` import.

---

## Detailed Findings

### Pillar 1: Copywriting (2/4)

- **BLOCKER: none.** Copy quality has multiple real defects but no text breaks task completion outright.
- **[WARNING] Developer `Error: ` prefix leaks into the picker alert.** BackgroundAssetPickerView.tsx:270 `status.value = { kind: 'error', message: String(error) }` (and outer catch at :301). `importDecalPacks` throws `new Error(...)` (PhysicsPaintStudio.tsx:12282-12285), so `String(error)` yields `"Error: decal pack: missing required map role ..."`. Pinned by BackgroundAssetPickerView.test.ts:990 (`expect(status.message).toBe(\`Error: ${namedError}\`)`). Pre-existing image-import error also shows `Error: Import failed` (test :175); phase 65 inherits and extends the pattern to the new named errors.
- **[WARNING] Multi-pack error newlines collapse.** PhysicsPaintStudio.tsx:12285 `throw new Error(result.errors.join('\n'))`; the alert div (BackgroundAssetPickerView.tsx:532-536, CSS 10181-10190) has default `white-space`, so multiple per-file failures read as one unbroken sentence. No `pre-line`/`pre-wrap` rule exists in physicsPaintStudio.css for the status class (or anywhere in the file's picker block).
- **[WARNING] Decal tile label is the raw Diffuse basename.** imageStore.ts:48-59 `decalSetToLibraryRef` sets `original_filename: diffusePath.replace(/\\/g, '/').split('/').pop()`; BackgroundAssetPickerView.tsx:404-408 maps `name: ref.original_filename`. Tiles read `xflqebws_4K_Diffuse.webp` (hash + role suffix) instead of the Megascans asset/semantic name.
- **[WARNING] Reference-mode empty state copy is stale and misleading.** BackgroundAssetPickerView.tsx:542 `'Drag & drop images here or use Import button'`: the view has no drag-and-drop handler at all, and the new `.json` decal pack path (dialog filter `'Images and decal packs'`, PhysicsPaintStudio.tsx:12275) is never mentioned. Audio mode got its own verbatim body at :542; reference mode reused the image string.
- **[minor] Source-facts chip copy.** PhysicsPaintPhotoReferenceDialog.tsx:245-247 shows `{sourceCount} image(s)` with `title={filenames.join('\n')}`, where a decal ref resolves through PhysicsPaintStudio.tsx:7855/7904 to `imageStore.getById(sourceRef)?.original_path` = `ref.original_filename` (imageStore.ts:65) — the opaque Diffuse basename, so a decal reference reads "1 image(s)" with tooltip `xflqebws_4K_Diffuse.webp`. Lazy "(s)" pluralization.
- **Positive:** fail-closed Rust error strings are specific and user-actionable (`decal pack: missing required map role {role}`, `decal pack: malformed JSON at {}: {e}`, `decal pack: cannot read {}` in decal_conversion.rs:124-367, 531); progress copy `Converting decal pack… ${percent}%` (BackgroundAssetPickerView.tsx:528) is specific and properly punctuated; `'Decal import is unavailable'` (:240) and `${filePath}: not a .json decal pack` (physicPaintBridge.ts:2967) are named; buttons are Confirm / Cancel / Import, consistent with the existing picker.

### Pillar 2: Visuals (2/4)

- **[BLOCKER] Progressbar renders without any visual structure.** The markup at BackgroundAssetPickerView.tsx:515-530 uses `physics-paint-background-picker-progress`, `-progress-fill`, `-progress-text`, but grepping all app CSS for `background-picker-progress` returns zero rules — the picker CSS block spans lines 10131-10296 and ends at `:focus-visible` without these selectors. `.physics-paint-background-picker-progress-fill` is an empty block-level div with only inline `width: ${percent}%` (:525): no `height`, no `background`, no border-radius — it collapses to 0 height and is invisible; there is no track behind it; `-progress-text` is a bare inline span so the percent text sits directly above the tile grid with no visual container. The phase's primary new visual feedback (D-02 inline progressbar) is therefore missing, and the grid/empty state underneath does not change while converting (the picker body layout has no reserved progress region).
- **[WARNING] No fill transition/easing.** Even once styled, percent steps are the 0/10/20/35/50/65/80/100 ladder (65-02/65-CONTEXT) with no `transition: width` on the fill (contrast WatercolorTipImportDialog.tsx:148-180 which uses a 6px track, accent fill, `transition: width 160ms ease`).
- **[minor] Decal tiles are hard to distinguish at a glance.** Flat Diffuse-map thumbnails (`object-fit: cover`, CSS 10238-10243) inside the fixed 4-column grid (10211) plus a 10px nowrap ellipsized filename overlay (10245-10258) give every converted pack a visually similar tile with a truncated hash-prefixed label.
- **Positive:** tiles reuse the existing picker tile geometry consistently — 4/3 aspect, 1px border, 4px radius, hover accent border (10229-10231), selected accent border + 2px glow (10233-10236), top-left check badge (10260-10274); no icon-only buttons introduced; focus-visible outline retained (10293-10296).

### Pillar 3: Color (2/4)

- **[WARNING] New progress element has zero color treatment.** No track background, no accent fill, no distinct text color (markup at BackgroundAssetPickerView.tsx:515-530 has no inline colors; CSS has no rules). Progress text inherits `#e6e9ec` from `.physics-paint-background-picker` (CSS 10140-10141). The picker's established accent language is `var(--color-accent, #2d5be3)` on confirm (10169-10170), tile hover/selected (10230, 10234-10235), check badge (10270) and focus-visible (10294) — the fill should reuse that token so the bar reads as active progress.
- **Positive:** no hardcoded colors added by phase 65 (no new hex/rgb literals in the TSX diff); the error alert keeps the existing red family (10184-10187); accent usage stays bounded to interactive/selected/confirm/focus states — no 60/30/10 overuse introduced (the new feature adds no saturated surfaces beyond the intended fill).

### Pillar 4: Typography (3/4)

- **[minor] Progress text has no declared typography.** `.physics-paint-background-picker-progress-text` inherits the default size/weight/line-height instead of matching the picker's declared scale: title 14px/600 (CSS 10156-10157), status 12px (10188), empty 12px (10203), tile name 10px/1.3 (10253-10254), check 11px/700 (10272-10273). Once a rule is added (Top fix 1), set 12px with the dim color to match the status/empty tier.
- **[minor] Percent readout and long tile labels.** The percent is embedded in the text string (`Converting decal pack… ${percent}%`, :528) without `font-variant-numeric: tabular-nums`; the 10px `white-space: nowrap; text-overflow: ellipsis` tile name (10245-10258) truncates raw Diffuse basenames (naming itself covered in Pillar 1).
- **Positive:** existing picker typography is disciplined — 4 declared sizes (14/12/10/11) and 2 explicit weights (600/700) across the whole picker; no new sizes/weights were introduced by the phase's TSX.

### Pillar 5: Spacing (2/4)

- **[WARNING] Progress block contributes no spacing.** Neither `.physics-paint-background-picker-progress` nor `-progress-text` has margin/padding rules; the wrapper has no height; the progress text sits flush against whatever follows (grid or empty state) inside the 16px body padding (CSS 10178). Contrast the established alert block `margin-bottom: 12px; padding: 8px 12px` (CSS 10181-10189) which the progress block replaces during conversion — the vertical rhythm between the top bar and the grid is broken while converting.
- **[minor] Fill has no intrinsic dimensions/radius** (same root cause as the Visuals blocker: no height, no track padding, no border-radius).
- **Positive:** rest of the picker is on a consistent 4px-multiple scale — body padding 16px (10178), grid gap 16px (10212), topbar/footer padding 8px 16px with 8px gaps (10148-10150, 10280-10282), tile gap 4px (10219), check offset 4px (10262-10263); no arbitrary spacing values (`[Npx]`) were added in phase 65.

### Pillar 6: Experience Design (3/4)

- **[WARNING] Cancel can be undone by a late auto-select during the post-conversion refresh window.** `status` is `{ kind: 'converting', percent }` from BackgroundAssetPickerView.tsx:254 until :287, but `activeConversion` is cleared in `finally` at :275 as soon as `importDecalPacks` resolves. A Cancel click while `await ports.refreshLibrary()` / `refreshDecalLibrary` (:282-283) is in flight goes through the converting branch (:194-211): `activeConversion` is null so nothing is flagged, `selectedIds` is cleared and status set to idle — then the still-running `importImages` continues past `if (run.cancelled) return;` (checked at :277, before the awaits) and at :285 writes `selectedIds.value = [decalIds[0]]`, resurrecting the auto-selection after the user cancelled. Fix: re-check `run.cancelled` after each await (before :283 / before :285), and/or keep a cancellation flag reachable from the refresh window instead of only via `activeConversion`.
- **[WARNING] Picker tiles (including the new decal tiles) are not keyboard-operable.** BackgroundAssetPickerView.tsx:549-555 renders tiles as `<div onClick aria-pressed>` with no `role="button"`, no `tabIndex`, and no key handler; focus order is Import -> Confirm -> Cancel, so keyboard users cannot select or deselect a decal tile at all. Inherited from the Phase 49 picker, but the new single-select decal path (and the automatic Diffuse select that can be toggled off only by clicking) inherits the gap.
- **[WARNING] Loading state has no visual.** `openPicker` sets `status.kind = 'loading'` (:156) and the view branches only `converting` / `error` / `empty|grid` (:512-544); while the library request is pending, `entries` is empty so the empty-state copy ("Drag & drop images here or use Import button") flashes and Import is enabled. Inherited from earlier phases; now also governs the decal listing load on picker open.
- **Positive:** converting status exposes a proper ARIA progressbar (`role="progressbar"`, `aria-label="Decal conversion progress"`, `aria-valuemin/max/now`, :517-521); progress updates are guarded monotonic + active-json-path + payload-shape checked (:257-262, isDecalConversionProgress decalConversion.ts:21-37); subscription is torn down exactly once (:140-148, :274, test c6 asserts unsubscribe once); cancel keeps the picker open at idle and fires `cancelDecalImport` fire-and-forget for active paths only (:194-211, tests c2/c3/c4); late rejection after cancel is swallowed; total failure surfaces the named error (:270); partial success and re-run skip both auto-select the first decal id (:284-286, tests c5/c7); single-select reference toggle replaces/clears (:182-185, D-16); Import disabled while importing (:503); Confirm disabled at zero selection (:586); Rust conversion cancel is atomic with `decal conversion cancelled` (decal_conversion.rs:531).

---

## Files Audited

- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/BackgroundAssetPickerView.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/BackgroundAssetPickerView.test.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/PhysicsPaintStudio.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/WatercolorTipImportDialog.tsx (precedent comparison)
- /Users/lmarques/Dev/efx-motion-editor/app/src/stores/imageStore.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/lib/decalConversion.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src/lib/physicPaintBridge.ts
- /Users/lmarques/Dev/efx-motion-editor/app/src-tauri/src/services/decal_conversion.rs (error copy strings)
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-01..65-07-PLAN.md
- /Users/lmarques/Dev/efx-motion-editor/.planning/phases/65-reference-source-import-megascans-decal-conversion/65-01..65-07-SUMMARY.md
