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
import { FontsFamily } from './src/utils/Values';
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

function AppContent() {
  

  const enabledTraining = useLoginDetailsStore(state => state.enabled_training);
  const isPasscodeVerified = useGlobalSessionStore((state)=> state.isPasscodeVerified)
  const [shakeVisible, setShakeVisible] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  // Navigation picks Login vs Passcode vs Main synchronously from the current
  // store values, but the schema check below is async and can flip isLoggedIn
  // partway through. Without this gate, an already-logged-in session would
  // flash the Passcode screen for a moment before jumping to Login once a
  // schema change is found.
  //
  // Starts true unconditionally (not just when isLoggedIn) because zustand's
  // persist rehydrates from storage asynchronously even with a synchronous
  // engine (MMKV) — isLoggedIn read at this first render can still be the
  // pre-rehydration default (false) rather than the real persisted value, so
  // initialize() below waits for rehydration before trusting it.
  const [isCheckingSchema, setIsCheckingSchema] = useState(true);

  useEffect(() => {
    if (!isPasscodeVerified || !shakeEnabled) return;
    const subscription = RNShake.addListener(() => setShakeVisible(true));
    return () => subscription.remove();
  }, [isPasscodeVerified, shakeEnabled]);


  const initialize = async () => {
    await initEnvironment();

    // Wait for the session store's persisted state to actually rehydrate
    // before trusting isLoggedIn - see the isCheckingSchema comment above.
    if (!useGlobalSessionStore.persist.hasHydrated()) {
      await new Promise<void>(resolve => {
        const unsub = useGlobalSessionStore.persist.onFinishHydration(() => {
          unsub();
          resolve();
        });
      });
    }

    // Already-logged-in sessions (passcode gate, not a fresh login) can stay
    // open across app updates for weeks without ever hitting the login
    // screen again, so this is the only place that would ever notice a
    // schema change for them. Best-effort: a failure here (e.g. no network
    // at launch) just leaves the existing local schema as-is.
    if (useGlobalSessionStore.getState().isLoggedIn) {
      try {
        const token = await getAuthToken();
        if (token) {
          setToken(token);
          await checkAndApplySchemaUpdate();
        }
      } catch (err) {}
    }
    setIsCheckingSchema(false);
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
  fontSize: 18, 
  marginRight: 8
  },
trainingTextView:{
  textAlign: 'center',
  color:'white',
  flex: 1,
  fontFamily:FontsFamily?.SOFIAPROMEDIUM,
  letterSpacing:0.5,
  }
});
