import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  SectionList,
  Pressable,
  Platform,
  useWindowDimensions,
  UIManager,
  LayoutAnimation,
} from 'react-native';
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  Status,
} from '../../utils/constants';
import Loader from '../../utils/Loader';
import {useIsFocused } from '@react-navigation/native';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {
  countByServiceOrderId,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { workorderListAsync } from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWorkflowContext } from './WorkflowContext';
import SectionHeaderItems from './components/WorkFlowSection/SectionHeaderItems';
import RecursiveStep from './components/WorkFlowSection/SectionStepRenderItems';
import useWorkflowUIStore from './WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';
import WorkflowModalHost from './components/WorkFlowSection/WFModals/WorkflowModalHost';
import WorkflowFooterSection from './components/WorkFlowSection/WFFooter/WorkflowFooterSection';
import { KeyboardAvoidingView, useKeyboardHandler } from 'react-native-keyboard-controller';
import { runOnJS } from 'react-native-reanimated';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import { shallow, useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import useLabourStore from '../../components/TopDetailLabour/LabourStore';

const ITEM_HEIGHT = 100;
const HEADER_HEIGHT = 40;
const STICKY_THRESHOLD = 100;

const WorkFlow = ({
  route,
  navigation,
  isReadOnly,
  onReadOnlyPress,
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
const labourStatus = useLabourStore(state => state.labourStatus);
  const laburStatusHalt = labourStatus?.currentLabourStatus?.toLowerCase() == 'suspend' ||  labourStatus?.currentLabourStatus?.toLowerCase() == 'done';
// actions  
const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);

  const [refreshing, setRefreshing] = useState(false);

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
  }, [assignmentId, fetchWorkflows, setInitialLoading, sono]);









  useEffect(() => {
    if (!isFocused) return;
        if (workflows?.length === 0) {
      getWoResponse();
    }
  }, [getWoResponse, workflows?.length, isFocused]);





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

const memoizedRoute = useMemo(() => route, [route]);
const memoizedNavigation = useMemo(() => navigation, [navigation]);

  return (
 <>
    <KeyboardAvoidingView style={{flex:1}} behavior="padding" enabled={Platform.OS === 'ios'} pointerEvents={laburStatusHalt ? Status.NONE : Status.AUTO} keyboardVerticalOffset={Platform.OS === 'ios' && -100}>
 {/* <KeyboardAvoidingView
  style={{flex:1}}
  behavior={Platform.OS === 'ios' ? 'padding' : "translate-with-padding"}
  keyboardVerticalOffset={Platform.OS == 'ios' ? 0 : isTablet() ? 140 : 140}
  animationDuration={Platform.OS === 'android' ? 0 : undefined}
  pointerEvents={laburStatusHalt ? 'none' : 'auto'}
> */}
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <SectionsListComponent
          workflows={workflows}
          refreshing={refreshing}
          onRefresh={onRefresh}
          navigation={memoizedNavigation}
          route={memoizedRoute}
          isReadOnly={isReadOnly}
          onReadOnlyPress={onReadOnlyPress}
        />
      )}
      <WorkflowModalHost
        sono={sono}
        workflows={workflows}
        navigation={navigation}
        assignmentId={assignmentId}
      />
    </KeyboardAvoidingView>
    <KeyboardDoneOverlay/>
 </>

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

  const SectionRenderItems = React.memo(({
    item,
    navigation,
    route,
    sono,
    assignmentId,
    jobStatus,
    isReadOnly,
    onReadOnlyPress,
  }) => {
    if (!item?.id) {
      return null;
    }

    return (
      <>
        <View pointerEvents={isReadOnly ? Status.NONE : Status.AUTO}>
          <RecursiveStep
            key={item.id}
            node={item}
            navigation={navigation}
            route={route}
            sono={sono}
            assignmentId={assignmentId}
            jobStatus={jobStatus}
          />
        </View>
        {isReadOnly && (
          <Pressable style={StyleSheet.absoluteFillObject} onPress={onReadOnlyPress} />
        )}
      </>
    );
  });


  
  const SectionsListComponent =({refreshing,
    onRefresh,
    workflows,
    route,
    navigation,
    isReadOnly,
    onReadOnlyPress
  }) => {
    const stepsByWorkflowId = useWorkflowDataStore(state => state.stepsByWorkflowId);
    const collapsedSections = useWorkflowUIStore((s) => s.collapsedSections);
    const { sectionListRef, focusedStepViewRef } = useWorkflowContext();
    const currentScrollY = useRef(0);
    const scrollYBeforeKeyboard = useRef(-1); // -1 means no scroll was done
    const activeStickySectionIdRef = useRef(null);
    const compactStickyHeaderIdRef = useRef(null);
    const lastScrollYRef = useRef(0);
    const scrollDirectionRef = useRef(null);
    const sectionHasItemsRef = useRef({});
    const [compactStickyHeaderId, setCompactStickyHeaderId] = useState(null);
    const [isStickyExpanded, setIsStickyExpanded] = useState(true);

    const { height: screenHeight } = useWindowDimensions();
    const EXTRA_OFFSET = Platform.OS === 'ios' ? 0 : 60;

    const restoreScrollPosition = useCallback(() => {
      if (scrollYBeforeKeyboard.current < 0) return; // nothing to restore
      const scrollResponder = sectionListRef.current?.getScrollResponder?.();
      if (!scrollResponder) return;
      scrollResponder.scrollTo({ y: scrollYBeforeKeyboard.current, animated: true });
      scrollYBeforeKeyboard.current = -1;
    }, [sectionListRef]);

    const scrollFocusedStepIntoView = useCallback((keyboardH) => {
      const stepNode = focusedStepViewRef?.current;
      const scrollResponder = sectionListRef.current?.getScrollResponder?.();
      if (!stepNode || !scrollResponder) return;
      stepNode.measure((_fx, _fy, _width, height, _px, py) => {
        const stepBottom = py + height;
        // Use window height (not screen height) so py and visibleBottom share the same coordinate space
        const windowH = screenHeight;
        // Extra padding accounts for keyboard toolbar row (emoji/clipboard bar above keys)
// 50 (header) + ~40 (Done bar)

const visibleBottom = windowH - keyboardH - EXTRA_OFFSET;
        if (stepBottom > visibleBottom) {
          // Save position only when we actually scroll, right before moving
          scrollYBeforeKeyboard.current = currentScrollY.current;
          const newScrollY = currentScrollY.current + (stepBottom - visibleBottom);
          scrollResponder.scrollTo({ y: newScrollY, animated: true });
        }
      });
    }, [EXTRA_OFFSET, focusedStepViewRef, screenHeight, sectionListRef]);

    useKeyboardHandler({
      onEnd: (e) => {
        'worklet';
        if (Platform.OS === 'android') {
          if (e.height > 0) {
            runOnJS(scrollFocusedStepIntoView)(e.height);
          } else {
            runOnJS(restoreScrollPosition)();
          }
        }
      },
    }, [scrollFocusedStepIntoView, restoreScrollPosition]);

    const sono = route?.params?.sono;
    const assignmentId = route?.params?.assignmentId || route?.params?.woObject?.assignmentId || '';
    const isScrollingRef = useRef(false);
    const pressTimeoutRef = useRef(null);

    const jobStatus = useWorkOrderListStore(
      (state) => state.workOrdersById[assignmentId]?.status,
      shallow
    );

    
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
        const wfId = wf.work_order_workflow_id;
        const tree = stepsByWorkflowId[wfId] || [];
        return {
          title: wf.workflow_name || wf.work_order_label,
          data: collapsedSections[wfId] ? tree : [],
          wf
        };
      });
    }, [workflows, stepsByWorkflowId, collapsedSections]);

    useEffect(() => {
      sectionHasItemsRef.current = processedWorkflows.reduce((acc, section) => {
        const wfId = section?.wf?.work_order_workflow_id;
        if (wfId) {
          acc[wfId] = section.data.length > 0;
        }
        return acc;
      }, {});

      const compactHeaderStillExists = compactStickyHeaderIdRef.current
        ? processedWorkflows.some(
            section => section?.wf?.work_order_workflow_id === compactStickyHeaderIdRef.current,
          )
        : true;

      if (!compactHeaderStillExists) {
        compactStickyHeaderIdRef.current = null;
        setCompactStickyHeaderId(null);
      }

      const activeHeaderStillExists = activeStickySectionIdRef.current
        ? processedWorkflows.some(
            section => section?.wf?.work_order_workflow_id === activeStickySectionIdRef.current,
          )
        : false;

      if (!activeHeaderStillExists) {
        activeStickySectionIdRef.current =
          processedWorkflows[0]?.wf?.work_order_workflow_id ?? null;
      }
    }, [processedWorkflows]);

    useEffect(() => {
  if (
    Platform.OS === 'android' &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}, []);

    const updateCompactStickyHeader = useCallback((nextId) => {
      if (nextId && !sectionHasItemsRef.current[nextId]) {
        nextId = null;
      }

      if (compactStickyHeaderIdRef.current === nextId) {
        return;
      }

      compactStickyHeaderIdRef.current = nextId;
      setCompactStickyHeaderId(nextId);
    }, []);

    const viewabilityConfig = useRef({
      itemVisiblePercentThreshold: 50,
      minimumViewTime: 100,
    }).current;

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
      const firstVisibleSection = viewableItems.find(
        viewableItem => viewableItem?.section?.wf?.work_order_workflow_id,
      );
      const nextSectionId = firstVisibleSection?.section?.wf?.work_order_workflow_id ?? null;

      if (!nextSectionId) {
        return;
      }

      activeStickySectionIdRef.current = nextSectionId;

      if (scrollDirectionRef.current === 'down' && compactStickyHeaderIdRef.current) {
        updateCompactStickyHeader(nextSectionId);
      }
    }).current;

    const animateStickyHeader = useCallback((expanded) => {
      LayoutAnimation.configureNext(
        LayoutAnimation.Presets.easeInEaseOut,
      );

      setIsStickyExpanded(expanded);
    }, []);

    const handleSectionScroll = useCallback((event) => {
      const nextScrollY = event.nativeEvent.contentOffset.y;
      const deltaY = nextScrollY - lastScrollYRef.current;

      currentScrollY.current = nextScrollY;

      if (Math.abs(deltaY) < 2) {
        return;
      }

      const isScrollingDown = deltaY > 0;
      if (isScrollingDown !== (scrollDirectionRef.current === 'down')) {
        scrollDirectionRef.current = isScrollingDown ? 'down' : 'up';
        animateStickyHeader(isScrollingDown);
      }
      lastScrollYRef.current = nextScrollY;

      
      if (nextScrollY > STICKY_THRESHOLD) {
        updateCompactStickyHeader(activeStickySectionIdRef.current);
      } else {
        updateCompactStickyHeader(null);
      }
    }, [updateCompactStickyHeader]);



    const workflowHeaderRouteParams = useMemo(() => ({
      sono: route.params?.sono,
      jobStatus: jobStatus,
      custNo: route.params?.custNo,
      interfacenumber: route.params?.interfacenumber,
      customerName: route.params?.customerName,
      customerDesc: route.params?.customerDesc,
      woObject: route.params?.woObject,
      assignmentId: assignmentId,
    }), [assignmentId, route?.params, jobStatus]);

    const SectionRenderHeader = useCallback(({ section }) => {
      const sectionWfId = section?.wf?.work_order_workflow_id;

    const isCurrentSticky =
      compactStickyHeaderId === sectionWfId;
 if (isCurrentSticky) {
  return (
    <View
      style={{
        height: isStickyExpanded ? 60 : 40,
      }}
    />
  );
}
      return (
        <View key={sectionWfId} 
        >
          <SectionHeaderItems
            sectionWfId={sectionWfId}
            workflowHeaderRouteParams={workflowHeaderRouteParams}
            sono={sono}
            navigation={navigation}
            assignmentId={route?.params?.assignmentId || route?.params?.woObject?.assignmentId || ''}
            isScrollingRef={isScrollingRef}
            pressTimeoutRef={pressTimeoutRef}
            isReadOnly={isReadOnly}
            onReadOnlyPress={onReadOnlyPress}
            isStickyCompact={compactStickyHeaderId === sectionWfId}
          />
        </View>
      )
    }, [
      compactStickyHeaderId,
      isReadOnly,
      navigation,
      onReadOnlyPress,
      route?.params?.assignmentId,
      route?.params?.woObject?.assignmentId,
      sono,
      workflowHeaderRouteParams,
    ]);

    
    const keyExtractor = useCallback(
      (item, index) => item?.id?.toString() || item?.workorder_step_id?.toString() || `workflow-step-${index}`,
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

    const SectionFooterItems = useCallback(() => {
      return (
        <WorkflowFooterSection
          workflows={workflows}
          navigation={navigation}
          sono={sono}
          assignmentId={assignmentId}
        />
      );
    }, [assignmentId, navigation, sono, workflows]);



    const renderSectionItem = useCallback(({ item }) => (
      <SectionRenderItems
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        assignmentId={assignmentId}
        jobStatus={jobStatus}
        isReadOnly={isReadOnly}
        onReadOnlyPress={onReadOnlyPress}
      />
    ), [
      assignmentId,
      isReadOnly,
      jobStatus,
      navigation,
      onReadOnlyPress,
      route,
      sono,
    ]);

    return (
      <>
      {compactStickyHeaderId && (
  <View
    pointerEvents="box-none"
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 999,
      // elevation: 999,
      shadowColor: '#000',
shadowOpacity: 0.12,
shadowRadius: 6,
shadowOffset: { width: 0, height: 2 },
elevation: isStickyExpanded ? 3 : 8,
backgroundColor: '#fff',
    }
    }>
    <SectionHeaderItems
      sectionWfId={compactStickyHeaderId}
      workflowHeaderRouteParams={workflowHeaderRouteParams}
      sono={sono}
      navigation={navigation}
      assignmentId={assignmentId}
      isScrollingRef={isScrollingRef}
      pressTimeoutRef={pressTimeoutRef}
      isReadOnly={isReadOnly}
      onReadOnlyPress={onReadOnlyPress}
      isStickyCompact={isStickyExpanded}
    />
  </View>
)}
        <View style={styles.flexContainer} collapsable={false}>
          <SectionList
            ref={sectionListRef}
            sections={processedWorkflows}
            keyExtractor={keyExtractor}
            renderSectionHeader={SectionRenderHeader}
            renderItem={renderSectionItem}
            // extraData={{compactStickyHeaderId}}
            initialNumToRender={8}
            maxToRenderPerBatch={4}
            windowSize={15}
            removeClippedSubviews={true}
            updateCellsBatchingPeriod={100}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            scrollEventThrottle={16}
            onScroll={handleSectionScroll}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            keyboardShouldPersistTaps='handled'
            style={WorkFlowStyles.mainView}
            contentContainerStyle={{ 
              flexGrow: workflows.length === 0 ? 1 : 0, 
              paddingBottom: Platform.OS === 'ios' ? screenHeight * 0.1 
              : screenHeight * 0.27 
            }}
            onScrollToIndexFailed={() => { }}
            ListEmptyComponent={SectionEmptyItems}
            ListFooterComponent={SectionFooterItems}
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
             onScrollBeginDrag={() => {
    isScrollingRef.current = true;
    if (pressTimeoutRef.current) {
      clearTimeout(pressTimeoutRef.current);
    }
  }}
  onMomentumScrollBegin={() => {
    isScrollingRef.current = true;
    if (pressTimeoutRef.current) {
      clearTimeout(pressTimeoutRef.current);
    }
  }}
  onScrollEndDrag={() => {
    isScrollingRef.current = false;
  }}
  onMomentumScrollEnd={() => {
    isScrollingRef.current = false;
  }}
          />
        </View>

      </>
    );
  }


export default WorkFlow;

const styles = StyleSheet.create({
  flexContainer:{flex:1},
  checkbox: { backgroundColor: 'red' },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },
editPlusIcon:{color: 'black', marginLeft: 3},
itemSeparator:{height: 1, width: '100%', backgroundColor: '#fff'},
sectionEmptyItem:{flex: 1, justifyContent: 'center', alignItems: 'center'}
});
