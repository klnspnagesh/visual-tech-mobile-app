import React from 'react';
import {View, Modal, Text, StyleSheet, Pressable} from 'react-native';

import {ModalPositions} from '../../utils/Values';
import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';

const VideoModal = ({
  handleVideoModal,
  handleVideoCloseModal,
  switchCameraFun,
  takeVideo,
  RecVideo,
}) => {
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const camera = React.useRef(null);

  // eslint-disable-next-line react/no-unstable-nested-components
  const RenderCam = () => {
    return (
      <RNCamera
        ref={camera}
        style={styles.preview}
        defaultVideoQuality={RNCamera.Constants.VideoQuality['480p']}
        type={
          cameraSwitch === true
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
              size={30}
              onPress={switchCameraFun}
              color={'#fff'}
            />
          </View>
          <View style={styles.RecBtnView}>
            <Pressable
              onPress={() => takeVideo(camera)}
              style={{
                height: 50,
                backgroundColor: RecVideo === true ? 'red' : '#fff',
                width: 50,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 50 / 2,
                elevation: 10,
              }}>
              <Text style={styles.RecTxtView}>REC</Text>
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
    alignSelf: 'center',
    justifyContent: 'flex-end',
    width: '95%',
    alignItems: 'center',
    flex: 0.95,
  },
  RecTxtView: {
    fontWeight: 'bold',
    fontSize: 20,
  },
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
