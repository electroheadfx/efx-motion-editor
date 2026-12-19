import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MceDecalSet } from '../types/project';

const { invoke, listen, unlisten } = vi.hoisted(() => ({
  invoke: vi.fn(),
  listen: vi.fn(),
  unlisten: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  isTauri: () => true,
  invoke,
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen,
}));

import {
  DECAL_CONVERSION_CANCELLED_ERROR,
  DECAL_CONVERSION_PROGRESS_EVENT,
  cancelDecalConversion,
  cancelDecalConversionInBatch,
  clearDecalConversionCancels,
  convertDecalPack,
  finishDecalConversionBatch,
  isDecalConversionProgress,
  registerDecalConversionBatch,
  removeDecalSetFiles,
  resolveDecalPackFolder,
  subscribeDecalConversionProgress,
} from './decalConversion';

const decalSet: MceDecalSet = {
  id: 'xflqebws',
  name: 'Bunker Concrete Damage',
  folder_path: '/tmp/decal-pack',
  maps: {
    diffuse: { path: '/tmp/decal-pack/xflqebws_4K_Diffuse.webp', color_space: 'sRGB' },
    specular: { path: '/tmp/decal-pack/xflqebws_4K_Specular.webp', color_space: 'sRGB' },
    gloss: { path: '/tmp/decal-pack/xflqebws_4K_Gloss.webp', color_space: 'Linear' },
    ao: { path: '/tmp/decal-pack/xflqebws_4K_AO.webp', color_space: 'sRGB' },
    normal: { path: '/tmp/decal-pack/xflqebws_4K_Normal.webp', color_space: 'Linear' },
    height: { path: '/tmp/decal-pack/xflqebws_4K_Height.webp', color_space: 'Linear' },
  },
  thumbnail_path: '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
  width: 4096,
  height: 4096,
};

type ProgressHandler = (event: { payload: unknown }) => void;

describe('convertDecalPack (Phase 65 decal conversion seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes convert_decal_pack with camelCase args and returns the outcome', async () => {
    const outcome = { converted: true, decal_set: decalSet };
    invoke.mockResolvedValueOnce(outcome);

    const result = await convertDecalPack('/tmp/decal-pack/xflqebws.json', null);

    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('convert_decal_pack', {
      jsonPath: '/tmp/decal-pack/xflqebws.json',
      existing: null,
      batchId: null,
    });
    expect(result).toEqual({ ok: true, data: outcome });
  });

  it('passes an existing decal_set and optional batch id through for re-run detection', async () => {
    invoke.mockResolvedValueOnce({ converted: false, decal_set: decalSet });

    await convertDecalPack('/tmp/decal-pack/xflqebws.json', decalSet);

    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('convert_decal_pack', {
      jsonPath: '/tmp/decal-pack/xflqebws.json',
      existing: decalSet,
      batchId: null,
    });

    invoke.mockResolvedValueOnce({ converted: false, decal_set: decalSet });
    await convertDecalPack('/tmp/decal-pack/xflqebws.json', decalSet, 3);
    expect(invoke).toHaveBeenLastCalledWith('convert_decal_pack', {
      jsonPath: '/tmp/decal-pack/xflqebws.json',
      existing: decalSet,
      batchId: 3,
    });
  });

  it('maps a rejected invoke to ok false with the error string', async () => {
    invoke.mockRejectedValueOnce(new Error('decal pack: missing map basecolor'));

    const result = await convertDecalPack('/tmp/decal-pack/missing.json');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('decal pack: missing map basecolor');
    }
  });

  it('removeDecalSetFiles invokes remove_decal_set with a copied output path list and maps rejections', async () => {
    invoke.mockResolvedValueOnce(null);
    const outputPaths = ['/tmp/decal-pack/a_Diffuse.webp', '/tmp/decal-pack/a_Diffuse_thumb.webp'];
    const result = await removeDecalSetFiles('/tmp/decal-pack', outputPaths);

    expect(result).toEqual({ ok: true, data: null });
    expect(invoke).toHaveBeenCalledWith('remove_decal_set', {
      folderPath: '/tmp/decal-pack',
      outputPaths,
    });
    expect(invoke.mock.calls[0][1].outputPaths).not.toBe(outputPaths);

    invoke.mockRejectedValueOnce(new Error('decal pack: refusing to remove output outside pack folder'));
    const failed = await removeDecalSetFiles('/tmp/decal-pack', outputPaths);
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.error).toContain('outside pack folder');
  });
});

describe('isDecalConversionProgress (Phase 65 progress guard)', () => {
  it('accepts the exact payload shape with percent 0..100 integers', () => {
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: 0 })).toBe(true);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: 100 })).toBe(true);
  });

  it('rejects extra or missing keys, empty paths, and out-of-range percents', () => {
    expect(isDecalConversionProgress(null)).toBe(false);
    expect(isDecalConversionProgress([])).toBe(false);
    expect(isDecalConversionProgress('nope')).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json' })).toBe(false);
    expect(isDecalConversionProgress({ percent: 10 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: 10, extra: 1 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '', percent: 10 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: 7, percent: 10 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: 10.5 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: -1 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: 101 })).toBe(false);
    expect(isDecalConversionProgress({ jsonPath: '/tmp/a.json', percent: '10' })).toBe(false);
  });
});

describe('subscribeDecalConversionProgress (Phase 65 progress seam)', () => {
  let handler: ProgressHandler | null;

  beforeEach(() => {
    listen.mockReset();
    unlisten.mockReset();
    handler = null;
    listen.mockImplementation(async (_eventName: string, next: ProgressHandler) => {
      handler = next;
      return unlisten;
    });
  });

  it('delivers valid payloads, ignores invalid ones, and disposes unlisten once', async () => {
    const received: unknown[] = [];
    const dispose = subscribeDecalConversionProgress((payload) => received.push(payload));
    await vi.waitFor(() => expect(listen).toHaveBeenCalledTimes(1));
    expect(listen).toHaveBeenCalledWith(DECAL_CONVERSION_PROGRESS_EVENT, expect.any(Function));
    expect(handler).not.toBeNull();

    const deliver = handler as ProgressHandler;
    deliver({ payload: { jsonPath: '/tmp/a.json', percent: 35 } });
    deliver({ payload: { jsonPath: '/tmp/a.json', percent: 101 } });
    deliver({ payload: { jsonPath: '/tmp/a.json', percent: 50, extra: true } });
    deliver({ payload: { jsonPath: '', percent: 50 } });
    deliver({ payload: { jsonPath: '/tmp/a.json', percent: 12.5 } });
    deliver({ payload: null });
    expect(received).toEqual([{ jsonPath: '/tmp/a.json', percent: 35 }]);

    dispose();
    dispose();
    expect(unlisten).toHaveBeenCalledTimes(1);
  });

  it('unlistens immediately when disposed before listen resolves', async () => {
    let resolveListen!: (dispose: () => void) => void;
    listen.mockImplementationOnce(
      () => new Promise<() => void>((resolve) => {
        resolveListen = resolve;
      }),
    );
    const dispose = subscribeDecalConversionProgress(() => {});
    await vi.waitFor(() => expect(listen).toHaveBeenCalledTimes(1));
    dispose();
    expect(unlisten).not.toHaveBeenCalled();

    resolveListen(unlisten);
    await vi.waitFor(() => expect(unlisten).toHaveBeenCalledTimes(1));
    dispose();
    expect(unlisten).toHaveBeenCalledTimes(1);
  });
});

describe('cancelDecalConversion (Phase 65 cancel seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes cancel_decal_conversion with jsonPath and surfaces errors', async () => {
    invoke.mockResolvedValueOnce(null);
    const ok = await cancelDecalConversion('/tmp/a.json');
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('cancel_decal_conversion', {
      jsonPath: '/tmp/a.json',
    });
    expect(ok).toEqual({ ok: true, data: null });

    invoke.mockRejectedValueOnce(new Error('decal conversion: registry error'));
    const failed = await cancelDecalConversion('/tmp/a.json');
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal conversion: registry error');
    }
  });
});

describe('DECAL_CONVERSION_CANCELLED_ERROR (Phase 65 CR-02 shared cancelled literal)', () => {
  it('equals decal conversion cancelled and matches the Rust CANCELLED_ERROR declaration', () => {
    expect(DECAL_CONVERSION_CANCELLED_ERROR).toBe('decal conversion cancelled');
    const rustSource = readFileSync(
      fileURLToPath(new URL('../../src-tauri/src/services/decal_conversion.rs', import.meta.url)),
      'utf8',
    );
    expect(rustSource).toContain(
      'pub(crate) const CANCELLED_ERROR: &str = "decal conversion cancelled";',
    );
  });
});

describe('clearDecalConversionCancels (Phase 65 CR-02 pending cancel clear seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes clear_decal_conversion_cancels with a copied paths array and maps rejections', async () => {
    const paths = ['/tmp/decal-pack/a.json', '/tmp/decal-pack/b.json'];
    invoke.mockResolvedValueOnce(null);
    const ok = await clearDecalConversionCancels(paths);
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('clear_decal_conversion_cancels', { paths });
    const args = invoke.mock.calls[0][1] as { paths: string[] };
    expect(args.paths).not.toBe(paths);
    expect(args.paths).toEqual(paths);
    expect(ok).toEqual({ ok: true, data: null });

    invoke.mockRejectedValueOnce(new Error('decal conversion: registry error'));
    const failed = await clearDecalConversionCancels(paths);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal conversion: registry error');
    }
  });
});

describe('registerDecalConversionBatch (Phase 65 CR-06 batch registration seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes register_decal_conversion_batch with a copied paths array and maps rejections', async () => {
    const paths = ['/tmp/decal-pack/a.json', '/tmp/decal-pack/b.json'];
    invoke.mockResolvedValueOnce(7);
    const ok = await registerDecalConversionBatch(paths);
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('register_decal_conversion_batch', { paths });
    const args = invoke.mock.calls[0][1] as { paths: string[] };
    expect(args.paths).not.toBe(paths);
    expect(args.paths).toEqual(paths);
    expect(ok).toEqual({ ok: true, data: 7 });

    invoke.mockRejectedValueOnce(new Error('decal conversion: registry error'));
    const failed = await registerDecalConversionBatch(paths);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal conversion: registry error');
    }
  });
});

describe('cancelDecalConversionInBatch (Phase 65 CR-08 batch-scoped cancel seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes cancel_decal_conversion_in_batch with jsonPath and batchId and maps rejections', async () => {
    invoke.mockResolvedValueOnce(null);
    const ok = await cancelDecalConversionInBatch('/tmp/a.json', 4);
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('cancel_decal_conversion_in_batch', {
      jsonPath: '/tmp/a.json',
      batchId: 4,
    });
    expect(ok).toEqual({ ok: true, data: null });

    invoke.mockRejectedValueOnce(new Error('decal conversion: registry error'));
    const failed = await cancelDecalConversionInBatch('/tmp/a.json', 4);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal conversion: registry error');
    }
  });
});

describe('finishDecalConversionBatch (Phase 65 CR-08 batch finish seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes finish_decal_conversion_batch with batchId and maps rejections', async () => {
    invoke.mockResolvedValueOnce(null);
    const ok = await finishDecalConversionBatch(9);
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('finish_decal_conversion_batch', { batchId: 9 });
    expect(ok).toEqual({ ok: true, data: null });

    invoke.mockRejectedValueOnce(new Error('decal conversion: registry error'));
    const failed = await finishDecalConversionBatch(9);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal conversion: registry error');
    }
  });
});

describe('resolveDecalPackFolder (Phase 65 WR-13 normalized folder seam)', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('invokes resolve_decal_pack_folder with jsonPath, returns the folder and maps rejections', async () => {
    invoke.mockResolvedValueOnce('/private/tmp/decal-pack');
    const resolved = await resolveDecalPackFolder('/tmp/decal-pack/original_quixel_files/xflqebws.json');
    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('resolve_decal_pack_folder', {
      jsonPath: '/tmp/decal-pack/original_quixel_files/xflqebws.json',
    });
    expect(resolved).toEqual({ ok: true, data: '/private/tmp/decal-pack' });

    invoke.mockRejectedValueOnce(new Error('decal pack: JSON file not found'));
    const failed = await resolveDecalPackFolder('/tmp/decal-pack/missing.json');
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('decal pack: JSON file not found');
    }
  });
});
