// ============================================================
//  quick 261024-p5q Task 1 — the Stroke Settings dialog model
//  and its component shell.
//
//  PURE MODEL: the per-engine field registry (locked sets, no
//  erase strength / Spread), mixed reads whose representative is
//  the FIRST-SELECTED stroke (ReadonlySet insertion order), the
//  patch builders (canonical units only), the open/dismissal
//  resolution law, and the view-supplied bundle contract.
//
//  COMPONENT: the dialog shell renders only through
//  resolveStrokeSettingsOpen, dismisses on Escape (unless a field
//  inside the dialog owns the key), keeps a dismissed selection
//  closed until the empty-to-non-empty edge, and commits its Size
//  row through the bundle. The harness mocks preact/hooks with a
//  cursor runtime and keeps the real @preact/signals core (the
//  PhotoReferenceDialog test pattern).
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effect } from '@preact/signals';
import type { VNode } from 'preact';
import { ListChecks } from 'lucide-preact';
import { BRUSH_PRESETS, DEFAULT_CANONICAL_PARAMS } from '@efxlab/efx-watercolor';
import {
  ANCHOR_WIDTH_MAX,
  PAINT_SEED_SALT_PARAM,
  type AquarelleAnchor,
  type AquarelleStroke,
} from '@efxlab/efx-watercolor/payload';
import {
  ALL_COLOR_FILTER_LABEL,
  ALL_STROKES_FILTER_LABEL,
  ALL_TIP_FILTER_LABEL,
  ANCHOR_COLOR_EMPTY_READING,
  ANCHOR_CORNER_EMPTY_READING,
  ANCHOR_CORNER_OPTIONS,
  ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE,
  AQUARELLE_ANCHOR_WIDTH_DEFAULT,
  AQUARELLE_ANCHOR_WIDTH_MAX,
  AQUARELLE_ANCHOR_WIDTH_MIN,
  AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX,
  AQUARELLE_ANCHOR_WIDTH_STEP,
  BRUSH_SETTINGS_FIELDS,
  EMBOSS_FILTER_LABEL,
  PAINT_FILTER_LABEL,
  PATH_EDIT_LABEL,
  PATH_EDIT_MULTI_DISABLED_REASON,
  PATH_EDIT_SINGLE_DISABLED_REASON,
  PHOTO_FILTER_LABEL,
  resolveAnchorWidthTarget,
  resolvePathEditGate,
  resolveStrokeColorFilter,
  shouldExitPathEdit,
  FRESH_STROKE_GEOMETRY_SESSION,
  STROKE_POSITION_RANGE,
  STROKE_ROTATION_RANGE,
  STROKE_SCALE_RANGE,
  WATERCOLOR_SETTINGS_FIELDS,
  anchorWidthEffectivePx,
  anchorWidthPatchValue,
  buildAppearancePatch,
  buildPaintSeedVariationPatch,
  filterStrokeListRows,
  geometryMoveDelta,
  geometryTransform,
  listStrokeColorOptions,
  listStrokeTipOptions,
  listStrokeToolOptions,
  matchesStrokeTypeFilter,
  readAnchorColorReading,
  readAnchorCornerReading,
  readAnchorWidthReading,
  readCurveMode,
  readNumericField,
  readPaintSeedVariation,
  resolveStrokeListRange,
  resolveStrokeSettingsOpen,
  resolveStrokeTipFilter,
  resolveStrokeTipName,
  resolveStrokeToolFilter,
  shouldMarkSawEmpty,
  sortStrokesTopmostFirst,
  strokeListSummary,
  strokeRowFilterValue,
  strokeRowTypeLabel,
  strokeSettingsFields,
  strokeToolFilterLabel,
  strokeToolImpliedTypeFilter,
  strokeToolLabel,
  type PhotoObjectRow,
  type ScriptStrokeAppearance,
  type StrokeSettingsDialogBundle,
  type StrokeSettingsField,
} from './strokeSettingsModel';
import {
  PhysicsPaintStrokeSettingsDialog,
  resetStrokeSettingsDialogLayout,
} from './PhysicsPaintStrokeSettingsDialog';
import {
  draftMode,
  frozenCacheVisible,
  scriptSelectedStrokeIds,
  setDraftMode,
  setDraftPixelsDirty,
  setFrozenCacheVisible,
  setScriptSelectMode,
  setScriptStrokeSelection,
  setStrokeSizePreview,
  strokeSizePreview,
  type SelectableScriptStroke,
} from './scriptStrokeEdition';
import {
  aquarelleStrokeColorFilter,
  aquarelleStrokeSettingsDismissed,
  aquarelleStrokeTipFilter,
  aquarelleStrokeToolFilter,
  aquarelleStrokeTypeFilter,
  cycleAquarelleStrokeTypeFilter,
  resetAquarelleStrokeFineFilters,
  setAquarelleSelectMode,
  setAquarelleStrokeTipFilter,
  setAquarelleStrokeToolFilter,
  setAquarelleStrokeTypeFilter,
} from './aquarelleStrokeSelection';
import { recordAquarelleStroke, resetAquarelleRecordState } from './aquarelleRecordState';
import {
  clearVectorAnchorSelection,
  enterPathEdit,
  exitPathEdit,
  setVectorAnchorSelection,
} from './vectorPathSession';
import { StrokeColorFilterSelect } from './StrokeColorFilterSelect';
import { resetFloatingSheetStack } from './floatingSheetStack';
import type { ScriptStrokeTransform } from './scriptStrokeTransform';

const dialogSource = readFileSync(
  fileURLToPath(new URL('./PhysicsPaintStrokeSettingsDialog.tsx', import.meta.url)),
  'utf8',
);
const modelSource = readFileSync(
  fileURLToPath(new URL('./strokeSettingsModel.ts', import.meta.url)),
  'utf8',
);
const cssSource = readFileSync(
  fileURLToPath(new URL('../physicsPaintStudio.css', import.meta.url)),
  'utf8',
);

// ── Component harness (ref-stable hooks, real signal core) ──────────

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
  // SidebarScrollArea (the app scrollbar) reads state during its render; the
  // harness only needs the initial values and a no-op setter.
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
  setScriptSelectMode(false);
  setScriptStrokeSelection([]);
  // 261029-eur: the dismissal flag and the stroke-type filter are MODULE
  // signals now — an un-reset case would leak into the next one.
  aquarelleStrokeSettingsDismissed.value = false;
  setAquarelleStrokeTypeFilter('all');
  // 261031-euf: the finer filters are module signals too — reset them by the
  // production choke point so no case leaks into the next one.
  resetAquarelleStrokeFineFilters();
  // 261101-mvg: the preview-stroke-size switch is a session signal — reset it
  // so an ON case never leaks its band into the next one.
  setStrokeSizePreview(false);
  // 261101-o2m: the Draft mode and its dirty invariant are session signals —
  // clear the invariant FIRST (the leave guard refuses the mode reset while
  // the pixels are dirty).
  setDraftPixelsDirty(false);
  setDraftMode(false);
  // 261101-o2m (D-02): the cache eye is a session signal too — default visible.
  setFrozenCacheVisible(true);
  // The sheet order is module-global; the Escape gate reads it.
  resetFloatingSheetStack();
});

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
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
 * band, so a lookup can never collide with a render-scoped ref (261024-vga
 * tabs moved the dialog's ref count, which exposed the collision).
 */
const TRAVERSAL_REF_BASE = 1000;

function withTraversalRefs<Value>(run: () => Value): Value {
  const saved = hooks.cursor;
  // quick 261231-lng: a FRESH ref map per traversal — a sub-tree lookup
  // (stackInputValue reads the stepper's own subtree) expands a different
  // component sequence than a whole-tree lookup, so sharing the band's
  // entries across traversals would hand the themed SliderStepper a foreign
  // ref value where it reads its rail-width signal.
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

function findComponent(tree: unknown, predicate: (props: Record<string, any>) => boolean): AnyVNode | undefined {
  return withTraversalRefs(() => childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type === 'function' && predicate(vnode.props ?? {});
  })) as AnyVNode | undefined;
}

function renderDialog(bundle: StrokeSettingsDialogBundle | null | undefined): unknown {
  hooks.beginRender();
  return PhysicsPaintStrokeSettingsDialog({ bundle });
}

/**
 * 261112-lq4: the tab row is ALWAYS up — there is no view gate left to enter.
 * The watercolor default is List (the first render lands there), so this is a
 * plain pass-through kept for the call sites that read as "the sheet body".
 */
function renderSettings(
  bundle: StrokeSettingsDialogBundle | null | undefined,
): unknown {
  return renderDialog(bundle);
}

/** Activate one of the pinned tabs, then re-render from the live signal. */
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
 * 261031-euf: every list row in traversal (DOM) order. Row testids share the
 * `stroke-settings-stroke-` prefix; the row is the only BUTTON wearing it —
 * the dot/type/serial/position/tip/custom metadata are spans.
 */
function strokeRows(tree: unknown): AnyVNode[] {
  return childrenOf(tree).filter((node) => {
    const vnode = node as AnyVNode;
    if (vnode.type !== 'button') return false;
    const testId = vnode.props?.['data-testid'];
    return typeof testId === 'string' && testId.startsWith('stroke-settings-stroke-');
  }) as AnyVNode[];
}

/** quick 261130-k7o: the Colors trigger's visible face. */
function colorTriggerLabel(tree: unknown): unknown {
  const trigger = findByTestId(tree, 'stroke-settings-color-filter');
  if (!trigger) return undefined;
  const label = childrenOf(trigger).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function'
      && vnode.props?.class === 'physics-paint-stroke-settings-color-trigger-label';
  }) as AnyVNode | undefined;
  return label?.props.children;
}

/** The swatch inside the Colors trigger — absent under All colors. */
function colorTriggerSwatch(tree: unknown): AnyVNode | undefined {
  const trigger = findByTestId(tree, 'stroke-settings-color-filter');
  if (!trigger) return undefined;
  return childrenOf(trigger).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function'
      && String(vnode.props?.class ?? '').includes('physics-paint-stroke-settings-list-dot');
  }) as AnyVNode | undefined;
}

function runDialogEffect(): void {
  // 261029-hy2 CR-01/WR-03: the dialog registers TWO effects — the
  // open-transition raise, then the front-gated Escape listener. Run them in
  // order until the keydown handler is installed; the raise must run too, so
  // the sheet is front and the Escape gate lets it consume the key.
  const effects = [...hooks.effects];
  expect(effects.length, 'the dialog registers its effects').toBeGreaterThan(0);
  for (const effect of effects) {
    const before = windowListeners.length;
    effect();
    if (windowListeners.length > before) return;
  }
  expect.fail('the dialog registers its Escape effect');
}

function dispatchEscape(target: unknown): { prevented: boolean; stopped: boolean } {
  let prevented = false;
  let stopped = false;
  const event = {
    key: 'Escape',
    target,
    preventDefault: () => { prevented = true; },
    stopPropagation: () => { stopped = true; },
    // WR-03: a winning handler stops its same-node siblings with
    // stopImmediatePropagation (stopPropagation cannot suppress them).
    stopImmediatePropagation: () => { stopped = true; },
  };
  for (const listener of [...windowListeners]) listener(event);
  return { prevented, stopped };
}

// ── Model fixtures ──────────────────────────────────────────────────

function appearance(
  mutationId: number,
  params: Record<string, number>,
  color: string | null = '#103c65',
): ScriptStrokeAppearance {
  return { mutationId, params, color };
}

function fieldOf(
  fields: readonly StrokeSettingsField[],
  key: string,
): StrokeSettingsField {
  const field = fields.find((candidate) => candidate.key === key);
  expect(field, `missing field ${key}`).toBeDefined();
  return field!;
}

function createBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
  const calls: Array<{ ids: number[]; patch: Record<string, unknown> }> = [];
  const bundle: StrokeSettingsDialogBundle = {
    module: 'brush',
    brushMoveActive: true,
    playFrame: 3,
    canvasSize: { width: 200, height: 120 },
    listStrokes: () => [],
    readAppearance: (ids) => ids.map((id) => appearance(id, {
      size: 12,
      opacity: 100,
      edgeDetail: 50,
      pickup: 0,
      antiAlias: 0,
    })),
    applyAppearance: (ids, patch) => {
      calls.push({ ids: [...ids], patch: patch as Record<string, unknown> });
      return true;
    },
    moveStrokes: () => true,
    transformStrokes: () => true,
    ...overrides,
  };
  return { bundle, calls };
}

function selectableStroke(
  mutationId: number,
  bounds: { x: number; y: number; width: number; height: number },
  kind: 'paint' | 'lift' = 'paint',
): SelectableScriptStroke {
  return {
    mutationId,
    pointsPx: [],
    bounds,
    serial: mutationId,
    stackPosition: 1,
    stackTotal: 1,
    color: '#ff0000',
    kind,
    // 261031-euf: the additive row metadata (defaults; override per test).
    tool: kind === 'lift' ? 'lift' : 'brush',
    // 62-UAT: vector provenance defaults to a hand-painted row.
    vector: false,
    vectorDrawn: false,
    brushId: 'wc/round-medium',
    customResponse: false,
  };
}

/** quick 261024-vga: one stack row with an explicit serial/position/colour. */
function stackStrokeFixture(
  mutationId: number,
  serial: number,
  stackPosition: number,
  stackTotal: number,
  color: string,
): SelectableScriptStroke {
  return {
    mutationId,
    pointsPx: [],
    bounds: { x: mutationId, y: 0, width: 10, height: 10 },
    serial,
    stackPosition,
    stackTotal,
    color,
    kind: 'paint',
    tool: 'brush',
    vector: false,
    vectorDrawn: false,
    brushId: 'wc/round-medium',
    customResponse: false,
  };
}

// ── Pure model ─────────────────────────────────────────────────────

describe('261024-p5q field registry: the locked per-engine sets', () => {
  it('brush exposes size / opacity / shape detail / blending / smoothing only', () => {
    expect(BRUSH_SETTINGS_FIELDS.map((field) => field.key)).toEqual([
      'size',
      'opacity',
      'edgeDetail',
      'pickup',
      'smoothing',
    ]);
    const size = fieldOf(BRUSH_SETTINGS_FIELDS, 'size');
    expect([size.min, size.max, size.step]).toEqual([1, 800, 1]);
    const opacity = fieldOf(BRUSH_SETTINGS_FIELDS, 'opacity');
    expect([opacity.min, opacity.max, opacity.step]).toEqual([10, 100, 1]);
    const detail = fieldOf(BRUSH_SETTINGS_FIELDS, 'edgeDetail');
    expect([detail.min, detail.max]).toEqual([0, 100]);
    const blending = fieldOf(BRUSH_SETTINGS_FIELDS, 'pickup');
    expect([blending.min, blending.max]).toEqual([0, 100]);

    const smoothing = fieldOf(BRUSH_SETTINGS_FIELDS, 'smoothing');
    expect(smoothing.kind).toBe('segmented');
    expect(smoothing.paramKey).toBe('antiAlias');
    expect(smoothing.options?.map((option) => [option.label, option.value])).toEqual([
      ['Off', 0],
      ['Soft', 1],
      ['Med', 2],
      ['High', 3],
    ]);
  });

  it('water color exposes size (1..800) plus the seven 0..100 canonical globals', () => {
    expect(WATERCOLOR_SETTINGS_FIELDS.map((field) => field.key)).toEqual([
      'size',
      'load',
      'water',
      'flow',
      'bleed',
      'edge',
      'granulation',
      'dry',
    ]);
    const size = fieldOf(WATERCOLOR_SETTINGS_FIELDS, 'size');
    expect([size.min, size.max]).toEqual([1, 800]);
    for (const field of WATERCOLOR_SETTINGS_FIELDS) {
      if (field.key === 'size') continue;
      expect([field.key, field.min, field.max]).toEqual([field.key, 0, 100]);
    }
  });

  it('erase strength and Spread are absent from both registries', () => {
    for (const fields of [BRUSH_SETTINGS_FIELDS, WATERCOLOR_SETTINGS_FIELDS]) {
      for (const field of fields) {
        expect(['eraseStrength', 'erase', 'spread', 'Spread']).not.toContain(field.key);
        expect(['eraseStrength', 'erase', 'spread', 'Spread']).not.toContain(field.paramKey);
      }
    }
    expect(strokeSettingsFields('brush')).toBe(BRUSH_SETTINGS_FIELDS);
    expect(strokeSettingsFields('watercolor')).toBe(WATERCOLOR_SETTINGS_FIELDS);
  });
});

describe('261024-p5q field reads: absolute, mixed, first-selected representative', () => {
  it('returns the absolute value when every selected stroke agrees', () => {
    const size = fieldOf(BRUSH_SETTINGS_FIELDS, 'size');
    const rows = [appearance(7, { size: 40 }), appearance(9, { size: 40 })];
    expect(readNumericField(rows, [7, 9], size)).toEqual({ value: 40, mixed: false });
  });

  it('returns mixed with the FIRST-SELECTED value when the selection differs', () => {
    const size = fieldOf(BRUSH_SETTINGS_FIELDS, 'size');
    // Registry order (9, 7, 11) differs from selection order (7, 9, 11).
    const rows = [
      appearance(9, { size: 20 }),
      appearance(7, { size: 40 }),
      appearance(11, { size: 40 }),
    ];
    expect(readNumericField(rows, [7, 9, 11], size)).toEqual({ value: 40, mixed: true });
  });

  it('falls back to the field default for a missing or non-finite key', () => {
    const load = fieldOf(WATERCOLOR_SETTINGS_FIELDS, 'load');
    const rows = [appearance(7, {}), appearance(9, { load: Number.NaN })];
    expect(readNumericField(rows, [7, 9], load)).toEqual({
      value: DEFAULT_CANONICAL_PARAMS.load,
      mixed: false,
    });

    const size = fieldOf(BRUSH_SETTINGS_FIELDS, 'size');
    const brushRows = [appearance(7, {}), appearance(9, { size: 20 })];
    // Brush has no canonical fallback bag — the field minimum is the guard.
    expect(readNumericField(brushRows, [7, 9], size)).toEqual({ value: 1, mixed: true });
  });
});

describe('261024-p5q patch builders: canonical units only', () => {
  it('builds brush and watercolor params patches', () => {
    expect(buildAppearancePatch('brush', 'size', 42)).toEqual({ params: { size: 42 } });
    expect(buildAppearancePatch('watercolor', 'load', 70)).toEqual({ params: { load: 70 } });
    // Water color canonical units never convert to the engine 0..1 band.
    expect(buildAppearancePatch('watercolor', 'size', 24)).toEqual({ params: { size: 24 } });
  });

  it('maps the smoothing segment to antiAlias 0..3', () => {
    expect(buildAppearancePatch('brush', 'smoothing', 2)).toEqual({ params: { antiAlias: 2 } });
  });
});

describe('261024-p5q open resolution and the dismissal edge', () => {
  const base = {
    surfaceActive: true,
    selectionSize: 1,
    dismissed: false,
    sawEmptySinceDismiss: false,
  };

  it('opens only for an active surface with a non-empty, non-dismissed selection', () => {
    expect(resolveStrokeSettingsOpen(base)).toBe(true);
    expect(resolveStrokeSettingsOpen({ ...base, surfaceActive: false })).toBe(false);
    expect(resolveStrokeSettingsOpen({ ...base, selectionSize: 0 })).toBe(false);
    expect(resolveStrokeSettingsOpen({ ...base, dismissed: true })).toBe(false);
  });

  it('reopens a dismissed dialog only after the selection emptied while active', () => {
    expect(resolveStrokeSettingsOpen({
      ...base,
      dismissed: true,
      sawEmptySinceDismiss: true,
    })).toBe(true);
    // A non-empty -> non-empty change with no observed empty edge stays closed.
    expect(resolveStrokeSettingsOpen({
      ...base,
      selectionSize: 2,
      dismissed: true,
      sawEmptySinceDismiss: false,
    })).toBe(false);
    // An inactive surface never opens, even after the edge.
    expect(resolveStrokeSettingsOpen({
      ...base,
      surfaceActive: false,
      dismissed: true,
      sawEmptySinceDismiss: true,
    })).toBe(false);
  });

  it('marks saw-empty only while dismissed, active and empty', () => {
    expect(shouldMarkSawEmpty({ dismissed: true, surfaceActive: true, selectionSize: 0 })).toBe(true);
    expect(shouldMarkSawEmpty({ dismissed: false, surfaceActive: true, selectionSize: 0 })).toBe(false);
    expect(shouldMarkSawEmpty({ dismissed: true, surfaceActive: false, selectionSize: 0 })).toBe(false);
    expect(shouldMarkSawEmpty({ dismissed: true, surfaceActive: true, selectionSize: 1 })).toBe(false);
  });

  it('the bundle contract carries appearance and geometry members as boolean | Promise<boolean>', () => {
    expect(modelSource).toMatch(/applyAppearance\([^)]*\):\s*boolean \| Promise<boolean>/);
    expect(modelSource).toMatch(/moveStrokes\([^)]*\):\s*boolean \| Promise<boolean>/);
    expect(modelSource).toMatch(/transformStrokes\([^)]*\):\s*boolean \| Promise<boolean>/);
  });
});

// ── Dialog component ───────────────────────────────────────────────

describe('261024-p5q dialog shell', () => {
  it('renders its card only through resolveStrokeSettingsOpen', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);

    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-dialog')).toBeDefined();

    // Empty selection closes it.
    setScriptStrokeSelection([]);
    expect(renderDialog(bundle)).toBeNull();

    // An inactive edition surface (Brush Move off) never opens it.
    setScriptStrokeSelection([7]);
    expect(renderDialog({ ...bundle, brushMoveActive: false })).toBeNull();

    // Water color reads the shared select mode as its surface gate.
    const watercolor = { ...bundle, module: 'watercolor' as const, brushMoveActive: false };
    expect(renderDialog(watercolor)).toBeNull();
    setScriptSelectMode(true);
    expect(findByTestId(renderDialog(watercolor), 'stroke-settings-dialog')).toBeDefined();
  });

  it('Escape outside the dialog hides it; an editable field inside owns its own Escape', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    renderDialog(bundle);
    runDialogEffect();

    // A focused value/hex field INSIDE the dialog passes the key through.
    const dialogNode = { closest: () => null };
    const editableInside = {
      closest: (selector: string) => (
        selector === '[data-testid="stroke-settings-dialog"]' ? dialogNode : null
      ),
    };
    const insideTarget = {
      closest: (selector: string) => (
        selector === 'input, textarea, [contenteditable="true"]' ? editableInside : null
      ),
    };
    expect(dispatchEscape(insideTarget)).toEqual({ prevented: false, stopped: false });
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-dialog')).toBeDefined();

    // An outside target dismisses with preventDefault + stopPropagation.
    expect(dispatchEscape({ closest: () => null })).toEqual({ prevented: true, stopped: true });
    expect(renderDialog(bundle)).toBeNull();
  });

  it('a dismissed non-empty selection stays hidden; empty-then-reselect reopens it', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    renderDialog(bundle);
    runDialogEffect();
    dispatchEscape({ closest: () => null });
    expect(renderDialog(bundle)).toBeNull();

    // Non-empty -> non-empty never reopens.
    setScriptStrokeSelection([9]);
    expect(renderDialog(bundle)).toBeNull();

    // The empty edge is observed while the surface is active...
    setScriptStrokeSelection([]);
    expect(renderDialog(bundle)).toBeNull();
    // ...so the next non-empty selection reopens.
    setScriptStrokeSelection([11]);
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-dialog')).toBeDefined();
  });

  it('the close button falls back to the sticky dismissal without closeMoveMode', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    const close = findByTestId(tree, 'stroke-settings-close');
    expect(close).toBeDefined();
    (close!.props.onClick as () => void)();
    expect(renderDialog(bundle)).toBeNull();
  });

  it('the close button LEAVES Move mode when the bundle provides closeMoveMode', () => {
    const closeMoveMode = vi.fn();
    const { bundle } = createBundle({ closeMoveMode });
    setScriptStrokeSelection([7]);
    const close = findByTestId(renderDialog(bundle), 'stroke-settings-close')!;
    (close.props.onClick as () => void)();

    expect(closeMoveMode).toHaveBeenCalledOnce();
    // The Studio flips the surface gate; the sheet then unmounts.
    expect(renderDialog({ ...bundle, brushMoveActive: false })).toBeNull();
    // Re-entering Move re-opens it for the same (non-empty) selection.
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-dialog')).toBeDefined();
  });

  it('Escape also LEAVES Move mode when the bundle provides closeMoveMode', () => {
    const closeMoveMode = vi.fn();
    const { bundle } = createBundle({ closeMoveMode });
    setScriptStrokeSelection([7]);
    renderDialog(bundle);
    runDialogEffect();

    expect(dispatchEscape({ closest: () => null })).toEqual({ prevented: true, stopped: true });
    expect(closeMoveMode).toHaveBeenCalledOnce();
  });

  it('header drag persists across selection changes and dismiss/reopen', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    const header = findByTestId(tree, 'stroke-settings-header');
    expect(header).toBeDefined();
    const preventDefault = vi.fn();
    (header!.props.onPointerDown as (event: unknown) => void)({
      button: 0,
      clientX: 100,
      clientY: 100,
      pointerId: 1,
      preventDefault,
      currentTarget: { setPointerCapture: () => {} },
    });
    (header!.props.onPointerMove as (event: unknown) => void)({ clientX: 130, clientY: 120 });
    expect(preventDefault).toHaveBeenCalledTimes(1);

    const moved = findByTestId(renderDialog(bundle), 'stroke-settings-dialog');
    expect((moved!.props.style as Record<string, unknown>).transform).toBe('translate(30px, 20px)');

    // The layout belongs to the Studio lifecycle, not to one selection.
    setScriptStrokeSelection([9]);
    const kept = findByTestId(renderDialog(bundle), 'stroke-settings-dialog');
    expect((kept!.props.style as Record<string, unknown>).transform).toBe('translate(30px, 20px)');

    // Dismiss, observe the empty edge, reselect: the position survives.
    (findByTestId(renderDialog(bundle), 'stroke-settings-close')!.props.onClick as () => void)();
    setScriptStrokeSelection([]);
    renderDialog(bundle);
    setScriptStrokeSelection([7]);
    const reopened = findByTestId(renderDialog(bundle), 'stroke-settings-dialog');
    expect((reopened!.props.style as Record<string, unknown>).transform).toBe('translate(30px, 20px)');
  });

  it('the Geometry Opacity row is a release-commit SliderStepper that commits one bundle patch for the whole selection', () => {
    const { bundle, calls } = createBundle({
      listStrokes: () => [
        selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 }),
        selectableStroke(9, { x: 0, y: 0, width: 100, height: 100 }),
      ],
    });
    setScriptStrokeSelection([7, 9]);
    const tree = renderDialogTab(bundle, 'geometry');

    const slider = findComponent(tree, (props) => props.ariaLabel === 'Opacity');
    expect(slider).toBeDefined();
    expect(slider!.props.commitOnRelease).toBe(true);
    expect(slider!.props.value).toBe(100);
    expect(slider!.props.min).toBe(10);
    expect(slider!.props.max).toBe(100);
    expect(slider!.props.allowOutOfRangeEntry).toBe(true);

    (slider!.props.onChange as (value: number) => void)(55);
    expect(calls).toEqual([{ ids: [7, 9], patch: { params: { opacity: 55 } } }]);
  });

  it('structural pins: test ids, signal reads, no useState, no appearance-field rows', () => {
    expect(dialogSource).toContain('data-testid="stroke-settings-dialog"');
    expect(dialogSource).toContain('data-testid="stroke-settings-header"');
    expect(dialogSource).toContain('data-testid="stroke-settings-close"');
    // quick 261111-vg4: the Paint field rows are gone, so the template test id
    // that generated them must not linger in the source.
    expect(dialogSource).not.toContain('stroke-settings-${field.key}');
    expect(dialogSource).toContain('scriptSelectedStrokeIds.value');
    expect(dialogSource).not.toContain('useState');
  });
});

// ============================================================
//  261024-p5q Task 2 (quick 261111-vg4 revised) — the dialog's
//  surviving per-stroke appearance row: brush Geometry Opacity.
//  Quick 261111-ucf moved every other paint edit onto the sidebar
//  Paint/Brush tabs and the top bar, so the Paint tab is gone.
// ============================================================

describe('261024-p5q dialog geometry fields', () => {
  it('renders the brush Geometry Opacity row and commits it for the whole selection', () => {
    const { bundle, calls } = createBundle({
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
    });
    setScriptStrokeSelection([7]);
    const tree = renderDialogTab(bundle, 'geometry');

    const opacity = findComponent(tree, (props) => props.ariaLabel === 'Opacity');
    expect(opacity).toBeDefined();
    expect(opacity!.props.commitOnRelease).toBe(true);
    expect(opacity!.props.mixed).toBe(false);
    expect(findByTestId(tree, 'stroke-settings-geometry-opacity')).toBeDefined();

    // An untouched row never writes; one commit writes only that key.
    expect(calls).toEqual([]);
    (opacity!.props.onChange as (value: number) => void)(55);
    expect(calls).toEqual([{ ids: [7], patch: { params: { opacity: 55 } } }]);
  });

  it('renders no Opacity row for water color: Pigment lives in the sidebar', () => {
    const { bundle } = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, {
        size: 20,
        load: 60,
        water: 50,
        flow: 50,
        bleed: 50,
        edge: 50,
        granulation: 50,
        dry: 50,
      })),
    });
    setScriptSelectMode(true);
    setScriptStrokeSelection([7]);
    const geometryTree = renderDialogTab(bundle, 'geometry');
    expect(findComponent(geometryTree, (props) => props.ariaLabel === 'Opacity')).toBeUndefined();
    expect(findByTestId(geometryTree, 'stroke-settings-geometry-opacity')).toBeUndefined();
  });

  it('uses the Document sound header chrome and the app scrollbar', () => {
    expect(dialogSource).toContain('physics-paint-photo-reference-header');
    expect(dialogSource).toContain('physics-paint-photo-reference-close');
    expect(dialogSource).toContain('SlidersHorizontal');
    expect(dialogSource).toContain('SidebarScrollArea');
    expect(dialogSource).toContain('data-testid="stroke-settings-header"');
  });

  it('puts List | Geometry | Stack on ONE pinned tab row, List by default', () => {
    const { bundle } = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      reorderStroke: () => true,
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    const tabRow = findByTestId(tree, 'stroke-settings-tabs')!;
    expect(tabRow).toBeDefined();
    // The sidebar tab chrome, reused verbatim on one row.
    expect(tabRow.props.class).toContain('physics-paint-options-tabs');
    for (const tab of ['list', 'geometry', 'stack']) {
      expect(findByTestId(tree, `stroke-settings-tab-${tab}`), tab).toBeDefined();
    }
    // quick 261111-vg4 / 261112-lq4: no Paint tab, and no Curve without a
    // vector stroke.
    expect(findByTestId(tree, 'stroke-settings-tab-paint')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-curve')).toBeUndefined();

    // 261112-lq4: LIST is the watercolor default — only its content mounts.
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props.class).toContain('active');
    expect(findByTestId(tree, 'stroke-settings-tab-geometry')!.props['aria-selected']).toBe(false);
    expect(findByTestId(tree, 'stroke-settings-tab-stack')!.props['aria-selected']).toBe(false);
    expect(findByTestId(tree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-curve')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-paint')).toBeUndefined();
  });

  it('switches content per tab and mounts no Paint content anywhere', () => {
    const { bundle } = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      readVectorAnchors: () => [],
      applyCurveMode: () => true,
      reorderStroke: () => true,
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    const listTree = renderDialogTab(bundle, 'list');
    expect(findByTestId(listTree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(listTree, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(listTree, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(listTree, 'stroke-settings-curve')).toBeUndefined();

    const stackTree = renderDialogTab(bundle, 'stack');
    expect(findByTestId(stackTree, 'stroke-settings-stack')).toBeDefined();
    expect(findByTestId(stackTree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(stackTree, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(stackTree, 'stroke-settings-paint')).toBeUndefined();

    const geometryTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometryTree, 'stroke-settings-geometry')).toBeDefined();
    expect(findByTestId(geometryTree, 'stroke-settings-paint')).toBeUndefined();
    expect(findByTestId(geometryTree, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(geometryTree, 'stroke-settings-list')).toBeUndefined();

    const curveTree = renderDialogTab(bundle, 'curve');
    expect(findByTestId(curveTree, 'stroke-settings-curve')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-stack')).toBeUndefined();

    // No tab — nor the default list view — carries a Paint surface.
    for (const tree of [listTree, stackTree, geometryTree, curveTree, renderDialog(bundle)]) {
      expect(findByTestId(tree, 'stroke-settings-paint')).toBeUndefined();
      expect(findByTestId(tree, 'stroke-settings-color')).toBeUndefined();
      expect(findByTestId(tree, 'stroke-settings-size')).toBeUndefined();
      expect(findByTestId(tree, 'stroke-settings-smoothing')).toBeUndefined();
    }
  });

  it('adds the Curve tab only for one selected vector stroke and mounts its controls', () => {
    const vectorAppearance = (id: number): ScriptStrokeAppearance => ({
      mutationId: id,
      params: { size: 12 },
      color: null,
      vector: true,
    });
    const curveCapable = (overrides: Partial<StrokeSettingsDialogBundle> = {}) => createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map(vectorAppearance),
      readVectorAnchors: () => [],
      applyCurveMode: () => true,
      applyAnchorCorners: () => true,
      reorderStroke: () => true,
      ...overrides,
    }).bundle;

    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const bundle = curveCapable();

    // Curve is in the row and mounts ONLY its own section.
    const curveTree = renderDialogTab(bundle, 'curve');
    expect(findByTestId(curveTree, 'stroke-settings-curve')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-curve-mode-block')).toBeDefined();
    // The vertex-context rows need a selected vertex — absent here.
    expect(findByTestId(curveTree, 'stroke-settings-curve-anchor-width')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-corner-block')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-stack')).toBeUndefined();

    // A multi-selection drops the tab: the requested Curve falls back to List.
    setScriptStrokeSelection([7, 9]);
    const multiTree = renderDialog(bundle);
    expect(findByTestId(multiTree, 'stroke-settings-tab-curve')).toBeUndefined();
    expect(findByTestId(multiTree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(multiTree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(multiTree, 'stroke-settings-curve')).toBeUndefined();

    // Back to the single vector stroke: the requested Curve RETURNS — the
    // availability fallback is a pure derivation and never wrote the key back.
    setScriptStrokeSelection([7]);
    const returned = renderDialog(bundle);
    expect(findByTestId(returned, 'stroke-settings-tab-curve')!.props['aria-selected']).toBe(true);
    expect(findByTestId(returned, 'stroke-settings-curve')).toBeDefined();

    // A null vector read hides the tab too (no anchors to address).
    const nullRead = curveCapable({ readVectorAnchors: () => null });
    const nullTree = renderDialog(nullRead);
    expect(findByTestId(nullTree, 'stroke-settings-tab-curve')).toBeUndefined();
    expect(findByTestId(nullTree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
  });

  it('omits the Stack tab without a reorder seam and falls back to List', () => {
    const { bundle } = createBundle({
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
    });
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-tab-geometry')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-stack')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-paint')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-curve')).toBeUndefined();

    // Watercolor WITH a reorder seam: Stack is requested and selected.
    const reorderable = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      reorderStroke: () => true,
    }).bundle;
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const stackTree = renderDialogTab(reorderable, 'stack');
    expect(findByTestId(stackTree, 'stroke-settings-stack')).toBeDefined();

    // The same sheet without the seam hides Stack and lands back on List.
    const noSeam = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
    }).bundle;
    const fallback = renderDialog(noSeam);
    expect(findByTestId(fallback, 'stroke-settings-tab-stack')).toBeUndefined();
    expect(findByTestId(fallback, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(fallback, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(fallback, 'stroke-settings-stack')).toBeUndefined();
  });

  it('offers a bottom resize grip for the sheet height', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-resize')).toBeDefined();
    // 261024-vga: layout lives at module scope for the Studio lifecycle.
    expect(dialogSource).toContain('strokeSettingsResizeHeight');
    expect(dialogSource).not.toContain('resizeHeightRef');
    expect(dialogSource).toContain('strokeSettingsDragOffset');
    expect(dialogSource).not.toContain('dragOffsetRef');
    expect(dialogSource).toContain('cursor: \'ns-resize\'');
  });

  it('pins the UAT ranges: size 800, scale 500, position 2000', () => {
    expect(BRUSH_SETTINGS_FIELDS.find((field) => field.key === 'size')!.max).toBe(800);
    expect(WATERCOLOR_SETTINGS_FIELDS.find((field) => field.key === 'size')!.max).toBe(800);
    expect(STROKE_SCALE_RANGE.max).toBe(500);
    expect(STROKE_POSITION_RANGE).toEqual({ min: 0, max: 2000 });
    expect(dialogSource).toContain('max={STROKE_POSITION_RANGE.max}');
  });

  it('lets every dialog slider accept typed values beyond the track range', () => {
    const sliders = dialogSource.match(/<SliderStepper\b/g) ?? [];
    const freeEntry = dialogSource.match(/allowOutOfRangeEntry/g) ?? [];
    // quick 261111-vg4: Geometry Opacity + X/Y/Scale/Scale X/Scale Y/Rotation
    // + the Anchor width control + Stack position.
    expect(sliders).toHaveLength(9);
    expect(freeEntry).toHaveLength(8);
    // `Stack position` is deliberately range-clamped (the adapters clamp
    // anyway), so every other slider bypasses the track range.
    expect(freeEntry).toHaveLength(sliders.length - 1);
  });

  it('structural pins: no paint surface, no picker, no Studio writes, no useState', () => {
    expect(dialogSource).not.toContain('data-testid="stroke-settings-color"');
    expect(dialogSource).not.toContain('data-testid="stroke-settings-color-thumb"');
    expect(dialogSource).not.toContain('RightPanelColorTab');
    expect(dialogSource).not.toContain('useState');
    expect(dialogSource).not.toContain('physicsPaintStudio.css');
    expect(dialogSource).not.toContain('paintStore');
    expect(dialogSource).not.toContain('setScriptStrokeSelection');
    expect(dialogSource).not.toContain('ScriptStrokeEditionPort');
  });
});

// ============================================================
//  261024-p5q Task 3 — the geometry session law. Every control
//  applies the delta from ITS last applied value, a refused
//  commit never advances the baseline, and the session is keyed
//  by the selection Set (membership change re-baselines).
// ============================================================

describe('261024-p5q geometry session and deltas', () => {
  const center = { x: 100, y: 50 };

  it('starts every control at its identity value', () => {
    expect(FRESH_STROKE_GEOMETRY_SESSION).toEqual({
      uniformPct: 100,
      scaleXPct: 100,
      scaleYPct: 100,
      rotationDeg: 0,
    });
    expect([STROKE_SCALE_RANGE.min, STROKE_SCALE_RANGE.max]).toEqual([10, 500]);
    expect(STROKE_POSITION_RANGE).toEqual({ min: 0, max: 2000 });
    expect([STROKE_ROTATION_RANGE.min, STROKE_ROTATION_RANGE.max]).toEqual([-360, 360]);
  });

  it('compounds uniform scale per commit about the selection centre', () => {
    const first = geometryTransform(
      'uniform',
      120,
      FRESH_STROKE_GEOMETRY_SESSION,
      center,
    )!;
    expect(first.transform).toEqual({
      kind: 'scale',
      centerX: 100,
      centerY: 50,
      anchorX: 100,
      anchorY: 50,
      angleRad: 0,
      scaleX: 1.2,
      scaleY: 1.2,
    });
    expect(first.nextSession).toEqual({
      uniformPct: 120,
      scaleXPct: 120,
      scaleYPct: 120,
      rotationDeg: 0,
    });

    const second = geometryTransform('uniform', 90, first.nextSession, center)!;
    expect(second.transform.scaleX).toBeCloseTo(0.75);
    expect(second.transform.scaleY).toBeCloseTo(0.75);
    expect(second.nextSession).toEqual({
      uniformPct: 90,
      scaleXPct: 90,
      scaleYPct: 90,
      rotationDeg: 0,
    });
  });

  it('updates one scale axis without touching the other', () => {
    const x = geometryTransform(
      'scaleX',
      150,
      FRESH_STROKE_GEOMETRY_SESSION,
      center,
    )!;
    expect(x.transform.scaleX).toBe(1.5);
    expect(x.transform.scaleY).toBe(1);
    expect(x.nextSession).toEqual({
      uniformPct: 100,
      scaleXPct: 150,
      scaleYPct: 100,
      rotationDeg: 0,
    });

    const y = geometryTransform('scaleY', 50, x.nextSession, center)!;
    expect(y.transform.scaleX).toBe(1);
    expect(y.transform.scaleY).toBe(0.5);
    expect(y.nextSession).toEqual({
      uniformPct: 100,
      scaleXPct: 150,
      scaleYPct: 50,
      rotationDeg: 0,
    });
  });

  it('applies the rotation delta about the centre', () => {
    const first = geometryTransform(
      'rotation',
      30,
      FRESH_STROKE_GEOMETRY_SESSION,
      center,
    )!;
    expect(first.transform.kind).toBe('rotate');
    expect(first.transform.centerX).toBe(100);
    expect(first.transform.centerY).toBe(50);
    expect(first.transform.angleRad).toBeCloseTo(Math.PI / 6);
    expect([first.transform.scaleX, first.transform.scaleY]).toEqual([1, 1]);

    const second = geometryTransform('rotation', 10, first.nextSession, center)!;
    expect(second.transform.angleRad).toBeCloseTo((-20 * Math.PI) / 180);
    expect(second.nextSession.rotationDeg).toBe(10);
  });

  it('accepts typed values beyond the track ranges and refuses same-value or non-finite input', () => {
    const beyond = geometryTransform(
      'uniform',
      5000,
      FRESH_STROKE_GEOMETRY_SESSION,
      center,
    )!;
    expect(beyond.nextSession.uniformPct).toBe(5000);
    expect(beyond.transform.scaleX).toBe(50);

    const rotation = geometryTransform(
      'rotation',
      400,
      FRESH_STROKE_GEOMETRY_SESSION,
      center,
    )!;
    expect(rotation.nextSession.rotationDeg).toBe(400);

    expect(geometryTransform('uniform', 100, FRESH_STROKE_GEOMETRY_SESSION, center)).toBeNull();
    expect(geometryTransform('rotation', 0, FRESH_STROKE_GEOMETRY_SESSION, center)).toBeNull();
    expect(
      geometryTransform('uniform', Number.NaN, FRESH_STROKE_GEOMETRY_SESSION, center),
    ).toBeNull();
    expect(
      geometryTransform('rotation', Number.POSITIVE_INFINITY, FRESH_STROKE_GEOMETRY_SESSION, center),
    ).toBeNull();
  });

  it('rounds typed X/Y targets to integer pixel deltas and refuses sub-pixel moves', () => {
    expect(geometryMoveDelta({ x: 130, y: 45 }, { x: 100, y: 50 })).toEqual({
      dxPx: 30,
      dyPx: -5,
    });
    expect(geometryMoveDelta({ x: 100.4, y: 49.6 }, { x: 100, y: 50 })).toBeNull();
    expect(geometryMoveDelta({ x: Number.NaN, y: 50 }, { x: 100, y: 50 })).toBeNull();
  });
});

describe('261024-p5q dialog geometry', () => {
  const strokes = [
    // Only stroke 7 is selected in most cells: its centre is (100, 50).
    selectableStroke(7, { x: 80, y: 40, width: 40, height: 20 }),
    selectableStroke(9, { x: 0, y: 0, width: 10, height: 10 }),
  ];

  function geometryBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    const transformCalls: Array<{ ids: number[]; transform: ScriptStrokeTransform }> = [];
    const moveCalls: Array<{ ids: number[]; dx: number; dy: number }> = [];
    const created = createBundle({
      canvasSize: { width: 400, height: 300 },
      listStrokes: () => strokes,
      moveStrokes: (ids, dxPx, dyPx) => {
        moveCalls.push({ ids: [...ids], dx: dxPx, dy: dyPx });
        return true;
      },
      transformStrokes: (ids, transform) => {
        transformCalls.push({ ids: [...ids], transform });
        return true;
      },
      ...overrides,
    });
    return { ...created, transformCalls, moveCalls };
  }

  function geometryRow(tree: unknown, label: string) {
    const row = findComponent(tree, (props) => props.ariaLabel === label);
    expect(row, label).toBeDefined();
    return row!;
  }

  it('renders X / Y / scale / rotation as release-commit free-entry rows', () => {
    const { bundle } = geometryBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    for (const label of ['X', 'Y', 'Scale', 'Scale X', 'Scale Y', 'Rotation']) {
      const row = geometryRow(tree, label);
      expect(row.props.commitOnRelease, label).toBe(true);
      expect(row.props.freeEntry, label).toBe(true);
    }

    // The live selection centre, filtered to the selected ids only.
    expect(geometryRow(tree, 'X').props.value).toBe(100);
    expect(geometryRow(tree, 'Y').props.value).toBe(50);
    expect(geometryRow(tree, 'Scale').props.value).toBe(100);
    expect(geometryRow(tree, 'Scale X').props.value).toBe(100);
    expect(geometryRow(tree, 'Scale Y').props.value).toBe(100);
    expect(geometryRow(tree, 'Rotation').props.value).toBe(0);
    expect(findByTestId(tree, 'stroke-settings-geometry')).toBeDefined();
  });

  it('awaits each transform and advances the session only on a true result', async () => {
    const { bundle, transformCalls } = geometryBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    (geometryRow(tree, 'Scale').props.onChange as (value: number) => void)(120);
    expect(transformCalls).toHaveLength(1);
    expect(transformCalls[0]!.ids).toEqual([7]);
    expect(transformCalls[0]!.transform.scaleX).toBeCloseTo(1.2);
    // The display only moves after the awaited result.
    expect(geometryRow(renderDialog(bundle), 'Scale').props.value).toBe(100);
    await Promise.resolve();
    expect(geometryRow(renderDialog(bundle), 'Scale').props.value).toBe(120);

    (geometryRow(renderDialog(bundle), 'Scale').props.onChange as (value: number) => void)(90);
    expect(transformCalls[1]!.transform.scaleX).toBeCloseTo(0.75);
    await Promise.resolve();
    const compounded = renderDialog(bundle);
    expect(geometryRow(compounded, 'Scale').props.value).toBe(90);
    expect(geometryRow(compounded, 'Scale X').props.value).toBe(90);
    expect(geometryRow(compounded, 'Scale Y').props.value).toBe(90);
  });

  it('keeps the previous session value when the commit is refused', async () => {
    const { bundle } = geometryBundle({ transformStrokes: () => Promise.resolve(false) });
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    (geometryRow(tree, 'Scale').props.onChange as (value: number) => void)(120);
    await Promise.resolve();
    await Promise.resolve();
    expect(geometryRow(renderDialog(bundle), 'Scale').props.value).toBe(100);
  });

  it('re-baselines scale and rotation on a selection membership change', async () => {
    const { bundle } = geometryBundle();
    setScriptStrokeSelection([7]);
    (geometryRow(renderDialog(bundle), 'Scale').props.onChange as (value: number) => void)(120);
    await Promise.resolve();
    (geometryRow(renderDialog(bundle), 'Rotation').props.onChange as (value: number) => void)(30);
    await Promise.resolve();

    const committed = renderDialog(bundle);
    expect(geometryRow(committed, 'Scale').props.value).toBe(120);
    expect(geometryRow(committed, 'Rotation').props.value).toBe(30);

    setScriptStrokeSelection([7, 9]);
    const rebased = renderDialog(bundle);
    expect(geometryRow(rebased, 'Scale').props.value).toBe(100);
    expect(geometryRow(rebased, 'Scale X').props.value).toBe(100);
    expect(geometryRow(rebased, 'Scale Y').props.value).toBe(100);
    expect(geometryRow(rebased, 'Rotation').props.value).toBe(0);
  });

  it('moves by the typed absolute X/Y delta and ignores a no-op target', () => {
    const { bundle, moveCalls } = geometryBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    (geometryRow(tree, 'X').props.onChange as (value: number) => void)(130);
    expect(moveCalls).toEqual([{ ids: [7], dx: 30, dy: 0 }]);

    (geometryRow(renderDialog(bundle), 'Y').props.onChange as (value: number) => void)(50);
    expect(moveCalls).toHaveLength(1);
  });

  it('structural pins: selection-box centre source, no persistent transform record', () => {
    expect(dialogSource).toContain('scriptStrokeSelectionBox');
    expect(dialogSource).toContain('bundle.listStrokes');
    expect(dialogSource).toContain('data-testid="stroke-settings-geometry"');
    expect(dialogSource).not.toContain('localStorage');
    expect(dialogSource).not.toContain('transformRecord');
    expect(modelSource).toContain('geometryTransform');
    expect(modelSource).toContain('geometryMoveDelta');
  });
});

// ============================================================
//  quick 261024-vga Task 1 — the Stack section. One selected
//  stroke, an exact position stepper (1 = topmost, the badge
//  law), Above/Below readouts and Top/Bottom. The bundle's
//  reorderStroke is the whole commit channel; the section owns
//  NO stroke-list state. The ref-held sync nonce re-keys the
//  stepper after every commit so a refused placement remounts
//  the input at the live position, and a last-emitted guard
//  collapses the Enter + blur pair into ONE call.
// ============================================================

describe('261024-vga Stack section: exact paint-order placement', () => {
  // Bottom -> top: serial 11 at position 3, the selected serial 12 at 2,
  // serial 13 at the top. Selection [11] therefore reads 2/3.
  const rows = [
    stackStrokeFixture(11, 12, 2, 3, '#ff0000'),
    stackStrokeFixture(13, 13, 1, 3, '#00ff00'),
    stackStrokeFixture(10, 11, 3, 3, '#0000ff'),
  ];

  function stackBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    const reorderCalls: Array<{ mutationId: number; positionFromTop: number }> = [];
    const created = createBundle({
      listStrokes: () => rows,
      reorderStroke: (mutationId, positionFromTop) => {
        reorderCalls.push({ mutationId, positionFromTop });
        return true;
      },
      ...overrides,
    });
    return { ...created, reorderCalls };
  }

  function stackSlider(tree: unknown) {
    const slider = findComponent(tree, (props) => props.ariaLabel === 'Stack position');
    expect(slider, 'Stack position slider').toBeDefined();
    return slider!;
  }

  /** The mounted readout input INSIDE the Stack row (never another slider's). */
  function stackInputValue(tree: unknown): unknown {
    const stepper = findByTestId(tree, 'stroke-settings-stack-stepper');
    expect(stepper, 'Stack stepper container').toBeDefined();
    const input = findByTestId(stepper!, 'slider-stepper-value');
    expect(input, 'mounted Stack input').toBeDefined();
    return input!.props.value;
  }

  it('renders the Stack tab for BOTH modules and mounts its section only when opened', () => {
    const brush = stackBundle();
    setScriptStrokeSelection([11]);
    const brushTree = renderDialog(brush.bundle);
    expect(findByTestId(brushTree, 'stroke-settings-tab-stack')).toBeDefined();
    expect(findByTestId(brushTree, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(renderDialogTab(brush.bundle, 'stack'), 'stroke-settings-stack')).toBeDefined();

    setScriptSelectMode(true);
    const watercolor = stackBundle({ module: 'watercolor', brushMoveActive: false });
    const watercolorDefault = renderDialogTab(watercolor.bundle, 'geometry');
    expect(findByTestId(watercolorDefault, 'stroke-settings-tab-stack')).toBeDefined();
    expect(findByTestId(watercolorDefault, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(renderDialogTab(watercolor.bundle, 'stack'), 'stroke-settings-stack')).toBeDefined();
  });

  it('is absent when the bundle provides no reorderStroke', () => {
    const { bundle } = createBundle({ listStrokes: () => rows });
    setScriptStrokeSelection([11]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-tab-stack')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack-disabled')).toBeUndefined();
    expect(findComponent(tree, (props) => props.ariaLabel === 'Stack position')).toBeUndefined();
  });

  it('shows the dot, serial, position and both neighbours for one selected stroke', () => {
    const { bundle } = stackBundle();
    setScriptStrokeSelection([11]);
    const tree = renderDialogTab(bundle, 'stack');
    const dot = findByTestId(tree, 'stroke-settings-stack-dot')!;
    expect((dot.props.style as Record<string, unknown>).backgroundColor).toBe('#ff0000');
    expect(findByTestId(tree, 'stroke-settings-stack-serial')!.props.children).toBe('#12');
    expect(findByTestId(tree, 'stroke-settings-stack-position')!.props.children).toBe('2/3');
    expect(findByTestId(tree, 'stroke-settings-stack-above')!.props.children).toBe('Above #13');
    expect(findByTestId(tree, 'stroke-settings-stack-below')!.props.children).toBe('Below #11');
  });

  it('renders an em dash at each stack edge', () => {
    const top = stackBundle();
    setScriptStrokeSelection([13]);
    const topTree = renderDialogTab(top.bundle, 'stack');
    expect(findByTestId(topTree, 'stroke-settings-stack-above')!.props.children).toBe('Above —');
    expect(findByTestId(topTree, 'stroke-settings-stack-below')!.props.children).toBe('Below #12');

    const bottom = stackBundle();
    setScriptStrokeSelection([10]);
    const bottomTree = renderDialogTab(bottom.bundle, 'stack');
    expect(findByTestId(bottomTree, 'stroke-settings-stack-above')!.props.children).toBe('Above #12');
    expect(findByTestId(bottomTree, 'stroke-settings-stack-below')!.props.children).toBe('Below —');
  });

  it('renders the position row as a release-commit free-entry SliderStepper without range bypass', () => {
    const { bundle } = stackBundle();
    setScriptStrokeSelection([11]);
    const slider = stackSlider(renderDialogTab(bundle, 'stack'));
    expect(slider.props.label).toBe('Position (1 = top)');
    expect(slider.props.value).toBe(2);
    expect([slider.props.min, slider.props.max, slider.props.step]).toEqual([1, 3, 1]);
    expect(slider.props.freeEntry).toBe(true);
    expect(slider.props.commitOnRelease).toBe(true);
    // The adapters clamp regardless — the Stack row never bypasses the range.
    expect(slider.props.allowOutOfRangeEntry).toBeUndefined();
    expect(slider.key).toBeDefined();
    // The section is driven by ref-held state only.
    expect(dialogSource).toContain('stackSyncRef');
    expect(dialogSource).toContain('lastStackEmitRef');
    expect(dialogSource).not.toContain('useState');
  });

  it('commits one reorder per gesture and nothing for the current position', async () => {
    const { bundle, reorderCalls } = stackBundle();
    setScriptStrokeSelection([11]);
    const tree = renderDialogTab(bundle, 'stack');

    (stackSlider(tree).props.onChange as (value: number) => void)(1);
    expect(reorderCalls).toEqual([{ mutationId: 11, positionFromTop: 1 }]);

    // Separate gestures by the guard's microtask (models the next user task).
    await Promise.resolve();
    (stackSlider(renderDialog(bundle)).props.onChange as (value: number) => void)(2);
    expect(reorderCalls).toHaveLength(1);

    await Promise.resolve();
    findByTestId(renderDialog(bundle), 'stroke-settings-stack-top')!.props.onClick();
    expect(reorderCalls).toHaveLength(2);
    expect(reorderCalls[1]).toEqual({ mutationId: 11, positionFromTop: 1 });

    await Promise.resolve();
    findByTestId(renderDialog(bundle), 'stroke-settings-stack-bottom')!.props.onClick();
    expect(reorderCalls).toHaveLength(3);
    expect(reorderCalls[2]).toEqual({ mutationId: 11, positionFromTop: 3 });
  });

  it('collapses the Enter + blur pair into ONE call and frees the next gesture', async () => {
    const { bundle, reorderCalls } = stackBundle();
    setScriptStrokeSelection([11]);
    const onChange = stackSlider(renderDialogTab(bundle, 'stack')).props.onChange as (value: number) => void;

    // SliderStepper commits on Enter and then again from the blur it triggers.
    onChange(3);
    onChange(3);
    expect(reorderCalls).toHaveLength(1);

    await Promise.resolve();
    onChange(3);
    expect(reorderCalls).toHaveLength(2);
    await Promise.resolve();
  });

  it('re-keys the position row after a refused commit so the typed value never survives', async () => {
    const calls: number[] = [];
    const refused = stackBundle({
      reorderStroke: (_mutationId, positionFromTop) => {
        calls.push(positionFromTop);
        return false;
      },
    });
    setScriptStrokeSelection([11]);
    const before = stackSlider(renderDialogTab(refused.bundle, 'stack'));
    (before.props.onChange as (value: number) => void)(3);
    expect(calls).toEqual([3]);
    await Promise.resolve();

    const after = renderDialog(refused.bundle);
    const afterSlider = stackSlider(after);
    // Preact remounts a keyed child whose key changed — the ONLY thing that
    // rewrites the input DOM value when the `value` prop is unchanged.
    expect(afterSlider.key).not.toBe(before.key);
    expect(afterSlider.props.value).toBe(2);
    expect(stackInputValue(after)).toBe('2');
  });

  it('re-keys after a void (watercolor) commit too', async () => {
    const calls: number[] = [];
    const voided = stackBundle({
      module: 'watercolor',
      brushMoveActive: false,
      reorderStroke: (_mutationId, positionFromTop) => {
        calls.push(positionFromTop);
      },
    });
    setScriptSelectMode(true);
    setScriptStrokeSelection([11]);
    const before = stackSlider(renderDialogTab(voided.bundle, 'stack'));
    (before.props.onChange as (value: number) => void)(3);
    expect(calls).toEqual([3]);
    await Promise.resolve();

    const after = renderDialog(voided.bundle);
    const afterSlider = stackSlider(after);
    expect(afterSlider.key).not.toBe(before.key);
    expect(afterSlider.props.value).toBe(2);
    expect(stackInputValue(after)).toBe('2');
  });

  it('a same-position commit changes neither the call count nor the slider key', async () => {
    const { bundle, reorderCalls } = stackBundle();
    setScriptStrokeSelection([11]);
    const first = stackSlider(renderDialogTab(bundle, 'stack'));
    (first.props.onChange as (value: number) => void)(2);
    expect(reorderCalls).toHaveLength(0);
    await Promise.resolve();

    const second = stackSlider(renderDialog(bundle));
    expect(second.key).toBe(first.key);
    expect(stackInputValue(renderDialog(bundle))).toBe('2');
  });

  it('disables the section with the hint for a multi-stroke selection', () => {
    const { bundle, reorderCalls } = stackBundle();
    setScriptStrokeSelection([11, 13]);
    const tree = renderDialogTab(bundle, 'stack');
    const hint = findByTestId(tree, 'stroke-settings-stack-disabled')!;
    expect(hint).toBeDefined();
    expect(hint.props.children).toBe('Select one stroke to change stack order');
    expect(findByTestId(tree, 'stroke-settings-stack-top')!.props.disabled).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-stack-bottom')!.props.disabled).toBe(true);
    expect(findComponent(tree, (props) => props.ariaLabel === 'Stack position')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack-serial')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack-stepper')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack-above')).toBeUndefined();
    expect(reorderCalls).toHaveLength(0);
  });

  it('disables the section when the single selected id is absent from the listing', () => {
    const { bundle, reorderCalls } = stackBundle();
    setScriptStrokeSelection([99]);
    const tree = renderDialogTab(bundle, 'stack');
    expect(findByTestId(tree, 'stroke-settings-stack-disabled')).toBeDefined();
    expect(findComponent(tree, (props) => props.ariaLabel === 'Stack position')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-stack-top')!.props.disabled).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-stack-bottom')!.props.disabled).toBe(true);
    expect(reorderCalls).toHaveLength(0);
  });
});

// ============================================================
//  quick 261029-eur Task 3 — keep-open-on-empty, the dialog's
//  All | Eraser | Paint filter row, the fixed two-tab set and
//  the module-level explicit-close law.
// ============================================================

describe('261029-eur keep-open-on-empty open law', () => {
  const base = {
    surfaceActive: true,
    selectionSize: 0,
    dismissed: false,
    sawEmptySinceDismiss: false,
  };

  it('opens an empty selection only when the surface keeps the sheet open', () => {
    expect(resolveStrokeSettingsOpen(base)).toBe(false);
    expect(resolveStrokeSettingsOpen({ ...base, keepOpenOnEmpty: true })).toBe(true);
    // An inactive surface never opens, keep-open or not.
    expect(resolveStrokeSettingsOpen({
      ...base,
      surfaceActive: false,
      keepOpenOnEmpty: true,
    })).toBe(false);
  });

  it('an explicit close still wins under keep-open-on-empty', () => {
    expect(resolveStrokeSettingsOpen({
      ...base,
      dismissed: true,
      keepOpenOnEmpty: true,
    })).toBe(false);
    expect(resolveStrokeSettingsOpen({
      ...base,
      selectionSize: 1,
      dismissed: true,
      keepOpenOnEmpty: true,
    })).toBe(false);
    // The re-arm edge itself is switched OFF (shouldMarkSawEmpty never sets
    // it under keep-open), so the flag can only be cleared by select-mode
    // re-entry — see the dialog component case below.
  });

  it('switches the saw-empty marker OFF under keep-open-on-empty', () => {
    expect(shouldMarkSawEmpty({
      dismissed: true,
      surfaceActive: true,
      selectionSize: 0,
      keepOpenOnEmpty: true,
    })).toBe(false);
    // Brush keeps today's law (no keep-open).
    expect(shouldMarkSawEmpty({
      dismissed: true,
      surfaceActive: true,
      selectionSize: 0,
    })).toBe(true);
  });
});

describe('261029-eur dialog filter row, fixed tab set and open-on-empty', () => {
  function watercolorBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, {
        size: 12,
        load: 50,
        water: 50,
        flow: 50,
        bleed: 50,
        edge: 50,
        granulation: 50,
        dry: 50,
      })),
      ...overrides,
    });
  }

  it('keeps the same tabs under every filter and a selected lift stroke', () => {
    const { bundle } = watercolorBundle({ reorderStroke: () => true });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    // quick 261112-lq4: the watercolor tab set is FIXED at List | Geometry |
    // Stack. Paint, Eraser, All and a selected lift stroke all render it and
    // Paint never appears. The watercolor default stays LIST.
    for (const filter of ['paint', 'lift', 'all'] as const) {
      setAquarelleStrokeTypeFilter(filter);
      const tree = renderSettings(bundle);
      expect(findByTestId(tree, 'stroke-settings-tab-list'), filter).toBeDefined();
      expect(findByTestId(tree, 'stroke-settings-tab-geometry'), filter).toBeDefined();
      expect(findByTestId(tree, 'stroke-settings-tab-stack'), filter).toBeDefined();
      expect(findByTestId(tree, 'stroke-settings-tab-paint'), filter).toBeUndefined();
      expect(
        findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected'],
        filter,
      ).toBe(true);
      expect(findByTestId(tree, 'stroke-settings-paint'), filter).toBeUndefined();
    }

    // A selected LIFT stroke changes nothing either.
    const lift = watercolorBundle({
      listStrokes: () => [selectableStroke(8, { x: 0, y: 0, width: 100, height: 100 }, 'lift')],
      reorderStroke: () => true,
    });
    setAquarelleStrokeTypeFilter('all');
    setScriptStrokeSelection([8]);
    const liftTree = renderSettings(lift.bundle);
    expect(findByTestId(liftTree, 'stroke-settings-tab-list')).toBeDefined();
    expect(findByTestId(liftTree, 'stroke-settings-tab-geometry')).toBeDefined();
    expect(findByTestId(liftTree, 'stroke-settings-tab-stack')).toBeDefined();
    expect(findByTestId(liftTree, 'stroke-settings-tab-paint')).toBeUndefined();
    expect(findByTestId(liftTree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
  });

  it('the close button swallows the header press so its click still fires', () => {
    const { bundle } = watercolorBundle();
    setAquarelleSelectMode(true);
    const close = findByTestId(renderDialog(bundle), 'stroke-settings-close')!;
    let stopped = false;
    (close.props.onPointerDown as (event: { stopPropagation: () => void }) => void)({
      stopPropagation: () => { stopped = true; },
    });
    expect(stopped).toBe(true);
  });

  it('keeps the sheet open on an empty water color selection', () => {
    const { bundle } = watercolorBundle();
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-dialog')).toBeDefined();
    // 261112-lq4: the segmented type row is gone — the tool dropdown is the
    // sheet's one filter entry point.
    expect(findByTestId(tree, 'stroke-settings-fine-filters')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-filter')).toBeUndefined();
    // 261031-euf: the dead caption is replaced by the stroke list. 261112-lq4:
    // the tab row is ALWAYS up and the List tab shows the list body.
    expect(findByTestId(tree, 'stroke-settings-empty')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(strokeRows(tree).length).toBeGreaterThan(0);
    expect(findByTestId(tree, 'stroke-settings-close')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-geometry')).toBeUndefined();

    // Brush still closes on an empty selection (keepOpenOnEmpty is false there).
    setScriptSelectMode(false);
    const brush = createBundle();
    expect(renderDialog(brush.bundle)).toBeNull();
  });

  it('an explicit close writes the module flag and wins until select mode re-enters', () => {
    const { bundle } = watercolorBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-dialog')).toBeDefined();

    (findByTestId(tree, 'stroke-settings-close')!.props.onClick as () => void)();
    expect(aquarelleStrokeSettingsDismissed.value).toBe(true);
    expect(renderDialog(bundle)).toBeNull();

    // Selection changes never re-arm it, not even the empty edge.
    setScriptStrokeSelection([9]);
    expect(renderDialog(bundle)).toBeNull();
    setScriptStrokeSelection([]);
    renderDialog(bundle);
    setScriptStrokeSelection([7, 9]);
    expect(renderDialog(bundle)).toBeNull();

    // Only a genuine off -> on select-mode edge clears the flag.
    setAquarelleSelectMode(false);
    expect(aquarelleStrokeSettingsDismissed.value).toBe(true);
    expect(renderDialog(bundle)).toBeNull();
    setAquarelleSelectMode(true);
    expect(aquarelleStrokeSettingsDismissed.value).toBe(false);
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-dialog')).toBeDefined();
  });

  it('structural pins: no per-instance dismissal ref, module signal read in the body', () => {
    expect(dialogSource).toContain('aquarelleStrokeSettingsDismissed.value');
    expect(dialogSource).toContain('aquarelleStrokeTypeFilter.value');
    expect(dialogSource).not.toContain('dismissedRef');
  });
});

// ============================================================
//  261031-cf9 — the Paint seed variation switch row. The salt
//  lives inside the stroke params, so the row reads ON only when
//  EVERY selected appearance carries a finite non-negative salt;
//  one click writes the flag for the whole selection through the
//  same applyAppearance commit path as the Opacity row.
// ============================================================

describe('261031-cf9 readPaintSeedVariation and its patch builder', () => {
  it('reads ON only when the selection is non-empty and EVERY appearance carries a finite non-negative salt', () => {
    expect(readPaintSeedVariation([])).toBe(false);
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: 0 }),
      appearance(9, { size: 12, [PAINT_SEED_SALT_PARAM]: 4 }),
    ])).toBe(true);

    // Mixed or absent reads OFF.
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: 0 }),
      appearance(9, { size: 12 }),
    ])).toBe(false);

    // Fail-closed on malformed salts.
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: Number.NaN }),
    ])).toBe(false);
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: Number.POSITIVE_INFINITY }),
    ])).toBe(false);
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: -1 }),
    ])).toBe(false);

    // A fractional non-negative salt is still ON (the projection truncates).
    expect(readPaintSeedVariation([
      appearance(7, { size: 12, [PAINT_SEED_SALT_PARAM]: 4.7 }),
    ])).toBe(true);
  });

  it('builds the explicit true/false patch', () => {
    expect(buildPaintSeedVariationPatch(true)).toEqual({ paintSeedVariation: true });
    expect(buildPaintSeedVariationPatch(false)).toEqual({ paintSeedVariation: false });
  });
});

describe('261031-cf9 the Paint seed variation switch row', () => {
  const SALTED_PARAMS = (salt?: number): Record<string, number> => {
    const base = {
      size: 12,
      load: 50,
      water: 50,
      flow: 50,
      bleed: 50,
      edge: 50,
      granulation: 50,
      dry: 50,
    };
    return salt === undefined ? base : { ...base, [PAINT_SEED_SALT_PARAM]: salt };
  };

  function watercolorSwitchBundle(
    appearancesFor: (id: number) => ScriptStrokeAppearance,
    overrides: Partial<StrokeSettingsDialogBundle> = {},
  ) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [
        selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 }),
        selectableStroke(9, { x: 20, y: 20, width: 60, height: 60 }),
      ],
      readAppearance: (ids) => ids.map(appearancesFor),
      ...overrides,
    });
  }

  function switchButton(tree: unknown): AnyVNode {
    const row = findByTestId(tree, 'stroke-settings-paint-seed-variation');
    expect(row, 'paint seed variation row').toBeDefined();
    const button = childrenOf(row).find((node) => (node as AnyVNode).type === 'button');
    expect(button, 'switch button').toBeDefined();
    return button as AnyVNode;
  }

  it('is the FIRST Geometry child on water color, with the shared switch chrome', () => {
    const { bundle } = watercolorSwitchBundle((id) => appearance(id, SALTED_PARAMS()));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7, 9]);
    const tree = renderDialogTab(bundle, 'geometry');

    const row = findByTestId(tree, 'stroke-settings-paint-seed-variation')!;
    expect(row.props.style).toBeUndefined();

    const button = switchButton(tree);
    expect(button.props.type).toBe('button');
    expect(button.props.role).toBe('switch');
    expect(button.props['aria-checked']).toBe('false');
    expect(button.props.class).toContain('physics-paint-script-switch');
    expect(button.props.class).not.toContain('is-on');
    expect(button.props.title).toBeTruthy();

    const track = childrenOf(button).find(
      (node) => typeof (node as AnyVNode).props?.class === 'string'
        && (node as AnyVNode).props.class.includes('physics-paint-script-switch-track'),
    )!;
    expect(track).toBeDefined();
    expect(
      childrenOf(track).some(
        (node) => typeof (node as AnyVNode).props?.class === 'string'
          && (node as AnyVNode).props.class.includes('physics-paint-script-switch-knob'),
      ),
    ).toBe(true);
    const label = childrenOf(button).find(
      (node) => typeof (node as AnyVNode).props?.class === 'string'
        && (node as AnyVNode).props.class.includes('physics-paint-script-switch-label'),
    ) as AnyVNode;
    expect(label.props.children).toBe('Paint seed variation');

    // First child of the geometry section, above X/Y/Scale/Rotation.
    const geometry = findByTestId(tree, 'stroke-settings-geometry')!;
    const flat = childrenOf(geometry);
    const indexOf = (testId: string) => flat.findIndex(
      (node) => (node as AnyVNode).props?.['data-testid'] === testId,
    );
    const switchIndex = indexOf('stroke-settings-paint-seed-variation');
    expect(switchIndex).toBeGreaterThan(-1);
    expect(switchIndex).toBeLessThan(indexOf('stroke-settings-geometry-x'));
    expect(switchIndex).toBeLessThan(indexOf('stroke-settings-geometry-y'));
    expect(switchIndex).toBeLessThan(indexOf('stroke-settings-geometry-scale'));
    expect(switchIndex).toBeLessThan(indexOf('stroke-settings-geometry-rotation'));
  });

  it('reads ON when every appearance carries a salt and clicking sends OFF for the whole selection', () => {
    const { bundle, calls } = watercolorSwitchBundle(
      (id) => appearance(id, SALTED_PARAMS(id === 7 ? 0 : 4)),
    );
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7, 9]);
    const tree = renderDialogTab(bundle, 'geometry');

    const button = switchButton(tree);
    expect(button.props['aria-checked']).toBe('true');
    expect(button.props.class).toContain('is-on');

    (button.props.onClick as () => void)();
    expect(calls).toEqual([{ ids: [7, 9], patch: { paintSeedVariation: false } }]);
  });

  it('clicking from OFF sends the true flag once for the whole selection', () => {
    const { bundle, calls } = watercolorSwitchBundle((id) => appearance(id, SALTED_PARAMS()));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7, 9]);
    const tree = renderDialogTab(bundle, 'geometry');

    (switchButton(tree).props.onClick as () => void)();
    expect(calls).toEqual([{ ids: [7, 9], patch: { paintSeedVariation: true } }]);
  });

  it('is absent for the brush module and reads OFF on a mixed/saltless selection', () => {
    const brush = createBundle({
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
    });
    setScriptStrokeSelection([7]);
    expect(
      findByTestId(renderDialog(brush.bundle), 'stroke-settings-paint-seed-variation'),
    ).toBeUndefined();

    // Water color, one salted and one unsalted: OFF.
    const mixed = watercolorSwitchBundle((id) => appearance(id, SALTED_PARAMS(id === 7 ? 2 : undefined)));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7, 9]);
    expect(switchButton(renderDialogTab(mixed.bundle, 'geometry')).props['aria-checked']).toBe('false');
  });

  it('structural pins: no row padding constant and the shared switch chrome', () => {
    expect(dialogSource).not.toContain('PAINT_SEED_VARIATION_ROW_STYLE');
    expect(dialogSource).toContain('data-testid="stroke-settings-paint-seed-variation"');
    expect(dialogSource).toContain('readPaintSeedVariation(appearances)');
    expect(dialogSource).toContain('physics-paint-script-switch-track');
    expect(dialogSource).toContain('physics-paint-script-switch-knob');
    expect(dialogSource).toContain('physics-paint-script-switch-label');
    expect(modelSource).toContain('readPaintSeedVariation');
    expect(modelSource).toContain('buildPaintSeedVariationPatch');
  });
});

// ============================================================
//  quick 261031-euf — the empty-selection stroke list.
//
//  With Move/Edit active and NO selection the sheet lists every
//  recorded, non-deleted stroke of the frame (type-filtered,
//  topmost-first). A row click replaces the selection through the
//  one shared setter, so the canvas outlines it and the tabs
//  return in place of the list. Pure model first, then the dialog.
// ============================================================

describe('261031-euf stroke list model', () => {
  it('maps each recorded tool to its display label', () => {
    expect(strokeToolLabel('brush')).toBe('Medium');
    // quick 261121-mtu: the fifth payload tool is its own list category.
    expect(strokeToolLabel('watercolor')).toBe('Watercolor');
    expect(strokeToolLabel('water')).toBe('Water');
    expect(strokeToolLabel('blender')).toBe('Blender');
    expect(strokeToolLabel('lift')).toBe('Eraser');
  });

  it('matches the stroke-kind filter (paint = any non-lift kind)', () => {
    const paint = selectableStroke(1, { x: 0, y: 0, width: 1, height: 1 });
    const lift = selectableStroke(2, { x: 0, y: 0, width: 1, height: 1 }, 'lift');
    expect(matchesStrokeTypeFilter(paint, 'all')).toBe(true);
    expect(matchesStrokeTypeFilter(lift, 'all')).toBe(true);
    expect(matchesStrokeTypeFilter(paint, 'paint')).toBe(true);
    expect(matchesStrokeTypeFilter(lift, 'paint')).toBe(false);
    expect(matchesStrokeTypeFilter(lift, 'lift')).toBe(true);
    expect(matchesStrokeTypeFilter(paint, 'lift')).toBe(false);
  });

  it('resolves the tip name through findTip with the raw brushId fallback', () => {
    expect(resolveStrokeTipName('wc/round-medium')).toBe('Round medium');
    // A preset id (not a tip) falls back to the raw recorded string.
    expect(resolveStrokeTipName('round')).toBe('round');
    expect(resolveStrokeTipName('')).toBe('');
  });

  it('sorts a NEW array topmost-first by position, never mutating the input', () => {
    const strokes = [
      stackStrokeFixture(1, 3, 3, 3, '#111111'),
      stackStrokeFixture(2, 1, 1, 3, '#222222'),
      stackStrokeFixture(3, 2, 2, 3, '#333333'),
    ];
    const sorted = sortStrokesTopmostFirst(strokes);
    expect(sorted.map((stroke) => stroke.mutationId)).toEqual([2, 3, 1]);
    expect(sorted).not.toBe(strokes);
    // The input keeps its order and the SAME objects come back out.
    expect(strokes.map((stroke) => stroke.mutationId)).toEqual([1, 2, 3]);
    expect(sorted[0]).toBe(strokes[1]);
  });

  it('breaks a same-position tie by the creation serial', () => {
    const strokes = [
      stackStrokeFixture(1, 5, 2, 3, '#111111'),
      stackStrokeFixture(2, 4, 2, 3, '#222222'),
    ];
    expect(sortStrokesTopmostFirst(strokes).map((stroke) => stroke.mutationId)).toEqual([2, 1]);
  });
});

// ============================================================
//  261031-euf Task 2 — the finer filters. Tool options derive
//  from the TYPE-filtered rows; tip options from the
//  TOOL-filtered rows (checker advisory: no offered combination
//  may yield zero rows). State is two module signals with the
//  existing select-mode / type-filter reset choke points.
// ============================================================

describe('261031-euf fine-filter state', () => {
  it('defaults both fine filters to All', () => {
    expect(aquarelleStrokeToolFilter.value).toBe('all');
    expect(aquarelleStrokeTipFilter.value).toBe('all');
  });

  it('both setters are compare-then-write — 1000 identical writes notify zero times', () => {
    let runs = 0;
    const dispose = effect(() => {
      void aquarelleStrokeToolFilter.value;
      void aquarelleStrokeTipFilter.value;
      runs += 1;
    });
    try {
      const before = runs;
      for (let index = 0; index < 1000; index += 1) {
        setAquarelleStrokeToolFilter('all');
        setAquarelleStrokeTipFilter('all');
      }
      expect(runs).toBe(before);
      setAquarelleStrokeToolFilter('lift');
      expect(runs).toBe(before + 1);
      setAquarelleStrokeTipFilter('wc/flat-wash');
      expect(runs).toBe(before + 2);
      expect(aquarelleStrokeToolFilter.value).toBe('lift');
      expect(aquarelleStrokeTipFilter.value).toBe('wc/flat-wash');
    } finally {
      dispose();
      resetAquarelleStrokeFineFilters();
    }
  });

  it('every select-mode call resets both — entry, re-entry while ON and exit', () => {
    setAquarelleSelectMode(false);
    try {
      setAquarelleStrokeToolFilter('lift');
      setAquarelleStrokeTipFilter('round');
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');

      // A re-entry while already ON: setScriptSelectMode early-returns, so the
      // reset must happen BEFORE the delegation or it would be skipped.
      setAquarelleStrokeToolFilter('brush');
      setAquarelleStrokeTipFilter('wc/flat-wash');
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');

      setAquarelleStrokeToolFilter('blender');
      setAquarelleStrokeTipFilter('wc/round-medium');
      setAquarelleSelectMode(false);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');
    } finally {
      setAquarelleSelectMode(false);
      resetAquarelleStrokeFineFilters();
    }
  });

  it('the type filter resets both only when its value actually changes', () => {
    setAquarelleStrokeTypeFilter('all');
    setAquarelleStrokeToolFilter('lift');
    setAquarelleStrokeTipFilter('round');
    // No change: an idempotent type write keeps the finer filters.
    setAquarelleStrokeTypeFilter('all');
    expect(aquarelleStrokeToolFilter.value).toBe('lift');
    expect(aquarelleStrokeTipFilter.value).toBe('round');
    // A real change re-scopes the list: both go back to All.
    setAquarelleStrokeTypeFilter('paint');
    expect(aquarelleStrokeToolFilter.value).toBe('all');
    expect(aquarelleStrokeTipFilter.value).toBe('all');
    setAquarelleStrokeTypeFilter('all');
  });
});

describe('261031-euf finer filter model', () => {
  function listStroke(
    mutationId: number,
    tool: SelectableScriptStroke['tool'],
    brushId: string,
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(
        mutationId,
        { x: 0, y: 0, width: 10, height: 10 },
        tool === 'lift' ? 'lift' : 'paint',
      ),
      tool,
      brushId,
    };
  }

  const MIXED_ROWS: readonly SelectableScriptStroke[] = [
    listStroke(7, 'brush', 'wc/round-medium'),
    listStroke(9, 'brush', 'wc/flat-wash'),
    listStroke(8, 'lift', 'round'),
  ];

  it('lists only the present tools in the canonical brush/watercolor/water/blender/lift order', () => {
    expect(listStrokeToolOptions([])).toEqual([]);
    // quick 261220-egc: the leading 'paint' entry precedes the canonical categories.
    expect(listStrokeToolOptions(MIXED_ROWS)).toEqual(['paint', 'brush', 'lift']);
    // quick 261121-mtu: watercolor slots between brush and water (tool-row order).
    // quick 261225-hvk: the Blender takes the rail Pen's slot after Water.
    expect(listStrokeToolOptions([
      listStroke(1, 'lift', 'round'),
      listStroke(2, 'blender', 'wc/flat-dry'),
      listStroke(3, 'water', 'water-mop'),
      listStroke(4, 'brush', 'wc/round-medium'),
      listStroke(5, 'water', 'water-mop'),
      listStroke(6, 'watercolor', 'round'),
    ])).toEqual(['paint', 'brush', 'watercolor', 'water', 'blender', 'lift']);
  });

  it('dedupes tips in first-appearance order with their resolved names', () => {
    expect(listStrokeTipOptions([])).toEqual([]);
    expect(listStrokeTipOptions([
      listStroke(1, 'brush', 'wc/flat-wash'),
      listStroke(2, 'brush', 'wc/round-medium'),
      listStroke(3, 'lift', 'round'),
      listStroke(4, 'brush', 'wc/flat-wash'),
    ])).toEqual([
      { brushId: 'wc/flat-wash', name: 'Flat wash' },
      { brushId: 'wc/round-medium', name: 'Round medium' },
      // A preset id is not a tip: the raw recorded string is the name.
      { brushId: 'round', name: 'round' },
    ]);
  });

  it('filters rows by tool and tip, with All matching everything', () => {
    const ids = (rows: readonly SelectableScriptStroke[]) => rows.map((row) => row.mutationId);
    expect(ids(filterStrokeListRows(MIXED_ROWS, { tool: 'all', tip: 'all', color: 'all' }))).toEqual([7, 9, 8]);
    expect(ids(filterStrokeListRows(MIXED_ROWS, { tool: 'lift', tip: 'all', color: 'all' }))).toEqual([8]);
    expect(ids(filterStrokeListRows(MIXED_ROWS, { tool: 'brush', tip: 'wc/flat-wash', color: 'all' }))).toEqual([9]);
    expect(ids(filterStrokeListRows(MIXED_ROWS, { tool: 'all', tip: 'round', color: 'all' }))).toEqual([8]);
    expect(filterStrokeListRows(MIXED_ROWS, { tool: 'lift', tip: 'wc/flat-wash', color: 'all' })).toEqual([]);
    // A NEW array; the input keeps its order and its objects.
    const filtered = filterStrokeListRows(MIXED_ROWS, { tool: 'all', tip: 'all', color: 'all' });
    expect(filtered).not.toBe(MIXED_ROWS);
    expect(MIXED_ROWS.map((row) => row.mutationId)).toEqual([7, 9, 8]);
    expect(filtered[0]).toBe(MIXED_ROWS[0]);
  });

  it('resolves a stored filter to itself only while it is offered', () => {
    expect(resolveStrokeToolFilter('all', ['brush', 'lift'])).toBe('all');
    expect(resolveStrokeToolFilter('brush', ['brush', 'lift'])).toBe('brush');
    expect(resolveStrokeToolFilter('lift', ['brush'])).toBe('all');
    expect(resolveStrokeToolFilter('blender', [])).toBe('all');
    expect(resolveStrokeTipFilter('all', ['round'])).toBe('all');
    expect(resolveStrokeTipFilter('round', ['round'])).toBe('round');
    expect(resolveStrokeTipFilter('wc/flat-wash', ['round'])).toBe('all');
    expect(resolveStrokeTipFilter('round', [])).toBe('all');
  });

  it('summarizes the FULL frame listing with the exact string', () => {
    expect(strokeListSummary(12, MIXED_ROWS)).toBe('F12 · 3 strokes · 2 paint · 1 erasers');
    expect(strokeListSummary(0, [])).toBe('F0 · 0 strokes · 0 paint · 0 erasers');
    expect(strokeListSummary(3, [listStroke(1, 'lift', 'round')])).toBe(
      'F3 · 1 strokes · 0 paint · 1 erasers',
    );
  });

  it('no offered tool/tip combination yields zero rows', () => {
    const tools = listStrokeToolOptions(MIXED_ROWS);
    expect(tools.length).toBeGreaterThan(0);
    for (const tool of tools) {
      const toolRows = filterStrokeListRows(MIXED_ROWS, { tool, tip: 'all', color: 'all' });
      expect(toolRows.length, `tool ${tool}`).toBeGreaterThan(0);
      const tips = listStrokeTipOptions(toolRows);
      expect(tips.length, `tools of ${tool}`).toBeGreaterThan(0);
      for (const tip of tips) {
        expect(
          filterStrokeListRows(MIXED_ROWS, { tool, tip: tip.brushId, color: 'all' }).length,
          `${tool}/${tip.brushId}`,
        ).toBeGreaterThan(0);
      }
    }
    // The All-tools tip list never offers an orphan either.
    const allTips = listStrokeTipOptions(filterStrokeListRows(MIXED_ROWS, { tool: 'all', tip: 'all', color: 'all' }));
    expect(allTips.length).toBeGreaterThan(0);
    for (const tip of allTips) {
      expect(
        filterStrokeListRows(MIXED_ROWS, { tool: 'all', tip: tip.brushId, color: 'all' }).length,
        tip.brushId,
      ).toBeGreaterThan(0);
    }
  });
});

// ============================================================
//  quick 261130-k7o — the Colors filter model.
//
//  Entries are the distinct stroke colours present in the
//  current rows, in FIRST-APPEARANCE order, compared
//  CASE-INSENSITIVELY (the module's colour law) with the
//  first-seen spelling kept. 'all' matches everything.
// ============================================================

describe('quick 261130-k7o colour filter model', () => {
  function colorRow(
    mutationId: number,
    tool: SelectableScriptStroke['tool'],
    brushId: string,
    color: string,
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(
        mutationId,
        { x: 0, y: 0, width: 10, height: 10 },
        tool === 'lift' ? 'lift' : 'paint',
      ),
      tool,
      brushId,
      color,
    };
  }

  const ROWS: readonly SelectableScriptStroke[] = [
    colorRow(41, 'brush', 'wc/round-medium', '#AA0000'),
    colorRow(42, 'brush', 'wc/round-medium', '#aa0000'),
    colorRow(43, 'brush', 'wc/flat-wash', '#00BB00'),
    colorRow(44, 'lift', 'round', '#AA0000'),
  ];

  it('pins the All colors label', () => {
    expect(ALL_COLOR_FILTER_LABEL).toBe('All colors');
  });

  it('lists distinct colours in first-appearance order, first spelling kept', () => {
    expect(listStrokeColorOptions([])).toEqual([]);
    expect(listStrokeColorOptions(ROWS)).toEqual(['#AA0000', '#00BB00']);
    // Case-only variants collapse onto the FIRST seen spelling.
    expect(listStrokeColorOptions([
      colorRow(1, 'brush', 'wc/round-medium', '#aabbcc'),
      colorRow(2, 'brush', 'wc/round-medium', '#AABBCC'),
      colorRow(3, 'brush', 'wc/round-medium', '#aabbcc'),
    ])).toEqual(['#aabbcc']);
    // A NEW array; the input keeps its order and its objects.
    const options = listStrokeColorOptions(ROWS);
    expect(ROWS.map((row) => row.mutationId)).toEqual([41, 42, 43, 44]);
    expect(options).not.toBe(ROWS);
  });

  it('resolves the stored colour only while offered, case-insensitively', () => {
    expect(resolveStrokeColorFilter('all', ['#AA0000'])).toBe('all');
    // Offered: the STORED spelling comes back (read-only — never rewritten).
    expect(resolveStrokeColorFilter('#AA0000', ['#aa0000'])).toBe('#AA0000');
    expect(resolveStrokeColorFilter('#aa0000', ['#AA0000'])).toBe('#aa0000');
    expect(resolveStrokeColorFilter('#00BB00', ['#AA0000'])).toBe('all');
    expect(resolveStrokeColorFilter('#AA0000', [])).toBe('all');
  });

  it('filters rows by colour case-insensitively; All matches everything', () => {
    const ids = (rows: readonly SelectableScriptStroke[]) => rows.map((row) => row.mutationId);
    expect(ids(filterStrokeListRows(ROWS, { tool: 'all', tip: 'all', color: 'all' })))
      .toEqual([41, 42, 43, 44]);
    expect(ids(filterStrokeListRows(ROWS, { tool: 'all', tip: 'all', color: '#AA0000' })))
      .toEqual([41, 42, 44]);
    // A lowercase stored spelling matches the uppercase recorded one.
    expect(ids(filterStrokeListRows(ROWS, { tool: 'all', tip: 'all', color: '#aa0000' })))
      .toEqual([41, 42, 44]);
    // The tool and tip predicates are untouched and compose with colour.
    expect(ids(filterStrokeListRows(ROWS, { tool: 'brush', tip: 'all', color: '#AA0000' })))
      .toEqual([41, 42]);
    expect(ids(filterStrokeListRows(ROWS, { tool: 'all', tip: 'round', color: 'all' })))
      .toEqual([44]);
    // A NEW array; the input keeps its order and its objects.
    const filtered = filterStrokeListRows(ROWS, { tool: 'all', tip: 'all', color: 'all' });
    expect(filtered).not.toBe(ROWS);
    expect(filtered[0]).toBe(ROWS[0]);
  });

  it('the type → tools → tips → colors chain never offers an empty combination', () => {
    // The crossed fixture: tip A carries only red, tip B only green.
    const crossed: readonly SelectableScriptStroke[] = [
      colorRow(51, 'brush', 'wc/round-medium', '#FF0000'),
      colorRow(52, 'brush', 'wc/flat-wash', '#00FF00'),
      colorRow(53, 'lift', 'round', '#0000FF'),
    ];
    const tools = listStrokeToolOptions(crossed);
    expect(tools.length).toBeGreaterThan(0);
    for (const tool of tools) {
      const toolRows = filterStrokeListRows(crossed, { tool, tip: 'all', color: 'all' });
      expect(toolRows.length, `tool ${tool}`).toBeGreaterThan(0);
      const tips = listStrokeTipOptions(toolRows);
      expect(tips.length, `tips of ${tool}`).toBeGreaterThan(0);
      for (const tip of tips) {
        const tipRows = filterStrokeListRows(crossed, { tool, tip: tip.brushId, color: 'all' });
        expect(tipRows.length, `${tool}/${tip.brushId}`).toBeGreaterThan(0);
        // Colours derive from the TIP-filtered rows, so each offered entry
        // yields at least one row by construction.
        const colors = listStrokeColorOptions(tipRows);
        expect(colors.length, `colors of ${tool}/${tip.brushId}`).toBeGreaterThan(0);
        for (const color of colors) {
          expect(
            filterStrokeListRows(crossed, { tool, tip: tip.brushId, color }).length,
            `${tool}/${tip.brushId}/${color}`,
          ).toBeGreaterThan(0);
        }
      }
    }
    // Tip A is only red: a green stored colour is not offered by its rows and
    // resolves to All (read-only), so the combination still yields rows.
    const redRows = filterStrokeListRows(crossed, {
      tool: 'brush',
      tip: 'wc/round-medium',
      color: 'all',
    });
    const redColors = listStrokeColorOptions(redRows);
    expect(redColors).toEqual(['#FF0000']);
    expect(resolveStrokeColorFilter('#00FF00', redColors)).toBe('all');
    expect(
      filterStrokeListRows(crossed, {
        tool: 'brush',
        tip: 'wc/round-medium',
        color: resolveStrokeColorFilter('#00FF00', redColors),
      }).length,
    ).toBe(1);
  });
});

// 62-UAT: a drawn path is "Vector", a painted stroke converted to a path is
// "<Tool>-Vector", and the tool filter offers the same categories.
describe('62-UAT vector row naming and filter categories', () => {
  function row(
    mutationId: number,
    tool: SelectableScriptStroke['tool'],
    vector: boolean,
    vectorDrawn: boolean,
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(
        mutationId,
        { x: 0, y: 0, width: 10, height: 10 },
        tool === 'lift' ? 'lift' : 'paint',
      ),
      tool,
      vector,
      vectorDrawn,
    };
  }

  const DRAWN = row(21, 'brush', true, true);
  const CONVERTED_BRUSH = row(22, 'brush', true, false);
  const CONVERTED_WATER = row(23, 'water', true, false);
  const PAINTED = row(24, 'brush', false, false);
  const LIFT = row(25, 'lift', false, false);

  it('names a drawn path Vector, a converted path <Tool>-Vector, a painted row by its tool', () => {
    expect(strokeRowTypeLabel(DRAWN)).toBe('Vector');
    expect(strokeRowTypeLabel(CONVERTED_BRUSH)).toBe('Medium-Vector');
    expect(strokeRowTypeLabel(CONVERTED_WATER)).toBe('Water-Vector');
    expect(strokeRowTypeLabel(PAINTED)).toBe('Medium');
    expect(strokeRowTypeLabel(LIFT)).toBe('Eraser');
  });

  it('derives the filter category from the same provenance', () => {
    expect(strokeRowFilterValue(DRAWN)).toBe('vector');
    expect(strokeRowFilterValue(CONVERTED_BRUSH)).toBe('brush-vector');
    expect(strokeRowFilterValue(CONVERTED_WATER)).toBe('water-vector');
    expect(strokeRowFilterValue(PAINTED)).toBe('brush');
    expect(strokeRowFilterValue(LIFT)).toBe('lift');
  });

  it('offers only the present categories, tools first then the vector forms', () => {
    expect(listStrokeToolOptions([LIFT, CONVERTED_BRUSH, DRAWN, PAINTED, CONVERTED_WATER]))
      .toEqual(['paint', 'brush', 'lift', 'vector', 'brush-vector', 'water-vector']);
    expect(listStrokeToolOptions([])).toEqual([]);
  });

  it('filters vector rows apart from their painted tool rows', () => {
    const rows = [PAINTED, DRAWN, CONVERTED_BRUSH, CONVERTED_WATER, LIFT];
    const ids = (out: readonly SelectableScriptStroke[]) => out.map((entry) => entry.mutationId);
    expect(ids(filterStrokeListRows(rows, { tool: 'vector', tip: 'all', color: 'all' }))).toEqual([21]);
    expect(ids(filterStrokeListRows(rows, { tool: 'brush-vector', tip: 'all', color: 'all' }))).toEqual([22]);
    expect(ids(filterStrokeListRows(rows, { tool: 'water-vector', tip: 'all', color: 'all' }))).toEqual([23]);
    expect(ids(filterStrokeListRows(rows, { tool: 'brush', tip: 'all', color: 'all' }))).toEqual([24]);
  });

  it('labels every category the dropdown can show', () => {
    expect(strokeToolFilterLabel('vector')).toBe('Vector');
    expect(strokeToolFilterLabel('brush-vector')).toBe('Medium-Vector');
    expect(strokeToolFilterLabel('water-vector')).toBe('Water-Vector');
    expect(strokeToolFilterLabel('blender-vector')).toBe('Blender-Vector');
    expect(strokeToolFilterLabel('brush')).toBe('Medium');
    // quick 261201-r9i: the watercolor-tip family's category label.
    expect(strokeToolFilterLabel('watercolor')).toBe('Watercolor');
  });
});

// ============================================================
//  quick 261130-k7o — the Studio's REAL family vocabulary.
//
//  The List names families the way the Studio tool rails do:
//  the brush tool reads Medium (never "Brush"), a converted brush
//  path reads Medium-Vector, and a Cmd-painted relief stroke (the
//  recorded `smoothRelief` marker, Medium only) reads Emboss with
//  its own Tools category after Eraser. A converted relief path
//  keeps its vector identity; the marker never relabels another
//  family.
// ============================================================

describe('quick 261130-k7o the Studio family vocabulary and the Emboss family', () => {
  function familyRow(
    mutationId: number,
    tool: SelectableScriptStroke['tool'],
    overrides: Partial<SelectableScriptStroke> = {},
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(
        mutationId,
        { x: 0, y: 0, width: 10, height: 10 },
        tool === 'lift' ? 'lift' : 'paint',
      ),
      tool,
      ...overrides,
    };
  }

  const PAINTED = familyRow(31, 'brush');
  const RELIEF = familyRow(32, 'brush', { smoothRelief: true });
  const CONVERTED_RELIEF = familyRow(33, 'brush', { vector: true, smoothRelief: true });
  const WATER_RELIEF = familyRow(34, 'water', { smoothRelief: true });
  const DRAWN = familyRow(35, 'brush', { vector: true, vectorDrawn: true });
  const LIFT = familyRow(36, 'lift');

  it('names the brush family Medium, matching the Studio tool rails', () => {
    expect(strokeToolLabel('brush')).toBe('Medium');
    expect(strokeToolLabel('watercolor')).toBe('Watercolor');
    expect(strokeToolLabel('water')).toBe('Water');
    expect(strokeToolLabel('blender')).toBe('Blender');
    expect(strokeToolLabel('lift')).toBe('Eraser');
  });

  it('labels Medium, Medium-Vector and Emboss; every other label unchanged', () => {
    expect(EMBOSS_FILTER_LABEL).toBe('Emboss');
    expect(strokeToolFilterLabel('emboss')).toBe(EMBOSS_FILTER_LABEL);
    expect(strokeToolFilterLabel('brush')).toBe('Medium');
    expect(strokeToolFilterLabel('brush-vector')).toBe('Medium-Vector');
    expect(strokeToolFilterLabel('vector')).toBe('Vector');
    expect(strokeToolFilterLabel('watercolor-vector')).toBe('Watercolor-Vector');
    expect(strokeToolFilterLabel('water-vector')).toBe('Water-Vector');
    expect(strokeToolFilterLabel('blender-vector')).toBe('Blender-Vector');
    expect(strokeToolFilterLabel('lift')).toBe('Eraser');
  });

  it('derives the row type: Emboss for a Medium relief, vector identity first', () => {
    expect(strokeRowTypeLabel(PAINTED)).toBe('Medium');
    expect(strokeRowTypeLabel(RELIEF)).toBe('Emboss');
    // A converted relief path reads by its vector identity.
    expect(strokeRowTypeLabel(CONVERTED_RELIEF)).toBe('Medium-Vector');
    expect(strokeRowTypeLabel(DRAWN)).toBe('Vector');
    // The marker is Medium-only: a corrupt marker changes no other family.
    expect(strokeRowTypeLabel(WATER_RELIEF)).toBe('Water');
    expect(strokeRowTypeLabel(LIFT)).toBe('Eraser');
  });

  it('introduces the emboss filter category only for a Medium relief row', () => {
    expect(strokeRowFilterValue(PAINTED)).toBe('brush');
    expect(strokeRowFilterValue(RELIEF)).toBe('emboss');
    expect(strokeRowFilterValue(CONVERTED_RELIEF)).toBe('brush-vector');
    expect(strokeRowFilterValue(WATER_RELIEF)).toBe('water');
  });

  it('orders Emboss after Eraser and before the vector categories', () => {
    expect(listStrokeToolOptions([PAINTED, RELIEF, LIFT])).toEqual(['paint', 'brush', 'lift', 'emboss']);
    expect(listStrokeToolOptions([DRAWN, RELIEF, PAINTED])).toEqual(['paint', 'brush', 'emboss', 'vector']);
    expect(listStrokeToolOptions([RELIEF])).toEqual(['paint', 'emboss']);
  });

  it('filters emboss rows apart from their ordinary Medium siblings', () => {
    const rows = [PAINTED, RELIEF, CONVERTED_RELIEF, WATER_RELIEF];
    const ids = (out: readonly SelectableScriptStroke[]) => out.map((row) => row.mutationId);
    expect(ids(filterStrokeListRows(rows, { tool: 'emboss', tip: 'all', color: 'all' }))).toEqual([32]);
    expect(ids(filterStrokeListRows(rows, { tool: 'brush', tip: 'all', color: 'all' }))).toEqual([31]);
  });
});

// ============================================================
//  quick 261201-r9i — the watercolor-tip family.
//
//  A hand-painted wash is recorded tool 'brush' with a
//  watercolor-group tip (brushId 'round'); the List files it under
//  Watercolor by that recorded tip's PRESET GROUP, never by the raw
//  tool. Precedence: vector/vectorDrawn > emboss > watercolor-tip >
//  raw tool. The tip rung is brush-only and fails closed on unknown,
//  untagged or acrylic tips; the recorded payload is never rewritten.
// ============================================================

describe('quick 261201-r9i the watercolor-tip family', () => {
  function tipRow(
    mutationId: number,
    tool: SelectableScriptStroke['tool'],
    brushId: string,
    overrides: Partial<SelectableScriptStroke> = {},
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(
        mutationId,
        { x: 0, y: 0, width: 10, height: 10 },
        tool === 'lift' ? 'lift' : 'paint',
      ),
      tool,
      brushId,
      ...overrides,
    };
  }

  it('files a brush row with a watercolor-group tip under Watercolor', () => {
    const WASH = tipRow(41, 'brush', 'round');
    expect(strokeRowFilterValue(WASH)).toBe('watercolor');
    expect(strokeRowTypeLabel(WASH)).toBe('Watercolor');
  });

  it('keeps the Emboss marker above the tip rung', () => {
    const RELIEF = tipRow(42, 'brush', 'round', { smoothRelief: true });
    expect(strokeRowFilterValue(RELIEF)).toBe('emboss');
    expect(strokeRowTypeLabel(RELIEF)).toBe('Emboss');
  });

  it('keeps the vector identity above both', () => {
    const CONVERTED = tipRow(43, 'brush', 'round', { vector: true, vectorDrawn: false });
    expect(strokeRowFilterValue(CONVERTED)).toBe('brush-vector');
    expect(strokeRowTypeLabel(CONVERTED)).toBe('Medium-Vector');
    const DRAWN = tipRow(44, 'brush', 'round', { vector: true, vectorDrawn: true });
    expect(strokeRowFilterValue(DRAWN)).toBe('vector');
    expect(strokeRowTypeLabel(DRAWN)).toBe('Vector');
  });

  it('applies the tip rung to the brush tool only', () => {
    expect(strokeRowFilterValue(tipRow(45, 'water', 'round'))).toBe('water');
    expect(strokeRowTypeLabel(tipRow(45, 'water', 'round'))).toBe('Water');
    expect(strokeRowFilterValue(tipRow(46, 'blender', 'round'))).toBe('blender');
    expect(strokeRowTypeLabel(tipRow(46, 'blender', 'round'))).toBe('Blender');
    expect(strokeRowFilterValue(tipRow(47, 'lift', 'round'))).toBe('lift');
    expect(strokeRowTypeLabel(tipRow(47, 'lift', 'round'))).toBe('Eraser');
    // The raw watercolor tool is unchanged (already its own category).
    expect(strokeRowFilterValue(tipRow(48, 'watercolor', 'round'))).toBe('watercolor');
    expect(strokeRowTypeLabel(tipRow(48, 'watercolor', 'round'))).toBe('Watercolor');
  });

  it('fails closed on acrylic, tip-pack and unknown tip ids', () => {
    for (const brushId of ['bristle-round', 'pen', 'wc/round-medium', 'no-such-tip']) {
      expect(strokeRowFilterValue(tipRow(49, 'brush', brushId))).toBe('brush');
      expect(strokeRowTypeLabel(tipRow(49, 'brush', brushId))).toBe('Medium');
    }
  });

  it('classifies every watercolor-group BRUSH_PRESETS entry, and neither acrylic id', () => {
    const watercolorIds = BRUSH_PRESETS
      .filter((preset) => preset.group === 'watercolor')
      .map((preset) => preset.id);
    expect(watercolorIds.length).toBeGreaterThan(0);
    for (const id of watercolorIds) {
      expect(strokeRowFilterValue(tipRow(50, 'brush', id))).toBe('watercolor');
    }
    // The two acrylic responses stay Medium.
    expect(strokeRowFilterValue(tipRow(51, 'brush', 'bristle-round'))).toBe('brush');
    expect(strokeRowFilterValue(tipRow(52, 'brush', 'pen'))).toBe('brush');
  });

  it('offers Watercolor directly after Medium and filters the rows apart', () => {
    const WASH = tipRow(53, 'brush', 'round');
    const ACRYLIC = tipRow(54, 'brush', 'bristle-round');
    expect(listStrokeToolOptions([WASH, ACRYLIC])).toEqual(['paint', 'brush', 'watercolor']);
    const ids = (out: readonly SelectableScriptStroke[]) => out.map((row) => row.mutationId);
    const rows = [WASH, ACRYLIC];
    expect(ids(filterStrokeListRows(rows, { tool: 'watercolor', tip: 'all', color: 'all' })))
      .toEqual([53]);
    expect(ids(filterStrokeListRows(rows, { tool: 'brush', tip: 'all', color: 'all' })))
      .toEqual([54]);
  });
});

// 62-UAT: the Curve tab's read-only vertex-colour reading.
describe('62-UAT vertex colour reading', () => {
  const ANCHORS: readonly AquarelleAnchor[] = [
    { x: 0.2, y: 0.5, kind: 'auto' },
    { x: 0.5, y: 0.5, kind: 'auto', color: '#ff0000' },
    { x: 0.8, y: 0.5, kind: 'auto', color: '#00ff00' },
  ];

  it('reads the explicit anchor colour, else the stroke fallback, first-selected first', () => {
    expect(readAnchorColorReading(ANCHORS, [1], '#103c65'))
      .toEqual({ color: '#ff0000', mixed: false, count: 1 });
    expect(readAnchorColorReading(ANCHORS, [0], '#103c65'))
      .toEqual({ color: '#103c65', mixed: false, count: 1 });
    expect(readAnchorColorReading(ANCHORS, [2, 1], '#103c65'))
      .toEqual({ color: '#00ff00', mixed: true, count: 2 });
  });

  it('is empty with no listed anchor and ignores out-of-range indices', () => {
    expect(readAnchorColorReading(ANCHORS, [], '#103c65')).toEqual(ANCHOR_COLOR_EMPTY_READING);
    expect(readAnchorColorReading(ANCHORS, [99, -1], '#103c65')).toEqual(ANCHOR_COLOR_EMPTY_READING);
  });

  it('compares colours case-insensitively', () => {
    const same: readonly AquarelleAnchor[] = [
      { x: 0.2, y: 0.5, kind: 'auto', color: '#AABBCC' },
      { x: 0.8, y: 0.5, kind: 'auto', color: '#aabbcc' },
    ];
    expect(readAnchorColorReading(same, [0, 1], null))
      .toEqual({ color: '#AABBCC', mixed: false, count: 2 });
  });
});

describe('261031-euf empty-selection stroke list dialog', () => {
  function frameStroke(
    mutationId: number,
    overrides: Partial<SelectableScriptStroke>,
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(mutationId, { x: 0, y: 0, width: 100, height: 100 }),
      ...overrides,
    };
  }

  /** A mixed frame: two paints and one lift, distinct positions and tips. */
  const FRAME_STROKES: readonly SelectableScriptStroke[] = Object.freeze([
    frameStroke(7, {
      serial: 1,
      stackPosition: 2,
      stackTotal: 3,
      color: '#aa0000',
      brushId: 'wc/round-medium',
    }),
    frameStroke(9, {
      serial: 2,
      stackPosition: 1,
      stackTotal: 3,
      color: '#00bb00',
      brushId: 'wc/flat-wash',
      customResponse: true,
    }),
    frameStroke(8, {
      serial: 3,
      stackPosition: 3,
      stackTotal: 3,
      color: '#0000cc',
      kind: 'lift',
      tool: 'lift',
      brushId: 'round',
    }),
  ]);

  function watercolorListBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [...FRAME_STROKES],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      ...overrides,
    });
  }

  it('lists the frame strokes topmost-first under the List tab', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-dialog')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-empty')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-list')).toBeDefined();

    // The default Paint filter drops the lift; topmost-first order stands.
    const rows = strokeRows(tree);
    expect(rows.map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
    ]);

    const row9 = rows[0]!;
    expect(row9.props.type).toBe('button');
    expect(row9.props.class).toContain('physics-paint-stroke-settings-list-row');
    expect((row9.props.style as Record<string, unknown>).textTransform).toBe('none');
    expect(row9.props['aria-label']).toContain('Medium');
    expect(row9.props['aria-label']).toContain('#2');
    expect(row9.props['aria-label']).toContain('Flat wash');
    expect(row9.props['aria-label']).toContain('1 of 3');
    expect(
      (findByTestId(row9, 'stroke-settings-stroke-dot')!.props.style as Record<string, unknown>)
        .backgroundColor,
    ).toBe('#00bb00');
    expect(findByTestId(row9, 'stroke-settings-stroke-type')!.props.children).toBe('Medium');
    expect(findByTestId(row9, 'stroke-settings-stroke-position')!.props.children).toBe('1/3');
    expect(findByTestId(row9, 'stroke-settings-stroke-tip')!.props.children).toBe('Flat wash');
    expect(findByTestId(row9, 'stroke-settings-stroke-custom')!.props.children).toBe('Custom response');

    // quick 261130-rvr (UAT fix): the serial rides the type's line INSIDE the
    // selectable button. As a fifth card child it auto-placed onto an implicit
    // second row, which grew the card and put a lone `#n` in the bottom-left.
    const item9 = findByTestId(tree, 'stroke-settings-row-9')!;
    const button9 = findByTestId(item9, 'stroke-settings-stroke-9')!;
    const title9 = findByTestId(button9, 'stroke-settings-stroke-title')!;
    expect(findByTestId(title9, 'stroke-settings-stroke-type')!.props.children).toBe('Medium');
    expect(findByTestId(title9, 'stroke-settings-stroke-serial')!.props.children).toBe('#2');

    // The neutral row wears no Custom response marker and its own tip name.
    const row7 = rows[1]!;
    expect(findByTestId(row7, 'stroke-settings-stroke-type')!.props.children).toBe('Medium');
    expect(
      findByTestId(
        findByTestId(findByTestId(tree, 'stroke-settings-row-7')!, 'stroke-settings-stroke-title')!,
        'stroke-settings-stroke-serial',
      )!.props.children,
    ).toBe('#1');
    expect(findByTestId(row7, 'stroke-settings-stroke-position')!.props.children).toBe('2/3');
    expect(findByTestId(row7, 'stroke-settings-stroke-tip')!.props.children).toBe('Round medium');
    expect(findByTestId(row7, 'stroke-settings-stroke-custom')).toBeUndefined();
  });

  it('clicking a row selects exactly that stroke and keeps the List tab', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    (findByTestId(tree, 'stroke-settings-row-9')!.props.onClick as (event: unknown) => void)({
      shiftKey: false,
      metaKey: false,
      ctrlKey: false,
    });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));

    const next = renderDialog(bundle);
    expect(findByTestId(next, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(next, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(strokeRows(next).map((row) => row.props['data-testid'])).toContain(
      'stroke-settings-stroke-9',
    );

    // The Geometry tab is the one click away from the list body.
    (findByTestId(next, 'stroke-settings-tab-geometry')!.props.onClick as () => void)();
    const geometry = renderDialog(bundle);
    expect(findByTestId(geometry, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(geometry, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(geometry, 'stroke-settings-geometry')).toBeDefined();
  });

  it('a non-empty selection renders the list rows and the Geometry tab swaps the body', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(strokeRows(tree).map((row) => row.props['data-testid'])).toContain(
      'stroke-settings-stroke-7',
    );

    const geometry = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometry, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(geometry, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(geometry, 'stroke-settings-geometry')).toBeDefined();
    expect(strokeRows(geometry)).toEqual([]);
  });

  it('the brush sheet renders no list, no rows and no type chrome', () => {
    const { bundle } = createBundle({
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
    });
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-filter')).toBeUndefined();
    expect(strokeRows(tree)).toEqual([]);
  });

  it('the top-bar type filter narrows the rows and lift rows read Eraser', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);

    setAquarelleStrokeTypeFilter('all');
    expect(strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
      'stroke-settings-stroke-8',
    ]);

    setAquarelleStrokeTypeFilter('lift');
    const liftRows = strokeRows(renderDialog(bundle));
    expect(liftRows.map((row) => row.props['data-testid'])).toEqual(['stroke-settings-stroke-8']);
    expect(findByTestId(liftRows[0]!, 'stroke-settings-stroke-type')!.props.children).toBe('Eraser');
    // The preset id (not a tip) falls back to the raw string.
    expect(findByTestId(liftRows[0]!, 'stroke-settings-stroke-tip')!.props.children).toBe('round');
  });

  it('the tool dropdown is the one filter entry point the deleted row left behind', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);

    // The dialog mounts no segmented type row at all.
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-filter')).toBeUndefined();
    expect(findByTestId(renderDialog(bundle), 'stroke-settings-filter-all')).toBeUndefined();

    /** The options the single tool select offers on the current filter. */
    function toolSelectOptions() {
      const select = findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!;
      const options = childrenOf(select)
        .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[];
      return {
        values: options.map((option) => option.props.value),
        labels: options.map((option) => option.props.children),
      };
    }

    // 261112-lq4: under the top-bar lift filter the sheet offers 'All strokes'
    // + Eraser only — 'All strokes' reproduces the deleted Eraser row.
    // quick 261220-egc: the seam-less dropdown displays the scope truthfully.
    setAquarelleStrokeTypeFilter('lift');
    expect(toolSelectOptions()).toEqual({
      values: ['all', 'lift'],
      labels: [ALL_STROKES_FILTER_LABEL, 'Eraser'],
    });

    // Under the default 'paint' filter it offers 'All strokes' + Paint +
    // Medium — Paint reproduces the deleted Paint row exactly — and the lift
    // row is gone; the select displays the active scope's 'Paint' entry.
    setAquarelleStrokeTypeFilter('paint');
    expect(toolSelectOptions()).toEqual({
      values: ['all', 'paint', 'brush'],
      labels: [ALL_STROKES_FILTER_LABEL, 'Paint', 'Medium'],
    });
    expect(
      findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!.props.value,
    ).toBe('paint');
    expect(
      findByTestId(renderDialog(bundle), 'stroke-settings-stroke-8'),
    ).toBeUndefined();
  });

  it('renders the finer filters on an empty selection: present tools only, resolved tip names', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-fine-filters')).toBeDefined();

    const toolSelect = findByTestId(tree, 'stroke-settings-tool-filter')!;
    expect(toolSelect.props.type).toBeUndefined();
    expect(toolSelect.props['aria-label']).toBe('Tool filter');
    expect(toolSelect.props.class).toContain('physics-paint-stroke-settings-select');
    expect(toolSelect.props.value).toBe('all');
    const toolOptions = childrenOf(toolSelect)
      .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[];
    expect(toolOptions.map((option) => option.props.value)).toEqual([
      'all',
      'paint',
      'brush',
      'lift',
    ]);
    expect(toolOptions.map((option) => option.props.children)).toEqual([
      ALL_STROKES_FILTER_LABEL,
      'Paint',
      'Medium',
      'Eraser',
    ]);

    const tipSelect = findByTestId(tree, 'stroke-settings-tip-filter')!;
    expect(tipSelect.props['aria-label']).toBe('Tip filter');
    expect(tipSelect.props.class).toContain('physics-paint-stroke-settings-select');
    expect(tipSelect.props.value).toBe('all');
    const tipOptions = childrenOf(tipSelect)
      .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[];
    // First-appearance order over the tool-filtered rows.
    expect(tipOptions.map((option) => option.props.value)).toEqual([
      'all',
      'wc/round-medium',
      'wc/flat-wash',
      'round',
    ]);
    expect(tipOptions.map((option) => option.props.children)).toEqual([
      ALL_TIP_FILTER_LABEL,
      'Round medium',
      'Flat wash',
      'round',
    ]);
  });

  it('hides the tip select when only one tip is present', () => {
    const { bundle } = watercolorListBundle({
      listStrokes: () => [FRAME_STROKES[0]!],
    });
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-tool-filter')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tip-filter')).toBeUndefined();
  });

  it('the tool select filters the rows through the module signal', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');

    const tree = renderDialog(bundle);
    expect(strokeRows(tree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
      'stroke-settings-stroke-8',
    ]);

    (findByTestId(tree, 'stroke-settings-tool-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'lift' } });
    expect(aquarelleStrokeToolFilter.value).toBe('lift');

    const filtered = renderDialog(bundle);
    expect(strokeRows(filtered).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-8',
    ]);
    // One tip under the Eraser tool: the second dropdown leaves.
    expect(findByTestId(filtered, 'stroke-settings-tip-filter')).toBeUndefined();
    expect(findByTestId(filtered, 'stroke-settings-tool-filter')!.props.value).toBe('lift');

    (findByTestId(filtered, 'stroke-settings-tool-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'brush' } });
    expect(aquarelleStrokeToolFilter.value).toBe('brush');
    expect(strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
    ]);
  });

  it('the select-all button selects exactly the rows the fine filters list', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');

    const all = renderDialog(bundle);
    const selectAll = findByTestId(all, 'stroke-settings-select-all-filtered');
    expect(selectAll, 'select-all button').toBeDefined();
    expect(selectAll!.props.type).toBe('button');
    expect(selectAll!.props['aria-label']).toBe('Select all filtered strokes');
    expect(selectAll!.props.disabled).toBe(false);

    // All tools: every visible row lands in the selection.
    (selectAll!.props.onClick as () => void)();
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9, 7, 8]));

    // The tool filter narrows what "all" means: the Eraser row only, and the
    // selection REPLACES the previous one.
    (findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'lift' } });
    expect(strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-8',
    ]);
    (findByTestId(renderDialog(bundle), 'stroke-settings-select-all-filtered')!.props.onClick as
      () => void)();
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([8]));

    // Nothing listed: the action is disabled.
    const empty = watercolorListBundle({ listStrokes: () => [], playFrame: 12 });
    const emptyTree = renderDialog(empty.bundle);
    expect(findByTestId(emptyTree, 'stroke-settings-list-empty-frame')).toBeDefined();
    expect(
      findByTestId(emptyTree, 'stroke-settings-select-all-filtered')!.props.disabled,
    ).toBe(true);
  });

  it('the tip select narrows rows and an orphaned tip resets to All on a tool change', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    const tree = renderDialog(bundle);

    (findByTestId(tree, 'stroke-settings-tip-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'wc/flat-wash' } });
    expect(aquarelleStrokeTipFilter.value).toBe('wc/flat-wash');
    expect(strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
    ]);

    // Brush -> Eraser: wc/flat-wash is not offered under the lift tool.
    (findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'lift' } });
    expect(aquarelleStrokeToolFilter.value).toBe('lift');
    expect(aquarelleStrokeTipFilter.value).toBe('all');

    const liftTree = renderDialog(bundle);
    expect(strokeRows(liftTree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-8',
    ]);
    expect(findByTestId(liftTree, 'stroke-settings-tip-filter')).toBeUndefined();
  });

  it('a stored filter the rows do not offer renders as All and writes nothing', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    // A stale tool from a previous frame (this frame has no blender stroke).
    aquarelleStrokeToolFilter.value = 'blender';

    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-tool-filter')!.props.value).toBe('all');
    // The render body only DERIVES the effective value — it never normalizes.
    expect(aquarelleStrokeToolFilter.value).toBe('blender');
    expect(strokeRows(tree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
      'stroke-settings-stroke-8',
    ]);
  });

  it('shows the frame summary over the full listing, unaffected by the filters', () => {
    const { bundle } = watercolorListBundle({ playFrame: 12 });
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-list-summary')!.props.children).toBe(
      'F12 · 3 strokes · 2 paint · 1 erasers',
    );
    // The default Paint filter hides the lift, but the summary counts it.
    expect(strokeRows(tree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
    ]);
  });

  it('distinguishes an empty frame from a filter with no match', () => {
    const empty = watercolorListBundle({ playFrame: 12, listStrokes: () => [] });
    setAquarelleSelectMode(true);
    const emptyTree = renderDialog(empty.bundle);
    expect(findByTestId(emptyTree, 'stroke-settings-list-empty-frame')!.props.children).toBe(
      'No strokes on this frame.',
    );
    expect(findByTestId(emptyTree, 'stroke-settings-list-empty-filter')).toBeUndefined();
    expect(findByTestId(emptyTree, 'stroke-settings-list-summary')!.props.children).toBe(
      'F12 · 0 strokes · 0 paint · 0 erasers',
    );
    expect(strokeRows(emptyTree)).toEqual([]);

    // A paints-only frame under the Eraser filter: nothing matches.
    const paintsOnly = watercolorListBundle({
      playFrame: 12,
      listStrokes: () => [FRAME_STROKES[0]!, FRAME_STROKES[1]!],
    });
    setAquarelleStrokeTypeFilter('lift');
    const noMatchTree = renderDialog(paintsOnly.bundle);
    expect(findByTestId(noMatchTree, 'stroke-settings-list-empty-filter')!.props.children).toBe(
      'No strokes match this filter.',
    );
    expect(findByTestId(noMatchTree, 'stroke-settings-list-empty-frame')).toBeUndefined();
    expect(strokeRows(noMatchTree)).toEqual([]);
  });

  it('no offered tool/tip combination in the dialog yields zero rows', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');

    const toolOptionValues = (): string[] => {
      const select = findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!;
      return (childrenOf(select).filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[])
        .map((option) => option.props.value as string);
    };

    for (const tool of toolOptionValues()) {
      (findByTestId(renderDialog(bundle), 'stroke-settings-tool-filter')!.props.onChange as (
        event: unknown,
      ) => void)({ currentTarget: { value: tool } });
      const toolTree = renderDialog(bundle);
      expect(strokeRows(toolTree).length, `tool ${tool}`).toBeGreaterThan(0);

      const tipSelect = findByTestId(toolTree, 'stroke-settings-tip-filter');
      if (!tipSelect) continue;
      const tipOptionValues = (childrenOf(tipSelect)
        .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[])
        .map((option) => option.props.value as string);
      for (const tip of tipOptionValues) {
        (findByTestId(renderDialog(bundle), 'stroke-settings-tip-filter')!.props.onChange as (
          event: unknown,
        ) => void)({ currentTarget: { value: tip } });
        expect(strokeRows(renderDialog(bundle)).length, `tip ${tip} under ${tool}`).toBeGreaterThan(0);
      }
      // Reset the tip before the next tool iteration (a plain user move).
      (findByTestId(renderDialog(bundle), 'stroke-settings-tip-filter')!.props.onChange as (
        event: unknown,
      ) => void)({ currentTarget: { value: 'all' } });
    }
  });

  it('lives inside the app scroll area and keeps the chrome sentence case', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    const scroll = findComponent(
      tree,
      (props) => props.class === 'physics-paint-stroke-settings-scroll',
    );
    expect(scroll).toBeDefined();
    const listBody = findByTestId(scroll, 'stroke-settings-list');
    expect(listBody).toBeDefined();

    // 261112-lq4: the fine filters live INSIDE the List tab body — both
    // selects (and the summary) ride the same scroll area as the rows.
    expect(findByTestId(listBody, 'stroke-settings-fine-filters')).toBeDefined();
    expect(findByTestId(listBody, 'stroke-settings-tool-filter')).toBeDefined();
    expect(findByTestId(listBody, 'stroke-settings-list-summary')).toBeDefined();

    const rows = strokeRows(tree);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect((row.props.style as Record<string, unknown>).textTransform).toBe('none');
    }

    // They stay while a stroke is selected and leave with the List tab.
    setScriptStrokeSelection([7]);
    const editing = renderDialog(bundle);
    expect(findByTestId(editing, 'stroke-settings-fine-filters')).toBeDefined();
    expect(findByTestId(editing, 'stroke-settings-tool-filter')).toBeDefined();

    const geometry = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometry, 'stroke-settings-fine-filters')).toBeUndefined();
    expect(findByTestId(geometry, 'stroke-settings-tool-filter')).toBeUndefined();
  });

  it('the brush sheet renders none of the finer-filter chrome', () => {
    const { bundle } = createBundle();
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-fine-filters')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tool-filter')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tip-filter')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-color-filter')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-list-summary')).toBeUndefined();
  });

  // quick 261130-k7o: the third Colors filter — entries are the distinct
  // colours of the tip-filtered rows. It is a Studio popover (a native
  // <option> cannot paint a swatch in a WKWebView menu), and the type
  // filter stays read-only.
  it('renders the colour control after the tip select only when more than one colour is offered', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    const tree = renderDialog(bundle);

    const fineFilters = findByTestId(tree, 'stroke-settings-fine-filters')!;
    const directSelects = childrenOf(fineFilters).filter(
      (node) => (node as AnyVNode).type === 'select',
    ) as AnyVNode[];
    expect(directSelects.map((node) => node.props['data-testid'])).toEqual([
      'stroke-settings-tool-filter',
      'stroke-settings-tip-filter',
    ]);

    const trigger = findByTestId(tree, 'stroke-settings-color-filter')!;
    expect(trigger.type).toBe('button');
    expect(trigger.props['aria-label']).toBe('Color filter');
    expect(trigger.props['aria-haspopup']).toBe('menu');
    expect(trigger.props['aria-expanded']).toBe(false);
    expect(trigger.props.class).toContain('physics-paint-stroke-settings-select');
    expect(colorTriggerLabel(tree)).toBe(ALL_COLOR_FILTER_LABEL);
    // No swatch under All colors: a hollow outline read as a stray checkbox.
    expect(colorTriggerSwatch(tree)).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-color-menu')).toBeUndefined();
  });

  it('hides the colour control when the rows carry a single colour', () => {
    const single = watercolorListBundle({ listStrokes: () => [FRAME_STROKES[0]!] });
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    const tree = renderDialog(single.bundle);
    expect(findByTestId(tree, 'stroke-settings-color-filter')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-color-menu')).toBeUndefined();
  });

  it('the stored colour narrows the rows and paints the trigger swatch', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');

    aquarelleStrokeColorFilter.value = '#00bb00';

    const filtered = renderDialog(bundle);
    expect(strokeRows(filtered).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
    ]);
    expect(colorTriggerLabel(filtered)).toBe('#00bb00');
    expect(
      (colorTriggerSwatch(filtered)!.props.style as Record<string, unknown>).backgroundColor,
    ).toBe('#00bb00');

    aquarelleStrokeColorFilter.value = 'all';
    const cleared = renderDialog(bundle);
    expect(strokeRows(cleared).length).toBe(3);
    expect(colorTriggerSwatch(cleared)).toBeUndefined();
  });

  it('the popover lists every colour with a swatch and picking one calls onSelect', () => {
    // The trigger owns its open state, so the popover is exercised on the
    // component itself: open it, then read the menu it mounts.
    const options = Object.freeze(['#aa0000', '#00bb00', '#0000cc']);
    const picked: string[] = [];
    const onClickTarget = {
      currentTarget: { getBoundingClientRect: () => ({ left: 40, bottom: 100, width: 120 }) },
    };

    hooks.beginRender();
    const closed = StrokeColorFilterSelect({
      value: 'all',
      options,
      onSelect: (next) => picked.push(next),
    });
    expect(findByTestId(closed, 'stroke-settings-color-menu')).toBeUndefined();
    (findByTestId(closed, 'stroke-settings-color-filter')!.props.onClick as (
      event: unknown,
    ) => void)(onClickTarget);

    hooks.beginRender();
    const open = StrokeColorFilterSelect({
      value: 'all',
      options,
      onSelect: (next) => picked.push(next),
    });
    expect(findByTestId(open, 'stroke-settings-color-filter')!.props['aria-expanded']).toBe(true);
    const menu = findByTestId(open, 'stroke-settings-color-menu')!;
    expect(menu).toBeDefined();
    const optionRows = childrenOf(menu).filter((node) => {
      const vnode = node as AnyVNode;
      return vnode.type === 'button' && String(vnode.props?.['data-testid'] ?? '')
        .startsWith('stroke-settings-color-option-');
    }) as AnyVNode[];
    expect(optionRows.map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-color-option-all',
      'stroke-settings-color-option-#aa0000',
      'stroke-settings-color-option-#00bb00',
      'stroke-settings-color-option-#0000cc',
    ]);
    // Every colour row paints its own swatch; All colors carries none.
    const rowSwatches = optionRows.map((row) => childrenOf(row).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').includes('physics-paint-stroke-settings-list-dot');
    }) as AnyVNode | undefined);
    expect(rowSwatches[0]).toBeUndefined();
    expect(
      rowSwatches.map((swatch) => (swatch?.props.style as Record<string, unknown> | undefined)
        ?.backgroundColor),
    ).toEqual([undefined, '#aa0000', '#00bb00', '#0000cc']);

    (optionRows[2]!.props.onClick as () => void)();
    expect(picked).toEqual(['#00bb00']);
  });

  it('a stored colour the rows no longer offer renders as All and writes nothing', () => {
    const { bundle } = watercolorListBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');
    // A stale colour from a previous frame (no row of this frame wears it).
    aquarelleStrokeColorFilter.value = '#123456';

    const tree = renderDialog(bundle);
    expect(colorTriggerLabel(tree)).toBe(ALL_COLOR_FILTER_LABEL);
    // The render body only DERIVES the effective value — it never normalizes.
    expect(aquarelleStrokeColorFilter.value).toBe('#123456');
    expect(strokeRows(tree).length).toBe(3);
  });

  it('changing the tip or the tool re-resolves the colour and never empties the list', () => {
    // Crossed fixture: round is red only, flat is green only; the lifts carry
    // blue and yellow, so a tool change still offers more than one colour.
    const crossed = Object.freeze([
      frameStroke(7, {
        serial: 1,
        stackPosition: 4,
        stackTotal: 4,
        color: '#ff0000',
        brushId: 'wc/round-medium',
      }),
      frameStroke(9, {
        serial: 2,
        stackPosition: 3,
        stackTotal: 4,
        color: '#00ff00',
        brushId: 'wc/flat-wash',
      }),
      frameStroke(8, {
        serial: 3,
        stackPosition: 2,
        stackTotal: 4,
        color: '#0000ff',
        kind: 'lift',
        tool: 'lift',
        brushId: 'round',
      }),
      frameStroke(10, {
        serial: 4,
        stackPosition: 1,
        stackTotal: 4,
        color: '#ffee00',
        kind: 'lift',
        tool: 'lift',
        brushId: 'round',
      }),
    ]);
    const { bundle } = watercolorListBundle({ listStrokes: () => [...crossed] });
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('all');

    // Store the red; the list narrows to the round-tip stroke.
    aquarelleStrokeColorFilter.value = '#ff0000';
    expect(aquarelleStrokeColorFilter.value).toBe('#ff0000');
    expect(strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-7',
    ]);

    // Tip change to the green-only tip: red is not offered by its rows, so
    // the effective colour reads All, the stored value is never rewritten and
    // the rows never empty. One colour left → the select hides.
    (findByTestId(renderDialog(bundle), 'stroke-settings-tip-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'wc/flat-wash' } });
    const greenTree = renderDialog(bundle);
    expect(aquarelleStrokeColorFilter.value).toBe('#ff0000');
    expect(findByTestId(greenTree, 'stroke-settings-color-filter')).toBeUndefined();
    expect(strokeRows(greenTree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-9',
    ]);

    // Back to All tips: the stored red is offered again and re-applies.
    setAquarelleStrokeTipFilter('all');
    const allTips = renderDialog(bundle);
    expect(colorTriggerLabel(allTips)).toBe('#ff0000');
    expect(strokeRows(allTips).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-7',
    ]);

    // Tool change to Eraser: red is not offered under the lift rows, so the
    // select reads All (two lift colours keep it mounted) and rows never empty.
    (findByTestId(allTips, 'stroke-settings-tool-filter')!.props.onChange as (
      event: unknown,
    ) => void)({ currentTarget: { value: 'lift' } });
    const liftTree = renderDialog(bundle);
    expect(aquarelleStrokeColorFilter.value).toBe('#ff0000');
    expect(colorTriggerLabel(liftTree)).toBe(ALL_COLOR_FILTER_LABEL);
    expect(strokeRows(liftTree).map((row) => row.props['data-testid'])).toEqual([
      'stroke-settings-stroke-10',
      'stroke-settings-stroke-8',
    ]);
  });

  it('pins the sentence-case CSS for the selects and the rows', () => {
    expect(cssSource).toMatch(
      /\.physics-paint-stroke-settings-select\s*\{[^}]*text-transform:\s*none/s,
    );
    expect(cssSource).toMatch(
      /\.physics-paint-stroke-settings-list-row\s*\{[^}]*text-transform:\s*none/s,
    );
  });

  // ============================================================
  //  261210-mto — with the Studio seam injected, the Tool select
  //  routes the ONE shared type scope (rows, selection and the
  //  live filter the overlay/hit-test read) instead of only
  //  narrowing the list.
  // ============================================================

  describe('261210-mto — the tool select routes the type scope through the bundle seam', () => {
    const PAINT_STROKE_ID = 7;
    const LIFT_STROKE_ID = 8;

    /** The RECORDED counterpart of one frame stroke (kind drives the prune). */
    function recordedStroke(tool: 'brush' | 'lift'): AquarelleStroke {
      return {
        tool,
        color: '#103c65',
        params: { size: 12 },
        brushId: 'round',
        points: [{ x: 0.25, y: 0.5, p: 1, tx: 0, ty: 0, tw: 0 }],
        timestamp: 0,
        playFrame: 3,
      };
    }

    /** The routed bundle: the Studio's seam, wired to the ONE setter. */
    function routedBundle() {
      return watercolorListBundle({ setStrokeTypeFilter: setAquarelleStrokeTypeFilter });
    }

    function toolSelect(tree: unknown): AnyVNode {
      return findByTestId(tree, 'stroke-settings-tool-filter')!;
    }

    function toolOptionNodes(tree: unknown): AnyVNode[] {
      return childrenOf(toolSelect(tree))
        .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[];
    }

    function rowTestIds(tree: unknown): unknown[] {
      return strokeRows(tree).map((row) => row.props['data-testid']);
    }

    // The setter prunes through the RECORDED entries — reseed per case so no
    // selection/record state leaks between cases.
    beforeEach(() => {
      resetAquarelleRecordState();
    });

    afterEach(() => {
      resetAquarelleRecordState();
    });

    it('offers Eraser under the default paint scope [HEAD=not-offered EXPECT=offered]', () => {
      const { bundle } = routedBundle();
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');

      const tree = renderDialog(bundle);
      expect(toolOptionNodes(tree).map((option) => option.props.value)).toEqual([
        'all',
        'paint',
        'brush',
        'lift',
      ]);
      expect(toolOptionNodes(tree).map((option) => option.props.children)).toEqual([
        ALL_STROKES_FILTER_LABEL,
        'Paint',
        'Medium',
        'Eraser',
      ]);
      // quick 261220-egc: the dropdown displays the default paint scope truthfully.
      expect(toolSelect(tree).props.value).toBe('paint');
      // The ROWS still follow the current scope: the eraser row stays hidden
      // until its scope is applied.
      expect(rowTestIds(tree)).toEqual([
        'stroke-settings-stroke-9',
        'stroke-settings-stroke-7',
      ]);
    });

    it('choosing Eraser flips the shared scope, prunes the selection and lists the eraser row', () => {
      recordAquarelleStroke(PAINT_STROKE_ID, recordedStroke('brush'));
      recordAquarelleStroke(LIFT_STROKE_ID, recordedStroke('lift'));
      const { bundle } = routedBundle();
      setAquarelleSelectMode(true);
      setScriptStrokeSelection([PAINT_STROKE_ID]);
      setAquarelleStrokeTipFilter('wc/round-medium');

      (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
        currentTarget: { value: 'lift' },
      });

      // The seam flipped the ONE shared scope the edition port reads live.
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      expect(aquarelleStrokeToolFilter.value).toBe('lift');
      // The real scope change reset the finer filters; the tip write ran after.
      expect(aquarelleStrokeTipFilter.value).toBe('all');
      // The paint id left the selection: the new scope cannot show it.
      expect(scriptSelectedStrokeIds.value).toEqual(new Set());

      const filtered = renderDialog(bundle);
      expect(toolSelect(filtered).props.value).toBe('lift');
      expect(rowTestIds(filtered)).toEqual([`stroke-settings-stroke-${LIFT_STROKE_ID}`]);
    });

    it('choosing Medium from the lift scope flips back to the paint rows', () => {
      const { bundle } = routedBundle();
      setAquarelleSelectMode(true);
      setAquarelleStrokeTypeFilter('lift');
      setAquarelleStrokeToolFilter('lift');

      (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
        currentTarget: { value: 'brush' },
      });

      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
      expect(aquarelleStrokeToolFilter.value).toBe('brush');
      expect(rowTestIds(renderDialog(bundle))).toEqual([
        'stroke-settings-stroke-9',
        'stroke-settings-stroke-7',
      ]);
    });

    it('choosing All tools flips the scope to all and lists every stroke, topmost-first', () => {
      const { bundle } = routedBundle();
      setAquarelleSelectMode(true);
      setAquarelleStrokeTypeFilter('lift');

      (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
        currentTarget: { value: 'all' },
      });

      expect(aquarelleStrokeTypeFilter.value).toBe('all');
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(rowTestIds(renderDialog(bundle))).toEqual([
        'stroke-settings-stroke-9',
        'stroke-settings-stroke-7',
        'stroke-settings-stroke-8',
      ]);
    });

    it('keeps the dropdown truthful through a Tab cycle on the same signal', () => {
      const { bundle } = routedBundle();
      setAquarelleSelectMode(true);

      // The gesture writes the shared scope; the Tab cycle moves on from it.
      (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
        currentTarget: { value: 'lift' },
      });
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      expect(aquarelleStrokeToolFilter.value).toBe('lift');

      // lift -> all: the real change resets the stored fine filters.
      expect(cycleAquarelleStrokeTypeFilter()).toBe('all');
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      const cycled = renderDialog(bundle);
      expect(toolSelect(cycled).props.value).toBe('all');
      expect(rowTestIds(cycled)).toEqual([
        'stroke-settings-stroke-9',
        'stroke-settings-stroke-7',
        'stroke-settings-stroke-8',
      ]);
    });
  });
});

// ============================================================
//  quick 261220-egc — Photo / Paint / All strokes filters.
//
//  The List tab's Tool filter gains 'All strokes' (the relabelled
//  'all' option, listing every stroke: paint + erasers), 'Photo'
//  (offered ONLY when the frame has photo placements; display-only,
//  routes no scope write) and scope-truthful 'Paint' / 'Eraser'
//  display: a stored fine filter the rows do not offer resolves
//  read-only to the active type scope (default paint -> 'paint',
//  lift -> 'lift', scope all -> 'all').
// ============================================================

describe('quick 261220-egc — Photo / Paint / All strokes filters', () => {
  function frameStroke(
    mutationId: number,
    overrides: Partial<SelectableScriptStroke>,
  ): SelectableScriptStroke {
    return {
      ...selectableStroke(mutationId, { x: 0, y: 0, width: 100, height: 100 }),
      ...overrides,
    };
  }

  /** A mixed frame: two paints and one lift, distinct positions and tips. */
  const FRAME_STROKES: readonly SelectableScriptStroke[] = Object.freeze([
    frameStroke(7, {
      serial: 1,
      stackPosition: 2,
      stackTotal: 3,
      color: '#aa0000',
      brushId: 'wc/round-medium',
    }),
    frameStroke(9, {
      serial: 2,
      stackPosition: 1,
      stackTotal: 3,
      color: '#00bb00',
      brushId: 'wc/flat-wash',
      customResponse: true,
    }),
    frameStroke(8, {
      serial: 3,
      stackPosition: 3,
      stackTotal: 3,
      color: '#0000cc',
      kind: 'lift',
      tool: 'lift',
      brushId: 'round',
    }),
  ]);

  function listBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [...FRAME_STROKES],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      ...overrides,
    });
  }

  /** The Studio seam: the Tool select routes the ONE shared type scope. */
  function routedBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return listBundle({ setStrokeTypeFilter: setAquarelleStrokeTypeFilter, ...overrides });
  }

  function photoRow(photoId: number, overrides: Partial<PhotoObjectRow> = {}): PhotoObjectRow {
    return {
      photoId,
      label: `Photo ${photoId}`,
      designated: false,
      opacityPercent: 50,
      ...overrides,
    };
  }

  function toolSelect(tree: unknown): AnyVNode {
    return findByTestId(tree, 'stroke-settings-tool-filter')!;
  }

  function toolOptionNodes(tree: unknown): AnyVNode[] {
    return childrenOf(toolSelect(tree))
      .filter((node) => (node as AnyVNode).type === 'option') as AnyVNode[];
  }

  function rowTestIds(tree: unknown): unknown[] {
    return strokeRows(tree).map((row) => row.props['data-testid']);
  }

  it('labels the three new filter constants in mixed case', () => {
    expect(ALL_STROKES_FILTER_LABEL).toBe('All strokes');
    expect(PAINT_FILTER_LABEL).toBe('Paint');
    expect(PHOTO_FILTER_LABEL).toBe('Photo');
  });

  it('lists Photo (when placements exist), then Paint (when a paint-kind row exists), then the categories', () => {
    expect(listStrokeToolOptions([])).toEqual([]);
    expect(listStrokeToolOptions(FRAME_STROKES)).toEqual(['paint', 'brush', 'lift']);
    expect(listStrokeToolOptions(FRAME_STROKES, { hasPhotos: true })).toEqual([
      'photo',
      'paint',
      'brush',
      'lift',
    ]);
    // A lift-only frame offers Photo + the lift category, never Paint.
    expect(listStrokeToolOptions([FRAME_STROKES[2]!], { hasPhotos: true })).toEqual([
      'photo',
      'lift',
    ]);
  });

  it('filters paint rows by kind and photo matches no stroke row', () => {
    const ids = (rows: readonly SelectableScriptStroke[]) => rows.map((row) => row.mutationId);
    expect(ids(filterStrokeListRows(FRAME_STROKES, { tool: 'paint', tip: 'all', color: 'all' })))
      .toEqual([7, 9]);
    expect(filterStrokeListRows(FRAME_STROKES, { tool: 'photo', tip: 'all', color: 'all' }))
      .toEqual([]);
    expect(ids(filterStrokeListRows(FRAME_STROKES, { tool: 'all', tip: 'all', color: 'all' })))
      .toEqual([7, 9, 8]);
  });

  it('labels Paint, Photo and All strokes through strokeToolFilterLabel', () => {
    expect(strokeToolFilterLabel('paint')).toBe('Paint');
    expect(strokeToolFilterLabel('photo')).toBe('Photo');
    expect(strokeToolFilterLabel('all')).toBe('All strokes');
  });

  it('maps Paint to the paint scope and Photo to no scope write', () => {
    expect(strokeToolImpliedTypeFilter('paint')).toBe('paint');
    expect(strokeToolImpliedTypeFilter('photo')).toBeNull();
    expect(strokeToolImpliedTypeFilter('all')).toBe('all');
    expect(strokeToolImpliedTypeFilter('lift')).toBe('lift');
  });

  it('the default paint entry displays Paint and lists the two paint strokes', () => {
    const { bundle } = listBundle();
    setAquarelleSelectMode(true);

    const tree = renderDialog(bundle);
    expect(toolSelect(tree).props.value).toBe('paint');
    expect(toolOptionNodes(tree).map((option) => option.props.value)).toEqual([
      'all',
      'paint',
      'brush',
    ]);
    expect(toolOptionNodes(tree).map((option) => option.props.children)).toEqual([
      ALL_STROKES_FILTER_LABEL,
      'Paint',
      'Medium',
    ]);
    expect(rowTestIds(tree)).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
    ]);
  });

  it('offers Photo only when the frame has photo placements', () => {
    const withPhoto = listBundle({ listPhotoObjects: () => [photoRow(1)] });
    setAquarelleSelectMode(true);
    const withPhotoTree = renderDialog(withPhoto.bundle);
    expect(toolOptionNodes(withPhotoTree).map((option) => option.props.value)).toEqual([
      'all',
      'photo',
      'paint',
      'brush',
    ]);
    expect(toolOptionNodes(withPhotoTree).map((option) => option.props.children)).toEqual([
      ALL_STROKES_FILTER_LABEL,
      'Photo',
      'Paint',
      'Medium',
    ]);

    const withoutPhoto = listBundle();
    const withoutPhotoTree = renderDialog(withoutPhoto.bundle);
    expect(toolOptionNodes(withoutPhotoTree).map((option) => option.props.value)).not.toContain(
      'photo',
    );
  });

  it('picking Photo keeps the photo row, hides the strokes and disables Select all without a scope write', () => {
    const { bundle } = routedBundle({ listPhotoObjects: () => [photoRow(1)] });
    setAquarelleSelectMode(true);
    expect(aquarelleStrokeTypeFilter.value).toBe('paint');

    (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
      currentTarget: { value: 'photo' },
    });
    expect(aquarelleStrokeToolFilter.value).toBe('photo');
    // Photo is display-only: NO scope write crosses the seam.
    expect(aquarelleStrokeTypeFilter.value).toBe('paint');

    const tree = renderDialog(bundle);
    expect(toolSelect(tree).props.value).toBe('photo');
    expect(findByTestId(tree, 'stroke-settings-photo-row-1')).toBeDefined();
    expect(strokeRows(tree)).toEqual([]);
    expect(findByTestId(tree, 'stroke-settings-list-empty-frame')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-list-empty-filter')).toBeUndefined();
    expect(
      findByTestId(tree, 'stroke-settings-select-all-filtered')!.props.disabled,
    ).toBe(true);
  });

  it('picking All strokes through the routed seam flips the scope to all and lists every stroke', () => {
    const { bundle } = routedBundle();
    setAquarelleSelectMode(true);

    (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
      currentTarget: { value: 'all' },
    });
    expect(aquarelleStrokeTypeFilter.value).toBe('all');
    expect(aquarelleStrokeToolFilter.value).toBe('all');

    const tree = renderDialog(bundle);
    expect(toolSelect(tree).props.value).toBe('all');
    expect(toolOptionNodes(tree).map((option) => option.props.value)).toEqual([
      'all',
      'paint',
      'brush',
      'lift',
    ]);
    expect(rowTestIds(tree)).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
      'stroke-settings-stroke-8',
    ]);
  });

  it('picking Paint from the lift scope flips back to the paint scope and rows', () => {
    const { bundle } = routedBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('lift');

    (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
      currentTarget: { value: 'paint' },
    });
    expect(aquarelleStrokeTypeFilter.value).toBe('paint');
    expect(aquarelleStrokeToolFilter.value).toBe('paint');

    const tree = renderDialog(bundle);
    expect(toolSelect(tree).props.value).toBe('paint');
    expect(rowTestIds(tree)).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
    ]);
  });

  it('the seam-less bundle displays the active lift scope truthfully as Eraser', () => {
    const { bundle } = listBundle();
    setAquarelleSelectMode(true);
    setAquarelleStrokeTypeFilter('lift');

    const tree = renderDialog(bundle);
    expect(toolSelect(tree).props.value).toBe('lift');
    const options = toolOptionNodes(tree);
    expect(options.map((option) => option.props.value)).toEqual(['all', 'lift']);
    expect(options.map((option) => option.props.children)).toEqual([
      ALL_STROKES_FILTER_LABEL,
      'Eraser',
    ]);
  });

  it('the Select all control is a visible labelled button with the --labelled chrome', () => {
    const { bundle } = listBundle();
    setAquarelleSelectMode(true);

    const tree = renderDialog(bundle);
    const selectAll = findByTestId(tree, 'stroke-settings-select-all-filtered');
    expect(selectAll, 'select-all button').toBeDefined();
    expect(selectAll!.props.type).toBe('button');
    expect(selectAll!.props['aria-label']).toBe('Select all filtered strokes');
    expect(selectAll!.props.title).toBe('Select all filtered strokes');
    const className = String(selectAll!.props.class);
    expect(className).toContain('physics-paint-stroke-settings-header-button');
    expect(className).toContain('physics-paint-stroke-settings-header-button--labelled');

    const children = childrenOf(selectAll);
    const icon = children.find((node) => (node as AnyVNode).type === ListChecks) as
      | AnyVNode
      | undefined;
    expect(icon, 'Missing lucide ListChecks icon on the Select all button').toBeDefined();
    expect(icon!.props['aria-hidden']).toBe('true');
    const label = children.find((node) => (node as AnyVNode).type === 'span') as
      | AnyVNode
      | undefined;
    expect(label, 'Missing visible Select all label').toBeDefined();
    expect(label!.props.children).toBe('Select all');
    // The word follows the icon.
    expect(children.indexOf(label!)).toBeGreaterThan(children.indexOf(icon!));
  });

  it('All strokes + Select all selects every listed stroke id (never the photo); Photo disables it', () => {
    const { bundle } = routedBundle({ listPhotoObjects: () => [photoRow(1)] });
    setAquarelleSelectMode(true);

    (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
      currentTarget: { value: 'all' },
    });
    const allTree = renderDialog(bundle);
    expect(findByTestId(allTree, 'stroke-settings-photo-row-1')).toBeDefined();
    expect(rowTestIds(allTree)).toEqual([
      'stroke-settings-stroke-9',
      'stroke-settings-stroke-7',
      'stroke-settings-stroke-8',
    ]);
    const selectAll = findByTestId(allTree, 'stroke-settings-select-all-filtered')!;
    expect(selectAll.props.disabled).toBe(false);
    (selectAll.props.onClick as () => void)();
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9, 7, 8]));
    // The photo row carries no mutationId: nothing else enters the selection.
    expect(scriptSelectedStrokeIds.value.size).toBe(3);

    // Picking Photo: the photo row stays, no stroke rows list, the button is
    // natively disabled.
    (toolSelect(renderDialog(bundle)).props.onChange as (event: unknown) => void)({
      currentTarget: { value: 'photo' },
    });
    const photoTree = renderDialog(bundle);
    expect(findByTestId(photoTree, 'stroke-settings-photo-row-1')).toBeDefined();
    expect(strokeRows(photoTree)).toEqual([]);
    expect(
      findByTestId(photoTree, 'stroke-settings-select-all-filtered')!.props.disabled,
    ).toBe(true);
  });
});

// ============================================================
//  quick 261112-lq4 — the FOUR-TAB sheet. The 261101-jmm list
//  ↔ settings view gate is retired: List is a tab in the ONE
//  pinned row (List | Geometry | Stack | Curve), watercolor
//  defaults to it, and an unavailable tab is never rendered.
//  The requested tab is pure render derivation — an availability
//  dip falls back without writing, so the request returns when
//  the tab does.
// ============================================================

describe('261112-lq4 four-tab stroke settings sheet', () => {
  const FRAME_STROKES: readonly SelectableScriptStroke[] = Object.freeze([
    selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 }),
    selectableStroke(9, { x: 20, y: 20, width: 60, height: 60 }),
  ]);

  function sheetBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [...FRAME_STROKES],
      readAppearance: (ids) => ids.map((id) => appearance(id, { size: 12 })),
      ...overrides,
    });
  }

  it('defaults to the List tab', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle();
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(true);
    expect(findByTestId(tree, 'stroke-settings-tab-geometry')!.props['aria-selected']).toBe(
      false,
    );
    expect(findByTestId(tree, 'stroke-settings-list')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-geometry')).toBeUndefined();
    expect(strokeRows(tree).map((row) => row.props['data-testid'])).toContain(
      'stroke-settings-stroke-9',
    );
  });

  it('keeps the clicked tab across a non-empty selection change', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle();
    const geometryTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometryTree, 'stroke-settings-tab-geometry')!.props['aria-selected'])
      .toBe(true);

    // Add a row while already on Geometry: the requested tab stands.
    setScriptStrokeSelection([9, 7]);
    const widened = renderDialog(bundle);
    expect(findByTestId(widened, 'stroke-settings-geometry')).toBeDefined();
    expect(findByTestId(widened, 'stroke-settings-list')).toBeUndefined();

    // Remove a row: still Geometry.
    setScriptStrokeSelection([7]);
    const narrowed = renderDialog(bundle);
    expect(findByTestId(narrowed, 'stroke-settings-geometry')).toBeDefined();
    expect(findByTestId(narrowed, 'stroke-settings-list')).toBeUndefined();
  });

  it('renders the filter dropdowns and summary in the List tab only', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle();

    const listTree = renderDialog(bundle);
    expect(findByTestId(listTree, 'stroke-settings-fine-filters')).toBeDefined();
    expect(findByTestId(listTree, 'stroke-settings-list-summary')).toBeDefined();

    const geometryTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometryTree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(geometryTree, 'stroke-settings-fine-filters')).toBeUndefined();
    expect(findByTestId(geometryTree, 'stroke-settings-list-summary')).toBeUndefined();
  });

  it('the brush sheet has no List tab and no Curve tab, Geometry selected', () => {
    const { bundle } = createBundle({
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
    });
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    expect(findByTestId(tree, 'stroke-settings-tab-list')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tab-curve')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(tree, 'stroke-settings-tab-geometry')!.props['aria-selected']).toBe(
      true,
    );
    expect(findByTestId(tree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-delete-selection')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-filter')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-geometry')).toBeDefined();
  });

  // ── 261101-jmm Task 2: multi-select + trashes ────────────────────

  function clickRow(tree: unknown, mutationId: number, event: Record<string, unknown>): void {
    // The card owns the press (the serial lives outside the button, past the
    // trash), so the item is the click target; a button press bubbles to it.
    const row = findByTestId(tree, `stroke-settings-row-${mutationId}`);
    expect(row, `row ${mutationId}`).toBeDefined();
    (row!.props.onClick as (event: unknown) => void)({
      shiftKey: false,
      metaKey: false,
      ctrlKey: false,
      ...event,
    });
  }

  function deleteStub(): ReturnType<typeof vi.fn> {
    return vi.fn();
  }

  it('resolves the inclusive DISPLAYED range and rejects invalid indices', () => {
    expect(resolveStrokeListRange([9, 7, 8], 0, 2)).toEqual([9, 7, 8]);
    expect(resolveStrokeListRange([9, 7, 8], 2, 0)).toEqual([9, 7, 8]);
    expect(resolveStrokeListRange([9, 7, 8], 0, 1)).toEqual([9, 7]);
    expect(resolveStrokeListRange([9, 7, 8], 1, 1)).toEqual([7]);
    expect(resolveStrokeListRange([9, 7, 8], 1, 2)).toEqual([7, 8]);
    expect(resolveStrokeListRange([], 0, 0)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], -1, 0)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], 0, -1)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], 0.5, 1)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], 0, 1.5)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], 0, 2)).toEqual([]);
    expect(resolveStrokeListRange([9, 7], 2, 0)).toEqual([]);
  });

  it('plain replaces, Cmd and Ctrl toggle, Shift takes the displayed range', () => {
    setAquarelleSelectMode(true);
    const { bundle } = sheetBundle();
    // Displayed order is topmost-first: 7 then 9 (equal positions, serial tie).
    expect(
      strokeRows(renderDialog(bundle)).map((row) => row.props['data-testid']),
    ).toEqual(['stroke-settings-stroke-7', 'stroke-settings-stroke-9']);

    clickRow(renderDialog(bundle), 9, {});
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));

    // Cmd+click adds; the anchor moves to that row.
    clickRow(renderDialog(bundle), 7, { metaKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9, 7]));

    // Ctrl+click toggles too.
    clickRow(renderDialog(bundle), 9, { ctrlKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7]));

    // Shift from the anchor (row 9 = index 1) to row 7 (index 0): the whole
    // inclusive displayed range, in DISPLAYED order.
    clickRow(renderDialog(bundle), 7, { shiftKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7, 9]));

    // Cmd on row 7 removes it and re-anchors on index 0; Shift to row 9 then
    // takes the forward range again.
    clickRow(renderDialog(bundle), 7, { metaKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));
    clickRow(renderDialog(bundle), 9, { shiftKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7, 9]));

    // Anchor on row 9 (index 1), Shift back to row 7 (index 0): the range is
    // still emitted in DISPLAYED order.
    clickRow(renderDialog(bundle), 9, { metaKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7]));
    clickRow(renderDialog(bundle), 7, { shiftKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7, 9]));

    // Single-row range: Shift on the anchor itself.
    clickRow(renderDialog(bundle), 9, { shiftKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));
  });

  it('Shift before any plain or Cmd click behaves as a plain click', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7, 9]);
    const { bundle } = sheetBundle();
    clickRow(renderDialog(bundle), 7, { shiftKey: true });
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([7]));
  });

  it('marks a selected row wrapper with is-selected', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const tree = renderDialog(sheetBundle().bundle);
    expect(findByTestId(tree, 'stroke-settings-row-9')!.props.class).toContain('is-selected');
    expect(findByTestId(tree, 'stroke-settings-row-7')!.props.class).not.toContain('is-selected');
  });

  it('a row trash deletes only its own stroke and never touches the selection', () => {
    const deleteStrokes = deleteStub();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle({ deleteStrokes });
    const tree = renderDialog(bundle);

    const trash = findByTestId(tree, 'stroke-settings-row-delete-7')!;
    expect(trash).toBeDefined();
    expect(trash.props['aria-label']).toBe('Delete stroke #7');

    const stopPointerDown = vi.fn();
    (trash.props.onPointerDown as (event: unknown) => void)({ stopPropagation: stopPointerDown });
    expect(stopPointerDown).toHaveBeenCalledTimes(1);

    const stopClick = vi.fn();
    (trash.props.onClick as (event: unknown) => void)({ stopPropagation: stopClick });
    expect(stopClick).toHaveBeenCalledTimes(1);
    expect(deleteStrokes).toHaveBeenCalledWith([7]);
    // No selection setter ran: the other row stays exactly as selected.
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));
  });

  // quick 261130-rvr (UAT fix): the row actions follow the canvas Alt+click
  // law — a pressed row that belongs to the selection acts on the WHOLE
  // selection (every handler batches its ids into one undo), a row outside the
  // selection acts alone, and the eye targets the pressed row's state.
  it('a row action covers the whole selection when its row is selected', () => {
    const deleteStrokes = deleteStub();
    const duplicateStrokes = duplicateStub();
    const setStrokesHidden = vi.fn();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9, 7]);
    const { bundle } = sheetBundle({ deleteStrokes, duplicateStrokes, setStrokesHidden });
    const tree = renderDialog(bundle);

    const eye = findByTestId(tree, 'stroke-settings-row-visibility-9')!;
    expect(eye.props['aria-label']).toBe('Hide 2 selected strokes');
    (eye.props.onClick as (event: unknown) => void)({ stopPropagation: vi.fn() });
    expect(setStrokesHidden).toHaveBeenCalledWith([9, 7], true);

    const duplicate = findByTestId(tree, 'stroke-settings-row-duplicate-7')!;
    expect(duplicate.props['aria-label']).toBe('Duplicate 2 selected strokes');
    (duplicate.props.onClick as (event: unknown) => void)({ stopPropagation: vi.fn() });
    expect(duplicateStrokes).toHaveBeenCalledWith([9, 7]);

    const trash = findByTestId(tree, 'stroke-settings-row-delete-9')!;
    expect(trash.props['aria-label']).toBe('Delete 2 selected strokes');
    (trash.props.onClick as (event: unknown) => void)({ stopPropagation: vi.fn() });
    expect(deleteStrokes).toHaveBeenCalledWith([9, 7]);
    // The selection is the action's scope, never its side effect.
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9, 7]));
  });

  it('a row outside the selection keeps the single-row action', () => {
    const setStrokesHidden = vi.fn();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle({ setStrokesHidden });
    const tree = renderDialog(bundle);

    const eye = findByTestId(tree, 'stroke-settings-row-visibility-7')!;
    expect(eye.props['aria-label']).toBe('Hide stroke #7');
    (eye.props.onClick as (event: unknown) => void)({ stopPropagation: vi.fn() });
    expect(setStrokesHidden).toHaveBeenCalledWith([7], true);
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));
  });

  it('shows the whole selection back when the pressed row is hidden', () => {
    const setStrokesHidden = vi.fn();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9, 7]);
    const { bundle } = sheetBundle({
      setStrokesHidden,
      listStrokes: () => [FRAME_STROKES[0]!, { ...FRAME_STROKES[1]!, hidden: true }],
    });
    const tree = renderDialog(bundle);

    const eye = findByTestId(tree, 'stroke-settings-row-visibility-9')!;
    expect(eye.props['aria-label']).toBe('Show 2 selected strokes');
    expect(eye.props['aria-pressed']).toBe(true);
    (eye.props.onClick as (event: unknown) => void)({ stopPropagation: vi.fn() });
    expect(setStrokesHidden).toHaveBeenCalledWith([9, 7], false);
  });

  it('the global trash is disabled below two strokes and deletes the whole selection', () => {
    const deleteStrokes = deleteStub();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle({ deleteStrokes });

    const one = renderDialog(bundle);
    expect(findByTestId(one, 'stroke-settings-delete-selection')!.props.disabled).toBe(true);

    setScriptStrokeSelection([9, 7]);
    const two = renderDialog(bundle);
    const globalTrash = findByTestId(two, 'stroke-settings-delete-selection')!;
    expect(globalTrash.props.disabled).toBe(false);

    const stopPointerDown = vi.fn();
    (globalTrash.props.onPointerDown as (event: unknown) => void)({
      stopPropagation: stopPointerDown,
    });
    expect(stopPointerDown).toHaveBeenCalledTimes(1);

    (globalTrash.props.onClick as () => void)();
    expect(deleteStrokes).toHaveBeenCalledWith([9, 7]);
  });

  // ── quick 261116-u63: duplicate affordances ─────────────────────

  function duplicateStub(): ReturnType<typeof vi.fn> {
    return vi.fn();
  }

  it('a row duplicate clones only its own stroke and never touches the selection', () => {
    const duplicateStrokes = duplicateStub();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const { bundle } = sheetBundle({ duplicateStrokes });
    const tree = renderDialog(bundle);

    const duplicate = findByTestId(tree, 'stroke-settings-row-duplicate-7')!;
    expect(duplicate).toBeDefined();
    expect(duplicate.props['aria-label']).toBe('Duplicate stroke #7');
    expect(duplicate.props.title).toBe('Duplicate stroke #7');
    expect(duplicate.props.disabled).toBeUndefined();

    const stopPointerDown = vi.fn();
    (duplicate.props.onPointerDown as (event: unknown) => void)({
      stopPropagation: stopPointerDown,
    });
    expect(stopPointerDown).toHaveBeenCalledTimes(1);

    const stopClick = vi.fn();
    (duplicate.props.onClick as (event: unknown) => void)({ stopPropagation: stopClick });
    expect(stopClick).toHaveBeenCalledTimes(1);
    expect(duplicateStrokes).toHaveBeenCalledWith([7]);
    // No selection setter ran: the other row stays exactly as selected.
    expect(scriptSelectedStrokeIds.value).toEqual(new Set([9]));

    // One button per row.
    expect(findByTestId(tree, 'stroke-settings-row-duplicate-9')).toBeDefined();
  });

  it('the header duplicate is gated on the member, disabled below two and clones the whole selection', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9]);
    const absent = renderDialog(sheetBundle().bundle);
    expect(findByTestId(absent, 'stroke-settings-duplicate-selection')).toBeUndefined();

    const duplicateStrokes = duplicateStub();
    const { bundle } = sheetBundle({ duplicateStrokes });

    const one = renderDialog(bundle);
    expect(findByTestId(one, 'stroke-settings-duplicate-selection')!.props.disabled).toBe(true);

    setScriptStrokeSelection([9, 7]);
    const two = renderDialog(bundle);
    const headerDuplicate = findByTestId(two, 'stroke-settings-duplicate-selection')!;
    expect(headerDuplicate.props.disabled).toBe(false);
    expect(headerDuplicate.props['aria-label']).toBe('Duplicate selected strokes');
    expect(headerDuplicate.props.title).toBe('Duplicate selected strokes');

    const stopPointerDown = vi.fn();
    (headerDuplicate.props.onPointerDown as (event: unknown) => void)({
      stopPropagation: stopPointerDown,
    });
    expect(stopPointerDown).toHaveBeenCalledTimes(1);

    (headerDuplicate.props.onClick as () => void)();
    expect(duplicateStrokes).toHaveBeenCalledWith([9, 7]);
  });

  it('hides both duplicate affordances without the bundle member', () => {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9, 7]);
    const tree = renderDialog(sheetBundle().bundle);
    expect(findByTestId(tree, 'stroke-settings-row-duplicate-7')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-row-duplicate-9')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-duplicate-selection')).toBeUndefined();
  });

  it('renders no duplicate affordance for the brush module', () => {
    const duplicateStrokes = duplicateStub();
    const { bundle } = createBundle({ duplicateStrokes });
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);
    expect(findByTestId(tree, 'stroke-settings-list')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-duplicate-selection')).toBeUndefined();
    expect(findByTestId(tree, 'stroke-settings-row-duplicate-7')).toBeUndefined();
  });

  it('a delete that empties the selection keeps the requested tab', () => {
    const deleteStrokes = vi.fn(() => {
      setScriptStrokeSelection([]);
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([9, 7]);
    const { bundle } = sheetBundle({ deleteStrokes });

    // Really on Geometry: the tab is selected and its body is up.
    const geometryTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(geometryTree, 'stroke-settings-tab-geometry')!.props['aria-selected'])
      .toBe(true);

    (findByTestId(renderDialog(bundle), 'stroke-settings-delete-selection')!.props.onClick as () => void)();
    expect(deleteStrokes).toHaveBeenCalledWith([9, 7]);

    // 261112-lq4: there is no invalidation marker left. The empty selection
    // keeps the request — Geometry stays the selected tab (its body is empty
    // because there is no stroke to address) and the List body stays absent.
    const emptied = renderDialog(bundle);
    expect(findByTestId(emptied, 'stroke-settings-tab-geometry')!.props['aria-selected'])
      .toBe(true);
    expect(findByTestId(emptied, 'stroke-settings-geometry')).toBeUndefined();
    expect(findByTestId(emptied, 'stroke-settings-list')).toBeUndefined();

    // Switching to List shows the frame rows again, no click lost.
    const listAfter = renderDialogTab(bundle, 'list');
    expect(strokeRows(listAfter).length).toBeGreaterThan(0);

    // The next non-empty selection lands on the last clicked tab.
    setScriptStrokeSelection([9]);
    const reselected = renderDialog(bundle);
    expect(findByTestId(reselected, 'stroke-settings-tab-list')!.props['aria-selected']).toBe(
      true,
    );
    expect(strokeRows(reselected).map((row) => row.props['data-testid'])).toContain(
      'stroke-settings-stroke-9',
    );
  });
});

// 261101-mvg: the Move/Edit "Preview stroke size" switch lives in the Stroke
// settings HEADER — above the list/settings view gate, outside every tab — so
// it is reachable in BOTH views and can never be trapped in a tab body.
describe('261101-mvg "Preview stroke size" switch', () => {
  function previewBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, {
        size: 12,
        load: 50,
        water: 50,
        flow: 50,
        bleed: 50,
        edge: 50,
        granulation: 50,
        dry: 50,
      })),
      ...overrides,
    });
  }

  function switchOf(tree: unknown): AnyVNode {
    const button = findByTestId(tree, 'stroke-settings-preview-stroke-size');
    expect(button, 'preview stroke size switch').toBeDefined();
    return button!;
  }

  it('defaults OFF and toggles the session signal from the Draft strip under every tab', () => {
    const { bundle } = previewBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    // LIST tab: the control is in the Draft strip, pressed-state OFF.
    const listTree = renderDialog(bundle);
    expect(strokeSizePreview.value).toBe(false);
    expect(switchOf(listTree).props['aria-pressed']).toBe(false);

    (switchOf(listTree).props.onClick as () => void)();
    expect(strokeSizePreview.value).toBe(true);
    const onTree = renderDialog(bundle);
    expect(switchOf(onTree).props['aria-pressed']).toBe(true);

    // The same click returns it to OFF.
    (switchOf(onTree).props.onClick as () => void)();
    expect(strokeSizePreview.value).toBe(false);

    // GEOMETRY tab: still present (the strip sits above the tab body).
    const settingsTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(settingsTree, 'stroke-settings-tabs')).toBeDefined();
    const settingsSwitch = switchOf(settingsTree);
    expect(settingsSwitch.props['aria-pressed']).toBe(false);
    (settingsSwitch.props.onClick as () => void)();
    expect(strokeSizePreview.value).toBe(true);
  });

  it('is not gated by the selection size and carries the shipped chrome', () => {
    const { bundle } = previewBundle();
    setAquarelleSelectMode(true);
    // Empty selection: the watercolor sheet stays open, and the switch is
    // still clickable (it is a view preference, not a selection action).
    const tree = renderDialog(bundle);
    const button = switchOf(tree);
    expect(button.props.disabled).toBeUndefined();
    expect(button.props['aria-label']).toBe('Preview stroke size');
    expect(String(button.props.title)).toContain('Preview stroke size');
    const className = String(button.props.class);
    expect(className).toContain('physics-paint-stroke-settings-header-button');
    expect(className).toContain('physics-paint-stroke-settings-preview-toggle');
    // The strip keeps the shipped press guard so a press never starts pointer
    // work above it.
    let stopped = false;
    (button.props.onPointerDown as (event: { stopPropagation: () => void }) => void)({
      stopPropagation: () => { stopped = true; },
    });
    expect(stopped).toBe(true);
  });

  it('renders no switch for a brush bundle', () => {
    const brush = createBundle();
    setScriptStrokeSelection([7]);
    expect(
      findByTestId(renderDialog(brush.bundle), 'stroke-settings-preview-stroke-size'),
    ).toBeUndefined();
    expect(
      findByTestId(renderSettings(brush.bundle), 'stroke-settings-preview-stroke-size'),
    ).toBeUndefined();
  });
});

// 261101-o2m: the Draft strip — a dedicated row BELOW the header icon row and
// ABOVE the tab body, so it is reachable under every tab. Draft ON suspends
// only the watercolor re-render; the switch's OFF click is ROUTED to the
// bundle's settle (the sheet never writes the signal false itself).
describe('261101-o2m Draft strip', () => {
  function draftBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, {
        size: 12,
        load: 50,
        water: 50,
        flow: 50,
        bleed: 50,
        edge: 50,
        granulation: 50,
        dry: 50,
      })),
      ...overrides,
    });
  }

  function switchOf(tree: unknown): AnyVNode {
    const button = findByTestId(tree, 'stroke-settings-draft-switch');
    expect(button, 'Draft switch').toBeDefined();
    return button!;
  }

  /** Drain the armDraft().then(...) microtask chain. */
  async function settleMicrotasks(): Promise<void> {
    await new Promise<void>((resolve) => { setTimeout(resolve, 0); });
  }

  it('renders below the header and above the tab body under every tab', () => {
    const { bundle } = draftBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    const listTree = renderDialog(bundle);
    const ordered = withTraversalRefs(() => childrenOf(listTree)) as AnyVNode[];
    const indexOf = (testId: string) => ordered.findIndex(
      (node) => node.props?.['data-testid'] === testId,
    );
    const headerIndex = indexOf('stroke-settings-header');
    const stripIndex = indexOf('stroke-settings-draft-row');
    // 261112-lq4: the segmented type row is gone — the fine-filter row (the
    // one filter entry point) still renders below the strip.
    const filterIndex = indexOf('stroke-settings-fine-filters');
    expect(headerIndex).toBeGreaterThanOrEqual(0);
    expect(stripIndex).toBeGreaterThan(headerIndex);
    expect(filterIndex).toBeGreaterThan(stripIndex);

    const settingsTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(settingsTree, 'stroke-settings-tabs')).toBeDefined();
    expect(findByTestId(settingsTree, 'stroke-settings-draft-row')).toBeDefined();
    expect(findByTestId(settingsTree, 'stroke-settings-draft-switch')).toBeDefined();
  });

  it('carries Edit path then Preview stroke size before the cache eye, with ONE text label', () => {
    const { bundle } = draftBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const tree = renderDialog(bundle);

    const ordered = withTraversalRefs(() => childrenOf(tree)) as AnyVNode[];
    const indexOf = (testId: string) => ordered.findIndex(
      (node) => node.props?.['data-testid'] === testId,
    );
    const headerIndex = indexOf('stroke-settings-header');
    const stripIndex = indexOf('stroke-settings-draft-row');
    expect(headerIndex).toBeGreaterThanOrEqual(0);
    expect(stripIndex).toBeGreaterThan(headerIndex);

    // 261112-lq4: the two moved watercolor controls sit INSIDE the strip,
    // between the spacer and the cache eye, in this exact order.
    const strip = findByTestId(tree, 'stroke-settings-draft-row')!;
    const inside = withTraversalRefs(() => childrenOf(strip)) as AnyVNode[];
    const stripIndexOf = (testId: string) => inside.findIndex(
      (node) => node.props?.['data-testid'] === testId,
    );
    const splineAt = stripIndexOf('stroke-settings-spline-pointer');
    const previewAt = stripIndexOf('stroke-settings-preview-stroke-size');
    const cacheAt = stripIndexOf('stroke-settings-cache-visibility');
    expect(splineAt).toBeGreaterThan(-1);
    expect(previewAt).toBeGreaterThan(splineAt);
    expect(cacheAt).toBeGreaterThan(previewAt);

    // Exactly ONE text label — the Draft caption. The 'cache' caption that
    // used to sit beside the eye is gone.
    const labels = inside.filter((node) => {
      const cls = (node.props as Record<string, unknown> | undefined)?.class;
      return typeof cls === 'string'
        && cls.split(/\s+/).includes('physics-paint-stroke-settings-draft-row-label');
    });
    expect(labels.length).toBe(1);
    expect(labels[0]!.props.children).toBe('Draft');
  });

  it('is a role=switch control labelled Draft, OFF by default, and stops the press', () => {
    const { bundle } = draftBundle();
    setAquarelleSelectMode(true);
    const button = switchOf(renderDialog(bundle));
    expect(draftMode.value).toBe(false);
    expect(button.props.role).toBe('switch');
    expect(button.props['aria-checked']).toBe('false');
    expect(button.props['aria-label']).toBe('Draft');
    expect(String(button.props.title)).toContain('Draft');
    expect(String(button.props.class)).toContain('physics-paint-script-switch');
    // The strip is not a drag handle, but the press guard is kept so a press
    // never starts pointer work above it.
    let stopped = false;
    (button.props.onPointerDown as (event: { stopPropagation: () => void }) => void)({
      stopPropagation: () => { stopped = true; },
    });
    expect(stopped).toBe(true);
  });

  it('awaits the bundle arm before it writes Draft ON', async () => {
    const armDraft = vi.fn(async () => true);
    const { bundle } = draftBundle({ armDraft });
    setAquarelleSelectMode(true);
    const tree = renderDialog(bundle);

    (switchOf(tree).props.onClick as () => void)();
    // The signal is untouched until the arm resolves.
    expect(armDraft).toHaveBeenCalledTimes(1);
    expect(draftMode.value).toBe(false);

    await settleMicrotasks();
    expect(draftMode.value).toBe(true);
    const onTree = renderDialog(bundle);
    expect(switchOf(onTree).props['aria-checked']).toBe('true');
  });

  it('leaves Draft OFF when the arm refuses, and enters directly without an arm', async () => {
    const refused = draftBundle({ armDraft: async () => false });
    setAquarelleSelectMode(true);
    (switchOf(renderDialog(refused.bundle)).props.onClick as () => void)();
    await settleMicrotasks();
    expect(draftMode.value).toBe(false);
    expect(switchOf(renderDialog(refused.bundle)).props['aria-checked']).toBe('false');

    // No bundle arm (tests / the brush scope): direct entry.
    const direct = draftBundle();
    (switchOf(renderDialog(direct.bundle)).props.onClick as () => void)();
    expect(draftMode.value).toBe(true);
  });

  it('routes the OFF click through the bundle settle instead of writing the signal', async () => {
    const settleDraft = vi.fn(async () => {
      // The Studio's settle is an async recompute: the mode stays ON for the
      // whole await and only then clears the invariant and flips the switch.
      await Promise.resolve();
      setDraftPixelsDirty(false);
      setDraftMode(false);
      return true;
    });
    const { bundle } = draftBundle({ settleDraft });
    setAquarelleSelectMode(true);
    setDraftMode(true);
    const tree = renderDialog(bundle);
    expect(switchOf(tree).props['aria-checked']).toBe('true');

    (switchOf(tree).props.onClick as () => void)();
    expect(settleDraft).toHaveBeenCalledTimes(1);
    // Until the settle lands, the switch still reads ON (never a raw write).
    expect(draftMode.value).toBe(true);
    await settleMicrotasks();
    expect(draftMode.value).toBe(false);
    expect(switchOf(renderDialog(bundle)).props['aria-checked']).toBe('false');
    setDraftMode(false);
  });

  it('leaves Draft ON and does not throw when the bundle has no settle', () => {
    const { bundle } = draftBundle();
    setAquarelleSelectMode(true);
    setDraftMode(true);
    const tree = renderDialog(bundle);
    expect(() => (switchOf(tree).props.onClick as () => void)()).not.toThrow();
    expect(draftMode.value).toBe(true);
  });

  it('renders no strip for a brush bundle', () => {
    const brush = createBundle();
    setScriptStrokeSelection([7]);
    expect(findByTestId(renderDialog(brush.bundle), 'stroke-settings-draft-row')).toBeUndefined();
    expect(findByTestId(renderSettings(brush.bundle), 'stroke-settings-draft-row')).toBeUndefined();
  });

  it('settles exactly once when the sheet closes', () => {
    const settleDraft = vi.fn(async () => true);
    const { bundle } = draftBundle({ settleDraft });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    // Open: the open-transition effect records the previous open state.
    renderDialog(bundle);
    const openEffects = [...hooks.effects];
    expect(openEffects.length).toBeGreaterThan(0);
    openEffects[0]!();

    // Close (select mode leaves — X / Escape / the rail toggle all land here).
    setAquarelleSelectMode(false);
    renderDialog(bundle);
    const closedEffects = [...hooks.effects];
    expect(closedEffects.length).toBeGreaterThan(0);
    closedEffects[0]!();
    expect(settleDraft).toHaveBeenCalledTimes(1);

    // A further closed render is not another exit.
    renderDialog(bundle);
    [...hooks.effects][0]!();
    expect(settleDraft).toHaveBeenCalledTimes(1);
  });

  it('closes without a settle and does not throw', () => {
    const { bundle } = draftBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    renderDialog(bundle);
    [...hooks.effects][0]!();

    setAquarelleSelectMode(false);
    renderDialog(bundle);
    expect(() => [...hooks.effects][0]!()).not.toThrow();
  });
});

// 261101-o2m (D-02): the cache eye lives in the same strip — always available
// (Draft AND Live, both views), default visible, and DISPLAY-only: it flips the
// session signal, never a commit / capture / save / export.
describe('261101-o2m cache eye', () => {
  function watercolorBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      keepOpenOnEmpty: true,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearance(id, {
        size: 12,
        load: 50,
        water: 50,
        flow: 50,
        bleed: 50,
        edge: 50,
        granulation: 50,
        dry: 50,
      })),
      ...overrides,
    });
  }

  function eyeOf(tree: unknown): AnyVNode {
    const button = findByTestId(tree, 'stroke-settings-cache-visibility');
    expect(button, 'cache eye').toBeDefined();
    return button!;
  }

  it('defaults visible, is never disabled, and hides then shows the sheet', () => {
    const { bundle } = watercolorBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    // LIVE: pressed ON (= visible), enabled.
    const liveTree = renderDialog(bundle);
    expect(frozenCacheVisible.value).toBe(true);
    const liveEye = eyeOf(liveTree);
    expect(liveEye.props['aria-pressed']).toBe(true);
    expect(liveEye.props.disabled).toBeUndefined();
    expect(liveEye.props['aria-label']).toBe('Show or hide the committed sheet');

    (liveEye.props.onClick as () => void)();
    expect(frozenCacheVisible.value).toBe(false);
    const hiddenTree = renderDialog(bundle);
    expect(eyeOf(hiddenTree).props['aria-pressed']).toBe(false);
    // The same control brings it back.
    (eyeOf(hiddenTree).props.onClick as () => void)();
    expect(frozenCacheVisible.value).toBe(true);

    // GEOMETRY tab: same strip, still present and enabled.
    const settingsTree = renderDialogTab(bundle, 'geometry');
    expect(findByTestId(settingsTree, 'stroke-settings-tabs')).toBeDefined();
    expect(eyeOf(settingsTree).props.disabled).toBeUndefined();
    (eyeOf(settingsTree).props.onClick as () => void)();
    expect(frozenCacheVisible.value).toBe(false);
    setFrozenCacheVisible(true);
  });

  it('is available in Draft, where entry hides the sheet and enables Preview — manual changes still win', () => {
    const { bundle } = watercolorBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    setDraftMode(true);

    // 2026-11-30 (artist): Draft entry hides the committed sheet and turns
    // Preview stroke ON.
    expect(strokeSizePreview.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(false);

    const draftTree = renderDialog(bundle);
    const eye = eyeOf(draftTree);
    // The eye STAYS clickable under Draft — forcing happens once, on entry.
    expect(eye.props.disabled).toBeUndefined();
    (eye.props.onClick as () => void)();
    expect(frozenCacheVisible.value).toBe(true);

    // The Preview switch stays clickable too, and a manual OFF wins.
    const preview = findByTestId(renderDialog(bundle), 'stroke-settings-preview-stroke-size');
    expect(preview, 'preview switch').toBeDefined();
    (preview!.props.onClick as () => void)();
    expect(strokeSizePreview.value).toBe(false);
    expect(draftMode.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(true);

    // The Draft switch still reads ON while the manual view is changed.
    const draftSwitch = findByTestId(renderDialog(bundle), 'stroke-settings-draft-switch');
    expect(draftSwitch!.props['aria-checked']).toBe('true');

    // A genuine leave shows the committed sheet and turns Preview off.
    setDraftPixelsDirty(false);
    setDraftMode(false);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);
  });

  it('renders no eye for a brush bundle (the strip is watercolor-only)', () => {
    const brush = createBundle();
    setScriptStrokeSelection([7]);
    expect(findByTestId(renderDialog(brush.bundle), 'stroke-settings-cache-visibility'))
      .toBeUndefined();
    expect(findByTestId(renderSettings(brush.bundle), 'stroke-settings-cache-visibility'))
      .toBeUndefined();
  });
});

// 61-11 (VEC-02 / D-06): the `Edit path` entrance law. The gate is one pure
// resolution over the selection and the session: ONE selected vector stroke is
// the only enabled case, and the reason it is disabled lives in the copy the
// `title` carries.
describe('61-11 path-edit gate (Edit path header button)', () => {
  it('enables for exactly one selected vector stroke and titles itself Edit path', () => {
    expect(resolvePathEditGate({
      selectionSize: 1,
      vectorStrokeCount: 1,
      selectedMutationId: 7,
      pathEditMutationId: null,
    })).toEqual({ enabled: true, title: PATH_EDIT_LABEL, pressed: false });
    expect(PATH_EDIT_LABEL).toBe('Edit path');
  });

  it('refuses a single selection that is not a vector stroke', () => {
    const gate = resolvePathEditGate({
      selectionSize: 1,
      vectorStrokeCount: 0,
      selectedMutationId: 7,
      pathEditMutationId: null,
    });
    expect(gate.enabled).toBe(false);
    expect(gate.title).toBe('Edit path — select one vector stroke');
    expect(gate.title).toBe(PATH_EDIT_SINGLE_DISABLED_REASON);
  });

  it('refuses a multi-selection with the single-stroke reason', () => {
    const gate = resolvePathEditGate({
      selectionSize: 2,
      vectorStrokeCount: 2,
      selectedMutationId: null,
      pathEditMutationId: null,
    });
    expect(gate.enabled).toBe(false);
    expect(gate.title).toBe('Edit path — select a single vector stroke');
    expect(gate.title).toBe(PATH_EDIT_MULTI_DISABLED_REASON);
  });

  it('refuses an empty selection with the single-stroke reason', () => {
    const gate = resolvePathEditGate({
      selectionSize: 0,
      vectorStrokeCount: 0,
      selectedMutationId: null,
      pathEditMutationId: null,
    });
    expect(gate.enabled).toBe(false);
    expect(gate.title).toBe('Edit path — select one vector stroke');
    expect(gate.pressed).toBe(false);
  });

  it('reports pressed only while the session edits the SELECTED stroke', () => {
    const args = {
      selectionSize: 1,
      vectorStrokeCount: 1,
      selectedMutationId: 7,
    } as const;
    expect(resolvePathEditGate({ ...args, pathEditMutationId: '7' }).pressed).toBe(true);
    expect(resolvePathEditGate({ ...args, pathEditMutationId: '8' }).pressed).toBe(false);
    expect(resolvePathEditGate({ ...args, pathEditMutationId: null }).pressed).toBe(false);
    // No selected id can never read pressed.
    expect(resolvePathEditGate({
      selectionSize: 0,
      vectorStrokeCount: 0,
      selectedMutationId: null,
      pathEditMutationId: '7',
    }).pressed).toBe(false);
  });

  it('requests an exit only when an edit is open under a closed gate', () => {
    expect(shouldExitPathEdit({ pathEditActive: true, gateEnabled: false, selectedMutationId: null, pathEditMutationId: null })).toBe(true);
    expect(shouldExitPathEdit({ pathEditActive: true, gateEnabled: true, selectedMutationId: 7, pathEditMutationId: '7' })).toBe(false);
    expect(shouldExitPathEdit({ pathEditActive: false, gateEnabled: false, selectedMutationId: null, pathEditMutationId: null })).toBe(false);
  });

  // 61-27 (WR-04): the exit predicate is TARGET-AWARE. The gate stays enabled
  // for ANY one-vector-stroke selection, so "gate closed" alone let an open
  // edit on stroke A survive a click on stroke B — the sheet showed B while
  // every canvas drag still wrote A's anchors.
  it('exits when the selection names a different stroke than the open edit', () => {
    expect(shouldExitPathEdit({
      pathEditActive: true,
      gateEnabled: true,
      selectedMutationId: 8,
      pathEditMutationId: '7',
    })).toBe(true);
    // An emptied selection is the same disagreement: the edit names a stroke
    // the sheet no longer selects.
    expect(shouldExitPathEdit({
      pathEditActive: true,
      gateEnabled: true,
      selectedMutationId: null,
      pathEditMutationId: '7',
    })).toBe(true);
  });

  it('keeps an open edit on a selection that still names its stroke', () => {
    expect(shouldExitPathEdit({
      pathEditActive: true,
      gateEnabled: true,
      selectedMutationId: 7,
      pathEditMutationId: '7',
    })).toBe(false);
  });
});

// 61-19 (G-5): the width commit's ONE target decision. The anchor indices come
// from the OVERLAY's selection, which belongs to the open path edit — so the
// stroke written must be the stroke that edit names, never merely the dialog's
// current selection. Every disagreement fails closed.
describe('61-19 anchor-width target (the width commit writes one named path)', () => {
  it('targets nothing for an empty selection', () => {
    expect(resolveAnchorWidthTarget({ ids: [], pathEditMutationId: '7' })).toBeNull();
  });

  it('targets nothing when no path edit is open', () => {
    expect(resolveAnchorWidthTarget({ ids: [7], pathEditMutationId: null })).toBeNull();
  });

  it('targets nothing when the open edit names a different stroke', () => {
    expect(resolveAnchorWidthTarget({ ids: [7], pathEditMutationId: '8' })).toBeNull();
  });

  it('targets the selected stroke when the open edit names it', () => {
    expect(resolveAnchorWidthTarget({ ids: [7], pathEditMutationId: '7' })).toBe(7);
  });

  it('targets nothing for a multi-selection', () => {
    expect(resolveAnchorWidthTarget({ ids: [7, 8], pathEditMutationId: '7' })).toBeNull();
  });

  it('targets nothing for a non-integer id or an empty session id', () => {
    expect(resolveAnchorWidthTarget({ ids: [7.5], pathEditMutationId: '7.5' })).toBeNull();
    expect(resolveAnchorWidthTarget({ ids: [7], pathEditMutationId: '' })).toBeNull();
  });
});

// 61-27 (IN-03): the refused Anchor width commit's ONE reason and the bundle's
// ONE refusal channel. The commit's boolean used to be discarded, so a refusal
// (wrong target, missing stroke, in-flight lock) looked exactly like a success.
describe('61-27 IN-03 — the refused Anchor width commit copy', () => {
  it('ships the refusal as one fixed, non-interpolated string plus one optional port', () => {
    expect(ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE).toBe(
      'Vertex size not applied — the path edit is no longer open on this stroke.',
    );
    const source = readFileSync(
      fileURLToPath(new URL('./strokeSettingsModel.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain(
      "export const ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE = 'Vertex size not applied — the path edit is no longer open on this stroke.';",
    );
    // One declaration, one fixed single-quoted string — no interpolation.
    expect(source.split('export const ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE =').length - 1).toBe(1);
    expect(source).not.toContain('export const ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE = `');
    // The sheet's ONE refusal channel: optional, so an absent Studio port keeps
    // the shipped silent behaviour.
    expect(source).toContain('readonly publishRefusal?: (message: string) => void;');
  });
});

// ── Task 2: the Anchor width reading (E4) ───────────────────────────
//
//  The factor is a PER-ANCHOR multiplier of the stroke's brush Size
//  (D-09), so the reading has to say three things at once: the
//  representative value, whether the selected anchors disagree, and how
//  many of them the path actually carries. The effective-px readout is
//  Size x factor — never the clamped `scriptScale` (T-61-39).

// ============================================================
//  261112-i6d — the Corner row. One state per vertex, shared with the
//  Alt+click gesture: `straight` is the placed corner both modes honour,
//  `round` is everything the spine is allowed to smooth.
// ============================================================

describe('261112-i6d Corner reading', () => {
  const auto = (x: number) => ({ x, y: 0, kind: 'auto' as const });
  const corner = (x: number) => ({
    x,
    y: 0,
    kind: 'bezier' as const,
    in: { x, y: 0 },
    out: { x, y: 0 },
  });

  it('pins the two options in declaration order', () => {
    expect(ANCHOR_CORNER_OPTIONS.map((option) => option.id)).toEqual(['round', 'straight']);
    expect(ANCHOR_CORNER_OPTIONS.map((option) => option.label)).toEqual(['Round', 'Straight']);
  });

  it('reads an empty participation as the empty constant', () => {
    expect(readAnchorCornerReading([], [])).toEqual(ANCHOR_CORNER_EMPTY_READING);
    // Indices the path does not carry are dropped, never counted.
    expect(readAnchorCornerReading([auto(0)], [0, 3])).toEqual({
      state: 'round',
      mixed: false,
      count: 1,
    });
  });

  it('reports mixed when the listed anchors disagree', () => {
    const anchors = [auto(0), corner(0.5), corner(0.8)];
    expect(readAnchorCornerReading(anchors, [0, 1])).toEqual({
      state: 'round',
      mixed: true,
      count: 2,
    });
    expect(readAnchorCornerReading(anchors, [1, 2])).toEqual({
      state: 'straight',
      mixed: false,
      count: 2,
    });
  });

  it('takes the FIRST listed index as the representative state', () => {
    const anchors = [auto(0), corner(0.5)];
    expect(readAnchorCornerReading(anchors, [1, 0])).toEqual({
      state: 'straight',
      mixed: true,
      count: 2,
    });
  });
});

describe('61-11 Anchor width reading', () => {
  const anchor = (width?: number) => ({
    x: 0,
    y: 0,
    kind: 'auto' as const,
    ...(width === undefined ? {} : { width }),
  });

  it('pins the band constants and reads an empty anchor selection at 1.0', () => {
    expect(AQUARELLE_ANCHOR_WIDTH_MIN).toBe(0.2);
    // quick 261112-i6d: the app ceiling is an ALIAS of the package authority —
    // never a second literal, so the app clamp and the reopen guard can never
    // disagree about what is storable.
    expect(AQUARELLE_ANCHOR_WIDTH_MAX).toBe(ANCHOR_WIDTH_MAX);
    // ×10 is the TRACK ceiling only — the drag affordance, never a clamp.
    expect(AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX).toBe(10);
    expect(AQUARELLE_ANCHOR_WIDTH_STEP).toBe(0.1);
    expect(AQUARELLE_ANCHOR_WIDTH_DEFAULT).toBe(1);
    expect(readAnchorWidthReading([], [])).toEqual({ value: 1, mixed: false, count: 0 });
    // Indices the path does not carry are dropped, never counted.
    expect(readAnchorWidthReading([anchor(1.8)], [0, 3])).toEqual({
      value: 1.8,
      mixed: false,
      count: 1,
    });
  });

  it('reads an absent width as 1.0 and reports mixed across differing factors', () => {
    const anchors = [anchor(1.8), anchor(), anchor(1.8)];
    expect(readAnchorWidthReading(anchors, [0, 1])).toEqual({
      value: 1.8,
      mixed: true,
      count: 2,
    });
    // Non-mixed stays absolute even when the representative is a stored factor.
    expect(readAnchorWidthReading(anchors, [2])).toEqual({
      value: 1.8,
      mixed: false,
      count: 1,
    });
  });

  it('takes the FIRST selected index as the representative value', () => {
    const anchors = [anchor(), anchor(1.8)];
    expect(readAnchorWidthReading(anchors, [1, 0])).toEqual({
      value: 1.8,
      mixed: true,
      count: 2,
    });
  });

  it('computes the effective px from Size x the anchor factor, never a scale', () => {
    expect(anchorWidthEffectivePx(20, 1.8)).toBe(36);
    expect(anchorWidthEffectivePx(20, 1)).toBe(20);
    // The readout is the ONE composition both Anchor width mounts render.
    expect(`→ ${anchorWidthEffectivePx(20, 1.8)} px`).toBe('→ 36 px');
    // One decimal: a fractional radius never prints a float tail.
    expect(anchorWidthEffectivePx(20, 0.555)).toBe(11.1);
  });

  it('clamps a typed factor into the band and keeps 1.0 as the sparse default', () => {
    // quick 261112-i6d: 2.5 is INSIDE the raised band now — the ONE clamp in
    // `anchorWidthPatchValue` decides what reaches the document.
    expect(anchorWidthPatchValue(2.5)).toBe(2.5);
    expect(anchorWidthPatchValue(0.1)).toBe(0.2);
    expect(anchorWidthPatchValue(1.8)).toBe(1.8);
    // Above the storage ceiling it lands exactly on the package constant.
    expect(anchorWidthPatchValue(AQUARELLE_ANCHOR_WIDTH_MAX + 1)).toBe(AQUARELLE_ANCHOR_WIDTH_MAX);
    // Exactly 1 means "drop the key" at the commit, so the value must survive.
    expect(anchorWidthPatchValue(1)).toBe(1);
    // A non-finite entry resolves to the default instead of reaching a document.
    expect(anchorWidthPatchValue(Number.NaN)).toBe(1);
  });
});

// ── Task 3: the remaining E4 rows (error / partial / long-text) ──────
//
//  E4 error: the clamp is the WHOLE error story — `allowOutOfRangeEntry`
//  lets the box keep the typed text, and the commit value is the clamped
//  number. Nothing here can throw, and there is no error object to render.
//  E4 partial: the mixed state is reportable while every selected anchor
//  keeps its OWN factor — the per-anchor commit is 61-10's
//  `buildAnchorWidthCommit`, pinned in vectorPathHandles.test.ts.
//  E4 long-text: the label is the constant the dialog carries; the readout
//  stays numeric at the top of the band.

describe('61-11 E4 error, partial and long-text rows', () => {
  const anchor = (width?: number) => ({
    x: 0,
    y: 0,
    kind: 'auto' as const,
    ...(width === undefined ? {} : { width }),
  });

  it('E4 error: clamps BOTH ends and reports no error surface', () => {
    expect(anchorWidthPatchValue(-1)).toBe(0.2);
    expect(anchorWidthPatchValue(0.2)).toBe(0.2);
    expect(anchorWidthPatchValue(2)).toBe(2);
    expect(anchorWidthPatchValue(2.0001)).toBe(2.0001);
    expect(anchorWidthPatchValue(99)).toBe(AQUARELLE_ANCHOR_WIDTH_MAX);
    // quick 261112-i6d: the ceiling itself is accepted, and an above-TRACK
    // factor still reports its TRUE product px (the knob pins at the end).
    expect(anchorWidthPatchValue(20)).toBe(20);
    expect(anchorWidthEffectivePx(40, 20)).toBe(800);
    // Total: the value is always a finite number inside the band.
    for (const input of [-Infinity, Infinity, Number.NaN, 1e9, -1e9]) {
      const value = anchorWidthPatchValue(input);
      expect(typeof value).toBe('number');
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  it('E4 partial: mixed stays reportable and each anchor keeps its own factor', () => {
    const anchors = [anchor(1.8), anchor(0.5), anchor()];
    expect(readAnchorWidthReading(anchors, [0, 1, 2])).toEqual({
      value: 1.8,
      mixed: true,
      count: 3,
    });
    // Per-index reads still state each anchor's own factor: nothing is
    // flattened to the representative value.
    expect(readAnchorWidthReading(anchors, [0]).value).toBe(1.8);
    expect(readAnchorWidthReading(anchors, [1]).value).toBe(0.5);
    expect(readAnchorWidthReading(anchors, [2]).value).toBe(1);
    // A single selection is never mixed, whatever the factor.
    expect(readAnchorWidthReading(anchors, [1]).mixed).toBe(false);
  });

  it('E4 long-text: the readout stays numeric at the top of the band', () => {
    expect(`→ ${anchorWidthEffectivePx(800, 2)} px`).toBe('→ 1600 px');
    expect(`→ ${anchorWidthEffectivePx(1, 0.2)} px`).toBe('→ 0.2 px');
    // The step is the one-decimal grid the value box displays.
    expect(AQUARELLE_ANCHOR_WIDTH_STEP).toBe(0.1);
  });
});

// 61-22 (G-11): the Anchor width control's ONE mount. 261112-lq4 moved it out
// of Geometry and the list into the Curve tab — the same Size reading for the
// same ids, committing through the same `bundle.applyAnchorWidths` seam.
describe('61-22 G-11 — the Anchor width mount (Curve)', () => {
  const sizeAppearance = (id: number): ScriptStrokeAppearance => ({
    mutationId: id,
    params: { size: 12 },
    color: null,
    vector: true,
  });

  const ANCHORS = [
    { x: 0, y: 0, kind: 'auto' as const },
    { x: 40, y: 0, kind: 'auto' as const },
  ];

  function anchorBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map(sizeAppearance),
      readVectorAnchors: () => ANCHORS,
      applyAnchorWidths: () => true,
      applyAnchorCorners: () => true,
      applyCurveMode: () => true,
      reorderStroke: () => true,
      ...overrides,
    }).bundle;
  }

  // The vertex-context blocks need a real anchor selection — an open path
  // edit plus at least one listed anchor.
  function openAnchorContext(): void {
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    enterPathEdit('7');
    setVectorAnchorSelection([1]);
  }

  afterEach(() => {
    exitPathEdit();
    clearVectorAnchorSelection();
  });

  it('mounts the wrapper and the shared stepper in the Curve tab only', () => {
    const bundle = anchorBundle();
    openAnchorContext();

    const curveTree = renderDialogTab(bundle, 'curve');
    expect(findByTestId(curveTree, 'stroke-settings-curve')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-curve-anchor-width')).toBeDefined();
    expect(
      findComponent(curveTree, (props) => props.ariaLabel === 'Vertex size'),
    ).toBeDefined();

    // No other tab carries the wrapper — the mount is unique to Curve.
    for (const tab of ['list', 'geometry', 'stack'] as const) {
      expect(
        findByTestId(renderDialogTab(bundle, tab), 'stroke-settings-curve-anchor-width'),
        tab,
      ).toBeUndefined();
    }
  });

  it('renders no wrapper without the vector read: no Curve tab at all', () => {
    const bundle = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map(sizeAppearance),
      applyAnchorWidths: () => true,
    }).bundle;
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    expect(findByTestId(renderDialog(bundle), 'stroke-settings-tab-curve')).toBeUndefined();
    expect(
      findByTestId(renderDialogTab(bundle, 'geometry'), 'stroke-settings-curve-anchor-width'),
    ).toBeUndefined();
  });

  it('renders no wrapper when the vector read resolves null', () => {
    const bundle = anchorBundle({ readVectorAnchors: () => null });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    expect(findByTestId(renderDialog(bundle), 'stroke-settings-tab-curve')).toBeUndefined();
    expect(
      findByTestId(renderDialogTab(bundle, 'geometry'), 'stroke-settings-curve-anchor-width'),
    ).toBeUndefined();
  });

  it('hides the vertex-context blocks when no vertex is selected', () => {
    const bundle = anchorBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    exitPathEdit();
    clearVectorAnchorSelection();
    const curveTree = renderDialogTab(bundle, 'curve');

    // The Curve row is stroke-level and stays; the two vertex rows disappear.
    expect(findByTestId(curveTree, 'stroke-settings-curve-mode-block')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-curve-anchor-width')).toBeUndefined();
    expect(findByTestId(curveTree, 'stroke-settings-corner-block')).toBeUndefined();
  });

  it('mounts Vertex size and Corner once a vertex is selected', () => {
    const bundle = anchorBundle();
    openAnchorContext();
    const curveTree = renderDialogTab(bundle, 'curve');

    const stepper = findComponent(curveTree, (props) => props.ariaLabel === 'Vertex size')!;
    expect(stepper).toBeDefined();
    expect(stepper.props.disabled).toBe(false);
    expect(stepper.props.value).toBe(AQUARELLE_ANCHOR_WIDTH_DEFAULT);
    expect(findByTestId(curveTree, 'stroke-settings-corner-block')).toBeDefined();
  });
});

// 61-12 (VEC-04 / E3): the `Render` row's reading law. The mode is a string
// discriminator on the stroke, never a numeric appearance param — the reading
// is pure over the appearance objects, and an absent field means watercolour
// (D-12) rather than an unknown state.
describe('61-31 curve mode reading (Curve)', () => {
  function appearanceOf(
    mutationId: number,
    options: { readonly curveMode?: 'bezier' | 'spline'; readonly vector?: boolean } = {},
  ): ScriptStrokeAppearance {
    return {
      mutationId,
      params: {},
      color: null,
      ...(options.curveMode === undefined ? {} : { curveMode: options.curveMode }),
      ...(options.vector === undefined ? {} : { vector: options.vector }),
    };
  }

  it('reads unavailable with no mode for an empty selection', () => {
    expect(readCurveMode([])).toEqual({ mode: null, mixed: false, available: false });
  });

  it('never makes the row available for a hand-painted-only selection', () => {
    expect(readCurveMode([appearanceOf(1), appearanceOf(2, { vector: false })]))
      .toEqual({ mode: null, mixed: false, available: false });
  });

  it('reads bezier for a vector stroke with no stored mode', () => {
    expect(readCurveMode([appearanceOf(1, { vector: true })]))
      .toEqual({ mode: 'bezier', mixed: false, available: true });
  });

  it('reads spline when every vector stroke agrees and ignores hand-painted strokes', () => {
    expect(readCurveMode([
      appearanceOf(1, { vector: true, curveMode: 'spline' }),
      appearanceOf(2, { vector: true, curveMode: 'spline' }),
    ])).toEqual({ mode: 'spline', mixed: false, available: true });
    // A hand-painted stroke is not a curve participant, so it cannot create a
    // disagreement beside a spline vector stroke.
    expect(readCurveMode([
      appearanceOf(1, { vector: true, curveMode: 'spline' }),
      appearanceOf(2),
    ])).toEqual({ mode: 'spline', mixed: false, available: true });
  });

  it('reads mixed with no representative when vector strokes disagree', () => {
    expect(readCurveMode([
      appearanceOf(1, { vector: true, curveMode: 'spline' }),
      appearanceOf(2, { vector: true }),
    ])).toEqual({ mode: null, mixed: true, available: true });
  });

  function curveBundle(overrides: Partial<StrokeSettingsDialogBundle> = {}) {
    return createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearanceOf(id, { vector: true })),
      // 261112-lq4: the Curve tab itself is gated on the vector-anchor read.
      readVectorAnchors: () => [],
      reorderStroke: () => true,
      applyCurveMode: () => true,
      ...overrides,
    }).bundle;
  }

  it('renders the Curve row inside the Curve tab and nowhere else', () => {
    const bundle = curveBundle();
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);

    const curveTree = renderDialogTab(bundle, 'curve');
    expect(findByTestId(curveTree, 'stroke-settings-curve')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-curve-mode-block')).toBeDefined();
    for (const tab of ['list', 'geometry', 'stack'] as const) {
      expect(
        findByTestId(renderDialogTab(bundle, tab), 'stroke-settings-curve-mode-block'),
        tab,
      ).toBeUndefined();
    }
  });

  it('gates the Curve row on the commit seam', () => {
    const bundle = createBundle({
      module: 'watercolor',
      brushMoveActive: false,
      listStrokes: () => [selectableStroke(7, { x: 0, y: 0, width: 100, height: 100 })],
      readAppearance: (ids) => ids.map((id) => appearanceOf(id, { vector: true })),
      // The Curve tab is available; only the commit seam is missing.
      readVectorAnchors: () => [],
      reorderStroke: () => true,
    }).bundle;
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([7]);
    const curveTree = renderDialogTab(bundle, 'curve');
    expect(findByTestId(curveTree, 'stroke-settings-curve')).toBeDefined();
    expect(findByTestId(curveTree, 'stroke-settings-curve-mode-block')).toBeUndefined();
  });
});

// ============================================================
//  62-02 (D-10) — painted-curve eligibility, the named
//  refusals and the ONE write-admission predicate.
//
//  The spline-pointer must accept a hand-painted Brush, Water
//  or Blender stroke and still refuse a Lift tool or a degenerate
//  stroke, with fixed module copy that can never be
//  interpolated. Every new symbol is reached through a DYNAMIC
//  import so a RED run fails behaviourally (the shipped module
//  has no such members yet), never at module load.
// ============================================================

interface CurveEntryStateShape {
  readonly kind: string;
  // `undefined` joins the union only because the dynamic-module type cannot
  // prove the constants exist before the GREEN lands.
  readonly reason: string | null | undefined;
}

interface CurveEntryModuleShape {
  readonly PATH_EDIT_LIFT_DISABLED_REASON?: string;
  readonly PATH_EDIT_DEGENERATE_DISABLED_REASON?: string;
  readonly resolvePaintedCurveEligibility?: (stroke: AquarelleStroke) => CurveEntryStateShape;
  readonly admitsPathEditWrite?: (stroke: AquarelleStroke) => boolean;
  readonly resolvePathEditGate?: (args: {
    readonly selectionSize: number;
    readonly vectorStrokeCount: number;
    readonly selectedMutationId: number | null;
    readonly pathEditMutationId: string | null;
    readonly curveEntry?: CurveEntryStateShape | null;
  }) => { readonly enabled: boolean; readonly title: string; readonly pressed: boolean };
}

async function curveEntryModule(): Promise<CurveEntryModuleShape> {
  return (await import('./strokeSettingsModel')) as unknown as CurveEntryModuleShape;
}

function paintedStrokeFixture(overrides: Partial<AquarelleStroke> = {}): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: 12, water: 30 },
    brushId: 'round',
    points: [
      { x: 0.1, y: 0.5, p: 0.5, tx: 0.5, ty: -0.5, tw: 0.75 },
      { x: 0.5, y: 0.6, p: 0.4, tx: 0.5, ty: -0.5, tw: 0.75 },
      { x: 0.9, y: 0.5, p: 0.6, tx: 0.5, ty: -0.5, tw: 0.75 },
    ],
    timestamp: 1,
    playFrame: 601,
    ...overrides,
  };
}

const CURVE_FIXTURE_ANCHORS: readonly AquarelleAnchor[] = [
  { x: 0.1, y: 0.5, kind: 'auto' },
  { x: 0.9, y: 0.5, kind: 'auto' },
];

describe('62-02 D-10 painted-curve eligibility and named refusals', () => {
  it('names the Lift and degenerate refusals as fixed module constants', async () => {
    const model = await curveEntryModule();
    expect(model.PATH_EDIT_LIFT_DISABLED_REASON)
      .toBe('Edit path — an eraser stroke cannot be edited');
    expect(model.PATH_EDIT_DEGENERATE_DISABLED_REASON)
      .toBe('Edit path — this stroke has too few points to edit');
  });

  it('admits brush, water and blender strokes with at least two distinct finite points', async () => {
    const model = await curveEntryModule();
    for (const tool of ['brush', 'water', 'blender'] as const) {
      expect(model.resolvePaintedCurveEligibility?.(paintedStrokeFixture({ tool })), tool)
        .toEqual({ kind: 'painted', reason: null });
    }
  });

  it('keeps the shipped vector arm for a stroke carrying readable anchors', async () => {
    const model = await curveEntryModule();
    expect(
      model.resolvePaintedCurveEligibility?.(
        paintedStrokeFixture({ anchors: CURVE_FIXTURE_ANCHORS }),
      ),
    ).toEqual({ kind: 'vector', reason: null });
    // Vector-ness is the anchors, never the tool: a Lift stroke that somehow
    // carries a readable path keeps the shipped arm.
    expect(
      model.resolvePaintedCurveEligibility?.(
        paintedStrokeFixture({ tool: 'lift', anchors: CURVE_FIXTURE_ANCHORS }),
      ),
    ).toEqual({ kind: 'vector', reason: null });
  });

  it('refuses a Lift stroke with the eraser reason', async () => {
    const model = await curveEntryModule();
    expect(model.resolvePaintedCurveEligibility?.(paintedStrokeFixture({ tool: 'lift' })))
      .toEqual({ kind: 'refused', reason: model.PATH_EDIT_LIFT_DISABLED_REASON });
  });

  it('refuses a degenerate stroke with the too-few-points reason', async () => {
    const model = await curveEntryModule();
    const degenerate: AquarelleStroke[] = [
      paintedStrokeFixture({ points: [] }),
      paintedStrokeFixture({
        points: [{ x: 0.4, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 }],
      }),
      // Consecutive duplicates collapse to one distinct sample.
      paintedStrokeFixture({
        points: [
          { x: 0.4, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
          { x: 0.4, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
        ],
      }),
      // Non-finite coordinates never count as a sample.
      paintedStrokeFixture({
        points: [
          { x: Number.NaN, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
          { x: 0.4, y: Number.POSITIVE_INFINITY, p: 0.5, tx: 0, ty: 0, tw: 0 },
        ],
      }),
    ];
    for (const stroke of degenerate) {
      expect(model.resolvePaintedCurveEligibility?.(stroke))
        .toEqual({ kind: 'refused', reason: model.PATH_EDIT_DEGENERATE_DISABLED_REASON });
    }
    // Every non-Lift tool degenerates the same way — the refusal is about the
    // samples, never the tool's paint kind.
    for (const tool of ['brush', 'water', 'blender'] as const) {
      expect(model.resolvePaintedCurveEligibility?.(paintedStrokeFixture({ tool, points: [] })))
        .toEqual({ kind: 'refused', reason: model.PATH_EDIT_DEGENERATE_DISABLED_REASON });
    }
  });

  it('never throws on a malformed stroke and treats it as degenerate', async () => {
    const model = await curveEntryModule();
    expect(() => model.resolvePaintedCurveEligibility?.(undefined as unknown as AquarelleStroke))
      .not.toThrow();
    expect(() => model.resolvePaintedCurveEligibility?.({} as AquarelleStroke)).not.toThrow();
    expect(model.resolvePaintedCurveEligibility?.(undefined as unknown as AquarelleStroke))
      .toEqual({ kind: 'refused', reason: model.PATH_EDIT_DEGENERATE_DISABLED_REASON });
    expect(model.resolvePaintedCurveEligibility?.({} as AquarelleStroke))
      .toEqual({ kind: 'refused', reason: model.PATH_EDIT_DEGENERATE_DISABLED_REASON });
  });

  it('refuses an anchors array that is present but unreadable', async () => {
    const model = await curveEntryModule();
    const stroke = paintedStrokeFixture({ anchors: [null as unknown as AquarelleAnchor] });
    expect(model.resolvePaintedCurveEligibility?.(stroke)?.kind).toBe('refused');
    expect(model.admitsPathEditWrite?.(stroke)).toBe(false);
  });

  it('admits exactly readable-anchor and eligible painted strokes to the ONE write seam', async () => {
    const model = await curveEntryModule();
    expect(model.admitsPathEditWrite?.(paintedStrokeFixture({ anchors: CURVE_FIXTURE_ANCHORS })))
      .toBe(true);
    for (const tool of ['brush', 'water', 'blender'] as const) {
      expect(model.admitsPathEditWrite?.(paintedStrokeFixture({ tool })), tool).toBe(true);
      // The same tool degenerates out of admission with too few samples.
      expect(model.admitsPathEditWrite?.(paintedStrokeFixture({ tool, points: [] })), tool)
        .toBe(false);
    }
    expect(model.admitsPathEditWrite?.(paintedStrokeFixture({ tool: 'lift' }))).toBe(false);
    expect(model.admitsPathEditWrite?.(undefined as unknown as AquarelleStroke)).toBe(false);
    expect(model.admitsPathEditWrite?.({} as AquarelleStroke)).toBe(false);
  });

  it('enables the gate for one eligible painted stroke and keeps every shipped result unchanged', async () => {
    const model = await curveEntryModule();
    const gateOf = model.resolvePathEditGate!;
    // A missing or null curve entry is byte-identical to the shipped gate.
    for (const curveEntry of [undefined, null]) {
      expect(
        gateOf({
          selectionSize: 1,
          vectorStrokeCount: 1,
          selectedMutationId: 7,
          pathEditMutationId: null,
          curveEntry,
        }),
      ).toEqual({ enabled: true, title: PATH_EDIT_LABEL, pressed: false });
      expect(
        gateOf({
          selectionSize: 1,
          vectorStrokeCount: 0,
          selectedMutationId: 7,
          pathEditMutationId: null,
          curveEntry,
        }),
      ).toEqual({ enabled: false, title: PATH_EDIT_SINGLE_DISABLED_REASON, pressed: false });
      expect(
        gateOf({
          selectionSize: 2,
          vectorStrokeCount: 2,
          selectedMutationId: null,
          pathEditMutationId: null,
          curveEntry,
        }),
      ).toEqual({ enabled: false, title: PATH_EDIT_MULTI_DISABLED_REASON, pressed: false });
    }
    // The painted arm: exactly one selected stroke that is eligible.
    expect(
      gateOf({
        selectionSize: 1,
        vectorStrokeCount: 0,
        selectedMutationId: 7,
        pathEditMutationId: '7',
        curveEntry: { kind: 'painted', reason: null },
      }),
    ).toEqual({ enabled: true, title: PATH_EDIT_LABEL, pressed: true });
    // Single-stroke only: a multi-selection is never rescued by the entry.
    expect(
      gateOf({
        selectionSize: 2,
        vectorStrokeCount: 0,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'painted', reason: null },
      }),
    ).toEqual({ enabled: false, title: PATH_EDIT_MULTI_DISABLED_REASON, pressed: false });
    expect(
      gateOf({
        selectionSize: 2,
        vectorStrokeCount: 1,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'painted', reason: null },
      }),
    ).toEqual({ enabled: false, title: PATH_EDIT_MULTI_DISABLED_REASON, pressed: false });
  });

  it('titles a refused curve entry with its named reason and keeps the shipped single reason bare', async () => {
    const model = await curveEntryModule();
    const gateOf = model.resolvePathEditGate!;
    expect(
      gateOf({
        selectionSize: 1,
        vectorStrokeCount: 0,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'refused', reason: model.PATH_EDIT_LIFT_DISABLED_REASON },
      }),
    ).toEqual({ enabled: false, title: model.PATH_EDIT_LIFT_DISABLED_REASON, pressed: false });
    expect(
      gateOf({
        selectionSize: 1,
        vectorStrokeCount: 0,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'refused', reason: model.PATH_EDIT_DEGENERATE_DISABLED_REASON },
      }),
    ).toEqual({
      enabled: false,
      title: model.PATH_EDIT_DEGENERATE_DISABLED_REASON,
      pressed: false,
    });
    // A refused entry with no known reason keeps the shipped single reason.
    expect(
      gateOf({
        selectionSize: 1,
        vectorStrokeCount: 0,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'refused', reason: null },
      }).title,
    ).toBe(PATH_EDIT_SINGLE_DISABLED_REASON);
    // The vector arm keeps its shipped enabled title.
    expect(
      gateOf({
        selectionSize: 1,
        vectorStrokeCount: 1,
        selectedMutationId: 7,
        pathEditMutationId: null,
        curveEntry: { kind: 'vector', reason: null },
      }),
    ).toEqual({ enabled: true, title: PATH_EDIT_LABEL, pressed: false });
  });
});

// ============================================================
//  261210-mto — the tool select's type-scope law. The ONE
//  surviving Tool dropdown restores the deleted Paint | Eraser |
//  All row (261112-lq4): Eraser keeps the lift-only scope,
//  All tools lists everything (the eraser included), and every
//  paint-family category maps back to the paint scope. The
//  plain Select entry default ('paint') lives in
//  aquarelleStrokeSelection.ts and is untouched here.
// ============================================================

describe('261210-mto — the tool select type-scope law', () => {
  it('maps Eraser to the lift-only scope', () => {
    expect(strokeToolImpliedTypeFilter('lift')).toBe('lift');
  });

  it('maps All tools to the unfiltered scope', () => {
    expect(strokeToolImpliedTypeFilter('all')).toBe('all');
  });

  it('maps every paint-family category back to the paint scope', () => {
    const paintCategories = [
      'brush',
      'watercolor',
      'water',
      'blender',
      'emboss',
      'vector',
      'brush-vector',
      'watercolor-vector',
      'water-vector',
      'blender-vector',
    ] as const;
    for (const value of paintCategories) {
      expect(strokeToolImpliedTypeFilter(value), value).toBe('paint');
    }
  });

  it('keeps the seam member optional: shipped bundle fixtures stay valid without it', () => {
    // The seam is OPTIONAL on StrokeSettingsDialogBundle, so every shipped
    // fixture (createBundle's base and the watercolor bundles) typechecks
    // unchanged. The runtime legacy-fallback proof is the untouched suite
    // above using these same seam-less bundles.
    expect(createBundle().bundle.setStrokeTypeFilter).toBeUndefined();
  });
});
