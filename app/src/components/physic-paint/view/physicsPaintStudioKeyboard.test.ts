import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  dispatchPhysicsPaintStudioKeyDown,
  findAdjacentRealKeyFrame,
  isPhysicsPaintShortcutTarget,
  type PhysicsPaintStudioKeyboardState,
} from './physicsPaintStudioKeyboard';
import {
  disarmPushTool,
  isPushToolArmed,
  togglePushTool,
} from './physicsPaintPushArmedTool';

interface TestTargetOptions {
  contentEditable?: boolean;
  closestSelectors?: string[];
  /** A real modal (aria-modal="true") is present in the document. */
  modalOpen?: boolean;
  /** The toolbox popover (role="dialog" aria-modal="false") is present. */
  popoverOpen?: boolean;
}

class TestHTMLElement {
  tagName: string;
  isContentEditable: boolean;
  ownerDocument: { querySelector: (selector: string) => Element | null };
  private readonly closestSelectors: Set<string>;

  constructor(tagName: string, options: TestTargetOptions = {}) {
    this.tagName = tagName.toUpperCase();
    this.isContentEditable = options.contentEditable ?? false;
    this.closestSelectors = new Set(options.closestSelectors ?? []);
    this.ownerDocument = {
      querySelector: (selector: string) => {
        if (options.modalOpen && selector === '[aria-modal="true"]') return this as unknown as Element;
        if (options.popoverOpen && selector === '[role="dialog"]') return this as unknown as Element;
        return null;
      },
    };
  }

  closest(selector: string): Element | null {
    const selectors = selector.split(',').map((candidate) => candidate.trim());
    return selectors.some((candidate) => this.closestSelectors.has(candidate))
      ? this as unknown as Element
      : null;
  }
}

function actions() {
  return {
    undo: vi.fn(),
    redo: vi.fn(),
    copyRotoKey: vi.fn(),
    cutRotoKey: vi.fn(),
    pasteRotoKey: vi.fn(),
    deleteRotoKey: vi.fn(),
    deleteBackgroundClip: vi.fn(),
    removeSelectedSound: vi.fn(),
    toggleShortcuts: vi.fn(),
    toggleRotoPlayback: vi.fn(),
    navigateRotoFrame: vi.fn(),
    toggleOnion: vi.fn(),
    adjustOnionCount: vi.fn(),
    selectAdjacentRotoKey: vi.fn(),
    selectAllRotoKeys: vi.fn(),
    collapseRotoSelection: vi.fn(),
    closeToolboxPopover: vi.fn(),
    disarmPushTool: vi.fn(),
    disarmSolo: vi.fn(),
    addTrack: vi.fn(),
    duplicateTrack: vi.fn(),
    selectAquarelleTool: vi.fn(),
    toggleAquarelleSelect: vi.fn(),
    toggleSelectAllAquarelleStrokes: vi.fn(),
    cycleAquarelleSelectFilter: vi.fn(),
    dryAquarelleSheet: vi.fn(),
    toggleAquarelleScriptRecording: vi.fn(),
    clearAquarelleFrame: vi.fn(),
    resetFgBg: vi.fn(),
    // 261030-cnq: the color picker latch.
    toggleAquarellePicker: vi.fn(),
    // 61-08 (D-05): the vector pen latch.
    toggleVectorPen: vi.fn(),
    // 261230-7c0 UAT round 1: bare R cycles normal -> Auto-color -> photo reveal -> Photo spray.
    cycleColorMode: vi.fn(),
  };
}

function eventFor(key: string, target: EventTarget | null = null, overrides: Record<string, unknown> = {}) {
  const preventDefault = vi.fn();
  return {
    event: {
      target,
      preventDefault,
      key,
      repeat: false,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      ...overrides,
    } as unknown as KeyboardEvent,
    preventDefault,
  };
}

function dispatch(
  key: string,
  target: EventTarget | null = null,
  overrides: Record<string, unknown> = {},
  stateOverrides: Partial<PhysicsPaintStudioKeyboardState> = {},
) {
  const handlers = actions();
  const keyboardEvent = eventFor(key, target, overrides);
  dispatchPhysicsPaintStudioKeyDown(
    keyboardEvent.event,
    { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false, ...stateOverrides },
    handlers,
    [{ frame: 1 }, { frame: 3 }, { frame: 7 }],
  );
  return { handlers, preventDefault: keyboardEvent.preventDefault };
}

beforeEach(() => {
  vi.stubGlobal('HTMLElement', TestHTMLElement);
  vi.stubGlobal('Element', TestHTMLElement);
  // Reset the session-only armed-Push module so every test starts disarmed
  // (D-19 — armed state never persists between tests either).
  disarmPushTool();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Physics Paint Roto delete shortcuts', () => {
  it.each(['Backspace', 'Delete'])('dispatches %s exactly once and prevents its browser default once', (key) => {
    const { handlers, preventDefault } = dispatch(key, new TestHTMLElement('canvas') as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('suppresses repeated and modified %s events', (key) => {
    for (const overrides of [
      { repeat: true },
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      const { handlers, preventDefault } = dispatch(key, new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
      expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it.each([
    ['input', new TestHTMLElement('input')],
    ['textarea', new TestHTMLElement('textarea')],
    ['select', new TestHTMLElement('select')],
    ['contenteditable target', new TestHTMLElement('div', { contentEditable: true })],
    ['contenteditable ancestor', new TestHTMLElement('span', { closestSelectors: ['[contenteditable="true"]'] })],
    ['script rename field', new TestHTMLElement('input', { closestSelectors: ['.physics-paint-script-rename'] })],
    ['Play Script count field', new TestHTMLElement('input', { closestSelectors: ['.physics-paint-play-script-count'] })],
    ['open dialog or modal', new TestHTMLElement('div', { modalOpen: true })],
    ['unrelated button', new TestHTMLElement('button', { closestSelectors: ['button'] })],
    ['link', new TestHTMLElement('a', { closestSelectors: ['a[href]'] })],
  ])('protects %s from destructive keyboard deletion', (_name, target) => {
    const { handlers, preventDefault } = dispatch('Backspace', target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it.each([
    'button',
    'checkbox',
    'combobox',
    'link',
    'listbox',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'option',
    'radio',
    'searchbox',
    'slider',
    'spinbutton',
    'switch',
    'tab',
    'textbox',
    'treeitem',
  ])('protects role="%s" controls', (role) => {
    const target = new TestHTMLElement('div', { closestSelectors: [`[role="${role}"]`] });
    const { handlers, preventDefault } = dispatch('Delete', target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it.each([
    ['current Roto cell button', new TestHTMLElement('button', { closestSelectors: ['.physics-paint-roto-cell.current', 'button'] })],
    ['child of current Roto cell button', new TestHTMLElement('span', { closestSelectors: ['.physics-paint-roto-cell.current', 'button'] })],
    ['Studio root', new TestHTMLElement('section')],
    ['canvas', new TestHTMLElement('canvas')],
    ['ordinary timeline target', new TestHTMLElement('div')],
  ])('allows deletion from the %s', (_name, target) => {
    const { handlers, preventDefault } = dispatch('Delete', target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('allows deletion from a selected Key Rail button (%s)', (key) => {
    const target = new TestHTMLElement('button', { closestSelectors: ['.physics-paint-key-rail-target.selected', 'button'] });
    const { handlers, preventDefault } = dispatch(key, target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('allows deletion from a selected Motion/Static Rail button (%s)', (key) => {
    const target = new TestHTMLElement('button', { closestSelectors: ['.physics-paint-loop-clip-rail-target.selected', 'button'] });
    const { handlers, preventDefault } = dispatch(key, target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('protects an unselected Key Rail button from deletion (%s)', (key) => {
    const target = new TestHTMLElement('button', { closestSelectors: ['.physics-paint-key-rail-target', 'button'] });
    const { handlers, preventDefault } = dispatch(key, target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('does not prevent deletion when no delete action is installed', () => {
    const handlers = actions();
    const { deleteRotoKey: _deleteRotoKey, ...handlersWithoutDelete } = handlers;
    const keyboardEvent = eventFor('Delete', new TestHTMLElement('canvas') as unknown as EventTarget);

    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlersWithoutDelete,
      [],
    );

    expect(keyboardEvent.preventDefault).not.toHaveBeenCalled();
  });
});

describe('Physics Paint toolbox popover shortcut routing (43.5-02)', () => {
  it('routes Delete from a selected key while the non-modal popover is open', () => {
    const target = new TestHTMLElement('button', {
      closestSelectors: ['.physics-paint-roto-cell.current', 'button'],
      popoverOpen: true,
    });
    const { handlers, preventDefault } = dispatch(
      'Delete',
      target as unknown as EventTarget,
      {},
      { toolboxPopoverOpen: true },
    );

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('keeps %s routing while the popover is open', (key) => {
    const target = new TestHTMLElement('div', { popoverOpen: true });
    const { handlers, preventDefault } = dispatch(
      key,
      target as unknown as EventTarget,
      {},
      { toolboxPopoverOpen: true },
    );

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('still suspends Delete while a real modal (aria-modal=true) is open', () => {
    const target = new TestHTMLElement('button', {
      closestSelectors: ['.physics-paint-roto-cell.current', 'button'],
      modalOpen: true,
    });
    const { handlers, preventDefault } = dispatch('Delete', target as unknown as EventTarget);

    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('routes Cmd+Z undo while the popover is open', () => {
    const target = new TestHTMLElement('div', { popoverOpen: true });
    const { handlers, preventDefault } = dispatch(
      'z',
      target as unknown as EventTarget,
      { metaKey: true },
      { toolboxPopoverOpen: true },
    );

    expect(handlers.undo).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('Escape dismisses the popover before collapsing the selection (one Escape, one layer)', () => {
    const { handlers, preventDefault } = dispatch('Escape', null, {}, { toolboxPopoverOpen: true });

    expect(handlers.closeToolboxPopover).toHaveBeenCalledOnce();
    expect(handlers.collapseRotoSelection).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('with the popover closed, Escape still collapses the selection', () => {
    const { handlers, preventDefault } = dispatch('Escape');

    expect(handlers.collapseRotoSelection).toHaveBeenCalledOnce();
    expect(handlers.closeToolboxPopover).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });
});

describe('Physics Paint armed Push tool disarm routing (43.5-05)', () => {
  it('Select All disarms an armed tool (D-20)', () => {
    const strip = new TestHTMLElement('div', { closestSelectors: ['.physics-paint-workflow-strip'] });
    const { handlers, preventDefault } = dispatch('a', strip as unknown as EventTarget, { metaKey: true });

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.selectAllRotoKeys).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('does not disarm on Select All when mutations are locked (D-18)', () => {
    const strip = new TestHTMLElement('div', { closestSelectors: ['.physics-paint-workflow-strip'] });
    const { handlers } = dispatch('a', strip as unknown as EventTarget, { metaKey: true }, { mutationLocked: true });

    expect(handlers.disarmPushTool).not.toHaveBeenCalled();
    expect(handlers.selectAllRotoKeys).not.toHaveBeenCalled();
  });

  it('does not disarm on Select All from a non-strip target (Pitfall 5)', () => {
    const { handlers } = dispatch('a', null, { metaKey: true });

    expect(handlers.disarmPushTool).not.toHaveBeenCalled();
    expect(handlers.selectAllRotoKeys).not.toHaveBeenCalled();
  });

  it('Escape disarms an armed tool without collapsing the selection (Pitfall 2)', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(true);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.collapseRotoSelection).not.toHaveBeenCalled();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });

  it('Escape falls through to collapseRotoSelection when no tool is armed', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(false);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.collapseRotoSelection).toHaveBeenCalledOnce();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });

  it('Escape dismisses the toolbox popover before consulting the armed tool', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(true);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      {
        currentFrame: 4,
        isPlaying: false,
        mutationLocked: false,
        hasSelectedRotoKey: false,
        toolboxPopoverOpen: true,
      },
      handlers,
      [],
    );

    expect(handlers.closeToolboxPopover).toHaveBeenCalledOnce();
    expect(handlers.disarmPushTool).not.toHaveBeenCalled();
    expect(handlers.collapseRotoSelection).not.toHaveBeenCalled();
  });
});

describe('Physics Paint armed Solo disarm routing (43.6-06, D-04)', () => {
  it('Escape disarms solo after the push layer and before selection collapse', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(false);
    handlers.disarmSolo.mockReturnValue(true);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.disarmSolo).toHaveBeenCalledOnce();
    expect(handlers.collapseRotoSelection).not.toHaveBeenCalled();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });

  it('Escape consumes the push layer before consulting solo (one Escape, one layer)', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(true);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.disarmSolo).not.toHaveBeenCalled();
    expect(handlers.collapseRotoSelection).not.toHaveBeenCalled();
  });

  it('Escape falls through to selection collapse when neither tool is armed', () => {
    const handlers = actions();
    handlers.disarmPushTool.mockReturnValue(false);
    handlers.disarmSolo.mockReturnValue(false);
    const keyboardEvent = eventFor('Escape');
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.disarmPushTool).toHaveBeenCalledOnce();
    expect(handlers.disarmSolo).toHaveBeenCalledOnce();
    expect(handlers.collapseRotoSelection).toHaveBeenCalledOnce();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });
});

describe('Physics Paint armed Push tool module (43.5-05 lock-transition primitive)', () => {
  it('starts disarmed every session — armed state is never persisted (D-19)', () => {
    expect(isPushToolArmed()).toBe(false);
  });

  it('togglePushTool arms and re-toggle disarms (D-06)', () => {
    expect(togglePushTool()).toBe(true);
    expect(isPushToolArmed()).toBe(true);
    expect(togglePushTool()).toBe(true);
    expect(isPushToolArmed()).toBe(false);
  });

  it('disarmPushTool returns true when armed and false when disarmed (lock transition, D-18)', () => {
    expect(disarmPushTool()).toBe(false);
    togglePushTool();
    expect(disarmPushTool()).toBe(true);
    expect(isPushToolArmed()).toBe(false);
  });
});

describe('Physics Paint Roto copy/paste shortcuts', () => {
  it.each([
    [{ metaKey: true, key: 'c' }, 'copyRotoKey'],
    [{ ctrlKey: true, key: 'C' }, 'copyRotoKey'],
    [{ metaKey: true, key: 'v' }, 'pasteRotoKey'],
    [{ ctrlKey: true, key: 'V' }, 'pasteRotoKey'],
  ])('dispatches $expected through the existing timeline action', (init, expected) => {
    const { handlers, preventDefault } = dispatch(String(init.key), new TestHTMLElement('canvas') as unknown as EventTarget, init);

    expect(handlers[expected as 'copyRotoKey' | 'pasteRotoKey']).toHaveBeenCalledOnce();
    expect(handlers[expected === 'copyRotoKey' ? 'pasteRotoKey' : 'copyRotoKey']).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['c', 'v'])('ignores repeated, shifted, alt-modified, and mutation-locked Cmd+%s dispatches', (key) => {
    for (const overrides of [
      { metaKey: true, repeat: true },
      { metaKey: true, shiftKey: true },
      { metaKey: true, altKey: true },
    ]) {
      const { handlers, preventDefault } = dispatch(key, new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
      expect(handlers.copyRotoKey).not.toHaveBeenCalled();
      expect(handlers.pasteRotoKey).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }

    const handlers = actions();
    const keyboardEvent = eventFor(key, new TestHTMLElement('canvas') as unknown as EventTarget, { metaKey: true });
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: true, hasSelectedRotoKey: false },
      handlers,
      [],
    );
    expect(handlers.copyRotoKey).not.toHaveBeenCalled();
    expect(handlers.pasteRotoKey).not.toHaveBeenCalled();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['c', 'v'])('preserves native Cmd+%s inside editable controls', (key) => {
    const { handlers, preventDefault } = dispatch(key, new TestHTMLElement('input') as unknown as EventTarget, { metaKey: true });

    expect(handlers.copyRotoKey).not.toHaveBeenCalled();
    expect(handlers.pasteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('Physics Paint Roto cut shortcut (quick 260731-9l0)', () => {
  it.each([
    [{ metaKey: true, key: 'x' }],
    [{ ctrlKey: true, key: 'X' }],
  ])('dispatches $key through cutRotoKey exactly once with the existing guards', (init) => {
    const { handlers, preventDefault } = dispatch(String(init.key), new TestHTMLElement('canvas') as unknown as EventTarget, init);

    expect(handlers.cutRotoKey).toHaveBeenCalledOnce();
    expect(handlers.copyRotoKey).not.toHaveBeenCalled();
    expect(handlers.pasteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each([
    { metaKey: true, repeat: true },
    { metaKey: true, shiftKey: true },
    { metaKey: true, altKey: true },
  ])('ignores repeated, shifted, and alt-modified Cmd+X dispatches', (overrides) => {
    const { handlers, preventDefault } = dispatch('x', new TestHTMLElement('canvas') as unknown as EventTarget, overrides);

    expect(handlers.cutRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('blocks Cmd+X while mutations are locked', () => {
    const handlers = actions();
    const keyboardEvent = eventFor('x', new TestHTMLElement('canvas') as unknown as EventTarget, { metaKey: true });
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: true, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.cutRotoKey).not.toHaveBeenCalled();
    expect(keyboardEvent.preventDefault).toHaveBeenCalledOnce();
  });

  it('no-ops Cmd+X when no cutRotoKey action is registered', () => {
    const { cutRotoKey: _omitted, ...handlers } = actions();
    const keyboardEvent = eventFor('x', new TestHTMLElement('canvas') as unknown as EventTarget, { metaKey: true });
    dispatchPhysicsPaintStudioKeyDown(
      keyboardEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      handlers,
      [],
    );

    expect(handlers.copyRotoKey).not.toHaveBeenCalled();
    expect(handlers.pasteRotoKey).not.toHaveBeenCalled();
    expect(keyboardEvent.preventDefault).not.toHaveBeenCalled();
  });

  it('preserves native Cmd+X inside editable controls', () => {
    const { handlers, preventDefault } = dispatch('x', new TestHTMLElement('input') as unknown as EventTarget, { metaKey: true });

    expect(handlers.cutRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('Physics Paint established shortcuts', () => {
  it.each([
    [{ metaKey: true, shiftKey: true, key: 'z' }, 'redo'],
    [{ ctrlKey: true, shiftKey: true, key: 'Z' }, 'redo'],
    [{ ctrlKey: true, key: 'y' }, 'redo'],
    [{ metaKey: true, key: 'z' }, 'undo'],
    [{ ctrlKey: true, key: 'z' }, 'undo'],
  ])('dispatches history shortcut exclusively', (init, expected) => {
    const { handlers, preventDefault } = dispatch(String(init.key), null, init);

    expect(handlers[expected as 'undo' | 'redo']).toHaveBeenCalledOnce();
    expect(handlers[expected === 'undo' ? 'redo' : 'undo']).not.toHaveBeenCalled();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each([
    [{ metaKey: true, shiftKey: true, key: 'z' }, 'redo'],
    [{ metaKey: true, key: 'z' }, 'undo'],
  ])('routes the history shortcut from a plain Studio container target', (init, expected) => {
    // 43.4 defect 7: after Delete Key Rail the focused rail is removed and the
    // Defect 6 restoration refocuses the plain timeline container; Cmd+Z must
    // reach the same physical authority the visible buttons use, independent
    // of which Studio element holds DOM focus. A plain div target is that case.
    const container = new TestHTMLElement('div') as unknown as EventTarget;
    const { handlers, preventDefault } = dispatch(String(init.key), container, init);

    expect(handlers[expected as 'undo' | 'redo']).toHaveBeenCalledOnce();
    expect(handlers[expected === 'undo' ? 'redo' : 'undo']).not.toHaveBeenCalled();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each([
    ['?', {}, 'toggleShortcuts', undefined],
    ['/', { shiftKey: true }, 'toggleShortcuts', undefined],
    [' ', {}, 'toggleRotoPlayback', undefined],
    ['ArrowLeft', {}, 'navigateRotoFrame', 3],
    ['ArrowRight', {}, 'navigateRotoFrame', 5],
    ['ArrowLeft', { shiftKey: true }, 'navigateRotoFrame', 3],
    ['ArrowRight', { shiftKey: true }, 'navigateRotoFrame', 7],
    ['g', {}, 'navigateRotoFrame', 4],
    ['o', {}, 'toggleOnion', undefined],
    ['[', {}, 'adjustOnionCount', -1],
    [']', {}, 'adjustOnionCount', 1],
  ])('keeps %s on its established action', (key, overrides, action, expectedArgument) => {
    const { handlers, preventDefault } = dispatch(key, null, overrides);
    const handler = handlers[action as keyof ReturnType<typeof actions>];

    expect(handler).toHaveBeenCalledOnce();
    if (expectedArgument !== undefined) expect(handler).toHaveBeenCalledWith(expectedArgument);
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });
});

describe('Physics Paint selection-gated real-key frame cycling (43.4 defect 9)', () => {
  it('finds the adjacent REAL KEY frame, skipping generated/interpolated/empty frames, with no wrap', () => {
    expect(findAdjacentRealKeyFrame([2, 6, 10], 6, 1)).toBe(10);
    expect(findAdjacentRealKeyFrame([2, 6, 10], 6, -1)).toBe(2);
    expect(findAdjacentRealKeyFrame([2, 6, 10], 10, 1)).toBeNull();
    expect(findAdjacentRealKeyFrame([2, 6, 10], 2, -1)).toBeNull();
    expect(findAdjacentRealKeyFrame([], 4, 1)).toBeNull();
  });

  it('with a real key selected, ArrowLeft/Right chain to the adjacent real key instead of raw cursor movement', () => {
    const { handlers } = dispatch('ArrowRight', null, {}, { hasSelectedRotoKey: true });
    expect(handlers.selectAdjacentRotoKey).toHaveBeenCalledWith(1);
    expect(handlers.navigateRotoFrame).not.toHaveBeenCalled();

    const { handlers: left } = dispatch('ArrowLeft', null, {}, { hasSelectedRotoKey: true });
    expect(left.selectAdjacentRotoKey).toHaveBeenCalledWith(-1);
    expect(left.navigateRotoFrame).not.toHaveBeenCalled();
  });

  it('preserves plain cursor arrow movement when no key is selected', () => {
    const { handlers, preventDefault } = dispatch('ArrowRight');
    expect(handlers.navigateRotoFrame).toHaveBeenCalledWith(5);
    expect(handlers.selectAdjacentRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('keeps the validated Shift+Arrow saved-frame jump even with a key selected', () => {
    const { handlers } = dispatch('ArrowRight', null, { shiftKey: true }, { hasSelectedRotoKey: true });
    expect(handlers.navigateRotoFrame).toHaveBeenCalledWith(7);
    expect(handlers.selectAdjacentRotoKey).not.toHaveBeenCalled();
  });

  it('never starts frame navigation from a rail target (the roving rail group owns arrows)', () => {
    const target = new TestHTMLElement('div', { closestSelectors: ['.physics-paint-rail-target'] });
    const { handlers } = dispatch('ArrowRight', target as unknown as EventTarget);
    expect(handlers.navigateRotoFrame).not.toHaveBeenCalled();
    expect(handlers.selectAdjacentRotoKey).not.toHaveBeenCalled();
  });
});

describe('isPhysicsPaintShortcutTarget', () => {
  it('allows neutral targets and blocks editable controls', () => {
    expect(isPhysicsPaintShortcutTarget(null)).toBe(true);
    expect(isPhysicsPaintShortcutTarget(new TestHTMLElement('div') as unknown as EventTarget)).toBe(true);
    expect(isPhysicsPaintShortcutTarget(new TestHTMLElement('input') as unknown as EventTarget)).toBe(false);
    expect(isPhysicsPaintShortcutTarget(new TestHTMLElement('div', { contentEditable: true }) as unknown as EventTarget)).toBe(false);
  });
});

describe('Studio tool shortcuts (B / N / W / M / E / D)', () => {
  it.each([
    ['b', 'brush'],
    // 2026-11-27: N is the Watercolor paint tool; Move/Edit is bare A.
    ['n', 'watercolor'],
    ['w', 'water'],
    // quick 261225-hvk: M picks the Blender (the rail Pen's slot); P is free.
    ['m', 'blender'],
    ['e', 'lift'],
  ] as const)('picks the tool on a bare %s key', (key, tool) => {
    const { handlers, preventDefault } = dispatch(key, new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.selectAquarelleTool).toHaveBeenCalledOnce();
    expect(handlers.selectAquarelleTool).toHaveBeenCalledWith(tool);
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  // 261029-lel: Water only acts on live standing water — W is a silent no-op
  // while the gate is closed (the key is still consumed).
  it('refuses Water while the gate is closed, consuming the key', () => {
    const { handlers, preventDefault } = dispatch(
      'w',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      {},
      { canSelectWater: () => false },
    );
    expect(handlers.selectAquarelleTool).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('selects Water while the gate is open', () => {
    const { handlers } = dispatch(
      'w',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      {},
      { canSelectWater: () => true },
    );
    expect(handlers.selectAquarelleTool).toHaveBeenCalledOnce();
    expect(handlers.selectAquarelleTool).toHaveBeenCalledWith('water');
  });

  it.each([
    ['b', 'brush'],
    ['n', 'watercolor'],
    ['e', 'lift'],
    ['m', 'blender'],
  ] as const)('never consults the gate for a bare %s key', (key, tool) => {
    const canSelectWater = vi.fn(() => false);
    const { handlers } = dispatch(
      key,
      new TestHTMLElement('canvas') as unknown as EventTarget,
      {},
      { canSelectWater },
    );
    expect(handlers.selectAquarelleTool).toHaveBeenCalledOnce();
    expect(handlers.selectAquarelleTool).toHaveBeenCalledWith(tool);
    expect(canSelectWater).not.toHaveBeenCalled();
  });

  // quick 261225-hvk: the rail Pen left the studio — bare P now selects no
  // tool and is not consumed.
  it('leaves bare P unconsumed (no tool is selected)', () => {
    const { handlers, preventDefault } = dispatch(
      'p',
      new TestHTMLElement('canvas') as unknown as EventTarget,
    );
    expect(handlers.selectAquarelleTool).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('toggles the Move/Edit surface on a bare A key', () => {
    // 2026-11-27: Move/Edit is bare A (Watercolor moved to N). Shift+A stays
    // the select-all switch.
    const { handlers, preventDefault } = dispatch('a', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.toggleAquarelleSelect).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('selects every stroke on Shift+A and refuses every modified variant', () => {
    const { handlers, preventDefault } = dispatch(
      'A',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      { shiftKey: true },
    );
    expect(handlers.toggleSelectAllAquarelleStrokes).toHaveBeenCalledOnce();
    expect(handlers.toggleAquarelleSelect).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();

    for (const overrides of [
      { metaKey: true, shiftKey: true },
      { ctrlKey: true, shiftKey: true },
      { altKey: true, shiftKey: true },
      { shiftKey: true, repeat: true },
    ]) {
      const modified = dispatch('A', new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
      expect(modified.handlers.toggleSelectAllAquarelleStrokes).not.toHaveBeenCalled();
      expect(modified.preventDefault).not.toHaveBeenCalled();
    }
  });

  it('cycles the Select filter on Tab only when Move/Edit consumes it', () => {
    const consumedHandlers = actions();
    consumedHandlers.cycleAquarelleSelectFilter.mockReturnValue(true);
    const consumedEvent = eventFor('Tab', new TestHTMLElement('canvas') as unknown as EventTarget);
    dispatchPhysicsPaintStudioKeyDown(
      consumedEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      consumedHandlers,
      [],
    );
    expect(consumedHandlers.cycleAquarelleSelectFilter).toHaveBeenCalledOnce();
    expect(consumedEvent.preventDefault).toHaveBeenCalledOnce();

    // Outside Move/Edit the action refuses (false) — native focus navigation stays.
    const outsideHandlers = actions();
    outsideHandlers.cycleAquarelleSelectFilter.mockReturnValue(false);
    const outsideEvent = eventFor('Tab', new TestHTMLElement('canvas') as unknown as EventTarget);
    dispatchPhysicsPaintStudioKeyDown(
      outsideEvent.event,
      { currentFrame: 4, isPlaying: false, mutationLocked: false, hasSelectedRotoKey: false },
      outsideHandlers,
      [],
    );
    expect(outsideHandlers.cycleAquarelleSelectFilter).toHaveBeenCalledOnce();
    expect(outsideEvent.preventDefault).not.toHaveBeenCalled();
  });

  it('flash-dries on a bare F key', () => {
    const { handlers, preventDefault } = dispatch('f', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.dryAquarelleSheet).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('toggles Script/Pixel recording on a bare S key', () => {
    const { handlers, preventDefault } = dispatch('s', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.toggleAquarelleScriptRecording).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
    // Modified / shifted / repeated S never fires.
    for (const overrides of [{ metaKey: true }, { altKey: true }, { shiftKey: true }, { repeat: true }]) {
      const { handlers: blocked } = dispatch('s', new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
      expect(blocked.toggleAquarelleScriptRecording).not.toHaveBeenCalled();
    }
    // Typing S into a field keeps the field's own input.
    const inField = dispatch('s', new TestHTMLElement('input') as unknown as EventTarget);
    expect(inField.handlers.toggleAquarelleScriptRecording).not.toHaveBeenCalled();
    expect(inField.preventDefault).not.toHaveBeenCalled();
  });

  it('clears the frame on a bare C key', () => {
    const { handlers, preventDefault } = dispatch('c', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.clearAquarelleFrame).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('resets the swatch on a bare D key', () => {
    const { handlers, preventDefault } = dispatch('d', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.resetFgBg).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('ignores modified, shifted and repeated tool keys', () => {
    // quick 261121-mtu: 'a' is the Watercolor tool and 'm' the Move/Edit
    // toggle; neither may fire on a modified, shifted or repeated press.
    for (const key of ['b', 'a', 'w', 'e', 'p', 'm', 'f', 'c', 'd', 'Tab']) {
      for (const overrides of [
        { metaKey: true },
        { ctrlKey: true },
        { altKey: true },
        { shiftKey: true },
        { repeat: true },
      ]) {
        const { handlers } = dispatch(key, new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
        expect(handlers.selectAquarelleTool).not.toHaveBeenCalled();
        expect(handlers.toggleAquarelleSelect).not.toHaveBeenCalled();
        expect(handlers.cycleAquarelleSelectFilter).not.toHaveBeenCalled();
        expect(handlers.dryAquarelleSheet).not.toHaveBeenCalled();
        expect(handlers.clearAquarelleFrame).not.toHaveBeenCalled();
        expect(handlers.resetFgBg).not.toHaveBeenCalled();
      }
    }
  });

  it('ignores tool keys typed into a text field', () => {
    const { handlers, preventDefault } = dispatch('b', new TestHTMLElement('input') as unknown as EventTarget);
    expect(handlers.selectAquarelleTool).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('the Studio wires the gate probe into the keyboard state (261029-lel)', () => {
    const src = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');
    expect(src).toContain("import { aquarelleWaterAvailable } from './view/aquarelleWetPaintGate';");
    expect(src).toContain('canSelectWater: aquarelleWaterAvailable,');
  });
});

describe('261030-cnq color picker shortcut (I)', () => {
  it('latches the picker on a bare i key and consumes it', () => {
    const { handlers, preventDefault } = dispatch('i', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.toggleAquarellePicker).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('never fires on Shift+I', () => {
    const { handlers, preventDefault } = dispatch(
      'I',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      { shiftKey: true },
    );
    expect(handlers.toggleAquarellePicker).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('never fires on a meta/ctrl chord', () => {
    for (const overrides of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }, { repeat: true }]) {
      const { handlers, preventDefault } = dispatch(
        'i',
        new TestHTMLElement('canvas') as unknown as EventTarget,
        overrides,
      );
      expect(handlers.toggleAquarellePicker).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('ignores i typed into a text field', () => {
    const { handlers, preventDefault } = dispatch('i', new TestHTMLElement('input') as unknown as EventTarget);
    expect(handlers.toggleAquarellePicker).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('61-08 (D-05) vector pen shortcut (V)', () => {
  it('latches the vector pen on a bare v key and consumes it', () => {
    const { handlers, preventDefault } = dispatch('v', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.toggleVectorPen).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('leaves Cmd+V and Ctrl+V to paste', () => {
    for (const overrides of [{ metaKey: true }, { ctrlKey: true }]) {
      const { handlers } = dispatch('v', new TestHTMLElement('canvas') as unknown as EventTarget, overrides);
      expect(handlers.toggleVectorPen).not.toHaveBeenCalled();
      expect(handlers.pasteRotoKey).toHaveBeenCalledOnce();
    }
  });

  it('never fires with Shift or Alt held', () => {
    for (const [key, overrides] of [
      ['V', { shiftKey: true }],
      ['v', { altKey: true }],
    ] as const) {
      const { handlers, preventDefault } = dispatch(
        key,
        new TestHTMLElement('canvas') as unknown as EventTarget,
        overrides,
      );
      expect(handlers.toggleVectorPen).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('ignores v typed into a text field', () => {
    const { handlers, preventDefault } = dispatch('v', new TestHTMLElement('input') as unknown as EventTarget);
    expect(handlers.toggleVectorPen).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('ignores a repeated v keydown', () => {
    const { handlers, preventDefault } = dispatch(
      'v',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      { repeat: true },
    );
    expect(handlers.toggleVectorPen).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('the Studio wires the session toggle into the keyboard action bundle', () => {
    const src = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');
    expect(src).toContain('import * as vectorPathSession');
    expect(src).toContain('toggleVectorPen: vectorPathSession.toggleVectorPen,');
  });
});

describe('2026-12-28 UAT round 4 colour-mode cycle shortcut (R)', () => {
  it('cycles the colour mode on a bare r key and consumes it', () => {
    const { handlers, preventDefault } = dispatch('r', new TestHTMLElement('canvas') as unknown as EventTarget);
    expect(handlers.cycleColorMode).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('never fires on Shift+R — the rebake hatch keeps the chord', () => {
    const { handlers, preventDefault } = dispatch(
      'R',
      new TestHTMLElement('canvas') as unknown as EventTarget,
      { shiftKey: true },
    );
    expect(handlers.cycleColorMode).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('never fires on a meta/ctrl/alt chord or a repeated keydown', () => {
    for (const overrides of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }, { repeat: true }]) {
      const { handlers, preventDefault } = dispatch(
        'r',
        new TestHTMLElement('canvas') as unknown as EventTarget,
        overrides,
      );
      expect(handlers.cycleColorMode).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('ignores r typed into a text field', () => {
    const { handlers, preventDefault } = dispatch('r', new TestHTMLElement('input') as unknown as EventTarget);
    expect(handlers.cycleColorMode).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('Physics Paint guarded track CRUD shortcuts (47-03, TML-02/Pitfall m4)', () => {
  it('adds a track on Cmd/Ctrl+Shift+N and stays silent inside editable targets', () => {
    const { handlers, preventDefault } = dispatch('n', null, { metaKey: true, shiftKey: true });
    expect(handlers.addTrack).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();

    const inputTarget = new TestHTMLElement('input');
    const { handlers: inputHandlers, preventDefault: inputPrevent } = dispatch('n', inputTarget as unknown as EventTarget, { metaKey: true, shiftKey: true });
    expect(inputHandlers.addTrack).not.toHaveBeenCalled();
    expect(inputPrevent).not.toHaveBeenCalled();
  });

  it('duplicates the active track on Cmd/Ctrl+Shift+D and skips while mutationLocked', () => {
    const { handlers, preventDefault } = dispatch('d', null, { metaKey: true, shiftKey: true });
    expect(handlers.duplicateTrack).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();

    const locked = dispatch('d', null, { metaKey: true, shiftKey: true }, { mutationLocked: true });
    expect(locked.handlers.duplicateTrack).not.toHaveBeenCalled();
    expect(locked.preventDefault).not.toHaveBeenCalled();
  });

  it('never binds Delete/Backspace to a track-delete action (D-17)', () => {
    for (const key of ['Delete', 'Backspace']) {
      const { handlers, preventDefault } = dispatch(key);
      expect('deleteTrack' in handlers).toBe(false);
      // The roto delete flow keeps owning the keys.
      expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
      expect(preventDefault).toHaveBeenCalledOnce();
    }
  });

  it('fires only with meta or ctrl held, never on a bare letter', () => {
    // Bare Q is unbound in the Studio (bare N is the Watercolor tool).
    const bare = dispatch('q');
    expect(bare.handlers.addTrack).not.toHaveBeenCalled();
    expect(bare.preventDefault).not.toHaveBeenCalled();

    // Bare D belongs to the swatch reset, never to track duplication.
    const bareDuplicate = dispatch('d');
    expect(bareDuplicate.handlers.duplicateTrack).not.toHaveBeenCalled();
    expect(bareDuplicate.handlers.resetFgBg).toHaveBeenCalledOnce();

    const ctrlAdd = dispatch('n', null, { ctrlKey: true, shiftKey: true });
    expect(ctrlAdd.handlers.addTrack).toHaveBeenCalledOnce();
    const metaAdd = dispatch('n', null, { metaKey: true, shiftKey: true });
    expect(metaAdd.handlers.addTrack).toHaveBeenCalledOnce();

    const ctrlDuplicate = dispatch('d', null, { ctrlKey: true, shiftKey: true });
    expect(ctrlDuplicate.handlers.duplicateTrack).toHaveBeenCalledOnce();
    const metaDuplicate = dispatch('d', null, { metaKey: true, shiftKey: true });
    expect(metaDuplicate.handlers.duplicateTrack).toHaveBeenCalledOnce();
  });
});

describe('Physics Paint Bg clip delete shortcut (49-06 UAT)', () => {
  it.each(['Backspace', 'Delete'])('deletes the SELECTED Bg clip on %s — selection-driven, not focus-driven', (key) => {
    const { handlers, preventDefault } = dispatch(
      key,
      new TestHTMLElement('div') as unknown as EventTarget,
      {},
      { hasSelectedBackgroundClip: true },
    );

    expect(handlers.deleteBackgroundClip).toHaveBeenCalledOnce();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('deletes the selected Bg clip from a focused Bg rail target too', () => {
    const target = new TestHTMLElement('span', { closestSelectors: ['.physics-paint-bg-clip-rail-anchor'] });
    const { handlers, preventDefault } = dispatch(
      'Delete',
      target as unknown as EventTarget,
      {},
      { hasSelectedBackgroundClip: true },
    );

    expect(handlers.deleteBackgroundClip).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('falls through to the Roto delete flow when no Bg clip is selected', () => {
    const { handlers } = dispatch('Delete', new TestHTMLElement('canvas') as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(handlers.deleteBackgroundClip).not.toHaveBeenCalled();
  });

  it('suppresses repeated and modified events even with a Bg clip selected', () => {
    for (const overrides of [
      { repeat: true },
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      const { handlers, preventDefault } = dispatch(
        'Delete',
        new TestHTMLElement('div') as unknown as EventTarget,
        overrides,
        { hasSelectedBackgroundClip: true },
      );
      expect(handlers.deleteBackgroundClip).not.toHaveBeenCalled();
      expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('protects against deleting a Bg clip while typing in a field', () => {
    const { handlers, preventDefault } = dispatch(
      'Delete',
      new TestHTMLElement('input') as unknown as EventTarget,
      {},
      { hasSelectedBackgroundClip: true },
    );

    expect(handlers.deleteBackgroundClip).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('protects against deleting a Bg clip while a real modal is open', () => {
    const { handlers, preventDefault } = dispatch(
      'Delete',
      new TestHTMLElement('div', { modalOpen: true }) as unknown as EventTarget,
      {},
      { hasSelectedBackgroundClip: true },
    );

    expect(handlers.deleteBackgroundClip).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('Physics Paint sound clip delete shortcut (261008-ryq)', () => {
  it.each(['Backspace', 'Delete'])('removes the SELECTED sound clip on %s — one-shot, no arm', (key) => {
    const { handlers, preventDefault } = dispatch(
      key,
      new TestHTMLElement('div') as unknown as EventTarget,
      {},
      { hasSelectedSoundClip: true },
    );

    expect(handlers.removeSelectedSound).toHaveBeenCalledOnce();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(handlers.deleteBackgroundClip).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('Bg clip wins when both a Bg clip and a sound clip are selected', () => {
    const { handlers } = dispatch(
      'Delete',
      new TestHTMLElement('div') as unknown as EventTarget,
      {},
      { hasSelectedBackgroundClip: true, hasSelectedSoundClip: true },
    );

    expect(handlers.deleteBackgroundClip).toHaveBeenCalledOnce();
    expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
  });

  it('falls through to the Roto delete flow when no sound clip is selected', () => {
    const { handlers } = dispatch('Delete', new TestHTMLElement('canvas') as unknown as EventTarget);

    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
    expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
  });

  it('suppresses repeated and modified events even with a sound clip selected', () => {
    for (const overrides of [
      { repeat: true },
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      const { handlers, preventDefault } = dispatch(
        'Delete',
        new TestHTMLElement('div') as unknown as EventTarget,
        overrides,
        { hasSelectedSoundClip: true },
      );
      expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
      expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('protects against removing a sound clip while typing in a field', () => {
    const { handlers, preventDefault } = dispatch(
      'Delete',
      new TestHTMLElement('input') as unknown as EventTarget,
      {},
      { hasSelectedSoundClip: true },
    );

    expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('stays out of the way while a real modal is open — the dialog owns its own key path', () => {
    const { handlers, preventDefault } = dispatch(
      'Delete',
      new TestHTMLElement('div', { modalOpen: true }) as unknown as EventTarget,
      {},
      { hasSelectedSoundClip: true },
    );

    expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('prevents the default but never mutates while mutations are locked', () => {
    const { handlers, preventDefault } = dispatch(
      'Delete',
      new TestHTMLElement('div') as unknown as EventTarget,
      {},
      { hasSelectedSoundClip: true, mutationLocked: true },
    );

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(handlers.removeSelectedSound).not.toHaveBeenCalled();
  });
});

// 261022-pim: in watercolor select mode a selected stroke owns Delete/
// Backspace. The action returns true only when it consumed the key; outside
// select mode / with no selection the key/clip branches keep their bindings.
describe('261022-pim aquarelle stroke delete shortcut', () => {
  const baseState: PhysicsPaintStudioKeyboardState = {
    currentFrame: 4,
    isPlaying: false,
    mutationLocked: false,
    hasSelectedRotoKey: false,
  };
  const frames = [{ frame: 1 }, { frame: 3 }, { frame: 7 }];

  it.each(['Backspace', 'Delete'])('%s deletes the selected stroke and suppresses the key delete', (key) => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true) };
    const { event, preventDefault } = eventFor(key, new TestHTMLElement('canvas') as unknown as EventTarget);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).toHaveBeenCalledOnce();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('Cmd+Backspace reaches the stroke action (Cmd is itself a select arm)', () => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true) };
    const { event, preventDefault } = eventFor('Backspace', new TestHTMLElement('canvas') as unknown as EventTarget, { metaKey: true });

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('falls through to the key delete when no stroke is selected', () => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => false) };
    const { event } = eventFor('Backspace', new TestHTMLElement('canvas') as unknown as EventTarget);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).toHaveBeenCalledOnce();
    expect(handlers.deleteRotoKey).toHaveBeenCalledOnce();
  });

  it('never fires while a real modal is open', () => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true) };
    const target = new TestHTMLElement('canvas', { modalOpen: true }) as unknown as EventTarget;
    const { event, preventDefault } = eventFor('Backspace', target);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  // quick 261220-egc: the labelled Select all button is a focus target — a
  // button element is a valid shortcut target (the Stroke settings dialog
  // carries no aria-modal), so Backspace/Delete reaches the stroke delete.
  it.each(['Backspace', 'Delete'])('routes %s to the stroke delete with focus on a button target', (key) => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true) };
    const target = new TestHTMLElement('button') as unknown as EventTarget;
    const { event, preventDefault } = eventFor(key, target);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).toHaveBeenCalledOnce();
    expect(handlers.deleteRotoKey).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(['Backspace', 'Delete'])('keeps a %s event on a select target excluded', (key) => {
    const handlers = { ...actions(), deleteSelectedAquarelleStroke: vi.fn(() => true) };
    const target = new TestHTMLElement('select') as unknown as EventTarget;
    const { event, preventDefault } = eventFor(key, target);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.deleteSelectedAquarelleStroke).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

// 261024-vga: the '<' / '>' stack-step shortcuts are retired — the Stack
// section in the Stroke settings dialog owns exact placement.
describe('261024-vga retired stroke stack step shortcut', () => {
  const baseState: PhysicsPaintStudioKeyboardState = {
    currentFrame: 4,
    isPlaying: false,
    mutationLocked: false,
    hasSelectedRotoKey: false,
  };
  const frames = [{ frame: 1 }, { frame: 3 }, { frame: 7 }];

  it.each(['<', '>'])('%s is no longer consumed', (key) => {
    const handlers = actions();
    const { event, preventDefault } = eventFor(
      key,
      new TestHTMLElement('canvas') as unknown as EventTarget,
      { shiftKey: true },
    );

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(preventDefault).not.toHaveBeenCalled();
    expect(handlers.toggleRotoPlayback).not.toHaveBeenCalled();
  });

  it('Space keeps the playback binding', () => {
    const handlers = actions();
    const { event, preventDefault } = eventFor(' ', new TestHTMLElement('canvas') as unknown as EventTarget);

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.toggleRotoPlayback).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it('leaves Shift+Space to the canvas-pan arm', () => {
    const handlers = actions();
    const { event, preventDefault } = eventFor(' ', new TestHTMLElement('canvas') as unknown as EventTarget, {
      shiftKey: true,
    });

    dispatchPhysicsPaintStudioKeyDown(event, baseState, handlers, frames);

    expect(handlers.toggleRotoPlayback).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
