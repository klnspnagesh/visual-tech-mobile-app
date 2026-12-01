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
  Reanimated3DefaultSpringConfig,
} from "react-native-reanimated";
 
import Colors from "../../../../utils/Colors";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Loader from "../../../../utils/Loader";
import VideoLoader from "./VideoLoader";
import { wo_list_image_test_ids } from "../../../../utils/AutomationTestId";
import { normalizeMediaUri } from "../../../../utils/MediaUri";
import useIsConnected from "../../../../components/atoms/useIsConnected";
import useAttachmentDownloadStore, {
  selectDownloadProgress,
} from "../../../../store/AttachmentDownloadStore";
import {theme} from '../../../../theme';
 
// A still-image path can never play. WoListAttachments maps `file_path` to
// thumbnail_url, so without this filter the post-failure fallback picked the
// .jpeg thumbnail and AVFoundation reported -11828 "media format is not
// supported" instead of trying the real video URL further down the list.
const IMAGE_PATH_RE = /\.(jpe?g|png|gif|webp|heic|heif|bmp)(\?|#|$)/i;

const formatTime = (t) => {
  if (isNaN(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};
 
const VideoComponent = memo(({ activeObject, onToggleFullscreen, isActive }) => {
  const videoRef = useRef(null);
  const insets = useSafeAreaInsets();
  const currentRef = useRef(0);
  const bufferedRef = useRef(0);
  const [paused, setPaused] = useState(true);
  const [duration, setDuration] = useState(0);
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
  const [hasEnded, setHasEnded] = useState(false);
 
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
 
  useEffect(() => {
    if (!isAudio || paused || hasError) return;
 
    const interval = setInterval(() => {
      bars.forEach((bar) => {
        bar.value = withSpring(
          20 + Math.random() * 60,
          // Reanimated 4's default spring is mass 4 / stiffness 900; keep the
          // v3 base so damping 8 bounces the bars as it did before.
          { ...Reanimated3DefaultSpringConfig, damping: 8 }
        );
      });
    }, 300);
 
    return () => clearInterval(interval);
 
  }, [isAudio, paused, hasError]);
 
 
  const RADIUS = 70; // distance from center
 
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
 
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    setShowControls(true);
  }, []);
 
  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [fullscreen, paused]);
 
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
 
  const toggleVolumeBar = () =>
    setShowVolumeBar((v) => {
      const next = !v;
      if (next) autoHideVolume();
      return next;
    });
 
// Gate: don't compute (and thus don't load) the source until this page
// is first made active. Adjacent pre-mounted pages would otherwise all
// issue network requests simultaneously, starving the current video.
const [sourceReady, setSourceReady] = useState(false);
// Tracks when a local-file attempt failed (e.g. file deleted after data wipe)
// so the next source computation falls back to the remote SAS URL.
const [localFailed, setLocalFailed] = useState(false);

useEffect(() => {
  if (isActive && !sourceReady) setSourceReady(true);
}, [isActive]);

// Reset local-failed flag whenever the item changes
useEffect(() => {
  setLocalFailed(false);
}, [activeObject]);

const source = useMemo(() => {
  if (!sourceReady) return null;

  // Prefer a local file path (original_path_url stores the locally-cached
  // copy from originalWoDownLoadAttachments or the post-upload local copy).
  const candidates = [
    activeObject?.original_file_path?.trim(),
    activeObject?.file_path?.trim(),
    activeObject?.original_path_url?.trim(),
    activeObject?.path_url?.trim(),
  ].filter(Boolean).filter(p => !IMAGE_PATH_RE.test(p));

  const localPath = candidates.find(p =>
    p.startsWith("file://") ||
    p.startsWith("content://") ||
    (p.startsWith("/") && !p.startsWith("//"))
  );
  const remotePath = candidates.find(p => p.startsWith("http"));

  // After a data wipe the local copy may be gone — fall back to streaming.
  let uri = (!localFailed && localPath) ? localPath : (remotePath || localPath || candidates[0]);
  if (!uri) return null;

  // Adds the file:// scheme, escapes literal spaces and repairs stale iOS
  // container paths — without this AVFoundation fails with -1102.
  return { uri: normalizeMediaUri(uri) };
}, [activeObject, sourceReady, localFailed]);

useEffect(() => {
  if (source) {
    setHasError(false);
    setIsLoading(true);
    setPaused(true);
  }
}, [source]);
 
  // A remote source with no connectivity can never produce a frame, so detect it
  // up front rather than letting the player fail silently.
  const isConnected = useIsConnected();
  const downloadProgress = useAttachmentDownloadStore(
    selectDownloadProgress(activeObject?.id ?? activeObject?.attachment_id),
  );
  const sourceIsRemote = !!source?.uri && source.uri.startsWith('http');
  const notAvailableOffline = sourceIsRemote && isConnected === false;

  const retryVideo = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    videoRef.current?.seek(0);
    setPaused(true);
  }, []);
 
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
 
 
  const swipeDownGesture = Gesture.Pan()
    .onTouchesDown((touches) => {
      if (!touches || !touches[0]) return false;
      return touches[0].y < 50;
    })
    .onUpdate((e) => {
      if (e.translationY > 0) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY > 100 && e.velocityY > 500) {
        runOnJS(toggleFullscreen)(); // ✅ call JS safely
        translateY.value = withSpring(0);
      } else {
        translateY.value = withSpring(0);
      }
    });
 
 
 
  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      let nextScale = savedScale.value * e.scale;
      if (nextScale < 1) nextScale = 1;
      if (nextScale > 3) nextScale = 3;
      scale.value = nextScale;
 
      if (scale.value > 1) {
        translateX.value =
          savedX.value +
          (e.focalX - videoWidth / 2) * (scale.value - 1);
        translateY.value =
          savedY.value +
          (e.focalY - videoHeight / 2) * (scale.value - 1);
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
        translateX.value =
          savedX.value + e.translationX * 0.65;
        translateY.value =
          savedY.value + e.translationY * 0.65;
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
 
  const videoComponent = (
    <Video
      ref={videoRef}
      style={StyleSheet.absoluteFill}
      source={source}
      paused={paused || hasError}
      resizeMode="contain"
      volume={volume}
      muted={muted}
      progressUpdateInterval={500}
      playInBackground
      playWhenInactive
      ignoreSilentSwitch="ignore"
      controls={false}
      bufferConfig={{
        minBufferMs: 1000,
        maxBufferMs: 5000,
        bufferForPlaybackMs: 500,
        bufferForPlaybackAfterRebufferMs: 1000,
      }}

      onLoadStart={() => setIsLoading(true)}
 
      onLoad={(e) => {
        setIsLoading(false);
        setDuration(e.duration || 1);
 
        currentRef.current = 0;
        bufferedRef.current = 0;
      }}
 
      onProgress={(e) => {
        if (!isDragging && !hasError) {
          currentRef.current = e.currentTime;
          bufferedRef.current = e.playableDuration;
        }
      }}
 
      onEnd={() => {
        setPaused(true);
        setHasEnded(true);
        currentRef.current = duration;
      }}
 
      onError={() => {
        const currentUri = source?.uri;
        const isLocalUri = currentUri && (
          currentUri.startsWith("file://") ||
          currentUri.startsWith("content://") ||
          (currentUri.startsWith("/") && !currentUri.startsWith("//"))
        );
        const hasRemote = [
          activeObject?.original_file_path,
          activeObject?.file_path,
          activeObject?.original_path_url,
          activeObject?.path_url,
        ].some(p => p?.startsWith("http"));

        if (isLocalUri && hasRemote && !localFailed) {
          // Local copy is gone (e.g. after data wipe) — retry with remote URL
          setLocalFailed(true);
        } else {
          setHasError(true);
          setIsLoading(false);
        }
      }}
    />
  );
 
 
  const CurrentTimeText = React.memo(function CurrentTimeText({
    getTime,       // function that returns currentRef.current
    isDragging,
    dragTime,
    isVisible,     // optional: update only when controls shown
  }) {
    const [t, setT] = useState(0);
 
    useEffect(() => {
      if (isDragging) {
        setT(dragTime);
        return;
      }
      if (isVisible === false) return;
 
      let alive = true;
      let last = 0;
 
      const tick = () => {
        if (!alive) return;
 
        const now = Date.now();
        // throttle to ~4fps (250ms). adjust if you want.
        if (now - last > 250) {
          last = now;
          setT(getTime());
        }
        raf = requestAnimationFrame(tick);
      };
 
      let raf = requestAnimationFrame(tick);
      return () => {
        alive = false;
        cancelAnimationFrame(raf);
      };
    }, [getTime, isDragging, dragTime, isVisible]);
 
    return (
      <>    
 
       <Text style={styles.timeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{formatTime(isDragging ? dragTime : t)}</Text>
   
        <View
          style={styles.seekTouchable}
          onLayout={(e) =>
            setSeekBarWidth(
              e.nativeEvent.layout.width
            )
          }
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e) => {
            setIsDragging(true);
            const x =
              e.nativeEvent.locationX;
            const pct = Math.max(
              0,
              Math.min(1, x / seekBarWidth)
            );
            setDragTime(pct * duration);
          }}
          onResponderMove={(e) => {
            const x =
              e.nativeEvent.locationX;
            const pct = Math.max(
              0,
              Math.min(1, x / seekBarWidth)
            );
            setDragTime(pct * duration);
          }}
          onResponderRelease={() => {
            videoRef.current?.seek(dragTime);
            currentRef.current = dragTime;
            setIsDragging(false);
          }}
        >
          <View style={styles.seekTrack}>
            <View
              style={[
                styles.seekBuffered,
                {
                  width: `${(bufferedRef.current / duration) *
                    100
                    }%`,
                },
              ]}
            />
            <View
              style={[
                styles.seekPlayed,
                {
                  width: `${((isDragging
                    ? dragTime
                    : currentRef.current) /
                    duration) *
                    100
                    }%`,
                },
              ]}
            />
          </View>
        </View></>
 
    );
  });
 
 
  const getTime = useCallback(() => currentRef.current, []);
 
 
  const renderVideoElement = () => {
    return (
      <View
        style={[
          styles.videoWrapper,
          { width: videoWidth, height: videoHeight },
        ]}
        onTouchStart={resetControlsTimeout}
      >
        {(isLoading || hasError || notAvailableOffline) && (
          <View style={styles.overlay}>
            {notAvailableOffline ? (
              // Offline with only a remote url to play from. Left alone, ExoPlayer
              // just initialises against an unreachable URL and paints an empty
              // surface — a blank screen that looks identical to a broken video.
              // Say what is actually happening instead.
              <View style={styles.errorContent}>
                <Icon name="cloud-offline" size={theme.iconSize.giant} color="#ff9500" />
                <Text style={[styles.errorText, styles.offlineTitleText]}>
                  {downloadProgress
                    ? Number.isFinite(Number(downloadProgress.percent))
                      ? `Not available offline yet — downloading ${Math.round(
                          Number(downloadProgress.percent),
                        )}%`
                      : 'Not available offline yet — downloading'
                    : 'Not available offline yet'}
                </Text>
                <Text style={styles.offlineHintText}>
                  This video has not finished downloading to this device.
                  Reconnect to play it now, or wait for the download to finish.
                </Text>
              </View>
            ) : hasError ? (
              <View style={styles.errorContent}>
                <Icon
                  name="alert-circle"
                  size={theme.iconSize.giant}
                  color="#ff3b30"
                />
                <Text style={styles.errorText}>
                  Playback Failed
                </Text>
                <Pressable
                  testID={wo_list_image_test_ids.video_retry_button}
                  accessible={true}
                  accessibilityLabel={wo_list_image_test_ids.video_retry_button}
                  onPress={retryVideo}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.loadingContent}>
                <VideoLoader />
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
              {videoComponent}
 
              {isAudio && (
                <View style={styles.circleContainer}>
                  <View style={styles.centerDot} />
                  {bars.map((_, index) => (
                    <EqualizerBar key={index} index={index} />
                  ))}
                </View>
              )}
 
            </Animated.View>
          </GestureDetector>
        ) : (
          videoComponent
        )}
 
        {!isLoading && !hasError && (
          <View style={[
            styles.controlsContainer,
            fullscreen && isLandscape && { paddingBottom: 40 },
          ]}>
            <Pressable
              testID={wo_list_image_test_ids.video_center_play_pause}
              accessible={true}
              accessibilityLabel={wo_list_image_test_ids.video_center_play_pause}
              onPress={() => {
                if (hasEnded) {
                  videoRef.current?.seek(0);
                  currentRef.current = 0;
                  setHasEnded(false);
                  setPaused(false);
                } else {
                  setPaused((p) => !p);
                }
                resetControlsTimeout();
              }}
              style={[
                styles.centerPlay,
                !paused && !hasEnded && { backgroundColor: 'transparent' },
              ]}
            >
              {hasEnded ? (
                <View style={styles.replayContainer}>
                  <Icon name="refresh-circle" size={theme.iconSize.giant} color="#fff" />
                  <Text style={styles.replayText}>Replay</Text>
                </View>
              ) : paused ? (
                <Icon name="play" size={theme.iconSize.px50} color="#fff" />
              ) : null}
            </Pressable>
 
            <View style={styles.bottomControls}>
              <Pressable
                testID={wo_list_image_test_ids.video_bottom_play_pause}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.video_bottom_play_pause}
                onPress={() => {
                  if (hasEnded) {
                    videoRef.current?.seek(0);
                    currentRef.current = 0;
                    setHasEnded(false);
                    setPaused(false);
                  } else {
                    setPaused((p) => !p);
                  }
                }}
                hitSlop={20}
              >
                <Icon
                  name={paused ? "play" : "pause"}
                  size={theme.iconSize.base}
                  color="#fff"
                />
              </Pressable>
 
 
              <CurrentTimeText
                getTime={getTime}
                isDragging={isDragging}
                dragTime={dragTime}
                isVisible={showControls}   // optional: stops updating when hidden
              />
 
 
 
              <Text style={styles.timeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                {formatTime(duration)}
              </Text>
 
              <Pressable
                testID={wo_list_image_test_ids.video_volume_toggle}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.video_volume_toggle}
                onPress={toggleVolumeBar}
                hitSlop={20}
                style={{ marginRight: 12 }}
              >
                <Icon
                  name={
                    volume === 0
                      ? "volume-low"
                      : volume < 0.5
                        ? "volume-low"
                        : "volume-high"
                  }
                  size={theme.iconSize.px22}
                  color="#fff"
                />
              </Pressable>
 
              {showVolumeBar && (
                <View style={styles.volumeBox}>
                  <View style={styles.volumeTrack}>
                    <View
                      style={{
                        width: "100%",
                        height: `${volume * 100
                          }%`,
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
                      const newVol =
                        1 -
                        e.nativeEvent.locationY /
                        100;
                      updateVolume(newVol);
                      autoHideVolume();
                    }}
                  />
                </View>
              )}
 
              <Pressable
                testID={wo_list_image_test_ids.video_fullscreen_toggle}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.video_fullscreen_toggle}
                onPress={toggleFullscreen}
                hitSlop={20}
              >
                <Icon
                  name={
                    fullscreen
                      ? "contract"
                      : "expand"
                  }
                  size={theme.iconSize.px26}
                  color="#fff"
                />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  };
 
  return (
    <View style={styles.container}>
      {!fullscreen && renderVideoElement()}
 
      <Modal
        visible={fullscreen}
        animationType="none"
        supportedOrientations={["portrait", "landscape"]}
        onRequestClose={toggleFullscreen}
        presentationStyle="fullScreen"
      >
        <GestureHandlerRootView style={{ flex: 1 }} >
          <SafeAreaView style={styles.fullscreenContainer} edges={["top", "left", "right", "bottom"]}>
            <Pressable
              testID={wo_list_image_test_ids.video_fullscreen_close}
              accessible={true}
              accessibilityLabel={wo_list_image_test_ids.video_fullscreen_close}
              style={[
                styles.closeButton,
                isLandscape && { top: 15, right: 30 },
              ]}
              onPress={toggleFullscreen}
            >
              <Icon
                name="close"
                size={theme.iconSize.px32}
                color="#fff"
              />
            </Pressable>
 
            {renderVideoElement()}
          </SafeAreaView>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
});
 
export default VideoComponent;
 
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
    overflow: "hidden", // ✅ prevents going outside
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
  // controlsContainer: {
  //   ...StyleSheet.absoluteFillObject,
  //   justifyContent: "flex-end",
  //   paddingBottom: 20,
  //   paddingHorizontal: 10,
  // },
  controlsContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    paddingBottom: 40, // safe bottom space
    paddingHorizontal: 16,
  },
  centerPlay: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  replayContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  replayText: {
    color: "#fff",
    fontSize: theme.fontSize.base,
    fontWeight: "600",
    marginTop: 6,
  },
  bottomControls: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "rgba(0,0,0,0.7)",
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
    zIndex:9
  },
  loadingText: {
    color: "#fff",
    marginTop: 10,
    fontSize: theme.fontSize.base,
  },
  errorContent: {
    alignItems: "center",
  },
  errorText: {
    color: "#ff3b30",
    fontSize: theme.fontSize.lg,
    marginTop: 10,
  },
  offlineTitleText: {
    color: "#ff9500",
    textAlign: "center",
    paddingHorizontal: 16,
  },
  offlineHintText: {
    color: "#e5e5e5",
    fontSize: theme.fontSize.px13,
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 18,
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
    fontSize: theme.fontSize.base,
  },
 
  audioBar: {
    width: 10,
    backgroundColor: "#0af",
    borderRadius: 6,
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
  circleContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 180,
    height: 180,
    marginLeft: -90,   // half of width
    marginTop: -90,    // half of height
    justifyContent: "center",
    alignItems: "center",
  },
 
  radialBar: {
    position: "absolute",
    width: 4,
    bottom: 90,   // half of container height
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
 
});