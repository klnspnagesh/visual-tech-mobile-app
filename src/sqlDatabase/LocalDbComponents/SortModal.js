import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Animated,
  Dimensions,
  StyleSheet,
} from 'react-native';
 
const RIGHT_GAP = 10; // gap from right side
const MAX_WIDTH = 175; // maximum modal width
 
const SortModal = ({ visible, onClose, buttonRef, children }) => {
  const [overlayOpacity] = useState(new Animated.Value(0));
  const [buttonLayout, setButtonLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [modalWidth, setModalWidth] = useState(0);
  const [modalLeft, setModalLeft] = useState(0);
  const [windowDimensions, setWindowDimensions] = useState(Dimensions.get('window'));
 
  useEffect(() => {
    // Listen for orientation changes
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setWindowDimensions(window);
    });
 
    return () => {
      subscription?.remove?.();
    };
  }, []);
 
  useEffect(() => {
    if (visible && buttonRef?.current) {
      buttonRef.current.measure((fx, fy, width, height, px, py) => {
        setButtonLayout({ x: px, y: py, width, height });
 
        // Determine modal width based on current window width
        const availableWidth = px + width - RIGHT_GAP;
        const widthToUse = Math.min(MAX_WIDTH, availableWidth);
        setModalWidth(widthToUse);
 
        // Position modal so right edge aligns with button's right edge
        setModalLeft(px + width - widthToUse);
 
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    } else {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, buttonRef, windowDimensions]); // recalc when window size changes
 
  if (!visible) return null;
 
  return (
    <Animated.View style={[styles.dropdownOverlay, { opacity: overlayOpacity, height: windowDimensions.height }]}>
      <TouchableOpacity style={styles.flexFill} onPress={onClose} />
      <View
        style={[
          styles.dropdownContainer,
          {
            top: buttonLayout.y + buttonLayout.height,
            left: modalLeft,
            width: modalWidth,
            marginTop:2
          },
        ]}
      >
        {children}
      </View>
    </Animated.View>
  );
};
 
const styles = StyleSheet.create({
  dropdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
    zIndex: 1000,
  },
  flexFill: { flex: 1 },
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
  },
});
 
export default SortModal;
 
 