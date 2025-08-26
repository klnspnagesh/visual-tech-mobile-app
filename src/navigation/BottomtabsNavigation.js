import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
import {SafeAreaView} from 'react-native-safe-area-context';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import ClipBoardIcon from '../assets/Images/clipboard.svg';
import ClipBoardOutlineIcon from '../assets/Images/ClipBoardOutline.svg';
import ChatIcon from '../assets/Images/chat.svg';
import ChatOutlineIcon from '../assets/Images/ChatOutline.svg';

import {
  BottomTabValues,
  COMMUNICATION,
  MEDIA_FILE,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {
  increaseIconSize,
  FlexProps,
} from '../utils/Values';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import {SubNavigation} from './SubNavigation';
import {HandleModeChange} from '../utils/OrientationChange';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';
import RNShake from "react-native-shake";

import {useFontSize} from '../components/FontSizeContext';
import {useWebSocket} from '../screens/WebSocket/WebSocketContext';
import {
  SocketChangesFunction,
  SocketDataDeleteFunction,
} from '../components/SocketChanges';
import {useSocketInit} from '../screens/WebSocket/UseSocketInit';
import ShakeReportModal from '../utils/ShakeReportModal';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName, iconSize) => {
  const iconSizeValue = increaseIconSize(25, iconSize);
  const orientation = HandleModeChange();
  if (tabName === WORK_ORDER) {
    return focused ? (
      <ClipBoardIcon width={iconSizeValue} height={iconSizeValue} />
    ) : (
      <ClipBoardOutlineIcon width={iconSizeValue} height={iconSizeValue} />
    );
  }

  if (tabName === COMMUNICATION) {
    return focused ? (
      <ChatIcon width={iconSizeValue} height={iconSizeValue} />
    ) : (
      <ChatOutlineIcon width={iconSizeValue} height={iconSizeValue} />
    );
  }
  if (tabName === MEDIA_FILE) {
    return focused ? (
      <FileIcon
        width={iconSizeValue}
        height={iconSizeValue}
        // style={{marginTop: 8}}
      />
    ) : (
      <FileOutlineIcon
        width={iconSizeValue}
        height={iconSizeValue}
        // style={{marginTop: 8}}
      />
    );
  }
};

const BottomtabsNavigation = ({navigation, _route}) => {
  const {iconSize} = useFontSize();
  const [communicationEnable, setCommunicationenable] = useState(false);

  const {handleIconStatusHide} = UseAppContext();

  const {saveFlagForSocketRender} = useWebSocket();

  const {initializeSocket, disconnectSocket} = useSocketInit(async data => {
    let socketData = false;
    if (typeof data === 'object' && data?.operation === 'DELETE') {
      await SocketDataDeleteFunction(data, saveFlagForSocketRender);
    } else if (
      data[0].length > 0 && // Ensure the nested array has data
      data[0][0]?.tableName === 'work_order_workflow'
    ) {
      // Step 1: Separate batches
      const multiObjectBatches = data.filter(batch => batch.length > 1);
      const singleObjectBatches = data.filter(batch => batch.length === 1);

      // Step 2: Process multi-object batches first
      for (const dataBatch of multiObjectBatches) {
        socketData = await SocketChangesFunction(dataBatch);
      }

      // Step 3: Then process single-object batches
      for (const dataBatch of singleObjectBatches) {
        socketData = await SocketChangesFunction(dataBatch);
      }
      socketData && (await saveFlagForSocketRender({flag: true, data}));
    } else {
      await SocketChangesFunction(data, saveFlagForSocketRender);
      // (await saveFlagForSocketRender({flag: true, data}));
    }
  });


    const [visible, setVisible] = React.useState(false);
  const [shakeEnabled, setShakeEnabled] = React.useState(true);
  React.useEffect(() => {
    if (shakeEnabled) {
    const subscription = RNShake.addEventListener('ShakeEvent', () => {
      setVisible(true);
    });
    return () => {
      subscription.remove();
    };
  }
  }, [shakeEnabled]);

  // React.useEffect(() => {
  //   if (shakeEnabled) {
  //     const subscription = RNShake.addListener(() => {
  //       setVisible(true);
  //     });
  //     return () => subscription.remove();
  //   }
  // }, [shakeEnabled]);

  useEffect(() => {
    const updateCommunication = async () => {
      const communication_enable = await getUserFromStorageAsync(
        'communication_enable',
      );
      setCommunicationenable(communication_enable);
    };
    updateCommunication();
    const setupSocket = async () => {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      if (token) {
        initializeSocket(token);
      }
    };
    setupSocket();
  }, []);

  return (
    // <SafeAreaView style={styles.bottomTabContainer}>
<>
    <Tab.Navigator
      sceneContainerStyle={{marginBottom: '-8.5%'}}
      screenOptions={{
        tabBarLabel: '',
        tabBarItemStyle: {
          flexDirection: FlexProps.DIRECTIONROW,
        },
        tabBarStyle: {
          elevation: 1,
          shadowOpacity: 0,
          borderTopWidth: 1.2,
        },
        tabBarIconStyle: {
          height: 40,
        },
      }}>
      <Tab.Screen
        name={Strings.WORKORDERS}
        component={Workorder}
        options={{
          unmountOnBlur: true,
          headerShown: false,
          tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER, iconSize),
          tabBarButton: props => (
            <TouchableOpacity
              {...props}
              onPress={() => {
                SubNavigation({
                  to: Strings.WORKORDERS,
                  params: {},
                  navigation: navigation,
                });
                handleIconStatusHide();
              }}
            />
          ),
        }}
      />
      {communicationEnable === true && (
        <Tab.Screen
          name={Strings.WORKORDERS}
          component={Workorder}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER, iconSize),
            tabBarButton: props => (
              <TouchableOpacity
                {...props}
                onPress={() => {
                  SubNavigation({
                    to: Strings.WORKORDERS,
                    params: {},
                    navigation: navigation,
                  });
                  handleIconStatusHide();
                }}
              />
            ),
          }}
        />
      )}
        {communicationEnable === true && (
          <Tab.Screen
            name={Strings.COMMUNICATION}
            component={Communication}
            options={{
              unmountOnBlur: true,
              headerShown: false,
              tabBarIcon: ({focused}) =>
                handleBIcon(focused, COMMUNICATION, iconSize),
              tabBarButton: props => (
                <TouchableOpacity
                  {...props}
                  onPress={() => {
                    SubNavigation({
                      to: COMMUNICATION,
                      params: {},
                      navigation: navigation,
                    });
                    handleIconStatusHide();
                  }}
                />
              ),
            }}
          />
        )}
        <Tab.Screen
          name={Strings.MEDIACENTER}
          component={Mediacenter}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, MEDIA_FILE, iconSize),
            tabBarButton: props => (
              <TouchableOpacity
                {...props}
                onPress={() => {
                  SubNavigation({
                    to: Strings.MEDIACENTER,
                    params: {},
                    navigation: navigation,
                  });
                  handleIconStatusHide();
                }}
              />
            ),
          }}
        />
          
      </Tab.Navigator>
        <ShakeReportModal
          visible={visible}
          onClose={() => setVisible(false)}
          navigation={navigation}
          shakeEnabled={shakeEnabled}
          setShakeEnabled={setShakeEnabled}
        />
  </>
    //  </SafeAreaView>
  );
};

export default BottomtabsNavigation;

const styles = StyleSheet.create({
  bottomTabContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: Platform.OS === 'ios' ? 0 : StatusBar.currentHeight - 10,
  },
});
