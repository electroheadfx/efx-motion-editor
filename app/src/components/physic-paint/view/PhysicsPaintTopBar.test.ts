import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VNode } from 'preact';
import { signal } from '@preact/signals';
import { Eraser, Paintbrush } from 'lucide-preact';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import {
  LiftEditSwitch,
  PhysicsPaintHistoryActionButton,
  PhysicsPaintTopBar,
  ScriptRecordingSwitch,
  TopBarBrushTrigger,
  TopBarDryButton,
  TopBarRebakeButton,
  TopBarTextureTrigger,
  type PhysicsPaintTopBarProps,
} from './PhysicsPaintTopBar';
import { activeModule } from '../../shared/activeModule';
import {
  aquarelleBrushMenuAnchor,
  aquarelleBrushMenuOpen,
  aquarelleBrushMenuTarget,
  aquarelleBrushSizeBand,
  aquarellePaintCanonicalFromPx,
  aquarellePaintSizePx,
  aquarelleScriptRecordingEnabled,
  aquarelleSelectedMediumId,
  aquarelleSelectedTipId,
  aquarelleTextureMenuAnchor,
  aquarelleTextureMenuOpen,
  applyAquarelleMedium,
  recordAquarelleStroke,
  setAquarelleBrushSizeBand,
  setAquarelleScriptRecordingEnabled,
  setAquarelleTextureMenuOpen,
  setAquarelleTool,
} from './aquarelleRecordState';
import {
  aquarelleSelectMode,
  aquarelleStrokeSettingsDismissed,
  aquarelleStrokeTypeFilter,
  setAquarelleSelectMode,
  setAquarelleSelectionEditPort,
} from './aquarelleStrokeSelection';
import {
  clearScriptStrokeSelection,
  setScriptStrokeSelection,
} from './scriptStrokeEdition';
import type { ScriptStrokeAppearancePatch } from './strokeSettingsModel';
import { makeInitialPhysicsPaintStudioSettings } from '../engine/physicsPaintStudioSettings';

const cssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css');
const css = () => readFileSync(cssPath, 'utf8');

const studioPath = resolve(dirname(fileURLToPath(import.meta.url)), '../PhysicsPaintStudio.tsx');
const studioSource = () => readFileSync(studioPath, 'utf8');
const topBarPath = resolve(dirname(fileURLToPath(import.meta.url)), './PhysicsPaintTopBar.tsx');
const topBarSource = () => readFileSync(topBarPath, 'utf8');
const studioViewPath = resolve(dirname(fileURLToPath(import.meta.url)), './PhysicsPaintStudioView.tsx');
const studioViewSource = () => readFileSync(studioViewPath, 'utf8');
const engineActionsPath = resolve(dirname(fileURLToPath(import.meta.url)), '../engine/usePhysicsPaintEngineActions.ts');
const engineActionsSource = () => readFileSync(engineActionsPath, 'utf8');

function getCssRuleBlock(styles: string, selector: string): string {
  const start = styles.indexOf(selector);
  if (start === -1) return '';
  const end = styles.indexOf('}', start);
  return end === -1 ? '' : styles.slice(start, end + 1);
}

/** Strip block + line comments so negative scans never trip on docs. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

type AnyVNode = VNode<Record<string, any>>;

function baseTopBarProps(): PhysicsPaintTopBarProps {
  return {
    brushSize: 11,
    opacity: 100,
    ready: true,
    onBrushSizeChange: vi.fn(),
    moveAvailable: signal(true),
    historyAvailability: signal({ undo: 1, redo: 1 }),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    rebakeAvailable: signal(false),
    onRebakeScript: vi.fn(),
  };
}

function renderTopBar(props: PhysicsPaintTopBarProps): AnyVNode {
  return PhysicsPaintTopBar(props) as AnyVNode;
}

function childrenOf(node: unknown): unknown[] {
  if (Array.isArray(node)) return node.flatMap(childrenOf);
  if (!node || typeof node !== 'object') return [];
  const vnode = node as AnyVNode;
  // Host-only walk: TopBar itself is invoked by hand; nested function
  // components (SliderStepper) must not be expanded — they need hook state.
  const children = vnode.props?.children;
  return [vnode, ...childrenOf(children)];
}

/** The `id` props of the slider controls this bar renders, in DOM order. */
function controlIds(node: unknown): string[] {
  return childrenOf(node)
    .map((child) => (child as AnyVNode).props?.id)
    .filter((id): id is string => typeof id === 'string');
}

function findByAria(tree: AnyVNode, label: string): AnyVNode {
  const match = childrenOf(tree).find((node) => (node as AnyVNode).props?.['aria-label'] === label) as AnyVNode | undefined;
  expect(match, `Missing element with aria-label ${label}`).toBeDefined();
  return match!;
}

describe('PhysicsPaintTopBar small-width responsiveness (36.15-06 fix)', () => {
  it('lets the studio top row grow beyond 58px so wrapped controls are never crushed', () => {
    // 47-01 UAT round 3: row 3 is `auto` — the workflow strip sets its own
    // dynamic height (default = exactly enough for all tracks + Bg, capped at
    // 270px; the top-edge drag handle resizes it). The canvas row absorbs the
    // difference.
    expect(getCssRuleBlock(css(), '.physics-paint-studio {')).toContain('grid-template-rows: minmax(58px, auto) minmax(0, 1fr) auto');
  });

  it('keeps the topbar as one non-wrapping row — centered tools, no grid columns', () => {
    const styles = css();
    const bar = getCssRuleBlock(styles, '.physics-paint-topbar {');
    expect(bar).toContain('display: flex');
    expect(bar).toContain('flex-wrap: nowrap');
    expect(bar).not.toContain('grid-template-columns');
    expect(styles).not.toContain('minmax(170px, 1fr)');
    expect(styles).not.toContain('minmax(120px, 1fr)');
  });

  it('pins the tool cluster to the right edge at every width (261029-hy2)', () => {
    const styles = css();
    const base = styles.slice(0, styles.indexOf('@media'));
    const primary = getCssRuleBlock(base, '.physics-paint-topbar-primary {');
    expect(primary, 'no auto margin — the flex-end pin does the work').not.toContain('margin-left: auto');
    expect(primary).toContain('flex-wrap: nowrap');
    expect(primary, 'primary takes the remaining width and pins inside it').toContain('flex: 1 1 auto');
    expect(primary, 'primary pins its cluster to the right edge').toContain('justify-content: flex-end');
    expect(primary, 'the centered layout is retired').not.toContain('justify-content: center');
    expect(primary, 'primary is the optional-knob query container').toContain('container-type: inline-size');
    const left = getCssRuleBlock(base, '.physics-paint-topbar-left {');
    expect(left, 'left cluster keeps its content width').toContain('flex: 0 0 auto');
    expect(styles, 'the old balanced right spacer is gone').not.toContain('.physics-paint-topbar-right {');
  });

  it('hides the last optional watercolor knobs via container queries (I-11 follow-up)', () => {
    const styles = css();
    // 2026-11-27: the Grain tier left with its control (moved to the Paper
    // tab); Edges now hides first.
    expect(styles, 'Edges hides first at wide viewports').toContain('@container (max-width: 795px)');
    expect(styles, 'narrow-viewport thresholds follow the 115px control width').toContain(
      '@container (max-width: 687px)',
    );
    // Pigment and Grain are never top-bar controls now.
    expect(styles).not.toContain('.physics-paint-topbar-optional-pigment');
    expect(styles).not.toContain('.physics-paint-topbar-optional-grain');
    expect(styles).toContain('.physics-paint-topbar-optional-edges');
    // The hide rules must out-rank .physics-paint-topbar-control's display:flex
    // (the equal-specificity bug that kept every knob visible).
    const controlAt = styles.indexOf('.physics-paint-topbar-control {');
    const hideAt = styles.indexOf('.physics-paint-topbar-primary .physics-paint-topbar-optional-edges');
    expect(controlAt, 'control display rule must exist').toBeGreaterThan(-1);
    expect(hideAt, 'hide rule must exist').toBeGreaterThan(-1);
    expect(hideAt, 'hide rule must follow the control display rule').toBeGreaterThan(controlAt);
  });

  it('hides the Medium knobs in order — the Relief pair first, then Emboss, then Feather noise (261127 + 261225-gdd)', () => {
    const styles = css();
    const body = stripComments(topBarSource());
    expect(body).toContain('class="physics-paint-topbar-optional-emboss"');
    expect(body).toContain('class="physics-paint-topbar-optional-feather"');
    expect(body).toContain('class="physics-paint-topbar-optional-relief"');
    // Wide tiers: the Relief thickness pair hides before Emboss before Feather
    // (1050 → 900 → 750); all out-rank the control display rule by source
    // order, like the watercolor tiers.
    const controlAt = styles.indexOf('.physics-paint-topbar-control {');
    const wideStart = styles.indexOf('@media (min-width: 1181px) {');
    const narrowStart = styles.indexOf('@media (max-width: 1180px) {');
    const wide = styles.slice(wideStart, narrowStart);
    const narrow = styles.slice(narrowStart, styles.indexOf('.physics-paint-segmented-row {'));
    const reliefSelector = '.physics-paint-topbar-primary .physics-paint-topbar-optional-relief';
    const embossSelector = '.physics-paint-topbar-primary .physics-paint-topbar-optional-emboss';
    const featherSelector = '.physics-paint-topbar-primary .physics-paint-topbar-optional-feather';
    for (const block of [wide, narrow]) {
      expect(block.indexOf(reliefSelector), 'the Relief pair has a tier').toBeGreaterThan(-1);
      expect(block.indexOf(embossSelector), 'Emboss has a tier').toBeGreaterThan(-1);
      expect(block.indexOf(featherSelector), 'Feather has a tier').toBeGreaterThan(-1);
    }
    expect(wide).toContain('@container (max-width: 1050px)');
    expect(wide).toContain('@container (max-width: 900px)');
    expect(wide).toContain('@container (max-width: 750px)');
    expect(narrow).toContain('@container (max-width: 890px)');
    expect(narrow).toContain('@container (max-width: 765px)');
    expect(narrow).toContain('@container (max-width: 650px)');
    expect(wide, 'the Relief pair hides at the widest threshold').toContain(
      '@container (max-width: 1050px) {\n    ' + reliefSelector,
    );
    expect(narrow, 'the Relief pair hides at the widest narrow threshold').toContain(
      '@container (max-width: 890px) {\n    ' + reliefSelector,
    );
    expect(wide, 'Emboss hides at the widest threshold').toContain(
      '@container (max-width: 900px) {\n    ' + embossSelector,
    );
    expect(narrow, 'Emboss hides at the widest narrow threshold').toContain(
      '@container (max-width: 765px) {\n    ' + embossSelector,
    );
    expect(styles.indexOf(reliefSelector), 'hide rules follow the control rule').toBeGreaterThan(controlAt);
    expect(styles.indexOf(embossSelector), 'hide rules follow the control rule').toBeGreaterThan(controlAt);
    expect(styles.indexOf(featherSelector), 'hide rules follow the control rule').toBeGreaterThan(controlAt);
  });

  it('hides Water at the deepest threshold, inside the existing media blocks (261029-hy2 CR-02)', () => {
    const styles = css();
    const wideStart = styles.indexOf('@container (max-width: 900px)');
    const narrowStart = styles.indexOf('@container (max-width: 765px)');
    const chainEnd = styles.indexOf('.physics-paint-segmented-row {');
    expect(wideStart, 'the wide hide-chain block exists').toBeGreaterThan(-1);
    expect(narrowStart, 'the narrow hide-chain block exists').toBeGreaterThan(wideStart);
    expect(chainEnd, 'the hide chain is followed by the next base rule').toBeGreaterThan(narrowStart);
    const wide = styles.slice(wideStart, narrowStart);
    const narrow = styles.slice(narrowStart, chainEnd);
    // 3 visible controls = 3 × 140 + 3 × 10 = 450 / 3 × 115 + 3 × 8 = 369,
    // plus the action quartet's ~155 → 605 / 524; the shipped thresholds stay
    // conservative.
    expect(wide).toContain('@container (max-width: 645px)');
    expect(narrow).toContain('@container (max-width: 564px)');
    const waterSelector = '.physics-paint-topbar-primary .physics-paint-topbar-optional-water';
    expect(wide, 'the Water tier lives in the wide block').toContain(waterSelector);
    expect(narrow, 'the Water tier lives in the narrow block').toContain(waterSelector);
    // No new base @media above the first one: the tier follows the Edges tier.
    expect(wide.indexOf(waterSelector)).toBeGreaterThan(wide.indexOf('@container (max-width: 795px)'));
    expect(narrow.indexOf(waterSelector)).toBeGreaterThan(narrow.indexOf('@container (max-width: 687px)'));
    // Out-ranks .physics-paint-topbar-control's display:flex (source order).
    const controlAt = styles.indexOf('.physics-paint-topbar-control {');
    expect(styles.indexOf(waterSelector)).toBeGreaterThan(controlAt);
  });

  it('folds the Eraser cluster instead of clipping it at narrow widths (261029-hy2 CR-02)', () => {
    const styles = css();
    const responsiveStart = styles.indexOf('@media (max-width: 1180px) {\n  .physics-paint-studio {');
    expect(responsiveStart, 'the responsive block exists').toBeGreaterThan(-1);
    // 261130: the old 860px status-pill block (the former slice end) is gone;
    // the lift fold lives in a later narrow block, so slice to the sheet end.
    const responsive = styles.slice(responsiveStart);
    expect(responsive).toContain('.physics-paint-topbar-lift {');
    expect(responsive).toContain('flex-wrap: wrap');
    const strengthAt = responsive.indexOf('.physics-paint-topbar-lift-strength {');
    expect(strengthAt, 'the strength minimum shrinks below 1180').toBeGreaterThan(-1);
    const strength = responsive.slice(strengthAt, responsive.indexOf('}', strengthAt) + 1);
    expect(strength).toContain('min-width: 140px');
    expect(strength).toContain('gap: 4px');
    // Wide seats keep the roomier 180px minimum.
    const base = styles.slice(0, styles.indexOf('@media'));
    const baseStrengthAt = base.indexOf('.physics-paint-topbar-lift-strength {');
    expect(baseStrengthAt).toBeGreaterThan(-1);
    expect(base.slice(baseStrengthAt, base.indexOf('}', baseStrengthAt) + 1)).toContain('min-width: 180px');
  });
});

// 261027-gh9g: the module switcher is gone from the Studio top bar. The
// enlarged brush trigger (thumb + name) seats in the LEFT cluster after the
// Engine ready status pill and opens the brush dropdown.
describe('261027-gh9g top bar brush trigger + centered sliders', () => {
  it('renders the active brush trigger with the preset id in the left slot', () => {
    const tree = renderTopBar(baseTopBarProps());
    const nodes = childrenOf(tree);
    const left = nodes.find((n) => (n as AnyVNode).props?.['class'] === 'physics-paint-topbar-left') as AnyVNode | undefined;
    const primary = nodes.find((n) => (n as AnyVNode).props?.['class'] === 'physics-paint-topbar-primary') as AnyVNode | undefined;
    expect(left, 'left slot must render').toBeDefined();
    expect(primary, 'primary cluster must render').toBeDefined();

    const leftDesc = childrenOf(left);
    const primaryDesc = childrenOf(primary);
    const trigger = leftDesc.find(
      (n) => typeof (n as AnyVNode).props?.onToggle === 'function',
    ) as AnyVNode | undefined;

    expect(trigger, 'brush trigger seats in the left slot').toBeTruthy();
    // 2026-11-22 (artist): BRISTLE ROUND is the new-Brush default.
    expect(trigger!.props?.presetId).toBe('bristle-round');
    expect(primaryDesc.some((n) => typeof (n as AnyVNode).props?.onToggle === 'function'), 'primary holds sliders only').toBe(false);
    // quick-261112: the Paint script/raster switch rides INSIDE the pill,
    // after the trigger button.
    const pill = leftDesc.find((n) => (n as AnyVNode).props?.['class'] === 'physics-paint-topbar-brush-pill');
    expect(pill, 'the pill wrapper hosts the trigger + switch').toBeDefined();
    const switchIdx = leftDesc.findIndex((n) => (n as AnyVNode).type === ScriptRecordingSwitch);
    const triggerIdx = leftDesc.findIndex((n) => typeof (n as AnyVNode).props?.onToggle === 'function');
    expect(switchIdx, 'the switch seats inside the pill').toBeGreaterThan(-1);
    expect(triggerIdx, 'brush trigger stays in the pill').toBeGreaterThan(-1);
    expect(switchIdx, 'the switch follows the trigger button').toBeGreaterThan(triggerIdx);
  });

  it('the trigger opens the dropdown with its own viewport anchor', () => {
    const tree = renderTopBar(baseTopBarProps());
    const trigger = [...childrenOf(tree)].find(
      (n) => typeof (n as AnyVNode).props?.onToggle === 'function',
    ) as AnyVNode;
    const onToggle = trigger.props.onToggle as (event: unknown) => void;
    onToggle({
      currentTarget: { getBoundingClientRect: () => ({ left: 24, bottom: 58 }) },
    });
    try {
      expect(aquarelleBrushMenuOpen.value).toBe(true);
      expect(aquarelleBrushMenuAnchor.value).toEqual({ left: 24, top: 64 });
    } finally {
      aquarelleBrushMenuOpen.value = false;
      aquarelleBrushMenuAnchor.value = null;
    }
  });

  it('source has no module switcher and seats the trigger in the left slot', () => {
    const body = stripComments(topBarSource());
    expect(body).toContain('onBrushSizeChange');
    // 2026-11-27: Pigment is the Watercolor knob; Pickup / Opacity write the
    // params through the bar's own seam.
    expect(body).not.toContain('onOpacityChange');
    expect(body).toContain('physics-aquarelle-pickup');
    expect(body).toContain('physics-aquarelle-opacity');
    expect(body).toContain('setAquarelleParam');
    expect(body, 'the module switcher left the Studio top bar').not.toContain('ModuleSwitcher');
    const leftStart = body.indexOf('class="physics-paint-topbar-left"');
    const primaryStart = body.indexOf('class="physics-paint-topbar-primary"');
    const triggerAt = body.indexOf('<TopBarBrushTrigger');
    expect(leftStart).toBeGreaterThan(-1);
    expect(primaryStart).toBeGreaterThan(leftStart);
    expect(triggerAt, 'brush trigger follows the left-slot opening tag').toBeGreaterThan(leftStart);
    expect(triggerAt, 'brush trigger precedes the primary cluster').toBeLessThan(primaryStart);
    // quick-261112: the switch rides inside the pill, after the trigger. 261130:
    // the EFX mark — not a status pill — seats in the left slot.
    const logoAt = body.indexOf('physics-paint-topbar-logo', leftStart);
    const switchAt = body.indexOf('<ScriptRecordingSwitch />', leftStart);
    expect(switchAt, 'the switch seats in the pill').toBeGreaterThan(leftStart);
    expect(switchAt, 'the switch follows the trigger in source').toBeGreaterThan(triggerAt);
    expect(logoAt, 'the EFX mark seats in the left slot').toBeGreaterThan(leftStart);
    expect(body, 'the boot-time failure pill stays retired').not.toContain('physics-paint-status-pill');
  });

  it('keeps the seating CSS contract: 15px separator, larger thumb, one scrolling row', () => {
    const styles = css();
    const pill = getCssRuleBlock(styles, '.physics-paint-topbar-brush-pill {');
    expect(pill, '15px separator faces the status pill').toContain('margin-left: 15px');
    expect(pill, 'the pill matches the top-bar control height').toContain('height: 38px');
    expect(pill, '2px between the dropdown and the Script mode checkbox').toContain('gap: 2px');
    const logo = getCssRuleBlock(styles, '.physics-paint-topbar-logo {');
    expect(logo).toContain('width: 40px');
    expect(logo).toContain('max-height: 40px');
    const thumb = getCssRuleBlock(styles, '.physics-paint-brush-trigger-thumb {');
    expect(thumb, 'the brush thumb is larger than the old switcher').toContain('width: 96px');
    expect(thumb).toContain('height: 28px');
    const left = getCssRuleBlock(styles, '.physics-paint-topbar-left {');
    expect(left, 'left cluster does not stack a second gap').toContain('gap: 0');
    const bar = getCssRuleBlock(styles, '.physics-paint-topbar {');
    expect(bar, 'tight widths scroll one row rather than overlap').toContain('overflow-x: auto');
  });
});

// quick 261116-gcn: the Textures axis' trigger — a SECOND pill inside the
// shared brush pill opens its own popover. The FIRST onToggle node stays the
// brush trigger so every shipped assertion and picker path is untouched.
describe('quick 261116-gcn Textures trigger', () => {
  afterEach(() => {
    aquarelleTextureMenuOpen.value = false;
    aquarelleTextureMenuAnchor.value = null;
    aquarelleBrushMenuOpen.value = false;
    aquarelleBrushMenuAnchor.value = null;
  });

  it('seats the texture trigger inside the pill, after the brush trigger and before the Script switch', () => {
    const tree = renderTopBar(baseTopBarProps());
    const nodes = childrenOf(tree) as AnyVNode[];
    const pill = nodes.find((n) => n.props?.['class'] === 'physics-paint-topbar-brush-pill');
    expect(pill, 'the pill hosts both triggers').toBeDefined();
    const pillDesc = childrenOf(pill) as AnyVNode[];
    const brushIdx = pillDesc.findIndex((n) => n.type === TopBarBrushTrigger);
    const textureIdx = pillDesc.findIndex((n) => n.type === TopBarTextureTrigger);
    const switchIdx = pillDesc.findIndex((n) => n.type === ScriptRecordingSwitch);
    expect(brushIdx, 'the brush trigger leads the pill').toBeGreaterThan(-1);
    expect(textureIdx, 'the texture trigger follows').toBeGreaterThan(brushIdx);
    expect(switchIdx, 'the Script switch still closes the pill').toBeGreaterThan(textureIdx);
    const texture = pillDesc[textureIdx]!;
    expect(texture.props?.open).toBe(false);
    expect(texture.props?.disabled).toBe(false);
    // The mount threads the shared toggle; the label lives on the button the
    // component returns (invoke it directly — the host walk never expands
    // function components).
    expect(typeof texture.props?.onToggle).toBe('function');
    const textureButton = TopBarTextureTrigger({
      open: texture.props?.open as boolean,
      onToggle: texture.props?.onToggle as never,
      disabled: texture.props?.disabled as boolean,
    }) as AnyVNode;
    expect(textureButton.props?.['aria-label']).toBe('Tips');
    expect(textureButton.props?.['aria-expanded']).toBe(false);
    expect(textureButton.props?.['data-watercolor-texture-trigger']).toBe(true);
    // The shipped first-onToggle contract is untouched.
    const firstToggle = pillDesc.findIndex((n) => typeof n.props?.onToggle === 'function');
    expect(firstToggle).toBe(brushIdx);
  });

  it('clicking the texture trigger opens the Textures menu at its own rect', () => {
    const tree = renderTopBar(baseTopBarProps());
    const texture = [...childrenOf(tree)].find((n) => (n as AnyVNode).type === TopBarTextureTrigger) as AnyVNode;
    expect(texture, 'the texture trigger renders').toBeDefined();
    const firstToggle = [...childrenOf(tree)].find(
      (n) => typeof (n as AnyVNode).props?.onToggle === 'function',
    ) as AnyVNode;
    expect(firstToggle.type, 'the first onToggle node is still the brush trigger').toBe(TopBarBrushTrigger);
    (texture.props?.onToggle as (event: unknown) => void)({
      currentTarget: { getBoundingClientRect: () => ({ left: 120, bottom: 58 }) },
    });
    expect(aquarelleTextureMenuOpen.value).toBe(true);
    expect(aquarelleTextureMenuAnchor.value).toEqual({ left: 120, top: 64 });
    expect(aquarelleBrushMenuOpen.value, 'the brush menu stays untouched').toBe(false);
  });

  it('opening one popover closes the other in both directions', () => {
    // Textures open -> the brush trigger closes it and opens Brushes.
    setAquarelleTextureMenuOpen(true, { left: 120, top: 64 });
    let tree = renderTopBar(baseTopBarProps());
    const brush = [...childrenOf(tree)].find(
      (n) => (n as AnyVNode).type === TopBarBrushTrigger,
    ) as AnyVNode;
    (brush.props?.onToggle as (event: unknown) => void)({
      currentTarget: { getBoundingClientRect: () => ({ left: 24, bottom: 58 }) },
    });
    expect(aquarelleTextureMenuOpen.value).toBe(false);
    expect(aquarelleBrushMenuOpen.value).toBe(true);

    // Brushes open -> the texture trigger closes it and opens Textures.
    tree = renderTopBar(baseTopBarProps());
    const texture = [...childrenOf(tree)].find(
      (n) => (n as AnyVNode).type === TopBarTextureTrigger,
    ) as AnyVNode;
    (texture.props?.onToggle as (event: unknown) => void)({
      currentTarget: { getBoundingClientRect: () => ({ left: 120, bottom: 58 }) },
    });
    expect(aquarelleBrushMenuOpen.value).toBe(false);
    expect(aquarelleTextureMenuOpen.value).toBe(true);
  });

  it('source pins the texture trigger attribute, its label and the second pill seat', () => {
    const body = stripComments(topBarSource());
    expect(body).toContain('data-watercolor-texture-trigger');
    expect(body).toContain('<span class="physics-paint-brush-trigger-name">Tips</span>');
    expect(body).toContain('aria-label="Tips"');
    const pillStart = body.indexOf('class="physics-paint-topbar-brush-pill"');
    const brushAt = body.indexOf('<TopBarBrushTrigger', pillStart);
    const textureAt = body.indexOf('<TopBarTextureTrigger', pillStart);
    const switchAt = body.indexOf('<ScriptRecordingSwitch />', pillStart);
    expect(pillStart, 'the pill mount exists').toBeGreaterThan(-1);
    expect(brushAt, 'the brush trigger seats in the pill').toBeGreaterThan(pillStart);
    expect(textureAt, 'the texture trigger follows the brush trigger').toBeGreaterThan(brushAt);
    expect(switchAt, 'the Script switch stays after both triggers').toBeGreaterThan(textureAt);
    expect(body).not.toContain('useState');
  });
});

// 261029-hy2: ONE tool pill for Brush and Eraser, and the settings cluster
// renders only for tools that own settings.
describe('261029-hy2 tool pill + settings-cluster gating', () => {
  function findPill(tree: AnyVNode): AnyVNode | undefined {
    return (childrenOf(tree) as AnyVNode[]).find((node) => node.type === TopBarBrushTrigger);
  }

  it('renders the tool icon, name and aria-label for both tools', () => {
    const brush = TopBarBrushTrigger({
      tool: 'brush',
      presetId: 'filbert',
      open: false,
      onToggle: () => {},
    }) as AnyVNode;
    expect(brush.type).toBe('button');
    const brushNodes = childrenOf(brush) as AnyVNode[];
    const brushIcon = brushNodes.find((node) => node.props?.class === 'physics-paint-brush-trigger-icon');
    expect(brushIcon, 'the brush pill leads with the Paintbrush icon').toBeDefined();
    expect(brushIcon!.type).toBe(Paintbrush);
    expect(brushIcon!.props?.size).toBe(15);
    expect(brushIcon!.props?.['aria-hidden']).toBe('true');
    const brushName = brushNodes.find((node) => node.props?.class === 'physics-paint-brush-trigger-name');
    expect(brushName?.props?.children).toBe('Filbert');
    expect(brush.props?.title).toBe('Choose a brush');
    expect(brush.props?.['aria-label']).toBe('Brush — Filbert');

    const lift = TopBarBrushTrigger({
      tool: 'lift',
      presetId: 'round',
      open: false,
      onToggle: () => {},
    }) as AnyVNode;
    const liftNodes = childrenOf(lift) as AnyVNode[];
    const liftIcon = liftNodes.find((node) => node.props?.class === 'physics-paint-brush-trigger-icon');
    expect(liftIcon, 'the eraser pill leads with the Eraser icon').toBeDefined();
    expect(liftIcon!.type).toBe(Eraser);
    const liftName = liftNodes.find((node) => node.props?.class === 'physics-paint-brush-trigger-name');
    expect(liftName?.props?.children).toBe('Round');
    expect(lift.props?.title).toBe('Choose an eraser shape');
    expect(lift.props?.['aria-label']).toBe('Eraser — Round');

    // Null tip: the lift name falls back to Filbert (the effective eraser
    // shape), the brush name keeps its generic fallback.
    const nullLift = TopBarBrushTrigger({
      tool: 'lift',
      presetId: null,
      open: false,
      onToggle: () => {},
    }) as AnyVNode;
    const nullLiftName = (childrenOf(nullLift) as AnyVNode[]).find(
      (node) => node.props?.class === 'physics-paint-brush-trigger-name',
    );
    expect(nullLiftName?.props?.children).toBe('Filbert');
    expect(nullLift.props?.['aria-label']).toBe('Choose an eraser shape');
    const nullBrush = TopBarBrushTrigger({
      tool: 'brush',
      presetId: null,
      open: false,
      onToggle: () => {},
    }) as AnyVNode;
    const nullBrushName = (childrenOf(nullBrush) as AnyVNode[]).find(
      (node) => node.props?.class === 'physics-paint-brush-trigger-name',
    );
    expect(nullBrushName?.props?.children).toBe('Brushes');
    expect(nullBrush.props?.['aria-label']).toBe('Choose a brush');
  });

  it('the eraser pill carries the shape testid and the shared trigger attribute', () => {
    const lift = TopBarBrushTrigger({
      tool: 'lift',
      presetId: 'filbert',
      open: false,
      onToggle: () => {},
      testId: 'physics-lift-shape',
    }) as AnyVNode;
    expect(lift.props?.['data-testid']).toBe('physics-lift-shape');
    expect(lift.props?.['data-watercolor-brush-trigger']).toBe(true);
    expect(lift.props?.['aria-haspopup']).toBe('menu');
    expect(lift.props?.['aria-expanded']).toBe(false);
  });

  it('both pills honor the bar disabled prop', () => {
    for (const tool of ['brush', 'lift'] as const) {
      const disabledPill = TopBarBrushTrigger({
        tool,
        presetId: 'filbert',
        open: false,
        onToggle: () => {},
        disabled: true,
      }) as AnyVNode;
      expect(disabledPill.props?.disabled, `${tool} pill follows disabled`).toBe(true);
      const enabledPill = TopBarBrushTrigger({
        tool,
        presetId: 'filbert',
        open: false,
        onToggle: () => {},
      }) as AnyVNode;
      expect(enabledPill.props?.disabled, `${tool} pill is enabled by default`).toBeFalsy();
    }
    // Both top-bar mounts thread the bar's disabled prop into the pill.
    const body = stripComments(topBarSource());
    const mounts = body.match(/<TopBarBrushTrigger[\s\S]*?\/>/g) ?? [];
    expect(mounts.length, 'one pill per tool branch').toBe(2);
    for (const mount of mounts) expect(mount).toContain('disabled={disabled}');
  });

  it('renders the blender bar as Brush size + Blend strength + Dilution alone', () => {
    // quick 261225-hvk: the Blender owns the top bar with its own pair —
    // Brush size, then Blend strength and Dilution (0..100 canonical keys);
    // every other row-law gate is false for the blender context.
    setAquarelleTool('blender');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const ids = controlIds(tree);
      expect(ids).toEqual([
        'physics-brush-size',
        'physics-aquarelle-blend-strength',
        'physics-aquarelle-dilution',
      ]);
      for (const forbidden of [
        'physics-aquarelle-pickup',
        'physics-aquarelle-opacity',
        'physics-aquarelle-feather-noise',
        'physics-aquarelle-emboss',
        'physics-aquarelle-relief-edge',
        'physics-aquarelle-relief-pressure',
        'physics-aquarelle-water',
        'physics-aquarelle-flow',
        'physics-aquarelle-bleed',
        'physics-aquarelle-pigment',
        'physics-aquarelle-edges',
      ]) {
        expect(ids, `Blender must not render ${forbidden}`).not.toContain(forbidden);
      }
      const labels = childrenOf(tree)
        .filter((node) => typeof (node as AnyVNode).props?.label === 'string')
        .map((node) => (node as AnyVNode).props.label);
      expect(labels).toEqual(['Brush size', 'Blend strength', 'Dilution']);
      const pill = findPill(tree);
      expect(pill, 'the Blender keeps the brush pill').toBeDefined();
      expect(pill!.props?.tool).toBe('brush');
      expect(pill!.props?.presetId).toBe('bristle-round');
    } finally {
      setAquarelleTool('brush');
    }
  });

  // quick 261202-m70 (locked CONTEXT law 2): the Water tool owns the bar and
  // renders EXACTLY Brush size, Flow, Bleed, Edges. The Water row itself is
  // Paint-tab-only, so the bar's Water slider is suppressed for this tool.
  it('renders exactly Brush size, Flow, Bleed, Edges for the Water tool', () => {
    setAquarelleTool('water');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const ids = controlIds(tree);
      expect(ids).toEqual([
        'physics-brush-size',
        'physics-aquarelle-flow',
        'physics-aquarelle-bleed',
        'physics-aquarelle-edges',
      ]);
      for (const forbidden of [
        'physics-aquarelle-water',
        'physics-aquarelle-pickup',
        'physics-aquarelle-opacity',
        'physics-aquarelle-feather-noise',
        'physics-aquarelle-emboss',
        'physics-aquarelle-pigment',
        'physics-aquarelle-blend-strength',
        'physics-aquarelle-dilution',
      ]) {
        expect(ids, `Water must not render ${forbidden}`).not.toContain(forbidden);
      }
      // The Water pill keeps the brush response (never a tool-less shell).
      const pill = findPill(tree);
      expect(pill, 'Water keeps the brush pill').toBeDefined();
      expect(pill!.props?.tool).toBe('brush');
    } finally {
      setAquarelleTool('brush');
    }
  });

  // The one-row law: adding Water to the bar must leave every other tool's
  // cluster byte-identical. Watercolor keeps Water + Edges (never Flow/Bleed);
  // the acrylic Brush keeps its bristle knobs and no fluid row.
  it('keeps Watercolor and Brush clusters unchanged by the Water addition', () => {
    setAquarelleTool('watercolor');
    aquarelleSelectedMediumId.value = 'watercolor';
    try {
      const watercolorIds = controlIds(renderTopBar(baseTopBarProps()));
      expect(watercolorIds).toEqual([
        'physics-brush-size',
        'physics-aquarelle-pigment',
        'physics-aquarelle-water',
        'physics-aquarelle-edges',
      ]);
      expect(watercolorIds).not.toContain('physics-aquarelle-flow');
      expect(watercolorIds).not.toContain('physics-aquarelle-bleed');
    } finally {
      setAquarelleTool('brush');
      aquarelleSelectedMediumId.value = 'acrylic';
    }
    const brushIds = controlIds(renderTopBar(baseTopBarProps()));
    expect(brushIds).toEqual([
      'physics-brush-size',
      'physics-aquarelle-pickup',
      'physics-aquarelle-opacity',
      'physics-aquarelle-feather-noise',
      'physics-aquarelle-emboss',
      'physics-aquarelle-relief-edge',
      'physics-aquarelle-relief-pressure',
    ]);
    for (const forbidden of [
      'physics-aquarelle-water',
      'physics-aquarelle-flow',
      'physics-aquarelle-bleed',
      'physics-aquarelle-edges',
      'physics-aquarelle-pigment',
    ]) {
      expect(brushIds, `Brush + acrylic must not render ${forbidden}`).not.toContain(forbidden);
    }
  });

  it('keeps the Eraser cluster untouched by the Water addition', () => {
    setAquarelleTool('lift');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const ids = controlIds(tree);
      expect(ids).toContain('physics-lift-size');
      expect(ids).toContain('physics-lift-strength');
      for (const forbidden of [
        'physics-brush-size',
        'physics-aquarelle-flow',
        'physics-aquarelle-bleed',
        'physics-aquarelle-water',
        'physics-aquarelle-edges',
      ]) {
        expect(ids, `Eraser must not render ${forbidden}`).not.toContain(forbidden);
      }
    } finally {
      setAquarelleTool('brush');
    }
  });

  it('keeps the tool settings cluster for the Watercolor paint tool', () => {
    // quick 261121-mtu: Watercolor is a paint tool with the brush family —
    // without it the Size slider (and every brush setting) would vanish.
    setAquarelleTool('watercolor');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const primary = (childrenOf(tree) as AnyVNode[]).find(
        (node) => node.props?.class === 'physics-paint-topbar-primary',
      );
      expect(primary, 'the action cluster renders').toBeDefined();
      const primaryDesc = childrenOf(primary!) as AnyVNode[];
      expect(
        primaryDesc.some((node) => typeof node.props?.label === 'string'),
        'Watercolor keeps its tool settings',
      ).toBe(true);
    } finally {
      setAquarelleTool('brush');
    }
  });

  it('the pill opens its own dropdown with the tool target and the viewport anchor', () => {
    setAquarelleTool('brush');
    aquarelleBrushMenuOpen.value = false;
    try {
      const brushPill = findPill(renderTopBar(baseTopBarProps()));
      expect(brushPill!.props?.tool).toBe('brush');
      (brushPill!.props?.onToggle as (event: unknown) => void)({
        currentTarget: { getBoundingClientRect: () => ({ left: 24, bottom: 58 }) },
      });
      expect(aquarelleBrushMenuOpen.value).toBe(true);
      expect(aquarelleBrushMenuAnchor.value).toEqual({ left: 24, top: 64 });
      expect(aquarelleBrushMenuTarget.value).toBe('brush');
    } finally {
      aquarelleBrushMenuOpen.value = false;
      aquarelleBrushMenuAnchor.value = null;
      aquarelleBrushMenuTarget.value = 'brush';
    }

    setAquarelleTool('lift');
    try {
      const liftPill = findPill(renderTopBar(baseTopBarProps()));
      expect(liftPill!.props?.tool).toBe('lift');
      (liftPill!.props?.onToggle as (event: unknown) => void)({
        currentTarget: { getBoundingClientRect: () => ({ left: 24, bottom: 58 }) },
      });
      expect(aquarelleBrushMenuOpen.value).toBe(true);
      expect(aquarelleBrushMenuTarget.value).toBe('lift');
    } finally {
      aquarelleBrushMenuOpen.value = false;
      aquarelleBrushMenuAnchor.value = null;
      aquarelleBrushMenuTarget.value = 'brush';
      setAquarelleTool('brush');
    }
  });

  it('replaces the native shape picker with the eraser pill (261029-hy2)', () => {
    setAquarelleTool('lift');
    try {
      const pill = findPill(renderTopBar(baseTopBarProps()));
      expect(pill, 'the Eraser tool seats the shared pill in the left slot').toBeDefined();
      expect(pill!.props?.tool).toBe('lift');
      expect(pill!.props?.presetId).toBe('filbert');
      expect(pill!.props?.testId).toBe('physics-lift-shape');
      // The retired picker is gone from disk and from the top bar, while its
      // testid, the Eraser cluster and the lift tip read survive.
      const body = stripComments(topBarSource());
      expect(body).toContain('physics-lift-shape');
      expect(body).toContain('physics-paint-topbar-lift');
      expect(body).toContain('aquarelleLiftTipId');
      expect(body).not.toContain('<LiftShapePicker');
      expect(body).not.toContain("from './LiftShapePicker'");
      expect(body).toContain("const liftTipId = aquarelleLiftTipId.value ?? 'filbert';");
    } finally {
      setAquarelleTool('brush');
    }
  });
});

// 261017-vcn Q6: the grain widgets left the top bar for the Paper tab.
// 2026-11-27 (artist's live ruling): the Medium bar carries Brush size +
// Blend + Opacity + Feather noise + Emboss — Pigment is the Watercolor
// context's knob, and the watercolor-only Edges / Grain knobs leave with
// their rows. 261225-gdd follow-up: the Paint tab's Relief thickness pair
// (Edge thickness, Pressure thickness) mirrors after Emboss.
describe('261017-vcn top bar slim (I-04 remainder)', () => {
  it('renders Brush size + Blend + Opacity + Feather noise + Emboss + Edge thickness + Pressure thickness for Medium and no Background / Grain rows', () => {
    // 261027-klx: Water color is the only module — the bar has one branch.
    const props = baseTopBarProps();
    const tree = renderTopBar(props);
    // Host-only walk: TopBarSlider wraps SliderStepper and must not be
    // expanded (hook state). The wrapper carries the label prop.
    const controls = childrenOf(tree).filter(
      (node) => typeof (node as AnyVNode).props?.label === 'string',
    ) as AnyVNode[];
    const labels = controls.map((s) => s.props.label);
    expect(labels).toEqual([
      'Brush size',
      'Blend',
      'Opacity',
      'Feather noise',
      'Emboss',
      'Edge thickness',
      'Pressure thickness',
    ]);
    expect(labels).not.toContain('Pigment');
    expect(labels).not.toContain('Grain scale');
    // The retired rows leave the render tree.
    expect(() => findByAria(tree, 'Grain strength')).toThrow();
    expect(() => findByAria(tree, 'Background')).toThrow();
  });
});

// 261018-f15 C1: Pigment / Water / Edges ride the watercolor branch after the
// primary control and write setAquarelleParam('load' | 'water' | 'edge').
// The primary control is Pigment (`load`) in Water color — never Opacity.
describe('261018-f15 watercolor top-bar aquarelle globals', () => {
  it('watercolor branch shows Brush size, Pigment, Water and Edges', async () => {
    vi.resetModules();
    vi.doMock('../../shared/activeModule', () => ({
      activeModule: { value: 'watercolor' },
      WATERCOLOR_ONLY: true,
      setActiveModule: () => {},
    }));
    vi.doMock('./aquarelleRecordState', () => ({
      aquarelleParams: { value: { size: 22, load: 80, water: 40, edge: 60, granulation: 35, lift: 22 } },
      aquarelleActiveTool: { value: 'brush' },
      // quick 261124-iq9: this case pins the WATERCOLOR bar (five labels,
      // Water included); the mock states the medium the gate reads.
      aquarelleSelectedMediumId: { value: 'watercolor' },
      aquarelleSelectedTipId: { value: 'chalk' },
      // 261029-hy2: the bar reads the lift tip unconditionally now (the pill's
      // preset for the Eraser tool), exactly like aquarelleSelectedTipId.
      aquarelleLiftTipId: { value: null },
      // quick 261116-inu / Task 8: the split size pair and the ONE px mapping.
      aquarelleLiftSize: { value: 12 },
      aquarellePaintSizePx: () => 96,
      aquarellePaintCanonicalFromPx: (px: number) => px,
      aquarelleBrushSizeBand: { value: 'size' },
      setAquarelleBrushSizeBand: vi.fn(),
      setAquarelleLiftSize: vi.fn(),
      aquarelleBrushMenuOpen: { value: false },
      // quick 261116-gcn: the bar reads the second popover's open state.
      aquarelleTextureMenuOpen: { value: false },
      aquarelleScriptRecordingEnabled: { value: true, peek: () => true },
      setAquarelleBrushMenuOpen: vi.fn(),
      setAquarelleTextureMenuOpen: vi.fn(),
      setAquarelleLiftTipId: vi.fn(),
      setAquarelleParam: vi.fn(),
      setAquarelleScriptRecordingEnabled: vi.fn(),
    }));
    try {
      const { PhysicsPaintTopBar: WatercolorTopBar } = await import('./PhysicsPaintTopBar');
      const tree = WatercolorTopBar(baseTopBarProps()) as AnyVNode;
      const controls = childrenOf(tree).filter(
        (node) => typeof (node as AnyVNode).props?.label === 'string',
      ) as AnyVNode[];
      const labels = controls.map((s) => s.props.label);
      expect(labels).toEqual(['Brush size', 'Pigment', 'Water', 'Edges']);
    } finally {
      vi.doUnmock('../../shared/activeModule');
      vi.doUnmock('./aquarelleRecordState');
      vi.resetModules();
    }
  });

  it('Load / Water / Edges / Pickup / Opacity / Emboss route to setAquarelleParam (source pin)', () => {
    const body = stripComments(topBarSource());
    expect(body).toContain('setAquarelleParam');
    expect(body).toContain("setAquarelleParam('load'");
    expect(body).toContain("setAquarelleParam('water'");
    expect(body).toContain("setAquarelleParam('edge'");
    expect(body).toContain("setAquarelleParam('pickup'");
    expect(body).toContain("setAquarelleParam('featherNoise'");
    expect(body).toContain("setAquarelleParam('emboss'");
    expect(body).not.toContain("setAquarelleParam('reliefReplace'");
    // 261222-vo7 revision (artist UAT 2026-12-23) moved Edge thickness into
    // the Paint tab Relief group; 261225-gdd follow-up cloned the Relief
    // thickness pair (Edge thickness, Pressure thickness) beside Emboss in
    // the top bar on the same shared row law.
    expect(body).toContain("setAquarelleParam('reliefEdge'");
    expect(body).toContain("setAquarelleParam('reliefPressure'");
    // Opacity writes the stored transparency key inverted (100 = opaque).
    expect(body).toContain("setAquarelleParam('edgeFade', 100 - value)");
    // Grain has no top-bar control.
    expect(body).not.toContain('physics-paint-topbar-optional-grain');
    expect(body).not.toContain("setAquarelleParam('granulation'");
    // 261027-klx: one module — no branch gate.
    expect(body).not.toContain('isWatercolor');
    // Every optional knob is gated through the shared row law (one import +
    // twelve call sites; quick 261202-m70 added the Flow/Bleed gates,
    // 261225-gdd added reliefEdge + reliefPressure, quick 261225-hvk added the
    // blender pair blendStrength + dilution).
    expect(body.split('isAquarelleParamRowVisible').length - 1).toBe(14);
    // quick 261225-hvk: the blender owns the bar and its pair routes through
    // the one param seam (live) and the one selection commit seam (release).
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendStrength')");
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'dilution')");
    expect(body).toContain("setAquarelleParam('blendStrength'");
    expect(body).toContain("setAquarelleParam('dilution'");
    expect(body).toContain("activeTool === 'blender'");
    // quick 261226-qeu: the Relief rows are Paint-tab-only for Blend — the top
    // bar suppresses them through the activeTool !== 'blender' prefix.
    expect(body).toContain("activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'emboss')");
    expect(body).toContain("activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefEdge')");
    expect(body).toContain("activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefPressure')");
    // quick 261202-m70: the Water tool's own bar — Flow and Bleed resolve
    // through the SAME selector (no hand-rolled medium gate).
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'flow')");
    expect(body).toContain("isAquarelleParamRowVisible(activeTool, selectedMediumId, 'bleed')");
    expect(body).toContain("setAquarelleParam('flow'");
    expect(body).toContain("setAquarelleParam('bleed'");
    // Optional knobs carry the query-hidden classes.
    expect(body).toContain('physics-paint-topbar-optional-edges');
    expect(body).toContain('physics-paint-topbar-optional-relief');
  });
});

// 260923-bcm Task 3 (RED): one synchronous action writes settings + track
// mirror + document fallback, never the engine visible background, and every
// fond-input dep list names settings.grainScale / props.background.grainScale.
// 261017-vcn I-04 remainder: the surviving grain pair also writes the
// paper-display record (setPaper*) so the paper-display record and the
// document fallback / track metadata stay in sync in the same turn.
describe('260923-bcm Studio live wiring source pins', () => {
  it('handleGrainScaleChange writes settings, paper-display, mirror, and fallback without an engine call', () => {
    const studio = studioSource();
    const start = studio.indexOf('const handleGrainScaleChange');
    expect(start, 'handleGrainScaleChange must exist in PhysicsPaintStudio').toBeGreaterThan(-1);
    const body = studio.slice(start, studio.indexOf('\n  const ', start + 1) > -1 ? studio.indexOf('\n  const ', start + 1) : start + 800);
    expect(body.indexOf('setGrainScale'), 'must write the settings mirror').toBeGreaterThan(-1);
    expect(body.indexOf('setPaperScale'), 'must write the paper-display record').toBeGreaterThan(-1);
    expect(body.indexOf('setRotoBackgroundMetadata'), 'must write track metadata').toBeGreaterThan(-1);
    expect(body.indexOf('setBackgroundFallback'), 'must write the document fallback').toBeGreaterThan(-1);
    expect(body.indexOf('backgroundModeToFallback'), 'must map the mode to a fallback').toBeGreaterThan(-1);
    expect(body.indexOf('setVisibleBackground'), 'no engine visible-background call').toBe(-1);
    expect(body.indexOf('setBgMode'), 'no engine bg-mode call').toBe(-1);
  });

  it('handleGrainStrengthChange writes settings, paper-display, mirror, and fallback without an engine call', () => {
    const studio = studioSource();
    const start = studio.indexOf('const handleGrainStrengthChange');
    expect(start, 'handleGrainStrengthChange must exist in PhysicsPaintStudio').toBeGreaterThan(-1);
    const body = studio.slice(start, studio.indexOf('\n  const ', start + 1) > -1 ? studio.indexOf('\n  const ', start + 1) : start + 800);
    expect(body.indexOf('setGrainStrength'), 'must write the settings mirror').toBeGreaterThan(-1);
    expect(body.indexOf('setPaperStrength'), 'must write the paper-display record').toBeGreaterThan(-1);
    expect(body.indexOf('setRotoBackgroundMetadata'), 'must write track metadata').toBeGreaterThan(-1);
    expect(body.indexOf('setBackgroundFallback'), 'must write the document fallback').toBeGreaterThan(-1);
    expect(body.indexOf('backgroundModeToFallback'), 'must map the mode to a fallback').toBeGreaterThan(-1);
    expect(body.indexOf('setVisibleBackground'), 'no engine visible-background call').toBe(-1);
    expect(body.indexOf('setBgMode'), 'no engine bg-mode call').toBe(-1);
  });

  it('setGrainScale is updateSetting only with no engine visible-background call', () => {
    const actions = engineActionsSource();
    const start = actions.indexOf('const setGrainScale');
    expect(start, 'setGrainScale must exist in usePhysicsPaintEngineActions').toBeGreaterThan(-1);
    const body = actions.slice(start, actions.indexOf('\n  const ', start + 1));
    // studio-reopen-paper-washout: paper-display settings ride the engine-free
    // updatePaperDisplaySetting helper (the grain scale must survive an engine
    // that is not ready yet). The no-engine-call half of the contract is below.
    expect(body.includes("updatePaperDisplaySetting('grainScale'") || body.includes("updateSetting('grainScale'")).toBe(true);
    expect(body).not.toContain('setVisibleBackground');
    expect(body).not.toContain('setBgMode');
    expect(body).not.toContain('setPaperGrain');
    expect(actions).toContain('setGrainScale');
  });

  it('settings.grainScale rides the rightPanel memo (grain left the TopBar), playback composition, and canvasStack deps', () => {
    const studio = studioSource();

    // 261017-vcn: the grain pair left the top bar — its memo no longer names
    // grainScale. The dep belongs on the rightPanel memo now. Scalar predicates
    // keep TAP diagnostics one-line.
    const topBarResolve = studio.slice(studio.indexOf('const topBar = topBarPropsMemo.resolve'));
    const topBarDeps = topBarResolve.slice(0, topBarResolve.indexOf('], () =>'));
    expect(topBarDeps.indexOf('settings.grainScale'), 'topBar deps must drop grainScale').toBe(-1);
    expect(topBarDeps.indexOf('settings.grainStrength'), 'topBar deps must drop grainStrength').toBe(-1);
    expect(topBarDeps.indexOf('settings.background'), 'topBar deps must drop background').toBe(-1);
    const topBarBody = topBarResolve.slice(0, topBarResolve.indexOf('});'));
    expect(topBarBody.indexOf('grainScale: settings.grainScale'), 'topBar body must drop grainScale').toBe(-1);
    expect(topBarBody.indexOf('onGrainScaleChange:'), 'topBar body must drop onGrainScaleChange').toBe(-1);

    const rightPanelResolve = studio.slice(studio.indexOf('const rightPanel = rightPanelPropsMemo.resolve'));
    const rightPanelDeps = rightPanelResolve.slice(0, rightPanelResolve.indexOf('], () =>'));
    expect(rightPanelDeps.indexOf('settings.grainScale'), 'rightPanel deps must name grainScale').toBeGreaterThan(-1);
    expect(rightPanelDeps.indexOf('settings.grainStrength'), 'rightPanel deps must name grainStrength').toBeGreaterThan(-1);
    expect(rightPanelDeps.indexOf('handleGrainStrengthChange'), 'rightPanel deps must name strength handler').toBeGreaterThan(-1);
    expect(rightPanelDeps.indexOf('handleGrainScaleChange'), 'rightPanel deps must name scale handler').toBeGreaterThan(-1);
    const rightPanelBody = rightPanelResolve.slice(0, rightPanelResolve.indexOf('onColorChange'));
    expect(rightPanelBody.indexOf('grainScale: settings.grainScale'), 'rightPanel body must pass grainScale').toBeGreaterThan(-1);
    expect(rightPanelBody.indexOf('onGrainScaleChange: handleGrainScaleChange'), 'rightPanel body must pass scale handler').toBeGreaterThan(-1);
    expect(rightPanelBody.indexOf('onGrainStrengthChange: handleGrainStrengthChange'), 'rightPanel body must pass strength handler').toBeGreaterThan(-1);

    const composition = studio.slice(studio.indexOf('const cachedRotoPlaybackComposition'));
    const compositionDeps = composition.slice(0, composition.indexOf(']);'));
    expect(compositionDeps.indexOf('settings.grainScale'), 'playback composition must name grainScale').toBeGreaterThan(-1);

    const canvasStack = studio.slice(studio.indexOf('const canvasStack = canvasStackPropsMemo.resolve'));
    const canvasStackDeps = canvasStack.slice(0, canvasStack.indexOf('], () =>'));
    expect(canvasStackDeps.indexOf('settings.grainScale'), 'canvasStack deps must name grainScale').toBeGreaterThan(-1);
    expect(canvasStackDeps.indexOf('physicPaintVersion.value'), 'canvasStack deps must name physicPaintVersion').toBeGreaterThan(-1);
  });

  it('StudioView PlaybackBackground effect deps include props.background.grainScale', () => {
    const view = studioViewSource();
    const effect = view.slice(view.indexOf('function PhysicsPaintRotoPlaybackBackground'));
    const deps = effect.slice(effect.indexOf('}, ['), effect.indexOf(']);') + 1);
    expect(deps).toContain('props.background.grainScale');
    expect(deps).toContain('props.background.grainStrength');
  });

  it('engine actions destructure and export setGrainScale for the grain handlers', () => {
    const studio = studioSource();
    // 261027-klx: the engine-actions surface collapsed to paper display only —
    // the destructure is the three paper/grain setters, no tool funnel.
    const destructureStart = studio.indexOf('const { setBackground, setGrainStrength, setGrainScale, setPaperEmboss } = usePhysicsPaintEngineActions({');
    expect(destructureStart, 'paper-display destructure must exist').toBeGreaterThan(-1);
    const destructure = studio.slice(destructureStart, studio.indexOf('} = usePhysicsPaintEngineActions'));
    expect(destructure).toContain('setGrainScale');
    expect(destructure).toContain('setGrainStrength');
    expect(destructure).toContain('setPaperEmboss');
    expect(studio).not.toContain('selectTool: selectToolEngine');
  });
});

// Hydration round trip (Task 1 spine + Task 3 control default) — the settings
// suite owns the full fallback restore; this pins the shared default here so a
// TopBar default drift is caught with the control.
describe('260923-bcm grain scale hydration defaults', () => {
  it('makeInitial settings default grainScale to 1', () => {
    expect(makeInitialPhysicsPaintStudioSettings().grainScale).toBe(1);
  });
});

// 261027-k6j — the session "Script" switch: a native role="switch" pill that
// seats immediately after the brush trigger and gates stroke recording only.
describe('261027-k6j Script switch', () => {
  function renderSwitch() {
    return ScriptRecordingSwitch() as AnyVNode;
  }

  it('rides inside the brush pill, after the trigger button', () => {
    const previousModule = activeModule.value;
    activeModule.value = 'watercolor';
    try {
      const tree = renderTopBar(baseTopBarProps());
      const left = childrenOf(tree).find(
        (n) => (n as AnyVNode).props?.['class'] === 'physics-paint-topbar-left',
      ) as AnyVNode | undefined;
      expect(left, 'left slot must render').toBeDefined();
      const leftDesc = childrenOf(left!);
      const triggerIdx = leftDesc.findIndex(
        (n) => typeof (n as AnyVNode).props?.onToggle === 'function',
      );
      const switchIdx = leftDesc.findIndex((n) => (n as AnyVNode).type === ScriptRecordingSwitch);
      expect(triggerIdx, 'brush trigger seats in the pill').toBeGreaterThan(-1);
      expect(switchIdx, 'Script switch seats in the pill').toBeGreaterThan(-1);
      expect(switchIdx, 'the switch follows the trigger').toBeGreaterThan(triggerIdx);
    } finally {
      activeModule.value = previousModule;
    }
  });

  it('a ready engine shows the EFX mark in the old status seat', () => {
    const nodes = childrenOf(renderTopBar(baseTopBarProps())) as AnyVNode[];
    const logo = nodes.find((n) => String(n.props?.['class'] ?? '') === 'physics-paint-topbar-logo');
    expect(logo, 'the EFX mark seats in the left slot').toBeDefined();
    expect(logo!.type).toBe('img');
    expect(logo!.props?.src).toBe('/img/efx-logo.png');
    expect(logo!.props?.alt).toBe('EFX Motion');
    expect(nodes.some((n) => String(n.props?.['class'] ?? '').includes('physics-paint-status-pill'))).toBe(false);
  });

  it('an initializing engine keeps the EFX mark and only hides the switch', () => {
    // `ready` is the APPLY readiness gate (boot, playback, apply-in-flight all
    // make it false) — it is not an engine-failure signal, so the mark must not
    // be swapped for a failure pill during ordinary initialization (261130).
    const tree = renderTopBar({ ...baseTopBarProps(), ready: false });
    const nodes = childrenOf(tree) as AnyVNode[];
    expect(nodes.some((n) => n.type === ScriptRecordingSwitch), 'no switch before the engine is ready').toBe(false);
    const logo = nodes.find((n) => String(n.props?.['class'] ?? '') === 'physics-paint-topbar-logo');
    expect(logo, 'the mark stays while the engine initializes').toBeDefined();
    expect(logo!.props?.src).toBe('/img/efx-logo.png');
    expect(logo!.props?.alt).toBe('EFX Motion');
    expect(nodes.some((n) => String(n.props?.['class'] ?? '').includes('physics-paint-status-pill')), 'no failure pill exists').toBe(false);
  });

  it('renders a pulse dot + STATE label mirrored to the session signal', () => {
    const previous = aquarelleScriptRecordingEnabled.value;
    setAquarelleScriptRecordingEnabled(true);
    try {
      const tree = renderSwitch();
      expect(tree.type).toBe('button');
      expect(tree.props?.type).toBe('button');
      expect(tree.props?.role).toBe('switch');
      expect(tree.props?.['aria-checked']).toBe('true');
      expect(tree.props?.['aria-label']).toBe('Script recording');
      expect(tree.props?.['data-testid']).toBe('physics-script-mode');
      expect(String(tree.props?.class)).toContain('physics-paint-script-dot');
      expect(String(tree.props?.class)).toContain('is-on');
      expect(String(tree.props?.title)).toContain('Script mode');
      expect(String(tree.props?.title)).toContain("into this key's script");
      const dot = childrenOf(tree).find(
        (n) => (n as AnyVNode).props?.class === 'physics-paint-script-dot-mark',
      ) as AnyVNode | undefined;
      expect(dot, 'the dot mark renders').toBeDefined();
      expect(dot!.props?.['aria-hidden']).toBe('true');
      const idle = childrenOf(tree).find(
        (n) => (n as AnyVNode).props?.class === 'physics-paint-script-dot-label-idle',
      ) as AnyVNode | undefined;
      expect(idle?.props?.children).toBe('Script');
      // Hover previews the mode a click switches to.
      const next = childrenOf(tree).find(
        (n) => (n as AnyVNode).props?.class === 'physics-paint-script-dot-label-hover',
      ) as AnyVNode | undefined;
      expect(next?.props?.children).toBe('Pixel');
      expect(next!.props?.['aria-hidden']).toBe('true');

      setAquarelleScriptRecordingEnabled(false);
      const offTree = renderSwitch();
      expect(String(offTree.props?.class)).not.toContain('is-on');
      expect(offTree.props?.['aria-checked']).toBe('false');
      // Stable accessible name + seat; only the visible state text flips.
      expect(offTree.props?.['aria-label']).toBe('Script recording');
      expect(offTree.props?.['data-testid']).toBe('physics-script-mode');
      expect(String(offTree.props?.title)).toContain('Pixel mode');
      const offIdle = childrenOf(offTree).find(
        (n) => (n as AnyVNode).props?.class === 'physics-paint-script-dot-label-idle',
      ) as AnyVNode | undefined;
      expect(offIdle?.props?.children).toBe('Pixel');
      const offNext = childrenOf(offTree).find(
        (n) => (n as AnyVNode).props?.class === 'physics-paint-script-dot-label-hover',
      ) as AnyVNode | undefined;
      expect(offNext?.props?.children).toBe('Script');

      // Toggling flips through the session setter.
      (offTree.props?.onClick as () => void)();
      expect(aquarelleScriptRecordingEnabled.value).toBe(true);
    } finally {
      setAquarelleScriptRecordingEnabled(previous);
    }
  });

  it('source pins the pulse-dot contract and never uses useState', () => {
    const body = stripComments(topBarSource());
    expect(body).toContain('role="switch"');
    expect(body).toContain('data-testid="physics-script-mode"');
    expect(body).toContain('aria-label="Script recording"');
    expect(body).toContain('setAquarelleScriptRecordingEnabled');
    expect(body).not.toContain('type="checkbox"');
    expect(body).not.toContain('useState');
  });

  it('pins the reference track/knob/label CSS contract', () => {
    const styles = css();
    const track = getCssRuleBlock(styles, '.physics-paint-script-switch-track {');
    expect(track).toContain('width: 40px');
    expect(track).toContain('height: 22px');
    expect(track).toContain('border-radius: 999px');
    expect(track).toContain('background: #5a5d61');
    const onTrack = getCssRuleBlock(styles, '.physics-paint-script-switch.is-on .physics-paint-script-switch-track {');
    expect(onTrack).toContain('#2f9fe0');
    const knob = getCssRuleBlock(styles, '.physics-paint-script-switch-knob {');
    expect(knob).toContain('width: 16px');
    const onKnob = getCssRuleBlock(styles, '.physics-paint-script-switch.is-on .physics-paint-script-switch-knob {');
    expect(onKnob).toContain('translateX(18px)');
    const label = getCssRuleBlock(styles, '.physics-paint-script-switch-label {');
    expect(label).toContain('font-size: 12px');
    // quick-261112: the top-bar Edit switch stacks its label UNDER the toggle.
    const stacked = getCssRuleBlock(styles, '.physics-paint-topbar .physics-paint-script-switch {');
    expect(stacked).toContain('flex-direction: column');
    expect(stacked).not.toContain('column-reverse');
    expect(stacked).toContain('align-items: center');
    // 261116: the paint-mode control is a pulse dot + state label; the old
    // checkbox rules are gone (no backward-compat shim).
    expect(styles).not.toContain('physics-paint-script-checkbox');
    const dot = getCssRuleBlock(styles, '.physics-paint-script-dot {');
    expect(dot).toContain('display: inline-flex');
    expect(dot).toContain('align-items: center');
    expect(dot).toContain('height: 38px');
    expect(dot).toContain('border: none');
    // The global button rule uppercases text; the state label opts out.
    expect(dot).toContain('text-transform: none');
    const mark = getCssRuleBlock(styles, '.physics-paint-script-dot-mark {');
    expect(mark).toContain('position: relative');
    expect(mark).toContain('border-radius: 999px');
    expect(mark).toContain('background: transparent');
    expect(mark).toContain('1.5px solid #7a818a');
    const onMark = getCssRuleBlock(styles, '.physics-paint-script-dot.is-on .physics-paint-script-dot-mark {');
    expect(onMark).toContain('#f5a623');
    const halo = getCssRuleBlock(styles, '.physics-paint-script-dot-mark::after {');
    expect(halo).toContain('width: 10px');
    expect(halo).toContain('border-radius: 999px');
    expect(halo).toContain('box-shadow: 0 0 8px 2px rgba(245, 166, 35, 0.55)');
    expect(halo).toContain('will-change: transform, opacity');
    const onHalo = getCssRuleBlock(styles, '.physics-paint-script-dot.is-on .physics-paint-script-dot-mark::after {');
    expect(onHalo).toContain('animation: physics-paint-heartbeat 2.4s');
    const heartbeat = styles.slice(styles.indexOf('@keyframes physics-paint-heartbeat'));
    expect(heartbeat).not.toBe('');
    expect(heartbeat).toContain('scale(1.6)');
    const dotLabel = getCssRuleBlock(styles, '.physics-paint-script-dot-label {');
    expect(dotLabel).toContain('font-size: 11px');
    expect(dotLabel).toContain('font-weight: 700');
    expect(dotLabel).toContain('min-width: 36px');
    expect(dotLabel).toContain('text-align: left');
    const onLabel = getCssRuleBlock(styles, '.physics-paint-script-dot.is-on .physics-paint-script-dot-label {');
    expect(onLabel).toContain('#e8edf4');
    // Hover: no blue button fill — white text and a Script ⇄ Pixel preview.
    const hoverButton = getCssRuleBlock(styles, '.physics-paint-script-dot:hover:not(:disabled) {');
    expect(hoverButton).toContain('background: transparent');
    expect(hoverButton).toContain('color: #fff');
    const hoverLabel = getCssRuleBlock(styles, '.physics-paint-script-dot:hover .physics-paint-script-dot-label {');
    expect(hoverLabel).toContain('color: #fff');
    const hoverIdle = getCssRuleBlock(styles, '.physics-paint-script-dot:hover .physics-paint-script-dot-label-idle {');
    expect(hoverIdle).toContain('opacity: 0');
    const hoverNext = getCssRuleBlock(styles, '.physics-paint-script-dot:hover .physics-paint-script-dot-label-hover {');
    expect(hoverNext).toContain('opacity: 1');
    const reducedMotion = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedMotion).toContain('animation: none');
    expect(reducedMotion).toContain('opacity: 0.8');
  });
});


describe('261028-k03b / 261029-eur Eraser tool controls', () => {
  it('swaps the brush cluster for Eraser strength + the Edit switch', () => {
    setAquarelleTool('lift');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const nodes = childrenOf(tree) as AnyVNode[];
      const strength = nodes.find((node) => node.props?.['data-testid'] === 'physics-lift-strength');
      const editSwitch = nodes.find((node) => node.type === LiftEditSwitch);
      expect(strength).toBeDefined();
      expect(editSwitch, 'the Edit switch seats inside the Eraser cluster').toBeDefined();
      // The retired one-shot selection button is gone.
      expect(nodes.some((node) => node.props?.['data-testid'] === 'physics-lift-select')).toBe(false);
      // The brush knobs do not describe an eraser stroke.
      expect(nodes.some((node) => node.props?.label === 'Brush size')).toBe(false);
      expect(nodes.some((node) => node.props?.label === 'Pigment')).toBe(false);
    } finally {
      setAquarelleTool('brush');
    }
  });

  it('renders the Edit switch as a role="switch" driving the real setter', () => {
    setAquarelleSelectMode(false);
    // IN-04: arm the dismissal flag first, so the off -> on assertion below
    // exercises the real reset path instead of passing trivially.
    aquarelleStrokeSettingsDismissed.value = true;
    try {
      const moveAvailable = signal(true);
      const offTree = LiftEditSwitch({ moveAvailable }) as AnyVNode;
      expect(offTree.type).toBe('button');
      expect(offTree.props?.type).toBe('button');
      expect(offTree.props?.role).toBe('switch');
      expect(offTree.props?.['aria-checked']).toBe('false');
      expect(offTree.props?.['data-testid']).toBe('physics-lift-edit');
      expect(String(offTree.props?.class)).not.toContain('is-on');
      expect(offTree.props?.disabled).toBe(false);
      const label = childrenOf(offTree).find(
        (node) => (node as AnyVNode).props?.class === 'physics-paint-script-switch-label',
      ) as AnyVNode | undefined;
      expect(label?.props?.children).toBe('Edit');

      // Off -> on: one call sets select mode AND the lift filter, and clears
      // an explicit close left over from an earlier session (the choke point
      // is the flag's only reset site).
      (offTree.props?.onClick as () => void)();
      expect(aquarelleSelectMode.value).toBe(true);
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      expect(aquarelleStrokeSettingsDismissed.value, 'off -> on re-arms the dialog').toBe(false);

      const onTree = LiftEditSwitch({ moveAvailable }) as AnyVNode;
      expect(onTree.props?.['aria-checked']).toBe('true');
      expect(String(onTree.props?.class)).toContain('is-on');

      // On -> off: select mode leaves and the filter resets to the plain-entry
      // default (Paint) through the setter.
      (onTree.props?.onClick as () => void)();
      expect(aquarelleSelectMode.value).toBe(false);
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
      // Leaving select mode never re-arms the flag — only the dialog's close
      // handler writes it (an event), so it stays cleared here.
      expect(aquarelleStrokeSettingsDismissed.value).toBe(false);
    } finally {
      aquarelleStrokeSettingsDismissed.value = false;
      setAquarelleSelectMode(false);
    }
  });

  it('disables the Edit switch when the frame has nothing to select', () => {
    expect((LiftEditSwitch({ moveAvailable: signal(false) }) as AnyVNode).props?.disabled).toBe(true);
    expect((LiftEditSwitch({ moveAvailable: signal(true) }) as AnyVNode).props?.disabled).toBe(false);
    expect(
      (LiftEditSwitch({ disabled: true, moveAvailable: signal(true) }) as AnyVNode).props?.disabled,
    ).toBe(true);
  });

  it('pins the eraser icon, strength bounds and the Edit wiring in source', () => {
    const body = stripComments(topBarSource());
    expect(body).toContain('<Eraser size={15}');
    expect(body).toContain('label="Eraser strength"');
    expect(body).toContain('ariaLabel="Eraser strength"');
    expect(body).toContain("setAquarelleParam('lift'");
    expect(body).toContain('min={5}');
    expect(body).toContain('max={90}');
    expect(body).toContain('data-testid="physics-lift-edit"');
    expect(body).toContain("setAquarelleSelectMode(!active, 'lift')");
    // The one-shot Select button and its prop left the file.
    expect(body).not.toContain('onSelectLiftStrokes');
    expect(body).not.toContain('physics-lift-select');
    expect(body).not.toContain('Select lifts');
    expect(body).not.toContain('Lift strength');
    // The switch leaf reads the shared signals — never the Studio body.
    expect(body).toContain('aquarelleSelectMode.value');
    expect(body).toContain('aquarelleStrokeTypeFilter.value');
    expect(body).not.toContain('useState');
    // The Layout B control never stacks the icon above the slider.
    const styles = css();
    const row = getCssRuleBlock(styles, '.physics-paint-topbar-lift-strength {');
    expect(row).toContain('flex-direction: row');
  });

  it('pins the switch :disabled arm and drops the retired Select rule', () => {
    const styles = css();
    const disabled = getCssRuleBlock(styles, '.physics-paint-script-switch:disabled {');
    expect(disabled).toContain('opacity: 0.45');
    expect(disabled).toContain('cursor: not-allowed');
    expect(styles).not.toContain('.physics-paint-topbar-lift-select');
  });

  it('seats the eraser pill in the left slot, before the strength row', () => {
    setAquarelleTool('lift');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const nodes = childrenOf(tree) as AnyVNode[];
      const pill = nodes.find((node) => node.type === TopBarBrushTrigger);
      expect(pill, 'the Eraser tool seats the shared pill in the left slot').toBeDefined();
      expect(pill!.props?.tool).toBe('lift');
      expect(pill!.props?.testId).toBe('physics-lift-shape');
      expect(pill!.props?.disabled, 'the pill follows the disabled prop').toBe(false);
      // The shape pill sits in the left slot, before the strength row.
      const body = stripComments(topBarSource());
      const pillAt = body.indexOf('<TopBarBrushTrigger');
      const strengthAt = body.indexOf('data-testid="physics-lift-strength"');
      expect(pillAt, 'eraser pill mount exists').toBeGreaterThan(-1);
      expect(strengthAt, 'strength row exists').toBeGreaterThan(pillAt);
    } finally {
      setAquarelleTool('brush');
    }
  });
});

// quick 261111-ucf — every brush slider commits ONCE at its release
// boundary; the Eraser cluster never commits a paint param. Id band
// 10701+.
describe('quick 261111-ucf top-bar slider release commits', () => {
  afterEach(() => {
    setAquarelleSelectionEditPort(null);
    setAquarelleSelectMode(false);
    clearScriptStrokeSelection();
  });

  it('each brush slider commits its mapped key exactly once, and only on release', () => {
    setAquarelleTool('brush');
    recordAquarelleStroke(10701, stroke10701([point10701(0.2, 0.5)]));
    const calls: Array<{ ids: readonly number[]; patch: ScriptStrokeAppearancePatch }> = [];
    const promise = Promise.resolve(true);
    setAquarelleSelectionEditPort({
      applyAppearance: (ids, patch) => {
        calls.push({ ids, patch });
        return promise;
      },
    });
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10701]);

    // 2026-11-27 (artist's live ruling): the real store opens on the ACRYLIC
    // (Medium) medium — the bar renders Brush size + Pickup + Opacity +
    // Feather noise + Emboss; the watercolor-only knobs (Pigment included)
    // leave with their panel rows.
    const nodes = childrenOf(renderTopBar(baseTopBarProps())) as AnyVNode[];
    const byId = (id: string) => nodes.find((n) => n.props?.id === id);
    const released: Array<[string, string]> = [
      ['physics-brush-size', 'size'],
      ['physics-aquarelle-pickup', 'pickup'],
      ['physics-aquarelle-opacity', 'edgeFade'],
      ['physics-aquarelle-feather-noise', 'featherNoise'],
      ['physics-aquarelle-emboss', 'emboss'],
      ['physics-aquarelle-relief-edge', 'reliefEdge'],
      ['physics-aquarelle-relief-pressure', 'reliefPressure'],
    ];

    for (const [id] of released) {
      expect(byId(id), `${id} must render`).toBeDefined();
      expect(typeof byId(id)!.props?.onCommit, `${id} exposes onCommit`).toBe('function');
    }
    for (const retired of [
      'physics-aquarelle-pigment',
      'physics-aquarelle-water',
      'physics-aquarelle-edges',
      'physics-aquarelle-grain',
      'physics-aquarelle-relief-replace',
    ]) {
      expect(byId(retired), `the Medium bar hides ${retired}`).toBeUndefined();
    }
    // A drag (onChange) never commits: the port is silent until a release.
    expect(calls).toHaveLength(0);

    for (const [id, key] of released) {
      (byId(id)!.props.onCommit as (value: number) => void)(37);
      // quick 261116-inu / Task 8: the Brush size release carries px and
      // commits the canonical through the ONE mapping. Opacity commits the
      // stored TRANSPARENCY key inverted (displayed 37 = stored 63); Pickup
      // and Feather noise forward their integer verbatim.
      const expected = id === 'physics-brush-size'
        ? aquarellePaintCanonicalFromPx(37)
        : id === 'physics-aquarelle-opacity' ? 63 : 37;
      expect(calls[calls.length - 1]!.patch, `${id} forwards ${key}`).toEqual({ params: { [key]: expected } });
    }
    expect(calls, 'one patch per release').toHaveLength(7);
    expect(calls.map((call) => call.ids)).toEqual([
      [10701], [10701], [10701], [10701], [10701], [10701], [10701],
    ]);
  });

  // quick 261124-iq9 / 2026-11-27: EVERY top-bar knob follows the selected
  // medium through the SAME row law the Paint panel renders. Pigment is the
  // Watercolor context's knob; Emboss is the Medium (acrylic) context's.
  it('swaps the watercolor-only knobs (Pigment included) for Pickup / Opacity / Feather noise / Emboss across the medium law', () => {
    setAquarelleTool('brush');
    applyAquarelleMedium('watercolor');
    try {
      const watercolorNodes = childrenOf(renderTopBar(baseTopBarProps())) as AnyVNode[];
      const watercolorById = (id: string) => watercolorNodes.find((n) => n.props?.id === id);
      for (const visible of [
        'physics-aquarelle-pigment',
        'physics-aquarelle-water',
        'physics-aquarelle-edges',
      ]) {
        expect(watercolorById(visible), `the Watercolor bar renders ${visible}`).toBeDefined();
      }
      for (const hidden of [
        'physics-aquarelle-pickup',
        'physics-aquarelle-opacity',
        'physics-aquarelle-feather-noise',
        'physics-aquarelle-grain',
        'physics-aquarelle-emboss',
        'physics-aquarelle-relief-edge',
        'physics-aquarelle-relief-pressure',
      ]) {
        expect(watercolorById(hidden), `the Watercolor bar hides ${hidden}`).toBeUndefined();
      }
      // Pigment is the Watercolor context's knob: it forwards the `load` key.
      expect(watercolorById('physics-aquarelle-pigment')!.props?.onCommit).toBeTypeOf('function');

      applyAquarelleMedium('acrylic');
      const acrylicNodes = childrenOf(renderTopBar(baseTopBarProps())) as AnyVNode[];
      const acrylicById = (id: string) => acrylicNodes.find((n) => n.props?.id === id);
      for (const hidden of [
        'physics-aquarelle-pigment',
        'physics-aquarelle-water',
        'physics-aquarelle-edges',
        'physics-aquarelle-grain',
      ]) {
        expect(acrylicById(hidden), `the Medium bar hides ${hidden}`).toBeUndefined();
      }
      for (const visible of [
        'physics-aquarelle-pickup',
        'physics-aquarelle-opacity',
        'physics-aquarelle-feather-noise',
        'physics-aquarelle-emboss',
        'physics-aquarelle-relief-edge',
        'physics-aquarelle-relief-pressure',
      ]) {
        expect(acrylicById(visible), `the Medium bar renders ${visible}`).toBeDefined();
      }
    } finally {
      applyAquarelleMedium('acrylic');
    }
  });

  it('gates Water through the shared selector, never a hand-rolled medium comparison (source pin)', () => {
    const body = stripComments(topBarSource());
    expect(body, 'the bar reads the shared row law').toContain('isAquarelleParamRowVisible');
    expect(body, 'the bar reads the selected medium').toContain('aquarelleSelectedMediumId');
  });

  it('the Eraser cluster never commits a paint param', () => {
    setAquarelleTool('lift');
    try {
      const nodes = childrenOf(renderTopBar(baseTopBarProps())) as AnyVNode[];
      const byId = (id: string) => nodes.find((n) => n.props?.id === id);
      expect(byId('physics-lift-size'), 'lift size renders').toBeDefined();
      expect(byId('physics-lift-size')!.props?.onCommit).toBeUndefined();
      expect(byId('physics-lift-strength'), 'lift strength renders').toBeDefined();
      expect(byId('physics-lift-strength')!.props?.onCommit).toBeUndefined();
    } finally {
      setAquarelleTool('brush');
    }
  });

  it('source pins: one commit passthrough and one paint-controls import', () => {
    const body = stripComments(topBarSource());
    expect(body.split('const updateCommit =').length - 1, 'one updateCommit builder').toBe(1);
    expect(body.split('onCommit={updateCommit}').length - 1, 'one TopBarSlider passthrough').toBe(1);
    const imports = body.match(/from '\.\/aquarellePaintControls'/g) ?? [];
    expect(imports, 'one paint-controls import').toHaveLength(1);
  });
});

// quick-261112: Undo | Redo | Water led the settings cluster — the trio moved
// up from the left rail. 261130-gto: the quartet left the bar for the canvas
// action stack (PhysicsPaintCanvasActionStack); the bar keeps the leaf
// components and the five contract fields, never the mounts.
describe('quick-261112 top-bar action cluster (retired to the canvas stack, 261130-gto)', () => {
  it('renders no action cluster or action mounts — the canvas stack owns the quartet', () => {
    const tree = renderTopBar(baseTopBarProps());
    const nodes = childrenOf(tree) as AnyVNode[];
    const primary = nodes.find((n) => n.props?.['class'] === 'physics-paint-topbar-primary');
    expect(primary, 'the settings cluster renders for every tool').toBeDefined();
    expect(
      [...childrenOf(primary)].some(
        (n) => String((n as AnyVNode).props?.['class'] ?? '') === 'physics-paint-topbar-actions',
      ),
      'no primary child carries the retired action cluster',
    ).toBe(false);
    const types = nodes.map((n) => (n as AnyVNode).type);
    expect(types).not.toContain(TopBarRebakeButton);
    expect(types).not.toContain(TopBarDryButton);
    expect(types).not.toContain(PhysicsPaintHistoryActionButton);
    // Source: the mounts and the testid left the bar shell; the leaf exports
    // stay (the canvas stack imports them from this module).
    const body = stripComments(topBarSource());
    expect(body).not.toContain('data-testid="physics-topbar-actions"');
    const shellStart = body.indexOf('export function PhysicsPaintTopBar(');
    expect(shellStart).toBeGreaterThan(-1);
    const shell = body.slice(shellStart);
    expect(shell).not.toContain('<TopBarRebakeButton');
    expect(shell).not.toContain('<TopBarDryButton');
    expect(shell).not.toContain('<PhysicsPaintHistoryActionButton');
    expect(body).toContain('export function TopBarRebakeButton');
    expect(body).toContain('export function TopBarDryButton');
    expect(body).toContain('export function PhysicsPaintHistoryActionButton');
  });

  it('styles the Undo/Redo group as one segmented button and grows Brush size into free width', () => {
    const styles = css();
    // 261127: shared seam inside the group, rounded outer corners only.
    const group = getCssRuleBlock(styles, '.physics-paint-history-group {');
    expect(group).toContain('display: inline-flex');
    const inner = getCssRuleBlock(styles, '.physics-paint-history-group .physics-paint-icon-button {');
    expect(inner).toContain('border-radius: 0');
    const last = getCssRuleBlock(styles, '.physics-paint-history-group .physics-paint-icon-button:last-child {');
    expect(last).toContain('margin-left: -1px');
    expect(last).toContain('border-top-right-radius: 8px');
    expect(styles).toContain('.physics-paint-history-group .physics-paint-icon-button:first-child {');
    // 261127: Brush size takes the free width, capped on very wide windows.
    const size = getCssRuleBlock(styles, '.physics-paint-topbar-primary .physics-paint-topbar-size {');
    expect(size).toContain('flex: 1 1 140px');
    expect(size).toContain('max-width: 480px');
    const body = stripComments(topBarSource());
    expect(body).toContain('class="physics-paint-topbar-size"');
  });

  it('the Re-render button follows the frame availability and fires the replay', () => {
    const onRebakeScript = vi.fn();
    const unavailable = TopBarRebakeButton({
      disabled: false,
      rebakeAvailable: signal(false),
      onRebakeScript,
    }) as AnyVNode;
    expect(unavailable.props?.['data-testid']).toBe('aquarelle-rebake-script');
    expect(unavailable.props?.disabled).toBe(true);
    expect(unavailable.props?.title).toBe('Re-render (Shift+R) — this frame has no paint script');

    const ready = TopBarRebakeButton({
      disabled: false,
      rebakeAvailable: signal(true),
      onRebakeScript,
    }) as AnyVNode;
    expect(ready.props?.disabled).toBe(false);
    expect(ready.props?.title).toBe('Re-render this frame from its script (Shift+R)');
    (ready.props?.onClick as () => void)();
    expect(onRebakeScript).toHaveBeenCalledTimes(1);
  });

  it('keeps the primary the flexible query container and retires the action cluster rule', () => {
    const styles = css();
    // The primary cluster stays the flexible query container, so the optional
    // knobs keep hiding against the bar's width (the quartet's own seat is the
    // canvas stack — PhysicsPaintCanvasActionStack.test.ts pins its CSS).
    const primary = getCssRuleBlock(styles, '.physics-paint-topbar-primary {');
    expect(primary).toContain('flex: 1 1 auto');
    expect(primary).toContain('container-type: inline-size');
    expect(styles, 'the retired top-bar action cluster has no rule').not.toContain('.physics-paint-topbar-actions');
  });

  it('keeps Undo/Redo count-free and fires the routed action', () => {
    const onAction = vi.fn();
    const item = { id: 'undo' as const, label: 'Undo', icon: 'undo.svg' };
    const empty = PhysicsPaintHistoryActionButton({
      item,
      historyAvailability: signal({ undo: 0, redo: 0 }),
      disabled: false,
      onAction,
    }) as AnyVNode;
    expect(empty.props?.disabled).toBe(true);
    const ready = PhysicsPaintHistoryActionButton({
      item,
      historyAvailability: signal({ undo: 2, redo: 0 }),
      disabled: false,
      onAction,
    }) as AnyVNode;
    expect(ready.props?.disabled).toBe(false);
    expect(ready.props?.['aria-label']).toBe('Undo');
    (ready.props?.onClick as () => void)();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('the Dry button keeps the rail gate and its record-path wiring', () => {
    const ready = TopBarDryButton({ disabled: false }) as AnyVNode;
    expect(ready.props?.['data-testid']).toBe('aquarelle-dry');
    expect(ready.props?.['aria-label']).toBe('Dry');
    expect(ready.props?.disabled).toBe(false);
    expect(ready.props?.title).toBe('Flash-dry the sheet (F). Recorded in the script.');
    expect(ready.props?.onClick).toBeTypeOf('function');

    // The Studio's lock disables it.
    expect(TopBarDryButton({ disabled: true }).props?.disabled).toBe(true);
  });
});

// quick 261221-lqu (direct-drag revision, artist ruling 2026-12-21): the
// Studio top-bar Brush size control is a dual-band SliderStepper on the eight
// Medium surface responses — blue thumb = Brush size px, yellow thumb = the
// Max size reach (solidTuning.pressureSize; renamed 'Max size' by quick
// 261224-j3y) on ONE 512 px track; each thumb/readout edits its own store;
// clicking one activates it for the ± steppers.
describe('quick 261221-lqu — dual-band Brush size (eight Medium responses)', () => {
  afterEach(() => {
    aquarelleBrushSizeBand.value = 'size';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleTool('brush');
  });

  function brushSizeNode(tree: AnyVNode): AnyVNode {
    const node = childrenOf(tree).find((n) => (n as AnyVNode).props?.id === 'physics-brush-size') as AnyVNode | undefined;
    expect(node, 'physics-brush-size renders').toBeDefined();
    return node!;
  }

  const DUAL_IDS = [
    'bristle-round',
    'bristle-acrylic',
    'bristle-impasto-soft',
    'bristle-impasto-hard',
    'bristle-chalk',
    'bristle-fiber-soft',
    'bristle-solid',
    'bristle-solid-paint',
  ] as const;

  it('the eight Medium surface responses show the dual-band control', () => {
    for (const id of DUAL_IDS) {
      aquarelleSelectedTipId.value = id;
      setAquarelleTool('brush');
      const node = brushSizeNode(renderTopBar(baseTopBarProps()));
      expect(node.props.min, `${id} min`).toBe(1);
      expect(node.props.max, `${id} max`).toBe(512);
      expect(node.props.value, `${id} value`).toBe(aquarellePaintSizePx());
      expect(node.props.ariaLabel, `${id} aria`).toBe('Brush size');
      const dual = node.props.dualBand;
      expect(dual, `${id} dual band`).toBeDefined();
      expect(dual.primaryLabel).toBe('Brush size');
      expect(dual.secondaryLabel).toBe('Max size');
      expect(dual.primaryMin).toBe(1);
      expect(dual.primaryMax).toBe(512);
      expect(dual.secondaryMin).toBe(0);
      expect(dual.secondaryMax).toBe(500);
      expect(dual.active).toBe('primary');
      expect(dual.primaryValue).toBe(aquarellePaintSizePx());
      expect(dual.secondaryValue).toBe(50);
    }
    aquarelleSelectedTipId.value = 'bristle-solid';
    const tuned = brushSizeNode(renderTopBar({
      ...baseTopBarProps(),
      solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 },
    }));
    expect(tuned.props.dualBand.secondaryValue).toBe(120);
  });

  it('each band writer routes to its own store — blue → Brush size, yellow → Max size', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    const onBrushSizeChange = vi.fn();
    const onSolidTuningChange = vi.fn();
    const onSolidTuningCommit = vi.fn();
    const node = brushSizeNode(renderTopBar({
      ...baseTopBarProps(),
      onBrushSizeChange,
      solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 },
      onSolidTuningChange,
      onSolidTuningCommit,
    }));
    const dual = node.props.dualBand;
    dual.onPrimaryChange(37);
    expect(onBrushSizeChange).toHaveBeenCalledWith(aquarellePaintCanonicalFromPx(37));
    expect(onSolidTuningChange).not.toHaveBeenCalled();
    dual.onSecondaryChange(77);
    expect(onSolidTuningChange).toHaveBeenCalledWith({ pressureSize: 77 });
    expect(onBrushSizeChange).toHaveBeenCalledTimes(1);
    dual.onSecondaryCommit(77);
    expect(onSolidTuningCommit).toHaveBeenCalledWith({ pressureSize: 77 });
    expect(typeof dual.onPrimaryCommit).toBe('function');
    expect(() => dual.onPrimaryCommit(37)).not.toThrow();
  });

  it('Max size band active swaps the ± target to Max size', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    aquarelleBrushSizeBand.value = 'pressure';
    const onSolidTuningChange = vi.fn();
    const onSolidTuningCommit = vi.fn();
    const onBrushSizeChange = vi.fn();
    const node = brushSizeNode(renderTopBar({
      ...baseTopBarProps(),
      onBrushSizeChange,
      solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 },
      onSolidTuningChange,
      onSolidTuningCommit,
    }));
    expect(node.props.min).toBe(0);
    expect(node.props.max).toBe(500);
    expect(node.props.value).toBe(120);
    expect(node.props.ariaLabel).toBe('Max size');
    expect(node.props.dualBand.active).toBe('secondary');
    node.props.onChange(77);
    expect(onSolidTuningChange).toHaveBeenCalledWith({ pressureSize: 77 });
    expect(onBrushSizeChange).not.toHaveBeenCalled();
    node.props.onCommit(77);
    expect(onSolidTuningCommit).toHaveBeenCalledWith({ pressureSize: 77 });
    // Writers absent — the bar never throws.
    const bare = brushSizeNode(renderTopBar(baseTopBarProps()));
    expect(() => bare.props.onChange(77)).not.toThrow();
  });

  it('Size band active keeps the ± target on Brush size', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    aquarelleBrushSizeBand.value = 'size';
    const onBrushSizeChange = vi.fn();
    const onSolidTuningChange = vi.fn();
    const onSolidTuningCommit = vi.fn();
    const node = brushSizeNode(renderTopBar({
      ...baseTopBarProps(),
      onBrushSizeChange,
      solidTuning: { ...DEFAULT_SOLID_TUNING, pressureSize: 120 },
      onSolidTuningChange,
      onSolidTuningCommit,
    }));
    expect(node.props.dualBand.active).toBe('primary');
    node.props.onChange(37);
    expect(onBrushSizeChange).toHaveBeenCalledWith(aquarellePaintCanonicalFromPx(37));
    expect(onSolidTuningChange).not.toHaveBeenCalled();
    expect(onSolidTuningCommit).not.toHaveBeenCalled();
    expect(typeof node.props.onCommit).toBe('function');
  });

  it('activating a band flips the active-band signal (thumb click / readout focus)', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    const node = brushSizeNode(renderTopBar(baseTopBarProps()));
    node.props.dualBand.onActiveChange('secondary');
    expect(aquarelleBrushSizeBand.value).toBe('pressure');
    node.props.dualBand.onActiveChange('primary');
    expect(aquarelleBrushSizeBand.value).toBe('size');
    // The exported setter is compare-then-write and drives the same signal.
    setAquarelleBrushSizeBand('pressure');
    expect(aquarelleBrushSizeBand.value).toBe('pressure');
    setAquarelleBrushSizeBand('pressure');
    expect(aquarelleBrushSizeBand.value).toBe('pressure');
    setAquarelleBrushSizeBand('size');
    expect(aquarelleBrushSizeBand.value).toBe('size');
  });

  it('Pen 1B and Watercolor keep the plain Brush size control', () => {
    for (const id of ['pen', 'round', 'detail']) {
      aquarelleSelectedTipId.value = id;
      setAquarelleTool('brush');
      const node = brushSizeNode(renderTopBar(baseTopBarProps()));
      expect(node.props.dualBand, `${id} stays plain`).toBeUndefined();
    }
    aquarelleSelectedTipId.value = 'round';
    aquarelleBrushSizeBand.value = 'pressure';
    const plain = brushSizeNode(renderTopBar(baseTopBarProps()));
    expect(plain.props.dualBand).toBeUndefined();
    expect(plain.props.min).toBe(1);
    expect(plain.props.max).toBe(512);
    expect(plain.props.ariaLabel).toBe('Brush size');
    // Water tool with a surface tip stays plain (the gate is the brush tool).
    aquarelleSelectedTipId.value = 'bristle-solid';
    setAquarelleTool('water');
    expect(brushSizeNode(renderTopBar(baseTopBarProps())).props.dualBand).toBeUndefined();
  });

  it('source pins (dual band)', () => {
    const body = stripComments(topBarSource());
    expect(body.split('SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId)').length - 1).toBe(1);
    expect(body.split('aquarelleBrushSizeBand.value').length - 1).toBe(1);
    expect(body.split('setAquarelleBrushSizeBand(').length - 1).toBe(1);
    expect(body.split('onSolidTuningChange?.({ pressureSize: value })').length - 1).toBe(2);
    expect(body.split('onSolidTuningCommit?.({ pressureSize: value })').length - 1).toBe(2);
    expect(body.split('dualBand:').length - 1).toBeGreaterThanOrEqual(1);
    expect(body.split('physics-brush-size').length - 1).toBe(1);
    expect(body.split("secondaryLabel: 'Max size'").length - 1).toBe(1);
    expect(body.split("ariaLabel={pressureBandActive ? 'Max size' : 'Brush size'}").length - 1).toBe(1);
  });
});

// quick 261231-lng — the top-bar sliders render the LED ladder theme (SPEC §2):
// TopBarSlider (Brush size dual + every plain knob) and the inline Eraser
// strength SliderStepper replace studioBar with theme="led-ladder".
describe('quick 261231-lng — top-bar LED ladder theme', () => {
  afterEach(() => {
    aquarelleBrushSizeBand.value = 'size';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleTool('brush');
  });

  it('TopBarSlider renders a led-ladder SliderStepper (no studioBar) and forwards the dual band', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleTool('brush');
    const tree = renderTopBar(baseTopBarProps());
    const wrapper = childrenOf(tree).find(
      (node) => (node as AnyVNode).props?.id === 'physics-brush-size' && typeof (node as AnyVNode).type === 'function',
    ) as AnyVNode;
    expect(wrapper, 'TopBarSlider wrapper renders').toBeDefined();
    const rendered = (wrapper.type as (props: unknown) => unknown)(wrapper.props) as AnyVNode;
    const stepper = childrenOf(rendered).find(
      (node) => (node as AnyVNode).props?.id === 'physics-brush-size' && (node as AnyVNode).type !== 'div',
    ) as AnyVNode | undefined;
    expect(stepper, 'SliderStepper renders').toBeDefined();
    expect(stepper!.props.theme).toBe('led-ladder');
    expect(stepper!.props.studioBar).toBeUndefined();
    expect(stepper!.props.dualBand).toBeDefined();
    expect(stepper!.props.dualBand.secondaryLabel).toBe('Max size');
  });

  it('the inline Eraser strength slider is led-ladder and the source keeps no SliderStepper studioBar', () => {
    setAquarelleTool('lift');
    try {
      const tree = renderTopBar(baseTopBarProps());
      const stepper = childrenOf(tree).find(
        (node) => (node as AnyVNode).props?.id === 'physics-lift-strength' && typeof (node as AnyVNode).type === 'function',
      ) as AnyVNode | undefined;
      expect(stepper, 'Eraser strength SliderStepper renders').toBeDefined();
      expect(stepper!.props.theme).toBe('led-ladder');
      expect(stepper!.props.studioBar).toBeUndefined();
    } finally {
      setAquarelleTool('brush');
    }
    const body = stripComments(topBarSource());
    expect(body).not.toContain('SliderStepper studioBar');
    expect(body.split('<SliderStepper theme="led-ladder"').length - 1).toBe(2);
  });
});

function point10701(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke10701(points: readonly AquarellePoint[]): AquarelleStroke {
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
