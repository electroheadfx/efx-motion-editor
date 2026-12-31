// ============================================================
//  RightPanelOnionTab / RightPanelMotionTab — onion skin and
//  play-wiggle controls (260905-epb scroll hierarchy).
//
//  261018-0ox I-10: Motion retargeted to SliderStepper so its
//  markup matches the live PanelSlider rows (physics-play-deform
//  / physics-play-move, Deform / Move, 0..100) before adoption.
//
//  quick 261231-lng UAT round 1 (artist): the sidebar tabs take the
//  Studio slider themes + the one §5 chunk law — a section's sliders
//  chunk 4 per row as rack-knob cells (spacers for unused slots),
//  a lone slider renders a full-width LED ladder row.
// ============================================================

import type { ComponentChildren, CSSProperties } from 'preact';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import { clampOnionCount, clampOnionOpacity, type PhysicsPaintOnionState } from './physicsPaintWorkflowPresentation';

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

export function RightPanelOnionTab(props: {
  onion: PhysicsPaintOnionState;
  onionDisabled?: boolean;
  onOnionChange: (onion: PhysicsPaintOnionState) => void;
}) {
  const onionCount = clampOnionCount(props.onion.count);
  const onionOpacity = clampOnionOpacity(props.onion.opacity);
  const update = (next: Partial<PhysicsPaintOnionState>) => {
    props.onOnionChange({
      ...props.onion,
      ...next,
      count: clampOnionCount(next.count ?? props.onion.count),
      opacity: clampOnionOpacity(next.opacity ?? props.onion.opacity),
    });
  };
  return (
    <div class={`physics-paint-options-tab-panel physics-paint-options-tab-panel-onion physics-paint-onion-tab-panel${props.onionDisabled ? ' disabled-control' : ''}`} role="tabpanel" aria-label="Onion skin controls">
      <label class="physics-paint-onion-toggle-row">
        <input type="checkbox" checked={props.onion.enabled} disabled={props.onionDisabled} onChange={(event) => update({ enabled: (event.currentTarget as HTMLInputElement).checked })} />
        <span>Onion skin</span>
      </label>
      <div class="physics-paint-onion-toggle-grid">
        <label><input type="checkbox" checked={props.onion.previous} disabled={props.onionDisabled} onChange={(event) => update({ previous: (event.currentTarget as HTMLInputElement).checked })} /> Previous</label>
        <label><input type="checkbox" checked={props.onion.next} disabled={props.onionDisabled} onChange={(event) => update({ next: (event.currentTarget as HTMLInputElement).checked })} /> Next</label>
      </div>
      {renderRackRows([
        {
          key: 'physics-onion-count',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-onion-count"
              label="Onion frames"
              value={onionCount}
              onChange={(value) => update({ count: value })}
              step={1}
              min={1}
              max={3}
              disabled={props.onionDisabled}
              ariaLabel="Onion frames"
            />
          ),
        },
        {
          key: 'physics-onion-opacity',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-onion-opacity"
              label="Onion value"
              value={onionOpacity}
              onChange={(value) => update({ opacity: value })}
              step={1}
              min={0}
              max={100}
              disabled={props.onionDisabled}
              ariaLabel="Onion value"
            />
          ),
        },
      ])}
    </div>
  );
}

function clampWiggleValue(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(100, Math.trunc(numeric)));
}

export function RightPanelMotionTab(props: {
  playWiggle: { strokeDeformation: number; strokePosition: number; strokeRotation: number; strokeScale: number };
  onPlayWiggleChange: (wiggle: { strokeDeformation: number; strokePosition: number; strokeRotation: number; strokeScale: number }) => void;
}) {
  return (
    <div class="physics-paint-options-tab-panel physics-paint-options-tab-panel-motion" role="tabpanel" aria-label="Motion controls">
      {renderRackRows([
        {
          key: 'physics-play-deform',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-play-deform"
              label="Deform"
              value={clampWiggleValue(props.playWiggle.strokeDeformation)}
              onChange={(value) => props.onPlayWiggleChange({ ...props.playWiggle, strokeDeformation: clampWiggleValue(value) })}
              step={1}
              min={0}
              max={100}
              ariaLabel="Deform"
            />
          ),
        },
        {
          key: 'physics-play-move',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-play-move"
              label="Move"
              value={clampWiggleValue(props.playWiggle.strokePosition)}
              onChange={(value) => props.onPlayWiggleChange({ ...props.playWiggle, strokePosition: clampWiggleValue(value) })}
              step={1}
              min={0}
              max={100}
              ariaLabel="Move"
            />
          ),
        },
        {
          key: 'physics-play-rotate',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-play-rotate"
              label="Rotate"
              value={clampWiggleValue(props.playWiggle.strokeRotation)}
              onChange={(value) => props.onPlayWiggleChange({ ...props.playWiggle, strokeRotation: clampWiggleValue(value) })}
              step={1}
              min={0}
              max={100}
              ariaLabel="Rotate"
            />
          ),
        },
        {
          key: 'physics-play-scale',
          render: (theme) => (
            <SliderStepper theme={theme}
              id="physics-play-scale"
              label="Scale"
              value={clampWiggleValue(props.playWiggle.strokeScale)}
              onChange={(value) => props.onPlayWiggleChange({ ...props.playWiggle, strokeScale: clampWiggleValue(value) })}
              step={1}
              min={0}
              max={100}
              ariaLabel="Scale"
            />
          ),
        },
      ])}
    </div>
  );
}
