import type { TargetedMouseEvent } from 'preact';
import type { ReadonlySignal } from '@preact/signals';
import {
  BRUSH_PRESETS,
  DEFAULT_MEDIUM_ID,
  DEFAULT_SOLID_TUNING,
  SURFACE_BRISTLE_RESPONSE_IDS,
  SOLID_TUNING_BANDS,
} from '@efxlab/efx-watercolor';
import type { SolidTuning } from '@efxlab/efx-watercolor';
import { ChevronDown, Eraser, Grid2x2, Paintbrush, RefreshCcwDot, Wind } from 'lucide-preact';
import { SliderStepper, type SliderDualBandProps } from '../../shared/SliderStepper';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import undoIcon from '../../../assets/physics-paint-ui/icons/MaterialSymbolsUndo.svg';
import type { PaintHistoryAvailability } from '../types/paintCore';
import {
  aquarelleActiveTool,
  aquarelleBrushMenuOpen,
  aquarelleBrushSizeBand,
  aquarelleLiftSize,
  aquarelleLiftTipId,
  aquarellePaintCanonicalFromPx,
  aquarellePaintSizePx,
  aquarelleParams,
  aquarelleRecordClock,
  aquarelleScriptRecordingEnabled,
  aquarelleSelectedMediumId,
  aquarelleSelectedTipId,
  aquarelleTextureMenuOpen,
  emitAquarelleDry,
  setAquarelleBrushMenuOpen,
  setAquarelleBrushSizeBand,
  setAquarelleLiftSize,
  setAquarelleParam,
  setAquarelleScriptRecordingEnabled,
  setAquarelleTextureMenuOpen,
} from './aquarelleRecordState';
import { PAINT_SIZE_MAX_PX, PAINT_SIZE_MIN_PX } from '../engine/aquarelleBrushSize';
import { WatercolorBrushThumb } from './WatercolorBrushLibrary';
import {
  aquarelleSelectMode,
  aquarelleStrokeTypeFilter,
  setAquarelleSelectMode,
} from './aquarelleStrokeSelection';
import { commitAquarelleSelectionParam } from './aquarellePaintControls';
import { isAquarelleParamRowVisible } from './aquarelleParamVisibility';

/**
 * 261017-vcn I-04 remainder: the top bar keeps status pill + brush trigger +
 * Brush size in one row. Background / Grain strength / Grain scale rows and
 * those props left for the Paper tab (PaperPicker) — one home for paper +
 * background.
 *
 * 2026-11-27 (artist's live ruling): the top bar mirrors the Paint panel's
 * row law instead of a hand-rolled list. Blend, Opacity, Feather noise and
 * Emboss render for the Medium (acrylic) context; Pigment is the Watercolor
 * context's knob, and the watercolor-only Edges / Grain knobs disappear with
 * their panel rows instead of staying as dead controls.
 *
 * 261018-f15 C1: Water / Edges / Grain follow the primary control in Water
 * color mode and write setAquarelleParam('water' | 'edge' | 'granulation') —
 * the same seam the Paint-tab globals use.
 *
 * 261018-gqo move 5: Engine ready is pinned left alone; the settings controls
 * (Brush size + Blend/Opacity + Water/Edges/Grain) form ONE group.
 *
 * 261027-gh9g: the module switcher left the Studio top bar entirely. The
 * active brush's larger painted thumbnail + name seat in the LEFT cluster
 * after the Engine ready pill and open the brush dropdown. Water / Edges /
 * Grain are the optional watercolor knobs and hide as the settings area
 * narrows (container queries in physicsPaintStudio.css).
 *
 * 261029-hy2: the settings group is pinned to the RIGHT edge at every width,
 * and it renders ONLY for the tools that own settings — Brush (Brush size +
 * Blend + Opacity + Water + Edges + Grain) and Eraser (Size + Eraser
 * strength + Edit). Water and Pen remove the whole cluster from the DOM. The
 * left slot is ONE tool pill for both tools: tool icon + painted thumb + name
 * + chevron.
 *
 * 261027-k6j — the Script switch sits beside the tool pill and gates stroke
 * recording only.
 */
export interface PhysicsPaintTopBarProps {
  /**
   * 261027-klx: kept on the props contract (the Studio's top-bar memo writes
   * them and the paper single-home pin names them) but never read — Water
   * color is the only module, so the live size/load always come from the
   * aquarelle signal below.
   */
  brushSize: number;
  opacity: number;
  ready: boolean;
  disabled?: boolean;
  onBrushSizeChange: (value: number) => void;
  /**
   * 261029-eur: the frame-scoped "is there anything to select" gate — the
   * same signal the rail's Select toggle reads. The Edit switch is disabled
   * without it; the leaf subscribes, never the Studio body.
   */
  moveAvailable: ReadonlySignal<boolean>;
  /**
   * quick-261112: Undo/Redo moved up from the left rail. The availability
   * signal is read in a narrow child subscriber (38-11 idiom), never in this
   * bar's render body.
   *
   * 261130-gto: the bar no longer renders the action quartet — the canvas
   * action stack (PhysicsPaintCanvasActionStack, mounted by the Studio view)
   * consumes these five through the same topBar bundle. Kept on the props
   * contract, never read here (the brushSize/opacity precedent).
   */
  historyAvailability: ReadonlySignal<PaintHistoryAvailability>;
  onUndo: () => void;
  onRedo: () => void;
  /** quick-261112: re-render moved up from the left rail — frame-scoped
   *  availability, read in the button leaf. 261130-gto: mounted by the
   *  canvas action stack, threaded through this contract. */
  rebakeAvailable: ReadonlySignal<boolean>;
  onRebakeScript: () => void;
  /**
   * quick 261221-lqu: the Solid tuning bag threaded to the top bar (the same
   * trio the right panel carries). The dual-band Pressure band reads it and
   * writes through the tuning writer pair.
   */
  solidTuning?: SolidTuning;
  /** quick 261221-lqu: the tuning writer, per-move half (partial tuning patch). */
  onSolidTuningChange?: (patch: Partial<SolidTuning>) => void;
  /** quick 261221-lqu: the tuning writer, release half (partial tuning patch). */
  onSolidTuningCommit?: (patch: Partial<SolidTuning>) => void;
}

/**
 * 261027-gh9g / 261029-hy2: the top bar's ONE tool pill — the retired module
 * switcher's slot. A leading tool icon (Paintbrush / Eraser), the tool's
 * painted thumbnail and name, and a chevron open that tool's dropdown. The
 * thumb is deliberately larger than the old switcher segment so the live tip
 * reads at a glance. `disabled` mirrors the bar's lock (the retired
 * LiftShapePicker carried the same contract — dropping it would silently
 * un-disable the eraser pill while the Studio is busy).
 */
export function TopBarBrushTrigger(props: {
  tool: 'brush' | 'lift';
  presetId: string | null;
  open: boolean;
  onToggle: (event: TargetedMouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  testId?: string;
}) {
  const preset = props.presetId
    ? BRUSH_PRESETS.find((candidate) => candidate.id === props.presetId)
    : undefined;
  const isLift = props.tool === 'lift';
  const Icon = isLift ? Eraser : Paintbrush;
  const title = isLift ? 'Choose an eraser shape' : 'Choose a brush';
  const name = preset?.name ?? (isLift ? 'Filbert' : 'Brushes');
  return (
    <button
      type="button"
      class={`physics-paint-brush-trigger${props.open ? ' open' : ''}`}
      data-watercolor-brush-trigger
      data-testid={props.testId}
      aria-haspopup="menu"
      aria-expanded={props.open}
      title={title}
      aria-label={preset ? `${isLift ? 'Eraser' : 'Brush'} — ${preset.name}` : title}
      disabled={props.disabled}
      onClick={props.onToggle}
    >
      <Icon size={15} class="physics-paint-brush-trigger-icon" aria-hidden="true" />
      {preset ? (
        <WatercolorBrushThumb
          presetId={preset.id}
          class="physics-paint-brush-trigger-thumb"
        />
      ) : <span class="physics-paint-brush-trigger-thumb is-empty" aria-hidden="true" />}
      <span class="physics-paint-brush-trigger-name">{name}</span>
      <ChevronDown size={13} class="physics-paint-brush-trigger-chevron" aria-hidden="true" />
    </button>
  );
}

/**
 * quick 261116-gcn: the SECOND trigger inside the brush pill — the Textures
 * axis. It carries no preset/thumb (textures are picked in the popover), so it
 * is the tool pill's icon + name + chevron only. It renders for both tools:
 * an eraser pick never reads a texture, but the selection persists for the
 * brush, and the pill's lock is the bar's `disabled` prop alone.
 */
export function TopBarTextureTrigger(props: {
  open: boolean;
  onToggle: (event: TargetedMouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      class="physics-paint-brush-trigger physics-paint-texture-trigger"
      data-watercolor-texture-trigger
      data-testid="physics-texture-trigger"
      aria-haspopup="menu"
      aria-expanded={props.open}
      title="Choose a tip"
      aria-label="Tips"
      disabled={props.disabled}
      onClick={props.onToggle}
    >
      <Grid2x2 size={15} class="physics-paint-brush-trigger-icon" aria-hidden="true" />
      <span class="physics-paint-brush-trigger-name">Tips</span>
      <ChevronDown size={13} class="physics-paint-brush-trigger-chevron" aria-hidden="true" />
    </button>
  );
}

/**
 * 261027-k6j: the session recording switch. On (default) records finished
 * watercolor strokes into the current key's script; Off paints pixels without
 * writing any script entry. 261116: a pulse dot + STATE label ("Script" /
 * "Pixel") replaces the checkbox — the dot's fill and the label's text both
 * name what is active, instead of labelling the setting. A native button:
 * Enter/Space work for free. Never disabled — recording mode is orthogonal to
 * mutation/apply locks.
 */
export function ScriptRecordingSwitch() {
  // Narrow read (same idiom as aquarelleParams.value): only this control
  // re-renders when the session flag flips.
  const enabled = aquarelleScriptRecordingEnabled.value;
  return (
    <button
      type="button"
      class={`physics-paint-script-dot${enabled ? ' is-on' : ''}`}
      role="switch"
      aria-checked={enabled ? 'true' : 'false'}
      aria-label="Script recording"
      data-testid="physics-script-mode"
      title={enabled
        ? "Script mode — each stroke is recorded into this key's script (re-render, select, library). Click to paint pixels only."
        : 'Pixel mode — raster strokes, no re-render, no select. Click to record strokes again.'}
      onClick={() => setAquarelleScriptRecordingEnabled(!aquarelleScriptRecordingEnabled.peek())}
    >
      <span class="physics-paint-script-dot-mark" aria-hidden="true" />
      {/* The hover label previews what a click switches to; the idle label
          keeps naming the active mode. aria-label carries the accessible name. */}
      <span class="physics-paint-script-dot-label">
        <span class="physics-paint-script-dot-label-idle">{enabled ? 'Script' : 'Pixel'}</span>
        <span class="physics-paint-script-dot-label-hover" aria-hidden="true">
          {enabled ? 'Pixel' : 'Script'}
        </span>
      </span>
    </button>
  );
}

/**
 * 261029-eur: the Eraser tool's "Edit" switch — the one control that enters
 * and leaves the lift-only editing surface. It replaces the retired one-shot
 * "Select lifts" button in place and shares the Script switch's markup/CSS.
 *
 * ON is DERIVED (`select mode AND filter === 'lift'`), never mirrored in a
 * second boolean: flipping the dialog filter to All/Paint turns it off for
 * free. Both signals are read in THIS leaf — never the Studio body.
 */
export function LiftEditSwitch(props: {
  disabled?: boolean;
  moveAvailable: ReadonlySignal<boolean>;
}) {
  const selectMode = aquarelleSelectMode.value;
  const filter = aquarelleStrokeTypeFilter.value;
  const active = selectMode && filter === 'lift';
  const unavailable = props.disabled === true || !props.moveAvailable.value;
  return (
    <button
      type="button"
      class={`physics-paint-script-switch${active ? ' is-on' : ''}`}
      role="switch"
      aria-checked={active ? 'true' : 'false'}
      data-testid="physics-lift-edit"
      disabled={unavailable}
      title={active
        ? 'Edit on — only Eraser strokes can be selected; turn off to paint again'
        : 'Edit — select and edit the Eraser strokes on this frame'}
      onClick={() => setAquarelleSelectMode(!active, 'lift')}
    >
      <span class="physics-paint-script-switch-track" aria-hidden="true">
        <span class="physics-paint-script-switch-knob" />
      </span>
      <span class="physics-paint-script-switch-label">Edit</span>
    </button>
  );
}

function clampTopBarValue(value: unknown, min: number, max: number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.max(min, Math.min(max, Math.trunc(numeric)));
}

function TopBarSlider(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  class?: string;
  ariaLabel?: string;
  dualBand?: SliderDualBandProps;
}) {
  const updateValue = (value: unknown) => props.onChange(clampTopBarValue(value, props.min, props.max));
  // quick 261111-ucf: the release boundary clamps through the same law as the
  // continuous path; an absent prop stays absent (no empty commit callback).
  const updateCommit = props.onCommit === undefined ? undefined : (value: unknown) => props.onCommit!(clampTopBarValue(value, props.min, props.max));
  const cls = `physics-paint-topbar-control physics-paint-topbar-slider${props.class ? ` ${props.class}` : ''}`;
  return (
    <div class={cls}>
       <SliderStepper theme="led-ladder"
        id={props.id}
        label={props.label}
        value={props.value}
        onChange={(value) => updateValue(value)}
        onCommit={updateCommit}
        step={1}
        min={props.min}
        max={props.max}
        disabled={props.disabled}
        ariaLabel={props.ariaLabel ?? props.label}
        {...(props.dualBand ? { dualBand: props.dualBand } : {})}
      />
    </div>
  );
}

/**
 * quick-261112: re-render moved from the left rail into the centered action
 * cluster (before Undo). The frame-scoped availability is read in this leaf.
 */
export function TopBarRebakeButton({
  disabled,
  rebakeAvailable,
  onRebakeScript,
}: {
  disabled: boolean;
  rebakeAvailable: ReadonlySignal<boolean>;
  onRebakeScript: () => void;
}) {
  const available = rebakeAvailable.value;
  const railDisabled = disabled;
  return (
    <button
      type="button"
      class="physics-paint-icon-button"
      data-testid="aquarelle-rebake-script"
      disabled={railDisabled || !available}
      title={available
        ? 'Re-render this frame from its script (Shift+R)'
        : 'Re-render (Shift+R) — this frame has no paint script'}
      aria-label="Re-render from script"
      onClick={onRebakeScript}
    >
      <RefreshCcwDot size={16} />
    </button>
  );
}

/**
 * quick-261112: the Flash-dry action moved from the left rail to the head of
 * the top-bar settings cluster, before the sliders.
 */
export function TopBarDryButton({ disabled }: { disabled: boolean }) {
  const railDisabled = disabled;
  return (
    <button
      type="button"
      class="physics-paint-icon-button"
      data-testid="aquarelle-dry"
      disabled={railDisabled}
      title="Flash-dry the sheet (F). Recorded in the script."
      aria-label="Dry"
      onClick={() => emitAquarelleDry(aquarelleRecordClock())}
    >
      <Wind size={16} />
    </button>
  );
}

const TOP_BAR_HISTORY_ITEMS = Object.freeze([
  { id: 'undo' as const, label: 'Undo', icon: undoIcon },
  { id: 'redo' as const, label: 'Redo', icon: undoIcon },
]);

/**
 * 261130-gto: Undo | Redo as ONE segmented group — the shipped seam contract
 * (261127), now mounted vertically by the canvas action stack. Extracted from
 * the bar shell unchanged; the leaf keeps its narrow availability read.
 */
export function PhysicsPaintHistoryGroup({
  historyAvailability,
  disabled,
  onUndo,
  onRedo,
}: {
  historyAvailability: ReadonlySignal<PaintHistoryAvailability>;
  disabled: boolean;
  onUndo: () => void;
  onRedo: () => void;
}) {
  return (
    <div class="physics-paint-history-group" data-testid="physics-history-group">
      <PhysicsPaintHistoryActionButton
        item={TOP_BAR_HISTORY_ITEMS[0]}
        historyAvailability={historyAvailability}
        disabled={disabled}
        onAction={onUndo}
      />
      <PhysicsPaintHistoryActionButton
        item={TOP_BAR_HISTORY_ITEMS[1]}
        historyAvailability={historyAvailability}
        disabled={disabled}
        onAction={onRedo}
      />
    </div>
  );
}

export function PhysicsPaintHistoryActionButton({
  item,
  historyAvailability,
  disabled,
  onAction,
}: {
  item: (typeof TOP_BAR_HISTORY_ITEMS)[number];
  historyAvailability: ReadonlySignal<PaintHistoryAvailability>;
  disabled: boolean;
  onAction: () => void;
}) {
  // 260815-bmg: count-free — the disable rides the availability counts, never
  // a rendered badge. Narrow read so history ticks skip the bar shell.
  const availability = historyAvailability?.value;
  const count = item.id === 'undo' ? availability?.undo ?? 0 : availability?.redo ?? 0;
  return (
    <button
      type="button"
      class="physics-paint-icon-button"
      disabled={disabled || count === 0}
      title={item.label}
      aria-label={item.label}
      onClick={onAction}
    >
      <img src={item.icon} alt="" aria-hidden="true" style={item.id === 'redo' ? { transform: 'scaleX(-1)' } : undefined} />
    </button>
  );
}

export function PhysicsPaintTopBar({
  ready,
  disabled = false,
  onBrushSizeChange,
  moveAvailable,
  solidTuning,
  onSolidTuningChange,
  onSolidTuningCommit,
}: PhysicsPaintTopBarProps) {
  recordPhysicsPaintPerformanceCounter('render.topBar');
  // Narrow signal reads: picking a brush or opening the dropdown re-renders
  // only this bar.
  const selectedTipId = aquarelleSelectedTipId.value;
  // quick 261124-iq9: the selected medium decides whether the Water slider
  // belongs in the settings cluster. The gate reads the Paint panel's OWN row
  // law (`isAquarelleParamRowVisible`), never a hand-rolled medium comparison,
  // so the bar and the panel cannot disagree.
  const selectedMediumId = aquarelleSelectedMediumId.value;
  // 261029-hy2: the Eraser pill shows its own shape selection (same Filbert
  // fallback the retired native picker used).
  const liftTipId = aquarelleLiftTipId.value ?? 'filbert';
  const brushMenuOpen = aquarelleBrushMenuOpen.value;
  // quick 261116-gcn: the second popover's open state (narrow read — the bar
  // never reads the texture anchor or the modal flag).
  const textureMenuOpen = aquarelleTextureMenuOpen.value;
  // The tool is captured when the pill opens its dropdown, so the popover
  // always shows the content of the tool that was clicked.
  const toggleBrushMenu = (tool: 'brush' | 'lift') => (event: TargetedMouseEvent<HTMLButtonElement>) => {
    // quick 261116-gcn: the two popovers are mutually exclusive — opening one
    // closes the other (compare-then-write closes, event handler only).
    if (textureMenuOpen) setAquarelleTextureMenuOpen(false);
    if (brushMenuOpen) {
      setAquarelleBrushMenuOpen(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setAquarelleBrushMenuOpen(true, { left: rect.left, top: rect.bottom + 6 }, tool);
  };
  const toggleTextureMenu = (event: TargetedMouseEvent<HTMLButtonElement>) => {
    if (brushMenuOpen) setAquarelleBrushMenuOpen(false);
    if (textureMenuOpen) {
      setAquarelleTextureMenuOpen(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setAquarelleTextureMenuOpen(true, { left: rect.left, top: rect.bottom + 6 });
  };
  // quick 261116-inu / Task 8: the Brush size control is PIXEL-true — the
  // value is the footprint the engine paints at full pressure, derived from the
  // paint canonical through the ONE px law (never stored). The lift cluster
  // shows its OWN canonical in the retired 1..80 unit; the two never cross.
  const liveBrushSizePx = aquarellePaintSizePx();
  const liveLiftSize = aquarelleLiftSize.value;
  // 261028-k03b / 261029-eur: the Eraser tool owns the primary cluster — Size
  // + Eraser strength + the Edit switch. The brush knobs (pickup/opacity/
  // water/edges/grain) do not describe an eraser stroke.
  const activeTool = aquarelleActiveTool.value;
  // quick 261221-lqu (direct-drag revision, artist ruling 2026-12-21): the
  // dual-band Brush size control serves the eight Medium surface responses
  // (SURFACE_BRISTLE_RESPONSE_IDS — the set the Pressure size law serves);
  // Pen 1B and Watercolor keep the plain 1..512 px control.
  const solidTuningValue = solidTuning ?? DEFAULT_SOLID_TUNING;
  const pressureSizeBand = SOLID_TUNING_BANDS.pressureSize;
  const brushSizeBand = aquarelleBrushSizeBand.value;
  const surfaceBrushContext = activeTool === 'brush' && selectedTipId !== null && SURFACE_BRISTLE_RESPONSE_IDS.has(selectedTipId);
  const pressureBandActive = surfaceBrushContext && brushSizeBand === 'pressure';
  const liftStrength = aquarelleParams.value.lift;
  // 261029-hy2 / quick 261202-m70: the paint tools (Brush, quick 261121-mtu's
  // Watercolor and Water) and the Eraser own top-bar settings. A tool that
  // does not own the cluster REMOVES it from the DOM (not merely disable it) —
  // an empty flex: 1 1 auto box would still eat the bar's remaining width.
  // 'watercolor' is a paint tool with the brush family: without it the Size
  // slider would vanish while painting watercolor. Water now owns the bar
  // (Size, Flow, Bleed, Edges); its size slider is the Water-150 default
  // writer. quick 261225-hvk: the Blender owns the bar with Brush size, Blend
  // strength and Dilution — its pair comes through the shared row law below.
  const toolOwnsSettings =
    activeTool === 'brush' ||
    activeTool === 'watercolor' ||
    activeTool === 'water' ||
    activeTool === 'blender' ||
    activeTool === 'lift';
  // 2026-11-27 (artist's live ruling): EVERY top-bar paint knob is gated by
  // the SAME row law the Paint panel renders, so a row the panel hides can
  // never keep a dead top-bar slider alive. For the Medium (acrylic) context
  // that means Water, Edges, Pigment and Grain leave the bar, while Blend,
  // Opacity, Feather noise and Emboss render. Pigment is the Watercolor
  // context's knob — Emboss belongs to the Medium context.
  // quick 261202-m70: the Water tool's cluster is exactly Brush size, Flow,
  // Bleed, Edges. Flow and Bleed stay on the shared row law; the Water slider
  // is explicitly suppressed for the Water tool (that row is Paint-tab-only).
  const waterToolActive = activeTool === 'water';
  const waterRowVisible =
    !waterToolActive && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'water');
  const flowRowVisible =
    waterToolActive && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'flow');
  const bleedRowVisible =
    waterToolActive && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'bleed');
  const pickupRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'pickup');
  const opacityRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'edgeFade');
  const featherNoiseRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'featherNoise');
  // quick 261226-qeu: the Relief rows are Paint-tab-only for Blend — its top
  // bar stays exactly Brush size, Blend strength and Dilution.
  const embossRowVisible =
    activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'emboss');
  // 261225-gdd follow-up (artist): the Paint tab's two Relief thickness rows
  // mirror beside Emboss in the bar — same shared row law (Medium / acrylic
  // only), same 0..100 canonical keys.
  const reliefEdgeRowVisible =
    activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefEdge');
  const reliefPressureRowVisible =
    activeTool !== 'blender' && isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefPressure');
  // quick 261225-hvk: the Blender's fixed pair — Blend strength and Dilution —
  // mirrors the Paint tab through the same row law (true for the blender
  // context alone, so every other tool's bar stays byte-identical).
  const blendStrengthRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendStrength');
  const dilutionRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'dilution');
  const pigmentRowVisible =
    isAquarelleParamRowVisible(activeTool, selectedMediumId, 'load') &&
    (selectedMediumId ?? DEFAULT_MEDIUM_ID) === 'watercolor';
  const edgesRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'edge');

  return (
    <header class="physics-paint-topbar" aria-label="Physics Paint controls">
      {/* Left slot: tool pill + Paint script/raster switch (261018-k1o /
          261027-gh9g). quick-261112: the switch rides INSIDE the brush pill. */}
      <div class="physics-paint-topbar-left">
        {/* quick-261112: the EFX mark takes the retired Engine-ready seat. It
            stays put while the engine initializes — `ready` is the APPLY
            readiness gate, not an engine-failure signal, so the old
            "Engine fail" pill fired on every ordinary boot (261130). */}
        <img
          class="physics-paint-topbar-logo"
          src="/img/efx-logo.png"
          alt="EFX Motion"
          width={30}
          height={30}
        />
        {/* 261027-gh9g / 261029-hy2: the module switcher is gone from the
            Studio top bar — a single Water color mode. ONE pill for both
            tools: the Eraser tool shows its own icon + shape, every other
            tool (Brush, Water, Pen) shows the active brush. Clicking it opens
            that tool's dropdown. */}
        <div class="physics-paint-topbar-brush-pill">
          {activeTool === 'lift' ? (
            <TopBarBrushTrigger
              tool="lift"
              presetId={liftTipId}
              open={brushMenuOpen}
              onToggle={toggleBrushMenu('lift')}
              disabled={disabled}
              testId="physics-lift-shape"
            />
          ) : (
            <TopBarBrushTrigger
              tool="brush"
              presetId={selectedTipId}
              open={brushMenuOpen}
              onToggle={toggleBrushMenu('brush')}
              disabled={disabled}
            />
          )}
          {/* quick 261116-gcn: the texture axis opens its OWN popover from this
              second trigger, after the tool trigger and before the Script
              switch. Unconditional for both tools. */}
          <TopBarTextureTrigger
            open={textureMenuOpen}
            onToggle={toggleTextureMenu}
            disabled={disabled}
          />
          {ready ? <ScriptRecordingSwitch /> : null}
        </div>
      </div>

      {/* Settings cluster: pinned to the right edge at every width. The tool
          settings render only for Brush and Eraser; the last optional knobs
          hide via container queries. 261130-gto: the action quartet left for
          the canvas action stack — this cluster is settings only.
          261028-k03b / 261029-eur: the Eraser tool swaps the settings for its
          own controls — Size + Eraser strength (eraser icon) + Edit. */}
      <div class="physics-paint-topbar-primary">
        {toolOwnsSettings ? (
        activeTool === 'lift' ? (
          <div class="physics-paint-topbar-lift" data-testid="physics-lift-controls">
            {/* 261028-k03d: the Eraser cluster keeps a Size (the erase radius
                runs through the same sizeMult) + Strength + Edit. quick
                261116-inu / Task 8: it is the LIFT canonical's own 1..80
                control — never the paint size, and it never commits a paint
                param. The shape moved to the left slot, where the brush
                dropdown sits for every other tool. */}
            <TopBarSlider id="physics-lift-size" label="Size" min={1} max={80} value={liveLiftSize} onChange={setAquarelleLiftSize} disabled={disabled} />
            <div
              class="physics-paint-topbar-control physics-paint-topbar-slider physics-paint-topbar-lift-strength"
              data-testid="physics-lift-strength"
            >
              <Eraser size={15} aria-hidden="true" />
               <SliderStepper theme="led-ladder"
                id="physics-lift-strength"
                label="Eraser strength"
                value={liftStrength}
                onChange={(value) => setAquarelleParam('lift', Math.max(5, Math.min(90, Math.round(value))))}
                step={1}
                min={5}
                max={90}
                disabled={disabled}
                ariaLabel="Eraser strength"
              />
            </div>
            <LiftEditSwitch disabled={disabled} moveAvailable={moveAvailable} />
          </div>
        ) : (
          <>
            {/* quick 261221-lqu (direct-drag revision, artist ruling
                2026-12-21): the dual-band control serves the eight Medium
                surface responses (the brush tool with a surface-bristle tip:
                SURFACE_BRISTLE_RESPONSE_IDS). The blue thumb is the Brush
                size through the ONE px law, the yellow thumb the Max size
                reach through the tuning writer pair; each thumb and each
                readout edits its own band directly on ONE track scaled to
                the Brush size max (512 px, quick 261224-j3y) — when Brush
                size + Max size reaches the end the yellow thumb pins at the
                track end and both thumbs merge at 512 — and clicking one
                activates it (the ± steppers step the active band); one
                gesture = one value = one store. Pen 1B and Watercolor keep
                the plain control. */}
            <TopBarSlider
              id="physics-brush-size"
              label="Brush size"
              min={pressureBandActive ? pressureSizeBand.min : PAINT_SIZE_MIN_PX}
              max={pressureBandActive ? pressureSizeBand.max : PAINT_SIZE_MAX_PX}
              value={pressureBandActive ? solidTuningValue.pressureSize : liveBrushSizePx}
              onChange={(value) => {
                if (pressureBandActive) onSolidTuningChange?.({ pressureSize: value });
                else onBrushSizeChange(aquarellePaintCanonicalFromPx(value));
              }}
              onCommit={(value) => {
                if (pressureBandActive) onSolidTuningCommit?.({ pressureSize: value });
                else void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value));
              }}
              disabled={disabled}
              class="physics-paint-topbar-size"
              ariaLabel={pressureBandActive ? 'Max size' : 'Brush size'}
              {...(surfaceBrushContext ? { dualBand: {
                primaryValue: liveBrushSizePx,
                primaryMin: PAINT_SIZE_MIN_PX,
                primaryMax: PAINT_SIZE_MAX_PX,
                secondaryValue: solidTuningValue.pressureSize,
                secondaryMin: pressureSizeBand.min,
                secondaryMax: pressureSizeBand.max,
                active: pressureBandActive ? ('secondary' as const) : ('primary' as const),
                onActiveChange: (band: 'primary' | 'secondary') => setAquarelleBrushSizeBand(band === 'secondary' ? 'pressure' : 'size'),
                primaryLabel: 'Brush size',
                secondaryLabel: 'Max size',
                onPrimaryChange: (value: number) => onBrushSizeChange(aquarellePaintCanonicalFromPx(value)),
                onPrimaryCommit: (value: number) => { void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value)); },
                onSecondaryChange: (value: number) => { onSolidTuningChange?.({ pressureSize: value }); },
                onSecondaryCommit: (value: number) => { onSolidTuningCommit?.({ pressureSize: value }); },
              } satisfies SliderDualBandProps } : {})}
            />
            {/* quick 261225-hvk: the Blender's two fixed rows ride right after
                Brush size — Blend strength (the attenuation weight the dab
                leaves in the underlay) then Dilution (the thinner that keeps
                the mixed pigment from becoming a new pigment). */}
            {blendStrengthRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-blend-strength"
                label="Blend strength"
                min={0}
                max={100}
                value={aquarelleParams.value.blendStrength}
                onChange={(value) => setAquarelleParam('blendStrength', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('blendStrength', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-relief"
              />
            )}
            {dilutionRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-dilution"
                label="Dilution"
                min={0}
                max={100}
                value={aquarelleParams.value.dilution}
                onChange={(value) => setAquarelleParam('dilution', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('dilution', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-relief"
              />
            )}
            {/* quick 261202-m70: the Water tool's two fluid knobs — the same
                `flow` / `bleed` keys the Watercolor context writes, gated by
                the shared row law plus `waterToolActive` so every other
                context's bar stays byte-identical. */}
            {flowRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-flow"
                label="Flow"
                min={0}
                max={100}
                value={aquarelleParams.value.flow}
                onChange={(value) => setAquarelleParam('flow', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('flow', value);
                }}
                disabled={disabled}
              />
            )}
            {bleedRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-bleed"
                label="Bleed"
                min={0}
                max={100}
                value={aquarelleParams.value.bleed}
                onChange={(value) => setAquarelleParam('bleed', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('bleed', value);
                }}
                disabled={disabled}
              />
            )}
            {/* 2026-11-27 (artist's live ruling): Pigment stays in Paint &
                reservoir — the Medium bar carries its bristle knobs instead.
                Blend is the carrier/gather rate (stored key `pickup`); Opacity
                is the `edgeFade` key rendered inverted (the stored key is
                transparency, 0 = opaque); Feather noise is the edge break-up
                amplitude. */}
            {pickupRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-pickup"
                label="Blend"
                min={0}
                max={100}
                value={aquarelleParams.value.pickup}
                onChange={(value) => setAquarelleParam('pickup', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('pickup', value);
                }}
                disabled={disabled}
              />
            )}
            {opacityRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-opacity"
                label="Opacity"
                min={0}
                max={100}
                value={100 - aquarelleParams.value.edgeFade}
                onChange={(value) => setAquarelleParam('edgeFade', 100 - value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('edgeFade', 100 - value);
                }}
                disabled={disabled}
              />
            )}
            {featherNoiseRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-feather-noise"
                label="Feather noise"
                min={0}
                max={100}
                value={aquarelleParams.value.featherNoise}
                onChange={(value) => setAquarelleParam('featherNoise', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('featherNoise', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-feather"
              />
            )}
            {/* 2026-11-27 (artist's live ruling): Emboss belongs to the Medium
                (acrylic) context — its own 0..5 band; the watercolor context
                never renders it. */}
            {embossRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-emboss"
                label="Emboss"
                min={0}
                max={5}
                value={aquarelleParams.value.emboss}
                onChange={(value) => setAquarelleParam('emboss', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('emboss', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-emboss"
              />
            )}
            {/* 261225-gdd follow-up (artist): the Paint tab's Relief group
                thickness rows cloned beside Emboss, same order (Edge thickness
                then Pressure thickness) and the same canonical keys. */}
            {reliefEdgeRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-relief-edge"
                label="Edge thickness"
                min={0}
                max={100}
                value={aquarelleParams.value.reliefEdge}
                onChange={(value) => setAquarelleParam('reliefEdge', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('reliefEdge', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-relief"
              />
            )}
            {reliefPressureRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-relief-pressure"
                label="Pressure thickness"
                min={0}
                max={100}
                value={aquarelleParams.value.reliefPressure}
                onChange={(value) => setAquarelleParam('reliefPressure', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('reliefPressure', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-relief"
              />
            )}
            {/* 2026-11-27 (artist's live ruling): Pigment on the top bar —
                Watercolor mode only; the Medium (acrylic) context keeps
                Blend / Opacity / Feather noise / Emboss. */}
            {pigmentRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-pigment"
                label="Pigment"
                min={0}
                max={100}
                value={aquarelleParams.value.load}
                onChange={(value) => setAquarelleParam('load', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('load', value);
                }}
                disabled={disabled}
              />
            )}
            {waterRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-water"
                label="Water"
                min={0}
                max={100}
                value={aquarelleParams.value.water}
                onChange={(value) => setAquarelleParam('water', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('water', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-water"
              />
            )}
            {edgesRowVisible && (
              <TopBarSlider
                id="physics-aquarelle-edges"
                label="Edges"
                min={0}
                max={100}
                value={aquarelleParams.value.edge}
                onChange={(value) => setAquarelleParam('edge', value)}
                onCommit={(value) => {
                  void commitAquarelleSelectionParam('edge', value);
                }}
                disabled={disabled}
                class="physics-paint-topbar-optional-edges"
              />
            )}
          </>
        )
        ) : null}
      </div>

    </header>
  );
}
