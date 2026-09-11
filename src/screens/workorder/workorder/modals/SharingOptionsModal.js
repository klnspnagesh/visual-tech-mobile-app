import {
  AppState,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
  NativeModules,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
  ModalPositions,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import QRGenerateModal from './QRGenerateModal';
import { shareFun } from '../../../../services/WorkOrderService';
import Clipboard from '@react-native-clipboard/clipboard';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useFontSize } from '../../../../components/FontSizeContext';
import Toast from '../../../../utils/Toast';
import Workorderstyles from '../WorkorderStyles';
import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import { modal_test_ids, wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import { isTablet, moderateScale, scale } from '../../../../utils/Responsive';
import DynamicButton from '../../../../components/DynamicButton';
import ShareIcon from '../../../../assets/Images/share.svg';
import QrIcon from '../../../../assets/Images/QrCode.svg';
import { HandleModeChange } from '../../../../utils/OrientationChange';

const ROTATION_DEBOUNCE_MS = 400;
const { ShareOverlayModule } = NativeModules;

const SharingOptionsModal = ({ visible, close, url, item,custId }) => {
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;


  const modalWidth = isLandscape ? width * 0.6 : width * 0.9;

  const orientation = HandleModeChange();
  const prevOrientationRef = useRef(orientation);
  const [modalDisplayed, setModalDisplayed] = useState(true);
  const quickShareActiveRef = useRef(false);

  // Share.share()'s promise resolves as soon as the native sheet is launched, not when
  // it closes, so we can't rely on it to know the flow ended. AppState returning to
  // 'active' is the best available signal that the user has left the native share sheet
  // (by completing the share, cancelling, or us force-dismissing it below).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        quickShareActiveRef.current = false;
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (prevOrientationRef.current === orientation) return;
    prevOrientationRef.current = orientation;

    const wasQuickShareActive = quickShareActiveRef.current;

    if (wasQuickShareActive) {
      ShareOverlayModule?.dismissSystemShareSheet?.();
      const timer = setTimeout(() => {
        handleQuickShare();
      }, ROTATION_DEBOUNCE_MS);
      return () => clearTimeout(timer);
    }

    if (!visible) return;

    setModalDisplayed(false);
    const timer = setTimeout(() => setModalDisplayed(true), ROTATION_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [orientation, visible]);

  const [qrModal, setQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const { iconSize, fontSize } = useFontSize();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const generateQRFun = () => {
    setQRModal(!qrModal);
  };

  const handleCopyToClipboard = url => {
    Platform.OS === 'ios' && showToast('Copied to clipboard');
    Clipboard.setString(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const showToast = message => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  };


  const handleQRModalClose = () => {
    setQRModal(false);
  };

  const iconSizeValue = increaseIconSize(24, iconSize);



const handleQuickShare = async () => {
  quickShareActiveRef.current = true;
  await shareFun(item, custId);
};

  return (
    <Modal
      supportedOrientations={['portrait', 'landscape']}
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={visible && modalDisplayed}
      hardwareAccelerated={true}
      statusBarTranslucent={true}
      // onRequestClose={close}
      >
      <Pressable style={styles.maindateView} >
        <TouchableWithoutFeedback>
          <View style={[styles.modalWrapper, { width: modalWidth }]}>
            <View style={[styles.modalView, { width: modalWidth }]}>
              <View style={styles.headerRow}>
                <Text style={styles.textStyleHeading(fontSize)}>Share
                </Text>

                <Pressable testID={modal_test_ids.share_modal_close}
                  accessible={true}
                  accessibilityLabel={modal_test_ids.share_modal_close}
                  onPress={close}
                  hitSlop={styles.hitSlop}
                  style={styles.touchWrapper}>
                  <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              </View>
              <View style={styles.copyContainer}>
                <Pressable
                  testID={wo_list_modal_test_ids.sharing_options_copy_link}
                  accessible={true}
                  accessibilityLabel={wo_list_modal_test_ids.sharing_options_copy_link}
                  onPress={() => handleCopyToClipboard(url)}
                  hitSlop={styles.hitSlopSmall}
                  style={styles.textclipStyle}
                >
                  <Text style={styles.SharelinkTextinput(fontSize)}>
                    {url}
                  </Text>
                </Pressable>
                <Pressable
                  testID={wo_list_modal_test_ids.sharing_options_copy_icon}
                  accessible={true}
                  accessibilityLabel={wo_list_modal_test_ids.sharing_options_copy_icon}
                  onPress={() => handleCopyToClipboard(url)}
                  style={styles.copyIconWrapper}>
                  <Icon
                    name={isCopied ? 'check-circle' : 'content-copy'}
                    size={24}
                    color={isCopied ? 'green' : 'black'}
                  />
                </Pressable>
              </View>
              <View style={styles.buttonsView}>
                 <DynamicButton
                  testID={wo_list_modal_test_ids.sharing_options_quick_share_button}
                  title={'Quick Share'}
                  Icon={ShareIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={handleQuickShare}
                />
                <DynamicButton
                  testID={wo_list_modal_test_ids.sharing_options_qr_code_button}
                  title="QR Code"
                  Icon={QrIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={generateQRFun}
                 
                />
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
      <Toast visible={toastVisible} message={toastMessage} showLogo={false}/>

      {typeof url === 'string' && url.length > 0 && (
        <QRGenerateModal
          isVisible={qrModal}
          requestClose={handleQRModalClose}
          url={url}
          close={close}
          showToast={showToast}
        />
      )}

    </Modal>
  );
};

export default SharingOptionsModal;

const styles = StyleSheet.create({
  maindateView: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
  },
  modalWrapper: {
    alignSelf: 'center',
  },
  modalView: {
    backgroundColor: Colors.white,
    borderRadius: moderateScale(8),
     padding:  moderateScale(6),
    justifyContent: 'space-around',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: moderateScale(6),
  },

  hitSlop: {
    top: scale(30),
    bottom: scale(30),
    left: scale(30),
    right: scale(30),
  },

  hitSlopSmall: {
    top: scale(10),
    bottom: scale(10),
    left: scale(10),
    right: scale(10),
  },
  SharelinkTextinput: fontSize => ({
    width: '98%',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: moderateScale(5),
    padding: moderateScale(5),
    fontSize:increaseFontSize(FontsValues.SMALLMEDIUM,fontSize),
  }),
  textclipStyle: {
    width: '92%',
  },
  copyContainer: {
    flexDirection: 'row',
    width: '100%',
    // marginVertical: scale(5),
    justifyContent: 'space-between',
  },
  copyIconWrapper: {
    alignSelf: 'center',
  },
  buttonsView: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: moderateScale(20),
    padding: moderateScale(10),

  },

  textStyleHeading: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: 0.5,
    color: 'black',
  }),
      touchWrapper: {
      padding: moderateScale(4),
      borderRadius: moderateScale(8),
      justifyContent: 'center',
      alignItems: 'center',
    },
});