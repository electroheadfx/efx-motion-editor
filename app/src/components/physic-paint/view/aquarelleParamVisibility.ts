// ============================================================
//  quick 261121-mtu — the Paint panel's visibility law.
//
//  Matrix 2 of the plan: the panel's rows are a function of the
//  ACTIVE TOOL and the ACTIVE MEDIUM, never of the tool alone.
//  This module is the ONE source for the rendered rows and the
//  group headings; `AquarelleGlobalsPanel` maps it and owns no
//  row list of its own.
//
//  Pure data + two selectors: no Preact, no DOM, no signals, no
//  writes. Hiding a row never changes a stored value — every key
//  stays in `AQUARELLE_GLOBAL_KEYS`, the medium records, the
//  recorded stroke bag and the Reset write set, so this is an
//  exposure law with NO schema change and NO migration.
//
//  Decision B (artist, 2026-11-21): the Refill row is hidden for
//  the Acrylic (Gouache) medium — its record fixes 0 — AND for the
//  Watercolor medium: the engine binds `uRefillRate` only into the
//  bristle carrier (`bristleCarrierFS`), so the fluid row is dead.
//
//  quick 261121-mtu (rev 3): PICKUP follows the same audit — the
//  engine binds it only as the bristle carrier rate (`uPickupRate`)
//  and the gather's smear (`uSmear`), so the watercolor context
//  hides it too.
//
//  quick 261124-iq9: VISCOSTY and WATER are hidden for the Gouache
//  (acrylic) paint context — the opaque medium reads neither — and
//  stay visible for Watercolor. This is an exposure law, not a
//  watermark: `hiddenForMedia` is consulted only in the paint
//  branch, so the Water tool's fluid set keeps Viscosity under
//  every medium. `isAquarelleParamRowVisible` is the ONE selector
//  the Paint panel and the Studio top bar share.
//
//  `body` has no row anywhere (bag-only, Reset-only) and
//  `wetSeconds` has no row (it is seconds, not a 0..100 global) —
//  neither appears in `AQUARELLE_PARAM_ROWS` by design.
//
//  2026-11-27 (artist's live ruling): Emboss is the Medium (acrylic)
//  context's row — it has nothing to do with watercolor, so the watercolor
//  context no longer renders it in the Paint tab or the top bar. The row
//  keeps its 0..5 test band and the trailing Relief section for acrylic.
//  The Grain row's control is a fixed Paint-tab top row (after Brush
//  size), so the group row is hidden here (the key keeps its
//  Reset/persistence).
//
//  quick 261128-r9p: the Edge-blur pair (Edge blur / Edge blur falloff)
//  joins the paint context under Opacity — acrylic only, like Opacity.
//
//  quick 261222-vo7 (artist UAT revision 2026-12-23): the Medium
//  edge-thickness ridge's Edge thickness row (reliefEdge) moved out of
//  the Render tab's Brush & tip section into the Relief group beside
//  Emboss — acrylic paint context only, 0..100, same key/record.
//
//  quick 261225-hvk: the Blender tool (rail seat after Water) owns a fixed
//  pair of its own — Blend strength (`blendStrength`) and Dilution
//  (`dilution`), both `blender: true` + `fixed: true`.
//
//  quick 261226-qeu: the Blend tool is the pigment-free Medium stroke, so its
//  arm also harvests the Relief group rows (emboss, reliefEdge,
//  reliefPressure): a blender context renders the fixed pair plus the Relief
//  section (5 rows), and the Relief heading renders for it.
// ============================================================

import {
  DEFAULT_MEDIUM_ID,
  isSurfaceBristleResponseId,
  type MediumId,
} from '@efxlab/efx-watercolor';
import type { AquarelleTool } from '@efxlab/efx-watercolor/payload';
import type { AquarelleGlobalKey } from './aquarelleRecordState';

export type AquarelleParamGroupId =
  | 'medium'
  | 'paint'
  | 'drying'
  | 'noise'
  | 'fibers'
  | 'watercolor'
  | 'relief'
  | 'eraser';

export interface AquarelleParamGroup {
  readonly id: AquarelleParamGroupId;
  readonly label: string;
}

/**
 * One slider row. The context flags are the whole visibility law:
 *  - `paint`: this row belongs to the three paint tools (Brush /
 *    Watercolor / Pen). `'all'` = every medium; an array restricts;
 *    absent = not a paint row.
 *  - `hiddenForMedia`: subtracts media INSIDE the paint context only.
 *  - `water` / `blender` / `lift`: add the row to the Water tool / Blender
 *    tool / Eraser context.
 */
export interface AquarelleParamRow {
  readonly key: AquarelleGlobalKey;
  readonly label: string;
  readonly group: AquarelleParamGroupId;
  readonly min?: number;
  readonly max?: number;
  readonly paint?: readonly MediumId[] | 'all';
  readonly hiddenForMedia?: readonly MediumId[];
  /**
   * Hidden in EVERY context, for every medium. Used while a row's feature is
   * gated off or its control lives elsewhere: the row stays in the list (and
   * keeps its band) so the medium record, the Reset key set and the
   * persistence keep working, but no panel renders it. See the Feather and
   * Grain rows.
   */
  readonly hidden?: boolean;
  /**
   * Rendered by the tab's FIXED TOP SECTION, so it never joins a group. The
   * row stays in the table and in {@link visibleAquarelleParamRows} (the top
   * bar and the shared visibility selector keep seeing it); only
   * {@link visibleAquarelleParamGroups} drops it. The panel owns its slot —
   * Opacity renders directly under Brush size, above Grain (2026-11-29
   * artist's ruling). See the Opacity row.
   */
  readonly fixed?: boolean;
  /**
   * The row STORES transparency (0 = opaque) but renders and edits OPACITY
   * (max = opaque). The panel inverts for display and maps back on change, so
   * the stored keys, the medium records and the engine keep the shipped
   * transparency semantics. See the Opacity row.
   */
  readonly invert?: boolean;
  readonly water?: boolean;
  /** The Blender tool context's row (quick 261225-hvk): Blend strength and Dilution; quick 261226-qeu adds the Relief group to the arm. */
  readonly blender?: boolean;
  readonly lift?: boolean;
}

export interface VisibleAquarelleParamGroup {
  readonly id: AquarelleParamGroupId;
  readonly label: string;
  readonly rows: readonly AquarelleParamRow[];
}

/** Fixed group order (spec §8). An empty group renders no heading.
 *  2026-11-27 (artist's live ruling): the Transparency group is RETIRED — its
 *  lateral fade read as a zebra band where a stroke's edge crossed a
 *  contrasting under. The surviving transparency is ONE global amount
 *  (`edgeFade`, relabelled Transparency) and lives in Paint & reservoir under
 *  Blend (key `pickup`); its falloff row is gone with the lateral law. `noise` keeps the
 *  break-up pair (Feather noise / Feather falloff, Spec 11). `fibers` is the
 *  drawn bristle trellis section (warp + line / cells / value, 2026-11-28).
 *  `relief` is the Medium (acrylic) context's trailing Relief section
 *  (Emboss + Edge thickness). */
export const AQUARELLE_PARAM_GROUPS: readonly AquarelleParamGroup[] = Object.freeze([
  Object.freeze({ id: 'medium', label: 'Medium' }),
  Object.freeze({ id: 'paint', label: 'Paint & reservoir' }),
  Object.freeze({ id: 'drying', label: 'Drying' }),
  Object.freeze({ id: 'noise', label: 'Noise' }),
  Object.freeze({ id: 'fibers', label: 'Fibers' }),
  Object.freeze({ id: 'watercolor', label: 'Watercolor only' }),
  Object.freeze({ id: 'relief', label: 'Relief' }),
  Object.freeze({ id: 'eraser', label: 'Eraser' }),
]);

/** Post-UAT (2026-11-21): emboss relief is very hard above 15, so the
 *  row's band is capped here — this is the ONE home of the cap (the
 *  panel only forwards `row.max`).
 *  2026-11-27 (artist's live ruling): the row keeps its 0..5 test band
 *  for the Medium (acrylic) context only — watercolor never renders it.
 *  The engine still honours a negative recorded emboss (the row no longer
 *  offers one). This pair is the ONE home of the band. */
const EMBOSS_MIN = 0;
const EMBOSS_MAX = 5;

const WATERCOLOR_ONLY: readonly MediumId[] = Object.freeze(['watercolor']);
/** The only bristle medium — Feather is the bristle band's width (spec §3). */
const BRISTLE_MEDIA: readonly MediumId[] = Object.freeze(['acrylic']);
/** Decision B: Acrylic fixes Refill at 0; the fluid path never reads it. */
const REFILL_HIDDEN: readonly MediumId[] = Object.freeze(['acrylic', 'watercolor']);
/**
 * quick 261121-mtu (rev 3): Blend (the `pickup` key) is the bristle carrier's
 * reservoir rate (`uPickupRate`) and the gather's deposit smear (`uSmear`) —
 * the ONLY two bindings. The fluid path reads neither, so the row is dead for
 * the fluid watercolor context and hidden there.
 */
const PICKUP_HIDDEN: readonly MediumId[] = Object.freeze(['watercolor']);
/**
 * quick 261124-iq9: Viscosity and Water are hidden for the Gouache (acrylic)
 * paint context — the opaque medium reads neither — and stay visible for
 * Watercolor. The paint branch is the only consumer, so the Water tool keeps
 * Viscosity via its `water: true` filter.
 */
const ACRYLIC_HIDDEN: readonly MediumId[] = Object.freeze(['acrylic']);

/**
 * The twenty-seven rows in Matrix 2's order (twenty-three canvas rows — the
 * four Fibers rows and the Edge-blur pair among them — plus the Blender-context
 * Blend strength + Dilution pair, the Blend paint-mask option row
 * (`blendIgnoreMask`) beside them and the Eraser-context Lift row). The Replace
 * strength row left this table for the Render tab (quick 261221-fte); quick
 * 261222-vo7 revision (artist UAT 2026-12-23) brings the Relief group's Edge
 * thickness row (`reliefEdge`) in beside Emboss; quick 261225-gdd appends the
 * Medium's Pressure thickness row (`reliefPressure`) after it; quick
 * 261225-hvk appends the blender pair (`blendStrength`, `dilution`) before
 * Lift; quick 261227-ctf appends the Blend paint-mask option row
 * (`blendIgnoreMask`) beside the blender pair before Lift. Reset restores the
 * active medium record and then the four Fibers defaults (the fiber keys are
 * NOT medium-record keys), in ONE batch.
 */
export const AQUARELLE_PARAM_ROWS: readonly AquarelleParamRow[] = Object.freeze([
  Object.freeze({
    key: 'viscosity',
    label: 'Viscosity',
    group: 'medium',
    paint: 'all',
    hiddenForMedia: ACRYLIC_HIDDEN,
    water: true,
  }),
  Object.freeze({ key: 'load', label: 'Pigment', group: 'paint', paint: 'all' }),
  Object.freeze({
    key: 'pickup',
    label: 'Blend',
    group: 'paint',
    paint: 'all',
    hiddenForMedia: PICKUP_HIDDEN,
  }),
  // 2026-11-27 (artist's live ruling): Edge transparency's lateral fade is
  // retired; the SAME `edgeFade` key is now ONE global transparency. The row
  // renders as OPACITY — 100 is opaque (the default), 0 fully transparent
  // (`invert`; the stored key keeps the transparency semantics), and the
  // former Edge falloff row is gone with the lateral law.
  // 2026-11-29 (artist's live ruling): the row is FIXED — the panel renders
  // it directly under Brush size (above Grain) for every bristle tool, so it
  // never joins the Paint & reservoir group. The row stays in the table and
  // in `visibleAquarelleParamRows`: the top bar and the shared visibility
  // selector keep their Opacity slider.
  Object.freeze({
    key: 'edgeFade',
    label: 'Opacity',
    group: 'paint',
    paint: BRISTLE_MEDIA,
    fixed: true,
    invert: true,
  }),
  // quick 261128-r9p: the Edge-blur pair, directly under Opacity — acrylic
  // only (BRISTLE_MEDIA), like Opacity. Blur 0 is the neutral gate; the
  // falloff row is inert while blur is 0 but keeps its own band (the
  // Emboss/Feather precedent: the pair is exposure + persistence, no
  // per-row gating).
  Object.freeze({ key: 'edgeBlur', label: 'Edge blur', group: 'paint', paint: BRISTLE_MEDIA }),
  Object.freeze({
    key: 'edgeBlurFalloff',
    label: 'Edge blur falloff',
    group: 'paint',
    paint: BRISTLE_MEDIA,
  }),
  // The Fibers section (2026-11-28, artist UAT): the drawn bristle trellis.
  // Four bristle-only rows — the lattice warp and the three fiber laws. The
  // row bands are the ONE home of the band (Emboss 0..5 precedent): 70 is the
  // top of the continuous-lane track and 30 the top of the cell track; the
  // engine keeps the canonical /100 mapping and honours a recorded value
  // as-is.
  Object.freeze({ key: 'fiberWarp', label: 'Fiber warp', group: 'fibers', paint: BRISTLE_MEDIA }),
  Object.freeze({
    key: 'fiberLine',
    label: 'Fiber line',
    group: 'fibers',
    paint: BRISTLE_MEDIA,
    max: 70,
  }),
  Object.freeze({
    key: 'fiberCell',
    label: 'Fiber cells',
    group: 'fibers',
    paint: BRISTLE_MEDIA,
    max: 30,
  }),
  Object.freeze({ key: 'fiberValue', label: 'Fiber value', group: 'fibers', paint: BRISTLE_MEDIA }),
  Object.freeze({
    key: 'refill',
    label: 'Refill',
    group: 'paint',
    paint: 'all',
    hiddenForMedia: REFILL_HIDDEN,
  }),
  // quick 261202-m70: the Water row is live on the Water tool too (one-row
  // law). Its Paint-tab exposure and medium gate are unchanged.
  Object.freeze({
    key: 'water',
    label: 'Water',
    group: 'drying',
    paint: 'all',
    hiddenForMedia: ACRYLIC_HIDDEN,
    water: true,
  }),
  Object.freeze({ key: 'dry', label: 'Dry speed', group: 'drying', paint: 'all', water: true }),
  // quick 261127-jox: HIDDEN (Emboss precedent). The legacy Feather amplitude
  // row is a duplicate control — quick 261126-v8j re-indexed `featherNoise` to
  // own the same edge raggedness (0 zeroes it, 20 is the shipped base look,
  // above 20 breaks the body up). The key stays in AQUARELLE_GLOBAL_KEYS, both
  // medium records, the per-stroke bag and the Reset write set, and the engine
  // still multiplies by the recorded Feather; only the ROW is hidden.
  Object.freeze({ key: 'feather', label: 'Feather', group: 'noise', paint: BRISTLE_MEDIA, hidden: true }),
  // Spec 11: the break-up pair — the Noise section's pair. Same BRISTLE_MEDIA
  // law and the same GlobalSlider; `featherNoise` 0 is the clean edge, 20 the
  // neutral base look and 100 the full break-up, while `featherFalloff` 50 is
  // the shipped opening.
  Object.freeze({ key: 'featherNoise', label: 'Feather noise', group: 'noise', paint: BRISTLE_MEDIA }),
  Object.freeze({ key: 'featherFalloff', label: 'Feather falloff', group: 'noise', paint: BRISTLE_MEDIA }),
  Object.freeze({ key: 'flow', label: 'Flow', group: 'watercolor', paint: WATERCOLOR_ONLY, water: true }),
  Object.freeze({ key: 'bleed', label: 'Bleed', group: 'watercolor', paint: WATERCOLOR_ONLY, water: true }),
  Object.freeze({ key: 'edge', label: 'Edges', group: 'watercolor', paint: WATERCOLOR_ONLY, water: true }),
  // 2026-11-27 (artist's live ruling): the Grain control is the Paint tab's
  // FIXED top row, rendered right after Brush size under every medium (it is
  // a global knob to the artist, not a Watercolor-only group row). The ROW
  // stays in the table — hidden from the group list — so the medium record,
  // the Reset key set, the per-stroke bag and the persistence keep their
  // shape (the Feather precedent).
  Object.freeze({
    key: 'granulation',
    label: 'Grain',
    group: 'watercolor',
    paint: WATERCOLOR_ONLY,
    water: true,
    hidden: true,
  }),
  // 2026-11-27 (artist's live ruling): Emboss closes the Medium (acrylic)
  // Paint tab — its own trailing Relief section, tested at 0..5. It is NOT a
  // watercolor row: the watercolor context never renders it.
  Object.freeze({
    key: 'emboss',
    label: 'Emboss',
    group: 'relief',
    min: EMBOSS_MIN,
    max: EMBOSS_MAX,
    paint: BRISTLE_MEDIA,
  }),
  // quick 261222-vo7 revision (artist UAT 2026-12-23): the Medium
  // edge-thickness ridge row, beside Emboss in the Relief section — the
  // Medium (acrylic) paint context only, default 0..100 band (50 is the
  // Medium preset default; 0 = no rim, identity).
  Object.freeze({
    key: 'reliefEdge',
    label: 'Edge thickness',
    group: 'relief',
    paint: BRISTLE_MEDIA,
  }),
  // quick 261225-gdd: the Medium's pressure→thickness gain row — the Relief
  // group of the Medium (acrylic) paint context only, after Edge thickness,
  // default 0..100 band (50 is the neutral ramp).
  Object.freeze({
    key: 'reliefPressure',
    label: 'Pressure thickness',
    group: 'relief',
    paint: BRISTLE_MEDIA,
  }),
  // quick 261225-hvk: the Blender tool context's two FIXED rows — Blend
  // strength (`blendStrength`) and Dilution (`dilution`), 0..100, default 50.
  // `blender: true` alone (no paint/water/lift flag): only the blender arm
  // harvests them, and `fixed: true` keeps them out of every group heading.
  Object.freeze({
    key: 'blendStrength',
    label: 'Blend strength',
    group: 'paint',
    fixed: true,
    blender: true,
  }),
  Object.freeze({
    key: 'dilution',
    label: 'Dilution',
    group: 'paint',
    fixed: true,
    blender: true,
  }),
  // quick 261227-ctf: the Blend context's paint-mask switch — "Ignore paint
  // mask", 0..100, default 100 (ON). Same fixed blender-only row shape as the
  // Blend strength / Dilution pair above.
  Object.freeze({
    key: 'blendIgnoreMask',
    label: 'Ignore paint mask',
    group: 'paint',
    fixed: true,
    blender: true,
  }),
  Object.freeze({ key: 'lift', label: 'Lift', group: 'eraser', lift: true }),
]);

/**
 * The rows a context renders, in row order. The Eraser renders the Lift
 * row alone; the Water tool renders its own fluid set; the Blender tool
 * renders its fixed Blend strength + Dilution pair, the Ignore paint mask
 * switch (quick 261227-ctf) plus the Relief group rows (quick 261226-qeu:
 * the pigment-free Medium stroke); every other tool
 * is a paint tool, where the medium (null → the canonical default)
 * decides the harvest.
 */
export function visibleAquarelleParamRows(
  tool: AquarelleTool,
  mediumId: MediumId | null,
): AquarelleParamRow[] {
  if (tool === 'lift') {
    return AQUARELLE_PARAM_ROWS.filter((row) => row.lift === true && row.hidden !== true);
  }
  if (tool === 'water') {
    return AQUARELLE_PARAM_ROWS.filter((row) => row.water === true && row.hidden !== true);
  }
  if (tool === 'blender') {
    return AQUARELLE_PARAM_ROWS.filter(
      (row) => (row.blender === true || row.group === 'relief') && row.hidden !== true,
    );
  }
  const medium = mediumId ?? DEFAULT_MEDIUM_ID;
  return AQUARELLE_PARAM_ROWS.filter((row) => {
    if (row.paint === undefined) return false;
    if (row.hidden === true) return false;
    if (row.paint !== 'all' && !row.paint.includes(medium)) return false;
    if (row.hiddenForMedia?.includes(medium)) return false;
    return true;
  });
}

/**
 * quick 261124-iq9: is ONE row visible in this context? A membership test
 * over {@link visibleAquarelleParamRows} — the Paint panel and the Studio top
 * bar read this same selector, so a row the panel hides can never keep a
 * top-bar slider alive (or the reverse).
 */
export function isAquarelleParamRowVisible(
  tool: AquarelleTool,
  mediumId: MediumId | null,
  key: AquarelleGlobalKey,
): boolean {
  return visibleAquarelleParamRows(tool, mediumId).some((row) => row.key === key);
}

/**
 * 261229-fu7: is the Paint tab's Photo tips group visible in this context?
 * The group lives beside the 8 Medium surface responses under a non-lift
 * tool — the SAME surface-bristle predicate as the record gate
 * (`isSurfaceBristleResponseId`; Pen 1B and the watercolor responses never
 * show it). NOT an AQUARELLE_PARAM_GROUPS row: the panel renders the group
 * from this predicate, so the row table and both selectors stay unchanged.
 */
export function isPhotoTipsGroupVisible(tool: AquarelleTool, brushId: string): boolean {
  return tool !== 'lift' && isSurfaceBristleResponseId(brushId);
}

/**
 * The same rows grouped for rendering, in the fixed group order, with
 * empty groups dropped (a heading never renders over nothing). FIXED rows
 * never join a group — the panel renders them in its top section (Opacity
 * under Brush size). They stay in {@link visibleAquarelleParamRows}.
 */
export function visibleAquarelleParamGroups(
  tool: AquarelleTool,
  mediumId: MediumId | null,
): VisibleAquarelleParamGroup[] {
  const visible = visibleAquarelleParamRows(tool, mediumId);
  const groups: VisibleAquarelleParamGroup[] = [];
  for (const group of AQUARELLE_PARAM_GROUPS) {
    const rows = visible.filter((row) => row.fixed !== true && row.group === group.id);
    if (rows.length === 0) continue;
    groups.push({ id: group.id, label: group.label, rows });
  }
  return groups;
}
