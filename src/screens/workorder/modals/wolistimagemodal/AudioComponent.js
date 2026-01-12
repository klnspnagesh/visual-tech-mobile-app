import React, { memo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
//   Slider,
  ActivityIndicator,
} from 'react-native';
import Video from 'react-native-video'; // Can play audio too
import Icon from 'react-native-vector-icons/Ionicons';

const AudioComponent = memo(
  ({ activeObject, index, lastIndex, onNext, onPrev }) => {
    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(false);

    const togglePlayPause = useCallback(() => {
      setIsPlaying(prev => !prev);
    }, []);

    const handleProgress = useCallback(data => {
      setCurrentTime(data.currentTime);
    }, []);

    const handleLoad = useCallback(meta => {
      setDuration(meta.duration);
      setIsLoading(false);
      setError(false);
    }, []);

    const handleError = useCallback(() => {
      setIsLoading(false);
      setError(true);
    }, []);

    const handleSeek = useCallback(value => {
      if (audioRef.current) {
        audioRef.current.seek(value);
        setCurrentTime(value);
      }
    }, []);

    const sourceUri = activeObject?.original_file_path?.includes('storage')
      ? `file://${activeObject.original_file_path}`
      : activeObject.original_file_path;

    return (
      <View style={styles.container}>
        {/* Title */}
        <Text style={styles.title}>
          🎵 {activeObject?.file_name || 'Audio'}
        </Text>

        {/* Hidden Audio Player */}
        <Video
          ref={audioRef}
          source={{ uri: sourceUri }}
          paused={!isPlaying}
          onLoad={handleLoad}
          onProgress={handleProgress}
          onError={handleError}
          onEnd={() => setIsPlaying(false)}
          volume={1.0}
          playInBackground={false}
          playWhenInactive={false}
          ignoreSilentSwitch="ignore"
          style={styles.audioPlayer}
        />

        {/* Loading / Error State */}
        {isLoading && (
          <View style={styles.statusOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}

        {error && (
          <View style={styles.statusOverlay}>
            <Text style={styles.statusText}>Failed to load audio</Text>
          </View>
        )}

        {/* Play/Pause Button */}
        {!isLoading && !error && (
          <Pressable onPress={togglePlayPause} style={styles.playBtn}>
            <Icon
              name={isPlaying ? 'pause-circle' : 'play-circle'}
              size={72}
              color="#fff"
            />
          </Pressable>
        )}

        {/* Progress Bar & Time */}
        {!isLoading && !error && (
          <View style={styles.progressBarContainer}>
            {/* <Slider
              style={styles.progressBar}
              minimumValue={0}
              maximumValue={duration || 1}
              value={currentTime}
              onSlidingComplete={handleSeek}
              minimumTrackTintColor="#1DB954"
              maximumTrackTintColor="rgba(255,255,255,0.3)"
              thumbTintColor="#fff"
            /> */}
            <View style={styles.timeLabels}>
              <Text style={styles.timeText}>
                {new Date(currentTime * 1000).toISOString().substr(14, 5)}
              </Text>
              <Text style={styles.timeText}>
                {new Date(duration * 1000).toISOString().substr(14, 5)}
              </Text>
            </View>
          </View>
        )}

        {/* Navigation */}
        <View style={styles.nav}>
          <Pressable
            disabled={index === 0}
            onPress={onPrev}
            style={({ disabled }) => [
              styles.navButton,
              disabled && styles.navButtonDisabled,
            ]}
          >
            <Icon name="chevron-back" size={32} color="#fff" />
          </Pressable>

          <Pressable
            disabled={index === lastIndex}
            onPress={onNext}
            style={({ disabled }) => [
              styles.navButton,
              disabled && styles.navButtonDisabled,
            ]}
          >
            <Icon name="chevron-forward" size={32} color="#fff" />
          </Pressable>
        </View>
      </View>
    );
  }
);

export default AudioComponent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    color: '#fff',
    marginBottom: 30,
    fontSize: 18,
    fontWeight: '600',
  },
  audioPlayer: {
    width: 0,
    height: 0,
    opacity: 0,
  },
  statusOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 16,
  },
  playBtn: {
    marginBottom: 30,
  },
  progressBarContainer: {
    width: '80%',
    marginBottom: 40,
  },
  progressBar: {
    width: '100%',
    height: 40,
  },
  timeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  timeText: {
    color: '#ccc',
    fontSize: 12,
  },
  nav: {
    flexDirection: 'row',
    width: '60%',
    justifyContent: 'space-between',
  },
  navButton: {
    padding: 8,
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
});