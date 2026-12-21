// @vitest-environment node
// ============================================================
//  pressure-size-rerender (2026-12-21) — the RECORD gate for
//  Pressure size: a Solid-family stroke records its per-stroke
//  `solidPressureSize` from the live tuning bag (the value it was
//  painted with), so a later Render-tab Pressure size change can
//  never reshape an already-painted stroke at replay. Every other
//  response never carries the field.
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

  it('records nothing for every other response', () => {
    setAquarelleSolidTuning({ pressureSize: 200 });
    for (const tipId of ['bristle-round', 'round', 'pen', 'bristle-acrylic', 'bristle-chalk']) {
      aquarelleSelectedTipId.value = tipId;
      expect('solidPressureSize' in snapshotAquarelleRecord(), tipId).toBe(false);
    }
  });

  it('the lift tool never carries the field', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    setAquarelleSolidTuning({ pressureSize: 200 });
    aquarelleActiveTool.value = 'lift';
    expect('solidPressureSize' in snapshotAquarelleRecord()).toBe(false);
  });

  it('buildAquarelleStrokePayload carries the conditional spread', () => {
    aquarelleSelectedTipId.value = 'bristle-solid';
    setAquarelleSolidTuning({ pressureSize: 200 });
    const payload = buildAquarelleStrokePayload() as ReturnType<typeof buildAquarelleStrokePayload> & {
      solidPressureSize?: number;
    };
    expect(payload.solidPressureSize).toBe(200);
    aquarelleSelectedTipId.value = 'bristle-round';
    const plain = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('solidPressureSize' in plain).toBe(false);
  });
});
