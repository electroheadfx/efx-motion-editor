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
// ============================================================

import {
  DEFAULT_LIGHT,
  SOLID_TIP_MOTION_BLUR_UI_MAX,
  SOLID_TIP_SAMPLE_UI_MAX,
  SOLID_TUNING_BANDS,
  solidTipMotionBlurFromUi,
  solidTipMotionBlurToUi,
  solidTipSampleFromUi,
  solidTipSampleToUi,
} from '@efxlab/efx-watercolor';
import type { LightSettings } from '@efxlab/efx-watercolor';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import { SliderStepper } from '../../shared/SliderStepper';
import {
  aquarelleSolidTuning,
  setAquarelleSolidTuning,
} from './aquarelleRecordState';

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
  disabled?: boolean;
}) {
  // The document IS the state: the row is controlled, never mirrored. The
  // fallback is the package's DEFAULT_LIGHT — the triple is never retyped here
  // (64-05's single source). D-09: zero thickness still lights to exactly 1.0,
  // so an absent light and the explicit default render identically.
  const light = props.light ?? DEFAULT_LIGHT;
  return (
    <div data-testid="right-panel-light-tab">
      {/* 64-09 (D-06): the three light rows — one option group, no second
          panel, no floating sheet. Each row is controlled by the document
          light and emits a ONE-FIELD patch upward. */}
      <div class="physics-paint-option-group physics-paint-paper-section" data-testid="right-panel-light-group">
        <span class="physics-paint-right-label">Render</span>
        <div class="physics-paint-option-row">
           <SliderStepper studioBar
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
        </div>
        <div class="physics-paint-option-row">
           <SliderStepper studioBar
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
        </div>
        <div class="physics-paint-option-row">
           <SliderStepper studioBar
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
        </div>
        {/* 2026-12-07 (UAT), 2026-12-08: the artist's tip-sampler rows in
            their OWN titled section — the Brush tab's rule-and-label idiom
            (RuleSectionHeader). All three sliders are 0..100 exponential onto
            their internal bands: Blur PRE-FILTERS the tip mask (the artist's
            definition — a soft stamp, not a smear), Sampling multiplies the
            tip's along-stroke repetition, Motion blur is the arc smear. All
            default 0; session memory through the ONE solid-tuning signal,
            like the Medium panel. */}
        <div data-testid="right-panel-brush-tip-section">
          <RuleSectionHeader text="Brush & tip" />
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Tip blur"
              value={aquarelleSolidTuning.value.tipBlur}
              onChange={(value) => setAquarelleSolidTuning({ tipBlur: value })}
              step={SOLID_TUNING_BANDS.tipBlur.step}
              min={SOLID_TUNING_BANDS.tipBlur.min}
              max={SOLID_TUNING_BANDS.tipBlur.max}
              precision={SOLID_TUNING_BANDS.tipBlur.precision}
              ariaLabel="Tip blur"
              disabled={props.disabled}
            />
          </div>
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Sampling"
              value={solidTipSampleToUi(aquarelleSolidTuning.value.tipSample)}
              onChange={(value) => setAquarelleSolidTuning({ tipSample: solidTipSampleFromUi(value) })}
              step={1}
              min={0}
              max={SOLID_TIP_SAMPLE_UI_MAX}
              precision={0}
              ariaLabel="Sampling"
              disabled={props.disabled}
            />
          </div>
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Motion blur"
              value={solidTipMotionBlurToUi(aquarelleSolidTuning.value.tipMotionBlur)}
              onChange={(value) => setAquarelleSolidTuning({ tipMotionBlur: solidTipMotionBlurFromUi(value) })}
              step={1}
              min={0}
              max={SOLID_TIP_MOTION_BLUR_UI_MAX}
              precision={0}
              ariaLabel="Motion blur"
              disabled={props.disabled}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
