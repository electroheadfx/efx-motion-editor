import { memo } from 'preact/compat';
import type { ReadonlySignal } from '@preact/signals';
import { Blend, Droplets, Eraser, MemoryStick, Paintbrush, PenTool, Pipette, Spline } from 'lucide-preact';
import { WatercolorToolIcon } from './WatercolorToolIcon';
import type { ComponentChildren } from 'preact';
import moveToolIcon from '../../../assets/physics-paint-ui/icons/move-tool.svg';
import clearCanvasIcon from '../../../assets/physics-paint-ui/icons/clear-canvas-pencil.svg';
import { ForegroundBackgroundSwatch } from '../../sidebar/ForegroundBackgroundSwatch';
import { recordPhysicsPaintPerformanceCounter } from '../performance/physicsPaintPerformanceTrace';
import {
  aquarelleActiveTool,
  aquarelleMemoryModalOpen,
  selectAquarellePaintTool,
  setAquarelleMemoryModalOpen,
} from './aquarelleRecordState';
import { aquarelleHasWetPaint } from './aquarelleWetPaintGate';
import {
  aquarelleSelectMode,
  setAquarelleSelectMode,
  toggleAquarelleSelectMode,
} from './aquarelleStrokeSelection';
import { aquarellePickerActive, toggleAquarellePickerLatched } from './aquarelleColorPicker';
import { exitRailMotionEditing, railMotionSelectedChannel } from './railMotionEditingMode';
import { exitPathEdit, exitVectorPen, toggleVectorPen, vectorPenActive } from './vectorPathSession';
import { SHEET_ID_MEMORY, bringSheetToFront } from './floatingSheetStack';
import type { AquarelleTool } from '@efxlab/efx-watercolor/payload';

export type PhysicsPaintRailAction = 'clear-frame';

export interface PhysicsPaintToolRailItem {
  id: PhysicsPaintRailAction;
  label: string;
  /** Optional hover text; the label stays the short accessible name. */
  tooltip?: string;
  /** SVG asset; omitted when the button renders a lucide component instead. */
  icon?: string;
  kind: 'action';
}

/**
 * 261027-klx: engine-1 removal leaves the shared clear actions. The Brush tool
 * set (Paint / Paint with physics / Erase / Move) and its engine-1 dispatch are
 * gone — Water color is the only paint surface and its tool row (Medium |
 * Watercolor | Water | Blender | Eraser) lives in `WatercolorRail` below.
 * quick-261112: Undo/Redo moved to the top-bar action cluster.
 */
export const PHYSICS_PAINT_TOOL_RAIL_ITEMS: PhysicsPaintToolRailItem[] = [
  { id: 'clear-frame', label: 'Clear current Roto frame', icon: clearCanvasIcon, kind: 'action' },
];

/**
 * 61-25 (UI-01): the Copywriting Contract's Primary CTA, VERBATIM. The pen
 * tooltip is the phase's only teaching surface for the nonstandard draw law,
 * so it lives at module scope — a single named constant cannot drift inline.
 */
const VECTOR_PEN_TOOLTIP =
  'Vector pen (V) — click to place a smooth anchor · hold Alt for a corner · Enter or double-click to finish · click the first anchor to finish there';

/**
 * UI checklist rows 8/9: Water color rail = Brush | Watercolor | Water |
 * Blender | Eraser (quick 261121-mtu added the Watercolor paint tool; 2026-11-27
 * the artist's live ruling gave Watercolor the assembled brush + droplet mark
 * and Water the double Droplets; quick 261225-hvk seats the Blender after
 * Water — shortcut M, Blend glyph). The vector host button keeps PenTool.
 * quick-261112: the Flash-dry action left for the top-bar action cluster.
 */
const WATERCOLOR_RAIL_TOOLS: ReadonlyArray<{
  id: AquarelleTool;
  label: string;
  shortcut?: string;
  Icon: (props: { size?: number }) => ComponentChildren;
  /** Overrides the 18px rail glyph — the composite mark needs the room. */
  iconSize?: number;
}> = Object.freeze([
  // 2026-11-27 (artist's live ruling): the tool reads "Medium" (the
  // acrylic/brush family); the B shortcut is unchanged.
  { id: 'brush', label: 'Medium', shortcut: 'B', Icon: Paintbrush },
  { id: 'watercolor', label: 'Watercolor', shortcut: 'N', Icon: WatercolorToolIcon, iconSize: 24 },
  { id: 'water', label: 'Water', shortcut: 'W', Icon: Droplets },
  { id: 'blender', label: 'Blender', shortcut: 'M', Icon: Blend },
  { id: 'lift', label: 'Eraser', shortcut: 'E', Icon: Eraser },
]);

export function WatercolorRail({
  disabled,
  selectAvailable,
  motionBoundariesAvailable,
  onClearFrame,
  onManualColorChange,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
  operationInFlight,
  onToggleMotionBoundaries,
}: {
  disabled: boolean;
  /** Frame-scoped: the current key must own a Water color script. */
  selectAvailable: ReadonlySignal<boolean>;
  /** 261210-p1l: the active rail's cursor-free motion gate; the leaf reads .value. */
  motionBoundariesAvailable: ReadonlySignal<boolean>;
  onClearFrame: () => void;
  /** 261230-7c0 — the Color accordion manual-colour seam: every live pick
   *  routes through the Studio wrapper (deactivate Auto-color + set color). */
  onManualColorChange?: (color: string) => void;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
  /** 261230-7c0 — operation-in-flight latch gating the swatch trigger
   *  (disabled = railDisabled || operationInFlight?.value === true). */
  operationInFlight?: ReadonlySignal<boolean>;
  /** 261107: deploy the motion lane + re-select the last animated property. */
  onToggleMotionBoundaries: () => void;
}) {
  const active = aquarelleActiveTool.value;
  // 261029-lel: Water only acts on live standing water — grey it while the
  // sheet is dry (a body read here is the sanctioned leaf subscription).
  const wetAvailable = aquarelleHasWetPaint.value;
  // Select/Move is the ONLY active tool while select mode is on; the previous
  // paint tool is shown deselected.
  const selectActive = aquarelleSelectMode.value;
  // 261030-cnq: the armed picker is the active surface too — the paint-tool row
  // renders deselected while it is on, and comes back on release (the picker
  // never changes the paint tool itself).
  const pickerActive = aquarellePickerActive.value;
  // 61-08 (D-05): the vector pen is a HOST tool — its own session latch, and
  // one of the rail's mutually exclusive active surfaces.
  const penActive = vectorPenActive.value;
  // 261107 UAT: animate mode is "one motion property selected". The tool is
  // the latch over that state — pressing it while a property is selected
  // leaves animate mode; pressing it otherwise deploys the lane and
  // re-selects the last property. Paint picks leave animate mode TOO but keep
  // the lane deployed, so painting with the lanes open is the normal path.
  const motionBoundaryActive = railMotionSelectedChannel.value !== null;
  // 261210-p1l: the entry exists only for a keyed motion rail (cursor-free gate).
  const motionBoundariesVisible = motionBoundariesAvailable.value;
  // 2026-12-07: the Memory sheet's open latch — the bottom button lights while
  // it is up (a narrow leaf subscription; the modal owns its own state).
  const memoryOpen = aquarelleMemoryModalOpen.value;
  const railDisabled = disabled;
  // 261230-7c0: the swatch trigger also disables while an operation is in flight.
  const swatchDisabled = railDisabled || operationInFlight?.value === true;
  const clearItem = PHYSICS_PAINT_TOOL_RAIL_ITEMS.find((item) => item.id === 'clear-frame')!;
  return (
    <nav class="physics-paint-tool-rail" aria-label="Water color tools">
      {WATERCOLOR_RAIL_TOOLS.map(({ id, label, shortcut, Icon, iconSize }) => {
        // 261107 UAT: the rail shows ONE active surface. While Motion
        // boundaries (animate mode) is on, the paint row renders deselected.
        const isActive = !selectActive && !pickerActive && !motionBoundaryActive && !penActive && active === id;
        const waterGated = id === 'water' && !wetAvailable;
        return (
          <button
            key={id}
            type="button"
            class={`physics-paint-icon-button${isActive ? ' active' : ''}`}
            disabled={railDisabled || (id === 'water' && !wetAvailable)}
            title={waterGated ? 'Water (W) — needs standing water' : shortcut ? `${label} (${shortcut})` : label}
            aria-label={label}
            aria-pressed={isActive}
            onClick={() => {
              // Defense in depth: a programmatic click must not select Water
              // while the sheet is dry (261029-lel).
              if (id === 'water' && !aquarelleHasWetPaint.peek()) return;
              // 61-08 (D-06): a paint tool press leaves the vector pen and ends
              // path edit — the four input surfaces are mutually exclusive.
              exitVectorPen();
              exitPathEdit();
              setAquarelleSelectMode(false);
              // quick 261121-mtu: the ONE tool-pick seam — a Watercolor press
              // also binds the watercolor family and medium; Brush keeps both.
              selectAquarellePaintTool(id);
            }}
          >
            <Icon size={iconSize ?? 18} />
          </button>
        );
      })}
      {/* 61-08 (D-05 / C-01): the vector pen is a fifth, separated HOST tool —
          outside WATERCOLOR_RAIL_TOOLS and the `AquarelleTool` union, so
          latching it never changes the paint tool. D-06: this button always
          means DRAW; path edit is a distinct state entered elsewhere. */}
      <div class="physics-paint-rail-separator" aria-hidden="true" />
      <button
        type="button"
        class={`physics-paint-icon-button${penActive ? ' active' : ''}`}
        data-testid="aquarelle-vector-pen-toggle"
        disabled={railDisabled}
        title={VECTOR_PEN_TOOLTIP}
        aria-label="Vector pen"
        aria-pressed={penActive}
        onClick={() => toggleVectorPen()}
      >
        <PenTool size={18} />
      </button>
      {/* 261030-cnq: the color picker. A HOST tool — deliberately outside
          WATERCOLOR_RAIL_TOOLS and the `AquarelleTool` union, so latching it
          never changes the paint tool and unlatching is "back to the previous
          tool". A paint-tool key (A/B/W/P/E) or Select entry disarms it. */}
      <button
        type="button"
        class={`physics-paint-icon-button${pickerActive ? ' active' : ''}`}
        data-testid="aquarelle-picker-toggle"
        disabled={railDisabled}
        title="Picker (I) — click the canvas to sample the color under the cursor · hold Alt for a temporary picker"
        aria-label="Picker"
        aria-pressed={pickerActive}
        onClick={() => {
          setAquarelleSelectMode(false);
          // 261107 UAT: sampling leaves animate mode so the boundary cannot
          // swallow the pick.
          if (!pickerActive) exitRailMotionEditing();
          toggleAquarellePickerLatched();
        }}
      >
        <Pipette size={18} />
      </button>
      {/* 261022-pim: Move/Select toggle. While on, an overlay above the sheet
          outlines every recorded stroke of the frame and blocks painting. */}
      <button
        type="button"
        class={`physics-paint-icon-button${selectActive ? ' active' : ''}`}
        data-testid="aquarelle-select-toggle"
        disabled={railDisabled || !selectAvailable.value}
        title="Select (A) — click or A toggles Select on/off and returns to the previous tool · Shift+A enters Select and selects every stroke (press again to deselect all) · Tab cycles the filter Paint → Eraser → All while Select is on · Drag moves the selected stroke · Corner handles scale · Edge handles resize width or height · Top handle rotates · Backspace deletes the selected stroke · < sends the selected stroke one step back · > one step forward"
        aria-label="Select"
        aria-pressed={selectActive}
        onClick={() => toggleAquarelleSelectMode()}
      >
        <img src={moveToolIcon} alt="" aria-hidden="true" />
      </button>
      {/* 261107 UAT: the Motion boundaries host tool. It deploys the selected
          rail's Motion lane and re-selects the last animated property, so the
          lane can stay open while Paint keeps drawing; the canvas boundary
          appears only for the selected property (animate mode).
          261210-p1l: the entry renders only when the active rail resolves to a
          motion record with at least one keyed channel — the exact
          precondition the Studio handler needs to succeed. */}
      {motionBoundariesVisible && (
        <button
          type="button"
          class={`physics-paint-icon-button${motionBoundaryActive ? ' active' : ''}`}
          data-testid="aquarelle-motion-boundary-toggle"
          disabled={railDisabled}
          title={motionBoundaryActive
            ? 'Motion boundaries — editing the selected property; click again to leave motion mode'
            : 'Motion boundaries — deploy the motion lane and select the last property. Pick a channel in the sidebar to animate it.'}
          aria-label="Motion boundaries"
          aria-pressed={motionBoundaryActive}
          onClick={onToggleMotionBoundaries}
        >
          <Spline size={18} />
        </button>
      )}
      {/* 261018-cy1 / quick-261112: Undo/Redo, Flash-dry and re-render moved
          to the top-bar action cluster; Trash stays the rail's clear action. */}
      <button
        type="button"
        class="physics-paint-icon-button"
        disabled={railDisabled}
        title={`${clearItem.label} (C — asks to confirm)`}
        aria-label="Trash"
        onClick={onClearFrame}
      >
        <img src={clearItem.icon} alt="" aria-hidden="true" />
      </button>
      <div style={{ marginTop: '8px' }}>
        <ForegroundBackgroundSwatch
          onManualColorChange={onManualColorChange}
          photoSourceAvailable={photoSourceAvailable}
          photoRevealFollowOpacity={photoRevealFollowOpacity}
          disabled={swatchDisabled}
        />
      </div>
      {/* 2026-12-07: the Memory sheet's ONE entry point — pinned to the bottom
          of the rail. Re-clicking toggles it closed (the artist's ruling);
          the sheet's own X and Escape close it too. The gauge is read-only;
          the purge actions stay disabled with the rest of the rail's actions
          while the Studio locks controls. */}
      <div style={{ marginTop: 'auto' }}>
        <button
          type="button"
          class={`physics-paint-icon-button${memoryOpen ? ' active' : ''}`}
          data-testid="aquarelle-memory-toggle"
          disabled={railDisabled}
          title="Memory — script-memory gauge and purge"
          aria-label="Memory"
          aria-pressed={memoryOpen}
          onClick={() => {
            const next = !aquarelleMemoryModalOpen.peek();
            // The open is the Textures-trigger precedent: raise the sheet so
            // its front-only Escape gate is live before the first press inside.
            if (next) bringSheetToFront(SHEET_ID_MEMORY);
            setAquarelleMemoryModalOpen(next);
          }}
        >
          <MemoryStick size={18} />
        </button>
      </div>
    </nav>
  );
}

export interface PhysicsPaintToolRailProps {
  /** quick-261026-odd — gates Water color Select; the current key must own a script. */
  selectAvailable: ReadonlySignal<boolean>;
  /** 261210-p1l: gates the Motion boundaries entry — the active rail must carry keyed motion. */
  motionBoundariesAvailable: ReadonlySignal<boolean>;
  disabled?: boolean;
  onClearFrame: () => void;
  /** 261230-7c0 — the Color accordion manual-colour seam: every live pick
   *  routes through the Studio wrapper (deactivate Auto-color + set color). */
  onManualColorChange?: (color: string) => void;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
  /** 261230-7c0 — operation-in-flight latch gating the swatch trigger
   *  (disabled = railDisabled || operationInFlight?.value === true). */
  operationInFlight?: ReadonlySignal<boolean>;
  /** 261107: deploy the motion lane + re-select the last animated property. */
  onToggleMotionBoundaries: () => void;
}

// 38-11: the rail is wrapped in preact/compat memo — a startFrame-only Studio
// render feeds referentially stable props (38-11 identity memo in the Studio),
// the default shallow compare returns equal, and Preact skips this subtree.
// quick-261112: Undo/Redo, re-render and Flash-dry left for the top-bar action
// cluster — the rail keeps tools, the latches and the clear action.
function PhysicsPaintToolRailImpl({
  selectAvailable,
  motionBoundariesAvailable,
  disabled = false,
  onClearFrame,
  onManualColorChange,
  photoSourceAvailable,
  photoRevealFollowOpacity,
  operationInFlight,
  onToggleMotionBoundaries,
}: PhysicsPaintToolRailProps) {
  recordPhysicsPaintPerformanceCounter('render.toolRailImpl');
  // 261027-klx: Water color is the only module — the rail is the aquarelle
  // tool row plus Move/Select and the shared clear action.
  return (
    <WatercolorRail
      disabled={disabled}
      selectAvailable={selectAvailable}
      motionBoundariesAvailable={motionBoundariesAvailable}
      onClearFrame={onClearFrame}
      onManualColorChange={onManualColorChange}
      photoSourceAvailable={photoSourceAvailable}
      photoRevealFollowOpacity={photoRevealFollowOpacity}
      operationInFlight={operationInFlight}
      onToggleMotionBoundaries={onToggleMotionBoundaries}
    />
  );
}

export const PhysicsPaintToolRail = memo(PhysicsPaintToolRailImpl);
