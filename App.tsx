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
import { useGlobalSessionStore, useLoginDetailsStore, setToken } from './src/store/globalStore';
import { getAuthToken } from './src/screens/login/pinStore';
import { checkAndApplySchemaUpdate } from './src/sqlDatabase/LocalDbComponents/DbSchema';
import RNShake from 'react-native-shake';
import ShakeReportModal from './src/utils/ShakeReportModal';
import { navigationRef } from './src/navigation/NavigationRef';
import { GlobalToastHost } from './src/utils/GlobalToast';
import { useNetworkActivityDevTools } from '@rozenite/network-activity-plugin';
import { useRozeniteSqlitePlugin } from '@rozenite/sqlite-plugin';
import { rozeniteSqliteAdapter } from './src/sqlDatabase/RozeniteSqliteAdapter';
import { setupDevOfflineMode } from './src/utils/DevOfflineMode';


if (__DEV__ && Platform.OS === 'ios') { setupDevOfflineMode(); }



LogBox.ignoreAllLogs();

const SCHEMA_CHECK_TIMEOUT_MS = 5000;

const runSchemaCheck = async () => {
  try {
    const token = await getAuthToken();
    if (token) {
      setToken(token);
      await checkAndApplySchemaUpdate();
    }
  } catch (err) {}
};

function AppContent() {
  

  const enabledTraining = useLoginDetailsStore(state => state.enabled_training);
  const isPasscodeVerified = useGlobalSessionStore((state)=> state.isPasscodeVerified)
  const [shakeVisible, setShakeVisible] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  const [isCheckingSchema, setIsCheckingSchema] = useState(true);

  useEffect(() => {
    if (!isPasscodeVerified || !shakeEnabled) return;
    const subscription = RNShake.addListener(() => setShakeVisible(true));
    return () => subscription.remove();
  }, [isPasscodeVerified, shakeEnabled]);

  const initialize = async () => {
    try {
      await initEnvironment();

      if (!useGlobalSessionStore.persist.hasHydrated()) {
        await new Promise<void>(resolve => {
          const unsub = useGlobalSessionStore.persist.onFinishHydration(() => {
            unsub();
            resolve();
          });
        });
      }

      if (useGlobalSessionStore.getState().isLoggedIn) {
        // Hold Navigation until the check decides, so a schema change goes
        // straight to Login instead of flashing the passcode screen first.
        // Without an app update this is a single storage read; with one it's
        // a server call, capped so a slow network can't hang the launch (the
        // check still finishes in the background after the cap).
        await Promise.race([
          runSchemaCheck(),
          new Promise<void>(resolve => setTimeout(resolve, SCHEMA_CHECK_TIMEOUT_MS)),
        ]);
      }
    } catch (err) {
    } finally {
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
          <FontSizeProvider>
            <WorkOrderProvider>
              <WorkflowProvider>
                <TabDataProvider>
                  <WebSocketProvider>
                    <PaperProvider>
                      {isCheckingSchema ? null : <Navigation />}
                    </PaperProvider>
                  </WebSocketProvider>
                </TabDataProvider>
              </WorkflowProvider>
            </WorkOrderProvider>
          </FontSizeProvider>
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
