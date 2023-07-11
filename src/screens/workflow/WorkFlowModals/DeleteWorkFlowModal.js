import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
} from 'react-native';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {deleteWorkFlowAsync} from '../../../services/WorkFlowService';
import Colors from '../../../utils/Colors';
import {ModalPositions} from '../../../utils/Values';

const DeleteWorkFlowModal = ({
  route,
  handleDeleteWorkFlowModal,
  handleDeleteWorkflowCloseModal,
  workflow,
  workflowname,
}) => {
  const sono = route.params.sono;

  const DeleteWorkFlows = async () => {
    const res = await deleteWorkFlowAsync(sono, workflow);
    if (res.success === true) {
      Alert.alert(Strings.DELETESUCCESS);
      handleDeleteWorkFlowModal();
    }
  };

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
                    {workflowname}
                    <Text style={{color: Colors.black}}> ?</Text>
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2}
                      onClick={DeleteWorkFlows}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText}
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
