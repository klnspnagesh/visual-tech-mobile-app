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
import {
  IconNames,
  ModalPositions,
  IconSizes,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {Image} from 'react-native';
import EquipmentLibraryStyles from '../library/EquipmentLibraryStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {TOP_TABS_NAVIGATION, WORK_FLOW} from '../../../utils/constants';

const EquipmentCannotBeSavedModal = ({
  isVisible,
  onClose,
  equipObj,
  setEquipObj,
  createEquipFun,
  route,
  navigation,
}) => {
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();

  const handleDiscard = () => {
    setEquipObj(equipObj);
    onClose();
    console.log(route?.params, 'route?.params?.pageName', equipObj);
    if (route?.params?.type === 'Edit') {
      SubNavigation({
        to: Strings.TOP_EQUIP_TABS_NAVIGATION,
        screen: Strings.EQUIPMENT_INFO,
        navigation: navigation,
        params: {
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
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity
          style={EquipmentCannotBeSavedModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View
                style={EquipmentCannotBeSavedModalStyles.modalViewfornewDesign(
                  orientation,
                )}>
                <View
                  style={EquipmentCannotBeSavedModalStyles.ImageGalleryView}>
                  <View>
                    <CustomText
                      txtStyle={EquipmentCannotBeSavedModalStyles.ImageGallerytxt(
                        fontSize,
                      )}
                      text={'Discard Changes'}
                    />
                  </View>
                  <View>
                    <TouchableOpacity onPress={onClose}>
                      <Image
                        source={require('../../../assets/Images/Overlay_Close.png')}
                        // source={require('../../../assets/Images/Ovrelay_Close.png')}
                        style={{height: 25, width: 25}}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* <View>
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
                </View> */}

                <View styl={{height: '30%'}}>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    Changes have not been saved.Would you like to
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={EquipmentCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    continue?
                  </Text>
                </View>
                <View styl={{height: '40%'}}>
                  <View style={EquipmentCannotBeSavedModalStyles.iconTop}>
                    <View style={EquipmentCannotBeSavedModalStyles.button1}>
                      <TouchableOpacity
                        onPress={onClose}
                        //for save Equipment use below code
                        // onPress={() => {
                        //   const {user, sono, work_order_workflow_id} =
                        //     route?.params;
                        //   setEquipObj(currentEquipObj => {
                        //     // Assuming createEquipFun is a function defined somewhere else
                        //     createEquipFun(
                        //       currentEquipObj,
                        //       user,
                        //       sono,
                        //       work_order_workflow_id,
                        //     );
                        //     onClose(!isVisible);
                        //     // onCloseAlert(!isVisible);
                        //     // Assuming you need to return the updated object or state
                        //     return currentEquipObj; // or whatever your updated object should be
                        //   });
                        // }}
                      >
                        <View
                          style={
                            EquipmentCannotBeSavedModalStyles.buttonReturn
                          }>
                          <Text
                            style={EquipmentCannotBeSavedModalStyles.buttonReturnText(
                              fontSize,
                            )}>
                            {/* {'Save Equipment'} */}
                            Cancel
                          </Text>
                          <Icon
                            name={IconNames.CLOSE}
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
                            style={EquipmentCannotBeSavedModalStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {Strings.DISCARD}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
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
