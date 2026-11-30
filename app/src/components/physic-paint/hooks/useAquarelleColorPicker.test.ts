// ============================================================
//  261130-qyg Task 1 — the Alt picker arming gate.
//
//  Move/Edit (Select, A) owns Alt: it is the stroke delete /
//  duplicate gesture, so the pipette visor must NEVER appear
//  there. The ONE refusal lives at the keydown arm; every
//  release path (keyup, window blur, document hidden) stays
//  unconditional so a hold can never stick.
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

import { useAquarelleColorPicker } from './useAquarelleColorPicker';
import {
  aquarellePickerActive,
  aquarellePickerAltHeld,
  disarmAquarellePicker,
  setAquarellePickerAltHeld,
} from '../view/aquarelleColorPicker';
import {
  aquarelleSelectMode,
  setAquarelleSelectMode,
} from '../view/aquarelleStrokeSelection';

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

/** Run the captured mount effect against stubbed window/document. */
function mountHook(): HookHarness {
  const win: ListenerStub = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
  const doc: DocumentStub = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    visibilityState: 'visible',
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);

  useAquarelleColorPicker();
  const effect = captured.effects.pop();
  expect(effect, 'the hook schedules one mount effect').toBeTypeOf('function');
  const unregister = effect!() as (() => void) | undefined;
  expect(unregister, 'the effect returns its cleanup').toBeTypeOf('function');

  return {
    keyDown: (event) => listenerFrom(win, 'keydown')(event ?? {}),
    keyUp: (event) => listenerFrom(win, 'keyup')(event ?? {}),
    blur: () => listenerFrom(win, 'blur')({}),
    visibilityChange: () => listenerFrom(doc, 'visibilitychange')({}),
    unregister: unregister!,
    doc,
  };
}

function keyEvent(key: string): Record<string, unknown> {
  return { key };
}

/** Leaving Select also releases the picker through the shipped entry path. */
function leaveSelectMode(): void {
  if (aquarelleSelectMode.peek()) setAquarelleSelectMode(false);
}

beforeEach(() => {
  captured.effects.length = 0;
  disarmAquarellePicker();
  leaveSelectMode();
});

afterEach(() => {
  captured.effects.length = 0;
  disarmAquarellePicker();
  leaveSelectMode();
  vi.unstubAllGlobals();
});

describe('the Alt picker arming gate (261130-qyg)', () => {
  it('arms on Alt exactly as shipped while Move/Edit is OFF', () => {
    const harness = mountHook();
    expect(aquarelleSelectMode.peek()).toBe(false);

    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(true);
    expect(aquarellePickerActive.value).toBe(true);

    harness.keyUp(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);
  });

  it('refuses the arm while Move/Edit is ON — no visor, no pick', () => {
    const harness = mountHook();
    setAquarelleSelectMode(true);
    expect(aquarelleSelectMode.peek()).toBe(true);

    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);

    // Repeated keydown events (OS auto-repeat) stay refused.
    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(false);
  });

  it('entering Move/Edit while Alt is held still leaves the picker disarmed', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(true);

    // The shipped entry choke point disarms; the still-held key cannot
    // re-arm it because every later keydown is refused while Select is on.
    setAquarelleSelectMode(true);
    expect(aquarellePickerAltHeld.peek()).toBe(false);
    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);
  });

  it('the Alt keyup release always lands, Select ON included', () => {
    const harness = mountHook();
    setAquarelleSelectMode(true);
    // A hold that predates the gate (or any future stuck writer): the release
    // must still land unconditionally.
    setAquarellePickerAltHeld(true);
    expect(aquarellePickerAltHeld.peek()).toBe(true);

    harness.keyUp(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(false);
  });

  it('window blur and a hidden document still release the hold while Select is ON', () => {
    const harness = mountHook();
    setAquarelleSelectMode(true);

    setAquarellePickerAltHeld(true);
    harness.blur();
    expect(aquarellePickerAltHeld.peek()).toBe(false);

    setAquarellePickerAltHeld(true);
    harness.doc.visibilityState = 'hidden';
    harness.visibilityChange();
    expect(aquarellePickerAltHeld.peek()).toBe(false);
  });

  it('keeps one mount effect with its shipped cleanup', () => {
    const harness = mountHook();
    harness.keyDown(keyEvent('Alt'));
    expect(aquarellePickerAltHeld.peek()).toBe(true);

    harness.unregister();
    // Unmount (the hook's cleanup) disarms: a stale hold can never survive it.
    expect(aquarellePickerAltHeld.peek()).toBe(false);
  });
});

describe('the hook source pin (261130-qyg)', () => {
  const source = readFileSync(resolve(__dirname, './useAquarelleColorPicker.ts'), 'utf8');

  it('consults aquarelleSelectMode BEFORE arming — the ONE refused write', () => {
    expect(source.split('aquarelleSelectMode.peek()').length - 1).toBe(1);
    expect(source).toContain(
      "if (event.key === 'Alt' && !aquarelleSelectMode.peek()) setAquarellePickerAltHeld(true);",
    );
    // The release paths stay unconditional: no gate on keyup/blur/hidden.
    expect(source).toContain("if (event.key === 'Alt') setAquarellePickerAltHeld(false);");
    expect(source).toContain('const handleBlur = () => setAquarellePickerAltHeld(false);');
    expect(source).toContain(
      "if (document.visibilityState === 'hidden') setAquarellePickerAltHeld(false);",
    );
  });

  it('keeps the capture-phase wiring and imports only the three names', () => {
    expect(source).toContain("window.addEventListener('keydown', handleKeyDown, true)");
    expect(source).toContain("window.addEventListener('keyup', handleKeyUp, true)");
    expect(source).toContain("window.addEventListener('blur', handleBlur)");
    expect(source).toContain("document.addEventListener('visibilitychange', handleVisibilityChange)");
    const importLines = source.split('\n').filter((line) => line.startsWith('import '));
    expect(importLines).toEqual([
      "import { useEffect } from 'preact/hooks';",
      "import { disarmAquarellePicker, setAquarellePickerAltHeld } from '../view/aquarelleColorPicker';",
      "import { aquarelleSelectMode } from '../view/aquarelleStrokeSelection';",
    ]);
  });
});
