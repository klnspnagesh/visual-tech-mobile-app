import React, {useEffect, useRef, useState} from 'react';
// import {
  // View,
  // Modal,
  // Text,
  // StyleSheet,
  // Platform,
  // TouchableWithoutFeedback,
  // Image,
  // Pressable,
  // useWindowDimensions,
// } from 'react-native';
import {
  View,
  Modal,
  StyleSheet,
  Platform,
  TouchableWithoutFeedback,
  Image,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import RNQRGenerator from 'rn-qr-generator';
import {makeImageFromView} from '@shopify/react-native-skia';
import RNFS from 'react-native-fs';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  scaleIconBox,
} from '../../../../utils/Values';
import CustomIcon from '../../../../components/atoms/CustomIcon';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';

const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

// import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import { modal_test_ids, wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import DynamicButton from '../../../../components/DynamicButton';
import Strings from '../../../../utils/Strings';
import { isTablet, moderateScale } from '../../../../utils/Responsive';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const ROTATION_DEBOUNCE_MS = 400;

const QRGenerateModal = ({isVisible, requestClose, close, url, showToast}) => {
  const qrRef = useRef(null);
  const [qrCodeValue, setQRCodeValue] = useState('');
  const [qrCodeCount, setQRCodeCount] = useState(1); // Initialize count state
  const uniqueQRName = `staticURLQR_${qrCodeCount}`; // Generate unique name

  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const modalWidth = isTablet()
    ? isLandscape ? width * 0.5 : width * 0.6
    : isLandscape ? width * 0.7 : width * 0.9;

  const orientation = HandleModeChange();
  const prevOrientationRef = useRef(orientation);
  const [modalDisplayed, setModalDisplayed] = useState(true);

  useEffect(() => {
    if (prevOrientationRef.current === orientation) return;
    prevOrientationRef.current = orientation;

    if (!isVisible) return;

    setModalDisplayed(false);
    const timer = setTimeout(() => setModalDisplayed(true), ROTATION_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [orientation, isVisible]);

  const downloadQRCode = async () => {
    try {
      if (!qrRef.current) {
        return;
      }
      const snapshot = await makeImageFromView(qrRef);

      if (!snapshot) {
        return;
      }

      const base64 = snapshot.encodeToBase64();
      const fileName = `QRCode_${Date.now()}.png`;

      let path;

      if (Platform.OS === 'ios') {
        path = `${RNFS.CachesDirectoryPath}/${fileName}`; // Temporary storage
      } else {
        path = `${RNFS.PicturesDirectoryPath}/${fileName}`;
      }
      await RNFS.writeFile(path, base64, 'base64');

      await RNFS.writeFile(path, base64, 'base64');

      if (Platform.OS === 'android') {
        await ReactNativeBlobUtil.fs.scanFile([{path: path, mime: 'image/png'}]);
      } else if (Platform.OS === 'ios') {
        await CameraRoll.save(path, {type: 'photo'});
      }

      showToast('QR Code saved successfully!');
      setQRCodeCount(prevCount => prevCount + 1);
      requestClose();
    } catch (error) {
      showToast('Download failed.');
      requestClose();
    }
  };

  const closeModal = () => {
    requestClose();
  };

  React.useEffect(() => {
    RNQRGenerator.generate({
      value: url,
      height: 200,
      width: 200,
    })
      .then(response => {
        const {uri, width, height, base64} = response;

        setQRCodeValue(uri);
      })
      .catch(error => {});
  }, []);
  const iconSizeValue = 22;
  return (
    <Modal
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      visible={isVisible && modalDisplayed}
      onRequestClose={closeModal}>
      <Pressable
        testID={wo_list_modal_test_ids.qr_generate_modal_backdrop}
        accessible={true}
        accessibilityLabel={wo_list_modal_test_ids.qr_generate_modal_backdrop}
        style={styles.maindateView}
        onPress={closeModal}>
        <TouchableWithoutFeedback>
          <View style={[styles.mainView, {width: modalWidth}]}>
            <View style={[styles.modalView, {width: modalWidth}]}>
              {/* <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}> */}
              <ModalHeader
                title="QR Code Generation"
                onClose={closeModal}
                closeTestID={modal_test_ids.share_modal_close}
                inset={8}
                radius={8}
              />
              {/* <View style={styles.header}> */}
              {/*   <View style={{flexShrink: 1}}> */}
              {/*     <Text style={[styles.textStyleHeading, styles.headerText]}> */}
              {/*       QR Code Generation */}
              {/*     </Text> */}
              {/*   </View> */}

              {/*   <Pressable onPress={closeModal}  */}
              {/*    testID = {modal_test_ids.share_modal_close} */}
              {/*    accessible={true} */}
              {/*      accessibilityLabel={modal_test_ids.share_modal_close} */}
              {/*      hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}> */}
              {/*     <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
              {/*   </Pressable> */}
              {/* </View> */}
              <View style={styles.qrImageView}>
                <Image
                  ref={qrRef}
                  source={{uri: qrCodeValue}}
                  style={{width: 200, height: 200}}
                  resizeMode="cover"
                />
              </View>
              <View style={styles.buttonsView}>

                  <DynamicButton
                      testID={wo_list_modal_test_ids.qr_generate_modal_cancel_button}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      onPress={closeModal}
                      style={{
                        container: styles.btn,
                        text: styles.btnText,
                      }}
                    />

                    <DynamicButton
                      testID={wo_list_modal_test_ids.qr_generate_modal_download_button}
                      title={"Download"}
                      Icon={DownloadIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={downloadQRCode}
                      style={{
                        container: styles.btn,
                        text: styles.btnText,
                      }}
                    />
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  maindateView: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
  },
  mainView: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 8,
    // space-around left a gap above the header bar; space-between pins it to the top.
    // justifyContent: 'space-around',
    justifyContent: 'space-between',
    minHeight: 290,
  },
  // Red header bar, pulled out over the card's padding (padding 8 in modalView)
  // so it runs edge to edge.
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -8,
    marginHorizontal: -8,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  qrImageView: {
    width: '95%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  buttonsView: {
    flexDirection: 'row',
    width: '95%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 8,
  },

  textStyleHeading: {
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.base,
    letterSpacing: 0.5,
    color: 'black',
  },
  textStyle: {
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  closeImg: iconSize => ({
    height: scaleIconBox(20),
    width: scaleIconBox(20),
    marginLeft: 5,
  }),
      btn: {
        borderRadius: moderateScale(8),
        borderWidth: 1,
        borderColor: Colors.gray4,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
      },
    btnText: {
      fontSize: theme.fontSize.sm,
      fontFamily:
        theme.fontFamily.medium,
    },
});

export default QRGenerateModal;
