import React, { useEffect } from 'react';
import {  LogBox, StatusBar, StyleSheet, Text, View } from 'react-native';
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
import { UseAppContext } from './src/screens/AppContextLogin/LoginAppContext';
import { useLoginDetailsStore } from './src/store/globalStore';

LogBox.ignoreAllLogs();

function AppContent() {
  const {isenabledTraining,handleEnabledTraining} = UseAppContext();


   const initialize = async () => {
    await initEnvironment();
    const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;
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
