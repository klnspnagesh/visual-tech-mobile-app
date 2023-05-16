import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import { FontsValues,FontsFamily, LettersSpacing } from '../utils/Values';


const Tab = createMaterialTopTabNavigator();

const TopTabsNavigation = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: Colors.black2,
        tabBarLabelStyle: {
          fontSize: FontsValues.SMALL,
          fontFamily: FontsFamily.SOFIAPROREGULAR,
          letterSpacing: LettersSpacing.EMSMALLWide,
        },
        tabBarStyle: {backgroundColor: Colors.white},
      }}>
      <Tab.Screen
        name={Strings.workOrderDetails}
        component={WorkOrderDetails}
        options={{tabBarLabel: Strings.details}}
      />
      <Tab.Screen
        name={Strings.WorkFlow}
        component={WorkFlow}
        options={{tabBarLabel: Strings.WorkFlows}}
      />
      <Tab.Screen
        name={Strings.Library}
        component={Library}
        options={{tabBarLabel: Strings.Library}}
      />
    </Tab.Navigator>
  );
};
export default TopTabsNavigation;

