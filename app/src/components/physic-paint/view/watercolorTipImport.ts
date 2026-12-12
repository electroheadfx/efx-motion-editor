// ============================================================
//  watercolorTipImport — the ONE brush-tip import progress surface
//  (tip-import-refused).
//
//  WHY MODULE SCOPE
//    The import control is mounted on every Studio surface (brush
//    library, floating Brush modal, right-panel Brush tab, floating
//    Textures sheet), so the progress dialog must NOT live inside it.
//    This module owns the state; ONE dialog instance per Studio realm
//    renders it (WatercolorTipImportDialog, mounted once by
//    PhysicsPaintStudioView). Module signals, never `useState`.
//
//  TRUTHFUL ATTRIBUTION LAW
//    The package's refusal reason names the failing stage. Every
//    reason has its own copy, and only `unreadable-image` may use
//    IMPORT_TIP_FAILURE_COPY — a decoded image is never reported as
//    unreadable, and a host that did not answer never claims that
//    nothing changed (the write may have landed).
//
//  STAGES (the artist's requested ladder)
//    Reading image -> Decoding image -> Save to library -> Update catalog.
//    The stage recorded with a refusal IS where the import stopped.
//
//  Every setter compares before writing (efx-preact-reactivity rule
//  3); no signal is written from a render body.
// ============================================================

import { signal, type ReadonlySignal } from '@preact/signals';
import {
  IMPORT_TIP_FAILURE_COPY,
  type ImportTipFailureReason,
  type ImportTipRegisterRefusal,
} from '@efxlab/efx-watercolor/brushes';
import type { PhysicPaintBrushImportResult } from '../../../types/physicPaint';

/** The four stages an import passes, in order. */
export type TipImportStage = 'reading' | 'decoding' | 'saving' | 'updating';

/** The stage ladder, in display order. */
export const TIP_IMPORT_STAGES: readonly TipImportStage[] = [
  'reading',
  'decoding',
  'saving',
  'updating',
];

/** The artist-facing label of each stage. */
export const TIP_IMPORT_STAGE_LABELS: Record<TipImportStage, string> = {
  reading: 'Reading image',
  decoding: 'Decoding image',
  saving: 'Save to library',
  updating: 'Update catalog',
};

export type TipImportPhase = 'idle' | 'running' | 'failed';

/** One refusal, held in the dialog until dismissed. */
export interface TipImportFailure {
  readonly reason: ImportTipFailureReason;
  readonly copy: string;
  /** The stage the import had reached when it refused. */
  readonly stage: TipImportStage;
  /** File pick to refusal — the evidence number (fast refusal vs 15 s wait). */
  readonly elapsedMs: number;
}

export interface TipImportProgressState {
  readonly phase: TipImportPhase;
  /** The picked file's name; empty while idle. */
  readonly fileName: string;
  readonly stage: TipImportStage;
  readonly failure: TipImportFailure | null;
}

/**
 * The copy per refusal reason. `unreadable-image` is the ONLY reason that may
 * claim the file is not a readable image; `host-did-not-answer` is the ONLY
 * reason whose outcome is unknown (the write may have landed).
 */
export const IMPORT_TIP_FAILURE_COPY_BY_REASON: Record<ImportTipFailureReason, string> = {
  'too-large': 'Import failed — this file is larger than 64 MB. Nothing changed.',
  'too-many-pixels': 'Import failed — this image declares too many pixels (over 64 MP). Nothing changed.',
  'unreadable-image': IMPORT_TIP_FAILURE_COPY,
  'library-refused': 'Import failed — the image decoded, but the brush library refused to save it. Nothing changed.',
  'host-did-not-answer': 'Import failed — the paint window did not answer in time. The tip may or may not have been saved; check your textures before retrying.',
  'registration-refused': 'Import failed — the brush library refused this tip. Nothing changed.',
};

/** The truthful copy for one refusal reason. */
export function tipImportFailureCopy(reason: ImportTipFailureReason): string {
  return IMPORT_TIP_FAILURE_COPY_BY_REASON[reason];
}

/**
 * Map one bridge answer onto the package's register-port contract: `null`
 * when the answer carries the entry (success), else a NAMED refusal.
 * `timed-out` / `bridge-unavailable` mean the host never answered; every
 * other refusal is the library's own verdict on a decoded image.
 */
export function registerRefusalFor(
  answer: PhysicPaintBrushImportResult,
): ImportTipRegisterRefusal | null {
  if (answer.ok && answer.entry !== undefined) return null;
  if (answer.reason === 'timed-out' || answer.reason === 'bridge-unavailable') {
    return { refusal: 'host-did-not-answer' };
  }
  return { refusal: 'library-refused' };
}

const IDLE_STATE: TipImportProgressState = Object.freeze({
  phase: 'idle',
  fileName: '',
  stage: 'reading',
  failure: null,
});

const progressSignal = signal<TipImportProgressState>(IDLE_STATE);

/** The one import-progress state the dialog renders. */
export const tipImportProgress: ReadonlySignal<TipImportProgressState> = progressSignal;

function sameProgress(a: TipImportProgressState, b: TipImportProgressState): boolean {
  return (
    a.phase === b.phase
    && a.fileName === b.fileName
    && a.stage === b.stage
    && a.failure === b.failure
  );
}

/** Compare-then-write: an identical state writes nothing (rule 3). */
function writeProgress(next: TipImportProgressState): void {
  if (!sameProgress(progressSignal.peek(), next)) {
    progressSignal.value = Object.freeze(next);
  }
}

/**
 * Open the dialog synchronously at import start, naming the file. Always
 * starts at the first stage with no failure.
 */
export function beginTipImport(fileName: string): void {
  writeProgress({ phase: 'running', fileName, stage: 'reading', failure: null });
}

/** Advance the stage; a no-op when not running or already on that stage. */
export function markTipImportStage(stage: TipImportStage): void {
  const current = progressSignal.peek();
  if (current.phase !== 'running' || current.stage === stage) return;
  writeProgress({ ...current, stage });
}

/**
 * Hold the TRUE refusal in the dialog until dismissed. Only a running import
 * can fail: a late duplicate write cannot resurrect a closed dialog.
 */
export function failTipImport(reason: ImportTipFailureReason, elapsedMs: number): void {
  const current = progressSignal.peek();
  if (current.phase !== 'running') return;
  writeProgress({
    phase: 'failed',
    fileName: current.fileName,
    stage: current.stage,
    failure: {
      reason,
      copy: tipImportFailureCopy(reason),
      stage: current.stage,
      elapsedMs,
    },
  });
}

/** Success closes the dialog; dismissing a failure closes it too. Idempotent. */
export function closeTipImportProgress(): void {
  if (progressSignal.peek().phase !== 'idle') progressSignal.value = IDLE_STATE;
}
