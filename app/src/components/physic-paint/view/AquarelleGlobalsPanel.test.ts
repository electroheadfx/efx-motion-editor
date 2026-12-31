/**
 * 261017-wmw I-02 — AquarelleGlobalsPanel contract pins.
 *
 * Laws pinned here (one file per visual unit):
 *   Phase 64 (D-01/D-07): the Tool dropdown is the FIRST child row and names
 *   the ACTIVE TOOL; 2026-11-27 (artist's live ruling): it lists the five
 *   tools (Medium, Watercolor, Water, Pen, Eraser) with ONE label, replacing
 *   the old "Medium … Medium" medium row. Below it, the Brush response
 *   dropdown lists the presets the active paint tool exposes — and it is
 *   absent for Water / Pen / Eraser, which own no family
 *   quick 261122-gys: a paint-tool pick binds a preset of the tool's family —
 *   the in-group tip is kept, else the family's last pick, else the group's
 *   first (Medium falls back to Bristle Round)
 *   quick 261121-mtu: the panel renders the six context groups from the ONE
 *   pure selector (`aquarelleParamVisibility.ts`, spec §8), driven by the
 *   active TOOL plus the selected MEDIUM. Default context (Brush + Watercolor)
 *   is seven rows in the order Viscosity, Pigment, Water, Dry speed, Flow,
 *   Bleed, Edges — decision B hides Refill for watercolor, Pickup and
 *   Feather are bristle-only, and the Grain control is a fixed Paint-tab row.
 *   2026-11-27: Emboss is the Medium (acrylic) context's trailing Relief row —
 *   the watercolor context never renders it. quick 261222-vo7 revision (artist
 *   UAT 2026-12-23) adds Edge thickness beside it in the same Relief group.
 *   The old flat playground order is SUPERSEDED by the group order. Post-UAT
 *   2026-11-22: `body` rides the bag and the Reset law but has NO row — the
 *   compositor's alpha is max(pigment-darkness, cover), so Body only reads on
 *   near-white pigments. `wetSeconds` is a medium-record value with NO row.
 *   no Size control (top-bar owns it, Q1a) and no Hand row
 *   quick 261122-gys (supersedes quick 261121-mtu): Reset restores the ACTIVE
 *   MEDIUM RECORD's eighteen keys including `wetSeconds`, through
 *   setAquarelleParam and in ONE selection batch, and never writes size or
 *   lift. The ×100 playground DEFAULT_PARAMS law and the acrylic refill-0
 *   special case are retired — the acrylic 0 lives in its record.
 *   no Brush response chrome in this panel (I-02 puts it in BrushResponsePanel)
 *
 * Assertion style: scalar predicates so TAP diagnostics stay one-line.
 * Render tests materialize the vnode tree (no DOM environment).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effect } from '@preact/signals';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_MEDIUM_ID,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  mediumById,
} from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import type { PhysicPaintSavedBrushResponse } from '../../../types/physicPaint';
import {
  _setBrushResponsesMutationPort,
  replaceSavedBrushResponses,
  resetSavedBrushResponses,
} from '../../../stores/aquarelleBrushResponses';
import {
  AQUARELLE_GLOBAL_KEYS,
  AQUARELLE_PHOTO_TIPS_DEFAULTS,
  DEFAULT_AQUARELLE_PARAMS,
  activeSavedResponseId,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleLastBrushFamilyTipId,
  aquarelleLastTipByGroup,
  aquarelleLiftSize,
  aquarelleLiftTipId,
  aquarelleParams,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleResponseMenuAnchor,
  aquarelleResponseMenuOpen,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolMenuAnchor,
  aquarelleToolMenuOpen,
  aquarelleToolOverrides,
  aquarelleToolSessionMemory,
  aquarelleWorkingHeight,
  aquarellePaintCanonicalFromPx,
  applyAquarelleBrushDefaults,
  applyAquarelleMedium,
  landAquarelleSavedResponse,
  recordAquarelleStroke,
  selectAquarelleTip,
  setAquarelleParam,
  setAquarellePhotoTips,
  setAquarelleResponseMenuOpen,
  setAquarelleSelectedTextureId,
  setAquarelleToolMenuOpen,
} from './aquarelleRecordState';
import {
  aquarelleColorMode,
  aquarelleDabBrushEnabled,
  setAquarelleAutoColorEnabled,
  setAquarelleDabBrushEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoSprayEnabled,
} from './aquarelleAutoColor';
import {
  aquarelleUserResponseDialogDraft,
  aquarelleUserResponseDialogOpen,
  closeAquarelleUserResponseDialog,
} from './AquarelleUserResponseDialog';
import { aquarelleHasWetPaint } from './aquarelleWetPaintGate';
import {
  setAquarelleSelectMode,
  setAquarelleSelectionEditPort,
} from './aquarelleStrokeSelection';
import {
  clearScriptStrokeSelection,
  setScriptStrokeSelection,
} from './scriptStrokeEdition';
import type { ScriptStrokeAppearancePatch } from './strokeSettingsModel';
import { AquarelleGlobalsPanel } from './AquarelleGlobalsPanel';
import { WatercolorModuleSection } from './WatercolorModuleSection';
import { WatercolorTextureStrip } from './WatercolorTextureStrip';
import { SliderStepper } from '../../shared/SliderStepper';

// quick 261230-llr: the prefs bridge is spied so the dab toggle's
// "never persists" law is observable; the signals stay real.
const prefsBridge = vi.hoisted(() => ({
  load: vi.fn<() => Promise<{ enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }>>(),
  save: vi.fn<(prefs: { enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }) => Promise<void>>(),
}));

vi.mock('../../../lib/paintPreferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/paintPreferences')>();
  return {
    ...actual,
    loadAutoColorPreferences: prefsBridge.load,
    saveAutoColorPreferences: prefsBridge.save,
  };
});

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
  return materialize(AquarelleGlobalsPanel()) as TestVNode;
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

/** One-line order assertion: a raw toEqual on arrays dumps a multi-line diff
 *  into the TAP diagnostic and breaks the RED evidence parser. */
function expectGlobalOrder(order: readonly string[]): void {
  expect(order.join('|'), 'the global labels in playground order').toBe(
    GLOBAL_LABELS.join('|'),
  );
}

/** First-seen label names in walk order (playground order pin). */
function collectOrderedLabels(tree: TestVNode): string[] {
  const seen = new Set<string>();
  for (const node of walk(tree)) {
    const label = node.props?.['label'] ?? node.props?.['ariaLabel'] ?? node.props?.['aria-label'];
    if (typeof label === 'string' && !seen.has(label)) seen.add(label);
  }
  return [...seen];
}

/** quick 261121-mtu: the DEFAULT context (Brush tool + Watercolor medium)
 *  row order, from Matrix 2 / spec §8 — the old flat playground order is
 *  superseded by the group order. Decision B hides Refill for watercolor and
 *  Feather is bristle-only (so the Edge group drops entirely here).
 *  Post-UAT 2026-11-22: Body has NO row (kept in the bag and the Reset law). */
// Default context = Brush + Watercolor. rev 3: Pickup is the bristle
// carrier/gather smear only, so the fluid context hides it alongside Refill
// and Feather. 2026-11-27 (artist's live ruling): the Grain control is the
// fixed Paint-tab top row and Emboss is Medium-only, so the watercolor
// context renders seven group rows.
const GLOBAL_LABELS = [
  'Viscosity',
  'Pigment',
  'Water',
  'Dry speed',
  'Flow',
  'Bleed',
  'Edges',
] as const;

/** Display names in the fixed MEDIUM_IDS order (quick 261124-iq9: the acrylic
 *  record is displayed as "Gouache"; the old gouache/pastel/graphite media are
 *  retired). */
/** 2026-11-27: the Tool dropdown's five names, row order (AquarelleToolRow).
 *  quick 261225-hvk: Blender takes the rail Pen's seat after Water (M). */
const TOOL_NAMES = ['Medium', 'Watercolor', 'Water', 'Blender', 'Eraser'] as const;
const TOOL_IDS = ['brush', 'watercolor', 'water', 'blender', 'lift'] as const;
/** The Medium tool's family, in shipped table order. quick 261202-m70: the
 *  acrylic group now holds the seven response presets, Gouache FIRST;
 *  quick 261206-bz1 adds Solid Bristle before the Pen; quick 261214 adds
 *  Solid paint beside it — nine presets. */
const MEDIUM_RESPONSE_NAMES = [
  'Gouache',
  'Acrylic',
  'Impasto soft',
  'Impasto hard',
  'Chalk',
  'Fiber soft',
  'Solid Bristle',
  'Solid paint',
  'Pen 1B',
] as const;

/** quick 261122-gys — Reset restores the ACTIVE MEDIUM RECORD (supersedes
 *  quick 261121-mtu's ×100 playground DEFAULT_PARAMS). This literal is the
 *  Watercolor record in the `mediums.ts` RECORD KEY ORDER: the batch is
 *  compared via JSON.stringify, which is order-sensitive. */
const RESET_EXPECTED = {
  water: 50,
  load: 50,
  flow: 50,
  bleed: 50,
  dry: 50,
  edge: 50,
  granulation: 50,
  viscosity: 0,
  // Post-UAT 2026-11-22: hidden row, still restored by Reset.
  body: 0,
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 50,
  // quick 261225-hvk: the Blender's fixed pair — Reset restores both from
  // the record (50 / 50 in the watercolor record).
  blendStrength: 50,
  dilution: 50,
  // quick 261227-ctf: the Blend paint-mask option resets to ON (100).
  blendIgnoreMask: 100,
  feather: 0,

  // 261119-pod (D-A): the record opens Pickup at 100.
  pickup: 100,
  // Decision B hides the Refill row for watercolor, but the key still
  // resets — 60 comes from the Watercolor record itself.
  refill: 60,
  // quick 261122-gys: no row, but part of the record — Reset restores it.
  wetSeconds: 7,
  // Spec 10: the stroke layer's pair; Reset restores both from the record.
  edgeFade: 0,
  edgeFalloff: 50,
  // quick 261128-r9p: the edge-blur pair — Reset restores both from the
  // record (blur 0 / falloff 50 are the record's own defaults).
  edgeBlur: 0,
  edgeBlurFalloff: 50,
  // Spec 11 re-index (2026-11-27k): Reset restores the pair from the record
  // (20 / 50 is the shipped base look).
  featherNoise: 20,
  featherFalloff: 50,
  // 2026-11-28 (Fibers): the four fiber keys are NOT medium-record keys —
  // Reset appends their declared defaults to the same batch.
  fiberWarp: 100,
  fiberLine: 0,
  fiberCell: 0,
  fiberValue: 0,
} as const;

/** The Acrylic record, same key order — quick 261122-gys: Reset in the
 *  acrylic context restores it whole; Refill 0 comes from the record, with
 *  no acrylic special case in the Reset path. */
const ACRYLIC_RESET_EXPECTED = {
  water: 26,
  load: 100,
  flow: 60,
  bleed: 22,
  dry: 70,
  edge: 65,
  granulation: 25,
  viscosity: 90,
  body: 100,
  // 2026-11-27 (artist's live ruling): the Medium record defaults Emboss to 0.
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 50,
  // quick 261225-hvk: the Blender's fixed pair — 50 / 50 in the acrylic record.
  blendStrength: 50,
  dilution: 50,
  // quick 261227-ctf: the Blend paint-mask option resets to ON (100).
  blendIgnoreMask: 100,
  feather: 85,
  pickup: 100,
  refill: 0,
  wetSeconds: 12,
  edgeFade: 0,
  edgeFalloff: 50,
  // quick 261128-r9p: the acrylic record states the edge-blur pair literally.
  edgeBlur: 0,
  edgeBlurFalloff: 50,
  featherNoise: 20,
  featherFalloff: 50,
  // 2026-11-28 (Fibers): appended by Reset after the record spread.
  fiberWarp: 100,
  fiberLine: 0,
  fiberCell: 0,
  fiberValue: 0,
} as const;

beforeEach(() => {
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleSelectedMediumId.value = DEFAULT_MEDIUM_ID;
  // quick 261121-mtu: the panel's rows are (tool, medium)-driven; the default
  // context these suites describe is the Brush tool.
  aquarelleActiveTool.value = 'brush';
  aquarelleHasWetPaint.value = true;
  aquarelleToolMenuOpen.value = false;
  aquarelleToolMenuAnchor.value = null;
  aquarelleResponseMenuOpen.value = false;
  aquarelleResponseMenuAnchor.value = null;
  // quick 261122-gys: the dropdown binds a preset of the picked group, so the
  // tip and its session memory are part of this suite's fixture.
  aquarelleSelectedTipId.value = null;
  aquarelleLastTipByGroup.value = {};
  aquarelleLastBrushFamilyTipId.value = 'bristle-round';
  // quick 261202-m70: the session memory, the saved-response slot, the
  // texture, the lift selection and the responses store all seed Reset's
  // behaviour — every case starts clean.
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
  activeSavedResponseId.value = null;
  aquarelleSelectedTextureId.value = null;
  aquarelleLiftTipId.value = 'filbert';
  aquarelleLiftSize.value = 12;
  aquarelleWorkingHeight.value = 1080;
  // quick 261230-llr: the independent Dab brush toggle and the three colour
  // modes start clean — the Paint-tab dab group reads the toggle.
  setAquarelleAutoColorEnabled(false);
  setAquarellePhotoSprayEnabled(false);
  setAquarellePhotoRevealEnabled(false);
  setAquarelleDabBrushEnabled(false);
  prefsBridge.save.mockReset();
  aquarellePhotoTips.value = {
    count: 5,
    spread: 0.5,
    sizeJitter: 0.4,
    rotationJitter: 1,
    opacityJitter: 1,
  };
  resetSavedBrushResponses();
  closeAquarelleUserResponseDialog();
});

afterEach(() => {
  _setBrushResponsesMutationPort(null);
  resetSavedBrushResponses();
});

function findTestId(tree: TestVNode, testId: string): TestVNode | undefined {
  return [...walk(tree)].find((node) => node.props?.['data-testid'] === testId);
}

describe('AquarelleGlobalsPanel sliders (I-02)', () => {
  it('renders the ten default-context global slider labels in group order', () => {
    const tree = renderPanel();
    const ordered = collectOrderedLabels(tree).filter((l) =>
      (GLOBAL_LABELS as readonly string[]).includes(l),
    );
    expectGlobalOrder(ordered);
    const labels = collectLabels(tree);
    for (const name of GLOBAL_LABELS) {
      expect(labels.some((l) => l === name), `missing global label ${name}`).toBe(true);
    }
  });

  it('never renders a local size/scale control or a Hand row', () => {
    const tree = renderPanel();
    const text = textContent(tree);
    const labels = collectLabels(tree);
    expect(labels.some((l) => /^size$/i.test(l)), 'found a Size label').toBe(false);
    expect(labels.some((l) => /^scale$/i.test(l)), 'found a Scale label').toBe(false);
    expect(labels.some((l) => /^hand$/i.test(l)), 'found a Hand label').toBe(false);
    expect(/\bsize\b/i.test(text), 'found size text in panel').toBe(false);
  });

  it('renders value-only Tool and Brush response faces, with no Tip multiplier chrome', () => {
    const tree = renderPanel();
    const text = textContent(tree);
    // 2026-11-27: the panel now owns the response picker; the retired
    // BrushResponsePanel instruction never comes back. quick 261130-i74: the
    // triggers show the CURRENT VALUE alone — the control names ride the
    // aria-labels, never the rendered text.
    const labels = collectLabels(tree);
    expect(labels, 'the response control name rides the aria-label').toContain('Brush response');
    expect(text, 'no visible Brush response label').not.toContain('Brush response');
    expect(labels, 'the tool control name rides the aria-label').toContain('Tool');
    expect(text).not.toContain('Select a brush to edit response');
    const toolTrigger = findTestId(tree, 'aquarelle-tool-trigger');
    expect(toolTrigger, 'the tool trigger must render').toBeTruthy();
    expect(textContent(toolTrigger).trim(), 'the tool face is the value alone').toBe('Medium');
    expect(toolTrigger!.props?.['aria-label']).toBe('Tool');
    const responseTrigger = findTestId(tree, 'aquarelle-response-trigger');
    expect(responseTrigger, 'the response trigger must render').toBeTruthy();
    expect(textContent(responseTrigger).trim(), 'the response face is the value alone').toBe(
      'Gouache',
    );
    expect(responseTrigger!.props?.['aria-label']).toBe('Brush response');
    expect(labels.some((l) => l === 'Tip'), 'Tip multiplier leaked in').toBe(false);
  });

  it('dresses both triggers as dropdowns — trailing chevron, shared select class', () => {
    const tree = renderPanel();
    for (const testId of ['aquarelle-tool-trigger', 'aquarelle-response-trigger']) {
      const trigger = findTestId(tree, testId);
      expect(trigger, `${testId} must render`).toBeTruthy();
      expect(
        String(trigger!.props?.class ?? '').split(/\s+/),
        `${testId} carries the dropdown chrome`,
      ).toContain('aquarelle-select-trigger');
      const chevron = (trigger!.props?.children as TestVNode[]).find(
        (child) => typeof child?.type === 'function',
      );
      expect(chevron, `${testId} trails a chevron icon`).toBeTruthy();
    }
    const css = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css'),
      'utf8',
    );
    expect(css, 'the dropdown chrome rule ships').toContain(
      '.physics-paint-text-button.aquarelle-select-trigger {',
    );
  });
});

describe('AquarelleGlobalsPanel Reset (I-02 / T-261017-WMW-01)', () => {
  it('renders a Reset control first, above the Tool dropdown', () => {
    const tree = renderPanel();
    const buttons = [...walk(tree)].filter((n) => n.type === 'button');
    const reset = buttons.find((b) => b.props?.['data-testid'] === 'aquarelle-params-reset');
    expect(reset, 'Reset control must render').toBeTruthy();
    expect(textContent(reset).trim()).toBe('Reset');
    expect(
      textContent(tree).indexOf('Reset'),
      'Reset leads the tab content',
    ).toBeLessThan(textContent(tree).indexOf('Viscosity'));
    expect(
      textContent(tree).indexOf('Reset'),
      'Reset precedes the dropdown',
    ).toBeLessThan(textContent(tree).indexOf('Medium'));
  });

  // quick 261130-i74: Reset takes the Studio's pressed-orange fill + glow while
  // held (pure CSS :active) and returns to the resting text-button chrome on
  // release. The rule rides the canvas action stack's shipped recipe.
  it('carries the pressed-orange Reset rule (quick 261130-i74)', () => {
    const tree = renderPanel();
    const reset = findTestId(tree, 'aquarelle-params-reset');
    expect(reset, 'Reset control must render').toBeTruthy();
    const classes = String(reset!.props.class ?? '').split(/\s+/);
    expect(classes, 'keeps the shared text-button chrome').toContain('physics-paint-text-button');
    expect(classes, 'carries the pressed-state hook').toContain('aquarelle-params-reset');
    const styles = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css'),
      'utf8',
    );
    const selector = '.physics-paint-text-button.aquarelle-params-reset:active:not(:disabled) {';
    const start = styles.indexOf(selector);
    expect(start, 'the pressed Reset rule must exist').toBeGreaterThanOrEqual(0);
    const body = styles.slice(styles.indexOf('{', start) + 1, styles.indexOf('}', start));
    expect(body).toContain('background: #f59e0b');
    expect(body).toContain('rgba(245, 158, 11, 0.55)');
  });

  it('Reset restores the active medium record through setAquarelleParam and never writes size or lift', () => {
    setAquarelleParam('size', 77);
    setAquarelleParam('water', 1);
    setAquarelleParam('load', 2);
    setAquarelleParam('flow', 3);
    setAquarelleParam('bleed', 4);
    setAquarelleParam('edge', 5);
    setAquarelleParam('granulation', 6);
    setAquarelleParam('dry', 7);
    setAquarelleParam('viscosity', 55);
    setAquarelleParam('body', 55);
    setAquarelleParam('feather', 55);
    setAquarelleParam('pickup', 55);
    setAquarelleParam('refill', 55);
    setAquarelleParam('emboss', 55);
    setAquarelleParam('reliefReplace', 55);
    setAquarelleParam('reliefEdge', 55);
    setAquarelleParam('reliefPressure', 55);
    setAquarelleParam('wetSeconds', 21);
    setAquarelleParam('edgeFade', 55);
    setAquarelleParam('edgeFalloff', 5);
    setAquarelleParam('edgeBlur', 55);
    setAquarelleParam('edgeBlurFalloff', 5);
    setAquarelleParam('featherNoise', 55);
    setAquarelleParam('featherFalloff', 5);
    setAquarelleParam('lift', 33);

    const tree = renderPanel();
    const reset = [...walk(tree)].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render').toBeTruthy();
    const onClick = (reset!.props as { onClick?: () => void }).onClick;
    expect(typeof onClick, 'Reset must be clickable').toBe('function');
    onClick!();

    const params = aquarelleParams.value;
    expect(params.water, 'water → the watercolor record').toBe(RESET_EXPECTED.water);
    expect(params.load, 'load → the record').toBe(RESET_EXPECTED.load);
    expect(params.flow, 'flow → the record').toBe(RESET_EXPECTED.flow);
    expect(params.bleed, 'bleed → the record').toBe(RESET_EXPECTED.bleed);
    expect(params.edge, 'edge → the record').toBe(RESET_EXPECTED.edge);
    expect(params.granulation, 'granulation → the record').toBe(RESET_EXPECTED.granulation);
    expect(params.dry, 'dry → the record').toBe(RESET_EXPECTED.dry);
    expect(params.viscosity, 'viscosity → the record').toBe(RESET_EXPECTED.viscosity);
    expect(params.body, 'body → the record (hidden row)').toBe(RESET_EXPECTED.body);
    expect(params.feather, 'feather → the record').toBe(RESET_EXPECTED.feather);
    expect(params.pickup, 'pickup → the record').toBe(RESET_EXPECTED.pickup);
    // quick 261122-gys: the Refill ROW is hidden for watercolor, but the key
    // resets with the record — hidden is exposure, never storage.
    expect(params.refill, 'refill → 60 (the record, hidden row)').toBe(RESET_EXPECTED.refill);
    expect(params.emboss, 'emboss → the record').toBe(RESET_EXPECTED.emboss);
    expect(params.reliefReplace, 'reliefReplace → the record').toBe(RESET_EXPECTED.reliefReplace);
    expect(params.reliefEdge, 'reliefEdge → the record').toBe(RESET_EXPECTED.reliefEdge);
    expect(params.reliefPressure, 'reliefPressure → the record').toBe(RESET_EXPECTED.reliefPressure);
    // T-261017-WMW-01: Reset must never write size (top-bar Brush size owns it)
    // and never touches the eraser strength. quick 261122-gys: `wetSeconds`
    // has no row but IS part of the record — Reset restores it (7 here; the
    // retired ×100 law would have corrupted it to 2100).
    expect(params.size, 'size is untouched by Reset').toBe(77);
    expect(params.lift, 'lift is untouched by Reset').toBe(33);
    expect(params.wetSeconds, 'wetSeconds → the record value').toBe(RESET_EXPECTED.wetSeconds);
    expect(params.edgeFade, 'edgeFade → the record').toBe(RESET_EXPECTED.edgeFade);
    expect(params.edgeFalloff, 'edgeFalloff → the record').toBe(RESET_EXPECTED.edgeFalloff);
    expect(params.edgeBlur, 'edgeBlur → the record').toBe(RESET_EXPECTED.edgeBlur);
    expect(params.edgeBlurFalloff, 'edgeBlurFalloff → the record').toBe(
      RESET_EXPECTED.edgeBlurFalloff,
    );
    expect(params.featherNoise, 'featherNoise → the record').toBe(RESET_EXPECTED.featherNoise);
    expect(params.featherFalloff, 'featherFalloff → the record').toBe(
      RESET_EXPECTED.featherFalloff,
    );
  });

  // 261119-pod (D-A): Pickup opens at 100 and Reset restores it. quick
  // 261122-gys: Reset is RECORD-driven — the Watercolor record states pickup
  // 100, the canonical value the reference declares (§6).
  it('opens Pickup at 100 and resets it to 100 (D-A)', () => {
    expect(DEFAULT_AQUARELLE_PARAMS.pickup).toBe(100);
    setAquarelleParam('pickup', 55);
    const tree = renderPanel();
    const reset = [...walk(tree)].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render').toBeTruthy();
    const onClick = (reset!.props as { onClick?: () => void }).onClick;
    expect(typeof onClick, 'Reset must be clickable').toBe('function');
    onClick!();
    expect(aquarelleParams.value.pickup, 'pickup → 100').toBe(100);
  });
});

// quick 261202-m70 — the Save dialog and the memory-aware Reset law.
describe('Save user setting and the memory-aware Reset (quick 261202-m70)', () => {
  const SAVED: PhysicPaintSavedBrushResponse = {
    id: 'resp-12345678-abcd',
    tool: 'brush',
    name: 'My Gouache',
    sizePx: 150,
    params: { granulation: 44, load: 60 },
    textureId: 'wc/default-wootha-017',
  };

  function pressReset(): void {
    (findTestId(renderPanel(), 'aquarelle-params-reset')!.props?.['onClick'] as () => void)();
  }

  it('renders Save beside Reset for every saved-response tool and never for the Eraser', () => {
    const tree = renderPanel();
    const row = findTestId(tree, 'aquarelle-reset-save-row');
    expect(row, 'the Reset/Save row must render').toBeTruthy();
    const save = findTestId(tree, 'paint-tab-save-user-setting');
    expect(save, 'Save renders for the Medium tool').toBeTruthy();
    expect(textContent(save)).toContain('Save user setting');
    const resetIndex = [...walk(row!)].findIndex(
      (n) => n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    const saveIndex = [...walk(row!)].findIndex(
      (n) => n.props?.['data-testid'] === 'paint-tab-save-user-setting',
    );
    expect(resetIndex, 'Reset still leads the row').toBeLessThan(saveIndex);

    aquarelleActiveTool.value = 'lift';
    expect(
      findTestId(renderPanel(), 'paint-tab-save-user-setting'),
      'the Eraser renders no Save',
    ).toBeUndefined();
  });

  it('opens the dialog with a prefilled name and saves nothing on open', () => {
    const mutations: unknown[] = [];
    _setBrushResponsesMutationPort(async (mutation) => {
      mutations.push(mutation);
      return { ok: true };
    });
    (findTestId(renderPanel(), 'paint-tab-save-user-setting')!.props?.['onClick'] as () => void)();
    expect(aquarelleUserResponseDialogOpen.value).toBe(true);
    expect(aquarelleUserResponseDialogDraft.value).toBe('Gouache copy');
    expect(findTestId(renderPanel(), 'brush-response-save-dialog'), 'the dialog renders').toBeTruthy();
    expect(mutations, 'opening never saves').toHaveLength(0);
  });

  it('Reset restores the active bag\'s texture binding through setAquarelleSelectedTextureId', () => {
    aquarelleSelectedMediumId.value = 'acrylic';
    aquarelleSelectedTipId.value = 'bristle-fiber-soft';
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-fiber-soft');
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-brush-018');
    setAquarelleSelectedTextureId('wc/default-wootha-006');

    pressReset();
    expect(
      aquarelleSelectedTextureId.value,
      'the bag binding wins over the live pick',
    ).toBe('wc/default-brush-018');
  });

  it('a bagless preset\'s Reset leaves the texture untouched', () => {
    aquarelleSelectedMediumId.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    applyAquarelleMedium('watercolor');
    setAquarelleSelectedTextureId('wc/default-wootha-006');

    pressReset();
    expect(aquarelleSelectedTextureId.value, 'a bagless preset names no texture').toBe(
      'wc/default-wootha-006',
    );
  });

  it('Reset after a landed saved response restores THAT snapshot, not the preset bag', () => {
    replaceSavedBrushResponses([SAVED]);
    landAquarelleSavedResponse(SAVED);
    pressReset();
    expect(aquarelleParams.value.granulation, 'the snapshot').toBe(44);
    expect(aquarelleParams.value.load).toBe(60);
    expect(aquarelleParams.value.size).toBeCloseTo(
      aquarellePaintCanonicalFromPx(SAVED.sizePx),
      10,
    );
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-017');
    // The acrylic record supplies what the snapshot does not name; the Gouache
    // bag's dry 30 / pickup 85 never win here.
    expect(aquarelleParams.value.dry).toBe(70);
    expect(aquarelleParams.value.pickup).toBe(100);
  });

  it('a dangling saved id resolves to the preset bag', () => {
    replaceSavedBrushResponses([SAVED]);
    landAquarelleSavedResponse(SAVED);
    // The entry is deleted: the id survives in the module signal but the store
    // no longer lists it, so the panel resolves null and the bag wins.
    replaceSavedBrushResponses([]);
    aquarelleSelectedTipId.value = 'bristle-round';
    pressReset();
    expect(aquarelleParams.value.granulation, 'the bag, not the dangling snapshot').toBe(30);
    expect(aquarelleParams.value.dry).toBe(30);
    expect(aquarelleSelectedTextureId.value).toBeNull();
  });

  it('quick 261230-mz4: Reset turns the Dab brush OFF and lands the five photo-tips defaults', () => {
    // The dab group is visible on Medium + bristle-round (tool 'brush').
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({ count: 7, spread: 0.25 });
    expect(aquarelleDabBrushEnabled.value).toBe(true);
    expect(aquarellePhotoTips.value.count).toBe(7);

    pressReset();

    expect(aquarelleDabBrushEnabled.value, 'Reset turns the dab toggle OFF').toBe(false);
    expect(aquarellePhotoTips.value, 'Reset lands the five defaults').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
    const tree = renderPanel();
    const toggle = findTestId(tree, 'aquarelle-dab-brush-toggle');
    expect(toggle, 'the dab group renders on bristle-round').toBeTruthy();
    expect(toggle!.props?.['aria-checked'], 'the re-render shows the toggle OFF').toBe('false');
    // The raw vnode tree carries the GlobalSlider props (value/disabled).
    const group = [...walk(AquarelleGlobalsPanel())].find(
      (node) => node.props?.['data-testid'] === 'aquarelle-param-group-dabBrush',
    );
    expect(group, 'the dab group vnode').toBeTruthy();
    const sliders = [...walk(group)].filter(
      (node) =>
        typeof node.props?.['value'] === 'number'
        && typeof node.props?.['onChange'] === 'function',
    );
    // UAT round 1 (artist): the five sliders hide while the toggle is OFF.
    expect(sliders, 'the five dab sliders hide while OFF').toHaveLength(0);
  });
});

// Phase 64 (D-01/D-03/D-07) — the medium dropdown leads the Paint tab.
describe('Phase 64 tool + response dropdowns', () => {
  it('leads the panel with Reset, then ONE Tool/response row of two equal columns', () => {
    const tree = renderPanel();
    const root = findTestId(tree, 'aquarelle-globals-panel');
    expect(root, 'panel root must render').toBeTruthy();
    // 2026-11-27 (artist's live ruling): Reset opens the tab. quick
    // 261130-i74: the Tool and Brush response triggers share ONE row of two
    // equal columns; the response wrapper lives INSIDE the tool row.
    // quick 261202-m70: the Reset/Save row leads — Reset first, Save beside
    // it, then the one Tool/response row.
    const children = childrenOf(root!) as TestVNode[];
    expect(children[0]?.props?.['data-testid'], 'the Reset/Save row is first').toBe(
      'aquarelle-reset-save-row',
    );
    const resetSaveRow = children[0]!;
    expect(findTestId(resetSaveRow, 'aquarelle-params-reset'), 'Reset leads the row').toBeTruthy();
    expect(
      findTestId(resetSaveRow, 'paint-tab-save-user-setting'),
      'Save sits beside Reset',
    ).toBeTruthy();
    expect(children[1]?.props?.['data-testid'], 'the one Tool/response row follows').toBe(
      'aquarelle-tool-row',
    );
    const row = children[1]!;
    const rowStyle = (row.props.style ?? {}) as Record<string, unknown>;
    expect(rowStyle.flexDirection, 'the row lays out horizontally').toBe('row');
    expect(rowStyle.gap).toBe('8px');

    const trigger = findTestId(row, 'aquarelle-tool-trigger');
    expect(trigger, 'the Tool trigger lives inside the one row').toBeTruthy();
    const responseRow = findTestId(row, 'aquarelle-response-row');
    expect(responseRow, 'the response wrapper lives inside the one row').toBeTruthy();
    // Equal columns: the tool trigger and the response wrapper each take one
    // half of the row.
    const triggerStyle = (trigger!.props.style ?? {}) as Record<string, unknown>;
    expect(triggerStyle.flex, 'the tool column takes half the row').toBe('1 1 0');
    expect(triggerStyle.minWidth).toBe(0);
    const responseRowStyle = (responseRow!.props.style ?? {}) as Record<string, unknown>;
    expect(responseRowStyle.flex, 'the response column takes the other half').toBe('1 1 0');
    expect(responseRowStyle.minWidth).toBe(0);
    expect(
      children[2]?.props?.['data-testid'],
      'no standalone response row sibling',
    ).not.toBe('aquarelle-response-row');

    const triggerText = textContent(trigger).trim();
    expect(triggerText, 'the tool face is the active tool alone').toBe('Medium');
    expect((triggerText.match(/Medium/g) ?? []), 'no duplicated value label').toHaveLength(1);
    const responseTrigger = findTestId(tree, 'aquarelle-response-trigger');
    expect(responseTrigger, 'the response trigger must render').toBeTruthy();
    expect(textContent(responseTrigger), 'the response face names the brush').toContain(
      'Gouache',
    );
  });

  it('renders the seven default-context rows below the dropdown in Matrix 2 order', () => {
    const tree = renderPanel();
    const sliders = [...walk(tree)].filter(
      (node) => node.props?.['data-testid'] === 'slider-stepper',
    );
    // Seven context rows + the tab's fixed Grain row.
    expect(sliders, 'the seven group rows plus Grain').toHaveLength(GLOBAL_LABELS.length + 1);
    expect(GLOBAL_LABELS).toHaveLength(7);
    const ordered = collectOrderedLabels(tree).filter((label) =>
      (GLOBAL_LABELS as readonly string[]).includes(label),
    );
    expectGlobalOrder(ordered);
    expect(ordered).toHaveLength(7);
    // quick 261121-mtu: decision B hides Refill for watercolor, rev 3 hides
    // Blend (the pickup key, bristle-program-only), and Feather is
    // bristle-only. None of the three may appear in the default context.
    expect(ordered).not.toContain('Refill');
    expect(ordered).not.toContain('Blend');
    expect(ordered).not.toContain('Feather');
    const index = (label: string) => ordered.indexOf(label);
    expect(index('Viscosity'), 'Viscosity leads the Medium group').toBe(0);
    expect(index('Pigment'), 'Pigment opens Paint & reservoir').toBe(1);
    expect(index('Water'), 'Water opens Drying').toBe(2);
    expect(index('Dry speed'), 'Dry speed follows Water').toBe(3);
    expect(index('Flow'), 'Flow opens Watercolor only').toBe(4);
    expect(ordered).not.toContain('Emboss');
  });

  it('renders the non-empty group headings in the fixed order', () => {
    const tree = renderPanel();
    const groups = [...walk(tree)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('aquarelle-param-group-');
    });
    // Default context (Brush + Watercolor): the Noise group is EMPTY (Feather
    // and the noise pair are bristle-only, so the heading drops) and the
    // Eraser group never renders outside the Eraser.
    expect(groups.map((group) => group.props?.['data-testid']).join('|')).toBe(
      'aquarelle-param-group-medium|aquarelle-param-group-paint|aquarelle-param-group-drying|aquarelle-param-group-watercolor',
    );
    const headings = ['Medium', 'Paint & reservoir', 'Drying', 'Watercolor only'];
    const texts = groups.map((group) => textContent(group));
    for (let i = 0; i < headings.length; i += 1) {
      expect(texts[i]!.startsWith(headings[i]!), `heading ${headings[i]}`).toBe(true);
    }
  });

  it('renders no Body row: the key stays in the bag, the panel drops the row', () => {
    const tree = renderPanel();
    const labels = collectLabels(tree);
    expect(labels.some((label) => label === 'Body'), 'found a Body row').toBe(false);
    // The recorded key itself is untouched — the medium records and replay
    // still carry it.
    expect(AQUARELLE_GLOBAL_KEYS).toContain('body');
  });

  it('never renders a wetSeconds row: it is seconds, not a 0..100 global', () => {
    const tree = renderPanel();
    const labels = collectLabels(tree);
    expect(labels.some((label) => /wet/i.test(label)), 'found a wet row').toBe(false);
    const sliders = [...walk(tree)].filter(
      (node) => node.props?.['data-testid'] === 'slider-stepper',
    );
    const sliderLabels = sliders.map((node) => node.props?.['label']);
    expect(sliderLabels).not.toContain('wetSeconds');
    expect(sliderLabels).not.toContain('Wet seconds');
    expect(sliderLabels).not.toContain('Wet Seconds');
    // 2026-11-27: seven group rows + the fixed Grain row in the default context.
    expect(sliderLabels).toHaveLength(8);
  });

  it('moves the canonical viscosity key through the one seam on change and release', () => {
    // The RAW vnode tree keeps GlobalSlider's own props (materialize invokes
    // the function component), so the row's onChange/onCommit are reachable.
    const row = [...walk(AquarelleGlobalsPanel())].find(
      (node) => node.props?.['label'] === 'Viscosity' && typeof node.props?.['onChange'] === 'function',
    );
    expect(row, 'the Viscosity row must render').toBeTruthy();
    (row!.props['onChange'] as (value: number) => void)(42);
    expect(aquarelleParams.value.viscosity, 'Viscosity writes the canonical key').toBe(42);
    expect(typeof row!.props['onCommit'], 'the release path is wired like every row').toBe(
      'function',
    );
  });

  // 2026-11-27 (artist's live ruling): the slider is OPACITY — 100 = opaque,
  // the default — while the canonical `edgeFade` key keeps the shipped
  // TRANSPARENCY semantics (0 = opaque), so existing strokes and their replay
  // are untouched. The row inverts for display and maps back on change.
  it('renders the Opacity row inverted and stores transparency on change', () => {
    applyAquarelleMedium('acrylic');
    // quick 261231-lng: Opacity is a top-rack descriptor rendered as an inline
    // SliderStepper vnode (no GlobalSlider wrapper) — its props carry the
    // DISPLAYED value and the inverted callbacks directly.
    const slider = (): TestVNode => {
      const row = [...walk(AquarelleGlobalsPanel())].find(
        (node) =>
          node.type === SliderStepper &&
          node.props?.['label'] === 'Opacity' &&
          typeof node.props?.['onChange'] === 'function',
      );
      expect(row, 'the Opacity row must render').toBeTruthy();
      return row!;
    };
    expect(aquarelleParams.value.edgeFade, 'the record default is transparency 0').toBe(0);
    expect(slider().props['value'], 'the default displays as opacity 100').toBe(100);
    (slider().props['onChange'] as (value: number) => void)(25);
    expect(aquarelleParams.value.edgeFade, 'opacity 25 stores transparency 75').toBe(75);
    expect(slider().props['value'], 'the slider now reads opacity 25').toBe(25);
    // The release path rides the same toStored wrapper (it commits the
    // selection, not the param store, so its effect is observed elsewhere).
    expect(typeof slider().props['onCommit'], 'the inverted release path is wired').toBe(
      'function',
    );
  });

  it('renders no menu until the popover state opens', () => {
    const tree = renderPanel();
    expect(findTestId(tree, 'aquarelle-tool-menu')).toBeUndefined();
    expect(findTestId(tree, 'aquarelle-response-menu')).toBeUndefined();
  });

  it('lists the five tools in row order and marks the active one', () => {
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const tree = renderPanel();
    const menu = findTestId(tree, 'aquarelle-tool-menu');
    expect(menu, 'an open popover must render').toBeTruthy();
    expect(menu!.props?.['role']).toBe('menu');
    expect(menu!.props?.['aria-label']).toBe('Tool');
    const items = [...walk(menu!)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('aquarelle-tool-item-');
    });
    expect(items, 'one item per tool').toHaveLength(TOOL_NAMES.length);
    expect(items.map((item) => textContent(item).trim())).toEqual([...TOOL_NAMES]);
    expect(
      items.map((item) =>
        String(item.props?.['data-testid']).replace('aquarelle-tool-item-', ''),
      ),
      'the ids follow the row order',
    ).toEqual([...TOOL_IDS]);
    expect(items.map((item) => item.props?.['aria-checked'])).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    const active = items.filter((item) => String(item.props?.['class'] ?? '').includes('active'));
    expect(active, 'exactly one active row').toHaveLength(1);
  });

  it('opens from the trigger with the row anchor and closes on a second press', () => {
    const trigger = findTestId(renderPanel(), 'aquarelle-tool-trigger');
    expect(trigger, 'the trigger must render').toBeTruthy();
    (trigger!.props?.['onClick'] as (event: unknown) => void)({
      currentTarget: { getBoundingClientRect: () => ({ left: 24, bottom: 96 }) },
    });
    expect(aquarelleToolMenuOpen.value).toBe(true);
    expect(aquarelleToolMenuAnchor.value).toEqual({ left: 24, top: 102 });
    const reopened = findTestId(renderPanel(), 'aquarelle-tool-trigger');
    (reopened!.props?.['onClick'] as (event?: unknown) => void)();
    expect(aquarelleToolMenuOpen.value).toBe(false);
  });

  it('picking Medium applies the acrylic record and closes the menu', () => {
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedMediumId.value = 'watercolor';
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-brush');
    expect(item, 'the Medium item must render').toBeTruthy();
    (item!.props?.['onClick'] as () => void)();
    // D-25 retuned the acrylic record: water 26 (was 8 before the retune).
    expect(aquarelleParams.value.water, 'acrylic water').toBe(26);
    expect(aquarelleParams.value.body, 'acrylic body').toBe(100);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(aquarelleActiveTool.value).toBe('brush');
    expect(aquarelleToolMenuOpen.value).toBe(false);
  });

  it('re-picking the active Medium tool restores a drifted record', () => {
    // The seam writes nothing here (same tool, same group, agreeing label);
    // the restore is the pick law quick 261122-gys still guarantees.
    aquarelleSelectedMediumId.value = 'acrylic';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleParam('water', 91);
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-brush');
    (item!.props?.['onClick'] as () => void)();
    expect(aquarelleParams.value.water, 'the acrylic record lands back').toBe(26);
    expect(aquarelleParams.value.load).toBe(100);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
  });

  // quick 261122-gys — a paint-tool pick binds a preset of the tool's family,
  // so the label, the panel rows and the brush can never disagree.
  it('a pick of Medium selects Gouache and the acrylic record', () => {
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedMediumId.value = 'watercolor';
    selectAquarelleTip('round');
    applyAquarelleMedium('watercolor');
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-brush');
    (item!.props?.['onClick'] as () => void)();
    expect(aquarelleSelectedTipId.value, 'the Medium landing brush').toBe('bristle-round');
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(aquarelleParams.value.body).toBe(100);
    // quick 261202-m70: the Gouache bag lands LAST — dry 30 (not the
    // record's 70), pickup 15, granulation 30, emboss 1. The bag names no
    // feather, so feather stays the record's 85.
    expect(aquarelleParams.value.feather).toBe(85);
    expect(aquarelleParams.value.dry).toBe(30);
    expect(aquarelleParams.value.pickup).toBe(15);
    expect(aquarelleParams.value.granulation).toBe(30);
    expect(aquarelleParams.value.emboss).toBe(1);
    expect(aquarelleParams.value.viscosity).toBe(90);
    expect(aquarelleParams.value.water).toBe(26);
    expect(aquarelleParams.value.wetSeconds).toBe(12);
  });

  it('a pick of Watercolor keeps an in-group tip (detail)', () => {
    selectAquarelleTip('detail');
    aquarelleSelectedMediumId.value = 'acrylic';
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-watercolor');
    (item!.props?.['onClick'] as () => void)();
    expect(aquarelleSelectedTipId.value, 'the in-group tip is kept').toBe('detail');
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
  });

  it('a first-ever pick of Watercolor lands on Round', () => {
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-watercolor');
    (item!.props?.['onClick'] as () => void)();
    expect(aquarelleSelectedTipId.value, 'the watercolor family default').toBe('round');
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
  });

  it('greys the Water item while the sheet is dry and refuses the pick', () => {
    aquarelleHasWetPaint.value = false;
    setAquarelleToolMenuOpen(true, { left: 20, top: 200 });
    const item = findTestId(renderPanel(), 'aquarelle-tool-item-water');
    expect(item, 'the Water item must render').toBeTruthy();
    expect(item!.props?.['disabled'], 'Water is gated on standing water').toBe(true);
    (item!.props?.['onClick'] as () => void)();
    expect(aquarelleActiveTool.value, 'the dry-sheet pick is refused').toBe('brush');
  });

  it('draws no edited marker after a manual global tweak', () => {
    setAquarelleParam('water', 91);
    expect(/\bedited\b/i.test(textContent(renderPanel())), 'no edited marker').toBe(false);
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
  });

  it('source pins: captured close listeners, Escape, signals only', () => {
    const body = stripComments(
      readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'AquarelleGlobalsPanel.tsx'), 'utf8'),
    );
    expect(body).toContain("window.addEventListener('pointerdown', onPointerDown, true);");
    expect(body).toContain("window.addEventListener('keydown', onKeyDown, true);");
    expect(body).toContain("window.removeEventListener('pointerdown', onPointerDown, true);");
    expect(body).toContain("window.removeEventListener('keydown', onKeyDown, true);");
    expect(body).toContain("event.key !== 'Escape'");
    expect(body).toContain('event.preventDefault();');
    expect(body).toContain('event.stopPropagation();');
    expect(body).toContain('}, [toolMenuOpen, responseMenuOpen]);');
    expect(body, 'signals only — never useState').not.toContain('useState');
    expect(body).toContain('data-aquarelle-popover-trigger');
    // quick 261122-gys stays true through the re-pick branch: the panel binds
    // a preset of the tool's family through the ONE store handler, and never
    // calls the record applier itself.
    expect(body).toContain('pickAquarelleMedium(brushGroupsForTool(id)[0]!);');
    expect(body, 'the panel never calls the record applier itself').not.toContain(
      'applyAquarelleMedium(',
    );
    expect(body.split('AQUARELLE_TOOL_ORDER.map(').length - 1, 'one tool item list').toBe(1);
    expect(body.split('toolResponses.map(').length - 1, 'one response item list').toBe(1);
    expect(body).toContain('role="menuitemradio"');
    expect(body).toContain('aria-checked={active}');
    expect(body).toContain('data-testid="aquarelle-tool-menu"');
    expect(body).toContain('data-testid="aquarelle-response-menu"');
  });
});

describe('Brush response dropdown (2026-11-27)', () => {
  it('lists the Medium family in table order and marks the shown response', () => {
    setAquarelleResponseMenuOpen(true, { left: 20, top: 240 });
    const tree = renderPanel();
    const menu = findTestId(tree, 'aquarelle-response-menu');
    expect(menu, 'an open response popover must render').toBeTruthy();
    expect(menu!.props?.['role']).toBe('menu');
    expect(menu!.props?.['aria-label']).toBe('Brush response');
    const items = [...walk(menu!)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('aquarelle-response-item-');
    });
    expect(items, 'one item per Medium response').toHaveLength(MEDIUM_RESPONSE_NAMES.length);
    expect(items.map((item) => textContent(item).trim())).toEqual([...MEDIUM_RESPONSE_NAMES]);
    // No tip picked yet: the label and the checked item agree on the family's
    // first response (the same landing the engine would use).
    // quick 261202-m70: seven acrylic responses, Gouache checked;
    // quick 261206-bz1: eight acrylic responses; quick 261214 adds Solid
    // paint — nine responses, the other eight unchecked.
    expect(items.map((item) => item.props?.['aria-checked'])).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(textContent(findTestId(tree, 'aquarelle-response-trigger'))).toContain(
      MEDIUM_RESPONSE_NAMES[0],
    );
  });

  it('picking a response selects that brush and closes the menu', async () => {
    setAquarelleResponseMenuOpen(true, { left: 20, top: 240 });
    const item = findTestId(renderPanel(), 'aquarelle-response-item-pen');
    expect(item, 'the Pen 1B item must render').toBeTruthy();
    (item!.props?.['onClick'] as () => void)();
    await Promise.resolve();
    expect(aquarelleSelectedTipId.value, 'the picked response').toBe('pen');
    expect(aquarelleActiveTool.value, 'a Medium response keeps the Medium tool').toBe('brush');
    expect(aquarelleResponseMenuOpen.value).toBe(false);
  });

  it('shows the watercolor family alone on the Watercolor tool', () => {
    aquarelleActiveTool.value = 'watercolor';
    selectAquarelleTip('round');
    setAquarelleResponseMenuOpen(true, { left: 20, top: 240 });
    const menu = findTestId(renderPanel(), 'aquarelle-response-menu');
    const ids = [...walk(menu!)]
      .map((node) => node.props?.['data-testid'])
      .filter((id): id is string => typeof id === 'string' && id.startsWith('aquarelle-response-item-'))
      .map((id) => id.replace('aquarelle-response-item-', ''));
    expect(ids, 'no Medium response under Watercolor').not.toContain('bristle-round');
    expect(ids, 'the selected watercolor response is listed').toContain('round');
  });

  it('renders no response row for Water or Eraser — the Tool trigger fills the row', () => {
    for (const tool of ['water', 'lift'] as const) {
      aquarelleActiveTool.value = tool;
      const tree = renderPanel();
      expect(findTestId(tree, 'aquarelle-response-row'), `${tool} owns no family`).toBeUndefined();
      expect(findTestId(tree, 'aquarelle-response-trigger'), `${tool} hides the trigger`).toBeUndefined();
      const row = findTestId(tree, 'aquarelle-tool-row');
      expect(row, `${tool} keeps the one row`).toBeTruthy();
      const rowButtons = [...walk(row!)].filter((node) => node.type === 'button');
      expect(rowButtons, `${tool}: the tool trigger stands alone`).toHaveLength(1);
      expect(rowButtons[0]!.props?.['data-testid']).toBe('aquarelle-tool-trigger');
      const style = (rowButtons[0]!.props.style ?? {}) as Record<string, unknown>;
      expect(style.flex, `${tool}: the lone trigger fills the row`).toBe('1 1 0');
    }
  });

  // quick 261226-qeu: the Blend context shows the Brush response dropdown for
  // the Medium family, and a Medium pick keeps Blend selected.
  it('shows the Medium-family response dropdown on the Blend tool', async () => {
    aquarelleActiveTool.value = 'blender';
    setAquarelleResponseMenuOpen(true, { left: 20, top: 240 });
    const tree = renderPanel();
    const menu = findTestId(tree, 'aquarelle-response-menu');
    expect(menu, 'an open response popover must render on the Blend tool').toBeTruthy();
    const ids = [...walk(menu!)]
      .map((node) => node.props?.['data-testid'])
      .filter((id): id is string => typeof id === 'string' && id.startsWith('aquarelle-response-item-'))
      .map((id) => id.replace('aquarelle-response-item-', ''));
    expect(ids, 'no watercolor response under Blend').not.toContain('round');
    expect(ids, 'the Medium family is listed under Blend').toContain('bristle-round');
    expect(textContent(findTestId(tree, 'aquarelle-response-trigger'))).toContain(
      MEDIUM_RESPONSE_NAMES[0],
    );
    const item = findTestId(tree, 'aquarelle-response-item-pen');
    expect(item, 'the Pen 1B item must render').toBeTruthy();
    (item!.props?.['onClick'] as () => void)();
    await Promise.resolve();
    expect(aquarelleSelectedTipId.value, 'the picked response').toBe('pen');
    expect(aquarelleActiveTool.value, 'a Medium response keeps Blend selected').toBe('blender');
  });
});

// quick 261225-hvk — the Blender tool context: Blend strength + Dilution (fixed
// Paint-tab rows) plus, per quick 261226-qeu, the Relief group rows (Emboss,
// Edge thickness, Pressure thickness) under the Relief heading; the compact
// tip picker, no Grain, no Opacity, no Save, and the Brush response dropdown.
describe('Blender tool context (quick 261225-hvk)', () => {
  beforeEach(() => {
    aquarelleActiveTool.value = 'blender';
  });

  it('renders the fixed pair + Relief rows — the Relief heading, no Grain, no Opacity', () => {
    const tree = renderPanel();
    const sliders = [...walk(tree)].filter(
      (node) => node.props?.['data-testid'] === 'slider-stepper',
    );
    const labels = sliders.map(
      (slider) =>
        [...walk(slider)].find(
          (node) =>
            node.props?.class === 'slider-stepper-themed-label' ||
            node.props?.class === 'slider-stepper-themed-knob-label',
        )?.props?.children,
    );
    expect(labels.join('|'), 'the blender row set: the fixed pair, then the Relief rows').toBe(
      'Blend strength|Dilution|Emboss|Edge thickness|Pressure thickness',
    );
    const groups = [...walk(tree)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('aquarelle-param-group-');
    });
    expect(
      groups.map((node) => node.props?.['data-testid']),
      'one Relief group heading for the blender',
    ).toEqual(['aquarelle-param-group-relief']);
    const allLabels = collectLabels(tree);
    expect(allLabels, 'Grain is gated off for the blender').not.toContain('Grain');
    expect(allLabels, 'Opacity is gated off for the blender').not.toContain('Opacity');
  });

  it('wires Blend strength and Dilution through the one record seam', () => {
    const row = (label: string): TestVNode | undefined =>
      [...walk(AquarelleGlobalsPanel())].find(
        (node) => node.props?.['label'] === label && typeof node.props?.['onChange'] === 'function',
      );
    const blend = row('Blend strength');
    expect(blend, 'the Blend strength row must render').toBeTruthy();
    expect(blend!.props['value']).toBe(50);
    (blend!.props['onChange'] as (value: number) => void)(72);
    expect(aquarelleParams.value.blendStrength, 'Blend strength writes its key').toBe(72);
    expect(typeof blend!.props['onCommit'], 'the release path is wired').toBe('function');
    const dilution = row('Dilution');
    expect(dilution, 'the Dilution row must render').toBeTruthy();
    expect(dilution!.props['value']).toBe(50);
    (dilution!.props['onChange'] as (value: number) => void)(18);
    expect(aquarelleParams.value.dilution, 'Dilution writes its key').toBe(18);
    expect(typeof dilution!.props['onCommit'], 'the release path is wired').toBe('function');
  });

  // quick 261227-ctf: the Blend context's paint-mask switch — mixed-case
  // "Ignore paint mask" switch row beside Blend strength / Dilution; ON (100)
  // by default, a click writes 0 (OFF) and a second click writes 100 (ON);
  // the other contexts never render it.
  it('renders the Ignore paint mask switch and flips 100 <-> 0 through the record seam', () => {
    const switchOf = (): TestVNode | undefined =>
      findTestId(renderPanel(), 'aquarelle-blend-ignore-mask');
    const first = switchOf();
    expect(first, 'the Ignore paint mask switch must render in the Blender context').toBeTruthy();
    expect(first!.props['role'], 'native switch role').toBe('switch');
    expect(first!.props['aria-checked'], 'ON by default (100)').toBe('true');
    expect(textContent(first).trim(), 'mixed-case label').toBe('Ignore paint mask');
    (first!.props['onClick'] as () => void)();
    expect(aquarelleParams.value.blendIgnoreMask, 'first click writes OFF (0)').toBe(0);
    const second = switchOf();
    expect(second!.props['aria-checked'], 'OFF after the first click').toBe('false');
    (second!.props['onClick'] as () => void)();
    expect(aquarelleParams.value.blendIgnoreMask, 'second click writes ON (100)').toBe(100);
    expect(switchOf()!.props['aria-checked'], 'ON again').toBe('true');
    for (const tool of ['brush', 'watercolor', 'water', 'lift'] as const) {
      aquarelleActiveTool.value = tool;
      expect(
        findTestId(renderPanel(), 'aquarelle-blend-ignore-mask'),
        `${tool} never renders the Ignore paint mask switch`,
      ).toBeUndefined();
    }
  });

  it('mounts the compact tip picker for the blender alone', () => {
    const strips = (): TestVNode[] =>
      [...walk(AquarelleGlobalsPanel())].filter(
        (node) => node.type === WatercolorTextureStrip,
      );
    expect(strips(), 'the blender mounts the tip picker').toHaveLength(1);
    expect(strips()[0]!.props?.['compact'], 'compact strip').toBe(true);
    aquarelleActiveTool.value = 'brush';
    expect(strips(), 'Brush mounts no tip picker here').toHaveLength(0);
    aquarelleActiveTool.value = 'water';
    expect(strips(), 'Water mounts no tip picker here').toHaveLength(0);
    aquarelleActiveTool.value = 'watercolor';
    expect(strips(), 'Watercolor mounts no tip picker here').toHaveLength(0);
    aquarelleActiveTool.value = 'lift';
    expect(strips(), 'Eraser mounts no tip picker here').toHaveLength(0);
  });

  it('hides Save for the blender while Reset stays', () => {
    const tree = renderPanel();
    expect(
      findTestId(tree, 'paint-tab-save-user-setting'),
      'the blender renders no Save',
    ).toBeUndefined();
    const row = findTestId(tree, 'aquarelle-reset-save-row');
    expect(row, 'the Reset row stays').toBeTruthy();
    expect(findTestId(row!, 'aquarelle-params-reset'), 'Reset stays').toBeTruthy();
  });

  it('renders the blender rows and gates from the one row law (source pins)', () => {
    const body = stripComments(
      readFileSync(
        resolve(dirname(fileURLToPath(import.meta.url)), 'AquarelleGlobalsPanel.tsx'),
        'utf8',
      ),
    );
    expect(body).toContain("activeTool !== 'lift' && activeTool !== 'blender'");
    expect(body).toContain("activeTool === 'blender' ?");
    expect(body).toContain('<WatercolorTextureStrip compact />');
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendStrength')");
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'dilution')");
    // quick 261227-ctf: the Blend paint-mask switch row — gated by the same
    // row law, mixed-case label, native switch role.
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')");
    expect(body).toContain('Ignore paint mask');
    expect(body).toContain('role="switch"');
    expect(body).toContain("activeTool !== 'blender'");
    // quick 261226-qeu: the Blend context renders the Brush response dropdown,
    // re-picking the active Blend tool restores a drifted Medium record, and
    // the row arm harvests the Relief group rows.
    expect(body).toContain(
      "const responseVisible = activeTool === 'brush' || activeTool === 'watercolor' || activeTool === 'blender';",
    );
    expect(body).toContain("wasActive && (id === 'brush' || id === 'watercolor' || id === 'blender')");
    const visibility = stripComments(
      readFileSync(
        resolve(dirname(fileURLToPath(import.meta.url)), 'aquarelleParamVisibility.ts'),
        'utf8',
      ),
    );
    expect(visibility).toContain("(row.blender === true || row.group === 'relief') && row.hidden !== true");
  });
});

// 261018-gqo move 2: vertical breathing room — the shared option-group gap
// stacks the rows, and RuleSectionHeader carries the section margin.
describe('261018-gqo spacing rhythm', () => {
  it('globals panel rides the shared option-group row gap', () => {
    const tree = renderPanel() as TestVNode;
    const root = [...walk(tree)].find((n) => n.props?.['data-testid'] === 'aquarelle-globals-panel');
    expect(root, 'panel root must render').toBeTruthy();
    expect(String(root!.props?.['class'] ?? ''), 'option-group class owns the row gap').toBe(
      'physics-paint-option-group',
    );
  });

  it('CSS gives rule headers margin and module sections the UAT 15px row gap', () => {
    // 261018-gqo locked 10px; 261018-ias AREA 2 item 4 overrides to 15px.
    const styles = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css'),
      'utf8',
    );
    expect(styles).toContain('.rule-section-header {');
    expect(styles).toMatch(/\.rule-section-header\s*\{[^}]*margin:\s*12px 0 8px/);
    expect(styles).toMatch(/\.physics-paint-module-section\s*\{[^}]*gap:\s*15px/);
  });
});

// quick 261111-ucf — each global row commits at its release boundary and
// Reset sends ONE batch after its live writes. quick 261122-gys: the batch is
// the active medium record's eighteen keys (wetSeconds, Spec 10's edge pair
// and Spec 11's grain pair included). Id band 10721+.
describe('quick 261111-ucf globals release commits + Reset batch', () => {
  afterEach(() => {
    setAquarelleSelectionEditPort(null);
    setAquarelleSelectMode(false);
    clearScriptStrokeSelection();
  });

  it('Reset commits ONE eighteen-key params patch after the eighteen live writes', () => {
    recordAquarelleStroke(10721, stroke10721([point10721(0.5, 0.5)]));
    const calls: Array<{ ids: readonly number[]; patch: ScriptStrokeAppearancePatch }> = [];
    const promise = Promise.resolve(true);
    setAquarelleSelectionEditPort({
      applyAppearance: (ids, patch) => {
        calls.push({ ids, patch });
        return promise;
      },
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10721]);

    const tree = renderPanel();
    const reset = [...walk(tree)].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render').toBeTruthy();
    (reset!.props as { onClick?: () => void }).onClick!();

    expect(calls, 'the batch is ONE call').toHaveLength(1);
    expect(calls[0]!.ids.join(','), 'the selected ids').toBe('10721');
    // One-line JSON comparison: a raw object toEqual dumps a multi-line diff
    // into the TAP diagnostic and breaks the RED evidence parser.
    expect(
      JSON.stringify(calls[0]!.patch),
      'the batch is the full eighteen-key record patch',
    ).toBe(JSON.stringify({ params: RESET_EXPECTED }));
    expect(Object.keys(calls[0]!.patch.params ?? {}), 'size is never committed').not.toContain('size');
    // quick 261121-mtu: Lift has a row (Eraser context) but Reset never
    // writes it — the eraser strength is not a global default.
    expect(Object.keys(calls[0]!.patch.params ?? {}), 'lift is never committed').not.toContain('lift');
  });

  it('Reset in the acrylic context restores the whole acrylic record (Refill 0 from the record)', () => {
    recordAquarelleStroke(10722, stroke10721([point10721(0.4, 0.4)]));
    const calls: Array<{ ids: readonly number[]; patch: ScriptStrokeAppearancePatch }> = [];
    setAquarelleSelectionEditPort({
      applyAppearance: (ids, patch) => {
        calls.push({ ids, patch });
        return Promise.resolve(true);
      },
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10722]);
    applyAquarelleMedium('acrylic');
    setAquarelleParam('refill', 55);
    setAquarelleParam('reliefPressure', 55);
    // 2026-11-28 (Fibers): a tuned fiber value must come back to its default
    // through the SAME Reset batch, not survive it.
    setAquarelleParam('fiberWarp', 0);
    setAquarelleParam('fiberLine', 40);
    setAquarelleParam('fiberCell', 20);
    setAquarelleParam('fiberValue', 15);

    const tree = renderPanel();
    const reset = [...walk(tree)].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render').toBeTruthy();
    (reset!.props as { onClick?: () => void }).onClick!();

    // quick 261122-gys: supersedes quick 261121-mtu's acrylic refill special
    // case — the active record IS the acrylic record, Refill 0 included.
    expect(aquarelleParams.value.refill, 'live bag refill → the record').toBe(
      ACRYLIC_RESET_EXPECTED.refill,
    );
    expect(aquarelleParams.value.reliefPressure, 'reliefPressure → the acrylic record').toBe(
      ACRYLIC_RESET_EXPECTED.reliefPressure,
    );
    expect(calls, 'one batch').toHaveLength(1);
    expect(
      JSON.stringify(calls[0]!.patch),
      'the batch carries the whole acrylic record',
    ).toBe(JSON.stringify({ params: ACRYLIC_RESET_EXPECTED }));
    // The five values the artist named in the report, stated literally.
    expect(aquarelleParams.value.body, 'body').toBe(100);
    expect(aquarelleParams.value.feather, 'feather').toBe(85);
    expect(aquarelleParams.value.viscosity, 'viscosity').toBe(90);
    expect(aquarelleParams.value.water, 'water').toBe(26);
    expect(aquarelleParams.value.wetSeconds, 'wetSeconds').toBe(12);
    // 2026-11-28 (Fibers): Reset restores the four fiber defaults ON TOP of
    // the record — the keys live outside the medium records.
    expect(aquarelleParams.value.fiberWarp, 'fiberWarp').toBe(100);
    expect(aquarelleParams.value.fiberLine, 'fiberLine').toBe(0);
    expect(aquarelleParams.value.fiberCell, 'fiberCell').toBe(0);
    expect(aquarelleParams.value.fiberValue, 'fiberValue').toBe(0);
  });

  it("Reset under every medium restores that medium record's own Refill (active-record law)", () => {
    // quick 261124-iq9: exactly two records now — the old gouache/pastel/
    // graphite media are retired. Watercolor states Refill 60; the acrylic
    // (displayed Gouache) record states 0.
    for (const medium of ['watercolor', 'acrylic'] as const) {
      applyAquarelleMedium(medium);
      setAquarelleParam('refill', 55);
      const tree = renderPanel();
      const reset = [...walk(tree)].find(
        (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
      );
      expect(reset, `Reset control must render (${medium})`).toBeTruthy();
      (reset!.props as { onClick?: () => void }).onClick!();
      // quick 261122-gys: Reset spreads the ACTIVE medium record.
      expect(aquarelleParams.value.refill, `${medium} restores its record's refill`).toBe(
        mediumById(medium)!.params.refill,
      );
    }
    expect(mediumById('watercolor')!.params.refill, 'watercolor states 60').toBe(60);
    expect(mediumById('acrylic')!.params.refill, 'Gouache states 0').toBe(0);
  });

  // The artist's UAT row (quick 261122-gys): wetSeconds is restored from the
  // active record in both contexts — 7 (watercolor) / 12 (acrylic). The
  // retired ×100 DEFAULT_PARAMS law never touched it.
  it('Reset restores wetSeconds from the active record in both contexts', () => {
    setAquarelleParam('wetSeconds', 21);
    let reset = [...walk(renderPanel())].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render').toBeTruthy();
    (reset!.props as { onClick?: () => void }).onClick!();
    expect(aquarelleParams.value.wetSeconds, 'watercolor wetSeconds').toBe(
      RESET_EXPECTED.wetSeconds,
    );
    expect(aquarelleParams.value.wetSeconds, 'the watercolor record states 7').toBe(7);

    applyAquarelleMedium('acrylic');
    setAquarelleParam('wetSeconds', 21);
    reset = [...walk(renderPanel())].find(
      (n) => n.type === 'button' && n.props?.['data-testid'] === 'aquarelle-params-reset',
    );
    expect(reset, 'Reset control must render (acrylic)').toBeTruthy();
    (reset!.props as { onClick?: () => void }).onClick!();
    expect(aquarelleParams.value.wetSeconds, 'acrylic wetSeconds').toBe(
      ACRYLIC_RESET_EXPECTED.wetSeconds,
    );
    expect(aquarelleParams.value.wetSeconds, 'the acrylic record states 12').toBe(12);
  });

  it('source pins: the GlobalSlider passthrough and the ONE Reset batch', () => {
    const body = stripComments(
      readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'AquarelleGlobalsPanel.tsx'), 'utf8'),
    );
    expect(
      body.split('onCommit={(value) => props.onCommit?.(toStored(value))}').length - 1,
      'one GlobalSlider passthrough (2026-11-27: the Opacity row maps through toStored)',
    ).toBe(1);
    expect(
      body.split('commitAquarelleSelectionParam(key, value)').length - 1,
      'one per-row release commit',
    ).toBe(1);
    expect(
      body.split('commitAquarelleSelectionParams(next)').length - 1,
      'one Reset batch',
    ).toBe(1);
    const imports = body.match(/from '\.\/aquarellePaintControls'/g) ?? [];
    expect(imports, 'one paint-controls import').toHaveLength(1);
  });
});

// 2026-11-27 (artist's live ruling): Emboss is the Medium (acrylic) context's
// 0..5 low-value test band, rendered on the track, the typed-entry commit
// clamp and the readout, while every other global row keeps the 0..100 band.
describe('261127 emboss 0..5 test band', () => {
  function sliderProps(label: string): { value: number; min: number; max: number } {
    const row = [...walk(AquarelleGlobalsPanel())].find(
      (node) => node.props?.['label'] === label && typeof node.props?.['onChange'] === 'function',
    );
    expect(row, `the ${label} row must render`).toBeTruthy();
    // quick 261231-lng: the top-rack descriptors (Opacity) render as inline
    // SliderStepper vnodes — read their props directly; the group rows still
    // come through the GlobalSlider wrapper (invoke it to reach the stepper).
    if (row!.type === SliderStepper) {
      return row!.props as { value: number; min: number; max: number };
    }
    const group = (row!.type as (props: Record<string, unknown>) => unknown)(
      row!.props,
    ) as TestVNode;
    const slider = childrenOf(group)[0] as TestVNode;
    return slider.props as { value: number; min: number; max: number };
  }

  it('pins min 0 and max 5 on the Emboss row (both drag and typed commits)', () => {
    applyAquarelleMedium('acrylic');
    setAquarelleParam('emboss', 3);
    const props = sliderProps('Emboss');
    expect(props.min, 'the test-row floor').toBe(0);
    expect(props.max, 'the row ceiling is 5').toBe(5);
    expect(props.value, 'an in-band value passes through').toBe(3);
  });

  it('reads a value outside the band as the nearest cap', () => {
    applyAquarelleMedium('acrylic');
    setAquarelleParam('emboss', 40);
    expect(sliderProps('Emboss').value, 'an out-of-band value reads as the ceiling').toBe(5);
    setAquarelleParam('emboss', -40);
    expect(sliderProps('Emboss').value, 'a negative value reads as the floor').toBe(0);
  });

  it('leaves every other global row on the 0..100 band', () => {
    applyAquarelleMedium('acrylic');
    const opacity = sliderProps('Opacity');
    expect(opacity.min).toBe(0);
    expect(opacity.max).toBe(100);
  });

  it('never renders the Emboss row in the watercolor context', () => {
    applyAquarelleMedium('watercolor');
    const labels = [...walk(AquarelleGlobalsPanel())]
      .map((node) => node.props?.['label'])
      .filter((label) => typeof label === 'string');
    expect(labels).not.toContain('Emboss');
  });
});

// quick 261222-vo7 revision (artist UAT 2026-12-23): the Edge thickness row
// moved out of the Render tab into the Paint tab's Relief group, beside
// Emboss — Medium (acrylic) paint context only, default 0..100 band.
describe('261222-vo7 revision — Edge thickness row in the Relief group', () => {
  function edgeRow(): { value: number; min: number; max: number } {
    const row = [...walk(AquarelleGlobalsPanel())].find(
      (node) => node.props?.['label'] === 'Edge thickness' && typeof node.props?.['onChange'] === 'function',
    );
    expect(row, 'the Edge thickness row must render').toBeTruthy();
    const group = (row!.type as (props: Record<string, unknown>) => unknown)(
      row!.props,
    ) as TestVNode;
    const slider = childrenOf(group)[0] as TestVNode;
    return slider.props as { value: number; min: number; max: number };
  }

  it('renders Edge thickness in the acrylic Relief group on the 0..100 band', () => {
    applyAquarelleMedium('acrylic');
    setAquarelleParam('reliefEdge', 50);
    const props = edgeRow();
    expect(props.min, 'default floor').toBe(0);
    expect(props.max, 'default ceiling').toBe(100);
    expect(props.value, 'value passes through').toBe(50);
    // The row sits inside the Relief group, after Emboss.
    const tree = renderPanel();
    const relief = [...walk(tree)].find(
      (node) => node.props?.['data-testid'] === 'aquarelle-param-group-relief',
    );
    expect(relief, 'the Relief group renders').toBeTruthy();
    const text = textContent(relief);
    expect(text.indexOf('Emboss')).toBeGreaterThan(-1);
    expect(text.indexOf('Edge thickness')).toBeGreaterThan(text.indexOf('Emboss'));
  });

  it('never renders Edge thickness in the watercolor context', () => {
    applyAquarelleMedium('watercolor');
    const labels = [...walk(AquarelleGlobalsPanel())]
      .map((node) => node.props?.['label'])
      .filter((label) => typeof label === 'string');
    expect(labels).not.toContain('Edge thickness');
  });
});

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function point10721(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

// quick 261121-mtu (rev 2) — the panel FILTERS on the tool/medium context.
// These assert the RENDERED rows per context (the pure law has its own suite
// in aquarelleParamVisibility.test.ts); the artist's report was that both
// Watercolor and Acrylic still showed the whole parameter list.
describe('tool x medium context rows (quick 261121-mtu)', () => {
  function renderedSliders(): string[] {
    // The stepper's +/- buttons carry "Decrease X" / "Increase X" aria
    // labels; only the row labels themselves are under test here.
    // quick 261130-i74: the Tool / Brush response triggers carry their control
    // names on aria-label (value-only faces) — they are not slider rows.
    return collectOrderedLabels(renderPanel()).filter(
      (label) =>
        !/^(Decrease|Increase) /.test(label) && label !== 'Tool' && label !== 'Brush response',
    );
  }

  it('Medium (the acrylic record) shows its bristle rows only', () => {
    applyAquarelleMedium('acrylic');
    const labels = renderedSliders();
    // 2026-11-27 (artist's live ruling): the lateral Edge transparency fade is
    // retired — ONE Opacity row (the `edgeFade` key, rendered inverted: 100 =
    // opaque) sits in Paint & reservoir under Blend, and the Edge falloff row
    // is gone. Noise keeps the break-up pair (Spec 11); the legacy Feather
    // amplitude row is hidden in every context. Emboss closes the tab in its
    // own trailing Relief section; quick 261222-vo7 revision (artist UAT
    // 2026-12-23) adds Edge thickness beside it.
    // 2026-11-28 (Fibers): the four Fiber rows render in their own section
    // after Noise, so the rendered order follows the GROUP order.
    // 2026-11-29 (artist's live ruling): Opacity is the FIXED row directly
    // under Brush size (the test's children slot is empty, so it leads the
    // rendered order before Grain) — it no longer joins Paint & reservoir.
    expect(labels).toEqual([
      'Opacity',
      'Grain',
      'Pigment',
      'Blend',
      'Edge blur',
      'Edge blur falloff',
      'Dry speed',
      'Feather noise',
      'Feather falloff',
      'Fiber warp',
      'Fiber line',
      'Fiber cells',
      'Fiber value',
      'Emboss',
      'Edge thickness',
      'Pressure thickness',
    ]);
    // quick 261124-iq9: Viscosity and Water are hidden for the Gouache paint
    // context; Refill and every fluid-only row stay off the bristle path too.
    // quick 261127-jox: the exact 'Feather' label must not render; 2026-11-27
    // retires both former Edge rows.
    for (const absent of [
      'Viscosity',
      'Refill',
      'Water',
      'Flow',
      'Bleed',
      'Edges',
      'Feather',
      'Edge transparency',
      'Edge falloff',
      'Transparency',
    ]) {
      expect(labels.includes(absent), `${absent} is absent for Gouache`).toBe(false);
    }
  });

  // 2026-11-27: the Medium panel renders its knobs as labelled sections —
  // Paint & reservoir (now carrying the global Transparency), Drying, Noise,
  // 2026-11-28 the Fibers section, and the trailing Relief (Emboss) — in the
  // fixed group order (the exact-list assertion also forbids any extra group
  // heading). The Medium group is empty (Viscosity is hidden there) so its
  // heading drops.
  it('renders the Medium headings as paint, drying, noise, fibers, relief', () => {
    applyAquarelleMedium('acrylic');
    const tree = renderPanel();
    const groups = [...walk(tree)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('aquarelle-param-group-');
    });
    expect(groups.map((group) => group.props?.['data-testid']).join('|')).toBe(
      'aquarelle-param-group-paint|aquarelle-param-group-drying|aquarelle-param-group-noise|aquarelle-param-group-fibers|aquarelle-param-group-relief',
    );
    const headings = ['Paint & reservoir', 'Drying', 'Noise', 'Fibers', 'Relief'];
    const texts = groups.map((group) => textContent(group));
    for (let i = 0; i < headings.length; i += 1) {
      expect(texts[i]!.startsWith(headings[i]!), `heading ${headings[i]}`).toBe(true);
    }
  });

  it('Watercolor shows its seven rows with no Refill, Blend or Feather', () => {
    applyAquarelleMedium('watercolor');
    const labels = renderedSliders();
    expect(labels).toEqual([
      'Grain',
      'Viscosity',
      'Pigment',
      'Water',
      'Dry speed',
      'Flow',
      'Bleed',
      'Edges',
    ]);
    expect(labels.includes('Refill'), 'Refill is absent for watercolor').toBe(false);
    // rev 3: Blend (the pickup key) is the bristle carrier+gather smear only —
    // dead on the fluid path, same evidence class as Refill.
    expect(labels.includes('Blend'), 'Blend is absent for watercolor').toBe(false);
    expect(labels.includes('Feather'), 'Feather is absent for watercolor').toBe(false);
  });

  it('the Eraser shows the Lift row alone and the Water tool its fluid set', () => {
    aquarelleActiveTool.value = 'lift';
    expect(renderedSliders()).toEqual(['Grain', 'Lift']);
    aquarelleActiveTool.value = 'water';
    // quick 261202-m70: the Water row joins the Water tool's fluid set (the
    // one exposure-table change); the top bar exposes the same four sliders
    // the tool's engine path reads.
    expect(renderedSliders()).toEqual([
      'Grain',
      'Viscosity',
      'Water',
      'Dry speed',
      'Flow',
      'Bleed',
      'Edges',
    ]);
  });

  it('renders one group heading per non-empty group', () => {
    const tree = renderPanel();
    const headings = [...walk(tree)]
      .map((node) => node.props?.['data-testid'])
      .filter((id): id is string => typeof id === 'string' && id.startsWith('aquarelle-param-group-'));
    expect(headings).toEqual([
      'aquarelle-param-group-medium',
      'aquarelle-param-group-paint',
      'aquarelle-param-group-drying',
      'aquarelle-param-group-watercolor',
    ]);
  });
});

// 261229-m9x: the Paint-tab Photo tips group is gone — the Photo spray
// controls live in the Auto-color dropdown's Photo spray tab.
describe('261229-m9x — the Paint-tab Photo tips group is removed', () => {
  it('renders no Photo tips group and no Photo tips toggle for a surface response', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    aquarelleActiveTool.value = 'brush';
    const tree = renderPanel();
    expect(findTestId(tree, 'aquarelle-param-group-photoTips')).toBeUndefined();
    expect(findTestId(tree, 'aquarelle-photo-tips-toggle')).toBeUndefined();
    expect(textContent(tree).includes('Photo tips')).toBe(false);
  });
});

// quick 261230-llr (artist's live UAT): the Dab brush is restored as an
// independent session-only toggle in the Paint tab — ONE switch + the five
// shared photo-tips sliders (the same `aquarellePhotoTips` state Photo spray
// reads). Visible for the 8 Medium surface responses under the Medium tool
// and the 11 watercolor responses under the Watercolor tool, with no photo
// requirement (record option (a): the press seam pushes the `() => null` tip
// source).
describe('quick 261230-llr — the Paint-tab Dab brush group', () => {
  function dabGroupRaw(): TestVNode | undefined {
    return [...walk(AquarelleGlobalsPanel())].find(
      (node) => node.props?.['data-testid'] === 'aquarelle-param-group-dabBrush',
    );
  }

  // quick 261230-rcz: the raw GlobalSwitch vnode (its props drive the lock) and
  // the materialized row-wrapper titles (disabled + title nodes in the group).
  function dabToggleRaw(): TestVNode | undefined {
    const group = dabGroupRaw();
    if (group === undefined) return undefined;
    return [...walk(group)].find(
      (node) => node.props?.['testId'] === 'aquarelle-dab-brush-toggle',
    );
  }

  function groupTitles(tree: TestVNode): string[] {
    const group = findTestId(tree, 'aquarelle-param-group-dabBrush');
    if (group === undefined) return [];
    const titles: string[] = [];
    for (const node of walk(group)) {
      const title = node.props?.['title'];
      if (typeof title === 'string') titles.push(title);
    }
    return titles;
  }

  function dabSliders(): TestVNode[] {
    const group = dabGroupRaw();
    if (group === undefined) return [];
    return [...walk(group)].filter(
      (node) =>
        typeof node.props?.['value'] === 'number' &&
        typeof node.props?.['onChange'] === 'function',
    );
  }

  function sliderByLabel(label: string): TestVNode {
    const row = dabSliders().find((node) => node.props?.['label'] === label);
    expect(row, `the ${label} slider must render`).toBeTruthy();
    return row!;
  }

  function dragSlider(label: string, value: number): void {
    (sliderByLabel(label).props?.['onChange'] as (next: number) => void)(value);
  }

  it('is hidden on the default context (Medium tool, null tip)', () => {
    expect(dabGroupRaw(), 'no dabBrush wrapper on the default fixture').toBeUndefined();
    const tree = renderPanel();
    expect(findTestId(tree, 'aquarelle-param-group-dabBrush')).toBeUndefined();
    expect(findTestId(tree, 'aquarelle-dab-brush-toggle')).toBeUndefined();
    expect(textContent(tree).includes('Dab brush'), 'no Dab brush text').toBe(false);
  });

  it('renders the group on brush + bristle-round: header, switch OFF, and the five sliders hide until the toggle is ON', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    const tree = renderPanel();
    const group = findTestId(tree, 'aquarelle-param-group-dabBrush');
    expect(group, 'the dabBrush group must render').toBeTruthy();
    expect(textContent(group).startsWith('Dab brush'), 'the header leads the group').toBe(true);
    const toggle = findTestId(tree, 'aquarelle-dab-brush-toggle');
    expect(toggle, 'the switch must render').toBeTruthy();
    expect(toggle!.props?.['role'], 'a native switch role').toBe('switch');
    expect(toggle!.props?.['aria-checked'], 'OFF by default').toBe('false');
    // UAT round 1 (artist): the five sliders hide while the toggle is OFF.
    expect(dabSliders(), 'no sliders while OFF').toHaveLength(0);
    setAquarelleDabBrushEnabled(true);
    expect(
      dabSliders().map((node) => node.props?.['label']),
      'the five shared photo-tips sliders in order once ON',
    ).toEqual(['Dabs', 'Spread', 'Size jitter', 'Rotation jitter', 'Opacity jitter']);
    for (const slider of dabSliders()) {
      expect(
        slider.props?.['disabled'],
        `${String(slider.props?.['label'])} enabled while ON`,
      ).toBe(false);
    }
  });

  it('clicking the switch flips the independent toggle without touching the colour mode or persisting', async () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    // quick 261230-rcz: Photo spray locks the group — the flip runs in Solid
    // color (normal); the colour mode is never written by the toggle.
    prefsBridge.save.mockClear();
    const toggle = findTestId(renderPanel(), 'aquarelle-dab-brush-toggle');
    expect(toggle!.props?.['aria-checked'], 'OFF before the click').toBe('false');
    (toggle!.props?.['onClick'] as () => void)();
    expect(aquarelleDabBrushEnabled.value, 'the independent toggle writes its own signal').toBe(true);
    expect(aquarelleColorMode(), 'the colour mode is untouched').toBe('normal');
    await Promise.resolve();
    expect(prefsBridge.save, 'the toggle never persists a pref').not.toHaveBeenCalled();
    const again = findTestId(renderPanel(), 'aquarelle-dab-brush-toggle');
    expect(again!.props?.['aria-checked'], 'the re-render shows ON').toBe('true');
    (again!.props?.['onClick'] as () => void)();
    expect(aquarelleDabBrushEnabled.value, 'a second click turns it back OFF').toBe(false);
  });

  it('locks the group and the five sliders in Photo spray with the title, keeping the remembered state', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({ count: 7 });
    setAquarellePhotoSprayEnabled(true);
    const sprayTitle = 'Photo spray — the spray uses the dab with photo colour';
    const tree = renderPanel();
    expect(dabToggleRaw()!.props?.['title'], 'the raw switch carries the title').toBe(sprayTitle);
    expect(dabToggleRaw()!.props?.['disabled'], 'the raw switch is locked').toBe(true);
    expect(findTestId(tree, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'the native button is disabled').toBe(true);
    expect(dabSliders(), 'the five sliders still render').toHaveLength(5);
    for (const slider of dabSliders()) {
      expect(slider.props?.['title'], `${String(slider.props?.['label'])} title`).toBe(sprayTitle);
      expect(slider.props?.['disabled'], `${String(slider.props?.['label'])} locked`).toBe(true);
    }
    const titles = groupTitles(tree);
    expect(titles.length, 'one switch row + five slider rows').toBe(6);
    for (const title of titles) expect(title).toBe(sprayTitle);
    expect(aquarelleDabBrushEnabled.value, 'nothing written').toBe(true);
    expect(aquarellePhotoTips.value.count, 'the five values are untouched').toBe(7);
    setAquarellePhotoSprayEnabled(false);
    const after = renderPanel();
    expect(findTestId(after, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'leaving spray re-enables the switch').toBe(false);
    expect(groupTitles(after), 'no title once unlocked').toEqual([]);
    for (const slider of dabSliders()) {
      expect(slider.props?.['disabled'], `${String(slider.props?.['label'])} re-enabled`).toBe(false);
    }
    expect(aquarelleDabBrushEnabled.value, 'the toggle state is remembered').toBe(true);
    expect(aquarellePhotoTips.value.count, 'the values are remembered').toBe(7);
  });

  it('the Photo reveal mode keeps the group interactive (the quick 261230-suy reveal arm leaves)', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({ count: 6 });
    setAquarellePhotoRevealEnabled(true);
    const tree = renderPanel();
    expect(dabToggleRaw()!.props?.['disabled'], 'the raw switch stays interactive').toBe(false);
    expect(dabToggleRaw()!.props?.['title'], 'no lock title in reveal').toBeUndefined();
    expect(findTestId(tree, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'the native button is interactive').toBe(false);
    for (const slider of dabSliders()) {
      expect(slider.props?.['title'], `${String(slider.props?.['label'])} title`).toBeUndefined();
      expect(slider.props?.['disabled'], `${String(slider.props?.['label'])} follows !dabBrushOn`).toBe(false);
    }
    expect(groupTitles(tree), 'no title in reveal').toEqual([]);
    expect(aquarelleDabBrushEnabled.value, 'nothing written').toBe(true);
    expect(aquarellePhotoTips.value.count, 'the five values are untouched').toBe(6);
    // Toggle OFF: the sliders hide (UAT round 1) even in reveal.
    setAquarelleDabBrushEnabled(false);
    expect(dabSliders(), 'the sliders hide while OFF').toHaveLength(0);
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoRevealEnabled(false);
    const after = renderPanel();
    expect(findTestId(after, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'leaving reveal changes nothing').toBe(false);
    expect(groupTitles(after), 'no title after leaving').toEqual([]);
    expect(aquarelleDabBrushEnabled.value, 'the toggle state is remembered').toBe(true);
    expect(aquarellePhotoTips.value.count, 'the values are remembered').toBe(6);
  });

  it('stays interactive with no title in Solid color and Auto color', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    const tree = renderPanel();
    expect(findTestId(tree, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'normal: the switch is interactive').toBe(false);
    expect(dabToggleRaw()!.props?.['title'], 'normal: no title').toBeUndefined();
    expect(groupTitles(tree), 'normal: no titled row').toEqual([]);
    for (const slider of dabSliders()) {
      expect(slider.props?.['title'], 'normal: no slider title').toBeUndefined();
      expect(slider.props?.['disabled'], `${String(slider.props?.['label'])} follows !dabBrushOn`).toBe(true);
    }
    setAquarelleAutoColorEnabled(true);
    expect(aquarelleColorMode()).toBe('auto');
    const autoTree = renderPanel();
    expect(findTestId(autoTree, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'auto: the switch is interactive').toBe(false);
    expect(dabToggleRaw()!.props?.['title'], 'auto: no title').toBeUndefined();
    expect(groupTitles(autoTree), 'auto: no titled row').toEqual([]);
    setAquarelleDabBrushEnabled(true);
    for (const slider of dabSliders()) {
      expect(slider.props?.['disabled'], `${String(slider.props?.['label'])} enabled while ON in auto`).toBe(false);
    }
  });

  it('subscribes to the three colour-mode signals so a mode change re-renders the panel', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    let runs = 0;
    let tree: TestVNode | undefined;
    const dispose = effect(() => {
      tree = renderPanel();
      runs += 1;
    });
    try {
      expect(runs, 'initial render').toBe(1);
      setAquarellePhotoSprayEnabled(true);
      expect(runs, 'spray ON re-renders once').toBe(2);
      expect(findTestId(tree!, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'spray locks the switch').toBe(true);
      setAquarellePhotoSprayEnabled(true);
      expect(runs, 'a same-value write never re-renders').toBe(2);
      setAquarellePhotoSprayEnabled(false);
      expect(runs, 'spray OFF re-renders').toBe(3);
      setAquarelleAutoColorEnabled(true);
      expect(runs, 'auto ON re-renders').toBe(4);
      expect(findTestId(tree!, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'auto unlocks the switch').toBe(false);
      setAquarellePhotoRevealEnabled(true);
      expect(runs, 'reveal ON re-renders').toBe(5);
      expect(findTestId(tree!, 'aquarelle-dab-brush-toggle')!.props?.['disabled'], 'reveal keeps the switch interactive').toBe(false);
      expect(groupTitles(tree!), 'no reveal title').toEqual([]);
    } finally {
      dispose();
    }
  });

  it('enables the five sliders with the toggle ON and writes the shared aquarellePhotoTips state', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    for (const slider of dabSliders()) {
      expect(
        slider.props?.['disabled'],
        `${String(slider.props?.['label'])} enabled while ON`,
      ).toBe(false);
    }
    expect(sliderByLabel('Dabs').props?.['value'], 'default Dabs 5').toBe(5);
    expect(sliderByLabel('Dabs').props?.['min'], 'floor 2').toBe(PHOTO_TIPS_COUNT_MIN);
    expect(sliderByLabel('Dabs').props?.['max'], 'ceiling 8').toBe(PHOTO_TIPS_COUNT_MAX);
    expect(sliderByLabel('Spread').props?.['value'], 'default Spread 50').toBe(50);
    expect(sliderByLabel('Size jitter').props?.['value'], 'default Size jitter 40').toBe(40);
    expect(
      sliderByLabel('Rotation jitter').props?.['value'],
      'default Rotation jitter 100',
    ).toBe(100);
    expect(sliderByLabel('Opacity jitter').props?.['value'], 'default Opacity jitter 100').toBe(100);
    dragSlider('Dabs', 7);
    expect(aquarellePhotoTips.value.count, 'Dabs 7 → count 7').toBe(7);
    dragSlider('Spread', 25);
    expect(aquarellePhotoTips.value.spread, 'Spread 25 → 0.25').toBeCloseTo(0.25, 10);
    dragSlider('Size jitter', 60);
    expect(aquarellePhotoTips.value.sizeJitter, 'Size jitter 60 → 0.6').toBeCloseTo(0.6, 10);
    dragSlider('Rotation jitter', 30);
    expect(aquarellePhotoTips.value.rotationJitter, 'Rotation jitter 30 → 0.3').toBeCloseTo(0.3, 10);
    dragSlider('Opacity jitter', 80);
    expect(aquarellePhotoTips.value.opacityJitter, 'Opacity jitter 80 → 0.8').toBeCloseTo(0.8, 10);
  });

  it('follows the tool x response gate and needs no photo; Pen 1B on the Medium tool joins', () => {
    expect(aquarellePhotoTipsAvailable.value, 'this suite never sets photo availability').toBe(false);
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    expect(
      findTestId(renderPanel(), 'aquarelle-param-group-dabBrush'),
      'watercolor + round renders the group with no photo',
    ).toBeTruthy();

    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'round';
    expect(dabGroupRaw(), 'brush + round cross pair').toBeUndefined();

    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'bristle-round';
    expect(dabGroupRaw(), 'watercolor + bristle-round cross pair').toBeUndefined();

    // quick 261230-suy: Pen 1B joins the Medium dab set (the nine bristle responses).
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'pen';
    expect(dabGroupRaw(), 'Pen 1B on the Medium tool').toBeTruthy();
    aquarelleActiveTool.value = 'watercolor';
    expect(dabGroupRaw(), 'Pen 1B on the Watercolor tool').toBeUndefined();

    aquarelleActiveTool.value = 'water';
    aquarelleSelectedTipId.value = 'round';
    expect(dabGroupRaw(), 'the Water tool').toBeUndefined();
    aquarelleActiveTool.value = 'blender';
    expect(dabGroupRaw(), 'the Blender tool').toBeUndefined();
    aquarelleActiveTool.value = 'lift';
    expect(dabGroupRaw(), 'the Eraser tool').toBeUndefined();
  });

  it('never reads photo availability for the dab group', () => {
    const source = stripComments(
      readFileSync(
        resolve(dirname(fileURLToPath(import.meta.url)), 'AquarelleGlobalsPanel.tsx'),
        'utf8',
      ),
    );
    expect(
      source.includes('aquarellePhotoTipsAvailable'),
      'the panel is photo-free for dab',
    ).toBe(false);
  });
});

// ============================================================
//  quick 261231-lng — the SPEC §5 chunk law on the Paint tab:
//  a section's visible sliders lay out in 4-up rack grids (2..4 per
//  row = rack-knob cells, exactly 1 = a full-width LED ladder row),
//  and the top rack carries the leading descriptors (Brush size /
//  Max size) then Opacity and Grain.
// ============================================================
describe('quick 261231-lng — top rack descriptors and the rack chunk law', () => {
  function hasClassToken(node: TestVNode, token: string): boolean {
    return String(node.props?.class ?? '').split(/\s+/).includes(token);
  }

  function sliderRootsIn(root: unknown): TestVNode[] {
    return [...walk(root)].filter((node) => node.props?.['data-testid'] === 'slider-stepper');
  }

  function themeOf(node: TestVNode): 'led-ladder' | 'rack-knob' | 'other' {
    const cls = String(node.props?.class ?? '');
    if (cls.includes('slider-stepper-themed-led-ladder')) return 'led-ladder';
    if (cls.includes('slider-stepper-themed-rack-knob')) return 'rack-knob';
    return 'other';
  }

  function labelOf(node: TestVNode): string {
    const span = [...walk(node)].find(
      (child) =>
        child.props?.class === 'slider-stepper-themed-label' ||
        child.props?.class === 'slider-stepper-themed-knob-label',
    );
    const children = span?.props?.children;
    if (typeof children === 'string') return children;
    // materialize() re-wraps text children in a one-item array.
    if (Array.isArray(children) && children.length === 1 && typeof children[0] === 'string') {
      return children[0];
    }
    return '';
  }

  function cellsIn(root: unknown): TestVNode[] {
    return [...walk(root)].filter((node) => hasClassToken(node, 'aquarelle-param-cell'));
  }

  function spacersIn(root: unknown): TestVNode[] {
    return [...walk(root)].filter((node) => hasClassToken(node, 'aquarelle-param-spacer'));
  }

  /** Rack row wrappers: the param-row rhythm class plus the inline flex row style. */
  function rackRowsIn(tree: unknown): TestVNode[] {
    return [...walk(tree)].filter((node) => {
      const style = (node.props?.style ?? {}) as Record<string, unknown>;
      return hasClassToken(node, 'aquarelle-param-row') && style.display === 'flex';
    });
  }

  function groupOf(tree: TestVNode, id: string): TestVNode {
    const group = findTestId(tree, `aquarelle-param-group-${id}`);
    expect(group, `the ${id} group must render`).toBeTruthy();
    return group!;
  }

  const leadingSize = {
    id: 'test-brush-size',
    label: 'Brush size',
    value: 12,
    min: 1,
    max: 512,
    step: 1,
    ariaLabel: 'Brush size',
    onChange: () => {},
  };
  const leadingMax = {
    id: 'test-max-size',
    label: 'Max size',
    value: 100,
    min: 0,
    max: 500,
    step: 1,
    ariaLabel: 'Max size',
    onChange: () => {},
  };

  it('renders the top rack from [Brush size, Max size] + Opacity + Grain as one rack-knob row', () => {
    applyAquarelleMedium('acrylic');
    const tree = materialize(
      AquarelleGlobalsPanel({ leading: [leadingSize, leadingMax] }),
    ) as TestVNode;
    const topRack = rackRowsIn(tree).find((row) =>
      sliderRootsIn(row).some((root) => labelOf(root) === 'Brush size'),
    );
    expect(topRack, 'the top rack renders as one flex row').toBeTruthy();
    const style = (topRack!.props?.style ?? {}) as Record<string, unknown>;
    expect(style.flexDirection, 'the rack lays out horizontally').toBe('row');
    expect(style.gap, 'rack cells sit gap 6px apart').toBe('6px');
    expect(style.alignItems).toBe('stretch');
    expect(hasClassToken(topRack!, 'physics-paint-option-row'), 'row wrapper rhythm class').toBe(true);
    expect(hasClassToken(topRack!, 'aquarelle-param-row')).toBe(true);
    const roots = sliderRootsIn(topRack!);
    expect(roots.map(labelOf)).toEqual(['Brush size', 'Max size', 'Opacity', 'Grain']);
    expect(roots.map(themeOf), 'every top-rack cell is a rack knob').toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
    ]);
    expect(roots[0]!.props?.id, 'the leading descriptor id rides the stepper root').toBe(
      'test-brush-size',
    );
    expect(roots[1]!.props?.id).toBe('test-max-size');
    expect(cellsIn(topRack!), 'one cell wrapper per descriptor').toHaveLength(4);
    expect(spacersIn(topRack!), 'a full row needs no spacers').toHaveLength(0);
  });

  it('renders a 3-item top rack as 3 cells justified to the row width (no spacer)', () => {
    applyAquarelleMedium('acrylic');
    const tree = materialize(AquarelleGlobalsPanel({ leading: [leadingSize] })) as TestVNode;
    const topRack = rackRowsIn(tree).find((row) =>
      sliderRootsIn(row).some((root) => labelOf(root) === 'Brush size'),
    );
    expect(topRack, 'the top rack renders as one flex row').toBeTruthy();
    const roots = sliderRootsIn(topRack!);
    expect(roots.map(labelOf)).toEqual(['Brush size', 'Opacity', 'Grain']);
    expect(roots.map(themeOf)).toEqual(['rack-knob', 'rack-knob', 'rack-knob']);
    const cells = cellsIn(topRack!);
    expect(cells).toHaveLength(3);
    const cellStyle = (cells[0]!.props?.style ?? {}) as Record<string, unknown>;
    expect(cellStyle.flex, 'each cell takes one of three equal slots').toBe('1 1 0');
    expect(cellStyle.minWidth).toBe(0);
    expect(cellStyle.display).toBe('flex');
    expect(cellStyle.flexDirection).toBe('column');
    // UAT round 1 (artist): a 3-item row drops the spacer — its cells justify
    // across the full row width.
    expect(spacersIn(topRack!), 'a 3-item row carries no spacer').toHaveLength(0);
  });

  it('chunks each watercolor group on its own: lone rows take LED ladder, pairs/triples take rack-knob cells', () => {
    const tree = renderPanel();
    const medium = groupOf(tree, 'medium');
    expect(sliderRootsIn(medium).map(labelOf)).toEqual(['Viscosity']);
    expect(themeOf(sliderRootsIn(medium)[0]!), 'a lone group row is a full-width LED ladder').toBe(
      'led-ladder',
    );
    expect(cellsIn(medium), 'a lone row never sits in a rack cell').toHaveLength(0);
    expect(spacersIn(medium)).toHaveLength(0);
    expect(rackRowsIn(medium), 'a lone row is not a rack row').toHaveLength(0);

    const paint = groupOf(tree, 'paint');
    expect(sliderRootsIn(paint).map(labelOf)).toEqual(['Pigment']);
    expect(themeOf(sliderRootsIn(paint)[0]!)).toBe('led-ladder');
    expect(cellsIn(paint)).toHaveLength(0);

    const drying = groupOf(tree, 'drying');
    expect(sliderRootsIn(drying).map(labelOf)).toEqual(['Water', 'Dry speed']);
    expect(sliderRootsIn(drying).map(themeOf)).toEqual(['rack-knob', 'rack-knob']);
    expect(cellsIn(drying)).toHaveLength(2);
    expect(spacersIn(drying), '2 cells + 2 spacers fill the 4-up grid').toHaveLength(2);
    expect(rackRowsIn(drying), 'the Drying pair is one rack row').toHaveLength(1);

    const watercolorOnly = groupOf(tree, 'watercolor');
    expect(sliderRootsIn(watercolorOnly).map(labelOf)).toEqual(['Flow', 'Bleed', 'Edges']);
    expect(sliderRootsIn(watercolorOnly).map(themeOf)).toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
    ]);
    expect(cellsIn(watercolorOnly)).toHaveLength(3);
    expect(spacersIn(watercolorOnly), 'a 3-cell row justifies full width — no spacer').toHaveLength(0);

    // Rack rows never span two groups.
    const rackRows = rackRowsIn(tree);
    expect(rackRows.map((row) => sliderRootsIn(row).map(labelOf))).toEqual([
      ['Water', 'Dry speed'],
      ['Flow', 'Bleed', 'Edges'],
    ]);
    // Top rack: Grain alone is a lone LED ladder row.
    const grain = sliderRootsIn(tree).find((root) => labelOf(root) === 'Grain')!;
    expect(themeOf(grain), 'Grain alone renders the LED ladder theme').toBe('led-ladder');
    expect(cellsIn(tree), 'only the pair and triple racks carry cell wrappers').toHaveLength(5);
    expect(spacersIn(tree)).toHaveLength(2);
    expect(sliderRootsIn(tree), '7 group rows + Grain').toHaveLength(8);
  });

  it('chunks the acrylic groups per group: Dry speed lone LED ladder, Relief [3], Noise [2], Paint/Fibers [4]', () => {
    applyAquarelleMedium('acrylic');
    const tree = renderPanel();
    const drying = groupOf(tree, 'drying');
    expect(sliderRootsIn(drying).map(labelOf)).toEqual(['Dry speed']);
    expect(
      themeOf(sliderRootsIn(drying)[0]!),
      'Water is hidden for acrylic — Dry speed is alone',
    ).toBe('led-ladder');
    expect(cellsIn(drying)).toHaveLength(0);

    const paint = groupOf(tree, 'paint');
    expect(sliderRootsIn(paint).map(labelOf)).toEqual([
      'Pigment',
      'Blend',
      'Edge blur',
      'Edge blur falloff',
    ]);
    expect(sliderRootsIn(paint).map(themeOf)).toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
    ]);
    expect(cellsIn(paint), 'a full 4-up row carries no spacers').toHaveLength(4);
    expect(spacersIn(paint)).toHaveLength(0);

    const noise = groupOf(tree, 'noise');
    expect(sliderRootsIn(noise).map(labelOf)).toEqual(['Feather noise', 'Feather falloff']);
    expect(cellsIn(noise)).toHaveLength(2);
    expect(spacersIn(noise)).toHaveLength(2);

    const fibers = groupOf(tree, 'fibers');
    expect(sliderRootsIn(fibers).map(labelOf)).toEqual([
      'Fiber warp',
      'Fiber line',
      'Fiber cells',
      'Fiber value',
    ]);
    expect(cellsIn(fibers)).toHaveLength(4);
    expect(spacersIn(fibers)).toHaveLength(0);

    const relief = groupOf(tree, 'relief');
    expect(sliderRootsIn(relief).map(labelOf)).toEqual([
      'Emboss',
      'Edge thickness',
      'Pressure thickness',
    ]);
    expect(sliderRootsIn(relief).map(themeOf)).toEqual(['rack-knob', 'rack-knob', 'rack-knob']);
    expect(cellsIn(relief)).toHaveLength(3);
    expect(spacersIn(relief), 'a 3-cell row justifies full width — no spacer').toHaveLength(0);

    // Top rack: Opacity + Grain fill one 4-up row with 2 cells + 2 spacers.
    const topRack = rackRowsIn(tree).find((row) =>
      sliderRootsIn(row).some((root) => labelOf(root) === 'Opacity'),
    );
    expect(topRack, 'Opacity + Grain share the top rack row').toBeTruthy();
    expect(sliderRootsIn(topRack!).map(labelOf)).toEqual(['Opacity', 'Grain']);
    expect(sliderRootsIn(topRack!).map(themeOf)).toEqual(['rack-knob', 'rack-knob']);
    expect(cellsIn(topRack!)).toHaveLength(2);
    expect(spacersIn(topRack!)).toHaveLength(2);
  });

  it('chunks the blender fixed pair as one 2-cell row with the Ignore paint mask switch outside the rack', () => {
    aquarelleActiveTool.value = 'blender';
    const tree = renderPanel();
    const fixedPair = rackRowsIn(tree).find((row) =>
      sliderRootsIn(row).some((root) => labelOf(root) === 'Blend strength'),
    );
    expect(fixedPair, 'Blend strength + Dilution share one rack row').toBeTruthy();
    expect(sliderRootsIn(fixedPair!).map(labelOf)).toEqual(['Blend strength', 'Dilution']);
    expect(sliderRootsIn(fixedPair!).map(themeOf)).toEqual(['rack-knob', 'rack-knob']);
    expect(cellsIn(fixedPair!)).toHaveLength(2);
    expect(spacersIn(fixedPair!), '2 cells + 2 spacers').toHaveLength(2);
    expect(
      rackRowsIn(tree).every((row) => findTestId(row, 'aquarelle-blend-ignore-mask') === undefined),
      'the switch row never joins the rack',
    ).toBe(true);
    expect(
      findTestId(tree, 'aquarelle-blend-ignore-mask'),
      'the Ignore paint mask switch still renders',
    ).toBeTruthy();
    const relief = groupOf(tree, 'relief');
    expect(sliderRootsIn(relief).map(labelOf)).toEqual([
      'Emboss',
      'Edge thickness',
      'Pressure thickness',
    ]);
    expect(cellsIn(relief)).toHaveLength(3);
    expect(spacersIn(relief), 'a 3-cell row justifies full width — no spacer').toHaveLength(0);
    expect(sliderRootsIn(tree), 'the fixed pair + the Relief triple').toHaveLength(5);
  });

  it('chunks the dab group: four rack-knob cells then Opacity jitter as a lone LED ladder row', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    const tree = renderPanel();
    const group = findTestId(tree, 'aquarelle-param-group-dabBrush');
    expect(group, 'the dab group renders on bristle-round').toBeTruthy();
    const roots = sliderRootsIn(group!);
    expect(roots.map(labelOf)).toEqual([
      'Dabs',
      'Spread',
      'Size jitter',
      'Rotation jitter',
      'Opacity jitter',
    ]);
    expect(roots.map(themeOf)).toEqual([
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'rack-knob',
      'led-ladder',
    ]);
    const rack = rackRowsIn(group!);
    expect(rack, 'the first four dab sliders form one 4-up row').toHaveLength(1);
    expect(sliderRootsIn(rack[0]!).map(labelOf)).toEqual([
      'Dabs',
      'Spread',
      'Size jitter',
      'Rotation jitter',
    ]);
    expect(cellsIn(rack[0]!)).toHaveLength(4);
    expect(spacersIn(rack[0]!)).toHaveLength(0);
    expect(
      cellsIn(group!).filter((cell) =>
        sliderRootsIn(cell).some((root) => labelOf(root) === 'Opacity jitter'),
      ),
      'the lone Opacity jitter row never sits in a rack cell',
    ).toHaveLength(0);
  });

  it('renders the Eraser Lift row (and Grain) as full-width LED ladder rows', () => {
    aquarelleActiveTool.value = 'lift';
    const tree = renderPanel();
    const eraser = groupOf(tree, 'eraser');
    expect(sliderRootsIn(eraser).map(labelOf)).toEqual(['Lift']);
    expect(
      themeOf(sliderRootsIn(eraser)[0]!),
      'the lone Eraser row is a LED ladder',
    ).toBe('led-ladder');
    expect(cellsIn(eraser)).toHaveLength(0);
    const grain = sliderRootsIn(tree).find((root) => labelOf(root) === 'Grain')!;
    expect(themeOf(grain)).toBe('led-ladder');
    expect(cellsIn(tree), 'no rack rows exist in the Eraser context').toHaveLength(0);
    expect(sliderRootsIn(tree)).toHaveLength(2);
  });

  it('renders no size text and 8 slider-stepper roots with no props; WatercolorModuleSection forwards leading', () => {
    const bare = renderPanel();
    expect(/\bsize\b/i.test(textContent(bare)), 'no size text without leading descriptors').toBe(
      false,
    );
    expect(sliderRootsIn(bare), '7 group rows + Grain').toHaveLength(8);

    // WatercolorModuleSection accepts optional leading and forwards it.
    const moduleNone = materialize(WatercolorModuleSection()) as TestVNode;
    expect(sliderRootsIn(moduleNone), 'zero-arg WatercolorModuleSection still renders the panel').toHaveLength(8);

    applyAquarelleMedium('acrylic');
    const withLeading = materialize(
      WatercolorModuleSection({ leading: [leadingSize, leadingMax] }),
    ) as TestVNode;
    const topRack = rackRowsIn(withLeading).find((row) =>
      sliderRootsIn(row).some((root) => labelOf(root) === 'Brush size'),
    );
    expect(topRack, 'the leading descriptors reach the panel through the module section').toBeTruthy();
    expect(sliderRootsIn(topRack!).map(labelOf)).toEqual(['Brush size', 'Max size', 'Opacity', 'Grain']);
  });
});

function stroke10721(points: readonly AquarellePoint[]): AquarelleStroke {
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
