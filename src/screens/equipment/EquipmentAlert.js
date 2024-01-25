import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {EquipmentAlert_Values, Status} from '../../utils/constants';

const EquipmentAlert = ({isVisible, message, onClose}) => {
  return (
    <Modal
      visible={isVisible}
      transparent={true}
      onRequestClose={onClose}
      animationType={Status.NONE}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.ModalParentView}>
          <View style={styles.contentView}>
            <Text style={styles.mainTitile}>
              {EquipmentAlert_Values.Validation_Error}
            </Text>
            <Text style={styles.subTitle}>
              {EquipmentAlert_Values.Required_Feilds}
            </Text>
            <Text style={styles.requiredFields}>{message}</Text>
            <TouchableOpacity onPress={onClose} style={styles.okButton}>
              <Text style={styles.okText}>{EquipmentAlert_Values.OK}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default EquipmentAlert;

const styles = StyleSheet.create({
  okText: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.white,
  },
  okButton: {
    backgroundColor: Colors.blue7,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: alignProps.ITEMSCENTER,
  },
  requiredFields: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    marginBottom: 10,
    color: Colors.black,
  },
  subTitle: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 10,
    color: Colors.black,
  },
  mainTitile: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    marginBottom: 10,
    color: Colors.red,
  },
  contentView: {
    width: '70%',
    height: '40%',
    padding: 20,
    backgroundColor: Colors.white,
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  ModalParentView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
});
