import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, {useState} from 'react';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
  ModalPositions,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';
import QRGenerateModal from './QRGenerateModal';
import {shareFun} from '../../../../services/WorkOrderService';
import Clipboard from '@react-native-clipboard/clipboard';
import Icon from 'react-native-vector-icons/MaterialIcons';
import CustomIcon from '../../../../components/atoms/CustomIcon';
import {useFontSize} from '../../../../components/FontSizeContext';
import Toast from '../../../../utils/Toast';
import Workorderstyles from '../WorkorderStyles';
const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import { ModalTestIds } from '../../../../utils/AutomationTestId';

const SharingOptionsModal = ({visible, close, url, item}) => {
  const [qrModal, setQRModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const {iconSize, fontSize} = useFontSize();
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

  const iconSizeValue = increaseIconSize(22, iconSize);

  return (
    <View>
      <Modal
        supportedOrientations={['portrait', 'landscape']}
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={visible}
        onRequestClose={close}>
        <Pressable style={styles.maindateView} onPress={close}>
          <TouchableWithoutFeedback>
            <View style={styles.mainView}>
              <View style={styles.modalView}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  <View>
                    <Text style={styles.textStyleHeading(fontSize)}>Share</Text>
                  </View>

                  <Pressable testID={ModalTestIds.shareModalClose}
                    onPress={close}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.6 : 1,
                    })}
                    hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                    <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                  </Pressable>
                </View>
                <View style={styles.copyContainer}>
                  <Pressable
                    onPress={() => handleCopyToClipboard(url)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.textclipStyle}>
                    <View>
                      <Text style={styles.SharelinkTextinput(fontSize)}>
                        {url}
                      </Text>
                    </View>
                    {/* <TextInput
                      editable={false}
                      value={url}
                      // style={styles.SharelinkTextinput}
                      style={[styles.SharelinkTextinput]}
                    /> */}
                  </Pressable>
                  <Pressable
                    onPress={() => handleCopyToClipboard(url)}
                    style={{alignSelf: 'center'}}>
                    <Icon
                      name={isCopied ? 'check-circle' : 'content-copy'}
                      size={24}
                      color={isCopied ? 'green' : 'black'}
                      style={styles.clipboardIcon}
                    />
                  </Pressable>
                </View>
                <View style={styles.buttonsView}>
                  <Pressable
                    style={styles.btnView}
                    onPress={() => shareFun(item)}>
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
        {url.length > 0 && (
          <QRGenerateModal
            isVisible={qrModal}
            requestClose={() => setQRModal(false)}
            url={url}
            close={close}
            showToast={showToast}
          />
        )}
      </Modal>
    </View>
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
  mainView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 'auto',
    // justifyContent: 'center',
    // alignItems: 'center',
  },
  modalView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 'auto',
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 10,
    justifyContent: 'space-around',
  },
  SharelinkTextinput: fontSize => ({
    width: '98%',
    paddingHorizontal: 5,
    height: 'auto',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    padding: 3,
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    // textAlign: 'center',
    // textAlignVertical: 'center',
  }),
  textclipStyle: {
    width: '92%',
  },
  copyContainer: {
    flexDirection: 'row',
    width: '100%',
    marginVertical: 5,
    justifyContent: 'space-between',
  },
  clipboardIcon: {},
  buttonsView: {
    flexDirection: 'row',
    width: '97%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  btnView: {
    flexDirection: 'row',
    width: '49%',
    // backgroundColor: '#E9EBEC',
    height: 35,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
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
  closeImg: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginLeft: 5,
  }),
});
