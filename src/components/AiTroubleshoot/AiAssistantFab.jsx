// The assistant's floating button. It can be dragged anywhere and settles on
// the nearer side edge; let go right at an edge and it tucks half off the
// screen, leaving a tab that slides it back out when tapped. While it is being
// dragged an X appears near the bottom: dropped there, the button hides until
// the next launch (or until it is switched back on in Settings). Where it was
// left is remembered per user (useAiFabStore).

import React from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import Colors from '../../utils/Colors';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { useAiFabStore } from '../../store/AiAssistantStore';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

const FAB_SIZE = 56;
const ICON_SIZE = 26;
const EDGE_MARGIN = 12;
// Just above the bottom tab bar (49 high): the lowest it goes, and where it
// starts.
const MIN_BOTTOM = 60;
// Kept clear of the screen header.
const TOP_GAP = 96;
// Of a tucked button, how much stays on screen.
const TUCK_VISIBLE = 22;
// Let go with the finger this close to a side edge: tucked.
const TUCK_ZONE = 28;
// Movement before a touch becomes a drag rather than a tap.
const DRAG_SLOP = 6;
const TARGET_SIZE = 64;
const TARGET_BOTTOM = 120;
// How near the X the finger must be to hide the button.
const TARGET_RADIUS = 56;

const DEFAULT_POSITION = { side: 'right', fromBottom: MIN_BOTTOM, tucked: false };

const AiAssistantFab = ({ onPress }) => {
  const { width, height } = useWindowDimensions();
  const user = useLoginDetailsStore(state => state?.[Strings.EMPID]);
  const stored = useAiFabStore(state => state.position);
  const fabHidden = useAiFabStore(state => state.fabHidden);
  const loadPosition = useAiFabStore(state => state.loadPosition);
  const savePosition = useAiFabStore(state => state.savePosition);
  const setFabHidden = useAiFabStore(state => state.setFabHidden);
  const position = stored ?? DEFAULT_POSITION;

  React.useEffect(() => {
    loadPosition();
  }, [loadPosition, user]);

  // Anchored at the bottom left corner; `translate` moves it from there.
  const clampBottom = React.useCallback(
    fromBottom => Math.min(Math.max(fromBottom, MIN_BOTTOM), Math.max(MIN_BOTTOM, height - FAB_SIZE - TOP_GAP)),
    [height],
  );
  const restingPoint = React.useCallback(
    ({ side, fromBottom, tucked }) => ({
      x:
        side === 'left'
          ? tucked
            ? TUCK_VISIBLE - FAB_SIZE
            : EDGE_MARGIN
          : tucked
          ? width - TUCK_VISIBLE
          : width - FAB_SIZE - EDGE_MARGIN,
      y: -clampBottom(fromBottom),
    }),
    [width, clampBottom],
  );

  const translate = React.useRef(new Animated.ValueXY(restingPoint(position))).current;
  const [dragging, setDragging] = React.useState(false);
  const [overTarget, setOverTarget] = React.useState(false);
  // Where the X is on the page, in the coordinates touches report.
  const targetRef = React.useRef(null);
  const targetCenter = React.useRef(null);

  // To a new resting place (after a drag, an untuck, a rotation).
  React.useEffect(() => {
    Animated.spring(translate, {
      toValue: restingPoint(position),
      useNativeDriver: false,
      friction: 7,
    }).start();
  }, [translate, restingPoint, position]);

  // The responder is made once; it reads the current values from here.
  const latest = React.useRef({});
  latest.current = { position, width, restingPoint, clampBottom, savePosition, setFabHidden };

  const nearTarget = (x, y) => {
    const center = targetCenter.current;
    return !!center && Math.hypot(x - center.x, y - center.y) <= TARGET_RADIUS;
  };

  const finishDrag = (gesture, allowHide) => {
    const { position: from, width: screenWidth, restingPoint: rest, clampBottom: clamp } = latest.current;
    translate.flattenOffset();
    setDragging(false);
    setOverTarget(false);
    if (allowHide && nearTarget(gesture.moveX, gesture.moveY)) {
      // Back in its old place for when it is shown again.
      translate.setValue(rest(from));
      latest.current.setFabHidden(true);
      return;
    }
    const x = gesture.moveX;
    latest.current.savePosition({
      side: x < screenWidth / 2 ? 'left' : 'right',
      fromBottom: clamp(from.fromBottom - gesture.dy),
      tucked: x < TUCK_ZONE || x > screenWidth - TUCK_ZONE,
    });
  };

  const responder = React.useRef(
    PanResponder.create({
      // Taps stay with the button; a real move becomes a drag.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > DRAG_SLOP || Math.abs(g.dy) > DRAG_SLOP,
      onPanResponderGrant: () => {
        translate.stopAnimation();
        translate.extractOffset();
        setDragging(true);
      },
      onPanResponderMove: (_, g) => {
        translate.setValue({ x: g.dx, y: g.dy });
        const over = nearTarget(g.moveX, g.moveY);
        setOverTarget(prev => (prev === over ? prev : over));
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => finishDrag(g, true),
      onPanResponderTerminate: (_, g) => finishDrag(g, false),
    }),
  ).current;

  const measureTarget = () =>
    targetRef.current?.measure((x, y, w, h, pageX, pageY) => {
      targetCenter.current = { x: pageX + w / 2, y: pageY + h / 2 };
    });

  if (fabHidden) return null;

  // A tucked button's tap brings it back out; otherwise it opens the assistant.
  const press = () => {
    if (position.tucked) savePosition({ ...position, tucked: false });
    else onPress?.();
  };

  return (
    <>
      {dragging ? (
        <View
          ref={targetRef}
          onLayout={measureTarget}
          pointerEvents="none"
          testID={ai_troubleshoot_test_ids.fab_hide_target}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.fab_hide_target}
          style={[
            styles.target,
            { left: width / 2 - TARGET_SIZE / 2 },
            overTarget && styles.targetOn,
          ]}
        >
          <CloseXIcon width={28} height={28} />
        </View>
      ) : null}
      <Animated.View
        {...responder.panHandlers}
        style={[styles.fab, { transform: translate.getTranslateTransform() }]}
      >
        <Pressable
          testID={position.tucked ? ai_troubleshoot_test_ids.fab_tucked : ai_troubleshoot_test_ids.fab}
          accessible={true}
          accessibilityLabel={position.tucked ? ai_troubleshoot_test_ids.fab_tucked : ai_troubleshoot_test_ids.fab}
          onPress={press}
          style={[
            styles.fabButton,
            position.tucked && (position.side === 'left' ? styles.tuckedLeft : styles.tuckedRight),
          ]}
          hitSlop={6}
        >
          <MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} />
        </Pressable>
      </Animated.View>
    </>
  );
};

export default AiAssistantFab;

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: FAB_SIZE,
    height: FAB_SIZE,
    zIndex: 10,
    elevation: 6,
    borderRadius: FAB_SIZE / 2,
  },
  fabButton: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  // The visible strip of a tucked button shows the icon's near edge; nudge
  // the icon toward the screen so part of it stays recognisable.
  tuckedLeft: {
    alignItems: 'flex-end',
    paddingRight: 2,
    opacity: 0.85,
  },
  tuckedRight: {
    alignItems: 'flex-start',
    paddingLeft: 2,
    opacity: 0.85,
  },
  target: {
    position: 'absolute',
    bottom: TARGET_BOTTOM,
    width: TARGET_SIZE,
    height: TARGET_SIZE,
    borderRadius: TARGET_SIZE / 2,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9,
    elevation: 5,
  },
  targetOn: {
    transform: [{ scale: 1.2 }],
    borderColor: Colors.black,
    backgroundColor: Colors.bgColor,
  },
});
