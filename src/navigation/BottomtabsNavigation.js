import React, {useEffect, useRef} from 'react';
import {
  StatusBar,
  StyleSheet,
  Pressable,
  AppState
} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';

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
  MEDIA_FILE,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {
  increaseIconSize,
  FlexProps,
} from '../utils/Values';
import {getCurrentTimeWithOffset, getUserFromStorageAsync} from '../services/LocalStorage';
import {SubNavigation} from './SubNavigation';
import {HandleModeChange} from '../utils/OrientationChange';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';
import RNShake from "react-native-shake";

import {useFontSize} from '../components/FontSizeContext';
import {useWebSocket} from '../screens/WebSocket/WebSocketContext';
import {
  memoryBoardDeleteFunction,
  SocketChangesFunction,
  SocketDataDeleteFunction,
} from '../components/SocketChanges';
import {useSocketInit} from '../screens/WebSocket/UseSocketInit';
import ShakeReportModal from '../utils/ShakeReportModal';
import { upsertTimeSheet } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import {
  getModifiedWoByDate,
  workorderListAsync,
} from '../services/AuthService';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import { fetchOpenWoList } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { syncAttachmentsForCustomers, processUploadQueue } from '../services/AttachmentServices';
import { isPdfViewerOpen } from '../services/PdfViewFlag';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName, iconSize) => {
  const iconSizeValue = increaseIconSize(25, iconSize);
  const orientation = HandleModeChange();
  if (tabName === WORK_ORDER) {
    return focused ? (
      <ClipBoardIcon width={iconSizeValue} height={iconSizeValue} />
    ) : (
      <ClipBoardOutlineIcon width={iconSizeValue} height={iconSizeValue} />
    );
  }

  if (tabName === COMMUNICATION) {
    return focused ? (
      <ChatIcon width={iconSizeValue} height={iconSizeValue} />
    ) : (
      <ChatOutlineIcon width={iconSizeValue} height={iconSizeValue} />
    );
  }
  if (tabName === MEDIA_FILE) {
    return focused ? (
      <FileIcon
        width={iconSizeValue}
        height={iconSizeValue}
        // style={{marginTop: 8}}
      />
    ) : (
      <FileOutlineIcon
        width={iconSizeValue}
        height={iconSizeValue}
        // style={{marginTop: 8}}
      />
    );
  }
};

const BottomtabsNavigation = ({navigation, _route}) => {
  const {iconSize} = useFontSize();

  const {handleIconStatusHide,isCommunicationTabEnable, handlePinVerification} = UseAppContext();

  const {saveFlagForSocketRender} = useWebSocket();

  const {initializeSocket, disconnectSocket} = useSocketInit(async data => {
    let socketData = false;
    if (typeof data === 'object' && data?.operation === 'DELETE') {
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
    } else if (data?.[0]?.tableName === 'time_sheet') {
     await upsertTimeSheet(data?.[0]?.objects?.[0]);
      await saveFlagForSocketRender({flag: true, data});
    } else {
      await SocketChangesFunction(data, saveFlagForSocketRender);
      // (await saveFlagForSocketRender({flag: true, data}));
    }
  });

// ── Refs ──────────────────────────────────────────────────────────
const initSocketRef = useRef(initializeSocket);
const disconnectSocketRef = useRef(disconnectSocket);
const saveFlagRef = useRef(saveFlagForSocketRender);
const appStateRef = useRef(AppState.currentState);
const isSyncing = useRef(false);
const beforeLockTimeRef = useRef(null);
const isPdfViewerActiveRef = useRef(false);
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

      if (isSyncing.current) return;
      isSyncing.current = true;

      try {
        const beforeLockTime = beforeLockTimeRef.current;

if (!beforeLockTime) {
  return;
}

        const today = getCurrentTimeWithOffset().slice(0, 10);
        const lockDate = beforeLockTime.slice(0, 10);
        const syncTime = lockDate !== today ? null : beforeLockTime;
        const res = syncTime == null ? await workorderListAsync() : await getModifiedWoByDate(0, syncTime);
        if (res?.data) {
          await insertOrReplaceBulkObjects(res?.data);
          await saveFlagRef.current({
            flag: true,
            data: [{
              tableName: 'work_order',
              operation: 'UPDATE',
              objects: [],
              source: 'appstate_sync',
            }],
          });
          await syncAttachmentsForCustomers(res?.data);
          await fetchOpenWoList();
          processUploadQueue().catch(() => {});
        }
      } catch (error) {
        console.error('[BottomTab] Sync error:', error);
      } finally {
        isSyncing.current = false;
      }
    }
  };

  const subscription = AppState.addEventListener('change', handleAppStateChange);
  return () => subscription.remove();
}, []); 

    const [visible, setVisible] = React.useState(false);
  const [shakeEnabled, setShakeEnabled] = React.useState(true);

    React.useEffect(() => {
        if (!shakeEnabled) return;
      
        // Use addListener if available, otherwise fall back to addEventListener
        const subscription =
          RNShake.addListener?.(() => {
            setVisible(true);
          }) ||
          RNShake.addEventListener?.('ShakeEvent', () => {
            setVisible(true);
          });
      
        return () => {
          // Handle both cases
          if (subscription) {
            if (typeof subscription.remove === 'function') {
              subscription.remove(); // v4/v5 style
            } else if (typeof subscription === 'function') {
              subscription(); // very old version returns a function
            }
          }
        };
      }, [shakeEnabled]);

  useEffect(() => {
    const setupSocket = async () => {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      if (token) {
        initializeSocket(token);
      }
    };
    setupSocket();
  }, []);

  return (
  
<>
    <Tab.Navigator
      sceneContainerStyle={{marginBottom: '-8.5%'}}
      screenOptions={{
        tabBarLabel: '',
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
      }}>
      <Tab.Screen
        name={Strings.WORKORDERS}
        component={Workorder}
        options={{
          unmountOnBlur: true,
          headerShown: false,
          tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER, iconSize),
          tabBarButton: props => (
            <Pressable
              {...props}
              onPress={() => {
                SubNavigation({
                  to: BOTTOM_TAB_NAVIGATION,
                  params: {
                    screen: Strings.WORKORDERS,
                  },
                  navigation: navigation,
                });
                handleIconStatusHide();
              }}
            />
          ),
        }}
      />
        {isCommunicationTabEnable  && (
          <Tab.Screen
            name={Strings.COMMUNICATION}
            component={Communication}
            options={{
              unmountOnBlur: true,
              headerShown: false,
              tabBarIcon: ({focused}) =>
                handleBIcon(focused, COMMUNICATION, iconSize),
              tabBarButton: props => (
                <Pressable
                  {...props}
                  onPress={() => {
                    SubNavigation({
                      to: BOTTOM_TAB_NAVIGATION,
                      params: {
                        screen: COMMUNICATION,
                      },
                      navigation: navigation,
                    });
                    handleIconStatusHide();
                  }}
                />
              ),
            }}
          />
        )}
        <Tab.Screen
          name={Strings.MEDIACENTER}
          component={Mediacenter}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, MEDIA_FILE, iconSize),
            tabBarButton: props => (
              <Pressable
                {...props}
                onPress={() => {
                  SubNavigation({
                    to: BOTTOM_TAB_NAVIGATION,
                    params: {
                      screen: Strings.MEDIACENTER,
                    },
                    navigation: navigation,
                  });
                  handleIconStatusHide();
                }}
              />
            ),
          }}
        />
          
      </Tab.Navigator>
      {visible &&
        <ShakeReportModal
          visible={visible}
          onClose={() => setVisible(false)}
          navigation={navigation}
          shakeEnabled={shakeEnabled}
          setShakeEnabled={setShakeEnabled}
        />
      }
  </>
    //  </SafeAreaView>
  );
};

export default BottomtabsNavigation;

const styles = StyleSheet.create({
  bottomTabContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: Platform.OS === 'ios' ? 0 : StatusBar.currentHeight - 10,
  },
});
