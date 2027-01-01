// ============================================================
//  spine.ts — the ONE vector spine: anchors → evaluated path.
//
//  REUSE CONTRACT: the payload (61-03), the adapter (61-04) and
//  the handle overlay (61-09) all index into THIS module. Do not
//  re-derive the handle law, the station list or the width law
//  anywhere else — a second copy is a second curve.
//
//  Three laws this module owns:
//    1. DERIVED HANDLES. An `auto` anchor stores no handles; both
//       are recomputed from its neighbours on every evaluation, so
//       moving an anchor moves the neighbouring tangents with it
//       and nothing can drift out of sync. A `bezier` anchor keeps
//       the handles it was authored with.
//    2. ARC-LENGTH STATIONS. The sampled station list is the single
//       ordering authority. Every consumer (width law, overlay,
//       adapter) indexes this list; no second station definition.
//    3. PER-VERTEX PAINT. An anchor carries a width factor only once
//       it is edited (D-10); absent reads ANCHOR_WIDTH_DEFAULT, and a
//       uniform profile stores nothing. An anchor may ADDITIONALLY
//       carry an explicit colour (261111-wd6), the revision of
//       VEC-04's "width is the only per-anchor paint property". The
//       two sparsity rules differ on purpose: width is elided at its
//       default, while an explicit colour is stored even when it
//       equals the stroke colour — "explicitly red" and "inherit the
//       stroke's red" are different intents. Absent means inherit.
//       The factor is a multiplier of the brush size (D-09), never a
//       pixel radius, and nothing here clamps it below its published
//       0.2..20 range.
//
//  PURITY: no imports, no Preact, no signals, no DOM, no engine, no
//  unseeded RNG, and no pixel / zoom / viewport term. Coordinates
//  are document uv — this module knows nothing about the canvas.
// ============================================================

/** A point in document uv space. */
export interface Vec2 {
  readonly x: number
  readonly y: number
}

/**
 * D-01: exactly two anchor kinds — a smooth anchor whose handles are
 * derived, and a Bézier anchor carrying its own coupled handles.
 */
export type VectorAnchorKind = 'auto' | 'bezier'

/** One editable point on a vector stroke, in document uv. */
export interface VectorAnchor {
  readonly x: number
  readonly y: number
  readonly kind: VectorAnchorKind
  /** Absolute document-uv endpoint of the incoming handle (`bezier` anchors). */
  readonly in?: Vec2
  /** Absolute document-uv endpoint of the outgoing handle (`bezier` anchors). */
  readonly out?: Vec2
  /** Width multiplier of the stroke's brush size (D-09). Absent reads 1. */
  readonly width?: number
  /**
   * 261111-wd6: explicit vertex colour in canonical `#rrggbb`. Absent means
   * "inherit the stroke colour"; unlike `width` there is NO default elision —
   * an explicit colour is stored even when it equals the stroke colour.
   */
  readonly color?: string
}

/** The handles actually used for one anchor on this evaluation. */
export interface ResolvedAnchorHandles {
  readonly in: Vec2
  readonly out: Vec2
}

/** The evaluated spine: one point per sample plus its arc-length station. */
export interface SampledVectorPath {
  readonly points: readonly Vec2[]
  readonly stations: readonly number[]
}

/**
 * Knot exponent of the auto-smooth family — 0.5 is centripetal (Q11).
 * Exported so the overlay and the later plans name the family from here
 * instead of carrying a literal.
 */
export const AUTO_SMOOTH_ALPHA = 0.5

/** Published lower bound of a vertex width multiplier. */
export const ANCHOR_WIDTH_MIN = 0.2

/**
 * Published upper bound of a vertex width multiplier — ×20. This is the ONE
 * storage / evaluation ceiling: `clampAnchorWidth`, the per-anchor factor read,
 * `sampleVectorWidths`, the engine's scripted width channel and the payload
 * reopen guard all inherit it, so no second ceiling may be introduced. The UI's
 * ×10 slider track is an app constant layered on top, not a second ceiling.
 */
export const ANCHOR_WIDTH_MAX = 20

/** The width of an anchor that was never edited (D-10: absent reads 1). */
export const ANCHOR_WIDTH_DEFAULT = 1

/** Maximum arc-length distance between two consecutive spine samples, in uv. */
export const PATH_SAMPLE_STEP_UV = 0.002

function isFinitePoint(point: Vec2 | undefined): point is Vec2 {
  return point !== undefined && Number.isFinite(point.x) && Number.isFinite(point.y)
}

function distance(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * Duplicate fallback: drop non-finite anchors and any anchor sitting exactly
 * on the immediately preceding kept anchor. Centripetal tangents divide by the
 * neighbour distance, so a duplicated point must never reach the evaluator.
 * Input order is preserved — the list order IS the path order.
 */
export function normaliseVectorAnchors(anchors: readonly VectorAnchor[]): readonly VectorAnchor[] {
  const kept: VectorAnchor[] = []
  for (const anchor of anchors) {
    if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) continue
    const previous = kept[kept.length - 1]
    if (previous !== undefined && previous.x === anchor.x && previous.y === anchor.y) continue
    kept.push(anchor)
  }
  return kept
}

function handlesFor(anchors: readonly VectorAnchor[], index: number): ResolvedAnchorHandles {
  const anchor = anchors[index]!
  if (anchor.kind === 'bezier' && isFinitePoint(anchor.in) && isFinitePoint(anchor.out)) {
    return { in: { x: anchor.in.x, y: anchor.in.y }, out: { x: anchor.out.x, y: anchor.out.y } }
  }
  const last = anchors.length - 1
  if (last === 0) {
    const point = { x: anchor.x, y: anchor.y }
    return { in: { ...point }, out: { ...point } }
  }
  // Endpoints take the one-sided tangent (P1 - P0) / 3; interior anchors take
  // the two-sided (P_next - P_prev) / 6 of the auto-smooth family. Both handles
  // are written as ONE division ((n·P -+ delta) / n) instead of P -+ delta/n:
  // the exact handles are rationals (e.g. 4/6), and the single rounding is what
  // pins the golden literals and keeps hydrate re-derivation bit-identical.
  const scale = index === 0 || index === last ? 3 : 6
  const before = anchors[Math.max(0, index - 1)]!
  const after = anchors[Math.min(last, index + 1)]!
  const dx = after.x - before.x
  const dy = after.y - before.y
  return {
    in: { x: (scale * anchor.x - dx) / scale, y: (scale * anchor.y - dy) / scale },
    out: { x: (scale * anchor.x + dx) / scale, y: (scale * anchor.y + dy) / scale },
  }
}

/**
 * The handles every anchor draws with on this evaluation. Derived handles are
 * never stored on an `auto` anchor and the input list is never mutated.
 * Neighbours are read from the normalised list, so a duplicate cannot shift
 * the remaining tangents.
 */
export function resolveAnchorHandles(
  anchors: readonly VectorAnchor[],
): readonly ResolvedAnchorHandles[] {
  const normalised = normaliseVectorAnchors(anchors)
  const resolved: ResolvedAnchorHandles[] = []
  for (let index = 0; index < normalised.length; index++) resolved.push(handlesFor(normalised, index))
  return resolved
}

function cubicPointAt(start: Vec2, controlA: Vec2, controlB: Vec2, end: Vec2, t: number): Vec2 {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * start.x + b * controlA.x + c * controlB.x + d * end.x,
    y: a * start.y + b * controlA.y + c * controlB.y + d * end.y,
  }
}

interface PathWalk extends SampledVectorPath {
  /** Arc-length station at which each normalised anchor is reached. */
  readonly anchorStations: readonly number[]
}

/**
 * The one walk every consumer indexes. Emits the first anchor, then the
 * interior samples of each segment (no wider than PATH_SAMPLE_STEP_UV along
 * the chord estimate) and the segment's end anchor, accumulating straight-line
 * arc length into a strictly increasing station list. A segment whose endpoint
 * coincides with the last emitted point contributes no zero-length sample.
 */
function walkPath(anchors: readonly VectorAnchor[]): PathWalk {
  const points: Vec2[] = []
  const stations: number[] = []
  const anchorStations: number[] = []
  if (anchors.length === 0) return { points, stations, anchorStations }

  const handles = anchors.map((_, index) => handlesFor(anchors, index))
  let total = 0
  let cursor: Vec2 = { x: anchors[0]!.x, y: anchors[0]!.y }
  points.push(cursor)
  stations.push(0)
  anchorStations.push(0)

  for (let index = 0; index < anchors.length - 1; index++) {
    const start = anchors[index]!
    const end = anchors[index + 1]!
    const controlA = handles[index]!.out
    const controlB = handles[index + 1]!.in
    const chord = distance(start, end)
    const steps = Math.max(1, Math.ceil(chord / PATH_SAMPLE_STEP_UV))
    for (let step = 1; step < steps; step++) {
      const sample = cubicPointAt(start, controlA, controlB, end, step / steps)
      const advance = distance(cursor, sample)
      if (advance <= 0) continue
      total += advance
      points.push(sample)
      stations.push(total)
      cursor = sample
    }
    const advance = distance(cursor, end)
    if (advance > 0) {
      total += advance
      cursor = { x: end.x, y: end.y }
      points.push(cursor)
      stations.push(total)
    }
    anchorStations.push(total)
  }

  return { points, stations, anchorStations }
}

/**
 * Evaluate the anchor list into a spine polyline. The returned stations are
 * strictly increasing and indexed one-to-one with the points; they are the
 * only arc-length authority in the package.
 */
export function sampleVectorPath(anchors: readonly VectorAnchor[]): SampledVectorPath {
  const { points, stations } = walkPath(normaliseVectorAnchors(anchors))
  return { points, stations }
}

/** Total arc length of the evaluated spine; 0 for fewer than two anchors. */
export function pathLength(anchors: readonly VectorAnchor[]): number {
  const { stations } = walkPath(normaliseVectorAnchors(anchors))
  return stations.length === 0 ? 0 : stations[stations.length - 1]!
}

/**
 * Guard the published 0.2..20 range (D-09). This clamp exists ONLY to bound
 * the range; it must never lower a factor that is already inside it — C-03
 * forbids the upper bound at 1.0 that `Engine.ts:844` applies to `scriptScale`,
 * which is why the ceiling here is ANCHOR_WIDTH_MAX and never 1. A non-finite
 * factor reads the default.
 */
export function clampAnchorWidth(value: number): number {
  if (!Number.isFinite(value)) return ANCHOR_WIDTH_DEFAULT
  return Math.min(ANCHOR_WIDTH_MAX, Math.max(ANCHOR_WIDTH_MIN, value))
}

/**
 * The factor one anchor contributes: absent reads 1 (D-10), present is clamped
 * into the published range. Interpolation and the uniform test both read this
 * single definition, so a sparse profile can never disagree with itself.
 */
function anchorWidthFactor(anchor: VectorAnchor): number {
  return anchor.width === undefined ? ANCHOR_WIDTH_DEFAULT : clampAnchorWidth(anchor.width)
}

/**
 * D-10: true when the profile stores nothing worth persisting — every anchor
 * carries either no factor or exactly the default. A caller that sees true must
 * write no width data at all.
 */
export function isUniformWidthProfile(anchors: readonly VectorAnchor[]): boolean {
  return normaliseVectorAnchors(anchors).every(
    (anchor) => anchorWidthFactor(anchor) === ANCHOR_WIDTH_DEFAULT,
  )
}

/** The only hex colour form this module accepts: optional `#`, 3/6/8 digits. */
const ANCHOR_COLOR_PATTERN = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/

/**
 * 261111-wd6: the package's ONE hex-colour law for a vertex colour. Accepts
 * 3, 6 or 8 hex digits with an optional leading `#`; `#rgb` expands by
 * doubling each digit; the 8-digit form drops its alpha pair; the result is
 * always lowercase `#rrggbb`. Every other value — including non-strings —
 * returns undefined, so callers can fail closed instead of throwing.
 *
 * This module still has NO imports: the app's private `normalizeHexInput`
 * (RightPanelColorTab.tsx) is mirrored, never imported.
 */
export function normaliseAnchorColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const match = ANCHOR_COLOR_PATTERN.exec(value)
  if (match === null) return undefined
  const digits = match[1]!.toLowerCase()
  const expanded =
    digits.length === 3
      ? digits[0]! + digits[0]! + digits[1]! + digits[1]! + digits[2]! + digits[2]!
      : digits.slice(0, 6)
  return `#${expanded}`
}

/**
 * 261111-wd6: true when the profile stores no explicit colour at all — every
 * anchor inherits the stroke colour. Exactly `isUniformWidthProfile`'s shape;
 * a caller that sees true must treat the whole stroke as one colour.
 */
export function isUniformColorProfile(anchors: readonly VectorAnchor[]): boolean {
  return normaliseVectorAnchors(anchors).every((anchor) => anchor.color === undefined)
}

function widthAtStation(
  anchors: readonly VectorAnchor[],
  anchorStations: readonly number[],
  station: number,
): number {
  const last = anchors.length - 1
  if (last < 0) return ANCHOR_WIDTH_DEFAULT
  if (last === 0) return anchorWidthFactor(anchors[0]!)
  if (!Number.isFinite(station) || station <= anchorStations[0]!) {
    return anchorWidthFactor(anchors[0]!)
  }
  if (station >= anchorStations[last]!) return anchorWidthFactor(anchors[last]!)
  for (let index = 0; index < last; index++) {
    const start = anchorStations[index]!
    const end = anchorStations[index + 1]!
    if (station > end) continue
    const span = end - start
    const from = anchorWidthFactor(anchors[index]!)
    if (span <= 0) return anchorWidthFactor(anchors[index + 1]!)
    const to = anchorWidthFactor(anchors[index + 1]!)
    return from + (to - from) * ((station - start) / span)
  }
  return anchorWidthFactor(anchors[last]!)
}

/**
 * The width factor at an arc-length station, interpolated linearly between the
 * two bracketing anchors' factors and held at the first / last anchor outside
 * the path. `station` is a position on the spine's own station list (uv).
 */
export function anchorWidthAt(anchors: readonly VectorAnchor[], station: number): number {
  const normalised = normaliseVectorAnchors(anchors)
  const { anchorStations } = walkPath(normalised)
  return widthAtStation(normalised, anchorStations, station)
}

/**
 * One width factor per input point, mapped onto the spine's own arc-length
 * stations. Points at or beyond the end of the spine read the final factor, so
 * a trailing sample can never fall off the profile.
 */
export function sampleVectorWidths(
  anchors: readonly VectorAnchor[],
  points: readonly Vec2[],
): readonly number[] {
  if (points.length === 0) return []
  const normalised = normaliseVectorAnchors(anchors)
  if (normalised.length === 0) return points.map(() => ANCHOR_WIDTH_DEFAULT)
  if (isUniformWidthProfile(normalised)) return points.map(() => ANCHOR_WIDTH_DEFAULT)
  const { points: samples, stations, anchorStations } = walkPath(normalised)
  return points.map((point) => {
    let nearest = 0
    let nearestDistance = Number.POSITIVE_INFINITY
    for (let index = 0; index < samples.length; index++) {
      const sample = samples[index]!
      const dx = point.x - sample.x
      const dy = point.y - sample.y
      const squared = dx * dx + dy * dy
      if (squared < nearestDistance) {
        nearestDistance = squared
        nearest = index
        if (squared === 0) break
      }
    }
    return widthAtStation(normalised, anchorStations, stations[nearest] ?? 0)
  })
}

// ---------------------------------------------------------------------------
//  261111-wd6 — the per-vertex colour sampler. The colour twin of the width
//  law above: ONE station list, ONE nearest-sample mapping, component-wise
//  linear sRGB interpolation, pure and total.
// ---------------------------------------------------------------------------

/** A colour as 0..1 sRGB channels, the form the mixer interpolates. */
interface AnchorColorChannels {
  readonly r: number
  readonly g: number
  readonly b: number
}

/** Parse a canonical `#rrggbb` into 0..1 channels (never called on a bad form). */
function anchorColorChannels(hex: string): AnchorColorChannels {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16) / 255,
    g: Number.parseInt(hex.slice(3, 5), 16) / 255,
    b: Number.parseInt(hex.slice(5, 7), 16) / 255,
  }
}

/** Canonical lowercase `#rrggbb`, each channel clamped then rounded to 0..255. */
function formatAnchorColor(color: AnchorColorChannels): string {
  const channel = (value: number): string => {
    const clamped = Math.min(1, Math.max(0, value))
    return Math.round(clamped * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`
}

/** Component-wise linear sRGB interpolation between two bracketing anchors. */
function mixAnchorColor(
  from: AnchorColorChannels,
  to: AnchorColorChannels,
  u: number,
): AnchorColorChannels {
  return {
    r: from.r + (to.r - from.r) * u,
    g: from.g + (to.g - from.g) * u,
    b: from.b + (to.b - from.b) * u,
  }
}

/**
 * Private to `sampleVectorColors`, which guards the empty list before calling:
 * `anchors` is never empty here, so there is no neutral colour to fall back to.
 */
function colorAtStation(
  anchors: readonly VectorAnchor[],
  anchorStations: readonly number[],
  anchorColors: readonly AnchorColorChannels[],
  station: number,
): AnchorColorChannels {
  const last = anchors.length - 1
  if (last === 0) return anchorColors[0]!
  if (!Number.isFinite(station) || station <= anchorStations[0]!) return anchorColors[0]!
  if (station >= anchorStations[last]!) return anchorColors[last]!
  for (let index = 0; index < last; index++) {
    const start = anchorStations[index]!
    const end = anchorStations[index + 1]!
    if (station > end) continue
    const span = end - start
    if (span <= 0) return anchorColors[index + 1]!
    return mixAnchorColor(anchorColors[index]!, anchorColors[index + 1]!, (station - start) / span)
  }
  return anchorColors[last]!
}

/**
 * 261111-wd6: one canonical colour per input point, mapped onto the spine's
 * own arc-length stations — the exact mapping `sampleVectorWidths` uses, so
 * the two per-vertex paint properties can never disagree about which anchor a
 * sample belongs to. Each anchor's colour is its explicit colour or the base;
 * the two bracketing anchors mix component-wise in sRGB, held at the first /
 * last anchor outside the path, and a malformed authored colour falls back to
 * the base instead of throwing.
 *
 * `baseColor` is the stroke colour the engine installs; the adapter resolves
 * it through the ONE `resolveStrokeBaseColor`. A point grid with no anchors
 * reads it verbatim; a uniform profile reads its canonical form. Values the
 * normaliser cannot canonicalise leave nothing to interpolate from, so every
 * point reads `baseColor` verbatim — this function never invents a colour.
 */
export function sampleVectorColors(
  anchors: readonly VectorAnchor[],
  points: readonly Vec2[],
  baseColor: string,
): readonly string[] {
  if (points.length === 0) return []
  const normalised = normaliseVectorAnchors(anchors)
  if (normalised.length === 0) return points.map(() => baseColor)
  const normalisedBase = normaliseAnchorColor(baseColor)
  if (normalisedBase === undefined) return points.map(() => baseColor)
  if (isUniformColorProfile(normalised)) return points.map(() => normalisedBase)
  const anchorColors = normalised.map((anchor) =>
    anchorColorChannels(normaliseAnchorColor(anchor.color) ?? normalisedBase),
  )
  const { points: samples, stations, anchorStations } = walkPath(normalised)
  return points.map((point) => {
    let nearest = 0
    let nearestDistance = Number.POSITIVE_INFINITY
    for (let index = 0; index < samples.length; index++) {
      const sample = samples[index]!
      const dx = point.x - sample.x
      const dy = point.y - sample.y
      const squared = dx * dx + dy * dy
      if (squared < nearestDistance) {
        nearestDistance = squared
        nearest = index
        if (squared === 0) break
      }
    }
    return formatAnchorColor(
      colorAtStation(normalised, anchorStations, anchorColors, stations[nearest] ?? 0),
    )
  })
}

// ---------------------------------------------------------------------------
//  270101-fsi — the colorStops gradient law: the arc-length linear sRGB twin
//  of sampleVectorColors. Each stop's `i` is a SAMPLE INDEX mapped onto that
//  sample's arc-length station; the colour ramps linearly in sRGB between
//  consecutive stops along the path, the base colour precedes the first stop
//  and the last stop colour is held. One station list, one mixer, pure and
//  total — the module keeps its zero-import contract.
// ---------------------------------------------------------------------------

/**
 * 270101-fsi: one canonical colour per input point from a recorded
 * `colorStops` list — the arc-length gradient twin of `sampleVectorColors`
 * (Quick 12). The law, in order:
 *
 *  - stations are cumulative sample ARC LENGTH (`distance` between
 *    consecutive points — the same mapping `sampleVectorWidths` uses);
 *  - `stop.i` is a sample index, truncated and clamped to
 *    `[0, points.length - 1]` (a non-finite index reads 0) and mapped onto
 *    that sample's station;
 *  - the base colour precedes the first stop (a stop at station 0 paints the
 *    stop colour AT station 0), consecutive stops mix component-wise in
 *    linear sRGB `mixAnchorColor`, the last stop colour is held after it,
 *    and a stop whose colour does not normalise falls back to the base
 *    channels;
 *  - an empty stop list or a base the normaliser cannot canonicalise leaves
 *    nothing to interpolate from, so every point reads `baseColor` verbatim;
 *    an empty point grid returns [].
 *
 * Pure, total, zero imports — this function never throws and never invents a
 * colour.
 */
export function sampleStopColors(
  stops: readonly { readonly i: number; readonly color: string }[],
  points: readonly Vec2[],
  baseColor: string,
): readonly string[] {
  if (points.length === 0) return []
  if (stops.length === 0) return points.map(() => baseColor)
  const normalisedBase = normaliseAnchorColor(baseColor)
  if (normalisedBase === undefined) return points.map(() => baseColor)
  const baseChannels = anchorColorChannels(normalisedBase)

  const stations: number[] = [0]
  for (let index = 1; index < points.length; index += 1) {
    stations.push(stations[index - 1]! + distance(points[index - 1]!, points[index]!))
  }

  const lastPoint = points.length - 1
  const stopStations = stops.map((stop) => {
    const raw = Number.isFinite(stop.i) ? Math.trunc(stop.i) : 0
    const clamped = Math.min(lastPoint, Math.max(0, raw))
    return stations[clamped]!
  })
  const stopColors = stops.map((stop) =>
    anchorColorChannels(normaliseAnchorColor(stop.color) ?? normalisedBase),
  )

  const last = stopStations.length - 1
  return points.map((_, index) => {
    const station = stations[index]!
    if (!Number.isFinite(station) || station < stopStations[0]!) return formatAnchorColor(baseChannels)
    if (last === 0) return formatAnchorColor(stopColors[0]!)
    if (station >= stopStations[last]!) return formatAnchorColor(stopColors[last]!)
    for (let k = 0; k < last; k += 1) {
      const start = stopStations[k]!
      const end = stopStations[k + 1]!
      if (station > end) continue
      const span = end - start
      if (span <= 0) return formatAnchorColor(stopColors[k + 1]!)
      return formatAnchorColor(
        mixAnchorColor(stopColors[k]!, stopColors[k + 1]!, (station - start) / span),
      )
    }
    return formatAnchorColor(stopColors[last]!)
  })
}
