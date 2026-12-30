// @vitest-environment node
// ============================================================
//  quick 261202-m70 — the Studio's session-memory law.
//
//  A response switch restores the outgoing response's EDITED full
//  settings (params + multipliers + texture), never its shipped bag;
//  a first visit lands the bag. A tool switch does the same per tool:
//  Brush/Watercolor restore their remembered tip, Water's first visit
//  lands 150 px, Pen restores settings without moving the shared tip.
//  pickAquarelleMedium stays the D-03 pure-record path and clears the
//  memories. Reset returns ONE batch (record + fibers + the active
//  response bag) and clears the memory; a landed saved response makes
//  its snapshot the Reset default through activeSavedResponseId.
//
//  quick 261230-mz4: the dab toggle + the five photoTips values ride the
//  response session memory (per response, never the tool memory); a
//  first visit and the Paint-tab Reset land the defaults (toggle OFF +
//  AQUARELLE_PHOTO_TIPS_DEFAULTS).
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import { BRUSH_PRESETS, brushGroupOf, mediumById } from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import type { PhysicPaintSavedBrushResponse } from '../../../types/physicPaint';
import {
  AQUARELLE_PHOTO_TIPS_DEFAULTS,
  DEFAULT_AQUARELLE_PARAMS,
  activeSavedResponseId,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleLiftSize,
  aquarelleLiftTipId,
  aquarelleLastBrushFamilyTipId,
  aquarelleLastTipByGroup,
  aquarelleParams,
  aquarellePhotoTips,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleTipOffset,
  aquarelleTipOffsetMode,
  aquarelleTipOffsetStep,
  aquarelleToolOverrides,
  aquarelleToolSessionMemory,
  aquarelleWorkingHeight,
  applyAquarelleBrushDefaults,
  applyAquarelleMedium,
  landAquarelleSavedResponse,
  pickAquarelleMedium,
  resetAquarellePaintSettings,
  resetAquarelleRecordState,
  selectAquarellePaintTool,
  selectAquarelleTip,
  setAquarelleLiftSize,
  setAquarelleLiftTipId,
  setAquarelleParam,
  setAquarellePhotoTips,
  setAquarelleSelectedTextureId,
  setAquarelleTipOffset,
  setAquarelleTipOffsetMode,
  setAquarelleTipOffsetStep,
} from './aquarelleRecordState';
import { aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled } from './aquarelleAutoColor';

const WATERCOLOR_FIRST = BRUSH_PRESETS.find(
  (preset) => brushGroupOf(preset) === 'watercolor',
)!.id;
const ACRYLIC_RECORD = mediumById('acrylic')!.params;

/** 1080 is the shipped working height; the px law is pinned against it. */
const WORKING_HEIGHT = 1080;

function resetAll(): void {
  resetAquarelleRecordState();
  aquarelleParams.value = {
    ...DEFAULT_AQUARELLE_PARAMS,
    ...mediumById('acrylic')!.params,
  };
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleLiftTipId.value = 'filbert';
  aquarelleLiftSize.value = 12;
  aquarelleSelectedTextureId.value = null;
  aquarelleTipOffset.value = 1;
  aquarelleTipOffsetMode.value = 'brush';
  aquarelleTipOffsetStep.value = 1;
  aquarelleSelectedMediumId.value = 'acrylic';
  aquarelleWorkingHeight.value = WORKING_HEIGHT;
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
  activeSavedResponseId.value = null;
  aquarelleLastTipByGroup.value = {};
  aquarelleLastBrushFamilyTipId.value = 'bristle-round';
  // quick 261230-mz4: the dab toggle + the five photoTips values are
  // per-response session state — every case starts at the defaults.
  setAquarelleDabBrushEnabled(false);
  aquarellePhotoTips.value = { ...AQUARELLE_PHOTO_TIPS_DEFAULTS };
}

function paramsOf(): Record<string, number> {
  return aquarelleParams.value as unknown as Record<string, number>;
}

function savedEntry(
  overrides: Partial<PhysicPaintSavedBrushResponse> = {},
): PhysicPaintSavedBrushResponse {
  return {
    id: 'resp-12345678-abcd',
    tool: 'brush',
    name: 'My Gouache',
    sizePx: 150,
    params: { granulation: 44, load: 60, water: 12, flow: 34 },
    textureId: 'wc/default-wootha-017',
    ...overrides,
  };
}

describe('per-response memory (quick 261202-m70)', () => {
  beforeEach(resetAll);

  it('a response switch restores the outgoing response\'s edited full settings, never its bag', () => {
    // First visit: the Gouache Round bag lands.
    applyAquarelleBrushDefaults('bristle-round');
    expect(paramsOf().granulation).toBe(30);
    expect(paramsOf().pickup).toBe(15);
    expect(paramsOf().dry).toBe(30);
    expect(paramsOf().emboss).toBe(1);
    // The artist edits settings the bag does not own.
    setAquarelleParam('size', 333);
    setAquarelleParam('flow', 77);
    setAquarelleSelectedTextureId('wc/default-wootha-050');
    const overrides = { ...aquarelleToolOverrides.value, tip: 1.4, grain: 1.2 };
    aquarelleToolOverrides.value = overrides;

    // The other response's first visit lands ITS shipped bag.
    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    expect(paramsOf().granulation).toBe(50);
    expect(paramsOf().pickup).toBe(100);
    expect(paramsOf().dry).toBe(15);
    expect(paramsOf().emboss).toBe(2);
    expect(aquarelleSelectedTextureId.value, 'the acrylic bag is procedural').toBeNull();

    // Coming back restores the edited full settings, not the Gouache bag.
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    expect(paramsOf().size).toBe(333);
    expect(paramsOf().flow, 'a row the bag never names survives the switch').toBe(77);
    expect(paramsOf().pickup, 'the remembered pickup, not the record\'s').toBe(15);
    expect(paramsOf().dry, 'the remembered dry, not the bag reload').toBe(30);
    expect(paramsOf().emboss).toBe(1);
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-050');
    expect(aquarelleToolOverrides.value).toEqual(overrides);
  });

  it('the tip offset rides the response memory; a memory that never set it restores 1', () => {
    applyAquarelleBrushDefaults('bristle-round');
    // This response is visited without touching the offset: its memory keeps 1.
    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    setAquarelleTipOffset(4);

    // Back to the response that never set it: the remembered default wins.
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    expect(aquarelleTipOffset.value, 'the remembered default').toBe(1);

    // Forward again: the acrylic memory restores its own 4.
    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    expect(aquarelleTipOffset.value, 'the remembered offset').toBe(4);
  });

  it('the tip-spacing mode and step ride the response memory (rev 5)', () => {
    applyAquarelleBrushDefaults('bristle-round');
    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    setAquarelleTipOffsetMode('spray');
    setAquarelleTipOffsetStep(250);
    expect(aquarelleTipOffset.value).toBe(250);

    // The round response never touched the switch: Brush / 1 / 1.
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    expect(aquarelleTipOffsetMode.value).toBe('brush');
    expect(aquarelleTipOffsetStep.value).toBe(1);
    expect(aquarelleTipOffset.value).toBe(1);

    // Back to the acrylic response: the whole triple returns.
    selectAquarelleTip('bristle-acrylic');
    applyAquarelleBrushDefaults('bristle-acrylic');
    expect(aquarelleTipOffsetMode.value).toBe('spray');
    expect(aquarelleTipOffsetStep.value).toBe(250);
    expect(aquarelleTipOffset.value).toBe(250);

    // Brush from Spray writes 1 but keeps the remembered step.
    setAquarelleTipOffsetMode('brush');
    expect(aquarelleTipOffset.value).toBe(1);
    setAquarelleTipOffsetMode('spray');
    expect(aquarelleTipOffset.value).toBe(250);
    // Projection writes 0; its step is untouched.
    setAquarelleTipOffsetMode('projection');
    expect(aquarelleTipOffset.value).toBe(0);
    expect(aquarelleTipOffsetStep.value).toBe(250);

    // The Spray slider's own domain: min 1 (never 0/negative), u16 max.
    setAquarelleTipOffsetStep(0);
    expect(aquarelleTipOffsetStep.value).toBe(1);
    setAquarelleTipOffsetStep(Number.NaN);
    expect(aquarelleTipOffsetStep.value).toBe(1);
    setAquarelleTipOffsetStep(0x1_0000);
    expect(aquarelleTipOffsetStep.value).toBe(0xffff);
  })

  it('the tip offset setter clamps to the u16 domain and a non-finite value lands 1', () => {
    setAquarelleTipOffset(2.9);
    expect(aquarelleTipOffset.value).toBe(2);
    // The UAT follow-up widened the domain with the canvas-scaled row:
    // 99 and 1920 are valid recorded values; the top is the u16 max.
    setAquarelleTipOffset(99);
    expect(aquarelleTipOffset.value).toBe(99);
    setAquarelleTipOffset(1920);
    expect(aquarelleTipOffset.value).toBe(1920);
    setAquarelleTipOffset(0x1_0000);
    expect(aquarelleTipOffset.value).toBe(0xffff);
    setAquarelleTipOffset(-3);
    expect(aquarelleTipOffset.value).toBe(0);
    setAquarelleTipOffset(Number.NaN);
    expect(aquarelleTipOffset.value).toBe(1);
  });

  it('a same-id re-pick keeps the edited settings (memory beats the bag)', () => {
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleParam('granulation', 88);
    setAquarelleParam('size', 222);
    setAquarelleSelectedTextureId('wc/default-wootha-006');

    // The old "a same-group pick reloads the bag" pin is superseded: the
    // same-id pick captures the edits and the memory-first landing restores
    // them — a pick is a pick.
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    expect(paramsOf().granulation, 'not the bag\'s 30').toBe(88);
    expect(paramsOf().size).toBe(222);
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-006');
  });
});

// quick 261230-mz4 — the per-response Dab brush memory: the dab toggle + the
// five photoTips slider values ride the response session memory beside the
// params/overrides/texture. A first visit (selectAquarelleTip's remembered-miss
// branch AND applyAquarelleBrushDefaults' memory-miss path) lands the defaults.
describe('quick 261230-mz4 — per-response Dab brush memory', () => {
  beforeEach(resetAll);

  const EDITED_BAG = {
    count: 7,
    spread: 0.25,
    sizeJitter: 0.6,
    rotationJitter: 0.3,
    opacityJitter: 0.8,
  };

  it('a response switch round-trips the dab toggle + the five photoTips values with fresh copies', () => {
    const liveBag = aquarellePhotoTips.value;
    // Response A (bristle-round): toggle ON + edited bag.
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips(EDITED_BAG);
    expect(aquarelleDabBrushEnabled.value).toBe(true);
    expect(aquarellePhotoTips.value).toEqual(EDITED_BAG);

    // Response B is a first visit: toggle OFF + the five defaults.
    selectAquarelleTip('bristle-acrylic');
    expect(aquarelleDabBrushEnabled.value, 'a first visit lands toggle OFF').toBe(false);
    expect(aquarellePhotoTips.value, 'a first visit lands the five defaults').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
    expect(
      aquarelleBrushResponseMemory.value['bristle-round']!.photoTips,
      'the captured bag is a fresh copy, never the live signal object',
    ).not.toBe(liveBag);
    expect(aquarelleBrushResponseMemory.value['bristle-round']!.dabBrushEnabled).toBe(true);

    // Back to A: the toggle + the edited bag return.
    selectAquarelleTip('bristle-round');
    expect(aquarelleDabBrushEnabled.value, 'the remembered toggle').toBe(true);
    expect(aquarellePhotoTips.value, 'the remembered bag').toEqual(EDITED_BAG);
    expect(
      aquarellePhotoTips.value,
      'the restored bag is a fresh copy, never the memory entry object',
    ).not.toBe(aquarelleBrushResponseMemory.value['bristle-round']!.photoTips);
  });

  it('a toggle-only round trip keeps the default bag', () => {
    // Response A: toggle ON, bag left at the defaults.
    setAquarelleDabBrushEnabled(true);
    selectAquarelleTip('bristle-acrylic');
    expect(aquarelleDabBrushEnabled.value, 'B first visit: toggle OFF').toBe(false);
    expect(aquarellePhotoTips.value).toEqual(AQUARELLE_PHOTO_TIPS_DEFAULTS);

    selectAquarelleTip('bristle-round');
    expect(aquarelleDabBrushEnabled.value, 'the remembered toggle').toBe(true);
    expect(aquarellePhotoTips.value, 'the untouched default bag').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
  });

  it('a first visit from a dirty state lands the defaults (toggle OFF + the five defaults)', () => {
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips(EDITED_BAG);
    selectAquarelleTip('bristle-impasto-soft');
    expect(aquarelleDabBrushEnabled.value).toBe(false);
    expect(aquarellePhotoTips.value).toEqual(AQUARELLE_PHOTO_TIPS_DEFAULTS);
    expect(aquarelleBrushResponseMemory.value['bristle-impasto-soft']).toBeUndefined();
  });

  it('a same-id re-pick captures the dab state, leaves it unchanged, and restores it after a switch', () => {
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips(EDITED_BAG);

    // The same-id re-pick captures (before the early return) and changes nothing.
    selectAquarelleTip('bristle-round');
    expect(aquarelleDabBrushEnabled.value, 'unchanged ON').toBe(true);
    expect(aquarellePhotoTips.value, 'unchanged edited bag').toEqual(EDITED_BAG);
    const entry = aquarelleBrushResponseMemory.value['bristle-round'];
    expect(entry, 'the re-pick captured the response').toBeDefined();
    expect(entry!.dabBrushEnabled).toBe(true);
    expect(entry!.photoTips).toEqual(EDITED_BAG);

    // Switching away and back restores the captured dab state.
    selectAquarelleTip('bristle-acrylic');
    expect(aquarelleDabBrushEnabled.value).toBe(false);
    selectAquarelleTip('bristle-round');
    expect(aquarelleDabBrushEnabled.value).toBe(true);
    expect(aquarellePhotoTips.value).toEqual(EDITED_BAG);
  });

  it('the applyAquarelleBrushDefaults memory miss lands the dab defaults, even for a bagless preset', () => {
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips(EDITED_BAG);
    const bagless = BRUSH_PRESETS.find((preset) => preset.defaults === undefined)!.id;
    applyAquarelleBrushDefaults(bagless);
    expect(aquarelleDabBrushEnabled.value, 'the memory miss lands toggle OFF').toBe(false);
    expect(aquarellePhotoTips.value, 'the memory miss lands the five defaults').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
  });
});

describe('per-tool memory (quick 261202-m70)', () => {
  beforeEach(resetAll);

  it('Brush -> Watercolor -> Water -> Brush restores each tool\'s edited full settings', () => {
    // Brush: land the bag, then edit.
    selectAquarelleTip('bristle-round');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleParam('size', 321);
    setAquarelleParam('water', 81);
    setAquarelleSelectedTextureId('wc/default-wootha-017');

    // Watercolor: first visit lands the family tip and its record.
    selectAquarellePaintTool('watercolor');
    expect(aquarelleActiveTool.value).toBe('watercolor');
    expect(aquarelleSelectedTipId.value).toBe(WATERCOLOR_FIRST);
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
    const watercolorRecord = mediumById('watercolor')!.params;
    for (const [key, value] of Object.entries(watercolorRecord)) {
      expect(paramsOf()[key], `watercolor.${key}`).toBe(value);
    }
    setAquarelleParam('size', 222);
    setAquarelleParam('bleed', 91);

    // Water: the first visit of a session lands exactly the 150 px size.
    const expectedWaterSize = aquarellePaintCanonicalFromPxForTest();
    selectAquarellePaintTool('water');
    expect(aquarelleActiveTool.value).toBe('water');
    expect(paramsOf().size).toBeCloseTo(expectedWaterSize, 10);
    expect(aquarelleSelectedTipId.value, 'Water never moves the shared tip').toBe(
      WATERCOLOR_FIRST,
    );
    setAquarelleParam('size', 111);
    setAquarelleParam('viscosity', 44);

    // Back to Brush: its edited settings return.
    selectAquarellePaintTool('brush');
    expect(aquarelleActiveTool.value).toBe('brush');
    expect(aquarelleSelectedTipId.value).toBe('bristle-round');
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(paramsOf().size, 'the Brush edit, not the Water edit').toBe(321);
    expect(paramsOf().water).toBe(81);
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-017');

    // Back to Watercolor: its edited settings and last tip return.
    selectAquarellePaintTool('watercolor');
    expect(aquarelleSelectedTipId.value).toBe(WATERCOLOR_FIRST);
    expect(paramsOf().size).toBe(222);
    expect(paramsOf().bleed).toBe(91);

    // Back to Water: its edited size/fluid settings return.
    selectAquarellePaintTool('water');
    expect(paramsOf().size).toBe(111);
    expect(paramsOf().viscosity).toBe(44);
  });

  it('the first Water selection of a session lands exactly the 150 px size and nothing else', () => {
    const before = { ...paramsOf() };
    const expected = aquarellePaintCanonicalFromPxForTest();
    selectAquarellePaintTool('water');
    expect(paramsOf().size).toBeCloseTo(expected, 10);
    for (const key of Object.keys(before)) {
      if (key === 'size') continue;
      expect(paramsOf()[key], key).toBe(before[key]);
    }
    expect(aquarelleActiveTool.value).toBe('water');
  });

  it('Blender restores its full settings without changing the shared tip', () => {
    selectAquarellePaintTool('blender');
    expect(aquarelleActiveTool.value).toBe('blender');
    expect(aquarelleSelectedTipId.value, 'the shared tip is untouched').toBe('bristle-round');
    setAquarelleParam('size', 199);
    setAquarelleParam('water', 33);
    setAquarelleSelectedTextureId('wc/default-wootha-006');

    // Leave and return: the Blender's edited settings come back as one unit.
    selectAquarellePaintTool('brush');
    selectAquarellePaintTool('blender');
    expect(aquarelleActiveTool.value).toBe('blender');
    expect(aquarelleSelectedTipId.value).toBe('bristle-round');
    expect(paramsOf().size).toBe(199);
    expect(paramsOf().water).toBe(33);
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-006');
  });

  it('a first Brush visit from outside the family still lands the shipped bag', () => {
    aquarelleSelectedTipId.value = null;
    aquarelleSelectedMediumId.value = null;
    aquarelleActiveTool.value = 'lift';
    selectAquarellePaintTool('brush');
    expect(aquarelleSelectedTipId.value).toBe('bristle-round');
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(paramsOf().granulation).toBe(30);
    expect(paramsOf().pickup).toBe(15);
    expect(paramsOf().dry).toBe(30);
    expect(paramsOf().emboss).toBe(1);
  });

  it('the tool memory carries the lift shape and size', () => {
    selectAquarellePaintTool('lift');
    expect(aquarelleActiveTool.value).toBe('lift');
    setAquarelleLiftTipId('hake');
    setAquarelleLiftSize(41);
    selectAquarellePaintTool('brush');
    selectAquarellePaintTool('lift');
    expect(aquarelleActiveTool.value).toBe('lift');
    expect(aquarelleLiftTipId.value).toBe('hake');
    expect(aquarelleLiftSize.value).toBe(41);
    // The shared paint tip never follows the lift shape.
    expect(aquarelleSelectedTipId.value).toBe('bristle-round');
  });
});

describe('pickAquarelleMedium clears the session memory (the D-03 pure-record path)', () => {
  beforeEach(resetAll);

  it('clears the active response and tool memory before applying the record and bag', () => {
    selectAquarelleTip('bristle-round');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleParam('granulation', 99);
    setAquarelleParam('size', 777);

    // Leave and return: the edited Brush settings restore (memory exists).
    selectAquarellePaintTool('watercolor');
    selectAquarellePaintTool('brush');
    expect(paramsOf().granulation).toBe(99);
    expect(paramsOf().size).toBe(777);

    // The D-03 pure re-pick clears the memories, then the record + bag land.
    pickAquarelleMedium('acrylic');
    expect(paramsOf().granulation, 'the bag wins again').toBe(30);
    expect(paramsOf().pickup).toBe(15);
    expect(paramsOf().dry).toBe(30);
    expect(aquarellePaintSizePxForTest()).toBeCloseTo(60, 6);
    expect(aquarelleToolSessionMemory.value.brush, 'the tool memory is cleared').toBeUndefined();
    expect(
      aquarelleBrushResponseMemory.value['bristle-round'],
      'the active response memory is cleared',
    ).toBeUndefined();

    // A later tool round-trip is a FIRST visit again: the bag, not 777.
    selectAquarellePaintTool('watercolor');
    selectAquarellePaintTool('brush');
    expect(paramsOf().granulation).toBe(30);
    expect(aquarellePaintSizePxForTest()).toBeCloseTo(60, 6);
  });

  it('a same-group pick lands the dab defaults (toggle OFF + the five defaults)', () => {
    selectAquarelleTip('bristle-round');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    });

    // Same group as the selected tip: selectAquarelleTip is skipped, the
    // memory clears, and the bag landing is a first visit.
    pickAquarelleMedium('acrylic');
    expect(aquarelleDabBrushEnabled.value, 'the dab toggle resets to OFF').toBe(false);
    expect(aquarellePhotoTips.value, 'the five defaults land').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
    expect(
      aquarelleBrushResponseMemory.value['bristle-round'],
      'the active response memory is cleared',
    ).toBeUndefined();
  });

  it('a different-group pick lands the dab defaults too (fresh landing, first visit)', () => {
    selectAquarelleTip('bristle-round');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    });

    pickAquarelleMedium('watercolor');
    expect(aquarelleDabBrushEnabled.value, 'the fresh landing resets the toggle').toBe(false);
    expect(aquarellePhotoTips.value, 'the five defaults land').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
    expect(aquarelleBrushResponseMemory.value['round']).toBeUndefined();
  });
});

describe('resetAquarellePaintSettings (quick 261202-m70)', () => {
  beforeEach(resetAll);

  it('returns the record + fibers + the active bag, clears the memory and returns the bag texture', () => {
    selectAquarelleTip('bristle-round');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleParam('size', 500);
    setAquarelleParam('flow', 99);
    aquarelleToolSessionMemory.value = {
      brush: {
        tipId: 'bristle-round',
        liftTipId: 'filbert',
        liftSize: 12,
        params: { ...aquarelleParams.value },
        toolOverrides: { ...aquarelleToolOverrides.value },
        textureId: null,
        tipOffset: 1,
        tipMode: 'brush',
        tipStep: 1,
      },
    };
    // The Gouache bag names its Brush size as 60 px; Reset maps it through
    // the ONE px law like every other bag key.
    const bagSizeCanonical = aquarellePaintCanonicalFromPxForTest(
      BRUSH_PRESETS.find((preset) => preset.id === 'bristle-round')!.defaults!.sizePx!,
    );

    const result = resetAquarellePaintSettings();

    for (const [key, value] of Object.entries(ACRYLIC_RECORD)) {
      if (['granulation', 'load', 'pickup', 'edgeFade', 'dry', 'emboss', 'reliefReplace', 'reliefEdge', 'reliefPressure', 'edgeBlur', 'edgeBlurFalloff', 'featherNoise', 'featherFalloff'].includes(key)) continue;
      expect(result.params[key], `record.${key}`).toBe(value);
    }
    // The four fiber defaults always ride the batch.
    expect(result.params.fiberWarp).toBe(DEFAULT_AQUARELLE_PARAMS.fiberWarp);
    expect(result.params.fiberLine).toBe(DEFAULT_AQUARELLE_PARAMS.fiberLine);
    expect(result.params.fiberCell).toBe(DEFAULT_AQUARELLE_PARAMS.fiberCell);
    expect(result.params.fiberValue).toBe(DEFAULT_AQUARELLE_PARAMS.fiberValue);
    // The Gouache bag wins over the record for its own keys.
    expect(result.params.granulation).toBe(30);
    expect(result.params.load).toBe(100);
    expect(result.params.pickup).toBe(15);
    expect(result.params.edgeFade, 'opacity 98 inverts into transparency 2').toBe(2);
    expect(result.params.dry).toBe(30);
    expect(result.params.featherNoise).toBe(0);
    expect(result.params.featherFalloff).toBe(50);
    expect(result.params.emboss).toBe(1);
    expect(result.params.reliefReplace).toBe(100);
    expect(result.params.reliefEdge).toBe(20);
    expect(result.params.reliefPressure).toBe(50);
    expect(result.params.size).toBeCloseTo(bagSizeCanonical, 10);
    // Reset never writes the eraser strength.
    expect(result.params.lift).toBeUndefined();
    // The Gouache bag names textureId null: Reset clears to procedural.
    expect(result.textureId).toBeNull();
    // quick 261214: the bag's Tip-spacing default rides the Reset return.
    expect(result.tipMode, 'the shipped Brush mode').toBe('brush');
    expect(result.tipStep).toBe(1);

    // The Reset gesture clears the memory it resets.
    expect(aquarelleBrushResponseMemory.value['bristle-round']).toBeUndefined();
    expect(aquarelleToolSessionMemory.value.brush).toBeUndefined();
    expect(activeSavedResponseId.value).toBeNull();
  });

  it('a bagless preset returns no textureId (the texture is left untouched)', () => {
    selectAquarelleTip('round');
    applyAquarelleMedium('watercolor');
    applyAquarelleBrushDefaults('round');
    const result = resetAquarellePaintSettings();
    expect('textureId' in result).toBe(false);
    expect(result.textureId).toBeUndefined();
    expect(result.tipMode, 'no bag, no tip-spacing return').toBeUndefined();
  });

  it('a bag with its own Tip spacing returns that default (Impasto soft: Spray 40)', () => {
    selectAquarelleTip('bristle-impasto-soft');
    applyAquarelleMedium('acrylic');
    applyAquarelleBrushDefaults('bristle-impasto-soft');
    expect(aquarelleTipOffsetMode.value).toBe('spray');
    expect(aquarelleTipOffset.value).toBe(40);
    setAquarelleTipOffsetStep(250);
    const result = resetAquarellePaintSettings();
    expect(result.tipMode).toBe('spray');
    expect(result.tipStep).toBe(40);
  });

  it('the active bag\'s texture binding is returned even after a manual texture change', () => {
    selectAquarelleTip('bristle-fiber-soft');
    applyAquarelleBrushDefaults('bristle-fiber-soft');
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-brush-018');
    setAquarelleSelectedTextureId('wc/default-wootha-006');
    const result = resetAquarellePaintSettings();
    expect(result.textureId, 'the bag binding, not the live texture').toBe(
      'wc/default-brush-018',
    );
  });

  it('a landed saved response\'s snapshot IS its Reset default (not the preset bag)', () => {
    applyAquarelleBrushDefaults('bristle-round');
    const entry = savedEntry();
    const landedSize = aquarellePaintCanonicalFromPxForTest(entry.sizePx);
    landAquarelleSavedResponse(entry);
    expect(paramsOf().granulation).toBe(44);
    expect(paramsOf().load).toBe(60);
    expect(paramsOf().water).toBe(12);
    expect(paramsOf().flow).toBe(34);
    expect(paramsOf().size, 'the px law maps the snapshot size').toBeCloseTo(
      landedSize,
      10,
    );
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-017');
    expect(activeSavedResponseId.value).toBe(entry.id);

    const result = resetAquarellePaintSettings(entry);
    // The snapshot's keys are the defaults.
    expect(result.params.granulation).toBe(44);
    expect(result.params.load).toBe(60);
    expect(result.params.water).toBe(12);
    expect(result.params.flow).toBe(34);
    expect(result.params.size).toBeCloseTo(
      aquarellePaintCanonicalFromPxForTest(entry.sizePx),
      10,
    );
    expect(result.textureId).toBe('wc/default-wootha-017');
    // The record supplies what the snapshot does not name; the preset bag
    // does NOT (dry 70 / pickup 100 are the record's, never 30 / 15).
    expect(result.params.dry).toBe(70);
    expect(result.params.pickup).toBe(100);
    expect(result.params.refill).toBe(0);
    expect(result.params.body).toBe(100);
    expect(result.params.fiberWarp).toBe(DEFAULT_AQUARELLE_PARAMS.fiberWarp);
    // Reset consumed the saved selection.
    expect(activeSavedResponseId.value).toBeNull();
  });

  it('without a saved response the preset bag is the Reset default (a dangling id falls back)', () => {
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleParam('granulation', 99);
    // The panel resolves a dangling activeSavedResponseId to null before
    // calling — this IS that call.
    const result = resetAquarellePaintSettings(null);
    expect(result.params.granulation, 'the bag, not the live edit').toBe(30);
    expect(result.params.dry).toBe(30);
    expect(result.textureId).toBeNull();
  });

  it('restores the dab defaults beside the three clears (quick 261230-mz4)', () => {
    selectAquarelleTip('bristle-round');
    applyAquarelleBrushDefaults('bristle-round');
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    });
    // Switch away and back so the response memory holds the dab state.
    selectAquarelleTip('bristle-acrylic');
    selectAquarelleTip('bristle-round');
    expect(aquarelleDabBrushEnabled.value, 'the memory restored the toggle').toBe(true);
    expect(aquarelleBrushResponseMemory.value['bristle-round']).toBeDefined();

    const result = resetAquarellePaintSettings();
    expect(result.params.granulation, 'the Reset batch is unchanged').toBe(30);
    expect(aquarelleDabBrushEnabled.value, 'Reset turns the dab toggle OFF').toBe(false);
    expect(aquarellePhotoTips.value, 'Reset lands the five defaults').toEqual(
      AQUARELLE_PHOTO_TIPS_DEFAULTS,
    );
    expect(
      aquarelleBrushResponseMemory.value['bristle-round'],
      'the response is a first visit after Reset',
    ).toBeUndefined();
  });
});

describe('activeSavedResponseId (quick 261202-m70)', () => {
  beforeEach(resetAll);

  it('is set by landAquarelleSavedResponse and cleared by a tip, tool, medium or Reset', () => {
    const entry = savedEntry();

    landAquarelleSavedResponse(entry);
    expect(activeSavedResponseId.value).toBe(entry.id);
    selectAquarelleTip('bristle-acrylic');
    expect(activeSavedResponseId.value, 'a tip pick supersedes the saved pick').toBeNull();

    landAquarelleSavedResponse(entry);
    selectAquarellePaintTool('watercolor');
    expect(activeSavedResponseId.value, 'a tool switch clears it').toBeNull();

    landAquarelleSavedResponse(entry);
    pickAquarelleMedium('acrylic');
    expect(activeSavedResponseId.value, 'a medium pick clears it').toBeNull();

    landAquarelleSavedResponse(entry);
    resetAquarellePaintSettings(entry);
    expect(activeSavedResponseId.value, 'Reset clears it').toBeNull();
  });
});

describe('resetAquarelleRecordState (track switch)', () => {
  it('keeps the session memory intact', () => {
    resetAll();
    const entry = savedEntry();
    landAquarelleSavedResponse(entry);
    selectAquarellePaintTool('watercolor');
    expect(Object.keys(aquarelleToolSessionMemory.value).length).toBeGreaterThan(0);
    expect(Object.keys(aquarelleBrushResponseMemory.value).length).toBeGreaterThan(0);

    resetAquarelleRecordState();
    expect(Object.keys(aquarelleToolSessionMemory.value).length).toBeGreaterThan(0);
    expect(Object.keys(aquarelleBrushResponseMemory.value).length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Local helpers: the ONE px law, called through the module's own export. The
// wrappers keep the test bodies one-line and the conversions at the moment
// the law names (the ACTIVE response), never a re-derivation.
// ---------------------------------------------------------------------------
import {
  aquarellePaintCanonicalFromPx as canonicalFromPx,
  aquarellePaintSizePx as paintSizePx,
} from './aquarelleRecordState';

function aquarellePaintCanonicalFromPxForTest(px = 150): number {
  return canonicalFromPx(px);
}

function aquarellePaintSizePxForTest(): number {
  return paintSizePx();
}
