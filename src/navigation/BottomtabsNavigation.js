import React from 'react';
import {View, StatusBar, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Workorder from '../screens/workorder/Workorder';
import Communication from '../screens/communication/Communication';
import Mediacenter from '../screens/mediacenter/Mediacenter';
const Tab = createBottomTabNavigator();
const handleBIcon = (focused, tabName) => {
  if (tabName === 'work order') {
    return (
      <Icon
        name={focused === true ? 'document' : 'document-outline'}
        size={30}
        color={focused === true ? '#3a3d41' : 'grey'}
      />
    );
  }

  if (tabName === 'communications') {
    return (
      <Icon
        name={focused === true ? 'chatbubble' : 'chatbubble-outline'}
        size={30}
        color={focused === true ? '#3a3d41' : 'grey'}
      />
    );
  }

  if (tabName === 'media') {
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
  bottomTabContainer: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: StatusBar.currentHeight - 10,
  },
});
