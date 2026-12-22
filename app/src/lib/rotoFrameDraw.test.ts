import { describe, expect, it, vi } from 'vitest';
import { physicPaintStore } from '../stores/physicPaintStore';
import { drawRotoFrameComposite, getMissingRotoFrameSpan, resolveMissingRotoFrameDraw } from './rotoFrameDraw';
// 46-01: runtime state is per-track; tests exercise the document's ACTIVE track.
const TEST_TRACK_ID = 'track-1';

describe('drawRotoFrameComposite', () => {
  it('draws the prepared paper canvas with NO procedural grain (260925-dso: no procedural grain ever)', () => {
    const operations: string[] = [];
    const context = {
      drawImage: (source: { id?: string }, ...args: number[]) => operations.push(`draw:${source.id ?? 'source'}:${args.join(',')}`),
      fillRect: (...args: number[]) => operations.push(`fill:${args.join(',')}`),
      createPattern: () => ({ id: 'pattern' }),
      save: () => operations.push('save'),
      restore: () => operations.push('restore'),
      globalAlpha: 1,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;
    const instruction = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0.65 },
    });

    if (instruction.kind !== 'background-only') throw new Error('expected paper background');
    drawRotoFrameComposite(context, instruction, 20, 10, null, { id: 'prepared-paper' } as unknown as HTMLCanvasElement, null);

    expect(operations).toContain('draw:prepared-paper:0,0,20,10');
    // 260925-iy6: drawDeterministicPaperGrain is DELETED — no procedural dot grid.
    expect(operations.filter((op) => op.startsWith('fill:'))).toEqual([]);
  });

  it('composes persisted paper before transparent paint at authoritative project dimensions', () => {
    const operations: string[] = [];
    const context = {
      drawImage: (source: { id?: string }, ...args: number[]) => operations.push(`draw:${source.id ?? 'source'}:${args.join(',')}`),
      fillRect: () => operations.push('fill'),
      createPattern: () => ({ id: 'pattern' }),
      save: () => operations.push('save'),
      restore: () => operations.push('restore'),
      globalAlpha: 1,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;
    const instruction = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0 },
    });

    if (instruction.kind !== 'background-only') throw new Error('expected paper background');
    drawRotoFrameComposite(context, instruction, 1600, 900, { id: 'paper' } as unknown as CanvasImageSource, null, { id: 'alpha' } as unknown as CanvasImageSource);

    expect(operations).toEqual([
      'save',
      'fill',
      'fill',
      'restore',
      'draw:alpha:0,0,1600,900',
    ]);
  });
});

describe('resolveMissingRotoFrameDraw', () => {
  it('resolves missing transparent Roto frames as playback-only no-op without store mutation', () => {
    const setFrame = vi.spyOn(physicPaintStore, 'setFrame');
    const upsertRealRotoKeyFrame = vi.spyOn(physicPaintStore, 'upsertRealRotoKeyFrame');
    const replaceGeneratedRotoCache = vi.spyOn(physicPaintStore, 'replaceGeneratedRotoCache');

    const result = resolveMissingRotoFrameDraw('phys-layer-1', 24, {
      backgroundState: { mode: 'transparent' },
      realKeyFrames: [12, 36],
    });

    expect(result).toEqual({
      kind: 'transparent',
      span: { kind: 'interior', previousRealKeyFrame: 12, nextRealKeyFrame: 36 },
      materialize: false,
    });
    expect(setFrame).not.toHaveBeenCalled();
    expect(upsertRealRotoKeyFrame).not.toHaveBeenCalled();
    expect(replaceGeneratedRotoCache).not.toHaveBeenCalled();
    expect(physicPaintStore.getRotoCacheFrames('phys-layer-1', TEST_TRACK_ID)).toEqual([]);
  });

  it('resolves persisted paper and canvas grain metadata for missing Roto frames before layer fallback', () => {
    const setFrame = vi.spyOn(physicPaintStore, 'setFrame');

    const result = resolveMissingRotoFrameDraw('phys-layer-1', 26, {
      backgroundState: {
        mode: 'paper',
        metadata: { background: 'canvas2', grainStrength: 0.65 },
      },
      realKeyFrames: [20, 30],
    });

    expect(result).toEqual({
      kind: 'background-only',
      color: '#ebe3d2',
      paperTexture: 'canvas2',
            grainStrength: 0.65,
      span: { kind: 'interior', previousRealKeyFrame: 20, nextRealKeyFrame: 30 },
      materialize: true,
    });
    expect(setFrame).not.toHaveBeenCalled();
    expect(physicPaintStore.getRotoCacheFrames('phys-layer-1', TEST_TRACK_ID)).toEqual([]);
  });

  it('classifies strict interior missing frames as materialization-eligible and edge spans as dynamic', () => {
    expect(getMissingRotoFrameSpan(4, [2, 6])).toEqual({
      kind: 'interior',
      previousRealKeyFrame: 2,
      nextRealKeyFrame: 6,
    });
    expect(resolveMissingRotoFrameDraw('phys-layer-1', 4, {
      backgroundState: { mode: 'color', color: '#ffffff' },
      realKeyFrames: [2, 6],
    })).toEqual({
      kind: 'background-only',
      color: '#ffffff',
      span: { kind: 'interior', previousRealKeyFrame: 2, nextRealKeyFrame: 6 },
      materialize: true,
    });
    expect(resolveMissingRotoFrameDraw('phys-layer-1', 1, {
      backgroundState: { mode: 'color', color: '#ffffff' },
      realKeyFrames: [2, 6],
    })).toEqual({
      kind: 'background-only',
      color: '#ffffff',
      span: { kind: 'leading', nextRealKeyFrame: 2 },
      materialize: false,
    });
    expect(resolveMissingRotoFrameDraw('phys-layer-1', 8, {
      backgroundState: { mode: 'color', color: '#ffffff' },
      realKeyFrames: [2, 6],
    })).toEqual({
      kind: 'background-only',
      color: '#ffffff',
      span: { kind: 'trailing', previousRealKeyFrame: 6 },
      materialize: false,
    });
  });

  // 260923-bcm Task 2 (RED): instruction grainScale drives the paperTexture
  // pattern transform; absent member draws at the default scale (no transform);
  // a hostile instruction scale still draws with a floored tile step.
  it('260923-bcm: applies the instruction grain scale to the paper texture pattern', () => {
    const transforms: unknown[] = [];
    const context = {
      drawImage: () => {},
      fillRect: () => {},
      createPattern: () => ({
        setTransform(matrix: unknown) {
          transforms.push(matrix);
        },
      }),
      save: () => {},
      restore: () => {},
      globalAlpha: 1,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;

    const scaled = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0, grainScale: 2 },
    });
    if (scaled.kind !== 'background-only') throw new Error('expected paper background');
    expect(scaled.grainScale).toBe(2);
    drawRotoFrameComposite(context, scaled, 20, 10, { id: 'tex' } as unknown as CanvasImageSource, null, null);
    expect(transforms).toEqual([{ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }]);
  });

  it('260923-bcm: defaults the draw scale to 1 when the instruction omits grainScale', () => {
    const transforms: unknown[] = [];
    const operations: string[] = [];
    const context = {
      drawImage: (_source: unknown, ...args: number[]) => operations.push(`draw:${args.join(',')}`),
      fillRect: (...args: number[]) => operations.push(`fill:${args.join(',')}`),
      createPattern: () => ({
        setTransform(matrix: unknown) {
          transforms.push(matrix);
        },
      }),
      save: () => operations.push('save'),
      restore: () => operations.push('restore'),
      globalAlpha: 1,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;

    const instruction = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0 },
    });
    if (instruction.kind !== 'background-only') throw new Error('expected paper background');
    expect(instruction.grainScale).toBeUndefined();
    drawRotoFrameComposite(context, instruction, 20, 10, { id: 'tex' } as unknown as CanvasImageSource, null, null);
    expect(transforms).toEqual([]);
    expect(operations).toContain('fill:0,0,20,10');
  });

  it('260923-bcm: a malformed instruction grain scale still draws (T-260923-01)', () => {
    const operations: string[] = [];
    const context = {
      drawImage: () => operations.push('draw'),
      fillRect: (...args: number[]) => operations.push(`fill:${args.join(',')}`),
      createPattern: () => null,
      save: () => {},
      restore: () => {},
      globalAlpha: 1,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;

    for (const grainScale of [0, -1, Number.NaN]) {
      const instruction = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
        mode: 'paper',
        metadata: { background: 'canvas2', grainStrength: 0, grainScale },
      });
      if (instruction.kind !== 'background-only') throw new Error('expected paper background');
      drawRotoFrameComposite(context, instruction, 20, 10, { id: 'tex' } as unknown as CanvasImageSource, null, null);
    }
    expect(operations.filter((op) => op.startsWith('fill')).length).toBeGreaterThan(0);
  });

  // quick 261222-tgt: the paper emboss rides the background-only instruction
  // pass-through — present only when the metadata carries it.
  it('261222-tgt: passes the paper emboss through to the background-only instruction', () => {
    const withEmboss = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0.4, paperEmboss: 1.5 },
    });
    if (withEmboss.kind !== 'background-only') throw new Error('expected paper background');
    expect(withEmboss.paperEmboss).toBe(1.5);

    const absent = resolveMissingRotoFrameDraw('phys-layer-1', 12, {
      mode: 'paper',
      metadata: { background: 'canvas2', grainStrength: 0.4 },
    });
    if (absent.kind !== 'background-only') throw new Error('expected paper background');
    expect(absent.paperEmboss).toBeUndefined();
  });

  it('keeps leading and trailing background-only frames dynamic and non-materializable', () => {
    const leading = resolveMissingRotoFrameDraw('phys-layer-1', 1, {
      backgroundState: {
        mode: 'paper',
        metadata: { background: 'canvas1', grainStrength: 0.4 },
      },
      realKeyFrames: [2, 6],
    });
    const trailing = resolveMissingRotoFrameDraw('phys-layer-1', 8, {
      backgroundState: {
        mode: 'paper',
        metadata: { background: 'canvas1', grainStrength: 0.4 },
      },
      realKeyFrames: [2, 6],
    });

    expect(leading).toMatchObject({
      kind: 'background-only',
      color: '#f4efe3',
      span: { kind: 'leading', nextRealKeyFrame: 2 },
      materialize: false,
    });
    expect(trailing).toMatchObject({
      kind: 'background-only',
      color: '#f4efe3',
      span: { kind: 'trailing', previousRealKeyFrame: 6 },
      materialize: false,
    });
  });
});
