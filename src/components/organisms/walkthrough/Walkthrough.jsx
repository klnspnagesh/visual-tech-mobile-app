import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Dimensions, Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import Colors from '../../../utils/Colors';
import {SvgTint, theme} from '../../../theme';
// The same close icon as the app's modals (ModalHeader).
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CustomCheckbox from '../../../utils/CustomCheckbox';
import {walkthrough_test_ids} from '../../../utils/AutomationTestId';
import {useWalkthroughStore} from '../../../store/walkthroughStore';
import {computePopoverPosition, spotlightRect} from './walkthroughPosition';
import {getScroller, measureStepTarget, resolveSteps} from './walkthroughRegistry';
import {WALKTHROUGH_LABELS} from './walkthroughText';
import {useRenamedText} from '../../../Hooks/usePageNames';

// Default wait before auto-start, so the screen's own entrance (list cards,
// the details sections) settles before the first spotlight is measured.
const AUTO_START_DELAY_MS = 600;
// After the tour scrolls a target into view, how long to let the ScrollView
// settle before measuring it again.
const SCROLL_SETTLE_MS = 80;
// Where a scrolled-to target lands: this far down the screen, leaving room for
// the popover below it.
const SCROLL_TARGET_RATIO = 0.25;
const POPOVER_MAX_WIDTH = 340;

const windowSize = () => {
  const {width, height} = Dimensions.get('window');
  return {width, height};
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Step-by-step guided tour over a live screen, the mobile counterpart of the
 * web's <Walkthrough> (visual-tech-web common/components/walkthrough): a
 * dimmed screen, a highlight ring on one element at a time, and a numbered
 * card with Skip, Back and Next (n of N). Skip, the X or the Android back
 * button closes it.
 *
 * It opens by itself each time the screen mounts, until the user ticks "Don't
 * show this again" on the first card. That choice, and the Page Tutorials
 * switch in the settings drawer that turns every tour off, are saved in the
 * user's settings (see store/walkthroughStore.js).
 *
 * steps: [{ id, target?: true, scroll?: true, title, body, placement?: "bottom" | "top" | "right" | "left" }]
 *   A step with target registers its element with
 *   useWalkthroughTarget(tourId, id). scroll marks a target inside the
 *   ScrollView registered with useWalkthroughScroller(tourId, ...); the tour
 *   scrolls it into view, and puts the screen back when it closes. A step with no target is shown as a
 *   centred card. A step whose target isn't laid out (permissions, an empty
 *   list, a collapsed card) is skipped; this is checked again on every move.
 * ready: auto-start waits until this is true, e.g. once the screen's data has
 *   loaded, so the tour doesn't point at a loading skeleton.
 * enabled: false turns the tour off (e.g. on a tab the steps don't describe).
 */
export default function Walkthrough({
  tourId,
  steps,
  ready = true,
  enabled: enabledProp = true,
  startDelay = AUTO_START_DELAY_MS,
}) {
  const isFocused = useIsFocused();
  const ensureLoaded = useWalkthroughStore(s => s.ensureLoaded);
  const settingsResolved = useWalkthroughStore(s => s.resolved);
  const tutorialsOn = useWalkthroughStore(s => s.enabled);
  const setDismissed = useWalkthroughStore(s => s.setDismissed);
  const drawerOpen = useWalkthroughStore(s => s.drawerOpen);
  const tourRequest = useWalkthroughStore(s => s.tourRequest);
  // Step text in the sponsor's page names ("work order" -> "job" for
  // Service Fusion), as everywhere else in the app.
  const rt = useRenamedText();
  const enabled = enabledProp && isFocused && !drawerOpen;

  const [activeSteps, setActiveSteps] = useState([]);
  const [index, setIndex] = useState(-1);
  const [spot, setSpot] = useState(null);
  const [viewport, setViewport] = useState(windowSize);
  const [origin, setOrigin] = useState(null);
  const [popSize, setPopSize] = useState(null);
  const [dontShow, setDontShow] = useState(false);
  // Opened on request ("Tutorials" in the menu): stays open with tutorials off.
  const [requested, setRequested] = useState(false);

  const rootRef = useRef(null);
  // The overlay's own laid-out size: the area the card can really use.
  // Dimensions' window height doesn't match it on Android (it can include the
  // navigation bar), which put cards behind the bar at the bottom.
  const overlaySizeRef = useRef(null);
  const autoStartedRef = useRef(false);
  const measureTokenRef = useRef(0);
  // Bumped on every open and close; an async start / move that finishes after
  // the tour was closed (X tapped while Next was resolving) is dropped, rather
  // than opening the tour again.
  const sessionRef = useRef(0);
  const savedScrollRef = useRef(null);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const isOpen = index >= 0 && index < activeSteps.length;
  const step = isOpen ? activeSteps[index] : null;
  const isLast = isOpen && index === activeSteps.length - 1;

  // requested: asked for from the screen's menu (stays open with tutorials off).
  // Set only once the tour really opens, so a request that found nothing to
  // show doesn't leave a later automatic tour marked as asked for.
  const start = useCallback(async ({requested: asked = false} = {}) => {
    const session = ++sessionRef.current;
    const list = await resolveSteps(tourId, stepsRef.current, windowSize());
    if (session !== sessionRef.current || !list.length) return;
    setRequested(asked);
    savedScrollRef.current = null;
    setDontShow(useWalkthroughStore.getState().dismissed.includes(tourId));
    setSpot(null);
    setPopSize(null);
    setActiveSteps(list);
    setIndex(0);
  }, [tourId]);

  const close = useCallback(() => {
    sessionRef.current += 1;
    measureTokenRef.current += 1;
    setIndex(-1);
    setRequested(false);
    setSpot(null);
    // Put the screen back where the user left it, not wherever the last step
    // happened to scroll it.
    const saved = savedScrollRef.current;
    savedScrollRef.current = null;
    const scroller = getScroller(tourId);
    if (saved != null && scroller?.scrollRef?.current) {
      scroller.scrollRef.current.scrollTo({y: saved, animated: false});
    }
  }, [tourId]);

  // Which steps are on screen is checked again on every move, not only at the
  // start: the screen keeps loading after the tour opens (cards, tags, the
  // details sections), and a step whose target wasn't there at the start would
  // otherwise be skipped for the whole run. Steps are matched by id against
  // the original order, so the user keeps their place, and "n of N" is
  // recounted each time.
  const move = useCallback(
    async dir => {
      const current = activeSteps[index];
      const order = (stepsRef.current || []).map(s => s.id);
      const pos = order.indexOf(current?.id);
      const session = sessionRef.current;
      const fresh = await resolveSteps(tourId, stepsRef.current, windowSize());
      if (session !== sessionRef.current) return;
      const target =
        dir > 0
          ? fresh.find(s => order.indexOf(s.id) > pos)
          : [...fresh].reverse().find(s => order.indexOf(s.id) < pos);
      if (!target) {
        if (dir > 0) close();
        return;
      }
      // The new card is laid out (and so sized) afresh for its own text.
      setPopSize(null);
      setActiveSteps(fresh);
      setIndex(fresh.indexOf(target));
    },
    [activeSteps, index, tourId, close],
  );

  const next = useCallback(() => move(1), [move]);
  const back = useCallback(() => move(-1), [move]);

  const handleDontShow = useCallback(
    value => {
      setDontShow(value);
      setDismissed(tourId, value);
    },
    [setDismissed, tourId],
  );

  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  // Auto-start once per mount, unless the user ticked "Don't show this again"
  // or turned page tutorials off. Waits for their settings, so a tour they
  // opted out of on another device doesn't flash open first.
  const startRef = useRef(start);
  startRef.current = start;
  // Switching Page Tutorials on starts again only the tour of the screen in
  // front (under the drawer or ⋮ menu it was switched on from). Other mounted
  // tabs keep their run; a screen mounted while tutorials were off never ran,
  // so it starts on its next visit anyway.
  const prevTutorialsOnRef = useRef(tutorialsOn);
  useEffect(() => {
    const switchedOn = tutorialsOn && !prevTutorialsOnRef.current;
    prevTutorialsOnRef.current = tutorialsOn;
    if (switchedOn && isFocused) autoStartedRef.current = false;
  }, [tutorialsOn, isFocused]);
  useEffect(() => {
    if (!enabled || !ready || !settingsResolved || autoStartedRef.current) return undefined;
    // Off: wait, unmarked, in case it is switched on while this screen is mounted.
    if (!tutorialsOn) return undefined;
    if (useWalkthroughStore.getState().dismissed.includes(tourId)) {
      autoStartedRef.current = true;
      return undefined;
    }
    const timer = setTimeout(() => {
      autoStartedRef.current = true;
      startRef.current();
    }, startDelay);
    return () => clearTimeout(timer);
  }, [enabled, ready, settingsResolved, tutorialsOn, tourId, startDelay]);

  // "Tutorials" in a screen's menu: the tour of the screen on show (the one
  // enabled now) runs from its first step right away, whatever the Page
  // Tutorials switch or "Don't show this again" say. (The menu asks only once
  // its own Modal can let another one open; see PageTutorialsMenuRow.) If the
  // screen isn't ready yet it runs when it is; dropped if the user leaves first.
  const seenRequestRef = useRef(tourRequest);
  const pendingRequestRef = useRef(false);
  useEffect(() => {
    if (tourRequest !== seenRequestRef.current) {
      seenRequestRef.current = tourRequest;
      pendingRequestRef.current = enabled;
    }
    if (!enabled) pendingRequestRef.current = false;
    if (!pendingRequestRef.current || !ready) return;
    pendingRequestRef.current = false;
    autoStartedRef.current = true;
    startRef.current({requested: true});
  }, [tourRequest, enabled, ready]);

  // Leaving the screen (another tab, a pushed screen) or switching tutorials
  // off from the drawer closes an open tour (not one the user asked for).
  useEffect(() => {
    if ((!enabled || (!tutorialsOn && !requested)) && isOpen) close();
  }, [enabled, tutorialsOn, requested, isOpen, close]);

  // Find, scroll to if needed, and measure the current step's target. Stale
  // results (the user already moved on) are dropped by the token.
  const measure = useCallback(async () => {
    if (!step) return;
    const token = ++measureTokenRef.current;
    const vp = overlaySizeRef.current ?? windowSize();
    // The spot is stored with its step's id, so until this step is measured
    // the previous step's ring isn't drawn under this step's card.
    if (!step.target) {
      setSpot({id: step.id, rect: null});
      return;
    }
    let rect = await measureStepTarget(tourId, step.id, vp);
    const scroller = step.scroll ? getScroller(tourId) : null;
    const scrollView = scroller?.scrollRef?.current;
    if (rect && scrollView) {
      const topLimit = vp.height * 0.1;
      const fullyVisible = rect.y >= topLimit && rect.y + rect.height <= vp.height;
      if (!fullyVisible) {
        const offset = scroller.offsetRef?.current ?? 0;
        if (savedScrollRef.current == null) savedScrollRef.current = offset;
        // A target taller than the screen is aligned to its top, so its
        // heading is what the user sees.
        const landAt = rect.height > vp.height * 0.6 ? topLimit : vp.height * SCROLL_TARGET_RATIO;
        scrollView.scrollTo({y: Math.max(0, offset + rect.y - landAt), animated: false});
        await wait(SCROLL_SETTLE_MS);
        if (token !== measureTokenRef.current) return;
        rect = await measureStepTarget(tourId, step.id, vp);
      }
    }
    if (token !== measureTokenRef.current) return;
    setSpot({id: step.id, rect});
  }, [step, tourId]);

  useEffect(() => {
    if (isOpen) measure();
  }, [isOpen, measure]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const sub = Dimensions.addEventListener('change', () => measure());
    return () => sub?.remove();
  }, [isOpen, measure]);

  // Safety net: if the overlay's root doesn't sit at its window's (0, 0),
  // every rect is shifted by its actual origin.
  const onRootLayout = useCallback(e => {
    const {width, height} = e.nativeEvent.layout;
    overlaySizeRef.current = {width, height};
    setViewport(prev =>
      prev.width === width && prev.height === height ? prev : {width, height},
    );
    rootRef.current?.measureInWindow((x, y) => setOrigin({x, y}));
  }, []);

  const onPopoverLayout = useCallback(e => {
    const {width, height} = e.nativeEvent.layout;
    setPopSize(prev =>
      prev && prev.width === width && prev.height === height ? prev : {width, height},
    );
  }, []);

  if (!enabled || !isOpen) return null;

  // Until this step is measured the screen is just dimmed and the card hidden.
  const measured = spot?.id === step.id;
  const rect = measured ? spot.rect : null;
  const local =
    rect && origin ? {...rect, x: rect.x - origin.x, y: rect.y - origin.y} : null;
  const ring = local ? spotlightRect(local, viewport) : null;
  const position =
    popSize && measured ? computePopoverPosition(ring, popSize, viewport, step.placement) : null;
  const placement = position?.placement ?? 'center';
  const popWidth = Math.min(POPOVER_MAX_WIDTH, viewport.width - 24);

  return (
    // Not statusBarTranslucent: targets are measured in the app's window, which
    // starts below the status bar (edgeToEdgeEnabled=false). A translucent Modal
    // starts at the top of the screen instead, which drew every highlight one
    // status-bar height too high.
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={close}
      supportedOrientations={['portrait', 'landscape']}>
      {/* Swallows taps so the screen behind can't be changed mid-tour. */}
      <View ref={rootRef} style={styles.root} onLayout={onRootLayout} onStartShouldSetResponder={() => true}>
        {ring ? (
          <>
            <View style={[styles.dim, styles.dimTop, {height: ring.top}]} />
            <View style={[styles.dim, styles.dimBottom, {top: ring.top + ring.height}]} />
            <View style={[styles.dim, styles.dimLeft, {top: ring.top, width: ring.left, height: ring.height}]} />
            <View
              style={[
                styles.dim,
                styles.dimRight,
                {top: ring.top, left: ring.left + ring.width, height: ring.height},
              ]}
            />
            <View
              pointerEvents="none"
              style={[styles.ring, {top: ring.top, left: ring.left, width: ring.width, height: ring.height}]}
            />
          </>
        ) : (
          <View style={[styles.dim, StyleSheet.absoluteFillObject]} />
        )}

        <View
          testID={walkthrough_test_ids.popover}
          accessibilityLabel={walkthrough_test_ids.popover}
          accessibilityViewIsModal
          onLayout={onPopoverLayout}
          style={[
            styles.popover,
            {
              width: popWidth,
              top: position?.top ?? 0,
              left: position?.left ?? 0,
            },
            !position && styles.measuring,
          ]}>
          {position?.arrowOffset != null && (
            <View
              pointerEvents="none"
              style={[
                styles.arrow,
                styles[`arrow_${placement}`],
                placement === 'left' || placement === 'right'
                  ? {top: position.arrowOffset - ARROW_HALF}
                  : {left: position.arrowOffset - ARROW_HALF},
              ]}
            />
          )}
          <View style={styles.head}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{index + 1}</Text>
            </View>
            <Text
              testID={walkthrough_test_ids.title}
              accessibilityLabel={walkthrough_test_ids.title}
              accessibilityRole="header"
              style={styles.title}>
              {rt(step.title)}
            </Text>
            <Pressable
              testID={walkthrough_test_ids.close}
              accessible={true}
              accessibilityLabel={walkthrough_test_ids.close}
              accessibilityHint={WALKTHROUGH_LABELS.CLOSE}
              hitSlop={10}
              onPress={close}>
              {/* No tint, as in ModalHeader: a tour inside a tinted surface
                  would otherwise recolour the icon's own disc. */}
              <SvgTint color={null}>
                <CloseIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
              </SvgTint>
            </Pressable>
          </View>

          <Text
            testID={walkthrough_test_ids.body}
            accessibilityLabel={walkthrough_test_ids.body}
            style={styles.body}>
            {rt(step.body)}
          </Text>

          {index === 0 && (
            <View style={styles.dontShow}>
              <CustomCheckbox
                testID={walkthrough_test_ids.dont_show}
                value={dontShow}
                onValueChange={handleDontShow}
                label={WALKTHROUGH_LABELS.DONT_SHOW}
              />
            </View>
          )}

          <View style={styles.footer}>
            {!isLast && (
              <Pressable
                testID={walkthrough_test_ids.skip}
                accessible={true}
                accessibilityLabel={walkthrough_test_ids.skip}
                style={styles.textButton}
                onPress={close}>
                <Text style={styles.textButtonLabel}>{WALKTHROUGH_LABELS.SKIP}</Text>
              </Pressable>
            )}
            <View style={styles.footerSpacer} />
            {index > 0 && (
              <Pressable
                testID={walkthrough_test_ids.back}
                accessible={true}
                accessibilityLabel={walkthrough_test_ids.back}
                style={styles.secondaryButton}
                onPress={back}>
                <Text style={styles.secondaryButtonLabel}>{WALKTHROUGH_LABELS.BACK}</Text>
              </Pressable>
            )}
            <Pressable
              testID={walkthrough_test_ids.next}
              accessible={true}
              accessibilityLabel={walkthrough_test_ids.next}
              style={styles.primaryButton}
              onPress={next}>
              <Text style={styles.primaryButtonLabel}>
                {isLast ? WALKTHROUGH_LABELS.DONE : WALKTHROUGH_LABELS.NEXT} ({index + 1}{' '}
                {WALKTHROUGH_LABELS.OF} {activeSteps.length})
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const ARROW_SIZE = 12;
const ARROW_HALF = ARROW_SIZE / 2;

const styles = StyleSheet.create({
  root: {flex: 1},
  dim: {position: 'absolute', backgroundColor: Colors.tourBackdrop},
  // The four panels around the highlighted element.
  dimTop: {top: 0, left: 0, right: 0},
  dimBottom: {left: 0, right: 0, bottom: 0},
  dimLeft: {left: 0},
  dimRight: {right: 0},
  // Laid out off-view until its size is known and it can be placed.
  measuring: {opacity: 0},
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Colors.white,
    borderRadius: theme.radius.base,
  },
  popover: {
    position: 'absolute',
    backgroundColor: Colors.white,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.base,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 2},
    elevation: 8,
  },
  arrow: {
    position: 'absolute',
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    backgroundColor: Colors.white,
    transform: [{rotate: '45deg'}],
  },
  // The arrow sits on the popover edge that faces the target.
  arrow_bottom: {top: -ARROW_HALF},
  arrow_top: {bottom: -ARROW_HALF},
  arrow_right: {left: -ARROW_HALF},
  arrow_left: {right: -ARROW_HALF},
  head: {flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm},
  badge: {
    minWidth: theme.iconSize.sm,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radius.pill,
    backgroundColor: Colors.blue7,
    alignItems: 'center',
  },
  badgeText: {
    color: Colors.white,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
  },
  title: {
    flex: 1,
    color: Colors.gray1,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
  },
  body: {
    marginTop: theme.spacing.sm,
    color: Colors.gray2,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    lineHeight: theme.fontSize.sm * theme.lineHeight.relaxed,
  },
  dontShow: {marginTop: theme.spacing.md},
  footer: {
    marginTop: theme.spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  footerSpacer: {flex: 1},
  textButton: {paddingVertical: theme.spacing.sm},
  textButtonLabel: {
    color: Colors.gray6,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
  },
  secondaryButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.base,
    borderWidth: 1,
    borderColor: Colors.blue7,
  },
  secondaryButtonLabel: {
    color: Colors.blue7,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
  },
  primaryButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.blue7,
  },
  primaryButtonLabel: {
    color: Colors.white,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
  },
});
