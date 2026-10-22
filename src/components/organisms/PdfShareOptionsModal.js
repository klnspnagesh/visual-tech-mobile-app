import React from 'react';
import {Image, Modal, Platform, Pressable, StyleSheet, Text, TouchableWithoutFeedback, View} from 'react-native';
import {isTablet} from 'react-native-device-info';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {ModalPositions} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {pdf_share_options_modal_test_ids} from '../../utils/AutomationTestId';
import ShareIcon from '../../assets/Images/share.svg';
import DownloadIcon from '../../assets/Images/download.svg';
import EmailIcon from '../../assets/Images/EmailIcon.png';

const ICON_SIZE = 20;

// Same popover shape as DetailHeaderModal's header menu: a FADE modal anchored
// top-right under the icon that opened it, not a centered dialog or bottom sheet.
const PdfShareOptionsModal = ({visible, onClose, onShare, onSendEmail, onDownload}) => {
  const {fontSize} = useFontSize();

  const select = action => {
    onClose();
    action?.();
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      supportedOrientations={['portrait', 'landscape']}
      visible={visible}
      onRequestClose={onClose}>
      <Pressable
        testID={pdf_share_options_modal_test_ids.backdrop}
        accessible={true}
        accessibilityLabel={pdf_share_options_modal_test_ids.backdrop}
        onPress={onClose}
        style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <TouchableWithoutFeedback>
            <View style={styles.modalView}>
              <Pressable
                testID={pdf_share_options_modal_test_ids.share}
                accessible={true}
                accessibilityLabel={pdf_share_options_modal_test_ids.share}
                style={styles.headerModal}
                onPress={() => select(onShare)}>
                <ShareIcon width={ICON_SIZE} height={ICON_SIZE} />
                <Text style={styles.sharetxt(fontSize)}>Share</Text>
              </Pressable>

              <Pressable
                testID={pdf_share_options_modal_test_ids.send_email}
                accessible={true}
                accessibilityLabel={pdf_share_options_modal_test_ids.send_email}
                style={styles.headerModal}
                onPress={() => select(onSendEmail)}>
                <View style={styles.emailIconBox}>
                  <Image source={EmailIcon} style={styles.emailIcon} resizeMode="contain" />
                </View>
                <Text style={styles.sharetxt(fontSize)}>Send Email</Text>
              </Pressable>

              <Pressable
                testID={pdf_share_options_modal_test_ids.download}
                accessible={true}
                accessibilityLabel={pdf_share_options_modal_test_ids.download}
                style={styles.headerModal}
                onPress={() => select(onDownload)}>
                <DownloadIcon width={ICON_SIZE} height={ICON_SIZE} />
                <Text style={styles.sharetxt(fontSize)}>Download</Text>
              </Pressable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </Pressable>
    </Modal>
  );
};

export default PdfShareOptionsModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    backgroundColor: Colors.modalbgColor,
  },
  centeredView: {
    flex: 1,
    marginTop: Platform.OS === 'ios' ? 20 : 30,
    marginRight: 10,
  },
  modalView: {
    backgroundColor: Colors.white,
    marginTop: Platform.OS === 'ios' || isTablet() ? 50 : 0,
    width: 190,
    padding: 10,
    borderRadius: 10,
  },
  headerModal: {
    flexDirection: 'row',
    minHeight: 32,
    alignItems: 'center',
  },
  // EmailIcon.png isn't square (42x34) - a fixed-size box with contain
  // lets the image scale down inside it without being cropped.
  emailIconBox: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emailIcon: {
    width: ICON_SIZE,
    height: ICON_SIZE * (34 / 42),
  },
  sharetxt: fontSize => ({
    fontSize: theme.fontSize.base,
    marginLeft: 10,
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: 0.5,
  }),
});
