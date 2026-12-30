// @vitest-environment node
// ============================================================
//  261230-7c0 — the right-sidebar Color tab sub-tab variant.
//
//  `RightPanelColorModesTab` replaces the bare `RightPanelColorTab` mount in
//  the sidebar Color tab: a `role="tablist"` row (Solid color | Auto color |
//  Photo reveal | Photo spray | Dab brush) wearing the sidebar tab chrome
//  (`.physics-paint-options-tabs` / `-tab`), text-only and 35 px tall
//  (261230-7c0 UAT round 1 chrome, round 2 removed the sub-tab glyphs — the
//  mode glyphs live in the parent top-pane Color tab). The active tab
//  follows the colour mode and activates it on click exactly like the
//  Auto-color menu accordion summary. The active panel renders ONLY the
//  active content: Solid color -> `RightPanelColorTab`, the other four reuse
//  the shared `PhysicsPaintAutoColorPanels` components.
//
//  Node-env vnode pins (PhysicsPaintAutoColorMenu.test.ts idiom): the prefs
//  bridge is spied so persistence is observable, the signals stay real, the
//  panel components are compared by identity (never expanded).
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';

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

vi.mock('../../../lib/paintPreferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/paintPreferences')>();
  return {
    ...actual,
    loadAutoColorPreferences: prefsBridge.load,
    saveAutoColorPreferences: prefsBridge.save,
  };
});

import { RightPanelColorModesTab } from './RightPanelColorModesTab';
import { RightPanelColorTab } from './RightPanelColorTab';
import {
  AutoColorPanel,
  DabBrushPanel,
  PhotoRevealPanel,
  PhotoSprayPanel,
} from './PhysicsPaintAutoColorPanels';
import { paintStore } from '../../../stores/paintStore';
import {
  aquarelleAutoColorEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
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

function collect(node: unknown, out: TestVNode[] = []): TestVNode[] {
  if (node === null || node === undefined || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const child of node) collect(child, out);
    return out;
  }
  if (typeof node !== 'object') return out;
  const vnode = node as TestVNode;
  out.push(vnode);
  const children = vnode.props?.children;
  if (children !== undefined) collect(children, out);
  return out;
}

const TAB_IDS = ['color', 'auto', 'reveal', 'spray', 'dab'] as const;
const TAB_LABELS = ['Solid color', 'Auto color', 'Photo reveal', 'Photo spray', 'Dab brush'];

type ModesTabProps = Parameters<typeof RightPanelColorModesTab>[0];

function renderModesTab(overrides: Partial<ModesTabProps> = {}): TestVNode[] {
  return collect(
    RightPanelColorModesTab({
      color: '#103c65',
      opacity: 0.8,
      onColorChange: vi.fn(),
      ...overrides,
    }),
  );
}

function tabsOf(nodes: TestVNode[]): TestVNode[] {
  return nodes.filter((node) => node.props?.role === 'tab');
}

function tabOf(nodes: TestVNode[], id: string): TestVNode {
  const tab = tabsOf(nodes).find((node) => node.props?.['data-color-mode'] === id);
  expect(tab, `tab "${id}" renders`).toBeDefined();
  return tab!;
}

function activeTabIds(nodes: TestVNode[]): string[] {
  return tabsOf(nodes)
    .filter((node) => node.props?.['aria-selected'] === true)
    .map((node) => String(node.props?.['data-color-mode']));
}

function panelOf(nodes: TestVNode[]): TestVNode {
  const panel = nodes.find((node) => node.props?.role === 'tabpanel');
  expect(panel, 'the tabpanel renders').toBeDefined();
  return panel!;
}

const PANEL_TYPES: ReadonlyArray<unknown> = [
  RightPanelColorTab,
  AutoColorPanel,
  PhotoRevealPanel,
  PhotoSprayPanel,
  DabBrushPanel,
];

function panelContentOf(nodes: TestVNode[]): TestVNode[] {
  return nodes.filter((node) => PANEL_TYPES.includes(node.type));
}

beforeEach(() => {
  prefsBridge.save.mockReset();
  prefsBridge.load.mockReset();
  setAquarelleAutoColorEnabled(false);
  setAquarelleAutoColorGridPx(4);
  setAquarelleAutoColorSource('canvas');
  setAquarelleAutoColorResamplePx(0);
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

describe('261230-7c0 RightPanelColorModesTab sub-tab row', () => {
  it('renders one Color modes tablist with five labelled tabs in order and the color panel by default', () => {
    // GREEN fixture fix (261230-7c0 deviation): the whole row is enabled here,
    // so the Photo spray gate needs photo tips availability (the spray-gate
    // case below pins the default-off state).
    aquarellePhotoTipsAvailable.value = true;
    const onColorChange = vi.fn();
    const onColorCommit = vi.fn();
    const nodes = renderModesTab({ color: '#103c65', opacity: 0.4, onColorChange, onColorCommit });

    const tablists = nodes.filter((node) => node.props?.role === 'tablist');
    expect(tablists).toHaveLength(1);
    const tablist = tablists[0]!;
    expect(tablist.props?.class).toBe('physics-paint-options-tabs physics-paint-color-mode-tabs');
    expect(tablist.props?.['aria-label']).toBe('Color modes');

    const tabs = tabsOf(nodes);
    expect(tabs).toHaveLength(5);
    expect(tabs.map((tab) => tab.props?.['data-color-mode'])).toEqual([...TAB_IDS]);
    tabs.forEach((tab, index) => {
      expect(tab.type).toBe('button');
      expect(tab.props?.type).toBe('button');
      expect(tab.props?.['aria-label']).toBe(TAB_LABELS[index]);
      expect(tab.props?.title).toBe(TAB_LABELS[index]);
      expect(tab.props?.['aria-selected']).toBe(index === 0);
      expect(tab.props?.class).toBe(
        `physics-paint-options-tab physics-paint-color-mode-tab${index === 0 ? ' active' : ''}`,
      );
      expect(tab.props?.disabled).toBe(false);
      // 261230-7c0 UAT round 2: text-only tabs — the mode glyphs moved to the
      // parent top-pane Color tab (pinned in PhysicsPaintRightPanel.test.ts).
      expect(tab.props?.children).toBe(TAB_LABELS[index]);
    });

    // One tabpanel labelled by the active sub-tab; only the Color panel renders.
    const panel = panelOf(nodes);
    expect(panel.props?.class).toBe('physics-paint-color-mode-panel');
    expect(panel.props?.['aria-label']).toBe('Solid color');
    const content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    const colorPanel = content[0]!;
    expect(colorPanel.type).toBe(RightPanelColorTab);
    expect(colorPanel.props?.color).toBe('#103c65');
    expect(colorPanel.props?.opacity).toBe(0.4);
    expect(colorPanel.props?.disabled).toBe(false);
    expect(colorPanel.props?.onColorChange).toBe(onColorChange);
    expect(colorPanel.props?.onColorCommit).toBe(onColorCommit);
  });

  it('the active sub-tab and panel follow aquarelleColorMode', () => {
    let nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['color']);
    expect(panelContentOf(nodes).map((node) => node.type)).toEqual([RightPanelColorTab]);
    expect(panelOf(nodes).props?.['aria-label']).toBe('Solid color');

    setAquarelleAutoColorEnabled(true);
    nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['auto']);
    expect(panelContentOf(nodes).map((node) => node.type)).toEqual([AutoColorPanel]);
    expect(panelOf(nodes).props?.['aria-label']).toBe('Auto color');
    expect(tabOf(nodes, 'auto').props?.class).toBe('physics-paint-options-tab physics-paint-color-mode-tab active');
    expect(tabOf(nodes, 'auto').props?.['aria-selected']).toBe(true);
    expect(tabOf(nodes, 'color').props?.class).toBe('physics-paint-options-tab physics-paint-color-mode-tab');
    expect(tabOf(nodes, 'color').props?.['aria-selected']).toBe(false);

    setAquarellePhotoRevealEnabled(true);
    nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['reveal']);
    expect(panelContentOf(nodes).map((node) => node.type)).toEqual([PhotoRevealPanel]);
    expect(panelOf(nodes).props?.['aria-label']).toBe('Photo reveal');
    expect(tabOf(nodes, 'reveal').props?.class).toBe('physics-paint-options-tab physics-paint-color-mode-tab active');

    setAquarellePhotoSprayEnabled(true);
    nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['spray']);
    expect(panelContentOf(nodes).map((node) => node.type)).toEqual([PhotoSprayPanel]);
    expect(panelOf(nodes).props?.['aria-label']).toBe('Photo spray');
    expect(tabOf(nodes, 'spray').props?.class).toBe('physics-paint-options-tab physics-paint-color-mode-tab active');

    // quick 261230-jsj: the fifth mode — Dab brush.
    setAquarelleDabBrushEnabled(true);
    nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['dab']);
    expect(panelContentOf(nodes).map((node) => node.type)).toEqual([DabBrushPanel]);
    expect(panelOf(nodes).props?.['aria-label']).toBe('Dab brush');
    expect(tabOf(nodes, 'dab').props?.class).toBe('physics-paint-options-tab physics-paint-color-mode-tab active');
    expect(tabOf(nodes, 'dab').props?.['aria-selected']).toBe(true);
    expect(tabOf(nodes, 'spray').props?.['aria-selected']).toBe(false);
  });
});

describe('261230-7c0 sub-tab activation law (same as the accordion summary)', () => {
  it('clicking the Auto color sub-tab enables Auto-color and persists once', async () => {
    const nodes = renderModesTab();
    const onClick = tabOf(nodes, 'auto').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: true,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
    // Next render: the Auto color sub-tab is active with the AutoColorPanel.
    const next = renderModesTab();
    expect(activeTabIds(next)).toEqual(['auto']);
    expect(panelContentOf(next).map((node) => node.type)).toEqual([AutoColorPanel]);
  });

  it('clicking the Photo reveal sub-tab arms reveal without persisting', async () => {
    const nodes = renderModesTab();
    const onClick = tabOf(nodes, 'reveal').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek(), 'stored Auto-color state untouched').toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
    const next = renderModesTab();
    expect(activeTabIds(next)).toEqual(['reveal']);
    expect(panelContentOf(next).map((node) => node.type)).toEqual([PhotoRevealPanel]);
  });

  it('clicking the Photo spray sub-tab arms spray, clears reveal + Auto-color and persists once', async () => {
    aquarellePhotoTipsAvailable.value = true;
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    const nodes = renderModesTab();
    const onClick = tabOf(nodes, 'spray').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({
      enabled: false,
      gridPx: 4,
      source: 'canvas',
      resamplePx: 0,
      photoRevealOpacity: null,
    });
    const next = renderModesTab();
    expect(activeTabIds(next)).toEqual(['spray']);
    expect(panelContentOf(next).map((node) => node.type)).toEqual([PhotoSprayPanel]);
  });

  it('clicking the Color sub-tab returns to manual paint: turns Auto-color OFF and persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    const nodes = renderModesTab();
    expect(activeTabIds(nodes)).toEqual(['auto']);
    const onClick = tabOf(nodes, 'color').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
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
    const next = renderModesTab();
    expect(activeTabIds(next)).toEqual(['color']);
    expect(panelContentOf(next).map((node) => node.type)).toEqual([RightPanelColorTab]);
  });

  it('clicking the already-active sub-tab is a no-op (no persist, no mode change)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    const nodes = renderModesTab();
    const colorClick = tabOf(nodes, 'color').props?.onClick as () => void;
    colorClick();
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    setAquarelleAutoColorEnabled(true);
    const autoNodes = renderModesTab();
    const autoClick = tabOf(autoNodes, 'auto').props?.onClick as () => void;
    autoClick();
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });
});

describe('261230-7c0 sub-tab gating and panel prop forwarding', () => {
  it('the Photo spray sub-tab is disabled by the spray gate and the disabled prop disables all five tabs', () => {
    // No photo tips availability -> spray disabled, others enabled.
    let nodes = renderModesTab();
    expect(tabOf(nodes, 'spray').props?.disabled).toBe(true);
    for (const id of ['color', 'auto', 'reveal', 'dab'] as const) {
      expect(tabOf(nodes, id).props?.disabled).toBe(false);
    }

    // quick 261230-jsj: the Dab brush gate has NO photo requirement — enabled
    // on brush + 'bristle-round' with availability false; enabled on the
    // Watercolor tool + a watercolor response; disabled on Lift, null tip,
    // 'pen', and the two cross-family pairs.
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(false);

    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(false);
    aquarelleActiveTool.value = 'brush';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(true);
    aquarelleSelectedTipId.value = 'bristle-round';
    aquarelleActiveTool.value = 'watercolor';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(true);
    aquarelleActiveTool.value = 'lift';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(true);
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = null;
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(true);
    aquarelleSelectedTipId.value = 'pen';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'dab').props?.disabled).toBe(true);
    aquarelleSelectedTipId.value = 'bristle-round';

    // Tips available + surface tip + non-lift tool -> spray enabled.
    aquarellePhotoTipsAvailable.value = true;
    nodes = renderModesTab();
    expect(tabOf(nodes, 'spray').props?.disabled).toBe(false);

    // Lift tool -> disabled.
    aquarelleActiveTool.value = 'lift';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'spray').props?.disabled).toBe(true);
    aquarelleActiveTool.value = 'brush';

    // Null selected tip -> disabled.
    aquarelleSelectedTipId.value = null;
    nodes = renderModesTab();
    expect(tabOf(nodes, 'spray').props?.disabled).toBe(true);

    // Non-surface tip -> disabled.
    aquarelleSelectedTipId.value = 'pen';
    nodes = renderModesTab();
    expect(tabOf(nodes, 'spray').props?.disabled).toBe(true);
    aquarelleSelectedTipId.value = 'bristle-round';

    // The disabled prop disables every tab (spray stays gated even when armed).
    aquarellePhotoTipsAvailable.value = true;
    nodes = renderModesTab({ disabled: true });
    for (const id of TAB_IDS) {
      expect(tabOf(nodes, id).props?.disabled).toBe(true);
    }
    expect(panelContentOf(nodes)[0]!.props?.disabled).toBe(true);
  });

  it('forwards photoSourceAvailable, photoRevealFollowOpacity and disabled to the active panel only', () => {
    // Auto color panel.
    setAquarelleAutoColorEnabled(true);
    let nodes = renderModesTab({ disabled: true });
    let content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(AutoColorPanel);
    expect(content[0]!.props?.disabled).toBe(true);
    expect(content[0]!.props?.photoSourceAvailable).toBe(true);

    nodes = renderModesTab({ photoSourceAvailable: false });
    content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(AutoColorPanel);
    expect(content[0]!.props?.photoSourceAvailable).toBe(false);
    expect(content[0]!.props?.disabled).toBe(false);

    // Photo reveal panel.
    setAquarellePhotoRevealEnabled(true);
    nodes = renderModesTab();
    content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(PhotoRevealPanel);
    expect(content[0]!.props?.photoRevealFollowOpacity).toBeNull();
    expect(content[0]!.props?.disabled).toBe(false);

    nodes = renderModesTab({ photoRevealFollowOpacity: 42, disabled: true });
    content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(PhotoRevealPanel);
    expect(content[0]!.props?.photoRevealFollowOpacity).toBe(42);
    expect(content[0]!.props?.disabled).toBe(true);

    // Photo spray panel.
    aquarellePhotoTipsAvailable.value = true;
    setAquarellePhotoSprayEnabled(true);
    nodes = renderModesTab({ photoRevealFollowOpacity: 42 });
    content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(PhotoSprayPanel);
    expect(content[0]!.props?.photoRevealFollowOpacity).toBe(42);
    expect(content[0]!.props?.disabled).toBe(false);

    nodes = renderModesTab({ disabled: true });
    content = panelContentOf(nodes);
    expect(content).toHaveLength(1);
    expect(content[0]!.type).toBe(PhotoSprayPanel);
    expect(content[0]!.props?.disabled).toBe(true);
    expect(content[0]!.props?.photoRevealFollowOpacity).toBeNull();
  });
});
