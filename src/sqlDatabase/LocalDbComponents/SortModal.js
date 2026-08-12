import React, { useEffect, useState } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Pressable,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { local_db_test_ids } from '../../utils/AutomationTestId';

const RIGHT_GAP = 10;
const MAX_WIDTH = 175;

const SortModal = ({ visible, onClose, buttonRef, children }) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [overlayOpacity] = useState(new Animated.Value(0));
  const [buttonTop, setButtonTop] = useState(0);
  const measureButton = () => {
    if (!buttonRef?.current) return;
    buttonRef.current.measureInWindow((px, py, width, height) => {
      if (!width || !height) return;
      setButtonTop(py + height + 2);
    });
  };

  useEffect(() => {
    if (!visible) {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
      return;
    }

    measureButton();

    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" supportedOrientations={['landscape', 'portrait']}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(0,0,0,0.2)', opacity: overlayOpacity }
        ]}
        onLayout={measureButton}
      >
        {/* Background press area */}
        <Pressable
          testID={local_db_test_ids.sort_modal_backdrop}
          accessible={true}
          accessibilityLabel={local_db_test_ids.sort_modal_backdrop}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        {/* Dropdown */}
        <View
          style={[
            styles.dropdownContainer,
            {
              position: 'absolute',
              top: buttonTop,
              right: RIGHT_GAP + insets.right,
              width: MAX_WIDTH,
            },
          ]}
        >
          {children}
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  dropdownContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 6,
  },
});

export default SortModal;