import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  SectionList,
  Pressable,
  Platform,
  useWindowDimensions,
  UIManager,
} from 'react-native';
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import { useThemeColors } from '../../theme';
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
  deleteWorkflowsMissingFromServer,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { workorderListAsync } from '../../services/AuthService';
import { getPendingWorkflowDownload } from '../../services/WorkOrderService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWorkflowContext } from './WorkflowContext';
import SectionHeaderItems from './components/WorkFlowSection/SectionHeaderItems';
import RecursiveStep from './components/WorkFlowSection/SectionStepRenderItems';
import useWorkflowUIStore from './WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';
import WorkflowModalHost from './components/WorkFlowSection/WFModals/WorkflowModalHost';
import WorkflowFooterSection from './components/WorkFlowSection/WFFooter/WorkflowFooterSection';
import EmptyListView from '../../components/molecules/EmptyListView';
import { KeyboardAvoidingView, useKeyboardHandler } from 'react-native-keyboard-controller';
import Animated, {
  runOnJS,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import { shallow, useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import { workflows_test_ids } from '../../utils/AutomationTestId';
import { WORK_ORDER_PARENT } from './WorkflowParent';
import useWorkflowParentClaim from './useWorkflowParentClaim';
import useAddPartsStepSync from './useAddPartsStepSync';
import { localdbEstimates } from '../../sqlDatabase/LocalDbComponents/DbEstimate';
import {refreshEstimateChildren} from '../estimate/data/estimateChildren';
import { EventRegister } from 'react-native-event-listeners';
import { AI_WORKFLOW_ADDED_EVENT } from '../../components/AiTroubleshoot/useAiTroubleshoot';
import { WORKFLOW_SYNCED_EVENT } from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import TabWalkthrough from '../../components/organisms/walkthrough/TabWalkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { WORKFLOWS_TOUR_ID, WORKFLOWS_WALKTHROUGH_STEPS } from './WorkFlowWalkthrough';
import useViewOnlyWorkflowStore from './WorkflowStore/stores/ViewOnlyWorkflowStore';
import { isViewOnlyWorkflow } from './workflowTeamFilter';
import useLabourStore from '../../components/TopDetailLabour/LabourStore';

// Tap on a view-only workflow (outside the user's teams).
const showViewOnlyMessage = () =>
  useLabourStore.getState().setToastMessage(Strings.WORKFLOW_NOT_IN_TEAM);

// Which work order / estimate the shared workflow store currently holds (kind:id),
// so returning to a different one reloads instead of showing the other's workflows.
let loadedWorkflowKey = null;

const ITEM_HEIGHT = 100;
const HEADER_HEIGHT = 40;
const STICKY_THRESHOLD = 100;
// Collapsed height of the pinned header. The in-list spacer and the collapsed
// pinned overlay are both this tall, so they align with no gap. The overlay
// animates between this and its full measured height (clipping the rest).
const STICKY_COMPACT_H = 52;
// Sustained scroll distance (px) in one direction before the pinned header is
// allowed to flip between compact (scrolling down) and full (scrolling up).
// Stops micro direction-jitter from bouncing the morph.
const EXPAND_HYSTERESIS = 24;

const WorkFlow = ({
  route,
  navigation,
  isReadOnly,
  onReadOnlyPress,
  parent,
  // Page tour of this list. A host that shows it as one tab of several passes
  // false while another tab is active (the tour only knows the stack screen).
  walkthroughEnabled = true,
}) => {
 
  const sono = route?.params?.sono;
  const params = route?.params ?? {};
  // Work order (default) or estimate: decides the tables, reference types and
  // upload endpoints the shared workflow code uses (WorkflowParent.js).
  const workflowParent = parent ?? params.parent ?? WORK_ORDER_PARENT;
  const isEstimate = workflowParent.kind === 'estimate';
  const workflowKey = `${workflowParent.kind}:${sono}`;
const woObject = params.woObject ?? {};

const assignmentId =
  params.assignmentId ??
  woObject.assignmentId ??
  params.assignment_id ??
  woObject.assignment_id ??
  '';

  const isFocused = useIsFocused();

  // This screen owns the active parent while it is the focused one (WorkflowParent.js)
  useWorkflowParentClaim(workflowParent);

  // Add Parts steps check/uncheck here, not in the step, so a collapsed
  // workflow's step still follows the cart (estimates have no parts).
  useAddPartsStepSync({
    sono,
    interfaceNumber: params.interfacenumber ?? woObject.interface_number,
    assignmentId,
    enabled: workflowParent.features.parts,
  });
  useEffect(
    () => () => {
      if (loadedWorkflowKey === workflowKey) {
        loadedWorkflowKey = null;
      }
    },
    [workflowKey],
  );


const workflows = useWorkflowDataStore(state => state.workflows);
const initialLoading = useWorkflowUIStore(state => state.initialLoading);
const setInitialLoading = useWorkflowUIStore(state => state.setInitialLoading);
// Which workflows are view-only (outside the user's teams). Keyed on the workflow ids, so a
// step update doesn't re-run the lookup.
const workflowIdsKey = (Array.isArray(workflows) ? workflows : []).map(wf => wf?.workflow_id).join(',');
useEffect(() => {
  if (!isFocused) return;
  useViewOnlyWorkflowStore.getState().refreshViewOnlyIds(workflowParent);
}, [isFocused, workflowIdsKey, workflowParent]);
// actions
const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);

  const [refreshing, setRefreshing] = useState(false);

  const getWoResponse = useCallback(async() => {
    try {
      loadedWorkflowKey = workflowKey;
      let ifExist = await countByServiceOrderId(sono);
      // A freshly downloaded work order gets its workflows in the background; wait for that download
      const pendingDownload = ifExist > 0 || isEstimate ? null : getPendingWorkflowDownload(params.interfacenumber ?? woObject.interface_number);
      if (pendingDownload) {
        await pendingDownload.catch(() => false);
        ifExist = await countByServiceOrderId(sono);
      }
      if (ifExist > 0) {
        await fetchWorkflows(sono, assignmentId);
      } else {
        setInitialLoading(false);
      }
      if (isEstimate) {
        // the estimate card / details re-read their workflow counts
        refreshEstimateChildren(sono);
      }
    } catch (error) {
      // setLoading(false);
       setInitialLoading(false);
      // setworkflows([]);
    }
  }, [assignmentId, fetchWorkflows, setInitialLoading, sono, params.interfacenumber, woObject.interface_number, workflowKey, isEstimate]);









  // A workflow the AI assistant just added to this work order shows up without
  // leaving and re-opening the tab.
  useEffect(() => {
    const listener = EventRegister.addEventListener(AI_WORKFLOW_ADDED_EVENT, event => {
      if (MathTruncStringHandler(event?.workOrderId) !== MathTruncStringHandler(sono)) return;
      fetchWorkflows(sono, assignmentId);
    });
    return () => EventRegister.removeEventListener(listener);
  }, [sono, assignmentId, fetchWorkflows]);

  useEffect(() => {
    let reloadTimer = null;
    const listener = EventRegister.addEventListener(WORKFLOW_SYNCED_EVENT, event => {
      if (String(MathTruncStringHandler(event?.workOrderId)) !== String(MathTruncStringHandler(sono))) return;
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => fetchWorkflows(sono, assignmentId), 500);
    });
    return () => {
      clearTimeout(reloadTimer);
      EventRegister.removeEventListener(listener);
    };
  }, [sono, assignmentId, fetchWorkflows]);

  useEffect(() => {
    if (!isFocused) return;
    // The store holds an estimate's workflows and this is a work order, or the other way
    // round (or another estimate): drop them and reload. Work order to work order is
    // left exactly as before (the work order list clears the store on focus).
    const switchedParent =
      loadedWorkflowKey !== null &&
      loadedWorkflowKey !== workflowKey &&
      (isEstimate || loadedWorkflowKey.startsWith('estimate:'));
    if (switchedParent) {
      loadedWorkflowKey = null;
      useWorkflowDataStore.getState().clearZustData();
      getWoResponse();
      return;
    }
        if (workflows?.length === 0) {
      getWoResponse();
    }
  }, [getWoResponse, workflows?.length, isFocused, workflowKey, isEstimate]);





  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (isEstimate) {
        // Estimates: download this estimate's tables again (GetEstimates/TechData), then drop
        // local workflows the server no longer has, as the work order refresh below does
        const tables = await localdbEstimates({estimateId: sono});
        if (tables) {
          const serverWorkflowIds = (tables.find(t => t.tableName === 'estimate_workflow')?.objects ?? [])
            .map(wf => wf.work_order_workflow_id);
          await deleteWorkflowsMissingFromServer(sono, serverWorkflowIds);
        }
        await getWoResponse();
        return;
      }
      const workFlowRes = await workorderListAsync(route?.params?.interfacenumber ?? route?.params?.woObject?.interface_number ?? '');
      

      const serverWorkflowIds = (workFlowRes?.data || [])
        .find(t => t.tableName === 'work_order_workflow')
        ?.objects?.map(wf => wf.work_order_workflow_id) ?? [];
      await deleteWorkflowsMissingFromServer(sono, serverWorkflowIds);

      await insertOrReplaceBulkObjects(workFlowRes?.data);
      // Recount the work order card — removed workflows also take their step attachments.
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(sono), {
        workflow: true
      });
      await getWoResponse();
    } catch (error) {
      console.error('Error in onRefresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

const memoizedRoute = useMemo(() => route, [route]);
const memoizedNavigation = useMemo(() => navigation, [navigation]);

  return (
 <>
    <KeyboardAvoidingView style={{flex:1}} behavior="padding" enabled={Platform.OS === 'ios'} keyboardVerticalOffset={Platform.OS === 'ios' && -100}>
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
          showStatusFooter={workflowParent.features.status}
        />
      )}
      <WorkflowModalHost
        sono={sono}
        workflows={workflows}
        navigation={navigation}
        assignmentId={assignmentId}
        customerId={route?.params?.custNo}
        interfacenumber={route?.params?.interfacenumber ?? route?.params?.woObject?.interface_number ?? ''}
      />
    </KeyboardAvoidingView>
    <KeyboardDoneOverlay/>
    <TabWalkthrough
      tabKey="workflow"
      tourId={WORKFLOWS_TOUR_ID}
      steps={WORKFLOWS_WALKTHROUGH_STEPS}
      ready={!initialLoading}
      enabled={walkthroughEnabled}
    />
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
    const stepTourRef = useWalkthroughTarget(WORKFLOWS_TOUR_ID, 'step');
    if (!item?.id) {
      return null;
    }

    return (
      <>
        <View ref={stepTourRef} collapsable={false} pointerEvents={isReadOnly ? Status.NONE : Status.AUTO}>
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
          <Pressable
            testID={workflows_test_ids.workflow_section_readonly_overlay(item.id)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_section_readonly_overlay(item.id)}
            style={StyleSheet.absoluteFillObject} onPress={onReadOnlyPress} />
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
    onReadOnlyPress,
    showStatusFooter = true,
  }) => {
    const stepsByWorkflowId = useWorkflowDataStore(state => state.stepsByWorkflowId);
    const viewOnlyIds = useViewOnlyWorkflowStore(state => state.viewOnlyIds);
    // The list and its pinned header are the tenant's body colour, as web.
    const themeColors = useThemeColors();
    const remainingByWorkflowId = useWorkflowUIStore(state => state.remainingByWorkflowId);
    const collapsedSections = useWorkflowUIStore((s) => s.collapsedSections);
    const { sectionListRef, focusedStepViewRef } = useWorkflowContext();
    const currentScrollY = useRef(0);
    const scrollYBeforeKeyboard = useRef(-1); // -1 means no scroll was done
    const activeStickySectionIdRef = useRef(null);
    const compactStickyHeaderIdRef = useRef(null);
    const lastScrollYRef = useRef(0);
    const scrollDirectionRef = useRef(null);
    const sectionHasItemsRef = useRef({});
    const prevItemCountRef = useRef(0);
    // Measured full (non-pinned) in-list header height per workflow id. When
    // that header collapses into the short compact pinned overlay, the
    // difference is added back as top padding so downstream content doesn't
    // jump (see stickyTopCompensation below).
    const fullHeaderHeightsRef = useRef({});
    const [compactStickyHeaderId, setCompactStickyHeaderId] = useState(null);

    // The page tour scrolls the list to reach the status footer. A SectionList
    // has no scrollTo of its own, so hand the tour its scroll view's;
    // currentScrollY (kept by handleSectionScroll) is the offset it restores.
    const tourScrollRef = useMemo(() => ({
      current: {
        scrollTo: options => sectionListRef.current?.getScrollResponder?.()?.scrollTo(options),
      },
    }), [sectionListRef]);
    useWalkthroughScroller(WORKFLOWS_TOUR_ID, tourScrollRef, currentScrollY);

    // ---- Sticky-header handoff state ---------------------------------------
    // wfIds in render order, kept in sync with processedWorkflows. Used to
    // enforce a monotonic (direction-locked) handoff so the active section
    // can't ping-pong at a boundary.
    const sectionOrderRef = useRef([]);

    // ---- Pinned-header morph (UI-thread, Reanimated) -----------------------
    // expandProgress: 0 = collapsed, 1 = full. Driven from the scroll handler but
    // animated on the UI thread, so the height change never re-renders React or
    // re-lays-out the list. The overlay is a SINGLE layer whose content is just
    // clipped to the animated height (no crossfade → nothing can ghost), and it
    // floats over the list (the in-list spacer is a fixed constant → no async
    // per-section measuring → no gaps).
    const expandProgress = useSharedValue(0);
    // Measured heights of the single overlay layer: collapsed = title +
    // equipment-name block, full = the complete header. These only size the
    // floating overlay, so a stale frame can't open a gap in the list.
    const overlayCollapsedH = useSharedValue(STICKY_COMPACT_H);
    const overlayFullH = useSharedValue(STICKY_COMPACT_H);
    // Current morph target (0/1) and a per-direction accumulator for hysteresis.
    const expandTargetRef = useRef(0);
    const expandAccumRef = useRef(0);

    // Container height: animate (clip) between the measured collapsed and full
    // heights, all on the UI thread.
    const stickyOverlayAnimatedStyle = useAnimatedStyle(() => {
      // +6 accounts for the header card's top padding so the equipment-name line
      // isn't clipped at the bottom of the collapsed view.
      const collapsed = Math.max(overlayCollapsedH.value + 6, 1);
      const full = Math.max(overlayFullH.value, collapsed);
      return {
        height: collapsed + (full - collapsed) * expandProgress.value,
      };
    });

    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const EXTRA_OFFSET = Platform.OS === 'ios' ? 0 : 60;
    const isLandscape = screenWidth > screenHeight;

    // On an orientation change every measured height (in-list full header,
    // overlay collapsed/full) is from the old orientation, and the pinned
    // section can't re-measure while it's a spacer. So unpin and clear the
    // caches: the section's full header re-renders and re-measures fresh, then
    // re-pins on the next scroll with correct heights — no stale-height jump or
    // gap after rotating. Keyed on isLandscape so it fires on rotation only,
    // not on keyboard-driven height changes.
    useEffect(() => {
      fullHeaderHeightsRef.current = {};
      overlayCollapsedH.value = STICKY_COMPACT_H;
      overlayFullH.value = STICKY_COMPACT_H;
      expandProgress.value = 0;
      expandTargetRef.current = 0;
      expandAccumRef.current = 0;
      compactStickyHeaderIdRef.current = null;
      setCompactStickyHeaderId(null);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLandscape]);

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
        const tree = remainingByWorkflowId[wfId] ?? stepsByWorkflowId[wfId] ?? [];
        return {
          title: wf.workflow_name || wf.work_order_label,
          data: collapsedSections[wfId] ? tree : [],
          wf
        };
      });
    }, [workflows, stepsByWorkflowId, remainingByWorkflowId, collapsedSections]);

    useEffect(() => {
      sectionHasItemsRef.current = processedWorkflows.reduce((acc, section) => {
        const wfId = section?.wf?.work_order_workflow_id;
        if (wfId) {
          acc[wfId] = section.data.length > 0;
        }
        return acc;
      }, {});

      // Keep the ordered id list in sync (drives the direction-locked handoff).
      sectionOrderRef.current = processedWorkflows
        .map(section => section?.wf?.work_order_workflow_id)
        .filter(Boolean);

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

      // Android-only: after an item is deleted the SectionList lays out the new
      // (shorter) content but doesn't flush the paint until a scroll event, so
      // the visible area goes blank until the user scrolls. Nudge the scroll
      // offset by 1px and back to force VirtualizedList to repaint immediately.
      const totalItemCount = processedWorkflows.reduce(
        (count, section) => count + (section.data?.length ?? 0),
        0,
      );
      if (
        Platform.OS === 'android' &&
        totalItemCount < prevItemCountRef.current
      ) {
        const scrollResponder = sectionListRef.current?.getScrollResponder?.();
        if (scrollResponder) {
          const y = currentScrollY.current;
          requestAnimationFrame(() => {
            scrollResponder.scrollTo({ y: y + 1, animated: false });
            requestAnimationFrame(() =>
              scrollResponder.scrollTo({ y, animated: false }),
            );
          });
        }
      }
      prevItemCountRef.current = totalItemCount;
    }, [processedWorkflows, sectionListRef]);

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

    // Resolve the sticky section from the viewability-reported topmost section,
    // but lock movement to the scroll direction so it can't ping-pong at a
    // boundary (the "dancing"). Scrolling down may only advance to a later
    // section; scrolling up may only retreat to an earlier one.
    const resolveStickySection = useCallback(() => {
      const order = sectionOrderRef.current;
      const candidate = activeStickySectionIdRef.current;
      const current = compactStickyHeaderIdRef.current;
      if (!candidate || !current || !order.length) {
        return candidate;
      }

      const candidateIndex = order.indexOf(candidate);
      const currentIndex = order.indexOf(current);
      if (candidateIndex < 0 || currentIndex < 0) {
        return candidate;
      }

      const goingDown = scrollDirectionRef.current === 'down';
      // Reject moves that contradict the scroll direction.
      if (goingDown && candidateIndex < currentIndex) return current;
      if (!goingDown && candidateIndex > currentIndex) return current;
      return candidate;
    }, []);

    const viewabilityConfig = useRef({
      itemVisiblePercentThreshold: 50,
      minimumViewTime: 100,
    }).current;

    // Reports the topmost visible section. The scroll handler reads this as the
    // handoff *candidate*, then the direction lock in resolveStickySection
    // decides whether to actually move to it (which is what stops the
    // boundary oscillation).
    const onViewableItemsChanged = useRef(({ viewableItems }) => {
      const firstVisibleSection = viewableItems.find(
        viewableItem => viewableItem?.section?.wf?.work_order_workflow_id,
      );
      const nextSectionId = firstVisibleSection?.section?.wf?.work_order_workflow_id ?? null;
      if (nextSectionId) {
        activeStickySectionIdRef.current = nextSectionId;
      }
    }).current;

    const handleSectionScroll = useCallback((event) => {
      const nextScrollY = event.nativeEvent.contentOffset.y;
      const deltaY = nextScrollY - lastScrollYRef.current;

      currentScrollY.current = nextScrollY;

      if (Math.abs(deltaY) < 2) {
        return;
      }
      lastScrollYRef.current = nextScrollY;

      const isScrollingDown = deltaY > 0;
      scrollDirectionRef.current = isScrollingDown ? 'down' : 'up';

      // Pinned-header morph: collapse while scrolling down, expand while
      // scrolling up. We accumulate sustained scroll in one direction and only
      // flip past EXPAND_HYSTERESIS so jitter can't bounce it. The flip just
      // animates a Reanimated shared value — the height runs on the UI thread
      // and never re-renders the list, so scrolling stays smooth.
      if (Math.sign(deltaY) === Math.sign(expandAccumRef.current)) {
        expandAccumRef.current += deltaY;
      } else {
        expandAccumRef.current = deltaY;
      }
      const desiredTarget = isScrollingDown ? 0 : 1;
      if (
        Math.abs(expandAccumRef.current) > EXPAND_HYSTERESIS &&
        expandTargetRef.current !== desiredTarget
      ) {
        expandTargetRef.current = desiredTarget;
        expandProgress.value = withTiming(desiredTarget, { duration: 180 });
        expandAccumRef.current = 0;
      }

      // Direction-locked sticky handoff.
      if (nextScrollY > STICKY_THRESHOLD) {
        updateCompactStickyHeader(resolveStickySection());
      } else {
        updateCompactStickyHeader(null);
      }
    }, [
      resolveStickySection,
      updateCompactStickyHeader,
    ]);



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
      const isCurrentSticky = compactStickyHeaderId === sectionWfId;

      // While a section is pinned, its real in-list header is replaced by a
      // fixed-height spacer matching the *collapsed* overlay height. It never
      // changes as the overlay morphs (the overlay just grows on top), so the
      // list never re-lays-out mid-scroll. The collapsed overlay sits flush on
      // this spacer — no gap, no overlap.
      if (isCurrentSticky) {
        return <View style={{ height: STICKY_COMPACT_H }} />;
      }

      return (
        <View
          key={sectionWfId}
          onLayout={e => {
            // Record this section's full header height so we can compensate
            // for the collapse when it becomes the compact pinned overlay.
            const h = e.nativeEvent.layout.height;
            if (sectionWfId && h > 0) {
              fullHeaderHeightsRef.current[sectionWfId] = h;
            }
          }}>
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
            isStickyCompact={false}
          />
        </View>
      );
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
      return <EmptyListView message={Strings.NOWORKFLOWS} style={{flex:1,alignItems:'center',justifyContent:'center',marginTop:20}} />;
    };

    const SectionFooterItems = useCallback(() => {
      // "Update Work Order Status" is a work order action (WorkflowParent features.status)
      if (!showStatusFooter) {
        return null;
      }
      return (
        <WorkflowFooterSection
          workflows={workflows}
          navigation={navigation}
          sono={sono}
          assignmentId={assignmentId}
          isReadOnly={isReadOnly}
          onReadOnlyPress={onReadOnlyPress}
        />
      );
    }, [assignmentId, isReadOnly, navigation, onReadOnlyPress, sono, workflows, showStatusFooter]);



    // Steps of a view-only workflow (outside the user's teams) are locked like a read-only
    // work order, with their own message; other workflows keep the work order's lock as is.
    const renderSectionItem = useCallback(({ item, section }) => {
      const isViewOnly = !isReadOnly && isViewOnlyWorkflow(section?.wf, viewOnlyIds);
      return (
      <SectionRenderItems
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        assignmentId={assignmentId}
        jobStatus={jobStatus}
        isReadOnly={isReadOnly || isViewOnly}
        onReadOnlyPress={isViewOnly ? showViewOnlyMessage : onReadOnlyPress}
      />
      );
    }, [
      assignmentId,
      isReadOnly,
      jobStatus,
      navigation,
      onReadOnlyPress,
      route,
      sono,
      viewOnlyIds,
    ]);

    // When a section is pinned, its tall full header (F) is replaced in-list by
    // the fixed compact spacer (STICKY_COMPACT_H). That removes (F - compact) of
    // content height above the viewport, which would shift everything below up
    // ("the whole list jumps"). We add exactly that back as top padding: both
    // edits sit above the viewport, so visible content stays put. The value is
    // stable while a section is pinned (it doesn't depend on the morph), so the
    // list never re-lays-out as the header expands/collapses.
    const pinnedFullHeaderH = compactStickyHeaderId
      ? fullHeaderHeightsRef.current[compactStickyHeaderId] || 0
      : 0;
    const stickyTopCompensation =
      pinnedFullHeaderH > 0
        ? Math.max(0, pinnedFullHeaderH - STICKY_COMPACT_H)
        : 0;

    const sectionListContentStyle = useMemo(() => ({
      flexGrow: workflows.length === 0 ? 1 : 0,
      paddingTop: stickyTopCompensation,
      paddingBottom: Platform.OS === 'ios' ? screenHeight * 0.1 : screenHeight * 0.27,
    }), [workflows.length, stickyTopCompensation, screenHeight]);

    return (
      <>
      {compactStickyHeaderId && (
  <Animated.View
    pointerEvents="box-none"
    style={[
      {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 999,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
        backgroundColor: themeColors.body,
        // backgroundColor: '#fff',
      },
      stickyOverlayAnimatedStyle,
    ]}>
    {/* Single layer, clipped to the animated height. The header content is
        ordered title → equipment name → tags/note; collapsing clips below the
        equipment name, expanding reveals the rest. Same content throughout, so
        nothing crossfades and nothing can ghost. */}
    <View style={styles.stickyClip}>
      <View
        onLayout={e => {
          const h = e.nativeEvent.layout.height;
          if (h > 0) {
            overlayFullH.value = h;
          }
        }}>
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
          inStickyOverlay={true}
          onCollapsedLayout={h => {
            if (h > 0) {
              overlayCollapsedH.value = h;
            }
          }}
        />
      </View>
    </View>
  </Animated.View>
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
            maxToRenderPerBatch={8}
            windowSize={21}
            removeClippedSubviews={false}
            updateCellsBatchingPeriod={50}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            scrollEventThrottle={16}
            onScroll={handleSectionScroll}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            keyboardShouldPersistTaps='handled'
            style={[WorkFlowStyles.mainView, { backgroundColor: themeColors.body }]}
            contentContainerStyle={sectionListContentStyle}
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
  stickyClip: { height: '100%', overflow: 'hidden' },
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
