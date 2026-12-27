// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo arming hook.
//
//  Bare H arms the peek overlay; modifiers, OS repeat and field
//  targets are refused at the ARM only; keyup, window blur, document
//  hidden and unmount release unconditionally so a hold can never stick.
//
//  The hook is driven without a DOM: `preact/hooks` is mocked so
//  `useEffect` captures its callback instead of scheduling it,
//  `window`/`document` are stubbed, and the tests call the
//  registered listeners directly.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const captured = vi.hoisted(() => ({ effects: [] as Array<() => unknown> }));

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useEffect: (fn: () => unknown) => {
      captured.effects.push(fn);
    },
  };
});

import { useAquarellePhotoPeek } from './useAquarellePhotoPeek';
import { aquarellePhotoPeekHeld, setAquarellePhotoPeekHeld } from '../view/aquarellePhotoPeek';

/** Minimal HTMLElement stand-in for `isPhysicsPaintShortcutTarget`. */
class TestHTMLElement {
  tagName: string;
  isContentEditable = false;

  constructor(tagName: string) {
    this.tagName = tagName.toUpperCase();
  }

  closest(): Element | null {
    return null;
  }
}

interface ListenerStub {
  readonly addEventListener: ReturnType<typeof vi.fn>;
  readonly removeEventListener: ReturnType<typeof vi.fn>;
}

interface DocumentStub extends ListenerStub {
  visibilityState: string;
}

interface HookHarness {
  readonly keyDown: (event?: Record<string, unknown>) => void;
  readonly keyUp: (event?: Record<string, unknown>) => void;
  readonly blur: () => void;
  readonly visibilityChange: () => void;
  readonly unregister: () => void;
  readonly doc: DocumentStub;
}

function listenerFrom(stub: ListenerStub, eventName: string): (event: Record<string, unknown>) => void {
  const call = stub.addEventListener.mock.calls.find((entry) => entry[0] === eventName);
  expect(call, `addEventListener('${eventName}')`).toBeDefined();
  return call![1] as (event: Record<string, unknown>) => void;
}

const CANVAS = new TestHTMLElement('canvas');

interface StubbedDom {
  readonly win: ListenerStub;
  readonly doc: DocumentStub;
}

function stubDom(): StubbedDom {
  const win: ListenerStub = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
  const doc: DocumentStub = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    visibilityState: 'visible',
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  return { win, doc };
}

/** Capture the hook mount effect without running it yet. */
function captureEffect(): () => (() => void) {
  useAquarellePhotoPeek();
  const effect = captured.effects.pop();
  expect(effect, 'the hook schedules one mount effect').toBeTypeOf('function');
  return () => {
    const unregister = effect!() as (() => void) | undefined;
    expect(unregister, 'the effect returns its cleanup').toBeTypeOf('function');
    return unregister!;
  };
}

/** Run the captured mount effect against stubbed window/document. */
function mountHook(): HookHarness {
  const { win, doc } = stubDom();
  const runEffect = captureEffect();
  const unregister = runEffect();

  return {
    keyDown: (event) => listenerFrom(win, 'keydown')(event ?? {}),
    keyUp: (event) => listenerFrom(win, 'keyup')(event ?? {}),
    blur: () => listenerFrom(win, 'blur')({}),
    visibilityChange: () => listenerFrom(doc, 'visibilitychange')({}),
    unregister,
    doc,
  };
}

function keyEvent(
  key: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    key,
    target: CANVAS,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    repeat: false,
    ...extra,
  };
}

beforeEach(() => {
  captured.effects.length = 0;
  setAquarellePhotoPeekHeld(false);
  vi.stubGlobal('HTMLElement', TestHTMLElement);
  vi.stubGlobal('Element', TestHTMLElement);
});

afterEach(() => {
  captured.effects.length = 0;
  setAquarellePhotoPeekHeld(false);
  vi.unstubAllGlobals();
});

describe('the hold-to-peek H hook (quick 261227-qi8)', () => {
  it('arms on a bare h keydown with a canvas target', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
  });

  it('arms on an uppercase H keydown', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('H'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
  });

  it('refuses Shift, meta, ctrl, alt and repeat keydowns', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h', { shiftKey: true }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
    harness.keyDown(keyEvent('h', { metaKey: true }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
    harness.keyDown(keyEvent('h', { ctrlKey: true }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
    harness.keyDown(keyEvent('h', { altKey: true }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
    harness.keyDown(keyEvent('h', { repeat: true }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('refuses a keydown whose target is an input field', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h', { target: new TestHTMLElement('input') }));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('releases on keyup h — armed and unarmed', () => {
    const harness = mountHook();
    harness.keyUp(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);

    harness.keyDown(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
    harness.keyUp(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('the first effect statement releases a pre-existing hold', () => {
    stubDom();
    const runEffect = captureEffect();
    setAquarellePhotoPeekHeld(true);
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
    runEffect();
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('window blur releases the hold', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
    harness.blur();
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('document visibilitychange releases only while hidden', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);

    harness.doc.visibilityState = 'visible';
    harness.visibilityChange();
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);

    harness.doc.visibilityState = 'hidden';
    harness.visibilityChange();
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });

  it('the unmount cleanup releases the hold', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('h'));
    expect(aquarellePhotoPeekHeld.peek()).toBe(true);
    harness.unregister();
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
  });
});

describe('the hook source pin (quick 261227-qi8)', () => {
  const source = readFileSync(resolve(__dirname, './useAquarellePhotoPeek.ts'), 'utf8');

  it('keeps the capture-phase wiring and the field-target guard', () => {
    expect(source).toContain("window.addEventListener('keydown', handleKeyDown, true)");
    expect(source).toContain("window.addEventListener('keyup', handleKeyUp, true)");
    expect(source).toContain("window.addEventListener('blur', handleBlur)");
    expect(source).toContain("document.addEventListener('visibilitychange', handleVisibilityChange)");
    expect(source).toContain('isPhysicsPaintShortcutTarget(event.target)');
    expect(source).toContain("if (event.key.toLowerCase() !== 'h') return;");
    expect(source).toContain("if (event.key.toLowerCase() === 'h') setAquarellePhotoPeekHeld(false);");
    expect(source).toContain('if (document.visibilityState === \'hidden\') setAquarellePhotoPeekHeld(false);');
  });

  it('keeps the narrow imports', () => {
    const importLines = source.split('\n').filter((line) => line.startsWith('import '));
    expect(importLines).toEqual([
      "import { useEffect } from 'preact/hooks';",
      "import { setAquarellePhotoPeekHeld } from '../view/aquarellePhotoPeek';",
      "import { isPhysicsPaintShortcutTarget } from '../view/physicsPaintStudioKeyboard';",
    ]);
  });
});
