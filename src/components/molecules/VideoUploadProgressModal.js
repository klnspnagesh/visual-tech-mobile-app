import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SIZE = 100;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const formatSpeed = (bps) => {
  if (!bps || bps <= 0) return 'Calculating...';
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  if (bps >= 1024) return `${Math.round(bps / 1024)} KB/s`;
  return '< 1 KB/s';
};

export function VideoUploadProgressModal({ visible, progress, speed = 0, mediaLabel = 'video', compressionProgress = 0 }) {
  // On iOS, delay presenting the modal by 350 ms so any outgoing modal
  // (camera, video recorder, picker) finishes its dismiss animation first.
  // Showing a new modal while another is mid-animation freezes iOS touches.
  // On Android and when hiding, react immediately.
  const [shouldShow, setShouldShow] = useState(false);
  useEffect(() => {
    if (!visible) { setShouldShow(false); return; }
    if (Platform.OS !== 'ios') { setShouldShow(true); return; }
    const t = setTimeout(() => setShouldShow(true), 350);
    return () => clearTimeout(t);
  }, [visible]);

  const animatedProgress = useRef(new Animated.Value(0)).current;
  const spinAnim         = useRef(new Animated.Value(0)).current;
  const spinLoopRef      = useRef(null);
  // Tracks whether this upload included a compression phase so we can map
  // compression (0-50%) + upload (50-100%) into a single continuous arc.
  const didCompressRef   = useRef(false);

  const isCompressing = compressionProgress > 0 && progress === 0;
  const isPreparing   = compressionProgress === 0 && progress === 0;
  const isDone        = progress >= 100;

  useEffect(() => {
    if (compressionProgress > 0) didCompressRef.current = true;
  }, [compressionProgress]);

  // Reset compression tracking when modal is dismissed
  useEffect(() => {
    if (!visible) didCompressRef.current = false;
  }, [visible]);

  // Unified 0-100% progress:
  //   With compression  → compression maps to 0-50%, upload maps to 50-100%
  //   Without compression → upload maps directly to 0-100%
  const overallProgress = didCompressRef.current
    ? (isCompressing ? compressionProgress / 2 : 50 + progress / 2)
    : progress;

  // ── Animate unified progress arc ─────────────────────────────────────
  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: overallProgress,
      duration: 350,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [overallProgress]);

  // ── Spinner for preparing state only ─────────────────────────────────
  useEffect(() => {
    if (isPreparing) {
      spinLoopRef.current = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      spinLoopRef.current.start();
    } else {
      spinLoopRef.current?.stop();
      spinAnim.setValue(0);
    }
    return () => spinLoopRef.current?.stop();
  }, [isPreparing]);

  const strokeDashoffset = animatedProgress.interpolate({
    inputRange:  [0, 100],
    outputRange: [CIRCUMFERENCE, 0],
  });

  const spinRotate = spinAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal
      visible={shouldShow}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>

          {/* ── Ring ── */}
          <View style={styles.ringWrap}>

            {/* Spinner (preparing) */}
            {isPreparing && (
              <Animated.View
                style={[styles.svgAbs, { transform: [{ rotate: spinRotate }] }]}
              >
                <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                  <Circle
                    cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth={7}
                  />
                  <Circle
                    cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                    fill="none"
                    stroke={Colors.blue7}
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeDasharray={`48 ${CIRCUMFERENCE - 48}`}
                    transform={`rotate(-90, ${SIZE / 2}, ${SIZE / 2})`}
                  />
                </Svg>
              </Animated.View>
            )}

            {/* Single blue progress arc — covers both compression and upload */}
            {!isPreparing && (
              <View style={styles.svgAbs}>
                <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                  <Circle
                    cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth={7}
                  />
                  <AnimatedCircle
                    cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                    fill="none"
                    stroke={isDone ? '#16a34a' : '#534AB7'}
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                    transform={`rotate(-90, ${SIZE / 2}, ${SIZE / 2})`}
                  />
                </Svg>
              </View>
            )}

            {/* Center content - sits inside the fixed-size ring, so it
                ignores the device font size rather than outgrowing it. */}
            <View style={styles.ringCenter}>
              {isPreparing ? (
                <Text allowFontScaling={false} style={styles.preparingDots}>···</Text>
              ) : isDone ? (
                <Text allowFontScaling={false} style={styles.checkMark}>✓</Text>
              ) : (
                <>
                  <Text allowFontScaling={false} style={styles.percentNum}>
                    {Math.round(overallProgress)}
                  </Text>
                  <Text allowFontScaling={false} style={styles.percentSign}>%</Text>
                </>
              )}
            </View>

          </View>

          {/* ── Title ── */}
          <Text style={styles.title}>
            {isPreparing
              ? `Preparing ${mediaLabel}`
              : isCompressing
              ? `Processing ${mediaLabel}`
              : isDone
              ? 'Upload complete'
              : `Uploading ${mediaLabel}`}
          </Text>

          {/* ── Subtitle ── */}
          <Text style={styles.subtitle}>
            {isPreparing
              ? 'Getting ready…'
              : isCompressing
              ? 'Reducing file size…'
              : isDone
              ? 'Saved successfully'
              : formatSpeed(speed)}
          </Text>

          {/* ── Footer ── */}
          {!isDone && (
            <Text style={styles.footer}>Don't close the app</Text>
          )}

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    width: 260,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
    elevation: 12,
  },

  // ── Ring ──
  ringWrap: {
    width: SIZE,
    height: SIZE,
    marginBottom: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  svgAbs: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
  },
  ringCenter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  // Center text variants
  percentNum: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 28,
  },
  percentSign: {
    fontSize: theme.fontSize.xs,
    fontWeight: '500',
    color: '#6b7280',
    marginBottom: 3,
    marginLeft: 1,
  },
  checkMark: {
    fontSize: theme.fontSize.px26,
    color: '#16a34a',
  },
  preparingDots: {
    fontSize: theme.fontSize.px22,
    color: '#534AB7',
    letterSpacing: 3,
  },

  // ── Text ──
  title: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: theme.fontSize.px13,
    color: '#6b7280',
    marginBottom: 14,
    textAlign: 'center',
  },
  footer: {
    fontSize: theme.fontSize.px11,
    color: '#9ca3af',
    textAlign: 'center',
  },
});
