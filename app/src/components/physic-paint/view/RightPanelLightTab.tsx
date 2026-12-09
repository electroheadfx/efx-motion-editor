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

import { DEFAULT_LIGHT, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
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
        {/* 2026-12-07 (UAT), 2026-12-08 (the artist's order), 261209-ndg
            (the artist's 2026-12-09 decision, second design) and 261209-rlo:
            the five Brush & tip rows in their OWN titled section — the Brush
            tab's rule-and-label idiom (RuleSectionHeader). All five sliders
            run LINEARLY over their internal bands from SOLID_TUNING_BANDS
            (the one band table the setters clamp to). Pressure size FIRST:
            the Solid-Bristle-only DYNAMIC SIZE (0..500 px, default 200) — at
            full pen pressure the footprint diameter grows by the row's px
            on top of the Size-set base (10 px base + 200 → 210 px); a mouse
            (no pen pressure) stays exactly the base; every other response
            is unaffected, and the row is SIZE-ONLY (261209-rlo supersedes
            the qxd sampling coupling). Tip blur PRE-FILTERS the tip mask
            (0..1000, the artist's definition — a soft stamp, not a smear);
            Sampling multiplies the tip's along-stroke repetition (0..10000,
            saturating at 5000); Pressure sampling is the INDEPENDENT per-dab
            sampling amplitude (0..5000, default 500, sampling units) the rlo
            law composes into the uTipSample bind — 0 returns exactly the
            Sampling base at any pressure and a mouse adds nothing; Motion
            blur is the arc smear (0..1000, the three sampler rows default
            0) — session memory through the ONE solid-tuning signal, like the
            Medium panel. 2026-12-09 (follow-up, the artist's request): the
            section is a module-section column so the rows breathe with the
            same 15px rhythm as the Render rows above. */}
        <div class="physics-paint-module-section" data-testid="right-panel-brush-tip-section">
          <RuleSectionHeader text="Brush & tip" />
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Pressure size"
              value={aquarelleSolidTuning.value.pressureSize}
              onChange={(value) => setAquarelleSolidTuning({ pressureSize: value })}
              step={SOLID_TUNING_BANDS.pressureSize.step}
              min={SOLID_TUNING_BANDS.pressureSize.min}
              max={SOLID_TUNING_BANDS.pressureSize.max}
              precision={SOLID_TUNING_BANDS.pressureSize.precision}
              ariaLabel="Pressure size"
              disabled={props.disabled}
            />
          </div>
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
              value={aquarelleSolidTuning.value.tipSample}
              onChange={(value) => setAquarelleSolidTuning({ tipSample: value })}
              step={SOLID_TUNING_BANDS.tipSample.step}
              min={SOLID_TUNING_BANDS.tipSample.min}
              max={SOLID_TUNING_BANDS.tipSample.max}
              precision={SOLID_TUNING_BANDS.tipSample.precision}
              ariaLabel="Sampling"
              disabled={props.disabled}
            />
          </div>
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Pressure sampling"
              value={aquarelleSolidTuning.value.tipSamplePressure}
              onChange={(value) => setAquarelleSolidTuning({ tipSamplePressure: value })}
              step={SOLID_TUNING_BANDS.tipSamplePressure.step}
              min={SOLID_TUNING_BANDS.tipSamplePressure.min}
              max={SOLID_TUNING_BANDS.tipSamplePressure.max}
              precision={SOLID_TUNING_BANDS.tipSamplePressure.precision}
              ariaLabel="Pressure sampling"
              disabled={props.disabled}
            />
          </div>
          <div class="physics-paint-option-row">
             <SliderStepper studioBar
              label="Motion blur"
              value={aquarelleSolidTuning.value.tipMotionBlur}
              onChange={(value) => setAquarelleSolidTuning({ tipMotionBlur: value })}
              step={SOLID_TUNING_BANDS.tipMotionBlur.step}
              min={SOLID_TUNING_BANDS.tipMotionBlur.min}
              max={SOLID_TUNING_BANDS.tipMotionBlur.max}
              precision={SOLID_TUNING_BANDS.tipMotionBlur.precision}
              ariaLabel="Motion blur"
              disabled={props.disabled}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
