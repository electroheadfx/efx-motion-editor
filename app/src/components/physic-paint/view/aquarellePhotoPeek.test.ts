// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo overlay pure helpers.
//
//  aquarellePhotoPeekHeld is a session-only compare-then-write signal;
//  shouldDrawPhotoPeek, photoPeekColorGrade, resolvePhotoPeekPlacement
//  (the bake's zoom = width / projectWidth formula) and planPhotoPeekDraws
//  (script order, pending-decode skip) are pure functions.
// ============================================================

import { describe, expect, it } from 'vitest';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { PhotoReferenceTrack } from '../../../efx-paint/document/efxPaintDocument';
import {
  aquarellePhotoPeekHeld,
  photoPeekColorGrade,
  planPhotoPeekDraws,
  resolvePhotoPeekPlacement,
  setAquarellePhotoPeekHeld,
  shouldDrawPhotoPeek,
} from './aquarellePhotoPeek';
import { photoReferencePlacement } from './aquarellePhotoSource';
import { resolveReferenceDrawPlacement } from './PhysicsPaintReferenceTransform';

const TRANSFORM = { x: 100, y: -50, scaleX: 1.5, scaleY: 0.5, rotation: 30 };

function makeEvent(overrides: Partial<AquarellePhotoEvent> = {}): AquarellePhotoEvent {
  return {
    kind: 'photo',
    tick: 0,
    recordedOrder: 0,
    photoId: 1,
    playFrame: 0,
    keyId: 'key',
    sourceRef: 'photo-source',
    transform: { ...TRANSFORM },
    opacity: 1,
    projectWidth: 1000,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  };
}

describe('aquarellePhotoPeekHeld (quick 261227-qi8)', () => {
  it('defaults false and setAquarellePhotoPeekHeld is compare-then-write', () => {
    expect(aquarellePhotoPeekHeld.peek()).toBe(false);
    let writes = 0;
    const unsubscribe = aquarellePhotoPeekHeld.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      setAquarellePhotoPeekHeld(true);
      expect(aquarellePhotoPeekHeld.peek()).toBe(true);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      setAquarellePhotoPeekHeld(true);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      setAquarellePhotoPeekHeld(false);
      expect(writes - baseline, 'releasing notifies once').toBe(2);
    } finally {
      unsubscribe();
      setAquarellePhotoPeekHeld(false);
    }
  });
});

describe('shouldDrawPhotoPeek (quick 261227-qi8)', () => {
  it('draws only while held, outside playback, with at least one placement', () => {
    expect(shouldDrawPhotoPeek(true, false, 1)).toBe(true);
    expect(shouldDrawPhotoPeek(false, false, 1)).toBe(false);
    expect(shouldDrawPhotoPeek(true, true, 1)).toBe(false);
    expect(shouldDrawPhotoPeek(true, false, 0)).toBe(false);
    expect(shouldDrawPhotoPeek(false, true, 0)).toBe(false);
  });
});

describe('photoPeekColorGrade (quick 261227-qi8)', () => {
  it('defaults every missing grade field to neutral 0', () => {
    const grade = photoPeekColorGrade(
      {} as Pick<AquarellePhotoEvent, 'hue' | 'saturation' | 'contrast' | 'exposure'>,
    );
    expect(grade).toEqual({ hue: 0, saturation: 0, contrast: 0, exposure: 0 });
  });

  it('carries the placement own grade values', () => {
    const grade = photoPeekColorGrade({ hue: 35, saturation: -0.25, contrast: 0.4, exposure: 1.5 });
    expect(grade).toEqual({ hue: 35, saturation: -0.25, contrast: 0.4, exposure: 1.5 });
  });
});

describe('resolvePhotoPeekPlacement (quick 261227-qi8)', () => {
  it('zooms by width / projectWidth — the bake resolvePlacements formula', () => {
    const event = { transform: { ...TRANSFORM }, projectWidth: 1000 };
    const placement = resolvePhotoPeekPlacement(event, 400, 300, 2000, 1000);
    expect(placement).toEqual({
      centerX: 1200,
      centerY: 400,
      drawWidth: 1200,
      drawHeight: 300,
      rotationDegrees: 30,
    });
    expect(placement).toEqual(resolveReferenceDrawPlacement(event.transform, 400, 300, 2, 2000, 1000));
  });

  it('returns null for any non-finite or non-positive dimension', () => {
    const event = { transform: { ...TRANSFORM }, projectWidth: 1000 };
    expect(resolvePhotoPeekPlacement({ ...event, projectWidth: 0 }, 400, 300, 2000, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement({ ...event, projectWidth: -10 }, 400, 300, 2000, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement({ ...event, projectWidth: Number.NaN }, 400, 300, 2000, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement(event, 0, 300, 2000, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement(event, 400, 0, 2000, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement(event, 400, 300, 0, 1000)).toBeNull();
    expect(resolvePhotoPeekPlacement(event, 400, 300, 2000, Number.NaN)).toBeNull();
  });
});

describe('planPhotoPeekDraws (quick 261227-qi8)', () => {
  const imageFor = (width: number, height: number) => ({ width, height });
  const resolveAll = (width = 400, height = 300) => () => imageFor(width, height);

  it('returns no ops for an empty frame', () => {
    expect(planPhotoPeekDraws([], 2000, 1000, resolveAll())).toEqual([]);
  });

  it('skips a pending decode (resolveImage returns null) and never calls it with the wrong ref', () => {
    const seen: string[] = [];
    const ops = planPhotoPeekDraws([makeEvent({ sourceRef: 'pending' })], 2000, 1000, (ref) => {
      seen.push(ref);
      return null;
    });
    expect(ops).toEqual([]);
    expect(seen).toEqual(['pending']);
  });

  it('skips a zero-dimension image and a placement with an invalid projectWidth', () => {
    expect(planPhotoPeekDraws([makeEvent()], 2000, 1000, resolveAll(0, 300))).toEqual([]);
    expect(planPhotoPeekDraws([makeEvent()], 2000, 1000, resolveAll(400, 0))).toEqual([]);
    expect(planPhotoPeekDraws([makeEvent({ projectWidth: 0 })], 2000, 1000, resolveAll())).toEqual([]);
  });

  it('preserves script order, draws every op at full opacity and carries each event own grade', () => {
    const events = [
      makeEvent({
        sourceRef: 'first',
        opacity: 0.4,
        hue: 10,
        saturation: 0.2,
        contrast: -0.1,
        exposure: 0.5,
      }),
      makeEvent({
        sourceRef: 'second',
        opacity: 0.9,
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        hue: -20,
        saturation: -0.3,
        contrast: 0.2,
        exposure: -1,
      }),
    ];
    const images = new Map([
      ['first', imageFor(400, 300)],
      ['second', imageFor(200, 100)],
    ]);
    const ops = planPhotoPeekDraws(events, 2000, 1000, (ref) => images.get(ref) ?? null);
    expect(ops.map((op) => op.image)).toEqual([images.get('first'), images.get('second')]);
    expect(ops.map((op) => op.opacity)).toEqual([1, 1]);
    expect(ops.map((op) => op.colorGrade)).toEqual([
      { hue: 10, saturation: 0.2, contrast: -0.1, exposure: 0.5 },
      { hue: -20, saturation: -0.3, contrast: 0.2, exposure: -1 },
    ]);
    expect(ops[0].placement).toEqual(resolvePhotoPeekPlacement(events[0], 400, 300, 2000, 1000));
    expect(ops[1].placement).toEqual({
      centerX: 1000,
      centerY: 500,
      drawWidth: 400,
      drawHeight: 200,
      rotationDegrees: 0,
    });
  });

  it('accepts a photoReferencePlacement source placement and draws it at full opacity with its grade (quick 261228-jgk)', () => {
    const track: PhotoReferenceTrack = {
      id: 'ref',
      sourceFrameRefs: ['source-1'],
      revision: 0,
      visibleInStudio: false,
      opacity: 0.55,
      transform: { x: 20, y: -10, scaleX: 1.25, scaleY: 0.8, rotation: 45 },
      transformLocked: true,
      blendMode: 'normal',
      reliefDepth: 1,
      hue: 15,
      saturation: -0.2,
      contrast: 0.3,
      exposure: 0.5,
    };
    const placement = photoReferencePlacement(track, 'reference-source', 1000);
    const image = imageFor(400, 300);
    const ops = planPhotoPeekDraws([placement], 2000, 1000, (ref) =>
      ref === 'reference-source' ? image : null,
    );
    expect(ops).toHaveLength(1);
    expect(ops[0].image).toBe(image);
    expect(ops[0].opacity).toBe(1);
    expect(ops[0].colorGrade).toEqual({ hue: 15, saturation: -0.2, contrast: 0.3, exposure: 0.5 });
    expect(ops[0].placement).toEqual(resolvePhotoPeekPlacement(placement, 400, 300, 2000, 1000));
  });
});
