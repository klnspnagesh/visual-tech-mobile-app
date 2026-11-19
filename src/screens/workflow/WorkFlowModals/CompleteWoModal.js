import React from 'react';
// import {
  // View,
  // Text,
  // Modal,
  // Pressable,
  // TouchableWithoutFeedback,
  // Image,
  // StyleSheet,
// } from 'react-native';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
// import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
// import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import ModalHeader from '../../../components/molecules/ModalHeader';

const CompleteWoModal = ({handleCompleteWoModal, handleWoCloseModal}) => {
  const {fontSize, iconSize} = useFontSize();
  const orientation = HandleModeChange();

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleWoCloseModal}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_complete_wo_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_complete_wo_backdrop}
          onPress={handleCompleteWoModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              {/* <View style={WorkFlowModalStyles.pswdmodalView}> */}
              {/* pswdmodalView is a function of orientation; passed uncalled
                  it applied no style, so the card had no white background. */}
              <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
                <ModalHeader
                  title={Strings.UPDATEWOSTATUS}
                  onClose={handleCompleteWoModal}
                  closeTestID={workflow_modal_test_ids.workflow_complete_wo_close}
                  closeIcon={
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImg(iconSize)}
                    />
                  }
                  radius={10}
                />
                {/* <View style={WorkFlowModalStyles.txtView}> */}
                {/* <View style={[WorkFlowModalStyles.txtView, styles.header]}> */}
                  {/* <CustomText */}
                    {/* // txtStyle={WorkFlowModalStyles.headertext(fontSize)} */}
                    {/* txtStyle={[ */}
                      {/* WorkFlowModalStyles.headertext(fontSize), */}
                      {/* styles.headerText, */}
                    {/* ]} */}
                    {/* text={Strings.UPDATEWOSTATUS} */}
                  {/* /> */}
                  {/* <Pressable */}
                    {/* testID={workflow_modal_test_ids.workflow_complete_wo_close} */}
                    {/* accessible={true} */}
                    {/* accessibilityLabel={workflow_modal_test_ids.workflow_complete_wo_close} */}
                    {/* onPress={handleCompleteWoModal}> */}
                    {/* <Image */}
                      {/* source={require('../../../assets/Images/close.png')} */}
                      {/* style={WorkFlowModalStyles.closeImg(iconSize)} */}
                    {/* /> */}
                  {/* </Pressable> */}
                {/* </View> */}
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.completeWoTxt(fontSize)}>
                    {Strings.PLEASECOMPLETEREMAINGWO}
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      testID={workflow_modal_test_ids.workflow_complete_wo_open}
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.OPEN}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={handleCompleteWoModal}
                    />
                    <CustomButton
                      testID={workflow_modal_test_ids.workflow_complete_wo_required}
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.REQUIRED}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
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

// Red header bar. The card (pswdmodalView) has no padding, so the row only
// needs to drop the shared txtView's 95% width to run edge to edge.
// const styles = StyleSheet.create({
  // header: {
    // width: 'auto',
    // alignSelf: 'stretch',
    // paddingBottom: 8,
    // marginBottom: 6,
    // // backgroundColor: Colors.modalHeaderBg,
    // borderTopLeftRadius: 10,
    // borderTopRightRadius: 10,
  // },
  // headerText: {
    // // color: Colors.modalHeaderText,
  // },
// });

export default CompleteWoModal;
