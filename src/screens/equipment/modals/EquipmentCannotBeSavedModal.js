import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {EquipmentCannotBeSavedModalStyles} from './EquipmentCannotBeSavedModalStyles';
import {IconNames, ModalPositions, IconSizes} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {SubNavigation} from '../../../navigation/SubNavigation';

const EquipmentCannotBeSavedModal = ({
  isVisible,
  onClose,
  onCloseAlert,
  equipObj,
  setEquipObj,
  createEquipFun,
  route,
  navigation,
}) => {
  console.log(equipObj, 'navigationnavigation');
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();

  const handleDiscard = () => {
    let transformedData = {};
    if (equipObj?.equipmentAdditionalField) {
      transformedData = {
        ...equipObj,
        ...equipObj.equipmentAdditionalField.reduce((acc, field, index) => {
          acc[`extra_field_${index + 1}`] = field.value;
          return acc;
        }, {}),
      };

      // delete transformedData.equipmentAdditionalField;

      console.log(transformedData, 'transformedData');
    }
    setEquipObj(equipObj);
    onClose();

    if (route?.params?.type === 'Edit') {
      // navigation.pop(1);
      SubNavigation({
        to: Strings.TOP_EQUIP_TABS_NAVIGATION,
        screen: Strings.EQUIPMENT_INFO,
        navigation: navigation,
        params: {
          equipmentName: equipObj?.equipment_type,
          equipmentId: equipObj?.equipment_id,
          id: equipObj?.id,
          route: route,
          equipObj: equipObj?.equipmentAdditionalField
            ? transformedData
            : equipObj,
          editable: false,
          sono: route?.params?.sono,
          pageName: route?.params?.pageName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          // mBoardProps,
          jobStatus: route?.params?.jobStatus
            ? route?.params?.jobStatus
            : route?.params?.status,
          custName: route?.params?.custName
            ? route?.params?.custName
            : route.params.customerName,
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
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle}>
                    {Strings.ECONNOTBESAVEDDESC1}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle2}>
                    {Strings.ECONNOTBESAVEDDESC2}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle3}>
                    {Strings.ECONNOTBESAVEDDESC3}
                  </Text>
                </View>
                <View>
                  <View style={EquipmentCannotBeSavedModalStyles.iconTop}>
                    <View style={EquipmentCannotBeSavedModalStyles.button1}>
                      {/* <TouchableOpacity
                        onPress={() => {
                          const {user, sono, work_order_workflow_id} =
                            route?.params;
                          setEquipObj(currentEquipObj => {
                            // Assuming createEquipFun is a function defined somewhere else
                            createEquipFun(
                              currentEquipObj,
                              user,
                              sono,
                              work_order_workflow_id,
                            );
                            onClose(!isVisible);
                            // onCloseAlert(!isVisible);
                            // Assuming you need to return the updated object or state
                            return currentEquipObj; // or whatever your updated object should be
                          });
                        }}> */}
                      <TouchableOpacity onPress={onClose}>
                        <View
                          style={
                            EquipmentCannotBeSavedModalStyles.buttonReturn
                          }>
                          <Text
                            style={
                              EquipmentCannotBeSavedModalStyles.buttonReturnText
                            }>
                            {'Continue Editing'}
                          </Text>
                          <Icon
                            name={IconNames.PENCIL}
                            size={IconSizes.VERYSMALL}
                            style={EquipmentCannotBeSavedModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={handleDiscard}>
                        <View
                          style={
                            EquipmentCannotBeSavedModalStyles.buttonDiscard
                          }>
                          <Text
                            style={
                              EquipmentCannotBeSavedModalStyles.buttonDiscardText
                            }>
                            {Strings.DISCARD}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={IconSizes.VERYSMALL}
                            style={EquipmentCannotBeSavedModalStyles.icon2}
                          />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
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
