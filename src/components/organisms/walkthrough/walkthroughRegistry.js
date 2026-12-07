import {useCallback, useEffect, useRef} from 'react';
import {isRectVisible} from './walkthroughPosition';

/**
 * Where each tour step's target is on screen.
 *
 * The web finds a step's target with a CSS selector (data-tour="..."). React
 * Native has no selectors, so a screen registers the element instead:
 *
 *   const cardRef = useWalkthroughTarget(WORK_ORDER_TOUR_ID, 'card');
 *   <View ref={cardRef} collapsable={false}>...</View>
 *
 * The ref goes on an element that is already there, so nothing about the
 * layout changes for the tour's sake. testIDs are not used: they belong to the
 * Appium suite, and a tour step should not be able to break a test.
 *
 * Several elements may register for one step (every card in a list registers
 * for "card"); the tour picks the visible one nearest the top of the screen,
 * the way the web picks the first match in document order.
 */

const targets = new Map(); // tourId -> Map(stepId -> Set(node))
const scrollers = new Map(); // tourId -> {scrollRef, offsetRef}

const stepsFor = tourId => {
  if (!targets.has(tourId)) targets.set(tourId, new Map());
  return targets.get(tourId);
};

/**
 * A callback ref that registers its element as the target of one tour step.
 * Pass a null tourId to register nothing (e.g. a shared header that only the
 * Work Orders screen tours).
 */
export function useWalkthroughTarget(tourId, stepId) {
  // The element and the tour / step it was registered under, kept together so
  // removing it undoes exactly that registration. Reading the ids from the
  // current render instead left the element behind when they changed (a shared
  // header moving to another tab's tour, a recycled list row): React runs the
  // old effect cleanup after the new ref attaches, which cleared the ref.
  const entryRef = useRef(null);

  const unregister = useCallback(() => {
    const entry = entryRef.current;
    if (!entry) return;
    targets.get(entry.tourId)?.get(entry.stepId)?.delete(entry.node);
    entryRef.current = null;
  }, []);

  // Unmount only: id changes are handled by the callback ref below.
  useEffect(() => unregister, [unregister]);

  return useCallback(
    node => {
      unregister();
      if (!node || !tourId) return;
      entryRef.current = {node, tourId, stepId};
      const steps = stepsFor(tourId);
      if (!steps.has(stepId)) steps.set(stepId, new Set());
      steps.get(stepId).add(node);
    },
    [tourId, stepId, unregister],
  );
}

/**
 * Lets the tour scroll a screen's ScrollView so a step's target comes into
 * view. offsetRef must hold the current contentOffset.y (update it in
 * onScroll); it is also how the tour puts the page back when it closes.
 */
export function useWalkthroughScroller(tourId, scrollRef, offsetRef) {
  useEffect(() => {
    if (!tourId) return undefined;
    const entry = {scrollRef, offsetRef};
    scrollers.set(tourId, entry);
    return () => {
      if (scrollers.get(tourId) === entry) scrollers.delete(tourId);
    };
  }, [tourId, scrollRef, offsetRef]);
}

export const getScroller = tourId => scrollers.get(tourId) || null;

// On the new architecture a view that unmounts while it is being measured may
// never call back; such a target counts as not on screen after this long,
// rather than leaving the tour waiting (it would never open, or Next would do
// nothing).
const MEASURE_TIMEOUT_MS = 500;

const measureNode = node =>
  new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), MEASURE_TIMEOUT_MS);
    const done = rect => {
      clearTimeout(timer);
      resolve(rect);
    };
    try {
      node.measureInWindow((x, y, width, height) => done({x, y, width, height}));
    } catch {
      // Not measurable (unmounted, or not a native view).
      done(null);
    }
  });

const topmost = rects =>
  rects.reduce((best, r) => (r.y < best.y || (r.y === best.y && r.x < best.x) ? r : best));

/**
 * The window rect of a step's target, or null if none is laid out. Of several
 * candidates, the topmost one on screen wins (a card scrolled half out of view
 * above loses to the next one); failing that, the topmost one at all.
 */
export async function measureStepTarget(tourId, stepId, viewport) {
  const nodes = Array.from(stepsFor(tourId).get(stepId) || []);
  if (!nodes.length) return null;
  const rects = (await Promise.all(nodes.map(measureNode))).filter(isRectVisible);
  if (!rects.length) return null;
  const onScreen = viewport
    ? rects.filter(r => isRectOnScreen(r, viewport) && r.y >= 0)
    : [];
  return topmost(onScreen.length ? onScreen : rects);
}

const isRectOnScreen = (rect, viewport) =>
  isRectVisible(rect) &&
  rect.y + rect.height > 0 &&
  rect.y < viewport.height &&
  rect.x + rect.width > 0 &&
  rect.x < viewport.width;

// Steps without a target (the welcome card) always show; steps whose target
// is missing or not laid out are dropped, so "Next (n of N)" only ever counts
// steps the user will actually see. On a screen with no registered scroller
// the tour can't bring an off-screen target into view, so those are dropped
// too (e.g. the first card's tags when the card runs past the bottom). Only
// steps marked `scroll: true` sit inside the screen's scroller.
export async function resolveSteps(tourId, steps, viewport) {
  const hasScroller = !!getScroller(tourId);
  const checks = await Promise.all(
    (steps || []).map(async step => {
      if (!step?.target) return true;
      const rect = await measureStepTarget(tourId, step.id, viewport);
      return step.scroll && hasScroller ? !!rect : isRectOnScreen(rect, viewport);
    }),
  );
  return (steps || []).filter((_, i) => checks[i]);
}
