// ============================================================
//  261027-gh9f — Dry media stamp law.
//
//  A dry-bristle preset must render as a dry stick, not a felt pen:
//  the stamp shader re-thresholds the tip into a hard, crumbly
//  mask and every dab reads a different slice of the tip, while
//  every watercolour brush keeps the smooth alpha path untouched.
//
//  Phase 64 (MED-29) extended the dry path beyond the legacy chalk
//  stick to the gouache, pastel, graphite and acrylic responses;
//  quick 261124-iq9 retires all but the acrylic family, and the
//  2026-11-27 ruling makes Pen 1B a derivative of Gouache Round sharing
//  ACRYLIC_RESPONSE_PHYSICS (roughness 0.4). quick 261202-m70 adds the
//  five new acrylic defaults on the same shared record, and quick
//  261206-bz1 adds Solid Bristle on that same record, so the dry path
//  now covers the EIGHT acrylic responses while the smooth-path law still
//  covers the eleven watercolour presets.
// ============================================================

import { describe, expect, it } from 'vitest';
import { BRUSH_PRESETS, buildBrush } from './brushes';
import { stampFS } from './shaders';

// The preset table's order, restated: the nine dry-bristle responses whose
// roughness is above zero because every one spreads ACRYLIC_RESPONSE_PHYSICS.
const DRY_IDS = [
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'bristle-solid',
  'bristle-solid-paint',
  'pen',
];

describe('261027-gh9f dry media stamp law', () => {
  it('the stamp shader carries the per-dab dry threshold and tip jitter', () => {
    expect(stampFS).toContain('uniform float uRough, uJitter;');
    expect(stampFS).toContain('float sharp = mix(t, dry, step(0.0001, uRough));');
    // quick 261116-inu / Task 10: the per-dab jitter now lands on the ROTATED
    // tip-space coordinate (tq); the discard and silhouette keep the unrotated q.
    expect(stampFS).toContain('vec2 uv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);');
  });

  it('only the dry-bristle responses opt into the dry path, and buildBrush keeps the fields for replay', () => {
    const dry = BRUSH_PRESETS.filter((preset) => preset.roughness > 0);
    expect(dry.map((preset) => preset.id)).toEqual(DRY_IDS);
    // quick 261124-iq9 / quick 261202-m70: no surviving preset declares
    // stampJitter > 0 — every Medium response spreads ACRYLIC_RESPONSE_PHYSICS
    // (roughness 0.4, artist's rulings 2026-11-27 / 2026-12-02) and inherits
    // the base jitter 0. The shader's jitter SUPPORT stays pinned by the
    // source assertions above.
    for (const id of DRY_IDS) {
      const preset = BRUSH_PRESETS.find((candidate) => candidate.id === id)!;
      const brush = buildBrush(preset);
      expect(preset.roughness).toBeGreaterThan(0);
      expect(preset.stampJitter).toBe(0);
      expect(brush.roughness).toBe(preset.roughness);
      expect(brush.stampJitter).toBe(preset.stampJitter);
    }
  });

  it('every preset outside the dry list keeps the smooth stamp path', () => {
    for (const preset of BRUSH_PRESETS) {
      if (DRY_IDS.includes(preset.id)) continue;
      expect(preset.roughness, preset.id).toBe(0);
      expect(preset.stampJitter, preset.id).toBe(0);
    }
  });
});
