import React from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import {theme} from '../../../../theme';
import {
  alignProps,
  JustifyContentProps,
  ModalPositions,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';
import CustomIcon from '../../../../components/atoms/CustomIcon';
const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

// import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import {wo_list_modal_test_ids} from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import {useRenamedText} from '../../../../Hooks/usePageNames';

const WorkOrderErrorModal = ({
  errorModal,
  HandleCloseErrorModal,
  dynamicFieldErrors,
  modalErrors,
  onErrorPress,
}) => {
  // const iconSizeValue = 22;
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const formatErrorLabel = (text) => {
  const map = {
    name: 'Name',
    telephone: 'Telephone',
    email: 'Email',
    address: 'Address',
    city:"City",
    state:"State",
    country: "Country",
    zip_code : "Zip"
  };

  let result = text;

  Object.keys(map).forEach((key) => {
    const regex = new RegExp(`\\b${key}\\b`, 'gi');
    result = result.replace(regex, map[key]);
  });

  return result;
};

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={errorModal}>
        <View style={styles.modalContainer}>
          <View style={styles.modalMain}>
            <ModalHeader
              title="Error Details"
              onClose={HandleCloseErrorModal}
              closeTestID={wo_list_modal_test_ids.work_order_error_modal_close}
              inset={7}
              radius={4}
            />
          
            <ScrollView style={styles.errorList}>
              {modalErrors?.length > 0 &&
                modalErrors?.map((error, index) => (
                  <Pressable
                    key={index}
                    testID={wo_list_modal_test_ids.work_order_error_modal_item(index)}
                    accessible={true}
                    accessibilityLabel={wo_list_modal_test_ids.work_order_error_modal_item(index)}
                    onPress={() => onErrorPress(error)}>
                    <View style={styles.errorItem}>
                      <Text style={styles.bullet}>{'\u2022'}</Text>
                      <Text style={styles.errorText}>{rt(formatErrorLabel(error))}</Text>
                    </View>
                  </Pressable>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};
const styles = StyleSheet.create({
  modalContainer: {
    backgroundColor: '#f0efef',
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#cfcece',
  },
  modalMain: {
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 7,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    width: (WINDOWWIDTH * 95) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  errorText: {
    color: 'red',
    fontWeight: '400',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  errorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 20,
  },
  errorList: {
    maxHeight: 310,
    padding: 5,
    paddingVertical: 2,
  },
  bullet: {
    height: 20,
    width: 20,
    fontWeight: 'bold',
  },
});
export default WorkOrderErrorModal;
