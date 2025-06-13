import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {ModalPositions} from '../../../../utils/Values';
import {useFontSize} from '../../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {
  DeleteAttachmentFromDb,
  DeleteAttachmnetById,
  getAttachmentId,
} from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {useTabData} from '../../../../navigation/CreateTopTabContext/TabDataContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';

const AttachmentDeleteModal = ({
  deleteModal,
  AttachmentCloseModal,
  attachmentItem,
  TotalAttachmentsFilter,
  specificStepItem,
  deleteAttachment,
}) => {
  const [attachDeleteProgress, setAttachDeleteProgress] = React.useState(false);
  const orientation = HandleModeChange();
  const {setworkflows} = useTabData();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const attachmentsDelete = async () => {
    console.log(
      deleteModal,
      AttachmentCloseModal,
      attachmentItem,
      TotalAttachmentsFilter,
      specificStepItem,
      deleteAttachment,
      'alksfjsdklfhdlsfh',
    );
    try {
      setAttachDeleteProgress(true);
      let attachId = attachmentItem?.id
        ? attachmentItem?.id
        : attachmentItem?.attachment_id;
      const attachName = attachmentItem?.attachment_name
        ? attachmentItem?.attachment_name
        : attachmentItem?.filename;
      const response = await getAttachmentId(
        attachmentItem?.reference_type,
        attachmentItem?.reference_id,
        attachName,
      );
      const uuidNo = await generateUuidGlobal();
      await DeleteAttachmnetById(isConnected, uuidNo, response?.id);
      await DeleteAttachmentFromDb(
        response?.id,
        attachmentItem?.reference_type,
        attachmentItem?.reference_id,
        attachName,
      );

      specificStepItem &&
        setworkflows(prevWorkflows =>
          prevWorkflows.map(workflow => {
            if (!workflow?.Workflows_steps) return workflow;

            const filterAttachmentList = step => {
              const {
                attachment_id: specificAttachmentId,
                id: specificId,
                attachment_name: specificName,
              } = attachmentItem || {};
              const updatedAttachmentList =
                step.attachment_list?.filter(
                  item =>
                    !(
                      item?.attachment_name?.toString() === specificName ||
                      item?.filename?.toString() === specificName
                    ),
                ) || [];
              // if (step?.image_required && updatedAttachmentList.length === 0) {
              //   await updateStepComplete(step?.workorder_step_id, true, '');
              // }

              return {
                ...step,
                attachment_list: updatedAttachmentList,
                step_complete:
                  step?.image_required && updatedAttachmentList.length === 0
                    ? 0
                    : step.step_complete,
              };
            };

            const updateStepHierarchy = step => ({
              ...filterAttachmentList(step),
              children:
                step.children?.map(updateStepHierarchy) || step.children,
            });

            return {
              ...workflow,
              Workflows_steps:
                workflow.Workflows_steps.map(updateStepHierarchy),
            };
          }),
        );
      if (specificStepItem === null || specificStepItem === undefined) {
        await deleteAttachment(attachName);
      }

      TotalAttachmentsFilter(attachName);
      setAttachDeleteProgress(false);
    } catch (error) {
      console.log(error, 'asdkfjlskdjfksdjf');
    } finally {
      AttachmentCloseModal();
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
        <TouchableOpacity
          onPress={AttachmentCloseModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEATTACH}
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
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonEqpt(
                        orientation,
                      )}
                      text={
                        attachDeleteProgress === true
                          ? Strings.DELETING
                          : Strings.DELETION
                      }
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={attachmentsDelete}
                      imageUrl={
                        attachDeleteProgress === true
                          ? null
                          : require('../../../../assets/Images/trash.png')
                      }
                      imageStyle={ErrorModalStyles.deleteimageStyle(20)}
                    />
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
});
