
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

const VideoComponent = memo(({ activeObject, onToggleFullscreen, isActive,freezeFrame }) => {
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

  // 🔧 FIX: Prevent flicker by freezing progress after seek
  const freezeProgress = useRef(false);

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

  const isAudio = activeObject?.file_type?.toLowerCase()?.includes("audio");

  // Source fix
  const source = useMemo(() => {
    let uri = activeObject?.original_file_path?.trim();
    if (!uri) return null;

    if (uri.startsWith("http") || uri.startsWith("content://")) {
      return { uri };
    }

    if (Platform.OS === "android") {
      if (uri.startsWith("/") && !uri.startsWith("file://")) {
        uri = "file://" + uri;
      }
      return { uri };
    }

    if (Platform.OS === "ios") {
      if (uri.startsWith("/") && !uri.startsWith("file://")) {
        uri = "file://" + uri;
      }
      return { uri };
    }

    return { uri };
  }, [activeObject]);

  useEffect(() => {
    if (source?.uri) {
      setHasError(false);
      setIsLoading(true);
    }
  }, [source]);

  // Audio visualizer
  useEffect(() => {
    if (!isAudio || paused || hasError) return;

    const interval = setInterval(() => {
      bars.forEach((bar) => {
        bar.value = withSpring(20 + Math.random() * 60, { damping: 8 });
      });
    }, 300);

    return () => clearInterval(interval);
  }, [isAudio, paused, hasError]);

  const RADIUS = 70;

  const EqualizerBar = ({ index }) => {
    const animatedStyle = useAnimatedStyle(() => ({
      height: bars[index].value,
    }));

    const angle = (360 / TOTAL_BARS) * index;

    return (
      <Animated.View
        style={[
          styles.radialBar,
          animatedStyle,
          {
            transform: [
              { rotate: `${angle}deg` },
              { translateY: -RADIUS },
            ],
          },
        ]}
      />
    );
  };

  // Auto hide controls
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
    return () =>
      controlsTimeoutRef.current && clearTimeout(controlsTimeoutRef.current);
  }, [current, fullscreen, paused]);

  useEffect(() => {
    if (!isActive) setPaused(true);
  }, [isActive]);

  // Fullscreen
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
      const handler = BackHandler.addEventListener("hardwareBackPress", () => {
        toggleFullscreen();
        return true;
      });
      return () => handler.remove();
    }
  }, [fullscreen]);

  // Volume
  const updateVolume = (v) => {
    const val = Math.max(0, Math.min(1, v));
    setVolume(val);
    setMuted(val === 0);
  };

  const autoHideVolume = () => {
    if (volumeHideTimer.current) clearTimeout(volumeHideTimer.current);
    volumeHideTimer.current = setTimeout(() => setShowVolumeBar(false), 2000);
  };

  // 🔧 FIX: Flicker-safe progress
  // const onVideoProgress = useCallback(
  //   (e) => {
  //     if (freezeProgress.current || isDragging || hasError) return;

  //     const safeCurrent = Math.min(e.currentTime, duration);
  //     const safeBuffered = Math.min(e.playableDuration, duration);

  //     setCurrent(safeCurrent);
  //     setBuffered(safeBuffered);
  //   },
  //   [isDragging, hasError, duration]
  // );


  // Add this state
const [displayedTime, setDisplayedTime] = useState(0);

// Update onProgress to only update displayedTime when safe
const onVideoProgress = useCallback((e) => {
  if (freezeProgress.current || isDragging || hasError) return;
  
  const safeCurrent = Math.min(e.currentTime, duration);
  setDisplayedTime(safeCurrent); // ← UI uses this
  setCurrent(safeCurrent);       // ← Video logic uses this
  setBuffered(Math.min(e.playableDuration, duration));
}, [isDragging, hasError, duration]);

  // Gestures...
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const swipeDownGesture = Gesture.Pan()
    .onTouchesDown((t) => t?.[0]?.y < 50)
    .onUpdate((e) => {
      if (e.translationY > 0) translateY.value = e.translationY;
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

        const offsetX = (videoWidth / 2 - e.x) * 1.3;
        const offsetY = (videoHeight / 2 - e.y) * 1.3;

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

  // Video element
const videoElement = (
  <Video
    ref={videoRef}
   style={[
  StyleSheet.absoluteFill,
  {
    opacity: freezeFrame && !isDragging && !freezeProgress.current 
      ? 0.001 
      : 1,
    // Prevent white flash during loading
    backgroundColor: '#000',
  }
]} 
  bufferConfig={{
    minBufferMs: 15000,
    maxBufferMs: 50000,
    bufferForPlaybackMs: 2500,
    bufferForPlaybackAfterRebufferMs: 5000,
  }}
  repeat={false}
  // Android-specific performance
  renderToHardwareTextureAndroid={true}
  // iOS-specific
  allowsExternalPlayback={false}
    source={source}
    paused={!isActive || paused || hasError}   // ⭐ FIX: No unmount → NO flicker
    resizeMode="contain"
    volume={volume}
    muted={muted}
    playInBackground
    playWhenInactive
    ignoreSilentSwitch="ignore"
    controls={false}
    preferredForwardBufferDuration={5}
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
      setCurrent(0);
      videoRef.current?.seek(0);
    }}
    onError={() => {
      setHasError(true);
      setIsLoading(false);
    }}
    
  />
);
  // Visualizer
  const AudioVisualizer =
    isAudio && (
      <View style={styles.circleContainer}>
        <View style={styles.centerDot} />
        {bars.map((_, i) => (
          <EqualizerBar key={i} index={i} />
        ))}
      </View>
    );

  const renderVideo = () => (
    <View
      style={[
        styles.videoWrapper,
        { width: videoWidth, height: videoHeight },
      ]}
      onTouchStart={resetControlsTimeout}
    >
      {isLoading && (
  <View style={styles.loadingBehindVideo} />
)}
      {hasError && (
        <View style={styles.overlay}>
          {hasError ? (
            <View style={styles.errorContent}>
              <Icon name="alert-circle" size={60} color="#ff3b30" />
              <Text style={styles.errorText}>Playback Failed</Text>
              <Pressable
                onPress={() => videoRef.current?.seek(0)}
                style={styles.retryButton}
              >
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
            {AudioVisualizer}
          </Animated.View>
        </GestureDetector>
      ) : (
        <>
          {videoElement}
          {AudioVisualizer}
        </>
      )}

      {/* CONTROLS */}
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
              <Icon
                name={paused ? "play" : "pause"}
                size={24}
                color="#fff"
              />
            </Pressable>

            <Text style={styles.timeText}>{formatTime(current)}</Text>

            {/* SEEK BAR */}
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
  freezeProgress.current = true;
  
  // Seek the video
  videoRef.current?.seek(dragTime);
  
  // Immediately update UI to dragged time (no waiting)
  setCurrent(dragTime);
  setDisplayedTime(dragTime);
  setIsDragging(false);

  // Unfreeze after video has time to sync (~100ms is usually enough)
  setTimeout(() => {
    freezeProgress.current = false;
  }, 100); // ← Reduced from 250ms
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

            {showVolumeBar && (
              <View style={styles.volumeBox}>
                <View style={styles.volumeTrack}>
                  <View
                    style={{
                      width: "100%",
                      height: `${volume * 100}%`,
                      backgroundColor: "#fff",
                      position: "absolute",
                      bottom: 0,
                    }}
                  />
                </View>

                <View
                  style={styles.volumeTouchArea}
                  onStartShouldSetResponder={() => true}
                  onResponderMove={(e) => {
                    const newVol = 1 - e.nativeEvent.locationY / 100;
                    updateVolume(newVol);
                    autoHideVolume();
                  }}
                />
              </View>
            )}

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
//  STYLES (UNCHANGED)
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
    marginLeft: -40,
    marginTop: -40,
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

  circleContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 180,
    height: 180,
    marginLeft: -90,
    marginTop: -90,
    justifyContent: "center",
    alignItems: "center",
  },
  radialBar: {
    position: "absolute",
    width: 4,
    bottom: 90,
    backgroundColor: "#0af",
    borderRadius: 3,
  },
  centerDot: {
    position: "absolute",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(0,170,255,0.3)",
  },

  volumeBox: {
    position: "absolute",
    bottom: 55,
    right: 65,
    width: 40,
    height: 140,
    backgroundColor: "rgba(0,0,0,0.75)",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  volumeTrack: {
    width: 10,
    height: 100,
    backgroundColor: "#666",
    borderRadius: 10,
    overflow: "hidden",
  },
  volumeTouchArea: {
    position: "absolute",
    width: 40,
    height: 140,
  },
  loadingBehindVideo: {
  ...StyleSheet.absoluteFillObject,
  backgroundColor: "black",   // prevent white flash
  zIndex: -1
}
});