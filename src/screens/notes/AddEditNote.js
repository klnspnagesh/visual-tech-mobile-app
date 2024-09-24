// import React, {useState, useEffect, useRef} from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   TextInput,
//   // SafeAreaView,
//   StyleSheet,
//   Dimensions,
//   Alert,
// } from 'react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
// import {
//   addWorkFlowNotesAsync,
//   editWONotesAsync,
// } from '../../services/NotesService';
// import {
//   getUserFromStorageAsync,
//   saveUserInLocalStorageAsync,
// } from '../../services/LocalStorage';
// import NotesStyles from './notesStyles';
// import {
//   NOTES,
//   Mediacenter_values,
//   Varaitions,
//   WINDOWWIDTH,
//   EMP_NAME,
//   notesTagsTypes,
// } from '../../utils/constants';
// import {
//   FlexProps,
//   FontStyle,
//   FontWeight,
//   FontsFamily,
//   FontsValues,
//   IconNames,
//   IconSizes,
//   alignProps,
//   increaseFontSize,
//   increaseIconSize,
// } from '../../utils/Values';
// import Colors from '../../utils/Colors';
// import Strings from '../../utils/Strings';
// import {SubNavigation} from '../../navigation/SubNavigation';
// import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
// import NoteCannotBeSavedModal from './modals/NoteCannotBeSavedModal';
// import NoteSaveLoader from './NoteSaveLoader';
// import NoteDeleteModal from './modals/NoteDeteleModal';
// import NotesHistoryModal from './modals/NotesHistoryModal';
// import {HandleModeChange} from '../../utils/OrientationChange';
// import {getStatusColor} from '../../utils/StatusColors';
// import NetInfo from '@react-native-community/netinfo';
// import {
//   addWorkFlowNotesAsyncV2,
//   addWorkflowStepNoteByIdsInLocal,
//   editWorkflowStepNoteByIdsInLocal,
//   findLocalMaxNoteIdPlusOne,
// } from '../../sqlDatabase/LocalDbComponents/NotesRepository';
// import {Uuid} from '../../services/Uuid';
// import useIsConnected from '../../components/atoms/useIsConnected';
// import {useFontSize} from '../../components/FontSizeContext';
// import {SafeAreaView} from 'react-native-safe-area-context';

// const AddEditNote = ({navigation, route}) => {
//   const {
//     sono,
//     item,
//     interfacenumber,
//     custNo,
//     work_order_workflow_id,
//     workorder_step_id,
//     customerName,
//     flag,
//     navBack,
//     equipmentId,
//     isEquipmentNotes,
//     isDetailsNotes,
//     isCustomerNotes,
//     newNotePush,
//     newHighlightedNoteIdPush,
//     navigateTwoStop,
//     handleDetailsSelectedNoteId,
//     handleCustomerSelectedNoteId,
//     newFigmaScreens,
//     isWorkflowsAdd,
//     when,
//     identifier,
//     handleinstantNotePush,
//     isCustNote,
//   } = route.params;

//   const {fontSize, iconSize} = useFontSize();
//   const isConnected = useIsConnected();
//   const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
//   const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
//   const [discription, setDiscription] = useState('');
//   const [title, setTitle] = useState('');
//   const [noteId, setNoteId] = useState(0);
//   const [noteIdForUrl, setNoteIdForUrl] = useState(0);
//   const panelRef = useRef(null);
//   const [prevStatus, setPrevStatus] = React.useState(
//     route?.params?.jobStatus ? route?.params?.jobStatus : route.params.status,
//   );
//   const [noteCannotBeSavedModal, setNoteCannotBeSavedModal] =
//     React.useState(false);
//   const [noteLoading, setNoteLoading] = React.useState(false);

//   const [internetConnection, setinternetConnection] = React.useState(true);
//   const uuid = Uuid();

//   NetInfo.fetch().then(state => {
//     setinternetConnection(!state.isConnected);
//   });

//   const getWorkOrdersDetails = React.useCallback(async () => {
//     const user = await getUserFromStorageAsync(Strings.EMPID);
//     const res = await getWorkorderDetailsasync(sono, user, custNo);
//     setPrevStatus(res?.WorkOrderDetails?.status);
//   }, [sono, custNo]);

//   let orientation = HandleModeChange();
//   const getColor = () => {
//     const color = getStatusColor(prevStatus);
//     return color;
//   };
//   useEffect(() => {
//     getWorkOrdersDetails();
//     setDiscription(
//       flag ? '' : route.params?.item?.content || route.params?.item?.notes,
//     );
//     setTitle(route.params?.item?.title);
//     setNoteCannotBeSavedModal(false);
//   }, [
//     flag,
//     route.params?.item?.content,
//     getWorkOrdersDetails,
//     route.params?.item,
//   ]);

//   useEffect(() => {
//     if (!isConnected) {
//       setDiscription(
//         flag ? false : route.params?.item?.content || route.params?.item?.notes,
//       );
//       setTitle(route.params?.item?.title);
//       if (
//         isConnected === false &&
//         route.params?.item !== undefined &&
//         flag === false
//       ) {
//         setNoteId(route.params?.item?.note_id);
//         setNoteIdForUrl(route.params?.item?.note_id);
//       } else if (
//         isConnected === false &&
//         route.params?.item === undefined &&
//         flag === true
//       ) {
//         setNoteId(uuid);
//         setNoteIdForUrl(0);
//       } else {
//       }
//     }
//   }, [flag, isConnected, route, uuid]);

//   const addEditNoteFun = async () => {
//     setNoteLoading(true);
//     const user = await getUserFromStorageAsync(Strings.EMPID);
//     const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
//     let error = '';

//     // if (flag && !title) {
//     //   error = Strings.TITLEERROR;
//     // }

//     if (!discription) {
//       error = Strings.DESCRIPTIONERROR;
//     }

//     if (!title && !discription) {
//       error = Strings.TILEDESCRIPTIONERROR;
//     }

//     if (!error) {
//       try {
//         let res;
//         if (flag) {
//           const requestBody = {
//             content: discription,
//             title: '',
//             // technician: user,
//           };
//           const response = await addWorkFlowNotesAsync(
//             noteId,
//             isCustomerNotes === true ? custNo : sono,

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

//           const {data} = response;
//           console.log(data,"ddddddddddd999999")
//           res = {
//             data: {
//               // "id": 5,
//               // "type": "",
//               // "notes": "testing notes",
//               // "title": "samba",
//               // "created_by": 1,
//               // "modified_by": 1,
//               // "created_date": "2024-04-24T12:29:53.718Z",
//               // "modified_date": "2024-04-24T12:29:53.718Z",
//               // "reference_type": 100,
//               // "reference_id": 650,
//               // "transaction_id": 0,
//               // "uuid_id": "",
//               note: {
//                 id: data?.note_id,
//                 type: '',
//                 notes: data?.notes,
//                 title: data?.title,
//                 reference_type: data?.reference_type,
//                 reference_id: data?.reference_id,
//                 transaction_id: data?.transaction_id,
//                 uuid_id: data?.uuid_id,
//                 workorder_id: data?.work_order_id,
//               },
//             },

//             reason: Mediacenter_values.Req_success,
//             success: true,
//           };
//         } else {
//           if (discription !== item.content) {
//             const requestBody = {
//               content: discription,
//               title: title,
//               technician: user,
//             };

//             const offlineData = await addWorkFlowNotesAsync(
//               noteId,
//               isCustomerNotes === true ? custNo : sono,
//               // isCustomerNotes === true ? sono : sono,
//               sono ? sono : 0,
//               isCustomerNotes === true
//                 ? notesTagsTypes.customer
//                 : notesTagsTypes.work_order,

//               requestBody,
//               isCustomerNotes,
//               custNo,
//               identifier,
//               uuid,
//               isConnected,
//               flag,
//               item,
//               noteIdForUrl,
//             );

//             res = {
//               data: {
//                 note: {
//                   id: offlineData?.data?.note_id,
//                   type: '',
//                   notes: offlineData?.data?.notes,
//                   title: offlineData?.data?.title,
//                   reference_type: offlineData?.data?.reference_type,
//                   reference_id: offlineData?.data?.reference_id,
//                   transaction_id: offlineData?.data?.transaction_id,
//                   uuid_id: offlineData?.data?.uuid_id,
//                   workorder_id: offlineData?.data?.work_order_id,
//                 },
//               },
//               reason: Mediacenter_values.Req_success,
//               success: true,
//             };

//             if (route.params?.postEditGoBack) {
//               navigation.goBack();
//             }
//           } else {
//             // Show alert
//             Alert.alert('Please edit the note before saving.');
//             setNoteLoading(false);
//             return;
//           }
//         }
//         if (isEquipmentNotes) {
//           if (res?.success) {
//             [res.data.note.owner] = [res.data.note.owner_id];

//             let target = {
//               content: null,
//               date_created: null,
//               id: null,
//               owner: null,
//               title: null,
//             };

//             target.content = res?.data?.note?.content;
//             target.date_created = res?.data?.note?.last_modified; // Assuming you want to use last_modified for date_created
//             target.id = parseInt(res?.data?.note?.id, 10);
//             target.owner = parseInt(res?.data?.note?.owner, 10);
//             target.title = res?.data?.note?.title;

//             newNotePush(target);
//             newHighlightedNoteIdPush(target?.id);

//             setDiscription('');
//             setTitle('');
//             SubNavigation({
//               navigation: navigation.goBack(),
//             });
//           }
//         } else if (isDetailsNotes) {
//           if (res?.success) {
//             handleDetailsSelectedNoteId(+res?.data?.note?.id);
//             await saveUserInLocalStorageAsync(
//               +res?.data?.note?.id,
//               'SelectedNoteId',
//             );
//             setDiscription('');
//             setTitle('');
//             SubNavigation({
//               navigation: navigation.goBack(),
//             });
//           }
//         } else if (isCustomerNotes) {
//           if (res?.success) {
//             // handleCustomerSelectedNoteId(res?.data?.note?.id);
//             // await saveUserInLocalStorageAsync(
//             //   res?.data?.note?.id,
//             //   'SelectedNoteId',
//             // );
//             setDiscription('');
//             setTitle('');
//             // SubNavigation({
//             //   navigation: navigation.goBack(),
//             // });
//             SubNavigation({
//               to: NOTES,
//               params: {
//                 sono: sono,
//                 jobStatus: prevStatus,
//                 custNo: custNo,
//                 customerName: customerName,
//                 action: Strings.WORKORDERNOTE,
//                 work_order_workflow_id: work_order_workflow_id,
//                 workorder_step_id: workorder_step_id,
//                 selectedNoteId: flag ? res?.data?.note?.id : item?.id,
//                 navigateTwoStop: navigateTwoStop,
//                 custnotes: true,
//                 // action: action,
//               },

//               navigation: navigation,
//             });
//           }
//         } else {
//           if (res?.success) {
//             setDiscription('');
//             setTitle('');
//             navBack
//               ? SubNavigation({
//                   navigation: navigation.goBack(),
//                 })
//               : SubNavigation({
//                   to: NOTES,
//                   params: {
//                     sono: sono,
//                     jobStatus: prevStatus,
//                     custNo: custNo,
//                     customerName: customerName,
//                     action: Strings.WORKORDERNOTE,
//                     work_order_workflow_id: work_order_workflow_id,
//                     workorder_step_id: workorder_step_id,
//                     selectedNoteId: flag ? res?.data?.note?.id : item?.id,
//                     navigateTwoStop: navigateTwoStop,
//                     custnotes: false,
//                     // action: action,
//                   },

//                   navigation: navigation,
//                 });
//           }
//         }
//       } catch (err) {}
//     } else {
//       setNoteCannotBeSavedModal(true);
//     }
//     setNoteLoading(false);
//   };

//   const forWorkflowEditNote = async () => {
//     const user = await getUserFromStorageAsync(Strings.EMPID);
//     const name = await getUserFromStorageAsync(EMP_NAME);

//     const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
//     let error = '';

//     if (flag && !title) {
//       error = Strings.TITLEERROR;
//     }

//     if (!discription) {
//       error = Strings.DESCRIPTIONERROR;
//     }

//     if (!title && !discription) {
//       error = Strings.TILEDESCRIPTIONERROR;
//     }

//     if (!error) {
//       const requestBody = {
//         content: discription,
//         title: name,
//         technician: user,
//       };

//       if (internetConnection) {
//         await editWorkflowStepNoteByIdsInLocal(
//           item?.note_id,
//           item?.reference_id,
//           item.reference_type,
//           // item.workorder_workflow_id,
//           // item.workorder_step_id,
//           discription,
//         );
//         route.params.editNoteForStepSoftReload(
//           item?.note_id,
//           item?.reference_id,
//           item.reference_type,
//           // item.workorder_workflow_id,
//           // item.workorder_step_id,
//           discription,
//         );
//         navigation.goBack();
//       } else {
//         const res = await addWorkFlowNotesAsyncV2(
//           sono,
//           // item?.workorder_workflow_id,
//           item?.note_id,
//           item?.reference_id,
//           notesTagsTypes.work_order_step, //company
//           requestBody,
//         );

//         if (res.success) {
//           // await updateNoteByIdsInLocal(
//           //   item.id,
//           //   item.workorder_workflow_id,
//           //   item.workorder_step_id,
//           //   discription,
//           // );

//           route.params.editNoteForStepSoftReload(
//             item.note_id,
//             item.reference_id,
//             item.reference_type,
//             discription,
//           );

//           navigation.goBack();
//         }
//       }
//     } else {
//       setNoteCannotBeSavedModal(true);
//     }
//   };

//   const forWorkflowAddNote = async () => {
//     const user = await getUserFromStorageAsync(Strings.EMPID);
//     const name = await getUserFromStorageAsync(EMP_NAME);
//     const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
//     let error = '';

//     if (flag && !title) {
//       error = Strings.TITLEERROR;
//     }

//     if (!discription) {
//       error = Strings.DESCRIPTIONERROR;
//     }

//     if (!error) {
//       const requestBody = {
//         content: discription,
//         title: name,
//         technician: user,
//       };

//       const moment = require('moment');
//       setNoteLoading(true);
//       if (internetConnection) {
//         let maxId_here;
//         await findLocalMaxNoteIdPlusOne()
//           .then(maxId => {
//             maxId_here = maxId;
//           })
//           .catch();
//         const responseBody = {
//           content: discription || '',
//           date_created: moment().toDate(),
//           id: maxId_here,
//           owner: user || null,
//           step_id: null,
//           technician_id: user || null,
//           title: name || '',
//           workflow_id: route?.params?.i?.workflow_id || null,
//           workorder_step_id: route?.params?.i?.workorder_step_id || null,
//           workorder_workflow_id:
//             route?.params?.i?.work_order_workflow_id || null,
//           wrk_ord_nbr: sono || null,
//         };

//         addWorkflowStepNoteByIdsInLocal(responseBody, internetConnection);
//         route.params.addNoteForStepSoftReload(responseBody);
//         navigation.goBack();
//       } else {
//         const res = await addWorkFlowNotesAsyncV2(
//           sono,
//           0,
//           route?.params?.i?.workorder_step_id, //refId
//           // 0, //equipmentid
//           // user, //technician
//           // sono,
//           // route?.params?.i?.work_order_workflow_id,
//           notesTagsTypes.work_order_step,
//           // 0, //workflowid
//           // custNo,
//           // companyId, //company
//           requestBody,
//         );

//         if (res?.success) {
//           let target = mapNotesOnlineToOffline(res?.data);
//           // await addNoteByIdsInLocal(target);
//           route.params.addNoteForStepSoftReload(target);
//           navigation.goBack();
//         }
//       }
//       setNoteLoading(false);
//     } else {
//       setNoteCannotBeSavedModal(true);
//     }
//   };

//   function mapNotesOnlineToOffline(res) {
//     return {
//       content: res.notes || '', // Map 'notes' to 'content'
//       date_created: res.created_date || null, // Add 'date_created'
//       id: res.note_id || null, // Add 'id'
//       // owner: res.technician_id || null, // Map 'technician_id' to 'owner'
//       // step_id: res.step_id || null,
//       // technician_id: res.technician_id || null,
//       title: res.title || '', // Map 'title' directly
//       reference_id: res.reference_id || '',
//       reference_type: res.reference_type || '',
//       // workflow_id: res.workflow_id || null,
//       // workorder_step_id: res.workorder_step_id || null,
//       // workorder_workflow_id: res.workorder_workflow_id || null,
//       wrk_ord_nbr: res.work_order_id || null, // Assuming 'workorder_id' maps to 'wrk_ord_nbr'
//     };
//   }

//   return (
//     <SafeAreaView style={NotesStyles.mainView}>
//       <View style={NotesStyles.addEditNoteHeader}>
//         <View style={NotesStyles.arrowMargin3}>
//           <TouchableOpacity onPress={() => navigation.goBack()}>
//             <Icon
//               name={Strings.ARROWBACK}
//               size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//               color={Colors.shadow}
//             />
//           </TouchableOpacity>
//         </View>

//         {newFigmaScreens && <View style={styles.noViewDisplay(orientation)} />}
//         <View
//           style={{
//             width: '60%',
//             alignSelf: 'center',
//             justifyContent: 'center',
//             alignItems: 'center',
//             flexGrow: 1,
//           }}>
//           {route.params.isWorkflowsAdd ? (
//             newFigmaScreens ? (
//               <View>
//                 <Text style={styles.noteEditText(fontSize)}>
//                   {'Add New Note'}
//                 </Text>
//               </View>
//             ) : (
//               <View style={NotesStyles.titleMargin}>
//                 <TextInput
//                   placeholder={Strings.NOTETITLE}
//                   value={title}
//                   onChangeText={setTitle}
//                   ref={panelRef}
//                   autoFocus={true}
//                   style={NotesStyles.noteTitleView(fontSize)}
//                 />
//               </View>
//             )
//           ) : newFigmaScreens ? (
//             <View style={{}}>
//               <Text style={styles.noteEditText(fontSize)}>
//                 {Strings.WOEDITNOTE}
//               </Text>
//             </View>
//           ) : (
//             <View style={NotesStyles.titleMargin}>
//               <TextInput
//                 placeholder={Strings.NOTETITLE}
//                 value={title}
//                 onChangeText={setTitle}
//                 ref={panelRef}
//                 autoFocus={true}
//                 style={NotesStyles.noteTitleView(fontSize)}
//               />
//             </View>
//           )}
//         </View>
//         <View
//           style={{
//             width: '20%',
//             alignSelf: 'center',
//             justifyContent: 'center',
//             alignItems: 'flex-end',
//           }}>
//           {route?.params?.isdetailsDel ? (
//             <View
//               style={{
//                 flexDirection: FlexProps.DIRECTIONROW,
//                 visibility: 'hidden',
//               }}>
//               {route.params.isWorkflows ? (
//                 <View style={NotesStyles.saveMargin2} />
//               ) : (
//                 newFigmaScreens && null
//               )}
//               {route.params.isWorkflowsAdd ? (
//                 <View style={styles.inlineissue} />
//               ) : route.params.isWorkflows ? (
//                 newFigmaScreens && (
//                   <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
//                     <View style={styles.bookIcon}>
//                       <Icon
//                         name={IconNames.BOOK}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.red}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 )
//               ) : (
//                 newFigmaScreens && (
//                   <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
//                     <View style={styles.bookIcon}>
//                       <Icon
//                         name={IconNames.BOOK}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 )
//               )}

//               {route.params.isWorkflowsAdd ? (
//                 route.params.isWorkflows ? (
//                   !noteLoading ? (
//                     <TouchableOpacity onPress={forWorkflowAddNote}>
//                       <View>
//                         <Icon
//                           name={Strings.ADD}
//                           size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                           color={flag ? Colors.shadow : Colors.gray1}
//                         />
//                       </View>
//                     </TouchableOpacity>
//                   ) : (
//                     <NoteSaveLoader />
//                   )
//                 ) : !noteLoading ? (
//                   <TouchableOpacity onPress={addEditNoteFun}>
//                     <View>
//                       <Icon
//                         name={Strings.ADD}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 ) : (
//                   <NoteSaveLoader />
//                 )
//               ) : route.params.isWorkflows ? (
//                 !noteLoading ? (
//                   <TouchableOpacity onPress={forWorkflowEditNote}>
//                     <View>
//                       <Icon
//                         name={Strings.ADD}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 ) : (
//                   <NoteSaveLoader />
//                 )
//               ) : !noteLoading ? (
//                 <TouchableOpacity onPress={addEditNoteFun}>
//                   <View>
//                     <Icon
//                       name={Strings.ADD}
//                       size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                       color={flag ? Colors.shadow : Colors.gray1}
//                     />
//                   </View>
//                 </TouchableOpacity>
//               ) : (
//                 <NoteSaveLoader />
//               )}
//             </View>
//           ) : (
//             <View style={styles.trashMainView}>
//               {/* {route.params.isWorkflows ? (
//               <View style={NotesStyles.saveMargin2} />
//             ) : (
//               newFigmaScreens && (
//                 <TouchableOpacity onPress={() => setNoteDeleteModal(true)}>
//                   <View style={NotesStyles.saveMargin2}>
//                     <Icon
//                       name={IconNames.TRASH}
//                       size={increaseIconSize(IconSizes.MEDIUM,iconSize)}
//                       color={flag ? Colors.shadow : Colors.gray1}
//                     />
//                   </View>
//                 </TouchableOpacity>
//               )
//             )} */}
//               {route.params.isWorkflowsAdd ? (
//                 <View style={styles.inlineissue} />
//               ) : route.params.isWorkflows ? (
//                 newFigmaScreens && (
//                   <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
//                     <View style={styles.bookIcon}>
//                       <Icon
//                         name={IconNames.BOOK}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 )
//               ) : (
//                 newFigmaScreens && (
//                   <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
//                     <View style={styles.bookIcon}>
//                       <Icon
//                         name={IconNames.BOOK}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 )
//               )}

//               {route.params.isWorkflowsAdd ? (
//                 route.params.isWorkflows ? (
//                   !noteLoading ? (
//                     <TouchableOpacity onPress={forWorkflowAddNote}>
//                       <View>
//                         <Icon
//                           name={Strings.ADD}
//                           size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                           color={flag ? Colors.shadow : Colors.gray1}
//                         />
//                       </View>
//                     </TouchableOpacity>
//                   ) : (
//                     <NoteSaveLoader />
//                   )
//                 ) : !noteLoading ? (
//                   <TouchableOpacity onPress={addEditNoteFun}>
//                     <View>
//                       <Icon
//                         name={Strings.ADD}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 ) : (
//                   <NoteSaveLoader />
//                 )
//               ) : route.params.isWorkflows ? (
//                 !noteLoading ? (
//                   <TouchableOpacity onPress={forWorkflowEditNote}>
//                     <View>
//                       <Icon
//                         name={Strings.ADD}
//                         size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                         color={flag ? Colors.shadow : Colors.gray1}
//                       />
//                     </View>
//                   </TouchableOpacity>
//                 ) : (
//                   <NoteSaveLoader />
//                 )
//               ) : !noteLoading ? (
//                 <TouchableOpacity onPress={addEditNoteFun}>
//                   <View>
//                     <Icon
//                       name={Strings.ADD}
//                       size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
//                       color={flag ? Colors.shadow : Colors.gray1}
//                     />
//                   </View>
//                 </TouchableOpacity>
//               ) : (
//                 <NoteSaveLoader />
//               )}
//             </View>
//           )}
//         </View>
//       </View>

//       <View style={NotesStyles.headerPadding}>
//         <View style={NotesStyles.headerFlex}>
//           {isCustNote === true ? (
//             <Text numberOfLines={1} style={styles.headerWoText(fontSize)}>
//               {`${Strings.WORKORDERCUSTOMER}${
//                 custNo ? custNo : route?.params?.custNo
//               }`}
//             </Text>
//           ) : (
//             <Text numberOfLines={1} style={styles.headerWoText(fontSize)}>
//               {`${Strings.WORKORDER3}${
//                 sono || route?.params?.wonum || route?.params?.woObject?.id
//               }`}
//             </Text>
//           )}
//         </View>
//         <View>
//           <Text style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}>
//             {prevStatus}
//           </Text>
//         </View>
//       </View>
//       <View
//         style={[
//           styles.bottomLine(orientation),
//           {borderBottomColor: getColor()},
//         ]}
//       />

//       <View style={NotesStyles.descriptionView2}>
//         <TextInput
//           multiline={true}
//           // placeholder={Strings.NOTEDESC}
//           placeholder={Strings.NOTEDESCDETAIL}
//           value={discription}
//           onChangeText={setDiscription}
//           style={NotesStyles.descTxt2(fontSize)}
//         />
//       </View>
//       <NoteCannotBeSavedModal
//         props={() => setNoteCannotBeSavedModal(false)}
//         props3={noteCannotBeSavedModal}
//         navigation={navigation}
//       />
//       <NotesHistoryModal
//         handleNotesHistoryModal={() => setNoteshistoryModal(!NoteshistoryModal)}
//         handleModal={NoteshistoryModal}
//         navigation={navigation}
//         params={item}
//         dateCreated={item?.date_created}
//       />

//       <NoteDeleteModal
//         props={() => setNoteDeleteModal(!noteDeleteModal)}
//         props3={noteDeleteModal}
//         when={when}
//         owner={item?.owner}
//         noteId={item?.id}
//         content={item?.content}
//         navigation={navigation}
//         navBack={true}
//       />
//     </SafeAreaView>
//   );
// };

// export default AddEditNote;

// const styles = StyleSheet.create({
//   inlineissue: {marginTop: 11, marginRight: 30, visibility: 'hidden'},
//   jobStatusStyle: fontSize => ({
//     alignSelf: alignProps.FLEXEND,
//     marginRight: 1,
//     // marginTop: 8,
//   }),
//   bottomLine: orientation => ({
//     borderBottomWidth: 2,
//     width:
//       orientation === Varaitions.LANDSCAPE
//         ? Dimensions.get(Varaitions.WINDOW).width
//         : WINDOWWIDTH,
//   }),
//   headerWoText: fontSize => ({
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//     fontStyle: FontStyle.NORMAL,
//     fontWeight: FontWeight.WEIGHT_800,
//     color: Colors.INBLACK,
//     fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
//     display: FlexProps.FLEX,
//     flex: 0,
//     flexGrow: 0,
//     alignItems: alignProps.ITEMSCENTER,
//     // marginTop: 5,
//   }),
//   addIconNew: {marginTop: 1},
//   bookIcon: {paddingLeft: 15},
//   trashMainView: {
//     flexDirection: FlexProps.DIRECTIONROW,
//     justifyContent: 'space-between',
//     width: '100%',
//   },
//   noteEditText: fontSize => ({
//     // marginTop: 10,
//     color: Colors.black3,
//     fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//   }),
//   noViewDisplay: orientation => ({
//     display:
//       orientation !== Strings.LANDSCAPE ? FlexProps.FLEX : FlexProps.NONE,
//   }),
// });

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
  } = route.params;

  console.log("doctor999t",isEquipmentNotes,isDetailsNotes,isCustomerNotes)
  console.log("doctor999t",route)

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
    getWorkOrdersDetails();
    setDiscription(
      flag ? '' : route.params?.item?.content || route.params?.item?.notes,
    );
    setTitle(route.params?.item?.title ? route.params?.item?.title : '');
    setNoteCannotBeSavedModal(false);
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
        flag === false
      ) {
        setNoteId(route.params?.item?.note_id);
        setNoteIdForUrl(route.params?.item?.note_id);
      } else if (
        isConnected === false &&
        route.params?.item === undefined &&
        flag === true
      ) {
        setNoteId(uuid);
        setNoteIdForUrl(0);
      } else {
      }
    }
  }, [flag, isConnected, route, uuid]);
  console.log("doctor",'called',discription,title);
  const addEditNoteFun = async () => {
    console.log('addEditNoteFunaddEditNoteFun')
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
      console.log('not error')
      try {
        let res;
        if (flag) {
          console.log('If Part')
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
            flag,
            item,
            noteIdForUrl,
          );
console.log(response,'noteIdForUrlnoteIdForUrl');
          const {data} = response;
          console.log(data,"nine999t")
          res = {
            data: {
              // "id": 5,
              // "type": "",
              // "notes": "testing notes",
              // "title": "samba",
              // "created_by": 1,
              // "modified_by": 1,
              // "created_date": "2024-04-24T12:29:53.718Z",
              // "modified_date": "2024-04-24T12:29:53.718Z",
              // "reference_type": 100,
              // "reference_id": 650,
              // "transaction_id": 0,
              // "uuid_id": "",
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
          console.log('else Part')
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
              flag,
              item,
              noteIdForUrl,
            );
console.log(offlineData,'offlineDataofflineData')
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
              navigation.goBack();
            }
          } else {
            // Show alert
            Alert.alert('Please edit the note before saving.');
            setNoteLoading(false);
            return;
          }
        }
        console.log("doctor",'called',res);
        if (isEquipmentNotes) {
          console.log("isEquipmentNotes")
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
          console.log('isDetailsNotes')
          if (res?.success) {
            handleDetailsSelectedNoteId(+res?.data?.note?.id);
            await saveUserInLocalStorageAsync(
              +res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isCustomerNotes) {
          console.log('isCustomerNotes')
          if (res?.success) {
            handleCustomerSelectedNoteId(+res?.data?.note?.id);
            await saveUserInLocalStorageAsync(
              +res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else {
          console.log('iselserNotes')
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
        console.log(err,'noteerrrrr')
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

      if (internetConnection) {
        await editWorkflowStepNoteByIdsInLocal(
          item?.note_id,
          item?.reference_id,
          item.reference_type,
          // item.workorder_workflow_id,
          // item.workorder_step_id,
          discription,
        );
        route.params.editNoteForStepSoftReload(
          item?.note_id,
          item?.reference_id,
          item.reference_type,
          // item.workorder_workflow_id,
          // item.workorder_step_id,
          discription,
        );
        navigation.goBack();
      } else {
        const res = await addWorkFlowNotesAsyncV2(
          sono,
          // item?.workorder_workflow_id,
          item?.note_id,
          item?.reference_id,
          notesTagsTypes.work_order_step, //company
          requestBody,
        );

        if (res.success) {
          // await updateNoteByIdsInLocal(
          //   item.id,
          //   item.workorder_workflow_id,
          //   item.workorder_step_id,
          //   discription,
          // );

          route.params.editNoteForStepSoftReload(
            item.note_id,
            item.reference_id,
            item.reference_type,
            discription,
          );

          navigation.goBack();
        }
      }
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
      if (internetConnection) {
        let maxId_here;
        await findLocalMaxNoteIdPlusOne()
          .then(maxId => {
            maxId_here = maxId;
          })
          .catch();
        const responseBody = {
          content: discription || '',
          date_created: moment().toDate(),
          id: maxId_here,  //need to add noteId uudi changes  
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
        console.log('called9999999999999',requestBody,notesTagsTypes)
        await addWorkflowStepNoteByIdsInLocal(responseBody, internetConnection);
        route.params.addNoteForStepSoftReload(responseBody);
        navigation.goBack();
      } else {
        console.log('called9999999999999')
        const res = await addWorkFlowNotesAsyncV2(
          sono,
          0,
          route?.params?.i?.workorder_step_id, //refId
          // 0, //equipmentid
          // user, //technician
          // sono,
          // route?.params?.i?.work_order_workflow_id,
          notesTagsTypes.work_order_step,
          // 0, //workflowid
          // custNo,
          // companyId, //company
          requestBody,
        );

        // const res = await addWorkFlowNotesAsync(
        //   noteId,
        //   isCustomerNotes === true ? custNo : sono,

        //   sono ? sono : 0,
        //   isCustomerNotes === true
        //     ? notesTagsTypes.customer
        //     : notesTagsTypes.work_order,

        //   requestBody,
        //   isCustomerNotes,
        //   custNo,
        //   identifier,
        //   uuid,
        //   isConnected,
        //   flag,
        //   item,
        //   noteIdForUrl,
        // );
        console.log('called9999999999999',res)
        if (res?.success) {
          let target = mapNotesOnlineToOffline(res?.data);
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
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 50, bottom: 50, left: 50, right: 50 }}>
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
            width: '20%',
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
                  <TouchableOpacity onPress={() => setNoteshistoryModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                  <TouchableOpacity onPress={() => setNoteshistoryModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                    <TouchableOpacity onPress={forWorkflowAddNote} hitSlop={{ top: 50, bottom: 50, left: 50, right: 50 }}>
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
                  <TouchableOpacity onPress={addEditNoteFun} hitSlop={{ top: 50, bottom: 50, left: 50, right: 50 }}>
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
                  <TouchableOpacity onPress={forWorkflowEditNote} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                <TouchableOpacity onPress={addEditNoteFun} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                  <TouchableOpacity onPress={() => setNoteshistoryModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                  <TouchableOpacity onPress={() => setNoteshistoryModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                    <TouchableOpacity onPress={forWorkflowAddNote} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                  <TouchableOpacity onPress={addEditNoteFun} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                  <TouchableOpacity onPress={forWorkflowEditNote} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
                <TouchableOpacity onPress={addEditNoteFun} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
        <View style={NotesStyles.headerFlex}>
          <Text numberOfLines={1} style={styles.headerWoText(fontSize)}>
            {`${Strings.WORKORDER3}${sono ? sono : route.params.wonum}`}
          </Text>
        </View>
        <View>
          <Text style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}>
            {prevStatus}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.bottomLine(orientation),
          {borderBottomColor: getColor()},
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
  inlineissue: {marginTop: 11, marginRight: 30, visibility: 'hidden'},
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    // marginTop: 8,
  }),
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
  }),
  headerWoText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    display: FlexProps.FLEX,
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // marginTop: 5,
  }),
  addIconNew: {marginTop: 1},
  bookIcon: {paddingLeft: 15},
  trashMainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    width: '100%',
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

