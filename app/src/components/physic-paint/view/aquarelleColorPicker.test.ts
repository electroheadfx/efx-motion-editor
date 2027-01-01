// ============================================================
//  261030-cnq Task 1 — the Studio color picker (eyedropper).
//
//  Pure-module contract for the pick law: straight-alpha
//  source-over compositing bottom→top, the transmittance →
//  pigment conversion the display path already uses
//  (`lib/rasterAlpha.ts`), the normalized `#rrggbb` output, and
//  the two-signal picker state. Wiring is pinned with
//  readFileSync literals (the repo's established style).
//  No DOM, no Preact components.
// ============================================================

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { effect } from '@preact/signals';
import { aquarelleActiveTool, setAquarelleTool } from './aquarelleRecordState';
import { aquarelleSelectMode, setAquarelleSelectMode } from './aquarelleStrokeSelection';
import {
  PICK_MIN_ALPHA,
  aquarellePickerActive,
  aquarellePickerAltHeld,
  aquarellePickerLatched,
  compositePickLayers,
  compositeRgbaOver,
  disarmAquarellePicker,
  isAquarellePickerArmed,
  rgbaToHex,
  sampleAquarelleStackColor,
  sampleAquarelleStackColorGrid,
  setAquarellePickerAltHeld,
  setAquarellePickerLatched,
  toggleAquarellePickerLatched,
  transmittancePixelToPigment,
  type PickRgba,
} from './aquarelleColorPicker';
import {
  AUTO_COLOR_GRID_PX_DEFAULT,
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_SOURCE_DEFAULT,
  AUTO_COLOR_SOURCE_VALUES,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorSource,
  normalizeAutoColorGridPx,
  normalizeAutoColorSource,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorSource,
} from './aquarelleAutoColor';
import { photoPixelAt } from './aquarellePhotoPick';
import {
  enterPathEdit,
  enterVectorPen,
  exitPathEdit,
  pathEditMutationId,
  resetForStudioOpen,
  setVectorAnchorSelection,
  vectorAnchorSelection,
  vectorPenActive,
} from './vectorPathSession';

const OPAQUE_BLACK: PickRgba = { r: 0, g: 0, b: 0, a: 1 };
const TRANSPARENT: PickRgba = { r: 0, g: 0, b: 0, a: 0 };

/** Count how many times a read runs — an `effect()` re-runs only on a REAL write. */
function countRuns(read: () => unknown): { runs: () => number; dispose: () => void } {
  let runs = 0;
  const dispose = effect(() => {
    void read();
    runs += 1;
  });
  return { runs: () => runs, dispose };
}

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

beforeEach(() => {
  disarmAquarellePicker();
  aquarelleAutoColorEnabled.value = false;
  aquarelleAutoColorGridPx.value = AUTO_COLOR_GRID_PX_DEFAULT;
});

describe('compositeRgbaOver — straight-alpha source-over', () => {
  it('an opaque top layer replaces the base completely', () => {
    const result = compositeRgbaOver(OPAQUE_BLACK, { r: 255, g: 0, b: 0, a: 1 });
    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it('a fully transparent top layer leaves the base unchanged', () => {
    const result = compositeRgbaOver({ r: 12, g: 34, b: 56, a: 0.5 }, TRANSPARENT);
    expect(result.r).toBeCloseTo(12);
    expect(result.g).toBeCloseTo(34);
    expect(result.b).toBeCloseTo(56);
    expect(result.a).toBeCloseTo(0.5);
  });

  it('composites 50% white over opaque black to mid grey at full opacity', () => {
    const result = compositeRgbaOver(OPAQUE_BLACK, { r: 255, g: 255, b: 255, a: 0.5 });
    expect(result.a).toBeCloseTo(1);
    expect(Math.round(result.r)).toBe(128);
    expect(Math.round(result.g)).toBe(128);
    expect(Math.round(result.b)).toBe(128);
  });

  it('two empty layers stay empty', () => {
    expect(compositeRgbaOver(TRANSPARENT, TRANSPARENT)).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });
});

describe('compositePickLayers — bottom→top fold', () => {
  it('respects bottom→top order so an opaque upper layer wins', () => {
    const result = compositePickLayers([
      { r: 0, g: 0, b: 255, a: 1 },
      { r: 255, g: 0, b: 0, a: 1 },
    ]);
    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it('skips null layers', () => {
    const result = compositePickLayers([null, { r: 10, g: 20, b: 30, a: 1 }, null]);
    expect(result).toEqual({ r: 10, g: 20, b: 30, a: 1 });
  });

  it('returns a fully transparent composite for an empty or all-null list', () => {
    expect(compositePickLayers([])).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(compositePickLayers([null, null]).a).toBe(0);
    // The empty composite is rejected by the pick floor — never a black pick.
    expect(compositePickLayers([null, null]).a).toBeLessThan(PICK_MIN_ALPHA);
  });
});

describe('transmittancePixelToPigment — the display-path law (rasterAlpha.ts)', () => {
  it('a fully white transmittance pixel is no pigment', () => {
    expect(transmittancePixelToPigment(255, 255, 255)).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it('a pure red transmittance pixel is fully opaque pure red pigment', () => {
    const result = transmittancePixelToPigment(255, 0, 0);
    expect(result.a).toBeCloseTo(1);
    expect(result.r).toBeCloseTo(255);
    expect(result.g).toBeCloseTo(0);
    expect(result.b).toBeCloseTo(0);
  });

  it('a light wash converts to the same pigment alpha the display path computes', () => {
    // min = 180 → alpha = 75/255; the only non-min channel saturates to 255.
    const result = transmittancePixelToPigment(255, 180, 180);
    expect(result.a).toBeCloseTo(75 / 255);
    expect(result.r).toBeCloseTo(255);
    expect(result.g).toBeCloseTo(0);
    expect(result.b).toBeCloseTo(0);
  });

  it('a near-min channel keeps its proportional pigment weight', () => {
    // (c - min) * 255 / (255 - min) — the rasterAlpha.ts scale, unrounded.
    const result = transmittancePixelToPigment(200, 180, 180);
    expect(result.a).toBeCloseTo(75 / 255);
    expect(result.r).toBeCloseTo((20 * 255) / 75);
    expect(result.g).toBeCloseTo(0);
    expect(result.b).toBeCloseTo(0);
  });
});

describe('rgbaToHex — the one normalized color string', () => {
  it('emits lower-case zero-padded #rrggbb', () => {
    expect(rgbaToHex({ r: 255, g: 0, b: 0, a: 1 })).toBe('#ff0000');
    expect(rgbaToHex({ r: 10, g: 20, b: 30, a: 0.5 })).toBe('#0a141e');
  });

  it('clamps out-of-range channels and rounds fractions', () => {
    expect(rgbaToHex({ r: -5, g: 300, b: 12.6, a: 1 })).toBe('#00ff0d');
    expect(rgbaToHex({ r: 127.5, g: 127.4, b: 0, a: 1 })).toBe('#807f00');
  });

  it('never emits an alpha channel — straight-alpha picks read as solid color', () => {
    expect(rgbaToHex({ r: 1, g: 2, b: 3, a: 0.2 })).toBe('#010203');
  });
});

describe('picker state — two signals, one active verdict', () => {
  it('defaults to disarmed', () => {
    expect(aquarellePickerLatched.value).toBe(false);
    expect(aquarellePickerAltHeld.value).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);
  });

  it('disarm clears both the latch and the Alt hold', () => {
    setAquarellePickerAltHeld(true);
    setAquarellePickerLatched(true);
    expect(aquarellePickerActive.value).toBe(true);
    disarmAquarellePicker();
    expect(aquarellePickerLatched.value).toBe(false);
    expect(aquarellePickerAltHeld.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);
  });

  it('a repeated same-value set keeps the value (compare-then-write)', () => {
    setAquarellePickerAltHeld(true);
    const afterFirst = aquarellePickerAltHeld;
    setAquarellePickerAltHeld(true);
    expect(aquarellePickerAltHeld).toBe(afterFirst);
    expect(aquarellePickerAltHeld.value).toBe(true);
  });

  it('toggling the latch twice returns to disarmed', () => {
    toggleAquarellePickerLatched();
    expect(aquarellePickerLatched.value).toBe(true);
    expect(aquarellePickerActive.value).toBe(true);
    toggleAquarellePickerLatched();
    expect(aquarellePickerLatched.value).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);
  });

  it('releasing Alt alone disarms a held (non-latched) picker', () => {
    setAquarellePickerAltHeld(true);
    expect(isAquarellePickerArmed()).toBe(true);
    setAquarellePickerAltHeld(false);
    expect(isAquarellePickerArmed()).toBe(false);
    expect(aquarellePickerLatched.value).toBe(false);
  });
});

describe('disarm laws — a paint tool or Move/Edit leaves the picker', () => {
  afterEach(() => {
    setAquarelleSelectMode(false);
    setAquarelleTool('brush');
  });

  it('a paint-tool pick disarms a latched picker even when the tool is already active', () => {
    setAquarelleTool('brush');
    setAquarellePickerLatched(true);
    expect(isAquarellePickerArmed()).toBe(true);
    setAquarelleTool('brush');
    // The equality early-return must not swallow the disarm.
    expect(aquarellePickerLatched.value).toBe(false);
    expect(aquarellePickerActive.value).toBe(false);
  });

  it('a paint-tool pick keeps the active tool compare-then-write', () => {
    setAquarelleTool('blender');
    expect(aquarelleActiveTool.value).toBe('blender');
    setAquarelleTool('water');
    expect(aquarelleActiveTool.value).toBe('water');
  });

  it('entering Move/Edit disarms the picker', () => {
    setAquarellePickerLatched(true);
    setAquarelleSelectMode(true);
    expect(aquarelleSelectMode.value).toBe(true);
    expect(aquarellePickerLatched.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);
  });

  it('leaving Move/Edit leaves the picker untouched', () => {
    setAquarelleSelectMode(true);
    setAquarelleSelectMode(false);
    setAquarellePickerLatched(true);
    setAquarelleSelectMode(false);
    expect(aquarellePickerLatched.value).toBe(true);
  });
});

// 61-17 (G-6): the picker latch releases the vector pen and any open path edit
// on its ENTRY edge — the vector overlay draws above the sheet and would
// swallow a latched pick. Disarming is a release path and must touch neither.
describe('61-17 G-6 the picker latch releases the vector pen', () => {
  afterEach(() => {
    resetForStudioOpen();
    disarmAquarellePicker();
  });

  it('latching the picker releases the vector pen and arms the picker', () => {
    enterVectorPen();
    expect(vectorPenActive.peek()).toBe(true);

    setAquarellePickerLatched(true);

    expect(vectorPenActive.peek()).toBe(false);
    expect(aquarellePickerLatched.peek()).toBe(true);
    expect(isAquarellePickerArmed()).toBe(true);
  });

  it('latching the picker closes an open path edit and clears its anchor selection', () => {
    enterPathEdit('m17');
    setVectorAnchorSelection([0, 2]);
    expect(pathEditMutationId.peek()).toBe('m17');

    setAquarellePickerLatched(true);

    expect(pathEditMutationId.peek()).toBeNull();
    expect(vectorAnchorSelection.peek()).toEqual([]);
    expect(aquarellePickerLatched.peek()).toBe(true);
  });

  it('disarmAquarellePicker touches neither the pen nor the path edit', () => {
    enterVectorPen();
    disarmAquarellePicker();
    expect(vectorPenActive.peek()).toBe(true);

    enterPathEdit('m23');
    setVectorAnchorSelection([1]);
    disarmAquarellePicker();
    expect(pathEditMutationId.peek()).toBe('m23');
    expect(vectorAnchorSelection.peek()).toEqual([1]);
  });

  it('a repeated latch notifies the picker once and the pen never', () => {
    const penRuns = countRuns(() => vectorPenActive.value);
    const pickerRuns = countRuns(() => aquarellePickerLatched.value);
    try {
      setAquarellePickerLatched(true);
      setAquarellePickerLatched(true);
      // One initial run + exactly one real write; the pen was already off.
      expect(pickerRuns.runs()).toBe(2);
      expect(penRuns.runs()).toBe(1);
    } finally {
      penRuns.dispose();
      pickerRuns.dispose();
    }
  });
});

// 61-23 (G-19): an open vector path edit outranks the picker. `enterPathEdit`
// already disarms it (61-17), but Alt is ALSO the path edit's handle-break
// modifier, so the Alt keydown re-armed the temporary picker and the Pipette
// visor reappeared over the canvas. The ONE armed verdict stops at an open edit,
// so no consumer needs its own guard.
describe('61-23 G-19 the open path edit outranks the picker', () => {
  afterEach(() => {
    exitPathEdit();
    disarmAquarellePicker();
  });

  it('routes both the visor gate and the pick seam to false while Alt is held during an edit', () => {
    pathEditMutationId.value = 'm17';
    aquarellePickerAltHeld.value = true;

    expect(aquarellePickerActive.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);
  });

  it('is not Alt-specific — a latched pick is likewise false during an edit', () => {
    pathEditMutationId.value = 'm17';
    aquarellePickerLatched.value = true;

    expect(aquarellePickerActive.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);
  });

  it('reads the edit lifetime, never a one-shot latch — the verdict returns true when the edit closes', () => {
    // Alt held BEFORE the edit opens. The latch is written directly here
    // because `enterPathEdit` disarms the picker on its own entry edge (61-17);
    // this case isolates the guard's lifetime semantics from that entry edge.
    setAquarellePickerAltHeld(true);
    expect(aquarellePickerActive.value).toBe(true);

    pathEditMutationId.value = 'm17';
    expect(aquarellePickerActive.value).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);

    pathEditMutationId.value = null;
    expect(aquarellePickerActive.value).toBe(true);
    expect(isAquarellePickerArmed()).toBe(true);
  });

  it('an Alt keydown during an edit writes nothing and notifies no subscriber', () => {
    pathEditMutationId.value = 'm17';
    const runs = countRuns(() => aquarellePickerAltHeld.value);
    try {
      setAquarellePickerAltHeld(true);

      expect(aquarellePickerAltHeld.peek()).toBe(false);
      // The initial read only — the refused write notifies nothing.
      expect(runs.runs()).toBe(1);
    } finally {
      runs.dispose();
    }
  });

  it('never swallows a release — a stale Alt still clears, an already-false release is the compare-then-write no-op', () => {
    pathEditMutationId.value = 'm17';
    // A stale writer armed Alt directly while the edit is open: the release
    // must still land, or the picker would stay armed past the edit.
    aquarellePickerAltHeld.value = true;
    setAquarellePickerAltHeld(false);
    expect(aquarellePickerAltHeld.peek()).toBe(false);

    // Already false: the shipped compare-then-write returns before the guard.
    const runs = countRuns(() => aquarellePickerAltHeld.value);
    try {
      setAquarellePickerAltHeld(false);
      expect(runs.runs()).toBe(1);
    } finally {
      runs.dispose();
    }
  });

  it('arms again after the edit closes with one real write', () => {
    pathEditMutationId.value = 'm17';
    setAquarellePickerAltHeld(true);
    expect(aquarellePickerAltHeld.peek()).toBe(false);

    exitPathEdit();
    const runs = countRuns(() => aquarellePickerAltHeld.value);
    try {
      setAquarellePickerAltHeld(true);

      expect(aquarellePickerAltHeld.peek()).toBe(true);
      expect(aquarellePickerActive.value).toBe(true);
      expect(isAquarellePickerArmed()).toBe(true);
      // The initial read plus exactly one real write.
      expect(runs.runs()).toBe(2);
    } finally {
      runs.dispose();
    }
  });

  it('re-pins both shipped 61-17 directions around the guard', () => {
    // Entry edge: enterPathEdit still disarms the picker.
    setAquarellePickerAltHeld(true);
    expect(aquarellePickerAltHeld.peek()).toBe(true);
    enterPathEdit('m17');
    expect(pathEditMutationId.peek()).toBe('m17');
    expect(aquarellePickerAltHeld.peek()).toBe(false);
    expect(isAquarellePickerArmed()).toBe(false);

    // The latch's own entry edge still closes the open edit.
    setAquarellePickerLatched(true);
    expect(pathEditMutationId.peek()).toBeNull();
    expect(isAquarellePickerArmed()).toBe(true);
  });
});

// T-61-60: the latch leaf is the picker's ONLY sibling import, so no future
// edit can recreate the evaluation cycle the one-way edge exists to prevent.
// 61-23 extends — never weakens — the pin: the second line still names the
// dependency-free leaf, now carrying `pathEditMutationId` for the G-19 guard.
describe('the picker module keeps its one-way edge (T-61-60)', () => {
  const pickerSrc = readFileSync(resolve(__dirname, './aquarelleColorPicker.ts'), 'utf8');

  it('imports only the signals runtime and the dependency-free latch leaf', () => {
    const importLines = pickerSrc.split('\n').filter((line) => line.startsWith('import '));
    expect(importLines).toEqual([
      "import { computed, signal } from '@preact/signals';",
      "import { exitPathEdit, exitVectorPen, pathEditMutationId } from './vectorPathLatches';",
    ]);
  });
});

describe('wiring pins — the pick is consumed at the canvas-stack capture phase', () => {
  it('the Studio view consumes a pick before the Roto edit intent', () => {
    const view = readFileSync(resolve(__dirname, './PhysicsPaintStudioView.tsx'), 'utf8');
    expect(view).toContain('if (props.onColorPick?.(event, event.currentTarget as HTMLElement))');
    expect(view).toContain('onColorPick?: (event: PointerEvent, stack: HTMLElement) => boolean;');
  });

  it('the Studio passes the pick handler into the canvas stack', () => {
    const studio = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');
    expect(studio).toContain('onColorPick: handleAquarelleColorPick');
  });

  it('the left rail renders the Picker button outside the paint-tool row', () => {
    const rail = readFileSync(resolve(__dirname, './PhysicsPaintToolRail.tsx'), 'utf8');
    expect(rail).toContain('data-testid="aquarelle-picker-toggle"');
    // The picker is a host tool — never a member of the paint-tool union.
    expect(rail).not.toContain("id: 'picker'");
  });
});

describe('photo pointer mapping (UAT round 3)', () => {
  const placement = {
    imageWidth: 200,
    imageHeight: 100,
    centerU: 0.5,
    centerV: 0.5,
    widthU: 0.5,
    heightV: 0.25,
    rotationDeg: 0,
    scaleX: 1,
    scaleY: 1,
  };

  it('maps a point inside the photo to its source pixel', () => {
    expect(photoPixelAt(placement, 0.5, 0.5)).toEqual({ x: 100, y: 50 });
    expect(photoPixelAt(placement, 0.3, 0.4)).toEqual({ x: 20, y: 10 });
  });

  it('rejects points outside the photo rect', () => {
    expect(photoPixelAt(placement, 0.1, 0.5)).toBeNull();
    expect(photoPixelAt(placement, 0.5, 0.9)).toBeNull();
  });

  it('inverts the transform rotation', () => {
    // A point to the RIGHT of center maps to the image's TOP edge at 90°.
    expect(photoPixelAt({ ...placement, rotationDeg: 90 }, 0.6, 0.5)).toEqual({ x: 100, y: 10 });
  });

  it('rejects a degenerate scale', () => {
    expect(photoPixelAt({ ...placement, scaleX: 0 }, 0.5, 0.5)).toBeNull();
  });
});

describe('wiring pins — UAT round 2/3 (visor, photo sampling, slider hit area)', () => {
  it('the picker pointer is a lucide Pipette visor above the tracks group', () => {
    const view = readFileSync(resolve(__dirname, './PhysicsPaintStudioView.tsx'), 'utf8');
    expect(view).toContain('<AquarellePickerVisor');
    const visor = readFileSync(resolve(__dirname, './AquarellePickerVisor.tsx'), 'utf8');
    expect(visor).toContain("import { Pipette } from 'lucide-preact'");
    expect(visor).toContain('<Pipette size={20} />');
    // No hand-embedded cursor asset: the OS cursor is `none` on the sheet and
    // the brush ring must step aside while armed.
    const layer = readFileSync(resolve(__dirname, '../engine/AquarelleCanvasLayer.tsx'), 'utf8');
    expect(layer).toContain('if (aquarellePickerActive.value) return null;');
    // The Alt arming listeners must be CAPTURE-phase: a focused Studio dialog
    // stops keydown propagation and would otherwise keep Alt from ever arming
    // the picker.
    const hook = readFileSync(resolve(__dirname, '../hooks/useAquarelleColorPicker.ts'), 'utf8');
    expect(hook).toContain("window.addEventListener('keydown', handleKeyDown, true)");
    expect(hook).toContain("window.addEventListener('keyup', handleKeyUp, true)");
    const css = readFileSync(resolve(__dirname, '../physicsPaintStudio.css'), 'utf8');
    expect(css).toContain('.physics-paint-picker-visor');
    expect(css).not.toContain('data:image/png;base64');
  });

  it('the pick samples the store composite and prefers a photo layer', () => {
    const studio = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');
    expect(studio).toContain('const record = physicPaintStore.getFlattenedFrameExcluding(');
    expect(studio).toContain('beneathCanvas = record && !record.transmittance');
    expect(studio).toContain('createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight)');
    const picker = readFileSync(resolve(__dirname, './aquarelleColorPicker.ts'), 'utf8');
    expect(picker).toContain('input.beneathCanvas');
    expect(picker).toContain('input.photoSampler?.(u, v)');
    expect(picker).toContain('.physics-paint-reference-ghost canvas');
  });

  it('the photo-reference slider rows use the shared Studio SliderStepper, not a custom range input', () => {
    const css = readFileSync(resolve(__dirname, '../physicsPaintStudio.css'), 'utf8');
    // quick 261219-p9u: the old custom range input (and its 80px-stub fix) is gone.
    expect(css).not.toContain('physics-paint-photo-reference-slider-input');
    // The whole dialog opts out of the global button uppercase.
    expect(css).toContain('.physics-paint-photo-reference-dialog button,');
    expect(css).toContain('.physics-paint-photo-reference-dialog .physics-paint-photo-reference-label {');
    expect(css).toContain('text-transform: none;');
    const dialog = readFileSync(resolve(__dirname, './PhysicsPaintPhotoReferenceDialog.tsx'), 'utf8');
    // quick 261231-lng: the themed dialogs also pull the SliderTheme type.
    expect(dialog).toContain("import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';");
    expect(dialog).toContain('class="physics-paint-photo-reference-slider-field"');
    expect(dialog).not.toContain('BipolarSlider');
    expect(dialog).not.toContain('type="range"');
  });
});

// Quick 261217-lze — Auto-color: a 2×2 / 4×4 / 16×16 CSS-px grid centred on
// the press point, per-cell bottom→top composite (the pipette's law), then an
// alpha-weighted (premultiplied) mean across the cells.
describe('sampleAquarelleStackColorGrid — 2/4/16 CSS-px grid around the pointer', () => {
  function makeFakeCanvas(
    width: number,
    height: number,
    pixelAt: (x: number, y: number) => [number, number, number, number],
  ): HTMLCanvasElement {
    return {
      width,
      height,
      getContext: () => ({
        getImageData(x: number, y: number, w: number, h: number) {
          const data = new Uint8ClampedArray(w * h * 4);
          for (let j = 0; j < h; j += 1) {
            for (let i = 0; i < w; i += 1) {
              const [r, g, b, a] = pixelAt(x + i, y + j);
              const offset = (j * w + i) * 4;
              data[offset] = r;
              data[offset + 1] = g;
              data[offset + 2] = b;
              data[offset + 3] = a;
            }
          }
          return { data };
        },
      }),
    } as unknown as HTMLCanvasElement;
  }

  function makeStack(): HTMLElement {
    return {
      querySelector: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    } as unknown as HTMLElement;
  }

  // 100×100 transmittance sheet: x < 40 red pigment, x >= 40 blue pigment.
  const boundaryPaint = () =>
    makeFakeCanvas(100, 100, (x) => (x < 40 ? [255, 0, 0, 255] : [0, 0, 255, 255]));

  it('two-colour boundary: 2 px and 4 px read blue, 16 px averages to #60009f', () => {
    const paintCanvas = boundaryPaint();
    const stack = makeStack();
    expect(sampleAquarelleStackColorGrid({ stack, clientX: 42, clientY: 50, gridPx: 2, paintCanvas })).toBe('#0000ff');
    expect(sampleAquarelleStackColorGrid({ stack, clientX: 42, clientY: 50, gridPx: 4, paintCanvas })).toBe('#0000ff');
    expect(sampleAquarelleStackColorGrid({ stack, clientX: 42, clientY: 50, gridPx: 16, paintCanvas })).toBe('#60009f');
  });

  it('premultiplied mean: transparent cells do not darken the average', () => {
    // 8 opaque white cells + 8 transparent cells → avgA 0.5, channels stay 255.
    // A per-channel average would give #808080.
    const beneathCanvas = makeFakeCanvas(100, 100, (x) =>
      x < 50 ? [255, 255, 255, 255] : [0, 0, 0, 0],
    );
    const hex = sampleAquarelleStackColorGrid({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      gridPx: 4,
      paintCanvas: null,
      beneathCanvas,
    });
    expect(hex).toBe('#ffffff');
  });

  it('an empty sample returns null, never #000000', () => {
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        paintCanvas: null,
      }),
    ).toBeNull();
  });

  it('photo source: a photo layer wins outright and a malformed photo hex is ignored', () => {
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: null,
        photoSampler: () => '#123456',
      }),
    ).toBe('#123456');
    // A malformed photo hex is no photo cell: with nothing visible there the
    // sample is empty (null), never a parse artifact.
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: null,
        photoSampler: () => '#12',
      }),
    ).toBeNull();
  });

  it('photo source: paint on top of the photo is never read — photo cell wins', () => {
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: boundaryPaint(),
        photoSampler: () => '#123456',
      }),
    ).toBe('#123456');
  });

  it('photo source: a no-photo cell answers from the visible composite (canvas law)', () => {
    // UAT round 3 (2026-12-18): a no-photo cell used to contribute nothing, so
    // the pick came back null and the colour stayed at the previous photo
    // colour — painting on the white paper kept painting the photo colour.
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: boundaryPaint(),
        photoSampler: () => null,
      }),
    ).toBe('#0000ff');
    // No photo pixel and nothing visible → still an empty sample (null).
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: null,
        photoSampler: () => null,
      }),
    ).toBeNull();
  });

  it('canvas source (default): the visible composite wins — paint over the photo is read', () => {
    const paintCanvas = makeFakeCanvas(100, 100, () => [255, 0, 0, 255]);
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'canvas',
        paintCanvas,
        photoSampler: () => '#123456',
      }),
    ).toBe('#ff0000');
    // Omitting source is the canvas law too.
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        paintCanvas,
        photoSampler: () => '#123456',
      }),
    ).toBe('#ff0000');
  });

  it('canvas source: an opaque paint layer covers the beneath composite', () => {
    const beneathCanvas = makeFakeCanvas(100, 100, () => [0, 0, 255, 255]);
    const paintCanvas = makeFakeCanvas(100, 100, () => [255, 0, 0, 255]);
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'canvas',
        paintCanvas,
        beneathCanvas,
      }),
    ).toBe('#ff0000');
  });

  it('cells outside the canvas are skipped (counted as transparent)', () => {
    const paintCanvas = makeFakeCanvas(100, 100, () => [255, 0, 0, 255]);
    // 10×10 of 256 cells fall inside → avgA 0.39 ≥ PICK_MIN_ALPHA.
    expect(
      sampleAquarelleStackColorGrid({ stack: makeStack(), clientX: 2, clientY: 2, gridPx: 16, paintCanvas }),
    ).toBe('#ff0000');
  });

  it('the grid is centred on the pointer (not corner-anchored)', () => {
    // A corner-anchored 16 px grid would read x 42..57 (all blue) → '#0000ff';
    // the centred grid reaches 6 red columns 34..39.
    const paintCanvas = boundaryPaint();
    expect(
      sampleAquarelleStackColorGrid({ stack: makeStack(), clientX: 42, clientY: 50, gridPx: 16, paintCanvas }),
    ).toBe('#60009f');
  });
});

describe('aquarelleAutoColor — defaults, normalization, compare-then-write', () => {
  afterEach(() => {
    aquarelleAutoColorEnabled.value = false;
    aquarelleAutoColorGridPx.value = AUTO_COLOR_GRID_PX_DEFAULT;
    aquarelleAutoColorSource.value = AUTO_COLOR_SOURCE_DEFAULT;
  });

  it('defaults to OFF with a 4 px grid and the canvas source', () => {
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorGridPx.peek()).toBe(AUTO_COLOR_GRID_PX_DEFAULT);
    expect(aquarelleAutoColorSource.peek()).toBe(AUTO_COLOR_SOURCE_DEFAULT);
    expect(AUTO_COLOR_GRID_PX_DEFAULT).toBe(4);
    expect(AUTO_COLOR_SOURCE_DEFAULT).toBe('canvas');
    expect([...AUTO_COLOR_GRID_PX_VALUES]).toEqual([2, 4, 16]);
    expect([...AUTO_COLOR_SOURCE_VALUES]).toEqual(['canvas', 'photo']);
  });

  it('normalizeAutoColorSource keeps canvas/photo and clamps everything else to canvas', () => {
    expect(normalizeAutoColorSource('canvas')).toBe('canvas');
    expect(normalizeAutoColorSource('photo')).toBe('photo');
    expect(normalizeAutoColorSource(undefined)).toBe('canvas');
    expect(normalizeAutoColorSource(null)).toBe('canvas');
    expect(normalizeAutoColorSource('paint')).toBe('canvas');
    expect(normalizeAutoColorSource(2)).toBe('canvas');
  });

  it('setAquarelleAutoColorSource is compare-then-write', () => {
    const runs = countRuns(() => aquarelleAutoColorSource.value);
    try {
      setAquarelleAutoColorSource('canvas');
      expect(runs.runs()).toBe(1);
      setAquarelleAutoColorSource('photo');
      expect(runs.runs()).toBe(2);
      setAquarelleAutoColorSource('photo');
      expect(runs.runs()).toBe(2);
      expect(aquarelleAutoColorSource.peek()).toBe('photo');
    } finally {
      runs.dispose();
    }
  });

  it('normalizeAutoColorGridPx keeps 2/4/16 and clamps everything else to 4', () => {
    expect(normalizeAutoColorGridPx(2)).toBe(2);
    expect(normalizeAutoColorGridPx(4)).toBe(4);
    expect(normalizeAutoColorGridPx(16)).toBe(16);
    expect(normalizeAutoColorGridPx(undefined)).toBe(4);
    expect(normalizeAutoColorGridPx(3)).toBe(4);
    expect(normalizeAutoColorGridPx(99)).toBe(4);
    expect(normalizeAutoColorGridPx(NaN)).toBe(4);
  });

  it('setAquarelleAutoColorEnabled is compare-then-write', () => {
    const runs = countRuns(() => aquarelleAutoColorEnabled.value);
    try {
      setAquarelleAutoColorEnabled(true);
      setAquarelleAutoColorEnabled(true);
      expect(aquarelleAutoColorEnabled.peek()).toBe(true);
      expect(runs.runs()).toBe(2);
      setAquarelleAutoColorEnabled(false);
      expect(runs.runs()).toBe(3);
    } finally {
      runs.dispose();
    }
  });

  it('setAquarelleAutoColorGridPx is compare-then-write', () => {
    const runs = countRuns(() => aquarelleAutoColorGridPx.value);
    try {
      setAquarelleAutoColorGridPx(4);
      expect(runs.runs()).toBe(1);
      setAquarelleAutoColorGridPx(16);
      expect(runs.runs()).toBe(2);
      setAquarelleAutoColorGridPx(16);
      expect(runs.runs()).toBe(2);
      expect(aquarelleAutoColorGridPx.peek()).toBe(16);
    } finally {
      runs.dispose();
    }
  });
});

// Quick 261217-lze — wiring pins (readFileSync literals, repo style).
describe('wiring pins — auto-color (quick 261217-lze)', () => {
  it('the Studio view declares and calls onAutoColorSample between the block gate and the intent', () => {
    const view = readFileSync(resolve(__dirname, './PhysicsPaintStudioView.tsx'), 'utf8');
    expect(view).toContain('onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;');
    expect(view).toContain('props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);');
    const blockStart = view.indexOf('if (props.blockPaintPointerDown?.(event)) {');
    const autoColorStart = view.indexOf('props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);');
    const intentStart = view.indexOf('props.onInputIntent?.(event);');
    expect(blockStart).toBeGreaterThan(-1);
    expect(autoColorStart).toBeGreaterThan(blockStart);
    expect(intentStart).toBeGreaterThan(autoColorStart);
  });

  it('the Studio wires the handler and the synchronous live-pigment push', () => {
    const studio = readFileSync(resolve(__dirname, '../PhysicsPaintStudio.tsx'), 'utf8');
    expect(countOccurrences(studio, 'onAutoColorSample: handleAquarelleAutoColorSample,')).toBe(1);
    // quick 261227-ikj: the press handler and the move capture seam are the two
    // call sites of the grid sampler / source fallback. quick 270101-fsi: the
    // press handler is the single live-pigment push — the move seam carries the
    // per-sample pigment on the sample (onSamplePigment) and records a dense
    // colorStops entry instead.
    expect(countOccurrences(studio, 'sampleAquarelleStackColorGrid(')).toBe(2);
    expect(countOccurrences(studio, 'const requestedSource = aquarelleAutoColorSource.peek();')).toBe(2);
    expect(countOccurrences(studio, 'source: effectiveSource,')).toBe(2);
    expect(countOccurrences(studio, 'photoSampler: photoSourceSampler,')).toBe(1);
    expect(countOccurrences(studio, 'photoSampler: frozen.photoSourceSampler,')).toBe(1);
    expect(countOccurrences(studio, 'includeHiddenReference: true')).toBe(1);
    expect(countOccurrences(studio, 'pushAquarelleLivePigment(hex)')).toBe(1);
    expect(countOccurrences(studio, 'if (!aquarelleAutoColorEnabled.peek()) return;')).toBe(1);
  });

  it('aquarelleRecordState exposes the live-pigment sink', () => {
    const record = readFileSync(resolve(__dirname, './aquarelleRecordState.ts'), 'utf8');
    expect(countOccurrences(record, 'registerAquarelleLivePigmentSink(')).toBe(1);
    expect(countOccurrences(record, 'pushAquarelleLivePigment(')).toBe(1);
  });

  it('AquarelleCanvasLayer registers the sink that sets the engine pigment synchronously', () => {
    const layer = readFileSync(resolve(__dirname, '../engine/AquarelleCanvasLayer.tsx'), 'utf8');
    expect(countOccurrences(layer, 'registerAquarelleLivePigmentSink(')).toBe(1);
    expect(countOccurrences(layer, 'engine.setPigment(pigmentFromHex(hex))')).toBe(1);
  });

  it('quick 261218-qrc + 261230-7c0: Auto-color lives in the FG-thumb menu, not the Color tab', () => {
    const tab = readFileSync(resolve(__dirname, './RightPanelColorTab.tsx'), 'utf8');
    expect(tab).not.toContain('Auto-color');
    expect(tab).not.toContain('aquarelleAutoColorEnabled');
    expect(tab).not.toContain('physics-paint-onion-toggle-row');
    const menu = readFileSync(resolve(__dirname, './PhysicsPaintAutoColorMenu.tsx'), 'utf8');
    const panels = readFileSync(resolve(__dirname, './PhysicsPaintAutoColorPanels.tsx'), 'utf8');
    const swatch = readFileSync(
      resolve(__dirname, '../../sidebar/ForegroundBackgroundSwatch.tsx'),
      'utf8',
    );
    const union = `${menu}\n${panels}\n${swatch}`;
    for (const pin of [
      'Auto-color',
      'AUTO_COLOR_GRID_PX_VALUES',
      'AUTO_COLOR_SOURCE_VALUES',
      'aria-label="Auto-color sample size"',
      'aria-label="Auto-color sample source"',
      'aquarelleAutoColorEnabled.value',
      'aquarelleAutoColorSource.value',
      'persistAquarelleAutoColor',
      'aquarelleAutoColorMenuOpen',
      'data-auto-color-trigger',
    ]) {
      expect(union, `the Auto-color menu/panels/swatch union pins ${pin}`).toContain(pin);
    }
  });
});

// ============================================================
//  261227-ikj UAT round 2 — the painted photo placement pick law
//  (the 67-UAT-2 amendment on the pick path only).
//
//  The bake stores a painted photo placement in the sheet's transmittance
//  (white = no pigment), so a placement's whites are alpha 0 in the sheet and
//  the composite fell through to the paper fond. Where the SHEET (committed
//  base + live paint + ghost) has no pigment, the placement's graded source
//  sampler answers instead; paint on top still wins; the Auto-color Photo
//  source reads the placement source where the placement has a pixel.
// ============================================================
describe('painted photo placement fall-through (quick 261227-ikj UAT round 2)', () => {
  function makeFakeCanvas(
    width: number,
    height: number,
    pixelAt: (x: number, y: number) => [number, number, number, number],
  ): HTMLCanvasElement {
    return {
      width,
      height,
      getContext: () => ({
        getImageData(x: number, y: number, w: number, h: number) {
          const data = new Uint8ClampedArray(w * h * 4);
          for (let j = 0; j < h; j += 1) {
            for (let i = 0; i < w; i += 1) {
              const [r, g, b, a] = pixelAt(x + i, y + j);
              const offset = (j * w + i) * 4;
              data[offset] = r;
              data[offset + 1] = g;
              data[offset + 2] = b;
              data[offset + 3] = a;
            }
          }
          return { data };
        },
      }),
    } as unknown as HTMLCanvasElement;
  }

  const makeStack = () =>
    ({
      querySelector: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    }) as unknown as HTMLElement;

  // Opaque transmittance white = no pigment; opaque red transmittance = red pigment.
  const blankPaint = () => makeFakeCanvas(100, 100, () => [255, 255, 255, 255]);
  const redPaint = () => makeFakeCanvas(100, 100, () => [255, 0, 0, 255]);
  const paperBeneath = () => makeFakeCanvas(100, 100, () => [246, 243, 236, 255]);

  it('1×1 pick: a pigment-free sheet over a painted placement reads the placement source, not the paper', () => {
    const hex = sampleAquarelleStackColor({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      paintCanvas: blankPaint(),
      beneathCanvas: paperBeneath(),
      placementSampler: () => '#fafafa',
    });
    expect(hex).toBe('#fafafa');
  });

  it('1×1 pick: paint on the sheet still wins over the placement source', () => {
    let asked = 0;
    const hex = sampleAquarelleStackColor({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      paintCanvas: redPaint(),
      beneathCanvas: paperBeneath(),
      placementSampler: () => {
        asked += 1;
        return '#fafafa';
      },
    });
    expect(hex).toBe('#ff0000');
    expect(asked).toBe(0);
  });

  it('1×1 pick: a pigment-free sheet with no placement pixel falls through to the beneath (paper) composite', () => {
    const hex = sampleAquarelleStackColor({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      paintCanvas: blankPaint(),
      beneathCanvas: paperBeneath(),
      placementSampler: () => null,
    });
    expect(hex).toBe('#f6f3ec');
  });

  it('1×1 pick: the photoSampler (document reference / background) still wins outright', () => {
    const hex = sampleAquarelleStackColor({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      paintCanvas: redPaint(),
      beneathCanvas: paperBeneath(),
      photoSampler: () => '#123456',
      placementSampler: () => '#fafafa',
    });
    expect(hex).toBe('#123456');
  });

  it('grid canvas source: a pigment-free sheet over a painted placement reads the placement source', () => {
    const hex = sampleAquarelleStackColorGrid({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      gridPx: 4,
      paintCanvas: blankPaint(),
      beneathCanvas: paperBeneath(),
      placementSampler: () => '#fafafa',
    });
    expect(hex).toBe('#fafafa');
  });

  it('grid canvas source: paint on the sheet wins over the placement source', () => {
    const hex = sampleAquarelleStackColorGrid({
      stack: makeStack(),
      clientX: 50,
      clientY: 50,
      gridPx: 4,
      paintCanvas: redPaint(),
      beneathCanvas: paperBeneath(),
      placementSampler: () => '#fafafa',
    });
    expect(hex).toBe('#ff0000');
  });

  it('grid photo source: the placement source (photoSampler) wins where the placement has a pixel, the composite elsewhere', () => {
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: redPaint(),
        photoSampler: () => '#fafafa',
      }),
    ).toBe('#fafafa');
    expect(
      sampleAquarelleStackColorGrid({
        stack: makeStack(),
        clientX: 50,
        clientY: 50,
        gridPx: 4,
        source: 'photo',
        paintCanvas: redPaint(),
        photoSampler: () => null,
      }),
    ).toBe('#ff0000');
  });
});
