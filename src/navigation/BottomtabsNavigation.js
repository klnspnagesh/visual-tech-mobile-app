import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  StatusBar,
  StyleSheet,
  Image,
  Platform,
  Alert,
} from 'react-native';
import io from 'socket.io-client';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';

import {
  BottomTabValues,
  CHANNEL_ID,
  CHATSCREEN,
  COMMUNICATION,
  EMP_NAME,
  MEDIA_FILE,
  TOKEN,
  TWILIO_TOKEN,
  VIDEOROOM,
  WORK_ORDER,
  WORKORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {IconSizes, SearchDimensions, increaseIconSize} from '../utils/Values';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';
import {
  addDeviceDetailsfun,
  generateTokenAsync,
  generateVideoToken,
} from '../services/AuthService';
import {FlexProps} from '../utils/Values';
import {SubNavigation} from './SubNavigation';
import {HandleModeChange} from '../utils/OrientationChange';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';
import {TouchableOpacity} from 'react-native';
import {useFontSize} from '../components/FontSizeContext';
// import {firebase} from '@react-native-firebase/messaging';
// import PushNotification, {Importance} from 'react-native-push-notification';
import DeviceInfo from 'react-native-device-info';
// import PushNotificationIOS from '@react-native-community/push-notification-ios';
import CheckPermissions from '../components/organisms/CheckPermissions';

import {
  SocketChangesFunction,
  SocketDataDeleteFunction,
} from '../components/SocketChanges';
import LocationService from '../services/LocationService';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName, iconSize) => {
  let orientation = HandleModeChange();
  if (tabName === WORK_ORDER) {
    return (
      <Image
        source={
          focused === true
            ? require('../assets/Images/FilledDocument.png')
            : require('../assets/Images/UnFilledDoc.png')
        }
        style={styles.documentStyle(iconSize)}
      />
    );
  }

  if (tabName === COMMUNICATION) {
    return (
      <Icon
        name={
          focused
            ? BottomTabValues.Chat_Focused
            : BottomTabValues.CHat_NotFocused
        }
        size={increaseIconSize(IconSizes.LARGE, iconSize)}
        color={focused ? Colors.Icon_black : Colors.Icon_grey}
        style={styles.iconStyle(orientation)}
      />
    );
  }

  if (tabName === MEDIA_FILE) {
    return (
      <View>
        <Icon
          name={focused ? BottomTabValues.Document : 'document-outline'}
          size={increaseIconSize(IconSizes.LARGE, iconSize)}
          color={focused ? Colors.Icon_black : Colors.Icon_grey}
          style={styles.iconStyle(orientation)}
        />
      </View>
    );
  }
};

const BottomtabsNavigation = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  const [workOrderData, setWorkOrderData] = React.useState(null);
  const [owndeviceId, setowndeviceId] = React.useState('');
  const [communicationEnable, setCommunicationenable] = useState(false);
  const getToken = useCallback(async () => {
    const user = await getUserFromStorageAsync(EMP_NAME);
    const res = await generateTokenAsync(user);

    await saveUserInLocalStorageAsync(res.token, TWILIO_TOKEN);
  }, []);

  const {handleIconStatusHide} = UseAppContext();

  // useEffect(() => {
  //   getToken();
  //   PushNotification.configure({
  //     onRegister: async function (token) {
  //       try {
  //         let fcmToken = '';
  //         if (Platform.OS === 'ios') {
  //           fcmToken = await firebase.messaging().getToken();
  //         }

  //         const deviceName = await DeviceInfo.getDeviceName();
  //         const inpObj = {
  //           name: deviceName,
  //           device_id: Platform.OS === 'ios' ? fcmToken : token.token,
  //           device_detail_id: 0,
  //         };

  //         const devicedetails = await addDeviceDetailsfun(inpObj);
  //         setowndeviceId(devicedetails?.data.device_id);
  //         await saveUserInLocalStorageAsync(
  //           Platform.OS === 'ios' ? fcmToken : token.token,
  //           BottomTabValues.DeviceId,
  //         );
  //       } catch (error) {}
  //     },

  //     onNotification: async function (notification) {
  //       if (notification.userInteraction === true) {
  //         // if (notification.data.type === VIDEOROOM) {
  //         //   const userId = await getUserFromStorageAsync(EMP_NAME);
  //         //   const {roomname} = notification.data;
  //         //   CheckPermissions(async () => {
  //         //     const data = await generateVideoToken(userId, roomname);
  //         //     if (data.token) {
  //         //       const token = data.token;
  //         //       navigation.navigate(notification.data.type, {
  //         //         roomname,
  //         //         token,
  //         //       });
  //         //     }
  //         //   });
  //         // } else {
  //         //   SubNavigation({
  //         //     to: CHATSCREEN,
  //         //     params: {chatId: notification.data.conversationId},
  //         //     navigation: navigation,
  //         //   });
  //         // }

  //         if (notification.data.type === VIDEOROOM) {
  //           const userId = await getUserFromStorageAsync(EMP_NAME);
  //           const {roomname} = notification.data;
  //           CheckPermissions(async () => {
  //             const data = await generateVideoToken(userId, roomname);
  //             if (data.token) {
  //               const token = data.token;
  //               navigation.navigate(notification.data.type, {
  //                 roomname,
  //                 token,
  //               });
  //             }
  //           });
  //         } else if (notification.data.type === CHATSCREEN) {
  //           SubNavigation({
  //             to: CHATSCREEN,
  //             params: {chatId: notification.data.conversationId},
  //             navigation: navigation,
  //           });
  //         } else {
  //         }
  //       }
  //     },
  //     permissions: {
  //       alert: true,
  //       badge: true,
  //       sound: true,
  //     },
  //     popInitialNotification: true,
  //     requestPermissions: true,
  //   });

  //   firebase.messaging().onMessage(async message => {
  //     if (Platform.OS === 'ios') {
  //       PushNotificationIOS.presentLocalNotification({
  //         alertTitle: message.notification.title,
  //         alertBody: message.notification.body,
  //         userInfo: message.data, // Include data if needed
  //       });
  //     } else {
  //       PushNotification.localNotification({
  //         channelId: CHANNEL_ID,
  //         title: message?.notification?.title,
  //         message: message?.notification?.body,
  //         data: message?.data,
  //         vibrate: true,
  //         importance: Importance.HIGH,
  //         foreground: true,
  //         invokeApp: false,
  //       });
  //     }
  //   });

  //   firebase.messaging().onNotificationOpenedApp(async message => {
  //     if (Platform.OS === 'ios') {
  //       PushNotificationIOS.presentLocalNotification({
  //         alertTitle: message.notification.title,
  //         alertBody: message.notification.body,
  //         userInfo: message.data, // Include data if needed
  //       });
  //     } else {
  //       PushNotification.localNotification({
  //         channelId: CHANNEL_ID,
  //         title: message?.notification?.title,
  //         message: message?.notification?.body,
  //         data: message?.data,
  //         vibrate: true,
  //         foreground: true,
  //         importance: Importance.HIGH,
  //         // actions: ['Accept', 'Reject'],
  //         invokeApp: false,
  //       });
  //     }
  //   });
  // }, [getToken, navigation]);

  const fetchToken = async () => {
    try {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      console.log(token, 'Token Retrieved');
      return token;
    } catch (error) {
      console.error('Error fetching token:', error);
      return null;
    }
  };

  let socket = null; // Declare socket globally

  const initializeSocket = async () => {
    Alert.alert('Socket Called');

    const token = await fetchToken();
    if (!token) return; // Exit if token retrieval fails

    socket = io('https://vtapi-dev.azurewebsites.net'); // Replace with your backend server URL

    socket.on('connect', () => {
      console.log('Socket connected');
    });

    // Join the device-specific room on connection
    socket.emit('join', `device-${token}`);

    // Listen for the workOrderUpdate event specific to this device
    socket.on('updateEvent', async data => {
      console.log(data, 'lina276767676');
      if (data?.operation === 'DELETE') {
        console.log('Delete event received');
       await SocketDataDeleteFunction(data);
      } else {
        setWorkOrderData(data);
        await SocketChangesFunction(data);
      }
    });
  };

  // Function to delete WebSocket connection
  const deleteSocketConnection = () => {
    if (socket) {
      socket.off('updateEvent'); // Remove specific event listener
      socket.disconnect(); // Disconnect from the server
      socket = null; // Reset socket variable
      console.log('Socket connection deleted');
    }
  };

  useEffect(() => {
    initializeSocket();
    return () => {
      deleteSocketConnection(); // Cleanup on unmount
    };
  }, []);

  useEffect(() => {
    const updateCommunication = async () => {
      const communication_enable = await getUserFromStorageAsync(
        'communication_enable',
      );
      setCommunicationenable(communication_enable);
    };
    updateCommunication();
  }, []);
  return (
    <View style={styles.bottomTabContainer}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.transparent}
        barStyle="default"
      />
      <Tab.Navigator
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
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, WORK_ORDER, iconSize),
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
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, MEDIA_FILE, iconSize),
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
    </View>
  );
};

export default BottomtabsNavigation;

const styles = StyleSheet.create({
  bottomTabContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: StatusBar.currentHeight - 10,
  },
  documentStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 3,
    resizeMode: 'contain',
  }),
  iconStyle: orientation => ({
    marginTop: 5,
    width: orientation === Strings.LANDSCAPE ? 25 : SearchDimensions.WIDTHAUTO,
    // resizeMode: 'contain',
  }),
});
