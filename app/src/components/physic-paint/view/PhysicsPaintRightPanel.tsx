import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { type Signal } from '@preact/signals';
import { GripHorizontal, Image, ImagePlus, SprayCan } from 'lucide-preact';
import { type PhysicsPaintOnionState } from './physicsPaintWorkflowPresentation';
import { SidebarScrollArea } from '../../sidebar/SidebarScrollArea';
import { PhysicsPaintScriptsPanel, type PhysicsPaintScriptsPanelProps } from './PhysicsPaintScriptsPanel';
import { PhysicsPaintBackgroundClipSection, type PhysicsPaintBackgroundClipSectionProps } from './PhysicsPaintBackgroundClipSection';
import { PhysicsPaintAudioListSection, type AudioSectionPorts } from './PhysicsPaintAudioListSection';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import type { BlendMode } from '../../../efx-paint/document/efxPaintDocument';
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
import { TipOffsetRow } from './TipOffsetRow';
import { RightPanelColorModesTab } from './RightPanelColorModesTab';
import { RightPanelBrushTab } from './RightPanelBrushTab';
import { RightPanelLightTab } from './RightPanelLightTab';
import { RightPanelPaperTab } from './RightPanelPaperTab';
import { RightPanelTrackTab } from './RightPanelTrackTab';
import { RightPanelOnionTab, RightPanelMotionTab } from './RightPanelOnionMotionTabs';
import {
  detachRightPanelTab,
  detachedRightPanelTab,
  exceedsTabDetachThreshold,
  type RightPanelTabGroup,
  type RightPanelTabId,
} from './rightPanelTabDetach';
import type { StudioBackgroundMode } from '../engine/physicsPaintStudioSettings';
import type { LightSettings, SolidTuning } from '@efxlab/efx-watercolor';
import { DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import { surfaceBrushContextFor } from './aquarelleParamRack';
import { AUTO_COLOR_SUB_TAB_LABELS } from './PhysicsPaintAutoColorPanels';
import {
  aquarelleAccordionIdForColorMode,
  aquarelleAutoColorEnabled,
  aquarelleColorMode,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
} from './aquarelleAutoColor';

export interface PhysicsPaintPlayWiggleSettings {
  strokeDeformation: number;
  strokePosition: number;
  strokeRotation: number;
  strokeScale: number;
}

export interface PhysicsPaintRightPanelProps {
  color: string;
  /**
   * 261018-f15 C2: the Paint-tab size pair is a second home over the SAME
   * aquarelle size the top bar writes (`setAquarelleParam('size')`) — the
   * top-bar router, never a second setter. Engine-1 removal leaves Water color
   * as the only module, so the pair has no Opacity sibling.
   */
  onBrushSizeChange: (value: number) => void;
  onion: PhysicsPaintOnionState;
  onionDisabled?: boolean;
  engineControlsDisabled?: boolean;
  playWiggle: PhysicsPaintPlayWiggleSettings;
  onColorChange: (color: string, opacity: number) => void;
  /** 261024-p5q UAT: one commit per picker gesture — edits the selected strokes. */
  onColorCommit?: (color: string, opacity: number) => void;
  /** 261230-7c0: forwarded to the Color tab sub-tab variant (the shared
   *  AutoColorPanel's Photo source gate). Defaults true — every existing
   *  caller keeps its behavior. */
  photoSourceAvailable?: boolean;
  /** 261230-7c0: forwarded to the Photo reveal / Photo spray panels (the
   *  compositing opacity shown while the override follows, resolved by the
   *  Studio, null when nothing resolves). */
  photoRevealFollowOpacity?: number | null;
  onOnionChange: (onion: PhysicsPaintOnionState) => void;
  onPlayWiggleChange: (wiggle: PhysicsPaintPlayWiggleSettings) => void;
  /** History actions — routed from the tool rail; the retired top-pane Actions tab is gone (261018-cy1). */
  onUndo: () => void;
  onRedo: () => void;
  onClearFrame: () => void;
  trackName: string;
  trackOpacity: number;
  trackBlendMode: BlendMode;
  onTrackOpacityChange: (opacity: number) => void;
  onTrackBlendChange: (mode: BlendMode) => void;
  scripts: PhysicsPaintScriptsPanelProps;
  /**
   * 49-06 (S5): the `Background Clip` properties section. Mutually exclusive
   * with the Track section — a selected Bg clip shows the clip section, a
   * track-only selection shows the Track section (UI-SPEC right-panel rows).
   */
  backgroundClipSection?: PhysicsPaintBackgroundClipSectionProps;
  /**
   * 49-06 (UAT round 2): the tool-pane tab signal, owned by the Studio so a
   * Paint track selection returns the panel to Track option and a Bg rail
   * selection opens the Background option tab (a THIRD tab — it never replaces
   * Track option). 261008-ryq: the Audio tab is a fourth, manual tab. The
   * right panel reads `.value` in its render body (the 38-11 signal-bypasses-
   * memo pattern) and writes it on tab clicks.
   */
  toolTab?: Signal<'paint' | 'track' | 'background' | 'audio'>;
  /**
   * 261008-ryq Task 1: the sidebar Audio-tab list ports (lazy controller
   * resolution + select/import intents) — identity-stable ref from the Studio
   * (backgroundClipSectionPortsRef precedent).
   */
  audioSectionPorts?: AudioSectionPorts;
  /**
   * 56-05 (D-09..D-12 / PAPER-03) + 261017-vcn I-04 remainder: paper +
   * background display state for the shared-panel Paper section. State lives
   * on the document fond; these are the controls' read/write ports. The Paper
   * tab is the SINGLE home for paper + background (Q6 grain pair at the top,
   * Transparent + White arms, then the locked 13-cell grid).
   */
  paperId?: string;
  background?: StudioBackgroundMode;
  grainStrength?: number;
  grainScale?: number;
  paperEmboss?: number;
  onPaperIdChange?: (id: string) => void;
  onBackgroundChange?: (mode: StudioBackgroundMode) => void;
  onGrainStrengthChange?: (value: number) => void;
  onGrainScaleChange?: (scale: number) => void;
  onPaperEmbossChange?: (value: number) => void;
  /**
   * 64-09 (MED-17 / D-06): the paint-layer document's emboss light and its ONE
   * change handler — the same per-document record the paper rides (D-08).
   * Optional so every existing caller keeps compiling; an absent light renders
   * the package default in the Light tab (2026-12-07: its own tab after
   * Brush).
   */
  light?: LightSettings;
  onLightChange?: (patch: Partial<LightSettings>) => void;
  /** 64-18 (CR-02): the release boundary of a light gesture — one call per
   *  gesture, so the Studio records exactly one coalesced ledger entry. */
  onLightCommit?: (patch: Partial<LightSettings>) => void;
  /**
   * quick 261213-tpo (L6): the paint-layer document's Solid Tuning bag and its
   * change/commit handlers — the light trio's twin for the Render tab's
   * Brush & tip rows. Optional so every existing caller keeps compiling; an
   * absent bag renders the package default (exactly the shipped calibration).
   */
  solidTuning?: SolidTuning;
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
}

/** Minimum sidebar section share (%) — every section keeps at least this much
 *  of the flexible height when its neighbors are resized (36.15-12, Gap H-4). */
const MIN_PANE_SPLIT = 15;

/** Default sidebar shares (36.15-13, UAT Gap I-2; trimmed 36.15 Gap J): brush
 *  color 425×0.85=361.25 : tool 213 : scripts/onion/motion 340×0.8=272 — as
 *  ratios of the content height (sidebar height minus the two fixed 32px grab
 *  handles). Proportional shares, not absolute pixels. */
const DEFAULT_SHARE_SUM = 361.25 + 213 + 272;
const DEFAULT_BRUSH_SPLIT = (361.25 / DEFAULT_SHARE_SUM) * 100;
const DEFAULT_TOOL_SPLIT = (213 / DEFAULT_SHARE_SUM) * 100;

/**
 * quick 261207-h1u — the in-flight drag on a tab button. A press records its
 * origin; moving past TAB_DETACH_THRESHOLD_PX detaches that tab's content into
 * the floating sheet and the button leaves its row. Below the threshold the
 * press stays a plain click (we never preventDefault pointerdown).
 */
interface TabDetachDragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly group: RightPanelTabGroup;
  readonly tab: RightPanelTabId;
}

const TOP_PANE_TAB_LABELS: Readonly<
  Record<'color' | 'brush' | 'paper' | 'light', string>
> = Object.freeze({
  color: 'Color',
  // 261028-k03c D2: the Brush tab is back (261027-gh9g had retired it) — the
  // catalog plus the Settings entry point.
  // 261029-hy2: the Settings TAB is retired — its content moved into the
  // floating Settings sheet opened from the top of this tab.
  brush: 'Brush',
  // 64-09 (D-06): the Paper tab carried the light rows as `Paper/Light`;
  // 2026-12-07 the light rows left for their own tab, so the label is `Paper`
  // again.
  paper: 'Paper',
  // 2026-12-07 (artist's ruling, round 3): the light rows' own tab, renamed
  // Render — it now carries the tip-sampler rows beside the emboss light.
  light: 'Render',
});

export function createPhysicsPaintPaneResizeDrag(options: {
  target: HTMLElement;
  pointerId: number;
  resize: (clientY: number) => void;
}): () => void {
  const { target, pointerId, resize } = options;
  let active = true;
  const cleanup = () => {
    if (!active) return;
    active = false;
    target.removeEventListener('pointermove', handleMove);
    target.removeEventListener('pointerup', handleEnd);
    target.removeEventListener('pointercancel', handleEnd);
    target.removeEventListener('lostpointercapture', cleanup);
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  };
  const handleMove = (event: PointerEvent) => {
    if (event.pointerId === pointerId) resize(event.clientY);
  };
  const handleEnd = (event: PointerEvent) => {
    if (event.pointerId === pointerId) cleanup();
  };
  target.addEventListener('pointermove', handleMove);
  target.addEventListener('pointerup', handleEnd);
  target.addEventListener('pointercancel', handleEnd);
  target.addEventListener('lostpointercapture', cleanup);
  return cleanup;
}

// 38-11: the Studio render path mounts this panel through the preact/compat
// memo wrapper in MemoizedPhysicsPaintRightPanel.ts — a startFrame-only
// Studio render feeds referentially stable props (38-11 identity memo in the
// Studio), the default shallow compare returns equal, and Preact skips this
// subtree. Signal-backed controllers (scripts.library/playScript/rotoScript)
// are read internally via .value, so ScriptsPanel signal updates bypass the
// memo and keep flowing.
// 38-11 fix: this module deliberately does NOT import preact/compat (see
// MemoizedPhysicsPaintRightPanel.ts for why). The named export stays the
// directly-callable implementation the palette contract tests invoke.
// 261018-0ox I-10: each tab body lives in its RightPanel*Tab component —
// this shell owns the pane layout, tab row, and tool-pane routing only.
export function PhysicsPaintRightPanel({
  color,
  onBrushSizeChange,
  onion,
  onionDisabled = false,
  engineControlsDisabled = false,
  playWiggle,
  onColorChange,
  onColorCommit,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
  onOnionChange,
  onPlayWiggleChange,
  trackName,
  trackOpacity,
  trackBlendMode,
  onTrackOpacityChange,
  onTrackBlendChange,
  scripts,
  backgroundClipSection,
  audioSectionPorts,
  toolTab: toolTabSignal,
  paperId,
  background,
  grainStrength,
  grainScale,
  paperEmboss,
  onPaperIdChange,
  onBackgroundChange,
  onGrainStrengthChange,
  onGrainScaleChange,
  onPaperEmbossChange,
  light,
  onLightChange,
  onLightCommit,
  solidTuning,
  onSolidTuningChange,
  onSolidTuningCommit,
}: PhysicsPaintRightPanelProps) {
  recordPhysicsPaintPerformanceCounter('render.rightPanelImpl');
  // 261230-7c0: the top-pane Color tab label follows the active colour mode
  // (38-11 signal-bypasses-memo — the render-body reads subscribe the memoized
  // panel to the colour-mode signals). The three passive void reads keep the
  // label subscribed even when the mode helper short-circuits.
  void aquarelleAutoColorEnabled.value;
  void aquarellePhotoRevealEnabled.value;
  void aquarellePhotoSprayEnabled.value;
  const colorModeId = aquarelleAccordionIdForColorMode(aquarelleColorMode());
  const colorModeTabLabel = AUTO_COLOR_SUB_TAB_LABELS[colorModeId];
  // 49-06 (S5): the selected Bg clip id drives the Background-tab exclusivity.
  // The signal read subscribes this memoized panel to selection changes (the
  // 38-11 signal-bypasses-memo pattern) so a rail click flips the section.
  const selectedBackgroundClipId = backgroundClipSection?.selectedBackgroundClipId.value ?? null;
  // 261018-cy1: the top-pane tab list is fixed. The retired top-pane Actions
  // entry is gone (the bottom-pane scripts tab keeps its label). 261028-k03c
  // D2: the Brush tab is BACK after the 261027-gh9g retirement. Engine-1
  // removal leaves Water color as the only module, so there is no mode-derived
  // variant left.
  // 2026-12-07: Light is its own tab, right after Paper; the Memory tab left
  // the panel for the floating Memory sheet opened from the tool rail.
  const topPaneTabs = ['color', 'brush', 'paper', 'light'] as ReadonlyArray<
    'color' | 'brush' | 'paper' | 'light'
  >;
  // quick 261207-h1u (D-h1u-04): the detached tab is MASKED out of its row
  // and the row falls back to its first remaining tab; the STORED selection
  // below is never rewritten by detach, so closing the sheet re-activates the
  // restored tab. 38-11 signal-bypasses-memo: this render-body read
  // subscribes the memoized panel to detach bumps (rare, gesture-driven).
  const detachedTab = detachedRightPanelTab.value;
  const visibleTopPaneTabs = topPaneTabs.filter(
    (tab) => detachedTab === null || detachedTab.group !== 'top' || detachedTab.tab !== tab,
  );
  // A stale tab id can never be selected: the union only holds live tabs, and
  // the tab is component-local state (never persisted) — no migration needed.
  const [topPaneTab, setTopPaneTab] =
    useState<'color' | 'brush' | 'paper' | 'light'>('color');
  const effectiveTopPaneTab: 'color' | 'brush' | 'paper' | 'light' =
    detachedTab !== null && detachedTab.group === 'top' && detachedTab.tab === topPaneTab
      ? visibleTopPaneTabs[0]
      : topPaneTab;
  // Scripts is the FIRST tab of its group and default-open (36.15-11, UAT
  // Gap G-4).
  const [optionsTab, setOptionsTab] = useState<'scripts' | 'onion' | 'motion'>('scripts');
  // quick 261207-h1u (D-h1u-04): same masking law as the other two rows — the
  // detached nav tab's button leaves the row, the row falls back to its first
  // remaining tab, and the STORED optionsTab is never rewritten (clicks keep
  // writing it below).
  const navRowTabs = ['scripts', 'onion', 'motion'] as const;
  const detachedNavTab = detachedTab !== null && detachedTab.group === 'nav' ? detachedTab.tab : null;
  const visibleNavRowTabs = navRowTabs.filter((tab) => tab !== detachedNavTab);
  const effectiveOptionsTab: 'scripts' | 'onion' | 'motion' =
    detachedNavTab !== null && detachedNavTab === optionsTab ? visibleNavRowTabs[0] : optionsTab;
  // 47 UAT: the tool pane's Paint/Track tabs are MANUAL ONLY — tool changes
  // and paint activity never move the tab (an earlier auto-select fought a
  // periodic paint-revision event and reverted the user's choice ~1s later).
  // 49-06 (UAT round 2): the tab signal is Studio-owned so a Paint track
  // selection returns to Track option and a Bg rail selection opens the
  // Background option tab. A selected Bg clip FORCES the Background tab; the
  // Paint/Track tabs stay manual otherwise.
  const toolTab = toolTabSignal?.value ?? 'paint';
  // quick 261207-h1u (D-h1u-04/D-h1u-05): the detached tab is masked out of
  // its row and the row falls back to its first remaining tab; the stored
  // selection is never rewritten. While the conditional Background option tab
  // is detached its button hides (D-h1u-05: it returns at close only while a
  // Bg clip is still selected — that tab's own conditional law).
  const toolRowTabs = ['paint', 'track', 'audio'] as const;
  const detachedToolTab = detachedTab !== null && detachedTab.group === 'tool' ? detachedTab.tab : null;
  const visibleToolRowTabs = toolRowTabs.filter((tab) => tab !== detachedToolTab);
  const detachedBackgroundTab = detachedToolTab === 'background';
  // A selected Bg clip FORCES the Background tab; a stale 'background' tab with
  // no selection (e.g. the clip was deleted) falls back to Track option.
  const toolTabBase = toolTab === 'background' ? 'track' : toolTab;
  const effectiveToolTab = selectedBackgroundClipId
    ? (detachedBackgroundTab ? visibleToolRowTabs[0] : 'background')
    : (detachedToolTab !== null && detachedToolTab === toolTabBase
      ? visibleToolRowTabs[0]
      : toolTabBase);
  const setToolTab = (tab: 'paint' | 'track' | 'background' | 'audio') => {
    if (toolTabSignal) toolTabSignal.value = tab;
  };
  // Clicking a Paint/Track/Audio tab while a Bg clip is selected clears the
  // selection so the click is responsive (the Background tab is forced by the
  // selection).
  const selectToolTab = (tab: 'paint' | 'track' | 'audio') => {
    setToolTab(tab);
    if (backgroundClipSection) backgroundClipSection.selectedBackgroundClipId.value = null;
  };
  // Three resizable sections (36.15-12, UAT Gap H-4; default shares from
  // 36.15-13 Gap I-2, trimmed by Gap J): brush color, tool, and
  // Scripts/Onion/Motion take 361.25:213:272 of the content height by default;
  // the scripts section takes the remaining 100 - brushSplit - toolSplit.
  const [brushSplit, setBrushSplit] = useState(DEFAULT_BRUSH_SPLIT);
  const [toolSplit, setToolSplit] = useState(DEFAULT_TOOL_SPLIT);
  const paneLayoutRef = useRef<HTMLDivElement>(null);
  const activePaneResizeCleanupRef = useRef<(() => void) | null>(null);
  // quick 261207-h1u: the in-flight tab-button drag. Event handlers only —
  // the detach store write happens on the move past the threshold (rule 6).
  const tabDetachDragRef = useRef<TabDetachDragState | null>(null);
  // A detach drag suppresses the click the browser synthesizes on release, so
  // dragging an INACTIVE tab never moves the stored selection (D-h1u-04).
  const suppressTabDetachClickRef = useRef(false);

  const beginTabDetachDrag = (event: PointerEvent, group: RightPanelTabGroup, tab: RightPanelTabId) => {
    if (event.button !== 0) return;
    suppressTabDetachClickRef.current = false;
    tabDetachDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      group,
      tab,
    };
    // No preventDefault: the below-threshold press must still fire the click
    // that switches tabs (D-h1u-01). Capture keeps move/up on this button.
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  };

  const moveTabDetachDrag = (event: PointerEvent) => {
    const drag = tabDetachDragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!exceedsTabDetachThreshold(event.clientX - drag.startX, event.clientY - drag.startY)) return;
    suppressTabDetachClickRef.current = true;
    tabDetachDragRef.current = null;
    detachRightPanelTab({ group: drag.group, tab: drag.tab });
  };

  const endTabDetachDrag = () => {
    tabDetachDragRef.current = null;
  };

  /** The four pointer props every tab button spreads (plus the one-shot click
   *  suppressor that keeps a detach drag from also switching the tab). */
  const tabDetachHandlers = (group: RightPanelTabGroup, tab: RightPanelTabId) => ({
    onPointerDown: (event: PointerEvent) => beginTabDetachDrag(event, group, tab),
    onPointerMove: moveTabDetachDrag,
    onPointerUp: endTabDetachDrag,
    onPointerCancel: endTabDetachDrag,
    onClickCapture: (event: MouseEvent) => {
      if (!suppressTabDetachClickRef.current) return;
      suppressTabDetachClickRef.current = false;
      event.stopPropagation();
      event.preventDefault();
    },
  });

  // Scripts is default-open: run the same project scripts folder scan that
  // clicking the Scripts tab performs (36.15-11, UAT Gap G-4).
  const enterScripts = scripts.library.enterScripts;
  useEffect(() => {
    void enterScripts();
  }, [enterScripts]);

  useEffect(() => () => {
    activePaneResizeCleanupRef.current?.();
    activePaneResizeCleanupRef.current = null;
  }, []);

  const startPaneResize = useCallback((event: PointerEvent, handle: 'brush' | 'tool') => {
    event.preventDefault();
    const layout = paneLayoutRef.current;
    if (!layout) return;
    activePaneResizeCleanupRef.current?.();
    const target = event.currentTarget as HTMLElement;
    const rect = layout.getBoundingClientRect();
    target.setPointerCapture(event.pointerId);
    const startBrush = brushSplit;
    const startTool = toolSplit;

    const resize = (clientY: number) => {
      const split = ((clientY - rect.top) / rect.height) * 100;
      if (handle === 'brush') {
        // Handle 1 resizes its two neighbors (brush/tool); scripts is untouched.
        const total = startBrush + startTool;
        const nextBrush = Math.max(MIN_PANE_SPLIT, Math.min(total - MIN_PANE_SPLIT, split));
        setBrushSplit(nextBrush);
        setToolSplit(total - nextBrush);
      } else {
        // Handle 2 resizes tool/scripts; the brush section is untouched.
        const nextTool = Math.max(MIN_PANE_SPLIT, Math.min(100 - startBrush - MIN_PANE_SPLIT, split - startBrush));
        setToolSplit(nextTool);
      }
    };
    resize(event.clientY);
    const cleanup = createPhysicsPaintPaneResizeDrag({ target, pointerId: event.pointerId, resize });
    activePaneResizeCleanupRef.current = () => {
      cleanup();
      if (activePaneResizeCleanupRef.current) activePaneResizeCleanupRef.current = null;
    };
  }, [brushSplit, toolSplit]);

  return (
    <aside class="physics-paint-right-panel" aria-label="Physics Paint color and tool options">
      <div
        ref={paneLayoutRef}
        class="physics-paint-right-pane-layout"
        style={{ gridTemplateRows: `minmax(0, ${brushSplit}fr) 32px minmax(0, ${toolSplit}fr) 32px minmax(0, ${100 - brushSplit - toolSplit}fr)` }}
      >
        <div class="physics-paint-right-pane physics-paint-right-pane-primary">
          <div class="physics-paint-options-tabs physics-paint-options-tabs-top" role="tablist" aria-label="Top pane panels">
            {visibleTopPaneTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                class={`physics-paint-options-tab physics-paint-tab-top-${tab}${effectiveTopPaneTab === tab ? ' active' : ''}`}
                role="tab"
                aria-selected={effectiveTopPaneTab === tab}
                onClick={() => setTopPaneTab(tab)}
                {...tabDetachHandlers('top', tab)}
              >
                {tab === 'color' ? (
                  <>
                    {colorModeId === 'color' ? (
                      <span
                        class="physics-paint-auto-color-color-dot"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                    ) : colorModeId === 'auto' ? (
                      <Image size={14} color="#f59e0b" aria-hidden="true" />
                    ) : colorModeId === 'reveal' ? (
                      <ImagePlus size={14} color="#38bdf8" aria-hidden="true" />
                    ) : (
                      <SprayCan size={14} color="#a78bfa" aria-hidden="true" />
                    )}
                    {colorModeTabLabel}
                  </>
                ) : (
                  TOP_PANE_TAB_LABELS[tab]
                )}
              </button>
            ))}
          </div>
          <SidebarScrollArea class="physics-paint-right-pane-scroll-area" interactive>
            <div class="physics-paint-right-pane-content">
          <section class="physics-paint-right-section physics-paint-single-tab-section">
          {effectiveTopPaneTab === 'brush' ? (
            // 261028-k03d: the Brush tab is the catalog + top-bar response
            // only. Lift controls live in the top bar; the response
            // multipliers live in Settings — no control has two homes.
            <div class="physics-paint-options-tab-panel physics-paint-options-tab-panel-flat physics-paint-options-tab-panel-brush" role="tabpanel" aria-label="Brush">
              <RightPanelBrushTab />
            </div>
          ) : effectiveTopPaneTab === 'paper' ? (
            <div class="physics-paint-options-tab-panel physics-paint-options-tab-panel-flat" role="tabpanel" aria-label="Paper">
              <RightPanelPaperTab
                paperId={paperId}
                background={background}
                grainStrength={grainStrength}
                grainScale={grainScale}
                paperEmboss={paperEmboss}
                onPaperIdChange={onPaperIdChange}
                onBackgroundChange={onBackgroundChange}
                onGrainStrengthChange={onGrainStrengthChange}
                onGrainScaleChange={onGrainScaleChange}
                onPaperEmbossChange={onPaperEmbossChange}
                disabled={engineControlsDisabled}
              />
            </div>
          ) : effectiveTopPaneTab === 'light' ? (
            // 2026-12-07 (artist's ruling, round 2): the three emboss-light
            // rows get their OWN tab, right after Paper.
            <div class="physics-paint-options-tab-panel physics-paint-options-tab-panel-flat" role="tabpanel" aria-label="Light">
              <RightPanelLightTab
                light={light}
                onLightChange={onLightChange}
                onLightCommit={onLightCommit}
                solidTuning={solidTuning}
                onSolidTuningChange={onSolidTuningChange}
                onSolidTuningCommit={onSolidTuningCommit}
                disabled={engineControlsDisabled}
              />
            </div>
          ) : (
          <div class="physics-paint-options-tab-panel physics-paint-single-tab-panel">
            <RightPanelColorModesTab
              color={color}
              opacity={aquarelleParams.value.load}
              disabled={engineControlsDisabled}
              onColorChange={onColorChange}
              onColorCommit={onColorCommit}
              photoSourceAvailable={photoSourceAvailable}
              photoRevealFollowOpacity={photoRevealFollowOpacity}
            />
          </div>
          )}
          </section>
            </div>
          </SidebarScrollArea>
        </div>

        <div
          class="physics-paint-right-pane-resizer"
          role="separator"
          aria-label="Resize brush color and tool sections"
          aria-orientation="horizontal"
          aria-valuemin={15}
          aria-valuemax={Math.round(brushSplit + toolSplit - MIN_PANE_SPLIT)}
          aria-valuenow={Math.round(brushSplit)}
          tabIndex={0}
          onPointerDown={(event) => startPaneResize(event as unknown as PointerEvent, 'brush')}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            const delta = event.key === 'ArrowDown' ? 5 : -5;
            const total = brushSplit + toolSplit;
            const nextBrush = Math.max(MIN_PANE_SPLIT, Math.min(total - MIN_PANE_SPLIT, brushSplit + delta));
            setBrushSplit(nextBrush);
            setToolSplit(total - nextBrush);
          }}
        >
          <GripHorizontal aria-hidden="true" size={18} strokeWidth={1.8} />
        </div>

        <div class="physics-paint-right-pane physics-paint-right-pane-tools">
          <div class="physics-paint-options-tabs physics-paint-options-tabs-tool" role="tablist" aria-label="Physics Paint tool option panels">
          {/* quick 261207-h1u: a detached tab's button leaves its row (the row
              computes its fallback above); drag-detach uses the same spread as
              the top row. */}
          {detachedToolTab !== 'paint' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-paint-option${effectiveToolTab === 'paint' ? ' active' : ''}`}
            role="tab"
            aria-selected={effectiveToolTab === 'paint'}
            onClick={() => selectToolTab('paint')}
            {...tabDetachHandlers('tool', 'paint')}
          >
            Paint
          </button>
          ) : null}
          {detachedToolTab !== 'track' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-track-option${effectiveToolTab === 'track' ? ' active' : ''}`}
            role="tab"
            aria-selected={effectiveToolTab === 'track'}
            onClick={() => selectToolTab('track')}
            {...tabDetachHandlers('tool', 'track')}
          >
            Track
          </button>
          ) : null}
          {/* 261008-ryq: the Audio tab lists every placed clip (the list moved
              out of the Document sound modal). Manual like Paint/Track — it
              clears a selected Bg clip on click. */}
          {detachedToolTab !== 'audio' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-audio-option${effectiveToolTab === 'audio' ? ' active' : ''}`}
            role="tab"
            aria-selected={effectiveToolTab === 'audio'}
            onClick={() => selectToolTab('audio')}
            {...tabDetachHandlers('tool', 'audio')}
          >
            Audio
          </button>
          ) : null}
          {/* 49-06 (UAT round 2): the Background option tab is a THIRD tab shown
              only while a Bg clip is selected — it never replaces Track option.
              A selected clip forces it active; selecting a Paint track (or
              clicking Paint/Track) clears the selection and returns to Track.
              quick 261207-h1u D-h1u-05: while detached the button hides; it
              returns at close only if a Bg clip is still selected. */}
          {selectedBackgroundClipId && !detachedBackgroundTab ? (
            <button
              type="button"
              class="physics-paint-options-tab physics-paint-tab-background-option active"
              role="tab"
              aria-selected
              onClick={() => setToolTab('background')}
              {...tabDetachHandlers('tool', 'background')}
            >
              Background option
            </button>
          ) : null}
      </div>
          <SidebarScrollArea class="physics-paint-right-pane-scroll-area" interactive>
            <div class="physics-paint-right-pane-content">
      <section class="physics-paint-right-section physics-paint-options-tabs-section">
        {effectiveToolTab === 'paint' ? (
          <div class="physics-paint-options-tab-panel physics-paint-options-tab-panel-tool" role="tabpanel" aria-label="Paint options">
            {/* 261018-f15 C2: the Brush size pair is a second home over the
                SAME handler the top bar uses (write-through, never a second
                setter). 2026-11-27 (artist's live ruling): it rides INSIDE the
                module mount so the tab order reads Reset → Medium dropdown →
                Brush size → Grain → the parameter groups. */}
            {/* 56-02 (D-05) / 261017-w4x I-05 (Q3): MODULE-ONLY block — Water
                color is the only module left after engine-1 removal. The shared
                Opacity option-group left with I-05. */}
            <WatercolorModuleSection
              leading={[
                // quick 261116-inu / Task 8: the SAME px mapping as the top
                // bar — one handler, one law, no second size state.
                {
                  id: 'paint-tab-brush-size',
                  label: 'Brush size',
                  value: aquarellePaintSizePx(),
                  min: PAINT_SIZE_MIN_PX,
                  max: PAINT_SIZE_MAX_PX,
                  step: 1,
                  ariaLabel: 'Brush size',
                  onChange: (value: number) => onBrushSizeChange(aquarellePaintCanonicalFromPx(value)),
                  onCommit: (value: number) => {
                    void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value));
                  },
                },
                // quick 261231-lng: the top-bar Max size reach (the eight Medium
                // surface responses, brush tool) mirrors as the second top-rack
                // descriptor — same tuning writers, same surface gate.
                ...(surfaceBrushContextFor(aquarelleActiveTool.value, aquarelleSelectedTipId.value)
                  ? [
                      {
                        id: 'paint-tab-max-size',
                        label: 'Max size',
                        value: (solidTuning ?? DEFAULT_SOLID_TUNING).pressureSize,
                        min: SOLID_TUNING_BANDS.pressureSize.min,
                        max: SOLID_TUNING_BANDS.pressureSize.max,
                        step: SOLID_TUNING_BANDS.pressureSize.step,
                        precision: SOLID_TUNING_BANDS.pressureSize.precision,
                        ariaLabel: 'Max size',
                        onChange: (value: number) => onSolidTuningChange?.({ pressureSize: value }),
                        onCommit: (value: number) => onSolidTuningCommit?.({ pressureSize: value }),
                      },
                    ]
                  : []),
              ]}
            >
              <div class="paint-tab-size-opacity" data-paint-tab-size-opacity style={{ display: 'flex', flexDirection: 'column', gap: '11px', paddingBottom: '8px' }}>
                {/* quick 261213-tpo rev 5 (artist's UI ruling): the tip-spacing
                    MODE switch opens the Paint tab — Projection | Brush |
                    Spray (Brush = the default), the Spray arm revealing a
                    pitch slider capped at the working canvas extent.
                    quick 261225-hvk: the Blender is brush-carried — it has no
                    tip-spacing mode, so the row hides for it. */}
                {aquarelleActiveTool.value !== 'blender' ? (
                  <TipOffsetRow />
                ) : null}
              </div>
            </WatercolorModuleSection>
          </div>
        ) : effectiveToolTab === 'background' ? (
          // 49-06 (S5): a selected Bg clip shows the Background Clip properties
          // section in its OWN tab. Keyed by clip id so a selection change
          // remounts the section with fresh draft state (no effect-driven sync).
          <PhysicsPaintBackgroundClipSection key={selectedBackgroundClipId} {...backgroundClipSection!} />
        ) : effectiveToolTab === 'audio' ? (
          // 261008-ryq: explicit arm BEFORE the track fallback so the Audio tab
          // can never fall through to Track (T-261008-RYQ-04).
          audioSectionPorts ? <PhysicsPaintAudioListSection ports={audioSectionPorts} /> : null
        ) : (
          <RightPanelTrackTab
            trackName={trackName}
            trackOpacity={trackOpacity}
            trackBlendMode={trackBlendMode}
            onTrackOpacityChange={onTrackOpacityChange}
            onTrackBlendChange={onTrackBlendChange}
          />
        )}
          </section>
            </div>
          </SidebarScrollArea>
        </div>

        <div
          class="physics-paint-right-pane-resizer"
          role="separator"
          aria-label="Resize tool and scripts sections"
          aria-orientation="horizontal"
          aria-valuemin={15}
          aria-valuemax={Math.round(100 - brushSplit - MIN_PANE_SPLIT)}
          aria-valuenow={Math.round(toolSplit)}
          tabIndex={0}
          onPointerDown={(event) => startPaneResize(event as unknown as PointerEvent, 'tool')}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            const delta = event.key === 'ArrowDown' ? 5 : -5;
            setToolSplit(Math.max(MIN_PANE_SPLIT, Math.min(100 - brushSplit - MIN_PANE_SPLIT, toolSplit + delta)));
          }}
        >
          <GripHorizontal aria-hidden="true" size={18} strokeWidth={1.8} />
        </div>

        <div class="physics-paint-right-pane physics-paint-right-pane-secondary">
          <div class="physics-paint-options-tabs physics-paint-options-tabs-navigation" role="tablist" aria-label="Physics Paint option panels">
          {detachedNavTab !== 'scripts' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-scripts ${effectiveOptionsTab === 'scripts' ? 'active' : ''}`}
            role="tab"
            aria-selected={effectiveOptionsTab === 'scripts'}
            onClick={() => { setOptionsTab('scripts'); void scripts.library.enterScripts(); }}
            {...tabDetachHandlers('nav', 'scripts')}
          >Scripts</button>
          ) : null}
          {detachedNavTab !== 'onion' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-onion ${effectiveOptionsTab === 'onion' ? 'active' : ''}`}
            role="tab"
            aria-selected={effectiveOptionsTab === 'onion'}
            onClick={() => setOptionsTab('onion')}
            {...tabDetachHandlers('nav', 'onion')}
          >
            Onion
          </button>
          ) : null}
          {detachedNavTab !== 'motion' ? (
          <button
            type="button"
            class={`physics-paint-options-tab physics-paint-tab-motion ${effectiveOptionsTab === 'motion' ? 'active' : ''}`}
            role="tab"
            aria-selected={effectiveOptionsTab === 'motion'}
            onClick={() => setOptionsTab('motion')}
            {...tabDetachHandlers('nav', 'motion')}
          >
            Motion
          </button>
          ) : null}
      </div>
          {effectiveOptionsTab === 'scripts' ? (
            <PhysicsPaintScriptsPanel {...scripts} />
          ) : (
          <SidebarScrollArea class="physics-paint-right-pane-scroll-area" interactive>
            <div class="physics-paint-right-pane-content">
      <section class="physics-paint-right-section physics-paint-options-tabs-section">
        {effectiveOptionsTab === 'onion' ? (
          <RightPanelOnionTab
            onion={onion}
            onionDisabled={onionDisabled}
            onOnionChange={onOnionChange}
          />
        ) : effectiveOptionsTab === 'motion' ? (
          <RightPanelMotionTab
            playWiggle={playWiggle}
            onPlayWiggleChange={onPlayWiggleChange}
          />
        ) : null}
          </section>
            </div>
          </SidebarScrollArea>
          )}
        </div>
      </div>
    </aside>
  );
}
