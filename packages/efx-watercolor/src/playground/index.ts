// ============================================================
//  Vendored Watercolor Playground engine (MIT).
//  Source: SPECS/v1.1.0-water-color/watercolor-playground
//  License: MIT (see LICENSE.md). Third-party notices: the
//  Navier-Stokes passes follow WebGL-Fluid-Simulation (MIT,
//  Pavel Dobryakov) as recorded in that project's
//  THIRD_PARTY_NOTICES.md.
//
//  Used as-is: the simulation and rendering are UI-independent.
//  This is the reference watercolor engine (look + liquid physics).
// ============================================================

export { WatercolorEngine, DEFAULT_PARAMS, DEFAULT_LIGHT, clampDocSize, MIN_DOC_SIDE, MIN_ZOOM, MAX_ZOOM } from './Engine'
export type { Params, Tool, LightSettings, EngineCallbacks, ExportOptions, DocumentSnapshot, DocState, WholeDoc, LayerId, SheetSnapshot } from './Engine'
export {
  BRUSH_PRESETS,
  buildBrush,
  TIP_SIZE,
  brushGroupOrder,
  brushGroupLabels,
  brushGroupOf,
  brushSections,
} from './brushes'
export type { Brush, BrushPreset, BrushGroupSection, Rotation } from './brushes'
// quick 261207-hnq: the Solid Bristle tuning bag, its shipped defaults and the
// ONE band table — the app's Medium panel imports these from the package root.
// 261209-ndg: the ONE Solid Bristle dynamic-size law — shared by the
// engine's brushRadius and the app's cursor footprint.
// quick 261224-j3y (artist ruling 2026-12-24): the ONE base-size pressure
// taper — 1 (pressure-invariant) for the eight Medium surface responses,
// Math.pow(pressure, exponent) for every other response.
export {
  DEFAULT_SOLID_TUNING,
  SOLID_TUNING_BANDS,
  pressureTaperFactor,
  solidPressureRadius,
  SOLID_PRESSURE_SIZE,
  SOLID_PRESSURE_SIZE_MAX,
  // quick 261221-lqu: the two Solid response ids (the Solid film family) and
  // the eight Medium surface responses — the top-bar dual-band UI gate
  // (direct-drag revision: the eight, matching the Pressure size law).
  SOLID_RESPONSE_IDS,
  SURFACE_BRISTLE_RESPONSE_IDS,
  // quick 261230-jsj: the eleven watercolor-group responses (the Dab brush
  // family beside the eight Medium surface responses).
  WATERCOLOR_RESPONSE_IDS,
} from './bristles'
// 2026-12-08: the sampler rows' internal ceilings — each panel slider rides
// 0..its *MAX linearly (SOLID_TUNING_BANDS carries the full row bands).
export {
  SOLID_TIP_BLUR_MAX,
  SOLID_TIP_MOTION_BLUR_MAX,
  SOLID_TIP_SAMPLE_MAX,
} from './bristles'
export type { SolidTuning, SolidTuningBand } from './bristles'
// quick 261209-q4m: the ONE stable stroke-heading law — the engine's anchored
// tip frame and the Studio cursor ring import the SAME module (preview =
// render), so the hold window and the curvature clamp have one authority.
export { advanceTravelHeading, tipHeadingMinTravel, TIP_HEADING_MIN_PX, TIP_HEADING_MIN_FRAC, TIP_CURVATURE_MAX_RADII } from './tipHeading'
export type { TravelHeadingState } from './tipHeading'
export { PAPERS, DEFAULT_PAPER } from './papers'
export type { PaperPreset } from './papers'
export { StrokeWriter, penSpeed } from './StrokeWriter'
export type { Polyline, WriteOptions, WriteCallbacks } from './StrokeWriter'
export { ghostPath, setGhost, hideGhost } from './ghost'
export {
  toEngineParams,
  DEFAULT_CANONICAL_PARAMS,
  sizeToEngineScale,
  LEGACY_SIZE_MAX_PX,
  SIZE_MAX_PX,
  SIZE_SCALE_AT_MAX,
} from './params'
export type { AquarelleCanonicalParams } from './params'
export { MEDIUMS, MEDIUM_IDS, DEFAULT_MEDIUM_ID, mediumById } from './mediums'
export type { MediumId, MediumParamKey, MediumRecord } from './mediums'
export {
  buildBrushForStroke,
  isBristleResponseId,
  isDabBrushResponseId,
  isSurfaceBristleResponseId,
  isTexturedBristleResponse,
  isWatercolorResponseId,
  normalizeSolidPressureSize,
  normalizeTipOffset,
  strokeTipData,
  TIP_OFFSET_MAX,
} from './brushBridge'
export type { BrushMultiplierOverrides, BrushStrokeOptions } from './brushBridge'
export { pigmentFromHex, hexToRgb, rgbToHex } from './spectral'
export type { Pigment } from './spectral'
export {
  bodyCurve,
  BODY_CURVE_EXPONENT,
  scatteringDeposit,
  SCATTERING_MAX,
  SCATTER_EPSILON,
} from './scattering'
// 67-UAT-2: the decal relief constants — the app's pre-paint ghost preview
// mirrors the emboss arithmetic and reads the SAME normal/shade gains.
export {
  DECAL_NORMAL_GAIN,
  DECAL_SHADE_GAIN,
  DECAL_RELIEF_TOOTH_WEIGHT,
  DECAL_RELIEF_PAPER_HEIGHT_MID,
} from './decalRelief'
