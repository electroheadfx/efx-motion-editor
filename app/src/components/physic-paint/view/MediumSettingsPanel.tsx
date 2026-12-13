// ============================================================
//  MediumSettingsPanel — the Brush (Medium) tool's Settings content
//  (quick 261207-hnq, D-1/D-2).
//
//  The Solid Bristle's baked tuning constants as LIVE values: ten
//  rows in three sections mirroring the scope groups —
//    Surface law    Film scale, Relief height, Shade lift, Cavity,
//                   Gloss (the seven uSolid* display uniforms, minus
//                   the two paper terms below)
//    Study sampler  Along stretch, Tip alpha low, Tip alpha high
//                   (the gather's sampler uniforms)
//    Paper terms    Paper depth, Body grain (the buried tooth pair)
//
//  quick 261213-tpo (L6): each row is DOCUMENT-driven — the passed
//  bag is the state and every change/commit emits a one-field patch
//  upward to the Studio's one writer (clamped to SOLID_TUNING_BANDS
//  there). The session signal is only the engine's live projection:
//  AquarelleCanvasLayer feeds it to Engine.setSolidTuning on every
//  rAF tick; the engine's setter is the compare gate that repaints
//  only on a real change, and drawDisplay binds the surface uniforms
//  beside uSolidGain (D-2/D-6).
// ============================================================

import { SliderStepper } from '../../shared/SliderStepper';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import {
  DEFAULT_SOLID_TUNING,
  SOLID_TUNING_BANDS,
  type SolidTuning,
} from '@efxlab/efx-watercolor';
import {
  aquarelleTipOffset,
  setAquarelleTipOffset,
} from './aquarelleRecordState';

const ROW_LABELS: Record<keyof SolidTuning, string> = {
  filmScale: 'Film scale',
  reliefUnits: 'Relief height',
  shadeLift: 'Shade lift',
  cavity: 'Cavity',
  gloss: 'Gloss',
  alongStretch: 'Along stretch',
  alphaLo: 'Tip alpha low',
  alphaHi: 'Tip alpha high',
  paperDepth: 'Paper depth',
  bodyGrain: 'Body grain',
  // 2026-12-07: the tip-sampler rows live in the Render (former Light) tab,
  // not this panel — labeled here for the Record completeness only.
  // 2026-12-08: Blur is back with its PRE-FILTER definition (the mask is
  // softened before it stamps).
  // 261209-ndg: Pressure size lives in the Render tab too — labeled for the
  // Record completeness only.
  pressureSize: 'Pressure size',
  tipBlur: 'Blur',
  tipSample: 'Sampling',
  tipMotionBlur: 'Motion blur',
};

const SECTIONS: ReadonlyArray<{
  title: string;
  fields: ReadonlyArray<keyof SolidTuning>;
  /** quick 261213-tpo: the Tip offset row rides the sampler section. */
  tipOffset?: boolean;
}> = [
  {
    title: 'Surface law',
    fields: ['filmScale', 'reliefUnits', 'shadeLift', 'cavity', 'gloss'],
  },
  {
    title: 'Study sampler',
    fields: ['alongStretch', 'alphaLo', 'alphaHi'],
    tipOffset: true,
  },
  {
    title: 'Paper terms',
    fields: ['paperDepth', 'bodyGrain'],
  },
];

function TuningRow(props: {
  field: keyof SolidTuning;
  tuning: SolidTuning;
  onChange?: (patch: Partial<SolidTuning>) => void;
  onCommit?: (patch: Partial<SolidTuning>) => void;
}) {
  const band = SOLID_TUNING_BANDS[props.field];
  const label = ROW_LABELS[props.field];
  const patch = (value: number) => ({ [props.field]: value } as Partial<SolidTuning>);
  return (
    <div class="physics-paint-option-row" data-testid={`solid-tuning-${props.field}`}>
      <SliderStepper studioBar
        label={label}
        value={props.tuning[props.field]}
        onChange={(value) => props.onChange?.(patch(value))}
        onCommit={(next) => props.onCommit?.(patch(next))}
        step={band.step}
        min={band.min}
        max={band.max}
        precision={band.precision}
        ariaLabel={label}
      />
    </div>
  );
}

/**
 * quick 261213-tpo (L5): the Tip offset row — a dedicated row, NOT a
 * TuningRow: tipOffset is a brush-response setting, never a SolidTuning
 * field. Same 0..16 integer band as the Brush tab's row, same signal.
 */
function TipOffsetRow() {
  const value = aquarelleTipOffset.value;
  return (
    <div class="physics-paint-option-row" data-testid="tip-offset-row">
      <SliderStepper studioBar
        label="Tip offset"
        value={value}
        onChange={setAquarelleTipOffset}
        step={1}
        min={0}
        max={16}
        precision={0}
        ariaLabel="Tip offset"
      />
    </div>
  );
}

export function MediumSettingsPanel(props: {
  /** quick 261213-tpo (L6): the paint-layer document's Solid Tuning bag
   *  (absent → the package default, exactly the shipped calibration). */
  solidTuning?: SolidTuning;
  /** quick 261213-tpo (L6): one-field patch per slider move, upward. */
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  /** quick 261213-tpo (L6): one-field patch at the release boundary. */
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
} = {}) {
  const solidTuning = props.solidTuning ?? DEFAULT_SOLID_TUNING;
  return (
    <div class="physics-paint-option-group" data-testid="medium-settings-panel">
      {SECTIONS.map((section) => (
        <div key={section.title}>
          <RuleSectionHeader text={section.title} />
          {section.fields.map((field) => (
            <TuningRow
              key={field}
              field={field}
              tuning={solidTuning}
              onChange={props.onSolidTuningChange}
              onCommit={props.onSolidTuningCommit}
            />
          ))}
          {section.tipOffset ? <TipOffsetRow /> : null}
        </div>
      ))}
    </div>
  );
}
