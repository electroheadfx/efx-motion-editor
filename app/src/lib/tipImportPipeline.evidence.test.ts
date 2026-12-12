/**
 * TEMPORARY EVIDENCE PROBE — tip-import-refused (2026-12-12).
 *
 * Drives the REAL pipeline for K consecutive imports of DIFFERENT files:
 *   package importTip (single-flight) -> requestPhysicPaintBrushImport port
 *   -> main-realm listener -> applyBrushImportRequest -> fake Rust (digest dedupe,
 *   in-memory catalog) -> buildBrushCatalogPayload publish -> result.
 *
 * Records per-import: round-trip duration, catalog payload byte size,
 * buildBrushCatalogPayload cost, Studio-side guard cost (decodes every mask).
 * One run, no artificial latency. The ledger printed at the end is the evidence;
 * assertions are structural only (this file is not the regression suite).
 */

import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';

const TIP_EDGE = 512;
const TIP_PIXELS = TIP_EDGE * TIP_EDGE;
const RGBA_BYTES = TIP_PIXELS * 4;

/** Synthetic PNG (valid magic + IHDR declaring 64x64) with a seed byte. */
function pngOf(seed: number): Uint8Array {
  const bytes = new Uint8Array(64);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes[8] = 0;
  bytes[9] = 0;
  bytes[10] = 0;
  bytes[11] = 13;
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  bytes[16] = 0;
  bytes[17] = 0;
  bytes[18] = 0;
  bytes[19] = 64;
  bytes[20] = 0;
  bytes[21] = 0;
  bytes[22] = 0;
  bytes[23] = 64;
  bytes[60] = seed & 0xff;
  return bytes;
}

/** Fake decode port: deterministic RGBA payload carrying the seed. */
function fakeDecode(bytes: Uint8Array): Promise<Uint8Array> {
  const rgba = new Uint8Array(RGBA_BYTES);
  const seed = bytes[60] ?? 1;
  for (let index = 0; index < TIP_PIXELS; index += 1) {
    rgba[index * 4 + 3] = (seed + index) & 0xff;
  }
  return Promise.resolve(rgba);
}

function fileOf(bytes: Uint8Array, name: string) {
  return { name, size: bytes.length, arrayBuffer: async () => bytes.slice().buffer as ArrayBuffer };
}

interface LedgerRow {
  index: number;
  ok: boolean;
  reason?: string;
  roundTripMs: number;
  stageCs: number;
  catalogBytes: number;
  catalogEntries: number;
  catalogRevision: number;
  buildMs: number;
  guardMs: number;
}

describe('tip-import pipeline evidence probe', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.doUnmock('@tauri-apps/api/event');
    vi.doUnmock('./ipc');
    vi.resetModules();
  });

  it('drives K consecutive imports and records the per-stage ledger', async () => {
    vi.resetModules();
    const listeners = new Map<string, Set<(event: { payload: unknown }) => unknown>>();
    const emits: Array<{ target: string; event: string; payload: unknown }> = [];
    const emitTo = vi.fn(async (target: string, event: string, payload: unknown) => {
      emits.push({ target, event, payload });
      const set = listeners.get(event);
      if (set) {
        for (const cb of [...set]) {
          // Faithful hop: the Rust side dispatches to the target realm on a
          // later task, never synchronously inside the emit call.
          setTimeout(() => { void cb({ payload }); }, 0);
        }
      }
    });
    vi.doMock('@tauri-apps/api/event', () => ({
      listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
        let set = listeners.get(event);
        if (!set) { set = new Set(); listeners.set(event, set); }
        set.add(cb);
        return () => { set!.delete(cb); };
      }),
      emitTo,
    }));

    // Fake Rust: content-addressed write with the digest dedupe short-circuit.
    const rustRows = new Map<string, Record<string, unknown>>();
    const writes: string[] = [];
    vi.doMock('./ipc', async (importOriginal) => {
      const actual = await importOriginal<Record<string, unknown>>();
      return {
        ...actual,
        ipcBrushLibraryWrite: vi.fn(async (name: string, mask: Uint8Array) => {
          const digest = createHash('sha256').update(mask as unknown as Uint8Array).digest('hex');
          writes.push(digest);
          const existing = rustRows.get(digest);
          if (existing) return { ok: true, data: existing };
          const row = {
            id: `wc/custom-${digest.slice(0, 12)}`,
            name,
            digest,
            textureRotation: 0,
            createdAt: new Date().toISOString(),
            tip: 1, aspect: 1, rotation: 1, sizeCurve: 1,
            scatter: 1, capacity: 1, grain: 1, wetRound: 1,
          };
          rustRows.set(digest, row);
          return { ok: true, data: row };
        }),
      };
    });

    Object.defineProperty(globalThis, 'window', {
      value: {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
        setTimeout: (handler: () => void, timeout: number) => setTimeout(handler, timeout),
        clearTimeout: (handle: ReturnType<typeof setTimeout>) => clearTimeout(handle),
        __TAURI_INTERNALS__: { invoke: vi.fn(async () => undefined), transformCallback: vi.fn(() => 1), unregisterCallback: vi.fn() },
      },
      writable: true,
      configurable: true,
    });

    const bridge = await import('./physicPaintBridge');
    const catalogStore = await import('../stores/aquarelleBrushCatalog');
    const types = await import('../types/physicPaint');
    const brushes = await import('@efxlab/efx-watercolor/brushes');

    const us = (t: number) => Math.round(t * 1000) / 1000;
    const now = () => performance.now();

    const cleanup = await bridge.installPhysicPaintBrushImportListener();
    const ledger: LedgerRow[] = [];
    const K = 12;

    try {
      for (let index = 0; index < K; index += 1) {
        const seed = index + 1;
        const file = fileOf(pngOf(seed), `probe-${seed}.png`);
        const t0 = now();
        const result = await brushes.importTip(file, {
          decode: fakeDecode,
          register: async ({ mask, name }: { mask: Uint8Array; name: string }) => {
            const answer = await bridge.requestPhysicPaintBrushImport(mask, name);
            return answer.ok && answer.entry ? answer.entry : null;
          },
        });
        const roundTripMs = now() - t0;
        // Drive the REAL studio-side boundary guards the moment the answer lands.
        const catalogEmits = emits.filter((entry) => entry.event === 'physic-paint:brush-catalog');
        const lastCatalog = catalogEmits[catalogEmits.length - 1]?.payload as
          | { entries: unknown[]; libraryRevision: number }
          | undefined;
        const guardMs = lastCatalog === undefined ? 0 : (() => {
          const g0 = now();
          const accepted = types.isPhysicPaintBrushCatalogPayload(lastCatalog);
          const elapsed = now() - g0;
          expect(accepted, 'the published catalog must pass the studio wire guard').toBe(true);
          return elapsed;
        })();
        const b0 = now();
        const rebuilt = catalogStore.buildBrushCatalogPayload(catalogStore.libraryRevision.peek());
        const buildMs = now() - b0;
        const catalogBytes = lastCatalog === undefined ? 0 : JSON.stringify(lastCatalog).length;
        ledger.push({
          index: seed,
          ok: result.ok,
          reason: result.ok ? undefined : (result as { reason: string }).reason,
          roundTripMs: us(roundTripMs),
          stageCs: 0,
          catalogBytes,
          catalogEntries: rebuilt.entries.length,
          catalogRevision: rebuilt.libraryRevision,
          buildMs: us(buildMs),
          guardMs: us(guardMs),
        });
        expect(result.ok, `import ${seed} must land through the real pipeline`).toBe(true);
      }

      // Same file immediately re-imported: the Rust dedupe short-circuit.
      const before = writes.length;
      const tRetry = now();
      const retry = await brushes.importTip(fileOf(pngOf(3), 'probe-3.png'), {
        decode: fakeDecode,
        register: async ({ mask, name }: { mask: Uint8Array; name: string }) => {
          const answer = await bridge.requestPhysicPaintBrushImport(mask, name);
          return answer.ok && answer.entry ? answer.entry : null;
        },
      });
      console.log('[tip-import evidence] dedupe retry', Math.round(now() - tRetry), 'ms ok=', (retry as { ok: boolean }).ok);
      expect(retry.ok).toBe(true);
      expect(rustRows.size, 'dedupe never mints a second row').toBe(K);
      expect(writes.length, 'dedupe still asked rust').toBe(before + 1);
    } finally {
      cleanup();
    }

    const first = ledger[0]!;
    const last = ledger[ledger.length - 1]!;
    console.log('[tip-import evidence] ledger', JSON.stringify(ledger, null, 2));
    console.log('[tip-import evidence] catalog grew from', first.catalogBytes, 'B to', last.catalogBytes, 'B in', K, 'imports');
    console.log('[tip-import evidence] build cost', first.buildMs, 'ms ->', last.buildMs, 'ms; guard cost', first.guardMs, 'ms ->', last.guardMs, 'ms');
    console.log('[tip-import evidence] round trip', first.roundTripMs, 'ms ->', last.roundTripMs, 'ms');
    expect(last.catalogEntries).toBe(K);
  }, 60_000);
});
