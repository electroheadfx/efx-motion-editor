import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { VNode } from 'preact';
import { Stamp } from 'lucide-preact';
import {
  PhysicsPaintPhotoReferenceDialog,
  type PhysicsPaintPhotoReferenceDialogProps,
} from './PhysicsPaintPhotoReferenceDialog';
import type { PhotoObjectRow } from './aquarellePhotoDesignation';
import {
  usePhysicsPaintPhotoReferenceController,
  PHOTO_REFERENCE_EMPTY_SOURCE,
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
    clearReference,
    resolveFilename: (ref) => FILENAMES[ref],
  };
  const render = () => usePhysicsPaintPhotoReferenceController({
    layerId: 'layer-1',
    ports,
  });
  return { state, setOpacity, setTransformLocked, setVisible, clearReference, ports, render };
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
    // The draft is cleared on commit (release-commit).
    expect(controller.opacityDraft.value).toBeNull();
  });

  it('previewOpacity updates the live draft WITHOUT a store write (release-commit D-12)', () => {
    const harness = createHarness(makeTrack());
    const controller = harness.render();
    controller.previewOpacity(30);
    expect(harness.setOpacity).not.toHaveBeenCalled();
    expect(controller.opacityDraft.value).toBe(30);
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

  it('renders the Overlay opacity slider with the live aria-valuenow (D-12)', () => {
    const harness = createHarness(makeTrack({ opacity: 0.5 }));
    const tree = renderDialog({ ports: harness.ports });
    const slider = findByLabel(tree, 'Overlay opacity');
    expect(slider.props['role']).toBe('slider');
    expect(slider.props['aria-valuemin']).toBe(0);
    expect(slider.props['aria-valuemax']).toBe(100);
    expect(slider.props['aria-valuenow']).toBe(50);
    const output = childrenOf(tree).find((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function' && vnode.type === 'output';
    }) as AnyVNode | undefined;
    expect(output, 'Missing opacity readout').toBeDefined();
    expect(textContent(output)).toContain('50');
    expect(textContent(output)).toContain('%');
  });

  it('renders the Lock reference transform toggle with aria-pressed reflecting lock state (D-13)', () => {
    const harness = createHarness(makeTrack({ transformLocked: true }));
    const tree = renderDialog({ ports: harness.ports });
    const toggle = findByLabel(tree, 'Lock reference transform');
    expect(toggle.props['aria-pressed']).toBe(true);
    expect(toggle.props.title).toBeUndefined();
  });

  it('renders the unlock tooltip when the transform is unlocked (D-13)', () => {
    const harness = createHarness(makeTrack({ transformLocked: false }));
    const tree = renderDialog({ ports: harness.ports });
    const toggle = findByLabel(tree, 'Lock reference transform');
    expect(toggle.props['aria-pressed']).toBe(false);
    expect(toggle.props.title).toBe(PHOTO_REFERENCE_UNLOCKED_TOOLTIP);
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

  it('renders the Show reference in studio toggle with aria-pressed reflecting visibility (D-11)', () => {
    const harness = createHarness(makeTrack({ visibleInStudio: true }));
    const tree = renderDialog({ ports: harness.ports });
    const toggle = findByLabel(tree, 'Show reference in studio');
    expect(toggle.props['aria-pressed']).toBe(true);
    expect(textContent(toggle)).toContain('Visible');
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
  it('renders a full-width Paint button after the actions row with the Stamp icon and label Paint (D-01)', () => {
    const harness = createHarness(makeTrack());
    const onPaint = vi.fn();
    const tree = renderDialog({ ports: harness.ports, onPaint });
    const nodes = childrenOf(tree);
    const actionsIndex = nodes.findIndex((node) => {
      const vnode = node as AnyVNode;
      return typeof vnode.type !== 'function'
        && String(vnode.props?.class ?? '').split(/\s+/).includes('physics-paint-photo-reference-actions');
    });
    const paintButton = findPaintButton(tree);
    const paintIndex = nodes.findIndex((node) => node === paintButton);
    expect(actionsIndex).toBeGreaterThan(-1);
    expect(paintIndex).toBeGreaterThan(actionsIndex);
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

function findHostByType(tree: unknown, tag: string): AnyVNode | undefined {
  return childrenOf(tree).find((node) => {
    const vnode = node as AnyVNode;
    return typeof vnode.type !== 'function' && vnode.type === tag;
  }) as AnyVNode | undefined;
}

describe('quick 261217-s2u — PhysicsPaintPhotoReferenceDialog Colour reference list', () => {
  it('renders a native <details> collapsible labelled "Colour reference" between source and actions', () => {
    const harness = createHarness(makeTrack());
    const tree = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: PHOTO_ROWS,
      designatedPhotoId: 2,
    });
    const details = findHostByType(tree, 'details');
    expect(details, 'Missing native <details> list').toBeDefined();
    expect(String(details!.props.class).split(/\s+/)).toContain('physics-paint-photo-reference-refs');
    const summary = findHostByType(details, 'summary');
    expect(summary, 'Missing <summary>').toBeDefined();
    expect(textContent(summary)).toBe('Colour reference');
    // Position: after the source row, before the actions row.
    const nodes = childrenOf(tree);
    const detailsAt = nodes.findIndex((node) => node === details);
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
    expect(detailsAt).toBeGreaterThan(sourceAt);
    expect(actionsAt).toBeGreaterThan(detailsAt);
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
    expect(findHostByType(bare, 'details')).toBeUndefined();
    expect(childrenOf(bare).some((node) => String((node as AnyVNode).props?.['data-testid'] ?? '').startsWith('photo-reference-ref-'))).toBe(false);

    const rowsWithoutFrame = renderDialog({
      ports: harness.ports,
      photoObjectRows: PHOTO_ROWS,
      photoObjectFrame: null,
    });
    expect(findHostByType(rowsWithoutFrame, 'details')).toBeUndefined();

    const frameWithoutRows = renderDialog({ ports: harness.ports, photoObjectFrame: 1 });
    expect(findHostByType(frameWithoutRows, 'details')).toBeUndefined();

    const emptyRows = renderDialog({
      ports: harness.ports,
      photoObjectFrame: 1,
      photoObjectRows: [],
    });
    expect(findHostByType(emptyRows, 'details')).toBeUndefined();
  });

  it('keeps the dialog source free of state hooks and renders the details natively', () => {
    const dialogSource = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintPhotoReferenceDialog.tsx', import.meta.url)),
      'utf8',
    );
    expect(dialogSource).not.toContain('useState(');
    expect(dialogSource).not.toContain('physics-paint-photo-reference-refs" role');
    expect(dialogSource).toContain('<details class="physics-paint-photo-reference-refs">');
    expect(dialogSource).toContain('<summary>Colour reference</summary>');
    expect(dialogSource).toContain('data-testid="photo-reference-ref-default"');
    expect(dialogSource).toContain('<span>Document photo</span>');
    expect(dialogSource).toContain('aria-label="Delete photo placement"');
    expect(dialogSource).toContain('disabled={onDeletePhotoObject === undefined}');
  });
});

describe('dialog position memory + first-open seat', () => {
  it('remembers the dragged offset across close/reopen and seats first open right-inside-canvas', () => {
    const dialogSource = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintPhotoReferenceDialog.tsx', import.meta.url)),
      'utf8',
    );
    // Session memory of the last dragged offset; the first open seats the card
    // on the right inside the canvas region (measured before paint).
    expect(dialogSource).toContain('let rememberedOffset: { x: number; y: number } | null = null;');
    expect(dialogSource).toContain('rememberedOffset = dragOffsetRef.current;');
    expect(dialogSource).toContain('useLayoutEffect(() => {');
    expect(dialogSource).toContain("document.querySelector('.physics-paint-canvas-region')");
    // Close keeps the offset — handleClose no longer zeroes the drag ref.
    const closeStart = dialogSource.indexOf('const handleClose = () => {');
    expect(closeStart).toBeGreaterThan(-1);
    const closeBlock = dialogSource.slice(closeStart, dialogSource.indexOf('};', closeStart));
    expect(closeBlock).not.toContain('dragOffsetRef');
    expect(closeBlock).toContain('onClose();');
  });
});
