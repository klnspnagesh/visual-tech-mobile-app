import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  View,
  Modal,
  StyleSheet,
  TextInput,
  Platform,
  ActivityIndicator,
  Keyboard,
  Text,
  Pressable,
  FlatList,
  ScrollView,
  useWindowDimensions
} from 'react-native';
import {
  Mediacenter_values,
  NOTES,
  Varaitions,
  notesTagsTypes,
} from '../../utils/constants';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import { useNodeText } from '../../Hooks/usePageNames';
import { singularOf } from '../../utils/permissionTerms';
import {HandleModeChange} from '../../utils/OrientationChange';
import {generateUuidGlobal, Uuid} from '../../services/Uuid';
import {useFontSize} from '../../components/FontSizeContext';
import {
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {addWorkFlowNotesAsync, getAllNotesTypesFromLocalDb, getNotesTypes, getSelectedNoteTypeFromDb} from '../../services/NotesService';
import useIsConnected from '../../components/atoms/useIsConnected';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import { aiFunction } from '../../components/AIModal/AiHandlers';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import AiEnableDisableHandler from '../../components/AIModal/AiEnadleDisableHandler';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { useLoginDetailsStore, useNoteTypeList } from '../../store/globalStore';
import DynamicButton from '../../components/DynamicButton';
import DynamicButtonGroup from '../../components/molecules/DynamicButtonGroup';
import { notes_test_ids } from '../../utils/AutomationTestId';
import { extractNoteDescription } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isEstimateParent, workflowReferenceTypes } from '../workflow/WorkflowParent';
import ModalHeader from '../../components/molecules/ModalHeader';

const AddEditNoteNewModal = React.memo(({
  NoteModalVisible,
  handleNoteModal,
  sono,
  custNo,
  customerName,
  work_order_workflow_id,
  workorder_step_id,
  flag,
  isDetailsNotes,
  isWorkflowsAdd,
  handleinstantNotePush,
  isCustomerNotes,
  identifier,
  item,
  noteIdForUrl,
  isEquipmentNotes,
  isEdited,
  handleCustomerSelectedNoteId,
  addNoteForStepSoftReload,
  editNoteForStepSoftReload,
  navigation,
  isWorkflows,
  selectedWorkflowstepItem,
  route,
  isAddWorkflowNotes,
  // Equipment notes list callbacks (as AddEditNote takes them); optional.
  newNotePush,
  newHighlightedNoteIdPush,
}) => {
  const {fontSize} = useFontSize();
  // "Add <name>" from the sponsor's name for the notes node (e.g. "Add Dairy"):
  // customer or work order notes; equipment and workflow-step notes keep "Note".
  // (isWorkflowsAdd is also passed by the plain Notes / details / customer flows, so it isn't checked.)
  const nt = useNodeText();
  const notesLabelPath = isEquipmentNotes || isWorkflows || isAddWorkflowNotes
    ? undefined
    : isCustomerNotes ? 'customers.details.notes' : 'workOrders.details.notes';
  const noteName = singularOf(nt(notesLabelPath, 'Note'));
  const userDetails = useLoginDetailsStore.getState()?.userDetails
  const [noteLoading, setNoteLoading] = useState(false);
  const [discription, setDiscription] = useState('');
  const [title, setTitle] = useState('');
  const [noteId, setNoteId] = useState(0);
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [inputHeight, setInputHeight] = useState(100); // initial height
  const [openModal, setOpenModal] = useState(NoteModalVisible)
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const focusNoteOnMessageCloseRef = useRef(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedTypeValue, setSelectedTypeValue] = useState("");
  const [existedNoteType, setExistedNoteType] = useState("");

  const {
    noteTypeList,
  } = useNoteTypeList();
  const [stampVisibility, setStampVisibility] = useState({
    techCode: true,
    name: true,
    date: true,
    time: true,
  });

  const toggleStamp = key =>
    setStampVisibility(prev => ({...prev, [key]: !prev[key]}));

  const stampToggles = [
    {key: 'techCode', label: 'Tech Code'},
    {key: 'name', label: 'Name'},
    {key: 'date', label: 'Date'},
    {key: 'time', label: 'Time'},
  ];

  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions()
  const orientation = HandleModeChange();
  const uuid = Uuid();
  const isConnected = useIsConnected();
  const noteRef = useRef(null);
  const iconSizeValue = 20;

  const getWorkOrdersDetails = useCallback(async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];;
    await getWorkorderDetailsasync(sono, user, custNo);
  }, [sono, custNo]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => setKeyboardVisible(true),
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => setKeyboardVisible(false),
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [keyboardVisible]);

  useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(flag ? '' : extractNoteDescription(item?.content || item?.note));
    if (!flag && isEdited) {
      setStampVisibility(parseStampVisibility(item?.content || item?.note));
    }
    setTitle(item?.title ? item?.title : '');
    getSelectedNoteType();
    setNoteCannotBeSavedModal(false);
    if (!isConnected) {
      setNoteId(item?.note_id ? item?.note_id : item?.id ? item?.id : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isConnected && item !== undefined) {
      setNoteId(item?.note_id ? item?.note_id : item?.id ? item?.id : 0);
      setDiscription(extractNoteDescription(item?.content ? item?.content : item?.note));
    }
  }, []);

  const getSelectedNoteType = async () => {
    if (item?.note && item?.type) {
      setSelectedTypeValue(item?.type || '')
    } else {
      const storedType = await getSelectedNoteTypeFromDb(item?.note_id || item?.id, item?.reference_id);
      setSelectedTypeValue(storedType?.type || '')
      setExistedNoteType(storedType?.type || '');
    }
  }

  const buildEnabledStampParts = () => {
    const now = new Date();
    return [
      {key: 'techCode', text: useLoginDetailsStore.getState()?.[Strings.TECH_ID]},
      {key: 'name', text: useLoginDetailsStore.getState()?.[Strings.TECH_NAME]},
      {
        key: 'date',
        text: now.toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric',
        }), // 06/08/2026
      },
      {
        key: 'time',
        text: now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }), // 10:56 AM
      },
    ]
      .filter(part => stampVisibility[part.key])
      .map(part => part.text);
  };

  // Looks at a saved stamped note and decides which toggles were on when it was saved,
  // so re-opening it for editing restores the same Tech Code / Name / Date / Time state.
  const parseStampVisibility = (raw) => {
    const result = { techCode: false, name: false, date: false, time: false };
    if (!raw) return result;

    // handles both ["Descfirst" | 99 | SCOTT HEIER] and "Descfirst" | 99 | SCOTT HEIER
    const cleaned = raw.trim().replace(/^\[/, '').replace(/\]$/, '');

    const match = cleaned.match(
      /^\d+\s+'[^']*'\s*\|([\s\S]*)$|^'[^']*'\s*\|([\s\S]*)$|^\d+\s+"[^"]*"\s*\|([\s\S]*)$|^"[^"]*"\s*\|([\s\S]*)$/
    );
    if (!match) return result;

    const afterNote = match[1] || match[2] || match[3] || match[4] || '';
    const parts = afterNote.split('|').map(p => p.trim()).filter(Boolean);

    const dateRe = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
    const timeRe = /^\d{1,2}:\d{2}\s*(AM|PM)$/i;
    const techId = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? '');
    const techName = String(useLoginDetailsStore.getState()?.[Strings.TECH_NAME] ?? '');

    const leftovers = [];
    parts.forEach(p => {
      if (timeRe.test(p)) result.time = true;
      else if (dateRe.test(p)) result.date = true;
      else leftovers.push(p);
    });

    leftovers.forEach((p, index) => {
      if (techId && p === techId) result.techCode = true;
      else if (techName && p === techName) result.name = true;
      else if (index === 0) result.techCode = true;
      else result.name = true;
    });

    return result;
  };

  const completeDescriptionWithDateAndTime = (text) => {
    const stampParts = buildEnabledStampParts();

    // No stamp items enabled → just keep the description as-is
    if (stampParts.length === 0) {
      return text;
    }

    return `["${text}" | ${stampParts.join(' | ')}]`;
    // → [Description Wo comment ABAR | Alan Bargerstock | 06/08/2026 | 10:56 AM]
  };

  const showMessageModal = (message, focusNoteOnClose = false) => {
    focusNoteOnMessageCloseRef.current = focusNoteOnClose;
    setShowMessage(message);
    setMessageModalVisible(true);
  };

  const addEditNoteFun = async () => {
    if (isAddWorkflowNotes) {
      const trimmed = discription?.trim();
      if (!trimmed) {
        showMessageModal(Strings.NOTEDESCEMPTY);
        return;
      }
      handleinstantNotePush(trimmed);
      return
    };
    try {
      setNoteLoading(true);
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];;

      let error = '';

      if (!discription || discription?.trim() === '') {
        error = Strings.DESCRIPTIONERROR;
      }

      if (!title && !discription) {
        error = Strings.TILEDESCRIPTIONERROR;
      }

      if (!error) {
        try {
          let res;
          if (isConnected && (flag || isEdited)) {
            const requestBody = {
              content: (isCustomerNotes === true || !selectedTypeValue) ? discription : completeDescriptionWithDateAndTime(discription),
              title: '',
              type: selectedTypeValue,
            };
            const response = await addWorkFlowNotesAsync(
              item?.uuid_id,
              noteId,
              isCustomerNotes === true ? custNo : sono,
              isEstimateParent() ? 0 : sono || 0, // estimate notes carry no work order
              isCustomerNotes === true
                ? notesTagsTypes.customer
                : notesTagsTypes.work_order,

              requestBody,
              isCustomerNotes === true
                ? notesTagsTypes.customer
                : notesTagsTypes.work_order,
              custNo,
              identifier,
              uuid,
              isConnected,
              noteId,
              item,
              noteIdForUrl || item?.reference_id,
            );
            const {data} = response;
            const userDetails = {
              fullname: data?.notesResponse?.userDetails?.first_name + ' ' + data?.notesResponse?.userDetails?.last_name,
              user_id: data?.notesResponse?.userDetails?.user_id,
              technician_code: data?.notesResponse?.userDetails?.technician_code,
            }
            res = {
              data: {
                note: {
                  id: data?.notesResponse?.note_id,
                  type: data?.notesResponse?.type || '',
                  note: data?.notesResponse?.note,
                  title: data?.notesResponse?.title,
                  reference_type: data?.notesResponse?.reference_type,
                  reference_id: data?.notesResponse?.reference_id,
                  transaction_id: data?.notesResponse?.transaction_id,
                  uuid_id: data?.notesResponse?.uuid_id,
                  workorder_id: data?.notesResponse?.work_order_id,
                  userDetails:JSON.stringify(userDetails),
                  created_date: data?.notesResponse?.created_date,
                  modified_date: data?.notesResponse?.modified_date,
                },
              },

              reason: Mediacenter_values.Req_success,
              success: true,
            };
          } else {
            if (discription !== item?.content) {
              const uuidNo = await generateUuidGlobal();
              const requestBody = {
                content: (isCustomerNotes === true || !selectedTypeValue) ? discription : completeDescriptionWithDateAndTime(discription),
                title: title,
                technician: user,
                type: selectedTypeValue, 
              };

              const offlineData = await addWorkFlowNotesAsync(
                item?.uuid_id,
                noteId,
                isCustomerNotes === true ? custNo : sono,
                sono ? sono : 0,
                isCustomerNotes === true
                  ? notesTagsTypes.customer
                  : notesTagsTypes.work_order,

                requestBody,
                isCustomerNotes === true
                  ? notesTagsTypes.customer
                  : notesTagsTypes.work_order,
                custNo,
                identifier,
                uuidNo,
                isConnected,
                noteId,
                item,
                noteIdForUrl ? noteIdForUrl : item?.reference_id,
                userDetails
              );
  const userdetails = {
              fullname: offlineData?.data?.notesResponse?.userDetails?.first_name + ' ' + offlineData?.data?.notesResponse?.userDetails?.last_name,
              user_id: offlineData?.data?.notesResponse?.userDetails?.user_id,
              technician_code: offlineData?.data?.notesResponse?.userDetails?.technician_code || offlineData?.data?.notesResponse?.technician_id,
            }
              res = {
                data: {
                  note: {
                    id: offlineData?.data?.notesResponse?.note_id,
                    type: offlineData?.data?.notesResponse?.type || '',
                    note: offlineData?.data?.notesResponse?.note,
                    title: offlineData?.data?.notesResponse?.title,
                    reference_type:
                      offlineData?.data?.notesResponse?.reference_type,
                    reference_id:
                      offlineData?.data?.notesResponse?.reference_id,
                    transaction_id:
                      offlineData?.data?.notesResponse?.transaction_id,
                    uuid_id: offlineData?.data?.notesResponse?.uuid_id,
                    workorder_id:
                      offlineData?.data?.notesResponse?.work_order_id,
                    modified_date:
                      offlineData?.data?.notesResponse?.modified_date,
                      userDetails: JSON.stringify(userdetails),
                  },
                },
                reason: Mediacenter_values.Req_success,
                success: true,
              };
            } else {
              showMessageModal(Strings.NOTEEDITBEFORESAVE);
              setNoteLoading(false);
              return;
            }
          }

          if (isEquipmentNotes) {
            if (res?.success) {
              [res.data.note.owner] = [res.data.note.owner_id];

              const target = {
                content: null,
                date_created: null,
                id: null,
                owner: null,
                title: null,
              };

              target.content = res?.data?.note?.content;
              target.date_created = res?.data?.note?.last_modified;
              target.id = parseInt(res?.data?.note?.id, 10);
              target.owner = parseInt(res?.data?.note?.owner, 10);
              target.title = res?.data?.note?.title;

              newNotePush?.(target);
              newHighlightedNoteIdPush?.(target?.id);

              setDiscription('');
              setTitle('');
              handleNoteModal();
              SubNavigation({
                navigation: navigation.goBack(),
              });
            }
          } else if (isDetailsNotes) {
            if (res?.success) {
              await saveUserInLocalStorageAsync(
                +res?.data?.note?.id,
                'SelectedNoteId',
              );
              setDiscription('');
              setTitle('');
              handleinstantNotePush(res, isEdited);
              handleNoteModal();
            }
          } else if (isCustomerNotes) {
            if (res?.success) {
              handleCustomerSelectedNoteId(res?.data?.note, isEdited);

              setDiscription('');
              setTitle('');
              handleNoteModal();
            }
          } else {

        }
      } catch (err) {}
    } else {
      setNoteLoading(false);
      showMessageModal(Strings.NOTEDESCEMPTY, true);
    }
    setNoteLoading(false);
  }catch (err) {}
};

  const forWorkflowEditNote = async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]

    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription || discription?.trim() === '') {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      const requestBody = {
        content: selectedTypeValue ? completeDescriptionWithDateAndTime(discription) : discription,
        title: name,
        type: selectedTypeValue,
        technician: user,
      };
      setNoteLoading(true);
      if (isConnected && (flag || isEdited)) {
        const res = await addWorkFlowNotesAsync(
          item?.uuid_id,
          item?.note_id ? item?.note_id : noteId,
          isCustomerNotes === true ? custNo : sono,
          isEstimateParent() ? 0 : sono || 0, // estimate notes carry no work order
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : workflowReferenceTypes().step,
          requestBody,
          workflowReferenceTypes().step,
          custNo,
          identifier,
          uuid,
          isConnected,
          item?.note_id ? item?.note_id : noteId,
          workflowReferenceTypes().step, //reftype
          selectedWorkflowstepItem?.workorder_step_id, //refID
        );

        await editNoteForStepSoftReload(
          item?.note_id,
          route?.params?.i?.workorder_step_id,
          item.reference_type,
          res?.data?.notesResponse,
        );
      } else {
        const uuidNo = await generateUuidGlobal();
        const res = await addWorkFlowNotesAsync(
          item?.uuid_id,
          noteId,
          isCustomerNotes === true ? custNo : sono,
          isEstimateParent() ? 0 : sono || 0, // estimate notes carry no work order
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : workflowReferenceTypes().step,
          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuidNo,
          isConnected,
          noteId,
          workflowReferenceTypes().step, //reftype
          selectedWorkflowstepItem?.workorder_step_id
            ? selectedWorkflowstepItem?.workorder_step_id
            : item?.reference_id,
          userDetails,
        );

        if (res.success) {
          const target = mapNotesOnlineToOffline(res?.data?.notesResponse);

          setTimeout(async () => {
            await editNoteForStepSoftReload(
              target,
              item.reference_id,
              item.reference_type,
              discription,
            );
          }, 2000);
        }
      }
      setNoteLoading(false);
      handleNoteModal();
    } else {
      showMessageModal(Strings.NOTEDESCEMPTY);
    }
  };

  const forWorkflowAddNote = async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]

    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription || discription?.trim() === '') {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!error) {
      const requestBody = {
        content: selectedTypeValue ? completeDescriptionWithDateAndTime(discription) : discription,
        title: name,
        type: selectedTypeValue,
        technician: user,
      };

      setNoteLoading(true);
      if (isConnected && (flag || isEdited)) {
        const res = await addWorkFlowNotesAsync(
          item?.uuid_id,
          noteId,
          isCustomerNotes === true ? custNo : sono,
          isEstimateParent() ? 0 : sono || 0, // estimate notes carry no work order
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : workflowReferenceTypes().step,

          requestBody,
          workflowReferenceTypes().step,
          custNo,
          identifier,
          uuid,
          isConnected,
          noteId,
          item,
          selectedWorkflowstepItem?.workorder_step_id,
        );

        addNoteForStepSoftReload(res?.data?.notesResponse);
        handleNoteModal();
      } else {
        const uuidNo = await generateUuidGlobal();

        const res = await addWorkFlowNotesAsync(
          item?.uuid_id,
          noteId,
          isCustomerNotes === true ? custNo : sono,

          isEstimateParent() ? 0 : sono || 0, // estimate notes carry no work order
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : workflowReferenceTypes().step,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuidNo,
          isConnected,
          noteId,
          workflowReferenceTypes().step, //reftype
          selectedWorkflowstepItem?.workorder_step_id,
          userDetails,
        );
        if (res?.success) {
          const target = mapNotesOnlineToOffline(res?.data?.notesResponse);

          addNoteForStepSoftReload(target);
          handleNoteModal();
        }
      }
      setNoteLoading(false);
    } else {
      setNoteLoading(false);
      showMessageModal(Strings.NOTEDESCEMPTY);
    }
  };

  function mapNotesOnlineToOffline(res) {
    return {
      content: res.note || '',
      date_created: res.created_date || null,
      id: res.note_id || null,
      title: res.title || '',
      reference_id: res.reference_id || '',
      reference_type: res.reference_type || '',
      wrk_ord_nbr: res.work_order_id || null,
      modified_date: res?.modified_date || '',
      uuid_id: res?.uuid_id
    };
  }

  const keyboardDismissRefHandler = () => {
    noteRef.current?.blur();
  }

  const handleCancelButton = () => {
    if (isEdited) {
      setDiscription(item?.note ? item?.note : item?.content);
    } else {
      setDiscription('');
    }
    keyboardDismissRefHandler()
    setOpenModal(false)
    handleNoteModal();
  };
  useEffect(() => {
    if (openModal) {
      const timeout = setTimeout(() => {
        noteRef.current?.focus();
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [openModal]);

  const buildStampPreview = () => buildEnabledStampParts().join('  |  ');

 const aiHandler = async () => {
    try {
       Keyboard.dismiss();
      setAiLoading(true); // start loader
      const response = await aiFunction(
        discription,
        setMessageModalVisible,
        setShowMessage
      );
      setDiscription(response);
    } catch (error) {
      console.error(error);
    } finally {
      setAiLoading(false); // stop loader
    }
  };
             
 
  // On iOS landscape the modal is short and the keyboard clips the action buttons,
  // so wrap the content in a ScrollView. Portrait/Android keep the original layout.
  const isScrollWrapper =
    Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE;
  const ContentWrapper = isScrollWrapper ? ScrollView : React.Fragment;
  const contentWrapperProps = isScrollWrapper
    ? {
        style: {flex: 1},
        contentContainerStyle: {flexGrow: 1, flexDirection: 'column'},
        keyboardShouldPersistTaps: 'handled',
        showsVerticalScrollIndicator: false,
        nestedScrollEnabled: true,
      }
    : {};

  return (
    <Modal
      animationType={Strings.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      // backdropColor={"rgba(0, 0, 0, 0.1)"}
      propagateSwipe={true}
      visible={openModal}
      style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor:"rgba(0, 0, 0, 0.6)", paddingTop: insets.top }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
      >
        <View style={styles.modalOverlay}>
          <View
            style={styles.settingsmodalView(
              orientation,
              inputHeight,
              keyboardVisible,
              width,
              height
            )}
            pointerEvents={noteLoading || aiLoading ? 'none' : 'auto'}>
            <ContentWrapper {...contentWrapperProps}>
            <ModalHeader
              title={isEdited ? `Edit ${noteName}` : `Add ${noteName}`}
              right={
                <AiEnableDisableHandler
                  isConnected={isConnected}
                  aiLoading={aiLoading}
                  aiHandler={aiHandler}
                  handleCancelButton={handleCancelButton}
                  iconSizeValue={22} // optional
                />
              }
              // A ScrollView clips negative margins, so no inset inside it.
              inset={isScrollWrapper ? 0 : 10}
              radius={isScrollWrapper ? 0 : 14}
            />

              {isDetailsNotes && (
                <View style={styles.dropdownWrapper}>
                  
                  <Pressable
                    testID={notes_test_ids.note_type_dropdown_trigger}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.note_type_dropdown_trigger}
                    style={styles.dropdownTrigger}
                    disabled={isEdited && (Boolean(item?.type) || Boolean(existedNoteType))}
                    onPress={() => setDropdownOpen(prev => !prev)}>
                    <View style={styles.dropdownTriggerLabel}>
                      <CustomText
                        txtStyle={styles.dropdownTriggerText(fontSize)}
                        text={selectedTypeValue || 'Please select type'}
                      />
                    </View>
                    <CustomText
                      txtStyle={styles.dropdownTriggerText(fontSize)}
                      text={dropdownOpen ? '▲' : '▼'}
                    />
                  </Pressable>

                  {dropdownOpen && (
                    <FlatList
                      style={styles.dropdownList}
                      data={noteTypeList}
                      keyExtractor={(option, index) =>
                        String(option?.id ?? index)
                      }
                      nestedScrollEnabled={true}
                      keyboardShouldPersistTaps="handled"
                      renderItem={({item: option, index}) => (
                        <Pressable
                          testID={notes_test_ids.note_type_dropdown_item(option?.id ?? option ?? index)}
                          accessible={true}
                          accessibilityLabel={notes_test_ids.note_type_dropdown_item(option?.id ?? option ?? index)}
                          style={[
                            styles.dropdownItem,
                            index === noteTypeList.length - 1 && {
                              borderBottomWidth: 0,
                            },
                          ]}
                          onPress={() => {
                            setSelectedTypeValue(option);
                            setDropdownOpen(false);
                          }}>
                          <CustomText
                            txtStyle={styles.dropdownItemText(fontSize)}
                            text={option || ""}
                          />
                        </Pressable>
                      )}
                    />
                  )}
                </View>
              )}

            {selectedTypeValue && (
              <View style={styles.stampToggleRow}>
                {stampToggles.map(({ key, label }) => {
                  const enabled = stampVisibility[key];
                  return (
                    <Pressable
                      key={key}
                      testID={notes_test_ids.note_stamp_toggle(key)}
                      accessible={true}
                      accessibilityLabel={notes_test_ids.note_stamp_toggle(key)}
                      onPress={() => toggleStamp(key)}
                      style={[
                        styles.stampToggleButton,
                        enabled && styles.stampToggleButtonActive,
                      ]}>
                      <CustomText
                        txtStyle={[
                          styles.stampToggleText(fontSize),
                          enabled && styles.stampToggleTextActive,
                        ]}
                        text={label}
                      />
                    </Pressable>
                  );
                })}
              </View>
            )}

                <View style={[ styles.memorycontainer,
                    {
                      minHeight: orientation === Varaitions.LANDSCAPE ? 40 : 60,
                      flex: 1,
                    },
                  ]}>
                  <TextInput
                    testID={notes_test_ids.note_description_input}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.note_description_input}
                    multiline
                    placeholder="Please enter description."
                    value={discription}
                    onChangeText={text => setDiscription(text)}
                    editable={!noteLoading}
                    onContentSizeChange={event => {
                      const newHeight = event.nativeEvent.contentSize.height;
                      setInputHeight(newHeight);
                    }}
                    style={{
                      color: 'black',
                      margin: 8,
                      flex: 1,
                      textAlignVertical: 'top',
                    }}
                    ref={noteRef}
                  />
                </View>

            {selectedTypeValue && (
              <View style={{flexDirection: 'row',alignItems: 'center',justifyContent: 'flex-end', paddingHorizontal: 10}}>
              <Text style={{fontSize: theme.fontSize.xs}}>
                {buildStampPreview()}
              </Text>
            </View>
          )}

            <DynamicButtonGroup style={styles.buttons}>
              <DynamicButton
                testID={notes_test_ids.note_cancel_button}
                accessible={true}
                accessibilityLabel={notes_test_ids.note_cancel_button}
                title={Strings.CANCEL}
                Icon={CloseMainIcon}
                btnSizeValue={iconSizeValue}
                onPress={handleCancelButton}
                disabled={aiLoading || noteLoading}
              />
              <DynamicButton
                testID={notes_test_ids.note_save_button}
                title={Strings.SAVE}
                Icon={SaveIcon}
                btnSizeValue={iconSizeValue}
                disabled={aiLoading}
                loading={noteLoading}
                onPress={
                  isWorkflowsAdd && isWorkflows
                    ? forWorkflowAddNote
                    : isWorkflows
                      ? forWorkflowEditNote
                      : addEditNoteFun
                }
              />
            </DynamicButtonGroup>
            </ContentWrapper>
          </View>
        </View>
      </KeyboardAvoidingView>
      {noteCannotBeSavedModal && (<NoteCannotBeSavedModal
        props={() => setNoteCannotBeSavedModal(false)}
        props3={noteCannotBeSavedModal}
        navigation={navigation}
      />
      )}
      {messageModalVisible && (
        <ShowMessageModal
          handleMessageModal={() => {
            setMessageModalVisible(false);
            setShowMessage('');
            if (focusNoteOnMessageCloseRef.current) {
              focusNoteOnMessageCloseRef.current = false;
              // Wait for the message modal to finish fading out, or iOS won't raise the keyboard.
              setTimeout(() => noteRef.current?.focus(), 300);
            }
          }}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      )}
    </Modal>
  );
});
export default AddEditNoteNewModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  modalOverlay: {
  flex: 1,
  // backgroundColor: 'rgba(0, 0, 0, 0.5)',
  justifyContent: 'center',
  alignItems: 'center',
},
  buttons: {
    marginTop: 10,
  },
  headertext: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modal padding (10) so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  settingsmodalView: (orientation, inputHeight, keyboardVisible, screenWidth, screenHeight) => {
    const isLandscape = orientation === Varaitions.LANDSCAPE;
    // Modal on iOS can report swapped dimensions in landscape — derive correct values from orientation
    const actualHeight = isLandscape ? Math.min(screenWidth, screenHeight) : Math.max(screenWidth, screenHeight);
    const actualWidth = isLandscape ? Math.max(screenWidth, screenHeight) : Math.min(screenWidth, screenHeight);

    const MAX_MODAL_HEIGHT = isLandscape ? actualHeight * 0.75 : actualHeight * 0.85;
    // Accounts for header, type dropdown, stamp-toggle row, preview row and action buttons
    const BASE_MODAL_PADDING = 225;
    // Floor matching the input container's minHeight so the modal always reserves
    // room for the input + buttons even when the typed content is short
    const MIN_INPUT_HEIGHT = isLandscape ? 40 : 250;
    const effectiveInputHeight = Math.max(inputHeight, MIN_INPUT_HEIGHT);
    const modalWidth = isLandscape ? actualWidth * 0.80 : actualWidth * 0.95;

    let dynamicHeight;
    if (keyboardVisible) {
      dynamicHeight = isLandscape && Platform.OS === 'ios'
        ? actualHeight * 0.45
        : actualHeight * 0.50;
    } else {
      dynamicHeight = isLandscape
        ? Math.min(effectiveInputHeight + BASE_MODAL_PADDING, actualHeight * 0.75)
        : Math.min(effectiveInputHeight + BASE_MODAL_PADDING, MAX_MODAL_HEIGHT);
    }

    return {
      backgroundColor: Colors.white,
      shadowColor: Colors.shadow,
      // A floor rather than a fixed height, so the buttons are not clipped
      // when large text makes the header/type/stamp rows taller than
      // BASE_MODAL_PADDING allows. Unchanged while the keyboard is up.
      minHeight: dynamicHeight,
      maxHeight: keyboardVisible ? dynamicHeight : Math.max(dynamicHeight, MAX_MODAL_HEIGHT),
      width: modalWidth,
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderRadius: 14,
      overflow: 'hidden',
    };
  },
  centeredView: {
    flex: 1,
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  stampToggleRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    gap: 8,
    marginTop: 8,
    marginBottom: 8,
  },
  stampToggleButton: {
    flex: 1,
    paddingVertical: 4,
    paddingHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    backgroundColor: Colors.white,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  stampToggleButtonActive: {
    backgroundColor: Colors.customBtnColor,
    borderColor: Colors.customBtnColor,
  },
  stampToggleText: fontSize => ({
    fontSize: theme.fontSize.px13,
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
  }),
  stampToggleTextActive: {
    color: Colors.white,
  },
  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
  },
  dropdownWrapper: {
    // keeps the absolutely-positioned list above sibling views
    zIndex: 10,
    elevation: 10,
  },
  dropdownTrigger: {
    minHeight: 35,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  dropdownTriggerLabel: {flexShrink: 1},
  dropdownTriggerText: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
  }),
  dropdownList: {
    position: 'absolute',
    top: '100%', // sits directly below the trigger
    left: 0,
    right: 0,
    maxHeight: 260, // caps the list so it scrolls instead of growing
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    zIndex: 20,
    elevation: 20,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray4,
  },
  dropdownItemText: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
  }),
});
