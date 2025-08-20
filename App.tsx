import React, {useEffect} from 'react';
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
import {getUserFromStorageAsync} from './src/services/LocalStorage';
import Strings from './src/utils/Strings';
// import RNShake from "react-native-shake";
// import ShakeReportModal from './src/utils/ShakeReportModal';

export default function App() {
  LogBox.ignoreAllLogs();
  // const [visible, setVisible] = React.useState(false);
  // const [shakeEnabled, setShakeEnabled] = React.useState(true);
  const [navData, setNavData] = React.useState<any>(undefined);
  const get = async () => {
    const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
    if (state) {
      setNavData(state);
    }
  };
  useEffect(() => {
    get();
  }, []);
  // React.useEffect(() => {
  //   if (shakeEnabled) {
  //     const subscription = RNShake.addListener(() => {
  //       setVisible(true);
  //     });
  //     return () => subscription.remove();
  //   }
  // }, [shakeEnabled]);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor={Colors.blue7}
      />
      <GestureHandlerRootView style={{ flex: 1 }}>

        <FontSizeProvider>
          <WorkOrderProvider>
            <WorkflowProvider>
              <TabDataProvider>
                <WebSocketProvider>
                  <Navigation navData={navData} />
                </WebSocketProvider>
              </TabDataProvider>
            </WorkflowProvider>
          </WorkOrderProvider>
        </FontSizeProvider>

      </GestureHandlerRootView>
           {/* <ShakeReportModal
        visible={visible}
        onClose={() => setVisible(false)}
        shakeEnabled={shakeEnabled}
        setShakeEnabled={setShakeEnabled}
      /> */}
     
    </SafeAreaProvider>
  );
}
