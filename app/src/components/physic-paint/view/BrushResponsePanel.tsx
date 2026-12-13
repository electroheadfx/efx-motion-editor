// ============================================================
//  BrushResponsePanel — the "Brush response" block
//  (AQUA-04 / D-08, 261017-wmw I-02, 261018-l05). Brush-tab content.
//
//  8 ×multipliers (0.5–2.0, default 1.0) showing the computed
//  effective value (global × multiplier) per row, plus the
//  Select-a-brush placeholder when no tip is selected.
//
//  The block is NOT collapsible: 261018-l05 revokes the D-04
//  collapse (user decision). No toggle chrome, no chevron, no
//  replacement label — sliders render whenever a tip is selected.
//
//  Multiplier commits go through setAquarelleMultiplier — the
//  same record-path seam as before. The multiplier band and the
//  effective-value formula are unchanged (D-08).
// ============================================================

import { Fragment } from 'preact';
import { SliderStepper } from '../../shared/SliderStepper';
import {
  MULTIPLIER_BASE_KEYS,
  MULTIPLIER_LABELS,
  MULTIPLIER_MAX,
  MULTIPLIER_MIN,
  aquarelleParams,
  aquarelleSelectedTipId,
  aquarelleTipOffset,
  aquarelleToolOverrides,
  effectiveMultiplierValue,
  setAquarelleMultiplier,
  setAquarelleTipOffset,
} from './aquarelleRecordState';
import type { AquarelleToolOverrides } from '@efxlab/efx-watercolor/brushes';
import { commitAquarelleSelectionMultiplier } from './aquarellePaintControls';

const MULTIPLIER_FIELDS: ReadonlyArray<keyof AquarelleToolOverrides> = Object.freeze([
  'tip',
  'aspect',
  'rotation',
  'sizeCurve',
  'scatter',
  'capacity',
  'grain',
  'wetRound',
]);

function MultiplierSlider(props: {
  field: keyof AquarelleToolOverrides;
  label: string;
  multiplier: number;
  effective: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}) {
  return (
    <div class="physics-paint-option-row">
       <SliderStepper studioBar
        label={props.label}
        value={props.multiplier}
        onChange={props.onChange}
        onCommit={props.onCommit}
        step={0.1}
        min={MULTIPLIER_MIN}
        max={MULTIPLIER_MAX}
        precision={1}
        ariaLabel={props.label}
        below={
          <span
            data-testid={`effective-${props.field}`}
            style={{
              fontSize: '10px',
              fontWeight: 600,
              color: 'var(--sidebar-text-secondary, #9aa5b1)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {`→ ${props.effective}`}
          </span>
        }
      />
    </div>
  );
}

/**
 * quick 261213-tpo (L5): the tip offset row — full width beside the
 * multipliers. It is a response SETTING read from the session signal, never
 * a multiplier: 0 stamps once, 1 is the shipped tip, 2..16 repeat one chip
 * cycle per offset diameters. Never in the Render tab.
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

export function BrushResponsePanel() {
  // Narrow signal reads (efx-preact-reactivity rule 5).
  const params = aquarelleParams.value;
  const overrides = aquarelleToolOverrides.value;
  const selectedTipId = aquarelleSelectedTipId.value;

  const onMultiplierChange = (field: keyof AquarelleToolOverrides) => (value: number) => {
    setAquarelleMultiplier(field, value);
  };

  // quick 261111-ucf: a release commits ONE clamped multiply field to the
  // selected paint strokes; the live setter above stays the continuous path.
  const onMultiplierCommit = (field: keyof AquarelleToolOverrides) => (value: number) => {
    void commitAquarelleSelectionMultiplier(field, value);
  };

  return (
    <div class="physics-paint-option-group" data-testid="brush-response-panel">
      {selectedTipId === null ? (
        <span
          data-testid="brush-response-placeholder"
          style={{
            fontSize: '10px',
            fontWeight: 600,
            color: 'var(--sidebar-text-secondary, #9aa5b1)',
          }}
        >
          Select a brush to edit response
        </span>
      ) : (
        <Fragment>
          {MULTIPLIER_FIELDS.map((field) => {
            const baseKey = MULTIPLIER_BASE_KEYS[field];
            const base = baseKey === null ? 1 : (params[baseKey] as number);
            return (
              <MultiplierSlider
                key={field}
                field={field}
                label={MULTIPLIER_LABELS[field]}
                multiplier={overrides[field]}
                effective={effectiveMultiplierValue(base, overrides[field])}
                onChange={onMultiplierChange(field)}
                onCommit={onMultiplierCommit(field)}
              />
            );
          })}
          <TipOffsetRow />
        </Fragment>
      )}
    </div>
  );
}
