import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { VNode } from 'preact';
import { Stamp } from 'lucide-preact';
import { SliderStepper } from '../../shared/SliderStepper';
import {
  PhysicsPaintPhotoReferenceDialog,
  type PhysicsPaintPhotoReferenceDialogProps,
} from './PhysicsPaintPhotoReferenceDialog';
import type { PhotoObjectRow } from './aquarellePhotoDesignation';
import {
  usePhysicsPaintPhotoReferenceController,
  PHOTO_REFERENCE_EMPTY_SOURCE,
  PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE,
  PHOTO_REFERENCE_UNLOCKED_TOOLTIP,
  type PhysicsPaintPhotoReferencePorts,
} from './physicsPaintPhotoReferenceController';
import type { EfxPaintDocument, PhotoReferenceTrack } from '../../../efx-paint/document/efxPaintDocument';
import type { PhotoReferenceDisplayResult, PhotoReferenceMutationResult } from '../../../stores/efxPaintStore';
import {
  HIDDEN_REASON,
  INTERPOLATED_CELL_REASON,
  KEY_IMAGE_UNAVAILABLE_REASON,
  MUTATION_PAINT_REASON,
  NO_KEY_REASON,
  NO_SOURCE_REASON,
  PLAYBACK_PAINT_REASON,
  READY_PAINT_REASON,
  SOURCE_MISSING_REASON,
  ZERO_OPACITY_REASON,
} from './referencePaintPresentation';

/**
 * 50-UAT (modal redesign) contract tests for the floating Photo Reference
 * dialog. The controller is signals-driven (useSignal only — the same harness
 * as the pre-redesign section tests), so the test mocks @preact/signals down to
 * the real signal core. The dialog itself uses refs/effect for drag/focus, so
 * preact/hooks is mocked with a cursor-based runtime (the
 * PhysicsPaintPlayScriptDialog.test.ts pattern) and the dialog is invoked as a
 * plain function and walked as a vnode tree.
 */

const hooks = vi.hoisted(() => ({
  refs: new Map<number, { current: unknown }>(),
  effects: [] as Array<{ deps: unknown[] | undefined; cleanup?: () => void }>,
  effectQueue: [] as Array<{ index: number; effect: () => void | (() => void); deps: unknown[] | undefined }>,
  cursor: 0,
  effectCursor: 0,
  reset() {
    this.refs = new Map();
    this.effects = [];
    this.effectQueue = [];
    this.cursor = 0;
    this.effectCursor = 0;
  },
  beginRender() {
    this.cursor = 0;
    this.effectCursor = 0;
    this.effectQueue = [];
  },
  /** Run the effects queued by the latest render, comparing deps like Preact. */
  flushEffects() {
    const areEqual = (left: unknown[] | undefined, right: unknown[] | undefined) => {
      if (left === undefined || right === undefined) return false;
      if (left.length !== right.length) return false;
      return left.every((value, index) => Object.is(value, right[index]));
    };
    const queue = this.effectQueue;
    this.effectQueue = [];
    for (const entry of queue) {
      const previous = this.effects[entry.index];
      if (previous && entry.deps !== undefined && areEqual(previous.deps, entry.deps)) continue;
      if (previous?.cleanup) previous.cleanup();
      const cleanup = entry.effect();
      this.effects[entry.index] = {
        deps: entry.deps,
        cleanup: typeof cleanup === 'function' ? cleanup : undefined,
      };
    }
  },
}));

vi.mock('preact/hooks', () => ({
  useRef: <Value>(initial: Value) => {
    const index = hooks.cursor++;
    if (!hooks.refs.has(index)) hooks.refs.set(index, { current: initial });
    return hooks.refs.get(index) as { current: Value };
  },
  useEffect: (effect: () => void | (() => void), deps?: unknown[]) => {
    const index = hooks.effectCursor++;
    hooks.effectQueue.push({ index, effect, deps });
  },
  useLayoutEffect: (effect: () => void | (() => void), deps?: unknown[]) => {
    const index = hooks.effectCursor++;
    hooks.effectQueue.push({ index, effect, deps });
  },
}));

vi.mock('@preact/signals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@preact/signals')>();
  return {
    ...actual,
    useSignal: <Value>(value: Value) => actual.signal(value),
  };
});

beforeEach(() => {
  hooks.reset();
});

type AnyVNode = VNode<Record<string, any>>;

const FILENAMES: Record<string, string> = {
  'ref-shot-1': 'shot_1.png',
  'ref-shot-2': 'shot_2.png',
  'ref-shot-10': 'shot_10.png',
};

function makeTrack(overrides: Partial<PhotoReferenceTrack> = {}): PhotoReferenceTrack {
  return {
    id: 'photo-ref-1',
    sourceFrameRefs: ['ref-shot-1', 'ref-shot-2', 'ref-shot-10'],
    revision: 0,
    visibleInStudio: true,
    opacity: 0.5,
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    transformLocked: true,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  };
}

function makeDocument(photoReference: PhotoReferenceTrack | null): EfxPaintDocument {
  return {
    version: 1,
    parentLayerId: 'layer-1',
    documentRevision: 1,
    activeTrackId: 'track-1',
    tracks: [],
    background: {
      id: 'bg-1',
      clips: [],
      fallback: { mode: 'transparent' },
      visible: true,
      revision: 1,
      transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
      transformLocked: true,
    },
    photoReference,
    audios: [],
    compositeRevision: 0,
  };
}

/** Store-simulating harness: the fake setters mutate a mutable track exactly
 *  like the 50-02 store ops (validation + commit), so the controller tests
 *  exercise the real commit flow without importing the store. */
function createHarness(initialTrack: PhotoReferenceTrack | null) {
  const state = { track: initialTrack };
  const setOpacity = vi.fn((_layerId: string, opacity: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, opacity };
    return { ok: true };
  });
  const setTransformLocked = vi.fn((_layerId: string, locked: boolean): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, transformLocked: locked };
    return { ok: true };
  });
  const setVisible = vi.fn((_layerId: string, visible: boolean): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, visibleInStudio: visible };
    return { ok: true };
  });
  const setTransform = vi.fn((_layerId: string, transform: PhotoReferenceTrack['transform']): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, transform };
    return { ok: true };
  });
  const setBlendMode = vi.fn((_layerId: string, blendMode: PhotoReferenceTrack['blendMode']): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, blendMode };
    return { ok: true };
  });
  const setReliefDepth = vi.fn((_layerId: string, reliefDepth: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, reliefDepth };
    return { ok: true };
  });
  // 67-UAT-2 colour grade ports — same display-preference shape.
  const setHue = vi.fn((_layerId: string, hue: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, hue };
    return { ok: true };
  });
  const setSaturation = vi.fn((_layerId: string, saturation: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, saturation };
    return { ok: true };
  });
  const setContrast = vi.fn((_layerId: string, contrast: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, contrast };
    return { ok: true };
  });
  const setExposure = vi.fn((_layerId: string, exposure: number): PhotoReferenceDisplayResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = { ...state.track, exposure };
    return { ok: true };
  });
  const clearReference = vi.fn((_layerId: string): PhotoReferenceMutationResult => {
    if (!state.track) return { ok: false, reason: 'no-photo-reference' };
    state.track = null;
    return { ok: true, descriptor: null };
  });
  const ports: PhysicsPaintPhotoReferencePorts = {
    getDocument: () => makeDocument(state.track),
    setOpacity,
    setTransformLocked,
    setVisible,
    setTransform,
    setBlendMode,
    setReliefDepth,
    setHue,
    setSaturation,
    setContrast,
    setExposure,
    clearReference,
    resolveFilename: (ref) => FILENAMES[ref],
  };
  const render = () => usePhysicsPaintPhotoReferenceController({
    layerId: 'layer-1',
    ports,
  });
  return { state, setOpacity, setTransformLocked, setVisible, setTransform, setBlendMode, setReliefDepth, setHue, setSaturation, setContrast, setExposure, clearReference, ports, render };
}

function childrenOf(node: unknown): unknown[] {
  if (Array.isArray(node)) return node.flatMap(childrenOf);
  if (!node || typeof node !== 'object') return [];
  const vnode = node as AnyVNode;
  if (typeof vnode.type === 'function') {
    // Preact 11 + lucide-preact 1.57: icon components call useContext and cannot
    // be invoked outside a hook dispatcher. Keep them as opaque leaves.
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

function textContent(node: unknown): string {
  const parts: string[] = [];
  const walk = (current: unknown) => {
    if (typeof current === 'string' || typeof current === 'number') { parts.push(String(current)); return; }
    if (!current || typeof current !== 'object') return;
    if (Array.isArray(current)) { for (const child of current) walk(child); return; }
    walk((current as AnyVNode).props?.children);
  };
  walk(node);
  return parts.join(' ');
}

function findByLabel(tree: AnyVNode, label: string): AnyVNode {
  const match = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && vnode.props?.['aria-label'] === label;
  }) as AnyVNode | undefined;
  expect(match, `Missing element with aria-label ${label}`).toBeDefined();
  return match!;
}

/** The SliderStepper FUNCTION vnode (childrenOf keeps it and invokes it) —
 *  its props carry the commit clamp and wiring the rendered input cannot show. */
function findSliderStepper(tree: unknown, ariaLabel: string): AnyVNode {
  const match = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return vnode.type === SliderStepper && vnode.props?.ariaLabel === ariaLabel;
  }) as AnyVNode | undefined;
  expect(match, `Missing SliderStepper with ariaLabel ${ariaLabel}`).toBeDefined();
  return match!;
}

function fireClick(node: AnyVNode): void {
  const onClick = (node.props as unknown as { onClick?: () => void }).onClick;
  expect(onClick, 'Missing onClick handler').toBeDefined();
  onClick?.();
}

function renderDialog(props: Partial<PhysicsPaintPhotoReferenceDialogProps> & { ports: PhysicsPaintPhotoReferencePorts }): AnyVNode {
  hooks.beginRender();
  return PhysicsPaintPhotoReferenceDialog({
    open: true,
    layerId: 'layer-1',
    onClose: () => {},
    onImportSource: () => {},
    ...props,
  }) as AnyVNode;
}

function findByClass(tree: unknown, className: string): AnyVNode | undefined {
  return childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function'
      && String(vnode.props?.class ?? '').split(/\s+/).includes(className);
  }) as AnyVNode | undefined;
}

function findPaintButton(tree: unknown): AnyVNode {
  const match = findByClass(tree, 'physics-paint-photo-reference-paint');
  expect(match, 'Missing Paint button').toBeDefined();
  return match!;
}

function findRootDialog(tree: AnyVNode): AnyVNode {
  const dialog = childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && vnode.props?.['role'] === 'dialog';
  }) as AnyVNode | undefined;
  expect(dialog, 'Missing role=dialog').toBeDefined();
  return dialog!;
}

function fireKeyDown(
  node: AnyVNode,
  init: { key: string; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean },
): { preventDefault: ReturnType<typeof vi.fn>; stopPropagation: ReturnType<typeof vi.fn> } {
  const onKeyDown = (node.props as unknown as { onKeyDown?: (event: unknown) => void }).onKeyDown;
  expect(onKeyDown, 'Missing onKeyDown handler').toBeDefined();
  const event = {
    key: init.key,
    metaKey: init.metaKey ?? false,
    ctrlKey: init.ctrlKey ?? false,
    shiftKey: init.shiftKey ?? false,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  };
  onKeyDown?.(event);
  return event;
}

describe('usePhysicsPaintPhotoReferenceController (50-UAT, dialog state machine)', () => {
  it('reports the defaults when no photo/reference track exists (empty-source state)', () => {
    const harness = createHarness(null);
    const controller = harness.render();
    expect(controller.opacityPercent).toBe(50);
    // 2026-12-19 artist ruling (Quixel/Megascan imports): relief depth 20%.
    expect(controller.reliefDepthPercent).toBe(20);
    expect(controller.transformLocked).toBe(true);
    expect(controller.sourceCount).toBe(0);
    expect(controller.filenames).toEqual([]);
    expect(controller.hasSource).toBe(false);
  });

  it('reads the accepted document state (opacity, lock, source facts)', () => {
    const harness = createHarness(makeTrack({ opacity: 0.75, transformLocked: false }));
    const controller = harness.render();
    expect(controller.opacityPercent).toBe(75);
    expect(controller.transformLocked).toBe(false);
    expect(controller.sourceCount).toBe(3);
    // Source cycle fact: original filenames in the track's stored order (D-02).
    expect(controller.filenames).toEqual(['shot_1.png', 'shot_2.png', 'shot_10.png']);
    expect(controller.hasSource).toBe(true);
  });

  it('commitOpacity routes the 0..1 store value through setOpacity (D-12)', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    controller.commitOpacity(75);
    expect(harness.setOpacity).toHaveBeenCalledTimes(1);
    expect(harness.setOpacity).toHaveBeenCalledWith('layer-1', 0.75);
  });

  it('reliefDepthPercent reads the track depth and commitReliefDepth routes percent / 100 through setReliefDepth (D-01, D-03)', () => {
    const harness = createHarness(makeTrack({ reliefDepth: 0.4 }));
    const controller = harness.render();
    expect(controller.reliefDepthPercent).toBe(40);
    controller.commitReliefDepth(50);
    expect(harness.setReliefDepth).toHaveBeenCalledTimes(1);
    expect(harness.setReliefDepth).toHaveBeenCalledWith('layer-1', 0.5);
    harness.setReliefDepth.mockClear();
    controller.commitReliefDepth(Number.NaN);
    expect(harness.setReliefDepth).not.toHaveBeenCalled();
  });

  it('hueDegrees / saturationPercent / contrastPercent / exposureEv read the track grade and the commits route through the ports (67-UAT-2)', () => {
    const harness = createHarness(makeTrack({ hue: -45, saturation: -0.3, contrast: 0.2, exposure: 0.5 }));
    const controller = harness.render();
    expect(controller.hueDegrees).toBe(-45);
    expect(controller.saturationPercent).toBe(-30);
    expect(controller.contrastPercent).toBe(20);
    expect(controller.exposureEv).toBe(0.5);
    controller.commitHue(30);
    expect(harness.setHue).toHaveBeenCalledWith('layer-1', 30);
    harness.setHue.mockClear();
    controller.commitHue(Number.NaN);
    expect(harness.setHue).not.toHaveBeenCalled();
    controller.commitSaturation(60);
    expect(harness.setSaturation).toHaveBeenCalledWith('layer-1', 0.6);
    harness.setSaturation.mockClear();
    controller.commitSaturation(Number.NaN);
    expect(harness.setSaturation).not.toHaveBeenCalled();
    controller.commitContrast(40);
    expect(harness.setContrast).toHaveBeenCalledWith('layer-1', 0.4);
    controller.commitExposure(0.3);
    expect(harness.setExposure).toHaveBeenCalledWith('layer-1', 0.3);
    harness.setExposure.mockClear();
    controller.commitExposure(0.30000000000000004);
    expect(harness.setExposure).toHaveBeenCalledWith('layer-1', 0.3);
  });

  it('defaults the colour grade to the 2026-12-19 import defaults when no track exists (saturation 10%, contrast 10%)', () => {
    const harness = createHarness(null);
    const controller = harness.render();
    expect(controller.hueDegrees).toBe(0);
    expect(controller.saturationPercent).toBe(10);
    expect(controller.contrastPercent).toBe(10);
    expect(controller.exposureEv).toBe(0);
  });

  it('toggleTransformLocked inverts the LIVE lock — the reverse click re-locks (50-UAT round 2)', () => {
    const harness = createHarness(makeTrack({ transformLocked: true }));
    const controller = harness.render();
    controller.toggleTransformLocked();
    expect(harness.setTransformLocked).toHaveBeenCalledTimes(1);
    expect(harness.setTransformLocked).toHaveBeenCalledWith('layer-1', false);
    // A second render with the now-unlocked track re-locks instead of repeating
    // the stale first value — the toggle is always reversible.
    harness.setTransformLocked.mockClear();
    harness.state.track = makeTrack({ transformLocked: false });
    const reRendered = harness.render();
    reRendered.toggleTransformLocked();
    expect(harness.setTransformLocked).toHaveBeenCalledWith('layer-1', true);
  });

  it('toggleVisible inverts the LIVE visibility — hidden can re-show (50-UAT round 2)', () => {
    const harness = createHarness(makeTrack({ visibleInStudio: true }));
    const controller = harness.render();
    controller.toggleVisible();
    expect(harness.setVisible).toHaveBeenCalledTimes(1);
    expect(harness.setVisible).toHaveBeenCalledWith('layer-1', false);
    harness.setVisible.mockClear();
    harness.state.track = makeTrack({ visibleInStudio: false });
    const reRendered = harness.render();
    reRendered.toggleVisible();
    expect(harness.setVisible).toHaveBeenCalledWith('layer-1', true);
  });

  it('removeReference routes through clearReference (D-03 remove)', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    controller.removeReference();
    expect(harness.clearReference).toHaveBeenCalledTimes(1);
    expect(harness.clearReference).toHaveBeenCalledWith('layer-1');
  });

  it('reports the default transform and blend mode when no track exists', () => {
    const harness = createHarness(null);
    const controller = harness.render();
    expect(controller.transform).toEqual({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    expect(controller.blendMode).toBe('normal');
  });

  it('commitGeometry width converts px to scale from the live transform and scales Height proportionally by default', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 5, y: 7, scaleX: 0.5, scaleY: 0.8, rotation: 30 },
    }));
    const controller = harness.render();
    controller.commitGeometry('width', '1000', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 5, y: 7, scaleX: 0.25, scaleY: 0.4, rotation: 30,
    });
  });

  it('commitGeometry height converts px to scale from the live transform and scales Width proportionally by default', () => {
    const harness = createHarness(makeTrack({
      transform: { x: -2, y: 3, scaleX: 0.4, scaleY: 1, rotation: -15 },
    }));
    const controller = harness.render();
    controller.commitGeometry('height', '750', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: -2, y: 3, scaleX: 0.1, scaleY: 0.25, rotation: -15,
    });
  });

  it('toggleScaleProportional turns proportional scaling off — each axis writes alone', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 5, y: 7, scaleX: 0.5, scaleY: 0.8, rotation: 30 },
    }));
    const controller = harness.render();
    expect(controller.scaleProportional).toBe(true);
    controller.toggleScaleProportional();
    controller.commitGeometry('width', '1000', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 5, y: 7, scaleX: 0.25, scaleY: 0.8, rotation: 30,
    });
    harness.state.track = makeTrack({
      transform: { x: 5, y: 7, scaleX: 0.25, scaleY: 0.8, rotation: 30 },
    });
    controller.commitGeometry('height', '1500', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenLastCalledWith('layer-1', {
      x: 5, y: 7, scaleX: 0.25, scaleY: 0.5, rotation: 30,
    });
  });

  it('commitGeometry preserves a negative scale sign on Width and Height', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 0, y: 0, scaleX: -1, scaleY: -0.5, rotation: 0 },
    }));
    const controller = harness.render();
    controller.commitGeometry('width', '1000', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenLastCalledWith('layer-1', {
      x: 0, y: 0, scaleX: -0.25, scaleY: -0.125, rotation: 0,
    });
    harness.state.track = makeTrack({
      transform: { x: 0, y: 0, scaleX: 1, scaleY: -0.5, rotation: 0 },
    });
    controller.commitGeometry('height', '750', { width: 4000, height: 3000 });
    expect(harness.setTransform).toHaveBeenLastCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 0.5, scaleY: -0.25, rotation: 0,
    });
  });

  it('resetGeometry writes the default identity transform', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 5, y: 7, scaleX: 0.5, scaleY: 0.8, rotation: 30 },
    }));
    const controller = harness.render();
    controller.resetGeometry();
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0,
    });
  });

  it('commitGeometry ignores empty, non-finite, non-positive and missing-size width/height input', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    controller.commitGeometry('width', '', { width: 4000, height: 3000 });
    controller.commitGeometry('width', '   ', { width: 4000, height: 3000 });
    controller.commitGeometry('width', 'abc', { width: 4000, height: 3000 });
    controller.commitGeometry('width', '0', { width: 4000, height: 3000 });
    controller.commitGeometry('width', '-10', { width: 4000, height: 3000 });
    controller.commitGeometry('width', '1000');
    controller.commitGeometry('width', '1000', null);
    controller.commitGeometry('width', '1000', { width: 0, height: 3000 });
    controller.commitGeometry('height', '750', { width: 4000, height: 0 });
    controller.commitGeometry('height', '-5', { width: 4000, height: 3000 });
    expect(harness.setTransform).not.toHaveBeenCalled();
  });

  it('commitGeometry rotation writes without an image size', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    controller.commitGeometry('rotation', '90');
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 90,
    });
  });

  it('commitGeometry skips a value equal to the live transform value', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 0, y: 0, scaleX: 0.25, scaleY: 1, rotation: 45 },
    }));
    const controller = harness.render();
    controller.commitGeometry('width', '1000', { width: 4000, height: 3000 });
    controller.commitGeometry('rotation', '45');
    expect(harness.setTransform).not.toHaveBeenCalled();
  });

  it('toggleAccordion starts collapsed and flips one panel without touching the others', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    expect(controller.openAccordion.value).toEqual({ colour: false, geometry: false, compositing: false });
    controller.toggleAccordion('geometry');
    expect(controller.openAccordion.value).toEqual({ colour: false, geometry: true, compositing: false });
    controller.toggleAccordion('colour');
    expect(controller.openAccordion.value).toEqual({ colour: true, geometry: true, compositing: false });
    controller.toggleAccordion('geometry');
    expect(controller.openAccordion.value).toEqual({ colour: true, geometry: false, compositing: false });
  });

  it('commitBlendMode writes a different valid mode through setBlendMode and ignores same or unknown values', () => {
    const harness = createHarness(makeTrack({ blendMode: 'normal' }));
    const controller = harness.render();
    controller.commitBlendMode('multiply');
    expect(harness.setBlendMode).toHaveBeenCalledTimes(1);
    expect(harness.setBlendMode).toHaveBeenCalledWith('layer-1', 'multiply');
    harness.setBlendMode.mockClear();
    controller.commitBlendMode('multiply');
    expect(harness.setBlendMode).not.toHaveBeenCalled();
    controller.commitBlendMode('bogus' as never);
    expect(harness.setBlendMode).not.toHaveBeenCalled();
  });
});

describe('PhysicsPaintPhotoReferenceDialog view (50-UAT, render + accessibility)', () => {
  it('renders nothing when closed', () => {
    const harness = createHarness(makeTrack());
    const tree = PhysicsPaintPhotoReferenceDialog({
      open: false,
      layerId: 'layer-1',
      ports: harness.ports,
      onClose: () => {},
      onImportSource: () => {},
    }) as unknown;
    expect(tree).toBeNull();
  });

  it('renders the dialog shell with title and close button when open', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const dialog = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.props?.['role'] === 'dialog';
    }) as AnyVNode | undefined;
    expect(dialog, 'Missing role=dialog').toBeDefined();
    expect(textContent(dialog)).toContain('Photo Reference');
    expect(findByLabel(tree, 'Close photo reference')).toBeDefined();
  });

  it('renders the Opacity row through the shared Studio SliderStepper (D-12)', () => {
    const harness = createHarness(makeTrack({ opacity: 0.5 }));
    const tree = renderDialog({ ports: harness.ports });
    expect(findByClass(tree, 'physics-paint-photo-reference-slider-field')).toBeDefined();
    const stepper = findSliderStepper(tree, 'Opacity');
    expect(stepper.props.value).toBe(50);
    expect(stepper.props.min).toBe(0);
    expect(stepper.props.max).toBe(100);
    expect(stepper.props.step).toBe(1);
    expect(stepper.props.precision).toBe(0);
    expect(stepper.props.disabled).toBe(false);
    expect(stepper.props.theme).toBe('rack-knob');
    expect(stepper.props.studioBar).toBeUndefined();
    expect(stepper.props.class).toBe('physics-paint-photo-reference-opacity');
    expect(stepper.props.sliderMin).toBeUndefined();
    expect(stepper.props.sliderMax).toBeUndefined();
    expect(stepper.props.onCommit).toBeUndefined();
    const input = findByLabel(tree, 'Opacity');
    expect(input.props.value).toBe('50');
    expect(input.props.disabled).toBe(false);
  });

  it('renders the Relief depth row through the shared Studio SliderStepper inside the titled wrapper (D-02, D-03)', () => {
    const harness = createHarness(makeTrack({ reliefDepth: 0.4 }));
    const tree = renderDialog({ ports: harness.ports });
    const stepper = findSliderStepper(tree, 'Relief depth');
    expect(stepper.props.value).toBe(40);
    expect(stepper.props.min).toBe(0);
    expect(stepper.props.max).toBe(100);
    expect(stepper.props.step).toBe(1);
    expect(stepper.props.precision).toBe(0);
    expect(stepper.props.disabled).toBe(false);
    expect(stepper.props.theme).toBe('rack-knob');
    expect(stepper.props.studioBar).toBeUndefined();
    expect(findByClass(tree, 'physics-paint-photo-reference-relief')).toBeDefined();
    const input = findByLabel(tree, 'Relief depth');
    expect(input.props.value).toBe('40');
    expect(input.props.disabled).toBe(false);
  });

  it('renders the Hue / Saturation / Contrast / Exposure rows through the shared Studio SliderStepper with bipolar clamps (67-UAT-2)', () => {
    const harness = createHarness(makeTrack({ hue: -45, saturation: -0.3, contrast: 0.2, exposure: 0.5 }));
    const tree = renderDialog({ ports: harness.ports });
    const hue = findSliderStepper(tree, 'Hue');
    expect(hue.props.value).toBe(-45);
    expect(hue.props.min).toBe(-180);
    expect(hue.props.max).toBe(180);
    expect(hue.props.step).toBe(1);
    expect(hue.props.precision).toBe(0);
    expect(hue.props.disabled).toBe(false);
    expect(hue.props.theme).toBe('rack-knob');
    expect(hue.props.studioBar).toBeUndefined();
    expect(hue.props.class).toBe('physics-paint-photo-reference-hue');
    expect(findByLabel(tree, 'Hue').props.value).toBe('-45');
    const saturation = findSliderStepper(tree, 'Saturation');
    expect(saturation.props.value).toBe(-30);
    expect(saturation.props.min).toBe(-100);
    expect(saturation.props.max).toBe(100);
    expect(saturation.props.step).toBe(1);
    expect(saturation.props.class).toBe('physics-paint-photo-reference-saturation');
    expect(findByLabel(tree, 'Saturation').props.value).toBe('-30');
    const contrast = findSliderStepper(tree, 'Contrast');
    expect(contrast.props.value).toBe(20);
    expect(contrast.props.min).toBe(-100);
    expect(contrast.props.max).toBe(100);
    expect(contrast.props.class).toBe('physics-paint-photo-reference-contrast');
    expect(findByLabel(tree, 'Contrast').props.value).toBe('20');
    const exposure = findSliderStepper(tree, 'Exposure');
    expect(exposure.props.value).toBe(0.5);
    expect(exposure.props.min).toBe(-2);
    expect(exposure.props.max).toBe(2);
    expect(exposure.props.step).toBe(0.1);
    expect(exposure.props.precision).toBe(1);
    expect(exposure.props.class).toBe('physics-paint-photo-reference-exposure');
    expect(findByLabel(tree, 'Exposure').props.value).toBe('0.5');
  });

  it('disables the Relief depth stepper without a source or for a non-decal source and titles the gate (D-02)', () => {
    const noSource = createHarness(null);
    const noSourceTree = renderDialog({ ports: noSource.ports });
    expect(findByLabel(noSourceTree, 'Relief depth').props.disabled).toBe(true);
    expect(findByClass(noSourceTree, 'physics-paint-photo-reference-relief')!.props.title).toBe(PHOTO_REFERENCE_EMPTY_SOURCE);

    const imageSource = createHarness(makeTrack());
    const imageSourceTree = renderDialog({ ports: imageSource.ports, reliefDepthAvailable: false });
    expect(findByLabel(imageSourceTree, 'Relief depth').props.disabled).toBe(true);
    expect(findByClass(imageSourceTree, 'physics-paint-photo-reference-relief')!.props.title).toBe(PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE);

    const decalSource = createHarness(makeTrack());
    const decalSourceTree = renderDialog({ ports: decalSource.ports, reliefDepthAvailable: true });
    expect(findByLabel(decalSourceTree, 'Relief depth').props.disabled).toBe(false);

    const defaultAvailable = createHarness(makeTrack());
    const defaultAvailableTree = renderDialog({ ports: defaultAvailable.ports });
    expect(findByLabel(defaultAvailableTree, 'Relief depth').props.disabled).toBe(false);
  });

  it('commits the Relief depth stepper percent through setReliefDepth (D-03)', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const input = findByLabel(tree, 'Relief depth');
    const onBlur = (input.props as unknown as { onBlur: (event: unknown) => void }).onBlur;
    expect(onBlur).toBeDefined();
    onBlur({ currentTarget: { value: '25' } });
    expect(harness.setReliefDepth).toHaveBeenCalledTimes(1);
    expect(harness.setReliefDepth).toHaveBeenCalledWith('layer-1', 0.25);
  });

  it('renders the mode switch as a switch: Paint mode on, Geometry mode off (D-13)', () => {
    const locked = createHarness(makeTrack({ transformLocked: true }));
    const lockedTree = renderDialog({ ports: locked.ports });
    const lockedSwitch = findByClass(lockedTree, 'physics-paint-photo-reference-mode-switch');
    expect(lockedSwitch, 'Missing mode switch').toBeDefined();
    expect(lockedSwitch!.props.role).toBe('switch');
    expect(lockedSwitch!.props['aria-checked']).toBe('true');
    expect(lockedSwitch!.props.title).toBeUndefined();
    expect(String(lockedSwitch!.props.class)).toContain('is-on');
    expect(textContent(lockedSwitch)).toContain('Paint mode');

    const unlocked = createHarness(makeTrack({ transformLocked: false }));
    const unlockedTree = renderDialog({ ports: unlocked.ports });
    const unlockedSwitch = findByClass(unlockedTree, 'physics-paint-photo-reference-mode-switch');
    expect(unlockedSwitch!.props.role).toBe('switch');
    expect(unlockedSwitch!.props['aria-checked']).toBe('false');
    expect(unlockedSwitch!.props.title).toBe(PHOTO_REFERENCE_UNLOCKED_TOOLTIP);
    expect(String(unlockedSwitch!.props.class)).not.toContain('is-on');
    expect(textContent(unlockedSwitch)).toContain('Geometry mode');
  });

  it('lists the original filenames in the track stored order in the source tooltip (D-02)', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const sourceValue = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-chip')
        && typeof vnode.props?.title === 'string';
    }) as AnyVNode | undefined;
    expect(sourceValue, 'Missing source value with filename tooltip').toBeDefined();
    expect(String(sourceValue!.props.title)).toBe('shot_1.png\nshot_2.png\nshot_10.png');
    expect(textContent(sourceValue)).toContain('3');
    expect(textContent(sourceValue)).toContain('image(s)');
  });

  it('renders the Visibility switch with aria-checked reflecting visibility (D-11)', () => {
    const harness = createHarness(makeTrack({ visibleInStudio: true }));
    const tree = renderDialog({ ports: harness.ports });
    const toggle = findByClass(tree, 'physics-paint-photo-reference-visible-switch');
    expect(toggle, 'Missing visible switch').toBeDefined();
    expect(toggle!.props.role).toBe('switch');
    expect(toggle!.props['aria-checked']).toBe('true');
    expect(toggle!.props.title).toBe('Hide reference');
    expect(String(toggle!.props.class)).toContain('is-on');
    expect(textContent(toggle)).toContain('Visibility');
  });

  it('shows aria-checked=false and the Show reference title when the reference is hidden', () => {
    const harness = createHarness(makeTrack({ visibleInStudio: false }));
    const tree = renderDialog({ ports: harness.ports });
    const toggle = findByClass(tree, 'physics-paint-photo-reference-visible-switch');
    expect(toggle!.props['aria-checked']).toBe('false');
    expect(toggle!.props.title).toBe('Show reference');
    expect(String(toggle!.props.class)).not.toContain('is-on');
  });

  it('routes the empty-state Import button to onImportSource', () => {
    const harness = createHarness(null);
    const onImportSource = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onImportSource });
    expect(textContent(tree)).toContain(PHOTO_REFERENCE_EMPTY_SOURCE);
    const importButton = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-import');
    }) as AnyVNode | undefined;
    expect(importButton, 'Missing Import button').toBeDefined();
    expect(textContent(importButton)).toContain('Import');
    fireClick(importButton!);
    expect(onImportSource).toHaveBeenCalledTimes(1);
  });

  it('routes the Replace source button to onImportSource when a source exists (D-03)', () => {
    const harness = createHarness(makeTrack());
    const onImportSource = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onImportSource });
    const importButton = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-import');
    }) as AnyVNode | undefined;
    expect(importButton, 'Missing Replace source button').toBeDefined();
    expect(textContent(importButton)).toContain('Replace source');
    fireClick(importButton!);
    expect(onImportSource).toHaveBeenCalledTimes(1);
  });

  it('renders the Remove button only when a source exists (D-03 remove)', () => {
    const withSource = createHarness(makeTrack());
    const withSourceTree = renderDialog({ ports: withSource.ports });
    const removeWith = childrenOf(withSourceTree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-remove');
    }) as AnyVNode | undefined;
    expect(removeWith, 'Missing Remove button with source').toBeDefined();
    fireClick(removeWith!);
    expect(withSource.clearReference).toHaveBeenCalledTimes(1);

    const withoutSource = createHarness(null);
    const withoutTree = renderDialog({ ports: withoutSource.ports });
    const removeWithout = childrenOf(withoutTree).filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-remove');
    });
    expect(removeWithout).toHaveLength(0);
  });

  it('routes the header close X to onClose', () => {
    const harness = createHarness(makeTrack());
    const onClose = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onClose });
    const close = findByLabel(tree, 'Close photo reference');
    fireClick(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stops the drag-handle press on the close X so its click is not suppressed', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const close = findByLabel(tree, 'Close photo reference');
    const onPointerDown = (close.props as unknown as { onPointerDown?: (event: { stopPropagation: () => void }) => void }).onPointerDown;
    expect(onPointerDown, 'Missing onPointerDown guard').toBeDefined();
    const stopPropagation = vi.fn();
    onPointerDown?.({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
  });

  it('does not render dialog content when the layer id is missing', () => {
    const harness = createHarness(makeTrack());
    const tree = PhysicsPaintPhotoReferenceDialog({
      open: true,
      layerId: null,
      ports: harness.ports,
      onClose: () => {},
      onImportSource: () => {},
    }) as unknown;
    expect(tree).toBeNull();
  });
});

describe('PhysicsPaintPhotoReferenceDialog Paint footer button + shortcut (66-01 D-01, D-02, D-04)', () => {
  it('renders Paint on the actions row between Import/Replace source and Remove with the Stamp icon and label Paint (D-01)', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    const nodes = childrenOf(tree);
    const indexOfClass = (className: string) => nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes(className);
    });
    const importIndex = indexOfClass('physics-paint-photo-reference-import');
    const paintButton = findPaintButton(tree);
    const paintIndex = nodes.findIndex((node) => node === paintButton);
    const removeIndex = indexOfClass('physics-paint-photo-reference-remove');
    expect(importIndex).toBeGreaterThan(-1);
    expect(paintIndex).toBeGreaterThan(importIndex);
    expect(removeIndex).toBeGreaterThan(paintIndex);
    // One Paint button only — the footer copy is gone.
    expect(nodes.filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-paint');
    })).toHaveLength(1);
    expect(textContent(paintButton)).toContain('Paint');
    const icon = childrenOf(paintButton).find((node) => {
      const vnode = node as AnyVNode;
      return vnode.type === Stamp;
    }) as AnyVNode | undefined;
    expect(icon, 'Missing Stamp icon on the Paint button').toBeDefined();
    expect(icon!.props['aria-hidden']).toBe('true');
  });

  it('uses the native disabled attribute with the empty-source title when there is no source or no onPaint', () => {
    const noSource = createHarness(null);
    const noSourceTree = renderDialog({ ports: noSource.ports, onPaint: vi.fn() });
    const noSourceButton = findPaintButton(noSourceTree);
    expect(noSourceButton.props.disabled).toBe(true);
    expect(noSourceButton.props.title).toBe(PHOTO_REFERENCE_EMPTY_SOURCE);
    expect(noSourceButton.props['aria-disabled']).toBeUndefined();
    expect(noSourceButton.props['aria-pressed']).toBeUndefined();

    const noCallback = createHarness(makeTrack());
    const noCallbackTree = renderDialog({ ports: noCallback.ports });
    const noCallbackButton = findPaintButton(noCallbackTree);
    expect(noCallbackButton.props.disabled).toBe(true);
    expect(noCallbackButton.props.title).toBe(PHOTO_REFERENCE_EMPTY_SOURCE);
    expect(noCallbackButton.props['aria-disabled']).toBeUndefined();
  });

  it('enables the Paint button natively when a source exists and onPaint is provided', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    const paintButton = findPaintButton(tree);
    expect(Boolean(paintButton.props.disabled)).toBe(false);
    expect(paintButton.props.title).toBeUndefined();
    expect(paintButton.props['aria-disabled']).toBeUndefined();
    expect(paintButton.props['aria-pressed']).toBeUndefined();
  });

  it('routes the Paint button click to onPaint when enabled and never when disabled', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    fireClick(findPaintButton(tree));
    expect(onPaint).toHaveBeenCalledTimes(1);

    const noSource = createHarness(null);
    const disabledOnPaint = vi.fn();
    const disabledTree = renderDialog({ ports: noSource.ports, onPaint: disabledOnPaint });
    fireClick(findPaintButton(disabledTree));
    expect(disabledOnPaint).not.toHaveBeenCalled();
  });

  it('fires onPaint on Cmd/Ctrl+Enter only when Paint is enabled (D-02)', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    const dialog = findRootDialog(tree);

    const meta = fireKeyDown(dialog, { key: 'Enter', metaKey: true });
    expect(onPaint).toHaveBeenCalledTimes(1);
    expect(meta.preventDefault).toHaveBeenCalledTimes(1);
    expect(meta.stopPropagation).toHaveBeenCalled();

    const ctrl = fireKeyDown(dialog, { key: 'Enter', ctrlKey: true });
    expect(onPaint).toHaveBeenCalledTimes(2);
    expect(ctrl.preventDefault).toHaveBeenCalledTimes(1);

    // Plain Enter never paints.
    fireKeyDown(dialog, { key: 'Enter' });
    expect(onPaint).toHaveBeenCalledTimes(2);
  });

  it('ignores Cmd/Ctrl+Enter while Paint is disabled', () => {
    const noSource = createHarness(null);
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: noSource.ports, onPaint });
    const dialog = findRootDialog(tree);
    fireKeyDown(dialog, { key: 'Enter', metaKey: true });
    fireKeyDown(dialog, { key: 'Enter', ctrlKey: true });
    expect(onPaint).not.toHaveBeenCalled();
  });

  it('keeps Escape handling unchanged', () => {
    const harness = createHarness(makeTrack());
    const onClose = vi.fn();
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onClose, onPaint });
    const event = fireKeyDown(findRootDialog(tree), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPaint).not.toHaveBeenCalled();
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.stopPropagation).toHaveBeenCalled();
  });
});

describe('PhysicsPaintPhotoReferenceDialog Paint availability matrix (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06)', () => {
  const LOCKED_REASONS = [
    NO_SOURCE_REASON,
    SOURCE_MISSING_REASON,
    NO_KEY_REASON,
    INTERPOLATED_CELL_REASON,
    KEY_IMAGE_UNAVAILABLE_REASON,
    HIDDEN_REASON,
    ZERO_OPACITY_REASON,
    PLAYBACK_PAINT_REASON,
    READY_PAINT_REASON,
    MUTATION_PAINT_REASON,
  ] as const;

  it('pins the ten locked reason strings in resolver order', () => {
    expect([...LOCKED_REASONS]).toEqual([
      'No source imported',
      'Source missing',
      'No key at this frame',
      'Interpolated cell — select a real key',
      'Key image not loaded',
      'Reference hidden in studio',
      'Overlay opacity is 0%',
      'Stop playback before painting a key.',
      'The engine is not ready yet.',
      'A timeline edit is in progress.',
    ]);
  });

  it.each([...LOCKED_REASONS])(
    'disables natively with the exact title %s and ignores click + Cmd/Ctrl+Enter',
    (reason) => {
      const harness = createHarness(makeTrack());
      const onPaint = vi.fn();
      const tree = renderDialog({
        ports: harness.ports,
        onPaint,
        paintAvailability: { disabled: true, reason },
      });
      const button = findPaintButton(tree);
      expect(button.props.disabled).toBe(true);
      expect(button.props.title).toBe(reason);
      expect(button.props['aria-disabled']).toBeUndefined();
      expect(button.props['aria-pressed']).toBeUndefined();
      fireClick(button);
      fireKeyDown(findRootDialog(tree), { key: 'Enter', metaKey: true });
      fireKeyDown(findRootDialog(tree), { key: 'Enter', ctrlKey: true });
      expect(onPaint).not.toHaveBeenCalled();
    },
  );

  it('enables natively with no title when availability is enabled and routes click + Cmd/Ctrl+Enter to onPaint', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({
      ports: harness.ports,
      onPaint,
      paintAvailability: { disabled: false, reason: null },
    });
    const button = findPaintButton(tree);
    expect(Boolean(button.props.disabled)).toBe(false);
    expect(button.props.title).toBeUndefined();
    expect(button.props['aria-disabled']).toBeUndefined();
    fireClick(button);
    expect(onPaint).toHaveBeenCalledTimes(1);
    const event = fireKeyDown(findRootDialog(tree), { key: 'Enter', metaKey: true });
    expect(onPaint).toHaveBeenCalledTimes(2);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('uses the provided availability over the 66-01 source fallback', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({
      ports: harness.ports,
      onPaint,
      paintAvailability: { disabled: true, reason: HIDDEN_REASON },
    });
    const button = findPaintButton(tree);
    expect(button.props.disabled).toBe(true);
    expect(button.props.title).toBe(HIDDEN_REASON);
    fireClick(button);
    fireKeyDown(findRootDialog(tree), { key: 'Enter', metaKey: true });
    expect(onPaint).not.toHaveBeenCalled();
  });

  it('keeps the 66-01 empty-source fallback when paintAvailability is omitted', () => {
    const noSource = createHarness(null);
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: noSource.ports, onPaint });
    const button = findPaintButton(tree);
    expect(button.props.disabled).toBe(true);
    expect(button.props.title).toBe(PHOTO_REFERENCE_EMPTY_SOURCE);
    fireClick(button);
    expect(onPaint).not.toHaveBeenCalled();
  });
});

describe('PhysicsPaintPhotoReferenceDialog direct Paint — no scripted-key confirmation modal (D-09 superseded)', () => {
  it('paints immediately on click with no confirmation dialog and no extra render', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    fireClick(findPaintButton(tree));
    expect(onPaint).toHaveBeenCalledTimes(1);
    // No modal confirmation surface renders for the click.
    const modal = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.props?.['aria-modal'] === 'true';
    });
    expect(modal).toBeUndefined();
  });

  it('paints immediately on Cmd/Ctrl+Enter with no confirmation dialog', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    const dialog = findRootDialog(tree);
    const meta = fireKeyDown(dialog, { key: 'Enter', metaKey: true });
    expect(onPaint).toHaveBeenCalledTimes(1);
    expect(meta.preventDefault).toHaveBeenCalledTimes(1);
    fireKeyDown(dialog, { key: 'Enter', ctrlKey: true });
    expect(onPaint).toHaveBeenCalledTimes(2);
  });

  it('keeps the dialog source free of the retired confirmation surface (efx-preact-reactivity)', () => {
    const dialogSource = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintPhotoReferenceDialog.tsx', import.meta.url)),
      'utf8',
    );
    expect(dialogSource).not.toContain('useState(');
    expect(dialogSource).not.toContain('Paint over script?');
    expect(dialogSource).not.toContain('paintScripted');
    expect(dialogSource).not.toContain('paintTargetKeyId');
    expect(dialogSource).not.toContain('confirmationOpen');
    expect(dialogSource).not.toContain('@preact/signals');
    expect(dialogSource).not.toContain('physics-paint-memory-confirm');
    expect(dialogSource.split('physics-paint-photo-reference-paint').length - 1).toBe(1);
    expect(dialogSource).toContain(`const requestPaint = () => {
    if (paintDisabled) return;
    onPaint?.();
  };`);
  });
});

// ============================================================
//  quick 261217-s2u — the collapsible "Colour reference" list.
//
//  A native <details> element inside the dialog content, after the
//  source row and before the actions row: one row per photo object
//  (select designates, trash deletes) plus the "Document photo
//  (default)" row. With the new props absent the dialog renders
//  today's tree.
// ============================================================

const PHOTO_ROWS: readonly PhotoObjectRow[] = [
  { photoId: 1, label: 'Photo 1', designated: false, opacityPercent: 80 },
  { photoId: 2, label: 'Photo 2', designated: true, opacityPercent: 40 },
];

function findHostByTestId(tree: unknown, testId: string): AnyVNode | undefined {
  return childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId;
  }) as AnyVNode | undefined;
}

describe('quick 261217-s2u — PhysicsPaintPhotoReferenceDialog Colour reference list', () => {
  it('renders the Colour reference accordion inside the accordion card before the source row', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: 2,
    });
    const panel = findByClass(tree, 'physics-paint-photo-reference-refs');
    expect(panel, 'Missing Colour reference accordion').toBeDefined();
    expect(panel!.type).toBe('div');
    expect(String(panel!.props.class).split(/\s+/)).toContain('physics-paint-photo-reference-accordion');
    expect(panel!.props['data-open']).toBe('false');
    const summary = findByClass(panel!, 'physics-paint-photo-reference-accordion-summary');
    expect(summary, 'Missing accordion summary button').toBeDefined();
    expect(summary!.type).toBe('button');
    expect(summary!.props['aria-expanded']).toBe(false);
    const label = findByClass(summary!, 'physics-paint-photo-reference-accordion-label');
    expect(label, 'Missing accordion summary label').toBeDefined();
    expect(textContent(label)).toBe('Colour reference');
    const chevron = childrenOf(summary!).find((node) => {
      const vnode = node as AnyVNode;
      return String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-accordion-chevron');
    });
    expect(chevron, 'Missing accordion summary chevron').toBeDefined();
    // Position: inside the accordion card, before the source row, before actions.
    const nodes = childrenOf(tree);
    const card = findByClass(tree, 'physics-paint-photo-reference-accordions');
    expect(card, 'Missing accordion card').toBeDefined();
    const cardAt = nodes.findIndex((node) => node === card);
    const panelAt = nodes.findIndex((node) => node === panel);
    const sourceAt = nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-source');
    });
    const actionsAt = nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-actions');
    });
    expect(cardAt).toBeGreaterThan(-1);
    expect(panelAt).toBeGreaterThan(cardAt);
    expect(sourceAt).toBeGreaterThan(panelAt);
    expect(actionsAt).toBeGreaterThan(sourceAt);
  });

  it('marks the designated row and the default row via aria-pressed', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: 2,
    });
    expect(findHostByTestId(tree, 'photo-reference-ref-1')!.props['aria-pressed']).toBe(false);
    expect(findHostByTestId(tree, 'photo-reference-ref-2')!.props['aria-pressed']).toBe(true);
    expect(findHostByTestId(tree, 'photo-reference-ref-default')!.props['aria-pressed']).toBe(false);

    const defaultTree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: null,
    });
    expect(findHostByTestId(defaultTree, 'photo-reference-ref-default')!.props['aria-pressed']).toBe(true);
    expect(findHostByTestId(defaultTree, 'photo-reference-ref-1')!.props['aria-pressed']).toBe(false);
  });

  it('row selects call onDesignatePhotoObject(photoId) and the default row calls with null', () => {
    const harness = createHarness(makeTrack());
    const onDesignatePhotoObject = vi.fn();
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: 2,
      onDesignatePhotoObject,
    });
    fireClick(findHostByTestId(tree, 'photo-reference-ref-1')!);
    expect(onDesignatePhotoObject).toHaveBeenLastCalledWith(1);
    fireClick(findHostByTestId(tree, 'photo-reference-ref-2')!);
    expect(onDesignatePhotoObject).toHaveBeenLastCalledWith(2);
    fireClick(findHostByTestId(tree, 'photo-reference-ref-default')!);
    expect(onDesignatePhotoObject).toHaveBeenLastCalledWith(null);
    expect(onDesignatePhotoObject).toHaveBeenCalledTimes(3);
    // The rows display their labels.
    expect(textContent(findHostByTestId(tree, 'photo-reference-ref-1'))).toContain('Photo 1');
    expect(textContent(findHostByTestId(tree, 'photo-reference-ref-default'))).toContain('Document photo');
  });

  it('the trash button deletes the row and is natively disabled when onDeletePhotoObject is absent', () => {
    const harness = createHarness(makeTrack());
    const onDeletePhotoObject = vi.fn();
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: null,
      onDeletePhotoObject,
    });
    const trash = findHostByTestId(tree, 'photo-reference-ref-delete-1')!;
    expect(trash.props['aria-label']).toBe('Delete photo placement');
    expect(trash.props.disabled).toBe(false);
    fireClick(trash);
    expect(onDeletePhotoObject).toHaveBeenCalledWith(1);

    const noCallbackTree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: null,
    });
    const disabledTrash = findHostByTestId(noCallbackTree, 'photo-reference-ref-delete-1')!;
    expect(disabledTrash.props.disabled).toBe(true);
    expect(disabledTrash.props['aria-disabled']).toBeUndefined();
  });

  it('renders no list when the new props are absent, the frame is not a number, or the rows are empty', () => {
    const harness = createHarness(makeTrack());
    const bare = renderDialog({ ports: harness.ports });
    expect(findByClass(bare, 'physics-paint-photo-reference-refs')).toBeUndefined();
    expect(childrenOf(bare).some((node) => String((node as AnyVNode).props?.['data-testid'] ?? '').startsWith('photo-reference-ref-'))).toBe(false);

    const rowsWithoutFrame = renderDialog({
      ports: harness.ports,
      photoObjectRows: PHOTO_ROWS,
      photoObjectFrame: null,
    });
    expect(findByClass(rowsWithoutFrame, 'physics-paint-photo-reference-refs')).toBeUndefined();

    const frameWithoutRows = renderDialog({ ports: harness.ports, photoObjectFrame: 1 });
    expect(findByClass(frameWithoutRows, 'physics-paint-photo-reference-refs')).toBeUndefined();

    const emptyRows = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: [],
    });
    expect(findByClass(emptyRows, 'physics-paint-photo-reference-refs')).toBeUndefined();
  });

  it('keeps the dialog source free of state hooks and renders the accordions as summary buttons', () => {
    const dialogSource = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintPhotoReferenceDialog.tsx', import.meta.url)),
      'utf8',
    );
    expect(dialogSource).not.toContain('useState(');
    expect(dialogSource).not.toContain('physics-paint-photo-reference-refs" role');
    expect(dialogSource).toContain('class="physics-paint-photo-reference-accordion physics-paint-photo-reference-refs"');
    expect(dialogSource).toContain('class="physics-paint-photo-reference-accordion-summary"');
    expect(dialogSource).toContain('aria-expanded={openAccordion.value.colour}');
    expect(dialogSource).toContain('<span class="physics-paint-photo-reference-accordion-label">Colour reference</span>');
    expect(dialogSource).toContain('class="physics-paint-photo-reference-accordion-chevron"');
    expect(dialogSource).toContain('data-testid="photo-reference-ref-default"');
    expect(dialogSource).toContain('<span>Document photo</span>');
    expect(dialogSource).toContain('aria-label="Delete photo placement"');
    expect(dialogSource).toContain('disabled={onDeletePhotoObject === undefined}');
  });
});

// ============================================================
//  quick 261218-vgz — accordion card, Geometry, Compositing,
//  Toggle Lock/Toggle Visible labels and the actions row.
// ============================================================

describe('quick 261218-vgz — PhysicsPaintPhotoReferenceDialog accordions, geometry and compositing', () => {
  it('renders all three accordions collapsed with their summary labels when photo rows exist', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: 2,
    });
    const card = findByClass(tree, 'physics-paint-photo-reference-accordions');
    expect(card, 'Missing accordion card').toBeDefined();
    const panels = childrenOf(card).filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-accordion');
    }) as AnyVNode[];
    expect(panels).toHaveLength(3);
    for (const panel of panels) {
      expect(panel.type).toBe('div');
      expect(panel.props['data-open']).toBe('false');
      const summary = findByClass(panel, 'physics-paint-photo-reference-accordion-summary');
      expect(summary, 'Missing accordion summary').toBeDefined();
      expect(summary!.props['aria-expanded']).toBe(false);
      expect(typeof summary!.props.onClick).toBe('function');
    }
    const labels = childrenOf(card)
      .filter((node) => {
        const vnode = node as AnyVNode;
        return typeof vnode.type !== 'function'
          && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-accordion-label');
      })
      .map((node) => textContent(node));
    expect(labels).toEqual(['Colour reference', 'Geometry', 'Compositing']);
  });

  it('renders only Geometry and Compositing when no photo rows exist', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const card = findByClass(tree, 'physics-paint-photo-reference-accordions');
    expect(card).toBeDefined();
    const labels = childrenOf(card)
      .filter((node) => {
        const vnode = node as AnyVNode;
        return typeof vnode.type !== 'function'
          && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-accordion-label');
      })
      .map((node) => textContent(node));
    expect(labels).toEqual(['Geometry', 'Compositing']);
  });

  it('places the accordion card before the source row and the actions row after it', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const nodes = childrenOf(tree);
    const indexOfClass = (className: string) => nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes(className);
    });
    const cardAt = indexOfClass('physics-paint-photo-reference-accordions');
    const sourceAt = indexOfClass('physics-paint-photo-reference-source');
    const actionsAt = indexOfClass('physics-paint-photo-reference-actions');
    expect(cardAt).toBeGreaterThan(-1);
    expect(sourceAt).toBeGreaterThan(cardAt);
    expect(actionsAt).toBeGreaterThan(sourceAt);
  });

  it('renders the Blend mode select and Opacity slider inside the Compositing accordion before the source row', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const compositing = findByClass(tree, 'physics-paint-photo-reference-compositing');
    expect(compositing, 'Missing Compositing accordion').toBeDefined();
    expect(compositing!.type).toBe('div');
    const detailsChildren = childrenOf(compositing);
    const summaryAt = detailsChildren.findIndex((node) => {
      const vnode = node as AnyVNode;
      return String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-accordion-summary');
    });
    const selectAt = detailsChildren.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.props?.['aria-label'] === 'Blend mode';
    });
    const opacityAt = detailsChildren.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-opacity');
    });
    expect(summaryAt).toBeGreaterThan(-1);
    expect(selectAt).toBeGreaterThan(summaryAt);
    expect(opacityAt).toBeGreaterThan(summaryAt);
    const nodes = childrenOf(tree);
    const sourceAt = nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-source');
    });
    const opacityFlatAt = nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-opacity');
    });
    expect(opacityFlatAt).toBeGreaterThan(-1);
    expect(sourceAt).toBeGreaterThan(opacityFlatAt);
  });

  it('renders the Relief depth slider inside the Compositing accordion after the Opacity slider', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const compositing = findByClass(tree, 'physics-paint-photo-reference-compositing');
    expect(compositing, 'Missing Compositing accordion').toBeDefined();
    const detailsChildren = childrenOf(compositing);
    const classTokenAt = (className: string) => detailsChildren.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes(className);
    });
    const opacityAt = classTokenAt('physics-paint-photo-reference-opacity');
    const reliefAt = classTokenAt('physics-paint-photo-reference-relief');
    expect(opacityAt).toBeGreaterThan(-1);
    expect(reliefAt).toBeGreaterThan(opacityAt);
  });

  it('derives Width/Height pixel values from the live transform and decoded image size', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 0, y: 0, scaleX: 0.25, scaleY: 0.25, rotation: 0 },
    }));
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    expect(findByLabel(tree, 'Width').props.value).toBe('1000');
    expect(findByLabel(tree, 'Height').props.value).toBe('750');
    expect(findByLabel(tree, 'Rotation').props.value).toBe('0');
  });

  it('disables all three geometry inputs without a source', () => {
    const harness = createHarness(null);
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    expect(findByLabel(tree, 'Width').props.disabled).toBe(true);
    expect(findByLabel(tree, 'Height').props.disabled).toBe(true);
    expect(findByLabel(tree, 'Rotation').props.disabled).toBe(true);
  });

  it('disables Width and Height when the reference image size is unknown but keeps Rotation enabled', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports, referenceImageSize: null });
    expect(findByLabel(tree, 'Width').props.disabled).toBe(true);
    expect(findByLabel(tree, 'Height').props.disabled).toBe(true);
    expect(findByLabel(tree, 'Rotation').props.disabled).toBe(false);
  });

  it('commits Width on blur and Enter through setTransform with a px-to-scale conversion', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 5, y: 7, scaleX: 1, scaleY: 0.5, rotation: 15 },
    }));
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    const widthInput = findByLabel(tree, 'Width');
    const onBlur = (widthInput.props as unknown as { onBlur: (event: unknown) => void }).onBlur;
    expect(onBlur).toBeDefined();
    onBlur({ currentTarget: { value: '2000' } });
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 5, y: 7, scaleX: 0.5, scaleY: 0.25, rotation: 15,
    });
    const onKeyDown = (widthInput.props as unknown as { onKeyDown: (event: unknown) => void }).onKeyDown;
    onKeyDown({ key: 'Enter', currentTarget: { value: '4000', blur: () => {} } });
    expect(harness.setTransform).toHaveBeenCalledTimes(2);
    expect(harness.setTransform).toHaveBeenLastCalledWith('layer-1', {
      x: 5, y: 7, scaleX: 1, scaleY: 0.5, rotation: 15,
    });
  });

  it('keeps a negative scale sign when committing Width', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 0, y: 0, scaleX: -1, scaleY: 1, rotation: 0 },
    }));
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    const onBlur = (findByLabel(tree, 'Width').props as unknown as { onBlur: (event: unknown) => void }).onBlur;
    onBlur({ currentTarget: { value: '2000' } });
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 0, y: 0, scaleX: -0.5, scaleY: 0.5, rotation: 0,
    });
  });

  it('commits Rotation on blur and through Enter without an image size', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports, referenceImageSize: null });
    const rotationInput = findByLabel(tree, 'Rotation');
    const onBlur = (rotationInput.props as unknown as { onBlur: (event: unknown) => void }).onBlur;
    onBlur({ currentTarget: { value: '90' } });
    expect(harness.setTransform).toHaveBeenCalledTimes(1);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 90,
    });
    const onKeyDown = (rotationInput.props as unknown as { onKeyDown: (event: unknown) => void }).onKeyDown;
    onKeyDown({ key: 'Enter', currentTarget: { value: '45', blur: () => {} } });
    expect(harness.setTransform).toHaveBeenCalledTimes(2);
    expect(harness.setTransform).toHaveBeenLastCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 45,
    });
  });

  it('writes nothing for an invalid Width entry', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    const onBlur = (findByLabel(tree, 'Width').props as unknown as { onBlur: (event: unknown) => void }).onBlur;
    onBlur({ currentTarget: { value: 'abc' } });
    onBlur({ currentTarget: { value: '' } });
    onBlur({ currentTarget: { value: '-5' } });
    onBlur({ currentTarget: { value: '0' } });
    expect(harness.setTransform).not.toHaveBeenCalled();
  });

  it('renders the Geometry tools: Scale proportionally switch on by default and Reset disabled at identity', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    const scaleSwitch = findByClass(tree, 'physics-paint-photo-reference-scale-switch');
    expect(scaleSwitch, 'Missing proportional-scale switch').toBeDefined();
    expect(scaleSwitch!.props.role).toBe('switch');
    expect(scaleSwitch!.props['aria-checked']).toBe('true');
    expect(String(scaleSwitch!.props.class)).toContain('is-on');
    expect(textContent(scaleSwitch)).toContain('Scale proportionally');
    const reset = findByClass(tree, 'physics-paint-photo-reference-geometry-reset');
    expect(reset, 'Missing Reset button').toBeDefined();
    expect(reset!.props.disabled).toBe(true);
  });

  it('Reset is enabled on an edited transform and routes to setTransform identity', () => {
    const harness = createHarness(makeTrack({
      transform: { x: 5, y: 7, scaleX: 0.5, scaleY: 0.8, rotation: 30 },
    }));
    const tree = renderDialog({
      ports: harness.ports,
      referenceImageSize: { width: 4000, height: 3000 },
    });
    const reset = findByClass(tree, 'physics-paint-photo-reference-geometry-reset');
    expect(reset!.props.disabled).toBe(false);
    fireClick(reset!);
    expect(harness.setTransform).toHaveBeenCalledWith('layer-1', {
      x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0,
    });
  });

  it('renders the Blend mode select with the live blendMode and the five options in order', () => {
    const harness = createHarness(makeTrack({ blendMode: 'screen' }));
    const tree = renderDialog({ ports: harness.ports });
    const select = findByLabel(tree, 'Blend mode');
    expect(select.type).toBe('select');
    expect(select.props.value).toBe('screen');
    expect(select.props.disabled).toBe(false);
    const options = childrenOf(select).filter((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.type === 'option';
    }) as AnyVNode[];
    expect(options.map((option) => option.props.value)).toEqual(['normal', 'screen', 'multiply', 'overlay', 'add']);
    expect(options.map((option) => textContent(option))).toEqual(['Normal', 'Screen', 'Multiply', 'Overlay', 'Add']);
  });

  it('disables the Blend mode select when there is no source', () => {
    const harness = createHarness(null);
    const tree = renderDialog({ ports: harness.ports });
    expect(findByLabel(tree, 'Blend mode').props.disabled).toBe(true);
  });

  it('commits a blend mode change through setBlendMode and ignores same or unknown values', () => {
    const harness = createHarness(makeTrack({ blendMode: 'normal' }));
    const tree = renderDialog({ ports: harness.ports });
    const select = findByLabel(tree, 'Blend mode');
    const onChange = (select.props as unknown as { onChange: (event: unknown) => void }).onChange;
    onChange({ currentTarget: { value: 'multiply' } });
    expect(harness.setBlendMode).toHaveBeenCalledTimes(1);
    expect(harness.setBlendMode).toHaveBeenCalledWith('layer-1', 'multiply');
    onChange({ currentTarget: { value: 'multiply' } });
    expect(harness.setBlendMode).toHaveBeenCalledTimes(1);
    onChange({ currentTarget: { value: 'bogus' } });
    expect(harness.setBlendMode).toHaveBeenCalledTimes(1);
  });
});

describe('dialog position memory + first-open seat', () => {
  it('remembers the dragged offset across close/reopen and seats first open beside the canvas action stack, vertically centred', () => {
    const dialogSource = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintPhotoReferenceDialog.tsx', import.meta.url)),
      'utf8',
    );
    // Session memory of the last dragged offset; the first open seats the card
    // right inside the canvas region beside the canvas action stack, vertically
    // centred in the canvas region, via the shared rightCanvasCenterSeatOffset
    // law (quick 261230-fe1, measured before paint).
    expect(dialogSource).toContain('let rememberedOffset: { x: number; y: number } | null = null;');
    expect(dialogSource).toContain('rememberedOffset = dragOffsetRef.current;');
    expect(dialogSource).toContain('useLayoutEffect(() => {');
    expect(dialogSource).toContain('rememberedOffset = rightCanvasCenterSeatOffset(surface);');
    expect(dialogSource).toContain("from './floatingDialogSeat'");
    expect(dialogSource).not.toContain('CANVAS_SEAT_PADDING_PX');
    expect(dialogSource).not.toContain("document.querySelector('.physics-paint-canvas-region')");
    // quick 261230-fe1: the shared helper seats the card left of the canvas
    // action stack and centres it on height only (never on width).
    const seatSource = readFileSync(fileURLToPath(new URL('./floatingDialogSeat.ts', import.meta.url)), 'utf8');
    expect(seatSource).toContain('export function rightCanvasCenterSeatOffset(surface: HTMLElement)');
    expect(seatSource).toContain("document.querySelector('.physics-paint-canvas-action-stack')");
    expect(seatSource).toContain('(canvasRect.height - surfaceRect.height) / 2');
    expect(seatSource).not.toContain('window.innerWidth');
    // Close keeps the offset — handleClose no longer zeroes the drag ref.
    const closeStart = dialogSource.indexOf('const handleClose = () => {');
    expect(closeStart).toBeGreaterThan(-1);
    const closeBlock = dialogSource.slice(closeStart, dialogSource.indexOf('};', closeStart));
    expect(closeBlock).not.toContain('dragOffsetRef');
    expect(closeBlock).toContain('onClose();');
  });
});

// ============================================================
//  quick 261231-lng — the shared rack chunk law (SPEC §5)
// ============================================================
describe('quick 261231-lng — Photo Reference rack chunk law', () => {
  const classTokens = (node: AnyVNode): string[] => String(node.props?.class ?? '').split(/\s+/);
  const nodesOf = (tree: AnyVNode): AnyVNode[] => childrenOf(tree) as AnyVNode[];
  const isFlexRow = (node: AnyVNode): boolean => {
    const style = node.props?.style as Record<string, unknown> | undefined;
    return (
      style?.display === 'flex' &&
      style?.flexDirection === 'row' &&
      style?.gap === '6px' &&
      style?.alignItems === 'stretch'
    );
  };

  it('Geometry renders Width - Height - Rotation as a 3-cell rack row justified (no spacer)', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    for (const ariaLabel of ['Width', 'Height', 'Rotation']) {
      const stepper = findSliderStepper(tree, ariaLabel);
      expect(stepper.props.theme, `${ariaLabel} rack-knob`).toBe('rack-knob');
      expect(stepper.props.studioBar, 'studioBar leaves the call site').toBeUndefined();
    }
    const geometryEntry = findByClass(tree, 'physics-paint-photo-reference-geometry-field');
    expect(geometryEntry).toBeDefined();
    const cells = nodesOf(tree).filter((n) => classTokens(n).includes('aquarelle-param-cell'));
    expect(cells.length, '3 Geometry cells + 6 Compositing cells').toBe(9);
    const spacers = nodesOf(tree).filter((n) => classTokens(n).includes('aquarelle-param-spacer'));
    // UAT round 1 (artist): the 3-cell Geometry row justifies — no spacer.
    expect(spacers.length, 'Geometry 3 -> no spacer + Compositing 2 -> 2 spacers').toBe(2);
  });

  it('Compositing chunks [Opacity, Hue, Saturation, Contrast] + [Exposure, Relief depth]', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({ ports: harness.ports });
    const compositing = findByClass(tree, 'physics-paint-photo-reference-compositing');
    expect(compositing).toBeDefined();
    const nodes = nodesOf(compositing!);
    const rows = nodes.filter(isFlexRow);
    expect(rows.length, 'two rack rows in Compositing').toBe(2);
    const firstCells = nodesOf(rows[0]!).filter((n) => classTokens(n).includes('aquarelle-param-cell'));
    expect(firstCells.length, '4-up first row').toBe(4);
    const secondCells = nodesOf(rows[1]!).filter((n) => classTokens(n).includes('aquarelle-param-cell'));
    expect(secondCells.length, '2-down second row').toBe(2);
    const secondSpacers = nodesOf(rows[1]!).filter((n) => classTokens(n).includes('aquarelle-param-spacer'));
    expect(secondSpacers.length, '2-item row pads to 4 slots').toBe(2);
    const firstSpacers = nodesOf(rows[0]!).filter((n) => classTokens(n).includes('aquarelle-param-spacer'));
    expect(firstSpacers.length, 'a 4-cell row needs no spacer').toBe(0);
    // Blend mode select row stays a select row outside the rack, before it.
    const blendAt = nodes.findIndex((n) => n.props?.['aria-label'] === 'Blend mode');
    const firstRowAt = nodes.findIndex((n) => isFlexRow(n));
    expect(blendAt).toBeGreaterThan(-1);
    expect(firstRowAt).toBeGreaterThan(blendAt);
  });
});
