import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(here, 'PhysicPaintProperties.tsx'), 'utf8');
const bridgeSource = readFileSync(resolve(here, '../../lib/physicPaintBridge.ts'), 'utf8');

describe('PhysicPaintProperties source contract', () => {
  it('renders Roto-only standalone actions and no obsolete Play launch path', () => {
    expect(source).toContain('Open Roto paint at the current editor frame.');
    expect(source).toContain('Delete the Roto paint frame at the current editor frame.');
    expect(source).not.toContain('Open Play paint');
    expect(source).not.toContain('activePlayRange');
  });

  it('passes the current frame, project canvas size, and derived workflow label to the Roto bridge', () => {
    // 261008-ful: the payload is assembled in exactly ONE place — the shared
    // bridge helper. This pin reads the bridge source so the sidebar and the
    // timeline FX-rail launcher stay welded to a single payload contract.
    const helper = bridgeSource.slice(
      bridgeSource.indexOf('export async function openPhysicPaintForLayer'),
      bridgeSource.indexOf('export async function openPhysicPaintCanvas'),
    );
    expect(helper).toContain('timelineStore.currentFrame.peek()');
    expect(helper).toContain('width: projectStore.width.peek()');
    expect(helper).toContain('height: projectStore.height.peek()');
    expect(helper).toContain('fps: projectStore.fps.peek()');
    expect(helper).toContain('workflowLabel: fxLayout?.headerLabel');
    expect(helper).toContain('openPhysicPaintCanvas(');
    expect(helper).not.toContain('requestedWorkflowMode');

    // Single-path pin: the sidebar routes through the helper and never
    // assembles/directly calls the raw bridge itself.
    expect(source).toContain('openPhysicPaintForLayer(layer)');
    expect(source).not.toContain('openPhysicPaintCanvas(');
  });

  it('keeps Roto-only copy and no success status log', () => {
    expect(source).not.toContain('Opened Roto paint');
    expect(source).not.toContain('setStatusMessage');
    expect(source).not.toContain('Opening Play paint');
  });

  it('reports apply failures through the error line only', () => {
    const handler = source.slice(source.indexOf('const handleApplyResult'), source.indexOf('window.addEventListener'));
    expect(handler).toContain('setErrorMessage(result.error');
  });

  it('renders opacity with the shared SliderStepper and drops the standalone label', () => {
    expect(source).toContain('<SliderStepper');
    expect(source).toContain('ariaLabel="Opacity"');
    expect(source).not.toContain('type="range"');
    expect(source).not.toContain('Standalone Canvas');
  });

  it('keeps invalid context copy and readable button labels', () => {
    expect(source).toContain('Select a physics paint layer and frame first.');
    expect(source).toContain('disabled:opacity-50 disabled:cursor-not-allowed');
  });
});

describe('Physics paint layer row surface (261006-dfy)', () => {
  it('renders a display name with fallback, never the raw layer id', () => {
    expect(source).not.toContain('Layer ID');
    expect(source).not.toContain('title={layer.id}');
    expect(source).toContain('layer.name.trim()');
    expect(source).toContain('Physics paint ${');
  });

  it('removes the output-status block', () => {
    expect(source).not.toContain('Rendered Output');
  });

  it('accents the row with the existing token, no literal hex', () => {
    expect(source).toContain("borderLeft: '2px solid var(--color-accent)'");
    expect(source).not.toContain('#2D5BE3');
  });
});

describe('single-click card contract (261130-frh)', () => {
  it('binds a single click on the card to the guarded open path', () => {
    expect(source).not.toContain('onDblClick');
    const cardClickCount = (source.match(/onClick=\{handleOpenCanvas\}/g) ?? []).length;
    expect(cardClickCount).toBe(1);
    // The inert-when-invalid rule AND the no-double-open/busy guard survive verbatim.
    expect(source).toContain('if (!validContext || opening) return;');
  });

  it('retires the launch button and its busy label', () => {
    expect(source).not.toContain("'Opening Roto paint...'");
    expect(source).not.toContain(": 'Roto paint'");
  });

  it('reads Edit plus the live current frame', () => {
    expect(source).toContain('>Edit<');
    expect(source).not.toContain('Current frame');
    expect(source).toContain('{currentFrame}');
  });

  it('moves the resting background to a class and keeps the accent border inline', () => {
    expect(source).toContain('bg-(--sidebar-input-bg)');
    expect(source).toContain("style={{ borderLeft: '2px solid var(--color-accent)' }}");
  });

  it('tints the hover orange only when valid and not opening', () => {
    const hoverCount = (source.match(/hover:bg-\[#FF6633\]\/15/g) ?? []).length;
    expect(hoverCount).toBe(1);
    expect(source).toContain("validContext && !opening ? 'cursor-pointer hover:bg-[#FF6633]/15' : 'cursor-default'");
  });

  it('gates role, tab stop and keyboard activation on a valid context', () => {
    expect(source).toContain("role={validContext ? 'button' : undefined}");
    expect(source).toContain('tabIndex={validContext ? 0 : undefined}');
    expect(source).toContain('onKeyDown={validContext ? handleCardKeyDown : undefined}');
    expect(source).toContain('aria-busy');
    expect(source).toContain("event.key === 'Enter'");
    expect(source).toContain("event.key === ' '");
  });

  it('stops propagation exactly twice: the Delete Roto click and the card keydown', () => {
    // The CanvasArea window-level Space handlers skip only INPUT/TEXTAREA/
    // contentEditable, so the card keydown must stop Space or it would also
    // toggle playback. Delete Roto stays a sibling and guards its own click.
    const stopCount = (source.match(/stopPropagation/g) ?? []).length;
    expect(stopCount).toBe(2);

    const deleteIdx = source.indexOf('Delete Roto');
    const deleteBlock = source.slice(source.lastIndexOf('<button', deleteIdx), source.indexOf('</button>', deleteIdx));
    expect(deleteBlock).toContain('event.stopPropagation()');
  });

  it('keeps Delete Roto conditional on a frame that owns a roto frame', () => {
    expect(source).toContain('hasCurrentRotoFrame ?');
  });
});
