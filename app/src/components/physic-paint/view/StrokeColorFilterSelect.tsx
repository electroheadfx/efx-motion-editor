// ============================================================
//  quick 261130-k7o — the List tab's Colors filter.
//
//  A native <option> cannot paint a swatch inside a WKWebView menu,
//  so this control is a Studio popover instead of a <select>: every
//  menu row carries its own swatch beside the hex, and the trigger
//  shows the active one.
//
//  Display-only: picking a row writes `aquarelleStrokeColorFilter`
//  and nothing else — the type filter, hit-testing, the overlay and
//  the selection law stay untouched.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { signal, type Signal } from '@preact/signals';
import { ChevronDown } from 'lucide-preact';
import { ALL_COLOR_FILTER_LABEL } from './strokeSettingsModel';

export interface StrokeColorFilterSelectProps {
  readonly value: string;
  readonly options: readonly string[];
  readonly onSelect: (next: string) => void;
}

export function StrokeColorFilterSelect(props: StrokeColorFilterSelectProps) {
  const { value, options, onSelect } = props;
  const openRef = useRef<Signal<boolean> | null>(null);
  if (openRef.current === null) openRef.current = signal(false);
  const open = openRef.current;
  const isOpen = open.value;
  const anchorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef<{ left: number; top: number; maxHeight: number } | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (menuRef.current?.contains(target) || anchorRef.current?.contains(target))) {
        return;
      }
      open.value = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      open.value = false;
      anchorRef.current?.focus();
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen, open]);

  const pick = (next: string) => {
    onSelect(next);
    open.value = false;
    anchorRef.current?.focus();
  };

  const position = positionRef.current;

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        class="physics-paint-stroke-settings-select physics-paint-stroke-settings-color-trigger"
        data-testid="stroke-settings-color-filter"
        aria-label="Color filter"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(event) => {
          if (isOpen) {
            open.value = false;
            return;
          }
          const rect = event.currentTarget.getBoundingClientRect();
          const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;
          const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 900;
          const top = rect.bottom + 4;
          positionRef.current = {
            left: Math.max(8, Math.min(rect.left, viewportWidth - 220)),
            top,
            maxHeight: Math.max(120, viewportHeight - top - 8),
          };
          open.value = true;
        }}
      >
        {value === 'all' ? null : (
          <span
            class="physics-paint-stroke-settings-list-dot"
            aria-hidden="true"
            style={{ backgroundColor: value }}
          />
        )}
        <span class="physics-paint-stroke-settings-color-trigger-label">
          {value === 'all' ? ALL_COLOR_FILTER_LABEL : value}
        </span>
        <ChevronDown size={12} class="aquarelle-select-trigger-chevron" aria-hidden="true" />
      </button>
      {isOpen && position !== null ? renderMenu() : null}
    </>
  );

  function renderMenu() {
    const menu = (
      <div
        ref={menuRef}
        class="physics-paint-brush-menu physics-paint-stroke-settings-color-menu"
        role="menu"
        aria-label="Color filter"
        data-testid="stroke-settings-color-menu"
        style={{
          left: `${position!.left}px`,
          top: `${position!.top}px`,
          maxHeight: `${position!.maxHeight}px`,
          overflowY: 'auto',
        }}
      >
        <div class="physics-paint-brush-menu-list">
          <button
            type="button"
            role="menuitemradio"
            aria-checked={value === 'all'}
            class={`physics-paint-brush-menu-item${value === 'all' ? ' active' : ''}`}
            data-testid="stroke-settings-color-option-all"
            onClick={() => pick('all')}
          >
            <span class="physics-paint-brush-menu-name">{ALL_COLOR_FILTER_LABEL}</span>
          </button>
          {options.map((color) => (
            <button
              key={color}
              type="button"
              role="menuitemradio"
              aria-checked={value === color}
              class={`physics-paint-brush-menu-item${value === color ? ' active' : ''}`}
              data-testid={`stroke-settings-color-option-${color}`}
              onClick={() => pick(color)}
            >
              <span
                class="physics-paint-stroke-settings-list-dot"
                aria-hidden="true"
                style={{ backgroundColor: color }}
              />
              <span class="physics-paint-brush-menu-name">{color}</span>
            </button>
          ))}
        </div>
      </div>
    );
    // The dialog root wears a transform, which makes it the containing block
    // for a position:fixed child — the menu would be laid out against the
    // dialog instead of the viewport and land off-screen. Portal to <body>.
    return typeof document === 'undefined' ? menu : createPortal(menu, document.body);
  }
}
