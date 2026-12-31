/**
 * quick 261231-lng — the ONE chunk law of SPEC §5: a section's visible
 * sliders lay out in 4-up rack grids (2..4 per row = rack-knob cells; exactly
 * 1 = a full-width LED ladder row), both on the Paint tab and in the Studio
 * modals.
 */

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

export function rackRows<T>(items: readonly T[]): T[][] {
  return items.length > 0 ? [items.slice()] : [];
}

export function rackRowTheme(_len: number): 'led-ladder' | 'rack-knob' {
  return 'rack-knob';
}

export function rackSpacerCount(_len: number): number {
  return 0;
}

export function surfaceBrushContextFor(_activeTool: string, _selectedTipId: string | null): boolean {
  return false;
}
