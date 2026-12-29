// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { VNode } from 'preact';
import { signal } from '@preact/signals';
import { PhysicsPaintAutoColorButton } from './PhysicsPaintAutoColorButton';
import { PhysicsPaintCanvasActionStack } from './PhysicsPaintCanvasActionStack';
import {
  PhysicsPaintHistoryActionButton,
  PhysicsPaintHistoryGroup,
  TopBarDryButton,
  TopBarRebakeButton,
} from './PhysicsPaintTopBar';

/**
 * 261130-gto: the canvas action stack — Re-render (Shift+R), Undo | Redo and
 * Flash-dry (F) leave the top-bar settings cluster for ONE vertical floating
 * stack at the canvas RIGHT-MIDDLE (quick 261218-qrc moved it off the
 * bottom-left), wearing the zoom pill's glass chrome and hover-reveal.
 * quick 261218-qrc seats the Photo reference button and the Auto-color
 * dropdown inside the same stack (five children). Every shipped testid, ARIA
 * contract, title and shortcut rides along; the order and the single
 * segmented history pair are the bar's.
 *
 * Source + vnode pins (node env, like PhysicsPaintTopBar.test.ts): the leaves
 * stay in PhysicsPaintTopBar.tsx, the bar no longer renders the cluster, and
 * the view mounts the stack once after the viewport and the zoom pill.
 */

const cssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css');
const css = () => readFileSync(cssPath, 'utf8');
const topBarPath = resolve(dirname(fileURLToPath(import.meta.url)), './PhysicsPaintTopBar.tsx');
const topBarSource = () => readFileSync(topBarPath, 'utf8');
const studioViewPath = resolve(dirname(fileURLToPath(import.meta.url)), './PhysicsPaintStudioView.tsx');
const studioViewSource = () => readFileSync(studioViewPath, 'utf8');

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

function baseStackProps() {
  return {
    disabled: false,
    busy: signal(false),
    rebakeAvailable: signal(true),
    onRebakeScript: () => {},
    historyAvailability: signal({ undo: 1, redo: 1 }),
    onUndo: () => {},
    onRedo: () => {},
    hasReference: false,
    onOpenReference: () => {},
    hasSound: false,
    onOpenSound: () => {},
  };
}

function stackChildren(stack: AnyVNode): AnyVNode[] {
  return (stack.props?.children as AnyVNode[]) ?? [];
}

describe('261130-gto canvas action stack', () => {
  it('renders ONE group at the canvas right-middle with the preserved testid and ARIA', () => {
    const stack = PhysicsPaintCanvasActionStack(baseStackProps()) as AnyVNode;
    expect(stack.type).toBe('div');
    expect(stack.props?.class).toBe('physics-paint-canvas-action-stack');
    // The shipped testid rides the container — every selector that addressed
    // the retired top-bar cluster keeps a target.
    expect(stack.props?.['data-testid']).toBe('physics-topbar-actions');
    expect(stack.props?.role).toBe('group');
    expect(stack.props?.['aria-label']).toBe('Canvas actions');
    // Quiet at rest: no busy stamp, nothing gated.
    expect(stack.props?.['data-busy']).toBeUndefined();
  });

  it('keeps the shipped order: Re-render, the Undo/Redo pair, Photo reference, Document sound, Auto-color, Flash-dry', () => {
    const children = stackChildren(PhysicsPaintCanvasActionStack(baseStackProps()) as AnyVNode);
    expect(children).toHaveLength(6);
    expect(children[0]?.type).toBe(TopBarRebakeButton);
    expect(children[1]?.type).toBe(PhysicsPaintHistoryGroup);
    // quick 261218-qrc: the photo-reference camera button is the third child
    // (after the history group), then the Auto-color dropdown, then Dry.
    const photoButton = children[2]!;
    expect(photoButton.type).toBe('button');
    expect(photoButton.props?.type).toBe('button');
    expect(photoButton.props?.['aria-label']).toBe('Photo reference settings');
    expect(photoButton.props?.title).toBe('Photo reference settings');
    expect(String(photoButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-photo-reference-button',
    );
    // quick 261218-vgz UAT round 6: the Document sound button (moved from the
    // timeline strip) sits right under Photo reference.
    const soundButton = children[3]!;
    expect(soundButton.type).toBe('button');
    expect(soundButton.props?.type).toBe('button');
    expect(soundButton.props?.['aria-label']).toBe('Document sound');
    expect(soundButton.props?.title).toBe('Document sound');
    expect(String(soundButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-sound-button',
    );
    expect(children[4]?.type).toBe(PhysicsPaintAutoColorButton);
    expect(children[5]?.type).toBe(TopBarDryButton);
    for (const child of children) expect(child.props?.disabled).toBe(false);
  });

  it('261229-srh: threads onManualColorChange onto the Auto-color button; absent without the prop', () => {
    const spy = vi.fn<(color: string) => void>();
    const threaded = PhysicsPaintCanvasActionStack({
      ...baseStackProps(),
      onManualColorChange: spy,
    }) as AnyVNode;
    const button = stackChildren(threaded)[4]!;
    expect(button.type).toBe(PhysicsPaintAutoColorButton);
    expect(button.props?.onManualColorChange).toBe(spy);
    const bare = PhysicsPaintCanvasActionStack(baseStackProps()) as AnyVNode;
    expect(stackChildren(bare)[4]!.props?.onManualColorChange).toBeUndefined();
  });

  it('the sound button tints when hasSound is true and invokes onOpenSound once', () => {
    const onOpenSound = vi.fn();
    const withSound = PhysicsPaintCanvasActionStack({
      ...baseStackProps(),
      hasSound: true,
      onOpenSound,
    }) as AnyVNode;
    const soundButton = stackChildren(withSound)[3]!;
    expect(String(soundButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-sound-button has-sound',
    );
    const onClick = soundButton.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(onOpenSound).toHaveBeenCalledTimes(1);
    // The AudioWaveform glyph rides as the button's only child, 16px.
    const glyph = soundButton.props?.children as AnyVNode;
    expect(glyph?.props?.size).toBe(16);
    expect(glyph?.props?.['aria-hidden']).toBe('true');
  });

  it('the sound button turns orange (is-open) while the sound modal is open', () => {
    const open = PhysicsPaintCanvasActionStack({
      ...baseStackProps(),
      hasSound: true,
      soundOpen: true,
    }) as AnyVNode;
    const soundButton = stackChildren(open)[3]!;
    expect(String(soundButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-sound-button has-sound is-open',
    );
    expect(soundButton.props?.['aria-pressed']).toBe(true);
    const styles = css();
    const isOpen = getCssRuleBlock(
      styles,
      '.physics-paint-icon-button.physics-paint-canvas-sound-button.is-open {',
    );
    expect(isOpen).toContain('color: #f59e0b');
    expect(isOpen).toContain('border-color: #f59e0b');
  });

  it('the photo-reference button tints when hasReference is true and invokes onOpenReference once', () => {
    const onOpenReference = vi.fn();
    const withReference = PhysicsPaintCanvasActionStack({
      ...baseStackProps(),
      hasReference: true,
      onOpenReference,
    }) as AnyVNode;
    const photoButton = stackChildren(withReference)[2]!;
    expect(String(photoButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-photo-reference-button has-reference',
    );
    const onClick = photoButton.props?.onClick as () => void;
    expect(onClick).toBeTypeOf('function');
    onClick();
    expect(onOpenReference).toHaveBeenCalledTimes(1);
    // The Camera glyph rides as the button's only child, 16px.
    const glyph = photoButton.props?.children as AnyVNode;
    expect(glyph?.props?.size).toBe(16);
    expect(glyph?.props?.['aria-hidden']).toBe('true');
  });

  it('the history group keeps the segmented wrapper, its testid and the two shipped items', () => {
    const group = PhysicsPaintHistoryGroup({
      historyAvailability: signal({ undo: 1, redo: 1 }),
      disabled: false,
      onUndo: () => {},
      onRedo: () => {},
    }) as AnyVNode;
    expect(group.type).toBe('div');
    expect(group.props?.class).toBe('physics-paint-history-group');
    expect(group.props?.['data-testid']).toBe('physics-history-group');
    const items = (group.props?.children as AnyVNode[]) ?? [];
    expect(items[0]?.type).toBe(PhysicsPaintHistoryActionButton);
    expect(items[0]?.props?.item?.id).toBe('undo');
    expect(items[1]?.type).toBe(PhysicsPaintHistoryActionButton);
    expect(items[1]?.props?.item?.id).toBe('redo');
    for (const item of items) expect(item.props?.disabled).toBe(false);
  });

  it('gates every action on disabled and on the busy signal, stamping data-busy while busy', () => {
    const busy = signal(false);
    const quiet = PhysicsPaintCanvasActionStack({ ...baseStackProps(), busy }) as AnyVNode;
    expect(quiet.props?.['data-busy']).toBeUndefined();
    for (const child of stackChildren(quiet)) expect(child.props?.disabled).toBe(false);

    // The narrow busy read gates the quartet and states the wait.
    busy.value = true;
    const working = PhysicsPaintCanvasActionStack({ ...baseStackProps(), busy }) as AnyVNode;
    expect(working.props?.['data-busy']).toBe('true');
    for (const child of stackChildren(working)) expect(child.props?.disabled).toBe(true);

    // The Studio lock alone gates too, without a busy stamp.
    const locked = PhysicsPaintCanvasActionStack({ ...baseStackProps(), disabled: true }) as AnyVNode;
    expect(locked.props?.['data-busy']).toBeUndefined();
    for (const child of stackChildren(locked)) expect(child.props?.disabled).toBe(true);

    // A stack without the optional signal stays calm (no subscription).
    const noSignal = PhysicsPaintCanvasActionStack({ ...baseStackProps(), busy: undefined }) as AnyVNode;
    expect(noSignal.props?.['data-busy']).toBeUndefined();
  });

  it('the bar no longer renders the action cluster; the leaf exports stay', () => {
    // The bar shell renders no cluster and no action mounts — the stack owns
    // them. Negative scan on comment-stripped source (header prose names the
    // retired seat).
    const body = stripComments(topBarSource());
    expect(body).not.toContain('data-testid="physics-topbar-actions"');
    expect(body).not.toContain('class="physics-paint-topbar-actions"');
    // The BAR SHELL renders no action mounts — the exported history group is
    // the only place the two history buttons mount in this module.
    const shellStart = body.indexOf('export function PhysicsPaintTopBar(');
    expect(shellStart).toBeGreaterThan(-1);
    const shell = body.slice(shellStart);
    expect(shell).not.toContain('<TopBarRebakeButton');
    expect(shell).not.toContain('<TopBarDryButton');
    expect(shell).not.toContain('<PhysicsPaintHistoryActionButton');
    expect(shell).not.toContain('<PhysicsPaintHistoryGroup');
    // The leaf components stay exported from the bar module (the stack's
    // imports) — the group mounts the history buttons there.
    expect(body).toContain('export function TopBarRebakeButton');
    expect(body).toContain('export function TopBarDryButton');
    expect(body).toContain('export function PhysicsPaintHistoryActionButton');
    expect(body).toContain('export function PhysicsPaintHistoryGroup');
    // The five action fields stay on the props contract (the Studio's topBar
    // bundle) even though the bar no longer reads them.
    expect(body).toContain('historyAvailability: ReadonlySignal<PaintHistoryAvailability>;');
    expect(body).toContain('rebakeAvailable: ReadonlySignal<boolean>;');
    expect(body).toContain('onRebakeScript: () => void;');
    expect(body).toContain('onUndo: () => void;');
    expect(body).toContain('onRedo: () => void;');
  });

  it('mounts the stack once in the canvas region, after the viewport and the zoom pill', () => {
    const view = studioViewSource();
    expect(view).toContain("import { PhysicsPaintCanvasActionStack } from './PhysicsPaintCanvasActionStack';");
    const mount = '<PhysicsPaintCanvasActionStack';
    expect(view.split(mount).length - 1, 'one stack mount').toBe(1);
    const mountIndex = view.indexOf(mount);
    const viewportClose = view.indexOf('</PhysicsPaintCanvasZoomViewport>');
    const zoomBar = view.indexOf('{!pickerOpen ? <PhysicsPaintCanvasZoomBar /> : null}');
    expect(mountIndex).toBeGreaterThan(viewportClose);
    expect(mountIndex, 'the stack follows the zoom pill').toBeGreaterThan(zoomBar);
    // Picker-gated like every region overlay, and fed through the bar bundle
    // the bar shell no longer reads.
    const gate = view.slice(view.lastIndexOf('{!pickerOpen ?', mountIndex), mountIndex);
    expect(gate).toContain('{!pickerOpen ?');
    for (const wiring of [
      'disabled={topBar.disabled === true}',
      'rebakeAvailable={topBar.rebakeAvailable}',
      'onRebakeScript={topBar.onRebakeScript}',
      'historyAvailability={topBar.historyAvailability}',
      'onUndo={topBar.onUndo}',
      'onRedo={topBar.onRedo}',
      'hasReference={photoReferenceAction?.hasReference === true}',
      'referenceOpen={photoReferenceAction?.open === true}',
      'onOpenReference={photoReferenceAction?.onOpenReference}',
      'hasSound={documentSoundAction?.hasSound === true}',
      'soundOpen={documentSoundAction?.open === true}',
      'onOpenSound={documentSoundAction?.onOpenSound}',
      'photoSourceAvailable={autoColorPhotoAvailable}',
      'photoRevealFollowOpacity={photoRevealFollowOpacity}',
      'onManualColorChange={onManualColorChange}',
    ]) {
      expect(view, `the view threads ${wiring}`).toContain(wiring);
    }
    // No effects, no signal writes in the stack module.
    const stackBody = stripComments(
      readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), './PhysicsPaintCanvasActionStack.tsx'), 'utf8'),
    );
    expect(stackBody).not.toContain('useEffect');
    // No signal writes (a comparison `=== true` is not a write).
    expect(stackBody).not.toMatch(/\.value\s*=(?!=)/);
  });

  it('pins the glass stack CSS: absolute right-middle, column, hover reveal', () => {
    const styles = css();
    const stack = getCssRuleBlock(styles, '.physics-paint-canvas-action-stack {');
    expect(stack, 'absolute canvas seat').toContain('position: absolute');
    expect(stack, 'quick 261218-qrc: right edge, vertically centred').toContain('top: 50%');
    expect(stack).toContain('right: 16px');
    expect(stack).toContain('transform: translateY(-50%)');
    expect(stack, 'no bottom-left pinning remains').not.toContain('bottom: 16px');
    expect(stack, 'no bottom-left pinning remains').not.toContain('left: 16px');
    expect(stack).toContain('z-index: 10');
    expect(stack).toContain('display: inline-flex');
    expect(stack, 'ONE vertical column').toContain('flex-direction: column');
    expect(stack).toContain('gap: 4px');
    expect(stack).toContain('padding: 4px');
    // Hidden-then-reveal, matching the zoom pill.
    expect(stack).toContain('opacity: 0');
    expect(stack).toContain('pointer-events: none');
    expect(stack).toContain('transition: opacity 140ms ease');
    // The zoom pill's glass recipe.
    expect(stack).toContain('border: 1px solid rgba(255, 255, 255, 0.14)');
    expect(stack).toContain('border-radius: 14px');
    expect(stack).toContain('linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03) 45%, rgba(0, 0, 0, 0.1))');
    expect(stack).toContain('rgba(28, 30, 34, 0.55)');
    expect(stack).toContain('backdrop-filter: blur(18px) saturate(1.7)');
    expect(stack).toContain('0 8px 24px rgba(0, 0, 0, 0.45)');
    expect(stack).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.2)');
    expect(stack).toContain('inset 0 -1px 0 rgba(0, 0, 0, 0.3)');

    const reveal = getCssRuleBlock(
      styles,
      '.physics-paint-canvas-region:hover .physics-paint-canvas-action-stack,',
    );
    expect(reveal, 'the canvas region is the reveal host').toContain(
      '.physics-paint-canvas-region:hover .physics-paint-canvas-action-stack',
    );
    expect(reveal, 'keyboard focus keeps the stack up').toContain(
      '.physics-paint-canvas-action-stack:focus-within',
    );
    expect(reveal).toContain('opacity: 1');
    expect(reveal).toContain('pointer-events: auto');
  });

  it('pins the 30px buttons, the vertical segmented pair and the orange press', () => {
    const styles = css();
    const buttons = getCssRuleBlock(styles, '.physics-paint-canvas-action-stack .physics-paint-icon-button {');
    expect(buttons).toContain('width: 30px');
    expect(buttons).toContain('height: 30px');
    const glyphs = getCssRuleBlock(styles, '.physics-paint-canvas-action-stack .physics-paint-icon-button img {');
    expect(glyphs).toContain('width: 16px');
    expect(glyphs).toContain('height: 16px');

    // Vertical segmented history: shared seam, rounded top/bottom corners only.
    const group = getCssRuleBlock(styles, '.physics-paint-canvas-action-stack .physics-paint-history-group {');
    expect(group).toContain('flex-direction: column');
    const first = getCssRuleBlock(
      styles,
      '.physics-paint-canvas-action-stack .physics-paint-history-group .physics-paint-icon-button:first-child {',
    );
    expect(first).toContain('border-top-left-radius: 8px');
    expect(first).toContain('border-top-right-radius: 8px');
    const last = getCssRuleBlock(
      styles,
      '.physics-paint-canvas-action-stack .physics-paint-history-group .physics-paint-icon-button:last-child {',
    );
    expect(last).toContain('border-bottom-left-radius: 8px');
    expect(last).toContain('border-bottom-right-radius: 8px');
    expect(last).toContain('margin-left: 0');
    expect(last).toContain('margin-top: -1px');

    // Pressed: the zoom pill's pressed orange + the rail's glow, dark glyphs.
    const press = getCssRuleBlock(
      styles,
      '.physics-paint-canvas-action-stack .physics-paint-icon-button:active:not(:disabled) {',
    );
    expect(press).toContain('background: #f59e0b');
    expect(press).toContain('color: #241a05');
    expect(press).toContain('inset 0 0 0 1px rgba(251, 191, 36, 0.6)');
    expect(press).toContain('0 0 14px rgba(245, 158, 11, 0.55)');
    const pressGlyph = getCssRuleBlock(
      styles,
      '.physics-paint-canvas-action-stack .physics-paint-icon-button:active:not(:disabled) img {',
    );
    expect(pressGlyph).toContain('filter: brightness(0)');
    expect(pressGlyph).toContain('opacity: 0.85');
  });

  it('pins the busy cursor and retires the top-bar action rules', () => {
    const styles = css();
    const busyCursor = getCssRuleBlock(styles, ".physics-paint-canvas-action-stack[data-busy='true'] {");
    expect(busyCursor).toContain('cursor: progress');
    const busyButtons = getCssRuleBlock(
      styles,
      ".physics-paint-canvas-action-stack[data-busy='true'] .physics-paint-icon-button:disabled {",
    );
    expect(busyButtons, 'specificity beats the base not-allowed rule').toContain('cursor: progress');
    // The retired cluster has no rule and no comment left behind.
    expect(styles).not.toContain('.physics-paint-topbar-actions');
  });

  it('pins the photo-reference has-reference tint in the stack section', () => {
    const styles = css();
    const tint = getCssRuleBlock(styles, '.physics-paint-canvas-photo-reference-button.has-reference {');
    expect(tint).toContain('color: #7799bb');
    expect(tint).toContain('border-color: #4a5a6e');
  });

  it('the photo-reference button turns orange (is-open) while the reference dialog is open', () => {
    const open = PhysicsPaintCanvasActionStack({
      ...baseStackProps(),
      hasReference: true,
      referenceOpen: true,
    }) as AnyVNode;
    const photoButton = stackChildren(open)[2]!;
    expect(String(photoButton.props?.class)).toBe(
      'physics-paint-icon-button physics-paint-canvas-photo-reference-button has-reference is-open',
    );
    expect(photoButton.props?.['aria-pressed']).toBe(true);
    const styles = css();
    const isOpen = getCssRuleBlock(
      styles,
      '.physics-paint-icon-button.physics-paint-canvas-photo-reference-button.is-open {',
    );
    expect(isOpen).toContain('color: #f59e0b');
    expect(isOpen).toContain('border-color: #f59e0b');
  });
});
