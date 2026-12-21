// ============================================================
//  aquarelleRecordState — per-stroke clone allocation (quick 261212-p1x).
//
//  Laws pinned here (plan Task 3, behavior tests 1-3):
//    one clone per stroke, allocated with app-side Math.random only
//    (never the engine RNG: T-261212-p1x-06)
//    the selection law reports the pending clone between allocation and
//    clear, so live bind and record agree; after clear, the base
//    a vanished clone mask degrades to the selected base, never another tip
//    a tip without clones stays byte-identical to the pre-feature payload
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import {
  NEUTRAL_TOOL_OVERRIDES,
  cloneIdFor,
  listRegisteredMaskIds,
  registerMask,
  replaceMaskRegistry,
  resetMaskRegistry,
  TIP_MASK_BYTES,
} from '@efxlab/efx-watercolor';
import {
  replaceLibraryEntries,
  resetAquarelleBrushCatalog,
  type AquarelleLibraryRow,
} from '../../../stores/aquarelleBrushCatalog';
import {
  aquarelleActiveTool,
  aquarelleBrushForActiveTool,
  aquarelleSelectedTipId,
  aquarelleToolOverrides,
  allocateAquarelleStrokeClone,
  buildAquarelleStrokePayload,
  clearAquarelleStrokeClone,
  peekAquarelleStrokeCloneId,
  resetAquarelleRecordState,
  setAquarelleSelectedTextureId,
  snapshotAquarelleRecord,
} from './aquarelleRecordState';

const BASE_ID = 'wc/custom-clonetest';
const BASE_MASK = (() => {
  const mask = new Uint8Array(TIP_MASK_BYTES);
  for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 13 + 3) % 256;
  return mask;
})();
const CLONE_IDS = [0, 1, 2, 3].map((variant) => cloneIdFor(BASE_ID, variant) as string);
const ROTATION = 37;

function cloneMask(variant: number): Uint8Array {
  const mask = new Uint8Array(TIP_MASK_BYTES);
  for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 17 + 11 + variant * 5) % 256;
  return mask;
}

function registerBaseAndClones(): void {
  registerMask(BASE_ID, BASE_MASK);
  for (const [variant, id] of CLONE_IDS.entries()) registerMask(id, cloneMask(variant));
}

function seedLibraryRow(): void {
  const row: AquarelleLibraryRow = {
    tip: {
      id: BASE_ID,
      category: 'custom',
      name: 'Clone test wash',
      ...NEUTRAL_TOOL_OVERRIDES,
    },
    digest: 'a'.repeat(64),
    textureRotation: ROTATION,
  };
  replaceLibraryEntries([row], []);
}

beforeEach(() => {
  resetAquarelleRecordState();
  resetMaskRegistry();
  resetAquarelleBrushCatalog();
  registerBaseAndClones();
  seedLibraryRow();
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  setAquarelleSelectedTextureId(BASE_ID);
});

describe('aquarelleRecordState — per-stroke clone allocation (quick 261212-p1x)', () => {
  it('allocates exactly one registered clone of the selected base, mapping the stub onto the sorted candidates', () => {
    const selected = (stub: number) =>
      allocateAquarelleStrokeClone(() => stub);
    expect(selected(0)).toBe(CLONE_IDS[0]);
    expect(selected(0.5)).toBe(CLONE_IDS[2]);
    expect(selected(0.999)).toBe(CLONE_IDS[3]);
    expect(peekAquarelleStrokeCloneId()).toBe(CLONE_IDS[3]);
    // A second allocation RE-ROLLS — it never accumulates a list.
    expect(selected(0)).toBe(CLONE_IDS[0]);
    expect(peekAquarelleStrokeCloneId()).toBe(CLONE_IDS[0]);
  })

  it('returns null and stores nothing when the selected base has no registered clones', () => {
    resetMaskRegistry();
    registerMask(BASE_ID, BASE_MASK);
    expect(allocateAquarelleStrokeClone(() => 0)).toBe(null);
    expect(peekAquarelleStrokeCloneId()).toBe(null);
  })

  it('returns null under the Lift tool even when clones are registered', () => {
    aquarelleActiveTool.value = 'lift';
    expect(allocateAquarelleStrokeClone(() => 0.5)).toBe(null);
    expect(peekAquarelleStrokeCloneId()).toBe(null);
  })

  it('returns null when no texture is selected', () => {
    setAquarelleSelectedTextureId(null);
    expect(allocateAquarelleStrokeClone(() => 0)).toBe(null);
    expect(peekAquarelleStrokeCloneId()).toBe(null);
  })

  it('clearAquarelleStrokeClone is idempotent', () => {
    allocateAquarelleStrokeClone(() => 0.5);
    clearAquarelleStrokeClone();
    clearAquarelleStrokeClone();
    expect(peekAquarelleStrokeCloneId()).toBe(null);
  })

  it('the selection law and the record report the pending clone, then the base after clear', () => {
    const cloneId = allocateAquarelleStrokeClone(() => 0.5)!;
    expect(aquarelleBrushForActiveTool().textureId).toBe(cloneId);
    const snap = snapshotAquarelleRecord();
    expect(snap.textureId).toBe(cloneId);
    // A3: the clone records the BASE row's rotation — clones have no row.
    expect(snap.textureRotation).toBe(ROTATION);
    const payload = buildAquarelleStrokePayload();
    expect(payload.textureId).toBe(cloneId);
    expect(payload.textureRotation).toBe(ROTATION);

    clearAquarelleStrokeClone();
    expect(peekAquarelleStrokeCloneId()).toBe(null);
    expect(aquarelleBrushForActiveTool().textureId).toBe(BASE_ID);
    expect(snapshotAquarelleRecord().textureId).toBe(BASE_ID);
    expect(buildAquarelleStrokePayload().textureId).toBe(BASE_ID);
  })

  it('a clone whose mask vanished from the registry degrades to the selected base, never another tip', () => {
    allocateAquarelleStrokeClone(() => 0.5);
    // The registry is replaced wholesale mid-stroke; only the base survives.
    replaceMaskRegistry([{ id: BASE_ID, mask: BASE_MASK }]);
    expect(listRegisteredMaskIds()).not.toContain(CLONE_IDS[2]);
    const selection = aquarelleBrushForActiveTool();
    expect(selection.textureId).toBe(BASE_ID);
    expect(snapshotAquarelleRecord().textureId).toBe(BASE_ID);
  })

  it('a tip without clones keeps its exact pre-feature payload and allocation is a no-op', () => {
    setAquarelleSelectedTextureId(null);
    expect(allocateAquarelleStrokeClone(() => 0)).toBe(null);
    const keys = Object.keys(buildAquarelleStrokePayload()).sort();
    // quick 261221-kwj: the default tip bristle-round is a Medium surface
    // response, so the per-stroke Pressure size rides the payload; the clone
    // feature itself still adds no key (no textureId / textureRotation here).
    expect(keys).toEqual(
      ['brushId', 'color', 'params', 'solidPressureSize', 'timestamp', 'tool', 'toolOverrides'].sort(),
    );
    // A texture selected WITHOUT clones stays the base — the feature adds no
    // textureRotation or textureId beyond what the base already carried.
    replaceMaskRegistry([{ id: BASE_ID, mask: BASE_MASK }]);
    setAquarelleSelectedTextureId(BASE_ID);
    expect(allocateAquarelleStrokeClone(() => 0)).toBe(null);
    const withTexture = buildAquarelleStrokePayload();
    expect(withTexture.textureId).toBe(BASE_ID);
    expect(withTexture.textureRotation).toBe(ROTATION);
  })

  it('resetAquarelleRecordState clears a pending clone', () => {
    allocateAquarelleStrokeClone(() => 0);
    resetAquarelleRecordState();
    expect(peekAquarelleStrokeCloneId()).toBe(null);
    expect(aquarelleBrushForActiveTool().textureId).toBe(BASE_ID);
  })
});
