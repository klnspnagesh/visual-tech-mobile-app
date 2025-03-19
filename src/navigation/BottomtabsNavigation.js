import React, {useEffect, useState} from 'react';
import {
  View,
  StatusBar,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import io from 'socket.io-client';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';

import {
  BottomTabValues,
  COMMUNICATION,
  MEDIA_FILE,
  WORK_ORDER,
} from '../utils/constants';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {
  IconSizes,
  SearchDimensions,
  increaseIconSize,
  FlexProps,
} from '../utils/Values';
import {getUserFromStorageAsync} from '../services/LocalStorage';

import {SubNavigation} from './SubNavigation';
import {HandleModeChange} from '../utils/OrientationChange';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';

import {useFontSize} from '../components/FontSizeContext';
import NetInfo from '@react-native-community/netinfo';

import {
  SocketChangesFunction,
  SocketDataDeleteFunction,
} from '../components/SocketChanges';
import Environment from '../config/Environment';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName, iconSize) => {
  const orientation = HandleModeChange();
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

const BottomtabsNavigation = ({navigation, _route}) => {
  const {iconSize} = useFontSize();
  const [communicationEnable, setCommunicationenable] = useState(false);

  const {handleIconStatusHide} = UseAppContext();

  const fetchToken = async () => {
    try {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      return token;
    } catch (error) {
      return null;
    }
  };

  let socket = null;

  const initializeSocket = async () => {
    const token = await fetchToken();
    if (!token) return;
    socket = io(Environment.DEV_NINEPACK_URL);
    socket.on('connect', () => {});
    socket.emit('join', `device-${token}`);
    socket.on('updateEvent', async data => {
      if (data?.operation === 'DELETE') {
        await SocketDataDeleteFunction(data);
      } else {
        // setWorkOrderData(data);
        await SocketChangesFunction(data);
      }
    });
    socket.on('disconnect', () => {});
  };

  const deleteSocketConnection = () => {
    if (socket) {
      socket.off('updateEvent');
      socket.disconnect();
      socket = null;
    }
  };

  const handleNetworkChange = state => {
    if (state.isConnected) {
      if (!socket || socket.connected === false) {
        initializeSocket();
      }
    } else {
      socket?.connected && socket.disconnect();
    }
  };

  // useEffect(() => {
  //   initializeSocket();

  //   const unsubscribe = NetInfo.addEventListener(state => {
  //     handleNetworkChange(state);
  //   });
  //   return () => {
  //     unsubscribe(); // Stop listening for network changes
  //     deleteSocketConnection(); // Cleanup the socket connection
  //   };
  // }, []); // Empty dependency array to run the effect only once on mount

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
  }),
});
