import React, {useEffect, useRef} from 'react';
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
  Platform,
  Dimensions,
  KeyboardAvoidingView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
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
  DeleteTransactionforWorkFlowDeleteTag,
  deleteWorkFlowAsync,
  insertWorkflowData,
  workflowApiCall,
  WorkFlowlineAdd,
} from '../../services/WorkFlowService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateReqBodyInTransaction,
} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import DraggableFlatList from 'react-native-draggable-flatlist';
import {
  Varaitions,
  WINDOWHEIGHT,
  action,
  notesTagsTypes,
  referenceType,
} from '../../utils/constants';
import {WorkFlowModalStyles} from './WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../utils/Colors';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import {
  bulkUpdateUsers,
  deleteWorkorderWorkflowBasedOnId,
  deleteWorkorderWorkflowBasedOnIdTag,
  deleteWorkorderWorkflowsData,
} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {
  deleteAttachmentsBasedOnWorkOrderWorkflowId,
  deleteNotesBasedOnWorkOrderWorkflowId,
  deleteWorkOrderStepsBasedOnWorkOrderWorkflowId,
  editNotesByWorkOrderWorkflowIdAtWorkflowLevel,
  fetchBasicWorkflowsInfoByServiceOrderId,
  getAttachmentsCountBasedOnWorkOrderWorkflowId,
  getContentNoteBasedOnWOrderWorkflowId,
  getChoiceResultBasedOnWOrderWorkflowId,
  getNoteCountBasedOnWorkOrderWorkflowId,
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
import DeviceInfo from 'react-native-device-info';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {woFlowResponse} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
} from '../../services/uuidOperations';
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Environment from '../../config/Environment';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';

const AddWorkFlowPage = ({route, navigation, EslintIssues}) => {
  const {
    workflows,
    setworkflows,
    setExpandedSteps,
    expandedSteps,
    setWorkOrderList,
  } = useTabData();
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
  const [newdragarray, setnewdragarray] = React.useState([]);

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
  const [inputHeights, setInputHeights] = React.useState({});
  const [uuidNum, setUuidNum] = React.useState();
  const [trigger, setTrigger] = React.useState(false);
  const [orientation, setOrientation] = React.useState(false);

  const isConnected = useIsConnected();
  const uuid_id = Uuid();
  const handleContentSizeChange = (key, _contentWidth, contentHeight) => {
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
      const basicInfo = await fetchBasicWorkflowsInfoByServiceOrderId(sono);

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
      setOrientation(width > height);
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
    // const now = new Date();
    // const year = now.getFullYear();
    // const month = now.getMonth() + 1;
    // const day = now.getDate();
    // const hours = now.getHours();
    // const minutes = now.getMinutes();
    // const seconds = now.getSeconds();
    // const milliseconds = now.getMilliseconds();
    // let res = await DeviceInfo.getUniqueId();

    // if (Platform.OS === 'ios') {
    //   res = res.replace(/-/g, '');
    // }

    // // UUID format: device id, dd-mm-yy, hr-min-sec-milliseconds
    // const uuid = `${res}${day}${month}${year}${hours}${minutes}${seconds}${milliseconds}`;
    // setUuidNum(uuid);

    // return uuid;

    let id = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      id = id.replace(/-/g, '');
    }

    const now = new Date();
    const parts = [
      now.getDate().toString().padStart(2, '0'),
      (now.getMonth() + 1).toString().padStart(2, '0'),
      now.getFullYear().toString().slice(-2),
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
      now.getSeconds().toString().padStart(2, '0'),
      now.getMilliseconds().toString().padStart(3, '0'),
    ];

    const timestamp = parts.join('');
    let combined = (id + timestamp).replace(/-/g, '');

    // Ensure exactly 32 characters
    if (combined.length > 32) {
      combined = combined.slice(0, 32);
    } else if (combined.length < 32) {
      const randomDigit = Math.floor(Math.random() * 10);
      combined = combined.padEnd(32, `${randomDigit}`);
    }
    return combined;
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
          (equipmentResultValue && equipmentResultValue !== '0');

        return {
          label,
          work_order_workflow_id,
          note,
          workflow_id,
          isAttachContent,
          equipmentResultValue,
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

  const localdbaddWorkFlows = async () => {
    try {
      setIndicatorLoad(true);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM work_Flows WHERE sponsor_id= ? ORDER BY workflow_name ASC',
          [loggedInSponsor],
          (_, results) => {
            const rows = results.rows;
            const data = [];

            for (let i = 0; i < rows.length; i++) {
              data.push(rows.item(i));
            }
            setspecificWorkFlow(data);
            setFilteredWorkflows(data);
          },
          (tx, error) => {
            console.error('Error while fetching workflows:', error);
            return false;
          },
        );
      });
    } catch (error) {
      console.error('Transaction failed:', error);
    } finally {
      setIndicatorLoad(false);
    }
  };

  const DeleteWorkFlows = React.useCallback(async () => {
    if (internetConnection) {
      await deleteWorkFlowAsync(delworkflowId, delworkordWrkflowId, sono);
    }
    const res = await deleteWorkorderWorkflowsData(delworkordWrkflowId);

    if (res) {
      Alert.alert(Strings.DELETESUCCESS);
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

  // const updateLineNumbers = async (combined, updated) => {
  //   console.log(combined, 'combined99t');
  //   console.log(updated, 'updated99t');
  //   combined.forEach(combinedItem => {
  //     const matchingItem = updated.find(
  //       updatedItem =>
  //         updatedItem.work_order_workflow_id ===
  //         combinedItem.work_order_workflow_id ||
  //         updatedItem.work_order_workflow_id === combinedItem.uuid_id,
  //     );
  //     console.log(matchingItem, 'matchingItem99t');
  //     if (matchingItem) {
  //       matchingItem.line_number = combinedItem.line_number;
  //     }
  //   });

  //   if (newdragarray.length > 0) {
  //     const mappedlineArr = newdragarray.map((it, index) => ({
  //       wo_workflow_id: it.work_order_workflow_id,
  //       line_number: index + 1,
  //     }));

  //     const inplineObj = {
  //       wo_workflow_id_and_line_number_array: mappedlineArr,
  //     };

  //     await WorkFlowlineAdd(inplineObj);
  //   }
  // };

  const updateLineNumbers = async (combined, updated) => {
    combined.forEach(combinedItem => {
      const matchingItem = updated.find(
        updatedItem =>
          updatedItem.work_order_workflow_id ===
            combinedItem.work_order_workflow_id ||
          (combinedItem.uuid_id &&
            updatedItem.work_order_workflow_id === combinedItem.uuid_id),
      );

      if (matchingItem) {
        matchingItem.line_number = combinedItem.line_number;
      }
    });
    // Ensure newdragarray exists and is an array
    if (Array.isArray(newdragarray) && newdragarray.length > 0) {
      const mappedlineArr = newdragarray.map((it, index) => ({
        wo_workflow_id: it.work_order_workflow_id,
        line_number: index + 1,
      }));

      const inplineObj = {
        wo_workflow_id_and_line_number_array: mappedlineArr,
      };

      await WorkFlowlineAdd(inplineObj);
    }
  };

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
        workFlowArr.push(workflowObj);
      }),
    );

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
          let initialExpandedSteps = {...expandedSteps};
          updatedWorkflows?.forEach(workflow => {
            workflow?.Workflows_steps?.forEach(step => {
              if (step?.children?.length > 0) {
                initialExpandedSteps[step.workorder_step_id] = true;
              }
            });
          });
          saveUserInLocalStorageAsync(initialExpandedSteps, 'expandedSteps');
          setExpandedSteps(initialExpandedSteps);
          setSelectedOptions([]);
        },
      );
    } else {
      // Offline: Call insertDataOffline
      await insertDataOffline(
        selectedWorkflows,
        sono,
        user,
        Today,
        updatedWorkflows,
      ).then(() => {
        let initialExpandedSteps = {...expandedSteps};
        updatedWorkflows?.forEach(workflow => {
          workflow?.Workflows_steps?.forEach(step => {
            if (step?.children?.length > 0) {
              initialExpandedSteps[step.workorder_step_id] = true;
            }
          });
        });
        saveUserInLocalStorageAsync(initialExpandedSteps, 'expandedSteps');
        setExpandedSteps(initialExpandedSteps);
        setSelectedOptions([]);
      });
    }

    updateLineNumbers(combinedWorkflowsRef.current, updatedWorkflows);

    setworkflows(updatedWorkflows);
  };

  const insertData = async (
    selOptions,
    wono,
    _user,
    _Today,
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
          Environment.ninePackUrl +
          '/workorder_workflow/addWorkflowSumamryUuid';
        let request_body = {
          device_local_db_id: 2,
          device_id: 12,
          action: 'post',
          uuid: await generateUuid(),
          reference_type: notesTagsTypes.work_order_work_flow,
          data: {
            workorder_id: wono,
            workflows: [],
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
            note: data?.note === undefined ? '' : data?.note,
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
          await UpdateReqBodyInTransaction(
            transId[0].transaction_id,
            JSON.stringify(request_body),
          );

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
                        let initialExpandedSteps = {...expandedSteps};

                        updatedWorkflows?.forEach(workflow => {
                          workflow?.Workflows_steps?.forEach(step => {
                            if (step?.children?.length > 0) {
                              initialExpandedSteps[
                                step?.workorder_step_id
                              ] = true;
                            }
                          });
                        });
                        updatedWorkflows.push(addedWorkflow[0]);

                        setExpandedSteps(initialExpandedSteps);
                      }
                    } catch (err) {}
                  }),
                );
                resolve(result);
              } catch (err) {
                reject(err);
              }
            }
          } else {
            try {
              const loggedInSponsor = await getUserFromStorageAsync(
                Strings.SPONSOR,
              );
              const result = await addWorkflowSummaryFromUuid(
                request_body,
                {id: techcode, sponsor: loggedInSponsor},
                sono,
                selOptions,
                isConnected,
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
                  } catch (err) {}
                }),
              );
            } catch (err) {
              reject(err);
            }
          }
        }

        setSpinnerSave(false);
        navigation.goBack();
        resolve('All operations completed successfully.');
      } catch (error) {
        reject(error); // Reject on any other error
      }
    });
  };

  const insertDataOffline = async (
    selOptions,
    wono,
    _user,
    _Today,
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
          Environment.ninePackUrl +
          '/workorder_workflow/addWorkflowSumamryUuid';
        for (const data of selOptions) {
          let request_body = {
            device_local_db_id: 2,
            device_id: referenceType?.device_id,
            action: action?.POST,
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
          let transData;

          // console.log(JSON.parse(request_body),'request_body')
          transData = await insertTransactionFun(
            'work_order_workflow',
            'Add',
            0,
            false,
            data?.uuid_id,
            requestUrl,
            JSON.stringify(request_body),
            isConnected,
          );
          request_body = {
            ...request_body,
            transaction_id: transData.transaction_id,
          };
          await addTransactionInUUID(request_body, data?.uuid_id);

          // const transId = await getTransactionIdFun(data?.uuid_id);
          // request_body.device_local_db_id = transId[0].transaction_id;
          // await UpdateTransactionIdInUUID(
          //   transId[0].transaction_id,
          //   data?.uuid_id,
          // );

          // await UpdateReqBodyInTransaction(transId[0].transaction_id,JSON.stringify(request_body));

          try {
            const result = await addWorkflowSummaryFromUuid(
              request_body,
              {id: techcode, sponsor: 1},
              sono,
              selOptions,
              data?.uuid_id,
              isConnected,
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
                } catch (err) {}
              }),
            );
          } catch (err) {
            reject(err);
          }
        }
        setSpinnerSave(false);
        navigation.goBack();
        resolve('All operations completed successfully.');
      } catch (error) {
        reject(error);
      }
    });
  };

  // const insertDataOffline = async (
  //   selOptions,
  //   wono,
  //   _user,
  //   _Today,
  //   updatedWorkflows,
  // ) => {
  //   try {
  //     const techcode = await getUserFromStorageAsync(Strings.EMPID);
  //     console.log('Tech code fetched:', techcode);

  //     const filteredLines = combinedWorkflowsRef.current
  //       .filter(item => item.work_order_workflow_id && item.line_number)
  //       .map(item => ({
  //         work_order_workflow_id: item.work_order_workflow_id,
  //         line_number: item.line_number,
  //       }));

  //     console.log('Filtered line items:', filteredLines);
  //     Alert.alert('Debug Info', 'Filtered workflow lines prepared');

  //     await  bulkUpdateUsers(filteredLines);
  //     console.log('bulkUpdateUsers called');
  //     Alert.alert('Debug Info', 'bulkUpdateUsers executed');

  //     const requestUrl =
  //       Environment.ninePackUrl + '/workorder_workflow/addWorkflowSumamryUuid';
  //     console.log('Request URL:', requestUrl);

  //     for (const data of selOptions) {
  //       console.log('Processing workflow:', data?.workflow_name);
  //       const uuid = await generateUuid();

  //       let request_body = {
  //         device_local_db_id: 2,
  //         device_id: referenceType?.device_id,
  //         action: action?.POST,
  //         uuid: uuid,
  //         reference_type: referenceType?.WORK_FLOW,
  //         data: {
  //           workorder_id: wono,
  //           workflows: [],
  //           line_numbers: [],
  //         },
  //       };

  //       for (const lines of filteredLines) {
  //         request_body.data.line_numbers.push({
  //           work_order_workflow_id: lines.work_order_workflow_id,
  //           line_number: lines?.line_number,
  //         });
  //       }

  //       request_body.data.workflows.push({
  //         workflow_id: data?.workflow_id,
  //         label: data?.workflow_name,
  //         note: data?.note,
  //         line_number: data?.line_number,
  //       });

  //       console.log('Prepared request body:', request_body);
  //       Alert.alert('Debug Info', `Request body ready for ${data?.workflow_name}`);

  //       await addTransactionInUUID(request_body, data?.uuid_id);
  //       console.log('Transaction added in UUID');

  //       await insertTransactionFun(
  //         'work_order_workflow',
  //         'Add',
  //         0,
  //         false,
  //         data?.uuid_id,
  //         requestUrl,
  //         JSON.stringify(request_body),
  //         isConnected,
  //       );
  //       console.log('Transaction inserted');

  //       const transId = await getTransactionIdFun(data?.uuid_id);
  //       console.log('Transaction ID fetched:', transId);

  //       request_body.device_local_db_id = transId[0].transaction_id;

  //       await UpdateTransactionIdInUUID(transId[0].transaction_id, data?.uuid_id);
  //       console.log('Transaction ID updated in UUID');

  //       await UpdateReqBodyInTransaction(
  //         transId[0].transaction_id,
  //         JSON.stringify(request_body)
  //       );
  //       console.log('Request body updated in transaction');

  //       try {
  //           const loggedInSponsor = await getUserFromStorageAsync(
  //                 Strings.SPONSOR,
  //               );
  //               console.log(loggedInSponsor, 'loggedInSponsor999t');
  //         const result = await addWorkflowSummaryFromUuid(
  //           request_body,
  //           { id: techcode, sponsor: loggedInSponsor },
  //           sono,
  //           selOptions,
  //           data?.uuid_id,
  //         );
  //         console.log('Workflow summary response received:', result);
  //         Alert.alert('Success', `Workflow summary saved: ${data?.workflow_name}`);

  //         await Promise.all(
  //           result?.workflowData.map(async workflowData => {
  //             try {
  //               const addedWorkflow = await woFlowResponse(
  //                 sono,
  //                 workflowData?.work_order_workflow_id,
  //               );
  //               console.log('Workflow response for added item:', addedWorkflow);

  //               if (addedWorkflow?.length > 0) {
  //                 updatedWorkflows.push(addedWorkflow[0]);
  //               }
  //             } catch (err) {
  //               console.error('Error fetching added workflow data:', err);
  //             }
  //           }),
  //         );
  //       } catch (err) {
  //         console.error('Error in addWorkflowSummaryFromUuid:', err);
  //         Alert.alert('Error', `Workflow submission failed: ${data?.workflow_name}`);
  //         throw err;
  //       }
  //     }

  //     setSpinnerSave(false);
  //     navigation.goBack();
  //     console.log('All workflows processed and UI updated');
  //     Alert.alert('Success', 'All operations completed successfully.');
  //     return 'All operations completed successfully.';
  //   } catch (error) {
  //     console.error('insertDataOffline error:', error);
  //     Alert.alert('Error', `Failed to save offline workflows: ${error.message}`);
  //     throw error;
  //   }
  // };

  const forEachRemoveWorkflows = React.useCallback(
    async (rec, uuidNo) => {
      try {
        const {
          workflow_id: rawWorkflowId,
          work_order_workflow_id: rawWorkOrderWorkflowId,
          equipmentResultValue,
        } = rec || {};

        if (!rawWorkflowId || !rawWorkOrderWorkflowId) {
          return;
        }

        const workflow_id = Math.trunc(rawWorkflowId);
        const work_order_workflow_id = Math.trunc(rawWorkOrderWorkflowId);

        deleteWorkFlowAsync(
          workflow_id,
          work_order_workflow_id,
          sono,
          uuidNo,
          isConnected,
        );

        await DeleteOfflineCreatedWorkflow(
          workflow_id,
          sono,
          work_order_workflow_id,
        );

        await DeleteTransactionforWorkFlowDeleteTag(work_order_workflow_id);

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
          deleteWorkorderWorkflowBasedOnId(
            work_order_workflow_id,
            equipmentResultValue,
            setWorkOrderList,
          ),

          deleteWorkorderWorkflowBasedOnIdTag(work_order_workflow_id),
        ]).catch(_error => {});
      } catch (error) {
        // Optionally handle/log the error here
      }
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
    setSpinnerSave(true);
    const dragOccurred = dragOccurredRef.current;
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
      await PostWorkFlows();
    }
    dragOccurredRef.current = false;
    return;
  };

  const performActionIfRecordsFound = () => {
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
          /* empty */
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

    combinedWorkflowsRef.current.push(option);

    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
      }),
    );
    setselectedWorkFlow(prevSelectedWorkflows => [
      ...prevSelectedWorkflows,
      option,
    ]);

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

  function filterWorkflowById(workflowList, _targetId, uuid_id, combinedList) {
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
        line_number: index + 1,
      }));

    // Find the removed workflows
    const removedWorkflowsArr = combined.filter(
      item => item?.work_order_workflow_id === rec?.work_order_workflow_id,
    );

    // Update the combinedWorkflowsRef
    combinedWorkflowsRef.current = deletedWFArr;
    setPreviousSelecetedWorkflows(deletedWFArr);
    setPreviousSelecetedWorkflows2(deletedWFArr);

    // Update any other states if necessary
    setWillBeRemovedWorkflows(prev => [...prev, ...removedWorkflowsArr]);
  }, []);
  const addNoteToWorkflow2 = (_workflowId, note, flag, uuidid) => {
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
        ...(workflow.uuid_id === uuidid && {[flag ? 'notes' : 'note']: note}),
      }),
    );
    const updater = flag ? setPreviousSelecetedWorkflows : setselectedWorkFlow;
    updater(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        if (workflow.uuid_id === uuidid) {
          return {
            ...workflow,
            [flag ? 'notes' : 'note']: note,
          };
        }
        return workflow;
      });
    });
    editNotesByWorkOrderWorkflowIdAtWorkflowLevel(_workflowId, note, sono);
    updateWorkflowNote(sono, _workflowId, note);
  };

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
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
        ...(workflow.work_order_workflow_id === workOrderWorkflowId && {
          note: newNotes,
        }),
      }),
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

  const renderItem = ({item, drag, isActive}) => {
    if (item?.work_order_workflow_id) {
      return (
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          style={{
            backgroundColor: isActive ? 'gray' : 'white',
          }}>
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
                  paddingTop: 10,
                  justifyContent: 'center',
                }}
                multiline={true}
                placeholder={item?.note ? item?.note : 'Input Note'}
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
          }}>
          <View style={styles.mapSelectedworkflows}>
            <View style={styles.findByIdView}>
              <TouchableOpacity
                onPress={() =>
                  filterWorkflowById(
                    selectedWorkflows,
                    item?.workflow_id,
                    item?.uuid_id,
                    combinedWorkflowsRef.current,
                  )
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
                placeholder={item?.note ? item?.note : 'Input Note'}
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
    setnewdragarray(updatedData);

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
              <View style={{width: 25, marginRight: 3}}>
                {specificWorkFlow?.length > 0 && (
                  <TouchableOpacity onPress={handleButtonClick}>
                    <Icon
                      name={'save'}
                      size={increaseIconSize(IconSizes.ICONFIGMA, iconSize)}
                      color={'black'}
                    />
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={{width: 28}}>
                <WorkflowSaveLoader />
              </View>
            )}
          </View>
          <View
            style={[NotesStyles.bottomLine, {borderBottomColor: Colors.blue7}]}
          />
          {specificWorkFlow?.length > 0 && (
            <View>
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>

              <View style={styles.searchView}>
                <View style={styles.workflowsearch}>
                  <Icon
                    name={'search'}
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    style={styles.searchIcon}
                  />
                  <TextInput
                    style={WorkFlowModalStyles.searchInput}
                    value={searchQuery}
                    onChangeText={handleSearchQueryChange}
                    placeholder={Strings.ENTERSEARCH}
                    placeholderTextColor={Colors.black3}
                  />
                </View>
              </View>
            </View>
          )}
          <View pointerEvents={spinnerSave ? 'none' : 'auto'} style={{flex: 1}}>
            <KeyboardAwareScrollView
              extraScrollHeight={100} // Adjust scroll height
              enableOnAndroid={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{flexGrow: 1}}>
              {orientation ? (
                <ScrollView>
                  <View
                    style={{
                      height:
                        combinedWorkflowsRef.current.length > 0
                          ? (WINDOWHEIGHT * 37) / 100
                          : WINDOWHEIGHT,
                      position: 'relative',
                    }}>
                    {specificWorkFlow.length > 0 ? (
                      <FlatList
                        ref={scrollViewRef}
                        data={filteredWorkflows}
                        renderItem={renderWoAddItem}
                        keyExtractor={item => item?.workflow_id?.toString()}
                        onEndReached={handleEndReached}
                        onEndReachedThreshold={0}
                        onScroll={handleScroll}
                        nestedScrollEnabled={true}
                      />
                    ) : (
                      <Text style={{textAlign: 'center', padding: 20}}>
                        {Strings.NOWORKFLOW}
                      </Text>
                    )}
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
                        }}></View>
                    )}
                  </View>

                  {/* Display added workflows */}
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
                        }}>
                        <GestureHandlerRootView style={{flex: 1}}>
                          <DraggableFlatList
                            data={combinedWorkflowsRef.current}
                            renderItem={renderItem}
                            keyExtractor={(item, _index) =>
                              item.work_order_workflow_id
                                ? item.work_order_workflow_id.toString()
                                : item?.uuid_id.toString()
                            }
                            onDragEnd={onDragEnd}
                            style={{flexGrow: 1}}
                            keyboardShouldPersistTaps="handled"
                          />
                        </GestureHandlerRootView>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              ) : (
                <ScrollView scrollEnabled={false} nestedScrollEnabled={true}>
                  <View
                    style={{
                      height:
                        combinedWorkflowsRef.current.length > 0
                          ? (WINDOWHEIGHT * 37) / 100
                          : WINDOWHEIGHT,
                      position: 'relative',
                    }}>
                    {specificWorkFlow.length > 0 ? (
                      <FlatList
                        ref={scrollViewRef}
                        data={filteredWorkflows}
                        renderItem={renderWoAddItem}
                        keyExtractor={item => item?.workflow_id?.toString()}
                        onEndReached={handleEndReached}
                        onEndReachedThreshold={0}
                        onScroll={handleScroll}
                        nestedScrollEnabled={true}
                      />
                    ) : (
                      <Text style={{textAlign: 'center', padding: 20}}>
                        {Strings.NOWORKFLOW}
                      </Text>
                    )}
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
                        }}></View>
                    )}
                  </View>

                  {/* Display added workflows */}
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
                          paddingBottom: 12,
                        }}>
                        <GestureHandlerRootView style={{flex: 1}}>
                          <DraggableFlatList
                            data={combinedWorkflowsRef.current}
                            renderItem={renderItem}
                            keyExtractor={(item, _index) =>
                              item.work_order_workflow_id
                                ? item.work_order_workflow_id.toString()
                                : item?.uuid_id.toString()
                            }
                            onDragEnd={onDragEnd}
                            style={{flexGrow: 1}}
                            keyboardShouldPersistTaps="always"
                          />
                        </GestureHandlerRootView>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              )}
            </KeyboardAwareScrollView>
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
          setSpinnerSave(false);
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
  addedDisplaySub: {backgroundColor: 'white'},
  addedDisplywf: {height: '65%', backgroundColor: 'white'},
  labeltxt: (isAttachContent, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: isAttachContent ? '#C5C5C5' : Colors.Icon_black,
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
  },
  optionworkflowName: fontSize => ({
    width: (WINDOWHEIGHT * 41.5) / 100,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginTop: 1,
  }),
  addIconView: {paddingLeft: 15, paddingRight: 3},
  searchView: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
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
  }),
  addworkflowView: {
    marginTop: 1,

    justifyContent: 'center',
    alignItems: 'center',
  },
  subView: {flexDirection: 'row', justifyContent: 'space-between', padding: 5},
  mainView: {flex: 1, backgroundColor: Colors.white},
  workflowsearch: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    height: 40,
    borderRadius: 5,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: Colors.gray4,
    width: '98%',
    alignItems: 'center',
  },
  searchIcon: {
    marginTop: -3,
    color: Colors.black3,
  },
});
