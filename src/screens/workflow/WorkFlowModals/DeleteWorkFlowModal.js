import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
} from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {deleteWorkFlowAsync} from '../../../services/WorkFlowService';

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
    console.log(res, 'response after deleting the workflow');
    if (res.success){
      Alert.alert('Deleted Successfully');
      handleDeleteWorkFlowModal();
    }

  };

  return (
    <View>
      <Modal
        animationType="fade"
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
                    Are you sure you want to delete the
                  </Text>
                  <Text style={WorkFlowModalStyles.deleteWoTxtname}>
                    {workflowname}
                    <Text style={{color: 'black'}}>{' '}?</Text>
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text="Delete"
                      textStyle={WorkFlowModalStyles.buttonText2}
                      onClick={DeleteWorkFlows}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text="Cancel"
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
