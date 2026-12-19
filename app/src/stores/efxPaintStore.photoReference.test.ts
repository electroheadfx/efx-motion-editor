import { testWebpBytes } from '../testUtils/testWebpBytes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEfxPaintDocument } from '../efx-paint/document/efxPaintDocument';
import type { EfxPaintDocument } from '../efx-paint/document/efxPaintDocument';
import type { PhysicPaintRenderedFrame } from '../types/physicPaint';
import {
  physicPaintStore,
  _setPhysicPaintMarkDirtyCallback,
  _setPhysicPaintCompositorSizeProvider,
  registerReferenceSourceImage,
  _referenceSourceRevision,
  hydrateReferenceSourceImages,
} from './physicPaintStore';
import {
  _setEfxPaintMarkDirtyCallback,
  efxPaintVersion,
  getDocument,
  hydrateRuntimeFromDocument,
  registerDocument,
  reset,
  serializeRuntimeIntoDocument,
  setPhotoReferenceOpacity,
  setPhotoReferenceSource,
  setPhotoReferenceTransform,
  setPhotoReferenceTransformLocked,
  setPhotoReferenceVisible,
  setPhotoReferenceBlendMode,
  setPhotoReferenceReliefDepth,
  setPhotoReferenceHue,
  setPhotoReferenceSaturation,
  setPhotoReferenceContrast,
  setPhotoReferenceExposure,
} from './efxPaintStore';
import type { BackgroundEditDescriptor } from './efxPaintStore';

// 52.1-04 (D-13): the flattened path decodes frame bytes via the Rust
// `decode_webp_frame` leaf → ImageData → createImageBitmap. Mock the leaf so
// the async decode is observable without reaching the Tauri boundary.
const { decodeWebpFrameMock } = vi.hoisted(() => ({ decodeWebpFrameMock: vi.fn() }));
vi.mock('../lib/webpFrameCodec', () => ({ decodeWebpFrame: decodeWebpFrameMock }));

/** Flush the microtask queue so a kicked-off async decode completes. */
const flushDecode = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

// 46-01: runtime state is per-track; tests exercise the document's ACTIVE track.
const TEST_TRACK_ID = 'track-1';

function makeTrackDocument(layerId: string): EfxPaintDocument {
  const document = createEfxPaintDocument(layerId);
  const track = document.tracks[0];
  return {
    ...document,
    activeTrackId: TEST_TRACK_ID,
    tracks: [{ ...track, id: TEST_TRACK_ID, frames: {}, rotoPhysical: null, loopClips: [] }],
  };
}

const makeFrame = (frameIndex: number, appFrame: number): PhysicPaintRenderedFrame => ({
  frameIndex,
  appFrame,
  bytes: testWebpBytes(btoa(`frame-${frameIndex}`)),
  width: 100,
  height: 50,
});

type OkPhotoReferenceMutation = { ok: true; descriptor: BackgroundEditDescriptor | null };

describe('photo reference CRUD (50-02 Task 1)', () => {
  beforeEach(() => {
    physicPaintStore.reset();
    reset();
    _setEfxPaintMarkDirtyCallback(() => {});
    _setPhysicPaintMarkDirtyCallback(() => {});
  });

  it('setPhotoReferenceSource creates the track with locked defaults, replaces it, and records undo by reference (D-03)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    const preCreate = getDocument(layerId)!;

    const createResult = setPhotoReferenceSource(layerId, ['a', 'b']);
    expect(createResult.ok).toBe(true);
    const createDescriptor = (createResult as OkPhotoReferenceMutation).descriptor!;
    expect(createDescriptor.before).toBe(preCreate);
    expect(createDescriptor.after).toBe(getDocument(layerId));

    const created = getDocument(layerId)!.photoReference!;
    expect(created.visibleInStudio).toBe(true);
    expect(created.opacity).toBe(0.5);
    expect(created.transform).toEqual({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    expect(created.transformLocked).toBe(true);
    expect(created.blendMode).toBe('normal');
    // 2026-12-19 artist ruling (Quixel/Megascan imports): relief depth 20%,
    // saturation 10%, contrast 10%; hue and exposure stay neutral.
    expect(created.reliefDepth).toBe(0.2);
    expect(created.hue).toBe(0);
    expect(created.saturation).toBe(0.1);
    expect(created.contrast).toBe(0.1);
    expect(created.exposure).toBe(0);
    expect(created.revision).toBe(0);
    expect(created.sourceFrameRefs).toEqual(['a', 'b']);
    expect(getDocument(layerId)!.documentRevision).toBe(preCreate.documentRevision + 1);

    // replace: bumps track revision AND documentRevision, records a second undo entry
    const preReplace = getDocument(layerId)!;
    const replaceResult = setPhotoReferenceSource(layerId, ['c']);
    expect(replaceResult.ok).toBe(true);
    const replaceDescriptor = (replaceResult as OkPhotoReferenceMutation).descriptor!;
    expect(replaceDescriptor.before).toBe(preReplace);
    expect(replaceDescriptor.after).toBe(getDocument(layerId));
    const replaced = getDocument(layerId)!.photoReference!;
    expect(replaced.sourceFrameRefs).toEqual(['c']);
    expect(replaced.revision).toBe(1);
    expect(getDocument(layerId)!.documentRevision).toBe(preReplace.documentRevision + 1);

    // undo restores ['a','b'] by reference
    registerDocument(replaceDescriptor.before);
    expect(getDocument(layerId)!.photoReference!.sourceFrameRefs).toEqual(['a', 'b']);
    expect(getDocument(layerId)!.photoReference!.revision).toBe(0);
  });

  it('display-preference setters persist without undo or revision bump (D-11/D-12/D-13)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const revBefore = docBefore.documentRevision;
    const trackRevBefore = docBefore.photoReference!.revision;

    expect(setPhotoReferenceOpacity(layerId, 0.8).ok).toBe(true);
    expect(getDocument(layerId)!.photoReference!.opacity).toBe(0.8);
    expect(setPhotoReferenceVisible(layerId, false).ok).toBe(true);
    expect(getDocument(layerId)!.photoReference!.visibleInStudio).toBe(false);
    expect(setPhotoReferenceTransform(layerId, { x: 1, y: 2, scaleX: 1.5, scaleY: 0.5, rotation: 45 }).ok).toBe(true);
    expect(getDocument(layerId)!.photoReference!.transform).toEqual({ x: 1, y: 2, scaleX: 1.5, scaleY: 0.5, rotation: 45 });
    expect(setPhotoReferenceTransformLocked(layerId, false).ok).toBe(true);
    expect(getDocument(layerId)!.photoReference!.transformLocked).toBe(false);

    // no documentRevision bump, no track revision bump (display prefs are not mutations)
    expect(getDocument(layerId)!.documentRevision).toBe(revBefore);
    expect(getDocument(layerId)!.photoReference!.revision).toBe(trackRevBefore);
  });

  it('setters are idempotent no-ops on same-value writes (no revision bump, no undo, no dirty)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const revBefore = docBefore.documentRevision;
    const dirty = vi.fn();
    _setEfxPaintMarkDirtyCallback(dirty);
    const versionBefore = efxPaintVersion.value;

    const sourceNoOp = setPhotoReferenceSource(layerId, ['a']);
    expect(sourceNoOp.ok).toBe(true);
    expect((sourceNoOp as OkPhotoReferenceMutation).descriptor).toBeNull();

    expect(setPhotoReferenceOpacity(layerId, 0.5).ok).toBe(true);
    expect(setPhotoReferenceVisible(layerId, true).ok).toBe(true);
    expect(setPhotoReferenceTransform(layerId, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 }).ok).toBe(true);
    expect(setPhotoReferenceTransformLocked(layerId, true).ok).toBe(true);

    expect(getDocument(layerId)).toBe(docBefore);
    expect(getDocument(layerId)!.documentRevision).toBe(revBefore);
    expect(efxPaintVersion.value).toBe(versionBefore);
    expect(dirty).not.toHaveBeenCalled();
  });

  it('setPhotoReferenceBlendMode writes each valid mode, flipping only blendMode (no undo, no revision bump)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const revBefore = docBefore.documentRevision;
    const trackRevBefore = docBefore.photoReference!.revision;
    expect(docBefore.photoReference!.blendMode).toBe('normal');

    for (const mode of ['screen', 'multiply', 'overlay', 'add', 'normal'] as const) {
      const before = getDocument(layerId)!;
      const result = setPhotoReferenceBlendMode(layerId, mode);
      expect(result.ok).toBe(true);
      expect('descriptor' in result).toBe(false);
      const after = getDocument(layerId)!;
      expect(after.photoReference!.blendMode).toBe(mode);
      // Only blendMode moved — every other track field is untouched.
      expect({ ...after.photoReference!, blendMode: before.photoReference!.blendMode })
        .toEqual(before.photoReference!);
      expect(after.documentRevision).toBe(before.documentRevision);
      expect(after.photoReference!.revision).toBe(before.photoReference!.revision);
    }
    expect(getDocument(layerId)!.documentRevision).toBe(revBefore);
    expect(getDocument(layerId)!.photoReference!.revision).toBe(trackRevBefore);
  });

  it('setPhotoReferenceBlendMode rejects an unknown mode and writes nothing', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;

    expect(setPhotoReferenceBlendMode(layerId, 'difference' as never))
      .toEqual({ ok: false, reason: 'invalid-blend-mode' });
    expect(getDocument(layerId)).toBe(docBefore);
    expect(getDocument(layerId)!.photoReference!.blendMode).toBe('normal');
  });

  it('setPhotoReferenceBlendMode rejects a missing document or track with the existing reasons', () => {
    expect(setPhotoReferenceBlendMode('layer-missing', 'screen'))
      .toEqual({ ok: false, reason: 'no-document' });
    registerDocument(makeTrackDocument('layer-no-photo'));
    expect(setPhotoReferenceBlendMode('layer-no-photo', 'screen'))
      .toEqual({ ok: false, reason: 'no-photo-reference' });
  });

  it('setPhotoReferenceBlendMode same-value write is a no-op (no notify)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const dirty = vi.fn();
    _setEfxPaintMarkDirtyCallback(dirty);
    const versionBefore = efxPaintVersion.value;

    expect(setPhotoReferenceBlendMode(layerId, 'normal').ok).toBe(true);
    expect(getDocument(layerId)).toBe(docBefore);
    expect(efxPaintVersion.value).toBe(versionBefore);
    expect(dirty).not.toHaveBeenCalled();
  });

  it('setPhotoReferenceReliefDepth writes each valid depth, flipping only reliefDepth (no undo, no revision bump)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const revBefore = docBefore.documentRevision;
    const trackRevBefore = docBefore.photoReference!.revision;
    expect(docBefore.photoReference!.reliefDepth).toBe(0.2);

    for (const depth of [0, 0.5, 1]) {
      const before = getDocument(layerId)!;
      const result = setPhotoReferenceReliefDepth(layerId, depth);
      expect(result.ok).toBe(true);
      expect('descriptor' in result).toBe(false);
      const after = getDocument(layerId)!;
      expect(after.photoReference!.reliefDepth).toBe(depth);
      // Only reliefDepth moved — every other track field is untouched.
      expect({ ...after.photoReference!, reliefDepth: before.photoReference!.reliefDepth })
        .toEqual(before.photoReference!);
      expect(after.documentRevision).toBe(before.documentRevision);
      expect(after.photoReference!.revision).toBe(before.photoReference!.revision);
    }
    expect(getDocument(layerId)!.documentRevision).toBe(revBefore);
    expect(getDocument(layerId)!.photoReference!.revision).toBe(trackRevBefore);
  });

  it('setPhotoReferenceReliefDepth rejects a non-number, non-finite or out-of-range depth and writes nothing', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;

    for (const depth of [-0.1, 1.1, Number.NaN, '0.5' as never]) {
      expect(setPhotoReferenceReliefDepth(layerId, depth))
        .toEqual({ ok: false, reason: 'invalid-relief-depth' });
    }
    expect(getDocument(layerId)).toBe(docBefore);
    expect(getDocument(layerId)!.photoReference!.reliefDepth).toBe(0.2);
  });

  it('setPhotoReferenceReliefDepth rejects a missing document or track with the existing reasons', () => {
    expect(setPhotoReferenceReliefDepth('layer-missing', 0.5))
      .toEqual({ ok: false, reason: 'no-document' });
    registerDocument(makeTrackDocument('layer-no-photo'));
    expect(setPhotoReferenceReliefDepth('layer-no-photo', 0.5))
      .toEqual({ ok: false, reason: 'no-photo-reference' });
  });

  it('setPhotoReferenceReliefDepth same-value write is a no-op (no notify)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;
    const dirty = vi.fn();
    _setEfxPaintMarkDirtyCallback(dirty);
    const versionBefore = efxPaintVersion.value;

    expect(setPhotoReferenceReliefDepth(layerId, 0.2).ok).toBe(true);
    expect(getDocument(layerId)).toBe(docBefore);
    expect(efxPaintVersion.value).toBe(versionBefore);
    expect(dirty).not.toHaveBeenCalled();
  });

  it('setPhotoReferenceHue / Saturation / Contrast / Exposure write only their own field (no undo, no revision bump)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const before = getDocument(layerId)!;
    const revBefore = before.documentRevision;

    const cases: Array<[typeof setPhotoReferenceHue, string, number[]]> = [
      [setPhotoReferenceHue, 'hue', [-180, 30, 180]],
      [setPhotoReferenceSaturation, 'saturation', [-1, -0.4, 1]],
      [setPhotoReferenceContrast, 'contrast', [-1, 0.25, 1]],
      [setPhotoReferenceExposure, 'exposure', [-2, 0.5, 2]],
    ];
    for (const [setter, field, values] of cases) {
      for (const value of values) {
        const current = getDocument(layerId)!;
        const result = setter(layerId, value);
        expect(result.ok).toBe(true);
        expect('descriptor' in result).toBe(false);
        const after = getDocument(layerId)!;
        expect((after.photoReference as unknown as Record<string, unknown>)[field]).toBe(value);
        // Only the named field moved — every other track field is untouched.
        expect({
          ...after.photoReference!,
          [field]: (current.photoReference as unknown as Record<string, unknown>)[field],
        }).toEqual(current.photoReference!);
        expect(after.documentRevision).toBe(current.documentRevision);
        expect(after.photoReference!.revision).toBe(current.photoReference!.revision);
      }
      const last = values[values.length - 1];
      expect((getDocument(layerId)!.photoReference as unknown as Record<string, unknown>)[field]).toBe(last);
    }
    expect(getDocument(layerId)!.documentRevision).toBe(revBefore);
  });

  it('the colour-grade setters reject non-finite or out-of-range values fail-closed', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a']);
    const docBefore = getDocument(layerId)!;

    for (const hue of [-180.1, 180.1, Number.NaN, '30' as never]) {
      expect(setPhotoReferenceHue(layerId, hue)).toEqual({ ok: false, reason: 'invalid-hue' });
    }
    for (const saturation of [-1.1, 1.1, Number.NaN, '0.5' as never]) {
      expect(setPhotoReferenceSaturation(layerId, saturation)).toEqual({ ok: false, reason: 'invalid-saturation' });
    }
    for (const contrast of [-1.1, 1.1, Number.NaN]) {
      expect(setPhotoReferenceContrast(layerId, contrast)).toEqual({ ok: false, reason: 'invalid-contrast' });
    }
    for (const exposure of [-2.1, 2.1, Number.NaN]) {
      expect(setPhotoReferenceExposure(layerId, exposure)).toEqual({ ok: false, reason: 'invalid-exposure' });
    }
    expect(getDocument(layerId)).toBe(docBefore);
    expect(getDocument(layerId)!.photoReference!.hue).toBe(0);
    expect(getDocument(layerId)!.photoReference!.saturation).toBe(0.1);
    expect(getDocument(layerId)!.photoReference!.contrast).toBe(0.1);
    expect(getDocument(layerId)!.photoReference!.exposure).toBe(0);
  });
});

describe('photo reference registry + resolution (50-02 Task 2)', () => {
  beforeEach(() => {
    physicPaintStore.reset();
    reset();
    _setEfxPaintMarkDirtyCallback(() => {});
    _setPhysicPaintMarkDirtyCallback(() => {});
  });

  it('resolves frame N to source frame N, clamped at sequence end (D-15)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0', 'f1', 'f2']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    registerReferenceSourceImage('f1', testWebpBytes('data:f1'));
    registerReferenceSourceImage('f2', testWebpBytes('data:f2'));

    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 0)).toEqual({ ref: 'f0', bytes: testWebpBytes('data:f0'), clamped: false });
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 1)).toEqual({ ref: 'f1', bytes: testWebpBytes('data:f1'), clamped: false });
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 2)).toEqual({ ref: 'f2', bytes: testWebpBytes('data:f2'), clamped: false });
    // frame 3 clamps to the last source frame (sequence end holds)
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 3)).toEqual({ ref: 'f2', bytes: testWebpBytes('data:f2'), clamped: true });

    // a single-image track is a cycle of length 1
    setPhotoReferenceSource(layerId, ['solo']);
    registerReferenceSourceImage('solo', testWebpBytes('data:solo'));
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 0)).toEqual({ ref: 'solo', bytes: testWebpBytes('data:solo'), clamped: false });
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 5)).toEqual({ ref: 'solo', bytes: testWebpBytes('data:solo'), clamped: true });
  });

  it('missing source resolves to null with a :missing revision suffix (D-04)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['present', 'absent']);
    registerReferenceSourceImage('present', testWebpBytes('data:present'));

    // present resolves
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 0)).toEqual({ ref: 'present', bytes: testWebpBytes('data:present'), clamped: false });
    // absent resolves to null (never a placeholder, never silent transparency)
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 1)).toBeNull();

    // the revision term carries a :missing suffix for the absent ref
    const revision = _referenceSourceRevision(getDocument(layerId)!);
    expect(revision).toContain('present:');
    expect(revision).toContain('absent:missing');
  });

  it('_referenceSourceRevision changes on source/dataUrl change, is stable otherwise, and is empty when null', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    // null track → empty term
    expect(_referenceSourceRevision(getDocument(layerId)!)).toBe('');

    setPhotoReferenceSource(layerId, ['a']);
    const empty = _referenceSourceRevision(getDocument(layerId)!);
    expect(empty).toBe('a:missing');

    registerReferenceSourceImage('a', testWebpBytes('data:aaa'));
    const withBytes = _referenceSourceRevision(getDocument(layerId)!);
    expect(withBytes).not.toBe(empty);
    expect(withBytes).toContain('a:');

    // stable when the registry is unchanged
    expect(_referenceSourceRevision(getDocument(layerId)!)).toBe(withBytes);

    // changes when the dataUrl changes
    registerReferenceSourceImage('a', testWebpBytes('data:bbb'));
    expect(_referenceSourceRevision(getDocument(layerId)!)).not.toBe(withBytes);

    // changes when the source ref is replaced
    setPhotoReferenceSource(layerId, ['b']);
    registerReferenceSourceImage('b', testWebpBytes('data:bbb'));
    expect(_referenceSourceRevision(getDocument(layerId)!)).toContain('b:');
  });
});

describe('photo reference exclusion + persistence (50-02 Task 3)', () => {
  beforeEach(() => {
    physicPaintStore.reset();
    reset();
    _setEfxPaintMarkDirtyCallback(() => {});
    _setPhysicPaintMarkDirtyCallback(() => {});
  });

  describe('D-06 exclusion', () => {
    type FlatOp =
      | { type: 'clearRect' }
      | { type: 'save' }
      | { type: 'restore' }
      | { type: 'fillRect'; fillStyle: string; globalAlpha: number; globalCompositeOperation: string }
      | { type: 'drawImage'; source: string; globalAlpha: number; globalCompositeOperation: string };

    class FlatRecordingContext {
      readonly ops: FlatOp[];
      constructor(ops: FlatOp[] = []) { this.ops = ops; }
      fillStyle: string = '#000000';
      globalAlpha = 1;
      globalCompositeOperation = 'source-over';
      private stack: Array<{ fillStyle: string; globalAlpha: number; globalCompositeOperation: string }> = [];
      save(): void { this.ops.push({ type: 'save' }); this.stack.push({ fillStyle: this.fillStyle, globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation }); }
      restore(): void { this.ops.push({ type: 'restore' }); const top = this.stack.pop(); if (!top) return; this.fillStyle = top.fillStyle; this.globalAlpha = top.globalAlpha; this.globalCompositeOperation = top.globalCompositeOperation; }
      clearRect(): void { this.ops.push({ type: 'clearRect' }); }
      fillRect(): void { this.ops.push({ type: 'fillRect', fillStyle: String(this.fillStyle), globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation }); }
      drawImage(source?: unknown, ..._args: number[]): void {
        const sourceLabel = source !== null && typeof source === 'object' && 'src' in source
          ? String((source as { src: unknown }).src)
          : 'canvas';
        this.ops.push({ type: 'drawImage', source: sourceLabel, globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation });
      }
      createPattern(): CanvasPattern { return 'pattern' as unknown as CanvasPattern; }
    }

    class FlatTestCanvas {
      width = 0;
      height = 0;
      constructor(readonly ops: FlatOp[]) {}
      getContext(kind: string): FlatRecordingContext | null { return kind === '2d' ? new FlatRecordingContext(this.ops) : null; }
      toDataURL(): string {
        const log = this.ops.map((op) => {
          switch (op.type) {
            case 'clearRect': return 'clear';
            case 'save': return 'save';
            case 'restore': return 'restore';
            case 'fillRect': return `fill(${op.fillStyle},${op.globalAlpha},${op.globalCompositeOperation})`;
            case 'drawImage': return `draw(${op.source},${op.globalAlpha},${op.globalCompositeOperation})`;
          }
        }).join('|');
        return `data:image/png;base64,${log}`;
      }
    }

    class FlatTestImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      crossOrigin = '';
      width = 4;
      height = 3;
      private currentSrc = '';
      set src(value: string) { this.currentSrc = value; this.onload?.(); }
      get src(): string { return this.currentSrc; }
    }

    /** The decoded ImageBitmap the LRU hands back (no `src` — a real ImageBitmap). */
    class FlatTestBitmap {
      width = 4;
      height = 3;
      close = vi.fn();
    }

    beforeEach(() => {
      _setPhysicPaintCompositorSizeProvider(() => ({ width: 4, height: 3 }));
      decodeWebpFrameMock.mockReset();
      decodeWebpFrameMock.mockResolvedValue({ width: 4, height: 3, rgba: new Uint8Array(4 * 3 * 4) });
      vi.stubGlobal('document', {
        createElement: (tag: string) => (tag === 'canvas' ? new FlatTestCanvas([]) : {}),
      });
      vi.stubGlobal('Image', FlatTestImage);
      vi.stubGlobal('HTMLImageElement', FlatTestImage);
      vi.stubGlobal('HTMLCanvasElement', FlatTestCanvas);
      vi.stubGlobal('ImageData', class {
        constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
      });
      vi.stubGlobal('createImageBitmap', async (_imageData: unknown, _options: unknown) => new FlatTestBitmap());
    });

    afterEach(() => {
      _setPhysicPaintCompositorSizeProvider(null);
      vi.unstubAllGlobals();
    });

    it('getFlattenedFrame output is byte-identical regardless of reference state (D-06)', async () => {
      const layerId = 'layer-photo';
      registerDocument(makeTrackDocument(layerId));
      physicPaintStore.setFrame(layerId, TEST_TRACK_ID, 0, makeFrame(0, 0));

      // Kick off the async decode and flush it so the flattened record resolves.
      physicPaintStore.getFlattenedFrame(layerId, 0);
      await flushDecode();

      const noReference = physicPaintStore.getFlattenedFrame(layerId, 0)!;
      expect(noReference).not.toBeNull();

      setPhotoReferenceSource(layerId, ['ref-a']);
      registerReferenceSourceImage('ref-a', testWebpBytes('data:ref-a'));
      const withReference = physicPaintStore.getFlattenedFrame(layerId, 0)!;
      expect(withReference.renderedFrame.bytes).toBe(noReference.renderedFrame.bytes);

      setPhotoReferenceVisible(layerId, false);
      const hiddenReference = physicPaintStore.getFlattenedFrame(layerId, 0)!;
      expect(hiddenReference.renderedFrame.bytes).toBe(noReference.renderedFrame.bytes);
    });
  });

  it('serialize → hydrate → serialize is idempotent and preserves all track fields (REF-05)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['a', 'b']);
    setPhotoReferenceOpacity(layerId, 0.8);
    setPhotoReferenceVisible(layerId, false);
    setPhotoReferenceTransform(layerId, { x: 1, y: 2, scaleX: 1.5, scaleY: 0.5, rotation: 45 });
    setPhotoReferenceTransformLocked(layerId, false);

    const projected = serializeRuntimeIntoDocument(layerId);
    const photo = projected.photoReference!;
    expect(photo.sourceFrameRefs).toEqual(['a', 'b']);
    expect(photo.opacity).toBe(0.8);
    expect(photo.visibleInStudio).toBe(false);
    expect(photo.transform).toEqual({ x: 1, y: 2, scaleX: 1.5, scaleY: 0.5, rotation: 45 });
    expect(photo.transformLocked).toBe(false);

    hydrateRuntimeFromDocument(projected, new Map([[TEST_TRACK_ID, physicPaintStore.getFrames(layerId, TEST_TRACK_ID)]]));
    const projected2 = serializeRuntimeIntoDocument(layerId);
    expect(projected2.photoReference).toEqual(projected.photoReference);
  });

  it('hydrateReferenceSourceImages registers the reference source images through the library path (REF-05)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0', 'f1']);

    const result = await hydrateReferenceSourceImages(getDocument(layerId)!, {
      resolveAssetUrls: (ref) => [`asset://${ref}`],
      decodeBytes: async (url) => testWebpBytes(url),
      register: registerReferenceSourceImage,
    });

    expect(result.registered).toEqual(['f0', 'f1']);
    expect(result.missing).toEqual([]);
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 0)).toEqual({ ref: 'f0', bytes: testWebpBytes('asset://f0'), clamped: false });
    expect(physicPaintStore.getReferenceSourceFrameVerdict(layerId, 1)).toEqual({ ref: 'f1', bytes: testWebpBytes('asset://f1'), clamped: false });
  });
});
