import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/login/Login';
import Workflow from '../screens/workflow/Workflow';
import BottomtabsNavigation from '../navigation/BottomtabsNavigation';

const Stack = createNativeStackNavigator();

const Navigation =()=>{
  return (
    <NavigationContainer>
    <Stack.Navigator>
      <Stack.Screen
        name="Login"
        component={Login}
        options={{
          headerShown: false,
        }}
      />
       <Stack.Screen
        name="Workflow"
        component={Workflow}
        options={{
          headerShown: false,
        }}
      />
        <Stack.Screen
        name="BottomtabsNavigation"
        component={BottomtabsNavigation}
        options={{
          headerShown: false,
        }}
      />
      </Stack.Navigator>
      </NavigationContainer>
  );
};
export default Navigation;


