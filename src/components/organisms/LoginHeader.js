import React, {useRef} from 'react';
import {View, Image, StyleSheet, Animated, Dimensions} from 'react-native';
import Colors from '../../utils/Colors';

const {height: SCREEN_HEIGHT} = Dimensions.get('window');

// Expanded (keyboard hidden) vs collapsed (keyboard shown) header sizes.
const HEADER_MAX_HEIGHT = SCREEN_HEIGHT * 0.3;
const HEADER_MIN_HEIGHT = SCREEN_HEIGHT * 0.15;
const LOGO_MAX_SIZE = 150;
const LOGO_MIN_SIZE = 80;

// `progress`: Animated.Value where 1 = fully expanded, 0 = fully collapsed.
const LoginHeader = ({children, progress}) => {
  const fallback = useRef(new Animated.Value(1)).current;
  const anim =  fallback || progress;

  const containerHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [HEADER_MIN_HEIGHT, HEADER_MAX_HEIGHT],
    extrapolate: 'clamp',
  });
  const logoSize = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [LOGO_MIN_SIZE, LOGO_MAX_SIZE],
    extrapolate: 'clamp',
  });

  return (
    <>
      <Animated.View style={[styles.container, {height: containerHeight}]}>
        <Animated.Image
          source={require('../../assets/Images/vtLogo.png')}
          style={[styles.bannerImage, {height: logoSize, width: logoSize}]}
          resizeMode="contain"
        />
      </Animated.View>
      {children}
    </>
  );
};

export default React.memo(LoginHeader);

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    backgroundColor: Colors.blue7,
  },
  bannerImage: {
    alignSelf: 'center',
  },
});
