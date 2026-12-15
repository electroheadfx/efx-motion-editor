import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MceDecalSet } from '../types/project';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));

vi.mock('@tauri-apps/api/core', () => ({
  isTauri: () => true,
  invoke,
}));

import { convertDecalPack } from './decalConversion';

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
    });
    expect(result).toEqual({ ok: true, data: outcome });
  });

  it('passes an existing decal_set through for re-run detection', async () => {
    invoke.mockResolvedValueOnce({ converted: false, decal_set: decalSet });

    await convertDecalPack('/tmp/decal-pack/xflqebws.json', decalSet);

    expect(invoke.mock.calls.length).toBe(1);
    expect(invoke).toHaveBeenCalledWith('convert_decal_pack', {
      jsonPath: '/tmp/decal-pack/xflqebws.json',
      existing: decalSet,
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
});
