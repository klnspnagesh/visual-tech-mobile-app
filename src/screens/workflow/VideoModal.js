import React from 'react';
import {View, Modal, Text, StyleSheet, Pressable} from 'react-native';

import {
  FontsValues,
  IconSizes,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import {useFontSize} from '../../components/FontSizeContext';

const VideoModal = ({
  handleVideoModal,
  handleVideoCloseModal,
  switchCameraFun,
  takeVideo,
  RecVideo,
  cameraFlip,
}) => {
  const camera = React.useRef(null);
  const {fontSize, iconSize} = useFontSize();

  // eslint-disable-next-line react/no-unstable-nested-components
  const RenderCam = () => {
    return (
      <RNCamera
        ref={camera}
        style={styles.preview}
        defaultVideoQuality={RNCamera.Constants.VideoQuality['480p']}
        type={
          cameraFlip === true
            ? RNCamera.Constants.Type.back
            : RNCamera.Constants.Type.front
        }
        flashMode={RNCamera.Constants.FlashMode.on}
        androidCameraPermissionOptions={{
          title: Strings.TITLE,
          message: Strings.MESSAGEDESC,
          buttonPositive: Strings.BTNPOSITIVE,
          buttonNegative: Strings.BTNNEGITIVE,
        }}
        androidRecordAudioPermissionOptions={{
          title: Strings.AUDIOTITLE,
          message: Strings.AUDIODESC,
          buttonPositive: Strings.BTNPOSITIVE,
          buttonNegative: Strings.BTNNEGITIVE,
        }}
      />
    );
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleVideoCloseModal}>
        <View style={styles.container}>
          <View style={styles.camMainView}>
            <View style={styles.mainSub}>{RenderCam()}</View>
          </View>
          <View style={styles.flipView}>
            <Icon
              name="sync"
              size={increaseIconSize(IconSizes.SIZE30, iconSize)}
              onPress={switchCameraFun}
              color={'#fff'}
            />
          </View>
          <View style={styles.RecBtnView}>
            <Pressable
              onPress={() => takeVideo(camera)}
              style={{
                height: 30,
                backgroundColor: RecVideo === true ? 'red' : '#1A60A3',
                width: 100,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 30,
                borderRadius: 4,
              }}>
              <Text style={styles.RecTxtView(fontSize)}>Record</Text>
            </Pressable>

            <Pressable
              onPress={() => handleVideoModal()}
              style={{
                height: 30,
                backgroundColor: '#1A60A3',
                borderRadius: 4,
                width: 100,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 30,
              }}>
              <Text style={styles.RecTxtView(fontSize)}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default VideoModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#fff',
  },
  preview: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  RecBtnView: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-around',
    width: '95%',
    alignItems: 'flex-end',
    flex: 0.95,
  },
  RecTxtView: fontSize => ({
    fontWeight: 'bold',
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: 'white',
    letterSpacing: 0.5,
  }),
  flipView: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    width: '9%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    position: 'absolute',
    top: '8%',
    right: '2%',
    borderRadius: 50,
  },
  camMainView: {flexDirection: 'row', height: '100%'},
  mainSub: {width: '100%'},
});
