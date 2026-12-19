// ============================================================
//  physicsPaintRotoScriptClipboard.photo.test.ts —
//  quick 261217-s2u (D-01).
//
//  Carriers treat a photo placement as a non-stroke timeline
//  event: the Apply progress count excludes it, the script clone
//  deep-copies its transform, the frame capture keeps photos at
//  their timeline position while a re-recorded stroke id still
//  collapses to its latest entry, and apply clones a photo before
//  the script freeze. The remaining carriers (duplicate, library,
//  move provenance, Studio paste/count/truth/seed) keep their
//  photo skip or copy as source pins.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  AquarellePhotoEvent,
  AquarellePhotoEventInput,
  AquarellePoint,
  AquarelleStroke,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host';
import {
  getRecordedAquarellePayloadTimeline,
  recordAquarellePhotoPlacement,
  recordAquarelleStroke,
  resetAquarelleRecordState,
  type AquarellePhotoPlacementInput,
} from '../view/aquarelleRecordState';
import {
  cloneAquarelleEventForScript,
  countAquarelleStrokeEvents,
  frameCaptureEvents,
} from './physicsPaintRotoScriptClipboard';

function readSource(relativeUrl: string): string {
  return readFileSync(fileURLToPath(new URL(relativeUrl, import.meta.url)), 'utf8');
}

function sliceBetween(source: string, start: string, end: string): string {
  const startIndex = source.indexOf(start);
  expect(startIndex, `missing slice start: ${start}`).toBeGreaterThanOrEqual(0);
  const endIndex = source.indexOf(end, startIndex);
  expect(endIndex, `missing slice end: ${end}`).toBeGreaterThan(startIndex);
  return source.slice(startIndex, endIndex);
}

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

function strokeEvent(): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [{ x: 0.1, y: 0.2, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }],
    ticks: 1,
    cuisson: 0,
    motion: null,
    brushId: 'wc/round-medium',
    toolOverrides: {},
    traceSeed: 1,
    recordedOrder: 1,
    playFrame: 1,
    color: '#000000',
    engine: {
      tool: 'brush',
      color: '#000000',
      params: { size: 10 },
      brushId: 'wc/round-medium',
      mutationId: 77,
      timestamp: 1,
    },
  };
}

function photoEvent(overrides: Partial<AquarellePhotoEventInput> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 5,
    recordedOrder: 10,
    photoId: 1,
    playFrame: 1,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 1, y: 2, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.5,
    projectWidth: 100,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  });
}

function photoInput(overrides: Partial<AquarellePhotoPlacementInput> = {}): AquarellePhotoPlacementInput {
  return {
    playFrame: 1,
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

describe('quick 261217-s2u clipboard carriers', () => {
  it('countAquarelleStrokeEvents counts strokes only — Dry and photo events excluded', () => {
    const strokeOnly = strokeEvent();
    const photo = photoEvent();
    expect(countAquarelleStrokeEvents([strokeOnly, photo])).toBe(1);
    expect(countAquarelleStrokeEvents([photo, photo])).toBe(0);
    expect(countAquarelleStrokeEvents([])).toBe(0);
    expect(countAquarelleStrokeEvents([strokeOnly])).toBe(1);
  });

  it('cloneAquarelleEventForScript deep-copies a photo transform (mutating the clone leaves the original unchanged)', () => {
    const photo = photoEvent({ transform: { x: 1, y: 2, scaleX: 1.5, scaleY: 0.5, rotation: 30 } });
    const clone = cloneAquarelleEventForScript(photo) as AquarellePhotoEvent;
    expect(clone).toEqual(photo);
    expect(clone).not.toBe(photo);
    expect(clone.transform).not.toBe(photo.transform);
    clone.transform.x = 999;
    clone.transform.rotation = -90;
    expect(photo.transform.x).toBe(1);
    expect(photo.transform.rotation).toBe(30);
  });

  it('frameCaptureEvents keeps photos at their timeline position and collapses a re-recorded stroke id', () => {
    const frame = 33;
    recordAquarelleStroke(901, stroke(901, frame), 'key-a');
    const photo1 = recordAquarellePhotoPlacement(photoInput({ playFrame: frame, sourceRef: 'ref-1' }));
    // Re-record the same mutation id: the older timeline entry stays behind.
    recordAquarelleStroke(901, stroke(901, frame), 'key-a');
    const photo2 = recordAquarellePhotoPlacement(photoInput({ playFrame: frame, sourceRef: 'ref-2' }));

    const timeline = getRecordedAquarellePayloadTimeline();
    const latestStroke = timeline[2];
    expect('kind' in latestStroke!).toBe(false);

    const captured = frameCaptureEvents(frame);
    expect(captured).toHaveLength(3);

    const first = captured[0] as AquarellePhotoEvent;
    expect(first.kind).toBe('photo');
    expect(first.photoId).toBe(photo1.photoId);
    expect(first.sourceRef).toBe('ref-1');
    expect(first.transform).not.toBe(photo1.transform);

    const middle = captured[1]!;
    expect('kind' in middle).toBe(false);
    expect((middle as StudioStroke<AquarelleStrokePayload>).engine.mutationId).toBe(901);
    expect(middle).toEqual(latestStroke);

    const last = captured[2] as AquarellePhotoEvent;
    expect(last.kind).toBe('photo');
    expect(last.photoId).toBe(photo2.photoId);
    expect(last.sourceRef).toBe('ref-2');
    expect(last.transform).not.toBe(photo2.transform);
  });
});

describe('quick 261217-s2u carriers keep their photo guards (source pins)', () => {
  it('duplicate script excludes photos from the stroke projection and skips them in the mapping', () => {
    const duplicateSource = readSource('./physicsPaintRotoDuplicateScript.ts');
    expect(duplicateSource).toContain('Exclude<AquarellePayloadEvent, AquarelleDryEvent | AquarellePhotoEvent>');
    expect(duplicateSource).toContain('if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;');
  });

  it('script library skips photos before collecting the stroke engine', () => {
    const librarySource = readSource('./physicsPaintRotoScriptLibrary.ts');
    expect(librarySource).toContain('if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;');
  });

  it('move provenance capture names a photo event', () => {
    const provenanceSource = readSource('../performance/moveProvenanceCapture.ts');
    expect(provenanceSource).toContain('if (isAquarellePhotoEvent(event)) return { photo: true };');
  });

  it('applyAquarelleTimeline clones a photo with a copied transform before the script freeze', () => {
    const clipboardSource = readSource('./physicsPaintRotoScriptClipboard.ts');
    const slice = sliceBetween(
      clipboardSource,
      'const eventsForScript = events',
      'const script = deepFreezeScript({',
    );
    expect(slice).toContain('isAquarellePhotoEvent(event)');
    expect(slice).toContain('? { ...event, transform: { ...event.transform } }');
    expect(slice.indexOf('isAquarellePhotoEvent(event)')).toBeLessThan(slice.indexOf('withAquarelleReplayGrid(event)'));
  });

  it('PhysicsPaintStudio paste loop, stroke count, frame truth and seed events handle photos', () => {
    const studioSource = readSource('../PhysicsPaintStudio.tsx');

    const pasteSlice = sliceBetween(
      studioSource,
      'const existingIds: number[] = [];',
      'const editId = beginAquarelleScriptPasteEdit(',
    );
    expect(pasteSlice).toContain('isAquarellePhotoEvent(event)');
    expect(pasteSlice).toContain('if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;');

    const countSlice = sliceBetween(
      studioSource,
      'getAquarelleStrokeEventCount: (appFrame) => {',
      'getAquarelleEvents: (appFrame) =>',
    );
    expect(countSlice).toContain('isAquarellePhotoEvent(event)');
    expect(countSlice).toContain('if (!isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event)) count += 1;');

    const truthSlice = sliceBetween(
      studioSource,
      'const getAquarelleFrameTruth = useCallback(',
      '}, [settings.background]);',
    );
    expect(truthSlice).toContain('isAquarellePhotoEvent(event)');
    expect(truthSlice).toContain('if (!isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event)) recordedStrokeCount += 1;');

    const seedSlice = sliceBetween(
      studioSource,
      'const getAquarelleSeedEvents = useCallback(',
      '[],\n  );',
    );
    expect(seedSlice).toContain('isAquarellePhotoEvent(event)');
    expect(seedSlice).toContain('? { ...event, transform: { ...event.transform } }');
  });
});
