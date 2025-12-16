import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  TextInput,
  StyleSheet,
  FlatList,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Modal,
} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  SearchDimensions,
} from '../../utils/Values';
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
  checkForExistedTransaction,
  getTransactionIdFun,
  insertTransactionFun,
  UpdateReqBodyInTransaction,
  UpdateReqBodyInTransactionBasedOnClientId,
} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import DraggableFlatList from 'react-native-draggable-flatlist';
import {
  WINDOWHEIGHT,
  action,
  notesTagsTypes,
  referenceType,
} from '../../utils/constants';
import { WorkFlowModalStyles } from './WorkFlowModals/WorkFlowModalStyles';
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
  getStepCompleteBasedOnWOrderWorkflowId,
  getMemoryBoardBasedOnWorkOrderWorkflowId,
  getTagBasedOnWorkOrderWorkflowId,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import WorningCancelDeleteModal from './WorkFlowModals/WorningCancelDeleteModal';
import WorningNotSelectedModal from './WorkFlowModals/WorningNotSelectedModal';
import WorkflowSaveLoader from './WorkFlowModals/WorkflowSaveLoader';
import { useFontSize } from '../../components/FontSizeContext';
import WorkflowIsOnWorkOrderModal from './WorkFlowModals/WorkflowIsOnWorkOrderModal';
import AddWorkFlowPageSkeleton from './Skeletons/AddWorkFlowPageSkeleton';
import NotesStyles from '../notes/notesStyles';
import {generateUuidGlobal } from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import DeviceInfo from 'react-native-device-info';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { woFlowResponse } from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
} from '../../services/uuidOperations';
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import Environment from '../../config/Environment';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Search from '../workorder/search/Search';
import { useWorkflowContext } from './WorkflowContext';
import { MathTruncHandler } from '../../components/MathTruncHandler';

import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { disableBackButton, enableBackButton } from '../../utils/BackButtonHandler';
import { WorkflowsTestIds } from '../../utils/AutomationTestId';
import CustomIcon from '../../components/atoms/CustomIcon';
import CommonSyncIcon from '../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../components/organisms/DataSyncModal';
const AddWorkFlowPage = ({ route, navigation, EslintIssues }) => {
  const {
    workflows,
    setworkflows,
    setExpandedSteps,
    expandedSteps,
    setWorkOrderList,
  } = useTabData();
  const {fontSize, iconSize} = useFontSize();
  
  const {sono} = route?.params;
  const [specificWorkFlow, setspecificWorkFlow] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredWorkflows, setFilteredWorkflows] = useState([]);
  const [internetConnection, setinternetConnection] = useState(false);
  const [selectedWorkflows, setselectedWorkFlow] = useState([]);
  const [delworkflowId, setdelWorkflowId] = useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = useState('');
  const [deleteobj, setdeleteobj] = useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] = useState(false);
  const [previousSelecetedWorkflows, setPreviousSelecetedWorkflows] = useState([]);
  const [newdragarray, setnewdragarray] = useState([]);
  const [willBeRemovedWorkflows, setWillBeRemovedWorkflows] = useState([]);
  const [allSelectedWorkflows, setAllSelectedWorkflows] = useState([]);
  const [isModalVisible, setModalVisible] = useState(false);
  const [isModalVisible2, setModalVisible2] = useState(false);
  const [workflowIsOnWorkOrderModalVisible, setWorkflowIsOnWorkOrderModalVisible] = useState(false);
  const [optinalSelected, setOptinalSelected] = useState(null);
  const [isAddedExist, setisAddedExist] = useState(false);
  const [optDelete, setOptDelete] = useState(null);
  const [spinnerSave, setSpinnerSave] = useState(false);
  const [indicatorLoad, setIndicatorLoad] = useState(false);
  const [trigger, setTrigger] = useState(false);
  const [preNotesEdit, setPreNotesEdit] = useState({});
  const [isArrowDown, setIsArrowDown] = useState(false);
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const combinedWorkflowsRef = useRef([]);
  const dragOccurredRef = useRef(false);

  const isConnected = useIsConnected();
  const {handleScrollVerticalPostion} = useWorkflowContext();
  

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  useEffect(() => {
    setIndicatorLoad(true);
    const fetchData = async () => {
      const basicInfo = await fetchBasicWorkflowsInfoByServiceOrderId(sono);

      const prev = await getNotesAndAttachmentsInfo(basicInfo);

      setPreviousSelecetedWorkflows(prev);
      combinedWorkflowsRef.current = [...combinedWorkflowsRef.current, ...prev];
      
    };

    fetchData();
    setIndicatorLoad(false);
  }, [sono]);


  useEffect(() => {
    if (trigger) {
      generateUuid();
    }
    setTrigger(false);
  }, [trigger]);

  const generateUuid = async () => {

    let id = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      id = id.replace(/-/g, '');
    }

    const now = new Date();
    const parts = [
      now.getMilliseconds().toString().padStart(3, '0'),
      now.getSeconds().toString().padStart(2, '0'),
      now.getDate().toString().padStart(2, '0'),
      (now.getMonth() + 1).toString().padStart(2, '0'),
      now.getFullYear().toString().slice(-2),
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
    ];

    const timestamp = parts.join('');
    let combined = (timestamp + id).replace(/-/g, '');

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
        const { label, work_order_workflow_id, note, workflow_id } = item;
        const [
          notesCount,
          attachmentsCount,
          contentNoteValue,
          choiceResultValue,
          equipmentResultValue,
          stepCompleteValue,
          memoryBoardValue,
          tagValue,
        ] = await Promise.all([
          getNoteCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getAttachmentsCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getContentNoteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getChoiceResultBasedOnWOrderWorkflowId(work_order_workflow_id),
          getWorkflowEquipmentsOnWorkorderWorkflowId(work_order_workflow_id),
          getStepCompleteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getMemoryBoardBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getTagBasedOnWorkOrderWorkflowId(work_order_workflow_id),
        ]);
        const isAttachContent =
          notesCount > 0 ||
          attachmentsCount > 0 ||
          contentNoteValue ||
          choiceResultValue ||
          stepCompleteValue ||
          memoryBoardValue > 0 ||
          tagValue > 0 ||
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

  useEffect(() => {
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


  const localdbaddWorkFlows = async () => {
    try {
      setIndicatorLoad(true);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM work_Flows WHERE sponsor_id= ? ORDER BY workflow_name COLLATE NOCASE ASC',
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
            return false;
          },
        );
      });
    } catch (error) {
    } finally {
      setIndicatorLoad(false);
    }
  };

  const DeleteWorkFlows = useCallback(async () => {
    if (internetConnection) {
      await deleteWorkFlowAsync(delworkflowId, delworkordWrkflowId, sono);
    }
    const res = await deleteWorkorderWorkflowsData(delworkordWrkflowId);

    if (res) {
      Alert.alert(Strings.DELETESUCCESS);
      SetDeleteWorkFlowModalVisible(false);
    }
  }, [delworkflowId, delworkordWrkflowId, internetConnection, sono]);

  const getSpecificWorkFlows = useCallback(async () => {
    setIndicatorLoad(true);
    const res = await localdbaddWorkFlows();
    const filteredSet = new Set(res.data.workflow);
    setspecificWorkFlow(Array.from(filteredSet));
    setFilteredWorkflows(Array.from(filteredSet));
    setIndicatorLoad(false);
  }, []);

  useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);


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
        wo_workflow_id: parseInt(it.work_order_workflow_id),
        line_number: index + 1,
      }));

      const inplineObj = {
        wo_workflow_id_and_line_number_array: mappedlineArr,
      };
// 
      const uuid = await generateUuidGlobal();
      await WorkFlowlineAdd(inplineObj, uuid);
    }
  };

  const handleScrollStorage = async position => {
    const savedState = await getUserFromStorageAsync(
      'WORKFLOW_SCROLL_POSITIONS',
    );
    let handleHeaderData;

    if (savedState) {
      if (Object.hasOwn(savedState, sono)) {
        handleHeaderData = {
          ...savedState,
          [sono]: {
            ...savedState?.[sono],
            scrollPostion: position,
          },
        };
      } else {
        handleHeaderData = {
          ...savedState,
          [sono]: {
            scrollPostion: position,
          },
        };
      }
    } else {
      handleHeaderData = { [sono]: { scrollPostion: position } };
    }
    await saveUserInLocalStorageAsync(
      handleHeaderData,
      'WORKFLOW_SCROLL_POSITIONS',
    );
    handleScrollVerticalPostion(position);
  };

  const PostWorkFlows = async () => {
    await handleScrollStorage(0);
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
        async () => {
          let initialExpandedSteps = { ...expandedSteps };
          updatedWorkflows?.forEach(workflow => {
            workflow?.Workflows_steps?.forEach(step => {
              if (step?.children?.length > 0) {
                initialExpandedSteps[step.workorder_step_id] = true;
              }
            });
          });
          await saveUserInLocalStorageAsync(
            initialExpandedSteps,
            'expandedSteps',
          );
          setExpandedSteps(initialExpandedSteps);
          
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
      ).then(async () => {
        let initialExpandedSteps = { ...expandedSteps };
        updatedWorkflows?.forEach(workflow => {
          workflow?.Workflows_steps?.forEach(step => {
            if (step?.children?.length > 0) {
              initialExpandedSteps[step.workorder_step_id] = true;
            }
          });
        });
        await saveUserInLocalStorageAsync(
          initialExpandedSteps,
          'expandedSteps',
        );
        setExpandedSteps(initialExpandedSteps);
        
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
          uuid: await generateUuidGlobal(),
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
            workflow: data?.workflow_id,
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
            request_body,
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
                        updatedWorkflows.push(addedWorkflow[0]);
                      }
                    } catch (err) {
                      console.log(err, 'oriorut');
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
              const loggedInSponsor = await getUserFromStorageAsync(
                Strings.SPONSOR,
              );
              const result = await addWorkflowSummaryFromUuid(
                request_body,
                { id: techcode, sponsor: loggedInSponsor },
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
                  } catch (err) { }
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
    try{
    const techcode = await getUserFromStorageAsync(Strings.EMPID);
    const filteredLines = combinedWorkflowsRef.current
      .filter(item => (item.work_order_workflow_id || item?.uuid_id) && item.line_number)
      .map(item => ({
        work_order_workflow_id: item?.work_order_workflow_id || item?.uuid_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);

    for (let i = 0; i < combinedWorkflowsRef.current?.length; i++) {
      const wflowId =
        combinedWorkflowsRef.current[i]?.work_order_workflow_id ||
        combinedWorkflowsRef.current[i]?.uuid_id;

      const transaction = await checkForExistedTransaction(wflowId);
      if (transaction !== null) {
        const transaction_data = {
          ...transaction,
          data: {
            ...transaction?.data,
            line_numbers: transaction?.data?.line_numbers
              ?.filter(item => item?.work_order_workflow_id === wflowId)
              ?.map(item => ({
                ...item,
                line_number: combinedWorkflowsRef.current[i]?.line_number,
              })),
            workflows: transaction?.data?.workflows?.map((wf, idx) => {
              if (idx === 0) {
                return {
                  ...wf,
                  line_number: combinedWorkflowsRef.current[i]?.line_number,
                };
              }
              return wf; // keep other workflows unchanged
            }),
          },
        };

        await UpdateReqBodyInTransactionBasedOnClientId(wflowId,JSON.stringify(transaction_data));
      }else{
        // empty
      }
    }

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
            uuid: await generateUuidGlobal(), // or use data?.uuid_id if needed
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
            workflow: data?.workflow_id,
            label: data?.workflow_name,
            note: data?.note,
            line_number: data?.line_number,
          };
          request_body.data.workflows.push(workflow_object);
          let transData;

          transData = await insertTransactionFun(
            'work_order_workflow',
            'Add',
            0,
            false,
            data?.uuid_id,
            requestUrl,
            request_body,
            isConnected,
          );
          request_body = {
            ...request_body,
            transaction_id: transData.transaction_id,
          };
          await addTransactionInUUID(request_body, data?.uuid_id);
          
          try {
            const result = await addWorkflowSummaryFromUuid(
              request_body,
              { id: techcode, sponsor: 1 },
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
                } catch (err) { }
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
  }catch(err){
  }
  };

  const forEachRemoveWorkflows = useCallback(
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

        const workflow_id = MathTruncHandler(rawWorkflowId);
        const work_order_workflow_id = MathTruncHandler(rawWorkOrderWorkflowId);

        await deleteWorkFlowAsync(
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
            sono,
          ),

          deleteWorkorderWorkflowBasedOnIdTag(work_order_workflow_id),
        ]).catch(_error => { });
      } catch (error) {
        // Optionally handle/log the error here
      }
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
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
      setSpinnerSave(true);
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
          } catch (error) { }
        } else {
          /* empty */
        }
      });
    }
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
      uuid_id: await generateUuidGlobal(),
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

    
  }
  const takeAction = useCallback(
    action => {
      if (action === 'DELETE') {
        removeWorkflows(optDelete, combinedWorkflowsRef.current);
      }
      setModalVisible(false);
    },
    [optDelete, removeWorkflows],
  );

  const worningBeforeDeleteWorkflow = useCallback(opt => {
    setOptDelete(opt);
    setModalVisible(true);
  }, []);

  const removeWorkflows = useCallback((rec, combined) => {
    // Filter out the workflow to be removed
    const deletedWFArr = combined
      .filter(
        item =>
          MathTruncHandler(item?.work_order_workflow_id) !==
          MathTruncHandler(rec?.work_order_workflow_id),
      )
      .map((item, index) => ({
        ...item,
        line_number: index + 1,
      }));
    // Find the removed workflows
    const removedWorkflowsArr = combinedWorkflowsRef.current.filter(
      item =>
        MathTruncHandler(item?.work_order_workflow_id) ===
        MathTruncHandler(rec?.work_order_workflow_id),
    );

    // Update the combinedWorkflowsRef
    combinedWorkflowsRef.current = deletedWFArr;
    setPreviousSelecetedWorkflows(deletedWFArr);
    

    // Update any other states if necessary
    setWillBeRemovedWorkflows(prev => [...prev, ...removedWorkflowsArr]);
  }, []);
  const addNoteToWorkflow2 = (_workflowId, note, flag, uuidid) => {
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
        ...(workflow.uuid_id === uuidid && {
          [flag ? 'notes' : 'note']: note,
        }),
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
        ...(MathTruncHandler(workflow.work_order_workflow_id) ===
          MathTruncHandler(workOrderWorkflowId) && {
          note: newNotes,
        }),
      }),
    );

    setPreviousSelecetedWorkflows(prevWorkflows =>
      prevWorkflows.map(workflow =>
        MathTruncHandler(workflow.work_order_workflow_id) ===
          MathTruncHandler(workOrderWorkflowId)
          ? { ...workflow, note: newNotes }
          : workflow,
      ),
    );
  }

  const renderWoAddItem = ({ item }) => (
    <TouchableOpacity
      onPress={async () => {
        if (existById(item?.workflow_id)) {
          setOptinalSelected(item);
          setWorkflowIsOnWorkOrderModalVisible(
            !workflowIsOnWorkOrderModalVisible,
          );
          setTrigger(!trigger);
        } else {
          handleOptionSelect(item);
          setTrigger(!trigger);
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
        <Text style={styles.optionworkflowName(fontSize)}>
          {item?.workflow_name}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderItem = ({ item, drag, isActive }) => {
  const hasWorkOrderId = !!item?.work_order_workflow_id;
  const isAttached = item?.isAttachContent;

  const onDelete = () => {
    if (hasWorkOrderId) {
      return !isAttached
        ? removeWorkflows(item, combinedWorkflowsRef?.current)
        : worningBeforeDeleteWorkflow(item);
    } else {
      return filterWorkflowById(
        selectedWorkflows,
        item?.workflow_id,
        item?.uuid_id,
        combinedWorkflowsRef.current
      );
    }
  };

  const onNoteChange = newNote => {
    if (hasWorkOrderId) {
      updateNotesByWorkflowId(item.work_order_workflow_id, newNote);
    } else {
      addNoteToWorkflow2(item?.workflow_id, newNote, false, item?.uuid_id);
    }
  };

  const labelText = hasWorkOrderId ? item?.label : item?.workflow_name;
  const iconColor = hasWorkOrderId ? (isAttached ? '#C5C5C5' : 'black') : 'black';
  const trashIconStyle = hasWorkOrderId ? styles.trashblur : styles.trashnoblur;
  const labelStyle = hasWorkOrderId
    ? styles.labeltxt(isAttached, fontSize)
    : styles.selectedopts(fontSize);
  const inputNoteStyle = hasWorkOrderId
    ? styles.previousSelecetedInputBlur
    : styles.inputNoteNoblur;

  return (
    <TouchableOpacity
      onLongPress={drag}
      disabled={isActive}
      style={{ backgroundColor: isActive ? 'gray' : 'white' }}
    >
      <View style={styles.mapSelectedworkflows}>
        <View style={styles.findByIdView}>
          <TouchableOpacity onPress={onDelete}>
            <Icon
              name="trash"
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              color={iconColor}
              style={trashIconStyle}
            />
          </TouchableOpacity>
          <View>
          <Text key={labelText} style={labelStyle}>
            {labelText}
          </Text>
          </View>
        </View>
        <View style={inputNoteStyle}>
          <TextInput
            style={{
              marginLeft: 16,
              marginRight: 10,
              borderRadius: 7,
              borderWidth: 0.5,
              // height: Math.max(
              //   40,
              //   5 + inputHeights[item?.workflow_id] || 40,
              // ),
              padding: 10,
              justifyContent: 'center',
              // marginBottom: hasWorkOrderId ? 5 : 0,
              color: hasWorkOrderId ? Colors.black : undefined,
            }}
            multiline={true}
            placeholder={item?.note ? item?.note : 'Input Note'}
            placeholderTextColor={!hasWorkOrderId ? Colors.TXTINPT : undefined}
            value={item?.note}
            onChangeText={onNoteChange}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};


  const onDragEnd = ({ data }) => {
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
    
  };

  const existById = workflowId => {
    return allSelectedWorkflows.some(
      workflow => workflow.workflow_id === workflowId,
    );
  };
  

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
 const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
  return (
    <View style={styles.mainView}>
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS === "ios" ? 'padding' : "height"}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      {!indicatorLoad ? (
        <View style={{ flex: 1, }}>
              <View style={styles.subView}>
                {/* LEFT ICONS */}
                <View style={styles.leftIcons}>
                  <TouchableOpacity
                    testID={WorkflowsTestIds.addWorkflowsBackButton}
                    disabled={spinnerSave}
                    onPress={() => {
                      if (spinnerSave) {
                        disableBackButton(navigation);
                      } else {
                        enableBackButton(navigation);
                        navigation.goBack();
                      }
                    }}
                  >
                    <View style={{ opacity: spinnerSave ? 0.2 : 1 }}>
                      <ArrowIcon width={26} height={26} />
                    </View>
                  </TouchableOpacity>

                  <CommonSyncIcon
                    isConnected={isConnected}
                    onPress={handleSyncPress}
                    containerStyle={styles.SyncImg}
                  />   
                </View>

                 
            <View style={styles.addworkflowView}>
              <Text style={styles.addworkflowtext(fontSize)}>Add Workflow</Text>
            </View>
            {!spinnerSave ? (
              <View style={{ width: 25, marginRight: 3 }}>
                {specificWorkFlow?.length > 0 && (
                  <TouchableOpacity testID='WorkFlowSaveClick' onPress={handleButtonClick}>
                    <SaveIcon width={26} height={26} />
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={{ width: 28 }}>
                <WorkflowSaveLoader />
              </View>
            )}
          </View>
          <View
            style={[NotesStyles.bottomLine, { borderBottomColor: Colors.blue7 }]}
          />
          {specificWorkFlow?.length > 0 && (
            <View>
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>
              <View>
                <Search
                  onChangeText={handleSearchQueryChange}
                  placeholder={Strings.SEARCH}
                  value={searchQuery}
                  borderWidth={1}
                  borderColor={Colors.gray4}
                  elevation={5}
                  width={SearchDimensions.WIDTH98}
                  height={SearchDimensions.HEIGHT}
                  backgroundColor={Colors.white}
                  inputStyle={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    fontSize: 15,
                    height: 42,
                    // marginLeft: 5,
                  }}
                  borderBottomWidth={4}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                />
              </View>
            </View>
          )}
          <View style={{flex:1}}>
            
                     {/* FlatList Section */}
  <View style={{ flex: combinedWorkflowsRef.current.length > 0 ? 0.5 : 1 }}>
    <FlatList
      data={filteredWorkflows}
      renderItem={renderWoAddItem}
      keyExtractor={(item, index) => item?.workflow_id?.toString() || index.toString()}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      onScroll={handleScroll}
      style={{marginBottom:8}}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled={true}
      ListEmptyComponent={() => (
        <Text style={{ textAlign: 'center', padding: 20 }}>
          {specificWorkFlow?.length > 0 && filteredWorkflows.length === 0 ? Strings.NOWORKFLOWSMATCH : Strings.NOWORKFLOW }
        </Text>
      )}
    />
  </View>
                 
  {combinedWorkflowsRef?.current?.length > 0 && (
    <View style={{flex:0.5}}>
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
      <DraggableFlatList
        data={combinedWorkflowsRef.current}
        renderItem={renderItem}
        keyExtractor={(item, _index) =>
          item.work_order_workflow_id
            ? item.work_order_workflow_id.toString()
            : item?.uuid_id.toString()
        }        
        onDragEnd={onDragEnd}
        keyboardShouldPersistTaps="handled"
        style={{marginBottom:16}}
      />
      </View>
  )}
              
            </View>
          
        </View>
      ) : (
        <View style={styles.displayMoreWf}>
          <AddWorkFlowPageSkeleton />
        </View>
      )}
      </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      {spinnerSave && (<Modal
      visible={spinnerSave}     
      transparent
            >
              <View></View>
               </Modal>)}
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
      {spinnerSave && !isModalVisible2 && (<Modal
        visible={spinnerSave}
        transparent
      >
        <View></View>
      </Modal>)}
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={() => setDataSyncModalVisible(false)}
        handleModal={DataSyncModalVisible}
        navigation={navigation}
      />}
    </View>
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
  previousSelecetedInputBlur: {width: '50%',justifyContent:'center'},
  inputNoteNoblur: {width: '50%',justifyContent:'center'},
  findByIdView: {flexDirection: 'row', paddingHorizontal: 5, width: '50%',alignItems:'center'},
  mapSelectedworkflows: {flexDirection: 'row', width: '100%',marginBottom:10},
  labeltxt: (isAttachContent, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: isAttachContent ? '#C5C5C5' : Colors.Icon_black,
    // marginTop: 8,
    marginLeft: 5,
    // marginBottom: 10,
  }),
  leftIcons: {
  flexDirection: 'row',
  alignItems: 'center',
  marginLeft: 5,
},

  trashblur: {marginTop: 0},
  selectedopts: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.Icon_black,
    // marginTop: 8,
    marginLeft: 5,
  }),
  trashnoblur: {marginTop: 0},
  workflownametxt: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginLeft: 18,
    marginTop: 1,
  }),
  optionworkflowName: fontSize => ({
    width: '95%',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginTop: 1,
  }),
  addIconView: {paddingLeft: 15, paddingRight: 3},
  contentText1: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 2,
  }),
  contentView: {padding: 5},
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
  subView: {flexDirection: 'row', justifyContent: 'space-between', padding: 5,},
  mainView: {flex: 1, backgroundColor: Colors.white},
});
