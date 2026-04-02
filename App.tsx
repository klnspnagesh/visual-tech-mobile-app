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
import { getUserFromStorageAsync } from './src/services/LocalStorage';
import Strings from './src/utils/Strings';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { initEnvironment } from './src/config/Environment';
import { PaperProvider } from 'react-native-paper';
import { FontsFamily } from './src/utils/Values';
import { UseAppContext } from './src/screens/AppContextLogin/LoginAppContext';
import { checkAppUpdate } from './src/utils/versionManager';
import { clearAllTableData, clearAsyncStorageExceptMode } from './src/sqlDatabase/LocalDbComponents/ClearAllData';
import { LogoutNavigation } from './src/navigation/SubNavigation';
import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';

LogBox.ignoreAllLogs();

function AppContent() {
  const [navData, setNavData] = useState(undefined);
  const insets = useSafeAreaInsets();
  const {isenabledTraining,handleEnabledTraining,handleUsePasswordLoginHide,handleIsFromPinManager} = UseAppContext();


   const initialize = async () => {
    await initEnvironment();
    const isUpdated = await checkAppUpdate();
    if(isUpdated){
     await clearAllTableData();
         await clearAsyncStorageExceptMode();
         await handleEnabledTraining(false);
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
    const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
    if (state) {
      setNavData(state);
    }
    
    const enableTrainingValue = await getUserFromStorageAsync('enabled_training');
    if (enableTrainingValue !== null && enableTrainingValue !== undefined) {
      handleEnabledTraining(enableTrainingValue);
    }
  };

  useEffect(() => {
    initialize();
  }, []);

  return (
    <>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor={Colors.blue7}
      />

      
      <KeyboardProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          

 {isenabledTraining && ( 
  <View
    style={{
      // top: insets.top,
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
                      <Navigation navData={navData} />
                    </PaperProvider>
                  </WebSocketProvider>
                </TabDataProvider>
              </WorkflowProvider>
            </WorkOrderProvider>
          </FontSizeProvider>
        </GestureHandlerRootView>
      </KeyboardProvider>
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
