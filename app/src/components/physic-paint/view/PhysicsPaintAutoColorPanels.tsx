// ============================================================
//  261230-7c0 — the shared Auto-color mode panels.
//
//  The mode panels (Auto color | Photo reveal | Photo spray) and
//  their logic moved out of the canvas Auto-color menu into this hook-free
//  module so two hosts render the exact same controls:
//    - `PhysicsPaintAutoColorMenu` (the tools-rail FG-thumb dropdown), and
//    - `RightPanelColorModesTab` (the right-sidebar Color tab sub-tabs).
//
//  `AUTO_COLOR_SUB_TAB_LABELS` names the colour modes in one place (four),
//  `activateAutoColorMode(id)` is the summary/tab activation law
//  (Color -> manual paint; Auto color -> enabled + persist once; Photo reveal
//  -> the session-only reveal; Photo spray -> the session-only spray), and
//  `autoColorSprayDisabled(disabled)` is the spray gate shared by the menu
//  summary and the spray panel rows. quick 261230-llr: the Dab brush is NOT a
//  colour mode — it is an independent session-only toggle in the Paint tab.
// ============================================================

import type { ComponentChildren, CSSProperties } from 'preact';
import {
  isBristleResponseId,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
} from '@efxlab/efx-watercolor';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import {
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_RESAMPLE_PX_MAX,
  AUTO_COLOR_SOURCE_VALUES,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarellePhotoRevealOpacity,
  deactivateAquarelleAutoColorForManualPick,
  persistAquarelleAutoColor,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoRevealOpacity,
  setAquarellePhotoSprayEnabled,
  type AutoColorAccordionId,
} from './aquarelleAutoColor';
import {
  aquarelleActiveTool,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTipId,
  setAquarellePhotoTips,
} from './aquarelleRecordState';

// quick 261231-lng UAT round 1 (artist): the Color sub-tab panels take the
// Studio slider themes + the one §5 chunk law — a section's sliders chunk 4
// per row as rack-knob cells (spacers for unused slots), a lone slider is a
// full-width LED ladder row.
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
      return <div key={chunk[0]!.key}>{chunk[0]!.render(theme)}</div>;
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

export const AUTO_COLOR_SUB_TAB_LABELS: Record<AutoColorAccordionId, string> = Object.freeze({
  // 261230-7c0 UAT round 1 (artist): "Color" reads "Solid color" (the manual
  // foreground colour) — shared by the sidebar sub-tabs and the top-pane label.
  color: 'Solid color',
  auto: 'Auto color',
  reveal: 'Photo reveal',
  spray: 'Photo spray',
});

/** 261229-srh activation law: opening an accordion (or a sidebar sub-tab)
 *  activates its colour mode. Color returns to manual paint; Auto color
 *  persists once; Photo reveal and Photo spray are session-only. */
export function activateAutoColorMode(id: AutoColorAccordionId): void {
  if (id === 'color') {
    deactivateAquarelleAutoColorForManualPick();
  } else if (id === 'auto') {
    setAquarelleAutoColorEnabled(true);
    persistAquarelleAutoColor();
  } else if (id === 'reveal') {
    setAquarellePhotoRevealEnabled(true);
  } else if (id === 'spray') {
    setAquarellePhotoSprayEnabled(true);
  }
}

/** 261229-m9x / quick 261230-suy: the spray gate — disabled with the
 *  component, without photo tips availability, on the Lift tool, or for a
 *  null / non-bristle tip (the 9 Medium bristle responses — the 8 surface +
 *  Pen 1B, `isBristleResponseId`).
 *  Reads the signals at call time (the caller's render body owns the read). */
export function autoColorSprayDisabled(disabled: boolean): boolean {
  return (
    disabled ||
    !aquarellePhotoTipsAvailable.value ||
    aquarelleActiveTool.value === 'lift' ||
    aquarelleSelectedTipId.value === null ||
    !isBristleResponseId(aquarelleSelectedTipId.value)
  );
}

export function AutoColorPanel({
  disabled = false,
  photoSourceAvailable = true,
}: {
  disabled?: boolean;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
}) {
  const gridPx = aquarelleAutoColorGridPx.value;
  const source = aquarelleAutoColorSource.value;
  const resamplePx = aquarelleAutoColorResamplePx.value;
  const effectiveSource = photoSourceAvailable ? source : 'canvas';
  return (
    <>
      <div class="physics-paint-auto-color-field">
        <span class="physics-paint-auto-color-caption">Sample size</span>
        <div class="physics-paint-auto-color-segmented-track" role="group" aria-label="Auto-color sample size">
          {AUTO_COLOR_GRID_PX_VALUES.map((value) => (
            <button
              type="button"
              key={value}
              class={`physics-paint-segmented-button${gridPx === value ? ' active' : ''}`}
              aria-pressed={gridPx === value}
              disabled={disabled}
              onClick={() => {
                setAquarelleAutoColorGridPx(value);
                persistAquarelleAutoColor();
              }}
            >
              {value} px
            </button>
          ))}
        </div>
      </div>
      <div class="physics-paint-auto-color-field">
        <span class="physics-paint-auto-color-caption">Sample source</span>
        <div class="physics-paint-auto-color-segmented-track" role="group" aria-label="Auto-color sample source">
          {AUTO_COLOR_SOURCE_VALUES.map((value) => {
            const unavailable = value === 'photo' && !photoSourceAvailable;
            return (
              <button
                type="button"
                key={value}
                class={`physics-paint-segmented-button${effectiveSource === value ? ' active' : ''}`}
                aria-pressed={effectiveSource === value}
                title={value === 'canvas'
                  ? 'Sample the visible canvas (paint included)'
                  : unavailable ? 'No photo script on this key' : 'Sample the photo only'}
                disabled={disabled || unavailable}
                onClick={() => {
                  setAquarelleAutoColorSource(value);
                  persistAquarelleAutoColor();
                }}
              >
                {value === 'canvas' ? 'Canvas' : 'Photo'}
              </button>
            );
          })}
        </div>
      </div>
      <SliderStepper
        label="Re-sample"
        value={resamplePx}
        min={0}
        max={AUTO_COLOR_RESAMPLE_PX_MAX}
        step={1}
        precision={0}
        ariaLabel="Auto-color re-sample distance"
        disabled={disabled}
        theme="led-ladder"
        onChange={(value) => setAquarelleAutoColorResamplePx(value)}
        onCommit={() => persistAquarelleAutoColor()}
      />
    </>
  );
}

export function PhotoRevealPanel({
  disabled = false,
  photoRevealFollowOpacity = null,
}: {
  disabled?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
}) {
  const photoRevealOpacity = aquarellePhotoRevealOpacity.value;
  return (
    <>
      <SliderStepper
        label="Photo opacity"
        value={photoRevealOpacity ?? photoRevealFollowOpacity ?? 0}
        min={0}
        max={100}
        step={1}
        precision={0}
        ariaLabel="Photo reveal opacity override"
        disabled={disabled}
        theme="led-ladder"
        onChange={(value) => setAquarellePhotoRevealOpacity(value)}
        onCommit={() => persistAquarelleAutoColor()}
      />
      <button
        type="button"
        class="physics-paint-auto-color-photo-opacity-reset"
        disabled={disabled || photoRevealOpacity === null}
        title="Follow the compositing opacity"
        onClick={() => {
          setAquarellePhotoRevealOpacity(null);
          persistAquarelleAutoColor();
        }}
      >
        Default
      </button>
    </>
  );
}

export function PhotoSprayPanel({
  disabled = false,
  photoRevealFollowOpacity = null,
}: {
  disabled?: boolean;
  photoRevealFollowOpacity?: number | null;
}) {
  const photoTips = aquarellePhotoTips.value;
  const photoRevealOpacity = aquarellePhotoRevealOpacity.value;
  const sprayGated = autoColorSprayDisabled(disabled);
  return (
    <>
      {renderRackRows([
        {
          key: 'spray-dabs',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Dabs"
              value={photoTips.count}
              min={PHOTO_TIPS_COUNT_MIN}
              max={PHOTO_TIPS_COUNT_MAX}
              step={1}
              precision={0}
              ariaLabel="Photo spray dabs"
              disabled={sprayGated}
              onChange={(value) => setAquarellePhotoTips({ count: value })}
            />
          ),
        },
        {
          key: 'spray-spread',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Spread"
              value={Math.round(photoTips.spread * 100)}
              min={0}
              max={100}
              step={1}
              precision={0}
              ariaLabel="Photo spray spread"
              disabled={sprayGated}
              onChange={(value) => setAquarellePhotoTips({ spread: value / 100 })}
            />
          ),
        },
        {
          key: 'spray-size-jitter',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Size jitter"
              value={Math.round(photoTips.sizeJitter * 100)}
              min={0}
              max={100}
              step={1}
              precision={0}
              ariaLabel="Photo spray size jitter"
              disabled={sprayGated}
              onChange={(value) => setAquarellePhotoTips({ sizeJitter: value / 100 })}
            />
          ),
        },
        {
          key: 'spray-rotation-jitter',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Rotation jitter"
              value={Math.round(photoTips.rotationJitter * 100)}
              min={0}
              max={100}
              step={1}
              precision={0}
              ariaLabel="Photo spray rotation jitter"
              disabled={sprayGated}
              onChange={(value) => setAquarellePhotoTips({ rotationJitter: value / 100 })}
            />
          ),
        },
        {
          key: 'spray-opacity-jitter',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Opacity jitter"
              value={Math.round(photoTips.opacityJitter * 100)}
              min={0}
              max={100}
              step={1}
              precision={0}
              ariaLabel="Photo spray opacity jitter"
              disabled={sprayGated}
              onChange={(value) => setAquarellePhotoTips({ opacityJitter: value / 100 })}
            />
          ),
        },
        {
          // 2026-12-29 orb-2: Cmd + drag on the spray brush is a plain photo
          // print — its Photo opacity is the SAME shared reveal override
          // (aquarellePhotoRevealOpacity), so the row and the Default reset here
          // read and write the Photo reveal value.
          key: 'spray-photo-opacity',
          render: (theme) => (
            <SliderStepper
              theme={theme}
              label="Photo opacity"
              value={photoRevealOpacity ?? photoRevealFollowOpacity ?? 0}
              min={0}
              max={100}
              step={1}
              precision={0}
              ariaLabel="Photo reveal opacity override"
              disabled={disabled}
              onChange={(value) => setAquarellePhotoRevealOpacity(value)}
              onCommit={() => persistAquarelleAutoColor()}
            />
          ),
        },
      ])}
      <button
        type="button"
        class="physics-paint-auto-color-photo-opacity-reset"
        disabled={disabled || photoRevealOpacity === null}
        title="Follow the compositing opacity"
        onClick={() => {
          setAquarellePhotoRevealOpacity(null);
          persistAquarelleAutoColor();
        }}
      >
        Default
      </button>
    </>
  );
}
