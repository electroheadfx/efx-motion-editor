// ============================================================
//  WatercolorTextureStrip — the passive clones indicator (quick 261212-p1x).
//
//  Laws pinned here (plan Task 3, behavior test 5):
//    a user row whose base has registered clones shows ONE passive span
//      with data-clone-count = the registered clone count — on every
//      tips surface that renders the strip
//    the span is a bare orange dot (2026-12-14): no text child, the count
//      lives in the title alone; NO onClick and never writes the selection
//      (D-04: a display, not a control)
//    a base with no clones renders no clones span
//    the Default chip never shows one
// ============================================================

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  NEUTRAL_TOOL_OVERRIDES,
  cloneIdFor,
  registerMask,
  resetMaskRegistry,
  TIP_MASK_BYTES,
  type AquarelleTip,
} from '@efxlab/efx-watercolor';
import {
  replaceCustomBrushTips,
  resetAquarelleBrushCatalog,
} from '../../../stores/aquarelleBrushCatalog';
import {
  loadBuiltinBrushTips,
  resetBuiltinBrushTips,
} from '../../../stores/builtinBrushTips';
import { WatercolorTextureStrip } from './WatercolorTextureStrip';
import {
  aquarelleSelectedTextureId,
  resetAquarelleRecordState,
} from './aquarelleRecordState';

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function collect(node: unknown, out: TestVNode[] = []): TestVNode[] {
  if (node === null || node === undefined || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const child of node) collect(child, out);
    return out;
  }
  if (typeof node !== 'object') return out;
  const vnode = node as TestVNode;
  out.push(vnode);
  const children = vnode.props?.children;
  if (children !== undefined) collect(children, out);
  return out;
}

/**
 * Materialize the vnode tree so the chip's inner span becomes reachable —
 * `collect()` alone never invokes function components.
 */
function materialize(node: unknown): unknown {
  if (node === null || node === undefined || typeof node === 'boolean') return node;
  if (Array.isArray(node)) return node.map(materialize);
  if (typeof node !== 'object') return node;
  const vnode = node as TestVNode;
  if (typeof vnode.type === 'function') {
    try {
      return materialize((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props));
    } catch {
      return vnode;
    }
  }
  const children = vnode.props?.children;
  const list = children === undefined ? [] : Array.isArray(children) ? children : [children];
  return {
    ...vnode,
    props: { ...vnode.props, children: list.map(materialize) },
  } as TestVNode;
}

const BASE_ID = 'wc/custom-stripclones';
const BASE_MASK = (() => {
  const mask = new Uint8Array(TIP_MASK_BYTES);
  for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 29 + 5) % 256;
  return mask;
})();
const USER_TIP: AquarelleTip = {
  id: BASE_ID,
  category: 'custom',
  name: 'Cloney wash',
  ...NEUTRAL_TOOL_OVERRIDES,
};

function registerClones(count: number): void {
  for (let variant = 0; variant < count; variant += 1) {
    const cloneId = cloneIdFor(BASE_ID, variant);
    if (cloneId === null) continue;
    const mask = new Uint8Array(TIP_MASK_BYTES);
    mask.fill(40 + variant);
    registerMask(cloneId, mask);
  }
}

function chipFor(tree: unknown, textureId: string | null): TestVNode {
  const chip = collect(tree).find(
    (node) => node.props?.['data-testid'] === `watercolor-texture-chip-${textureId ?? 'default'}`,
  );
  expect(chip, `chip ${textureId ?? 'default'} renders`).toBeTruthy();
  return chip!;
}

function clonesSpans(node: TestVNode): TestVNode[] {
  return collect(node).filter(
    (inner) => inner.props?.class === 'watercolor-texture-chip-clones',
  );
}

beforeEach(() => {
  resetAquarelleRecordState();
  resetMaskRegistry();
  resetAquarelleBrushCatalog();
  resetBuiltinBrushTips();
  replaceCustomBrushTips([USER_TIP]);
  registerMask(BASE_ID, BASE_MASK);
  aquarelleSelectedTextureId.value = null;
});

afterEach(() => {
  resetBuiltinBrushTips();
});

describe('WatercolorTextureStrip — passive clones indicator (quick 261212-p1x)', () => {
  it('shows ONE passive dot badge on a base with 4 registered clones', () => {
    registerClones(4);
    const tree = materialize(WatercolorTextureStrip({}));
    const chip = chipFor(tree, BASE_ID);
    const spans = clonesSpans(chip);
    expect(spans).toHaveLength(1);
    const span = spans[0]!;
    expect(String(span.props['data-clone-count'])).toBe('4');
    expect(span.props.title).toBe('4 variations');
    // D-04: a display, never a control — no click, no selection write.
    expect(span.props.onClick).toBeUndefined();
    // 2026-12-14 (artist's ruling): the dot carries NO number
    // (materialize() normalizes children to an array).
    expect(span.props.children).toEqual([]);
  })

  it('the compact popover renders the badge too (same passive span)', () => {
    registerClones(4);
    const tree = materialize(WatercolorTextureStrip({ compact: true }));
    expect(clonesSpans(chipFor(tree, BASE_ID))).toHaveLength(1);
  })

  it('a base with no registered clones renders no clones span', () => {
    const tree = materialize(WatercolorTextureStrip({}));
    expect(clonesSpans(chipFor(tree, BASE_ID))).toHaveLength(0);
  })

  it('the Default chip never shows a clones span', () => {
    registerClones(4);
    const tree = materialize(WatercolorTextureStrip({}));
    expect(clonesSpans(chipFor(tree, null))).toHaveLength(0);
    // The base chip does — the registry count is per base id.
    expect(clonesSpans(chipFor(tree, BASE_ID))).toHaveLength(1);
  })

  it('counts exactly the registered clones of this base, not other tips', () => {
    registerClones(2);
    // A clone-shaped id of ANOTHER base must not inflate this chip's count.
    const foreign = cloneIdFor('wc/custom-other-base', 1);
    expect(foreign).not.toBe(null);
    registerMask(foreign!, new Uint8Array(TIP_MASK_BYTES));
    const tree = materialize(WatercolorTextureStrip({}));
    const span = clonesSpans(chipFor(tree, BASE_ID))[0]!;
    expect(String(span.props['data-clone-count'])).toBe('2');
  })

  // quick 261214-go7 / Strip Test 8: a built-in manifest row may carry
  // `children`; the boot loader registers them as `${id}#vN` in the mask
  // registry and the strip's passive registry walk lights the same orange-dot
  // badge — zero strip component change.
  it('renders the passive dot badge on a built-in child-bearing tip (fixture manifest)', async () => {
    const fixture = [
      {
        id: 'wc/default-fixture',
        name: 'Fixture',
        file: 'fixture.mask',
        children: [0, 1, 2, 3].map((variant) => ({ variant, file: `fixture-v${variant}.mask` })),
      },
    ]
    const loaded = await loadBuiltinBrushTips(
      async () => new Uint8Array(TIP_MASK_BYTES),
      fixture,
    )
    expect(loaded.loaded).toBe(1)
    const tree = materialize(WatercolorTextureStrip({}))
    const chip = chipFor(tree, 'wc/default-fixture')
    const spans = clonesSpans(chip)
    expect(spans).toHaveLength(1)
    const span = spans[0]!
    expect(String(span.props['data-clone-count'])).toBe('4')
    expect(span.props.title).toBe('4 variations')
    expect(span.props.onClick).toBeUndefined()
    expect(span.props.children).toEqual([])
  })
});
