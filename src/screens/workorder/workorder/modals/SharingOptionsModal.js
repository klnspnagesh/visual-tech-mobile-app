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
import {theme} from '../../../../theme';
import {
  alignProps,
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
import ModalHeader from '../../../../components/molecules/ModalHeader';

const ROTATION_DEBOUNCE_MS = 400;
const { ShareOverlayModule } = NativeModules;

// `equipObj`: sharing a piece of equipment rather than a work order (Quick
// Share then sends the equipment link).
const SharingOptionsModal = ({ visible, close, url, item, custId, equipObj = null }) => {
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;

  const modalWidth = isLandscape ? width * 0.6 : width * 0.9;

  const orientation = HandleModeChange();
  const prevOrientationRef = useRef(orientation);
  const [modalDisplayed, setModalDisplayed] = useState(true);
  const quickShareActiveRef = useRef(false);

  // On Android, dismissSystemShareSheet relaunches the Activity, which genuinely takes
  // the app through background/foreground, so AppState 'active' is a reliable signal
  // that the share chooser closed. On iOS the share sheet is presented in-process, so
  // AppState never leaves 'active' while it's up - we ask the native module directly
  // instead of trusting a JS-side flag there.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        quickShareActiveRef.current = false;
      }
    });
    return () => subscription.remove();
  }, []);

  const isQuickShareActive = async () => {
    if (Platform.OS === 'ios' && ShareOverlayModule?.isShareSheetPresented) {
      try {
        return await ShareOverlayModule.isShareSheetPresented();
      } catch (e) {
        return false;
      }
    }
    return quickShareActiveRef.current;
  };

  useEffect(() => {
    if (prevOrientationRef.current === orientation) return;
    prevOrientationRef.current = orientation;

    let cancelled = false;
    let timer;

    (async () => {
      const wasQuickShareActive = await isQuickShareActive();
      if (cancelled) return;

      if (wasQuickShareActive) {
        // Android's chooser is a separate Activity that gets torn down when the host
        // Activity is recreated on rotation, so it has to be explicitly relaunched.
        // UIActivityViewController survives rotation on iOS by itself; forcing a
        // dismiss + relaunch there just races with UIKit's own rotation handling and
        // stacks a duplicate sheet on top instead of replacing it, so leave it alone.
        if (Platform.OS === 'android') {
          ShareOverlayModule?.dismissSystemShareSheet?.();
          timer = setTimeout(() => {
            if (!cancelled) handleQuickShare();
          }, ROTATION_DEBOUNCE_MS);
        }
        return;
      }

      if (!visible) return;

      setModalDisplayed(false);
      timer = setTimeout(() => {
        if (!cancelled) setModalDisplayed(true);
      }, ROTATION_DEBOUNCE_MS);
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orientation, visible]);

  const [qrModal, setQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const { fontSize } = useFontSize();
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

  const iconSizeValue = 24;

const handleQuickShare = async () => {
  quickShareActiveRef.current = true;
  await shareFun(item, custId, equipObj);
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
              {/* <View style={styles.headerRow}> */}
                {/* <Text style={styles.textStyleHeading(fontSize)}>Share */}
                {/* </Text> */}
              {/* </View> */}

              {/* <Pressable testID={modal_test_ids.share_modal_close} */}
                {/* accessible={true} */}
                {/* accessibilityLabel={modal_test_ids.share_modal_close} */}
                {/* onPress={close} */}
                {/* hitSlop={styles.hitSlop} */}
                {/* style={styles.touchWrapper}> */}
                {/* <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
              {/* </Pressable> */}
              <ModalHeader
                title="Share"
                onClose={close}
                closeTestID={modal_test_ids.share_modal_close}
                closeIcon={<CloseIcon width={iconSizeValue} height={iconSizeValue} />}
                inset={moderateScale(6)}
                radius={moderateScale(8)}
                style={styles.modalHeaderBar}
              />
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
                    size={theme.iconSize.base}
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
    position: 'relative',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: moderateScale(6),
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modalView padding so the red bar runs edge to edge.
    marginTop: -moderateScale(6),
    marginHorizontal: -moderateScale(6),
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(8),
    borderTopLeftRadius: moderateScale(8),
    borderTopRightRadius: moderateScale(8),
  },

  modalHeaderBar: {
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
    fontSize:theme.fontSize.px17,
  }),
  // Takes what the copy icon leaves, so a larger copy icon is not pushed out.
  textclipStyle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  copyContainer: {
    flexDirection: 'row',
    width: '100%',
    // marginVertical: scale(5),
    justifyContent: 'space-between',
  },
  copyIconWrapper: {
    alignSelf: 'center',
    flexShrink: 0,
  },
  buttonsView: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: moderateScale(20),
    padding: moderateScale(10),

  },

  textStyleHeading: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.px17,
    letterSpacing: 0.5,
    color: 'black',
    // color: Colors.modalHeaderText,
  }),
      touchWrapper: {
      position: 'absolute',
      top: moderateScale(6),
      right: 0,
      padding: moderateScale(4),
      borderRadius: moderateScale(8),
      justifyContent: 'center',
      alignItems: 'center',
    },
});