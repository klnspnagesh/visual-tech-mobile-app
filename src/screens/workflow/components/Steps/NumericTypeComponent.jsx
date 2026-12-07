import { View, Text, StyleSheet, TextInput, Pressable, Keyboard, Platform } from 'react-native'
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import CheildIcon from '../../../../assets/Images/Cheild.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import moment from 'moment';
import { mobileNumberValidation, emailValidation } from '../../../../utils/MobileEmailValidations';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import { generateUuidGlobal } from '../../../../services/Uuid';
import { ContentTypes, inputErrors, mappingsMeasurement, notesTagsTypes, numericUnitShortcuts, Varaitions } from '../../../../utils/constants';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import CustomCalendarModal from '../../WorkFlowModals/CustomCalendarModal';
import { checkStepRules } from '../../CheckStepRules';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { updateLocalDbWorkOrderStep, UpdateWorkorderstepsInput } from '../../../../services/WorkFlowService';
import { gateStepAction, processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import Strings from '../../../../utils/Strings';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import StepNameIconsHeader from './StepNameIconsHeader';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import CheckRing from '../../../../assets/Images/CheckRing.svg';
import { useWorkflowContext } from '../../WorkflowContext';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { workflowReferenceTypes } from '../../WorkflowParent';

const NumericTypeComponent = ({item, route, sono , navigation, assignmentId
}) => {
  const orientation = HandleModeChange()
  const { fontSize } = useFontSize();
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const statusData = useLabourStore(state => state.statusData);
  const { focusedStepViewRef, focusedInputStepId } = useWorkflowContext();
  const stepViewRef = useRef(null);
  const [startDateModalIsVisible, setStartDateModalIsVisible] = useState(false);

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

  const isValidItem = (item) =>
    (item?.numeric_type === 'Date/Time' ||
      item?.numeric_type === 'Date' ||
      item?.numeric_unit === 'Timeframe') &&
    item?.numeric_unit !== 'Day of the week selection' &&
    item?.numeric_unit !== 'Month' &&
    item?.numeric_unit !== 'Day' &&
    typeof item?.content_note === 'string';

  const parseContentNote = (item) => {
    if (!isValidItem(item)) return {};

    const content = (item?.content_note || '').split(',');
    if (item?.numeric_unit === 'Timeframe') {
      return {
        selectedStartTime: content[0] ? content[0].split('-') : '',
        selectedEndTime: content[1] ? content[1].split('-') : '',
      };
    }

    return {
      selectedStartDate: content[0] || '',
      selectedEndDate: content[1] || '',
      selectedStartTime: content[2] ? content[2].split('-') : '',
      selectedEndTime: content[3] ? content[3].split('-') : '',
    };
  };

  const shallowEqual = (a, b) => {
    if (a === b) return true;
    if (!a || !b) return false;
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (let k of ka) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  };

  const [localDateAndTime, setLocalDateAndTime] = useState(() => parseContentNote(item));

  useEffect(() => {
    const next = parseContentNote(item);
    if (!shallowEqual(localDateAndTime, next)) {
      setLocalDateAndTime(next);
    }
  }, [item?.content_note]);

  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [startTimeModalIsVisible, setStartTimeModalIsVisible] = useState(false);
  const [endTimeModalIsVisible, setEndTimeModalIsVisible] = useState(false);
  const [endDateModalIsVisible, setEndDateModalIsVisible] = useState(false);
  const [startDateTimeModalVisible, setStartDateTimeModalVisible] = useState(false);
  const [endDateTimeModalVisible, setEndDateTimeModalVisible] = useState(false);
  const [genericFieldError, setGenericFieldError] = useState({
      phoneNumber: '',
      email: '',
    });
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [seperateTimeModalIsVisible, setSeperateTimeModalIsVisible] = useState(false);
  const [selectedSepTime, setSelectedSepTime] = useState(new Date());
 const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
    //referenceces
  const maxInputRef = useRef(null);
  const minInputRef = useRef(null);
  const timeInputRef = useRef(null);
  
  const inputBuffer = useRef({});

  const focusedIdsRef = useRef(new Set());

  const normalizeServerNote = (note) => {
    if (note === 'Add Input Field' || note === 'Enter Value') return '';
    return note ?? '';
  };
  
  const [textInputValue, setTextInputValue] = useState(() => 
  normalizeServerNote(item?.content_note)
);

  // Reads the in-progress edit for a step, falling back to what the server
  // sent. Always a string: the raw buffer entry is undefined until the user
  // types, and callers split()/replace() the result.
  const getBufferedValue = (stepItem) =>
    String(
      inputBuffer.current[String(stepItem?.workorder_step_id ?? '')] ??
        normalizeServerNote(stepItem?.content_note) ??
        '',
    );

  const getDisplayValue = (item) => {
    const id = String(item?.workorder_step_id ?? '');
    if (!id) return '';

    const serverNote = normalizeServerNote(item?.content_note);
    const buf = inputBuffer.current[id];

    const isFocused = focusedIdsRef.current.has(id);

    return buf ?? serverNote ?? '';
  };

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);

      await processWorkflowCompletion({
        specificStep,
        sono,
        assignmentId
      });

    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO, isSyncApi) => {
    try {
      let stepUpdate = {
        ...inputitem,
        content_note: addInput,
      };
      let stepComplete;

      if (
        stepUpdate?.numeric_type === 'General Fields' &&
        stepUpdate?.numeric_unit === 'Max/Min input'
      ) {
        const parts = (stepUpdate?.content_note || '').split('-');
        const hasBothParts =
          parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0;
        stepComplete = hasBothParts
          ? checkStepRules({item: stepUpdate, autoCheck: true})
            ? 1
            : 0
          : 0;
      } else if (
        stepUpdate?.numeric_unit === 'Phone number input' ||
        stepUpdate?.numeric_unit === 'Email input'
      ) {
        let isValid = false;
        const contentNote = stepUpdate?.content_note?.trim() || '';

        if (stepUpdate?.numeric_unit === 'Phone number input') {
          isValid = await mobileNumberValidation(stepUpdate?.content_note);
        } else if (stepUpdate?.numeric_unit === 'Email input') {
          isValid = emailValidation(stepUpdate?.content_note);
        }

        const isChecked = checkStepRules({item: stepUpdate, autoCheck: true});

        stepComplete =
          contentNote.length > 0 && isValid ? (isChecked ? 1 : 0) : 0;
      }
      else if (
        stepUpdate?.numeric_unit === 'Date Range' ||
        (stepUpdate?.numeric_type === 'Date/Time' && stepUpdate?.numeric_unit === 'Time') ||
        stepUpdate?.numeric_unit === 'Timeframe'
      ) {
        const parts = (stepUpdate?.content_note).split(',');
        const hasEmptyValue = parts?.some(p => p?.trim() === '');
          stepComplete = hasEmptyValue
          ? 0
          : checkStepRules({item: stepUpdate, autoCheck: true})
            ? 1
            : 0;
      } else {
        stepComplete = checkStepRules({item: stepUpdate, autoCheck: true}) ? 1 : 0;
      }
        await updateStepComplete(stepUpdate?.workorder_step_id, !stepComplete);
        completeStepLevel({
          ...stepUpdate,
          step_complete: stepComplete,
        });

        const stepWorkflowId = MathTruncHandler(stepUpdate.work_order_workflow_id);
        const resolvedStepWorkflowId = stepWorkflowId == 0
          ? MathTruncHandler(stepUpdate.parent_work_order_workflow_id)
          : stepWorkflowId;

        UpdateWorkorderstepsInput({
          workorder_step_id: MathTruncHandler(stepUpdate.workorder_step_id),
          workorder_id: sono,
          workorder_workflow_id: resolvedStepWorkflowId,
          content_note: addInput,
          choice_result: '',
          uuid_id: uuidNO,
        });
        await updateLocalDbWorkOrderStep(
          stepUpdate?.workorder_step_id,
          addInput,
          null,
        );

      return stepUpdate;
    } catch (error) { }
  };

  const validateMaxMinStepValue = (value) => {
    const parts = value?.split('-');
    return parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0
  }

  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];
  
      const content = item?.content_note?.trim() ?? '';
      const isGeneralField = item?.numeric_type === 'General Fields';

      const [valid_phoneNumber, valid_email, validMaxMin] = await Promise.all([
        isGeneralField && item?.numeric_unit === 'Phone number input'
          ? mobileNumberValidation(content)
          : true,
        isGeneralField && item?.numeric_unit === 'Email input'
          ? emailValidation(content)
          : true,
        isGeneralField && item?.numeric_unit === 'Max/Min input'
          ? validateMaxMinStepValue(content)
          : true,
      ]);
  
    const validationErrors = itemValidation(
      item,
      valid_email,
      valid_phoneNumber,
      validMaxMin,
    );
  
    AttachContentRules.push(...validationErrors);
  
    if (validationErrors.length > 0) {
      setErrorModal({
        visible: true,
        message: AttachContentRules,
      });
      return;
    }
  
    const newStatus = item.step_complete == 1 ? 0 : 1;
  
    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);
  
    const specificStep = {
      ...item,
      step_complete: newStatus
    };
  
    await processWorkflowCompletion({
      specificStep,
      sono,
      assignmentId
    });
  
  }, []);

  const selectedStartDateFun = date => {
      let formattedDate;
      const numeric_unit = ['Month/Day/Year','Day/Month/Year'];
      if (numeric_unit?.includes(item?.numeric_unit)) {
         formattedDate = moment(date).format(formatDateUnit(item?.numeric_unit));
      }else{
        formattedDate = moment(date).format('M/D/Y');
      }

      let newEndDate = localDateAndTime?.selectedEndDate || '';
      if (newEndDate) {
        const startMoment = moment(formattedDate, 'M/D/Y');
        const endMoment = moment(newEndDate, 'M/D/Y');
        if (startMoment.isValid() && endMoment.isValid() && startMoment.isAfter(endMoment)) {
          setShowMessage('Start date must be before end date');
          setStartDateModalIsVisible(false);
            setMessageModalVisible(true);
            return;
        }
      }

      setLocalDateAndTime({
        ...localDateAndTime,
        selectedStartDate: formattedDate,
      });
      const parsedContent = {
        ...localDateAndTime,
        selectedStartDate: formattedDate,
      };
      let contents;
      const numeric_type = ['Date'];
      if(numeric_unit?.includes(item?.numeric_unit)){
       contents = (formattedDate || '');
      }else if((numeric_type?.includes(item?.numeric_type)) && item?.numeric_unit === 'Date Range'){
       contents =
        (formattedDate || '') + ',' + (parsedContent?.selectedEndDate || '');
      }else{
       contents =
        (formattedDate || '') + ',' +
        (parsedContent?.selectedEndDate || '') + ',' +
        (parsedContent?.selectedStartTime
          ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
          : '')  + ',' +
        (parsedContent?.selectedEndTime
          ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
          : '');
      }
      addinputFunction({...item, content_note: contents}, contents, '');
      setStartDateModalIsVisible(false);
    };

const selectedMonthDayYear = (allDays, day, month, year) => {
    let stringify;

    if (item?.numeric_unit === 'Month/Day/Year') {
      stringify = `${month}/${day}/${year}`;
    } else if (item?.numeric_unit === 'Day/Month/Year') {
      stringify = `${day}/${month}/${year}`;
    } else if (
      item?.numeric_unit === 'Day of the week' ||
      item?.numeric_unit === 'Day of the week selection'
    ) {
      stringify = `${day}`;
    } else if (item?.numeric_unit === 'Month') {
      stringify = `${month}`;
    } else if (item?.numeric_unit === 'Month/Year') {
      stringify = `${month}/${year}`;
    } else if (item?.numeric_unit === 'Year') {
      stringify = `${year}`;
    } else if (item?.numeric_unit === 'Day') {
      stringify = `${allDays}`;
    }

    addinputFunction(item, stringify, '');
  };

  const selectedStartTimeFun = date => {
      const formattedTime = moment(date).format('hh:mm A');

      const hasStartEndTimePicker =
        item?.numeric_unit === 'Timeframe' ||
        item?.numeric_unit === 'Time' ||
        item?.numeric_unit === 'Date Range';

      if (hasStartEndTimePicker && localDateAndTime.selectedEndTime) {
        const endTimeStr = localDateAndTime.selectedEndTime.join(' ');
        const startMoment = moment(formattedTime, 'hh:mm A');
        const endMoment = moment(endTimeStr, 'hh:mm A');

        if (startMoment.isSameOrAfter(endMoment)) {
          setShowMessage('Start time must be earlier than end time');
          setMessageModalVisible(true);
          setStartTimeModalIsVisible(false);
          return;
        }
      }

      setLocalDateAndTime({
        ...localDateAndTime,
        selectedStartTime: formattedTime.split(' '),
      });
      const stringify = JSON.stringify({
        ...localDateAndTime,
        selectedStartTime: formattedTime.split(' '),
      });
  
      const parsedContent = JSON.parse(stringify);
      let contents;
      if (item?.numeric_unit === 'Timeframe') {
        contents =
          (formattedTime.split(' ')[0] + '-' + formattedTime.split(' ')[1]) + ',' +
          (parsedContent?.selectedEndTime
            ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
            : '');
      } else {
        contents =
          (parsedContent?.selectedStartDate || '') + ',' +
          (parsedContent?.selectedEndDate || '') + ',' +
          (formattedTime.split(' ')[0] + '-' + formattedTime.split(' ')[1]) + ',' +
          (parsedContent?.selectedEndTime
            ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
            : '');
        }
      // item.content_note = contents;
      addinputFunction(item, contents, '');
      setStartTimeModalIsVisible(false);
    };

    const selectedEndDateFun = date => {
        const formattedDate = moment(date).format('M/D/Y');

        if (localDateAndTime?.selectedStartDate) {
          const startMoment = moment(localDateAndTime.selectedStartDate, 'M/D/Y');
          const endMoment = moment(formattedDate, 'M/D/Y');
          if (startMoment.isValid() && endMoment.isValid() && endMoment.isBefore(startMoment)) {
            setShowMessage('End date must be after start date');
            setMessageModalVisible(true);
            setEndDateModalIsVisible(false);
            return;
          }
        }
        setLocalDateAndTime({
          ...localDateAndTime,
          selectedEndDate: formattedDate,
        });
        const parsedContent = {
          ...localDateAndTime,
          selectedEndDate: formattedDate,
        };
        let contents;
        const numeric_type = ['Date'];
        if((numeric_type?.includes(item?.numeric_type)) && item?.numeric_unit === 'Date Range'){
         contents =
          (parsedContent?.selectedStartDate || '') + ',' + (formattedDate || '');
        }else{
           contents =
          (parsedContent?.selectedStartDate || '') + ',' +
          (formattedDate || '') + ',' +
          (parsedContent?.selectedStartTime
            ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
            : '')  + ',' +
          (parsedContent?.selectedEndTime
            ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
            : '');
        }
        addinputFunction({...item, content_note: contents}, contents, '');
        setEndDateModalIsVisible(false);
      };

     const selectedEndTimeFun = date => {
        const formattedTime = moment(date).format('hh:mm A').split(' ');
        const endTimeStr = formattedTime.join(' ');
        const endMoment = moment(endTimeStr, 'hh:mm A');

        if (item?.numeric_unit === 'Timeframe') {
          const maxMoment = moment('11:59 PM', 'hh:mm A');

          if (endMoment.isAfter(maxMoment)) {
            setShowMessage('End time cannot go past 11:59 PM');
            setMessageModalVisible(true);
            setEndTimeModalIsVisible(false);
            return;
          }
        }

        const hasStartEndTimePicker =
          item?.numeric_unit === 'Timeframe' ||
          item?.numeric_unit === 'Time' ||
          item?.numeric_unit === 'Date Range';

        if (hasStartEndTimePicker && localDateAndTime.selectedStartTime) {
          const startTimeStr = localDateAndTime.selectedStartTime.join(' ');
          const startMoment = moment(startTimeStr, 'hh:mm A');

          if (endMoment.isSameOrBefore(startMoment)) {
            setShowMessage('End time must be later than start time');
            setMessageModalVisible(true);
            setEndTimeModalIsVisible(false);
            return;
          }
        }
        setLocalDateAndTime({
          ...localDateAndTime,
          selectedEndTime: formattedTime,
        });
        const stringify = JSON.stringify({
          ...localDateAndTime,
          selectedEndTime: formattedTime,
        });
    
        const parsedContent = JSON.parse(stringify);
        let contents;
        if (item?.numeric_unit === 'Timeframe') {
          contents =
            (parsedContent?.selectedStartTime
              ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
              : '') + ',' +
            (formattedTime[0] + '-' + formattedTime[1]);
        } else {
          contents =
            (parsedContent?.selectedStartDate || '') + ',' +
            (parsedContent?.selectedEndDate || '') + ',' +
            (parsedContent?.selectedStartTime
              ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
              : '') + ',' +
            (formattedTime[0] + '-' + formattedTime[1]);
        }
        // item.content_note = contents;
        addinputFunction(item, contents, '');
        setEndTimeModalIsVisible(false);
      };

  const handleTextChange = (inpttext, newitem, inputType) => {
    let input = inpttext ?? '';

    setGenericFieldError({ phoneNumber: '', email: '' });
    if (newitem?.numeric_unit === 'Phone number input') {
      const cleaned = input.replace(/\D/g, '');
      if (cleaned.length <= 3) {
        input = cleaned;
      } else if (cleaned.length <= 6) {
        input = `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
      } else {
        input = `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
      }
    }

    if (
      newitem?.numeric_type === 'General Fields' &&
      newitem?.numeric_unit === 'Max/Min input'
    ) {
      const id = String(newitem?.workorder_step_id ?? '');
      const current = inputBuffer.current[id] ?? normalizeServerNote(newitem?.content_note) ?? '';
      const parts = String(current).split('-');

      if (inputType === 'min') {
        input = `${input}-${parts[1] || ''}`;
      } else if (inputType === 'max') {
        input = `${parts[0] || ''}-${input}`;
      }
    }

    inputBuffer.current[String(newitem?.workorder_step_id ?? '')] = input;
  };

    const debouncedAddInputFunction = async (item, text, extra) => {

      // if (!text?.trim()) {
      //   return;
      // }
      let errors = false;
      let input = text;
  
      if (
        item?.numeric_type === 'General Fields' &&
        item?.numeric_unit === 'Phone number input'
      ) {
        if (input.length > 12) {
          input = input.slice(0, 12);
        }
        const isValid = await mobileNumberValidation(input.replace(/-/g, ''));
        if (input.trim() !== '' && !isValid) {
          setGenericFieldError(prev => ({
            ...prev,
            phoneNumber: inputErrors?.phoneNumberInput,
          }));
          errors = false;
          inputBuffer.current[String(item?.workorder_step_id ?? '')] = input;
          input = '';
        } else {
          setGenericFieldError(prev => ({
            ...prev,
            phoneNumber: '',
          }));
          errors = false;
        }
      }
      if (
        item?.numeric_type === 'General Fields' &&
        item?.numeric_unit === 'Email input'
      ) {
        const emailRegex =
          /^[a-zA-Z0-9]+(?:[._+-][a-zA-Z0-9]+)*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.(com|net|org|info|biz|us|uk|ca|de|jp|in|edu|gov|co|io|fr|cn|ru|ae)$/i;
  
        if (input.trim() !== '' && !emailRegex.test(input)) {
          setGenericFieldError(prev => ({
            ...prev,
            email: inputErrors?.emailInput,
          }));
          errors = false;
          inputBuffer.current[String(item?.workorder_step_id ?? '')] = input;
          input = '';
        } else {
          setGenericFieldError(prev => ({
            ...prev,
            email: '',
          }));
          errors = false;
        }
      }
      if (
        item?.numeric_type === 'General Fields' &&
        item?.numeric_unit === 'Max/Min input'
      ) {
        const parts = getBufferedValue(item).split('-');
        const min = parseFloat(parts[0]);
        const max = parseFloat(parts[1]);
  
        if (parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0) {
          if (max <= min) {
            setShowMessage('Max value must be greater than min value.');
            setMessageModalVisible(true);
            return;
          }
        }
      }
      if (errors === false) {
        const uuidNo = await generateUuidGlobal();
        addinputFunction(item, input, extra, uuidNo);
      }
    };

    const getShorterForm = (inputField, unit) => {
        if (
          mappingsMeasurement.hasOwnProperty(inputField) &&
          mappingsMeasurement[inputField].hasOwnProperty(unit)
        ) {
          return mappingsMeasurement[inputField][unit];
        } else {
          return 'N/A';
        }
      }

      const selectedSeperateTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A');

    // item.content_note = formattedTime;
    setSelectedSepTime(date);
    addinputFunction({...item, content_note: formattedTime}, formattedTime, '');
    setSeperateTimeModalIsVisible(false);
  };
  
  const onFocusInputForDone = useCallback(async () => {
    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: async () => {
        if (Platform.OS === 'ios' && isNumericInput) showKeyboardDone();
        if (Platform.OS === 'android') focusedStepViewRef.current = stepViewRef.current;
      },
    });
  }, [item, sono, assignmentId]);

  const onFocusInput = useCallback(async () => {
    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: async () => {
        if (Platform.OS === 'ios' && isNumericInput) showKeyboardDone();
        const id = String(item?.workorder_step_id ?? '');
        if (id) focusedIdsRef.current.add(id);
        if (Platform.OS === 'android') focusedStepViewRef.current = stepViewRef.current;
      },
    });
  }, [item, sono, assignmentId]);

                        

const onBlurTextInput = () => {
  hideKeyboardDone();

  const id = String(item?.workorder_step_id ?? '');
  if (id) focusedIdsRef.current.delete(id);
  focusedInputStepId.current = null;
  // if (!textInputValue?.trim()) {
  //   return;
  // }
  debouncedAddInputFunction(item, textInputValue, '');
};

const onFocusTextInput = () => {
  if (shouldShowDoneButton) showKeyboardDone();

  const id = String(item?.workorder_step_id ?? '');
  if (id) focusedIdsRef.current.add(id);
  focusedInputStepId.current = id;
};

const onBlurInput = () => {
                          hideKeyboardDone();
                          const id = String(item?.workorder_step_id ?? '');
                          if (id) focusedIdsRef.current.delete(id);

                          const isPhoneInput = item?.numeric_unit === 'Phone number input';
                          const isNumberPad =
                            item?.numeric_type !== 'General Fields' ||
                            (item?.numeric_type === 'General Fields' &&
                              item?.numeric_unit !== 'Text Input' &&
                              item?.numeric_unit !== 'Email input');

                          const bufferText =
                            inputBuffer.current[id] ?? normalizeServerNote(item?.content_note) ?? '';

                          const sanitizedText = isNumberPad
                            ? (isPhoneInput
                              ? String(bufferText).replace(/[^0-9-]/g, '')
                              : String(bufferText).replace(/[^0-9.]/g, '')
                            )
                            : bufferText;

                          debouncedAddInputFunction(item, sanitizedText, '');
                        
}

// const onChangeInputText = (txt) => {
//   const isNumberPad =
//     item?.numeric_type !== 'General Fields' ||
//     (item?.numeric_type === 'General Fields' &&
//       item?.numeric_unit !== 'Text Input' &&
//       item?.numeric_unit !== 'Email input');

//   const sanitizedText = isNumberPad
//     ? (txt?.replace(/[^0-9.]/g, '') ?? '')
//     : (txt ?? '');

//   handleTextChange(
//     sanitizedText,
//     item,
//     getShorterForm(item?.numeric_type, item?.numeric_unit)
//   );

// }
const onChangeInputText = (txt) => {
  const isNumberPad =
    item?.numeric_type !== 'General Fields' ||
    (item?.numeric_type === 'General Fields' &&
      item?.numeric_unit !== 'Text Input' &&
      item?.numeric_unit !== 'Email input');

  const sanitizedText = isNumberPad
    ? (txt?.replace(/[^0-9.]/g, '') ?? '')
    : (txt ?? '');

  // ← update local state so TextInput re-renders immediately
  if (isGeneralTextInput) {
    setTextInputValue(sanitizedText);
  }

  handleTextChange(
    sanitizedText,
    item,
    getShorterForm(item?.numeric_type, item?.numeric_unit)
  );

}

const onKeyboardClose = () => {
  Keyboard.dismiss();
}

  const detectDateFormat = (dateString, item) => {
    if (!dateString) return 'M/D/Y';
    const isDay = item?.numeric_unit?.split('/')?.[0]?.toLowerCase() === 'day';
    if (isDay) return 'D/M/Y';
    return 'M/D/Y';
  };

  const openCustomCalendarModal = () => {
    setCalendarModalVisible(true);
    onKeyboardClose();
  }

  const openStartDateModal = () => {
    setStartDateModalIsVisible(true);
    onKeyboardClose();
  }

  const openEndDateModal = () => {
    setEndDateModalIsVisible(true);
    onKeyboardClose();
  }

  const openStartTimeModal = () => {
    setStartTimeModalIsVisible(true);
    onKeyboardClose();
  }

  const openEndTimeModal = () => {
    setEndTimeModalIsVisible(true);
    onKeyboardClose();
  }

  const openStartDateTimeModal = () => {
    setStartDateTimeModalVisible(true);
    onKeyboardClose();
  }

  const openEndDateTimeModal = () => {
    setEndDateTimeModalVisible(true);
    onKeyboardClose();
  }

  const selectedStartDateTimeFun = (date) => {
    const formattedDate = moment(date).format('M/D/Y');
    const formattedTime = moment(date).format('hh:mm A');
    const timeParts = formattedTime.split(' ');

    const next = {
      ...localDateAndTime,
      selectedStartDate: formattedDate,
      selectedStartTime: timeParts,
    };

    if (next.selectedEndDate) {
      const startMoment = moment(formattedDate, 'M/D/Y');
      const endMoment = moment(next.selectedEndDate, 'M/D/Y');
      if (startMoment.isValid() && endMoment.isValid() && startMoment.isAfter(endMoment)) {
        setShowMessage('Start date must be before end date');
        setStartDateTimeModalVisible(false);
        setMessageModalVisible(true);
        return;
      }
    }

    if (next.selectedEndTime && next.selectedEndDate && formattedDate === next.selectedEndDate) {
      const startMoment = moment(formattedTime, 'hh:mm A');
      const endMoment = moment(next.selectedEndTime.join(' '), 'hh:mm A');
      if (startMoment.isValid() && endMoment.isValid() && startMoment.isSameOrAfter(endMoment)) {
        setShowMessage('Start time must be earlier than end time');
        setStartDateTimeModalVisible(false);
        setMessageModalVisible(true);
        return;
      }
    }

    setLocalDateAndTime(next);
    const contents =
      (formattedDate) + ',' +
      (next.selectedEndDate || '') + ',' +
      (timeParts[0] + '-' + timeParts[1]) + ',' +
      (next.selectedEndTime ? next.selectedEndTime[0] + '-' + next.selectedEndTime[1] : '');
    addinputFunction({ ...item, content_note: contents }, contents, '');
    setStartDateTimeModalVisible(false);
  };

  const selectedEndDateTimeFun = (date) => {
    const formattedDate = moment(date).format('M/D/Y');
    const formattedTime = moment(date).format('hh:mm A');
    const timeParts = formattedTime.split(' ');

    const next = {
      ...localDateAndTime,
      selectedEndDate: formattedDate,
      selectedEndTime: timeParts,
    };

    if (next.selectedStartDate) {
      const startMoment = moment(next.selectedStartDate, 'M/D/Y');
      const endMoment = moment(formattedDate, 'M/D/Y');
      if (startMoment.isValid() && endMoment.isValid() && endMoment.isBefore(startMoment)) {
        setShowMessage('End date must be after start date');
        setEndDateTimeModalVisible(false);
        setMessageModalVisible(true);
        return;
      }
    }

    if (next.selectedStartTime && next.selectedStartDate && formattedDate === next.selectedStartDate) {
      const startMoment = moment(next.selectedStartTime.join(' '), 'hh:mm A');
      const endMoment = moment(formattedTime, 'hh:mm A');
      if (startMoment.isValid() && endMoment.isValid() && endMoment.isSameOrBefore(startMoment)) {
        setShowMessage('End time must be later than start time');
        setEndDateTimeModalVisible(false);
        setMessageModalVisible(true);
        return;
      }
    }

    setLocalDateAndTime(next);
    const contents =
      (next.selectedStartDate || '') + ',' +
      (formattedDate) + ',' +
      (next.selectedStartTime ? next.selectedStartTime[0] + '-' + next.selectedStartTime[1] : '') + ',' +
      (timeParts[0] + '-' + timeParts[1]);
    addinputFunction({ ...item, content_note: contents }, contents, '');
    setEndDateTimeModalVisible(false);
  };

  const KeyboradCloseForTimeOrDate = () => {
    Keyboard.dismiss();
    setSeperateTimeModalIsVisible(true);
  }
  const isNumericInput =
  Platform.OS === 'ios' &&
  (
    item?.numeric_type !== 'General Fields' ||
    (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit !== 'Text Input' &&
      item?.numeric_unit !== 'Email input'
    )
  );

const isGeneralTextInput =
  item?.numeric_type === 'General Fields' &&
  item?.numeric_unit === 'Text Input';

  const shouldShowDoneButton =
  Platform.OS === 'ios' && isGeneralTextInput;

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleOpenAttachPicker = useCallback(() => {
    const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
    if (!callbacks) return;

    openAttachNoteModal('attachment', item.workorder_step_id, {
      item,
      route,
      sono,
      reference_id:     MathTruncHandler(item?.workorder_step_id),
      reference_type:   workflowReferenceTypes().step,
      handleimgChange:  callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  const formatDateUnit = (numeric_unit) => {
    if (numeric_unit === 'Month/Day/Year') {
      return 'MM/DD/YYYY';
    } else if (numeric_unit === 'Day/Month/Year') {
      return 'DD/MM/YYYY';
    }
  }
 
  return (
    <>

              <View ref={stepViewRef} style={WorkFlowStyles.addInpt}>
            <StepNameIconsHeader
                  item={item}
                  IconComponent={CheildIcon}
                  iconSize={30}
                  handleCheckbox={handleCheckbox}
                  onOpenAttachPicker={handleOpenAttachPicker}
                />
 {expanded && <>   
                 <StepInstruction item={item}/>
  
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                      Content : {' '}  
                      {item?.numeric_type === 'General Fields'
                        ? item?.numeric_unit
                        : `${item?.numeric_type} ${item?.numeric_unit}`}
                  </Text>
                  {(item?.numeric_type === 'Date/Time' ||
                    item?.numeric_type === 'Date') &&
                    (item?.numeric_unit === 'Month/Day/Year' ||
                      item?.numeric_unit === 'Day/Month/Year') && (
                     
                    
                          <View
                            style={styles.genericFeildContainer}>
                            <Pressable
                              disabled= {statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              onPress={openStartDateModal}>
                              <View
                                style={WorkFlowStyles.calendarStyles(orientation)}>
                                {localDateAndTime?.selectedStartDate ? (
                                  <Text
                                    style={styles.selectStartDataTxt}>
                                    {moment(
                                      localDateAndTime?.selectedStartDate,
                                      formatDateUnit(item?.numeric_unit),
                                    ).format(formatDateUnit(item?.numeric_unit))}
                                  </Text>
                                ) : (
                                  <Text
                                    style={[styles.selectStartDataTxt, styles.selectStartDataTxtColor]}>
                                    Input Date ({numericUnitShortcuts[item?.numeric_unit?.trim()?.toLowerCase()] || item?.numeric_unit})
                                  </Text>
                                )}
                              </View>
                            </Pressable>
                          </View>
  
                      
                     
                    )}
  
                  {(item?.numeric_type === 'Date/Time' ||
                    item?.numeric_type === 'Date') &&
                    (item?.numeric_unit === 'Day of the week selection' ||
                      item?.numeric_unit === 'Day of the week') && (
                     
                          <View
                            style={styles.dateTimeContainerView}>
  
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              onPress={openCustomCalendarModal}>
                              <View
                                style={WorkFlowStyles.calendarStyles(orientation)}>
                                <Text
                                  style={styles.weekDayTxt(item?.content_note)}>
                                  {item?.content_note
                                    ? item?.content_note
                                    : 'Select Weekday'}
                                </Text>
                              </View>
                            </Pressable>
                          </View>
                      
                    )}
  
                  {(item?.numeric_type === 'Date/Time' ||
                    item?.numeric_type === 'Date') &&
                    item?.numeric_unit === 'Month' && (
                  
                          <View
                            style={styles.dateTimeContainerView}>
  
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              onPress={openCustomCalendarModal}>
                              <View
                                style={WorkFlowStyles.calendarStyles(orientation)}>
                                <Text
                                  style={styles.weekDayTxt(item?.content_note)}>
                                  {item?.content_note
                                    ? item?.content_note
                                    : 'Select Month'}
                                </Text>
                              </View>
  
                            </Pressable>
                          </View>
                       
                    )}
  
                  {(item?.numeric_type === 'Date/Time' ||
                    item?.numeric_type === 'Date') &&
                  item?.numeric_unit === 'Month/Year' ? (
                 
                        <View
                          style={styles.monthYearContainer}>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              onPress={openCustomCalendarModal}>
                            <View
                              style={WorkFlowStyles.calendarStyles(orientation)}>
                              <Text
                                style={[styles.weekDayTxt(item?.content_note), styles.letterSpacing0_5]}>
                                {item?.content_note
                                  ? item?.content_note
                                  : `Input Date (${numericUnitShortcuts[item?.numeric_unit?.trim()?.toLowerCase()] || item?.numeric_unit})`}
                              </Text>
                            </View>
                          </Pressable>
                        </View>

                  ) : item?.numeric_unit === 'Year' ? (
                 
                        <View
                          style={styles.monthYearContainer}>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              onPress={openCustomCalendarModal}>
                            <View
                              style={WorkFlowStyles.calendarStyles(orientation)}>
                              <Text
                              style={[styles.weekDayTxt(item?.content_note), styles.letterSpacing0_5]}>
                                {item?.content_note
                                  ? item?.content_note
                                  : 'Select Year'}
                              </Text>
                            </View>
                          </Pressable>
                        </View>
                  ) : (
                    ''
                  )}
  
                  {(item?.numeric_type === 'Date/Time' ||
                    item?.numeric_type === 'Date') &&
                    item?.numeric_unit === 'Day' && (
                  
                          <View
                            style={styles.monthYearContainer}>
  
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_calendar(item?.workorder_step_id)}
                              onPress={openCustomCalendarModal}>
                              <View
                                style={WorkFlowStyles.calendarStyles(orientation)}>
                                <Text
                                  style={styles.weekDayTxt(item?.content_note)}>
                                  {item?.content_note
                                    ? item?.content_note
                                    : 'Select Day'}
                                </Text>
                              </View>
                            </Pressable>
                          </View>
                      
                    )}
                  {item?.numeric_type === 'Date/Time' &&
                    item?.numeric_unit === 'Long/Short' && (
                   
                          <View
                            style={styles.monthYearContainer}>
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              onPress={openStartTimeModal}>
                              <View
                                style={styles.dateLongShort}>
                                {localDateAndTime?.selectedStartTime &&
                                localDateAndTime?.selectedStartTime.length ===
                                  2 ? (
                                  <Text
                                    style={styles.selectStartTime}>
                                    {localDateAndTime?.selectedStartTime[0]}
                                  </Text>
                                ) : (
                                  <Text
                                    style={styles.selectStartTimeMedium}>
                                    Input Time
                                  </Text>
                                )}
                              </View>
                            </Pressable>
                            <View
                              style={styles.selectedStartTimeOne}>
                              {localDateAndTime?.selectedStartTime &&
                              localDateAndTime?.selectedStartTime.length === 2 ? (
                                <Text
                                  style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedStartTime[1]}
                                </Text>
                              ) : (
                                <Text
                                  style={styles.selectStartTime}>
                                  AM/PM
                                </Text>
                              )}
                            </View>
                            <View
                              style={styles.contentCenterWithML}>
                              <Text
                                style={styles.selectStartTime}>
                                On
                              </Text>
                            </View>
  
                            <View
                              style={styles.contentCenterWithRowML}>
                              <Pressable
                                disabled={statusData?.complete_status == 1}
                                testID={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              onPress={openStartDateModal}>
                                <View
                                  style={styles.startDateContainer}>
                                  {localDateAndTime?.selectedStartDate ? (
                                    <Text
                                      style={styles.selectStartTime}>
                                      {localDateAndTime?.selectedStartDate}
                                    </Text>
                                  ) : (
                                    <Text
                                      style={styles.selectStartTimeMedium}>
                                      Input Date (M/D/Y)
                                    </Text>
                                  )}
                                </View>
                              </Pressable>
                            </View>
                          </View>
                    )}
                  {item?.numeric_type === 'Date/Time' &&
                    item?.numeric_unit === 'Select multiple Dates' && (
                      <View>
                          <View
                            style={styles.multipleDatesContainer}>
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              onPress={openStartTimeModal}>
                              <View
                                style={WorkFlowStyles.calendarStyles(orientation)}>
                                {localDateAndTime?.selectedStartTime &&
                                localDateAndTime?.selectedStartTime.length ===
                                  2 ? (
                                  <Text
                                    style={styles.selectStartTime}>
                                    {localDateAndTime?.selectedStartTime[0]}
                                  </Text>
                                ) : (
                                  <Text
                                    style={styles.selectStartTimeMedium}>
                                    Input Time
                                  </Text>
                                )}
                              </View>
                            </Pressable>
                            <View
                              style={styles.startTimeContainer}>
                              {localDateAndTime?.selectedStartTime &&
                              localDateAndTime?.selectedStartTime.length === 2 ? (
                                <Text
                                  style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedStartTime[1]}
                                </Text>
                              ) : (
                                <Text
                                  style={styles.selectStartTimeMedium}>
                                  AM/PM
                                </Text>
                              )}
                            </View>
                            <View
                              style={styles.contentCenterWithML10}>
                              <Text
                                style={styles.selectStartTimeMedium}>
                                To
                              </Text>
                            </View>
                          </View>
                          {/* Second Line */}
                          <View
                            style={styles.contentCenterWithRowMT}>
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              onPress={openStartDateModal}>
                              <View
                                style={styles.selectStartDate}>
                                {localDateAndTime?.selectedStartDate ? (
                                  <Text
                                    style={styles.selectStartTime}>
                                    {localDateAndTime?.selectedStartDate}
                                  </Text>
                                ) : (
                                  <Text
                                    style={styles.selectStartTimeMedium}>
                                    Input Date (M/D/Y)
                                  </Text>
                                )}
                              </View>
                            </Pressable>
                            <View
                              style={styles.contentCenterWithML10}>
                              <Text
                                style={styles.selectStartTimeMedium}>
                                And
                              </Text>
                            </View>
                            <Pressable
                              disabled={statusData?.complete_status == 1}
                              testID={workflows_test_ids.workflow_numeric_open_end_date(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_end_date(item?.workorder_step_id)}
                            onPress={openEndDateModal}>
                              <View
                                style={[styles.selectStartDate, styles.ml10]}>
                                {localDateAndTime?.selectedEndDate ? (
                                  <Text
                                    style={styles.selectStartTime}>
                                    {localDateAndTime?.selectedEndDate}
                                  </Text>
                                ) : (
                                  <Text
                                    style={styles.selectStartTime}>
                                    Input Date (M/D/Y)
                                  </Text>
                                )}
                              </View>
                            </Pressable>
                          </View>
                        </View>
                    )}
                  {item?.numeric_type === 'Date/Time' &&
                    item?.numeric_unit === 'Date Range' && (
                      <View style={styles.dateRangeFieldsColumn}>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_start_datetime(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_datetime(item?.workorder_step_id)}
                            onPress={openStartDateTimeModal}>
                            <View style={styles.dateTimeSingleBox}>
                              {localDateAndTime?.selectedStartDate || localDateAndTime?.selectedStartTime?.length === 2 ? (
                                <Text style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedStartTime?.[0] || '--:--'}
                                  {' '}
                                  {localDateAndTime?.selectedStartTime?.[1] || ''}
                                  {' on '}
                                  {localDateAndTime?.selectedStartDate || 'M/D/Y'}
                                </Text>
                              ) : (
                                <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                  Input Time &amp; Date(MM/DD/YYYY)
                                </Text>
                              )}
                            </View>
                          </Pressable>
                          <View style={styles.dateRangeToLabelView}>
                          <Text style={styles.dateRangeToLabel}>To</Text>
                          </View>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_end_datetime(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_end_datetime(item?.workorder_step_id)}
                            onPress={openEndDateTimeModal}>
                            <View style={[styles.dateTimeSingleBox, styles.mb4]}>
                              {localDateAndTime?.selectedEndDate || localDateAndTime?.selectedEndTime?.length === 2 ? (
                                <Text style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedEndTime?.[0] || '--:--'}
                                  {' '}
                                  {localDateAndTime?.selectedEndTime?.[1] || ''}
                                  {' on '}
                                  {localDateAndTime?.selectedEndDate || 'M/D/Y'}
                                </Text>
                              ) : (
                                <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                  Input Time &amp; Date(MM/DD/YYYY)
                                </Text>
                              )}
                            </View>
                          </Pressable>
                      </View>
                    )}
                  {/* added new */}
                  {item?.numeric_type === 'Date' &&
                    item?.numeric_unit === 'Date Range' && (
                      <View
                        style={styles.newDataRangeContainer}>
                        <Pressable
                          testID={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_date(item?.workorder_step_id)}
                              onPress={openStartDateModal}>
                          <View
                            style={styles.selectStartDate}>
                            {localDateAndTime?.selectedStartDate ? (
                              <Text style={styles.selectStartTime}>
                                {localDateAndTime?.selectedStartDate}
                              </Text>
                            ) : (
                              <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                Input Date (M/D/Y)
                              </Text>
                            )}
                          </View>
                        </Pressable>
                        <View style={styles.contentCenterWithML10}>
                          <Text style={styles.selectStartTimeMedium}>To</Text>
                        </View>
                        <View
                          style={styles.contentCenterWithRow}>
                          <Pressable
                            testID={workflows_test_ids.workflow_numeric_open_end_date(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_end_date(item?.workorder_step_id)}
                            onPress={openEndDateModal}>
                            <View
                              style={[styles.selectStartDate, styles.ml10]}>
                              {localDateAndTime?.selectedEndDate ? (
                                <Text style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedEndDate}
                                </Text>
                              ) : (
                                <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                  Input Date (M/D/Y)
                                </Text>
                              )}
                            </View>
                          </Pressable>
                        </View>
                      </View>
                    )}

                  {item?.numeric_type === 'Date/Time' &&
                    item?.numeric_unit === 'Time' && (
                      <View style={styles.dateRangeFieldsColumn}>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_start_datetime(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_datetime(item?.workorder_step_id)}
                            onPress={openStartDateTimeModal}>
                            <View style={styles.dateTimeSingleBox}>
                              {localDateAndTime?.selectedStartDate || localDateAndTime?.selectedStartTime?.length === 2 ? (
                                <Text style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedStartTime?.[0] || '--:--'}
                                  {' '}
                                  {localDateAndTime?.selectedStartTime?.[1] || ''}
                                  {' on '}
                                  {localDateAndTime?.selectedStartDate || 'M/D/Y'}
                                </Text>
                              ) : (
                                <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                  Input Time &amp; Date(MM/DD/YYYY)
                                </Text>
                              )}
                            </View>
                          </Pressable>
                          <View style={styles.dateRangeToLabelView}>
                            <Text style={styles.dateRangeToLabel}>To</Text>
                          </View>
                          <Pressable
                            disabled={statusData?.complete_status == 1}
                            testID={workflows_test_ids.workflow_numeric_open_end_datetime(item?.workorder_step_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_numeric_open_end_datetime(item?.workorder_step_id)}
                            onPress={openEndDateTimeModal}>
                            <View style={[styles.dateTimeSingleBox, styles.mb4]}>
                              {localDateAndTime?.selectedEndDate || localDateAndTime?.selectedEndTime?.length === 2 ? (
                                <Text style={styles.selectStartTime}>
                                  {localDateAndTime?.selectedEndTime?.[0] || '--:--'}
                                  {' '}
                                  {localDateAndTime?.selectedEndTime?.[1] || ''}
                                  {' on '}
                                  {localDateAndTime?.selectedEndDate || 'M/D/Y'}
                                </Text>
                              ) : (
                                <Text style={[styles.selectStartTime, styles.selectStartDataTxtColor]}>
                                  Input Time &amp; Date(MM/DD/YYYY)
                                </Text>
                              )}
                            </View>
                          </Pressable>
                      </View>
                    )}
                </View>

                <View style={[WorkFlowStyles.textInptStyle, styles.dateDisplay(item?.numeric_type)]}>
                  <View style={WorkFlowStyles.searchandtextView}>
                    <View>
                      {item?.numeric_type === 'Time' ? (
                          item?.numeric_unit === 'Hours' ||
                            item?.numeric_unit === 'Minutes' ||
                            item?.numeric_unit === 'Seconds' ||
                            item?.numeric_unit === 'Milliseconds' ? (
                                <View style={styles.ViewFlex}>
                                  <View style={WorkFlowStyles.timeInputFieldView}>
                                    <TextInput
                                      testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                                      accessible={true}
                                      accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                                      ref={timeInputRef}
                                      style={WorkFlowStyles.txtInptStyle4(true)}
                                      value={inputBuffer.current[item.workorder_step_id] ?? (item?.content_note || "")}
                                      keyboardType='decimal-pad'
                                      onChangeText={text => {
                                       const sanitized = text.replaceAll(/[^0-9.]/g, '');
                                        handleTextChange(sanitized.toString(), item, "");
                                      }}
                                      placeholder="Enter Value"
                                      placeholderTextColor="#CCCCCC"
                                      onFocus={onFocusInputForDone}
                                      onBlur={() => {
                                        hideKeyboardDone();
                                        const bufferText = inputBuffer.current[item.workorder_step_id] ?? item?.content_note ?? "";
                                        const sanitized = bufferText.replace(/[^0-9]/g, '');
                                        debouncedAddInputFunction(item, sanitized, "");
                                      }}
                                    />
   
                                    {/* Arrow buttons */}
                                    {/* <View
                                      style={WorkFlowStyles.timeInputArrowButtonView}
                                      pointerEvents="box-none"
                                      onBlur={() => {
                                        const bufferText = inputBuffer.current[item.workorder_step_id] ?? item?.content_note ?? "";
                                        const sanitizedText = bufferText.replace(/[^0-9]/g, "");
                                        debouncedAddInputFunction(item, sanitizedText, "");
                                      }}>
                                      <Pressable
                                        disabled={statusData?.complete_status == 1}
                                        onPress={() => {
                                          timeInputRef.current?.focus();
                                          let num = inputBuffer.current[item.workorder_step_id] ? Number(inputBuffer.current[item.workorder_step_id]) + 1 : 1;
                                          handleTextChange(num.toString(), item, "");
                                        }}>
                                        <Text style={WorkFlowStyles.timeArrowButton}>▲</Text>
                                      </Pressable>
                                      <Pressable
                                        disabled={statusData?.complete_status == 1}
                                        onPress={() => {
                                          timeInputRef.current?.focus();
                                          let num = inputBuffer.current[item.workorder_step_id] ? Number(inputBuffer.current[item.workorder_step_id]) - 1 : 1;
                                          if (num < 1) num = 1;
                                          handleTextChange(num.toString(), item, "");
                                        }}>
                                        <Text style={WorkFlowStyles.timeArrowButton}>▼</Text>
                                      </Pressable>
                                    </View> */}
                                  </View>
                                </View>
                          ) : item?.numeric_unit === 'Timeframe' ? (
                              <View style={WorkFlowStyles.timeFrameView}>
                                <View style={styles.timeFrameInnerView}>
                                  <Pressable disabled={statusData?.complete_status == 1} testID={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              onPress={openStartTimeModal}>
                                    <View
                                      style={WorkFlowStyles.timeFrameStartEndTime}>
                                      {localDateAndTime?.selectedStartTime?.length === 2 ? (
                                        <Text style={styles.timerFrameText}>
                                          {localDateAndTime.selectedStartTime[0]}
                                        </Text>
                                      ) : (
                                        <Text style={styles.timeFrameTextwithColor}>Input Time</Text>
                                      )}
                                    </View>
                                  </Pressable>
                                  <View style={WorkFlowStyles.dateAndTime}>
                                    {localDateAndTime?.selectedStartTime?.length === 2 ? (
                                      <Text style={styles.timerFrameText}>
                                        {localDateAndTime.selectedStartTime[1]}
                                      </Text>
                                    ) : (
                                      <Text style={styles.timeFrameTextwithColor}>AM/PM</Text>
                                    )}
                                  </View>
                                </View>
                                <View style={[styles.alignJustifyCenters, styles.timeFrameToLabel]}>
                                  <Text style={styles.betweenTextStyle}>To</Text>
                                </View>
                                <View style={styles.flexRowAlignCenter}>
                                  <Pressable disabled={statusData?.complete_status == 1} testID={workflows_test_ids.workflow_numeric_open_end_time(item?.workorder_step_id)}
                                  accessible={true}
                                  accessibilityLabel={workflows_test_ids.workflow_numeric_open_end_time(item?.workorder_step_id)}
                                  onPress={openEndTimeModal}>
                                    <View
                                      style={WorkFlowStyles.timeFrameStartEndTime}>
                                      {localDateAndTime?.selectedEndTime?.length === 2 ? (
                                        <Text style={styles.timerFrameText}>
                                          {localDateAndTime.selectedEndTime[0]}
                                        </Text>
                                      ) : (
                                        <Text style={styles.timeFrameTextwithColor}>Input Time</Text>
                                      )}
                                    </View>
                                  </Pressable>
                                  <View style={WorkFlowStyles.dateAndTime}>
                                    {localDateAndTime?.selectedEndTime?.length === 2 ? (
                                      <Text style={styles.timerFrameText}>
                                        {localDateAndTime.selectedEndTime[1]}
                                      </Text>
                                    ) : (
                                      <Text style={styles.timeFrameTextwithColor}>AM/PM</Text>
                                    )}
                                  </View>
                                </View>
                              </View>
                          ) : (
                            <Pressable
                              testID={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              accessible={true}
                              accessibilityLabel={workflows_test_ids.workflow_numeric_open_start_time(item?.workorder_step_id)}
                              onPress={KeyboradCloseForTimeOrDate} activeOpacity={0.8}>
                              <TextInput
                                testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                                accessible={true}
                                accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                                style={WorkFlowStyles.txtInptStyle4(true)}
                                editable={false}
                                pointerEvents="none"
                                value={item?.content_note || ''}
                                placeholder="Enter Time"
                                placeholderTextColor="#CCCCCC"
                                keyboardType="default"
                              />
                            </Pressable>
                          )
                        ) : item?.numeric_type === 'General Fields' &&
                        item?.numeric_unit === 'Max/Min input' ? (
                        <View style={styles.rowGap}>
                          <View style={styles.flexRowAlignCenter}>
                            <Text style={styles.mr2}>Min:</Text>
                            <TextInput
                              testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                              accessible={true}
                              accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                              ref={minInputRef}
                              editable={statusData?.complete_status != 1}
                              style={WorkFlowStyles.maxtxtInptStyle(true)}
                              placeholder="Enter Min Value"
                              placeholderTextColor="#CCCCCC"
                              keyboardType='decimal-pad'
                              onChangeText={text => {
                                const sanitizedText = text?.replace(
                                  /[^0-9.]/g,
                                  '',
                                );
                                handleTextChange(sanitizedText, item, 'min');
                              }}
                              onFocus={onFocusInputForDone}
                              onBlur={() => {
                                hideKeyboardDone();
                                const bufferText = inputBuffer.current[item.workorder_step_id] ?? item?.content_note ?? "";
                                const sanitizedText = bufferText.replace(/[^0-9.-]/g, '');
                                debouncedAddInputFunction(item, sanitizedText, 'min');
                              }}
                              value={(inputBuffer.current[item.workorder_step_id] || item?.content_note || '').split('-')[0] || ''}
                              maxLength={50}
                              numberOfLines={1}
                              textAlign="left"
                              submitBehavior="submit"
                              onSubmitEditing={() => {
                                const parts = getBufferedValue(item).split('-');
                                if (parts[1]?.trim()?.length <= 0) {
                                  maxInputRef.current?.focus();
                                } else {
                                  onKeyboardClose();
                                }
                              }}
                            />
                          </View>
                          <View style={styles.flexRowAlignCenter}>
                            <Text style={styles.mr2}>Max:</Text>
                            <TextInput
                              testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                              accessible={true}
                              accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                              ref={maxInputRef}
                              editable={statusData?.complete_status != 1}
                              style={WorkFlowStyles.maxtxtInptStyle(true)}
                              placeholder="Enter Max Value"
                              placeholderTextColor="#CCCCCC"
                              keyboardType='decimal-pad'
                              onChangeText={text => {
                                const sanitizedText = text?.replace(
                                  /[^0-9.]/g,
                                  '',
                                );
                                handleTextChange(sanitizedText, item, 'max');
                              }}
                              onFocus={onFocusInputForDone}
                              onBlur={() => {
                                hideKeyboardDone();
                                const bufferText = inputBuffer.current[item.workorder_step_id] ?? item?.content_note ?? "";
                                const sanitizedText = bufferText.replace(/[^0-9.-]/g, '');
                                debouncedAddInputFunction(item, sanitizedText, 'max');
                              }}
                              value={(inputBuffer.current[item.workorder_step_id] || item?.content_note || '').split('-')[1] || ''}
                              maxLength={50}
                              numberOfLines={1}
                              textAlign="left"
                              submitBehavior="submit"
                              onSubmitEditing={() => {
                                const parts = getBufferedValue(item).split('-');
                                if (parts[0]?.trim()?.length <= 0) {
                                  minInputRef.current?.focus();
                                } else {
                                  onKeyboardClose();
                                }
                              }}
                            />
                          </View>
                        </View>
                      ) : (
                        <View>
                          {/* <TextInput
                            testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                            style={WorkFlowStyles.txtInptStyle3(item?.numeric_type === 'Text Field')}
                            onFocus={onFocusInput}
                            editable={statusData?.complete_status != 1}
                            onBlur={onBlurInput}
                            onChangeText={onChangeInputText}
                            value={getDisplayValue(item)}
                            keyboardType={
                              item?.numeric_type === 'General Fields' &&
                                (item?.numeric_unit === 'Text Input' || item?.numeric_unit === 'Email input')
                                ? 'default'
                                : 'decimal-pad'
                            }
                            placeholder={
                              item?.numeric_type === 'General Fields'
                                ? item?.numeric_unit === 'Email input'
                                  ? 'Enter E-mail'
                                  : item?.numeric_unit === 'Phone number input'
                                    ? 'Enter Phone Number'
                                    : 'Enter Value'
                                : 'Enter Value'
                            }
                            placeholderTextColor="#CCCCCC"
                            textAlign="left"
                            maxLength={item?.numeric_unit === 'Phone number input' ? 12 : 50}
                            submitBehavior="submit"
                            onSubmitEditing={onKeyboardClose}
                          /> */}
                          {/* <TextInput
  testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
  style={[
    WorkFlowStyles.txtInptStyle3(item?.numeric_type === 'Text Field'),
    isGeneralTextOrEmail && styles.redInput   // 🔥 APPLY RED
  ]}
  onFocus={onFocusInput}
  editable={statusData?.complete_status != 1}
  onBlur={onBlurInput}
  onChangeText={onChangeInputText}
  value={getDisplayValue(item)}

  keyboardType={isGeneralTextOrEmail ? 'default' : 'decimal-pad'}

  placeholder={
    item?.numeric_type === 'General Fields'
      ? item?.numeric_unit === 'Email input'
        ? 'Enter E-mail'
        : item?.numeric_unit === 'Phone number input'
          ? 'Enter Phone Number'
          : 'Enter Value'
      : 'Enter Value'
  }

  placeholderTextColor="#CCCCCC"
  textAlign="left"
  maxLength={item?.numeric_unit === 'Phone number input' ? 12 : 50}
  submitBehavior="submit"
  onSubmitEditing={onKeyboardClose}

  multiline={isGeneralTextOrEmail}        // ✅ multiline
  numberOfLines={isGeneralTextOrEmail ? 4 : 1}
/> */}

{/* <TextInput
  testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
  style={[
    WorkFlowStyles.txtInptStyle3(item?.numeric_type === 'Text Field'),
    isGeneralTextInput && styles.redInput   // 🔥 ONLY Text Input
  ]}
  onFocus={onFocusInput}
  editable={statusData?.complete_status != 1}
  onBlur={onBlurInput}
  onChangeText={onChangeInputText}
  value={getDisplayValue(item)}

  keyboardType={isGeneralTextInput ? 'default' : 'decimal-pad'}

  placeholder={
    item?.numeric_type === 'General Fields'
      ? item?.numeric_unit === 'Email input'
        ? 'Enter E-mail'
        : item?.numeric_unit === 'Phone number input'
        ? 'Enter Phone Number'
        : 'Enter Value'
      : 'Enter Value'
  }

  placeholderTextColor="#CCCCCC"
  textAlign="left"
  maxLength={item?.numeric_unit === 'Phone number input' ? 12 : 50}
  submitBehavior="submit"
  onSubmitEditing={onKeyboardClose}

  multiline={isGeneralTextInput}   // ✅ only for Text Input
  numberOfLines={isGeneralTextInput ? 4 : 1}
/> */}

{isGeneralTextInput ? (
  <>
    <CustomTextInputField
      testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
      accessible={true}
      accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
      value={textInputValue}                  // ← state, not getDisplayValue
      onChangeText={onChangeInputText}
      onFocus={onFocusTextInput}
      onBlur={onBlurTextInput}
      editable={statusData?.complete_status != 1}
      keyboardType="default"
      placeholder="Enter Value"
      submitBehavior="submit"
      onSubmitEditing={onKeyboardClose}
      WorkFlowCustomTextInput ={true}
    />
  </>

) : (

  //  KEEP OLD INPUT FOR EVERYTHING ELSE
  <TextInput
    testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
    accessible={true}
    accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
    style={WorkFlowStyles.txtInptStyle3(item?.numeric_type === 'Text Field')}
    onFocus={onFocusInput}
    editable={statusData?.complete_status != 1}
    onBlur={onBlurInput}
    onChangeText={onChangeInputText}
    value={getDisplayValue(item)}

    keyboardType={
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Email input'
        ? 'default'
        : 'decimal-pad'
    }

    placeholder={
      item?.numeric_type === 'General Fields'
        ? item?.numeric_unit === 'Email input'
          ? 'Enter E-mail'
          : item?.numeric_unit === 'Phone number input'
          ? 'Enter Phone Number'
          : 'Enter Value'
        : 'Enter Value'
    }

    placeholderTextColor="#CCCCCC"
    textAlign="left"
    maxLength={item?.numeric_unit === 'Phone number input' ? 12 : 50}
    submitBehavior="submit"
    onSubmitEditing={onKeyboardClose}
  />

)}

                          {genericFieldError.phoneNumber?.length > 0 && (
                            <Text style={styles.colorRed}>{genericFieldError.phoneNumber}</Text>
                          )}
                          {genericFieldError.email?.length > 0 && (
                            <Text style={styles.colorRed}>{genericFieldError.email}</Text>
                          )}
                        </View>
                      )}
                    </View>

                    {(item?.numeric_type === 'Area' || item?.numeric_type === 'Volume') && (
                      <View style={styles.ml4}>
                        <Text style={WorkFlowStyles.customTextPer(fontSize)}>Per</Text>
                      </View>
                    )}

                    <View style={[WorkFlowStyles.customtxtinptView, styles.width58p]}>
                      <Pressable style={styles.dynamicMarginLeft(item?.numeric_type)}>
                        {item?.numeric_type !== 'General Fields' &&
                          (item?.numeric_type === 'Area' || item?.numeric_type === 'Volume' ? (
                            <View style={styles.numericUnitContainer}>
                              <Text style={styles.numericUnitText}>
                                {numericUnitShortcuts[item?.numeric_unit?.trim()?.toLowerCase()] || item?.numeric_unit}
                              </Text>
                            </View>
                          ) : (
                            <View style={styles.numericUnitContainer}>
                              <Text style={styles.numericUnitText}>
                                {numericUnitShortcuts[item?.numeric_unit?.trim()?.toLowerCase()] || item?.numeric_unit}
                              </Text>
                            </View>
                          ))}
                      </Pressable>
                    </View>
                  </View>
                </View></>}

        <RenderNoteComponent
            completeStepLevel={completeStepLevel}
            item={item}
            route={route}
            sono={sono}
        />

        <RenderWorkFlowAttachments
            navigation={navigation}
            route={route}
            sono={sono}
            assignmentId={assignmentId}
            completeStepLevel={completeStepLevel}
            item={item}
        />

        {errorModal.visible && (
          <ErrorMsgModal
            props={() => setErrorModal({ visible: false, message: [] })}
            props3={errorModal.visible}
            message={errorModal.message}
            woId={sono}
          />
        )}
              </View>

              {startDateModalIsVisible && (<DateTimePickerModal
              testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
              accessible={true}
              accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                        isVisible={startDateModalIsVisible}
                        mode={'date'}
                         modalPropsIOS={styles.modalPropsIOS}
                          backdropStyleIOS={styles.backdropStyleIOS}
                                 pickerStyleIOS={styles.pickerStyleIOS}
           pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                        date={(() => {
                          try {
                            if (item.content_note && item.content_note !== null) {
                              const parsedDate = moment(
                                localDateAndTime.selectedStartDate,
                                detectDateFormat(localDateAndTime.selectedStartDate, item)
                              );
                              return parsedDate.isValid() ? parsedDate.toDate() : new Date();
                            } else {
                              return new Date();
                            }
                          } catch (e) {
                            return new Date();
                          }
                        })()}
                        onConfirm={selectedStartDateFun}
                        display="inline"
                        themeVariant="light"
                        onCancel={() => {
                          setStartDateModalIsVisible(false);
                        }}
                      />)}
                      {endDateModalIsVisible && (<DateTimePickerModal
                      testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                      accessible={true}
                      accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                                isVisible={endDateModalIsVisible}
                                mode={'date'}
                                 modalPropsIOS={styles.modalPropsIOS}
                          backdropStyleIOS={styles.backdropStyleIOS}
                                 pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                                // minimumDate={new Date()}
                                date={(() => {
                                  try {
                                    if (item.content_note && item.content_note !== null) {
                                      const parsedDate = moment(
                                        localDateAndTime.selectedEndDate,
                                        'M/D/Y',
                                      );
                                      return parsedDate.isValid() ? parsedDate.toDate() : new Date();
                                    } else {
                                      return new Date();
                                    }
                                  } catch (e) {
                                    return new Date();
                                  }
                                })()}
                                onConfirm={selectedEndDateFun}
                                display="inline"
                                // themeVariant="light"
                                onCancel={() => {
                                  // removeLocalDateAndTimeKey('selectedEndDate');
                                  setEndDateModalIsVisible(false);
                                }}
                                // onReset={() => {
                                //   setLocalDateAndTime({
                                //     ...localDateAndTime,
                                //     selectedEndDate: '',
                                //   });
                                //   item.content_note = '';
                                //   addinputFunction(item, '', '');
                                //   setEndDateModalIsVisible(false);
                                // }} // Your reset function
                              />)}
            {calendarModalVisible && (<CustomCalendarModal
          visible={calendarModalVisible}
          onClose={() => setCalendarModalVisible(false)}
          onConfirm={(allDays, day, month, year) =>
            selectedMonthDayYear(allDays, day, month, year)
          }
          numericUnit={item?.numeric_unit}
          numericType={item?.numeric_type}
          content={item?.content_note}
        />)}
        {startTimeModalIsVisible && (<DateTimePickerModal
                          isVisible={startTimeModalIsVisible}
                          mode={'time'}
                          modalPropsIOS={styles.modalPropsIOS}
                                  backdropStyleIOS={styles.backdropStyleIOS}
                                         pickerStyleIOS={styles.pickerStyleIOS}
                   pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
                  pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                          date={(() => {
                            const timeStr = localDateAndTime?.selectedStartTime?.[0];
                            if (timeStr) {
                              const parsedTime = moment(timeStr, 'hh:mm');
                              return parsedTime.isValid() ? parsedTime.toDate() : new Date();
                            }
                            return new Date();
                          })()}
                          onConfirm={selectedStartTimeFun}
                          themeVariant="light"
                          onCancel={() => {
                            setStartTimeModalIsVisible(false);
                          }}
                        />)}

                
                
                {endTimeModalIsVisible && (<DateTimePickerModal
                  isVisible={endTimeModalIsVisible}
                  modalPropsIOS={styles.modalPropsIOS}
                          backdropStyleIOS={styles.backdropStyleIOS}
                                 pickerStyleIOS={styles.pickerStyleIOS}
           pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                  mode={'time'}
                  date={(() => {
                    const timeStr = localDateAndTime?.selectedEndTime?.[0];
                    if (timeStr) {
                      const parsedTime = moment(timeStr, 'hh:mm');
                      return parsedTime.isValid() ? parsedTime.toDate() : new Date();
                    }
                    return new Date();
                  })()}
                  onConfirm={selectedEndTimeFun}
                  themeVariant="light"
                  onCancel={() => {
                    // removeLocalDateAndTimeKey('selectedEndTime');
                    setEndTimeModalIsVisible(false);
                  }}
                />)}

                {startDateTimeModalVisible && (
                  <DateTimePickerModal
                    isVisible={startDateTimeModalVisible}
                    mode="datetime"
                    modalPropsIOS={styles.modalPropsIOS}
                    backdropStyleIOS={styles.backdropStyleIOS}
                    pickerStyleIOS={styles.pickerStyleIOS}
                    pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
                    pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                    date={(() => {
                      try {
                        const d = localDateAndTime?.selectedStartDate;
                        const t = localDateAndTime?.selectedStartTime?.join(' ');
                        if (d && t) {
                          const m = moment(`${d} ${t}`, 'M/D/Y hh:mm A');
                          if (m.isValid()) return m.toDate();
                        }
                        return new Date();
                      } catch { return new Date(); }
                    })()}
                    onConfirm={selectedStartDateTimeFun}
                    themeVariant="light"
                    onCancel={() => setStartDateTimeModalVisible(false)}
                  />
                )}

                {endDateTimeModalVisible && (
                  <DateTimePickerModal
                    isVisible={endDateTimeModalVisible}
                    mode="datetime"
                    modalPropsIOS={styles.modalPropsIOS}
                    backdropStyleIOS={styles.backdropStyleIOS}
                    pickerStyleIOS={styles.pickerStyleIOS}
                    pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
                    pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                    date={(() => {
                      try {
                        const d = localDateAndTime?.selectedEndDate;
                        const t = localDateAndTime?.selectedEndTime?.join(' ');
                        if (d && t) {
                          const m = moment(`${d} ${t}`, 'M/D/Y hh:mm A');
                          if (m.isValid()) return m.toDate();
                        }
                        return new Date();
                      } catch { return new Date(); }
                    })()}
                    onConfirm={selectedEndDateTimeFun}
                    themeVariant="light"
                    onCancel={() => setEndDateTimeModalVisible(false)}
                  />
                )}

                {messageModalVisible && (<ShowMessageModal
                          handleMessageModal={() => {
                            setMessageModalVisible(false);
                            setShowMessage('');
                          }}
                          messageModalVisible={messageModalVisible}
                          showMessage={showMessage}
                          multipleActions={false}
                          primaryResponseButton={Strings.BTNPOSITIVE}
                          primaryButtonIcon={CheckRing}
                        />)}
                            {seperateTimeModalIsVisible && (<DateTimePickerModal
                            testID={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
                            accessible={true}
                            accessibilityLabel={`${item?.type}/${item?.numeric_type}/${item?.numeric_unit}/${item?.workorder_step_id}`}
          isVisible={seperateTimeModalIsVisible}
          modalPropsIOS={styles.modalPropsIOS}
                          backdropStyleIOS={styles.backdropStyleIOS}
                                 pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
          mode={'time'}
          date={
            item.content_note !== '' && item.content_note !== null
              ? moment(item.content_note, ['hh:mm A']).toDate()
              : selectedSepTime
          }
          onConfirm={selectedSeperateTimeFun}
          onCancel={() => {
            setSeperateTimeModalIsVisible(false);
          }}
        />)}

</>
            )
}

export default React.memo(NumericTypeComponent)

const styles = StyleSheet.create({
  pickerComponentStyleIOS: (orientation) => ({ height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto' }),
  pickerContainerStyleIOS: (orientation) => ({
    flexDirection: orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
    justifyContent: 'center',
    marginTop: Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE && '10%'
  }),
  pickerStyleIOS: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  backdropStyleIOS: { width: 'auto' },
  modalPropsIOS: { supportedOrientations: ['portrait', 'landscape'] },
  ViewFlex: { flex: 1 },
  marginTop5: { marginTop: 5 },
  flexRowAlignCenter: { flexDirection: 'row', alignItems: 'center' },
  mr2: { marginRight: 2 },
  genericFeildContainer: { flexDirection: 'row', marginTop: 3, marginBottom: 4 },
  selectStartDataTxt: {
    marginHorizontal: 10,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
  selectStartDataTxtColor: { color: "#CCC" },
  dateTimeContainerView: { flexDirection: 'row', alignItems: 'center', marginTop: 5, marginBottom: 4 },
  weekDayTxt: (content_note) => ({
    marginHorizontal: 10,
    fontSize: theme.fontSize.sm,
    color: content_note ? 'black' : '#CCCCCC',
    fontFamily: theme.fontFamily.regular,
  }),
  letterSpacing0_5: { letterSpacing: 0.5 },
  monthYearContainer: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, alignItems: 'center', marginTop: 3, marginBottom: 4 },
  dateLongShort: {
    minHeight: 28,
    width: 90,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.bgColor,
  },
  selectStartTime: { fontSize: theme.fontSize.md, letterSpacing: 0.5, fontFamily: theme.fontFamily.regular, color: Colors.black },
  selectStartTimeMedium: { fontSize: theme.fontSize.md, letterSpacing: 0.5, fontFamily: theme.fontFamily.medium },
  selectedStartTimeOne: {
    marginLeft: 10,
    minHeight: 28,
    width: 80,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  startDateContainer: {
    minHeight: 28,
    width: 148,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.bgColor,
  },
  contentCenterWithML: { marginLeft: 8, justifyContent: 'center', alignItems: 'center' },
  contentCenterWithRowML: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  multipleDatesContainer: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, paddingHorizontal: 10, alignItems: 'center', marginTop: 3 },
  startTimeContainer: {
    marginLeft: 10,
    minHeight: 28,
    width: 90,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  contentCenterWithML10: { marginLeft: 10, justifyContent: 'center', alignItems: 'center' },
  contentCenterWithRowMT: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  selectStartDate: {
    minHeight: 28,
    width: 155,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.bgColor,
  },
  ml10: { marginLeft: 10 },
  mb4: { marginBottom: 4 },
  dateRangeContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 3, marginBottom: 4 },
  dateRangeFieldsColumn: { alignItems: 'flex-start', marginTop: 3, marginBottom: 4 },
  dateRangeToLabel: { marginVertical: 6, fontSize: theme.fontSize.md, fontFamily: theme.fontFamily.medium},
  dateRangeToLabelView: {width: 260, alignItems: 'center'},
  dateTimeSingleBox: {
    minHeight: 36,
    width: 260,
    paddingHorizontal: 2,
    borderWidth: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.bgColor,
  },
  newDataRangeContainer: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  contentCenterWithRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  dateTimeContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 3 },
  alignJustifyCenters: { alignItems: "center", justifyContent: "center" },
  ph5: { paddingHorizontal: 5 },
  mt4: { marginTop: 4 },
  colorRed: { color: 'red' },
  dateDisplay: (numeric_type) => ({
    display: numeric_type === 'Date' || numeric_type === 'Date/Time' ? 'none' : 'flex',
  }),
  timeFrameInnerView: { flexDirection: 'row', alignItems: 'center' },
  timeFrameToLabel: { marginVertical: 6 },
  timerFrameText: { fontSize: theme.fontSize.md, fontFamily: theme.fontFamily.regular, color: Colors.black },
  timeFrameTextwithColor: { fontSize: theme.fontSize.md, fontFamily: theme.fontFamily.regular, color: '#CCC' },
  betweenTextStyle: { fontSize: theme.fontSize.md, fontFamily: theme.fontFamily.medium, textAlign: 'center' },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  ml4: { marginLeft: 4 },
  width58p: { width: "57%" },
  numericUnitContainer: { flexWrap: 'wrap', flexDirection: 'row' },
  numericUnitText: { borderWidth: 1, padding: 5, borderRadius: 8, marginLeft: 1, borderColor: Colors.bgColor, fontSize: theme.fontSize.xs },
  dynamicMarginLeft: (numeric_type) => ({
    marginLeft: numeric_type === 'Text Field' ? 5 : 0,
    left: Platform.OS == 'ios' ? 1 : 0,
  }),
});