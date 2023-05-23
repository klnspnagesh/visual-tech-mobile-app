import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  IconSizes,
} from '../utils/Values';


import {Image} from 'react-native';
import {WORK_ORDER_DETAILS, WORK_FLOW, LIBRARYs} from '../utils/constants';


const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';

const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/wrench2.png';

const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';

const Tab = createMaterialTopTabNavigator();

const TopTabsNavigation = ({route}) => {
  const handleBIcon = (focused, tabName) => {
    if (tabName === WORK_ORDER_DETAILS) {
      return (
        <Image
          source={focused === true ? require(FilledDoc) : require(UnFilledDoc)}
          size={IconSizes.SMALL}
        />
      );
    }

    if (tabName === WORK_FLOW) {
      return (
        <Image
          source={
            focused === true ? require(FilledWrench) : require(UnFilledWrench)
          }
          size={IconSizes.SMALL}
        />
      );
    }
    if (tabName === LIBRARYs) {
      return (
        <Image
          source={
            focused === true ? require(FilledLibrary) : require(UnFilledLibrary)
          }
          size={IconSizes.SMALL}
        />
      );
    }
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarLabelStyle: {
          textTransform: 'none',
          fontFamily: FontsFamily.SOFIAPROBOLD,
          letterSpacing: LettersSpacing.NORMAL,
          fontSize: FontsValues.MEDIUM,
        },
        tabBarScrollEnabled: true,
        tabBarItemStyle: {
          width: 124,
          flexDirection: 'row',
        },
      }}>
      <Tab.Screen
        name={Strings.workOrdersDetails}
        component={WorkOrderDetails}
        options={{
          unmountOnBlur: true,
          headerShown: false,
          tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER_DETAILS),
        }}
        initialParams={route.params}
      />

      <Tab.Screen
        name={Strings.WorkFlow}
        component={WorkFlow}
        options={{
          unmountOnBlur: true,
          headerShown: false,
          tabBarIcon: ({focused}) => handleBIcon(focused, WORK_FLOW),
        }}
      />

      <Tab.Screen
        name={Strings.Library}
        component={Library}
        options={{
          unmountOnBlur: true,
          headerShown: false,
          tabBarIcon: ({focused}) => handleBIcon(focused, LIBRARYs),
        }}
      />
    </Tab.Navigator>
  );
};
export default TopTabsNavigation;
