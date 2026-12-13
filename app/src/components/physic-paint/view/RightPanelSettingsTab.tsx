// ============================================================
//  RightPanelSettingsTab — the floating Settings sheet's body.
//
//  quick 261207-hnq (D-1): the sheet is TOOL-AWARE. The outer
//  activeModule guard stays pinned (the module-gate source scan anchors
//  the nearest activeModule test before the BrushResponsePanel mount),
//  and INSIDE it the branch is aquarelleActiveTool:
//    'watercolor'    → the unchanged BrushResponsePanel (8 multipliers)
//    'brush'         → the Medium panel (Solid Bristle tuning)
//    water/pen/lift  → neither (null)
// ============================================================

import type { SolidTuning } from '@efxlab/efx-watercolor';
import { activeModule } from '../../shared/activeModule';
import { aquarelleActiveTool } from './aquarelleRecordState';
import { BrushResponsePanel } from './BrushResponsePanel';
import { MediumSettingsPanel } from './MediumSettingsPanel';

export function RightPanelSettingsTab(props: {
  /** quick 261213-tpo (L6): forwarded to the Medium panel's tuning rows —
   *  optional so every existing prop-free mount still compiles. */
  solidTuning?: SolidTuning;
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
} = {}) {
  if (activeModule.value === 'watercolor') {
    if (aquarelleActiveTool.value === 'watercolor') {
      return (
        <div data-testid="right-panel-settings-tab" data-module="watercolor">
          <BrushResponsePanel />
        </div>
      );
    }
    if (aquarelleActiveTool.value === 'brush') {
      return (
        <div data-testid="right-panel-settings-tab" data-module="medium">
          <MediumSettingsPanel
            solidTuning={props.solidTuning}
            onSolidTuningChange={props.onSolidTuningChange}
            onSolidTuningCommit={props.onSolidTuningCommit}
          />
        </div>
      );
    }
  }
  return null;
}
