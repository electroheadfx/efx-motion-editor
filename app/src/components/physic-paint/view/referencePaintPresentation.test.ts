import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MUTATION_REASON, READY_REASON } from './rasterKeyPresentation';
import {
  HIDDEN_REASON,
  INTERPOLATED_CELL_REASON,
  KEY_IMAGE_UNAVAILABLE_REASON,
  NO_KEY_REASON,
  NO_SOURCE_REASON,
  PLAYBACK_PAINT_REASON,
  REFERENCE_DECODE_FAILED_REASON,
  REFERENCE_DECODE_REASON,
  SOURCE_MISSING_REASON,
  ZERO_OPACITY_REASON,
  resolveReferencePaintPresentation,
  type ReferencePaintAvailabilityInput,
} from './referencePaintPresentation';

const moduleSource = readFileSync(
  fileURLToPath(new URL('./referencePaintPresentation.ts', import.meta.url)),
  'utf8',
);

const VALID: ReferencePaintAvailabilityInput = {
  hasSource: true,
  sourceMissing: false,
  referenceDecodeStatus: 'ready',
  cellKind: 'real-key',
  keyPixelsAvailable: true,
  visibleInStudio: true,
  opacityPercent: 50,
  isPlaying: false,
  readyToApply: true,
  mutationLocked: false,
};

function resolve(overrides: Partial<ReferencePaintAvailabilityInput> = {}) {
  return resolveReferencePaintPresentation({ ...VALID, ...overrides });
}

describe('resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06)', () => {
  it('enables Paint for a valid current real key with a visible non-zero-opacity source outside playback', () => {
    expect(resolve()).toEqual({ disabled: false, reason: null });
    expect(resolve({ opacityPercent: 1 })).toEqual({ disabled: false, reason: null });
    expect(resolve({ opacityPercent: 100 })).toEqual({ disabled: false, reason: null });
  });

  it('disables with No source imported when the reference track has no source', () => {
    expect(resolve({ hasSource: false })).toEqual({ disabled: true, reason: 'No source imported' });
    expect(NO_SOURCE_REASON).toBe('No source imported');
  });

  it('disables with Source missing when the source asset is missing', () => {
    expect(resolve({ sourceMissing: true })).toEqual({ disabled: true, reason: 'Source missing' });
    expect(SOURCE_MISSING_REASON).toBe('Source missing');
  });

  it('disables with Reference image is still decoding while the decode is pending', () => {
    expect(resolve({ referenceDecodeStatus: 'pending' })).toEqual({
      disabled: true,
      reason: 'Reference image is still decoding',
    });
    expect(REFERENCE_DECODE_REASON).toBe('Reference image is still decoding');
  });

  it('disables with Reference image could not be decoded when the decode failed', () => {
    expect(resolve({ referenceDecodeStatus: 'failed' })).toEqual({
      disabled: true,
      reason: 'Reference image could not be decoded',
    });
    expect(REFERENCE_DECODE_FAILED_REASON).toBe('Reference image could not be decoded');
  });

  it('disables with No key at this frame on an empty cell', () => {
    expect(resolve({ cellKind: 'empty' })).toEqual({ disabled: true, reason: 'No key at this frame' });
    expect(NO_KEY_REASON).toBe('No key at this frame');
  });

  it('disables with Interpolated cell — select a real key on a generated/interpolated cell', () => {
    expect(resolve({ cellKind: 'generated-interpolation' })).toEqual({
      disabled: true,
      reason: 'Interpolated cell — select a real key',
    });
    expect(INTERPOLATED_CELL_REASON).toBe('Interpolated cell — select a real key');
  });

  it('disables with Key image not loaded when the current real key has no inline pixels in memory', () => {
    expect(resolve({ keyPixelsAvailable: false })).toEqual({ disabled: true, reason: 'Key image not loaded' });
    expect(KEY_IMAGE_UNAVAILABLE_REASON).toBe('Key image not loaded');
  });

  it('disables with Reference hidden in studio when the reference is hidden', () => {
    expect(resolve({ visibleInStudio: false })).toEqual({ disabled: true, reason: 'Reference hidden in studio' });
    expect(HIDDEN_REASON).toBe('Reference hidden in studio');
  });

  it('disables with Overlay opacity is 0% when the overlay opacity is 0%, negative or NaN', () => {
    expect(resolve({ opacityPercent: 0 })).toEqual({ disabled: true, reason: 'Overlay opacity is 0%' });
    expect(resolve({ opacityPercent: -10 })).toEqual({ disabled: true, reason: 'Overlay opacity is 0%' });
    expect(resolve({ opacityPercent: Number.NaN })).toEqual({ disabled: true, reason: 'Overlay opacity is 0%' });
    expect(ZERO_OPACITY_REASON).toBe('Overlay opacity is 0%');
  });

  it('disables with Stop playback before painting a key. during playback', () => {
    expect(resolve({ isPlaying: true })).toEqual({ disabled: true, reason: 'Stop playback before painting a key.' });
    expect(PLAYBACK_PAINT_REASON).toBe('Stop playback before painting a key.');
  });

  it('disables with The engine is not ready yet. when the engine is not ready', () => {
    expect(resolve({ readyToApply: false })).toEqual({ disabled: true, reason: 'The engine is not ready yet.' });
    expect(READY_REASON).toBe('The engine is not ready yet.');
  });

  it('disables with A timeline edit is in progress. when a mutation is locked', () => {
    expect(resolve({ mutationLocked: true })).toEqual({ disabled: true, reason: 'A timeline edit is in progress.' });
    expect(MUTATION_REASON).toBe('A timeline edit is in progress.');
  });

  it('resolves precedence pairs to the earlier check in the documented order', () => {
    const pairs: Array<[Partial<ReferencePaintAvailabilityInput>, string]> = [
      [{ hasSource: false, referenceDecodeStatus: 'failed' }, 'No source imported'],
      [{ hasSource: false, sourceMissing: true, cellKind: 'empty' }, 'No source imported'],
      [{ hasSource: false, sourceMissing: true, referenceDecodeStatus: 'failed' }, 'No source imported'],
      [{ sourceMissing: true, referenceDecodeStatus: 'failed', cellKind: 'empty' }, 'Source missing'],
      [{ sourceMissing: true, cellKind: 'empty', keyPixelsAvailable: false }, 'Source missing'],
      [{ referenceDecodeStatus: 'failed', cellKind: 'empty', keyPixelsAvailable: false }, 'Reference image could not be decoded'],
      [{ referenceDecodeStatus: 'failed', visibleInStudio: false }, 'Reference image could not be decoded'],
      [{ referenceDecodeStatus: 'pending', cellKind: 'empty', keyPixelsAvailable: false }, 'Reference image is still decoding'],
      [{ referenceDecodeStatus: 'pending', visibleInStudio: false }, 'Reference image is still decoding'],
      [{ cellKind: 'empty', keyPixelsAvailable: false }, 'No key at this frame'],
      [{ cellKind: 'generated-interpolation', keyPixelsAvailable: false, visibleInStudio: false }, 'Interpolated cell — select a real key'],
      [{ keyPixelsAvailable: false, visibleInStudio: false, opacityPercent: 0 }, 'Key image not loaded'],
      [{ visibleInStudio: false, opacityPercent: 0, isPlaying: true }, 'Reference hidden in studio'],
      [{ opacityPercent: 0, isPlaying: true, readyToApply: false }, 'Overlay opacity is 0%'],
      [{ isPlaying: true, readyToApply: false, mutationLocked: true }, 'Stop playback before painting a key.'],
      [{ readyToApply: false, mutationLocked: true }, 'The engine is not ready yet.'],
    ];
    for (const [overrides, expected] of pairs) {
      expect(resolve(overrides), JSON.stringify(overrides)).toEqual({ disabled: true, reason: expected });
    }
  });

  it('imports READY_REASON and MUTATION_REASON from rasterKeyPresentation without duplicating the literals', () => {
    const sharedImport = /import\s*\{[^}]*\}\s*from\s*['"]\.\/rasterKeyPresentation['"]/;
    expect(moduleSource).toMatch(sharedImport);
    expect(moduleSource).toMatch(/import\s*\{[^}]*(READY_REASON[^}]*MUTATION_REASON|MUTATION_REASON[^}]*READY_REASON)[^}]*\}\s*from\s*['"]\.\/rasterKeyPresentation['"]/);
    expect(moduleSource).not.toContain("'The engine is not ready yet.'");
    expect(moduleSource).not.toContain("'A timeline edit is in progress.'");
  });

  it('stays pure: no Preact, signal, document or CSS imports', () => {
    expect(moduleSource).not.toMatch(/from\s+['"]preact/);
    expect(moduleSource).not.toMatch(/@preact\/signals/);
    expect(moduleSource).not.toMatch(/\bdocument\./);
    expect(moduleSource).not.toMatch(/\.css['"]/);
  });
});
