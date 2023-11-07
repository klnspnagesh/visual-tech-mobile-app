import React from 'react';
import {View, Modal, TouchableOpacity, Text, StyleSheet} from 'react-native';

import {
  FlexProps,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../utils/Values';

import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {WINDOWWIDTH} from '../../utils/constants';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  navigation,
  route,
  takePicture,
  switchCameraFun,
  cameraFlip,
}) => {
  const cameraRef = React.useRef(null);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <RNCamera
          ref={cameraRef}
          style={styles.preview}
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
          }}>
          {({camera, status, recordAudioPermissionStatus}) => {
            if (status !== Strings.READY) {
              return;
            }
            return (
              <View style={styles.container}>
                <View style={styles.flipIconView}>
                  <Icon
                    name="sync"
                    size={30}
                    onPress={switchCameraFun}
                    color={Colors.white}
                  />
                </View>

                <View style={styles.buttonsView}>
                  <TouchableOpacity
                    style={styles.capture}
                    onPress={() => takePicture(camera)}>
                    <View>
                      <Text style={styles.cancelbutton}>{Strings.CAPTURE}</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.capture}>
                    <TouchableOpacity onPress={handleCameraModal}>
                      <Text style={styles.cancelbutton}>{Strings.CANCEL}</Text>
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
  preview: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.ITEMSCENTER,
  },
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    width: WINDOWWIDTH,
  },
  capture: {
    borderRadius: 10,
    height: 40,
    width: '30%',
    marginBottom: 20,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    alignSelf: alignProps.ITEMSCENTER,
  },
  cancelbutton: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  buttonsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  flipIconView: {
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.FLEXEND,
    width: '9%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    position: ModalPositions.ABSOLUTE,
    top: '8%',
    right: '2%',
    borderRadius: 50,
  },
});
