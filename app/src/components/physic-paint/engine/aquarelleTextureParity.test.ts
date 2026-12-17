// ============================================================
//  aquarelleTextureParity — live, bake and replay agree on the
//  (brushId, textureId) pair (quick-261115-oh9, acceptance 5).
//
//  The texture axis must not fork the brush resolution: the LIVE
//  selection (`aquarelleBrushForActiveTool`), the RECORDED stroke's
//  projection (`toStudioStroke` → codec serialize/parse) and the
//  parsed payload's engine slot (what the bake configures) all
//  resolve through `buildBrushForStroke`, so the three brushes are
//  field-identical and their tip bytes are the same mask.
//
//  Preact-free of DOM: the record store is plain module signals.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import {
  NEUTRAL_TOOL_OVERRIDES,
  type AquarelleToolOverrides,
} from '@efxlab/efx-watercolor/brushes';
import {
  BRUSH_PRESETS,
  buildBrushForStroke,
  cloneIdFor,
  registerMask,
  resetMaskRegistry,
  TIP_MASK_BYTES,
  type Brush,
} from '@efxlab/efx-watercolor';
import {
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
  parse,
  serialize,
  toStudioStroke,
  type AquarelleStroke,
  type AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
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
} from '../view/aquarelleRecordState';

// quick 261116-inu: the machine library is the only texture source, so the
// fixture registers its own 512 mask instead of relying on a built-in.
const TEXTURE_ID = 'wc/custom-4a7c19';
const TEXTURE_MASK = (() => {
  const mask = new Uint8Array(TIP_MASK_BYTES);
  for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 31 + 7) % 256;
  return mask;
})();
const RESPONSE_ID = 'bristle-round';
/** The response's own aspect — the multiplier overrides it, never replaces it
 *  (quick 261124-iq9: derived from the table, so a catalog change cannot make
 *  this literal stale again). */
const RESPONSE_ASPECT = BRUSH_PRESETS.find((preset) => preset.id === RESPONSE_ID)!.aspect;
const OVERRIDES: AquarelleToolOverrides = {
  ...NEUTRAL_TOOL_OVERRIDES,
  tip: 1.4,
  aspect: 0.8,
  scatter: 1.25,
};

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function recordedRuntimeStroke(
  textureId: string | undefined,
): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 12, water: 50 },
    brushId: RESPONSE_ID,
    points: [
      { x: 0.2, y: 0.8, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 0.5, y: 0.5, p: 0.7, tx: 0, ty: 0, tw: 0 },
    ],
    toolOverrides: { ...OVERRIDES },
    mutationId: 5,
    timestamp: 10,
    ...(textureId !== undefined ? { textureId } : {}),
  };
}

function parsedStroke(raw: unknown): StudioStroke<AquarelleStrokePayload> {
  const parsed = parse(raw);
  if (parsed === null || isAquarelleDryEvent(parsed) || isAquarellePhotoEvent(parsed)) {
    throw new Error('expected the wire form to parse as a stroke payload');
  }
  return parsed;
}

function assertSameBrush(actual: Brush, expected: Brush, label: string): void {
  if (!sameBytes(actual.tipData, expected.tipData)) {
    throw new Error(`${label}: tipData bytes diverged from the live brush`);
  }
  expect(actual.aspect, `${label}: aspect`).toBe(expected.aspect);
  expect(actual.spacing, `${label}: spacing`).toBe(expected.spacing);
  expect(actual.scatter, `${label}: scatter`).toBe(expected.scatter);
  expect(actual.grain, `${label}: grain`).toBe(expected.grain);
  expect(actual.wetRound, `${label}: wetRound`).toBe(expected.wetRound);
  expect(actual.rotation, `${label}: rotation`).toBe(expected.rotation);
}

beforeEach(() => {
  resetAquarelleRecordState();
  // The registry starts empty (quick 261116-inu / Task 3) — install the fixture
  // mask so the texture axis has bytes to bind.
  resetMaskRegistry();
  registerMask(TEXTURE_ID, TEXTURE_MASK);
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = RESPONSE_ID;
  aquarelleToolOverrides.value = { ...OVERRIDES };
  setAquarelleSelectedTextureId(null);
});

describe('live / bake / replay texture parity (quick-261115-oh9)', () => {
  it('the live, recorded and replayed brushes are field-identical with a texture', () => {
    // LIVE — the one binding seam the engine reads.
    setAquarelleSelectedTextureId(TEXTURE_ID);
    const liveSelection = aquarelleBrushForActiveTool();
    expect(liveSelection.brushId).toBe(RESPONSE_ID);
    expect(liveSelection.textureId).toBe(TEXTURE_ID);
    const live = buildBrushForStroke(liveSelection.brushId, {
      textureId: liveSelection.textureId,
      overrides: liveSelection.toolOverrides,
    });

    // RECORD — the snapshot and the payload both carry the pair.
    const snap = snapshotAquarelleRecord();
    expect(snap.textureId).toBe(TEXTURE_ID);
    const payload = buildAquarelleStrokePayload();
    expect(payload.textureId).toBe(TEXTURE_ID);

    // BAKE / REPLAY — through the codec's opaque engine slot.
    const wire = serialize(toStudioStroke(recordedRuntimeStroke(TEXTURE_ID)));
    const engine = parsedStroke(wire).engine;
    expect(engine.brushId).toBe(RESPONSE_ID);
    expect(engine.textureId).toBe(TEXTURE_ID);
    const baked = buildBrushForStroke(engine.brushId, {
      textureId: engine.textureId ?? null,
      overrides: engine.toolOverrides,
    });

    assertSameBrush(baked, live, 'replay');
    // The texture actually reached the footprint: the live brush stamps the
    // registered 512 mask, not the procedural response tip.
    expect(live.tipSize).toBe(512);
    expect(live.aspect).toBe(0.8 * RESPONSE_ASPECT);
  })

  it('a stroke recorded without a texture gains no key and replays the response tip', () => {
    const snap = snapshotAquarelleRecord();
    expect(snap.textureId).toBe(null);
    const payload = buildAquarelleStrokePayload();
    expect('textureId' in payload).toBe(false);

    const wire = serialize(toStudioStroke(recordedRuntimeStroke(undefined)));
    const replayed = parsedStroke(wire);
    expect('textureId' in replayed.engine).toBe(false);

    const live = buildBrushForStroke(RESPONSE_ID, {
      textureId: null,
      overrides: OVERRIDES,
    });
    const baked = buildBrushForStroke(replayed.engine.brushId, {
      textureId: replayed.engine.textureId ?? null,
      overrides: replayed.engine.toolOverrides,
    });
    assertSameBrush(baked, live, 'no-texture replay');
  })

  it('a recorded clone id replays to the same tip bytes and pair as the live clone brush', () => {
    // quick 261212-p1x: register the four flips of the fixture base. Each
    // clone carries DIFFERENT bytes, so the parity check below is meaningful.
    const cloneIds: string[] = [];
    for (let variant = 0; variant < 4; variant += 1) {
      const cloneId = cloneIdFor(TEXTURE_ID, variant);
      if (cloneId === null) throw new Error('a valid base must mint its clone ids');
      const mask = new Uint8Array(TIP_MASK_BYTES);
      for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 41 + 19 + variant) % 256;
      registerMask(cloneId, mask);
      cloneIds.push(cloneId);
    }
    setAquarelleSelectedTextureId(TEXTURE_ID);
    const cloneId = allocateAquarelleStrokeClone(() => 0.5);
    expect(cloneId).toBe(cloneIds[2]);

    // LIVE — the pending clone is the bound texture.
    const liveSelection = aquarelleBrushForActiveTool();
    expect(liveSelection.textureId).toBe(cloneId);
    const live = buildBrushForStroke(liveSelection.brushId, {
      textureId: liveSelection.textureId,
      overrides: liveSelection.toolOverrides,
    });

    // RECORD — the payload stores the clone id the live brush stamped.
    const payload = buildAquarelleStrokePayload();
    expect(payload.textureId).toBe(cloneId);

    // REPLAY — parse → buildBrushForStroke reproduces the same bytes. Twice,
    // with no re-roll: the clone id lives in the wire payload, never a draw.
    const wire = serialize(toStudioStroke(recordedRuntimeStroke(payload.textureId)));
    const engine = parsedStroke(wire).engine;
    expect(engine.textureId).toBe(cloneId);
    expect(peekAquarelleStrokeCloneId()).toBe(cloneId);
    const first = buildBrushForStroke(engine.brushId, {
      textureId: engine.textureId ?? null,
      overrides: engine.toolOverrides,
    });
    const second = buildBrushForStroke(engine.brushId, {
      textureId: engine.textureId ?? null,
      overrides: engine.toolOverrides,
    });
    assertSameBrush(first, live, 'clone replay');
    assertSameBrush(second, first, 'clone replay twice');
    // The clone mask differs from the base — the bytes really came from v2.
    const baseBrush = buildBrushForStroke(RESPONSE_ID, {
      textureId: TEXTURE_ID,
      overrides: OVERRIDES,
    });
    expect(sameBytes(live.tipData, baseBrush.tipData)).toBe(false);
    clearAquarelleStrokeClone();
  })

  it('a recorded clone id missing at replay resolves to the base bytes and never throws', () => {
    // No clone is registered in this registry: the recorded id names bytes
    // this machine does not hold (deleted or another machine's stroke).
    const missingCloneId = cloneIdFor(TEXTURE_ID, 1) as string;
    const wire = serialize(toStudioStroke(recordedRuntimeStroke(missingCloneId)));
    const engine = parsedStroke(wire).engine;
    expect(engine.textureId).toBe(missingCloneId);
    const baked = buildBrushForStroke(engine.brushId, {
      textureId: engine.textureId ?? null,
      overrides: engine.toolOverrides,
    });
    const baseBrush = buildBrushForStroke(RESPONSE_ID, {
      textureId: TEXTURE_ID,
      overrides: OVERRIDES,
    });
    // Falls back to the BASE mask — never a substitute tip.
    expect(sameBytes(baked.tipData, baseBrush.tipData)).toBe(true);
    // Replay never allocates: the pending clone stays null.
    expect(peekAquarelleStrokeCloneId()).toBe(null);
  })

  it('the unknown-texture fallback survives the round-trip unchanged', () => {
    setAquarelleSelectedTextureId('wc/custom-gone');
    const liveSelection = aquarelleBrushForActiveTool();
    const live = buildBrushForStroke(liveSelection.brushId, {
      textureId: liveSelection.textureId,
      overrides: liveSelection.toolOverrides,
    });
    const wire = serialize(toStudioStroke(recordedRuntimeStroke('wc/custom-gone')));
    const replayed = parsedStroke(wire);
    const baked = buildBrushForStroke(replayed.engine.brushId, {
      textureId: replayed.engine.textureId ?? null,
      overrides: replayed.engine.toolOverrides,
    });
    assertSameBrush(baked, live, 'unknown-texture replay');
    // Both fell back to the response's procedural tip.
    const procedural = buildBrushForStroke(RESPONSE_ID, { overrides: OVERRIDES });
    expect(sameBytes(live.tipData, procedural.tipData)).toBe(true);
  })
});
