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
import {useFontSize} from '../../../components/FontSizeContext';

const DeleteWorkFlowModal = ({
  handleDeleteWorkFlowModal,
  handleDeleteWorkflowCloseModal,
  delobject,
  DeleteWorkFlowsFun,
}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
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
                  <Text style={WorkFlowModalStyles.deleteWoTxt(fontSize)}>
                    {Strings.DELETEDESC}
                  </Text>
                  <Text style={WorkFlowModalStyles.deleteWoTxtname(fontSize)}>
                    {delobject.workflow_name}
                    <Text style={{color: Colors.black}}> ?</Text>
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={DeleteWorkFlowsFun}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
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
