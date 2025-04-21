import React, {useState, useEffect, useRef} from 'react';
import {StyleSheet, Text, Alert, Platform} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import {ComPDFKit, CPDFReaderView} from '@compdfkit_pdf_sdk/react_native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {PDFDocument} from 'pdf-lib';
import RNFS from 'react-native-fs';

import {addWorkFlowNotesAsync} from '../services/NotesService';
import {ReadFilesFromLocalStorage} from '../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';
import {
  generateUuidGlobal,
  generateUuiduuidv4,
  useUuid,
} from '../services/Uuid';
import {notesTagsTypes} from '../utils/constants';
import CommonHeader from '../utils/CommonHeader';
import {useTabData} from '../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../components/atoms/useIsConnected';
import {
  PostAttachMediaAsync,
  UpdateWorkorderstep,
} from '../services/WorkFlowService';
import {NonRequiredStepRules} from '../screens/workflow/NonRequiredStepRules';
import {updateStepComplete} from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import OverlayLoader from '../utils/OverlayLoader';

const PdfComView = ({route, navigation}) => {
  const {
    workorder,
    workflow_step_id,
    workorder_workflow,
    workflow_id,
    item: selectedStep,
    // areAllCompeted,
    // updateSoftCheck,
  } = route.params;
  const uuid_id = useUuid();
  const isConnected = useIsConnected();
  const {saveFlagForTabRender} = useTabData();
  const [versionCode, setVersionCode] = useState('');
  const [softRelaodCheck, setSoftRelaodCheck] = React.useState(false);
  const [filedPath, setFiledPath] = useState(null);
  const [pdfMap, setPdfMap] = useState(false);
  const readerRef = useRef();
  const [loading, setLoading] = React.useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    getVersionCode();
    initialize();
  }, []);

  useEffect(() => {
    const filePath = route?.params?.filePath;

    if (filePath) {
      setFiledPath(filePath);
    } else {
      Alert.alert('Error', 'File path not provided.');
    }
  }, [route?.params?.filePath]);

  const getVersionCode = async () => {
    try {
      const version = await ComPDFKit.getVersionCode();
      setVersionCode(version);
    } catch (error) {}
  };

  const initialize = async () => {
    try {
      let result;
      if (Platform.OS === 'android') {
        result = await ComPDFKit.init_(
          'dueMW+21tn4qk++laZlyH0477qEaiTEAcIZOwb2MK0nvlx2Ma9z0hd8tLT/ouH2l2dfEtab6PNZMqtHorPk/rla/Rdkrrbvw6g5hfKqlPFIaXTUEmuzUvmFAkQt12EA1HfXv2I8DygDQNTjnd8E/LrC3SqMihEHT2YZNtpfhlesAQ+bW4Ytv6rxNoljQXNv+3/WrxKmB0DhFUfBGdIs3MPE6A9U/gqVI4bWNMZVgJA+LW48PO5XQ+c5wf5F26acrumW/MeKmSqmY6c4NRTlVjznzndktpZ36LtSwzqmMkqoBZvO0eKO4LeN3o2xLT3nU0MQkdU+5RymAGdt2/y8FPGu0lH1oY17eVN2TRW5amzq6yHdbumV7yD3uDoNyv1yNFeu/qwJCXwfQSMrEkYBArjp4SHChYx8u/oF5JQrFiq/DnaVTj93oOdnGa3il6PSre4Xo4UCt7xVXRRmpGhsepGYXK7+h2F8qVRgQFykDUiWK6iUs5LvtizjQo7zSgMst4YdoNhfCV/x7M8LoFXyjIZOoyuvojwaOoRV5T4NIaEgG0Z0AwqRzMd38wpXiQDeyG95pqnSVAGJBXa4B+I1KENbW9DWqn+4PK3vXv245koSR0vAwPLqpxtHu+C6tGcuQVZFBsI1J09OUazLGhVTOjPt2JW7dJZtnkk/Shi3pwoZyn14LVDaRyeTwaq9gMmhOAhxyCMBxMdC0GCfL5eVMPbQInAzP7miltqn2pQssUjUZIza+mxVMtFjDit1ypxm7JXHYTwgfOO8UC/fGMC3aQBMuax8dgdpd3zPcom/tKyljvuSQeDkPEhDXJhI07gXOYI8j1E9fUdjLpAsvfLYak8WXGtOcWp3U4o5zeycLXe8=',
        );
      } else {
        result = await ComPDFKit.init_(
          '1PLZCzClssHJLEeQrIaMCNPMXxKWbylcZHMEvdLi9hAQEv/b8i9YbUC7Up5U/LsiTCx67NZXdWs4e5/UfjcjM9JoMy06IhhyP0ExtURcww42qIThO3Vl2yP+T4zdzaGEQluNXICt2Y3ZQxysOuHH0j8/z8lxpro5hlI/7wB5HbmpSh0tgljWp6xmMNK2PN18y6chqIFPo6gZNoEnQWcYObb/jjsZhaOJoFRWqwddCfjL+tlaO6nhv/jW00VLsBc9fJL5eFIOs1vmbF+FnmyyGTPGtvN6VSP3xEibQOouIhlpYLAYI8VESvyjqLdToEPmRiCtwQVQZTQMGpZ2laW8PK8kD+Q9C95FZo3W7DLPF5J41QbkSyEMs5ffPlNC3tbjoIrL3FsqhLgMXbIc7jTZFsD/3MsM7N4yVFpLCQ4sLfuzwnl0z9Lcwb4/70nJqxIW85O0QGnKeEiuBYUGp8ODzrmkLiq0ZlDhqUGOc2QgmYIC8sRgGgX5JHTjuHThCHGTBtWTLZAv/x3AGhRYzxcniAcwiPhmitzFT21UfM6yM4YYommsdpEAYEIurnL5+0pjIY2A9o7vFFdTFuhphCOIkBT9J+kNZLfU7A90Jb1p/G7UqhvNKE4QqZreNtV9KONmWov9TZA4vk0G4+FC9rbSiRMUV1ryaAhawcdJ+cxWma0lImIHj3L6HFIgMCGVmDVK48RlPL8TmbfKOzv4LiJvwWuV9a18HbxZydI24m2i1gAtY9g29lkoKl42/60YimlM1rtfnLPcCJuoBNlj12eq0FlNGJrQ8J+9WmX3PX6DyIbCo8z8ODaudUGDP0lPTK0ZuJj6zOAxMB7EYvSml654/Q==',
        );
      }
      console.log(result, 'result>>>>>');
      setIsInitialized(true);
    } catch (error) {}
  };

  // Pick a PDF file
  const pickPDFFile = async () => {
    try {
      const pickerResult = await DocumentPicker.pick({
        type: [DocumentPicker.types.pdf],
      });

      const config = ComPDFKit.getDefaultConfig({
        modeConfig: {
          initialViewMode: CPDFViewMode.ANNOTATIONS,
          availableViewModes: [CPDFViewMode.ANNOTATIONS],
        },
      });
      ComPDFKit.openDocument(pickerResult[0]?.uri, '', config);
    } catch (err) {}
  };

  const openSample = () => {
    const samplePDF =
      Platform.OS === 'android' ? `file://${filedPath}` : 'PDF_Document.pdf';
    const config = ComPDFKit.getDefaultConfig({});
    ComPDFKit.openDocument(samplePDF, '', config);
  };

  const onPageChanged = pageIndex => {};

  const saveDocument = () => {
    setLoading(true);
    updateDatabaseFields();
  };

  const extractFieldsFromPdfBase64 = async filePath => {
    try {
      // Step 1: Load the PDF document from the file path
      const existingPdfDoc = await PDFDocument.load(
        await RNFS.readFile(filePath, 'base64'),
      );

      // Step 2: Extract the form from the PDF
      const form = existingPdfDoc.getForm();

      // Step 3: Create an array to store extracted field information
      const extractedFieldsArray = [];

      // Step 4: Iterate through each field in the form
      form.getFields().forEach(field => {
        const fieldName = field.getName();
        const fieldType = field.constructor.name;

        let fieldValue = '';

        try {
          if (fieldType === 'PDFTextField') {
            fieldValue = field.getText() || '';
          } else if (fieldType === 'PDFCheckBox') {
            fieldValue = field.isChecked() ? 'checked' : 'unchecked';
          } else if (fieldType === 'PDFDropdown') {
            fieldValue = field.getSelected() || '';
          } else if (fieldType === 'PDFButton') {
            fieldValue = field.isPressed ? 'pressed' : 'not pressed';
          }

          extractedFieldsArray.push({
            key: fieldName,
            value: fieldValue,
            type: fieldType,
          });
        } catch (error) {}
      });

      // Step 5: Return the extracted field values as an array
      return extractedFieldsArray;
    } catch (error) {
      // Handle errors and return an empty array with the error reason
      return {success: false, data: [], reason: error.message};
    }
  };

  const updateDatabaseFields = async () => {
    try {
      setLoading(true);

      const uuid = await generateUuiduuidv4();
      const extractedFields = await extractFieldsFromPdfBase64(filedPath);

      const pdfMapping = await updatePdfmapping_fields(
        workorder,
        workflow_step_id,
        workorder_workflow,
        workflow_id,
        extractedFields,
        filedPath,
      );

      const pdfData = pdfMapping?.data?.[0];
      const fileName = `original_${selectedStep?.workorder_step_id}_${pdfData?.name}`;
      const pdfContent = pdfData?.pdf || '';

      setPdfMap(pdfMapping?.success);

      const attachmentPayload = {
        file_type: 'application/pdf',
        filename: fileName,
        content: pdfContent,
        work_order_id: workorder,
        reference_id: selectedStep?.workorder_step_id,
        reference_type: notesTagsTypes.work_order_step,
        content_original: pdfContent,
        uuid_uuid: uuid,
        id: uuid,
        isConnected,
        pdfExists: selectedStep?.attachment_list?.some(item =>
          item.file_path.includes(filedPath),
        ),
      };

      const mediaPayload = {
        thumbnail: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content}`,
        thumbnail_original: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content_original}`,
        'thumbnail-name': attachmentPayload.filename,
        filename: attachmentPayload.filename,
        file_path: `file://${filedPath}`,
        original_file_path: `file://${filedPath}`,
        file_type: attachmentPayload.file_type,
      };

      await PostAttachMediaAsync({...attachmentPayload, ...mediaPayload});

      saveFlagForTabRender(true);
      navigation.goBack();
    } catch (error) {
      console.error('Error in updateDatabaseFields:', {
        message: error.message,
        stack: error.stack,
      });
    } finally {
      setLoading(false);
    }
  };

  async function updatePdfmapping_fields(
    workorderId,
    step,
    workorder_workflow_id,
    workflow_id,
    jsonPdf,
    filedPath,
  ) {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
    try {
      // Execute main database fetches in parallel
      const [
        workOrder,
        workflowSteps,
        workOrderWorkflowStep,
        workflowStepDetails,
        assignmentData,
        sponsorData,
      ] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order WHERE work_order_id = ?',
              [workorderId],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_id = ?',
              [workflow_id],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
              [workorderId, workorder_workflow_id],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
              [step],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM assignment WHERE technician_code = ?',
              [techCode],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM sponsor WHERE sponsor_id = ?',
              [sponsor_id],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
      ]);

      // Fetch customer and contact data in parallel
      const [customerData, contactData] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM customer WHERE customer_id = ?',
              [workOrder.customer_id],
              (_, result) =>
                result.rows.length > 0
                  ? resolve(result.rows.item(0))
                  : reject([]),
              error => reject(error),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM contact WHERE contact_id = ?',
              [workOrder.contact_id],
              (_, result) =>
                result.rows.length > 0
                  ? resolve(result.rows.item(0))
                  : resolve([]),
              error => reject(error),
            );
          });
        }),
      ]);

      // Fetch choices and notes data in parallel
      const [choicesRes, noteSummary] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step_choice WHERE workflow_id = ?',
              [workflow_id],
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
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM note WHERE work_order_id = ?',
              [workOrder.work_order_id],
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

      let stepp = workflowSteps.find(item => item.workflow_step_id === step);
      let master_form = stepp['master_form'];
      let masterformArr = JSON.parse(master_form);
      const mappingsFields = [];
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
            typeof mappings?.pdf_mapping_fields === 'string'
              ? JSON.parse(mappings?.pdf_mapping_fields)
              : mappings?.pdf_mapping_fields;
        } catch (error) {
          return {
            success: false,
            data: {},
            reason: 'Invalid JSON format in pdf_mapping_fields.',
          };
        }

        if (!Array.isArray(pdfMappingFields)) {
          return {
            success: false,
            data: {},
            reason: 'pdf_mapping_fields must be an array.',
          };
        }

        for (const field of pdfMappingFields) {
          let fieldValue = '';

          const fieldName = field?.uuid;

          const updatedText =
            jsonPdf?.find(item => item?.key === fieldName)?.value?.toString() ??
            '';
          let data;
          let key = field?.field_name;
          let value = updatedText;

          switch (field?.table_name) {
            case 'customer':
              let customerId = customerData.customer_id;
              let conditions = {
                customer_id: customerId,
              }; // Use 'key' here
              data = await frameWhereCondition(conditions);
              await updateRecord(
                field?.table_name,
                field?.field_name,
                updatedText,
                data?.whereCondition,
                data?.whereArgs,
              );
              break;

            case 'work_order':
              let woid = workOrder.work_order_id;
              let workconditions = {
                work_order_id: woid,
              };
              data = await frameWhereCondition(workconditions);

              await updateRecord(
                field?.table_name,
                field?.field_name,
                updatedText,
                data?.whereCondition,
                data?.whereArgs,
              );
              break;

            case 'contact':
              let contactconditiions = {
                contact_id: contactData?.contact_id,
              };
              data = await frameWhereCondition(contactconditiions);
              await updateRecord(
                field?.table_name,
                field?.field_name,
                updatedText,
                data?.whereCondition,
                data?.whereArgs,
              );
              break;

            case 'assignment':
              let assignmentconditiions = {
                technician_code: assignmentData?.technician_code,
              };
              data = await frameWhereCondition(assignmentconditiions);
              await updateRecord(
                field?.table_name,
                field?.field_name,
                updatedText,
                data?.whereCondition,
                data?.whereArgs,
              );
              break;

            case 'sponsor':
              let sponsorconditiions = {
                sponsor_id: sponsorData?.sponsor_id,
              };
              data = await frameWhereCondition(sponsorconditiions);

              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data?.whereCondition,
                data?.whereArgs,
              );
              break;

            case 'workflow':
              let masterFieldName = '';
              if (
                ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
              ) {
                masterFieldName = field.field_name;
              } else {
                masterFieldName = field.name;
              }

              const matchedStep = workflowSteps.find(step => {
                let masterformArr = [];
                try {
                  if (typeof step.master_form_field === 'string') {
                    masterformArr = JSON.parse(step.master_form_field);
                  } else if (Array.isArray(step.master_form_field)) {
                    masterformArr = JSON.parse(step.master_form_field);
                  } else if (
                    typeof step.master_form_field === 'object' &&
                    step.master_form_field !== null
                  ) {
                    // Already an object but not in an array
                    masterformArr = [step.master_form_field];
                  }
                } catch (e) {}
                return (
                  Array.isArray(masterformArr) &&
                  masterformArr.some(f => f.field_name === masterFieldName)
                );
              });

              const stepId = matchedStep ? matchedStep?.workflow_step_id : null;

              const woStep = workOrderWorkflowStep.find(
                step => step.workflow_step_id === stepId,
              );
              // Update conditions to use 'key'
              if (field.step_type_field === 'Input Value') {
                if (updatedText != '') {
                  let Inputconditiions = {
                    work_order_workflow_step_id:
                      woStep?.work_order_workflow_step_id,
                  };
                  data = await frameWhereCondition(Inputconditiions);
                  await updateRecord(
                    'work_order_workflow_step',
                    'content_note',
                    updatedText,
                    data?.whereCondition,
                    data?.whereArgs,
                  );
                  woStep.content_note = updatedText;
                  const updatedObject = {
                    ...woStep,
                    workorder_step_id: woStep.work_order_workflow_step_id,
                  };

                  const uuidNo = await generateUuidGlobal();
                  await updatePdfInputdata(
                    updatedObject,
                    updatedText,
                    '',
                    uuidNo,
                  );
                }
                // let Inputconditiions = {
                //   work_order_workflow_step_id:
                //     woStep?.work_order_workflow_step_id,
                // };
                // data = await frameWhereCondition(Inputconditiions);
                // console.log(data,'datawhereconditions');
                // await updateRecord(
                //   'work_order_workflow_step',
                //   'content_note',
                //   updatedText,
                //   data?.whereCondition,
                //   data?.whereArgs,
                // );
              } else if (field.step_type_field === 'Comment') {
                let note;
                if (woStep) {
                  note = noteSummary?.find(
                    note =>
                      String(note?.reference_id) ===
                      String(woStep?.work_order_workflow_step_id),
                  );
                }
                const inpObj = {title: '', content: updatedText};
                if (!note) {
                  if (updatedText) {
                    await addWorkFlowNotesAsync(
                      0,
                      workOrder?.work_order_id,
                      workOrder?.work_order_id,
                      '',
                      inpObj,
                      notesTagsTypes.work_order_step,
                      workOrder?.customer_id,
                      undefined,
                      uuid_id,
                      true,
                      0,
                      notesTagsTypes.work_order_step,
                      woStep?.work_order_workflow_step_id,
                    );
                  }
                } else {
                  if (note?.notes != updatedText) {
                    await addWorkFlowNotesAsync(
                      note?.note_id,
                      workOrder?.work_order_id,
                      workOrder?.work_order_id,
                      '',
                      inpObj,
                      notesTagsTypes.work_order_step,
                      workOrder?.customer_id,
                      undefined,
                      uuid_id,
                      true,
                      note?.note_id,
                      notesTagsTypes.work_order_step,
                      woStep?.work_order_workflow_step_id,
                    );
                  }
                }
              } else if (field.step_type === 'Check Box') {
                if (updatedText === 'checked') {
                  await completeNonRequiredwoStep(woStep, false);
                }
              } else if (
                ['Yes', 'No', 'Selections Only'].includes(
                  field?.step_type_field,
                )
              ) {
                if (
                  field?.step_type_field === 'Yes' ||
                  field?.step_type_field === 'No'
                ) {
                  if (updatedText === 'checked') {
                    let choices;
                    if (['Yes', 'No'].includes(field?.step_type_field)) {
                      choices = choicesRes.find(
                        choic =>
                          choic.workflow_step_id === stepId &&
                          choic.response === field?.step_type_field,
                      );
                    } else {
                      const parts = field.name.split('_');
                      const optionPart = parts.pop();
                      choices = choicesRes.find(
                        choic =>
                          choic.workflow_step_id === stepId &&
                          choic.response === optionPart,
                      );
                    }

                    if (woStep && choices) {
                      if (updatedText === 'checked') {
                        const updatedObject = {
                          ...woStep,
                          workorder_step_id: woStep.work_order_workflow_step_id,
                        };
                        const uuidNo = await generateUuidGlobal();
                        await addinputFunction(
                          updatedObject,
                          choices['workflow_step_choice_id'],
                          'dropdown',
                          uuidNo,
                        );
                      }
                    }
                  }
                } else if (field?.step_type_field === 'Selections Only') {
                  let choices;
                  if (updatedText != '') {
                    choices = choicesRes.find(
                      choic =>
                        choic.workflow_step_id === stepId &&
                        choic.response === updatedText,
                    );
                  }

                  if (woStep && choices) {
                    if (updatedText != '') {
                      const updatedObject = {
                        ...woStep,
                        workorder_step_id: woStep.work_order_workflow_step_id,
                      };
                      const uuidNo = await generateUuidGlobal();
                      await addinputFunction(
                        updatedObject,
                        choices['workflow_step_choice_id'],
                        'dropdown',
                        uuidNo,
                      );
                    }
                  }
                }
              }
              break;
          }
          field.value = fieldValue;
        }

        try {
          // const folderName = 'ninepack';
          // const item = response.data[0];
          // const externalDir = RNFS.ExternalDirectoryPath;
          // const folderPath = `${externalDir}/${folderName}`;
          // const newFileName = `${selectedStep.work_order_workflow_step_id}_${item.name}`;
          // const newFilePath = `${folderPath}/${newFileName}`;

          const pdfContent = filedPath
            ? await ReadFilesFromLocalStorage(filedPath)
            : null;

          mappingsFields.push({
            workflows: workflowStepDetails,
            name: mappings.name,
            pdf: pdfContent
              ? pdfContent.toString()
              : mappings.pdf
              ? mappings.pdf.toString()
              : null,
            field_values: pdfMappingFields,
          });
        } catch (error) {}
      }

      return {success: true, data: mappingsFields};
    } catch (error) {
      return {success: false, data: {}, reason: error};
    }
  }

  const completeNonRequiredwoStep = async (item, stepFlag) => {
    try {
      // if (internetConnection) {
      try {
        await updateStepComplete(
          item?.work_order_workflow_step_id,
          stepFlag,
          '',
        );
      } catch (error) {}
      // }
    } catch (error) {}
  };

  const updateRecord = async (
    tableName,
    fieldName,
    value,
    whereCondition,
    whereArgs,
  ) => {
    // Dynamically construct the WHERE condition
    let whereClause = '';
    let whereArgsArray = [];

    // Check if whereCondition is an object, then convert it to SQL WHERE condition
    if (typeof whereCondition === 'object') {
      const whereKeys = Object.keys(whereCondition);
      whereClause = whereKeys.map(key => `${key} = ?`).join(' AND ');
      whereArgsArray = whereKeys.map(key => whereCondition[key]);
    } else {
      whereClause = whereCondition;
      whereArgsArray = whereArgs;
    }

    return new Promise((resolve, reject) => {
      const query = `UPDATE ${tableName} SET ${fieldName} = ? WHERE ${whereClause};`;
      db.transaction(tx => {
        tx.executeSql(
          query,
          [value, ...whereArgsArray], // Bind value and where condition arguments
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true, message: 'Record updated successfully.'});
            } else {
              resolve({success: false, message: 'No rows were updated.'});
            }
          },
          error => {
            reject({success: false, message: error.message});
          },
        );
      });
    });
  };

  const updatePdfInputdata = async (inputitem, addInput, inputFrom, uuidNO) => {
    try {
      if (inputFrom === 'dropdown') {
        inputitem.choice_result = addInput;
      }

      const res = await UpdateWorkorderstep({
        workorder_step_id: Number(inputitem?.work_order_workflow_step_id),
        workorder_id: Number(inputitem?.work_order_id),
        workorder_workflow_id: Number(inputitem?.work_order_workflow_id),
        content_note: inputFrom === 'dropdown' ? '' : addInput,
        choice_result: inputFrom === 'dropdown' ? addInput : '',
        uuid_id: uuidNO,
      });
    } catch (error) {}
  };
  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO) => {
    try {
      if (inputFrom === 'dropdown') {
        inputitem.choice_result = addInput;
      }
      await new Promise(async (resolve, reject) => {
        const res = await UpdateWorkorderstep({
          workorder_step_id: inputitem?.workorder_step_id,
          workorder_id: workorder,
          workorder_workflow_id: inputitem?.work_order_workflow_id,
          content_note: inputFrom === 'dropdown' ? '' : addInput,
          choice_result: inputFrom === 'dropdown' ? addInput : '',
          uuid_id: uuidNO,
        });

        db.transaction(tx => {
          tx.executeSql(
            'UPDATE work_order_workflow_step set content_note= ? , choice_result=? WHERE work_order_workflow_step_id = ?',
            ['', addInput, inputitem?.workorder_step_id],
            (_tx, res2) => {
              tx.executeSql(
                'SELECT * from work_order_workflow_step',
                [],
                (_tx2, res) => {
                  for (let i = 0; i < res.rows.length; i++) {}
                  resolve();
                },
                error => {
                  reject(error);
                },
              );
            },
            error => {
              reject(error);
            },
          );
        });
        const NonReq = NonRequiredStepRules(selectedStep);
        if (NonReq) {
          const uuidNo = await generateUuiduuidv4();
          updateStepComplete(inputitem?.workorder_step_id, false, uuidNo);
          item.step_complete = 1;
          setSoftRelaodCheck(!softRelaodCheck);
        } else {
          const uuidNo = await generateUuiduuidv4();
          const res = await updateStepComplete(
            inputitem?.workorder_step_id,
            true,
            uuidNo,
          );
          item.step_complete = 0;
          setSoftRelaodCheck(!softRelaodCheck);
        }

        let hasTriggered = false;

        const contentNote = inputitem?.content_note.trim(); // Get the trimmed content

        // if (!hasTriggered && (contentNote === '' || contentNote !== '')) {
        //   const result = areAllCompeted(it);
        //   updateSoftCheck(result);
        //   hasTriggered = true;
        // }
      });
    } catch (error) {}
  };

  const frameWhereCondition = async conditions => {
    const keys = Object.keys(conditions);

    const whereCondition = keys.map(key => `${key} = ?`).join(' AND ');

    const whereArgs = keys.map(key => conditions[key]);

    return {whereCondition, whereArgs};
  };

  // Handle button press for saving document

  const config = ComPDFKit.getDefaultConfig({});

  if (!isInitialized || !filedPath) {
    return (
      <SafeAreaView
        style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>Loading PDF...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{flex: 1}}>
      {loading && <OverlayLoader visible={true} />}
      <CommonHeader
        title="Pdf Screen"
        onBackPress={() => {
          navigation.goBack();
          pdfMap && saveFlagForTabRender(true);
        }}
      />
      <CPDFReaderView
        ref={readerRef}
        document={`file:///${filedPath}`}
        onPageChanged={onPageChanged}
        saveDocument={saveDocument}
        configuration={config}
        style={{flex: 1}}
        onError={error => console.error('Error loading PDF:', error)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  appBar: {
    height: 56,
    backgroundColor: '#FAFCFF',
    elevation: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  mediumTitle: {
    fontSize: 16,
  },
  body2: {
    textAlign: 'center',
    fontSize: 12,
  },
  scaffold: {
    flex: 1,
  },
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    flex: 1,
  },
  funItem: {
    height: 56,
    justifyContent: 'center',
    textAlign: 'center',
  },
  dividingLine: {
    height: 0.5,
    backgroundColor: '#4D333333',
    width: '100%',
  },
  buttom: {
    flex: 1,
    justifyContent: 'flex-end',
  },
});

export default PdfComView;
