

import React from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import Colors from '../../utils/Colors';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { useAiFabStore } from '../../store/AiAssistantStore';
import AiFabEdgeHandle, { HANDLE_HEIGHT } from './AiFabEdgeHandle';

const FAB_SIZE = 56;
const ICON_SIZE = 26;
const EDGE_MARGIN = 12;
// Just above the bottom tab bar (49 high): the lowest it rests, and where it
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
// The X sits on the tab bar, below every place the button can rest, so
// parking the button low never hides it by accident.
const TARGET_SIZE = 56;
const TARGET_BOTTOM = 0;
// The X shows once the button is dragged below its lowest resting place.
const REVEAL_BOTTOM = MIN_BOTTOM - 12;
// How near the X the button's centre must be to hide it.
const HIDE_DISTANCE = 48;

const DEFAULT_POSITION = { side: 'right', fromBottom: MIN_BOTTOM, tucked: false };

const AiAssistantFab = ({ onPress }) => {
  const { width, height } = useWindowDimensions();
  const moved = useAiFabStore(state => state.position);
  const fabHidden = useAiFabStore(state => state.fabHidden);
  const setPosition = useAiFabStore(state => state.setPosition);
  const setFabHidden = useAiFabStore(state => state.setFabHidden);
  const handleFromBottom = useAiFabStore(state => state.handleFromBottom);
  const setHandleFromBottom = useAiFabStore(state => state.setHandleFromBottom);
  const showFabAt = useAiFabStore(state => state.showFabAt);
  const position = moved ?? DEFAULT_POSITION;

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
  const [targetShown, setTargetShown] = React.useState(false);
  const [overTarget, setOverTarget] = React.useState(false);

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
  latest.current = { position, width, restingPoint, clampBottom, setPosition, setFabHidden };

  // Where a drag has the button now: its centre across, its bottom edge up
  // from the bottom, and whether that is low enough to show the X and on it.
  const dragState = g => {
    const { position: from, width: screenWidth, restingPoint: rest } = latest.current;
    const start = rest(from);
    const centerX = start.x + g.dx + FAB_SIZE / 2;
    const bottom = -start.y - g.dy;
    const reveal = bottom < REVEAL_BOTTOM;
    const over =
      reveal &&
      Math.hypot(centerX - screenWidth / 2, bottom + FAB_SIZE / 2 - (TARGET_BOTTOM + TARGET_SIZE / 2)) <=
        HIDE_DISTANCE;
    return { bottom, reveal, over };
  };

  const finishDrag = (g, allowHide) => {
    const { width: screenWidth, restingPoint: rest, clampBottom: clamp } = latest.current;
    const { bottom, over } = dragState(g);
    translate.flattenOffset();
    setTargetShown(false);
    setOverTarget(false);
    if (allowHide && over) {
      // In the default corner for when it is shown again.
      translate.setValue(rest(DEFAULT_POSITION));
      latest.current.setFabHidden(true);
      return;
    }
    const x = g.moveX;
    latest.current.setPosition({
      side: x < screenWidth / 2 ? 'left' : 'right',
      fromBottom: clamp(bottom),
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
      },
      onPanResponderMove: (_, g) => {
        translate.setValue({ x: g.dx, y: g.dy });
        const { reveal, over } = dragState(g);
        setTargetShown(prev => (prev === reveal ? prev : reveal));
        setOverTarget(prev => (prev === over ? prev : over));
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => finishDrag(g, true),
      onPanResponderTerminate: (_, g) => finishDrag(g, false),
    }),
  ).current;

  const clampHandle = React.useCallback(
    fromBottom =>
      Math.min(Math.max(fromBottom, MIN_BOTTOM), Math.max(MIN_BOTTOM, height - HANDLE_HEIGHT - TOP_GAP)),
    [height],
  );
  const handleBottom = clampHandle(handleFromBottom ?? height * 0.35);
  // Swiped out of the handle: the button slides in from the right edge and
  // rests beside where the handle was.
  const restoreFromHandle = React.useCallback(
    fromBottom => {
      const bottom = clampBottom(fromBottom + (HANDLE_HEIGHT - FAB_SIZE) / 2);
      translate.setValue({ x: width, y: -bottom });
      showFabAt({ side: 'right', fromBottom: bottom, tucked: false });
    },
    [clampBottom, translate, width, showFabAt],
  );

  // A tucked button's tap brings it back out; otherwise it opens the assistant.
  const press = () => {
    if (position.tucked) setPosition({ ...position, tucked: false });
    else onPress?.();
  };

  return (
    <>
      {targetShown && !fabHidden ? (
        <View
          pointerEvents="none"
          testID={ai_troubleshoot_test_ids.fab_hide_target}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.fab_hide_target}
          style={[styles.target, { left: width / 2 - TARGET_SIZE / 2 }, overTarget && styles.targetOn]}
        >
          <CloseXIcon width={24} height={24} />
        </View>
      ) : null}
      {fabHidden ? (
        <AiFabEdgeHandle
          fromBottom={handleBottom}
          clamp={clampHandle}
          onRestore={restoreFromHandle}
          onMove={setHandleFromBottom}
        />
      ) : (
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
      )}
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
