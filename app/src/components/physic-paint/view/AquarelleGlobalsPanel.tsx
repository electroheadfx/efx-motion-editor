// ============================================================
//  AquarelleGlobalsPanel — the tool dropdown, the brush-response
//  dropdown, the context-driven parameter groups + Reset. This is the
//  Paint-tab content.
//
//  Phase 64 (D-01/D-07/D-22): the panel LEADS with Reset, then ONE row of
//  two equal columns — the Tool dropdown and the Brush response dropdown —
//  then the tab's fixed top rows (Brush size supplied by the right panel,
//  then Opacity for every bristle tool, then Grain), then the context
//  groups. quick 261130-i74: each trigger's face is its CURRENT VALUE alone
//  (the control names ride aria-label), and the tool trigger fills the whole
//  row when the response control is absent.
//  2026-11-27 (artist's live ruling): the Medium dropdown becomes the
//  five-tool selector (Medium · Watercolor · Water · Blender · Eraser) with
//  a single label (quick 261225-hvk: the Blender takes the rail Pen's seat
//  after Water), and a second dropdown below it picks the BRUSH
//  RESPONSE the active tool exposes. quick 261122-gys stays true: a
//  re-pick of the ACTIVE paint tool restores a drifted medium record
//  (pickAquarelleMedium); a switch applies the record inside
//  selectAquarellePaintTool. The selected names are shown truthfully,
//  with no "edited" marker.
//
//  quick 261121-mtu: the flat twelve-row list is gone. The rows
//  and their seven group headings come from ONE pure selector,
//  `visibleAquarelleParamGroups(activeTool, selectedMediumId)`
//  (`aquarelleParamVisibility.ts`, spec §8). The law is the
//  ACTIVE TOOL plus the ACTIVE MEDIUM, never the tool alone:
//  the paint tools show the medium's rows (Refill hidden for
//  acrylic AND watercolor — decision B), the Water tool shows its
//  fluid set, and the Eraser shows the Lift row alone. Group
//  headings render only when non-empty, in the fixed order
//  Medium · Paint & reservoir · Drying · Noise · Watercolor only ·
//  Relief · Eraser (2026-11-27: the Transparency group is retired — one
//  global Transparency row now sits in Paint & reservoir under Pickup;
//  Relief is the Medium (acrylic) context's Emboss section).
//
//  Param keys stay water/load/flow/bleed/edge/granulation/dry/
//  viscosity/body/feather/pickup/refill/emboss — `body` rides the
//  bag and the Reset law but has NO row (post-UAT 2026-11-22: the
//  compositor's alpha is max(pigment-darkness, cover), so Body is
//  invisible for every pigmented paint and only reads on near-white
//  pigments). `size` is NOT here — the shared Size slider owns it
//  (D-05). Hiding a row never removes its key: Reset restores the
//  active medium record's full fourteen-key set.
//
//  Reset (quick 261122-gys) restores the ACTIVE MEDIUM RECORD — all
//  fourteen keys including `wetSeconds` — through the one
//  record-path seam (setAquarelleParam), then forwards the same
//  values as ONE selection batch (one undo entry; no selection is a
//  no-op). The ×100 playground DEFAULT_PARAMS law is retired. Never
//  writes size (top-bar Brush size owns it, Q1a / T-261017-WMW-01)
//  and never writes lift. No per-medium special case — the acrylic
//  Refill 0 lives in its record, not in a Reset branch.
//
//  The Brush response block lives in BrushResponsePanel (I-02).
// ============================================================

import type { ComponentChildren, CSSProperties, TargetedMouseEvent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { ChevronDown } from 'lucide-preact';
import { RuleSectionHeader } from '../../shared/RuleSectionHeader';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { isDabBrushResponseId, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN } from '@efxlab/efx-watercolor';
import { AQUARELLE_TOOL_LABELS, AQUARELLE_TOOL_ORDER } from './AquarelleToolRow';
import {
  activeSavedResponseId,
  aquarelleActiveTool,
  aquarelleBrushForActiveTool,
  aquarelleParams,
  aquarellePhotoTips,
  aquarelleResponseMenuAnchor,
  aquarelleResponseMenuOpen,
  aquarelleSelectedMediumId,
  aquarelleSelectedTipId,
  aquarelleToolMenuAnchor,
  aquarelleToolMenuOpen,
  pickAquarelleMedium,
  resetAquarellePaintSettings,
  selectAquarellePaintTool,
  setAquarelleParam,
  setAquarellePhotoTips,
  setAquarelleResponseMenuOpen,
  setAquarelleSelectedTextureId,
  setAquarelleTipOffsetMode,
  setAquarelleTipOffsetStep,
  setAquarelleToolMenuOpen,
  type AquarelleGlobalKey,
} from './aquarelleRecordState';
import { aquarelleAutoColorEnabled, aquarelleColorModeFrom, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled, aquarellePhotoSprayEnabled, setAquarelleDabBrushEnabled } from './aquarelleAutoColor';
import { savedBrushResponsesForTool } from '../../../stores/aquarelleBrushResponses';
import {
  AquarelleUserResponseDialog,
  openAquarelleUserResponseDialog,
} from './AquarelleUserResponseDialog';
import {
  isAquarelleParamRowVisible,
  visibleAquarelleParamGroups,
} from './aquarelleParamVisibility';
import {
  rackRows,
  rackRowTheme,
  rackSpacerCount,
  type RackDescriptor,
} from './aquarelleParamRack';
import {
  commitAquarelleSelectionParam,
  commitAquarelleSelectionParams,
  pickAquarelleBrush,
} from './aquarellePaintControls';
import { brushGroupsForTool, brushPresetsForTool } from './brushToolFamily';
import { aquarelleHasWetPaint } from './aquarelleWetPaintGate';
import {
  aquarelleSelectionEditActive,
  setAquarelleSelectMode,
} from './aquarelleStrokeSelection';
import { WatercolorTextureStrip } from './WatercolorTextureStrip';

const GLOBAL_MIN = 0;
const GLOBAL_MAX = 100;

/** quick 261231-lng (SPEC §5): a 2..4 rack cell — one of four equal slots. */
const CELL_STYLE: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
};

/** quick 261231-lng: the rack row wrapper — flex row, gap 6px (SPEC §5). */
const RACK_ROW_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '6px',
  alignItems: 'stretch',
};

/** quick 261231-lng: an unused rack slot — invisible to the 4-up grid. */
const SPACER_STYLE: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
};

/** The row-spec shape of one section slider, chunked by the SPEC §5 law. */
interface SliderChunkRow {
  /** Stable vnode identity (the param key or a fixed id). */
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  invert?: boolean;
  disabled?: boolean;
  /** quick 261230-rcz: hover reason on the row wrapper (SliderStepper has no title prop). */
  title?: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

/** quick 261231-lng: chunk a section's visible sliders 4 per row. */
function chunkRowSpecs<T>(items: readonly T[]): T[][] {
  return rackRows(items);
}

function GlobalSlider(props: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  /** The stored value is transparency; the row shows opacity (max = opaque). */
  invert?: boolean;
  disabled?: boolean;
  /** quick 261230-rcz: hover reason on the row wrapper (SliderStepper has no title prop). */
  title?: string;
  /** quick 261231-lng: the SPEC §2-§3 SliderStepper theme (led-ladder lone row, rack-knob cell). */
  theme: SliderTheme;
  /** quick 261231-lng: a 2..4 chunk cell (aquarelle-param-cell) instead of the full-width row. */
  cell?: boolean;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}) {
  const min = props.min ?? GLOBAL_MIN;
  const max = props.max ?? GLOBAL_MAX;
  const stored = Math.max(min, Math.min(max, props.value));
  // 2026-11-27 (artist's live ruling): the Opacity row stores transparency
  // (0 = opaque) and renders opacity (100 = opaque). Only this surface flips;
  // the stored keys, the records, the per-stroke bag and the engine keep the
  // shipped transparency semantics, so existing strokes and their replay are
  // untouched.
  const shown = props.invert === true ? max + min - stored : stored;
  const toStored = (value: number) => (props.invert === true ? max + min - value : value);
  return (
    <div
      class={props.cell === true ? 'aquarelle-param-cell' : 'physics-paint-option-row aquarelle-param-row'}
      style={props.cell === true ? CELL_STYLE : undefined}
      title={props.title}
    >
      <SliderStepper
        theme={props.theme}
        label={props.label}
        value={shown}
        onChange={(value) => props.onChange(toStored(value))}
        onCommit={(value) => props.onCommit?.(toStored(value))}
        step={1}
        min={min}
        max={max}
        disabled={props.disabled === true}
        ariaLabel={props.label}
      />
    </div>
  );
}

/** quick 261231-lng: render one section chunk — a lone slider takes the
 *  full-width LED ladder row; 2..4 sliders take rack-knob cells + spacers. */
function renderSliderChunk(chunk: SliderChunkRow[]) {
  if (rackRowTheme(chunk.length) === 'led-ladder') {
    const row = chunk[0]!;
    return (
      <GlobalSlider
        key={row.id}
        theme="led-ladder"
        label={row.label}
        value={row.value}
        min={row.min}
        max={row.max}
        invert={row.invert === true}
        disabled={row.disabled === true}
        title={row.title}
        onChange={row.onChange}
        onCommit={row.onCommit}
      />
    );
  }
  return (
    <div
      key={chunk[0]!.id}
      class="physics-paint-option-row aquarelle-param-row"
      style={RACK_ROW_STYLE}
    >
      {chunk.map((row) => (
        <GlobalSlider
          key={row.id}
          theme="rack-knob"
          cell
          label={row.label}
          value={row.value}
          min={row.min}
          max={row.max}
          invert={row.invert === true}
          disabled={row.disabled === true}
          title={row.title}
          onChange={row.onChange}
          onCommit={row.onCommit}
        />
      ))}
      {Array.from({ length: rackSpacerCount(chunk.length) }, (_, index) => (
        <div
          key={`spacer-${index}`}
          class="aquarelle-param-spacer"
          style={SPACER_STYLE}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

/** quick 261231-lng: render one top-rack chunk of descriptors through the
 *  same SPEC §5 law (inline SliderStepper — descriptors carry the writers). */
function renderDescriptorRow(chunk: RackDescriptor[]) {
  if (rackRowTheme(chunk.length) === 'led-ladder') {
    const descriptor = chunk[0]!;
    return (
      <div key={descriptor.id} class="physics-paint-option-row aquarelle-param-row">
        <SliderStepper
          theme="led-ladder"
          id={descriptor.id}
          label={descriptor.label}
          value={descriptor.value}
          step={descriptor.step ?? 1}
          min={descriptor.min}
          max={descriptor.max}
          precision={descriptor.precision}
          ariaLabel={descriptor.ariaLabel}
          onChange={descriptor.onChange}
          onCommit={descriptor.onCommit}
        />
      </div>
    );
  }
  return (
    <div
      key={chunk[0]!.id}
      class="physics-paint-option-row aquarelle-param-row"
      style={RACK_ROW_STYLE}
    >
      {chunk.map((descriptor) => (
        <div key={descriptor.id} class="aquarelle-param-cell" style={CELL_STYLE}>
          <SliderStepper
            theme="rack-knob"
            id={descriptor.id}
            label={descriptor.label}
            value={descriptor.value}
            step={descriptor.step ?? 1}
            min={descriptor.min}
            max={descriptor.max}
            precision={descriptor.precision}
            ariaLabel={descriptor.ariaLabel}
            onChange={descriptor.onChange}
            onCommit={descriptor.onCommit}
          />
        </div>
      ))}
      {Array.from({ length: rackSpacerCount(chunk.length) }, (_, index) => (
        <div
          key={`spacer-${index}`}
          class="aquarelle-param-spacer"
          style={SPACER_STYLE}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function GlobalSwitch(props: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  testId: string;
  disabled?: boolean;
  /** quick 261230-rcz: hover reason on the row wrapper. */
  title?: string;
}) {
  return (
    <div class="physics-paint-option-row aquarelle-param-row" title={props.title}>
      <button
        type="button"
        role="switch"
        aria-checked={props.checked ? 'true' : 'false'}
        class={`physics-paint-script-switch${props.checked ? ' is-on' : ''}`}
        data-testid={props.testId}
        disabled={props.disabled === true}
        onClick={() => props.onChange(!props.checked)}
      >
        <span class="physics-paint-script-switch-track" aria-hidden="true">
          <span class="physics-paint-script-switch-knob" />
        </span>
        <span class="physics-paint-script-switch-label">{props.label}</span>
      </button>
    </div>
  );
}

export function AquarelleGlobalsPanel(
  props: { children?: ComponentChildren; leading?: RackDescriptor[] } = {},
) {
  // Narrow signal reads (efx-preact-reactivity rule 5) — each .value
  // read subscribes this panel to that signal only.
  const params = aquarelleParams.value;
  const activeTool = aquarelleActiveTool.value;
  const selectedMediumId = aquarelleSelectedMediumId.value;
  const selectedTipId = aquarelleSelectedTipId.value;
  const toolMenuOpen = aquarelleToolMenuOpen.value;
  const toolMenuAnchor = aquarelleToolMenuAnchor.value;
  const responseMenuOpen = aquarelleResponseMenuOpen.value;
  const responseMenuAnchor = aquarelleResponseMenuAnchor.value;
  const wetAvailable = aquarelleHasWetPaint.value;
  // quick 261230-llr: the independent Dab brush toggle (never a colour mode,
  // never persisted) and the shared five-field photo-tips bag it drives.
  // No photo requirement — the dab record uses the null tip source (option (a)).
  const dabBrushOn = aquarelleDabBrushEnabled.value;
  const dabPhotoTips = aquarellePhotoTips.value;
  const dabBrushVisible =
    activeTool !== 'lift' &&
    isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, activeTool);
  // quick 261230-rcz / quick 261230-suy: the dab group locks in Photo spray
  // only — the spray drives the dab itself with photo colour. In Photo reveal
  // the dab is live and scatters the reveal print (the Quick 21 lock leaves
  // reveal). Narrow reads of the three mode signals so a colour-mode change
  // re-renders the group; the precedence stays ONE law in
  // `aquarelleColorModeFrom` (never call `aquarelleColorMode()` here — it
  // peeks and would not subscribe).
  const dabColorMode = aquarelleColorModeFrom(
    aquarellePhotoRevealEnabled.value,
    aquarellePhotoSprayEnabled.value,
    aquarelleAutoColorEnabled.value,
  );
  const dabModeLocked = dabColorMode === 'spray';
  const dabModeLockedTitle = dabColorMode === 'spray'
    ? 'Photo spray — the spray uses the dab with photo colour'
    : undefined;
  const toolMenuRef = useRef<HTMLDivElement>(null);
  const responseMenuRef = useRef<HTMLDivElement>(null);

  // Phase 64 (D-01/D-07): the popover close contract mirrors
  // PhysicsPaintTextureMenu — captured pointerdown and Escape listeners only
  // while a menu is open, removed on close. Each trigger owns its own toggle,
  // so its pointerdown must not race this close (both carry the shared
  // popover-trigger marker).
  useEffect(() => {
    if (!toolMenuOpen && !responseMenuOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (
        toolMenuRef.current?.contains(target) === true ||
        responseMenuRef.current?.contains(target) === true
      )) {
        return;
      }
      if (target instanceof Element && target.closest('[data-aquarelle-popover-trigger]')) {
        return;
      }
      setAquarelleToolMenuOpen(false);
      setAquarelleResponseMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAquarelleToolMenuOpen(false);
      setAquarelleResponseMenuOpen(false);
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [toolMenuOpen, responseMenuOpen]);

  const onGlobalChange = (key: AquarelleGlobalKey) => (value: number) => {
    setAquarelleParam(key, value);
  };

  // quick 261111-ucf: a slider RELEASE edits the selected paint strokes
  // once. onChange above stays the continuous live path and never commits.
  // quick 261121-mtu: the Lift row is the Eraser context's only row, and its
  // release edits LIFT strokes — the commit seam picks the filter from the
  // key (`lift` vs `paint`), so this call site stays key-agnostic.
  const onGlobalCommit = (key: AquarelleGlobalKey) => (value: number) => {
    void commitAquarelleSelectionParam(key, value);
  };

  // I-01 Reset (quick 261122-gys, widened by quick 261202-m70): the ONE batch
  // is resolved by `resetAquarellePaintSettings` — the ACTIVE MEDIUM RECORD's
  // keys, the four fiber defaults, then the active response bag's mapped keys.
  // A landed saved response (resolved through `activeSavedResponseId` + the
  // store list; a dangling id falls back to the bag) makes its snapshot the
  // default instead. The panel applies the returned batch through the one
  // record seam (setAquarelleParam), writes the texture only under the
  // presence law (absent = leave untouched, null = clear), then forwards the
  // same values as ONE selection patch (at most one undo entry; no selection
  // is a no-op). Never writes size unless a bag/snapshot names it and never
  // writes lift.
  const onReset = () => {
    const landedId = activeSavedResponseId.peek();
    const activeToolNow = aquarelleActiveTool.peek();
    const landed =
      landedId === null
        ? null
        : savedBrushResponsesForTool(activeToolNow).find(
          (entry) => entry.id === landedId,
        ) ?? null;
    const resolved = resetAquarellePaintSettings(landed);
    const next = resolved.params;
    for (const [key, value] of Object.entries(next)) {
      setAquarelleParam(key as AquarelleGlobalKey, value);
    }
    if (resolved.textureId !== undefined) {
      setAquarelleSelectedTextureId(resolved.textureId);
    }
    if (resolved.tipMode !== undefined) {
      setAquarelleTipOffsetMode(resolved.tipMode);
    }
    if (resolved.tipStep !== undefined) {
      setAquarelleTipOffsetStep(resolved.tipStep);
    }
    void commitAquarelleSelectionParams(next);
  };

  // Phase 64: a trigger toggles with its own viewport anchor (event handler
  // only — never a render-body write), and opening one closes the other. A
  // second press closes.
  const toggleToolMenu = (event: TargetedMouseEvent<HTMLButtonElement>) => {
    if (toolMenuOpen) {
      setAquarelleToolMenuOpen(false);
      return;
    }
    setAquarelleResponseMenuOpen(false);
    const rect = event.currentTarget.getBoundingClientRect();
    setAquarelleToolMenuOpen(true, { left: rect.left, top: rect.bottom + 6 });
  };

  const toggleResponseMenu = (event: TargetedMouseEvent<HTMLButtonElement>) => {
    if (responseMenuOpen) {
      setAquarelleResponseMenuOpen(false);
      return;
    }
    setAquarelleToolMenuOpen(false);
    const rect = event.currentTarget.getBoundingClientRect();
    setAquarelleResponseMenuOpen(true, { left: rect.left, top: rect.bottom + 6 });
  };

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 900;
  // Same viewport clamp as the brush and texture popovers (212px + 8px gutter).
  const menuLeft = (anchor: { left: number } | null) =>
    anchor === null ? 8 : Math.max(8, Math.min(anchor.left, viewportWidth - 220));
  const menuMaxHeight = (anchor: { top: number } | null) =>
    anchor === null ? 320 : Math.max(120, viewportHeight - anchor.top - 8);

  // 2026-11-27 (artist's live ruling): the response dropdown follows the TOOL.
  // Only the paint tools own a family — Medium shows every non-watercolor
  // preset, Watercolor its own group; Water / Pen / Eraser carry no family, so
  // the row is absent for them. A tip outside the family (a stale pick, a
  // utility-tool pick) shows the family's first preset, which is also what the
  // menu marks, so the label and the checked item can never disagree.
  // quick 261226-qeu: the Blend context shows the Brush response dropdown for
  // the Medium family and keeps the compact tip picker inline; its fixed rows
  // (Blend strength, Dilution) and the Relief group rows come from the one
  // row law.
  const responseVisible = activeTool === 'brush' || activeTool === 'watercolor' || activeTool === 'blender';
  const toolResponses = brushPresetsForTool(activeTool);
  const shownResponse = responseVisible
    ? toolResponses.find((preset) => preset.id === selectedTipId) ?? toolResponses[0]
    : undefined;

  // quick 261121-mtu: the ONE source of rendered rows and headings — a pure,
  // side-effect-free selector over (active tool, selected medium).
  const groups = visibleAquarelleParamGroups(activeTool, selectedMediumId);

  // quick 261231-lng (SPEC §5): the top rack carries the leading descriptors
  // (Brush size / Max size, supplied by the right panel or the detached
  // sheet), then Opacity (the SAME `edgeFade` row the top bar reads: stored
  // as transparency, rendered inverted — 100 = opaque) and Grain (available
  // under every medium except the Blender). They chunk as ONE rack via
  // rackRows: 2..4 -> rack-knob cells + spacers, a lone descriptor -> a
  // full-width LED ladder row.
  const topDescriptors: RackDescriptor[] = [...(props.leading ?? [])];
  if (isAquarelleParamRowVisible(activeTool, selectedMediumId, 'edgeFade')) {
    topDescriptors.push({
      id: 'aquarelle-global-opacity',
      label: 'Opacity',
      value: GLOBAL_MAX + GLOBAL_MIN - params.edgeFade,
      min: GLOBAL_MIN,
      max: GLOBAL_MAX,
      step: 1,
      ariaLabel: 'Opacity',
      onChange: (value: number) => onGlobalChange('edgeFade')(GLOBAL_MAX + GLOBAL_MIN - value),
      onCommit: (value: number) => onGlobalCommit('edgeFade')(GLOBAL_MAX + GLOBAL_MIN - value),
    });
  }
  if (activeTool !== 'blender') {
    topDescriptors.push({
      id: 'aquarelle-global-grain',
      label: 'Grain',
      value: params.granulation,
      min: GLOBAL_MIN,
      max: GLOBAL_MAX,
      step: 1,
      ariaLabel: 'Grain',
      onChange: onGlobalChange('granulation'),
      onCommit: onGlobalCommit('granulation'),
    });
  }

  // quick 261231-lng: the Blender fixed pair (Blend strength, Dilution) rides
  // the chunk law too — one 2-cell rack row; the Ignore paint mask switch
  // stays a full-width switch row outside the rack.
  const blenderFixedRows: SliderChunkRow[] = [];
  if (isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendStrength')) {
    blenderFixedRows.push({
      id: 'blendStrength',
      label: 'Blend strength',
      value: params.blendStrength,
      onChange: onGlobalChange('blendStrength'),
      onCommit: onGlobalCommit('blendStrength'),
    });
  }
  if (isAquarelleParamRowVisible(activeTool, selectedMediumId, 'dilution')) {
    blenderFixedRows.push({
      id: 'dilution',
      label: 'Dilution',
      value: params.dilution,
      onChange: onGlobalChange('dilution'),
      onCommit: onGlobalCommit('dilution'),
    });
  }

  // quick 261231-lng: the dab group's five sliders chunk 4 + 1 (the lone
  // Opacity jitter takes a full-width LED ladder row); each keeps its
  // disabled/title lock state.
  const dabDisabled = !dabBrushOn || dabModeLocked;
  const dabRows: SliderChunkRow[] = [
    {
      id: 'dabs',
      label: 'Dabs',
      value: dabPhotoTips.count,
      min: PHOTO_TIPS_COUNT_MIN,
      max: PHOTO_TIPS_COUNT_MAX,
      disabled: dabDisabled,
      title: dabModeLockedTitle,
      onChange: (value: number) => setAquarellePhotoTips({ count: value }),
    },
    {
      id: 'spread',
      label: 'Spread',
      value: Math.round(dabPhotoTips.spread * 100),
      min: 0,
      max: 100,
      disabled: dabDisabled,
      title: dabModeLockedTitle,
      onChange: (value: number) => setAquarellePhotoTips({ spread: value / 100 }),
    },
    {
      id: 'sizeJitter',
      label: 'Size jitter',
      value: Math.round(dabPhotoTips.sizeJitter * 100),
      min: 0,
      max: 100,
      disabled: dabDisabled,
      title: dabModeLockedTitle,
      onChange: (value: number) => setAquarellePhotoTips({ sizeJitter: value / 100 }),
    },
    {
      id: 'rotationJitter',
      label: 'Rotation jitter',
      value: Math.round(dabPhotoTips.rotationJitter * 100),
      min: 0,
      max: 100,
      disabled: dabDisabled,
      title: dabModeLockedTitle,
      onChange: (value: number) => setAquarellePhotoTips({ rotationJitter: value / 100 }),
    },
    {
      id: 'opacityJitter',
      label: 'Opacity jitter',
      value: Math.round(dabPhotoTips.opacityJitter * 100),
      min: 0,
      max: 100,
      disabled: dabDisabled,
      title: dabModeLockedTitle,
      onChange: (value: number) => setAquarellePhotoTips({ opacityJitter: value / 100 }),
    },
  ];

  return (
    <div class="physics-paint-option-group" data-testid="aquarelle-globals-panel">
      {/* 2026-11-27 (artist's live ruling): the Paint tab opens with Reset,
          then the Tool dropdown, then the Brush response dropdown (paint tools
          only), then the tab's fixed top rows (Brush size and Grain, supplied
          by the right panel as children), then the context-driven groups.
          quick 261202-m70: Save sits beside Reset in the leading row (the
          Eraser renders no Save — it has no save surface). quick 261225-hvk:
          the Blender's two fixed rows (Blend strength, Dilution) render from
          the row law after the children; its compact tip picker rides between
          the Tool row and the children, and Save is hidden for it too. */}
      <div
        class="physics-paint-option-row"
        data-testid="aquarelle-reset-save-row"
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: '8px',
        }}
      >
        <button
          type="button"
          data-testid="aquarelle-params-reset"
          onClick={onReset}
          class="physics-paint-text-button aquarelle-params-reset"
          style={{
            display: 'block',
            flex: '1 1 0',
            minWidth: 0,
          }}
        >
          Reset
        </button>
        {activeTool !== 'lift' && activeTool !== 'blender' ? (
          <button
            type="button"
            data-testid="paint-tab-save-user-setting"
            onClick={openAquarelleUserResponseDialog}
            class="physics-paint-text-button"
            style={{
              display: 'block',
              flex: '1 1 0',
              minWidth: 0,
            }}
          >
            Save user setting
          </button>
        ) : null}
      </div>

      <div
        class="physics-paint-option-row"
        data-testid="aquarelle-tool-row"
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: '8px',
        }}
      >
        <button
          type="button"
          data-testid="aquarelle-tool-trigger"
          data-aquarelle-popover-trigger
          class="physics-paint-text-button aquarelle-select-trigger"
          aria-haspopup="menu"
          aria-expanded={toolMenuOpen}
          aria-label="Tool"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flex: '1 1 0',
            minWidth: 0,
            gap: '8px',
          }}
          onClick={toggleToolMenu}
        >
          <span
            data-testid="aquarelle-tool-name"
            style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {AQUARELLE_TOOL_LABELS[activeTool]}
          </span>
          <ChevronDown size={12} class="aquarelle-select-trigger-chevron" aria-hidden="true" />
        </button>
        {shownResponse !== undefined ? (
          <div
            data-testid="aquarelle-response-row"
            style={{
              display: 'flex',
              flex: '1 1 0',
              minWidth: 0,
            }}
          >
            <button
              type="button"
              data-testid="aquarelle-response-trigger"
              data-aquarelle-popover-trigger
              class="physics-paint-text-button aquarelle-select-trigger"
              aria-haspopup="menu"
              aria-expanded={responseMenuOpen}
              aria-label="Brush response"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                minWidth: 0,
                gap: '8px',
              }}
              onClick={toggleResponseMenu}
            >
              <span
                data-testid="aquarelle-response-name"
                style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {shownResponse.name}
              </span>
              <ChevronDown size={12} class="aquarelle-select-trigger-chevron" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {toolMenuOpen && toolMenuAnchor !== null ? (
        <div
          ref={toolMenuRef}
          class="physics-paint-brush-menu"
          role="menu"
          aria-label="Tool"
          data-testid="aquarelle-tool-menu"
          style={{
            left: `${menuLeft(toolMenuAnchor)}px`,
            top: `${toolMenuAnchor.top}px`,
            maxHeight: `${menuMaxHeight(toolMenuAnchor)}px`,
            overflowY: 'auto',
          }}
        >
          <div class="physics-paint-brush-menu-list">
            {AQUARELLE_TOOL_ORDER.map((id) => {
              const active = id === activeTool;
              // 261029-lel: Water only acts on live standing water — grey it
              // while the sheet is dry (same gate as the row and the shortcut).
              const waterGated = id === 'water' && !wetAvailable;
              return (
                <button
                  key={id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  disabled={waterGated}
                  class={`physics-paint-brush-menu-item${active ? ' active' : ''}`}
                  data-testid={`aquarelle-tool-item-${id}`}
                  title={waterGated ? 'Water (W) — needs standing water' : undefined}
                  onClick={() => {
                    // The early return keeps the dry-sheet law true even when
                    // a caller invokes the handler directly.
                    if (id === 'water' && !aquarelleHasWetPaint.peek()) return;
                    const wasActive = aquarelleActiveTool.peek() === id;
                    setAquarelleToolMenuOpen(false);
                    // 261022-pim: picking a paint tool returns to painting.
                    setAquarelleSelectMode(false);
                    // quick 261121-mtu: the ONE tool-pick seam (same as the row).
                    selectAquarellePaintTool(id);
                    // quick 261122-gys stays true: re-picking the ACTIVE paint
                    // tool restores a drifted medium record; a switch already
                    // applied the record inside the seam.
                    if (wasActive && (id === 'brush' || id === 'watercolor' || id === 'blender')) {
                      pickAquarelleMedium(brushGroupsForTool(id)[0]!);
                    }
                  }}
                >
                  <span class="physics-paint-brush-menu-name">{AQUARELLE_TOOL_LABELS[id]}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {shownResponse !== undefined && responseMenuOpen && responseMenuAnchor !== null ? (
        <div
          ref={responseMenuRef}
          class="physics-paint-brush-menu"
          role="menu"
          aria-label="Brush response"
          data-testid="aquarelle-response-menu"
          style={{
            left: `${menuLeft(responseMenuAnchor)}px`,
            top: `${responseMenuAnchor.top}px`,
            maxHeight: `${menuMaxHeight(responseMenuAnchor)}px`,
            overflowY: 'auto',
          }}
        >
          <div class="physics-paint-brush-menu-list">
            {toolResponses.map((preset) => {
              const active = preset.id === shownResponse.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  class={`physics-paint-brush-menu-item${active ? ' active' : ''}`}
                  data-testid={`aquarelle-response-item-${preset.id}`}
                  title={preset.hint}
                  onClick={() => {
                    setAquarelleResponseMenuOpen(false);
                    // 261029-eur WR-03: leave Select mode before the pick
                    // UNLESS a non-empty selection is armed — the same law
                    // the library card follows.
                    if (!aquarelleSelectionEditActive()) setAquarelleSelectMode(false);
                    void pickAquarelleBrush(preset.id);
                  }}
                >
                  <span class="physics-paint-brush-menu-name">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* quick 261225-hvk: the Blender is brush-carried — its compact tip
          picker rides here (the tips-library texture row), the same strip the
          brush library mounts. */}
      {activeTool === 'blender' ? <WatercolorTextureStrip compact /> : null}

      {/* quick 261231-lng (SPEC §5): the top rack — the leading descriptors
          (Brush size / Max size, supplied by the right panel), then Opacity
          for every bristle tool (2026-11-29 artist's ruling: directly under
          Brush size), then Grain — available under every medium (2026-11-27
          ruling). The Opacity row is the SAME `edgeFade` row the top bar
          reads: stored as transparency, rendered inverted (100 = opaque).
          One rack via rackRows: 2..4 -> rack-knob cells + spacers, a lone
          descriptor -> a full-width LED ladder row. quick 261225-hvk: the
          Blender renders no Grain/Opacity — its fixed pair (Blend strength,
          Dilution) rides the chunk law below. */}
      {props.children}
      {chunkRowSpecs(topDescriptors).map((chunk) => renderDescriptorRow(chunk))}
      {chunkRowSpecs(blenderFixedRows).map((chunk) => renderSliderChunk(chunk))}
      {/* quick 261227-ctf: the Blend context's paint-mask switch — ON (100)
          skips the uBlend blank-paper gate so the Blend reaches blank paper;
          OFF (0) restores the 261226-qeu masked law. Outside the rack
          (quick 261231-lng): it stays a full-width switch row. */}
      {isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask') ? (
        <GlobalSwitch
          label="Ignore paint mask"
          testId="aquarelle-blend-ignore-mask"
          checked={params.blendIgnoreMask >= 50}
          onChange={(on) => {
            const next = on ? 100 : 0;
            onGlobalChange('blendIgnoreMask')(next);
            onGlobalCommit('blendIgnoreMask')(next);
          }}
        />
      ) : null}

      {/* quick 261230-llr: the Paint-tab Dab brush group — an independent
          session-only toggle (never a colour mode) + the five shared photo-tips
          sliders bound to `aquarellePhotoTips`. Visible on the dab-capable
          responses (the 9 Medium bristle responses under Medium, the 11
          watercolor responses under Watercolor), no photo requirement (record
          option (a): the press seam pushes the `() => null` tip source).
          quick 261230-rcz / quick 261230-suy: the group is native-disabled in
          Photo spray only (the spray owns the dab); in Photo reveal the dab
          is live and scatters the reveal print. The reason rides the row
          wrapper. Display-only: the toggle and the five values are never
          written by the lock — leaving the mode re-enables the group with its
          remembered state. */}
      {dabBrushVisible ? (
        <div data-testid="aquarelle-param-group-dabBrush">
          <RuleSectionHeader text="Dab brush" />
          <GlobalSwitch
            label="Dab brush"
            testId="aquarelle-dab-brush-toggle"
            checked={dabBrushOn}
            disabled={dabModeLocked}
            title={dabModeLockedTitle}
            onChange={(next) => setAquarelleDabBrushEnabled(next)}
          />
          {/* quick 261231-lng UAT round 1 (artist): the five sliders hide while
              the Dab brush toggle is off — only the switch row stays. */}
          {dabBrushOn ? chunkRowSpecs(dabRows).map((chunk) => renderSliderChunk(chunk)) : null}
        </div>
      ) : null}

      {groups.map((group) => (
        <div key={group.id} data-testid={`aquarelle-param-group-${group.id}`}>
          <RuleSectionHeader text={group.label} />
          {chunkRowSpecs(
            group.rows.map((row): SliderChunkRow => ({
              id: String(row.key),
              label: row.label,
              value: params[row.key],
              min: row.min,
              max: row.max,
              invert: row.invert === true,
              onChange: onGlobalChange(row.key),
              onCommit: onGlobalCommit(row.key),
            })),
          ).map((chunk) => renderSliderChunk(chunk))}
        </div>
      ))}

      {/* quick 261202-m70: the Save dialog is a fixed local modal
          (module-scope open state); closed it renders nothing. */}
      <AquarelleUserResponseDialog />
    </div>
  );
}
