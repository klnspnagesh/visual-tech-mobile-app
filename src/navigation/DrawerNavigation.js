import React from 'react';
import {createDrawerNavigator} from '@react-navigation/drawer';
import BottomtabsNavigation from './BottomtabsNavigation';
import SettingsDrawerContent from '../components/organisms/SettingsDrawerContent';
import {isTablet} from '../utils/Responsive';
import {DRAWER_NAVIGATOR_ID} from '../utils/constants';

const Drawer = createDrawerNavigator();

const DrawerNavigation = () => (
  <Drawer.Navigator
    id={DRAWER_NAVIGATOR_ID}
    screenOptions={{
      headerShown: false,
      drawerType: 'front',
      drawerStyle: {width: isTablet() ? '40%' : '70%'},
      swipeEnabled: false,
    }}
    drawerContent={drawerProps => <SettingsDrawerContent {...drawerProps} />}>
    <Drawer.Screen name="BottomTabsHome" component={BottomtabsNavigation} />
  </Drawer.Navigator>
);

export default DrawerNavigation;
