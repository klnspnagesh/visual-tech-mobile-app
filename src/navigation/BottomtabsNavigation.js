import React, {useCallback, useEffect} from 'react';
import {View, StatusBar, StyleSheet, Image} from 'react-native';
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
  TWILIO_TOKEN,
  VIDEOROOM,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {IconSizes,SearchDimensions} from '../utils/Values';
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
import PushNotification, {Importance} from 'react-native-push-notification';
import {firebase} from '@react-native-firebase/messaging';
import CheckPermissions from '../components/organisms/CheckPermissions';
import {SubNavigation} from './SubNavigation';
import DeviceInfo from 'react-native-device-info';
import { HandleModeChange } from '../utils/OrientationChange';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName) => {
  let orientation = HandleModeChange();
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
        name={
          focused
            ? BottomTabValues.Chat_Focused
            : BottomTabValues.CHat_NotFocused
        }
        size={IconSizes.MEDIUMLARGE}
        color={focused ? Colors.Icon_black : Colors.Icon_grey}
        style={styles.iconStyle(orientation)}
      />
    );
  }

  if (tabName === MEDIA_FILE) {
    return (
      <View>
        <Icon
          name={
            focused
              ? BottomTabValues.Media_Focused
              : BottomTabValues.Media_NotFocused
          }
          size={IconSizes.MEDIUMLARGE}
          color={focused ? Colors.Icon_black : Colors.Icon_grey}
          style={styles.iconStyle(orientation)}
        />
      </View>
    );
  }
};

const BottomtabsNavigation = ({navigation, route}) => {
  const getToken = useCallback(async () => {
    const user = await getUserFromStorageAsync(EMP_NAME);
    const res = await generateTokenAsync(user);
    await saveUserInLocalStorageAsync(res.token, TWILIO_TOKEN);
  }, []);

  useEffect(() => {
    getToken();
    PushNotification.configure({
      onRegister: async function (token) {
        const deviceName = await DeviceInfo.getDeviceName();
        const inpObj = {
          name: deviceName,
          device_id: token.token,
        };
        await addDeviceDetailsfun(inpObj);
        await saveUserInLocalStorageAsync(
          token.token,
          BottomTabValues.DeviceId,
        );
      },
      onNotification: async function (notification) {
        if (notification.userInteraction === true) {
          if (notification.data.type === VIDEOROOM) {
            const userId = await getUserFromStorageAsync(EMP_NAME);
            const {roomname} = notification.data;
            CheckPermissions(async () => {
              const data = await generateVideoToken(userId, roomname);
              if (data.token) {
                const token = data.token;
                navigation.navigate(notification.data.type, {
                  roomname,
                  token,
                });
                SubNavigation({
                  to: VIDEOROOM,
                  params: {chatId: notification.data.conversationId},
                  navigation: navigation,
                });
              }
            });
          } else {
            SubNavigation({
              to: CHATSCREEN,
              params: {chatId: notification.data.conversationId},
              navigation: navigation,
            });
          }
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
      PushNotification.localNotification({
        channelId: CHANNEL_ID,
        title: message?.notification?.title,
        message: message?.notification?.body,
        data: message?.data,
        vibrate: true,
        importance: Importance.HIGH,
        foreground: true,
        invokeApp: false,
      });
    });

    firebase.messaging().onNotificationOpenedApp(async message => {
      PushNotification.localNotification({
        channelId: CHANNEL_ID,
        title: message?.notification?.title,
        message: message?.notification?.body,
        data: message?.data,
        vibrate: true,
        foreground: true,
        importance: Importance.HIGH,
        // actions: ['Accept', 'Reject'],
        invokeApp: false,
      });
    });
  }, [getToken, navigation]);

  return (
    <View style={styles.bottomTabContainer}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.transparent}
        barStyle={Colors.white}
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
  iconStyle:(orientation)=>({
    marginTop: 5,
    width: orientation === Strings.LANDSCAPE ? IconSizes.SIZE30 : SearchDimensions.WIDTHAUTO,
  }),
});
