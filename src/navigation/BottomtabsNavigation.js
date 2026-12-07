import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {
  ActivityIndicator,
  Platform,
  StatusBar,
  StyleSheet,
  Pressable,
  AppState,
  View,
  Text,
  Image,
} from 'react-native';
import {BottomTabBar, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import {confirmDiscardDashboardChanges} from '../screens/dashboard/dashboardUnsavedChanges';
import {useMobileDashboardAvailability} from '../screens/dashboard/useMobileDashboardAvailability';

import DashboardIcon from '../assets/Images/Dashboard.svg';
import DashboardOutlineIcon from '../assets/Images/DashboardOutline.svg';
import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import ClipBoardIcon from '../assets/Images/clipboard.svg';
import ClipBoardOutlineIcon from '../assets/Images/ClipBoardOutline.svg';
import ChatIcon from '../assets/Images/chat.svg';
import ChatOutlineIcon from '../assets/Images/ChatOutline.svg';

import {
  BOTTOM_TAB_NAVIGATION,
  BottomTabValues,
  COMMUNICATION,
  DRAWER_NAVIGATOR_ID,
  MEDIA_FILE,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {theme, SvgTint, useThemeColors} from '../theme';
import {ScaleLimit, HEADER_SCALE_LIMIT} from '../theme/ScaleLimit';
import {
  FlexProps,
} from '../utils/Values';
import moment from 'moment';
import {getCurrentTimeWithOffset, getUserFromStorageAsync} from '../services/LocalStorage';
import {SubNavigation} from './SubNavigation';
import {HandleModeChange} from '../utils/OrientationChange';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';
import {useWebSocket} from '../screens/WebSocket/WebSocketContext';
import {
  useRolePermission,
  useRolePermissionsReady,
} from '../utils/rolePermissions';
import {
  memoryBoardDeleteFunction,
  SocketChangesFunction,
  SocketDataDeleteFunction,
  SocketArrayDeleteFunction,
  hasLinkRelationEntry,
  SocketLinkRelationFunction,
} from '../components/SocketChanges';
import {useSocketInit} from '../screens/WebSocket/UseSocketInit';
import {runSync} from '../services/SyncClient';
import { upsertTimeSheet } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import {
  getModifiedWoByDate,
} from '../services/AuthService';
import { fetchOpenWoList } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { applyModifiedWoResponse } from '../services/ModifiedWoSync';
import { uploadTransactions } from '../services/TransactionUploader';
import { refreshRolePermissions } from '../services/permissionRefresh';
import useIsConnected from '../components/atoms/useIsConnected';
// Attachments are now synced after login - no need for individual sync calls
import { getWorkflowStepsWithAttachments } from '../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { isPdfViewerOpen } from '../services/PdfViewFlag';
import { reusable_component_test_ids } from '../utils/AutomationTestId';
import { useTimesheetClockInStore } from '../store/TimesheetClockInStore';
import { clockInOut } from '../services/StatusChangeService';
import VtLogo from '../assets/Images/vtLogo.png';
import CustomButton from '../components/atoms/CustomButton';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../sqlDatabase/LocalDbComponents/ClearAllData';
import { LogoutNavigation } from './SubNavigation';
import RNFS from 'react-native-fs';
import ReactNativeBlobUtil from 'react-native-blob-util';
import NetInfo from '@react-native-community/netinfo';
import LogOutIcon from '../assets/Images/logout-white.svg';
import { useGlobalSessionStore } from '../store/globalStore';
import { useWoListOrderStore } from '../screens/workorder/Store/WoListOrderStore';
import { runInitialWorkOrderSync } from '../services/InitialWorkOrderSync';

const Tab = createBottomTabNavigator();

// A bottom tab navigator with zero children throws ("Couldn't find any screens
// for the navigator"), so this placeholder keeps one screen mounted whenever
// the role grants none of the real tabs.
const NO_TABS_ROUTE = 'NoTabAccess';

const NoTabAccess = ({permissionsReady, onReturnToLogin}) => {
  // A filled button: the tenant's header colour, as on web.
  const themeColors = useThemeColors();
  return (
  <View style={styles.noAccessContainer}>
    {permissionsReady ? (
      <>
        <Text style={styles.noAccessText}>
          Your role does not have access to any of these sections.
        </Text>
        <SvgTint color={themeColors.headerText} surface={themeColors.header}>
          <CustomButton
            text="Return to Login"
            btnStyle={[styles.returnLoginButton, {backgroundColor: themeColors.header}]}
            textStyle={[styles.returnLoginButtonText, {color: themeColors.headerText}]}
            onClick={onReturnToLogin}
            testID={reusable_component_test_ids.bottomtab_no_access_return_login}
            SvgIcon={LogOutIcon}
            iconStyle={styles.returnLoginIcon}
          />
        </SvgTint>
      </>
    ) : (
      <ActivityIndicator size="large" color={themeColors.tertiary} />
    )}
  </View>
  );
};

// The tab bar is chrome with a fixed height: its icons follow the size
// settings only up to HEADER_SCALE_LIMIT, like the header bars.
const renderLimitedTabBar = tabBarProps => (
  <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
    <BottomTabBar {...tabBarProps} />
  </ScaleLimit>
);

// Pull windows start 2 minutes early so a write committed just before the
// outage was noticed (or with slight clock skew) is not missed.
const withSyncOverlap = since =>
  moment(since, 'YYYY-MM-DD HH:mm:ssZ')
    .subtract(2, 'minutes')
    .format('YYYY-MM-DD HH:mm:ssZ');

const BottomtabsNavigation = ({navigation, _route}) => {

  const {isCommunicationTabEnable, handleResetAppContext, isInitialLogin, handleSetInitialLogin} = UseAppContext();

  // First-login work order sync (timesheets, equipment, the attachments the
  // work order cards show offline). Started here, not in the Work Orders tab:
  // the tabs are lazy, so landing on the Dashboard and going offline before
  // opening Work Orders used to skip it. Runs once per login - the flag is
  // cleared here and only Login sets it.
  useEffect(() => {
    if (!isInitialLogin) return;
    runInitialWorkOrderSync().catch(error =>
      console.warn('[BottomTabs] initial work order sync failed', error?.message),
    );
    handleSetInitialLogin(false);
  }, [isInitialLogin, handleSetInitialLogin]);
  // Read reactively: permissions rehydrate from AsyncStorage and are refetched
  // after login/pin unlock, both of which resolve after this mounts.
  const permissionsReady = useRolePermissionsReady();
  const canViewFileRoom = useRolePermission('fileRoom.view');
  const canViewCommunication = useRolePermission('communication.view');
  // workOrders.view is a module-wide master switch, sibling to list/details -
  // both must be true for any WO surface to be reachable. Kept as separate
  // hook calls so neither read is short-circuited away between renders.
  const canViewWorkOrders = useRolePermission('workOrders.view');
  const canViewWorkOrderList = useRolePermission('workOrders.list.view');
  const canViewWorkOrdersList = canViewWorkOrders && canViewWorkOrderList;
  // Same flag visual-tech-web gates its Dashboard menu tab on.
  const canViewDashboard = useRolePermission('dashboard.view');

  // With the Dashboard tab the app opens on it - when online. The
  // dashboard needs the network and Work Orders works offline, so a start
  // with no signal opens on Work Orders instead (Dashboard stays first and
  // can still be opened). Asked of NetInfo once, directly: the app's
  // useIsConnected reads "offline" until its first check lands, which would
  // send everyone to Work Orders. The tabs mount once it answers (a few ms),
  // since initialRouteName only counts at mount.
  const [startedOnline, setStartedOnline] = useState(null);
  useEffect(() => {
    let cancelled = false;
    NetInfo.fetch()
      .then(state => {
        if (!cancelled) {
          setStartedOnline(!!state.isConnected && state.isInternetReachable !== false);
        }
      })
      .catch(() => !cancelled && setStartedOnline(false));
    return () => {
      cancelled = true;
    };
  }, []);
  // The Dashboard tab needs dashboard.view AND at least one Mobile View board
  // granted to this user - without a board it would only ever say "No mobile
  // dashboard has been set up". null while that's being checked.
  const hasMobileBoards = useMobileDashboardAvailability(canViewDashboard, startedOnline);
  const showDashboardTab = canViewDashboard && hasMobileBoards === true;
  const landOnDashboard = startedOnline === true && showDashboardTab;

  const hasAnyTab =
    canViewWorkOrdersList ||
    (isCommunicationTabEnable && canViewCommunication) ||
    canViewFileRoom ||
    showDashboardTab;

  // The tabs mount once the start decision can be made - connectivity known,
  // and the board check answered when there is one to make (capped at a few
  // seconds, see useMobileDashboardAvailability) - because initialRouteName
  // only counts at mount. After that they stay mounted.
  const tabsMountedRef = useRef(false);
  if (
    startedOnline !== null &&
    (!canViewDashboard || hasMobileBoards !== null)
  ) {
    tabsMountedRef.current = true;
  }

  // initialRouteName covers permissions already loaded when the tabs mount;
  // when they arrive a moment later the tab is selected once then - but only
  // while the tabs themselves are on screen, so a screen opened on top at
  // launch (a notification's work order) is never pulled out from under the
  // user.
  const landedOnDashboardRef = useRef(false);
  useEffect(() => {
    if (
      landedOnDashboardRef.current ||
      !permissionsReady ||
      startedOnline === null ||
      (canViewDashboard && hasMobileBoards === null)
    ) {
      return;
    }
    landedOnDashboardRef.current = true;
    if (landOnDashboard && navigation?.isFocused?.()) {
      navigation.navigate(BOTTOM_TAB_NAVIGATION, {screen: Strings.DASHBOARD});
    }
  }, [permissionsReady, startedOnline, canViewDashboard, hasMobileBoards, landOnDashboard, navigation]);
  const logout = useGlobalSessionStore((state)=> state.logout)

  // Drawer swipe is disabled by default (DrawerNavigation) to avoid conflicting
  // with horizontal gestures elsewhere in the app — enable it only while the
  // bottom tabs are on screen, regardless of which tab is active, so swiping
  // from the left edge opens the drawer. This navigator is itself the single
  // Drawer.Screen (see DrawerNavigation.js), but other app screens are pushed
  // as siblings of the Drawer in the root stack, so looking up the Drawer by
  // id (rather than a bare getParent()) stays correct if that nesting changes.
  useFocusEffect(
    useCallback(() => {
      const drawerNavigation = navigation.getParent(DRAWER_NAVIGATOR_ID);
      drawerNavigation?.setOptions({swipeEnabled: true});
      return () => drawerNavigation?.setOptions({swipeEnabled: false});
    }, [navigation]),
  );
  const {saveFlagForSocketRender} = useWebSocket();
  const dynamicSize = 25;
  const iconSizeValue = {width: dynamicSize, height: dynamicSize}
  // The focused tab is the active nav state, which web paints in the tenant's
  // tertiary colour; the tab bar itself stays white.
  const themeColors = useThemeColors();
  const renderActiveTabIcon = Icon => (
    <SvgTint color={themeColors.tertiary} surface={Colors.white}>
      <Icon {...iconSizeValue} />
    </SvgTint>
  );
  const pullServerChangesRef = useRef(null);
  const isConnected = useIsConnected();
  const {initializeSocket, disconnectSocket, routeUpdateEvent} = useSocketInit(async data => {
    let socketData = false;
    if (hasLinkRelationEntry(data)) {
      await SocketLinkRelationFunction(data, saveFlagForSocketRender);
    } else if (typeof data === 'object' && data?.operation === 'DELETE') {
      if(data?.tableName === 'recent_view'){
        await memoryBoardDeleteFunction(
          data,
          data?.objects[0]?.recent_view_id,
          saveFlagForSocketRender,
        );
      }else{
        await SocketDataDeleteFunction(data, saveFlagForSocketRender);
      }
    } else if (
      Array.isArray(data) &&
      data[0]?.operation === 'DELETE' &&
      (data[0]?.tableName === 'attachment' || data[0]?.tableName === 'attachment_link')
    ) {
      // Bundled fan-out delete, e.g. [{tableName:'attachment', operation:'DELETE', ...},
      // {tableName:'attachment_link', operation:'DELETE', ...}] — the delete-side counterpart
      // of the insert fan-out shape handled by SocketChangesFunction's attachment_link scan.
      await SocketArrayDeleteFunction(data, saveFlagForSocketRender);
    } else if (
      data[0].length > 0 && // Ensure the nested array has data
      data[0][0]?.tableName === 'work_order_workflow'
    ) {
      // Step 1: Separate batches
      const multiObjectBatches = data.filter(batch => batch.length > 1);
      const singleObjectBatches = data.filter(batch => batch.length === 1);

      // Step 2: Process multi-object batches first
      for (const dataBatch of multiObjectBatches) {
        socketData = await SocketChangesFunction(dataBatch);
      }

      // Step 3: Then process single-object batches
      for (const dataBatch of singleObjectBatches) {
        socketData = await SocketChangesFunction(dataBatch);
      }
      socketData && (await saveFlagForSocketRender({flag: true, data}));
    } else if (data?.[0]?.tableName === 'timesheet' || data?.[0]?.tableName === 'activity_line') {
      const socketBatch = data?.[0];
      const tableName = socketBatch?.tableName;
      const objects = socketBatch?.objects || [];

      // Process each object in the batch
      for (const obj of objects) {
        if (tableName === 'activity_line' && obj?.uuid_id == null) {
          continue;
        }
        await upsertTimeSheet({
          [tableName]: obj, // Wrap in the expected structure
        });
      }
      await saveFlagForSocketRender({flag: true, data});
    } else {
      await SocketChangesFunction(data, saveFlagForSocketRender);
      // (await saveFlagForSocketRender({flag: true, data}));
    }
  },
  // Pull the current scope whenever pushed events cannot have kept us honest:
  // after an offline stretch (reconnect), after the app was backgrounded, and
  // at local midnight, when the day's work changes although no row did.
  async ({reason, since}) => {
    if (reason !== 'reconnect') return;
    try {
      // No `since` when this socket was rebuilt instead of reconnected (iOS
      // tears it down on every 'inactive', e.g. opening Control Center to
      // toggle Wi-Fi) — still drain any window an offline pull left queued.
      await pullServerChangesRef.current?.(since ? withSyncOverlap(since) : null);
    } catch (err) {
      console.warn(`Resync (${reason}) failed:`, err?.message);
    }
  });

// ── Clock-in toast ────────────────────────────────────────────────
const pendingClockIn = useTimesheetClockInStore(state => state.pendingClockIn);
const setPendingClockIn = useTimesheetClockInStore(state => state.setPendingClockIn);
const [showClockInToast, setShowClockInToast] = useState(false);
const clockInTimerRef = useRef(null);

useEffect(() => {
  if (!pendingClockIn) return;
  setShowClockInToast(true);
  clockInTimerRef.current = setTimeout(async () => {
    setShowClockInToast(false);
    setPendingClockIn(false);
    try {
      await clockInOut('Clock In');
    } catch (_) {}
  }, 10000);

  
  return () => clearTimeout(clockInTimerRef.current);
}, [pendingClockIn]);

const dismissClockInToast = () => {
  clearTimeout(clockInTimerRef.current);
  setShowClockInToast(false);
  setPendingClockIn(false);
};

const closeClockInToast = async () => {
  clearTimeout(clockInTimerRef.current);
  setShowClockInToast(false);
  setPendingClockIn(false);
  try {
    await clockInOut('Clock In');
  } catch (_) {}
};

// ── Refs ──────────────────────────────────────────────────────────
const initSocketRef = useRef(initializeSocket);
const disconnectSocketRef = useRef(disconnectSocket);
const saveFlagRef = useRef(saveFlagForSocketRender);
const appStateRef = useRef(AppState.currentState);
const isSyncing = useRef(false);
const pendingSyncSinceRef = useRef(null);
const beforeLockTimeRef = useRef(null);
const isPdfViewerActiveRef = useRef(false);

const queueSyncSince = since => {
  if (!pendingSyncSinceRef.current || since < pendingSyncSinceRef.current) {
    pendingSyncSinceRef.current = since;
  }
};

pullServerChangesRef.current = async since => {
  if (since) queueSyncSince(since);
  // The socket is off in the background and offline, so a permission_version
  // event sent then is missed: reload permissions with every resume /
  // reconnect sync (one call; offline it changes nothing).
  refreshRolePermissions();
  if (!pendingSyncSinceRef.current || isSyncing.current) return;
  isSyncing.current = true;
  try {
    // Send this device's queued changes first (joining a run already in flight).
    // Pulled before they land, the server still holds a row deleted offline and
    // the pull writes it straight back.
    await uploadTransactions().catch(err =>
      console.warn('[BottomTab] Upload before sync failed:', err?.message),
    );
    while (pendingSyncSinceRef.current) {
      const syncSince = pendingSyncSinceRef.current;
      pendingSyncSinceRef.current = null;
      try {
        const res = await getModifiedWoByDate(0, syncSince);
        if (!res) {
          queueSyncSince(syncSince);
          break;
        }
        if (res?.data) {
          await applyModifiedWoResponse(res, routeUpdateEvent);
          await saveFlagRef.current({
            flag: true,
            data: [{
              tableName: 'work_order',
              operation: 'UPDATE',
              objects: [],
              source: 'appstate_sync',
            }],
          });
          // Attachments already synced after login via syncAllAttachmentsAfterLogin
          // No need for individual sync calls on app state change
          // await fetchOpenWoList();
        }
      } catch (error) {
        console.error('[BottomTab] Sync error:', error);
        queueSyncSince(syncSince);
        break;
      }
    }
  } finally {
    isSyncing.current = false;
  }
};

const wasConnectedRef = useRef(isConnected);
const offlineSinceRef = useRef(null);
useEffect(() => {
  const wasConnected = wasConnectedRef.current;
  wasConnectedRef.current = isConnected;
  if (!isConnected) {
    if (wasConnected && !offlineSinceRef.current) {
      offlineSinceRef.current = getCurrentTimeWithOffset();
    }
    return;
  }
  // A short outage never trips the socket's ping timeout, so no socket
  // reconnect (and no resync) follows it — queue the offline window here.
  if (!wasConnected && offlineSinceRef.current) {
    queueSyncSince(withSyncOverlap(offlineSinceRef.current));
    offlineSinceRef.current = null;
  }
  if (wasConnected || AppState.currentState !== 'active') return;
  const resumeAfterReconnect = async () => {
    const deviceId = await getUserFromStorageAsync(BottomTabValues.DeviceId);
    if (deviceId) initSocketRef.current(deviceId);
    if (pendingSyncSinceRef.current) {
      await pullServerChangesRef.current?.(pendingSyncSinceRef.current);
    }
  };
  resumeAfterReconnect();
}, [isConnected]);
// Keep all refs fresh — no stale closures
useEffect(() => {
  initSocketRef.current = initializeSocket;
  disconnectSocketRef.current = disconnectSocket;
  saveFlagRef.current = saveFlagForSocketRender;
}, [initializeSocket, disconnectSocket, saveFlagForSocketRender]);

// ── AppState listener ─────────────────────────────────────────────
useEffect(() => {
  const handleAppStateChange = async nextAppState => {
    const prev = appStateRef.current;
    appStateRef.current = nextAppState;

   if ((prev === 'active' && nextAppState === 'background') || nextAppState === 'inactive') {
  if (isPdfViewerOpen()) {
    // PDF viewer launched a native activity — skip socket disconnect/sync
    isPdfViewerActiveRef.current = true;
    return;
  }
  isPdfViewerActiveRef.current = false;
  beforeLockTimeRef.current = getCurrentTimeWithOffset();
  disconnectSocketRef.current();
  return;
}

    if (
      (prev === 'background' || prev === 'inactive') &&
      nextAppState === 'active'
    ) {
      if (isPdfViewerActiveRef.current) {
        // Returning from PDF viewer native activity — skip socket re-init/sync
        isPdfViewerActiveRef.current = false;
        return;
      }
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      if (token) {
        disconnectSocketRef.current();
        initSocketRef.current(token);
      }

      await pullServerChangesRef.current?.(beforeLockTimeRef.current);
    }
  };

  const subscription = AppState.addEventListener('change', handleAppStateChange);
  return () => subscription.remove();
}, []); 

  useEffect(() => {
    const setupSocket = async () => {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      if (token) {
        initializeSocket(token);
      }
    };
    setupSocket();
  }, []);

  const isReorderingWoList = useWoListOrderStore(state => state.isReordering);

  const handleReturnToLogin = () => {
    
      handleResetAppContext();
      logout()
  };

  return (
  
<>
    {!tabsMountedRef.current ? (
      // Only until the start decision is made (see tabsMountedRef).
      <View style={styles.noAccessContainer}>
        <ActivityIndicator size="large" color={Colors.blue7} />
      </View>
    ) : (
    <Tab.Navigator
      initialRouteName={
        landOnDashboard
          ? Strings.DASHBOARD
          : canViewWorkOrdersList
            ? Strings.WORKORDERS
            : undefined
      }
      // Leaving the Dashboard tab with unsaved layout changes asks first;
      // "Discard & leave" resets the board, then opens the tab tapped.
      screenListeners={({route}) => ({
        tabPress: e => {
          if (route.name === Strings.DASHBOARD) {
            return;
          }
          const asked = confirmDiscardDashboardChanges({
            // Through the stack's own navigation (this screen's prop), the
            // same way the landing logic above selects a tab.
            onDiscard: () =>
              navigation.navigate(BOTTOM_TAB_NAVIGATION, {screen: route.name}),
          });
          if (asked) {
            e.preventDefault();
          }
        },
      })}
      tabBar={renderLimitedTabBar}
      detachInactiveScreens={true}
      sceneContainerStyle={styles.bottomTabContainer}
      screenOptions={{
        tabBarItemStyle: styles.tabBarItemStyle,
        tabBarStyle: styles.tabBarStyle,
        tabBarIconStyle: styles.tabBarIconStyle,
        tabBarLabelVisibilityMode:'unlabeled',
        headerShown:false,
        freezeOnBlur:true,
        lazy:true
      }}>
      {/* First tab, and the landing tab for anyone with dashboard.view. */}
      {showDashboardTab && (
        <Tab.Screen
          name={Strings.DASHBOARD}
          component={DashboardScreen}
          options={{
            tabBarButtonTestID: reusable_component_test_ids.bottomtab_dashboard,
            tabBarIcon: ({focused}) => focused ? renderActiveTabIcon(DashboardIcon) : <DashboardOutlineIcon {...iconSizeValue} />,
          }}
        />
      )}
     {canViewWorkOrdersList && (  <Tab.Screen
        name={Strings.WORKORDERS}
        component={Workorder}
        options={{
          // Hidden while the list is reordered, so it can't be opened mid-drag.
          tabBarStyle: isReorderingWoList ? {display: 'none'} : styles.tabBarStyle,
          tabBarButtonTestID: reusable_component_test_ids.bottomtab_work_orders,
          tabBarIcon: ({focused}) => focused ? renderActiveTabIcon(ClipBoardIcon) : <ClipBoardOutlineIcon {...iconSizeValue} />,
        }}
      />)}
          {isCommunicationTabEnable && canViewCommunication && ( <Tab.Screen
            name={Strings.COMMUNICATION}
            component={Communication}
            options={{
              tabBarButtonTestID: reusable_component_test_ids.bottomtab_communication,
              tabBarIcon: ({focused}) => focused ? renderActiveTabIcon(ChatIcon) : <ChatOutlineIcon {...iconSizeValue} />,
            }}
          />
        )}
          {canViewFileRoom && (
        <Tab.Screen
          name={Strings.MEDIACENTER}
          component={Mediacenter}
          options={{
            tabBarButtonTestID: reusable_component_test_ids.bottomtab_media_center,
            tabBarIcon: ({focused}) => focused ? renderActiveTabIcon(FileIcon) : <FileOutlineIcon {...iconSizeValue} />,
          }}
        />
          )}

        {!hasAnyTab && (
          <Tab.Screen
            name={NO_TABS_ROUTE}
            options={{
              headerShown: false,
              tabBarStyle: {display: 'none'},
              tabBarButton: () => null,
            }}>
            {() => <NoTabAccess permissionsReady={permissionsReady} onReturnToLogin={handleReturnToLogin} />}
          </Tab.Screen>
        )}

      </Tab.Navigator>
    )}
      {showClockInToast && (
        <View style={styles.clockInToast} pointerEvents="box-none">
          <Image source={VtLogo} style={styles.clockInToastLogo} resizeMode="contain" />
          <Text style={styles.clockInToastText}>Clock in time has been recorded.</Text>
          <Pressable
            testID={reusable_component_test_ids.bottomtab_clock_in_toast_undo}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.bottomtab_clock_in_toast_undo}
            onPress={dismissClockInToast}
            style={styles.clockInToastUndo}>
            <Text style={styles.clockInToastUndoText}>Undo</Text>
          </Pressable>
          <Pressable
            testID={reusable_component_test_ids.bottomtab_clock_in_toast_close}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.bottomtab_clock_in_toast_close}
            onPress={closeClockInToast}
            style={styles.clockInToastClose}>
            <Text style={styles.clockInToastCloseText}>✕</Text>
          </Pressable>
        </View>
      )}
  </>
  );
};

export default BottomtabsNavigation;

const styles = StyleSheet.create({
  bottomTabContainer: {
    marginBottom: '-8.5%',
  },
  tabBarItemStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  tabBarStyle: {
    elevation: 1,
    shadowOpacity: 0,
    borderTopWidth: 1.2,
  },
  tabBarIconStyle: {
    height: 40,
  },
  noAccessContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: Colors.white,
  },
  noAccessText: {
    textAlign: 'center',
    color: Colors.grey12,
    fontSize: theme.fontSize.sm,
    fontFamily:theme.fontFamily.regular,
    marginBottom: 20,
  },
  returnLoginButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.blue7,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
    minWidth: 160,
    gap: 8,
  },
  returnLoginIcon: {
    transform: [{scaleX: -1}],
  },
  returnLoginButtonText: {
    color: Colors.white,
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    letterSpacing: theme.letterSpacing.wider,
    textAlign: 'center',
  },
  clockInToast: {
    position: 'absolute',
    bottom: 65,
    left: 12,
    right: 12,
    backgroundColor: '#333',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 4,
  },
  clockInToastLogo: {
    width: 22,
    height: 22,
    marginRight: 8,
  },
  clockInToastText: {
    flex: 1,
    color: Colors.white,
    fontSize: theme.fontSize.px13,
    fontWeight: '500',
  },
  clockInToastUndo: {
    paddingHorizontal: 10,
  },
  clockInToastUndoText: {
    color: Colors.white,
    fontSize: theme.fontSize.px13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  clockInToastClose: {
    paddingLeft: 6,
  },
  clockInToastCloseText: {
    color: Colors.white,
    fontSize: theme.fontSize.base,
    fontWeight: '600',
  },
});
