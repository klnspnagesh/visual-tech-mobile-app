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
import Colors from '../../../../utils/Colors';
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
}) => {
  const orientation = HandleModeChange();
  const {workflows, setworkflows} = useTabData();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const attachmentsDelete = async () => {
    let attachId = attachmentItem?.id
      ? attachmentItem?.id
      : attachmentItem?.attachment_id;
    let attachName = attachmentItem?.attachment_name
      ? attachmentItem?.attachment_name
      : attachmentItem?.filename;
    const response = await getAttachmentId(
      attachmentItem?.reference_type,
      attachmentItem?.reference_id,
      attachName,
    );

    const uuidNo = await generateUuidGlobal();
    const res1 = await DeleteAttachmnetById(isConnected, uuidNo, response?.id);
    const res2 = await DeleteAttachmentFromDb(
      response?.id,
      attachmentItem?.reference_type,
      attachmentItem?.reference_id,
      attachName,
    );

    workflows?.length > 0 &&
      setworkflows(prevWorkflows => {
        return prevWorkflows.map(workflow => {
          // Helper function to filter attachment_list
          const filterAttachmentList = step => {
            return {
              ...step,
              attachment_list: step.attachment_list.filter(
                attachment => String(attachment.id) !== String(attachId),
              ),
            };
          };
          // Update the Workflows_steps array
          const updatedSteps = workflow.Workflows_steps.map(step => {
            // Update the step itself
            const updatedStep = filterAttachmentList(step);
            // Update the children array (if present)
            const updatedChildren =
              step.children && step.children.length > 0
                ? step.children.map(child => filterAttachmentList(child))
                : step.children; // Keep children unchanged if empty or not present
            return {
              ...updatedStep,
              children: updatedChildren, // Replace with updated children
            };
          });
          // Return the updated workflow with modified Workflows_steps
          return {
            ...workflow,
            Workflows_steps: updatedSteps,
          };
        });
      });
    TotalAttachmentsFilter(attachId);
    AttachmentCloseModal();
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
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={attachmentsDelete}
                      imageUrl={require('../../../../assets/Images/trash.png')}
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
