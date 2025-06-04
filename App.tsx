import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {WorkOrderProvider} from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {TabDataProvider} from './src/navigation/CreateTopTabContext/TabDataContext';
import {WorkflowProvider} from './src/screens/workflow/WorkflowContext';
import {WebSocketProvider} from './src/screens/WebSocket/WebSocketContext';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <FontSizeProvider>
      <WorkOrderProvider>
        <WorkflowProvider>
          <TabDataProvider>
            <WebSocketProvider>
              <GestureHandlerRootView style={{flex: 1}}>
                <Navigation />
              </GestureHandlerRootView>
            </WebSocketProvider>
          </TabDataProvider>
        </WorkflowProvider>
      </WorkOrderProvider>
    </FontSizeProvider>
  );
}
