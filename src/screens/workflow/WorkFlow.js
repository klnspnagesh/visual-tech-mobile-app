import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  SectionList,
  Pressable,
  Platform
} from 'react-native';
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  notesTagsTypes,
  WINDOWHEIGHT,
} from '../../utils/constants';
import Loader from '../../utils/Loader';
import {useIsFocused } from '@react-navigation/native';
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
import { workorderListAsync } from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWorkflowContext } from './WorkflowContext';
import SectionHeaderItems from './components/WorkFlowSection/SectionHeaderItems';
import RecursiveStep from './components/WorkFlowSection/SectionStepRenderItems';
import { deleteWorkorderWorkflowBasedOnId, deleteWorkorderWorkflowBasedOnIdTag } from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import useWorkflowUIStore from './WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';
import WorkflowModalHost from './components/WorkFlowSection/WFModals/WorkflowModalHost';
import WorkflowFooterSection from './components/WorkFlowSection/WFFooter/WorkflowFooterSection';
import { KeyboardAvoidingView, KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';

const ITEM_HEIGHT = 100;
const HEADER_HEIGHT = 40;

const WorkFlow = ({
  route,
  navigation,
  handleWoStatusFun,
  jobStatus,
}) => {
 
  const sono = route?.params?.sono;
  const params = route?.params ?? {};
const woObject = params.woObject ?? {};

const assignmentId =
  params.assignmentId ??
  woObject.assignmentId ??
  params.assignment_id ??
  woObject.assignment_id ??
  '';

  const isFocused = useIsFocused();


const workflows = useWorkflowDataStore(state => state.workflows);
const initialLoading = useWorkflowUIStore(state => state.initialLoading);
const setInitialLoading = useWorkflowUIStore(state => state.setInitialLoading);
// actions  
const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);

  const [refreshing, setRefreshing] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(scrollVertical > 0);
  const [initialScroll, setInitialScroll] = useState(true);

  const scrollViewRef = useRef(null);
  // const workflowsRef = useRef(workflows);
  
   const scrollPosition = useRef(0);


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
        await fetchWorkflows(sono, assignmentId);
      } else {
        setInitialLoading(false);
      }
    } catch (error) {
      // setLoading(false);
       setInitialLoading(false);
      // setworkflows([]);
    }
  }, [fetchWorkflows, sono]);




  const triggerApiIfNeeded = () => {
    checkMemoryBoard();
    getWoResponse();
  }




  useEffect(() => {
    if (!isFocused) return;
        if (workflows?.length === 0) {
      getWoResponse();
    }
  }, [workflows?.length, isFocused]); 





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


const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };




const memoizedRoute = useMemo(() => route, [route]);
const memoizedNavigation = useMemo(() => navigation, [navigation]);



  return (
   <KeyboardStickyView
  style={{ flex: 1 }}
  offset={{opened: Platform.OS === 'ios'? 350 : 0}}
>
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
        <WorkflowModalHost
          sono={sono}
          workflows={workflows}
          navigation={navigation}
          handleWoStatusFun={handleWoStatusFun}
          assignmentId={assignmentId}
        />
    
    </KeyboardStickyView>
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
    //state

  }) => {
    const stepsByWorkflowId = useWorkflowDataStore(state => state.stepsByWorkflowId);
    const collapsedSections = useWorkflowUIStore((s) => s.collapsedSections);


    const sono = route?.params?.sono;
    const assignmentId = route?.params?.assignmentId || route?.params?.woObject?.assignmentId || '';



    // const toggleStep =  useCallback(async(workorder_step_id) => {
    
    //   const newSteps = {
    //     ...expandedSteps,
    //     [workorder_step_id]: !expandedSteps[workorder_step_id],
    //   };
    //   setExpandedSteps(newSteps);
    //   await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    // },[expandedSteps]);


    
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
        const tree = stepsByWorkflowId[wf.work_order_workflow_id] || [{}];
        return {
          title: wf.workflow_name || wf.work_order_label,
          data: collapsedSections[wf.work_order_workflow_id] ? tree : [{}],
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
      woObject: route.params?.woObject,
      assignmentId: assignmentId,
    }), [route?.params]);

    const SectionRenderHeader = useCallback(({ section }) => {
      return (
        <View key={section?.wf?.work_order_workflow_id}>
          <SectionHeaderItems
            sectionWfId={section?.wf?.work_order_workflow_id}
            workflowHeaderRouteParams={workflowHeaderRouteParams}
            sono={sono}
            navigation={navigation}
            assignmentId={assignmentId}
          />
        </View>
      )
    }, []);

    const keyExtractor = useCallback(
      (item) => item?.id?.toString() || Math.random().toString(),
      []
    );

    const SectionItemSeparator = () => {
      return <View style={styles.itemSeparator} />;
    };

 const SectionEmptyItems = () => {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text>{Strings.NOWORKFLOWS}</Text>
    </View>
  );
};

    const SectionFooterItems = useCallback(() => {
      return (
          <View style={styles.fixedFooter}>
        <WorkflowFooterSection
          workflows={workflows}
          jobStatus={jobStatus}
          navigation={navigation}
          sono={sono}
          handleWoStatusFun={handleWoStatusFun}
        />
        </View>

      );
    }, [workflows, jobStatus]);



    const SectionRenderItems = React.memo(({ item }) => {
      return (
        <RecursiveStep
          key={item.id}  
          node={item}
          navigation={navigation}
          route={route}
          sono={sono}
          assignmentId={assignmentId}
        />
      );
    }, (prev, next) => prev.item.id === next.item.id); 


return (
  <View style={styles.container}>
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
      stickySectionHeadersEnabled
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1 }}
     contentContainerStyle={{
  flexGrow: 1,
  justifyContent: workflows.length === 0 ? 'center' : 'flex-start',
  paddingBottom: 140,
}}
      ListEmptyComponent={SectionEmptyItems}
    />

    {/* FIXED FOOTER */}
    <View style={styles.fixedFooter}>
      <WorkflowFooterSection
        workflows={workflows}
        jobStatus={jobStatus}
        navigation={navigation}
        sono={sono}
        handleWoStatusFun={handleWoStatusFun}
      />
    </View>

  </View>
);

  }


export default WorkFlow;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  fixedFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',

    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    paddingTop: 10,

    elevation: 15, // Android
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },sectionEmptyItem:{
    flex:1,
    justifyContent: 'center',
    alignItems: 'center',
    // height: 100,
  }
});
