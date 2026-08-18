import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {EquipmentAlert_Values, Status} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';
import {equipment_test_ids} from '../../utils/AutomationTestId';

const EquipmentAlert = ({isVisible, message, onClose}) => {
  const {fontSize} = useFontSize();
  return (
    <Modal
      visible={isVisible}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      onRequestClose={onClose}
      animationType={Status.NONE}>
      <TouchableWithoutFeedback
        testID={equipment_test_ids.equipment_alert_backdrop}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_alert_backdrop}
        onPress={onClose}>
        <View style={styles.ModalParentView}>
          <View style={styles.contentView}>
            <Text style={styles.mainTitile(fontSize)}>
              {EquipmentAlert_Values.Validation_Error}
            </Text>
            <Text style={styles.subTitle(fontSize)}>
              {EquipmentAlert_Values.Required_Feilds}
            </Text>
            <Text style={styles.requiredFields(fontSize)}>{message}</Text>
            <Pressable
              testID={equipment_test_ids.equipment_alert_ok}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_alert_ok}
              onPress={onClose}
              style={styles.okButton}>
              <Text style={styles.okText(fontSize)}>
                {EquipmentAlert_Values.OK}
              </Text>
            </Pressable>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default EquipmentAlert;

const styles = StyleSheet.create({
  okText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.white,
  }),
  okButton: {
    backgroundColor: Colors.blue7,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: alignProps.ITEMSCENTER,
  },
  requiredFields: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    marginBottom: 10,
    color: Colors.black,
  }),
  subTitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 10,
    color: Colors.black,
  }),
  mainTitile: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    marginBottom: 10,
    color: Colors.red,
  }),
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
