// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computed } from '@preact/signals';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  captureInFlightRevision,
  isStudioOperationInFlight,
  notifyCaptureInFlightChanged,
} from './studioOperationLatch';
import {
  aquarelleScriptEditInFlightRevision,
  setAquarelleScriptEditInFlight,
} from './aquarelleStrokeSelection';
import { wireframeSettleInFlight } from './scriptStrokeEdition';
import { pathEditRebakeActive } from './vectorPathSession';

/**
 * 261130-gto Task 3: ONE operation-in-flight latch over the existing gates.
 *
 * The four canvas actions (Re-render, Undo, Redo, Flash-dry) gate on a single
 * computed derived from the shipped gates — script apply, path-edit re-bake,
 * undo/redo replay, script edit, capture settlement and wireframe settle — and
 * the action entry points refuse programmatic re-entry (menu Cmd+Z, Shift+R,
 * F) while it reports true. No timers, no new booleans of state: plain refs
 * stay truth, revision signals are the reactive edges.
 *
 * Unit rows drive the real gate modules; the source pins read the Studio as
 * text (the node vitest env never imports the 12k-line component).
 */

const here = dirname(fileURLToPath(import.meta.url));
const studioPath = resolve(here, '../PhysicsPaintStudio.tsx');
const studioViewPath = resolve(here, './PhysicsPaintStudioView.tsx');
const modulePath = resolve(here, './studioOperationLatch.ts');

const QUITE = { applying: false, capturesInFlight: false };

/** Strip block + line comments so counts never trip on prose. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function count(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

describe('isStudioOperationInFlight', () => {
  beforeEach(() => {
    setAquarelleScriptEditInFlight(false);
    wireframeSettleInFlight.value = false;
    pathEditRebakeActive.value = false;
    aquarelleScriptEditInFlightRevision.value = 0;
    captureInFlightRevision.value = 0;
  });
  afterEach(() => {
    setAquarelleScriptEditInFlight(false);
    wireframeSettleInFlight.value = false;
    pathEditRebakeActive.value = false;
  });

  it('reports the applying and capturesInFlight inputs', () => {
    expect(isStudioOperationInFlight(QUITE)).toBe(false);
    expect(isStudioOperationInFlight({ applying: true, capturesInFlight: false })).toBe(true);
    expect(isStudioOperationInFlight({ applying: false, capturesInFlight: true })).toBe(true);
  });

  it('reports each existing gate alone and its terminal again', () => {
    pathEditRebakeActive.value = true;
    expect(isStudioOperationInFlight(QUITE)).toBe(true);
    pathEditRebakeActive.value = false;
    expect(isStudioOperationInFlight(QUITE)).toBe(false);

    wireframeSettleInFlight.value = true;
    expect(isStudioOperationInFlight(QUITE)).toBe(true);
    wireframeSettleInFlight.value = false;
    expect(isStudioOperationInFlight(QUITE)).toBe(false);

    setAquarelleScriptEditInFlight(true);
    expect(isStudioOperationInFlight(QUITE)).toBe(true);
    setAquarelleScriptEditInFlight(false);
    expect(isStudioOperationInFlight(QUITE)).toBe(false);
  });

  it('wakes a computed only through the capture revision edge (the ref stays truth)', () => {
    let captures = 0;
    const latch = computed(() =>
      isStudioOperationInFlight({ applying: false, capturesInFlight: captures > 0 }));
    expect(latch.value).toBe(false);
    // The plain capture Set changed, but no reactive edge fired: cached false.
    captures = 1;
    expect(latch.value).toBe(false);
    // The notify seam bumps the revision — the computed re-evaluates.
    notifyCaptureInFlightChanged();
    expect(latch.value).toBe(true);
    captures = 0;
    notifyCaptureInFlightChanged();
    expect(latch.value).toBe(false);
  });

  it('is a pure gate module: no timers, no effects, no render hooks', () => {
    const source = stripComments(readFileSync(modulePath, 'utf8'));
    expect(source).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
    expect(source).not.toContain('useEffect');
    expect(source).toContain('export const captureInFlightRevision = signal(0);');
    expect(source).toContain('export function notifyCaptureInFlightChanged()');
    expect(source).toContain('export function isStudioOperationInFlight(');
    // The reactive edges: plain booleans stay truth, revisions wake readers.
    expect(source).toContain('void aquarelleScriptEditInFlightRevision.value;');
    expect(source).toContain('void captureInFlightRevision.value;');
    expect(source).toContain('pathEditRebakeActive.value');
    expect(source).toContain('wireframeSettleInFlight.value');
    expect(source).toContain('isAquarelleScriptEditInFlight()');
  });
});

describe('Studio wiring of the operation latch', () => {
  const studio = () => readFileSync(studioPath, 'utf8');
  const studioView = () => readFileSync(studioViewPath, 'utf8');

  it('creates ONE useComputed latch from isStudioOperationInFlight', () => {
    const body = stripComments(studio());
    expect(count(body, 'isStudioOperationInFlight(')).toBe(1);
    expect(body).toContain(
      'const operationInFlight = useComputed(() => isStudioOperationInFlight({ applying: rotoScript.applying.value, capturesInFlight: aquarelleCapturesInFlightRef.current.size > 0 }));',
    );
  });

  it('notifies the capture revision at the capture add and its finally delete', () => {
    const body = stripComments(studio());
    expect(count(body, 'notifyCaptureInFlightChanged()')).toBe(2);
    // The pinned capture line stays verbatim; the notify rides the next line.
    expect(body).toContain('aquarelleCapturesInFlightRef.current.add(run);');
    expect(body).toContain('aquarelleCapturesInFlightRef.current.add(run);\n    notifyCaptureInFlightChanged();');
    // The finally delete notifies after the delete.
    expect(body).toMatch(
      /aquarelleCapturesInFlightRef\.current\.delete\(run\);\s*notifyCaptureInFlightChanged\(\);/,
    );
  });

  it('guards undo, redo, handleRebakeScript and dryAquarelleSheet on operationInFlight.peek()', () => {
    const body = stripComments(studio());
    expect(count(body, 'operationInFlight.peek()')).toBe(4);

    const undoStart = body.indexOf('const undo = useCallback(async () => {');
    expect(undoStart).toBeGreaterThan(-1);
    const undoBlock = body.slice(undoStart, body.indexOf('const redo = useCallback', undoStart));
    const undoPlaying = undoBlock.indexOf('if (isPlaying) return false;');
    const undoGuard = undoBlock.indexOf('if (operationInFlight.peek()) return false;');
    expect(undoGuard).toBeGreaterThan(undoPlaying);
    // The guard refuses BEFORE the 62-04 pending path-edit branch — that branch
    // stays the shipped code, byte-intact.
    expect(undoGuard).toBeLessThan(undoBlock.indexOf('const record = vectorPathSession.pendingPathEditApply.peek();'));
    expect(undoBlock).toContain('const record = vectorPathSession.pendingPathEditApply.peek();');
    expect(undoBlock).toContain('vectorPathSession.cancelPathEditApply(record.token);');
    expect(undoBlock).toContain('await pathEditApplySettledRef.current;');
    expect(count(undoBlock, "runScriptReplay({ direction: 'undo', editId: record.editId })")).toBe(2);
    expect(undoBlock).toContain("reanchorAquarelleEditFromLiveContent(record.editId, 'undo')");
    expect(undoBlock).toContain(
      '}, [rotoMoveHistoryUndo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, runScriptReplay, operationInFlight]);',
    );

    const redoStart = body.indexOf('const redo = useCallback(async () => {');
    expect(redoStart).toBeGreaterThan(-1);
    const redoBlock = body.slice(redoStart, body.indexOf('// 52.1 (undo/redo shortcut)', redoStart));
    const redoPlaying = redoBlock.indexOf('if (isPlaying) return false;');
    const redoGuard = redoBlock.indexOf('if (operationInFlight.peek()) return false;');
    expect(redoGuard).toBeGreaterThan(redoPlaying);
    expect(redoBlock).toContain(
      '}, [rotoMoveHistoryRedo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, operationInFlight]);',
    );

    const rebakeStart = body.indexOf('const handleRebakeScript = useCallback(async () => {');
    expect(rebakeStart).toBeGreaterThan(-1);
    const rebakeBlock = body.slice(rebakeStart, body.indexOf('const rotoMoveHistory = useRotoPhysicalEditHistory', rebakeStart));
    const staticLockAt = rebakeBlock.indexOf('if (staticControlsLocked) return;');
    const rebakeGuard = rebakeBlock.indexOf('if (operationInFlight.peek()) return;');
    expect(rebakeGuard).toBeGreaterThan(staticLockAt);
    // Every shipped guard stays below it.
    for (const guard of [
      'if (isPhysicalMutationLocked()) return;',
      'if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;',
      'if (isAquarelleScriptEditInFlight()) return;',
      'if (!hasAquarellePaintScriptForFrame(playFrame)) return;',
    ]) {
      expect(rebakeBlock.indexOf(guard)).toBeGreaterThan(rebakeGuard);
    }
    expect(rebakeBlock).toContain(
      '}, [staticControlsLocked, isPhysicalMutationLocked, rotoScript, rotoPersistence, applyFrameModuleState, operationInFlight]);',
    );

    const dryAt = body.indexOf('dryAquarelleSheet: () => {');
    expect(dryAt).toBeGreaterThan(-1);
    const dryBlock = body.slice(dryAt, body.indexOf('toggleAquarelleScriptRecording:', dryAt));
    const dryPinned = dryBlock.indexOf('if (staticControlsLocked || wireframeMode.peek()) return;');
    const dryGuard = dryBlock.indexOf('if (operationInFlight.peek()) return;');
    expect(dryGuard).toBeGreaterThan(dryPinned);
    expect(dryGuard).toBeLessThan(dryBlock.indexOf('emitAquarelleDry(aquarelleRecordClock());'));
  });

  it('passes the latch to the view and the stack as the busy signal', () => {
    const studioBody = stripComments(studio());
    expect(studioBody).toContain('<PhysicsPaintStudioView {...viewModel} operationInFlight={operationInFlight} />');
    const view = stripComments(studioView());
    expect(view).toContain('operationInFlight?: ReadonlySignal<boolean>;');
    expect(view).toContain('busy={operationInFlight}');
  });

  it('keeps the path-edit rebake call-site count at two and the 62-04 branch untouched markers', () => {
    const body = stripComments(studio());
    expect(count(body, 'setPathEditRebakeActive(')).toBe(2);
    // Import surface: the latch helpers ride the view-dir module.
    expect(body).toContain("from './view/studioOperationLatch'");
  });
});
