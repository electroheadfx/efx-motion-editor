// ============================================================
//  261230-7c0 — the right-sidebar Color tab sub-tab variant.
//
//  The sidebar Color tab hosts the four colour modes as a `role="tablist"`
//  ("Color modes"): Solid color | Auto color | Photo reveal | Photo spray.
//  261230-7c0 UAT round 1 (artist): the row wears the sidebar tab chrome
//  (`.physics-paint-options-tabs` / `-tab` — full-width rounded-top tabs,
//  active tab connected to the panel below) and each tab stacks its mode
//  glyph over the mode label. It is the no-collapse sibling of the Auto-color
//  menu accordions: the active sub-tab follows aquarelleColorMode() through
//  aquarelleAccordionIdForColorMode (reveal > spray > auto > normal), and a
//  click on an inactive sub-tab calls activateAutoColorMode(id) — the same
//  activation law the accordion summary runs. Clicking the already-active
//  sub-tab is a no-op (no mode change, no persist). The Solid color sub-tab
//  renders the shared RightPanelColorTab; the other three reuse the shared
//  PhysicsPaintAutoColorPanels components (the same panels the menu renders).
//  The Photo spray sub-tab wears the spray gate (`autoColorSprayDisabled`),
//  exactly like the accordion summary.
// ============================================================

import { Image, ImagePlus, SprayCan } from 'lucide-preact';
import { paintStore } from '../../../stores/paintStore';
import { RightPanelColorTab } from './RightPanelColorTab';
import {
  activateAutoColorMode,
  AUTO_COLOR_SUB_TAB_LABELS,
  autoColorSprayDisabled,
  AutoColorPanel,
  PhotoRevealPanel,
  PhotoSprayPanel,
} from './PhysicsPaintAutoColorPanels';
import {
  aquarelleAccordionIdForColorMode,
  aquarelleAutoColorEnabled,
  aquarelleColorMode,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
  type AutoColorAccordionId,
} from './aquarelleAutoColor';

const COLOR_MODE_TAB_IDS: readonly AutoColorAccordionId[] = ['color', 'auto', 'reveal', 'spray'];

export function RightPanelColorModesTab({
  color,
  opacity,
  disabled = false,
  onColorChange,
  onColorCommit,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
}: {
  color: string;
  opacity: number;
  disabled?: boolean;
  onColorChange: (color: string, opacity: number) => void;
  /** 261024-p5q: the ONE commit boundary per picker gesture (delegated to
   *  RightPanelColorTab). */
  onColorCommit?: (color: string, opacity: number) => void;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
}) {
  // Narrow signal reads (efx-preact-reactivity rule 5): one read per signal
  // per render body, no writes here. The three passive void reads keep the
  // sub-tab row subscribed to the colour-mode signals.
  void aquarelleAutoColorEnabled.value;
  void aquarellePhotoRevealEnabled.value;
  void aquarellePhotoSprayEnabled.value;
  const foreground = paintStore.foregroundColor.value;
  const active = aquarelleAccordionIdForColorMode(aquarelleColorMode());

  return (
    <>
      <div
        class="physics-paint-options-tabs physics-paint-color-mode-tabs"
        role="tablist"
        aria-label="Color modes"
      >
        {COLOR_MODE_TAB_IDS.map((id) => {
          const label = AUTO_COLOR_SUB_TAB_LABELS[id];
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={label}
              title={label}
              class={`physics-paint-options-tab physics-paint-color-mode-tab${isActive ? ' active' : ''}`}
              data-color-mode={id}
              disabled={id === 'spray' ? autoColorSprayDisabled(disabled) : disabled}
              onClick={() => {
                if (isActive) return;
                activateAutoColorMode(id);
              }}
            >
              {id === 'color' ? (
                <span
                  class="physics-paint-auto-color-color-dot"
                  style={{ backgroundColor: foreground }}
                  aria-hidden="true"
                />
              ) : id === 'auto' ? (
                <Image size={14} color="#f59e0b" aria-hidden="true" />
              ) : id === 'reveal' ? (
                <ImagePlus size={14} color="#38bdf8" aria-hidden="true" />
              ) : (
                <SprayCan size={14} color="#a78bfa" aria-hidden="true" />
              )}
              <span class="physics-paint-color-mode-tab-label">{label}</span>
            </button>
          );
        })}
      </div>
      <div
        class="physics-paint-color-mode-panel"
        role="tabpanel"
        aria-label={AUTO_COLOR_SUB_TAB_LABELS[active]}
      >
        {active === 'color' ? (
          <RightPanelColorTab
            color={color}
            opacity={opacity}
            disabled={disabled}
            onColorChange={onColorChange}
            onColorCommit={onColorCommit}
          />
        ) : active === 'auto' ? (
          <AutoColorPanel
            disabled={disabled}
            photoSourceAvailable={photoSourceAvailable}
          />
        ) : active === 'reveal' ? (
          <PhotoRevealPanel
            disabled={disabled}
            photoRevealFollowOpacity={photoRevealFollowOpacity}
          />
        ) : (
          <PhotoSprayPanel
            disabled={disabled}
            photoRevealFollowOpacity={photoRevealFollowOpacity}
          />
        )}
      </div>
    </>
  );
}
