import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toast from '../utils/Toast';
import { PanResponder, View, StyleSheet, useWindowDimensions, Pressable, ActivityIndicator, Alert } from 'react-native';
import { TabView } from 'react-native-tab-view';

import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Registry from '../screens/Registry/Registry';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import { BACKEND_TO_UI, completedStatus, LOCK_PARTS_WHEN_WO_LOCKED, notesTagsTypes, ORIGINALWOMASTERFIELDS, WORK_ORDER_DETAILS, Status/*, TOP_TABS_NAVIGATION*/ } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';

import CustomTabBar from './TopTabsTabBar';
import { BodySurface, useThemeColors } from '../theme';
import { top_tabs_test_ids } from '../utils/AutomationTestId';
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb, resolveLabourUiStatus } from '../services/StatusChangeService';
import { isDepartureStatusInDb } from '../utils/statusReferenceTypes';
import useRegistryStore from '../store/RegistryStore';
import PartsCancelDiscardModal from '../screens/Parts/modal/PartsCancelDiscardModal';
// import LunchUpdateModal from '../screens/workflow/WorkFlowModals/LunchUpdateModal';
// import { fetchDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
// import { SubNavigation } from '../navigation/SubNavigation';
import useLabourStore, { useIsLabourHalted } from '../components/TopDetailLabour/LabourStore';
import LunchWoDetails from '../screens/workorderdetails/LunchWoDetails';
import { isTablet } from '../utils/Responsive';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { getRolePermission } from '../utils/rolePermissions';
import { getRemoteDownload, getRemoteDownloadResult, holdRemotePreview, isRemotePreviewKey, releaseRemotePreview } from '../screens/workorder/workorder/workOrderUtils/RemoteWorkOrderPreview';
import { getReadOnlyParams } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import WoSignatureHost from '../components/signature/WoSignatureHost';
import { useWoCompletionSignatureMissing, useWoSignatureMissing, useWoSignatureStore } from '../store/WoSignatureStore';
import { WorkflowTabVisibleProvider } from '../screens/workflow/WorkflowContext';
import { useSubscribedPackagesStore } from '../store/globalStore';
import Walkthrough from '../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../components/organisms/walkthrough/walkthroughRegistry';
import { WORK_ORDER_DETAILS_TOUR_ID, WORK_ORDER_DETAILS_WALKTHROUGH_STEPS } from '../screens/workorderdetails/WorkOrderDetailsWalkthrough';
import { WORKFLOWS_TOUR_ID } from '../screens/workflow/WorkFlowWalkthrough';
import { MEDIA_TOUR_ID } from '../screens/library/LibraryWalkthrough';
import { REGISTRY_TOUR_ID } from '../screens/Registry/RegistryWalkthrough';

// The page tour each tab runs; the header (DynamicHeader) registers its title
// and actions for the active tab's tour, since they change with the tab.
const TAB_TOUR_IDS = {
  details: WORK_ORDER_DETAILS_TOUR_ID,
  workflow: WORKFLOWS_TOUR_ID,
  media: MEDIA_TOUR_ID,
  registry: REGISTRY_TOUR_ID,
};
import { renameText } from '../Hooks/usePageNames';

const PREVIEW_DOWNLOAD_TIMEOUT_MS = 15000;

// --------------------------------------------------

// Details and Workflows are drawn on the tenant's body colour, as web
// (--bodycolor): each paints its own background and BodySurface repaints the
// text and icons on it. Media and Registry are not themed yet.
const WorkdetailsComponent = React.memo(({ params, navigation, syncFlag, isReadOnly, isWoCompleted, isGeneralLockdown, onReadOnlyPress, isPreviewPending }) => (
  <BodySurface>
    <WorkOrderDetails route={{params}} navigation={navigation} syncFlag={syncFlag} isPreviewPending={isPreviewPending} isReadOnly={isReadOnly} isWoCompleted={isWoCompleted}   isGeneralLockdown={isGeneralLockdown} onReadOnlyPress={onReadOnlyPress} />
  </BodySurface>
));

const WorkFlowComponent = React.memo(({ params, navigation, isReadOnly, onReadOnlyPress, walkthroughEnabled }) => {
  const themeColors = useThemeColors();
  return (
    <View style={{marginTop:10,flex:1}}>
      {/* The gap above the list is body colour too (the tab view's own
          background stays white for Media and Registry). */}
      <View style={[StyleSheet.absoluteFillObject, {top: -10, backgroundColor: themeColors.body}]} />
      <BodySurface>
        <WorkFlow
          route={{ params }}
          navigation={navigation}
          isReadOnly={isReadOnly}
          onReadOnlyPress={onReadOnlyPress}
          walkthroughEnabled={walkthroughEnabled}
        />
      </BodySurface>
    </View>
  );
});

const LibraryComponent = ({ params, navigation, isReadOnly, onReadOnlyPress, walkthroughEnabled }) => (
  <Library route={{params}} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={onReadOnlyPress} walkthroughEnabled={walkthroughEnabled} />
);

// --------------------------------------------------

const TopTabsNavigation = ({ route, navigation }) => {
const { workorderPreferences } = route.params;
const customerNameField = workorderPreferences?.find(item => item.master_field === ORIGINALWOMASTERFIELDS.CUSTOMERNAME) || {};
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  const layout = useWindowDimensions();
  // The tab bar and the labour status strip sit on the body colour, as web.
  const themeColors = useThemeColors();


  // workOrders.view is a module-wide master switch, sibling to list/details -
  // both must be true for the WO details screen to be reachable.
  const canViewWorkOrderDetails = getRolePermission('workOrders.view') && getRolePermission('workOrders.details.view');
  const canViewWorkflowTab = getRolePermission('workOrders.details.tabs.workflows.view');
  const canViewMediaCenterTab = getRolePermission('workOrders.details.tabs.mediaCenter.view');
  const canViewRegistryTab = getRolePermission('workOrders.details.tabs.registry');

  const iconSizeValue = 24;

  const tabIconDimensions = {
    width: iconSizeValue,
    height: iconSizeValue,
    style: styles.iconStyle,
  };

  const [title, setTitle] = useState(WORK_ORDER_DETAILS);
  // Seeded from the route so the first render's header isn't "Work Order #undefined".
  const [params, setParams] = useState(() => route?.params?.params ?? route?.params ?? {});

  // const isReadOnly = params?.isReadOnly ?? false;
  // const prevAssignment = params?.prevAssignment ?? {};
  // const [guardModalVisible, setGuardModalVisible] = useState(false);
  // const handleReadOnlyPress = useCallback(() => setGuardModalVisible(true), []);


  // const handleLunchStatusPush = async prevAssign => {
  //   try {
  //     const navWoData = await fetchDetails(
  //       prevAssign?.work_order_id,
  //       prevAssign?.customerId,
  //       params?.interfacenumber,
  //       prevAssign?.status || '',
  //       prevAssign?.assignment_id,
  //       prevAssign?.reference_type,
  //     );
  //
  //     const navAssignmentId = navWoData?.assignmentId;
  //     if (navAssignmentId) {
  //       const storeState = useWorkOrderListStore.getState();
  //       const existsInStore = storeState.assignments[String(navAssignmentId)];
  //       if (!existsInStore) {
  //         storeState.addAssignmentWithDetails(navWoData);
  //       }
  //     }
  //
  //     SubNavigation({
  //       to: TOP_TABS_NAVIGATION,
  //       params: {
  //         sono: navWoData?.id,
  //         interfacenumber: navWoData?.interfacenumber,
  //         custNo: prevAssign?.customerId,
  //         customerName: navWoData?.Customer?.name,
  //         customerDesc: navWoData?.Customer?.description || '',
  //         cookies: '',
  //         attachment: navWoData?.attachments,
  //         woObject: navWoData,
  //         woName: navWoData?.name || '',
  //         screen: Strings.DETAILS,
  //         assignmentId: navWoData?.assignmentId,
  //       },
  //       navigation,
  //     });
  //   } catch (error) {
  //     console.error('Error navigating to previous assignment:', error);
  //   } finally {
  //     setGuardModalVisible(false);
  //   }
  // };

  const IS_LARGE_SCREEN = layout.width > 500;

  const initialAssignmentId = route?.params?.params?.assignmentId ?? route?.params?.assignmentId;

  const forwardedAssignmentId = useWorkOrderListStore(
    state => state.forwardedAssignmentIds?.[String(initialAssignmentId)],
  );

  useEffect(() => {
    if (!forwardedAssignmentId) return;
    const newWoId = useWorkOrderListStore.getState().assignments[forwardedAssignmentId]?.woId;
    const interfaceNumber = useWorkOrderListStore.getState().workOrdersById[forwardedAssignmentId]?.interfacenumber;

    setParams(prev => ({
      ...prev,
      ...(newWoId ? { sono: newWoId } : {}),
      ...(interfaceNumber ? { interfacenumber: interfaceNumber } : {}),
      assignmentId: forwardedAssignmentId,
    }));
  }, [forwardedAssignmentId]);

  // Opened on a date-filter / search preview (not on the device yet): its download is already
  // running. When it lands, the real ids go into the route params once and the tabs remount on
  // them (see tabViewKey).
  // If the download fails, go back to the list.
  // While the download runs the screen can't be left (see the beforeRemove guard); this lets the
  // failure / timeout paths through.
  const canLeavePreviewRef = useRef(false);

  useEffect(() => {
    if (!isRemotePreviewKey(initialAssignmentId)) return;
    let active = true;
    // Keeps the preview in the store until the real ids are in, so Info never blanks mid-swap.
    holdRemotePreview(initialAssignmentId);

    const leavePreview = () => {
      canLeavePreviewRef.current = true;
      navigation.goBack();
    };

    // The download keeps running in the background; if it lands later it is in the list.
    const timeoutId = setTimeout(() => {
      if (!active) return;
      active = false;
      Alert.alert(
        'Download is taking too long',
        renameText('This work order could not be downloaded in time. Please check your connection and try again.'),
        [{ text: 'OK', onPress: leavePreview }],
        { cancelable: false },
      );
    }, PREVIEW_DOWNLOAD_TIMEOUT_MS);

    const applyDownloaded = async assignmentKey => {
      if (!active) return;
      clearTimeout(timeoutId);
      if (!assignmentKey) {
        // downloadRemoteWorkOrder has already alerted why.
        leavePreview();
        return;
      }
      const { workOrdersById, assignments, customersById } = useWorkOrderListStore.getState();
      const woObject = workOrdersById[assignmentKey];
      const customer = customersById[assignments[assignmentKey]?.customerId];
      let readOnlyParams = {};
      try {
        readOnlyParams = await getReadOnlyParams(subscribedPackages, assignmentKey, woObject?.id);
      } catch (e) {
        console.error('getReadOnlyParams failed, continuing without readOnly check:', e);
      }
      if (!active) return;
      navigation.setParams({
        sono: woObject?.id,
        woId: woObject?.id,
        interfacenumber: woObject?.interfacenumber,
        assignmentId: assignmentKey,
        woObject,
        woName: woObject?.name || '',
        attachment: woObject?.attachments,
        custNo: customer?.id,
        custId: customer?.id,
        customerName: customer?.name,
        customerDesc: customer?.description || '',
        // ProcessTechDataSync just synced this work order from the ERP; the details screen skips its
        // landing sync for it. Tied to the id so it can't leak to another work order.
        justDownloadedSono: woObject?.id,
        ...readOnlyParams,
      });
    };

    const downloadedKey = getRemoteDownloadResult(initialAssignmentId);
    const pendingDownload = getRemoteDownload(initialAssignmentId);
    if (downloadedKey) applyDownloaded(downloadedKey);
    else if (pendingDownload) pendingDownload.then(applyDownloaded);
    else applyDownloaded(null);

    return () => {
      active = false;
      clearTimeout(timeoutId);
      releaseRemotePreview(initialAssignmentId);
    };
  }, [initialAssignmentId, navigation, subscribedPackages]);

  // ---------- params sync ----------
  useEffect(() => {
      setParams(route?.params?.params ?? route?.params);
      fetchTimeSheetData(route?.params?.params ?? route?.params);
  }, [route?.params]);

  const fetchTimeSheetData = async (params) => {
    const { setLabourStatus, setLunchLabourStatus } = useLabourStore.getState();
    const isLunchTaskLocal = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
    const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(params?.sono || params?.interfacenumber, params?.assignmentId || params?.woObject?.assignmentId, isLunchTaskLocal);
    if( isLunchTaskLocal){
     setLunchLabourStatus(BACKEND_TO_UI[dbLabourTimeSheet[0]?.status?.toUpperCase() || params?.woObject?.status?.toUpperCase()] || '');
    } else{
      setLabourStatus({
      currentLabourStatus: resolveLabourUiStatus(
        dbLabourTimeSheet[0] ?? {
          assignment_status: params?.woObject?.assignStatus,
          is_departure_status: await isDepartureStatusInDb(params?.woObject?.assignStatus),
        },
      ),
      isWfStarted: dbLabourTimeSheet[0]?.is_started_workflow || 1
    });
    }
    
  }

  // When navigating to this screen with a specific tab (e.g. from Library footer),
  // the component may already be mounted so useState won't re-initialize.
  // This effect keeps the active tab in sync with route.params.screen changes.
  useEffect(() => {
    const screen = route?.params?.screen;
    if (!screen || !routes?.length) return;
    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );
    if (foundIndex !== -1) {
      setIndex(foundIndex);
    }
  }, [route?.params?.screen, routes]);

  
  // ---------- status handler ----------


  // ---------- routes ----------
  const isLunchTask = Boolean(
    params?.woObject?.isTaskLunch ??
    params?.woObject?.Technician?.reference_type ===
    notesTagsTypes.unapplied_time
  );

  const routes = useMemo(() => {
    if (params && isLunchTask) return [{ key: 'details', title: Strings.DETAILS, labelPath: 'workOrders.details.tabs.info' }];
    const base = [
      { key: 'details', title: Strings.DETAILS, labelPath: 'workOrders.details.tabs.info' },
      // labelPath: the tab's permission node; its sponsor name shows as the label (TopTabsTabBar).
      ...(canViewWorkflowTab ? [{ key: 'workflow', title: Strings.WORKFLOW, labelPath: 'workOrders.details.tabs.workflows' }] : []),
      ...(canViewMediaCenterTab ? [{ key: 'media', title: Strings.MEDIACENTER2, labelPath: 'workOrders.details.tabs.mediaCenter' }] : []),
    ];

    if (subscribedPackages?.hasVisualTechParts && canViewRegistryTab) {
      base.push({ key: 'registry', title: Strings.REGISTRY, labelPath: 'workOrders.details.tabs.registry' });
    }

    return base;
  }, [subscribedPackages, params, canViewWorkflowTab, canViewMediaCenterTab, canViewRegistryTab]);


  const goToWorkflowTab = useCallback(() => {
    const workflowIndex = routes.findIndex(r => r.key === 'workflow');
    if (workflowIndex !== -1) {
      setIndex(workflowIndex);
    }
  }, [routes]);


  // ---------- initial index (MATCH BY TITLE) ----------
  const initialIndex = useMemo(() => {
    const screen = route?.params?.screen;

    if (!screen || !routes?.length) return 0;

    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );

    return foundIndex !== -1 ? foundIndex : 0;

  }, [routes, route?.params?.screen]);

  const [index, setIndex] = useState(initialIndex);

  // ---------- registry unsaved-changes guard ----------
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [pendingIndex, setPendingIndex] = useState(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastMessage = useLabourStore(state => state.toastMessage);
  const laburStatusHalt = useIsLabourHalted();

  const currentAssignmentId = params?.assignmentId || params?.woObject?.assignmentId;
  // Still on a preview while its download finishes: Details shows its Info from the preview, read-only;
  // everything else waits for the real ids.
  const isPreviewPending = isRemotePreviewKey(currentAssignmentId);

  // Header back arrow, Android back and the swipe-back gesture all wait for the download.
  useEffect(() => {
    if (!isPreviewPending) return undefined;
    return navigation.addListener('beforeRemove', event => {
      if (!canLeavePreviewRef.current) event.preventDefault();
    });
  }, [navigation, isPreviewPending]);
  const tabViewKey = currentAssignmentId;
  const woStatus = useWorkOrderListStore(state => state.workOrdersById[currentAssignmentId]?.status);
  const isWoCompleted = completedStatus.includes(woStatus);
  
  // General lockdown (labour halted / WO completed) blocks everything with no
  // exceptions. The signature gate is narrower — DetailInfoSection carves the
  // pencil + memory-board icons out of it — so keep the two reasons distinguishable.
  // The signature flow itself (loading, auto-prompt, pad) lives in WoSignatureHost.
  const isGeneralLockdown = laburStatusHalt || isWoCompleted;
  // null = not checked yet, true = the current status's required signature is missing.
  const signatureMissing = useWoSignatureMissing(params?.sono);
  const signatureLocked = !isGeneralLockdown && signatureMissing === true;
  const isReadOnly = isGeneralLockdown || signatureLocked;
  // Completed (e.g. COMPL from an ERP refresh) without the signature its completing status needs.
  const completionSignatureMissing = useWoCompletionSignatureMissing(params?.sono);

  // Page tour of the Details tab. It waits until the work order is on the
  // device and no signature prompt is due (WoSignatureHost opens one itself),
  // and closes if the user moves to another tab.
  const tabsTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'tabs');
  const laborTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'labor');
  const detailsTourReady = !isPreviewPending && signatureMissing !== true && !completionSignatureMissing;
  const detailsTourEnabled = !!params && !isLunchTask && index === 0;
  // The other tabs mount their own tours (WorkFlow, Library, Registry); each
  // runs only while its tab is the active one, and waits like Details does.
  const activeTabKey = routes[index]?.key;
  const tabTourEnabled = key => detailsTourReady && !isLunchTask && activeTabKey === key;
  const workflowTourEnabled = tabTourEnabled('workflow');
  const mediaTourEnabled = tabTourEnabled('media');
  const registryTourEnabled = tabTourEnabled('registry');
  const headerTourId = TAB_TOUR_IDS[activeTabKey] ?? WORK_ORDER_DETAILS_TOUR_ID;

  const handleReadOnlyHalt = useCallback(() => {
    if (signatureLocked || completionSignatureMissing) {
      useWoSignatureStore.getState().promptWoSignatureRequired(params?.sono);
      return;
    }
    const message = isWoCompleted
      ? renameText('This work order is completed.')
      : 'The assignment is inactive. Navigate to an active assignment.';
    useLabourStore.getState().setToastMessage(message);
  }, [isWoCompleted, signatureLocked, completionSignatureMissing, params?.sono]);

  useEffect(() => {
    if (!toastMessage) return;
    setToastVisible(true);
    // The view-only workflow notice is brief; every other toast keeps its 10 seconds.
    const toastDurationMs = toastMessage === Strings.WORKFLOW_NOT_IN_TEAM ? 2000 : 10000;
    const timer = setTimeout(() => {
      setToastVisible(false);
      useLabourStore.getState().setToastMessage('');
    }, toastDurationMs);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const hasUnsavedCartChanges = useRegistryStore(state =>
    Object.values(state.RegistrycartCounter || {}).some(item => item?.isChange === true)
  );
  const RegistryHandleBulkDataCartCounter = useRegistryStore(state => state.RegistryHandleBulkDataCartCounter);

  const registryTabIndex = routes.findIndex(r => r.key === 'registry');

  const hasRegistryUnsavedChanges = registryTabIndex !== -1 && hasUnsavedCartChanges;

  // Keep fresh values accessible inside the stable PanResponder callbacks
  const guardStateRef = useRef({ index, registryTabIndex, hasRegistryUnsavedChanges, totalRoutes: routes.length });
  useEffect(() => {
    guardStateRef.current = { index, registryTabIndex, hasRegistryUnsavedChanges, totalRoutes: routes.length };
  }, [index, registryTabIndex, hasRegistryUnsavedChanges, routes.length]);

  // Created once — reads from guardStateRef so it never goes stale
  const swipeGuard = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => {
        const { index: i, registryTabIndex: ri, hasRegistryUnsavedChanges: hasChanges } = guardStateRef.current;
        if (!(i === ri && hasChanges)) return false;
        return Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy);
      },
      onPanResponderGrant: (_, { dx }) => {
        const { index: i, totalRoutes } = guardStateRef.current;
        const target = dx > 0 ? i - 1 : i + 1;
        if (target >= 0 && target < totalRoutes) setPendingIndex(target);
        setDiscardModalVisible(true);
      },
    })
  ).current;

  const handleIndexChange = (newIndex) => {
    setIndex(newIndex);
  };

  const handleDiscardConfirm = () => {
    RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
    setDiscardModalVisible(false);
    if (pendingIndex !== null) {
      setIndex(pendingIndex);
      setPendingIndex(null);
    }
  };

  const handleDiscardCancel = () => {
    setDiscardModalVisible(false);
    setPendingIndex(null);
  };

  // ---------- render scene ----------
const renderScene = useCallback(
  ({ route }) => {
    const isLunchTask = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );

    if (!params || Object.keys(params).length === 0) {
      return null; // wait until params are ready
    }

    let content;
    if (isPreviewPending && route.key !== 'details') {
      content = (
        <View style={styles.previewLoader}>
          <ActivityIndicator size="large" color={Colors.blue7} />
        </View>
      );
    } else if (route.key === 'details' && isPreviewPending) {
      content = <WorkdetailsComponent params={params} navigation={navigation} isPreviewPending isReadOnly isWoCompleted={false} isGeneralLockdown onReadOnlyPress={undefined} />;
    } else if (route.key === 'details' && isLunchTask) {
      content = <LunchWoDetails route={{params}} navigation={navigation} />;
    } else {
      switch (route.key) {
        case 'details':
          content = <WorkdetailsComponent params={params} navigation={navigation} isReadOnly={false} isWoCompleted={isWoCompleted} isGeneralLockdown={isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'workflow':
          content = <WorkFlowComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} walkthroughEnabled={workflowTourEnabled} />;
          break;
        case 'media':
          content = <LibraryComponent params={params} navigation={navigation} isReadOnly={isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} walkthroughEnabled={mediaTourEnabled} />;
          break;
        case 'registry':
          content = <Registry route={{ params }} navigation={navigation} isReadOnly={LOCK_PARTS_WHEN_WO_LOCKED && isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} walkthroughEnabled={registryTourEnabled} />;
          break;
        default:
          return null;
      }
    }

    return (
      <View style={{ flex: 1 }}>
        {content}
      </View>
    );
  },
  [params, navigation, isPreviewPending, isReadOnly, isGeneralLockdown, handleReadOnlyHalt, isWoCompleted, workflowTourEnabled, mediaTourEnabled, registryTourEnabled]);

  // ---------- title sync ----------
  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  useEffect(() => {
    if (!canViewWorkOrderDetails) {
      navigation.goBack();
    }
  }, [canViewWorkOrderDetails]);

  if (!canViewWorkOrderDetails) {
    return null;
  }

  return (
    <View style={styles.MainView} {...swipeGuard.panHandlers}>

      <DynamicHeader
        title={title}
        route={params}
        sono={params?.sono}
        assignmentId={params?.assignmentId || params?.woObject?.assignmentId}
        navigation={navigation}
        customerNameField={customerNameField}
        onGoToWorkflow={goToWorkflowTab}
        isReadOnly={isGeneralLockdown || isPreviewPending}
        isWorkflowLocked={signatureLocked}
        onReadOnlyPress={isPreviewPending ? undefined : handleReadOnlyHalt}
        walkthroughTourId={headerTourId}
      />

      <WorkflowTabVisibleProvider value={routes[index]?.key === 'workflow'}>
      <TabView
        key={tabViewKey}
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={handleIndexChange}
        initialLayout={{ width: layout.width }}
        lazy
        swipeEnabled={!(index === registryTabIndex && hasRegistryUnsavedChanges)}
        renderTabBar={(props) => {
          const guardedJumpTo = (key) => {
            const newIndex = routes.findIndex(r => r.key === key);
            if (index === registryTabIndex && hasRegistryUnsavedChanges && newIndex !== registryTabIndex) {
              setPendingIndex(newIndex);
              setDiscardModalVisible(true);
            } else {
              props.jumpTo(key);
            }
          };
          return (
          <View>
           {!isLunchTask && (
            <View ref={tabsTourRef} collapsable={false} style={[styles.tabBarShadowParent, { backgroundColor: themeColors.body }]}>
              <CustomTabBar
                {...props}
                jumpTo={guardedJumpTo}
                iconProps={tabIconDimensions}
                isLargeScreen={IS_LARGE_SCREEN}
                tabTestID={top_tabs_test_ids.work_order_top_tab}
              />
            </View>
            )}

             {/* STATUS WITHOUT SHADOW */}
            {subscribedPackages?.hasVisualTechLabor && props.navigationState.index === 0 && (
              <View>
                <View ref={laborTourRef} collapsable={false} style={[styles.statusBox, { backgroundColor: themeColors.body }, isPreviewPending && styles.statusBoxPending]} pointerEvents={isPreviewPending || isWoCompleted || signatureMissing == null ? 'none' : 'auto'}>
                  <BodySurface>
                    <LabourStatusFilter
                      initialParams={route?.params?.params ?? route?.params}
                      navigation={navigation}
                      onGoToWorkflow={goToWorkflowTab}
                      signatureMissing={signatureLocked}
                      onSignatureRequired={handleReadOnlyHalt}
                    />
                  </BodySurface>
                </View>
                {!isPreviewPending && !isWoCompleted && signatureMissing == null && (
                  <Pressable
                    testID={top_tabs_test_ids.work_order_labor_status_signature_guard}
                    accessible={true}
                    accessibilityLabel={top_tabs_test_ids.work_order_labor_status_signature_guard}
                    onPress={handleReadOnlyHalt}
                    style={StyleSheet.absoluteFillObject}
                  />
                )}
              </View>
            )}
          </View>
          );
        }}
        style={{ backgroundColor: Colors.white }}
      />
      </WorkflowTabVisibleProvider>

      {params && !isPreviewPending && (
        <TopSocketSyncHandler
          sono={params?.sono}
          customerId={params?.custNo}
          assignmentId={
            params?.assignmentId || params?.woObject?.assignmentId
          }
        />
      )}
      {/* isReadOnly && guardModalVisible && (
        <LunchUpdateModal
          modalVisible={guardModalVisible}
          handleModal={() => setGuardModalVisible(false)}
          title="Work Order in Progress"
          actions={[{ key: 'NAVIGATE', label: 'Navigate to' }]}
          onSelectStatus={handleLunchStatusPush}
          isPrevAssignment={prevAssignment}
        />
      ) */}

      {discardModalVisible && (
        <PartsCancelDiscardModal
          visible={discardModalVisible}
          onDiscard={handleDiscardConfirm}
          onCancel={handleDiscardCancel}
        />
      )}

      <WoSignatureHost
        sono={params?.sono}
        status={woStatus}
        customerName={params?.customerName}
        isGeneralLockdown={isGeneralLockdown}
        isWoCompleted={isWoCompleted}
        isPreviewPending={isPreviewPending}
      />

      <Toast visible={toastVisible} message={toastMessage} duration={30000} />

      <Walkthrough
        tourId={WORK_ORDER_DETAILS_TOUR_ID}
        steps={WORK_ORDER_DETAILS_WALKTHROUGH_STEPS}
        ready={detailsTourReady}
        enabled={detailsTourEnabled}
      />

      {/* Transparent: Info still shows the preview and the details spinner, but nothing on the
          screen (header included) takes a tap until the download lands. */}
      {isPreviewPending && (
        <View
          testID={top_tabs_test_ids.work_order_preview_download_blocker}
          accessibilityLabel={top_tabs_test_ids.work_order_preview_download_blocker}
          style={StyleSheet.absoluteFillObject}
          onStartShouldSetResponder={() => true}
        />
      )}
    </View>
  );
};

export default TopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  previewLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  iconStyle: {
    padding: 0,
    marginTop:isTablet() ? 5 :0
  },
  statusBoxPending: {
    opacity: 0.4,
  },
  statusBox: {
    width: '100%',
    backgroundColor: Colors.white,
    // marginTop: 5,
    // paddingHorizontal: 5,
    borderColor: '#e3e3e3',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#777',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabBarShadowParent: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 5,
  },
});