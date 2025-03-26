import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {WorkOrderProvider} from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {TabDataProvider} from './src/navigation/CreateTopTabContext/TabDataContext';
import { WorkflowProvider } from './src/screens/workflow/WorkflowContext';
import {WebSocketProvider} from './src/screens/WebSocket/WebSocketContext';

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <FontSizeProvider>
      <WorkOrderProvider>
         <WorkflowProvider>
        <TabDataProvider>
          <WebSocketProvider>
            <Navigation />
          </WebSocketProvider>
        </TabDataProvider>
        </WorkflowProvider>
      </WorkOrderProvider>
    </FontSizeProvider>
  );
}
