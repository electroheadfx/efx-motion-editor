// 56-05 (PAPER-01): the 13-paper library's procedural height fields.
// The `./papers` sub-export is the lean entry (no fluid engine, no brushes).
// 261017-nnu: the fond sheet comes from the vendored WatercolorEngine via
// enginePaperSheet — one generator, no port, no worker.
import { PAPER_UNITS } from '@efxlab/efx-watercolor/papers';
import { getEnginePaperSheet } from './enginePaperSheet';

const PAPER_TEXTURE_URLS: Record<string, string> = {
  canvas1: '/img/paper_1.jpg',
  canvas2: '/img/paper_2.jpg',
  canvas3: '/img/paper_3.jpg',
  // 56-05 (PAPER-04): the 13-paper library's recovered real scans ride the
  // same shipped assets under their library ids (D-12 one library).
  'paper/real-1': '/img/paper_1.jpg',
  'paper/real-2': '/img/paper_2.jpg',
  'paper/real-3': '/img/paper_3.jpg',
};

/**
 * 56-05 (PAPER-01): procedural library papers have no image to decode —
 * they are seeded height-map fields, always "resolved".
 */
export function isProceduralPaperTexture(paperTexture: string): boolean {
  return paperTexture.startsWith('paper/') && !(paperTexture in PAPER_TEXTURE_URLS);
}

const textureCache = new Map<string, HTMLImageElement>();
const paperCanvasCache = new Map<string, HTMLCanvasElement>();
const loadingTextures = new Map<string, HTMLImageElement>();
const textureListeners = new Map<string, Set<() => void>>();
/** 261017-iwm: full-fond procedural rasters keyed by content (paper, seed, size, grain). */
const proceduralFondCache = new Map<string, HTMLCanvasElement>();

/**
 * studio-reopen-paper-washout (H2): a null engine sheet on the first call used
 * to stick the fond on the flat-color arm forever — nothing re-asked the
 * engine. The reopened Studio window generates the fond during early load,
 * before the offscreen WatercolorEngine can produce a sheet (WebGL context not
 * ready / one-shot throw). A bounded retry re-asks and then notifies, so
 * existing subscriptions recomposite onto the real sheet when it lands.
 */
const proceduralFondRetries = new Map<string, ReturnType<typeof setTimeout>>();
const proceduralFondRetryAttempts = new Map<string, number>();
const PROCEDURAL_FOND_RETRY_LIMIT = 8;

function scheduleProceduralFondRetry(
  paperTexture: string,
  width: number,
  height: number,
  scale: number,
  cacheKey: string,
  seed?: number,
): void {
  if (proceduralFondRetries.has(cacheKey)) return;
  const attempt = proceduralFondRetryAttempts.get(cacheKey) ?? 0;
  if (attempt >= PROCEDURAL_FOND_RETRY_LIMIT) return;
  proceduralFondRetryAttempts.set(cacheKey, attempt + 1);
  const timer = setTimeout(() => {
    proceduralFondRetries.delete(cacheKey);
    buildProceduralPaperFond(paperTexture, width, height, scale, seed);
  }, 32 * (attempt + 1));
  proceduralFondRetries.set(cacheKey, timer);
}

function clearProceduralFondRetries(): void {
  for (const timer of proceduralFondRetries.values()) clearTimeout(timer);
  proceduralFondRetries.clear();
  proceduralFondRetryAttempts.clear();
}

/**
 * 261017-nnu: cache-read + engine call, never a generator. On hit, return the
 * cached canvas. On miss, take the sheet from the vendored engine the same
 * tick (no null-then-notify flight) and notifyTextureListeners so existing
 * subscriptions recomposite onto the real sheet.
 *
 * Cache-key string shape from 20f9dfdc stays untouched.
 */
function buildProceduralPaperFond(
  paperTexture: string,
  width: number,
  height: number,
  scale: number,
  seed?: number,
): HTMLCanvasElement | null {
  const normalized = normalizeGrainScale(scale);
  // 261222-fhh UAT: a pinned seed selects a different sheet — key it apart.
  const seedKey = typeof seed === 'number' && Number.isFinite(seed) ? `seed${seed}` : '1';
  const cacheKey = `${paperTexture}|${seedKey}|${width}x${height}|${normalized}`;
  const cached = proceduralFondCache.get(cacheKey);
  if (cached) return cached;
  const sheet = getEnginePaperSheet(paperTexture, width, height, PAPER_UNITS / (height * normalized), seed);
  if (!sheet) {
    scheduleProceduralFondRetry(paperTexture, width, height, scale, cacheKey, seed);
    return null;
  }
  proceduralFondRetries.delete(cacheKey);
  proceduralFondRetryAttempts.delete(cacheKey);
  proceduralFondCache.set(cacheKey, sheet);
  notifyTextureListeners(paperTexture);
  return sheet;
}

/** Positive finite grain scale, else 1 (hostile input never hangs a tile loop). */
export function normalizeGrainScale(scale: number): number {
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/** Tile step for the no-pattern fallback: floored at 1 so 0/negative/NaN still draw. */
function flooredTileStep(base: number, scale: number): number {
  const step = Math.floor(base * scale);
  return Number.isFinite(step) && step >= 1 ? step : 1;
}

/**
 * Draw a paper texture under paint.
 *
 * Two arms, never mixed:
 * - `opaqueSheet` (procedural `paperColour` sheets from buildProceduralPaperFond):
 *   already opaque with their own tint — draw at globalAlpha = 1 with NO white
 *   under-fill and no createPattern repeat. The jpg overlay treatment would
 *   destroy their density (261017-lny reopen wash-out).
 * - default / real-jpg (`paper/real-1..3`, `canvas1..3`): white fill + grain
 *   pattern at globalAlpha = 0.18.
 */
export function drawProjectPaperRaster(
  context: CanvasRenderingContext2D,
  texture: CanvasImageSource,
  width: number,
  height: number,
  scale = 1,
  options?: { opaqueSheet?: boolean },
): void {
  context.save();
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = 1;
  if (options?.opaqueSheet) {
    // Full-density procedural sheet: no white under-fill, no 0.18 overlay.
    context.drawImage(texture, 0, 0, width, height);
    context.restore();
    return;
  }
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.globalAlpha = 0.18;
  const pattern = typeof context.createPattern === 'function' ? context.createPattern(texture, 'repeat') : null;
  if (pattern) {
    // Scale 1 stays byte-identical to the natural-size hot path (no setTransform).
    // Guard: some contexts (and fakes) return a bare pattern without setTransform.
    if (scale !== 1 && typeof (pattern as { setTransform?: unknown }).setTransform === 'function') {
      pattern.setTransform({ a: scale, b: 0, c: 0, d: scale, e: 0, f: 0 });
    }
    context.fillStyle = pattern;
    context.fillRect(0, 0, width, height);
  } else {
    const source = texture as { width?: number; height?: number };
    const textureWidth = flooredTileStep(source.width ?? width, scale);
    const textureHeight = flooredTileStep(source.height ?? height, scale);
    for (let y = 0; y < height; y += textureHeight) {
      for (let x = 0; x < width; x += textureWidth) context.drawImage(texture, x, y);
    }
  }
  context.restore();
}

function notifyTextureListeners(paperTexture: string): void {
  const listeners = textureListeners.get(paperTexture);
  if (!listeners) return;
  for (const listener of [...listeners]) listener();
}

function ensurePaperTextureLoading(paperTexture: string, url: string): void {
  if (textureCache.has(paperTexture) || loadingTextures.has(paperTexture)) return;
  const image = new Image();
  loadingTextures.set(paperTexture, image);
  image.onload = () => {
    loadingTextures.delete(paperTexture);
    textureCache.set(paperTexture, image);
    notifyTextureListeners(paperTexture);
  };
  image.onerror = () => {
    loadingTextures.delete(paperTexture);
    notifyTextureListeners(paperTexture);
  };
  image.src = url;
}

export function getProjectPaperCanvas(
  paperTexture: string | undefined,
  width: number,
  height: number,
  scale = 1,
  seed?: number,
): HTMLCanvasElement | null {
  if (!paperTexture || width <= 0 || height <= 0) return null;
  // I-07: the ported playground field is the renderer — never jpeg.
  // Procedural ids synthesize a full-fond opaque sheet (no tile repeat).
  if (isProceduralPaperTexture(paperTexture)) {
    return buildProceduralPaperFond(paperTexture, width, height, scale, seed);
  }
  let texture: CanvasImageSource;
  {
    const url = PAPER_TEXTURE_URLS[paperTexture];
    if (!url) return null;
    const loaded = textureCache.get(paperTexture);
    if (!loaded) {
      ensurePaperTextureLoading(paperTexture, url);
      return null;
    }
    texture = loaded;
  }
  // Isolate prepared canvases by grain scale so a rescale never reuses a
  // natural-size (or differently scaled) raster.
  const cacheKey = `${paperTexture}:${width}x${height}:${normalizeGrainScale(scale)}`;
  const cached = paperCanvasCache.get(cacheKey);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  drawProjectPaperRaster(context, texture, width, height, scale);
  paperCanvasCache.set(cacheKey, canvas);
  return canvas;
}

export function subscribeProjectPaperCanvas(
  paperTexture: string | undefined,
  width: number,
  height: number,
  listener: (canvas: HTMLCanvasElement | null) => void,
  scale = 1,
  seed?: number,
): () => void {
  if (!paperTexture || width <= 0 || height <= 0) {
    listener(null);
    return () => {};
  }
  // 261017-mz9: procedural follows the jpg-style pending pattern — deliver
  // immediately (null while the sheet is in flight) and re-deliver via the
  // shared textureListeners when notifyTextureListeners fires on arrival.
  if (isProceduralPaperTexture(paperTexture)) {
    const notify = () => listener(getProjectPaperCanvas(paperTexture, width, height, scale, seed));
    const listeners = textureListeners.get(paperTexture) ?? new Set<() => void>();
    listeners.add(notify);
    textureListeners.set(paperTexture, listeners);
    notify();
    return () => {
      listeners.delete(notify);
      if (listeners.size === 0) textureListeners.delete(paperTexture);
    };
  }
  const url = PAPER_TEXTURE_URLS[paperTexture];
  if (!url) {
    listener(null);
    return () => {};
  }
  const notify = () => listener(getProjectPaperCanvas(paperTexture, width, height, scale, seed));
  const listeners = textureListeners.get(paperTexture) ?? new Set<() => void>();
  listeners.add(notify);
  textureListeners.set(paperTexture, listeners);
  notify();
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) textureListeners.delete(paperTexture);
  };
}

/**
 * 260925-iy6: the RAW decoded texture behind the decode-once cache — read-only
 * getter for the paper-pass tile builder (build-time pixel probe only). Returns
 * null while the texture is unresolved so callers can take their deterministic
 * skip path; never triggers a load (the resolve subscription owns arrival).
 */
export function getProjectPaperTextureImage(paperTexture: string): HTMLImageElement | null {
  return textureCache.get(paperTexture) ?? null;
}

export function isProjectPaperTextureResolved(paperTexture: string): boolean {
  if (isProceduralPaperTexture(paperTexture)) {
    for (const key of proceduralFondCache.keys()) {
      if (key.startsWith(`${paperTexture}|`)) return true;
    }
    return false;
  }
  return !PAPER_TEXTURE_URLS[paperTexture] || textureCache.has(paperTexture);
}

/**
 * Resolve-only subscription: fires ONLY when the texture load settles (load or
 * error) — never an immediate notify, never a canvas delivery. For watchers
 * that only need the "texture arrived" signal (the flattened fond watcher)
 * without pre-warming the cache on the query path.
 */
export function subscribeProjectPaperTextureResolve(paperTexture: string, listener: () => void): () => void {
  const listeners = textureListeners.get(paperTexture) ?? new Set<() => void>();
  listeners.add(listener);
  textureListeners.set(paperTexture, listeners);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) textureListeners.delete(paperTexture);
  };
}

export function clearProjectPaperRasterCache(): void {
  paperCanvasCache.clear();
  proceduralFondCache.clear();
  clearProceduralFondRetries();
}

/**
 * Test-only deep reset: the texture cache, in-flight loads, and listeners are
 * module-level and would otherwise leak across tests (a resolved texture flips
 * getProjectPaperCanvas from the loading null to a real canvas, changing
 * downstream draw logs). Production uses clearProjectPaperRasterCache so live
 * subscribers (leaf paper canvases, the flattened fond watcher) survive.
 */
export function resetProjectPaperRasterForTests(): void {
  paperCanvasCache.clear();
  proceduralFondCache.clear();
  textureCache.clear();
  loadingTextures.clear();
  textureListeners.clear();
  clearProceduralFondRetries();
}
