// ============================================================
//  RightPanelBrushTab — the restored Brush tab (UI checklist
//  row 6). Water color only.
//
//  261028-k03d: the tab is the brush CATALOG plus the brush
//  response the top bar exposes.
//
//  261029-hy2: the Settings tab is retired; the tab carries the
//  Settings button that opens the floating Settings sheet (the
//  eight response multipliers). 2026-12-07 (artist's ruling): the
//  button rides between the response grid and the User responses
//  section, passed into the catalog as its children. The cloned
//  Brush size slider and the globals panel are removed — neither
//  control has a second home here (globals stay in the Paint tool
//  tab).
//
//  261018-0ox I-10: adopted into PhysicsPaintRightPanel.
//  The activeModule branch stays inside this tab component.
// ============================================================

import { SlidersHorizontal } from 'lucide-preact';
import { activeModule } from '../../shared/activeModule';
import { setAquarelleSettingsModalOpen } from './aquarelleRecordState';
// 261029-hy2 CR-01: the Settings entry point is the ONLY way to recover a
// covered sheet, so it raises unconditionally — including when the setter's
// compare-then-write early-returns on an already-open sheet.
import { SHEET_ID_SETTINGS, bringSheetToFront } from './floatingSheetStack';
import { WatercolorBrushLibrary } from './WatercolorBrushLibrary';

export function RightPanelBrushTab() {
  if (activeModule.value === 'watercolor') {
    return (
      <div data-testid="right-panel-brush-tab" data-module="watercolor">
        <div class="physics-paint-brush-tab-body">
          <WatercolorBrushLibrary>
            <button
              type="button"
              class="physics-paint-text-button physics-paint-brush-tab-settings"
              data-testid="brush-tab-open-settings"
              onClick={() => {
                bringSheetToFront(SHEET_ID_SETTINGS);
                setAquarelleSettingsModalOpen(true);
              }}
            >
              <SlidersHorizontal size={13} aria-hidden="true" />
              Settings
            </button>
          </WatercolorBrushLibrary>
        </div>
      </div>
    );
  }
  return null;
}
