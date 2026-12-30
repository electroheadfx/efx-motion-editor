// 261230-7c0 RED skeleton — replaced by the shared panels module in GREEN.

import type { AutoColorAccordionId } from './aquarelleAutoColor';

export const AUTO_COLOR_SUB_TAB_LABELS: Record<AutoColorAccordionId, string> = {
  color: '',
  auto: '',
  reveal: '',
  spray: '',
};

export function activateAutoColorMode(_id: AutoColorAccordionId): void {}

export function autoColorSprayDisabled(_disabled: boolean): boolean {
  return false;
}

export function AutoColorPanel(_props: {
  disabled?: boolean;
  photoSourceAvailable?: boolean;
}): null {
  return null;
}

export function PhotoRevealPanel(_props: {
  disabled?: boolean;
  photoRevealFollowOpacity?: number | null;
}): null {
  return null;
}

export function PhotoSprayPanel(_props: {
  disabled?: boolean;
  photoRevealFollowOpacity?: number | null;
}): null {
  return null;
}
