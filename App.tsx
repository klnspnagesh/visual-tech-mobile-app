import React, { useEffect, useState } from 'react';
import { Alert, LogBox, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { UseAppContext } from './src/screens/AppContextLogin/LoginAppContext';
import { useLoginDetailsStore } from './src/store/globalStore';
import { checkAppUpdate } from './src/utils/versionManager';
import { clearAllTableData, clearAsyncStorageExceptMode } from './src/sqlDatabase/LocalDbComponents/ClearAllData';
import { LogoutNavigation } from './src/navigation/SubNavigation';
import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import Strings from './src/utils/Strings';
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
  

    const setLoginDetails = useLoginDetailsStore(
  state => state.setLoginDetails
);
const enabledTraining = useLoginDetailsStore(
  state => state.enabled_training
);


  const {handleUsePasswordLoginHide,handleIsFromPinManager, isPinVerified} = UseAppContext();
  const [shakeVisible, setShakeVisible] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);

  useEffect(() => {
    if (!isPinVerified || !shakeEnabled) return;
    const subscription = RNShake.addListener(() => setShakeVisible(true));
    return () => subscription.remove();
  }, [isPinVerified, shakeEnabled]);


   const initialize = async () => {
    await initEnvironment();
    const isUpdated = await checkAppUpdate();
    if(isUpdated){
     await clearAllTableData();
         await clearAsyncStorageExceptMode();
         await setLoginDetails({enabled_training: false,});
         await LogoutNavigation({ to: Strings.AUTHPAGE, params: '' });
             try { await ReactNativeBlobUtil.fs.unlink(RNFS.CachesDirectoryPath); } catch {}
             try {
               if (Platform.OS === 'ios') await ReactNativeBlobUtil.fs.unlink(RNFS.DocumentDirectoryPath + '/ninepack');
               else await ReactNativeBlobUtil.fs.unlink(RNFS.ExternalDirectoryPath + '/ninepack');
             } catch {}
             handleUsePasswordLoginHide();
             await handleIsFromPinManager(false);
             return;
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
                      <Navigation />
                    </PaperProvider>
                  </WebSocketProvider>
                </TabDataProvider>
              </WorkflowProvider>
            </WorkOrderProvider>
          </FontSizeProvider>
        </GestureHandlerRootView>
      </KeyboardProvider>
      {shakeVisible && isPinVerified && (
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
