import React, { memo, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import Video from 'react-native-video';
import LeftChevronIcon from '../../../../assets/Images/left_chevron.svg';
import RightChevronIcon from '../../../../assets/Images/right_chevron.svg';
import { Varaitions } from '../../../../utils/constants';

const VideoComponent = memo(({ activeObject, index, lastIndex, onNext, onPrev }) => {
  const videoRef = useRef(null);
  const { width, height } = useWindowDimensions();

  // Detect orientation based on dimensions (more reliable than external util in some cases)
  const isLandscape = width > height;
  
  // Adjust video size based on orientation
  const videoWidth = isLandscape ? width * 0.7 : width * 0.7;
  const videoHeight = isLandscape ? height * 0.7 : height * 0.45; // Increased from 0.90 → 0.75 to avoid overflow + leave space for controls

  return (
    <View style={styles.container}>
      {/* LEFT CHEVRON */}
      <Pressable
        onPress={() => index > 0 && onPrev()}
        disabled={index === 0}
        style={[styles.navButton, styles.leftButton, { opacity: index === 0 ? 0.3 : 1 }]}
      >
        <LeftChevronIcon width={32} height={32} />
      </Pressable>

      {/* VIDEO */}
      <View style={[styles.videoWrapper, { width: videoWidth, height: videoHeight }]}>
        <Video
          ref={videoRef}
          source={{
            uri: activeObject?.original_file_path?.includes('storage')
              ? `file://${activeObject.original_file_path}`
              : activeObject.original_file_path,
          }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
          controls
          paused={false}
          repeat={false}
          playInBackground={false}
          playWhenInactive={false}
          ignoreSilentSwitch="ignore"
        />
      </View>

      {/* RIGHT CHEVRON */}
      <Pressable
        onPress={() => index < lastIndex && onNext()}
        disabled={index === lastIndex}
        style={[styles.navButton, styles.rightButton, { opacity: index === lastIndex ? 0.3 : 1 }]}
      >
        <RightChevronIcon width={32} height={32} />
      </Pressable>
    </View>
  );
});

export default VideoComponent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10, // Prevent edge clipping
  },
  videoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 12, // Space between chevrons and video
  },
  navButton: {
    padding: 12,
    zIndex: 10,
  },
  leftButton: {
    position: 'absolute',
    left: 10,
  },
  rightButton: {
    position: 'absolute',
    right: 10,
  },
});