/**
 * quick 261207-hnq — the tool-aware Settings sheet + the Medium (Solid Bristle)
 * tuning panel.
 *
 * Task 1 pins the thinnest vertical slice (RED first):
 *   D-1  the sheet branches on aquarelleActiveTool INSIDE the kept activeModule
 *        guard — 'watercolor' keeps the unchanged BrushResponsePanel,
 *        'brush' mounts the Medium panel as data-module="medium", and
 *        water / pen / lift render neither.
 *   D-5  (quick 261213-tpo L6, superseding the session-signal model) the
 *        tuning rows are DOCUMENT-driven: the passed bag is the state, every
 *        row emits one-field change + commit patches upward, and the view
 *        never writes the session mirror (the Studio owns the one write).
 *
 * Assertion style: scalar predicates so TAP diagnostics stay one-line.
 * Render tests materialize the vnode tree (no DOM environment) and STOP at
 * SliderStepper so the row's own props stay inspectable.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as enginePkg from '@efxlab/efx-watercolor';
import type { SolidTuning } from '@efxlab/efx-watercolor';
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

  it('renders neither panel for the water, blender and lift tools', () => {
    for (const tool of ['water', 'blender', 'lift'] as const) {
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

type TuningProps = {
  solidTuning?: SolidTuning;
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
};

function renderTabWith(props: TuningProps = {}): unknown {
  return materialize(RightPanelSettingsTab(props), STOP_AT_SLIDER);
}

describe('the Medium panel Film scale row — the task-1 tracer (D-2)', () => {
  function filmScaleSlider(props: TuningProps = {}): TestVNode {
    aquarelleActiveTool.value = 'brush';
    const tree = renderTabWith(props);
    const rows = [...walk(tree)].filter((n) => n.props?.['data-testid'] === 'solid-tuning-filmScale');
    expect(rows.length, 'exactly one Film scale row').toBe(1);
    const slider = findSlider(rows[0], 'Film scale');
    expect(slider, 'the row wraps one SliderStepper').toBeTruthy();
    return slider!;
  }

  it('renders the row with the band table and the PASSED document bag', () => {
    const slider = filmScaleSlider({ solidTuning: { ...defaults(), filmScale: 1.4 } as SolidTuning });
    expect(slider.props.label).toBe('Film scale');
    expect(slider.props.value, 'the row reads the passed bag').toBe(1.4);
    expect(slider.props.min, 'min from SOLID_TUNING_BANDS').toBe(band('filmScale')?.min);
    expect(slider.props.max, 'max from SOLID_TUNING_BANDS').toBe(band('filmScale')?.max);
    expect(slider.props.step, 'step from SOLID_TUNING_BANDS').toBe(band('filmScale')?.step);
    expect(slider.props.precision, 'precision from SOLID_TUNING_BANDS').toBe(band('filmScale')?.precision);
  });

  it('with no bag threaded, falls back to the package default', () => {
    const slider = filmScaleSlider();
    expect(slider.props.value, 'the package default is the fallback').toBe(defaults().filmScale);
  });

  it('emits one-field change and commit patches upward; never writes the session mirror', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const before = aquarelleSolidTuning.value;
    const slider = filmScaleSlider({ onSolidTuningChange: onChange, onSolidTuningCommit: onCommit });
    (slider.props.onChange as (value: number) => void)(1.4);
    expect(onChange, 'the change patch is one field').toHaveBeenCalledWith({ filmScale: 1.4 });
    (slider.props.onCommit as (value: number) => void)(1.6);
    expect(onCommit, 'the commit patch is one field').toHaveBeenCalledWith({ filmScale: 1.6 });
    expect(aquarelleSolidTuning.value, 'the view never writes the session mirror').toBe(before);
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
// Task 3 — the full nine-row layout: three RuleSectionHeader sections, one
// row per scope value, every row band-driven and commit-safe.
// ---------------------------------------------------------------------------

/** The nine scope rows, in panel order (D-3 — 261220-gs6 removed Body grain). */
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
}

function renderLayout(props: TuningProps = {}): unknown {
  aquarelleActiveTool.value = 'brush';
  return materialize(RightPanelSettingsTab(props), STOP_AT_SLIDER_AND_HEADER);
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
  it('renders nine tuning rows across three sections — Surface law, Study sampler, Paper terms', () => {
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
      'section:Paper terms',
      'solid-tuning-paperDepth',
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

  it('every row reads the passed bag and emits its one-field change + commit patch', () => {
    // quick 261213-tpo (L6): the rows are document-driven. The panel passes the
    // slider's raw value upward; the Studio's ONE writer clamps to the band
    // (pinned in paintDocumentSolidTuning.test.ts), never the view.
    const bag = { ...defaults(), filmScale: 1.4, cavity: 0.05 } as SolidTuning;
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const before = aquarelleSolidTuning.value;
    const tree = renderLayout({ solidTuning: bag, onSolidTuningChange: onChange, onSolidTuningCommit: onCommit });
    for (const key of TUNING_ORDER) {
      const row = [...walk(tree)].find(
        (n) => n.props?.['data-testid'] === `solid-tuning-${key}`,
      );
      const slider = [...walk(row)].find((n) => n.type === SliderStepper);
      expect(slider!.props.value, `${key} reads the passed bag`).toBe(bag[key]);
      const b = band(key)!;
      (slider!.props.onChange as (value: number) => void)(b.max + 1000);
      expect(onChange, `${key} change patch`).toHaveBeenLastCalledWith({ [key]: b.max + 1000 });
      (slider!.props.onCommit as (value: number) => void)(b.min);
      expect(onCommit, `${key} commit patch`).toHaveBeenLastCalledWith({ [key]: b.min });
    }
    expect(aquarelleSolidTuning.value, 'the view never writes the session mirror').toBe(before);
  });
});

// quick 261213-tpo UAT follow-up: the Tip offset row MOVED out of this
// Settings-sheet panel into the Paint tool tab (its ONE home beside Brush
// size, capped at the working canvas extent) — pinned by the Paint-tab pin
// in PhysicsPaintRightPanel.test.ts.
describe('quick 261213-tpo UAT follow-up — the row moved to the Paint tab', () => {
  it('no longer renders a Tip offset row in the Medium panel', () => {
    const tree = renderLayout();
    const rows = [...walk(tree as TestVNode)].filter(
      (n) => n.props?.['data-testid'] === 'tip-offset-row',
    );
    expect(rows.length, 'no Tip offset row in the Settings sheet').toBe(0);
  });
});

// quick 261231-lng — the shared rack chunk law per section: 4-up rack-knob
// cells, a lone slider takes the full-width LED ladder row.
describe('quick 261231-lng — Medium panel rack chunk law', () => {
  function classTokens(node: TestVNode): string[] {
    const cls = node.props?.['class'];
    return typeof cls === 'string' ? cls.split(/\s+/) : [];
  }

  it('chunks each section independently: Surface law [4] + Gloss lone, Study sampler [3], Paper terms lone', () => {
    const tree = renderLayout();
    const themeOf = (label: string) => findSlider(tree, label)?.props.theme;
    expect(themeOf('Film scale')).toBe('rack-knob');
    expect(themeOf('Relief height')).toBe('rack-knob');
    expect(themeOf('Shade lift')).toBe('rack-knob');
    expect(themeOf('Cavity')).toBe('rack-knob');
    expect(themeOf('Gloss'), 'the fifth row is a lone LED ladder row').toBe('led-ladder');
    expect(themeOf('Along stretch')).toBe('rack-knob');
    expect(themeOf('Tip alpha low')).toBe('rack-knob');
    expect(themeOf('Tip alpha high')).toBe('rack-knob');
    expect(themeOf('Paper depth'), 'a one-field section is a lone LED ladder row').toBe('led-ladder');
  });

  it('renders 7 rack cells and no spacer (the 3-cell Study sampler row justifies); the lone rows stay outside any cell', () => {
    const tree = renderLayout();
    const nodes = [...walk(tree)];
    const cells = nodes.filter((n) => classTokens(n).includes('aquarelle-param-cell'));
    expect(cells.length, '4 Surface law + 3 Study sampler rack cells').toBe(7);
    const spacers = nodes.filter((n) => classTokens(n).includes('aquarelle-param-spacer'));
    // UAT round 1 (artist): the 3-cell Study sampler row justifies — no spacer.
    expect(spacers.length, 'a 3-cell row carries no spacer').toBe(0);
    for (const field of ['filmScale', 'alongStretch']) {
      const row = nodes.find((n) => n.props?.['data-testid'] === `solid-tuning-${field}`);
      expect(row, `${field} row exists`).toBeTruthy();
      expect(
        [...walk(row)].some((n) => classTokens(n).includes('aquarelle-param-cell')),
        `${field} sits in a rack cell`,
      ).toBe(true);
    }
    for (const field of ['gloss', 'paperDepth']) {
      const row = nodes.find((n) => n.props?.['data-testid'] === `solid-tuning-${field}`);
      expect(row, `${field} row exists`).toBeTruthy();
      expect(
        classTokens(row!).includes('aquarelle-param-cell'),
        `${field} lone row carries no cell wrapper`,
      ).toBe(false);
      expect(
        [...walk(row)].some((n) => classTokens(n).includes('aquarelle-param-cell')),
        `${field} has no nested cell wrapper`,
      ).toBe(false);
    }
  });
});
