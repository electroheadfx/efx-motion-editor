// ============================================================
//  aquarelleFootprint — the ONE numeric footprint law shared
//  by the engine and the cursor (261028-k03c D6).
//
//  Every expectation below is computed from the engine's own
//  `toEngineParams` / `buildBrushForStroke`, never from hand-
//  copied constants, so the cursor cannot drift from what the
//  engine actually stamps.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as efxPackage from '@efxlab/efx-watercolor';
import {
  buildBrushForStroke,
  NEUTRAL_TOOL_OVERRIDES,
  registerMask,
  resetMaskRegistry,
  TIP_MASK_BYTES,
  tipHeadingMinTravel,
  toEngineParams,
  type AquarelleTool,
  type AquarelleToolOverrides,
  type TravelHeadingState,
} from '@efxlab/efx-watercolor';
import {
  advanceCursorHeading,
  aquarelleFootprintFor,
  aquarellePressureRingFor,
  cursorPreviewPressure,
  footprintCssSize,
  type AquarelleFootprint,
  type AquarelleFootprintInput,
} from './aquarelleFootprint';
import { canonicalFromDiameter, responseFullPressureSize } from './aquarelleBrushSize';
import {
  aquarelleActiveCanonicalSize,
  aquarelleLiftSize,
  setAquarelleLiftSize,
  setAquarelleParam,
  setAquarelleTool,
  aquarelleParams,
} from '../view/aquarelleRecordState';

// 63-06 / G-2: count real builds through a delegating wrapper. The footprint
// cache is module state with no accessor, so the build count is the observable
// that proves a mask replacement (or a registry reset) invalidated it.
const brushBuildState = vi.hoisted(() => ({ count: 0 }));

vi.mock('@efxlab/efx-watercolor', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@efxlab/efx-watercolor')>();
  return {
    ...actual,
    buildBrushForStroke: (...args: Parameters<typeof actual.buildBrushForStroke>) => {
      brushBuildState.count += 1;
      return actual.buildBrushForStroke(...args);
    },
  };
});

const DEG = Math.PI / 180;

function sizeMult(size: number): number {
  return Math.pow(3, ((toEngineParams({ size }).size ?? 0.5) - 0.5) * 2);
}

function brushOf(id: string, overrides: AquarelleToolOverrides = NEUTRAL_TOOL_OVERRIDES) {
  return buildBrushForStroke(id, { textureId: null, overrides });
}

/** The 261209-ndg extra: typed here so the RED pins compile before the input
 *  field lands (the intersection stays valid once it is part of the input). */
type FootprintExtra = Partial<AquarelleFootprintInput> & { pressureSize?: number };

function fp(
  tool: AquarelleTool,
  tipId: string | null,
  extra: FootprintExtra = {},
): AquarelleFootprint {
  return aquarelleFootprintFor({
    tool,
    tipId,
    textureId: null,
    toolOverrides: NEUTRAL_TOOL_OVERRIDES,
    size: 40,
    pressure: 0.4,
    moveAngle: 0,
    tiltX: 0,
    tiltY: 0,
    ...extra,
  });
}

describe('radius law (footprint table)', () => {
  it('brush matches (size0 + Δ·pr^pressureSize)·sizeMult·0.8 at 0.4 and 1.0, sizes 12/40/80', () => {
    for (const size of [12, 40, 80]) {
      for (const pressure of [0.4, 1]) {
        const b = brushOf('filbert');
        const expected =
          (b.size[0] + (b.size[1] - b.size[0]) * Math.pow(pressure, b.pressureSize)) *
          sizeMult(size) *
          0.8;
        const actual = fp('brush', 'filbert', { size, pressure }).radiusDoc;
        expect(actual, `size ${size} pressure ${pressure}`).toBeCloseTo(expected, 10);
      }
    }
  });

  it('water is exactly brush × 1.3 at speed 0', () => {
    for (const pressure of [0.4, 1]) {
      const brush = fp('brush', 'mop', { pressure }).radiusDoc;
      expect(fp('water', 'mop', { pressure }).radiusDoc).toBeCloseTo(brush * 1.3, 10);
    }
  });

  it('blender follows the brush radius law (the pen law is retired)', () => {
    for (const size of [12, 40, 80]) {
      for (const pressure of [0.4, 1]) {
        const b = brushOf('filbert');
        const expected =
          (b.size[0] + (b.size[1] - b.size[0]) * Math.pow(pressure, b.pressureSize)) *
          sizeMult(size) *
          0.8;
        expect(fp('blender', 'filbert', { size, pressure }).radiusDoc).toBeCloseTo(expected, 10);
      }
    }
  });

  it('lift is (0.012 + 0.03·pr)·sizeMult', () => {
    for (const size of [12, 40, 80]) {
      for (const pressure of [0.4, 1]) {
        const expected = (0.012 + 0.03 * pressure) * sizeMult(size);
        expect(fp('lift', 'filbert', { size, pressure }).radiusDoc).toBeCloseTo(expected, 10);
      }
    }
  });
});

describe('shape law', () => {
  it('aspect is b.aspect for brush/water/lift/blender', () => {
    for (const id of ['filbert', 'flat', 'round']) {
      const b = brushOf(id);
      for (const tool of ['brush', 'water', 'lift', 'blender'] as const) {
        expect(fp(tool, id).aspect, `${tool}/${id}`).toBeCloseTo(b.aspect, 12);
      }
    }
  });

  it('reads the tip through the same buildBrushForStroke binding the engine uses', () => {
    const overrides: AquarelleToolOverrides = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 1.5 };
    const b = brushOf('filbert', overrides);
    const actual = aquarelleFootprintFor({
      tool: 'brush',
      tipId: 'filbert',
      textureId: null,
      toolOverrides: overrides,
      size: 40,
      pressure: 0.4,
      moveAngle: 0,
      tiltX: 0,
      tiltY: 0,
    });
    expect(actual.aspect).toBeCloseTo(b.aspect, 12);
  });

  it('rounded is true exactly when aspect < 0.6 for brush/water/lift/blender', () => {
    expect(brushOf('flat').aspect).toBeLessThan(0.6);
    expect(brushOf('round').aspect).toBeGreaterThanOrEqual(0.6);
    for (const tool of ['brush', 'water', 'lift', 'blender'] as const) {
      expect(fp(tool, 'flat').rounded, tool).toBe(true);
      expect(fp(tool, 'round').rounded, tool).toBe(false);
    }
  });
});

describe('rotation law (Engine.brushAngle)', () => {
  it('fixed rotation without tilt is the preset angle', () => {
    const b = brushOf('flat');
    expect(fp('brush', 'flat').angle).toBeCloseTo(b.angle * DEG, 12);
  });

  it('fixed rotation takes the live tilt azimuth above hypot 12 and the preset angle at exactly 12', () => {
    const b = brushOf('flat');
    expect(fp('brush', 'flat', { tiltX: 30, tiltY: -20 }).angle).toBeCloseTo(
      Math.atan2(20, 30),
      12,
    );
    // A vertical pen tells us nothing — the threshold is strict.
    expect(fp('brush', 'flat', { tiltX: 12, tiltY: 0 }).angle).toBeCloseTo(b.angle * DEG, 12);
  });

  it('follow adds the movement direction to the preset angle', () => {
    const b = brushOf('hake');
    expect(b.rotation).toBe('follow');
    expect(fp('brush', 'hake', { moveAngle: 0.7 }).angle).toBeCloseTo(0.7 + b.angle * DEG, 12);
  });

  it('random holds the last non-random angle', () => {
    const fixed = brushOf('flat');
    fp('brush', 'flat');
    const random = brushOf('sponge');
    expect(random.rotation).toBe('random');
    expect(fp('brush', 'sponge').angle).toBeCloseTo(fixed.angle * DEG, 12);
    // A later fixed sample updates the carried angle; random still returns it.
    fp('brush', 'flat', { tiltX: 40, tiltY: -40 });
    expect(fp('brush', 'sponge').angle).toBeCloseTo(Math.atan2(40, 40), 12);
  });

  it('the blender follows the brush rotation law (the pen zero-angle branch is retired)', () => {
    expect(fp('blender', 'flat', { tiltX: 40, tiltY: -40 }).angle).toBeCloseTo(
      Math.atan2(40, 40),
      12,
    );
  });
});

describe('cursorPreviewPressure', () => {
  it('is the live pen pressure while a pen is pressed', () => {
    expect(cursorPreviewPressure('pen', 1, 0.73)).toBe(0.73);
  });

  it('falls back to the 0.4 hover pressure off-press or without pen pressure', () => {
    expect(cursorPreviewPressure('pen', 0, 0.73)).toBe(0.4);
    expect(cursorPreviewPressure('mouse', 1, 0.5)).toBe(0.4);
    expect(cursorPreviewPressure('pen', 1, 0)).toBe(0.4);
    expect(cursorPreviewPressure('pen', 1, Number.NaN)).toBe(0.4);
  });
});

describe('footprint brush cache is generation-aware (63-06 / G-2 / T-63-18)', () => {
  const MASKED = 'wc/custom-footprint-generation';
  const uniformMask = (value: number) => new Uint8Array(TIP_MASK_BYTES).fill(value);

  beforeEach(() => {
    resetMaskRegistry();
    brushBuildState.count = 0;
  });

  afterEach(() => {
    resetMaskRegistry();
  });

  it('rebuilds the footprint brush when a mask changes under an unchanged id', () => {
    registerMask(MASKED, uniformMask(30));
    fp('brush', MASKED);
    expect(brushBuildState.count, 'first read builds once').toBe(1);

    fp('brush', MASKED);
    expect(brushBuildState.count, 'an unchanged generation stays a cache hit').toBe(1);

    registerMask(MASKED, uniformMask(210));
    fp('brush', MASKED);
    expect(brushBuildState.count, 'a mask replacement rebuilds the brush').toBe(2);
  });

  it('after resetMaskRegistry a texture id reverts to the response footprint', () => {
    registerMask(MASKED, uniformMask(30));
    // quick-261115-oh9: the RESPONSE owns the physics. 'round' is a fixed-
    // rotation response, so a texture never turns it into a follow tip.
    const textured = fp('brush', 'round', { textureId: MASKED, moveAngle: 0.7 });
    expect(textured.angle, 'the textured tip keeps the response rotation').toBe(0);
    expect(brushBuildState.count, 'the textured brush was built once').toBe(1);

    resetMaskRegistry();
    const reverted = fp('brush', 'round', { textureId: MASKED, moveAngle: 0.7 });
    expect(reverted.angle, 'reset keeps the response rotation').toBe(0);
    expect(brushBuildState.count, 'the cached textured brush was rebuilt').toBe(2);
  });
});

describe('footprint texture axis (quick-261115-oh9)', () => {
  beforeEach(() => {
    resetMaskRegistry();
    brushBuildState.count = 0;
  });

  it('invalidates its single-entry cache when textureId changes', () => {
    fp('brush', 'round', { textureId: null });
    expect(brushBuildState.count, 'the untextured brush was built once').toBe(1);

    fp('brush', 'round', { textureId: null });
    expect(brushBuildState.count, 'an unchanged texture stays a cache hit').toBe(1);

    fp('brush', 'round', { textureId: 'wc/custom-4a7c19' });
    expect(brushBuildState.count, 'a texture change rebuilds the brush').toBe(2);

    fp('brush', 'round', { textureId: 'wc/custom-4a7c19' });
    expect(brushBuildState.count, 'the textured entry caches').toBe(2);
  });
});

describe('footprintCssSize', () => {
  it('scales the document radius by the displayed layer height', () => {
    const footprint: AquarelleFootprint = { radiusDoc: 0.25, aspect: 0.5, angle: 0, rounded: true };
    expect(footprintCssSize(footprint, 400)).toEqual({ width: 200, height: 100 });
  });

  it('never produces a negative size before the layer has a height', () => {
    const footprint: AquarelleFootprint = { radiusDoc: 0.25, aspect: 0.5, angle: 0, rounded: false };
    expect(footprintCssSize(footprint, 0)).toEqual({ width: 0, height: 0 });
  });

  it('mirrors the engine minimums so a tiny or flat tip stays visible (IN-03)', () => {
    const footprint: AquarelleFootprint = { radiusDoc: 0.001, aspect: 0.1, angle: 0, rounded: true };
    // Engine.updateCursor: d = max(4, …), h = max(3, d · aspect).
    expect(footprintCssSize(footprint, 100)).toEqual({ width: 4, height: 3 });
  });
});

// quick 261116-inu / Task 8 — the px size law and the lift split. The size
// controls store a canonical; this law turns it into the px the engine stamps
// at full pressure, so a displayed 512 must paint 512 px and a displayed 1
// must stay 1 (the retired floor is gone, the footprint law adds none).
describe('pixel-true size law (quick 261116-inu / Task 8)', () => {
  it('Round at workingHeight 1080: canonical for 512 paints 512 +/- 1 px, canonical for 1 paints 1 +/- 0.01', () => {
    const fullPressure = brushOf('round').size[1];
    const ring = (size: number): AquarelleFootprint =>
      aquarelleFootprintFor({
        tool: 'brush',
        tipId: 'round',
        textureId: null,
        toolOverrides: NEUTRAL_TOOL_OVERRIDES,
        size,
        // Full pressure: brushRadius collapses to brush.size[1].
        pressure: 1,
        moveAngle: 0,
        tiltX: 0,
        tiltY: 0,
      });

    const diameter512 = 2 * ring(canonicalFromDiameter(512, fullPressure, 1080)).radiusDoc * 1080;
    expect(diameter512).toBeGreaterThanOrEqual(511);
    expect(diameter512).toBeLessThanOrEqual(513);
    expect(diameter512).toBeCloseTo(512, 1);

    const diameter1 = 2 * ring(canonicalFromDiameter(1, fullPressure, 1080)).radiusDoc * 1080;
    expect(diameter1).toBeGreaterThanOrEqual(0.99);
    expect(diameter1).toBeLessThanOrEqual(1.01);
    expect(diameter1).toBeCloseTo(1, 2);
  });

  it('lift: aquarelleActiveCanonicalSize is the lift size and sweeping the paint canonical never moves the ring', () => {
    const previousPaintSize = aquarelleParams.value.size;
    setAquarelleLiftSize(34);
    setAquarelleTool('lift');
    try {
      expect(aquarelleActiveCanonicalSize(), 'the one selector reads the lift canonical').toBe(
        aquarelleLiftSize.value,
      );
      const liftRing = (): AquarelleFootprint =>
        aquarelleFootprintFor({
          tool: 'lift',
          tipId: 'filbert',
          textureId: null,
          toolOverrides: NEUTRAL_TOOL_OVERRIDES,
          size: aquarelleActiveCanonicalSize(),
          pressure: 0.4,
          moveAngle: 0,
          tiltX: 0,
          tiltY: 0,
        });
      // Engine.radius('lift'): (0.012 + 0.03·pr) · sizeMult.
      const expectedRadius = (0.012 + 0.03 * 0.4) * sizeMult(34);
      const first = liftRing();
      expect(first.radiusDoc).toBeCloseTo(expectedRadius, 12);

      for (const paintSize of [1, 12, 40, 80, 200, 512, 800]) {
        setAquarelleParam('size', paintSize);
        expect(aquarelleActiveCanonicalSize(), `paint size ${paintSize} never leaks into the lift`).toBe(34);
        expect(liftRing().radiusDoc).toBeCloseTo(expectedRadius, 12);
      }
    } finally {
      setAquarelleTool('brush');
      setAquarelleLiftSize(12);
      setAquarelleParam('size', previousPaintSize);
    }
    // Back on Brush, the same selector returns the paint canonical.
    expect(aquarelleActiveCanonicalSize()).toBe(aquarelleParams.value.size);
  });
});

// quick 261209-ndg (dynamic-size design) — the Pressure size footprint GROWS
// with REAL pen pressure, mirrored by the cursor ring (quick 261221-kwj: the
// addition serves the eight Medium surface responses; quick 261224-j3y: their
// base is pressure-invariant — pressureTaperFactor returns 1 → the base is
// size[1] — so the px addition is the ONLY pressure-size term,
// diameter(p) = brushPx + maxPx·p). The engine adds `solidPressureRadius` to
// `brushRadius`; the ring must be the same area the stroke will cover, so the
// footprint law reads the same package helpers (ONE law, two consumers). A
// pressure-less pointer (sizePressure 0, the mouse) adds nothing — exactly the
// Size-set base.
describe('261209-ndg dynamic Pressure size (cursor mirror)', () => {
  type PressureLaw = (
    brushId: string,
    amount: number,
    pressure: number,
    docHeight: number,
  ) => number;
  const packageSolidPressureRadius = (): PressureLaw | undefined =>
    (efxPackage as unknown as Record<string, unknown>).solidPressureRadius as
      | PressureLaw
      | undefined;
  const H = 1080;

  it('the package exports the ONE dynamic-size law', () => {
    expect(
      typeof packageSolidPressureRadius(),
      'solidPressureRadius is exported from the package',
    ).toBe('function');
  });

  it('a mouse (no size pressure) and v = 0 leave the shipped footprint byte-identical', () => {
    const shipped = fp('brush', 'bristle-solid').radiusDoc;
    expect(
      fp('brush', 'bristle-solid', { pressureSize: 0, sizePressure: 1, docHeight: H }).radiusDoc,
    ).toBe(shipped);
    for (const pressure of [0, 0.4, 1]) {
      expect(
        fp('brush', 'bristle-solid', {
          pressureSize: 200,
          sizePressure: 0,
          docHeight: H,
          pressure,
        }).radiusDoc,
        `no pen pressure at ${pressure}`,
      ).toBe(fp('brush', 'bristle-solid', { pressure }).radiusDoc);
    }
    // The row alone (no size pressure feeding it) never grows the ring.
    expect(fp('brush', 'bristle-solid', { pressureSize: 200, docHeight: H }).radiusDoc).toBe(
      shipped,
    );
  });

  it('grows the diameter by the row px at full pressure, linearly below it', () => {
    const shipped04 = fp('brush', 'bristle-solid', { pressure: 0.4 }).radiusDoc;
    expect(
      fp('brush', 'bristle-solid', { pressureSize: 200, sizePressure: 0.4, docHeight: H })
        .radiusDoc,
    ).toBeCloseTo(shipped04 + 80 / (2 * H), 10);
    // 10 px base + 200 → 210 px at full pressure: +200 px of diameter.
    const shipped1 = fp('brush', 'bristle-solid', { pressure: 1 }).radiusDoc;
    expect(
      fp('brush', 'bristle-solid', { pressureSize: 200, sizePressure: 1, docHeight: H }).radiusDoc,
    ).toBeCloseTo(shipped1 + 200 / (2 * H), 10);
  });

  it('is inert for watercolor responses — their own exponent owns the taper', () => {
    for (const id of ['round']) {
      const shipped = fp('brush', id, { pressure: 0.4 }).radiusDoc;
      expect(
        fp('brush', id, { pressureSize: 500, sizePressure: 1, docHeight: H }).radiusDoc,
        `${id} is untouched`,
      ).toBe(shipped);
    }
    // quick 261225-hvk: the blender follows the brush arm — the surface
    // response's dynamic-size addition applies to it too (pressure 0.4).
    const blenderBase = fp('blender', 'bristle-solid', { sizePressure: 0.4 }).radiusDoc;
    expect(
      fp('blender', 'bristle-solid', {
        pressureSize: 500,
        sizePressure: 0.4,
        docHeight: H,
      }).radiusDoc,
    ).toBeCloseTo(blenderBase + (500 * 0.4) / (2 * H), 10);
    // Lift has no brush law at all.
    expect(
      fp('lift', 'bristle-solid', { pressureSize: 500, sizePressure: 1, docHeight: H }).radiusDoc,
    ).toBe(fp('lift', 'bristle-solid', { pressure: 0.4 }).radiusDoc);
  });

  it('every Medium surface response has a pressure-invariant base — Max size 0 is exactly the Brush size at every pressure', () => {
    for (const id of [
      'bristle-round',
      'bristle-acrylic',
      'bristle-impasto-soft',
      'bristle-impasto-hard',
      'bristle-chalk',
      'bristle-fiber-soft',
      'bristle-solid',
      'bristle-solid-paint',
    ]) {
      const base = brushOf(id).size[1] * sizeMult(40) * 0.8;
      for (const pressure of [0, 0.1, 0.4, 1]) {
        expect(
          fp('brush', id, { pressure, pressureSize: 0, sizePressure: 1, docHeight: H }).radiusDoc,
          `${id} at p=${pressure}`,
        ).toBeCloseTo(base, 10);
        // The mouse arm (no real pen pressure, the row set) reads the same base.
        expect(
          fp('brush', id, { pressure, pressureSize: 500, sizePressure: 0, docHeight: H })
            .radiusDoc,
          `${id} mouse at p=${pressure}`,
        ).toBeCloseTo(base, 10);
      }
    }
  });

  it('linear size law — diameter(p) = brushPx + maxPx·p for Brush size 10 px + Max size 300', () => {
    for (const id of ['bristle-round', 'bristle-chalk', 'bristle-acrylic']) {
      const canonical = canonicalFromDiameter(
        10,
        responseFullPressureSize(id, null, NEUTRAL_TOOL_OVERRIDES),
        H,
      );
      expect(
        responseFullPressureSize(id, null, NEUTRAL_TOOL_OVERRIDES),
        `${id} full-pressure size is the brush's size[1]`,
      ).toBe(brushOf(id).size[1]);
      for (const [pressure, diameterPx] of [
        [0, 10],
        [0.1, 40],
        [0.4, 130],
        [1, 310],
      ] as const) {
        const actual = fp('brush', id, {
          size: canonical,
          pressure,
          pressureSize: 300,
          sizePressure: pressure,
          docHeight: H,
        }).radiusDoc;
        expect(actual, `${id} at p=${pressure}`).toBeCloseTo(
          (10 + 300 * pressure) / (2 * H),
          10,
        );
        expect(actual, `${id} diameter at p=${pressure}`).toBeCloseTo(
          diameterPx / (2 * H),
          10,
        );
      }
    }
  });

  it('water composes the growth BEFORE the shipped × 1.3', () => {
    const brush04 = fp('brush', 'bristle-solid', { pressure: 0.4 }).radiusDoc;
    expect(
      fp('water', 'bristle-solid', { pressureSize: 200, sizePressure: 0.4, docHeight: H })
        .radiusDoc,
    ).toBeCloseTo((brush04 + 80 / (2 * H)) * 1.3, 10);
  });

  it('one law: the ring equals the base footprint plus the package growth', () => {
    const law = packageSolidPressureRadius();
    expect(typeof law, 'the helper is the package export').toBe('function');
    if (!law) return;
    const base = fp('brush', 'bristle-solid', { pressure: 0.4 }).radiusDoc;
    for (const [amount, sizePressure] of [
      [200, 0],
      [200, 0.4],
      [200, 1],
      [500, 0.75],
      [0, 1],
    ] as const) {
      expect(
        fp('brush', 'bristle-solid', { pressureSize: amount, sizePressure, docHeight: H })
          .radiusDoc,
        `amount ${amount} sizePressure ${sizePressure}`,
      ).toBeCloseTo(base + law('bristle-solid', amount, sizePressure, H), 10);
    }
  });
});

// quick 261230-fum — the pressure-size preview ring: the cursor draws a second
// concentric ring in 30% gray for the full-pressure reach (Brush size + Max
// size), only in the dual-band Brush context and only when strictly larger
// than the white ring's footprint. One law: the ring IS `aquarelleFootprintFor`
// at pressure 1 / sizePressure 1 — same aspect/angle/rounded, never retyped.
describe('quick 261230-fum pressure-size preview ring (double cursor)', () => {
  const H = 1080;
  // Mirrors what AquarelleBrushCursor assembles: hover pressure 0.4, no real
  // pen pressure (sizePressure 0), the Max size row at 200, the working height
  // the engine divides by.
  const brushInput = (extra: FootprintExtra = {}): AquarelleFootprintInput => ({
    tool: 'brush',
    tipId: 'bristle-solid',
    textureId: null,
    toolOverrides: NEUTRAL_TOOL_OVERRIDES,
    size: 40,
    pressure: 0.4,
    pressureSize: 200,
    sizePressure: 0,
    docHeight: H,
    moveAngle: 0,
    tiltX: 0,
    tiltY: 0,
    ...extra,
  });

  it('dual-band Brush context: the reach is current + Max size px at full pressure, same shape', () => {
    for (const id of ['bristle-solid', 'bristle-round']) {
      const input = brushInput({ tipId: id });
      const current = aquarelleFootprintFor(input);
      const ring = aquarellePressureRingFor(input, current);
      expect(ring, `${id} has a reach ring`).not.toBeNull();
      expect(ring!.radiusDoc, `${id} radius`).toBeCloseTo(current.radiusDoc + 200 / (2 * H), 10);
      expect(ring!.aspect, `${id} aspect`).toBe(current.aspect);
      expect(ring!.angle, `${id} angle`).toBe(current.angle);
      expect(ring!.rounded, `${id} rounded`).toBe(current.rounded);
      // One law: the ring equals the same input's footprint at full pressure.
      const full = fp('brush', id, {
        pressure: 1,
        pressureSize: 200,
        sizePressure: 1,
        docHeight: H,
      });
      expect(ring!.radiusDoc, `${id} one law`).toBeCloseTo(full.radiusDoc, 10);
    }
  });

  it('null when the reach cannot grow — Max size 0 or an unknown working height', () => {
    for (const [label, extra] of [
      ['Max size 0', { pressureSize: 0 }],
      ['Max size absent', { pressureSize: undefined }],
      ['docHeight 0', { docHeight: 0 }],
      ['docHeight absent', { docHeight: undefined }],
    ] as [string, FootprintExtra][]) {
      const input = brushInput(extra);
      const current = aquarelleFootprintFor(input);
      expect(aquarellePressureRingFor(input, current), label).toBeNull();
    }
  });

  it('null outside the dual-band Brush context — other tools, watercolor responses, Pen, no tip', () => {
    for (const tool of ['blender', 'water', 'watercolor', 'lift'] as AquarelleTool[]) {
      const input = brushInput({ tool, tipId: 'bristle-solid' });
      const current = aquarelleFootprintFor(input);
      expect(aquarellePressureRingFor(input, current), `${tool} has no reach ring`).toBeNull();
    }
    for (const tipId of ['round', 'pen', null]) {
      const input = brushInput({ tipId, pressureSize: 500 });
      const current = aquarelleFootprintFor(input);
      expect(aquarellePressureRingFor(input, current), `${tipId} has no surface reach`).toBeNull();
    }
  });

  it('a pressed pen grows into the reach — and the rings coincide at full pressure', () => {
    const pressed = brushInput({ pressure: 0.5, sizePressure: 0.5 });
    const current = aquarelleFootprintFor(pressed);
    const ring = aquarellePressureRingFor(pressed, current);
    expect(ring, 'pressed pen keeps the reach ring').not.toBeNull();
    expect(ring!.radiusDoc).toBeCloseTo(current.radiusDoc + 100 / (2 * H), 10);
    expect(ring!.radiusDoc).toBeGreaterThan(current.radiusDoc);
    // Full pen pressure: the white ring already IS the reach → no gray ring.
    const full = brushInput({ pressure: 1, sizePressure: 1 });
    const fullCurrent = aquarelleFootprintFor(full);
    expect(aquarellePressureRingFor(full, fullCurrent)).toBeNull();
  });
});

// quick 261209-q4m — the cursor's stable heading: the ring holds its direction
// on the SAME accumulated net-chord window the stroke tip rides (`tipHeading.ts`
// in the package), so a slow tremor previews exactly what the stroke paints.
// The gate is the package's own formula at the footprint's radius and the
// working height — never retyped constants.
describe('261209-q4m cursor heading window (preview = render)', () => {
  const H = 1080;
  const RADIUS = 0.13; // the gate's fraction arm owns the window: 0.013 doc
  const GATE = tipHeadingMinTravel(RADIUS, H);

  const fresh = (angle = Number.NaN): TravelHeadingState => ({ angle, accX: 0, accY: 0 });
  const px = (doc: number): number => doc * H;

  it('holds under a tremor that nets below the window', () => {
    const state = fresh(0.4);
    for (let n = 0; n < 6; n += 1) {
      // forward 1.6 px + alternating ±1.3 px perpendicular — 8.9 px net < 14.7
      expect(
        advanceCursorHeading(state, 1.6, n % 2 === 0 ? 1.3 : -1.3, H, RADIUS),
        `sample ${n}`,
      ).toBeNull();
    }
    expect(state.angle).toBe(0.4);
  });

  it('a non-finite move or a layer without height updates nothing', () => {
    const state = fresh(0.2);
    expect(advanceCursorHeading(state, Number.NaN, 3, H, RADIUS)).toBeNull();
    expect(advanceCursorHeading(state, 3, Number.POSITIVE_INFINITY, H, RADIUS)).toBeNull();
    expect(advanceCursorHeading(state, 3, 3, 0, RADIUS)).toBeNull();
    expect(advanceCursorHeading(state, 3, 3, Number.NaN, RADIUS)).toBeNull();
    expect(state.angle).toBe(0.2);
    expect(state.accX).toBe(0);
    expect(state.accY).toBe(0);
  });

  it('maps the screen delta into the y-up document frame', () => {
    const right = fresh();
    expect(advanceCursorHeading(right, 100, 0, 100, RADIUS)).toBe(0);
    // Screen-down is document-down: a negative angle.
    const down = fresh();
    expect(advanceCursorHeading(down, 0, 100, 100, RADIUS)).toBeCloseTo(-Math.PI / 2, 12);
    const downRight = fresh();
    expect(advanceCursorHeading(downRight, 100, 100, 100, RADIUS)).toBeCloseTo(-Math.PI / 4, 12);
  });

  it('resets the window after an update — the very next small move holds', () => {
    const state = fresh();
    expect(advanceCursorHeading(state, px(1), 0, H, RADIUS)).toBe(0);
    expect(state.accX).toBe(0);
    expect(state.accY).toBe(0);
    expect(advanceCursorHeading(state, px(0.005), 0, H, RADIUS)).toBeNull();
  });

  it('the gate is exactly the package\'s tipHeadingMinTravel at this footprint', () => {
    expect(GATE).toBeCloseTo(0.1 * RADIUS, 12);
    const under = fresh();
    expect(advanceCursorHeading(under, px(GATE - 1e-6), 0, H, RADIUS)).toBeNull();
    // The accumulated window crosses on the next sliver: a full step.
    expect(advanceCursorHeading(under, px(2e-6), 0, H, RADIUS)).toBe(0);
    // One move over the window updates in a single step.
    const over = fresh();
    expect(advanceCursorHeading(over, px(GATE * 1.01), 0, H, RADIUS)).toBe(0);
  });
});
