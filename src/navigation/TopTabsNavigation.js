import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toast from '../utils/Toast';
import { PanResponder, View, StyleSheet, useWindowDimensions/*, Pressable*/ } from 'react-native';
import { TabView } from 'react-native-tab-view';

import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Registry from '../screens/Registry/Registry';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import { increaseIconSize } from '../utils/Values';
import { BACKEND_TO_UI, completedStatus, notesTagsTypes, ORIGINALWOMASTERFIELDS, WORK_ORDER_DETAILS/*, TOP_TABS_NAVIGATION*/ } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';
import { useFontSize } from '../components/FontSizeContext';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import CustomTabBar from './TopTabsTabBar';
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb } from '../services/StatusChangeService';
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


// --------------------------------------------------

const WorkdetailsComponent = React.memo(({ params, navigation, syncFlag, isReadOnly, /*onReadOnlyPress*/ }) => (
  <WorkOrderDetails route={{params}} navigation={navigation} syncFlag={syncFlag} isReadOnly={isReadOnly} /*onReadOnlyPress={onReadOnlyPress}*/ />
));

const WorkFlowComponent = React.memo(({ params, navigation, isReadOnly, onReadOnlyPress }) => {
  return (
    <View style={{marginTop:10,flex:1}}>
      <WorkFlow
        route={{ params }}
        navigation={navigation}
        isReadOnly={isReadOnly}
        onReadOnlyPress={onReadOnlyPress}
      />
    </View>
  );
});

const LibraryComponent = ({ params, navigation }) => (
  <Library route={{params}} navigation={navigation} />
);

// --------------------------------------------------

const TopTabsNavigation = ({ route, navigation }) => {
const { workorderPreferences } = route.params;
const customerNameField = workorderPreferences?.find(item => item.master_field === ORIGINALWOMASTERFIELDS.CUSTOMERNAME) || {};
  const { iconSize } = useFontSize();
  const { subscribedPackages } = UseAppContext();
  const layout = useWindowDimensions();


  // workOrders.view is a module-wide master switch, sibling to list/details -
  // both must be true for the WO details screen to be reachable.
  const canViewWorkOrderDetails = getRolePermission('workOrders.view') && getRolePermission('workOrders.details.view');
  const canViewWorkflowTab = getRolePermission('workOrders.details.tabs.workflows.view');
  const canViewMediaCenterTab = getRolePermission('workOrders.details.tabs.mediaCenter.view');
  const canViewRegistryTab = getRolePermission('workOrders.details.tabs.registry');

  const iconSizeValue = increaseIconSize(24, iconSize);

  const tabIconDimensions = {
    width: iconSizeValue,
    height: iconSizeValue,
    style: styles.iconStyle,
  };

  const [title, setTitle] = useState(WORK_ORDER_DETAILS);
  const [params, setParams] = useState({});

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
      currentLabourStatus: BACKEND_TO_UI[dbLabourTimeSheet[0]?.status?.toUpperCase()] || 'Open',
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
    if (params && isLunchTask) return [{ key: 'details', title: Strings.DETAILS }];
    const base = [
      { key: 'details', title: Strings.DETAILS },
      ...(canViewWorkflowTab ? [{ key: 'workflow', title: Strings.WORKFLOW }] : []),
      ...(canViewMediaCenterTab ? [{ key: 'media', title: Strings.MEDIACENTER2 }] : []),
    ];

    if (subscribedPackages?.hasVisualTechParts && canViewRegistryTab) {
      base.push({ key: 'registry', title: Strings.REGISTRY });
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
  const woStatus = useWorkOrderListStore(state => state.workOrdersById[currentAssignmentId]?.status);
  const isWoCompleted = completedStatus.includes(woStatus);
  const isReadOnly = laburStatusHalt || isWoCompleted;

  const handleReadOnlyHalt = useCallback(() => {
    const message = isWoCompleted
      ? 'This work order is completed.'
      : 'The assignment is inactive. Navigate to an active assignment.';
    useLabourStore.getState().setToastMessage(message);
  }, [isWoCompleted]);

  useEffect(() => {
    if (!toastMessage) return;
    setToastVisible(true);
    const timer = setTimeout(() => {
      setToastVisible(false);
      useLabourStore.getState().setToastMessage('');
    }, 10000);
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
    if (route.key === 'details' && isLunchTask) {
      content = <LunchWoDetails route={{params}} navigation={navigation} />;
    } else {
      switch (route.key) {
        case 'details':
          content = <WorkdetailsComponent params={params} navigation={navigation} isReadOnly={isReadOnly} /*onReadOnlyPress={handleReadOnlyHalt}*/ />;
          break;
        case 'workflow':
          content = <WorkFlowComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'media':
          content = <LibraryComponent params={params} navigation={navigation} />;
          break;
        case 'registry':
          content = <Registry route={{ params }} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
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
  [params, navigation, isReadOnly, handleReadOnlyHalt]);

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
        // isReadOnly={isReadOnly}
        // onReadOnlyPress={handleReadOnlyPress}
      />

      <TabView
        key={params?.assignmentId || params?.woObject?.assignmentId}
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
            <View style={styles.tabBarShadowParent}>
              <CustomTabBar
                {...props}
                jumpTo={guardedJumpTo}
                iconProps={tabIconDimensions}
                isLargeScreen={IS_LARGE_SCREEN}
              />
            </View>
            )}

             {/* STATUS WITHOUT SHADOW */}
            {subscribedPackages?.hasVisualTechLabor && props.navigationState.index === 0 && (
              <View style={styles.statusBox}>
                {/* {isReadOnly ? (
                  <Pressable onPress={handleReadOnlyPress} style={{ width: '100%' }}>
                    <View pointerEvents="none">
                      <LabourStatusFilter
                        initialParams={route?.params?.params ?? route?.params}
                        navigation={navigation}
                        onGoToWorkflow={goToWorkflowTab}
                      />
                    </View>
                  </Pressable>
                ) : ( */}
                  <LabourStatusFilter
                    initialParams={route?.params?.params ?? route?.params}
                    navigation={navigation}
                    onGoToWorkflow={goToWorkflowTab}
                  />
                {/* )} */}
              </View>
            )}
          </View>
          );
        }}
        style={{ backgroundColor: Colors.white }}
      />

      {params && (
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
      <Toast visible={toastVisible} message={toastMessage} duration={30000} />
    </View>
  );
};

export default TopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  iconStyle: {
    padding: 0,
    marginTop:isTablet() ? 5 :0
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