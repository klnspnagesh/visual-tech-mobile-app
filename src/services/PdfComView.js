import React, {useState, useEffect, useRef} from 'react';
import {StyleSheet, Text, Alert, View, Platform, BackHandler, PermissionsAndroid} from 'react-native';
import {ComPDFKit, CPDFAnnotationType, CPDFConfigTool, CPDFReaderView, CPDFThemeMode, CPDFToolbarAction, CPDFToolbarMenuAction, CPDFViewMode} from '@compdfkit_pdf_sdk/react_native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {PDFDocument} from 'pdf-lib';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import { Buffer } from 'buffer';
import {addWorkFlowNotesAsync, deleteNoteAsync} from '../services/NotesService';
import {ReadFilesFromLocalStorage, downloadAttachmentToCache} from '../services/LocalDeviceStorage';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';
import {
  generateUuidGlobal,
  generateUuiduuidv4,
  useUuid,
} from '../services/Uuid';
import {ContentTypes, notesTagsTypes} from '../utils/constants';
import CommonHeader from '../utils/CommonHeader';
import useIsConnected from '../components/atoms/useIsConnected';
import {
  updateLocalDbWorkOrderStep,
  UpdateWorkorderstep,
} from '../services/WorkFlowService';
import { uploadMediaToBlob } from '../services/AttachmentServices';
import {NonRequiredStepRules} from '../screens/workflow/NonRequiredStepRules';
import { updateStepComplete} from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import OverlayLoader from '../utils/OverlayLoader';
import {checkStepRules} from '../screens/workflow/CheckStepRules';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import { MathTruncHandler, MathTruncStringHandler, idVariants } from '../components/MathTruncHandler';
import Colors from '../utils/Colors';
import CreateWoSaveDiscardModal from '../screens/workorder/workorder/modals/CreateWoSaveDiscardModal';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { processWorkflowCompletion } from '../screens/workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowAsyncStore from '../screens/workflow/WorkflowStore/stores/WorkflowAsyncStore';
import { getAll, getOne } from '../screens/workflow/WorkFlowUtils/viewFormUtils';
import { useLoginDetailsStore } from '../store/globalStore';
import {theme} from '../theme';
import CheckRing from '../assets/Images/CheckRing.svg';
import { useFontSize } from '../components/FontSizeContext';
import { setPdfViewerOpen } from './PdfViewFlag';
import { initComPDF, isComPDFInitialized } from '../utils/ComPDFService';
import { pdf_view_test_ids } from '../utils/AutomationTestId';
import PdfShareOptionsModal from '../components/organisms/PdfShareOptionsModal';
import { findStepForField, isFormMarkerField, readFormMarkers } from '../utils/pdfFormMarkers';
import { sendEstimateProposalEmailAsync } from './EstimateService';

// Above this size, view mode opens the PDF as-is instead of flattening it
// with pdf-lib in JS (see preparePdf).
const MAX_FLATTEN_BYTES = 10 * 1024 * 1024;

const PdfComView = ({route, navigation}) => {
  const {
    workorder,
    workflow_step_id,
    workorder_workflow,
    workflow_id,
    item: selectedStep,
    assignmentId,
    estimateId,
  } = route.params;
  const uuid_id = useUuid();
  const isConnected = useIsConnected();
  const {fontSize} = useFontSize();
  const share_icon = require('../assets/Images/Shareimg.png')
  const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);
  const [versionCode, setVersionCode] = useState('');
  const [softRelaodCheck, setSoftRelaodCheck] = React.useState(false);
  const [filedPath, setFiledPath] = useState(null);
  const readerRef = useRef();
  const pendingNavigationRef = useRef(null);
  const allowNavigationRef = useRef(false);
  const [loading, setLoading] = React.useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showMessage, setShowMessage] = React.useState('');
  const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [shareOptionsModalVisible, setShareOptionsModalVisible] = useState(false);

  useEffect(() => {
    setPdfViewerOpen(true);
    getVersionCode();
    return () => {
      setPdfViewerOpen(false);
    };
  }, []);

  useEffect(() => {
    validatePdfLicense();
  }, [route?.params?.filePath]);

  const validatePdfLicense = async () => {
    if (!isComPDFInitialized()) {
      await initComPDF()
      Alert.alert("PDF Service Unavailable","The PDF service couldn't be initialized. Tap Retry to try again.", [{onPress: preparePdf,text:"Retry",}])
    } else {
      preparePdf();
    }
  }
  
  const preparePdf = async () => {

    const filePath = route?.params?.filePath;
    navigation.setOptions({
      gestureEnabled: false,
    });
    if (!filePath) {
      Alert.alert('Error', 'File path not provided.');
      return;
    }
    const isViewMode = route?.params?.action === 'view';
    setLoading(true);
    try {
      let localPath = filePath;

      if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
        const urlSegment = filePath.split('?')[0].split('/').pop();
        const rawName = route?.params?.fileName || urlSegment || 'attachment';
        const cacheName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
        const baseDir = Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;
        const cachedPath = `${baseDir}/ninepack/${cacheName}`;
        const exists = await RNFS.exists(cachedPath);
        localPath = exists ? cachedPath : await downloadAttachmentToCache(filePath, cacheName);
      }

      if (!isViewMode) {
        setFiledPath(localPath);
        return;
      }

      // In view mode, flatten into a SEPARATE file so the original
      // (editable) PDF at localPath is never overwritten.
      let viewPath = localPath;
      try {
        // pdf-lib parses the whole file in JS from a base64 string (~1.33x the
        // file size, then copied again on save). For big documents — AI manuals
        // are often 30-40 MB catalogues with no form fields — that takes minutes
        // or exhausts memory, so view them as-is; ComPDFKit is already readerOnly.
        const { size } = await RNFS.stat(localPath);
        if (Number(size) > MAX_FLATTEN_BYTES) {
          setFiledPath(localPath);
          return;
        }
        const base64 = await RNFS.readFile(localPath, 'base64');
        const pdfDoc = await PDFDocument.load(base64);
        const form = pdfDoc.getForm();
        try { form.deleteXFA(); } catch (e) { console.error('No XFA found'); }
        try { form.flatten(); } catch (e) { console.error('Flatten failed', e); }
        const pdfBytes = await pdfDoc.save({
          useObjectStreams: false,
          updateFieldAppearances: true,
        });
        const updatedBase64 = Buffer.from(pdfBytes).toString('base64');

        const dotIndex = localPath.lastIndexOf('.');
        viewPath = dotIndex !== -1
          ? `${localPath.slice(0, dotIndex)}_view${localPath.slice(dotIndex)}`
          : `${localPath}_view.pdf`;
        await RNFS.writeFile(viewPath, updatedBase64, 'base64');
      } catch (e) {
        console.error('PDF flatten error:', e);
        viewPath = localPath;
      }

      setFiledPath(viewPath);
    } catch (err) {
      console.error('[PdfComView] preparePdf failed:', err);
      Alert.alert('Error', 'Failed to download PDF for viewing.');
    } finally {
      setLoading(false);
    }
  };
  const getVersionCode = async () => {
    try {
      const version = await ComPDFKit.getVersionCode();
      setVersionCode(version);
    } catch (error) {}
  };

  const onAndroidBackPress = () => {
    handleBackButton();
    return true;
  };

  useEffect(() => {
    let backHandler;

    // ANDROID
    if (Platform.OS === 'android') {
      backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        onAndroidBackPress
      );
    }
    return () => {
      backHandler?.remove();
    };
  }, []);

  const onPageChanged = pageIndex => {};

  const validateAddInputStepValues = ({
    allTextInputFields,
    workflowSteps,
    setShowMessage,
    setMessageModalVisible,
  }) => {
    try {
      const errorSteps = [];
      for (const field of allTextInputFields) {
        const name = field.getName();
        const value = field.getText()?.trim() ?? '';

        if (!name?.includes('.') || value === '') continue;
        const dotIndex = name.lastIndexOf('.');
        if (dotIndex === -1) continue;

        const fieldName = name.slice(0, dotIndex);
        const stepType = name.slice(dotIndex + 1);
        if (stepType !== 'InputValue') continue;
        const normalizedFieldName = fieldName.trim().toLowerCase();

        const matchedStep = workflowSteps?.find(
          step =>
            step?.master_form_field?.trim().toLowerCase() === normalizedFieldName
        );
        if (!matchedStep) continue;

        const isGeneralTextField =
          matchedStep.numeric_type === 'General Fields' &&
          ['Text Input', 'Email input'].includes(matchedStep.numeric_unit);
        if (!isGeneralTextField) {
          const isValidNumber = /^\d+(\.\d+)?$/.test(value);
          if (!isValidNumber) {
            errorSteps.push({ fieldName, fieldValue: value });
          }
        }
      }
      if (errorSteps.length > 0) {
        const stepsList = errorSteps
          .map((field, index) => `${index + 1}. ${field?.fieldName} : ${field?.fieldValue}`)
          .join('\n\n');
          
        setMessageModalVisible(true);
        setShowMessage(
          <View>
          <Text>
            <Text style={styles.messageModalText(fontSize)}>
              There should be only numeric values for the following step(s):
            </Text>
            {'\n'}
            {stepsList}
          </Text>
          </View>
        );

        return {
          success: false,
          reason: `There should be only numeric values for the following step(s): "${errorSteps.join(
            ', ',
          )}"`,
        };
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        reason: 'Unexpected error during input values validation',
      };
    }
  };

  const validateSingleYesNoSelection = ({
    form,
    groupedyesnoFieldsObj,
    workflowSteps,
    setShowMessage,
    setMessageModalVisible,
  }) => {
    try {

      // Find steps with multiple checked options
      const multipleCheckedFields = [];

      for (const field of form.getFields()) {
        if (isFormMarkerField(field.getName())) continue;
        let fieldName = field.getName();
        let field_stepType;

        if (fieldName?.includes('.')) {
          const lastDotIndex = fieldName.lastIndexOf('.');
          field_stepType = fieldName.substring(lastDotIndex + 1);
          fieldName = fieldName.substring(0, lastDotIndex);
        }

        if (field_stepType !== 'CheckBox') {
          const checkedCount =
            groupedyesnoFieldsObj[fieldName]?.filter(f => f.isChecked()).length ||
            0;

          if (checkedCount > 1) {
            const matchedYesNoStep = workflowSteps?.find(
              step =>
                step?.master_form_field?.trim().toLowerCase() ===
                fieldName?.trim().toLowerCase(),
            );

            if (matchedYesNoStep?.step_name) {
              multipleCheckedFields.push(matchedYesNoStep.step_name);
            }
          }
        }
      }

      // Show error if invalid selections exist
      if (multipleCheckedFields.length > 0) {
        const uniqueFields = [...new Set(multipleCheckedFields)];

        const stepsList = uniqueFields
          .map((field, index) => `${index + 1}. ${field}`)
          .join('\n\n');

        setShowMessage(
          <View>
          <Text>
            <Text style={styles.messageModalText(fontSize)}>
              You should only select one checkbox for the following step(s):
            </Text>
            {'\n'}
            {stepsList}
          </Text>
          </View>
        );

        setMessageModalVisible(true);

        return {
          success: false,
          reason: `multiple checkbox selections happened at: "${uniqueFields.join(
            ', ',
          )}"`,
        };
      }

      return { success: true };
    } catch (err) {
      console.error('validateSingleYesNoSelection error:', err);
      return {
        success: false,
        reason: 'Unexpected error during checkbox validation',
      };
    }
  };

  const validateDropdownSelections = ({
    allDropdownFields,
    workflowSteps,
    choicesRes,
    setShowMessage,
    setMessageModalVisible,
  }) => {
    try {
      const unmatchedDropdownFields = [];

      for (const field of allDropdownFields) {
        let dropDownFieldName = field.getName();

        if (dropDownFieldName?.includes('.')) {
          const lastDotIndex = dropDownFieldName.lastIndexOf('.');
          dropDownFieldName = dropDownFieldName.substring(0, lastDotIndex);
        }

        const matchedDropdownStep = workflowSteps?.find(
          step =>
            step?.master_form_field?.trim().toLowerCase() ===
            dropDownFieldName?.trim().toLowerCase(),
        );

        const selectedValue = field.getSelected() || [];

        const matchedDropdownChoice = choicesRes?.find(
          choic =>
            choic?.workflow_step_id ===
            matchedDropdownStep?.workflow_step_id &&
            choic?.response === selectedValue[0],
        );

        if (selectedValue?.length > 0 && !matchedDropdownChoice) {
          if (matchedDropdownStep?.step_name) {
            unmatchedDropdownFields.push(matchedDropdownStep.step_name);
          }
        }
      }

      if (unmatchedDropdownFields.length > 0) {
        const uniqueFields = [...new Set(unmatchedDropdownFields)];

        const stepsList = uniqueFields
          .map((field, index) => `${index + 1}. ${field}`)
          .join('\n\n');

        setShowMessage(
          <View>
          <Text>
            <Text style={styles.messageModalText(fontSize)}>
              Selected choices are not available for mentioned fields. Please pick a different option.
            </Text>
            {'\n'}
            {stepsList}
          </Text>
          </View>
        );

        setMessageModalVisible(true);

        return {
          success: false,
          reason: `The selected choice(s) for the dropdown field(s) doesnt exist: "${uniqueFields.join(
            ', ',
          )}"`,
        };
      }

      return { success: true };
    } catch (err) {
      console.error('validateDropdownSelections error:', err);
      return {
        success: false,
        reason: 'Unexpected error during dropdown validation',
      };
    }
  };

  const saveDocument = async () => {
    // const result = await readerRef.current?.save();
    // navigation.setOptions({
    //   gestureEnabled: false,
    // });
    setLoading(true);
    setTimeout(async () => {
      await updateDatabaseFields();
    }, 5000);
  };

  const extractFieldsFromPdfBase64 = async (
    filePath,
    fileName,
    workorderId,
    step,
    workorder_workflow_id
  ) => {
    const stepsById = useWorkflowDataStore.getState().stepsById;
    const updateStep = useWorkflowDataStore.getState().updateStep;
    try {
      try {
        // Execute main database fetches in parallel
        const [
          workOrder,
          workOrderWorkflowStep,
          workflowStepDetails,
        ] = await Promise.all([
          getOne(
            'SELECT * FROM work_order WHERE work_order_id = ?',
            [MathTruncStringHandler(workorderId)],
          ),
          getAll(
            'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
            [MathTruncStringHandler(workorderId), MathTruncStringHandler(workorder_workflow_id)],
          ),
          getOne(
            'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
            [step],
          ),
        ]);

        const workflowSteps = workOrderWorkflowStep?.map(item => {
          const attribute = JSON.parse(item?.attribute);
          return attribute[0];
        });

        // Fetch choices and notes data in parallel
        const noteSummary = await getAll(
          'SELECT * FROM note WHERE work_order_id = ?',
          [workOrder.work_order_id],
        );
        const choicesRes = workOrderWorkflowStep?.flatMap(item => {
          try {
            const parsed = JSON.parse(item?.choice_attribute || '[]');
            return Array.isArray(parsed) ? parsed : [];
          } catch (error) {
            console.error('Error parsing choice_attribute:', error);
            return [];
          }
        });

        // Step 1: Load the PDF document from the file path
        const existingPdfDoc = await PDFDocument.load(
          await ReactNativeBlobUtil.fs.readFile(filePath, 'base64'),
        );

        // Step 2: Extract the form from the PDF
        const form = existingPdfDoc.getForm();

        // Step 3: Create an array to store extracted field information
        const extractedFieldsArray = [];
        // Step 4: Iterate through each field in the form
        // Marker and table fields from the web Form Builder hold no step values,
        // but a PDF that still carries "__step_<id>" markers ties fields to steps.
        const markers = readFormMarkers(form);
        const allFields = form.getFields().filter(field => !isFormMarkerField(field.getName()));
        const allCheckBoxFields = [];
        const allDropdownFields = [];
        const allTextInputFields = [];

        for (const field of allFields) {
          const fieldType = field.constructor.name;

          if (fieldType === 'PDFCheckBox') {
            allCheckBoxFields.push(field);
          } else if (fieldType === 'PDFDropdown') {
            allDropdownFields.push(field);
          } else if (fieldType === 'PDFTextField') {
            allTextInputFields.push(field);
          }
        }

        const addInputValidationResult = validateAddInputStepValues({
          allTextInputFields,
          workflowSteps,
          setShowMessage,
          setMessageModalVisible,
        });
        if (!addInputValidationResult.success) {
          return addInputValidationResult;
        }
        const groupedyesnoFieldsObj = allCheckBoxFields.reduce((acc, field) => {
          const actual_name = field.getName();
          const [stepname, option] = actual_name.split('.');

          if (option !== 'CheckBox') {
            if (!acc[stepname]) acc[stepname] = [];
            acc[stepname].push(field);
          }
          return acc;
        }, {});

        // Defending multiple checks for yes/no fields
        const validationResult = validateSingleYesNoSelection({
          form,
          groupedyesnoFieldsObj,
          workflowSteps,
          setShowMessage,
          setMessageModalVisible,
        });

        if (!validationResult.success) {
          return validationResult;
        }

        // Ensuring dropdown selection is valid
        const dropdownValidationResult = validateDropdownSelections({
          allDropdownFields,
          workflowSteps,
          choicesRes,
          setShowMessage,
          setMessageModalVisible,
        });

        if (!dropdownValidationResult.success) {
          return dropdownValidationResult;
        }

        const processedFieldNames = new Set();
        allFields?.map(async field => {
          let fieldName = field.getName();
          const fieldType = field.constructor.name;
          let fieldValue = '';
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

          // Locked text fields (master data, signature and image slots, "__text"
          // fields) can't hold anything the technician typed; reading them back
          // would blank the step's content_note and un-complete the step.
          if (
            fieldType === 'PDFTextField' &&
            (field.isReadOnly() || field_stepType === 'Signature')
          ) {
            return;
          }

          const matchedStep = findStepForField(
            workflowSteps,
            markers,
            field.getName(),
            fieldName ?? '',
          );

          const stepId = matchedStep ? matchedStep?.workflow_step_id : null;

          const woStep = workOrderWorkflowStep.find(
            step => step?.workflow_step_id === stepId,
          );

          if (!woStep) return;

          try {
            if (fieldType === 'PDFTextField') {
              fieldValue = field.getText() || '';
              let matched_item = stepsById[woStep?.work_order_workflow_step_id]
              // const stepCompleted = await getStepComplete(matched_item?.workorder_step_id);
              const checkBoxStep = matched_item?.type === ContentTypes.CHECKBOX
              if (field_stepType === 'Note') {
                // handle note for the step
                let note;
                if (woStep) {
                  note = noteSummary?.find(
                    note =>
                      MathTruncStringHandler(note?.reference_id) ==
                      MathTruncStringHandler(woStep?.work_order_workflow_step_id),
                  );
                }
                const inpObj = {title: '', content: fieldValue, type: note?.type || ''};
                if (!note) {
                  if (fieldValue) {
                    // create note
                    await addWorkFlowNotesAsync(
                      null,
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
                  if (fieldValue === '') {
                    // delete note
                    const uuidNo = await generateUuiduuidv4();
                    const note_id =
                      matched_item?.notes?.workorder_workflow_step_notes[0]
                        ?.id ||
                      matched_item?.notes?.workorder_workflow_step_notes[0]
                        ?.note_id;
                    await deleteNoteAsync(Number(note_id), uuidNo);
                    const check = checkStepRules({
                      item: {
                        ...matched_item,
                        notes: {
                          workorder_workflow_step_notes: [],
                        },
                      },
                      autoCheck: true,
                    });
                    if (!check && !checkBoxStep) {
                      try {
                        await updateStepComplete(
                          matched_item?.workorder_step_id,
                          true,
                        );
                        woStep.step_complete = 1;
                      } catch (error) {}
                    }
                  } else if (fieldValue !== (note?.note ?? note?.notes)) {
                    // edit note
                    await addWorkFlowNotesAsync(
                      note?.uuid_id,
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
              } else {
                // handle content_note for the step
                if(woStep?.content_note == fieldValue){
                  return;
                }
                let Inputconditiions = {
                  work_order_workflow_step_id:
                    woStep?.work_order_workflow_step_id,
                };
                const data = await frameWhereCondition(Inputconditiions);
                await updateRecord(
                  'work_order_workflow_step',
                  'content_note',
                  fieldValue,
                  data?.whereCondition,
                  data?.whereArgs,
                );
                woStep.content_note = fieldValue;
                const updatedObject = {
                  ...woStep,
                  workorder_step_id: woStep.work_order_workflow_step_id,
                };

                const uuidNo = await generateUuidGlobal();
                await updatePdfInputdata(updatedObject, fieldValue, '', uuidNo);

                if (fieldValue !== '') {
                  matched_item = {...matched_item, content_note: fieldValue};
                } else {
                  matched_item = {...matched_item, content_note: ''};
                }
              }

              const check = checkStepRules({
                item: matched_item,
                autoCheck: true,
              });
              let newStepComplete;
              if (fieldValue !== '') {
                if (check) {
                  try {
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      false,
                    );
                    newStepComplete = 1;
                  } catch (error) {}
                }
              } else {
                if (!check && !checkBoxStep && matched_item?.step_complete != 0) {
                  try {
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      true,
                    );
                    newStepComplete = 0;
                  } catch (error) {}
                }
              }

              // Mirror NumericTypeComponent/RadioFormComponent's completeStepLevel
              // cascade so a note/content update that finishes the last
              // remaining step also completes the workflow.
              if (newStepComplete !== undefined) {
                const specificStep = {
                  ...matched_item,
                  step_complete: newStepComplete,
                };
                updateStep(matched_item?.workorder_step_id, specificStep);
                await processWorkflowCompletion({
                  specificStep,
                  sono: workorderId,
                  assignmentId,
                });
              }
            } else if (fieldType === 'PDFCheckBox') {
              let choices;
              choices = choicesRes?.find(
                choic =>
                  choic?.workflow_step_id === stepId &&
                choic?.response === field_stepType,
              );
              fieldValue = field.isChecked() ? 'checked' : 'unchecked';
              const existed_choice_result = woStep?.choice_result ? JSON.parse(woStep?.choice_result) : null;
              if(existed_choice_result?.choice_result == choices?.workflow_step_choice_id &&
               fieldValue === 'checked' && field_stepType !== 'CheckBox'){
                return;
              }
              
              let matched_item = stepsById[woStep?.work_order_workflow_step_id]
              
              // check functionality for Yes/No step type
              if (woStep && choices) {
                if (fieldValue === 'checked') {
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
                    {
                      ...matched_item,
                      choice_result: String(choices['workflow_step_choice_id']),
                    },
                  );
                  const check = checkStepRules({
                    item: {
                      ...matched_item,
                      choice_result: String(choices['workflow_step_choice_id']),
                    },
                    autoCheck: true,
                  });
                  check === true
                    ? await updateStepComplete(
                        matched_item?.workorder_step_id,
                        false,
                      )
                    : await updateStepComplete(
                        matched_item?.workorder_step_id,
                        true,
                      );

                  // Mirror RadioFormComponent/YesNoSelectionComponent's
                  // completeStepLevel cascade for this choice selection.
                  const specificStep = {
                    ...matched_item,
                    choice_result: String(choices['workflow_step_choice_id']),
                    step_complete: check === true ? 1 : 0,
                  };
                  updateStep(matched_item?.workorder_step_id, specificStep);
                  await processWorkflowCompletion({
                    specificStep,
                    sono: workorderId,
                    assignmentId,
                  });
                }
              }

              // check and uncheck functionality for CkeckBox step type
              if (field_stepType === 'CheckBox') {
                if((fieldValue === 'checked') === (woStep?.step_complete == 1)){
                  return;
                }
                const notRequiredStep = 
                matched_item?.step_required === false &&
                matched_item?.note_required === false && 
                matched_item?.image_required === false;

                const onlyStepRequired = 
                matched_item?.step_required === true &&
                matched_item?.note_required === false &&
                matched_item?.image_required === false;

                let newStepComplete;
                if (fieldValue === 'checked') {
                  const check = checkStepRules({
                    item: matched_item,
                    autoCheck: true,
                  });
                  if(notRequiredStep || onlyStepRequired){
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      false,
                    );
                    newStepComplete = 1;
                  }else{

                    if (check === true) {
                      await updateStepComplete(
                        matched_item?.workorder_step_id,
                        false,
                      );
                      newStepComplete = 1;
                    } else {
                      await updateStepComplete(
                        matched_item?.workorder_step_id,
                        true,
                      );
                      newStepComplete = 0;
                    }
                  }
                } else if (fieldValue === 'unchecked') {
                  await updateStepComplete(
                    matched_item?.workorder_step_id,
                    true,
                  );
                  newStepComplete = 0;
                }

                
                updateStep(matched_item?.workorder_step_id, { step_complete: newStepComplete });
                const specificStep = {
                  ...matched_item,
                  step_complete: newStepComplete,
                };
                await processWorkflowCompletion({
                  specificStep,
                  sono: workorderId,
                  assignmentId,
                });
              }

              // uncheck functionality for yes/no steps
              if (!['CheckBox'].includes(field_stepType)) {
                if (!processedFieldNames.has(fieldName)) {
                  processedFieldNames.add(fieldName);
                  const allUnchecked = groupedyesnoFieldsObj[fieldName].every(
                    field => !field.isChecked(),
                  );

                  if (allUnchecked) {
                    if(!woStep?.choice_result){
                      return;
                    }
                    const check = checkStepRules({
                      item: {...matched_item, choice_result: null},
                      autoCheck: true,
                    });
                    const updatedObject = {
                      ...woStep,
                      workorder_step_id: woStep?.work_order_workflow_step_id,
                      choice_result: null,
                    };
                    const uuidNo = await generateUuidGlobal();
                    await addinputFunction(
                      updatedObject,
                      null,
                      'dropdown',
                      uuidNo,
                      {...matched_item, choice_result: null},
                    );
                    if (!check) {
                      try {
                        await updateStepComplete(
                          matched_item?.workorder_step_id,
                          true,
                        );

                        // Mirror RadioFormComponent's completeStepLevel
                        // cascade so unselecting the last answer re-evaluates
                        // workflow completion.
                        const specificStep = {
                          ...matched_item,
                          choice_result: null,
                          step_complete: 0,
                        };
                        updateStep(matched_item?.workorder_step_id, specificStep);
                        await processWorkflowCompletion({
                          specificStep,
                          sono: workorderId,
                          assignmentId,
                        });
                      } catch (error) {}
                    }
                  }
                }
              }
            } else if (fieldType === 'PDFDropdown') {
              fieldValue = field.getSelected() || '';
              let choices;
              choices = choicesRes?.find(
                choic =>
                  choic?.workflow_step_id === stepId &&
                  choic?.response === fieldValue[0],
              );
              const existed_choice_result = JSON.parse(woStep?.choice_result);
              if (existed_choice_result?.choice_result == choices?.workflow_step_choice_id) {
                return;
              }
              let matched_item = stepsById[woStep?.work_order_workflow_step_id]
              
              if (fieldValue?.length > 0) {
                // check functionality for dropdown step
                const updatedObject = {
                  ...woStep,
                  workorder_step_id: woStep?.work_order_workflow_step_id,
                };
                const uuidNo = await generateUuidGlobal();
                await addinputFunction(
                  updatedObject,
                  choices['workflow_step_choice_id'],
                  'dropdown',
                  uuidNo,
                  {
                    ...matched_item,
                    choice_result: String(choices['workflow_step_choice_id']),
                  },
                );
                const check = checkStepRules({
                  item: {
                    ...matched_item,
                    choice_result: String(choices['workflow_step_choice_id']),
                  },
                  autoCheck: true,
                });
                check === true
                  ? await updateStepComplete(
                      matched_item?.workorder_step_id,
                      false,
                    )
                  : await updateStepComplete(
                      matched_item?.workorder_step_id,
                      true,
                    );

                // Mirror RadioFormComponent/MultipleChoiceComponent's
                // completeStepLevel cascade for this dropdown selection.
                const specificStep = {
                  ...matched_item,
                  choice_result: String(choices['workflow_step_choice_id']),
                  step_complete: check === true ? 1 : 0,
                };
                updateStep(matched_item?.workorder_step_id, specificStep);
                await processWorkflowCompletion({
                  specificStep,
                  sono: workorderId,
                  assignmentId,
                });
              } else if (fieldValue?.length <= 0 || fieldValue === '') {
                // uncheck functionality for dropdown step
                const check = checkStepRules({
                  item: {...matched_item, choice_result: null},
                  autoCheck: true,
                });
                const updatedObject = {
                  ...woStep,
                  workorder_step_id: woStep?.work_order_workflow_step_id,
                  choice_result: null,
                };
                const uuidNo = await generateUuidGlobal();
                await addinputFunction(
                  updatedObject,
                  null,
                  'dropdown',
                  uuidNo,
                  {...matched_item, choice_result: null},
                );
                if (!check) {
                  try {
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      true,
                    );

                    const specificStep = {
                      ...matched_item,
                      choice_result: null,
                      step_complete: 0,
                    };
                    updateStep(matched_item?.workorder_step_id, specificStep);
                    await processWorkflowCompletion({
                      specificStep,
                      sono: workorderId,
                      assignmentId,
                    });
                  } catch (error) {}
                }
              }
            } else if (fieldType === 'PDFButton') {
              fieldValue = field.isPressed ? 'pressed' : 'not pressed';
            }
          } catch (error) {}
        });
        const pdfContent = filedPath
          ? await ReadFilesFromLocalStorage(filedPath)
          : null;
        const mappingsFields = [];
        mappingsFields.push({
          workflows: workflowStepDetails,
          name: fileName,
          pdf: pdfContent,
          // field_values: pdfMappingFields,
        });
        // Step 5: Return the extracted field values as an array
        return {success: true, data: mappingsFields};
      } catch (error) {
        // Handle errors and return an empty array with the error reason.
        // Validation failures show their own message; this path didn't, so the
        // save silently stayed on the screen.
        console.error('[PdfComView] extractFieldsFromPdfBase64 failed:', error);
        setShowMessage(`Failed to read the PDF form: ${error?.message || 'Unknown error'}`);
        setMessageModalVisible(true);
        return {success: false, data: [], reason: error.message};
      }
    } catch (err) {}
  };

  // Server id of the PDF already attached to this step, so a re-save updates it
  // in place. Pending (not yet synced) uploads carry a uuid, not a server id.
  const findExistingPdfAttachmentId = async fileName => {
    const isServerId = id => Number.isFinite(Number(id)) && Number(id) > 0;
    const stepId = selectedStep?.workorder_step_id;
    const attachments =
      useWorkflowDataStore.getState().stepsById?.[stepId]?.attachment_list ??
      selectedStep?.attachment_list ??
      [];
    const pdfs = attachments.filter(att => att?.file_type?.includes('application/pdf'));
    const existing =
      pdfs.find(att => [att?.attachment_name, att?.file_name, att?.filename].includes(fileName)) ??
      pdfs[0];
    const listId = existing?.attachment_id ?? existing?.id;
    if (isServerId(listId)) return String(MathTruncStringHandler(listId));

    // The step snapshot can predate an earlier save in this session; fall back
    // to the local attachment table, matching what the server checks.
    try {
      const row = await getOne(
        'SELECT id FROM attachment WHERE file_name = ? AND reference_type = ? AND reference_id IN (?, ?)',
        [fileName, notesTagsTypes.work_order_step, ...idVariants(stepId)],
      );
      return isServerId(row?.id) ? String(MathTruncStringHandler(row.id)) : null;
    } catch (e) {
      return null;
    }
  };

  const updateDatabaseFields = async () => {
    try {
      setLoading(true);

      const uuid = await generateUuiduuidv4();

      const pdfMapping = await extractFieldsFromPdfBase64(
        filedPath,
        route?.params?.fileName,
        workorder,
        workflow_step_id,
        workorder_workflow,
      );

      if (pdfMapping?.success === false) {
        return;
      } else {
        const pdfData = pdfMapping?.data?.[0];
        const fileName = `${pdfData?.name}`;
        const _pdfContent = pdfData?.pdf || '';

        const existingPdfId = await findExistingPdfAttachmentId(fileName);
        const meta = {
          work_order_id:  MathTruncHandler(workorder),
          reference_id:   MathTruncHandler(selectedStep?.workorder_step_id),
          reference_type: notesTagsTypes.work_order_step,
          uuid_uuid:      uuid,
          file_name: fileName,
          pdf_exists: !!existingPdfId || selectedStep?.attachment_list?.some(item =>
            item.file_type?.includes('application/pdf'),
          ),
          // Re-saving a form re-uploads the same file name, which the server
          // rejects as "Filename already exists" unless it is told to update the
          // existing attachment. attachment_id drives the online upload,
          // existing_attachment_id the offline queue.
          ...(existingPdfId
            ? { attachment_id: existingPdfId, existing_attachment_id: existingPdfId }
            : {}),
        };
        await uploadMediaToBlob(`file://${filedPath}`, meta, null);
        fetchWorkflows(MathTruncHandler(workorder), assignmentId);
        allowNavigationRef.current = true;
        readerRef.current = null;
        navigation.goBack();
      }
    } catch (error) {
      console.error('[PdfComView] updateDatabaseFields failed:', error);
      setShowMessage(`The PDF was saved but could not be uploaded: ${error?.message || 'Unknown error'}`);
      setMessageModalVisible(true);
    } finally {
      setLoading(false);
    //   navigation.setOptions({
    //   gestureEnabled: true,
    // });
    }
  };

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

    try {
      // If whereCondition is an object, build WHERE clause dynamically
      if (typeof whereCondition === 'object') {
        const whereKeys = Object.keys(whereCondition);
        whereClause = whereKeys.map(key => `${key} = ?`).join(' AND ');
        whereArgsArray = whereKeys.map(key => whereCondition[key]);
      } else {
        // Use provided string condition and args
        whereClause = whereCondition;
        whereArgsArray = whereArgs;
      }

      const query = `UPDATE ${tableName} SET ${fieldName} = ? WHERE ${whereClause};`;

      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            query,
            [value, ...whereArgsArray], // Bind value and where condition arguments
            (_tx, results) => {
              if (results.rowsAffected > 0) {
                resolve({
                  success: true,
                  message: 'Record updated successfully.',
                });
              } else {
                resolve({success: false, message: 'No rows were updated.'});
              }
            },
            (tx, error) => {
              // Log with stack trace for line number
              console.error(
                `SQL Error: ${error.message}\nStack Trace:\n${
                  new Error().stack
                }`,
              );
              reject({success: false, message: error.message});
            },
          );
        });
      });
    } catch (error) {
      // Catch any other errors outside the transaction
      console.error(
        `Unexpected Error: ${error.message}\nStack Trace:\n${
          new Error().stack
        }`,
      );
      return {success: false, message: 'An unexpected error occurred.'};
    }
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
  const addinputFunction = async (
    inputitem,
    addInput,
    inputFrom,
    uuidNO,
    selectedStep,
  ) => {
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
        await updateLocalDbWorkOrderStep(
MathTruncHandler(inputitem?.workorder_step_id),
        '',
        res?.data?.choice_result ? res?.data?.choice_result : addInput,
      );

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

        if (!hasTriggered && (contentNote === '' || contentNote !== '')) {
          // const result = areAllStepsCompleted(it);
          hasTriggered = true;
        }
      });
    } catch (error) {
      console.error(error,'uvwdvwvuwu>>>>>')
    }
  };

  const frameWhereCondition = async conditions => {
    const keys = Object.keys(conditions);

    const whereCondition = keys.map(key => `${key} = ?`).join(' AND ');

    const whereArgs = keys.map(key => conditions[key]);

    return {whereCondition, whereArgs};
  };

  const config = route?.params?.action === 'view'
    ? ComPDFKit.getDefaultConfig({
      modeConfig: {
        initialViewMode: CPDFViewMode.CONTENT_EDITOR,
        readerOnly: true,  // lock all editing
      },
      global: {
        themeMode: CPDFThemeMode.LIGHT,
      },
      toolbarConfig: {
        mainToolbarVisible: false,       // hide main toolbar
        annotationToolbarVisible: false, // hide annotation toolbar
      },
      formsConfig: {
        availableTypes: [],   // disable editing of all form fields
        availableTools: [],
      },
      annotationsConfig: {
        availableTypes: [],   // disable annotation editing
        availableTools: [],
      },
      contentEditorConfig: {
        availableTypes: [],
        availableTools: [],
      },
    })
    : ComPDFKit.getDefaultConfig({
      modeConfig: {
        initialViewMode: '',
        availableViewModes: [CPDFViewMode.VIEWER, CPDFViewMode.ANNOTATIONS]
      },
      toolbarConfig: {
        annotationToolbarVisible: true, // hide annotation toolbar
        showInkToggleButton: false,
        toolbarLeftItems: [],
        toolbarRightItems: ['search', 'menu'],
        customMoreMenuItems: [
          {
            action: CPDFToolbarAction.DOCUMENT_INFO,
            title: "Document Info"
          },
          {
            action: CPDFToolbarAction.CUSTOM,
            title: 'Share',
            icon: 'pdf_share',
            identifier: 'custom_share'
          },
          {
            action: CPDFToolbarAction.VIEW_SETTINGS,
            title: "View Settings"
          }
        ],
      },
      global: {
        themeMode: CPDFThemeMode.LIGHT,
      },
      formsConfig: {
        availableTypes: [],   // disable editing of all form fields
        availableTools: [],
      },
      annotationsConfig: {
        availableTypes: [
          CPDFAnnotationType.INK,
          CPDFAnnotationType.INK_ERASER,
        ],
        availableTools: [
          CPDFConfigTool.SETTING,
          CPDFConfigTool.UNDO,
          CPDFConfigTool.REDO,
        ]
      }
    })

  const checkIfPdfModified = async () => {
    try {
      await readerRef.current?.save();
      const changed = await readerRef.current?.hasChange();
      return changed;
    } catch (e) {
      return false;
    }
  };

  const handleBackButton = async () => {
    if(discardModalVisible || loading) return;
    if (route?.params?.action === 'view') {
      return handleBackNavigation();
    }
    const changed = await checkIfPdfModified();
    if (changed) {
      setDiscardModalVisible(true);
    } else {
      handleBackNavigation();
    }
  };

  const handleBackNavigation = () => {
    setDiscardModalVisible(false);
    allowNavigationRef.current = true;
    if (pendingNavigationRef.current) {
     const action = pendingNavigationRef.current;
    pendingNavigationRef.current = null;
    navigation.dispatch(action);
    } else if (route?.params?.popCount > 1) {
      navigation.pop(route.params.popCount);
    } else {
      navigation.goBack();
    }
    allowNavigationRef.current = false;
    readerRef.current = null;
  };

  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  }

  const closeDiscardModal = () => {
    pendingNavigationRef.current = null;
    setDiscardModalVisible(false);
  };

  const handlePdfSave = async () => {
    await readerRef.current?.save();
    saveDocument();
  }
 const shareFileName = () => {
   const rawFileName = route?.params?.fileName || 'Sample';
   return rawFileName.toLowerCase().endsWith('.pdf') ? rawFileName : `${rawFileName}.pdf`;
 }

 // Copies the viewed PDF into the cache dir under its display name, so
 // Share / Send Email see a sensible filename instead of the generated one.
 const copyPdfToCacheForShare = async () => {
   const newPath = `${RNFS.CachesDirectoryPath}/${shareFileName()}`;
   if (await RNFS.exists(newPath)) {
     await RNFS.unlink(newPath);
   }
   await RNFS.copyFile(filedPath, newPath);
   return newPath;
 }

 const handleShare = async () => {
   try {
     const newPath = await copyPdfToCacheForShare();
     await Share.open({
       url: `file://${newPath}`,
       type: 'application/pdf',
       failOnCancel: false,
     });
   } catch (error) {
     Alert.alert('Error', 'Failed to share the document.');
   }
 }

 // Estimate proposal PDFs email a link through /maintenance/estimate/email
 // instead of attaching the file via the device's own email app. The server
 // builds the link/subject/body itself from estimate_id + division_id; the
 // display options here match what the estimate proposal page itself used
 // to receive via its showAs/showItems/singleLine/acceptInFull link params.
 const handleSendEstimateEmail = async () => {
   setLoading(true);
   try {
     const estimate = await getOne('SELECT * FROM estimate WHERE estimate_id IN (?, ?)', idVariants(estimateId));
     const recipient = estimate?.email_id?.trim();
     if (!recipient) {
       setShowMessage('This estimate does not have an email address on file.');
       setMessageModalVisible(true);
       return;
     }
     const divisionId = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
     const result = await sendEstimateProposalEmailAsync({
       estimateId,
       divisionId,
       showAs: 'mixed',
       showItems: true,
       singleLine: false,
       acceptInFull: true,
     });
     if (!result.success) {
       setShowMessage(result.message);
       setMessageModalVisible(true);
       return;
     }
     setShowMessage(`The estimate was emailed to ${recipient}.`);
     setMessageModalVisible(true);
   } catch (error) {
     setShowMessage('Failed to send the estimate email.');
     setMessageModalVisible(true);
   } finally {
     setLoading(false);
   }
 }

 const handleSendEmail = async () => {
   if (estimateId) {
     return handleSendEstimateEmail();
   }
   try {
     const newPath = await copyPdfToCacheForShare();
     await Share.shareSingle({
       social: Share.Social.Email,
       url: `file://${newPath}`,
       type: 'application/pdf',
       filename: shareFileName(),
       failOnCancel: false,
     });
   } catch (error) {
     Alert.alert('Error', 'No email app is available on this device.');
   }
 }

 // API 30+ scoped storage blocks direct writes to the public Downloads
 // folder, so those builds save to the app's own Documents folder instead
 // (matches TransactionList.handleExportCSV's Android version split).
 const handleDownload = async () => {
   try {
     if (Platform.OS === 'android' && Platform.Version < 30) {
       const granted = await PermissionsAndroid.request(
         PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
       );
       if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
         Alert.alert('Permission Denied', 'Storage permission is required to save the file.');
         return;
       }
     }
     const toDownloads = Platform.OS === 'android' && Platform.Version < 30;
     const destDir = toDownloads ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
     const destPath = `${destDir}/${shareFileName()}`;
     if (await RNFS.exists(destPath)) {
       await RNFS.unlink(destPath);
     }
     await RNFS.copyFile(filedPath, destPath);
     Alert.alert(
       'Downloaded',
       toDownloads ? `Saved to Downloads:\n${shareFileName()}` : `Saved in app Documents folder:\n${shareFileName()}`,
     );
   } catch (error) {
     Alert.alert('Error', 'Failed to download the document.');
   }
 }
  const onCustomToolbarItemTapped = async (identifier) => {
    switch (identifier) {
      case "custom_share":
        try {
          handleShare();
        } catch (error) {
          Alert.alert("Error", "Unable to share the document");
        }
        break;
      default:
        break;
    }
  };

  if (!filedPath) {
    return (
      <View
        style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>Loading PDF...</Text>
      </View>
    );
  }
  return (
    <View
      testID={pdf_view_test_ids.pdf_view_screen}
      accessibilityLabel={pdf_view_test_ids.pdf_view_screen}
      // Not accessible: it wraps the whole screen, and an accessible container
      // hides the header's back / share buttons (and their testIDs) from iOS
      // automation.
      accessible={false}
      style={{flex: 1}}
      pointerEvents={loading ? 'none' : 'auto'}>
      {loading && <OverlayLoader visible={true} />}
      <CommonHeader
        title={route?.params?.action === 'view'
          ? (route?.params?.title || route?.params?.fileName)
          : 'Pdf Screen'
        }
        onBackPress={handleBackButton}
        loading={loading}
        action={route?.params?.action}
        handlePdfSave={handlePdfSave}
        onSharePress={() => setShareOptionsModalVisible(true)}
        handleShare={handleShare}
        showShareOptionsMenu={!!estimateId}
      />
      <CPDFReaderView
        ref={readerRef}
        document={filedPath?.startsWith('http://') || filedPath?.startsWith('https://') ? filedPath : filedPath?.startsWith('file://') ? filedPath : `file://${filedPath}`}
        onPageChanged={onPageChanged}
        configuration={config}
        style={{flex: 1}}
        onError={error => console.error('Error loading PDF:', error)}
        onCustomToolbarItemTapped={onCustomToolbarItemTapped}
      />
      {messageModalVisible && (<ShowMessageModal
        handleMessageModal={closeMessageModal}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
        multipleActions={false}
        primaryResponseButton={Strings.BTNPOSITIVE}
        primaryButtonIcon={CheckRing}
      />)}
      {discardModalVisible && (
        <CreateWoSaveDiscardModal
          isVisible={discardModalVisible}
          onClose={closeDiscardModal}
          route={route}
          navigation={navigation}
          handleDiscardButton={handleBackNavigation}
          discardText={'There are unsaved changes within the PDF. Would you like to discard them?'}
        />
      )}
      <PdfShareOptionsModal
        visible={shareOptionsModalVisible}
        onClose={() => setShareOptionsModalVisible(false)}
        onShare={handleShare}
        onSendEmail={handleSendEmail}
        onDownload={handleDownload}
        isConnected={isConnected}
      />
    </View>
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
    fontSize: theme.fontSize.base,
  },
  body2: {
    textAlign: 'center',
    fontSize: theme.fontSize.xs,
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
  messageModalText: (fontSize) => ({
    color: Colors.red,
    marginBottom: 10,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
  })
});

export default PdfComView;
