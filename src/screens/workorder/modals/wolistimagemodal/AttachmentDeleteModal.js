import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Pressable,
  Alert,
} from 'react-native';
// import CustomButton from '../../../../components/atoms/CustomButton';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {alignProps, attachDeleteProp, ModalPositions} from '../../../../utils/Values';
// import {scaleIconBox} from '../../../../utils/Values';
import {useFontSize} from '../../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {
  DeleteAttachmentFromDb,
  DeleteAttachmentLinkFromDb,
  DeleteAttachmentsRecordInTransactionList,
  DeleteAttachmnetById,
  getAttachmentId,
  getAttachmentReferenceTypeById,
} from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {useTabData} from '../../../../navigation/CreateTopTabContext/TabDataContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { isVideo } from '../../workorder/workOrderUtils/WorkOrderUtils';
import { deleteVideoAttachmentById } from '../../../../services/AttachmentServices';
import { notesTagsTypes } from '../../../../utils/constants';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import ShowMessageModal from '../../../workflow/WorkFlowModals/ShowMessageModal';
import { wo_list_image_test_ids } from '../../../../utils/AutomationTestId';
// import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const DELETE_DB_CALL_TIMEOUT_MS = 15000;
const withTimeout = (promise, label) => Promise.race([
  promise,
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`${label} timed out after ${DELETE_DB_CALL_TIMEOUT_MS}ms — the SQLite transaction callback never fired`)), DELETE_DB_CALL_TIMEOUT_MS)
  ),
]);

const AttachmentDeleteModal = ({
  deleteModal,
  AttachmentCloseModal,
  attachmentItem,
  TotalAttachmentsFilter,
  specificStepItem,
  deleteAttachment,
  attachType,
  contactProfileDelete,
  FromLibrary,
  isStepOriginView,
}) => {
  const [attachDeleteProgress, setAttachDeleteProgress] = React.useState(false);
    const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const orientation = HandleModeChange();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const iconSizeValue = 22;

  const attachmentsDelete = async () => {
    let showingMessage = false;
    try {
      setAttachDeleteProgress(true);

      const {
        id,
        attachment_id,
        reference_type,
        reference_id,
        file_type,
        attachment_name,
        file_name,
        filename,
        work_order_id
      } = attachmentItem || {};

      const attachId = id ?? attachment_id;
      const referenceType = reference_type;
      const referenceId = reference_id;
      const attachName = attachment_name ?? file_name ?? filename;

      // getWorkOrderAttachments (and every other per-screen attachment query) reports
      // reference_type/reference_id from the LINK that matched this screen's query, not
      // the attachment's own raw fields — so this correctly checks "is the link I'm
      // viewing this through the primary one," uniformly for every FromLibrary screen.
      // No special-casing by reference type: is_primary alone decides.
      const isPrimary = await withTimeout(
        getAttachmentReferenceTypeById(attachId, referenceType, referenceId),
        'getAttachmentReferenceTypeById'
      );
      // Step attachments must only be deletable from the workflow step page, never
      // from Library — check this directly instead of relying on is_primary alone,
      // since Library's copy now carries the attachment's TRUE reference_type.
      // `FromLibrary` is hardcoded true by every screen that renders this modal
      // (Library, CustLibrary, EquipmentLibrary, and the step's own attachment view),
      // so it can't distinguish "opened from Library" from "opened from the step
      // page" — only `isStepOriginView` (set solely by the step's own view) can.
      const isStepAttachment = referenceType === notesTagsTypes.work_order_step;
      const blockAsStepAttachment = isStepAttachment && !isStepOriginView;

      if (FromLibrary && (!isPrimary || blockAsStepAttachment)) {
        showingMessage = true;
        setMessageModalVisible(true);
        // Alert.alert("This file can only be deleted from its original location.");
        return;
      }

if(FromLibrary){
      let deletedAttachmentId = attachId;
      // -------- VIDEO ATTACHMENT --------
      if (isVideo(file_type)) {
        const vidResp = await deleteVideoAttachmentById(attachId);

        if (vidResp) {
          const dbDelResult = await withTimeout(
            DeleteAttachmentFromDb(attachId, referenceType, referenceId, attachName),
            'DeleteAttachmentFromDb'
          );
        }

        const [linkDel, transDel] = await withTimeout(
          Promise.all([
            DeleteAttachmentLinkFromDb(attachId),
            DeleteAttachmentsRecordInTransactionList(attachId),
          ]),
          'DeleteAttachmentLinkFromDb/DeleteAttachmentsRecordInTransactionList'
        );
      }
      // -------- NORMAL ATTACHMENT --------
      else {
        // For work order attachments, use the attachId directly since we already have it
        let attachmentDbId = attachId;
        if (!attachId) {
          let response = await getAttachmentId(
            referenceType,
            referenceId,
            attachName
          );

          // Fallback for work order attachments: if not found with current referenceId, try with work_order_id
          if (!response && referenceType === notesTagsTypes.work_order && work_order_id) {
            response = await getAttachmentId(
              referenceType,
              work_order_id,
              attachName
            );
          }

          attachmentDbId = MathTruncStringHandler(response?.id);
        } else {
          attachmentDbId = MathTruncStringHandler(attachId);
        }
        deletedAttachmentId = attachmentDbId;

        const uuidNo = await generateUuidGlobal();

        const apiResp = await DeleteAttachmnetById(isConnected, uuidNo, attachmentDbId);

        const dbDelResult = await withTimeout(
          DeleteAttachmentFromDb(attachmentDbId, referenceType, referenceId, attachName),
          'DeleteAttachmentFromDb'
        );
        const [linkDel, transDel] = await withTimeout(
          Promise.all([
            DeleteAttachmentLinkFromDb(attachmentDbId),
            DeleteAttachmentsRecordInTransactionList(attachmentDbId),
          ]),
          'DeleteAttachmentLinkFromDb/DeleteAttachmentsRecordInTransactionList'
        );
      }
      if (referenceType === notesTagsTypes.work_order_step || referenceType === notesTagsTypes.work_order) {
        const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
        getWoStatsBasedOnId(MathTruncStringHandler(work_order_id), { attachment: true });
        // Library.js's Gallery is derived from attachmentsById — without this, a delete
        // performed here never shows up (even on this same device) until the store is
        // repopulated some other way (app restart / full resync).
        useWorkOrderListStore.getState().removeAttachmentById(MathTruncStringHandler(deletedAttachmentId));
      } else if (referenceType === notesTagsTypes.estimate || referenceType === notesTagsTypes.estimate_workflow_step) {
        // Estimate Media tab (Library.js) merges the same store: drop the deleted file there too
        useWorkOrderListStore.getState().removeAttachmentById(MathTruncStringHandler(deletedAttachmentId));
      }

      // -------- COMMON CLEANUP --------
      if (specificStepItem == null) {
        await deleteAttachment(attachName, attachmentItem);
      }

      TotalAttachmentsFilter(attachName);
}
else {
    showingMessage = true;
        setMessageModalVisible(true);
        return;
}
} catch (error) {
      console.error('[DELETE] attachmentsDelete ERROR:', error);
    } finally {
      setAttachDeleteProgress(false);
       if (!showingMessage) {
      AttachmentCloseModal();
    }
    }
  };

  const handleImageDelete = () => {
    if (attachType === attachDeleteProp.contactProfile) {
      contactProfileDelete();
    } else {
      attachmentsDelete();
    }
  };


  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={deleteModal}>
        <Pressable
          testID={wo_list_image_test_ids.wo_image_delete_modal_backdrop}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_delete_modal_backdrop}
          onPress={AttachmentCloseModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
                <ModalHeader
                  title={attachType === attachDeleteProp.contactProfile ? Strings.REMOVE_ATTACHMENT : Strings.DELETE_ATTACHMENT}
                  radius={10}
                />

                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {attachType === attachDeleteProp.contactProfile ? Strings.REMOVEATTACH : Strings.DELETEATTACH}
                  </Text>
                  
                  {attachType === attachDeleteProp.contactProfile &&
                    attachmentItem && (
                     <View style={{
                      marginTop: 7,
                      alignItems: alignProps.ITEMSCENTER
                     }}>
                      <Image
                        source={{ uri: attachmentItem }}
                        style={ErrorModalStyles.ThumbView}
                      />
                     </View>
                    )
                  }
                </View>
                <View>
                  <DynamicButtonGroup style={ErrorModalStyles.buttonsRow}>
                    {/* <CustomButton
                      testID={wo_list_image_test_ids.wo_image_delete_modal_cancel}
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={AttachmentCloseModal}
                      imageUrl={require('../../../../assets/Images/AddMain.png')}
                      imageStyle={ErrorModalStyles.cancelimageStyle(scaleIconBox(20))}
                    />
                    <CustomButton
                      testID={wo_list_image_test_ids.wo_image_delete_modal_confirm}
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={
                        attachDeleteProgress
                          ? Strings.DELETING
                          : attachType === attachDeleteProp.contactProfile
                          ? Strings.REMOVE
                          : Strings.DELETION
                      }
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={handleImageDelete}
                      imageUrl={
                        attachDeleteProgress
                          ? null
                          : require('../../../../assets/Images/trash.png')
                      }
                      imageStyle={ErrorModalStyles.deleteimageStyle(scaleIconBox(20))}
                    /> */}
                    <DynamicButton
                      testID={wo_list_image_test_ids.wo_image_delete_modal_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={AttachmentCloseModal}
                      disabled={attachDeleteProgress}
                    />
                    <DynamicButton
                      testID={wo_list_image_test_ids.wo_image_delete_modal_confirm}
                      title={
                        attachDeleteProgress
                          ? Strings.DELETING
                          : attachType === attachDeleteProp.contactProfile
                          ? Strings.REMOVE
                          : Strings.DELETION
                      }
                      Icon={attachDeleteProgress ? null : DeleteIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={handleImageDelete}
                      disabled={attachDeleteProgress}
                    />
                  </DynamicButtonGroup>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        {messageModalVisible && <ShowMessageModal
                  handleMessageModal={()=>{setMessageModalVisible(false);AttachmentCloseModal();}}
                  messageModalVisible={messageModalVisible}
                  showMessage={'This file can only be deleted from its original location.'}
                  multipleActions={false}
                  primaryResponseButton={"Ok"}
                />}
      </Modal>
    </View>
  );
};

export default AttachmentDeleteModal;

const ErrorModalStyles = StyleSheet.create({
  deleteimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
  }),
  cancelimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
    transform: [{rotate: '45deg'}],
  }),
  ThumbView: { height: 65, width: 65, borderRadius: 35 },
  // The DynamicButtonGroup row: same vertical spacing as WorkFlowModalStyles.buttons,
  // inset like the message above it.
  buttonsRow: {
    marginTop: 4,
    marginBottom: 5,
    paddingHorizontal: 15,
  },
  header: {
    alignSelf: 'stretch',
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    // color: Colors.modalHeaderText,
  },
});
