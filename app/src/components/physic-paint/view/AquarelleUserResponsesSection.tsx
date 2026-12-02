// ============================================================
//  AquarelleUserResponsesSection — the Brush tab's saved user
//  responses (quick 261202-m70).
//
//  A compact, tool-scoped list under the response grid: the saved
//  entries the ACTIVE tool lists (`savedBrushResponsesForTool`), in
//  store order. The Eraser renders nothing — it has no save surface.
//
//  LAWS
//   · Pick lands the snapshot through `landAquarelleSavedResponse`:
//     live settings only, NEVER a selection edit/undo entry (this
//     surface does not touch the selection seams at all).
//   · Inline rename — Enter commits through the store's mutation
//     port, Escape cancels, a refusal keeps the editor open with an
//     inline error. Delete sends the id through the same port.
//   · Module-scope signals, not `useState`; every setter compares
//     before writing (efx-preact-reactivity rule 3), and no signal is
//     written from the render body.
// ============================================================

import { signal, type ReadonlySignal } from '@preact/signals';
import { BRUSH_PRESETS } from '@efxlab/efx-watercolor';
import type { PhysicPaintSavedBrushResponse } from '../../../types/physicPaint';
import {
  activeSavedResponseId,
  aquarelleActiveTool,
  landAquarelleSavedResponse,
} from './aquarelleRecordState';
import {
  deleteSavedBrushResponse,
  renameSavedBrushResponse,
  savedBrushResponsesForTool,
} from '../../../stores/aquarelleBrushResponses';
import { WatercolorBrushThumb } from './WatercolorBrushThumb';

const renameIdSignal = signal<string | null>(null);
const renameDraftSignal = signal('');
const renameErrorSignal = signal<string | null>(null);

/** The row whose inline editor is open, if any. */
export const aquarelleUserResponseRenameId: ReadonlySignal<string | null> = renameIdSignal;
/** The inline rename draft (untrimmed — the store trims on commit). */
export const aquarelleUserResponseRenameDraft: ReadonlySignal<string> = renameDraftSignal;
/** The last refused rename's message; null when there is none. */
export const aquarelleUserResponseRenameError: ReadonlySignal<string | null> = renameErrorSignal;

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleUserResponseRenameId(next: string | null): void {
  if (renameIdSignal.peek() !== next) renameIdSignal.value = next;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleUserResponseRenameDraft(next: string): void {
  if (renameDraftSignal.peek() !== next) renameDraftSignal.value = next;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleUserResponseRenameError(next: string | null): void {
  if (renameErrorSignal.peek() !== next) renameErrorSignal.value = next;
}

function closeRenameEditor(): void {
  setAquarelleUserResponseRenameError(null);
  setAquarelleUserResponseRenameId(null);
}

function startRename(entry: PhysicPaintSavedBrushResponse): void {
  setAquarelleUserResponseRenameError(null);
  setAquarelleUserResponseRenameDraft(entry.name);
  setAquarelleUserResponseRenameId(entry.id);
}

function commitRename(id: string): void {
  void (async () => {
    const ok = await renameSavedBrushResponse(id, renameDraftSignal.peek());
    if (ok) {
      closeRenameEditor();
    } else {
      // A refusal keeps the editor open; the row renders the message inline.
      setAquarelleUserResponseRenameError('Could not rename this setting.');
    }
  })();
}

function renameRow(entry: PhysicPaintSavedBrushResponse): unknown {
  const draft = renameDraftSignal.value;
  const error = renameErrorSignal.value;
  return (
    <>
      <input
        type="text"
        data-testid={`brush-response-user-rename-input-${entry.id}`}
        value={draft}
        onInput={(event) => {
          setAquarelleUserResponseRenameDraft(
            (event.currentTarget as HTMLInputElement).value,
          );
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commitRename(entry.id);
          if (event.key === 'Escape') closeRenameEditor();
        }}
        style={{
          flex: '1 1 0',
          minWidth: 0,
          height: '22px',
          padding: '0 6px',
          border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
          borderRadius: '3px',
          background: 'transparent',
          color: 'var(--sidebar-text-primary, #eceff2)',
          fontSize: '11px',
        }}
      />
      {error !== null ? (
        <div
          data-testid={`brush-response-user-rename-error-${entry.id}`}
          style={{
            flexBasis: '100%',
            fontSize: '10px',
            fontWeight: 600,
            lineHeight: 1.2,
            color: 'var(--color-error-text, #FF6666)',
          }}
        >
          {error}
        </div>
      ) : null}
    </>
  );
}

/**
 * The preview id a saved row shows. A legacy row saved before the base id
 * existed falls back to its tool's family landing response; every new save
 * names the factory response it copied.
 */
function entryBasePresetId(entry: PhysicPaintSavedBrushResponse): string {
  if (entry.basePresetId !== undefined) return entry.basePresetId;
  // Legacy rows: the Save dialog's default name is `${preset.name} copy`, so
  // the name still names the factory preview the row was captured from.
  const name = entry.name.trim();
  const named = BRUSH_PRESETS.find(
    (preset) => name === `${preset.name} copy` || name.startsWith(`${preset.name} copy `),
  );
  if (named !== undefined) return named.id;
  if (entry.tool === 'pen') return 'pen';
  if (entry.tool === 'watercolor') return 'round';
  return 'bristle-round';
}

function pickRow(entry: PhysicPaintSavedBrushResponse): unknown {
  const active = activeSavedResponseId.value === entry.id;
  return (
    <button
      type="button"
      data-testid={`brush-response-user-pick-${entry.id}`}
      data-active={active ? 'true' : 'false'}
      aria-pressed={active}
      class="physics-paint-text-button"
      onClick={() => landAquarelleSavedResponse(entry)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        flex: '1 1 0',
        minWidth: 0,
        overflow: 'hidden',
        textAlign: 'left',
      }}
    >
      <WatercolorBrushThumb
        presetId={entryBasePresetId(entry)}
        class="watercolor-brush-thumb brush-response-user-thumb"
        testId={`brush-response-user-thumb-${entry.id}`}
      />
      <span
        style={{
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {entry.name}
      </span>
    </button>
  );
}

export function AquarelleUserResponsesSection() {
  const tool = aquarelleActiveTool.value;
  // The Eraser owns no save surface — no section at all.
  if (tool === 'lift') return null;
  const entries = savedBrushResponsesForTool(tool);
  const renameId = renameIdSignal.value;

  return (
    <section
      data-testid="brush-response-user-section"
      style={{
        gridColumn: '1 / -1',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div
        class="watercolor-brush-section-title"
        style={{
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--sidebar-text-secondary, #9aa5b1)',
        }}
      >
        User responses
      </div>
      {entries.length === 0 ? (
        <div
          style={{
            fontSize: '10px',
            lineHeight: 1.2,
            color: 'var(--sidebar-text-secondary, #9aa5b1)',
          }}
        >
          No saved responses for this tool
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {entries.map((entry) => (
            <div
              key={entry.id}
              data-testid={`brush-response-user-row-${entry.id}`}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {renameId === entry.id ? renameRow(entry) : pickRow(entry)}
              <button
                type="button"
                data-testid={`brush-response-user-rename-${entry.id}`}
                class="physics-paint-text-button"
                aria-label={`Rename ${entry.name}`}
                onClick={() => startRename(entry)}
                style={{ flex: '0 0 auto' }}
              >
                Rename
              </button>
              <button
                type="button"
                data-testid={`brush-response-user-delete-${entry.id}`}
                class="physics-paint-text-button"
                aria-label={`Delete ${entry.name}`}
                onClick={() => {
                  void deleteSavedBrushResponse(entry.id);
                }}
                style={{ flex: '0 0 auto' }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
