// ============================================================
//  TipOffsetRow — the tip-spacing mode switch, one home: the TOP
//  of the Paint tool tab (quick 261213-tpo; rev 5 = the artist's
//  UI ruling).
//
//  Three paint modes as one full-width GROUP band:
//    Projection → tipOffset 0: ONE full impression per stroke.
//    Brush      → tipOffset 1: the shipped tip stream (Sampling
//                 applies); the default until the response says
//                 otherwise.
//    Spray      → the slider, min 1: one whole-footprint impression
//                 per N DOCUMENT PIXELS of travel, so the artist
//                 starts at the shipped look and ramps the pitch up.
//
//  The mode is a session-only, per-response label; the recorded value
//  stays the one number (0 / 1 / step). The slider's ceiling is the
//  working canvas' larger dimension (at 1080p, 1920) and the recorded
//  domain is the u16 TIP_OFFSET_MAX.
// ============================================================

import { SliderStepper } from '../../shared/SliderStepper';
import {
  aquarelleTipOffsetMode,
  aquarelleTipOffsetStep,
  aquarelleWorkingHeight,
  aquarelleWorkingWidth,
  setAquarelleTipOffsetMode,
  setAquarelleTipOffsetStep,
  type AquarelleTipOffsetMode,
} from './aquarelleRecordState';

const MODES: ReadonlyArray<{ id: AquarelleTipOffsetMode; label: string }> = [
  { id: 'projection', label: 'Projection' },
  { id: 'brush', label: 'Brush' },
  { id: 'spray', label: 'Spray' },
];

export function TipOffsetRow() {
  // Narrow signal reads (efx-preact-reactivity rule 5).
  const mode = aquarelleTipOffsetMode.value;
  const step = aquarelleTipOffsetStep.value;
  const max = Math.max(1, aquarelleWorkingWidth.value, aquarelleWorkingHeight.value);
  return (
    <div
      class="physics-paint-option-row"
      data-testid="tip-offset-row"
      style={{ display: 'flex', flexDirection: 'column', gap: '11px', paddingBottom: '6px' }}
    >
      <div class="physics-paint-tip-mode-group" role="group" aria-label="Tip spacing mode">
        {MODES.map((option) => (
          <button
            key={option.id}
            type="button"
            data-testid={`tip-offset-mode-${option.id}`}
            class={`physics-paint-segmented-button${mode === option.id ? ' active' : ''}`}
            aria-pressed={mode === option.id}
            onClick={() => setAquarelleTipOffsetMode(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {mode === 'spray' ? (
        <SliderStepper theme="led-ladder"
          id="paint-tab-tip-offset"
          label="Offset"
          value={step}
          onChange={setAquarelleTipOffsetStep}
          step={1}
          min={1}
          max={max}
          precision={0}
          ariaLabel="Offset"
        />
      ) : null}
    </div>
  );
}
