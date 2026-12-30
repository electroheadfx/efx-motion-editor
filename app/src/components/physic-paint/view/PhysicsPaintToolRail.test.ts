/**
 * 61-08 Task 1 — the rail's fifth entry (D-05, corrected by C-01 to
 * `WATERCOLOR_RAIL_TOOLS` in `PhysicsPaintToolRail.tsx`).
 *
 * Laws pinned here:
 *   - exactly one `aquarelle-vector-pen-toggle`, after the five paint buttons
 *   - a 1px `#5a5e63` `.physics-paint-rail-separator` sits immediately before it
 *   - `aria-pressed` follows the session signal; the title is the approved copy
 *   - it is a HOST tool: latching it never changes the paint tool
 *
 * Plain `.test.ts`: the repo's vitest config collects `src\/**\/*.test.ts`
 * only, so this walks the vnode tree the same way `AquarelleToolRow.test.tsx`
 * does — without JSX and without a DOM environment.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { signal, type ReadonlySignal } from '@preact/signals';
import { WatercolorRail } from './PhysicsPaintToolRail';
import { ForegroundBackgroundSwatch } from '../../sidebar/ForegroundBackgroundSwatch';
import { resetForStudioOpen, vectorPenActive } from './vectorPathSession';
import { aquarelleActiveTool, setAquarelleTool } from './aquarelleRecordState';
import { setAquarellePickerLatched } from './aquarelleColorPicker';
import { draftMode, draftPixelsDirty } from './scriptStrokeEdition';

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useRef: (initial: unknown) => ({ current: initial }),
    useEffect: () => {},
    useState: (initial: unknown) => [typeof initial === 'function' ? (initial as () => unknown)() : initial, () => {}],
    useCallback: (fn: unknown) => fn,
    useMemo: (fn: () => unknown) => fn(),
  };
});

vi.mock('lucide-preact', () => {
  const Icon = (props: Record<string, unknown>) => ({
    type: 'span',
    props: { 'data-icon': true, ...props },
  });
  return {
    Droplet: Icon,
    Droplets: Icon,
    Eraser: Icon,
    MemoryStick: Icon,
    Paintbrush: Icon,
    Blend: Icon,
    PenTool: Icon,
    Pipette: Icon,
    RefreshCcwDot: Icon,
    Spline: Icon,
    Wind: Icon,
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

/** Direct children in document order, with child arrays flattened one level. */
function directChildren(node: TestVNode): TestVNode[] {
  const out: TestVNode[] = [];
  const push = (value: unknown) => {
    if (value === null || value === undefined || typeof value === 'boolean') return;
    if (Array.isArray(value)) {
      for (const item of value) push(item);
      return;
    }
    if (typeof value === 'object') out.push(value as TestVNode);
  };
  push(node.props?.children);
  return out;
}

/**
 * 261210-p1l: the motion boundaries visibility gate (same either-side
 * pattern — `railProps` is a variable, never a fresh literal at the call
 * site, so no excess-property check fires).
 */
type RailPropsWithMotionBoundaries = Parameters<typeof WatercolorRail>[0] & {
  motionBoundariesAvailable?: ReadonlySignal<boolean>;
  // 261230-7c0: swatch trigger threading (declared explicitly so the RED test
  // compiles before the WatercolorRail signature grows the props).
  onManualColorChange?: (color: string) => void;
  photoSourceAvailable?: boolean;
  photoRevealFollowOpacity?: number | null;
  operationInFlight?: ReadonlySignal<boolean>;
};

function railProps(overrides: Partial<RailPropsWithMotionBoundaries> = {}): RailPropsWithMotionBoundaries {
  return {
    disabled: false,
    selectAvailable: signal(false),
    // 261210-p1l: TRUE by default so the pre-existing ordering/settle tests
    // keep finding the motion boundary entry.
    motionBoundariesAvailable: signal(true),
    onClearFrame: () => {},
    onManualColorChange: () => {},
    onToggleMotionBoundaries: () => {},
    ...overrides,
  };
}

function renderRail(overrides: Partial<RailPropsWithMotionBoundaries> = {}): TestVNode {
  const tree = materialize(WatercolorRail(railProps(overrides))) as TestVNode;
  const nav = [...walk(tree)].find((node) => node.type === 'nav');
  expect(nav, 'the rail mounts a nav').toBeTruthy();
  return nav!;
}

function penButton(nav: TestVNode): TestVNode {
  return directChildren(nav).find((node) => node.props?.['data-testid'] === 'aquarelle-vector-pen-toggle')!;
}

function button(nav: TestVNode, testId: string): TestVNode | undefined {
  return directChildren(nav).find((node) => node.props?.['data-testid'] === testId);
}

function click(node: TestVNode): void {
  const onClick = node.props?.onClick as (() => void) | undefined;
  expect(onClick, 'button has no onClick').toBeTypeOf('function');
  onClick!();
}

function resetDraftSignals(): void {
  draftPixelsDirty.value = false;
  draftMode.value = false;
}

afterEach(() => {
  resetForStudioOpen();
  setAquarelleTool('brush');
  setAquarellePickerLatched(false);
  resetDraftSignals();
});

describe('WatercolorRail — the fifth entry (D-05 / C-01)', () => {
  it('renders exactly one vector-pen entry after the five paint buttons', () => {
    const nav = renderRail();
    const ordered = directChildren(nav);
    const matches = [...walk(nav)].filter(
      (node) => node.props?.['data-testid'] === 'aquarelle-vector-pen-toggle',
    );
    expect(matches).toHaveLength(1);

    // quick 261121-mtu: the row is Medium · Watercolor · Water · Blender ·
    // Eraser — five payload tools, the engine still sees four
    // (`watercolor → brush`). quick 261225-hvk: the Blender replaces the rail
    // Pen after Water (shortcut M, lucide Blend glyph); the vector pen host
    // button keeps its PenTool glyph.
    // 2026-11-27 (artist's live ruling): the first tool reads "Medium" in the
    // tooltip; its B shortcut is unchanged.
    const paintTitles = ordered.slice(0, 5).map((node) => String(node.props?.title ?? ''));
    expect(paintTitles[0]?.startsWith('Medium')).toBe(true);
    expect(paintTitles[1]?.startsWith('Watercolor')).toBe(true);
    expect(paintTitles[2]?.startsWith('Water')).toBe(true);
    expect(paintTitles[3]?.startsWith('Blender')).toBe(true);
    expect(paintTitles[4]?.startsWith('Eraser')).toBe(true);
    for (const node of ordered.slice(0, 5)) expect(node.type).toBe('button');
    expect(paintTitles.some((title) => title.startsWith('Blender (M)'))).toBe(true);
    expect(paintTitles.some((title) => title.startsWith('Pen'))).toBe(false);
    const railSource = readFileSync(resolve(__dirname, 'PhysicsPaintToolRail.tsx'), 'utf8');
    const railImport = railSource
      .split('\n')
      .find((line) => line.includes("from 'lucide-preact'"))!;
    expect(railImport, 'the rail imports the Blend glyph').toContain('Blend');
    expect(railImport, 'the rail Pen glyph import is gone').not.toMatch(/\bPen\b/);
    expect(railImport, 'the vector pen host glyph stays').toContain('PenTool');

    const penIndex = ordered.indexOf(penButton(nav));
    expect(penIndex).toBeGreaterThan(4);
  });

  it('draws the separator immediately before the pen, aria-hidden', () => {
    const nav = renderRail();
    const ordered = directChildren(nav);
    const penIndex = ordered.indexOf(penButton(nav));
    const separator = ordered[penIndex - 1]!;
    expect(separator.type).toBe('div');
    expect(separator.props?.class).toBe('physics-paint-rail-separator');
    expect(separator.props?.['aria-hidden']).toBe('true');
  });

  it('carries the approved label, title and button grammar', () => {
    const nav = renderRail();
    const pen = penButton(nav);
    expect(pen.props?.['aria-label']).toBe('Vector pen');
    // 61-25 (UI-01): the Copywriting Contract's Primary CTA, verbatim — the
    // tooltip is the phase's only teaching surface for the draw law.
    expect(pen.props?.title).toBe(
      'Vector pen (V) — click to place a smooth anchor · hold Alt for a corner · Enter or double-click to finish · click the first anchor to finish there',
    );
    expect(pen.props?.class).toBe('physics-paint-icon-button');
    expect(pen.props?.disabled).toBe(false);
  });

  it('reports aria-pressed from the session and latches on click', () => {
    expect(penButton(renderRail()).props?.['aria-pressed']).toBe(false);

    click(penButton(renderRail()));
    expect(vectorPenActive.value).toBe(true);

    const latched = penButton(renderRail());
    expect(latched.props?.['aria-pressed']).toBe(true);
    expect(String(latched.props?.class)).toContain('active');

    click(latched);
    expect(vectorPenActive.value).toBe(false);
  });

  it('is a host tool: latching it never changes the paint tool', () => {
    setAquarelleTool('brush');
    click(penButton(renderRail()));
    expect(aquarelleActiveTool.value).toBe('brush');
    expect(vectorPenActive.value).toBe(true);
  });

  it('is disabled with the rail', () => {
    const nav = renderRail({ disabled: true });
    expect(penButton(nav).props?.disabled).toBe(true);
  });
});

// 61-25 (UI-01): gap closure over the 61-UI-REVIEW warnings. The pen tooltip
// is the Copywriting Contract's Primary CTA, verbatim.
describe('WatercolorRail — 61-25 UI-01', () => {
  const PEN_TOOLTIP =
    'Vector pen (V) — click to place a smooth anchor · hold Alt for a corner · Enter or double-click to finish · click the first anchor to finish there';

  it('teaches the whole draw law in the pen tooltip, character-for-character', () => {
    const pen = penButton(renderRail());
    expect(pen.props?.title).toBe(PEN_TOOLTIP);
    // The accessible name is unchanged — only the tooltip carries the law.
    expect(pen.props?.['aria-label']).toBe('Vector pen');
  });

  it('keeps the Picker pressable with its shipped title and session verdict', () => {
    const idle = button(renderRail(), 'aquarelle-picker-toggle')!;
    expect(idle, 'the picker is rendered').toBeTruthy();
    expect(idle.props?.disabled).toBe(false);
    expect(idle.props?.title).toBe(
      'Picker (I) — click the canvas to sample the color under the cursor · hold Alt for a temporary picker',
    );
    expect(idle.props?.['aria-pressed']).toBe(false);
    expect(String(idle.props?.class)).not.toContain('active');

    // Arming lands as the one armed verdict on the rendered button.
    setAquarellePickerLatched(true);
    const armed = button(renderRail(), 'aquarelle-picker-toggle')!;
    expect(armed.props?.disabled).toBe(false);
    expect(armed.props?.['aria-pressed']).toBe(true);
    expect(String(armed.props?.class)).toContain('active');
  });

  it('keeps the shipped paint row copy and leaves the pen available', () => {
    const nav = renderRail();
    const paint = directChildren(nav).slice(0, 5);
    expect(paint.map((node) => node.props?.title)).toEqual([
      'Medium (B)',
      'Watercolor (N)',
      'Water (W) — needs standing water',
      'Blender (M)',
      'Eraser (E)',
    ]);
    expect(paint[0]!.props?.disabled).toBe(false);
    expect(paint[3]!.props?.disabled).toBe(false);
    expect(paint[4]!.props?.disabled).toBe(false);
    expect(penButton(nav).props?.disabled).toBe(false);
  });
});

// 261210-p1l: the Motion boundaries tool exists only for a keyed motion rail.
// The Studio passes the hook's cursor-free computed by identity; the rail leaf
// reads .value in its render body.
describe('WatercolorRail — the motion boundaries visibility gate (261210-p1l)', () => {
  it('renders exactly one motion boundary button when the gate is true', () => {
    const nav = renderRail({ motionBoundariesAvailable: signal(true) });
    const matches = [...walk(nav)].filter(
      (node) => node.props?.['data-testid'] === 'aquarelle-motion-boundary-toggle',
    );
    expect(matches).toHaveLength(1);
  });

  it('renders no motion boundary button when the gate is false', () => {
    // No rail, no motion record and keyless channels all arrive as false.
    const nav = renderRail({ motionBoundariesAvailable: signal(false) });
    expect(Boolean(button(nav, 'aquarelle-motion-boundary-toggle'))).toBe(false);
    const matches = [...walk(nav)].filter(
      (node) => node.props?.['data-testid'] === 'aquarelle-motion-boundary-toggle',
    );
    expect(matches.length).toBe(0);
  });
});

// 261230-7c0: the tools-rail FG swatch is the Auto-color menu trigger — the
// rail forwards the manual-colour seam and the photo props, and computes the
// swatch disabled from the rail disabled OR the operation-in-flight latch.
describe('WatercolorRail — 261230-7c0 swatch trigger threading', () => {
  function swatchOf(props: RailPropsWithMotionBoundaries): TestVNode {
    const tree = WatercolorRail(props) as unknown;
    const node = [...walk(tree)].find((n) => n.type === ForegroundBackgroundSwatch);
    expect(node, 'ForegroundBackgroundSwatch mounts').toBeDefined();
    return node!;
  }

  it('forwards onManualColorChange, photoSourceAvailable and photoRevealFollowOpacity to the swatch', () => {
    const onManualColorChange = vi.fn();
    const swatch = swatchOf(
      railProps({ onManualColorChange, photoSourceAvailable: false, photoRevealFollowOpacity: 42 }),
    );
    expect(swatch.props?.onManualColorChange).toBe(onManualColorChange);
    expect(swatch.props?.photoSourceAvailable).toBe(false);
    expect(swatch.props?.photoRevealFollowOpacity).toBe(42);
    expect(swatch.props?.disabled).toBe(false);
  });

  it('defaults the photo props and passes disabled=false when the rail is enabled', () => {
    const swatch = swatchOf(railProps());
    expect(swatch.props?.photoSourceAvailable).toBe(true);
    expect(swatch.props?.photoRevealFollowOpacity).toBeNull();
    expect(swatch.props?.disabled).toBe(false);
    expect(swatch.props?.onManualColorChange).toBeTypeOf('function');
  });

  it('computes the swatch disabled from the rail disabled OR the operationInFlight latch', () => {
    expect(swatchOf(railProps({ disabled: true })).props?.disabled).toBe(true);
    expect(
      swatchOf(railProps({ disabled: false, operationInFlight: signal(true) })).props?.disabled,
    ).toBe(true);
    expect(
      swatchOf(railProps({ disabled: false, operationInFlight: signal(false) })).props?.disabled,
    ).toBe(false);
    expect(swatchOf(railProps({ disabled: false })).props?.disabled).toBe(false);
  });
});

describe('the rail separator rule (physicsPaintStudio.css)', () => {
  it('is the derived 1px #5a5e63 rule, 21px wide', () => {
    const css = readFileSync(resolve(__dirname, '../physicsPaintStudio.css'), 'utf8');
    const ruleStart = css.indexOf('.physics-paint-rail-separator');
    expect(ruleStart, 'the separator rule exists').toBeGreaterThan(-1);
    const rule = css.slice(ruleStart, css.indexOf('}', ruleStart));
    expect(rule).toContain('width: 21px');
    expect(rule).toContain('height: 1px');
    expect(rule).toContain('background: #5a5e63');
    expect(rule).toContain('margin: 1px 0');
  });
});
