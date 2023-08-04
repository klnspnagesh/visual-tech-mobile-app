import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';

import {WorkFlowModalStyles} from '../workflow/WorkFlowModals/WorkFlowModalStyles';
import {ModalPositions} from '../../utils/Values';
import {CAMERASCREEN, VIDEOSCREEN} from '../../../utils/constants';
import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import {PESDK} from 'react-native-photoeditorsdk';
import {VESDK} from 'react-native-videoeditorsdk';

const VideoModal = ({
  handleVideoModal,
  handleVideoCloseModal,
  switchCameraFun,
  takeVideo,
  RecVideo,
}) => {
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const cameraRef = React.useRef(null);
  const camera = React.useRef(null);
  const [videoUrl, setVideoUrl] = React.useState('');

  //   const switchCameraFun = () => {
  //     setcameraSwitch(!cameraSwitch);
  //   };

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
          title: 'Permission to use camera',
          message: 'We need your permission to use your camera',
          buttonPositive: 'Ok',
          buttonNegative: 'Cancel',
        }}
        androidRecordAudioPermissionOptions={{
          title: 'Permission to use audio recording',
          message: 'We need your permission to use your audio',
          buttonPositive: 'Ok',
          buttonNegative: 'Cancel',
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
          <View style={{flexDirection: 'row', height: '100%'}}>
            <View style={{width: '100%'}}>{RenderCam()}</View>
          </View>
          <View
            style={{
              alignItems: 'center',
              alignSelf: 'flex-end',
              width: '9%',
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'flex-start',
              position: 'absolute',
              top: '8%',
              right: '2%',
              borderRadius: 50,
            }}>
            <Icon
              name="sync"
              size={30}
              onPress={switchCameraFun}
              color={'#fff'}
            />
          </View>
          <View
            style={{
              // flexDirection: 'row',
              // marginTop: (windowHeight * 70) / 100,
              alignSelf: 'center',
              justifyContent: 'flex-end',
              width: '95%',
              alignItems: 'center',
              // backgroundColor: 'green',
              flex: 0.95,
            }}>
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
              {/* {RecVideo === true && ( */}
              <Text
                style={{
                  //   color: RecVideo === true ? '#fff' : '#000',
                  fontWeight: 'bold',
                  fontSize: 20,
                  // backgroundColor: '#000',
                }}>
                REC
              </Text>
            </Pressable>
            {/* )} */}
            {/* <Pressable
          onPress={Stop}
          style={{
            height: 50,
            backgroundColor: 'black',
            width: '45%',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{color: 'white', fontWeight: 'bold', fontSize: 20}}>
            Stop
          </Text>
        </Pressable> */}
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
  capture: {
    borderRadius: 10,
    height: 40,
    width: '30%',
    marginBottom: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A60A3',
    alignSelf: 'center',
  },
});
