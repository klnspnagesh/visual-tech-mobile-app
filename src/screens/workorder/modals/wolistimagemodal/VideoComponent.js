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

  const { width: SCREEN_WIDTH } = Dimensions.get('window');
  const seekBarWidth = SCREEN_WIDTH - 60;

  const handleSeek = (gestureState) => {
    const { dx } = gestureState;
    const percent = Math.min(Math.max(dx / seekBarWidth, 0), 1);
    const seekTime = percent * videoDuration;
    setVideoProgress(seekTime);
    if (videoRef.current) videoRef.current.seek(seekTime);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setIsSeeking(true),
      onPanResponderMove: (_, gestureState) => handleSeek(gestureState),
      onPanResponderRelease: () => setIsSeeking(false),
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

      <View style={styles.controlOverlay}>
        <TouchableOpacity
          style={styles.playPauseButton}
          onPress={() => setIsVideoPlay((prev) => !prev)}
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

          <View style={styles.seekBarContainer} {...panResponder.panHandlers}>
            <View style={styles.seekBarBg} />
            <View
              style={[
                styles.seekBarFill,
                { width: `${(videoProgress / videoDuration) * 100}%` },
              ]}
            />
            <View
              style={[
                styles.seekThumb,
                { left: `${(videoProgress / videoDuration) * 100}%` },
              ]}
            />
          </View>

          <Text style={styles.timeText}>{formatTime(videoDuration)}</Text>

          <TouchableOpacity onPress={onFullScreen}>
            <Image
              source={require('../../../../assets/Images/add_chat.png')}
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
  },
  seekBarBg: {
    // height: 3,
    // backgroundColor: 'gray',
    borderRadius: 2,
  },
  seekBarFill: {
    height: 3,
    backgroundColor: '#fff',
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 2,
  },
  seekThumb: {
    width: 12,
    height: 12,
    backgroundColor: 'white',
    borderRadius: 6,
    position: 'absolute',
    top: -4.5,
    marginLeft: -6,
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
});

export default VideoComponent;
