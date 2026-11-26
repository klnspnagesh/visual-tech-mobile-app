import React from 'react';
import {View, Image, StyleSheet, useWindowDimensions} from 'react-native';
import Colors from '../../utils/Colors';

/**
 * The blue logo banner at the top of the login / passcode / reset screens.
 *
 * This used to shrink itself when the keyboard opened, driven by an
 * Animated.Value the Login screen fed in. The animation is gone: keeping the
 * fields clear of the keyboard is the KeyboardAwareScrollView's job on each
 * screen, and doing it here as well meant two things moving the same layout.
 * (The animation had in any case stopped working - the component read a local
 * fallback value instead of the `progress` prop it was passed, so the header
 * had been rendering permanently expanded.)
 */
const HEADER_HEIGHT_RATIO = 0.3;
// On a short phone in portrait the banner takes less, so the form / keypad
// below fits without scrolling. Landscape keeps the normal ratio.
const SHORT_SCREEN_HEIGHT = 720;
const SHORT_SCREEN_HEADER_RATIO = 0.22;
const LOGO_MAX_SIZE = 150;

// Leaves a margin around the logo inside the banner rather than letting it
// touch the edges.
const LOGO_TO_HEADER_RATIO = 0.7;

const LoginHeader = ({children}) => {
  // useWindowDimensions, not a module-level Dimensions.get: that captured the
  // launch orientation once, so in landscape the banner kept its portrait
  // height and ate most of the screen.
  const {height, width} = useWindowDimensions();

  const isShortPortrait = height > width && height < SHORT_SCREEN_HEIGHT;
  const headerHeight = Math.round(
    height * (isShortPortrait ? SHORT_SCREEN_HEADER_RATIO : HEADER_HEIGHT_RATIO),
  );
  // In landscape the banner is short, so the logo has to come down with it or
  // it overflows.
  const logoSize = Math.min(
    LOGO_MAX_SIZE,
    Math.round(headerHeight * LOGO_TO_HEADER_RATIO),
  );

  return (
    <>
      <View style={[styles.container, {height: headerHeight}]}>
        <Image
          source={require('../../assets/Images/vtLogo.png')}
          style={{height: logoSize, width: logoSize}}
          resizeMode="contain"
        />
      </View>
      {children}
    </>
  );
};

export default React.memo(LoginHeader);

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.blue7,
  },
});
