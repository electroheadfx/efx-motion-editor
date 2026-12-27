// ============================================================
//  Phase 64 (MED-09 / MED-10 / MED-11 / MED-12) — one-write
//  medium application in the live params bag.
//
//  Laws pinned here:
//   1. viscosity, body and emboss join the interface, the key list
//      and the defaults (0), so the record loop and the selection
//      write allowlist both gain them. 64-22 adds feather (0),
//      pickup (100 — 261119-pod D-A), refill (60) and wetSeconds (7).
//      The four EXPLICIT records keep pickup 60 (D-A is the neutral
//      medium's default, not a blanket rewrite).
//   2. applyAquarelleMedium is ONE spread assignment plus one id
//      write — never a per-key setter cascade, never the
//      selection-edit path, never size, never lift.
//   3. A re-pick re-applies a drifted record; an identical re-pick
//      writes nothing; an unknown id is a no-op.
//   4. A medium switch never touches an already-recorded stroke.
//
//  Assertion style: scalar predicates so diagnostics stay compact.
// ============================================================

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MEDIUM_ID, toEngineParams } from '@efxlab/efx-watercolor';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import {
  AQUARELLE_GLOBAL_KEYS,
  DEFAULT_AQUARELLE_PARAMS,
  aquarelleParams,
  aquarelleSelectedMediumId,
  applyAquarelleMedium,
  getRecordedAquarelleStroke,
  recordAquarelleStroke,
  resetAquarelleRecordState,
  setAquarelleParam,
  snapshotAquarelleRecord,
  updateAquarelleStrokesInScript,
} from './aquarelleRecordState';

const HERE = dirname(fileURLToPath(import.meta.url));
const STORE_SOURCE = readFileSync(resolve(HERE, 'aquarelleRecordState.ts'), 'utf8');

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(options: {
  points: readonly AquarellePoint[];
  playFrame: number;
  size?: number;
}): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: options.size ?? 12 },
    brushId: 'round',
    points: options.points,
    timestamp: 0,
  };
}

/** Count effective writes to a signal (subscribe fires once on attach, then per change). */
function countBagWrites(): { count: () => number; stop: () => void } {
  let count = 0;
  const dispose = aquarelleParams.subscribe(() => {
    count += 1;
  });
  count = 0;
  return { count: () => count, stop: dispose };
}

function countIdWrites(): { count: () => number; stop: () => void } {
  let count = 0;
  const dispose = aquarelleSelectedMediumId.subscribe(() => {
    count += 1;
  });
  count = 0;
  return { count: () => count, stop: dispose };
}

/** The production source of `applyAquarelleMedium`, sliced to its own body. */
function applierSource(): string {
  const start = STORE_SOURCE.indexOf('export function applyAquarelleMedium(');
  expect(start, 'applyAquarelleMedium must exist in the store').toBeGreaterThanOrEqual(0);
  const end = STORE_SOURCE.indexOf('\n}', start);
  expect(end, 'applyAquarelleMedium must have a recognizable body').toBeGreaterThan(start);
  return STORE_SOURCE.slice(start, end);
}

beforeEach(() => {
  resetAquarelleRecordState();
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleSelectedMediumId.value = DEFAULT_MEDIUM_ID;
});

describe('the medium keys in the live bag', () => {
  it('carries viscosity, body and emboss in the key list and the defaults', () => {
    expect(AQUARELLE_GLOBAL_KEYS).toContain('viscosity');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('body');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('emboss');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('reliefReplace');
    // quick 261222-vo7: the edge-thickness ridge rides the same list.
    expect(AQUARELLE_GLOBAL_KEYS).toContain('reliefEdge');
    // quick 261225-gdd: the pressure→thickness gain rides the same list.
    expect(AQUARELLE_GLOBAL_KEYS).toContain('reliefPressure');
    expect(DEFAULT_AQUARELLE_PARAMS.viscosity).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.body).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.emboss).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.reliefReplace).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.reliefEdge).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.reliefPressure).toBe(50);
    expect(aquarelleParams.value.viscosity).toBe(0);
    expect(aquarelleParams.value.body).toBe(0);
    expect(aquarelleParams.value.emboss).toBe(0);
    expect(aquarelleParams.value.reliefReplace).toBe(0);
    expect(aquarelleParams.value.reliefEdge).toBe(0);
    expect(aquarelleParams.value.reliefPressure).toBe(50);
  });

  // quick 261225-hvk: the Blender's two canonical globals ride the same list —
  // after reliefPressure, 0..100 with a 50 default, snapshot and bag alike.
  // quick 261227-ctf: the Blend paint-mask option (blendIgnoreMask) joins the
  // list directly after dilution, default 100 (ON), snapshot and bag alike.
  it('carries blendStrength and dilution in the key list and the defaults', () => {
    expect(AQUARELLE_GLOBAL_KEYS).toContain('blendStrength');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('dilution');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('blendIgnoreMask');
    expect(AQUARELLE_GLOBAL_KEYS.indexOf('blendStrength')).toBe(
      AQUARELLE_GLOBAL_KEYS.indexOf('reliefPressure') + 1,
    );
    expect(AQUARELLE_GLOBAL_KEYS.indexOf('dilution')).toBe(
      AQUARELLE_GLOBAL_KEYS.indexOf('blendStrength') + 1,
    );
    expect(AQUARELLE_GLOBAL_KEYS.indexOf('blendIgnoreMask')).toBe(
      AQUARELLE_GLOBAL_KEYS.indexOf('dilution') + 1,
    );
    expect(DEFAULT_AQUARELLE_PARAMS.blendStrength).toBe(50);
    expect(DEFAULT_AQUARELLE_PARAMS.dilution).toBe(50);
    expect(DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask).toBe(100);
    expect(aquarelleParams.value.blendStrength).toBe(50);
    expect(aquarelleParams.value.dilution).toBe(50);
    expect(aquarelleParams.value.blendIgnoreMask).toBe(100);
    const fresh = snapshotAquarelleRecord();
    expect(fresh.params.blendStrength).toBe(50);
    expect(fresh.params.dilution).toBe(50);
    expect(fresh.params.blendIgnoreMask).toBe(100);
  });

  // 64-22 (D-22, §3.1, §6): Feather, Pickup and Refill are canonical globals
  // and wetSeconds rides the recorded bag. They enter through the SAME key
  // list, so the record loop and the selection write allowlist both carry them.
  it('carries feather, pickup, refill and wetSeconds in the key list and the defaults', () => {
    expect(AQUARELLE_GLOBAL_KEYS).toContain('feather');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('pickup');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('refill');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('wetSeconds');
    // 2026-11-28 (Fibers): the four Fiber keys ride the same list —
    // 20 + fiberWarp / fiberLine / fiberCell / fiberValue.
    // quick 261128-r9p: the Edge-blur pair adds two more — 24 + 2 = 26.
    // quick 261220-owk: the progressive Replace adds one more — 27.
    // quick 261222-vo7: the edge-thickness ridge adds one more — 28.
    // quick 261225-gdd: the pressure→thickness gain adds one more — 29.
    // quick 261225-hvk: the blender pair adds two more — 31.
    // quick 261227-ctf: the Blend paint-mask option adds one more — 32.
    expect(AQUARELLE_GLOBAL_KEYS).toHaveLength(32);
    expect(DEFAULT_AQUARELLE_PARAMS.feather).toBe(0);
    // 261119-pod (D-A): Pickup opens at 100 — the reference's §6 default.
    expect(DEFAULT_AQUARELLE_PARAMS.pickup).toBe(100);
    expect(DEFAULT_AQUARELLE_PARAMS.refill).toBe(60);
    expect(DEFAULT_AQUARELLE_PARAMS.wetSeconds).toBe(7);
    expect(aquarelleParams.value.feather).toBe(0);
    expect(aquarelleParams.value.pickup).toBe(100);
    expect(aquarelleParams.value.refill).toBe(60);
    expect(aquarelleParams.value.wetSeconds).toBe(7);
  });

  // 261119-pod (D-A): Pickup opens at 100 in the app's fresh-session record,
  // the live bag and every per-stroke snapshot. The app value is load-bearing:
  // a fresh Studio stroke's recorded bag comes from DEFAULT_AQUARELLE_PARAMS,
  // so the engine default alone would never reach a live stroke.
  it('opens Pickup at 100 (D-A) in the defaults, the bag and the snapshot', () => {
    expect(DEFAULT_AQUARELLE_PARAMS.pickup).toBe(100);
    expect(aquarelleParams.value.pickup).toBe(100);
    expect(snapshotAquarelleRecord().params.pickup).toBe(100);
  });

  // Spec 10 (Edge transparency / Edge falloff): both are canonical globals on
  // the SAME key list, so the record loop and the selection write allowlist
  // carry them like every other medium key.
  it('carries edgeFade and edgeFalloff in the key list, the defaults and the snapshot', () => {
    expect(AQUARELLE_GLOBAL_KEYS).toContain('edgeFade');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('edgeFalloff');
    expect(DEFAULT_AQUARELLE_PARAMS.edgeFade).toBe(0);
    expect(DEFAULT_AQUARELLE_PARAMS.edgeFalloff).toBe(50);
    expect(aquarelleParams.value.edgeFade).toBe(0);
    expect(aquarelleParams.value.edgeFalloff).toBe(50);
    const fresh = snapshotAquarelleRecord();
    expect(fresh.params.edgeFade).toBe(0);
    expect(fresh.params.edgeFalloff).toBe(50);
    setAquarelleParam('edgeFade', 35);
    setAquarelleParam('edgeFalloff', 90);
    const snapped = snapshotAquarelleRecord();
    expect(snapped.params.edgeFade).toBe(35);
    expect(snapped.params.edgeFalloff).toBe(90);
  });

  // Spec 11 (Feather noise / Feather falloff): the pair rides the SAME key
  // list, defaults and snapshot as every other medium key.
  it('carries featherNoise and featherFalloff in the key list, the defaults and the snapshot', () => {
    expect(AQUARELLE_GLOBAL_KEYS).toContain('featherNoise');
    expect(AQUARELLE_GLOBAL_KEYS).toContain('featherFalloff');
    expect(DEFAULT_AQUARELLE_PARAMS.featherNoise).toBe(20);
    expect(DEFAULT_AQUARELLE_PARAMS.featherFalloff).toBe(50);
    expect(aquarelleParams.value.featherNoise).toBe(20);
    expect(aquarelleParams.value.featherFalloff).toBe(50);
    const fresh = snapshotAquarelleRecord();
    expect(fresh.params.featherNoise).toBe(20);
    expect(fresh.params.featherFalloff).toBe(50);
    setAquarelleParam('featherNoise', 60);
    setAquarelleParam('featherFalloff', 20);
    const snapped = snapshotAquarelleRecord();
    expect(snapped.params.featherNoise).toBe(60);
    expect(snapped.params.featherFalloff).toBe(20);
  });

  it('keeps the bag at exactly the thirty-two canonical keys', () => {
    // 2026-11-28 (Fibers): the four Fiber keys.
    // quick 261128-r9p: the Edge-blur pair, sorted beside the edge keys.
    // quick 261225-hvk: the Blender's Blend strength and Dilution pair.
    // quick 261227-ctf: the Blend paint-mask option (blendIgnoreMask), sorted
    // between bleed and blendStrength.
    expect(Object.keys(aquarelleParams.value).sort()).toEqual([
      'bleed',
      'blendIgnoreMask',
      'blendStrength',
      'body',
      'dilution',
      'dry',
      'edge',
      'edgeBlur',
      'edgeBlurFalloff',
      'edgeFade',
      'edgeFalloff',
      'emboss',
      'feather',
      'featherFalloff',
      'featherNoise',
      'fiberCell',
      'fiberLine',
      'fiberValue',
      'fiberWarp',
      'flow',
      'granulation',
      'lift',
      'load',
      'pickup',
      'refill',
      'reliefEdge',
      'reliefPressure',
      'reliefReplace',
      'size',
      'viscosity',
      'water',
      'wetSeconds',
    ]);
  });

  it('records the four new keys in the per-stroke snapshot', () => {
    const fresh = snapshotAquarelleRecord();
    expect(fresh.params.feather).toBe(0);
    // 261119-pod (D-A): a fresh snapshot carries the new Pickup default.
    expect(fresh.params.pickup).toBe(100);
    expect(fresh.params.refill).toBe(60);
    expect(fresh.params.wetSeconds).toBe(7);
    setAquarelleParam('feather', 35);
    setAquarelleParam('pickup', 80);
    setAquarelleParam('refill', 15);
    setAquarelleParam('wetSeconds', 12);
    const snapped = snapshotAquarelleRecord();
    expect(snapped.params.feather).toBe(35);
    expect(snapped.params.pickup).toBe(80);
    expect(snapped.params.refill).toBe(15);
    expect(snapped.params.wetSeconds).toBe(12);
  });

  it('records all four keys in the per-stroke snapshot', () => {
    const fresh = snapshotAquarelleRecord();
    expect(fresh.params.viscosity).toBe(0);
    expect(fresh.params.body).toBe(0);
    expect(fresh.params.emboss).toBe(0);
    expect(fresh.params.reliefReplace).toBe(0);
    expect(fresh.params.reliefEdge).toBe(0);
    // quick 261225-gdd: the pressure→thickness gain opens at the neutral 50.
    expect(fresh.params.reliefPressure).toBe(50);
    setAquarelleParam('viscosity', 40);
    setAquarelleParam('body', 60);
    setAquarelleParam('emboss', 20);
    setAquarelleParam('reliefReplace', 60);
    setAquarelleParam('reliefEdge', 75);
    setAquarelleParam('reliefPressure', 75);
    const snapped = snapshotAquarelleRecord();
    expect(snapped.params.viscosity).toBe(40);
    expect(snapped.params.body).toBe(60);
    expect(snapped.params.emboss).toBe(20);
    expect(snapped.params.reliefReplace).toBe(60);
    expect(snapped.params.reliefEdge).toBe(75);
    expect(snapped.params.reliefPressure).toBe(75);
  });

  it('maps a pre-milestone recorded bag to the neutral defaults', () => {
    const legacy = {
      size: 12,
      water: 50,
      load: 50,
      flow: 50,
      bleed: 50,
      dry: 50,
      edge: 50,
      granulation: 50,
      lift: 22,
    };
    expect(toEngineParams(legacy).viscosity).toBe(0);
    expect(toEngineParams(legacy).body).toBe(0);
    expect(toEngineParams(legacy).emboss).toBe(0);
    // quick 261222-vo7: the edge ridge falls back to the neutral 0 (no rim).
    expect(toEngineParams(legacy).reliefEdge).toBe(0);
    // quick 261225-gdd: the pressure→thickness gain falls back to the neutral 0.5.
    expect(toEngineParams(legacy).reliefPressure).toBe(0.5);
    // 64-22: the reference's three controls replay at their §6 defaults and
    // wetSeconds at its 7-second fallback — never undefined, never NaN.
    expect(toEngineParams(legacy).feather).toBe(0);
    // 261119-pod (D-A): the §6 pickup default is 1.0 engine / 100 canonical.
    expect(toEngineParams(legacy).pickup).toBe(1);
    expect(toEngineParams(legacy).refill).toBe(0.6);
    expect(toEngineParams(legacy).wetSeconds).toBe(7);
    // Spec 10: the pair falls back to the canonical 0 / 50 (engine 0 / 0.5).
    expect(toEngineParams(legacy).edgeFade).toBe(0);
    expect(toEngineParams(legacy).edgeFalloff).toBe(0.5);
  });

  it('accepts a medium-key patch in the selection-edit allowlist', () => {
    recordAquarelleStroke(8101, stroke({ points: [point(0.2, 0.6)], playFrame: 71, size: 12 }));
    expect(updateAquarelleStrokesInScript([8101], { params: { viscosity: 40 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.viscosity).toBe(40);
    expect(updateAquarelleStrokesInScript([8101], { params: { body: 55 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.body).toBe(55);
    expect(updateAquarelleStrokesInScript([8101], { params: { emboss: 20 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.emboss).toBe(20);
    // 64-22: the three exposed globals ride the same allowlist.
    expect(updateAquarelleStrokesInScript([8101], { params: { feather: 30 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.feather).toBe(30);
    expect(updateAquarelleStrokesInScript([8101], { params: { pickup: 75 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.pickup).toBe(75);
    expect(updateAquarelleStrokesInScript([8101], { params: { refill: 45 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.refill).toBe(45);
    expect(updateAquarelleStrokesInScript([8101], { params: { wetSeconds: 12 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.wetSeconds).toBe(12);
    // Spec 10: the two edge knobs ride the same write allowlist.
    expect(updateAquarelleStrokesInScript([8101], { params: { edgeFade: 45 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.edgeFade).toBe(45);
    expect(updateAquarelleStrokesInScript([8101], { params: { edgeFalloff: 80 } })).toBe(1);
    expect(getRecordedAquarelleStroke(8101)!.params.edgeFalloff).toBe(80);
  });
});

describe('applyAquarelleMedium', () => {
  it('opens on the neutral medium', () => {
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
  });

  it('applies a whole record in exactly one bag write', () => {
    setAquarelleParam('size', 77);
    setAquarelleParam('lift', 33);
    const bag = countBagWrites();
    applyAquarelleMedium('acrylic');
    expect(bag.count(), 'one spread assignment, not a per-key cascade').toBe(1);
    bag.stop();
    expect(aquarelleParams.value.water).toBe(26);
    expect(aquarelleParams.value.load).toBe(100);
    expect(aquarelleParams.value.flow).toBe(60);
    expect(aquarelleParams.value.bleed).toBe(22);
    expect(aquarelleParams.value.dry).toBe(70);
    expect(aquarelleParams.value.edge).toBe(65);
    expect(aquarelleParams.value.granulation).toBe(25);
    expect(aquarelleParams.value.viscosity).toBe(90);
    // quick 261124-iq9: the acrylic record is DISPLAYED as Gouache; Body 100
    // keeps the visible cover (any Body above 0 takes the coverage composite).
    expect(aquarelleParams.value.body).toBe(100);
    expect(aquarelleParams.value.emboss).toBe(0);
    // 64-22 / Spec 10 / Spec 11: all eighteen medium keys land in the one write.
    expect(aquarelleParams.value.feather).toBe(85);
    expect(aquarelleParams.value.pickup).toBe(100);
    expect(aquarelleParams.value.refill).toBe(0);
    expect(aquarelleParams.value.wetSeconds).toBe(12);
    expect(aquarelleParams.value.edgeFade, 'no transparency on the shipped edge').toBe(0);
    expect(aquarelleParams.value.edgeFalloff, 'the linear falloff shape').toBe(50);
    expect(aquarelleParams.value.featherNoise, 'the shipped base look is 20').toBe(20);
    expect(aquarelleParams.value.featherFalloff, 'the linear opening shape').toBe(50);
    expect(aquarelleParams.value.size, 'a medium never resizes the brush').toBe(77);
    expect(aquarelleParams.value.lift, 'a medium never changes the eraser').toBe(33);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
  });

  it('writes the selected id once per switch', () => {
    const ids = countIdWrites();
    applyAquarelleMedium('acrylic');
    expect(ids.count()).toBe(1);
    ids.stop();
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
  });

  // quick 261121-mtu (decision B): the acrylic record fixes Refill 0 — its
  // row is hidden, but the KEY still carries the value — while the neutral
  // record keeps 60 (hidden for watercolor too, and NOT zeroed there).
  it('carries Refill 0 for acrylic and 60 for watercolor (decision B)', () => {
    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.refill, 'acrylic fixes Refill 0').toBe(0);
    applyAquarelleMedium('watercolor');
    expect(aquarelleParams.value.refill, 'the neutral record keeps 60').toBe(60);
  });

  it('restores a drifted bag when the same medium is re-picked', () => {
    applyAquarelleMedium('acrylic');
    setAquarelleParam('water', 90);
    expect(aquarelleParams.value.water).toBe(90);
    const bag = countBagWrites();
    applyAquarelleMedium('acrylic');
    expect(bag.count()).toBe(1);
    bag.stop();
    expect(aquarelleParams.value.water).toBe(26);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
  });

  it('writes nothing when the record already is the whole bag', () => {
    // A fresh bag IS the neutral record: nothing to write.
    const neutral = countBagWrites();
    applyAquarelleMedium('watercolor');
    expect(neutral.count()).toBe(0);
    neutral.stop();

    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.body, 'acrylic landed').toBe(100);
    const bag = countBagWrites();
    const ids = countIdWrites();
    applyAquarelleMedium('acrylic');
    expect(bag.count(), 'an identical re-pick writes nothing').toBe(0);
    expect(ids.count(), 'the id compare-then-write stays closed').toBe(0);
    bag.stop();
    ids.stop();
  });

  it('is a total no-op for an unknown id', () => {
    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.dry, 'acrylic landed').toBe(70);
    const before = aquarelleParams.value;
    const bag = countBagWrites();
    const ids = countIdWrites();
    expect(() => applyAquarelleMedium('oil')).not.toThrow();
    expect(bag.count()).toBe(0);
    expect(ids.count()).toBe(0);
    bag.stop();
    ids.stop();
    expect(aquarelleParams.value).toBe(before);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
  });

  it('settles two rapid picks on the last id with one bag write each', () => {
    const bag = countBagWrites();
    applyAquarelleMedium('acrylic');
    applyAquarelleMedium('watercolor');
    expect(bag.count()).toBe(2);
    bag.stop();
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
    expect(aquarelleParams.value.body).toBe(0);
  });

  it('keeps the medium selected after a manual global tweak', () => {
    applyAquarelleMedium('acrylic');
    setAquarelleParam('water', 91);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(aquarelleParams.value.water).toBe(91);
    // D-03: the next re-pick restores the record, and the tweak is gone.
    // D-25 retuned the acrylic record: water 26 (was 8 before the retune).
    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.water).toBe(26);
  });

  it('leaves every recorded stroke byte-identical', () => {
    recordAquarelleStroke(8102, stroke({ points: [point(0.1, 0.5)], playFrame: 72, size: 12 }));
    const before = JSON.stringify(getRecordedAquarelleStroke(8102));
    applyAquarelleMedium('acrylic');
    expect(JSON.stringify(getRecordedAquarelleStroke(8102))).toBe(before);
    // The medium id is advisory: it never writes itself into a stroke.
    expect(getRecordedAquarelleStroke(8102)!.params.viscosity).toBeUndefined();
    expect(getRecordedAquarelleStroke(8102)!.params.body).toBeUndefined();
  });

  it('is one spread assignment and never a per-key or selection path', () => {
    const body = applierSource();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toContain('aquarelleParams.value =');
    expect(body).not.toContain('setAquarelleParam');
    expect(body).not.toContain('commitAquarelleSelectionParams');
    expect(body).not.toContain("'size'");
    expect(body).not.toContain("'lift'");
    const assignments = body.match(/aquarelleParams\.value\s*=/g) ?? [];
    expect(assignments).toHaveLength(1);
  });
});
