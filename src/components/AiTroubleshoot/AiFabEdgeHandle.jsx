// While the assistant's button is hidden: a thin handle on the right edge of
// the screen, like the edge panel handle on Samsung phones. It sits over every
// screen, so the button can be brought back from wherever the user is without
// going back to the work order list for Settings.
//   - Swipe in from it (or tap it): the button comes back, beside the handle.
//   - Drag it up or down the edge: it stays there (until the next launch).

import React from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import Colors from '../../utils/Colors';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';

export const HANDLE_HEIGHT = 72;
// What is drawn: a narrow pill against the edge.
const BAR_WIDTH = 6;
// What takes the touch: wider than the pill, so it is easy to catch.
const TOUCH_WIDTH = 24;
// Pulled in this far: the button comes back.
const SWIPE_IN = 32;
// How far the pill follows the finger in before letting go.
const MAX_PULL = 48;
// Movement before a touch becomes a drag rather than a tap.
const DRAG_SLOP = 6;

// `fromBottom`: where it sits; `clamp` keeps a height on screen.
// `onRestore(fromBottom)`: bring the button back at that height.
// `onMove(fromBottom)`: the handle was dragged along the edge.
const AiFabEdgeHandle = ({ fromBottom, clamp, onRestore, onMove }) => {
  const pull = React.useRef(new Animated.Value(0)).current;
  const lift = React.useRef(new Animated.Value(0)).current;

  // The responder is made once; it reads the current values from here.
  const latest = React.useRef({});
  latest.current = { fromBottom, clamp, onRestore, onMove };

  const reset = () => {
    lift.setValue(0);
    Animated.spring(pull, { toValue: 0, useNativeDriver: false, friction: 7 }).start();
  };

  const finish = (g, released) => {
    const { fromBottom: from, clamp: clampBottom, onRestore: restore, onMove: move } = latest.current;
    const vertical = Math.abs(g.dy) > Math.abs(g.dx);
    const tap = Math.abs(g.dx) <= DRAG_SLOP && Math.abs(g.dy) <= DRAG_SLOP;
    reset();
    if (!released) return;
    if (tap || (!vertical && g.dx <= -SWIPE_IN)) {
      restore(from);
    } else if (vertical) {
      move(clampBottom(from - g.dy));
    }
  };

  const responder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dy) > Math.abs(g.dx)) {
          pull.setValue(0);
          const { fromBottom: from, clamp: clampBottom } = latest.current;
          // Follows the finger, but not off screen.
          lift.setValue(from - clampBottom(from - g.dy));
        } else {
          lift.setValue(0);
          pull.setValue(Math.max(-MAX_PULL, Math.min(0, g.dx)));
        }
      },
      onPanResponderRelease: (_, g) => finish(g, true),
      onPanResponderTerminate: (_, g) => finish(g, false),
    }),
  ).current;

  return (
    <Animated.View
      {...responder.panHandlers}
      testID={ai_troubleshoot_test_ids.fab_edge_handle}
      accessible={true}
      accessibilityLabel={ai_troubleshoot_test_ids.fab_edge_handle}
      accessibilityRole="button"
      accessibilityHint="Shows the AI assistant button"
      onAccessibilityTap={() => latest.current.onRestore(latest.current.fromBottom)}
      style={[
        styles.touch,
        { bottom: fromBottom, transform: [{ translateX: pull }, { translateY: lift }] },
      ]}
    >
      <View style={styles.bar} />
    </Animated.View>
  );
};

export default AiFabEdgeHandle;

const styles = StyleSheet.create({
  touch: {
    position: 'absolute',
    right: 0,
    width: TOUCH_WIDTH,
    height: HANDLE_HEIGHT,
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 6,
  },
  bar: {
    width: BAR_WIDTH,
    height: HANDLE_HEIGHT,
    borderTopLeftRadius: BAR_WIDTH,
    borderBottomLeftRadius: BAR_WIDTH,
    backgroundColor: Colors.gray2,
    opacity: 0.7,
  },
});
