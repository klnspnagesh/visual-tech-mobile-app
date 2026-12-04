import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';
import {EquipmentCannotBeSavedModalStyles} from './EquipmentCannotBeSavedModalStyles';
import {ModalPositions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';



import BlackIcon from '../../../assets/Images/EditPencil.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import {equipment_test_ids} from '../../../utils/AutomationTestId';
import {useRenamedText} from '../../../Hooks/usePageNames';
import ModalHeader from '../../../components/molecules/ModalHeader';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';

const EquipmentCannotBeSavedModal = ({
  isVisible,
  onClose,
  equipObj,
  setEquipObj,
  route,
  navigation,
}) => {
  const {fontSize} = useFontSize();
  const rt = useRenamedText();
  const iconSizeValue = 20;
  const handleDiscard = () => {
    let transformedData = {};
    const screen = route?.params?.screen;
    let equipObj = route?.params?.equipObj;
    setEquipObj(equipObj);
    onClose();

      navigation.goBack();
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={equipment_test_ids.equipment_cannot_saved_backdrop}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_cannot_saved_backdrop}
          activeOpacity={1}
          style={[
            EquipmentCannotBeSavedModalStyles.mainView,
            { justifyContent: 'center', alignItems: 'center' },
          ]}
          onPress={onClose}>
            <TouchableWithoutFeedback>
              <View style={EquipmentCannotBeSavedModalStyles.modalView}>

                <ModalHeader
                  title={Strings.ECANNOTBESAVED}
                  inset={{top: 10, horizontal: 0}}
                  radius={8}
                />
               

                <View>
                  <Text
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {rt(Strings.ECONNOTBESAVEDDESC1)}
                  </Text>
                  <Text
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {Strings.ECONNOTBESAVEDDESC2}
                  </Text>
                  <Text
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    {rt(Strings.ECONNOTBESAVEDDESC3)}
                  </Text>
                </View>

              <DynamicButtonGroup style={styles.buttons}>
                <DynamicButton
                  testID={equipment_test_ids.equipment_cannot_saved_continue}
                  title={'Continue Editing'}
                  Icon={BlackIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={onClose}
                />
                <DynamicButton
                  testID={equipment_test_ids.equipment_cannot_saved_discard}
                  title={Strings.DISCARD}
                  Icon={CloseMainIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={handleDiscard}
                />
              </DynamicButtonGroup>
              </View>
            </TouchableWithoutFeedback>
        </Pressable>
      </Modal>
    </View>
  );
};

export default EquipmentCannotBeSavedModal;

const styles = StyleSheet.create({
  buttons: {
    marginTop: 10,
    paddingHorizontal: 10,
  },
});
