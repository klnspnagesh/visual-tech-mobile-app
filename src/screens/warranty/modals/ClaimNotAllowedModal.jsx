import React from 'react';
// import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { Modal, View, Text, StyleSheet } from 'react-native';
import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
// import CloseOverlayIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import { workflows_test_ids } from '../../../utils/AutomationTestId';
import DynamicButton from '../../../components/DynamicButton';
import ModalHeader from '../../../components/molecules/ModalHeader';

const ClaimNotAllowedModal = ({ visible, vendorName, onClose }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* <View style={styles.header}> */}
            {/* <Text style={styles.headerTitle}>Claim Not Allowed</Text> */}
            {/* <Pressable */}
              {/* testID={workflows_test_ids.claim_not_allowed_modal_close} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={workflows_test_ids.claim_not_allowed_modal_close} */}
              {/* onPress={onClose} */}
              {/* hitSlop={10} */}
            {/* > */}
              {/* <CloseOverlayIcon width={theme.iconSize.px23} height={theme.iconSize.px23} /> */}
            {/* </Pressable> */}
          {/* </View> */}
          <ModalHeader
            title="Claim Not Allowed"
            onClose={onClose}
            closeTestID={workflows_test_ids.claim_not_allowed_modal_close}
            radius={10}
          />

          <View style={styles.body}>
            <Text style={styles.message}>
              {`Currently, we don't have post claims for the `}
              <Text style={styles.vendorName}>{vendorName}</Text>
              {` vendor.`}
            </Text>
          </View>

          <View style={styles.footer}>
            <DynamicButton
              testID={workflows_test_ids.claim_not_allowed_modal_cancel}
              accessible={true}
              accessibilityLabel={workflows_test_ids.claim_not_allowed_modal_cancel}
              title="Cancel"
              Icon={CloseMainIcon}
              onPress={onClose}
              style={styles.cancelButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(ClaimNotAllowedModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '88%',
    backgroundColor: Colors.white,
    borderRadius: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    // paddingVertical: 14,
    // backgroundColor: Colors.modalHeaderBg,
  },
  headerTitle: {
    flex: 1,
    // marginRight: 10,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
  },
  body: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  message: {
    color: Colors.black,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: theme.letterSpacing.normal,
    textAlign: 'center',
    // lineHeight: 22,
  },
  vendorName: {
    fontFamily: theme.fontFamily.bold,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  cancelButton: {
    marginTop:8,
  },
});
