import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {EquipmentCannotBeSavedModalStyles} from './EquipmentCannotBeSavedModalStyles';
import {
  ModalPositions,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  FontsValues,
  LettersSpacing,
  FontsFamily,
  FlexProps,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {SubNavigation} from '../../../navigation/SubNavigation';
import CustomButton from '../../../components/atoms/CustomButton';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {Image} from 'react-native';

import BlackIcon from '../../../assets/Images/EditPencil.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';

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
    // if (equipObj?.equipmentAdditionalField) {
    //   transformedData = {
    //     ...equipObj,
    //     ...equipObj.equipmentAdditionalField.reduce((acc, field, index) => {
    //       acc[field?.master_field] = field.value;
    //       return acc;
    //     }, {}),
    //   };
    // }
    setEquipObj(equipObj);
    onClose();

    if (route?.params?.type === 'Edit' && screen !== 'Duplicate_Equipment') {
      SubNavigation({
        to: Strings.TOP_EQUIP_TABS_NAVIGATION,
        screen: Strings.EQUIPMENT_INFO,
        navigation: navigation,
        params: {
          custNo: route?.params?.custNo,
          equipmentName: equipObj?.equipment_type,
          equipmentId: equipObj?.equipment_id,
          id: equipObj?.id,
          route: route,
          equipObj: equipObj,
          editable: false,
          sono: route?.params?.sono,
          pageName: route?.params?.pageName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          jobStatus: route?.params?.jobStatus
            ? route?.params?.jobStatus
            : route?.params?.status,
          custName: route?.params?.custName
            ? route?.params?.custName
            : route.params.customerName,
          route: route?.params,
          from_screen: route?.params?.from_screen,
        },
      });
    } else {
      navigation.goBack();
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity
          style={EquipmentCannotBeSavedModalStyles.mainView}
          onPress={onClose}>
          <View>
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
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={onClose}>
                    <Text style={styles.buttonText2(fontSize)}>
                      Continue Editing
                    </Text>
                    <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                  </TouchableOpacity>
                  {/* 
                  <CustomButton
                    btnStyle={styles.saveButton}
                    text={Strings.DISCARD}
                    textStyle={styles.buttonText(fontSize)}
                    onClick={handleDiscard}
                    imageUrl={require('../../../assets/Images/saveLarge.png')}
                    imageStyle={{
                      height: 18,
                      width: 18,
                      marginLeft: 1,
                    }}
                  /> */}

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleDiscard}>
                    <Text style={styles.buttonText(fontSize)}>
                      {Strings.DISCARD}
                    </Text>
                    <CloseMainIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default EquipmentCannotBeSavedModal;

const styles = StyleSheet.create({
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  cancelButton: {
    width: '45%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  }),
  buttonText3: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
});
