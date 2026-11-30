// ============================================================
//  quick 261130-rvr — the overlay's hidden-stroke skip.
//
//  `hidden` is a RENDER-INPUT marker on the recorded script
//  stroke, so the shared ScriptStrokeOverlay draws NOTHING for a
//  listed entry whose row carries `hidden: true` — no outline, no
//  band, no bbox and no serial badge — even when its id sits in
//  the selection (the modal row can still select it; the eye is
//  its only handle). Visible entries render byte-identically.
//
//  One source pin: the guard is the FIRST statement of the drawn
//  map, before any selection/ghost/wireframe work.
//
//  Render tests materialize the vnode tree (no DOM environment),
//  following the shipped ScriptStrokeOverlay lasso harness.
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ScriptStrokeOverlay } from './ScriptStrokeOverlay';
import {
  clearScriptStrokeDrag,
  clearScriptStrokeLasso,
  scriptSelectMode,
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

/** Every per-stroke group the drawn map emitted, in paint order. */
function strokeGroups(tree: unknown): TestVNode[] {
  return [...walk(tree)].filter((node) => node.props?.['data-stroke-id'] !== undefined);
}

function strokeIds(tree: unknown): number[] {
  return strokeGroups(tree).map((node) => node.props['data-stroke-id'] as number);
}

/** Every centerline polyline's `points` string. */
function polylinePoints(tree: unknown): string[] {
  return [...walk(tree)]
    .filter((node) => node.type === 'polyline')
    .map((node) => String(node.props['points']));
}

/** Geometry used only by the hidden entry, to prove its path never draws. */
const HIDDEN_POINTS_PX = [{ x: 30, y: 40 }, { x: 70, y: 80 }] as const;

function entry(
  mutationId: number,
  overrides: Partial<SelectableScriptStroke> = {},
): SelectableScriptStroke {
  return {
    mutationId,
    pointsPx: [{ x: 10, y: 20 }, { x: 90, y: 60 }],
    bounds: { x: 10, y: 20, width: 80, height: 40 },
    serial: 1,
    stackPosition: 1,
    stackTotal: 2,
    color: '#103c65',
    kind: 'paint',
    tool: 'brush',
    vector: false,
    vectorDrawn: false,
    brushId: 'round',
    customResponse: false,
    ...overrides,
  };
}

function visibilityPort(entries: readonly SelectableScriptStroke[]): ScriptStrokeEditionPort {
  return {
    isActive: () => false,
    listStrokes: () => [...entries],
    hitTestStroke: () => null,
    deleteStrokes: () => {},
    moveStrokes: () => {},
    transformStrokes: () => {},
    stepStroke: () => {},
  };
}

function mount(port: ScriptStrokeEditionPort): TestVNode {
  const root = render(ScriptStrokeOverlay({
    width: WIDTH,
    height: HEIGHT,
    getPlayFrame: () => FRAME,
    port,
    selectMode: true,
    moveArmed: false,
    onDeleteStrokes: () => {},
    onMoveStrokes: () => {},
    testId: 'stroke-overlay-visibility',
    badgeTestId: 'stroke-badge-visibility',
    ghostTestId: 'stroke-ghost-visibility',
  }));
  expect(root, 'the overlay renders in select mode').not.toBeNull();
  return root!;
}

beforeEach(() => {
  setScriptStrokeSelection([]);
  clearScriptStrokeDrag();
  clearScriptStrokeLasso();
});

afterEach(() => {
  clearScriptStrokeLasso();
  clearScriptStrokeDrag();
  setScriptStrokeSelection([]);
  if (scriptSelectMode.peek()) setScriptSelectMode(false);
});

describe('ScriptStrokeOverlay — hidden strokes have no canvas presence (261130-rvr)', () => {
  it('draws geometry only for the visible stroke', () => {
    const visibleId = 78101;
    const hiddenId = 78102;
    const tree = mount(visibilityPort([
      entry(visibleId, { serial: 1, stackPosition: 1 }),
      entry(hiddenId, {
        serial: 2,
        stackPosition: 2,
        pointsPx: [...HIDDEN_POINTS_PX],
        bounds: { x: 30, y: 40, width: 40, height: 40 },
        hidden: true,
      }),
    ]));

    // Only the visible entry opens a group; the hidden one draws no outline,
    // no band and no bbox.
    expect(strokeIds(tree)).toEqual([visibleId]);
    const lines = polylinePoints(tree);
    expect(lines.length).toBeGreaterThanOrEqual(2);
    expect(lines.every((points) => points === '10,20 90,60')).toBe(true);
    // The serial badge belongs to the visible stroke only.
    const badges = nodesWithTestId(tree, 'stroke-badge-visibility');
    expect(badges).toHaveLength(1);
    expect(badges[0]!.props['data-stroke-serial']).toBe(1);
  });

  it('a selected hidden entry still draws nothing', () => {
    const visibleId = 78111;
    const hiddenId = 78112;
    // The modal row can select a hidden stroke — the canvas must not follow.
    setScriptStrokeSelection([hiddenId]);
    const tree = mount(visibilityPort([
      entry(visibleId, { serial: 4, stackPosition: 1 }),
      entry(hiddenId, {
        serial: 5,
        stackPosition: 2,
        pointsPx: [...HIDDEN_POINTS_PX],
        bounds: { x: 30, y: 40, width: 40, height: 40 },
        hidden: true,
      }),
    ]));

    expect(strokeIds(tree)).toEqual([visibleId]);
    expect(polylinePoints(tree).every((points) => !points.includes('30,40'))).toBe(true);
    const badges = nodesWithTestId(tree, 'stroke-badge-visibility');
    expect(badges).toHaveLength(1);
    expect(badges[0]!.props['data-stroke-serial']).toBe(4);
  });

  it('the hidden guard is the FIRST statement of the drawn map', () => {
    const source = readFileSync(resolve(__dirname, './ScriptStrokeOverlay.tsx'), 'utf8');
    // Exactly ONE guard site — never a second hidden check anywhere else.
    expect(source.match(/entry\.hidden === true/g) ?? []).toHaveLength(1);
    const mapStart = source.indexOf('{strokes.map((entry) => {');
    expect(mapStart).toBeGreaterThan(-1);
    const isSelectedAt = source.indexOf(
      'const isSelected = selectedIds.has(entry.mutationId);',
      mapStart,
    );
    expect(isSelectedAt).toBeGreaterThan(mapStart);
    // Comment-stripped: the guard runs before selection, ghost or wireframe
    // work — a hidden stroke never pays for geometry that will not draw.
    const head = source
      .slice(mapStart + '{strokes.map((entry) => {'.length, isSelectedAt)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(head.trim()).toBe('if (entry.hidden === true) return null;');
  });
});
