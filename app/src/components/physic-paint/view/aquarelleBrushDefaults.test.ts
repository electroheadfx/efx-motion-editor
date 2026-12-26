// ============================================================
//  quick 261124-tje — the per-response LANDING BAG seam.
//  quick 261202-m70 — the six response bags and the texture axis;
//  quick 261206-bz1 — the seven response bags (Solid Bristle joins);
//  quick 261214 — eight response bags (Solid paint joins) + tip defaults.
//
//  Laws pinned here:
//   1. Applying Gouache's bag (`bristle-round`) is ONE
//      compare-then-write spread: the sixteen artist values — size
//      from 60 px, opacity 98 (stored edgeFade 2), grain 30, load
//      100, pickup 15, edge blur 0, edge falloff 50, dry 30,
//      feather noise 0, feather falloff 50, fibers 4 / 35 / 5 / 10,
//      emboss 1, reliefReplace 100 — plus the procedural texture (null,
//      clears); never lift, never feather, never an unnamed key.
//   2. Every one of the eight response bags lands its exact sixteen
//      values and its texture binding (`bristle-acrylic`, Impasto
//      soft/hard, Chalk, Fiber soft, Solid Bristle and Solid paint
//      included).
//   3. Applying Pen 1B's bag lands size from 15 px, grain 25,
//      load 100, pickup 0, opacity 100 (stored edgeFade 0), dry 0,
//      feather 100, feather noise 60, feather falloff 100, emboss 0,
//      its #333537 pigment through the registered colour sink
//      exactly once, and binds the Brush-018 tip.
//   4. The colour sink mirrors the lift-preview contract: last
//      registration wins and a stale unregister clears nothing.
//   5. A bagless preset ('round') and an unknown id are TOTAL
//      no-ops — zero bag writes, zero sink calls, no texture write.
//   6. Order law: the medium record lands FIRST, the bag LAST; the
//      record alone keeps dry 70 / feather 85, the bag lands dry 30
//      and the record's feather 85 stays (no bag names feather).
//   7. The bag is compile-time-only: neither the record snapshot
//      nor the stroke payload exposes a `defaults` property.
//   8. The Studio registers `handleActiveColorChanged` as the sink
//      inside an effect that returns the unregister, and lands the
//      active brush's bag ONE-SHOT after the first positive
//      working-height report.
//
//  Node env, real signals, no DOM. The seam audit reads sources
//  with comments stripped.
// ============================================================

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import {
  DEFAULT_AQUARELLE_PARAMS,
  applyAquarelleBrushDefaults,
  applyAquarelleMedium,
  aquarelleParams,
  aquarellePaintCanonicalFromPx,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleTipOffset,
  aquarelleTipOffsetMode,
  aquarelleTipOffsetStep,
  aquarelleToolOverrides,
  aquarelleWorkingHeight,
  buildAquarelleStrokePayload,
  registerAquarelleBrushDefaultsColorSink,
  resetAquarelleRecordState,
  snapshotAquarelleRecord,
} from './aquarelleRecordState';

const HERE = dirname(fileURLToPath(import.meta.url));
const STUDIO_PATH = resolve(HERE, '..', 'PhysicsPaintStudio.tsx');

/** The other medium keys no bag touches. */
const OTHER_MEDIUM_KEYS = [
  'water',
  'flow',
  'bleed',
  'edge',
  'viscosity',
  'body',
  'refill',
  'wetSeconds',
] as const;

/**
 * quick 261202-m70: the six response bags, plus quick 261206-bz1's
 * Solid Bristle and quick 261214's Solid paint — the eight response
 * bags, exactly as the artist specified them (display values; opacity
 * inverts into `edgeFade`, sizePx converts through the ONE px law).
 * `textureId` null is the procedural tip; a string binds a bundled tip.
 */
interface ExpectedBag {
  sizePx: number;
  opacity: number;
  grain: number;
  pigment: number;
  pickup: number;
  edgeBlur: number;
  edgeBlurFalloff: number;
  dry: number;
  featherNoise: number;
  featherFalloff: number;
  fiberWarp: number;
  fiberLine: number;
  fiberCell: number;
  fiberValue: number;
  emboss: number;
  reliefReplace: number;
  reliefEdge: number;
  reliefPressure: number;
  textureId: string | null;
  tipMode?: 'projection' | 'brush' | 'spray';
  tipStep?: number;
}

const SIX_BAGS: Record<string, ExpectedBag> = {
  'bristle-round': {
    sizePx: 60,
    opacity: 98,
    grain: 30,
    pigment: 100,
    pickup: 15,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 30,
    featherNoise: 0,
    featherFalloff: 50,
    fiberWarp: 4,
    fiberLine: 35,
    fiberCell: 5,
    fiberValue: 10,
    emboss: 1,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: null,
  },
  'bristle-acrylic': {
    sizePx: 120,
    opacity: 100,
    grain: 50,
    pigment: 50,
    pickup: 100,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 15,
    featherNoise: 5,
    featherFalloff: 85,
    fiberWarp: 85,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 2,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: null,
  },
  'bristle-impasto-soft': {
    sizePx: 160,
    opacity: 100,
    grain: 50,
    pigment: 100,
    pickup: 30,
    edgeBlur: 0,
    edgeBlurFalloff: 30,
    dry: 0,
    featherNoise: 25,
    featherFalloff: 100,
    fiberWarp: 100,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 2,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-wootha-charcoal-017',
    tipMode: 'spray',
    tipStep: 40,
  },
  'bristle-impasto-hard': {
    sizePx: 300,
    opacity: 100,
    grain: 50,
    pigment: 100,
    pickup: 100,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 0,
    featherNoise: 35,
    featherFalloff: 100,
    fiberWarp: 100,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 2,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-knife-paint-001',
    tipMode: 'brush',
  },
  'bristle-chalk': {
    sizePx: 85,
    opacity: 100,
    grain: 50,
    pigment: 100,
    pickup: 50,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 0,
    featherNoise: 75,
    featherFalloff: 100,
    fiberWarp: 100,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 1,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-knife-paint-001',
  },
  'bristle-fiber-soft': {
    sizePx: 100,
    opacity: 100,
    grain: 33,
    pigment: 25,
    pickup: 15,
    edgeBlur: 50,
    edgeBlurFalloff: 100,
    dry: 0,
    featherNoise: 0,
    featherFalloff: 100,
    fiberWarp: 31,
    fiberLine: 20,
    fiberCell: 10,
    fiberValue: 20,
    emboss: 0,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-brush-018',
  },
  // quick 261206-bz1: the MAGENTA_BRISTLES study panel mapped onto the
  // Studio controls; pigment is the bag's load (43), grain is granulation.
  'bristle-solid': {
    sizePx: 120,
    opacity: 100,
    grain: 35,
    pigment: 43,
    pickup: 100,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 0,
    featherNoise: 5,
    featherFalloff: 100,
    fiberWarp: 50,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 1,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-brush-011',
  },
  // quick 261214: Solid Bristle duplicated with the Knife-paint-001 tip.
  'bristle-solid-paint': {
    sizePx: 120,
    opacity: 100,
    grain: 35,
    pigment: 43,
    pickup: 100,
    edgeBlur: 0,
    edgeBlurFalloff: 50,
    dry: 0,
    featherNoise: 5,
    featherFalloff: 100,
    fiberWarp: 50,
    fiberLine: 0,
    fiberCell: 0,
    fiberValue: 0,
    emboss: 1,
    reliefReplace: 100,
    reliefEdge: 20,
    reliefPressure: 50,
    textureId: 'wc/default-knife-paint-001',
  },
};

const unregisters: Array<() => void> = [];

function registerSink(sink: (color: string) => void): () => void {
  const unregister = registerAquarelleBrushDefaultsColorSink(sink);
  unregisters.push(unregister);
  return unregister;
}

/** Count effective writes to the live bag (subscribe fires once on attach). */
function countBagWrites(): { count: () => number; stop: () => void } {
  let count = 0;
  const dispose = aquarelleParams.subscribe(() => {
    count += 1;
  });
  count = 0;
  return { count: () => count, stop: dispose };
}

function resetState(): void {
  resetAquarelleRecordState();
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleSelectedMediumId.value = 'acrylic';
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleSelectedTextureId.value = null;
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleWorkingHeight.value = 1080;
  aquarelleTipOffset.value = 1;
  aquarelleTipOffsetMode.value = 'brush';
  aquarelleTipOffsetStep.value = 1;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/** Every non-test view source, comments stripped. */
function viewSources(): Map<string, string> {
  const sources = new Map<string, string>();
  for (const entry of readdirSync(HERE, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    if (/\.test\.(ts|tsx)$/.test(entry.name)) continue;
    sources.set(
      entry.name,
      stripComments(readFileSync(resolve(HERE, entry.name), 'utf8')),
    );
  }
  return sources;
}

function filesMatching(sources: Map<string, string>, needle: string): string[] {
  return [...sources.entries()]
    .filter(([, source]) => source.includes(needle))
    .map(([name]) => name)
    .sort();
}

function countOf(sources: Map<string, string>, file: string, needle: string): number {
  const source = sources.get(file);
  expect(source, `${file} is a scanned source`).toBeDefined();
  return source!.split(needle).length - 1;
}

beforeEach(() => {
  resetState();
});

afterEach(() => {
  while (unregisters.length > 0) unregisters.pop()!();
  resetState();
});

describe('applyAquarelleBrushDefaults — the Gouache bag', () => {
  it('lands the sixteen values plus the procedural texture and touches nothing else', () => {
    aquarelleParams.value = { ...aquarelleParams.value, lift: 55 };
    aquarelleSelectedTextureId.value = 'wc/default-wootha-050';
    const writeCount = countBagWrites();
    applyAquarelleBrushDefaults('bristle-round');
    writeCount.stop();
    expect(writeCount.count(), 'one compare-then-write spread').toBe(1);
    expect(aquarelleParams.value.size).toBe(aquarellePaintCanonicalFromPx(60));
    expect(aquarelleParams.value.edgeFade, 'Opacity 98 is stored as transparency 2').toBe(2);
    expect(aquarelleParams.value.granulation).toBe(30);
    expect(aquarelleParams.value.load).toBe(100);
    expect(aquarelleParams.value.pickup).toBe(15);
    expect(aquarelleParams.value.edgeBlur).toBe(0);
    expect(aquarelleParams.value.edgeBlurFalloff).toBe(50);
    expect(aquarelleParams.value.dry).toBe(30);
    expect(aquarelleParams.value.featherNoise).toBe(0);
    expect(aquarelleParams.value.featherFalloff).toBe(50);
    expect(aquarelleParams.value.fiberWarp).toBe(4);
    expect(aquarelleParams.value.fiberLine).toBe(35);
    expect(aquarelleParams.value.fiberCell).toBe(5);
    expect(aquarelleParams.value.fiberValue).toBe(10);
    expect(aquarelleParams.value.emboss).toBe(1);
    expect(aquarelleParams.value.reliefReplace).toBe(100);
    expect(aquarelleParams.value.reliefEdge).toBe(20);
    expect(aquarelleParams.value.reliefPressure).toBe(50);
    expect(aquarelleParams.value.feather, 'the bag names no feather').toBe(
      DEFAULT_AQUARELLE_PARAMS.feather,
    );
    expect(aquarelleSelectedTextureId.value, 'Gouache is procedural').toBeNull();
    expect(aquarelleTipOffsetMode.value, 'Gouache lands the shipped Brush mode').toBe('brush');
    expect(aquarelleTipOffsetStep.value).toBe(1);
    expect(aquarelleTipOffset.value).toBe(1);
    expect(aquarelleParams.value.lift, 'the bag never moves lift').toBe(55);
    for (const key of OTHER_MEDIUM_KEYS) {
      expect(aquarelleParams.value[key], `bag never writes ${key}`).toBe(
        DEFAULT_AQUARELLE_PARAMS[key],
      );
    }
    // A pick is a pick: the same bag twice is a no-op the second time.
    const second = countBagWrites();
    applyAquarelleBrushDefaults('bristle-round');
    second.stop();
    expect(second.count(), 'a repeated bag writes nothing').toBe(0);
    expect(aquarelleParams.value.dry, 'the bag is still applied').toBe(30);
  });
});

describe('the eight response bags (quick 261202-m70)', () => {
  for (const [id, bag] of Object.entries(SIX_BAGS)) {
    it(`${id} lands its exact sixteen values and its texture binding`, () => {
      aquarelleSelectedTextureId.value = 'wc/custom-preexisting';
      applyAquarelleBrushDefaults(id);
      expect(aquarelleParams.value.size).toBe(aquarellePaintCanonicalFromPx(bag.sizePx));
      expect(aquarelleParams.value.edgeFade, 'opacity inverts into edgeFade').toBe(
        100 - bag.opacity,
      );
      expect(aquarelleParams.value.granulation).toBe(bag.grain);
      expect(aquarelleParams.value.load).toBe(bag.pigment);
      expect(aquarelleParams.value.pickup).toBe(bag.pickup);
      expect(aquarelleParams.value.edgeBlur).toBe(bag.edgeBlur);
      expect(aquarelleParams.value.edgeBlurFalloff).toBe(bag.edgeBlurFalloff);
      expect(aquarelleParams.value.dry).toBe(bag.dry);
      expect(aquarelleParams.value.featherNoise).toBe(bag.featherNoise);
      expect(aquarelleParams.value.featherFalloff).toBe(bag.featherFalloff);
      expect(aquarelleParams.value.fiberWarp).toBe(bag.fiberWarp);
      expect(aquarelleParams.value.fiberLine).toBe(bag.fiberLine);
      expect(aquarelleParams.value.fiberCell).toBe(bag.fiberCell);
      expect(aquarelleParams.value.fiberValue).toBe(bag.fiberValue);
      expect(aquarelleParams.value.emboss).toBe(bag.emboss);
      expect(aquarelleParams.value.reliefReplace).toBe(bag.reliefReplace);
      expect(aquarelleParams.value.reliefEdge).toBe(bag.reliefEdge);
      expect(aquarelleParams.value.reliefPressure).toBe(bag.reliefPressure);
      expect(aquarelleSelectedTextureId.value, `${id} texture`).toBe(bag.textureId);
      // quick 261214: the bag lands its Tip-spacing default (Brush / 1 unless
      // the response names otherwise).
      const expectedMode = bag.tipMode ?? 'brush';
      const expectedStep = bag.tipStep ?? 1;
      expect(aquarelleTipOffsetMode.value, `${id} tip mode`).toBe(expectedMode);
      expect(aquarelleTipOffsetStep.value, `${id} tip step`).toBe(expectedStep);
      expect(aquarelleTipOffset.value, `${id} recorded offset`).toBe(
        expectedMode === 'projection' ? 0 : expectedMode === 'brush' ? 1 : expectedStep,
      );
      expect(aquarelleParams.value.feather, 'no bag names feather').toBe(
        DEFAULT_AQUARELLE_PARAMS.feather,
      );
      expect(aquarelleParams.value.lift, 'no bag names lift').toBe(
        DEFAULT_AQUARELLE_PARAMS.lift,
      );
    });
  }
});

describe('the texture binding law (quick 261202-m70)', () => {
  it('a bag naming a texture binds it; a bag naming null clears it', () => {
    aquarelleSelectedTextureId.value = 'wc/custom-abc123';
    applyAquarelleBrushDefaults('bristle-impasto-soft');
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-charcoal-017');
    aquarelleSelectedTextureId.value = 'wc/default-wootha-050';
    applyAquarelleBrushDefaults('bristle-round');
    expect(aquarelleSelectedTextureId.value, 'null clears to procedural').toBeNull();
  });

  it('the Pen bag binds its Brush-018 tip (quick 261214: the last keyless bag)', () => {
    aquarelleSelectedTextureId.value = 'wc/custom-keepme';
    applyAquarelleBrushDefaults('pen');
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-brush-018');
  });
});

describe('applyAquarelleBrushDefaults — the Pen bag', () => {
  it('lands the pen values and its colour through the registered sink', () => {
    aquarelleSelectedTipId.value = 'pen';
    const colors: string[] = [];
    registerSink((color) => colors.push(color));
    applyAquarelleBrushDefaults('pen');
    // The Pen bag's canonical size is 15 px (brushes.ts sizePx).
    expect(aquarelleParams.value.size).toBe(aquarellePaintCanonicalFromPx(15));
    expect(aquarelleParams.value.granulation, 'the Grain row').toBe(25);
    expect(aquarelleParams.value.load).toBe(100);
    expect(aquarelleParams.value.pickup).toBe(0);
    expect(aquarelleParams.value.edgeFade, 'Opacity 100 is stored as transparency 0').toBe(0);
    expect(aquarelleParams.value.dry).toBe(0);
    expect(aquarelleParams.value.feather, 'the pen bag names feather 100').toBe(100);
    expect(aquarelleParams.value.featherNoise).toBe(60);
    expect(aquarelleParams.value.featherFalloff).toBe(100);
    expect(aquarelleParams.value.emboss).toBe(0);
    expect(aquarelleParams.value.reliefReplace).toBe(0);
    expect(aquarelleParams.value.reliefEdge).toBe(0);
    expect(aquarelleParams.value.reliefPressure).toBe(50);
    expect(aquarelleSelectedTextureId.value, 'the Pen tip is Brush-018').toBe(
      'wc/default-brush-018',
    );
    expect(colors, 'the pen pigment lands once').toEqual(['#333537']);
  });

  it('a Gouache application never calls the colour sink', () => {
    const colors: string[] = [];
    registerSink((color) => colors.push(color));
    applyAquarelleBrushDefaults('bristle-round');
    expect(colors, 'the Gouache bag names no colour').toEqual([]);
  });
});

describe('the brush-defaults colour sink lifecycle', () => {
  it('delivers until unregistered', () => {
    const colors: string[] = [];
    const unregister = registerSink((color) => colors.push(color));
    applyAquarelleBrushDefaults('pen');
    unregister();
    applyAquarelleBrushDefaults('pen');
    expect(colors, 'one delivery before the unregister').toEqual(['#333537']);
  });

  it('a second registration replaces the first and the stale unregister clears nothing', () => {
    const first: string[] = [];
    const second: string[] = [];
    const unregisterFirst = registerSink((color) => first.push(color));
    const unregisterSecond = registerSink((color) => second.push(color));
    applyAquarelleBrushDefaults('pen');
    expect(second, 'the last registration wins').toEqual(['#333537']);
    expect(first, 'the replaced sink is silent').toEqual([]);
    unregisterFirst();
    applyAquarelleBrushDefaults('pen');
    expect(second, 'a stale unregister never clears the live sink').toEqual([
      '#333537',
      '#333537',
    ]);
    unregisterSecond();
  });
});

describe('the bagless no-op paths', () => {
  it('a bagless preset and an unknown id write nothing and call no sink', () => {
    aquarelleSelectedTextureId.value = 'wc/custom-keepme';
    const colors: string[] = [];
    registerSink((color) => colors.push(color));
    const writeCount = countBagWrites();
    applyAquarelleBrushDefaults('round');
    applyAquarelleBrushDefaults('wc/does-not-exist');
    applyAquarelleBrushDefaults(null);
    writeCount.stop();
    expect(writeCount.count(), 'a bagless pick is a total no-op').toBe(0);
    expect(colors, 'no sink call without a bag colour').toEqual([]);
    expect(aquarelleSelectedTextureId.value, 'no texture write without a bag').toBe(
      'wc/custom-keepme',
    );
  });
});

describe('the ordering law — record first, bag last', () => {
  it('the record alone keeps dry 70 / feather 85; the bag then wins dry only', () => {
    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.dry, 'the acrylic record').toBe(70);
    expect(aquarelleParams.value.feather, 'the acrylic record').toBe(85);

    applyAquarelleBrushDefaults('bristle-round');
    expect(aquarelleParams.value.dry, 'the bag lands last').toBe(30);
    expect(aquarelleParams.value.feather, 'no bag names feather — the record stays').toBe(85);
    expect(aquarelleParams.value.load).toBe(100);
    expect(aquarelleParams.value.pickup).toBe(15);
  });
});

describe('the compile-time-only contract', () => {
  it('neither the record snapshot nor the stroke payload exposes the bag', () => {
    applyAquarelleBrushDefaults('pen');
    const snapshot = snapshotAquarelleRecord();
    const payload = buildAquarelleStrokePayload();
    expect('defaults' in snapshot, 'no defaults on the record').toBe(false);
    expect('defaults' in payload, 'no defaults on the payload').toBe(false);
  });
});

describe('the Studio wiring (quick 261124-tje)', () => {
  it('registers the colour sink inside a useEffect that depends on the setter', () => {
    const studio = stripComments(readFileSync(STUDIO_PATH, 'utf8'));
    const registerAt = studio.indexOf(
      'registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged)',
    );
    expect(registerAt, 'the Studio registers the colour sink').toBeGreaterThan(-1);
    const region = studio.slice(Math.max(0, registerAt - 300), registerAt + 300);
    expect(region, 'registered inside a useEffect').toContain('useEffect(');
    expect(region, 'the effect returns the unregister').toContain(
      'registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged)',
    );
    expect(region, 'the effect depends on the colour setter').toMatch(
      /\[\s*handleActiveColorChanged\s*\]/,
    );
  });

  it('lands the active bag once, after a positive working-height report', () => {
    const studio = stripComments(readFileSync(STUDIO_PATH, 'utf8'));
    expect(
      studio.split('applyAquarelleBrushDefaults(').length - 1,
      'exactly one landing call in the Studio',
    ).toBe(1);
    const landingAt = studio.indexOf('applyAquarelleBrushDefaults(');
    const region = studio.slice(Math.max(0, landingAt - 600), landingAt + 200);
    expect(region, 'inside a useEffect').toContain('useEffect(');
    expect(region, 'one-shot ref').toContain('brushDefaultsLandedRef');
    expect(region, 'positive canvasHeight guard').toMatch(/canvasHeight\s*<=\s*0/);
    expect(region, 're-runs on the working-height report').toMatch(/\[\s*canvasHeight\s*\]/);
    expect(studio, 'lands the SELECTED brush\'s bag').toContain(
      'applyAquarelleBrushDefaults(aquarelleSelectedTipId.value)',
    );
  });

  it('keeps the bag call in exactly three files', () => {
    const sources = viewSources();
    sources.set(
      'PhysicsPaintStudio.tsx',
      stripComments(readFileSync(STUDIO_PATH, 'utf8')),
    );
    expect(filesMatching(sources, 'applyAquarelleBrushDefaults(')).toEqual([
      'PhysicsPaintStudio.tsx',
      'aquarellePaintControls.ts',
      'aquarelleRecordState.ts',
    ]);
    // 4 = the definition + the Brush-tool branch + the Blend-tool branch
    // (quick 261226-qeu: the Blend landing mirrors Brush's crossing) +
    // pickAquarelleMedium.
    expect(countOf(sources, 'aquarelleRecordState.ts', 'applyAquarelleBrushDefaults(')).toBe(4);
    expect(countOf(sources, 'aquarellePaintControls.ts', 'applyAquarelleBrushDefaults(')).toBe(1);
    expect(countOf(sources, 'PhysicsPaintStudio.tsx', 'applyAquarelleBrushDefaults(')).toBe(1);
  });
});
