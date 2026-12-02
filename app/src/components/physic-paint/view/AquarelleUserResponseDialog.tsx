// ============================================================
//  AquarelleUserResponseDialog — the Paint tab's "Save user
//  setting" dialog (quick 261202-m70).
//
//  Saves the active tool's whole visible setting as a named user
//  response through the store's ONE mutation port (Task 3 wires the
//  Rust home catalog behind it). Module-scope signals, not
//  `useState`: the dialog is opened from the panel's Reset/Save row
//  and both mounts must agree on open/draft/error state.
//
//  LAWS
//   · Opening NEVER saves: it prefills the name from the SHOWN
//     response (the selected in-family preset, else the family's
//     first preset, `${name} copy`) or falls back to
//     `${tool label} setting` for the tools with no response family
//     (Water, Pen). Explicit confirm is the only save path.
//   · A custom (`wc/custom-*`) texture is refused BEFORE any port
//     call: a saved response may bind only a tip every machine ships.
//     The gate is behavioral, not only visual — a direct invocation
//     of the disabled confirm still refuses.
//   · A refusal keeps the dialog open and surfaces an inline error;
//     success closes it.
//   · Every signal write compares before writing
//     (efx-preact-reactivity rule 3); no signal is written from the
//     render body.
// ============================================================

import { signal, type ReadonlySignal } from '@preact/signals';
import { SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS } from '../../../types/physicPaint';
import {
  aquarelleActiveTool,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
} from './aquarelleRecordState';
import { AQUARELLE_TOOL_LABELS } from './AquarelleToolRow';
import { brushPresetsForTool } from './brushToolFamily';
import { isBundledBrushTipId } from '../../../stores/builtinBrushTips';
import { saveBrushResponse } from '../../../stores/aquarelleBrushResponses';

const openSignal = signal(false);
const draftSignal = signal('');
const errorSignal = signal<string | null>(null);

/** Whether the dialog is open. */
export const aquarelleUserResponseDialogOpen: ReadonlySignal<boolean> = openSignal;
/** The name draft the confirm saves. */
export const aquarelleUserResponseDialogDraft: ReadonlySignal<string> = draftSignal;
/** The last refusal's message; null when there is none. */
export const aquarelleUserResponseDialogError: ReadonlySignal<string | null> = errorSignal;

function setOpen(next: boolean): void {
  if (openSignal.peek() !== next) openSignal.value = next;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleUserResponseDialogDraft(next: string): void {
  if (draftSignal.peek() !== next) draftSignal.value = next;
}

function setError(next: string | null): void {
  if (errorSignal.peek() !== next) errorSignal.value = next;
}

/**
 * The prefill law: the SHOWN response's name + ' copy' when the tool
 * exposes a response family (same resolution as the panel trigger — a tip
 * outside the family shows the family's first preset), else the tool label
 * + ' setting' (Water, Pen, and the Eraser, which has no Save control).
 */
function responsePrefillName(): string {
  const tool = aquarelleActiveTool.peek();
  if (tool === 'brush' || tool === 'watercolor') {
    const toolResponses = brushPresetsForTool(tool);
    const selected = aquarelleSelectedTipId.peek();
    const shown =
      toolResponses.find((preset) => preset.id === selected) ?? toolResponses[0];
    if (shown !== undefined) return `${shown.name} copy`;
  }
  return `${AQUARELLE_TOOL_LABELS[tool]} setting`;
}

/** Open with a fresh prefill. NEVER saves — explicit confirm is the only path. */
export function openAquarelleUserResponseDialog(): void {
  setError(null);
  setAquarelleUserResponseDialogDraft(responsePrefillName());
  setOpen(true);
}

/** Close and drop the last error. */
export function closeAquarelleUserResponseDialog(): void {
  setOpen(false);
  setError(null);
}

/**
 * The behavioral gate for `confirm`: a FRESH peek, never the render snapshot,
 * so a direct invocation of the control refuses a custom texture even when the
 * visual state was stale at render time.
 */
function customTextureBound(): boolean {
  const textureId = aquarelleSelectedTextureId.peek();
  return textureId !== null && !isBundledBrushTipId(textureId);
}

export function AquarelleUserResponseDialog() {
  const open = openSignal.value;
  if (!open) return null;
  // Narrow signal reads (efx-preact-reactivity rule 5). The texture read
  // subscribes this component, so the hint and the disabled state cannot lag
  // a texture change; `confirm` keeps its own fresh peek below.
  const draft = draftSignal.value;
  const error = errorSignal.value;
  const selectedTextureId = aquarelleSelectedTextureId.value;
  const customTexture =
    selectedTextureId !== null && !isBundledBrushTipId(selectedTextureId);
  const disabled = customTexture || draft.trim().length === 0;

  const confirm = () => {
    // The behavioral gate: even a direct invocation of the disabled control
    // refuses a custom texture before any port call.
    if (customTextureBound()) return;
    const name = draftSignal.peek().trim();
    if (name.length === 0) return;
    void (async () => {
      const ok = await saveBrushResponse(name);
      if (ok) {
        closeAquarelleUserResponseDialog();
      } else {
        setError('Could not save this user setting.');
      }
    })();
  };

  return (
    <div
      data-testid="brush-response-save-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.45)',
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeAquarelleUserResponseDialog();
      }}
    >
      <div
        data-testid="brush-response-save-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Save user setting"
        style={{
          width: '300px',
          maxWidth: 'calc(100vw - 32px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '10px',
          border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
          borderRadius: '6px',
          background: 'var(--sidebar-background, #202124)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
        }}
      >
      <div
        style={{
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--sidebar-text-secondary, #9aa5b1)',
        }}
      >
        Save user setting
      </div>
      <input
        type="text"
        data-testid="brush-response-save-name"
        autoFocus
        maxLength={SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS}
        value={draft}
        onInput={(event) => {
          setAquarelleUserResponseDialogDraft(
            (event.currentTarget as HTMLInputElement).value,
          );
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') confirm();
          if (event.key === 'Escape') closeAquarelleUserResponseDialog();
        }}
        style={{
          height: '24px',
          padding: '0 6px',
          border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
          borderRadius: '3px',
          background: 'transparent',
          color: 'var(--sidebar-text-primary, #eceff2)',
          fontSize: '11px',
        }}
      />
      {customTexture ? (
        <div
          data-testid="brush-response-save-hint"
          style={{
            fontSize: '10px',
            fontWeight: 600,
            lineHeight: 1.2,
            color: 'var(--sidebar-text-secondary, #9aa5b1)',
          }}
        >
          Only bundled brush tips can be saved. Pick a bundled tip first.
        </div>
      ) : null}
      {error !== null ? (
        <div
          data-testid="brush-response-save-error"
          style={{
            fontSize: '10px',
            fontWeight: 600,
            lineHeight: 1.2,
            color: 'var(--color-error-text, #FF6666)',
          }}
        >
          {error}
        </div>
      ) : null}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          data-testid="brush-response-save-cancel"
          class="physics-paint-text-button"
          onClick={() => closeAquarelleUserResponseDialog()}
          style={{ flex: '1 1 0', minWidth: 0 }}
        >
          Cancel
        </button>
        <button
          type="button"
          data-testid="brush-response-save-confirm"
          class="physics-paint-text-button"
          disabled={disabled}
          onClick={confirm}
          style={{ flex: '1 1 0', minWidth: 0 }}
        >
          Save
        </button>
      </div>
      </div>
    </div>
  );
}
