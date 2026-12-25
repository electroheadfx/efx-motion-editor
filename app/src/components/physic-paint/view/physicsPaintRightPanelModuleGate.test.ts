// ============================================================
//  I-08 — Brush-mode context gating (source-scan pin), collapsed
//  to the single-engine world by 261027-klx.
//
//  @efxlab/efx-watercolor is the only paint engine, so the right
//  panel no longer branches on `activeModule`: the Paint tool tab
//  mounts WatercolorModuleSection directly, the top pane is the
//  fixed Color + Brush + Paper + Light row (2026-12-07: Light is
//  its own tab; Memory moved to the floating sheet), and the
//  Brush module section / Brush-mode arm are gone. Every top-pane
//  tab component keeps its watercolor gate as an always-true
//  single-arm guard. 261028-k03c D2: the Brush tab is MOUNTED again
//  (261027-gh9g had retired it) — it carries the catalog, Size, the
//  globals, the response multipliers and the Lift section.
//
//  The Paper tab stays shared document-fond vocabulary (I-07) — no
//  module gate between the paper arm and the paper mount.
//
//  Source-scan pin (same idiom as
//  physicsPaintRightPanelPaperSingleHome.test.ts): readFileSync the
//  owning files and assert the branch structure.
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../../../..');
const panelSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintRightPanel.tsx'),
  'utf8',
);
const brushTabSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/RightPanelBrushTab.tsx'),
  'utf8',
);
const settingsTabSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/RightPanelSettingsTab.tsx'),
  'utf8',
);
const paperTabSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/RightPanelPaperTab.tsx'),
  'utf8',
);
const lightTabSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/RightPanelLightTab.tsx'),
  'utf8',
);
const memoryModalSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintMemoryModal.tsx'),
  'utf8',
);
const toolRailSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintToolRail.tsx'),
  'utf8',
);
const topBarSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintTopBar.tsx'),
  'utf8',
);
// 261130-gto: the canvas action stack mounts the quartet's leaves.
const canvasActionStackSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintCanvasActionStack.tsx'),
  'utf8',
);
const moduleSectionSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/WatercolorModuleSection.tsx'),
  'utf8',
);

/** Strip block + line comments so negative scans never trip on docs. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/**
 * Every JSX mount of `component` inside `region` must sit AFTER an
 * `activeModule.value === 'watercolor'` test and must NOT fall into that
 * ternary's else arm (the first `) : (` after the gate, unless a second
 * watercolor gate re-enters).
 */
function expectMountsBehindWatercolorGate(region: string, component: string): void {
  const mountRe = new RegExp(`<${component}\\b`, 'g');
  const mounts = [...region.matchAll(mountRe)];
  expect(mounts.length, `${component} mount must appear in the region`).toBeGreaterThan(0);
  for (const mount of mounts) {
    const mountAt = mount.index ?? 0;
    const before = region.slice(0, mountAt);
    const gateAt = before.lastIndexOf("activeModule.value === 'watercolor'");
    expect(gateAt, `${component} mount must sit behind a watercolor gate`).toBeGreaterThan(-1);
    // The nearest activeModule test before the mount must be the watercolor
    // branch — never some other module arm.
    const nearestModuleTest = before.lastIndexOf('activeModule.value');
    expect(
      nearestModuleTest,
      `nearest activeModule test before ${component} must be the watercolor branch`,
    ).toBe(gateAt);
    // If a ternary-else marker lands between the gate and the mount, the mount
    // is in the else arm unless a second watercolor gate re-enters it.
    const between = region.slice(gateAt, mountAt);
    const elseAt = between.indexOf(') : (');
    if (elseAt !== -1) {
      const afterElse = between.slice(elseAt);
      expect(
        afterElse.indexOf("activeModule.value === 'watercolor'"),
        `${component} mount falls in the else arm of the watercolor branch`,
      ).toBeGreaterThan(-1);
    }
  }
}

/**
 * A mount of `component` must sit behind the `aquarelleActiveTool.value ===
 * '<tool>'` branch, with that test being the nearest tool test before it
 * (never another member's arm), and never fall into that branch's ternary
 * else (or sit past a different member's else marker).
 */
function expectMountsBehindToolGate(region: string, component: string, tool: string): void {
  const mountRe = new RegExp(`<${component}\\b`, 'g');
  const mounts = [...region.matchAll(mountRe)];
  expect(mounts.length, `${component} mount must appear exactly once`).toBe(1);
  const mountAt = mounts[0]!.index ?? 0;
  const before = region.slice(0, mountAt);
  const gate = `aquarelleActiveTool.value === '${tool}'`;
  const gateAt = before.lastIndexOf(gate);
  expect(gateAt, `${component} mount must sit behind the ${tool} tool branch`).toBeGreaterThan(-1);
  const nearestToolTest = before.lastIndexOf('aquarelleActiveTool.value');
  expect(
    nearestToolTest,
    `nearest tool test before ${component} must be the ${tool} branch`,
  ).toBe(gateAt);
  const between = region.slice(gateAt, mountAt);
  const elseAt = between.indexOf(') : (');
  if (elseAt !== -1) {
    const afterElse = between.slice(elseAt);
    expect(
      afterElse.indexOf(gate),
      `${component} mount falls in the else arm of the ${tool} branch`,
    ).toBeGreaterThan(-1);
  }
}

describe('single-engine right panel (261027-klx)', () => {
  it('Brush tab body keeps its watercolor gate and its catalog behind it', () => {
    // 261029-hy2: the Brush tab is the catalog. The Settings clone (Size +
    // globals) and the Lift section are gone — the Settings sheet owns the
    // response block, the top bar owns Lift. 2026-12-14 (artist's ruling):
    // the Settings entry point is hidden from the tab.
    const body = stripComments(brushTabSource);
    const gateAt = body.indexOf("activeModule.value === 'watercolor'");
    expect(gateAt, 'Brush tab keeps its watercolor gate').toBeGreaterThan(-1);

    expectMountsBehindWatercolorGate(body, 'WatercolorBrushLibrary');
    expect(body, 'the globals clone left the Brush tab').not.toMatch(
      /<AquarelleGlobalsPanel\b/,
    );
    expect(body, 'Settings content stays in the Settings sheet').not.toMatch(
      /<BrushResponsePanel\b/,
    );
    expect(body, 'Lift controls stay in the top bar').not.toMatch(/<LiftShapePicker\b/);
    expect(body, 'BrushModuleSection is not mounted in the Brush tab').not.toMatch(
      /<BrushModuleSection\b/,
    );
    expect(body, 'the Settings button left the Brush tab').not.toContain(
      'brush-tab-open-settings',
    );
    expect(body, 'the tab carries no Settings sheet opener').not.toContain(
      'setAquarelleSettingsModalOpen',
    );
    // The panel mounts the Brush tab arm again.
    expect(stripComments(panelSource), 'the Brush tab body is mounted').toMatch(
      /<RightPanelBrushTab\b/,
    );
  });

  it('Settings content still mounts BrushResponsePanel behind its watercolor gate — the sheet body', () => {
    // 261029-hy2: the Settings TAB is retired, but RightPanelSettingsTab stays
    // on disk and is mounted by the floating Settings sheet. This case guards
    // that sheet's body (the component is unchanged).
    const body = stripComments(settingsTabSource);
    const gateAt = body.indexOf("activeModule.value === 'watercolor'");
    expect(gateAt, 'Settings tab keeps its watercolor gate').toBeGreaterThan(-1);
    expectMountsBehindWatercolorGate(body, 'BrushResponsePanel');
  });

  it('quick 261207-hnq: the sheet body branches on aquarelleActiveTool inside the kept gate', () => {
    const body = stripComments(settingsTabSource);
    // D-1: activeModule is a single-member union, so the TOOL signal is the
    // real branch. Both panels mount behind their own tool arm.
    expect(body).toContain("aquarelleActiveTool.value === 'watercolor'");
    expect(body).toContain("aquarelleActiveTool.value === 'brush'");
    expectMountsBehindToolGate(body, 'BrushResponsePanel', 'watercolor');
    expectMountsBehindToolGate(body, 'MediumSettingsPanel', 'brush');
    // None of the other members mounts anything: no branch exists for them
    // and the function falls through to null.
    for (const tool of ['water', 'blender', 'lift']) {
      expect(body, `no ${tool} branch`).not.toContain(
        `aquarelleActiveTool.value === '${tool}'`,
      );
    }
    expect(body, 'the fallthrough renders nothing').toContain('return null;');
    // The outer module gate still precedes every inner tool branch (the
    // nearest-activeModule anchor above stays the watercolor branch).
    expect(body.indexOf("activeModule.value === 'watercolor'")).toBeLessThan(
      body.indexOf("aquarelleActiveTool.value === 'watercolor'"),
    );
  });

  it('Paint tab mounts WatercolorModuleSection directly — no module branch left', () => {
    const paintTabStart = panelSource.indexOf("effectiveToolTab === 'paint'");
    expect(paintTabStart, 'paint-tab branch must exist').toBeGreaterThan(-1);
    const paintTabEnd = panelSource.indexOf("effectiveToolTab === 'background'", paintTabStart);
    expect(paintTabEnd, 'paint-tab branch must end at the background arm').toBeGreaterThan(paintTabStart);
    const paintTab = stripComments(panelSource.slice(paintTabStart, paintTabEnd));

    expect(paintTab, 'paint tab mounts the watercolor module section').toMatch(
      /<WatercolorModuleSection\b/,
    );
    // 261027-klx: one module — the Brush-module section and every activeModule
    // branch (including the old else arm) leave the panel entirely.
    expect(paintTab, 'BrushModuleSection is gone').not.toMatch(/<BrushModuleSection\b/);
    expect(paintTab, 'no module branch in the paint tab').not.toMatch(/activeModule/);
  });

  it('AquarelleGlobalsPanel mounts inside WatercolorModuleSection and the gated Brush tab', () => {
    // The globals panel is never a DIRECT panel mount — it rides
    // WatercolorModuleSection (the paint-tab pin above proves that is the only
    // module surface left) and the 261028-k03c restored Brush tab, where the
    // watercolor gate pin above covers it.
    expect(panelSource, 'globals panel is not a direct panel mount').not.toMatch(
      /<AquarelleGlobalsPanel\b/,
    );
    expect(moduleSectionSource, 'WatercolorModuleSection mounts AquarelleGlobalsPanel').toMatch(
      /<AquarelleGlobalsPanel\b/,
    );
  });

  it('PhysicsPaintToolRail returns WatercolorRail unconditionally', () => {
    const body = stripComments(toolRailSource);
    const railMounts = [...body.matchAll(/<WatercolorRail\b/g)];
    expect(railMounts, 'exactly one WatercolorRail mount').toHaveLength(1);
    // 261027-klx: the Brush tool set (Paint / Paint with physics / Erase /
    // Move) went with engine 1 — no module branch remains, so the aquarelle
    // rail is the only return path.
    expect(body, 'no module branch in the tool rail').not.toMatch(/activeModule/);
    const implStart = body.indexOf('function PhysicsPaintToolRailImpl(');
    expect(implStart, 'tool rail impl must exist').toBeGreaterThan(-1);
    const impl = body.slice(implStart);
    expect(impl, 'impl returns directly').toContain('<WatercolorRail');
    expect(impl, 'no second (brush-tools) return path').not.toContain('physics-paint-tool-rail');
  });

  it('the top bar leads with Undo / Redo / Water while the rail keeps Trash (quick-261112)', () => {
    const body = stripComments(toolRailSource);
    expect(body, 'Undo/Redo left the rail').not.toMatch(/<PhysicsPaintHistoryActionButton\b/);
    expect(body, 'Trash routes to onClearFrame').toContain('onClearFrame');
    // No second history store — the existing props are the only path.
    expect(body, 'no new history store').not.toMatch(/createPhysicsPaintHistory\b/);

    const topBar = stripComments(topBarSource);
    expect(topBar, 'Undo/Redo reuse PhysicsPaintHistoryActionButton').toMatch(
      /<PhysicsPaintHistoryActionButton\b/,
    );
    expect(topBar, 'the bar keeps the history contract fields').toContain('onUndo');
    expect(topBar, 'the bar keeps the history contract fields').toContain('onRedo');
    // 261130-gto: the quartet moved out of the bar — the canvas action stack
    // is the mount site now (the bar keeps the leaf exports).
    const canvasStack = stripComments(canvasActionStackSource);
    expect(canvasStack, 'Flash-dry mounts in the canvas action stack').toContain('<TopBarDryButton');
    expect(canvasStack, 'Re-render mounts in the canvas action stack').toContain('<TopBarRebakeButton');
    expect(canvasStack, 'the history group mounts in the canvas action stack').toContain('<PhysicsPaintHistoryGroup');
  });

  it('Paper tab branch mounts the paper surface with no activeModule gate', () => {
    // I-10: the paper surface is RightPanelPaperTab (which mounts PaperPicker);
    // both the panel arm and the tab component stay ungated (I-07 document fond).
    const paperTabStart = panelSource.indexOf("effectiveTopPaneTab === 'paper'");
    expect(paperTabStart, 'paper-tab branch must exist').toBeGreaterThan(-1);
    const paperTabEnd = panelSource.indexOf("effectiveTopPaneTab === 'light'", paperTabStart);
    expect(paperTabEnd, 'paper-tab branch ends before the light arm').toBeGreaterThan(paperTabStart);
    const paperTab = stripComments(panelSource.slice(paperTabStart, paperTabEnd));

    expect(paperTab, 'paper arm mounts the paper tab component').toMatch(/<RightPanelPaperTab\b/);
    expect(paperTab, 'paper arm stays shared (document-fond, I-07)').not.toMatch(/activeModule/);

    const paperTabBody = stripComments(paperTabSource);
    expect(paperTabBody, 'RightPanelPaperTab mounts PaperPicker').toMatch(/<PaperPicker\b/);
    expect(paperTabBody, 'RightPanelPaperTab stays ungated').not.toMatch(/activeModule/);
    // 2026-12-07: the light rows left the paper tab for their own Light tab.
    expect(paperTabBody, 'the paper tab no longer carries the light rows').not.toMatch(
      /data-testid="right-panel-light-group"/,
    );
  });

  it('top-pane tab row is fixed to Color + Brush + Paper + Light', () => {
    // 261018-cy1 + I-11 / D retired Actions; 261027-klx removed the
    // mode-derived variant entirely. 261028-k03c D2 reinstated the Brush tab
    // (261027-gh9g had retired it). 261029-hy2: the Settings tab is retired
    // into the floating sheet. 2026-12-07 (artist's ruling): Light is its own
    // tab after Paper; Paper sheds the light rows and its label; the Memory
    // tab left the panel for the floating Memory sheet.
    expect(panelSource, 'top-pane tab list').toContain(
      "['color', 'brush', 'paper', 'light']",
    );
    expect(panelSource, 'no brush-mode tab list').not.toContain("['color', 'paper', 'memory']");
    expect(panelSource, 'the memory tab id is gone').not.toContain("'memory'");
    expect(panelSource, 'no actions id in the tab list').not.toMatch(
      /\[\s*'color',\s*'actions'/,
    );
    expect(panelSource, 'topPaneTab union carries the live tabs').toContain(
      "useState<'color' | 'brush' | 'paper' | 'light'>",
    );
    expect(panelSource, 'no mode-derived settings gate').not.toContain('isWatercolorModule');
    expect(panelSource, 'no stale brush-mode fallback').not.toContain(
      "topPaneTab === 'settings' && !isWatercolorModule",
    );
    // Labels stay the human names (no Watercolor tab).
    expect(panelSource, 'Color label stays').toContain("color: 'Color'");
    expect(panelSource, 'Brush label is back').toContain("brush: 'Brush'");
    expect(panelSource, 'the settings tab id is gone').not.toContain("settings: 'Settings'");
    expect(panelSource, 'Render label (2026-12-07: renamed from Light)').toContain("light: 'Render'");
    // 64-09 (D-06) made the tab `Paper/Light`; 2026-12-07 the light rows left,
    // so the label is `Paper` again.
    expect(panelSource, 'Paper label').toContain("paper: 'Paper'");
    // Top-pane Actions routing is gone (the bottom-pane scripts tab keeps its label).
    expect(panelSource, 'no RightPanelActionsTab mount').not.toMatch(/<RightPanelActionsTab\b/);
  });

  it('2026-12-07: the Light tab branch sits after Paper and before the Color fallback', () => {
    const paperAt = panelSource.indexOf("effectiveTopPaneTab === 'paper'");
    const lightAt = panelSource.indexOf("effectiveTopPaneTab === 'light'");
    const colorFallbackAt = panelSource.indexOf('physics-paint-single-tab-panel', lightAt);
    expect(paperAt, 'paper arm exists').toBeGreaterThan(-1);
    expect(lightAt, 'light arm exists after paper').toBeGreaterThan(paperAt);
    expect(colorFallbackAt, 'color fallback follows the light arm').toBeGreaterThan(lightAt);
    // The light arm mounts the extracted tab and stays ungated.
    const lightArm = panelSource.slice(lightAt, colorFallbackAt);
    expect(lightArm).toMatch(/<RightPanelLightTab\b/);
    expect(lightArm).not.toMatch(/activeModule/);
    const lightTabBody = stripComments(lightTabSource);
    expect(lightTabBody, 'RightPanelLightTab mounts the three rows').toContain(
      'data-testid="right-panel-light-group"',
    );
    expect(
      lightTabBody.match(/<SliderStepper\b/g) ?? [],
      // 261209-ndg: the Brush & tip rows join the three light rows;
      // quick 261221-fte adds the Render Replace row; quick 261222-vo7
      // revision (artist UAT 2026-12-23) moved the Edge thickness row to the
      // Paint tab Relief group; quick 261221-lqu (direct-drag revision)
      // moved the Pressure size row to the top bar.
      'the three light rows + the three sampler rows + the Render Replace row',
    ).toHaveLength(7);
  });

  it('2026-12-07: the Memory sheet is the panel tab’s ONLY replacement, opened from the rail', () => {
    // The sheet renders the unchanged content component.
    expect(memoryModalSource).toMatch(/<RightPanelMemoryTab\b/);
    expect(panelSource, 'the panel no longer mounts the memory tab').not.toMatch(
      /<RightPanelMemoryTab\b/,
    );
    // The ONE entry point: a lucide icon at the bottom of the tool rail.
    expect(toolRailSource, 'the rail owns the memory button').toContain(
      'data-testid="aquarelle-memory-toggle"',
    );
    expect(toolRailSource, 'the icon is lucide MemoryStick').toContain('MemoryStick');
    // Re-clicking toggles the sheet closed; the X closes it too. Opening raises
    // the sheet (the Textures-trigger precedent) so Escape is live immediately.
    expect(toolRailSource).toContain('const next = !aquarelleMemoryModalOpen.peek();');
    expect(toolRailSource).toContain('bringSheetToFront(SHEET_ID_MEMORY);');
    expect(memoryModalSource, 'the X close path').toContain('setAquarelleMemoryModalOpen(false)');
    expect(stripComments(memoryModalSource), 'the sheet is never module-gated').not.toMatch(
      /activeModule/,
    );
  });

  // quick 261225-hvk: the Blender context hides the Paint tab's tip-spacing
  // mode row (Projection | Brush | Spray) and the Render tab's Replace row;
  // the SolidTuning Tip blur / Sampling rows stay document-wide (they shape
  // a blender stroke through the engine's uTipBlur / uTipSample bindings).
  it('quick 261225-hvk: the blender hides TipOffsetRow and the Render Replace row', () => {
    const body = stripComments(panelSource);
    const offsetAt = body.indexOf('<TipOffsetRow');
    expect(offsetAt, 'TipOffsetRow mount exists').toBeGreaterThan(-1);
    const gateAt = body.lastIndexOf("aquarelleActiveTool.value !== 'blender'", offsetAt);
    expect(gateAt, 'the blender gate precedes the TipOffsetRow mount').toBeGreaterThan(-1);
    expect(offsetAt - gateAt, 'the gate is the nearest condition on the mount').toBeLessThan(160);
    expect(body.slice(gateAt, offsetAt), 'the mount rides the true arm').toContain('? ');
    const lightBody = stripComments(lightTabSource);
    expect(
      lightBody,
      'the Render Replace row hides for the blender',
    ).toContain(
      "const replaceRowVisible = aquarelleActiveTool.value !== 'lift' && aquarelleActiveTool.value !== 'water' && aquarelleActiveTool.value !== 'blender' &&",
    );
    expect(
      lightBody,
      'the Replace row keeps its one mount',
    ).toContain('{replaceRowVisible && (');
  });
});
