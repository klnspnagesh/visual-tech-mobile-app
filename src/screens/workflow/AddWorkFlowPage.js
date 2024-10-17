import React, {useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  StyleSheet,
  ScrollView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
const EMAIL_ICON = require('../../assets/Images/Backimg.png');
import NetInfo from '@react-native-community/netinfo';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  InsertWorkorderWorkFlow,
  InsertWorkorderstep,
  deleteWorkFlowAsync,
} from '../../services/WorkFlowService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {insertTransactionFun} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {
  ComStatus,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../utils/constants';
import {WorkFlowModalStyles} from './WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../utils/Colors';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import ActionButton from 'react-native-action-button';
import {
  deleteWorkorderWorkflow2,
  deleteWorkorderWorkflowBasedOnId,
  deleteWorkorderWorkflows,
  deleteWorkorderWorkflowsData,
  deleteWorkorderWorkflowsData2,
} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {
  deleteAttachmentsBasedOnWorkOrderWorkflowId,
  deleteNotesBasedOnWorkOrderWorkflowId,
  deleteWorkOrderStepsBasedOnWorkOrderWorkflowId,
  editNotesByWorkOrderWorkflowIdAtWorkflowLevel,
  fetchBasicWorkflowsInfoByServiceOrderId,
  getAttachmentsCountBasedOnWorkOrderWorkflowId,
  getAttachmentsCountBasedOnWorkOrderWorkflowId2,
  getContentNoteBasedOnWOrderWorkflowId,
  getChoiceResultBasedOnWOrderWorkflowId,
  getContentNoteLengthBasedOnWorkOrderWorkflowId,
  getNoteCountBasedOnWorkOrderWorkflowId,
  getNotesCountBasedOnWorkOrderStepId,
  getNotesCountBasedOnWorkOrderWorkflowId,
  insertAndStepForWorkflow,
  updateWorkflowNote,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import WorningCancelDeleteModal from './WorkFlowModals/WorningCancelDeleteModal';
import WorningNotSelectedModal from './WorkFlowModals/WorningNotSelectedModal';
import WorkflowSaveLoader from './WorkFlowModals/WorkflowSaveLoader';
import {useFontSize} from '../../components/FontSizeContext';
import WorkflowIsOnWorkOrderModal from './WorkFlowModals/WorkflowIsOnWorkOrderModal';
import AddWorkFlowPageSkeleton from './Skeletons/AddWorkFlowPageSkeleton';
import uuid from 'react-native-uuid'; // Import uuid from the react-native-uuid package
import NotesStyles from '../notes/notesStyles';
import {Uuid} from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import generateUuid from '../../services/generateUuid';
import DeviceInfo from 'react-native-device-info';

const AddWorkFlowPage = ({route, navigation, EslintIssues}) => {
  const {fontSize, iconSize} = useFontSize();
  EslintIssues && iconSize;
  const {sono} = route?.params;
  const [selectedOptions, setSelectedOptions] = React.useState([]);
  const [specificWorkFlow, setspecificWorkFlow] = React.useState([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filteredWorkflows, setFilteredWorkflows] = React.useState([]);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [selectedWorkflows, setselectedWorkFlow] = React.useState([]);
  const [delworkflowId, setdelWorkflowId] = React.useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
  const [deleteobj, setdeleteobj] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  const [previousSelecetedWorkflows, setPreviousSelecetedWorkflows] =
    React.useState([]);
  const [previousSelecetedWorkflows2, setPreviousSelecetedWorkflows2] =
    React.useState([]);
  const [willBeRemovedWorkflows, setWillBeRemovedWorkflows] = React.useState(
    [],
  );
  const [allSelectedWorkflows, setAllSelectedWorkflows] = React.useState([]);
  const [isModalVisible, setModalVisible] = React.useState(false);
  const [isModalVisible2, setModalVisible2] = React.useState(false);
  const [
    workflowIsOnWorkOrderModalVisible,
    setWorkflowIsOnWorkOrderModalVisible,
  ] = React.useState(false);
  const [optinalSelected, setOptinalSelected] = React.useState(null);

  const [isAddedExist, setisAddedExist] = React.useState(false);

  const [optDelete, setOptDelete] = React.useState(null);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [indicatorLoad, setIndicatorLoad] = React.useState(false);
  const [inputHeights, setInputHeights] = React.useState({}); // State to store heights of each TextInput
  const [uuidNum, setUuidNum] = React.useState();
  const [trigger, setTrigger] = React.useState(false);
  const [orientation, setOrientation] = React.useState(false);
  const isConnected = useIsConnected();
  const uuid_id = Uuid();
  const handleContentSizeChange = (key, contentWidth, contentHeight) => {
    setInputHeights(prevState => ({
      ...prevState,
      [key]: contentHeight,
    }));
  };

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });
  EslintIssues && filteredWorkflows;

  React.useEffect(() => {
    setIndicatorLoad(true);
    const fetchData = async () => {
      let basicInfo = await fetchBasicWorkflowsInfoByServiceOrderId(sono);
      const prev = await getNotesAndAttachmentsInfo(basicInfo);

      setPreviousSelecetedWorkflows(prev);
      setPreviousSelecetedWorkflows2(prev);
    };

    fetchData();
    setIndicatorLoad(false);
  }, [sono]);

  useEffect(() => {
    const updateOrientation = () => {
      const {height, width} = Dimensions.get('window');
      setOrientation(width > height); // Set to true if landscape
    };
    Dimensions.addEventListener('change', updateOrientation);
    updateOrientation();
    return () => {
      Dimensions.removeEventListener('change', updateOrientation);
    };
  }, []);

  useEffect(() => {
    if (trigger) {
      generateUuid();
    }
    setTrigger(false);
  }, [trigger]);

  const generateUuid = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    // UUID format: device id, dd-mm-yy, hr-min-sec
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }
    setUuidNum(`${res}${day}${month}${year}${hours}${minutes}${seconds}`);
    return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
  };

  console.log(uuidNum, trigger, 'mmmmmm');

  async function getNotesAndAttachmentsInfo(previousSeleceted) {
    return await Promise.all(
      previousSeleceted.map(async item => {
        const {label, work_order_workflow_id, notes, workflow_id} = item;
        const [
          notesCount,
          attachmentsCount,
          contentNoteValue,
          choiceResultValue,
        ] = await Promise.all([
          getNoteCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getAttachmentsCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getContentNoteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getChoiceResultBasedOnWOrderWorkflowId(work_order_workflow_id),
        ]);

        const isAttachContent =
          notesCount > 0 ||
          attachmentsCount > 0 ||
          contentNoteValue ||
          choiceResultValue;

        return {
          label,
          work_order_workflow_id,
          notes,
          workflow_id,
          isAttachContent,
        };
      }),
    );
  }

  React.useEffect(() => {
    const fetchData = async () => {
      setisAddedExist(
        previousSelecetedWorkflows.length === 0 &&
          selectedWorkflows.length === 0,
      );

      if (
        !(
          previousSelecetedWorkflows.length === 0 &&
          selectedWorkflows.length === 0
        )
      ) {
        setAllSelectedWorkflows(
          previousSelecetedWorkflows.concat(selectedWorkflows),
        );
      }
      isAddedExist && setAllSelectedWorkflows([]);
    };

    fetchData();
  }, [isAddedExist, previousSelecetedWorkflows, selectedWorkflows]);

  useEffect(() => {
    selectUUID();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const selectUUID = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_Flows',
          [],
          (_, {rows}) => {
            const data = rows.raw();
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const localdbaddWorkFlows = () => {
    setIndicatorLoad(true);
    db.transaction(function (tx) {
      // Modify query to fetch results in alphabetical order based on a column
      tx.executeSql(
        'SELECT * FROM work_Flows ORDER BY workflow_name ASC',
        [],
        (_, results) => {
          const rows = results.rows;
          const data = [];
          for (let i = 0; i < rows.length; i++) {
            data.push(rows.item(i));
            console.log(data, 'lskldfhskldh');
          }
          setspecificWorkFlow(data);
          setFilteredWorkflows(data);
        },
      );
    });
    setIndicatorLoad(false);
  };

  // const localdbaddWorkFlows = () => {
  //   setIndicatorLoad(true);
  //   db.transaction(function (tx) {
  //     tx.executeSql('SELECT * FROM work_Flows', [], (_, results) => {
  //       const rows = results.rows;
  //       const data = [];
  //       for (let i = 0; i < rows.length; i++) {
  //         data.push(rows.item(i));
  //         console.log(data, 'lskldfhskldh');
  //         setspecificWorkFlow(data);
  //         setFilteredWorkflows(data);
  //       }
  //     });
  //   });
  //   setIndicatorLoad(false);
  // };

  const DeleteWorkFlows = React.useCallback(async () => {
    if (internetConnection) {
      const response = await deleteWorkFlowAsync(
        delworkflowId,
        delworkordWrkflowId,
        sono,
      );
    }
    const res = await deleteWorkorderWorkflowsData(delworkordWrkflowId);

    if (res) {
      Alert.alert(Strings.DELETESUCCESS);
      // const deletedWFArr = workflows.filter(
      //   item => item.work_order_workflow_id !== delworkordWrkflowId,
      // );
      // setworkflows(deletedWFArr);
      SetDeleteWorkFlowModalVisible(false);
    }
  }, [delworkflowId, delworkordWrkflowId, internetConnection, sono]);

  const getSpecificWorkFlows = React.useCallback(async () => {
    setIndicatorLoad(true);
    const res = await localdbaddWorkFlows();
    const filteredSet = new Set(res.data.workflow);
    setspecificWorkFlow(Array.from(filteredSet));
    setFilteredWorkflows(Array.from(filteredSet));
    setIndicatorLoad(false);
  }, []);

  React.useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);

  const PostWorkFlows = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    let workFlowArr = [];
    willBeRemovedWorkflows.map(workflow => {
      // Optionally, you can transform the filtered workflows here
      forEachRemoveWorkflows(workflow);
      return workflow; // You can modify the return value as needed
    });
    await selectedWorkflows.forEach(async option => {
      const workflowObj = {
        workflow: option.workflow_id,
        note: option.workflow_name,
        label: option.workflow_name,
      };
      workFlowArr = [...workFlowArr, workflowObj];
    });

    const Today = new Date();

    insertData(selectedWorkflows, sono, user, Today).then(() => {
      setSelectedOptions([]);
    }, [
      navigation,
      route.custNo,
      route.customerName,
      route.jobStatus,
      route.sono,
      selectedOptions,
      sono,
    ]);
  };

  const insertworkorderstep = async (
    workorder_step_id,
    workflowstepitem,
    workorder_workflow_id,
    user,
    Today,
    workflow_id,
  ) => {
    // insertAndStepForWorkflow(workflowstepitem, workorder_workflow_id, user);
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO work_order_workflow_step (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id, work_order_workflow_id, choice_result, step_complete,line_number,workflow_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,? , ?)',
          [
            workorder_step_id,
            sono,
            workflowstepitem.workflow_step_id,
            '',
            [],
            user,
            user,
            Today,
            Today,
            sponsor_id,
            workorder_workflow_id,
            '',
            0,
            0,
            workflow_id,
          ],
          (_tx, wostep) => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step',
              [],
              (_txwos, wostepsselection) => {
                const woflowsteparray = [];

                for (let i = 0; i < wostepsselection.rows.length; i++) {
                  woflowsteparray.push(wostepsselection.rows.item(i));
                }
              },
            );

            if (wostep.rowsAffected > 0) {
              return wostep.rows.item();
              // if (internetConnection) {
              //   // insertTransactionFun(
              //   //   'work_order_workflow_step',
              //   //   'add',
              //   //   workorder_step_id,
              //   //   true,
              //   //   workorder_step_id,
              //   // );
              // }
            }
          },
          error => {},
        );
      });
    } catch (error) {}
  };

  const getMaxWoworkflowId = async () => {
    let maxWoId = 0;
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(work_order_workflow_id) AS maxId FROM work_order_workflow',
          [],
          (_tx, result) => {
            if (result.rows.length > 0) {
              maxWoId = result.rows.item(0).maxId + 1;
              resolve(maxWoId);
            } else {
              resolve(1); // If the table is empty, start with ID 1
            }
          },
          error => {
            reject(error); // Reject if there's an error in the SQL execution
          },
        );
      });
    });
  };

  const getMaxWoworkstepId = async index => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(work_order_workflow_step_id) AS maxId FROM work_order_workflow_step',
          [],
          (_tx, result) => {
            if (result.rows.length > 0) {
              const maxWoId = result.rows.item(0).maxId + index + 1;
              resolve(maxWoId);
            } else {
              resolve(1); // If the table is empty, start with ID 1
            }
          },
          error => {
            reject(error); // Reject if there's an error in the SQL execution
          },
        );
      });
    });
  };

  // function insertData(selOptions, wono, user, Today) {
  //   return new Promise(async (resolve, reject) => {
  //     try {
  //       const promises = [];
  //       let data = [];
  //       for (const it of selOptions) {
  //         let workorder_workflow_id = 0;
  //         let woworkflowres;
  //          data.push({
  //           workflow: it?.workflow_id,
  //           label: it?.workflow_name,
  //           notes: it?.note || '',
  //         });
  //         console.log(data,"mmmm9999t")
  //           try {
  //             woworkflowres = await InsertWorkorderWorkFlow({   //api call
  //               work_order_id: JSON.parse(wono),
  //               label: it?.workflow_name,
  //               notes: it?.note || '',
  //               workflow_id: it?.workflow_id,
  //               isConnected:isConnected,
  //               uuid_id:uuid_id,
  //               data,
  //             });
  //             console.log(woworkflowres,'liz9999t');

  //             if (woworkflowres.success) {
  //               workorder_workflow_id = woworkflowres.data.woworkflowId;
  //             }
  //           } catch (error) {}
  //         // } else {
  //         //   workorder_workflow_id = await getMaxWoworkflowId();
  //         // }
  //         console.log(workorder_workflow_id,"imp999t")
  //         const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  //         promises.push(
  //           new Promise((resolve, reject) => {
  //             db.transaction(
  //               tx => {
  //                 tx.executeSql(
  //                   'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id,label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
  //                   [
  //                     it.workflow_id,
  //                     workorder_workflow_id,
  //                     sono,
  //                     sponsor_id,
  //                     it.workflow_name,
  //                     it?.note || null,
  //                     user,
  //                     Today,
  //                   ],
  //                   (_tx, woworkflow) => {
  //                     if (woworkflow.rowsAffected > 0) {
  //                       if (internetConnection) {
  //                         // insertTransactionFun(
  //                         //   'work_order_workflow',
  //                         //   'add',
  //                         //   workorder_workflow_id,
  //                         //   true,
  //                         //   workorder_workflow_id,
  //                         // );
  //                       }
  //                     }

  //                     tx.executeSql(
  //                       'SELECT * FROM workflow_step WHERE workflow_id=? ORDER BY workflow_step_id ASC ',
  //                       [it.workflow_id],
  //                       (_txres, workflowstepresults) => {
  //                         const workflowsteparray = [];
  //                         for (
  //                           let i = 0;
  //                           i < workflowstepresults.rows.length;
  //                           i++
  //                         ) {
  //                           workflowsteparray.push(
  //                             workflowstepresults.rows.item(i),
  //                           );
  //                         }
  //                         const promises = workflowsteparray.map(
  //                           async (workflowstepitem, index) => {
  //                             let workorder_step_id = 0;
  //                               try {
  //                                 const response = await InsertWorkorderstep({
  //                                   work_order_id: sono,
  //                                   workflow_id: workflowstepitem.workflow_id,
  //                                   step_id: workflowstepitem.workflow_step_id,
  //                                   attachment_list: 0,
  //                                   content_note: '',
  //                                   workorder_workflow_id:
  //                                   workorder_workflow_id,
  //                                   isConnected:isConnected,
  //                                   uuid_id:uuid_id,
  //                                 });

  //                                 if (response.success) {
  //                                   workorder_step_id =
  //                                     response.data.woworkflowstepId;
  //                                 }
  //                               } catch (ex) {

  //                               }
  //                               console.log(workorder_step_id,"imp999t")
  //                             const resultwostep = await insertworkorderstep(
  //                               workorder_step_id,
  //                               workflowstepitem,
  //                               workorder_workflow_id,
  //                               user,
  //                               Today,
  //                             );

  //                             return resultwostep;
  //                           },
  //                         );

  //                         Promise.all(promises)
  //                           .then(results => {
  //                             resolve();
  //                           })
  //                           .catch(error => {
  //                             reject(error);
  //                           });
  //                       },
  //                     );
  //                   },
  //                 );
  //               },
  //               error => {
  //                 reject(error);
  //               },
  //             );
  //           }),
  //         );
  //       }

  //       Promise.all(promises)
  //         .then(() => {
  //           setSpinnerSave(false);
  //           // All tasks completed successfully, navigate here
  //           navigation.goBack();
  //           // SubNavigation({
  //           //   to: TOP_TABS_NAVIGATION,
  //           //   params: { ...route?.params, isRefresh: true },
  //           //   navigation: navigation,
  //           // });
  //           resolve();
  //         })
  //         .catch(error => {
  //           reject(error);
  //         });
  //     } catch (error) {
  //       reject(error);
  //     }
  //   });
  // }

  function insertData(selOptions, wono, user, Today) {
    return new Promise(async (resolve, reject) => {
      try {
        const promises = [];
        let data = [];
        let offlineData = [];
        let workorder_workflow_id = 0; // Declare outside the loop
        let woworkflowres;

        // Accumulate data in one go
        for (const it of selOptions) {
          if (isConnected === true) {
            data.push({
              workflow: it?.workflow_id,
              label: it?.workflow_name,
              notes: it?.note || '',
              uuid_id: it?.uuid_id,
            });
          } else if (isConnected === false) {
            data.push({
              workflow: it?.workflow_id,
              label: it?.workflow_name,
              notes: it?.note || '',
              uuid_id: it?.uuid_id,
            });
            offlineData.push({
              workflow: it?.workflow_id,
              label: it?.workflow_name,
              notes: it?.note || '',
              uuid_id: it?.uuid_id,
            });
          }
        }
        console.log(data, 'nnnnnnnnnnnnnn', offlineData);
        // Make API call after the loop, when all data has been accumulated
        try {
          woworkflowres = await InsertWorkorderWorkFlow({
            work_order_id: wono,
            label: selOptions[0]?.workflow_name,
            notes: selOptions[0]?.note || '',
            workflow_id: selOptions[0]?.workflow_id,
            isConnected: isConnected,
            uuid_id: data?.uuid_id,
            data,
            offlineData,
          });

          console.log('API response', woworkflowres);

          if (woworkflowres.length > 0) {
            const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
            for (let data of woworkflowres) {
              console.log(data, 'prob999t');
              promises.push(
                new Promise((resolve, reject) => {
                  db.transaction(
                    tx => {
                      tx.executeSql(
                        'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id,label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
                        [
                          data?.data?.workflow?.mobileTranslog?.data
                            ?.workflow_id,
                          data?.data?.workflow?.workflowId,
                          sono,
                          sponsor_id,
                          data?.data?.workflow?.mobileTranslog?.data?.label,
                          data?.data?.workflow?.mobileTranslog.data?.note ||
                            null,
                          user,
                          Today,
                        ],
                        (_tx, woworkflow) => {
                          if (woworkflow.rowsAffected > 0) {
                            if (internetConnection) {
                              // insertTransactionFun('work_order_workflow', 'add', workorder_workflow_id, true, workorder_workflow_id);
                            }
                          }
                          tx.executeSql(
                            'SELECT * FROM workflow_step WHERE workflow_id=? ORDER BY workflow_step_id ASC',
                            [
                              data?.data?.workflow?.mobileTranslog?.data
                                ?.workflow_id,
                            ],
                            async (_txres, workflowstepresults) => {
                              const workflowsteparray = [];
                              const delay = ms =>
                                new Promise(resolve => setTimeout(resolve, ms));
                              for (
                                let i = 0;
                                i < workflowstepresults.rows.length;
                                i++
                              ) {
                                await delay(1000);
                                let uuid_workflowstepresults =
                                  await generateUuid();
                                let stepResult =
                                  workflowstepresults.rows.item(i);
                                const updatedStepResult = {
                                  ...stepResult, // Spread the original step result object
                                  uuid_id: uuid_workflowstepresults, // Add the new uuid_id
                                };
                                workflowsteparray.push(updatedStepResult);
                              }
                              console.log(workflowsteparray, 'assssssssssss');
                              const stepPromises = workflowsteparray.map(
                                async workflowstepitem => {
                                  let workorder_step_id = 0;
                                  try {
                                    const response = await InsertWorkorderstep({
                                      work_order_id: sono,
                                      workflow_id: workflowstepitem.workflow_id,
                                      step_id:
                                        workflowstepitem.workflow_step_id,
                                      attachment_list: 0,
                                      content_note: '',
                                      workorder_workflow_id:
                                        data?.data?.workflow?.workflowId,
                                      isConnected: isConnected,
                                      uuid_id: workflowstepitem?.uuid_id,
                                    });

                                    console.log(response, 'prob999t');

                                    if (response.success) {
                                      workorder_step_id =
                                        response.data.woworkflowstepId
                                          ?.workflowStepId;
                                    }
                                  } catch (ex) {
                                    console.error(
                                      'Error inserting workorder step',
                                      ex,
                                    );
                                  }

                                  const resultwostep =
                                    await insertworkorderstep(
                                      workorder_step_id,
                                      workflowstepitem,
                                      data?.data?.workflow?.workflowId,
                                      user,
                                      Today,
                                      workflowstepitem.workflow_id,
                                    );

                                  return resultwostep;
                                },
                              );

                              Promise.all(stepPromises)
                                .then(() => {
                                  resolve();
                                })
                                .catch(error => {
                                  reject(error);
                                });
                            },
                          );
                        },
                      );
                    },
                    error => {
                      reject(error);
                    },
                  );
                }),
              );
            }
          }
        } catch (error) {
          console.error('Error in API call InsertWorkorderWorkFlow', error);
        }

        // for (const it of selOptions) {
        //   const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

        //   // Add database insertion logic here, using the accumulated workorder_workflow_id
        //   promises.push(
        //     new Promise((resolve, reject) => {
        //       db.transaction(
        //         tx => {
        //           tx.executeSql(
        //             'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id,label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
        //             [
        //               it.workflow_id,
        //               workorder_workflow_id,
        //               sono,
        //               sponsor_id,
        //               it.workflow_name,
        //               it?.note || null,
        //               user,
        //               Today,
        //             ],
        //             (_tx, woworkflow) => {
        //               if (woworkflow.rowsAffected > 0) {
        //                 if (internetConnection) {
        //                   // insertTransactionFun('work_order_workflow', 'add', workorder_workflow_id, true, workorder_workflow_id);
        //                 }
        //               }

        //               tx.executeSql(
        //                 'SELECT * FROM workflow_step WHERE workflow_id=? ORDER BY workflow_step_id ASC',
        //                 [it.workflow_id],
        //                 (_txres, workflowstepresults) => {
        //                   const workflowsteparray = [];
        //                   for (let i = 0; i < workflowstepresults.rows.length; i++) {
        //                     workflowsteparray.push(workflowstepresults.rows.item(i));
        //                   }

        //                   const stepPromises = workflowsteparray.map(async (workflowstepitem) => {
        //                     let workorder_step_id = 0;
        //                     try {
        //                       const response = await InsertWorkorderstep({
        //                         work_order_id: sono,
        //                         workflow_id: workflowstepitem.workflow_id,
        //                         step_id: workflowstepitem.workflow_step_id,
        //                         attachment_list: 0,
        //                         content_note: '',
        //                         workorder_workflow_id: workorder_workflow_id,
        //                         isConnected: isConnected,
        //                         uuid_id: uuid_id,
        //                       });

        //                       if (response.success) {
        //                         workorder_step_id = response.data.woworkflowstepId;
        //                       }
        //                     } catch (ex) {
        //                       console.error("Error inserting workorder step", ex);
        //                     }

        //                     const resultwostep = await insertworkorderstep(
        //                       workorder_step_id,
        //                       workflowstepitem,
        //                       workorder_workflow_id,
        //                       user,
        //                       Today
        //                     );

        //                     return resultwostep;
        //                   });

        //                   Promise.all(stepPromises)
        //                     .then(() => {
        //                       resolve();
        //                     })
        //                     .catch(error => {
        //                       reject(error);
        //                     });
        //                 },
        //               );
        //             },
        //           );
        //         },
        //         error => {
        //           reject(error);
        //         }
        //       );
        //     })
        //   );
        // }

        Promise.all(promises)
          .then(() => {
            setSpinnerSave(false);
            navigation.goBack();
            resolve();
          })
          .catch(error => {
            reject(error);
          });
      } catch (error) {
        reject(error);
      }
    });
  }

  const forEachRemoveWorkflows = React.useCallback(
    async rec => {
      try {
        const {workflow_id, work_order_workflow_id} = rec || {};
        if (!workflow_id || !work_order_workflow_id) {
          return;
        }
        if (internetConnection) {
          const response = await deleteWorkFlowAsync(
            workflow_id,
            work_order_workflow_id,
            sono,
          );
        }

        deleteAttachmentsBasedOnWorkOrderWorkflowId(
          work_order_workflow_id,
          notesTagsTypes.work_order_step,
        );
        deleteNotesBasedOnWorkOrderWorkflowId(
          work_order_workflow_id,
          notesTagsTypes.work_order_step,
        );
        deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(work_order_workflow_id);
        deleteWorkorderWorkflowBasedOnId(work_order_workflow_id);
      } catch (error) {}
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
    setSpinnerSave(true);
    const foundRecords = previousSelecetedWorkflows?.filter(workflow =>
      preNotesEdit.hasOwnProperty(workflow.work_order_workflow_id.toString()),
    );

    setModalVisible2(
      selectedWorkflows.length === 0 &&
        willBeRemovedWorkflows.length === 0 &&
        foundRecords?.length === 0,
    );

    if (
      selectedWorkflows.length !== 0 ||
      willBeRemovedWorkflows.length !== 0 ||
      foundRecords?.length !== 0
    ) {
      if (foundRecords?.length !== 0) {
        performActionIfRecordsFound();
      }
      if (willBeRemovedWorkflows !== 0) {
        await Promise.all(
          willBeRemovedWorkflows.map(async workflow => {
            await forEachRemoveWorkflows(workflow);
            return workflow;
          }),
        );
      }
      await PostWorkFlows();
    }
    return;
  };

  const performActionIfRecordsFound = () => {
    const foundRecords = previousSelecetedWorkflows?.filter(workflow =>
      preNotesEdit.hasOwnProperty(workflow.work_order_workflow_id.toString()),
    );

    if (foundRecords?.length > 0) {
      foundRecords.forEach(workflow => {
        const noteValue = getNotes(workflow?.work_order_workflow_id);
        if (noteValue !== null && noteValue !== undefined && noteValue !== '') {
          try {
            editNotesByWorkOrderWorkflowIdAtWorkflowLevel(
              workflow.work_order_workflow_id,
              noteValue,
              route?.params?.sono,
            );
            updateWorkflowNote(
              route?.params?.sono,
              workflow.work_order_workflow_id,
              noteValue,
            );
          } catch (error) {}
        } else {
        }
      });
    }
  };

  const handlePress = item => {
    console.log(item, 'linejakdh');
    if (existById(item?.workflow_id)) {
      setOptinalSelected(item);
      setWorkflowIsOnWorkOrderModalVisible(!workflowIsOnWorkOrderModalVisible);
      setTrigger(!trigger);
      generateUuidAndSet();
    } else {
      handleOptionSelect(item);
      setTrigger(!trigger);
      generateUuidAndSet();
    }
  };

  const generateUuidAndSet = () => {
    generateUuid().then(uuid => {
      setUuidNum(uuid);
    });
  };

  const handleDeleteWorkflow = async it => {
    setdeleteobj(it);
    setdelWorkflowId(it.workflow_id);
    setworkordWrkflowId(it.work_order_workflow_id);
    SetDeleteWorkFlowModalVisible(true, deleteobj);
  };

  EslintIssues && handleDeleteWorkflow;
  console.log(selectedOptions, 'sat999t');
  const handleOptionSelect = async opt => {
    const option = {
      ...opt,
      uuid_id: await generateUuid(),
    };
    const isSelected = selectedOptions.some(
      selectedOption => selectedOption.workflow_id === option.workflow_id,
    );
    if (isSelected) {
      setSelectedOptions(prevOptions => [...prevOptions, option]);
      setselectedWorkFlow(prevSelectedWorkflows => [
        ...prevSelectedWorkflows,
        option,
      ]);
    } else {
      setSelectedOptions(prevOptions => [...prevOptions, option]);
      setselectedWorkFlow(prevSelectedWorkflows => [
        ...prevSelectedWorkflows,
        option,
      ]); // Push selected workflow to array

      // Remove the selected option from filteredWorkflows
      // setFilteredWorkflows(prevFilteredWorkflows =>
      //   prevFilteredWorkflows.filter(
      //     filteredOption => filteredOption.workflow_id !== option.workflow_id,
      //   ),
      // );
    }
    setWorkflowIsOnWorkOrderModalVisible(false);
  };

  const handleSearchQueryChange = query => {
    setSearchQuery(query);
    const trimmedQuery = query.trim().toLowerCase();
    const filteredOptions = trimmedQuery
      ? specificWorkFlow.filter(option =>
          option.workflow_name.toLowerCase().includes(trimmedQuery),
        )
      : specificWorkFlow;
    setFilteredWorkflows(filteredOptions);
  };

  function filterWorkflowById(workflowList, targetId) {
    console.log(workflowList, targetId, 'line878');
    const filterLock = workflowList.filter(
      workflow => workflow.workflow_id !== targetId,
    );
    // const target = workflowList.filter(workflow => {
    //   if (workflow.workflow_id === targetId) {
    //     workflow.note = '';
    //     return workflow;
    //   }
    // });
    console.log(filterLock, 'line10477777');
    setselectedWorkFlow(filterLock);

    // setFilteredWorkflows(prev => [...prev, ...target]);
    return filterLock;
  }
  const takeAction = React.useCallback(
    action => {
      if (action === 'DELETE') {
        removeWorkflows(optDelete);
      }
      setModalVisible(false);
    },
    [optDelete, removeWorkflows],
  );

  const worningBeforeDeleteWorkflow = React.useCallback(opt => {
    setOptDelete(opt);
    setModalVisible(true);
  }, []);

  const removeWorkflows = React.useCallback(
    rec => {
      const deletedWFArr = previousSelecetedWorkflows.filter(
        item => item?.work_order_workflow_id !== rec?.work_order_workflow_id,
      );
      const removedWorkflowsArr = previousSelecetedWorkflows.filter(
        item => item?.work_order_workflow_id === rec?.work_order_workflow_id,
      );
      setPreviousSelecetedWorkflows(deletedWFArr);
      setPreviousSelecetedWorkflows2(deletedWFArr);
      setWillBeRemovedWorkflows(prev => [...prev, ...removedWorkflowsArr]);
    },
    [previousSelecetedWorkflows],
  );
  // const addNoteToWorkflow = (workflowId, note, flag) => {
  //   const updater = flag ? setPreviousSelecetedWorkflows : setselectedWorkFlow;
  //   updater(prevWorkflows => {
  //     return prevWorkflows.map(workflow => {
  //       if (workflow.workflow_id === workflowId) {
  //         return {...workflow, [flag ? 'notes' : 'note']: note};
  //       }
  //       return workflow;
  //     });
  //   });
  // };
  const addNoteToWorkflow2 = (workflowId, note, flag) => {
    // Alert.alert(workflowId, note, flag);

    const updater = flag ? setPreviousSelecetedWorkflows : setselectedWorkFlow;
    updater(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        if (workflow.workflow_id2 === workflowId) {
          return {...workflow, [flag ? 'notes' : 'note']: note};
        }
        return workflow;
      });
    });
  };
  // const sortedWorkflows = filteredWorkflows.slice().sort((a, b) => {
  //   return a.workflow_name.localeCompare(b.workflow_name);
  // });

  const [preNotesEdit, setPreNotesEdit] = React.useState({});

  async function updateNotes(workOrderWorkflowId, newNotes) {
    setPreNotesEdit(prev => ({
      ...prev,
      [workOrderWorkflowId]: newNotes,
    }));
  }
  function getNotes(workOrderWorkflowId) {
    return preNotesEdit[workOrderWorkflowId];
  }

  function updateNotesByWorkflowId(workOrderWorkflowId, newNotes) {
    updateNotes(workOrderWorkflowId, newNotes);
    setPreviousSelecetedWorkflows(prevWorkflows =>
      prevWorkflows.map(workflow =>
        workflow.work_order_workflow_id === workOrderWorkflowId
          ? {...workflow, notes: newNotes}
          : workflow,
      ),
    );
    editNotesByWorkOrderWorkflowIdAtWorkflowLevel(
      workOrderWorkflowId,
      newNotes,
      sono,
    );
    updateWorkflowNote(sono, workOrderWorkflowId, newNotes);
  }

  // const workflowItems = sortedWorkflows.map(option => (
  //   <TouchableOpacity
  //     key={option.workflow_name}
  //     style={WorkFlowModalStyles.checkboxContainer}
  //     onPress={() => {
  //       if (existById(option?.workflow_id)) {
  //         setOptinalSelected(option);
  //         setWorkflowIsOnWorkOrderModalVisible(
  //           !workflowIsOnWorkOrderModalVisible,
  //         );
  //       } else {
  //         handleOptionSelect(option);
  //       }
  //     }}>
  //     <View style={styles.addIconView}>
  //       <Icon
  //         name={'add'}
  //         size={IconSizes.SMALL}
  //         color={Colors.black}
  //         style={WorkFlowModalStyles.tickmark}
  //       />
  //     </View>
  //     <View style={WorkFlowModalStyles.nameandcheckBoxView}>
  //       <Text numberOfLines={3} style={styles.optionworkflowName(fontSize)}>
  //         {option?.workflow_name}
  //       </Text>
  //     </View>
  //   </TouchableOpacity>
  // ));

  const renderWoAddItem = ({item}) => (
    <TouchableOpacity
      // onPress={() => handlePress(item)}
      onPress={async () => {
        if (existById(item?.workflow_id)) {
          setOptinalSelected(item);
          setWorkflowIsOnWorkOrderModalVisible(
            !workflowIsOnWorkOrderModalVisible,
          );
          setTrigger(!trigger);
          const uuid = await generateUuid();
          setUuidNum(uuid);
        } else {
          handleOptionSelect(item);
          setTrigger(!trigger);
          const uuid = await generateUuid();
          setUuidNum(uuid);
        }
      }}
      key={item.workflow_name}
      style={WorkFlowModalStyles.checkboxContainer} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
      <View style={styles.addIconView}>
        <Icon
          name={'add'}
          size={increaseIconSize(IconSizes.SMALL, iconSize)}
          color={Colors.black}
          style={WorkFlowModalStyles.tickmark}
        />
      </View>
      <View style={WorkFlowModalStyles.nameandcheckBoxView}>
        <Text numberOfLines={3} style={styles.optionworkflowName(fontSize)}>
          {item?.workflow_name}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const selected = ({item: selectedOption}) => {
    console.log(selectedOption, 'line987987');
    return (
      <View style={styles.mapSelectedworkflows}>
        <View style={styles.findByIdView}>
          <TouchableOpacity hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
            onPress={() =>
              filterWorkflowById(selectedWorkflows, selectedOption?.workflow_id)
            }>
            <Icon
              name={'trash'}
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              color={'black'}
              style={styles.trashnoblur}
            />
          </TouchableOpacity>
          <Text
            key={selectedOption.workflow_name}
            style={styles.selectedopts(fontSize)}>
            {selectedOption?.workflow_name}
          </Text>
        </View>
        <View style={styles.inputNoteNoblur}>
          <TextInput
            style={{
              marginLeft: 16,
              marginRight: 10,
              borderRadius: 7,
              borderWidth: 0.5,
              // height:
              //   40 + Math.round(inputHeights[selectedOption.workflow_id2]),
              height: Math.max(
                40,
                5 + inputHeights[selectedOption.workflow_id2] || 40,
              ),
              // Adjust height based on content
              marginBottom: 5,
              paddingHorizontal: 10,
              justifyContent: 'center',
            }}
            multiline={true} // Enable multiline
            placeholder={'Input Note'}
            placeholderTextColor={Colors.TXTINPT}
            value={selectedOption?.note}
            onChangeText={e =>
              addNoteToWorkflow2(selectedOption?.workflow_id2, e, false)
            }
            onContentSizeChange={e =>
              handleContentSizeChange(
                selectedOption.workflow_id2,
                e.nativeEvent.contentSize.width,
                e.nativeEvent.contentSize.height,
              )
            }
          />
        </View>
      </View>
    );
  };

  const previousSeleceted = ({item}) => {
    return (
      <View style={styles.mapSelectedworkflows}>
        <View style={styles.findByIdView}>
          <TouchableOpacity hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
            onPress={() =>
              !item?.isAttachContent
                ? removeWorkflows(item)
                : worningBeforeDeleteWorkflow(item)
            }>
            <Icon
              name={'trash'}
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              color={item?.isAttachContent ? '#C5C5C5' : 'black'}
              style={styles.trashblur}
            />
          </TouchableOpacity>
          <Text
            key={item?.label}
            style={[styles.labeltxt(item?.isAttachContent, fontSize)]}>
            {item?.label}
          </Text>
        </View>
        <View style={styles.previousSelecetedInputBlur}>
          <TextInput
            style={{
              marginLeft: 16,
              marginRight: 10,
              borderRadius: 7,
              borderWidth: 0.5,
              // height:
              //   40 + Math.round(inputHeights[item.work_order_workflow_id]),
              height: Math.max(
                40,
                5 + inputHeights[item.work_order_workflow_id] || 40,
              ),
              // Adjust height based on content
              marginBottom: 5,
              paddingHorizontal: 10,
              justifyContent: 'center',
            }}
            // maxHeight={50}
            multiline={true} // Enable multiline
            placeholder={'Input Note'}
            placeholderTextColor={Colors.TXTINPT}
            value={item?.notes}
            // onChangeText={e => addNoteToWorkflow(item?.workflow_id, e, true)}
            onChangeText={newNotes =>
              updateNotesByWorkflowId(item.work_order_workflow_id, newNotes)
            }
            onContentSizeChange={e =>
              handleContentSizeChange(
                item.work_order_workflow_id,
                e.nativeEvent.contentSize.width,
                e.nativeEvent.contentSize.height,
              )
            }
          />
        </View>
      </View>
    );
  };

  const existById = workflowId => {
    return allSelectedWorkflows.some(
      workflow => workflow.workflow_id === workflowId,
    );
  };
  const scrollViewRef = React.useRef(null);
  const [isArrowDown, setIsArrowDown] = React.useState(false);

  const handleEndReached = () => {
    setIsArrowDown(true);
  };

  const handleScroll = event => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const isScrollingUp = currentOffset > previousOffset;
    isArrowDown && setIsArrowDown(isScrollingUp);
    previousOffset = currentOffset;
  };

  let previousOffset = 0;

  return (
    <SafeAreaView style={styles.mainView}>
      {!indicatorLoad ? (
        <View style={{flex: 1}}>
          <View style={styles.subView}>
            <TouchableOpacity
              onPress={() => {
                navigation.goBack();
              }}>
              <View style={{width: 30}}>
                <Image
                  source={EMAIL_ICON}
                  style={{
                    height: increaseIconSize(25, iconSize),
                    width: increaseIconSize(25, iconSize),
                  }}
                />
              </View>
            </TouchableOpacity>
            <View style={styles.addworkflowView}>
              <Text style={styles.addworkflowtext(fontSize)}>Add Workflow</Text>
            </View>
            {!spinnerSave ? (
              <View style={{width: 20}}>
                <TouchableOpacity onPress={handleButtonClick} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                  <Icon
                    name={'save'}
                    size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                    color={'black'}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <WorkflowSaveLoader />
            )}
          </View>

          {orientation ? (
            <ScrollView>
              <View
                style={[
                  NotesStyles.bottomLine,
                  {borderBottomColor: Colors.blue7},
                ]}
              />
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>

              <View style={styles.searchView}>
                <View
                  style={WorkFlowModalStyles.searchworkflownameView2(
                    orientation,
                  )}>
                  <Icon
                    name={'search'}
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    style={WorkFlowModalStyles.searchIcon}
                  />
                  <TextInput
                    style={WorkFlowModalStyles.searchInput}
                    value={searchQuery}
                    onChangeText={handleSearchQueryChange}
                    placeholder={Strings.ENTERSEARCH}
                    placeholderTextColor={Colors.black}
                  />
                </View>
              </View>

              {/* <ScrollView style={{flex: 1}}> */}
              {/* <ScrollView
            ref={scrollViewRef}
            nestedScrollEnabled={true}
            style={{flex: 1, backgroundColor: 'orange'}}
            // scrollEventThrottle={16} // Adjust the throttle to get smoother scroll events
          > */}
              <View
                style={{
                  height:
                    previousSelecetedWorkflows.length > 0 ||
                    selectedWorkflows.length > 0
                      ? (WINDOWHEIGHT * 37) / 100
                      : WINDOWHEIGHT,
                  position: 'relative',
                  // backgroundColor: 'orange',
                }}>
                <FlatList
                  ref={scrollViewRef}
                  data={filteredWorkflows}
                  renderItem={renderWoAddItem}
                  keyExtractor={item => item?.workflow_id?.toString()}
                  onEndReached={handleEndReached}
                  onEndReachedThreshold={0} // Adjust this value based on when you want to trigger the event (0.5 means halfway through the last item)
                  onScroll={handleScroll}
                  nestedScrollEnabled={true}
                />
                {selectedWorkflows.length > 0 ||
                previousSelecetedWorkflows.length > 0 ? (
                  <View style={{padding: 0}} />
                ) : (
                  <View style={{paddingBottom: 200}} />
                )}

                {specificWorkFlow.length > 0 && (
                  <View
                    style={{
                      position: 'absolute',
                      backgroundColor: 'red',
                      bottom:
                        selectedWorkflows.length > 0 ||
                        previousSelecetedWorkflows.length > 0
                          ? (WINDOWHEIGHT * 45) / 500
                          : (WINDOWHEIGHT * 43) / 130,
                      right: 0,
                    }}>
                    {!isArrowDown && (
                      <ActionButton
                        buttonColor="white"
                        // offsetY={
                        //   selectedWorkflows.length > 0
                        //     ? (WINDOWHEIGHT * 38) / 100
                        //     : (WINDOWHEIGHT * 75) / 100
                        // }
                        onPress={() => {
                          // Handle Action Button press
                          scrollViewRef.current.scrollToEnd({animated: true});
                        }}
                        icon={
                          <Image
                            source={require('../../assets/Images/BackArrow.png')} // Replace with your image path
                            style={{
                              transform: [{rotate: '-90deg'}],
                              marginBottom: 20,
                              height: 25,
                              width: 25,
                              marginRight: 15,
                            }}
                          />
                        }
                      />
                    )}
                  </View>
                )}
              </View>
              {/* </ScrollView> */}

              {/* Display added workflows */}
              {/* {selectedWorkflows.length > 0 ? ( */}
              <View
                style={[
                  styles.displyAddedWf,
                  {display: isAddedExist ? 'none' : 'flex'},
                ]}>
                {/*  added workflows */}

                <View style={styles.workflowName}>
                  <View style={styles.workflowNameSub}>
                    <Text style={styles.workflownametxt(fontSize)}>
                      Workflow Name:
                    </Text>
                  </View>
                  <View style={styles.noteTitle}>
                    <Text style={styles.workflownametxt(fontSize)}>Note:</Text>
                  </View>
                </View>
                <View>
                  <View
                    style={{
                      height: (WINDOWHEIGHT * 38) / 100,
                      // backgroundColor: 'red',
                    }}>
                    <ScrollView nestedScrollEnabled={true}>
                      <FlatList
                        data={selectedWorkflows}
                        renderItem={selected}
                        keyExtractor={item => item.workflow_id.toString()} // Assuming workflow_id is unique
                        style={{flexGrow: 0}}
                      />

                      <FlatList
                        data={previousSelecetedWorkflows}
                        renderItem={previousSeleceted}
                        keyExtractor={item =>
                          item.work_order_workflow_id.toString()
                        } // or use a unique identifier if available
                        style={{flexGrow: 0}}
                      />
                    </ScrollView>
                  </View>
                </View>
              </View>
              {/* ) : (
              ''
            )} */}
            </ScrollView>
          ) : (
            <View>
              <View
                style={[
                  NotesStyles.bottomLine,
                  {borderBottomColor: Colors.blue7},
                ]}
              />
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>

              <View style={styles.searchView}>
                <View
                  style={WorkFlowModalStyles.searchworkflownameView2(
                    orientation,
                  )}>
                  <Icon
                    name={'search'}
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    style={WorkFlowModalStyles.searchIcon}
                  />
                  <TextInput
                    style={WorkFlowModalStyles.searchInput}
                    value={searchQuery}
                    onChangeText={handleSearchQueryChange}
                    placeholder={Strings.ENTERSEARCH}
                    placeholderTextColor={Colors.black}
                  />
                </View>
              </View>

              {/* <ScrollView style={{flex: 1}}> */}
              {/* <ScrollView
                 ref={scrollViewRef}
                 nestedScrollEnabled={true}
                 style={{flex: 1, backgroundColor: 'orange'}}
                 // scrollEventThrottle={16} // Adjust the throttle to get smoother scroll events
               > */}
              <View
                style={{
                  height:
                    previousSelecetedWorkflows.length > 0 ||
                    selectedWorkflows.length > 0
                      ? (WINDOWHEIGHT * 37) / 100
                      : WINDOWHEIGHT,
                  position: 'relative',
                  // backgroundColor: 'orange',
                }}>
                <FlatList
                  ref={scrollViewRef}
                  data={filteredWorkflows}
                  renderItem={renderWoAddItem}
                  keyExtractor={item => item?.workflow_id?.toString()}
                  onEndReached={handleEndReached}
                  onEndReachedThreshold={0} // Adjust this value based on when you want to trigger the event (0.5 means halfway through the last item)
                  onScroll={handleScroll}
                  nestedScrollEnabled={true}
                />
                {selectedWorkflows.length > 0 ||
                previousSelecetedWorkflows.length > 0 ? (
                  <View style={{padding: 0}} />
                ) : (
                  <View style={{paddingBottom: 200}} />
                )}

                {specificWorkFlow.length > 0 && (
                  <View
                    style={{
                      position: 'absolute',
                      backgroundColor: 'red',
                      bottom:
                        selectedWorkflows.length > 0 ||
                        previousSelecetedWorkflows.length > 0
                          ? (WINDOWHEIGHT * 45) / 500
                          : (WINDOWHEIGHT * 43) / 130,
                      right: 0,
                    }}>
                    {!isArrowDown && (
                      <ActionButton
                        buttonColor="white"
                        // offsetY={
                        //   selectedWorkflows.length > 0
                        //     ? (WINDOWHEIGHT * 38) / 100
                        //     : (WINDOWHEIGHT * 75) / 100
                        // }
                        onPress={() => {
                          // Handle Action Button press
                          scrollViewRef.current.scrollToEnd({animated: true});
                        }}
                        icon={
                          <Image
                            source={require('../../assets/Images/BackArrow.png')} // Replace with your image path
                            style={{
                              transform: [{rotate: '-90deg'}],
                              marginBottom: 20,
                              height: 25,
                              width: 25,
                              marginRight: 15,
                            }}
                          />
                        }
                      />
                    )}
                  </View>
                )}
              </View>
              {/* </ScrollView> */}

              {/* Display added workflows */}
              {/* {selectedWorkflows.length > 0 ? ( */}
              <View
                style={[
                  styles.displyAddedWf,
                  {display: isAddedExist ? 'none' : 'flex'},
                ]}>
                {/*  added workflows */}

                <View style={styles.workflowName}>
                  <View style={styles.workflowNameSub}>
                    <Text style={styles.workflownametxt(fontSize)}>
                      Workflow Name:
                    </Text>
                  </View>
                  <View style={styles.noteTitle}>
                    <Text style={styles.workflownametxt(fontSize)}>Note:</Text>
                  </View>
                </View>
                <View>
                  <View
                    style={{
                      height: (WINDOWHEIGHT * 38) / 100,
                      // backgroundColor: 'red',
                    }}>
                    <ScrollView nestedScrollEnabled={true}>
                      <FlatList
                        data={selectedWorkflows}
                        renderItem={selected}
                        keyExtractor={item => item.workflow_id.toString()} // Assuming workflow_id is unique
                        style={{flexGrow: 0}}
                      />

                      <FlatList
                        data={previousSelecetedWorkflows}
                        renderItem={previousSeleceted}
                        keyExtractor={item =>
                          item.work_order_workflow_id.toString()
                        } // or use a unique identifier if available
                        style={{flexGrow: 0}}
                      />
                    </ScrollView>
                  </View>
                </View>
              </View>
              {/* ) : (
                   ''
                 )} */}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.displayMoreWf}>
          <AddWorkFlowPageSkeleton />
        </View>
      )}

      <DeleteWorkFlowModal
        handleDeleteWorkFlowModal={() => SetDeleteWorkFlowModalVisible(false)}
        handleDeleteWorkflowCloseModal={DeleteWorkFlowModalVisible}
        DeleteWorkFlowsFun={DeleteWorkFlows}
        navigation={navigation}
        workflow={delworkflowId}
        delobject={deleteobj}
        route={route}
      />
      <WorningCancelDeleteModal
        isVisible={isModalVisible}
        onClose={() => {
          setModalVisible(!isModalVisible);
          setSpinnerSave(false);
        }}
        navigation={navigation}
        takeAction={takeAction}
      />
      <WorningNotSelectedModal
        isVisible={isModalVisible2}
        onClose={() => {
          setModalVisible2(false);
          setSpinnerSave(false); // Ensure spinnerSave is set to false when the modal is closed
        }}
        navigation={navigation}
      />
      <WorkflowIsOnWorkOrderModal
        isVisible={workflowIsOnWorkOrderModalVisible}
        onClose={() => {
          setWorkflowIsOnWorkOrderModalVisible(false);
          setSpinnerSave(false);
        }}
        navigation={navigation}
        optinalSelected={optinalSelected}
        handleOptionSelect={handleOptionSelect}
      />
    </SafeAreaView>
  );
};

export default AddWorkFlowPage;

const styles = StyleSheet.create({
  displayMoreWf: {
    backgroundColor: Colors.searchbgColor,
    borderRadius: 4,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteTitle: {width: '50%'},
  workflowNameSub: {width: '50%'},
  workflowName: {flexDirection: 'row', width: '100%', alignSelf: 'center'},
  previousSelecetedInputBlur: {width: '50%'},
  previousSelecetedSub: {
    flexDirection: 'row',
    width: '50%',
    justifyContent: 'flex-start',
  },
  previousSelecetedView: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputNoteNoblur: {width: '50%'},
  findByIdView: {flexDirection: 'row', paddingHorizontal: 5, width: '50%'},
  mapSelectedworkflows: {flexDirection: 'row', width: '100%'},
  selectedworkflowsScroll: {height: '100%', flexGrow: 1},
  // addedDisplaySub: {height: '50%', backgroundColor: 'white'},
  addedDisplaySub: {backgroundColor: 'white'},
  addedDisplywf: {height: '65%', backgroundColor: 'white'},
  labeltxt: (isAttachContent, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: isAttachContent ? '#C5C5C5' : Colors.Icon_black,
    // marginLeft: 5,
    marginTop: 8,
    marginLeft: 5,
  }),
  trashblur: {marginTop: 8},
  trashBlurView: {flexDirection: 'row', paddingHorizontal: 5},
  selectedopts: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.Icon_black,
    // marginLeft: 5,
    marginTop: 8,
    marginLeft: 5,
  }),
  trashnoblur: {marginTop: 8},
  selectedwf: {flexDirection: 'row', paddingHorizontal: 5},
  workflownametxt: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginLeft: 18,
    marginTop: 1,
  }),
  displyAddedWf: {
    paddingHorizontal: 10,
    height: '45%',
    // backgroundColor: 'red',
  },
  optionworkflowName: fontSize => ({
    width: (WINDOWHEIGHT * 41.5) / 100,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    // marginLeft: 5,
    marginTop: 1,
  }),
  addIconView: {paddingLeft: 15, paddingRight: 3},
  searchView: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    // backgroundColor: 'red',
  },
  contentText1: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
  }),
  contentView: {padding: 5},
  contentTopSelf: {height: 1, borderWidth: 1, borderColor: 'black'},
  addworkflowtext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: 'black',
    // width: 160,
  }),
  addworkflowView: {
    marginTop: 1,
    // width: (WINDOWWIDTH * 50) / 100,

    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'red',
  },
  subView: {flexDirection: 'row', justifyContent: 'space-between', padding: 5},
  mainView: {flex: 1, backgroundColor: Colors.white},
});
