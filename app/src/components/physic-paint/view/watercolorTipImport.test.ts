/**
 * tip-import-refused — the truthful import surface's own laws.
 *
 * Pins three things:
 *   1. The bridge answer mapping: a decoded image the library answered
 *      for is NEVER reported as a silent host; only a timed-out /
 *      unavailable bridge is `host-did-not-answer`.
 *   2. The copy law: only `unreadable-image` may claim the file is not
 *      readable, and a silent host never claims "Nothing changed".
 *   3. The dialog state machine: the stage ladder, compare-then-write
 *      idempotence, the failure held until dismissed, and the REAL
 *      bounded wait (fake timers) turning a silent host into a
 *      truthful `host-did-not-answer` through the REAL bridge and
 *      the REAL package.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IMPORT_TIP_FAILURE_COPY,
  NEUTRAL_TOOL_OVERRIDES,
  TIP_MASK_BYTES,
  importTip,
  type AquarelleTip,
  type ImportTipFailureReason,
} from '@efxlab/efx-watercolor/brushes';
import { requestPhysicPaintBrushImport } from '../../../lib/physicPaintBridge';
import {
  IMPORT_TIP_FAILURE_COPY_BY_REASON,
  beginTipImport,
  closeTipImportProgress,
  failTipImport,
  markTipImportStage,
  registerRefusalFor,
  tipImportFailureCopy,
  tipImportProgress,
} from './watercolorTipImport';

vi.mock('@tauri-apps/api/event', () => ({
  // A host that listens and emits but never answers: the bounded wait is the
  // only thing that can end this import.
  listen: vi.fn(async () => () => {}),
  emitTo: vi.fn(async () => undefined),
}));

const ENTRY: AquarelleTip = {
  id: 'wc/custom-answer-fixture',
  category: 'custom',
  name: 'Answer',
  ...NEUTRAL_TOOL_OVERRIDES,
};

/** A structurally valid PNG header (magic + IHDR 64x64) and nothing else. */
function pngBytes(): Uint8Array {
  const bytes = new Uint8Array(64);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes[11] = 13;
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  bytes[19] = 64;
  bytes[23] = 64;
  return bytes;
}

function installWindowStub(): void {
  Object.defineProperty(globalThis, 'window', {
    value: {
      setTimeout: (handler: () => void, timeout?: number) => globalThis.setTimeout(handler, timeout),
      clearTimeout: (handle?: ReturnType<typeof setTimeout>) => globalThis.clearTimeout(handle),
      location: { origin: 'http://localhost:1420' },
    },
    writable: true,
    configurable: true,
  });
}

beforeEach(() => {
  closeTipImportProgress();
});

afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as { window?: unknown }).window;
  closeTipImportProgress();
});

describe('registerRefusalFor — bridge answer -> package refusal', () => {
  it('passes an answered import through (null means success)', () => {
    expect(registerRefusalFor({ operationId: 'op-1', ok: true, entry: ENTRY })).toBe(null);
  });

  it('names only a timed-out / unavailable bridge as host-did-not-answer', () => {
    expect(registerRefusalFor({ operationId: 'op-1', ok: false, reason: 'timed-out' })).toEqual({
      refusal: 'host-did-not-answer',
    });
    expect(
      registerRefusalFor({ operationId: 'op-1', ok: false, reason: 'bridge-unavailable' }),
    ).toEqual({ refusal: 'host-did-not-answer' });
  });

  it('maps every library verdict to library-refused, never to silence', () => {
    for (const reason of ['bad-mask', 'bad-file-name', 'encode-failed', 'library-failed'] as const) {
      expect(registerRefusalFor({ operationId: 'op-1', ok: false, reason })).toEqual({
        refusal: 'library-refused',
      });
    }
  });
});

describe('failure copy — truthful per reason', () => {
  it('only unreadable-image uses the unreadable copy', () => {
    expect(tipImportFailureCopy('unreadable-image')).toBe(IMPORT_TIP_FAILURE_COPY);
    const reasons = Object.keys(IMPORT_TIP_FAILURE_COPY_BY_REASON) as ImportTipFailureReason[];
    for (const reason of reasons) {
      if (reason === 'unreadable-image') continue;
      expect(
        tipImportFailureCopy(reason),
        `${reason} must not claim the image was unreadable`,
      ).not.toContain('not a readable');
    }
  });

  it('a silent host never claims nothing changed', () => {
    expect(tipImportFailureCopy('host-did-not-answer')).not.toContain('Nothing changed');
    expect(tipImportFailureCopy('library-refused')).toContain('Nothing changed');
  });
});

describe('tip import dialog state machine', () => {
  it('runs the stage ladder and refuses no-ops', () => {
    expect(tipImportProgress.value.phase).toBe('idle');

    beginTipImport('wash.png');
    expect(tipImportProgress.value).toMatchObject({
      phase: 'running',
      fileName: 'wash.png',
      stage: 'reading',
      failure: null,
    });

    markTipImportStage('decoding');
    const decoding = tipImportProgress.value;
    expect(decoding.stage).toBe('decoding');
    markTipImportStage('decoding');
    expect(tipImportProgress.value, 'a repeated stage writes nothing').toBe(decoding);

    markTipImportStage('saving');
    failTipImport('library-refused', 1234);
    const failed = tipImportProgress.value;
    expect(failed.phase).toBe('failed');
    expect(failed.stage).toBe('saving');
    expect(failed.failure).toMatchObject({
      reason: 'library-refused',
      stage: 'saving',
      elapsedMs: 1234,
    });
    expect(failed.failure?.copy).toBe(IMPORT_TIP_FAILURE_COPY_BY_REASON['library-refused']);

    failTipImport('host-did-not-answer', 999);
    expect(tipImportProgress.value, 'a late failure cannot overwrite the held one').toBe(failed);
    markTipImportStage('updating');
    expect(tipImportProgress.value, 'no stage advances after a failure').toBe(failed);

    closeTipImportProgress();
    expect(tipImportProgress.value.phase).toBe('idle');
    closeTipImportProgress();
    expect(tipImportProgress.value.phase, 'close is idempotent').toBe('idle');

    beginTipImport('second.png');
    expect(tipImportProgress.value).toMatchObject({
      phase: 'running',
      fileName: 'second.png',
      stage: 'reading',
      failure: null,
    });
    closeTipImportProgress();
  });

  it('a failure before any import started writes nothing', () => {
    const idle = tipImportProgress.value;
    failTipImport('host-did-not-answer', 10);
    expect(tipImportProgress.value).toBe(idle);
  });
});

describe('bounded wait — silent host, REAL bridge, REAL package', () => {
  // The bounded wait is registered only after the bridge's dynamic import of
  // the event module settles, which under load can land AFTER any fixed
  // advance. Keep running timers (which advances fake time to the late 15 s
  // timer) until the request settles — physicPaintBridge.test.ts precedent.
  it('turns a never-answered request into a truthful host-did-not-answer', async () => {
    installWindowStub();
    vi.useFakeTimers();
    beginTipImport('silent.png');

    const bytes = pngBytes();
    const pending = importTip(
      { name: 'silent.png', size: bytes.length, arrayBuffer: async () => bytes.slice().buffer as ArrayBuffer },
      {
        decode: async () => new Uint8Array(TIP_MASK_BYTES * 4),
        register: async ({ mask, name }) => {
          const answer = await requestPhysicPaintBrushImport(mask, name);
          const refusal = registerRefusalFor(answer);
          if (refusal !== null) return refusal;
          return answer.ok && answer.entry !== undefined ? answer.entry : null;
        },
      },
    );
    let settled = false;
    void pending.then(() => { settled = true; }, () => { settled = true; });
    while (!settled) await vi.runAllTimersAsync();

    const result = await pending;
    expect(result).toEqual({ ok: false, reason: 'host-did-not-answer' });

    if (!result.ok) failTipImport(result.reason, 15_000);
    expect(tipImportProgress.value.phase).toBe('failed');
    expect(tipImportProgress.value.failure?.reason).toBe('host-did-not-answer');
    expect(tipImportProgress.value.failure?.copy).not.toContain('Nothing changed');
  }, 20_000);
});
