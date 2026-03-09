import React, {useState, useEffect, useRef} from 'react';
import {StyleSheet, Text, Alert, View, Platform, BackHandler} from 'react-native';
import {ComPDFKit, CPDFReaderView, CPDFToolbarAction, CPDFToolbarMenuAction, CPDFViewMode} from '@compdfkit_pdf_sdk/react_native';
import RNFetchBlob from 'rn-fetch-blob';
import {PDFDocument} from 'pdf-lib';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';

import {addWorkFlowNotesAsync, deleteNoteAsync} from '../services/NotesService';
import {ReadFilesFromLocalStorage} from '../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../services/LocalStorage';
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
  PostAttachMediaAsync,
  updateLocalDbWorkOrderStep,
  UpdateWorkorderstep,
} from '../services/WorkFlowService';
import {NonRequiredStepRules} from '../screens/workflow/NonRequiredStepRules';
import { updateStepComplete} from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import OverlayLoader from '../utils/OverlayLoader';
import {checkStepRules} from '../screens/workflow/CheckStepRules';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import { MathTruncHandler } from '../components/MathTruncHandler';
import Colors from '../utils/Colors';
import CreateWoSaveDiscardModal from '../screens/workorder/workorder/modals/CreateWoSaveDiscardModal';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from '../screens/workflow/WorkflowStore/stores/WorkflowAsyncStore';
import { getAll, getOne } from '../screens/workflow/WorkFlowUtils/viewFormUtils';

const PdfComView = ({route, navigation}) => {
  const {
    workorder,
    workflow_step_id,
    workorder_workflow,
    workflow_id,
    item: selectedStep,
    assignmentId
  } = route.params;
  const uuid_id = useUuid();
  const isConnected = useIsConnected();
  const share_icon = require('../assets/Images/Shareimg.png')
  // const {saveFlagForTabRender} = useTabData();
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

  useEffect(() => {
    getVersionCode();
    initialize('Release'); // 'QA' or 'Release'
  }, []);

  useEffect(() => {
    const filePath = route?.params?.filePath;
    navigation.setOptions({
      gestureEnabled: false,
    });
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

  const initialize = async (env) => {
    try {
      let key;
  
      switch (env) {
        case 'QA':
          key = 'NbnpRJpTXB4EyIxmiVB66u+WaPL2ES+gwhOaV7fW0CzOp/PgkMlHvEM30LQEBNXhpqb62RFSAZ3bPXDGPH382tBuq0DqzLDshk/NtNdJa6wEifIbHxoA7Ob0hm/jtpY8iQtvm+jZP4MVsvYvhU1Gl0AziWDosnBFlvwTaPp8JQwOHL1LIKoJaR5fY+1ydFGd9KWxRw4OLnGbgjryb1MFW3usfV6IgJTJXNNh2LPb3z5FRCb4TrCCowEOyLEVhwf+eAmE5xy0Tuff4vhrumTctF5/UNzQsA3DZ0Jx3lxDsmILd0mhjbX8pKs6267rjjr0Ay+dmOrtKFhVDh+gUIw8KBHQnteYXSZ5+g87c+u0BFkqs07s8+8HJ7yA3tieXEOIWhfX4YtF2BAT3M50AQheweHoDLwGizw5/bg008azTFsRIwV50Ino149lqzndrDM3YkBK0MJJNks+uWBXVnzfNJowUW5l6gWSJComLUZW8nmNWCqdphKtVzDTHtF8QCZnDxts/JYo8vvGJDCewflN3SDtVYh0oDUPrbDtzlD1fpBuezvhFqLwL1ef50nxxTqL8iYDS3vGkjlVgCtv0YH1wWgHVPSX0vkdw8wPVXf3cwtP0aWg2+an90253sY6i03b0zAxP3mOu9MLJ7wY4v03ZvPRBw3T8XzFFs97k+O1Tg8csMPasP1h3F84N8LlnbVPVz0HJq+EeYDrmlNzb20m/U+RW9UDLVT5vhil67+wQMKsrDcglbNrzrNNcKAXj2JxTbt24AjlaffOOhqECi/8c5uz80vDz0vy9I9FtaDloN4filLQvPE4oGA8CNqkKtdIAieBeGIhZsnCPw/GrW0icMCVx7HyMlePvguwVWxYHjRhAZHJ2G9ZwD0EDzCUEeWOLshCmZylyNXUIipGHrO5/pVjxgsoYa7A8iRdgZDpjHS/8PkYQbVubT8R1AuFeb4EU/kKp2P37cw2cET1n6kJeWPgjKmIHLxEMXy5k2/kEbg9mShFicsMn4HEJd51D90RYif7ntZ9u+Gc6u3kJXGKd9D54GfTiYTD9CSSVzSEqOW3dgrqtMfcqmunuCpm9DwgGXYBsFbobBD/mJ/WRX9IMosejDCwOjrmomYjdsgLMQ2xI6EwPfiOd1rsDM+EtuWtyFt1MLWy+s68+ll27Lt9VgIjynxFugro+J1SU+95eXhiZMgtZWs/3+EyP91yNcv4qBgDCkGbQqK+0CYC73pLjdnEloEmGXfrejt4pUhjrBuP9v37n1WtxYBaLMM3b+x0jNYfz3+XmjX6bv2ZEAFvi0OQJCyCadUrtQiaUjbZ7aI/g8uZiOEhheDqNNAkzAX4mcFwA/pqitgdJ3im6Gs3Og==';
          break;
        case 'Release':
          key = 'sKvXU6EV7F/ZF9mKD5Y/A0tQYEHqJ04mGrzsbeeP4598D8ZVNKvxHEvQ7WAADd2MpxSal2wm1xX/rxi389GqDC3GarRUn8kU4ZsQgQtnrIeJiLAIms8abIsvc5SnZILgJbTmK2oFD8q5j9JifS+jvoyYAkH0r1yfbjkbOea/8ekmk4u26J248pGm2mpykyXWblbwrlq1Kc6/oGUp21oOZ8rz7Yx9KTzRiR8PPlly3KwvL+60X0I5aPoSa3NN6VYXmAot97qe4h5YUhDf7tEl6xVdO43ci3guwFRHst/Vm9TsCxnaQfYZdtC2rxqvmQoELZhDLGNV+EaysAUYw+PVxGu0lH1oY17eVN2TRW5amzq6yHdbumV7yD3uDoNyv1yNFeu/qwJCXwfQSMrEkYBArvnVZ/Io1y8IpdxnOoKIfGM/CC/8Nmr2NOUoMiHJ26ZpuRmnTrNXdxGY3egqwI6BO2YXK7+h2F8qVRgQFykDUiWK6iUs5LvtizjQo7zSgMstrtSlnt4/iRzuZW0RZBxmKpua10MWG8FiARh13KT5FuMG0Z0AwqRzMd38wpXiQDeyG95pqnSVAGJBXa4B+I1KENbW9DWqn+4PK3vXv245koSR0vAwPLqpxtHu+C6tGcuQVZFBsI1J09OUazLGhVTOjPt2JW7dJZtnkk/Shi3pwoZyn14LVDaRyeTwaq9gMmhOAhxyCMBxMdC0GCfL5eVMPbQInAzP7miltqn2pQssUjUZIza+mxVMtFjDit1ypxm7JXHYTwgfOO8UC/fGMC3aQBMuax8dgdpd3zPcom/tKyljvuSQeDkPEhDXJhI07gXOYI8j1E9fUdjLpAsvfLYak8WXGtOcWp3U4o5zeycLXe8=';
          break;
        default:
          key = 'sKvXU6EV7F/ZF9mKD5Y/A0tQYEHqJ04mGrzsbeeP4598D8ZVNKvxHEvQ7WAADd2MpxSal2wm1xX/rxi389GqDC3GarRUn8kU4ZsQgQtnrIeJiLAIms8abIsvc5SnZILgJbTmK2oFD8q5j9JifS+jvoyYAkH0r1yfbjkbOea/8ekmk4u26J248pGm2mpykyXWblbwrlq1Kc6/oGUp21oOZ8rz7Yx9KTzRiR8PPlly3KwvL+60X0I5aPoSa3NN6VYXmAot97qe4h5YUhDf7tEl6xVdO43ci3guwFRHst/Vm9TsCxnaQfYZdtC2rxqvmQoELZhDLGNV+EaysAUYw+PVxGu0lH1oY17eVN2TRW5amzq6yHdbumV7yD3uDoNyv1yNFeu/qwJCXwfQSMrEkYBArvnVZ/Io1y8IpdxnOoKIfGM/CC/8Nmr2NOUoMiHJ26ZpuRmnTrNXdxGY3egqwI6BO2YXK7+h2F8qVRgQFykDUiWK6iUs5LvtizjQo7zSgMstrtSlnt4/iRzuZW0RZBxmKpua10MWG8FiARh13KT5FuMG0Z0AwqRzMd38wpXiQDeyG95pqnSVAGJBXa4B+I1KENbW9DWqn+4PK3vXv245koSR0vAwPLqpxtHu+C6tGcuQVZFBsI1J09OUazLGhVTOjPt2JW7dJZtnkk/Shi3pwoZyn14LVDaRyeTwaq9gMmhOAhxyCMBxMdC0GCfL5eVMPbQInAzP7miltqn2pQssUjUZIza+mxVMtFjDit1ypxm7JXHYTwgfOO8UC/fGMC3aQBMuax8dgdpd3zPcom/tKyljvuSQeDkPEhDXJhI07gXOYI8j1E9fUdjLpAsvfLYak8WXGtOcWp3U4o5zeycLXe8=';
          break;
      }
  
      const result = await ComPDFKit.init_(key);
      setIsInitialized(true);
    } catch (error) {
      console.error('PDFKit initialization failed:', error);
    }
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
          .join('\n');
          
        setMessageModalVisible(true);
        setShowMessage(
          <Text>
            <Text style={{ color: Colors.red }}>
              There should be only numeric values for the following step(s):
            </Text>
            {'\n'}
            {stepsList}
          </Text>,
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
          .join('\n');

        setShowMessage(
          <Text>
            <Text style={{ color: Colors.red }}>
              You should only select one checkbox for the following step(s):
            </Text>
            {'\n'}
            {stepsList}
          </Text>,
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
          .join('\n');

        setShowMessage(
          <Text>
            <Text style={{ color: Colors.red }}>
              Selected choices are not available for mentioned fields. Please pick a different option.
            </Text>
            {'\n'}
            {stepsList}
          </Text>,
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
            [Number(workorderId)],
          ),
          getAll(
            'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
            [Number(workorderId), MathTruncHandler(workorder_workflow_id)],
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
          await RNFetchBlob.fs.readFile(filePath, 'base64'),
        );

        // Step 2: Extract the form from the PDF
        const form = existingPdfDoc.getForm();

        // Step 3: Create an array to store extracted field information
        const extractedFieldsArray = [];
        // Step 4: Iterate through each field in the form
        const allFields = form.getFields();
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

          const matchedStep = workflowSteps?.find(
            step =>
              step?.master_form_field?.trim().toLowerCase() ===
              fieldName?.trim().toLowerCase(),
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
                      Number(note?.reference_id) ===
                      Number(woStep?.work_order_workflow_step_id),
                  );
                }
                const inpObj = {title: '', content: fieldValue};
                if (!note) {
                  if (fieldValue) {
                    // create note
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
              if (fieldValue !== '') {
                if (check) {
                  try {
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      false,
                    );
                  } catch (error) {}
                }
              } else {
                if (!check && !checkBoxStep) {
                  try {
                    await updateStepComplete(
                      matched_item?.workorder_step_id,
                      true,
                    );
                  } catch (error) {}
                }
              }
            } else if (fieldType === 'PDFCheckBox') {
              let choices;
              choices = choicesRes?.find(
                choic =>
                  choic?.workflow_step_id === stepId &&
                choic?.response === field_stepType,
              );
              fieldValue = field.isChecked() ? 'checked' : 'unchecked';

              const existed_choice_result = JSON.parse(woStep?.choice_result);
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
                  }else{

                    check === true
                    ? await updateStepComplete(
                      matched_item?.workorder_step_id,
                      false,
                    )
                    : await updateStepComplete(
                      matched_item?.workorder_step_id,
                      true,
                    );
                  }
                } else if (fieldValue === 'unchecked') {
                  await updateStepComplete(
                    matched_item?.workorder_step_id,
                    true,
                  );
                }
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
        // Handle errors and return an empty array with the error reason
        return {success: false, data: [], reason: error.message};
      }
    } catch (err) {}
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
        const fileName = `${MathTruncHandler(selectedStep?.workorder_step_id)}_${pdfData?.name}`;
        const pdfContent = pdfData?.pdf || '';

        const attachmentPayload = {
          file_type: 'application/pdf',
          filename: fileName,
          content: pdfContent,
          work_order_id: MathTruncHandler(workorder),
          reference_id: MathTruncHandler(selectedStep?.workorder_step_id),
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
          // thumbnail_original: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content_original}`,
          'thumbnail-name': attachmentPayload.filename,
          filename: 'original_' + `${attachmentPayload.filename}`,
          file_path: `file://${filedPath}`,
          original_file_path: `file://${filedPath}`,
          file_type: attachmentPayload.file_type,
        };

        await PostAttachMediaAsync({...attachmentPayload, ...mediaPayload});
        fetchWorkflows(MathTruncHandler(workorder), assignmentId);
        allowNavigationRef.current = true;
        readerRef.current = null;
        navigation.goBack();
      }
    } catch (error) {
    } finally {
      setLoading(false);
    //   navigation.setOptions({
    //   gestureEnabled: true,
    // });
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
      const [noteSummary] = await Promise.all([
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

      const choicesRes = workOrderWorkflowStep?.flatMap(item => {
        try {
          const parsed = JSON.parse(item?.choice_attribute || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
          console.error('Error parsing choice_attribute:', error);
          return [];
        }
      });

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
          let field_stepType;

          const fieldName = field?.uuid;

          const updatedText =
            jsonPdf?.find(item => item?.key === fieldName)?.value?.toString() ??
            '';
          let data;
          let key = field?.field_name;
          let value = updatedText;
          switch (field?.table_name) {
            case 'workflow':
              let masterFieldName = '';
              masterFieldName = field.name;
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

  // Handle button press for saving document

  const customToolbarConfig = {
    // customToolbarLeftItems: [
    //   {
    //     action: "back"
    //   },
    //   {
    //     action: "custom",                          // Custom button, must be custom
    //     identifier: "custom_editor_action",        // Custom identifier, required
    //     icon: "ic_test_edit",                      // Custom icon
    //   },
    // ],
    toolbarRightItems: Platform.OS === "android" ? [
        'search',
        'bota'
      ] : [
        'search',
        'thumbnail',
        'bota',
        'menu'
      ],
    // customMoreMenuItems: [
    //   {
    //     action: CPDFToolbarAction.DOCUMENT_INFO
    //   },
    //   {
    //     action: CPDFToolbarAction.SHARE
    //   },
    //   {
    //     action: CPDFToolbarAction.VIEW_SETTINGS
    //   },
    //   // {
    //   //   action: "custom",                          // Custom button, must be custom
    //   //   title: "Custom Share",                     // Option name in more menu
    //   //   icon: "ic_test_share",                     // Icon in more menu
    //   //   identifier: "custom_share",                // Custom menu identifier, required
    //   // }
    // ],
  };

  const config = route?.params?.action === 'view'
    ? ComPDFKit.getDefaultConfig({
      modeConfig: {
        initialViewMode: CPDFViewMode.CONTENT_EDITOR,
        readerOnly: true,  // lock all editing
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
        availableViewModes: []
      },
      toolbarConfig: {
        annotationToolbarVisible: false, // hide annotation toolbar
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
            icon: 'ic_test_pdf_share',
            identifier: 'custom_share'
          },
          {
            action: CPDFToolbarAction.VIEW_SETTINGS,
            title: "View Settings"
          }
        ],
      },
      formsConfig: {
        availableTypes: [],   // disable editing of all form fields
        availableTools: [],
      },
      annotationsConfig: {
        availableTypes: [],   // disable annotation editing
        availableTools: [],
      },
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
    } else {
      navigation.goBack();
    }
    // saveFlagForTabRender(true);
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

  const onCustomToolbarItemTapped = async (identifier) => {
    switch (identifier) {
      case "custom_share":
        try {
          const newPath = `${RNFS.CachesDirectoryPath}/${route?.params?.fileName || 'Sample'}.pdf`;
          const exists = await RNFS.exists(newPath);
          if (exists) {
            await RNFS.unlink(newPath);
          }
          await RNFS.copyFile(filedPath, newPath);
          const options = {
            url: `file://${newPath}`,
            type: 'application/pdf',
            filename: 'shared_pdf',
            failOnCancel: false,
          };
          await Share.open(options);
        } catch (error) {
          Alert.alert("Error", "Unable to share the document");
        }
        break;
      default:
        break;
    }
  };

  if (!isInitialized || !filedPath) {
    return (
      <View
        style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>Loading PDF...</Text>
      </View>
    );
  }
  return (
    <View style={{flex: 1}} pointerEvents={loading ? 'none' : 'auto'}>
      {loading && <OverlayLoader visible={true} />}
      <CommonHeader
        title={route?.params?.action === 'view'
          ? route?.params?.fileName
          : 'Pdf Screen'
        }
        onBackPress={handleBackButton}
        loading={loading}
        action={route?.params?.action}
        handlePdfSave={handlePdfSave}
      />
      <CPDFReaderView
        ref={readerRef}
        document={filedPath?.includes('file:///') ? filedPath : `file:///${filedPath}`}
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
