import React, { useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Image,
} from "react-native";
import Icon from 'react-native-vector-icons/Ionicons';
import FastImage from '@d11/react-native-fast-image';

import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  useDerivedValue,
} from "react-native-reanimated";
import { wo_list_image_test_ids } from "../../../../utils/AutomationTestId";
import {theme} from '../../../../theme';

// FastImage's own native cache (SDWebImage/Glide) loads/decodes remote images
// much faster than the core Image component's — same fix as WoListImageScreen.
const AnimatedFastImage = Animated.createAnimatedComponent(FastImage);

const FullScreenWithZoom = ({ route, navigation }) => {
  const { uri: rawUri } = route.params;
  // The only caller (WoListImageScreen) already fully prepares this URI via
  // buildCacheBustedUri: literal spaces and any '#' that's genuinely part of the
  // filename are already percent-encoded, and for a local file:// path it appends
  // its OWN single trailing '#<editTime>' fragment on top of that (so an
  // already-mounted Image showing this exact photo actually reloads after an
  // edit instead of assuming "same URI, nothing changed" — see
  // buildCacheBustedUri for why). Blindly re-escaping '#' here would turn that
  // intentional fragment into a literal filename character the file loader can't
  // find → blank screen (this broke exactly that way once already). Pass it
  // through as-is; re-encoding spaces is still a harmless no-op since they're
  // already encoded.
  const uri = (rawUri || '').replace(/ /g, '%20');
  const isRemote = uri.startsWith('http');
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    // The caller (WoListImageScreen) already appends a stable, edit-time-based
    // cache-bust key to this uri, so it's safe to warm the SAME cache entry
    // that screen just populated instead of re-fetching under a fresh key —
    // that's what made zooming into a photo just viewed feel slow again.
    if (isRemote) {
      FastImage.preload([{ uri }]);
    } else {
      Image.prefetch(uri).catch(() => {});
    }
  }, [uri, isRemote]);
 
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
 
  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
 
  /* ---------------- DOUBLE TAP ---------------- */
  const handleDoubleTap = useCallback((x, y) => {
    if (scale.value > 1.05) {
      scale.value = withSpring(1);
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
      return;
    }
 
    const targetScale = 2.5;
    const centeredX = x - width / 2;
    const centeredY = y - height / 2;
 
    scale.value = withSpring(targetScale);
    translateX.value = withSpring(-centeredX * (targetScale - 1));
    translateY.value = withSpring(-centeredY * (targetScale - 1));
  }, [width, height]);
 
 
  /* ---------------- SWIPE DOWN ---------------- */
  const swipeDown = Gesture.Pan()
    .onUpdate((e) => {
      // Only allow swipe down if scale is 1 (no zoom)
      if (scale.value <= 1) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (scale.value <= 1 && e.translationY > 100 && e.velocityY > 500) {
        // Close the screen
        runOnJS(navigation.goBack)();
        translateY.value = withSpring(0); // reset just in case
      } else {
        // Snap back if not enough
        translateY.value = withSpring(0);
      }
    });
 
 
  /* ---------------- PINCH ---------------- */
  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      let newScale = startScale.value * e.scale;
      newScale = Math.max(1, Math.min(newScale, 5));
      scale.value = newScale;
    })
    .onEnd(() => {
      if (scale.value < 1.05) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });
 
  /* ---------------- PAN ---------------- */
  const pan = Gesture.Pan()
    .onBegin(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = startX.value + e.translationX;
        translateY.value = startY.value + e.translationY;
      }
    });
 
  /* ---------------- DOUBLE TAP ---------------- */
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      runOnJS(handleDoubleTap)(e.x, e.y);
    });
 
  const composed = Gesture.Simultaneous(pinch, pan, doubleTap, swipeDown);

  const isZoomed = useDerivedValue(() => scale.value > 1.05);

  const resetView = useCallback(() => {
    scale.value = withSpring(1);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
  }, []);

  const resetButtonStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isZoomed.value ? 1 : 0, { duration: 200 }),
    pointerEvents: isZoomed.value ? "auto" : "none",
  }));

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));
 
  return (
<GestureHandlerRootView style={{ flex: 1 }}>
<View style={styles.container}>
<GestureDetector gesture={composed}>
{isRemote ? (
  <AnimatedFastImage
    source={{
      uri,
      priority: FastImage.priority.high,
      cache: FastImage.cacheControl.immutable,
    }}
    style={[styles.image, imageStyle]}
    resizeMode={FastImage.resizeMode.contain}
  />
) : (
  <Animated.Image
    source={{ uri }}
    style={[styles.image, imageStyle]}
    resizeMode="contain"
    progressiveRenderingEnabled={false} // Load full image at once
  />
)}
        </GestureDetector>
 
        <TouchableOpacity
          testID={wo_list_image_test_ids.fullscreen_zoom_close}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.fullscreen_zoom_close}
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
>
{/* Glyph drawn inside the fixed 44pt circle. */}
<Text style={styles.closeText} allowFontScaling={false}>✕</Text>
</TouchableOpacity>

        <Animated.View style={[styles.resetButton, resetButtonStyle]} pointerEvents="box-none">
          <TouchableOpacity
            testID={wo_list_image_test_ids.fullscreen_zoom_reset}
            accessible={true}
            accessibilityLabel={wo_list_image_test_ids.fullscreen_zoom_reset}
            onPress={resetView}
            style={styles.resetTouchable}>
            <Icon name="refresh" size={theme.iconSize.px18} color="white" />
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </Animated.View>
</View>
</GestureHandlerRootView>
  );
};
 
export default FullScreenWithZoom;
 
const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: "black",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: "white",
    fontSize: theme.fontSize.px26,
  },
  image: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  resetButton: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  resetTouchable: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  resetText: {
    color: "white",
    fontSize: theme.fontSize.md,
    fontWeight: "600",
  },
});