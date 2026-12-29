// ============================================================
//  aquarelleBake — the createBakeHost consumer (56-08, D-21).
//
//  Never re-ports the queue (55 D-21): every turn is submitted
//  to createBakeHost in mode 'flush-survives-navigation' so a
//  long fluid cuisson survives leaving the frame (AQUA-07).
//
//  Pattern properties preserved from finalizationQueue /
//  bakeHost:
//    - BOUNDED TURNS: BAKE_TURN_CONCURRENCY = 2 slot pool
//    - GENERATION-STALE commit guard: a cancelled turn never
//      commits (publish is the commit body)
//    - beginFlush() forced-flush escape for nav/close/save/export
//    - NEVER-REJECTING produce/commit: a bad bake is `failed`
//      data, not a dead fiber
//
//  Bake-window law (D-19 / AQUA-05): the window is per-stroke
//  `diffusionFrames` clamped to DIFFUSION_CAP = 600 — never
//  inferred from wall clock. stepTick never force-dries (P4).
//  Dry events (D-15) fire in recorded order between stroke
//  turns on the same adapter chain. One captured WebP frame per
//  stroke (zero-diffusionFrames → single frame). Unpainted
//  pixels stay alpha 0 (AQUA-08) — the adapter never clears.
// ============================================================

import {
  BAKE_TURN_CONCURRENCY,
  createBakeHost,
  type BakeTurnOutcome,
  type EngineAdapter,
  type StudioStroke,
} from '@efxlab/efx-paint-host'
import {
  buildProgressiveStrokeSchedule,
  getProgressiveFrameStrokes,
} from '@efxlab/efx-paint-host/animation'
import {
  DIFFUSION_CAP,
  type AquarelleStrokePayload,
} from '../payload/toStudioStroke'
import { isAquarelleDryEvent, type AquarelleDryEvent, type AquarellePayloadEvent } from '../payload/dryEvent'
import {
  isAquarellePhotoEvent,
  photoSourcePlacementSignature,
  type AquarellePhotoEvent,
  type AquarellePhotoSourcePlacement,
} from '../payload/photoEvent'
import { aquarelleVisibleSettleTicks } from '../playground/settleCap'

/** One committed WebP frame from a bake turn. */
export interface AquarelleBakeFrame {
  /** Index of the source event in the baked script timeline. */
  readonly eventIndex: number
  /** Index among stroke turns only (Dry events do not increment). */
  readonly strokeIndex: number
  /** Cuisson tick at capture (0 = post-deposit, before any stepTick). */
  readonly tick: number
  /** WebP bytes — the cache publication unit (AQUA-08: alpha 0 unpainted). */
  readonly bytes: Uint8Array
  readonly width: number
  readonly height: number
}

export type AquarelleBakeEncoder = (
  frame: CanvasImageSource,
  width: number,
  height: number,
) => Promise<Uint8Array> | Uint8Array

/**
 * 261017-fz3: the Studio paper a bake must deposit with. `paperId` is the
 * Studio id (fingerprint term); `grainStrength` feeds the engine's
 * `paperTexture` setter; `grainScale` is the display-fond scale (fingerprint
 * term only — deposit grain does not take it).
 */
export interface AquarelleBakePaper {
  readonly paperId: string
  readonly grainStrength: number
  readonly grainScale: number
  /**
   * quick 261222-tgt: paper-level emboss amplitude (uPaperEmboss, 0..2,
   * default 0.3) — fingerprint term only; the engine write rides the adapter's
   * applyPaper seam.
   */
  readonly paperEmboss?: number
}

/**
 * 261017-fz3: cache-key term for the aquarelle WebP frames. A paper change
 * (id, strength, OR scale) must differ so stale frames are a miss.
 * quick 261222-tgt: the always-present `|emb:` term rotates the cache once.
 */
export function aquarellePaperCacheFingerprint(paper: AquarelleBakePaper): string {
  return `paper:${paper.paperId}|str:${paper.grainStrength}|scl:${paper.grainScale}|emb:${paper.paperEmboss ?? 0.3}`
}

/** 261029-bks: which replay law a bake took. */
export type AquarelleBakePath = 'timed' | 'fallback' | 'legacy'

/**
 * HOLD-WET (261123-pee): the end-settle law of a bake.
 *
 * - `'dry'` (the default): today's law — force-dry at the visible settle cap
 *   and bake the fix window, so the committed image is the live cache's denser
 *   capture.
 * - `'wet'`: NO end settle — the sheet keeps mobile pigment and water, exactly
 *   the live held sheet. The cook window, the Dry grouping and the cuisson
 *   clamp are identical; only the end fix is omitted.
 */
export type AquarelleBakeSettle = 'dry' | 'wet'

/**
 * 261029-bks: one diagnostics record per `bake()`, emitted exactly once on
 * every path (timed / fallback / legacy, a cancelled or failed bake included).
 * Carries SCALAR counters and timings only — never pixels, canvases, data URLs
 * or script content (T-bks-01).
 *
 * Counter law (one reading — do not invent a second):
 *
 * - `timelineTicks`: the timed path sums each window's tick span (`tickBudget`
 *   per frame); the fallback path sums `tickBudget`; the legacy path sums the
 *   clamped cuisson per stroke.
 * - `simulatedTicks`: ACTUAL `stepTick` invocations made by the bake on the
 *   adapter — gap-walk steps, the fallback diffusion steps, the legacy cuisson
 *   steps and the end-frame settle steps. It EXCLUDES the sample ticks (they
 *   run inside the adapter's `renderPartialStrokes`/`feedDueSample`, never
 *   through `stepTick`) and the adapter-internal Dry drain (30 clock+tick pairs
 *   inside `applyDry`). This is the CONTEXT-locked definition; `settleTicks`
 *   is the subset of these calls owned by the settle law.
 * - `skippedGapTicks`: clock-only ticks advanced by `skipTicks`.
 * - `settleTicks`: end-frame settle `stepTick` calls (`FIX_SETTLE_TICKS` on the
 *   fix bake, the guard count on the cook-to-sleep). Subset of
 *   `simulatedTicks`.
 * - `gapCount`: gap ranges with `toTick > fromTick` walked by `stepGap`.
 * - Invariant the tests pin (per gap, not global): for every gap `[a,b)`,
 *   `stepTick` calls with an index inside `[a,b)` plus `skippedGapTicks` for
 *   that gap equals `b − a`, and the virtual clock is strictly equal to the
 *   no-skip run. There is NO global `timelineTicks === simulatedTicks +
 *   skippedGapTicks` identity: sample ticks run inside the adapter (never
 *   through `stepTick`), `buildRecordedTimeline` clamps `beginTick` to
 *   `previousEnd` so clamp-adjacent strokes can feed more samples than the
 *   window span, and the settle steps sit outside every window span.
 *   `skippedGapTicks === 0` on the fallback and legacy paths.
 * - `bakeMs`: wall time from `bake()` entry to its return; `encodeMs`:
 *   accumulated `encodeWebp` wall time (cumulative across frames; overlapping
 *   encodes may double-count — document it, do not "fix" it).
 */
export interface AquarelleBakeDiagnostics {
  readonly path: AquarelleBakePath
  readonly timelineTicks: number
  readonly simulatedTicks: number
  readonly skippedGapTicks: number
  readonly gapCount: number
  readonly settleTicks: number
  readonly bakeMs: number
  readonly encodeMs: number
  /**
   * 261030-v1t: how many from-scratch replays the per-frame paint re-pattern
   * ran — one per output frame when `paintSeedVariation` is set, 0 otherwise.
   * With it ON, `timelineTicks` sums every window actually walked (a window is
   * re-walked once per replay that covers it), so ON cost is visible here.
   */
  readonly paintSeedReplays: number
}

/** Non-exported mutable working copy — the per-call accumulator. */
type MutableBakeDiagnostics = {
  -readonly [K in keyof AquarelleBakeDiagnostics]: AquarelleBakeDiagnostics[K]
}

/** 261030-np9: one stroke paired with the output frame the bake started it on. */
export interface AquarelleStrokeFrameAnchor {
  readonly stroke: StudioStroke<AquarelleStrokePayload>
  readonly startFrame: number
}

export interface AquarelleBakeOptions {
  /** WebP encoder. Defaults to canvas.toDataURL when available. */
  encodeWebp?: AquarelleBakeEncoder
  concurrency?: number
  width?: number
  height?: number
  /** Called only for committed turns — a cancelled turn never reaches this. */
  onCommit?: (frame: AquarelleBakeFrame) => void
  /** 261017-fz3: Studio paper — setPaper before replay + cache fingerprint. */
  paper?: AquarelleBakePaper
  /**
   * 261018 progressive Play: when set, bake() emits exactly `frameCount`
   * frames with stroke length growing across the span (the same
   * buildProgressiveStrokeSchedule law engine-1 Play uses) instead of one
   * cumulative frame per stroke. Dry events fire at the next stroke's
   * startFrame; diffusion stepTicks run every frame so the wash develops.
   */
  frameCount?: number
  /**
   * 261026 Motion wiggle (the Play dialog's deformation + position). The
   * aquarelle sheet is cumulative — deposited pigment cannot be re-warped
   * inside the sim — so the pose is applied to each CAPTURED progressive
   * frame instead. Receives the 0-based OUTPUT frame index; the caller adds
   * its absolute start frame. Returning the input frame is allowed (identity).
   */
  poseFrame?: (frame: CanvasImageSource, frameIndex: number) => CanvasImageSource
  /**
   * quick 261217-s2u (D-01 / D-04): composites the active photo placements
   * onto a produced frame. Called per produced frame AFTER the runtime
   * width/height resolution and BEFORE encodeWebp — receives the frame, the
   * cumulative placements active on that frame (timeline order), the output
   * frame index, the resolved width/height, and the engine's COVERAGE raster
   * captured at the same instant as the frame (adapter's optional
   * `captureCoverageFrame`; null when the adapter exposes none, or when a
   * `poseFrame` deformed the frame). The compositor reads the coverage so the
   * photo placement is the BASE under the sheet and a dab replaces it by
   * coverage — the engine's own dab law, t' = t_sheet x t_photo^(1 - cover) —
   * instead of the pigment-alpha combine that fused the photo into every dab
   * (2026-12-18 UAT). Phase 67 (PROJ-13, D-19): the 7th argument is the
   * encoded relief shade/glint raster captured in the same adapter slot
   * (adapter's optional `captureReliefShadeFrame`, only when photo placements
   * are active on the frame; null otherwise or when a `poseFrame` deformed
   * the frame) — the compositor folds it onto the decal stamp, because the
   * display's emboss shade is inert on the blank sheet under which the decal
   * is composited. Absent → the frame is encoded unchanged. A throw fails
   * the produce turn (never encodes the pre-photo frame).
   */
  compositePhotoPlacements?: (
    frame: CanvasImageSource,
    placements: readonly AquarellePhotoEvent[],
    frameIndex: number,
    width: number,
    height: number,
    coverage: CanvasImageSource | null,
    reliefShade: CanvasImageSource | null,
  ) => CanvasImageSource | Promise<CanvasImageSource>
  /**
   * Phase 67 / PROJ-13 (D-04, D-05, D-08, D-26): deposits each photo
   * placement's decal relief into the engine's relief field AFTER the frame's
   * strokes/ticks/settle and BEFORE captureFrameWithCoverage — the capture's
   * emboss must read the deposited relief. Receives the placements NEWLY
   * deposited on this frame, per path: OFF progressive passes the delta added
   * at this frame (`photosByFrame` — the relief field persists across frames);
   * paintSeedVariation passes the CUMULATIVE active placements
   * (`activePhotosByFrame` — resetSheet wiped the field for frameIndex > 0);
   * legacy passes the placements added since the previous stroke turn (a
   * trailing placement with no following stroke never deposits). Absent or an
   * empty list → no call. Awaited; a throw fails the produce turn through the
   * existing failure path and the frame is never captured, mirroring
   * compositePhotoPlacements.
   */
  depositPhotoRelief?: (
    placements: readonly AquarellePhotoEvent[],
    frameIndex: number,
  ) => void | Promise<void>
  /**
   * quick 261227-e2b (GSD-QUICK-PROMPT-09): app-supplied base raster for the
   * active photo placements — the photo as it sits under the sheet (grade /
   * blend / opacity already applied). The bake binds it through the adapter's
   * optional `setUnderlay` seam with basePickup false at the placement's
   * script position, before replaying the events that follow. Only Blend dabs
   * select it (the engine's stroke-scoped selector: `basePickupActive()` is
   * `underlayPickup !== false || dabBlend`); pigment-bearing dabs stay on
   * 261220-f3y (no photo pickup). Placements accumulate cumulatively in script
   * order; a Blend recorded before the placement never picks it up; a trailing
   * placement never binds. Each bake clears the base first (`setUnderlay(null)`)
   * and a paintSeedVariation replay clears then re-binds after `resetSheet`.
   * Returning null skips the bind. Requires the adapter `setUnderlay` seam:
   * absent → the bake fails closed with a precondition failure.
   */
  photoBaseRaster?: (
    placements: readonly AquarellePhotoSourcePlacement[],
  ) =>
    | HTMLCanvasElement
    | HTMLImageElement
    | null
    | Promise<HTMLCanvasElement | HTMLImageElement | null>
  /**
   * quick 261228-qv5: the compositing-opacity raster for the 261227-e2b
   * Blend-over-photo pickup while the app overrides the reveal photo-base
   * opacity. When supplied, `setUnderlay(pickup, false)` receives this raster
   * and `setPhotoBase` receives the `photoBaseRaster` result; absent → the
   * shipped single-raster bind. Requires `photoBaseRaster` (fail-closed
   * precondition).
   */
  photoBasePickupRaster?: (
    placements: readonly AquarellePhotoSourcePlacement[],
  ) =>
    | HTMLCanvasElement
    | HTMLImageElement
    | null
    | Promise<HTMLCanvasElement | HTMLImageElement | null>
  /**
   * 2026-12-29 (photo opacity = brush opacity): the Photo opacity (0..1) the
   * print alpha carries for this placement set — passed as `setPhotoBase`'s
   * second argument beside the full-opacity `photoBaseRaster`. Absent → 1
   * (the shipped full print). Requires `photoBaseRaster` (fail-closed
   * precondition).
   */
  photoBaseOpacity?: (placements: readonly AquarellePhotoSourcePlacement[]) => number
  /**
   * quick 261228-jgk: the document photo reference as the photo-print source,
   * resolved at the stroke's frame (`startFrameOf`). A `photoPrint` stroke
   * binds `[reference]` when the resolver returns one; null falls back to the
   * recorded placement snapshot. The reference never synthesizes a photo event
   * (photosByFrame / activePhotosByFrame / the compositor are untouched).
   * Absent → the bake behaves exactly as shipped.
   */
  photoBaseReference?: (frame: number) => AquarellePhotoSourcePlacement | null
  /**
   * 261022 Apply parity: fires only during progressive replay (a bake with
   * `frameCount` set), once per FULLY FED stroke event, cumulative from 1 to
   * the stroke-event count. Dry events are not counted. It runs inside the
   * bake turn, so a throw would fail the bake — the consumer must only
   * perform guarded writes and never throw. When `frameCount` is 1 the bake
   * yields to the host between strokes so the UI can paint; the committed
   * image and the stepped tick sequence are identical to a run without it.
   */
  onStrokeFed?: (completed: number, total: number) => void
  /**
   * 261029-bks: exactly once per `bake()` — every path (timed / fallback /
   * legacy), cancelled and failed bakes included. It can never throw into the
   * bake: a throwing consumer is swallowed (T-bks-02), so the consumer must
   * not rely on its own errors surfacing.
   */
  onDiagnostics?: (d: AquarelleBakeDiagnostics) => void
  /**
   * 261030-np9: the per-stroke start-frame mapping the bake ACTUALLY used
   * (timed and fallback paths alike), in script order, reported once per
   * `bake()`. It can never throw into the bake: a throwing consumer is
   * swallowed (T-bks-02), so the consumer must not rely on its own errors
   * surfacing.
   */
  onStrokeFrameAnchors?: (anchors: readonly AquarelleStrokeFrameAnchor[]) => void
  /**
   * 261030-v1t: per-output-frame paint re-pattern. The aquarelle sheet is
   * cumulative, so pigment cannot be re-rolled in place — each output frame is
   * a FROM-SCRATCH replay of the script with the per-stroke render RNG salted
   * by that frame:
   *
   * - `'progressive'`: output frame j replays every window 0..j (the settle
   *   law only on the final frame), exactly the OFF target state with salt j.
   * - `'static'`: output frame j replays the WHOLE script (all windows, final
   *   settle), so each held frame is a complete drawing with its own texture.
   *
   * Requires the adapter's optional `setPaintSeedFrame` + `resetSheet` seams
   * and an explicit `frameCount`; an adapter missing either (or a bake with no
   * frameCount) fails closed — never a silent deposit-time-only fallback.
   * ON costs one full replay per output frame: `paintSeedReplays` reports it.
   */
  paintSeedVariation?: 'progressive' | 'static'
  /**
   * HOLD-WET (261123-pee): the end-settle law. `'dry'` is the default and
   * keeps today's capped-fix settle; `'wet'` means "no end settle: the sheet
   * keeps mobile pigment and water" — the wet-key bake and the wet Apply
   * commit the live held look. Absent keeps the dry default, so an unset
   * caller keeps today's law byte for byte.
   */
  settle?: AquarelleBakeSettle
  /**
   * LIVE-SEED (2026-11-22): time-slice the replay. When set (> 0), the bake
   * awaits a MACROTASK yield whenever this many ms of replay work elapsed
   * since the last one — between sample-feed chunks, inside long idle-gap
   * walks and across the settle ticks. The seed replays a whole committed
   * script on the LIVE engine; without this it owns the main thread for the
   * whole replay (measured 1.8-3.4 s on a 240-sample base, scaling with the
   * script) and the Studio freezes solid. The stepped state is IDENTICAL —
   * the engine is in manual mode and only advances inside the walk — the
   * option only lets the host paint. Absent = zero behaviour change.
   */
  yieldToHostMs?: number
}

export type AquarelleBakeResult =
  | { readonly ok: true; readonly frames: readonly AquarelleBakeFrame[] }
  | {
      readonly ok: false
      readonly reason: 'cancelled' | 'failed'
      /**
       * dup-hidden-marker-divergence (work item a): WHY the bake produced no
       * frames. The host settles a throwing produce/commit turn as plain
       * outcome data (`failed` / `rejected`) and drops the error, so the bake
       * records the FIRST turn failure itself and carries it here — an Error
       * naming the stage and output frame, with the original attached as
       * `.cause`. Absent for a cancelled/stale bake (nothing threw).
       */
      readonly cause?: unknown
    }

export interface AquarelleBake {
  bake(events: readonly AquarellePayloadEvent[]): Promise<AquarelleBakeResult>
  /** Resolves after in-flight turns settle; overlapping calls share one drain. */
  flush(): Promise<void>
  /** Forced-flush escape (nav/close/save/export); returns a once-only release. */
  beginFlush(): () => void
  /** Does NOT abort flush-survives-navigation turns (D-21 / AQUA-07). */
  dispose(): void
  /** Cancels every live turn — a cancelled turn never commits. */
  interrupt(): void
  readonly inFlight: number
}

/** Engine cap policy (D-19) — clamp before stepTick, never trust the bag. */
function clampCuisson(raw: number | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0
  return Math.min(DIFFUSION_CAP, Math.trunc(raw))
}

/**
 * 261019c Studio override (user decision 2026-10-19): the sheet force-dries
 * after this VISIBLE settle window instead of cooking through the engine's
 * full awake window — the fully settled wash diffuses until it looks washed
 * out. The formula lives in the zero-import `playground/settleCap` module
 * (261123-vkb): the live sheet, its cache capture, the aquarelle bake and
 * the engine's held awake window all consume the ONE definition, so this
 * module re-exports it (the `./bake` barrel and the main package entry keep
 * resolving the same binding).
 */
export { aquarelleVisibleSettleTicks }

/** Engine FIX_DURATION (1.2 s) on the host tick grid — the force-dry bake. */
const FIX_SETTLE_TICKS = Math.round(1.2 * 60)

/** Host tick grid (DATA-03) — the recorded timeline's unit. */
const HOST_TICK_MS = 1000 / 60

/**
 * Safety bound for the final cook-to-sleep: 60 s of sim time. The engine's
 * awake gate normally sleeps well before this; the bound only keeps a
 * pathological wet state from stalling the bake.
 */
const SETTLE_MAX_TICKS = 3600

/**
 * A point's real 60 Hz tick offset (quick 261116-rp). The recorder now keeps
 * the raw pointer timing in `pts[].tick`, so samples may repeat or skip ticks.
 * Absent/non-finite timings fall back to the index law, which keeps every
 * pre-change stroke replaying byte-identically.
 */
function pointTickAt(stroke: StudioStroke<AquarelleStrokePayload>, index: number): number {
  const tick = stroke.pts[index]?.tick
  return typeof tick === 'number' && Number.isFinite(tick) && tick >= 0 ? Math.trunc(tick) : index
}

function readSize(frame: CanvasImageSource): { width: number; height: number } {
  const carrier = frame as { width?: number; height?: number }
  return { width: carrier.width ?? 0, height: carrier.height ?? 0 }
}

/**
 * Capture the frame and — in the SAME adapter slot, so the two rasters are
 * the same engine state — the dab COVERAGE field when the adapter exposes it
 * (`captureCoverageFrame`, optional). The photo-placement compositor needs
 * the pair: the photo is the BASE under the sheet and a dab replaces it by
 * coverage. A throwing seam degrades to null (the compositor falls back).
 *
 * Phase 67 (PROJ-13, D-19): when `captureReliefShade` is set, the encoded
 * relief shade/glint raster (`captureReliefShadeFrame`, optional extension
 * seam) is captured in the same slot too — the display's emboss fold only
 * shades pigment chroma (inert on a blank sheet), so the photo compositor
 * shades the decal stamp with it. A throwing seam degrades to null.
 */
function captureFrameWithCoverage(
  adapter: EngineAdapter<AquarelleStrokePayload>,
  captureReliefShade = false,
): {
  frame: CanvasImageSource
  coverage: CanvasImageSource | null
  reliefShade: CanvasImageSource | null
} {
  const frame = adapter.captureFrame()
  let coverage: CanvasImageSource | null = null
  try {
    coverage = adapter.captureCoverageFrame?.() ?? null
  } catch {
    coverage = null
  }
  let reliefShade: CanvasImageSource | null = null
  if (captureReliefShade) {
    try {
      const seam = adapter as EngineAdapter<AquarelleStrokePayload> & {
        captureReliefShadeFrame?: () => CanvasImageSource | null
      }
      reliefShade = seam.captureReliefShadeFrame?.() ?? null
    } catch {
      reliefShade = null
    }
  }
  return { frame, coverage, reliefShade }
}

/**
 * 261022: yield to the host task queue so a progress write can paint between
 * strokes. `MessageChannel` posts a MACROtask in every webview we run in
 * (WebKit included). `requestAnimationFrame` must NEVER be used here — it
 * stops for a hidden window, and an Apply may outlive the Studio's
 * visibility. `setTimeout(0)` is the fallback where MessageChannel is absent.
 */
function yieldToHost(): Promise<void> {
  if (typeof MessageChannel === 'function') {
    return new Promise<void>((resolve) => {
      const channel = new MessageChannel()
      channel.port1.onmessage = () => {
        channel.port1.close()
        channel.port2.close()
        resolve()
      }
      channel.port2.postMessage(0)
    })
  }
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

/**
 * 261029-bks: wall clock for diagnostics. `performance.now()` where available
 * (monotonic, sub-ms), `Date.now()` otherwise.
 */
function readNow(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

/** DOM fallback encoder — the app injects the Rust-backed one (R4.2). */
async function defaultEncodeWebp(frame: CanvasImageSource): Promise<Uint8Array> {
  const carrier = frame as { toDataURL?: (type?: string) => string }
  if (typeof carrier.toDataURL !== 'function') {
    throw new Error('createAquarelleBake: no WebP encoder available — pass options.encodeWebp')
  }
  const dataUrl = carrier.toDataURL('image/webp')
  const comma = dataUrl.indexOf(',')
  const binary = atob(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/**
 * dup-hidden-marker-divergence (work item a): the bake's turn failures were
 * unreachable — `createBakeHost` settles a throwing produce/commit turn as
 * plain `failed` / `rejected` data and drops the error (a bad bake is data,
 * not a dead fiber). This recorder captures the FIRST failure inside the turn
 * (the throw is re-thrown unchanged, so the host's control flow is untouched)
 * and renders it as the failed result's `cause`: an Error naming the stage and
 * output frame with the original attached, so the app's Apply capsule can name
 * the engine error instead of a bare "could not paint".
 */
interface BakeFailureRecorder {
  record(stage: 'precondition' | 'produce' | 'commit', frameIndex: number, error: unknown): void
  cause(): unknown
}

function createBakeFailureRecorder(): BakeFailureRecorder {
  let first: { stage: string; frameIndex: number; error: unknown } | null = null
  return {
    record(stage, frameIndex, error) {
      if (first !== null) return
      first = { stage, frameIndex, error }
    },
    cause() {
      const failure = first
      if (failure === null) return undefined
      const detail = failure.error instanceof Error
        ? failure.error.message
        : String(failure.error)
      const where = failure.frameIndex >= 0 ? `output frame ${failure.frameIndex}` : 'bake setup'
      const surfaced = new Error(
        `aquarelle bake ${failure.stage} failed (${where}): ${detail || 'no message'}`,
      )
      ;(surfaced as { cause?: unknown }).cause = failure.error
      return surfaced
    },
  }
}

export function createAquarelleBake(
  adapter: EngineAdapter<AquarelleStrokePayload>,
  options: AquarelleBakeOptions = {},
): AquarelleBake {
  // D-21: consume createBakeHost — never re-port the finalizationQueue.
  const host = createBakeHost({
    concurrency: Math.max(1, Math.floor(options.concurrency ?? BAKE_TURN_CONCURRENCY)),
  })
  const encodeWebp = options.encodeWebp ?? ((frame) => defaultEncodeWebp(frame))
  const onCommit = options.onCommit

  /**
   * 261029-bks: the ONE counting wrapper. Every bulk `stepTick` site binds a
   * `stepTimeline` from this factory, so `simulatedTicks` counts every step
   * the bake drives on the adapter and nothing else.
   */
  const countedStep = (d: MutableBakeDiagnostics) => (tick: number): void => {
    d.simulatedTicks += 1
    adapter.stepTick(tick)
  }

  /**
   * 261029-bks: emit the per-bake record exactly once. A throwing consumer is
   * swallowed — it must never fail, cancel or corrupt a bake (T-bks-02).
   */
  const emitDiagnostics = (d: MutableBakeDiagnostics, startedAt: number): void => {
    d.bakeMs = readNow() - startedAt
    const consumer = options.onDiagnostics
    if (!consumer) return
    try {
      consumer(d)
    } catch {
      /* T-bks-02: a throwing diagnostics consumer is swallowed. */
    }
  }

  // Adapter mutations are serialized: applyStroke / stepTick / captureFrame
  // never interleave mid-capture ("a third turn waits, never interleaves
  // mid-capture"). Encoding stays free to overlap inside the 2-slot pool.
  let adapterChain: Promise<unknown> = Promise.resolve()
  const scheduleAdapter = <T>(work: () => T | Promise<T>): Promise<T> => {
    const run = adapterChain.then(work)
    adapterChain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  let sharedFlush: Promise<void> | null = null

  /**
   * 261019 recorded-timeline replay: every stroke records its wall-clock END
   * (`recordedOrder`) and its own duration (`ticks`), so the bake can rebuild
   * the artist's REAL session cadence — including the idle gaps between
   * strokes. The old point-weight schedule compressed those gaps, so later
   * strokes landed on a still-soaked sheet and the Play bloomed wider and
   * denser than the paint. Returns null when the timing fields are unusable;
   * the shared schedule is then the fallback.
   */
  const buildRecordedTimeline = (
    strokes: readonly StudioStroke<AquarelleStrokePayload>[],
  ): { readonly stroke: StudioStroke<AquarelleStrokePayload>; readonly beginTick: number; readonly endTick: number }[] | null => {
    if (strokes.length === 0) return null
    const entries: { stroke: StudioStroke<AquarelleStrokePayload>; beginTick: number; endTick: number }[] = []
    let originMs: number | null = null
    let previousEnd = 0
    for (const stroke of strokes) {
      const endMs = stroke.recordedOrder
      if (typeof endMs !== 'number' || !Number.isFinite(endMs) || endMs <= 0) return null
      const durationTicks = Math.max(1, Math.trunc(stroke.ticks))
      if (originMs === null) originMs = endMs - durationTicks * HOST_TICK_MS
      const rawBegin = Math.round((endMs - durationTicks * HOST_TICK_MS - originMs) / HOST_TICK_MS)
      if (!Number.isFinite(rawBegin)) return null
      // Live strokes never overlap; a clock hiccup collapses the gap, never
      // reorders the paint.
      const beginTick = Math.max(previousEnd, Math.max(0, rawBegin))
      entries.push({ stroke, beginTick, endTick: beginTick + durationTicks })
      previousEnd = beginTick + durationTicks
    }
    return entries
  }

  /**
   * 261018 progressive Play: one captured frame per OUTPUT frame, with stroke
   * length growing across the span. When the recorded timing is available the
   * span maps onto the artist's real session clock (start at frame 0, real
   * gaps between strokes); otherwise the shared point-weight schedule runs.
   * Dry events fire at the next stroke's first frame (D-15: between stroke
   * turns). The FINAL frame cooks until the engine sleeps — the same settled
   * state the live cache captures — so the end key matches the paint even
   * when the script was saved before its measured settle landed.
   */
  const bakeProgressive = async (
    events: readonly AquarellePayloadEvent[],
    frameCount: number,
    diagnostics: MutableBakeDiagnostics,
  ): Promise<AquarelleBakeResult> => {
    const frames: AquarelleBakeFrame[] = []
    const outcomes: Promise<BakeTurnOutcome>[] = []
    let commitBarrier: Promise<void> = Promise.resolve()
    const frameSpan = Math.max(1, Math.trunc(frameCount))
    // 261029-bks: the optional adapter seams. `skipTicks` is an optional
    // EXTENSION of the host EngineAdapter (detected by cast) — the host
    // interface itself is unchanged. 261030-v1t: setPaintSeedFrame/resetSheet
    // join the same family and are REQUIRED by the per-frame paint re-pattern.
    const seams = adapter as EngineAdapter<AquarelleStrokePayload> & {
      isAwake?: () => boolean
      fix?: () => void
      skipTicks?: (fromTick: number, toTick: number) => void
      setPaintSeedFrame?: (frame: number | null) => void
      resetSheet?: () => void
      setUnderlay?: (
        source: HTMLCanvasElement | HTMLImageElement | null,
        basePickup?: boolean,
      ) => void
      setPhotoBase?: (source: HTMLCanvasElement | HTMLImageElement | null, opacity?: number) => void
    }
    const variation = options.paintSeedVariation ?? null
    // dup-hidden-marker-divergence (work item a): the first turn failure the
    // host would otherwise swallow.
    const failure = createBakeFailureRecorder()
    // Fail closed BEFORE any adapter work: an adapter without both seams cannot
    // re-pattern per frame, and a deposit-time-only salt is never an acceptable
    // substitute (T-quick-261030-v1t-03). No frame is produced in that case.
    if (
      variation !== null &&
      (typeof seams.setPaintSeedFrame !== 'function' || typeof seams.resetSheet !== 'function')
    ) {
      failure.record('precondition', -1, new Error('paintSeedVariation needs the setPaintSeedFrame and resetSheet adapter seams'))
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }
    // quick 261227-e2b (T-261227-e2b-06): an adapter without the setUnderlay
    // seam cannot bind the app-supplied photo base — fail closed, never a
    // silent option drop.
    if (options.photoBaseRaster && typeof seams.setUnderlay !== 'function') {
      failure.record('precondition', -1, new Error('photoBaseRaster needs the setUnderlay adapter seam'))
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }
    // quick 261228-fmr: an adapter without the setPhotoBase seam cannot bind the
    // photo-print reveal's photo base — fail closed, never a silent option drop.
    if (options.photoBaseRaster && typeof seams.setPhotoBase !== 'function') {
      failure.record('precondition', -1, new Error('photoBaseRaster needs the setPhotoBase adapter seam'))
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }
    // quick 261228-qv5: the pickup split is meaningless without the reveal
    // raster — fail closed rather than silently dropping the option.
    if (options.photoBasePickupRaster && !options.photoBaseRaster) {
      failure.record('precondition', -1, new Error('photoBasePickupRaster needs the photoBaseRaster option'))
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }
    // 2026-12-29: the print-opacity companion is meaningless without the
    // reveal raster — fail closed like the pickup split.
    if (options.photoBaseOpacity && !options.photoBaseRaster) {
      failure.record('precondition', -1, new Error('photoBaseOpacity needs the photoBaseRaster option'))
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }

    if (options.paper) {
      const paper = options.paper
      void scheduleAdapter(() => {
        const seam = adapter as EngineAdapter<AquarelleStrokePayload> & {
          setPaper?: (p: AquarelleBakePaper) => void
        }
        seam.setPaper?.(paper)
      })
    }
    // quick 261227-e2b: every bake starts with no bound photo base — the
    // underlay pair persists on the adapter across bakes, so clear it first.
    if (options.photoBaseRaster) {
      void scheduleAdapter(() => {
        seams.setUnderlay!(null)
        seams.setPhotoBase!(null)
      })
    }

    const strokes: StudioStroke<AquarelleStrokePayload>[] = []
    for (const event of events) {
      if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue
      strokes.push(event as StudioStroke<AquarelleStrokePayload>)
    }
    const timedBase = buildRecordedTimeline(strokes)
    diagnostics.path = timedBase ? 'timed' : 'fallback'
    const schedule = timedBase ? [] : buildProgressiveStrokeSchedule(strokes, frameSpan)

    // 261029-bks: skip only when BOTH seams exist — an older adapter (or any
    // test double) keeps its exact tick law and receives NO probes.
    const canSkip = typeof seams.skipTicks === 'function' && typeof seams.isAwake === 'function'
    const stepTimeline = countedStep(diagnostics)

    // LIVE-SEED slicing (2026-11-22): opt-in host yields inside the replay.
    // The seed runs a whole committed script on the LIVE engine; without
    // these the main thread is owned for seconds (measured seedMs in the
    // probe). Every yield lands BETWEEN samples/ticks with the engine in
    // manual mode, so the stepped state — and therefore the bake's bytes —
    // is untouched. LIVE-SEED and the Play path (playscript-preparing-
    // progress) pass the option so their progress can paint; commit
    // (Apply/Lift) never passes it and keeps its yield points.
    const sliceMs = options.yieldToHostMs ?? 0
    // Small chunks: one engine tick is the cost unit and a slow CPU can spend
    // several ms on it, so the check cadence — never a timer — bounds a block.
    const FEED_SLICE_POINTS = 8
    const FEED_SLICE_TICKS = 8
    let lastSliceAt = readNow()
    const sliceNow = async (): Promise<void> => {
      if (sliceMs <= 0 || readNow() - lastSliceAt < sliceMs) return
      await yieldToHost()
      lastSliceAt = readNow()
    }
    /**
     * Feed sample counts in bounded chunks so a long stroke can never own
     * the thread. Absolute increasing counts are exactly what the adapter
     * already consumes (its own cursor ignores re-fed samples), and the
     * per-entry split is the sequential law a multi-entry call already walks.
     * No option → the one original call, byte-identical.
     */
    const feedSliced = async (
      entries: ReadonlyArray<{ stroke: StudioStroke<AquarelleStrokePayload>; pointCount: number }>,
    ): Promise<void> => {
      if (sliceMs <= 0) {
        adapter.renderPartialStrokes(entries)
        return
      }
      for (const entry of entries) {
        const target = entry.pointCount
        if (target > FEED_SLICE_POINTS) {
          for (let count = FEED_SLICE_POINTS; count < target; count += FEED_SLICE_POINTS) {
            adapter.renderPartialStrokes([{ stroke: entry.stroke, pointCount: count }])
            await sliceNow()
          }
        }
        adapter.renderPartialStrokes([{ stroke: entry.stroke, pointCount: target }])
        await sliceNow()
      }
    }

    /**
     * 261029-bks: walk one idle gap `[fromTick, toTick)` on the recorded
     * timeline. Probe BEFORE each step: while awake the tick runs on the
     * engine; the tick that first observes sleep still runs (mandatory
     * boundary tick — its `sleep()`/`render()` flush must not be lost), is
     * re-checked once, and only then is the remainder advanced clock-only.
     * Never reads or mutates any walker's cursor; never crosses a Dry, a
     * window bound or the settle law (the caller owns the bounds).
     */
    async function stepGap(fromTick: number, toTick: number): Promise<void> {
      if (toTick <= fromTick) return
      diagnostics.gapCount += 1
      let tick = fromTick
      let sinceSliceCheck = 0
      while (tick < toTick) {
        if (canSkip && !seams.isAwake!()) {
          // Mandatory boundary tick: the tick that first observes sleep.
          stepTimeline(tick)
          tick += 1
          if (tick >= toTick) return
          if (!seams.isAwake!()) {
            const skipFrom = tick
            seams.skipTicks!(skipFrom, toTick)
            diagnostics.skippedGapTicks += toTick - skipFrom
            tick = toTick
          }
          continue
        }
        stepTimeline(tick)
        tick += 1
        if (sliceMs > 0) {
          sinceSliceCheck += 1
          if (sinceSliceCheck >= FEED_SLICE_TICKS) {
            sinceSliceCheck = 0
            await sliceNow()
          }
        }
      }
    }

    // 261022 Apply parity: one cumulative progress step per fully fed stroke.
    // Keyed by stroke identity because a stroke can be re-fed in larger
    // chunks on later windows — only its first completion counts.
    const onStrokeFed = options.onStrokeFed
    const fedStrokes = new Set<StudioStroke<AquarelleStrokePayload>>()
    let fedStrokeCount = 0
    const strokeTotal = strokes.length
    const reportFed = async (
      stroke: StudioStroke<AquarelleStrokePayload>,
      report: boolean,
    ): Promise<void> => {
      // ON replays walk strokes more than once; only the final replay reports,
      // so the counter stays monotonic and never exceeds the total.
      if (!onStrokeFed || !report || fedStrokes.has(stroke)) return
      fedStrokes.add(stroke)
      fedStrokeCount += 1
      onStrokeFed(fedStrokeCount, strokeTotal)
      // Apply (one output frame) yields so the progress write paints. Multi-
      // frame bakes never add a macrotask per stroke here: their host slicing
      // is the bake's yieldToHostMs option (the Play path passes it), and ON
      // replays walk the same strokes more than once.
      if (frameSpan === 1 && fedStrokeCount < strokeTotal) await yieldToHost()
    }

    // 261019b: frames follow SAMPLE progress, not wall-clock time. The session
    // clock includes the settle tail (often seconds) and the idle gaps, so a
    // uniform-time split finished short strokes inside the first frame — the
    // animation showed whole strokes appearing instead of drawing. Frames are
    // now allocated by drawn samples; the gaps/settle are simulated inside the
    // frame that reaches them, and the final frame keeps the settle cook.
    const sampleTicks: number[] = []
    if (timedBase) {
      for (const entry of timedBase) {
        for (let index = 0; index < entry.stroke.pts.length; index += 1) {
          sampleTicks.push(entry.beginTick + pointTickAt(entry.stroke, index))
        }
      }
    }
    const drawFrameSpan = Math.max(1, frameSpan - 1)

    // Each Dry fires before the next stroke's first frame (recorded order).
    const startFrameOf = new Map<StudioStroke<AquarelleStrokePayload>, number>()
    const timed = timedBase
    let timelineEnd = 0
    // True when the settle hit the visible cap (the live sheet force-dries) —
    // a naturally shorter sleep already baked itself and must not be fixed.
    let settleCapped = false
    if (timedBase) {
      const lastEntry = timedBase[timedBase.length - 1]!
      const lastStrokeDry = (lastEntry.stroke.engine as { params?: { dry?: number } } | undefined)?.params?.dry
      const settleCap = aquarelleVisibleSettleTicks(typeof lastStrokeDry === 'number' ? lastStrokeDry : 50)
      // 261019c: never cook past the visible settle cap — the measured awake
      // window (often far longer) is the washed-out state the user rejected.
      // A shorter measured window still wins.
      const rawSettle = clampCuisson(
        lastEntry.stroke.cuisson || (lastEntry.stroke.engine as { diffusionFrames?: number } | undefined)?.diffusionFrames,
      )
      settleCapped = rawSettle <= 0 || rawSettle >= settleCap
      const settleEstimate = Math.min(rawSettle || settleCap, settleCap)
      // The last SAMPLE sits at its own recorded tick — the timeline must
      // cover one more tick so a zero-settle stroke can still feed it. A raw
      // pointer trace repeats and skips ticks, so the LAST tick, never the
      // point count, is the stroke's true span (quick 261116-rp).
      timelineEnd = Math.max(
        1,
        lastEntry.endTick + settleEstimate,
        lastEntry.beginTick + pointTickAt(
          lastEntry.stroke,
          Math.max(0, lastEntry.stroke.pts.length - 1),
        ) + 1,
      )
      const frameForTick = (tick: number) => Math.max(0, Math.min(
        frameSpan - 1,
        Math.ceil((tick * frameSpan) / timelineEnd) - 1,
      ))
      for (const entry of timedBase) startFrameOf.set(entry.stroke, frameForTick(entry.beginTick))
    } else {
      for (const entry of schedule) startFrameOf.set(entry.stroke, entry.startFrame)
    }
    // 261030-np9: the frame a stroke is FIRST DRAWN in — taken from the window
    // law below, never from the clock. Frames are allocated by SAMPLE count
    // (261019b), so a clock-proportional mapping reports strokes one frame
    // later than the pixels show them (UAT: a wash visible at F3 had no script
    // on that key). Reported after the loop, once every window is known.
    const firstFedFrameOf = new Map<StudioStroke<AquarelleStrokePayload>, number>()
    const drysByFrame = new Map<number, AquarelleDryEvent[]>()
    // Timed path: a Dry rides with the stroke that follows it in recorded
    // order and fires at that stroke's first SAMPLE (not the frame start).
    // A trailing Dry (no stroke after it) fires after the last samples.
    const drysBeforeStroke = new Map<StudioStroke<AquarelleStrokePayload>, AquarelleDryEvent[]>()
    const trailingDrys: AquarelleDryEvent[] = []
    let pendingDrys: AquarelleDryEvent[] = []
    for (const event of events) {
      if (isAquarelleDryEvent(event)) {
        pendingDrys.push(event)
        continue
      }
      const stroke = event as StudioStroke<AquarelleStrokePayload>
      if (timed) {
        if (pendingDrys.length > 0) {
          drysBeforeStroke.set(stroke, pendingDrys)
          pendingDrys = []
        }
        continue
      }
      const frame = startFrameOf.get(stroke)
      if (frame !== undefined && pendingDrys.length > 0) {
        const list = drysByFrame.get(frame) ?? []
        list.push(...pendingDrys)
        drysByFrame.set(frame, list)
        pendingDrys = []
      }
    }
    if (pendingDrys.length > 0) {
      if (timed) trailingDrys.push(...pendingDrys)
      else {
        const frame = Math.max(0, frameSpan - 1)
        const list = drysByFrame.get(frame) ?? []
        list.push(...pendingDrys)
        drysByFrame.set(frame, list)
      }
    }
    // quick 261217-s2u (D-01): a photo placement joins the script like Dry —
    // ordered by tick + recordedOrder. A placement rides with the next stroke
    // turn (its start frame in either path); a trailing placement (no stroke
    // after it) lands on the last frame. Active placements stay active on
    // every later frame (cumulative, like the sheet).
    const photosByFrame = new Map<number, AquarellePhotoEvent[]>()
    let pendingPhotos: AquarellePhotoEvent[] = []
    for (const event of events) {
      if (isAquarellePhotoEvent(event)) {
        pendingPhotos.push(event)
        continue
      }
      if (isAquarelleDryEvent(event)) continue
      const stroke = event as StudioStroke<AquarelleStrokePayload>
      const frame = startFrameOf.get(stroke)
      if (frame !== undefined && pendingPhotos.length > 0) {
        const list = photosByFrame.get(frame) ?? []
        list.push(...pendingPhotos)
        photosByFrame.set(frame, list)
        pendingPhotos = []
      }
    }
    if (pendingPhotos.length > 0) {
      const frame = Math.max(0, frameSpan - 1)
      const list = photosByFrame.get(frame) ?? []
      list.push(...pendingPhotos)
      photosByFrame.set(frame, list)
    }
    const activePhotosByFrame: AquarellePhotoEvent[][] = []
    {
      let active: AquarellePhotoEvent[] = []
      for (let frameIndex = 0; frameIndex < frameSpan; frameIndex += 1) {
        const added = photosByFrame.get(frameIndex)
        if (added && added.length > 0) active = [...active, ...added]
        activePhotosByFrame.push(active)
      }
    }
    // quick 261227-e2b: the cumulative active placement snapshot per stroke
    // event — the bind point for the app-supplied photo base raster. A photo
    // event marks the set changed; a Dry is skipped; a stroke records the
    // snapshot only when placements changed since the previous stroke. A Blend
    // recorded before any placement has no entry (picks nothing); a trailing
    // placement never produces an entry.
    const photoBaseBeforeStroke = new Map<
      StudioStroke<AquarelleStrokePayload>,
      AquarellePhotoEvent[]
    >()
    {
      const active: AquarellePhotoEvent[] = []
      let changed = false
      for (const event of events) {
        if (isAquarellePhotoEvent(event)) {
          active.push(event)
          changed = true
          continue
        }
        if (isAquarelleDryEvent(event)) continue
        const stroke = event as StudioStroke<AquarelleStrokePayload>
        if (changed && active.length > 0) {
          photoBaseBeforeStroke.set(stroke, active.slice())
          changed = false
        }
      }
    }
    // quick 261228-jgk: the reference-first photo source for a photoPrint
    // stroke — the document photo reference resolved at the stroke's start
    // frame when the option is supplied and a source resolves, else the
    // shipped recorded snapshot. Never a synthetic photo event.
    const isPhotoPrintStroke = (stroke: StudioStroke<AquarelleStrokePayload>): boolean =>
      (stroke.engine as { tool?: string } | undefined)?.tool === 'photoPrint'
    const photoBaseForStroke = (
      stroke: StudioStroke<AquarelleStrokePayload>,
    ): readonly AquarellePhotoSourcePlacement[] | null => {
      if (isPhotoPrintStroke(stroke) && options.photoBaseReference) {
        const reference = options.photoBaseReference(startFrameOf.get(stroke) ?? 0)
        if (reference != null) return [reference]
      }
      return photoBaseBeforeStroke.get(stroke) ?? null
    }

    // Fallback schedule budget: diffusion spread across the span so the wash
    // develops in view (only used when the recorded timing is unavailable).
    let totalCuisson = 0
    for (const stroke of strokes) {
      totalCuisson += clampCuisson(
        stroke.cuisson || (stroke.engine as { diffusionFrames?: number } | undefined)?.diffusionFrames,
      )
    }
    const diffusionPerFrame = Math.max(1, Math.ceil(totalCuisson / frameSpan))
    const lastStroke = strokes[strokes.length - 1]
    const lastStrokeCuisson = lastStroke
      ? clampCuisson(
          lastStroke.cuisson || (lastStroke.engine as { diffusionFrames?: number } | undefined)?.diffusionFrames,
        )
      : 0
    const lastStrokeStart = lastStroke ? startFrameOf.get(lastStroke) ?? 0 : 0
    const lastStrokeCatchUp = Math.max(
      0,
      lastStrokeCuisson - diffusionPerFrame * (frameSpan - lastStrokeStart),
    )

    /**
     * 261030-v1t: the window table. Every boundary is derived from the script
     * data alone (recorded timing or the shared point-weight schedule), so the
     * OFF walk and the ON replays share ONE window law — an ON replay must
     * reproduce the exact target state of the frame it replaces.
     */
    interface FrameWindow {
      readonly windowStart: number
      readonly windowEnd: number
      readonly tickBudget: number
      readonly frameStrokes: readonly {
        readonly stroke: StudioStroke<AquarelleStrokePayload>
        readonly pointCount: number
      }[]
    }
    const windows: FrameWindow[] = []
    {
      let previousWindowEnd = 0
      for (let frameIndex = 0; frameIndex < frameSpan; frameIndex += 1) {
        const isFinalFrame = frameIndex === frameSpan - 1
        const windowStart = previousWindowEnd
        let frameStrokes: FrameWindow['frameStrokes'] = []
        let tickBudget = 0
        let windowEnd = previousWindowEnd
        if (timed) {
          if (isFinalFrame || sampleTicks.length === 0) {
            windowEnd = isFinalFrame
              ? Math.max(previousWindowEnd, timelineEnd)
              : Math.max(previousWindowEnd, Math.round(((frameIndex + 1) * timelineEnd) / frameSpan))
          } else {
            const target = Math.min(
              sampleTicks.length,
              Math.max(1, Math.ceil(((frameIndex + 1) / drawFrameSpan) * sampleTicks.length)),
            )
            // +1 because the window bound is exclusive: a sample at tick T is fed
            // when windowEnd > T (each tick is simulated exactly once).
            windowEnd = Math.min(timelineEnd, Math.max(previousWindowEnd, sampleTicks[target - 1]! + 1))
          }
          tickBudget = Math.max(0, windowEnd - previousWindowEnd)
          previousWindowEnd = windowEnd
        } else {
          frameStrokes = getProgressiveFrameStrokes(schedule, frameIndex)
          tickBudget = isFinalFrame
            ? diffusionPerFrame + lastStrokeCatchUp
            : diffusionPerFrame
        }
        windows.push({ windowStart, windowEnd, tickBudget, frameStrokes })

        // 261030-np9: mirror the feed law exactly. A timed stroke is first drawn
        // in the frame whose window END passes its beginTick (a window that has
        // merely OPENED holds zero of its samples); a scheduled stroke is first
        // drawn in the frame that lists it.
        if (timed) {
          for (const entry of timed) {
            if (entry.beginTick >= windowEnd) break
            if (!firstFedFrameOf.has(entry.stroke)) firstFedFrameOf.set(entry.stroke, frameIndex)
          }
        } else {
          for (const entry of frameStrokes) {
            if (!firstFedFrameOf.has(entry.stroke)) firstFedFrameOf.set(entry.stroke, frameIndex)
          }
        }
      }
    }

    /** Running feed state — shared by OFF frames, fresh per ON replay. */
    interface ReplayState {
      cursor: number
      readonly fedCounts: Map<StudioStroke<AquarelleStrokePayload>, number>
      readonly report: boolean
      // quick 261228-jgk: the bound placement signature per replay — a
      // changed pending set (recorded snapshot or reference placement)
      // re-binds the base; an unchanged signature never re-binds.
      readonly photoBase: { signature: string | null }
    }
    const fedCounts = new Map<StudioStroke<AquarelleStrokePayload>, number>()
    const photoBase = { signature: null as string | null }

    /**
     * quick 261227-e2b / 261228-jgk: bind the app-supplied photo base raster at
     * the placement's script position, before the following stroke's first
     * feed. A photoPrint stroke's pending set is its reference placement when
     * the photoBaseReference resolver yields one, else its recorded snapshot.
     * Re-binding is content-driven: the pending placements' signature is
     * compared (never a bare count); the signature is recorded BEFORE checking
     * the raster so a null result skips the bind without retrying on a later
     * feed of the same stroke.
     */
    const bindPhotoBase = async (
      stroke: StudioStroke<AquarelleStrokePayload>,
      state: ReplayState,
    ): Promise<void> => {
      if (!options.photoBaseRaster) return
      const pending = photoBaseForStroke(stroke)
      if (!pending || pending.length === 0) return
      const signature = pending.map(photoSourcePlacementSignature).join('\n')
      if (signature === state.photoBase.signature) return
      const raster = await options.photoBaseRaster(pending)
      state.photoBase.signature = signature
      if (raster != null) {
        if (options.photoBasePickupRaster) {
          // quick 261228-qv5: the Blend-over-photo pickup keeps the
          // compositing-opacity raster while setPhotoBase gets the overridden
          // reveal raster.
          const pickup = await options.photoBasePickupRaster(pending)
          if (pickup != null) seams.setUnderlay!(pickup, false)
        } else {
          seams.setUnderlay!(raster, false)
        }
        seams.setPhotoBase!(raster, options.photoBaseOpacity ? options.photoBaseOpacity(pending) : 1)
      }
    }

    /**
     * Walk ONE window on the adapter chain. Shared by the OFF per-frame turn and
     * the ON from-scratch replays — same tick order, same feed chunking, same
     * Dry placement; the existing OFF byte pins prove the walk did not move.
     */
    const walkWindow = async (
      frameIndex: number,
      window: FrameWindow,
      state: ReplayState,
    ): Promise<void> => {
      // Honest accounting: a window re-walked by a replay counts again.
      diagnostics.timelineTicks += window.tickBudget
      if (timed) {
        // TRUE TICK ORDER: a window's samples must land at their recorded
        // tick — idle fluid time BEFORE a stroke is stepped before its
        // samples, never after. Feeding a whole window's samples at the
        // window start (then idling) landed later strokes on a wetter sheet
        // than the live paint lived, which bloomed Play shapes wider.
        // Samples are only ever fed between strokes, so interleaving at
        // stroke-chunk granularity is exact.
        let cursor = state.cursor
        for (const entry of timed) {
          if (entry.beginTick > window.windowEnd) break
          const pts = entry.stroke.pts
          const fed = state.fedCounts.get(entry.stroke) ?? 0
          if (pts.length === 0) {
            // A zero-point stroke is fully fed by definition.
            // quick 261227-e2b: a placement recorded before this stroke still
            // binds its photo base here — the snapshot rides the next stroke,
            // and a zero-point stroke must not swallow it.
            await bindPhotoBase(entry.stroke, state)
            await reportFed(entry.stroke, state.report)
            continue
          }
          // Samples are due by their OWN recorded tick, never by index: a raw
          // pointer trace repeats a tick (several samples) and skips ticks
          // (resting). The window bound is exclusive.
          const windowDelta = window.windowEnd - entry.beginTick
          let pointCount = fed
          while (pointCount < pts.length && pointTickAt(entry.stroke, pointCount) < windowDelta) {
            pointCount += 1
          }
          if (pointCount <= fed) continue
          const firstTick = entry.beginTick + pointTickAt(entry.stroke, fed)
          await stepGap(cursor, firstTick)
          if (fed === 0) {
            for (const dry of drysBeforeStroke.get(entry.stroke) ?? []) {
              adapter.applyStroke(dry as unknown as StudioStroke<AquarelleStrokePayload>)
            }
            await bindPhotoBase(entry.stroke, state)
          }
          // The adapter ticks once per fed sample.
          await feedSliced([{ stroke: entry.stroke, pointCount }])
          cursor = entry.beginTick + pointTickAt(entry.stroke, pointCount - 1) + 1
          state.fedCounts.set(entry.stroke, pointCount)
          if (pointCount >= pts.length) await reportFed(entry.stroke, state.report)
        }
        // A user Dry after the last stroke settles at the end of the span
        // (the span end — never the replay end, so a static replay re-fires it).
        if (frameIndex === frameSpan - 1 && trailingDrys.length > 0) {
          // The Dry fires AFTER the clock reaches windowEnd (its fix + 30
          // ticks unchanged) — the gap may skip, the Dry never moves.
          await stepGap(cursor, window.windowEnd)
          cursor = window.windowEnd
          for (const dry of trailingDrys) {
            adapter.applyStroke(dry as unknown as StudioStroke<AquarelleStrokePayload>)
          }
        }
        await stepGap(cursor, window.windowEnd)
        state.cursor = cursor
      } else {
        for (const dry of drysByFrame.get(frameIndex) ?? []) {
          adapter.applyStroke(dry as unknown as StudioStroke<AquarelleStrokePayload>)
        }
        // quick 261227-e2b: a window holding a placement-bearing stroke binds
        // its photo base before that stroke's feed — sequential per entry so
        // the bind lands in the window's stroke order.
        const frameStrokes = window.frameStrokes as {
          stroke: StudioStroke<AquarelleStrokePayload>
          pointCount: number
        }[]
        if (
          options.photoBaseRaster &&
          frameStrokes.some(
            (entry) => photoBaseBeforeStroke.has(entry.stroke) || isPhotoPrintStroke(entry.stroke),
          )
        ) {
          for (const entry of frameStrokes) {
            await bindPhotoBase(entry.stroke, state)
            await feedSliced([entry])
          }
        } else {
          await feedSliced(frameStrokes)
        }
        for (const entry of window.frameStrokes) {
          if (entry.pointCount >= entry.stroke.pts.length) await reportFed(entry.stroke, state.report)
        }
        for (let tick = 0; tick < window.tickBudget; tick += 1) {
          stepTimeline(tick)
          if (sliceMs > 0 && (tick % FEED_SLICE_TICKS) === FEED_SLICE_TICKS - 1) await sliceNow()
        }
      }
    }

    /**
     * End-frame law: force-dry at the visible settle cap — the same fix() the
     * live sheet runs at its cap — and bake the fix window. The resulting state
     * is the live cache's denser capture. Adapters without the seam (older /
     * test doubles) keep the cook-to-sleep fallback. Never skipped in dry mode
     * (truth table row 5); `settle: 'wet'` is the ONE deliberate omission —
     * the baked sheet must equal the live held sheet, mobile water included.
     */
    const applySettle = async (): Promise<void> => {
      const fixSeam = seams.fix
      if (settleCapped && typeof fixSeam === 'function') {
        fixSeam.call(adapter)
        for (let tick = 0; tick < FIX_SETTLE_TICKS; tick += 1) {
          stepTimeline(tick)
          diagnostics.settleTicks += 1
          if (sliceMs > 0 && (tick % FEED_SLICE_TICKS) === FEED_SLICE_TICKS - 1) await sliceNow()
        }
      } else if (typeof seams.isAwake === 'function') {
        const awake = seams.isAwake
        for (let guard = 0; guard < SETTLE_MAX_TICKS && awake(); guard += 1) {
          stepTimeline(guard)
          diagnostics.settleTicks += 1
          if (sliceMs > 0 && (guard % FEED_SLICE_TICKS) === FEED_SLICE_TICKS - 1) await sliceNow()
        }
      }
    }

    for (let frameIndex = 0; frameIndex < frameSpan; frameIndex += 1) {
      const isFinalFrame = frameIndex === frameSpan - 1
      const window = windows[frameIndex]!
      // Frame record `tick`: the span this frame's pixels stand on. OFF keeps
      // the window budget; ON reports every tick its replay walked.
      let tickBudget = window.tickBudget
      if (variation === 'progressive') {
        tickBudget = 0
        for (let w = 0; w <= frameIndex; w += 1) tickBudget += windows[w]!.tickBudget
      } else if (variation === 'static') {
        tickBudget = windows.reduce((total, w) => total + w.tickBudget, 0)
      }

      const framePromise = scheduleAdapter(async () => {
        if (variation === null) {
          // OFF: today's exact path — one window per output frame on a running
          // cursor and a shared feed map. The last frame applies the settle law.
          const state: ReplayState = { cursor: window.windowStart, fedCounts, report: true, photoBase }
          await walkWindow(frameIndex, window, state)
          // HOLD-WET: a wet bake commits the live held look — no end settle.
          if (isFinalFrame && options.settle !== 'wet') await applySettle()
          const addedPhotos = photosByFrame.get(frameIndex) ?? []
          if (options.depositPhotoRelief && addedPhotos.length > 0) {
            await options.depositPhotoRelief(addedPhotos, frameIndex)
          }
          // Phase 67 (PROJ-13): the shade raster is needed whenever photo
          // placements are active on the frame — the relief field persists
          // across OFF frames, so an earlier frame's deposit still shades.
          return captureFrameWithCoverage(adapter, (activePhotosByFrame[frameIndex]?.length ?? 0) > 0)
        }

        // 261030-v1t ON: ONE from-scratch replay salted with this output frame.
        // `progressive` replays every window up to this frame's window;
        // `static` replays the whole script (each held frame is complete).
        const lastWindow = variation === 'static' ? frameSpan - 1 : frameIndex
        if (frameIndex > 0) seams.resetSheet!()
        // quick 261227-e2b: resetSheet does not clear the underlay pair — a
        // replay clears the bound photo base before re-binding from scratch.
        if (options.photoBaseRaster) {
          seams.setUnderlay!(null)
          seams.setPhotoBase!(null)
        }
        seams.setPaintSeedFrame!(frameIndex)
        diagnostics.paintSeedReplays += 1
        const state: ReplayState = {
          cursor: 0,
          fedCounts: new Map(),
          // Progress reports only from the final replay (monotonic, <= total).
          report: isFinalFrame,
          photoBase: { signature: null },
        }
        for (let w = 0; w <= lastWindow; w += 1) await walkWindow(w, windows[w]!, state)
        // HOLD-WET: a wet bake commits the live held look — no end settle.
        if ((variation === 'static' || isFinalFrame) && options.settle !== 'wet') await applySettle()
        const depositedPhotos = activePhotosByFrame[frameIndex] ?? []
        if (options.depositPhotoRelief && depositedPhotos.length > 0) {
          await options.depositPhotoRelief(depositedPhotos, frameIndex)
        }
        return captureFrameWithCoverage(adapter, depositedPhotos.length > 0)
      })

      const myBarrier = commitBarrier
      let releaseBarrier!: () => void
      commitBarrier = new Promise<void>((resolve) => {
        releaseBarrier = resolve
      })

      const outcome = host.submit<AquarelleBakeFrame>({
        mode: 'flush-survives-navigation',
        produce: async () => {
          try {
            const {
              frame: captured,
              coverage: capturedCoverage,
              reliefShade: capturedReliefShade,
            } = await framePromise
            const frame = options.poseFrame ? options.poseFrame(captured, frameIndex) : captured
            // A posed (deformed) frame no longer matches the unposed cover
            // raster — the compositor falls back to its pigment-alpha law.
            const coverage = frame === captured ? capturedCoverage : null
            // Phase 67 (PROJ-13, D-19): the relief shade belongs to the
            // unposed capture for the same reason as the coverage raster.
            const reliefShade = frame === captured ? capturedReliefShade : null
            const fallback = readSize(frame)
            const width = options.width ?? fallback.width
            const height = options.height ?? fallback.height
            const activePhotos = activePhotosByFrame[frameIndex] ?? []
            let output: CanvasImageSource = frame
            if (options.compositePhotoPlacements && activePhotos.length > 0) {
              output = await options.compositePhotoPlacements(frame, activePhotos, frameIndex, width, height, coverage, reliefShade)
            }
            const encodeStartedAt = readNow()
            const bytes = await encodeWebp(output, width, height)
            diagnostics.encodeMs += readNow() - encodeStartedAt
            return {
              eventIndex: frameIndex,
              strokeIndex: frameIndex,
              tick: tickBudget,
              bytes,
              width,
              height,
            }
          } catch (error) {
            // Record, then re-throw: the host's never-rejecting contract (a
            // failed turn is DATA) is the control flow we must not change.
            failure.record('produce', frameIndex, error)
            throw error
          }
        },
        commit: (value) =>
          myBarrier.then(() => {
            try {
              frames.push(value)
              onCommit?.(value)
              return true
            } catch (error) {
              failure.record('commit', frameIndex, error)
              throw error
            }
          }),
      })
      void outcome.then(
        () => releaseBarrier(),
        () => releaseBarrier(),
      )
      outcomes.push(outcome)
    }

    // 261030-np9: report the frame each stroke was ACTUALLY first drawn in, in
    // script order, so the rail's per-key slices can never disagree with the
    // pixels. A throwing consumer is swallowed (T-bks-02), like onDiagnostics.
    if (options.onStrokeFrameAnchors) {
      try {
        options.onStrokeFrameAnchors(strokes.map((stroke) => ({
          stroke,
          startFrame: firstFedFrameOf.get(stroke) ?? startFrameOf.get(stroke) ?? 0,
        })))
      } catch {
        // The bake owns the pixels; the consumer's errors are its own.
      }
    }

    const settled = await Promise.all(outcomes)
    await adapterChain

    if (settled.some((o) => o === 'cancelled' || o === 'stale')) {
      return { ok: false, reason: 'cancelled', cause: failure.cause() }
    }
    if (settled.some((o) => o === 'failed' || o === 'rejected')) {
      return { ok: false, reason: 'failed', cause: failure.cause() }
    }
    return { ok: true, frames }
  }

  const flush = (): Promise<void> => {
    // Overlapping flush() calls share one drain outcome (AQUA-05 / 52.2-15).
    if (sharedFlush) return sharedFlush
    sharedFlush = (async () => {
      const release = host.beginFlush()
      try {
        await host.drain()
      } finally {
        release()
      }
    })().finally(() => {
      sharedFlush = null
    })
    return sharedFlush
  }

  const bake = async (events: readonly AquarellePayloadEvent[]): Promise<AquarelleBakeResult> => {
    const startedAt = readNow()
    // 261029-bks: one accumulator per bake() — a shared one would let
    // overlapping bakes read each other's counters.
    const diagnostics: MutableBakeDiagnostics = {
      path: 'legacy',
      timelineTicks: 0,
      simulatedTicks: 0,
      skippedGapTicks: 0,
      gapCount: 0,
      settleTicks: 0,
      bakeMs: 0,
      encodeMs: 0,
      paintSeedReplays: 0,
    }
    // The legacy branch's counted step site lives in this scope.
    const stepTimeline = countedStep(diagnostics)
    // dup-hidden-marker-divergence (work item a): same first-turn-failure
    // capture as the progressive path — a swallowed cause is diagnosable.
    const failure = createBakeFailureRecorder()
    try {
      // 261030-v1t: the per-frame re-pattern needs an explicit output span. A
      // one-frame-per-stroke legacy bake cannot carry it — fail closed rather
      // than silently dropping the option.
      if (options.paintSeedVariation && !(options.frameCount && options.frameCount > 0)) {
        failure.record('precondition', -1, new Error('paintSeedVariation needs an explicit frameCount'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      if (options.frameCount && options.frameCount > 0) {
        return await bakeProgressive(events, Math.floor(options.frameCount), diagnostics)
      }
      // quick 261227-e2b: the photo-base seam on the legacy path — same
      // fail-closed precondition as bakeProgressive (after the frameCount
      // dispatch, before any adapter work).
      const photoBaseSeam = adapter as EngineAdapter<AquarelleStrokePayload> & {
        setUnderlay?: (
          source: HTMLCanvasElement | HTMLImageElement | null,
          basePickup?: boolean,
        ) => void
        setPhotoBase?: (source: HTMLCanvasElement | HTMLImageElement | null, opacity?: number) => void
      }
      if (options.photoBaseRaster && typeof photoBaseSeam.setUnderlay !== 'function') {
        failure.record('precondition', -1, new Error('photoBaseRaster needs the setUnderlay adapter seam'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      if (options.photoBaseRaster && typeof photoBaseSeam.setPhotoBase !== 'function') {
        failure.record('precondition', -1, new Error('photoBaseRaster needs the setPhotoBase adapter seam'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      // quick 261228-qv5: the pickup split is meaningless without the reveal
      // raster — fail closed rather than silently dropping the option.
      if (options.photoBasePickupRaster && !options.photoBaseRaster) {
        failure.record('precondition', -1, new Error('photoBasePickupRaster needs the photoBaseRaster option'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      // 2026-12-29: the print-opacity companion is meaningless without the
      // reveal raster — fail closed like the pickup split.
      if (options.photoBaseOpacity && !options.photoBaseRaster) {
        failure.record('precondition', -1, new Error('photoBaseOpacity needs the photoBaseRaster option'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      // quick 261228-jgk: the frame-parameterized reference option needs an
      // explicit frameCount (the legacy path has no frame) — fail closed
      // rather than silently dropping the option.
      if (options.photoBaseReference) {
        failure.record('precondition', -1, new Error('photoBaseReference needs an explicit frameCount'))
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      const frames: AquarelleBakeFrame[] = []
      const outcomes: Promise<BakeTurnOutcome>[] = []
      // FIFO commit barrier: a later stroke never commits before an earlier one,
      // even when its encode finishes first. Released when each turn settles
      // (committed OR cancelled) so a cancelled head never wedges the tail.
      let commitBarrier: Promise<void> = Promise.resolve()
      let strokeIndex = 0
      // quick 261217-s2u: accumulated photo placements (D-01). Each stroke
      // turn snapshots the placements active so far; a trailing placement
      // with no following stroke never reaches a turn.
      const activePhotos: AquarellePhotoEvent[] = []
      // Phase 67 / PROJ-13: the relief field persists across stroke turns, so
      // each turn deposits only the placements added since the previous turn.
      let reliefDeposited = 0
      // quick 261227-e2b: how many cumulative placements are bound to the
      // engine (legacy path has a single running replay, never reset).
      let photoBaseBoundCount = 0

      // 261017-fz3: paper feeds the engine BEFORE the first applyStroke so the
      // replayed deposit carries the Studio paper's tooth / granulation. The
      // adapter's optional setPaper seam keeps EngineAdapter unchanged.
      if (options.paper) {
        const paper = options.paper
        void scheduleAdapter(() => {
          const seam = adapter as EngineAdapter<AquarelleStrokePayload> & {
            setPaper?: (p: AquarelleBakePaper) => void
          }
          seam.setPaper?.(paper)
        })
      }
      // quick 261227-e2b: clear the bound photo base before the first turn.
      if (options.photoBaseRaster) {
        void scheduleAdapter(() => {
          photoBaseSeam.setUnderlay!(null)
          photoBaseSeam.setPhotoBase!(null)
        })
      }

      for (let eventIndex = 0; eventIndex < events.length; eventIndex += 1) {
        const event = events[eventIndex]
        if (!event) continue

        if (isAquarellePhotoEvent(event)) {
          // quick 261217-s2u (D-01): a photo placement is not a stroke turn —
          // it accumulates and joins the next stroke's produce hook.
          activePhotos.push(event)
          continue
        }

        if (isAquarelleDryEvent(event)) {
          // D-15: Dry fires in recorded order BETWEEN stroke turns — same
          // adapter chain, so it lands after earlier produce and before later.
          // applyStroke is the adapter's one Dry seam (D-16 one-payload-union).
          void scheduleAdapter(() => {
            adapter.applyStroke(event as unknown as StudioStroke<AquarelleStrokePayload>)
          })
          continue
        }

        const stroke = event as StudioStroke<AquarelleStrokePayload>
        const myStrokeIndex = strokeIndex
        const placementsAtTurn = activePhotos.slice()
        // quick 261227-e2b: bind the photo base when placements grew since
        // the previous turn; an unchanged set keeps the bound base.
        const photoBasePending =
          options.photoBaseRaster && activePhotos.length > photoBaseBoundCount
            ? placementsAtTurn
            : null
        photoBaseBoundCount = activePhotos.length
        // Phase 67 / PROJ-13: per-turn delta only — a placement deposits once.
        const reliefPlacements = activePhotos.slice(reliefDeposited)
        reliefDeposited = activePhotos.length
        strokeIndex += 1
        // `||` not `??`: a stroke projected with cuisson 0 still falls back to
        // the engine slot's diffusionFrames, so the fluid sim runs its window.
        const cuisson = clampCuisson(
          stroke.cuisson || (stroke.engine as { diffusionFrames?: number } | undefined)?.diffusionFrames,
        )

        // Reserve the adapter slot NOW so chain order is walk order, not
        // produce-start order (the host defers produce behind the slot take).
        const framePromise = scheduleAdapter(async () => {
          // quick 261227-e2b: bind the photo base before the stroke replays.
          if (photoBasePending && options.photoBaseRaster) {
            const raster = await options.photoBaseRaster(photoBasePending)
            if (raster != null) {
              if (options.photoBasePickupRaster) {
                // quick 261228-qv5: the Blend-over-photo pickup keeps the
                // compositing-opacity raster while setPhotoBase gets the
                // overridden reveal raster.
                const pickup = await options.photoBasePickupRaster(photoBasePending)
                if (pickup != null) photoBaseSeam.setUnderlay!(pickup, false)
              } else {
                photoBaseSeam.setUnderlay!(raster, false)
              }
              photoBaseSeam.setPhotoBase!(raster, options.photoBaseOpacity ? options.photoBaseOpacity(photoBasePending) : 1)
            }
          }
          adapter.applyStroke(stroke)
          // Bake-window law: stepTick across the stroke's own cuisson only.
          // Frame indices never force-dry (P4 / D-28).
          diagnostics.timelineTicks += cuisson
          for (let tick = 0; tick < cuisson; tick += 1) {
            stepTimeline(tick)
          }
          if (options.depositPhotoRelief && reliefPlacements.length > 0) {
            await options.depositPhotoRelief(reliefPlacements, eventIndex)
          }
          return captureFrameWithCoverage(adapter, placementsAtTurn.length > 0)
        })

        const myBarrier = commitBarrier
        let releaseBarrier!: () => void
        commitBarrier = new Promise<void>((resolve) => {
          releaseBarrier = resolve
        })

        const outcome = host.submit<AquarelleBakeFrame>({
          // AQUA-07 / D-21: long cuisson survives navigation and dispose().
          mode: 'flush-survives-navigation',
          produce: async () => {
            try {
              const { frame, coverage, reliefShade } = await framePromise
              const fallback = readSize(frame)
              const width = options.width ?? fallback.width
              const height = options.height ?? fallback.height
              let output: CanvasImageSource = frame
              if (options.compositePhotoPlacements && placementsAtTurn.length > 0) {
                output = await options.compositePhotoPlacements(frame, placementsAtTurn, eventIndex, width, height, coverage, reliefShade)
              }
              const encodeStartedAt = readNow()
              const bytes = await encodeWebp(output, width, height)
              diagnostics.encodeMs += readNow() - encodeStartedAt
              return {
                eventIndex,
                strokeIndex: myStrokeIndex,
                tick: cuisson,
                bytes,
                width,
                height,
              }
            } catch (error) {
              // Record then re-throw — the host's DATA settlement is unchanged.
              failure.record('produce', eventIndex, error)
              throw error
            }
          },
          // Publish IS the commit body — the host's generation-stale guard is
          // what keeps a cancelled/interrupted turn from reaching here (T-56-24).
          commit: (value) =>
            myBarrier.then(() => {
              try {
                frames.push(value)
                onCommit?.(value)
                return true
              } catch (error) {
                failure.record('commit', eventIndex, error)
                throw error
              }
            }),
        })
        // Always advance the FIFO barrier once the turn settles, committed or not.
        void outcome.then(
          () => releaseBarrier(),
          () => releaseBarrier(),
        )
        outcomes.push(outcome)
      }

      const settled = await Promise.all(outcomes)
      // Dry events after the last stroke are not awaited by any turn.
      await adapterChain

      if (settled.some((o) => o === 'cancelled' || o === 'stale')) {
        return { ok: false, reason: 'cancelled', cause: failure.cause() }
      }
      if (settled.some((o) => o === 'failed' || o === 'rejected')) {
        return { ok: false, reason: 'failed', cause: failure.cause() }
      }
      return { ok: true, frames }
    } finally {
      // Exactly once per bake() — a cancelled or failed bake reports too.
      emitDiagnostics(diagnostics, startedAt)
    }
  }

  return {
    bake,
    flush,
    beginFlush: () => host.beginFlush(),
    // D-21: dispose() keeps flush-survives-navigation turns running. The
    // navigation escape is beginFlush()/flush(), never an abort.
    dispose: () => host.dispose(),
    interrupt: () => host.interrupt(),
    get inFlight(): number {
      return host.inFlight
    },
  }
}
