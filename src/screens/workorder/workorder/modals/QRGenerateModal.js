import React, {useEffect, useRef, useState} from 'react';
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
import {SvgXml} from 'react-native-svg';
import useDivisionLogoQr from '../../../../components/useDivisionLogoQr';
import {makeImageFromView} from '@shopify/react-native-skia';
import RNFS from 'react-native-fs';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  scaleIconBox,
} from '../../../../utils/Values';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import { modal_test_ids, wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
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

  // The division's QR design (web: Settings > Division > Division Setup >
  // QR Codes), from the login. svg null keeps the plain code, in the
  // division's colors.
  const {
    svg: logoQrSvg,
    withLogo,
    colors: plainColors,
  } = useDivisionLogoQr(isVisible ? url : null);

  React.useEffect(() => {
    RNQRGenerator.generate({
      value: url,
      height: 200,
      width: 200,
      color: plainColors.color,
      backgroundColor: plainColors.backgroundColor,
    })
      .then(response => {
        const {uri, width, height, base64} = response;

        setQRCodeValue(uri);
      })
      .catch(error => {});
  }, [url, plainColors.color, plainColors.backgroundColor]);
  const svgTestId = withLogo
    ? wo_list_modal_test_ids.qr_generate_modal_logo_qr
    : wo_list_modal_test_ids.qr_generate_modal_styled_qr;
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

              <ModalHeader
                title="QR Code Generation"
                onClose={closeModal}
                closeTestID={modal_test_ids.share_modal_close}
                inset={8}
                radius={8}
              />
            
              <View style={styles.qrImageView}>
                {logoQrSvg ? (
                  // collapsable={false}: the Download snapshot needs a real native view.
                  <View
                    ref={qrRef}
                    collapsable={false}
                    testID={svgTestId}
                    accessible={true}
                    accessibilityLabel={svgTestId}
                    style={styles.logoQr}>
                    <SvgXml xml={logoQrSvg} width={200} height={200} />
                  </View>
                ) : (
                  <Image
                    ref={qrRef}
                    testID={wo_list_modal_test_ids.qr_generate_modal_plain_qr}
                    accessibilityLabel={wo_list_modal_test_ids.qr_generate_modal_plain_qr}
                    source={{uri: qrCodeValue}}
                    style={{width: 200, height: 200}}
                    resizeMode="cover"
                  />
                )}
              </View>
              <DynamicButtonGroup style={styles.buttonsView}>

                  <DynamicButton
                      testID={wo_list_modal_test_ids.qr_generate_modal_cancel_button}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      onPress={closeModal}
                    />

                    <DynamicButton
                      testID={wo_list_modal_test_ids.qr_generate_modal_download_button}
                      title={"Download"}
                      Icon={DownloadIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={downloadQRCode}
                    />
              </DynamicButtonGroup>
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
    justifyContent: 'space-between',
    minHeight: 290,
  },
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
  // The SVG paints its own background (white unless the division picked
  // one); scanners need dark modules on light, so no theme color here.
  logoQr: {
    width: 200,
    height: 200,
  },
  qrImageView: {
    width: '95%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  buttonsView: {
    marginTop: 10,
    paddingHorizontal: 2,
    paddingBottom: 2,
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
