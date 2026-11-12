// Pure geometry for the walkthrough - no React, no native calls - so it can be
// unit-tested apart from the component. Ported from visual-tech-web
// (common/components/walkthrough/walkthrough_position.js); keep the two alike.

export const SPOTLIGHT_PAD = 6; // breathing room between the target and its highlight ring
export const POPOVER_GAP = 14; // distance from the highlight ring to the popover (room for the arrow)
export const VIEWPORT_MARGIN = 12; // closest the popover may sit to a screen edge
const ARROW_INSET = 20; // keeps the arrow off the popover's rounded corners

const clamp = (value, min, max) => Math.max(min, Math.min(value, Math.max(min, max)));

// A measured rect counts only if it is actually laid out: a collapsed section
// or an empty wrapper (e.g. a tag row for a role without tag access) measures
// zero-sized and would otherwise get a spotlight on nothing.
export const isRectVisible = rect => !!rect && rect.width > 0 && rect.height > 0;

// The spotlight is the target's rect grown by SPOTLIGHT_PAD, then clipped to
// the viewport so a target taller than the screen doesn't draw its ring
// off-screen.
export function spotlightRect(targetRect, viewport, pad = SPOTLIGHT_PAD) {
  if (!targetRect) return null;
  const top = Math.max(targetRect.y - pad, 0);
  const left = Math.max(targetRect.x - pad, 0);
  const bottom = Math.min(targetRect.y + targetRect.height + pad, viewport.height);
  const right = Math.min(targetRect.x + targetRect.width + pad, viewport.width);
  if (bottom <= top || right <= left) return null;
  return {top, left, width: right - left, height: bottom - top};
}

/**
 * Where to put the popover relative to the spotlight.
 *
 * Tries `preferred` first, then bottom, top, right, left, and takes the first
 * side where the whole popover fits. Phones are tall and narrow, so below and
 * above come before the sides (the web tries the sides first). If none fits (a
 * target that fills the screen), it centres the popover with no arrow rather
 * than letting it run off-screen.
 *
 * Returns { placement, top, left, arrowOffset } in window coordinates;
 * arrowOffset is along the popover edge that faces the target.
 */
export function computePopoverPosition(spot, popSize, viewport, preferred) {
  const {width: pw, height: ph} = popSize;
  const {width: vw, height: vh} = viewport;
  const m = VIEWPORT_MARGIN;
  const centred = {
    placement: 'center',
    top: clamp((vh - ph) / 2, m, vh - ph - m),
    left: clamp((vw - pw) / 2, m, vw - pw - m),
    arrowOffset: null,
  };
  if (!spot) return centred;

  const spotRight = spot.left + spot.width;
  const spotBottom = spot.top + spot.height;
  const fits = {
    right: spotRight + POPOVER_GAP + pw <= vw - m,
    left: spot.left - POPOVER_GAP - pw >= m,
    bottom: spotBottom + POPOVER_GAP + ph <= vh - m,
    top: spot.top - POPOVER_GAP - ph >= m,
  };
  const order = [preferred, 'bottom', 'top', 'right', 'left'].filter(Boolean);
  const placement = order.find(side => fits[side]);
  if (!placement) return centred;

  const midY = spot.top + spot.height / 2;
  const midX = spot.left + spot.width / 2;
  let top;
  let left;
  if (placement === 'right' || placement === 'left') {
    left = placement === 'right' ? spotRight + POPOVER_GAP : spot.left - POPOVER_GAP - pw;
    top = clamp(midY - ph / 2, m, vh - ph - m);
  } else {
    top = placement === 'bottom' ? spotBottom + POPOVER_GAP : spot.top - POPOVER_GAP - ph;
    left = clamp(midX - pw / 2, m, vw - pw - m);
  }

  const arrowOffset =
    placement === 'right' || placement === 'left'
      ? clamp(midY - top, ARROW_INSET, ph - ARROW_INSET)
      : clamp(midX - left, ARROW_INSET, pw - ARROW_INSET);

  return {placement, top, left, arrowOffset};
}
