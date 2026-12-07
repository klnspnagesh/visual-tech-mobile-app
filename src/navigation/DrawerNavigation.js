import React, {useMemo} from 'react';
import {createDrawerNavigator} from '@react-navigation/drawer';
import BottomtabsNavigation from './BottomtabsNavigation';
import SettingsDrawerContent from '../components/organisms/SettingsDrawerContent';
import {isTablet} from '../utils/Responsive';
import {DRAWER_NAVIGATOR_ID} from '../utils/constants';
import {useThemeColors} from '../theme';
import {isOpaqueWhite} from '../theme/themeColors';
import {modalEdgeColor} from '../theme/SurfaceTint';

const Drawer = createDrawerNavigator();

const DrawerNavigation = () => {
  const themeColors = useThemeColors();
  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      drawerType: 'front',
      drawerStyle: [
        {width: isTablet() ? '40%' : '70%'},
        !isOpaqueWhite(themeColors.body) && {
          borderRightWidth: 1,
          borderRightColor: modalEdgeColor(themeColors.body),
        },
      ],
      swipeEnabled: false,
    }),
    [themeColors.body],
  );
  return (
    <Drawer.Navigator
      id={DRAWER_NAVIGATOR_ID}
      screenOptions={screenOptions}
      drawerContent={drawerProps => <SettingsDrawerContent {...drawerProps} />}>
      <Drawer.Screen name="BottomTabsHome" component={BottomtabsNavigation} />
    </Drawer.Navigator>
  );
};

export default DrawerNavigation;
