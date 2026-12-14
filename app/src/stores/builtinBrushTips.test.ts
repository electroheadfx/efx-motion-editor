/**
 * quick 261127-uxj / quick 261214-go7 — the bundled tips: the shipped app
 * assets (the Solid Bristle trio, the Wootha tips and later the moved custom
 * parents), now children-aware.
 *
 * Laws pinned here:
 *   1. The manifest carries unique `wc/default-*` tips: the three
 *      `Solid Bristle` crops first, then clean Wootha names
 *      (`Wootha 002` … `Wootha Charcoal 023`) followed by the moved built-ins
 *      (unique non-empty names); no id reuses the machine library's
 *      `wc/custom-*` prefix. Manifest rows may carry `children:
 *      [{variant, file}]` with `file = <slug>-v<variant>.mask`, integer
 *      variants 0..3 unique per tip; every id and file name (base and child)
 *      is unique.
 *   2. A load registers every 262,144-byte mask under its bundled id (the
 *      registry returns the IDENTICAL array) and lists the tips in manifest
 *      order with `category: 'custom'` and all-1 multipliers. Valid children
 *      register as `${id}#vN` via `cloneIdFor` with the exact fetched array,
 *      append to `builtinMaskEntries()` after the base entries and NEVER enter
 *      the `builtinBrushTips` signal or the tip list.
 *   3. A wrong-length, null or throwing child skips ONLY that child; a
 *      malformed/duplicate child spec skips only that child; a base whose mask
 *      fails skips its children too (no orphan `${id}#vN` entry).
 *   4. A port that throws for every file resolves zero tips and leaves the
 *      signal's frozen empty identity untouched; `skipped` counts the bases.
 *   5. The loader is single-flight + session-idempotent: concurrent calls
 *      share one port pass, and a later call loads nothing.
 *   6. The strip's ONE ordering law: Default -> the bundled tips (manifest
 *      order) -> the user's machine-library imports (the exported
 *      `textureEntries`).
 *   7. Both boot branches await `loadBuiltinBrushTips` before the first render.
 *   8. quick 261202-m70: the exported `isBundledBrushTipId` is the saved-
 *      response gate — it accepts only the portable `wc/default-*` tips
 *      (including `${id}#vN` clone ids by prefix) and rejects the machine-library
 *      prefix, a bare `default` and the empty id.
 *
 * Fixture tests pass a manifest through the optional `rawTips` override so the
 * child laws are independent of the live manifest. Node-safe by construction:
 * the loader takes an injected port, so no fetch, Blob or DOM is touched.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TIP_MASK_BYTES,
  resetMaskRegistry,
  resolveMask,
  type AquarelleTip,
} from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import manifest from '../assets/brush-tips/manifest.json';
import {
  builtinBrushTips,
  builtinMaskEntries,
  isBundledBrushTipId,
  loadBuiltinBrushTips,
  resetBuiltinBrushTips,
  type BuiltinTipMaskPort,
} from './builtinBrushTips';
import {
  addCustomBrushTip,
  customBrushTips,
  resetAquarelleBrushCatalog,
} from './aquarelleBrushCatalog';
import {
  textureEntries,
  textureSections,
} from '../components/physic-paint/view/WatercolorTextureStrip';

interface ManifestChild {
  readonly variant: number;
  readonly file: string;
}

interface ManifestTip {
  readonly id: string;
  readonly name: string;
  readonly file: string;
  readonly children?: readonly ManifestChild[];
}

const manifestTips = manifest.tips as unknown as ManifestTip[];
const childCountFor = (tip: ManifestTip): number => tip.children?.length ?? 0;
const totalMaskFiles = manifestTips.reduce(
  (total, tip) => total + 1 + childCountFor(tip),
  0,
);
const portCallOrder = manifestTips.flatMap((tip) => [
  tip.file,
  ...(tip.children ?? []).map((child) => child.file),
]);

beforeEach(() => {
  resetBuiltinBrushTips();
  resetMaskRegistry();
  resetAquarelleBrushCatalog();
});

afterEach(() => {
  resetBuiltinBrushTips();
  resetMaskRegistry();
  resetAquarelleBrushCatalog();
});

interface FakePort {
  readonly port: BuiltinTipMaskPort;
  readonly calls: string[];
  readonly masks: Map<string, Uint8Array>;
}

/**
 * A fake port: one distinct, non-zero mask per file (or the caller's override).
 * The map keeps the exact arrays so registration identity is assertable.
 */
function makeFakePort(overrides: Record<string, Uint8Array | null> = {}): FakePort {
  const calls: string[] = [];
  const masks = new Map<string, Uint8Array>();
  const port: BuiltinTipMaskPort = async (file) => {
    calls.push(file);
    if (Object.prototype.hasOwnProperty.call(overrides, file)) return overrides[file] ?? null;
    let mask = masks.get(file);
    if (mask === undefined) {
      mask = new Uint8Array(TIP_MASK_BYTES);
      mask[0] = (calls.length % 251) + 1;
      masks.set(file, mask);
    }
    return mask;
  };
  return { port, calls, masks };
}

describe('builtinBrushTips — the bundled manifest laws', () => {
  it('carries unique wc/default-* tips with lawful names, files and children', () => {
    const tips = manifestTips;
    expect(tips.length).toBeGreaterThan(0);
    expect(new Set(tips.map((tip) => tip.id)).size).toBe(tips.length);
    expect(new Set(tips.map((tip) => tip.name)).size).toBe(tips.length);
    // Unique across base and child files — one asset per name.
    const allFiles = [
      ...tips.map((tip) => tip.file),
      ...tips.flatMap((tip) => (tip.children ?? []).map((child) => child.file)),
    ];
    expect(new Set(allFiles).size).toBe(allFiles.length);

    for (const tip of tips) {
      expect(tip.id.startsWith('wc/default-'), `${tip.id} is a bundled asset id`).toBe(true);
      expect(tip.id.startsWith('wc/custom-'), `${tip.id} never reuses the library prefix`).toBe(false);
      expect(tip.name.trim().length).toBeGreaterThan(0);
      if (tip.children !== undefined) {
        expect(Array.isArray(tip.children)).toBe(true);
      }
      const slug = tip.id.slice('wc/default-'.length);
      const variants = (tip.children ?? []).map((child) => child.variant);
      expect(new Set(variants).size).toBe(variants.length);
      for (const child of tip.children ?? []) {
        expect(Number.isInteger(child.variant), `${tip.id} child variant is an integer`).toBe(true);
        expect(child.variant).toBeGreaterThanOrEqual(0);
        expect(child.variant).toBeLessThanOrEqual(3);
        expect(child.file).toBe(`${slug}-v${child.variant}.mask`);
      }
    }

    // The three Solid Bristle crops are NOT Wootha tips; every Wootha entry
    // keeps the strict name law. Moved built-ins only need unique non-empty
    // names (uniqueness asserted above).
    const WOOTHA_NAME = /^Wootha( Charcoal)? [0-9]{3}$/;
    for (const tip of tips) {
      if (tip.id === 'wc/default-bristle-solid') {
        expect(tip.name).toBe('Solid Bristle');
      } else if (tip.id === 'wc/default-bristle-solid-02') {
        expect(tip.name).toBe('Solid Bristle 02');
      } else if (tip.id === 'wc/default-bristle-solid-03') {
        expect(tip.name).toBe('Solid Bristle 03');
      } else if (tip.id.startsWith('wc/default-wootha-')) {
        expect(tip.name).toMatch(WOOTHA_NAME);
      }
    }
    expect(tips[0]).toMatchObject({ id: 'wc/default-bristle-solid', name: 'Solid Bristle' });
    expect(tips[1]).toMatchObject({ id: 'wc/default-bristle-solid-02', name: 'Solid Bristle 02' });
    expect(tips[2]).toMatchObject({ id: 'wc/default-bristle-solid-03', name: 'Solid Bristle 03' });
    // Wootha ids stay lexicographically sorted among themselves (moved
    // built-ins appended after them need not sort against the w-namespace).
    const woothaTips = tips.filter((tip) => tip.id.startsWith('wc/default-wootha-'));
    expect(woothaTips.length).toBeGreaterThan(0);
    const woothaIds = woothaTips.map((tip) => tip.id);
    expect(woothaIds).toEqual([...woothaIds].sort());
    expect(woothaTips[woothaTips.length - 1]).toMatchObject({
      id: 'wc/default-wootha-charcoal-023',
      name: 'Wootha Charcoal 023',
    });
  });
});

describe('builtinBrushTips — manifest children (fixture manifest via rawTips)', () => {
  const FIXTURE_TIPS: readonly ManifestTip[] = [
    {
      id: 'wc/default-fixture-a',
      name: 'Fixture A',
      file: 'fixture-a.mask',
      children: [
        { variant: 0, file: 'fixture-a-v0.mask' },
        { variant: 1, file: 'fixture-a-v1.mask' },
      ],
    },
    {
      id: 'wc/default-fixture-b',
      name: 'Fixture B',
      file: 'fixture-b.mask',
      children: [{ variant: 2, file: 'fixture-b-v2.mask' }],
    },
  ];
  const BASE_ENTRY_IDS = ['wc/default-fixture-a', 'wc/default-fixture-b'];
  const CHILD_ENTRY_IDS = [
    'wc/default-fixture-a#v0',
    'wc/default-fixture-a#v1',
    'wc/default-fixture-b#v2',
  ];

  it('Test 1: registers valid children via clone ids with fetched-array identity, bases first', async () => {
    const { port, calls, masks } = makeFakePort();
    const result = await loadBuiltinBrushTips(port, FIXTURE_TIPS);

    expect(result.loaded).toBe(2);
    expect(result.skipped).toEqual([]);
    expect(calls).toEqual([
      'fixture-a.mask',
      'fixture-a-v0.mask',
      'fixture-a-v1.mask',
      'fixture-b.mask',
      'fixture-b-v2.mask',
    ]);
    expect(resolveMask('wc/default-fixture-a')).toBe(masks.get('fixture-a.mask'));
    expect(resolveMask('wc/default-fixture-a#v0')).toBe(masks.get('fixture-a-v0.mask'));
    expect(resolveMask('wc/default-fixture-a#v1')).toBe(masks.get('fixture-a-v1.mask'));
    expect(resolveMask('wc/default-fixture-b')).toBe(masks.get('fixture-b.mask'));
    expect(resolveMask('wc/default-fixture-b#v2')).toBe(masks.get('fixture-b-v2.mask'));
    // Base entries first, then the child entries.
    expect(builtinMaskEntries().map((entry) => entry.id)).toEqual([
      ...BASE_ENTRY_IDS,
      ...CHILD_ENTRY_IDS,
    ]);
    expect(builtinMaskEntries()[2]!).toEqual({
      id: 'wc/default-fixture-a#v0',
      mask: masks.get('fixture-a-v0.mask'),
    });
    expect(builtinBrushTips.value.map((tip) => tip.id)).toEqual(BASE_ENTRY_IDS);
    expect(builtinBrushTips.value.some((tip) => tip.id.includes('#'))).toBe(false);
  });

  it('Test 2: a wrong-length child skips only that child', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { port } = makeFakePort({ 'fixture-a-v0.mask': new Uint8Array(TIP_MASK_BYTES - 1) });
      const result = await loadBuiltinBrushTips(port, FIXTURE_TIPS);

      expect(result.loaded).toBe(2);
      expect(result.skipped).toEqual(['wc/default-fixture-a#v0']);
      expect(resolveMask('wc/default-fixture-a#v0')).toBe(null);
      expect(resolveMask('wc/default-fixture-a')).not.toBe(null);
      expect(resolveMask('wc/default-fixture-a#v1')).not.toBe(null);
      expect(resolveMask('wc/default-fixture-b#v2')).not.toBe(null);
      expect(builtinMaskEntries()).toHaveLength(4);
      expect(builtinBrushTips.value).toHaveLength(2);
    } finally {
      warn.mockRestore();
    }
  });

  it('Test 2: a null or throwing child asset skips only that child', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { port } = makeFakePort({ 'fixture-b-v2.mask': null });
      const result = await loadBuiltinBrushTips(port, FIXTURE_TIPS);
      expect(result.loaded).toBe(2);
      expect(result.skipped).toEqual(['wc/default-fixture-b#v2']);
      expect(resolveMask('wc/default-fixture-b#v2')).toBe(null);
      expect(resolveMask('wc/default-fixture-b')).not.toBe(null);
      expect(resolveMask('wc/default-fixture-a#v0')).not.toBe(null);
    } finally {
      warn.mockRestore();
    }
  });

  it('Test 2: a port that throws for one child file skips only that child', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { port: basePort } = makeFakePort();
      const port: BuiltinTipMaskPort = async (file) => {
        if (file === 'fixture-a-v1.mask') throw new Error('asset missing');
        return basePort(file);
      };
      const result = await loadBuiltinBrushTips(port, FIXTURE_TIPS);
      expect(result.loaded).toBe(2);
      expect(result.skipped).toEqual(['wc/default-fixture-a#v1']);
      expect(resolveMask('wc/default-fixture-a#v1')).toBe(null);
      expect(resolveMask('wc/default-fixture-a#v0')).not.toBe(null);
    } finally {
      warn.mockRestore();
    }
  });

  it('Test 3: malformed child specs skip only those children', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const malformed: readonly ManifestTip[] = [
        {
          id: 'wc/default-fixture-malformed',
          name: 'Fixture malformed',
          file: 'malformed.mask',
          children: [
            { variant: 4, file: 'malformed-v4.mask' },
            { variant: 0, file: 'malformed-v0.mask' },
            { variant: 0, file: 'malformed-v0-dup.mask' },
            { variant: 1, file: 'nested/malformed-v1.mask' },
            { variant: 2, file: 'malformed-v2.mask' },
            { variant: 3, file: 'malformed\\v3.mask' },
            { variant: 'x', file: 'malformed-bad-variant.mask' } as unknown as ManifestChild,
          ],
        },
      ];
      const { port, calls, masks } = makeFakePort();
      const result = await loadBuiltinBrushTips(port, malformed);

      expect(result.loaded).toBe(1);
      expect(result.skipped).toEqual([
        'wc/default-fixture-malformed#v4',
        'wc/default-fixture-malformed#v0',
        'wc/default-fixture-malformed#v1',
        'wc/default-fixture-malformed#v3',
        'wc/default-fixture-malformed#child6',
      ]);
      // Only the base and the two lawful children reach the port.
      expect(calls).toEqual(['malformed.mask', 'malformed-v0.mask', 'malformed-v2.mask']);
      expect(resolveMask('wc/default-fixture-malformed')).toBe(masks.get('malformed.mask'));
      expect(resolveMask('wc/default-fixture-malformed#v0')).toBe(masks.get('malformed-v0.mask'));
      expect(resolveMask('wc/default-fixture-malformed#v2')).toBe(masks.get('malformed-v2.mask'));
      expect(resolveMask('wc/default-fixture-malformed#v1')).toBe(null);
      expect(resolveMask('wc/default-fixture-malformed#v3')).toBe(null);
      expect(resolveMask('wc/default-fixture-malformed#v4')).toBe(null);
      expect(builtinMaskEntries().map((entry) => entry.id)).toEqual([
        'wc/default-fixture-malformed',
        'wc/default-fixture-malformed#v0',
        'wc/default-fixture-malformed#v2',
      ]);
    } finally {
      warn.mockRestore();
    }
  });

  it('Test 4: a base whose mask fails skips its children too — no orphan clone entry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { port, calls } = makeFakePort({ 'fixture-a.mask': null });
      const result = await loadBuiltinBrushTips(port, FIXTURE_TIPS);

      expect(result.loaded).toBe(1);
      expect(result.skipped).toEqual(['wc/default-fixture-a']);
      expect(resolveMask('wc/default-fixture-a')).toBe(null);
      expect(resolveMask('wc/default-fixture-a#v0')).toBe(null);
      expect(resolveMask('wc/default-fixture-a#v1')).toBe(null);
      expect(calls).toEqual(['fixture-a.mask', 'fixture-b.mask', 'fixture-b-v2.mask']);
      expect(builtinMaskEntries().map((entry) => entry.id)).toEqual([
        'wc/default-fixture-b',
        'wc/default-fixture-b#v2',
      ]);
      expect(builtinBrushTips.value.map((tip) => tip.id)).toEqual(['wc/default-fixture-b']);
    } finally {
      warn.mockRestore();
    }
  });
});

describe('builtinBrushTips — the load', () => {
  it('registers every bundled mask and lists the tips in manifest order', async () => {
    const { port, calls, masks } = makeFakePort();
    const result = await loadBuiltinBrushTips(port);

    expect(result.loaded).toBe(manifestTips.length);
    expect(result.skipped).toEqual([]);
    expect(calls).toEqual(portCallOrder);
    expect(builtinBrushTips.value.map((tip) => tip.id)).toEqual(
      manifestTips.map((tip) => tip.id),
    );
    expect(builtinBrushTips.value.some((tip) => tip.id.includes('#'))).toBe(false);

    const baseEntries = builtinMaskEntries().slice(0, manifestTips.length);
    const childEntries = builtinMaskEntries().slice(manifestTips.length);
    for (const [index, tip] of builtinBrushTips.value.entries()) {
      const source = manifestTips[index]!;
      expect(tip.category).toBe('custom');
      expect(tip.name).toBe(source.name);
      // All-1 multipliers — a bundled tip is a neutral texture, never a brush.
      expect(tip).toMatchObject({ ...NEUTRAL_TOOL_OVERRIDES });
      expect(tip.rotation).toBe(1);
      // The registry returns the IDENTICAL array that was registered.
      const registered = resolveMask(tip.id);
      expect(registered).toBe(masks.get(source.file));
      expect(registered).toBe(baseEntries[index]!.mask);
      expect(baseEntries[index]!.id).toBe(tip.id);
    }
    let childIndex = 0;
    for (const source of manifestTips) {
      for (const child of source.children ?? []) {
        const cloneId = `${source.id}#v${child.variant}`;
        expect(resolveMask(cloneId)).toBe(masks.get(child.file));
        expect(childEntries[childIndex]!).toEqual({
          id: cloneId,
          mask: masks.get(child.file),
        });
        childIndex += 1;
      }
    }
    expect(childIndex).toBe(childEntries.length);
    expect(builtinMaskEntries()).toHaveLength(totalMaskFiles);
  });

  it('a wrong-length asset skips only that tip and never throws', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const bad = manifestTips[3]!;
      const { port } = makeFakePort({ [bad.file]: new Uint8Array(TIP_MASK_BYTES - 1) });
      const result = await loadBuiltinBrushTips(port);

      expect(result.loaded).toBe(manifestTips.length - 1);
      expect(result.skipped).toEqual([bad.id]);
      expect(resolveMask(bad.id)).toBe(null);
      for (const child of bad.children ?? []) {
        expect(resolveMask(`${bad.id}#v${child.variant}`)).toBe(null);
      }
      expect(builtinBrushTips.value).toHaveLength(manifestTips.length - 1);
      expect(builtinBrushTips.value.some((tip) => tip.id === bad.id)).toBe(false);
      expect(builtinMaskEntries()).toHaveLength(
        totalMaskFiles - 1 - childCountFor(bad),
      );
    } finally {
      warn.mockRestore();
    }
  });

  it('a null answer for one file skips only that tip', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const bad = manifestTips[7]!;
      const { port } = makeFakePort({ [bad.file]: null });
      const result = await loadBuiltinBrushTips(port);
      expect(result.loaded).toBe(manifestTips.length - 1);
      expect(result.skipped).toEqual([bad.id]);
      expect(resolveMask(bad.id)).toBe(null);
    } finally {
      warn.mockRestore();
    }
  });

  it('a port that throws for every file resolves zero tips and keeps the empty signal', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const before = builtinBrushTips.value;
      const port: BuiltinTipMaskPort = async () => {
        throw new Error('asset missing');
      };
      const result = await loadBuiltinBrushTips(port);

      expect(result.loaded).toBe(0);
      expect(result.skipped).toHaveLength(manifestTips.length);
      expect(builtinBrushTips.value).toBe(before);
      expect(builtinBrushTips.value).toHaveLength(0);
      expect(builtinMaskEntries()).toHaveLength(0);
    } finally {
      warn.mockRestore();
    }
  });

  it('is single-flight: concurrent callers share one port pass', async () => {
    const { port, calls } = makeFakePort();
    const [first, second] = await Promise.all([
      loadBuiltinBrushTips(port),
      loadBuiltinBrushTips(port),
    ]);
    expect(first).toBe(second);
    expect(calls).toHaveLength(totalMaskFiles);
  });

  it('is session-idempotent: a second call loads nothing and keeps the signal identity', async () => {
    const { port, calls } = makeFakePort();
    const first = await loadBuiltinBrushTips(port);
    const tipsAfterFirst = builtinBrushTips.value;
    const entriesAfterFirst = builtinMaskEntries();

    const second = await loadBuiltinBrushTips(port);

    expect(second).toBe(first);
    expect(calls, 'one port call per manifest file in total').toHaveLength(totalMaskFiles);
    expect(builtinBrushTips.value).toBe(tipsAfterFirst);
    expect(builtinMaskEntries()).toBe(entriesAfterFirst);
  });
});

describe('builtinBrushTips — the saved-response tip gate (quick 261202-m70)', () => {
  it('accepts a bundled wc/default-* tip (and its #vN clone ids) and rejects everything else', () => {
    expect(isBundledBrushTipId('wc/default-wootha-050')).toBe(true);
    expect(isBundledBrushTipId('wc/default-wootha-050#v2')).toBe(true);
    expect(isBundledBrushTipId('wc/default-fixture#v0')).toBe(true);
    expect(isBundledBrushTipId(manifestTips[0]!.id)).toBe(true);
    expect(isBundledBrushTipId(manifestTips[manifestTips.length - 1]!.id)).toBe(true);
    expect(isBundledBrushTipId('wc/custom-0123456789abcdef0123456789abcdef')).toBe(false);
    expect(isBundledBrushTipId('default')).toBe(false);
    expect(isBundledBrushTipId('')).toBe(false);
  });
});

describe('builtinBrushTips — the strip ordering law (tracer slice)', () => {
  it('yields Default, then the bundled tips in manifest order, then user imports', async () => {
    const { port } = makeFakePort();
    await loadBuiltinBrushTips(port);
    const custom: AquarelleTip = {
      id: 'wc/custom-tracer-fixture',
      category: 'custom',
      name: 'Tracer import',
      ...NEUTRAL_TOOL_OVERRIDES,
    };
    addCustomBrushTip(custom);
    try {
      const entries = textureEntries(builtinBrushTips.value, customBrushTips.value, new Set());
      expect(entries).toHaveLength(manifestTips.length + 2);
      expect(entries[0]).toEqual({ id: null, name: 'Default', unavailable: false });
      expect(entries.slice(1, 1 + manifestTips.length).map((entry) => entry.id)).toEqual(
        manifestTips.map((tip) => tip.id),
      );
      expect(entries[manifestTips.length + 1]).toEqual({
        id: 'wc/custom-tracer-fixture',
        name: 'Tracer import',
        unavailable: false,
      });
      // A bundled chip is never unavailable: its mask is either loaded or the
      // chip does not exist at all.
      expect(
        entries.slice(1, 1 + manifestTips.length).every((entry) => entry.unavailable === false),
      ).toBe(true);
    } finally {
      resetAquarelleBrushCatalog();
    }
  });

  it('splits the strip into a labelled app section and a labelled user section', async () => {
    const { port } = makeFakePort();
    await loadBuiltinBrushTips(port);
    const custom: AquarelleTip = {
      id: 'wc/custom-section-fixture',
      category: 'custom',
      name: 'Section import',
      ...NEUTRAL_TOOL_OVERRIDES,
    };
    addCustomBrushTip(custom);
    try {
      const sections = textureSections(
        builtinBrushTips.value,
        customBrushTips.value,
        new Set(['wc/custom-section-fixture']),
      );
      expect(sections.map((section) => section.key)).toEqual(['app', 'user']);
      expect(sections.map((section) => section.label)).toEqual(['Built-in', 'Your tips']);
      // The app section owns the Default chip and every bundled tip.
      expect(sections[0]!.entries).toHaveLength(manifestTips.length + 1);
      expect(sections[0]!.entries[0]).toEqual({ id: null, name: 'Default', unavailable: false });
      expect(sections[0]!.entries.slice(1).map((entry) => entry.id)).toEqual(
        manifestTips.map((tip) => tip.id),
      );
      // The user section carries the imports, unavailable flag included.
      expect(sections[1]!.entries).toEqual([
        { id: 'wc/custom-section-fixture', name: 'Section import', unavailable: true },
      ]);
    } finally {
      resetAquarelleBrushCatalog();
    }
  });

  it('omits the user section while the machine library is empty', async () => {
    const { port } = makeFakePort();
    await loadBuiltinBrushTips(port);
    const sections = textureSections(builtinBrushTips.value, customBrushTips.value, new Set());
    expect(sections.map((section) => section.key)).toEqual(['app']);
    expect(sections[0]!.entries[0]!.id).toBeNull();
    expect(sections[0]!.entries).toHaveLength(manifestTips.length + 1);
  });

  it('both boot branches await loadBuiltinBrushTips before the first render', () => {
    const source = readFileSync(resolve(__dirname, '../main.tsx'), 'utf8');
    // Once in the Studio branch, once in the main-window branch.
    expect(source.split('await loadBuiltinBrushTips();').length - 1).toBe(2);
    const studioAwait = source.indexOf('await loadBuiltinBrushTips();');
    const mainAwait = source.lastIndexOf('await loadBuiltinBrushTips();');
    expect(studioAwait, 'a Studio-branch await exists').toBeGreaterThanOrEqual(0);
    expect(
      source.indexOf('render(<PhysicsPaintStudio />, root)'),
      'the Studio render follows its await',
    ).toBeGreaterThan(studioAwait);
    expect(
      source.indexOf('render(<App />, root)'),
      'the main render follows its await',
    ).toBeGreaterThan(mainAwait);
  });
});
