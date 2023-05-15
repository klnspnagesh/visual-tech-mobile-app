import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';

const Tab = createMaterialTopTabNavigator();

const TopTabsNavigation = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: 'black',
        tabBarLabelStyle: {
          fontSize: 14,
          fontWeight: '400',
          fontFamily: 'Sofia Pro',
          letterSpacing: 0.5,
        },
        tabBarStyle: {backgroundColor: 'white'},
      }}>
      <Tab.Screen
        name="WorkOrderDetails"
        component={WorkOrderDetails}
        options={{tabBarLabel: 'Details'}}
      />
      <Tab.Screen
        name="WorkFlow"
        component={WorkFlow}
        options={{tabBarLabel: 'WorkFlows'}}
      />
      <Tab.Screen
        name="Library"
        component={Library}
        options={{tabBarLabel: 'Library'}}
      />
    </Tab.Navigator>
  );
};
export default TopTabsNavigation;
