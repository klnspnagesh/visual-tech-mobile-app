import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Keyboard,
  Pressable,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

let showDoneExternal = () => {};
let hideDoneExternal = () => {};

export const showKeyboardDone = () => showDoneExternal();
export const hideKeyboardDone = () => hideDoneExternal();

const KeyboardDoneOverlay = () => {
  const [visible, setVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    showDoneExternal = () => setVisible(true);
    hideDoneExternal = () => setVisible(false);

    const showSub = Keyboard.addListener('keyboardWillChangeFrame', e => {
  setKeyboardHeight(e.endCoordinates.height);
});

  const hideSub = Keyboard.addListener('keyboardWillHide', () => {
  setKeyboardHeight(0);
  setVisible(false);
});

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (!visible) return null;

  return (
  <View
    pointerEvents="box-none"
    style={[
      styles.container,
      { bottom: keyboardHeight },
    ]}
  >
    <Pressable onPress={() => Keyboard.dismiss()}>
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
    backgroundColor: '#F2F2F2', // iOS toolbar gray
    borderTopWidth: 1,
    borderColor: '#D1D1D6',
    zIndex: 9999,
  },
  doneText: {
    color: '#007AFF',   // iOS blue
    fontSize: 17,
    fontWeight: '600',
  },
});
