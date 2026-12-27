// ============================================================
//  64-12 (MED-28) — the response group IS the medium.
//
//  Laws pinned here:
//   1. A pick whose group differs applies that group's medium
//      through applyAquarelleMedium: ONE bag write plus the id,
//      never size, never lift, never a selection params patch —
//      then the brush's own landing bag (quick 261124-tje) as a
//      SECOND spread write, so the bag always wins over the record.
//   2. A pick inside the same group writes nothing, so a manual
//      global tweak survives (MED-13).
//   3. The committed selection patch stays { brushId, toolOverrides }
//      with no params key, so a card pick never rewrites a recorded
//      stroke (MED-11).
//   4. A non-preset id has no group, writes no medium, still updates
//      the live surface, and returns the record door's refusal
//      instead of throwing.
//   5. The Paint tab agrees after a cross-group pick — the selected
//      medium id and the twenty-three globals — and a texture selection
//      changes neither.
//   6. One seam: every response surface calls pickAquarelleBrush, and
//      only the pick seam and the store's own `pickAquarelleMedium`
//      (the Paint-tab dropdown's handler) call the medium handler.
//
//  quick 261122-gys supersedes the outgoing-group comparison this file
//  originally pinned: the seam now compares the SELECTED MEDIUM with the
//  incoming preset's group, so a no-group tip in between cannot suppress a
//  needed apply. Law 6's audit counts follow that shape.
//
//  Node env, real signals, fake selection port. Id band 10901+.
// ============================================================

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import {
  BRUSH_PRESETS,
  DEFAULT_MEDIUM_ID,
  MEDIUM_IDS,
  brushGroupOf,
  mediumById,
  type MediumId,
  type MediumParamKey,
} from '@efxlab/efx-watercolor';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import {
  DEFAULT_AQUARELLE_PARAMS,
  activeSavedResponseId,
  aquarelleBrushResponseMemory,
  aquarelleLastBrushFamilyTipId,
  aquarelleLastTipByGroup,
  aquarelleParams,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolOverrides,
  aquarelleToolSessionMemory,
  applyAquarelleMedium,
  registerAquarelleBrushDefaultsColorSink,
  aquarellePaintCanonicalFromPx,
  getRecordedAquarelleStroke,
  recordAquarelleStroke,
  resetAquarelleRecordState,
  setAquarelleParam,
  setAquarelleSelectedTextureId,
} from './aquarelleRecordState';
import {
  setAquarelleSelectionEditPort,
  setAquarelleSelectMode,
} from './aquarelleStrokeSelection';
import {
  clearScriptStrokeSelection,
  setScriptStrokeSelection,
} from './scriptStrokeEdition';
import { pickAquarelleBrush } from './aquarellePaintControls';
import type { ScriptStrokeAppearancePatch } from './strokeSettingsModel';

const HERE = dirname(fileURLToPath(import.meta.url));

/** The twenty-six keys a medium may set — never size, never lift (D-02).
 *  quick 261225-hvk: blendStrength and dilution (the Blender's fixed pair)
 *  ride the records after reliefPressure. quick 261227-ctf: blendIgnoreMask
 *  (the Blend paint-mask option) rides them after dilution. */
const MEDIUM_KEYS: readonly MediumParamKey[] = [
  'water',
  'load',
  'flow',
  'bleed',
  'dry',
  'edge',
  'granulation',
  'viscosity',
  'body',
  'emboss',
  'reliefReplace',
  'reliefEdge',
  'reliefPressure',
  'blendStrength',
  'dilution',
  'blendIgnoreMask',
  'feather',
  'pickup',
  'refill',
  'wetSeconds',
  'edgeFade',
  'edgeFalloff',
  // quick 261128-r9p: the Edge-blur pair rides the recorded bag (Fibers
  // precedent) — blur 0 keeps the layer gate closed, falloff 50 is the
  // neutral band.
  'edgeBlur',
  'edgeBlurFalloff',
  'featherNoise',
  'featherFalloff',
];

/** quick 261124-tje / quick 261202-m70: the Gouache (acrylic) landing bag —
 *  the eleven medium keys the bag overwrites last, on the record's own 0..100
 *  scale. The bag lands `grain` on `granulation` and `opacity` 98 inverted on
 *  `edgeFade` 2; quick 261222-vo7 adds `reliefEdge` at 20; quick 261225-gdd
 *  adds `reliefPressure` at 50. */
const ACRYLIC_BAG_KEYS: readonly MediumParamKey[] = [
  'granulation',
  'load',
  'pickup',
  'edgeFade',
  'dry',
  'featherNoise',
  'featherFalloff',
  'emboss',
  'reliefReplace',
  'reliefEdge',
  'reliefPressure',
];
const ACRYLIC_BAG: Readonly<Partial<Record<MediumParamKey, number>>> = {
  granulation: 30,
  load: 100,
  pickup: 15,
  edgeFade: 2,
  dry: 30,
  featherNoise: 0,
  featherFalloff: 50,
  emboss: 1,
  reliefReplace: 100,
  reliefEdge: 20,
  reliefPressure: 50,
};
/** The record keys the bag never touches (fifteen of the twenty-six). */
const RECORD_ONLY_KEYS = MEDIUM_KEYS.filter((key) => !ACRYLIC_BAG_KEYS.includes(key));

/** The fifteen record-only keys still equal the acrylic record. */
function expectAcrylicRecordMinusBag(): void {
  const record = mediumById('acrylic')!;
  for (const key of RECORD_ONLY_KEYS) {
    expect(aquarelleParams.value[key], `acrylic.${key} is the record's`).toBe(record.params[key]);
  }
}

/** The eleven bag keys carry the Gouache bag (they land LAST). */
function expectAcrylicBag(): void {
  for (const key of ACRYLIC_BAG_KEYS) {
    expect(aquarelleParams.value[key], `bag.${key}`).toBe(ACRYLIC_BAG[key]);
  }
}

/** quick 261128-owa: the Pen (Pen 1B) landing bag names TWELVE of the
 *  twenty-six medium keys, so a Pen pick gets its own stricter partition.
 *
 *  The store's two mappings (`applyAquarelleBrushDefaults`): the preset's
 *  `grain` lands on the Granulation row (`granulation`) and its displayed
 *  `opacity` (100 = opaque) lands inverted on `edgeFade` (= 100 − opacity);
 *  `sizePx` lands as `size` and `color` goes to the registered colour sink, so
 *  neither is a `MediumParamKey`. Declaration order follows the bag's own order
 *  after those mappings. */
const PEN_BAG_KEYS: readonly MediumParamKey[] = [
  'granulation',
  'load',
  'pickup',
  'edgeFade',
  'dry',
  'feather',
  'featherNoise',
  'featherFalloff',
  'emboss',
  'reliefReplace',
  'reliefEdge',
  'reliefPressure',
];
const PEN_BAG: Readonly<Partial<Record<MediumParamKey, number>>> = {
  granulation: 25,
  load: 100,
  pickup: 0,
  edgeFade: 0,
  dry: 0,
  feather: 100,
  featherNoise: 60,
  featherFalloff: 100,
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 50,
};
/** The record keys the Pen bag never touches (fourteen of the twenty-six). */
const PEN_RECORD_ONLY_KEYS = MEDIUM_KEYS.filter((key) => !PEN_BAG_KEYS.includes(key));

/** The fourteen record-only keys still equal the acrylic record. */
function expectPenRecordMinusBag(): void {
  const record = mediumById('acrylic')!;
  for (const key of PEN_RECORD_ONLY_KEYS) {
    expect(
      aquarelleParams.value[key],
      `acrylic.${key} is the record's (the Pen bag does not name it)`,
    ).toBe(record.params[key]);
  }
}

/** The twelve bag keys carry the Pen bag (they land LAST). */
function expectPenBag(): void {
  for (const key of PEN_BAG_KEYS) {
    expect(aquarelleParams.value[key], `pen bag.${key}`).toBe(PEN_BAG[key]);
  }
}

interface PortCall {
  ids: readonly number[];
  patch: ScriptStrokeAppearancePatch;
}

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(options: { points: readonly AquarellePoint[] }): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: 12 },
    brushId: 'round',
    points: options.points,
    timestamp: 0,
    playFrame: 9001,
  };
}

/** Register a fake port that records every (ids, patch) call. */
function installPort(
  result: Promise<boolean> = Promise.resolve(true),
): { calls: PortCall[]; promise: Promise<boolean> } {
  const calls: PortCall[] = [];
  setAquarelleSelectionEditPort({
    applyAppearance: (ids, patch) => {
      calls.push({ ids, patch });
      return result;
    },
  });
  return { calls, promise: result };
}

/** Count effective writes to the live bag (subscribe fires once on attach). */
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

/** The group resolver contract for a response id — null outside the table. */
function presetGroup(id: string): MediumId | null {
  const preset = BRUSH_PRESETS.find((candidate) => candidate.id === id);
  return preset ? brushGroupOf(preset) : null;
}

function resetState(): void {
  resetAquarelleRecordState();
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleSelectedMediumId.value = DEFAULT_MEDIUM_ID;
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedTipId.value = 'filbert';
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleBrushResponseMemory.value = {};
  // quick 261202-m70: the tool memory and the landed saved-response slot must
  // not leak across cases either.
  aquarelleToolSessionMemory.value = {};
  activeSavedResponseId.value = null;
  // quick 261122-gys: the session family memory must not leak across cases.
  aquarelleLastTipByGroup.value = {};
  aquarelleLastBrushFamilyTipId.value = 'bristle-round';
  setAquarelleSelectionEditPort(null);
  setAquarelleSelectMode(false);
  clearScriptStrokeSelection();
}

beforeEach(() => {
  resetState();
});

afterEach(() => {
  // The port is a plain module variable: a leaked fake would forward the next
  // case's commit, and a leaked medium write would poison the next case.
  setAquarelleSelectionEditPort(null);
  setAquarelleSelectMode(false);
  clearScriptStrokeSelection();
});

describe('a cross-group pick applies the group medium (64-12 MED-28)', () => {
  // quick 261124-iq9: two medium groups only — Watercolor and Gouache (the
  // acrylic record). The cross-group pick goes watercolor → acrylic on
  // `bristle-round`, the acrylic group's only member.
  it('applies the acrylic record once and still commits one selection patch', async () => {
    recordAquarelleStroke(10901, stroke({ points: [point(0.2, 0.5)] }));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10901]);
    const { calls } = installPort();
    const bag = countBagWrites();
    const ids = countIdWrites();

    await pickAquarelleBrush('bristle-round');

    expect(bag.count(), 'the record is one spread assignment, the brush bag a second').toBe(2);
    bag.stop();
    expect(ids.count(), 'the medium id moves once').toBe(1);
    ids.stop();
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    // quick 261124-tje: the record lands FIRST, the Gouache bag LAST — so the
    // twelve non-bag medium keys equal the record and the eleven bag keys the bag.
    expectAcrylicRecordMinusBag();
    expectAcrylicBag();
    expect(calls, 'exactly one selection patch').toHaveLength(1);
    expect(calls[0]!.patch.brushId).toBe('bristle-round');
  });

  it('writes nothing inside the group and keeps a manual tweak', async () => {
    // The acrylic group has exactly one member, so the same-group case rides
    // two watercolor responses (round, then flat).
    await pickAquarelleBrush('round');
    expect(aquarelleSelectedMediumId.value, 'round is watercolor').toBe('watercolor');
    setAquarelleParam('water', 71);
    const tweaked = aquarelleParams.value;
    const bag = countBagWrites();
    const ids = countIdWrites();

    await pickAquarelleBrush('flat');

    expect(bag.count(), 'same group, no medium write').toBe(0);
    expect(ids.count(), 'the medium id is untouched').toBe(0);
    bag.stop();
    ids.stop();
    expect(aquarelleParams.value, 'the bag reference is untouched').toBe(tweaked);
    expect(aquarelleParams.value.water, 'the manual tweak survives').toBe(71);
    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
    expect(aquarelleSelectedTipId.value).toBe('flat');
  });

  it('restores the watercolor record when the pick returns to its group', async () => {
    setAquarelleParam('size', 77);
    setAquarelleParam('lift', 33);
    await pickAquarelleBrush('bristle-round');
    expect(aquarelleParams.value.dry, 'the Gouache bag landed last').toBe(30);
    // quick 261124-tje: the brush bag owns size — capture the landed canonical
    // and re-prove the MEDIUM law below with a medium-only call.
    const bagSize = aquarelleParams.value.size;
    expect(bagSize, 'the bag stores the 60 px conversion').toBe(aquarellePaintCanonicalFromPx(60));

    await pickAquarelleBrush('round');

    expect(aquarelleSelectedMediumId.value).toBe('watercolor');
    const neutral = mediumById(DEFAULT_MEDIUM_ID)!;
    for (const key of MEDIUM_KEYS) {
      expect(aquarelleParams.value[key], `${key} is neutral again`).toBe(neutral.params[key]);
    }
    applyAquarelleMedium('watercolor');
    expect(aquarelleParams.value.size, 'a medium never resizes the brush').toBe(bagSize);
    expect(aquarelleParams.value.lift, 'a medium never changes the eraser').toBe(33);
  });

  it('lands only the brush bag when the record is already applied', async () => {
    // The Paint-tab dropdown's own handler, before a single response pick.
    applyAquarelleMedium('acrylic');
    const applied = aquarelleParams.value;
    const bag = countBagWrites();
    const ids = countIdWrites();

    await pickAquarelleBrush('bristle-round');

    expect(bag.count(), 'only the brush bag writes — a pick is a pick').toBe(1);
    expect(ids.count(), 'the id compare-then-write stays closed').toBe(0);
    bag.stop();
    ids.stop();
    expect(aquarelleParams.value, 'the landing is a new reference').not.toBe(applied);
    expectAcrylicRecordMinusBag();
    expectAcrylicBag();
    expect(aquarelleSelectedMediumId.value, 'the dropdown and the params agree').toBe('acrylic');
  });

  it('forwards the post-pick bag and no params key in the committed patch', async () => {
    recordAquarelleStroke(10902, stroke({ points: [point(0.4, 0.5)] }));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10902]);
    const { calls } = installPort();
    const before = JSON.stringify(getRecordedAquarelleStroke(10902));

    await pickAquarelleBrush('bristle-round');

    expect(calls).toHaveLength(1);
    const patch = calls[0]!.patch;
    expect(Object.keys(patch).sort(), 'the patch is exactly two keys').toEqual([
      'brushId',
      'toolOverrides',
    ]);
    expect(patch.toolOverrides, 'the forwarded bag is the post-pick live bag').toEqual(
      aquarelleToolOverrides.peek(),
    );
    expect(JSON.stringify(getRecordedAquarelleStroke(10902)), 'the stroke is untouched').toBe(
      before,
    );
  });

  it('the medium never resizes or moves lift; the brush bag owns size', async () => {
    setAquarelleParam('size', 64);
    setAquarelleParam('lift', 31);

    await pickAquarelleBrush('bristle-round');
    const bagSize = aquarellePaintCanonicalFromPx(60);
    expect(aquarelleParams.value.size, 'the Gouache bag landed its 60 px').toBe(bagSize);
    await pickAquarelleBrush('flat');
    expect(aquarelleParams.value.size, 'a watercolor pick carries no bag').toBe(bagSize);
    await pickAquarelleBrush('bristle-round');

    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(aquarelleParams.value.size, 'the brush bag owns size').toBe(bagSize);
    expect(aquarelleParams.value.lift, 'lift is not a medium key').toBe(31);
    // The MEDIUM law alone: a record apply never resizes and never moves lift.
    applyAquarelleMedium('acrylic');
    expect(aquarelleParams.value.size).toBe(bagSize);
    expect(aquarelleParams.value.lift).toBe(31);
  });

  it('a cross-group pick of Pen lands the acrylic record then the Pen bag', async () => {
    recordAquarelleStroke(10904, stroke({ points: [point(0.3, 0.5)] }));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10904]);
    const { calls } = installPort();
    const bag = countBagWrites();
    const ids = countIdWrites();
    // The Pen bag names a pigment; the module-level sink is NOT cleared by
    // resetState, so this case registers its own and unregisters in `finally`.
    const colors: string[] = [];
    const unregister = registerAquarelleBrushDefaultsColorSink((color) => colors.push(color));
    try {
      await pickAquarelleBrush('pen');
    } finally {
      unregister();
    }

    expect(bag.count(), 'the record plus the bag, two spread writes').toBe(2);
    bag.stop();
    expect(ids.count(), 'the medium id moves once').toBe(1);
    ids.stop();
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(calls, 'exactly one selection patch').toHaveLength(1);
    expect(calls[0]!.patch.brushId).toBe('pen');
    expectPenRecordMinusBag();
    expect(aquarelleParams.value.size, 'the Pen bag size, via the live response').toBe(
      aquarellePaintCanonicalFromPx(15),
    );
    expectPenBag();
    expect(colors, 'the Pen pigment lands once through the one sink').toEqual(['#333537']);
  });

  it('gives a non-preset id no group, no medium write, and the door refusal', async () => {
    recordAquarelleStroke(10903, stroke({ points: [point(0.6, 0.5)] }));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10903]);
    const refusal = Promise.resolve(false);
    const { calls } = installPort(refusal);
    applyAquarelleMedium('acrylic');
    const bagBefore = aquarelleParams.value;
    const bag = countBagWrites();
    const ids = countIdWrites();

    const result = pickAquarelleBrush('wc/unknown-catalog-tip');
    expect(result, 'the door refusal is returned, never thrown').toBe(refusal);
    await result;

    expect(bag.count(), 'an unknown tip never acquires a group').toBe(0);
    expect(ids.count()).toBe(0);
    bag.stop();
    ids.stop();
    expect(aquarelleParams.value, 'the bag reference is untouched').toBe(bagBefore);
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');
    expect(aquarelleSelectedTipId.value, 'the live surface still follows the pick').toBeNull();
    expect(calls, 'the patch still reaches the door, which refuses it').toHaveLength(1);
    expect(calls[0]!.patch.brushId).toBe('wc/unknown-catalog-tip');
  });
});

describe('the Paint tab agrees after a cross-group pick (64-12 MED-28)', () => {
  it('moves the selected medium id and the twelve record globals with the group', async () => {
    setAquarelleParam('size', 55);
    setAquarelleParam('lift', 27);
    const liftBefore = aquarelleParams.value.lift;
    const group = presetGroup('bristle-round');
    expect(group, 'bristle-round is tagged').not.toBeNull();

    await pickAquarelleBrush('bristle-round');

    expect(aquarelleSelectedMediumId.value, 'the dropdown renders this id').toBe(group);
    // quick 261124-tje: the record lands first, the Gouache bag last — the
    // record-only keys equal the record, the eleven bag keys equal the bag.
    expectAcrylicRecordMinusBag();
    expectAcrylicBag();
    // 2026-11-28 (Fibers): the four Fiber keys ride the bag beside the
    // twenty-six medium keys.
    expect(Object.keys(aquarelleParams.value).sort(), 'the bag keeps its thirty-two keys').toEqual(
      [...MEDIUM_KEYS, 'size', 'lift', 'fiberWarp', 'fiberLine', 'fiberCell', 'fiberValue'].sort(),
    );
    expect(aquarelleParams.value.size, 'the brush bag owns size').toBe(
      aquarellePaintCanonicalFromPx(60),
    );
    expect(aquarelleParams.value.lift, 'lift is reference-equal to its prior value').toBe(
      liftBefore,
    );
  });

  it('changes neither the medium id nor the bag when a texture is selected', async () => {
    await pickAquarelleBrush('bristle-round');
    const bag = aquarelleParams.value;
    const mediumId = aquarelleSelectedMediumId.value;
    const bagWrites = countBagWrites();
    const idWrites = countIdWrites();

    setAquarelleSelectedTextureId('wc/synthetic-texture');

    expect(aquarelleSelectedTextureId.value).toBe('wc/synthetic-texture');
    expect(aquarelleParams.value, 'the bag reference is unchanged').toBe(bag);
    expect(aquarelleSelectedMediumId.value).toBe(mediumId);
    expect(bagWrites.count()).toBe(0);
    expect(idWrites.count()).toBe(0);
    bagWrites.stop();
    idWrites.stop();
  });

  it('maps every preset group to a real medium record', () => {
    const groups = new Set<MediumId>();
    for (const preset of BRUSH_PRESETS) groups.add(brushGroupOf(preset));
    for (const group of groups) {
      expect(MEDIUM_IDS, `${group} is a medium id`).toContain(group);
      const record = mediumById(group);
      expect(record, `record for ${group}`).not.toBeNull();
      expect(record!.id, 'the group IS the medium id').toBe(group);
      expect(Object.keys(record!.params).sort()).toEqual([...MEDIUM_KEYS].sort());
    }
    for (const id of MEDIUM_IDS) {
      expect(mediumById(id), `record for ${id}`).not.toBeNull();
    }
  });
});

// quick 261122-gys — the invariant: the selected medium equals the selected
// preset's group. The seam compares the selected MEDIUM with the incoming
// group, so a no-group tip (catalog / TIPS) can no longer masquerade as the
// neutral medium and suppress a needed apply.
describe('the pick seam holds the identity invariant (quick 261122-gys)', () => {
  it('a no-group TIPS pick between two groups no longer suppresses the needed apply', async () => {
    await pickAquarelleBrush('bristle-round');
    expect(aquarelleSelectedMediumId.value).toBe('acrylic');

    await pickAquarelleBrush('wc/texture-sponge');
    expect(aquarelleSelectedTipId.value, 'the TIPS pick lands').toBe('wc/texture-sponge');
    expect(aquarelleSelectedMediumId.value, 'a no-group tip keeps the medium').toBe('acrylic');

    await pickAquarelleBrush('round');
    expect(aquarelleSelectedMediumId.value, 'the watercolor pick applies its record').toBe(
      'watercolor',
    );
    const watercolor = mediumById('watercolor')!;
    for (const key of MEDIUM_KEYS) {
      expect(aquarelleParams.value[key], key).toBe(watercolor.params[key]);
    }
  });

  it('the selected medium equals the selected preset\'s group after every pick', async () => {
    for (const preset of BRUSH_PRESETS) {
      await pickAquarelleBrush(preset.id);
      expect(aquarelleSelectedMediumId.value, preset.id).toBe(brushGroupOf(preset));
      expect(aquarelleSelectedTipId.value, `tip ${preset.id}`).toBe(preset.id);
    }
  });
});

describe('the seam audit (64-12 MED-28)', () => {
  function stripComments(source: string): string {
    return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  }

  function viewSources(): Map<string, string> {
    const sources = new Map<string, string>();
    for (const entry of readdirSync(HERE, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      if (!/\.(ts|tsx)$/.test(entry.name)) continue;
      if (/\.test\.(ts|tsx)$/.test(entry.name)) continue;
      sources.set(
        entry.name,
        stripComments(readFileSync(resolve(HERE, entry.name), 'utf8')),
      );
    }
    return sources;
  }

  function filesMatching(sources: Map<string, string>, needle: string): string[] {
    return [...sources.entries()]
      .filter(([, source]) => source.includes(needle))
      .map(([name]) => name)
      .sort();
  }

  function countOf(sources: Map<string, string>, file: string, needle: string): number {
    const source = sources.get(file);
    expect(source, `${file} is a view source`).toBeDefined();
    return source!.split(needle).length - 1;
  }

  it('keeps one tip-pick caller and one medium-handler caller per surface', () => {
    const sources = viewSources();
    expect(filesMatching(sources, 'selectAquarelleTip('), 'the definition and the one seam').toEqual([
      'aquarellePaintControls.ts',
      'aquarelleRecordState.ts',
    ]);
    // quick 261122-gys: the Paint-tab dropdown never calls the medium handler
    // directly — its re-pick branch calls `pickAquarelleMedium`, which binds a
    // preset of the tool's family and then applies the record in the store.
    expect(
      filesMatching(sources, 'applyAquarelleMedium('),
      'the definition and the pick seam only (no panel)',
    ).toEqual(['aquarellePaintControls.ts', 'aquarelleRecordState.ts']);
    expect(
      filesMatching(sources, 'pickAquarelleMedium('),
      'the definition and exactly one dropdown caller',
    ).toEqual(['AquarelleGlobalsPanel.tsx', 'aquarelleRecordState.ts']);
    expect(
      filesMatching(sources, 'setAquarelleParam('),
      'no view writes medium keys outside the record module and the shipped globals surfaces',
    ).toEqual([
      'AquarelleGlobalsPanel.tsx',
      'PhysicsPaintTopBar.tsx',
      // quick 261221-fte: the Render tab's Replace row moved out of the top
      // bar and writes the canonical `reliefReplace` key directly. (quick
      // 261222-vo7's Edge thickness row now lives in the Paint tab's Relief
      // group via the shared row law — no direct writer here.)
      'RightPanelLightTab.tsx',
      'aquarelleRecordState.ts',
    ]);
    // "Each beside its definition": one definition, the ONE tool-pick seam
    // (selectAquarellePaintTool calls it from its branches — a Watercolor
    // press binds the family's remembered tip, a crossing Brush press the
    // non-watercolor family's, a crossing Blend press the same Medium family
    // per quick 261226-qeu), the dropdown handler and the tool-memory
    // restore — never a second pathway. quick 261202-m70: 5 = definition +
    // Watercolor branch + Brush branch + pickAquarelleMedium + tool restore;
    // quick 261226-qeu adds the Blend branch, so 6.
    expect(countOf(sources, 'aquarelleRecordState.ts', 'selectAquarelleTip(')).toBe(6);
    expect(countOf(sources, 'aquarellePaintControls.ts', 'selectAquarelleTip(')).toBe(1);
    // 5 = definition + Watercolor branch + Brush branch + Blend branch
    // (quick 261226-qeu) + pickAquarelleMedium.
    expect(countOf(sources, 'aquarelleRecordState.ts', 'applyAquarelleMedium(')).toBe(5);
    expect(countOf(sources, 'aquarellePaintControls.ts', 'applyAquarelleMedium(')).toBe(1);
    expect(countOf(sources, 'AquarelleGlobalsPanel.tsx', 'applyAquarelleMedium(')).toBe(0);
    expect(countOf(sources, 'aquarelleRecordState.ts', 'pickAquarelleMedium(')).toBe(1);
    expect(countOf(sources, 'AquarelleGlobalsPanel.tsx', 'pickAquarelleMedium(')).toBe(1);
  });

  it('routes every response surface through the one pick seam', () => {
    const sources = viewSources();
    const surfaces: ReadonlyArray<[string, number]> = [
      ['WatercolorBrushLibrary.tsx', 1],
      ['PhysicsPaintBrushMenu.tsx', 1],
      ['AquarelleGlobalsPanel.tsx', 1],
      ['BrushesDocker.tsx', 2],
    ];
    for (const [file, callSites] of surfaces) {
      const source = sources.get(file);
      expect(source, `${file} is a view source`).toBeDefined();
      expect(source!, `${file} imports the seam from aquarellePaintControls`).toMatch(
        /pickAquarelleBrush[^;]*from '\.\/aquarellePaintControls'/,
      );
      expect(source!.split('pickAquarelleBrush(').length - 1, `${file} call sites`).toBe(
        callSites,
      );
      expect(source!, `${file} never calls the medium handler itself`).not.toContain(
        'applyAquarelleMedium',
      );
    }
  });

  it('keeps the texture strip orthogonal to the seam and the medium handler', () => {
    const strip = viewSources().get('WatercolorTextureStrip.tsx');
    expect(strip, 'the texture strip is a view source').toBeDefined();
    expect(strip!).not.toContain('pickAquarelleBrush');
    expect(strip!).not.toContain('applyAquarelleMedium');
    expect(strip!).toContain('setAquarelleSelectedTextureId');
  });
});
