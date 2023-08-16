import React, {useCallback, useEffect} from 'react';
import {
  View,
  StatusBar,
  StyleSheet,
  Image,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
import {
  CHATSCREEN,
  COMMUNICATION,
  EMP_NAME,
  MEDIA_FILE,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {IconSizes} from '../utils/Values';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';
import {generateTokenAsync, generateVideoToken} from '../services/AuthService';
import {FlexProps} from '../utils/Values';
import PushNotification from 'react-native-push-notification';
import {firebase} from '@react-native-firebase/messaging';
import _checkPermissions from '../services/CheckPermissions';
import RNCallKeep from 'react-native-callkeep';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName) => {
  if (tabName === WORK_ORDER) {
    return (
      <Image
        source={
          focused === true
            ? require('../assets/Images/FilledDocument.png')
            : require('../assets/Images/UnFilledDoc.png')
        }
        style={styles.documentStyle}
      />
    );
  }

  if (tabName === COMMUNICATION) {
    return (
      <Icon
        name={focused ? 'chatbubble' : 'chatbubble-outline'}
        size={IconSizes.MEDIUMLARGE}
        color={focused ? Colors.Icon_black : Colors.Icon_grey}
        style={styles.iconStyle}
      />
    );
  }

  if (tabName === MEDIA_FILE) {
    return (
      <View>
        <Icon
          name={focused ? 'book' : 'book-outline'}
          size={IconSizes.MEDIUMLARGE}
          color={focused ? Colors.Icon_black : Colors.Icon_grey}
          style={styles.iconStyle}
        />
      </View>
    );
  }
};

const BottomtabsNavigation = ({navigation}) => {
  const getToken = useCallback(async () => {
    const user = await getUserFromStorageAsync(EMP_NAME);
    const res = await generateTokenAsync(user);
    await saveUserInLocalStorageAsync(res.token, 'Ttoken');
  }, []);

  useEffect(() => {
    getToken();
    PushNotification.configure({
      onRegister: async function (token) {
        console.log(token, 'Firebase Token');
        await saveUserInLocalStorageAsync(token.token, 'DeviceId');
      },
      onNotification: async function (notification) {
        if (notification.userInteraction === true) {
          const userId = await getUserFromStorageAsync(EMP_NAME);
          const {roomname} = notification.data;
          _checkPermissions(async () => {
            console.log(
              'Notification caused app to open from background state:',
              notification,
            );
            const data = await generateVideoToken(userId, roomname);
            if (data.token) {
              const token = data.token;
              navigation.navigate(notification.data.type, {
                roomname,
                token,
              });
            }
          });
        }
      },
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },
      popInitialNotification: true,
      requestPermissions: true,
    });
    firebase.messaging().onMessage(async message => {
      if (message?.data?.type === CHATSCREEN) {
        PushNotification.localNotification({
          channelId: 'Sudheer',
          title: message?.notification?.title,
          message: message?.notification?.body,
          data: message?.data,
          vibrate: true,
          foreground: true,
          invokeApp: false,
        });
      } else {
        const options = {
          ios: {
            appName: 'My app name',
          },
          android: {
            alertTitle: 'Permissions required',
            alertDescription:
              'This application needs to access your phone accounts',
            cancelButton: 'Cancel',
            okButton: 'ok',
            imageName: 'phone_account_icon',
            additionalPermissions: [
              PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
            ],
            // Required to get audio in background when using Android 11
            foregroundService: {
              channelId: 'com.company.my',
              channelName: 'Foreground service for my app',
              notificationTitle: message?.notification?.title,
              notificationIcon: 'Path to the resource icon of the notification',
            },
          },
        };
        RNCallKeep.setup(options);
        RNCallKeep.displayIncomingCall(
          message?.data?.reciever,
          message?.data?.roomname,
          message?.data?.reciever,
          false,
          false,
          options,
        );
      }
      RNCallKeep.addEventListener('answerCall', async ({callUUID}) => {
        const userId = await getUserFromStorageAsync(EMP_NAME);
        const {roomname} = message.data;
        _checkPermissions(async () => {
          console.log(
            'Notification caused app to open from background state:',
            message,
          );
          const data = await generateVideoToken(userId, roomname);
          if (data.token) {
            const token = data.token;
            navigation.navigate(message.data.type, {
              roomname,
              token,
            });
          }
        });
      });
      RNCallKeep.addEventListener('endCall', ({callUUID}) => {
        RNCallKeep.rejectCall(callUUID);
      });
    });

    firebase.messaging().onNotificationOpenedApp(async message => {
      PushNotification.localNotification({
        channelId: 'Sudheer',
        title: message?.notification?.title,
        message: message?.notification?.body,
        data: message?.data,
        vibrate: true,
        foreground: true,
        // actions: ['Accept', 'Reject'],
        invokeApp: false,
      });
    });
  }, [getToken, navigation]);

  return (
    <View style={styles.bottomTabContainer}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.white}
        barStyle={Colors.DARKCONTENT}
      />
      <Tab.Navigator
        screenOptions={{
          tabBarLabel: '',
          tabBarItemStyle: {
            flexDirection: FlexProps.DIRECTIONROW,
          },
          tabBarStyle: {
            elevation: 1,
            shadowOpacity: 1,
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
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER),
          }}
        />
        <Tab.Screen
          name={Strings.COMMUNICATION}
          component={Communication}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, COMMUNICATION),
          }}
        />
        <Tab.Screen
          name={Strings.MEDIACENTER}
          component={Mediacenter}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, MEDIA_FILE),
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
  documentStyle: {
    height: 30,
    width: 24,
    marginTop: 3,
  },
  iconStyle: {
    marginTop: 5,
  },
});
