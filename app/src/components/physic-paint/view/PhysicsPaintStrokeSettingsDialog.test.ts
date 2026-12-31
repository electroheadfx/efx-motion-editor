// ============================================================
//  61-11 — the Stroke settings sheet's vector surfaces.
//
//  SOURCE PINS, in the shipped `PhysicsPaintStudio.test.ts` style: the sheet
//  is a Preact leaf rendered behind the Studio's hooks runtime, so its mount
//  points, its copy and its bindings are pinned by scanning the source
//  (`src/**/*.test.ts` only — the vitest config collects no `.test.tsx`).
//
//  Task 1 pins the `Edit path` button: exactly one mount, sitting inside the
//  Draft strip before the preview-stroke-size control, carrying the shipped
//  22x22 chrome, the two disabled reasons, the aria-pressed binding and the
//  stop-propagation line that keeps its click from starting pointer work above
//  it. Task 2 pins the Anchor width block; task 3 closes the E2/E4 rows
//  (disabled reasons, empty caption, mixed, clamp, fixed geometry).
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VNode } from 'preact';
import { Image } from 'lucide-preact';
import { ANCHOR_WIDTH_MAX } from '@efxlab/efx-watercolor/payload';
import {
  ANCHOR_CORNER_OPTIONS,
  ANCHOR_WIDTH_EMPTY_READING,
  ANCHOR_WIDTH_NO_EDIT_REASON,
  AQUARELLE_ANCHOR_WIDTH_DEFAULT,
  AQUARELLE_ANCHOR_WIDTH_MAX,
  AQUARELLE_ANCHOR_WIDTH_MIN,
  AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX,
  AQUARELLE_ANCHOR_WIDTH_STEP,
  CURVE_MODE_OPTIONS,
  WATERCOLOR_SETTINGS_FIELDS,
  type PhotoObjectRow,
  type ScriptStrokeAppearance,
  type StrokeSettingsDialogBundle,
} from './strokeSettingsModel';
import {
  PhysicsPaintStrokeSettingsDialog,
  resetStrokeSettingsDialogLayout,
} from './PhysicsPaintStrokeSettingsDialog';
import {
  setDraftMode,
  setDraftPixelsDirty,
  setFrozenCacheVisible,
  setScriptSelectMode,
  setScriptStrokeSelection,
} from './scriptStrokeEdition';
import {
  aquarelleStrokeSettingsDismissed,
  resetAquarelleStrokeFineFilters,
  setAquarelleSelectMode,
} from './aquarelleStrokeSelection';
import {
  clearVectorAnchorSelection,
  enterPathEdit,
  exitPathEdit,
  setPendingPathEditAnchors,
  setVectorAnchorSelection,
} from './vectorPathSession';
import { resetFloatingSheetStack } from './floatingSheetStack';

const dialogSource = readFileSync(
  fileURLToPath(new URL('./PhysicsPaintStrokeSettingsDialog.tsx', import.meta.url)),
  'utf8',
);
const modelSource = readFileSync(
  fileURLToPath(new URL('./strokeSettingsModel.ts', import.meta.url)),
  'utf8',
);
// quick 261130-k7o: the Colors filter's trigger and popover live here.
const colorSource = readFileSync(
  fileURLToPath(new URL('./StrokeColorFilterSelect.tsx', import.meta.url)),
  'utf8',
);
const cssSource = readFileSync(
  fileURLToPath(new URL('../physicsPaintStudio.css', import.meta.url)),
  'utf8',
);

function regionOf(source: string, startMarker: string, endMarker: string): string {
  const start = source.indexOf(startMarker);
  expect(start, `missing start marker: ${startMarker}`).toBeGreaterThan(-1);
  const end = source.indexOf(endMarker, start + startMarker.length);
  expect(end, `missing end marker: ${endMarker}`).toBeGreaterThan(start);
  return source.slice(start, end);
}

function countOf(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

const SPLINE_TESTID = 'data-testid="stroke-settings-spline-pointer"';
// The button's own region runs from its test id to the next strip control, so
// every attribute, handler and the icon are inside one slice.
const SPLINE_START = SPLINE_TESTID;
const SPLINE_END = 'data-testid="stroke-settings-preview-stroke-size"';

// ── Task 1: the Edit path entrance ──────────────────────────────────

describe('61-11 Edit path Draft-strip button (E2)', () => {
  it('mounts exactly one spline-pointer button in the Draft strip', () => {
    expect(countOf(dialogSource, SPLINE_TESTID)).toBe(1);
    expect(countOf(dialogSource, 'data-testid="stroke-settings-preview-stroke-size"')).toBe(1);
  });

  it('sits inside the Draft strip, before Preview stroke size', () => {
    const headerAt = dialogSource.indexOf('data-testid="stroke-settings-header"');
    const stripAt = dialogSource.indexOf('data-testid="stroke-settings-draft-row"');
    const splineAt = dialogSource.indexOf(SPLINE_TESTID);
    const previewAt = dialogSource.indexOf('data-testid="stroke-settings-preview-stroke-size"');
    const cacheAt = dialogSource.indexOf('data-testid="stroke-settings-cache-visibility"');
    expect(headerAt).toBeGreaterThan(-1);
    expect(stripAt).toBeGreaterThan(headerAt);
    expect(splineAt).toBeGreaterThan(stripAt);
    expect(previewAt).toBeGreaterThan(splineAt);
    expect(cacheAt).toBeGreaterThan(previewAt);
    // 261112-lq4: both moved controls left the header row.
    const header = dialogSource.slice(headerAt, stripAt);
    expect(header).not.toContain(SPLINE_TESTID);
    expect(header).not.toContain('data-testid="stroke-settings-preview-stroke-size"');
  });

  it('carries the shipped 22x22 header chrome and no laid-out text', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain(
      'class="physics-paint-stroke-settings-header-button physics-paint-stroke-settings-preview-toggle"',
    );
    // The icon is the button's ONLY child — no text node can overflow.
    expect(countOf(button, '<SplinePointer size={16} aria-hidden="true" />')).toBe(1);
    expect(button).not.toMatch(/>\s*Edit path\s*</);
    expect(button).not.toContain('{PATH_EDIT_LABEL}');
  });

  it('binds aria-pressed, the fixed aria-label and the gate title', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain('aria-pressed={pathEditGate.pressed}');
    expect(button).toContain('aria-label="Edit path"');
    expect(button).toContain('title={pathEditGate.title}');
    expect(button).toContain('disabled={!pathEditGate.enabled}');
  });

  it('stops the press so pointer work above never swallows the click', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain('onPointerDown={(event) => event.stopPropagation()}');
  });

  it('enters and leaves path edit through the session actions only', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain('exitPathEdit();');
    expect(button).toContain('enterPathEdit(String(target));');
    // Session actions only: the button never touches the record seam or engine.
    expect(button).not.toContain('getRecordedAquarelleStroke');
    expect(button).not.toContain('beginAquarellePathEdit');
    // The exact session-action surface: `exitPathEdit` owns the anchor-selection
    // clear (no second clearing action), and the Anchor width block reads the
    // overlay's ONE anchor-selection signal.
    expect(dialogSource).toContain(
      "import { enterPathEdit, exitPathEdit, pathEditMutationId, pendingPathEditAnchors, vectorAnchorSelection } from './vectorPathSession';",
    );
  });

  it('declares the two disabled reasons verbatim in the model', () => {
    expect(modelSource).toContain(
      "export const PATH_EDIT_SINGLE_DISABLED_REASON = 'Edit path — select one vector stroke';",
    );
    expect(modelSource).toContain(
      "export const PATH_EDIT_MULTI_DISABLED_REASON = 'Edit path — select a single vector stroke';",
    );
    // The gate is the ONE place the reasons are chosen; title never inlines copy.
    const gate = regionOf(modelSource, 'export function resolvePathEditGate(', '\n}');
    expect(gate).toContain('PATH_EDIT_SINGLE_DISABLED_REASON');
    expect(gate).toContain('PATH_EDIT_MULTI_DISABLED_REASON');
  });

  it('cannot strand the user: close and a closed gate both exit path edit', () => {
    // The explicit close handler ends the edit.
    const closeHandler = regionOf(dialogSource, 'const closeSurface = useCallback(', '}, [closeMoveMode]);');
    expect(closeHandler).toContain('exitPathEdit();');
    // The render-body guard is a PLAIN module marker — never a signal write.
    expect(dialogSource).toContain('let pathEditExitRequested = false;');
    const guard = regionOf(dialogSource, 'const pathEditActive = pathEditMutationId.value !== null;', 'const open = bundle !== null');
    expect(guard).toContain('shouldExitPathEdit({');
    expect(guard).toContain('pathEditExitRequested = true;');
    expect(guard).not.toContain('exitPathEdit(');
    // The shipped lifecycle effect consumes the marker (no NEW useEffect).
    // quick 261130-rvr (UAT fix) is the third: the List scroll follower.
    expect(countOf(dialogSource, 'useEffect(')).toBe(3);
    // 61-27 (WR-04): the dependency tail gained the target-mismatch marker, so
    // this shipped end marker was repointed at the new array (nothing else in
    // the region changed).
    const lifecycle = regionOf(dialogSource, 'const wasOpen = wasOpenRef.current;', '}, [open, bundle, pathEditGateEnabled, pathEditTargetMismatch]);');
    expect(lifecycle).toContain('pathEditExitRequested = false;');
    expect(lifecycle).toContain('exitPathEdit();');
  });
});

// ============================================================
//  61-27 (WR-04) — the exit is TARGET-AWARE.
//
//  The shipped exit predicate only asked "is the gate closed". A one-stroke
//  selection keeps the gate ENABLED, so an open edit on stroke A survived a
//  click on stroke B: the sheet showed B while every canvas drag still wrote
//  A's anchors. The render body now computes the target mismatch and the
//  shipped lifecycle effect gains it as a dependency, so the marker reaches
//  the ONE performer whenever the two ids disagree.
// ============================================================

describe('61-27 WR-04 — selecting another stroke closes the open path edit', () => {
  const GUARD_START = 'const pathEditActive = pathEditMutationId.value !== null;';
  const GUARD_END = 'const open = bundle !== null';

  function guardRegion(): string {
    return regionOf(dialogSource, GUARD_START, GUARD_END);
  }

  it('computes the target-mismatch marker in the render body, never a session write', () => {
    const guard = guardRegion();
    expect(guard).toContain('const pathEditTargetMismatch =');
    expect(guard).toContain('pathEditExitRequested = true;');
    expect(guard).not.toContain('exitPathEdit(');
  });

  it('passes both ids to the target-aware exit predicate', () => {
    const guard = guardRegion();
    expect(guard).toContain('shouldExitPathEdit({');
    expect(guard).toContain('selectedMutationId,');
    expect(guard).toContain('pathEditMutationId: pathEditMutationId.value,');
  });

  it('rides the shipped lifecycle effect through the mismatch dependency', () => {
    const lifecycle = regionOf(
      dialogSource,
      'const wasOpen = wasOpenRef.current;',
      '}, [open, bundle, pathEditGateEnabled, pathEditTargetMismatch]);',
    );
    expect(lifecycle).toContain('pathEditExitRequested = false;');
    expect(lifecycle).toContain('exitPathEdit();');
    // The exit added no effect of its own — the two shipped effects plus quick
    // 261130-rvr's List scroll follower are the whole set.
    expect(countOf(dialogSource, 'useEffect(')).toBe(3);
  });
});

// ============================================================
//  61-27 (IN-03) — a refused Anchor width commit says so.
//
//  `void bundle.applyAnchorWidths?.(...)` discarded the boolean, so a refusal
//  (wrong target, missing stroke, in-flight lock) was indistinguishable from a
//  success: the knob snapped back with no explanation. The commit now consumes
//  the result and publishes the ONE refusal line through the bundle's optional
//  `publishRefusal` port — absent stays silent, exactly as shipped.
// ============================================================

describe('61-27 IN-03 — a refused Anchor width commit publishes its refusal', () => {
  const CONTROL_START = 'function AnchorWidthControl(props: AnchorWidthControlProps) {';
  const CONTROL_END = 'data-testid="stroke-settings-anchor-width-caption"';

  function anchorWidthRegion(): string {
    return regionOf(dialogSource, CONTROL_START, CONTROL_END);
  }

  it('consumes the commit result and publishes only on an exact false', () => {
    const block = anchorWidthRegion();
    expect(block).toContain('Promise.resolve(bundle.applyAnchorWidths?.(');
    expect(block).toContain('.then((applied) => {');
    const guardAt = block.indexOf('if (applied === false)');
    expect(guardAt, 'the refusal branch is missing').toBeGreaterThan(-1);
    const publishAt = block.indexOf('bundle.publishRefusal?.(ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE);');
    expect(publishAt, 'the refusal is not published').toBeGreaterThan(guardAt);
    // The dialog is engine-free: the refusal leaves through the bundle port,
    // never through a Studio signal write.
    expect(block).not.toContain('setApplyMessage');
    expect(block).not.toContain('setApplyStatus');
    expect(block).not.toContain('setLastError');
  });

  it('stays silent when the port is absent, and the empty caption and readout are untouched', () => {
    const block = anchorWidthRegion();
    // The optional call IS the shipped silent fallback: no port, no throw.
    expect(block).toContain('bundle.publishRefusal?.(');
    expect(block).not.toContain('bundle.publishRefusal(');
    // The per-vertex readout and the empty-selection caption are unchanged.
    expect(block).toContain('data-testid="stroke-settings-anchor-width-readout"');
    expect(block).toContain('`→ ${anchorWidthEffectivePx(reading.value, anchorWidthReading.value)} px`');
    expect(dialogSource).toContain('? ANCHOR_WIDTH_NO_EDIT_REASON');
    expect(dialogSource).toContain("'Select anchors on the canvas to set their size.'");
  });
});

// ============================================================
//  61-11 Task 3 — close the E2 and E4 UI-consideration rows.
//
//  Row ledger (every applicable row this plan carries):
//    E2 loading      — dismissed: the selection read is synchronous; the
//                      disabled state is immediate, no skeleton exists.
//    E2 error        -> pinned below (0.4 opacity + the reason in `title`).
//    E2 overflow     -> pinned below (shipped 22x22 CSS geometry, no text).
//    E2 long-text    -> pinned below (native `title`, zero rendered text).
//    E4 empty        -> pinned below (disabled at 1.0 + the exact caption).
//    E4 loading      — dismissed: factors are read synchronously.
//    E4 error        -> pinned in both files (clamp both ends, no error UI).
//    E4 partial      -> pinned in the model test (Mixed + per-anchor factors).
//    E4 overflow     -> pinned below (shipped SliderStepper, fixed gutter).
//    E4 long-text    -> pinned below (constant label, numeric readout).
// ============================================================

describe('61-11 E2 rows: the Edit path disabled state', () => {
  it('E2 error: the disabled reason is the model literal and rides title only', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain('title={pathEditGate.title}');
    expect(button).toContain('disabled={!pathEditGate.enabled}');
    // The 0.4 opacity is the SHIPPED disabled rule every header button wears —
    // the new button adds no state of its own.
    const disabledRule = regionOf(
      cssSource,
      '.physics-paint-stroke-settings-header-button:disabled {',
      '}',
    );
    expect(disabledRule).toContain('opacity: 0.4;');
  });

  it('E2 overflow: the shipped 22x22 chrome is fixed and the icon is the ONLY child', () => {
    const chrome = regionOf(cssSource, '.physics-paint-stroke-settings-header-button {', '}');
    expect(chrome).toContain('width: 22px;');
    expect(chrome).toContain('height: 22px;');
    expect(chrome).toContain('flex: 0 0 auto;');
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    // Icon-only: the element's whole child list is the glyph, so no text node
    // can be laid out (and therefore none can overflow).
    expect(button).toMatch(/>\s*<SplinePointer size=\{16\} aria-hidden="true" \/>\s*<\/button>/);
  });

  it('E2 long-text: the reason lives in the native title, never in the DOM', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    expect(button).toContain('title={pathEditGate.title}');
    expect(button).not.toContain('{PATH_EDIT_LABEL}');
    expect(button).not.toMatch(/>\s*Edit path\s*</);
    // The whole child list is the glyph — no text node exists to lay out.
    expect(button).toMatch(/>\s*<SplinePointer size=\{16\} aria-hidden="true" \/>\s*<\/button>/);
  });
});

describe('61-11 E4 rows: the Anchor width block', () => {
  const BLOCK_START = 'data-testid="stroke-settings-anchor-width"';
  const BLOCK_END = 'data-testid="stroke-settings-anchor-width-caption"';

  it('E4 empty: zero anchors selected reads 1.0, disabled, with the exact caption', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('value={anchorWidthEmpty');
    expect(block).toContain('? AQUARELLE_ANCHOR_WIDTH_DEFAULT');
    expect(block).toContain('disabled={anchorWidthEmpty}');
    // The caption and the disabled condition are the SAME branch — never a
    // caption that outlives the disabled state.
    const emptyBranch = regionOf(dialogSource, '{anchorWidthEmpty ? (', ') : null}');
    expect(emptyBranch).toContain(BLOCK_END);
    expect(emptyBranch).toContain('Select anchors on the canvas to set their size.');
    // And the empty branch is defined by the reading's count, not a size guess.
    expect(dialogSource).toContain('const anchorWidthEmpty = anchorWidthReading.count === 0;');
  });

  it('E4 error: the band is bound from the model constants and clamps, never an error UI', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('min={AQUARELLE_ANCHOR_WIDTH_MIN}');
    // `max` is the commit/storage ceiling; `sliderMax` (×10) is the TRACK.
    expect(block).toContain('max={AQUARELLE_ANCHOR_WIDTH_MAX}');
    expect(block).toContain('sliderMax={AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX}');
    expect(block).toContain('step={AQUARELLE_ANCHOR_WIDTH_STEP}');
    expect(block).toContain('precision={1}');
    expect(block).toContain('allowOutOfRangeEntry');
    expect(block).toContain('commitOnRelease');
    // The clamped value is the ONLY thing the handler emits.
    expect(block).toContain('anchorWidthPatchValue(value)');
    // No error surface: no invalid flag, no error text, no red on this row.
    expect(block).not.toContain('ariaInvalid');
    expect(block).not.toContain('MIXED_CAPTION_STYLE');
    // The constants themselves are the shipped D-09 band.
    expect(AQUARELLE_ANCHOR_WIDTH_MIN).toBe(0.2);
    // quick 261112-i6d: the app ceiling is an ALIAS of the package authority.
    expect(AQUARELLE_ANCHOR_WIDTH_MAX).toBe(ANCHOR_WIDTH_MAX);
    expect(AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX).toBe(10);
    expect(AQUARELLE_ANCHOR_WIDTH_STEP).toBe(0.1);
    expect(AQUARELLE_ANCHOR_WIDTH_DEFAULT).toBe(1);
  });

  it('E4 partial: the shipped mixed prop is bound from the reading', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('mixed={anchorWidthReading.mixed}');
    // Mixed is SliderStepper's shipped red italic caption — this row adds no
    // second Mixed copy of its own.
    expect(block).not.toContain('Mixed');
  });

  it('E4 overflow: the shipped SliderStepper owns the fixed gutter', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('<SliderStepper');
    // 61-25 (UI-02): the ONE declared style in the region is the readout
    // span's constant — no bespoke geometry, and the shared 46x17 value box
    // and fixed label column still own the gutter.
    expect(countOf(block, 'style=')).toBe(1);
    expect(block).toContain('style={ANCHOR_WIDTH_READOUT_STYLE}');
    expect(block).not.toContain('width:');
  });

  it('E4 long-text: the label is constant and the readout is numeric', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('label="Vertex size"');
    expect(block).toContain('ariaLabel="Vertex size"');
    expect(block).toContain('`→ ${anchorWidthEffectivePx(reading.value, anchorWidthReading.value)} px`');
  });

  it('is NOT an appearance-field registry entry and its bare block stays inside the component body', () => {
    // The registry is the appearance field list; the width factor is not one of
    // its params (it belongs to the anchors, not to `params`).
    expect(WATERCOLOR_SETTINGS_FIELDS.map((field) => field.key)).not.toContain('anchorWidth');
    // quick 261111-vg4: the Paint in-map gate is gone, so the FIRST bare
    // `stroke-settings-anchor-width` occurrence must be the COMPONENT body —
    // the two mounts wrap it under their own testids.
    const declarationAt = dialogSource.indexOf('function AnchorWidthControl(');
    const blockAt = dialogSource.indexOf(BLOCK_START);
    expect(declarationAt).toBeGreaterThan(-1);
    expect(blockAt).toBeGreaterThan(declarationAt);
    // The block commits through the anchor seam, never the appearance patch.
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('bundle.applyAnchorWidths?.(');
    expect(block).not.toContain('buildAppearancePatch');
    expect(block).not.toContain('readNumericField');
  });

  // ── 61-19 (G-5): the inert state must state WHY it is inert ─────────

  it('61-19 inert: no open path edit reads empty and one caption span serves both reasons', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(block).toContain('disabled={anchorWidthEmpty}');
    const emptyBranch = regionOf(dialogSource, '{anchorWidthEmpty ? (', ') : null}');
    // The span references the constant by NAME (the value is asserted in the
    // inert-cause case below); the shipped empty copy stays in the same span.
    expect(emptyBranch).toContain('ANCHOR_WIDTH_NO_EDIT_REASON');
    expect(emptyBranch).toContain('Select anchors on the canvas to set their size.');
  });

  it('61-19 inert cause: the reading is shadowed by the resolved target, never guessed', () => {
    expect(dialogSource).toContain('resolveAnchorWidthTarget({');
    expect(dialogSource).toContain('pathEditMutationId: pathEditMutationId.value');
    expect(dialogSource).toContain('anchorWidthTarget === null');
    expect(dialogSource).toContain('ANCHOR_WIDTH_EMPTY_READING');
    expect(dialogSource).toContain('readAnchorWidthReading(');
    // The two model constants are the ones the block branches on.
    expect(ANCHOR_WIDTH_EMPTY_READING).toEqual({
      value: AQUARELLE_ANCHOR_WIDTH_DEFAULT,
      mixed: false,
      count: 0,
    });
    expect(ANCHOR_WIDTH_NO_EDIT_REASON).toBe('Open Edit path on this stroke to set vertex sizes.');
  });

  it('61-19 live: the shipped commit call and clamp are untouched, and no local writer exists', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    // 61-27 (IN-03): the shipped call keeps its ONE commit seam and its
    // patch helper; the continuation now consumes the result. Repointed from
    // the bare `void bundle.applyAnchorWidths?.(` literal, never dropped.
    expect(block).toContain('void Promise.resolve(bundle.applyAnchorWidths?.(');
    expect(block).toContain('anchorWidthPatchValue(value)');
    expect(block).not.toContain('beginAquarellePathEdit');
  });

  it('61-19 no new surface: one stepper, and the caption testid still precedes its style', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(countOf(block, '<SliderStepper')).toBe(1);
    // 61-25 (UI-02): exactly one style — the declared readout constant.
    expect(countOf(block, 'style=')).toBe(1);
    expect(block).toContain('style={ANCHOR_WIDTH_READOUT_STYLE}');
    // The testid must stay BEFORE the style attribute: the shipped region pin
    // ends at the testid, which is what keeps the block's no-`style=` pin true.
    const caption = regionOf(dialogSource, BLOCK_END, '</span>');
    expect(caption).toContain('style={ANCHOR_WIDTH_CAPTION_STYLE}');
  });
});

// ============================================================
describe('61-31 Curve row (G-20)', () => {
  const BLOCK_START = 'data-testid="stroke-settings-curve-mode-block"';
  const GROUP = 'data-testid="stroke-settings-curve-mode"';

  function curveBlock(): string {
    // Bounded by the NEXT Geometry row (261112-i6d's Corner block), never the
    // Stack section — a later sibling must not leak into this region.
    return regionOf(dialogSource, BLOCK_START, 'data-testid="stroke-settings-corner-block"');
  }

  it('mounts the Curve block for a vector stroke or the pending lazy conversion, when the bundle can commit', () => {
    expect(countOf(dialogSource, BLOCK_START)).toBe(1);
    expect(countOf(dialogSource, GROUP)).toBe(1);
    // The reading is a render-body projection of the hydrated appearances.
    expect(dialogSource).toContain('const curveModeReading = readCurveMode(appearances);');
    // The mount gate: watercolor engine + a selectable curve context (a vector
    // stroke, or quick 261211-gp1's pending lazy conversion) + a commit seam.
    expect(dialogSource).toContain(
      "{engineModule === 'watercolor' && shownCurveMode.available && bundle.applyCurveMode !== undefined ? (",
    );
    // 261112-lq4: the Curve section starts after the Geometry section and
    // before Stack; the Curve row sits INSIDE it, after the one Vertex size
    // mount and before the Corner block — never in the Geometry region.
    const curveAt = dialogSource.indexOf('data-testid="stroke-settings-curve"');
    const anchorWidthAt = dialogSource.indexOf('data-testid="stroke-settings-curve-anchor-width"');
    const blockAt = dialogSource.indexOf(BLOCK_START);
    const cornerAt = dialogSource.indexOf('data-testid="stroke-settings-corner-block"');
    const stackAt = dialogSource.indexOf('data-testid="stroke-settings-stack"');
    expect(curveAt).toBeGreaterThan(-1);
    expect(anchorWidthAt).toBeGreaterThan(curveAt);
    expect(blockAt).toBeGreaterThan(anchorWidthAt);
    expect(cornerAt).toBeGreaterThan(blockAt);
    expect(stackAt).toBeGreaterThan(cornerAt);
    const geometryRegion = regionOf(
      dialogSource,
      'data-testid="stroke-settings-geometry"',
      'data-testid="stroke-settings-curve"',
    );
    expect(geometryRegion).not.toContain(BLOCK_START);
    expect(geometryRegion).not.toContain('data-testid="stroke-settings-corner-block"');
  });

  it('renders one button per model option, lit only for the agreed mode', () => {
    const block = curveBlock();
    expect(block).toContain('CURVE_MODE_OPTIONS.map((option) => {');
    expect(block).toContain('data-testid={`stroke-settings-curve-mode-option-${option.id}`}');
    expect(block).toContain('aria-pressed={active}');
    expect(block).toContain('{option.label}');
    // ONE template test id — the two ids come from the two model options.
    expect(countOf(dialogSource, 'stroke-settings-curve-mode-option-')).toBe(1);
    expect(CURVE_MODE_OPTIONS.map((option) => option.id)).toEqual(['bezier', 'spline']);
    expect(CURVE_MODE_OPTIONS.map((option) => option.label)).toEqual(['Bézier', 'Spline']);
    // The agreed mode is the only lit option; a mixed reading lights none.
    expect(block).toContain(
      'const active = !shownCurveMode.mixed && shownCurveMode.mode === option.mode;',
    );
  });

  it('renders the shipped Mixed caption when the vector strokes disagree', () => {
    const block = curveBlock();
    expect(block).toContain('data-testid="stroke-settings-curve-mode-mixed"');
    expect(block).toContain('style={MIXED_CAPTION_STYLE}');
    expect(block).toMatch(/>\s*Mixed\s*<\/span>/);
    // Mixed means NO lit option — the active expression already refuses it.
    expect(block).toContain('!shownCurveMode.mixed &&');
  });

  it('calls the bundle once for the other mode and never for the active one', () => {
    const block = curveBlock();
    // Pressing the mode the selection already holds writes nothing.
    expect(block).toContain('if (active) return;');
    expect(block).toContain('void bundle.applyCurveMode?.(ids, option.mode);');
    // ONE call site in the whole source.
    expect(countOf(dialogSource, 'bundle.applyCurveMode?.(')).toBe(1);
    // A stroke-level mode: no numeric path and no anchor read can gate it.
    expect(block).not.toContain('readVectorAnchors');
    expect(block).not.toContain('anchorWidth');
    expect(block).not.toContain('readNumericField');
  });
});

// ============================================================
describe('261112-i6d Corner row — the per-vertex round/straight switch', () => {
  const BLOCK_START = 'data-testid="stroke-settings-corner-block"';
  const GROUP = 'data-testid="stroke-settings-corner"';

  function cornerBlock(): string {
    return regionOf(dialogSource, BLOCK_START, 'data-testid="stroke-settings-stack"');
  }

  it('mounts the Corner block inside the Curve tab, after the Curve row', () => {
    expect(countOf(dialogSource, BLOCK_START)).toBe(1);
    expect(countOf(dialogSource, GROUP)).toBe(1);
    // The reading shares the ONE path-edit target and anchor selection.
    expect(dialogSource).toContain(
      'const cornerReading = anchorWidthTarget === null || selectedVectorAnchors === null',
    );
    expect(dialogSource).toContain('{cornerAvailable ? (');
    // The gate also requires a REAL anchor selection — the block disappears
    // when no vertex is selected.
    expect(dialogSource).toContain('&& cornerReading.count > 0');
    // 261112-lq4: inside the Curve tab, after the Curve row and before Stack.
    const curveSectionAt = dialogSource.indexOf('data-testid="stroke-settings-curve"');
    const curveAt = dialogSource.indexOf('data-testid="stroke-settings-curve-mode-block"');
    const blockAt = dialogSource.indexOf(BLOCK_START);
    const stackAt = dialogSource.indexOf('data-testid="stroke-settings-stack"');
    expect(curveSectionAt).toBeGreaterThan(-1);
    expect(curveAt).toBeGreaterThan(curveSectionAt);
    expect(blockAt).toBeGreaterThan(curveAt);
    expect(stackAt).toBeGreaterThan(blockAt);
  });

  it('renders one button per corner option, lit only for the agreed state', () => {
    const block = cornerBlock();
    expect(block).toContain('ANCHOR_CORNER_OPTIONS.map((option) => {');
    expect(block).toContain('data-testid={`stroke-settings-corner-option-${option.id}`}');
    expect(block).toContain('aria-pressed={active}');
    // ONE template test id — the two ids come from the two model options.
    expect(countOf(dialogSource, 'stroke-settings-corner-option-')).toBe(1);
    expect(ANCHOR_CORNER_OPTIONS.map((option) => option.id)).toEqual(['round', 'straight']);
    expect(ANCHOR_CORNER_OPTIONS.map((option) => option.label)).toEqual(['Round', 'Straight']);
    expect(block).toContain(
      'const active = !cornerReading.mixed && cornerReading.state === option.state;',
    );
  });

  it('states the empty-selection reason instead of writing an inert value', () => {
    const block = cornerBlock();
    expect(block).toContain('disabled={cornerReading.count === 0}');
    expect(block).toContain('data-testid="stroke-settings-corner-caption"');
    expect(block).toContain('ANCHOR_CORNER_NO_EDIT_REASON');
    expect(block).toContain("'Select vertices on the canvas to set their corner.'");
  });

  it('calls the bundle once for the other state and never for the active one', () => {
    const block = cornerBlock();
    // Pressing the state the selection already holds writes nothing.
    expect(block).toContain('if (active) return;');
    expect(block).toContain('bundle.applyAnchorCorners?.(ids, option.state)');
    expect(countOf(dialogSource, 'bundle.applyAnchorCorners?.(')).toBe(1);
    // A refused commit publishes the ONE fixed line.
    expect(block).toContain('bundle.publishRefusal?.(ANCHOR_CORNER_COMMIT_REFUSED_MESSAGE)');
  });
});

describe('61-22 G-11 — the Anchor width control in the Curve tab', () => {
  const CURVE_WRAPPER = 'data-testid="stroke-settings-curve-anchor-width"';
  const BLOCK_START = 'data-testid="stroke-settings-anchor-width"';
  const BLOCK_END = 'data-testid="stroke-settings-anchor-width-caption"';
  const MOUNT_GATE = '{anchorWidthVisible && anchorWidthSizeReading !== null ? (';

  it('mounts the ONE control inside the Curve tab behind anchorWidthVisible', () => {
    // ONE conditional wrapper: an invisible control leaves no empty node.
    expect(countOf(dialogSource, CURVE_WRAPPER)).toBe(1);
    // 261112-lq4: the list and Geometry wrappers are gone — the sheet has
    // exactly one Anchor width mount, inside the Curve tab.
    expect(dialogSource).not.toContain('data-testid="stroke-settings-list-anchor-width"');
    expect(dialogSource).not.toContain('data-testid="stroke-settings-geometry-anchor-width"');
    expect(countOf(dialogSource, MOUNT_GATE)).toBe(1);
    // The gate also requires a REAL anchor selection, so the block
    // disappears — never mounts inert — when no vertex is selected.
    expect(countOf(
      dialogSource,
      'const anchorWidthVisible = anchorWidthAvailable',
    )).toBe(1);
    expect(dialogSource).toContain('&& anchorWidthReading.count > 0;');
    // Ordered inside the Curve section: after its opening and before the
    // Curve row (the sibling that follows it).
    const curveAt = dialogSource.indexOf('data-testid="stroke-settings-curve"');
    const mountAt = dialogSource.indexOf(CURVE_WRAPPER);
    const blockAt = dialogSource.indexOf('data-testid="stroke-settings-curve-mode-block"');
    expect(curveAt).toBeGreaterThan(-1);
    expect(mountAt).toBeGreaterThan(curveAt);
    expect(blockAt).toBeGreaterThan(mountAt);
    // The wrapper carries the component's whole input surface.
    const mount = regionOf(dialogSource, CURVE_WRAPPER, 'data-testid="stroke-settings-curve-mode-block"');
    expect(mount).toContain('<AnchorWidthControl');
    expect(mount).toContain('bundle={bundle}');
    expect(mount).toContain('ids={ids}');
    expect(mount).toContain('reading={anchorWidthSizeReading}');
    expect(mount).toContain('anchorWidthReading={anchorWidthReading}');
    expect(mount).toContain('anchorWidthTarget={anchorWidthTarget}');
  });

  it('mounts the ONE component once', () => {
    expect(countOf(dialogSource, '<AnchorWidthControl')).toBe(1);
    expect(countOf(dialogSource, 'function AnchorWidthControl(')).toBe(1);
    // ONE root block: the mount wraps the same component and never
    // re-declares the `stroke-settings-anchor-width` element.
    expect(countOf(dialogSource, '<div data-testid="stroke-settings-anchor-width">')).toBe(1);
  });

  it('keeps every shipped E4 identifier inside the component body', () => {
    const component = regionOf(
      dialogSource,
      'function AnchorWidthControl(',
      'export const MemoizedPhysicsPaintStrokeSettingsDialog',
    );
    expect(component).toContain('const anchorWidthEmpty = anchorWidthReading.count === 0;');
    expect(component).toContain('mixed={anchorWidthReading.mixed}');
    // 61-27 (IN-03): same commit seam, now with its result consumed. Repointed
    // from the bare `void bundle.applyAnchorWidths?.(` literal, never dropped.
    expect(component).toContain('void Promise.resolve(bundle.applyAnchorWidths?.(');
    expect(component).toContain('anchorWidthPatchValue(value)');
    expect(component).toContain(
      '`→ ${anchorWidthEffectivePx(reading.value, anchorWidthReading.value)} px`',
    );
    expect(component).toContain('label="Vertex size"');
    expect(component).toContain('ariaLabel="Vertex size"');
    expect(component).toContain('ANCHOR_WIDTH_CAPTION_STYLE');
    // The shipped region still holds exactly one stepper and no style attribute.
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(countOf(block, '<SliderStepper')).toBe(1);
    // 61-25 (UI-02): exactly one style — the declared readout constant.
    expect(countOf(block, 'style=')).toBe(1);
    expect(block).toContain('style={ANCHOR_WIDTH_READOUT_STYLE}');
  });

  it('declares the component AFTER the mount wrapper', () => {
    const mountAt = dialogSource.indexOf(CURVE_WRAPPER);
    const declarationAt = dialogSource.indexOf('function AnchorWidthControl(');
    expect(mountAt).toBeGreaterThan(-1);
    expect(declarationAt).toBeGreaterThan(mountAt);
    // The E4 region pins resolve the FIRST bare block occurrence — the
    // component body — so it must stay after the mount too.
    expect(dialogSource.indexOf(BLOCK_START)).toBeGreaterThan(declarationAt);
  });

  it('feeds the Curve mount the Size reading of the SAME ids', () => {
    expect(dialogSource).toContain(
      "const anchorWidthSizeField = numericFields.find((field) => field.key === 'size');",
    );
    expect(dialogSource).toContain(
      'const anchorWidthSizeReading = anchorWidthSizeField === undefined',
    );
    expect(dialogSource).toContain('readNumericField(appearances, ids, anchorWidthSizeField)');
    expect(dialogSource).toContain(
      'const anchorWidthVisible = anchorWidthAvailable',
    );
    // No selected vertex, no block.
    expect(dialogSource).toContain('&& anchorWidthReading.count > 0;');
    const mount = regionOf(dialogSource, '{anchorWidthVisible', ') : null}');
    expect(mount).toContain('reading={anchorWidthSizeReading}');
  });
});

// ============================================================
//  quick 261112-lq4 — the FOUR-TAB sheet.
//
//  The 261111-vg4 two-tab sheet (Geometry | Stack) grew the watercolor
//  LIST and the context-gated CURVE tab, and the 261101-jmm list ↔
//  settings view gate is retired outright. One pinned row: List |
//  Geometry | Stack | Curve. The requested tab is session state; an
//  unavailable tab is never rendered and the derivation falls back
//  without writing (a requested Curve returns after a dip).
// ============================================================

describe('quick 261112-lq4 — the four-tab sheet', () => {
  it('pins the tab union to list | geometry | stack | curve and the registry order', () => {
    expect(dialogSource).toContain(
      "type StrokeSettingsTab = 'list' | 'geometry' | 'stack' | 'curve';",
    );
    const registry = regionOf(
      dialogSource,
      'const STROKE_SETTINGS_TABS:',
      '];',
    );
    // The shipped order IS the rendered order — List first, List default.
    const listAt = registry.indexOf("{ key: 'list', label: 'List' }");
    const geometryAt = registry.indexOf("{ key: 'geometry', label: 'Geometry' }");
    const stackAt = registry.indexOf("{ key: 'stack', label: 'Stack' }");
    const curveAt = registry.indexOf("{ key: 'curve', label: 'Curve' }");
    expect(listAt).toBeGreaterThan(-1);
    expect(geometryAt).toBeGreaterThan(listAt);
    expect(stackAt).toBeGreaterThan(geometryAt);
    expect(curveAt).toBeGreaterThan(stackAt);
    expect(registry).not.toContain('paint');
    // Four ENTRY literals (the type annotation's `{ key: StrokeSettingsTab…`
    // carries no quote, so it is not counted).
    expect(countOf(registry, "{ key: '")).toBe(4);
  });

  it('deletes the list ↔ settings view gate root and branch', () => {
    // No header toggle, no view signal, no invalidation law — grep the whole
    // dialog AND the model: the machinery is gone, not merely unrendered.
    expect(dialogSource).not.toContain('stroke-settings-view-toggle');
    expect(dialogSource).not.toContain('settingsViewRef');
    expect(dialogSource).not.toContain('strokeSettingsViewInvalidated');
    expect(modelSource).not.toContain('resolveStrokeSettingsView');
    expect(modelSource).not.toContain('shouldInvalidateStrokeSettingsView');
    expect(modelSource).not.toContain('StrokeSettingsView');
  });

  it('derives the active tab purely: availability, default, fallback', () => {
    // ONE availability predicate; every rendered tab consults it.
    expect(countOf(dialogSource, 'settingsTabAvailable(tab.key)')).toBe(1);
    expect(dialogSource).toContain(
      'if (key === \'list\') return engineModule === \'watercolor\';',
    );
    expect(dialogSource).toContain('if (key === \'stack\') return stackTabAvailable;');
    expect(dialogSource).toContain("if (key === 'curve') return curveTabAvailable;");
    // The watercolor default is List; brush keeps Geometry.
    expect(dialogSource).toContain(
      "const defaultSettingsTab: StrokeSettingsTab = engineModule === 'watercolor'",
    );
    // The fallback is a DERIVATION, never a write: the request stands.
    expect(dialogSource).toContain(
      'const activeSettingsTab: StrokeSettingsTab = settingsTabAvailable(requestedSettingsTab)',
    );
    expect(dialogSource).toContain('    : defaultSettingsTab;');
    // The tab key is session state on a ref — not a signal write per render.
    expect(dialogSource).toContain('const settingsTabRef = useRef<');
  });

  it('leaves no Paint tab, block, color readout, field map or style behind', () => {
    expect(dialogSource).not.toContain('data-testid="stroke-settings-paint"');
    expect(dialogSource).not.toContain('paintTabAvailable');
    expect(dialogSource).not.toContain('selectionHasLift');
    expect(dialogSource).not.toContain('data-testid="stroke-settings-color"');
    expect(dialogSource).not.toContain('segmentedFields');
    expect(dialogSource).not.toContain('hexToRgba');
  });

  it('deletes the segmented type row — the tool dropdown is the one entry point', () => {
    // quick 261112-lq4: the LIST type filter row (Paint | Eraser | All) and
    // its chrome are gone; the `stroke-settings-tool-filter` select is the ONE
    // entry point. 261210-mto: when the bundle carries the routing seam its
    // options enumerate the FULL frame listing (Eraser is offered under the
    // default paint scope); a seam-less bundle keeps the legacy type-filtered
    // derivation byte-identical.
    expect(dialogSource).not.toContain('STROKE_TYPE_FILTERS');
    expect(dialogSource).not.toContain('FILTER_ROW_STYLE');
    expect(dialogSource).not.toContain('FILTER_SEGMENT_STYLE');
    expect(dialogSource).not.toContain('FILTER_SEGMENT_ACTIVE_STYLE');
    expect(dialogSource).not.toContain('data-testid="stroke-settings-filter"');
    expect(dialogSource).not.toContain('stroke-settings-filter-paint');
    // The top-bar setter (which prunes the selection) is never imported or
    // called here — the dialog only READS the shared type filter.
    const selectionImport = regionOf(
      dialogSource,
      'import {\n  aquarelleStrokeSettingsDismissed,',
      "} from './aquarelleStrokeSelection';",
    );
    expect(selectionImport).not.toContain('setAquarelleStrokeTypeFilter');
    expect(dialogSource).not.toContain('setAquarelleStrokeTypeFilter(');
    expect(dialogSource).toContain('aquarelleStrokeTypeFilter.value');
    // 261210-mto: the scope write crosses the OPTIONAL bundle seam — the
    // dialog never calls the selection setter itself.
    expect(dialogSource).toContain('setStrokeTypeFilter?.(');
    expect(dialogSource).toContain('listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined');
    expect(dialogSource).not.toContain('listStrokeToolOptions(typeRows)');
    // Exactly ONE filter entry point survives.
    expect(countOf(dialogSource, 'data-testid="stroke-settings-tool-filter"')).toBe(1);
  });

  it('keeps the surviving Geometry rows and the context-gated Curve section', () => {
    // Geometry carries the seed switch, Opacity and the transform rows. The
    // Anchor width mount, the Curve row and the Corner row moved to Curve.
    expect(dialogSource).toContain('data-testid="stroke-settings-geometry"');
    expect(dialogSource).not.toContain('data-testid="stroke-settings-geometry-anchor-width"');
    expect(dialogSource).toContain('data-testid="stroke-settings-curve"');
    expect(dialogSource).toContain('data-testid="stroke-settings-curve-anchor-width"');
    expect(dialogSource).toContain('data-testid="stroke-settings-curve-mode-block"');
    expect(dialogSource).toContain('data-testid="stroke-settings-corner-block"');
    expect(dialogSource).toContain('data-testid="stroke-settings-stack"');
    // The list body keeps its rows and the merged fine filters.
    expect(dialogSource).toContain('data-testid="stroke-settings-list"');
    expect(dialogSource).toContain('data-testid="stroke-settings-fine-filters"');
  });

  it('deletes the Paint-only model color helpers and keeps the survivors', () => {
    expect(modelSource).not.toContain('buildColorPatch');
    expect(modelSource).not.toContain('readColorField');
    expect(modelSource).not.toContain('NEUTRAL_STROKE_COLOR');
    expect(modelSource).not.toContain('ColorFieldReading');
    // The seams the surviving rows ride stay.
    expect(modelSource).toContain('export function buildAppearancePatch(');
    expect(modelSource).toContain('export function readNumericField(');
    expect(modelSource).toContain('readonly applyCurveMode?');
  });
});

// ============================================================
//  61-25 (UI-02 / UI-05) — the declared typography.
//
//  The `→ n px` readout rendered as a bare string and inherited the sheet's
//  body type; the two explanation strings set no weight. The fix reuses the
//  `BrushResponsePanel` multiplier grammar for the readout and pins both
//  explanations at 600 — the italic red `Mixed` stays the only 400.
// ============================================================

describe('61-25 UI-02/UI-05 — the declared readout and explanation weights', () => {
  const BLOCK_START = 'data-testid="stroke-settings-anchor-width"';
  const BLOCK_END = 'data-testid="stroke-settings-anchor-width-caption"';

  it('renders the readout inside the declared span and nothing beyond the four properties', () => {
    // The span is the `below` slot's only child and carries the SAME template.
    const readout = regionOf(
      dialogSource,
      'data-testid="stroke-settings-anchor-width-readout"',
      '</span>',
    );
    expect(readout).toContain('style={ANCHOR_WIDTH_READOUT_STYLE}');
    expect(readout).toContain(
      '`→ ${anchorWidthEffectivePx(reading.value, anchorWidthReading.value)} px`',
    );
    // Empty still mounts no readout: the null branch stays `undefined`.
    expect(dialogSource).toContain('below={anchorWidthEmpty');
    expect(dialogSource).toContain('? undefined');

    // The constant IS the BrushResponsePanel multiplier grammar — four
    // declared properties, in that order, and nothing else.
    const styleBlock = regionOf(dialogSource, 'const ANCHOR_WIDTH_READOUT_STYLE', '};');
    const keys = [...styleBlock.matchAll(/^\s{2}([A-Za-z]+):/gm)].map((match) => match[1]);
    expect(keys).toEqual(['fontSize', 'fontWeight', 'color', 'fontVariantNumeric']);
    expect(styleBlock).toContain("fontSize: '10px'");
    expect(styleBlock).toContain('fontWeight: 600');
    expect(styleBlock).toContain("color: 'var(--sidebar-text-secondary, #9aa5b1)'");
    expect(styleBlock).toContain("fontVariantNumeric: 'tabular-nums'");
  });

  it('keeps exactly the one declared style in the E4 region, and still no fixed width', () => {
    const block = regionOf(dialogSource, BLOCK_START, BLOCK_END);
    expect(countOf(block, 'style=')).toBe(1);
    expect(block).toContain('style={ANCHOR_WIDTH_READOUT_STYLE}');
    expect(block).not.toContain('width:');
  });

  it('sets both explanation strings at 600 — the italic red Mixed stays the only 400', () => {
    const captionStyle = regionOf(dialogSource, 'const ANCHOR_WIDTH_CAPTION_STYLE', '};');
    expect(captionStyle).toContain('fontWeight: 600');
    expect(countOf(captionStyle, 'fontWeight:')).toBe(1);
    // The Mixed caption declares no weight — its italic red 400 is the only
    // light text the sheet keeps.
    const mixedStyle = regionOf(dialogSource, 'const MIXED_CAPTION_STYLE', '};');
    expect(mixedStyle).not.toContain('fontWeight');
    const weights = [...dialogSource.matchAll(/fontWeight:\s*(\d+)/g)].map((match) => match[1]);
    expect(new Set(weights)).toEqual(new Set(['600']));
  });
});

// 261112-n3f UAT: the cache eye and Draft are view preferences of the OPEN
// sheet. Closing it must never strand the committed sheet hidden (the user
// would paint over invisible strokes) and must settle a dirty Draft.
describe('261112-n3f — closing the sheet restores the surface', () => {
  it('resets the cache eye on the open -> closed edge, before the Draft settle', () => {
    const closeEdge = regionOf(
      dialogSource,
      'const wasOpen = wasOpenRef.current;',
      'if (pathEditExitRequested) {',
    );
    expect(closeEdge).toContain('setFrozenCacheVisible(true);');
    expect(closeEdge).toContain('bundle?.settleDraft?.()');
    // The restore precedes the settle: a closed panel never keeps the sheet
    // hidden while the recompute runs.
    expect(closeEdge.indexOf('setFrozenCacheVisible(true);'))
      .toBeLessThan(closeEdge.indexOf('bundle?.settleDraft?.()'));
  });
});

// ============================================================
//  62-02 (D-03 / D-10) — ONE button, two stroke kinds.
//
//  The shipped spline-pointer reads the single selection's curve entry
//  from the Studio bundle and hands it to the ONE gate. An eligible
//  painted click routes to the Studio entry (which fits lazily on
//  click); a vector click keeps the shipped `enterPathEdit` action.
//  The dialog leaf never fits, never reads the record seam and never
//  writes a signal from its render body.
// ============================================================

describe('62-02 painted-curve entry through the shipped spline-pointer', () => {
  it('reads the single selection’s curve entry and hands it to the gate', () => {
    const read = regionOf(
      dialogSource,
      "const curveEntry = selectedMutationId !== null && engineModule === 'watercolor'",
      'const pathEditGate = resolvePathEditGate({',
    );
    expect(read).toContain('bundle?.readCurveEntry?.([selectedMutationId]) ?? null');
    const gate = regionOf(
      dialogSource,
      'const pathEditGate = resolvePathEditGate({',
      'const pathEditGateEnabled = pathEditGate.enabled;',
    );
    expect(gate).toContain('curveEntry,');
    // The vector arm is untouched: the shipped anchor read still decides it.
    expect(gate).toContain('vectorStrokeCount: selectedVectorAnchors !== null ? 1 : 0,');
  });

  it('routes an eligible painted click to the Studio entry before the shipped vector action', () => {
    const button = regionOf(dialogSource, SPLINE_START, SPLINE_END);
    const paintedAt = button.indexOf("if (curveEntry?.kind === 'painted') {");
    const enterAt = button.indexOf('bundle?.enterPaintedCurve?.([target])');
    const vectorAt = button.indexOf('enterPathEdit(String(target));');
    expect(paintedAt).toBeGreaterThan(-1);
    expect(enterAt).toBeGreaterThan(paintedAt);
    expect(vectorAt).toBeGreaterThan(enterAt);
    // 62 CR-01/WR-01: the async entrance is guarded — a rejection must not
    // surface as an unhandled rejection.
    expect(button.slice(enterAt, vectorAt)).toContain('.catch(');
    // One button, one entrance: the leaf never fits and never writes.
    expect(button).not.toContain('beginPaintedCurveSession');
    expect(button).not.toContain('fitVectorPathAnchors');
    expect(button).not.toContain('getRecordedAquarelleStroke');
    expect(countOf(dialogSource, SPLINE_TESTID)).toBe(1);
    // No new lifecycle effect from the entry and no new session import: the
    // entry is a bundle action, exactly like every other commit of this sheet.
    // quick 261130-rvr (UAT fix) owns the third effect (the List scroll).
    expect(countOf(dialogSource, 'useEffect(')).toBe(3);
    expect(dialogSource).toContain(
      "import { enterPathEdit, exitPathEdit, pathEditMutationId, pendingPathEditAnchors, vectorAnchorSelection } from './vectorPathSession';",
    );
  });

  it('declares both optional bundle members and the fixed refusal copy in the model', () => {
    expect(modelSource).toContain(
      'readonly readCurveEntry?: (ids: readonly number[]) => CurveEntryState | null;',
    );
    expect(modelSource).toContain(
      'readonly enterPaintedCurve?: (ids: readonly number[]) => boolean | Promise<boolean>;',
    );
    // The refusal copy is a fixed module constant, never interpolated.
    expect(modelSource).toContain(
      "export const PATH_EDIT_LIFT_DISABLED_REASON = 'Edit path — an eraser stroke cannot be edited';",
    );
    expect(modelSource).toContain(
      'export const PATH_EDIT_DEGENERATE_DISABLED_REASON =',
    );
    const degenerateDeclaration = regionOf(
      modelSource,
      'export const PATH_EDIT_DEGENERATE_DISABLED_REASON =',
      ';',
    );
    expect(degenerateDeclaration).not.toContain('${');
    expect(degenerateDeclaration).not.toContain('`');
  });
});

// 62-UAT: the Curve tab's read-only vertex-colour row.
describe('62-UAT vertex colour row in the Curve tab', () => {
  const COLOR_TESTID = 'data-testid="stroke-settings-anchor-color"';

  it('mounts once, inside the Curve tab after Vertex size, and stays read-only', () => {
    expect(countOf(dialogSource, COLOR_TESTID)).toBe(1);
    const row = regionOf(
      dialogSource,
      COLOR_TESTID,
      'data-testid="stroke-settings-curve-mode-block"',
    );
    expect(row).toContain('data-testid="stroke-settings-anchor-color-swatch"');
    expect(row).toContain('data-testid="stroke-settings-anchor-color-readout"');
    expect(row).toContain('data-testid="stroke-settings-anchor-color-mixed"');
    expect(row).toContain('backgroundColor: anchorColorReading.color');
    // Read-only: the sidebar picker stays the ONE writer, so the row carries
    // no colour input and no commit seam.
    expect(row).not.toContain('<input');
    expect(row).not.toContain('applyAnchorColor');

    // The mount order inside the Curve tab: Vertex size, then Vertex colour,
    // then the Curve row.
    const curveAt = dialogSource.indexOf('data-testid="stroke-settings-curve"');
    const widthAt = dialogSource.indexOf('data-testid="stroke-settings-curve-anchor-width"');
    const colorAt = dialogSource.indexOf(COLOR_TESTID);
    const modeAt = dialogSource.indexOf('data-testid="stroke-settings-curve-mode-block"');
    expect(curveAt).toBeGreaterThan(-1);
    expect(widthAt).toBeGreaterThan(curveAt);
    expect(colorAt).toBeGreaterThan(widthAt);
    expect(modeAt).toBeGreaterThan(colorAt);
  });

  it('reads the effective colour through the model, never the stroke directly', () => {
    expect(modelSource).toContain('export function readAnchorColorReading(');
    expect(dialogSource).toContain('readAnchorColorReading(');
    expect(dialogSource).toContain('selectedStrokeColor');
  });
});

// ============================================================
//  quick 261130-k7o — the third Colors select in the List tab.
//
//  A display-only filter derived from the TIP-filtered rows: its
//  entries are the distinct recorded colours (first-appearance,
//  case-insensitive), its chip paints the EFFECTIVE colour, and
//  it never writes the type filter. Platform note: a native HTML
//  option cannot paint a swatch in a WKWebView menu, so the chip
//  beside the select carries the colour — no custom listbox.
// ============================================================

describe('quick 261130-k7o — the Colors filter in the List tab', () => {
  const COLOR_FILTER_TESTID = 'data-testid="stroke-settings-color-filter"';

  function fineFiltersRegion(): string {
    return regionOf(
      dialogSource,
      'data-testid="stroke-settings-fine-filters"',
      'data-testid="stroke-settings-list-summary"',
    );
  }

  it('mounts the colour control once, after the tip select', () => {
    expect(countOf(dialogSource, '<StrokeColorFilterSelect')).toBe(1);
    const tipAt = dialogSource.indexOf('data-testid="stroke-settings-tip-filter"');
    const colorAt = dialogSource.indexOf('<StrokeColorFilterSelect');
    expect(tipAt).toBeGreaterThan(-1);
    expect(colorAt).toBeGreaterThan(tipAt);
    // The trigger and its popover live in the control's own module: a native
    // <option> cannot paint a swatch in a WKWebView menu.
    expect(countOf(colorSource, COLOR_FILTER_TESTID)).toBe(1);
    expect(countOf(colorSource, 'data-testid="stroke-settings-color-menu"')).toBe(1);
  });

  it('renders only when the rows carry more than one colour (the tip rule)', () => {
    const fine = fineFiltersRegion();
    expect(fine).toContain('{colorOptions.length > 1 ? (');
    expect(fine).toContain('<StrokeColorFilterSelect');
  });

  it('derives options → effective colour → rows, read-only', () => {
    expect(dialogSource).toContain(
      'const strokeColorFilter = aquarelleStrokeColorFilter.value;',
    );
    expect(dialogSource).toContain('const colorOptions = listStrokeColorOptions(tipRows);');
    expect(dialogSource).toContain(
      'const effectiveColor = resolveStrokeColorFilter(strokeColorFilter, colorOptions);',
    );
    expect(dialogSource).toContain('color: effectiveColor');
    // No render-body write: the dialog never CALLS the setter — it only hands
    // it to the control's onSelect.
    expect(countOf(dialogSource, 'setAquarelleStrokeColorFilter(')).toBe(0);
    const fine = fineFiltersRegion();
    expect(fine).toContain('value={effectiveColor}');
    expect(fine).toContain('onSelect={setAquarelleStrokeColorFilter}');
  });

  it('portals the popover out of the transformed dialog root', () => {
    // The dialog root wears a transform, so it is the containing block for a
    // position:fixed child: an in-dialog menu is laid out against the dialog
    // instead of the viewport and lands off-screen. The portal escapes it.
    expect(colorSource).toContain("import { createPortal } from 'preact/compat';");
    expect(colorSource).toContain('createPortal(menu, document.body)');
  });

  it('routes the type filter through the bundle seam and keeps the platform note in the guardrail', () => {
    // 261210-mto: the dialog never calls the type setter directly — the Tool
    // select maps its category to a scope and hands it to the bundle seam.
    expect(dialogSource).toContain('aquarelleStrokeTypeFilter.value');
    expect(dialogSource).not.toContain('setAquarelleStrokeTypeFilter(');
    const fine = fineFiltersRegion();
    expect(fine).toContain('WKWebView');
    // The control is display-only: it never touches the type filter.
    expect(colorSource).not.toContain('aquarelleStrokeTypeFilter');
    // The shipped not-a-color-control pin stays green: the new testid only
    // continues past `color`, never closes it with a quote.
    expect(dialogSource).not.toContain('data-testid="stroke-settings-color"');
  });

  it('imports the colour pair and the model helpers', () => {
    const selectionImport = regionOf(
      dialogSource,
      'import {\n  aquarelleStrokeSettingsDismissed,',
      "} from './aquarelleStrokeSelection';",
    );
    expect(selectionImport).toContain('aquarelleStrokeColorFilter');
    expect(selectionImport).toContain('setAquarelleStrokeColorFilter');
    const modelImport = regionOf(
      dialogSource,
      'import {\n  ALL_STROKES_FILTER_LABEL,',
      "} from './strokeSettingsModel';",
    );
    expect(modelImport).toContain('listStrokeColorOptions,');
    expect(modelImport).toContain('resolveStrokeColorFilter,');
  });
});

// ============================================================
//  quick 261130-rvr — the per-stroke visibility eye in the List
//  tab. A sibling of the row button, between it and the
//  duplicate: it reflects the stroke's hidden state (Eye while
//  visible, EyeOff while hidden, aria-pressed on the hidden
//  state), calls ONLY the bundle's setStrokesHidden with its own
//  id, and never runs a selection setter. Without the capability
//  the button is absent.
// ============================================================

describe('quick 261130-rvr — the per-stroke visibility eye', () => {
  const EYE_START = 'data-testid={`stroke-settings-row-visibility-${stroke.mutationId}`}';
  const EYE_END = 'data-testid={`stroke-settings-row-duplicate-${stroke.mutationId}`}';

  it('mounts one eye per row between the row button and the duplicate', () => {
    // The marker string appears twice: the testid and the class.
    expect(countOf(dialogSource, 'stroke-settings-row-visibility')).toBe(2);
    const rowButton = dialogSource.indexOf(
      'data-testid={`stroke-settings-stroke-${stroke.mutationId}`}',
    );
    const eye = dialogSource.indexOf(EYE_START);
    const duplicate = dialogSource.indexOf(EYE_END);
    expect(rowButton).toBeGreaterThan(-1);
    expect(eye).toBeGreaterThan(rowButton);
    expect(duplicate).toBeGreaterThan(eye);
  });

  it('gates on the bundle capability and calls only setStrokesHidden', () => {
    const destructure = regionOf(
      dialogSource,
      'const deleteStrokes = bundle.deleteStrokes;',
      'const requestedSettingsTab',
    );
    expect(destructure).toContain('const setStrokesHidden = bundle.setStrokesHidden;');
    // The capability gate WRAPS the eye — assert its span, then the body.
    const gate = dialogSource.indexOf('{setStrokesHidden ? (');
    const eyeAt = dialogSource.indexOf(EYE_START);
    expect(gate).toBeGreaterThan(-1);
    expect(gate).toBeLessThan(eyeAt);
    expect(dialogSource.indexOf(') : null}', gate)).toBeGreaterThan(eyeAt);
    const button = regionOf(dialogSource, EYE_START, EYE_END);
    // quick 261130-rvr (UAT fix): the eye covers the WHOLE selection when its
    // row belongs to it (the `actionIds` law), else just that row.
    expect(button).toContain('void setStrokesHidden(actionIds, stroke.hidden !== true);');
    // A press never reaches the selectable row and never touches the selection.
    expect(button).toContain('onPointerDown={(event) => event.stopPropagation()}');
    expect(button).toContain('event.stopPropagation();');
    expect(button).not.toContain('setAquarelleStrokeSelection(');
    expect(button).not.toContain('toggleAquarelleStrokeSelection(');
    expect(button).not.toContain('selectAquarelleStroke(');
  });

  it('reflects the hidden state: aria-pressed, Eye/EyeOff and sentence-case titles', () => {
    const button = regionOf(dialogSource, EYE_START, EYE_END);
    expect(button).toContain('aria-pressed={stroke.hidden === true}');
    expect(button).toContain('<Eye size={15} aria-hidden="true" />');
    expect(button).toContain('<EyeOff size={15} aria-hidden="true" />');
    // The label names the action scope: one stroke's serial, or the whole
    // selection when the pressed row belongs to it.
    expect(button).toContain('`Hide ${actionLabel}`');
    expect(button).toContain('`Show ${actionLabel}`');
    // Sentence case: the shared stylesheet's uppercase base never applies to
    // a title, but no ALL-CAPS copy may sneak in either.
    expect(button).not.toContain('HIDE STROKE');
    expect(button).not.toContain('SHOW STROKE');
  });

  it('marks the row wrapper with is-hidden', () => {
    expect(dialogSource).toContain(
      "`physics-paint-stroke-settings-list-item${selected ? ' is-selected' : ''}${stroke.hidden === true ? ' is-hidden' : ''}`",
    );
  });

  it('adds the eye chrome to the shared chrome, reveal, focus and always-visible lists', () => {
    // The 26x26 chrome rule is shared with the delete/duplicate siblings.
    const chrome = regionOf(
      cssSource,
      '.physics-paint-stroke-settings-list-row-delete,',
      '{',
    );
    expect(chrome).toContain('.physics-paint-stroke-settings-row-visibility');
    // The reveal law covers all three row states.
    const reveal = regionOf(
      cssSource,
      '.physics-paint-stroke-settings-list-item:hover .physics-paint-stroke-settings-list-row-delete,',
      '{',
    );
    expect(reveal).toContain(
      '.physics-paint-stroke-settings-list-item:hover .physics-paint-stroke-settings-row-visibility',
    );
    expect(reveal).toContain(
      '.physics-paint-stroke-settings-list-item:focus-within .physics-paint-stroke-settings-row-visibility',
    );
    expect(reveal).toContain(
      '.physics-paint-stroke-settings-list-item.is-selected .physics-paint-stroke-settings-row-visibility',
    );
    // The focus ring joins the shared list; a hidden row's eye is ALWAYS
    // visible (the row's only handle) and the row body dims.
    expect(cssSource).toContain('.physics-paint-stroke-settings-row-visibility:focus-visible');
    expect(cssSource).toContain(
      '.physics-paint-stroke-settings-list-item.is-hidden .physics-paint-stroke-settings-row-visibility {',
    );
    expect(cssSource).toContain(
      '.physics-paint-stroke-settings-list-item.is-hidden .physics-paint-stroke-settings-list-row {',
    );
    expect(countOf(cssSource, 'physics-paint-stroke-settings-row-visibility')).toBeGreaterThanOrEqual(3);
  });
});

// ============================================================
//  quick 261130-rvr (UAT fix) — the List's follow-up laws: a
//  row action covers the whole selection when its row belongs
//  to it, the serial rides the type line inside the row button
//  (never a fifth card column), and the list scrolls the
//  selected stroke's row into view.
// ============================================================

describe('quick 261130-rvr UAT fix — selection-scoped row actions and the list scroll', () => {
  it('scopes a row action to the whole selection when its row is selected', () => {
    // The law is the canvas Alt+click one: a member row acts on the selection,
    // a non-member row acts alone.
    expect(dialogSource).toContain('const actionIds = selected && selection.size > 1');
    expect(dialogSource).toContain(': [stroke.mutationId];');
    expect(dialogSource).toContain('const actionLabel = actionIds.length > 1');
    expect(dialogSource).toContain('void duplicateStrokes(actionIds);');
    expect(dialogSource).toContain('void deleteStrokes(actionIds);');
  });

  it('keeps the serial on the type line inside the row button', () => {
    // The eye is the card's fourth grid child; the serial must not be a fifth
    // (a fifth child auto-places onto an implicit second row and grows the card).
    const titleAt = dialogSource.indexOf('data-testid="stroke-settings-stroke-title"');
    const serialAt = dialogSource.indexOf('data-testid="stroke-settings-stroke-serial"');
    expect(titleAt).toBeGreaterThan(-1);
    expect(serialAt).toBeGreaterThan(titleAt);
    const titleBlock = regionOf(
      dialogSource,
      'data-testid="stroke-settings-stroke-title"',
      'data-testid={`stroke-settings-row-visibility-${stroke.mutationId}`}',
    );
    expect(titleBlock).toContain('`#${stroke.serial}`');
    expect(countOf(dialogSource, 'stroke-settings-stroke-serial')).toBe(1);
  });

  it('follows the canvas selection with the list scroll', () => {
    // The sidebar StrokeList precedent: one effect keyed on the selection, its
    // newest id resolved inside the list container, `block: 'nearest'` so an
    // already-visible row never moves.
    expect(dialogSource).toContain('const listRef = useRef<HTMLDivElement | null>(null);');
    expect(dialogSource).toContain('ref={listRef}');
    const effect = regionOf(
      dialogSource,
      'const scrollTab = settingsTabRef.current.value;',
      '}, [open, scrollTab, selection]);',
    );
    expect(effect).toContain('if (!open || selection.size === 0) return;');
    expect(effect).toContain('[data-testid="stroke-settings-row-${mutationId}"]');
    expect(effect).toContain("row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });");
  });
});

// ── Behavior harness (the sibling suite's bundle-stub pattern) ─────
//
// The sheet is a Preact leaf; these helpers render it behind the
// proven cursor-hooks runtime and walk the vnode tree by test id.

const hooks = vi.hoisted(() => ({
  refs: new Map<number, { current: unknown }>(),
  cursor: 0,
  effects: [] as Array<() => void | (() => void)>,
  reset() {
    this.refs = new Map();
    this.cursor = 0;
    this.effects = [];
  },
  beginRender() {
    this.cursor = 0;
    this.effects = [];
  },
}));

vi.mock('preact/hooks', () => ({
  useRef: <Value,>(initial: Value) => {
    const index = hooks.cursor++;
    if (!hooks.refs.has(index)) hooks.refs.set(index, { current: initial });
    return hooks.refs.get(index) as { current: Value };
  },
  useCallback: <Fn,>(fn: Fn) => fn,
  // SidebarScrollArea reads state during its render; the harness only needs
  // the initial values and a no-op setter.
  useState: <Value,>(initial: Value | (() => Value)) => [
    typeof initial === 'function' ? (initial as () => Value)() : initial,
    () => {},
  ] as const,
  useEffect: (effect: () => void | (() => void)) => {
    hooks.effects.push(effect);
  },
}));

vi.mock('@preact/signals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@preact/signals')>();
  return {
    ...actual,
    useSignal: <Value,>(value: Value) => actual.signal(value),
  };
});

const windowListeners: Array<(event: unknown) => void> = [];

beforeEach(() => {
  hooks.reset();
  resetStrokeSettingsDialogLayout();
  windowListeners.length = 0;
  (globalThis as unknown as { window: unknown }).window = {
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      if (type === 'keydown') windowListeners.push(listener);
    },
    removeEventListener: (type: string, listener: (event: unknown) => void) => {
      if (type !== 'keydown') return;
      const index = windowListeners.indexOf(listener);
      if (index >= 0) windowListeners.splice(index, 1);
    },
  };
  // The session is module-global: clear the open edit (drops the latch and
  // the anchor selection), the selection and the select mode each case.
  exitPathEdit();
  setScriptSelectMode(false);
  setScriptStrokeSelection([]);
  aquarelleStrokeSettingsDismissed.value = false;
  resetAquarelleStrokeFineFilters();
  // Clear the Draft dirty invariant FIRST — the mode reset refuses while
  // the pixels are dirty (the shipped leave guard).
  setDraftPixelsDirty(false);
  setDraftMode(false);
  setFrozenCacheVisible(true);
  resetFloatingSheetStack();
});

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
  exitPathEdit();
  setScriptSelectMode(false);
  setScriptStrokeSelection([]);
  resetFloatingSheetStack();
});

type AnyVNode = VNode<Record<string, any>>;

function childrenOf(node: unknown): unknown[] {
  if (Array.isArray(node)) return node.flatMap(childrenOf);
  if (!node || typeof node !== 'object') return [];
  const vnode = node as AnyVNode;
  if (typeof vnode.type === 'function') {
    try {
      const rendered = (vnode.type as (props: Record<string, any>) => unknown)(vnode.props);
      return [vnode, ...childrenOf(rendered)];
    } catch {
      return [vnode];
    }
  }
  const children = vnode.props?.children;
  return [vnode, ...childrenOf(children)];
}

/**
 * Expanding a function component outside a real render allocates its refs in
 * the same index space as the dialog. Give every traversal its own stable
 * band, so a lookup can never collide with a render-scoped ref.
 */
const TRAVERSAL_REF_BASE = 1000;

function withTraversalRefs<Value>(run: () => Value): Value {
  const saved = hooks.cursor;
  // quick 261231-lng: a FRESH ref map per traversal — a sub-tree lookup
  // (findByTestId(stepper, …)) expands a different component sequence than a
  // whole-tree lookup, so sharing the band's entries across traversals would
  // hand a component a foreign ref value (the themed SliderStepper reads its
  // rail-width signal through one).
  const savedRefs = hooks.refs;
  hooks.cursor = TRAVERSAL_REF_BASE;
  hooks.refs = new Map();
  try {
    return run();
  } finally {
    hooks.cursor = saved;
    hooks.refs = savedRefs;
  }
}

function findByTestId(tree: unknown, testId: string): AnyVNode | undefined {
  return withTraversalRefs(() => childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId;
  })) as AnyVNode | undefined;
}

function renderDialog(bundle: StrokeSettingsDialogBundle | null | undefined): unknown {
  hooks.beginRender();
  return PhysicsPaintStrokeSettingsDialog({ bundle });
}

function renderDialogTab(
  bundle: StrokeSettingsDialogBundle | null | undefined,
  tab: 'list' | 'geometry' | 'stack' | 'curve',
): unknown {
  const tree = renderDialog(bundle);
  const button = findByTestId(tree, `stroke-settings-tab-${tab}`);
  expect(button, `tab ${tab}`).toBeDefined();
  (button!.props.onClick as () => void)();
  return renderDialog(bundle);
}

/**
 * The painted path-edit bundle: the record classifies the selection as
 * `painted` and carries NO anchors (they wait in the latch), exactly as the
 * Studio resolves it after quick 261211-gp1's write-free entry.
 */
function paintedBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
  const applied: Array<{ ids: number[]; mode: string }> = [];
  const bundle: StrokeSettingsDialogBundle = {
    module: 'watercolor',
    brushMoveActive: false,
    keepOpenOnEmpty: true,
    playFrame: 1,
    canvasSize: { width: 200, height: 120 },
    listStrokes: () => [],
    readAppearance: (ids) => ids.map((id): ScriptStrokeAppearance => ({
      mutationId: id,
      params: { size: 12 },
      color: null,
    })),
    applyAppearance: () => true,
    moveStrokes: () => true,
    transformStrokes: () => true,
    readVectorAnchors: () => null,
    readCurveEntry: () => ({ kind: 'painted', reason: null }),
    applyCurveMode: (ids, mode) => {
      applied.push({ ids: [...ids], mode });
      return true;
    },
    ...overrides,
  };
  return { bundle, applied };
}

function pendingAnchor(x: number, y: number) {
  return { x, y, kind: 'auto' as const };
}

/**
 * The production order: Select entry FIRST (its entry edge clears any open
 * edit), then the painted stroke's Edit path entry stores the latch and
 * opens the edit.
 */
function enterPendingStroke(
  id: number,
  curveMode: 'bezier' | 'spline' = 'spline',
): void {
  setAquarelleSelectMode(true);
  setScriptStrokeSelection([id]);
  enterPathEdit(String(id));
  setPendingPathEditAnchors({
    anchors: [pendingAnchor(0.2, 0.5), pendingAnchor(0.8, 0.5)],
    curveMode,
  });
}


// ============================================================
//  quick 261211-gp1 — the pending Spline in the Curve tab.
//
//  Opening path edit on an anchorless painted stroke is a VIEW
//  entry: the fitted anchors wait in the ONE session latch
//  (`pendingPathEditAnchors`) until the first gesture commits
//  the conversion. This sheet reads the SAME latch, gated by the
//  open edit naming the single selection and the record still
//  classifying as painted, so the Curve tab and Curve row show
//  the Spline the first gesture will mint. The record stays the
//  PRIMARY source: the latch never opens the record-only Vertex
//  rows and never becomes a second commit route (pressing Bézier
//  stays the shipped anchorless no-op).
// ============================================================

describe('quick 261211-gp1 — the pending Spline in the Curve tab', () => {
  // ── Source pins (D-gp1-06) ────────────────────────────────────────

  it('reads the ONE pending latch, gated by the open edit and a still-painted record', () => {
    // The session import carries the latch beside the shipped session actions.
    expect(dialogSource).toContain(
      "import { enterPathEdit, exitPathEdit, pathEditMutationId, pendingPathEditAnchors, vectorAnchorSelection } from './vectorPathSession';",
    );
    const pending = regionOf(
      dialogSource,
      'const pendingCurve = selectedMutationId !== null',
      'const pathEditGate = resolvePathEditGate({',
    );
    // The module gate, the SINGLE selection, the open-edit identity match and
    // the still-painted classification all hold before the latch is read.
    expect(pending).toContain("engineModule === 'watercolor'");
    expect(pending).toContain('pathEditMutationId.value === String(selectedMutationId)');
    expect(pending).toContain("curveEntry?.kind === 'painted'");
    expect(pending).toContain('? pendingPathEditAnchors.value');
    // A null latch yields the same null as an unmatched gate.
    expect(pending).toContain(': null;');
  });

  it('extends the Curve tab to the pending stroke, record readings first', () => {
    // The tab law adds the pending lazy conversion to the vector requirement.
    expect(dialogSource).toContain(
      "const curveTabAvailable = engineModule === 'watercolor'\n    && (selectedVectorAnchors !== null || pendingCurve !== null);",
    );
    // The combined reading: the record reading wins when available; the latch
    // supplies Spline only for the pending stroke.
    const combined = regionOf(
      dialogSource,
      'const shownCurveMode: CurveModeReading = curveModeReading.available',
      '// 261112-i6d: the Corner row reading.',
    );
    expect(combined).toContain(': pendingCurve !== null');
    expect(combined).toContain("{ available: true, mixed: false, mode: pendingCurve.curveMode }");
    expect(combined).toContain(': curveModeReading;');
    // The row mounts, captions and lights through the combined reading only.
    expect(dialogSource).toContain('{shownCurveMode.mixed ? (');
    // The type import makes the combined reading total.
    expect(dialogSource).toContain('type CurveModeReading,');
  });

  it('keeps every record-only reading and commit route untouched', () => {
    // `selectedVectorAnchors` stays a RECORD read — the latch is not consulted.
    const recordRead = regionOf(
      dialogSource,
      'const selectedVectorAnchors = selectedMutationId !== null',
      'const curveEntry = selectedMutationId !== null',
    );
    expect(recordRead).toContain('bundle?.readVectorAnchors?.');
    expect(recordRead).not.toContain('pendingCurve');
    // The Vertex size, Corner and Vertex colour gates stay record-gated.
    expect(dialogSource).toContain(
      "const anchorWidthAvailable = engineModule === 'watercolor'\n    && selectedVectorAnchors !== null\n    && bundle.applyAnchorWidths !== undefined;",
    );
    expect(dialogSource).toContain(
      "const cornerAvailable = engineModule === 'watercolor'\n    && selectedVectorAnchors !== null\n    && cornerReading.count > 0\n    && bundle.applyAnchorCorners !== undefined;",
    );
    expect(dialogSource).toContain(
      'const anchorColorReading = engineModule === \'watercolor\' && selectedVectorAnchors !== null',
    );
    // No record seam and no second commit route: the shipped single call site.
    expect(dialogSource).not.toContain('getRecordedAquarelleStroke');
    expect(dialogSource).not.toContain('beginAquarellePathEdit');
    expect(countOf(dialogSource, 'bundle.applyCurveMode?.(')).toBe(1);
  });

  it('enables the Curve tab and shows Spline for the pending stroke, committing Bézier once', () => {
    enterPendingStroke(7);
    const { bundle, applied } = paintedBundle();

    const tree = renderDialogTab(bundle, 'curve');
    // The tab exists (it was absent while the record had no anchors), and the
    // requested Curve is the active section.
    expect(findByTestId(tree, 'stroke-settings-tab-curve')!.props['aria-selected']).toBe(true);
    // The row mounts from the SAME latch and lights the pending Spline.
    expect(findByTestId(tree, 'stroke-settings-curve-mode-block')).toBeDefined();
    const spline = findByTestId(tree, 'stroke-settings-curve-mode-option-spline');
    const bezier = findByTestId(tree, 'stroke-settings-curve-mode-option-bezier');
    expect(spline, 'spline option').toBeDefined();
    expect(bezier, 'bezier option').toBeDefined();
    expect(spline!.props['aria-pressed']).toBe(true);
    expect(bezier!.props['aria-pressed']).toBe(false);
    // No record reading can claim Mixed here — the pending reading is single.
    expect(findByTestId(tree, 'stroke-settings-curve-mode-mixed')).toBeUndefined();

    // Pressing the other mode routes through the ONE shipped call site; the
    // anchorless record turns it into the shipped no-op downstream.
    (bezier!.props.onClick as () => void)();
    expect(applied).toEqual([{ ids: [7], mode: 'bezier' }]);

    // Every record-only Vertex row stays hidden: the record has no anchors.
    expect(findByTestId(tree, 'stroke-settings-curve-anchor-width')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-corner-block')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-anchor-color')).toBeUndefined();
  });

  it('keeps the Curve tab unavailable when the latch names a different stroke', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    // The open edit targets stroke 99; the latch is real but must not leak
    // into the stroke-7 sheet.
    enterPathEdit('99');
    setPendingPathEditAnchors({
      anchors: [pendingAnchor(0.2, 0.5), pendingAnchor(0.8, 0.5)],
      curveMode: 'spline',
    });
    const { bundle } = paintedBundle();

    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-tab-curve')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-curve-mode-block')).toBeUndefined();
  });

  it('keeps the Curve tab unavailable when no pending conversion waits', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    // The edit is open for the selected stroke, but nothing waits to be
    // written — the record-only law holds.
    enterPathEdit('7');
    const { bundle } = paintedBundle();

    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-tab-curve')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-curve-mode-block')).toBeUndefined();
  });
});

// ============================================================
//  quick 261217-s2u — the List tab's photo-object rows.
//
//  One row per photo placement above the stroke rows: Image icon,
//  label, opacity percent, designated state (aria-pressed + title
//  click releases), and a trash button natively disabled when the
//  bundle has no deletePhotoObject seam. With no photo rows the
//  strokes list is today's list.
// ============================================================

function photoRowFixture(photoId: number, overrides: Partial<PhotoObjectRow> = {}): PhotoObjectRow {
  return {
    photoId,
    label: `Photo ${photoId}`,
    designated: false,
    opacityPercent: 50,
    ...overrides,
  };
}

function strokeRowFixture(mutationId: number) {
  return {
    mutationId,
    pointsPx: [],
    bounds: { x: 0, y: 0, width: 10, height: 10 },
    serial: mutationId,
    stackPosition: 1,
    stackTotal: 1,
    color: '#ff0000',
    kind: 'paint' as const,
    tool: 'brush' as const,
    vector: false,
    vectorDrawn: false,
    brushId: 'wc/round-medium',
    customResponse: false,
  };
}

function testIdsOf(tree: unknown): string[] {
  return withTraversalRefs(() => childrenOf(tree)
    .map((node) => (node as AnyVNode).props?.['data-testid'])
    .filter((id): id is string => typeof id === 'string'));
}

describe('quick 261217-s2u — photo-object rows in the List tab', () => {
  beforeEach(() => {
    // The sheet opens from Select mode (surfaceActive) — the file-level reset
    // clears it before every test.
    setAquarelleSelectMode(true);
  });

  // ── Source pins ──────────────────────────────────────────────────

  it('pins the single row testid, the bundle read and the Image icon import', () => {
    expect(countOf(dialogSource, 'stroke-settings-photo-row-')).toBe(1);
    expect(dialogSource).toContain('const photoRows = bundle.listPhotoObjects?.(bundle.playFrame) ?? [];');
    expect(dialogSource).toContain(
      "import { CopyPlus, Eye, EyeOff, Image, ListChecks, SlidersHorizontal, Spline, SplinePointer, Trash2, X } from 'lucide-preact';",
    );
    // The photo rows render above the stroke rows.
    const summaryAt = dialogSource.indexOf('data-testid="stroke-settings-list-summary"');
    const photoRowAt = dialogSource.indexOf('stroke-settings-photo-row-');
    const strokeRowAt = dialogSource.indexOf('data-testid={`stroke-settings-row-${stroke.mutationId}`}');
    expect(summaryAt).toBeGreaterThan(-1);
    expect(photoRowAt).toBeGreaterThan(summaryAt);
    expect(strokeRowAt).toBeGreaterThan(photoRowAt);
  });

  it('renders one row per photo object above the stroke rows with its icon, label and opacity', () => {
    const rows: readonly PhotoObjectRow[] = [
      photoRowFixture(1, { designated: true, opacityPercent: 80 }),
      photoRowFixture(2, { opacityPercent: 40 }),
    ];
    const { bundle } = paintedBundle({
      listStrokes: () => [strokeRowFixture(7)],
      listPhotoObjects: () => rows,
    });
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-photo-row-1')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-photo-row-2')).toBeDefined();
    const ids = testIdsOf(tree);
    const photoAt = ids.indexOf('stroke-settings-photo-row-1');
    const strokeAt = ids.indexOf('stroke-settings-row-7');
    expect(photoAt).toBeGreaterThan(-1);
    expect(strokeAt).toBeGreaterThan(photoAt);

    // The Image icon sits inside each photo row.
    const row = findByTestId(tree, 'stroke-settings-photo-row-1')!;
    const icon = withTraversalRefs(() => childrenOf(row).find((node) => (node as AnyVNode).type === Image));
    expect(icon, 'Missing lucide Image icon on the photo row').toBeDefined();
    expect((icon as AnyVNode).props['aria-hidden']).toBe('true');

    // The row button carries the label + opacity sentence and the pressed state.
    const selectOne = findByTestId(tree, 'stroke-settings-photo-1')!;
    expect(selectOne.props['aria-label']).toBe('Photo 1, opacity 80%');
    expect(selectOne.props['aria-pressed']).toBe(true);
    expect(String(findByTestId(tree, 'stroke-settings-photo-row-1')!.props.class)).toContain('is-selected');
    const selectTwo = findByTestId(tree, 'stroke-settings-photo-2')!;
    expect(selectTwo.props['aria-label']).toBe('Photo 2, opacity 40%');
    expect(selectTwo.props['aria-pressed']).toBe(false);
    expect(String(findByTestId(tree, 'stroke-settings-photo-row-2')!.props.class)).not.toContain('is-selected');

    const title = findByTestId(tree, 'stroke-settings-photo-title')!;
    const opacity = findByTestId(tree, 'stroke-settings-photo-opacity')!;
    expect(title.props.children).toBe('Photo 1');
    expect(opacity.props.children).toBe('80%');
  });

  it('a row click designates that photo; clicking the designated row releases it (null)', () => {
    const designatePhotoObject = vi.fn();
    const rows: readonly PhotoObjectRow[] = [
      photoRowFixture(1, { designated: true }),
      photoRowFixture(2),
    ];
    const { bundle } = paintedBundle({
      listPhotoObjects: () => rows,
      designatePhotoObject,
    });
    const tree = renderDialog(bundle);

    (findByTestId(tree, 'stroke-settings-photo-2')!.props.onClick as () => void)();
    expect(designatePhotoObject).toHaveBeenLastCalledWith(2);
    (findByTestId(tree, 'stroke-settings-photo-1')!.props.onClick as () => void)();
    expect(designatePhotoObject).toHaveBeenLastCalledWith(null);
    expect(designatePhotoObject).toHaveBeenCalledTimes(2);
  });

  it('the trash button stops propagation and routes deletePhotoObject(photoId)', () => {
    const deletePhotoObject = vi.fn();
    const { bundle } = paintedBundle({
      listPhotoObjects: () => [photoRowFixture(3)],
      deletePhotoObject,
    });
    const tree = renderDialog(bundle);
    const trash = findByTestId(tree, 'stroke-settings-photo-delete-3')!;
    expect(trash.props['aria-label']).toBe('Delete photo placement');
    expect(trash.props.disabled).toBe(false);
    const stopPropagation = vi.fn();
    (trash.props.onClick as (event: { stopPropagation: () => void }) => void)({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(deletePhotoObject).toHaveBeenCalledWith(3);
    const pointerStop = vi.fn();
    (trash.props.onPointerDown as (event: { stopPropagation: () => void }) => void)({ stopPropagation: pointerStop });
    expect(pointerStop).toHaveBeenCalledTimes(1);
  });

  it('natively disables the trash button when deletePhotoObject is absent', () => {
    const { bundle } = paintedBundle({
      listPhotoObjects: () => [photoRowFixture(4)],
    });
    const tree = renderDialog(bundle);
    const trash = findByTestId(tree, 'stroke-settings-photo-delete-4')!;
    expect(trash.props.disabled).toBe(true);
    expect(trash.props['aria-disabled']).toBeUndefined();
    // Clicking a natively disabled trash must be inert.
    const stopPropagation = vi.fn();
    (trash.props.onClick as (event: { stopPropagation: () => void }) => void)({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
  });

  it('with listPhotoObjects absent no photo rows render and the strokes list is unchanged', () => {
    const { bundle } = paintedBundle({ listStrokes: () => [strokeRowFixture(7)] });
    const tree = renderDialog(bundle);
    const ids = testIdsOf(tree);
    expect(ids.some((id) => id.startsWith('stroke-settings-photo-row-'))).toBe(false);
    expect(ids).toContain('stroke-settings-row-7');
  });

  it('with an empty listPhotoObjects list no photo rows render', () => {
    const { bundle } = paintedBundle({ listPhotoObjects: () => [] });
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-photo-row-1')).toBeUndefined();
    expect(testIdsOf(tree).some((id) => id.startsWith('stroke-settings-photo-row-'))).toBe(false);
  });
});

// ============================================================
//  quick 261231-lng — the rack chunk law and themes on the Stroke
//  settings sheet (SPEC §5/§7): the Geometry sliders chunk four
//  per rack-knob row (the paint-seed switch stays outside the
//  rack), and the Stack position and Curve Vertex size controls
//  are lone LED ladder rows.
// ============================================================

describe('quick 261231-lng — Stroke settings rack themes', () => {
  const GEOMETRY_WRAPPER_IDS = [
    'stroke-settings-geometry-opacity',
    'stroke-settings-geometry-x',
    'stroke-settings-geometry-y',
    'stroke-settings-geometry-scale',
    'stroke-settings-geometry-scale-x',
    'stroke-settings-geometry-scale-y',
    'stroke-settings-geometry-rotation',
  ];
  const GEOMETRY_LABELS = ['Opacity', 'X', 'Y', 'Scale', 'Scale X', 'Scale Y', 'Rotation'];
  const ANCHORS = [
    { x: 0, y: 0, kind: 'auto' as const },
    { x: 40, y: 0, kind: 'auto' as const },
  ];

  function findComponent(
    tree: unknown,
    predicate: (props: Record<string, any>) => boolean,
  ): AnyVNode | undefined {
    return withTraversalRefs(() => childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type === 'function' && predicate(vnode.props ?? {});
    })) as AnyVNode | undefined;
  }

  function classTokens(node: unknown): string[] {
    const klass = (node as AnyVNode | undefined)?.props?.class;
    return typeof klass === 'string' ? klass.split(/\s+/).filter(Boolean) : [];
  }

  function withClass(nodes: unknown[], token: string): AnyVNode[] {
    return nodes.filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && classTokens(vnode).includes(token);
    }) as AnyVNode[];
  }

  function rackRowsOf(tree: unknown): AnyVNode[] {
    return withTraversalRefs(() => withClass(
      childrenOf(tree),
      'physics-paint-stroke-settings-rack-row',
    ));
  }

  function cellsOf(container: unknown): AnyVNode[] {
    return withTraversalRefs(() => withClass(childrenOf(container), 'aquarelle-param-cell'));
  }

  function spacersOf(container: unknown): AnyVNode[] {
    return withTraversalRefs(() => withClass(childrenOf(container), 'aquarelle-param-spacer'));
  }

  function cellWrapperIds(rows: AnyVNode[]): string[] {
    return rows.flatMap((row) => cellsOf(row).map((cell) => {
      const wrapper = withTraversalRefs(() => childrenOf(cell).find((node) => {
        const vnode = node as AnyVNode;
        return typeof vnode.type !== 'function'
          && typeof vnode.props?.['data-testid'] === 'string'
          && vnode.props['data-testid'].startsWith('stroke-settings-geometry-');
      })) as AnyVNode | undefined;
      return wrapper?.props['data-testid'] as string;
    }));
  }

  function stepperThemes(scope: unknown): Array<string | undefined> {
    return withTraversalRefs(() => childrenOf(scope)
      .filter((node) => {
        const vnode = node as AnyVNode;
        return typeof vnode.type === 'function' && typeof vnode.props?.theme === 'string';
      })
      .map((node) => (node as AnyVNode).props.theme as string));
  }

  function selectStroke(id = 7): void {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([id]);
  }

  it('brush Geometry renders two rack-knob rows [Opacity, X, Y, Scale] + [Scale X, Scale Y, Rotation]', () => {
    const { bundle } = paintedBundle({
      module: 'brush',
      brushMoveActive: true,
      listStrokes: () => [strokeRowFixture(7)],
    });
    selectStroke();
    const tree = renderDialogTab(bundle, 'geometry');

    const rows = rackRowsOf(tree);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => cellsOf(row).length)).toEqual([4, 3]);
    expect(rows.map((row) => spacersOf(row).length)).toEqual([0, 1]);
    for (const row of rows) {
      const style = row.props.style as Record<string, unknown>;
      expect(style.display).toBe('flex');
      expect(style.flexDirection).toBe('row');
      expect(style.gap).toBe('6px');
      expect(style.alignItems).toBe('stretch');
    }
    const cells = rows.flatMap((row) => cellsOf(row));
    for (const cell of cells) {
      const style = cell.props.style as Record<string, unknown>;
      expect(style.flex).toBe('1 1 0');
      expect(Number.parseFloat(String(style.minWidth))).toBe(0);
      expect(style.display).toBe('flex');
      expect(style.flexDirection).toBe('column');
    }
    const spacer = spacersOf(rows[1]!)[0]!;
    const spacerStyle = spacer.props.style as Record<string, unknown>;
    expect(spacerStyle.flex).toBe('1 1 0');
    expect(Number.parseFloat(String(spacerStyle.minWidth))).toBe(0);
    expect(spacer.props['aria-hidden']).toBe('true');

    expect(cellWrapperIds(rows)).toEqual(GEOMETRY_WRAPPER_IDS);
    expect(stepperThemes(rows)).toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
    ]);
    for (const [index, label] of GEOMETRY_LABELS.entries()) {
      const stepper = findComponent(tree, (props) => props.ariaLabel === label);
      expect(stepper, label).toBeDefined();
      expect(stepper!.props.theme, label).toBe('rack-knob');
      expect(stepper!.props.studioBar, label).toBeUndefined();
      expect(findByTestId(tree, GEOMETRY_WRAPPER_IDS[index]!)).toBeDefined();
    }
    // Brush geometry has no paint-seed switch.
    expect(findByTestId(tree, 'stroke-settings-paint-seed-variation')).toBeUndefined();
  });

  it('watercolor Geometry drops Opacity and chunks [X, Y, Scale, Scale X] + [Scale Y, Rotation]', () => {
    const { bundle } = paintedBundle({
      listStrokes: () => [strokeRowFixture(7)],
    });
    selectStroke();
    const tree = renderDialogTab(bundle, 'geometry');

    const rows = rackRowsOf(tree);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => cellsOf(row).length)).toEqual([4, 2]);
    expect(rows.map((row) => spacersOf(row).length)).toEqual([0, 2]);
    expect(cellWrapperIds(rows)).toEqual([
      'stroke-settings-geometry-x',
      'stroke-settings-geometry-y',
      'stroke-settings-geometry-scale',
      'stroke-settings-geometry-scale-x',
      'stroke-settings-geometry-scale-y',
      'stroke-settings-geometry-rotation',
    ]);
    expect(stepperThemes(rows)).toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
    ]);
    expect(findByTestId(tree, 'stroke-settings-geometry-opacity')).toBeUndefined();
    expect(findComponent(tree, (props) => props.ariaLabel === 'Opacity')).toBeUndefined();

    // The paint-seed switch row stays outside the rack, ahead of the rows.
    const geometry = findByTestId(tree, 'stroke-settings-geometry')!;
    const flat = withTraversalRefs(() => childrenOf(geometry));
    const switchAt = flat.findIndex(
      (node) => (node as AnyVNode).props?.['data-testid'] === 'stroke-settings-paint-seed-variation',
    );
    const firstRowAt = flat.findIndex(
      (node) => typeof (node as AnyVNode).type !== 'function'
        && classTokens(node).includes('physics-paint-stroke-settings-rack-row'),
    );
    expect(switchAt).toBeGreaterThan(-1);
    expect(firstRowAt).toBeGreaterThan(-1);
    expect(switchAt).toBeLessThan(firstRowAt);
    // The switch div is not inside any rack cell.
    const switchInCell = cellsOf(geometry).some(
      (cell) => withTraversalRefs(() => childrenOf(cell)).some(
        (node) => (node as AnyVNode).props?.['data-testid'] === 'stroke-settings-paint-seed-variation',
      ),
    );
    expect(switchInCell).toBe(false);
  });

  it('Stack position is a lone LED ladder row with its wrapper and remount key kept', () => {
    const { bundle } = paintedBundle({
      module: 'brush',
      brushMoveActive: true,
      listStrokes: () => [strokeRowFixture(7)],
      reorderStroke: () => true,
    });
    selectStroke();
    const tree = renderDialogTab(bundle, 'stack');

    const slider = findComponent(tree, (props) => props.ariaLabel === 'Stack position');
    expect(slider).toBeDefined();
    expect(slider!.props.theme).toBe('led-ladder');
    expect(slider!.props.studioBar).toBeUndefined();
    expect(slider!.props.label).toBe('Position (1 = top)');
    expect(slider!.key).toBeDefined();
    expect(rackRowsOf(tree)).toHaveLength(0);

    const wrapper = findByTestId(tree, 'stroke-settings-stack-stepper')!;
    expect(wrapper).toBeDefined();
    expect(findByTestId(wrapper, 'slider-stepper-minus')).toBeDefined();
    expect(findByTestId(wrapper, 'slider-stepper-plus')).toBeDefined();
    expect(findByTestId(wrapper, 'slider-stepper-value')).toBeDefined();
    const root = findByTestId(wrapper, 'slider-stepper')!;
    expect(root.props.class).toContain('slider-stepper-themed-led-ladder');
  });

  it('Curve Vertex size is a lone LED ladder row keeping the below readout', () => {
    const { bundle } = paintedBundle({
      listStrokes: () => [strokeRowFixture(7)],
      readAppearance: (ids) => ids.map((id) => ({
        mutationId: id,
        params: { size: 12 },
        color: null,
        vector: true,
      })),
      readVectorAnchors: () => ANCHORS,
      applyAnchorWidths: () => true,
    });
    selectStroke();
    enterPathEdit('7');
    setVectorAnchorSelection([1]);
    try {
      const tree = renderDialogTab(bundle, 'curve');

      const slider = findComponent(tree, (props) => props.ariaLabel === 'Vertex size');
      expect(slider).toBeDefined();
      expect(slider!.props.theme).toBe('led-ladder');
      expect(slider!.props.studioBar).toBeUndefined();
      expect(slider!.props.label).toBe('Vertex size');
      expect(slider!.props.sliderMax).toBe(AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX);
      expect(slider!.props.precision).toBe(1);
      expect(rackRowsOf(tree)).toHaveLength(0);

      const wrapper = findByTestId(tree, 'stroke-settings-anchor-width')!;
      expect(wrapper).toBeDefined();
      expect(findByTestId(wrapper, 'slider-stepper-minus')).toBeDefined();
      expect(findByTestId(wrapper, 'slider-stepper-plus')).toBeDefined();
      expect(findByTestId(wrapper, 'stroke-settings-anchor-width-readout')).toBeDefined();
      const root = findByTestId(wrapper, 'slider-stepper')!;
      expect(root.props.class).toContain('slider-stepper-themed-led-ladder');
    } finally {
      exitPathEdit();
      clearVectorAnchorSelection();
    }
  });

  it('source pins: the rack helper replaces studioBar, 7 themed geometry cells and 2 lone ladders', () => {
    expect(dialogSource).toContain(
      "import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';",
    );
    expect(dialogSource).toContain('renderStrokeSettingsRackRows(geometryEntries)');
    expect(dialogSource).toContain('class="physics-paint-stroke-settings-rack-row"');
    expect(dialogSource).toContain('class="aquarelle-param-cell"');
    expect(dialogSource).toContain('class="aquarelle-param-spacer"');
    expect(dialogSource.match(/<SliderStepper\b/g) ?? []).toHaveLength(9);
    expect(dialogSource.match(/theme=\{theme\}/g) ?? []).toHaveLength(7);
    expect(dialogSource.match(/theme="led-ladder"/g) ?? []).toHaveLength(2);
    expect(dialogSource.match(/allowOutOfRangeEntry/g) ?? []).toHaveLength(8);
    expect(dialogSource).not.toContain('studioBar');
  });
});
