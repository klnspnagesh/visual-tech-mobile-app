import React, {useRef} from 'react';
import {Text, Animated, StyleSheet, Dimensions, Image, View, Platform} from 'react-native';

const Toast = ({visible, message, duration = 2000, showLogo = true}) => {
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

  return (
    <Animated.View style={[styles.toastContainer, {opacity: fadeAnim, transform: [{translateY: slideAnim}]}]}>
      <View style={[styles.toastRow, showLogo ? styles.toastRowFull : styles.toastRowTight]}>
        {showLogo && <Image source={require('../assets/Images/vtLogo.png')} style={styles.vtLogo} resizeMode="contain" />}
        <Text style={[styles.toastText, {fontSize}]}>{message}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    bottom: 50,
    alignSelf:'center',
    // left: Platform.OS === 'ios' ? '5%' : '15%',
    // right: Platform.OS === 'ios' ? '5%' : '15%',
    backgroundColor: '#444',
    paddingVertical: 10,
    // paddingHorizontal: 14,
    borderRadius: 24,
    alignItems: 'center',
  },
  toastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastRowFull: {
    width: '100%',
  },
  toastRowTight: {
    paddingHorizontal: 12,
  },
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
