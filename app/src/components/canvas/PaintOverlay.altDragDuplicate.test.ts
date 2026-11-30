import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 261130-qcb: source-contract pins for Alt+drag duplicate promotion in the
// Editor's paint Select tool. Text-level assertions only — no component mount
// (the overlay needs a Tauri host); same contract style as
// app/src/paintVersionDisciplineContract.test.ts.

const SRC = readFileSync(
  fileURLToPath(new URL('./PaintOverlay.tsx', import.meta.url)),
  'utf8',
);

/** Slice from `startMarker` to the next `endMarker`; both must exist. */
function region(startMarker: string, endMarker: string): { text: string; start: number } {
  const start = SRC.indexOf(startMarker);
  expect(start, `start marker not found: ${startMarker}`).toBeGreaterThanOrEqual(0);
  const end = SRC.indexOf(endMarker, start + startMarker.length);
  expect(end, `end marker not found after start: ${endMarker}`).toBeGreaterThan(start);
  return { text: SRC.slice(start, end), start };
}

/** Slice a nested `function <name>(` body up to the next nested function. */
function helperBody(name: string): string {
  const startMarker = `function ${name}(`;
  const start = SRC.indexOf(startMarker);
  expect(start, `helper not found: ${name}`).toBeGreaterThanOrEqual(0);
  const end = SRC.indexOf('\n  function ', start + startMarker.length);
  expect(end, `no nested function boundary after ${name}`).toBeGreaterThan(start);
  return SRC.slice(start, end);
}

describe('261130-qcb Alt+drag duplicate promotion contract', () => {
  describe('press-time path (unchanged)', () => {
    it('handleSelectPointerDown keeps the Alt branch calling beginDuplicateGesture and resets hasDragged', () => {
      const { text } = region(
        'function handleSelectPointerDown(',
        '// --- Pointer event handlers ---',
      );
      expect(text).toContain('if (e.altKey)');
      expect(text).toContain('beginDuplicateGesture(');
      expect(text).toContain('hasDragged.current = false');
    });

    it('beginDuplicateGesture clones the selection with fresh ids and switches selection to the clones', () => {
      const body = helperBody('beginDuplicateGesture');
      expect(body).toContain('crypto.randomUUID()');
      expect(body).toContain('duplicateCloneIds.current = cloneIds');
      expect(body).toContain('paintStore.selectedStrokeIds.value = new Set(cloneIds)');
    });
  });

  describe('mid-drag promotion', () => {
    const moveBranch = region(
      '// Handle select-mode drag (move selected strokes)',
      'if (!isDrawing.current) return;',
    );

    it('gates on Alt, once-per-gesture, and a committed drag', () => {
      expect(moveBranch.text).toContain('e.altKey');
      expect(moveBranch.text).toContain('!isDuplicating.current');
      expect(moveBranch.text).toContain('hasDragged.current');
      expect(moveBranch.text).toContain('promoteSelectDragToDuplicate(');
    });

    it('promotes BEFORE the selected-set read so the offset loop moves the clones in the same event', () => {
      const promoteIdx = moveBranch.text.indexOf('promoteSelectDragToDuplicate(');
      const selectedIdx = moveBranch.text.indexOf(
        'const selected = paintStore.selectedStrokeIds.peek();',
      );
      expect(promoteIdx, 'move-branch promotion call').toBeGreaterThanOrEqual(0);
      expect(selectedIdx, 'move-branch selected-set read').toBeGreaterThanOrEqual(0);
      expect(promoteIdx).toBeLessThan(selectedIdx);
    });
  });

  describe('drop-time promotion', () => {
    const finalize = region(
      '// Finalize select-mode drag',
      '} else if (transformSnapshot.current',
    );

    it('gates the same way and promotes BEFORE the duplicate finalize', () => {
      expect(finalize.text).toContain('e.altKey');
      expect(finalize.text).toContain('!isDuplicating.current');
      expect(finalize.text).toContain('hasDragged.current');
      expect(finalize.text).toContain('promoteSelectDragToDuplicate(');
      const promoteIdx = finalize.text.indexOf('promoteSelectDragToDuplicate(');
      const dupFinalizeIdx = finalize.text.indexOf('if (isDuplicating.current)');
      expect(promoteIdx, 'drop-site promotion call').toBeGreaterThanOrEqual(0);
      expect(dupFinalizeIdx, 'duplicate-undo finalize').toBeGreaterThanOrEqual(0);
      expect(promoteIdx).toBeLessThan(dupFinalizeIdx);
    });
  });

  describe('promoteSelectDragToDuplicate helper law', () => {
    it('guards on the press-time snapshot and orders capture -> restore -> clone', () => {
      const body = helperBody('promoteSelectDragToDuplicate');
      expect(body).toContain('if (!transformSnapshot.current) return;');
      const captureIdx = body.indexOf('captureElementSnapshot(');
      const restoreIdx = body.indexOf('restoreElementSnapshot(');
      const cloneIdx = body.indexOf('crypto.randomUUID()');
      expect(captureIdx, 'capture of the current dragged geometry').toBeGreaterThanOrEqual(0);
      expect(restoreIdx, 'restore of the press-time snapshot').toBeGreaterThan(captureIdx);
      expect(cloneIdx, 'clone with fresh ids').toBeGreaterThan(restoreIdx);
    });

    it('switches selection to the clones and marks the gesture as duplicating', () => {
      const body = helperBody('promoteSelectDragToDuplicate');
      expect(body).toContain('paintStore.selectedStrokeIds.value = new Set(cloneIds)');
      expect(body).toContain('isDuplicating.current = true');
      expect(body).toContain('duplicateCloneIds.current = cloneIds');
    });

    it('marks dirty, bumps paintVersion, invalidates the FX cache and requests a preview', () => {
      const body = helperBody('promoteSelectDragToDuplicate');
      expect(body).toContain('markDirty(');
      expect(body).toContain('paintVersion.value++');
      expect(body).toContain('invalidateFrameFxCache(');
      expect(body).toContain('requestPreview()');
    });

    it('re-arms no drag and records no history (one undo entry per gesture)', () => {
      const body = helperBody('promoteSelectDragToDuplicate');
      expect(body).not.toMatch(/isDragging\s*\.\s*current\s*=\s*true/);
      expect(body).not.toContain('pushAction(');
    });
  });

  it('keeps the single duplicate undo description', () => {
    expect(SRC).toContain('Duplicate ${cloneIds.length} element(s)');
  });
});
