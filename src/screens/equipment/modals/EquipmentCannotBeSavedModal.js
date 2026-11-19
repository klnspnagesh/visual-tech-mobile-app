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
} from '../../../utils/Values';
// import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
// import Colors from '../../../utils/Colors';


import BlackIcon from '../../../assets/Images/EditPencil.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import {equipment_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const EquipmentCannotBeSavedModal = ({
  isVisible,
  onClose,
  equipObj,
  setEquipObj,
  route,
  navigation,
}) => {
  const {fontSize} = useFontSize();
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
                {/* <View
                  style={EquipmentCannotBeSavedModalStyles.ImageGalleryView}> */}
                <ModalHeader
                  title={Strings.ECANNOTBESAVED}
                  inset={{top: 10, horizontal: 0}}
                  radius={8}
                />
                {/* <View */}
                {/*   style={[ */}
                {/*     EquipmentCannotBeSavedModalStyles.ImageGalleryView, */}
                {/*     styles.header, */}
                {/*   ]}> */}
                {/*   <View style={EquipmentCannotBeSavedModalStyles.fisrtView}> */}
                {/*     <CustomText */}
                {/*       // txtStyle={ */}
                {/*       //   EquipmentCannotBeSavedModalStyles.ImageGallerytxt */}
                {/*       // } */}
                {/*       txtStyle={[ */}
                {/*         EquipmentCannotBeSavedModalStyles.ImageGallerytxt, */}
                {/*         styles.headerText, */}
                {/*       ]} */}
                {/*       text={Strings.ECANNOTBESAVED} */}
                {/*     /> */}
                {/*   </View> */}
                {/* </View> */}

                <View>
                  <Text
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {Strings.ECONNOTBESAVEDDESC1}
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
  // Red header bar, pulled up over the card's paddingVertical 10 (modalView)
  // so it runs edge to edge; the card has no horizontal padding.
  header: {
    marginTop: -10,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    flexWrap: 'wrap',
    rowGap: 8,
    marginTop: 10,
  },
});
