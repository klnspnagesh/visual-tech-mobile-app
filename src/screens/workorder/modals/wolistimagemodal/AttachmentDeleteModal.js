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
  specificStepItem,
  deleteAttachment,
}) => {
  const [attachDeleteProgress,setAttachDeleteProgress] = React.useState(false);
  const orientation = HandleModeChange();
  const {workflows, setworkflows} = useTabData();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const attachmentsDelete = async () => {
    setAttachDeleteProgress(true);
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

    // setworkflows(prevWorkflows => {
    //   return prevWorkflows.map(workflow => {
    //     if (!workflow?.Workflows_steps) return workflow; // Ensure Workflows_steps exists

    //     const filterAttachmentList = step => {
    //       // Apply condition to differentiate the specific Workflows_steps object
    //       console.log(
    //         specificStepItem?.workflow_step_id,
    //         step.workflow_step_id,
    //         'step.workflow_step_id>>>>>>>',
    //       );
    //       const shouldUpdateStepComplete =
    //         step.workflow_step_id.toString() ===
    //         specificStepItem?.workflow_step_id.toString();
    //       console.log(shouldUpdateStepComplete, 'shouldUpdateStepComplete>>>>');
    //       return {
    //         ...step,
    //         attachment_list:
    //           step.attachment_list?.filter(item =>
    //             item?.attachment_id
    //               ? item.attachment_id.toString() !== attachId.toString()
    //               : item?.id?.toString() !== attachId.toString(),
    //           ) || [], // Fallback to an empty array if undefined
    //         step_complete: shouldUpdateStepComplete ? 0 : step.step_complete, // Conditionally update step_complete
    //       };
    //     };

    //     // Update the Workflows_steps array
    //     const updatedSteps = workflow.Workflows_steps.map(step => {
    //       // Update the step itself
    //       const updatedStep = filterAttachmentList(step);

    //       // Update the children array (if present)
    //       const updatedChildren =
    //         step.children?.length > 0
    //           ? step.children.map(child => filterAttachmentList(child))
    //           : step.children;

    //       return {
    //         ...updatedStep,
    //         children: updatedChildren, // Replace with updated children
    //       };
    //     });

    //     return {
    //       ...workflow,
    //       Workflows_steps: updatedSteps,
    //     };
    //   });
    // });

    !specificStepItem && (await deleteAttachment(attachId));
    specificStepItem &&
      setworkflows(prevWorkflows => {
        return prevWorkflows.map(workflow => {
          if (!workflow?.Workflows_steps) return workflow;
 
          const filterAttachmentList = (step) => {
            const { attachment_id: specificAttachmentId, id: specificId } = attachmentItem || {};
          
            return {
              ...step,
              attachment_list: step.attachment_list?.filter(item =>
                item?.attachment_id?.toString() !== specificAttachmentId?.toString() &&
                item?.id?.toString() !== specificId?.toString()
              ) || [],
              step_complete: 0,
            };
          };
          
 
          // Update the Workflows_steps array
          const updatedSteps = workflow.Workflows_steps.map(step => {
            // Update the step itself
            const updatedStep = filterAttachmentList(step);
 
            // Update the children array (if present)
            const updatedChildren =
              step.children?.length > 0
                ? step.children.map(child => filterAttachmentList(child))
                : step.children;
 
            return {
              ...updatedStep,
              children: updatedChildren, // Replace with updated children
            };
          });
 
          return {
            ...workflow,
            Workflows_steps: updatedSteps,
          };
        });
      });
    TotalAttachmentsFilter(attachId);
    setAttachDeleteProgress(false);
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
                      text={attachDeleteProgress === true ? Strings.DELETING : Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={attachmentsDelete}
                      imageUrl={attachDeleteProgress === true ? null : require('../../../../assets/Images/trash.png')}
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
