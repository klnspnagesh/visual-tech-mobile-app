import React from 'react';
// import {
  // View,
  // Text,
  // Modal,
  // ScrollView,
  // StyleSheet,
// } from 'react-native';
import {
  View,
  Text,
  Modal,
  ScrollView,
} from 'react-native';
// import {theme} from '../../../../theme';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {
  deleteTagAsync,
  deleteTagByIdLocal,
  deleteTagOffline,
} from '../../../../services/WorkOrderService';
import Colors from '../../../../utils/Colors';
import {
  ModalPositions,
} from '../../../../utils/Values';
import {useFontSize} from '../../../../components/FontSizeContext';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {Varaitions, WINDOWHEIGHT} from '../../../../utils/constants';

import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DynamicButton from '../../../../components/DynamicButton';
import {wo_list_modal_test_ids} from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const DeleteTagModal = ({
  handleDeleteTagModal,
  handleDeleteTagCloseModal,
  tagname,
  tagupdate,
  onHandleTagDeletePush,
  action,
}) => {
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const iconSizeValue = 22;

  const orientation = HandleModeChange();
  const DeleteTag = async () => {
    const tagId = tagname?.id ? tagname?.id : tagname?.tag_id;
    const uuidNo = await generateUuidGlobal();
    const res = await deleteTagAsync(tagId, isConnected, tagname, uuidNo);
    await deleteTagOffline(tagId);

    if (res.success && action === 'workflow') {
      await handleDeleteTagModal();
      await onHandleTagDeletePush(tagId, tagname?.workorder_workflow_id ?? tagname?.referenceId);
      // await tagupdate(tagname);
      await deleteTagByIdLocal(tagId);
    } else {
      handleDeleteTagModal();
      tagupdate(tagname);
      deleteTagByIdLocal(tagId);
    }
  };


  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteTagCloseModal}>
        <View style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              {/* <View style={styles.header}> */}
                {/* <Text style={styles.headerText}>{Strings.DELETE_TAG}</Text> */}
              {/* </View> */}
              <ModalHeader title={Strings.DELETE_TAG} radius={10} />
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC1}
                  </Text>
                  <View>
                    <ScrollView
                      nestedScrollEnabled={true}
                      style={{
                        maxHeight:
                          orientation === Varaitions.LANDSCAPE ? '80%' : WINDOWHEIGHT*80/100,
                      }}>
                      <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                        {tagname?.name ? tagname?.name : tagname?.tag_data}
                        <Text style={{color: Colors.black}}> ?</Text>
                      </Text>
                    </ScrollView>

                    <View style={WorkFlowModalStyles.buttons}>
                      <DynamicButton
                        testID={wo_list_modal_test_ids.delete_tag_modal_cancel_button}
                        title={Strings.CANCEL}
                        Icon={CloseMainIcon}
                        btnSizeValue={iconSizeValue}
                        onPress={handleDeleteTagModal}
                      />
                      <DynamicButton
                        testID={wo_list_modal_test_ids.delete_tag_modal_delete_button}
                        title={Strings.DELETE}
                        Icon={DeleteIcon}
                        btnSizeValue={iconSizeValue}
                        onPress={DeleteTag}
                       />
                    </View>
                  </View>
                </View>
                <View></View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Red header bar on the outer card (pswdmodalView: no padding, radius 10), so
// it spans the full card rather than the 94%-wide inner DelTAGmodalView.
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

export default DeleteTagModal;
