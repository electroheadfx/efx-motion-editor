import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { VNode } from 'preact';
import { SliderStepper } from './SliderStepper';
import { NUMERIC_STEPPER_REPEAT_DELAY_MS, NUMERIC_STEPPER_REPEAT_INTERVAL_MS } from './NumericStepper';

type AnyVNode = VNode<Record<string, any>>;

class HookRuntime {
  private cursor = 0;
  private slots: Array<{ value?: unknown; deps?: unknown[]; cleanup?: () => void }> = [];
  private pendingEffects: Array<() => void> = [];

  beginRender() {
    this.cursor = 0;
    this.pendingEffects = [];
  }

  finishRender() {
    for (const effect of this.pendingEffects) effect();
  }

  /** Quick 261105-sk3: no ref state (a live draft) may leak across tests. */
  reset() {
    this.cursor = 0;
    this.slots = [];
    this.pendingEffects = [];
  }

  useRef<T>(initial: T) {
    const index = this.cursor++;
    const slot = this.slots[index] ??= { value: { current: initial } };
    return slot.value as { current: T };
  }

  useEffect(effect: () => void | (() => void), deps?: unknown[]) {
    const index = this.cursor++;
    const slot = this.slots[index] ??= {};
    if (deps && slot.deps && slot.deps.length === deps.length && deps.every((value, i) => Object.is(value, slot.deps![i]))) return;
    this.pendingEffects.push(() => {
      slot.cleanup?.();
      const cleanup = effect();
      slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
      slot.deps = deps;
    });
  }
}

let runtime = new HookRuntime();

vi.mock('preact/hooks', () => ({
  useRef: <T,>(initial: T) => runtime.useRef(initial),
  useEffect: (effect: () => void | (() => void), deps?: unknown[]) => runtime.useEffect(effect, deps),
}));

function renderStepper(props: Partial<Parameters<typeof SliderStepper>[0]> = {}): AnyVNode {
  runtime.beginRender();
  const tree = SliderStepper({
    label: 'POSITION (FRAMES)',
    value: 13,
    onChange: vi.fn(),
    ariaLabel: 'Position',
    ...props,
  } as Parameters<typeof SliderStepper>[0]) as AnyVNode;
  runtime.finishRender();
  return tree;
}

function findAll(node: unknown, predicate: (vnode: AnyVNode) => boolean): AnyVNode[] {
  const found: AnyVNode[] = [];
  const walk = (current: unknown) => {
    if (Array.isArray(current)) {
      for (const child of current) walk(child);
      return;
    }
    if (!current || typeof current !== 'object') return;
    const vnode = current as AnyVNode;
    if (predicate(vnode)) found.push(vnode);
    if (typeof vnode.type === 'function') return;
    walk(vnode.props?.children);
  };
  walk(node);
  return found;
}

function byClass(tree: AnyVNode, className: string): AnyVNode | undefined {
  return findAll(tree, (vnode) =>
    typeof vnode.type !== 'function' && String(vnode.props?.class ?? '').split(/\s+/).includes(className),
  )[0];
}

beforeEach(() => runtime.reset());

/**
 * SPECS/slider-stepper — the blended chrome pins ("BLENDED — VALUE ON TOP").
 *
 * Exactly ONE element draws a box (the 22px bar). The `−` / `+` glyphs are bare
 * text cells with no box keys of their own, and the value sits ON TOP of the bar
 * in the label row — never inside it.
 */
describe('slider-stepper — blended chrome pins', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  /** Outlined / bordered containers — the mock's chrome. Track paint is not chrome. */
  const CHROME_KEYS = ['border', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft'] as const;

  function drawsChrome(vnode: AnyVNode): boolean {
    return CHROME_KEYS.some((key) => {
      const value = styleOf(vnode)[key];
      return value !== undefined && value !== 'none';
    });
  }

  it('borders only the value box — the bar and the glyph cells are borderless', () => {
    const tree = renderStepper({});
    const chrome = findAll(tree, drawsChrome).map((vnode) => vnode.props.class);
    expect(chrome).toEqual(['slider-stepper-value']);

    const bar = byClass(tree, 'slider-stepper-bar');
    expect(styleOf(bar!).border).toBeUndefined();
    // The bar still carries its fill + radius so it reads as one soft pill.
    expect(styleOf(bar!).background).toBeDefined();
    expect(styleOf(bar!).borderRadius).toBeDefined();
  });

  it('puts bare − / + text glyphs in the bar — no boxed buttons', () => {
    const tree = renderStepper({});
    const minus = byClass(tree, 'slider-stepper-cell');
    expect(minus, 'minus cell').toBeDefined();
    const cells = findAll(tree, (vnode) =>
      typeof vnode.type !== 'function' && String(vnode.props?.class ?? '').split(/\s+/).includes('slider-stepper-cell'),
    );
    expect(cells).toHaveLength(2);
    for (const cell of cells) {
      expect(drawsChrome(cell), 'glyph cell must carry no box chrome').toBe(false);
    }
    // The glyphs are the mock's MINUS SIGN / plus text, not icon nodes.
    expect(cells[0].props.children).toBe('−');
    expect(cells[1].props.children).toBe('+');
  });

  it('puts the value readout in the label row ON TOP of the bar, not inside it', () => {
    const tree = renderStepper({ label: 'GAIN' });
    const labelRow = byClass(tree, 'slider-stepper-label-row');
    const bar = byClass(tree, 'slider-stepper-bar');
    expect(labelRow).toBeDefined();
    expect(bar).toBeDefined();

    const value = byClass(tree, 'slider-stepper-value');
    expect(value, 'value readout').toBeDefined();
    expect(value!.type).toBe('input');

    // The bar holds exactly [cell, track, cell] — no value input inside it.
    const barKids = (bar!.props.children as unknown[]).filter(Boolean).map((child) => (child as AnyVNode).props.class);
    expect(barKids).toEqual(['slider-stepper-cell', 'slider-stepper-track', 'slider-stepper-cell']);
  });

  it('renders the label in the label cell', () => {
    const tree = renderStepper({ label: 'Gain (0 = unity)' });
    expect((byClass(tree, 'slider-stepper-label') as AnyVNode).props.children).toBe('Gain (0 = unity)');
    expect(byClass(tree, 'slider-stepper-hint')).toBeUndefined();
  });

  it('paints the track as line + progress + knob', () => {
    const tree = renderStepper({});
    expect(byClass(tree, 'slider-stepper-track-line')).toBeDefined();
    expect(byClass(tree, 'slider-stepper-progress')).toBeDefined();
    expect(byClass(tree, 'slider-stepper-knob')).toBeDefined();
  });

  it('centers line, progress and knob on the track midline — the −/+ glyph row', () => {
    // UAT: fixed px offsets left the rail ~1px above the glyph centers; the
    // rail must track the midline whatever the bar/track height renders at.
    const tree = renderStepper({});
    expect(styleOf(byClass(tree, 'slider-stepper-track-line')!).top).toBe('calc(50% - 2px)');
    expect(styleOf(byClass(tree, 'slider-stepper-progress')!).top).toBe('calc(50% - 2px)');
    expect(styleOf(byClass(tree, 'slider-stepper-knob')!).top).toBe('calc(50% - 5.5px)');
  });

  it('renders the below slot as a second row under the bar (fade-curve select)', () => {
    const tree = renderStepper({ below: <select class="curve-select" /> });
    const field = tree;
    const kids = (field.props.children as unknown[]).filter(Boolean);
    expect(kids).toHaveLength(3);
    const below = kids[2] as AnyVNode;
    expect(below.props.class).toBe('slider-stepper-below');
    expect((below.props.children as AnyVNode).props.class).toBe('curve-select');

    // The bar row itself never holds the select — it is not a trailing sibling.
    const barRow = byClass(tree, 'slider-stepper-bar-row');
    const rawBarKids = barRow!.props.children;
    const barKids = (Array.isArray(rawBarKids) ? rawBarKids : [rawBarKids]).filter(Boolean);
    expect(barKids).toHaveLength(1);
    expect((barKids[0] as AnyVNode).props.class).toBe('slider-stepper-bar');
  });

  it('omits the below row entirely when no slot is passed', () => {
    const tree = renderStepper({});
    expect(byClass(tree, 'slider-stepper-below')).toBeUndefined();
  });
});

describe('slider-stepper — track range and commit law stay separate', () => {
  it('sliderMax widens the TRACK without clamping typed commits (Position has no upper clamp)', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      value: 13,
      min: 0,
      sliderMax: 120,
      onChange,
      ariaLabel: 'Position',
    });
    const value = byClass(tree, 'slider-stepper-value') as AnyVNode;
    // A typed 999 commits — the track range is display-only.
    (value.props as any).onBlur({ currentTarget: { value: '999' } });
    expect(onChange).toHaveBeenCalledWith(999);
  });

  it('max still clamps typed commits when the field declares one', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      value: 0,
      min: -100,
      max: 100,
      step: 5,
      onChange,
      ariaLabel: 'Gain',
    });
    const value = byClass(tree, 'slider-stepper-value') as AnyVNode;
    (value.props as any).onBlur({ currentTarget: { value: '500' } });
    expect(onChange).toHaveBeenCalledWith(100);
  });

  it('allowOutOfRangeEntry accepts typed values and ± steps beyond max, while the track still ends at max', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      value: 50,
      min: 1,
      max: 80,
      step: 1,
      onChange,
      ariaLabel: 'Size',
      allowOutOfRangeEntry: true,
    });
    const value = byClass(tree, 'slider-stepper-value')!;
    (value.props as any).onBlur({ currentTarget: { value: '1200' } });
    expect(onChange).toHaveBeenCalledWith(1200);

    const plus = findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-plus')[0]!;
    (plus.props as any).onClick({ detail: 0 });
    expect(onChange).toHaveBeenLastCalledWith(51);

    // The track is display-only: regardless of the free entry, dragging
    // cannot produce a value outside the track's own range.
    const track = byClass(tree, 'slider-stepper-track')!;
    track.props.onPointerDown({
      clientX: 100,
      preventDefault: () => {},
      currentTarget: {
        setPointerCapture: () => {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 22, right: 100, bottom: 22 }),
      },
    });
    expect(onChange).toHaveBeenLastCalledWith(80);
  });

  it('an unparseable entry reverts to the displayed value', () => {
    const onChange = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, onChange });
    const value = byClass(tree, 'slider-stepper-value') as AnyVNode;
    const element = { value: 'abc', ...value.props };
    (value.props as any).onBlur({ currentTarget: element });
    expect(onChange).not.toHaveBeenCalled();
    expect(element.value).toBe('13');
  });
});

/**
 * 261024-p5q — mixed display. A mixed stepper shows "Mixed" instead of a
 * number, neutralizes the track, and bypasses the equality guards so the
 * first gesture always writes (the dialog's whole point: an untouched field
 * never writes, but one gesture writes every selected stroke even when it
 * lands on the representative value). Every non-mixed path is byte-identical.
 */
describe('slider-stepper — mixed display and first-gesture commit (261024-p5q)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  function trackOf(tree: AnyVNode): AnyVNode {
    const track = byClass(tree, 'slider-stepper-track');
    expect(track).toBeDefined();
    return track!;
  }

  /** A 100px-wide track starting at x=0 — `clientX` maps straight to a fraction. */
  function trackTarget(width = 100) {
    return {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 22, right: width, bottom: 22 }),
    };
  }

  it('shows Mixed, carries the mixed class and neutralizes the progress fill', () => {
    const tree = renderStepper({ mixed: true, value: 12, min: 1, max: 80, commitOnRelease: true });
    expect(String(tree.props.class ?? '').split(/\s+/)).toContain('slider-stepper-mixed');

    const value = byClass(tree, 'slider-stepper-value')!;
    expect(value.props.value).toBe('Mixed');

    const progress = byClass(tree, 'slider-stepper-progress')!;
    expect(styleOf(progress).width).toBe('0px');
    // The value box carries the red/italic mixed treatment inline.
    expect(styleOf(value).fontStyle).toBe('italic');
    expect(styleOf(value).color).toBe('#ef4444');
  });

  it('Escape and an invalid entry both restore the Mixed readout', () => {
    const tree = renderStepper({ mixed: true, value: 12, min: 1, max: 80 });
    const value = byClass(tree, 'slider-stepper-value')!;

    const escapeTarget = { value: '12', blur: vi.fn() };
    (value.props as any).onKeyDown({ key: 'Escape', currentTarget: escapeTarget });
    expect(escapeTarget.value).toBe('Mixed');

    const invalidTarget = { value: 'abc', ...value.props };
    (value.props as any).onBlur({ currentTarget: invalidTarget });
    expect(invalidTarget.value).toBe('Mixed');
  });

  it('a track release on the representative value still emits when mixed', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      mixed: true,
      value: 50,
      min: 0,
      max: 100,
      step: 1,
      commitOnRelease: true,
      onChange,
      ariaLabel: 'Opacity',
    });
    const track = trackOf(tree);
    track.props.onPointerDown({
      clientX: 50,
      preventDefault: () => {},
      currentTarget: trackTarget(),
    });
    // No commit while the pointer is down.
    expect(onChange).not.toHaveBeenCalled();
    track.props.onPointerUp();
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(50);
  });

  it('typed entry and the plus/minus step emit even at the representative value', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      mixed: true,
      value: 80,
      min: 1,
      max: 80,
      step: 1,
      onChange,
      ariaLabel: 'Size',
    });
    const value = byClass(tree, 'slider-stepper-value')!;
    const typed = { value: '80' };
    (value.props as any).onBlur({ currentTarget: typed });
    expect(onChange).toHaveBeenCalledWith(80);

    const plus = findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-plus')[0]!;
    (plus.props as any).onClick({ detail: 0 });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(80);
  });

  it('a non-mixed stepper keeps every equality guard', () => {
    const onChange = vi.fn();
    const tree = renderStepper({ value: 80, min: 1, max: 80, step: 1, onChange, ariaLabel: 'Size' });
    expect(String(tree.props.class ?? '')).not.toContain('slider-stepper-mixed');

    const value = byClass(tree, 'slider-stepper-value')!;
    const typed = { value: '80' };
    (value.props as any).onBlur({ currentTarget: typed });
    expect(onChange).not.toHaveBeenCalled();

    const plus = findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-plus')[0]!;
    (plus.props as any).onClick({ detail: 0 });
    expect(onChange).not.toHaveBeenCalled();
  });
});

/**
 * quick 261130-i74 — the STUDIO bar variant.
 *
 * `studioBar` is an additive, default-off opt-in: ONE rectangular box whose
 * width fills left-to-right with the gray progress layer, FLANKED by two boxed
 * −/+ cells of the same height (the Studio stylesheet owns their chrome), with
 * NO track line and NO knob. The label row, the editable value and the whole
 * commit law stay byte-identical to the shipping variant.
 */
describe('studio bar variant (quick 261130-i74)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  /** A 100px-wide track starting at x=0 — `clientX` maps straight to a fraction. */
  function trackTarget(width = 100) {
    return {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 22, right: width, bottom: 22 }),
    };
  }

  function cellsOf(tree: AnyVNode): AnyVNode[] {
    return findAll(tree, (vnode) =>
      typeof vnode.type !== 'function' &&
      String(vnode.props?.class ?? '').split(/\s+/).includes('slider-stepper-cell-studio'),
    );
  }

  /** The declaration body of an exact `selector {` rule, or null when absent. */
  function cssRuleBody(selector: string): string | null {
    const css = readFileSync(resolve(__dirname, '../physic-paint/physicsPaintStudio.css'), 'utf8');
    const start = css.indexOf(`${selector} {`);
    if (start < 0) return null;
    const open = css.indexOf('{', start);
    const close = css.indexOf('}', open);
    return close < 0 ? null : css.slice(open + 1, close);
  }

  it('defaults off — the shipping bar keeps its bare cell / track / cell chrome', () => {
    const tree = renderStepper({});
    expect(byClass(tree, 'slider-stepper-bar-studio')).toBeUndefined();
    const bar = byClass(tree, 'slider-stepper-bar')!;
    const barKids = (bar.props.children as unknown[]).filter(Boolean).map((child) => (child as AnyVNode).props.class);
    expect(barKids).toEqual(['slider-stepper-cell', 'slider-stepper-track', 'slider-stepper-cell']);
    expect(byClass(tree, 'slider-stepper-track-line')).toBeDefined();
    expect(byClass(tree, 'slider-stepper-knob')).toBeDefined();
  });

  it('renders one box with a percentage fill — no thin line, no knob', () => {
    const tree = renderStepper({ studioBar: true, value: 50, min: 0, max: 100, step: 1 });
    const bar = byClass(tree, 'slider-stepper-bar');
    expect(bar, 'the bar must render').toBeDefined();
    expect(String(bar!.props.class).split(/\s+/)).toContain('slider-stepper-bar-studio');
    expect(styleOf(bar!).position).toBe('relative');
    expect(styleOf(bar!).overflow).toBe('hidden');
    // quick 261221-lqu restyle: dark rounded track (no hairline borders).
    expect(styleOf(bar!).borderRadius).toBe('5px');
    expect(styleOf(bar!).borderTop).toBeUndefined();
    expect(styleOf(bar!).borderBottom).toBeUndefined();

    const fill = byClass(tree, 'slider-stepper-progress');
    expect(fill, 'the fill layer must render').toBeDefined();
    expect(styleOf(fill!).position).toBe('absolute');
    expect(styleOf(fill!).left).toBe('2px');
    expect(styleOf(fill!).top).toBe('2px');
    expect(styleOf(fill!).bottom).toBe('2px');
    expect(styleOf(fill!).borderRadius).toBe('3px');
    expect(styleOf(fill!).width).toBe('calc((100% - 16px) * 0.5 + 12px)');
    expect(styleOf(fill!).background).toBe('#526571');

    expect(byClass(tree, 'slider-stepper-knob')).toBeUndefined();
    expect(byClass(tree, 'slider-stepper-track-line')).toBeUndefined();

    // quick 261221-lqu restyle: the brighter rounded studio thumb at the fill end.
    const thumb = findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-thumb-studio')[0];
    expect(thumb, 'the studio thumb must render').toBeDefined();
    expect(String(thumb!.props.class).split(/\s+/)).toContain('slider-stepper-thumb-studio');
    expect(styleOf(thumb!).position).toBe('absolute');
    expect(styleOf(thumb!).width).toBe('12px');
    expect(styleOf(thumb!).top).toBe('2px');
    expect(styleOf(thumb!).bottom).toBe('2px');
    expect(styleOf(thumb!).borderRadius).toBe('3px');
    expect(styleOf(thumb!).background).toBe('#3289cc');
    expect(styleOf(thumb!).left).toBe('calc((100% - 16px) * 0.5 + 2px)');

    // the old bevel rule is gone; the dark track rule takes its place.
    expect(cssRuleBody('.slider-stepper-progress-studio')).toBeNull();
    const darkTrack = cssRuleBody('.physics-paint-studio .slider-stepper-bar.slider-stepper-bar-studio');
    expect(darkTrack, 'the dark studio track rule ships').not.toBeNull();
    expect(darkTrack!).toContain('#222222');
    expect(darkTrack!).toContain('!important');
  });

  it('flanks the box with the cells — outside it, at the bar height (UAT 2026-11-30)', () => {
    const tree = renderStepper({ studioBar: true, value: 50, min: 0, max: 100, step: 1 });
    const bar = byClass(tree, 'slider-stepper-bar')!;
    expect(cellsOf(bar), 'no boxed cell lives inside the box').toHaveLength(0);

    const row = byClass(tree, 'slider-stepper-bar-row')!;
    const rowKids = (row.props.children as unknown[])
      .filter(Boolean)
      .map((child) => String((child as AnyVNode).props.class));
    expect(rowKids).toEqual([
      'slider-stepper-cell slider-stepper-cell-studio',
      'slider-stepper-bar slider-stepper-bar-studio',
      'slider-stepper-cell slider-stepper-cell-studio',
    ]);

    expect(styleOf(bar).height).toBe('22px');
    for (const node of cellsOf(tree)) expect(styleOf(node).height).toBe('22px');

    // UAT rounds 2-4: the pieces butt together as ONE control — no gap, no
    // rounded inner corners. quick 261221-lqu restyle: the bar is a dark
    // rounded track (5px radius, no hairline borders); each cell keeps its
    // FULL border so it reads as a closed box with a visible separator.
    expect(styleOf(row).gap).toBe(0);
    expect(styleOf(bar).borderRadius).toBe('5px');
    expect(styleOf(bar).borderTop).toBeUndefined();
    expect(styleOf(bar).borderBottom).toBeUndefined();
    const [minus, plus] = cellsOf(tree);
    for (const edge of [
      { cell: minus!, keys: ['borderTopRightRadius', 'borderBottomRightRadius'] },
      { cell: plus!, keys: ['borderTopLeftRadius', 'borderBottomLeftRadius'] },
    ]) {
      for (const key of edge.keys) expect(styleOf(edge.cell)[key]).toBe(0);
      expect(styleOf(edge.cell).borderRightWidth, 'the inner hairline stays').toBeUndefined();
      expect(styleOf(edge.cell).borderLeftWidth, 'the inner hairline stays').toBeUndefined();
    }
    // UAT round 7: the minus keeps its 1px right border but draws no line.
    expect(styleOf(minus!).borderRightColor).toBe('transparent');
  });

  it('swaps the bare glyphs for two boxed icon cells while every testid keeps resolving', () => {
    const tree = renderStepper({ studioBar: true, value: 50, min: 0, max: 100, step: 1 });
    const cells = cellsOf(tree);
    expect(cells, 'exactly the minus and plus cells').toHaveLength(2);
    // UAT 2026-11-30: icons, not text glyphs — the text −/+ sat ~2px low.
    const minusIcon = cells[0]!.props.children as AnyVNode;
    const plusIcon = cells[1]!.props.children as AnyVNode;
    expect(typeof minusIcon.type, 'the minus renders an icon').toBe('function');
    expect(typeof plusIcon.type, 'the plus renders an icon').toBe('function');
    expect(minusIcon.type, 'the two cells carry different icons').not.toBe(plusIcon.type);
    expect(minusIcon.props['aria-hidden']).toBe('true');
    expect(cells[0]!.props['data-testid']).toBe('slider-stepper-minus');
    expect(cells[1]!.props['data-testid']).toBe('slider-stepper-plus');
    for (const testId of ['slider-stepper-bar', 'slider-stepper-track', 'slider-stepper-value']) {
      expect(
        findAll(tree, (vnode) => vnode.props?.['data-testid'] === testId).length,
        `${testId} still resolves`,
      ).toBe(1);
    }
  });

  it('leaves the label row and the editable value byte-identical', () => {
    const props = { value: 50, min: 0, max: 100, step: 1, ariaLabel: 'Brush size' };
    const plain = renderStepper(props);
    const studio = renderStepper({ ...props, studioBar: true });
    expect(styleOf(byClass(studio, 'slider-stepper-label-row')!)).toEqual(
      styleOf(byClass(plain, 'slider-stepper-label-row')!),
    );
    const value = byClass(studio, 'slider-stepper-value')!;
    expect(styleOf(value)).toEqual(styleOf(byClass(plain, 'slider-stepper-value')!));
    expect(value.type).toBe('input');
    expect(value.props.type).toBe('text');
    expect(value.props['data-testid']).toBe('slider-stepper-value');
    expect(value.props['aria-label']).toBe('Brush size');
  });

  it('keeps the readout all-selected after the focusing click (UAT 2026-11-30)', () => {
    const tree = renderStepper({ value: 50 });
    const input = byClass(tree, 'slider-stepper-value')!;
    const select = vi.fn();
    (input.props.onFocus as (event: unknown) => void)({ currentTarget: { select, value: '50' } });
    expect(select, 'focus still selects the whole readout').toHaveBeenCalledOnce();

    const focusingClick = vi.fn();
    (input.props.onMouseUp as (event: unknown) => void)({ preventDefault: focusingClick });
    expect(focusingClick, 'the focusing click keeps the selection').toHaveBeenCalledOnce();

    const laterClick = vi.fn();
    (input.props.onMouseUp as (event: unknown) => void)({ preventDefault: laterClick });
    expect(laterClick, 'a later click returns to normal caret placement').not.toHaveBeenCalled();
  });

  it('gesture parity — the studio track and cells ride the same commit law', () => {
    const trackChange = vi.fn();
    const trackTree = renderStepper({
      studioBar: true,
      value: 50,
      min: 0,
      max: 100,
      step: 1,
      onChange: trackChange,
      ariaLabel: 'Brush size',
    });
    const track = byClass(trackTree, 'slider-stepper-track')!;
    track.props.onPointerDown({ clientX: 25, preventDefault: () => {}, currentTarget: trackTarget() });
    expect(trackChange).toHaveBeenCalledWith(25);
    track.props.onPointerUp();

    const pressChange = vi.fn();
    const pressCommit = vi.fn();
    const pressTree = renderStepper({
      studioBar: true,
      value: 50,
      min: 0,
      max: 100,
      step: 1,
      onChange: pressChange,
      onCommit: pressCommit,
      ariaLabel: 'Brush size',
    });
    const minus = findAll(pressTree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-minus')[0]!;
    (minus.props as any).onPointerDown({
      preventDefault: vi.fn(),
      pointerId: 7,
      currentTarget: { setPointerCapture: vi.fn() },
    });
    expect(pressChange).toHaveBeenCalledWith(49);
    (minus.props as any).onPointerUp();
    expect(pressCommit).toHaveBeenCalledOnce();
    expect(pressCommit).toHaveBeenCalledWith(49);
  });

  it('neutralizes the fill for a mixed selection', () => {
    const tree = renderStepper({ studioBar: true, mixed: true, value: 12, min: 1, max: 80 });
    expect(styleOf(byClass(tree, 'slider-stepper-progress')!).width).toBe('0px');
    expect(findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-thumb-studio')).toHaveLength(0);
  });

  it('the Studio stylesheet owns the cell chrome and the pressed-orange rule', () => {
    const resting = cssRuleBody('.slider-stepper-cell-studio');
    expect(resting, 'the resting cell rule must exist').not.toBeNull();
    expect(resting!).toMatch(/border:/);
    const pressed = cssRuleBody('.slider-stepper-cell-studio:active:not(:disabled)');
    expect(pressed, 'the pressed cell rule must exist').not.toBeNull();
    expect(pressed!).toContain('background: #f59e0b');
    expect(pressed!).toContain('rgba(245, 158, 11, 0.55)');
  });
});

/**
 * quick 261221-lqu (direct-drag revision — artist ruling 2026-12-21) — the
 * optional dual-band studioBar props. quick 261224-j3y: ONE 512 px track
 * (trackMax = primaryMax) — the blue thumb = Brush size (primary), the yellow
 * thumb = the Max size reach drawn at (Brush size + Max size)/512 and pinned at
 * the track end when the sum passes 512. Each thumb and readout edits its own
 * band directly; clicking one ACTIVATES that band (the ± steppers follow it).
 * Absent (or without `studioBar`) every existing slider renders and behaves
 * byte-identical.
 */
describe('dual band (quick 261221-lqu)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  /** A 512px-wide track starting at x=0 — `clientX` maps to fraction × 512 (trackMax = primaryMax). */
  function trackTarget(width = 512) {
    return {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 22, right: width, bottom: 22 }),
    };
  }

  function byTestId(tree: AnyVNode, testId: string): AnyVNode | undefined {
    return findAll(
      tree,
      (vnode) => typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId,
    )[0];
  }

  function baseDual() {
    return {
      primaryValue: 10,
      primaryMin: 1,
      primaryMax: 512,
      secondaryValue: 50,
      secondaryMin: 0,
      secondaryMax: 500,
      active: 'primary' as const,
      onActiveChange: vi.fn(),
      primaryLabel: 'Brush size',
      secondaryLabel: 'Max size',
      onPrimaryChange: vi.fn(),
      onPrimaryCommit: vi.fn(),
      onSecondaryChange: vi.fn(),
      onSecondaryCommit: vi.fn(),
    };
  }

  it('absent dualBand renders no dual fill, thumbs or second readout', () => {
    const tree = renderStepper({ studioBar: true, value: 10, min: 1, max: 512, step: 1 });
    expect(byTestId(tree, 'slider-stepper-progress-dual')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-thumb-primary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-thumb-secondary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-value-primary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-value-secondary')).toBeUndefined();
    expect(byClass(tree, 'slider-stepper-progress')).toBeDefined();
    expect(byTestId(tree, 'slider-stepper-thumb-studio')).toBeDefined();
    expect(byTestId(tree, 'slider-stepper-value')).toBeDefined();
  });

  it('dualBand without studioBar is ignored — the plain bar keeps its track line and knob', () => {
    const tree = renderStepper({ value: 10, min: 1, max: 512, step: 1, dualBand: baseDual() });
    expect(byClass(tree, 'slider-stepper-track-line')).toBeDefined();
    expect(byClass(tree, 'slider-stepper-knob')).toBeDefined();
    expect(byTestId(tree, 'slider-stepper-progress-dual')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-thumb-primary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-thumb-secondary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-value-primary')).toBeUndefined();
  });

  it('draws both readouts and the blue/yellow thumbs on the 512 px track — no switcher', () => {
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, dualBand: baseDual() });

    // Two readouts: Brush size + Max size (mixed case, each editing its band).
    expect(byTestId(tree, 'slider-stepper-value-primary')!.props.value).toBe('10');
    expect(byTestId(tree, 'slider-stepper-value-primary')!.props['aria-label']).toBe('Brush size');
    expect(byTestId(tree, 'slider-stepper-value-secondary')!.props.value).toBe('50');
    expect(byTestId(tree, 'slider-stepper-value-secondary')!.props['aria-label']).toBe('Max size');
    expect(byTestId(tree, 'slider-stepper-band-switcher')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-band-primary')).toBeUndefined();

    // One muted fill spans to the yellow thumb (size + Max size = 60 on the 512 px track).
    const fill = byTestId(tree, 'slider-stepper-progress-dual');
    expect(fill, 'the dual fill must render').toBeDefined();
    expect(String(fill!.props.class).split(/\s+/)).toContain('slider-stepper-progress-dual');
    expect(styleOf(fill!).background).toBe('#526571');
    expect(styleOf(fill!).width).toBe(`calc((100% - 16px) * ${60 / 512} + 12px)`);

    // Blue thumb at the size end — active by default (white ring).
    const primaryThumb = byTestId(tree, 'slider-stepper-thumb-primary');
    expect(primaryThumb, 'the blue thumb must render').toBeDefined();
    expect(String(primaryThumb!.props.class).split(/\s+/)).toContain('slider-stepper-thumb-primary');
    expect(String(primaryThumb!.props.class).split(/\s+/)).toContain('slider-stepper-thumb-active');
    expect(styleOf(primaryThumb!).background).toBe('#3289cc');
    expect(styleOf(primaryThumb!).left).toBe(`calc((100% - 16px) * ${10 / 512} + 2px)`);
    expect(styleOf(primaryThumb!).zIndex).toBe(1);

    // Yellow thumb at size + Max size.
    const secondaryThumb = byTestId(tree, 'slider-stepper-thumb-secondary');
    expect(secondaryThumb, 'the yellow thumb must render').toBeDefined();
    expect(String(secondaryThumb!.props.class).split(/\s+/)).toContain('slider-stepper-thumb-secondary');
    expect(String(secondaryThumb!.props.class).split(/\s+/)).not.toContain('slider-stepper-thumb-active');
    expect(styleOf(secondaryThumb!).background).toBe('#fbbf24');
    expect(styleOf(secondaryThumb!).left).toBe(`calc((100% - 16px) * ${60 / 512} + 2px)`);
    expect(styleOf(secondaryThumb!).zIndex).toBe(0);
  });

  it('the active band wears the highlight — yellow thumb and Max size readout when Max size is active', () => {
    const tree = renderStepper({
      studioBar: true,
      min: 0,
      max: 500,
      value: 50,
      dualBand: { ...baseDual(), active: 'secondary' as const },
    });
    const secondaryThumb = byTestId(tree, 'slider-stepper-thumb-secondary')!;
    expect(String(secondaryThumb.props.class).split(/\s+/)).toContain('slider-stepper-thumb-active');
    expect(styleOf(secondaryThumb).boxShadow).toBe('0 0 0 1px rgba(255, 255, 255, 0.85)');
    expect(styleOf(secondaryThumb).zIndex).toBe(1);
    const primaryThumb = byTestId(tree, 'slider-stepper-thumb-primary')!;
    expect(String(primaryThumb.props.class).split(/\s+/)).not.toContain('slider-stepper-thumb-active');
    expect(styleOf(primaryThumb).boxShadow).toBeUndefined();
    expect(styleOf(primaryThumb).zIndex).toBe(0);
    const secondaryValue = byTestId(tree, 'slider-stepper-value-secondary')!;
    expect(String(secondaryValue.props.class).split(/\s+/)).toContain('slider-stepper-value-active');
    expect(styleOf(secondaryValue).borderColor).toBe('#fbbf24');
    expect(styleOf(byTestId(tree, 'slider-stepper-value-primary')!).borderColor).toBeUndefined();
    expect(String(byTestId(tree, 'slider-stepper-label-secondary')!.props.class).split(/\s+/)).toContain(
      'slider-stepper-label-active',
    );
    expect(String(byTestId(tree, 'slider-stepper-label-primary')!.props.class).split(/\s+/)).not.toContain(
      'slider-stepper-label-active',
    );
  });

  it('a zero Max size renders no yellow thumb and the fill ends at the blue thumb', () => {
    const tree = renderStepper({
      studioBar: true,
      min: 1,
      max: 512,
      value: 10,
      dualBand: { ...baseDual(), secondaryValue: 0 },
    });
    expect(byTestId(tree, 'slider-stepper-thumb-secondary')).toBeUndefined();
    expect(styleOf(byTestId(tree, 'slider-stepper-progress-dual')!).width).toBe(
      `calc((100% - 16px) * ${10 / 512} + 12px)`,
    );
    expect(byTestId(tree, 'slider-stepper-thumb-primary')).toBeDefined();
  });

  it('a zero Max size with Max size active shows the yellow thumb on top of the blue one', () => {
    const tree = renderStepper({
      studioBar: true,
      min: 0,
      max: 500,
      value: 50,
      dualBand: { ...baseDual(), secondaryValue: 0, active: 'secondary' as const },
    });
    const secondaryThumb = byTestId(tree, 'slider-stepper-thumb-secondary');
    expect(secondaryThumb, 'the active yellow thumb must render at the shared end').toBeDefined();
    expect(styleOf(secondaryThumb!).left).toBe(`calc((100% - 16px) * ${10 / 512} + 2px)`);
    expect(styleOf(secondaryThumb!).zIndex).toBe(1);
    expect(styleOf(byTestId(tree, 'slider-stepper-thumb-primary')!).zIndex).toBe(0);
  });

  it('a pinned yellow thumb sits at the track end while the blue thumb keeps its own position', () => {
    const dual = { ...baseDual(), primaryValue: 400, secondaryValue: 300 };
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 400, step: 1, dualBand: dual });
    const fill = byTestId(tree, 'slider-stepper-progress-dual');
    expect(fill, 'the dual fill must render').toBeDefined();
    expect(styleOf(fill!).width).toBe(`calc((100% - 16px) * 1 + 12px)`);
    const primaryThumb = byTestId(tree, 'slider-stepper-thumb-primary');
    expect(primaryThumb, 'the blue thumb must render').toBeDefined();
    expect(styleOf(primaryThumb!).left).toBe(`calc((100% - 16px) * ${400 / 512} + 2px)`);
    const secondaryThumb = byTestId(tree, 'slider-stepper-thumb-secondary');
    expect(secondaryThumb, 'the pinned yellow thumb must render').toBeDefined();
    expect(styleOf(secondaryThumb!).left).toBe(`calc((100% - 16px) * 1 + 2px)`);
  });

  it('merged at 512 the yellow thumb is hidden — the fill and blue thumb sit at the track end', () => {
    const dual = { ...baseDual(), primaryValue: 512, secondaryValue: 300 };
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 512, step: 1, dualBand: dual });
    expect(byTestId(tree, 'slider-stepper-thumb-secondary')).toBeUndefined();
    expect(styleOf(byTestId(tree, 'slider-stepper-progress-dual')!).width).toBe(`calc((100% - 16px) * 1 + 12px)`);
    expect(styleOf(byTestId(tree, 'slider-stepper-thumb-primary')!).left).toBe(`calc((100% - 16px) * 1 + 2px)`);
  });

  it('a pinned drag grabs the yellow thumb at the track end; the blue thumb still reaches 512', () => {
    const dual = { ...baseDual(), primaryValue: 400, secondaryValue: 300 };
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 400, step: 1, dualBand: dual });
    const track = byClass(tree, 'slider-stepper-track')!;

    // Pointerdown at the track end lands on the pinned yellow thumb (end = 1): 512 − 400 = 112.
    track.props.onPointerDown({ clientX: 512, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(dual.onActiveChange).toHaveBeenLastCalledWith('secondary');
    expect(dual.onSecondaryChange).toHaveBeenLastCalledWith(112);
    expect(dual.onPrimaryChange).not.toHaveBeenCalled();
    track.props.onPointerUp();
    expect(dual.onSecondaryCommit).toHaveBeenCalledWith(112);
    expect(dual.onPrimaryCommit).not.toHaveBeenCalled();

    // Pointerdown on the blue thumb drags Brush size up to its own 512 max.
    track.props.onPointerDown({ clientX: 400, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(dual.onActiveChange).toHaveBeenLastCalledWith('primary');
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(400);
    track.props.onPointerMove({ clientX: 512, currentTarget: trackTarget(512) });
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(512);
    track.props.onPointerUp();
    expect(dual.onPrimaryCommit).toHaveBeenCalledWith(512);
    expect(dual.onSecondaryChange).toHaveBeenCalledTimes(1);
  });

  it('typed readouts commit through their own band writer; Escape reverts; focus activates', () => {
    const dual = baseDual();
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, dualBand: dual });
    const primary = byTestId(tree, 'slider-stepper-value-primary')!;
    const primaryEl = { value: '42', blur: vi.fn(), select: vi.fn() };
    primary.props.onKeyDown({ key: 'Enter', currentTarget: primaryEl });
    expect(dual.onPrimaryChange).toHaveBeenCalledWith(42);
    expect(dual.onPrimaryCommit).toHaveBeenCalledWith(42);
    expect(dual.onSecondaryChange).not.toHaveBeenCalled();
    // The DOM blur Enter triggers: the marker silences a double commit.
    primary.props.onBlur({ currentTarget: primaryEl });
    expect(dual.onPrimaryCommit).toHaveBeenCalledTimes(1);

    const secondary = byTestId(tree, 'slider-stepper-value-secondary')!;
    const secondaryEl = { value: '120', blur: vi.fn(), select: vi.fn() };
    secondary.props.onFocus({ currentTarget: secondaryEl });
    expect(dual.onActiveChange).toHaveBeenCalledWith('secondary');
    secondary.props.onBlur({ currentTarget: secondaryEl });
    expect(dual.onSecondaryChange).toHaveBeenCalledWith(120);
    expect(dual.onSecondaryCommit).toHaveBeenCalledWith(120);

    const escapeEl = { value: '999', blur: vi.fn(), select: vi.fn() };
    secondary.props.onKeyDown({ key: 'Escape', currentTarget: escapeEl });
    expect(escapeEl.value).toBe('50');
    expect(escapeEl.blur).toHaveBeenCalled();
    expect(dual.onSecondaryCommit).toHaveBeenCalledTimes(1);
  });

  it('dragging the blue thumb edits Brush size (primary writer + commit)', () => {
    const dual = baseDual();
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, step: 1, dualBand: dual });
    const track = byClass(tree, 'slider-stepper-track')!;

    // Pointerdown near the blue thumb (fraction 20/512 ≈ the primary thumb at 10/512).
    track.props.onPointerDown({ clientX: 20, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(dual.onActiveChange).toHaveBeenCalledWith('primary');
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(20);
    track.props.onPointerMove({ clientX: 256, currentTarget: trackTarget(512) });
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(256);
    track.props.onPointerMove({ clientX: 512, currentTarget: trackTarget(512) });
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(512);
    track.props.onPointerUp();
    expect(dual.onPrimaryCommit).toHaveBeenCalledWith(512);
    expect(dual.onSecondaryChange).not.toHaveBeenCalled();
    expect(dual.onSecondaryCommit).not.toHaveBeenCalled();
  });

  it('dragging the yellow thumb edits Max size from the primary end (secondary writer + commit)', () => {
    const dual = baseDual();
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, step: 1, dualBand: dual });
    const track = byClass(tree, 'slider-stepper-track')!;

    // Pointerdown at fraction 100/512 is nearest the yellow thumb (end 60/512).
    track.props.onPointerDown({ clientX: 100, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(dual.onActiveChange).toHaveBeenCalledWith('secondary');
    expect(dual.onSecondaryChange).toHaveBeenLastCalledWith(90);
    track.props.onPointerMove({ clientX: 256, currentTarget: trackTarget(512) });
    expect(dual.onSecondaryChange).toHaveBeenLastCalledWith(246);
    track.props.onPointerMove({ clientX: 0, currentTarget: trackTarget(512) });
    expect(dual.onSecondaryChange).toHaveBeenLastCalledWith(0);
    track.props.onPointerMove({ clientX: 512, currentTarget: trackTarget(512) });
    expect(dual.onSecondaryChange).toHaveBeenLastCalledWith(500);
    track.props.onPointerUp();
    expect(dual.onSecondaryCommit).toHaveBeenCalledWith(500);
    expect(dual.onPrimaryChange).not.toHaveBeenCalled();
    expect(dual.onPrimaryCommit).not.toHaveBeenCalled();
  });

  it('with Max size 0 the active band owns the coincident thumbs — the label picks the draggable band', () => {
    const dual = { ...baseDual(), secondaryValue: 0 };
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, step: 1, dualBand: dual });
    const track = byClass(tree, 'slider-stepper-track')!;

    // Active Brush size: any pointer position drags Brush size — the blue
    // thumb is grabbable from either side of the shared end.
    track.props.onPointerDown({ clientX: 5, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(5);
    track.props.onPointerMove({ clientX: 110, currentTarget: trackTarget(512) });
    expect(dual.onPrimaryChange).toHaveBeenLastCalledWith(110);
    track.props.onPointerUp();
    expect(dual.onSecondaryChange).not.toHaveBeenCalled();

    // Max size selected: its coincident thumb owns the drag from either side.
    const secondaryDual = { ...baseDual(), secondaryValue: 0, active: 'secondary' as const };
    const secondaryTree = renderStepper({
      studioBar: true,
      min: 1,
      max: 512,
      value: 10,
      step: 1,
      dualBand: secondaryDual,
    });
    const secondaryTrack = byClass(secondaryTree, 'slider-stepper-track')!;
    secondaryTrack.props.onPointerDown({ clientX: 110, preventDefault: () => {}, currentTarget: trackTarget(512) });
    expect(secondaryDual.onSecondaryChange).toHaveBeenLastCalledWith(100);
    expect(secondaryDual.onPrimaryChange).not.toHaveBeenCalled();
    secondaryTrack.props.onPointerUp();
    expect(secondaryDual.onSecondaryCommit).toHaveBeenCalledWith(100);
  });

  it('the Brush size / Max size labels select their band — only the selected label is white', () => {
    const dual = baseDual();
    const tree = renderStepper({ studioBar: true, min: 1, max: 512, value: 10, dualBand: dual });
    const primaryLabel = byTestId(tree, 'slider-stepper-label-primary')!;
    const secondaryLabel = byTestId(tree, 'slider-stepper-label-secondary')!;
    expect(primaryLabel.props.children).toBe('Brush size');
    expect(secondaryLabel.props.children).toBe('Max size');
    expect(primaryLabel.props.type).toBe('button');
    expect(String(primaryLabel.props.class).split(/\s+/)).toContain('slider-stepper-label-selectable');
    expect(String(secondaryLabel.props.class).split(/\s+/)).toContain('slider-stepper-label-selectable');
    expect(String(primaryLabel.props.class).split(/\s+/)).toContain('slider-stepper-label-active');
    expect(String(secondaryLabel.props.class).split(/\s+/)).not.toContain('slider-stepper-label-active');
    expect(primaryLabel.props['aria-pressed']).toBe(true);
    expect(secondaryLabel.props['aria-pressed']).toBe(false);

    secondaryLabel.props.onClick();
    expect(dual.onActiveChange).toHaveBeenLastCalledWith('secondary');
    primaryLabel.props.onClick();
    expect(dual.onActiveChange).toHaveBeenLastCalledWith('primary');
  });

  it('± steppers ride the component step law on the active value with dual props', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      studioBar: true,
      min: 1,
      max: 512,
      value: 10,
      step: 1,
      onChange,
      dualBand: baseDual(),
    });
    const plus = byTestId(tree, 'slider-stepper-plus')!;
    (plus.props as any).onPointerDown({
      preventDefault: vi.fn(),
      pointerId: 7,
      currentTarget: { setPointerCapture: vi.fn() },
    });
    expect(onChange).toHaveBeenCalledWith(11);
    (plus.props as any).onPointerUp();
  });

  it('disables both readouts when the control is disabled', () => {
    const tree = renderStepper({
      studioBar: true,
      min: 1,
      max: 512,
      value: 10,
      disabled: true,
      dualBand: baseDual(),
    });
    expect(byTestId(tree, 'slider-stepper-value-primary')!.props.disabled).toBe(true);
    expect(byTestId(tree, 'slider-stepper-value-secondary')!.props.disabled).toBe(true);
    expect(byTestId(tree, 'slider-stepper-label-primary')!.props.disabled).toBe(true);
    expect(byTestId(tree, 'slider-stepper-label-secondary')!.props.disabled).toBe(true);
  });
});

/**
 * 261010-nzu — color-only token migration. Every color slot resolves through a
 * sidebar theme var whose CSS fallback is the exact pre-quick Studio literal,
 * so a surface that does not define the vars (Studio) renders byte-identical
 * colors. Pin the full `var(TOKEN, literal)` string — not just the token name —
 * so a fallback drift is a test failure, not a silent Studio regression.
 */
describe('slider-stepper — theme tokens carry Studio fallbacks (261010-nzu)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  it('bar background is the input-bg var with the pre-quick bar literal as fallback', () => {
    const tree = renderStepper({});
    expect(styleOf(byClass(tree, 'slider-stepper-bar')!).background).toBe(
      'var(--sidebar-input-bg, #4c4e51)',
    );
  });

  it('value box background and border carry the pre-quick translucent Studio literals', () => {
    const tree = renderStepper({});
    const value = byClass(tree, 'slider-stepper-value')!;
    expect(styleOf(value).background).toBe('var(--sidebar-input-bg, rgba(127, 131, 138, 0.18))');
    expect(styleOf(value).border).toBe(
      '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
    );
  });

  it('label color is the text-secondary var with the pre-quick label literal as fallback', () => {
    const tree = renderStepper({});
    expect(styleOf(byClass(tree, 'slider-stepper-label')!).color).toBe(
      'var(--sidebar-text-secondary, #9aa5b1)',
    );
  });

  it('knob background is the slider-thumb var with the pre-quick knob literal as fallback', () => {
    const tree = renderStepper({});
    const knob = byClass(tree, 'slider-stepper-knob')!;
    expect(styleOf(knob).background).toBe('var(--sidebar-slider-thumb, #f1f3f5)');
    // Geometry/chrome pins from the one-box law stay untouched.
    expect(styleOf(knob).outline).toBe('1px solid #ffffff');
    expect(styleOf(knob).boxShadow).toBe('0 1px 3px rgba(0, 0, 0, 0.4)');
  });

  it('track line and progress carry the border-unselected and accent vars', () => {
    const tree = renderStepper({});
    expect(styleOf(byClass(tree, 'slider-stepper-track-line')!).background).toBe(
      'var(--sidebar-border-unselected, #363c47)',
    );
    expect(styleOf(byClass(tree, 'slider-stepper-progress')!).background).toBe(
      'var(--color-accent, #2f67e8)',
    );
  });

  it('value text color stays on the already-themed text-primary var', () => {
    const tree = renderStepper({});
    expect(styleOf(byClass(tree, 'slider-stepper-value')!).color).toBe(
      'var(--sidebar-text-primary, #eceff2)',
    );
  });
});

describe('slider-stepper — commitOnRelease (48-06)', () => {
  function trackOf(tree: AnyVNode): AnyVNode {
    const track = byClass(tree, 'slider-stepper-track');
    expect(track).toBeDefined();
    return track!;
  }

  /** A 100px-wide track starting at x=0 — `clientX` maps straight to a fraction. */
  function trackTarget(width = 100) {
    return {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 22, right: width, bottom: 22 }),
    };
  }

  it('defers the commit to pointerup and emits exactly once', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      value: 0.5,
      min: 0,
      max: 1,
      step: 0.01,
      commitOnRelease: true,
      onChange,
      ariaLabel: 'Opacity',
    });
    const track = trackOf(tree);

    // A drag on the track never commits while the pointer is down.
    track.props.onPointerDown({
      clientX: 80,
      preventDefault: () => {},
      currentTarget: trackTarget(),
    });
    expect(onChange).not.toHaveBeenCalled();

    track.props.onPointerUp();
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0][0]).toBeGreaterThan(0.5);
  });

  it('without commitOnRelease the track commits on every move', () => {
    const onChange = vi.fn();
    const tree = renderStepper({
      value: 0,
      min: 0,
      max: 100,
      step: 1,
      onChange,
      ariaLabel: 'Shape detail',
    });
    const track = trackOf(tree);
    track.props.onPointerDown({
      clientX: 40,
      preventDefault: () => {},
      currentTarget: trackTarget(),
    });
    track.props.onPointerMove({ clientX: 40, currentTarget: trackTarget() });
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0]).toBe(40);
    track.props.onPointerUp();
  });
});

/**
 * quick 261105-sk3 — the live `commitOnInput` opt-in.
 *
 * Default OFF keeps today's blur/Enter-only contract (no `onInput` prop at
 * all). Opted in, every keystroke emits through the same `commitStepperInput`
 * law as blur, while the raw text keeps ownership of the box until
 * blur/Enter/Escape runs the authoritative rewrite.
 */
describe('slider-stepper — commitOnInput live commit (261105-sk3)', () => {
  function valueOf(tree: AnyVNode): AnyVNode {
    const value = byClass(tree, 'slider-stepper-value');
    expect(value, 'value readout').toBeDefined();
    return value!;
  }

  it('defaults off — no onInput handler and value is exactly the display', () => {
    const tree = renderStepper({ value: 13 });
    const value = valueOf(tree);
    expect(value.props.onInput).toBeUndefined();
    expect(value.props.value).toBe('13');
  });

  it('emits on every keystroke through the shared commit law and never rewrites the element text', () => {
    const onChange = vi.fn();
    const tree = renderStepper({ value: 3, min: 1, max: 24, step: 1, commitOnInput: true, onChange, ariaLabel: 'Frames' });
    const value = valueOf(tree);
    expect(typeof value.props.onInput).toBe('function');

    const first = { value: '1' };
    value.props.onInput({ currentTarget: first });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(first.value).toBe('1');

    const second = { value: '12' };
    value.props.onInput({ currentTarget: second });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(12);
    expect(second.value).toBe('12');
  });

  it('keeps the raw draft across a clamp re-render, then blur rewrites the formatted value and clears it', () => {
    const onChange = vi.fn();
    const first = renderStepper({ value: 5, min: 1, max: 10, step: 1, commitOnInput: true, onChange, ariaLabel: 'Frames' });
    valueOf(first).props.onInput({ currentTarget: { value: '99' } });
    expect(onChange).toHaveBeenCalledWith(10);

    // The parent applied 10; the controlled display would say "10", but the
    // draft owns the box while typing.
    const second = renderStepper({ value: 10, min: 1, max: 10, step: 1, commitOnInput: true, onChange, ariaLabel: 'Frames' });
    const reRendered = valueOf(second);
    expect(reRendered.props.value).toBe('99');

    const element = { value: '99' };
    reRendered.props.onBlur({ currentTarget: element });
    expect(element.value).toBe('10');
    expect(onChange).toHaveBeenCalledTimes(1);

    const third = renderStepper({ value: 10, min: 1, max: 10, step: 1, commitOnInput: true, onChange, ariaLabel: 'Frames' });
    expect(valueOf(third).props.value).toBe('10');
  });

  it('emits nothing for empty or unparseable text and keeps the raw text across a re-render', () => {
    const onChange = vi.fn();
    const first = renderStepper({ value: 7, min: 1, max: 24, commitOnInput: true, onChange });
    valueOf(first).props.onInput({ currentTarget: { value: '' } });
    expect(onChange).not.toHaveBeenCalled();

    const second = renderStepper({ value: 7, min: 1, max: 24, commitOnInput: true, onChange });
    const reRendered = valueOf(second);
    expect(reRendered.props.value).toBe('');

    reRendered.props.onInput({ currentTarget: { value: 'abc' } });
    expect(onChange).not.toHaveBeenCalled();

    const third = renderStepper({ value: 7, min: 1, max: 24, commitOnInput: true, onChange });
    expect(valueOf(third).props.value).toBe('abc');
  });

  it('keeps the clamp, step-grid and EU-comma law on the live path', () => {
    const clampedMin = vi.fn();
    const minTree = renderStepper({ value: 5, min: 1, max: 24, step: 1, commitOnInput: true, onChange: clampedMin });
    valueOf(minTree).props.onInput({ currentTarget: { value: '0' } });
    expect(clampedMin).toHaveBeenCalledWith(1);

    const comma = vi.fn();
    const commaTree = renderStepper({ value: 1, min: 0, max: 24, step: 1, commitOnInput: true, onChange: comma });
    valueOf(commaTree).props.onInput({ currentTarget: { value: '2,5' } });
    expect(comma).toHaveBeenCalledWith(3);

    const clampedMax = vi.fn();
    const maxTree = renderStepper({ value: 1, min: 1, max: 24, step: 1, commitOnInput: true, onChange: clampedMax });
    valueOf(maxTree).props.onInput({ currentTarget: { value: '999' } });
    expect(clampedMax).toHaveBeenCalledWith(24);
  });

  it('never emits when the parsed value equals the current value; mixed still bypasses the guard', () => {
    const same = vi.fn();
    const sameTree = renderStepper({ value: 12, min: 1, max: 24, step: 1, commitOnInput: true, onChange: same });
    valueOf(sameTree).props.onInput({ currentTarget: { value: '12' } });
    expect(same).not.toHaveBeenCalled();

    const mixedChange = vi.fn();
    const mixedTree = renderStepper({ value: 12, min: 1, max: 24, step: 1, commitOnInput: true, mixed: true, onChange: mixedChange });
    valueOf(mixedTree).props.onInput({ currentTarget: { value: '12' } });
    expect(mixedChange).toHaveBeenCalledWith(12);
  });

  it('Escape restores the display text and clears the draft', () => {
    const onChange = vi.fn();
    const first = renderStepper({ value: 6, min: 1, max: 24, commitOnInput: true, onChange });
    valueOf(first).props.onInput({ currentTarget: { value: '99' } });

    const second = renderStepper({ value: 24, min: 1, max: 24, commitOnInput: true, onChange });
    const input = valueOf(second);
    expect(input.props.value).toBe('99');

    const target = { value: '99', blur: vi.fn() };
    input.props.onKeyDown({ key: 'Escape', currentTarget: target });
    expect(target.value).toBe('24');
    expect(target.blur).toHaveBeenCalled();

    const third = renderStepper({ value: 24, min: 1, max: 24, commitOnInput: true, onChange });
    expect(valueOf(third).props.value).toBe('24');
  });
});

/**
 * quick 261111-tul — the gesture commit boundary.
 *
 * `onChange` is a continuous value stream; `onCommit` fires exactly once per
 * gesture at its release boundary (typed blur/Enter, track pointerup/cancel,
 * ± press end, keyboard activation) and carries the value the gesture reached
 * — never the possibly-stale `value` prop. It fires even when that value
 * equals `value`, and stays silent for Escape, disabled controls, preset ends
 * and gestures that computed no value.
 */
describe('slider-stepper — onCommit gesture boundary (261111-tul)', () => {
  function valueOf(tree: AnyVNode): AnyVNode {
    const value = byClass(tree, 'slider-stepper-value');
    expect(value, 'value readout').toBeDefined();
    return value!;
  }

  function trackOf(tree: AnyVNode): AnyVNode {
    const track = byClass(tree, 'slider-stepper-track');
    expect(track).toBeDefined();
    return track!;
  }

  /** A 100px-wide track starting at x=0 — `clientX` maps straight to a fraction. */
  function trackTarget(width = 100) {
    return {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 22, right: width, bottom: 22 }),
    };
  }

  function plusOf(tree: AnyVNode): AnyVNode {
    const plus = findAll(tree, (vnode) => vnode.props?.['data-testid'] === 'slider-stepper-plus')[0];
    expect(plus, 'plus cell').toBeDefined();
    return plus!;
  }

  /** Pointer press on a stepper cell — the − / + path (NumericStepper D-24). */
  function pointerDown(target: AnyVNode, pointerId = 7): void {
    (target.props as any).onPointerDown({
      preventDefault: vi.fn(),
      pointerId,
      currentTarget: { setPointerCapture: vi.fn() },
    });
  }

  function pointerUp(target: AnyVNode): void {
    (target.props as any).onPointerUp();
  }

  it('a typed blur commits exactly once with the parsed value', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });

    const element = { value: '21' };
    valueOf(tree).props.onBlur({ currentTarget: element });

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(21);
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(21);
    expect(element.value).toBe('21');
  });

  it('Enter commits once and its blur adds nothing; a second gesture commits again', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const value = valueOf(tree);

    const element = { value: '21', blur: vi.fn() };
    value.props.onKeyDown({ key: 'Enter', currentTarget: element });
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(21);
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(21);
    expect(element.blur).toHaveBeenCalled();

    // The blur Enter triggers still runs the shipped double parse — only the
    // commit is deduped.
    value.props.onBlur({ currentTarget: element });
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(21);

    // The suppression is consumed per gesture, never sticky.
    value.props.onKeyDown({ key: 'Enter', currentTarget: element });
    value.props.onBlur({ currentTarget: element });
    expect(onCommit).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('Escape commits nothing — not even the blur it triggers', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const value = valueOf(tree);

    const element = { value: '99', blur: vi.fn() };
    value.props.onKeyDown({ key: 'Escape', currentTarget: element });
    expect(element.value).toBe('13');

    value.props.onBlur({ currentTarget: element });
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('an unparseable entry commits the displayed value', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });

    const element = { value: 'abc' };
    valueOf(tree).props.onBlur({ currentTarget: element });

    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(13);
    expect(element.value).toBe('13');
  });

  it('a typed value equal to the prop commits while onChange keeps its equality guard', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });

    valueOf(tree).props.onBlur({ currentTarget: { value: '13' } });

    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(13);
  });

  it('a track drag emits onChange continuously and commits once at release with the gesture value', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const track = trackOf(tree);

    track.props.onPointerDown({ clientX: 20, preventDefault: () => {}, currentTarget: trackTarget() });
    track.props.onPointerMove({ clientX: 40, currentTarget: trackTarget() });
    expect(onChange).toHaveBeenNthCalledWith(1, 20);
    expect(onChange).toHaveBeenNthCalledWith(2, 40);
    expect(onCommit).not.toHaveBeenCalled();

    // The commit carries 40 — neither the stale prop (13) nor the first move (20).
    track.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(40);
  });

  it('commitOnRelease keeps its draft and commits the same value at release', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({
      value: 0.5,
      min: 0,
      max: 1,
      step: 0.01,
      commitOnRelease: true,
      onChange,
      onCommit,
    });
    const track = trackOf(tree);

    track.props.onPointerDown({ clientX: 80, preventDefault: () => {}, currentTarget: trackTarget() });
    track.props.onPointerMove({ clientX: 60, currentTarget: trackTarget() });
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();

    track.props.onPointerUp();
    expect(onChange).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit.mock.calls[0][0]).toBe(onChange.mock.calls[0][0]);
  });

  it('a cancelled drag commits the value it reached; a late release adds nothing', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const track = trackOf(tree);

    track.props.onPointerDown({ clientX: 30, preventDefault: () => {}, currentTarget: trackTarget() });
    expect(onChange).toHaveBeenCalledWith(30);
    expect(onCommit).not.toHaveBeenCalled();

    track.props.onPointerCancel();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(30);

    track.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it('an equal-value release commits; a gesture that computed no value does not', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 40, min: 0, max: 100, step: 1, onChange, onCommit });
    const track = trackOf(tree);

    track.props.onPointerDown({ clientX: 40, preventDefault: () => {}, currentTarget: trackTarget() });
    expect(onChange).not.toHaveBeenCalled();
    track.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(40);

    const emptyChange = vi.fn();
    const emptyCommit = vi.fn();
    const emptyTree = renderStepper({
      value: 40,
      min: 0,
      max: 100,
      step: 1,
      onChange: emptyChange,
      onCommit: emptyCommit,
    });
    const emptyTrack = trackOf(emptyTree);
    // A zero-width track maps no value at all.
    emptyTrack.props.onPointerDown({ clientX: 40, preventDefault: () => {}, currentTarget: trackTarget(0) });
    emptyTrack.props.onPointerUp();
    expect(emptyCommit).not.toHaveBeenCalled();
  });

  it('one ± press commits once at release; the follow-on leave adds nothing', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const plus = plusOf(tree);

    pointerDown(plus);
    expect(onChange).toHaveBeenCalledWith(14);
    expect(onCommit).not.toHaveBeenCalled();

    pointerUp(plus);
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(14);

    // pointerleave shares the same press-end handler — the ref was consumed.
    plus.props.onPointerLeave();
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it('keyboard activation commits after its step; a real click does not double', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });

    plusOf(tree).props.onClick({ detail: 0 });
    expect(onChange).toHaveBeenCalledWith(14);
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(14);

    // A real mouse click belongs to the pointer path — this handler ignores it.
    const clickChange = vi.fn();
    const clickCommit = vi.fn();
    const clickTree = renderStepper({
      value: 13,
      min: 0,
      max: 100,
      step: 1,
      onChange: clickChange,
      onCommit: clickCommit,
    });
    plusOf(clickTree).props.onClick({ detail: 1 });
    expect(clickChange).not.toHaveBeenCalled();
    expect(clickCommit).not.toHaveBeenCalled();
  });

  it('hold-to-repeat commits once at release, not on the repeat ticks', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    vi.useFakeTimers();
    try {
      const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
      const plus = plusOf(tree);

      pointerDown(plus);
      vi.advanceTimersByTime(NUMERIC_STEPPER_REPEAT_DELAY_MS + NUMERIC_STEPPER_REPEAT_INTERVAL_MS * 3);
      expect(onChange.mock.calls.length).toBeGreaterThan(1);
      expect(onCommit).not.toHaveBeenCalled();

      pointerUp(plus);
      expect(onCommit).toHaveBeenCalledOnce();
      expect(onCommit).toHaveBeenCalledWith(14);

      const settledChanges = onChange.mock.calls.length;
      vi.advanceTimersByTime(NUMERIC_STEPPER_REPEAT_INTERVAL_MS * 10);
      expect(onChange.mock.calls.length).toBe(settledChanges);
      expect(onCommit).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it('disabled controls and preset-list ends never commit', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, disabled: true, onChange, onCommit });
    const plus = plusOf(tree);
    pointerDown(plus);
    pointerUp(plus);
    plus.props.onClick({ detail: 0 });
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();

    const presetChange = vi.fn();
    const presetCommit = vi.fn();
    const presetTree = renderStepper({
      value: 24,
      presets: [12, 24],
      onChange: presetChange,
      onCommit: presetCommit,
    });
    const presetPlus = plusOf(presetTree);
    expect(presetPlus.props.disabled).toBe(true);
    pointerDown(presetPlus);
    pointerUp(presetPlus);
    presetPlus.props.onClick({ detail: 0 });
    expect(presetChange).not.toHaveBeenCalled();
    expect(presetCommit).not.toHaveBeenCalled();
  });

  it('a cancelled press commits the value it reached', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 13, min: 0, max: 100, step: 1, onChange, onCommit });
    const plus = plusOf(tree);

    pointerDown(plus);
    plus.props.onPointerCancel();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(14);

    pointerUp(plus);
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it('a step that lands on the current value still commits', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ value: 80, min: 1, max: 80, step: 1, onChange, onCommit });
    const plus = plusOf(tree);

    pointerDown(plus);
    // Clamped to 80, so the onChange equality guard holds...
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();

    // ...but the gesture still reached 80 and commits it at release.
    pointerUp(plus);
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(80);
  });
});

// 261127 (artist's ruling): focusing the readout selects its whole text, so a
// new value can be typed directly without selecting or clearing first.
describe('slider-stepper — value focus', () => {
  it('selects the whole readout on focus so typing replaces it', () => {
    const select = vi.fn();
    const onFocus = vi.fn();
    const tree = renderStepper({ onFocus });
    const value = byClass(tree, 'slider-stepper-value') as AnyVNode;
    (value.props as any).onFocus({ currentTarget: { select } });
    expect(select).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});

/**
 * quick 261231-lng — the Studio slider themes (SPEC §1-§3). `theme="led-ladder"`
 * renders the label row + LED counter + 22 px +/- cells + segmented strip
 * (single band = amber ladder; dualBand = blue Brush size + yellow Max size,
 * caret on the active band). Themed nodes carry ONLY `slider-stepper-themed*`
 * class tokens; `theme` absent stays the legacy tree.
 */
describe('slider-stepper — led-ladder theme (quick 261231-lng)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  function tokensOf(vnode: AnyVNode): string[] {
    return String(vnode.props?.class ?? '')
      .split(/\s+/)
      .filter(Boolean);
  }

  function byTestId(tree: AnyVNode, testId: string): AnyVNode | undefined {
    return findAll(tree, (vnode) => typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId)[0];
  }

  function segmentsOf(tree: AnyVNode): AnyVNode[] {
    return findAll(
      tree,
      (vnode) => typeof vnode.type !== 'function' && tokensOf(vnode).includes('slider-stepper-themed-segment'),
    );
  }

  /** Invoke the strip's ref callback with a fake rail element — Preact stores host-element refs on `vnode.ref`. */
  function measureRail(strip: AnyVNode, width: number) {
    const assign = (strip.ref ?? strip.props?.ref) as ((element: unknown) => void) | undefined;
    expect(assign).toBeTypeOf('function');
    assign!({ getBoundingClientRect: () => ({ width }) });
  }

  function baseDual() {
    return {
      primaryValue: 100,
      primaryMin: 1,
      primaryMax: 512,
      secondaryValue: 50,
      secondaryMin: 0,
      secondaryMax: 500,
      active: 'primary' as const,
      onActiveChange: vi.fn(),
      primaryLabel: 'Brush size',
      secondaryLabel: 'Max size',
      onPrimaryChange: vi.fn(),
      onPrimaryCommit: vi.fn(),
      onSecondaryChange: vi.fn(),
      onSecondaryCommit: vi.fn(),
    };
  }

  const SINGLE = {
    theme: 'led-ladder' as const,
    label: 'Opacity',
    ariaLabel: 'Opacity',
    value: 20,
    min: 0,
    max: 100,
    step: 1,
  };

  it('renders the label row (label + LED counter), the -/+ cells and the segmented strip', () => {
    const onChange = vi.fn();
    const tree = renderStepper({ ...SINGLE, onChange });

    expect(tokensOf(tree)).toEqual(
      expect.arrayContaining(['slider-stepper', 'slider-stepper-themed', 'slider-stepper-themed-led-ladder']),
    );
    expect(tree.props['data-testid']).toBe('slider-stepper');

    expect(byClass(tree, 'slider-stepper-themed-label-row')).toBeDefined();
    expect(byClass(tree, 'slider-stepper-themed-label')!.props.children).toBe('Opacity');

    const counter = byTestId(tree, 'slider-stepper-value')!;
    expect(tokensOf(counter)).toContain('slider-stepper-themed-value');
    expect(counter.props['aria-label']).toBe('Opacity');
    expect(counter.props.value).toBe('20');
    // The counter commits through the shared commit law (blur).
    const counterEl = { value: '30', blur: vi.fn(), select: vi.fn() };
    counter.props.onBlur({ currentTarget: counterEl });
    expect(onChange).toHaveBeenCalledWith(30);
    expect(counterEl.value).toBe('30');

    const barRow = byClass(tree, 'slider-stepper-themed-bar-row')!;
    const barChildren = barRow.props.children as AnyVNode[];
    expect(barChildren.map((child) => child.props['data-testid'])).toEqual([
      'slider-stepper-minus',
      'slider-stepper-track',
      'slider-stepper-plus',
    ]);
    const minus = byTestId(tree, 'slider-stepper-minus')!;
    expect(tokensOf(minus)).toEqual(
      expect.arrayContaining(['slider-stepper-themed-cell', 'slider-stepper-themed-cell-minus']),
    );
    expect(minus.props['aria-label']).toBe('Decrease Opacity');
    const plus = byTestId(tree, 'slider-stepper-plus')!;
    expect(tokensOf(plus)).toEqual(
      expect.arrayContaining(['slider-stepper-themed-cell', 'slider-stepper-themed-cell-plus']),
    );

    const strip = byTestId(tree, 'slider-stepper-track')!;
    expect(tokensOf(strip)).toContain('slider-stepper-themed-bar');
    // Before the rail is measured no segment and no caret render.
    expect(segmentsOf(tree)).toHaveLength(0);
    expect(byClass(tree, 'slider-stepper-themed-caret')).toBeUndefined();
  });

  it('measures the rail: 31 segments at 248 px, all lit at 100, caret at the end', () => {
    let tree = renderStepper({ ...SINGLE, value: 100 });
    measureRail(byTestId(tree, 'slider-stepper-track')!, 248);
    tree = renderStepper({ ...SINGLE, value: 100 });

    // n = max(8, round(248 / 8)) = 31; segW = (248 - 6 - 2 * 30) / 31.
    const segments = segmentsOf(tree);
    expect(segments).toHaveLength(31);
    expect(styleOf(segments[0]).width).toBeCloseTo(182 / 31, 10);
    expect(styleOf(segments[1]).left).toBeCloseTo(3 + 182 / 31 + 2, 10);
    expect(segments.slice(0, 30).every((segment) => styleOf(segment).background === '#f5a623')).toBe(true);
    expect(styleOf(segments[30]).background).toBe('#ffd166');
    // caret left = clamp(3 + (248 - 6) * 1 - 1, 2, 245) = 244.
    expect(styleOf(byClass(tree, 'slider-stepper-themed-caret')!).left).toBe('244px');
  });

  it('pins an out-of-range value at the strip ends', () => {
    const over = { ...SINGLE, value: 150, allowOutOfRangeEntry: true };
    let tree = renderStepper(over);
    measureRail(byTestId(tree, 'slider-stepper-track')!, 376);
    tree = renderStepper(over);

    // n = max(8, round(376 / 8)) = 47; shownFraction clamps to 1 -> caret at 3 + 370 - 1 = 372.
    expect(segmentsOf(tree)).toHaveLength(47);
    expect(segmentsOf(tree).every((segment) => styleOf(segment).background !== '#2a2e33')).toBe(true);
    expect(styleOf(byClass(tree, 'slider-stepper-themed-caret')!).left).toBe('372px');

    // Below the floor the fraction clamps to 0: caret at the clamp floor 2, nothing lit.
    tree = renderStepper({ ...over, value: -20 });
    expect(styleOf(byClass(tree, 'slider-stepper-themed-caret')!).left).toBe('2px');
    expect(styleOf(segmentsOf(tree)[0]).background).toBe('#2a2e33');
  });

  it('mixed neutralizes: no segments, no caret, mixed display on the counter', () => {
    const props = { ...SINGLE, value: 12, mixed: true };
    let tree = renderStepper(props);
    measureRail(byTestId(tree, 'slider-stepper-track')!, 248);
    tree = renderStepper(props);

    expect(segmentsOf(tree)).toHaveLength(0);
    expect(byClass(tree, 'slider-stepper-themed-caret')).toBeUndefined();
    const counter = byTestId(tree, 'slider-stepper-value')!;
    expect(counter.props.value).toBe('Mixed');
    expect(styleOf(counter).fontStyle).toBe('italic');
    expect(styleOf(counter).color).toBe('#ef4444');
    expect(tokensOf(tree)).toContain('slider-stepper-mixed');
  });

  it('dualBand renders in led-ladder only: blue Brush size, yellow Max size, caret on the active band', () => {
    const dual = baseDual();
    const props = {
      theme: 'led-ladder' as const,
      label: 'Brush size',
      ariaLabel: 'Brush size',
      value: 100,
      min: 1,
      max: 512,
      step: 1,
      dualBand: dual,
    };
    let tree = renderStepper(props);
    measureRail(byTestId(tree, 'slider-stepper-track')!, 376);
    tree = renderStepper(props);

    // n = max(8, round(376 / 8)) = 47.
    const segments = segmentsOf(tree);
    expect(segments).toHaveLength(47);
    // round(100 / 512 * 47) = 9 blue: 0..7 #3289cc, 8 (last) #5fb2ea.
    expect(segments.slice(0, 8).every((segment) => styleOf(segment).background === '#3289cc')).toBe(true);
    expect(styleOf(segments[8]).background).toBe('#5fb2ea');
    // round(150 / 512 * 47) = 14: 9..12 #fbbf24, 13 (last) #ffd166, unlit from 14.
    expect(segments.slice(9, 13).every((segment) => styleOf(segment).background === '#fbbf24')).toBe(true);
    expect(styleOf(segments[13]).background).toBe('#ffd166');
    expect(segments.slice(14).every((segment) => styleOf(segment).background === '#2a2e33')).toBe(true);

    // Caret on the active (primary) band: 3 + 370 * (100 / 512) - 1 = 74.265625.
    expect(styleOf(byClass(tree, 'slider-stepper-themed-caret')!).left).toBe('74.265625px');

    const primaryLabel = byTestId(tree, 'slider-stepper-label-primary')!;
    const secondaryLabel = byTestId(tree, 'slider-stepper-label-secondary')!;
    expect(primaryLabel.props.children).toBe('Brush size');
    expect(secondaryLabel.props.children).toBe('Max size');
    expect(tokensOf(primaryLabel)).toEqual(
      expect.arrayContaining(['slider-stepper-themed-label-selectable', 'slider-stepper-themed-label-active']),
    );
    expect(tokensOf(secondaryLabel)).toEqual(
      expect.arrayContaining(['slider-stepper-themed-label-selectable', 'slider-stepper-themed-label-inactive']),
    );
    expect(primaryLabel.props['aria-pressed']).toBe(true);
    expect(secondaryLabel.props['aria-pressed']).toBe(false);
    expect(styleOf(primaryLabel).color).toBe('#ffffff');
    expect(styleOf(secondaryLabel).color).toBe('#8f99a3');

    const primaryValue = byTestId(tree, 'slider-stepper-value-primary')!;
    const secondaryValue = byTestId(tree, 'slider-stepper-value-secondary')!;
    expect(primaryValue.props.value).toBe('100');
    expect(primaryValue.props['aria-label']).toBe('Brush size');
    expect(secondaryValue.props.value).toBe('50');
    expect(secondaryValue.props['aria-label']).toBe('Max size');
    expect(tokensOf(primaryValue)).toEqual(
      expect.arrayContaining([
        'slider-stepper-themed-value',
        'slider-stepper-themed-value-primary',
        'slider-stepper-themed-value-active',
      ]),
    );
    expect(tokensOf(secondaryValue)).toEqual(
      expect.arrayContaining(['slider-stepper-themed-value', 'slider-stepper-themed-value-secondary']),
    );
    expect(tokensOf(secondaryValue)).not.toContain('slider-stepper-themed-value-active');
    expect(styleOf(primaryValue).border).toBe('1px solid #8a5f18');
    expect(styleOf(secondaryValue).border).toBe('1px solid #2e343a');

    // Secondary active moves the caret to the yellow band's end: 3 + 370 * (150 / 512) - 1 = 110.3984375.
    tree = renderStepper({ ...props, dualBand: { ...baseDual(), active: 'secondary' as const } });
    expect(styleOf(byClass(tree, 'slider-stepper-themed-caret')!).left).toBe('110.3984375px');
    expect(tokensOf(byTestId(tree, 'slider-stepper-label-secondary')!)).toContain('slider-stepper-themed-label-active');
    expect(tokensOf(byTestId(tree, 'slider-stepper-value-secondary')!)).toContain('slider-stepper-themed-value-active');

    // Clicking a label selects that band.
    const clicked = baseDual();
    tree = renderStepper({ ...props, dualBand: clicked });
    byTestId(tree, 'slider-stepper-label-primary')!.props.onClick();
    expect(clicked.onActiveChange).toHaveBeenCalledWith('primary');
    byTestId(tree, 'slider-stepper-label-secondary')!.props.onClick();
    expect(clicked.onActiveChange).toHaveBeenCalledWith('secondary');
  });
});

describe('slider-stepper — rack-knob theme (quick 261231-lng)', () => {
  function styleOf(vnode: AnyVNode): Record<string, unknown> {
    return (vnode.props.style ?? {}) as Record<string, unknown>;
  }

  function tokensOf(vnode: AnyVNode): string[] {
    return String(vnode.props?.class ?? '')
      .split(/\s+/)
      .filter(Boolean);
  }

  function byTestId(tree: AnyVNode, testId: string): AnyVNode | undefined {
    return findAll(tree, (vnode) => typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId)[0];
  }

  function withClass(tree: AnyVNode, token: string): AnyVNode[] {
    return findAll(tree, (vnode) => typeof vnode.type !== 'function' && tokensOf(vnode).includes(token));
  }

  const KNOB = {
    theme: 'rack-knob' as const,
    label: 'Blend',
    ariaLabel: 'Blend',
    value: 0,
    min: 0,
    max: 100,
    step: 1,
  };

  it('renders the 44 px dial (arc ring, ticks, cap, needle), the -/value/+ row and the label', () => {
    const tree = renderStepper(KNOB);

    expect(tokensOf(tree)).toEqual(
      expect.arrayContaining(['slider-stepper', 'slider-stepper-themed', 'slider-stepper-themed-rack-knob']),
    );

    const dial = byTestId(tree, 'slider-stepper-track')!;
    expect(tokensOf(dial)).toContain('slider-stepper-themed-knob-dial');
    const svg = findAll(dial, (vnode) => vnode.type === 'svg')[0]!;
    expect(svg).toBeDefined();
    expect(svg.props.viewBox).toBe('0 0 44 44');

    const arcTrack = withClass(dial, 'slider-stepper-themed-knob-arc-track')[0]!;
    expect(arcTrack.props.stroke).toBe('#2c3036');
    expect(arcTrack.props['stroke-width']).toBe(2.6);
    expect(arcTrack.props.fill).toBe('none');

    // At fraction 0 the amber value arc is absent; 7 scale ticks; the cap; the needle.
    expect(withClass(dial, 'slider-stepper-themed-knob-arc-value')).toHaveLength(0);
    expect(withClass(dial, 'slider-stepper-themed-knob-tick')).toHaveLength(7);

    const cap = withClass(dial, 'slider-stepper-themed-knob-cap')[0]!;
    expect(cap.type).toBe('circle');
    expect(cap.props.cx).toBe(22);
    expect(cap.props.cy).toBe(22);
    expect(cap.props.r).toBe(13.5);
    expect(cap.props.fill).toBe('url(#slider-stepper-knob-cap)');
    expect(cap.props.stroke).toBe('#5c636a');

    const gradient = findAll(dial, (vnode) => vnode.type === 'radialGradient')[0]!;
    expect(gradient.props.id).toBe('slider-stepper-knob-cap');
    const stops = findAll(gradient, (vnode) => vnode.type === 'stop');
    expect(stops.map((stop) => stop.props['stop-color'])).toEqual(['#565d65', '#2e3338', '#1d2124']);
    expect(stops.map((stop) => stop.props.offset)).toEqual([0, 0.55, 1]);

    const needle = withClass(dial, 'slider-stepper-themed-knob-needle')[0]!;
    expect(needle.props.stroke).toBe('#f2f6fa');
    expect(String(needle.props.d).startsWith('M 22 22 L ')).toBe(true);

    // Value row: minus glyph, editable input, plus glyph.
    const row = byClass(tree, 'slider-stepper-themed-knob-row')!;
    const rowChildren = row.props.children as AnyVNode[];
    expect(rowChildren.map((child) => child.props['data-testid'])).toEqual([
      'slider-stepper-minus',
      'slider-stepper-value',
      'slider-stepper-plus',
    ]);
    expect(tokensOf(rowChildren[0])).toContain('slider-stepper-themed-knob-step');
    expect(rowChildren[0].props.children).toBe('-');
    expect(tokensOf(rowChildren[1])).toContain('slider-stepper-themed-knob-value');
    expect(rowChildren[1].props['aria-label']).toBe('Blend');
    expect(rowChildren[1].props.value).toBe('0');
    expect(tokensOf(rowChildren[2])).toContain('slider-stepper-themed-knob-step');
    expect(rowChildren[2].props.children).toBe('+');

    const label = byClass(tree, 'slider-stepper-themed-knob-label')!;
    expect(label.props.children).toBe('Blend');
    // UAT round 1 (artist): label sits on top, white, 1 px larger; number #bdbdbd.
    expect(styleOf(label).fontSize).toBe('10.5px');
    expect(styleOf(label).fontWeight).toBe(500);
    expect(styleOf(label).color).toBe('#ffffff');
    expect(styleOf(rowChildren[1]).color).toBe('#bdbdbd');
    const rootChildren = tree.props.children as AnyVNode[];
    expect(tokensOf(rootChildren[0])).toContain('slider-stepper-themed-knob-label');
    expect(tokensOf(rootChildren[1])).toContain('slider-stepper-themed-knob-dial');

    // No legacy class tokens anywhere in the themed tree.
    expect(byClass(tree, 'slider-stepper-bar')).toBeUndefined();
    expect(withClass(tree, 'slider-stepper-cell')).toHaveLength(0);
    expect(withClass(tree, 'slider-stepper-value')).toHaveLength(0);
  });

  it('renders the amber value arc and swings the needle with the value', () => {
    const tree = renderStepper({ ...KNOB, value: 50 });
    const dial = byTestId(tree, 'slider-stepper-track')!;

    const arcValue = withClass(dial, 'slider-stepper-themed-knob-arc-value')[0]!;
    expect(arcValue).toBeDefined();
    expect(arcValue.props.stroke).toBe('#f5a623');
    expect(arcValue.props.fill).toBe('none');
    expect(arcValue.props['stroke-width']).toBe(2.6);

    // 225 - 270 * 0.5 = 90 deg: straight up from the centre to r 12.5.
    const needle = withClass(dial, 'slider-stepper-themed-knob-needle')[0]!;
    const match = /^M 22 22 L ([0-9.eE+-]+) ([0-9.eE+-]+)$/.exec(String(needle.props.d));
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBeCloseTo(22, 4);
    expect(Number(match![2])).toBeCloseTo(9.5, 4);
  });

  it('grabs by absolute angle: pointerdown jumps to the angle, move follows, one commit at release', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ ...KNOB, onChange, onCommit });
    const dial = byTestId(tree, 'slider-stepper-track')!;
    const dialTarget = {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 44, height: 44, right: 44, bottom: 44 }),
    };

    // (22, 6): dx 0, dy -16 -> theta 90 deg -> fraction 0.5 -> 50.
    dial.props.onPointerDown({
      clientX: 22,
      clientY: 6,
      pointerId: 3,
      preventDefault: () => {},
      currentTarget: dialTarget,
    });
    expect(onChange).toHaveBeenLastCalledWith(50);
    // (38, 22): dx 16, dy 0 -> theta 0 -> 5/6 -> 83.33 -> step 1 -> 83.
    dial.props.onPointerMove({ clientX: 38, clientY: 22, currentTarget: dialTarget });
    expect(onChange).toHaveBeenLastCalledWith(83);
    dial.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledWith(83);

    // UAT round 3: the centre is the cap's relative-drag zone — a tap with no
    // movement still emits nothing.
    onChange.mockClear();
    onCommit.mockClear();
    dial.props.onPointerDown({
      clientX: 22,
      clientY: 22,
      pointerId: 4,
      preventDefault: () => {},
      currentTarget: dialTarget,
    });
    dial.props.onPointerUp();
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('a press on the central cap drags relatively from the pre-press value; the ring stays absolute', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const tree = renderStepper({ ...KNOB, value: 50, onChange, onCommit });
    const dial = byTestId(tree, 'slider-stepper-track')!;
    const dialTarget = {
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 44, height: 44, right: 44, bottom: 44 }),
    };

    // Press inside the cap circle ((24,25): dx 2, dy 3 -> hypot ~3.6 <= 14):
    // no immediate emit — the drag starts from the pre-press 50.
    dial.props.onPointerDown({
      clientX: 24,
      clientY: 25,
      pointerId: 5,
      preventDefault: () => {},
      currentTarget: dialTarget,
    });
    expect(onChange).not.toHaveBeenCalled();
    // dx 12 -> 0.5 + 12/120 = 0.6 -> 60.
    dial.props.onPointerMove({ clientX: 36, clientY: 25, currentTarget: dialTarget });
    expect(onChange).toHaveBeenLastCalledWith(60);
    // Back at the press x -> the pre-press value again (relative, never drifting);
    // the equal-value guard keeps the prop value from re-emitting.
    dial.props.onPointerMove({ clientX: 24, clientY: 25, currentTarget: dialTarget });
    expect(onChange).toHaveBeenCalledTimes(1);
    // Left of the press: 0.5 - 60/120 = 0 -> 0.
    dial.props.onPointerMove({ clientX: -36, clientY: 25, currentTarget: dialTarget });
    expect(onChange).toHaveBeenLastCalledWith(0);
    // Past the range end: clamped to the track end (fraction 1 -> 100).
    dial.props.onPointerMove({ clientX: 24 + 120, clientY: 25, currentTarget: dialTarget });
    expect(onChange).toHaveBeenLastCalledWith(100);
    dial.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledWith(100);

    // A press on the ring ((38,22): hypot 16 > 14) stays absolute: jump to the angle.
    onChange.mockClear();
    onCommit.mockClear();
    dial.props.onPointerDown({
      clientX: 38,
      clientY: 22,
      pointerId: 6,
      preventDefault: () => {},
      currentTarget: dialTarget,
    });
    expect(onChange).toHaveBeenLastCalledWith(83);
    dial.props.onPointerUp();
    expect(onCommit).toHaveBeenCalledWith(83);
  });

  it('a disabled dial never emits', () => {
    const onChange = vi.fn();
    const tree = renderStepper({ ...KNOB, disabled: true, onChange });
    const dial = byTestId(tree, 'slider-stepper-track')!;
    dial.props.onPointerDown({
      clientX: 22,
      clientY: 6,
      pointerId: 3,
      preventDefault: () => {},
      currentTarget: {
        setPointerCapture: () => {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 44, height: 44 }),
      },
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores dualBand with rack-knob — no secondary label or counter (not a call site)', () => {
    const dualBand = {
      primaryValue: 100,
      primaryMin: 1,
      primaryMax: 512,
      secondaryValue: 50,
      secondaryMin: 0,
      secondaryMax: 500,
      active: 'primary' as const,
      onActiveChange: vi.fn(),
      primaryLabel: 'Brush size',
      secondaryLabel: 'Max size',
      onPrimaryChange: vi.fn(),
      onPrimaryCommit: vi.fn(),
      onSecondaryChange: vi.fn(),
      onSecondaryCommit: vi.fn(),
    };
    const tree = renderStepper({ ...KNOB, dualBand });
    expect(byTestId(tree, 'slider-stepper-label-secondary')).toBeUndefined();
    expect(byTestId(tree, 'slider-stepper-value-secondary')).toBeUndefined();
    expect(byClass(tree, 'slider-stepper-themed-knob-dial')).toBeDefined();
  });
});

describe('slider-stepper — themed class-name contract (quick 261231-lng)', () => {
  function tokensOf(vnode: AnyVNode): string[] {
    return String(vnode.props?.class ?? '')
      .split(/\s+/)
      .filter(Boolean);
  }

  function byTestId(tree: AnyVNode, testId: string): AnyVNode | undefined {
    return findAll(tree, (vnode) => typeof vnode.type !== 'function' && vnode.props?.['data-testid'] === testId)[0];
  }

  function measureRail(strip: AnyVNode, width: number) {
    const assign = (strip.ref ?? strip.props?.ref) as ((element: unknown) => void) | undefined;
    assign!({ getBoundingClientRect: () => ({ width }) });
  }

  const LEGACY_TOKENS = [
    'slider-stepper-bar',
    'slider-stepper-bar-studio',
    'slider-stepper-value',
    'slider-stepper-label',
    'slider-stepper-label-selectable',
    'slider-stepper-label-active',
    'slider-stepper-cell',
    'slider-stepper-cell-studio',
    'slider-stepper-value-primary',
    'slider-stepper-value-secondary',
    'slider-stepper-value-active',
  ];

  function legacyHits(tree: AnyVNode): string[] {
    const hits: string[] = [];
    for (const vnode of findAll(tree, () => true)) {
      for (const token of tokensOf(vnode)) {
        if (LEGACY_TOKENS.includes(token)) hits.push(token);
      }
    }
    return hits;
  }

  it('themed trees never emit legacy class tokens; the legacy tree still does', () => {
    const single = {
      theme: 'led-ladder' as const,
      label: 'Opacity',
      ariaLabel: 'Opacity',
      value: 40,
      min: 0,
      max: 100,
      step: 1,
    };
    let tree = renderStepper(single);
    measureRail(byTestId(tree, 'slider-stepper-track')!, 248);
    tree = renderStepper(single);
    expect(legacyHits(tree)).toEqual([]);

    const dual = {
      theme: 'led-ladder' as const,
      label: 'Brush size',
      ariaLabel: 'Brush size',
      value: 100,
      min: 1,
      max: 512,
      step: 1,
      dualBand: {
        primaryValue: 100,
        primaryMin: 1,
        primaryMax: 512,
        secondaryValue: 50,
        secondaryMin: 0,
        secondaryMax: 500,
        active: 'primary' as const,
        onActiveChange: vi.fn(),
        primaryLabel: 'Brush size',
        secondaryLabel: 'Max size',
        onPrimaryChange: vi.fn(),
        onPrimaryCommit: vi.fn(),
        onSecondaryChange: vi.fn(),
        onSecondaryCommit: vi.fn(),
      },
    };
    tree = renderStepper(dual);
    expect(legacyHits(tree)).toEqual([]);

    tree = renderStepper({ theme: 'rack-knob', label: 'Blend', ariaLabel: 'Blend', value: 30, min: 0, max: 100, step: 1 });
    expect(legacyHits(tree)).toEqual([]);

    // The legacy tree (theme absent) still renders the legacy tokens.
    tree = renderStepper({ studioBar: true, value: 10, min: 1, max: 512, step: 1 });
    expect(legacyHits(tree)).toContain('slider-stepper-bar-studio');
  });
});
