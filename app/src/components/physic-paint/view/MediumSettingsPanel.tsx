// ============================================================
//  MediumSettingsPanel — the Brush (Medium) tool's Settings content
//  (quick 261207-hnq, D-1/D-2).
//
//  The Solid Bristle's baked tuning constants as LIVE values: nine
//  rows in three sections mirroring the scope groups —
//    Surface law    Film scale, Relief height, Shade lift, Cavity,
//                   Gloss (the six uSolid* display uniforms, minus
//                   the paper term below)
//    Study sampler  Along stretch, Tip alpha low, Tip alpha high
//                   (the gather's sampler uniforms)
//    Paper terms    Paper depth (the thickness-gated paper tooth)
//
//  quick 261213-tpo (L6): each row is DOCUMENT-driven — the passed
//  bag is the state and every change/commit emits a one-field patch
//  upward to the Studio's one writer (clamped to SOLID_TUNING_BANDS
//  there). The session signal is only the engine's live projection:
//  AquarelleCanvasLayer feeds it to Engine.setSolidTuning on every
//  rAF tick; the engine's setter is the compare gate that repaints
//  only on a real change, and drawDisplay binds the surface uniforms
//  beside the per-stroke Emboss surface-marker law (D-2/D-6).
// ============================================================

import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import type { CSSProperties } from 'preact';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import {
  DEFAULT_SOLID_TUNING,
  SOLID_TUNING_BANDS,
  type SolidTuning,
} from '@efxlab/efx-watercolor';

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
  // 2026-12-07: the tip-sampler rows live in the Render (former Light) tab,
  // not this panel — labeled here for the Record completeness only.
  // 2026-12-08: Blur is back with its PRE-FILTER definition (the mask is
  // softened before it stamps).
  // 261209-ndg: Pressure size lives in the Render tab too — labeled for the
  // Record completeness only. quick 261224-j3y: renamed 'Max size' — the Max
  // size band lives in the top-bar Brush size control (labeled here for Record
  // completeness only).
  pressureSize: 'Max size',
  tipBlur: 'Blur',
  tipSample: 'Sampling',
  tipMotionBlur: 'Motion blur',
};

const SECTIONS: ReadonlyArray<{
  title: string;
  fields: ReadonlyArray<keyof SolidTuning>;
}> = [
  {
    title: 'Surface law',
    fields: ['filmScale', 'reliefUnits', 'shadeLift', 'cavity', 'gloss'],
  },
  {
    title: 'Study sampler',
    fields: ['alongStretch', 'alphaLo', 'alphaHi'],
  },
  {
    title: 'Paper terms',
    fields: ['paperDepth'],
  },
];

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

function TuningRow(props: {
  field: keyof SolidTuning;
  tuning: SolidTuning;
  theme: SliderTheme;
  cell?: boolean;
  onChange?: (patch: Partial<SolidTuning>) => void;
  onCommit?: (patch: Partial<SolidTuning>) => void;
}) {
  const band = SOLID_TUNING_BANDS[props.field];
  const label = ROW_LABELS[props.field];
  const patch = (value: number) => ({ [props.field]: value } as Partial<SolidTuning>);
  return (
    <div
      class={props.cell === true ? 'aquarelle-param-cell' : 'physics-paint-option-row'}
      style={props.cell === true ? RACK_CELL_STYLE : undefined}
      data-testid={`solid-tuning-${props.field}`}
    >
      <SliderStepper
        theme={props.theme}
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
          {rackRows(section.fields).map((chunk) => {
            const theme = rackRowTheme(chunk.length);
            if (chunk.length === 1) {
              return (
                <TuningRow
                  key={chunk[0]!}
                  field={chunk[0]!}
                  tuning={solidTuning}
                  theme={theme}
                  onChange={props.onSolidTuningChange}
                  onCommit={props.onSolidTuningCommit}
                />
              );
            }
            return (
              <div key={chunk[0]!} class="physics-paint-option-row" style={RACK_ROW_STYLE}>
                {chunk.map((field) => (
                  <TuningRow
                    key={field}
                    field={field}
                    tuning={solidTuning}
                    theme={theme}
                    cell
                    onChange={props.onSolidTuningChange}
                    onCommit={props.onSolidTuningCommit}
                  />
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
          })}
        </div>
      ))}
    </div>
  );
}
