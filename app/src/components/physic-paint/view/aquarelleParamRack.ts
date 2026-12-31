/**
 * quick 261231-lng — the ONE chunk law of SPEC §5: a section's visible
 * sliders lay out in 4-up rack grids (2..4 per row = rack-knob cells; exactly
 * 1 = a full-width LED ladder row), both on the Paint tab and in the Studio
 * modals.
 */
import { SURFACE_BRISTLE_RESPONSE_IDS } from '@efxlab/efx-watercolor';

export interface RackDescriptor {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  ariaLabel: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

/** Chunk a section's visible sliders 4 per row (leftover last). */
export function rackRows<T>(items: readonly T[]): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += 4) rows.push(items.slice(index, index + 4));
  return rows;
}

/** A lone slider takes the full-width LED ladder row; 2..4 are rack knobs. */
export function rackRowTheme(len: number): 'led-ladder' | 'rack-knob' {
  return len === 1 ? 'led-ladder' : 'rack-knob';
}

/** Unused slots in a 2-item rack row render invisible spacers to 4 slots.
 *  quick 261231-lng UAT round 1 (artist): a 3-item row drops the spacer — its
 *  three cells justify across the full row width. */
export function rackSpacerCount(len: number): number {
  return len === 3 ? 0 : 4 - len;
}

/** The top bar's surfaceBrushContext predicate (PhysicsPaintTopBar.tsx 518). */
export function surfaceBrushContextFor(activeTool: string, selectedTipId: string | null): boolean {
  return activeTool === 'brush' && selectedTipId !== null && SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId);
}
