// ============================================================
//  aquarelleStrokeSelection.photo.test.ts — quick 261217-s2u.
//
//  A photo placement is not a selectable stroke: the stack-order
//  walk and the row projection skip it before reading `.engine`,
//  so a frame with a stroke + a photo lists exactly the stroke
//  (stackTotal counts strokes only) and a photo-only frame lists
//  nothing — no `.engine` crash.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AquarellePoint,
  AquarelleStroke,
} from '@efxlab/efx-watercolor/payload';
import {
  recordAquarellePhotoPlacement,
  recordAquarelleStroke,
  resetAquarelleRecordState,
  type AquarellePhotoPlacementInput,
} from './aquarelleRecordState';
import { listSelectableAquarelleStrokes } from './aquarelleStrokeSelection';

const SHEET = { width: 400, height: 200 };

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(mutationId: number, playFrame: number): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: 12 },
    brushId: 'round',
    points: [point(0.1, 0.5), point(0.2, 0.5)],
    mutationId,
    timestamp: mutationId,
    playFrame,
  };
}

function photoInput(overrides: Partial<AquarellePhotoPlacementInput> = {}): AquarellePhotoPlacementInput {
  return {
    playFrame: 45,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 5, y: -3, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.8,
    projectWidth: 200,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  };
}

beforeEach(() => {
  resetAquarelleRecordState();
});

describe('quick 261217-s2u listSelectableAquarelleStrokes skips photo placements', () => {
  it('lists exactly the stroke on a frame with one stroke + one photo (stackTotal strokes only, no .engine crash)', () => {
    const frame = 45;
    recordAquarelleStroke(9100, stroke(9100, frame), 'key-a');
    const photo = recordAquarellePhotoPlacement(photoInput({ playFrame: frame }));
    expect(photo.kind).toBe('photo');

    const rows = listSelectableAquarelleStrokes(frame, SHEET);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.mutationId).toBe(9100);
    expect(rows[0]!.stackTotal).toBe(1);
    expect(rows[0]!.stackPosition).toBe(1);
  });

  it('a photo-only frame lists nothing', () => {
    const frame = 46;
    recordAquarellePhotoPlacement(photoInput({ playFrame: frame }));
    expect(listSelectableAquarelleStrokes(frame, SHEET)).toEqual([]);
  });

  it('a photo never takes a stack slot between two strokes', () => {
    const frame = 47;
    recordAquarelleStroke(9201, stroke(9201, frame), 'key-a');
    recordAquarellePhotoPlacement(photoInput({ playFrame: frame }));
    recordAquarelleStroke(9202, stroke(9202, frame), 'key-a');

    const rows = listSelectableAquarelleStrokes(frame, SHEET);
    expect(rows.map((row) => row.mutationId)).toEqual([9201, 9202]);
    expect(rows.every((row) => row.stackTotal === 2)).toBe(true);
    expect(rows.find((row) => row.mutationId === 9201)!.stackPosition).toBe(2);
    expect(rows.find((row) => row.mutationId === 9202)!.stackPosition).toBe(1);
  });
});
