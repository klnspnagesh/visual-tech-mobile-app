import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import { WorkOrderProvider } from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import 'react-native-reanimated'

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <FontSizeProvider>
      <WorkOrderProvider>
      <Navigation />
      </WorkOrderProvider>
    </FontSizeProvider>
  );
}
