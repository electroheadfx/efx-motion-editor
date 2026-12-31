/**
 * 261017-wmw I-02 / 261018-l05 — BrushResponsePanel contract pins.
 *
 * Laws pinned here (one file per visual unit):
 *   the "Brush response" block lives here (not in the globals panel)
 *   placeholder "Select a brush to edit response" when no tip is selected
 *   no toggle chrome (D-04 collapse revoked by 261018-l05)
 *   the 8 MULTIPLIER_FIELDS rows render whenever a tip is selected
 *   multiplier band stays 0.5–2.0, default 1.0
 *   effective-value readout = global × multiplier (D-08 formula unchanged)
 *
 * Assertion style: scalar predicates so TAP diagnostics stay one-line.
 * Render tests materialize the vnode tree (no DOM environment).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import {
  MULTIPLIER_DEFAULT,
  MULTIPLIER_MAX,
  MULTIPLIER_MIN,
  aquarelleBrushResponseMemory,
  aquarelleSelectedTipId,
  aquarelleTipOffset,
  effectiveMultiplierValue,
  selectAquarelleTip,
  setAquarelleMultiplier,
  aquarelleToolOverrides,
} from './aquarelleRecordState';
import { BrushResponsePanel } from './BrushResponsePanel';
import { SliderStepper } from '../../shared/SliderStepper';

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

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function childrenOf(node: TestVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
}

function materialize(node: unknown, stop: Set<unknown> = new Set()): unknown {
  if (node === null || node === undefined || typeof node === 'boolean') return node;
  if (Array.isArray(node)) return node.map((child) => materialize(child, stop));
  if (typeof node !== 'object') return node;
  const vnode = node as TestVNode;
  if (typeof vnode.type === 'function' && !stop.has(vnode.type)) {
    try {
      return materialize((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props), stop);
    } catch {
      return vnode;
    }
  }
  return {
    ...vnode,
    props: {
      ...vnode.props,
      children: childrenOf(vnode).map((child) => materialize(child, stop)),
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

function textContent(node: unknown): string {
  const parts: string[] = [];
  const walkText = (current: unknown) => {
    if (typeof current === 'string' || typeof current === 'number') {
      parts.push(String(current));
      return;
    }
    if (current === null || current === undefined || typeof current === 'boolean') return;
    if (Array.isArray(current)) {
      for (const child of current) walkText(child);
      return;
    }
    if (typeof current === 'object') {
      const vnode = current as TestVNode;
      if (typeof vnode.type === 'function') {
        try {
          walkText((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props));
        } catch {
          /* keep walking */
        }
        return;
      }
      walkText(vnode.props?.children);
    }
  };
  walkText(node);
  return parts.join(' ');
}

function renderPanel(): TestVNode {
  return materialize(BrushResponsePanel()) as TestVNode;
}

function collectLabels(tree: TestVNode): string[] {
  const labels: string[] = [];
  for (const node of walk(tree)) {
    const label = node.props?.['label'];
    if (typeof label === 'string') labels.push(label);
    const aria = node.props?.['ariaLabel'] ?? node.props?.['aria-label'];
    if (typeof aria === 'string') labels.push(aria);
  }
  return labels;
}

const MULTIPLIER_LABELS = [
  'Tip',
  'Aspect',
  'Rotation',
  'SizeCurve',
  'Scatter',
  'Capacity',
  'Grain',
  'Wet round',
] as const;

beforeEach(() => {
  aquarelleSelectedTipId.value = null;
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleBrushResponseMemory.value = {};
  aquarelleTipOffset.value = 1;
});

describe('BrushResponsePanel placeholder and always-on sliders (I-02 / 261018-l05)', () => {
  it('shows the Select-a-brush placeholder when no tip is selected', () => {
    aquarelleSelectedTipId.value = null;
    const tree = renderPanel();
    expect(textContent(tree)).toContain('Select a brush to edit response');
  });

  it('renders no toggle chrome and no section title; placeholder-only when no tip', () => {
    aquarelleSelectedTipId.value = null;
    const tree = renderPanel();
    const text = textContent(tree);
    // 261018-l05: D-04 collapse revoked — no toggle button, no bare-rule chrome,
    // and the visible section title stays gone.
    expect(text, 'visible section title text must stay gone').not.toContain('Brush response');
    const toggleButtons = [...walk(tree)].filter(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'brush-response-toggle',
    );
    expect(toggleButtons.length, 'no brush-response-toggle button in the tree').toBe(0);
    // Placeholder-only: no multiplier rows while no tip is selected.
    const labels = collectLabels(tree);
    expect(labels.some((l) => l === 'Tip'), 'Tip multiplier visible with no tip selected').toBe(false);
  });

  it('renders the 8 multiplier rows on first render when a tip is selected', () => {
    selectAquarelleTip('wc/round-medium');
    const tree = renderPanel(); // no click — first render is enough

    const labels = collectLabels(tree);
    for (const name of MULTIPLIER_LABELS) {
      expect(labels.some((l) => l === name), `missing multiplier label ${name}`).toBe(true);
    }
    // Effective readout is present for each multiplier field.
    const testIds = [...walk(tree)].map((n) => n.props?.['data-testid']);
    for (const field of ['tip', 'aspect', 'rotation', 'sizeCurve', 'scatter', 'capacity', 'grain', 'wetRound']) {
      expect(testIds, `missing effective readout for ${field}`).toContain(`effective-${field}`);
    }
  });
});

describe('BrushResponsePanel multiplier band and effective readout (D-08)', () => {
  it('multiplier band is 0.5–2.0 with default 1.0', () => {
    expect(MULTIPLIER_MIN).toBe(0.5);
    expect(MULTIPLIER_MAX).toBe(2.0);
    expect(MULTIPLIER_DEFAULT).toBe(1.0);
  });

  it('setAquarelleMultiplier clamps into the band', () => {
    selectAquarelleTip('wc/round-medium');
    setAquarelleMultiplier('tip', 9);
    expect(aquarelleToolOverrides.value.tip).toBe(MULTIPLIER_MAX);
    setAquarelleMultiplier('tip', 0);
    expect(aquarelleToolOverrides.value.tip).toBe(MULTIPLIER_MIN);
    setAquarelleMultiplier('tip', 1.2);
    expect(aquarelleToolOverrides.value.tip).toBe(1.2);
  });

  it('effective-value readout computes global × multiplier', () => {
    expect(effectiveMultiplierValue(24, 1.5)).toBe(36);
    expect(effectiveMultiplierValue(50, 0.5)).toBe(25);
    expect(effectiveMultiplierValue(12, 2.0)).toBe(24);
  });
});

// quick 261111-ucf — each response row commits its clamped multiplier at
// the release boundary while onChange keeps the shipped live setter.
describe('quick 261111-ucf brush-response release wiring', () => {
  it('source pins: one MultiplierSlider passthrough and one clamped commit', () => {
    const body = stripComments(
      readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'BrushResponsePanel.tsx'), 'utf8'),
    );
    expect(body.split('onCommit={props.onCommit}').length - 1, 'one slider passthrough').toBe(1);
    expect(
      body.split('commitAquarelleSelectionMultiplier(field, value)').length - 1,
      'one multiplier release commit',
    ).toBe(1);
    const imports = body.match(/from '\.\/aquarellePaintControls'/g) ?? [];
    expect(imports, 'one paint-controls import').toHaveLength(1);
  });
});

// quick 261213-tpo UAT follow-up: the Tip offset row MOVED out of this
// Settings-sheet panel into the Paint tool tab (its ONE home beside Brush
// size, capped at the working canvas extent) — pinned by the Paint-tab pin
// in PhysicsPaintRightPanel.test.ts.
describe('quick 261213-tpo UAT follow-up — the row moved to the Paint tab', () => {
  it('no longer renders a Tip offset row in this panel', () => {
    selectAquarelleTip('wc/round-medium');
    expect(collectLabels(renderPanel())).not.toContain('Tip offset');
  });
});

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

// quick 261231-lng — the shared rack chunk law: 4 per row, rack-knob cells.
describe('quick 261231-lng — Brush response rack chunk law', () => {
  const RACK_FIELDS = ['tip', 'aspect', 'rotation', 'sizeCurve', 'scatter', 'capacity', 'grain', 'wetRound'];

  function renderStopped(): TestVNode {
    return materialize(BrushResponsePanel(), new Set([SliderStepper])) as TestVNode;
  }

  function classTokens(node: TestVNode): string[] {
    const cls = node.props?.['class'];
    return typeof cls === 'string' ? cls.split(/\s+/) : [];
  }

  function flexRowWrappers(tree: TestVNode): TestVNode[] {
    return [...walk(tree)].filter((n) => {
      const style = n.props?.style as Record<string, unknown> | undefined;
      return (
        style?.display === 'flex' &&
        style?.flexDirection === 'row' &&
        style?.gap === '6px' &&
        style?.alignItems === 'stretch'
      );
    });
  }

  it('chunks the 8 multipliers into two rack rows of 4 rack-knob cells', () => {
    selectAquarelleTip('wc/round-medium');
    const tree = renderStopped();
    const steppers = [...walk(tree)].filter((n) => n.type === SliderStepper);
    expect(steppers.map((n) => n.props.label)).toEqual([
      'Tip',
      'Aspect',
      'Rotation',
      'SizeCurve',
      'Scatter',
      'Capacity',
      'Grain',
      'Wet round',
    ]);
    for (const stepper of steppers) {
      expect(stepper.props.theme, `${String(stepper.props.label)} rack-knob`).toBe('rack-knob');
      expect(stepper.props.studioBar, 'studioBar leaves the call site').toBeUndefined();
    }
    const rows = flexRowWrappers(tree);
    expect(rows.length, 'two rack rows of four').toBe(2);
    for (const row of rows) {
      expect(
        [...walk(row)].filter((n) => classTokens(n).includes('aquarelle-param-cell')).length,
        'four cells per rack row',
      ).toBe(4);
    }
    const cells = [...walk(tree)].filter((n) => classTokens(n).includes('aquarelle-param-cell'));
    expect(cells.length, '8 rack cells').toBe(8);
    for (const cell of cells) {
      expect(
        [...walk(cell)].filter((n) => n.type === SliderStepper).length,
        'each cell wraps one SliderStepper',
      ).toBe(1);
    }
    const spacers = [...walk(tree)].filter((n) => classTokens(n).includes('aquarelle-param-spacer'));
    expect(spacers.length, '4 + 4 leaves no spacer').toBe(0);
  });

  it('each cell keeps its effective readout in the below slot', () => {
    selectAquarelleTip('wc/round-medium');
    const tree = renderStopped();
    const steppers = [...walk(tree)].filter((n) => n.type === SliderStepper);
    steppers.forEach((stepper, index) => {
      const below = stepper.props.below as TestVNode | undefined;
      expect(below?.props?.['data-testid'], `${RACK_FIELDS[index]} below readout`).toBe(
        `effective-${RACK_FIELDS[index]}`,
      );
    });
  });

  it('no multiplier slider renders as a lone LED ladder row', () => {
    selectAquarelleTip('wc/round-medium');
    const tree = renderStopped();
    const themes = [...walk(tree)]
      .filter((n) => n.type === SliderStepper)
      .map((n) => n.props.theme);
    expect(themes).not.toContain('led-ladder');
  });
});
