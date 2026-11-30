// ============================================================
//  261130-qyg Task 2 — the Alt staging / duplicate release law
//  on the ONE shared script-edition overlay.
//
//  Laws pinned here (all on a surface that carries the optional
//  `onDuplicateStrokes` capability — the prop IS the gate):
//    - Alt+press on a hit deletes NOTHING and rewrites NO
//      selection; the press only captures the pointer and stages
//      the shipped press-time delete target
//      (`current.has(hit) ? [...current] : [hit]`);
//    - a crossed Alt release calls `onDuplicateStrokes(ids, dx, dy)`
//      EXACTLY once — whole selection when the hit is a member,
//      the hit alone otherwise — with no move and no delete;
//    - Alt is STICKY: seen at the press, on any move, or only at
//      the drop, the release duplicates; a mid-drag Alt can never
//      delete;
//    - a sub-threshold Alt release is the shipped click DELETE,
//      resolved at the press and fired on the release;
//    - Alt+empty keeps the shipped early return (no capture, no
//      callback, no lasso);
//    - without the capability Alt+press keeps the shipped
//      press-time delete byte-identically, and without Alt every
//      shipped gesture is unchanged (move / Cmd / Shift / handles).
//
//  Render tests materialize the vnode tree (no DOM environment),
//  following the shipped lasso harness.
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
  type SelectableScriptStroke,
} from '../view/scriptStrokeEdition';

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
    currentTarget: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDTH, height: HEIGHT }),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
      hasPointerCapture: vi.fn((): boolean => true),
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

interface PortStub {
  readonly port: ScriptStrokeEditionPort;
  readonly lassoSelect: ReturnType<typeof vi.fn>;
  readonly deleteStrokes: ReturnType<typeof vi.fn>;
  readonly moveStrokes: ReturnType<typeof vi.fn>;
  readonly transformStrokes: ReturnType<typeof vi.fn>;
}

function hitPort(options: {
  hitId?: number | null;
  strokes?: readonly SelectableScriptStroke[];
  lasso?: boolean;
} = {}): PortStub {
  const lassoSelect = vi.fn(() => [] as readonly number[]);
  const deleteStrokes = vi.fn();
  const moveStrokes = vi.fn();
  const transformStrokes = vi.fn();
  const port: ScriptStrokeEditionPort = {
    isActive: () => false,
    listStrokes: () => [...(options.strokes ?? [])],
    hitTestStroke: () => options.hitId ?? null,
    ...(options.lasso ? { lassoSelect } : {}),
    deleteStrokes,
    moveStrokes,
    transformStrokes,
    stepStroke: () => {},
  };
  return { port, lassoSelect, deleteStrokes, moveStrokes, transformStrokes };
}

function listedStroke(mutationId: number): SelectableScriptStroke {
  const bounds = { x: 100, y: 100, width: 200, height: 100 };
  return {
    mutationId,
    pointsPx: [
      { x: bounds.x, y: bounds.y },
      { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    ],
    bounds,
    serial: 1,
    stackPosition: 1,
    stackTotal: 1,
    color: '#103c65',
    kind: 'paint',
    tool: 'brush',
    vector: false,
    vectorDrawn: false,
    brushId: 'round',
    customResponse: false,
  };
}

type OverlayProps = Parameters<typeof ScriptStrokeOverlay>[0];

interface OverlayHarness {
  readonly props: OverlayProps;
  readonly root: TestVNode;
  readonly onMoveStrokes: ReturnType<typeof vi.fn>;
  readonly onDeleteStrokes: ReturnType<typeof vi.fn>;
  readonly onDuplicateStrokes: ReturnType<typeof vi.fn>;
  readonly onTransformStrokes: ReturnType<typeof vi.fn>;
}

/**
 * Mount the overlay. `capable` passes `onDuplicateStrokes` — the ONE
 * capability gate; leaving it out is the shipped capability-absent surface.
 */
function mount(
  port: ScriptStrokeEditionPort,
  options: { capable?: boolean; transform?: boolean } = {},
): OverlayHarness {
  const onMoveStrokes = vi.fn();
  const onDeleteStrokes = vi.fn();
  const onDuplicateStrokes = vi.fn();
  const onTransformStrokes = vi.fn();
  const props: OverlayProps = {
    width: WIDTH,
    height: HEIGHT,
    getPlayFrame: () => FRAME,
    port,
    selectMode: true,
    moveArmed: false,
    onDeleteStrokes,
    onMoveStrokes,
    ...(options.transform ? { onTransformStrokes } : {}),
    ...(options.capable ? { onDuplicateStrokes } : {}),
    testId: 'stroke-overlay-alt',
    badgeTestId: 'stroke-badge-alt',
    ghostTestId: 'stroke-ghost-alt',
  };
  const root = render(ScriptStrokeOverlay(props));
  expect(root, 'the overlay renders in select mode').not.toBeNull();
  return { props, root: root!, onMoveStrokes, onDeleteStrokes, onDuplicateStrokes, onTransformStrokes };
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

describe('ScriptStrokeOverlay — Alt stages the release on a duplicate-capable surface (261130-qyg)', () => {
  it('presses Alt on a hit without deleting, duplicating or rewriting the selection', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    // A NON-member hit: the shipped plain press would replace the selection;
    // the staged Alt press must keep it (it IS the delete target law).
    setScriptStrokeSelection([5]);

    const down = pointerEvent(50, 50, { altKey: true });
    handlerOf(harness.root, 'onPointerDown')(down);

    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
    // No ghost and no adapter edit at the press.
    expect(scriptStrokeDrag.peek()).toBeNull();
    expect(stub.deleteStrokes).not.toHaveBeenCalled();
    expect(down['preventDefault']).toHaveBeenCalledTimes(1);
    expect(captureOf(down).setPointerCapture).toHaveBeenCalledTimes(1);
  });

  it('duplicates the WHOLE selection on a crossed Alt release — one call, no move, no delete', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5, 7]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50, { altKey: true }));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(80, 44, { altKey: true }));

    // The ghost previews the dragged set; nothing is committed yet.
    expect(scriptStrokeDrag.peek()).toEqual({ mutationIds: [5, 7], dxPx: 30, dyPx: -6 });
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();

    handlerOf(harness.root, 'onPointerUp')(pointerEvent(80, 44));

    expect(harness.onDuplicateStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDuplicateStrokes).toHaveBeenCalledWith([5, 7], 30, -6);
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
    expect(scriptStrokeDrag.peek()).toBeNull();
    // The overlay never rewrites the selection: the handler selects the
    // clones only after a successful re-bake.
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5, 7]);
  });

  it('duplicates only the hit when it is outside the selection', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50, { altKey: true }));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(62, 50, { altKey: true }));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(62, 50));

    expect(harness.onDuplicateStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDuplicateStrokes).toHaveBeenCalledWith([7], 12, 0);
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
  });

  it('is STICKY: Alt seen on a move duplicates even when released before the drop', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5, 7]);

    // Plain press: the shipped plain-hit drag arm captures the whole set.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(80, 50, { altKey: true }));
    // Alt is released BEFORE the drop — the duplicate stays staged.
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(80, 50));

    expect(harness.onDuplicateStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDuplicateStrokes).toHaveBeenCalledWith([5, 7], 30, 0);
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
  });

  it('duplicates when Alt is first seen at the drop', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5, 7]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(60, 50));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(60, 50, { altKey: true }));

    expect(harness.onDuplicateStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDuplicateStrokes).toHaveBeenCalledWith([5, 7], 10, 0);
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });

  it('deletes ON RELEASE with the shipped target for a sub-threshold Alt click', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5, 7]);

    const down = pointerEvent(50, 50, { altKey: true });
    handlerOf(harness.root, 'onPointerDown')(down);
    // The press cannot know whether a drag follows: nothing deletes yet.
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();

    handlerOf(harness.root, 'onPointerUp')(pointerEvent(51, 50));

    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDeleteStrokes).toHaveBeenCalledWith([5, 7]);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });

  it('deletes only the hit for a sub-threshold Alt click outside the selection', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50, { altKey: true }));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(50, 50));

    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDeleteStrokes).toHaveBeenCalledWith([7]);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
  });

  it('keeps the shipped Alt+empty early return — no capture, no callback, no lasso', () => {
    const windowStub = installWindowStub();
    const stub = hitPort({ hitId: null, lasso: true });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([5]);

    const down = pointerEvent(100, 100, { altKey: true });
    handlerOf(harness.root, 'onPointerDown')(down);

    expect(captureOf(down).setPointerCapture).not.toHaveBeenCalled();
    expect(windowStub.addEventListener).not.toHaveBeenCalled();
    expect(stub.lassoSelect).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(scriptStrokeLasso.peek()).toBeNull();
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([5]);
  });
});

describe('ScriptStrokeOverlay — the capability-absent surface keeps the shipped press-time delete (261130-qyg)', () => {
  it('Alt+press on a member hit deletes the whole selection at pointerdown', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port);
    setScriptStrokeSelection([5, 7]);

    const down = pointerEvent(50, 50, { altKey: true });
    handlerOf(harness.root, 'onPointerDown')(down);

    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDeleteStrokes).toHaveBeenCalledWith([5, 7]);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(captureOf(down).setPointerCapture).not.toHaveBeenCalled();

    // The release is not a gesture — no second delete, no move.
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(50, 50));
    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
  });

  it('Alt+press on a non-member hit deletes only the hit at pointerdown', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port);
    setScriptStrokeSelection([5]);

    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50, { altKey: true }));

    expect(harness.onDeleteStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDeleteStrokes).toHaveBeenCalledWith([7]);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
  });
});

describe('ScriptStrokeOverlay — the shipped gestures are unchanged on a capable surface (261130-qyg)', () => {
  it('keeps a plain drag a move and Cmd/Shift presses gesture-free', () => {
    const stub = hitPort({ hitId: 7 });
    const harness = mount(stub.port, { capable: true });
    setScriptStrokeSelection([7]);

    // Plain drag: the shipped move, never a duplicate.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(50, 50));
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(60, 50));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(60, 50));
    expect(harness.onMoveStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onMoveStrokes).toHaveBeenCalledWith([7], 10, 0);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();

    // Cmd toggles, arms nothing.
    const cmd = pointerEvent(50, 50, { metaKey: true });
    handlerOf(harness.root, 'onPointerDown')(cmd);
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([]);
    expect(captureOf(cmd).setPointerCapture).not.toHaveBeenCalled();

    // Shift adds, arms nothing.
    const shift = pointerEvent(50, 50, { shiftKey: true });
    handlerOf(harness.root, 'onPointerDown')(shift);
    expect([...scriptSelectedStrokeIds.peek()]).toEqual([7]);
    expect(captureOf(shift).setPointerCapture).not.toHaveBeenCalled();

    handlerOf(harness.root, 'onPointerUp')(pointerEvent(50, 50));
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
  });

  it('a transform-handle press under Alt still transforms, never duplicates', () => {
    const stub = hitPort({ hitId: 7, strokes: [listedStroke(7)] });
    // The box resolves AT RENDER from the live selection, so the set must
    // exist before the harness materializes (in the Studio the handles are
    // visible before they can be pressed).
    setScriptStrokeSelection([7]);
    const harness = mount(stub.port, { capable: true, transform: true });

    // The bottom-right corner of the resolved box — the handle wins.
    handlerOf(harness.root, 'onPointerDown')(pointerEvent(300, 200, { altKey: true }));
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
    handlerOf(harness.root, 'onPointerMove')(pointerEvent(320, 220));
    handlerOf(harness.root, 'onPointerUp')(pointerEvent(320, 220));

    expect(harness.onTransformStrokes).toHaveBeenCalledTimes(1);
    expect(harness.onDuplicateStrokes).not.toHaveBeenCalled();
    expect(harness.onMoveStrokes).not.toHaveBeenCalled();
    expect(harness.onDeleteStrokes).not.toHaveBeenCalled();
  });
});

describe('the Alt-duplicate source pins (261130-qyg)', () => {
  const source = readFileSync(resolve(__dirname, './ScriptStrokeOverlay.tsx'), 'utf8');

  it('declares the optional capability and stages Alt at the press', () => {
    expect((source.match(/onDuplicateStrokes/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect((source.match(/altAtPress/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(source).toContain(
      'onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;',
    );
    expect(source).toContain('if (event.altKey && props.onDuplicateStrokes !== undefined) {');
    expect(source).toContain('altAtPress: true,');
    expect(source).toContain('altAtPress: false,');
  });

  it('resolves duplicate / sticky on the release and deletes only a sub-threshold Alt click', () => {
    expect(source).toContain('const duplicate = gesture.altSeen || event.altKey;');
    expect(source).toContain('props.onDuplicateStrokes(gesture.mutationIds, dxPx, dyPx);');
    expect(source).toContain('props.onDeleteStrokes(gesture.mutationIds);');
    // Capability-absent presses keep the shipped immediate delete.
    expect(source).toContain('props.onDeleteStrokes(ids);');
    // Sticky: a mid-drag Alt is recorded before the threshold test.
    expect(source).toContain('if (gesture.kind === \'drag\' && event.altKey) gesture.altSeen = true;');
    // The overlay stays gesture-only: no hooks, no aquarelle imports.
    expect(source).not.toContain('useEffect');
    expect(source).not.toContain('useState');
  });

  it('the adapter forwards the capability RAW so absence stays absence', () => {
    const adapter = readFileSync(resolve(__dirname, './AquarelleStrokeOverlay.tsx'), 'utf8');
    expect((adapter.match(/onDuplicateStrokes\?/g) ?? [])).toHaveLength(1);
    expect(adapter).toContain('onDuplicateStrokes={props.onDuplicateStrokes}');
  });
});
