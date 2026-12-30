// @vitest-environment node
// ============================================================
//  quick 261218-qrc — the Auto-color dropdown (moved out of the right-sidebar
//  Color tab). 261230-7c0: renamed from PhysicsPaintAutoColorButton — the
//  menu is menu-only (no trigger, no anchor); the tools-rail FG colour thumb
//  (ForegroundBackgroundSwatch) toggles it and the wrapper carries no own
//  background (the accordions card is the single surface).
//  261229-srh — the dropdown is a four-accordion card (Color | Auto color |
//  Photo reveal | Photo spray) with the transient collapse state, the Color
//  accordion's MiniColorPickerBody and studioBar SliderSteppers. The three
//  mode panels live in the shared PhysicsPaintAutoColorPanels module.
//  quick 261230-jsj — a fifth accordion (Dab brush) joins the card; the
//  five-mode order is Color | Auto color | Photo reveal | Photo spray | Dab brush.
//
//  Node-env vnode pins (PhysicsPaintTextureMenu.test.ts idiom): hooks are
//  mocked (useRef → {current: initial}, useEffect → no-op), the prefs bridge
//  is spied so persistence is observable, the signals stay real.
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChevronDown, Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact';

const prefsBridge = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn<
    (prefs: {
      enabled: boolean;
      gridPx: 2 | 4 | 16;
      source: 'canvas' | 'photo';
      resamplePx: number;
      photoRevealOpacity: number | null;
    }) => Promise<void>
  >(),
}));

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useRef: (initial: unknown) => ({ current: initial }),
    useEffect: () => {},
    useLayoutEffect: () => {},
    useState: (initial: unknown) => [
      typeof initial === 'function' ? (initial as () => unknown)() : initial,
      () => {},
    ],
  };
});

vi.mock('../../../lib/paintPreferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/paintPreferences')>();
  return {
    ...actual,
    loadAutoColorPreferences: prefsBridge.load,
    saveAutoColorPreferences: prefsBridge.save,
  };
});

import { PhysicsPaintAutoColorMenu } from './PhysicsPaintAutoColorMenu';
import {
  AutoColorPanel,
  DabBrushPanel,
  PhotoRevealPanel,
  PhotoSprayPanel,
} from './PhysicsPaintAutoColorPanels';
import { MiniColorPickerBody } from '../../sidebar/MiniColorPickerPopover';
import { paintStore } from '../../../stores/paintStore';
import {
  aquarelleAccordionIdForColorMode,
  aquarelleAutoColorAccordionCollapsed,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorMenuOpen,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoRevealOpacity,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorAccordionCollapsed,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarelleDabBrushEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoRevealOpacity,
  setAquarellePhotoSprayEnabled,
} from './aquarelleAutoColor';
import {
  aquarelleActiveTool,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTipId,
} from './aquarelleRecordState';

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

// 261230-7c0: the three mode panels moved into the shared
// PhysicsPaintAutoColorPanels module — collect() expands panel vnodes the
// way it expands children so per-accordion scopes keep seeing their controls.
const PANEL_COMPONENTS = new Set<unknown>([AutoColorPanel, PhotoRevealPanel, PhotoSprayPanel, DabBrushPanel]);

function collect(node: unknown, out: TestVNode[] = []): TestVNode[] {
  if (node === null || node === undefined || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const child of node) collect(child, out);
    return out;
  }
  if (typeof node !== 'object') return out;
  const vnode = node as TestVNode;
  out.push(vnode);
  if (PANEL_COMPONENTS.has(vnode.type)) {
    collect((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props), out);
    return out;
  }
  const children = vnode.props?.children;
  if (children !== undefined) collect(children, out);
  return out;
}

function textOf(node: TestVNode): string {
  const children = node.props?.children;
  if (children === undefined || children === null || typeof children === 'boolean') return '';
  if (Array.isArray(children)) {
    return children
      .map((child) =>
        typeof child === 'object' && child !== null
          ? textOf(child as TestVNode)
          : String(child ?? ''),
      )
      .join('');
  }
  if (typeof children === 'object') return textOf(children as TestVNode);
  return String(children);
}

function buttonByText(nodes: TestVNode[], label: string): TestVNode {
  const node = nodes.find((n) => n.type === 'button' && textOf(n) === label);
  expect(node, `button "${label}" renders`).toBeDefined();
  return node!;
}

// 261229-srh — accordion helpers (replace the tab-era tabs/tabByText/
// leadingIcon/tabPanels helpers). All five panels are always mounted, so
// every per-panel lookup is scoped to its accordion root.
const ACCORDION_IDS = ['color', 'auto', 'reveal', 'spray', 'dab'] as const;

function accordionOf(nodes: TestVNode[], id: string): TestVNode {
  const node = nodes.find(
    (n) => n.props?.class === 'physics-paint-auto-color-accordion' && n.props?.['data-accordion'] === id,
  );
  expect(node, `accordion "${id}" renders`).toBeDefined();
  return node!;
}

function scoped(nodes: TestVNode[], id: string): TestVNode[] {
  return collect(accordionOf(nodes, id));
}

function summaryOf(nodes: TestVNode[], id: string): TestVNode {
  const root = accordionOf(nodes, id);
  const summary = collect(root).find(
    (n) => n.type === 'button' && n.props?.class === 'physics-paint-auto-color-accordion-summary',
  );
  expect(summary, `accordion "${id}" summary renders`).toBeDefined();
  expect(summary!.props?.type).toBe('button');
  // The summary aria-expanded mirrors the root data-open.
  expect(summary!.props?.['aria-expanded']).toBe(root.props?.['data-open'] === 'true');
  return summary!;
}

function summaryLabelOf(nodes: TestVNode[], id: string): string {
  const label = scoped(nodes, id).find(
    (node) => node.props?.class === 'physics-paint-auto-color-accordion-label',
  );
  expect(label, `accordion "${id}" label renders`).toBeDefined();
  return textOf(label!);
}

function headingOf(nodes: TestVNode[], id: string): TestVNode {
  const heading = scoped(nodes, id).find(
    (node) => node.props?.class === 'physics-paint-auto-color-accordion-heading',
  );
  expect(heading, `accordion "${id}" heading renders`).toBeDefined();
  return heading!;
}

function leadIconOf(nodes: TestVNode[], id: string): TestVNode {
  const heading = headingOf(nodes, id);
  const children = heading.props?.children;
  expect(Array.isArray(children), 'heading children are [lead, label]').toBe(true);
  const lead = (children as unknown[])[0] as TestVNode;
  expect(typeof lead === 'object' && lead !== null, 'lead is a vnode').toBe(true);
  return lead;
}

function isOpen(nodes: TestVNode[], id: string): boolean {
  return accordionOf(nodes, id).props?.['data-open'] === 'true';
}

function openIds(nodes: TestVNode[]): string[] {
  return ACCORDION_IDS.filter((id) => isOpen(nodes, id));
}

const COMPONENT_SOURCE = readFileSync(resolve(__dirname, 'PhysicsPaintAutoColorMenu.tsx'), 'utf8');
const PANELS_SOURCE = readFileSync(resolve(__dirname, 'PhysicsPaintAutoColorPanels.tsx'), 'utf8');
const COMBINED_SOURCE = `${COMPONENT_SOURCE}\n${PANELS_SOURCE}`;
const CSS_SOURCE = readFileSync(resolve(__dirname, '..', 'physicsPaintStudio.css'), 'utf8');

function cssBlock(selector: string): string {
  const start = CSS_SOURCE.indexOf(selector);
  expect(start, `${selector} rule must exist`).toBeGreaterThan(-1);
  const end = CSS_SOURCE.indexOf('}', start);
  return end === -1 ? '' : CSS_SOURCE.slice(start, end + 1);
}

beforeEach(() => {
  prefsBridge.save.mockReset();
  prefsBridge.load.mockReset();
  setAquarelleAutoColorEnabled(false);
  setAquarelleAutoColorGridPx(4);
  setAquarelleAutoColorSource('canvas');
  setAquarelleAutoColorResamplePx(0);
  setAquarelleAutoColorMenuOpen(false);
  // 261229-srh: the collapse export lands with the implementation — the
  // typeof guard keeps the RED run failing on the planned assertions instead
  // of every beforeEach hook.
  if (typeof setAquarelleAutoColorAccordionCollapsed === 'function') {
    setAquarelleAutoColorAccordionCollapsed(null);
  }
  setAquarellePhotoRevealEnabled(false);
  setAquarellePhotoRevealOpacity(null);
  setAquarellePhotoSprayEnabled(false);
  // quick 261230-jsj: RED-run guard (the dab export lands with the implementation).
  if (typeof setAquarelleDabBrushEnabled === 'function') setAquarelleDabBrushEnabled(false);
  paintStore.setForeground('#103c65');
  aquarellePhotoTips.value = {
    count: 5,
    spread: 0.5,
    sizeJitter: 0.4,
    rotationJitter: 1,
    opacityJitter: 1,
  };
  aquarellePhotoTipsAvailable.value = false;
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleActiveTool.value = 'brush';
});

describe('quick 261218-qrc PhysicsPaintAutoColorMenu', () => {
  it('the closed menu renders null; the open root is the menu wrapper (no trigger button, no anchor)', () => {
    expect(PhysicsPaintAutoColorMenu({ disabled: false })).toBeNull();
    expect(PhysicsPaintAutoColorMenu({ disabled: true })).toBeNull();

    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const menu = nodes[0];
    expect(menu?.props?.class).toBe('physics-paint-auto-color-menu');
    expect(menu?.props?.role).toBe('menu');
    expect(menu?.props?.['aria-label']).toBe('Auto-color options');
    expect(nodes.some((node) => node.props?.['data-auto-color-trigger'] !== undefined)).toBe(false);
    expect(nodes.some((node) => node.props?.['aria-haspopup'] !== undefined)).toBe(false);
    expect(nodes.some((node) => node.props?.class === 'physics-paint-auto-color-anchor')).toBe(false);
  });

  it('open menu renders the five-accordion card, the Auto color panel settings and the signal marks', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));

    const menu = nodes.find((node) => node.props?.class === 'physics-paint-auto-color-menu');
    expect(menu, 'menu renders while open').toBeDefined();
    expect(nodes[0], 'the menu wrapper is the root — no anchor, no trigger').toBe(menu);
    expect(menu!.props?.role).toBe('menu');
    expect(menu!.props?.['aria-label']).toBe('Auto-color options');

    // 261230-jsj: one accordion card holding five roots in fixed order.
    const card = nodes.find((node) => node.props?.class === 'physics-paint-auto-color-accordions');
    expect(card, 'accordion card renders').toBeDefined();
    const roots = nodes.filter((node) => node.props?.class === 'physics-paint-auto-color-accordion');
    expect(roots).toHaveLength(5);
    expect(roots.map((root) => root.props?.['data-accordion'])).toEqual([
      'color',
      'auto',
      'reveal',
      'spray',
      'dab',
    ]);

    // Only the active mode's accordion is expanded; the rest are collapsed.
    expect(openIds(nodes)).toEqual(['auto']);
    expect(isOpen(nodes, 'auto')).toBe(true);
    expect(summaryOf(nodes, 'auto').props?.['aria-expanded']).toBe(true);
    for (const id of ['color', 'reveal', 'spray', 'dab'] as const) {
      expect(isOpen(nodes, id)).toBe(false);
      expect(summaryOf(nodes, id).props?.['aria-expanded']).toBe(false);
    }

    // Summary labels via the label span (the Color summary also carries its hex meta).
    expect(summaryLabelOf(nodes, 'color')).toBe('Color');
    expect(summaryLabelOf(nodes, 'auto')).toBe('Auto color');
    expect(summaryLabelOf(nodes, 'reveal')).toBe('Photo reveal');
    expect(summaryLabelOf(nodes, 'spray')).toBe('Photo spray');
    expect(summaryLabelOf(nodes, 'dab')).toBe('Dab brush');

    // 261229-srh: Color leads with the 14 px foreground dot, the modes with
    // their 14 px aria-hidden icons.
    const colorLead = leadIconOf(nodes, 'color');
    expect(colorLead.props?.class).toBe('physics-paint-auto-color-color-dot');
    expect((colorLead.props?.style as Record<string, string>)?.backgroundColor).toBe(
      paintStore.foregroundColor.peek(),
    );
    expect(colorLead.props?.['aria-hidden']).toBe('true');

    const autoIcon = leadIconOf(nodes, 'auto');
    expect(autoIcon.type).toBe(Image);
    expect(autoIcon.props?.size).toBe(14);
    expect(autoIcon.props?.color).toBe('#f59e0b');
    expect(autoIcon.props?.['aria-hidden']).toBe('true');
    const revealIcon = leadIconOf(nodes, 'reveal');
    expect(revealIcon.type).toBe(ImagePlus);
    expect(revealIcon.props?.size).toBe(14);
    expect(revealIcon.props?.color).toBe('#38bdf8');
    expect(revealIcon.props?.['aria-hidden']).toBe('true');
    const sprayIcon = leadIconOf(nodes, 'spray');
    expect(sprayIcon.type).toBe(SprayCan);
    expect(sprayIcon.props?.size).toBe(14);
    expect(sprayIcon.props?.color).toBe('#a78bfa');
    expect(sprayIcon.props?.['aria-hidden']).toBe('true');
    const dabIcon = leadIconOf(nodes, 'dab');
    expect(dabIcon.type).toBe(Paintbrush);
    expect(dabIcon.props?.size).toBe(14);
    expect(dabIcon.props?.color).toBe('#f472b6');
    expect(dabIcon.props?.['aria-hidden']).toBe('true');

    // Every summary carries a 12 px ChevronDown with its class, aria-hidden.
    for (const id of ACCORDION_IDS) {
      const chevron = scoped(nodes, id).find(
        (node) => node.props?.class === 'physics-paint-auto-color-accordion-chevron',
      );
      expect(chevron, `accordion "${id}" chevron renders`).toBeDefined();
      expect(chevron!.type).toBe(ChevronDown);
      expect(chevron!.props?.size).toBe(12);
      expect(chevron!.props?.['aria-hidden']).toBe('true');
    }

    // Color carries the hex meta on the right ONLY while collapsed (auto is
    // the open accordion here -> the Color meta renders).
    const colorMeta = scoped(nodes, 'color').find(
      (node) => node.props?.class === 'physics-paint-auto-color-accordion-meta',
    );
    expect(colorMeta, 'Color hex meta renders while collapsed').toBeDefined();
    expect(textOf(colorMeta!)).toBe(paintStore.foregroundColor.peek());

    // All five panels always render (CSS-collapsed), each with body + body-inner.
    const panels = nodes.filter(
      (node) => node.props?.class === 'physics-paint-auto-color-accordion-panel',
    );
    expect(panels).toHaveLength(5);
    for (const root of roots) {
      const scope = collect(root);
      expect(scope.some((node) => node.props?.class === 'physics-paint-auto-color-accordion-panel')).toBe(true);
      expect(scope.some((node) => node.props?.class === 'physics-paint-auto-color-accordion-body')).toBe(true);
      expect(scope.some((node) => node.props?.class === 'physics-paint-auto-color-accordion-body-inner')).toBe(true);
    }

    // No tab ARIA survives the accordion rewrite.
    expect(nodes.some((node) => node.props?.role === 'tablist')).toBe(false);
    expect(nodes.some((node) => node.props?.role === 'tab')).toBe(false);
    expect(nodes.some((node) => node.props?.role === 'tabpanel')).toBe(false);
    expect(nodes.some((node) => node.props?.['aria-selected'] !== undefined)).toBe(false);

    // Auto color panel: captions + equal-segment tracks + the signal marks.
    const autoScope = scoped(nodes, 'auto');
    const captions = autoScope.filter(
      (node) => node.props?.class === 'physics-paint-auto-color-caption',
    );
    expect(captions.map((caption) => textOf(caption))).toEqual(['Sample size', 'Sample source']);

    const sizeRow = autoScope.find((node) => node.props?.['aria-label'] === 'Auto-color sample size');
    expect(sizeRow, 'sample-size segmented track').toBeDefined();
    expect(sizeRow!.props?.class).toBe('physics-paint-auto-color-segmented-track');
    expect(sizeRow!.props?.role).toBe('group');
    for (const label of ['2 px', '4 px', '16 px']) {
      const button = buttonByText(autoScope, label);
      const active = label === '4 px';
      expect(button.props?.['aria-pressed'], `${label} pressed`).toBe(active);
      expect(String(button.props?.class)).toBe(
        `physics-paint-segmented-button${active ? ' active' : ''}`,
      );
    }

    const sourceRow = autoScope.find((node) => node.props?.['aria-label'] === 'Auto-color sample source');
    expect(sourceRow, 'sample-source segmented track').toBeDefined();
    expect(sourceRow!.props?.class).toBe('physics-paint-auto-color-segmented-track');
    expect(sourceRow!.props?.role).toBe('group');
    const canvasButton = buttonByText(autoScope, 'Canvas');
    const photoButton = buttonByText(autoScope, 'Photo');
    expect(canvasButton.props?.['aria-pressed']).toBe(true);
    expect(String(canvasButton.props?.class)).toContain(' active');
    expect(canvasButton.props?.title).toBe('Sample the visible canvas (paint included)');
    expect(photoButton.props?.['aria-pressed']).toBe(false);
    expect(String(photoButton.props?.class)).not.toContain(' active');
    expect(photoButton.props?.title).toBe('Sample the photo only');

    // The active marks follow the signals on the next render.
    setAquarelleAutoColorGridPx(16);
    setAquarelleAutoColorSource('photo');
    const next = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const nextAuto = scoped(next, 'auto');
    expect(buttonByText(nextAuto, '16 px').props?.['aria-pressed']).toBe(true);
    expect(String(buttonByText(nextAuto, '16 px').props?.class)).toContain(' active');
    expect(buttonByText(nextAuto, '4 px').props?.['aria-pressed']).toBe(false);
    expect(buttonByText(nextAuto, 'Photo').props?.['aria-pressed']).toBe(true);
    expect(buttonByText(nextAuto, 'Canvas').props?.['aria-pressed']).toBe(false);

    // Normal mode opens the Color accordion and hides its collapsed hex meta.
    setAquarelleAutoColorEnabled(false);
    const normal = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(normal)).toEqual(['color']);
    expect(
      scoped(normal, 'color').some(
        (node) => node.props?.class === 'physics-paint-auto-color-accordion-meta',
      ),
    ).toBe(false);
  });

  it('clicking 16 px sets gridPx 16, keeps the menu open and persists once', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(2);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const onClick = buttonByText(nodes, '16 px').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleAutoColorGridPx.peek()).toBe(16);
    expect(aquarelleAutoColorMenuOpen.peek(), 'the menu stays open').toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 16,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
  });

  it('clicking Photo sets source photo, keeps the menu open and persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const onClick = buttonByText(nodes, 'Photo').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleAutoColorSource.peek()).toBe('photo');
    expect(aquarelleAutoColorMenuOpen.peek(), 'the menu stays open').toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: true,
      gridPx: 4,
      source: 'photo',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
  });

  it('clicking the Photo reveal summary is session-only: reveal ON, stored Auto-color state untouched, menu open, never persists', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const revealSummary = summaryOf(nodes, 'reveal');
    expect(revealSummary.props?.['aria-expanded']).toBe(false);
    const onClick = revealSummary.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek(), 'stored Auto-color state untouched').toBe(false);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    // Next render: only the Photo reveal accordion is expanded.
    const revealed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(revealed)).toEqual(['reveal']);
    expect(summaryOf(revealed, 'reveal').props?.['aria-expanded']).toBe(true);
    expect(isOpen(revealed, 'auto')).toBe(false);
    expect(summaryOf(revealed, 'auto').props?.['aria-expanded']).toBe(false);
  });

  it('clicking the Auto color summary sets enabled, persists once, clears reveal and keeps the menu open', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const autoSummary = summaryOf(nodes, 'auto');
    expect(autoSummary.props?.['aria-expanded']).toBe(false);
    const onClick = autoSummary.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: true,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });

    const back = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(back)).toEqual(['auto']);
    expect(summaryOf(back, 'auto').props?.['aria-expanded']).toBe(true);
    expect(isOpen(back, 'reveal')).toBe(false);
  });

  it('disabled natively disables every menu control', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    for (const id of ACCORDION_IDS) {
      expect(summaryOf(nodes, id).props?.disabled).toBe(true);
    }
    const menuButtons = nodes.filter((node) => node.type === 'button');
    expect(menuButtons.length, 'five summaries + three sizes + two sources + two Default resets').toBe(12);
    for (const button of menuButtons) expect(button.props?.disabled).toBe(true);
    const slider = nodes.find((node) => node.props?.ariaLabel === 'Auto-color re-sample distance');
    expect(slider, 'Re-sample SliderStepper renders').toBeDefined();
    expect(slider!.props?.disabled).toBe(true);
  });

  it('pins the capture-phase close listeners, the trigger exemption and the open-state signal', () => {
    expect(COMPONENT_SOURCE).toContain('aquarelleAutoColorMenuOpen');
    expect(COMPONENT_SOURCE).toContain('data-auto-color-trigger');
    expect(COMPONENT_SOURCE).toContain("target.closest('[data-auto-color-trigger]')");
    expect(COMPONENT_SOURCE).toContain("window.addEventListener('pointerdown', onPointerDown, true);");
    expect(COMPONENT_SOURCE).toContain("window.addEventListener('keydown', onKeyDown, true);");
    expect(COMPONENT_SOURCE).toContain("if (event.key !== 'Escape') return;");
    expect(COMPONENT_SOURCE).toContain('event.preventDefault();');
    expect(COMPONENT_SOURCE).toContain('event.stopPropagation();');
    expect(COMPONENT_SOURCE).toContain('}, [open]);');
    expect(COMPONENT_SOURCE).not.toContain('useState');
    // No render-body signal writes.
    expect(COMPONENT_SOURCE).not.toMatch(/\.value\s*=(?!=)/);
  });

  it('261230-7c0: pins the positioning-only menu wrapper CSS — the accordions card is the single surface', () => {
    const menuRule = cssBlock('.physics-paint-auto-color-menu {');
    expect(menuRule).toContain('position: absolute');
    expect(menuRule).toContain('left: calc(100% + 10px)');
    expect(menuRule).toContain('top: 50%');
    expect(menuRule).toContain('transform: translateY(-50%)');
    expect(menuRule).toContain('z-index: 80');
    expect(menuRule).toContain('width: 288px');
    // One background only: the wrapper drops its own surface.
    expect(menuRule).not.toContain('background:');
    expect(menuRule).not.toContain('right:');
    expect(menuRule).not.toContain('border-radius:');
    expect(menuRule).not.toContain('padding:');
    expect(menuRule).not.toContain('border:');
    expect(menuRule).not.toContain('box-shadow:');
    // The retired trigger anchor, cue rules and stack-rise rule are gone.
    expect(CSS_SOURCE).not.toContain('.physics-paint-auto-color-anchor');
    expect(CSS_SOURCE).not.toContain('.physics-paint-auto-color-button');
    expect(CSS_SOURCE).not.toContain(':has(.physics-paint-auto-color-menu)');
    expect(CSS_SOURCE).not.toContain('is-photo-spray');
    expect(CSS_SOURCE).not.toContain('is-photo-reveal');
  });

  it('greys the Photo source and defaults Canvas when the key carries no photo script (quick 261218-vgz UAT round 7)', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('photo');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false, photoSourceAvailable: false }));
    const canvasButton = buttonByText(nodes, 'Canvas');
    const photoButton = buttonByText(nodes, 'Photo');
    expect(photoButton.props?.disabled).toBe(true);
    expect(photoButton.props?.['aria-pressed']).toBe(false);
    expect(String(photoButton.props?.class)).not.toContain('active');
    expect(photoButton.props?.title).toBe('No photo script on this key');
    expect(canvasButton.props?.disabled).toBe(false);
    expect(canvasButton.props?.['aria-pressed']).toBe(true);
    expect(String(canvasButton.props?.class)).toContain(' active');

    // With a photo script the persisted photo source works as before.
    setAquarelleAutoColorMenuOpen(true);
    const available = collect(PhysicsPaintAutoColorMenu({ disabled: false, photoSourceAvailable: true }));
    expect(buttonByText(available, 'Photo').props?.disabled).toBe(false);
    expect(buttonByText(available, 'Photo').props?.['aria-pressed']).toBe(true);
    expect(buttonByText(available, 'Photo').props?.title).toBe('Sample the photo only');
  });
});

// 261229-srh — activation + collapse laws: the active mode's accordion is
// expanded when the menu opens; clicking it collapses (mode stays active);
// clicking another summary re-activates and clears the collapse.
describe('261229-srh accordion collapse and Color live pick', () => {
  it('the open accordion mirrors aquarelleAccordionIdForColorMode for the four colour modes', () => {
    setAquarelleAutoColorMenuOpen(true);
    expect(aquarelleAccordionIdForColorMode('normal')).toBe('color');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['color']);

    aquarellePhotoSprayEnabled.value = true;
    expect(aquarelleAccordionIdForColorMode('spray')).toBe('spray');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['spray']);

    setAquarelleAutoColorEnabled(true);
    expect(aquarelleAccordionIdForColorMode('auto')).toBe('auto');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['auto']);

    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleAccordionIdForColorMode('photo')).toBe('reveal');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['reveal']);
  });

  it('clicking the active summary collapses it without changing the mode; a second click re-expands', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(nodes)).toEqual(['auto']);

    const collapse = summaryOf(nodes, 'auto').props?.onClick as () => void;
    collapse();
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBe('auto');
    expect(aquarelleAutoColorEnabled.peek(), 'the mode stays active').toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    const collapsed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    for (const id of ACCORDION_IDS) {
      expect(isOpen(collapsed, id), `${id} closed`).toBe(false);
      expect(summaryOf(collapsed, id).props?.['aria-expanded']).toBe(false);
    }

    const expand = summaryOf(collapsed, 'auto').props?.onClick as () => void;
    expand();
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBeNull();
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['auto']);
  });

  it('clicking another summary while collapsed re-activates and opens that accordion', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const collapsing = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    (summaryOf(collapsing, 'auto').props?.onClick as () => void)();
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBe('auto');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual([]);

    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const revealClick = summaryOf(nodes, 'reveal').props?.onClick as () => void;
    revealClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek(), 'stored Auto-color state untouched').toBe(true);
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBeNull();
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['reveal']);
  });

  it('re-asserting the menu open clears the collapse so the active accordion renders open', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    (summaryOf(nodes, 'auto').props?.onClick as () => void)();
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBe('auto');
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual([]);

    setAquarelleAutoColorMenuOpen(true);
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBeNull();
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['auto']);
  });

  it('the Color summary activates manual paint: turns Auto-color OFF, clears reveal/spray and persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(nodes)).toEqual(['auto']);
    const colorClick = summaryOf(nodes, 'color').props?.onClick as () => void;
    colorClick();
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
    expect(openIds(collect(PhysicsPaintAutoColorMenu({ disabled: false })))).toEqual(['color']);
  });

  it('clicking the Color summary while already in normal mode persists nothing', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(nodes)).toEqual(['color']);
    // The open Color summary collapses on click (never a save, mode stays normal).
    (summaryOf(nodes, 'color').props?.onClick as () => void)();
    expect(aquarelleAutoColorAccordionCollapsed.peek()).toBe('color');
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('the Color accordion renders one MiniColorPickerBody; a live pick sets the foreground and calls onManualColorChange', () => {
    const onManualColorChange = vi.fn<(color: string) => void>();
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false, onManualColorChange }));
    const pickers = scoped(nodes, 'color').filter((node) => node.type === MiniColorPickerBody);
    expect(pickers).toHaveLength(1);
    expect(nodes.filter((node) => node.type === MiniColorPickerBody), 'only the Color panel hosts the picker').toHaveLength(1);
    const picker = pickers[0]!;
    expect(picker.props?.initialColor).toBe(paintStore.foregroundColor.peek());
    expect(picker.props?.onBoxRelease).toBeUndefined();
    const onColorChange = picker.props?.onColorChange as (color: string) => void;
    expect(onColorChange).toBeTypeOf('function');
    onColorChange('#225577');
    expect(paintStore.foregroundColor.peek()).toBe('#225577');
    expect(onManualColorChange).toHaveBeenCalledWith('#225577');

    // Without the optional seam prop the live pick still writes the store.
    setAquarelleAutoColorMenuOpen(true);
    const bare = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const barePicker = scoped(bare, 'color').find((node) => node.type === MiniColorPickerBody);
    expect(barePicker, 'MiniColorPickerBody renders without the seam prop').toBeDefined();
    expect(() =>
      (barePicker!.props?.onColorChange as (color: string) => void)('#336699'),
    ).not.toThrow();
    expect(paintStore.foregroundColor.peek()).toBe('#336699');
  });
});

// quick 261227-ikj — the Re-sample row in the Auto-color mini dropdown.
describe('quick 261227-ikj Re-sample row', () => {
  function resampleSlider(nodes: TestVNode[]): TestVNode {
    const slider = nodes.find((node) => node.props?.ariaLabel === 'Auto-color re-sample distance');
    expect(slider, 'Re-sample SliderStepper renders').toBeDefined();
    return slider!;
  }

  it('the open menu exposes the Re-sample SliderStepper with label, value, bounds, step and studioBar', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const slider = resampleSlider(nodes);
    expect(slider.props?.label).toBe('Re-sample');
    expect(slider.props?.value).toBe(0);
    expect(slider.props?.min).toBe(0);
    expect(slider.props?.max).toBe(200);
    expect(slider.props?.step).toBe(1);
    expect(slider.props?.precision).toBe(0);
    expect(slider.props?.disabled).toBe(false);
    expect(slider.props?.studioBar).toBe(true);

    // A non-default signal value renders through the value prop.
    setAquarelleAutoColorResamplePx(60);
    const next = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(resampleSlider(next).props?.value).toBe(60);
  });

  it('the re-sample SliderStepper is natively disabled when the button is disabled', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    expect(resampleSlider(nodes).props?.disabled).toBe(true);
  });

  it('onChange sets the signal and leaves the menu open with no save until commit; onCommit persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorSource('photo');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const slider = resampleSlider(nodes);
    const onChange = slider.props?.onChange as (value: number) => void;
    expect(onChange).toBeTypeOf('function');
    onChange(60);
    expect(aquarelleAutoColorResamplePx.peek()).toBe(60);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    // A slider gesture streams onChange — nothing persists until the commit boundary.
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    const onCommit = slider.props?.onCommit as () => void;
    expect(onCommit).toBeTypeOf('function');
    onCommit();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: true,
      gridPx: 4,
      source: 'photo',
      resamplePx: 60,
      photoRevealOpacity: null,
    });
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
  });
});

// quick 261228-qv5 + 261229-srh — the Photo opacity override row and its
// Default reset, scoped to their accordion panels (all panels always mount).
describe('quick 261228-qv5 + 261229-srh Photo opacity row and Default reset', () => {
  function photoOpacitySlider(nodes: TestVNode[]): TestVNode {
    const slider = nodes.find((node) => node.props?.ariaLabel === 'Photo reveal opacity override');
    expect(slider, 'Photo opacity SliderStepper renders').toBeDefined();
    return slider!;
  }

  function opacityResetButton(nodes: TestVNode[]): TestVNode {
    const node = nodes.find(
      (n) => n.type === 'button' && n.props?.class === 'physics-paint-auto-color-photo-opacity-reset',
    );
    expect(node, 'Default reset button renders').toBeDefined();
    return node!;
  }

  it('the closed menu renders no accordions; the open menu renders all five roots and opens the active mode', () => {
    const closed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(closed.some((node) => node.props?.class === 'physics-paint-auto-color-accordion')).toBe(false);
    expect(closed.some((node) => node.props?.['data-accordion'] !== undefined)).toBe(false);

    setAquarelleAutoColorMenuOpen(true);
    const open = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(open.filter((node) => node.props?.class === 'physics-paint-auto-color-accordion')).toHaveLength(5);
    expect(openIds(open)).toEqual(['color']);

    setAquarelleAutoColorEnabled(true);
    const auto = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(auto)).toEqual(['auto']);

    setAquarellePhotoRevealEnabled(true);
    const revealed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(revealed)).toEqual(['reveal']);
  });

  it('each accordion renders only its own settings (scoped per accordion root)', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));

    // Auto color scope: the sample size/source tracks + Re-sample; no Photo
    // opacity row, no Default, no mini palette.
    const autoScope = scoped(nodes, 'auto');
    expect(autoScope.some((node) => node.props?.['aria-label'] === 'Auto-color sample size')).toBe(true);
    expect(autoScope.some((node) => node.props?.['aria-label'] === 'Photo reveal opacity override')).toBe(false);
    expect(autoScope.some((node) => node.props?.class === 'physics-paint-auto-color-photo-opacity-reset')).toBe(false);
    expect(autoScope.some((node) => node.type === MiniColorPickerBody)).toBe(false);

    // Reveal scope: Photo opacity + Default; no sample rows, no spray rows.
    const revealScope = scoped(nodes, 'reveal');
    expect(photoOpacitySlider(revealScope)).toBeDefined();
    expect(opacityResetButton(revealScope)).toBeDefined();
    expect(revealScope.some((node) => node.props?.['aria-label'] === 'Auto-color sample size')).toBe(false);
    expect(revealScope.some((node) => node.props?.['aria-label'] === 'Auto-color re-sample distance')).toBe(false);
    expect(revealScope.some((node) => node.props?.['aria-label'] === 'Photo spray dabs')).toBe(false);

    // Color scope: the inline mini palette; no sliders.
    const colorScope = scoped(nodes, 'color');
    expect(colorScope.some((node) => node.props?.['aria-label'] === 'Auto-color re-sample distance')).toBe(false);
    expect(colorScope.some((node) => node.props?.['aria-label'] === 'Photo reveal opacity override')).toBe(false);
  });

  it('the Photo opacity SliderStepper shows the override, else the Studio follow percent, else 0', () => {
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);

    // Following with the Studio-resolved percent.
    const follow = collect(
      PhysicsPaintAutoColorMenu({ disabled: false, photoRevealFollowOpacity: 40 }),
    );
    const slider = photoOpacitySlider(scoped(follow, 'reveal'));
    expect(slider.props?.label).toBe('Photo opacity');
    expect(slider.props?.value).toBe(40);
    expect(slider.props?.min).toBe(0);
    expect(slider.props?.max).toBe(100);
    expect(slider.props?.step).toBe(1);
    expect(slider.props?.precision).toBe(0);
    expect(slider.props?.disabled).toBe(false);

    // Nothing resolves -> 0.
    const zero = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(photoOpacitySlider(scoped(zero, 'reveal')).props?.value).toBe(0);

    // An override wins over the follow percent.
    setAquarellePhotoRevealOpacity(60);
    const overridden = collect(
      PhysicsPaintAutoColorMenu({ disabled: false, photoRevealFollowOpacity: 40 }),
    );
    expect(photoOpacitySlider(scoped(overridden, 'reveal')).props?.value).toBe(60);
  });

  it('onChange sets the override with no save; onCommit persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const slider = photoOpacitySlider(scoped(nodes, 'reveal'));
    const onChange = slider.props?.onChange as (value: number) => void;
    expect(onChange).toBeTypeOf('function');
    onChange(70);
    expect(aquarellePhotoRevealOpacity.peek()).toBe(70);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    const onCommit = slider.props?.onCommit as () => void;
    expect(onCommit).toBeTypeOf('function');
    onCommit();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: true,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: 70,
    });
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
  });

  it('the Default reset is disabled while following, enabled with an override, and resets to null persisting once', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);

    // Following (override null): disabled.
    const following = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const followingReset = opacityResetButton(scoped(following, 'reveal'));
    expect(followingReset.props?.disabled).toBe(true);
    expect(followingReset.props?.title).toBe('Follow the compositing opacity');
    expect(textOf(followingReset)).toBe('Default');

    // Override set: enabled; a click returns to follow and persists once.
    setAquarellePhotoRevealOpacity(70);
    const overridden = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const reset = opacityResetButton(scoped(overridden, 'reveal'));
    expect(reset.props?.disabled).toBe(false);
    const onClick = reset.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealOpacity.peek()).toBeNull();
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
  });

  it('the reveal summary and its slider + Default natively disable with the component disabled prop', () => {
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    expect(summaryOf(nodes, 'reveal').props?.disabled).toBe(true);
    expect(photoOpacitySlider(scoped(nodes, 'reveal')).props?.disabled).toBe(true);
    expect(opacityResetButton(scoped(nodes, 'reveal')).props?.disabled).toBe(true);
  });

  it('pins the accordion markup, activation law and Photo opacity row in the component source', () => {
    for (const literal of ['color', 'auto', 'reveal', 'spray', 'dab']) {
      expect(
        (COMPONENT_SOURCE.match(new RegExp(`data-accordion="${literal}"`, 'g')) ?? []).length,
        `one data-accordion="${literal}"`,
      ).toBe(1);
    }
    // Menu-side pins (the 261230-7c0 menu module owns the accordion shell).
    expect(COMPONENT_SOURCE).toContain('aria-expanded');
    expect(COMPONENT_SOURCE).toContain('data-open');
    expect(COMPONENT_SOURCE).toContain('aquarelleAutoColorAccordionCollapsed');
    expect(COMPONENT_SOURCE).toContain('setAquarelleAutoColorAccordionCollapsed');
    expect(COMPONENT_SOURCE).toContain('aquarelleAccordionIdForColorMode');
    expect(COMPONENT_SOURCE).toContain('MiniColorPickerBody');
    expect(COMPONENT_SOURCE).toContain('paintStore.setForeground(color)');
    expect(COMPONENT_SOURCE).toContain('onManualColorChange?.(color)');
    // Shared panel pins — pinned against the menu + panels union (the four
    // panels moved to PhysicsPaintAutoColorPanels.tsx in 261230-7c0).
    expect(COMBINED_SOURCE).toContain('studioBar');
    expect(COMBINED_SOURCE).toContain('Auto color');
    expect(COMBINED_SOURCE).toContain('Photo reveal');
    expect(COMBINED_SOURCE).toContain('Photo spray');
    // quick 261230-jsj: the fifth accordion — Dab brush.
    expect(COMBINED_SOURCE).toContain('Dab brush');
    expect(COMBINED_SOURCE).toContain('setAquarelleDabBrushEnabled(true)');
    expect(COMBINED_SOURCE).toContain('autoColorDabDisabled');
    expect(COMBINED_SOURCE).toContain('ariaLabel="Dab brush dabs"');
    expect(COMBINED_SOURCE).toContain('ariaLabel="Dab brush opacity jitter"');
    expect(COMBINED_SOURCE).toContain('deactivateAquarelleAutoColorForManualPick');
    expect(COMBINED_SOURCE).toContain('setAquarellePhotoRevealEnabled(true)');
    expect(COMBINED_SOURCE).toContain('setAquarellePhotoSprayEnabled(true)');
    expect(COMBINED_SOURCE).toContain('setAquarellePhotoTips(');
    expect(COMBINED_SOURCE).toContain('setAquarelleAutoColorEnabled(true)');
    expect(COMBINED_SOURCE).toContain('persistAquarelleAutoColor()');
    expect(COMBINED_SOURCE).toContain('setAquarellePhotoRevealOpacity(');
    expect(COMBINED_SOURCE).toContain('label="Photo opacity"');
    expect(COMBINED_SOURCE).toContain('ariaLabel="Photo reveal opacity override"');
    expect(COMBINED_SOURCE).toContain('min={0}');
    expect(COMBINED_SOURCE).toContain('max={100}');
    expect(COMBINED_SOURCE).toContain('step={1}');
    expect(COMBINED_SOURCE).toContain('precision={0}');
    expect(COMBINED_SOURCE).toContain('photoRevealFollowOpacity');
    expect(COMBINED_SOURCE).toContain('photoRevealOpacity ?? photoRevealFollowOpacity ?? 0');
    expect(COMBINED_SOURCE).toContain('disabled={disabled || unavailable}');
    expect(COMBINED_SOURCE).toContain('disabled={disabled || photoRevealOpacity === null}');
    expect((COMBINED_SOURCE.match(/role="switch"/g) ?? []).length, 'zero role=switch').toBe(0);
    expect(COMBINED_SOURCE).not.toContain('type="checkbox"');
    expect(COMBINED_SOURCE).not.toContain('physics-paint-photo-reference-mode-switch');
    expect(COMBINED_SOURCE).not.toContain('toggleAquarellePhotoReveal');
    expect(COMBINED_SOURCE).not.toContain('disabled || reveal');
    // Negative pins: the tab-strip ARIA and classes are gone.
    expect(COMBINED_SOURCE).not.toContain('role="tablist"');
    expect(COMBINED_SOURCE).not.toContain('role="tab"');
    expect(COMBINED_SOURCE).not.toContain('role="tabpanel"');
    expect(COMBINED_SOURCE).not.toContain('aria-selected');
    expect(COMBINED_SOURCE).not.toContain('physics-paint-auto-color-tabs');
    expect(COMBINED_SOURCE).not.toContain('physics-paint-auto-color-tab-panel');
    expect(COMBINED_SOURCE).not.toContain('physics-paint-options-tab');
    // 261230-7c0: the retired trigger moved to the tools-rail FG swatch — the
    // menu module carries no trigger button, no anchor and no Palette import.
    expect(COMPONENT_SOURCE).not.toContain('Palette');
    expect(COMPONENT_SOURCE).not.toContain('physics-paint-auto-color-anchor');
    expect(COMPONENT_SOURCE).not.toContain('data-auto-color-trigger=');
    expect(COMPONENT_SOURCE).not.toContain('role="tablist"');
  });

  it('pins the accordion CSS tokens and the reset-button classes', () => {
    const menuRule = cssBlock('.physics-paint-auto-color-menu {');
    expect(menuRule).toContain('width: 288px');
    expect(menuRule).toContain('left: calc(100% + 10px)');
    expect(menuRule).not.toContain('background:');
    expect(menuRule).not.toContain('border-radius:');
    expect(menuRule).not.toContain('padding:');
    expect(menuRule).not.toContain('right:');
    const accordions = cssBlock('.physics-paint-auto-color-accordions {');
    expect(accordions).toContain('background: #1a222c');
    expect(accordions).toContain('border: 1px solid #2a3540');
    expect(accordions).toContain('border-radius: 10px');
    const summary = cssBlock('.physics-paint-auto-color-accordion-summary {');
    expect(summary).toContain('height: 36px');
    expect(summary).toContain('font-size: 12px');
    expect(summary).toContain('font-weight: 600');
    expect(summary).toContain('color: #7e8894');
    const openSummary = cssBlock(
      ".physics-paint-auto-color-accordion[data-open='true'] .physics-paint-auto-color-accordion-summary {",
    );
    expect(openSummary).toContain('color: #ffffff');
    const chevron = cssBlock('.physics-paint-auto-color-accordion-chevron {');
    expect(chevron).toContain('color: #7e8894');
    const openChevron = cssBlock(
      ".physics-paint-auto-color-accordion[data-open='true'] .physics-paint-auto-color-accordion-chevron {",
    );
    expect(openChevron).toContain('rotate(180deg)');
    const meta = cssBlock('.physics-paint-auto-color-accordion-meta {');
    expect(meta).toContain('color: #6e7986');
    expect(meta).toContain('font-size: 11px');
    const dot = cssBlock('.physics-paint-auto-color-color-dot {');
    expect(dot).toContain('width: 14px');
    expect(dot).toContain('height: 14px');
    const panel = cssBlock('.physics-paint-auto-color-accordion-panel {');
    expect(panel).toContain('grid-template-rows: 0fr');
    const openPanel = cssBlock(
      ".physics-paint-auto-color-accordion[data-open='true'] .physics-paint-auto-color-accordion-panel {",
    );
    expect(openPanel).toContain('grid-template-rows: 1fr');
    const body = cssBlock('.physics-paint-auto-color-accordion-body {');
    expect(body).toContain('min-height: 0');
    expect(body).toContain('overflow: hidden');
    const bodyInner = cssBlock('.physics-paint-auto-color-accordion-body-inner {');
    expect(bodyInner).toContain('gap: 8px');
    expect(bodyInner).toContain('padding: 2px 10px 10px');
    const caption = cssBlock('.physics-paint-auto-color-caption {');
    expect(caption).toContain('color: #7e8894');
    expect(caption).toContain('font-size: 11px');
    const track = cssBlock('.physics-paint-auto-color-segmented-track {');
    // 261230-7c0 UAT round 1 (artist): the track matches the tip-mode-group
    // band pair — the old #141a21 read too dark under the sidebar surface.
    expect(track).toContain('background: #343638');
    expect(track).toContain('border: 1px solid #5a5e63');
    expect(track).toContain('border-radius: 8px');
    const scopedButton = cssBlock('.physics-paint-auto-color-segmented-track .physics-paint-segmented-button {');
    expect(scopedButton).toContain('flex: 1 1 0');
    const scopedActive = cssBlock(
      '.physics-paint-auto-color-segmented-track .physics-paint-segmented-button.active {',
    );
    expect(scopedActive).toContain('background: #365ed6');
    const miniOverride = cssBlock(
      '.physics-paint-auto-color-accordion-body-inner .physics-paint-mini-color-box-wrap {',
    );
    expect(miniOverride).toContain('height: 116px');
    expect(miniOverride).toContain('border-radius: 8px');
    const reset = cssBlock('.physics-paint-auto-color-photo-opacity-reset {');
    expect(reset).toContain('width: 100%');
    expect(reset).toContain('height: 28px');
    const geometryReset = cssBlock('.physics-paint-photo-reference-geometry-reset {');
    expect(geometryReset).toContain('height: 24px');
    expect(CSS_SOURCE).not.toContain('.physics-paint-auto-color-tabs');
    expect(CSS_SOURCE).not.toContain('.physics-paint-auto-color-tab-panel');
    expect(CSS_SOURCE).toContain('.physics-paint-auto-color-photo-opacity-reset');
  });
});

// 261229-m9x — the Photo spray colour mode: the third accordion and its five-row panel.
describe('261229-m9x Photo spray accordion and panel', () => {
  function spraySummaryOf(nodes: TestVNode[]): TestVNode {
    return summaryOf(nodes, 'spray');
  }

  function spraySlider(nodes: TestVNode[], ariaLabel: string): TestVNode {
    const slider = nodes.find((node) => node.props?.ariaLabel === ariaLabel);
    expect(slider, `${ariaLabel} SliderStepper renders`).toBeDefined();
    return slider!;
  }

  function sprayPhotoOpacityReset(nodes: TestVNode[]): TestVNode {
    const node = nodes.find(
      (n) => n.type === 'button' && n.props?.class === 'physics-paint-auto-color-photo-opacity-reset',
    );
    expect(node, 'Default reset button renders').toBeDefined();
    return node!;
  }

  const SPRAY_SLIDER_LABELS = [
    'Photo spray dabs',
    'Photo spray spread',
    'Photo spray size jitter',
    'Photo spray rotation jitter',
    'Photo spray opacity jitter',
  ];

  it('the Photo spray summary is natively disabled without availability, on lift, or for a null / non-surface tip', () => {
    setAquarelleAutoColorMenuOpen(true);

    // No availability -> disabled.
    const unavailable = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(unavailable).props?.disabled).toBe(true);
    expect(spraySummaryOf(unavailable).props?.['aria-expanded']).toBe(false);

    // Available + surface tip + non-lift -> enabled.
    aquarellePhotoTipsAvailable.value = true;
    const enabled = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(enabled).props?.disabled).toBe(false);

    // Lift tool -> disabled.
    aquarelleActiveTool.value = 'lift';
    const lift = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(lift).props?.disabled).toBe(true);
    aquarelleActiveTool.value = 'brush';

    // Null selected tip -> disabled.
    aquarelleSelectedTipId.value = null;
    const noTip = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(noTip).props?.disabled).toBe(true);

    // Non-surface tip -> disabled.
    aquarelleSelectedTipId.value = 'pen';
    const nonSurface = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(nonSurface).props?.disabled).toBe(true);

    // Surface tip again -> enabled.
    aquarelleSelectedTipId.value = 'bristle-round';
    const back = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(spraySummaryOf(back).props?.disabled).toBe(false);
  });

  it('clicking the Photo spray summary arms the spray (reveal cleared, auto OFF, persisted once) and opens the spray accordion', async () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const spraySummary = spraySummaryOf(nodes);
    expect(spraySummary.props?.['aria-expanded']).toBe(false);
    const onClick = spraySummary.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });

    // Next render: only the Photo spray accordion is open.
    const sprayed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(sprayed)).toEqual(['spray']);
    expect(summaryOf(sprayed, 'spray').props?.['aria-expanded']).toBe(true);
    expect(isOpen(sprayed, 'auto')).toBe(false);
    expect(isOpen(sprayed, 'reveal')).toBe(false);
  });

  it('the Photo spray panel exposes the five SliderStepper rows with labels, values and bounds', () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const sprayScope = scoped(nodes, 'spray');

    const dabs = spraySlider(sprayScope, 'Photo spray dabs');
    expect(dabs.props?.label).toBe('Dabs');
    expect(dabs.props?.value).toBe(5);
    expect(dabs.props?.min).toBe(2);
    expect(dabs.props?.max).toBe(8);
    expect(dabs.props?.step).toBe(1);
    expect(dabs.props?.precision).toBe(0);
    expect(dabs.props?.disabled).toBe(false);

    const rows: Array<[string, string, number]> = [
      ['Photo spray spread', 'Spread', 50],
      ['Photo spray size jitter', 'Size jitter', 40],
      ['Photo spray rotation jitter', 'Rotation jitter', 100],
      ['Photo spray opacity jitter', 'Opacity jitter', 100],
    ];
    for (const [ariaLabel, label, value] of rows) {
      const slider = spraySlider(sprayScope, ariaLabel);
      expect(slider.props?.label).toBe(label);
      expect(slider.props?.value).toBe(value);
      expect(slider.props?.min).toBe(0);
      expect(slider.props?.max).toBe(100);
      expect(slider.props?.step).toBe(1);
      expect(slider.props?.precision).toBe(0);
      expect(slider.props?.disabled).toBe(false);
    }

    // The values follow the signals on the next render.
    aquarellePhotoTips.value = {
      count: 3,
      spread: 0.25,
      sizeJitter: 0.1,
      rotationJitter: 0.5,
      opacityJitter: 0,
    };
    const next = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const nextScope = scoped(next, 'spray');
    expect(spraySlider(nextScope, 'Photo spray dabs').props?.value).toBe(3);
    expect(spraySlider(nextScope, 'Photo spray spread').props?.value).toBe(25);
    expect(spraySlider(nextScope, 'Photo spray size jitter').props?.value).toBe(10);
    expect(spraySlider(nextScope, 'Photo spray rotation jitter').props?.value).toBe(50);
    expect(spraySlider(nextScope, 'Photo spray opacity jitter').props?.value).toBe(0);
  });

  it('2026-12-29 orb-2: the Photo spray panel carries the shared Photo opacity row (Cmd + drag) reading and writing the reveal override', async () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    setAquarellePhotoRevealOpacity(null);
    const nodes = collect(PhysicsPaintAutoColorMenu({
      disabled: false,
      photoRevealFollowOpacity: 40,
    }));

    // Each Photo opacity row + Default reset is scoped to its own accordion:
    // exactly one slider and one Default in the spray scope, and one each in
    // the reveal scope.
    const sprayScope = scoped(nodes, 'spray');
    const revealScope = scoped(nodes, 'reveal');
    expect(sprayScope.filter((n) => n.props?.ariaLabel === 'Photo reveal opacity override')).toHaveLength(1);
    expect(sprayScope.filter((n) => n.props?.class === 'physics-paint-auto-color-photo-opacity-reset')).toHaveLength(1);
    expect(revealScope.filter((n) => n.props?.ariaLabel === 'Photo reveal opacity override')).toHaveLength(1);
    expect(revealScope.filter((n) => n.props?.class === 'physics-paint-auto-color-photo-opacity-reset')).toHaveLength(1);

    // Following: the row shows the resolved compositing percent; Default disabled.
    const slider = spraySlider(sprayScope, 'Photo reveal opacity override');
    expect(slider.props?.label).toBe('Photo opacity');
    expect(slider.props?.value).toBe(40);
    expect(slider.props?.min).toBe(0);
    expect(slider.props?.max).toBe(100);
    expect(slider.props?.disabled).toBe(false);
    const reset = sprayPhotoOpacityReset(sprayScope);
    expect(reset.props?.disabled).toBe(true);

    // onChange writes the SHARED reveal override and never persists.
    (slider.props?.onChange as (value: number) => void)(62);
    expect(aquarellePhotoRevealOpacity.peek()).toBe(62);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    // Override set: the row reads it; onCommit persists once; Default resets to null.
    const overridden = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const overriddenScope = scoped(overridden, 'spray');
    const overriddenSlider = spraySlider(overriddenScope, 'Photo reveal opacity override');
    expect(overriddenSlider.props?.value).toBe(62);
    (overriddenSlider.props?.onCommit as () => void)();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: 62,
    });
    const enabledReset = sprayPhotoOpacityReset(overriddenScope);
    expect(enabledReset.props?.disabled).toBe(false);
    (enabledReset.props?.onClick as () => void)();
    expect(aquarellePhotoRevealOpacity.peek()).toBeNull();
  });

  it('the Photo spray row onChange calls setAquarellePhotoTips with the partial and never persists', async () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const sprayScope = scoped(nodes, 'spray');

    (spraySlider(sprayScope, 'Photo spray dabs').props?.onChange as (value: number) => void)(7);
    expect(aquarellePhotoTips.peek()).toEqual({
      count: 7,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
    (spraySlider(sprayScope, 'Photo spray spread').props?.onChange as (value: number) => void)(20);
    expect(aquarellePhotoTips.peek().spread).toBe(0.2);
    (spraySlider(sprayScope, 'Photo spray size jitter').props?.onChange as (value: number) => void)(15);
    expect(aquarellePhotoTips.peek().sizeJitter).toBe(0.15);
    (spraySlider(sprayScope, 'Photo spray rotation jitter').props?.onChange as (value: number) => void)(35);
    expect(aquarellePhotoTips.peek().rotationJitter).toBe(0.35);
    (spraySlider(sprayScope, 'Photo spray opacity jitter').props?.onChange as (value: number) => void)(80);
    expect(aquarellePhotoTips.peek().opacityJitter).toBe(0.8);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('the Photo spray rows are natively disabled with the component disabled prop or when the accordion is unavailable', () => {
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);

    const disabled = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    for (const ariaLabel of SPRAY_SLIDER_LABELS) {
      expect(spraySlider(scoped(disabled, 'spray'), ariaLabel).props?.disabled).toBe(true);
    }

    // Spray reached while unavailable (e.g. the key changed) -> rows disabled by the accordion gate.
    const unavailable = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    for (const ariaLabel of SPRAY_SLIDER_LABELS) {
      expect(spraySlider(scoped(unavailable, 'spray'), ariaLabel).props?.disabled).toBe(true);
    }

    // Available + enabled -> the rows follow.
    aquarellePhotoTipsAvailable.value = true;
    const live = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    for (const ariaLabel of SPRAY_SLIDER_LABELS) {
      expect(spraySlider(scoped(live, 'spray'), ariaLabel).props?.disabled).toBe(false);
    }
  });

  it('only the active accordion is data-open; reveal still wins over spray when both are armed', () => {
    setAquarelleAutoColorMenuOpen(true);

    const normal = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(normal)).toEqual(['color']);

    setAquarelleAutoColorEnabled(true);
    const auto = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(auto)).toEqual(['auto']);

    setAquarellePhotoSprayEnabled(true);
    const spray = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(spray)).toEqual(['spray']);
    // 2026-12-29 orb-2: the spray accordion carries the shared Photo opacity row
    // (Cmd + drag is a plain photo print) beside the five spray rows.
    expect(scoped(spray, 'spray').some((node) => node.props?.ariaLabel === 'Photo reveal opacity override')).toBe(true);
    expect(scoped(spray, 'spray').some((node) => node.props?.['aria-label'] === 'Auto-color sample size')).toBe(false);
    expect(scoped(spray, 'auto').some((node) => node.props?.['aria-label'] === 'Auto-color sample size')).toBe(true);

    // Directly arranging reveal + spray (bypassing the setters' mutual clearing):
    // reveal wins the open accordion.
    setAquarellePhotoRevealEnabled(true);
    aquarellePhotoSprayEnabled.value = true;
    const both = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(both)).toEqual(['reveal']);
    expect(isOpen(both, 'spray')).toBe(false);
    expect(summaryOf(both, 'reveal').props?.['aria-expanded']).toBe(true);
  });

  it('pins the spray panel source reads and the retired trigger cues', () => {
    expect(PANELS_SOURCE).toContain('setAquarellePhotoSprayEnabled(true)');
    expect(PANELS_SOURCE).toContain('aquarelleSelectedTipId');
    expect(PANELS_SOURCE).toContain('aquarelleActiveTool');
    expect(PANELS_SOURCE).toContain('isSurfaceBristleResponseId');
    expect(PANELS_SOURCE).toContain('autoColorSprayDisabled');
    expect(COMPONENT_SOURCE).toContain('aquarellePhotoSprayEnabled');
    expect(COMPONENT_SOURCE).toContain('AutoColorPanel');
    expect(COMPONENT_SOURCE).toContain('PhotoRevealPanel');
    expect(COMPONENT_SOURCE).toContain('PhotoSprayPanel');
    expect(COMPONENT_SOURCE).toContain('activateAutoColorMode');
    expect(COMPONENT_SOURCE).toContain('autoColorSprayDisabled');
    // 261230-7c0: the trigger cue CSS and its title copy are retired with the
    // trigger button — the tools-rail FG swatch owns the toggle now.
    expect(COMPONENT_SOURCE).not.toContain('is-photo-spray');
    expect(PANELS_SOURCE).not.toContain('is-photo-spray');
    expect(COMBINED_SOURCE).not.toContain('Photo spray on — press R or pick Auto color to paint again');
    expect(CSS_SOURCE).not.toContain('.physics-paint-auto-color-button.is-photo-spray');
  });
});

// 261229-srh — every SliderStepper in the open menu uses the studioBar variant.
describe('261229-srh studioBar SliderSteppers', () => {
  it('every SliderStepper in the open menu uses the studioBar variant (8 total)', () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const labels = [
      'Auto-color re-sample distance',
      'Photo reveal opacity override',
      'Photo spray dabs',
      'Photo spray spread',
      'Photo spray size jitter',
      'Photo spray rotation jitter',
      'Photo spray opacity jitter',
    ];
    const sliders = nodes.filter(
      (node) =>
        typeof node.props?.ariaLabel === 'string' &&
        labels.includes(node.props.ariaLabel as string),
    );
    expect(sliders, '8 SliderSteppers across the four panels').toHaveLength(8);
    for (const slider of sliders) {
      expect(slider.props?.studioBar, `${String(slider.props?.ariaLabel)} studioBar`).toBe(true);
    }
  });
});

// quick 261230-jsj — the fifth accordion: Dab brush (no photo requirement;
// Medium surface responses + Watercolor responses both qualify).
describe('quick 261230-jsj Dab brush accordion and panel', () => {
  function dabSummaryOf(nodes: TestVNode[]): TestVNode {
    return summaryOf(nodes, 'dab');
  }

  function dabSlider(nodes: TestVNode[], ariaLabel: string): TestVNode {
    const slider = nodes.find((node) => node.props?.ariaLabel === ariaLabel);
    expect(slider, `${ariaLabel} SliderStepper renders`).toBeDefined();
    return slider!;
  }

  const DAB_SLIDER_LABELS = [
    'Dab brush dabs',
    'Dab brush spread',
    'Dab brush size jitter',
    'Dab brush rotation jitter',
    'Dab brush opacity jitter',
  ];

  it('the Dab brush summary is enabled WITHOUT photo availability on Medium and Watercolor tips, and disabled otherwise', () => {
    setAquarelleAutoColorMenuOpen(true);
    // Photo availability is false (beforeEach) — the dab has NO photo requirement.
    expect(aquarellePhotoTipsAvailable.peek()).toBe(false);

    // Medium tool + surface-bristle response -> enabled.
    const brushMedium = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(brushMedium).props?.disabled).toBe(false);

    // Watercolor tool + watercolor response -> enabled.
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    const watercolorTool = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(watercolorTool).props?.disabled).toBe(false);

    // Cross family: Medium tool + watercolor response -> disabled.
    aquarelleActiveTool.value = 'brush';
    const crossBrush = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(crossBrush).props?.disabled).toBe(true);

    // Cross family: Watercolor tool + surface-bristle response -> disabled.
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'bristle-round';
    const crossWatercolor = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(crossWatercolor).props?.disabled).toBe(true);

    // Back to a valid pair.
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';

    // Lift tool -> disabled.
    aquarelleActiveTool.value = 'lift';
    const lift = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(lift).props?.disabled).toBe(true);
    aquarelleActiveTool.value = 'brush';

    // Null selected tip -> disabled.
    aquarelleSelectedTipId.value = null;
    const noTip = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(noTip).props?.disabled).toBe(true);

    // Non-dab tip ('pen') -> disabled.
    aquarelleSelectedTipId.value = 'pen';
    const nonDab = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(nonDab).props?.disabled).toBe(true);

    // Back to a valid pair -> enabled.
    aquarelleSelectedTipId.value = 'bristle-round';
    const back = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(dabSummaryOf(back).props?.disabled).toBe(false);

    // Component disabled prop disables the summary.
    const disabledProp = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    expect(dabSummaryOf(disabledProp).props?.disabled).toBe(true);
  });

  it('the Dab brush panel exposes the five SliderStepper rows with labels, values and bounds (no Photo opacity row, no Default reset)', () => {
    setAquarelleDabBrushEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const dabScope = scoped(nodes, 'dab');

    const dabs = dabSlider(dabScope, 'Dab brush dabs');
    expect(dabs.props?.label).toBe('Dabs');
    expect(dabs.props?.value).toBe(5);
    expect(dabs.props?.min).toBe(2);
    expect(dabs.props?.max).toBe(8);
    expect(dabs.props?.step).toBe(1);
    expect(dabs.props?.precision).toBe(0);
    expect(dabs.props?.disabled).toBe(false);
    expect(dabs.props?.studioBar).toBe(true);

    const rows: Array<[string, string, number]> = [
      ['Dab brush spread', 'Spread', 50],
      ['Dab brush size jitter', 'Size jitter', 40],
      ['Dab brush rotation jitter', 'Rotation jitter', 100],
      ['Dab brush opacity jitter', 'Opacity jitter', 100],
    ];
    for (const [ariaLabel, label, value] of rows) {
      const slider = dabSlider(dabScope, ariaLabel);
      expect(slider.props?.label).toBe(label);
      expect(slider.props?.value).toBe(value);
      expect(slider.props?.min).toBe(0);
      expect(slider.props?.max).toBe(100);
      expect(slider.props?.step).toBe(1);
      expect(slider.props?.precision).toBe(0);
      expect(slider.props?.disabled).toBe(false);
      expect(slider.props?.studioBar).toBe(true);
    }

    // Exactly the five dab rows — no Photo opacity override, no Default reset.
    const dabRows = dabScope.filter(
      (node) =>
        typeof node.props?.ariaLabel === 'string' &&
        (node.props.ariaLabel as string).startsWith('Dab brush '),
    );
    expect(dabRows).toHaveLength(5);
    expect(dabScope.some((node) => node.props?.ariaLabel === 'Photo reveal opacity override')).toBe(false);
    expect(
      dabScope.some((node) => node.props?.class === 'physics-paint-auto-color-photo-opacity-reset'),
    ).toBe(false);

    // The values follow the signals on the next render.
    aquarellePhotoTips.value = {
      count: 3,
      spread: 0.25,
      sizeJitter: 0.1,
      rotationJitter: 0.5,
      opacityJitter: 0,
    };
    const next = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const nextScope = scoped(next, 'dab');
    expect(dabSlider(nextScope, 'Dab brush dabs').props?.value).toBe(3);
    expect(dabSlider(nextScope, 'Dab brush spread').props?.value).toBe(25);
    expect(dabSlider(nextScope, 'Dab brush size jitter').props?.value).toBe(10);
    expect(dabSlider(nextScope, 'Dab brush rotation jitter').props?.value).toBe(50);
    expect(dabSlider(nextScope, 'Dab brush opacity jitter').props?.value).toBe(0);
  });

  it('the Dab brush row onChange calls setAquarellePhotoTips with the partial and never persists', async () => {
    setAquarelleDabBrushEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const dabScope = scoped(nodes, 'dab');

    (dabSlider(dabScope, 'Dab brush dabs').props?.onChange as (value: number) => void)(7);
    expect(aquarellePhotoTips.peek()).toEqual({
      count: 7,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
    (dabSlider(dabScope, 'Dab brush spread').props?.onChange as (value: number) => void)(20);
    expect(aquarellePhotoTips.peek().spread).toBe(0.2);
    (dabSlider(dabScope, 'Dab brush size jitter').props?.onChange as (value: number) => void)(15);
    expect(aquarellePhotoTips.peek().sizeJitter).toBe(0.15);
    (dabSlider(dabScope, 'Dab brush rotation jitter').props?.onChange as (value: number) => void)(35);
    expect(aquarellePhotoTips.peek().rotationJitter).toBe(0.35);
    (dabSlider(dabScope, 'Dab brush opacity jitter').props?.onChange as (value: number) => void)(80);
    expect(aquarellePhotoTips.peek().opacityJitter).toBe(0.8);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('clicking the Dab brush summary activates the dab mode (spray cleared, open dab accordion)', () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    const dabSummary = dabSummaryOf(nodes);
    expect(dabSummary.props?.['aria-expanded']).toBe(false);
    const onClick = dabSummary.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);

    // Next render: only the Dab brush accordion is open.
    const dabbed = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    expect(openIds(dabbed)).toEqual(['dab']);
    expect(summaryOf(dabbed, 'dab').props?.['aria-expanded']).toBe(true);
    expect(isOpen(dabbed, 'spray')).toBe(false);
  });

  it('the Dab brush rows are natively disabled with the component disabled prop or on the Lift tool', () => {
    setAquarelleDabBrushEnabled(true);
    setAquarelleAutoColorMenuOpen(true);

    const disabled = collect(PhysicsPaintAutoColorMenu({ disabled: true }));
    for (const ariaLabel of DAB_SLIDER_LABELS) {
      expect(dabSlider(scoped(disabled, 'dab'), ariaLabel).props?.disabled).toBe(true);
    }

    // Lift tool -> rows disabled by the dab gate.
    aquarelleActiveTool.value = 'lift';
    const lift = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    for (const ariaLabel of DAB_SLIDER_LABELS) {
      expect(dabSlider(scoped(lift, 'dab'), ariaLabel).props?.disabled).toBe(true);
    }
    aquarelleActiveTool.value = 'brush';

    // Valid pair + enabled -> the rows follow.
    const live = collect(PhysicsPaintAutoColorMenu({ disabled: false }));
    for (const ariaLabel of DAB_SLIDER_LABELS) {
      expect(dabSlider(scoped(live, 'dab'), ariaLabel).props?.disabled).toBe(false);
    }
  });
});
