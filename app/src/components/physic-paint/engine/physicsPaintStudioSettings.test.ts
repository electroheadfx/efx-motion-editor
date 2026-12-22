import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import { createEfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import {
  _setEfxPaintMarkDirtyCallback,
  getDocument,
  registerDocument,
  reset,
  setBackgroundFallback,
} from '../../../stores/efxPaintStore';
import {
  applyBackgroundFallbackToSettings,
  applyRotoBackgroundMetadataToSettings,
  backgroundModeToFallback,
  buildRotoBackgroundMetadata,
  makeInitialPhysicsPaintStudioSettings,
  reflectFallbackToBackgroundMode,
  solidTuningSignature,
  type BackgroundSelectorMode,
} from './physicsPaintStudioSettings';
import * as studioSettingsModule from './physicsPaintStudioSettings';

describe('Physics Paint Studio settings', () => {
  beforeEach(() => {
    _setEfxPaintMarkDirtyCallback(() => {});
    reset();
  });

  it('keeps the established painting defaults', () => {
    expect(makeInitialPhysicsPaintStudioSettings()).toMatchObject({
      // 2026-11-22 (artist): the fresh Studio opens on orange, not the old
      // dark-blue #103c65.
      tool: 'paint', color: '#ff6633', size: 11, opacity: 100,
      background: 'canvas1', grainStrength: 0.35,
      edgeDetail: 20, pickup: 0, eraseStrength: 100, smoothing: 1, spread: 65,
      physicsMode: 'local', activePhysicsAction: null,
    });
  });

  // 260923-bcm Task 1 (RED): the paper grain SCALE is a REQUIRED settings
  // field defaulting to 1 and threads through every settings<->metadata<->fallback
  // mapping — the persistence spine the Tools control and the scaled paper
  // pattern draw depend on.
  it('260923-bcm: default settings carry grainScale 1 and the round trip preserves a scale of 2', () => {
    expect(makeInitialPhysicsPaintStudioSettings().grainScale).toBe(1);

    const scaled = { ...makeInitialPhysicsPaintStudioSettings(), grainScale: 2 };
    expect(buildRotoBackgroundMetadata(scaled)).toMatchObject({ grainScale: 2 });
    expect(applyRotoBackgroundMetadataToSettings({ background: 'canvas1', grainStrength: 0.45, grainScale: 2 }).grainScale).toBe(2);
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas1', grainStrength: 0.45, grainScale: 2 }).grainScale).toBe(2);
    // Absent member on hydration falls back to the type-shape default (1).
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas1', grainStrength: 0.45 }).grainScale).toBe(1);
  });

  it('260923-bcm: the paper fallback write-through carries the grain scale and round-trips 2', () => {
    const settings = { ...makeInitialPhysicsPaintStudioSettings(), grainScale: 2 };
    const fallback = backgroundModeToFallback('canvas1', settings);
    expect(fallback).toEqual({ mode: 'paper', texture: 'canvas1', grainStrength: 0.35, grainScale: 2, paperEmboss: 0.3 });
    expect(applyBackgroundFallbackToSettings(fallback).grainScale).toBe(2);
  });

  // quick 261222-tgt: the paper emboss is a REQUIRED settings field defaulting
  // to 0.3 and threads through every settings<->metadata<->fallback mapping —
  // the grainScale mirror.
  it('261222-tgt: default settings carry paperEmboss 0.3 and the round trip preserves 1.5', () => {
    expect(makeInitialPhysicsPaintStudioSettings().paperEmboss).toBe(0.3);

    const embossed = { ...makeInitialPhysicsPaintStudioSettings(), paperEmboss: 1.5 };
    expect(buildRotoBackgroundMetadata(embossed)).toMatchObject({ paperEmboss: 1.5 });
    expect(applyRotoBackgroundMetadataToSettings({ background: 'canvas1', grainStrength: 0.45, paperEmboss: 1.5 }).paperEmboss).toBe(1.5);
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas1', grainStrength: 0.45, paperEmboss: 1.5 }).paperEmboss).toBe(1.5);
    // Absent member on hydration falls back to the type-shape default (0.3).
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas1', grainStrength: 0.45 }).paperEmboss).toBe(0.3);
    expect(applyRotoBackgroundMetadataToSettings({ background: 'canvas1', grainStrength: 0.45 }).paperEmboss).toBe(0.3);
  });

  it('261222-tgt: the paper fallback write-through carries the paper emboss and round-trips 1.5', () => {
    const settings = { ...makeInitialPhysicsPaintStudioSettings(), paperEmboss: 1.5 };
    const fallback = backgroundModeToFallback('canvas1', settings);
    expect(fallback).toEqual({ mode: 'paper', texture: 'canvas1', grainStrength: 0.35, grainScale: 1, paperEmboss: 1.5 });
    expect(applyBackgroundFallbackToSettings(fallback).paperEmboss).toBe(1.5);
  });

  it('261222-tgt: setBackgroundFallback validates the optional paper emboss fail-closed', () => {
    const layerId = 'layer-paper-emboss-validate';
    registerDocument(createEfxPaintDocument(layerId));
    const paper = (paperEmboss: unknown) => ({
      mode: 'paper', texture: 'canvas1', grainStrength: 0.45, paperEmboss,
    }) as unknown as Parameters<typeof setBackgroundFallback>[1];
    expect(setBackgroundFallback(layerId, paper(1.5)).ok).toBe(true);
    for (const bad of [-1, 2.5, 6, NaN, '2']) {
      expect(setBackgroundFallback(layerId, paper(bad)).ok).toBe(false);
    }
  });

  it('260923-bcm: setBackgroundFallback validates the optional grain scale fail-closed', () => {
    const layerId = 'layer-grain-scale-validate';
    registerDocument(createEfxPaintDocument(layerId));
    const paper = (grainScale: unknown) => ({
      mode: 'paper', texture: 'canvas1', grainStrength: 0.45, grainScale,
    }) as unknown as Parameters<typeof setBackgroundFallback>[1];
    expect(setBackgroundFallback(layerId, paper(2)).ok).toBe(true);
    for (const bad of [0, -1, NaN, '2', 11]) {
      expect(setBackgroundFallback(layerId, paper(bad)).ok).toBe(false);
    }
  });

  it('260923-bcm: fondInstructionToFondMetadata copies the instruction grain scale (white arm: 1)', () => {
    const studioPath = resolve(dirname(fileURLToPath(import.meta.url)), '../PhysicsPaintStudio.tsx');
    const studio = readFileSync(studioPath, 'utf8');
    const fnBody = studio.slice(studio.indexOf('function fondInstructionToFondMetadata'));
    expect(fnBody).toContain('grainScale: instruction.grainScale ?? 1');
    expect(fnBody).toContain('grainScale: 1');
    expect(fnBody).toContain('paperEmboss: instruction.paperEmboss ?? 0.3');
    expect(fnBody).toContain('paperEmboss: 0.3');
  });

  it('52.1-06 (D-15): the brush size default is rescaled ~1.9x (6 → ~11-12) to preserve relative stroke width at 1920', () => {
    const settings = makeInitialPhysicsPaintStudioSettings();
    expect(settings.size).toBeGreaterThanOrEqual(11);
    expect(settings.size).toBeLessThanOrEqual(12);
  });

  it('preserves Roto paper metadata and maps photo to transparent', () => {
    const settings = makeInitialPhysicsPaintStudioSettings();
    expect(buildRotoBackgroundMetadata({ ...settings, background: 'photo' })).toMatchObject({ background: 'transparent', grainStrength: 0.35 });
    expect(buildRotoBackgroundMetadata({ ...settings, background: 'white' })).toMatchObject({ background: 'white', color: '#ffffff' });
    expect(applyRotoBackgroundMetadataToSettings({ background: 'white', grainStrength: 0.7, color: '#ffffff' })).toMatchObject({ background: 'white', grainStrength: 0.7 });
  });

  // 49-03 Task 2 (S6): the Background swatch selector is the document fallback
  // config — write-through mapping + reflection, idempotent same-mode clicks,
  // and the D-11 'photo' absence on the fallback surface.
  it('49-03 T1: each selector mode maps to exactly one document fallback record (write-through)', () => {
    const settings = makeInitialPhysicsPaintStudioSettings();
    expect(backgroundModeToFallback('transparent', settings)).toEqual({ mode: 'transparent' });
    // White maps to the 49-01-gated solid #ffffff (no distinct 'white' literal).
    expect(backgroundModeToFallback('white', settings)).toEqual({ mode: 'solid', color: '#ffffff' });
    // Paper modes carry the current grain controls: paperGrain boolean = the
    // grain texture matches the selected paper; grainStrength carried directly;
    // grainScale carried directly (260923-bcm — same class as grainStrength).
    expect(backgroundModeToFallback('canvas1', settings)).toEqual({ mode: 'paper', texture: 'canvas1', grainStrength: 0.35, grainScale: 1, paperEmboss: 0.3 });
    expect(backgroundModeToFallback('canvas2', { grainStrength: 0.65, grainScale: 1, paperEmboss: 1 })).toEqual({ mode: 'paper', texture: 'canvas2', grainStrength: 0.65, grainScale: 1, paperEmboss: 1 });
    expect(backgroundModeToFallback('canvas3', { grainStrength: 0.35, grainScale: 1, paperEmboss: 1 })).toEqual({ mode: 'paper', texture: 'canvas3', grainStrength: 0.35, grainScale: 1, paperEmboss: 1 });
  });

  it('49-03 T2: the active segment resolves unambiguously from the document fallback (reflection)', () => {
    expect(reflectFallbackToBackgroundMode({ mode: 'transparent' })).toBe('transparent');
    expect(reflectFallbackToBackgroundMode({ mode: 'solid', color: '#ffffff' })).toBe('white');
    // Solid non-white colors are not producible by the selector; the closest
    // locked treatment is White — never a blank selector.
    expect(reflectFallbackToBackgroundMode({ mode: 'solid', color: '#112233' })).toBe('white');
    expect(reflectFallbackToBackgroundMode({ mode: 'paper', texture: 'canvas2', grainStrength: 0.18 })).toBe('canvas2');
  });

  it('49-03 T3: dispatching the current mode is a revision-stable no-op (no documentRevision bump, no dirty callback)', () => {
    const layerId = 'layer-fallback';
    const document = createEfxPaintDocument(layerId);
    registerDocument(document);
    const settings = makeInitialPhysicsPaintStudioSettings();
    const fallback = backgroundModeToFallback('canvas1', settings);
    const dirty = vi.fn();
    _setEfxPaintMarkDirtyCallback(dirty);

    const first = setBackgroundFallback(layerId, fallback);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('expected ok');
    expect(first.descriptor).not.toBeNull();
    const revisionAfterFirst = getDocument(layerId)!.documentRevision;
    expect(revisionAfterFirst).toBe(document.documentRevision + 1);
    expect(dirty).toHaveBeenCalledTimes(1);

    // Same-mode dispatch → revision-stable no-op (the 1552-1569 lesson).
    const second = setBackgroundFallback(layerId, fallback);
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error('expected ok');
    expect(second.descriptor).toBeNull();
    expect(getDocument(layerId)!.documentRevision).toBe(revisionAfterFirst);
    expect(dirty).toHaveBeenCalledTimes(1);
  });

  // 49-04 (UAT fix): the document fallback is the single authority on open —
  // the selector mode AND the engine bgMode hydrate from it, so the selector,
  // engine, and monitor fond agree before the first click.
  it('49-04: hydrates the selector mode from the document fallback (transparent/solid/paper)', () => {
    expect(applyBackgroundFallbackToSettings({ mode: 'transparent' })).toMatchObject({ background: 'transparent' });
    expect(applyBackgroundFallbackToSettings({ mode: 'solid', color: '#ffffff' })).toMatchObject({ background: 'white' });
    // The paper arm carries its grain controls (paperGrain boolean → texture name).
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas2', grainStrength: 0.65 })).toMatchObject({ background: 'canvas2', grainStrength: 0.65 });
    expect(applyBackgroundFallbackToSettings({ mode: 'paper', texture: 'canvas3', grainStrength: 0.35 })).toMatchObject({ background: 'canvas3', grainStrength: 0.35 });
  });

  it('49-04: the fallback round-trip is stable — settings → fallback → settings', () => {
    const settings = makeInitialPhysicsPaintStudioSettings();
    for (const mode of ['transparent', 'white', 'canvas1', 'canvas2', 'canvas3'] as const) {
      const fallback = backgroundModeToFallback(mode, settings);
      const hydrated = applyBackgroundFallbackToSettings(fallback);
      expect(hydrated.background).toBe(mode);
    }
  });

  it('49-03 T4: the fallback surface carries no photo mode — the fixed 5-option map (D-11)', () => {
    const settings = makeInitialPhysicsPaintStudioSettings();
    const modes: readonly BackgroundSelectorMode[] = ['transparent', 'white', 'canvas1', 'canvas2', 'canvas3'];
    const mapped = modes.map((mode) => backgroundModeToFallback(mode, settings));
    // Exactly the fixed five selector modes — the union type excludes 'photo'
    // (BackgroundSelectorMode), and the runtime records stay within the five.
    expect(mapped).toHaveLength(5);
    expect(mapped.map((fallback) => fallback.mode)).toEqual(['transparent', 'solid', 'paper', 'paper', 'paper']);
    // The reflection never yields 'photo' either (typed out of the union).
    expect(reflectFallbackToBackgroundMode({ mode: 'transparent' }) as string).not.toBe('photo');
    expect(reflectFallbackToBackgroundMode({ mode: 'solid', color: '#ffffff' }) as string).not.toBe('photo');
    expect(reflectFallbackToBackgroundMode({ mode: 'paper', texture: 'canvas3', grainStrength: 0 }) as string).not.toBe('photo');
  });
});

// 261027-klx: paper/* ids ride the document fallback + settings mirror only —
// there is no engine-1 grain key to route them to any more.
describe('paper/* reopen reflection', () => {
  it('save → reopen keeps the paper/* id in the settings mirror (fallback + metadata round-trip)', () => {
    const settings = { ...makeInitialPhysicsPaintStudioSettings(), grainStrength: 0.45, grainScale: 2 };
    const fallback = backgroundModeToFallback('paper/cold-press', settings);
    expect(fallback).toEqual({ mode: 'paper', texture: 'paper/cold-press', grainStrength: 0.45, grainScale: 2, paperEmboss: 0.3 });

    const hydrated = applyBackgroundFallbackToSettings(fallback);
    expect(hydrated.background).toBe('paper/cold-press');
    expect(hydrated.grainStrength).toBe(0.45);
    expect(hydrated.grainScale).toBe(2);

    const fromMetadata = applyRotoBackgroundMetadataToSettings({ background: 'paper/cold-press', grainStrength: 0.45, grainScale: 2 });
    expect(fromMetadata.background).toBe('paper/cold-press');
    expect(fromMetadata.grainStrength).toBe(0.45);
    expect(fromMetadata.grainScale).toBe(2);

    // Verbatim id round-trip through the reflection.
    expect(reflectFallbackToBackgroundMode(fallback)).toBe('paper/cold-press');
  });
});

// pressure-size-rerender (2026-12-21): the Render-tab Pressure size is a
// per-stroke brush setting — it must never rotate the bake cache or request a
// committed-frame relight. `solidTuningRenderSignature` is the render-side
// canonical: the same string as `solidTuningSignature` minus `pressureSize`.
describe('pressure-size-rerender — solidTuningRenderSignature', () => {
  type Tuning = Parameters<typeof solidTuningSignature>[0];
  const DEFAULT_TUNING = { ...DEFAULT_SOLID_TUNING } as unknown as Tuning;
  const tuned = (patch: Record<string, number>): Tuning =>
    ({ ...DEFAULT_SOLID_TUNING, ...patch }) as unknown as Tuning;
  const renderSignature = (): ((tuning: Tuning | undefined) => string) => {
    const fn = (studioSettingsModule as unknown as {
      solidTuningRenderSignature?: (tuning: Tuning | undefined) => string;
    }).solidTuningRenderSignature;
    expect(typeof fn, 'solidTuningRenderSignature is exported').toBe('function');
    return fn!;
  };

  it('canonicalises absent and explicit defaults to "default"', () => {
    const renderSig = renderSignature();
    expect(renderSig(undefined)).toBe('default');
    expect(renderSig(DEFAULT_TUNING)).toBe('default');
  });

  it('excludes pressureSize: a pressureSize-only edit keeps the render signature', () => {
    const renderSig = renderSignature();
    const sized = tuned({ pressureSize: 200 });
    // The full signature (doc content) still sees the edit…
    expect(solidTuningSignature(sized)).not.toBe(solidTuningSignature(DEFAULT_TUNING));
    // …but the render signature does not: no cache rotation, no relight.
    expect(renderSig(sized)).toBe('default');
    expect(renderSig(sized)).toBe(renderSig(DEFAULT_TUNING));
  });

  it('a render key (tipBlur) moves the render signature; pressureSize rides along invisibly', () => {
    const renderSig = renderSignature();
    const blurred = tuned({ tipBlur: 220 });
    const blurredAndSized = tuned({ tipBlur: 220, pressureSize: 400 });
    expect(renderSig(blurred)).not.toBe('default');
    expect(renderSig(blurredAndSized)).toBe(renderSig(blurred));
    expect(renderSig(blurredAndSized)).not.toBe(renderSig(tuned({ tipBlur: 40 })));
  });
});
