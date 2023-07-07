import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
} from 'react-native';
// import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
// import {deleteWorkFlowAsync} from '../../../services/WorkFlowService';
import { deleteTagAsync } from '../../../../services/WorkOrderService';

const DeleteTagModal = ({
  route,
  handleDeleteTagModal,
  handleDeleteTagCloseModal,
  tagname,
  tagupdate,
}) => {
    console.log(tagname,'name')
  //   const sono = route.params.sono;

    const DeleteTag = async () => {
        const tagId = tagname.id
      const res = await deleteTagAsync(tagId);
      console.log(res, 'response after deleting the workflow');
      if (res.success){
        Alert.alert('Deleted Successfully');
        handleDeleteTagModal();
        tagupdate(tagname);
      }

    };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteTagCloseModal}>
        <TouchableOpacity
          onPress={handleDeleteTagModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt}>
                    Are you sure you want to delete 
                  </Text>
                  <View>
                    <Text style={WorkFlowModalStyles.deletetagname}>
                      {tagname.name} 
                      <Text style={{color: 'black'}}> ?</Text>
                    </Text>
                  </View>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text="Delete"
                      textStyle={WorkFlowModalStyles.buttonText2}
                        onClick={DeleteTag}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text="Cancel"
                      textStyle={WorkFlowModalStyles.buttonText}
                      onClick={handleDeleteTagModal}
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

export default DeleteTagModal;
