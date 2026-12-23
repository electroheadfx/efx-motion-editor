// ============================================================
//  261017-fz3 Task 1 — exactly one PaperPicker mount.
//
//  Source-scan pin (same idiom as projectPaperRaster.test.ts):
//  readFileSync PhysicsPaintRightPanel.tsx and assert the Paint
//  tab shared block carries NO PaperPicker — paper lives in the
//  Paper tab only (user asked twice).
//
//  261017-vcn I-04 remainder — the Paper tab is the SINGLE home
//  for paper + background: grain pair at the TOP (Q6), then the
//  Transparent + White arms, then the locked 13-cell grid. The
//  top bar drops its Background / Grain rows. One grain pair
//  writes both write-throughs (paper-display record AND document
//  fallback / track metadata).
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';

const root = resolve(__dirname, '../../../..');
const panelSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintRightPanel.tsx'),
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
const pickerSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PaperPicker.tsx'),
  'utf8',
);
const topBarSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintTopBar.tsx'),
  'utf8',
);
const studioSource = readFileSync(
  resolve(root, 'src/components/physic-paint/PhysicsPaintStudio.tsx'),
  'utf8',
);
// quick 261213-tpo (L6): the tuning threading chain's other files.
const settingsTabSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/RightPanelSettingsTab.tsx'),
  'utf8',
);
const settingsModalSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintSettingsModal.tsx'),
  'utf8',
);
const detachedModalSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx'),
  'utf8',
);
const mediumPanelSource = readFileSync(
  resolve(root, 'src/components/physic-paint/view/MediumSettingsPanel.tsx'),
  'utf8',
);

/** Strip block + line comments so negative scans never trip on docs. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

describe('261017-fz3 PaperPicker single home', () => {
  it('mounts PaperPicker exactly once in RightPanelPaperTab.tsx (I-10 adoption)', () => {
    // 261018-0ox I-10: the single PaperPicker home moved out of the panel into
    // RightPanelPaperTab; the panel mounts that tab component once.
    const mounts = paperTabSource.match(/<PaperPicker\b/g) ?? [];
    expect(mounts).toHaveLength(1);
    expect(panelSource, 'panel no longer mounts PaperPicker directly').not.toMatch(/<PaperPicker\b/);
    const panelMounts = panelSource.match(/<RightPanelPaperTab\b/g) ?? [];
    expect(panelMounts, 'panel mounts RightPanelPaperTab once').toHaveLength(1);
  });

  it('surviving mount sits in the Paper tab branch, not the Paint tool tab', () => {
    const paperTabIndex = panelSource.indexOf("effectiveTopPaneTab === 'paper'");
    expect(paperTabIndex).toBeGreaterThan(-1);

    // The Paint tool tab branch runs from the paint-tab test to the background
    // arm; the Paper-tab component must not live in it.
    const paintTabStart = panelSource.indexOf("effectiveToolTab === 'paint'");
    expect(paintTabStart).toBeGreaterThan(-1);
    const paintTabEnd = panelSource.indexOf("effectiveToolTab === 'background'", paintTabStart);
    expect(paintTabEnd).toBeGreaterThan(paintTabStart);
    const paintTab = panelSource.slice(paintTabStart, paintTabEnd);
    expect(paintTab).not.toContain('<RightPanelPaperTab');
    expect(paintTab).not.toContain('<PaperPicker');

    // The single RightPanelPaperTab mount is after the paper-tab branch marker.
    const mountIndex = panelSource.indexOf('<RightPanelPaperTab');
    expect(mountIndex).toBeGreaterThan(paperTabIndex);
  });

  it('Paint tab branch hosts the size/opacity pair above the MODULE-ONLY switch (261018-f15)', () => {
    // 261017-w4x I-05 (Q3): the shared wrapper + Opacity option-group left.
    // 261018-f15 C2: a Brush size + Opacity write-through pair sits at the TOP.
    const paintTabStart = panelSource.indexOf("effectiveToolTab === 'paint'");
    expect(paintTabStart).toBeGreaterThan(-1);
    const paintTabEnd = panelSource.indexOf("effectiveToolTab === 'background'", paintTabStart);
    expect(paintTabEnd).toBeGreaterThan(paintTabStart);
    const paintTab = panelSource.slice(paintTabStart, paintTabEnd);

    // Negative region scan: none of the retired shared-block markers remain.
    expect(paintTab.indexOf('physics-paint-shared-block'), 'shared wrapper must leave').toBe(-1);
    expect(paintTab.indexOf('data-shared-block'), 'data-shared-block must leave').toBe(-1);
    expect(paintTab.indexOf('shared-opacity'), 'shared-opacity must leave').toBe(-1);
    expect(paintTab.indexOf('<SectionLabel text="Opacity"'), 'Opacity option-group must leave').toBe(-1);

    // The size pair precedes the MODULE-ONLY switch.
    expect(paintTab.indexOf('MODULE-ONLY block')).toBeGreaterThan(-1);
    expect(paintTab.indexOf('WatercolorModuleSection')).toBeGreaterThan(-1);
    // 261027-klx: the Brush-module section left with engine 1 — Water color is
    // the only module surface in the Paint tab.
    expect(paintTab.indexOf('BrushModuleSection'), 'Brush module section must leave').toBe(-1);
    const pairAt = paintTab.indexOf('paint-tab-size-opacity');
    const moduleSwitchIndex = paintTab.indexOf('WatercolorModuleSection');
    expect(pairAt, 'size pair must mount').toBeGreaterThan(-1);
    // 2026-11-27 (artist's live ruling): the pair rides INSIDE the module
    // mount so the tab order is Reset → dropdown → Brush size → Grain.
    expect(pairAt, 'pair rides inside the module switch').toBeGreaterThan(moduleSwitchIndex);
    expect(
      paintTab.indexOf('</WatercolorModuleSection>', pairAt),
      'the pair closes inside the mount',
    ).toBeGreaterThan(pairAt);
    expect(moduleSwitchIndex).toBeGreaterThan(paintTab.indexOf('MODULE-ONLY block'));
  });
});

// 261017-vcn I-04 remainder — three locked moves. Source-scan pins, same
// idiom as the single-home contract above (source-scan + vnode materialize).
describe('261017-vcn I-04 remainder paper-tab single home', () => {
  it('Paper tab order is grain pair → flat popover (arms in Real); D-10 bottom pair is gone', () => {
    // Pin 1: grain pair at the top; Transparent/White join the Real section
    // INSIDE the flat popover (261018-f15). Anchor on structural markers.
    const body = stripComments(pickerSource);
    const grainIdx = body.indexOf('data-paper-picker-grain');
    const gridIdx = body.indexOf('data-paper-picker-popover');
    const armsIdx = body.indexOf('data-paper-picker-backgrounds');
    expect(grainIdx, 'grain section must sit at the top of the Paper tab').toBeGreaterThan(-1);
    expect(gridIdx, 'flat popover must stay').toBeGreaterThan(-1);
    expect(armsIdx, 'Transparent/White arms must join the Real section').toBeGreaterThan(-1);
    expect(grainIdx).toBeLessThan(gridIdx);
    // Arms live inside the popover (Real section), not before it.
    expect(gridIdx).toBeLessThan(armsIdx);
    // Names stay Grain strength + Grain scale (Q6).
    expect(body.indexOf('Grain strength'), 'Grain strength name must stay').toBeGreaterThan(-1);
    expect(body.indexOf('Grain scale'), 'Grain scale name must stay').toBeGreaterThan(-1);
    expect(body.indexOf('Transparent'), 'Transparent arm must stay').toBeGreaterThan(-1);
    expect(body.indexOf("'White'"), 'White arm must stay').toBeGreaterThan(-1);
    // The D-10 bottom Strength/Scale pair leaves (one grain pair only).
    expect(pickerSource.indexOf('data-paper-picker-sliders'), 'bottom pair must leave').toBe(-1);
    expect(pickerSource.indexOf('paper-strength'), 'paper-strength id must leave').toBe(-1);
    expect(pickerSource.indexOf('paper-scale'), 'paper-scale id must leave').toBe(-1);
    // 261018-f15: the inner scroller goes — the outer SidebarScrollArea owns it.
    expect(body.indexOf('maxHeight'), 'no inner maxHeight').toBe(-1);
    expect(body.indexOf('overflowY'), 'no inner overflowY').toBe(-1);
  });

  it('top bar keeps the EFX mark + brush trigger + Brush size + Opacity only', () => {
    // Pin 2: Background / Grain strength / Grain scale rows and those props
    // are gone; Brush size + Opacity remain. Scalar predicates keep TAP
    // diagnostics one-line (project idiom).
    const body = stripComments(topBarSource);
    expect(body.includes('Brush size'), 'Brush size must remain').toBe(true);
    expect(body.includes('Opacity'), 'Opacity must remain').toBe(true);
    // 261027-gh9g: the module switcher left the Studio top bar; the enlarged
    // brush trigger owns that slot.
    expect(body.includes('ModuleSwitcher'), 'ModuleSwitcher must leave').toBe(false);
    expect(body.includes('TopBarBrushTrigger'), 'brush trigger must remain').toBe(true);
    // 261130: the engine-status pill is retired — it fired on every ordinary
    // boot because `ready` is the apply-readiness gate, not an error signal.
    // The EFX mark holds that seat in every readiness state.
    expect(body.includes('physics-paint-topbar-logo'), 'the EFX mark keeps the left seat').toBe(true);
    expect(body.includes('physics-paint-status-pill'), 'the boot-time failure pill stays retired').toBe(false);
    // The Background row leaves with the swatch group.
    expect(body.indexOf('Background'), 'Background row must leave the top bar').toBe(-1);
    expect(body.indexOf('Grain strength'), 'Grain strength row must leave the top bar').toBe(-1);
    expect(body.indexOf('Grain scale'), 'Grain scale row must leave the top bar').toBe(-1);
    expect(body.indexOf('BACKGROUND_OPTIONS'), 'BACKGROUND_OPTIONS must leave').toBe(-1);
    expect(body.indexOf('GRAIN_STRENGTH_OPTIONS'), 'GRAIN_STRENGTH_OPTIONS must leave').toBe(-1);
    // Props interface drops the retired ports.
    const propsStart = topBarSource.indexOf('export interface PhysicsPaintTopBarProps');
    const propsEnd = topBarSource.indexOf('}', propsStart);
    const propsBlock = topBarSource.slice(propsStart, propsEnd);
    for (const field of [
      'background:',
      'grainStrength:',
      'grainScale:',
      'onBackgroundChange:',
      'onGrainStrengthChange:',
      'onGrainScaleChange:',
    ]) {
      expect(propsBlock.indexOf(field), `TopBar props must drop ${field}`).toBe(-1);
    }
    expect(propsBlock.indexOf('brushSize:'), 'brushSize prop must remain').toBeGreaterThan(-1);
    expect(propsBlock.indexOf('opacity:'), 'opacity prop must remain').toBeGreaterThan(-1);
  });

  it('surviving grain handlers write settings + paper-display + metadata + fallback; one pair only', () => {
    // Pin 3: handleGrainStrengthChange / handleGrainScaleChange each write
    // setGrain* + physicPaintStore.setPaper* + setRotoBackgroundMetadata +
    // setBackgroundFallback. The paper-only pair is gone. Scalar predicates
    // keep TAP diagnostics one-line.
    for (const [handler, settingsWrite, paperWrite] of [
      ['handleGrainStrengthChange', 'setGrainStrength', 'setPaperStrength'],
      ['handleGrainScaleChange', 'setGrainScale', 'setPaperScale'],
    ] as const) {
      const start = studioSource.indexOf(`const ${handler}`);
      expect(start, `${handler} must exist`).toBeGreaterThan(-1);
      const next = studioSource.indexOf('\n  const ', start + 1);
      const body = studioSource.slice(start, next > -1 ? next : start + 900);
      expect(body.indexOf(settingsWrite), `${handler} must write the settings mirror`).toBeGreaterThan(-1);
      expect(body.indexOf(paperWrite), `${handler} must write the paper-display record`).toBeGreaterThan(-1);
      expect(body.indexOf('setRotoBackgroundMetadata'), `${handler} must write track metadata`).toBeGreaterThan(-1);
      expect(body.indexOf('setBackgroundFallback'), `${handler} must write the document fallback`).toBeGreaterThan(-1);
    }
    // One pair only — the paper-only strength/scale handlers leave.
    expect(studioSource.indexOf('const handlePaperStrengthChange'), 'paper-only strength handler must leave').toBe(-1);
    expect(studioSource.indexOf('const handlePaperScaleChange'), 'paper-only scale handler must leave').toBe(-1);
  });
});

// Phase 64 (64-09 / MED-17 / D-06) — the light tab. Source-scan pins over the
// files this suite already reads (the node vitest env never mounts the panel):
// three controlled rows in the Light tab (2026-12-07: their own tab, after
// Brush), fed by the document light, writing through the one Studio handler
// and never touching the store.
describe('64-09 / 2026-12-07 Light tab', () => {
  it('renders the three light rows in one Light group, and the Paper tab keeps none', () => {
    const body = stripComments(lightTabSource);
    const groupAt = body.indexOf('data-testid="right-panel-light-group"');
    expect(groupAt, 'the Light option group must exist').toBeGreaterThan(-1);
    // One option group labelled Render (2026-12-07: renamed from Light; the
    // artist's three tip-sampler rows join the three light rows there).
    expect(body, 'the group carries the Render label').toContain('>Render</span>');
    for (const label of [
      'Azimuth',
      'Elevation',
      'Intensity',
      'Tip blur',
      'Sampling',
      'Motion blur',
    ]) {
      expect(body.indexOf(`label="${label}"`), `${label} row must sit in its group`).toBeGreaterThan(
        groupAt,
      );
    }
    // quick 261221-lqu (direct-drag revision): the Pressure size row moved out
    // of this tab into the Studio top-bar Brush size control.
    expect(body.indexOf('label="Pressure size"'), 'Pressure size row left the Render tab').toBe(-1);
    expect(
      body.match(/<SliderStepper\b/g) ?? [],
      'the three light rows + the three sampler rows + the Render Replace row + the Edge thickness row',
    ).toHaveLength(8);
    expect(body.match(/physics-paint-option-group/g) ?? [], 'one light option group').toHaveLength(1);
    // 2026-12-07 (UAT): the tip rows sit in their own Brush & tip section —
    // the Brush tab's RuleSectionHeader idiom — before Sampling (261209-ndg:
    // four rows now, Pressure size first).
    expect(body, 'the tip rows get their own section header').toContain(
      '<RuleSectionHeader text="Brush & tip" />',
    );
    expect(
      body.indexOf('Brush & tip'),
      'the section header precedes the Sampling row',
    ).toBeLessThan(body.indexOf('label="Sampling"'));
    // 2026-12-07: the rows left the Paper tab — paper is the picker alone.
    const paperBody = stripComments(paperTabSource);
    expect(paperBody, 'the paper tab keeps the picker').toMatch(/<PaperPicker\b/);
    expect(paperBody, 'the paper tab carries no light rows').not.toContain('<SliderStepper');
    expect(paperBody, 'the paper tab carries no light group').not.toContain(
      'right-panel-light-group',
    );
  });

  // 261208-h8g (the artist's order): all three tip-sampler rows map their
  // internal values DIRECTLY — no 0..100 exponential panel curve — with bounds
  // read from the ONE band table both setters already clamp to. The first row
  // is renamed Tip blur (never confused with the Edge blur / smear rows).
  // 261209-ndg: the Solid Bristle Pressure size row joins them — FIRST in the
  // section — with the same linear idiom over its own 0..500 px band.
  it('261208-h8g / 261209-ndg: the Brush & tip rows map linearly over SOLID_TUNING_BANDS', () => {
    const body = stripComments(lightTabSource);
    // Scalar predicates keep TAP diagnostics one-line (project idiom).
    for (const key of ['tipBlur', 'tipSample', 'tipMotionBlur'] as const) {
      expect(
        body.indexOf(`value={solidTuning.${key}}`),
        `${key} reads the passed document bag`,
      ).toBeGreaterThan(-1);
      expect(
        body.indexOf(`onChange={(value) => props.onSolidTuningChange?.({ ${key}: value })}`),
        `${key} emits its one-field change`,
      ).toBeGreaterThan(-1);
      expect(
        body.indexOf(`onCommit={(next) => props.onSolidTuningCommit?.({ ${key}: next })}`),
        `${key} emits its one-field commit`,
      ).toBeGreaterThan(-1);
      for (const prop of ['step', 'min', 'max', 'precision'] as const) {
        expect(
          body.indexOf(`${prop}={SOLID_TUNING_BANDS.${key}.${prop}}`),
          `${key} ${prop} comes from the band table`,
        ).toBeGreaterThan(-1);
      }
    }
    for (const label of ['Tip blur', 'Sampling', 'Motion blur']) {
      expect(body.indexOf(`label="${label}"`), `${label} label`).toBeGreaterThan(-1);
      expect(body.indexOf(`ariaLabel="${label}"`), `${label} aria label`).toBeGreaterThan(-1);
    }
    const helperCalls = body.match(/solidTip\w*(?:FromUi|ToUi)\(/g) ?? [];
    expect(helperCalls.length, 'no exponential helper call survives').toBe(0);
    // The band table is the rows' one source of bounds — the artist's ceilings.
    // 261209-ndg (dynamic size): Pressure size is a plain 0..500 px row
    // (step 1, integer), default 50.
    expect(SOLID_TUNING_BANDS.pressureSize).toEqual({ min: 0, max: 500, step: 1, precision: 0 });
    expect(SOLID_TUNING_BANDS.tipBlur).toEqual({ min: 0, max: 1000, step: 1, precision: 0 });
    expect(SOLID_TUNING_BANDS.tipSample).toEqual({ min: 0, max: 10000, step: 1, precision: 0 });
    expect(SOLID_TUNING_BANDS.tipMotionBlur).toEqual({ min: 0, max: 1000, step: 1, precision: 0 });
  });

  it('quick 261221-lqu: Pressure size left the Render tab — Tip blur is the FIRST row of the Brush & tip section', () => {
    const body = stripComments(lightTabSource);
    const sectionAt = body.indexOf('data-testid="right-panel-brush-tip-section"');
    const tipBlurAt = body.indexOf('label="Tip blur"');
    expect(sectionAt, 'the Brush & tip section exists').toBeGreaterThan(-1);
    expect(body.indexOf('label="Pressure size"'), 'the Pressure size row moved to the top bar').toBe(-1);
    expect(tipBlurAt, 'Tip blur is the first row inside the section').toBeGreaterThan(sectionAt);
    // The section header itself stays FIRST (the row mounts under it).
    expect(body.indexOf('text="Brush & tip"')).toBeLessThan(tipBlurAt);
  });

  // quick 261221-fte: the Replace strength row left the top bar for the Render
  // tab — Medium (acrylic) context only, 0..100, writing the canonical key
  // through the one store writer.
  it('quick 261221-fte: the Render tab carries the Replace row (Medium context only, 0..100, canonical writer)', () => {
    const body = stripComments(lightTabSource);
    expect(body).toContain('label="Replace"');
    expect(body).toContain('ariaLabel="Replace"');
    expect(body).toContain('value={aquarelleParams.value.reliefReplace}');
    expect(body).toContain("onChange={(value) => setAquarelleParam('reliefReplace', value)}");
    expect(body).toContain("commitAquarelleSelectionParam('reliefReplace', next)");
    expect(body).toContain('step={1}');
    expect(body).toContain('min={0}');
    expect(body).toContain('max={100}');
    expect(body).toContain("aquarelleActiveTool.value !== 'lift'");
    expect(body).toContain("aquarelleActiveTool.value !== 'water'");
    expect(body).toContain("(aquarelleSelectedMediumId.value ?? DEFAULT_MEDIUM_ID) === 'acrylic'");
    expect(body).toContain("from './aquarelleRecordState'");
    expect(body).toContain("from './aquarellePaintControls'");
    // quick 261221-lqu (direct-drag revision): Pressure size left the tab —
    // Replace now precedes Tip blur inside the Brush & tip section.
    expect(body.indexOf('label="Pressure size"')).toBe(-1);
    expect(body.indexOf('label="Replace"')).toBeGreaterThan(
      body.indexOf('data-testid="right-panel-brush-tip-section"'),
    );
    expect(body.indexOf('label="Replace"')).toBeLessThan(body.indexOf('label="Tip blur"'));
  });

  // quick 261222-vo7: the Medium edge-thickness ridge row sits beside Replace
  // under the same Medium/acrylic gate, 0..100, writing the canonical
  // `reliefEdge` key through the one store writer.
  it('quick 261222-vo7: the Render tab carries the Edge thickness row beside Replace (same gate, 0..100, canonical writer)', () => {
    const body = stripComments(lightTabSource);
    expect(body).toContain('label="Edge thickness"');
    expect(body).toContain('ariaLabel="Edge thickness"');
    expect(body).toContain('value={aquarelleParams.value.reliefEdge}');
    expect(body).toContain("onChange={(value) => setAquarelleParam('reliefEdge', value)}");
    expect(body).toContain("commitAquarelleSelectionParam('reliefEdge', next)");
    // The shared Medium/acrylic gate: both rows mount under replaceRowVisible.
    expect(
      (body.match(/\{replaceRowVisible && \(/g) ?? []).length,
      'Replace + Edge thickness share the one gate',
    ).toBe(2);
    const edgeAt = body.indexOf('label="Edge thickness"');
    expect(edgeAt, 'the Edge thickness row is beside Replace, inside the Brush & tip section').toBeGreaterThan(
      body.indexOf('label="Replace"'),
    );
    expect(edgeAt).toBeGreaterThan(body.indexOf('data-testid="right-panel-brush-tip-section"'));
    expect(edgeAt).toBeLessThan(body.indexOf('label="Tip blur"'));
    const row = body.slice(body.lastIndexOf('<SliderStepper', edgeAt), body.indexOf('/>', edgeAt));
    expect(row, 'studioBar stepper').toContain('studioBar');
    expect(row, 'step 1').toContain('step={1}');
    expect(row, 'bounded 0..100').toContain('min={0}');
    expect(row).toContain('max={100}');
    expect(row, 'integer readout').toContain('precision={0}');
  });

  it('reads the document light with the package default — never a retyped triple', () => {
    const body = stripComments(lightTabSource);
    expect(lightTabSource, 'the default comes from the package').toContain(
      "DEFAULT_LIGHT",
    );
    expect(lightTabSource, 'the default comes from the package').toContain(
      "from '@efxlab/efx-watercolor'",
    );
    expect(body, 'the row value falls back to the package default').toContain(
      'props.light ?? DEFAULT_LIGHT',
    );
    // The triple is never retyped in the app (D-09).
    expect(lightTabSource, 'azimuth default is never retyped').not.toContain('129.8');
    expect(lightTabSource, 'elevation default is never retyped').not.toContain('38.45');
  });

  it('emits one-field patches and never writes the document from the view', () => {
    const body = stripComments(lightTabSource);
    for (const field of ['azimuth', 'elevation', 'intensity']) {
      expect(body, `${field} emits its own one-field patch`).toContain(`{ ${field}: value }`);
    }
    expect(body, 'the change handler is the one write port').toContain('props.onLightChange?.(');
    // The write belongs to the Studio handler; the view never owns persistence.
    expect(body, 'the tab never calls the store mutation').not.toContain('setDocumentLight');
    expect(stripComments(panelSource), 'the panel never calls the store mutation').not.toContain('setDocumentLight');
    // No local light state in the presentational tab (the document is the state).
    expect(body, 'no local state').not.toContain('useState');
    expect(body, 'no signal mirror').not.toContain('signal(');
  });

  it('threads light and onLightChange through the panel into the single tab mount', () => {
    const body = stripComments(panelSource);
    // Both optional props sit beside the paper/grain pair.
    expect(body, 'the panel declares the light prop').toContain('light?: LightSettings;');
    expect(body, 'the panel declares the change port').toContain(
      'onLightChange?: (patch: Partial<LightSettings>) => void;',
    );
    const mountAt = body.indexOf('<RightPanelLightTab');
    expect(mountAt, 'the single tab mount must stay').toBeGreaterThan(-1);
    const mountEnd = body.indexOf('/>', mountAt);
    expect(mountEnd).toBeGreaterThan(mountAt);
    const mount = body.slice(mountAt, mountEnd);
    expect(mount, 'the tab mount carries the document light').toContain('light={light}');
    expect(mount, 'the tab mount carries the one handler').toContain('onLightChange={onLightChange}');
    expect(body.match(/<RightPanelLightTab\b/g) ?? [], 'one tab mount only').toHaveLength(1);
  });

  // 64-18 (CR-02): the release boundary. Every row emits `onCommit` beside
  // `onChange`, carrying the gesture's REACHED value (`next`, the callback
  // argument) — never the render-time `value` prop, which a keyboard/AT step
  // or typed Enter/blur would leave stale and the light would revert.
  it('64-18: every light row emits onCommit with the same one-field patch', () => {
    const body = stripComments(lightTabSource);
    for (const field of ['azimuth', 'elevation', 'intensity']) {
      expect(body, `${field} row emits its own commit patch`).toContain(
        `onCommit={(next) => props.onLightCommit?.({ ${field}: next })}`,
      );
      expect(body, `${field} row keeps its per-move change`).toContain(
        `onChange={(value) => props.onLightChange?.({ ${field}: value })}`,
      );
    }
    // quick 261213-tpo (L6): the Brush & tip rows gain their own commit
    // ports too (the tuning gesture's release boundary); quick 261221-fte adds
    // the Render Replace row; quick 261222-vo7 adds the Edge thickness row;
    // quick 261221-lqu (direct-drag revision) moved the Pressure size row to
    // the top bar — the three light rows + the three sampler rows + the
    // Replace row + the Edge thickness row = eight commit handlers.
    expect(body.match(/onCommit=\{/g) ?? [], 'the light rows + the three sampler rows + the Render Replace row + the Edge thickness row commit').toHaveLength(8);
    // 2026-12-07: the tip-sampler rows add per-move change handlers
    // (2026-12-08: Tip blur is back as the tip PRE-FILTER; quick 261221-fte adds
    // the Render Replace row; quick 261222-vo7 adds the Edge thickness row;
    // the Pressure size row left for the top bar, so the light rows + the
    // three sampler rows + the Replace row + the Edge thickness row decide).
    expect(body.match(/onChange=\{/g) ?? [], 'the light rows + the three sampler rows + the Render Replace row + the Edge thickness row change').toHaveLength(8);
    // The commit port is the Studio handler; the view still never persists.
    expect(body, 'the tab never calls the store mutation').not.toContain('setDocumentLight');
    // One-field patches only: the commit never rebuilds the triple.
    expect(body, 'no whole-object commit').not.toContain('onLightCommit?.(light');
  });

  it('64-18: the panel threads onLightCommit beside onLightChange into the single mount', () => {
    const body = stripComments(panelSource);
    expect(body, 'the panel declares the commit port').toContain(
      'onLightCommit?: (patch: Partial<LightSettings>) => void;',
    );
    const mountAt = body.indexOf('<RightPanelLightTab');
    expect(mountAt, 'the single tab mount must stay').toBeGreaterThan(-1);
    const mountEnd = body.indexOf('/>', mountAt);
    expect(mountEnd).toBeGreaterThan(mountAt);
    const mount = body.slice(mountAt, mountEnd);
    expect(mount, 'the tab mount carries the commit port').toContain('onLightCommit={onLightCommit}');
    expect(mount, 'the change port stays beside it').toContain('onLightChange={onLightChange}');
    // Both stay optional so every existing prop literal still compiles.
    expect(body).toContain('light?: LightSettings;');
    expect(body.match(/<RightPanelLightTab\b/g) ?? [], 'one tab mount only').toHaveLength(1);
  });

  // quick 261213-tpo (L6): the Solid Tuning bag is document-driven on the
  // light trio's exact terms — the Render tab's four Brush & tip rows and the
  // Medium panel's ten rows read the DOCUMENT (passed down), never the session
  // signal, and every row emits one-field change + commit patches upward.
  describe('quick 261213-tpo (L6): document-driven Solid Tuning', () => {
    it('the Render tab falls back to the package DEFAULT_SOLID_TUNING — never a retyped bag', () => {
      const body = stripComments(lightTabSource);
      expect(lightTabSource, 'the tuning default comes from the package').toContain('DEFAULT_SOLID_TUNING');
      expect(body, 'the rows fall back to the package default').toContain(
        'props.solidTuning ?? DEFAULT_SOLID_TUNING',
      );
      // The session signal left the view entirely.
      expect(body, 'the tab never reads the session mirror').not.toContain('aquarelleSolidTuning');
      expect(body, 'the tab never writes the session mirror').not.toContain('setAquarelleSolidTuning');
    });

    it('the panel declares and threads the tuning trio into the single tab mount', () => {
      const body = stripComments(panelSource);
      expect(body, 'the panel declares the bag prop').toContain('solidTuning?: SolidTuning;');
      expect(body, 'the panel declares the change port').toContain(
        'onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;',
      );
      expect(body, 'the panel declares the commit port').toContain(
        'onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;',
      );
      const mountAt = body.indexOf('<RightPanelLightTab');
      expect(mountAt, 'the single tab mount must stay').toBeGreaterThan(-1);
      const mountEnd = body.indexOf('/>', mountAt);
      const mount = body.slice(mountAt, mountEnd);
      expect(mount, 'the tab mount carries the document bag').toContain('solidTuning={solidTuning}');
      expect(mount, 'the tab mount carries the change port').toContain(
        'onSolidTuningChange={onSolidTuningChange}',
      );
      expect(mount, 'the tab mount carries the commit port').toContain(
        'onSolidTuningCommit={onSolidTuningCommit}',
      );
    });

    it('the Medium panel rows are document-driven: passed bag in, patches out', () => {
      const body = stripComments(mediumPanelSource);
      expect(body, 'the rows read the passed bag').toContain('value={props.tuning[props.field]}');
      expect(body, 'the rows emit one-field change patches').toContain('props.onChange?.(patch(value))');
      expect(body, 'the rows emit one-field commit patches').toContain('props.onCommit?.(patch(next))');
      expect(body, 'the panel falls back to the package default').toContain(
        'props.solidTuning ?? DEFAULT_SOLID_TUNING',
      );
      expect(body, 'the panel never reads the session mirror').not.toContain('aquarelleSolidTuning');
      expect(body, 'the panel never writes the session mirror').not.toContain('setAquarelleSolidTuning');
      // The Tip offset row MOVED to the Paint tool tab (quick 261213-tpo UAT
      // follow-up): it is a brush setting, never a SolidTuning field (L3/L5),
      // and it no longer rides this Settings-sheet panel.
      expect(body, 'the moved Tip offset row leaves the Medium panel').not.toContain('aquarelleTipOffset');
    });

    it('threads the tuning trio through the Settings tab, both sheets and the detached Light tab', () => {
      const settingsTab = stripComments(settingsTabSource);
      expect(settingsTab, 'the Settings tab forwards the bag').toContain('solidTuning={props.solidTuning}');
      expect(settingsTab, 'the Settings tab forwards the change port').toContain(
        'onSolidTuningChange={props.onSolidTuningChange}',
      );
      expect(settingsTab, 'the Settings tab forwards the commit port').toContain(
        'onSolidTuningCommit={props.onSolidTuningCommit}',
      );
      const settingsModal = stripComments(settingsModalSource);
      expect(settingsModal, 'the Settings sheet forwards the bag').toContain(
        'solidTuning={props.solidTuning}',
      );
      const detached = stripComments(detachedModalSource);
      expect(detached, 'the detached Light tab carries the bag').toContain(
        'solidTuning={panel.solidTuning}',
      );
      expect(detached, 'the detached Light tab carries the change port').toContain(
        'onSolidTuningChange={panel.onSolidTuningChange}',
      );
    });
  });
});
