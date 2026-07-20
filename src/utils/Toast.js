import React, {useRef, useEffect} from 'react';
import {Text, Animated, StyleSheet, Dimensions, Image, View} from 'react-native';

const Toast = ({visible, message, duration = 2000}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setTimeout(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }).start();
        }, duration);
      });
    }
  }, [visible]);

  if (!visible) return null;

  const {width} = Dimensions.get('window');
  const fontSize = Math.max(10, Math.min(15, width * 0.032));

  return (
    <Animated.View style={[styles.toastContainer, {opacity: fadeAnim}]}>
      <View style={styles.toastRow}>
        <Image source={require('../assets/Images/vtLogo.png')} style={styles.vtLogo} resizeMode="contain" />
        <Text style={[styles.toastText, {fontSize}]}>{message}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    bottom: 50,
    left: '15%',
    right: '15%',
    backgroundColor: '#444',
    padding: 10,
    borderRadius: 24,
    alignItems: 'center',
  },
  toastRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  },
});

export default Toast;
