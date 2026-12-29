/**
 * quick 261121-mtu — the Paint panel's visibility law (Matrix 2).
 *
 * Laws pinned here:
 *   the visible rows are a function of (active tool, active medium), never
 *     of the tool alone — the full matrix is pinned per context in order
 *   a null medium resolves to DEFAULT_MEDIUM_ID (a fresh session)
 *   empty groups are dropped; the seven group ids keep their fixed order
 *     (quick 261127-jox split the bristle 'edge' group into 'transparency'
 *     and 'noise' — see the group-order pin)
 *   the Eraser context renders the Lift row alone
 *   quick 261124-iq9: Viscosity and Water are ABSENT for the Gouache
 *     (acrylic) paint context — the opaque medium reads neither — and
 *     PRESENT for Watercolor; the Water tool keeps Viscosity under every
 *     medium (the paint-context law never reaches its fluid set)
 *   Refill (decision B): ABSENT for acrylic (record fixes 0) and for
 *     watercolor (the engine reads refill only in the bristle carrier)
 *   `body` and `wetSeconds` never have a row; Emboss is the ONE banded
 *     row (0..5, Medium/acrylic context only — watercolor never renders it)
 *   the module is pure data: no Preact, no signals, no DOM
 *
 * Assertion style: scalar predicates (joined key lists) so TAP diagnostics
 * stay one-line.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_MEDIUM_ID } from '@efxlab/efx-watercolor';
import type { AquarelleTool } from '@efxlab/efx-watercolor/payload';
import {
  AQUARELLE_PARAM_GROUPS,
  AQUARELLE_PARAM_ROWS,
  isAquarelleParamRowVisible,
  isPhotoTipsGroupVisible,
  visibleAquarelleParamGroups,
  visibleAquarelleParamRows,
  type AquarelleParamRow,
} from './aquarelleParamVisibility';

const PAINT_TOOLS: readonly AquarelleTool[] = ['brush', 'watercolor'];
/** The two medium ids in the engine's fixed order. */
const MEDIA = ['watercolor', 'acrylic'] as const;

// 2026-11-27 (artist's live ruling): Emboss is the Medium (acrylic) context's
// trailing Relief row — it has nothing to do with watercolor, so the
// watercolor context never renders it.
// quick 261124-iq9: Viscosity and Water leave the Medium (acrylic) context,
// and Pickup/Refill leave it too (bristle-program keys).
// 2026-11-27 (artist's live ruling): Edge transparency's lateral fade is
// retired; the ONE global Transparency row (`edgeFade`) moves into Paint &
// reservoir under Pickup and the Edge falloff row is gone. Spec 11's Feather
// noise / Feather falloff follow. quick 261127-jox: the legacy Feather row is
// hidden in every context; the Grain row's control is the Paint tab's fixed
// top row, so it is hidden too. The Medium paint context renders thirteen rows.
// The four Fibers rows (warp, line, cells, value) render in their own section
// after Noise; `visibleAquarelleParamRows` keeps them in table order.
// quick 261128-r9p: the Edge blur pair sits directly under Opacity.
// quick 261221-fte: the Replace strength row left this table for the Render tab.
// quick 261222-vo7 revision (artist UAT 2026-12-23): the Edge thickness row
// (reliefEdge) joins the Medium (acrylic) context's Relief group beside Emboss.
// quick 261225-gdd: the Pressure thickness row (reliefPressure) joins it after
// Edge thickness, still Medium (acrylic) paint context only.
const P_A = 'load|pickup|edgeFade|edgeBlur|edgeBlurFalloff|fiberWarp|fiberLine|fiberCell|fiberValue|dry|featherNoise|featherFalloff|emboss|reliefEdge|reliefPressure';
// rev 3: Pickup joins Refill as bristle-only — `uPickupRate` (carrier) and
// `uSmear` (gather) are the only bindings, so the fluid row is dead and the
// watercolor context hides it. 2026-11-27: Grain is a fixed Paint-tab row.
const P_W = 'viscosity|load|water|dry|flow|bleed|edge';
// quick 261202-m70: the Water tool gains its REAL `water` row — the engine
// reads `P.water` in its own dab loop (Engine.ts:3632-3634), so the row is
// live and the fluid set becomes six rows. The top bar shows only Brush size,
// Flow, Bleed and Edges (the Water row stays Paint-tab-only).
const W_KEYS = 'viscosity|water|dry|flow|bleed|edge';
const L_KEYS = 'lift';
// quick 261225-hvk: the Blender tool context — its two fixed rows (Blend
// strength + Dilution), medium-independent, before the paint harvest.
// quick 261226-qeu: Blend is the pigment-free Medium stroke, so the Blender
// context also harvests the Relief group rows (emboss, reliefEdge,
// reliefPressure) ahead of the fixed pair — five rows, one Relief heading.
// quick 261227-ctf: the Blend paint-mask switch row (blendIgnoreMask) joins
// the fixed pair — six rows in table order.
const B_KEYS = 'emboss|reliefEdge|reliefPressure|blendStrength|dilution|blendIgnoreMask';

function keys(rows: readonly AquarelleParamRow[]): string {
  return rows.map((row) => row.key).join('|');
}

function expectedKeys(tool: AquarelleTool, medium: (typeof MEDIA)[number]): string {
  if (tool === 'lift') return L_KEYS;
  if (tool === 'water') return W_KEYS;
  if (tool === 'blender') return B_KEYS;
  if (medium === 'acrylic') return P_A;
  return P_W;
}

describe('Matrix 2 — the row set per (tool, medium) context', () => {
  it('pins every paint tool crossed with every medium (P-A / P-W)', () => {
    for (const tool of PAINT_TOOLS) {
      for (const medium of MEDIA) {
        expect(keys(visibleAquarelleParamRows(tool, medium)), `${tool} + ${medium}`).toBe(
          expectedKeys(tool, medium),
        );
      }
    }
  });

  it('pins the Water tool as medium-independent (W) and keeps Viscosity there', () => {
    for (const medium of MEDIA) {
      expect(keys(visibleAquarelleParamRows('water', medium)), `water + ${medium}`).toBe(W_KEYS);
      // quick 261124-iq9: `hiddenForMedia` is a PAINT-context law — the Water
      // tool's fluid set deliberately ignores it and keeps Viscosity.
      expect(
        visibleAquarelleParamRows('water', medium).map((row) => row.key),
        `water + ${medium} keeps Viscosity`,
      ).toContain('viscosity');
    }
  });

  it('pins the Eraser as the Lift row alone (L)', () => {
    for (const medium of MEDIA) {
      const rows = visibleAquarelleParamRows('lift', medium);
      expect(keys(rows), `lift + ${medium}`).toBe(L_KEYS);
      expect(rows, 'the Eraser context is exactly one row').toHaveLength(1);
      expect(rows[0]!.key, 'and that row is Lift').toBe('lift');
    }
  });

  // quick 261225-hvk: the Blender context is its own law; quick 261226-qeu:
  // the fixed Blend strength + Dilution pair plus the Relief group rows
  // (emboss, reliefEdge, reliefPressure) — five rows; quick 261227-ctf adds
  // the Ignore paint mask switch row (`blendIgnoreMask`) — six rows, one
  // Relief heading, medium-independent.
  it('pins the Blender as the fixed pair + Relief rows (B), medium-independent', () => {
    for (const medium of [...MEDIA, null] as const) {
      const rows = visibleAquarelleParamRows('blender', medium);
      expect(keys(rows), `blender + ${medium}`).toBe(B_KEYS);
      expect(rows, 'the Blender context is exactly six rows').toHaveLength(6);
      expect(rows.map((row) => row.fixed), 'the Relief rows join a group; the pair is fixed').toEqual([
        undefined,
        undefined,
        undefined,
        true,
        true,
        true,
      ]);
      expect(
        visibleAquarelleParamGroups('blender', medium).map((group) => group.id),
        'the Blender context renders the Relief group heading',
      ).toEqual(['relief']);
    }
  });

  it('shows the blender rows only in the Blender context and hides every paint/fluid row there', () => {
    for (const medium of [...MEDIA, null] as const) {
      for (const key of [
        'blendStrength',
        'dilution',
        'blendIgnoreMask',
        'emboss',
        'reliefEdge',
        'reliefPressure',
      ] as const) {
        expect(
          isAquarelleParamRowVisible('blender', medium, key),
          `blender + ${medium} shows ${key}`,
        ).toBe(true);
      }
      for (const key of [
        'load',
        'pickup',
        'edgeFade',
        'granulation',
        'water',
        'flow',
        'bleed',
        'edge',
        'featherNoise',
        'fiberLine',
        'viscosity',
        'refill',
        'dry',
        'lift',
      ] as const) {
        expect(
          isAquarelleParamRowVisible('blender', medium, key),
          `blender + ${medium} hides ${key}`,
        ).toBe(false);
      }
    }
    for (const tool of ['brush', 'watercolor', 'water', 'lift'] as AquarelleTool[]) {
      for (const medium of MEDIA) {
        for (const key of ['blendStrength', 'dilution', 'blendIgnoreMask'] as const) {
          expect(
            isAquarelleParamRowVisible(tool, medium, key),
            `${tool} + ${medium} hides ${key}`,
          ).toBe(false);
        }
      }
    }
  });

  it('resolves a null medium to DEFAULT_MEDIUM_ID (a fresh session)', () => {
    expect(DEFAULT_MEDIUM_ID).toBe('watercolor');
    for (const tool of PAINT_TOOLS) {
      expect(
        keys(visibleAquarelleParamRows(tool, null)),
        `${tool} + null medium`,
      ).toBe(keys(visibleAquarelleParamRows(tool, DEFAULT_MEDIUM_ID)));
    }
  });

  it('reproduces the gated row counts: P-A 15, P-W 7, W 6, L 1, B 6', () => {
    expect(visibleAquarelleParamRows('brush', 'acrylic'), 'P-A').toHaveLength(15);
    expect(visibleAquarelleParamRows('brush', 'watercolor'), 'P-W').toHaveLength(7);
    expect(visibleAquarelleParamRows('water', 'watercolor'), 'W').toHaveLength(6);
    expect(visibleAquarelleParamRows('water', 'acrylic'), 'W (acrylic)').toHaveLength(6);
    expect(visibleAquarelleParamRows('lift', 'watercolor'), 'L').toHaveLength(1);
    expect(visibleAquarelleParamRows('lift', 'acrylic'), 'L (acrylic)').toHaveLength(1);
    expect(visibleAquarelleParamRows('blender', 'watercolor'), 'B').toHaveLength(6);
    expect(visibleAquarelleParamRows('blender', 'acrylic'), 'B (acrylic)').toHaveLength(6);
  });

  it('renders the Emboss row for the Medium (acrylic) context only', () => {
    for (const tool of PAINT_TOOLS) {
      expect(
        visibleAquarelleParamRows(tool, 'acrylic').map((row) => row.key).includes('emboss'),
        `${tool}/acrylic renders the Emboss row`,
      ).toBe(true);
      expect(
        visibleAquarelleParamRows(tool, 'watercolor').map((row) => row.key).includes('emboss'),
        `${tool}/watercolor hides the Emboss row`,
      ).toBe(false);
    }
    const emboss = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'emboss')!;
    expect(emboss.paint, 'Emboss is a Medium-only row').toEqual(['acrylic']);
  });
});

describe('decision B — Refill visibility per medium', () => {
  it('hides Refill for acrylic and for watercolor (decision B)', () => {
    for (const tool of PAINT_TOOLS) {
      const acrylic = visibleAquarelleParamRows(tool, 'acrylic').map((row) => row.key);
      const watercolor = visibleAquarelleParamRows(tool, 'watercolor').map((row) => row.key);
      expect(acrylic.includes('refill'), `${tool} + acrylic hides Refill`).toBe(false);
      expect(watercolor.includes('refill'), `${tool} + watercolor hides Refill`).toBe(false);
    }
  });

  it('shows Refill under NO surviving paint medium (the deferred class is gone)', () => {
    // quick 261124-iq9: the gouache / chalk / graphite media that carried the
    // deferred exposure are retired, so both surviving records hide the row.
    for (const tool of PAINT_TOOLS) {
      for (const medium of MEDIA) {
        const paintKeys = visibleAquarelleParamRows(tool, medium).map((row) => row.key);
        expect(paintKeys.includes('refill'), `${tool} + ${medium} hides Refill`).toBe(false);
      }
    }
  });

  it('never shows Refill with the Water tool or the Eraser', () => {
    for (const medium of MEDIA) {
      expect(visibleAquarelleParamRows('water', medium).map((row) => row.key)).not.toContain(
        'refill',
      );
      expect(visibleAquarelleParamRows('lift', medium).map((row) => row.key)).not.toContain(
        'refill',
      );
    }
  });
});

describe('groups — fixed order, empty groups dropped', () => {
  it('keeps the eight group ids in the spec §8 order (Transparency retired, Fibers after Noise, Relief last)', () => {
    expect(AQUARELLE_PARAM_GROUPS.map((group) => group.id).join('|')).toBe(
      'medium|paint|drying|noise|fibers|watercolor|relief|eraser',
    );
    expect(AQUARELLE_PARAM_GROUPS.map((group) => group.label).join('|')).toBe(
      'Medium|Paint & reservoir|Drying|Noise|Fibers|Watercolor only|Relief|Eraser',
    );
  });

  it('drops the bristle group and Relief for the watercolor medium', () => {
    const ids = visibleAquarelleParamGroups('brush', 'watercolor').map((group) => group.id);
    expect(ids.join('|')).toBe('medium|paint|drying|watercolor');
  });

  it('drops the Medium group for the bristle medium and closes with Relief', () => {
    const ids = visibleAquarelleParamGroups('brush', 'acrylic').map((group) => group.id);
    expect(ids.join('|'), 'brush + acrylic').toBe('paint|drying|noise|fibers|relief');
    const reliefRows = visibleAquarelleParamGroups('brush', 'acrylic')
      .find((group) => group.id === 'relief')!.rows;
    expect(keys(reliefRows), 'Emboss + Edge thickness + Pressure thickness are the Relief section').toBe(
      'emboss|reliefEdge|reliefPressure',
    );
  });

  it('renders Medium · Drying · Watercolor only for the Water tool', () => {
    const ids = visibleAquarelleParamGroups('water', 'acrylic').map((group) => group.id);
    expect(ids.join('|')).toBe('medium|drying|watercolor');
  });

  it('renders the Eraser group alone for the Eraser', () => {
    const ids = visibleAquarelleParamGroups('lift', 'watercolor').map((group) => group.id);
    expect(ids.join('|')).toBe('eraser');
  });

  it('never emits an empty group and keeps every group heading non-blank', () => {
    for (const tool of ['brush', 'watercolor', 'water', 'blender', 'lift'] as AquarelleTool[]) {
      for (const medium of [...MEDIA, null] as const) {
        for (const group of visibleAquarelleParamGroups(tool, medium)) {
          expect(group.rows.length, `${tool}/${medium}/${group.id} is non-empty`).toBeGreaterThan(0);
          expect(group.label.trim().length, `${group.id} has a heading`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('the row table itself', () => {
  it('holds exactly the twenty-seven Matrix 2 rows in order', () => {
    expect(keys(AQUARELLE_PARAM_ROWS)).toBe(
      [
        'viscosity',
        'load',
        'pickup',
        'edgeFade',
        'edgeBlur',
        'edgeBlurFalloff',
        'fiberWarp',
        'fiberLine',
        'fiberCell',
        'fiberValue',
        'refill',
        'water',
        'dry',
        'feather',
        'featherNoise',
        'featherFalloff',
        'flow',
        'bleed',
        'edge',
        'granulation',
        'emboss',
        'reliefEdge',
        'reliefPressure',
        'blendStrength',
        'dilution',
        'blendIgnoreMask',
        'lift',
      ].join('|'),
    );
  });

  // quick 261222-vo7 revision (artist UAT 2026-12-23): the Edge thickness row
  // moved out of the Render tab into the Relief group beside Emboss —
  // Medium (acrylic) paint context only, default 0..100 band, no schema change.
  it('puts Edge thickness in the Relief group beside Emboss (acrylic paint only)', () => {
    const row = AQUARELLE_PARAM_ROWS.find((candidate) => candidate.key === 'reliefEdge')!;
    expect(row.label, 'mixed-case label').toBe('Edge thickness');
    expect(row.group, 'joins the Relief section').toBe('relief');
    expect(row.paint, 'Medium-only row').toEqual(['acrylic']);
    expect(row.min, 'default floor (0)').toBeUndefined();
    expect(row.max, 'default ceiling (100)').toBeUndefined();
    expect(row.hidden, 'not hidden').toBeUndefined();
    expect(row.invert, 'never inverted').toBeUndefined();
    for (const tool of PAINT_TOOLS) {
      const grouped = visibleAquarelleParamGroups(tool, 'acrylic');
      const relief = grouped.find((group) => group.id === 'relief')!;
      expect(
        relief.rows.map((r) => r.key).join('|'),
        `${tool}/acrylic Relief group`,
      ).toBe('emboss|reliefEdge|reliefPressure');
      expect(
        visibleAquarelleParamRows(tool, 'watercolor').some((r) => r.key === 'reliefEdge'),
        `${tool}/watercolor hides Edge thickness`,
      ).toBe(false);
    }
    expect(isAquarelleParamRowVisible('water', 'acrylic', 'reliefEdge')).toBe(false);
    expect(isAquarelleParamRowVisible('lift', 'acrylic', 'reliefEdge')).toBe(false);
  });

  // quick 261225-gdd: the Pressure thickness row is the Medium's pressure→
  // thickness gain — Relief group, after Edge thickness, acrylic paint only,
  // the default 0..100 band.
  it('puts Pressure thickness in the Relief group after Edge thickness (acrylic paint only)', () => {
    const row = AQUARELLE_PARAM_ROWS.find((candidate) => candidate.key === 'reliefPressure')!;
    expect(row.label, 'mixed-case label').toBe('Pressure thickness');
    expect(row.group, 'joins the Relief section').toBe('relief');
    expect(row.paint, 'Medium-only row').toEqual(['acrylic']);
    expect(row.min, 'default floor (0)').toBeUndefined();
    expect(row.max, 'default ceiling (100)').toBeUndefined();
    expect(row.hidden, 'not hidden').toBeUndefined();
    expect(row.invert, 'never inverted').toBeUndefined();
    for (const tool of PAINT_TOOLS) {
      const grouped = visibleAquarelleParamGroups(tool, 'acrylic');
      const relief = grouped.find((group) => group.id === 'relief')!;
      expect(
        relief.rows.map((r) => r.key).join('|'),
        `${tool}/acrylic Relief group`,
      ).toBe('emboss|reliefEdge|reliefPressure');
      expect(
        visibleAquarelleParamRows(tool, 'watercolor').some((r) => r.key === 'reliefPressure'),
        `${tool}/watercolor hides Pressure thickness`,
      ).toBe(false);
    }
    expect(isAquarelleParamRowVisible('water', 'acrylic', 'reliefPressure')).toBe(false);
    expect(isAquarelleParamRowVisible('lift', 'acrylic', 'reliefPressure')).toBe(false);
  });

  it('never gives body, wetSeconds or size a row', () => {
    const rowKeys = AQUARELLE_PARAM_ROWS.map((row) => row.key) as readonly string[];
    expect(rowKeys.includes('body')).toBe(false);
    expect(rowKeys.includes('wetSeconds')).toBe(false);
    expect(rowKeys.includes('size')).toBe(false);
  });

  it('keeps the Emboss 0..5 band, the Fiber 70 / 30 bands and the default band elsewhere', () => {
    const emboss = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'emboss')!;
    expect(emboss.min, 'the Emboss test floor').toBe(0);
    expect(emboss.max, 'the Emboss test ceiling').toBe(5);
    // 2026-11-28 (the Fibers section): the row bands are the ONE home of the
    // band — 70 tops the continuous-lane track, 30 the cell track.
    const fiberLine = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'fiberLine')!;
    expect(fiberLine.max, 'the Fiber line ceiling').toBe(70);
    const fiberCell = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'fiberCell')!;
    expect(fiberCell.max, 'the Fiber cells ceiling').toBe(30);
    const banded = new Set(['emboss', 'fiberLine', 'fiberCell']);
    for (const row of AQUARELLE_PARAM_ROWS.filter((candidate) => !banded.has(candidate.key))) {
      expect(row.min, `${row.key} keeps the default floor`).toBeUndefined();
      expect(row.max, `${row.key} keeps the default ceiling`).toBeUndefined();
    }
  });

  // quick 261128-r9p: the Edge blur pair — two acrylic-only paint rows, the
  // exact labels, the default 0..100 band, directly under Opacity (under
  // Pickup). The watercolor `Edges` row is WATERCOLOR_ONLY, so the two can
  // never co-render despite the shared word.
  it('adds the Edge blur pair as acrylic-only paint rows under Opacity', () => {
    const byKey = (key: string) => AQUARELLE_PARAM_ROWS.find((row) => row.key === key)!;
    for (const [key, label] of [
      ['edgeBlur', 'Edge blur'],
      ['edgeBlurFalloff', 'Edge blur falloff'],
    ] as const) {
      expect(byKey(key).group, `${key} joins paint`).toBe('paint');
      expect(byKey(key).label, `${key} keeps its label`).toBe(label);
      expect(byKey(key).paint, `${key} keeps the bristle law`).toEqual(['acrylic']);
      expect(byKey(key).min, `${key} keeps the default floor`).toBeUndefined();
      expect(byKey(key).max, `${key} keeps the default ceiling`).toBeUndefined();
      expect(byKey(key).hidden, `${key} is not hidden`).toBeUndefined();
      expect(byKey(key).invert, `${key} is never inverted`).toBeUndefined();
    }
    const paintKeys = visibleAquarelleParamRows('brush', 'acrylic').map((row) => row.key);
    expect(paintKeys.indexOf('edgeBlur'), 'Edge blur sits under Opacity').toBe(
      paintKeys.indexOf('edgeFade') + 1,
    );
    expect(paintKeys.indexOf('edgeBlurFalloff'), 'Edge blur falloff follows').toBe(
      paintKeys.indexOf('edgeBlur') + 1,
    );
    for (const medium of MEDIA) {
      const shown = visibleAquarelleParamRows('brush', medium).map((row) => row.key);
      expect(
        shown.includes('edgeBlur') && shown.includes('edgeBlurFalloff'),
        `brush + ${medium} shows the pair only for acrylic`,
      ).toBe(medium === 'acrylic');
    }
    // The watercolor Edges row never co-renders with the pair.
    expect(visibleAquarelleParamRows('brush', 'watercolor').map((row) => row.key)).toContain(
      'edge',
    );
  });

  it('uses hiddenForMedia on exactly Viscosity, Pickup, Refill and Water', () => {
    // Decision B hides Refill for acrylic (fixed 0) and watercolor; rev 3
    // hides Pickup for watercolor (both laws are bristle-program-only).
    // quick 261124-iq9 hides Viscosity and Water for the Gouache (acrylic)
    // paint context — the opaque medium reads neither.
    const hidden = AQUARELLE_PARAM_ROWS.filter((row) => row.hiddenForMedia !== undefined);
    // Table order: Viscosity, Pickup, Refill, Water.
    expect(hidden.map((row) => row.key).join('|')).toBe('viscosity|pickup|refill|water');
    expect(hidden[0]!.hiddenForMedia!.join('|')).toBe('acrylic');
    expect(hidden[1]!.hiddenForMedia!.join('|')).toBe('watercolor');
    expect(hidden[2]!.hiddenForMedia!.join('|')).toBe('acrylic|watercolor');
    expect(hidden[3]!.hiddenForMedia!.join('|')).toBe('acrylic');
  });

  // quick 261127-jox: the legacy Feather row is hidden in EVERY context — the
  // featherNoise re-index (quick 261126-v8j) owns the same edge raggedness
  // (0 zeroes it, 20 is the shipped base look, above 20 breaks the body up).
  // The row survives so the medium record, the Reset key set, the per-stroke
  // bag and the persistence keep their shape — hidden is exposure, never
  // storage (Emboss precedent).
  it('hides the legacy Feather row in every context at group noise', () => {
    const feather = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'feather')!;
    expect(feather.group, 'the legacy row joins the Noise group').toBe('noise');
    expect(feather.label, 'the row label is untouched').toBe('Feather');
    expect(feather.paint, 'it stays a bristle-only row').toEqual(['acrylic']);
    expect(feather.hidden, 'hidden in every context').toBe(true);
    for (const tool of ['brush', 'watercolor', 'blender', 'water', 'lift'] as AquarelleTool[]) {
      for (const medium of [...MEDIA, null] as const) {
        expect(
          isAquarelleParamRowVisible(tool, medium, 'feather'),
          `${tool}/${medium} must not render Feather`,
        ).toBe(false);
      }
    }
    expect(
      AQUARELLE_PARAM_ROWS.some((row) => row.key === 'feather'),
      'the key keeps its row',
    ).toBe(true);
  });

  // 2026-11-27 (artist's live ruling): the lateral fade is retired — its key
  // is ONE global Transparency row in Paint & reservoir under Pickup, and the
  // Edge falloff row is gone. Spec 11's break-up pair stays in 'noise'.
  it('moves the global Transparency into paint under Pickup and hides exactly Feather + Grain', () => {
    const hidden = AQUARELLE_PARAM_ROWS.filter((row) => row.hidden === true);
    expect(hidden.map((row) => row.key).join('|'), 'exactly the gated rows').toBe(
      'feather|granulation',
    );
    const byKey = (key: string) => AQUARELLE_PARAM_ROWS.find((row) => row.key === key)!;
    for (const [key, group, label] of [
      ['edgeFade', 'paint', 'Opacity'],
      ['featherNoise', 'noise', 'Feather noise'],
      ['featherFalloff', 'noise', 'Feather falloff'],
    ] as const) {
      expect(byKey(key).group, `${key} joins ${group}`).toBe(group);
      expect(byKey(key).label, `${key} keeps its label`).toBe(label);
      expect(byKey(key).paint, `${key} keeps the bristle law`).toEqual(['acrylic']);
    }
    // 2026-11-27: the stored key is transparency (0 = opaque); the row renders
    // OPACITY, 100 = opaque — the artist's "default is opacity 100".
    expect(byKey('edgeFade').invert, 'Opacity inverts for display').toBe(true);
    expect(
      AQUARELLE_PARAM_ROWS.some((row) => row.key === 'edgeFalloff'),
      'the retired Edge falloff row is gone',
    ).toBe(false);
    const paintKeys = visibleAquarelleParamRows('brush', 'acrylic').map((row) => row.key);
    expect(paintKeys.indexOf('edgeFade'), 'Transparency sits directly under Pickup').toBe(
      paintKeys.indexOf('pickup') + 1,
    );
  });

  // 2026-11-29 (artist's live ruling): Opacity is a FIXED top row — the panel
  // renders it directly under Brush size (above Grain) for every bristle
  // tool. It keeps its table slot (the top bar and `visibleAquarelleParamRows`
  // still see it) but never joins a group.
  it('renders Opacity in the fixed top section, never in a group', () => {
    const opacity = AQUARELLE_PARAM_ROWS.find((row) => row.key === 'edgeFade')!;
    expect(opacity.fixed, 'Opacity is a fixed row').toBe(true);
    expect(opacity.group, 'the table group slot is untouched').toBe('paint');
    for (const tool of PAINT_TOOLS) {
      for (const medium of MEDIA) {
        const grouped = visibleAquarelleParamGroups(tool, medium).flatMap((group) => group.rows);
        expect(
          grouped.some((row) => row.key === 'edgeFade'),
          `${tool}/${medium}: no group carries Opacity`,
        ).toBe(false);
        expect(
          visibleAquarelleParamRows(tool, medium).some((row) => row.key === 'edgeFade'),
          `${tool}/${medium}: the fixed visibility follows the bristle law`,
        ).toBe(medium === 'acrylic');
      }
    }
  });

  it('gives the Lift row no paint/water context and the other rows no lift context', () => {
    for (const row of AQUARELLE_PARAM_ROWS) {
      if (row.key === 'lift') {
        expect(row.paint, 'Lift is not a paint row').toBeUndefined();
        expect(row.water, 'Lift is not a Water-tool row').toBeUndefined();
        expect(row.lift, 'Lift is the Eraser row').toBe(true);
      } else {
        expect(row.lift, `${row.key} is not an Eraser row`).toBeUndefined();
      }
    }
  });

  // quick 261225-hvk: the two blender rows carry ONLY the blender flag — no
  // paint/water/lift context, the exact labels, the default band.
  // quick 261227-ctf: the Blend paint-mask switch row (blendIgnoreMask) joins
  // them with the same blender-only shape and the mixed-case label.
  it('gives Blend strength, Dilution and Ignore paint mask the blender flag alone, with exact labels', () => {
    const byKey = (key: string) => AQUARELLE_PARAM_ROWS.find((row) => row.key === key)!;
    for (const [key, label] of [
      ['blendStrength', 'Blend strength'],
      ['dilution', 'Dilution'],
      ['blendIgnoreMask', 'Ignore paint mask'],
    ] as const) {
      const row = byKey(key);
      expect(row.label, `${key} keeps its mixed-case label`).toBe(label);
      expect(row.group, `${key} sits in the paint group slot`).toBe('paint');
      expect(row.fixed, `${key} is a fixed top row`).toBe(true);
      expect(row.blender, `${key} is a blender-context row`).toBe(true);
      expect(row.paint, `${key} is not a paint row`).toBeUndefined();
      expect(row.water, `${key} is not a Water-tool row`).toBeUndefined();
      expect(row.lift, `${key} is not an Eraser row`).toBeUndefined();
      expect(row.min, `${key} keeps the default floor`).toBeUndefined();
      expect(row.max, `${key} keeps the default ceiling`).toBeUndefined();
      expect(row.hidden, `${key} is not hidden`).toBeUndefined();
      expect(row.invert, `${key} is never inverted`).toBeUndefined();
    }
    for (const row of AQUARELLE_PARAM_ROWS) {
      if (row.key !== 'blendStrength' && row.key !== 'dilution' && row.key !== 'blendIgnoreMask') {
        expect(row.blender, `${row.key} is not a blender row`).toBeUndefined();
      }
    }
    // The blender rows sit directly before Lift (after Pressure thickness).
    expect(keys(AQUARELLE_PARAM_ROWS).indexOf('reliefPressure|blendStrength|dilution|blendIgnoreMask|lift')).toBeGreaterThan(-1);
  });

  it('is pure data: no Preact, no signals, no DOM in the source', () => {
    const source = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'aquarelleParamVisibility.ts'),
      'utf8',
    );
    const imports = source
      .split('\n')
      .filter((line) => line.trimStart().startsWith('import '))
      .join('|');
    expect(imports, 'no Preact import').not.toContain('preact');
    expect(imports, 'no signal import').not.toContain('signal');
    expect(source, 'no signal read').not.toContain('.value');
    expect(source, 'no DOM access').not.toContain('document.');
  });
});

// quick 261124-iq9: the panel and the Studio top bar share ONE law. The top
// bar gates its Water slider through this selector, so the two surfaces cannot
// drift; a hand-rolled medium comparison in the bar would fail this pin.
describe('the shared row selector — isAquarelleParamRowVisible', () => {
  it('answers for Water exactly as the row law does', () => {
    for (const tool of ['brush', 'watercolor'] as AquarelleTool[]) {
      expect(isAquarelleParamRowVisible(tool, 'watercolor', 'water'), `${tool} + watercolor`).toBe(
        true,
      );
      expect(isAquarelleParamRowVisible(tool, 'acrylic', 'water'), `${tool} + acrylic`).toBe(false);
    }
  });

  it('keeps the Eraser-only Lift row out of every other tool context', () => {
    for (const tool of ['brush', 'watercolor', 'blender', 'water'] as AquarelleTool[]) {
      expect(isAquarelleParamRowVisible(tool, 'watercolor', 'lift'), `${tool} hides Lift`).toBe(
        false,
      );
      expect(isAquarelleParamRowVisible(tool, 'acrylic', 'lift'), `${tool} hides Lift`).toBe(false);
    }
    expect(isAquarelleParamRowVisible('lift', 'watercolor', 'lift'), 'the Eraser shows Lift').toBe(
      true,
    );
    expect(isAquarelleParamRowVisible('lift', 'acrylic', 'lift'), 'the Eraser shows Lift').toBe(true);
  });

  // quick 261202-m70: the Water tool exposes its real fluid set. `water` is
  // live (the engine reads `P.water` in the Water dab loop) and joins the
  // Water context; the acrylic-only paint rows stay out.
  it('shows the Water row for the Water tool and hides it from the paint tools', () => {
    for (const medium of MEDIA) {
      expect(isAquarelleParamRowVisible('water', medium, 'water'), `water + ${medium}`).toBe(true);
    }
    expect(isAquarelleParamRowVisible('brush', 'watercolor', 'water'), 'brush + watercolor').toBe(
      true,
    );
    expect(isAquarelleParamRowVisible('brush', 'acrylic', 'water'), 'brush + acrylic').toBe(false);
    for (const key of ['load', 'pickup', 'edgeFade', 'featherNoise', 'emboss'] as const) {
      expect(isAquarelleParamRowVisible('water', 'watercolor', key), `water hides ${key}`).toBe(
        false,
      );
    }
  });

  it('hides Viscosity for Brush + acrylic and keeps it for Brush + watercolor and the Water tool', () => {
    expect(isAquarelleParamRowVisible('brush', 'acrylic', 'viscosity')).toBe(false);
    expect(isAquarelleParamRowVisible('brush', 'watercolor', 'viscosity')).toBe(true);
    for (const medium of MEDIA) {
      expect(isAquarelleParamRowVisible('water', medium, 'viscosity'), `water + ${medium}`).toBe(
        true,
      );
    }
  });

  // 2026-11-27: the global Transparency and Spec 11's noise pair are
  // bristle-only. The paint branch plus the bristle medium is the whole law,
  // so the fluid paint context and the Water tool never see them.
  it('shows the transparency and noise rows on Brush + acrylic only (bristle-only rows)', () => {
    for (const key of ['edgeFade', 'featherNoise', 'featherFalloff'] as const) {
      expect(isAquarelleParamRowVisible('brush', 'acrylic', key), `brush + acrylic ${key}`).toBe(
        true,
      );
      expect(isAquarelleParamRowVisible('brush', 'watercolor', key), `watercolor ${key}`).toBe(
        false,
      );
      expect(isAquarelleParamRowVisible('water', 'acrylic', key), `water tool ${key}`).toBe(false);
      expect(isAquarelleParamRowVisible('lift', 'acrylic', key), `eraser ${key}`).toBe(false);
    }
  });

  it('resolves a null medium to DEFAULT_MEDIUM_ID (watercolor)', () => {
    expect(isAquarelleParamRowVisible('brush', null, 'water')).toBe(true);
    expect(isAquarelleParamRowVisible('brush', null, 'viscosity')).toBe(true);
  });
});

// quick 261229-fu7: the Photo tips group is NOT an AQUARELLE_PARAM_GROUPS row —
// the panel renders it from this predicate beside a plain brushId read.
describe('quick 261229-fu7 — isPhotoTipsGroupVisible', () => {
  const SURFACE_RESPONSES = [
    'bristle-round',
    'bristle-acrylic',
    'bristle-impasto-soft',
    'bristle-impasto-hard',
    'bristle-chalk',
    'bristle-fiber-soft',
    'bristle-solid',
    'bristle-solid-paint',
  ] as const;
  const NON_LIFT_TOOLS: readonly AquarelleTool[] = ['brush', 'watercolor', 'water', 'blender', 'photoPrint'];

  it('shows the group for the eight Medium surface responses under every non-lift tool', () => {
    for (const tool of NON_LIFT_TOOLS) {
      for (const id of SURFACE_RESPONSES) {
        expect(isPhotoTipsGroupVisible(tool, id), `${tool} + ${id}`).toBe(true);
      }
    }
  });

  it('hides the group under Lift even for a surface response', () => {
    for (const id of SURFACE_RESPONSES) {
      expect(isPhotoTipsGroupVisible('lift', id), `lift + ${id}`).toBe(false);
    }
  });

  it('hides the group for Pen 1B, the watercolor responses and unknown ids', () => {
    for (const tool of NON_LIFT_TOOLS) {
      for (const id of ['pen', 'round', 'detail', 'flat', 'dagger', 'sponge', 'spatter', 'mop', '']) {
        expect(isPhotoTipsGroupVisible(tool, id), `${tool} + ${id || '<empty>'}`).toBe(false);
      }
    }
  });

  it('leaves the seven-group table untouched (Photo tips is not a row group)', () => {
    expect(AQUARELLE_PARAM_GROUPS.map((group) => group.id)).not.toContain('photoTips');
    expect(AQUARELLE_PARAM_ROWS.some((row) => /photo/i.test(row.key))).toBe(false);
  });
});
