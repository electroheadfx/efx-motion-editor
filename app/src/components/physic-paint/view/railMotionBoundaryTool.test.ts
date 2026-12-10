// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * 261107 UAT — the Motion boundaries tool and the animate-mode gate.
 *
 * Laws pinned here:
 *   - the left rail carries the Motion boundaries host toggle;
 *   - deploying a lane alone never arms the canvas boundary; ONE selected
 *     property (highlighted white in the pinned header) does;
 *   - picking a paint/select/picker tool leaves animate mode but keeps the
 *     lane deployed, so painting with the lanes open is the normal path.
 */

const rail = readFileSync(fileURLToPath(new URL('./PhysicsPaintToolRail.tsx', import.meta.url)), 'utf8');
const editing = readFileSync(fileURLToPath(new URL('./railMotionEditingMode.ts', import.meta.url)), 'utf8');
const recordState = readFileSync(fileURLToPath(new URL('./aquarelleRecordState.ts', import.meta.url)), 'utf8');
const selectState = readFileSync(fileURLToPath(new URL('./aquarelleStrokeSelection.ts', import.meta.url)), 'utf8');
const strip = readFileSync(fileURLToPath(new URL('./PhysicsPaintWorkflowStrip.tsx', import.meta.url)), 'utf8');
const hook = readFileSync(fileURLToPath(new URL('../hooks/useRotoTimelineActions.ts', import.meta.url)), 'utf8');

describe('Motion boundaries tool (261107 UAT)', () => {
  it('renders the host toggle in the left rail and mirrors animate mode', () => {
    expect(rail).toContain('data-testid="aquarelle-motion-boundary-toggle"');
    expect(rail).toContain('aria-label="Motion boundaries"');
    expect(rail).toContain('aria-pressed={motionBoundaryActive}');
    // 261210-p1l: the glyph is the lucide Spline animation path.
    expect(rail).toContain('<Spline size={18} />');
    expect(rail).not.toContain('Scan');
    expect(rail).toContain('onClick={onToggleMotionBoundaries}');
    expect(rail).toContain('const motionBoundaryActive = railMotionSelectedChannel.value !== null;');
  });

  it('paint, select and picker picks leave animate mode so the brush is never blocked', () => {
    expect(recordState).toMatch(/export function setAquarelleTool[\s\S]*?exitRailMotionEditing\(\)/);
    expect(selectState).toMatch(/if \(on\) \{\s*disarmAquarellePicker\(\);\s*exitRailMotionEditing\(\);/);
    expect(rail).toContain('if (!pickerActive) exitRailMotionEditing();');
  });

  it('keeps the rail exclusive — animate mode never lights a second tool', () => {
    // The paint row renders deselected while Motion boundaries is active.
    // 61-08 (D-05): the vector pen joins the one-active-surface law.
    expect(rail).toContain(
      '!selectActive && !pickerActive && !motionBoundaryActive && !penActive && active === id',
    );
    // Entering animate mode retires Select and the picker on BOTH entry paths:
    // the rail tool (Studio handler) and the property click (strip).
    const studio = readFileSync(fileURLToPath(new URL('../PhysicsPaintStudio.tsx', import.meta.url)), 'utf8');
    expect(studio).toMatch(/setAquarelleSelectMode\(false\);\s*disarmAquarellePicker\(\);\s*selectRailMotionChannel\(channel\);/);
    expect(strip).toMatch(/setAquarelleSelectMode\(false\);\s*disarmAquarellePicker\(\);\s*toggleRailMotionChannelSelection\(channel\);/);
  });

  it('the canvas gizmo needs ONE present draggable channel — an open block alone is not enough', () => {
    // 261107-qgj added the ONE close-path symbol to the same import.
    expect(hook).toContain(
      "import { exitRailMotionEditing, railMotionSelectedChannel } from '../view/railMotionEditingMode';",
    );
    expect(hook).toMatch(/const selectedChannel = railMotionSelectedChannel\.value;/);
    expect(hook).toMatch(/if \(selectedChannel === null \|\| selectedChannel === 'opacity'\) return null;/);
    expect(hook).toContain('if (!resolveMotionChannelPresence(state.record.channels)[selectedChannel]) return null;');
    expect(hook).toContain('selectedChannel,');
  });

  it('the pinned header rows write that same single animate-mode state', () => {
    expect(editing).toContain('export const railMotionSelectedChannel');
    expect(editing).toContain('export const railMotionLastSelectedChannel');
    expect(strip).toContain('const selectedMotionChannel = railMotionSelectedChannel.value;');
    expect(strip).toContain('selectedChannel: selectedMotionChannel');
    expect(strip).toMatch(/onSelectChannel: \(channel\) => \{[\s\S]*?toggleRailMotionChannelSelection\(channel\);/);
  });
});

// 261210-p1l: the Motion boundaries tool's visibility gate. It is a
// cursor-free, identity-stable computed beside animateAvailability — the
// button only exists when the active rail resolves to a motion record with at
// least one keyed channel (the exact precondition handleToggleMotionBoundaries
// needs to succeed).
describe('Motion boundaries visibility gate (quick 261210-p1l)', () => {
  it('is a cursor-free computed over readActiveRailMotionContext, exposed by the hook', () => {
    const gateStart = hook.indexOf('const motionBoundariesAvailable');
    expect(gateStart).toBeGreaterThan(-1);
    const gateEnd = hook.indexOf('const motionCommandFacts', gateStart);
    expect(gateEnd).toBeGreaterThan(gateStart);
    const gate = hook.slice(gateStart, gateEnd);
    // The handler's exit branch precedes rail resolution: animate mode on means
    // the press succeeds (it leaves animate mode), so the entry must stay
    // visible even when no rail/record resolves (UAT 2026-12-10 fix).
    expect(gate).toContain('if (railMotionSelectedChannel.value !== null) return true;');
    // Signal reads happen unconditionally BEFORE the resolver chain, so the
    // computed's dependency set never depends on which branch ran (UAT
    // 2026-12-10: a short-circuited chain left a stale false cached).
    const subscribeAt = gate.indexOf('latest.getMotionBlockRailIdentity?.() ?? null');
    const resolveAt = gate.indexOf('readActiveRailMotionContext(latest, blockIdentity)');
    expect(subscribeAt).toBeGreaterThan(-1);
    expect(resolveAt).toBeGreaterThan(subscribeAt);
    // The OPEN motion block is the gate's identity — the rail whose lanes the
    // timeline shows.
    expect(gate).toContain('const latest = motionBoundariesInputHolder.current;');
    expect(gate).toContain('if (context === null || context.record === null) return false;');
    expect(gate).toContain('const presence = resolveMotionChannelPresence(context.record.channels);');
    expect(gate).toContain('RAIL_MOTION_DISPLAY_LANE_ORDER.some((laneId) => presence[laneId])');
    expect(gate).not.toContain('getCurrentAppFrame');
    // The hook return object exposes the rail's future signal prop.
    expect(hook).toContain('motionBoundariesAvailable,');
  });

  it('renders the rail entry from the gate and wires the Studio memo by identity', () => {
    // The rail leaf reads .value in its body and renders the button only when
    // the gate is true; every shipped attribute stays as before.
    expect(rail).toContain('const motionBoundariesVisible = motionBoundariesAvailable.value;');
    expect(rail).toContain('{motionBoundariesVisible && (');
    // The Studio passes the stable computed object through the 38-11 memo —
    // never a .value read in the Studio body.
    const studio = readFileSync(fileURLToPath(new URL('../PhysicsPaintStudio.tsx', import.meta.url)), 'utf8');
    expect(studio).toContain('motionBoundariesAvailable: rotoTimelineActions.motionBoundariesAvailable,');
    expect(studio).toContain('watercolorMoveAvailable, rotoTimelineActions.motionBoundariesAvailable,');
  });
});
