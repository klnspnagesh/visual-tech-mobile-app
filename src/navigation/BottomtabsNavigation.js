import React, {useCallback, useEffect} from 'react';
import {View, StatusBar, StyleSheet, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
import {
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
import {generateTokenAsync} from '../services/AuthService';

const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName) => {
  if (tabName === WORK_ORDER) {
    return (
      <Image
        source={
          focused === true
            ? require('../assets/Images/document.png')
            : require('../assets/Images/doc.png')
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
      />
    );
  }

  if (tabName === MEDIA_FILE) {
    return (
      <Icon
        name={focused ? 'book' : 'book-outline'}
        size={IconSizes.MEDIUMLARGE}
        color={focused ? Colors.Icon_black : Colors.Icon_grey}
      />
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
  }, [getToken]);

  return (
    <View style={styles.bottomTabContainer}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.white}
        barStyle={Colors.DARKCONTENT}
      />
      <Tab.Navigator>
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
    height: 32,
    width: 25,
  },
});
