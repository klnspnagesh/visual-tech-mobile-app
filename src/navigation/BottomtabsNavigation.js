import React from 'react';
import {View, StatusBar, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
const Tab = createBottomTabNavigator();

const handleBIcon = (focused, tabName) => {
  switch (tabName) {
    case 'work order':
      focused ? (
        <Icon name="document" size={30} color={'#3a3d41'} />
      ) : (
        <Icon name="document-outline" size={30} color={'grey'} />
      );
      break;
    case 'communications':
      focused ? (
        <Icon name="chatbubble" size={30} color={'#3a3d41'} />
      ) : (
        <Icon name="chatbubble-outline" size={30} color={'grey'} />
      );
      break;
    case 'media':
      focused ? (
        <Icon name="book" size={30} color={'#3a3d41'} />
      ) : (
        <Icon name="book-outline" size={30} color={'grey'} />
      );
      break;
    default:
      focused ? (
        <Icon name="document" size={30} color={'#3a3d41'} />
      ) : (
        <Icon name="document-outline" size={30} color={'grey'} />
      );
      break;
  }
};

const BottomtabsNavigation = () => {
  return (
    <View style={styles.bottomTabView}>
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
            tabBarIcon: ({focused}) => handleBIcon(focused, 'work order'),
          }}
        />
        <Tab.Screen
          name="Communication"
          component={Communication}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, 'communications'),
          }}
        />
        <Tab.Screen
          name="Mediacenter"
          component={Mediacenter}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, 'media'),
          }}
        />
      </Tab.Navigator>
    </View>
  );
};

export default BottomtabsNavigation;

const styles = StyleSheet.create({
  bottomTabView: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: StatusBar.currentHeight - 10,
  },
});
