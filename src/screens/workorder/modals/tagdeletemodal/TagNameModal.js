import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Pressable,
} from 'react-native';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  AttachmentDimensions,
  FlexProps,
  JustifyContentProps,
  ModalPositions,
} from '../../../../utils/Values';
import {ErrorMsgModalStyles} from '../../../workflow/WorkFlowModals/ErrorMsgModalStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import {wo_list_modal_test_ids} from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';
const ForwardImg = '../../../../assets/Images/close.png';

const TagNameModal = ({
  handleTagNameModal,
  handleTagNameCloseModal,
  tagfullname,
}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleTagNameCloseModal}>
        <Pressable
          testID={wo_list_modal_test_ids.tag_name_modal_backdrop}
          accessible={true}
          accessibilityLabel={wo_list_modal_test_ids.tag_name_modal_backdrop}
          onPress={handleTagNameModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.tagnamemodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View>
                  <ModalHeader
                    title={Strings.TAGINFO}
                    onClose={handleTagNameModal}
                    closeTestID={wo_list_modal_test_ids.tag_name_modal_close}
                    closeIcon={
                      <View style={styles.closeimgView}>
                        <Image
                          source={require(ForwardImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={ErrorMsgModalStyles.TAG(iconSize)}
                        />
                      </View>
                    }
                    radius={10}
                  />
                  {/* <View style={styles.container}> */}
                  {/* <View style={[styles.container, styles.header]}> */}
                    {/* <Text style={styles.taginfoTxt(fontSize)}> */}
                    {/* <Text style={[styles.taginfoTxt(fontSize), styles.headerText]}> */}
                      {/* {Strings.TAGINFO} */}
                    {/* </Text> */}
                    {/* <Pressable */}
                      {/* testID={wo_list_modal_test_ids.tag_name_modal_close} */}
                      {/* accessible={true} */}
                      {/* accessibilityLabel={wo_list_modal_test_ids.tag_name_modal_close} */}
                      {/* onPress={handleTagNameModal}> */}
                      {/* <View style={styles.closeimgView}> */}
                        {/* <Image */}
                          {/* source={require(ForwardImg)} */}
                          {/* resizeMode={AttachmentDimensions.RESIZEMODE} */}
                          {/* style={ErrorMsgModalStyles.TAG(iconSize)} */}
                        {/* /> */}
                      {/* </View> */}
                    {/* </Pressable> */}
                  {/* </View> */}
                  <Text style={styles.tagFullName(fontSize)}>
                    Name : {tagfullname.name}
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      testID={wo_list_modal_test_ids.tag_name_modal_cancel_button}
                      onClick={handleTagNameModal}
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

export default TagNameModal;
const styles = StyleSheet.create({
  container: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  // Red header bar. The card (WorkFlowModalStyles.DelTAGmodalView) has no
  // padding, so the row already runs edge to edge.
  header: {
    alignItems: 'center',
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  taginfoTxt: fontSize => ({
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    paddingHorizontal: 19,
    flexShrink: 1,
  }),
  tagFullName: fontSize => ({
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    paddingHorizontal: 19,
    marginTop: 10,
  }),
  closeimgView: {marginRight: 14, marginTop: 5},
  closeimgStyle: {height: 17, width: 16},
});
