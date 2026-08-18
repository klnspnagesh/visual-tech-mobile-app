import React, { useEffect, useRef } from 'react';
import { Keyboard, Animated, StyleSheet, Pressable, Platform } from 'react-native';
import { workflows_test_ids } from '../../../utils/AutomationTestId';

const KeyboardDismissOverlay = () => {
  const visible = useRef(new Animated.Value(0)).current;
  const isKeyboardOpen = useRef(false);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        isKeyboardOpen.current = true;
        Animated.timing(visible, {
          toValue: 1,
          duration: 0,
          useNativeDriver: true,
        }).start();
      }
    );

    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        isKeyboardOpen.current = false;
        Animated.timing(visible, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }).start();
      }
    );

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <Animated.View
      pointerEvents={isKeyboardOpen.current ? 'auto' : 'none'}
      style={[styles.overlay, { opacity: visible }]}
    >
      <Pressable
        testID={workflows_test_ids.workflow_keyboard_dismiss_overlay}
        accessible={true}
        accessibilityLabel={workflows_test_ids.workflow_keyboard_dismiss_overlay}
        style={styles.pressable}
        onPress={() => Keyboard.dismiss()}
      />
    </Animated.View>
  );
};

export default KeyboardDismissOverlay;

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  pressable: {
    flex: 1,
  },
});