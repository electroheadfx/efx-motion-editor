import { LazyStore } from '@tauri-apps/plugin-store';

const store = new LazyStore('app-config.json');

export interface BrushPreferences {
  color: string;
  size: number;
}

export async function loadBrushPreferences(): Promise<BrushPreferences> {
  const color = await store.get<string>('brushColor') ?? '#5B8BD4';
  const size = await store.get<number>('brushSize') ?? 35;
  return { color, size };
}

export async function saveBrushColor(color: string): Promise<void> {
  await store.set('brushColor', color);
}

export async function saveBrushSize(size: number): Promise<void> {
  await store.set('brushSize', size);
}

export async function loadRecentColors(): Promise<string[]> {
  return (await store.get<string[]>('recentColors')) ?? [];
}

export async function saveRecentColors(colors: string[]): Promise<void> {
  await store.set('recentColors', colors.slice(0, 16));
}

export async function loadFavoriteColors(): Promise<string[]> {
  return (await store.get<string[]>('favoriteColors')) ?? [];
}

export async function saveFavoriteColors(colors: string[]): Promise<void> {
  await store.set('favoriteColors', colors);
}

export async function loadHiddenPaletteColors(): Promise<string[]> {
  return (await store.get<string[]>('hiddenPaletteColors')) ?? [];
}

export async function saveHiddenPaletteColors(colors: string[]): Promise<void> {
  await store.set('hiddenPaletteColors', colors);
}

export async function savePaintMode(mode: string): Promise<void> {
  await store.set('activePaintMode', mode);
}

export async function loadPaintMode(): Promise<string> {
  return (await store.get<string>('activePaintMode')) ?? 'flat';
}

// Quick 261217-lze — Auto-color toggle + grid size + sample source.
export type AutoColorGridPx = 2 | 4 | 16;

export const AUTO_COLOR_GRID_PX_VALUES: readonly AutoColorGridPx[] = [2, 4, 16];

export const AUTO_COLOR_GRID_PX_DEFAULT: AutoColorGridPx = 4;

/**
 * `canvas` = the visible composite (paint included); `photo` = the photo
 * content: a painted photo placement is the painted image on the canvas (the
 * visible composite, 67-UAT-2), the document Photo Reference reads its source.
 */
export type AutoColorSource = 'canvas' | 'photo';

export const AUTO_COLOR_SOURCE_VALUES: readonly AutoColorSource[] = ['canvas', 'photo'];

export const AUTO_COLOR_SOURCE_DEFAULT: AutoColorSource = 'canvas';

/**
 * quick 261227-ikj: the continuous auto-color re-sample distance — CSS px of
 * pointer travel between re-samples. 0 = OFF, the default (the shipped
 * press-only law); N > 0 = re-sample every N CSS px.
 */
export const AUTO_COLOR_RESAMPLE_PX_DEFAULT = 0;

export const AUTO_COLOR_RESAMPLE_PX_MAX = 200;

export interface AutoColorPreferences {
  enabled: boolean;
  gridPx: AutoColorGridPx;
  source: AutoColorSource;
  resamplePx: number;
  photoRevealOpacity: number | null;
}

const AUTO_COLOR_ENABLED_KEY = 'autoColorEnabled';
const AUTO_COLOR_GRID_PX_KEY = 'autoColorGridPx';
const AUTO_COLOR_SOURCE_KEY = 'autoColorSource';
const AUTO_COLOR_RESAMPLE_PX_KEY = 'autoColorResamplePx';
const AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY = 'photoRevealOpacity';

export function normalizeAutoColorGridPx(value: unknown): AutoColorGridPx {
  return value === 2 || value === 4 || value === 16 ? value : AUTO_COLOR_GRID_PX_DEFAULT;
}

export function normalizeAutoColorSource(value: unknown): AutoColorSource {
  return value === 'canvas' || value === 'photo' ? value : AUTO_COLOR_SOURCE_DEFAULT;
}

/** quick 261227-ikj: a CSS-px integer band 0..200 (0 = off); a bad value is 0. */
export function normalizeAutoColorResamplePx(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return AUTO_COLOR_RESAMPLE_PX_DEFAULT;
  }
  return Math.min(AUTO_COLOR_RESAMPLE_PX_MAX, Math.max(0, Math.round(value)));
}

/**
 * quick 261228-qv5: 0..100 integer percent, null = follow the compositing
 * setup (the default). A non-number or non-finite value degrades to null.
 */
export function normalizeAutoColorPhotoRevealOpacity(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round(value)));
}

export async function loadAutoColorPreferences(): Promise<AutoColorPreferences> {
  const enabled = (await store.get<boolean>(AUTO_COLOR_ENABLED_KEY)) === true;
  const gridPx = normalizeAutoColorGridPx(await store.get<number>(AUTO_COLOR_GRID_PX_KEY));
  const source = normalizeAutoColorSource(await store.get<string>(AUTO_COLOR_SOURCE_KEY));
  const resamplePx = normalizeAutoColorResamplePx(await store.get<number>(AUTO_COLOR_RESAMPLE_PX_KEY));
  const photoRevealOpacity = normalizeAutoColorPhotoRevealOpacity(
    await store.get<number | null>(AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY),
  );
  return { enabled, gridPx, source, resamplePx, photoRevealOpacity };
}

export async function saveAutoColorPreferences(prefs: AutoColorPreferences): Promise<void> {
  await store.set(AUTO_COLOR_ENABLED_KEY, prefs.enabled === true);
  await store.set(AUTO_COLOR_GRID_PX_KEY, normalizeAutoColorGridPx(prefs.gridPx));
  await store.set(AUTO_COLOR_SOURCE_KEY, normalizeAutoColorSource(prefs.source));
  await store.set(AUTO_COLOR_RESAMPLE_PX_KEY, normalizeAutoColorResamplePx(prefs.resamplePx));
  await store.set(
    AUTO_COLOR_PHOTO_REVEAL_OPACITY_KEY,
    normalizeAutoColorPhotoRevealOpacity(prefs.photoRevealOpacity),
  );
}
