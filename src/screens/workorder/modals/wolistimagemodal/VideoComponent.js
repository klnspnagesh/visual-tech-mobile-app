import React, {
  memo,
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  useWindowDimensions,
  StatusBar,
  Modal,
  BackHandler,
  Platform,
} from "react-native";
import Video from "react-native-video";
import Icon from "react-native-vector-icons/Ionicons";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";

import Colors from "../../../../utils/Colors";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const formatTime = (t) => {
  if (isNaN(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

const VideoComponent = memo(({ activeObject, onToggleFullscreen, isActive }) => {
  const videoRef = useRef(null);
    const insets = useSafeAreaInsets();

  const [paused, setPaused] = useState(true);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(1);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showVolumeBar, setShowVolumeBar] = useState(false);
  const volumeHideTimer = useRef(null);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragTime, setDragTime] = useState(0);
  const [seekBarWidth, setSeekBarWidth] = useState(1);

  const TOTAL_BARS = 24;

  const bars = useRef(
    Array.from({ length: TOTAL_BARS }, () => useSharedValue(30))
  ).current;

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const isLandscape = windowWidth > windowHeight;
const videoWidth = fullscreen
  ? windowWidth - insets.left - insets.right
  : windowWidth;

const videoHeight = fullscreen
  ? windowHeight - insets.top - insets.bottom
  : Math.max(200, windowHeight * 0.45);
  const isAudio =
    activeObject?.file_type?.toLowerCase()?.includes("audio");

  // ================================
  // 🔥 FIX 1 — CORRECT URI HANDLING
  // ================================
  const source = useMemo(() => {
    let uri = activeObject?.original_file_path?.trim();
    if (!uri) return null;

    console.log("INPUT URI: ", uri);

    // Keep valid HTTP / content URIs untouched
    if (uri.startsWith("http") || uri.startsWith("content://")) {
      console.log("FINAL VIDEO URI:", uri);
      return { uri };
    }

    // Android local file path fix
    if (Platform.OS === "android") {
      if (uri.startsWith("/") && !uri.startsWith("file://")) {
        uri = "file://" + uri;
      }
      console.log("FINAL VIDEO URI:", uri);
      return { uri };
    }

    // iOS local fix
    if (Platform.OS === "ios") {
      if (uri.startsWith("/") && !uri.startsWith("file://")) {
        uri = "file://" + uri;
      }
      console.log("FINAL VIDEO URI:", uri);
      return { uri };
    }

    return { uri };
  }, [activeObject]);


  // ================================
  // RESET when source changes
  // ================================
  useEffect(() => {
    if (source?.uri) {
      setHasError(false);
      setIsLoading(true);
    }
  }, [source]);


  // ================================
  // AUTO-HIDE CONTROLS
  // ================================
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    setShowControls(true);

    if (fullscreen && !paused && !hasError) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [fullscreen, paused, hasError]);

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [current, fullscreen, paused]);

  useEffect(() => {
    if (!isActive) setPaused(true);
  }, [isActive]);

  const toggleFullscreen = useCallback(() => {
    const next = !fullscreen;
    setFullscreen(next);
    StatusBar.setHidden(next, "fade");

    if (!next) {
      scale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      savedScale.value = 1;
      savedX.value = 0;
      savedY.value = 0;
    }

    onToggleFullscreen?.(next);
  }, [fullscreen]);

  useEffect(() => {
    if (fullscreen && Platform.OS === "android") {
      const handler = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          toggleFullscreen();
          return true;
        }
      );
      return () => handler.remove();
    }
  }, [fullscreen]);

  const updateVolume = (v) => {
    const val = Math.max(0, Math.min(1, v));
    setVolume(val);
    setMuted(val === 0);
  };

  const autoHideVolume = () => {
    if (volumeHideTimer.current)
      clearTimeout(volumeHideTimer.current);
    volumeHideTimer.current = setTimeout(
      () => setShowVolumeBar(false),
      2000
    );
  };


  // =============================================
  //  FIX 2 — REAL BUFFERING (NO FAKE 1-SECOND BUG)
  // =============================================
  const onVideoProgress = useCallback(
    (e) => {
      if (!isDragging && !hasError) {
        setCurrent(e.currentTime);
        setBuffered(e.playableDuration || e.currentTime);
      }
    },
    [isDragging, hasError]
  );


  // ==================================================
  // GESTURES (pinch, double-tap, pan, swipe down)
  // ==================================================
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const swipeDownGesture = Gesture.Pan()
    .onTouchesDown((touches) => {
      return touches?.[0]?.y < 50;
    })
    .onUpdate((e) => {
      if (e.translationY > 0) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY > 100 && e.velocityY > 500) {
        runOnJS(toggleFullscreen)();
      }
      translateY.value = withSpring(0);
    });


  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      let nextScale = savedScale.value * e.scale;
      nextScale = Math.max(1, Math.min(3, nextScale));

      scale.value = nextScale;

      if (nextScale > 1) {
        translateX.value =
          savedX.value + (e.focalX - videoWidth / 2) * (nextScale - 1);
        translateY.value =
          savedY.value + (e.focalY - videoHeight / 2) * (nextScale - 1);
      }
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      savedX.value = translateX.value;
      savedY.value = translateY.value;

      if (scale.value === 1) {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedX.value = 0;
        savedY.value = 0;
      }
    });


  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedX.value + e.translationX * 0.65;
        translateY.value = savedY.value + e.translationY * 0.65;
      }
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onStart((e) => {
      if (scale.value > 1) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
      } else {
        scale.value = withSpring(2);
        savedScale.value = 2;

        const offsetX =
          (videoWidth / 2 - e.x) * 1.3;
        const offsetY =
          (videoHeight / 2 - e.y) * 1.3;

        translateX.value = withSpring(offsetX);
        translateY.value = withSpring(offsetY);

        savedX.value = offsetX;
        savedY.value = offsetY;
      }
    });

  const composedGesture = fullscreen
    ? Gesture.Simultaneous(
        pinchGesture,
        panGesture,
        doubleTapGesture,
        swipeDownGesture
      )
    : Gesture.Simultaneous(pinchGesture, panGesture, doubleTapGesture);


  const animatedStyles = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));


  // ================================
  // VIDEO COMPONENT
  // ================================
  const videoElement = (
    <Video
      ref={videoRef}
      style={StyleSheet.absoluteFill}
      source={source}
      paused={paused || hasError}
      resizeMode="contain"
      volume={volume}
      muted={muted}
      playInBackground
      playWhenInactive
      ignoreSilentSwitch="ignore"
      controls={false}
      onLoadStart={() => setIsLoading(true)}
      onLoad={(e) => {
        setIsLoading(false);
        setDuration(e.duration || 1);
        setCurrent(0);
        setBuffered(0);
      }}
      onProgress={onVideoProgress}
      onEnd={() => {
        setPaused(true);
        setCurrent(duration);
      }}
      onError={() => {
        setHasError(true);
        setIsLoading(false);
      }}
    />
  );

  // ================================
  // MAIN VIDEO BOX
  // ================================
  const renderVideo = () => (
    <View
      style={[
        styles.videoWrapper,
        { width: videoWidth, height: videoHeight },
      ]}
      onTouchStart={resetControlsTimeout}
    >
      {(isLoading || hasError) && (
        <View style={styles.overlay}>
          {hasError ? (
            <View style={styles.errorContent}>
              <Icon name="alert-circle" size={60} color="#ff3b30" />
              <Text style={styles.errorText}>Playback Failed</Text>
              <Pressable onPress={() => videoRef.current?.seek(0)} style={styles.retryButton}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.loadingContent}>
              <Icon name="play" size={48} color="#fff" />
              <Text style={styles.loadingText}>Loading video...</Text>
            </View>
          )}
        </View>
      )}

      {fullscreen ? (
        <GestureDetector gesture={composedGesture}>
          <Animated.View
            style={[
              styles.videoWrapper,
              { width: videoWidth, height: videoHeight },
              animatedStyles,
            ]}
          >
            {videoElement}
          </Animated.View>
        </GestureDetector>
      ) : (
        videoElement
      )}

      {showControls && !hasError && (
        <View style={styles.controlsContainer}>
          {paused && (
            <Pressable
              onPress={() => {
                if (current >= duration - 0.3) {
                  videoRef.current?.seek(0);
                  setCurrent(0);
                }
                setPaused(false);
                resetControlsTimeout();
              }}
              style={styles.centerPlay}
            >
              <Icon name="play" size={50} color="#fff" />
            </Pressable>
          )}

          <View style={styles.bottomControls}>
            <Pressable onPress={() => setPaused((p) => !p)}>
              <Icon name={paused ? "play" : "pause"} size={24} color="#fff" />
            </Pressable>

            <Text style={styles.timeText}>{formatTime(current)}</Text>

            {/* SEEEK BAR */}
            <View
              style={styles.seekTouchable}
              onLayout={(e) =>
                setSeekBarWidth(e.nativeEvent.layout.width)
              }
              onStartShouldSetResponder={() => true}
              onResponderGrant={(e) => {
                setIsDragging(true);
                const pct = e.nativeEvent.locationX / seekBarWidth;
                setDragTime(Math.max(0, Math.min(1, pct)) * duration);
              }}
              onResponderMove={(e) => {
                const pct = e.nativeEvent.locationX / seekBarWidth;
                setDragTime(Math.max(0, Math.min(1, pct)) * duration);
              }}
              onResponderRelease={() => {
                videoRef.current?.seek(dragTime);
                setCurrent(dragTime);
                setIsDragging(false);
              }}
            >
              <View style={styles.seekTrack}>
                <View
                  style={[
                    styles.seekBuffered,
                    { width: `${(buffered / duration) * 100}%` },
                  ]}
                />
                <View
                  style={[
                    styles.seekPlayed,
                    {
                      width: `${
                        ((isDragging ? dragTime : current) / duration) *
                        100
                      }%`,
                    },
                  ]}
                />
              </View>
            </View>

            <Text style={styles.timeText}>{formatTime(duration)}</Text>

            {/* VOLUME */}
            <Pressable onPress={() => setShowVolumeBar((v) => !v)}>
              <Icon
                name={
                  volume === 0
                    ? "volume-mute"
                    : volume < 0.5
                    ? "volume-low"
                    : "volume-high"
                }
                size={22}
                color="#fff"
              />
            </Pressable>

            {/* FULLSCREEN */}
            <Pressable onPress={toggleFullscreen} style={{ marginLeft: 20 }}>
              <Icon
                name={fullscreen ? "contract" : "expand"}
                size={28}
                color="#fff"
              />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );

  // ================================
  // RENDER
  // ================================
  return (
    <View style={styles.container}>
      {!fullscreen && renderVideo()}

      <Modal
        visible={fullscreen}
        animationType="none"
        supportedOrientations={["portrait", "landscape"]}
        onRequestClose={toggleFullscreen}
        presentationStyle="fullScreen"
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaView
            style={styles.fullscreenContainer}
            edges={["top", "left", "right", "bottom"]}
          >
            <Pressable
              style={[styles.closeButton, isLandscape && { top: 15, right: 30 }]}
              onPress={toggleFullscreen}
            >
              <Icon name="close" size={34} color="#fff" />
            </Pressable>

            {renderVideo()}
          </SafeAreaView>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
});

export default VideoComponent;

// ================================================
//  STYLES
// ================================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  fullscreenContainer: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  videoWrapper: {
    backgroundColor: "#000",
    overflow: "hidden",
    position: "relative",
  },

  closeButton: {
    position: "absolute",
    top: 20,
    right: 20,
    zIndex: 999,
    padding: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 30,
  },

  controlsContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    paddingBottom: 40,
    paddingHorizontal: 16,
  },

centerPlay: {
  position: "absolute",
  top: "50%",
  left: "50%",
  width: 80,
  height: 80,
  marginLeft: -40,  // half of width
  marginTop: -40,   // half of height
  backgroundColor: "rgba(0,0,0,0.5)",
  borderRadius: 40,
  justifyContent: "center",
  alignItems: "center",
},

  bottomControls: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "rgba(0,0,0,0.75)",
    borderRadius: 25,
  },

  timeText: {
    color: "#fff",
    width: 50,
    textAlign: "center",
  },

  seekTouchable: {
    flex: 1,
    height: 30,
    justifyContent: "center",
    marginHorizontal: 10,
  },

  seekTrack: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 4,
    overflow: "hidden",
  },

  seekBuffered: {
    position: "absolute",
    height: "100%",
    backgroundColor: "rgba(255,255,255,0.4)",
  },

  seekPlayed: {
    position: "absolute",
    height: "100%",
    backgroundColor: Colors.blue7,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },

  loadingContent: {
    alignItems: "center",
  },

  loadingText: {
    color: "#fff",
    marginTop: 10,
    fontSize: 16,
  },

  errorContent: {
    alignItems: "center",
  },

  errorText: {
    color: "#ff3b30",
    fontSize: 18,
    marginTop: 10,
  },

  retryButton: {
    backgroundColor: "#ff3b30",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    marginTop: 10,
  },

  retryText: {
    color: "#fff",
    fontSize: 16,
  },
});