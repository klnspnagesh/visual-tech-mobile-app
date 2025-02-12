import React, { useEffect } from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {WorkOrderProvider} from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {TabDataProvider} from './src/navigation/CreateTopTabContext/TabDataContext';
import { requestPhotoLibraryPermission } from './src/components/organisms/CheckPermissions';
// import Toast from 'react-native-toast-message';
import 'react-native-reanimated'
// import SplashScreen from 'react-native-splash-screen'

export default function App() {
  LogBox.ignoreAllLogs();

  useEffect(()=>{
    // SplashScreen.hide();
    requestPhotoLibraryPermission()
  },[]);

  return (
    <FontSizeProvider>
      <WorkOrderProvider>
        <TabDataProvider>
          <Navigation />
          {/* <Toast/> */}
        </TabDataProvider>
      </WorkOrderProvider>
    </FontSizeProvider>
  );
}
