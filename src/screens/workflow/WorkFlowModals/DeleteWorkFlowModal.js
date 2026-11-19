import React from 'react';
// import {
  // View,
  // Text,
  // Modal,
  // Pressable,
  // TouchableWithoutFeedback,
  // StyleSheet,
// } from 'react-native';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import Colors from '../../../utils/Colors';
import {ModalPositions} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
// import {theme} from '../../../theme';
import ModalHeader from '../../../components/molecules/ModalHeader';

const DeleteWorkFlowModal = ({
  handleDeleteWorkFlowModal,
  handleDeleteWorkflowCloseModal,
  delobject,
  DeleteWorkFlowsFun,
}) => {
  const {fontSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteWorkflowCloseModal}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_delete_wf_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_delete_wf_backdrop}
          onPress={handleDeleteWorkFlowModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelWfmodalView}>
                <ModalHeader
                  title={Strings.DELETE_WORKFLOW}
                  radius={10}
                />
                {/* <View style={styles.header}> */}
                {/*   <Text style={styles.headerText}> */}
                {/*     {Strings.DELETE_WORKFLOW} */}
                {/*   </Text> */}
                {/* </View> */}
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
                      testID={workflow_modal_test_ids.workflow_delete_wf_confirm}
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={DeleteWorkFlowsFun}
                    />
                    <CustomButton
                      testID={workflow_modal_test_ids.workflow_delete_wf_cancel}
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
        </Pressable>
      </Modal>
    </View>
  );
};

// Red header bar. The card (DelWfmodalView) has no padding, so the bar sits
// flush with its edges and only needs the card's top corner radius.
// const styles = StyleSheet.create({
  // header: {
    // alignSelf: 'stretch',
    // marginBottom: 8,
    // paddingHorizontal: 12,
    // paddingVertical: 8,
    // // backgroundColor: Colors.modalHeaderBg,
    // borderTopLeftRadius: 10,
    // borderTopRightRadius: 10,
  // },
  // headerText: {
    // fontSize: theme.fontSize.lg,
    // fontFamily: theme.fontFamily.bold,
    // // color: Colors.modalHeaderText,
  // },
// });

export default DeleteWorkFlowModal;
