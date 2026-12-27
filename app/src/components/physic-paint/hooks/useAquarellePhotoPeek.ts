// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo arming hook.
//
//  Mirrors the Alt-hold picker idiom (useAquarelleColorPicker.ts): one
//  mount effect, one responsibility — mirror a bare H hold into
//  aquarellePhotoPeekHeld and guarantee a lost keyup can never leave a
//  stuck overlay (keyup, window blur, document hide and unmount all
//  release it unconditionally).
//
//  Capture phase on window keydown/keyup so focused Studio dialogs (the
//  Photo Reference dialog calls stopPropagation on keydown) cannot
//  swallow H. Modifiers, OS repeat and field targets are refused at the
//  ARM only; every release stays unconditional.
// ============================================================

import { useEffect } from 'preact/hooks';
import { setAquarellePhotoPeekHeld } from '../view/aquarellePhotoPeek';
import { isPhysicsPaintShortcutTarget } from '../view/physicsPaintStudioKeyboard';

export function useAquarellePhotoPeek(): void {
  useEffect(() => {
    // A mount never inherits a stale hold.
    setAquarellePhotoPeekHeld(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'h') return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.repeat) return;
      if (!isPhysicsPaintShortcutTarget(event.target)) return;
      setAquarellePhotoPeekHeld(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'h') setAquarellePhotoPeekHeld(false);
    };
    const handleBlur = () => setAquarellePhotoPeekHeld(false);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') setAquarellePhotoPeekHeld(false);
    };
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      setAquarellePhotoPeekHeld(false);
    };
  }, []);
}
