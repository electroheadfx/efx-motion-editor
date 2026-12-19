// ============================================================
//  physicsPaintDecalReliefPreview.test.ts — 67-UAT-2: the
//  pre-paint ghost preview's emboss port + the shader drift
//  guard + the preview map loader.
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createDecalReliefPreviewMapLoader,
  DECAL_PREVIEW_EMBOSS_GAIN,
  DECAL_PREVIEW_EMBOSS_SHADE_FLOOR,
  DECAL_PREVIEW_EMBOSS_SHADE_MAX,
  DECAL_PREVIEW_EMBOSS_STRIDE,
  DECAL_PREVIEW_RELIEF_BUMP,
  DECAL_PREVIEW_SPEC_DEPTH_HI,
  DECAL_PREVIEW_SPEC_DEPTH_LO,
  DECAL_PREVIEW_SPEC_GLOSS,
  decalReliefShadeRaster,
  renderDecalReliefPreviewPixels,
} from './physicsPaintDecalReliefPreview';

const SHADERS_SOURCE = readFileSync(
  fileURLToPath(new URL('../../../../../packages/efx-watercolor/src/playground/shaders.ts', import.meta.url)),
  'utf8',
);
const ENGINE_SOURCE = readFileSync(
  fileURLToPath(new URL('../../../../../packages/efx-watercolor/src/playground/Engine.ts', import.meta.url)),
  'utf8',
);

function solidRaster(width: number, height: number, r: number, g: number, b: number, a: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = a;
  }
  return out;
}

describe('decal relief preview — the shader drift guard (67-UAT-2)', () => {
  it('mirrors the emboss constants the display shader compiles', () => {
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_GAIN = ${DECAL_PREVIEW_EMBOSS_GAIN};`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_SHADE_FLOOR = ${DECAL_PREVIEW_EMBOSS_SHADE_FLOOR};`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_SHADE_MAX = ${DECAL_PREVIEW_EMBOSS_SHADE_MAX};`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_STRIDE = ${DECAL_PREVIEW_EMBOSS_STRIDE}.0;`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_SPEC_GLOSS = ${DECAL_PREVIEW_SPEC_GLOSS}.0;`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_SPEC_DEPTH_LO = ${DECAL_PREVIEW_SPEC_DEPTH_LO};`);
    expect(SHADERS_SOURCE).toContain(`const float EMBOSS_SPEC_DEPTH_HI = ${DECAL_PREVIEW_SPEC_DEPTH_HI};`);
    // The port assumes spec gain 1.0 — pin it.
    expect(SHADERS_SOURCE).toContain('const float EMBOSS_SPEC_GAIN = 1.0;');
    expect(ENGINE_SOURCE).toContain('const RELIEF_BUMP = 1.0;');
    expect(DECAL_PREVIEW_RELIEF_BUMP).toBe(1.0);
  });

  it('mirrors the mode-5 shade export encoding the fold consumes', () => {
    expect(SHADERS_SOURCE).toContain(
      'o = vec4(floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, clamp(crestGlint, 0.0, 1.0), 0.0, 1.0);',
    );
    // The gained shade normal the preview also applies.
    expect(SHADERS_SOURCE).toContain(
      'vec3 nShade = uDecalNormalOn > 0.5 ? normalize(vec3(((l - r) * uReliefBump + dn.x) * DECAL_SHADE_GAIN, ((b - t) * uReliefBump + dn.y) * DECAL_SHADE_GAIN, 1.0)) : n;',
    );
  });
});

describe('decalReliefShadeRaster (67-UAT-2)', () => {
  const light = { azimuth: 125, elevation: 75, intensity: 2 };

  it('is neutral on a flat field (the 128-encoded normal bias is within one byte) with glint 0', () => {
    const height = solidRaster(5, 5, 128, 128, 128, 255);
    const normal = solidRaster(5, 5, 128, 128, 255, 255);
    const shade = decalReliefShadeRaster(height, normal, 5, 5, 1, 1, light);
    expect(shade).not.toBeNull();
    for (let i = 0; i < shade!.length; i += 4) {
      // 128/255·2−1 = +0.0039 — the unorm normal encoding's tiny bias: at
      // most one shade byte and a sub-byte glint rounding.
      expect(Math.abs(shade![i]! - 128)).toBeLessThanOrEqual(1);
      expect(shade![i + 1]).toBeLessThanOrEqual(1);
    }
  });

  it('brightens a height ramp rising toward the light-facing side and darkens the other', () => {
    const width = 9;
    const height = 3;
    const heightRaster = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        heightRaster[i] = x * 1; // gentle ramp rising with x (1 byte per texel)
        heightRaster[i + 1] = 0;
        heightRaster[i + 2] = 0;
        heightRaster[i + 3] = 255;
      }
    }
    const normal = solidRaster(width, height, 128, 128, 255, 255);
    const shade = decalReliefShadeRaster(heightRaster, normal, width, height, 1, 1, light);
    expect(shade).not.toBeNull();
    // Middle texel: l−r < 0 → tilt toward −x; L.x is negative at az 125° → lit.
    const mid = (1 * width + 4) * 4;
    expect(shade![mid]).toBeGreaterThan(128);
    // Flipped ramp (falling with x) tilts toward +x → shadowed.
    const flipped = new Uint8ClampedArray(heightRaster.length);
    for (let i = 0; i < heightRaster.length; i += 4) {
      flipped[i] = 255 - heightRaster[i]!;
      flipped[i + 3] = 255;
    }
    const flippedShade = decalReliefShadeRaster(flipped, normal, width, height, 1, 1, light);
    expect(flippedShade![mid]).toBeLessThan(128);
  });

  it('the normal detail tilts the shade and the stride scales the height slope', () => {
    const width = 5;
    const height = 5;
    const heightRaster = solidRaster(width, height, 128, 128, 128, 255);
    const flat = solidRaster(width, height, 128, 128, 255, 255);
    // Equal-magnitude mirror tilts: R 120 → nx < 0 (toward the light at az
    // 125°), R 136 → nx > 0 (away) — the toward-light texel stays brighter.
    const toward = solidRaster(width, height, 120, 128, 255, 255);
    const away = solidRaster(width, height, 136, 128, 255, 255);
    const towardShade = decalReliefShadeRaster(heightRaster, toward, width, height, 1, 1, light)!;
    const awayShade = decalReliefShadeRaster(heightRaster, away, width, height, 1, 1, light)!;
    expect(towardShade[0]).toBeGreaterThan(awayShade[0]!);

    // A ramp with stride 2 has the double slope of stride 1.
    const ramp = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        ramp[i] = x * 1;
        ramp[i + 3] = 255;
      }
    }
    const one = decalReliefShadeRaster(ramp, flat, width, height, 1, 1, light, 1)!;
    const two = decalReliefShadeRaster(ramp, flat, width, height, 1, 1, light, 2)!;
    const mid = (2 * width + 2) * 4;
    expect(Math.abs(two[mid]! - 128)).toBeGreaterThan(Math.abs(one[mid]! - 128));
  });

  it('guards depth, dimensions and buffer lengths', () => {
    const height = solidRaster(3, 3, 128, 128, 128, 255);
    const normal = solidRaster(3, 3, 128, 128, 255, 255);
    expect(decalReliefShadeRaster(height, normal, 3, 3, 0, 1, light)).toBeNull();
    expect(decalReliefShadeRaster(height, normal, 0, 3, 1, 1, light)).toBeNull();
    expect(decalReliefShadeRaster(height, normal, 3, 3, 1, 1, light)).not.toBeNull();
    expect(decalReliefShadeRaster(new Uint8ClampedArray(8), normal, 3, 3, 1, 1, light)).toBeNull();
    expect(decalReliefShadeRaster(height, new Uint8ClampedArray(8), 3, 3, 1, 1, light)).toBeNull();
  });
});

describe('renderDecalReliefPreviewPixels guards (67-UAT-2)', () => {
  const fakeImage = { width: 4, height: 4 };
  const base = {
    image: fakeImage,
    heightImage: fakeImage,
    normalImage: fakeImage,
    aoImage: null,
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    projectWidth: 100,
    width: 4,
    height: 4,
    reliefDepth: 0.5,
    opacity: 1,
  };

  it('returns null on a non-positive depth, bad dims or a bad projectWidth (before any DOM work)', () => {
    expect(renderDecalReliefPreviewPixels({ ...base, reliefDepth: 0 })).toBeNull();
    expect(renderDecalReliefPreviewPixels({ ...base, reliefDepth: Number.NaN })).toBeNull();
    expect(renderDecalReliefPreviewPixels({ ...base, width: 0 })).toBeNull();
    expect(renderDecalReliefPreviewPixels({ ...base, height: 1.5 })).toBeNull();
    expect(renderDecalReliefPreviewPixels({ ...base, projectWidth: 0 })).toBeNull();
    expect(renderDecalReliefPreviewPixels({ ...base, opacity: 0 })).toBeNull();
  });

  it('fails soft to null when no canvas document exists', () => {
    vi.stubGlobal('document', undefined);
    expect(renderDecalReliefPreviewPixels({ ...base, opacity: 1 })).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('createDecalReliefPreviewMapLoader (67-UAT-2)', () => {
  const decode = (tag: string) => ({ width: 8, height: 8, tag });

  it('loads Height + Normal + AO once per URL and returns them together', async () => {
    const loaded: string[] = [];
    const loader = createDecalReliefPreviewMapLoader({
      resolveHeightUrl: (ref) => (ref === 'ref-a' ? 'url-height' : null),
      resolveNormalUrl: (ref) => (ref === 'ref-a' ? 'url-normal' : null),
      resolveAoUrl: (ref) => (ref === 'ref-a' ? 'url-ao' : null),
      loadImage: async (url) => {
        loaded.push(url);
        return decode(url);
      },
    });
    const first = await loader('ref-a');
    expect(first).not.toBeNull();
    expect(first!.height).toEqual(decode('url-height'));
    expect(first!.normal).toEqual(decode('url-normal'));
    expect(first!.ao).toEqual(decode('url-ao'));
    const second = await loader('ref-a');
    expect(second).toBe(first);
    expect(loaded).toEqual(['url-height', 'url-normal', 'url-ao']);
  });

  it('keeps AO optional (null) and fails closed when Height or Normal is missing', async () => {
    const noAo = createDecalReliefPreviewMapLoader({
      resolveHeightUrl: () => 'url-height',
      resolveNormalUrl: () => 'url-normal',
      resolveAoUrl: () => null,
      loadImage: async (url) => decode(url),
    });
    const maps = await noAo('ref-a');
    expect(maps).not.toBeNull();
    expect(maps!.ao).toBeNull();

    const noNormal = createDecalReliefPreviewMapLoader({
      resolveHeightUrl: () => 'url-height',
      resolveNormalUrl: () => null,
      resolveAoUrl: () => null,
      loadImage: async (url) => decode(url),
    });
    await expect(noNormal('ref-a')).resolves.toBeNull();
  });

  it('never rejects when a resolver or the loader throws', async () => {
    const throwingResolver = createDecalReliefPreviewMapLoader({
      resolveHeightUrl: () => {
        throw new Error('boom');
      },
      resolveNormalUrl: () => 'url-normal',
      resolveAoUrl: () => null,
      loadImage: async () => null,
    });
    await expect(throwingResolver('ref-a')).resolves.toBeNull();
    const throwingLoader = createDecalReliefPreviewMapLoader({
      resolveHeightUrl: () => 'url-height',
      resolveNormalUrl: () => 'url-normal',
      resolveAoUrl: () => null,
      loadImage: async () => {
        throw new Error('fetch boom');
      },
    });
    await expect(throwingLoader('ref-a')).resolves.toBeNull();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
