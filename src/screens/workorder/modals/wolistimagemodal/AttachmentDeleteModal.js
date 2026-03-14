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
import { deleteVideoAttachmentById } from '../../../../services/AttachServices';

const AttachmentDeleteModal = ({
  deleteModal,
  AttachmentCloseModal,
  attachmentItem,
  TotalAttachmentsFilter,
  specificStepItem,
  deleteAttachment,
  attachType,
  contactProfileDelete,
}) => {
  const [attachDeleteProgress, setAttachDeleteProgress] = React.useState(false);
  const orientation = HandleModeChange();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const attachmentsDelete = async () => {
    try {
      console.log(attachmentItem, 'attachmentItem in attachmentsDelete');
  setAttachDeleteProgress(true);
      let attachId = attachmentItem?.id
        ? attachmentItem?.id
        : attachmentItem?.attachment_id;
      const deleteReferenceType = await getAttachmentReferenceTypeById(attachId);
      if (deleteReferenceType === attachmentItem?.reference_type) {
      const attachName = attachmentItem?.attachment_name
        ? attachmentItem?.attachment_name
        : attachmentItem?.filename;

    

      if (isVideo(attachmentItem?.file_type)) {
        const vidResp = await deleteVideoAttachmentById(attachId);
        console.log('This is a video attachment', vidResp);
        vidResp && await DeleteAttachmentFromDb(
          attachId,
          attachmentItem?.reference_type,
          attachmentItem?.reference_id,
          attachName,
        );
      } else {
        const response = await getAttachmentId(
          attachmentItem?.reference_type,
          attachmentItem?.reference_id,
          attachName,
        );


        const uuidNo = await generateUuidGlobal();
        await DeleteAttachmnetById(isConnected, uuidNo, parseInt(response?.id));

        await DeleteAttachmentFromDb(
          response?.id,
          attachmentItem?.reference_type,
          attachmentItem?.reference_id,
          attachName,
        );
        await DeleteAttachmentLinkFromDb(response?.id)
        await DeleteAttachmentsRecordInTransactionList(response?.id);
if (specificStepItem === null || specificStepItem === undefined) {
        await deleteAttachment(attachName);
      }
        TotalAttachmentsFilter(attachName);
      }
    }else {
        Alert.alert('This file can only be deleted from its original location.');
      }

      setAttachDeleteProgress(false);
    } catch (error) {
      console.log(error,'errorerrorerrorerror')
    } finally {
      AttachmentCloseModal();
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
