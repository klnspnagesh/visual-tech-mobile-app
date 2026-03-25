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
import CustomButton from '../../../components/atoms/CustomButton';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';
import PropTypes from 'prop-types';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';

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
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={eqpDeletemodalVisible}>
        <Pressable
          onPress={HandleModalClose}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.eqptdel(orientation)}>
              <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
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
                  <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => HandleModalClose()}
                      imageUrl={require('../../../assets/Images/AddMain.png')}
                      imageStyle={ErrorModalStyles.cancelimageStyle(20)}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={equipDeleteProgress === true ? Strings.REMOVE1 : Strings.REMOVE}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={HandleEquipdelete}
                      imageUrl={
                        equipDeleteProgress ? null : require('../../../assets/Images/trash.png')
                      }
                      imageStyle={ErrorModalStyles.deleteimageStyle(20)}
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
