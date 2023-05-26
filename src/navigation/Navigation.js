import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/login/Login';
import BottomtabsNavigation from './BottomtabsNavigation';
import ForgetPassword from '../screens/login/ForgetPassword';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import Equipment from '../screens/equipment/Equipment';
import Customer from '../screens/customer/Customer';
import {
  LOGIN,
  FORGET_PASSWORD,
  BOTTOM_TAB_NAVIGATION,
  CUSTOMER,
  WORKFLOW,
  EQUIPMENT,
  LIBRARY,
  TOP_TABS_NAVIGATION,
  DYNAMIC_HEADER,
} from '../utils/constants';
import TopTabsNavigation from '../navigation/TopTabsNavigation';
import DynamicHeader from '../components/molecules/DynamicHeader';

const Stack = createNativeStackNavigator();

const Navigation = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name={LOGIN}
          component={Login}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name={FORGET_PASSWORD}
          component={ForgetPassword}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name={WORKFLOW}
          component={WorkFlow}
          options={{
            headerShown: true,
          }}
        />
        <Stack.Screen
          name={LIBRARY}
          component={Library}
          options={{
            headerShown: true,
          }}
        />
        <Stack.Screen
          name={EQUIPMENT}
          component={Equipment}
          options={{
            headerShown: true,
          }}
        />
        <Stack.Screen
          name={CUSTOMER}
          component={Customer}
          options={{
            headerShown: true,
          }}
        />
        <Stack.Screen
          name={BOTTOM_TAB_NAVIGATION}
          component={BottomtabsNavigation}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name={TOP_TABS_NAVIGATION}
          component={TopTabsNavigation}
          options={{
            headerShown: false,
          }}
        />
         <Stack.Screen
          name={DYNAMIC_HEADER}
          component={DynamicHeader}
          options={{
            headerShown: false,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
export default Navigation;
