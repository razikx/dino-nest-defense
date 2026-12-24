import type { OutpostPickerSnapshot } from './types';

export const OUTPOST_PICKER_TOP_MIN = 76;
const EDGE_MARGIN = 12;
const BOTTOM_MARGIN = 12;
const PAD_GAP = 10;

interface PickerSize {
  w: number;
  h: number;
}

/** Compact sizing on short landscape phones (e.g. iPhone 844×390). */
export function getOutpostPickerSize(viewportW: number, viewportH: number): PickerSize {
  const compact = viewportH < 520 || viewportW < 700;
  return compact ? { w: 372, h: 92 } : { w: 468, h: 118 };
}

/** Anchors the picker above the pad (or below if that would cross the top HUD bar) and clamps it on-screen. */
export function clampOutpostPicker(
  picker: Pick<OutpostPickerSnapshot, 'screenX' | 'screenY' | 'padScreenRadius' | 'viewportW' | 'viewportH'>,
): { left: number; top: number; width: number; height: number } {
  const { viewportW, viewportH } = picker;
  const size = getOutpostPickerSize(viewportW, viewportH);
  const width = Math.min(size.w, viewportW - EDGE_MARGIN * 2);
  const height = size.h;

  let top = picker.screenY - picker.padScreenRadius - PAD_GAP - height;
  if (top < OUTPOST_PICKER_TOP_MIN) {
    top = picker.screenY + picker.padScreenRadius + PAD_GAP;
  }
  const maxTop = Math.max(OUTPOST_PICKER_TOP_MIN, viewportH - BOTTOM_MARGIN - height);
  top = Math.max(OUTPOST_PICKER_TOP_MIN, Math.min(maxTop, top));

  const maxLeft = Math.max(EDGE_MARGIN, viewportW - EDGE_MARGIN - width);
  const left = Math.max(EDGE_MARGIN, Math.min(maxLeft, picker.screenX - width / 2));
  return { left, top, width, height };
}

