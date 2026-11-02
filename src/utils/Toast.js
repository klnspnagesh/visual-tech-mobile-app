import React, {useRef} from 'react';
import {Text, Animated, StyleSheet, Dimensions, Image, View, Platform, TouchableOpacity} from 'react-native';
import {utils_shared_test_ids} from './AutomationTestId';

const Toast = ({visible, message, duration = 2000, showLogo = true, onPress}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(80)).current;
  const prevVisible = useRef(false);

  if (visible && !prevVisible.current) {
    prevVisible.current = true;
    Animated.parallel([
      Animated.timing(fadeAnim, {toValue: 1, duration: 800, useNativeDriver: true}),
      Animated.spring(slideAnim, {toValue: 0, speed: 6, bounciness: 6, useNativeDriver: true}),
    ]).start(() => {
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {toValue: 0, duration: 800, useNativeDriver: true}),
          Animated.timing(slideAnim, {toValue: 80, duration: 700, useNativeDriver: true}),
        ]).start(() => {
          prevVisible.current = false;
        });
      }, duration);
    });
  }

  if (!visible) return null;

  const {width} = Dimensions.get('window');
  const fontSize = Math.max(10, Math.min(15, width * 0.032));

  const Wrapper = onPress ? TouchableOpacity : View;
  const actionProps = onPress
    ? {
        testID: utils_shared_test_ids.toast_action,
        accessible: true,
        accessibilityLabel: utils_shared_test_ids.toast_action,
      }
    : null;

  return (
    <Animated.View style={[styles.toastContainer, {opacity: fadeAnim, transform: [{translateY: slideAnim}]}]}>
      <Wrapper {...actionProps} style={[styles.toastRow, showLogo ? styles.toastRowFull : styles.toastRowTight]} onPress={onPress} activeOpacity={0.7}>
        {showLogo && <Image source={require('../assets/Images/vtLogo.png')} style={styles.vtLogo} resizeMode="contain" />}
        <Text style={[styles.toastText, {fontSize}]}>{message}</Text>
      </Wrapper>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
    alignItems: 'center',
  },
  toastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastRowFull: {},
  toastRowTight: {},
  vtLogo: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  toastText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '700',
    flexShrink: 1,
  },
});

export default Toast;
