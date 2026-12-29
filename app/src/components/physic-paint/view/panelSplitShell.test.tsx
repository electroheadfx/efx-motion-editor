/**
 * 56-02 (D-02, D-05, D-14): the shared/module panel-split shell — shared block
 * always visible, module-only block drains per activeModule.
 *
 * Render tests materialize the vnode tree (no DOM environment — same pattern
 * as NumericStepper.test.tsx / PhysicsPaintRightPanel.test.ts).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { WatercolorModuleSection } from './WatercolorModuleSection';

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

vi.mock('../../sidebar/PaintModeSelector', () => ({
  PaintModeSelector: () => ({ type: 'div', props: { 'data-testid': 'paint-mode-selector', children: 'PaintModeSelector' } }),
  FxBrushConvertBar: () => null,
}));

vi.mock('../../../stores/paintStore', () => ({
  paintStore: {
    activePaintMode: { value: 'flat' },
    brushStyle: { value: 'flat' },
    setActivePaintMode: () => {},
    setBrushStyle: () => {},
    setPaintBgColor: () => {},
    paintVersion: { value: 0 },
    markDirty: () => {},
    _notifyVisualChange: () => {},
    invalidateFrameFxCache: () => {},
    refreshFrameFx: () => {},
  },
}));

vi.mock('../../../stores/layerStore', () => ({
  layerStore: { selectedLayerId: { peek: () => null }, updateLayer: () => {} },
}));

vi.mock('../../../stores/timelineStore', () => ({
  timelineStore: { currentFrame: { peek: () => 0 } },
}));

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
    if (typeof current === 'string' || typeof current === 'number') { parts.push(String(current)); return; }
    if (!current || typeof current !== 'object') return;
    if (Array.isArray(current)) { for (const child of current) walkText(child); return; }
    walkText((current as TestVNode).props?.children);
  };
  walkText(node);
  return parts.join(' ');
}

/** Text content with one data-testid subtree left out (261229-fu7: the Photo
 *  tips group's own row labels legitimately live in this shell). */
function textContentExcluding(node: unknown, testId: string): string {
  const parts: string[] = [];
  const walkText = (current: unknown) => {
    if (typeof current === 'string' || typeof current === 'number') { parts.push(String(current)); return; }
    if (!current || typeof current !== 'object') return;
    if (Array.isArray(current)) { for (const child of current) walkText(child); return; }
    const vnode = current as TestVNode;
    if (vnode.props?.['data-testid'] === testId) return;
    walkText(vnode.props?.children);
  };
  walkText(node);
  return parts.join(' ');
}

describe('panel split shell — module-only block', () => {
  it('watercolor branch does not render the Brush param bag', () => {
    const tree = materialize(WatercolorModuleSection()) as TestVNode;
    const text = textContent(tree);
    // Brush param bag labels must never appear in the watercolor shell.
    expect(text).not.toContain('Shape detail');
    expect(text).not.toContain('Blending');
    // 261229-fu7: 'Spread' is now also the Photo tips group's row label in
    // this shell — the Brush bag label stays absent everywhere outside it.
    expect(textContentExcluding(tree, 'aquarelle-param-group-photoTips')).not.toContain('Spread');
    expect(text).not.toContain('Erase');
    expect(text).not.toContain('Brush smoothing');
  });

  it('watercolor branch does not render PaintModeSelector', () => {
    const source = readFileSync(
      resolve(__dirname, 'WatercolorModuleSection.tsx'),
      'utf8',
    );
    expect(source).not.toMatch(/PaintModeSelector/);
  });

  it('Brush module section is gone with engine 1 (261027-klx)', () => {
    expect(() => readFileSync(resolve(__dirname, 'BrushModuleSection.tsx'), 'utf8')).toThrow();
    const panelSource = readFileSync(resolve(__dirname, 'PhysicsPaintRightPanel.tsx'), 'utf8');
    expect(panelSource).not.toMatch(/BrushModuleSection/);
  });

  it('empty watercolor shell renders without crashing', () => {
    expect(() => materialize(WatercolorModuleSection())).not.toThrow();
    const tree = materialize(WatercolorModuleSection()) as TestVNode;
    const text = textContent(tree);
    // 261018-f15: the parent section title is gone — the tab already names the
    // surface. Negative scan strips comments (source-scan discipline).
    expect(text).not.toContain('Water color');
  });

  it('watercolor shell has no parent section title (261018-f15)', () => {
    const tree = materialize(WatercolorModuleSection()) as TestVNode;
    const text = textContent(tree);
    expect(text).not.toContain('Water color');
    const source = readFileSync(resolve(__dirname, 'WatercolorModuleSection.tsx'), 'utf8');
    const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(body, 'no SectionLabel mount in the watercolor module section').not.toMatch(/<SectionLabel\b/);
    expect(body, 'no Water color string left in the module section').not.toContain('Water color');
  });

  it('watercolor shell is settings only: no tool row, no Dry button (261017-w4x I-06)', () => {
    // Q4: the Paint tab shows settings only — label + params. BrushesDocker
    // left with 261017-wmw I-01 (picker lives in the Brush tab). Tool row and
    // Dry live in the left vertical rail. Note: "Dry speed" is a param slider
    // inside the params panel and stays — pins target the Dry control
    // (data-testid / emit helper / tool-row mount), not the substring.
    const tree = materialize(WatercolorModuleSection()) as TestVNode;
    const buttons = [...walk(tree)].filter((n) => n.type === 'button');
    expect(
      buttons.some((b) => b.props?.['data-testid'] === 'aquarelle-dry'),
      'no Dry control in the module section',
    ).toBe(false);
    expect(
      buttons.some((b) => textContent(b).trim() === 'Dry'),
      'no Dry action button in the module section',
    ).toBe(false);
    const source = readFileSync(resolve(__dirname, 'WatercolorModuleSection.tsx'), 'utf8');
    // Negative scans strip comments so docs naming the rail seam never trip.
    const body = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(body, 'tool-row mount must leave').not.toMatch(/<AquarelleToolRow\b/);
    expect(body, 'Dry emit helper must leave').not.toContain('emitAquarelleDry');
    expect(body, 'record clock must leave with the Dry button').not.toContain('aquarelleRecordClock');
    // Globals panel remains; the parent section title left with 261018-f15.
    // Picker lives in the Brush tab; response lives in the Brush/Settings
    // tabs (I-11, restored as a second view by 261028-k03c D2).
    expect(source, 'section mounts AquarelleGlobalsPanel (I-02)').toMatch(/<AquarelleGlobalsPanel\b/);
    expect(source, 'old wrapper must be gone (I-02)').not.toMatch(/<AquarelleParamsPanel\b/);
    expect(source, 'picker leaves the Paint-tab section (I-01)').not.toMatch(/<BrushesDocker\b/);
    expect(source, 'response block leaves the Paint-tab section (I-02)').not.toMatch(
      /<BrushResponsePanel\b/,
    );
  });
});

describe('panel split shell — right-panel chrome (261018-f15)', () => {
  it('right panel starts 10px from its top edge; sides stay 10px', () => {
    const css = readFileSync(
      resolve(__dirname, '../physicsPaintStudio.css'),
      'utf8',
    );
    const start = css.indexOf('.physics-paint-right-panel {');
    expect(start, 'right-panel rule must exist').toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf('}', start));
    expect(block).toMatch(/padding:\s*10px 10px/);
  });

  it('Brush tab body separates the Settings button from the catalog by 15px (261029-hy2)', () => {
    const css = readFileSync(
      resolve(__dirname, '../physicsPaintStudio.css'),
      'utf8',
    );
    const start = css.indexOf('.physics-paint-brush-tab-body {');
    expect(start, 'brush-tab body rule must exist').toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf('}', start));
    expect(block).toContain('display: flex');
    expect(block).toContain('flex-direction: column');
    expect(block).toContain('gap: 15px');
    // The retired Settings-tab padding rule is gone with the tab.
    expect(css, 'the retired Settings panel rule left the stylesheet').not.toContain(
      '.physics-paint-options-tab-panel-settings',
    );
  });
});

describe('panel split shell — shared block', () => {
  it('paint-tab branch hosts the size pair above the module switch (261018-f15)', () => {
    const panelSource = readFileSync(
      resolve(__dirname, 'PhysicsPaintRightPanel.tsx'),
      'utf8',
    );
    // 261017-w4x I-05 (Q3) kept the shared wrapper gone; 261018-f15 C2 puts a
    // Brush size write-through control at the TOP of the paint tab.
    // The I-05 shared-block wrapper class stays retired.
    const paintTabStart = panelSource.indexOf("effectiveToolTab === 'paint'");
    expect(paintTabStart, 'paint-tab branch must exist').toBeGreaterThan(-1);
    const paintTabEnd = panelSource.indexOf("effectiveToolTab === 'background'", paintTabStart);
    expect(paintTabEnd, 'paint-tab branch must end at the background arm').toBeGreaterThan(paintTabStart);
    const paintTab = panelSource.slice(paintTabStart, paintTabEnd);
    expect(paintTab.indexOf('shared-opacity'), 'paint-tab must not host shared-opacity').toBe(-1);
    expect(paintTab.indexOf('physics-paint-shared-block'), 'shared wrapper must leave').toBe(-1);
    expect(paintTab.indexOf('<SectionLabel text="Opacity"'), 'Opacity option-group must leave').toBe(-1);
    // 2026-11-27 (artist's live ruling): the size pair rides INSIDE the
    // module mount so the tab order is Reset → dropdown → Brush size → Grain.
    const pairAt = paintTab.indexOf('paint-tab-size-opacity');
    const moduleAt = paintTab.indexOf('WatercolorModuleSection');
    expect(pairAt, 'size pair must mount').toBeGreaterThan(-1);
    expect(moduleAt, 'module switch must remain').toBeGreaterThan(-1);
    expect(pairAt, 'pair rides inside the module switch').toBeGreaterThan(moduleAt);
    expect(
      paintTab.indexOf('</WatercolorModuleSection>', pairAt),
      'the pair closes inside the mount',
    ).toBeGreaterThan(pairAt);
    // The pair writes through the top-bar handler (no second setter). Water
    // color has no global opacity control — its Pigment (`load`) lives on the
    // top bar and in the module globals, so the Brush opacity seam left with
    // engine 1 (261027-klx).
    expect(paintTab).toContain('onBrushSizeChange');
    // quick 261116-inu / Task 8: the tab shows px and converts through the ONE
    // mapping — no second size state and no raw canonical read.
    expect(paintTab).toContain('aquarellePaintSizePx()');
    expect(paintTab).toContain('aquarellePaintCanonicalFromPx');
    expect(paintTab).not.toContain('aquarelleParams');
    expect(paintTab).not.toContain('onOpacityChange');
    // Opacity text remains for the Track tab and onion controls (I-10 homes).
    const trackTabSource = readFileSync(resolve(__dirname, 'RightPanelTrackTab.tsx'), 'utf8');
    const onionTabSource = readFileSync(resolve(__dirname, 'RightPanelOnionMotionTabs.tsx'), 'utf8');
    expect(trackTabSource, 'track opacity id lives in RightPanelTrackTab').toMatch(/physics-track-opacity/);
    expect(onionTabSource, 'onion opacity id lives in RightPanelOnionTab').toMatch(/physics-onion-opacity/);
    // 261108: Onion rides the shared SliderStepper — the native ranges in the
    // retired 2-column row overflowed the 316px panel (label collided with the
    // track, output with the thumb).
    const onionPanel = onionTabSource.slice(
      onionTabSource.indexOf('export function RightPanelOnionTab'),
      onionTabSource.indexOf('function clampWiggleValue'),
    );
    const onionCountAt = onionPanel.indexOf('id="physics-onion-count"');
    const onionOpacityAt = onionPanel.indexOf('id="physics-onion-opacity"');
    expect(onionCountAt, 'onion frames control must mount').toBeGreaterThan(-1);
    expect(onionOpacityAt, 'onion value control must follow').toBeGreaterThan(onionCountAt);
    expect(onionPanel.match(/<SliderStepper\b/g)?.length, 'both onion controls are SliderSteppers').toBe(2);
    expect(onionPanel, 'native range inputs left the onion tab').not.toMatch(/type="range"/);
  });

  it('module-only block is the watercolor section only (261027-klx)', () => {
    const panelSource = readFileSync(
      resolve(__dirname, 'PhysicsPaintRightPanel.tsx'),
      'utf8',
    );
    expect(panelSource).toMatch(/WatercolorModuleSection/);
    expect(panelSource).not.toMatch(/BrushModuleSection/);
    // 261027-klx: one module — the panel no longer branches on the signal.
    expect(panelSource).not.toMatch(/activeModule/);
  });

  it('the module section does not mutate document or timeline state', () => {
    // The module section is a pure presentational leaf — grep for store imports.
    const source = readFileSync(resolve(__dirname, 'WatercolorModuleSection.tsx'), 'utf8');
    expect(source, 'WatercolorModuleSection.tsx must not import document/timeline stores').not.toMatch(
      /projectStore|timelineStore|physicPaintStore/,
    );
  });
});

describe('panel split shell — Brush-tab watercolor arm', () => {
  it('Brush tab is the catalog alone; the sheet keeps the multipliers (261029-hy2)', () => {
    // 261018-0ox I-10: the Brush-tab body lives in RightPanelBrushTab.
    // 261029-hy2: the tab is the catalog. The Size slider clone and the
    // globals panel left; the eight multipliers live in the floating Settings
    // sheet, the top bar owns Lift. 2026-12-14 (artist's ruling): the Settings
    // entry point is hidden from the tab.
    const brushTabSource = readFileSync(
      resolve(__dirname, 'RightPanelBrushTab.tsx'),
      'utf8',
    );
    expect(brushTabSource, 'brush tab mounts WatercolorBrushLibrary').toMatch(
      /<WatercolorBrushLibrary\b/,
    );
    expect(brushTabSource, 'the globals clone left the Brush tab').not.toMatch(
      /<AquarelleGlobalsPanel\b/,
    );
    expect(brushTabSource, 'the Size slider clone left the Brush tab').not.toContain(
      'brush-tab-brush-size',
    );
    expect(brushTabSource, 'response multipliers stay in the Settings sheet').not.toMatch(
      /<BrushResponsePanel\b/,
    );
    expect(brushTabSource, 'Lift controls stay in the top bar').not.toMatch(
      /<LiftShapePicker\b/,
    );
    expect(brushTabSource, 'old tip-catalog picker is not mounted').not.toMatch(/<BrushesDocker\b/);
    // The component file stays on disk (I-01 home; not deleted by I-10).
    expect(() => readFileSync(resolve(__dirname, 'BrushesDocker.tsx'), 'utf8')).not.toThrow();

    // 2026-12-14 (artist's ruling): the Settings entry point is hidden from
    // the Brush tab — the catalog mounts alone.
    const wrapperAt = brushTabSource.indexOf('physics-paint-brush-tab-body');
    const libraryAt = brushTabSource.indexOf('<WatercolorBrushLibrary');
    expect(wrapperAt, 'the tab body wrapper exists').toBeGreaterThan(-1);
    expect(libraryAt, 'the catalog mounts').toBeGreaterThan(wrapperAt);
    expect(brushTabSource, 'the Settings button left the Brush tab').not.toContain(
      'brush-tab-open-settings',
    );
    expect(brushTabSource, 'the tab carries no Settings sheet opener').not.toContain(
      'setAquarelleSettingsModalOpen',
    );

    const librarySource = readFileSync(
      resolve(__dirname, 'WatercolorBrushLibrary.tsx'),
      'utf8',
    );
    const slotAt = librarySource.indexOf('data-testid="watercolor-brush-library-settings"');
    const userSectionAt = librarySource.indexOf('<AquarelleUserResponsesSection');
    expect(slotAt, 'the Settings slot renders').toBeGreaterThan(-1);
    expect(userSectionAt, 'the User responses section still mounts').toBeGreaterThan(-1);
    expect(slotAt, 'Settings sits above the User responses section').toBeLessThan(userSectionAt);
    const importAt = librarySource.indexOf('<WatercolorTextureImport');
    const stripAt = librarySource.indexOf('<WatercolorTextureStrip');
    expect(importAt, 'the Import tip control mounts').toBeGreaterThan(-1);
    expect(stripAt, 'the texture strip mounts').toBeGreaterThan(-1);
    expect(importAt, 'Import tip leads its Tips brush section').toBeLessThan(stripAt);

    const settingsTabSource = readFileSync(
      resolve(__dirname, 'RightPanelSettingsTab.tsx'),
      'utf8',
    );
    expect(settingsTabSource, 'the retired tab body still mounts BrushResponsePanel').toMatch(
      /<BrushResponsePanel\b/,
    );

    // The floating Settings sheet is the retired tab's new home.
    const sheetSource = readFileSync(
      resolve(__dirname, 'PhysicsPaintSettingsModal.tsx'),
      'utf8',
    );
    expect(sheetSource, 'the sheet mounts the retired Settings tab body').toMatch(
      /<RightPanelSettingsTab\b/,
    );

    const panelSource = readFileSync(
      resolve(__dirname, 'PhysicsPaintRightPanel.tsx'),
      'utf8',
    );
    expect(panelSource, 'Brush tab is mounted').toMatch(/<RightPanelBrushTab\b/);
    // 261029-hy2: the Settings tab branch is gone from the panel.
    expect(panelSource, 'no settings-tab branch in the panel').not.toContain(
      "effectiveTopPaneTab === 'settings'",
    );
    expect(panelSource, 'no padded settings panel class').not.toContain(
      'physics-paint-options-tab-panel-settings',
    );
  });
});
