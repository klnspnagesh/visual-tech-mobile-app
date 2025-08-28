import React, {useEffect, useRef} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  Dimensions,
  Keyboard,
  Text,
  useColorScheme,
} from 'react-native';
import {
  EMP_NAME,
  Mediacenter_values,
  Varaitions,
  notesTagsTypes,
} from '../../utils/constants';

import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../../components/atoms/CustomIcon';
import {generateUuidGlobal, Uuid} from '../../services/Uuid';
import {useFontSize} from '../../components/FontSizeContext';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../services/NotesService';
import useIsConnected from '../../components/atoms/useIsConnected';

import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import CustomButton from '../../components/atoms/CustomButton';

// const CloseImg = require('../../assets/Images/CloseOverlay.png');

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import MoleculeIcon from '../../assets/Images/Molecule.svg';

import {Image} from 'react-native';
import { aiFunction } from '../../components/AIModal/AiHandlers';

const AddEditNoteNewModal = ({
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
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [noteLoading, setNoteLoading] = React.useState(false);
  const [discription, setDiscription] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [noteId, setNoteId] = React.useState(0);
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
    React.useState(false);


     const colorScheme = useColorScheme();

  const orientation = HandleModeChange();
  const uuid = Uuid();
  const isConnected = useIsConnected();

  const noteRef = useRef(null);
  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    await getWorkorderDetailsasync(sono, user, custNo);
  }, [sono, custNo]);
  const [keyboardVisible, setKeyboardVisible] = React.useState(false);
  const [inputHeight, setInputHeight] = React.useState(100); // initial height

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

  React.useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(flag ? '' : item?.content || item?.note);
    setTitle(item?.title ? item?.title : '');
    setNoteCannotBeSavedModal(false);

    if (!isConnected) {
      setNoteId(item?.note_id ? item?.note_id : item?.id ? item?.id : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flag, item?.content, getWorkOrdersDetails, item, isEdited]);

  useEffect(() => {
    if (isConnected && item !== undefined) {
      setNoteId(item?.note_id ? item?.note_id : item?.id ? item?.id : 0);
      setDiscription(item?.content ? item?.content : item?.note);
    }
  }, [isConnected, item, route]);

  const addEditNoteFun = async () => {
    setNoteLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);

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
            content: discription,
            title: '',
          };
          const response = await addWorkFlowNotesAsync(
            noteId,
            isCustomerNotes === true ? custNo : sono,
            sono || 0,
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
          if (discription !== item?.content) {
            const uuidNo = await generateUuidGlobal();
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
              uuidNo,
              isConnected,
              noteId,
              item,
              noteIdForUrl ? noteIdForUrl : item?.reference_id,
            );

            res = {
              data: {
                note: {
                  id: offlineData?.data?.notesResponse?.note_id,
                  type: '',
                  note: offlineData?.data?.notesResponse?.note,
                  title: offlineData?.data?.notesResponse?.title,
                  reference_type:
                    offlineData?.data?.notesResponse?.reference_type,
                  reference_id: offlineData?.data?.notesResponse?.reference_id,
                  transaction_id:
                    offlineData?.data?.notesResponse?.transaction_id,
                  uuid_id: offlineData?.data?.notesResponse?.uuid_id,
                  workorder_id: offlineData?.data?.notesResponse?.work_order_id,
                  created_date: offlineData?.data?.notesResponse?.created_date,
                },
              },
              reason: Mediacenter_values.Req_success,
              success: true,
            };
          } else {
            Alert.alert('Please edit the note before saving.');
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

            newNotePush(target);
            newHighlightedNoteIdPush(target?.id);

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
          if (res?.success) {
            setDiscription('');
            setTitle('');
            handleNoteModal();
            navBack
              ? SubNavigation({
                  navigation: navigation.goBack(),
                })
              : SubNavigation({
                  to: NOTES,
                  params: {
                    sono: sono,
                    jobStatus: prevStatus,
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
      setNoteLoading(false);
      // Alert.alert('Description should not be empty.');\
      Alert.alert('Alert', 'Description should not be empty.', [
        {
          text: 'OK',
          onPress: () => {
            if (noteRef?.current) {
              noteRef.current?.focus();
            }
          },
        },
      ]);
    }
    setNoteLoading(false);
  };

  const forWorkflowEditNote = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);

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
        content: discription,
        title: name,
        technician: user,
      };
      setNoteLoading(true);
      if (isConnected && (flag || isEdited)) {
        const res = await addWorkFlowNotesAsync(
          item?.note_id ? item?.note_id : noteId,
          isCustomerNotes === true ? custNo : sono,
          sono || 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order_step,
          requestBody,
          notesTagsTypes.work_order_step,
          custNo,
          identifier,
          uuid,
          isConnected,
          item?.note_id ? item?.note_id : noteId,
          notesTagsTypes.work_order_step, //reftype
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
          noteId,
          isCustomerNotes === true ? custNo : sono,
          sono || 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order_step,
          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuidNo,
          isConnected,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id
            ? selectedWorkflowstepItem?.workorder_step_id
            : item?.reference_id,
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
      Alert.alert('Description should not be empty.');
    }
  };

  const forWorkflowAddNote = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);

    let error = '';

    if (flag && !title) {
      error = Strings.TITLEERROR;
    }

    if (!discription || discription?.trim() === '') {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!error) {
      const requestBody = {
        content: discription,
        title: name,
        technician: user,
      };

      setNoteLoading(true);
      if (isConnected && (flag || isEdited)) {
        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,
          sono || 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order_step,

          requestBody,
          notesTagsTypes.work_order_step,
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
          noteId,
          isCustomerNotes === true ? custNo : sono,

          sono || 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order_step,

          requestBody,
          isCustomerNotes,
          custNo,
          identifier,
          uuidNo,
          isConnected,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id,
        );

        if (res?.success) {
          const target = mapNotesOnlineToOffline(res?.data?.notesResponse);

          await addNoteForStepSoftReload(target);
          handleNoteModal();
        }
      }
      setNoteLoading(false);
    } else {
      setNoteLoading(false);
      Alert.alert('Description should not be empty.');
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
    };
  }

  const handleCancelButton = () => {
    if (isEdited) {
      setDiscription(item?.note ? item?.note : item?.content);
    } else {
      setDiscription('');
    }
    handleNoteModal();
  };
  useEffect(() => {
    if (NoteModalVisible) {
      const timeout = setTimeout(() => {
        noteRef.current?.focus();
      }, 100); // slight delay to ensure modal is mounted
      return () => clearTimeout(timeout);
    }
  }, [NoteModalVisible]);


  const aiHandler = async () => {
    const response = await aiFunction(discription);
    setDiscription(response);
  }

  const iconSizeValue = increaseIconSize(20, iconSize);
  return (
    <Modal
      animationType={Strings.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={NoteModalVisible}>
      <TouchableOpacity
        onPress={handleCancelButton}
        style={styles.modalfirst}
        disabled={noteLoading}>
        <View style={styles.centeredView}>
          <TouchableWithoutFeedback
            style={styles.settingsmodalView(orientation)}>
            <View
              style={styles.settingsmodalView(
                orientation,
                inputHeight,
                keyboardVisible,
              )}
              pointerEvents={noteLoading ? 'none' : 'auto'}>
              <View style={styles.settingstxtView}>
                <CustomText
                  txtStyle={styles.headertext(fontSize)}
                  text={isEdited ? `Edit Note` : `Add Note`}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                  <TouchableOpacity onPress={aiHandler}>
                    <MoleculeIcon width={20} height={20} style={{ marginTop: 2 }} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleCancelButton}>
                    <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.memorycontainer}>
                <View>
                  <TextInput
                    multiline
                    placeholder="Please enter description."
                    value={discription}
                    onChangeText={text => setDiscription(text)}
                    editable={!noteLoading}
                    onContentSizeChange={event => {
                      const newHeight = event.nativeEvent.contentSize.height;
                      setInputHeight(newHeight);
                    }}
                    style={{color: colorScheme === 'dark' ? 'black' : 'black', }}
                    // autoFocus={true}
                    ref={noteRef}
                  />
                </View>
              </View>

              {/* <View>
                <View style={styles.btnsView}>
                  <TouchableOpacity
                    style={styles.firstBtn}
                    onPress={handleCancelButton}>
                    <View style={{flexDirection: 'row'}}>
                      <Icon
                        name={'close'}
                        size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                        style={styles.IconStyle}
                      />
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALLSEMI,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          color: Colors.black3,
                        }}>
                        {'Cancel'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.secondbtn}
                    onPress={
                      isWorkflowsAdd && isWorkflows
                        ? forWorkflowAddNote
                        : isWorkflows
                        ? forWorkflowEditNote
                        : addEditNoteFun
                    }>
                    {!noteLoading ? (
                      <View style={{flexDirection: 'row'}}>
                        <Icon
                          name={IconNames.SAVE}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={styles.IconStyle}
                        />
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SMALLSEMI,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPRO,
                            color: Colors.black3,
                          }}>
                          {Strings.SAVE}
                        </Text>
                      </View>
                    ) : (
                      <NoteSaveLoader />
                    )}
                  </TouchableOpacity>
                </View>
              </View> */}

              <View style={styles.buttons}>
                <TouchableOpacity
                  onPress={handleCancelButton}
                  style={styles.cancelButton}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={styles.buttonText2(fontSize)}>
                      {Strings.CANCEL}
                    </Text>
                    <CloseMainIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </TouchableOpacity>

                {noteLoading ? (
                  <View style={styles.saveButton}>
                    <ActivityIndicator size={'small'} color={Colors.blue7} />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={
                      isWorkflowsAdd && isWorkflows
                        ? forWorkflowAddNote
                        : isWorkflows
                        ? forWorkflowEditNote
                        : addEditNoteFun
                    }>
                    <Text style={styles.buttonText(fontSize)}>
                      {Strings.SAVE}
                    </Text>
                    <SaveIcon width={iconSizeValue} height={iconSizeValue} />
                  </TouchableOpacity>
                )}
                {/*
                <TouchableOpacity
                  style={styles.secondbtn}
                  onPress={
                    isWorkflowsAdd && isWorkflows
                      ? forWorkflowAddNote
                      : isWorkflows
                      ? forWorkflowEditNote
                      : addEditNoteFun
                  }>
                  {!noteLoading ? (
                    <View style={{flexDirection: 'row'}}>
                      <Icon
                        name={'save'}
                        size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                        style={styles.IconStyle}
                      />
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALLSEMI,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          color: Colors.black3,
                        }}>
                        {Strings.SAVE}
                      </Text>
                    </View>
                  ) : (
                    <NoteSaveLoader />
                  )}
                </TouchableOpacity> */}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>

      <NoteCannotBeSavedModal
        props={() => setNoteCannotBeSavedModal(false)}
        props3={noteCannotBeSavedModal}
        navigation={navigation}
      />
    </Modal>
  );
};

export default AddEditNoteNewModal;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  },
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  saveButton: {
    width: '48.8%',
    backgroundColor: Colors.white,
    height: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  cancelButton: {
    width: '48.8%',
    backgroundColor: Colors.white,
    height: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  errorBorder: {
    borderColor: 'red',
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: (orientation, inputHeight, keyboardVisible) => {
    const {width: screenWidth, height: screenHeight} = Dimensions.get('window');
    const MAX_MODAL_HEIGHT = screenHeight * 0.8;
    const BASE_MODAL_PADDING = 150;
    const modalWidth =
      orientation === Varaitions.LANDSCAPE
        ? screenWidth * 0.6
        : screenWidth * 0.95;

    const dynamicHeight = keyboardVisible
      ? screenHeight * 0.5 // Fixed height when keyboard is open
      : Math.min(inputHeight + BASE_MODAL_PADDING, MAX_MODAL_HEIGHT);

    return {
      backgroundColor: Colors.white,
      shadowColor: Colors.shadow,
      height: dynamicHeight,
      width: modalWidth,
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderRadius: 14,
      overflow: 'hidden',
    };
  },
  // settingsmodalView: orientation => ({
  //   backgroundColor: Colors.white,
  //   shadowColor: Colors.shadow,
  //   height: orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
  //   width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
  //   paddingHorizontal: 10,
  //   paddingVertical: 10,
  //   borderRadius: 14,
  //   overflow: 'hidden',
  // }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    height: '70%',
  },

  closeImg: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginLeft: 5,
  }),
  btnsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 6,
  },
  firstBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
});
