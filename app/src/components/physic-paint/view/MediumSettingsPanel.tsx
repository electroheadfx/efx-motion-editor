// ============================================================
//  MediumSettingsPanel — the Brush (Medium) tool's Settings content
//  (quick 261207-hnq, D-1/D-2).
//
//  The Solid Bristle's baked tuning constants as LIVE values. Task 1
//  ships the thinnest vertical slice — one Film scale row wired
//  end-to-end — and the full ten-row, three-section layout lands with
//  task 3.
//
//  Each row reads aquarelleSolidTuning (session memory, D-5) and
//  commits through setAquarelleSolidTuning — clamped to
//  SOLID_TUNING_BANDS, compare-then-write. AquarelleCanvasLayer feeds
//  the same signal to Engine.setSolidTuning on every rAF tick; the
//  engine's setter is the compare gate that repaints only on a real
//  change, and drawDisplay binds the surface uniforms beside
//  uSolidGain (D-2/D-6).
// ============================================================

import { SliderStepper } from '../../shared/SliderStepper';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import {
  SOLID_TUNING_BANDS,
  type SolidTuning,
} from '@efxlab/efx-watercolor';
import {
  aquarelleSolidTuning,
  setAquarelleSolidTuning,
} from './aquarelleRecordState';

function TuningRow(props: { field: keyof SolidTuning; label: string }) {
  const band = SOLID_TUNING_BANDS[props.field];
  return (
    <div class="physics-paint-option-row" data-testid={`solid-tuning-${props.field}`}>
      <SliderStepper studioBar
        label={props.label}
        value={aquarelleSolidTuning.value[props.field]}
        onChange={(value) => {
          setAquarelleSolidTuning({ [props.field]: value } as Partial<SolidTuning>);
        }}
        step={band.step}
        min={band.min}
        max={band.max}
        precision={band.precision}
        ariaLabel={props.label}
      />
    </div>
  );
}

export function MediumSettingsPanel() {
  return (
    <div class="physics-paint-option-group" data-testid="medium-settings-panel">
      <RuleSectionHeader text="Surface law" />
      <TuningRow field="filmScale" label="Film scale" />
    </div>
  );
}
