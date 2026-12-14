// ============================================================
//  RightPanelBrushTab — the restored Brush tab (UI checklist
//  row 6). Water color only.
//
//  261028-k03d: the tab is the brush CATALOG plus the brush
//  response the top bar exposes.
//
//  261029-hy2: the Settings tab is retired. 2026-12-14 (artist's
//  ruling): the Settings entry point is HIDDEN from the Brush tab —
//  the tab is the catalog plus the User responses and Tips sections,
//  nothing else. The cloned Brush size slider and the globals panel
//  are removed — neither control has a second home here (globals
//  stay in the Paint tool tab).
//
//  261018-0ox I-10: adopted into PhysicsPaintRightPanel.
//  The activeModule branch stays inside this tab component.
// ============================================================

import { activeModule } from '../../shared/activeModule';
import { WatercolorBrushLibrary } from './WatercolorBrushLibrary';

export function RightPanelBrushTab() {
  if (activeModule.value === 'watercolor') {
    return (
      <div data-testid="right-panel-brush-tab" data-module="watercolor">
        <div class="physics-paint-brush-tab-body">
          <WatercolorBrushLibrary />
        </div>
      </div>
    );
  }
  return null;
}
