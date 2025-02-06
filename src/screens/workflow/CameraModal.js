import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import {Camera, useCameraDevices} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {WINDOWWIDTH} from '../../utils/constants';
import Loader from '../../utils/Loader';
import {useFontSize} from '../../components/FontSizeContext';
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
import CheckPermissions from '../../components/organisms/CheckPermissions';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  takePicture,
  switchCameraFun,
  cameraFlip,
  scandata,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const cameraRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);

  const devices = useCameraDevices();
  const device = cameraFlip ? devices[0] : devices[1];

  useEffect(() => {
    CheckPermissions(() => {
      setPermissionsGranted(true);
    });
  }, []);

  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true); // Show loader
        // const photo = await cameraRef.current.takePhoto({
        //   quality: 0.5,
        // });

        const photo = await cameraRef.current.takePhoto({
          flash: 'off',
          enableShutterSound: false,
          quality: 0.5,
        });

        await takePicture(photo);
      } catch (error) {
        console.error('Failed to take photo!', error);
      } finally {
        setLoading(false); // Hide loader
      }
    }
  };

  if (device == null && !permissionsGranted) return <View />; // Return empty view if device is not yet loaded

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <View style={styles.container}>
          <Camera
            ref={cameraRef}
            style={styles.preview}
            device={device}
            isActive={true}
            photo={true}
          />
          <View style={styles.flipIconView}>
            <Icon
              name="sync"
              size={increaseIconSize(IconSizes.SIZE30, iconSize)}
              onPress={switchCameraFun}
              color={Colors.white}
            />
          </View>
          <View style={styles.buttonsView}>
            <TouchableOpacity style={styles.capture} onPress={capturePhoto}>
              <Text style={styles.cancelbutton(fontSize)}>
                {scandata === true ? Strings.SCANDATA : Strings.CAPTURE}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.capture}
              onPress={handleCameraModal}>
              <Text style={styles.cancelbutton(fontSize)}>
                {Strings.CANCEL}
              </Text>
            </TouchableOpacity>
          </View>
          {loading && (
            <View style={styles.loaderContainer}>
              <Loader />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default CameraModal;

const styles = StyleSheet.create({
  preview: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.ITEMSCENTER,
  },
  mainSub: {width: '100%'},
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
    position: 'absolute',
    bottom: 20,
    width: '100%',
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
