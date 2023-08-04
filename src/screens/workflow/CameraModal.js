import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Text,
  StyleSheet,
} from 'react-native';

import {WorkFlowModalStyles} from '../workflow/WorkFlowModals/WorkFlowModalStyles';
import {ModalPositions} from '../../utils/Values';
import {CAMERASCREEN, VIDEOSCREEN} from '../../../utils/constants';
import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import {PESDK} from 'react-native-photoeditorsdk';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  navigation,
  route,
  takePicture,
  switchCameraFun,
}) => {
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const cameraRef = React.useRef(null);

  //   const switchCameraFun = () => {
  //     setcameraSwitch(!cameraSwitch);
  //   };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <RNCamera
          ref={cameraRef} // Set the cameraRef to access RNCamera methods
          style={styles.preview}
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
          }}>
          {({camera, status, recordAudioPermissionStatus}) => {
            if (status !== 'READY') return;
            return (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'flex-end',
                  width: '100%',
                }}>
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
                    flexDirection: 'row',
                    justifyContent: 'space-evenly',
                  }}>
                  <View style={styles.capture}>
                    <TouchableOpacity onPress={() => takePicture(camera)}>
                      <Text
                        style={{
                          color: 'white',
                          fontSize: 18,
                          fontWeight: 'bold',
                          letterSpacing: 0.5,
                        }}>
                        {' '}
                        Capture{' '}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.capture}>
                    <TouchableOpacity onPress={handleCameraModal}>
                      <Text
                        style={{
                          color: 'white',
                          fontSize: 18,
                          fontWeight: 'bold',
                          letterSpacing: 0.5,
                        }}>
                        {' '}
                        Cancel{' '}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
        </RNCamera>
      </Modal>
    </View>
  );
};

export default CameraModal;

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
