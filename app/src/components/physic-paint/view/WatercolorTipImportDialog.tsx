// ============================================================
//  WatercolorTipImportDialog — the ONE brush-tip import dialog per
//  Studio realm (tip-import-refused).
//
//  Mounted ONCE by PhysicsPaintStudioView; it reads the module
//  store in `watercolorTipImport.ts`, never props, because the import
//  control itself is mounted on every Studio surface. The dialog
//  opens synchronously at import start (the change handler calls
//  beginTipImport), names the picked file, and shows:
//
//    an orange progress bar (25% per completed stage),
//    a message naming the current stage under the bar,
//    the four-step ladder with a marker per step
//    (Reading image -> Decoding image -> Save to library ->
//    Update catalog).
//
//  On refusal the bar stops red at the failing stage, the message
//  names that stage and the elapsed time, and the TRUE error copy is
//  held until dismissed. Success closes it.
//
//  Replaces the old inline red line on every import surface. No
//  standing banner; no signal is written from the render body.
// ============================================================

import {
  TIP_IMPORT_STAGES,
  TIP_IMPORT_STAGE_LABELS,
  closeTipImportProgress,
  tipImportProgress,
  type TipImportProgressState,
  type TipImportStage,
} from './watercolorTipImport';

type StageState = 'done' | 'active' | 'failed' | 'pending';

/** The artist-requested accent (the texture selection orange). */
const PROGRESS_ORANGE = '#f08a24';
const PROGRESS_ERROR = 'var(--color-error-text, #FF6666)';

const STAGE_MARKERS: Record<StageState, string> = {
  done: '✓',
  active: '●',
  failed: '✕',
  pending: '○',
};

const STAGE_MARKER_COLORS: Record<StageState, string> = {
  done: PROGRESS_ORANGE,
  active: PROGRESS_ORANGE,
  failed: PROGRESS_ERROR,
  pending: 'var(--sidebar-text-secondary, #9aa5b1)',
};

const STAGE_LABEL_COLORS: Record<StageState, string> = {
  done: 'var(--sidebar-text-primary, #eceff2)',
  active: 'var(--sidebar-text-primary, #eceff2)',
  failed: PROGRESS_ERROR,
  pending: 'var(--sidebar-text-secondary, #9aa5b1)',
};

function stageState(
  stage: TipImportStage,
  progress: TipImportProgressState,
): StageState {
  const current = TIP_IMPORT_STAGES.indexOf(progress.stage);
  const index = TIP_IMPORT_STAGES.indexOf(stage);
  if (progress.phase === 'failed' && index === current) return 'failed';
  if (index < current) return 'done';
  if (index === current) return 'active';
  return 'pending';
}

/** One step of the four-stage ladder drives one quarter of the bar. */
function progressPercent(progress: TipImportProgressState): number {
  const index = TIP_IMPORT_STAGES.indexOf(progress.stage);
  return Math.round(((index + 1) / TIP_IMPORT_STAGES.length) * 100);
}

function formatSeconds(elapsedMs: number): string {
  return `${(elapsedMs / 1000).toFixed(1)} s`;
}

export function WatercolorTipImportDialog() {
  const progress = tipImportProgress.value;
  if (progress.phase === 'idle') return null;
  const failed = progress.phase === 'failed' && progress.failure !== null;
  const failure = progress.failure;
  const percent = progressPercent(progress);
  const message = failed && failure !== null
    ? `Stopped at ${TIP_IMPORT_STAGE_LABELS[failure.stage]} — after ${formatSeconds(failure.elapsedMs)}`
    : `${TIP_IMPORT_STAGE_LABELS[progress.stage]}…`;
  return (
    <div
      data-testid="watercolor-tip-import-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        data-testid="watercolor-tip-import-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Import brush tip"
        style={{
          width: '320px',
          maxWidth: 'calc(100vw - 32px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '10px',
          border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
          borderRadius: '6px',
          background: 'var(--sidebar-background, #202124)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div
          style={{
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--sidebar-text-secondary, #9aa5b1)',
          }}
        >
          {failed ? 'Import failed' : 'Importing tip'}
        </div>
        <div
          data-testid="watercolor-tip-import-file"
          title={progress.fileName}
          style={{
            fontSize: '11px',
            fontWeight: 600,
            color: 'var(--sidebar-text-primary, #eceff2)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {progress.fileName}
        </div>
        <div
          data-testid="watercolor-tip-import-progress"
          role="progressbar"
          aria-label="Import progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          style={{
            height: '6px',
            borderRadius: '3px',
            background: 'rgba(255, 255, 255, 0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            data-testid="watercolor-tip-import-progress-fill"
            style={{
              width: `${percent}%`,
              height: '100%',
              borderRadius: '3px',
              background: failed ? PROGRESS_ERROR : PROGRESS_ORANGE,
              transition: 'width 160ms ease',
            }}
          />
        </div>
        <div
          data-testid="watercolor-tip-import-message"
          style={{
            fontSize: '11px',
            fontWeight: 600,
            color: failed
              ? PROGRESS_ERROR
              : 'var(--sidebar-text-primary, #eceff2)',
          }}
        >
          {message}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {TIP_IMPORT_STAGES.map((stage) => {
            const state = stageState(stage, progress);
            return (
              <div
                key={stage}
                data-testid={`watercolor-tip-import-stage-${stage}`}
                data-state={state}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '10px',
                    textAlign: 'center',
                    fontSize: '9px',
                    color: STAGE_MARKER_COLORS[state],
                  }}
                >
                  {STAGE_MARKERS[state]}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: state === 'active' || state === 'failed' ? 700 : 500,
                    color: STAGE_LABEL_COLORS[state],
                    opacity: state === 'pending' ? 0.6 : 1,
                  }}
                >
                  {TIP_IMPORT_STAGE_LABELS[stage]}
                </span>
              </div>
            );
          })}
        </div>
        {failed && failure !== null ? (
          <div
            data-testid="watercolor-tip-import-error"
            style={{
              fontSize: '10px',
              fontWeight: 600,
              lineHeight: 1.35,
              color: PROGRESS_ERROR,
            }}
          >
            {failure.copy}
          </div>
        ) : null}
        {failed ? (
          <button
            type="button"
            data-testid="watercolor-tip-import-dismiss"
            class="physics-paint-text-button"
            onClick={() => closeTipImportProgress()}
          >
            Close
          </button>
        ) : null}
      </div>
    </div>
  );
}
