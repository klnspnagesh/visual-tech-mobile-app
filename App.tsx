import React from 'react';
import Navigation from './src/navigation/Navigation';
import { LogBox, StatusBar } from 'react-native';
import { FontSizeProvider } from './src/components/FontSizeContext';
import { WorkOrderProvider } from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { TabDataProvider } from './src/navigation/CreateTopTabContext/TabDataContext';
import { WorkflowProvider } from './src/screens/workflow/WorkflowContext';
import { WebSocketProvider } from './src/screens/WebSocket/WebSocketContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Colors from './src/utils/Colors';
import { KeyboardProvider } from "react-native-keyboard-controller";

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <SafeAreaProvider>
       
         <StatusBar
   barStyle="dark-content"
  translucent={true}
  backgroundColor={Colors.blue7}
/>
      <GestureHandlerRootView style={{ flex: 1 }}>
          
        <FontSizeProvider>
           <KeyboardProvider>
          <WorkOrderProvider>
            <WorkflowProvider>
              <TabDataProvider>
                <WebSocketProvider>
                  <Navigation />
                </WebSocketProvider>
              </TabDataProvider>
            </WorkflowProvider>
          </WorkOrderProvider>
</KeyboardProvider>
        </FontSizeProvider>
       
      </GestureHandlerRootView>
     
    </SafeAreaProvider>
  );
}
