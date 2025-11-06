import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
} from 'react-native';
import {increaseIconSize, ModalPositions} from '../../../utils/Values';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {ADDEQUIPMENT} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import AddIcon from '../../../assets/Images/plus.svg';
import EqipmentIcon from '../../../assets/Images/equipment.svg';

const AddEquipmentModal = ({
  HandleModalClose,
  addEquipmentModal,
  route,
  navigation,
  pageName,
  selectedWfId,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const orientation = HandleModeChange();

  const iconSizeValue = increaseIconSize(20, iconSize);
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      onDismiss={HandleModalClose}
      visible={addEquipmentModal}>
      <View style={WorkFlowModalStyles.modalfirst}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={HandleModalClose}
          activeOpacity={1}
        />

        <View style={WorkFlowModalStyles.centeredView}>
          <TouchableWithoutFeedback>
            <View style={WorkFlowModalStyles.AddEqptmodalView(orientation)}>
              <View
                style={[
                  styles.modalHeader,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  },
                ]}>
                <Text style={WorkFlowModalStyles.modalHeaderText(fontSize)}>
                  {Strings.ADD_EQUIPMENT_TITLE}
                </Text>

                <TouchableOpacity onPress={HandleModalClose}>
                  <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                </TouchableOpacity>
              </View>

              <View style={WorkFlowModalStyles.buttons}>
                <TouchableOpacity
                  style={WorkFlowModalStyles.customButtonEqpt(orientation)}
                  activeOpacity={0.7}
                  onPress={() => {
                    HandleModalClose() 
                    SubNavigation({
                      to: ADDEQUIPMENT,
                      navigation: navigation,
                      params: {
                        sono: route?.params?.sono,
                        jobStatus: route?.params?.jobStatus,
                        custNo: route?.params?.custNo,
                        customerName: route?.params?.customerName,
                        interfacenumber: route?.params?.interfacenumber,
                        customerDesc: route?.params?.customerDesc,
                        work_order_workflow_id: pageName === 'workorder' ? 0 : '',
                        workorder_step_id: 0,
                        pageName: 'workorder',
                        onPressing: Strings.CURRENT_EQUIPMENT,
                      },
                    })
                  }
                  }>
                  <Text style={WorkFlowModalStyles.buttonText3(fontSize)}>
                    {Strings.CURRENT_EQUIPMENT}
                  </Text>
                  <EqipmentIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{marginLeft: 4}}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={WorkFlowModalStyles.customButtonEqpt(orientation)}
                  activeOpacity={0.7}
                  onPress={() => {
                    HandleModalClose()
                    SubNavigation({
                      to: ADDEQUIPMENT,
                      navigation: navigation,
                      params: {
                        sono: route?.params?.sono,
                        jobStatus: route?.params?.jobStatus,
                        custNo: route?.params?.custNo,
                        customerName: route?.params?.customerName,
                        interfacenumber: route?.params?.interfacenumber,
                        customerDesc: route?.params?.customerDesc,
                        work_order_workflow_id: pageName === 'workorder' ? 0 : '',
                        workorder_step_id: 0,
                        pageName: 'workorder',
                        creation_type: 'Duplicate',
                        onPressing: Strings.CREATE_NEW,
                        // route: route,
                        // from_screen: route?.from_screen,
                      },
                    })
                  }
                  }>
                  <Text style={WorkFlowModalStyles.buttonText3(fontSize)}>
                    {Strings.CREATE_NEW}
                  </Text>
                  <AddIcon width={iconSizeValue} height={iconSizeValue} />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </View>
    </Modal>
  );
};

export default AddEquipmentModal;

const styles = StyleSheet.create({
  cancelimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
  }),
  modalHeader: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#f9f9f9',
    alignItems: 'center',
  },
});
