import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren, CSSProperties } from 'preact';
import { AudioWaveform, Trash2, Volume2, VolumeX, X } from 'lucide-preact';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import { GAIN_DB_MAX, GAIN_DB_MIN, formatAudioMaxTime, framesToSeconds, secondsToFrames } from '../../../lib/audioGain';
import { resolveSlipTotalFrames, slipOffsetBoundsSeconds } from '../../../lib/slipOffsetBounds';
import { audioPeaksCache } from '../../../lib/audioPeaksCache';
import { audioWaveformGain, setAudioWaveformGain } from '../../../lib/audioWaveformGain';
import type { PhysicsPaintAudioController, SoundFadeCurve } from './physicsPaintAudioController';
import { isPhysicsPaintShortcutTarget } from './physicsPaintStudioKeyboard';
import { rightCanvasCenterSeatOffset } from './floatingDialogSeat';

/**
 * 52.5-01b — the floating `Document sound` dialog (D-05 single control
 * surface), re-flowed to the locked mock SPECS/modal-audio-new by 261009-6ee.
 * Pattern: `PhysicsPaintPhotoReferenceDialog` / Play Script floating
 * dialog — NO backdrop, NO Tab trap, Escape closes, close button, focus
 * captured on open and restored to the launcher on close, header drag
 * repositions (photo-ref precedent). Width 340px (mock-locked).
 *
 * Copywriting Contract (52.5-UI-SPEC — verbatim, never interpolated, defined
 * here because this component renders it):
 *
 *   `Document sound` · `Import sound` · `Replace…` · `No sound yet` ·
 *   `Import a dialogue or foley clip for this animation — WAV, MP3, AAC, or FLAC.` ·
 *   `Reading audio…` · `Remove` → `Confirm remove?` ·
 *   `Remove sound? Position, trims, gain, and fades are discarded from this document.` ·
 *   `Couldn't read this audio file. Use WAV, MP3, AAC, or FLAC, or replace the clip.` ·
 *   `Sound file is missing from the project. Replace it to restore the clip.` ·
 *   `Position` (frames) · `Gain` (dB -20..+20) · `Fade in` ·
 *   `Fade out` (frames; curves `linear`, `exponential`, `logarithmic`) ·
 *   `Trim in` · `Trim out` (seconds) · `TIMING` · `SOUND` · `On` / `Off`
 *
 * Field order top-to-bottom is a verbatim contract (SPECS/modal-audio-new,
 * locked by 261009-6ee): the modal edits ONLY the selected clip — the clip
 * LIST lives in the sidebar Audio tab:
 *   1. header: AudioWaveform 15px + `Document sound` + close X (title + close
 *      ONLY — this modal carries no preview button) with the `On`/`Off` pill
 *      before the X (the modal's single audio switch)
 *   2. `FILE` section header (rule + label + rule, same design as TIMING and
 *      SOUND) ABOVE the file row (filename chip + `Replace…` + an
 *      icon-only Remove) OR the empty-state block (`No sound yet` / body /
 *      `Import sound`, zero clips) OR the error copy
 *   11. Remove confirmation is a MODAL with Cancel / Remove (never inline);
 *       it is opened by the file row's Remove icon
 *   3. `TIMING` section header (uppercase micro-label + 1px rule)
 *   4. `Position` (frames) — SliderStepper step 1, integer >= 0, no upper
 *      clamp (commitStartFrame)
 *   5. `Trim in` (s) — SliderStepper (commitInFrame via secondsToFrames,
 *      1-frame minimum span); shares one row as TWO COLUMNS with 6
 *   6. `Trim out` (s) — SliderStepper (commitOutFrame via secondsToFrames,
 *      1-frame minimum span)
 *   7. `SOUND` section header
 *   8. `Gain` — SliderStepper step 1, dB -20..+20 (commitGain; the dB unit is
 *      the label)
 *   9. `Fade in` (frames) — SliderStepper step 1 min 0, curve select on a second
 *      row under the bar (commitFadeIn)
 *   10. `Fade out` (frames) — same row shape as Fade in (commitFadeOut)
 *
 * 261009-6ee one-switch deviation (locked): the mock's header preview button
 * is dropped — the footer enabled pill is this modal's ONLY audio switch. The
 * main-app-audio preview surface lives on the Studio strip's Audio Preview
 * toggle; its copy constants moved to efxPaintAudioPreviewStore.ts.
 *
 * The component is a thin render shell over the signals-only
 * `physicsPaintAudioController` (accepted canonical state only; no useState,
 * no render-body signal writes). The controller INSTANCE is built by
 * PhysicsPaintStudio and passed in — the gallery Confirm flow lives in the
 * Studio and must drive the SAME signal instance the modal renders
 * (beginReading → decode → applyImportedSource → endReading). Import/Replace
 * raise `onImportRequest` — PhysicsPaintStudio opens the SHARED
 * BackgroundAssetPickerView with kind 'audio' (D-02/D-03 — this modal never
 * talks to a file dialog itself). Toggles gate audio only: they never touch
 * the stain, the bar, or pixels.
 */

/* ----------------------------------------------------------------------------
 * Copywriting Contract (52.5-UI-SPEC — verbatim, never interpolated).
 * ------------------------------------------------------------------------- */

export const AUDIO_MODAL_TITLE = 'Document sound';
export const AUDIO_EMPTY_HEADING = 'No sound yet';
export const AUDIO_EMPTY_BODY = 'Import a dialogue or foley clip for this animation — WAV, MP3, AAC, or FLAC.';
export const AUDIO_IMPORT_CTA = 'Import sound';
export const AUDIO_REPLACE_CTA = 'Replace…';
export const AUDIO_LOADING = 'Reading audio…';
export const AUDIO_REMOVE = 'Remove';
export const AUDIO_REMOVE_ARMED = 'Confirm remove?';
export const AUDIO_REMOVE_CONFIRM_COPY = 'Remove sound? Position, trims, gain, and fades are discarded from this document.';
export const AUDIO_REMOVE_CANCEL = 'Cancel';
export const AUDIO_ERROR_DECODE = "Couldn't read this audio file. Use WAV, MP3, AAC, or FLAC, or replace the clip.";
export const AUDIO_ERROR_MISSING = 'Sound file is missing from the project. Replace it to restore the clip.';
export const AUDIO_RELINK_CTA = 'Relink';
export const AUDIO_POSITION_LABEL = 'Position';
export const AUDIO_OFFSET_LABEL = 'Offset (s)';
export const AUDIO_GAIN_LABEL = 'Gain';
export const AUDIO_FADE_IN_LABEL = 'Fade in';
export const AUDIO_FADE_OUT_LABEL = 'Fade out';
export const AUDIO_IN_LABEL = 'Trim in';
export const AUDIO_OUT_LABEL = 'Trim out';
export const AUDIO_FIT_TO_VIEW = 'Fit to view';
export const AUDIO_WAVEFORM_GAIN_ARIA = 'Waveform gain';
export const AUDIO_WAVEFORM_GAIN_LEVELS = [1, 2, 3, 4] as const;
export const AUDIO_SECTION_FILE = 'FILE';
export const AUDIO_SECTION_TIMING = 'TIMING';
export const AUDIO_SECTION_SOUND = 'SOUND';
export const AUDIO_ENABLE_ON = 'On';
export const AUDIO_ENABLE_OFF = 'Off';

const FADE_CURVE_OPTIONS: readonly SoundFadeCurve[] = ['linear', 'exponential', 'logarithmic'];

/** The floating card's last dragged offset for THIS Studio session. Closing/
 *  reopening — or unmounting while the source picker steps aside — reopens the
 *  card where the user last left it. null = never dragged: the first open
 *  seats the card right inside the canvas region, beside the canvas action
 *  stack, and vertically centred in the canvas region — the SAME shared
 *  `rightCanvasCenterSeatOffset` law as the Photo Reference dialog (quick
 *  261230-fe1). */
let rememberedAudioOffset: { x: number; y: number } | null = null;

// quick 261231-lng — the shared rack chunk law (SPEC §5): 2..4 sliders per row
// sit as rack-knob cells with the leftover slots as invisible spacers; a lone
// slider takes the full-width LED ladder row.
const RACK_ROW_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '6px',
  alignItems: 'stretch',
};

const RACK_CELL_STYLE: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
};

const RACK_SPACER_STYLE: CSSProperties = { flex: '1 1 0', minWidth: 0 };

interface AudioRackEntry {
  key: string;
  render: (theme: SliderTheme) => ComponentChildren;
}

function renderAudioRackRows(entries: ReadonlyArray<AudioRackEntry>): ComponentChildren {
  return rackRows(entries).map((chunk) => {
    const theme = rackRowTheme(chunk.length);
    if (chunk.length === 1) {
      return (
        <div key={chunk[0]!.key} class="physics-paint-audio-rack-row">
          {chunk[0]!.render(theme)}
        </div>
      );
    }
    return (
      <div key={chunk[0]!.key} class="physics-paint-audio-rack-row" style={RACK_ROW_STYLE}>
        {chunk.map((entry) => (
          <div key={entry.key} class="aquarelle-param-cell" style={RACK_CELL_STYLE}>
            {entry.render(theme)}
          </div>
        ))}
        {Array.from({ length: rackSpacerCount(chunk.length) }, (_, index) => (
          <div
            key={`spacer-${index}`}
            class="aquarelle-param-spacer"
            style={RACK_SPACER_STYLE}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  });
}

export interface PhysicsPaintAudioModalViewProps {
  /** Dialog visibility (owned by the Studio — set from the strip launcher). */
  open: boolean;
  /**
   * The Studio-built controller instance — the modal renders ONLY its
   * accepted state (no useState, no render-body signal writes).
   */
  controller: PhysicsPaintAudioController;
  /** Close intent (Escape, header X). */
  onClose: () => void;
  /**
   * Import/Replace intent — opens the shared gallery with kind 'audio'.
   * `append` (Import) always adds a fresh clip; `replace` (Replace…) swaps the
   * SELECTED clip's source (261008-ig1 Task 2 — D-01/D-02).
   */
  onImportRequest: (mode: 'append' | 'replace') => void;
}

export function PhysicsPaintAudioModalView({
  open,
  controller,
  onClose,
  onImportRequest,
}: PhysicsPaintAudioModalViewProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ pointerX: number; pointerY: number; baseX: number; baseY: number } | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>(rememberedAudioOffset ?? { x: 0, y: 0 });
  const draggingRef = useRef(false);
  const previousActiveElement = useRef<Element | null>(null);
  const previousOpen = useRef(false);

  // quick 261230-fe1: position before paint — the first open seats the card
  // beside the canvas action stack, vertically centred in the canvas region
  // (the shared `rightCanvasCenterSeatOffset` law); every later open
  // re-applies the remembered session offset (the drag offset survives close,
  // mirroring the Photo Reference dialog's position memory).
  useLayoutEffect(() => {
    if (!open) return undefined;
    const surface = surfaceRef.current;
    if (!surface) return undefined;
    if (rememberedAudioOffset === null) {
      rememberedAudioOffset = rightCanvasCenterSeatOffset(surface);
      if (rememberedAudioOffset) dragOffsetRef.current = rememberedAudioOffset;
    }
    if (rememberedAudioOffset) {
      surface.style.transform = `translate(${dragOffsetRef.current.x}px, ${dragOffsetRef.current.y}px)`;
    }
    return undefined;
  }, [open]);

  // Focus follows the visible dialog state: on open capture the opening
  // element and focus the dialog; on close restore focus to it (photo-ref /
  // Play Script pattern — restore lands on the timeline launcher).
  useEffect(() => {
    if (open) {
      if (!previousOpen.current) previousActiveElement.current = document.activeElement;
      previousOpen.current = true;
      const timer = window.setTimeout(() => surfaceRef.current?.focus?.(), 0);
      return () => window.clearTimeout(timer);
    }
    if (previousOpen.current && previousActiveElement.current instanceof HTMLElement) {
      previousActiveElement.current.focus?.();
    }
    previousOpen.current = false;
    return undefined;
  }, [open]);

  const handleClose = () => {
    draggingRef.current = false;
    dragStart.current = null;
    onClose();
  };

  const onHeaderPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    // The header now hosts the On/Off pill and the close X — never start a
    // drag from a control, or the click is retargeted by pointer capture.
    if ((event.target as HTMLElement | null)?.closest?.('button')) return;
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      baseX: dragOffsetRef.current.x,
      baseY: dragOffsetRef.current.y,
    };
    draggingRef.current = true;
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onHeaderPointerMove = (event: PointerEvent) => {
    const start = dragStart.current;
    if (!start || !draggingRef.current) return;
    const nextX = start.baseX + (event.clientX - start.pointerX);
    const nextY = start.baseY + (event.clientY - start.pointerY);
    dragOffsetRef.current = { x: nextX, y: nextY };
    rememberedAudioOffset = dragOffsetRef.current;
    const surface = surfaceRef.current;
    if (surface) surface.style.transform = `translate(${nextX}px, ${nextY}px)`;
  };

  const endHeaderDrag = () => {
    dragStart.current = null;
    draggingRef.current = false;
  };

  if (!open) return null;

  const {
    audios,
    sound, filename, missing, busy, decodeError, previewGain, removeArmed,
    commitGain, commitFadeIn, commitFadeOut,
    commitFadeInCurve, commitFadeOutCurve, commitInFrame, commitOutFrame, commitStartFrame, commitSlipOffset,
    commitFitToView,
    toggleEnabled, requestRemove, confirmRemove, removeSelected, disarmRemove,
  } = controller;

  const errorText = decodeError ? AUDIO_ERROR_DECODE : missing ? AUDIO_ERROR_MISSING : null;
  const controlsDisabled = busy;
  const waveformGain = audioWaveformGain.value;

  /** Any other action reverts the armed Remove (two-step confirm law). */
  const withDisarm = (action: () => void) => () => {
    disarmRemove();
    action();
  };

  return (
    <div
      class="physics-paint-photo-reference-dialog physics-paint-audio-dialog"
      role="dialog"
      aria-labelledby="physics-audio-modal-title"
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          // The confirmation modal takes Escape first — cancel, never close-all.
          if (removeArmed) {
            disarmRemove();
            return;
          }
          handleClose();
          return;
        }
        // While the confirmation modal is open it owns the decision: the
        // one-shot keyboard delete must not bypass it.
        if (removeArmed) return;
        // 261008-ryq: the modal-open path of the one-shot keyboard delete
        // (stopPropagation above keeps the global dispatcher out of the
        // dialog). Same gates as the dispatcher: plain key, no modifiers, no
        // repeat, and never while typing in a stepper/select field.
        if (
          (event.key === 'Backspace' || event.key === 'Delete')
          && !event.repeat
          && !event.metaKey
          && !event.ctrlKey
          && !event.altKey
          && !event.shiftKey
          && isPhysicsPaintShortcutTarget(event.target)
        ) {
          event.preventDefault();
          removeSelected();
        }
      }}
    >
      <div
        ref={surfaceRef}
        class="physics-paint-photo-reference-surface physics-paint-audio-surface"
        style={{ width: '340px', transform: `translate(${dragOffsetRef.current.x}px, ${dragOffsetRef.current.y}px)` }}
        tabIndex={-1}
      >
        {/* 1. Header */}
        <div
          class="physics-paint-photo-reference-header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={endHeaderDrag}
          onPointerCancel={endHeaderDrag}
        >
          <AudioWaveform size={15} class="physics-paint-photo-reference-header-icon" aria-hidden="true" />
          <strong id="physics-audio-modal-title">{AUDIO_MODAL_TITLE}</strong>
          <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
          {/* 261009-6ee one-switch deviation: NO preview button here. This pill
              is the modal's ONLY audio switch (moved into the header beside the
              close X — UAT); the main-app-audio preview lives on the Studio
              strip's Audio Preview toggle. */}
          {sound !== null ? (
            <button
              type="button"
              class="physics-paint-photo-reference-toggle physics-paint-audio-toggle"
              aria-label="Document sound on/off"
              aria-pressed={sound.enabled}
              aria-disabled={controlsDisabled}
              disabled={controlsDisabled}
              data-testid="audio-modal-enabled"
              // The header is the drag handle: its pointerdown captures the
              // pointer and calls preventDefault, which suppresses this button's
              // click. Stop the press here so the toggle stays clickable.
              onPointerDown={(event) => event.stopPropagation()}
              onClick={toggleEnabled}
            >
              {sound.enabled ? <Volume2 size={12} aria-hidden="true" /> : <VolumeX size={12} aria-hidden="true" />}
              <span>{sound.enabled ? AUDIO_ENABLE_ON : AUDIO_ENABLE_OFF}</span>
            </button>
          ) : null}
          <button
            type="button"
            class="physics-paint-photo-reference-close"
            aria-label="Close"
            title="Close"
            // The header is the drag handle: its pointerdown captures the
            // pointer and calls preventDefault, which suppresses this button's
            // click. Stop the press here so Close stays clickable.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={handleClose}
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>

        <div class="physics-paint-photo-reference-content">
          {audios.length === 0 ? (
            /* 2a. Empty state — the only content block when no clip exists
               (E1 partial); a failed fresh import surfaces its error copy
               above it (E1/E10 error rows). */
            <div class="physics-paint-audio-empty" data-testid="audio-modal-empty">
              {errorText ? (
                <p class="physics-paint-audio-error" role="alert" data-testid="audio-modal-error">
                  {errorText}
                </p>
              ) : null}
              <div class="physics-paint-photo-reference-label">{AUDIO_EMPTY_HEADING}</div>
              <p class="physics-paint-audio-empty-body">{AUDIO_EMPTY_BODY}</p>
              <button
                type="button"
                class="physics-paint-photo-reference-import"
                onClick={withDisarm(() => onImportRequest('append'))}
                disabled={controlsDisabled}
              >
                <AudioWaveform size={13} aria-hidden="true" />
                <span>{busy ? AUDIO_LOADING : AUDIO_IMPORT_CTA}</span>
              </button>
            </div>
          ) : (
            <>
              {sound !== null ? (
            <>
              {/* 2b. File row — `FILE` section header (rule + label + rule, the
                  TIMING/SOUND design) above the row; the row is the filename
                  chip (flex 1) + Replace… */}
              <RuleSectionHeader text={AUDIO_SECTION_FILE} />
              <div class="physics-paint-audio-file-row">
                <span class="physics-paint-photo-reference-chip" title={filename ?? undefined}>
                  <span class="physics-paint-audio-filename">{filename}</span>
                </span>
                <button
                  type="button"
                  class="physics-paint-photo-reference-import"
                  onClick={withDisarm(() => onImportRequest('replace'))}
                  disabled={controlsDisabled}
                >
                  <span>{busy ? AUDIO_LOADING : AUDIO_REPLACE_CTA}</span>
                </button>
                {/* Icon-only Remove beside Replace (UAT) — opens the confirmation
                    modal, never an inline confirm. */}
                <button
                  type="button"
                  class={`physics-paint-photo-reference-remove physics-paint-audio-remove-icon${removeArmed ? ' physics-paint-audio-remove-armed' : ''}`}
                  aria-label={removeArmed ? AUDIO_REMOVE_ARMED : AUDIO_REMOVE}
                  title={AUDIO_REMOVE}
                  aria-pressed={removeArmed}
                  disabled={controlsDisabled}
                  onClick={requestRemove}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
              {(() => {
                const fps = controller.getFps();
                // Prefer the persisted sourceFrames; peaks-cache is secondary only
                // (261010-ht0 F4) — the trim-out fallback is gone.
                const sourceFrames = resolveSlipTotalFrames(
                  sound.sourceFrames,
                  audioPeaksCache.getSourceFrames(sound.sourceId),
                ) ?? sound.outFrame;
                const sourceSeconds = sourceFrames / Math.max(1, fps);
                return (
                  <div
                    data-testid="audio-max-time"
                    class="physics-paint-audio-max-time"
                    style={{fontSize: '10px', opacity: 0.75, marginTop: '4px'}}
                  >
                    {formatAudioMaxTime(sourceSeconds, sourceFrames)}
                  </div>
                );
              })()}
              {errorText ? (
                <p class="physics-paint-audio-error" role="alert" data-testid="audio-modal-error">
                  {errorText}
                </p>
              ) : null}

              {/* 3. TIMING section header — centered title between two rules */}
              <RuleSectionHeader text={AUDIO_SECTION_TIMING} />

              {/* quick 261231-lng — TIMING sliders share the rack chunk law
                  (SPEC §5): Position, Offset (s), Trim in (s) and Trim out (s)
                  sit in ONE row of four rack-knob cells. */}
              {(() => {
                const fps = controller.getFps();
                // 261010 UAT: resolveSlipTotalFrames skips 0/NaN holes on the
                // persisted field and falls back to the peaks cache. No
                // outFrame fallback here — that collapsed the bounds to a point
                // and froze the slider at 0. Unknown source length → [0, 0].
                const slipSourceFrames = resolveSlipTotalFrames(
                  sound.sourceFrames,
                  audioPeaksCache.getSourceFrames(sound.sourceId),
                ) ?? 0;
                const slipBounds = slipOffsetBoundsSeconds(
                  { inFrame: sound.inFrame, outFrame: sound.outFrame, totalFramesInFile: slipSourceFrames },
                  fps,
                );
                // Prefer the persisted sourceFrames; peaks-cache is secondary only
                // (261010-ht0 F4) — the trim-out fallback is gone.
                const sourceFrames = resolveSlipTotalFrames(
                  sound.sourceFrames,
                  audioPeaksCache.getSourceFrames(sound.sourceId),
                ) ?? sound.outFrame;
                // Audible window is [in+slip, out+slip]; it must stay inside the
                // file. Out max therefore SHRINKS as slip moves toward the file
                // end, and In min rises when slip is positive. Otherwise a
                // max-left Offset still let Out run past the last sample.
                const inMinFrames = Math.max(0, -sound.slipOffset);
                const outMaxFrames = Math.max(sound.outFrame, sourceFrames - sound.slipOffset, 1);
                const timingEntries: AudioRackEntry[] = [
                  {
                    key: 'position',
                    render: (theme) => (
                      <>
                        {/* 4. Position (frames) — band placement; per-step commit, integer >= 0, no upper clamp */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_POSITION_LABEL} (frames)`}
                          value={sound.startFrame}
                          step={1}
                          min={0}
                          sliderMax={Math.max(sound.outFrame, sound.startFrame, 1)}
                          onChange={(value) => commitStartFrame(value)}
                          ariaLabel={AUDIO_POSITION_LABEL}
                          disabled={controlsDisabled}
                          ariaDisabled={controlsDisabled}
                        />
                      </>
                    ),
                  },
                  {
                    key: 'offset',
                    render: (theme) => (
                      <>
                        {/* 4b. Offset (s) — content slip inside the in/out window (261010-en9 R6).
                             Same sign + bounds as the editor: UI positive = earlier source. */}
                        <SliderStepper
                          theme={theme}
                          label={AUDIO_OFFSET_LABEL}
                          value={framesToSeconds(-sound.slipOffset, fps)}
                          step={0.1}
                          min={slipBounds.min}
                          max={slipBounds.max}
                          sliderMin={slipBounds.min}
                          sliderMax={slipBounds.max}
                          precision={1}
                          onChange={(value) => commitSlipOffset(-secondsToFrames(value, fps))}
                          ariaLabel="Offset seconds"
                          disabled={controlsDisabled}
                          ariaDisabled={controlsDisabled}
                        />
                      </>
                    ),
                  },
                  // Trim in/out share one row as two columns (UAT) — audio seconds.
                  // quick 261231-lng: the rack chunk law keeps the whole TIMING
                  // group in one row, so the pair become rack-knob cells.
                  {
                    key: 'trimIn',
                    render: (theme) => (
                      <>
                        {/* 5. Trim in (s) — source trim start; 1-frame minimum span
                            preserved in frame space on commit. */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_IN_LABEL} (s)`}
                          value={framesToSeconds(sound.inFrame, fps)}
                          step={0.1}
                          min={framesToSeconds(inMinFrames, fps)}
                          max={framesToSeconds(sound.outFrame - 1, fps)}
                          sliderMin={framesToSeconds(inMinFrames, fps)}
                          sliderMax={framesToSeconds(Math.max(sound.outFrame - 1, inMinFrames), fps)}
                          precision={1}
                          onChange={(value) => commitInFrame(secondsToFrames(value, fps))}
                          ariaLabel="In seconds"
                        />
                      </>
                    ),
                  },
                  {
                    key: 'trimOut',
                    render: (theme) => (
                      <>
                        {/* 6. Trim out (s) — source trim end; 1-frame minimum span
                            (min = in + 1 frames). sliderMax is the available audio
                            given the current Offset, not the raw file length. */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_OUT_LABEL} (s)`}
                          value={framesToSeconds(sound.outFrame, fps)}
                          step={0.1}
                          min={framesToSeconds(sound.inFrame + 1, fps)}
                          max={framesToSeconds(outMaxFrames, fps)}
                          sliderMin={framesToSeconds(sound.inFrame + 1, fps)}
                          sliderMax={framesToSeconds(outMaxFrames, fps)}
                          precision={1}
                          onChange={(value) => commitOutFrame(secondsToFrames(value, fps))}
                          ariaLabel="Out seconds"
                        />
                      </>
                    ),
                  },
                ];
                return <>{renderAudioRackRows(timingEntries)}</>;
              })()}

              {/* 6b. Fit to view + waveform gain x1..x4 (261010-ht0 F5 / UAT
                   visual gain). Fit snaps In/Out to the visible timeline view;
                   the gain buttons amplify the DRAWN peaks only (never audible). */}
              <div class="physics-paint-audio-row">
                <button
                  type="button"
                  class="physics-paint-audio-fit"
                  onClick={() => commitFitToView()}
                  disabled={controlsDisabled}
                  aria-disabled={controlsDisabled}
                >
                  {AUDIO_FIT_TO_VIEW}
                </button>
                <div class="physics-paint-audio-wave-gain" role="group" aria-label={AUDIO_WAVEFORM_GAIN_ARIA}>
                  {AUDIO_WAVEFORM_GAIN_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      class={`physics-paint-audio-wave-gain-btn${waveformGain === level ? ' is-active' : ''}`}
                      onClick={() => setAudioWaveformGain(level)}
                      aria-pressed={waveformGain === level}
                    >
                      x{level}
                    </button>
                  ))}
                </div>
              </div>

              {/* 7. SOUND section header — centered title between two rules */}
              <RuleSectionHeader text={AUDIO_SECTION_SOUND} />

              {/* quick 261231-lng — SOUND sliders share the rack chunk law:
                  Gain, Fade in and Fade out sit in ONE row of three rack-knob
                  cells (the fourth slot is a spacer); the fade curve selects
                  stay in each stepper's below slot. */}
              {(() => {
                const soundEntries: AudioRackEntry[] = [
                  {
                    key: 'gain',
                    render: (theme) => (
                      <>
                        {/* 8. Gain — step 1, dB -20..+20 (per-step commit); the dB unit
                            is the label (261010-bkv). */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_GAIN_LABEL} (dB)`}
                          value={previewGain}
                          step={1}
                          min={GAIN_DB_MIN}
                          max={GAIN_DB_MAX}
                          onChange={(value) => commitGain(value)}
                          ariaLabel={AUDIO_GAIN_LABEL}
                          disabled={controlsDisabled}
                          ariaDisabled={controlsDisabled}
                        />
                      </>
                    ),
                  },
                  {
                    key: 'fadeIn',
                    render: (theme) => (
                      <>
                        {/* 9. Fade in (frames) — curve select under the bar. Values are
                            FRAMES (the model field is fadeInFrames); the unit is in the
                            label so it never reads as seconds. Integer >= 0, no 99 cap. */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_FADE_IN_LABEL} (frames)`}
                          value={sound.fadeInFrames}
                          step={1}
                          min={0}
                          sliderMax={Math.max(sound.fadeInFrames, sound.outFrame - sound.inFrame, 1)}
                          onChange={(value) => commitFadeIn(value)}
                          ariaLabel="Fade in frames"
                          below={
                            <select
                              aria-label={`${AUDIO_FADE_IN_LABEL} curve`}
                              value={sound.fadeInCurve}
                              disabled={controlsDisabled}
                              onChange={(event) => commitFadeInCurve((event.currentTarget as HTMLSelectElement).value as SoundFadeCurve)}
                            >
                              {FADE_CURVE_OPTIONS.map((curve) => (
                                <option key={curve} value={curve}>{curve}</option>
                              ))}
                            </select>
                          }
                        />
                      </>
                    ),
                  },
                  {
                    key: 'fadeOut',
                    render: (theme) => (
                      <>
                        {/* 10. Fade out (frames) — same row shape as Fade in */}
                        <SliderStepper
                          theme={theme}
                          label={`${AUDIO_FADE_OUT_LABEL} (frames)`}
                          value={sound.fadeOutFrames}
                          step={1}
                          min={0}
                          sliderMax={Math.max(sound.fadeOutFrames, sound.outFrame - sound.inFrame, 1)}
                          onChange={(value) => commitFadeOut(value)}
                          ariaLabel="Fade out frames"
                          below={
                            <select
                              aria-label={`${AUDIO_FADE_OUT_LABEL} curve`}
                              value={sound.fadeOutCurve}
                              disabled={controlsDisabled}
                              onChange={(event) => commitFadeOutCurve((event.currentTarget as HTMLSelectElement).value as SoundFadeCurve)}
                            >
                              {FADE_CURVE_OPTIONS.map((curve) => (
                                <option key={curve} value={curve}>{curve}</option>
                              ))}
                            </select>
                          }
                        />
                      </>
                    ),
                  },
                ];
                return <>{renderAudioRackRows(soundEntries)}</>;
              })()}
            </>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* 11. Remove confirmation — a real modal with Cancel / Remove (UAT).
          Never an inline confirm; the icon in the file row opens it. */}
      {removeArmed ? (
        <div class="physics-paint-audio-confirm-overlay" data-testid="audio-remove-confirm-modal">
          <div
            class="physics-paint-audio-confirm-card"
            role="alertdialog"
            aria-modal="true"
            aria-label={AUDIO_REMOVE_CONFIRM_COPY}
          >
            <p class="physics-paint-audio-confirm-copy" data-testid="audio-remove-confirm-copy">
              {AUDIO_REMOVE_CONFIRM_COPY}
            </p>
            <div class="physics-paint-audio-confirm-actions">
              <button
                type="button"
                class="physics-paint-audio-confirm-cancel"
                onClick={disarmRemove}
              >
                {AUDIO_REMOVE_CANCEL}
              </button>
              <button
                type="button"
                class="physics-paint-audio-confirm-ok"
                onClick={confirmRemove}
              >
                {AUDIO_REMOVE}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
