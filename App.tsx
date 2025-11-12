import React, {useEffect, useState} from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox, StatusBar} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {WorkOrderProvider} from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {TabDataProvider} from './src/navigation/CreateTopTabContext/TabDataContext';
import {WorkflowProvider} from './src/screens/workflow/WorkflowContext';
import {WebSocketProvider} from './src/screens/WebSocket/WebSocketContext';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import Colors from './src/utils/Colors';
import {getUserFromStorageAsync} from './src/services/LocalStorage';
import Strings from './src/utils/Strings';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import { initEnvironment } from './src/config/Environment';
import { PaperProvider } from 'react-native-paper';

export default function App() {
  LogBox.ignoreAllLogs();
  const [navData, setNavData] = useState(undefined);

  const initialize = async () => {
    await initEnvironment();

    const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
    if (state) {
      setNavData(state);
    }
  };
  useEffect(() => {
    initialize();
  }, []);

  
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor={Colors.blue7}
      />
      <KeyboardProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
          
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
    </SafeAreaProvider>
  );
}
