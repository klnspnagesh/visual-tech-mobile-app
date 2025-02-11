// import {Text, SafeAreaView, Alert} from 'react-native';
// import React, {useEffect, useRef, useState} from 'react';
// import {
//   ComPDFKit,
//   CPDFReaderView,
//   CPDFViewMode,
// } from '@compdfkit_pdf_sdk/react_native';
// import {Platform} from 'react-native';
// import {PDFDocument} from 'pdf-lib';
// import RNFS from 'react-native-fs';

// const PdfViewer = ({navigation, route}) => {
//   const {
//     filePath,
//     workorder,
//     workflow_step_id,
//     workorder_workflow,
//     workflow_id,
//   } = route.params;

//   console.log(route.params, 'route.params');
//   const [isInitialized, setIsInitialized] = useState(false);
//   const pdfReaderRef = useRef(null);
//   const [versionCode, setVersionCode] = useState('2.0.3');

//   useEffect(() => {
//     console.log('Component initialized');
//     const initializeSDK = async () => {
//       await initialize();
//       setIsInitialized(true);
//     };

//     initializeSDK();
//     getVersionCode();
//   }, []);

//   const getVersionCode = async () => {
//     try {
//       const version = await ComPDFKit.getVersionCode();

//       setVersionCode(version);
//       console.log('Version code:', version);
//     } catch (error) {
//       console.error('Error getting version code:', error);
//     }
//   };

//   const initialize = async () => {
//     try {
//       console.log('Initialization started');
//       const androidLicense = 'Njc2M2I4ZDA0ZDZmNA==';
//       const iosLicense = 'Njc2M2I4ZDA0ZDZmNA==';

//       let result = await ComPDFKit.initialize(androidLicense, iosLicense);
//       console.log('ComPDFKit initialized:', result);

//       if (Platform.OS === 'android') {
//         try {
//           console.log('Platform is Android');
//           result = await ComPDFKit.init_(
//             'PWzfSl5UMI3RAPs6b5h9LETCX8xemaYD2o1E4OyaP5VJRV0pBquIS8FkYwD2SlCBBZob/WaLCpfYDX4BzgPS+6gLbM4vhwXOYkVgBUlvkdMTJ/2BKC6RiTf8K2sutaBu/wgSodjH+xw17tmpispOsP9mVX9/hKEHNbt5fidnY4N7ABOBoPeD1IFnmtNaGxh9k176WmgesXIuA0f9akFo+h5EBPMuOmjl4vMV9peeZyip7o3iV6zaPzXLVHpQpUe+k6j15k6AxYYBpLHYak9rLMIjKCyllyrYP6jfE0GTETRhxQGWGi6+gEs+1WEP5OwEwCRxsNNVA+1D4m8Kz0X6Gq8kD+Q9C95FZo3W7DLPF5LotlUpx09bPCtN6LD/iukRtyLf1tr111ccfxflzSt1UB6dFX3juDKf+bihG+rbYM3LLN7iLSJ6SXaDB98Jp4+r0bFU0D2cen3MPKa/3TlAVMO5dDLEvJRqlqo5YlMYUblUE43Hg8MoKrtHXJPFH0osBnM6JWXDZNY5lvzCKFZt7AxUBX0Uob7DSkAD2cfeKPfN5igw/IniK2mCZYWL5yrxruWUsi7Y1yO1rvPFQ7giwf+g6q0Mn4WRvkUyxJh6UyaJu6/65jo+nP3TJoobT/zR2ECs1SruMV+A+UprGOvKxIPaOkIeYAWJtfMDdxEwdCGa69vAmqkWgJSAdXKTYLqgyr+aDe7mImhiZ9HZgdmBowD+CNheLFvO+DBM+WpMVWr5eGZnhPKVcIXkB1C2s1cxTEfyrGdwb0O/DGO9cNKYaJJRIo1CXDveSyTARylxZ8E=',
//           );
//         } catch (e) {
//           console.log('erroratpdf>>>', e);
//         }
//         console.log('ComPDFKit initialized:>>>>>', result);
//       } else {
//         console.log('Platform is iOS');
//         result = await ComPDFKit.init_(
//           'PWzfSl5UMI3RAPs6b5h9LETCX8xemaYD2o1E4OyaP5VJRV0pBquIS8FkYwD2SlCBBZob/WaLCpfYDX4BzgPS+6gLbM4vhwXOYkVgBUlvkdMTJ/2BKC6RiTf8K2sutaBu/wgSodjH+xw17tmpispOsP9mVX9/hKEHNbt5fidnY4N7ABOBoPeD1IFnmtNaGxh9k176WmgesXIuA0f9akFo+h5EBPMuOmjl4vMV9peeZyip7o3iV6zaPzXLVHpQpUe+k6j15k6AxYYBpLHYak9rLMIjKCyllyrYP6jfE0GTETRhxQGWGi6+gEs+1WEP5OwEwCRxsNNVA+1D4m8Kz0X6Gq8kD+Q9C95FZo3W7DLPF5LotlUpx09bPCtN6LD/iukRtyLf1tr111ccfxflzSt1UB6dFX3juDKf+bihG+rbYM3LLN7iLSJ6SXaDB98Jp4+r0bFU0D2cen3MPKa/3TlAVMO5dDLEvJRqlqo5YlMYUblUE43Hg8MoKrtHXJPFH0osBnM6JWXDZNY5lvzCKFZt7AxUBX0Uob7DSkAD2cfeKPfN5igw/IniK2mCZYWL5yrxruWUsi7Y1yO1rvPFQ7giwf+g6q0Mn4WRvkUyxJh6UyaJu6/65jo+nP3TJoobT/zR2ECs1SruMV+A+UprGOvKxIPaOkIeYAWJtfMDdxEwdCGa69vAmqkWgJSAdXKTYLqgyr+aDe7mImhiZ9HZgdmBowD+CNheLFvO+DBM+WpMVWr5eGZnhPKVcIXkB1C2s1cxTEfyrGdwb0O/DGO9cNKYaJJRIo1CXDveSyTARylxZ8E=',
//         );
//       }
//       console.log('ComPDFKit initialized with license:', result);
//     } catch (error) {
//       console.error('Error initializing ComPDFKit:', error);
//     }
//   };

//   var config = ComPDFKit.getDefaultConfig({
//     modeConfig: {
//       initialViewMode: CPDFViewMode.VIEWER,
//       availableViewModes: [CPDFViewMode.VIEWER, CPDFViewMode.ANNOTATIONS],
//     },
//   });
//   //   const saveDocument = (documentPath, documentData) => {
//   //     Alert.alert('saved the doc')
//   //     console.log(documentPath, documentData,
//   //         'documentPath, documentData'
//   //     )

//   //   //  updateDatabaseFields();

//   // }

//   const saveDocument = async () => {
//     try {
//       if (pdfReaderRef.current) {
//         console.log('pdfReaderRef', pdfReaderRef); // Check what is returned from the save

//         // Trigger save on the ref and get the result

//         // console.log('Document Saved', `Saved Path: ${saveResult.path}`);
//       } else {
//         console.warn('PDF Reader ref is not available');
//       }
//     } catch (error) {
//       console.error('Error saving document:', error);
//       Alert.alert(
//         'Save Failed',
//         'There was an error while saving the document.',
//       );
//     }
//   };

//   const extractFieldsFromPdfBase64 = async filePath => {
//     console.log('filePath,', filePath);
//     try {
//       // Step 1: Load the PDF document from the file path
//       const existingPdfDoc = await PDFDocument.load(
//         await RNFS.readFile(filePath, 'base64'),
//       );

//       // Step 2: Extract the form from the PDF
//       const form = existingPdfDoc.getForm();

//       // Step 3: Create an array to store extracted field information
//       const extractedFieldsArray = [];

//       // Step 4: Iterate through each field in the form
//       form.getFields().forEach(field => {
//         const fieldName = field.getName();
//         const fieldType = field.constructor.name;

//         let fieldValue = ''; // Default value for the field

//         try {
//           // Handle different field types
//           if (fieldType === 'PDFTextField') {
//             fieldValue = field.getText() || ''; // Get text from text fields
//           } else if (fieldType === 'PDFCheckBox') {
//             fieldValue = field.isChecked() ? 'checked' : 'unchecked'; // Get checkbox state
//           } else if (fieldType === 'PDFDropdown') {
//             fieldValue = field.getSelected() || ''; // Get selected value from dropdowns
//           } else if (fieldType === 'PDFButton') {
//             fieldValue = field.isPressed ? 'pressed' : 'not pressed'; // Example for buttons
//           }

//           // Push field details into the array
//           extractedFieldsArray.push({
//             key: fieldName,
//             value: fieldValue,
//             type: fieldType,
//           });
//         } catch (error) {
//           console.error(`Error processing field "${fieldName}":`, error);
//         }
//       });

//       // Step 5: Return the extracted field values as an array
//       return extractedFieldsArray;
//     } catch (error) {
//       // Handle errors and return an empty array with the error reason
//       console.error('Error processing PDF:', error.message);
//       return {success: false, data: [], reason: error.message};
//     }
//   };

//   const updateDatabaseFields = async () => {
//     try {
//       const jsonPdf = await extractFieldsFromPdfBase64(filePath);
//       console.log('jsonPdf', jsonPdf);
//       updatePdfmapping_fields(
//         workorder,
//         workflow_step_id,
//         workorder_workflow,
//         workflow_id,
//         jsonPdf,
//       );
//     } catch (error) {
//       console.error('Error processing the PDF:', error);
//     }
//   };

//   async function updatePdfmapping_fields(
//     workorderId,
//     step,
//     workorder_workflow_id,
//     workflow_id,
//     jsonPdf,
//   ) {
//     const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
//     const techCode = await getUserFromStorageAsync(Strings.TECH_ID);

//     try {
//       // Execute main database fetches in parallel
//       const [
//         workOrder,
//         workflowSteps,
//         workOrderWorkflowStep,
//         workflowStepDetails,
//         assignmentData,
//         sponsorData,
//       ] = await Promise.all([
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM work_order WHERE work_order_id = ?',
//               [workorderId],
//               (_, results) => resolve(results.rows.item(0)),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM workflow_step WHERE workflow_id = ?',
//               [workflow_id],
//               (_, results) => resolve(results.rows.raw()),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
//               [workorderId, workorder_workflow_id],
//               (_, results) => resolve(results.rows.raw()),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
//               [step],
//               (_, results) => resolve(results.rows.item(0)),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM assignment WHERE technician_code = ?',
//               [techCode],
//               (_, results) => resolve(results.rows.item(0)),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM sponsor WHERE sponsor_id = ?',
//               [sponsor_id],
//               (_, results) => resolve(results.rows.item(0)),
//               (_, err) => reject(err),
//             );
//           });
//         }),
//       ]);

//       // Fetch customer and contact data in parallel
//       const [customerData, contactData] = await Promise.all([
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM customer WHERE customer_id = ?',
//               [workOrder.customer_id],
//               (_, result) =>
//                 result.rows.length > 0
//                   ? resolve(result.rows.item(0))
//                   : reject('No customer found'),
//               error => reject(error),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM contact WHERE contact_id = ?',
//               [workOrder.contact_id],
//               (_, result) =>
//                 result.rows.length > 0
//                   ? resolve(result.rows.item(0))
//                   : reject('No contact found'),
//               error => reject(error),
//             );
//           });
//         }),
//       ]);

//       // Fetch choices and notes data in parallel
//       const [choicesRes, noteSummary] = await Promise.all([
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM workflow_step_choice WHERE workflow_id = ?',
//               [workflow_id],
//               (_, results) => {
//                 const rows = [];
//                 for (let i = 0; i < results.rows.length; i++) {
//                   rows.push(results.rows.item(i));
//                 }
//                 resolve(rows);
//               },
//               (_, err) => reject(err),
//             );
//           });
//         }),
//         new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT * FROM note WHERE work_order_id = ?',
//               [workOrder.work_order_id],
//               (_, results) => {
//                 const rows = [];
//                 for (let i = 0; i < results.rows.length; i++) {
//                   rows.push(results.rows.item(i));
//                 }
//                 resolve(rows);
//               },
//               (_, err) => reject(err),
//             );
//           });
//         }),
//       ]);

//       let stepp = workflowSteps.find(item => item.workflow_step_id === step);
//       let master_form = stepp['master_form'];
//       let masterformArr = JSON.parse(master_form);
//       const mappingsFields = [];
//       for (let master_form_id of masterformArr) {
//         const mappings = await new Promise((resolve, reject) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               'SELECT pdf_mapping_fields, original_path_url,name FROM master_form WHERE master_form_id = ?',
//               [master_form_id.master_form_id],
//               (_, result) => {
//                 if (result.rows.length > 0) {
//                   resolve(result.rows.item(0));
//                 } else {
//                   reject('No mapping found for the provided master_form_id');
//                 }
//               },
//               error => reject(error),
//             );
//           });
//         });

//         if (!mappings) {
//           return {
//             success: false,
//             data: {},
//             reason: `Mapping for sponsor ${sponsor_id} not found`,
//           };
//         }
//         let pdfMappingFields;
//         try {
//           pdfMappingFields =
//             typeof mappings.pdf_mapping_fields === 'string'
//               ? JSON.parse(mappings.pdf_mapping_fields)
//               : mappings.pdf_mapping_fields;
//         } catch (error) {
//           return {
//             success: false,
//             data: {},
//             reason: 'Invalid JSON format in pdf_mapping_fields.',
//           };
//         }

//         if (!Array.isArray(pdfMappingFields)) {
//           return {
//             success: false,
//             data: {},
//             reason: 'pdf_mapping_fields must be an array.',
//           };
//         }

//         for (const field of pdfMappingFields) {
//           let fieldValue = '';
//           const fieldName = field?.uuid;

//           const updatedText =
//             jsonPdf?.find(item => item?.key === fieldName)?.value?.toString() ??
//             '';
//           let data;

//           let key = field.field_name; // 'key' is declared but not used
//           let value = updatedText;

//           switch (field?.table_name) {
//             case 'customer':
//               let customerId = customerData.customer_id;
//               let conditions = {
//                 customer_id: customerId,
//               }; // Use 'key' here
//               data = await frameWhereCondition(conditions);
//               await updateRecord(
//                 field?.table_name,
//                 field.field_name,
//                 updatedText,
//                 data.whereCondition,
//                 data.whereArgs,
//               );
//               break;

//             case 'work_order':
//               let woid = workOrder.work_order_id;
//               let workconditions = {
//                 work_order_id: woid,
//               };
//               data = await frameWhereCondition(workconditions);

//               await updateRecord(
//                 field?.table_name,
//                 field.field_name,
//                 updatedText,
//                 data.whereCondition,
//                 data.whereArgs,
//               );
//               break;

//             case 'contact':
//               let contactconditiions = {
//                 contact_id: contactData?.contact_id,
//               };
//               data = await frameWhereCondition(contactconditiions);
//               await updateRecord(
//                 field?.table_name,
//                 field.field_name,
//                 updatedText,
//                 data.whereCondition,
//                 data.whereArgs,
//               );
//               break;

//             case 'assignment':
//               let assignmentconditiions = {
//                 technician_code: assignmentData?.technician_code,
//               };
//               data = await frameWhereCondition(assignmentconditiions);
//               await updateRecord(
//                 field?.table_name,
//                 field.field_name,
//                 updatedText,
//                 data.whereCondition,
//                 data.whereArgs,
//               );
//               break;

//             case 'sponsor':
//               let sponsorconditiions = {
//                 sponsor_id: sponsorData?.sponsor_id,
//               };
//               data = await frameWhereCondition(sponsorconditiions);

//               await updateRecord(
//                 field?.table_name,
//                 field.field_name,
//                 updatedText,
//                 data.whereCondition,
//                 data.whereArgs,
//               );
//               break;

//             case 'workflow':
//               let masterFieldName =
//                 field.step_type_field !== 'Input Value'
//                   ? field.name.replace(/_[^_]*$/, '')
//                   : field.name;

//               const matchedStep = workflowSteps.find(
//                 step => step.master_form_field === masterFieldName,
//               );
//               const stepId = matchedStep ? matchedStep.workflow_step_id : null;

//               const woStep = workOrderWorkflowStep.find(
//                 step => step.workflow_step_id === stepId,
//               );
//               // Update conditions to use 'key'
//               if (field.step_type_field === 'Input Value') {
//                 let Inputconditiions = {
//                   work_order_workflow_step_id:
//                     woStep.work_order_workflow_step_id,
//                 };
//                 data = await frameWhereCondition(Inputconditiions);
//                 await updateRecord(
//                   'work_order_workflow_step',
//                   'content_note',
//                   updatedText,
//                   data.whereCondition,
//                   data.whereArgs,
//                 );
//               } else if (field.step_type_field === 'Comment') {
//                 let note;
//                 if (woStep) {
//                   note = noteSummary?.find(
//                     note =>
//                       String(note?.reference_id) ===
//                       String(woStep?.work_order_workflow_step_id),
//                   );
//                 }

//                 if (!note) {
//                   if (updatedText) {
//                     // const note = [
//                     //   {
//                     //     note_id: 0,
//                     //     workorder_id: workOrder.work_order_id,
//                     //     type: '',
//                     //     notes: updatedText,
//                     //     title: updatedText,
//                     //     reference_type: notesTagsTypes.work_order_step,
//                     //     reference_id: woStep?.work_order_workflow_step_id,
//                     //     created_by: '',
//                     //     created_date: '',
//                     //     modified_by: '',
//                     //     modified_date: '',
//                     //     uuid_id: '',
//                     //     transaction_id: 0,
//                     //     note_id: 0,
//                     //   },
//                     // ];
//                     const inpObj = {title: '', content: updatedText};

//                     await addWorkFlowNotesAsync(
//                       0,
//                       workOrder.work_order_id,
//                       workOrder.work_order_id,
//                       '',
//                       inpObj,
//                       undefined,
//                       workOrder.customer_id,
//                       undefined,
//                       uuid_id,
//                       true,
//                       true,
//                       undefined,
//                       0,
//                       notesTagsTypes.work_order_step,
//                       woStep?.work_order_workflow_step_id,
//                     );

//                     // await insertOrUpdateNotesToDb(
//                     //   note,
//                     //   false,
//                     //   workOrder.customer_id,
//                     // );
//                   }
//                 } else {
//                   if (updatedText != '' && note?.notes != updatedText) {
//                     await addWorkFlowNotesAsync(
//                       note.note_id,
//                       workOrder.work_order_id,
//                       workOrder.work_order_id,
//                       '',
//                       inpObj,
//                       undefined,
//                       workOrder.customer_id,
//                       undefined,
//                       uuid_id,
//                       true,
//                       false,
//                       undefined,
//                       0,
//                       notesTagsTypes.work_order_step,
//                       woStep?.work_order_workflow_step_id,
//                     );
//                   }
//                   // await updateRecord(
//                   //   'note',
//                   //   'notes',
//                   //   updatedText,
//                   //   data.whereCondition,
//                   //   data.whereArgs,
//                   // );
//                 }
//               } else if (
//                 ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
//               ) {
//                 if (updatedText === 'checked') {
//                   let choices;
//                   if (['Yes', 'No'].includes(field?.step_type_field)) {
//                     choices = choicesRes.find(
//                       choic =>
//                         choic.workflow_step_id === stepId &&
//                         choic.response === field?.step_type_field,
//                     );
//                   } else {
//                     const parts = field.name.split('_');
//                     const optionPart = parts.pop();
//                     choices = choicesRes.find(
//                       choic =>
//                         choic.workflow_step_id === stepId &&
//                         choic.response === optionPart,
//                     );
//                   }

//                   if (woStep && choices) {
//                     if (updatedText === 'checked') {
//                       const updatedObject = {
//                         ...woStep,
//                         workorder_step_id: woStep.work_order_workflow_step_id,
//                       };
//                       await addinputFunction(
//                         updatedObject,
//                         choices['workflow_step_choice_id'],
//                         'dropdown',
//                       );

//                       // console.log(updatedText, 'updatedTextchecked');
//                       // let choicesconditiions = {
//                       //   work_order_workflow_step_id:
//                       //     woStep.work_order_workflow_step_id,
//                       // };
//                       // data = await frameWhereCondition(choicesconditiions);

//                       // await updateRecord(
//                       //   'work_order_workflow_step',
//                       //   'choice_result',
//                       //   choices['workflow_step_choice_id'],
//                       //   data.whereCondition,
//                       //   data.whereArgs,
//                       // );
//                     }
//                   }
//                 }
//               }

//               break;
//           }

//           field.value = fieldValue;
//         }

//         try {
//           const pdfContent = mappings.original_path_url
//             ? await ReadFilesFromLocalStorage(mappings.original_path_url)
//             : null;

//           mappingsFields.push({
//             workflows: workflowStepDetails,
//             name: mappings.name,
//             pdf: pdfContent
//               ? pdfContent.toString()
//               : mappings.pdf
//               ? mappings.pdf.toString()
//               : null,
//             field_values: pdfMappingFields,
//           });
//         } catch (error) {
//           console.error('Error reading file from local storage:', error);
//         }
//       }
//       console.log('mappingsFields', mappingsFields);
//       return {success: true, data: mappingsFields};
//     } catch (error) {
//       console.log('error', error);
//       return {success: false, data: {}, reason: error};
//     }
//   }
//   console.log(filePath, 'filePath', isInitialized);
//   return (
//     <SafeAreaView style={{flex: 1}}>
//       {isInitialized ? (
//         <CPDFReaderView
//           // ref={pdfReaderRef}
//           document={`file://${filePath}`}
//           // saveDocument={saveDocument} // Trigger saveDocument when needed
//           // configuration={config}
//           style={{flex: 1}}
//         />
//       ) : (
//         <Text>Initializing...</Text>
//       )}
//     </SafeAreaView>
//   );
// };

// export default PdfViewer;

// // import React, {Component} from 'react';
// // import DocumentPicker from 'react-native-document-picker';
// // import {
// //   StyleSheet,
// //   Text,
// //   View,
// //   TouchableOpacity,
// //   SafeAreaView,
// //   Platform,
// // } from 'react-native';
// // import {ComPDFKit} from '@compdfkit_pdf_sdk/react_native';

// // export default class PdfViewer extends Component {
// //   constructor(props) {
// //     super(props);
// //     console.log('Constructor initialized');
// //     this.state = {
// //       versionCode: '2.0.3',
// //     };
// //     this.initialize();
// //     this.getVersionCode();
// //   }

// //   async getVersionCode() {
// //     try {
// //       const version = await ComPDFKit.getVersionCode();
// //       this.setState({
// //         versionCode: version,
// //       });
// //       console.log('Version code:', version);
// //     } catch (error) {
// //       console.error('Error getting version code:', error);
// //     }
// //   }

// //   async initialize() {
// //     try {
// //       console.log('Initialization started');
// //       const androidLicense = 'Njc2M2I4ZDA0ZDZmNA==';
// //       const iosLicense = 'Njc2M2I4ZDA0ZDZmNA==';

// //       let result = await ComPDFKit.initialize(androidLicense, iosLicense);
// //       console.log('ComPDFKit initialized:', result);

// //       if (Platform.OS === 'android') {
// //         console.log('Platform is Android');
// //         result = await ComPDFKit.init_(
// //           'PWzfSl5UMI3RAPs6b5h9LETCX8xemaYD2o1E4OyaP5VJRV0pBquIS8FkYwD2SlCBBZob/WaLCpfYDX4BzgPS+6gLbM4vhwXOYkVgBUlvkdMTJ/2BKC6RiTf8K2sutaBu/wgSodjH+xw17tmpispOsP9mVX9/hKEHNbt5fidnY4N7ABOBoPeD1IFnmtNaGxh9k176WmgesXIuA0f9akFo+h5EBPMuOmjl4vMV9peeZyip7o3iV6zaPzXLVHpQpUe+k6j15k6AxYYBpLHYak9rLMIjKCyllyrYP6jfE0GTETRhxQGWGi6+gEs+1WEP5OwEwCRxsNNVA+1D4m8Kz0X6Gq8kD+Q9C95FZo3W7DLPF5LotlUpx09bPCtN6LD/iukRtyLf1tr111ccfxflzSt1UB6dFX3juDKf+bihG+rbYM3LLN7iLSJ6SXaDB98Jp4+r0bFU0D2cen3MPKa/3TlAVMO5dDLEvJRqlqo5YlMYUblUE43Hg8MoKrtHXJPFH0osBnM6JWXDZNY5lvzCKFZt7AxUBX0Uob7DSkAD2cfeKPfN5igw/IniK2mCZYWL5yrxruWUsi7Y1yO1rvPFQ7giwf+g6q0Mn4WRvkUyxJh6UyaJu6/65jo+nP3TJoobT/zR2ECs1SruMV+A+UprGOvKxIPaOkIeYAWJtfMDdxEwdCGa69vAmqkWgJSAdXKTYLqgyr+aDe7mImhiZ9HZgdmBowD+CNheLFvO+DBM+WpMVWr5eGZnhPKVcIXkB1C2s1cxTEfyrGdwb0O/DGO9cNKYaJJRIo1CXDveSyTARylxZ8E=',
// //         );

// //         console.log('Platform is Android 11111');
// //       } else {
// //         console.log('Platform is iOS');
// //         result = await ComPDFKit.init_(
// //           'PWzfSl5UMI3RAPs6b5h9LETCX8xemaYD2o1E4OyaP5VJRV0pBquIS8FkYwD2SlCBBZob/WaLCpfYDX4BzgPS+6gLbM4vhwXOYkVgBUlvkdMTJ/2BKC6RiTf8K2sutaBu/wgSodjH+xw17tmpispOsP9mVX9/hKEHNbt5fidnY4N7ABOBoPeD1IFnmtNaGxh9k176WmgesXIuA0f9akFo+h5EBPMuOmjl4vMV9peeZyip7o3iV6zaPzXLVHpQpUe+k6j15k6AxYYBpLHYak9rLMIjKCyllyrYP6jfE0GTETRhxQGWGi6+gEs+1WEP5OwEwCRxsNNVA+1D4m8Kz0X6Gq8kD+Q9C95FZo3W7DLPF5LotlUpx09bPCtN6LD/iukRtyLf1tr111ccfxflzSt1UB6dFX3juDKf+bihG+rbYM3LLN7iLSJ6SXaDB98Jp4+r0bFU0D2cen3MPKa/3TlAVMO5dDLEvJRqlqo5YlMYUblUE43Hg8MoKrtHXJPFH0osBnM6JWXDZNY5lvzCKFZt7AxUBX0Uob7DSkAD2cfeKPfN5igw/IniK2mCZYWL5yrxruWUsi7Y1yO1rvPFQ7giwf+g6q0Mn4WRvkUyxJh6UyaJu6/65jo+nP3TJoobT/zR2ECs1SruMV+A+UprGOvKxIPaOkIeYAWJtfMDdxEwdCGa69vAmqkWgJSAdXKTYLqgyr+aDe7mImhiZ9HZgdmBowD+CNheLFvO+DBM+WpMVWr5eGZnhPKVcIXkB1C2s1cxTEfyrGdwb0O/DGO9cNKYaJJRIo1CXDveSyTARylxZ8E=',
// //         );
// //       }
// //       console.log('ComPDFKit initialized with license:', result);
// //     } catch (error) {
// //       console.error('Error initializing ComPDFKit:', error);
// //     }
// //   }

// //   openSample() {
// //     try {
// //       const samplePDF =
// //         Platform.OS === 'android'
// //           ? 'file:///android_asset/EveryFlexiWarranty.pdf'
// //           : 'PDF_Document.pdf';

// //       const config = ComPDFKit.getDefaultConfig({});
// //       ComPDFKit.openDocument(samplePDF, '', config);
// //     } catch (error) {
// //       console.error('Error opening sample PDF:', error);
// //     }
// //   }

// //   pickPDFFile() {
// //     try {
// //       DocumentPicker.pick({
// //         type: [DocumentPicker.types.pdf],
// //       }).then(res => {
// //         const config = ComPDFKit.getDefaultConfig({});
// //         ComPDFKit.openDocument(res[0]?.uri, '', config);
// //       });
// //     } catch (error) {
// //       console.error('Error picking document:', error);
// //     }
// //   }

// //   render() {
// //     return (
// //       <SafeAreaView style={{flex: 1}}>
// //         <View style={styles.scaffold}>
// //           <View style={styles.appBar}>
// //             <Text style={styles.mediumTitle}>
// //               DEMO ComPDFKit PDF SDK for ReactNative
// //             </Text>
// //           </View>
// //           <View style={styles.container}>
// //             <TouchableOpacity onPress={() => this.openSample()}>
// //               <View style={styles.funItem}>
// //                 <Text style={{fontWeight: 'bold'}}>Open Sample</Text>
// //               </View>
// //             </TouchableOpacity>

// //             <View style={styles.dividingLine} />

// //             <TouchableOpacity onPress={() => this.pickPDFFile()}>
// //               <View style={styles.funItem}>
// //                 <Text style={{fontWeight: 'bold'}}>Pick Document</Text>
// //               </View>
// //             </TouchableOpacity>

// //             <View style={styles.buttom}>
// //               <Text style={styles.body2}>
// //                 DEMO ComPDFKit for{' '}
// //                 {Platform.OS === 'android' ? 'Android' : 'iOS'}{' '}
// //                 {this.state.versionCode}
// //               </Text>
// //             </View>
// //           </View>
// //         </View>
// //       </SafeAreaView>
// //     );
// //   }
// // }

// // const styles = StyleSheet.create({
// //   appBar: {
// //     height: 56,
// //     backgroundColor: '#FAFCFF',
// //     elevation: 4,
// //     flexDirection: 'row',
// //     justifyContent: 'space-between',
// //     alignItems: 'center',
// //     padding: 16,
// //   },
// //   mediumTitle: {
// //     fontSize: 16,
// //   },
// //   body2: {
// //     textAlign: 'center',
// //     fontSize: 12,
// //   },
// //   scaffold: {
// //     flex: 1,
// //     backgroundColor: '#FFF',
// //   },
// //   container: {
// //     flex: 1,
// //     justifyContent: 'center',
// //     alignItems: 'center',
// //   },
// //   funItem: {
// //     padding: 20,
// //     backgroundColor: '#EEE',
// //     marginBottom: 10,
// //     borderRadius: 5,
// //   },
// //   dividingLine: {
// //     height: 1,
// //     backgroundColor: '#CCC',
// //     width: '80%',
// //     marginVertical: 10,
// //   },
// // });



import { View, Text } from 'react-native'
import React from 'react'

const PdfViewer = () => {
  return (
    <View>
      <Text>PdfViewer</Text>
    </View>
  )
}

export default PdfViewer