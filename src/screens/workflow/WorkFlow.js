import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
  SectionList,
} from 'react-native';
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import RequiredStepsExistAllModal from './WorkFlowModals/RequiredStepsExistAllModal';
import {
  notesTagsTypes,
  Status,
} from '../../utils/constants';
import Loader from '../../utils/Loader';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import {wostatusasync} from '../../services/WorkOrderService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {
  countByServiceOrderId,
  deleteAttachmentsBasedOnWorkOrderWorkflowId,
  deleteNotesBasedOnWorkOrderWorkflowId,
  deleteWorkOrderStepsBasedOnWorkOrderWorkflowId,
  getRequiredCompletedWorkflowStepsCount,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { useFontSize } from '../../components/FontSizeContext';
import WoStatusUpdateModal2 from './WorkFlowModals/WoStatusUpdateModal2';
import { updateOfflineStatus } from '../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import { workorderListAsync } from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWorkflowContext } from './WorkflowContext';
import { WorkflowsTestIds } from '../../utils/AutomationTestId';
import SectionHeaderItems from './components/WorkFlowSection/SectionHeaderItems';
import RecursiveStep from './components/WorkFlowSection/SectionStepRenderItems';
import { deleteWorkorderWorkflowBasedOnId, deleteWorkorderWorkflowBasedOnIdTag } from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import useWorkflowUIStore from './WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';
import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { completeworkflowLevel } from './components/utils/CompletionUtils/wfCompleteEvaluation';

const ITEM_HEIGHT = 100;
const HEADER_HEIGHT = 40;

const WorkFlow = ({
  route,
  navigation,
  handleWoStatusFun,
  jobStatus,
}) => {
 
  const sono = route?.params?.sono;
  const isFocused = useIsFocused();

  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);

const workflows = useWorkflowDataStore(state => state.workflows);
const initialLoading = useWorkflowUIStore(state => state.initialLoading);
const setInitialLoading = useWorkflowUIStore(state => state.setInitialLoading);
// actions  
const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);
  const [requiredCount, setRequiredCount] = React.useState(null);
const [nonRequiredCount, setNonRequiredCount] = React.useState(null);
const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [
    RequiredStepExistAllModalVisible,
    setRequiredStepExistAllModalVisible,
  ] = React.useState(false);
const [isAllStepsChecked, setIsAllStepsChecked] = React.useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(scrollVertical > 0);
  const [initialScroll, setInitialScroll] = useState(true);

  const scrollViewRef = useRef(null);
  // const workflowsRef = useRef(workflows);
  
   const scrollPosition = useRef(0);
  const {
    workFlowModal,
    handleWorkFlowModalClose,
  } = WorkOrderUseContext();


  const {
    handleScrollVerticalPostion,
    scrollVertical,
  } = useWorkflowContext();




  // useEffect(() => {
  //   if (isLayoutReady && scrollViewRef.current && initialScroll) {
  //     setTimeout(() => {
  //       scrollViewRef.current
  //         ?.getScrollResponder()
  //         ?.scrollTo({ x: 0, y: scrollVertical, animated: true });
  //       setIsLayoutReady(false);
  //       setInitialScroll(false);
  //       handleScrollStorage(0)
  //     }, 1);
  //   }
  // }, [
  //   isLayoutReady
  // ]);


  useEffect(() => {
    if (workFlowModal === true) {
      setCompleteWoFun();
      handleWorkFlowModalClose();
    }
  }, [workFlowModal, handleWorkFlowModalClose, setCompleteWoFun]);





  // React.useEffect(() => {
   
  //   if (workflows?.length === 0) {
  //     sectionCollapseExpandHandler();
  //   }
  //    return ()=>{
  //      handleScrollStorage(scrollPosition.current)
  //   }
  // }, [scrollPosition.current]);

  const getWoResponse = useCallback(async() => {
    try {
      const ifExist = await countByServiceOrderId(sono);
      if (ifExist > 0) {
        await fetchWorkflows(sono);
      } else {
        setInitialLoading(false);
      }
    } catch (error) {
      // setLoading(false);
       setInitialLoading(false);
      // setworkflows([]);
    }
  }, [fetchWorkflows, setInitialLoading]);




  const triggerApiIfNeeded = () => {
    checkMemoryBoard();
    getWoResponse();
  }

  // const checkAndUpdateData = async () => {
  //   if (loading) return;
    // const parsedTabFlag = await getFlagForTabRender();
    // const { fetchFlag, workOrderData } = getFlagForSocketRender();
    // let reference_id = null;
    // const isArrayPayload = Array.isArray(workOrderData);
    // const needWoRender =
    //   isArrayPayload &&
    //   workOrderData.some(item => {
    //     const obj = item.objects?.[0];
    //     reference_id = obj?.reference_id;
    //     return (
    //       item.tableName === 'recent_view' &&
    //       obj?.reference_type === notesTagsTypes.work_order_work_flow
    //     );
    //   });
    // if (needWoRender) {
    //   savePushInMemoryBoard(reference_id.toString());
    // }
    // await
    //  processSocketWorkOrderData({
    //   fetchFlag,
    //   workOrderData,
    //   sono,
    //   workflows,
    //   setworkflows,
    //   resetFlagForSocketRender,
    //   expandedSteps,
    //   setExpandedSteps,
    //   setWorkOrderList,
    //   setServiceOrderNotes,
    //   setworkodrDetailsTags
    // });
    // if (workflows?.length === 0 || parsedTabFlag) {
    //   getWoResponse();
    // }

    // if (parsedTabFlag) {
      // setLoading(true);
      // resetFlagForTabRender();
    // }
  // }



  useEffect(() => {
    if (!isFocused) return;
        if (workflows?.length === 0) {
      getWoResponse();
    }
  }, [workflows?.length, isFocused]); 





  // React.useEffect(() => {
  //   const zoneWoStatusListener = EventRegister.addEventListener(
  //     EquipmentWorkFlows_Values.eventListener,
  //     _newStatus => {
  //       setCompleteWoFun();
  //     },
  //   );
  //   return () => {
  //     EventRegister.removeEventListener(zoneWoStatusListener);
  //   };
  // }, [setCompleteWoFun]);



  // React.useEffect(() => {
  //   const expanded = EventRegister.addEventListener(
  //     'EXPANDED_ALL_WORKFLOWS',
  //     async () => {
  //       setExpandAllWorkflows(!expandAllWorkflows);
  //     },
  //   );
  //   return () => {
  //     EventRegister.removeEventListener(expanded);
  //   };
  // }, [expandAllWorkflows]);

  const extractIds = (list) => {
    const ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }


  const forciblyCompletesAll = async (wflows, work_order_id, status) => {
     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!Array.isArray(wflows)) {
      console.error('Invalid workflow input:', wflows);
      return;
    }

    let res;
    setRequiredStepExistAllModalVisible(false);
    for (const workflow of wflows) {
        await completeworkflowLevel(workflow.work_order_workflow_id, 1);
    }

    try {
      if (isConnected) {
        res = await wostatusasync(work_order_id, status);
         updateOfflineStatus(work_order_id, status);
      } else {
         updateOfflineStatus(work_order_id, status);
        res = {
          success: true,
          data: { wrk_ord_nbr: work_order_id, status: status },
          reason: '',
        };
      }

      if (res?.success) {
        saveUserInLocalStorageAsync(true, 'GOBACKHOME');
        saveUserInLocalStorageAsync(status, 'PrevS');
        handleWoStatusFun(res);
      }
    } catch (error) {
      console.error('Error finalizing status update:', error);
    }
  };

    const setCompleteWoFun = React.useCallback(async () => {
    const getRequiredCount = await getRequiredCompletedWorkflowStepsCount(
      sono,
      false,
      true,
    );
    setRequiredCount(getRequiredCount);
    if (getRequiredCount === 0) {
      const getNonRequiredCount = await getRequiredCompletedWorkflowStepsCount(
        sono,
        false,
        false,
      );

      setNonRequiredCount(getNonRequiredCount);
    }
    setIsAllStepsChecked(getRequiredCount === 0);
    setRequiredStepExistAllModalVisible(true);
  }, [sono]);


  const viewRemainingOpenSteps = useCallback(async (val, id, type) => {
    if (type === 'all') {
      const fetchIncompleteWorkflowsSteps = useWorkflowAsyncStore.getState().fetchIncompleteWorkflowsSteps;

      workflows.map(workflow =>
        fetchIncompleteWorkflowsSteps(
          sono,
          workflow.work_order_workflow_id,
          false,
          val,
        ),
      );
    }
  }, []);

  const deleteWorkflowsOnRefresh = async (workFlowRes) => {
    const workflowPayload = (workFlowRes?.data ?? []).find(
      item => item?.tableName === 'work_order_workflow'
    );

    const serverWorkflowIds = new Set(
      workflowPayload?.objects?.map(obj =>
        String(obj?.work_order_workflow_id)
      ) ?? []
    );

    const deletedWorkflows = (workflows ?? []).filter(w =>
      !serverWorkflowIds.has(String(w?.work_order_workflow_id))
    );

    const deletedIds = new Set(
      deletedWorkflows?.map(d => String(d.work_order_workflow_id)) ?? []
    );

    setworkflows(prev =>
      prev.filter(w => !deletedIds.has(String(w.work_order_workflow_id)))
    );

    await Promise.all(
      deletedWorkflows.map(w => {
        const id = w?.work_order_workflow_id;
        const equipment_id = w?.Equipments?.[0]?.equipment_id;

        return Promise.all([
          deleteAttachmentsBasedOnWorkOrderWorkflowId(id, notesTagsTypes.work_order_step),
          deleteNotesBasedOnWorkOrderWorkflowId(id, notesTagsTypes.work_order_step),
          deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(id),
          deleteWorkorderWorkflowBasedOnId(id, Number(equipment_id), setWorkOrderList, sono),
          deleteWorkorderWorkflowBasedOnIdTag(id),
        ]);
      })
    ).catch(err => {});
  }


  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const workFlowRes = await workorderListAsync();
      // await deleteWorkflowsOnRefresh(workFlowRes);
      await insertOrReplaceBulkObjects(workFlowRes?.data);
      await getWoResponse();
    } catch (error) {
    } finally {
      setRefreshing(false);
    }
  };




  // const handleScrollStorage = useCallback(async position => {
  //   const savedState = await getUserFromStorageAsync(
  //     'WORKFLOW_SCROLL_POSITIONS',
  //   );
  //   let handleHeaderData;
  //   if (savedState) {
  //     if (Object.hasOwn(savedState, route?.params?.sono)) {
  //       handleHeaderData = {
  //         ...savedState,
  //         [route?.params?.sono]: {
  //           ...savedState?.[route?.params?.sono],
  //           scrollPostion: position,
  //         },
  //       };
  //     } else {
  //       handleHeaderData = {
  //         ...savedState,
  //         [route?.params?.sono]: {
  //           scrollPostion: position,
  //         },
  //       };
  //     }
  //   } else {
  //     handleHeaderData = { [route?.params?.sono]: { scrollPostion: position } };
  //   }

  //   await saveUserInLocalStorageAsync(
  //     handleHeaderData,
  //     'WORKFLOW_SCROLL_POSITIONS',
  //   );

  //   handleScrollVerticalPostion(position);
  // },[]);
  const handleWorkflowData = (stepName, data, workorderstepId) => {
    setWorkflowData(prevData => ({
      ...prevData,

      [stepName]: {
        content_note: data,
        work_order_step_id: workorderstepId,
      },
    }));
  };


const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };




const memoizedRoute = useMemo(() => route, [route]);
const memoizedNavigation = useMemo(() => navigation, [navigation]);



  return (
    <View style={styles.flexContainer}>
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (

        <SectionsListComponent
          workflows={workflows}
          refreshing={refreshing}
          onRefresh={onRefresh}
          jobStatus={jobStatus}
          navigation={memoizedNavigation}
          route={memoizedRoute}
          handleWoStatusFun={handleWoStatusFun}
        />
      )}
        <>


      {CompleteWoModalVisible && (<CompleteWoModal
        handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
        handleWoCloseModal={CompleteWoModalVisible}
        navigation={navigation}
        completeData={workflowData}
      />)}


      {/* {workFlowStatusModalVisible && (<WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />)} */}



      {RequiredStepExistAllModalVisible && (
        <RequiredStepsExistAllModal
          props={() => setRequiredStepExistAllModalVisible(false)}
          props3={RequiredStepExistAllModalVisible}
          viewRemaingOpenStepsFun={viewRemainingOpenSteps}
          isAllStepsChecked={isAllStepsChecked}
          nonRequiredCount={nonRequiredCount}
          requiredCount={requiredCount}
          forciblyCompletesAll={forciblyCompletesAll}
          wflows={workflows}
          work_order_id={sono}
          status={Status.COMPLETED}
        />
      )}

      

          </>
    </View>
  );
};
  const getItemLayout = (sections, index) => {
    let offset = 0;
    let itemIndex = index;

    for (let i = 0; i < sections.length; i++) {
      // Count the header
      if (itemIndex === 0) {
        return {
          index,
          length: HEADER_HEIGHT,
          offset,
        };
      }

      offset += HEADER_HEIGHT;
      itemIndex--;

      // Count items
      if (itemIndex < sections[i].data.length) {
        return {
          index,
          length: ITEM_HEIGHT,
          offset: offset + ITEM_HEIGHT * itemIndex,
        };
      }

      offset += ITEM_HEIGHT * sections[i].data.length;
      itemIndex -= sections[i].data.length;
    }

    // fallback
    return {
      index,
      length: ITEM_HEIGHT,
      offset,
    };
  };


  
  const SectionsListComponent =({refreshing,
    onRefresh,
    workflows,
    jobStatus,
    route,
    navigation,

    //methods
    handleWoStatusFun,
    backwardworkflowfun,
    //state

    //temp

    handleCheckbox,
  }) => {
    const stepsByWorkflowId = useWorkflowDataStore(state => state.stepsByWorkflowId);
    const collapsedSections = useWorkflowUIStore((s) => s.collapsedSections);

    const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);
    const sono = route?.params?.sono;

    const { fontSize, iconSize } = useFontSize();



    // const toggleStep =  useCallback(async(workorder_step_id) => {
    
    //   const newSteps = {
    //     ...expandedSteps,
    //     [workorder_step_id]: !expandedSteps[workorder_step_id],
    //   };
    //   setExpandedSteps(newSteps);
    //   await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    // },[expandedSteps]);



    const keyExtractor = useCallback(
      (item) => item?.id?.toString() || Math.random().toString(),
      []
    );

    const SectionItemSeparator = () => {
    return <View style={styles.itemSeparator} />;
    };

    const SectionEmptyItems = () => {
      return (
        <View style={styles.sectionEmptyItem}>
          <Text>{Strings.NOWORKFLOWS}</Text>
        </View>
      );
    };

    const SectionFooterItems = () => {
      return (
        <>
          {workflows.length > 0 && (
            <View
              pointerEvents={
                jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
              }>
              <View style={WorkFlowStyles.cmpltBtnMainView}>
                <View style={WorkFlowStyles.cmpltBtnSubView}>
                  <TouchableOpacity
                    testID={WorkflowsTestIds.wfUpdateWoStatus}
                    onPress={() =>
                      setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
                    }
                    style={styles.flexIconRow}>
                    <Image
                      source={require('../../assets/Images/UnFilledDoc.png')}
                      style={styles.UnFilledDoc(iconSize)}
                    />
                    <Text style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
                      {'Update Work Order Status'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={WorkFlowStyles.bottomView} />
            </View>
          )}
        </>
      );
    };

    
    const handleOpenCloseWorkFlows = async (id) => {
                    const savedState = await getUserFromStorageAsync(
                      'WORKFLOW_SCROLL_POSITIONS',
                    );
                    let handleHeaderData;
                    if (savedState) {
                      if (Object.hasOwn(savedState, route?.params?.sono)) {
                        handleHeaderData = {
                          ...savedState,
                          [route?.params?.sono]: {
                            ...savedState?.[route?.params?.sono],
                            [id]: !savedState?.[route?.params?.sono][id],
                          },
                        };
                      } else {
                        handleHeaderData = {
                          ...savedState,
                          [route?.params?.sono]: {
                            [id]: true,
                          },
                        };
                      }
                    } else {
                      handleHeaderData = {[route?.params?.sono]: {[id]: true}};
                    }

                    await saveUserInLocalStorageAsync(
                      handleHeaderData,
                      'WORKFLOW_SCROLL_POSITIONS',
                    );
      }

    // const blueMemoryBoardHandler = useCallback((section) => {
    //     setMemoryBoardPreview(!MemoryBoardPreview);
    //                     setSelectedItem({...section, type: 'WORKFLOW'});
    // },[MemoryBoardPreview])

    // const memoryBoardHandler = useCallback((section) => {
    //      setAddMemoryBoardModalVisible(true);
    //      setWfId(section.work_order_workflow_id);
    // },[AddMemoryBoardModalVisible])

    // const analyzeWorkflows = useCallback((stepIds = []) => {
    //   let viewFormRequired = false;
    //   let completedStepsCount = 0;
    //   let equipRequired = false;

    //   const checkStep = (stepId) => {
    //     const item = stepsById[stepId];
    //     if (!item) return;

    //     // Count step_complete
    //     if (item.step_complete === 1) {
    //       completedStepsCount++;
    //     }

    //     // REQUIRED: COMPLETEFORM with no attachments
    //     if (
    //       !viewFormRequired &&
    //       item.type === ContentTypes.COMPLETEFORM &&
    //       item.step_required &&
    //       (!item.attachment_list || item.attachment_list.length === 0)
    //     ) {
    //       viewFormRequired = true;
    //     }

    //     // REQUIRED: CREATEEQUIPMENT
    //     if (
    //       !equipRequired &&
    //       item.type === ContentTypes.CREATEEQUIPMENT &&
    //       item.step_required
    //     ) {
    //       equipRequired = true;
    //     }

    //     // Stop early if both found
    //     if (viewFormRequired && equipRequired) return;

    //     // Traverse childrenIds
    //     if (Array.isArray(item.childrenIds)) {
    //       for (const childId of item.childrenIds) {
    //         checkStep(childId);
    //         if (viewFormRequired && equipRequired) return; // early break
    //       }
    //     }
    //   };

    //   // MAIN LOOP
    //   for (const stepId of stepIds) {
    //     checkStep(stepId);
    //     if (viewFormRequired && equipRequired) break;
    //   }

    //   return {
    //     viewFormRequired,
    //     completedStepsCount,
    //     equipRequired,
    //   };
    // }, []);


    const processedWorkflows = useMemo(() => {
      const sortedWorkflows = [...workflows].sort((a, b) => {
        const lineA = a.line_number ?? 999999; // fallback if missing
        const lineB = b.line_number ?? 999999;
        return lineA - lineB
      });

      return sortedWorkflows.map((wf) => {
        const tree = stepsByWorkflowId[wf.work_order_workflow_id] || [];
        return {
          title: wf.workflow_name || wf.work_order_label,
          data: collapsedSections[wf.work_order_workflow_id] ? tree : [],
          wf
        };
      });
    }, [workflows, stepsByWorkflowId, collapsedSections]);



    const workflowHeaderRouteParams = useMemo(() => ({
      sono: route.params?.sono,
      jobStatus: route.params?.jobStatus,
      custNo: route.params?.custNo,
      interfacenumber: route.params?.interfacenumber,
      customerName: route.params?.customerName,
      customerDesc: route.params?.customerDesc,
      woObject: route.params?.woObject
    }), [route?.params]);

    const SectionRenderHeader = useCallback(({ section }) => {
      return (
        <View key={section?.wf?.work_order_workflow_id}>
          <SectionHeaderItems
            sectionWfId={section?.wf?.work_order_workflow_id}
            workflowHeaderRouteParams={workflowHeaderRouteParams}
            sono={sono}
            navigation={navigation}
          />
        </View>
      )
    }, [])



    const SectionRenderItems = React.memo(({ item }) => {
      return (
        <RecursiveStep
          key={item.id}  
          node={item}
          handleCheckbox={handleCheckbox}
          navigation={navigation}
          route={route}
          sono={sono}
          backwardworkflowfun={backwardworkflowfun}
        />
      );
    }, (prev, next) => prev.item.id === next.item.id); 


    return (
      <>
        <View style={styles.flexContainer} collapsable={false}>
          <SectionList
            sections={processedWorkflows}
            keyExtractor={keyExtractor}
            renderSectionHeader={SectionRenderHeader}
            renderItem={({ item }) => <SectionRenderItems item={item} />}
            initialNumToRender={8}
            maxToRenderPerBatch={4}
            windowSize={5}                   
            removeClippedSubviews={true} 
            updateCellsBatchingPeriod={100}
            stickySectionHeadersEnabled={true}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            style={WorkFlowStyles.mainView}
            contentContainerStyle={{ flexGrow: workflows.length === 0 ? 1 : 0 }}
            onScrollToIndexFailed={() => { }}
            ListEmptyComponent={SectionEmptyItems}
            ListFooterComponent={SectionFooterItems}
            automaticallyAdjustKeyboardInsets={true}
          />
        </View>

      {workFlowStatusModalVisible && (
      <WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />
    )}
      </>
    );
  }


export default WorkFlow;

const styles = StyleSheet.create({
  flexContainer:{flex:1, overflow:'hidden'},
  UnFilledDoc: iconSize => ({
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginRight: 5,
    resizeMode: 'contain',
  }),
  checkbox: { backgroundColor: 'red' },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },
editPlusIcon:{color: 'black', marginLeft: 3},
itemSeparator:{height: 1, width: '100%', backgroundColor: '#fff'},
flexIconRow:{flexDirection: FlexProps.DIRECTIONROW,padding:5,justifyContent:'center',alignItems:'center'},
sectionEmptyItem:{flex: 1, justifyContent: 'center', alignItems: 'center'}
});