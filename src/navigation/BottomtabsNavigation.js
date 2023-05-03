import React from 'react';
import {View, Text} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
const Tab = createBottomTabNavigator();
const BottomtabsNavigation = () => {
  return (
    <View style={{flex: 1, backgroundColor: 'white'}}>
      <Tab.Navigator
        screenOptions={{
          tabBarStyle: {height: 70},
        }}>
        <Tab.Screen
          name="Workorder"
          component={Workorder}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              focused ? (
                <Icon name="document" size={30} color={'#3a3d41'} />
              ) : (
                <Icon name="document-outline" size={30} color={'grey'} />
              ),
          }}
        />
        <Tab.Screen
          name="Communication"
          component={Communication}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              focused ? (
                <Icon name="chatbubble" size={30} color={'#3a3d41'} />
              ) : (
                <Icon name="chatbubble-outline" size={30} color={'grey'} />
              ),
          }}
        />
        <Tab.Screen
          name="Mediacenter"
          component={Mediacenter}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              focused ? (
                <Icon name="book" size={30} color={'#3a3d41'} />
              ) : (
                <Icon name="book-outline" size={30} color={'grey'} />
              ),
            tabBarLabel: ({focused}) => (
              <View style={{justifyContent: 'center', height: 30}}>
                <Text
                  style={{
                    color: focused ? 'black' : 'grey',
                    fontWeight: 'bold',
                  }}>
                  Media center
                </Text>
              </View>
            ),
          }}
        />
      </Tab.Navigator>
    </View>
  );
};

export default BottomtabsNavigation;
