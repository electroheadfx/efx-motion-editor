// @vitest-environment node
// ============================================================
//  quick 261228-fmr — the rail FG/BG swatch colour-source thumb.
//  261230-7c0: the FG square is the Auto-color menu trigger (toggles
//  aquarelleAutoColorMenuOpen, data-auto-color-trigger, aria-haspopup=menu,
//  aria-expanded) and no longer opens the mini color picker; the BG square
//  keeps the MiniColorPickerPopover; the host mounts PhysicsPaintAutoColorMenu.
//
//  Node-env vnode pins (PhysicsPaintAutoColorMenu.test.ts idiom):
//  preact/hooks + the @preact/signals useSignal seam are mocked (one
//  test-owned picker-target signal lets a click open the popover on the
//  next render), the mini picker is a marker component exposing its props,
//  paintStore + the Auto-color/reveal signals stay real.
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@preact/signals';
import { Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact';

const harness = vi.hoisted(() => ({
  pickerTarget: null as null | { value: unknown; peek: () => unknown },
}));

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useCallback: (callback: unknown) => callback,
  };
});

vi.mock('@preact/signals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@preact/signals')>();
  return {
    ...actual,
    useSignal: () => {
      harness.pickerTarget ??= actual.signal(null);
      return harness.pickerTarget;
    },
  };
});

vi.mock('./MiniColorPickerPopover', () => ({
  MiniColorPickerPopover: (props: Record<string, unknown>) => ({
    type: 'MiniColorPickerPopover',
    props,
  }),
  MiniColorPickerBody: (props: Record<string, unknown>) => ({
    type: 'MiniColorPickerBody',
    props,
  }),
}));

import { ForegroundBackgroundSwatch } from './ForegroundBackgroundSwatch';
import { MiniColorPickerPopover } from './MiniColorPickerPopover';
import { PhysicsPaintAutoColorMenu } from '../physic-paint/view/PhysicsPaintAutoColorMenu';
import { paintStore } from '../../stores/paintStore';
import {
  aquarelleAutoColorEnabled,
  aquarelleAutoColorMenuOpen,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorSource,
  setAquarelleDabBrushEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoSprayEnabled,
} from '../physic-paint/view/aquarelleAutoColor';

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

interface SwatchProps {
  onManualColorChange?: (color: string) => void;
  photoSourceAvailable?: boolean;
  photoRevealFollowOpacity?: number | null;
  disabled?: boolean;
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

const FG_TITLE_MANUAL =
  'Foreground color — click to open the Auto-color menu; press X to swap, D to reset';
const FG_TITLE_CANVAS = 'Auto-color (canvas) — click to open the Auto-color menu';
const FG_TITLE_PHOTO = 'Auto-color (photo) — click to open the Auto-color menu';
const FG_TITLE_REVEAL = 'Photo reveal — press R to return to paint';
const FG_TITLE_SPRAY = 'Photo spray — press R to return to paint';
const FG_TITLE_DAB = 'Dab brush — press R to return to paint';
const BG_TITLE =
  'Background color — click to open the mini color picker; press X to swap, D to reset';

function render(props: SwatchProps = {}): TestVNode[] {
  return collect((ForegroundBackgroundSwatch as unknown as (p: SwatchProps) => unknown)(props));
}

function fgButton(nodes: TestVNode[]): TestVNode {
  const node = nodes.find((n) => n.props?.['data-color-source'] !== undefined);
  expect(node, 'foreground colour-source button renders').toBeDefined();
  return node!;
}

function bgButton(nodes: TestVNode[]): TestVNode {
  const node = nodes.find((n) => n.type === 'button' && n.props?.title === BG_TITLE);
  expect(node, 'background button renders').toBeDefined();
  return node!;
}

function iconOf(button: TestVNode): TestVNode | null {
  const children = button.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return null;
  if (Array.isArray(children)) {
    const visible = children.filter(
      (child) => child !== null && child !== undefined && typeof child !== 'boolean',
    );
    expect(visible.length, 'single icon child').toBe(1);
    return visible[0] as TestVNode;
  }
  return children as TestVNode;
}

function popoverOf(nodes: TestVNode[]): TestVNode {
  const node = nodes.find((n) => n.type === MiniColorPickerPopover);
  expect(node, 'MiniColorPickerPopover mounts').toBeDefined();
  return node!;
}

function menuOf(nodes: TestVNode[]): TestVNode {
  const node = nodes.find((n) => n.type === PhysicsPaintAutoColorMenu);
  expect(node, 'PhysicsPaintAutoColorMenu mounts').toBeDefined();
  return node!;
}

beforeEach(() => {
  paintStore.setForeground('#103c65');
  paintStore.setBackground('#ffffff');
  harness.pickerTarget ??= signal(null);
  harness.pickerTarget.value = null;
  setAquarelleAutoColorEnabled(false);
  setAquarelleAutoColorSource('canvas');
  setAquarellePhotoRevealEnabled(false);
  setAquarellePhotoSprayEnabled(false);
  // quick 261230-jsj: RED-run guard (the dab export lands with the implementation).
  if (typeof setAquarelleDabBrushEnabled === 'function') setAquarelleDabBrushEnabled(false);
  setAquarelleAutoColorMenuOpen(false);
});

describe('quick 261228-fmr ForegroundBackgroundSwatch colour-source thumb', () => {
  it('manual: the FG button shows the FG colour, has no icon child and keeps the shipped title', () => {
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('manual');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#103c65');
    expect(style.display).toBeUndefined();
    expect(iconOf(fg)).toBeNull();
    expect(fg.props?.title).toBe(FG_TITLE_MANUAL);
    expect(fg.type).toBe('button');
    expect(fg.props?.class).toBe('absolute');
    expect(style.left).toBe('0');
    expect(style.top).toBe('0');
    expect(style.border).toBe('2px solid #fff');
    expect(style.zIndex).toBe(2);
    expect(fg.props?.onClick).toBeTypeOf('function');
  });

  it('Auto-color canvas: Image #f59e0b on the #1f2937 chip with the canvas title', () => {
    setAquarelleAutoColorEnabled(true);
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('canvas');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#1f2937');
    expect(style.display).toBe('flex');
    expect(style.alignItems).toBe('center');
    expect(style.justifyContent).toBe('center');
    expect(style.left).toBe('0');
    expect(style.top).toBe('0');
    expect(style.border).toBe('2px solid #fff');
    expect(style.zIndex).toBe(2);
    const icon = iconOf(fg);
    expect(icon?.type).toBe(Image);
    expect(icon?.props?.size).toBe(16);
    expect(icon?.props?.color).toBe('#f59e0b');
    expect(icon?.props?.['aria-hidden']).toBe('true');
    expect(fg.props?.title).toBe(FG_TITLE_CANVAS);
  });

  it('Auto-color photo: Image #f59e0b with the photo title', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorSource('photo');
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('photo');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#1f2937');
    const icon = iconOf(fg);
    expect(icon?.type).toBe(Image);
    expect(icon?.props?.size).toBe(16);
    expect(icon?.props?.color).toBe('#f59e0b');
    expect(icon?.props?.['aria-hidden']).toBe('true');
    expect(fg.props?.title).toBe(FG_TITLE_PHOTO);
  });

  it('Photo reveal: ImagePlus #38bdf8 with the reveal title', () => {
    setAquarellePhotoRevealEnabled(true);
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('reveal');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#1f2937');
    const icon = iconOf(fg);
    expect(icon?.type).toBe(ImagePlus);
    expect(icon?.props?.size).toBe(16);
    expect(icon?.props?.color).toBe('#38bdf8');
    expect(icon?.props?.['aria-hidden']).toBe('true');
    expect(fg.props?.title).toBe(FG_TITLE_REVEAL);
  });

  it('Photo spray: SprayCan #a78bfa replaces the FG square with the spray title', () => {
    setAquarellePhotoSprayEnabled(true);
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('spray');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#1f2937');
    expect(style.display).toBe('flex');
    const icon = iconOf(fg);
    expect(icon?.type).toBe(SprayCan);
    expect(icon?.props?.size).toBe(16);
    expect(icon?.props?.color).toBe('#a78bfa');
    expect(icon?.props?.['aria-hidden']).toBe('true');
    expect(fg.props?.title).toBe(FG_TITLE_SPRAY);
  });

  it('Dab brush: Paintbrush #f472b6 replaces the FG square with the dab title', () => {
    setAquarelleDabBrushEnabled(true);
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('dab');
    const style = fg.props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#1f2937');
    expect(style.display).toBe('flex');
    expect(style.alignItems).toBe('center');
    expect(style.justifyContent).toBe('center');
    const icon = iconOf(fg);
    expect(icon?.type).toBe(Paintbrush);
    expect(icon?.props?.size).toBe(16);
    expect(icon?.props?.color).toBe('#f472b6');
    expect(icon?.props?.['aria-hidden']).toBe('true');
    expect(fg.props?.title).toBe(FG_TITLE_DAB);

    // Turning the dab mode OFF returns to manual.
    setAquarelleDabBrushEnabled(false);
    expect(fgButton(render()).props?.['data-color-source']).toBe('manual');
  });

  it('precedence: reveal > spray > dab > auto via direct signal writes', () => {
    aquarelleAutoColorEnabled.value = true;
    aquarelleDabBrushEnabled.value = true;
    const autoDab = fgButton(render());
    expect(autoDab.props?.['data-color-source']).toBe('dab');
    expect(autoDab.props?.title).toBe(FG_TITLE_DAB);

    aquarellePhotoSprayEnabled.value = true;
    const spray = fgButton(render());
    expect(spray.props?.['data-color-source']).toBe('spray');
    expect(spray.props?.title).toBe(FG_TITLE_SPRAY);

    aquarellePhotoRevealEnabled.value = true;
    const reveal = fgButton(render());
    expect(reveal.props?.['data-color-source']).toBe('reveal');
    expect(reveal.props?.title).toBe(FG_TITLE_REVEAL);
  });

  it('colour-source transitions: spray -> reveal -> manual -> spray -> manual -> canvas with Auto-color OFF', () => {
    const sourceAfter = (step: () => void) => {
      step();
      return fgButton(render()).props?.['data-color-source'];
    };
    // Auto-color OFF, autoColorSource at its default canvas.
    expect(sourceAfter(() => setAquarellePhotoSprayEnabled(true))).toBe('spray');
    // Reveal wins over spray — the reveal setter clears spray on entry.
    expect(sourceAfter(() => setAquarellePhotoRevealEnabled(true))).toBe('reveal');
    // Reveal OFF leaves manual: the reveal setter never restores the cleared spray.
    expect(sourceAfter(() => setAquarellePhotoRevealEnabled(false))).toBe('manual');
    expect(sourceAfter(() => setAquarellePhotoSprayEnabled(true))).toBe('spray');
    expect(sourceAfter(() => setAquarellePhotoSprayEnabled(false))).toBe('manual');
    // Auto-color ON clears spray (the exclusive setter) -> canvas.
    setAquarellePhotoSprayEnabled(true);
    expect(sourceAfter(() => setAquarelleAutoColorEnabled(true))).toBe('canvas');
  });

  it('precedence: Auto-color ON + reveal ON renders the reveal state and reveal OFF returns to the source', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorSource('photo');
    setAquarellePhotoRevealEnabled(true);
    const fg = fgButton(render());
    expect(fg.props?.['data-color-source']).toBe('reveal');
    expect(iconOf(fg)?.type).toBe(ImagePlus);
    expect(fg.props?.title).toBe(FG_TITLE_REVEAL);

    setAquarellePhotoRevealEnabled(false);
    const after = fgButton(render());
    expect(after.props?.['data-color-source']).toBe('photo');
    expect(iconOf(after)?.type).toBe(Image);
    expect(after.props?.title).toBe(FG_TITLE_PHOTO);
  });

  it('the BG button keeps the BG colour and its shipped title in every state', () => {
    const setups: Array<() => void> = [
      () => {},
      () => setAquarelleAutoColorEnabled(true),
      () => {
        setAquarelleAutoColorEnabled(true);
        setAquarelleAutoColorSource('photo');
      },
      () => setAquarellePhotoRevealEnabled(true),
      () => setAquarellePhotoSprayEnabled(true),
    ];
    for (const setup of setups) {
      setAquarelleAutoColorEnabled(false);
      setAquarelleAutoColorSource('canvas');
      setAquarellePhotoRevealEnabled(false);
      setAquarellePhotoSprayEnabled(false);
      setup();
      const bg = bgButton(render());
      const style = bg.props?.style as Record<string, unknown>;
      expect(style.backgroundColor).toBe('#ffffff');
      expect(bg.props?.title).toBe(BG_TITLE);
      expect(bg.props?.['data-color-source']).toBeUndefined();
    }
    paintStore.setBackground('#445566');
    const style = bgButton(render()).props?.style as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#445566');
  });

  it('clicking the FG button toggles the Auto-color menu and never opens the mini picker', () => {
    const closed = render();
    expect(closed.some((node) => node.type === MiniColorPickerPopover)).toBe(false);
    const fg = fgButton(closed);
    expect(fg.props?.['data-auto-color-trigger']).toBe('true');
    expect(fg.props?.['aria-haspopup']).toBe('menu');
    expect(fg.props?.['aria-expanded']).toBe(false);

    (fg.props?.onClick as () => void)();
    expect(aquarelleAutoColorMenuOpen.value).toBe(true);
    const open = render();
    expect(fgButton(open).props?.['aria-expanded']).toBe(true);
    // The FG click never targets the mini color picker.
    expect(harness.pickerTarget!.peek()).toBeNull();
    expect(open.some((node) => node.type === MiniColorPickerPopover)).toBe(false);

    (fgButton(open).props?.onClick as () => void)();
    expect(aquarelleAutoColorMenuOpen.value).toBe(false);
    expect(fgButton(render()).props?.['aria-expanded']).toBe(false);
  });

  it('the host mounts PhysicsPaintAutoColorMenu forwarding the gate and photo props', () => {
    const withDefaults = menuOf(render());
    expect(withDefaults.props?.disabled).toBe(false);
    expect(withDefaults.props?.photoSourceAvailable).toBe(true);
    expect(withDefaults.props?.photoRevealFollowOpacity).toBeNull();
    expect(withDefaults.props?.onManualColorChange).toBeUndefined();

    const onManualColorChange = vi.fn();
    const threaded = menuOf(
      render({ onManualColorChange, photoSourceAvailable: false, photoRevealFollowOpacity: 42 }),
    );
    expect(threaded.props?.onManualColorChange).toBe(onManualColorChange);
    expect(threaded.props?.photoSourceAvailable).toBe(false);
    expect(threaded.props?.photoRevealFollowOpacity).toBe(42);
    expect(threaded.props?.disabled).toBe(false);
  });

  it('disabled natively disables the FG button and the menu; the BG button stays enabled', () => {
    const nodes = render({ disabled: true });
    expect(fgButton(nodes).props?.disabled).toBe(true);
    expect(menuOf(nodes).props?.disabled).toBe(true);
    expect(bgButton(nodes).props?.disabled).not.toBe(true);
    expect(fgButton(render()).props?.disabled).toBe(false);
  });

  it('the BG button opens the mini picker targeted at bg; a bg pick writes only the background', () => {
    const onManualColorChange = vi.fn();
    const closed = render({ onManualColorChange });
    expect(closed.some((node) => node.type === MiniColorPickerPopover)).toBe(false);
    (bgButton(closed).props?.onClick as () => void)();
    expect(harness.pickerTarget!.peek()).toBe('bg');
    const popover = popoverOf(render({ onManualColorChange }));
    expect(popover.props?.target).toBe('bg');
    expect(popover.props?.initialColor).toBe('#ffffff');

    const onBgColorChange = popover.props?.onColorChange as (color: string) => void;
    expect(onBgColorChange).toBeTypeOf('function');
    onBgColorChange('#123456');
    expect(paintStore.backgroundColorSwatch.peek()).toBe('#123456');
    expect(paintStore.foregroundColor.peek()).toBe('#103c65');
    expect(onManualColorChange).not.toHaveBeenCalled();

    // onClose releases the target signal (the popover unmounts on the next render).
    (popover.props?.onClose as () => void)();
    expect(harness.pickerTarget!.peek()).toBeNull();
    expect(render({ onManualColorChange }).some((node) => node.type === MiniColorPickerPopover)).toBe(false);
  });
});
