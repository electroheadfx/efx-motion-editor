import type { BgMode, ToolType } from '../types/paintCore';
import type { BackgroundFallback, PaintDocumentLight, PaintDocumentSolidTuning, PaperTexture } from '../../../efx-paint/document/efxPaintDocument';
import type { PhysicPaintRotoBackgroundMetadata } from '../../../types/physicPaint';
import { DEFAULT_LIGHT, DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import type { SolidTuning } from '@efxlab/efx-watercolor';

/**
 * 56-05 (PAPER-01): the Studio's background field spans the selector's BgMode
 * segments AND the paper library's `paper/<id>` textures. The selector UI
 * still shows only the five legacy segments; library papers are picked via
 * the shared-panel PaperPicker and ride the same settings slot.
 */
export type StudioBackgroundMode = BgMode | PaperTexture;

export type PhysicsPaintStudioSettings = {
  tool: ToolType;
  color: string;
  size: number;
  opacity: number;
  background: StudioBackgroundMode;
  grainStrength: number;
  /** 260923-bcm: paper pattern scale (1 = natural tile) — REQUIRED, default 1. */
  grainScale: number;
  /** quick 261222-tgt: paper-level emboss amplitude (0..2, default 0.3) — REQUIRED, default 0.3. */
  paperEmboss: number;
  edgeDetail: number;
  pickup: number;
  eraseStrength: number;
  smoothing: number;
  spread: number;
  physicsMode: 'local' | null;
  activePhysicsAction: 'last' | 'all' | null;
};

export function makeInitialPhysicsPaintStudioSettings(): PhysicsPaintStudioSettings {
  return {
    tool: 'paint',
    // 2026-11-22 (artist): a fresh Studio opens on ORANGE (the palette's
    // long-standing #ff6633), not the dark blue axis default.
    color: '#ff6633',
    size: 11,
    opacity: 100,
    background: 'canvas1',
    grainStrength: 0.35,
    grainScale: 1,
    paperEmboss: 0.3,
    edgeDetail: 20,
    pickup: 0,
    eraseStrength: 100,
    smoothing: 1,
    spread: 65,
    physicsMode: 'local',
    activePhysicsAction: null,
  };
}


/**
 * 49-03 (S6, D-11): the five selector modes. `'photo'` is reserved for the
 * Phase 50 photoReference slot and is structurally impossible on the fallback
 * surface — the engine BgMode union itself is untouched. 56-05: the selector
 * stays five segments; library papers ride {@link StudioBackgroundMode}.
 */
export type BackgroundSelectorMode = Exclude<BgMode, 'photo'>;

/**
 * 49-03 (S6): write-through — one selector/library mode → exactly one document
 * fallback record. White maps to the 49-01-gated solid `#ffffff` (no distinct
 * 'white' literal). Paper modes carry the current grain controls (grainStrength
 * is carried directly). Deterministic: same mode + same settings →
 * the same record, so a same-mode dispatch is a revision-stable no-op through
 * the store's setBackgroundFallback guard (BKG-09, the 1552-1569 lesson).
 */
export function backgroundModeToFallback(
  mode: StudioBackgroundMode,
  settings: Pick<PhysicsPaintStudioSettings, 'grainStrength' | 'grainScale' | 'paperEmboss'>,
): BackgroundFallback {
  if (mode === 'transparent') return { mode: 'transparent' };
  if (mode === 'white') return { mode: 'solid', color: '#ffffff' };
  return {
    mode: 'paper',
    texture: mode as PaperTexture,
    grainStrength: settings.grainStrength,
    grainScale: settings.grainScale,
    paperEmboss: settings.paperEmboss,
  };
}

/**
 * 49-03 (S6): reflection — the document fallback is authoritative; derive the
 * active background mode unambiguously (one-of, never a blank selector).
 * Solid non-white colors are not producible by the selector; if encountered
 * after document edits, the closest locked treatment is White (the selector's
 * only solid arm). 56-05: library paper ids reflect verbatim (the PaperPicker
 * owns them; the five-segment selector has no matching segment).
 */
export function reflectFallbackToBackgroundMode(fallback: BackgroundFallback): StudioBackgroundMode {
  if (fallback.mode === 'transparent') return 'transparent';
  if (fallback.mode === 'solid') return 'white';
  return fallback.texture;
}

export function buildRotoBackgroundMetadata(settings: PhysicsPaintStudioSettings): PhysicPaintRotoBackgroundMetadata {
  const background = settings.background === 'photo' ? 'transparent' : settings.background;
  return {
    background,
    grainStrength: settings.grainStrength,
    grainScale: settings.grainScale,
    paperEmboss: settings.paperEmboss,
    ...(background === 'white' ? { color: '#ffffff' } : {}),
  };
}

export function applyRotoBackgroundMetadataToSettings(metadata: PhysicPaintRotoBackgroundMetadata): PhysicsPaintStudioSettings {
  return {
    ...makeInitialPhysicsPaintStudioSettings(),
    background: metadata.background,
    grainStrength: metadata.grainStrength,
    grainScale: metadata.grainScale ?? 1,
    paperEmboss: metadata.paperEmboss ?? 0.3,
  };
}

/**
 * 49-04 (UAT fix): hydrate the Studio settings from the DOCUMENT FALLBACK as
 * the single authority on open — the selector mode reflects the fallback arm
 * (reflectFallbackToBackgroundMode) and the paper arm carries its grain
 * controls. This is the open-time counterpart of the click-time write-through
 * (backgroundModeToFallback + setBackgroundFallback): without it the selector
 * and engine ran the old per-track persisted settings while the document
 * fallback stayed transparent, so the monitor fond resolved null (black) until
 * the first click of the session.
 */
export function applyBackgroundFallbackToSettings(fallback: BackgroundFallback): PhysicsPaintStudioSettings {
  const initial = makeInitialPhysicsPaintStudioSettings();
  const background = reflectFallbackToBackgroundMode(fallback);
  if (fallback.mode === 'paper') {
    return {
      ...initial,
      background,
      grainStrength: fallback.grainStrength,
      grainScale: fallback.grainScale ?? 1,
      paperEmboss: fallback.paperEmboss ?? 0.3,
    };
  }
  return { ...initial, background };
}

/**
 * 64-07 (MED-17): the content-signature term for the per-document emboss light.
 * Canonical: the same triple always yields the same string. An absent light
 * and the explicit engine `DEFAULT_LIGHT` render the SAME pixels, so both
 * yield `default` — a cached artifact keyed on the signature can never
 * alternate between two strings for one picture.
 */
export function lightSignature(light: PaintDocumentLight | undefined): string {
  if (!light) return 'default';
  if (
    light.azimuth === DEFAULT_LIGHT.azimuth
    && light.elevation === DEFAULT_LIGHT.elevation
    && light.intensity === DEFAULT_LIGHT.intensity
  ) {
    return 'default';
  }
  return `${light.azimuth}|${light.elevation}|${light.intensity}`;
}

/**
 * quick 261213-tpo (L6): the content-signature term for the per-document
 * Solid Bristle tuning bag — `lightSignature`'s twin. Canonical: the same bag
 * always yields the same string, in the fixed `DEFAULT_SOLID_TUNING` key order
 * (never retyped here). An absent bag and the explicit engine
 * `DEFAULT_SOLID_TUNING` render the SAME pixels, so both yield `default` — a
 * cache keyed on the signature can never alternate between two strings for
 * one picture.
 */
export function solidTuningSignature(tuning: PaintDocumentSolidTuning | undefined): string {
  if (!tuning) return 'default';
  const keys = Object.keys(DEFAULT_SOLID_TUNING) as ReadonlyArray<keyof SolidTuning>;
  if (keys.every((key) => tuning[key] === DEFAULT_SOLID_TUNING[key])) return 'default';
  return keys.map((key) => `${key}:${tuning[key]}`).join('|');
}

/**
 * pressure-size-rerender (2026-12-21): the RENDER-side tuning term for the
 * bake-cache revision and the committed-frame relight gate —
 * `solidTuningSignature` minus `pressureSize`. The Render-tab Pressure size is
 * a per-stroke recorded brush setting (Brush.solidPressureSize): it only fills
 * FUTURE strokes, so a pressureSize-only edit renders the SAME picture and
 * must neither rotate the frame cache nor request a relight. Canonical like
 * its full twin: absent and explicit defaults yield `default`, fixed
 * `DEFAULT_SOLID_TUNING` key order (minus the excluded key).
 */
export function solidTuningRenderSignature(
  tuning: PaintDocumentSolidTuning | undefined,
): string {
  if (!tuning) return 'default';
  const keys = (Object.keys(DEFAULT_SOLID_TUNING) as ReadonlyArray<keyof SolidTuning>).filter(
    (key) => key !== 'pressureSize',
  );
  if (keys.every((key) => tuning[key] === DEFAULT_SOLID_TUNING[key])) return 'default';
  return keys.map((key) => `${key}:${tuning[key]}`).join('|');
}

