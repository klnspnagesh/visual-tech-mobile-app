import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from 'react-native';
import React, { useState } from 'react';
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
import { ModalTestIds } from '../../../../utils/AutomationTestId';
import { isTablet, moderateScale, scale } from '../../../../utils/Responsive';
import Orientation from 'react-native-orientation-locker';

const SharingOptionsModal = ({ visible, close, url, item }) => {

  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;


  const modalWidth = isLandscape ? width * 0.6 : width * 0.9;

  const [qrModal, setQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const { iconSize, fontSize } = useFontSize();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const generateQRFun = () => {
    setQRModal(!qrModal);
  };

  const handleCopyToClipboard = url => {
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

  const iconSizeValue = increaseIconSize(22, iconSize);



const handleQuickShare = async () => {
  Orientation.getOrientation(async (orientation) => {
    if (orientation.includes('LANDSCAPE')) {
      Orientation.lockToLandscape();
    } else {
      Orientation.lockToPortrait();
    }

    try {
      await shareFun(item);
    } finally {
      setTimeout(() => {
        Orientation.unlockAllOrientations();
      }, 1500);
    }
  });
};

  return (
    <Modal
      supportedOrientations={['portrait', 'landscape']}
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={visible}
      hardwareAccelerated={true}
      statusBarTranslucent={true}
      onRequestClose={close}>
      <Pressable style={styles.maindateView} onPress={close}>
        <TouchableWithoutFeedback>
          <View style={[styles.modalWrapper, { width: modalWidth }]}>
            <View style={[styles.modalView, { width: modalWidth }]}>
              <View style={styles.headerRow}>
                <Text style={styles.textStyleHeading(fontSize)}>Share
                </Text>

                <Pressable testID={ModalTestIds.shareModalClose}
                  onPress={close}
                  hitSlop={styles.hitSlop}
                  style={styles.touchWrapper}>
                  <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              </View>
              <View style={styles.copyContainer}>
                <Pressable
                  onPress={() => handleCopyToClipboard(url)}
                  hitSlop={styles.hitSlopSmall}
                  style={styles.textclipStyle}
                >
                  <Text style={styles.SharelinkTextinput(fontSize)}>
                    {url}
                  </Text>
                </Pressable>
                <Pressable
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
                <Pressable
                  style={styles.btnView}
                  // onPress={() => shareFun(item)}
                  onPress={handleQuickShare}>
                  <Image
                    source={require('../../../../assets/Images/Shareimg.png')}
                    style={Workorderstyles.unCollapseIconshareFigma(iconSize)}
                  />
                  <Text style={styles.textStyle(fontSize)}>Quick Share</Text>
                </Pressable>
                <Pressable
                  style={styles.btnView}
                  onPress={generateQRFun}>
                  <Image
                    source={require('../../../../assets/Images/qrimage.jpeg')}
                    style={Workorderstyles.unCollapseIconshareFigma(iconSize)}
                  />
                  <Text style={styles.textStyle(fontSize)}>
                    Generate QR Code
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
      <Toast visible={toastVisible} message={toastMessage} />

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
    padding:  scale(12),
    justifyContent: 'space-around',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: scale(6),
  },

  closeBtn: {
    opacity: 1,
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
    padding: scale(5),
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
    width: '97%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    marginTop: scale(6),
  },
  btnView: {
    flexDirection: 'row',
    width: '49%',
    // height:  scale(34),
    paddingVertical:scale(4),
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: moderateScale(8),
  },
  textStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: 'black',
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
  }),

  textStyleHeading: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: 0.5,
    color: 'black',
  }),
      touchWrapper: {
      padding: scale(4),
      borderRadius: moderateScale(8),
      justifyContent: 'center',
      alignItems: 'center',
    },
});