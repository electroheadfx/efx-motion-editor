// ============================================================
//  physicsPaintRotoScriptSchema.photo.test.ts — quick 261217-s2u.
//
//  A photo placement persists inside the ONE script envelope as a
//  zero-point stroke marker whose engine slot carries
//  `kind: 'photo'` plus every placement field (mirroring the Dry
//  marker). The runtime conversion rebuilds the photo event with a
//  copied transform; malformed markers are refused (fail closed)
//  and never become a runtime photo event. A photo is not a brush:
//  brushCount and the refusal diagnostics skip its marker.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoEvent,
  AquarellePhotoEventInput,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { createDryEvent, createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host';
import {
  describePersistedRotoScriptRefusal,
  isAquarellePhotoMarker,
  isEnginePayloadAquarellePhoto,
  isPersistedRotoScriptAquarelleV1,
  parseRotoScript,
  persistedRotoScriptToRuntime,
  rotoScriptLibraryRow,
  serializeAquarelleRotoScript,
} from './physicsPaintRotoScriptSchema';

const ID = '123e4567-e89b-42d3-a456-426614174000';
const WEBP = 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAUAAAAvAAAAAAA=';

function strokeEvent(): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [
      { x: 0.25, y: 0.75, p: 0.8, tx: 0, ty: 0, tw: 0, tick: 0 },
      { x: 0.5, y: 0.5, p: 0.9, tx: 0, ty: 0, tw: 0, tick: 1 },
      { x: 0.75, y: 0.25, p: 0.7, tx: 0, ty: 0, tw: 0, tick: 2 },
    ],
    ticks: 2,
    cuisson: 0,
    motion: null,
    brushId: 'wc/round-medium',
    toolOverrides: {},
    traceSeed: 42,
    recordedOrder: 100,
    playFrame: 5,
    color: '#224466',
    engine: {
      tool: 'brush',
      color: '#224466',
      params: { size: 12 },
      brushId: 'wc/round-medium',
      mutationId: 11,
      timestamp: 100,
    },
  };
}

function photoEvent(overrides: Partial<AquarellePhotoEventInput> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 5,
    recordedOrder: 150,
    photoId: 3,
    playFrame: 12,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 1, y: 2, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
    opacity: 0.8,
    projectWidth: 1920,
    blendMode: 'normal',
    reliefDepth: 0.8,
    hue: 15,
    saturation: -0.25,
    contrast: 0.2,
    exposure: -0.5,
    ...overrides,
  });
}

function dryEvent(): AquarelleDryEvent {
  return createDryEvent(4, 200);
}

function serializeInput(events: readonly AquarellePayloadEvent[]) {
  return {
    id: ID,
    name: 'Wash',
    createdAt: '2026-07-16T12:00:00.000Z',
    updatedAt: '2026-07-16T12:00:00.000Z',
    source: {
      projectName: 'Project',
      layerId: 'layer-1',
      layerName: 'Water',
      sourceFrame: 4,
      displayFrame: 12,
      width: 1920,
      height: 1080,
      background: { background: 'canvas2' as const, grainStrength: 0.6 },
    },
    thumbnail: { mimeType: 'image/webp' as const, width: 1, height: 1, quality: 0.8, dataUrl: WEBP },
    events,
  };
}

function serializedDocument(events: readonly AquarellePayloadEvent[]) {
  return serializeAquarelleRotoScript(serializeInput(events));
}

function photoEngineOf(document: ReturnType<typeof serializedDocument>, index = 1): Record<string, unknown> {
  return document.strokes[index]!.engine as unknown as Record<string, unknown>;
}

function clonedPhotoEngine(document: ReturnType<typeof serializedDocument>, index = 1): Record<string, unknown> {
  const engine = photoEngineOf(document, index);
  return {
    ...engine,
    transform: { ...(engine.transform as Record<string, unknown>) },
  };
}

describe('quick 261217-s2u photo placement persists as a zero-point photo marker', () => {
  it('serializes [stroke, photo, dry] with the photo marker carrying every placement field', () => {
    const photo = photoEvent();
    const document = serializedDocument([strokeEvent(), photo, dryEvent()]);
    expect(document.strokes).toHaveLength(3);

    const strokeMarker = document.strokes[0]!;
    expect(strokeMarker.pts).toHaveLength(3);
    expect(strokeMarker.recordedOrder).toBe(100);
    expect(strokeMarker.playFrame).toBe(5);
    expect((strokeMarker.engine as { kind?: string }).kind).toBeUndefined();

    const photoMarker = document.strokes[1]!;
    expect(photoMarker.pts).toEqual([]);
    expect(photoMarker.ticks).toBe(0);
    expect(photoMarker.cuisson).toBe(0);
    expect(photoMarker.motion).toBeNull();
    expect(photoMarker.brushId).toBe('efx-watercolor');
    expect(photoMarker.toolOverrides).toEqual({});
    expect(photoMarker.traceSeed).toBe(0);
    expect(photoMarker.recordedOrder).toBe(150);
    expect(photoMarker.playFrame).toBeNull();
    expect(photoMarker.color).toBeNull();
    const engine = photoEngineOf(document);
    expect(engine).toMatchObject({
      kind: 'photo',
      tick: 5,
      recordedOrder: 150,
      photoId: 3,
      playFrame: 12,
      keyId: 'key-a',
      sourceRef: 'ref-a',
      transform: { x: 1, y: 2, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
      opacity: 0.8,
      projectWidth: 1920,
      blendMode: 'normal',
      reliefDepth: 0.8,
      hue: 15,
      saturation: -0.25,
      contrast: 0.2,
      exposure: -0.5,
    });
    // The transform is copied, never aliased to the runtime event.
    expect((engine.transform as Record<string, unknown>)).not.toBe(photo.transform);

    const dryMarker = document.strokes[2]!;
    expect(dryMarker.pts).toEqual([]);
    expect(dryMarker.engine).toEqual({ kind: 'dry', tick: 4, recordedOrder: 200 });
  });

  it('aquarellePersistedToRuntime rebuilds the photo event deep-equal to the original with a copied transform', () => {
    const photo = photoEvent();
    const document = serializedDocument([strokeEvent(), photo, dryEvent()]);
    const rebuilt = persistedRotoScriptToRuntime(document);
    const events = rebuilt.aquarelleEvents ?? [];
    expect(events).toHaveLength(3);
    const rebuiltPhoto = events[1] as AquarellePhotoEvent;
    expect(rebuiltPhoto).toEqual(photo);
    expect(rebuiltPhoto.reliefDepth).toBe(0.8);
    expect(rebuiltPhoto.hue).toBe(15);
    expect(rebuiltPhoto.saturation).toBe(-0.25);
    expect(rebuiltPhoto.contrast).toBe(0.2);
    expect(rebuiltPhoto.exposure).toBe(-0.5);
    expect(rebuiltPhoto).not.toBe(photo);
    expect(rebuiltPhoto.transform).not.toBe(photo.transform);
    expect(rebuiltPhoto.transform).not.toBe(photoEngineOf(document).transform);

    // Mutating the persisted marker transform leaves the rebuilt event untouched.
    const persistedTransform = photoEngineOf(document).transform as Record<string, number>;
    persistedTransform.x = 999;
    expect(rebuiltPhoto.transform.x).toBe(1);
  });

  it('quantizes the photo blend mode through serialize and rebuild for all five modes', () => {
    const modes = ['normal', 'screen', 'multiply', 'overlay', 'add'] as const;
    for (const blendMode of modes) {
      const photo = photoEvent({ blendMode });
      expect(photo.blendMode, blendMode).toBe(blendMode);
      const document = serializedDocument([photo]);
      expect(photoEngineOf(document, 0).blendMode, blendMode).toBe(blendMode);
      const rebuilt = persistedRotoScriptToRuntime(document);
      const rebuiltPhoto = (rebuilt.aquarelleEvents ?? [])[0] as AquarellePhotoEvent;
      expect(rebuiltPhoto.blendMode, blendMode).toBe(blendMode);
      expect(rebuiltPhoto, blendMode).toEqual(photo);
      expect(rebuiltPhoto.transform, blendMode).not.toBe(photo.transform);
    }
  });
});

describe('quick 261217-s2u isAquarellePhotoMarker', () => {
  it('is true only for a zero-point stroke carrying the engine photo marker', () => {
    const document = serializedDocument([strokeEvent(), photoEvent(), dryEvent()]);
    expect(isAquarellePhotoMarker(document.strokes[1])).toBe(true);
    expect(isAquarellePhotoMarker(document.strokes[0])).toBe(false);
    expect(isAquarellePhotoMarker(document.strokes[2])).toBe(false);
    expect(isAquarellePhotoMarker(photoEvent())).toBe(false);
    expect(isAquarellePhotoMarker(dryEvent())).toBe(false);
    expect(isAquarellePhotoMarker(null)).toBe(false);
    expect(isAquarellePhotoMarker({})).toBe(false);
    // A photo engine on a stroke that still carries points is not a marker.
    const pointed = { ...document.strokes[1], pts: [{ x: 0, y: 0, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }] };
    expect(isAquarellePhotoMarker(pointed)).toBe(false);
  });
});

describe('quick 261217-s2u isEnginePayloadAquarellePhoto', () => {
  it('accepts the valid photo marker engine and rejects each malformed field', () => {
    const document = serializedDocument([strokeEvent(), photoEvent(), dryEvent()]);
    expect(isEnginePayloadAquarellePhoto(photoEngineOf(document))).toBe(true);
    expect(isEnginePayloadAquarellePhoto(null)).toBe(false);
    expect(isEnginePayloadAquarellePhoto([])).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...photoEngineOf(document), kind: 'dry' })).toBe(false);

    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), opacity: Number.NaN })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), opacity: 1.5 })).toBe(false);

    const zeroScaleX = clonedPhotoEngine(document);
    (zeroScaleX.transform as Record<string, number>).scaleX = 0;
    expect(isEnginePayloadAquarellePhoto(zeroScaleX)).toBe(false);

    const nanScaleY = clonedPhotoEngine(document);
    (nanScaleY.transform as Record<string, number>).scaleY = Number.NaN;
    expect(isEnginePayloadAquarellePhoto(nanScaleY)).toBe(false);

    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), sourceRef: '' })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), keyId: '' })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), projectWidth: 0 })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), playFrame: 1.5 })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), photoId: '3' })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), tick: 2.5 })).toBe(false);

    const noTransform = clonedPhotoEngine(document);
    delete noTransform.transform;
    expect(isEnginePayloadAquarellePhoto(noTransform)).toBe(false);

    // blendMode is required and fail-closed: missing or unknown refuses the marker.
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), blendMode: 'difference' })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), blendMode: undefined })).toBe(false);
    const noBlend = clonedPhotoEngine(document);
    delete noBlend.blendMode;
    expect(isEnginePayloadAquarellePhoto(noBlend)).toBe(false);
    for (const blendMode of ['normal', 'screen', 'multiply', 'overlay', 'add'] as const) {
      expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), blendMode }), blendMode).toBe(true);
    }

    // reliefDepth is required and fail-closed: missing, out-of-range or NaN refuses the marker.
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), reliefDepth: 1.5 })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), reliefDepth: Number.NaN })).toBe(false);
    const noRelief = clonedPhotoEngine(document);
    delete noRelief.reliefDepth;
    expect(isEnginePayloadAquarellePhoto(noRelief)).toBe(false);
    for (const reliefDepth of [0, 0.8, 1] as const) {
      expect(
        isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), reliefDepth }),
        `reliefDepth ${reliefDepth}`,
      ).toBe(true);
    }

    // saturation is required and fail-closed: missing, out-of-range or NaN refuses the marker.
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), saturation: -1.5 })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), saturation: 1.5 })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), saturation: Number.NaN })).toBe(false);
    const noSaturation = clonedPhotoEngine(document);
    delete noSaturation.saturation;
    expect(isEnginePayloadAquarellePhoto(noSaturation)).toBe(false);
    for (const saturation of [-1, -0.25, 0, 1] as const) {
      expect(
        isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), saturation }),
        `saturation ${saturation}`,
      ).toBe(true);
    }

    // Stroke-family keys are refused on the photo marker.
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), brushId: 'wc/round-medium' })).toBe(false);
    expect(isEnginePayloadAquarellePhoto({ ...clonedPhotoEngine(document), tool: 'brush' })).toBe(false);
  });
});

describe('quick 261217-s2u photo markers are not brushes and describe no refusal', () => {
  it('rotoScriptLibraryRow brushCount excludes the photo marker (one stroke + one photo → 1)', () => {
    const document = serializedDocument([strokeEvent(), photoEvent()]);
    const row = rotoScriptLibraryRow(document, 'rev-1', 'a'.repeat(64));
    expect(row.brushCount).toBe(1);
  });

  it('describePersistedRotoScriptRefusal skips photo markers (stroke + photo marker describes no refusal)', () => {
    const document = serializedDocument([strokeEvent(), photoEvent(), dryEvent()]);
    expect(describePersistedRotoScriptRefusal(document)).toBeNull();
    expect(isPersistedRotoScriptAquarelleV1(document)).toBe(true);
    const parsed = parseRotoScript(document);
    expect(parsed.ok).toBe(true);
  });

  it('a malformed photo marker is refused (fail closed) and never becomes a runtime photo event', () => {
    const document = serializedDocument([strokeEvent(), photoEvent(), dryEvent()]);
    const bad = JSON.parse(JSON.stringify(document));
    (bad.strokes[1].engine as Record<string, unknown>).opacity = 1.5;
    const refusal = describePersistedRotoScriptRefusal(bad);
    expect(refusal).not.toBeNull();
    expect(refusal).toContain('photo');
    const parsed = parseRotoScript(bad);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.refusal.code).toBe('malformed-engine-payload');
    expect(() => persistedRotoScriptToRuntime(bad)).toThrow('Invalid persisted Roto script');
  });
});
