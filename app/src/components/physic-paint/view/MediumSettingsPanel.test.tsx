/**
 * quick 261207-hnq — the tool-aware Settings sheet + the Medium (Solid Bristle)
 * tuning panel.
 *
 * Task 1 pins the thinnest vertical slice (RED first):
 *   D-1  the sheet branches on aquarelleActiveTool INSIDE the kept activeModule
 *        guard — 'watercolor' keeps the unchanged BrushResponsePanel,
 *        'brush' mounts the Medium panel as data-module="medium", and
 *        water / pen / lift render neither.
 *   D-5  the Film scale row reads aquarelleSolidTuning and commits through
 *        setAquarelleSolidTuning (clamped, compare-then-write — a same-value
 *        commit never reassigns the signal).
 *
 * Assertion style: scalar predicates so TAP diagnostics stay one-line.
 * Render tests materialize the vnode tree (no DOM environment) and STOP at
 * SliderStepper so the row's own props stay inspectable.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as enginePkg from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import {
  aquarelleActiveTool,
  aquarelleSelectedTipId,
  aquarelleSolidTuning,
  aquarelleTipOffset,
  aquarelleToolOverrides,
  setAquarelleSolidTuning,
} from './aquarelleRecordState';
import { MediumSettingsPanel } from './MediumSettingsPanel';
import { RightPanelSettingsTab } from './RightPanelSettingsTab';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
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

/** The namespace cast tolerates a not-yet-built dist during the RED phase. */
const ENGINE_NS = enginePkg as unknown as {
  DEFAULT_SOLID_TUNING?: Record<string, number>;
  SOLID_TUNING_BANDS?: Record<string, { min: number; max: number; step: number; precision: number }>;
};

const defaults = (): Record<string, number> => ENGINE_NS.DEFAULT_SOLID_TUNING ?? {};
const band = (key: string) => ENGINE_NS.SOLID_TUNING_BANDS?.[key];

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function childrenOf(node: TestVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
}

/**
 * Materialize the tree, executing function components — except the types in
 * `stop`, which stay as vnodes so a test can inspect (or drive) their props.
 */
function materialize(node: unknown, stop: Set<unknown>): unknown {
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

const STOP_AT_SLIDER = new Set<unknown>([SliderStepper]);
/** Task 3: keep section headers as vnodes too, so their `text` stays readable. */
const STOP_AT_SLIDER_AND_HEADER = new Set<unknown>([SliderStepper, RuleSectionHeader]);

function renderTab(): unknown {
  return materialize(RightPanelSettingsTab(), STOP_AT_SLIDER);
}

function nodesOf(tree: unknown): TestVNode[] {
  return tree === null ? [] : [...walk(tree)];
}

function findSlider(tree: unknown, label: string): TestVNode | undefined {
  for (const node of walk(tree)) {
    if (node.type === SliderStepper && node.props.label === label) return node;
  }
  return undefined;
}

beforeEach(() => {
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = null;
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleTipOffset.value = 1;
  setAquarelleSolidTuning({ ...defaults() });
});

describe('the tool-aware Settings sheet (quick 261207-hnq D-1)', () => {
  it('with the brush tool active, mounts the Medium panel in the sheet body', () => {
    aquarelleActiveTool.value = 'brush';
    const nodes = nodesOf(renderTab());
    const wrappers = nodes.filter((n) => n.props?.['data-testid'] === 'right-panel-settings-tab');
    expect(wrappers.length, 'exactly one sheet body').toBe(1);
    expect(wrappers[0]!.props['data-module'], 'the sheet body reports the medium module').toBe('medium');
    expect(
      nodes.some((n) => n.props?.['data-testid'] === 'medium-settings-panel'),
      'the Medium panel mounts',
    ).toBe(true);
  });

  it('with the watercolor tool active, keeps the unchanged BrushResponsePanel', () => {
    aquarelleActiveTool.value = 'watercolor';
    const nodes = nodesOf(renderTab());
    const wrapper = nodes.find((n) => n.props?.['data-testid'] === 'right-panel-settings-tab');
    expect(wrapper?.props['data-module'], 'the watercolor branch keeps its module').toBe('watercolor');
    expect(
      nodes.some((n) => n.props?.['data-testid'] === 'brush-response-panel'),
      'BrushResponsePanel still mounts',
    ).toBe(true);
    expect(
      nodes.some((n) => n.props?.['data-testid'] === 'medium-settings-panel'),
      'the Medium panel stays out of the watercolor branch',
    ).toBe(false);
  });

  it('renders neither panel for the water, pen and lift tools', () => {
    for (const tool of ['water', 'pen', 'lift'] as const) {
      aquarelleActiveTool.value = tool;
      const nodes = nodesOf(renderTab());
      expect(
        nodes.some((n) => n.props?.['data-testid'] === 'right-panel-settings-tab'),
        `no sheet body for ${tool}`,
      ).toBe(false);
      expect(
        nodes.some((n) => n.props?.['data-testid'] === 'medium-settings-panel'),
        `no Medium panel for ${tool}`,
      ).toBe(false);
    }
  });
});

describe('the Medium panel Film scale row — the task-1 tracer (D-2)', () => {
  function filmScaleSlider(): TestVNode {
    aquarelleActiveTool.value = 'brush';
    const tree = renderTab();
    const rows = [...walk(tree)].filter((n) => n.props?.['data-testid'] === 'solid-tuning-filmScale');
    expect(rows.length, 'exactly one Film scale row').toBe(1);
    const slider = findSlider(rows[0], 'Film scale');
    expect(slider, 'the row wraps one SliderStepper').toBeTruthy();
    return slider!;
  }

  it('renders the row with the band table and the signal value', () => {
    const slider = filmScaleSlider();
    expect(slider.props.label).toBe('Film scale');
    expect(slider.props.value, 'the row reads aquarelleSolidTuning').toBe(defaults().filmScale);
    expect(slider.props.min, 'min from SOLID_TUNING_BANDS').toBe(band('filmScale')?.min);
    expect(slider.props.max, 'max from SOLID_TUNING_BANDS').toBe(band('filmScale')?.max);
    expect(slider.props.step, 'step from SOLID_TUNING_BANDS').toBe(band('filmScale')?.step);
    expect(slider.props.precision, 'precision from SOLID_TUNING_BANDS').toBe(band('filmScale')?.precision);
  });

  it('committing through the row onChange writes the clamped value into aquarelleSolidTuning', () => {
    const slider = filmScaleSlider();
    const onChange = slider.props.onChange as (value: number) => void;
    onChange(1.4);
    expect(aquarelleSolidTuning.value.filmScale).toBe(1.4);
    // The app setter clamps to the band, so the row cannot push an out-of-band value.
    onChange(99);
    expect(aquarelleSolidTuning.value.filmScale).toBe(band('filmScale')?.max);
    // The next render reads the committed value back.
    expect(filmScaleSlider().props.value).toBe(band('filmScale')?.max);
  });

  it('a same-value commit leaves the signal object identity unchanged', () => {
    const slider = filmScaleSlider();
    const before = aquarelleSolidTuning.value;
    (slider.props.onChange as (value: number) => void)(defaults().filmScale);
    expect(aquarelleSolidTuning.value, 'a no-op never reassigns the signal').toBe(before);
  });
});

// Keep the direct panel mount honest: the component exists and renders its
// container even when driven outside the tab.
describe('MediumSettingsPanel container', () => {
  it('renders the medium-settings-panel container', () => {
    const nodes = nodesOf(materialize(MediumSettingsPanel(), STOP_AT_SLIDER));
    expect(nodes.some((n) => n.props?.['data-testid'] === 'medium-settings-panel')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Task 3 — the full ten-row layout: three RuleSectionHeader sections, one
// row per scope value, every row band-driven and commit-safe.
// ---------------------------------------------------------------------------

/** The ten scope rows, in panel order (D-3). */
const TUNING_ORDER = [
  'filmScale',
  'reliefUnits',
  'shadeLift',
  'cavity',
  'gloss',
  'alongStretch',
  'alphaLo',
  'alphaHi',
  'paperDepth',
  'bodyGrain',
] as const

const ROW_LABELS: Record<(typeof TUNING_ORDER)[number], string> = {
  filmScale: 'Film scale',
  reliefUnits: 'Relief height',
  shadeLift: 'Shade lift',
  cavity: 'Cavity',
  gloss: 'Gloss',
  alongStretch: 'Along stretch',
  alphaLo: 'Tip alpha low',
  alphaHi: 'Tip alpha high',
  paperDepth: 'Paper depth',
  bodyGrain: 'Body grain',
}

function renderLayout(): unknown {
  aquarelleActiveTool.value = 'brush';
  return materialize(RightPanelSettingsTab(), STOP_AT_SLIDER_AND_HEADER);
}

/** Section headers, tuning rows and the Tip offset row in walk order — the layout skeleton. */
function layoutMarkers(tree: unknown): string[] {
  const markers: string[] = [];
  for (const node of walk(tree)) {
    if (node.type === RuleSectionHeader) markers.push(`section:${String(node.props.text)}`);
    const id = node.props?.['data-testid'];
    if (typeof id === 'string' && (id.startsWith('solid-tuning-') || id === 'tip-offset-row')) {
      markers.push(id);
    }
  }
  return markers;
}

describe('the Medium panel full layout (quick 261207-hnq task 3)', () => {
  it('renders ten tuning rows plus the Tip offset row across three sections — Surface law, Study sampler, Paper terms', () => {
    expect(layoutMarkers(renderLayout())).toEqual([
      'section:Surface law',
      'solid-tuning-filmScale',
      'solid-tuning-reliefUnits',
      'solid-tuning-shadeLift',
      'solid-tuning-cavity',
      'solid-tuning-gloss',
      'section:Study sampler',
      'solid-tuning-alongStretch',
      'solid-tuning-alphaLo',
      'solid-tuning-alphaHi',
      'tip-offset-row',
      'section:Paper terms',
      'solid-tuning-paperDepth',
      'solid-tuning-bodyGrain',
    ]);
  });

  it('every row carries its label and the SOLID_TUNING_BANDS min/max/step/precision', () => {
    const tree = renderLayout();
    for (const key of TUNING_ORDER) {
      const row = [...walk(tree)].find(
        (n) => n.props?.['data-testid'] === `solid-tuning-${key}`,
      );
      expect(row, `${key} row`).toBeTruthy();
      const slider = [...walk(row)].find((n) => n.type === SliderStepper);
      expect(slider, `${key} wraps one SliderStepper`).toBeTruthy();
      const b = band(key);
      expect(slider!.props.label, `${key} label`).toBe(ROW_LABELS[key]);
      expect(slider!.props.min, `${key} min`).toBe(b?.min);
      expect(slider!.props.max, `${key} max`).toBe(b?.max);
      expect(slider!.props.step, `${key} step`).toBe(b?.step);
      expect(slider!.props.precision, `${key} precision`).toBe(b?.precision);
    }
  });

  it('every row commits its clamped value; a same-value commit keeps the signal identity', () => {
    const tree = renderLayout();
    for (const key of TUNING_ORDER) {
      const row = [...walk(tree)].find(
        (n) => n.props?.['data-testid'] === `solid-tuning-${key}`,
      );
      const slider = [...walk(row)].find((n) => n.type === SliderStepper);
      const onChange = slider!.props.onChange as (value: number) => void;
      const b = band(key)!;
      onChange(b.max + 1000);
      expect(aquarelleSolidTuning.value[key], `${key} clamps to its band max`).toBe(b.max);
      const before = aquarelleSolidTuning.value;
      onChange(b.max + 1000);
      expect(aquarelleSolidTuning.value, `${key} same-value commit is a no-op`).toBe(before);
    }
  });
});

// quick 261213-tpo (L5) — the Tip offset row: a dedicated row in the Study
// sampler section, never a TuningRow (tipOffset is not a SolidTuning field).
// It reads and writes the per-response aquarelleTipOffset signal.
describe('quick 261213-tpo — the Tip offset row (L5)', () => {
  function tipOffsetSlider(): TestVNode {
    const tree = renderLayout();
    const rows = [...walk(tree)].filter((n) => n.props?.['data-testid'] === 'tip-offset-row');
    expect(rows.length, 'exactly one Tip offset row').toBe(1);
    const slider = [...walk(rows[0])].find(
      (n) => n.type === SliderStepper && n.props.label === 'Tip offset',
    );
    expect(slider, 'the row wraps one SliderStepper').toBeTruthy();
    return slider!;
  }

  it('carries the 0..16 integer band and the signal value', () => {
    const slider = tipOffsetSlider();
    expect(slider.props.label).toBe('Tip offset');
    expect(slider.props.ariaLabel).toBe('Tip offset');
    expect(slider.props.value, 'the row reads aquarelleTipOffset').toBe(1);
    expect(slider.props.min).toBe(0);
    expect(slider.props.max).toBe(16);
    expect(slider.props.step).toBe(1);
    expect(slider.props.precision).toBe(0);
  });

  it('commits through setAquarelleTipOffset with the 0..16 clamp', () => {
    const slider = tipOffsetSlider();
    const onChange = slider.props.onChange as (value: number) => void;
    onChange(4);
    expect(aquarelleTipOffset.value).toBe(4);
    onChange(99);
    expect(aquarelleTipOffset.value).toBe(16);
    onChange(-3);
    expect(aquarelleTipOffset.value).toBe(0);
    expect(tipOffsetSlider().props.value).toBe(0);
  });
});
