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
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {alignProps, attachDeleteProp, ModalPositions} from '../../../../utils/Values';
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
import { getImageUri, isVideo } from '../../workorder/workOrderUtils/WorkOrderUtils';
import { deleteVideoAttachmentById } from '../../../../services/AttachmentServices';
import { notesTagsTypes } from '../../../../utils/constants';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import ShowMessageModal from '../../../workflow/WorkFlowModals/ShowMessageModal';
import { wo_list_image_test_ids } from '../../../../utils/AutomationTestId';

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
}) => {
  const [attachDeleteProgress, setAttachDeleteProgress] = React.useState(false);
    const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const orientation = HandleModeChange();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();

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

      console.log('[AttachmentDelete] Starting delete:', {
        attachId,
        referenceType,
        referenceId,
        attachName,
        FromLibrary,
        work_order_id,
      });

      // For Library (work order attachments), skip isPrimary check — Library is the original location
      if(FromLibrary && referenceType === notesTagsTypes.work_order){
        console.log('[AttachmentDelete] Work order attachment from Library - allowing delete');
      } else {
        const isPrimary = await getAttachmentReferenceTypeById(attachId, referenceType, referenceId);
        console.log('[AttachmentDelete] isPrimary result:', isPrimary);

        if(FromLibrary){
          if (!isPrimary) {
              console.log('[AttachmentDelete] isPrimary is false, showing message modal');
              showingMessage = true;
              setMessageModalVisible(true);
              // Alert.alert("This file can only be deleted from its original location.");
              return;
            }
        }
      }

if(FromLibrary){
      // -------- VIDEO ATTACHMENT --------
      if (isVideo(file_type)) {
        const vidResp = await deleteVideoAttachmentById(attachId);

        if (vidResp) {
          const dbDelResult = await DeleteAttachmentFromDb(
            attachId,
            referenceType,
            referenceId,
            attachName
          );
        }

        const [linkDel, transDel] = await Promise.all([
          DeleteAttachmentLinkFromDb(attachId),
          DeleteAttachmentsRecordInTransactionList(attachId),
        ]);
      }
      // -------- NORMAL ATTACHMENT --------
      else {
        // For work order attachments, use the attachId directly since we already have it
        let attachmentDbId = attachId;
        if (!attachId) {
          console.log('[AttachmentDelete] No attachId provided, falling back to query');
          let response = await getAttachmentId(
            referenceType,
            referenceId,
            attachName
          );

          // Fallback for work order attachments: if not found with current referenceId, try with work_order_id
          if (!response && referenceType === notesTagsTypes.work_order && work_order_id) {
            console.log('[AttachmentDelete] getAttachmentId failed with referenceId, trying with work_order_id:', work_order_id);
            response = await getAttachmentId(
              referenceType,
              work_order_id,
              attachName
            );
          }

          attachmentDbId = MathTruncStringHandler(response?.id);
          console.log('[AttachmentDelete] getAttachmentId result:', { attachmentDbId, response });
        } else {
          attachmentDbId = MathTruncStringHandler(attachId);
          console.log('[AttachmentDelete] Using provided attachId:', attachmentDbId);
        }

        const uuidNo = await generateUuidGlobal();

        const apiResp = await DeleteAttachmnetById(isConnected, uuidNo, attachmentDbId);

        const dbDelResult = await DeleteAttachmentFromDb(
          attachmentDbId,
          referenceType,
          referenceId,
          attachName
        );
        const [linkDel, transDel] = await Promise.all([
          DeleteAttachmentLinkFromDb(attachmentDbId),
          DeleteAttachmentsRecordInTransactionList(attachmentDbId),
        ]);
      }
      if (referenceType === notesTagsTypes.work_order_step || referenceType === notesTagsTypes.work_order) {
        const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
        getWoStatsBasedOnId(MathTruncStringHandler(work_order_id), { attachment: true });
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
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {attachType === attachDeleteProp.contactProfile ? Strings.REMOVEATTACH : Strings.DELETEATTACH}
                  </Text>
                  {/* <View>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      <Text style={{color: Colors.black}}>
                        Attachment Id :{' '}
                        {attachmentItem?.id
                          ? attachmentItem?.id
                          : attachmentItem?.attachment_id}{' '}
                        ?
                      </Text>
                    </Text>
                  </View> */}
                  {attachType === attachDeleteProp.contactProfile &&
                    attachmentItem && (
                     <View style={{
                      marginTop: 7,
                      alignItems: alignProps.ITEMSCENTER
                     }}>
                      <Image
                        source={{ uri: getImageUri(attachmentItem) }}
                        style={ErrorModalStyles.ThumbView}
                      />
                     </View>
                    )
                  }
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={AttachmentCloseModal}
                      imageUrl={require('../../../../assets/Images/AddMain.png')}
                      imageStyle={ErrorModalStyles.cancelimageStyle(20)}
                    />
                    <CustomButton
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
                      imageStyle={ErrorModalStyles.deleteimageStyle(20)}
                    />
                  </View>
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
});
