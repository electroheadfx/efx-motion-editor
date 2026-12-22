// ============================================================
//  RightPanelPaperTab — the Paper tab content (UI
//  checklist rows 6/7/10). The display-paper picker (paperPass
//  fond, D-09/D-10/D-12 + PAPER-01/04) — NOT Dry / cuisson.
//  261017-vcn I-04 remainder: paper + background + grain pair.
//  2026-12-07 (artist's ruling): the three emboss-light rows
//  left for their OWN Light tab (RightPanelLightTab) — this
//  tab is Paper only again.
// ============================================================

import { PaperPicker } from './PaperPicker';
import type { StudioBackgroundMode } from '../engine/physicsPaintStudioSettings';

export function RightPanelPaperTab(props: {
  paperId?: string;
  background?: StudioBackgroundMode;
  grainStrength?: number;
  grainScale?: number;
  paperEmboss?: number;
  onPaperIdChange?: (id: string) => void;
  onBackgroundChange?: (mode: StudioBackgroundMode) => void;
  onGrainStrengthChange?: (value: number) => void;
  onGrainScaleChange?: (scale: number) => void;
  onPaperEmbossChange?: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div data-testid="right-panel-paper-tab">
      <PaperPicker
        paperId={props.paperId ?? 'paper/cold-press'}
        background={props.background ?? 'paper/cold-press'}
        grainStrength={props.grainStrength ?? 0.35}
        grainScale={props.grainScale ?? 1}
        paperEmboss={props.paperEmboss ?? 0.3}
        onPaperIdChange={(id) => props.onPaperIdChange?.(id)}
        onBackgroundChange={(mode) => props.onBackgroundChange?.(mode)}
        onGrainStrengthChange={(value) => props.onGrainStrengthChange?.(value)}
        onGrainScaleChange={(scale) => props.onGrainScaleChange?.(scale)}
        onPaperEmbossChange={(value) => props.onPaperEmbossChange?.(value)}
        disabled={props.disabled}
      />
    </div>
  );
}
