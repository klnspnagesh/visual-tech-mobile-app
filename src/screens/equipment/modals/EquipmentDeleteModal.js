import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';
import {ModalPositions} from '../../../utils/Values';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';
import PropTypes from 'prop-types';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import DynamicButton from '../../../components/DynamicButton';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import {equipment_test_ids} from '../../../utils/AutomationTestId';
import {theme} from '../../../theme';
import ModalHeader from '../../../components/molecules/ModalHeader';

const EquipmentDeleteModal = ({
  eqpDeletemodalVisible,
  HandleModalClose,
  HandleEquipdelete,
  DeleteItem,
  equipDeleteProgress,
  handleMessageModal,
  messageModalVisible,
  showMessage,
  type,
  closeModal,
}) => {
  const {fontSize} = useFontSize();
  const orientation = HandleModeChange();
  const iconSizeValue = 24;
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={eqpDeletemodalVisible}>
        <Pressable
          testID={equipment_test_ids.equipment_delete_modal_backdrop}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_delete_modal_backdrop}
          onPress={HandleModalClose}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.eqptdel(orientation)}>
              <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
                {/* <View style={ErrorModalStyles.header}> */}
                  {/* <Text style={ErrorModalStyles.headerText}> */}
                    {/* {Strings.REMOVE_EQUIPMENT} */}
                  {/* </Text> */}
                {/* </View> */}
                <ModalHeader title={Strings.REMOVE_EQUIPMENT} radius={10} />
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC}
                  </Text>
                  <View>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Equipment Type: {DeleteItem?.equipment_type}
                    </Text>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Model: {DeleteItem?.model_number}
                    </Text>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Serial: {DeleteItem?.serial_number}
                      <Text style={{color: Colors.black}}> ?</Text>
                    </Text>
                  </View>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <DynamicButton
                      testID={equipment_test_ids.equipment_delete_modal_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseRoundIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={() => HandleModalClose()}
                    />
                    <DynamicButton
                      testID={equipment_test_ids.equipment_delete_modal_remove}
                      title={equipDeleteProgress === true ? Strings.REMOVE1 : Strings.REMOVE}
                      Icon={equipDeleteProgress ? null : DeleteIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={HandleEquipdelete}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        <ShowMessageModal
          handleMessageModal={handleMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          type={type}
          closeModal={closeModal}
          multipleActions={true}
          primaryResponseButton={Strings.REMOVE}
          primaryButtonImageUrl={require('../../../assets/Images/trash.png')}
          secondaryButtonIcon={CloseRoundIcon}
          secondaryResponseButton={Strings.BTNNEGITIVE}
        />
      </Modal>
    </View>
  );
};

export default EquipmentDeleteModal;

const ErrorModalStyles = StyleSheet.create({
  // Red header bar across the top of the card (DelEqptmodalView has no
  // padding, so no negative margins are needed).
  header: {
    alignSelf: 'stretch',
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    // color: Colors.modalHeaderText,
  },
  deleteimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
  }),
  cancelimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
    transform: [{rotate: '45deg'}],
  }),
});

EquipmentDeleteModal.propTypes = {
  eqpDeletemodalVisible: PropTypes.bool,
  HandleModalClose: PropTypes.func,
  HandleEquipdelete: PropTypes.func,
  DeleteItem: PropTypes.shape({
    equipment_type: PropTypes.string,
    model_number: PropTypes.string,
    serial_number: PropTypes.string,
  }),
  equipDeleteProgress: PropTypes.bool,
};
