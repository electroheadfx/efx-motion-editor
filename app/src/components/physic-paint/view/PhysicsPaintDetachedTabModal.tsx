// ============================================================
//  quick 261207-h1u — the floating detached-tab sheet.
//
//  Dragging a right-sidebar tab button past the detach
//  threshold hands that tab's content to this sheet: the tab
//  button leaves its row and the sheet renders the SAME
//  RightPanel*Tab content component unchanged (the Memory-sheet
//  precedent — content unchanged, only its seat moves). Closing
//  (header X or front-only Escape) restores the tab at its
//  original index; the sidebar's stored selections were never
//  rewritten, so an unchanged run re-activates the restored tab.
//
//  It reuses the Memory sheet's mechanics: bottom-left seat
//  inside the canvas region, top-edge resize grip, header drag,
//  front-only Escape and the shared sheet stack's z-order
//  (SHEET_ID_DETACHED_TAB, the seventh seat).
//
//  The panel prop is TYPE-ONLY: the panel must never import this
//  module. PhysicsPaintStudioView mounts the sheet inside the
//  canvas region with the existing rightPanel props bundle; the
//  sheet self-hides on its store signal (`!pickerOpen` step-aside
//  rides the mount gate in the view, exactly like its siblings).
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import type { CSSProperties, TargetedPointerEvent } from 'preact';
import { signal } from '@preact/signals';
import { SquareArrowOutUpRight, X } from 'lucide-preact';
import { SidebarScrollArea } from '../../sidebar/SidebarScrollArea';
import {
  SHEET_ID_DETACHED_TAB,
  bringSheetToFront,
  closeSheetIfFront,
  releaseSheet,
  sheetZIndex,
} from './floatingSheetStack';
import {
  detachedRightPanelTab,
  restoreDetachedRightPanelTab,
  type DetachedRightPanelTab,
  type RightPanelTabId,
} from './rightPanelTabDetach';
import {
  aquarelleActiveTool,
  aquarellePaintCanonicalFromPx,
  aquarellePaintSizePx,
  aquarelleParams,
  aquarelleSelectedTipId,
} from './aquarelleRecordState';
import { PAINT_SIZE_MAX_PX, PAINT_SIZE_MIN_PX } from '../engine/aquarelleBrushSize';
import { commitAquarelleSelectionParam } from './aquarellePaintControls';
import { WatercolorModuleSection } from './WatercolorModuleSection';
import { DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import { surfaceBrushContextFor } from './aquarelleParamRack';
import { RightPanelColorModesTab } from './RightPanelColorModesTab';
import { RightPanelBrushTab } from './RightPanelBrushTab';
import { RightPanelPaperTab } from './RightPanelPaperTab';
import { RightPanelLightTab } from './RightPanelLightTab';
import { RightPanelTrackTab } from './RightPanelTrackTab';
import { RightPanelOnionTab, RightPanelMotionTab } from './RightPanelOnionMotionTabs';
import { PhysicsPaintAudioListSection } from './PhysicsPaintAudioListSection';
import { PhysicsPaintBackgroundClipSection } from './PhysicsPaintBackgroundClipSection';
import { PhysicsPaintScriptsPanel } from './PhysicsPaintScriptsPanel';
import type { PhysicsPaintRightPanelProps } from './PhysicsPaintRightPanel';

interface DragOffset {
  readonly dxPx: number;
  readonly dyPx: number;
}

interface DragStart {
  readonly pointerX: number;
  readonly pointerY: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly rect: { left: number; top: number; width: number } | null;
}

/** Survives close/reopen for the Studio session, like the sibling sheets. */
const detachedTabModalDragOffset = signal<DragOffset | null>(null);
const detachedTabModalResizeHeight = signal<number | null>(null);

const SURFACE_INSET_PX = 12;

const SURFACE_STYLE: CSSProperties = {
  position: 'absolute',
  // The Memory seat: bottom-left of the canvas region. Its bottom edge is
  // pinned, so the resize grip rides the TOP edge — the natural seam for a
  // bottom-anchored surface.
  bottom: `${SURFACE_INSET_PX}px`,
  left: `${SURFACE_INSET_PX}px`,
  width: '372px',
  maxWidth: 'calc(100vw - 24px)',
  // A definite height is required: the SidebarScrollArea scroller is
  // absolutely positioned, so an auto-height surface collapses its track.
  height: `min(560px, calc(100% - ${SURFACE_INSET_PX * 2}px))`,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxSizing: 'border-box',
  padding: '0',
  borderRadius: '10px',
  border: '1px solid rgba(255, 255, 255, 0.09)',
  background: 'rgba(28, 30, 34, 0.9)',
  color: 'var(--sidebar-text-primary, #eceff2)',
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
  pointerEvents: 'auto',
};

const RESIZE_HANDLE_STYLE: CSSProperties = {
  flex: '0 0 12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'ns-resize',
  touchAction: 'none',
};

const RESIZE_GRIP_STYLE: CSSProperties = {
  width: '34px',
  height: '3px',
  borderRadius: '2px',
  background: 'rgba(255, 255, 255, 0.22)',
};

const CONTENT_STYLE: CSSProperties = {
  padding: '10px 12px 12px',
};

/** Header labels — the same words the sidebar tab buttons carry. */
const TAB_LABELS: Readonly<Record<RightPanelTabId, string>> = Object.freeze({
  color: 'Color',
  brush: 'Brush',
  paper: 'Paper',
  light: 'Render',
  paint: 'Paint',
  track: 'Track',
  audio: 'Audio',
  background: 'Background option',
  scripts: 'Scripts',
  onion: 'Onion',
  motion: 'Motion',
});

export function PhysicsPaintDetachedTabModal({ panel }: { panel: PhysicsPaintRightPanelProps }) {
  const detached = detachedRightPanelTab.value;
  const open = detached !== null;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<DragStart | null>(null);
  const resizeStartRef = useRef<{ pointerY: number; height: number; max: number } | null>(null);

  useEffect(() => {
    if (!open) {
      // A closed sheet must leave the order — a stale front id would make the
      // front-only Escape gate inert for every sheet that is still open.
      releaseSheet(SHEET_ID_DETACHED_TAB);
      return undefined;
    }
    // Opening raises the sheet (the Textures-trigger / Memory precedent) so
    // Escape is live immediately, even with another sheet open behind it.
    bringSheetToFront(SHEET_ID_DETACHED_TAB);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Front-only dismissal — a background sheet must not swallow the Escape
      // that belongs to the front sheet. The restore IS the revert-to-tab-place.
      if (!closeSheetIfFront(SHEET_ID_DETACHED_TAB, restoreDetachedRightPanelTab)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  if (!detached) return null;

  const close = () => restoreDetachedRightPanelTab();

  const onHeaderPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.() ?? null;
    const base = detachedTabModalDragOffset.value;
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      baseX: base?.dxPx ?? 0,
      baseY: base?.dyPx ?? 0,
      rect: rect ? { left: rect.left, top: rect.top, width: rect.width } : null,
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onHeaderPointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    let nextX = start.baseX + (event.clientX - start.pointerX);
    let nextY = start.baseY + (event.clientY - start.pointerY);
    // Keep at least 80px visible horizontally and the header reachable.
    if (start.rect && typeof window !== 'undefined') {
      nextX = start.baseX + Math.min(
        Math.max(nextX - start.baseX, 80 - start.rect.width - start.rect.left),
        window.innerWidth - 80 - start.rect.left,
      );
      nextY = start.baseY + Math.min(
        Math.max(nextY - start.baseY, -start.rect.top),
        window.innerHeight - 48 - start.rect.top,
      );
    }
    detachedTabModalDragOffset.value = { dxPx: nextX, dyPx: nextY };
  };

  const endHeaderDrag = () => {
    dragStartRef.current = null;
  };

  const onResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.();
    if (!rect) return;
    resizeStartRef.current = {
      pointerY: event.clientY,
      height: rect.height,
      // The bottom edge is pinned at SURFACE_INSET_PX; the sheet may grow until
      // its top edge reaches the same inset from the window top.
      max: Math.max(240, rect.bottom - SURFACE_INSET_PX * 2),
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onResizePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    // Top-edge grip on a bottom-anchored sheet: dragging UP grows the sheet.
    const next = Math.min(
      start.max,
      Math.max(240, start.height + (start.pointerY - event.clientY)),
    );
    detachedTabModalResizeHeight.value = next;
  };

  const endResize = () => {
    resizeStartRef.current = null;
  };

  const applied = detachedTabModalDragOffset.value;
  const resizedHeight = detachedTabModalResizeHeight.value;

  return (
    <div
      ref={surfaceRef}
      class="physics-paint-brush-modal"
      data-testid="physics-detached-tab-modal"
      role="dialog"
      aria-label={`Detached ${TAB_LABELS[detached.tab]}`}
      // Capture phase: the Close button stops pointerdown propagation, and a
      // press on it must still raise the sheet.
      onPointerDownCapture={() => bringSheetToFront(SHEET_ID_DETACHED_TAB)}
      style={{
        ...SURFACE_STYLE,
        zIndex: sheetZIndex(SHEET_ID_DETACHED_TAB),
        height: resizedHeight === null ? SURFACE_STYLE.height : `${resizedHeight}px`,
        transform: `translate(${applied?.dxPx ?? 0}px, ${applied?.dyPx ?? 0}px)`,
      }}
    >
      <div
        data-testid="physics-detached-tab-modal-resize"
        aria-hidden="true"
        style={RESIZE_HANDLE_STYLE}
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      >
        <span style={RESIZE_GRIP_STYLE} />
      </div>

      <div
        class="physics-paint-photo-reference-header"
        data-testid="physics-detached-tab-modal-header"
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endHeaderDrag}
        onPointerCancel={endHeaderDrag}
      >
        <SquareArrowOutUpRight
          size={15}
          class="physics-paint-photo-reference-header-icon"
          aria-hidden="true"
        />
        <strong>{TAB_LABELS[detached.tab]}</strong>
        <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
        <button
          type="button"
          class="physics-paint-photo-reference-close"
          data-testid="physics-detached-tab-modal-close"
          aria-label="Close"
          title="Close"
          // The header is the drag handle: its pointerdown captures the
          // pointer and calls preventDefault, which suppresses this button's
          // click. Stop the press here so Close stays clickable.
          onPointerDown={(event) => event.stopPropagation()}
          onClick={close}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>

      {/* Scripts owns its INTERNAL scrolling (like the sidebar mount, see
          PhysicsPaintRightPanel.tsx) — it rides a flex-1 min-height-0
          container instead of the shared scroll-area wrapper. Every other
          tab body keeps the wrapper. */}
      {detached.group === 'nav' && detached.tab === 'scripts' ? (
        <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <PhysicsPaintScriptsPanel {...panel.scripts} />
        </div>
      ) : (
        <SidebarScrollArea class="physics-paint-brush-modal-scroll" interactive>
          <div style={CONTENT_STYLE}>
            {detachedTabContent(detached, panel)}
          </div>
        </SidebarScrollArea>
      )}
    </div>
  );
}

/**
 * Content routing. The sidebar panel mounts these SAME components in-tree
 * (source-pinned — see PhysicsPaintRightPanel.tsx), so this switch is a
 * deliberate duplication: the panel must not depend on the sheet and the
 * content components themselves stay unchanged (only their seat moves).
 */
function detachedTabContent(
  detached: DetachedRightPanelTab,
  panel: PhysicsPaintRightPanelProps,
) {
  if (detached.group === 'top') {
    if (detached.tab === 'color') {
      return (
        <RightPanelColorModesTab
          color={panel.color}
          opacity={aquarelleParams.value.load}
          disabled={panel.engineControlsDisabled}
          onColorChange={panel.onColorChange}
          onColorCommit={panel.onColorCommit}
          photoSourceAvailable={panel.photoSourceAvailable}
          photoRevealFollowOpacity={panel.photoRevealFollowOpacity}
        />
      );
    }
    if (detached.tab === 'brush') return <RightPanelBrushTab />;
    if (detached.tab === 'paper') {
      const { paperEmboss } = panel;
      return (
        <RightPanelPaperTab
          paperId={panel.paperId}
          background={panel.background}
          grainStrength={panel.grainStrength}
          grainScale={panel.grainScale}
          paperEmboss={paperEmboss}
          onPaperIdChange={panel.onPaperIdChange}
          onBackgroundChange={panel.onBackgroundChange}
          onGrainStrengthChange={panel.onGrainStrengthChange}
          onGrainScaleChange={panel.onGrainScaleChange}
          onPaperEmbossChange={panel.onPaperEmbossChange}
          disabled={panel.engineControlsDisabled}
        />
      );
    }
    if (detached.tab === 'light') {
      return (
        <RightPanelLightTab
          light={panel.light}
          onLightChange={panel.onLightChange}
          onLightCommit={panel.onLightCommit}
          solidTuning={panel.solidTuning}
          onSolidTuningChange={panel.onSolidTuningChange}
          onSolidTuningCommit={panel.onSolidTuningCommit}
          disabled={panel.engineControlsDisabled}
        />
      );
    }
    return null;
  }
  if (detached.group === 'tool') {
    if (detached.tab === 'paint') {
      return (
        <WatercolorModuleSection
          leading={[
            // quick 261116-inu / Task 8: the SAME px mapping as the top bar
            // and the sidebar paint tab — one handler, one law, no second
            // size state.
            {
              id: 'detached-tab-brush-size',
              label: 'Brush size',
              value: aquarellePaintSizePx(),
              min: PAINT_SIZE_MIN_PX,
              max: PAINT_SIZE_MAX_PX,
              step: 1,
              ariaLabel: 'Brush size',
              onChange: (value: number) => panel.onBrushSizeChange(aquarellePaintCanonicalFromPx(value)),
              onCommit: (value: number) => {
                void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value));
              },
            },
            // quick 261231-lng: the Max size descriptor mirrors the Paint tab's
            // second top-rack knob (same surface gate, same tuning writers).
            ...(surfaceBrushContextFor(aquarelleActiveTool.value, aquarelleSelectedTipId.value)
              ? [
                  {
                    id: 'detached-tab-max-size',
                    label: 'Max size',
                    value: (panel.solidTuning ?? DEFAULT_SOLID_TUNING).pressureSize,
                    min: SOLID_TUNING_BANDS.pressureSize.min,
                    max: SOLID_TUNING_BANDS.pressureSize.max,
                    step: SOLID_TUNING_BANDS.pressureSize.step,
                    precision: SOLID_TUNING_BANDS.pressureSize.precision,
                    ariaLabel: 'Max size',
                    onChange: (value: number) => panel.onSolidTuningChange?.({ pressureSize: value }),
                    onCommit: (value: number) => panel.onSolidTuningCommit?.({ pressureSize: value }),
                  },
                ]
              : []),
          ]}
        >
          <div
            class="paint-tab-size-opacity"
            data-paint-tab-size-opacity
            style={{ display: 'flex', flexDirection: 'column', gap: '11px', paddingBottom: '8px' }}
          />
        </WatercolorModuleSection>
      );
    }
    if (detached.tab === 'track') {
      return (
        <RightPanelTrackTab
          trackName={panel.trackName}
          trackOpacity={panel.trackOpacity}
          trackBlendMode={panel.trackBlendMode}
          onTrackOpacityChange={panel.onTrackOpacityChange}
          onTrackBlendChange={panel.onTrackBlendChange}
        />
      );
    }
    if (detached.tab === 'audio') {
      return panel.audioSectionPorts
        ? <PhysicsPaintAudioListSection ports={panel.audioSectionPorts} />
        : null;
    }
    if (detached.tab === 'background') {
      // Keyed by clip id so a selection change remounts the section with
      // fresh draft state — the sidebar arm's exact law.
      return panel.backgroundClipSection
        ? (
          <PhysicsPaintBackgroundClipSection
            key={panel.backgroundClipSection.selectedBackgroundClipId.value}
            {...panel.backgroundClipSection}
          />
        )
        : null;
    }
    return null;
  }
  if (detached.tab === 'onion') {
    return (
      <RightPanelOnionTab
        onion={panel.onion}
        onionDisabled={panel.onionDisabled}
        onOnionChange={panel.onOnionChange}
      />
    );
  }
  if (detached.tab === 'motion') {
    return (
      <RightPanelMotionTab
        playWiggle={panel.playWiggle}
        onPlayWiggleChange={panel.onPlayWiggleChange}
      />
    );
  }
  // nav/scripts renders outside the scroll-area wrapper; anything else is a
  // descriptor the union cannot produce.
  return null;
}
