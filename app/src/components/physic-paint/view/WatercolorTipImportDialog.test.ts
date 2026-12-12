/**
 * tip-import-refused — the ONE import dialog's rendered surface.
 *
 * Behavior pins only (state, test ids, text). The look is artist UAT;
 * no CSS is asserted. The dialog is a pure function of the module
 * store, so each case drives the store and reads the returned vnode.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WatercolorTipImportDialog } from './WatercolorTipImportDialog';
import {
  beginTipImport,
  closeTipImportProgress,
  failTipImport,
  markTipImportStage,
} from './watercolorTipImport';

interface TestVNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function childrenOf(node: TestVNode): unknown[] {
  const children = node.props?.children;
  if (children === null || children === undefined || typeof children === 'boolean') return [];
  return Array.isArray(children) ? children : [children];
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
      walkText((current as TestVNode).props?.children);
    }
  };
  walkText(node);
  return parts.join(' ');
}

function nodeWithTestId(tree: unknown, testId: string): TestVNode | undefined {
  return [...walk(tree)].find((node) => node.props?.['data-testid'] === testId);
}

beforeEach(() => {
  closeTipImportProgress();
});

afterEach(() => {
  closeTipImportProgress();
});

describe('WatercolorTipImportDialog', () => {
  it('renders nothing while idle', () => {
    expect(WatercolorTipImportDialog()).toBe(null);
  });

  it('names the file, the stage message and the four-step ladder while running', () => {
    beginTipImport('feather-tip.png');
    const tree = WatercolorTipImportDialog();
    expect(nodeWithTestId(tree, 'watercolor-tip-import-dialog')).toBeDefined();
    expect(textContent(tree)).toContain('feather-tip.png');
    for (const label of ['Reading image', 'Decoding image', 'Save to library', 'Update catalog']) {
      expect(textContent(tree)).toContain(label);
    }
    expect(nodeWithTestId(tree, 'watercolor-tip-import-stage-reading')?.props?.['data-state']).toBe(
      'active',
    );
    expect(nodeWithTestId(tree, 'watercolor-tip-import-stage-decoding')?.props?.['data-state']).toBe(
      'pending',
    );
    expect(nodeWithTestId(tree, 'watercolor-tip-import-error')).toBeUndefined();
    // The bar names its real fraction (one quarter per started stage) and the
    // message under it names the stage the import is in.
    expect(nodeWithTestId(tree, 'watercolor-tip-import-progress')?.props?.['aria-valuenow']).toBe(25);
    expect(textContent(nodeWithTestId(tree, 'watercolor-tip-import-message'))).toContain(
      'Reading image',
    );

    markTipImportStage('decoding');
    const advanced = WatercolorTipImportDialog();
    expect(nodeWithTestId(advanced, 'watercolor-tip-import-stage-reading')?.props?.['data-state']).toBe(
      'done',
    );
    expect(nodeWithTestId(advanced, 'watercolor-tip-import-stage-decoding')?.props?.['data-state']).toBe(
      'active',
    );
    expect(nodeWithTestId(advanced, 'watercolor-tip-import-progress')?.props?.['aria-valuenow']).toBe(
      50,
    );
    expect(textContent(nodeWithTestId(advanced, 'watercolor-tip-import-message'))).toContain(
      'Decoding image',
    );
  });

  it('holds the TRUE failure with its stage and elapsed time until dismissed', () => {
    beginTipImport('silent.png');
    markTipImportStage('decoding');
    markTipImportStage('saving');
    failTipImport('host-did-not-answer', 15_000);
    const tree = WatercolorTipImportDialog();
    const error = nodeWithTestId(tree, 'watercolor-tip-import-error');
    expect(error).toBeDefined();
    expect(textContent(error)).toContain('did not answer');
    expect(textContent(error), 'the write may have landed').toContain('may or may not have been saved');
    expect(nodeWithTestId(tree, 'watercolor-tip-import-stage-saving')?.props?.['data-state']).toBe(
      'failed',
    );
    expect(nodeWithTestId(tree, 'watercolor-tip-import-progress')?.props?.['aria-valuenow']).toBe(75);
    const message = nodeWithTestId(tree, 'watercolor-tip-import-message');
    expect(textContent(message)).toContain('Save to library');
    expect(textContent(message)).toContain('15.0 s');

    const dismiss = nodeWithTestId(tree, 'watercolor-tip-import-dismiss');
    expect(dismiss).toBeDefined();
    (dismiss!.props?.['onClick'] as () => void)();
    expect(WatercolorTipImportDialog()).toBe(null);
  });

  it('closes on success (store transition to idle)', () => {
    beginTipImport('arrival.png');
    markTipImportStage('updating');
    closeTipImportProgress();
    expect(WatercolorTipImportDialog()).toBe(null);
  });
});
