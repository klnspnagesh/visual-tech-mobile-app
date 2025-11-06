import { View, Text, StyleSheet,TouchableOpacity, ActivityIndicator, Keyboard, Modal, Alert, } from 'react-native'
import React,{useCallback, useState} from 'react'
import Colors from '../../../../utils/Colors';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import SignatureIcon from '../../../../assets/Images/signature.svg';
import { checkStepRules } from '../../CheckStepRules';
import { ContentTypes, notesTagsTypes, PDFCOMVIEW } from '../../../../utils/constants';
import { getAllMasterfields } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { getWoCaliculations } from '../../../../services/WorkOrderService';
import { generateUuidGlobal, generateUuiduuidv4 } from '../../../../services/Uuid';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { PostAttachMediaAsync } from '../../../../services/WorkFlowService';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import Strings from '../../../../utils/Strings';
import db from '../../../../sqlDatabase/SqliteMainDb';
import RNFS from 'react-native-fs';
import { PDFDocument } from 'pdf-lib';
import { formatIfDate, getSignFormMappings } from '../../WorkFlowUtils/viewFormUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import SignatureScreen from '../../../../components/signature/signature';
import { storeLocalDeviceAttachments } from '../../../../services/LocalDeviceStorage';
import { Buffer } from 'buffer';
import RNFetchBlob from 'rn-fetch-blob';
import { SubNavigation } from '../../../../navigation/SubNavigation';



const ViewFormButtonComponent = ({navigation,item,it,sono,completeStepLevel,replaceWorkflowStep, isCompleteFormComponent,interfacenumber}) => {
    const [loading, setLoading] = useState(false);
    const [showMessage, setShowMessage] = useState('');
    const [messageModalVisible, setMessageModalVisible] = useState(false);
      const [signatureModalVisible, setSignatureModalVisible] = useState(false);
      const [selectedSignatureStep, setSelectedSignatureStep] = useState(null);
      const [isSignatureSaving, setIsSignatureSaving] = useState(false);
      const isConnected = useIsConnected();
 const handleSignatureSave = async (signatureData) => {
  let matchedWorkflowStep;
    try {
      setIsSignatureSaving(true);
      let selectedSignatureStep = item;

      // Generate UUID and get company ID
      const uuidNo = await generateUuidGlobal();
     

      // Create signature object
      const filename = `signature_${MathTruncHandler(selectedSignatureStep?.workorder_step_id)}.png`;
      const fileType = 'Signature';
      const signatureObj = {
        file_type: fileType,
        filename,
        content: signatureData.split(',')[1], // Remove base64 prefix
        work_order_id: sono,
        reference_id: MathTruncHandler(selectedSignatureStep?.workorder_step_id),
        reference_type: notesTagsTypes.work_order_step,
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: isConnected,
      };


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
      };

      // Update attachments list: Replace or Add
      const currentAttachments = item?.attachment_list || [];

      const signatureIndex = currentAttachments.findIndex(
        attachment => (attachment?.file_type || attachment?.filetype) === fileType
      );
      let updatedAttachments;
      // updatedAttachments = [signatureAttachment];
      if (signatureIndex !== -1) {
        // Replace existing signature
        updatedAttachments = [...currentAttachments];
        updatedAttachments[signatureIndex] = signatureAttachment;
      } else {
        // Add new signature
        updatedAttachments = [...currentAttachments, signatureAttachment];
      }
      // Sync both state and item.attachment_list
      if (item) {
        item.attachment_list = updatedAttachments;
      }
      const stepUpdate = {
        ...selectedSignatureStep,
        resallowAttachment: true,
        attachment_list: updatedAttachments,
      };


      // Check and complete step if needed
      const dataFlag = checkStepRules({
        item: stepUpdate,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: selectedSignatureStep?.type === ContentTypes.CHECKBOX ? false : true,
      });


      if (dataFlag) {
        // selectedSignatureStep.step_complete = 1;
        await completeStepLevel({
          ...stepUpdate,
          step_complete: 1,
        });
        await updateStepComplete(selectedSignatureStep?.workorder_step_id, false);
      } else{
        await completeStepLevel(stepUpdate);
      }
            // Save to API
      let apiResult = null;
      try {
        apiResult = await PostAttachMediaAsync(signatureAttachment);
      } catch (apiError) {
        console.error('API call failed (will retry later):', apiError);
        apiResult = { success: false };
      }

      // Mark step as allowing attachments and complete level
      // selectedSignatureStep.resallowAttachment = true;

      item= {...stepUpdate};

      // stop the execution if the sign is not for the form
      const signature_attribute = stepUpdate?.signature_attribute;

      matchedWorkflowStep =
        [...(it?.Workflows_steps ?? []), ...(it?.intial_Workflows_steps ?? [])]
          .find(step => step?.type === 'Complete Form');

      if ((!signature_attribute.master_form && signature_attribute.workflow) || !matchedWorkflowStep) {
        return;
      }

      // If this is a sign form step, automatically execute getSignFormMappings
      if (stepUpdate?.workflow_id && stepUpdate?.work_order_workflow_id) {
        try {
          // Extract base64 data from signature (remove data:image/png;base64, prefix if present)
          const signatureBase64 = signatureData?.includes('data:image/png;base64,')
            ? signatureData?.split('data:image/png;base64,')[1]
            : signatureData;

          const pdfResult = await getSignFormMappings(
            matchedWorkflowStep?.attachment_list,
            signatureBase64,
            sono,
            stepUpdate,
          );

          // If PDF was successfully updated with signatures, send it to API as attachment
          if (pdfResult && pdfResult.success && pdfResult.filePath && pdfResult.base64Data) {

            try {
              // Generate UUID for the PDF attachment
              const pdfUuid = await generateUuidGlobal();
              const companyId = await getUserFromStorageAsync('companyId');

              // Create PDF attachment object
              const pdfAttachment = {
                file_type: 'application/pdf',
                filename: pdfResult.fileName || 'signed_form.pdf',
                content: pdfResult.base64Data,
                work_order_id: sono,
                reference_id: MathTruncHandler(matchedWorkflowStep?.workorder_step_id),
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
              const pdfExistsIndex = matchedWorkflowStep?.attachment_list.findIndex(
                attachment => (attachment?.filename || attachment?.attachment_name) === pdfResult.fileName
              );
              let allAttachments;
              allAttachments = matchedWorkflowStep?.attachment_list || [];
              if (pdfExistsIndex !== -1) {
                allAttachments[pdfExistsIndex] = pdfAttachment;
              } else {
                allAttachments = [...allAttachments, pdfAttachment];
              }
              matchedWorkflowStep.attachment_list = allAttachments;

              // Send to API
              const result = await PostAttachMediaAsync(pdfAttachment);

              // Show success message

            } catch (apiError) {
              console.error('Error sending PDF attachment to API:', apiError);
            }
          } else if (pdfResult && !pdfResult.success) {
            console.error('PDF processing failed:', pdfResult.error);
          } else {
            //empty
          }

        } catch (error) {
          console.error('Error executing getSignFormMappings after signature save:', error);
        }
      }


    } catch (error) {
      console.error('Error saving signature:', error);
      Alert.alert(
        'Signature Saved Locally',
        'The signature was saved locally but there was an error. It will be synced when the connection is restored.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSignatureSaving(false);
      setSignatureModalVisible(false);
      setSelectedSignatureStep(null);
      if (item?.signature_attribute?.master_form) {
        matchedWorkflowStep
          ? onFormSubmit()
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

  const handleSignatureButtonPress = (step) => {
    setSelectedSignatureStep(step);
    setSignatureModalVisible(true);
  };

  const closeShowMessageModalhandler = () => {
  
            setMessageModalVisible(false);
            setShowMessage('');
          
  }

      const onFormSubmit = async () => {
        Keyboard.dismiss()
        setLoading(true);
        const matchedWorkflowStep =
          [...(it?.Workflows_steps ?? []), ...(it?.intial_Workflows_steps ?? [])]
            .find(step => step?.type === 'Complete Form');
        const {
          workflow_step_id: stepId,
          work_order_workflow_id: woworkflowId,
          workflow_id: workFlowId,
          workorder_step_id: wostepid,
        } = matchedWorkflowStep || {};
        if (!matchedWorkflowStep) {
          setShowMessage(
            'No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.'
          );
          setMessageModalVisible(true);
          setLoading(false);
          return;
        }
        let woItem = matchedWorkflowStep;
        const dataFlag = checkStepRules({
          item: woItem,
          flag: true,
          replaceWorkflowStep: replaceWorkflowStep,
          it: it,
          autoCheck: woItem?.type === ContentTypes.CHECKBOX ? false : true,
        });
    
        const masterFieldData = await getAllMasterfields();
        const localFields = masterFieldData?.filter(
          item => String(item?.field_type) === '1',
        );
        const calculationFields = masterFieldData?.filter(
          item =>
            String(item?.field_type) === '3',
        );
        const remoteFields = masterFieldData?.filter(
          item =>
            String(item?.field_type) === '2',
        );
        const formattedCalculationFields = [
          ...new Map(
            calculationFields.map(item => {
              const field = `[${item?.field_name}]`;
              return [field.toLowerCase(), field]; // key = lowercase, value = original
            })
          ).values()
        ].join(', ');
        setTimeout(async () => {
          try {
            let caliculation_data = {};
            if (isConnected) {
                caliculation_data = await getWoCaliculations(
                Number(interfacenumber),
                formattedCalculationFields,
              );
            }
            const response = await getPdfmapping_fields(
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
            );
    
            if (response?.success) {
              try {
                if (dataFlag && woItem.step_complete === 0) {
                  await completeStepLevel({...item, step_complete: 1});
                  await updateStepComplete(woItem?.workorder_step_id, false);
                }
                const uuid = await generateUuiduuidv4();
                const pdfData = response?.data[0];
                const fileName = `${pdfData?.name}`;
                const filedPath = `${pdfData?.path}`;
                const pdfContent = pdfData?.pdf || '';
     
                const attachmentPayload = {
                  file_type: 'application/pdf',
                  filename: fileName,
                  content: pdfContent,
                  work_order_id: sono,
                  reference_id: MathTruncHandler(wostepid),
                  reference_type: notesTagsTypes.work_order_step,
                  content_original: pdfContent,
                  uuid_uuid: uuid,
                  id: uuid,
                  isConnected,
                  pdfExists: matchedWorkflowStep?.attachment_list?.some(item =>
                    item?.file_path?.includes(filedPath),
                  ),
                };
     
                const mediaPayload = {
                  thumbnail: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content}`,
                  // thumbnail_original: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content_original}`,
                  'thumbnail-name': attachmentPayload.filename,
                  filename: attachmentPayload.filename,
                  file_path: `file://${filedPath}`,
                  original_file_path: `file://${filedPath}`,
                  file_type: attachmentPayload.file_type,
                };
                try {
                  await PostAttachMediaAsync({ ...attachmentPayload, ...mediaPayload });
                } catch (err) {
                  console.error('Error posting media attachment:', err);
                }
              } catch (err) {
                console.error('Error in PDF step processing:', err);
              }
            }
          } catch (error) {
          } finally {
            setLoading(false);
          }
        }, 500);

      };

        const getPdfmapping_fields = async (
    workorderId,
    step,
    workorder_workflow_id,
    workflow_id,
    wostepid,
    selectedstep,
    caliculation_data,
    localFields,
    calculationFields,
    remoteFields,
  ) => {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
    const division_id = await getUserFromStorageAsync(Strings.DIVISION_ID);
    try {
      // Execute main database fetches in parallel
      const [
        workOrder,
        workOrderWorkflowStep,
        workflowStepDetails,
        assignmentData,
        sponsorData,
      ] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order WHERE work_order_id = ?',
              [Number(workorderId)],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
              [
                Number(workorderId) ? Number(workorderId) : 0,
                Number(workorder_workflow_id)
                  ? Number(workorder_workflow_id)
                  : 0,
              ],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
              [step ? step : 0],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM assignment WHERE technician_code = ?',
              [techCode ? techCode : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM sponsor WHERE sponsor_id = ?',
              [sponsor_id ? sponsor_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              (_, err) => reject(err),
            );
          });
        }),
      ]);

      const workflowSteps = workOrderWorkflowStep?.map(item => {
        const attribute = JSON.parse(item?.attribute);
        return attribute[0];
      });

      // Fetch customer and contact data in parallel
      const [customerData, contactData] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM customer WHERE customer_id = ?',
              [workOrder.customer_id ? workOrder.customer_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              error => reject(error),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM contact WHERE contact_id = ?',
              [workOrder.contact_id ? workOrder.contact_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                  resolve(null);
                }
              },
              error => reject(error),
            );
          });
        }),
      ]);

      const [noteSummary] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM note WHERE work_order_id = ?',
              [Number(workorderId) ? Number(workorderId) : 0],
              (_, results) => {
                const rows = [];
                for (let i = 0; i < results.rows.length; i++) {
                  rows.push(results.rows.item(i));
                }
                resolve(rows);
              },
              (_, err) => reject(err),
            );
          });
        }),
      ]);
      const choicesRes = workOrderWorkflowStep?.flatMap(item => {
        try {
          const parsed = JSON.parse(item?.choice_attribute || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
          console.error('Error parsing choice_attribute:', error);
          return [];
        }
      });

      const equipmentData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT e.*
             FROM work_order_workflow wow
             INNER JOIN equipment e ON wow.equipment_id = e.equipment_id
             WHERE wow.work_order_workflow_id = ? 
             LIMIT 1`,
            [Number(workorder_workflow_id)],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      const manufacturerData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM manufacturer where manufacturer_code = ?`,
            [equipmentData?.manufacturer_code],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      const technicianData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM technician WHERE id = ?`,
            [techCode],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });
      const divisionData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM division WHERE division_id = ?`,
            [division_id],
            (_, result) => {
              if (result.rows.length > 0) {
                const data = {
                  ...result.rows.item(0),
                  name : result.rows.item(0)?.division_name
                }
                resolve(data);
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      let stepp = workflowSteps.find(item => item.workflow_step_id === step);
      let master_form = stepp['master_form'];
      let masterformArr = master_form;

      const mappingsFields = [];
      let pdfContent;
      let newFileName;
      let newFilePath;
      for (let master_form_id of masterformArr) {
        const mappings = await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT pdf_mapping_fields, original_path_url,name FROM master_form WHERE master_form_id = ?',
              [master_form_id.master_form_id],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                  setShowMessage('No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.');
                  setMessageModalVisible(true);
                  reject('No mapping found for the provided master_form_id');
                }
              },
              error => reject(error),
            );
          });
        });
        if (!mappings) {
          return {
            success: false,
            data: {},
            reason: `Mapping for sponsor ${sponsor_id} not found`,
          };
        }

        let pdfMappingFields;
        try {
          pdfMappingFields =
            typeof mappings.pdf_mapping_fields === 'string'
              ? JSON.parse(mappings.pdf_mapping_fields)
              : mappings.pdf_mapping_fields;
        } catch (error) {
          return {
            success: false,
            data: {},
            reason: 'Invalid JSON format in pdf_mapping_fields.',
          };
        }

        const folderName = 'ninepack';

        const externalDir =
          Platform.OS === 'android'
            ? RNFS.ExternalDirectoryPath
            : RNFS.DocumentDirectoryPath;
        const folderPath = `${externalDir}/${folderName}`;
        const originalFileName = 'original_' + mappings.name;
        const originalFilePath = `${folderPath}/${originalFileName}`;


        newFileName = 'original_' + `${MathTruncHandler(wostepid)}_${mappings.name}`;
        newFilePath = `${folderPath}/${newFileName}`;

        const originalExists = await RNFS.exists(originalFilePath);
        if (!originalExists) {

          return;
        }
        const newFileExists = await RNFS.exists(newFilePath);
        if (!newFileExists) {
          const originalBase64 = await RNFS.readFile(
            originalFilePath,
            'base64',
          );
          await RNFS.writeFile(newFilePath, originalBase64, 'base64');
        }
        const existingPdfDoc = await PDFDocument.load(
          await RNFS.readFile(newFilePath, 'base64'),
        );
        const form = existingPdfDoc.getForm();
        form
          .getFields()
          .filter(field => !field.getName()?.includes('.'))
          .forEach(async field => {
            const fieldName = field.getName();
            const textObj = form.getTextField(fieldName);
            if (!textObj) {
              console.warn(`No text field found for ${fieldName}`);
              return;
            }
            textObj.enableReadOnly();
            const matchedLocalField = localFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const matchedCalculationField = calculationFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const matchedRemoteField = remoteFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const masterData = JSON.parse(workOrder?.master_data)

            // If local field matched, get data based on table
            if (matchedLocalField) {
              let fieldValue;
              const sourceFieldName = matchedLocalField.field_name;
              switch (matchedLocalField?.table_name) {
                case 'customer':
                  fieldValue = customerData?.[sourceFieldName];
                  break;
                case 'work_order':
                  fieldValue = workOrder?.[sourceFieldName];
                  break;
                case 'contact':
                  fieldValue = contactData?.[sourceFieldName];
                  break;
                case 'assignment':
                  fieldValue = assignmentData?.[sourceFieldName];
                  break;
                case 'sponsor':
                  fieldValue = sponsorData?.[sourceFieldName];
                  break;
                case 'equipment':
                  fieldValue = equipmentData?.[sourceFieldName];
                  break;
                case 'technician':
                  fieldValue = technicianData?.[sourceFieldName];
                  break;
                case 'division':
                  fieldValue = divisionData?.[sourceFieldName];
                  break;
                case 'manufacturer':
                  fieldValue = manufacturerData?.[sourceFieldName];
                  break;
                default:
                  console.warn(
                    `Unhandled table name: ${matchedLocalField?.table_name} for field: ${fieldName}`,
                  );
                  break;
              }

              if (fieldValue !== undefined && fieldValue !== null) {
                const formattedLocalValue = formatIfDate(fieldValue);
                textObj.setText(String(formattedLocalValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            // If calculation field matched, use its value
            if (matchedCalculationField) {
              const calcValue =
                caliculation_data?.[matchedCalculationField?.field_name];
              if (calcValue !== undefined && calcValue !== null) {
                const formattedCalcValue = formatIfDate(calcValue);
                textObj.setText(String(formattedCalcValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            // If remote field matched, get data from maste_data in workorder
            if (matchedRemoteField) {
              const remoteValue =
                masterData?.[matchedRemoteField?.pdf_field];
              if (remoteValue !== undefined && remoteValue !== null) {
                const formattedRemoteValue = formatIfDate(remoteValue);
                textObj.setText(String(formattedRemoteValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            
          });

        form
          .getFields()
          .filter(field => field.getName()?.includes('.'))
          .forEach(async field => {
            const actual_name = field.getName();
            let fieldName = field.getName();
            let field_stepType;

            if (fieldName?.includes('.')) {
              const lastDotIndex = fieldName.lastIndexOf('.');
              const fieldBase = fieldName.substring(0, lastDotIndex);
              const fieldStepType = fieldName.substring(lastDotIndex + 1);

              fieldName = fieldBase;
              field_stepType = fieldStepType;
            } else {
              fieldName = fieldName;
            }
            const matchedStep = workflowSteps?.find(
              step =>
                step?.master_form_field?.trim().toLowerCase() ===
                fieldName?.trim().toLowerCase(),
            );

            if (!matchedStep) {
              console.warn(
                `Skipping field "${actual_name}" because matchedStep not found`,
              );
              return; // skip to next field
            }

            const stepId = matchedStep ? matchedStep?.workflow_step_id : null;

            const woStep = workOrderWorkflowStep.find(
              step => step?.workflow_step_id === stepId,
            );

            if (!woStep) {
              console.warn(
                `Skipping field "${actual_name}" because woStep not found`,
              );
              return;
            }

            const fieldType = field.constructor.name;

            try {
              if (fieldType === 'PDFTextField') {
                const textField = form.getTextField(actual_name);
                if (textField) {
                  await HandleUpdateFields(
                    textField,
                    woStep,
                    field_stepType,
                    noteSummary,
                    woStep?.work_order_workflow_step_id,
                  );
                } else {
                  console.warn(`Missing text field for ${actual_name}`);
                }
              } else if (fieldType === 'PDFCheckBox') {
                const checkBoxObj = form.getCheckBox(actual_name);
                let stepCompl;
                let matched_choice = [];
                if (field_stepType === 'CheckBox') {
                  stepCompl = String(woStep?.step_complete) === '1';
                } else {
                  const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                  matched_choice = choicesRes?.filter(
                    item =>
                      Number(item.workflow_step_choice_id) ===
                      Number(parsedChoiceResult?.choice_result) &&
                      item?.response?.toLowerCase() ===
                      field_stepType?.toLowerCase(),
                  );
                }
                if (checkBoxObj) {
                  await HandleUpdateCheckBox(
                    checkBoxObj,
                    matched_choice.length > 0 || stepCompl,
                    fieldName,
                  );
                } else {
                  console.warn(`Missing checkbox for ${actual_name}`);
                }
              } else if (fieldType === 'PDFDropdown') {
                const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                const dropdown = form.getDropdown(actual_name);
                const matched_choice = choicesRes?.filter(
                  item =>
                    Number(item.workflow_step_choice_id) ===
                    Number(parsedChoiceResult?.choice_result),
                );
                if (
                  dropdown &&
                  matched_choice?.length > 0 &&
                  matched_choice[0].response
                ) {
                  await Handledropdown(dropdown, matched_choice[0].response);
                } else {
                  console.warn(`Missing dropdown for ${actual_name}`);
                }
              }

              if (typeof field.getAcroField === 'function') {
                const acroField = field.getAcroField();
                if (acroField && typeof acroField.setFlag === 'function') {
                  acroField.setFlag('ReadOnly', false);
                } else {
                  console.warn(
                    `AcroField missing or invalid for field ${field.getName()}`,
                  );
                }
              } else {
                console.warn(
                  `field.getAcroField() is not a function for field ${field.getName()}`,
                );
              }
            } catch (error) {
              // Handle field errors if needed
            }
          });

        const updatedPdfBytes = await existingPdfDoc.save({
          useObjectStreams: false,
          defaultUpdateAppearances: true,
        });

        const updatedPdfBase64 =
          Buffer.from(updatedPdfBytes).toString('base64');
        pdfContent = updatedPdfBase64;
        await RNFetchBlob.fs.writeFile(newFilePath, updatedPdfBase64, 'base64');
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: mappings?.name,
            filePath: newFilePath,
            // pdfMappingFields: pdfMappingFields,
            // mappingPdf: mappings.pdf,
            workorder: sono,
            replaceWorkflowStep: replaceWorkflowStep,
            it: it,
            workflow_step_id: step,
            workorder_workflow: workorder_workflow_id,
            workflow_id: workflow_id,
            item: selectedstep,
            completeStepLevel,
          },
        });
      }
      // return true;
      mappingsFields.push({
        workflows: workflowStepDetails,
        name: newFileName,
        path: newFilePath,
        pdf: pdfContent,
        // field_values: pdfMappingFields,
      });
      return {success: true, data: mappingsFields};
    } catch (error) {
      // return false;
      return {success: false, data: {}, reason: error.message};
    }
  }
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


  const ViewFormComponent = () => {
    if (loading) {
      return (
        <TouchableOpacity>
          <View
            style={styles.signatureLoadingContainer}>
            <View
              style={styles.singnatureLoadingInnerView}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          </View>
        </TouchableOpacity>
      )
    } else {
      return (
        <View>
          <TouchableOpacity
            onPress={onFormSubmit}>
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
          </TouchableOpacity>
        </View>
      )
    }
  }

  const SignatureComponent = () => {
      return (
          <View style={styles.contentCenterWithRow}>
                                   {item?.signature_attribute?.master_form === true &&
                                     <View style={styles.pr10}>
                                       <ViewFormComponent/>
                                     </View>
                                   }
                                   <View>
                                     <TouchableOpacity   
                                      disabled={loading}
                                      onPress={() => handleSignatureButtonPress(item)}>
                                       <View
                                         style={styles.signOffWorkflowContainer(loading)}>
                                         <View
                                           style={styles.signOffWorkflowInnerContainer}>
                                           <Text
                                             style={styles.viewFormTxt}>
                                             {item?.signature_attribute?.master_form ? 'Sign Form' : item?.signature_attribute?.workflow ? 'Sign Workflow'
                                               : ''}
                                           </Text>
                                           <View style={styles.ml6}>
                                             <SignatureIcon width={18} height={18} />
                                           </View>
                                         </View>
                                       </View>
                                     </TouchableOpacity>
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
      {loading && (<Modal
        visible={loading}
        transparent
      >
 
      </Modal>)}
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