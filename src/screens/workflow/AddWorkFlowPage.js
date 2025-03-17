import React, {useEffect, useRef, useState} from 'react';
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
  Keyboard,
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
  DeleteOfflineCreatedWorkflow,
  DeleteTransactionforWorkFlowDelete,
  DeleteTransactionforWorkFlowDeleteTag,
  InsertWorkorderWorkFlow,
  InsertWorkorderstep,
  deleteWorkFlowAsync,
  insertWorkflowData,
  insertWorkflowDataOffline,
  workflowApiCall,
} from '../../services/WorkFlowService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateReqBodyInTransaction,
} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import DraggableFlatList from 'react-native-draggable-flatlist';
import {
  ComStatus,
  DEV_NINEPACK_URL,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  action,
  notesTagsTypes,
  referenceType,
} from '../../utils/constants';
import {WorkFlowModalStyles} from './WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../utils/Colors';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
// import ActionButton from 'react-native-action-button';
import {
  bulkUpdateUsers,
  deleteWorkorderWorkflow2,
  deleteWorkorderWorkflowBasedOnId,
  deleteWorkorderWorkflowBasedOnIdTag,
  deleteWorkorderWorkflows,
  deleteWorkorderWorkflowsData,
  deleteWorkorderWorkflowsData2,
  deleteWorkorderWorkflowsDataOffline,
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
  getWorkflowEquipmentsOnWorkorderWorkflowId,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import WorningCancelDeleteModal from './WorkFlowModals/WorningCancelDeleteModal';
import WorningNotSelectedModal from './WorkFlowModals/WorningNotSelectedModal';
import WorkflowSaveLoader from './WorkFlowModals/WorkflowSaveLoader';
import {useFontSize} from '../../components/FontSizeContext';
import WorkflowIsOnWorkOrderModal from './WorkFlowModals/WorkflowIsOnWorkOrderModal';
import AddWorkFlowPageSkeleton from './Skeletons/AddWorkFlowPageSkeleton';
import NotesStyles from '../notes/notesStyles';
import {generateUuidGlobal, Uuid} from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import generateUuid from '../../services/generateUuid';
import DeviceInfo from 'react-native-device-info';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {woFlowResponse} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
} from '../../services/uuidOperations';
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

const AddWorkFlowPage = ({route, navigation, EslintIssues}) => {
  // const {saveFlagForTabRender} = useTabData();
  const {workflows, setworkflows} = useTabData();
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
  const [dummyState, setDummyState] = React.useState(false);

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

  const combinedWorkflowsRef = useRef([]);
  const dragOccurredRef = useRef(false);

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
      combinedWorkflowsRef.current = [...combinedWorkflowsRef.current, ...prev];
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
    const subscription = Dimensions.addEventListener(
      'change',
      updateOrientation,
    );
    updateOrientation();
    return () => {
      subscription?.remove();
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
    const milliseconds = now.getMilliseconds(); // Get milliseconds
    let res = await DeviceInfo.getUniqueId();

    // Format device ID for iOS if needed
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }

    // UUID format: device id, dd-mm-yy, hr-min-sec-milliseconds
    const uuid = `${res}${day}${month}${year}${hours}${minutes}${seconds}${milliseconds}`;
    setUuidNum(uuid);

    return uuid;
  };

  async function getNotesAndAttachmentsInfo(previousSeleceted) {
    return await Promise.all(
      previousSeleceted.map(async item => {
        const {label, work_order_workflow_id, note, workflow_id} = item;
        const [
          notesCount,
          attachmentsCount,
          contentNoteValue,
          choiceResultValue,
          equipmentResultValue,
        ] = await Promise.all([
          getNoteCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getAttachmentsCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getContentNoteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getChoiceResultBasedOnWOrderWorkflowId(work_order_workflow_id),
          getWorkflowEquipmentsOnWorkorderWorkflowId(work_order_workflow_id),
        ]);

        const isAttachContent =
          notesCount > 0 ||
          attachmentsCount > 0 ||
          contentNoteValue ||
          choiceResultValue ||
          equipmentResultValue;

        return {
          label,
          work_order_workflow_id,
          note,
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

  // const PostWorkFlows = async () => {
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   let workFlowArr = [];
  //   willBeRemovedWorkflows.map(workflow => {
  //     // Optionally, you can transform the filtered workflows here
  //     forEachRemoveWorkflows(workflow);
  //     return workflow; // You can modify the return value as needed
  //   });
  //   await selectedWorkflows.forEach(async option => {
  //     const workflowObj = {
  //       workflow: option.workflow_id,
  //       note: option.workflow_name,
  //       label: option.workflow_name,
  //     };
  //     workFlowArr = [...workFlowArr, workflowObj];
  //   });

  //   const Today = new Date();

  //   insertData(selectedWorkflows, sono, user, Today).then(() => {
  //     setSelectedOptions([]);
  //   }, [
  //     navigation,
  //     route.custNo,
  //     route.customerName,
  //     route.jobStatus,
  //     route.sono,
  //     selectedOptions,
  //     sono,
  //   ]);
  // };

  const updateLineNumbers = (combined, updated) => {
    combined.forEach(combinedItem => {
      const matchingItem = updated.find(
        updatedItem =>
          updatedItem.work_order_workflow_id ===
          combinedItem.work_order_workflow_id,
      );
      if (matchingItem) {
        matchingItem.line_number = combinedItem.line_number;
      }
    });
  };

  // const PostWorkFlows = async () => {
  //   // let dupwoflows = [...workflows];
  //   // let dltWorkflow = [];

  //   let updatedWorkflows = [...workflows];
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   let workFlowArr = [];

  //   const removalPromises = willBeRemovedWorkflows.map(async workflow => {
  //     await forEachRemoveWorkflows(workflow);
  //     // Filter out the workflow being removed
  //     updatedWorkflows = updatedWorkflows.filter(
  //       item =>
  //         item?.work_order_workflow_id !== workflow?.work_order_workflow_id,
  //     );
  //   });
  //   await Promise.all(removalPromises);

  //   // Process selectedWorkflows and create workFlowArr
  //   await Promise.all(
  //     selectedWorkflows.map(async option => {
  //       const workflowObj = {
  //         workflow: option.workflow_id,
  //         note: option.workflow_name,
  //         label: option.workflow_name,
  //       };
  //       workFlowArr.push(workflowObj); // Add to workFlowArr
  //     }),
  //   );

  //   const Today = new Date();

  //   insertData(
  //     selectedWorkflows,
  //     sono,
  //     user,
  //     Today,
  //     updatedWorkflows,
  //   ).then(() => {
  //     setSelectedOptions([]);
  //   }, [
  //     navigation,
  //     route.custNo,
  //     route.customerName,
  //     route.jobStatus,
  //     route.sono,
  //     selectedOptions,
  //     sono,
  //   ]);
  //   updateLineNumbers(combinedWorkflowsRef.current, updatedWorkflows);

  //   setworkflows(updatedWorkflows);
  // };

  const PostWorkFlows = async () => {
    let updatedWorkflows = [...workflows];
    const user = await getUserFromStorageAsync(Strings.EMPID);
    let workFlowArr = [];
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const removalPromises = willBeRemovedWorkflows.map(
      async (workflow, index) => {
        await delay(index * 1000);
        const uuidNO = await generateUuidGlobal();
        await forEachRemoveWorkflows(workflow, uuidNO);
        // Filter out the workflow being removed
        updatedWorkflows = updatedWorkflows.filter(
          item =>
            item?.work_order_workflow_id !== workflow?.work_order_workflow_id,
        );
      },
    );
    await Promise.all(removalPromises);

    // Process selectedWorkflows and create workFlowArr
    await Promise.all(
      selectedWorkflows.map(async option => {
        const workflowObj = {
          workflow: option.workflow_id,
          note: option.workflow_name,
          label: option.workflow_name,
        };
        workFlowArr.push(workflowObj); // Add to workFlowArr
      }),
    );

    // Update workflows with notes from preNotesEdit

    updatedWorkflows = updatedWorkflows.map(wkfw => {
      if (preNotesEdit.hasOwnProperty(wkfw?.work_order_workflow_id)) {
        return {
          ...wkfw,
          workflow_note: preNotesEdit[wkfw?.work_order_workflow_id],
        };
      }
      return wkfw;
    });

    const Today = new Date();

    if (isConnected) {
      // Online: Call insertData
      insertData(selectedWorkflows, sono, user, Today, updatedWorkflows).then(
        () => {
          setSelectedOptions([]);
        },
      );
    } else {
      // Offline: Call insertDataOffline
      insertDataOffline(
        selectedWorkflows,
        sono,
        user,
        Today,
        updatedWorkflows,
      ).then(() => {
        setSelectedOptions([]);
      });
    }

    updateLineNumbers(combinedWorkflowsRef.current, updatedWorkflows);
    setworkflows(updatedWorkflows);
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
  const insertData = async (
    selOptions,
    wono,
    user,
    Today,
    updatedWorkflows,
  ) => {
    const techcode = await getUserFromStorageAsync(Strings.EMPID);

    const filteredLines = combinedWorkflowsRef.current
      .filter(item => item.work_order_workflow_id && item.line_number)
      .map(item => ({
        work_order_workflow_id: item.work_order_workflow_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);
    return new Promise(async (resolve, reject) => {
      try {
        const requestUrl =
          DEV_NINEPACK_URL + '/workorder_workflow/addWorkflowSumamryUuid';
        let request_body = {
          device_local_db_id: 2,
          device_id: 12,
          action: 'post',
          uuid: await generateUuid(), // or data?.uuid_id if you need different UUIDs for each
          reference_type: 100,
          data: {
            workorder_id: wono,
            workflows: [], // Initialize once outside the loop
            line_numbers: [],
          },
        };

        for (const lines of filteredLines) {
          const lines_object = {
            work_order_workflow_id: lines.work_order_workflow_id,
            line_number: lines?.line_number,
          };

          request_body.data.line_numbers.push(lines_object);
        }

        // Add workflows from selOptions to the request body
        for (const data of selOptions) {
          const workflow_object = {
            workflow_id: data?.workflow_id,
            label: data?.workflow_name,
            note: data?.note,
            line_number: data?.line_number,
          };
          request_body.data.workflows.push(workflow_object);
        }

        if (request_body?.data?.workflows.length > 0) {
          await addTransactionInUUID(request_body, request_body?.uuid);
          await insertTransactionFun(
            'work_order_workflow',
            'Add',
            0,
            false,
            request_body?.uuid,
            requestUrl,
            JSON.stringify(request_body),
            isConnected,
          );

          const transId = await getTransactionIdFun(request_body?.uuid);
          request_body.device_local_db_id = transId[0].transaction_id;
          await UpdateTransactionIdInUUID(
            transId[0].transaction_id, // Client-TransactionId
            request_body?.uuid,
          );
          await UpdateReqBodyInTransaction(transId[0].transaction_id,JSON.stringify(request_body));

          if (isConnected) {
            const response = await workflowApiCall(
              request_body,
              request_body?.uuid,
              isConnected,
              transId,
            );

            if (response?.success === true) {
              try {
                const result = await insertWorkflowData(
                  response?.workflow?.workflowData,
                  response?.workflow?.workflowData,
                );
                await Promise.all(
                  response?.workflow?.workflowData?.map(async workflowData => {
                    try {
                      const addedWorkflow = await woFlowResponse(
                        sono,
                        workflowData?.WoWorkflow?.work_order_workflow_id,
                      );

                      if (addedWorkflow?.length > 0) {
                        updatedWorkflows.push(addedWorkflow[0]);
                      }
                    } catch (err) {
                      console.error('Error processing workflow:', err);
                    }
                  }),
                );

                resolve(result);
              } catch (err) {
                reject(err);
              }
            }
          } else {
            try {
              //  const result = await insertWorkflowDataOffline(selOptions, wono, user, Today, isConnected, generateUuid,request_body?.uuid);
              const result = await addWorkflowSummaryFromUuid(
                request_body,
                {id: techcode, sponsor: 1},
                sono,
                selOptions,
              );

              await Promise.all(
                result?.workflowData.map(async workflowData => {
                  try {
                    const addedWorkflow = await woFlowResponse(
                      sono,
                      workflowData?.work_order_workflow_id,
                    );

                    if (addedWorkflow?.length > 0) {
                      updatedWorkflows.push(addedWorkflow[0]);
                    }
                  } catch (err) {
                    console.error('Error processing workflow:', err);
                  }
                }),
              );
            } catch (err) {
              console.error('Insert failed:', err);
              reject(err);
            }
          }
        }

        setSpinnerSave(false);
        navigation.goBack();
        resolve('All operations completed successfully.');
      } catch (error) {
        console.error('Error in insertData function:', error);
        reject(error); // Reject on any other error
      }
    });
  };

  const insertDataOffline = async (
    selOptions,
    wono,
    user,
    Today,
    updatedWorkflows,
  ) => {
    const techcode = await getUserFromStorageAsync(Strings.EMPID);
    const filteredLines = combinedWorkflowsRef.current
      .filter(item => item.work_order_workflow_id && item.line_number)
      .map(item => ({
        work_order_workflow_id: item.work_order_workflow_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);

    return new Promise(async (resolve, reject) => {
      try {
        const requestUrl =
          DEV_NINEPACK_URL + '/workorder_workflow/addWorkflowSumamryUuid';

        for (const data of selOptions) {
          // Initialize request_body inside the loop so it resets every iteration
          let request_body = {
            device_local_db_id: 2,
            device_id: referenceType?.device_id,
            action:action?.POST,
            uuid: await generateUuid(), // or use data?.uuid_id if needed
            reference_type: referenceType?.WORK_FLOW,
            data: {
              workorder_id: wono,
              workflows: [],
              line_numbers: [],
            },
          };

          // Add line numbers for the current workflow
          for (const lines of filteredLines) {
            const lines_object = {
              work_order_workflow_id: lines.work_order_workflow_id,
              line_number: lines?.line_number,
            };

            request_body.data.line_numbers.push(lines_object);
          }

          // Add the current workflow to request_body
          const workflow_object = {
            workflow_id: data?.workflow_id,
            label: data?.workflow_name,
            note: data?.note,
            line_number: data?.line_number,
          };
          request_body.data.workflows.push(workflow_object);

          await addTransactionInUUID(request_body, data?.uuid_id);
          await insertTransactionFun(
            'work_order_workflow',
            'Add',
            0,
            false,
            data?.uuid_id,
            requestUrl,
            JSON.stringify(request_body),
            isConnected,
          );

          const transId = await getTransactionIdFun(data?.uuid_id);
          request_body.device_local_db_id = transId[0].transaction_id;
          await UpdateTransactionIdInUUID(
            transId[0].transaction_id,
            data?.uuid_id,
          );

          await UpdateReqBodyInTransaction(transId[0].transaction_id,JSON.stringify(request_body));

          try {
            const result = await addWorkflowSummaryFromUuid(
              request_body,
              {id: techcode, sponsor: 1},
              sono,
              selOptions,
              data?.uuid_id,
            );

            await Promise.all(
              result?.workflowData.map(async workflowData => {
                try {
                  const addedWorkflow = await woFlowResponse(
                    sono,
                    workflowData?.work_order_workflow_id,
                  );

                  if (addedWorkflow?.length > 0) {
                    updatedWorkflows.push(addedWorkflow[0]);
                  }
                } catch (err) {
                  console.error('Error processing workflow:', err);
                }
              }),
            );
          } catch (err) {
            console.error('Insert failed:', err);
            reject(err);
          }
        }

        setSpinnerSave(false);
        navigation.goBack();
        resolve('All operations completed successfully.');
      } catch (error) {
        console.error('Error in insertData function:', error);
        reject(error);
      }
    });
  };

  const forEachRemoveWorkflows = React.useCallback(
    async (rec, uuidNo) => {
      try {
        const {workflow_id, work_order_workflow_id} = rec || {};
        if (!workflow_id || !work_order_workflow_id) {
          return;
        }
        const response = deleteWorkFlowAsync(
          workflow_id,
          work_order_workflow_id,
          sono,
          uuidNo,
          isConnected,
        );
        const resDelete = await DeleteOfflineCreatedWorkflow(
          workflow_id,
          sono,
          work_order_workflow_id,
        );

        const resDelete2 = await DeleteTransactionforWorkFlowDeleteTag(
          work_order_workflow_id,
        );

        // Execute all deletions in parallel
        Promise.all([
          deleteAttachmentsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            notesTagsTypes.work_order_step,
          ),
          deleteNotesBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            notesTagsTypes.work_order_step,
          ),
          deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
          ),
          deleteWorkorderWorkflowBasedOnId(work_order_workflow_id),

          deleteWorkorderWorkflowBasedOnIdTag(work_order_workflow_id),
        ]).catch(error => {
          console.error('Error in parallel deletions:', error);
        });
      } catch (error) {
        console.error('Error in forEachRemoveWorkflows:', error);
      }
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
    setSpinnerSave(true);
    const dragOccurred = dragOccurredRef.current;
    // const foundRecords = previousSelecetedWorkflows?.filter(workflow =>
    //   preNotesEdit.hasOwnProperty(workflow.work_order_workflow_id.toString()),
    // );
    const foundRecords = combinedWorkflowsRef.current?.filter(
      workflow =>
        workflow.type === 'selected' ||
        preNotesEdit.hasOwnProperty(
          workflow.work_order_workflow_id?.toString(),
        ),
    );
    setModalVisible2(
      !dragOccurred &&
        selectedWorkflows.length === 0 &&
        willBeRemovedWorkflows.length === 0 &&
        foundRecords?.length === 0,
    );

    if (
      dragOccurred ||
      selectedWorkflows.length !== 0 ||
      willBeRemovedWorkflows.length !== 0 ||
      foundRecords?.length !== 0
    ) {
      if (foundRecords?.length !== 0) {
        performActionIfRecordsFound();
      }
      // if (willBeRemovedWorkflows.length > 0) {
      //   await Promise.all(
      //     willBeRemovedWorkflows.map(async workflow => {
      //       await forEachRemoveWorkflows(workflow);
      //       return workflow;
      //     }),
      //   );
      // }
      await PostWorkFlows();
    }
    dragOccurredRef.current = false;
    return;
  };

  const performActionIfRecordsFound = () => {
    // const foundRecords = previousSelecetedWorkflows?.filter(workflow =>
    //   preNotesEdit.hasOwnProperty(workflow.work_order_workflow_id.toString()),
    // );
    const foundRecords = combinedWorkflowsRef.current?.filter(
      workflow =>
        workflow.type === 'selected' ||
        preNotesEdit.hasOwnProperty(
          workflow.work_order_workflow_id?.toString(),
        ),
    );
    if (foundRecords?.length > 0) {
      foundRecords.forEach(workflow => {
        const noteValue = getNotes(workflow?.work_order_workflow_id);
        if (noteValue !== null && noteValue !== undefined) {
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

  const handleOptionSelect = async opt => {
    const option = {
      ...opt,
      uuid_id: await generateUuid(),
      type: 'selected',
      line_number: combinedWorkflowsRef.current.length + 1,
    };

    const isSelected = combinedWorkflowsRef.current.some(
      selectedOption => selectedOption.workflow_id === option.workflow_id,
    );

    if (isSelected) {
      combinedWorkflowsRef.current = [...combinedWorkflowsRef.current, option];
      setselectedWorkFlow(prevSelectedWorkflows => [
        ...prevSelectedWorkflows,
        option,
      ]);
    } else {
      combinedWorkflowsRef.current = [...combinedWorkflowsRef.current, option];
      setselectedWorkFlow(prevSelectedWorkflows => [
        ...prevSelectedWorkflows,
        option,
      ]);
    }

    setSelectedOptions(prevOptions => [...prevOptions, option]);
    setWorkflowIsOnWorkOrderModalVisible(false);
  };

  const handleSearchQueryChange = query => {
    setSearchQuery(query);
    const trimmedQuery = query.trim().toLowerCase();
    const filteredOptions = trimmedQuery
      ? specificWorkFlow.filter(option =>
          option?.workflow_name?.toLowerCase().includes(trimmedQuery),
        )
      : specificWorkFlow;
    setFilteredWorkflows(filteredOptions);
  };

  // function filterWorkflowById(workflowList, targetId, uuidid) {
  //   const filterLock = workflowList.filter(
  //     workflow => workflow.uuid_id !== uuidid,
  //   );
  //   // const target = workflowList.filter(workflow => {
  //   //   if (workflow.workflow_id === targetId) {
  //   //     workflow.note = '';
  //   //     return workflow;
  //   //   }
  //   // });

  //   combinedWorkflowsRef.current = filterLock;
  //   setselectedWorkFlow(filterLock);

  //   // setFilteredWorkflows(prev => [...prev, ...target]);
  //   return filterLock;
  // }

  function filterWorkflowById(workflowList, targetId, uuid_id, combinedList) {
    // Filter the workflowList based on uuid_id
    const filterLock = workflowList.filter(
      workflow => workflow.uuid_id !== uuid_id,
    );

    // Filter the combinedList based on uuid_id
    const target = combinedList.filter(
      workflow => workflow.uuid_id !== uuid_id,
    );

    // Update the selectedWorkFlow state with the filtered workflowList
    setselectedWorkFlow(filterLock);

    // Update combinedWorkflowsRef with the filtered combinedList
    combinedWorkflowsRef.current = target;

    // Toggle dummyState to force re-render
    setDummyState(prev => !prev);
  }
  const takeAction = React.useCallback(
    action => {
      if (action === 'DELETE') {
        removeWorkflows(optDelete, combinedWorkflowsRef.current);
      }
      setModalVisible(false);
    },
    [optDelete, removeWorkflows],
  );

  const worningBeforeDeleteWorkflow = React.useCallback(opt => {
    setOptDelete(opt);
    setModalVisible(true);
  }, []);

  const removeWorkflows = React.useCallback((rec, combined) => {
    // Filter out the workflow to be removed
    const deletedWFArr = combined
      .filter(
        item => item?.work_order_workflow_id !== rec?.work_order_workflow_id,
      )
      .map((item, index) => ({
        ...item,
        line_number: combined.length + 1 + index,
      }));

    // Find the removed workflows
    const removedWorkflowsArr = combinedWorkflowsRef.current.filter(
      item => item?.work_order_workflow_id === rec?.work_order_workflow_id,
    );

    // Update the combinedWorkflowsRef
    combinedWorkflowsRef.current = deletedWFArr;
    setPreviousSelecetedWorkflows(deletedWFArr);
    setPreviousSelecetedWorkflows2(deletedWFArr);

    // Update any other states if necessary
    setWillBeRemovedWorkflows(prev => [...prev, ...removedWorkflowsArr]);
  }, []);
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
  const addNoteToWorkflow2 = (workflowId, note, flag, uuidid) => {
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      workflow => {
        if (workflow.uuid_id === uuidid) {
          return {...workflow, [flag ? 'notes' : 'note']: note};
        }
        return workflow;
      },
    );
    const updater = flag ? setPreviousSelecetedWorkflows : setselectedWorkFlow;
    updater(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        if (workflow.uuid_id === uuidid) {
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
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(workflow =>
      workflow.work_order_workflow_id === workOrderWorkflowId
        ? {...workflow, note: newNotes}
        : workflow,
    );
    setPreviousSelecetedWorkflows(prevWorkflows =>
      prevWorkflows.map(workflow =>
        workflow.work_order_workflow_id === workOrderWorkflowId
          ? {...workflow, note: newNotes}
          : workflow,
      ),
    );
  }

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
      style={WorkFlowModalStyles.checkboxContainer}>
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

  // const selected = ({item: selectedOption}) => {

  //   return (
  //     <View style={styles.mapSelectedworkflows}>
  //       <View style={styles.findByIdView}>
  //         <TouchableOpacity
  //           onPress={() =>
  //             filterWorkflowById(
  //               combinedWorkflowsRef.current,
  //               selectedOption?.workflow_id,
  //             )
  //           }>
  //           <Icon
  //             name={'trash'}
  //             size={increaseIconSize(IconSizes.SMALL, iconSize)}
  //             color={'black'}
  //             style={styles.trashnoblur}
  //           />
  //         </TouchableOpacity>
  //         <Text
  //           key={selectedOption.workflow_name}
  //           style={styles.selectedopts(fontSize)}>
  //           {selectedOption?.workflow_name}
  //         </Text>
  //       </View>
  //       <View style={styles.inputNoteNoblur}>
  //         <TextInput
  //           style={{
  //             marginLeft: 16,
  //             marginRight: 10,
  //             borderRadius: 7,
  //             borderWidth: 0.5,
  //             // height:
  //             //   40 + Math.round(inputHeights[selectedOption.workflow_id2]),
  //             height: Math.max(
  //               40,
  //               // 5 + inputHeights[selectedOption.workflow_id2] || 40,
  //               5 + inputHeights[selectedOption.workflow_id] || 40,
  //             ),
  //             // Adjust height based on content
  //             marginBottom: 5,
  //             paddingHorizontal: 10,
  //             justifyContent: 'center',
  //           }}
  //           multiline={true} // Enable multiline
  //           placeholder={'Input Note'}
  //           placeholderTextColor={Colors.TXTINPT}
  //           value={selectedOption?.note}
  //           onChangeText={e =>
  //             addNoteToWorkflow2(selectedOption?.workflow_id, e, false)
  //           }
  //           onContentSizeChange={e =>
  //             handleContentSizeChange(
  //               selectedOption.workflow_id,
  //               e.nativeEvent.contentSize.width,
  //               e.nativeEvent.contentSize.height,
  //             )
  //           }
  //         />
  //       </View>
  //     </View>
  //   );
  // };

  // const previousSeleceted = ({item}) => {
  //   return (
  //     <View style={styles.mapSelectedworkflows}>
  //       <View style={styles.findByIdView}>
  //         <TouchableOpacity
  //           onPress={() =>
  //             !item?.isAttachContent
  //               ? removeWorkflows(item)
  //               : worningBeforeDeleteWorkflow(item)
  //           }>
  //           <Icon
  //             name={'trash'}
  //             size={increaseIconSize(IconSizes.SMALL, iconSize)}
  //             color={item?.isAttachContent ? '#C5C5C5' : 'black'}
  //             style={styles.trashblur}
  //           />
  //         </TouchableOpacity>
  //         <Text
  //           key={item?.label}
  //           style={[styles.labeltxt(item?.isAttachContent, fontSize)]}>
  //           {item?.label}
  //         </Text>
  //       </View>
  //       <View style={styles.previousSelecetedInputBlur}>
  //         <TextInput
  //           style={{
  //             marginLeft: 16,
  //             marginRight: 10,
  //             borderRadius: 7,
  //             borderWidth: 0.5,
  //             // height:
  //             //   40 + Math.round(inputHeights[item.work_order_workflow_id]),
  //             height: Math.max(
  //               40,
  //               5 + inputHeights[item.work_order_workflow_id] || 40,
  //             ),
  //             // Adjust height based on content
  //             marginBottom: 5,
  //             paddingHorizontal: 10,
  //             justifyContent: 'center',
  //           }}
  //           // maxHeight={50}
  //           multiline={true} // Enable multiline
  //           placeholder={'Input Note'}
  //           placeholderTextColor={Colors.TXTINPT}
  //           value={item?.notes}
  //           // onChangeText={e => addNoteToWorkflow(item?.workflow_id, e, true)}
  //           onChangeText={newNotes =>
  //             updateNotesByWorkflowId(item.work_order_workflow_id, newNotes)
  //           }
  //           onContentSizeChange={e =>
  //             handleContentSizeChange(
  //               item.work_order_workflow_id,
  //               e.nativeEvent.contentSize.width,
  //               e.nativeEvent.contentSize.height,
  //             )
  //           }
  //         />
  //       </View>
  //     </View>
  //   );
  // };

  const renderItem = ({item, drag, isActive}) => {
    if (item?.work_order_workflow_id) {
      return (
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          style={{
            backgroundColor: isActive ? 'gray' : 'white',
            // padding: 20,
          }}
          // key={item.workflow_id}
        >
          <View style={styles.mapSelectedworkflows}>
            <View style={styles.findByIdView}>
              <TouchableOpacity
                onPress={() =>
                  !item?.isAttachContent
                    ? removeWorkflows(item, combinedWorkflowsRef?.current)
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
                  height: Math.max(
                    40,
                    5 + inputHeights[item.work_order_workflow_id] || 40,
                  ),
                  marginBottom: 5,
                  paddingHorizontal: 10,
                  justifyContent: 'center',
                }}
                multiline={true}
                placeholder={'Input Note'}
                placeholderTextColor={Colors.TXTINPT}
                value={item?.note}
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
        </TouchableOpacity>
      );
    } else {
      return (
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          style={{
            backgroundColor: isActive ? 'gray' : 'white',
            // padding: 20,
          }}
          // key={item.workflow_id}
        >
          <View style={styles.mapSelectedworkflows}>
            <View style={styles.findByIdView}>
              <TouchableOpacity
                onPress={
                  () =>
                    filterWorkflowById(
                      selectedWorkflows,
                      item?.workflow_id,
                      item?.uuid_id,
                      combinedWorkflowsRef.current,
                    )
                  // filterWorkflowById(
                  //   combinedWorkflowsRef.current,
                  //   item?.workflow_id,
                  //   item?.uuid_id,
                  // )
                }>
                <Icon
                  name={'trash'}
                  size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  color={'black'}
                  style={styles.trashnoblur}
                />
              </TouchableOpacity>
              <Text
                key={item.workflow_name}
                style={styles.selectedopts(fontSize)}>
                {item?.workflow_name}
              </Text>
            </View>
            <View style={styles.inputNoteNoblur}>
              <TextInput
                style={{
                  marginLeft: 16,
                  marginRight: 10,
                  borderRadius: 7,
                  borderWidth: 0.5,
                  height: Math.max(
                    40,
                    5 + inputHeights[item?.workflow_id] || 40,
                  ),
                  marginBottom: 5,
                  paddingHorizontal: 10,
                  justifyContent: 'center',
                }}
                multiline={true}
                placeholder={'Input Note'}
                placeholderTextColor={Colors.TXTINPT}
                value={item?.note}
                onChangeText={e =>
                  addNoteToWorkflow2(item?.workflow_id, e, false, item?.uuid_id)
                }
                onContentSizeChange={e =>
                  handleContentSizeChange(
                    item?.workflow_id,
                    e.nativeEvent.contentSize.width,
                    e.nativeEvent.contentSize.height,
                  )
                }
              />
            </View>
          </View>
        </TouchableOpacity>
      );
    }
  };

  const onDragEnd = ({data}) => {
    const updatedData = data.map((item, index) => ({
      ...item,
      line_number: index + 1,
    }));
    const newSelectedWorkflows = updatedData.filter(
      item => item.type === 'selected',
    );
    setselectedWorkFlow(newSelectedWorkflows);
    combinedWorkflowsRef.current = updatedData;

    dragOccurredRef.current = true;
    setDummyState(prev => !prev);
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
                <TouchableOpacity onPress={handleButtonClick}>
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
          <View
            style={[NotesStyles.bottomLine, {borderBottomColor: Colors.blue7}]}
          />
          <View>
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
          </View>
          <View pointerEvents={spinnerSave ? 'none' : 'auto'} style={{flex: 1}}>
            {orientation ? (
              <ScrollView>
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
                      combinedWorkflowsRef.current.length > 0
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
                  {combinedWorkflowsRef.current.length > 0 ? (
                    <View style={{padding: 0}} />
                  ) : (
                    <View />
                  )}

                  {specificWorkFlow.length > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        backgroundColor: 'red',
                        bottom:
                          combinedWorkflowsRef.current.length > 0
                            ? (WINDOWHEIGHT * 45) / 500
                            : (WINDOWHEIGHT * 43) / 130,
                        right: 0,
                      }}>
                      {/* {!isArrowDown && (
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
                    )} */}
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
                      <Text style={styles.workflownametxt(fontSize)}>
                        Note:
                      </Text>
                    </View>
                  </View>
                  <View>
                    <View
                      style={{
                        height: (WINDOWHEIGHT * 38) / 100,
                        // backgroundColor: 'red',
                      }}>
                      {/* <ScrollView nestedScrollEnabled={true}>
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
                    </ScrollView> */}
                      <GestureHandlerRootView style={{flex: 1}}>
                        <DraggableFlatList
                          data={combinedWorkflowsRef.current}
                          renderItem={renderItem}
                          keyExtractor={(item, index) =>
                            item.work_order_workflow_id
                              ? item.work_order_workflow_id.toString()
                              : item?.uuid_id.toString()
                          }
                          onDragEnd={onDragEnd}
                          style={{flexGrow: 1}}
                        />
                      </GestureHandlerRootView>
                    </View>
                  </View>
                </View>
                {/* ) : (
              ''
            )} */}
              </ScrollView>
            ) : (
              <ScrollView scrollEnabled={false} nestedScrollEnabled={true}>
                {/* <View
                style={[
                  NotesStyles.bottomLine,
                  {borderBottomColor: Colors.blue7},
                ]}
              /> */}
                {/* <View style={styles.contentView}>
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
              </View> */}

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
                      combinedWorkflowsRef.current.length > 0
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
                  {combinedWorkflowsRef.current.length > 0 ? (
                    <View style={{padding: 10}} />
                  ) : (
                    <View style={{paddingBottom: 30}} />
                  )}

                  {specificWorkFlow.length > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        backgroundColor: 'red',
                        bottom:
                          combinedWorkflowsRef.current.length > 0
                            ? (WINDOWHEIGHT * 45) / 500
                            : (WINDOWHEIGHT * 43) / 130,
                        right: 0,
                      }}>
                      {/* {!isArrowDown && (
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
                    )} */}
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
                      <Text style={styles.workflownametxt(fontSize)}>
                        Note:
                      </Text>
                    </View>
                  </View>
                  <View>
                    <View
                      style={{
                        height: (WINDOWHEIGHT * 38) / 100,
                        // backgroundColor: 'red',
                      }}>
                      <GestureHandlerRootView style={{flex: 1}}>
                        <DraggableFlatList
                          data={combinedWorkflowsRef.current}
                          renderItem={renderItem}
                          keyExtractor={(item, index) =>
                            item.work_order_workflow_id
                              ? item.work_order_workflow_id.toString()
                              : item?.uuid_id.toString()
                          }
                          onDragEnd={onDragEnd}
                          style={{flexGrow: 1}}
                        />
                      </GestureHandlerRootView>
                    </View>
                  </View>
                </View>
                {/* ) : (
                   ''
                 )} */}
              </ScrollView>
            )}
          </View>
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
