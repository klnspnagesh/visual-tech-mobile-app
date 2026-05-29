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

      console.log('[DELETE] attachmentsDelete START', { attachId, referenceType, referenceId, attachName, file_type, work_order_id, isConnected, FromLibrary });

      const isPrimary = await getAttachmentReferenceTypeById(attachId, referenceType, referenceId);
      console.log('[DELETE] isPrimary check:', isPrimary);

if(FromLibrary){
    if (!isPrimary) {
        showingMessage = true;
        setMessageModalVisible(true);
        // Alert.alert("This file can only be deleted from its original location.");
        return;
      }
      // -------- VIDEO ATTACHMENT --------
      if (isVideo(file_type)) {
        console.log('[DELETE] Video path - calling deleteVideoAttachmentById', attachId);
        const vidResp = await deleteVideoAttachmentById(attachId);
        console.log('[DELETE] deleteVideoAttachmentById response:', vidResp);

        if (vidResp) {
          const dbDelResult = await DeleteAttachmentFromDb(
            attachId,
            referenceType,
            referenceId,
            attachName
          );
          console.log('[DELETE] DeleteAttachmentFromDb (video) result:', dbDelResult);
        }

        const [linkDel, transDel] = await Promise.all([
          DeleteAttachmentLinkFromDb(attachId),
          DeleteAttachmentsRecordInTransactionList(attachId),
        ]);
        console.log('[DELETE] DeleteAttachmentLinkFromDb (video):', linkDel, '| DeleteAttachmentsRecordInTransactionList:', transDel);
      }
      // -------- NORMAL ATTACHMENT --------
      else {
        const response = await getAttachmentId(
          referenceType,
          referenceId,
          attachName
        );
        console.log('[DELETE] getAttachmentId response:', response);

        const attachmentDbId = MathTruncStringHandler(response?.id);
        console.log('[DELETE] attachmentDbId (truncated):', attachmentDbId, '| raw id:', response?.id);

        const uuidNo = await generateUuidGlobal();
        console.log('[DELETE] Calling DeleteAttachmnetById - isConnected:', isConnected, 'uuidNo:', uuidNo, 'attachmentDbId:', attachmentDbId);

        const apiResp = await DeleteAttachmnetById(isConnected, uuidNo, attachmentDbId);
        console.log('[DELETE] DeleteAttachmnetById API response:', apiResp);

        const dbDelResult = await DeleteAttachmentFromDb(
          attachmentDbId,
          referenceType,
          referenceId,
          attachName
        );
        console.log('[DELETE] DeleteAttachmentFromDb result:', dbDelResult, '| params:', { attachmentDbId, referenceType, referenceId, attachName });

        const [linkDel, transDel] = await Promise.all([
          DeleteAttachmentLinkFromDb(attachmentDbId),
          DeleteAttachmentsRecordInTransactionList(attachmentDbId),
        ]);
        console.log('[DELETE] DeleteAttachmentLinkFromDb:', linkDel, '| DeleteAttachmentsRecordInTransactionList:', transDel);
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
      console.log('[DELETE] attachmentsDelete COMPLETE for:', attachName);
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
