import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComponentChildren, VNode } from 'preact';
import { signal } from '@preact/signals';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import { createPhysicsPaintPaneResizeDrag, PhysicsPaintRightPanel, type PhysicsPaintRightPanelProps } from './PhysicsPaintRightPanel';
import { RightPanelMemoryTab } from './RightPanelMemoryTab';
import { SliderStepper } from '../../shared/SliderStepper';
import type { PhysicsPaintAudioController } from './physicsPaintAudioController';
import { physicPaintVersion } from '../../../stores/physicPaintStore';
import { activeModule } from '../../shared/activeModule';
import type { ScriptMemorySnapshot } from '../performance/scriptMemorySnapshot';
import type { StudioScriptMemorySection } from '../performance/studioScriptMemoryGauge';
import {
  aquarelleActiveTool,
  aquarellePaintCanonicalFromPx,
  aquarelleSelectedTipId,
  aquarelleTipOffset,
  aquarelleTipOffsetStep,
  recordAquarelleStroke,
  setAquarelleTipOffset,
  setAquarelleTipOffsetMode,
  setAquarelleTipOffsetStep,
  setAquarelleWorkingHeight,
  setAquarelleWorkingWidth,
} from './aquarelleRecordState';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import {
  setAquarelleSelectMode,
  setAquarelleSelectionEditPort,
} from './aquarelleStrokeSelection';
import {
  clearScriptStrokeSelection,
  setScriptStrokeSelection,
} from './scriptStrokeEdition';
import type { ScriptStrokeAppearancePatch } from './strokeSettingsModel';
import {
  setAquarelleAutoColorEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoSprayEnabled,
} from './aquarelleAutoColor';

type AnyVNode = VNode<Record<string, any>>;

const mocks = vi.hoisted(() => ({
  loadFavoriteColors: vi.fn<() => Promise<string[]>>(),
  loadRecentColors: vi.fn<() => Promise<string[]>>(),
  loadHiddenPaletteColors: vi.fn<() => Promise<string[]>>(),
  saveFavoriteColors: vi.fn<(colors: string[]) => Promise<void>>(),
  saveRecentColors: vi.fn<(colors: string[]) => Promise<void>>(),
  saveHiddenPaletteColors: vi.fn<(colors: string[]) => Promise<void>>(),
  loadAutoColorPreferences: vi.fn<() => Promise<{ enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }>>(),
  saveAutoColorPreferences: vi.fn<(prefs: { enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }) => Promise<void>>(),
  AUTO_COLOR_GRID_PX_VALUES: [2, 4, 16] as const,
  AUTO_COLOR_GRID_PX_DEFAULT: 4 as const,
  normalizeAutoColorGridPx: (value: unknown) => (value === 2 || value === 4 || value === 16 ? value : 4),
  AUTO_COLOR_SOURCE_VALUES: ['canvas', 'photo'] as const,
  AUTO_COLOR_SOURCE_DEFAULT: 'canvas' as const,
  normalizeAutoColorSource: (value: unknown) => (value === 'canvas' || value === 'photo' ? value : 'canvas'),
  AUTO_COLOR_RESAMPLE_PX_DEFAULT: 0,
  AUTO_COLOR_RESAMPLE_PX_MAX: 200,
  normalizeAutoColorResamplePx: (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(200, Math.max(0, Math.round(value))) : 0,
}));

class HookRuntime {
  private cursor = 0;
  private slots: Array<{ value?: unknown; deps?: unknown[]; cleanup?: () => void }> = [];
  private pendingEffects: Array<() => void> = [];

  beginRender() {
    this.cursor = 0;
    this.pendingEffects = [];
  }

  finishRender() {
    for (const effect of this.pendingEffects) effect();
  }

  useState<T>(initial: T | (() => T)): [T, (next: T | ((current: T) => T)) => void] {
    const index = this.cursor++;
    const slot = this.slots[index] ??= {};
    if (!('value' in slot)) slot.value = typeof initial === 'function' ? (initial as () => T)() : initial;
    return [slot.value as T, (next) => {
      slot.value = typeof next === 'function' ? (next as (current: T) => T)(slot.value as T) : next;
    }];
  }

  useRef<T>(initial: T) {
    const index = this.cursor++;
    const slot = this.slots[index] ??= { value: { current: initial } };
    return slot.value as { current: T };
  }

  useMemo<T>(factory: () => T, deps: unknown[]): T {
    const index = this.cursor++;
    const slot = this.slots[index] ??= {};
    if (!sameDeps(slot.deps, deps)) {
      slot.value = factory();
      slot.deps = deps;
    }
    return slot.value as T;
  }

  useCallback<T>(callback: T, deps: unknown[]): T {
    return this.useMemo(() => callback, deps);
  }

  useEffect(effect: () => void | (() => void), deps?: unknown[]) {
    const index = this.cursor++;
    const slot = this.slots[index] ??= {};
    if (deps && sameDeps(slot.deps, deps)) return;
    this.pendingEffects.push(() => {
      slot.cleanup?.();
      const cleanup = effect();
      slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
      slot.deps = deps;
    });
  }
}

function sameDeps(previous: unknown[] | undefined, next: unknown[]) {
  return Boolean(previous && previous.length === next.length && previous.every((value, index) => Object.is(value, next[index])));
}

let runtime = new HookRuntime();
/** Per-component hook frames so extracted tabs keep state across expansions. */
let componentFrames = new Map<string, { slots: Array<{ value?: unknown; deps?: unknown[]; cleanup?: () => void }> }>();
// 49-06 (UAT round 2): the tool-pane tab is a Studio-owned signal. The harness
// shares ONE signal across renders so a manual tab click sticks through
// re-renders (the 47 UAT contract) and a Bg clip selection forces Background.
let toolTabSignal = signal<'paint' | 'track' | 'background'>('paint');

vi.mock('preact/hooks', () => ({
  useState: <T,>(initial: T | (() => T)) => runtime.useState(initial),
  useRef: <T,>(initial: T) => runtime.useRef(initial),
  useMemo: <T,>(factory: () => T, deps: unknown[]) => runtime.useMemo(factory, deps),
  useCallback: <T,>(callback: T, deps: unknown[]) => runtime.useCallback(callback, deps),
  useEffect: (effect: () => void | (() => void), deps?: unknown[]) => runtime.useEffect(effect, deps),
}));

vi.mock('../../../lib/paintPreferences', () => mocks);
vi.mock('../../sidebar/SidebarScrollArea', () => ({
  // 260905-epb: a marker div exposes the scroll-region boundary in the vnode
  // tree so the hierarchy tests can assert what is pinned vs. what scrolls.
  SidebarScrollArea: ({ children }: { children: ComponentChildren }) => ({ type: 'div', props: { class: 'sidebar-scroll-area-mock', children } }),
}));
vi.mock('./PhysicsPaintScriptsPanel', () => ({
  PhysicsPaintScriptsPanel: () => null,
}));
// Icons used by the panel tree pulled in through WatercolorModuleSection
// (AquarelleToolRow + BrushesDocker) and the sections this harness walks.
vi.mock('lucide-preact', () => {
  const Icon = () => null;
  return {
    GripHorizontal: Icon,
    X: Icon,
    Trash2: Icon,
    AudioWaveform: Icon,
    // 261230-llr: kept for AquarelleToolRow (the Medium tool row glyph in the
    // panel tree), not for any colour-mode glyph — the top-pane Color tab uses
    // Image / ImagePlus / SprayCan again.
    Paintbrush: Icon,
    Droplet: Icon,
    Droplets: Icon,
    // quick 261225-hvk: the Blender tool row (AquarelleToolRow) wears Blend.
    Blend: Icon,
    Pen: Icon,
    Eraser: Icon,
    Plus: Icon,
    Minus: Icon,
    FolderOpen: Icon,
    Star: Icon,
    ChevronDown: Icon,
    ChevronRight: Icon,
    Search: Icon,
    // 261230-7c0 UAT round 2: the top-pane Color tab mode glyphs (dot / Image / ImagePlus / SprayCan).
    Image: Icon,
    ImagePlus: Icon,
    SprayCan: Icon,
  };
});
// The Background Clip section is signals-driven (useSignal only); the harness
// walks components as plain function calls, so useSignal maps to the real
// signal core (the BackgroundAssetPickerView.test.ts pattern).
vi.mock('@preact/signals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@preact/signals')>();
  return {
    ...actual,
    useSignal: <Value,>(value: Value) => actual.signal(value),
  };
});

function baseProps(overrides: Partial<PhysicsPaintRightPanelProps> = {}): PhysicsPaintRightPanelProps {
  return {
    color: '#103c65',
    onBrushSizeChange: vi.fn(),
    onion: { enabled: true, previous: true, next: true, count: 1, opacity: 50 },
    playWiggle: { strokeDeformation: 0, strokePosition: 0, strokeRotation: 0, strokeScale: 0 },
    onColorChange: vi.fn(),
    onOnionChange: vi.fn(),
    onPlayWiggleChange: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onClearFrame: vi.fn(),
    trackName: 'Paint 1',
    trackOpacity: 1,
    trackBlendMode: 'normal',
    onTrackOpacityChange: vi.fn(),
    onTrackBlendChange: vi.fn(),
    scripts: { library: { enterScripts: vi.fn() } } as unknown as PhysicsPaintRightPanelProps['scripts'],
    toolTab: toolTabSignal,
    ...overrides,
  };
}

function renderPanel(props: PhysicsPaintRightPanelProps): AnyVNode {
  runtime.beginRender();
  const tree = PhysicsPaintRightPanel(props) as AnyVNode;
  runtime.finishRender();
  return tree;
}

/**
 * Call a function component against a persistent per-component hook frame
 * (I-10 adoption). Extracted tabs (RightPanelColorTab etc.) own their
 * useState/useRef slots; a shared cursor would collide with the panel's own
 * slots, and a per-call fresh frame would wipe palette state between
 * lookups. One frame per component name mirrors Preact's per-instance hooks.
 */
function callComponent(type: (props: Record<string, any>) => unknown, props: Record<string, any>): unknown {
  const name = type.name || 'anon';
  const internals = runtime as unknown as {
    cursor: number;
    slots: Array<{ value?: unknown; deps?: unknown[]; cleanup?: () => void }>;
    pendingEffects: Array<() => void>;
  };
  const savedCursor = internals.cursor;
  const savedSlots = internals.slots;
  let frame = componentFrames.get(name);
  if (!frame) {
    frame = { slots: [] };
    componentFrames.set(name, frame);
  }
  internals.cursor = 0;
  internals.slots = frame.slots;
  const savedPending = internals.pendingEffects;
  internals.pendingEffects = [];
  try {
    const result = type(props);
    const ownEffects = internals.pendingEffects;
    internals.pendingEffects = savedPending;
    for (const effect of ownEffects) effect();
    return result;
  } finally {
    internals.slots = savedSlots;
    internals.cursor = savedCursor;
  }
}

function childrenOf(node: unknown): unknown[] {
  if (Array.isArray(node)) return node.flatMap(childrenOf);
  if (!node || typeof node !== 'object') return [];
  const vnode = node as AnyVNode;
  if (typeof vnode.type === 'function') {
    // The harness invokes components by hand, so function vnodes stay
    // unexpanded in the returned tree — expand them so lookups and the text
    // walker reach the elements the component actually renders.
    const rendered = callComponent(vnode.type as (props: Record<string, any>) => unknown, vnode.props);
    return [vnode, ...childrenOf(rendered)];
  }
  const children = vnode.props?.children;
  return [vnode, ...childrenOf(children)];
}

function textContent(node: unknown): string {
  const parts: string[] = [];
  const walk = (current: unknown) => {
    if (typeof current === 'string' || typeof current === 'number') { parts.push(String(current)); return; }
    if (!current || typeof current !== 'object') return;
    if (Array.isArray(current)) { for (const child of current) walk(child); return; }
    const vnode = current as AnyVNode;
    if (typeof vnode.type === 'function') {
      // Expand extracted tab components so track/onion labels inside
      // RightPanel*Tab reach the text walker (I-10).
      try {
        walk(callComponent(vnode.type as (props: Record<string, any>) => unknown, vnode.props));
      } catch {
        // Unrenderable mock leaf — contributes no text.
      }
      return;
    }
    walk(vnode.props?.children);
  };
  walk(node);
  return parts.join(' ');
}

function findById(tree: AnyVNode, id: string): AnyVNode {
  // Skip function-component vnodes (their props.id mirrors the element's)
  // so the lookup lands on the rendered host element, e.g. the range input
  // inside PanelSlider rather than the PanelSlider vnode itself.
  const match = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return vnode.props?.id === id && typeof vnode.type !== 'function';
  }) as AnyVNode | undefined;
  expect(match, `Missing element with id ${id}`).toBeDefined();
  return match!;
}

/**
 * The blended SliderStepper vnode for a field (the id rides on the component,
 * whose rendered root also carries it). Assertions read the COMPONENT's props —
 * value / min / max / commitOnRelease / onChange. Matched on the exported
 * component identity so the wrapping PanelSlider (same id prop) never wins.
 */
function findStepper(tree: AnyVNode, id: string): AnyVNode {
  const match = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return vnode.type === SliderStepper && vnode.props?.id === id;
  }) as AnyVNode | undefined;
  expect(match, `Missing SliderStepper with id ${id}`).toBeDefined();
  return match!;
}

/** The five-option blend select in the Track section (TML-04). */
const TRACK_BLEND_OPTIONS = ['normal', 'screen', 'multiply', 'overlay', 'add'];

/** Find a host element by class (the harness walks expanded components). */
function findByClass(tree: AnyVNode, className: string): AnyVNode {
  const match = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && String(vnode.props?.class ?? '').split(/\s+/).includes(className);
  }) as AnyVNode | undefined;
  expect(match, `Missing element with class ${className}`).toBeDefined();
  return match!;
}

/** True when a host element vnode carries the given class (260905-epb). */
function hasClass(node: unknown, className: string): boolean {
  const vnode = node as AnyVNode;
  return typeof vnode?.type !== 'function' && String(vnode?.props?.class ?? '').split(/\s+/).includes(className);
}

/** The raw children of a host element vnode — no function-vnode expansion. */
function directChildrenOf(node: AnyVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
}

/** Click a tool-pane tab and re-render so the harness picks up the state. */
function clickToolTab(tree: AnyVNode, tabClass: string): void {
  const tab = findByClass(tree, tabClass);
  (tab.props.onClick as () => void)();
}

/** Render the panel and open the 'Track' tab (the initial tab is 'Paint'). */
function renderPanelWithTrackTab(props: PhysicsPaintRightPanelProps): AnyVNode {
  const tree = renderPanel(props);
  clickToolTab(tree, 'physics-paint-tab-track-option');
  return renderPanel(props);
}

beforeEach(() => {
  runtime = new HookRuntime();
  componentFrames = new Map();
  toolTabSignal = signal<'paint' | 'track' | 'background'>('paint');
  vi.clearAllMocks();
  mocks.loadFavoriteColors.mockResolvedValue([]);
  mocks.loadRecentColors.mockResolvedValue([]);
  mocks.loadHiddenPaletteColors.mockResolvedValue([]);
  mocks.saveFavoriteColors.mockResolvedValue();
  mocks.saveRecentColors.mockResolvedValue();
  mocks.saveHiddenPaletteColors.mockResolvedValue();
  mocks.loadAutoColorPreferences.mockResolvedValue({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: null });
  mocks.saveAutoColorPreferences.mockResolvedValue();
});

describe('Physics Paint right panel Track section (47-03, TML-04 + 47 UAT tabs)', () => {
  it('hosts the track options behind the Track tab: active track name, opacity slider value, and blend select value', () => {
    const tree = renderPanelWithTrackTab(baseProps({
      trackName: 'Paint 1',
      trackOpacity: 0.5,
      trackBlendMode: 'multiply',
    }));

    // 261008-ryq: the tool-pane tabs are Paint | Track | Audio (relabeled —
    // no 'option' suffix), each asserted on its OWN button so the check does
    // not pass off unrelated panel text.
    const paintTab = textContent(findByClass(tree, 'physics-paint-tab-paint-option'));
    expect(paintTab).toContain('Paint');
    expect(paintTab).not.toContain('option');
    const trackTab = textContent(findByClass(tree, 'physics-paint-tab-track-option'));
    expect(trackTab).toContain('Track');
    expect(trackTab).not.toContain('option');
    expect(textContent(findByClass(tree, 'physics-paint-tab-audio-option'))).toContain('Audio');
    expect(textContent(tree)).toContain('Blend');
    expect(textContent(tree)).toContain('Paint 1');
    expect(findStepper(tree, 'physics-track-opacity').props.value).toBe(0.5);
    expect(findById(tree, 'physics-track-blend').props.value).toBe('multiply');
  });

  it('keeps the track controls out of the Paint panel (47 UAT)', () => {
    const tree = renderPanel(baseProps());
    expect(findByClass(tree, 'physics-paint-tab-paint-option').props['aria-selected']).toBe(true);
    expect(findByClass(tree, 'physics-paint-tab-track-option').props['aria-selected']).toBe(false);
    expect(textContent(tree)).not.toContain('Track:');
  });

  it('commits the track opacity only when the thumb is released (48-06 UAT)', () => {
    // Clamping first (fresh signal draft): the slider display always clamps to
    // the declared 0..1 range (47-03 TML-04).
    const clampedUp = renderPanelWithTrackTab(baseProps({ trackOpacity: 1.5 }));
    expect(findStepper(clampedUp, 'physics-track-opacity').props.value).toBe(1);

    const clampedDown = renderPanelWithTrackTab(baseProps({ trackOpacity: -0.2 }));
    expect(findStepper(clampedDown, 'physics-track-opacity').props.value).toBe(0);

    const props = baseProps({ trackOpacity: 0.5 });
    const tree = renderPanelWithTrackTab(props);
    const stepper = findStepper(tree, 'physics-track-opacity');

    // The panel hands the blended component the release-commit law and the
    // raw commit callback; the drag draft itself lives inside SliderStepper.
    expect(stepper.props.commitOnRelease).toBe(true);
    expect(stepper.props.onChange).toBe(props.onTrackOpacityChange);
    expect(props.onTrackOpacityChange).not.toHaveBeenCalled();
    expect(stepper.props.min).toBe(0);
    expect(stepper.props.max).toBe(1);
  });

  it('commits the selected blend mode once and offers exactly the five BlendMode options', () => {
    const props = baseProps({ trackBlendMode: 'normal' });
    const tree = renderPanelWithTrackTab(props);

    findById(tree, 'physics-track-blend').props.onChange({ currentTarget: { value: 'screen' } });

    expect(props.onTrackBlendChange).toHaveBeenCalledOnce();
    expect(props.onTrackBlendChange).toHaveBeenCalledWith('screen');

    const select = findById(tree, 'physics-track-blend');
    const options = childrenOf(select)
      .filter((node) => (node as AnyVNode).type === 'option')
      .map((node) => (node as AnyVNode).props.value);
    expect(options).toEqual(TRACK_BLEND_OPTIONS);
  });

  it('re-renders to the new active track values when the active track changes (D-05)', () => {
    const first = renderPanelWithTrackTab(baseProps({
      trackName: 'Paint 1',
      trackOpacity: 0.5,
      trackBlendMode: 'multiply',
    }));

    expect(textContent(first)).toContain('Paint 1');
    expect(findStepper(first, 'physics-track-opacity').props.value).toBe(0.5);
    expect(findById(first, 'physics-track-blend').props.value).toBe('multiply');

    const second = renderPanelWithTrackTab(baseProps({
      trackName: 'Paint 2',
      trackOpacity: 1,
      trackBlendMode: 'normal',
    }));

    expect(textContent(second)).toContain('Paint 2');
    expect(textContent(second)).not.toContain('Paint 1');
    expect(findStepper(second, 'physics-track-opacity').props.value).toBe(1);
    expect(findById(second, 'physics-track-blend').props.value).toBe('normal');
  });

  it('keeps the manually selected tab across re-renders — no auto-select fights the user\'s choice (47 UAT)', () => {
    // Track selection, tool changes, and paint activity must NEVER move the
    // tab: a manual 'Track' click sticks through re-renders with
    // different active tracks/tools, and a paint revision bump does not
    // revert it.
    // 261027-klx: Water color is the only module — the Paint tab renders the
    // watercolor module section.
    const previousModule = activeModule.value;
    activeModule.value = 'watercolor';
    try {
      const first = renderPanel(baseProps());
      clickToolTab(first, 'physics-paint-tab-track-option');
      const onTrack = renderPanel(baseProps());
      expect(findStepper(onTrack, 'physics-track-opacity')).toBeDefined();

      // Active track changes + a paint revision bump: the tab stays put.
      renderPanel(baseProps({ trackName: 'Paint 2' }));
      physicPaintVersion.value++;
      const afterPaintBump = renderPanel(baseProps({ trackName: 'Paint 2' }));

      expect(findByClass(afterPaintBump, 'physics-paint-tab-track-option').props['aria-selected']).toBe(true);
      expect(findStepper(afterPaintBump, 'physics-track-opacity')).toBeDefined();

      // Manual 'Paint' click also sticks.
      clickToolTab(afterPaintBump, 'physics-paint-tab-paint-option');
      const onPaint = renderPanel(baseProps());
      expect(findByClass(onPaint, 'physics-paint-tab-paint-option').props['aria-selected']).toBe(true);
      expect(findByClass(onPaint, 'physics-paint-module-section')).toBeDefined();
    } finally {
      activeModule.value = previousModule;
    }
  });

  it('49-06 UAT round 2: a selected Bg clip shows the Background option tab — a THIRD tab that never replaces Track option', () => {
    const selectedBackgroundClipId = signal<string | null>('clip-1');
    const tree = renderPanel(baseProps({
      backgroundClipSection: {
        layerId: 'layer-1',
        selectedBackgroundClipId,
        ports: {},
      },
    }));
    // The Background option tab appears and is active.
    expect(findByClass(tree, 'physics-paint-tab-background-option').props['aria-selected']).toBe(true);
    // Track option is STILL present — it is never replaced by the clip section.
    expect(findByClass(tree, 'physics-paint-tab-track-option')).toBeDefined();
    expect(findByClass(tree, 'physics-paint-tab-paint-option')).toBeDefined();
    // The Track section content is NOT shown while a clip is selected.
    const trackOpacity = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return vnode.props?.id === 'physics-track-opacity';
    });
    expect(trackOpacity).toBeUndefined();
  });

  it('49-06 UAT round 2: clearing the Bg selection returns the panel to the manual tab (Track option)', () => {
    const selectedBackgroundClipId = signal<string | null>('clip-1');
    const props = baseProps({
      backgroundClipSection: {
        layerId: 'layer-1',
        selectedBackgroundClipId,
        ports: {},
      },
    });
    const withClip = renderPanel(props);
    expect(findByClass(withClip, 'physics-paint-tab-background-option').props['aria-selected']).toBe(true);
    // The controller clears the selection (a Paint track click) AND returns
    // the tool tab to Track — the Background tab disappears and the manual
    // Track tab shows again.
    selectedBackgroundClipId.value = null;
    toolTabSignal.value = 'track';
    const cleared = renderPanel(props);
    const backgroundTab = childrenOf(cleared).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-tab-background-option');
    });
    expect(backgroundTab).toBeUndefined();
    expect(findByClass(cleared, 'physics-paint-tab-track-option').props['aria-selected']).toBe(true);
    expect(findStepper(cleared, 'physics-track-opacity')).toBeDefined();
  });
});

class PointerTarget extends EventTarget {
  captured = true;
  released: number[] = [];

  hasPointerCapture() { return this.captured; }
  releasePointerCapture(pointerId: number) { this.released.push(pointerId); this.captured = false; }
}

function pointerEvent(type: string, clientY = 0, pointerId = 7): PointerEvent {
  const event = new Event(type) as PointerEvent;
  Object.defineProperties(event, {
    clientY: { value: clientY },
    pointerId: { value: pointerId },
  });
  return event;
}

describe('Physics Paint right panel session controls', () => {
  it.each(['pointerup', 'pointercancel'] as const)('releases capture and removes resize listeners on %s', (endEvent) => {
    const target = new PointerTarget();
    const resize = vi.fn();
    createPhysicsPaintPaneResizeDrag({ target: target as unknown as HTMLElement, pointerId: 7, resize });

    target.dispatchEvent(pointerEvent('pointermove', 44));
    target.dispatchEvent(pointerEvent(endEvent));
    target.dispatchEvent(pointerEvent('pointermove', 88));

    expect(resize).toHaveBeenCalledOnce();
    expect(resize).toHaveBeenCalledWith(44);
    expect(target.released).toEqual([7]);
  });

  it('ignores move and end events from another pointer', () => {
    const target = new PointerTarget();
    const resize = vi.fn();
    createPhysicsPaintPaneResizeDrag({ target: target as unknown as HTMLElement, pointerId: 7, resize });

    target.dispatchEvent(pointerEvent('pointermove', 44, 8));
    target.dispatchEvent(pointerEvent('pointerup', 0, 8));
    target.dispatchEvent(pointerEvent('pointermove', 55, 7));

    expect(resize).toHaveBeenCalledOnce();
    expect(resize).toHaveBeenCalledWith(55);
    expect(target.released).toEqual([]);
  });

  it('removes resize listeners and releases capture on lost capture and explicit unmount cleanup', () => {
    const lostTarget = new PointerTarget();
    const lostResize = vi.fn();
    createPhysicsPaintPaneResizeDrag({ target: lostTarget as unknown as HTMLElement, pointerId: 7, resize: lostResize });
    lostTarget.dispatchEvent(new Event('lostpointercapture'));
    lostTarget.dispatchEvent(pointerEvent('pointermove', 44));
    expect(lostResize).not.toHaveBeenCalled();
    expect(lostTarget.released).toEqual([7]);

    const unmountedTarget = new PointerTarget();
    const unmountedResize = vi.fn();
    const cleanup = createPhysicsPaintPaneResizeDrag({ target: unmountedTarget as unknown as HTMLElement, pointerId: 8, resize: unmountedResize });
    cleanup();
    unmountedTarget.dispatchEvent(pointerEvent('pointermove', 55));
    unmountedTarget.dispatchEvent(pointerEvent('pointerup'));
    expect(unmountedResize).not.toHaveBeenCalled();
    expect(unmountedTarget.released).toEqual([8]);
    cleanup();
    expect(unmountedTarget.released).toEqual([8]);
  });

  it('releases the previous drag before a replacement drag captures the same handle', () => {
    const target = new PointerTarget();
    const firstResize = vi.fn();
    const firstCleanup = createPhysicsPaintPaneResizeDrag({ target: target as unknown as HTMLElement, pointerId: 7, resize: firstResize });

    firstCleanup();
    target.captured = true;
    const secondResize = vi.fn();
    createPhysicsPaintPaneResizeDrag({ target: target as unknown as HTMLElement, pointerId: 8, resize: secondResize });
    target.dispatchEvent(pointerEvent('pointermove', 66, 7));
    target.dispatchEvent(pointerEvent('pointermove', 77, 8));
    target.dispatchEvent(pointerEvent('pointercancel', 0, 8));

    expect(target.released).toEqual([7, 8]);
    expect(firstResize).not.toHaveBeenCalled();
    expect(secondResize).toHaveBeenCalledOnce();
    expect(secondResize).toHaveBeenCalledWith(77);
  });
});

describe('PhysicsPaintRightPanel scroll hierarchy (260905-epb)', () => {
  it('pins the tools pane tablist as a sibling of the scroll area with the tab panel inside it', () => {
    const tree = renderPanel(baseProps());
    const toolsPane = findByClass(tree, 'physics-paint-right-pane-tools');
    const direct = directChildrenOf(toolsPane);
    // The tablist is a direct child of the pane — a sibling of the scroll area,
    // never a descendant of it.
    const tablist = direct.find((child) => hasClass(child, 'physics-paint-options-tabs-tool'));
    expect(tablist).toBeDefined();
    const scrollAreaVnode = direct.find((child) => {
      const vnode = child as AnyVNode;
      return typeof vnode.type === 'function' && String(vnode.props?.class ?? '').includes('physics-paint-right-pane-scroll-area');
    });
    expect(scrollAreaVnode).toBeDefined();
    // The tab panel content IS inside the scroll area.
    const section = childrenOf(scrollAreaVnode).find((node) => hasClass(node, 'physics-paint-options-tabs-section'));
    expect(section).toBeDefined();
  });

  it('pins the secondary pane tablist as a sibling of the scroll area with the tab panel inside it', () => {
    const tree = renderPanel(baseProps());
    // Open the Onion tab so the pane-level scroll area wraps the tab panel
    // (the scripts tab renders the ScriptsPanel directly, no pane scroll area).
    const onionTab = findByClass(tree, 'physics-paint-tab-onion');
    (onionTab.props.onClick as () => void)();
    const onionTree = renderPanel(baseProps());
    const secondaryPane = findByClass(onionTree, 'physics-paint-right-pane-secondary');
    const direct = directChildrenOf(secondaryPane);
    const tablist = direct.find((child) => hasClass(child, 'physics-paint-options-tabs-navigation'));
    expect(tablist).toBeDefined();
    const scrollAreaVnode = direct.find((child) => {
      const vnode = child as AnyVNode;
      return typeof vnode.type === 'function' && String(vnode.props?.class ?? '').includes('physics-paint-right-pane-scroll-area');
    });
    expect(scrollAreaVnode).toBeDefined();
    const section = childrenOf(scrollAreaVnode).find((node) => hasClass(node, 'physics-paint-options-tabs-section'));
    expect(section).toBeDefined();
  });

  it('keeps the primary pane tablist as a sibling of the scroll area (UI checklist row 6)', () => {
    const tree = renderPanel(baseProps());
    const primaryPane = findByClass(tree, 'physics-paint-right-pane-primary');
    const direct = directChildrenOf(primaryPane);
    expect(direct.some((child) => hasClass(child, 'physics-paint-options-tabs-top'))).toBe(true);
    const scrollAreaVnode = direct.find((child) => {
      const vnode = child as AnyVNode;
      return typeof vnode.type === 'function' && String(vnode.props?.class ?? '').includes('physics-paint-right-pane-scroll-area');
    });
    expect(scrollAreaVnode).toBeDefined();
    const content = childrenOf(scrollAreaVnode).find((node) => hasClass(node, 'physics-paint-right-pane-content'));
    expect(content).toBeDefined();
  });
});

describe('Physics Paint right panel Motion tab Rotation/Scale (261030-ey9)', () => {
  function renderMotionTab(props: PhysicsPaintRightPanelProps): AnyVNode {
    const tree = renderPanel(props);
    const motionTab = findByClass(tree, 'physics-paint-tab-motion');
    (motionTab.props.onClick as () => void)();
    return renderPanel(props);
  }

  it('renders Rotate and Scale after Deform and Move, reading the four-member wiggle record', () => {
    const props = baseProps({ playWiggle: { strokeDeformation: 12, strokePosition: 34, strokeRotation: 56, strokeScale: 78 } });
    const tree = renderMotionTab(props);
    expect(findStepper(tree, 'physics-play-deform').props.value).toBe(12);
    expect(findStepper(tree, 'physics-play-move').props.value).toBe(34);
    expect(findStepper(tree, 'physics-play-rotate').props.value).toBe(56);
    expect(findStepper(tree, 'physics-play-scale').props.value).toBe(78);
    expect(findStepper(tree, 'physics-play-rotate').props.label).toBe('Rotate');
    expect(findStepper(tree, 'physics-play-scale').props.label).toBe('Scale');
  });

  it('writes Rotate and Scale through onPlayWiggleChange with the other members preserved and clamped', () => {
    const onPlayWiggleChange = vi.fn();
    const props = baseProps({
      playWiggle: { strokeDeformation: 12, strokePosition: 34, strokeRotation: 56, strokeScale: 78 },
      onPlayWiggleChange,
    });
    const tree = renderMotionTab(props);
    (findStepper(tree, 'physics-play-rotate').props.onChange as (value: number) => void)(250);
    expect(onPlayWiggleChange).toHaveBeenLastCalledWith({ strokeDeformation: 12, strokePosition: 34, strokeRotation: 100, strokeScale: 78 });
    (findStepper(tree, 'physics-play-scale').props.onChange as (value: number) => void)(-5);
    expect(onPlayWiggleChange).toHaveBeenLastCalledWith({ strokeDeformation: 12, strokePosition: 34, strokeRotation: 56, strokeScale: 0 });
  });
});

/** Render the panel and open the Onion tab (the initial tab is 'Paint'). */
function renderPanelWithOnionTab(props: PhysicsPaintRightPanelProps): AnyVNode {
  const tree = renderPanel(props);
  clickToolTab(tree, 'physics-paint-tab-onion');
  return renderPanel(props);
}

describe('Physics Paint right panel Onion tab (261108)', () => {
  it('renders both onion controls through the shared SliderStepper, clamped', () => {
    const tree = renderPanelWithOnionTab(baseProps({
      onion: { enabled: true, previous: true, next: true, count: 9, opacity: 140 },
    }));
    expect(findStepper(tree, 'physics-onion-count').props.value).toBe(3);
    expect(findStepper(tree, 'physics-onion-count').props.min).toBe(1);
    expect(findStepper(tree, 'physics-onion-count').props.max).toBe(3);
    expect(findStepper(tree, 'physics-onion-opacity').props.value).toBe(100);
    expect(findStepper(tree, 'physics-onion-opacity').props.label).toBe('Onion value');
  });

  it('writes onion changes through onOnionChange with the other flags preserved', () => {
    const onOnionChange = vi.fn();
    const tree = renderPanelWithOnionTab(baseProps({
      onion: { enabled: true, previous: false, next: true, count: 1, opacity: 50 },
      onOnionChange,
    }));
    (findStepper(tree, 'physics-onion-count').props.onChange as (value: number) => void)(2);
    expect(onOnionChange).toHaveBeenLastCalledWith({ enabled: true, previous: false, next: true, count: 2, opacity: 50 });
    (findStepper(tree, 'physics-onion-opacity').props.onChange as (value: number) => void)(75);
    expect(onOnionChange).toHaveBeenLastCalledWith({ enabled: true, previous: false, next: true, count: 1, opacity: 75 });
  });
});

/** Hand-rolled controller + ports for the Audio tab (261008-ryq). */
function audioTabHarness(missingIds: ReadonlySet<string> = new Set()) {
  const selectedSoundId = signal<string | null>('clip-1');
  const controller = {
    audios: [
      { id: 'clip-1', sourcePath: '/Users/test/Music/one.wav', startFrame: 0, inFrame: 2, outFrame: 24, enabled: true },
      { id: 'clip-2', sourcePath: '/Users/test/Music/two.wav', startFrame: 12, inFrame: 0, outFrame: 18, enabled: false },
    ],
    selectedSoundId,
    removeArmed: false,
    busy: false,
    confirmRemove: vi.fn(),
    requestRemove: vi.fn(),
    disarmRemove: vi.fn(),
    isSoundMissing: (clip: { id: string }) => missingIds.has(clip.id),
  } as unknown as PhysicsPaintAudioController;
  const onSelectClip = vi.fn();
  const onImportRequest = vi.fn();
  const props = baseProps({
    audioSectionPorts: { getController: () => controller, onSelectClip, onImportRequest },
  });
  return { controller, selectedSoundId, onSelectClip, onImportRequest, props };
}

/** Render the panel with the Audio tab open. */
function renderAudioTab(props: PhysicsPaintRightPanelProps): AnyVNode {
  const tree = renderPanel(props);
  clickToolTab(tree, 'physics-paint-tab-audio-option');
  return renderPanel(props);
}

describe('Physics Paint right panel Audio tab (261008-ryq)', () => {
  it('renders one row per clip with the selected highlight, filename and frame span', () => {
    const { props } = audioTabHarness();
    const tree = renderAudioTab(props);

    const rows = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-row'));
    expect(rows).toHaveLength(2);
    const selectedRows = rows.filter((node) => hasClass(node, 'physics-paint-audio-clip-row-selected'));
    expect(selectedRows).toHaveLength(1);
    expect(textContent(selectedRows[0])).toContain('one.wav');
    expect(textContent(selectedRows[0])).toMatch(/0\s+·\s+2\s+\.\.\s+24/);
    expect(textContent(selectedRows[0])).toContain('On');
    // The unselected row carries its own span/toggle text, no highlight class.
    const otherRow = rows.find((node) => !hasClass(node, 'physics-paint-audio-clip-row-selected'))!;
    expect(textContent(otherRow)).toContain('two.wav');
    expect(textContent(otherRow)).toMatch(/12\s+·\s+0\s+\.\.\s+18/);
    expect(textContent(otherRow)).toContain('Off');
  });

  it('row click calls onSelectClip with that clip id (select + reveal + open live in the Studio handler)', () => {
    const { props, onSelectClip } = audioTabHarness();
    const tree = renderAudioTab(props);

    const selects = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-select'));
    expect(selects).toHaveLength(2);
    ((selects[1] as AnyVNode).props.onClick as () => void)();
    expect(onSelectClip).toHaveBeenCalledOnce();
    expect(onSelectClip).toHaveBeenCalledWith('clip-2');
  });

  it('trash rides the shared two-step arm: first press selects + requestRemove, second press confirms', () => {
    const { controller, selectedSoundId, props } = audioTabHarness();
    let tree = renderAudioTab(props);

    // First press on the UNARMED row 2: selects it and arms via requestRemove.
    let trashes = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-trash'));
    ((trashes[1] as AnyVNode).props.onClick as () => void)();
    expect(selectedSoundId.value).toBe('clip-2');
    expect(controller.requestRemove).toHaveBeenCalledOnce();
    expect(controller.confirmRemove).not.toHaveBeenCalled();

    // Arm lands (the fake mirrors the controller's armed state) → second press confirms.
    (controller as { removeArmed: boolean }).removeArmed = true;
    tree = renderPanel(props);
    trashes = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-trash'));
    ((trashes[1] as AnyVNode).props.onClick as () => void)();
    expect(controller.confirmRemove).toHaveBeenCalledOnce();
  });

  it('(261009-ofk) a missing clip renders its row with the missing class and a Relink button', () => {
    const { props } = audioTabHarness(new Set(['clip-1']));
    const tree = renderAudioTab(props);

    const rows = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-row'));
    const missingRows = rows.filter((node) => hasClass(node, 'physics-paint-audio-clip-row-missing'));
    expect(missingRows).toHaveLength(1);
    const relinkButtons = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-relink'));
    expect(relinkButtons).toHaveLength(1);
    expect(textContent(relinkButtons[0])).toContain('Relink');
  });

  it('(261009-ofk) clicking Relink sets selectedSoundId to that clip id and calls onImportRequest(\'replace\') once', () => {
    const { props, controller, onImportRequest } = audioTabHarness(new Set(['clip-2']));
    const tree = renderAudioTab(props);

    const relinkButtons = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-relink'));
    expect(relinkButtons).toHaveLength(1);
    ((relinkButtons[0] as AnyVNode).props.onClick as () => void)();

    expect(controller.selectedSoundId.value).toBe('clip-2');
    expect(onImportRequest).toHaveBeenCalledTimes(1);
    expect(onImportRequest).toHaveBeenCalledWith('replace');
  });

  it('(261009-ofk) a present clip renders no Relink button', () => {
    const { props } = audioTabHarness(new Set());
    const tree = renderAudioTab(props);

    const relinkButtons = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-relink'));
    expect(relinkButtons).toHaveLength(0);
  });

  it('Import disarms first then requests the append import', () => {
    const { controller, onImportRequest, props } = audioTabHarness();
    const tree = renderAudioTab(props);

    (findByClass(tree, 'physics-paint-audio-clip-import').props.onClick as () => void)();
    expect(controller.disarmRemove).toHaveBeenCalledOnce();
    expect(onImportRequest).toHaveBeenCalledOnce();
    expect(onImportRequest).toHaveBeenCalledWith('append');
  });

  it('renders no audio arm (null, no crash) when the tab is opened without ports', () => {
    const tree = renderAudioTab(baseProps());
    const rows = childrenOf(tree).filter((node) => hasClass(node, 'physics-paint-audio-clip-row'));
    expect(rows).toHaveLength(0);
    expect(childrenOf(tree).some((node) => hasClass(node, 'physics-paint-audio-clip-list'))).toBe(false);
  });
});

// quick-261023-ors: the LAST top-pane tab — the read-only script-memory gauge.
const SAMPLE_MEMORY_SNAPSHOT: ScriptMemorySnapshot = {
  capturedAt: '2026-10-23T00:00:00.000Z',
  approxMethod: 'json-utf8-byte-length',
  watercolor: {
    // 261027-klx: one script store — frame 9 carries a script too so the
    // frame-scoped purge rows keep a "scripted frame" fixture.
    frames: [
      { frame: 5, strokes: 2, points: 20, approxBytes: 2048 },
      { frame: 9, strokes: 3, points: 30, approxBytes: 4096 },
    ],
    deleted: { strokes: 0, points: 0, approxBytes: 0 },
    orphanedStrokes: 0,
    skippedStrokes: 0,
    dryEvents: { count: 0, approxBytes: 0 },
    totals: { frames: 2, strokes: 5, points: 50, approxBytes: 6144 },
  },
  frameCache: {
    scope: 'this-webview',
    totalBytes: 3072,
    caches: [
      { name: 'frameLru', kind: 'decoded-image', byteTotalBytes: 1024, entryCount: 2 },
      { name: 'generatedRenderSource', kind: 'compressed-bytes', byteTotalBytes: 2048, entryCount: 1 },
    ],
  },
};

function memorySectionFixture(frame = 5): StudioScriptMemorySection {
  return {
    ports: {
      read: () => SAMPLE_MEMORY_SNAPSHOT,
      purgeFrame: vi.fn(() => true),
      purgeRail: vi.fn(() => true),
      clearRail: vi.fn(() => true),
    },
    frame: signal(frame),
    railContext: signal<{
      trackName: string;
      railSelected: boolean;
      keyRail: { frames: readonly number[]; startFrame: number; endFrame: number } | null;
    } | null>({ trackName: 'Paint 1', railSelected: false, keyRail: null }),
  };
}

function topPaneTabLabels(tree: AnyVNode): string[] {
  return childrenOf(tree)
    .filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).some((token) => token.startsWith('physics-paint-tab-top-'));
    })
    .map((node) => textContent(node));
}

/**
 * 261230-7c0 UAT round 2 (artist): the top-pane Color tab leads with the
 * active colour-mode glyph beside its label — the 14 px foreground dot for
 * Solid color, else the Image / ImagePlus / SprayCan lucide glyph (the test
 * mock shares one Icon component, so the tint prop identifies the mode).
 */
function topColorTabGlyph(tree: AnyVNode): AnyVNode {
  const tab = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function'
      && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-tab-top-color');
  }) as AnyVNode | undefined;
  expect(tab, 'the top-pane Color tab renders').toBeDefined();
  const glyph = childrenOf(tab).filter((node) => {
    const vnode = node as AnyVNode;
    if (vnode === tab) return false;
    if (typeof vnode.type === 'function') return vnode.props?.size === 14 && typeof vnode.props?.color === 'string';
    return String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-auto-color-color-dot');
  })[0] as AnyVNode | undefined;
  expect(glyph, 'the top-pane Color tab carries a mode glyph').toBeDefined();
  return glyph!;
}

// 2026-12-07: the Memory tab left the panel for the floating Memory sheet
// (opened from the tool rail). The content component is unchanged, so the
// behaviour laws below render it directly; the sheet's own mount is pinned in
// physicsPaintMemoryModal.test.ts.
describe('Physics Paint Memory gauge (quick-261023-ors)', () => {
  const previousModule = activeModule.value;

  beforeEach(() => {
    // The tab component owns a 2 s cache interval; fake timers keep the
    // harness deterministic and stop it leaking between cases.
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    activeModule.value = previousModule;
  });

  it('top-pane tabs are Color + Brush + Paper + Light', () => {
    activeModule.value = 'watercolor';
    const tree = renderPanel(baseProps());
    // 261028-k03c D2: the Brush tab is back (261027-gh9g had retired it).
    // 261029-hy2: the Settings tab is retired — its content lives in the
    // floating Settings sheet opened from the Brush tab.
    // 2026-12-07: Light is its own tab after Paper (renamed Render in round 3);
    // Paper sheds the light rows and its label; the Memory tab moved to the
    // floating sheet.
    expect(topPaneTabLabels(tree)).toEqual(['Solid color', 'Brush', 'Paper', 'Render']);
  });

  it('renders contextual scripts, the selected frame, then frame caches', () => {
    activeModule.value = 'watercolor';
    const tree = renderMemoryTab(memorySectionFixture(9));
    // The leaf's mount effect writes the snapshot signal AFTER its first
    // render; the harness has no re-render cycle, so walk once to mount it and
    // read the tree again (the real Preact runtime re-renders on the write).
    textContent(tree);
    const text = textContent(tree);

    // One script store: the watercolor ledger is the whole readout.
    expect(text).toContain('Scripts total');
    expect(text).toMatch(/Scripts total\s*·\s*Watercolor\s*:/);
    // One script store: no Brush-module figure can appear in the gauge body.
    expect(textContent(findByClass(tree, 'physics-paint-memory-details'))).not.toContain('Brush');
    // Only the SELECTED frame is listed (no long per-frame inventory).
    expect(text).toContain('Frame 9');
    expect(text).not.toContain('Frame 5');
    expect(findByClass(tree, 'physics-paint-memory-frame-current')).toBeDefined();
    // Caches are a SEPARATE section with their own total and named rows.
    expect(text).toContain('Frame caches');
    expect(text).toContain('frameLru');
    expect(text).toContain('generatedRenderSource');
    expect(text).toContain('Purging keeps the painted pixels');
  });

  it('shows the watercolor figure for the selected frame', () => {
    activeModule.value = 'watercolor';
    const tree = renderMemoryTab(memorySectionFixture(5));
    const text = textContent(tree);
    expect(text).toMatch(/Scripts total\s*·\s*Watercolor\s*:/);
    // One script store: no Brush-module figure can appear in the gauge body.
    expect(textContent(findByClass(tree, 'physics-paint-memory-details'))).not.toContain('Brush');
    expect(text).toContain('Frame 5');
    expect(text).toContain('Watercolor 2 strokes');
  });

  it('re-renders an unavailable line (no figures) when the read returns null', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture();
    const tree = renderMemoryTab({
      ...section,
      ports: { ...section.ports, read: () => null },
    });

    expect(textContent(tree)).toContain('Script memory is unavailable in this session.');
    expect(textContent(tree)).not.toContain('Scripts total');
  });

  // quick-261023-ors Task 2: availability gating + the two inline confirmations.
  // 2026-12-07: the content renders directly — its per-component hook frame
  // keeps the snapshot/confirm signals alive across re-renders.
  function renderMemoryTab(section: StudioScriptMemorySection): AnyVNode {
    const component = RightPanelMemoryTab as unknown as (
      props: Record<string, any>,
    ) => unknown;
    const props = {
      ports: section.ports,
      frame: section.frame,
      railContext: section.railContext,
    };
    // The leaf's mount effect writes the snapshot signal AFTER its first
    // render; render once to mount, then again (same per-component frame) to
    // read the written signal — the harness has no scheduler of its own.
    callComponent(component, props);
    return callComponent(component, props) as AnyVNode;
  }

  it('shows the per-key purge only for a selected frame that has a script', () => {
    activeModule.value = 'watercolor';
    // The fixture scripts both frame 5 and frame 9.
    const onScripted = renderMemoryTab(memorySectionFixture(9));
    expect(findByClass(onScripted, 'physics-paint-memory-purge-frame')).toBeDefined();

    const onBlank = renderMemoryTab(memorySectionFixture(42));
    expect(
      childrenOf(onBlank).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);
    // Clear-all still has script strokes on the rail, so it is offered.
    expect(findByClass(onBlank, 'physics-paint-memory-clear-rail')).toBeDefined();

    const onWatercolor = renderMemoryTab(memorySectionFixture(5));
    expect(findByClass(onWatercolor, 'physics-paint-memory-purge-frame')).toBeDefined();
  });

  it('shows each action only when it has something to purge', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture(9);
    const withScript = renderMemoryTab(section);
    expect(findByClass(withScript, 'physics-paint-memory-purge-frame')).toBeDefined();
    expect(findByClass(withScript, 'physics-paint-memory-clear-rail')).toBeDefined();
    expect(textContent(withScript)).toMatch(/Purge script on frame\s+9/);
    expect(textContent(withScript)).toMatch(/Clear all scripts on\s+Paint 1/);
    // Actions first, then the warning, then the detail content.
    const layout = textContent(withScript);
    expect(layout.indexOf('Purge script on frame')).toBeLessThan(layout.indexOf('Purging keeps'));
    expect(layout.indexOf('Purging keeps')).toBeLessThan(layout.indexOf('Frame caches'));

    // No script on the selected frame: the frame action is absent, not grayed.
    const blank = renderMemoryTab(memorySectionFixture(42));
    expect(
      childrenOf(blank).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);
    expect(findByClass(blank, 'physics-paint-memory-clear-rail')).toBeDefined();

    // Without a track context the actions still render; only the clear-all
    // label falls back, and the per-frame action is unaffected.
    const withoutRail = renderMemoryTab({ ...section, railContext: signal(null) });
    expect(findByClass(withoutRail, 'physics-paint-memory-purge-frame')).toBeDefined();
    expect(findByClass(withoutRail, 'physics-paint-memory-clear-rail')).toBeDefined();
    expect(textContent(withoutRail)).toMatch(/Clear all scripts on\s+this rail/);
  });

  it('offers the rail-range purge only for a selected key rail with scripts', () => {
    activeModule.value = 'watercolor';
    const withScripts = memorySectionFixture(9);
    withScripts.railContext.value = {
      trackName: 'Paint 1',
      railSelected: true,
      keyRail: { frames: [5, 9], startFrame: 5, endFrame: 9 },
    };
    const tree = renderMemoryTab(withScripts);
    expect(findByClass(tree, 'physics-paint-memory-purge-rail')).toBeDefined();
    expect(textContent(tree)).toMatch(/Purge scripts on rail frames\s+5-9/);
    // A selected rail hides the single-frame action.
    expect(
      childrenOf(tree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);

    // An empty rail gets no grayed button at all.
    const emptyRail = memorySectionFixture(9);
    emptyRail.railContext.value = {
      trackName: 'Paint 1',
      railSelected: true,
      keyRail: { frames: [42], startFrame: 42, endFrame: 42 },
    };
    const emptyTree = renderMemoryTab(emptyRail);
    expect(
      childrenOf(emptyTree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-rail')),
    ).toBe(false);

    // A Loop Clip rail is derived and carries no key scripts: no range action,
    // and the frame action also stays hidden while that rail is selected.
    const loopRail = memorySectionFixture(9);
    loopRail.railContext.value = { trackName: 'Paint 1', railSelected: true, keyRail: null };
    const loopTree = renderMemoryTab(loopRail);
    expect(
      childrenOf(loopTree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-rail')),
    ).toBe(false);
    expect(
      childrenOf(loopTree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);
  });

  it('shows the frame purge again once the rail is deselected', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture(9);
    section.railContext.value = {
      trackName: 'Paint 1',
      railSelected: true,
      keyRail: { frames: [9], startFrame: 9, endFrame: 9 },
    };
    const selectedTree = renderMemoryTab(section);
    expect(
      childrenOf(selectedTree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);

    section.railContext.value = { trackName: 'Paint 1', railSelected: false, keyRail: null };
    const deselectedTree = renderMemoryTab(section);
    expect(findByClass(deselectedTree, 'physics-paint-memory-purge-frame')).toBeDefined();
  });

  it('confirms the rail-range purge with the frame span', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture(9);
    section.railContext.value = {
      trackName: 'Paint 1',
      railSelected: true,
      keyRail: { frames: [5, 9], startFrame: 5, endFrame: 9 },
    };
    let tree = renderMemoryTab(section);

    (findByClass(tree, 'physics-paint-memory-purge-rail').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(textContent(tree)).toMatch(/Purge scripts on rail frames\s+5-9\s*\?/);
    (findByClass(tree, 'physics-paint-memory-confirm-cancel').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(section.ports.purgeRail).not.toHaveBeenCalled();

    (findByClass(tree, 'physics-paint-memory-purge-rail').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    (findByClass(tree, 'physics-paint-memory-confirm-ok').props.onClick as () => void)();
    expect(section.ports.purgeRail).toHaveBeenCalledTimes(1);
    expect(section.ports.purgeRail).toHaveBeenCalledWith([5, 9]);
  });

  it('hides clear-all when the rail holds no scripts at all', () => {
    activeModule.value = 'watercolor';
    const empty: ScriptMemorySnapshot = {
      ...SAMPLE_MEMORY_SNAPSHOT,
      watercolor: {
        ...SAMPLE_MEMORY_SNAPSHOT.watercolor,
        frames: [],
        totals: { frames: 0, strokes: 0, points: 0, approxBytes: 0 },
      },
    };
    const section = memorySectionFixture(5);
    const tree = renderMemoryTab({ ...section, ports: { ...section.ports, read: () => empty } });
    // Nothing to purge: no action buttons at all.
    expect(
      childrenOf(tree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-clear-rail')),
    ).toBe(false);
    expect(
      childrenOf(tree).some((node) => hasClass(node as AnyVNode, 'physics-paint-memory-purge-frame')),
    ).toBe(false);
  });

  it('confirms the per-key purge, and Cancel changes nothing', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture(9);
    let tree = renderMemoryTab(section);

    (findByClass(tree, 'physics-paint-memory-purge-frame').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(textContent(tree)).toMatch(/Purge the script of Frame\s+9\s*\?/);
    expect(textContent(tree)).toContain('The painted pixels stay');

    // Cancel restores the two buttons and touches neither store.
    (findByClass(tree, 'physics-paint-memory-confirm-cancel').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(textContent(tree)).not.toMatch(/Purge the script of Frame\s+9\s*\?/);
    expect(section.ports.purgeFrame).not.toHaveBeenCalled();
    expect(section.ports.clearRail).not.toHaveBeenCalled();

    // Confirm: the port is called with the displayed frame and the gauge is
    // re-read immediately.
    (findByClass(tree, 'physics-paint-memory-purge-frame').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    (findByClass(tree, 'physics-paint-memory-confirm-ok').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(section.ports.purgeFrame).toHaveBeenCalledTimes(1);
    expect(section.ports.purgeFrame).toHaveBeenCalledWith(9);
    expect(textContent(tree)).not.toMatch(/Purge the script of Frame\s+9\s*\?/);
  });

  it('confirms clear-all with the active-rail wording, and Cancel changes nothing', () => {
    activeModule.value = 'watercolor';
    const section = memorySectionFixture(5);
    let tree = renderMemoryTab(section);

    (findByClass(tree, 'physics-paint-memory-clear-rail').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(textContent(tree)).toContain('Clear every script on the active rail');
    expect(textContent(tree)).toContain('Every key of this rail loses its script');

    (findByClass(tree, 'physics-paint-memory-confirm-cancel').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(textContent(tree)).not.toContain('Clear every script on the active rail');
    expect(section.ports.clearRail).not.toHaveBeenCalled();

    (findByClass(tree, 'physics-paint-memory-clear-rail').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    (findByClass(tree, 'physics-paint-memory-confirm-ok').props.onClick as () => void)();
    tree = renderMemoryTab(section);
    expect(section.ports.clearRail).toHaveBeenCalledTimes(1);
    expect(textContent(tree)).not.toContain('Clear every script on the active rail');
  });
});

// 261230-7c0: the top-pane Color tab label follows the active colour mode
// (the same aquarelleAccordionIdForColorMode(aquarelleColorMode()) source as
// the Auto-color menu accordions and the sidebar sub-tabs).
describe('261230-7c0 — the Color top-pane label follows the colour mode', () => {
  afterEach(() => {
    setAquarelleAutoColorEnabled(false);
    setAquarellePhotoRevealEnabled(false);
    setAquarellePhotoSprayEnabled(false);
    activeModule.value = 'watercolor';
  });

  it('reads Color by default and follows Auto color / Photo reveal / Photo spray', () => {
    activeModule.value = 'watercolor';
    setAquarelleAutoColorEnabled(false);
    setAquarellePhotoRevealEnabled(false);
    setAquarellePhotoSprayEnabled(false);

    let tree = renderPanel(baseProps());
    expect(topPaneTabLabels(tree)).toEqual(['Solid color', 'Brush', 'Paper', 'Render']);
    // 261230-7c0 UAT round 2: the Color tab leads with the active mode glyph —
    // the foreground dot for Solid color, else the tinted mode icon.
    let glyph = topColorTabGlyph(tree);
    expect(glyph.type).toBe('span');
    expect(glyph.props?.class).toBe('physics-paint-auto-color-color-dot');
    expect((glyph.props?.style as Record<string, string>)?.backgroundColor).toBe('#103c65');
    expect(glyph.props?.['aria-hidden']).toBe('true');

    setAquarelleAutoColorEnabled(true);
    tree = renderPanel(baseProps());
    expect(topPaneTabLabels(tree)).toEqual(['Auto color', 'Brush', 'Paper', 'Render']);
    glyph = topColorTabGlyph(tree);
    expect(glyph.props?.size).toBe(14);
    expect(glyph.props?.color).toBe('#f59e0b');
    expect(glyph.props?.['aria-hidden']).toBe('true');

    setAquarellePhotoRevealEnabled(true);
    tree = renderPanel(baseProps());
    expect(topPaneTabLabels(tree)).toEqual(['Photo reveal', 'Brush', 'Paper', 'Render']);
    glyph = topColorTabGlyph(tree);
    expect(glyph.props?.size).toBe(14);
    expect(glyph.props?.color).toBe('#38bdf8');
    expect(glyph.props?.['aria-hidden']).toBe('true');

    setAquarellePhotoSprayEnabled(true);
    tree = renderPanel(baseProps());
    expect(topPaneTabLabels(tree)).toEqual(['Photo spray', 'Brush', 'Paper', 'Render']);
    glyph = topColorTabGlyph(tree);
    expect(glyph.props?.size).toBe(14);
    expect(glyph.props?.color).toBe('#a78bfa');
    expect(glyph.props?.['aria-hidden']).toBe('true');
  });
});

// quick 261111-ucf — the Paint-tab size pair commits once at release while
// onChange keeps the shipped live handler. Id band 10711+.
describe('quick 261111-ucf Paint-tab size release commit', () => {
  afterEach(() => {
    setAquarelleSelectionEditPort(null);
    setAquarelleSelectMode(false);
    clearScriptStrokeSelection();
  });

  it('onCommit forwards one size patch and onChange still calls the live handler', () => {
    recordAquarelleStroke(10711, stroke10711([point10711(0.5, 0.5)]));
    const calls: Array<{ ids: readonly number[]; patch: ScriptStrokeAppearancePatch }> = [];
    const promise = Promise.resolve(true);
    setAquarelleSelectionEditPort({
      applyAppearance: (ids, patch) => {
        calls.push({ ids, patch });
        return promise;
      },
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10711]);

    const props = baseProps();
    const stepper = findStepper(renderPanel(props), 'paint-tab-brush-size');
    expect(typeof stepper.props.onCommit, 'the size stepper exposes onCommit').toBe('function');

    // quick 261116-inu / Task 8: the tab shows px and both paths convert
    // through the ONE mapping to the paint canonical.
    (stepper.props.onCommit as (value: number) => void)(44);
    expect(calls, 'one patch per release').toHaveLength(1);
    expect(calls[0]!.ids).toEqual([10711]);
    expect(calls[0]!.patch).toEqual({ params: { size: aquarellePaintCanonicalFromPx(44) } });

    // The continuous path still drives the Studio, in canonical units.
    (stepper.props.onChange as (value: number) => void)(50);
    expect(props.onBrushSizeChange, 'the live handler keeps onChange').toHaveBeenCalledWith(
      aquarellePaintCanonicalFromPx(50),
    );
  });
});

function point10711(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

// quick 261231-lng — the Paint tab's top rack (SPEC §5): the Max size
// descriptor joins Brush size as the second leading descriptor with the top
// bar's writers and the surfaceBrushContext gate (brush + a surface bristle
// response id), no second state.
describe('quick 261231-lng Paint-tab Max size descriptor', () => {
  function stepperIds(tree: AnyVNode): string[] {
    return childrenOf(tree)
      .filter((node) => (node as AnyVNode).type === SliderStepper)
      .map((node) => (node as AnyVNode).props?.id)
      .filter((id): id is string => typeof id === 'string');
  }

  it('renders paint-tab-brush-size then paint-tab-max-size with the top bar writers', () => {
    const prevTool = aquarelleActiveTool.value;
    const prevTip = aquarelleSelectedTipId.value;
    try {
      aquarelleActiveTool.value = 'brush';
      aquarelleSelectedTipId.value = 'bristle-round';
      const onSolidTuningChange = vi.fn();
      const onSolidTuningCommit = vi.fn();
      const props = baseProps({
        solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 77 },
        onSolidTuningChange,
        onSolidTuningCommit,
      });
      const tree = renderPanel(props);
      const ids = stepperIds(tree).filter((id) => id.startsWith('paint-tab-'));
      const sizeAt = ids.indexOf('paint-tab-brush-size');
      const maxAt = ids.indexOf('paint-tab-max-size');
      expect(sizeAt, 'paint-tab-brush-size renders').toBeGreaterThan(-1);
      expect(maxAt, 'paint-tab-max-size renders in the default surface context').toBeGreaterThan(-1);
      expect(sizeAt, 'Brush size leads the top rack').toBeLessThan(maxAt);

      const maxStepper = findStepper(tree, 'paint-tab-max-size');
      expect(maxStepper.props.label).toBe('Max size');
      expect(maxStepper.props.ariaLabel).toBe('Max size');
      expect(maxStepper.props.value, 'the value is solidTuning.pressureSize — no second state').toBe(77);
      expect(maxStepper.props.min).toBe(0);
      expect(maxStepper.props.max).toBe(500);
      expect(maxStepper.props.step).toBe(1);
      expect(maxStepper.props.theme, 'the top rack cells are rack knobs').toBe('rack-knob');
      (maxStepper.props.onChange as (value: number) => void)(140);
      expect(onSolidTuningChange).toHaveBeenCalledWith({ pressureSize: 140 });
      (maxStepper.props.onCommit as (value: number) => void)(160);
      expect(onSolidTuningCommit).toHaveBeenCalledWith({ pressureSize: 160 });

      const sizeStepper = findStepper(tree, 'paint-tab-brush-size');
      expect(sizeStepper.props.label).toBe('Brush size');
      expect(sizeStepper.props.theme).toBe('rack-knob');
      expect(sizeStepper.props.min).toBeGreaterThan(0);
      expect(typeof sizeStepper.props.onChange, 'the live handler stays wired').toBe('function');
      expect(typeof sizeStepper.props.onCommit, 'the release commit stays wired').toBe('function');

      // The gate: Pen 1B is not a surface bristle response.
      aquarelleSelectedTipId.value = 'pen';
      expect(
        stepperIds(renderPanel(props)).includes('paint-tab-max-size'),
        'Pen 1B never renders Max size',
      ).toBe(false);
      // The gate: the Watercolor tool is not the brush context.
      aquarelleSelectedTipId.value = 'bristle-round';
      aquarelleActiveTool.value = 'watercolor';
      expect(
        stepperIds(renderPanel(props)).includes('paint-tab-max-size'),
        'the Watercolor tool never renders Max size',
      ).toBe(false);
    } finally {
      aquarelleActiveTool.value = prevTool;
      aquarelleSelectedTipId.value = prevTip;
    }
  });
});

// quick 261213-tpo rev 5 — the Paint tab OPENS on the three-mode tip-spacing
// switch: Projection (0) | Brush (1, the stream Sampling works on, the
// default) | Spray (a pitch slider that starts at 1 and caps at the working
// canvas extent).
describe('quick 261213-tpo Paint-tab tip-spacing modes', () => {
  afterEach(() => {
    setAquarelleWorkingWidth(1920);
    setAquarelleWorkingHeight(1080);
    setAquarelleTipOffsetMode('brush');
    setAquarelleTipOffsetStep(1);
    setAquarelleTipOffset(1);
  });

  /** Absent-safe stepper lookup (the Spray-only slider). */
  function findStepperMaybe(tree: AnyVNode, id: string): AnyVNode | undefined {
    return childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return vnode.type === SliderStepper && vnode.props?.id === id;
    }) as AnyVNode | undefined;
  }

  function findByTestId(tree: AnyVNode, testId: string): AnyVNode {
    const match = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId;
    }) as AnyVNode | undefined;
    expect(match, `Missing element with data-testid ${testId}`).toBeDefined();
    return match!;
  }

  it('shows the three-mode switch first; Brush hides the pitch slider', () => {
    setAquarelleTipOffsetMode('brush');
    const host = renderPanel(baseProps());
    for (const id of ['projection', 'brush', 'spray']) {
      findByTestId(host, `tip-offset-mode-${id}`);
    }
    expect(findStepperMaybe(host, 'paint-tab-tip-offset')).toBeUndefined();
    expect(aquarelleTipOffset.value).toBe(1);
  });

  it('Projection writes 0, Brush writes 1, Spray reveals the slider from 1', () => {
    const props = baseProps();
    setAquarelleTipOffsetMode('brush');
    let host = renderPanel(props);
    (findByTestId(host, 'tip-offset-mode-projection').props.onClick as () => void)();
    expect(aquarelleTipOffset.value, 'projection mode').toBe(0);
    host = renderPanel(props);
    (findByTestId(host, 'tip-offset-mode-brush').props.onClick as () => void)();
    expect(aquarelleTipOffset.value, 'brush mode').toBe(1);

    host = renderPanel(props);
    (findByTestId(host, 'tip-offset-mode-spray').props.onClick as () => void)();
    host = renderPanel(props);
    const stepper = findStepper(host, 'paint-tab-tip-offset');
    expect(stepper.props.label).toBe('Offset');
    expect(stepper.props.ariaLabel).toBe('Offset');
    expect(stepper.props.min, 'the artist starts at the shipped look').toBe(1);
    expect(stepper.props.max, '1080p canvas → 1920 ceiling').toBe(1920);
    expect(stepper.props.step).toBe(1);
    expect(stepper.props.precision).toBe(0);
    expect(stepper.props.value).toBe(1);

    // Raising the slider writes the recorded pitch (document px).
    (stepper.props.onChange as (value: number) => void)(250);
    expect(aquarelleTipOffsetStep.value).toBe(250);
    expect(aquarelleTipOffset.value).toBe(250);
  });

  it('round-trips the step through Brush without losing it', () => {
    setAquarelleTipOffsetMode('spray');
    setAquarelleTipOffsetStep(300);
    expect(aquarelleTipOffset.value).toBe(300);
    setAquarelleTipOffsetMode('brush');
    expect(aquarelleTipOffset.value).toBe(1);
    setAquarelleTipOffsetMode('spray');
    expect(aquarelleTipOffset.value, 'the step is remembered').toBe(300);
  });

  it('the ceiling follows the canvas (larger dimension), live', () => {
    setAquarelleTipOffsetMode('spray');
    const props = baseProps();
    setAquarelleWorkingWidth(2560);
    setAquarelleWorkingHeight(1440);
    const stepper = findStepper(renderPanel(props), 'paint-tab-tip-offset');
    expect(stepper.props.max).toBe(2560);
  });
});

function stroke10711(points: readonly AquarellePoint[]): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: 12 },
    brushId: 'round',
    points,
    timestamp: 0,
    playFrame: 801,
  };
}
