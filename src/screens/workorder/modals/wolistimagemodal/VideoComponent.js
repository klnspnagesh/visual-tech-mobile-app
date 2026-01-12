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

const VideoComponent = memo(({
  activeObject,
  index,
  lastIndex,
  onNext,
  onPrev,
  orientation,
}) => {
  const videoRef = useRef(null);
  const { width, height } = useWindowDimensions();

  const videoWidth =
    orientation === Varaitions.LANDSCAPE ? width * 0.9 : width * 0.8;

  const videoHeight =
    orientation === Varaitions.LANDSCAPE ? height * 0.9 : height * 0.45;

  return (
    <View style={styles.container}>
      {/* LEFT CHEVRON */}
      <Pressable
        onPress={() => index > 0 && onPrev()}
        style={[styles.navButton, { opacity: index === 0 ? 0.3 : 1 }]}
      >
        <LeftChevronIcon width={28} height={28} />
      </Pressable>

      {/* VIDEO */}
      <View style={styles.videoWrapper}>
        <Video
          ref={videoRef}
          source={{
            uri: activeObject?.original_file_path?.includes('storage')
              ? `file://${activeObject.original_file_path}`
              : activeObject.original_file_path,
          }}
          style={{
            width: videoWidth,
            height: videoHeight,
          }}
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
        style={[
          styles.navButton,
          { opacity: index === lastIndex ? 0.3 : 1 },
        ]}
      >
        <RightChevronIcon width={28} height={28} />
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
  },
  videoWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButton: {
    padding: 8,
  },
});
