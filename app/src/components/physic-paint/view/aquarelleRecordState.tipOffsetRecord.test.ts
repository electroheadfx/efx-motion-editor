// @vitest-environment node
// ============================================================
//  quick 261213-tpo rev 5 — the RECORD gate honours the brush
//  response's tip-spacing setting: a stroke records Projection's 0,
//  Brush's absent (= the shipped 1) or Spray's pitch, per response,
//  so painting with any surface response records what it was set to.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_AQUARELLE_PARAMS,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleParams,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleTipOffsetMode,
  aquarelleToolSessionMemory,
  applyAquarelleBrushDefaults,
  resetAquarelleRecordState,
  selectAquarelleTip,
  setAquarelleTipOffsetMode,
  setAquarelleTipOffsetStep,
  snapshotAquarelleRecord,
} from './aquarelleRecordState';

function recordedTipOffset(): number | undefined {
  const snapshot = snapshotAquarelleRecord();
  return 'tipOffset' in snapshot ? snapshot.tipOffset : undefined;
}

beforeEach(() => {
  resetAquarelleRecordState();
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
  setAquarelleTipOffsetMode('brush');
  setAquarelleTipOffsetStep(1);
});

describe('quick 261213-tpo rev 5 — the record gate takes the active setup', () => {
  it('records Projection as 0 and Spray as its pitch', () => {
    setAquarelleTipOffsetMode('projection');
    expect(recordedTipOffset()).toBe(0);

    setAquarelleTipOffsetMode('spray');
    setAquarelleTipOffsetStep(250);
    expect(recordedTipOffset()).toBe(250);
  });

  it('records nothing for Brush (absent means the shipped 1)', () => {
    expect('tipOffset' in snapshotAquarelleRecord()).toBe(false);
    setAquarelleTipOffsetMode('projection');
    setAquarelleTipOffsetMode('brush');
    expect('tipOffset' in snapshotAquarelleRecord()).toBe(false);
  });

  it('each response records its OWN remembered setting', () => {
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleTipOffsetMode('spray');
    setAquarelleTipOffsetStep(250);
    expect(recordedTipOffset()).toBe(250);

    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    setAquarelleTipOffsetMode('projection');
    expect(recordedTipOffset()).toBe(0);

    // Back to the round response: its Spray pitch returns and records.
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    expect(aquarelleTipOffsetMode.value).toBe('spray');
    expect(recordedTipOffset()).toBe(250);
  });

  it('the gate is the surface response: Pen 1B records nothing', () => {
    aquarelleSelectedTipId.value = 'pen';
    setAquarelleTipOffsetMode('spray');
    setAquarelleTipOffsetStep(250);
    expect('tipOffset' in snapshotAquarelleRecord()).toBe(false);
  });
});
