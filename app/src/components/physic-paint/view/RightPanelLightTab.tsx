// ============================================================
//  RightPanelLightTab — the Light tab content (2026-12-07
//  artist's ruling: the three emboss-light rows leave the
//  Paper/Light tab for their OWN Light tab, placed after
//  Paper).
//
//  The values ARE the paint-layer document's light — resolved
//  by the Studio and written through its one handler — never
//  local state, never a second signal, never a retyped default
//  (D-09: `DEFAULT_LIGHT` comes from the package).
//
//  quick 261231-lng UAT round 1 (artist): the Render tab takes the
//  Studio slider themes + the one §5 chunk law — the three light rows
//  and the Brush & tip rows chunk 4 per row as rack-knob cells (a lone
//  slider renders a full-width LED ladder row).
// ============================================================

import type { ComponentChildren, CSSProperties } from 'preact';
import { DEFAULT_LIGHT, DEFAULT_MEDIUM_ID, DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import type { LightSettings, SolidTuning } from '@efxlab/efx-watercolor';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { commitAquarelleSelectionParam } from './aquarellePaintControls';
import { aquarelleActiveTool, aquarelleParams, aquarelleSelectedMediumId, setAquarelleParam } from './aquarelleRecordState';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';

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

interface RackEntry {
  key: string;
  render: (theme: SliderTheme) => ComponentChildren;
}

function renderRackRows(entries: ReadonlyArray<RackEntry>): ComponentChildren {
  return rackRows(entries).map((chunk) => {
    const theme = rackRowTheme(chunk.length);
    if (chunk.length === 1) {
      return (
        <div key={chunk[0]!.key} class="physics-paint-option-row">
          {chunk[0]!.render(theme)}
        </div>
      );
    }
    return (
      <div key={chunk[0]!.key} class="physics-paint-option-row" style={RACK_ROW_STYLE}>
        {chunk.map((entry) => (
          <div key={entry.key} class="aquarelle-param-cell" style={RACK_CELL_STYLE}>
            {entry.render(theme)}
          </div>
        ))}
        {Array.from({ length: rackSpacerCount(chunk.length) }, (_, index) => (
          <div key={`spacer-${index}`} class="aquarelle-param-spacer" style={RACK_SPACER_STYLE} aria-hidden="true" />
        ))}
      </div>
    );
  });
}

export function RightPanelLightTab(props: {
  /** 64-09 (D-06): the paint-layer document's emboss light (absent → the
   *  package default, exactly today's light). */
  light?: LightSettings;
  /** 64-09: one-field patch upward; the Studio handler owns the one write. */
  onLightChange?: (patch: Partial<LightSettings>) => void;
  /** 64-18 (CR-02): the release boundary — exactly one call per gesture from
   *  `SliderStepper.onCommit`, carrying the gesture's REACHED value. The
   *  Studio coalesces the whole drag into one ledger entry here. */
  onLightCommit?: (patch: Partial<LightSettings>) => void;
  /** quick 261213-tpo (L6): the paint-layer document's Solid Tuning bag
   *  (absent → the package default, exactly the shipped calibration). */
  solidTuning?: SolidTuning;
  /** quick 261213-tpo (L6): one-field patch upward; the Studio handler owns
   *  the one document write and mirrors it to the engine's live bag. */
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  /** quick 261213-tpo (L6): the release boundary — exactly one call per
   *  gesture from `SliderStepper.onCommit`; the Studio coalesces the whole
   *  drag into ONE ledger entry and ONE relight. */
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
  disabled?: boolean;
}) {
  // The document IS the state: the row is controlled, never mirrored. The
  // fallback is the package's DEFAULT_LIGHT — the triple is never retyped here
  // (64-05's single source). D-09: zero thickness still lights to exactly 1.0,
  // so an absent light and the explicit default render identically.
  const light = props.light ?? DEFAULT_LIGHT;
  // quick 261213-tpo (L6): the tuning rows are document-driven on the light
  // rows' exact terms — the passed bag is the state, never the session signal.
  const solidTuning = props.solidTuning ?? DEFAULT_SOLID_TUNING;
  // quick 261221-fte: the Replace strength row lives here (moved out of the
  // top bar) — Medium (acrylic) context only, a paint tool (never the Water
  // or Lift tools; quick 261225-hvk: the Blender carries no pressure-replace
  // drive), a null medium resolving to the canonical default.
  const replaceRowVisible = aquarelleActiveTool.value !== 'lift' && aquarelleActiveTool.value !== 'water' && aquarelleActiveTool.value !== 'blender' && (aquarelleSelectedMediumId.value ?? DEFAULT_MEDIUM_ID) === 'acrylic';
  return (
    <div data-testid="right-panel-light-tab">
      {/* 64-09 (D-06): the three light rows — one option group, no second
          panel, no floating sheet. Each row is controlled by the document
          light and emits a ONE-FIELD patch upward. */}
      <div class="physics-paint-option-group physics-paint-paper-section" data-testid="right-panel-light-group">
        <span class="physics-paint-right-label">Render</span>
        {renderRackRows([
          {
            key: 'light-azimuth',
            render: (theme) => (
              <SliderStepper theme={theme}
                label="Azimuth"
                value={light.azimuth}
                onChange={(value) => props.onLightChange?.({ azimuth: value })}
                onCommit={(next) => props.onLightCommit?.({ azimuth: next })}
                step={1}
                min={0}
                max={360}
                precision={1}
                ariaLabel="Azimuth"
                disabled={props.disabled}
              />
            ),
          },
          {
            key: 'light-elevation',
            render: (theme) => (
              <SliderStepper theme={theme}
                label="Elevation"
                value={light.elevation}
                onChange={(value) => props.onLightChange?.({ elevation: value })}
                onCommit={(next) => props.onLightCommit?.({ elevation: next })}
                step={1}
                min={0}
                max={90}
                precision={2}
                ariaLabel="Elevation"
                disabled={props.disabled}
              />
            ),
          },
          {
            key: 'light-intensity',
            render: (theme) => (
              <SliderStepper theme={theme}
                label="Intensity"
                value={light.intensity}
                onChange={(value) => props.onLightChange?.({ intensity: value })}
                onCommit={(next) => props.onLightCommit?.({ intensity: next })}
                step={0.1}
                min={0}
                max={4}
                precision={2}
                ariaLabel="Intensity"
                disabled={props.disabled}
              />
            ),
          },
        ])}
        {/* 2026-12-07 (UAT), 2026-12-08 (the artist's order), 261209-ndg
            (the artist's 2026-12-09 decision, second design): the
            Brush & tip rows in their OWN titled section — the Brush tab's
            rule-and-label idiom (RuleSectionHeader). All rows run LINEARLY
            over their internal bands from SOLID_TUNING_BANDS (the one band
            table the setters clamp to). Tip blur PRE-FILTERS the tip mask
            (0..1000, the artist's definition — a soft stamp, not a smear);
            Sampling multiplies the tip's along-stroke repetition (0..10000,
            saturating at 5000); Motion blur is the arc smear (0..1000, the
            three sampler rows default 0) — quick 261213-tpo (L6): the bag is
            the paint-layer DOCUMENT's (passed in, written through the Studio)
            and the session signal is only its engine projection. 2026-12-09
            (follow-up, the artist's request): the section is a
            module-section column so the rows breathe with the same 15px
            rhythm as the Render rows above. quick 261221-lqu (direct-drag
            revision): the Pressure size row MOVED out of this section into
            the Studio top-bar Brush size control (the dual-band SliderStepper
            — the eight Medium surface responses); the same document field
            and the same tuning writer pair. */}
        <div class="physics-paint-module-section" data-testid="right-panel-brush-tip-section">
          <RuleSectionHeader text="Brush & tip" />
          {renderRackRows([
            // quick 261221-fte: the per-brush Replace ceiling moved out of the
            // top bar — Medium (acrylic) context only, 0..100.
            ...(replaceRowVisible
              ? [
                  {
                    key: 'reliefReplace',
                    render: (theme: SliderTheme) => (
                      <SliderStepper theme={theme}
                        label="Replace"
                        value={aquarelleParams.value.reliefReplace}
                        onChange={(value) => setAquarelleParam('reliefReplace', value)}
                        onCommit={(next) => {
                          void commitAquarelleSelectionParam('reliefReplace', next);
                        }}
                        step={1}
                        min={0}
                        max={100}
                        precision={0}
                        ariaLabel="Replace"
                        disabled={props.disabled}
                      />
                    ),
                  },
                ]
              : []),
            {
              key: 'tipBlur',
              render: (theme) => (
                <SliderStepper theme={theme}
                  label="Tip blur"
                  value={solidTuning.tipBlur}
                  onChange={(value) => props.onSolidTuningChange?.({ tipBlur: value })}
                  onCommit={(next) => props.onSolidTuningCommit?.({ tipBlur: next })}
                  step={SOLID_TUNING_BANDS.tipBlur.step}
                  min={SOLID_TUNING_BANDS.tipBlur.min}
                  max={SOLID_TUNING_BANDS.tipBlur.max}
                  precision={SOLID_TUNING_BANDS.tipBlur.precision}
                  ariaLabel="Tip blur"
                  disabled={props.disabled}
                />
              ),
            },
            {
              key: 'tipSample',
              render: (theme) => (
                <SliderStepper theme={theme}
                  label="Sampling"
                  value={solidTuning.tipSample}
                  onChange={(value) => props.onSolidTuningChange?.({ tipSample: value })}
                  onCommit={(next) => props.onSolidTuningCommit?.({ tipSample: next })}
                  step={SOLID_TUNING_BANDS.tipSample.step}
                  min={SOLID_TUNING_BANDS.tipSample.min}
                  max={SOLID_TUNING_BANDS.tipSample.max}
                  precision={SOLID_TUNING_BANDS.tipSample.precision}
                  ariaLabel="Sampling"
                  disabled={props.disabled}
                />
              ),
            },
            {
              key: 'tipMotionBlur',
              render: (theme) => (
                <SliderStepper theme={theme}
                  label="Motion blur"
                  value={solidTuning.tipMotionBlur}
                  onChange={(value) => props.onSolidTuningChange?.({ tipMotionBlur: value })}
                  onCommit={(next) => props.onSolidTuningCommit?.({ tipMotionBlur: next })}
                  step={SOLID_TUNING_BANDS.tipMotionBlur.step}
                  min={SOLID_TUNING_BANDS.tipMotionBlur.min}
                  max={SOLID_TUNING_BANDS.tipMotionBlur.max}
                  precision={SOLID_TUNING_BANDS.tipMotionBlur.precision}
                  ariaLabel="Motion blur"
                  disabled={props.disabled}
                />
              ),
            },
          ])}
        </div>
      </div>
    </div>
  );
}
