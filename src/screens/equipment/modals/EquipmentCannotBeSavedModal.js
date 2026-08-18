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
import {
  ModalPositions,
  JustifyContentProps,
  FlexProps,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';


import BlackIcon from '../../../assets/Images/EditPencil.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import {equipment_test_ids} from '../../../utils/AutomationTestId';

const EquipmentCannotBeSavedModal = ({
  isVisible,
  onClose,
  equipObj,
  setEquipObj,
  route,
  navigation,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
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
                <View
                  style={EquipmentCannotBeSavedModalStyles.ImageGalleryView}>
                  <View style={EquipmentCannotBeSavedModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={
                        EquipmentCannotBeSavedModalStyles.ImageGallerytxt
                      }
                      text={Strings.ECANNOTBESAVED}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {Strings.ECONNOTBESAVEDDESC1}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {Strings.ECONNOTBESAVEDDESC2}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    {Strings.ECONNOTBESAVEDDESC3}
                  </Text>
                </View>

              <View style={styles.buttons}>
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
              </View>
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
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
});
