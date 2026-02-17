import React, { useEffect, useState } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Pressable,
  Modal,
  useWindowDimensions,
  InteractionManager
} from 'react-native';
 
const RIGHT_GAP = 10;
const MAX_WIDTH = 175;
 
const SortModal = ({ visible, onClose, buttonRef, children }) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
 
  const [overlayOpacity] = useState(new Animated.Value(0));
  const [buttonLayout, setButtonLayout] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  const [modalWidth, setModalWidth] = useState(MAX_WIDTH);
  const [modalLeft, setModalLeft] = useState(0);
 
 
  useEffect(() => {
  if (!visible) {
    Animated.timing(overlayOpacity, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start();
    return;
  }
 
  const timeout = setTimeout(() => {
    measureButton();
  }, 50); // small delay fixes wrong measurement after rotation
 
  Animated.timing(overlayOpacity, {
    toValue: 1,
    duration: 200,
    useNativeDriver: true,
  }).start();
 
  return () => clearTimeout(timeout);
 
}, [visible, screenWidth, screenHeight]);
 
 
const measureButton = () => {
  if (!buttonRef?.current) return;
 
  buttonRef.current.measureInWindow((px, py, width, height) => {
    if (!width || !height) return;
 
    const widthToUse = Math.min(MAX_WIDTH, screenWidth - RIGHT_GAP * 2);
 
    let left = px + width - widthToUse;
 
    left = Math.max(RIGHT_GAP, left);
    left = Math.min(left, screenWidth - widthToUse - RIGHT_GAP);
 
    setButtonLayout({ x: px, y: py, width, height });
    setModalWidth(widthToUse);
    setModalLeft(left);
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
 
  const timeout = setTimeout(() => {
    requestAnimationFrame(() => {
      measureButton();
    });
  }, 100); // slightly more delay for rotation stability
 
  Animated.timing(overlayOpacity, {
    toValue: 1,
    duration: 200,
    useNativeDriver: true,
  }).start();
 
  return () => clearTimeout(timeout);
}, [visible, screenWidth]); // 🔥 remove screenHeight
 
 
  if (!visible) return null;
 
return (
  <Modal transparent visible={visible} animationType="none" supportedOrientations={['landscape','portrait']}>
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: 'rgba(0,0,0,0.2)', opacity: overlayOpacity }
      ]}
    >
      {/* Background press area */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
 
      {/* Dropdown */}
      <View
        style={[
          styles.dropdownContainer,
          {
            position: 'absolute',
            top: buttonLayout.y + buttonLayout.height + 2,
            left: modalLeft,
            width: modalWidth,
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  flexFill: {
    flex: 1,
  },
  dropdownContainer: {
    position: 'absolute',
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
 
 