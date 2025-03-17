import React, { useEffect } from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {WorkOrderProvider} from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {TabDataProvider} from './src/navigation/CreateTopTabContext/TabDataContext';

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <FontSizeProvider>
      <WorkOrderProvider>
        <TabDataProvider>
          <Navigation />
        </TabDataProvider>
      </WorkOrderProvider>
    </FontSizeProvider>
  );
}
