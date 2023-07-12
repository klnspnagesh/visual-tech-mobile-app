import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import Colors from '../../../utils/Colors';
import {ModalPositions} from '../../../utils/Values';

const DeleteWorkFlowModal = ({
  route,
  handleDeleteWorkFlowModal,
  handleDeleteWorkflowCloseModal,
  workflow,
  workflowname,
  delobject,
  DeleteWorkFlowsFun,
}) => {
  console.log(delobject, 'obj');
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteWorkflowCloseModal}>
        <TouchableOpacity
          onPress={handleDeleteWorkFlowModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelWfmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deleteWoTxt}>
                    {Strings.DELETEDESC}
                  </Text>
                  <Text style={WorkFlowModalStyles.deleteWoTxtname}>
                    {delobject.workflow_name}
                    <Text style={{color: Colors.black}}> ?</Text>
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2}
                      onClick={DeleteWorkFlowsFun}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText}
                      onClick={handleDeleteWorkFlowModal}
                    />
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

export default DeleteWorkFlowModal;
