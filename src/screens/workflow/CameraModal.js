import React, {useState} from 'react';
import {View, Modal, TouchableOpacity, Text, StyleSheet} from 'react-native';

import {
  FlexProps,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import {RNCamera} from 'react-native-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {WINDOWWIDTH} from '../../utils/constants';
import Loader from '../../utils/Loader';
import {useFontSize} from '../../components/FontSizeContext';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  navigation,
  route,
  takePicture,
  switchCameraFun,
  cameraFlip,
  scandata,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const cameraRef = React.useRef(null);
  const [loading, setLoading] = useState(false);

  const capturePhoto = async camera => {
    try {
      setLoading(true); // Show loader
      await takePicture(camera);
    } catch (error) {
    } finally {
      setLoading(false); // Hide loader regardless of success or failure
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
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
                    size={increaseIconSize(IconSizes.SIZE30, iconSize)}
                    onPress={switchCameraFun}
                    color={Colors.white}
                  />
                </View>

                <View style={styles.buttonsView}>
                  <TouchableOpacity
                    style={styles.capture}
                    onPress={() => capturePhoto(camera)}>
                    <View>
                      <Text style={styles.cancelbutton(fontSize)}>
                        {scandata === true ? Strings.SCANDATA : Strings.CAPTURE}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.capture}>
                    <TouchableOpacity onPress={handleCameraModal}>
                      <Text style={styles.cancelbutton(fontSize)}>
                        {Strings.CANCEL}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {loading && (
                  <View style={styles.loaderContainer}>
                    <Loader />
                  </View>
                )}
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
  cancelbutton: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    letterSpacing: 0.5,
  }),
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
  loaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
});
