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
import type { CSSProperties } from 'preact';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import {
  MULTIPLIER_BASE_KEYS,
  MULTIPLIER_LABELS,
  MULTIPLIER_MAX,
  MULTIPLIER_MIN,
  aquarelleParams,
  aquarelleSelectedTipId,
  aquarelleToolOverrides,
  effectiveMultiplierValue,
  setAquarelleMultiplier,
} from './aquarelleRecordState';
import type { AquarelleToolOverrides } from '@efxlab/efx-watercolor/brushes';
import { commitAquarelleSelectionMultiplier } from './aquarellePaintControls';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';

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

function MultiplierSlider(props: {
  field: keyof AquarelleToolOverrides;
  label: string;
  multiplier: number;
  effective: number;
  theme: SliderTheme;
  cell: boolean;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}) {
  const slider = (
    <SliderStepper
      theme={props.theme}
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
  );
  if (props.cell) {
    return (
      <div class="aquarelle-param-cell" style={RACK_CELL_STYLE}>
        {slider}
      </div>
    );
  }
  return <div class="physics-paint-option-row">{slider}</div>;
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

  const baseFor = (field: keyof AquarelleToolOverrides): number => {
    const baseKey = MULTIPLIER_BASE_KEYS[field];
    return baseKey === null ? 1 : (params[baseKey] as number);
  };

  const renderRow = (field: keyof AquarelleToolOverrides, theme: SliderTheme, cell: boolean) => (
    <MultiplierSlider
      key={field}
      field={field}
      label={MULTIPLIER_LABELS[field]}
      multiplier={overrides[field]}
      effective={effectiveMultiplierValue(baseFor(field), overrides[field])}
      theme={theme}
      cell={cell}
      onChange={onMultiplierChange(field)}
      onCommit={onMultiplierCommit(field)}
    />
  );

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
          {rackRows(MULTIPLIER_FIELDS).map((chunk) => {
            const theme = rackRowTheme(chunk.length);
            if (chunk.length === 1) {
              return renderRow(chunk[0]!, 'led-ladder', false);
            }
            return (
              <div key={chunk[0]!} class="physics-paint-option-row" style={RACK_ROW_STYLE}>
                {chunk.map((field) => renderRow(field, theme, true))}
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
        </Fragment>
      )}
    </div>
  );
}
