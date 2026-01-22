import React, { memo, useRef, useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  Animated,
  PanResponder,
  useWindowDimensions,
} from "react-native";
import Video from "react-native-video";
import Icon from "react-native-vector-icons/Ionicons";

import LeftChevronIcon from "../../../../assets/Images/left_chevron.svg";
import RightChevronIcon from "../../../../assets/Images/right_chevron.svg";

import { getFileCategory } from "../../workorder/workOrderUtils/WorkOrderUtils";
import { PICK_MEDIA } from "../../../../utils/constants";

import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";

import AnimatedReanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from "react-native-reanimated";

const SEEK_SENSITIVITY = 0.15;
const AnimatedView = AnimatedReanimated.View;

const VideoComponent = memo(({ activeObject, index, lastIndex, onNext, onPrev }) => {

  const videoRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(1);
  const [buffered, setBuffered] = useState(0);
  const [enableControls, setEnableControls] = useState(true);

  const progressAnim = useRef(new Animated.Value(0)).current;

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const fileType = getFileCategory(activeObject?.file_type);

  const videoWidth = isLandscape ? width * 0.9 : width * 0.8;
  const videoHeight = isLandscape ? height * 0.85 : height * 0.55;

  const maxPanX = videoWidth * 0.35;
  const maxPanY = videoHeight * 0.35;

  const sourceUri = activeObject?.original_file_path?.includes("storage")
    ? `file://${activeObject?.original_file_path}`
    : activeObject?.original_file_path;

  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /* -------- HELPER TO SYNC CONTROLS -------- */
  const syncControls = () => {
    runOnJS(setEnableControls)(scale.value === 1);
  };

  /* -------- DOUBLE TAP -------- */
  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value === 1) {
        scale.value = withTiming(2, { duration: 200 }, syncControls);
      } else {
        scale.value = withTiming(1, { duration: 200 }, () => {
          translateX.value = 0;
          translateY.value = 0;
          syncControls();
        });
      }
    });

  /* -------- PINCH -------- */
  const pinchGesture = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.max(1, Math.min(4, startScale.value * e.scale));
      syncControls();
    });

  /* -------- PAN -------- */
  const panGesture = Gesture.Pan()
    .onBegin(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = Math.min(
          maxPanX,
          Math.max(-maxPanX, startX.value + e.translationX)
        );
        translateY.value = Math.min(
          maxPanY,
          Math.max(-maxPanY, startY.value + e.translationY)
        );
      }
    })
    .onEnd(() => {
      syncControls();
    });

  const combinedGesture = Gesture.Simultaneous(doubleTapGesture, pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  /* RESET BUTTON */
  const ResetButton = () =>
    scale.value > 1 ? (
      <Pressable
        onPress={() => {
          scale.value = withTiming(1);
          translateX.value = withTiming(0);
          translateY.value = withTiming(0);
          setEnableControls(true);
        }}
        style={styles.resetBtn}
      >
        <Text style={{ color: "#fff" }}>Reset</Text>
      </Pressable>
    ) : null;

  /* -------- AUDIO SCRUBBER HANDLERS -------- */
  const barWidth = 150;

  const dragSeekResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setPaused(true),
      onPanResponderMove: (_, g) => {
        if (!duration) return;
        let newTime = current + g.dx * SEEK_SENSITIVITY;
        newTime = Math.max(0, Math.min(duration, newTime));
        progressAnim.setValue(newTime);
      },
      onPanResponderRelease: (_, g) => {
        let newTime = current + g.dx * SEEK_SENSITIVITY;
        newTime = Math.max(0, Math.min(duration, newTime));
        videoRef.current.seek(newTime);
        setCurrent(newTime);
        setPaused(false);
      },
    })
  ).current;

  const scrubberResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setPaused(true),
      onPanResponderMove: (_, g) => {
        if (!duration) return;
        let posX = Math.max(
          0,
          Math.min(barWidth, g.dx + (current / duration) * barWidth)
        );
        progressAnim.setValue((posX / barWidth) * duration);
      },
      onPanResponderRelease: (_, g) => {
        let posX = Math.max(
          0,
          Math.min(barWidth, g.dx + (current / duration) * barWidth)
        );
        let newTime = (posX / barWidth) * duration;
        videoRef.current.seek(newTime);
        setCurrent(newTime);
        setPaused(false);
      },
    })
  ).current;

  const formatTime = (t) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s < 10 ? "0" + s : s}`;
  };

  return (
    <View style={styles.container}>
      {/* LEFT ARROW */}
      <Pressable
        style={[
          styles.navButton,
          styles.leftBtn,
          {
            opacity: index === 0 ? 0.3 : 1,
            zIndex: 9999,
            elevation: 50,
            position: "absolute",
          }
        ]}
        disabled={index === 0}
        onPress={onPrev}
        hitSlop={40}
      >
  <LeftChevronIcon width={32} height={32} fill="#fff" />
</Pressable>

      {/* ---------------- VIDEO ---------------- */}
      {fileType === PICK_MEDIA.VIDEO && (
        <View style={styles.middleArea}>
          <GestureDetector gesture={combinedGesture}>
            <View
              style={[
                styles.videoContainer,
                { width: videoWidth, height: videoHeight },
              ]}
            >
              <AnimatedView style={[StyleSheet.absoluteFill, animatedStyle]}>
                <Video
                  ref={videoRef}
                  source={{ uri: sourceUri }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="contain"
                  paused={paused}
                  controls={enableControls}
                  onLoad={({ duration }) => setDuration(duration)}
                  onProgress={({ currentTime }) => setCurrent(currentTime)}
                />
              </AnimatedView>
            </View>
          </GestureDetector>

          <ResetButton />
        </View>
      )}

      {/* ---------------- AUDIO ---------------- */}
      {fileType === PICK_MEDIA.AUDIO && (
        <View {...dragSeekResponder.panHandlers} style={styles.audioContainer}>
          <Video
            ref={videoRef}
            source={{ uri: sourceUri }}
            paused={paused}
            audioOnly
            onLoad={({ duration }) => setDuration(duration)}
            onProgress={({ currentTime, playableDuration }) => {
              setCurrent(currentTime);
              setBuffered(playableDuration);
            }}
            style={{ width: 0, height: 0 }}
          />

          <Pressable onPress={() => setPaused(!paused)} style={styles.playBtn}>
            <Icon name={paused ? "play" : "pause"} size={20} color="#000" />
          </Pressable>

          <Text style={styles.timeText}>
            {formatTime(current)} / {formatTime(duration)}
          </Text>

          <View style={[styles.progressWrapper, { width: barWidth }]}>
            <View
              style={[
                styles.bufferedTrack,
                { width: `${(buffered / duration) * 100}%` },
              ]}
            />
            <Animated.View
              style={[
                styles.playedTrack,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, duration],
                    outputRange: ["0%", "100%"],
                    extrapolate: "clamp",
                  }),
                },
              ]}
            />
            <Animated.View
              {...scrubberResponder.panHandlers}
              style={[
                styles.knob,
                {
                  transform: [
                    {
                      translateX: progressAnim.interpolate({
                        inputRange: [0, duration],
                        outputRange: [0, barWidth],
                        extrapolate: "clamp",
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
        </View>
      )}

      {/* RIGHT ARROW */}
      <Pressable
        disabled={index === lastIndex}
        onPress={onNext}
        style={[
          styles.navButton,
          styles.rightBtn,
          { opacity: index === lastIndex ? 0.3 : 1 },
        ]}
      >
        <RightChevronIcon width={32} height={32} fill="#fff" />
      </Pressable>
    </View>
  );
});

export default VideoComponent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  middleArea: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  videoContainer: {
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderRadius: 10,
    // backgroundColor: "#000",
  },
  resetBtn: {
    position: "absolute",
    bottom: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 8,
  },
  audioContainer: {
    width: "75%",
    padding: 12,
    borderRadius: 30,
    backgroundColor: "#f1f1f1",
    flexDirection: "row",
    alignItems: "center",
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  timeText: {
    fontSize: 12,
    width: 70,
    textAlign: "center",
  },
  progressWrapper: {
    height: 20,
    justifyContent: "center",
    marginHorizontal: 8,
  },
  bufferedTrack: {
    position: "absolute",
    height: 3,
    backgroundColor: "#d6d6d6",
    width: "100%",
    borderRadius: 10,
  },
  playedTrack: {
    position: "absolute",
    height: 3,
    backgroundColor: "#555",
    borderRadius: 10,
  },
  knob: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#333",
    marginTop: -4,
  },
  navButton: {
    position: "absolute",
    top: "50%",
    transform: [{ translateY: -16 }],
  },
  leftBtn: { left: 0 },
  rightBtn: { right: 0 },
});
