import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import {
  EMP_NAME,
  Mediacenter_values,
  Varaitions,
  ViewType,
  notesTagsTypes,
  referenceType,
} from '../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  IconNames,
  IconSizes,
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
import NoteSaveLoader from './NoteSaveLoader';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import moment from 'moment';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

const AddEditNoteNewModal = ({
  NoteModalVisible,
  handleNoteModal,
  sono,
  jobStatus,
  interfacenumber,
  custNo,
  customerName,
  work_order_workflow_id,
  workorder_step_id,
  action,
  flag,
  isDetailsNotes,
  isWorkflowsAdd,
  newFigmaScreens,
  isdetailsDel,
  handleDetailsSelectedNoteId,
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
  params,
  postEditGoBack,
}) => {
  console.log(item,"llllllllllllooooo9999t",item?.note_id)
  console.log(workorder_step_id,"llllllllllllooooo9999t",)
  const {fontSize, iconSize} = useFontSize();
  // const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [noteLoading, setNoteLoading] = React.useState(false);
  const [discription, setDiscription] = React.useState(item?.note);
  const [title, setTitle] = React.useState('nagesh');
  const [noteId, setNoteId] = React.useState(0);
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
    React.useState(false);

  let orientation = HandleModeChange();
  const uuid = Uuid();
  const isConnected = useIsConnected();

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
  }, [sono, custNo]);

  React.useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(flag ? '' : item?.content || item?.note);
    setTitle(item?.title ? item?.title : '');
    setNoteCannotBeSavedModal(false);

    if (!isConnected) {
      setNoteId(item?.note_id ? item?.note_id : item?.id ? item?.id : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flag, item?.content, getWorkOrdersDetails, item]);

  useEffect(()=>{
    if (isConnected && item !== undefined){
      setNoteId(item?.note_id ? item?.note_id :  item?.id ? item?.id : 0);
      setDiscription(item?.content ? item?.content : item?.note );
    }
  },[isConnected, item]);

  console.log(noteId,"fgyhugvgyuhgyuh98765")
  console.log(item,"fgyhugvgyuhgyuh98765")
  console.log(discription,"fgyhugvgyuhgyuh98765")
  console.log(noteIdForUrl,"fgyhugvgyuhgyuh98765",noteIdForUrl ? noteIdForUrl : item?.reference_id)

  const addEditNoteFun = async () => {
    console.log('code entry ')
    setNoteLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
    let error = '';

    // if (flag && !title) {
    //   error = Strings.TITLEERROR;
    // }

    if (!discription || discription?.trim() === '') {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      try {
        let res;
        // if (flag) {
        if ( isConnected && ( flag || isEdited )) {
          console.log('online code pass');
          const requestBody = {
            content: discription,
            title: '',
            // technician: user,
          };
          const response = await addWorkFlowNotesAsync(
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
            // isCustomerNotes,
            custNo,
            identifier,
            uuid,
            isConnected,
            noteId,
            item,
            noteIdForUrl ? noteIdForUrl : item?.reference_id ,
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
          console.log('offline code pass')
           if (discription !== item?.content) {
          console.log('offline code pass entry actual functions');
             const uuidNo = await generateUuidGlobal();
            const requestBody = {
              content: discription,
              title: title,
              technician: user,
            };

            const offlineData = await addWorkFlowNotesAsync(
              noteId,
              isCustomerNotes === true ? custNo : sono,
              // isCustomerNotes === true ? sono : sono,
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
console.log(offlineData,"kljhgftyuhgfty9876543")
            res = {
              data: {
                note: {
                  id: offlineData?.data?.notesResponse?.note_id,
                  type: '',
                  note: offlineData?.data?.notesResponse?.note,
                  title: offlineData?.data?.notesResponse?.title,
                  reference_type: offlineData?.data?.notesResponse?.reference_type,
                  reference_id: offlineData?.data?.notesResponse?.reference_id,
                  transaction_id: offlineData?.data?.notesResponse?.transaction_id,
                  uuid_id: offlineData?.data?.notesResponse?.uuid_id,
                  workorder_id: offlineData?.data?.notesResponse?.work_order_id,
                },
              },
              reason: Mediacenter_values.Req_success,
              success: true,
            };

            // if (route.params?.postEditGoBack) {
            //   navigation.goBack();
            // }
          } else {
            // Show alert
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
            handleNoteModal();
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isDetailsNotes) {
          if (res?.success) {
            // handleDetailsSelectedNoteId(+res?.data?.note?.id);
            await saveUserInLocalStorageAsync(
              +res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            // saveFlagForTabRender(true);
            handleinstantNotePush(res, isEdited);
            handleNoteModal();
            // SubNavigation({
            //   navigation: navigation.goBack(),
            // });
          }
        } else if (isCustomerNotes) {
          if (res?.success) {
            handleCustomerSelectedNoteId(res?.data?.note, isEdited);

            // await saveUserInLocalStorageAsync(
            //   +res?.data?.note?.id,
            //   'SelectedNoteId',
            // );

            setDiscription('');
            setTitle('');
            handleNoteModal();
            // SubNavigation({
            //   navigation: navigation.goBack(),
            // });
            // SubNavigation({
            //   to: NOTES,
            //   params: {
            //     sono: sono,
            //     jobStatus: prevStatus,
            //     custNo: custNo,
            //     customerName: customerName,
            //     action: Strings.WORKORDERNOTE,
            //     work_order_workflow_id: work_order_workflow_id,
            //     workorder_step_id: workorder_step_id,
            //     selectedNoteId: flag ? res?.data?.note?.id : item?.id,
            //     navigateTwoStop: navigateTwoStop,
            //     navFalsey: true,
            //     custnotes: true,
            //     isCustomerNotes: true,
            //     // action: action,
            //   },

            //   navigation: navigation,
            // });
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
                    // action: action,
                  },

                  navigation: navigation,
                });
          }
        }
      } catch (err) {}
    } else {
      setNoteLoading(false);
      Alert.alert('Description should not be empty.');
    }
    setNoteLoading(false);
  };

  console.log(selectedWorkflowstepItem?.workorder_step_id,"selectedWorkflowstepItem?.workorder_step_id")

  const forWorkflowEditNote = async () => {
    console.log(discription,"discription999tttt")
    console.log("forWorkflowEditNote entry")
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);

    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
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
      if (isConnected && ( flag || isEdited )) {
        // await editWorkflowStepNoteByIdsInLocal(
        //   item?.note_id,
        //   item?.reference_id,
        //   item.reference_type,
        //   // item.workorder_workflow_id,
        //   // item.workorder_step_id,
        //   discription,
        // );
console.log(item?.note_id,"addWorkFlowNotesAsyncitem?.note_id999t")
console.log(selectedWorkflowstepItem?.workorder_step_id,"selectedWorkflowstepItem?.workorder_step_id")
console.log(noteId,"addWorkFlowNotesAsyncitem?.note_id999t")
        const res = await addWorkFlowNotesAsync(
          item?.note_id ? item?.note_id : noteId ,
          isCustomerNotes === true ? custNo : sono,
          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,
          requestBody,
          notesTagsTypes.work_order_step,
          custNo,
          identifier,
          uuid,
          isConnected,
          // false, //flag is false for edit
          // item,
          item?.note_id ? item?.note_id : noteId ,
          notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id, //refID
        );

        console.log(res,"resnote999t")

          await  editNoteForStepSoftReload(
            item?.note_id,
            route?.params?.i?.workorder_step_id,
            item.reference_type,
            // item.workorder_workflow_id,
            // item.workorder_step_id,
            // discription,
            res?.data?.notesResponse,
          );
      } else {
        // const res = await addWorkFlowNotesAsyncV2(
        //   sono,
        //   // item?.workorder_workflow_id,
        //   item?.note_id,
        //   item?.reference_id,
        //   notesTagsTypes.work_order_step, //company
        //   requestBody,
        // );
        console.log('else offline part');
        const uuidNo = await generateUuidGlobal();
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
          uuidNo,
          isConnected,
          // false, //flag is false for edit
          // item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id ? selectedWorkflowstepItem?.workorder_step_id : item?.reference_id,
        );

        if (res.success) {
          // await updateNoteByIdsInLocal(
          //   item.id,
          //   item.workorder_workflow_id,
          //   item.workorder_step_id,
          //   discription,
          // );

          const target = mapNotesOnlineToOffline(res?.data?.notesResponse);
          // editNoteForStepSoftReload(
          //   target,
          //   item.reference_id,
          //   item.reference_type,
          //   discription,
          // );

          setTimeout(async() => {
            await editNoteForStepSoftReload(
              target,
              item.reference_id,
              item.reference_type,
              discription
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
    console.log("forWorkflowAddNote entry")
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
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

      const moment = require('moment');
      setNoteLoading(true);
      if (isConnected && ( flag || isEdited )) {
        // let maxId_here;
        // await findLocalMaxNoteIdPlusOne()
        //   .then(maxId => {
        //     maxId_here = maxId;
        //   })
        //   .catch();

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
        // await addWorkflowStepNoteByIdsInLocal(responseBody, internetConnection);

        const res = await addWorkFlowNotesAsync(
          noteId,
          isCustomerNotes === true ? custNo : sono,
          sono ? sono : 0,
          isCustomerNotes === true
            ? notesTagsTypes.customer
            : notesTagsTypes.work_order,

          requestBody,
          notesTagsTypes.work_order_step,
          custNo,
          identifier,
          uuid,
          isConnected,
          // true, //flag is true for Add
          noteId,
          item,
          // notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id,
          // route?.params?.i?.workorder_step_id
          //   ? route?.params?.i?.workorder_step_id
          //   : route?.params?.item?.reference_id, //refID
        );

        // route?.params?.addNoteForStepSoftReload(res?.data?.notesResponse);
        addNoteForStepSoftReload(res?.data?.notesResponse);
        handleNoteModal();
        // navigation.goBack();
      } else {
        // const res = await addWorkFlowNotesAsyncV2(
        //   sono,
        //   0,
        //   route?.params?.i?.workorder_step_id, //refId
        //   // 0, //equipmentid
        //   // user, //technician
        //   // sono,
        //   // route?.params?.i?.work_order_workflow_id,
        //   notesTagsTypes.work_order_step,
        //   // 0, //workflowid
        //   // custNo,
        //   // companyId, //company
        //   requestBody,
        // );
        const uuidNo = await generateUuidGlobal();
console.log(uuidNo,"uuid999t")
console.log(noteId,"uuid999t")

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
          uuidNo,
          isConnected,
          // true, //flag is true for Add
          // item,
          noteId,
          notesTagsTypes.work_order_step, //reftype
          selectedWorkflowstepItem?.workorder_step_id,
        );

        if (res?.success) {
          let target = mapNotesOnlineToOffline(res?.data?.notesResponse);
          console.log(target,"target999t")
          // await addNoteByIdsInLocal(target);
            await addNoteForStepSoftReload(target);
          handleNoteModal();
        }
      }
      setNoteLoading(false);
    } else {
      setNoteLoading(false);
      Alert.alert('Description should not be empty.');
      // setNoteCannotBeSavedModal(true);
    }
  };

  function mapNotesOnlineToOffline(res) {
    console.log(res,"mapNotesOnlineToOffline999t")
    return {
      content: res.note || '', // Map 'notes' to 'content'
      date_created: res.created_date || null, // Add 'date_created'
      id: res.note_id || null, // Add 'id'
      // owner: res.technician_id || null, // Map 'technician_id' to 'owner'
      // step_id: res.step_id || null,
      // technician_id: res.technician_id || null,
      title: res.title || '', // Map 'title' directly
      reference_id: res.reference_id || '',
      reference_type: res.reference_type || '',
      // workflow_id: res.workflow_id || null,
      // workorder_step_id: res.workorder_step_id || null,
      // workorder_workflow_id: res.workorder_workflow_id || null,
      wrk_ord_nbr: res.work_order_id || null, // Assuming 'workorder_id' maps to 'wrk_ord_nbr'
    };
  }

  const handleCancelButton = () => {
    if (isEdited) {
      setDiscription(item?.note);
    } else {
      setDiscription('');
    }
    handleNoteModal();
  };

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
              style={styles.settingsmodalView(orientation)}
              pointerEvents={noteLoading ? 'none' : 'auto'}>
              <View style={styles.settingstxtView}>
                <CustomText
                  txtStyle={styles.headertext(fontSize)}
                  text={isEdited ? `Edit Note` : `Add Note`}
                />

                <TouchableOpacity onPress={handleCancelButton}>
                  <CustomIcon
                    imageUrl={CloseImg}
                    imageStyle={styles.closeImg(iconSize)}
                  />
                </TouchableOpacity>
              </View>

              {/* <View>
                  <Text
                    style={{
                      marginRight: 10,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      letterSpacing: LettersSpacing.NORMAL,
                      color: Colors.Icon_black,
                    }}>
                    Note :
                  </Text>
                </View> */}
              <View style={styles.memorycontainer}>
                <View>
                  <TextInput
                    multiline
                    placeholder="Please enter description."
                    value={discription}
                    onChangeText={text => setDiscription(text)}

                    // onChangeText={handleChange}
                  />
                  {/* {descriptionError && (
                      <Text style={{color: 'red'}}>
                        Description exceeds 200 characters.
                      </Text>
                    )} */}
                </View>
              </View>

              <View>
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
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    overflow: 'hidden',
  }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.searchbgColor,
  },

  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '70%', // Set the height of the container View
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
