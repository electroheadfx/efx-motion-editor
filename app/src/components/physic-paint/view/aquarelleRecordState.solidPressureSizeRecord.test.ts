// @vitest-environment node
// ============================================================
//  pressure-size-rerender (2026-12-21) — the RECORD gate for
//  Pressure size (quick 261221-kwj: extended to the eight Medium
//  surface responses): a Medium surface stroke records its per-stroke
//  `solidPressureSize` from the live tuning bag (the value it was
//  painted with), so a later Render-tab Pressure size change can
//  never reshape an already-painted stroke at replay. Pen 1B, the
//  watercolor responses and Lift never carry the field.
// ============================================================

import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_AQUARELLE_PARAMS,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleParams,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolSessionMemory,
  buildAquarelleStrokePayload,
  resetAquarelleRecordState,
  setAquarelleSolidTuning,
  snapshotAquarelleRecord,
} from './aquarelleRecordState';

function recordedSolidPressureSize(): number | undefined {
  const snapshot = snapshotAquarelleRecord() as ReturnType<typeof snapshotAquarelleRecord> & {
    solidPressureSize?: number;
  };
  return 'solidPressureSize' in snapshot ? snapshot.solidPressureSize : undefined;
}

beforeEach(() => {
  resetAquarelleRecordState();
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
  setAquarelleSolidTuning({ ...DEFAULT_SOLID_TUNING });
});

describe('pressure-size-rerender — the record gate carries Pressure size per stroke', () => {
  it('records the live Pressure size for the Solid response (default 50 included)', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    expect(recordedSolidPressureSize()).toBe(50);
    setAquarelleSolidTuning({ pressureSize: 0 });
    expect(recordedSolidPressureSize()).toBe(0);
    setAquarelleSolidTuning({ pressureSize: 200 });
    expect(recordedSolidPressureSize()).toBe(200);
  });

  it('the Solid paint duplicate shares the gate', () => {
    aquarelleSelectedTipId.value = 'bristle-solid-paint';
    setAquarelleSolidTuning({ pressureSize: 120 });
    expect(recordedSolidPressureSize()).toBe(120);
  });

  it('records the live Pressure size for every Medium surface response (default 50 included)', () => {
    for (const tipId of [
      'bristle-round',
      'bristle-acrylic',
      'bristle-impasto-soft',
      'bristle-impasto-hard',
      'bristle-chalk',
      'bristle-fiber-soft',
      'bristle-solid',
      'bristle-solid-paint',
    ]) {
      aquarelleSelectedTipId.value = tipId;
      setAquarelleSolidTuning({ ...DEFAULT_SOLID_TUNING });
      expect(recordedSolidPressureSize(), `${tipId} records the default 50`).toBe(50);
      setAquarelleSolidTuning({ pressureSize: 0 });
      expect(recordedSolidPressureSize(), `${tipId} records 0`).toBe(0);
      setAquarelleSolidTuning({ pressureSize: 200 });
      expect(recordedSolidPressureSize(), `${tipId} records 200`).toBe(200);
    }
  });

  it('records nothing for every other response', () => {
    setAquarelleSolidTuning({ pressureSize: 200 });
    for (const tipId of ['round', 'pen', 'flat']) {
      aquarelleSelectedTipId.value = tipId;
      expect('solidPressureSize' in snapshotAquarelleRecord(), tipId).toBe(false);
    }
  });

  it('the lift tool never carries the field', () => {
    setAquarelleSolidTuning({ pressureSize: 200 });
    for (const tipId of ['bristle-solid', 'bristle-round']) {
      aquarelleSelectedTipId.value = tipId;
      aquarelleActiveTool.value = 'lift';
      expect('solidPressureSize' in snapshotAquarelleRecord(), tipId).toBe(false);
    }
  });

  it('buildAquarelleStrokePayload carries the conditional spread', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleSolidTuning({ pressureSize: 200 });
    const payload = buildAquarelleStrokePayload() as ReturnType<typeof buildAquarelleStrokePayload> & {
      solidPressureSize?: number;
    };
    expect(payload.solidPressureSize).toBe(200);
    aquarelleSelectedTipId.value = 'round';
    const plain = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('solidPressureSize' in plain).toBe(false);
  });
});
