import React from 'react';
import {View, StatusBar, StyleSheet, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
import {COMMUNICATION, MEDIA_FILE, WORK_ORDER} from '../utils/constants';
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
        name={focused === true ? 'chatbubble' : 'chatbubble-outline'}
        size={30}
        color={focused === true ? '#3a3d41' : 'grey'}
      />
    );
  }

  if (tabName === MEDIA_FILE) {
    return (
      <Icon
        name={focused === true ? 'book' : 'book-outline'}
        size={30}
        color={focused === true ? '#3a3d41' : 'grey'}
      />
    );
  }
};

const BottomtabsNavigation = () => {
  return (
    <View style={styles.bottomTabContainer}>
      <StatusBar
        translucent={true}
        backgroundColor={'white'}
        barStyle="dark-content"
      />
      <Tab.Navigator>
        <Tab.Screen
          name="Workorder"
          component={Workorder}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER),
          }}
        />
        <Tab.Screen
          name="Communication"
          component={Communication}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, COMMUNICATION),
          }}
        />
        <Tab.Screen
          name="Mediacenter"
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
    backgroundColor: 'white',
    paddingTop: StatusBar.currentHeight - 10,
  },
  documentStyle:{
    height: 32,
     width: 25,
  },
});
