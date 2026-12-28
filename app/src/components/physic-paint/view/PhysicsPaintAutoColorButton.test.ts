// @vitest-environment node
// ============================================================
//  quick 261218-qrc — the canvas-toolbar Auto-color icon button + mini
//  dropdown (moved out of the right-sidebar Color tab).
//
//  Node-env vnode pins (PhysicsPaintTextureMenu.test.ts idiom): hooks are
//  mocked (useRef → {current: initial}, useEffect → no-op), the prefs bridge
//  is spied so persistence is observable, the signals stay real.
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prefsBridge = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn<
    (prefs: { enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number }) => Promise<void>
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

import { PhysicsPaintAutoColorButton } from './PhysicsPaintAutoColorButton';
import {
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorMenuOpen,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarellePhotoRevealEnabled,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarellePhotoRevealEnabled,
} from './aquarelleAutoColor';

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

function triggerButton(nodes: TestVNode[]): TestVNode {
  const node = nodes.find((n) => n.props?.['data-auto-color-trigger'] !== undefined);
  expect(node, 'auto-color trigger renders').toBeDefined();
  return node!;
}

function buttonByText(nodes: TestVNode[], label: string): TestVNode {
  const node = nodes.find((n) => n.type === 'button' && textOf(n) === label);
  expect(node, `button "${label}" renders`).toBeDefined();
  return node!;
}

function switches(nodes: TestVNode[]): TestVNode[] {
  return nodes.filter((node) => node.type === 'button' && node.props?.role === 'switch');
}

function modeSwitch(nodes: TestVNode[]): TestVNode {
  const rows = switches(nodes);
  expect(rows.length, 'ONE two-position mode switch').toBe(1);
  return rows[0]!;
}

function insideSwitch(switchNode: TestVNode): TestVNode[] {
  return collect(switchNode.props?.children ?? []);
}

const COMPONENT_SOURCE = readFileSync(resolve(__dirname, 'PhysicsPaintAutoColorButton.tsx'), 'utf8');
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
  setAquarellePhotoRevealEnabled(false);
});

describe('quick 261218-qrc PhysicsPaintAutoColorButton', () => {
  it('disabled trigger renders no menu and the trigger is natively disabled', () => {
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: true }));
    const trigger = triggerButton(nodes);
    expect(trigger.type).toBe('button');
    expect(trigger.props?.type).toBe('button');
    expect(trigger.props?.disabled).toBe(true);
    expect(trigger.props?.['aria-label']).toBe('Auto-color');
    expect(trigger.props?.['aria-haspopup']).toBe('menu');
    expect(trigger.props?.['aria-expanded']).toBe(false);
    expect(nodes.some((node) => node.props?.class === 'physics-paint-auto-color-menu')).toBe(false);
    expect(nodes.some((node) => node.props?.role === 'menu')).toBe(false);
  });

  it('clicking the closed trigger turns Auto-color ON and opens the menu; clicking the open trigger closes it and turns Auto-color OFF, persisting both', async () => {
    const closed = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    const openClick = closed.props?.onClick as () => void;
    expect(openClick).toBeTypeOf('function');
    openClick();
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 0 });

    const opened = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(opened.props?.['aria-expanded']).toBe(true);
    const closeClick = opened.props?.onClick as () => void;
    closeClick();
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(2));
    expect(prefsBridge.save).toHaveBeenLastCalledWith({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
  });

  it('open menu renders the Auto-color switch, 2/4/16 px sizes and Canvas/Photo sources with active/aria-pressed following the signals', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));

    const menu = nodes.find((node) => node.props?.class === 'physics-paint-auto-color-menu');
    expect(menu, 'menu renders while open').toBeDefined();
    expect(menu!.props?.role).toBe('menu');
    expect(menu!.props?.['aria-label']).toBe('Auto-color options');

    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked'], 'reveal off -> Auto-color position').toBe('false');
    expect(String(mode.props?.class)).toBe('physics-paint-photo-reference-mode-switch');
    expect(
      nodes.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label' &&
          textOf(node) === 'Auto-color',
      ),
      'the label span reads the active mode',
    ).toBe(true);
    const knob = insideSwitch(mode).find(
      (node) =>
        node.type === 'span' && node.props?.class === 'physics-paint-photo-reference-mode-switch-knob',
    );
    expect(knob, 'mode-switch knob renders').toBeDefined();
    expect(knob!.props?.['aria-hidden']).toBe('true');

    const sizeRow = nodes.find((node) => node.props?.['aria-label'] === 'Auto-color sample size');
    expect(sizeRow, 'sample-size segmented row').toBeDefined();
    expect(sizeRow!.props?.class).toBe('physics-paint-segmented-row');
    for (const label of ['2 px', '4 px', '16 px']) {
      const button = buttonByText(nodes, label);
      const active = label === '4 px';
      expect(button.props?.['aria-pressed'], `${label} pressed`).toBe(active);
      expect(String(button.props?.class)).toBe(
        `physics-paint-segmented-button${active ? ' active' : ''}`,
      );
    }

    const sourceRow = nodes.find((node) => node.props?.['aria-label'] === 'Auto-color sample source');
    expect(sourceRow, 'sample-source segmented row').toBeDefined();
    expect(sourceRow!.props?.class).toBe('physics-paint-segmented-row');
    const canvasButton = buttonByText(nodes, 'Canvas');
    const photoButton = buttonByText(nodes, 'Photo');
    expect(canvasButton.props?.['aria-pressed']).toBe(true);
    expect(String(canvasButton.props?.class)).toContain(' active');
    expect(canvasButton.props?.title).toBe('Sample the visible canvas (paint included)');
    expect(photoButton.props?.['aria-pressed']).toBe(false);
    expect(String(photoButton.props?.class)).not.toContain(' active');
    expect(photoButton.props?.title).toBe('Sample the photo only');

    // The active marks follow the signals on the next render.
    setAquarelleAutoColorGridPx(16);
    setAquarelleAutoColorSource('photo');
    const next = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    expect(buttonByText(next, '16 px').props?.['aria-pressed']).toBe(true);
    expect(String(buttonByText(next, '16 px').props?.class)).toContain(' active');
    expect(buttonByText(next, '4 px').props?.['aria-pressed']).toBe(false);
    expect(buttonByText(next, 'Photo').props?.['aria-pressed']).toBe(true);
    expect(buttonByText(next, 'Canvas').props?.['aria-pressed']).toBe(false);
  });

  it('clicking 16 px sets gridPx 16, closes the menu and persists once', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(2);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const onClick = buttonByText(nodes, '16 px').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleAutoColorGridPx.peek()).toBe(16);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 16, source: 'canvas', resamplePx: 0 });
  });

  it('clicking Photo sets source photo, closes the menu and persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const onClick = buttonByText(nodes, 'Photo').props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarelleAutoColorSource.peek()).toBe('photo');
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: true, gridPx: 4, source: 'photo', resamplePx: 0 });
  });

  it('flip Auto-color -> Photo reveal is session-only: reveal ON, stored Auto-color state untouched, menu open, never persists', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked']).toBe('false');
    const onClick = mode.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek(), 'stored Auto-color state untouched').toBe(false);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    // Next render: aria-checked flips to true, is-on, the label reads Photo reveal.
    const revealed = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const on = modeSwitch(revealed);
    expect(on.props?.['aria-checked']).toBe('true');
    expect(String(on.props?.class)).toBe('physics-paint-photo-reference-mode-switch is-on');
    expect(
      revealed.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label' &&
          textOf(node) === 'Photo reveal',
      ),
    ).toBe(true);
  });

  it('flip Photo reveal -> Auto-color sets enabled, persists once, clears reveal and keeps the menu open', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked']).toBe('true');
    const onClick = mode.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 0 });

    const back = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const off = modeSwitch(back);
    expect(off.props?.['aria-checked']).toBe('false');
    expect(String(off.props?.class)).toBe('physics-paint-photo-reference-mode-switch');
    expect(
      back.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label' &&
          textOf(node) === 'Auto-color',
      ),
    ).toBe(true);
  });

  it('the trigger reads is-on only while Auto-color is enabled, and its title names the toggle', () => {
    const off = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(String(off.props?.class)).toBe('physics-paint-icon-button physics-paint-auto-color-button');
    expect(String(off.props?.title)).toContain('Turn on');
    expect(String(off.props?.title)).toBe('Turn on Auto-color and open options');

    setAquarelleAutoColorEnabled(true);
    const on = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(String(on.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-auto-color-button is-on',
    );
    expect(String(on.props?.title)).toContain('Turn off');
    expect(String(on.props?.title)).toBe('Turn off Auto-color and close options');
  });

  it('disabled natively disables the trigger and every menu control', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: true }));
    expect(triggerButton(nodes).props?.disabled).toBe(true);
    expect(modeSwitch(nodes).props?.disabled).toBe(true);
    const menuButtons = nodes.filter(
      (node) => node.type === 'button' && node.props?.['data-auto-color-trigger'] !== 'true',
    );
    expect(menuButtons.length, 'one mode switch + three sizes + two sources').toBe(6);
    for (const button of menuButtons) expect(button.props?.disabled).toBe(true);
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

  it('pins the orange-when-on trigger and the left-opening menu CSS', () => {
    const onRule = cssBlock('.physics-paint-icon-button.physics-paint-auto-color-button.is-on {');
    expect(onRule).toContain('color: #f59e0b');
    expect(onRule).toContain('border-color: #f59e0b');
    const onHover = cssBlock(
      '.physics-paint-icon-button.physics-paint-auto-color-button.is-on:hover:not(:disabled) {',
    );
    expect(onHover).toContain('color: #fbbf24');
    const anchor = cssBlock('.physics-paint-auto-color-anchor {');
    expect(anchor).toContain('position: relative');
    expect(anchor).toContain('display: inline-flex');
    const menuRule = cssBlock('.physics-paint-auto-color-menu {');
    expect(menuRule).toContain('position: absolute');
    expect(menuRule).toContain('right: calc(100% + 10px)');
    expect(menuRule).toContain('top: 50%');
    expect(menuRule).toContain('transform: translateY(-50%)');
    expect(menuRule).toContain('z-index: 80');
    expect(menuRule).toContain('width: 184px');
  });

  it('quick 261227-qi8: the trigger carries the is-photo-reveal cue and the reveal title while photo reveal is ON', () => {
    // Reveal ON with Auto-color OFF: only the reveal class + reveal title.
    setAquarellePhotoRevealEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    const solo = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(String(solo.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-auto-color-button is-photo-reveal',
    );
    expect(String(solo.props?.title)).toBe(
      'Photo reveal on — press R or turn Auto-color on to paint again',
    );

    // Reveal ON with Auto-color ON: reachable by turning Auto-color ON first and
    // then arming reveal (toggling reveal never changes auto-color); both classes present.
    setAquarellePhotoRevealEnabled(false);
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    const both = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(String(both.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-auto-color-button is-on is-photo-reveal',
    );
    expect(String(both.props?.title)).toBe(
      'Photo reveal on — press R or turn Auto-color on to paint again',
    );

    // Reveal OFF brings the existing enabled title back.
    setAquarellePhotoRevealEnabled(false);
    const painted = triggerButton(collect(PhysicsPaintAutoColorButton({ disabled: false })));
    expect(String(painted.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-auto-color-button is-on',
    );
    expect(String(painted.props?.title)).toBe('Turn off Auto-color and close options');
  });

  it('quick 261227-qi8: pins the sky is-photo-reveal CSS rules (after the is-on rules) and the reveal signal read', () => {
    expect(COMPONENT_SOURCE).toContain('aquarellePhotoRevealEnabled');
    const revealRule = cssBlock(
      '.physics-paint-icon-button.physics-paint-auto-color-button.is-photo-reveal {',
    );
    expect(revealRule).toContain('color: #38bdf8');
    expect(revealRule).toContain('border-color: #38bdf8');
    const revealHover = cssBlock(
      '.physics-paint-icon-button.physics-paint-auto-color-button.is-photo-reveal:hover:not(:disabled) {',
    );
    expect(revealHover).toContain('color: #7dd3fc');
    expect(revealHover).toContain('border-color: #7dd3fc');
    expect(CSS_SOURCE.indexOf('.is-photo-reveal {')).toBeGreaterThan(
      CSS_SOURCE.indexOf('.physics-paint-icon-button.physics-paint-auto-color-button.is-on {'),
    );
  });

  it('raises the action stack above the floating dialogs while the menu is open', () => {
    const stackRise = cssBlock(
      '.physics-paint-canvas-action-stack:has(.physics-paint-auto-color-menu) {',
    );
    expect(stackRise).toContain('z-index: 90');
  });

  it('greys the Photo source and defaults Canvas when the key carries no photo script (quick 261218-vgz UAT round 7)', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('photo');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false, photoSourceAvailable: false }));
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
    const available = collect(PhysicsPaintAutoColorButton({ disabled: false, photoSourceAvailable: true }));
    expect(buttonByText(available, 'Photo').props?.disabled).toBe(false);
    expect(buttonByText(available, 'Photo').props?.['aria-pressed']).toBe(true);
    expect(buttonByText(available, 'Photo').props?.title).toBe('Sample the photo only');
  });
});

// quick 261227-ikj — the Re-sample row in the Auto-color mini dropdown.
describe('quick 261227-ikj Re-sample row', () => {
  function resampleSlider(nodes: TestVNode[]): TestVNode {
    const slider = nodes.find((node) => node.props?.ariaLabel === 'Auto-color re-sample distance');
    expect(slider, 'Re-sample SliderStepper renders').toBeDefined();
    return slider!;
  }

  it('the open menu exposes the Re-sample SliderStepper with label, value, bounds and step', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const slider = resampleSlider(nodes);
    expect(slider.props?.label).toBe('Re-sample');
    expect(slider.props?.value).toBe(0);
    expect(slider.props?.min).toBe(0);
    expect(slider.props?.max).toBe(200);
    expect(slider.props?.step).toBe(1);
    expect(slider.props?.precision).toBe(0);
    expect(slider.props?.disabled).toBe(false);

    // A non-default signal value renders through the value prop.
    setAquarelleAutoColorResamplePx(60);
    const next = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    expect(resampleSlider(next).props?.value).toBe(60);
  });

  it('the re-sample SliderStepper is natively disabled when the button is disabled', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: true }));
    expect(resampleSlider(nodes).props?.disabled).toBe(true);
  });

  it('onChange sets the signal and leaves the menu open with no save until commit; onCommit persists once', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorSource('photo');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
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
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: true, gridPx: 4, source: 'photo', resamplePx: 60 });
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
  });
});

// quick 261228-moi — ONE two-position mode switch (Auto-color ⇄ Photo reveal)
// in the Auto-color dropdown, the Photo Reference dialog's mode-switch idiom.
describe('quick 261228-moi Auto-color / Photo reveal mode switch', () => {
  function segmentedButtons(nodes: TestVNode[]): TestVNode[] {
    const buttons = nodes.filter(
      (node) =>
        node.type === 'button' &&
        node.props?.['data-auto-color-trigger'] !== 'true' &&
        node.props?.role !== 'switch',
    );
    expect(buttons.length, 'three sizes + two sources').toBe(5);
    return buttons;
  }

  it('the open menu renders ONE mode switch first, before the 2 px row, with the label reading the active mode', () => {
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    expect(switches(nodes).length, 'exactly one role="switch" in the menu').toBe(1);
    const mode = modeSwitch(nodes);
    const sizeButton = buttonByText(nodes, '2 px');
    const menuButtons = nodes.filter(
      (node) => node.type === 'button' && node.props?.['data-auto-color-trigger'] !== 'true',
    );
    expect(menuButtons[0], 'the mode switch is the first menu button').toBe(mode);
    expect(nodes.indexOf(mode)).toBeLessThan(nodes.indexOf(sizeButton));
    expect(mode.props?.['aria-checked']).toBe('false');
    expect(mode.props?.disabled).toBe(false);
    expect(String(mode.props?.class)).toBe('physics-paint-photo-reference-mode-switch');
    const inner = insideSwitch(mode);
    const label = inner.find(
      (node) =>
        node.type === 'span' &&
        node.props?.class === 'physics-paint-photo-reference-mode-switch-label',
    );
    expect(label, 'mode-switch label renders').toBeDefined();
    expect(textOf(label!)).toBe('Auto-color');
    const knob = inner.find(
      (node) =>
        node.type === 'span' && node.props?.class === 'physics-paint-photo-reference-mode-switch-knob',
    );
    expect(knob, 'mode-switch knob renders').toBeDefined();
    expect(knob!.props?.['aria-hidden']).toBe('true');
  });

  it('flip Auto-color -> Photo reveal is session-only: reveal ON, stored Auto-color state untouched, menu open, never persists', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked']).toBe('false');
    const onClick = mode.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek(), 'stored Auto-color state untouched').toBe(false);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();

    // Next render: aria-checked flips to true, is-on, the label reads Photo reveal.
    const revealed = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const on = modeSwitch(revealed);
    expect(on.props?.['aria-checked']).toBe('true');
    expect(String(on.props?.class)).toBe('physics-paint-photo-reference-mode-switch is-on');
    expect(
      revealed.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label' &&
          textOf(node) === 'Photo reveal',
      ),
      'the label reads Photo reveal while reveal is ON',
    ).toBe(true);
  });

  it('flip Photo reveal -> Auto-color sets enabled, persists once, clears reveal and keeps the menu open', async () => {
    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked']).toBe('true');
    const onClick = mode.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorMenuOpen.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 0 });

    const back = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const off = modeSwitch(back);
    expect(off.props?.['aria-checked']).toBe('false');
    expect(String(off.props?.class)).toBe('physics-paint-photo-reference-mode-switch');
    expect(
      back.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label' &&
          textOf(node) === 'Auto-color',
      ),
      'the label reads Auto-color again',
    ).toBe(true);
  });

  it('while reveal is ON the one switch stays enabled (Photo reveal position) while the five options are disabled and the stored marks stay', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(4);
    setAquarelleAutoColorSource('canvas');
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(nodes);
    expect(mode.props?.['aria-checked']).toBe('true');
    expect(mode.props?.disabled, 'the switch is the way back — never disabled by reveal').toBe(false);
    for (const button of segmentedButtons(nodes)) expect(button.props?.disabled).toBe(true);
    const slider = nodes.find((node) => node.props?.ariaLabel === 'Auto-color re-sample distance');
    expect(slider, 'Re-sample SliderStepper renders').toBeDefined();
    expect(slider!.props?.disabled).toBe(true);
    // The stored Auto-color marks still render underneath.
    expect(buttonByText(nodes, '4 px').props?.['aria-pressed']).toBe(true);
    expect(buttonByText(nodes, 'Canvas').props?.['aria-pressed']).toBe(true);

    // The component's own disabled prop disables the switch.
    const disabledNodes = collect(PhysicsPaintAutoColorButton({ disabled: true }));
    expect(modeSwitch(disabledNodes).props?.disabled).toBe(true);
  });

  it('flipping back to Auto-color by click re-enables every option', () => {
    setAquarelleAutoColorEnabled(false);
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorMenuOpen(true);
    const nodes = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    (modeSwitch(nodes).props?.onClick as () => void)();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    const after = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const mode = modeSwitch(after);
    expect(mode.props?.['aria-checked']).toBe('false');
    expect(mode.props?.disabled).toBe(false);
    for (const button of segmentedButtons(after)) expect(button.props?.disabled).toBe(false);
    const slider = after.find((node) => node.props?.ariaLabel === 'Auto-color re-sample distance');
    expect(slider!.props?.disabled).toBe(false);
  });

  it('the closed menu renders no role="switch" node and no label span; the trigger keeps the qi8 reveal cue', () => {
    const closed = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    expect(closed.some((node) => node.props?.role === 'switch')).toBe(false);
    expect(
      closed.some(
        (node) =>
          node.type === 'span' &&
          node.props?.class === 'physics-paint-photo-reference-mode-switch-label',
      ),
    ).toBe(false);

    setAquarelleAutoColorMenuOpen(true);
    const open = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    expect(switches(open).length).toBe(1);
    (modeSwitch(open).props?.onClick as () => void)();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    const after = collect(PhysicsPaintAutoColorButton({ disabled: false }));
    const trigger = triggerButton(after);
    expect(String(trigger.props?.class)).toContain('is-photo-reveal');
    expect(String(trigger.props?.title)).toBe(
      'Photo reveal on — press R or turn Auto-color on to paint again',
    );
  });

  it('pins the one mode-switch markup, the flip law and the disabled || reveal law in the component source', () => {
    expect(COMPONENT_SOURCE).toContain('role="switch"');
    expect(COMPONENT_SOURCE).toContain('aria-checked');
    expect(COMPONENT_SOURCE).toContain('physics-paint-photo-reference-mode-switch');
    expect(COMPONENT_SOURCE).toContain('physics-paint-photo-reference-mode-switch-label');
    expect(COMPONENT_SOURCE).toContain('physics-paint-photo-reference-mode-switch-knob');
    expect(COMPONENT_SOURCE).toContain("{reveal ? 'Photo reveal' : 'Auto-color'}");
    expect(COMPONENT_SOURCE).toContain('setAquarellePhotoRevealEnabled(true)');
    expect(COMPONENT_SOURCE).toContain('setAquarelleAutoColorEnabled(true)');
    expect(COMPONENT_SOURCE).toContain('persistAquarelleAutoColor()');
    expect(COMPONENT_SOURCE).toContain('disabled={disabled || reveal}');
    expect(COMPONENT_SOURCE).toContain('disabled={disabled || reveal || unavailable}');
    expect((COMPONENT_SOURCE.match(/role="switch"/g) ?? []).length, 'ONE mode switch').toBe(1);
    expect(COMPONENT_SOURCE).not.toContain('type="checkbox"');
    // The two-row switch classes and the toggle helper are gone.
    expect(COMPONENT_SOURCE).not.toContain('physics-paint-photo-reference-switch');
    expect(COMPONENT_SOURCE).not.toContain('-switch-track');
    expect(COMPONENT_SOURCE).not.toContain('toggleAquarellePhotoReveal');
  });
});
