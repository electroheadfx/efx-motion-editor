// @vitest-environment node
// ============================================================
//  quick 261202-m70 — the User responses section and the Save
//  dialog (Task 2).
//
//  The Brush tab's User responses section is scoped to the active
//  tool, lands a saved snapshot through `landAquarelleSavedResponse`
//  (no selection commit), and supports inline rename (Enter commits
//  through the store's mutation port, Escape cancels) and delete.
//  The Save dialog prefills a name and saves NOTHING on open; only
//  an explicit confirm sends the save, and a custom tip disables it.
//  Render tests materialize the vnode tree (no DOM environment).
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mediumById } from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import {
  SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS,
  type PhysicPaintSavedBrushResponse,
} from '../../../types/physicPaint';
import {
  DEFAULT_AQUARELLE_PARAMS,
  activeSavedResponseId,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleLiftSize,
  aquarelleLiftTipId,
  aquarelleParams,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolOverrides,
  aquarelleToolSessionMemory,
  aquarelleWorkingHeight,
  aquarellePaintCanonicalFromPx,
  resetAquarelleRecordState,
} from './aquarelleRecordState';
import {
  _setBrushResponsesMutationPort,
  replaceSavedBrushResponses,
  resetSavedBrushResponses,
  type BrushResponseMutation,
} from '../../../stores/aquarelleBrushResponses';
import {
  AquarelleUserResponsesSection,
  aquarelleUserResponseRenameError,
  aquarelleUserResponseRenameId,
  setAquarelleUserResponseRenameDraft,
  setAquarelleUserResponseRenameError,
  setAquarelleUserResponseRenameId,
} from './AquarelleUserResponsesSection';
import {
  AquarelleUserResponseDialog,
  aquarelleUserResponseDialogDraft,
  aquarelleUserResponseDialogError,
  aquarelleUserResponseDialogOpen,
  closeAquarelleUserResponseDialog,
  openAquarelleUserResponseDialog,
  setAquarelleUserResponseDialogDraft,
} from './AquarelleUserResponseDialog';

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function childrenOf(node: TestVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
}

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
  return {
    ...vnode,
    props: {
      ...vnode.props,
      children: childrenOf(vnode).map(materialize),
    },
  } as TestVNode;
}

function* walk(node: unknown): Generator<TestVNode> {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (Array.isArray(node)) {
    for (const child of node) yield* walk(child);
    return;
  }
  if (typeof node !== 'object') return;
  const vnode = node as TestVNode;
  yield vnode;
  for (const child of childrenOf(vnode)) yield* walk(child);
}

function textContent(node: unknown): string {
  const parts: string[] = [];
  const walkText = (current: unknown) => {
    if (typeof current === 'string' || typeof current === 'number') {
      parts.push(String(current));
      return;
    }
    if (current === null || current === undefined || typeof current === 'boolean') return;
    if (Array.isArray(current)) {
      for (const child of current) walkText(child);
      return;
    }
    if (typeof current === 'object') {
      const vnode = current as TestVNode;
      if (typeof vnode.type === 'function') {
        try {
          walkText((vnode.type as (props: Record<string, unknown>) => unknown)(vnode.props));
        } catch {
          /* keep walking */
        }
        return;
      }
      walkText(vnode.props?.children);
    }
  };
  walkText(node);
  return parts.join(' ');
}

function findTestId(tree: TestVNode, testId: string): TestVNode | undefined {
  return [...walk(tree)].find((node) => node.props?.['data-testid'] === testId);
}

function renderSection(): TestVNode | null {
  const vnode = AquarelleUserResponsesSection();
  if (vnode === null) return null;
  return materialize(vnode) as TestVNode;
}

function renderDialog(): TestVNode {
  return materialize(AquarelleUserResponseDialog()) as TestVNode;
}

async function flushPromises(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

const ACRYLIC_RECORD = mediumById('acrylic')!.params;

function resetRecordState(): void {
  resetAquarelleRecordState();
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS, ...ACRYLIC_RECORD };
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleToolOverrides.value = { ...NEUTRAL_TOOL_OVERRIDES };
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedMediumId.value = 'acrylic';
  aquarelleWorkingHeight.value = 1080;
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
  activeSavedResponseId.value = null;
  aquarelleLiftTipId.value = 'filbert';
  aquarelleLiftSize.value = 12;
}

function entry(
  id: string,
  overrides: Partial<PhysicPaintSavedBrushResponse> = {},
): PhysicPaintSavedBrushResponse {
  return {
    id,
    tool: 'brush',
    name: 'My Gouache',
    sizePx: 150,
    params: { granulation: 44, load: 60 },
    textureId: 'wc/default-wootha-017',
    basePresetId: 'bristle-round',
    ...overrides,
  };
}

interface FakePort {
  mutations: BrushResponseMutation[];
  verdict: { ok: boolean; reason?: string };
}

function installFakePort(): FakePort {
  const port: FakePort = { mutations: [], verdict: { ok: true } };
  _setBrushResponsesMutationPort(async (mutation) => {
    port.mutations.push(mutation);
    return port.verdict;
  });
  return port;
}

/** Minimal canvas stub so the default Round preview can paint under node. */
function makeStubCanvas(): Record<string, unknown> {
  return {
    width: 0,
    height: 0,
    dataset: {} as Record<string, string>,
    clientWidth: 0,
    clientHeight: 0,
    getContext: () => ({
      setTransform() {},
      clearRect() {},
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData() {},
      drawImage() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      globalAlpha: 1,
    }),
  };
}

let originalDocument: typeof globalThis.document;

beforeEach(() => {
  originalDocument = globalThis.document;
  Object.assign(globalThis, {
    document: {
      createElement: () => makeStubCanvas(),
    },
  });
  resetRecordState();
  resetSavedBrushResponses();
  // The module-scope editor signals are writable only through their setters
  // (the exported signals are read-only views).
  setAquarelleUserResponseRenameId(null);
  setAquarelleUserResponseRenameDraft('');
  setAquarelleUserResponseRenameError(null);
  closeAquarelleUserResponseDialog();
  setAquarelleUserResponseDialogDraft('');
});

afterEach(() => {
  _setBrushResponsesMutationPort(null);
  resetSavedBrushResponses();
  Object.assign(globalThis, { document: originalDocument });
});

describe('AquarelleUserResponsesSection (quick 261202-m70)', () => {
  it('renders nothing for the Eraser tool', () => {
    aquarelleActiveTool.value = 'lift';
    expect(AquarelleUserResponsesSection()).toBeNull();
  });

  it('renders the heading and the empty hint when the tool has no saved responses', () => {
    aquarelleActiveTool.value = 'water';
    const tree = renderSection()!;
    const section = findTestId(tree, 'brush-response-user-section');
    expect(section, 'the section root must render').toBeTruthy();
    expect(textContent(section), 'the heading').toContain('User responses');
    expect(textContent(section), 'the empty hint').toContain('No saved responses for this tool');
    expect(section!.props?.style, 'the section spans both grid columns').toMatchObject({
      gridColumn: '1 / -1',
    });
  });

  it('lists only the active tool\'s saved responses', () => {
    replaceSavedBrushResponses([
      entry('resp-aaaaaaaa-1111', { name: 'Brush one' }),
      entry('resp-bbbbbbbb-2222', { tool: 'water', name: 'Water one' }),
      entry('resp-cccccccc-3333', { tool: 'water', name: 'Water two' }),
    ]);
    aquarelleActiveTool.value = 'water';
    const tree = renderSection()!;
    const rows = [...walk(tree)].filter((node) => {
      const id = node.props?.['data-testid'];
      return typeof id === 'string' && id.startsWith('brush-response-user-row-');
    });
    expect(rows.map((row) => row.props?.['data-testid'])).toEqual([
      'brush-response-user-row-resp-bbbbbbbb-2222',
      'brush-response-user-row-resp-cccccccc-3333',
    ]);
    expect(textContent(tree), 'scoped to the Water tool').not.toContain('Brush one');
  });

  it('shows the default Round preview and a user badge in each saved row', () => {
    const saved = entry('resp-iiiiiiii-9999', { basePresetId: 'pen' });
    replaceSavedBrushResponses([saved]);
    const tree = renderSection()!;
    const thumb = findTestId(tree, 'brush-response-user-thumb-resp-iiiiiiii-9999');
    expect(thumb, 'the saved row carries the default preview').toBeTruthy();
    expect(thumb!.type, 'the default preview is the procedural Round thumb').toBe('canvas');
    expect(thumb!.props?.['width']).toBe(150);
    expect(
      findTestId(tree, 'brush-response-user-badge-resp-iiiiiiii-9999'),
      'the user badge marks the row',
    ).toBeTruthy();
  });

  it('a legacy row without a base preset still shows the default preview', () => {
    const saved = entry('resp-kkkkkkkk-0000', {
      name: 'Pen 1B copy',
      basePresetId: undefined,
    });
    replaceSavedBrushResponses([saved]);
    const tree = renderSection()!;
    const thumb = findTestId(tree, 'brush-response-user-thumb-resp-kkkkkkkk-0000');
    expect(thumb?.type).toBe('canvas');
    expect(findTestId(tree, 'brush-response-user-badge-resp-kkkkkkkk-0000')).toBeTruthy();
  });

  it('picking a saved response lands its snapshot with no selection commit', () => {
    const saved = entry('resp-dddddddd-4444');
    replaceSavedBrushResponses([saved]);
    const port = installFakePort();
    const tree = renderSection()!;
    const pick = findTestId(tree, 'brush-response-user-pick-resp-dddddddd-4444');
    expect(pick, 'the pick control must render').toBeTruthy();
    (pick!.props?.['onClick'] as () => void)();

    expect(aquarelleParams.value.granulation).toBe(44);
    expect(aquarelleParams.value.load).toBe(60);
    expect(aquarelleParams.value.size).toBeCloseTo(
      aquarellePaintCanonicalFromPx(saved.sizePx),
      10,
    );
    expect(aquarelleSelectedTextureId.value).toBe('wc/default-wootha-017');
    expect(activeSavedResponseId.value).toBe(saved.id);
    expect(port.mutations, 'a pick is not a store mutation').toHaveLength(0);

    const source = readFileSync(resolve(__dirname, 'AquarelleUserResponsesSection.tsx'), 'utf8');
    expect(source, 'the pick never commits a selection edit').not.toContain(
      'commitAquarelle',
    );
  });

  it('inline rename commits on Enter through the store port', async () => {
    const saved = entry('resp-eeeeeeee-5555');
    replaceSavedBrushResponses([saved]);
    const port = installFakePort();

    let tree = renderSection()!;
    const rename = findTestId(tree, 'brush-response-user-rename-resp-eeeeeeee-5555');
    expect(rename, 'the rename control must render').toBeTruthy();
    (rename!.props?.['onClick'] as () => void)();

    tree = renderSection()!;
    const input = findTestId(tree, 'brush-response-user-rename-input-resp-eeeeeeee-5555');
    expect(input, 'the inline input must render').toBeTruthy();
    expect(input!.props?.['value'], 'the draft starts at the current name').toBe('My Gouache');
    (input!.props?.['onInput'] as (event: unknown) => void)({
      currentTarget: { value: '  Renamed  ' },
    });
    (input!.props?.['onKeyDown'] as (event: unknown) => void)({ key: 'Enter' });
    await flushPromises();

    expect(port.mutations).toEqual([
      { operation: 'rename', id: saved.id, name: 'Renamed' },
    ]);
    expect(aquarelleUserResponseRenameId.value, 'the editor closes on success').toBeNull();
  });

  it('Escape cancels the rename and writes nothing', async () => {
    replaceSavedBrushResponses([entry('resp-ffffffff-6666')]);
    const port = installFakePort();
    let tree = renderSection()!;
    (findTestId(tree, 'brush-response-user-rename-resp-ffffffff-6666')!.props?.[
      'onClick'
    ] as () => void)();
    tree = renderSection()!;
    const input = findTestId(tree, 'brush-response-user-rename-input-resp-ffffffff-6666');
    (input!.props?.['onInput'] as (event: unknown) => void)({
      currentTarget: { value: 'Other' },
    });
    (input!.props?.['onKeyDown'] as (event: unknown) => void)({ key: 'Escape' });
    await flushPromises();
    expect(port.mutations).toHaveLength(0);
    expect(aquarelleUserResponseRenameId.value).toBeNull();
  });

  it('keeps a refused rename error inline', async () => {
    replaceSavedBrushResponses([entry('resp-gggggggg-7777')]);
    const port = installFakePort();
    port.verdict = { ok: false, reason: 'name-taken' };
    let tree = renderSection()!;
    (findTestId(tree, 'brush-response-user-rename-resp-gggggggg-7777')!.props?.[
      'onClick'
    ] as () => void)();
    tree = renderSection()!;
    const input = findTestId(tree, 'brush-response-user-rename-input-resp-gggggggg-7777');
    (input!.props?.['onInput'] as (event: unknown) => void)({
      currentTarget: { value: 'Taken' },
    });
    (input!.props?.['onKeyDown'] as (event: unknown) => void)({ key: 'Enter' });
    await flushPromises();

    tree = renderSection()!;
    expect(aquarelleUserResponseRenameId.value, 'the editor stays open').toBe('resp-gggggggg-7777');
    expect(aquarelleUserResponseRenameError.value, 'the error is kept in module state').toBeTruthy();
    const error = findTestId(tree, 'brush-response-user-rename-error-resp-gggggggg-7777');
    expect(error, 'the error renders inline').toBeTruthy();
  });

  it('delete sends the id through the store port', async () => {
    const saved = entry('resp-hhhhhhhh-8888');
    replaceSavedBrushResponses([saved]);
    const port = installFakePort();
    const tree = renderSection()!;
    const remove = findTestId(tree, 'brush-response-user-delete-resp-hhhhhhhh-8888');
    expect(remove, 'the delete control must render').toBeTruthy();
    (remove!.props?.['onClick'] as () => void)();
    await flushPromises();
    expect(port.mutations).toEqual([{ operation: 'delete', id: saved.id }]);
  });
});

describe('AquarelleUserResponseDialog (quick 261202-m70)', () => {
  it('prefills the shown response name and saves nothing on open', () => {
    const port = installFakePort();
    expect(aquarelleUserResponseDialogOpen.value).toBe(false);
    openAquarelleUserResponseDialog();
    expect(aquarelleUserResponseDialogOpen.value).toBe(true);
    expect(aquarelleUserResponseDialogDraft.value).toBe('Gouache Round copy');

    const tree = renderDialog();
    const overlay = findTestId(tree, 'brush-response-save-overlay');
    expect(overlay, 'the dialog renders as a local modal overlay').toBeTruthy();
    expect(
      (overlay!.props?.['style'] as Record<string, unknown>)['position'],
      'the overlay is fixed — never laid out at the bottom of the scrolling panel',
    ).toBe('fixed');
    const input = findTestId(tree, 'brush-response-save-name');
    expect(input, 'the name input must render').toBeTruthy();
    expect(input!.props?.['value']).toBe('Gouache Round copy');
    expect(input!.props?.['maxLength'], 'the input caps the name at the shared bound').toBe(
      SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS,
    );
    expect(
      findTestId(tree, 'brush-response-save-dialog')!.props?.['role'],
      'the card is a modal dialog',
    ).toBe('dialog');
    expect(port.mutations, 'opening never saves').toHaveLength(0);
  });

  it('falls back to the tool label for the tools with no response family', () => {
    aquarelleActiveTool.value = 'water';
    openAquarelleUserResponseDialog();
    expect(aquarelleUserResponseDialogDraft.value).toBe('Water setting');
    aquarelleActiveTool.value = 'pen';
    openAquarelleUserResponseDialog();
    expect(aquarelleUserResponseDialogDraft.value).toBe('Pen setting');
  });

  it('confirm sends the save and closes on success', async () => {
    const port = installFakePort();
    openAquarelleUserResponseDialog();
    let tree = renderDialog();
    const input = findTestId(tree, 'brush-response-save-name');
    (input!.props?.['onInput'] as (event: unknown) => void)({
      currentTarget: { value: '  My saved  ' },
    });
    const confirm = findTestId(tree, 'brush-response-save-confirm');
    expect(confirm, 'the confirm control must render').toBeTruthy();
    expect(confirm!.props?.['disabled']).toBe(false);
    (confirm!.props?.['onClick'] as () => void)();
    await flushPromises();

    expect(port.mutations).toHaveLength(1);
    expect(port.mutations[0]!.operation).toBe('save');
    if (port.mutations[0]!.operation === 'save') {
      expect(port.mutations[0]!.entry.name).toBe('My saved');
      expect(port.mutations[0]!.entry.tool).toBe('brush');
      expect(port.mutations[0]!.entry.basePresetId, 'the save names its factory preview').toBe(
        'bristle-round',
      );
    }
    expect(aquarelleUserResponseDialogOpen.value, 'success closes the dialog').toBe(false);
  });

  it('cancel closes and writes nothing', async () => {
    const port = installFakePort();
    openAquarelleUserResponseDialog();
    const tree = renderDialog();
    const cancel = findTestId(tree, 'brush-response-save-cancel');
    expect(cancel, 'the cancel control must render').toBeTruthy();
    (cancel!.props?.['onClick'] as () => void)();
    await flushPromises();
    expect(aquarelleUserResponseDialogOpen.value).toBe(false);
    expect(port.mutations).toHaveLength(0);
  });

  it('subscribes to the texture in the render body and re-checks freshly on confirm (IN-01)', () => {
    const source = readFileSync(resolve(__dirname, 'AquarelleUserResponseDialog.tsx'), 'utf8');
    expect(source, 'the render body reads .value, not peek()').toContain(
      'aquarelleSelectedTextureId.value',
    );
    expect(source, 'confirm keeps a fresh peek()').toContain(
      'aquarelleSelectedTextureId.peek()',
    );
  });

  it('renders the custom-tip hint and disables confirm for a custom texture', async () => {
    aquarelleSelectedTextureId.value = 'wc/custom-0123456789abcdef';
    const port = installFakePort();
    openAquarelleUserResponseDialog();
    const tree = renderDialog();
    const hint = findTestId(tree, 'brush-response-save-hint');
    expect(hint, 'the custom-tip hint must render').toBeTruthy();
    expect(textContent(hint)).toContain('bundled');
    const confirm = findTestId(tree, 'brush-response-save-confirm');
    expect(confirm!.props?.['disabled'], 'confirm is disabled').toBe(true);
    // Even a direct invocation refuses: the gate is not only visual.
    (confirm!.props?.['onClick'] as () => void)();
    await flushPromises();
    expect(port.mutations).toHaveLength(0);
  });

  it('keeps a refused save error in the dialog', async () => {
    const port = installFakePort();
    port.verdict = { ok: false, reason: 'name-taken' };
    openAquarelleUserResponseDialog();
    const tree = renderDialog();
    (findTestId(tree, 'brush-response-save-confirm')!.props?.['onClick'] as () => void)();
    await flushPromises();
    expect(aquarelleUserResponseDialogOpen.value, 'a refusal keeps the dialog open').toBe(true);
    expect(aquarelleUserResponseDialogError.value, 'the error is kept in module state').toBeTruthy();
    const error = findTestId(renderDialog(), 'brush-response-save-error');
    expect(error, 'the error renders inline').toBeTruthy();
  });
});
