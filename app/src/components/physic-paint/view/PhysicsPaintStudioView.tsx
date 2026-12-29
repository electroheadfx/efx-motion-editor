import type { ComponentChildren, ComponentProps, CSSProperties, TargetedPointerEvent } from 'preact';
import { memo } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { type ReadonlySignal, type Signal } from '@preact/signals';
import type { PhysicPaintRotoBackgroundMetadata } from '../../../types/physicPaint';
import { PhysicsPaintCanvasMount } from '../engine/PhysicsPaintCanvasMount';
import { MemoizedPhysicsPaintCanvasMount } from '../engine/MemoizedPhysicsPaintCanvasMount';
import type { RotoCachedPlaybackTick } from '../hooks/useRotoCachedPlayback';
import { getFrameBlobUrl } from '../hooks/useRotoReferenceController';
import type { RenderedFramePayload } from '../roto/rotoCanvasFrames';
import { MemoizedPhysicsPaintPlayScriptDialog } from './MemoizedPhysicsPaintPlayScriptDialog';
import { PhysicsPaintBrushMenu } from './PhysicsPaintBrushMenu';
import { PhysicsPaintBrushModal } from './PhysicsPaintBrushModal';
import { PhysicsPaintTextureMenu } from './PhysicsPaintTextureMenu';
import { PhysicsPaintTextureModal } from './PhysicsPaintTextureModal';
import { PhysicsPaintSettingsModal } from './PhysicsPaintSettingsModal';
import { PhysicsPaintMemoryModal } from './PhysicsPaintMemoryModal';
import { WatercolorTipImportDialog } from './WatercolorTipImportDialog';
import { PhysicsPaintDetachedTabModal } from './PhysicsPaintDetachedTabModal';
import { PhysicsPaintShortcutsModal } from './PhysicsPaintShortcutsModal';
import { PhysicsPaintRailMotionModal } from './PhysicsPaintRailMotionModal';
import type { RailMotionDialogBundle } from './physicsPaintKeyRailPresentation';
import { PhysicsPaintPhotoReferenceDialog } from './PhysicsPaintPhotoReferenceDialog';
import { TRACK_BLEND_TO_CSS_MIX } from '../blendModeCss';
import { PhysicsPaintRailConversionDialog } from './PhysicsPaintRailConversionDialog';
import { PhysicsPaintScriptPickerDialog } from './PhysicsPaintScriptPickerDialog';
import { MemoizedPhysicsPaintRightPanel } from './MemoizedPhysicsPaintRightPanel';
import { MemoizedPhysicsPaintTopBar } from './MemoizedPhysicsPaintTopBar';
import { PhysicsPaintRightPanelRegion } from './PhysicsPaintRightPanelRegion';
import { PhysicsPaintToolRail } from './PhysicsPaintToolRail';
import { PhysicsPaintCanvasZoomBar } from './PhysicsPaintCanvasZoomBar';
import { PhysicsPaintCanvasActionStack } from './PhysicsPaintCanvasActionStack';
import { PhysicsPaintCanvasZoomViewport } from './PhysicsPaintCanvasZoomViewport';
import { BackgroundAssetPickerView } from './BackgroundAssetPickerView';
import { PhysicsPaintAudioModalView } from './PhysicsPaintAudioModalView';
import { PhysicsPaintReferenceGhostLayer } from './PhysicsPaintReferenceGhostLayer';
import { PhysicsPaintPhotoPeekLayer } from './PhysicsPaintPhotoPeekLayer';
import { PhysicsPaintReferenceTransformHandles } from './PhysicsPaintReferenceTransformHandles';
import { PhysicsPaintWorkflowStrip } from '../view/PhysicsPaintWorkflowStrip';
import type { PhysicsPaintWorkflowRotoScriptState } from '../view/PhysicsPaintWorkflowStrip';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import { subscribeRotoPlaybackBackground } from './rotoPlaybackBackground';
import { PhysicsPaintProgramMonitor } from './PhysicsPaintProgramMonitor';
import { AquarellePickerVisor } from './AquarellePickerVisor';
import { AquarelleBrushCursor } from '../engine/AquarelleCanvasLayer';
import type { PhysicsPaintProgramMonitorProps } from './PhysicsPaintProgramMonitor';
import { MemoizedPhysicsPaintStrokeSettingsDialog } from './PhysicsPaintStrokeSettingsDialog';
import type { StrokeSettingsDialogBundle } from './strokeSettingsModel';
import { pathEditRebakeActive } from './vectorPathSession';
import type { RotoRailConversionDialogBundle } from '../hooks/useRotoTimelineActions';
import { clearScriptStrokeSelection, scriptSelectedStrokeIds } from './scriptStrokeEdition';
import { shouldClearSelectionOnCanvasRegionPointerDown } from './scriptSelectionDeselect';
import { buildRailMotionEditCss, buildRailMotionEditSeatStyle } from './PhysicsPaintReferenceTransform';

interface PhysicsPaintCanvasStackViewProps {
  canvasKey: string;
  mount: ComponentProps<typeof PhysicsPaintCanvasMount>;
  cachedRotoReferenceUrl?: string | null;
  cachedRotoPlaybackTick?: Signal<RotoCachedPlaybackTick<RenderedFramePayload> | null> | null;
  cachedRotoPlaybackActive?: boolean;
  cachedRotoPlaybackComposition?: {
    width: number;
    height: number;
    background: PhysicPaintRotoBackgroundMetadata;
  } | null;
  /**
   * 59-12 UAT fix: the active track's rail transform at this frame, mirrored
   * onto the live engine shell (which bypasses the compositor). Values are the
   * store's project-space transform; the view converts them into the shell's
   * CSS pixel space with the measured display scale.
   */
  railMotionEditTransform?: {
    readonly translateX: number;
    readonly translateY: number;
    readonly scale: number;
    readonly rotationRadians: number;
    readonly opacity: number;
    readonly pivotX: number;
    readonly pivotY: number;
  } | null;
  inputDisabled?: boolean;
  inputDisabledMessage?: string;
  onionOverlay: ComponentChildren;
  /**
   * Quick 261019-mj2 Task 3: the pointerdown intent receives the event so the
   * Studio can gate auto-key promotion (button/tool/transform target) WITHOUT
   * intercepting the gesture — the engine still receives the same event.
   */
  onInputIntent?: (event: PointerEvent) => void;
  /** v2.0.1 UAT: consume a paint press on a render-only frame before any
   *  stroke handler runs; true means the press was blocked and explained. */
  blockPaintPointerDown?: (event: PointerEvent) => boolean;
  /**
   * 261030-cnq: the color picker. Returns true when the press was a pick
   * and MUST NOT reach the Roto edit intent or any paint listener under
   * this capture target.
   */
  onColorPick?: (event: PointerEvent, stack: HTMLElement) => boolean;
  /**
   * Quick 261217-lze: Auto-color. Samples the canvas color under the press at
   * the capture phase (before the engine's own pointerdown) — NON-consuming:
   * the press still paints. Returns void; never preventDefault/stopPropagation.
   */
  onAutoColorSample?: (event: PointerEvent, stack: HTMLElement) => void;
  /**
   * 261229-fu7: Photo tips. Installs the per-tip photo colour source at the
   * press (the capture phase, beside Auto-color) — NON-consuming: the press
   * still paints. Never preventDefault/stopPropagation.
   */
  onPhotoTipsPress?: (event: PointerEvent, stack: HTMLElement) => void;
  /**
   * Quick 261227-ikj: continuous Auto-color. Samples the frozen pick source
   * under the pointer at the capture phase (before the engine's own
   * pointermove) — NON-consuming: the engine still sees every move.
   */
  onAutoColorMoveSample?: (event: PointerEvent, stack: HTMLElement) => void;
  /**
   * Quick 261227-ikj: continuous Auto-color stroke end — clears the frozen
   * pick source and the anchor on pointerup/pointercancel.
   */
  onAutoColorStrokeEnd?: () => void;
  /**
   * Phase 48-05 (D-05): the program monitor config. Present when the Studio
   * has a launch layer. The monitor is mounted BELOW the engine canvas (the
   * engine supplies the active track's live pixels; the monitor draws the
   * composite of everything else during editing). While present, the legacy
   * playback background + playback image slots are suppressed — the flattened
   * composite already carries the paper and every participating track, so they
   * would double-draw.
   */
  programMonitor?: PhysicsPaintProgramMonitorProps | null;
  /**
   * 261027 (studio-strokes-lost-redraw RC-A): the watercolor sandwich's ABOVE
   * slice. Water color mode renders the active track's pixels in a DOM stack
   * INSIDE the tracks group (cached base z3 + live sheet z4) that sits above
   * the single z-0 monitor, so the tracks ABOVE the active one must be drawn
   * by a second monitor layered over that stack (z5). Null in Brush mode and
   * during playback — the single-monitor slot-substitution path is unchanged.
   */
  programMonitorAbove?: PhysicsPaintProgramMonitorProps | null;
  /**
   * 48-06 (UAT-B): the active track is hidden — the engine canvas is blank by
   * law (261022-iff: Solo can never hide the active track it targets, so hide
   * is the only trigger), so its surface must step aside
   * (visibility: hidden, the cached-roto-playback treatment) and let the
   * program monitor own the visible composite of the remaining tracks.
   */
  engineSurfaceHidden?: boolean;
  /**
   * 48-06 (UAT-C): the document paper fond metadata (the lowest-order track's
   * non-transparent paper setting). When present, the stack draws it on a
   * dedicated fond layer BENEATH the isolated tracks group — the program
   * monitor reads the fond-less composite, so the active track's CSS blend
   * (the engine shell inside the group) never meets the paper.
   */
  fondBackground?: PhysicPaintRotoBackgroundMetadata | null;
  /**
   * 261222-fhh UAT: the document paper seed for the fond sheet — pins the DOM
   * fond to the same grain the live engine draws (field-identical paper).
   */
  fondPaperSeed?: number | null;
  /**
   * 49-03 (D-12): the monitor-only transparency checkerboard. True ONLY when
   * the effective fond is fully transparent for the current frame (transparent
   * document fallback AND no clip covering the frame — the gap verdict). The
   * stack draws the checkerboard on a dedicated layer BENEATH the monitor
   * content, clipped to canvas bounds. Paint-only: never a document state and
   * never in the flattened raster, main preview, or export.
   */
  showTransparencyCheckerboard?: boolean;
  /**
   * 50-04 (S3): the reference ghost monitor-paint layer — a narrow leaf canvas
   * drawn ON TOP of the composite (onion-ghost family, D-09) and the
   * fail-closed missing-source publication seam (D-04). Present whenever the
   * Studio has a launch layer; the ghost is absent during playback by not
   * drawing (D-14).
   */
  referenceGhost?: ComponentProps<typeof PhysicsPaintReferenceGhostLayer> | null;
  /**
   * quick 261227-qi8: the hold-to-peek photo overlay — a sibling of the
   * reference ghost ABOVE the composite; display-only, pointer-events none,
   * never in the flattened raster, preview or export (D-06).
   */
  photoPeek?: ComponentProps<typeof PhysicsPaintPhotoPeekLayer> | null;
  /**
   * 50-05 (Task 2, S4): the reference transform handles overlay — a sibling of
   * the ghost layer, ABOVE it (z-index 6). Present whenever the Studio has a
   * launch layer; the overlay owns pointer events ONLY while the transform is
   * unlocked (the component renders pointer-events none when locked/playing),
   * so painting gestures pass through by default (D-13).
   */
  referenceTransformHandles?: ComponentProps<typeof PhysicsPaintReferenceTransformHandles> | null;
  /**
   * 260922-rd4: the BACKGROUND transform handles — a sibling of the reference
   * handles (same envelope shape, `target="background"`), mounted only while
   * `document.background.transformLocked === false` (mutual exclusion with the
   * reference handles — never two active handle sets).
   */
  backgroundTransformHandles?: ComponentProps<typeof PhysicsPaintReferenceTransformHandles> | null;
  /**
   * 59-13: the rail-motion gizmo — a THIRD handles instance for the selected
   * animated rail (the 59-06 view must carry a non-null railId). Additive:
   * the two legacy mounts keep their exact props and seats.
   */
  railMotionTransformHandles?: ComponentProps<typeof PhysicsPaintReferenceTransformHandles> | null;
}

/**
 * 38.1-D-01 live surface 1: the playback canvas image. Narrow subscriber —
 * reads the per-tick playback signal directly so each tick re-renders ONLY
 * this <img> slot, never the Studio. Renders the exact same element as the
 * previous url-driven slot (DOM byte-identical).
 */
function PhysicsPaintRotoPlaybackImage(props: { tick: Signal<RotoCachedPlaybackTick<RenderedFramePayload> | null> | null | undefined }) {
  const bytes = props.tick?.value?.frame?.bytes ?? null;
  const src = bytes ? getFrameBlobUrl(bytes) : null;
  return src ? <img class="physics-paint-cached-roto-playback" src={src} alt="" /> : null;
}

function PhysicsPaintRotoPlaybackBackground(props: { width: number; height: number; background: PhysicPaintRotoBackgroundMetadata; paperSeed?: number | null }) {  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    const unsubscribe = subscribeRotoPlaybackBackground({
      context,
      width: props.width,
      height: props.height,
      background: props.background,
      paperSeed: props.paperSeed,
    });
    return () => {
      unsubscribe();
    };
  }, [props.background.background, props.background.color, props.background.grainStrength, props.background.grainScale, props.background.paperEmboss, props.height, props.width, props.paperSeed]);

  return <canvas class="physics-paint-cached-roto-playback-background" ref={canvasRef} width={props.width} height={props.height} aria-hidden="true" />;
}

function PhysicsPaintCanvasStackImpl(props: PhysicsPaintCanvasStackViewProps) {
  recordPhysicsPaintPerformanceCounter('render.canvasStack');
  const stackRef = useRef<HTMLDivElement>(null);
  const [canvasBounds, setCanvasBounds] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    // 261027-klx follow-up: the canvas region is the mount shell itself. The
    // previous probe read the engine-1 `.paint-canvas` surface, which no longer
    // exists — the empty NodeList left canvasBounds null, so the fond layer,
    // the program monitor and every bounds-anchored overlay never rendered (the
    // black Studio canvas). The shell always exists and matches the document
    // aspect: the live aquarelle canvas and the cached base both fill it.
    let observedShell: HTMLElement | null = null;
    const updateCanvasBounds = () => {
      const shell = stack.querySelector<HTMLElement>('.demo-canvas-shell');
      if (!shell) return;
      if (observedShell !== shell) {
        if (observedShell) resizeObserver.unobserve(observedShell);
        observedShell = shell;
        resizeObserver.observe(shell);
      }
      const stackRect = stack.getBoundingClientRect();
      // 59-12 UAT fix: LAYOUT metrics, never the transformed rect. The rail
      // edit mirror applies a CSS transform to this same shell, and
      // getBoundingClientRect() reports the TRANSFORMED box — feeding it back
      // here moved the fond layer, the program monitor and every
      // bounds-anchored overlay along with the rail.
      const shellWidth = shell.offsetWidth;
      const shellHeight = shell.offsetHeight;
      if (shellWidth <= 0 || shellHeight <= 0) return;
      const offsetParent = shell.offsetParent as HTMLElement | null;
      const parentRect = offsetParent?.getBoundingClientRect() ?? stackRect;
      setCanvasBounds({
        left: parentRect.left - stackRect.left + shell.offsetLeft,
        top: parentRect.top - stackRect.top + shell.offsetTop,
        width: shellWidth,
        height: shellHeight,
      });
    };
    const resizeObserver = new ResizeObserver(updateCanvasBounds);
    resizeObserver.observe(stack);
    recordPhysicsPaintPerformanceCounter('observer.canvasStack.resize.install');
    const mutationObserver = new MutationObserver(updateCanvasBounds);
    mutationObserver.observe(stack, { childList: true, subtree: true });
    recordPhysicsPaintPerformanceCounter('observer.canvasStack.mutation.install');
    const frame = window.requestAnimationFrame(updateCanvasBounds);
    return () => {
      window.cancelAnimationFrame(frame);
      recordPhysicsPaintPerformanceCounter('observer.canvasStack.mutation.cleanup');
      mutationObserver.disconnect();
      recordPhysicsPaintPerformanceCounter('observer.canvasStack.resize.cleanup');
      resizeObserver.disconnect();
    };
  }, []);

  const playbackReady = Boolean(props.cachedRotoPlaybackActive && props.cachedRotoPlaybackComposition && canvasBounds);
  // 59-12 UAT fix: mirror the active track's rail transform on the live engine
  // shell. The shell's CSS box is the WORKING size scaled by the display zoom,
  // so the store's project-space translation converts through
  // paperTextureScale × (displayed / working), while the normalized pivot
  // multiplies the displayed box directly.
  const railEditTransform = props.railMotionEditTransform ?? null;
  const workingWidth = Number(props.mount.width) || 0;
  const displayScale = canvasBounds && workingWidth > 0 ? canvasBounds.width / workingWidth : 1;
  const railEditCss = railEditTransform !== null && canvasBounds
    ? buildRailMotionEditCss(
        railEditTransform,
        canvasBounds.width,
        canvasBounds.height,
        (Number(props.mount.paperTextureScale) || 1) * displayScale,
      )
    : null;

  return (
    <div class={`physics-paint-canvas-stack${props.cachedRotoPlaybackActive ? ' cached-roto-playback-active' : ''}${playbackReady ? ' cached-roto-playback-ready' : ''}${props.engineSurfaceHidden ? ' active-track-hidden' : ''}`} ref={stackRef} style={{ pointerEvents: props.inputDisabled ? 'none' : undefined }} title={props.inputDisabled ? props.inputDisabledMessage : undefined} onPointerDownCapture={(event) => {
        // 261030-cnq: the picker consumes the press at the capture phase — before
        // beginRotoFrameEdit and before the engine/stroke-overlay listeners below.
        if (props.onColorPick?.(event, event.currentTarget as HTMLElement)) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        // v2.0.1 UAT: a generated in-between is render-only — consume the
        // paint press here, before the engine/sheet listeners start a stroke.
        if (props.blockPaintPointerDown?.(event)) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        // Quick 261217-lze: Auto-color samples here — AFTER the block gate and
        // BEFORE the intent, never consuming the press (the stroke still paints).
        props.onAutoColorSample?.(event, event.currentTarget as HTMLElement);
        // 261229-fu7: Photo tips hands the engine its per-tip colour source
        // here — beside Auto-color, before the intent, never consuming.
        props.onPhotoTipsPress?.(event, event.currentTarget as HTMLElement);
        props.onInputIntent?.(event);
      }} onPointerMoveCapture={(event) => { props.onAutoColorMoveSample?.(event, event.currentTarget as HTMLElement); }} onPointerUpCapture={() => { props.onAutoColorStrokeEnd?.(); }} onPointerCancelCapture={() => { props.onAutoColorStrokeEnd?.(); }}>
      {/* 48-06 (UAT-C): the paper fond lives on its OWN layer beneath the
          isolated tracks group — the monitor reads the fond-less composite, so
          the active track's CSS blend (the engine shell inside the group) never
          meets the paper. The paper is generated at the PROJECT resolution
          (cachedRotoPlaybackComposition.width/height — the same size the
          flattened composite used, the compositor size authority) and
          CSS-scaled to the display bounds; generating it at the display or
          working size would change the paper motif scale. */}
      {canvasBounds && props.programMonitor && props.fondBackground ? (
        <div class="physics-paint-fond-layer" style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}>
          <PhysicsPaintRotoPlaybackBackground
            width={props.cachedRotoPlaybackComposition?.width ?? props.programMonitor.width}
            height={props.cachedRotoPlaybackComposition?.height ?? props.programMonitor.height}
            background={props.fondBackground}
            paperSeed={props.fondPaperSeed}
          />
        </div>
      ) : null}
      {/* 49-03 (D-12): the monitor-only transparency checkerboard — a sibling
          layer BENEATH the monitor content, clipped to canvas bounds, shown
          ONLY when the effective fond is fully transparent for the current
          frame (transparent fallback AND no clip covering the frame). The
          two-gray repeating-conic-gradient treatment is paint-only on this
          monitor layer — never a document state, never in the flattened
          raster, main preview, or export. */}
      {canvasBounds && props.programMonitor && props.showTransparencyCheckerboard ? (
        <div class="physics-paint-transparency-checkerboard" style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }} aria-hidden="true" />
      ) : null}
      <div
        class={`physics-paint-tracks-group${props.programMonitor?.liveOverlay ? ' dry-live-overlay' : ''}`}
        data-rail-edit={railEditCss === null ? undefined : '1'}
        style={railEditCss === null ? undefined : {
          '--rail-edit-transform': railEditCss,
          '--rail-edit-opacity': String(railEditTransform?.opacity ?? 1),
        } as CSSProperties}
      >
        <MemoizedPhysicsPaintCanvasMount
          key={props.canvasKey}
          {...props.mount}
          aquarelleCachedBaseUrl={props.cachedRotoPlaybackActive ? null : props.cachedRotoReferenceUrl ?? null}
        />
        {canvasBounds && props.programMonitor ? (
          <div class="physics-paint-program-monitor" style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}>
            <PhysicsPaintProgramMonitor {...props.programMonitor} />
          </div>
        ) : null}
        {/* 261027 (RC-A): the watercolor sandwich's ABOVE slice — layered OVER
            the active track's DOM stack (cached base z3 / live sheet z4) but
            still INSIDE the tracks group, so the group's ONE paper multiply
            covers it exactly like every other track sheet. */}
        {canvasBounds && props.programMonitorAbove ? (
          <div class="physics-paint-program-monitor physics-paint-program-monitor-above" style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}>
            <PhysicsPaintProgramMonitor {...props.programMonitorAbove} />
          </div>
        ) : null}
      </div>
      {/* 261027-klx: the engine-1 brush cursor ring canvas is gone with engine 1.
          Water color owns its DOM ring on the sheet itself. */}
      {canvasBounds ? (
        <div
          class="physics-paint-onion-overlay canvas-region"
          aria-hidden="true"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}
        >
          {props.cachedRotoPlaybackActive && props.cachedRotoPlaybackComposition && !props.programMonitor ? (
            <PhysicsPaintRotoPlaybackBackground
              width={props.cachedRotoPlaybackComposition.width}
              height={props.cachedRotoPlaybackComposition.height}
              background={props.cachedRotoPlaybackComposition.background}
              paperSeed={props.fondPaperSeed}
            />
          ) : null}
          {!props.programMonitor ? <PhysicsPaintRotoPlaybackImage tick={props.cachedRotoPlaybackTick} /> : null}
          {!props.cachedRotoPlaybackActive ? props.onionOverlay : null}
        </div>
      ) : null}
      {/* 50-04 (S3): the reference ghost monitor-paint layer — a sibling of the
          onion overlay (same z-index 5 family, above the composite, beneath
          selection/tool paint). The ghost draws ON TOP of the composite and is
          monitor paint only — it never enters the flattened raster, main
          preview, or export (D-06). */}
      {canvasBounds && props.referenceGhost ? (
        <div
          class="physics-paint-reference-ghost"
          aria-hidden="true"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height, mixBlendMode: TRACK_BLEND_TO_CSS_MIX[props.referenceGhost.blendMode ?? 'normal'], }}
        >
          <PhysicsPaintReferenceGhostLayer {...props.referenceGhost} />
        </div>
      ) : null}
      {/* quick 261227-qi8: the hold-to-peek photo overlay — a sibling of the
          reference ghost seat (same z-index 5 family, above the composite,
          display-only D-06). Pointer-events none so painting passes through;
          no mixBlendMode on the wrapper (the placement draw carries its own
          grade and opacity). */}
      {canvasBounds && props.photoPeek ? (
        <div
          class="physics-paint-photo-peek"
          aria-hidden="true"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}
        >
          <PhysicsPaintPhotoPeekLayer {...props.photoPeek} />
        </div>
      ) : null}
      {/* 50-05 (Task 2, S4): the reference transform handles overlay — a sibling
          of the ghost layer, ABOVE it (z-index 6). The overlay owns pointer
          events ONLY while the transform is unlocked (pointer-events none when
          locked/playing), so painting gestures pass through by default (D-13). */}
      {canvasBounds && props.referenceTransformHandles ? (
        <div
          class="physics-paint-reference-transform"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}
        >
          <PhysicsPaintReferenceTransformHandles {...props.referenceTransformHandles} />
        </div>
      ) : null}
      {/* 260922-rd4: the background transform handles — same sibling seat and
          pointer-events pattern as the reference handles (container none,
          shapes all); mounted only while the background transform is unlocked
          (the Studio gates the prop — mutual exclusion). */}
      {canvasBounds && props.backgroundTransformHandles ? (
        <div
          class="physics-paint-background-transform"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}
        >
          <PhysicsPaintReferenceTransformHandles {...props.backgroundTransformHandles} />
        </div>
      ) : null}
      {/* 59-13: the rail-motion gizmo — a third, additive handles instance for
          the selected animated rail. The mount is gated on a non-null railId
          (the Studio's envelope gates it first; this is the render-time belt),
          and the component itself renders nothing when its availability verdict
          is disabled (pointer-events none, aria-hidden). */}
      {canvasBounds && props.railMotionTransformHandles?.railMotion?.view.railId ? (
        <div
          class="physics-paint-rail-motion-transform"
          style={{ left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }}
        >
          <PhysicsPaintReferenceTransformHandles {...props.railMotionTransformHandles} />
        </div>
      ) : null}
      {/* 261030-cnq: the brush ring, moved out of the isolated tracks group so
          the reference overlay can no longer bury it. Same shell-relative
          coordinates as before (the layer is inset:0 in the shell).
          studio-paint-motion-offset: the seat must carry the SAME rail-edit
          chain as the shell. The ring reads CONTENT coordinates (cursorX/Y are
          `clientX - transformed rect.left`), so without the chain it renders
          untransformed while the sheet is CSS-translated by the 59-12 mirror —
          the ring lags the committed stroke (which does land under the
          pointer) by exactly the rail delta. Identity (railEditCss null) never
          takes this branch: the style object is byte-identical. */}
      {canvasBounds ? (
        <div
          class="physics-paint-brush-ring-seat"
          aria-hidden="true"
          style={{
            left: canvasBounds.left,
            top: canvasBounds.top,
            width: canvasBounds.width,
            height: canvasBounds.height,
            ...buildRailMotionEditSeatStyle(railEditCss),
          }}
        >
          <AquarelleBrushCursor />
        </div>
      ) : null}
      {/* 261030-cnq: the picker pointer. A direct child of the stack (never of
          the isolated tracks group) so it stays above a 100%-opacity reference
          photo; it renders only while the picker is armed.
          studio-paint-motion-offset: same content-space readout as the ring —
          under a rail-edit mirror the visor rides a seat carrying the same
          chain (left/top become content-relative 0,0), so the pipette tip
          stays on the sampled pixel. Identity keeps today's exact markup. */}
      {canvasBounds
        ? railEditCss === null
          ? <AquarellePickerVisor left={canvasBounds.left} top={canvasBounds.top} />
          : (
            <div
              class="physics-paint-picker-visor-seat"
              aria-hidden="true"
              style={{
                left: canvasBounds.left,
                top: canvasBounds.top,
                width: canvasBounds.width,
                height: canvasBounds.height,
                ...buildRailMotionEditSeatStyle(railEditCss),
              }}
            >
              <AquarellePickerVisor left={0} top={0} />
            </div>
          )
        : null}
    </div>
  );
}

const MemoizedPhysicsPaintCanvasStack = memo(PhysicsPaintCanvasStackImpl);

export interface PhysicsPaintStudioViewProps {
  layout: {
    rightPanelCollapsed: boolean;
    onKeyDown: (event: KeyboardEvent) => void;
    onSetRightPanelCollapsed: (collapsed: boolean) => void;
  };
  topBar: ComponentProps<typeof MemoizedPhysicsPaintTopBar>;
  /** 261130-gto: the Studio's ONE operation-in-flight latch — the canvas
   *  action stack reads it as its busy signal (busy cursor, disabled
   *  quartet). Passed by identity; only the stack subscribes. */
  operationInFlight?: ReadonlySignal<boolean>;
  /** quick 261218-qrc: the canvas action stack's Photo reference button —
   *  hasReference tints the camera when the track has source frames; the
   *  opener flips the Studio's referenceDialogOpen signal. */
  photoReferenceAction?: { hasReference: boolean; open?: boolean; onOpenReference?: () => void };
  /** quick 261218-vgz UAT round 6: the canvas action stack's Document sound
   *  button (moved from the timeline strip) — hasSound tints the icon when any
   *  clip exists; open tints it orange; the handler toggles the modal. */
  documentSoundAction?: { hasSound: boolean; open?: boolean; onOpenSound?: () => void };
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script — the Auto-color menu greys its Photo source to Canvas default. */
  autoColorPhotoAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Auto-color
   *  Photo opacity row while following, resolved by the Studio. */
  photoRevealFollowOpacity?: number | null;
  /** 261229-srh — the Auto-color Color accordion's manual-colour seam: live picks route through the Studio wrapper that turns Auto-color OFF and sets the colour. */
  onManualColorChange?: (color: string) => void;
  toolRail: ComponentProps<typeof PhysicsPaintToolRail>;
  canvas: PhysicsPaintCanvasStackViewProps;
  rightPanel: ComponentProps<typeof MemoizedPhysicsPaintRightPanel>;
  playScriptDialog: ComponentProps<typeof MemoizedPhysicsPaintPlayScriptDialog>;
  /** Quick 261105-raf: the one-shot `Edit this rail?` prompt bundle — renders
   *  only while the hook has a pending post-rail conversion request. */
  railConversionDialog?: RotoRailConversionDialogBundle | null;
  /** 50-UAT (modal redesign): the floating Photo Reference dialog — a movable
   *  dialog opened from the strip camera icon (Play Script dialog pattern). */
  referenceDialog?: ComponentProps<typeof PhysicsPaintPhotoReferenceDialog> | null;
  /** 261022-o2a: the floating Script picker opened by the Tools Scripts
   *  actions — a movable, non-modal dialog in the Photo Reference family. */
  scriptPickerDialog?: ComponentProps<typeof PhysicsPaintScriptPickerDialog> | null;
  /** quick 261024-p5q: the selection-gated Stroke Settings dialog bundle for
   *  the ACTIVE module (Brush Move / Water color Select). Absent -> closed. */
  strokeSettingsDialog?: StrokeSettingsDialogBundle | null;
  /** 2026-12-07: the floating Memory sheet's bundle — the identity-stable
   *  script-memory ports opened from the bottom of the tool rail. The sheet
   *  self-hides on its signal; an absent section renders an empty body. */
  memoryModal?: ComponentProps<typeof PhysicsPaintMemoryModal> | null;
  /** 261107-qgj: the floating Motion modal's bundle signal. Passed by
   *  reference — the modal is its only reader, so frame ticks never re-render
   *  this view. */
  railMotionDialog?: ReadonlySignal<RailMotionDialogBundle | null> | null;
  /** 261107-qgj: the modal's ONE close path (clears both selections). */
  onCloseRailMotionDialog?: () => void;
  workflow: ComponentProps<typeof PhysicsPaintWorkflowStrip>;
  status: {
    shortcutsVisible: boolean;
  };
  /** The Studio's ONE close path for the shared shortcuts modal. */
  onCloseShortcuts: () => void;
  /** 49-04 (Task 2): the scoped full-area asset picker (S2) swap. */
  backgroundPicker?: ComponentProps<typeof BackgroundAssetPickerView>;
  /** 50-03 (S2): the reference picker — the same full-area region swap reused
   *  for the Photo row's Import/Replace control (D-01). */
  referencePicker?: ComponentProps<typeof BackgroundAssetPickerView>;
  /** 52.5-01b (D-02/D-03): the SAME gallery opened with kind 'audio' for the
   *  Document sound modal's Import/Replace — one picker, never a second one. */
  audioPicker?: ComponentProps<typeof BackgroundAssetPickerView>;
  /** 52.5-01b (D-05): the floating Document sound dialog — steps aside behind
   *  the shared gallery while it is open (260923-fhn, same as the reference
   *  and PlayScript dialogs). */
  audioModal?: ComponentProps<typeof PhysicsPaintAudioModalView> | null;
}

export function PhysicsPaintStudioView(props: PhysicsPaintStudioViewProps) {
  recordPhysicsPaintPerformanceCounter('render.studioView');
  const { layout, topBar, operationInFlight, photoReferenceAction, documentSoundAction, autoColorPhotoAvailable, photoRevealFollowOpacity, onManualColorChange, toolRail, canvas, rightPanel, playScriptDialog, railConversionDialog, referenceDialog, scriptPickerDialog, strokeSettingsDialog, memoryModal, railMotionDialog, onCloseRailMotionDialog, workflow, status, onCloseShortcuts, backgroundPicker, referencePicker, audioPicker, audioModal } = props;
  // 260923-fhn (Quick 4): while either gallery picker is open, every parent
  // modal steps aside — the picker overlay is absolute z-20 inside the canvas
  // region, the parents are fixed z-70/72, and stacked they fight for space.
  // Plain render-time derivation from the existing controller props (no new
  // signal, no writes); the parents' opener booleans live in the Studio and are
  // never cleared here, so each returns with its prior state when the picker
  // closes. Visibility orchestration only — opener wiring, import handlers,
  // overlay order and stacking are untouched.
  // 52.5-01b: the audio gallery joins the SAME step-aside boolean, so the
  // Document sound modal (and every other parent dialog) hides while the
  // shared gallery runs in kind 'audio' mode.
  const pickerOpen = Boolean(backgroundPicker?.open || referencePicker?.open || audioPicker?.open);
  // 261025-d3r revision: a plain click on the canvas region's background —
  // outside the canvas sheet and selection-scoped chrome — clears the
  // Move/Select selection, so a canvas full of strokes is never a trap.
  // Additive clicks keep the set (the overlay's additive-empty law).
  const handleCanvasRegionPointerDown = (event: TargetedPointerEvent<HTMLElement>) => {
    if (scriptSelectedStrokeIds.peek().size === 0) return;
    const target = event.target as HTMLElement | null;
    if (!shouldClearSelectionOnCanvasRegionPointerDown(event, target)) return;
    clearScriptStrokeSelection();
  };
  return (
    <main class="demo-shell">
      <section
        class={`physics-paint-studio physics-paint-layout${layout.rightPanelCollapsed ? ' right-panel-collapsed' : ''}`}
        aria-label="EFX Physics Paint Studio"
        tabIndex={0}
        onKeyDown={(event) => layout.onKeyDown(event as unknown as KeyboardEvent)}
      >
        <MemoizedPhysicsPaintTopBar {...topBar} />
        {/* 261027-gh9g: the brush dropdown is viewport-fixed (the top bar is
            an overflow-x scroller) and renders outside that scroller. */}
        {!pickerOpen ? <PhysicsPaintBrushMenu /> : null}
        {/* quick 261116-gcn: the Textures popover rides the same viewport-fixed
            seat as the brush dropdown, immediately after it. */}
        {!pickerOpen ? <PhysicsPaintTextureMenu /> : null}
        <PhysicsPaintToolRail {...toolRail} />

        <section
          class="physics-paint-main physics-paint-canvas-region"
          aria-label="Physics Paint canvas"
          onPointerDown={handleCanvasRegionPointerDown}
        >
          {/* 261104-uyv: the zoom viewport is the ONE clip in the region and
              the translate-only pan layer's parent. The stack stays the same
              memoized vnode: zooming grows the shell by real CSS size, panning
              re-renders only the two-div pan leaf. */}
          <PhysicsPaintCanvasZoomViewport>
            <MemoizedPhysicsPaintCanvasStack {...canvas} />
          </PhysicsPaintCanvasZoomViewport>
          {/* 49-04 (Task 2): the picker is an overlay INSIDE the canvas region —
              the engine canvas stays mounted underneath (D-01 lock). */}
          {backgroundPicker?.open ? <BackgroundAssetPickerView {...backgroundPicker} /> : null}
          {referencePicker?.open ? <BackgroundAssetPickerView {...referencePicker} /> : null}
          {audioPicker?.open ? <BackgroundAssetPickerView {...audioPicker} /> : null}
          {/* 52.1 quick B: the apply pill lives INSIDE the canvas region
              (position:relative, no overflow clip — the canvas-toast
              pattern). It previously rendered inside the workflow strip, whose
              overflow-y:hidden clipped it away: the pill never appeared. */}
          <PhysicsPaintApplyProgressPill rotoScript={workflow.rotoScript} />
          {/* 261112-i6d: the path-edit re-bake veil — the canvas is genuinely
              input-locked during the replay, so the wait is stated rather than
              left to look like a dead click. It carries the stroke counter the
              apply pill would show; the pill stands down while it is up. */}
          <PathEditRebakeVeil rotoScript={workflow.rotoScript} />
          {/* 261104-uyv: the floating zoom pill — a region sibling AFTER the
              clipping viewport and the apply pill, so it is never clipped and
              keeps its seat astride the canvas area. Same picker step-aside as
              every other region overlay. */}
          {!pickerOpen ? <PhysicsPaintCanvasZoomBar /> : null}
          {/* 261130-gto: the canvas action stack — Re-render / Undo | Redo /
              Photo reference / Auto-color / Flash-dry float at the canvas
              RIGHT-MIDDLE (quick 261218-qrc) in the zoom pill's glass family.
              It rides the same region-sibling seat and picker step-aside as
              the zoom bar; the five action fields travel on the topBar bundle
              the bar shell no longer reads. */}
          {!pickerOpen ? (
            <PhysicsPaintCanvasActionStack
              disabled={topBar.disabled === true}
              busy={operationInFlight}
              rebakeAvailable={topBar.rebakeAvailable}
              onRebakeScript={topBar.onRebakeScript}
              historyAvailability={topBar.historyAvailability}
              onUndo={topBar.onUndo}
              onRedo={topBar.onRedo}
              hasReference={photoReferenceAction?.hasReference === true}
              referenceOpen={photoReferenceAction?.open === true}
              onOpenReference={photoReferenceAction?.onOpenReference}
              hasSound={documentSoundAction?.hasSound === true}
              soundOpen={documentSoundAction?.open === true}
              onOpenSound={documentSoundAction?.onOpenSound}
              photoSourceAvailable={autoColorPhotoAvailable}
              photoRevealFollowOpacity={photoRevealFollowOpacity}
              onManualColorChange={onManualColorChange}
            />
          ) : null}
          {/* quick 261024-p5q: the Stroke Settings dialog seats top-right inside
              the canvas region and rides the same picker step-aside as every
              other parent dialog. It is selection-gated inside the component;
              the canvas and its transform handles stay interactive behind it. */}
          {!pickerOpen ? (
            <MemoizedPhysicsPaintStrokeSettingsDialog bundle={strokeSettingsDialog} />
          ) : null}
          {/* 261027-gh9g: the floating brush catalog shares the Move-edit
              mechanics and seats inside the canvas region (no clip, so it can
              be dragged over the side panels). */}
          {!pickerOpen ? <PhysicsPaintBrushModal /> : null}
          {/* quick 261116-gcn: the floating Textures sheet shares the same
              canvas-region seat, the shared sheet-stack z-order and the same
              picker step-aside. It threads the top bar's Size seam (D-1). */}
          {!pickerOpen ? (
            <PhysicsPaintTextureModal
              onBrushSizeChange={topBar.onBrushSizeChange}
              disabled={topBar.disabled}
            />
          ) : null}
          {/* 261029-hy2: the floating Settings sheet (the retired Settings
              tab's content) shares the same canvas-region seat and picker
              step-aside. */}
          {!pickerOpen ? (
            <PhysicsPaintSettingsModal
              solidTuning={rightPanel.solidTuning}
              onSolidTuningChange={rightPanel.onSolidTuningChange}
              onSolidTuningCommit={rightPanel.onSolidTuningCommit}
            />
          ) : null}
          {/* 2026-12-07: the floating Memory sheet (the retired right-panel
              Memory tab) — same canvas-region seat and picker step-aside as
              the Settings sheet; it self-hides on its signal. */}
          {!pickerOpen ? <PhysicsPaintMemoryModal section={memoryModal?.section} /> : null}
          {/* quick 261207-h1u: the detached right-panel-tab sheet — the sheet
              family's seventh seat. It rides the same canvas-region seat and
              picker step-aside; it self-hides on the detach store signal. */}
          {!pickerOpen ? <PhysicsPaintDetachedTabModal panel={rightPanel} /> : null}
          {/* 261107-qgj: the floating Motion modal — the fourth sheet of the
              shared stack, riding the same canvas-region seat and picker
              step-aside. It self-hides on its signal; no `.value` read here. */}
          {!pickerOpen ? (
            <PhysicsPaintRailMotionModal
              dialog={railMotionDialog ?? null}
              onClose={onCloseRailMotionDialog}
            />
          ) : null}
        </section>

        <PhysicsPaintRightPanelRegion
          collapsed={layout.rightPanelCollapsed}
          onSetCollapsed={layout.onSetRightPanelCollapsed}
          rightPanel={rightPanel}
        />

        {!pickerOpen ? <MemoizedPhysicsPaintPlayScriptDialog {...playScriptDialog} /> : null}

        {/* Quick 261105-raf: the one-shot rail prompt sits beside the Play Script
            dialog and rides the same gallery-picker step-aside, so a picker
            never fights it for space; its pending request returns intact when
            the picker closes. */}
        {railConversionDialog && !pickerOpen ? <PhysicsPaintRailConversionDialog {...railConversionDialog} /> : null}

        {referenceDialog && !pickerOpen ? <PhysicsPaintPhotoReferenceDialog {...referenceDialog} /> : null}

        {/* 261022-o2a: the floating Script picker rides the same step-aside as
            every other parent dialog while a full-area gallery picker is open. */}
        {scriptPickerDialog && !pickerOpen ? <PhysicsPaintScriptPickerDialog {...scriptPickerDialog} /> : null}

        {/* 52.5-01b (D-05): the Document sound modal rides the SAME pickerOpen
            step-aside as every other parent dialog — while the shared gallery
            is open (kind 'audio') the modal hides and returns with its prior
            state on picker close. */}
        {audioModal && !pickerOpen ? <PhysicsPaintAudioModalView {...audioModal} /> : null}

        <PhysicsPaintWorkflowStrip {...workflow} />

        {status.shortcutsVisible ? (
          <PhysicsPaintShortcutsModal onClose={onCloseShortcuts} />
        ) : null}

        {/* tip-import-refused: the ONE brush-tip import dialog per Studio realm.
            The import control is mounted on several surfaces, so the dialog
            cannot live inside it; it reads the realm-scoped store and renders
            nothing while idle. Outside the picker step-aside on purpose — an
            import's progress must never be hidden by an unrelated picker. */}
        <WatercolorTipImportDialog />
      </section>
    </main>
  );
}

/**
 * 52.1 quick B: apply progress pill — floats centered over the canvas
 * region's bottom edge (just above the workflow strip) for the whole apply:
 * progressive live paint plus per-brush progress. It owns its applyProgress
 * subscription so per-completion ticks re-render only this pill, never the
 * Studio view.
 */
function PhysicsPaintApplyProgressPill({ rotoScript }: { rotoScript: PhysicsPaintWorkflowRotoScriptState | null | undefined }) {
  const applyProgress = rotoScript?.applyProgress.value ?? null;
  // 261112-i6d: a path-edit re-bake raises the canvas veil, which carries the
  // same counter — one indicator per operation, never two.
  const rebaking = pathEditRebakeActive.value;
  if (!applyProgress || rebaking) return null;
  return (
    <div
      class="physics-paint-apply-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={applyProgress.total}
      aria-valuenow={applyProgress.completed}
      aria-label={`Applying Script — ${applyProgress.completed} of ${applyProgress.total} brushes`}
    >
      <span class="physics-paint-apply-progress-track" aria-hidden="true">
        <span
          class="physics-paint-apply-progress-fill"
          style={{ width: `${Math.round((applyProgress.completed / Math.max(1, applyProgress.total)) * 100)}%` }}
        />
      </span>
      <span class="physics-paint-apply-progress-label">Applying {applyProgress.completed}/{applyProgress.total}</span>
    </div>
  );
}

/**
 * 261112-i6d: the canvas veil for a path-edit re-bake. A path edit replays the
 * WHOLE script and the engine locks its input for the duration, so the canvas
 * is genuinely inert while it runs — the wait was real but invisible, and a
 * second click read as a dead control. The veil states it, and carries the
 * stroke counter the apply pill would have shown.
 *
 * It IS the latch: visible exactly while `pathEditRebakeActive` is true, with
 * no local timer and no effect gate. Nothing time-based can be trusted here —
 * the bake blocks the main thread, so a delayed show could never fire and a
 * held exit would ride a timer the blocked webview cannot run. The commit
 * owns both boundaries instead: `runAquarelleScriptRebake` yields one painted
 * frame after the latch opens (so the veil is on screen before the replay
 * starts) and again after it closes (so the removal reaches the screen before
 * the caller's tail, never waiting for the next input event to wake the
 * webview).
 */
function PathEditRebakeVeil({ rotoScript }: { rotoScript: PhysicsPaintWorkflowRotoScriptState | null | undefined }) {
  if (!pathEditRebakeActive.value) return null;
  const progress = rotoScript?.applyProgress.value ?? null;
  const percent = progress === null
    ? 0
    : Math.round((progress.completed / Math.max(1, progress.total)) * 100);
  return (
    <div
      class="physics-paint-rebake-veil"
      data-testid="physics-paint-rebake-veil"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div class="physics-paint-rebake-card">
        <span class="physics-paint-rebake-spinner" aria-hidden="true" />
        <span class="physics-paint-rebake-label">Rendering…</span>
        {progress === null ? null : (
          <>
            <span class="physics-paint-rebake-track" aria-hidden="true">
              <span
                class="physics-paint-rebake-fill"
                style={{ width: `${percent}%` }}
              />
            </span>
            <span class="physics-paint-rebake-count" aria-hidden="true">
              {progress.completed}/{progress.total}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
