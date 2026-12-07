import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Dimensions,
  Alert,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {addWorkFlowNotesAsync} from '../../services/NotesService';
import {

  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import NotesStyles from './notesStyles';
import {
  NOTES,
  Mediacenter_values,
  Varaitions,
  WINDOWWIDTH,
  notesTagsTypes,
  WINDOWHEIGHT,
} from '../../utils/constants';
import {theme} from '../../theme';
import {
  FlexProps,
  IconNames,
  alignProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import NoteSaveLoader from './NoteSaveLoader';
import NoteDeleteModal from './modals/NoteDeteleModal';
import NotesHistoryModal from './modals/NotesHistoryModal';
import {notes_test_ids} from '../../utils/AutomationTestId';
import {HandleModeChange} from '../../utils/OrientationChange';
import {getStatusColor} from '../../utils/StatusColors';
import NetInfo from '@react-native-community/netinfo';
import {Uuid} from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import {useFontSize} from '../../components/FontSizeContext';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import { useLoginDetailsStore } from '../../store/globalStore';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { ADD_EDIT_NOTE_TOUR_ID, ADD_EDIT_NOTE_WALKTHROUGH_STEPS } from './AddEditNoteWalkthrough';
import { renameText } from '../../Hooks/usePageNames';

const AddEditNote = ({navigation, route}) => {
  const {
    sono,
    item,
    interfacenumber,
    custNo,
    work_order_workflow_id,
    workorder_step_id,
    customerName,
    flag,
    navBack,
    equipmentId,
    isEquipmentNotes,
    isDetailsNotes,
    isCustomerNotes,
    newNotePush,
    newHighlightedNoteIdPush,
    navigateTwoStop,
    handleDetailsSelectedNoteId,
    handleCustomerSelectedNoteId,
    newFigmaScreens,
    isWorkflowsAdd,
    when,
    identifier,
    handleinstantNotePush,
    isEdited,
    params,
  } = route.params;
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  const [discription, setDiscription] = useState('');
  const [title, setTitle] = useState('');
  const [noteId, setNoteId] = useState(0);
  const [noteIdForUrl, setNoteIdForUrl] = useState(0);
  const panelRef = useRef(null);
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
    React.useState(false);
  const [noteLoading, setNoteLoading] = React.useState(false);
  // Page tour targets. Only one save / history icon renders at a time, so
  // each ref goes on every variant of its icon.
  const noteTourRef = useWalkthroughTarget(ADD_EDIT_NOTE_TOUR_ID, 'note');
  const historyTourRef = useWalkthroughTarget(ADD_EDIT_NOTE_TOUR_ID, 'history');
  const saveTourRef = useWalkthroughTarget(ADD_EDIT_NOTE_TOUR_ID, 'save');
  const backTourRef = useWalkthroughTarget(ADD_EDIT_NOTE_TOUR_ID, 'back');

  const [internetConnection, setinternetConnection] = React.useState(true);
  const uuid = Uuid();

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    // setPrevStatus(res?.WorkOrderDetails?.status);
  }, [sono, custNo]);

  let orientation = HandleModeChange();
  const getColor = () => {
    const color = getStatusColor(prevStatus);
    return color;
  };

  useEffect(() => {
    if (route?.params?.customerName === 'WorkflowStep') {
      setNoteIdForUrl(
        route?.params?.i?.workorder_step_id
          ? route?.params?.i?.workorder_step_id
          : route.params?.item?.reference_id,
      );
      setNoteId(
        route.params?.item?.note_id
          ? route.params?.item?.note_id
          : route.params?.item?.id
          ? route.params?.item?.id
          : 0,
      );
      setDiscription(route.params?.item?.content || route.params?.item?.note);
      setTitle(route.params?.item?.title ? route.params?.item?.title : '');
    }
  }, [flag, isConnected, route]);

  useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(
      flag ? '' : route.params?.item?.content || route.params?.item?.note,
    );
    setTitle(route.params?.item?.title ? route.params?.item?.title : '');
    setNoteCannotBeSavedModal(false);

    if (!isConnected) {
      setNoteId(
        route.params?.item?.note_id
          ? route.params?.item?.note_id
          : route.params?.item?.id
          ? route.params?.item?.id
          : 0,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    flag,
    route.params?.item?.content,
    getWorkOrdersDetails,
    route.params?.item,
  ]);

  useEffect(() => {
    if (!isConnected) {
      setDiscription(
        flag ? false : route.params?.item?.content || route.params?.item?.note,
      );
      setTitle(route.params?.item?.title ? route.params?.item?.title : '');
      if (
        isConnected === false &&
        route.params?.item !== undefined &&
        flag === false &&
        route?.params?.customerName !== 'WorkflowStep'
      ) {
        setNoteId(route.params?.item?.note_id);
        setNoteIdForUrl(route.params?.item?.note_id);
      } else if (
        isConnected === false &&
        route.params?.item === undefined &&
        flag === true &&
        route?.params?.customerName !== 'WorkflowStep'
      ) {
        setNoteId(uuid);
        setNoteIdForUrl(0);
      } else {
      }
    }
  }, [flag, isConnected, route, uuid]);

  const addEditNoteFun = async () => {
    setNoteLoading(true);
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    let error = '';

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      try {
        let res;
        if (flag || isEdited) {
          const requestBody = {
            content: discription,
            title: '',
          };
          const response = await addWorkFlowNotesAsync(
            noteId,
            isCustomerNotes === true ? custNo : sono,
            sono ? sono : 0,
            isCustomerNotes === true
              ? notesTagsTypes.customer
              : notesTagsTypes.work_order,
            requestBody,
            isCustomerNotes,
            custNo,
            identifier,
            uuid,
            isConnected,
            noteId,
            item,
            noteIdForUrl,
          );
          const {data} = response;

          res = {
            data: {
              note: {
                id: data?.notesResponse?.note_id,
                type: '',
                note: data?.notesResponse?.note,
                title: data?.notesResponse?.title,
                reference_type: data?.notesResponse?.reference_type,
                reference_id: data?.notesResponse?.reference_id,
                transaction_id: data?.notesResponse?.transaction_id,
                uuid_id: data?.notesResponse?.uuid_id,
                workorder_id: data?.notesResponse?.work_order_id,
              },
            },

            reason: Mediacenter_values.Req_success,
            success: true,
          };
        } else {
          if (discription !== item.content) {
            const requestBody = {
              content: discription,
              title: title,
              technician: user,
            };

            const offlineData = await addWorkFlowNotesAsync(
              noteId,
              isCustomerNotes === true ? custNo : sono,
              sono ? sono : 0,
              isCustomerNotes === true
                ? notesTagsTypes.customer
                : notesTagsTypes.work_order,

              requestBody,
              isCustomerNotes,
              custNo,
              identifier,
              uuid,
              isConnected,
              noteId,
              item,
              noteIdForUrl,
            );
            res = {
              data: {
                note: {
                  id: offlineData?.data?.note_id,
                  type: '',
                  note: offlineData?.data?.note,
                  title: offlineData?.data?.title,
                  reference_type: offlineData?.data?.reference_type,
                  reference_id: offlineData?.data?.reference_id,
                  transaction_id: offlineData?.data?.transaction_id,
                  uuid_id: offlineData?.data?.uuid_id,
                  workorder_id: offlineData?.data?.work_order_id,
                },
              },
              reason: Mediacenter_values.Req_success,
              success: true,
            };

            if (route.params?.postEditGoBack) {
              SubNavigation({
                navigation: navigation.goBack(),
              });
            }
          } else {
            Alert.alert('Please edit the note before saving.');
            setNoteLoading(false);
            return;
          }
        }
        if (isEquipmentNotes) {
          if (res?.success) {
            [res.data.note.owner] = [res.data.note.owner_id];

            let target = {
              content: null,
              date_created: null,
              id: null,
              owner: null,
              title: null,
            };

            target.content = res?.data?.note?.content;
            target.date_created = res?.data?.note?.last_modified; // Assuming you want to use last_modified for date_created
            target.id = parseInt(res?.data?.note?.id, 10);
            target.owner = parseInt(res?.data?.note?.owner, 10);
            target.title = res?.data?.note?.title;

            newNotePush(target);
            newHighlightedNoteIdPush(target?.id);

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isDetailsNotes) {
          if (res?.success) {
            await saveUserInLocalStorageAsync(
              res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            handleinstantNotePush(res, isEdited);
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isCustomerNotes) {
          if (res?.success) {
            handleCustomerSelectedNoteId(res?.data?.note);

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else {
          if (res?.success) {
            setDiscription('');
            setTitle('');
            navBack
              ? SubNavigation({
                  navigation: navigation.goBack(),
                })
              : SubNavigation({
                  to: NOTES,
                  params: {
                    sono: sono,
                    custNo: custNo,
                    customerName: customerName,
                    action: Strings.WORKORDERNOTE,
                    work_order_workflow_id: work_order_workflow_id,
                    workorder_step_id: workorder_step_id,
                    selectedNoteId: flag ? res?.data?.note?.id : item?.id,
                    navigateTwoStop: navigateTwoStop,
                    custnotes: false,
                  },

                  navigation: navigation,
                });
          }
        }
      } catch (err) {}
    } else {
      setNoteCannotBeSavedModal(true);
    }
    setNoteLoading(false);
  };

  const forWorkflowEditNote = async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]
    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      const requestBody = {
        content: discription,
        title: name,
        technician: user,
      };
      setNoteLoading(true);
      if (isConnected) {
        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,

          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuid,
          isConnected,
          false, //flag is false for edit
          item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          route?.params?.i?.workorder_step_id
            ? route?.params?.i?.workorder_step_id
            : route?.params?.item?.reference_id, //refID
        );

        route.params.editNoteForStepSoftReload(
          item?.note_id,
          item.reference_id,
          item.reference_type,
          res?.data?.notesResponse,
        );
        navigation.goBack();
      } else {
        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,

          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuid,
          isConnected,
          false, //flag is false for edit
          item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          route?.params?.i?.workorder_step_id
            ? route?.params?.i?.workorder_step_id
            : route?.params?.item?.reference_id, //refID
        );

        if (res.success) {
          const target = res?.data?.notesResponse;
          route.params.editNoteForStepSoftReload(
            target,
            item.reference_id,
            item.reference_type,
            discription,
          );
          navigation.goBack();
        }
      }
      setNoteLoading(false);
    } else {
      setNoteCannotBeSavedModal(true);
    }
  };

  const forWorkflowAddNote = async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];;
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]
    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!error) {
      const requestBody = {
        content: discription,
        title: name,
        technician: user,
      };

      const moment = require('moment');
      setNoteLoading(true);
      if (isConnected) {
        const responseBody = {
          content: discription || '',
          date_created: moment().toDate(),
          id: isConnected ? noteId : uuid, //need to add noteId uudi changes
          owner: user || null,
          step_id: null,
          technician_id: user || null,
          title: name || '',
          workflow_id: route?.params?.i?.workflow_id || null,
          workorder_step_id: route?.params?.i?.workorder_step_id || null,
          workorder_workflow_id:
            route?.params?.i?.work_order_workflow_id || null,
          wrk_ord_nbr: sono || null,
        };

        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,

          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuid,
          isConnected,
          true, //flag is true for Add
          item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          route?.params?.i?.workorder_step_id
            ? route?.params?.i?.workorder_step_id
            : route?.params?.item?.reference_id, //refID
        );

        route.params.addNoteForStepSoftReload(res?.data?.notesResponse);
        navigation.goBack();
      } else {
        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,

          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuid,
          isConnected,
          true, //flag is true for Add
          item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          route?.params?.i?.workorder_step_id
            ? route?.params?.i?.workorder_step_id
            : route?.params?.item?.reference_id, //refID
        );

        if (res?.success) {
          let target = mapNotesOnlineToOffline(res?.data?.notesResponse);
          route.params.addNoteForStepSoftReload(target);
          navigation.goBack();
        }
      }
      setNoteLoading(false);
    } else {
      setNoteCannotBeSavedModal(true);
    }
  };

  function mapNotesOnlineToOffline(res) {
    return {
      content: res.note || '', // Map 'notes' to 'content'
      date_created: res.created_date || null, // Add 'date_created'
      id: res.note_id || null, // Add 'id'
      title: res.title || '', // Map 'title' directly
      reference_id: res.reference_id || '',
      reference_type: res.reference_type || '',
      wrk_ord_nbr: res.work_order_id || null, // Assuming 'workorder_id' maps to 'wrk_ord_nbr'
    };
  }

  return (
    <View style={NotesStyles.mainView}>
      <View style={NotesStyles.addEditNoteHeader}>
        <View style={NotesStyles.arrowMargin3}>
          <Pressable
            ref={backTourRef}
            testID={notes_test_ids.add_edit_note_back}
            accessible={true}
            accessibilityLabel={notes_test_ids.add_edit_note_back}
            onPress={() => navigation.goBack()}
            hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
            <Icon
              name={Strings.ARROWBACK}
              size={theme.iconSize.px22}
              color={Colors.shadow}
            />
          </Pressable>
        </View>

        {newFigmaScreens && <View style={styles.noViewDisplay(orientation)} />}
        <View
          style={{
            width: '60%',
            alignSelf: 'center',
            justifyContent: 'center',
            alignItems: 'center',
            flexGrow: 1,
          }}>
          {route.params.isWorkflowsAdd ? (
            newFigmaScreens ? (
              <View>
                <Text
                  style={styles.noteEditText(fontSize)}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}>
                  {'Add New Note'}
                </Text>
              </View>
            ) : (
              <View style={NotesStyles.titleMargin}>
                <TextInput
                  testID={notes_test_ids.add_edit_note_title_input}
                  accessible={true}
                  accessibilityLabel={notes_test_ids.add_edit_note_title_input}
                  placeholder={Strings.NOTETITLE}
                  value={title}
                  onChangeText={setTitle}
                  ref={panelRef}
                  autoFocus={true}
                  style={NotesStyles.noteTitleView(fontSize)}
                />
              </View>
            )
          ) : newFigmaScreens ? (
            <View style={{}}>
              <Text
                style={styles.noteEditText(fontSize)}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}>
                {Strings.WOEDITNOTE}
              </Text>
            </View>
          ) : (
            <View style={NotesStyles.titleMargin}>
              <TextInput
                testID={notes_test_ids.add_edit_note_title_input}
                accessible={true}
                accessibilityLabel={notes_test_ids.add_edit_note_title_input}
                placeholder={Strings.NOTETITLE}
                value={title}
                onChangeText={setTitle}
                ref={panelRef}
                autoFocus={true}
                style={NotesStyles.noteTitleView(fontSize)}
              />
            </View>
          )}
        </View>
        <View
          style={{
            width: orientation === Varaitions.LANDSCAPE ? '10%' : '15%',
            alignSelf: 'center',
            justifyContent: 'center',
            alignItems: 'flex-end',
          }}>
          {route?.params?.isdetailsDel ? (
            <View
              style={{
                flexDirection: FlexProps.DIRECTIONROW,
                visibility: 'hidden',
              }}>
              {route.params.isWorkflows ? (
                <View style={NotesStyles.saveMargin2} />
              ) : (
                newFigmaScreens && null
              )}
              {route.params.isWorkflowsAdd ? (
                <View style={styles.inlineissue} />
              ) : route.params.isWorkflows ? (
                newFigmaScreens && (
                  <Pressable
                    ref={historyTourRef}
                    testID={notes_test_ids.add_edit_note_history}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_history}
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.red}
                      />
                    </View>
                  </Pressable>
                )
              ) : (
                newFigmaScreens && (
                  <Pressable
                    ref={historyTourRef}
                    testID={notes_test_ids.add_edit_note_history}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_history}
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                )
              )}

              {route.params.isWorkflowsAdd ? (
                route.params.isWorkflows ? (
                  !noteLoading ? (
                    <Pressable
                      ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                      accessible={true}
                      accessibilityLabel={notes_test_ids.add_edit_note_save}
                      onPress={forWorkflowAddNote}
                      hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
                      <Icon
                        name={Strings.ADD}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </Pressable>
                  ) : (
                    <NoteSaveLoader />
                  )
                ) : !noteLoading ? (
                  <Pressable
                    ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_save}
                    onPress={addEditNoteFun}
                    hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
                    <Icon
                      name={Strings.ADD}
                      size={theme.iconSize.px22}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </Pressable>
                ) : (
                  <NoteSaveLoader />
                )
              ) : route.params.isWorkflows ? (
                !noteLoading ? (
                  <Pressable
                    ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_save}
                    onPress={forWorkflowEditNote}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                ) : (
                  <NoteSaveLoader />
                )
              ) : !noteLoading ? (
                <Pressable
                  ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                  accessible={true}
                  accessibilityLabel={notes_test_ids.add_edit_note_save}
                  onPress={addEditNoteFun}
                  hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                  <View>
                    <Icon
                      name={Strings.ADD}
                      size={theme.iconSize.px22}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </View>
                </Pressable>
              ) : (
                <NoteSaveLoader />
              )}
            </View>
          ) : (
            <View style={styles.trashMainView}>
              {route.params.isWorkflowsAdd ? (
                <View style={styles.inlineissue} />
              ) : route.params.isWorkflows ? (
                newFigmaScreens && (
                  <Pressable
                    ref={historyTourRef}
                    testID={notes_test_ids.add_edit_note_history}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_history}
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                )
              ) : (
                newFigmaScreens && (
                  <Pressable
                    ref={historyTourRef}
                    testID={notes_test_ids.add_edit_note_history}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_history}
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                )
              )}

              {route.params.isWorkflowsAdd ? (
                route.params.isWorkflows ? (
                  !noteLoading ? (
                    <Pressable
                      ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                      accessible={true}
                      accessibilityLabel={notes_test_ids.add_edit_note_save}
                      onPress={forWorkflowAddNote}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View>
                        <Icon
                          name={Strings.ADD}
                          size={theme.iconSize.px22}
                          color={flag ? Colors.shadow : Colors.gray1}
                        />
                      </View>
                    </Pressable>
                  ) : (
                    <NoteSaveLoader />
                  )
                ) : !noteLoading ? (
                  <Pressable
                    ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_save}
                    onPress={addEditNoteFun}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                ) : (
                  <NoteSaveLoader />
                )
              ) : route.params.isWorkflows ? (
                !noteLoading ? (
                  <Pressable
                    ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.add_edit_note_save}
                    onPress={forWorkflowEditNote}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={theme.iconSize.px22}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </Pressable>
                ) : (
                  <NoteSaveLoader />
                )
              ) : !noteLoading ? (
                <Pressable
                  ref={saveTourRef} testID={notes_test_ids.add_edit_note_save}
                  accessible={true}
                  accessibilityLabel={notes_test_ids.add_edit_note_save}
                  onPress={addEditNoteFun}
                  hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                  <View>
                    <Icon
                      name={Strings.ADD}
                      size={theme.iconSize.px22}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </View>
                </Pressable>
              ) : (
                <NoteSaveLoader />
              )}
            </View>
          )}
        </View>
      </View>

      <View style={NotesStyles.headerPadding}>
        {isCustomerNotes === true && (
          <View style={NotesStyles.headerFlex}>
            {isCustomerNotes === true ? (
              <View style={{flexDirection: 'row'}}>
                <Text
                  numberOfLines={1}
                  style={styles.headerCustText(
                    fontSize,
                    orientation,
                  )}>{`${customerName}`}</Text>
                <Text
                  style={{
                    fontFamily: theme.fontFamily.bold,
                    fontStyle: theme.fontStyle.normal,
                    fontWeight: theme.fontWeight.heavy,
                    color: Colors.INBLACK,
                    marginTop: 1,
                  }}>{`#${route?.params?.custNo}`}</Text>
              </View>
            ) : (
              <View>
                <Text
                  numberOfLines={1}
                  style={styles.headerWoText(fontSize, orientation)}>{`${
                  renameText(Strings.WORKORDER3)
                }${
                  sono || route?.params?.wonum || route?.params?.woObject?.id
                }`}</Text>
              </View>
            )}
          </View>
        )}

        <View style={NotesStyles.headerFlex}>
          {isDetailsNotes === true ? (
            <Text style={styles.headerWoText(fontSize, orientation)}>
              {renameText(Strings.WORKORDER3)}{' '}
              {sono ||
                route?.params?.wonum ||
                route?.params?.woObject?.id ||
                item?.work_order_id}
            </Text>
          ) : (
            ''
          )}
        </View>

        {/* <View>
          <Text style={[styles.jobStatusStyle(fontSize)]}>{prevStatus}</Text>
        </View> */}
      </View>
      <View style={[styles.bottomLine(orientation)]} />

      <View ref={noteTourRef} collapsable={false} style={NotesStyles.descriptionView2}>
        <TextInput
          testID={notes_test_ids.add_edit_note_description_input}
          accessible={true}
          accessibilityLabel={notes_test_ids.add_edit_note_description_input}
          multiline={true}
          placeholder={Strings.NOTEDESCDETAIL}
          value={discription}
          onChangeText={setDiscription}
          style={NotesStyles.descTxt2(fontSize)}
        />
      </View>
      <NoteCannotBeSavedModal
        props={() => setNoteCannotBeSavedModal(false)}
        props3={noteCannotBeSavedModal}
        navigation={navigation}
      />
      <NotesHistoryModal
        handleNotesHistoryModal={() => setNoteshistoryModal(!NoteshistoryModal)}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={item}
        dateCreated={item?.date_created}
      />

      <NoteDeleteModal
        props={() => setNoteDeleteModal(!noteDeleteModal)}
        props3={noteDeleteModal}
        when={when}
        owner={item?.owner}
        noteId={item?.id}
        content={item?.content}
        navigation={navigation}
        navBack={true}
        wholeNoteItem={item}
      />

      <Walkthrough tourId={ADD_EDIT_NOTE_TOUR_ID} steps={ADD_EDIT_NOTE_WALKTHROUGH_STEPS} />
    </View>
  );
};

export default AddEditNote;

const styles = StyleSheet.create({
  inlineissue: {marginTop: 11, visibility: 'hidden'},
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    color: Colors.blue7,
  }),
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    borderBottomColor: Colors.blue7,
  }),
  headerCustText: (fontSize, orientation) => ({
    fontFamily: theme.fontFamily.bold,
    fontStyle: theme.fontStyle.normal,
    fontWeight: theme.fontWeight.heavy,
    color: Colors.INBLACK,
    fontSize: theme.fontSize.base,
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 80) / 100
        : (WINDOWWIDTH * 50) / 100,
  }),
  headerWoText: (fontSize, orientation) => ({
    fontFamily: theme.fontFamily.bold,
    fontStyle: theme.fontStyle.normal,
    fontWeight: theme.fontWeight.heavy,
    color: Colors.INBLACK,
    fontSize: theme.fontSize.base,
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 80) / 100
        : (WINDOWWIDTH * 80) / 100,
  }),
  addIconNew: {marginTop: 1},
  bookIcon: {paddingLeft: 0},
  trashMainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    width: '100%',
    alignSelf: 'flex-end',
  },
  noteEditText: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xl,
    fontFamily: theme.fontFamily.bold,
  }),
  noViewDisplay: orientation => ({
    display:
      orientation !== Strings.LANDSCAPE ? FlexProps.FLEX : FlexProps.NONE,
  }),
});
