// ============================================================
//  66-02 Task 1 — the Photo Reference dialog Paint button's
//  ordered availability matrix, kept pure so the dialog leaf
//  stays a render-only shell (rasterKeyPresentation.ts role).
//
//  STUB SEAM (TDD RED): exports the contract shape and the
//  locked reason constants; the resolver body is implemented in
//  the GREEN commit.
// ============================================================

import { MUTATION_REASON, READY_REASON } from './rasterKeyPresentation';

export interface ReferencePaintPresentation {
  readonly disabled: boolean;
  readonly reason: string | null;
}

export interface ReferencePaintAvailabilityInput {
  readonly hasSource: boolean;
  readonly sourceMissing: boolean;
  readonly cellKind: 'real-key' | 'generated-interpolation' | 'empty';
  readonly keyPixelsAvailable: boolean;
  readonly visibleInStudio: boolean;
  readonly opacityPercent: number;
  readonly isPlaying: boolean;
  readonly readyToApply: boolean;
  readonly mutationLocked: boolean;
}

export const NO_SOURCE_REASON = 'No source imported';
export const SOURCE_MISSING_REASON = 'Source missing';
export const NO_KEY_REASON = 'No key at this frame';
export const INTERPOLATED_CELL_REASON = 'Interpolated cell — select a real key';
export const KEY_IMAGE_UNAVAILABLE_REASON = 'Key image not loaded';
export const HIDDEN_REASON = 'Reference hidden in studio';
export const ZERO_OPACITY_REASON = 'Overlay opacity is 0%';
export const PLAYBACK_PAINT_REASON = 'Stop playback before painting a key.';
export const READY_PAINT_REASON = READY_REASON;
export const MUTATION_PAINT_REASON = MUTATION_REASON;

const ENABLED: ReferencePaintPresentation = { disabled: false, reason: null };

export function resolveReferencePaintPresentation(
  input: ReferencePaintAvailabilityInput,
): ReferencePaintPresentation {
  void input;
  return ENABLED;
}
