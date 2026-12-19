// ============================================================
//  physicsPaintDecalReliefPreview.ts — 67-UAT-2: the pre-paint
//  decal relief preview (the reference ghost's bump) and the
//  pure CPU port of the display shader's decal emboss.
//
//  Before the Photo Reference dialog's Paint records an
//  AquarellePhotoEvent, the ghost draws the placement on the
//  studio canvas at `track.opacity`. With a decal set (Height +
//  Normal + AO maps) and reliefDepth > 0 the ghost instead draws
//  what the bake WILL produce for that placement:
//
//    relief field  c = depth · mask · H        (decalReliefFS, no
//                  paper tooth — the preview has no paper sample)
//    normal field  nx,ny = normalRaster.xy · clamp(mask·opacity·depth)
//                  (decalNormalFS blend weight w)
//    emboss        the display shader's neutral emboss, both arms:
//                  EMBOSS_STRIDE 2, EMBOSS_GAIN 2.3, floor 0.35,
//                  max 1.5, the spec band 0.05..0.35, gloss 16,
//                  light L from the document's LightSettings, the
//                  half-vector H = normalize(L + V) — PLUS the
//                  DECAL_NORMAL_GAIN detail and the 67-UAT-2
//                  DECAL_SHADE_GAIN tilt gain on the diffuse normal
//    fold          shadeStampBytes — the bake's OWN stamp fold
//                  (light level, AO, saturation, glint).
//
//  The EMBOSS_* literals below MIRROR the shader text — the drift
//  guard test scans shaders.ts so the two can never diverge.
// ============================================================

import { DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, DEFAULT_LIGHT } from '@efxlab/efx-watercolor';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { PhotoReferenceTransform } from '../../../efx-paint/document/efxPaintDocument';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import {
  createDecalHeightImageLoader,
  rasterizeDecalReliefPlacement,
  reorientDecalNormalRaster,
} from './physicsPaintDecalRelief';
import { shadeStampBytes } from './physicsPaintPhotoPlacementBake';
import { applyReferenceColorGrade, type ReferenceColorGrade } from './physicsPaintReferenceColorGrade';
import {
  composeStampPixels,
  renderReferenceStampPixels,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';

/** The display shader's emboss literals (shaders.ts — pinned by the test). */
export const DECAL_PREVIEW_EMBOSS_GAIN = 2.3;
export const DECAL_PREVIEW_EMBOSS_SHADE_FLOOR = 0.35;
export const DECAL_PREVIEW_EMBOSS_SHADE_MAX = 1.5;
export const DECAL_PREVIEW_EMBOSS_STRIDE = 2;
export const DECAL_PREVIEW_SPEC_GLOSS = 16;
export const DECAL_PREVIEW_SPEC_DEPTH_LO = 0.05;
export const DECAL_PREVIEW_SPEC_DEPTH_HI = 0.35;
/** Engine RELIEF_BUMP (Engine.ts) — the emboss normal's fixed bump. */
export const DECAL_PREVIEW_RELIEF_BUMP = 1.0;

/** The preview raster long edge is capped here (the ghost is a preview). */
export const DECAL_PREVIEW_MAX_EDGE = 1024;

export interface DecalReliefPreviewLight {
  readonly azimuth: number;
  readonly elevation: number;
  readonly intensity: number;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * The CPU port of the display shader's decal emboss, at the raster grid.
 *
 * `heightRaster` is the canvas-order Height raster (R = Height byte, A =
 * mask byte) and `normalRaster` the doc-frame re-oriented Normal raster
 * (R,G = encoded xy, A = mask). Returns canvas-order RGBA: R = the mode-5
 * shade byte (floor(128 + (shade − 1)·128 + 0.5)), G = round(clamp01(glint)
 * ·255), B = 0, A = 255. `stride` is the central-difference span in raster
 * texels (2 at 1:1 — the preview's scaled grid passes the scaled stride).
 * Null on non-positive/non-integer dims or a length mismatch.
 */
export function decalReliefShadeRaster(
  heightRaster: Uint8ClampedArray,
  normalRaster: Uint8ClampedArray,
  width: number,
  height: number,
  depth: number,
  opacity: number,
  light: DecalReliefPreviewLight = DEFAULT_LIGHT,
  stride: number = DECAL_PREVIEW_EMBOSS_STRIDE,
): Uint8Array | null {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return null;
  }
  const byteLength = width * height * 4;
  if (heightRaster.length !== byteLength || normalRaster.length !== byteLength) return null;
  if (!Number.isFinite(depth) || depth <= 0) return null;
  const clampedOpacity = Number.isFinite(opacity) ? clamp01(opacity) : 0;
  const step = Number.isFinite(stride) && stride >= 1 ? Math.round(stride) : 1;

  const texels = width * height;
  const field = new Float32Array(texels);
  const nxField = new Float32Array(texels);
  const nyField = new Float32Array(texels);
  for (let i = 0; i < texels; i += 1) {
    const a = i * 4;
    const hByte = heightRaster[a + 3] / 255;
    field[i] = depth * (hByte * clampedOpacity) * (heightRaster[a] / 255);
    const nMask = normalRaster[a + 3] / 255;
    const w = clamp01(nMask * clampedOpacity * depth);
    nxField[i] = ((normalRaster[a] / 255) * 2 - 1) * w;
    nyField[i] = ((normalRaster[a + 1] / 255) * 2 - 1) * w;
  }

  const az = (light.azimuth * Math.PI) / 180;
  const el = (light.elevation * Math.PI) / 180;
  const lx = Math.cos(el) * Math.cos(az);
  const ly = Math.cos(el) * Math.sin(az);
  const lz = Math.sin(el);
  const hLen = Math.hypot(lx, ly, lz + 1);
  const hx = lx / hLen;
  const hy = ly / hLen;
  const hz = (lz + 1) / hLen;
  const intensity = Number.isFinite(light.intensity) ? light.intensity : DEFAULT_LIGHT.intensity;
  const hzPow = Math.pow(hz, DECAL_PREVIEW_SPEC_GLOSS);

  const out = new Uint8Array(byteLength);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    const yb = Math.min(height - 1, y + step);
    const yt = Math.max(0, y - step);
    for (let x = 0; x < width; x += 1) {
      const i = row + x;
      const xl = Math.max(0, x - step);
      const xr = Math.min(width - 1, x + step);
      const l = field[row + xl];
      const r = field[row + xr];
      const b = field[yb * width + x];
      const t = field[yt * width + x];
      const tx = (l - r) * DECAL_PREVIEW_RELIEF_BUMP + nxField[i]! * DECAL_NORMAL_GAIN;
      const ty = (b - t) * DECAL_PREVIEW_RELIEF_BUMP + nyField[i]! * DECAL_NORMAL_GAIN;
      const inv = 1 / Math.sqrt(tx * tx + ty * ty + 1);
      const nx = tx * inv;
      const ny = ty * inv;
      const nz = inv;
      // 67-UAT-2: the diffuse shade reads the steeper (gained) tilt; the
      // crest glint keeps the unscaled emboss normal n.
      const gx = tx * DECAL_SHADE_GAIN;
      const gy = ty * DECAL_SHADE_GAIN;
      const invS = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const dotL = gx * invS * lx + gy * invS * ly + invS * lz;
      const litDelta = intensity * (dotL - lz) * DECAL_PREVIEW_RELIEF_BUMP * DECAL_PREVIEW_EMBOSS_GAIN;
      const shade = clamp(
        1 + litDelta,
        DECAL_PREVIEW_EMBOSS_SHADE_FLOOR,
        DECAL_PREVIEW_EMBOSS_SHADE_MAX,
      );
      const shadeByte = clamp(Math.floor(128 + (shade - 1) * 128 + 0.5), 0, 255);
      const specGate = smoothstep(DECAL_PREVIEW_SPEC_DEPTH_LO, DECAL_PREVIEW_SPEC_DEPTH_HI, field[i]!);
      const dotH = Math.max(nx * hx + ny * hy + nz * hz, 0);
      const glint = clamp01(
        intensity *
          DECAL_PREVIEW_RELIEF_BUMP *
          specGate *
          Math.max(Math.pow(dotH, DECAL_PREVIEW_SPEC_GLOSS) - hzPow, 0),
      );
      const o = i * 4;
      out[o] = shadeByte;
      out[o + 1] = Math.round(glint * 255);
      out[o + 2] = 0;
      out[o + 3] = 255;
    }
  }
  return out;
}

export interface DecalReliefPreviewInput {
  readonly image: ReferenceStampSource;
  readonly heightImage: ReferenceStampSource;
  readonly normalImage: ReferenceStampSource;
  readonly aoImage: ReferenceStampSource | null;
  readonly transform: PhotoReferenceTransform;
  /** projectWidth at record time — the preview's zoom = width / projectWidth. */
  readonly projectWidth: number;
  /** Preview raster dimensions (the ghost canvas or its capped scale). */
  readonly width: number;
  readonly height: number;
  readonly reliefDepth: number;
  readonly opacity: number;
  /** 67-UAT-2: the reference's colour grade (Hue / Contrast / Exposure) — applied to the diffuse stamp before the fold, like the bake. */
  readonly colorGrade?: Partial<ReferenceColorGrade> | null;
  readonly light?: DecalReliefPreviewLight | null;
  /** Central-difference stride in raster texels (2 at 1:1). */
  readonly stride?: number;
}

export interface DecalReliefPreviewPixels {
  readonly pixels: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

/**
 * Render the pre-paint decal relief preview: the placed diffuse stamp,
 * embossed by `decalReliefShadeRaster` and folded by the bake's own
 * `shadeStampBytes` (light level, AO, saturation, glint). Output RGBA
 * carries the stamp presence (alpha × clamped opacity) in the alpha
 * channel so a source-over draw reproduces the ghost's look. Null on any
 * guard failure (fail-soft — the ghost falls back to the plain image).
 */
export function renderDecalReliefPreviewPixels(
  input: DecalReliefPreviewInput,
): DecalReliefPreviewPixels | null {
  const { width, height } = input;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return null;
  }
  if (!Number.isFinite(input.reliefDepth) || input.reliefDepth <= 0) return null;
  if (!Number.isFinite(input.projectWidth) || input.projectWidth <= 0) return null;
  if (!Number.isFinite(input.opacity) || input.opacity <= 0) return null;
  try {
    const placement: Pick<AquarellePhotoEvent, 'transform' | 'projectWidth'> = {
      transform: input.transform,
      projectWidth: input.projectWidth,
    };
    const heightRaster = rasterizeDecalReliefPlacement(placement, input.heightImage, width, height);
    if (heightRaster === null) return null;
    const normalRaw = rasterizeDecalReliefPlacement(placement, input.normalImage, width, height);
    if (normalRaw === null) return null;
    const normalRaster = reorientDecalNormalRaster(
      normalRaw,
      width,
      height,
      input.transform.rotation,
      input.transform.scaleX,
      input.transform.scaleY,
    );
    if (normalRaster === null) return null;
    const aoRaster = input.aoImage === null
      ? null
      : rasterizeDecalReliefPlacement(placement, input.aoImage, width, height);
    const zoom = width / input.projectWidth;
    const draw = resolveReferenceDrawPlacement(
      input.transform,
      input.image.width,
      input.image.height,
      zoom,
      width,
      height,
    );
    const diffuseRaw = renderReferenceStampPixels(input.image, draw, width, height);
    // 67-UAT-2: the colour grade lands on the diffuse stamp BEFORE the fold —
    // the same order the bake applies it (grade the source, then emboss/AO).
    const diffusePx = applyReferenceColorGrade(diffuseRaw, input.colorGrade);
    const shadeRaster = decalReliefShadeRaster(
      heightRaster,
      normalRaster,
      width,
      height,
      input.reliefDepth,
      input.opacity,
      input.light ?? DEFAULT_LIGHT,
      input.stride ?? DECAL_PREVIEW_EMBOSS_STRIDE,
    );
    if (shadeRaster === null) return null;
    const byteLength = width * height * 4;
    const stampT = composeStampPixels(
      new Uint8Array(byteLength).fill(255),
      diffusePx,
      width,
      height,
      input.opacity,
    );
    const clampedOpacity = clamp01(input.opacity);
    const presence = new Uint8Array(byteLength);
    for (let i = 0; i < byteLength; i += 4) {
      const byte = clampByte(diffusePx[i + 3]! * clampedOpacity);
      presence[i] = byte;
      presence[i + 1] = byte;
      presence[i + 2] = byte;
      presence[i + 3] = byte;
    }
    const occlusion = aoRaster === null
      ? null
      : composeStampPixels(
          new Uint8Array(byteLength).fill(255),
          aoRaster,
          width,
          height,
          input.opacity,
        );
    const lit = shadeStampBytes(stampT, shadeRaster, width, height, presence, occlusion);
    const pixels = new Uint8ClampedArray(byteLength);
    for (let i = 0; i < byteLength; i += 4) {
      pixels[i] = lit[i]!;
      pixels[i + 1] = lit[i + 1]!;
      pixels[i + 2] = lit[i + 2]!;
      pixels[i + 3] = presence[i]!;
    }
    return { pixels, width, height };
  } catch {
    return null;
  }
}

export interface DecalReliefPreviewMaps {
  readonly height: ReferenceStampSource;
  readonly normal: ReferenceStampSource;
  readonly ao: ReferenceStampSource | null;
}

export interface DecalReliefPreviewMapLoaderDeps {
  readonly resolveHeightUrl: (sourceRef: string) => string | null;
  readonly resolveNormalUrl: (sourceRef: string) => string | null;
  readonly resolveAoUrl: (sourceRef: string) => string | null;
  readonly loadImage: (url: string) => Promise<ReferenceStampSource | null>;
}

/**
 * Build the memoized sourceRef → preview maps loader: Height and Normal
 * are required (null when either fails to load); AO is optional (null).
 * One decode per URL per loader instance (createDecalHeightImageLoader law);
 * the returned function never rejects.
 */
export function createDecalReliefPreviewMapLoader(
  deps: DecalReliefPreviewMapLoaderDeps,
): (sourceRef: string) => Promise<DecalReliefPreviewMaps | null> {
  const heightLoader = createDecalHeightImageLoader({
    resolveHeightUrl: deps.resolveHeightUrl,
    loadImage: deps.loadImage,
  });
  const normalLoader = createDecalHeightImageLoader({
    resolveHeightUrl: deps.resolveNormalUrl,
    loadImage: deps.loadImage,
  });
  const aoLoader = createDecalHeightImageLoader({
    resolveHeightUrl: deps.resolveAoUrl,
    loadImage: deps.loadImage,
  });
  const cache = new Map<string, Promise<DecalReliefPreviewMaps | null>>();
  return (sourceRef: string): Promise<DecalReliefPreviewMaps | null> => {
    const cached = cache.get(sourceRef);
    if (cached !== undefined) return cached;
    const promise = Promise.all([
      heightLoader(sourceRef),
      normalLoader(sourceRef),
      aoLoader(sourceRef),
    ])
      .then(([height, normal, ao]): DecalReliefPreviewMaps | null => {
        if (height === null || normal === null) return null;
        return { height, normal, ao };
      })
      .catch(() => null);
    cache.set(sourceRef, promise);
    return promise;
  };
}
