import { View, Text, StyleSheet, Pressable, ActivityIndicator, Keyboard, InteractionManager, Modal } from 'react-native'
import React,{useCallback, useState} from 'react'
import Colors from '../../../../utils/Colors';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import SignatureIcon from '../../../../assets/Images/signature.svg';
import { checkStepRules } from '../../CheckStepRules';
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { getAllMasterfields } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { getWoCaliculations } from '../../../../services/WorkOrderService';
import { generateUuidGlobal, generateUuiduuidv4 } from '../../../../services/Uuid';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { getFileTimestamp, sanitizeDisplayName, uploadMediaToBlob } from '../../../../services/AttachmentServices';
import {
  getAttachmentId,
  DeleteAttachmnetById,
  DeleteAttachmentByIdFromDb,
  DeleteAttachmentLinkFromDb,
} from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import Strings from '../../../../utils/Strings';

import { collectCompleteFormSteps, getPdfmapping_fields, getSignFormMappings, handlePdfAttachmentUpload } from '../../WorkFlowUtils/viewFormUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { gateStepAction } from '../utils/CompletionUtils/wfCompleteEvaluation';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import SignatureScreen from '../../../../components/signature/signature';
import { storeLocalDeviceAttachments } from '../../../../services/LocalDeviceStorage';
import { checkForIncompletedSteps, getWoFlowStepAndType } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { completeworkflowLevel } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';



// Persists loading state across parent-triggered remounts
const _viewFormLoading = new Map();

const ViewFormButtonComponent = ({navigation,item,sono,completeStepLevel, isCompleteFormComponent,interfacenumber, assignmentId}) => {
  const {setWorkorderAttachments} = useTabData();
    const _stepKey = item?.workorder_step_id;
    const [loading, _setLoading] = useState(() => _viewFormLoading.get(_stepKey) ?? false);
    const setLoading = (value) => {
      if (value) { _viewFormLoading.set(_stepKey, true); } else { _viewFormLoading.delete(_stepKey); }
      _setLoading(value);
    };
    const [showMessage, setShowMessage] = useState('');
    const [messageModalVisible, setMessageModalVisible] = useState(false);
      const [signatureModalVisible, setSignatureModalVisible] = useState(false);
      const [selectedSignatureStep, setSelectedSignatureStep] = useState(null);
      const [isSignatureSaving, setIsSignatureSaving] = useState(false);
      const isConnected = useIsConnected();
    const statusData = useLabourStore((state) => state.statusData);


  const handleSignatureSave = async (signatureData) => {
    let matchedWorkflowSteps;
    let signaturePdfNames = [];
    // Captured for deferred execution after modal closes
    let pendingStepUpdate = null;
    let pendingDataFlag = false;
    let pendingSignatureAttachment = null;
    let pendingSignatureIndex = -1;
    let pendingFileType = 'Signature';
    let pendingStepId = null;
    let pendingOldSignature = null;
    try {
      setIsSignatureSaving(true);
      let selectedSignatureStep = item;

      // Generate UUID and get company ID
      const uuidNo = await generateUuidGlobal();
      const currentAttachments = item?.attachment_list || [];
      const fileType = 'Signature';
      const existed_Signature = currentAttachments.find(
        attachment => (attachment?.file_type || attachment?.filetype) === fileType
      );

      // Create signature object
      const fileBase = sanitizeDisplayName(item?.name) || String(item?.workorder_step_id);
      const timestamp = getFileTimestamp();
      const displayName = `${fileBase}_${timestamp}.png`;
      const filename = existed_Signature 
      ? (existed_Signature?.attachment_name || existed_Signature?.file_name || existed_Signature?.filename)
      : displayName;
      
      const signatureObj = {
        file_type: fileType,
        filename,
        content: signatureData.split(',')[1], // Remove base64 prefix
        work_order_id: sono,
        reference_id: MathTruncStringHandler(selectedSignatureStep?.workorder_step_id),
        reference_type: notesTagsTypes.work_order_step,
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: isConnected,
      };

      const signatureIndex = currentAttachments.findIndex(
        attachment => (attachment?.file_type || attachment?.filetype) === fileType
      );

      // Save locally
      const localSignaturePath = await storeLocalDeviceAttachments(
        'original_' + signatureObj.filename,
        signatureObj.content
      );

      // Build full attachment with thumbnail
      const signatureAttachment = {
        ...signatureObj,
        thumbnail: signatureData,
        'thumbnail-name': signatureObj.filename,
        attachment_name: signatureObj.filename,
        file_path: localSignaturePath,
        original_file_path: localSignaturePath,
        local_file_path: `${localSignaturePath}?v=${Date.now()}`,
      };


      let updatedAttachments;
      // updatedAttachments = [signatureAttachment];
      if (signatureIndex !== -1) {
        // Capture old signature so finally block can delete the old DB record
        pendingOldSignature = currentAttachments[signatureIndex];
        // Replace existing signature
        updatedAttachments = [...currentAttachments];
        updatedAttachments[signatureIndex] = signatureAttachment;
      } else {
        // Add new signature
        updatedAttachments = [...currentAttachments, signatureAttachment];
      }
      const stepUpdate = {
        ...selectedSignatureStep,
        resallowAttachment: true,
        attachment_list: updatedAttachments,
      };

      // Check and complete step if needed
      const dataFlag = checkStepRules({
        item: stepUpdate,
        autoCheck: selectedSignatureStep?.type === ContentTypes.CHECKBOX ? false : true,
      });

      // Defer completeStepLevel, PostAttachMediaAsync, and setWorkorderAttachments to after
      // modal closes so the sign attachment does not appear in the step list while the
      // modal is still open.
      pendingStepUpdate = stepUpdate;
      pendingDataFlag = dataFlag;
      pendingSignatureAttachment = signatureAttachment;
      pendingSignatureIndex = signatureIndex;
      pendingFileType = fileType;
      pendingStepId = MathTruncStringHandler(selectedSignatureStep?.workorder_step_id);

      item = { ...stepUpdate };

      // stop the execution if the sign is not for the form
      const signature_attribute = stepUpdate?.signature_attribute;
      const WFStepData = await getWoFlowStepAndType(sono, stepUpdate?.work_order_workflow_id);
      const formSteps = collectCompleteFormSteps(WFStepData);
      matchedWorkflowSteps = formSteps.map((item)=>{
        return useWorkflowDataStore.getState().stepsById[item?.workorder_step_id || item?.work_order_workflow_step_id];
      })
      if ((!signature_attribute.master_form && signature_attribute.workflow) || matchedWorkflowSteps?.length <= 0) {
        if (signature_attribute.workflow) {
          await completeworkflowLevel(item?.work_order_workflow_id, 1);
        }
        return;
      }

      // If this is a sign form step, automatically execute getSignFormMappings
      if (stepUpdate?.workflow_id && stepUpdate?.work_order_workflow_id) {
        try {
          // Extract base64 data from signature (remove data:image/png;base64, prefix if present)
          const signatureBase64 = signatureData?.includes('data:image/png;base64,')
            ? signatureData?.split('data:image/png;base64,')[1]
            : signatureData;

          for (const viewFormStep of matchedWorkflowSteps) {
            const pdfResult = await getSignFormMappings(
              viewFormStep?.attachment_list,
              signatureBase64,
              sono,
              stepUpdate,
              viewFormStep,
            );

            // If PDF was successfully updated with signatures, send it to API as attachment
            if (pdfResult && pdfResult.success && pdfResult.filePath && pdfResult.base64Data) {

              try {
                signaturePdfNames.push(pdfResult?.fileName)
                // Generate UUID for the PDF attachment
                const pdfUuid = await generateUuidGlobal();
                // Create PDF attachment object
                const pdfAttachment = {
                  file_type: 'application/pdf',
                  filename: pdfResult.fileName || 'signed_form.pdf',
                  content: pdfResult.base64Data,
                  work_order_id: sono,
                  reference_id: MathTruncHandler(viewFormStep?.workorder_step_id),
                  reference_type: notesTagsTypes.work_order_step,
                  uuid_uuid: pdfUuid,
                  id: pdfUuid,
                  isConnected: isConnected,
                  attachment_name: pdfResult.fileName || 'signed_form.pdf',
                  file_path: pdfResult.filePath,
                  original_file_path: pdfResult.filePath,
                  thumbnail: `data:application/pdf;base64,${pdfResult.base64Data}`,
                };

                // Add to complete form step attachments list
                // Use a mutable copy — viewFormStep is a frozen Zustand immer object
                // Ensure filename always carries .pdf extension for consistent matching
                const normalizedPdfFileName = pdfResult.fileName?.endsWith('.pdf')
                  ? pdfResult.fileName
                  : `${pdfResult.fileName}.pdf`;
                pdfAttachment.filename = normalizedPdfFileName;
                pdfAttachment.attachment_name = normalizedPdfFileName;
                const existingList = viewFormStep?.attachment_list || [];
                const pdfExistsIndex = existingList.findIndex(
                  attachment => {
                    const storedName = (attachment?.filename || attachment?.attachment_name || '').replace(/\.pdf$/i, '');
                    return storedName === (normalizedPdfFileName || '').replace(/\.pdf$/i, '');
                  }
                );
                const allAttachments = [...existingList];
                if (pdfExistsIndex !== -1) {
                  // Preserve the real server attachment id from the existing entry so that
                  // handlePdfAttachmentUpload can correctly delete it via the API.
                  // Without this, the UUID id overwrites the server id and the old
                  // attachment is never deleted from the server on the next sign.
                  const existingEntry = existingList[pdfExistsIndex];
                  const preservedId = existingEntry?.attachment_id || existingEntry?.id;
                  if (preservedId && preservedId !== pdfUuid) {
                    pdfAttachment.id = preservedId;
                    pdfAttachment.attachment_id = preservedId;
                  }
                  allAttachments[pdfExistsIndex] = pdfAttachment;
                } else {
                  allAttachments.push(pdfAttachment);
                }
                // Update Zustand instead of mutating the frozen object directly
                // useWorkflowDataStore.getState().updateStep(
                //   viewFormStep.workorder_step_id,
                //   { attachment_list: allAttachments }
                // );

                // Send to API
                // const result = await PostAttachMediaAsync(pdfAttachment);

                // Show success message

              } catch (apiError) {
                console.error('Error sending PDF attachment to API:', apiError);
              }
            } else if (pdfResult && !pdfResult.success) {
              console.error('PDF processing failed:', pdfResult.error);
            } else {
              //empty
            }
          }

        } catch (error) {
          console.error('Error executing getSignFormMappings after signature save:', error);
        }
      }


    } catch (error) {
      console.error('Error saving signature:', error);
    } finally {
      // Close the modal first so nothing appears in the step list while still open
      setIsSignatureSaving(false);
      setSignatureModalVisible(false);
      setSelectedSignatureStep(null);

      // After modal closes, apply the step completion and attachment updates so the
      // sign attachment only becomes visible once the entire process is finished.

      if (pendingDataFlag) {
        await updateStepComplete(pendingStepUpdate?.workorder_step_id, false);
        await completeStepLevel({ ...pendingStepUpdate, step_complete: 1 });
      } else {
        await completeStepLevel(pendingStepUpdate);
      }
      if (pendingStepUpdate && pendingSignatureAttachment) {
        try {
          // Delete old signature DB record before uploading new one to prevent duplication.
          uploadMediaToBlob(
            pendingSignatureAttachment.file_path || pendingSignatureAttachment.original_file_path,
            {
              reference_id:   pendingSignatureAttachment.reference_id,
              reference_type: pendingSignatureAttachment.reference_type,
              work_order_id:  pendingSignatureAttachment.work_order_id || sono,
              uuid_uuid:      pendingSignatureAttachment.uuid_uuid,
              file_type:      pendingFileType,
              file_name: pendingSignatureAttachment?.filename ,
              signature_exists: pendingSignatureIndex !== -1
            },
          ).then(result => {
            if (!result) return;
            const { attachmentRecord, sasUrl } = result;
            const _isRemoteUrl = (url) => typeof url === 'string' && url.startsWith('http');
            const serverSignObj = Object.assign({}, attachmentRecord, {
              id:                 attachmentRecord?.attachment_id,
              file_path:          attachmentRecord?.path_url,
              original_file_path: sasUrl,
              // Only use thumbnail_url when it's a real remote URL (online/Azure case).
              // Offline: uploadMediaToBlob returns the same local path — leaving it null
              // forces resolveImageSource to fall through to local_file_path instead,
              // which carries a ?v= cache-buster so Fresco sees a new URI key.
              thumbnail_url:      _isRemoteUrl(attachmentRecord?.thumbnail_url) ? attachmentRecord.thumbnail_url
                                : _isRemoteUrl(sasUrl) ? sasUrl : null,
              local_file_path:    `${pendingSignatureAttachment.file_path}?v=${Date.now()}`,
              attachment_name:    attachmentRecord?.file_name,
              reference_id:       pendingSignatureAttachment.reference_id,
              reference_type:     pendingSignatureAttachment.reference_type,
              // Preserve local values so subsequent re-sign operations can detect
              // and replace this entry (file_type) and look up its blob for deletion (uuid_uuid).
              file_type:          pendingSignatureAttachment.file_type,
              uuid_uuid:          pendingSignatureAttachment.uuid_uuid,
            });
            const stepId = pendingStepUpdate?.workorder_step_id;
            if (!stepId) return;
            const { stepsById: _sById, updateStep: _updateStep } = useWorkflowDataStore.getState();
            const _curList = _sById[stepId]?.attachment_list ?? [];
            _updateStep(stepId, {
              attachment_list: _curList.map(att =>
                att?.id === pendingSignatureAttachment.id || att?.uuid_uuid === pendingSignatureAttachment.uuid_uuid
                  ? serverSignObj : att
              ),
            });
          }).catch(() => {});
          setWorkorderAttachments(prev => {
            const index = prev?.findIndex(
              attachment =>
                (attachment?.file_type || attachment?.filetype) === pendingFileType &&
                (attachment?.filename || attachment?.attachment_name) === (pendingSignatureAttachment?.attachment_name || pendingSignatureAttachment?.filename)
            );
            if (index !== -1) {
              const updated = [...prev];
              updated[index] = pendingSignatureAttachment;
              return updated;
            } else {
              return [...prev, pendingSignatureAttachment];
            }
          });
        } catch (apiError) {
          console.error('API call failed (will retry later):', apiError);
        }

        
      }

      if (item?.signature_attribute?.master_form) {
        matchedWorkflowSteps?.length > 0
          ? onFormSubmit(matchedWorkflowSteps, signaturePdfNames[0])
          : (setShowMessage(
            'No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.'
          ),
            setMessageModalVisible(true));
      }
    }
  };
 
 
const closeSignatureModal = () => {
  setSignatureModalVisible(false);
  setSelectedSignatureStep(null);
};

  const handleSignatureButtonPressWithGate = useCallback(async (step) => {
    await gateStepAction({
      specificStep: step,
      sono,
      assignmentId,
      onProceed: () => handleSignatureButtonPress(step),
    });
  }, [sono, assignmentId]);

  const handleSignatureButtonPress = async (step) => {
    const isWorkflowSignature = step?.signature_attribute?.workflow;
    if (isWorkflowSignature) {
      const hasIncompleteSteps = await checkForIncompletedSteps(step);
      if (hasIncompleteSteps) {
        setMessageModalVisible(true);
        setShowMessage('All required steps must be completed before proceeding to sign the workflow.');
        return;
      }
    }
    setSelectedSignatureStep(step);
    setSignatureModalVisible(true);
  };

  const closeShowMessageModalhandler = () => {
  
            setMessageModalVisible(false);
            setShowMessage('');
          
  }

  const checkCommonStepRules = (woItem) => {
    const dataFlag = checkStepRules({
      item: woItem,
      autoCheck: woItem?.type !== ContentTypes.CHECKBOX,
    });
    return dataFlag;
  };

  const getFirstByKey = (arr, key) => {
  if (!Array.isArray(arr) || arr.length === 0) return null;

  let min = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (
      arr[i]?.[key]?.trim()?.localeCompare(min?.[key]?.trim()) < 0
    ) {
      min = arr[i];
    }
  }
  return min;
};

let masterFieldCache = null;

const getCachedMasterFields = async () => {
  if (!masterFieldCache) {
    masterFieldCache = await getAllMasterfields();
  }
  return masterFieldCache;
};

let splitFieldCache = null;

const getCachedSplitFields = async () => {
  if (splitFieldCache?.localFields && splitFieldCache?.calculationFields && splitFieldCache?.remoteFields) return splitFieldCache;

  const fields = await getCachedMasterFields();

  const localFields = [];
  const calculationFields = [];
  const remoteFields = [];

  for (const field of fields) {
    const type = String(field?.field_type);
    if (type === '1') localFields.push(field);
    else if (type === '3') calculationFields.push(field);
    else if (type === '2') remoteFields.push(field);
  }

  splitFieldCache = {
    localFields,
    calculationFields,
    remoteFields,
  };

  return splitFieldCache;
};


  const onFormSubmit = async (formSteps, signaturePdfFileName = null) => {
  Keyboard.dismiss();
  setLoading(true);

  try {
    let matchedItem;

    if (formSteps?.length > 0) {
      matchedItem = getFirstByKey(formSteps, 'name');
    } else if (item?.type === ContentTypes.SIGNATURE) {
      const WFStepData = await getWoFlowStepAndType(
        sono,
        item?.work_order_workflow_id,
      );
      const completedSteps = collectCompleteFormSteps(WFStepData);
      matchedItem = getFirstByKey(completedSteps, 'step_name');
    } else {
      matchedItem = item;
    }
    const matchedWorkflowStep =
      useWorkflowDataStore
        .getState()
        .stepsById[
          matchedItem?.workorder_step_id ||
          matchedItem?.work_order_workflow_step_id
        ];
    if (!matchedWorkflowStep) {
      setShowMessage(
        'No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.',
      );
      setMessageModalVisible(true);
      return;
    }
    const {
      workflow_step_id: stepId,
      work_order_workflow_id: woworkflowId,
      workflow_id: workFlowId,
      workorder_step_id: wostepid,
    } = matchedWorkflowStep;

    const {
      localFields,
      calculationFields,
      remoteFields,
    } = await getCachedSplitFields();
    // const formattedCalculationFields =
    //   formatCalculationFields(calculationFields);

    const formattedCalculationFields = [
        ...new Map(
          calculationFields.map(f => [`[${f?.field_name}]`.toLowerCase(), `[${f?.field_name}]`])
        ).values(),
      ].join(', ');
    const caliculation_data = isConnected
      ? await getWoCaliculations(
          Number(interfacenumber),
          formattedCalculationFields,
        )
      : {};
    const pdfResponse = await getPdfmapping_fields(
      sono,
      stepId,
      woworkflowId,
      workFlowId,
      wostepid,
      matchedWorkflowStep,
      caliculation_data,
      localFields,
      calculationFields,
      remoteFields,
      navigation,
      assignmentId,
      signaturePdfFileName
    );
    if (!pdfResponse?.success) {
      throw new Error('PDF generation failed');
    }
    // Navigation to PdfComView has already happened inside getPdfmapping_fields.
    // Release the loading state immediately so iOS can fully dismiss the modal
    // before we start any heavy JS work (JSON.stringify / SQLite bridge calls).
    setLoading(false);
    const pdfData = pdfResponse.data?.[0];
    const {
      name: fileName,
      path: filedPath,
    } = pdfData || {};

    // Defer all post-navigation work until every pending animation (modal dismiss,
    // screen transition) has finished. This keeps PdfComView immediately interactive.
    InteractionManager.runAfterInteractions(() => {
      handlePdfAttachmentUpload({ matchedWorkflowStep, fileName, filedPath, formSteps, sono, setWorkorderAttachments, completeStepLevel });
    });


      // if (dataFlag && woItem.step_complete === 0 && woItem?.series_number) {
      //   await completeStepLevel({ ...woItem, step_complete: 1 }, false);
      // }
  } catch (error) {
  } finally {
    setLoading(false);
  }
};


    const HandleUpdateFields = async (
    textObj,
    woStep,
    field_stepType,
    noteSummary,
    wowfstepId,
  ) => {
    const constructorName = textObj?.constructor?.name;

    const isValidField =
      constructorName === 'PDFTextField' || constructorName === 't';

    if (!isValidField) {
      console.warn('Invalid field type. Skipping update.');
      return;
    }

    // 👇 Use woStep.content_note or fallback to empty string
    const updatedText = woStep?.content_note ?? '';
    textObj.setFontSize(15.7);
    if (field_stepType !== 'Note') {
      textObj.setText(updatedText);
    } else {
      const notes_item = noteSummary?.find(
        it => it?.reference_id === wowfstepId,
      );

      if (notes_item) {
        textObj.setText(notes_item?.note);
      } else {
        textObj.setText('');
      }
    }

    // textObj.enableEditing();
  };
    const HandleUpdateCheckBox = useCallback((checkBoxObj, value, fieldName) => {
      if (!checkBoxObj) return;
  
      const isValidCheckBox =
        checkBoxObj.constructor?.name === 'PDFCheckBox' ||
        checkBoxObj.constructor?.name === 't';
  
      if (!isValidCheckBox) return;
  
      if (value === true) {
        checkBoxObj.check(); // Check the checkbox
      } else {
        checkBoxObj.uncheck(); // Uncheck if not checked
      }
  
      // Ensure the checkbox remains editable
      // checkBoxObj.enableEditing();
    }, []);

      const Handledropdown = useCallback((dropdown, value) => {
        if (!dropdown) return;
    
        const isValiddropdown =
          dropdown.constructor?.name === 'PDFDropdown' ||
          dropdown.constructor?.name === 't';
    
        if (!isValiddropdown) return;
    
        // const matchedItem = field_values?.find(
        //   item => item?.uuid === checkBoxName,
        // );
    
        dropdown.select(value);
      }, []);


  const handleViewFormPress = useCallback(async () => {
    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: () => onFormSubmit([]),
    });
  }, [item, sono, assignmentId]);

  const ViewFormComponent = () => {
    if (loading) {
      return (
        <Pressable>
          <View
            style={styles.signatureLoadingContainer}>
            <View
              style={styles.singnatureLoadingInnerView}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          </View>
        </Pressable>
      )
    } else {
      return (
        <View>
          <Pressable
            disabled={statusData?.complete_status == 1}
            onPress={() => handleViewFormPress()}>
            <View
              style={styles.viewFormBtnContainer}>
              <View
                style={styles.viewFormBtnContainerInnerView}>
                <Text
                  style={styles.viewFormTxt}>
                  View Form
                </Text>
                <EyeIcon
                  width={20}
                  height={20}
                  style={styles.eyeIcon} // Space and vertical alignment
                />

              </View>
            </View>
          </Pressable>
        </View>
      )
    }
  }

  const SignatureComponent = () => {
    return (
      <View style={styles.contentCenterWithRow}>
        {item?.signature_attribute?.master_form === true &&
          <View style={styles.pr10}>
            <ViewFormComponent />
          </View>
        }
        <View>
          <Pressable
            disabled={statusData?.complete_status == 1 || loading}
            onPress={() => handleSignatureButtonPressWithGate(item)}
            testID={workflows_test_ids.signature_for_the_step}
            accessible={true}
            accessibilityLabel={workflows_test_ids.signature_for_the_step}
            >
            <View
              style={styles.signOffWorkflowContainer(loading)}>
              <View
                style={styles.signOffWorkflowInnerContainer}>
                <Text
                  style={styles.viewFormTxt}>
                  {
                    item?.signature_attribute?.master_form
                      ? 'Sign Form'
                      : item?.signature_attribute?.workflow
                        ? 'Sign Workflow'
                        : item?.signature_attribute?.work_order
                          ? 'Sign WorkOrder'
                          : ''
                  }
                </Text>
                <View style={styles.ml6}>
                  <SignatureIcon width={18} height={18} />
                </View>
              </View>
            </View>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <>
    {isCompleteFormComponent ? <ViewFormComponent/> : <SignatureComponent/>}

                                 
        {messageModalVisible && (<ShowMessageModal
          handleMessageModal={closeShowMessageModalhandler}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />)}
        {signatureModalVisible && (<SignatureScreen
          isVisible={signatureModalVisible}
          onClose={closeSignatureModal}
          onDiscard={closeSignatureModal}
          onSave={handleSignatureSave}
          signatureData={selectedSignatureStep}
          isLoading={isSignatureSaving}
          signatureType={item?.signature_attribute}
          />)}
      {loading && (
        <Modal visible={loading} transparent />                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      
      )}
      </>
  )
}

export default React.memo(ViewFormButtonComponent)

const styles = StyleSheet.create({
  eyeIcon: { marginLeft: 5, alignSelf: 'center' },
  contentCenterWithRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signatureLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    // marginBottom: 3,
  },
  singnatureLoadingInnerView: {
    flex: 1,
    height: 30,
    width: 100,
    backgroundColor: '#E9EBEC',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  pr10: { paddingRight: 10 },

  viewFormBtnContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,

  },
  viewFormBtnContainerInnerView: {
    flex: 1,
    flexDirection: 'row',
    height: 30,
    width: 120,
    backgroundColor: Colors.bgColor,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderWidth: 1,
    // marginBottom: 4,
  },
  viewFormTxt: {
    color: 'black',
    letterSpacing: 0.5,
    fontSize: 14,
  },
  signOffWorkflowContainer: (loading) => ({

    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
    opacity: loading ? 0.5 : 1

  }),
  signOffWorkflowInnerContainer: {
    flex: 1,
    height: 30,
    // width: '30%',
    backgroundColor: Colors.bgColor,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderWidth: 1,
    // padding: 5,
    paddingHorizontal: 7,
    flexDirection: 'row',
  },
  ml6: { marginLeft: 6 },



});