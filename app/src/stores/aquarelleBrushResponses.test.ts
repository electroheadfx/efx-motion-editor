// @vitest-environment node
// ============================================================
//  quick 261202-m70 — the saved brush-responses store (Task 2).
//
//  The store mirrors `aquarelleBrushCatalog`: a replace-only entry
//  list with a monotonic revision, a cross-realm payload, and a
//  mutation port the main realm answers (Rust home catalog lands in
//  Task 3). The capture half lives HERE: `saveBrushResponse` reads
//  the live record state and sends `sizePx` (an INTEGER in
//  1..512 — the visible readout is a float) plus the fixed Grain
//  row and the tool's visible-row params.
// ============================================================

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mediumById } from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import type { PhysicPaintSavedBrushResponse } from '../types/physicPaint';
import {
  DEFAULT_AQUARELLE_PARAMS,
  aquarelleActiveTool,
  aquarelleParams,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolOverrides,
  aquarelleWorkingHeight,
  aquarellePaintCanonicalFromPx,
  aquarellePaintSizePx,
  setAquarelleParam,
} from '../components/physic-paint/view/aquarelleRecordState';
import {
  PAINT_SIZE_MAX_PX,
  PAINT_SIZE_MIN_PX,
} from '../components/physic-paint/engine/aquarelleBrushSize';
import {
  _setBrushResponsesMutationPort,
  _setBrushResponsesPublisher,
  applyBrushResponsesPayload,
  buildBrushResponsesPayload,
  deleteSavedBrushResponse,
  renameSavedBrushResponse,
  replaceSavedBrushResponses,
  resetSavedBrushResponses,
  saveBrushResponse,
  savedBrushResponses,
  savedBrushResponsesForTool,
  savedBrushResponsesRevision,
  type BrushResponseMutation,
} from './aquarelleBrushResponses';

const ACRYLIC_RECORD = mediumById('acrylic')!.params;
const WORKING_HEIGHT = 1080;

/** The non-integer px the default canonical 12 paints at 1080 (65.6498…). */
const DERIVED_PX = 65.64980324029762;

/** The fixed Grain row plus the acrylic Paint tab's visible rows, sorted.
 *  quick 261222-vo7 revision (artist UAT 2026-12-23): `reliefEdge` (Edge
 *  thickness) now joins the acrylic Paint tab's Relief group.
 *  quick 261225-gdd: `reliefPressure` (Pressure thickness) joins it after. */
const ACRYLIC_SAVE_KEYS = [
  'dry',
  'edgeBlur',
  'edgeBlurFalloff',
  'edgeFade',
  'emboss',
  'featherFalloff',
  'featherNoise',
  'fiberCell',
  'fiberLine',
  'fiberValue',
  'fiberWarp',
  'granulation',
  'load',
  'pickup',
  'reliefEdge',
  'reliefPressure',
];

/** The Water tool's fluid set plus the fixed Grain row, sorted. */
const WATER_SAVE_KEYS = ['bleed', 'dry', 'edge', 'flow', 'granulation', 'viscosity', 'water'];

function resetRecordState(): void {
  aquarelleParams.value = {
    ...DEFAULT_AQUARELLE_PARAMS,
    ...ACRYLIC_RECORD,
  };
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedMediumId.value = 'acrylic';
  aquarelleWorkingHeight.value = WORKING_HEIGHT;
}

function entry(
  id = 'resp-12345678-abcd',
  overrides: Partial<PhysicPaintSavedBrushResponse> = {},
): PhysicPaintSavedBrushResponse {
  return {
    id,
    tool: 'brush',
    name: 'My Gouache',
    sizePx: 150,
    params: { granulation: 44, load: 60 },
    textureId: null,
    ...overrides,
  };
}

beforeEach(() => {
  resetRecordState();
  resetSavedBrushResponses();
});

afterEach(() => {
  _setBrushResponsesPublisher(() => {});
  _setBrushResponsesMutationPort(null);
  resetSavedBrushResponses();
});

describe('aquarelleBrushResponses — the entry list (quick 261202-m70)', () => {
  it('starts empty at revision 0', () => {
    expect(savedBrushResponses.value).toHaveLength(0);
    expect(savedBrushResponsesRevision.value).toBe(0);
  });

  it('replaceSavedBrushResponses writes once, bumps once and publishes once', () => {
    const published: number[] = [];
    _setBrushResponsesPublisher(() => {
      published.push(published.length + 1);
    });

    const first = entry();
    replaceSavedBrushResponses([first]);
    expect(savedBrushResponses.value).toHaveLength(1);
    expect(savedBrushResponses.value[0]).toBe(first);
    expect(savedBrushResponsesRevision.value).toBe(1);
    expect(published, 'one publish for one real replacement').toHaveLength(1);

    // A structural clone with a fresh params object is an identical list:
    // compare-then-write keeps the stored reference and publishes nothing.
    const clone = { ...first, params: { ...first.params } };
    replaceSavedBrushResponses([clone]);
    expect(savedBrushResponses.value[0]).toBe(first);
    expect(savedBrushResponsesRevision.value).toBe(1);
    expect(published).toHaveLength(1);
  });

  it('an empty replacement is a real change when entries existed', () => {
    replaceSavedBrushResponses([entry()]);
    replaceSavedBrushResponses([]);
    expect(savedBrushResponses.value).toHaveLength(0);
    expect(savedBrushResponsesRevision.value).toBe(2);
  });

  it('savedBrushResponsesForTool filters by tool and never lists lift or blender', () => {
    const brush = entry('resp-aaaaaaaa-1111', { name: 'Brush one' });
    const watercolor = entry('resp-bbbbbbbb-2222', { tool: 'watercolor', name: 'Wc one' });
    const water = entry('resp-cccccccc-3333', { tool: 'water', name: 'Water one' });
    replaceSavedBrushResponses([brush, watercolor, water]);

    expect(savedBrushResponsesForTool('brush').map((e) => e.id)).toEqual([brush.id]);
    expect(savedBrushResponsesForTool('watercolor').map((e) => e.id)).toEqual([watercolor.id]);
    expect(savedBrushResponsesForTool('water').map((e) => e.id)).toEqual([water.id]);
    // quick 261225-hvk: neither the Eraser nor the Blender has a saved
    // response family (the response tool union is 3-way after the Pen swap).
    expect(savedBrushResponsesForTool('blender')).toEqual([]);
    expect(savedBrushResponsesForTool('lift')).toEqual([]);
  });

  it('buildBrushResponsesPayload stamps the live revision and entries', () => {
    replaceSavedBrushResponses([entry()]);
    const payload = buildBrushResponsesPayload();
    expect(payload.revision).toBe(1);
    expect(payload.entries).toEqual([entry()]);
  });
});

describe('aquarelleBrushResponses — cross-realm apply (quick 261202-m70)', () => {
  it('adopts a fresh payload without publishing and never appends', () => {
    const published: number[] = [];
    _setBrushResponsesPublisher(() => {
      published.push(published.length + 1);
    });
    replaceSavedBrushResponses([entry()]);
    expect(published).toHaveLength(1);

    const incoming = entry('resp-eeeeeeee-5555', { name: 'Incoming' });
    applyBrushResponsesPayload({ revision: 2, entries: [incoming] });
    expect(savedBrushResponses.value.map((e) => e.id)).toEqual([incoming.id]);
    expect(savedBrushResponsesRevision.value).toBe(2);
    expect(published, 'apply never publishes; the owner publishes').toHaveLength(1);
  });

  it('drops a stale revision whole', () => {
    replaceSavedBrushResponses([entry()]);
    applyBrushResponsesPayload({ revision: 0, entries: [entry('resp-ffffffff-6666')] });
    expect(savedBrushResponses.value.map((e) => e.id)).toEqual(['resp-12345678-abcd']);
    expect(savedBrushResponsesRevision.value).toBe(1);
  });

  it('drops malformed entries individually and keeps valid siblings', () => {
    const good = entry('resp-gggggggg-7777', { name: 'Good' });
    const malformed: PhysicPaintSavedBrushResponse[] = [
      entry('resp-BAD-9999', { name: 'Bad uuid' }),
      entry('resp-short', { name: 'Too short' }),
      entry('resp-hhhhhhhh-8888', { tool: 'eraser' as never }),
      entry('resp-iiiiiiii-9999', { name: '   ' }),
      entry('resp-jjjjjjjj-aaaa', { name: 'x'.repeat(81) }),
      entry('resp-kkkkkkkk-bbbb', { sizePx: 0.5 }),
      entry('resp-llllllll-cccc', { sizePx: 513 }),
      entry('resp-mmmmmmmm-dddd', { params: { load: Number.NaN } }),
      entry('resp-nnnnnnnn-eeee', { params: { load: 'x' as never } }),
      entry('resp-oooooooo-ffff', { textureId: 'wc/custom-deadbeef' }),
      entry('resp-pppppppp-1111', { textureId: `wc/default-${'x'.repeat(120)}` }),
      entry('resp-qqqqqqqq-2222', {
        params: Object.fromEntries(
          Array.from({ length: 41 }, (_, index) => [`p${index}`, index]),
        ),
      }),
    ];

    let revision = 2;
    for (const bad of malformed) {
      applyBrushResponsesPayload({ revision, entries: [bad, good] });
      expect(savedBrushResponses.value.map((e) => e.id), `dropped ${bad.id}`).toEqual([
        good.id,
      ]);
      expect(savedBrushResponsesRevision.value).toBe(revision);
      revision += 1;
    }
  });

  it('keeps an emoji name that is 42 code points but 82 UTF-16 units (WR-02)', () => {
    const suffixed = `${'😀'.repeat(40)} 2`;
    expect(suffixed.length).toBe(82);
    expect([...suffixed].length).toBe(42);
    const saved = entry('resp-rrrrrrrr-3333', { name: suffixed });
    applyBrushResponsesPayload({ revision: 2, entries: [saved] });
    expect(savedBrushResponses.value.map((e) => e.name)).toEqual([suffixed]);
    expect(savedBrushResponsesRevision.value).toBe(2);
  });

  it('drops a malformed payload whole', () => {
    replaceSavedBrushResponses([entry()]);
    applyBrushResponsesPayload(null);
    applyBrushResponsesPayload({ entries: [] });
    applyBrushResponsesPayload({ revision: 9, entries: 'nope' });
    applyBrushResponsesPayload({ revision: -1, entries: [] });
    applyBrushResponsesPayload({ revision: 9.5, entries: [] });
    expect(savedBrushResponses.value.map((e) => e.id)).toEqual(['resp-12345678-abcd']);
    expect(savedBrushResponsesRevision.value).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// The mutation port: Task 2 has no Rust yet, so the fake port records the
// mutation and hands back its verdict. The main-realm listener (Task 3)
// replaces the store from the catalog answer.
// ---------------------------------------------------------------------------

function installFakePort(
  verdict: { ok: boolean; reason?: string } = { ok: true },
): {
  mutations: BrushResponseMutation[];
} {
  const mutations: BrushResponseMutation[] = [];
  _setBrushResponsesMutationPort(async (mutation) => {
    mutations.push(mutation);
    return verdict;
  });
  return { mutations };
}

describe('aquarelleBrushResponses — save capture (quick 261202-m70)', () => {
  it('resolves false with no port installed', async () => {
    expect(await saveBrushResponse('My setting')).toBe(false);
  });

  it('captures the visible Brush size as an INTEGER in 1..512 from the float readout', async () => {
    const { mutations } = installFakePort();
    // The default Gouache Round canonical 12 paints 65.6498… px at 1080.
    expect(Number.isInteger(aquarellePaintSizePx())).toBe(false);
    expect(aquarellePaintSizePx()).toBeCloseTo(DERIVED_PX, 6);

    expect(await saveBrushResponse('  My setting  ')).toBe(true);
    expect(mutations).toHaveLength(1);
    const mutation = mutations[0]!;
    expect(mutation.operation).toBe('save');
    if (mutation.operation !== 'save') return;
    expect(mutation.entry.sizePx).toBe(Math.round(DERIVED_PX));
    expect(mutation.entry.sizePx).toBe(66);
    expect(Number.isInteger(mutation.entry.sizePx)).toBe(true);
    expect(mutation.entry.sizePx).toBeGreaterThanOrEqual(PAINT_SIZE_MIN_PX);
    expect(mutation.entry.sizePx).toBeLessThanOrEqual(PAINT_SIZE_MAX_PX);
    expect(mutation.entry.name, 'the name is trimmed before sending').toBe('My setting');
    expect('id' in mutation.entry, 'Rust mints the id').toBe(false);
  });

  it('clamps the capture to 1..512 when the derived readout leaves the band', async () => {
    const { mutations } = installFakePort();

    setAquarelleParam('size', aquarellePaintCanonicalFromPx(0.25));
    expect(await saveBrushResponse('Low')).toBe(true);
    setAquarelleParam('size', aquarellePaintCanonicalFromPx(2000));
    expect(await saveBrushResponse('High')).toBe(true);

    const [low, high] = mutations as Array<
      Extract<BrushResponseMutation, { operation: 'save' }>
    >;
    expect(low.entry.sizePx).toBe(PAINT_SIZE_MIN_PX);
    expect(high.entry.sizePx).toBe(PAINT_SIZE_MAX_PX);
  });

  it('captures the fixed Grain row plus the acrylic visible rows and no fluid key', async () => {
    // Edits on both sides of the exposure law: Pigment is acrylic-visible,
    // Water/Flow are not. The capture must carry the former and never the
    // latter.
    setAquarelleParam('granulation', 44);
    setAquarelleParam('load', 60);
    setAquarelleParam('water', 12);
    setAquarelleParam('flow', 34);
    setAquarelleParam('viscosity', 22);
    const { mutations } = installFakePort();

    expect(await saveBrushResponse('Acrylic snapshot')).toBe(true);
    const mutation = mutations[0] as Extract<BrushResponseMutation, { operation: 'save' }>;
    expect(mutation.entry.tool).toBe('brush');
    expect(Object.keys(mutation.entry.params).sort()).toEqual(ACRYLIC_SAVE_KEYS);
    expect(mutation.entry.params.granulation).toBe(44);
    expect(mutation.entry.params.load).toBe(60);
    expect(mutation.entry.params.water, 'a Water row is not an acrylic row').toBeUndefined();
    expect(mutation.entry.params.flow).toBeUndefined();
    expect(mutation.entry.params.viscosity).toBeUndefined();
    expect(mutation.entry.params.lift, 'Reset/Save never touch the eraser').toBeUndefined();
  });

  it('captures the Water tool\'s own fluid set', async () => {
    aquarelleActiveTool.value = 'water';
    setAquarelleParam('viscosity', 22);
    setAquarelleParam('water', 12);
    setAquarelleParam('flow', 34);
    setAquarelleParam('bleed', 56);
    setAquarelleParam('edge', 78);
    setAquarelleParam('load', 99);
    const { mutations } = installFakePort();

    expect(await saveBrushResponse('Water snapshot')).toBe(true);
    const mutation = mutations[0] as Extract<BrushResponseMutation, { operation: 'save' }>;
    expect(mutation.entry.tool).toBe('water');
    expect(Object.keys(mutation.entry.params).sort()).toEqual(WATER_SAVE_KEYS);
    expect(mutation.entry.params.viscosity).toBe(22);
    expect(mutation.entry.params.water).toBe(12);
    expect(mutation.entry.params.flow).toBe(34);
    expect(mutation.entry.params.bleed).toBe(56);
    expect(mutation.entry.params.edge).toBe(78);
    expect(mutation.entry.params.load).toBeUndefined();
  });

  it('carries the selected texture id into the entry', async () => {
    aquarelleSelectedTextureId.value = 'wc/default-wootha-050';
    const { mutations } = installFakePort();
    expect(await saveBrushResponse('Textured')).toBe(true);
    const mutation = mutations[0] as Extract<BrushResponseMutation, { operation: 'save' }>;
    expect(mutation.entry.textureId).toBe('wc/default-wootha-050');
    aquarelleSelectedTextureId.value = null;
    expect(await saveBrushResponse('Procedural')).toBe(true);
    const second = mutations[1] as Extract<BrushResponseMutation, { operation: 'save' }>;
    expect(second.entry.textureId).toBeNull();
  });

  it('refuses a custom texture with no mutation sent', async () => {
    aquarelleSelectedTextureId.value = 'wc/custom-0123456789abcdef';
    const { mutations } = installFakePort();
    expect(await saveBrushResponse('Custom tip')).toBe(false);
    expect(mutations).toHaveLength(0);
  });

  it('refuses lift and an empty name with no mutation sent', async () => {
    const { mutations } = installFakePort();
    aquarelleActiveTool.value = 'lift';
    expect(await saveBrushResponse('Lift')).toBe(false);
    aquarelleActiveTool.value = 'brush';
    expect(await saveBrushResponse('   ')).toBe(false);
    expect(mutations).toHaveLength(0);
  });

  it('refuses a name over 80 code points before any port call (WR-02)', async () => {
    const { mutations } = installFakePort();
    expect(await saveBrushResponse('x'.repeat(81))).toBe(false);
    expect(await saveBrushResponse('😀'.repeat(81))).toBe(false);
    expect(mutations, 'an overlong name never round-trips to a wire refusal').toHaveLength(0);

    // 80 code points is the cap — even at 160 UTF-16 units.
    expect(await saveBrushResponse('😀'.repeat(80))).toBe(true);
    expect(mutations).toHaveLength(1);
  });

  it('resolves the port verdict', async () => {
    installFakePort({ ok: false, reason: 'name-taken' });
    expect(await saveBrushResponse('Taken')).toBe(false);
  });
});

describe('aquarelleBrushResponses — rename and delete (quick 261202-m70)', () => {
  it('rename sends the trimmed name and resolves the verdict', async () => {
    const { mutations } = installFakePort();
    expect(await renameSavedBrushResponse('resp-12345678-abcd', '  Renamed  ')).toBe(true);
    expect(mutations[0]).toEqual({
      operation: 'rename',
      id: 'resp-12345678-abcd',
      name: 'Renamed',
    });

    installFakePort({ ok: false, reason: 'name-taken' });
    expect(await renameSavedBrushResponse('resp-12345678-abcd', 'Taken')).toBe(false);
  });

  it('rename refuses an empty name and never calls the port', async () => {
    const { mutations } = installFakePort();
    expect(await renameSavedBrushResponse('resp-12345678-abcd', '   ')).toBe(false);
    expect(mutations).toHaveLength(0);
  });

  it('rename refuses a name over 80 code points and never calls the port (WR-02)', async () => {
    const { mutations } = installFakePort();
    expect(await renameSavedBrushResponse('resp-12345678-abcd', 'x'.repeat(81))).toBe(false);
    expect(await renameSavedBrushResponse('resp-12345678-abcd', '😀'.repeat(81))).toBe(false);
    expect(mutations).toHaveLength(0);
  });

  it('delete sends the id and resolves the verdict', async () => {
    const { mutations } = installFakePort();
    expect(await deleteSavedBrushResponse('resp-12345678-abcd')).toBe(true);
    expect(mutations[0]).toEqual({ operation: 'delete', id: 'resp-12345678-abcd' });
  });

  it('both resolve false with no port installed', async () => {
    expect(await renameSavedBrushResponse('resp-12345678-abcd', 'Renamed')).toBe(false);
    expect(await deleteSavedBrushResponse('resp-12345678-abcd')).toBe(false);
  });
});

describe('aquarelleBrushResponses — reset (quick 261202-m70)', () => {
  it('resetSavedBrushResponses clears the list and the revision', () => {
    replaceSavedBrushResponses([entry()]);
    resetSavedBrushResponses();
    expect(savedBrushResponses.value).toHaveLength(0);
    expect(savedBrushResponsesRevision.value).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// quick 261202-m70 — production wiring (source pins). The bridge test owns the
// wire guards; these pins keep the home loader, the boot sequence and the .mce
// projection from silently disappearing.
// ---------------------------------------------------------------------------

describe('aquarelleBrushResponses — production wiring (quick 261202-m70)', () => {
  it('boots the home catalog and installs both main-realm listeners before the first render', () => {
    const main = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
    expect(main).toContain('await loadBrushResponses();');
    expect(main).toContain('installPhysicPaintBrushResponsesRequestListener()');
    expect(main).toContain('installPhysicPaintBrushResponseMutationListener()');
    const loadAt = main.indexOf('await loadBrushResponses();');
    const renderAt = main.indexOf('render(<App />, root);');
    expect(loadAt > 0).toBe(true);
    expect(loadAt).toBeLessThan(renderAt);
  });

  // The home loader's scan/merge contract is owned BEHAVIORALLY by
  // `src/lib/brushResponsesHome.test.ts` (CR-01: the old source pin said
  // nothing about the wire shape and let the `.entries` bug through).

  it('projects the saved list into buildMceProject and merges it on project open', () => {
    const store = readFileSync(new URL('./projectStore.ts', import.meta.url), 'utf8');
    expect(store).toContain('brushResponses');
    expect(store).toContain('savedBrushResponses.value');
    expect(store).toContain('mergeProjectBrushResponses(runtimeProject.brushResponses ?? [])');
    expect(store).toContain('if (importedBrushResponses > 0) projectStore.markDirty();');
  });
});
