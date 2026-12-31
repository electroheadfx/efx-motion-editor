import { describe, expect, it } from 'vitest';
import { knobFractionFromPointer } from './sliderStepperKnob';

/** A point at `theta` degrees on the dial circle (screen y flipped: dy = -r sin). */
function pointAt(theta: number, r = 10): { dx: number; dy: number } {
  const radians = (theta * Math.PI) / 180;
  return { dx: r * Math.cos(radians), dy: -r * Math.sin(radians) };
}

describe('knobFractionFromPointer (quick 261231-lng)', () => {
  it('maps the dial sweep 225 deg -> 0, 90 deg -> 0.5, -45 deg -> 1', () => {
    const start = pointAt(225);
    expect(knobFractionFromPointer(start.dx, start.dy)).toBeCloseTo(0, 6);
    expect(knobFractionFromPointer(0, -10)).toBeCloseTo(0.5, 6); // 90 deg: straight up (dy flipped)
    const end = pointAt(315);
    expect(knobFractionFromPointer(end.dx, end.dy)).toBeCloseTo(1, 6);
  });

  it('interpolates linearly around the arc', () => {
    const west = pointAt(180);
    expect(knobFractionFromPointer(west.dx, west.dy)).toBeCloseTo(1 / 6, 6);
    expect(knobFractionFromPointer(10, 0)).toBeCloseTo(5 / 6, 6); // 0 deg: due right
    const lowerRight = pointAt(337.5);
    expect(knobFractionFromPointer(lowerRight.dx, lowerRight.dy)).toBeCloseTo(0.9167, 4);
  });

  it('snaps the bottom dead sector to the nearest end (270 deg tie -> 0)', () => {
    const at240 = pointAt(240);
    expect(knobFractionFromPointer(at240.dx, at240.dy)).toBe(0);
    expect(knobFractionFromPointer(0, 10)).toBe(0); // 270 deg straight down: the tie
    const at300 = pointAt(300);
    expect(knobFractionFromPointer(at300.dx, at300.dy)).toBe(1);
  });

  it('returns null inside the 6 px centre dead zone', () => {
    expect(knobFractionFromPointer(3, 4)).toBeNull(); // hypot 5 < 6
    expect(knobFractionFromPointer(6, 0)).not.toBeNull();
  });
});
