import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StatusBar,
  Dimensions,
  StyleSheet,
  Text,
  PanResponder,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import Video from 'react-native-video';

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' + secs : secs}`;
};

const VideoComponent = ({ activeObject }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);

  return (
    <>
      <SmallVideoPlayer
        activeObject={activeObject}
        onFullScreen={() => setIsFullScreen(true)}
      />

      {isFullScreen && (
        <VideoFullScreenModal
          activeObject={activeObject}
          onClose={() => setIsFullScreen(false)}
        />
      )}
    </>
  );
};

const SmallVideoPlayer = ({ activeObject, onFullScreen }) => {
  const videoRef = useRef(null);
  const [isVideoPlay, setIsVideoPlay] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const [seekLabel, setSeekLabel] = useState('');
  const [seekBarLayout, setSeekBarLayout] = useState({ x: 0, width: 0 });

  const lastTapLeft = useRef(0);
  const lastTapRight = useRef(0);

  const handleSeek = (x, final = false) => {
    const { width } = seekBarLayout;
    if (!videoDuration || !width) return;
    const clampedX = Math.max(0, Math.min(x, width));
    const progress = clampedX / width;
    const newTime = progress * videoDuration;
    setVideoProgress(newTime);
    if (final && videoRef.current) {
      videoRef.current.seek(newTime);
    }
  };

  const seekBy = (offsetSeconds) => {
    const newTime = Math.min(Math.max(0, videoProgress + offsetSeconds), videoDuration);
    setVideoProgress(newTime);
    if (videoRef.current) {
      videoRef.current.seek(newTime);
    }
  };

  const handleDoubleTap = (side) => {
    const now = Date.now();
    const lastTap = side === 'left' ? lastTapLeft.current : lastTapRight.current;

    if (now - lastTap < 300) {
      const offset = side === 'left' ? -5 : 5;
      seekBy(offset);
      setSeekLabel(`${offset > 0 ? '+' : ''}${offset}s`);
      setTimeout(() => setSeekLabel(''), 800);
    }

    if (side === 'left') lastTapLeft.current = now;
    else lastTapRight.current = now;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        setIsSeeking(true);
        handleSeek(evt.nativeEvent.locationX);
      },
      onPanResponderMove: (evt) => {
        handleSeek(evt.nativeEvent.locationX);
      },
      onPanResponderRelease: (evt) => {
        handleSeek(evt.nativeEvent.locationX, true);
        setIsSeeking(false);
      },
    })
  ).current;

  return (
    <View style={styles.videoContainer}>
      <Video
        ref={videoRef}
        source={{
          uri: activeObject?.original_file_path || activeObject?.original_path_url,
        }}
        style={styles.video}
        resizeMode="contain"
        paused={!isVideoPlay || isSeeking}
        onEnd={() => {
          setIsVideoPlay(false);
          setVideoEnded(true);
        }}
        onLoad={(data) => {
          setVideoDuration(data.duration);
          setIsVideoPlay(true);
        }}
        onProgress={(data) => {
          if (!isSeeking) setVideoProgress(data.currentTime);
        }}
        volume={1}
        ignoreSilentSwitch="ignore"
      />

      {/* Seek Feedback */}
      {seekLabel !== '' && (
        <View style={styles.seekLabelContainer}>
          <Text style={styles.seekLabelText}>{seekLabel}</Text>
        </View>
      )}

      {/* Double-tap overlay */}
      <View style={styles.doubleTapContainer} pointerEvents="box-none">
        <View style={styles.leftHalf} pointerEvents="box-only">
          <TouchableWithoutFeedback onPress={() => handleDoubleTap('left')}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
        </View>

        <View style={styles.rightHalf} pointerEvents="box-only">
          <TouchableWithoutFeedback onPress={() => handleDoubleTap('right')}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
        </View>
      </View>
 
      {/* Controls */}
      <View style={styles.controlOverlay} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.playPauseButton}
          onPress={() => {
            if (videoEnded) {
              videoRef.current.seek(0);        // seek to beginning
              setVideoEnded(false);            // reset end state
              setIsVideoPlay(true);            // start playing
            } else {
              setIsVideoPlay((prev) => !prev); // toggle play/pause
            }
          }}
        >
          <Image
            source={
              isVideoPlay
                ? require('../../../../assets/Images/Pause.png')
                : require('../../../../assets/Images/Play.png')
            }
            style={styles.playPauseIcon}
          />
        </TouchableOpacity>

        <View style={styles.bottomControls}>
          <Text style={styles.timeText}>{formatTime(videoProgress)}</Text>

          <View
            onLayout={(event) => {
              const { x, width } = event.nativeEvent.layout;
              setSeekBarLayout({ x, width });
            }}
            style={styles.seekBarContainer}
            {...panResponder.panHandlers}
          >
            <View style={styles.seekBarTrack}>
              <View
                style={[
                  styles.seekBarFill,
                  { width: `${(videoProgress / videoDuration) * 100}%` },
                ]}
              />
            </View>
            <View
              style={[
                styles.seekThumb,
                { left: `${(videoProgress / videoDuration) * 100}%` },
              ]}
            />
          </View>

          <Text style={styles.timeText}>{formatTime(videoDuration)}</Text>

          <TouchableOpacity
            onPress={() => {
              onFullScreen();
            }}
          >
            <Image
              source={require('../../../../assets/Images/expand.png')}
              style={styles.fullscreenIcon}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const VideoFullScreenModal = ({ activeObject, onClose }) => {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  useEffect(() => {
    const handleChange = ({ window }) => {
      setDimensions(window);
    };
    const subscription = Dimensions.addEventListener('change', handleChange);
    return () => subscription?.remove?.();
  }, []);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.fullScreenVideo, { width: dimensions.width, height: dimensions.height }]}>
        <StatusBar hidden />

        <TouchableOpacity
          activeOpacity={1}
          style={styles.fullVideoWrapper}
          onPress={() => setPaused((prev) => !prev)}
        >
          <Video
            ref={videoRef}
            source={{
              uri: activeObject?.original_file_path || activeObject?.original_path_url,
            }}
            style={styles.fullVideo}
            resizeMode="contain"
            paused={paused}
            onEnd={() => setPaused(true)}
            volume={1}
            ignoreSilentSwitch="ignore"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.fullPlayPauseButton}
          onPress={() => setPaused((prev) => !prev)}
        >
          <Image
            source={
              paused
                ? require('../../../../assets/Images/Play.png')
                : require('../../../../assets/Images/Pause.png')
            }
            style={styles.playPauseIcon}
          />
        </TouchableOpacity>

        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Text style={{ color: 'white', fontSize: 18 }}>✕</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const styles = StyleSheet.create({
  videoContainer: {
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * (9 / 16),
    backgroundColor: 'black',
    borderRadius: 8,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  controlOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    left: 0,
    justifyContent: 'flex-end',
    paddingVertical: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  playPauseButton: {
    position: 'absolute',
    top: '45%',
    left: '45%',
    zIndex: 2,
  },
  fullPlayPauseButton: {
    position: 'absolute',
    top: '45%',
    left: '45%',
    zIndex: 2,
  },
  playPauseIcon: {
    width: 40,
    height: 40,
    tintColor: 'white',
  },
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  timeText: {
    color: 'white',
    fontSize: 12,
    marginHorizontal: 4,
    width: 40,
    textAlign: 'center',
  },
  seekBarContainer: {
  flex: 1,
  height: 20,
  justifyContent: 'center',
  position: 'relative',
  },
  seekBarTrack: {
    height: 3,
    backgroundColor: 'gray',
    borderRadius: 2,
    width: '100%',
    position: 'relative',
  },
  seekBarBg: {
    height: 3,
    backgroundColor: 'gray',
    borderRadius: 2,
  },
  seekBarFill: {
    height: 3,
    backgroundColor: '#fff',
    borderRadius: 2,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  seekThumb: {
    width: 12,
    height: 12,
    backgroundColor: 'white',
    borderRadius: 6,
    position: 'absolute',
    top: 4, // align with track center
    marginLeft: -6,
    zIndex: 10,
  },
  fullscreenIcon: {
    width: 24,
    height: 24,
    tintColor: 'white',
    marginLeft: 10,
  },
  fullScreenVideo: {
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullVideoWrapper: {
    width: '100%',
    height: '100%',
  },
  fullVideo: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 3,
  },
  doubleTapContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    zIndex: 0,
  },
  leftHalf: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingBottom: 60,
  },
  rightHalf: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingBottom: 60,
  },
  seekLabelContainer: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  seekLabelText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
});

export default VideoComponent;
