import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Keyboard,
  Pressable,
  Platform,
} from 'react-native';
import { reusable_component_test_ids } from '../utils/AutomationTestId';
import {theme} from '../theme';

// Tracks whether a numeric input is currently focused across all screens.
// Not reset when keyboard hides (e.g. modal opens) — only reset on blur.
let numericInputFocused = false;

const overlayInstances = [];

export const showKeyboardDone = () => {
  numericInputFocused = true;
  if (overlayInstances.length > 0) {
    overlayInstances[overlayInstances.length - 1].show();
  }
};

export const hideKeyboardDone = () => {
  numericInputFocused = false;
  if (overlayInstances.length > 0) {
    overlayInstances[overlayInstances.length - 1].hide();
  }
};

const KeyboardDoneOverlay = () => {
  const [visible, setVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const instance = {
      show: () => setVisible(true),
      hide: () => setVisible(false),
    };
    overlayInstances.push(instance);

    const frameSub = Keyboard.addListener('keyboardWillChangeFrame', e => {
      setKeyboardHeight(e.endCoordinates.height);
    });

    // Re-show Done button if keyboard comes back while a numeric input is still focused
    // (e.g. after an error modal closes and keyboard reappears)
    const showSub = Keyboard.addListener('keyboardWillShow', e => {
      setKeyboardHeight(e.endCoordinates.height);
      if (numericInputFocused) {
        setVisible(true);
      }
    });

    const hideSub = Keyboard.addListener('keyboardWillHide', () => {
      setKeyboardHeight(0);
      setVisible(false);
      // Intentionally NOT resetting numericInputFocused here —
      // the input is still focused, keyboard just temporarily hid (e.g. modal opened)
    });

    return () => {
      const idx = overlayInstances.indexOf(instance);
      if (idx !== -1) overlayInstances.splice(idx, 1);
      frameSub.remove();
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (!visible || Platform.OS !== 'ios') return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: keyboardHeight }]}
    >
      <Pressable
        testID={reusable_component_test_ids.keyboard_done_button}
        accessible={true}
        accessibilityLabel={reusable_component_test_ids.keyboard_done_button}
        onPress={() => Keyboard.dismiss()}>
        <Text style={styles.doneText}>Done</Text>
      </Pressable>
    </View>
  );
};

export default KeyboardDoneOverlay;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'flex-end',
    backgroundColor: '#F2F2F2',
    borderTopWidth: 1,
    borderColor: '#D1D1D6',
    zIndex: 9999,
  },
  doneText: {
    color: '#007AFF',
    fontSize: theme.fontSize.px17,
    fontWeight: '600',
  },
});
