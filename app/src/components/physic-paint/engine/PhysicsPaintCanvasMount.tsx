import type { CSSProperties } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type {
  AquarellePayloadEvent,
  AquarelleStroke,
  LightSettings,
  SheetSnapshot,
  VectorAnchor,
} from '@efxlab/efx-watercolor';
import type { ScriptStrokeTransform } from '../view/scriptStrokeEdition';
import type { BlendMode } from '../../../efx-paint/document/efxPaintDocument';
import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';
import { physicsPaintCanvasZoom } from '../view/physicsPaintCanvasZoom';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import { aquarelleBaseCompositedLive, AquarelleCanvasLayer } from './AquarelleCanvasLayer';
import { AquarelleCachedBaseLayer } from './AquarelleCachedBaseLayer';
import type { AquarelleEnginePort } from './aquarelleEnginePort';

const CANVAS_MOUNT_ERROR = 'Unable to mount physics paint canvas: canvas wrapper did not create a canvas';

/**
 * 261027-klx: `@efxlab/efx-watercolor` is the ONLY paint engine, so the mount
 * renders exactly one live surface — `AquarelleCanvasLayer` over the cached
 * base layer. The engine-1 `EfxPaintCanvas`, its Brush script overlay and its
 * hard-coded paper URLs are gone; the shell keeps its sizing/observer duties,
 * the track opacity/blend tint group and every aquarelle seam.
 */
export function PhysicsPaintCanvasMount(props: {
  width: number;
  height: number;
  paperTextureScale: number;
  onCanvasMounted: (mounted: boolean) => void;
  trackOpacity?: number;
  trackBlendMode?: BlendMode;
  aquarelleCachedBaseUrl?: string | null;
  color?: string;
  getAquarellePlayFrame?: () => number;
  getAquarellePaperId?: () => string;
  getAquarellePaperGrainStrength?: () => number;
  /** quick 261222-tgt: the ACTIVE layer document's "Paper emboss" setting
   *  (0..5, default 1), forwarded as a getter bound to the sheet's
   *  getPaperEmboss — the per-frame apply reads it live and binds
   *  Engine.setPaperEmboss. */
  getAquarellePaperEmboss?: () => number;
  /** 64-07 (MED-17): the ACTIVE layer document's emboss light, forwarded to
   *  the live sheet as a getter — the per-frame apply reads it live. */
  getAquarelleLight?: () => LightSettings | undefined;
  /** 64-21 (MED-02): the ACTIVE layer document's sheet seed (or its layer-id
   *  derivation), forwarded to the live sheet as a getter — the per-frame
   *  apply reads it live and `setPaperSeed` is compare-then-write. */
  getAquarellePaperSeed?: () => number | undefined;
  /** 261222-fhh UAT: true iff the DOM fond under the live sheet is the engine's
   *  own seeded paperSheet at t=1 — the surface display pre-compensates its
   *  transmittance for the CSS multiply. Forwarded as a getter like the seed. */
  getAquarellePaperFondAligned?: () => boolean;
  /** 261028-k03 D3/D2: a Lift gesture is refused at pointerdown for every
   *  fail-closed state (Script OFF with a script, group frame, unknown base,
   *  no displayable paint). Returns the copy to publish, or null to proceed. */
  getAquarelleLiftBlocked?: () => string | null;
  onAquarelleLiftBlocked?: (message: string) => void;
  /** 261028-k03b: every lift dab the engine applied (doc uv, radius in doc
   *  heights, effective amount) — the cached-base live erase preview.
   *  261028-k03c: `angle` (radians, y up — the engine's uAxis) is forwarded
   *  unchanged; the preview shape is resolved in AquarelleCachedBaseLayer. */
  onAquarelleLiftDab?: (x: number, y: number, r: number, amount: number, angle: number) => void;
  onAquarelleStrokeEnd?: (stroke: AquarelleStroke) => void;
  /** LIVE-SEED PARITY (post-UAT 2026-11-21): draws the stroke's mutation id at
   *  pointerdown so the layer can seed the live engine from it. The stroke-end
   *  handler accepts the same id — live paint and re-bake share one stream. */
  onAquarelleStrokeWillStart?: () => number | null;
  onAquarelleStrokeSettled?: (stroke: AquarelleStroke, ticks: number) => void;
  onAquarelleCaptureFrame?: (playFrame: number, snapshot: () => HTMLCanvasElement | null, captureTrackId?: string) => void;
  onAquarelleFlushCaptureReady?: (flushCapture: ((captureTrackId?: string) => void) | null) => void;
  onAquarelleSnapshotReady?: (snapshot: (() => HTMLCanvasElement | null) | null) => void;
  onAquarelleSheetSessionEnd?: () => void;
  onAquarelleResetSheetReady?: (resetSheet: () => void) => void;
  /** 2026-11-23: the layer registers its sheet-adoption seam (a re-render's
   *  exact bake layers → the live engine); null on unmount. */
  onAquarelleAdoptSheetReady?: (
    adopt: ((frame: number, sheet: SheetSnapshot) => boolean) | null,
  ) => void;
  /** HOLD-WET (261123-pee): the explicit Dry's own outcome — true when the
   *  engine opened a 'dry' step. The Studio mints exactly one ledger entry per
   *  true (one engine step), never per wet read. */
  onAquarelleDryApplied?: (opened: boolean) => void;
  onAquarelleDeleteStrokes?: (mutationIds: readonly number[]) => void;
  onAquarelleMoveStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  /** 261130-qyg: the Alt+drag duplicate callback, RAW (no ref): absence IS the
   *  capability gate — the siblings use refs because they are always supplied,
   *  but this one must stay absent when the Studio supplies none. */
  onAquarelleDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  onAquarelleTransformStrokes?: (mutationIds: readonly number[], transform: ScriptStrokeTransform) => void;
  /** 61-10 (VEC-02) / 61-15 (G-1/G-2): one completed path-edit gesture,
   *  forwarded from the layer's ONE overlay seam. Resolves to the stored edit
   *  id once the re-bake settles (null = refused, no-op or failed bake); the
   *  Studio owns history, the restore and the refusal publication. */
  onAquarelleVectorPathEdit?: (mutationId: number, anchors: readonly VectorAnchor[]) => Promise<number | null>;
  /** Wave 3 D8: the ONE narrow engine port, forwarded from the layer. */
  onEnginePortReady?: (port: AquarelleEnginePort | null) => void;
  /** LIVE-SEED (2026-11-21): the committed frame script (grid-normalised
   *  exactly as the commit bake saw it) the live sheet is seeded from — the
   *  sheet must HOLD the committed paint for the pickup law to read it.
   *  2026-11-22: by FRAME — the sheet cache also validates the frame being
   *  left, so the getter cannot rely on the Studio's current frame. */
  getAquarelleSeedEvents?: (frame: number) => readonly AquarellePayloadEvent[] | null;
  /** quick 261228-jgk: the paint layer id + project canvas width for the
   *  reference-first photo base (forwarded verbatim as value props — the
   *  layer keeps its own refs). */
  layerId?: string | null;
  projectWidth?: number;
}) {
  recordPhysicsPaintPerformanceCounter('render.canvasMount');
  const shellRef = useRef<HTMLDivElement>(null);
  const [mountError, setMountError] = useState<string | null>(null);
  const onCanvasMountedRef = useRef(props.onCanvasMounted);
  const onAquarelleStrokeEndRef = useRef(props.onAquarelleStrokeEnd);
  const onAquarelleStrokeWillStartRef = useRef(props.onAquarelleStrokeWillStart);
  const onAquarelleStrokeSettledRef = useRef(props.onAquarelleStrokeSettled);
  const onAquarelleCaptureFrameRef = useRef(props.onAquarelleCaptureFrame);
  const onAquarelleFlushCaptureReadyRef = useRef(props.onAquarelleFlushCaptureReady);
  const onAquarelleSnapshotReadyRef = useRef(props.onAquarelleSnapshotReady);
  const onAquarelleSheetSessionEndRef = useRef(props.onAquarelleSheetSessionEnd);
  const onAquarelleResetSheetReadyRef = useRef(props.onAquarelleResetSheetReady);
  const onAquarelleAdoptSheetReadyRef = useRef(props.onAquarelleAdoptSheetReady);
  const onAquarelleDryAppliedRef = useRef(props.onAquarelleDryApplied);
  const onAquarelleDeleteStrokesRef = useRef(props.onAquarelleDeleteStrokes);
  const onAquarelleMoveStrokesRef = useRef(props.onAquarelleMoveStrokes);
  const onAquarelleTransformStrokesRef = useRef(props.onAquarelleTransformStrokes);
  const onAquarelleVectorPathEditRef = useRef(props.onAquarelleVectorPathEdit);
  const onEnginePortReadyRef = useRef(props.onEnginePortReady);
  const getAquarellePlayFrameRef = useRef(props.getAquarellePlayFrame);
  const getAquarellePaperIdRef = useRef(props.getAquarellePaperId);
  const getAquarellePaperGrainStrengthRef = useRef(props.getAquarellePaperGrainStrength);
  const getAquarelleLightRef = useRef(props.getAquarelleLight);
  const getAquarellePaperSeedRef = useRef(props.getAquarellePaperSeed);
  const getAquarellePaperFondAlignedRef = useRef(props.getAquarellePaperFondAligned);
  const getAquarellePaperEmbossRef = useRef(props.getAquarellePaperEmboss);
  const getAquarelleSeedEventsRef = useRef(props.getAquarelleSeedEvents);
  const getAquarelleLiftBlockedRef = useRef(props.getAquarelleLiftBlocked);
  const onAquarelleLiftBlockedRef = useRef(props.onAquarelleLiftBlocked);
  const onAquarelleLiftDabRef = useRef(props.onAquarelleLiftDab);
  const colorRef = useRef(props.color ?? '#103c65');
  onCanvasMountedRef.current = props.onCanvasMounted;
  onAquarelleStrokeEndRef.current = props.onAquarelleStrokeEnd;
  onAquarelleStrokeWillStartRef.current = props.onAquarelleStrokeWillStart;
  onAquarelleStrokeSettledRef.current = props.onAquarelleStrokeSettled;
  onAquarelleCaptureFrameRef.current = props.onAquarelleCaptureFrame;
  onAquarelleFlushCaptureReadyRef.current = props.onAquarelleFlushCaptureReady;
  onAquarelleSnapshotReadyRef.current = props.onAquarelleSnapshotReady;
  onAquarelleSheetSessionEndRef.current = props.onAquarelleSheetSessionEnd;
  onAquarelleResetSheetReadyRef.current = props.onAquarelleResetSheetReady;
  onAquarelleAdoptSheetReadyRef.current = props.onAquarelleAdoptSheetReady;
  onAquarelleDryAppliedRef.current = props.onAquarelleDryApplied;
  onAquarelleDeleteStrokesRef.current = props.onAquarelleDeleteStrokes;
  onAquarelleMoveStrokesRef.current = props.onAquarelleMoveStrokes;
  onAquarelleTransformStrokesRef.current = props.onAquarelleTransformStrokes;
  onAquarelleVectorPathEditRef.current = props.onAquarelleVectorPathEdit;
  onEnginePortReadyRef.current = props.onEnginePortReady;
  getAquarellePlayFrameRef.current = props.getAquarellePlayFrame;
  getAquarellePaperIdRef.current = props.getAquarellePaperId;
  getAquarellePaperGrainStrengthRef.current = props.getAquarellePaperGrainStrength;
  getAquarelleLightRef.current = props.getAquarelleLight;
  getAquarellePaperSeedRef.current = props.getAquarellePaperSeed;
  getAquarellePaperFondAlignedRef.current = props.getAquarellePaperFondAligned;
  getAquarellePaperEmbossRef.current = props.getAquarellePaperEmboss;
  getAquarelleSeedEventsRef.current = props.getAquarelleSeedEvents;
  getAquarelleLiftBlockedRef.current = props.getAquarelleLiftBlocked;
  onAquarelleLiftBlockedRef.current = props.onAquarelleLiftBlocked;
  onAquarelleLiftDabRef.current = props.onAquarelleLiftDab;
  colorRef.current = props.color ?? '#103c65';

  useEffect(() => {
    const shell = shellRef.current;
    const region = shell?.parentElement;
    const updateDisplaySize = () => {
      if (!region) return;
      const rect = region.getBoundingClientRect();
      // 261104-uyv: the zoom store is the ONE display-size authority. Both
      // writes are idempotent (compare-then-write), so this observer callback
      // cannot produce a render loop; the measured group is absolutely inset
      // and its size never depends on the shell, so there is no feedback cycle.
      physicsPaintCanvasZoom.setWorkSize(props.width, props.height);
      physicsPaintCanvasZoom.setContainerSize(rect.width, rect.height);
    };
    updateDisplaySize();
    const resizeObserver = region ? new ResizeObserver(updateDisplaySize) : null;
    if (region && resizeObserver) {
      resizeObserver.observe(region);
      recordPhysicsPaintPerformanceCounter('observer.canvasMount.resize.install');
    }
    const frame = window.requestAnimationFrame(() => {
      const mounted = Boolean(shellRef.current?.querySelector('canvas'));
      onCanvasMountedRef.current(mounted);
      if (!mounted) setMountError(CANVAS_MOUNT_ERROR);
      updateDisplaySize();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      if (resizeObserver) {
        recordPhysicsPaintPerformanceCounter('observer.canvasMount.resize.cleanup');
        resizeObserver.disconnect();
      }
    };
  }, [props.height, props.width]);

  const trackOpacity = props.trackOpacity ?? 1;
  const trackBlendMode = props.trackBlendMode ?? 'normal';
  const trackTintActive = trackOpacity < 1 || trackBlendMode !== 'normal';
  // 261104-uyv: the shell grows by REAL CSS size from the zoom store's
  // effective scale (never a scale transform — every client-rect-derived
  // mapping would double-scale). The store counts as measured for THIS mount
  // only when its working size matches the props, so a remount on `canvasKey`
  // never paints the previous layer's scale for a frame. Before the first
  // measurement the shell stays unsized and the existing CSS caps apply.
  const zoomScale = physicsPaintCanvasZoom.effectiveScale.value;
  const zoomSized =
    zoomScale > 0 &&
    physicsPaintCanvasZoom.workWidth.value === props.width &&
    physicsPaintCanvasZoom.workHeight.value === props.height;
  const shellStyle = {
    position: 'relative' as const,
    aspectRatio: `${props.width} / ${props.height}`,
    '--physics-paint-paper-texture-scale': props.paperTextureScale,
    ...(zoomSized
      ? {
          width: `${props.width * zoomScale}px`,
          height: `${props.height * zoomScale}px`,
          // The CSS caps would otherwise clamp a zoomed shell back into the
          // region; neutralize them ONLY while sized — the pre-measure
          // fallback above still relies on them.
          maxWidth: 'none',
          maxHeight: 'none',
        }
      : {}),
    // N2/N3: the tint group must keep painting ABOVE the z-0 program monitor —
    // opacity<1 / mix-blend-mode create a stacking context that would otherwise
    // paint in tree order (the shell precedes the monitor in the DOM) and slip
    // BENEATH it. position+z-index pins the group at monitor 0 < shell 1 <
    // onion 5. Applied only while non-default so the untinted path is
    // byte-identical to before.
    ...(trackTintActive
      ? {
          position: 'relative',
          zIndex: 1,
          opacity: trackOpacity,
          mixBlendMode: TRACK_BLEND_TO_CSS_MIX[trackBlendMode],
        }
      : {}),
  } as CSSProperties;

  recordPhysicsPaintPerformanceCounter('render.efxChildRequest');

  return (
    <div class="demo-canvas-shell" ref={shellRef} style={shellStyle}>
      {/* Water color cached base: the committed sheet renders UNDER the live
          canvas. Storage is the opaque transmittance sheet; the layer converts
          it to pigment alpha at display (2026-10-26 round 2), the same law as
          the live surface — source-over inside the tracks group, whose ONE
          multiply over the fond stays the paper pass. Without it a cached key
          shows bare paper after return. */}
      {props.aquarelleCachedBaseUrl ? (
        <AquarelleCachedBaseLayer
          url={props.aquarelleCachedBaseUrl}
          hidden={aquarelleBaseCompositedLive.value}
        />
      ) : null}
      <AquarelleCanvasLayer
        width={props.width}
        height={props.height}
        color={colorRef.current}
        layerId={props.layerId ?? null}
        projectWidth={props.projectWidth ?? 0}
        underlayUrl={props.aquarelleCachedBaseUrl ?? null}
        getPlayFrame={() => getAquarellePlayFrameRef.current?.() ?? 0}
        getPaperId={() => getAquarellePaperIdRef.current?.() ?? 'paper/cold-press'}
        getPaperGrainStrength={() => getAquarellePaperGrainStrengthRef.current?.() ?? 1}
        getLight={() => getAquarelleLightRef.current?.()}
        getPaperSeed={() => getAquarellePaperSeedRef.current?.()}
        getPaperFondAligned={() => getAquarellePaperFondAlignedRef.current?.() ?? false}
        getPaperEmboss={() => getAquarellePaperEmbossRef.current?.() ?? 1}
        getSeedEvents={(frame) => getAquarelleSeedEventsRef.current?.(frame) ?? null}
        disabled={false}
        getLiftBlocked={() => getAquarelleLiftBlockedRef.current?.() ?? null}
        onLiftBlocked={(message) => onAquarelleLiftBlockedRef.current?.(message)}
        onLiftDab={(x, y, r, amount, angle) => onAquarelleLiftDabRef.current?.(x, y, r, amount, angle)}
        onStrokeEnd={(stroke) => onAquarelleStrokeEndRef.current?.(stroke)}
        onStrokeWillStart={() => onAquarelleStrokeWillStartRef.current?.() ?? null}
        onStrokeSettled={(stroke, ticks) => onAquarelleStrokeSettledRef.current?.(stroke, ticks)}
        onCaptureFrame={(playFrame, snapshot, captureTrackId) => onAquarelleCaptureFrameRef.current?.(playFrame, snapshot, captureTrackId)}
        onFlushCaptureReady={(flushCapture) => onAquarelleFlushCaptureReadyRef.current?.(flushCapture)}
        onSnapshotReady={(snapshot) => onAquarelleSnapshotReadyRef.current?.(snapshot)}
        onSheetSessionEnd={() => onAquarelleSheetSessionEndRef.current?.()}
        onResetSheetReady={(resetSheet) => onAquarelleResetSheetReadyRef.current?.(resetSheet)}
        onAdoptSheetReady={(adopt) => onAquarelleAdoptSheetReadyRef.current?.(adopt)}
        onDryApplied={(opened) => onAquarelleDryAppliedRef.current?.(opened)}
        onDeleteStrokes={(mutationIds) => onAquarelleDeleteStrokesRef.current?.(mutationIds)}
        onMoveStrokes={(mutationIds, dxPx, dyPx) => onAquarelleMoveStrokesRef.current?.(mutationIds, dxPx, dyPx)}
        onDuplicateStrokes={props.onAquarelleDuplicateStrokes}
        onTransformStrokes={(mutationIds, transform) => onAquarelleTransformStrokesRef.current?.(mutationIds, transform)}
        onEditVectorPath={(mutationId, anchors) => onAquarelleVectorPathEditRef.current?.(mutationId, anchors)}
        onEnginePortReady={(port) => onEnginePortReadyRef.current?.(port)}
      />
      {mountError ? <p class="demo-error">{mountError}</p> : null}
    </div>
  );
}
