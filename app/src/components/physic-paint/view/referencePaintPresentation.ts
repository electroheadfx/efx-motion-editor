// ============================================================
//  66-02 Task 1 — the Photo Reference dialog Paint button's
//  ordered availability matrix, kept pure so the dialog leaf
//  stays a render-only shell (rasterKeyPresentation.ts role).
//
//  The reasons are ordered by what the artist can act on first:
//  the source itself, then its decode readiness, then the current
//  cell and its key image, then the overlay's studio visibility and
//  opacity, then playback, engine readiness and the mutation lock.
// ============================================================

import { MUTATION_REASON, READY_REASON } from './rasterKeyPresentation';

export interface ReferencePaintPresentation {
  readonly disabled: boolean;
  readonly reason: string | null;
}

export interface ReferencePaintAvailabilityInput {
  readonly hasSource: boolean;
  readonly sourceMissing: boolean;
  readonly referenceDecodeStatus: ReferenceDecodeStatus;
  readonly cellKind: 'real-key' | 'generated-interpolation' | 'empty';
  readonly keyPixelsAvailable: boolean;
  readonly visibleInStudio: boolean;
  readonly opacityPercent: number;
  readonly isPlaying: boolean;
  readonly readyToApply: boolean;
  readonly mutationLocked: boolean;
}

export type ReferenceDecodeStatus = 'ready' | 'pending' | 'failed';

export const NO_SOURCE_REASON = 'No source imported';
export const SOURCE_MISSING_REASON = 'Source missing';
export const REFERENCE_DECODE_REASON = 'Reference image is still decoding';
export const REFERENCE_DECODE_FAILED_REASON = 'Reference image could not be decoded';
export const NO_KEY_REASON = 'No key at this frame';
export const INTERPOLATED_CELL_REASON = 'Interpolated cell — select a real key';
export const KEY_IMAGE_UNAVAILABLE_REASON = 'Key image not loaded';
export const HIDDEN_REASON = 'Reference hidden in studio';
export const ZERO_OPACITY_REASON = 'Overlay opacity is 0%';
export const PLAYBACK_PAINT_REASON = 'Stop playback before painting a key.';
export const READY_PAINT_REASON = READY_REASON;
export const MUTATION_PAINT_REASON = MUTATION_REASON;

const ENABLED: ReferencePaintPresentation = { disabled: false, reason: null };

function disabledWith(reason: string): ReferencePaintPresentation {
  return { disabled: true, reason };
}

export function resolveReferencePaintPresentation(
  input: ReferencePaintAvailabilityInput,
): ReferencePaintPresentation {
  if (!input.hasSource) return disabledWith(NO_SOURCE_REASON);
  if (input.sourceMissing) return disabledWith(SOURCE_MISSING_REASON);
  if (input.referenceDecodeStatus === 'failed') return disabledWith(REFERENCE_DECODE_FAILED_REASON);
  if (input.referenceDecodeStatus !== 'ready') return disabledWith(REFERENCE_DECODE_REASON);
  if (input.cellKind === 'empty') return disabledWith(NO_KEY_REASON);
  if (input.cellKind === 'generated-interpolation') return disabledWith(INTERPOLATED_CELL_REASON);
  if (!input.keyPixelsAvailable) return disabledWith(KEY_IMAGE_UNAVAILABLE_REASON);
  if (!input.visibleInStudio) return disabledWith(HIDDEN_REASON);
  if (!(input.opacityPercent > 0)) return disabledWith(ZERO_OPACITY_REASON);
  if (input.isPlaying) return disabledWith(PLAYBACK_PAINT_REASON);
  if (!input.readyToApply) return disabledWith(READY_PAINT_REASON);
  if (input.mutationLocked) return disabledWith(MUTATION_PAINT_REASON);
  return ENABLED;
}
