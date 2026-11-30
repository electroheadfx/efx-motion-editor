// ============================================================
//  261130-lxs Task 3 — the Studio freehand lasso gesture.
//
//  Laws pinned here:
//    - an EMPTY press arms the lasso only when the port carries
//      `lassoSelect`; nothing is written at pointerdown and a
//      sub-threshold release applies the shipped click law
//      (plain clears, Shift/Cmd keeps) without asking the adapter;
//    - past the 3px threshold the ONLY write is the display-only
//      loop preview signal (the dashed polyline); the release calls
//      `lassoSelect` ONCE with press + drawn + release points and
//      commits once under the pointerdown-captured modifier
//      (plain replaces, Shift adds, Cmd/Ctrl toggles);
//    - a crossed release under 3 loop points commits nothing and
//      leaves the selection untouched;
//    - the capture-phase window Escape is consumed ONLY by a live
//      lasso drag; an overlay that unmounted mid-gesture (leaving
//      Select clears the preview) leaves a detached listener that
//      removes itself and passes the key through, and a fresh arm
//      replaces any stale listener before registering its own;
//    - pointercancel discards the loop; Escape's release commits
//      nothing; the move/delete callbacks never hear a lasso;
//    - stroke presses keep the shipped drag-move / Cmd / Shift /
//      Alt branches, and a port WITHOUT `lassoSelect` keeps the
//      shipped empty-click behaviour byte-identically;
//    - source pins: one dashed preview, the shipped mount line,
//      pointer capture, and the no-hook law.
//
//  Render tests materialize the vnode tree (no DOM environment),
//  following the shipped VectorPathOverlay harness. The Esc cases
//  install a `window` stub and restore it in afterEach.
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ScriptStrokeOverlay } from './ScriptStrokeOverlay';
import {
  clearScriptStrokeDrag,
  clearScriptStrokeLasso,
  scriptSelectedStrokeIds,
  scriptSelectMode,
  scriptStrokeDrag,
  scriptStrokeLasso,
  setScriptSelectMode,
  setScriptStrokeSelection,
  type ScriptStrokeEditionPort,
} from '../view/scriptStrokeEdition';
import { LASSO_MIN_LOOP_POINTS } from '../view/scriptStrokeLasso';

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useRef: (initial: unknown) => ({ current: initial }),
    useEffect: () => {},
    useState: (initial: unknown) => [
      typeof initial === 'function' ? (initial as () => unknown)() : initial,
      () => {},
    ],
    useCallback: (fn: unknown) => fn,
    useMemo: (fn: () => unknown) => fn(),
  };
});

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function childrenOf(node: TestVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
}

function materialize(node: unknown): unknown {
  if (node === null || node === undefined || typeof node === 'boolean') return node;
  if (Array.isArray(node)) return node.map(materialize);
  if (typeof node !== 'object') return node;
  const vnode = node as TestVNode;
  if (typeof vnode.type === 'function') {
    try {
      return materialize((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props));
    } catch {
      return vnode;
    }
  }
  return {
    ...vnode,
    props: {
      ...vnode.props,
      children: childrenOf(vnode).map(materialize),
    },
  } as TestVNode;
}

function* walk(node: unknown): Generator<TestVNode> {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (Array.isArray(node)) {
    for (const child of node) yield* walk(child);
    return;
  }
  if (typeof node !== 'object') return;
  const vnode = node as TestVNode;
  yield vnode;
  for (const child of childrenOf(vnode)) yield* walk(child);
}

function nodesWithTestId(tree: unknown, testId: string): TestVNode[] {
  return [...walk(tree)].filter((node) => node.props?.['data-testid'] === testId);
}

function render(tree: unknown): TestVNode | null {
  const materialized = materialize(tree);
  if (materialized === null || materialized === undefined) return null;
  const nodes = [...walk(materialized)];
  return nodes[0] ?? null;
}

const FRAME = 7;
const WIDTH = 1000;
const HEIGHT = 800;

function pointerEvent(
  x: number,
  y: number,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    button: 0,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ctrlKey: false,
    pointerId: 1,
    clientX: x,
    clientY: y,
    // The drag target exposes the pointer-capture trio, so the capture
    // assertions observe exactly the calls the overlay makes.
    currentTarget: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDTH, height: HEIGHT }),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
      hasPointerCapture: vi.fn((): boolean => true),
      // The shipped hover-cursor path writes `style.cursor` imperatively.
      style: {},
    },
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    ...overrides,
  };
}

interface CaptureStub {
  readonly setPointerCapture: ReturnType<typeof vi.fn>;
  readonly releasePointerCapture: ReturnType<typeof vi.fn>;
  readonly hasPointerCapture: ReturnType<typeof vi.fn>;
}

function captureOf(event: Record<string, unknown>): CaptureStub {
  return event['currentTarget'] as CaptureStub;
}

interface WindowStub {
  readonly addEventListener: ReturnType<typeof vi.fn>;
  readonly removeEventListener: ReturnType<typeof vi.fn>;
}

/** Install a minimal `window` (node has none) and restore it in afterEach. */
function installWindowStub(): WindowStub {
  const addEventListener = vi.fn();
  const removeEventListener = vi.fn();
  vi.stubGlobal('window', { addEventListener, removeEventListener });
  return { addEventListener, removeEventListener };
}

function listenerOf(stub: WindowStub, index: number): (event: Record<string, unknown>) => void {
  const call = stub.addEventListener.mock.calls[index];
  expect(call, `window.addEventListener call ${index}`).toBeDefined();
  return call![1] as (event: Record<string, unknown>) => void;
}

function keyEvent(key: string): Record<string, unknown> {
  return { key, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
}

interface LassoPortStub {
  readonly port: ScriptStrokeEditionPort;
  readonly lassoSelect: ReturnType<typeof vi.fn>;
  readonly deleteStrokes: ReturnType<typeof vi.fn>;
  readonly moveStrokes: ReturnType<typeof vi.fn>;
}

/** A port carrying `lassoSelect`; `hitId` decides whether a press hits. */
function lassoPort(insideIds: readonly number[], hitId: number | null = null): LassoPortStub {
  const lassoSelect = vi.fn(() => insideIds);
  const deleteStrokes = vi.fn();
  const moveStrokes = vi.fn();
  const port: ScriptStrokeEditionPort = {
    isActive: () => false,
    listStrokes: () => [],
    hitTestStroke: () => hitId,
    lassoSelect,
    deleteStrokes,
    moveStrokes,
    transformStrokes: () => {},
    stepStroke: () => {},
  };
  return { port, lassoSelect, deleteStrokes, moveStrokes };
}

/** A port WITHOUT `lassoSelect` — the shipped module without a lasso. */
function plainPort(hitId: number | null = null): ScriptStrokeEditionPort {
  return {
    isActive: () => false,
    listStrokes: () => [],
    hitTestStroke: () => hitId,
    deleteStrokes: () => {},
    moveStrokes: () => {},
    transformStrokes: () => {},
    stepStroke: () => {},
  };
}

type OverlayProps = Parameters<typeof ScriptStrokeOverlay>[0];

interface OverlayHarness {
  readonly props: OverlayProps;
  readonly root: TestVNode;
  readonly onMoveStrokes: ReturnType<typeof vi.fn>;
  readonly onDeleteStrokes: ReturnType<typeof vi.fn>;
}

function mount(port: ScriptStrokeEditionPort): OverlayHarness {
  const onMoveStrokes = vi.fn();
  const onDeleteStrokes = vi.fn();
  const props: OverlayProps = {
    width: WIDTH,
    height: HEIGHT,
    getPlayFrame: () => FRAME,
    port,
    selectMode: true,
    moveArmed: false,
    onDeleteStrokes,
    onMoveStrokes,
    testId: 'stroke-overlay-lasso',
    badgeTestId: 'stroke-badge-lasso',
    ghostTestId: 'stroke-ghost-lasso',
  };
  const root = render(ScriptStrokeOverlay(props));
  expect(root, 'the overlay renders in select mode').not.toBeNull();
  return { props, root: root!, onMoveStrokes, onDeleteStrokes };
}

function handlerOf(
  root: TestVNode,
  name: 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel',
): (event: Record<string, unknown>) => void {
  const handler = root.props[name] as ((event: unknown) => void) | undefined;
  expect(handler, `overlay root has no ${name} handler`).toBeTypeOf('function');
  return handler as (event: Record<string, unknown>) => void;
}

beforeEach(() => {
  setScriptStrokeSelection([]);
  clearScriptStrokeLasso();
  clearScriptStrokeDrag();
});

afterEach(() => {
  clearScriptStrokeLasso();
  clearScriptStrokeDrag();
  setScriptStrokeSelection([]);
  if (scriptSelectMode.peek()) setScriptSelectMode(false);
  vi.unstubAllGlobals();
});

describe('ScriptStrokeOverlay — the empty-press lasso gesture (261130-lxs)', () => {
  it('arms without writing anything and applies the click law under the threshold', () => {
    const lasso = lassoPort([41, 42]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    const down = pointerEvent(100, 100);
    handlerOf(harness.root, 'onPointerDown')(down);

    // No selection write, no preview, no adapter call at pointerdown; the
    // overlay owns the press and captures the pointer for the loop.
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect(down['preventDefault']).toHaveBeenCalledTimes(1);
    expect(captureOf(down).setPointerCapture).toHaveBeenCalledTimes(1);

    // Below the 3px threshold nothing is written at all.
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(101, 100));
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(nodesWithTestId(render(ScriptStrokeOverlay(harness.props)), 'script-stroke-lasso-preview')).toHaveLength(0);

    // A sub-threshold release is the shipped empty click: plain CLEARS...
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(101, 100));
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([]);
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });

  it('keeps the selection on a sub-threshold Shift or Cmd release', () => {
    for (const modifier of [{ shiftKey: true }, { metaKey: true }, { ctrlKey: true }] as const) {
      const lasso = lassoPort([41]);
      const harness = mount(lasso.port);
      setScriptStrokeSelection([5]);

      handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100, modifier));
      handlerOf(harness.root, 'onPointerUp')(pointerEvent(101, 100));

      expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
      expect(lasso.lassoSelect).not.toHaveBeenCalled();
    }
  });

  it('writes only the dashed preview past the threshold and commits one replace on release', () => {
    const lasso = lassoPort([41, 42]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(160, 100));

    // The signal carries press + drawn points; nothing else was written.
    expect(scriptStrokeLasso.peek()).toEqual([
      { x: 100, y: 100 },
      { x: 160, y: 100 },
    ]);
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect(scriptStrokeDrag.peek()).toBeNull();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);

    // The one dashed polyline renders the drawn loop, display-only.
    const tree = render(ScriptStrokeOverlay(harness.props));
    const lines = nodesWithTestId(tree, 'script-stroke-lasso-preview');
    expect(lines).toHaveLength(1);
    const line = lines[0]!;
    expect(line.type).toBe('polyline');
    expect(line.props['points']).toBe('100,100 160,100');
    expect(line.props['fill']).toBe('none');
    expect(line.props['stroke']).toBe('#f59e0b');
    expect(line.props['strokeWidth']).toBe(1.5);
    expect(line.props['strokeDasharray']).toBe('6 4');
    expect(line.props['vectorEffect']).toBe('non-scaling-stroke');

    handlerOf(harness.root, 'onPointerMove')(pointerEvent(160, 160));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(100, 160));

    // ONE adapter call with press + drawn + release points, ONE commit.
    expect(lasso.lassoSelect).toHaveBeenCalledTimes(1);
    const [loop, frame, size] = lasso.lassoSelect.mock.calls[0] as [
      readonly { x: number; y: number }[],
      number,
      { width: number; height: number },
    ];
    expect(loop).toEqual([
      { x: 100, y: 100 },
      { x: 160, y: 100 },
      { x: 160, y: 160 },
      { x: 100, y: 160 },
    ]);
    expect(frame).toBe(FRAME);
    expect(size).toEqual({ width: WIDTH, height: HEIGHT });
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([41, 42]);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
  });

  it('adds on Shift and toggles on Cmd/Ctrl under the pointerdown-captured mode', () => {
    // Shift ADDS to the existing set.
    const add = lassoPort([2, 3]);
    const addHarness = mount(add.port);
    setScriptStrokeSelection([1]);
    handlerOf(addHarness.root, 'onPointerDown')(pointerEvent(100, 100, { shiftKey: true }));
    handlerOf(addHarness.root, 'onPointerMove')(pointerEvent(200, 100));
    handlerOf(addHarness.root, 'onPointerUp')(pointerEvent(200, 200));
    expect([...scriptSelectedStrokeIds.peek()].sort((a, b) => a - b)).toEqual([1, 2, 3]);

    // Cmd/Ctrl TOGGLES each enclosed id once.
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }] as const) {
      const toggle = lassoPort([2, 3]);
      const toggleHarness = mount(toggle.port);
      setScriptStrokeSelection([1, 2]);
      handlerOf(toggleHarness.root, 'onPointerDown')(pointerEvent(100, 100, modifier));
      handlerOf(toggleHarness.root, 'onPointerMove')(pointerEvent(200, 100));
      handlerOf(toggleHarness.root, 'onPointerUp')(pointerEvent(200, 200));
      // 2 drops out, 3 joins — 1 stays.
      expect([...scriptSelectedStrokeIds.peek()].sort((a, b) => a - b)).toEqual([1, 3]);
    }
  });

  it('never retargets from a modifier change after pointerdown', () => {
    const lasso = lassoPort([2, 3]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([1]);

    // Plain press (replace); Shift on the RELEASE must not turn it additive.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(200, 200, { shiftKey: true }));

    expect([...scriptSelectedStrokeIds.peek()].sort((a, b) => a - b)).toEqual([2, 3]);
  });

  it('commits nothing for a crossed release under the 3-point loop minimum', () => {
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    expect(LASSO_MIN_LOOP_POINTS).toBe(3);
    // Press then release 10px away with NO drawn move: press + release is
    // only 2 points, so the adapter is never asked and nothing clears.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(110, 100));

    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });
});

describe('ScriptStrokeOverlay — the lasso Esc discard (261130-lxs)', () => {
  it('consumes Escape during the drag, clears the preview and discards the commit', () => {
    const stub = installWindowStub();
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    // The capture-phase listener is armed with the gesture.
    expect(stub.addEventListener).toHaveBeenCalledTimes(1);
    const call = stub.addEventListener.mock.calls[0]!;
    expect(call[0]).toBe('keydown');
    expect(call[2]).toBe(true);
    const listener = listenerOf(stub, 0);

    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    expect(scriptStrokeLasso.peek()).not.toBeNull();

    const escape = keyEvent('Escape');
    listener(escape);
    expect(escape['preventDefault']).toHaveBeenCalledTimes(1);
    expect(escape['stopImmediatePropagation']).toHaveBeenCalledTimes(1);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listener, true);

    // The subsequent release is not a gesture any more: nothing commits.
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(200, 200));
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
  });

  it('passes a non-Escape key through and keeps the lasso live', () => {
    const stub = installWindowStub();
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    const listener = listenerOf(stub, 0);

    const other = keyEvent('a');
    listener(other);
    expect(other['preventDefault']).not.toHaveBeenCalled();
    expect(other['stopImmediatePropagation']).not.toHaveBeenCalled();
    expect(scriptStrokeLasso.peek()).not.toBeNull();

    // Still armed: the release commits as normal and removes the listener.
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(200, 200));
    expect(lasso.lassoSelect).toHaveBeenCalledTimes(1);
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listener, true);
  });

  it('passes Escape through and disarms when the drag never started', () => {
    const stub = installWindowStub();
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    const listener = listenerOf(stub, 0);

    // No loop is drawn yet (the preview is the live lasso state): the
    // handler must not swallow the key; it drops itself instead.
    const escape = keyEvent('Escape');
    listener(escape);
    expect(escape['preventDefault']).not.toHaveBeenCalled();
    expect(escape['stopImmediatePropagation']).not.toHaveBeenCalled();
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listener, true);
  });

  it('leaving Select mid-gesture orphans a listener that drops itself and passes the key through', () => {
    const stub = installWindowStub();
    setScriptSelectMode(true);
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    const listener = listenerOf(stub, 0);
    expect(scriptStrokeLasso.peek()).not.toBeNull();

    // Leaving Select clears the preview and the selection (the shipped disarm
    // law) and unmounts the overlay mid-gesture.
    setScriptSelectMode(false);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([]);

    // The detached handler must not swallow one Escape: it removes itself and
    // passes the key through (in the app the element is already detached, so
    // no release can reach it; nothing is written either way).
    const escape = keyEvent('Escape');
    listener(escape);
    expect(escape['preventDefault']).not.toHaveBeenCalled();
    expect(escape['stopImmediatePropagation']).not.toHaveBeenCalled();
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listener, true);
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([]);
  });

  it('a fresh arm replaces a stale listener so a stale Escape cannot clear a live preview', () => {
    const stub = installWindowStub();
    setScriptSelectMode(true);
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    // First press (never crossed) then leaving Select: the listener is
    // orphaned, its preview already cleared by the mode disarm.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    const listenerOne = listenerOf(stub, 0);
    setScriptSelectMode(false);

    // A fresh arm removes the stale listener BEFORE registering its own.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(300, 100));
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listenerOne, true);
    expect(stub.addEventListener).toHaveBeenCalledTimes(2);
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(400, 100));
    expect(scriptStrokeLasso.peek()).not.toBeNull();

    // Even if the stale listener somehow fired, it must not consume the key
    // nor clear the newer gesture's preview.
    const staleEscape = keyEvent('Escape');
    listenerOne(staleEscape);
    expect(staleEscape['preventDefault']).not.toHaveBeenCalled();
    expect(staleEscape['stopImmediatePropagation']).not.toHaveBeenCalled();
    expect(scriptStrokeLasso.peek()).not.toBeNull();

    // The live listener still owns its own Escape.
    const listenerTwo = listenerOf(stub, 1);
    const live = keyEvent('Escape');
    listenerTwo(live);
    expect(live['preventDefault']).toHaveBeenCalledTimes(1);
    expect(scriptStrokeLasso.peek()).toBeNull();
  });

  it('discards the loop on pointercancel and removes the listener', () => {
    const stub = installWindowStub();
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(100, 100));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    const listener = listenerOf(stub, 0);

    handlerOf(harness.root, 'onPointerCancel')(pointerEvent(200, 200));

    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(stub.removeEventListener).toHaveBeenCalledWith('keydown', listener, true);
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(200, 200));
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
  });
});

describe('ScriptStrokeOverlay — the shipped press branches are untouched (261130-lxs)', () => {
  it('a press ON a stroke still arms the drag-move, never the lasso', () => {
    const lasso = lassoPort([41], 7);
    const harness = mount(lasso.port);

    const down = pointerEvent(50, 50);
    handlerOf(harness.root, 'onPointerDown')(down);
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([7]);
    expect(captureOf(down).setPointerCapture).toHaveBeenCalledTimes(1);

    handlerOf(harness.root, 'onPointerMove')(pointerEvent(60, 50));
    const ghost = scriptStrokeDrag.peek();
    expect(ghost).not.toBeNull();
    expect(ghost!.mutationIds).toEqual([7]);
    expect(ghost!.dxPx).toBe(10);

    handlerOf(harness.root, 'onPointerUp')(pointerEvent(60, 50));
    expect(harness.onMoveStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onMoveStrokes).toHaveBeenCalledWith([7], 10, 0);
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect(scriptStrokeLasso.peek()).toBeNull();
  });

  it('Cmd/Shift stroke presses toggle/add without a gesture; Alt+stroke deletes', () => {
    const lasso = lassoPort([41], 7);
    const harness = mount(lasso.port);

    // Cmd toggles the hit and arms nothing.
    const cmd = pointerEvent(50, 50, { metaKey: true });
    handlerOf(harness.root, 'onPointerDown')(cmd);
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([7]);
    expect(captureOf(cmd).setPointerCapture).not.toHaveBeenCalled();

    // Shift adds (already present: an unchanged set).
    const shift = pointerEvent(50, 50, { shiftKey: true });
    handlerOf(harness.root, 'onPointerDown')(shift);
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([7]);
    expect(captureOf(shift).setPointerCapture).not.toHaveBeenCalled();

    // Alt deletes the whole selection when the hit belongs to it.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50, { altKey: true }));
    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDeleteStrokes).toHaveBeenCalledWith([7]);

    // No press above armed a lasso or a drag.
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(50, 50));
    expect(lasso.lassoSelect).not.toHaveBeenCalled();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });

  it('Alt+empty keeps the shipped early return and arms no lasso', () => {
    const stub = installWindowStub();
    const lasso = lassoPort([41]);
    const harness = mount(lasso.port);
    setScriptStrokeSelection([5]);

    const down = pointerEvent(100, 100, { altKey: true });
    handlerOf(harness.root, 'onPointerDown')(down);
    expect(captureOf(down).setPointerCapture).not.toHaveBeenCalled();
    expect(stub.addEventListener).not.toHaveBeenCalled();
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
  });

  it('a port without lassoSelect keeps the shipped immediate empty click', () => {
    const stub = installWindowStub();
    const harness = mount(plainPort());
    setScriptStrokeSelection([5]);

    const down = pointerEvent(100, 100);
    handlerOf(harness.root, 'onPointerDown')(down);
    // The shipped empty press CLEARS at pointerdown and never captures.
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([]);
    expect(captureOf(down).setPointerCapture).not.toHaveBeenCalled();
    expect(stub.addEventListener).not.toHaveBeenCalled();

    handlerOf(harness.root, 'onPointerMove')(pointerEvent(200, 100));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(200, 200));
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });
});

describe('ScriptStrokeOverlay — the lasso source pins (261130-lxs)', () => {
  it('keeps one dashed preview, the mount condition and the no-hook law', () => {
    const source = readFileSync(resolve(__dirname, './ScriptStrokeOverlay.tsx'), 'utf8');
    expect(source.match(/data-testid="script-stroke-lasso-preview"/g) ?? []).toHaveLength(1);
    expect(source).toContain(
      'if (!selectMode && !moveArmed && drag === null && transformPreview === null) return null;',
    );
    expect(source).toContain("const LASSO_PREVIEW_COLOR = '#f59e0b';");
    expect(source).toContain('LASSO_MIN_LOOP_POINTS');
    expect(source).toContain('setScriptStrokeLasso(');
    expect(source).toContain('clearScriptStrokeLasso(');
    expect(source).toContain('commitScriptStrokeLassoSelection(');
    expect(source).toContain('setPointerCapture(');
    expect(source).toContain("window.addEventListener('keydown'");
    expect(source).toContain("window.removeEventListener('keydown'");
    // The overlay stays gesture-only: no hooks, no aquarelle listing or
    // geometry module imported.
    expect(source).not.toContain('useEffect');
    expect(source).not.toContain('useSignal');
    expect(source).not.toContain('useState');
    expect(source).not.toContain('listSelectableAquarelleStrokes');
    expect(source).not.toContain('aquarelleStrokePointsPx');
  });
});
