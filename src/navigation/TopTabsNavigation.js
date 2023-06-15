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
import {SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import {
  WORK_ORDER_DETAILS,
  WORK_FLOW,
  LIBRARYs,
  WORKFLOWS,
} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';

const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/wrench2.png';

const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/library.png';

const Tab = createMaterialTopTabNavigator();

const TopTabsNavigation = ({route, navigation}) => {
  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);

  const handleBIcon = (focused, tabName) => {
    if (tabName === WORK_ORDER_DETAILS) {
      return (
        <Image
          source={focused  ? require(FilledDoc) : require(UnFilledDoc)}
          size={IconSizes.SMALL}
        />
      );
    }

    if (tabName === WORK_FLOW) {
      return (
        <Image
          source={
            focused  ? require(FilledWrench) : require(UnFilledWrench)
          }
          size={IconSizes.SMALL}
        />
      );
    }
    if (tabName === LIBRARYs) {
      return (
        <Image
          source={
            focused  ? require(FilledLibrary) : require(UnFilledLibrary)
          }
          size={IconSizes.SMALL}
        />
      );
    }
  };

  return (
    <SafeAreaView style={styles.MainView}>
      <DynamicHeader title={_title} route={route} navigation={navigation} />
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
          name={Strings.DETAILS}
          component={WorkOrderDetails}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER_DETAILS),
          }}
          initialParams={route.params}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={WorkFlow}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_FLOW),
          }}
          listeners={() => setTitle(WORKFLOWS)}
        />

        <Tab.Screen
          name={Strings.LIBRARY}
          component={Library}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, LIBRARYs),
          }}
          listeners={() => setTitle(LIBRARYs)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};
export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
