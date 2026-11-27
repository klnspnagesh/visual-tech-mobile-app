import React, { useEffect, useState } from 'react';
import { LogBox, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Navigation from './src/navigation/Navigation';
import { FontSizeProvider } from './src/components/FontSizeContext';
import { WorkOrderProvider } from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { TabDataProvider } from './src/navigation/CreateTopTabContext/TabDataContext';
import { WorkflowProvider } from './src/screens/workflow/WorkflowContext';
import { WebSocketProvider } from './src/screens/WebSocket/WebSocketContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Colors from './src/utils/Colors';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { initEnvironment } from './src/config/Environment';
import { PaperProvider } from 'react-native-paper';
import {theme} from './src/theme';
import { useGlobalSessionStore, useLoginDetailsStore, setToken, useSubscribedPackagesStore } from './src/store/globalStore';
import { getAuthToken } from './src/screens/login/pinStore';
import {
  checkAndApplySchemaUpdate,
  getPendingTransactionCount,
  isAppVersionChanged,
  markAppVersionCurrent,
  SCHEMA_UPDATE_RESULT,
} from './src/sqlDatabase/LocalDbComponents/DbSchema';
import { APP_UPDATE_REFRESH_RESULT, refreshAfterAppUpdate } from './src/services/PostLoginSync';
import { UseAppContext } from './src/screens/AppContextLogin/LoginAppContext';
import InternetConnectionCheck from './src/components/molecules/InternetConnectionCheck';
import DataLoadingScreen from './src/components/organisms/DataLoadingScreen';
import { useApiLogStore } from './src/store/ApiLogStore';
import appStorage, { getStorageBackend } from './src/store/appStorage';
import Strings from './src/utils/Strings';
import RNShake from 'react-native-shake';
import ShakeReportModal from './src/utils/ShakeReportModal';
import AiAssistant from './src/components/AiTroubleshoot/AiAssistant';
import { navigationRef } from './src/navigation/NavigationRef';
import { GlobalToastHost } from './src/utils/GlobalToast';
import { useNetworkActivityDevTools } from '@rozenite/network-activity-plugin';
import { useRozeniteSqlitePlugin } from '@rozenite/sqlite-plugin';
import { rozeniteSqliteAdapter } from './src/sqlDatabase/RozeniteSqliteAdapter';
import { setupDevOfflineMode } from './src/utils/DevOfflineMode';
import { ThemeSurfaceRoot } from './src/theme/BodySurface';


if (__DEV__ && Platform.OS === 'ios') { setupDevOfflineMode(); }



LogBox.ignoreAllLogs();

const API_LOGS_ENABLED_KEY = 'API_LOGS_ENABLED';

// Development builds log how long startup waits for saved state (environment
// and the persisted stores), to compare builds. Release builds don't log it.
const APP_MODULE_LOADED_AT = Date.now();

const waitForHydration = async (store: any) => {
  if (store.persist.hasHydrated()) return;
  await new Promise<void>(resolve => {
    const unsub = store.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
  });
};

function AppContent() {
  

  const enabledTraining = useLoginDetailsStore(state => state.enabled_training);
  const isPasscodeVerified = useGlobalSessionStore((state)=> state.isPasscodeVerified)
  const [shakeVisible, setShakeVisible] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  const [isCheckingSchema, setIsCheckingSchema] = useState(true);
  const [isAppUpdating, setIsAppUpdating] = useState(false);
  const { handleSetInitialLogin } = UseAppContext();

  const runAppUpdateRefresh = async (schemaChanged: boolean) => {
    const apiLogsEnabled = (await appStorage.getItem(API_LOGS_ENABLED_KEY)) === 'true';
    if (apiLogsEnabled) {
      useApiLogStore.getState().startCapture();
    }
    try {
      const outcome = await refreshAfterAppUpdate({
        schemaChanged,
        onValidated: (res: any) => {
          useSubscribedPackagesStore.getState().setSubscribedPackages(res?.data?.packageAccess);
          handleSetInitialLogin(true);
        },
        onFailed: () => handleSetInitialLogin(false),
      });
      if (outcome === APP_UPDATE_REFRESH_RESULT.DONE) {
        await markAppVersionCurrent();
      } else if (
        outcome === APP_UPDATE_REFRESH_RESULT.FAILED_AFTER_SCHEMA_RESET ||
        (outcome === APP_UPDATE_REFRESH_RESULT.CREDENTIALS_REJECTED &&
          (await getPendingTransactionCount()) === 0)
      ) {
        useGlobalSessionStore.getState().requireFreshLogin();
      }
    } finally {
      if (apiLogsEnabled) {
        useApiLogStore.getState().stopCapture();
      }
    }
  };

  const runLaunchUpdateCheck = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      setToken(token);
      if (!(await isAppVersionChanged())) return;
      if (!(await InternetConnectionCheck())) return;

      setIsAppUpdating(true);
      const result = await checkAndApplySchemaUpdate();
      if (result !== SCHEMA_UPDATE_RESULT.NONE) {
        await runAppUpdateRefresh(result === SCHEMA_UPDATE_RESULT.SCHEMA_CHANGED);
      }
    } catch (err) {}
  };

  useEffect(() => {
    if (!isPasscodeVerified || !shakeEnabled) return;
    const subscription = RNShake.addListener(() => setShakeVisible(true));
    return () => subscription.remove();
  }, [isPasscodeVerified, shakeEnabled]);

  const initialize = async () => {
    try {
      await initEnvironment();

      await Promise.all([
        waitForHydration(useGlobalSessionStore),
        waitForHydration(useLoginDetailsStore),
      ]);

      if (__DEV__) {
        console.log(
          `[startup] saved state ready ${Date.now() - APP_MODULE_LOADED_AT} ms after App loaded (storage: ${getStorageBackend()})`,
        );
      }

      if (useGlobalSessionStore.getState().isLoggedIn) {
        await runLaunchUpdateCheck();
      }
    } catch (err) {
    } finally {
      setIsAppUpdating(false);
      setIsCheckingSchema(false);
    }
  };

  useEffect(() => {
    initialize();
  }, []);

  useNetworkActivityDevTools();
  useRozeniteSqlitePlugin({ adapters: __DEV__ ? [rozeniteSqliteAdapter] : [] });

  return (
    <>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor={Colors.blue7}
      />

      
      <KeyboardProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          

 {enabledTraining && ( 
  <View
    style={{
      backgroundColor: 'transparent',
      paddingHorizontal: 8,
      zIndex: 1,
    }}
  >
    <View style={styles.trainingSubView}>
      <Text style={styles.dotView}>•</Text>
      <Text style={styles.trainingTextView}>
        Training Mode
      </Text>
      <Text style={styles.dotView}>•</Text>
    </View>
  </View>
 )} 
          {/* The tenant body colour on every screen, like web's --bodycolor
              (src/theme/SurfaceTint.js). */}
          <ThemeSurfaceRoot>
          <FontSizeProvider>
            <WorkOrderProvider>
              <WorkflowProvider>
                <TabDataProvider>
                  <WebSocketProvider>
                    <PaperProvider>
                      {isCheckingSchema
                        ? isAppUpdating && <DataLoadingScreen isLoading title={Strings.APP_UPDATING} />
                        : <Navigation />}
                      {/* Over every screen; shows itself only where a screen
                          gave it a record. Inside the providers because its
                          photo picker and attachment strip read them. */}
                      {!isCheckingSchema && <AiAssistant navigation={navigationRef} />}
                    </PaperProvider>
                  </WebSocketProvider>
                </TabDataProvider>
              </WorkflowProvider>
            </WorkOrderProvider>
          </FontSizeProvider>
          </ThemeSurfaceRoot>
        </GestureHandlerRootView>
      </KeyboardProvider>
      {shakeVisible && isPasscodeVerified && (
        <ShakeReportModal
          visible={shakeVisible}
          onClose={() => setShakeVisible(false)}
          navigation={navigationRef}
          shakeEnabled={shakeEnabled}
          setShakeEnabled={setShakeEnabled}
        />
      )}
      <GlobalToastHost />
    </>
  );
}

export default function App() {
  return (
<SafeAreaProvider>
  <SafeAreaView style={{flex:1}}edges={['top', 'left', 'right']}>
    <AppContent />
  </SafeAreaView>
</SafeAreaProvider>

  );
}
const styles = StyleSheet.create({
trainingSubView:{
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#8c5aed',
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#ddd',
  paddingHorizontal: 12,
  position: 'relative',
  overflow: 'hidden',
  },
dotView:{
  color: 'white', 
  fontSize: theme.fontSize.lg, 
  marginRight: 8
  },
trainingTextView:{
  textAlign: 'center',
  color:'white',
  flex: 1,
  fontFamily:theme.fontFamily?.medium,
  letterSpacing:0.5,
  }
});
