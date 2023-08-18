import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {updateWorkFlowAsync} from '../../../services/WorkFlowService';

const CompleteWoModal = ({
  handleCompleteWoModal,
  handleWoCloseModal,
  completeData,
}) => {
  console.log(completeData, 'line16');

  // const UpdateWorkFlows = React.useCallback(async () => {

  //   const requestBody = {
  //     note: discription,
  //     title: title,
  //     technician: user,
  //   };
  //   const res = await updateWorkFlowAsync(sono);
  //   // setworkflows(res?.data?.workorder_workflow);
  //   // setLoading(false);
  // }, [sono]);

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleWoCloseModal}>
        <TouchableOpacity
          onPress={handleCompleteWoModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.pswdmodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertext}
                    text={Strings.UPDATEWOSTATUS}
                  />
                  <TouchableOpacity onPress={handleCompleteWoModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImg}
                    />
                  </TouchableOpacity>
                </View>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.completeWoTxt}>
                    {Strings.PLEASECOMPLETEREMAINGWO}
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.OPEN}
                      textStyle={WorkFlowModalStyles.buttonText2}
                      onClick={handleCompleteWoModal}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.REQUIRED}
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

export default CompleteWoModal;
