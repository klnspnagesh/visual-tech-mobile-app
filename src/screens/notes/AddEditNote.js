import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  // SafeAreaView,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  addWorkFlowNotesAsync,
  editWONotesAsync,
} from '../../services/NotesService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import NotesStyles from './notesStyles';
import {
  NOTES,
  Mediacenter_values,
  Varaitions,
  WINDOWWIDTH,
  EMP_NAME,
  notesTagsTypes,
  WINDOWHEIGHT,
} from '../../utils/constants';
import {
  FlexProps,
  FontStyle,
  FontWeight,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
import NoteSaveLoader from './NoteSaveLoader';
import NoteDeleteModal from './modals/NoteDeteleModal';
import NotesHistoryModal from './modals/NotesHistoryModal';
import {HandleModeChange} from '../../utils/OrientationChange';
import {getStatusColor} from '../../utils/StatusColors';
import NetInfo from '@react-native-community/netinfo';
import {
  addWorkFlowNotesAsyncV2,
  addWorkflowStepNoteByIdsInLocal,
  editWorkflowStepNoteByIdsInLocal,
  findLocalMaxNoteIdPlusOne,
} from '../../sqlDatabase/LocalDbComponents/NotesRepository';
import {Uuid} from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import {useFontSize} from '../../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';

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
  const {saveFlagForTabRender} = useTabData();
  const {fontSize, iconSize} = useFontSize();
  const isConnected = useIsConnected();
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  const [discription, setDiscription] = useState('');
  const [title, setTitle] = useState('');
  const [noteId, setNoteId] = useState(0);
  const [noteIdForUrl, setNoteIdForUrl] = useState(0);
  const panelRef = useRef(null);
  const [prevStatus, setPrevStatus] = React.useState(
    route?.params?.jobStatus ? route?.params?.jobStatus : route.params.status,
  );
  const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
    React.useState(false);
  const [noteLoading, setNoteLoading] = React.useState(false);

  const [internetConnection, setinternetConnection] = React.useState(true);
  const uuid = Uuid();

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setPrevStatus(res?.WorkOrderDetails?.status);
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
      setDiscription(route.params?.item?.content || route.params?.item?.notes);
      setTitle(route.params?.item?.title ? route.params?.item?.title : '');
    }
  }, [flag, isConnected, route]);

  useEffect(() => {
    getWorkOrdersDetails();
    setDiscription(
      flag ? '' : route.params?.item?.content || route.params?.item?.notes,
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
        flag ? false : route.params?.item?.content || route.params?.item?.notes,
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

  // const addEditNoteFun = async () => {
  //   setNoteLoading(true);
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
  //   let error = '';

  //   // if (flag && !title) {
  //   //   error = Strings.TITLEERROR;
  //   // }

  //   if (!discription) {
  //     error = Strings.DESCRIPTIONERROR;
  //   }

  //   if (!title && !discription) {
  //     error = Strings.TILEDESCRIPTIONERROR;
  //   }

  //   if (!error) {
  //     try {
  //       let res;
  //       // if (flag) {
  //       if (flag || isEdited) {
  //         const requestBody = {
  //           content: discription,
  //           title: '',
  //           // technician: user,
  //         };
  //         const response = await addWorkFlowNotesAsync(
  //           noteId,
  //           isCustomerNotes === true ? custNo : sono,

  //           sono ? sono : 0,
  //           isCustomerNotes === true
  //             ? notesTagsTypes.customer
  //             : notesTagsTypes.work_order,

  //           requestBody,
  //           isCustomerNotes,
  //           custNo,
  //           identifier,
  //           uuid,
  //           isConnected,
  //           flag,
  //           item,
  //           noteIdForUrl,
  //         );

  //         const {data} = response;

  //         res = {
  //           data: {
  //             note: {
  //               id: data?.notesResponse?.note_id,
  //               type: '',
  //               notes: data?.notesResponse?.notes,
  //               title: data?.notesResponse?.title,
  //               reference_type: data?.notesResponse?.reference_type,
  //               reference_id: data?.notesResponse?.reference_id,
  //               transaction_id: data?.notesResponse?.transaction_id,
  //               uuid_id: data?.notesResponse?.uuid_id,
  //               workorder_id: data?.notesResponse?.work_order_id,
  //             },
  //           },

  //           reason: Mediacenter_values.Req_success,
  //           success: true,
  //         };
  //       } else {
  //         if (discription !== item.content) {
  //           const requestBody = {
  //             content: discription,
  //             title: title,
  //             technician: user,
  //           };

  //           const offlineData = await addWorkFlowNotesAsync(
  //             noteId,
  //             isCustomerNotes === true ? custNo : sono,
  //             // isCustomerNotes === true ? sono : sono,
  //             sono ? sono : 0,
  //             isCustomerNotes === true
  //               ? notesTagsTypes.customer
  //               : notesTagsTypes.work_order,

  //             requestBody,
  //             isCustomerNotes,
  //             custNo,
  //             identifier,
  //             uuid,
  //             isConnected,
  //             flag,
  //             item,
  //             noteIdForUrl,
  //           );

  //           res = {
  //             data: {
  //               note: {
  //                 id: offlineData?.data?.note_id,
  //                 type: '',
  //                 notes: offlineData?.data?.notes,
  //                 title: offlineData?.data?.title,
  //                 reference_type: offlineData?.data?.reference_type,
  //                 reference_id: offlineData?.data?.reference_id,
  //                 transaction_id: offlineData?.data?.transaction_id,
  //                 uuid_id: offlineData?.data?.uuid_id,
  //                 workorder_id: offlineData?.data?.work_order_id,
  //               },
  //             },
  //             reason: Mediacenter_values.Req_success,
  //             success: true,
  //           };

  //           if (route.params?.postEditGoBack) {
  //             navigation.goBack();
  //           }
  //         } else {
  //           // Show alert
  //           Alert.alert('Please edit the note before saving.');
  //           setNoteLoading(false);
  //           return;
  //         }
  //       }

  //       if (isEquipmentNotes) {
  //         if (res?.success) {
  //           [res.data.note.owner] = [res.data.note.owner_id];

  //           let target = {
  //             content: null,
  //             date_created: null,
  //             id: null,
  //             owner: null,
  //             title: null,
  //           };

  //           target.content = res?.data?.note?.content;
  //           target.date_created = res?.data?.note?.last_modified; // Assuming you want to use last_modified for date_created
  //           target.id = parseInt(res?.data?.note?.id, 10);
  //           target.owner = parseInt(res?.data?.note?.owner, 10);
  //           target.title = res?.data?.note?.title;

  //           newNotePush(target);
  //           newHighlightedNoteIdPush(target?.id);

  //           setDiscription('');
  //           setTitle('');
  //           SubNavigation({
  //             navigation: navigation.goBack(),
  //           });
  //         }
  //       } else if (isDetailsNotes) {
  //         if (res?.success) {
  //           // handleDetailsSelectedNoteId(+res?.data?.note?.id);
  //           await saveUserInLocalStorageAsync(
  //             +res?.data?.note?.id,
  //             'SelectedNoteId',
  //           );
  //           setDiscription('');
  //           setTitle('');
  //           // saveFlagForTabRender(true);
  //           handleinstantNotePush(res, isEdited);
  //           SubNavigation({
  //             navigation: navigation.goBack(),
  //           });
  //         }
  //       } else if (isCustomerNotes) {
  //         if (res?.success) {
  //           // handleCustomerSelectedNoteId(res?.data?.note);

  //           // await saveUserInLocalStorageAsync(
  //           //   +res?.data?.note?.id,
  //           //   'SelectedNoteId',
  //           // );

  //           setDiscription('');
  //           setTitle('');
  //           handleCustomerSelectedNoteId(res?.data?.note, isEdited);
  //           SubNavigation({
  //             navigation: navigation.goBack(),
  //           });
  //           // SubNavigation({
  //           //   to: NOTES,
  //           //   params: {
  //           //     sono: sono,
  //           //     jobStatus: prevStatus,
  //           //     custNo: custNo,
  //           //     customerName: customerName,
  //           //     action: Strings.WORKORDERNOTE,
  //           //     work_order_workflow_id: work_order_workflow_id,
  //           //     workorder_step_id: workorder_step_id,
  //           //     selectedNoteId: flag ? res?.data?.note?.id : item?.id,
  //           //     navigateTwoStop: navigateTwoStop,
  //           //     navFalsey: true,
  //           //     custnotes: true,
  //           //     isCustomerNotes: true,
  //           //     // action: action,
  //           //   },

  //           //   navigation: navigation,
  //           // });
  //         }
  //       } else {
  //         if (res?.success) {
  //           setDiscription('');
  //           setTitle('');
  //           navBack
  //             ? SubNavigation({
  //                 navigation: navigation.goBack(),
  //               })
  //             : SubNavigation({
  //                 to: NOTES,
  //                 params: {
  //                   sono: sono,
  //                   jobStatus: prevStatus,
  //                   custNo: custNo,
  //                   customerName: customerName,
  //                   action: Strings.WORKORDERNOTE,
  //                   work_order_workflow_id: work_order_workflow_id,
  //                   workorder_step_id: workorder_step_id,
  //                   selectedNoteId: flag ? res?.data?.note?.id : item?.id,
  //                   navigateTwoStop: navigateTwoStop,
  //                   custnotes: false,
  //                   // action: action,
  //                 },

  //                 navigation: navigation,
  //               });
  //         }
  //       }
  //     } catch (err) {}
  //   } else {
  //     setNoteCannotBeSavedModal(true);
  //   }
  //   setNoteLoading(false);
  // };

  const addEditNoteFun = async () => {
    setNoteLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
    let error = '';

    // if (flag && !title) {
    //   error = Strings.TITLEERROR;
    // }

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      console.log('not error');
      try {
        let res;
        // if (flag) {
        if (flag || isEdited) {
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
            isCustomerNotes,
            custNo,
            identifier,
            uuid,
            isConnected,
            noteId,
            item,
            noteIdForUrl,
          );
          console.log(response, 'noteIdForUrlnoteIdForUrl');
          const {data} = response;

          res = {
            data: {
              note: {
                id: data?.notesResponse?.note_id,
                type: '',
                notes: data?.notesResponse?.notes,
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
          console.log('else Part');
          if (discription !== item.content) {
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
              uuid,
              isConnected,
              noteId,
              item,
              noteIdForUrl,
            );
            console.log(offlineData, 'offlineDataofflineData');
            res = {
              data: {
                note: {
                  id: offlineData?.data?.note_id,
                  type: '',
                  notes: offlineData?.data?.notes,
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
            // Show alert
            Alert.alert('Please edit the note before saving.');
            setNoteLoading(false);
            return;
          }
        }
        if (isEquipmentNotes) {
          console.log('isEquipmentNotes');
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
          console.log('isDetailsNotes');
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
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isCustomerNotes) {
          if (res?.success) {
            handleCustomerSelectedNoteId(res?.data?.note);

            // await saveUserInLocalStorageAsync(
            //   +res?.data?.note?.id,
            //   'SelectedNoteId',
            // );

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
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
          console.log('iselserNotes');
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
      } catch (err) {
        console.log(err, 'noteerrrrr');
      }
    } else {
      setNoteCannotBeSavedModal(true);
    }
    setNoteLoading(false);
  };

  const forWorkflowEditNote = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);

    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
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
        // await editWorkflowStepNoteByIdsInLocal(
        //   item?.note_id,
        //   item?.reference_id,
        //   item.reference_type,
        //   // item.workorder_workflow_id,
        //   // item.workorder_step_id,
        //   discription,
        // );
        console.log(item, 'itemitemitemitem');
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
          // item.workorder_workflow_id,
          // item.workorder_step_id,
          // discription,
          res?.data?.notesResponse,
        );
        navigation.goBack();
      } else {
        // const res = await addWorkFlowNotesAsyncV2(
        //   sono,
        //   // item?.workorder_workflow_id,
        //   item?.note_id,
        //   item?.reference_id,
        //   notesTagsTypes.work_order_step, //company
        //   requestBody,
        // );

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
          // await updateNoteByIdsInLocal(
          //   item.id,
          //   item.workorder_workflow_id,
          //   item.workorder_step_id,
          //   discription,
          // );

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
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const name = await getUserFromStorageAsync(EMP_NAME);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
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

          // await addNoteByIdsInLocal(target);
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
      content: res.notes || '', // Map 'notes' to 'content'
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

  return (
    <SafeAreaView style={NotesStyles.mainView}>
      <View style={NotesStyles.addEditNoteHeader}>
        <View style={NotesStyles.arrowMargin3}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
            <Icon
              name={Strings.ARROWBACK}
              size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
              color={Colors.shadow}
            />
          </TouchableOpacity>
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
                <Text style={styles.noteEditText(fontSize)}>
                  {'Add New Note'}
                </Text>
              </View>
            ) : (
              <View style={NotesStyles.titleMargin}>
                <TextInput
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
              <Text style={styles.noteEditText(fontSize)}>
                {Strings.WOEDITNOTE}
              </Text>
            </View>
          ) : (
            <View style={NotesStyles.titleMargin}>
              <TextInput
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
            // width: '5%',
            width: orientation === Varaitions.LANDSCAPE ? '10%' : '15%',
            alignSelf: 'center',
            justifyContent: 'center',
            alignItems: 'flex-end',
            // backgroundColor: 'red',
          }}>
          {route?.params?.isdetailsDel ? (
            <View
              style={{
                flexDirection: FlexProps.DIRECTIONROW,
                visibility: 'hidden',
                // width: orientation === Varaitions.LANDSCAPE ? '10%' : '15%',
                // // width: '10%',
                // // // backgroundColor: 'green',
                // justifyContent: 'center',
                // alignItems: 'center',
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
                  <TouchableOpacity
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.red}
                      />
                    </View>
                  </TouchableOpacity>
                )
              ) : (
                newFigmaScreens && (
                  <TouchableOpacity
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                )
              )}

              {route.params.isWorkflowsAdd ? (
                route.params.isWorkflows ? (
                  !noteLoading ? (
                    <TouchableOpacity
                      onPress={forWorkflowAddNote}
                      hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
                      <Icon
                        name={Strings.ADD}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </TouchableOpacity>
                  ) : (
                    <NoteSaveLoader />
                  )
                ) : !noteLoading ? (
                  <TouchableOpacity
                    onPress={addEditNoteFun}
                    hitSlop={{top: 50, bottom: 50, left: 50, right: 50}}>
                    <Icon
                      name={Strings.ADD}
                      size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </TouchableOpacity>
                ) : (
                  <NoteSaveLoader />
                )
              ) : route.params.isWorkflows ? (
                !noteLoading ? (
                  <TouchableOpacity
                    onPress={forWorkflowEditNote}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                ) : (
                  <NoteSaveLoader />
                )
              ) : !noteLoading ? (
                <TouchableOpacity
                  onPress={addEditNoteFun}
                  hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                  <View>
                    <Icon
                      name={Strings.ADD}
                      size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </View>
                </TouchableOpacity>
              ) : (
                <NoteSaveLoader />
              )}
            </View>
          ) : (
            <View style={styles.trashMainView}>
              {/* {route.params.isWorkflows ? (
              <View style={NotesStyles.saveMargin2} />
            ) : (
              newFigmaScreens && (
                <TouchableOpacity onPress={() => setNoteDeleteModal(true)}>
                  <View style={NotesStyles.saveMargin2}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.MEDIUM,iconSize)}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </View>
                </TouchableOpacity>
              )
            )} */}
              {route.params.isWorkflowsAdd ? (
                <View style={styles.inlineissue} />
              ) : route.params.isWorkflows ? (
                newFigmaScreens && (
                  <TouchableOpacity
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                )
              ) : (
                newFigmaScreens && (
                  <TouchableOpacity
                    onPress={() => setNoteshistoryModal(true)}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View style={styles.bookIcon}>
                      <Icon
                        name={IconNames.BOOK}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                )
              )}

              {route.params.isWorkflowsAdd ? (
                route.params.isWorkflows ? (
                  !noteLoading ? (
                    <TouchableOpacity
                      onPress={forWorkflowAddNote}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View>
                        <Icon
                          name={Strings.ADD}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={flag ? Colors.shadow : Colors.gray1}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <NoteSaveLoader />
                  )
                ) : !noteLoading ? (
                  <TouchableOpacity
                    onPress={addEditNoteFun}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                ) : (
                  <NoteSaveLoader />
                )
              ) : route.params.isWorkflows ? (
                !noteLoading ? (
                  <TouchableOpacity
                    onPress={forWorkflowEditNote}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <View>
                      <Icon
                        name={Strings.ADD}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={flag ? Colors.shadow : Colors.gray1}
                      />
                    </View>
                  </TouchableOpacity>
                ) : (
                  <NoteSaveLoader />
                )
              ) : !noteLoading ? (
                <TouchableOpacity
                  onPress={addEditNoteFun}
                  hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                  <View>
                    <Icon
                      name={Strings.ADD}
                      size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                      color={flag ? Colors.shadow : Colors.gray1}
                    />
                  </View>
                </TouchableOpacity>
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
                    fontFamily: FontsFamily.SOFIAPROBOLD,
                    fontStyle: FontStyle.NORMAL,
                    fontWeight: FontWeight.WEIGHT_800,
                    color: Colors.INBLACK,
                    marginTop: 1,
                  }}>{`#${route?.params?.custNo}`}</Text>
              </View>
            ) : (
              <View>
                <Text
                  numberOfLines={1}
                  style={styles.headerWoText(fontSize, orientation)}>{`${
                  Strings.WORKORDER3
                }${
                  sono || route?.params?.wonum || route?.params?.woObject?.id
                }`}</Text>
              </View>
            )}
          </View>
        )}

        {/* // <Text
          //   numberOfLines={1}
          //   style={styles.headerWoText(fontSize, orientation)}>
          //   {isCustomerNotes === true
          //     ? `${customerName} #${route?.params?.custNo}`
          //     : `${Strings.WORKORDER3}${
          //         sono || route?.params?.wonum || route?.params?.woObject?.id
          //       }`}
          // </Text> */}

        <View style={NotesStyles.headerFlex}>
          {isDetailsNotes === true ? (
            <Text style={styles.headerWoText(fontSize, orientation)}>
              {Strings.WORKORDER3}{' '}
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
          {isDetailsNotes === isDetailsNotes ? (
            <Text style={styles.headerWoText(fontSize, orientation)}>
              {Strings.WORKORDER3}{' '}
              {sono || route?.params?.wonum || route?.params?.woObject?.id}
            </Text>
          ) : (
            ''
          )}
        </View> */}
        <View>
          {/* <Text style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}> */}
          <Text style={[styles.jobStatusStyle(fontSize)]}>{prevStatus}</Text>
        </View>
      </View>
      <View
        style={[
          styles.bottomLine(orientation),
          // {borderBottomColor: getColor()},
        ]}
      />

      <View style={NotesStyles.descriptionView2}>
        <TextInput
          multiline={true}
          // placeholder={Strings.NOTEDESC}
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
      />
    </SafeAreaView>
  );
};

export default AddEditNote;

const styles = StyleSheet.create({
  inlineissue: {marginTop: 11, visibility: 'hidden'},
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    color: Colors.blue7,
    // Color: Colors.blue7,
    // marginTop: 8,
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
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // width: (WINDOWWIDTH * 80) / 100,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 80) / 100
        : (WINDOWWIDTH * 50) / 100,

    // marginTop: 5,
  }),
  headerWoText: (fontSize, orientation) => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // width: (WINDOWWIDTH * 80) / 100,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 80) / 100
        : (WINDOWWIDTH * 80) / 100,

    // marginTop: 5,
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
    // marginTop: 10,
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  noViewDisplay: orientation => ({
    display:
      orientation !== Strings.LANDSCAPE ? FlexProps.FLEX : FlexProps.NONE,
  }),
});
